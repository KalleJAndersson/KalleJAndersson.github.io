/*
 * Squeaky Peek Party: one big screen hosts, everyone joins on their phone.
 * Each round one player is the cleaner: they swipe the window on their phone and
 * every swipe shows up on the big screen. The others watch the big screen and
 * tap who they think lives there on their own phone. Turns rotate.
 *
 * The host runs the game. Window and cards come from a shared seed, so each phone
 * builds the same window itself; only the swipes and guesses travel.
 */
(function (root) {
  'use strict';
  var R = root.PeekParty, SP = root.SP;
  var $ = function (id) { return document.getElementById(id); };
  var SECTIONS = ['home', 'hLobby', 'hGame', 'hEnd', 'pJoin', 'pMsg', 'pClean', 'pGuess'];
  var COLORS = ['#ff4fa3', '#3b6fd6', '#2e9e57', '#f39c12', '#8e44ad', '#17a3a0', '#d63a2f', '#6d4c33'];

  function show(id) { SECTIONS.forEach(function (s) { $(s).classList.toggle('hidden', s !== id); }); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  var toastTimer;
  function toast(text, ms) {
    var t = $('ptoast'); t.textContent = text; t.classList.remove('hidden');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.add('hidden'); }, ms || 1800);
  }
  function windowFor(seed) { var s = SP.newRun(seed); SP.startStreet(s, SP.partyDef()); return s; }

  // Draws a row of resident cards into `box`. mark(i) -> '' | 'right' | 'wrong' | 'star'
  function cards(box, win, onTap, mark) {
    box.innerHTML = '';
    win.cards.forEach(function (c, i) {
      var d = el('div', 'card' + (mark ? ' ' + (mark(i) || '') : '')), cv = el('canvas');
      d.appendChild(cv); d.appendChild(el('div', 'nm', c.name));
      if (onTap) d.addEventListener('click', function () { onTap(i); });
      box.appendChild(d);
      requestAnimationFrame(function () {
        var cw = cv.clientWidth || 80, k = Math.min(3, window.devicePixelRatio || 1);
        cv.width = Math.round(cw * k); cv.height = Math.round(cw * SP.GH * k);
        var g = cv.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0);
        SPDraw.drawRoom(g, c.look, cw, { t: 0.6 });
      });
    });
  }

  // ======================================================================= host

  var H = null, net = null, W = null, hview = null;

  function fresh(code) {
    return { phase: 'lobby', code: code, players: {}, joinOrder: [], order: [], laps: 1, round: -1,
      cleaner: null, seed: 0, startAt: 0, deadline: 0, guesses: {}, guessers: [], result: null, final: null };
  }
  function plist() { return H.joinOrder.map(function (pid) { return H.players[pid]; }); }
  function online() { return plist().filter(function (p) { return p.online; }); }

  function publicState() {
    return {
      t: 'state', phase: H.phase, round: H.round, rounds: H.order.length, cleaner: H.cleaner,
      cleanerName: H.cleaner && H.players[H.cleaner] ? H.players[H.cleaner].name : '',
      seed: H.seed, startIn: Math.max(0, (H.startAt - Date.now()) / 1000), left: Math.max(0, (H.deadline - Date.now()) / 1000),
      guessed: Object.keys(H.guesses),
      players: plist().map(function (p) { return { pid: p.pid, name: p.name, color: p.color, guess: p.guess, clean: p.clean, online: p.online }; }),
      result: H.result, final: H.final
    };
  }
  function broadcast() { if (net) net.broadcast(publicState()); }

  function onMessage(conn, m) {
    if (m.t === 'hello') {
      var pid = String(m.pid || '').slice(0, 24), name = R.cleanName(m.name) || 'Player';
      if (!pid) return;
      var p = H.players[pid];
      if (!p) {
        if (H.joinOrder.length >= R.MAX_PLAYERS) { net.send(conn, { t: 'full' }); return; }
        p = H.players[pid] = { pid: pid, name: name, color: COLORS[H.joinOrder.length % COLORS.length], guess: 0, clean: 0, right: 0 };
        H.joinOrder.push(pid);
        if (H.phase !== 'lobby' && H.phase !== 'end') H.order.push(pid);   // late joiners clean at the end
        SPAudio.pop();
      }
      p.name = name; p.online = true; p.conn = conn; conn.pid = pid;
      net.send(conn, { t: 'welcome', pid: pid });
      render(); broadcast();
      return;
    }
    var me = H.players[conn.pid];
    if (!me || H.phase !== 'clean') return;
    var started = Date.now() >= H.startAt;
    if (m.t === 'sw' && conn.pid === H.cleaner && started) {
      if (m.a === 'b') SP.beginSwipe(W);
      else if (m.a === 'e') {
        var res = SP.endSwipe(W);
        if (res && res.good && res.combo >= 2) hview.floater('Combo ×' + res.combo + '!', 0.5, 0.3, '#ffe066');
      } else if (m.a === 'm') {
        var s = R.cleanSeg(m.s);
        if (!s || !W.win.swiping) return;
        var cleared = SP.wipe(W, s[0], s[1], s[2], s[3]);
        hview.remoteSeg(s[0], s[1], s[2], s[3], cleared);
      }
      renderSide();
    } else if (m.t === 'guess' && started && H.guessers.indexOf(conn.pid) >= 0 && !H.guesses[conn.pid]) {
      var card = +m.card;
      if (!(card >= 0 && card < W.win.cards.length)) return;
      H.guesses[conn.pid] = { card: card, secs: Math.round((Date.now() - H.startAt) / 100) / 10, used: W.win.used };
      SPAudio.coin();
      toast('✋ ' + me.name + ' guessed!');
      renderSide(); broadcast(); checkOver();
    }
  }
  function onClosed(conn) {
    var p = H.players[conn.pid];
    if (p && p.conn === conn) { p.online = false; render(); broadcast(); }
  }

  function startGame() {
    var pids = online().map(function (p) { return p.pid; });
    if (pids.length < 2) return;
    plist().forEach(function (p) { p.guess = 0; p.clean = 0; p.right = 0; });
    H.order = R.turnOrder(pids, H.laps, (Math.random() * 1e9) | 0);
    H.round = -1; H.final = null;
    nextRound();
  }
  function nextRound() {
    H.round++;
    while (H.round < H.order.length && !(H.players[H.order[H.round]] || {}).online) H.round++;
    if (H.round >= H.order.length || online().length < 2) { endGame(); return; }
    H.phase = 'clean';
    H.cleaner = H.order[H.round];
    H.seed = ((Math.random() * 2147483646) | 0) + 1;
    H.startAt = Date.now() + R.COUNTDOWN * 1000;
    H.deadline = H.startAt + R.LIMIT * 1000;
    H.guesses = {}; H.result = null;
    H.guessers = online().map(function (p) { return p.pid; }).filter(function (pid) { return pid !== H.cleaner; });
    W = windowFor(H.seed);
    hview.setState(W);
    show('hGame');
    fitHost();
    SPAudio.climb();
    render(); broadcast();
  }
  function checkOver() {
    if (H.phase !== 'clean') return;
    var waiting = H.guessers.filter(function (pid) { return !H.guesses[pid] && H.players[pid].online; });
    if (!waiting.length || Date.now() > H.deadline) reveal();
  }
  function reveal() {
    if (H.phase !== 'clean') return;
    H.phase = 'reveal';
    var r = R.scoreRound({ guessers: H.guessers, guesses: H.guesses, answer: W.win.answer, strokes: W.win.strokes, limit: R.LIMIT });
    Object.keys(r.guess).forEach(function (pid) { H.players[pid].guess += r.guess[pid]; if (r.guess[pid]) H.players[pid].right++; });
    H.players[H.cleaner].clean += r.clean;
    r.answer = W.win.answer; r.cards = {};
    Object.keys(H.guesses).forEach(function (pid) { r.cards[pid] = H.guesses[pid].card; });
    r.used = W.win.used;
    H.result = r;
    hview.reveal();
    SPAudio.hello();
    render(); broadcast();
  }
  function endGame() {
    H.phase = 'end';
    H.final = R.standings(plist().map(function (p) { return { pid: p.pid, name: p.name, color: p.color, guess: p.guess, clean: p.clean, right: p.right }; }));
    SPAudio.right();
    render(); broadcast();
  }

  function fitHost() {
    var box = $('hLeft');
    hview.fit(box.clientWidth - 20, box.clientHeight - 20);
  }

  function render() {
    if (H.phase === 'lobby') {
      show('hLobby');
      $('hCount').textContent = H.joinOrder.length;
      var box = $('hPlayers'); box.innerHTML = '';
      plist().forEach(function (p) {
        var d = el('div', 'pchip' + (p.online ? '' : ' off'), p.name);
        d.style.background = p.color;
        box.appendChild(d);
      });
      var n = online().length;
      $('hStart').disabled = n < 2;
      if (net && net.ready) $('hStatus').textContent = n < 2 ? 'Waiting for at least 2 phones…' : n + ' ready. Press Start!';
      return;
    }
    if (H.phase === 'end') {
      show('hEnd');
      var pod = $('hPodium'); pod.innerHTML = '';
      H.final.list.forEach(function (p, i) {
        var row = el('div', 'prow' + (i < 3 ? ' top' : ''));
        row.appendChild(el('span', 'medal', ['🥇', '🥈', '🥉'][i] || String(i + 1)));
        var nm = el('span', 'pname', p.name); nm.style.color = p.color; row.appendChild(nm);
        row.appendChild(el('span', 'ppts', p.total.toLocaleString('en')));
        row.appendChild(el('span', 'psub', '🔍 ' + p.guess + ' · 🧽 ' + p.clean));
        pod.appendChild(row);
      });
      var aw = $('hAwards'); aw.innerHTML = '';
      function award(icon, title, pid) { if (pid) aw.appendChild(el('div', 'award', icon + ' ' + title + ': ' + H.players[pid].name)); }
      award('🔍', 'Sharpest eyes', H.final.sharpest);
      award('🧽', 'Best cleaner', H.final.cleaner);
      return;
    }
    renderSide();
  }

  function renderSide() {
    var w = W.win, cl = H.players[H.cleaner];
    $('hRound').textContent = 'Round ' + (H.round + 1) + ' of ' + H.order.length;
    $('hPhase').innerHTML = '';
    var name = el('b', '', cl ? cl.name : '?'); if (cl) name.style.color = cl.color;
    if (H.phase === 'clean') { $('hPhase').appendChild(name); $('hPhase').appendChild(document.createTextNode(' is cleaning 🧽')); }
    else { $('hPhase').appendChild(document.createTextNode('It\'s ' + w.cards[w.answer].name + '!')); }
    $('hSwipes').textContent = '🧽 ' + w.used + ' of ' + w.strokes + ' swipes used';
    cards($('hCards'), w, null, H.phase === 'reveal' ? function (i) { return i === w.answer ? 'right' : 'off'; } : null);
    var list = $('hList'); list.innerHTML = '';
    plist().forEach(function (p) {
      var row = el('div', 'prow' + (p.online ? '' : ' off'));
      var nm = el('span', 'pname', p.name); nm.style.color = p.color; row.appendChild(nm);
      var st = '';
      if (p.pid === H.cleaner) st = '🧽';
      else if (H.phase === 'clean') st = H.guesses[p.pid] ? '✋' : '…';
      else if (H.result) st = H.result.guess[p.pid] ? '✅ +' + H.result.guess[p.pid] : H.guesses[p.pid] ? '❌' : '💤';
      if (p.pid === H.cleaner && H.result) st = '🧽 +' + H.result.clean;
      row.appendChild(el('span', 'pstat', st));
      row.appendChild(el('span', 'ppts', (p.guess + p.clean).toLocaleString('en')));
      list.appendChild(row);
    });
    $('hNext').classList.toggle('hidden', H.phase !== 'reveal');
    $('hNext').textContent = H.round + 1 < H.order.length ? 'Next round ▶' : 'See who won 🏆';
    $('hSkip').classList.toggle('hidden', H.phase !== 'clean');
  }

  function hostTick() {
    if (!H || H.phase !== 'clean') { $('hCount3').classList.add('hidden'); return; }
    var now = Date.now(), pre = (H.startAt - now) / 1000;
    $('hCount3').classList.toggle('hidden', pre <= 0);
    if (pre > 0) $('hCount3').textContent = Math.ceil(pre);
    var left = Math.max(0, Math.min(R.LIMIT, (H.deadline - now) / 1000));
    $('hTimer').querySelector('i').style.width = (100 * left / R.LIMIT) + '%';
    $('hTimer').querySelector('span').textContent = Math.ceil(left) + ' s';
    checkOver();
  }

  function joinUrl(code) {
    var base = location.origin + location.pathname;
    var extra = /[?&]peer=[^&]+/.exec(location.search);
    return base + '?room=' + code + (extra ? '&' + extra[0].slice(1) : '');
  }
  function openRoom(code, tries) {
    H = fresh(code);
    $('hCode').textContent = code;
    var url = joinUrl(code);
    $('hUrl').textContent = url.replace(/^https?:\/\//, '').replace(/\?.*$/, '');
    var box = $('hQr'); box.innerHTML = '';
    if (root.qrcode) { var q = root.qrcode(0, 'M'); q.addData(url); q.make(); box.innerHTML = q.createSvgTag({ cellSize: 5, margin: 2, scalable: true }); }
    render();
    net = root.Net.host(code, {
      ready: function () { net.ready = true; render(); },
      message: onMessage,
      closed: onClosed,
      error: function (type) {
        if (type === 'unavailable-id' && tries < 5) { openRoom(R.roomCode(), tries + 1); return; }
        if (/network|server-error|socket/.test(type)) $('hStatus').textContent = '⚠️ Can\'t reach the matchmaking service. Check the internet and reload.';
      }
    });
  }

  function startHost() {
    document.body.classList.add('host');
    hview = new SPGlass($('hGlass'), { input: false });
    openRoom(R.roomCode(), 0);
    [].forEach.call(document.querySelectorAll('.lap'), function (b) {
      b.onclick = function () {
        H.laps = +b.dataset.laps;
        [].forEach.call(document.querySelectorAll('.lap'), function (o) { o.classList.toggle('on', o === b); });
      };
    });
    $('hStart').onclick = startGame;
    $('hNext').onclick = nextRound;
    $('hSkip').onclick = reveal;
    $('hAgain').onclick = startGame;
    $('hShare').onclick = function () {
      var text = '🧽🎉 Squeaky Peek Party results\n';
      H.final.list.forEach(function (p, i) { text += (['🥇', '🥈', '🥉'][i] || (i + 1) + '.') + ' ' + p.name + ' ' + p.total + '\n'; });
      text += 'https://kallejandersson.github.io/squeakypeek/party.html';
      if (navigator.share) navigator.share({ text: text }).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { toast('Copied!'); });
    };
    window.addEventListener('resize', function () { if (H && H.phase !== 'lobby') fitHost(); });
    setInterval(hostTick, 200);
    var last = performance.now();
    (function loop(now) {
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (H && W && (H.phase === 'clean' || H.phase === 'reveal')) hview.frame(dt);
      requestAnimationFrame(loop);
    })(last);
    window.__host = { H: function () { return H; }, W: function () { return W; } };
  }

  // ====================================================================== phone

  var P = { pid: '', conn: null, st: null, seed: 0, S: null, view: null, startLocal: 0, endLocal: 0, guessed: -1 };

  function myPid() {
    var id = '';
    try { id = sessionStorage.getItem('pp.pid') || ''; } catch (e) { /* private */ }
    if (!id) { id = 'p' + Math.random().toString(36).slice(2, 10); try { sessionStorage.setItem('pp.pid', id); } catch (e) { /* private */ } }
    return id;
  }
  function msg(icon, title, text) {
    show('pMsg');
    $('pMsgIcon').textContent = icon; $('pMsgTitle').textContent = title; $('pMsgText').textContent = text;
  }

  function startPhone(room) {
    show('pJoin');
    $('pCode').value = room || '';
    // A name the site made up ("The Sleepy Player") says nothing to friends in the room: leave it blank.
    try { $('pName').value = (localStorage.getItem('lb.name') || '').replace(/^The \S+ Player$/, '') || localStorage.getItem('pp.name') || ''; } catch (e) { /* private */ }
    $('pGo').onclick = function () {
      SPAudio.unlock();
      var code = R.cleanCode($('pCode').value), name = R.cleanName($('pName').value);
      if (code.length !== 4) { $('pErr').textContent = 'The room code has 4 letters.'; return; }
      if (!name) { $('pErr').textContent = 'Type your name.'; return; }
      try { localStorage.setItem('pp.name', name); } catch (e) { /* private */ }
      $('pErr').textContent = 'Joining…';
      P.pid = myPid();
      P.conn = root.Net.join(code, {
        open: function () { P.conn.send({ t: 'hello', pid: P.pid, name: name }); },
        message: phoneMessage,
        closed: function () { msg('📴', 'Disconnected', 'Reload the page to join again.'); },
        error: function (type) {
          $('pErr').textContent = type === 'peer-unavailable' ? 'No room with that code. Check the big screen.' : 'Could not connect (' + type + '). Same Wi-Fi helps.';
          show('pJoin');
        }
      });
    };
    P.view = new SPGlass($('pGlass'), {
      input: true,
      canSwipe: function () { return P.st && P.st.phase === 'clean' && Date.now() >= P.startLocal && Date.now() < P.endLocal; },
      onSwipeStart: function () { P.conn.send({ t: 'sw', a: 'b' }); },
      onSeg: function (x0, y0, x1, y1) {
        var k = 10000;
        P.conn.send({ t: 'sw', a: 'm', s: [Math.round(x0 * k) / k, Math.round(y0 * k) / k, Math.round(x1 * k) / k, Math.round(y1 * k) / k] });
      },
      onSwipeEnd: function () { P.conn.send({ t: 'sw', a: 'e' }); },
      onBlocked: function () { if (P.S && P.S.win.used >= P.S.win.strokes) toast('Out of swipes!'); },
      onDry: function () { toast('Ran dry. Lift and swipe again.', 1200); }
    });
    var last = performance.now();
    (function loop(now) {
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (P.st && P.st.phase === 'clean' && P.st.cleaner === P.pid && P.S) { P.view.frame(dt); phoneHud(); }
      if (P.st && P.st.phase === 'clean' && P.st.cleaner !== P.pid) guessTimer();
      requestAnimationFrame(loop);
    })(last);
  }

  function phoneHud() {
    var w = P.S.win, box = $('pSponges');
    if (box.children.length !== w.strokes) { box.innerHTML = ''; for (var i = 0; i < w.strokes; i++) box.appendChild(el('div', 'sponge')); }
    for (var j = 0; j < w.strokes; j++) box.children[j].classList.toggle('used', j < w.used);
    var pre = (P.startLocal - Date.now()) / 1000, left = (P.endLocal - Date.now()) / 1000;
    $('pTime').textContent = pre > 0 ? 'Get ready… ' + Math.ceil(pre) : left > 0 ? Math.ceil(left) + ' s' : 'Time!';
  }
  function guessTimer() {
    var pre = (P.startLocal - Date.now()) / 1000, left = Math.max(0, (P.endLocal - Date.now()) / 1000);
    $('pTimer').querySelector('i').style.width = (100 * Math.min(1, left / R.LIMIT)) + '%';
    $('pTimer').querySelector('span').textContent = pre > 0 ? 'Get ready… ' + Math.ceil(pre) : Math.ceil(left) + ' s';
  }

  function phoneMessage(m) {
    if (m.t === 'full') { msg('😅', 'The room is full', 'Up to 8 players.'); return; }
    if (m.t === 'welcome') { msg('🎉', 'You\'re in!', 'Look at the big screen. The game starts soon.'); return; }
    if (m.t !== 'state') return;
    var prev = P.st;
    P.st = m;
    var me = null;
    m.players.forEach(function (p) { if (p.pid === P.pid) me = p; });
    if (m.phase === 'lobby') { msg('🎉', 'You\'re in!', 'Waiting for the host to press Start.'); return; }
    if (m.phase === 'clean') {
      if (!prev || prev.seed !== m.seed || prev.phase !== 'clean') {
        P.startLocal = Date.now() + m.startIn * 1000;
        P.endLocal = P.startLocal + R.LIMIT * 1000;
        P.seed = m.seed; P.guessed = -1;
        P.S = windowFor(m.seed);
        if (m.cleaner === P.pid) {
          show('pClean');
          P.view.setState(P.S);
          var w = P.S.win;
          cards($('pSecret'), w, null, function (i) { return i === w.answer ? 'star' : 'off'; });
          requestAnimationFrame(function () {
            var box = $('pGlassWrap');
            P.view.fit(box.clientWidth, box.clientHeight);
          });
          SPAudio.climb();
        } else {
          show('pGuess');
          $('pGuessWho').textContent = '🧽 ' + m.cleanerName + ' is cleaning.';
          $('pLocked').textContent = '';
          cards($('pCards'), P.S.win, phoneGuess);
        }
      }
      return;
    }
    if (m.phase === 'reveal' && m.result) {
      var r = m.result, real = P.S ? P.S.win.cards[r.answer].name : '';
      if (m.cleaner === P.pid) msg('🧽', r.right.length + ' of ' + (r.right.length + r.wrong.length + r.missed.length) + ' got it', 'It was ' + real + '. Your cleaning earned +' + r.clean + ' points.');
      else if (r.guess[P.pid]) msg('✅', 'Right! +' + r.guess[P.pid], 'It was ' + real + '. Total: ' + (me ? me.guess + me.clean : 0));
      else msg(r.cards[P.pid] != null ? '❌' : '💤', r.cards[P.pid] != null ? 'Not this time' : 'Too slow!', 'It was ' + real + '.');
      if (r.guess[P.pid]) SPAudio.right(); else if (m.cleaner !== P.pid) SPAudio.wrong();
      return;
    }
    if (m.phase === 'end' && m.final) {
      var rank = 0;
      m.final.list.forEach(function (p, i) { if (p.pid === P.pid) rank = i + 1; });
      msg(['🥇', '🥈', '🥉'][rank - 1] || '🎉', rank ? 'You came #' + rank : 'Game over', me ? (me.guess + me.clean).toLocaleString('en') + ' points. See the big screen!' : '');
    }
  }

  function phoneGuess(i) {
    if (P.guessed >= 0 || !P.st || P.st.phase !== 'clean') return;
    if (Date.now() < P.startLocal) { toast('Wait for it…'); return; }
    P.guessed = i;
    P.conn.send({ t: 'guess', card: i });
    SPAudio.pop();
    [].forEach.call($('pCards').children, function (c, k) { c.classList.toggle(k === i ? 'picked' : 'off', true); });
    $('pLocked').textContent = '🔒 Locked in! Wait for the reveal.';
  }

  // ====================================================================== start

  function start() {
    var c = $('homeArt'), k = Math.min(3, window.devicePixelRatio || 1), w = 150;
    c.width = w * k; c.height = Math.round(w * SP.GH * k);
    var g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0);
    var look = SP.makeResident(SP.rng(31)); look.hat = 'flowers'; look.pet = 'parrot';
    SPDraw.drawRoom(g, look, w, { t: 1, story: 'disco' });
    $('btnHost').onclick = function () { SPAudio.unlock(); startHost(); };
    $('btnJoin').onclick = function () { SPAudio.unlock(); startPhone(''); };
    var m = /[?&]room=([A-Za-z]{4})/.exec(location.search);
    if (m) { startPhone(R.cleanCode(m[1])); return; }
    show('home');
  }
  document.addEventListener('DOMContentLoaded', start);
})(typeof self !== 'undefined' ? self : this);
