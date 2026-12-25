/* Find Dermot: Hide & Seek Party: the host screen (TV or laptop). It runs the game and
 * every phone follows the state it broadcasts. */
(function (root) {
  'use strict';
  var R = root.PartyRules, U = root.UI, $ = U.$;
  var COUNTDOWN = 3;

  var S = null, net = null, view = null, tickTimer = null;

  function fresh(code) {
    return { phase: 'lobby', code: code, players: {}, joinOrder: [], order: [], laps: 1, round: -1,
      hider: null, seed: 0, place: null, look: null, pos: null, seekers: [], found: {}, startAt: 0, deadline: 0, result: null, final: null };
  }
  function playerList() { return S.joinOrder.map(function (pid) { return S.players[pid]; }); }
  function online() { return playerList().filter(function (p) { return p.online; }); }

  // ---------- network ----------
  function publicState() {
    var showDermot = S.phase === 'seek' || S.phase === 'reveal';
    return {
      t: 'state', phase: S.phase, round: S.round, rounds: S.order.length, hider: S.hider,
      hiderName: S.hider && S.players[S.hider] ? S.players[S.hider].name : '',
      seed: S.seed, place: S.place, look: showDermot ? S.look : null, pos: showDermot ? S.pos : null,
      seekers: S.seekers, found: S.found, startIn: S.phase === 'seek' ? Math.max(0, (S.startAt - Date.now()) / 1000) : 0,
      players: playerList().map(function (p) { return { pid: p.pid, name: p.name, color: p.color, hide: p.hide, seek: p.seek, online: p.online }; }),
      result: S.result, final: S.final
    };
  }
  function broadcast() { if (net) net.broadcast(publicState()); }

  function onMessage(conn, m) {
    if (m.t === 'hello') {
      var pid = String(m.pid || '').slice(0, 24), name = R.cleanName(m.name) || 'Player';
      if (!pid) return;
      var p = S.players[pid];
      if (!p) {
        if (S.joinOrder.length >= R.MAX_PLAYERS) { net.send(conn, { t: 'full' }); return; }
        p = S.players[pid] = { pid: pid, name: name, color: U.COLORS.indexOf(m.color) >= 0 ? m.color : U.COLORS[S.joinOrder.length % 8], hide: 0, seek: 0 };
        S.joinOrder.push(pid);
        if (S.phase !== 'lobby' && S.phase !== 'end') S.order.push(pid); // late joiners hide at the end
        U.sound.join();
      }
      p.name = name; p.online = true; p.conn = conn; conn.pid = pid; p.seen = Date.now();
      net.send(conn, { t: 'welcome', pid: pid });
      render(); broadcast();
      return;
    }
    var me = S.players[conn.pid];
    if (!me) return;
    if (me.conn === conn) {
      me.seen = Date.now();
      if (m.t === 'ping') {
        me.pings = true;
        if (!me.online) { me.online = true; render(); broadcast(); }
        return;
      }
    }
    if (m.t === 'hide' && S.phase === 'dress' && conn.pid === S.hider) {
      var look = R.cleanLook(m.look), place = R.placeById(m.place).id;
      var scene = R.generateScene(place, S.seed, look, null);
      var spot = R.nearestSpot(scene, +m.x || 0, +m.y || 0);
      if (!spot) { net.send(conn, { t: 'badspot' }); return; }
      S.look = look; S.place = place; S.pos = { x: spot.x, y: spot.y, flip: !!m.flip };
      startSeek();
    } else if (m.t === 'found' && S.phase === 'seek' && S.seekers.indexOf(conn.pid) >= 0 && S.found[conn.pid] == null) {
      var secs = Math.max(0, Math.min(R.LIMIT + 1, +m.secs || 0));
      S.found[conn.pid] = Math.round(secs * 10) / 10;
      U.sound.shutter();
      U.toast('📸 ' + me.name + ' found him!');
      render(); broadcast(); checkRoundOver();
    }
  }
  function onClosed(conn) {
    var p = S.players[conn.pid];
    if (p && p.conn === conn) { p.online = false; render(); broadcast(); }
  }

  // ---------- flow ----------
  function startGame() {
    var pids = online().map(function (p) { return p.pid; });
    if (pids.length < 2) return;
    playerList().forEach(function (p) { p.hide = 0; p.seek = 0; });
    S.order = R.turnOrder(pids, S.laps, (Math.random() * 1e9) | 0);
    S.round = -1; S.final = null;
    nextRound();
  }
  function nextRound() {
    S.round++;
    while (S.round < S.order.length && !(S.players[S.order[S.round]] || {}).online) S.round++;
    if (S.round >= S.order.length || online().length < 2) { endGame(); return; }
    S.phase = 'dress'; S.hider = S.order[S.round];
    S.seed = (Math.random() * 2147483647) | 0; S.place = null; S.look = null; S.pos = null;
    S.found = {}; S.result = null;
    S.seekers = online().map(function (p) { return p.pid; }).filter(function (pid) { return pid !== S.hider; });
    view.setScene(R.generateScene(R.PLACES[S.round % R.PLACES.length].id, S.seed, R.CLASSIC, null));
    view.dim = 0.3;
    render(); broadcast();
  }
  function startSeek() {
    S.phase = 'seek';
    S.startAt = Date.now() + COUNTDOWN * 1000;
    S.deadline = S.startAt + R.LIMIT * 1000 + 1500;
    var scene = R.generateScene(S.place, S.seed, S.look, S.pos);
    view.setScene(scene); view.dim = 0;
    U.sound.fanfare();
    render(); broadcast();
  }
  function checkRoundOver() {
    if (S.phase !== 'seek') return;
    var waiting = S.seekers.filter(function (pid) { return S.found[pid] == null && S.players[pid].online; });
    if (!waiting.length || Date.now() > S.deadline) reveal();
  }
  function reveal() {
    S.phase = 'reveal';
    S.result = R.scoreRound(S.hider, S.seekers, S.found);
    Object.keys(S.result.seek).forEach(function (pid) { S.players[pid].seek += S.result.seek[pid]; });
    S.players[S.hider].hide += S.result.hide;
    view.ring = { x: S.pos.x, y: S.pos.y };
    view.lookAt(S.pos.x, S.pos.y - 24, 3.2);
    U.sound.shutter();
    render(); broadcast();
  }
  function endGame() {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    S.phase = 'end';
    var st = R.standings(playerList().map(function (p) { return { pid: p.pid, name: p.name, hide: p.hide, seek: p.seek }; }));
    S.final = st;
    U.sound.fanfare();
    render(); broadcast();
  }

  // ---------- drawing the host screen ----------
  function portraitRow(p, extra) {
    return '<span class="dot" style="background:' + p.color + '"></span><b>' + U.esc(p.name) + '</b>' + (extra || '');
  }
  function render() {
    var ph = S.phase;
    if (ph === 'lobby') {
      U.show('h-lobby');
      document.body.classList.remove('side-on');
      var list = $('h-players'); list.innerHTML = '';
      playerList().forEach(function (p) {
        var d = U.el('div', 'pchip' + (p.online ? '' : ' off'));
        d.innerHTML = portraitRow(p);
        list.appendChild(d);
      });
      $('h-count').textContent = S.joinOrder.length;
      $('h-start').disabled = online().length < 2;
      $('h-status').textContent = online().length < 2 ? 'Waiting for at least 2 phones…' : 'Ready when you are!';
      return;
    }
    if (ph === 'end') {
      U.show('h-end');
      document.body.classList.remove('side-on');
      renderEnd();
      return;
    }
    U.show('h-side');
    document.body.classList.add('side-on');
    view.resize();
    var hider = S.players[S.hider];
    $('h-round').textContent = 'Round ' + (S.round + 1) + ' of ' + S.order.length;
    $('h-next').classList.toggle('hidden', ph !== 'reveal');
    $('h-skip').classList.toggle('hidden', ph !== 'seek' && ph !== 'dress');
    $('h-skip').textContent = ph === 'dress' ? 'Skip this hider' : 'End round';
    $('h-next').textContent = S.round + 1 >= S.order.length ? '🏆 See results' : 'Next round ▶';
    var lst = $('h-list'); lst.innerHTML = '';
    if (ph === 'dress') {
      $('h-phase-title').innerHTML = '🙈 <b>' + U.esc(hider.name) + '</b> is dressing up Dermot and hiding him…';
      $('h-wanted').classList.add('shuffle');
      $('h-timer').textContent = ''; $('h-bar').classList.add('hidden');
    } else {
      $('h-wanted').classList.remove('shuffle');
      root.portrait($('h-wanted'), S.look);
      $('h-bar').classList.toggle('hidden', ph !== 'seek');
      $('h-phase-title').innerHTML = ph === 'seek' ? '🔍 Find this Dermot!<br><small>Hidden by ' + U.esc(hider.name) + '</small>' : '📸 Here he was!';
    }
    playerList().forEach(function (p) {
      var row = U.el('div', 'prow' + (p.online ? '' : ' off'));
      var status = '';
      if (p.pid === S.hider) status = ph === 'reveal' ? '<em>🙈 +' + S.result.hide + '</em>' : '<em>🙈 hiding</em>';
      else if (S.seekers.indexOf(p.pid) >= 0) {
        var f = S.found[p.pid];
        if (ph === 'reveal') status = '<em>' + (f != null ? '✓ ' + f.toFixed(1) + 's ' : '✗ ') + '+' + S.result.seek[p.pid] + '</em>';
        else if (ph === 'seek') status = '<em>' + (f != null ? '✓ ' + f.toFixed(1) + 's' : '🔍') + '</em>';
      } else status = '<em>next round</em>';
      row.innerHTML = portraitRow(p, status + '<span class="pts">' + (p.hide + p.seek) + '</span>');
      lst.appendChild(row);
    });
    if (ph === 'dress') shuffleFace();
  }
  var shuffleT = 0;
  function shuffleFace() {
    clearTimeout(shuffleT);
    if (!S || S.phase !== 'dress') return;
    root.portrait($('h-wanted'), R.randomLook(Math.random), true);
    shuffleT = setTimeout(shuffleFace, 450);
  }
  function renderEnd() {
    var st = S.final, pod = $('h-podium'); pod.innerHTML = '';
    var medals = ['🥇', '🥈', '🥉'];
    st.list.slice(0, 3).forEach(function (p, i) {
      var c = U.el('div', 'pod p' + (i + 1));
      var pl = S.players[p.pid];
      c.innerHTML = '<div class="medal">' + medals[i] + '</div><span class="dot big" style="background:' + pl.color + '"></span><b>' + U.esc(p.name) + '</b><div class="tot">' + p.total + '</div>';
      pod.appendChild(c);
    });
    var aw = $('h-awards'); aw.innerHTML = '';
    if (st.bestHider) aw.innerHTML += '<div class="award">🙈 Sneakiest hider: <b>' + U.esc(S.players[st.bestHider].name) + '</b> (' + S.players[st.bestHider].hide + ')</div>';
    if (st.bestSeeker) aw.innerHTML += '<div class="award">🔍 Sharpest eyes: <b>' + U.esc(S.players[st.bestSeeker].name) + '</b> (' + S.players[st.bestSeeker].seek + ')</div>';
    var tb = '<table><tr><th></th><th>🙈 Hiding</th><th>🔍 Finding</th><th>Total</th></tr>';
    st.list.forEach(function (p, i) { tb += '<tr><td>' + (i + 1) + '. ' + U.esc(p.name) + '</td><td>' + p.hide + '</td><td>' + p.seek + '</td><td><b>' + p.total + '</b></td></tr>'; });
    $('h-table').innerHTML = tb + '</table>';
  }

  // A phone that dies or closes its tab often never closes the connection, so players whose
  // heartbeat stops for 8 s count as gone (only phones that send pings; older pages don't).
  var GONE_MS = 8000;
  function checkGone() {
    var now = Date.now(), changed = false;
    playerList().forEach(function (p) {
      if (p.online && p.pings && now - (p.seen || 0) > GONE_MS) { p.online = false; changed = true; }
    });
    if (changed) { render(); broadcast(); }
  }

  function tick() {
    if (!S) return;
    checkGone();
    if (S.phase === 'seek') {
      var left = S.startAt - Date.now();
      if (left > 0) { $('h-timer').textContent = 'Starting in ' + Math.ceil(left / 1000) + '…'; $('h-bar').firstChild.style.width = '100%'; }
      else {
        var secs = Math.max(0, R.LIMIT - (Date.now() - S.startAt) / 1000);
        $('h-timer').textContent = '⏱ ' + Math.ceil(secs) + 's';
        $('h-timer').classList.toggle('hurry', secs < 15);
        $('h-bar').firstChild.style.width = (100 * secs / R.LIMIT) + '%';
      }
      checkRoundOver();
    } else if (S.phase === 'dress' && !(S.players[S.hider] || {}).online) {
      U.toast('The hider left, skipping their turn');
      nextRound();
    }
  }

  function joinUrl(code) {
    var base = location.origin + location.pathname.replace(/index\.html$/, '');
    var extra = /[?&]peer=[^&]+/.exec(location.search);
    return base + '?room=' + code + (extra ? '&' + extra[0].slice(1) : '');
  }
  function drawQr(text) {
    var box = $('h-qr'); box.innerHTML = '';
    if (!root.qrcode) return;
    var q = root.qrcode(0, 'M'); q.addData(text); q.make();
    box.innerHTML = q.createSvgTag({ cellSize: 5, margin: 2, scalable: true });
  }

  function open(code, tries) {
    S = fresh(code);
    $('h-code').textContent = code;
    var url = joinUrl(code);
    $('h-url').textContent = url.replace(/^https?:\/\//, '').replace(/\?.*$/, '');
    drawQr(url);
    render();
    net = root.Net.host(code, {
      ready: function () { $('h-status').textContent = 'Waiting for at least 2 phones…'; },
      message: onMessage,
      closed: onClosed,
      error: function (type) {
        if (type === 'unavailable-id' && tries < 5) { open(R.roomCode(), tries + 1); return; }
        if (type === 'network' || type === 'server-error' || type === 'socket-error' || type === 'socket-closed') {
          $('h-status').textContent = '⚠️ Can\'t reach the matchmaking service. Check the internet and reload.';
        }
      }
    });
  }

  function start(v) {
    view = v;
    view.opts.slow = false;
    view.setScene(R.generateScene('funfair', 7, R.CLASSIC, null));
    view.dim = 0.3;
    open(R.roomCode(), 0);
    Array.prototype.forEach.call(document.querySelectorAll('.lap'), function (b) {
      b.onclick = function () {
        S.laps = +b.dataset.laps;
        Array.prototype.forEach.call(document.querySelectorAll('.lap'), function (o) { o.classList.toggle('on', o === b); });
      };
    });
    $('h-start').onclick = startGame;
    $('h-next').onclick = nextRound;
    $('h-skip').onclick = function () {
      if (S.phase === 'dress') { U.toast('Skipped ' + (S.players[S.hider] || {}).name + '\'s turn'); nextRound(); }
      else if (S.phase === 'seek') reveal();
    };
    $('h-again').onclick = startGame;
    $('h-share').onclick = function () {
      var st = S.final, text = '🙈🔍 Find Dermot: Hide & Seek Party\n';
      st.list.forEach(function (p, i) { text += (['🥇', '🥈', '🥉'][i] || (i + 1) + '.') + ' ' + p.name + ' ' + p.total + '\n'; });
      text += 'https://kallejandersson.github.io/find-dermot-2/';
      if (navigator.share) navigator.share({ text: text }).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { U.toast('Copied!'); });
    };
    clearInterval(tickTimer);
    tickTimer = setInterval(tick, 250);
    window.__host = { S: function () { return S; }, view: view };
  }

  root.Host = { start: start };
})(typeof self !== 'undefined' ? self : this);
