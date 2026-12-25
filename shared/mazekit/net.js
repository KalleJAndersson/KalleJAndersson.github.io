/* mazekit/net.js: phones talk straight to the host device over WebRTC (from nightbus/js/net.js: fix bugs in both).
 * PeerJS's free public broker only introduces them (room code -> peer id); after that, game messages go
 * device to device. No database, no accounts. Net.name('mygame') first, so that rooms of two games never meet.
 * For local tests: ?peer=127.0.0.1:9000 points at your own PeerJS server. */
(function (root) {
  'use strict';
  var PREFIX = 'mazekit-', PING = 2000, GONE = 9000;

  function options() {
    var m = /[?&]peer=([^&]+)/.exec(location.search), o = { debug: 0 };
    if (m) {
      var hp = decodeURIComponent(m[1]).split(':');
      o.host = hp[0]; o.port = +(hp[1] || 9000); o.path = '/'; o.secure = false;
    }
    return o;
  }
  function send(conn, msg) { try { if (conn && conn.open) conn.send(JSON.stringify(msg)); } catch (e) { /* closed */ } }
  function parse(data) { try { return typeof data === 'string' ? JSON.parse(data) : null; } catch (e) { return null; } }

  /* Host: opens a room. h = { ready(), message(pid, msg), gone(pid), error(type) }.
   * A phone says hello with its pid first; when it comes back after a drop, the new line replaces the old. */
  function host(code, h) {
    var peer = new root.Peer(PREFIX + code, options()), lines = {}, last = Date.now();
    peer.on('open', function () { h.ready(); });
    peer.on('connection', function (conn) {
      conn.on('data', function (d) {
        var m = parse(d);
        if (!m) return;
        if (m.t === 'hello') { conn.pid = String(m.pid || ''); lines[conn.pid] = conn; }
        if (!conn.pid || lines[conn.pid] !== conn) return;
        conn.seen = Date.now();
        if (m.t === 'ping') send(conn, { t: 'pong' }); else h.message(conn.pid, m);
      });
      conn.on('close', function () { drop(conn); });
      conn.on('error', function () { /* close follows */ });
    });
    function drop(conn) {
      if (!conn.pid || lines[conn.pid] !== conn) return;
      delete lines[conn.pid];
      h.gone(conn.pid);
    }
    peer.on('disconnected', function () { if (!peer.destroyed) try { peer.reconnect(); } catch (e) { /* gone */ } });
    peer.on('error', function (err) { h.error(err.type || String(err)); });
    // A phone that is switched off never says goodbye, so silence counts as gone.
    var timer = setInterval(function () {
      var now = Date.now(), slept = now - last > 4000;   // this device itself was asleep: don't blame the others
      last = now;
      Object.keys(lines).forEach(function (pid) {
        var c = lines[pid];
        if (slept) c.seen = now;
        else if (now - c.seen > GONE) { drop(c); try { c.close(); } catch (e) { /* gone */ } }
      });
    }, 1000);
    return {
      send: function (pid, msg) { send(lines[pid], msg); },
      pids: function () { return Object.keys(lines); },
      close: function () { clearInterval(timer); try { peer.destroy(); } catch (e) { /* gone */ } }
    };
  }

  /* Phone: joins a room and keeps coming back until closed.
   * h = { hello() -> msg, message(msg), lost(), error(type) } */
  function join(code, h) {
    var peer = null, conn = null, over = false, heard = Date.now(), timer = 0, retry = 0;
    function connect() {
      if (over) return;
      clearTimeout(retry);
      if (peer) try { peer.destroy(); } catch (e) { /* gone */ }
      var mine = peer = new root.Peer(options());
      heard = Date.now();
      peer.on('open', function () {
        if (mine !== peer) return;
        conn = peer.connect(PREFIX + code, { reliable: true });
        conn.on('open', function () { heard = Date.now(); send(conn, h.hello()); });
        conn.on('data', function (d) {
          if (mine !== peer) return;
          heard = Date.now();
          var m = parse(d);
          if (m && m.t !== 'pong') h.message(m);
        });
        conn.on('close', function () { if (mine === peer) again(); });
      });
      peer.on('error', function (err) { if (mine === peer && !over) { h.error(err.type || String(err)); again(); } });
    }
    function again() { if (over) return; h.lost(); clearTimeout(retry); retry = setTimeout(connect, 1500); }
    timer = setInterval(function () {
      if (Date.now() - heard > GONE + 3000) { heard = Date.now(); again(); } else send(conn, { t: 'ping' });
    }, PING);
    connect();
    return {
      send: function (msg) { send(conn, msg); },
      close: function () { over = true; clearInterval(timer); clearTimeout(retry); try { peer.destroy(); } catch (e) { /* gone */ } }
    };
  }

  root.Net = { host: host, join: join, name: function (game) { PREFIX = game + '-'; } };
})(this);
