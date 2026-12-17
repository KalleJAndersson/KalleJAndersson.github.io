/* Squeaky Peek Party: phones talk straight to the host phone over WebRTC.
 * PeerJS's free public broker only introduces them (room code -> peer id). After
 * that every message, photos included, goes device to device over an encrypted
 * WebRTC data channel. We list only a STUN server (it just tells a phone its own
 * address) and no TURN relay, so photo bytes never pass through anyone's server.
 * The catch: phones must be able to reach each other, which is easiest on the
 * same Wi-Fi. No database, no accounts, nothing saved.
 * Big messages (photos) are cut into pieces and glued back together here.
 * For local tests: ?peer=localhost:9000 points at your own PeerJS server. */
(function (root) {
  'use strict';
  var PREFIX = 'sppphoto-', PIECE = 12000;

  function options() {
    var m = /[?&]peer=([^&]+)/.exec(location.search);
    var o = { debug: 0, config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] } };
    if (m) {
      var hp = decodeURIComponent(m[1]).split(':');
      o.host = hp[0]; o.port = +(hp[1] || 9000); o.path = '/'; o.secure = location.protocol === 'https:' && hp[0] !== 'localhost';
      o.config = { iceServers: [] };
    }
    return o;
  }

  var seq = 0;
  function send(conn, msg) {
    try {
      if (!conn || !conn.open) return;
      var s = JSON.stringify(msg);
      if (s.length <= PIECE) { conn.send(s); return; }
      var id = 'c' + (++seq), n = Math.ceil(s.length / PIECE);
      for (var i = 0; i < n; i++) conn.send(JSON.stringify({ t: '_p', id: id, i: i, n: n, d: s.slice(i * PIECE, (i + 1) * PIECE) }));
    } catch (e) { /* closed */ }
  }
  // Returns a function that takes raw data and calls cb(msg) for each whole message.
  function reader(cb) {
    var parts = {};
    return function (data) {
      var m;
      try { m = typeof data === 'string' ? JSON.parse(data) : null; } catch (e) { return; }
      if (!m) return;
      if (m.t !== '_p') { cb(m); return; }
      var id = String(m.id), n = +m.n, i = +m.i;
      if (!(n > 0 && n < 400 && i >= 0 && i < n)) return;
      var p = parts[id] || (parts[id] = { n: n, got: 0, d: [] });
      if (p.d[i] == null) { p.d[i] = String(m.d); p.got++; }
      if (p.got === p.n) {
        delete parts[id];
        try { cb(JSON.parse(p.d.join(''))); } catch (e) { /* broken */ }
      }
    };
  }

  // Host: opens a room. h = { ready(code), message(conn, msg), closed(conn), error(text) }
  function host(code, h) {
    var peer = new root.Peer(PREFIX + code, options());
    peer.on('open', function () { h.ready(code); });
    peer.on('connection', function (conn) {
      var read = reader(function (m) { h.message(conn, m); });
      conn.on('data', read);
      conn.on('close', function () { h.closed(conn); });
      conn.on('error', function () { /* close follows */ });
    });
    peer.on('disconnected', function () { try { peer.reconnect(); } catch (e) { /* gone */ } });
    peer.on('error', function (err) { h.error(err.type || String(err)); });
    return { peer: peer, send: send, close: function () { try { peer.destroy(); } catch (e) { /* gone */ } } };
  }

  // Phone: joins a room. h = { open(), message(msg), closed(), error(text) }
  function join(code, h) {
    var peer = new root.Peer(options()), conn = null, done = false;
    peer.on('open', function () {
      conn = peer.connect(PREFIX + code, { reliable: true });
      conn.on('open', function () { h.open(); });
      conn.on('data', reader(h.message));
      conn.on('close', function () { if (!done) h.closed(); });
    });
    peer.on('error', function (err) { h.error(err.type || String(err)); });
    return {
      send: function (msg) { send(conn, msg); },
      close: function () { done = true; try { peer.destroy(); } catch (e) { /* gone */ } }
    };
  }

  root.Net = { host: host, join: join, reader: reader, PIECE: PIECE };
})(typeof self !== 'undefined' ? self : this);
