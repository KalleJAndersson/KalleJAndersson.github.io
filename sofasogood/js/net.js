/* Sofa So Good: two phones talk straight to each other over WebRTC (same helper as Squeaky Peek Party).
 * PeerJS's free public broker only introduces them (room code -> peer id);
 * after that, game messages go device to device. No database, no accounts.
 * For local tests: ?peer=localhost:9000 points at your own PeerJS server. */
(function (root) {
  'use strict';
  var PREFIX = 'sofaso-';

  function options() {
    var m = /[?&]peer=([^&]+)/.exec(location.search), o = { debug: 0 };
    if (m) {
      var hp = decodeURIComponent(m[1]).split(':');
      o.host = hp[0]; o.port = +(hp[1] || 9000); o.path = '/'; o.secure = location.protocol === 'https:' && hp[0] !== 'localhost';
    }
    return o;
  }
  function send(conn, msg) { try { if (conn && conn.open) conn.send(JSON.stringify(msg)); } catch (e) { /* closed */ } }
  function parse(data) { try { return typeof data === 'string' ? JSON.parse(data) : data; } catch (e) { return null; } }

  // Host: opens a room. h = { ready(code), message(conn, msg), closed(conn), error(text) }
  function host(code, h) {
    var peer = new root.Peer(PREFIX + code, options());
    var conns = [];
    peer.on('open', function () { h.ready(code); });
    peer.on('connection', function (conn) {
      conn.on('open', function () { conns.push(conn); });
      conn.on('data', function (d) { var m = parse(d); if (m) h.message(conn, m); });
      conn.on('close', function () { conns = conns.filter(function (c) { return c !== conn; }); h.closed(conn); });
      conn.on('error', function () { /* close follows */ });
    });
    peer.on('disconnected', function () { try { peer.reconnect(); } catch (e) { /* gone */ } });
    peer.on('error', function (err) { h.error(err.type || String(err)); });
    return {
      peer: peer,
      send: send,
      broadcast: function (msg) { conns.forEach(function (c) { send(c, msg); }); }
    };
  }

  // Phone: joins a room. h = { open(), message(msg), closed(), error(text) }
  function join(code, h) {
    var peer = new root.Peer(options()), conn = null, done = false;
    peer.on('open', function () {
      conn = peer.connect(PREFIX + code, { reliable: true });
      conn.on('open', function () { h.open(); });
      conn.on('data', function (d) { var m = parse(d); if (m) h.message(m); });
      conn.on('close', function () { if (!done) h.closed(); });
    });
    peer.on('error', function (err) { h.error(err.type || String(err)); });
    return {
      send: function (msg) { send(conn, msg); },
      close: function () { done = true; try { peer.destroy(); } catch (e) { /* gone */ } }
    };
  }

  root.Net = { host: host, join: join };
})(typeof self !== 'undefined' ? self : this);
