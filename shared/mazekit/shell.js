/* mazekit/shell.js: the frame around a bomb maze game: title, controls, playing alone, playing with friends.
 *   MazeKit.start({ rules, theme, sounds, pics: [[text, draw(c)], ...], line(view, p) -> html for the player's own row,
 *                   chip(view, p) -> text by a player's head, say: { perk: {...}, hurry, ... }, tint: { boom colours } })
 * Optional: fade 'r,g,b', the colour the board melts into on the title.
 * Playing alone: rounds against more and better computer players, three lives, the points go to <folder>.v1 {best}.
 * With friends: one device is the host and runs the round (core.js). It sends everything there is to draw 20 times a
 * second; the others send only where they steer, and walk their own player at once so that it never feels late. */
(function (root) {
  'use strict';
  var K = root.PlayKit, M = root.Maze, D = root.MazePaint, A = root.Art, N = root.Animals, doc = root.document;
  var SEND = 0.05, BOTS = ['Pip', 'Mo', 'Taffy', 'Bo', 'Dot'];
  function $(id) { return doc.getElementById(id); }
  function el(tag, cls, text) { var e = doc.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function store(k, v) { try { if (v === undefined) return root.localStorage.getItem(k) || ''; root.localStorage.setItem(k, v); } catch (e) { /* private mode */ } return ''; }
  function clean(n) { return String(n || '').replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, 12); }

  function start(o) {
    var R = o.rules, T = o.theme, id = R.id, st, geo = { s: 30, ox: 0, oy: 0 }, dirty = true, time = 0, acc = 0, shake = 0, puffs = [], words = [], fly = [];
    // mode: title | solo | host | guest; g: the round being shown (the real one, or the last picture from the host)
    var mode = 'title', g = null, seats = [], me = -1, off = [], calmEnd = 0, touch = root.matchMedia('(pointer: coarse)').matches;
    var look = store(id + '.look'); if (D.LOOKS.indexOf(look) < 0) look = D.LOOKS[(Math.random() * 5) | 0];
    var save = { best: 0, plays: 0 }; try { save = Object.assign(save, JSON.parse(store(id + '.v1') || '{}')); } catch (e) { /* fresh */ }
    var run = null, input = [0, 0, 0, 0];

    // ---------- page ----------
    $('title').insertAdjacentHTML('beforeend', '<div class="gap"></div><div class="pics" aria-hidden="true"></div><div class="keys" aria-hidden="true"><kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd> + <kbd>Space</kbd></div>' +
      '<div class="row"><button class="face" id="face" aria-label="Change animal"></button><button id="playBtn" class="big">▶ Play</button></div>' +
      '<button id="partyBtn" class="big alt">👥 Play with friends</button><p class="best" id="best"></p>');
    var play = el('section', 'screen'); play.id = 'play';
    play.innerHTML = '<div class="hud"><button id="back" aria-label="Leave">🏠</button><span id="round"></span><span class="grow" id="score"></span><span id="lives"></span><span id="clock"></span><button id="mute"></button></div><div id="chips"></div>' +
      '<div id="sign"><b></b><span></span></div><div id="big"></div><div id="toast" class="toast"></div><div id="pad"><div id="stick"><i></i></div><button id="drop" aria-label="Drop"></button></div><div id="mine"></div>' +
      '<div id="card" class="card"><h2 id="cardTitle"></h2><p class="score" id="cardScore"></p><div class="list" id="cardList"></div><p id="cardText"></p><button id="main" class="big"></button><button id="side" class="big alt"></button></div>';
    var lobby = el('section', 'screen'); lobby.id = 'lobby';
    lobby.innerHTML = '<h2 id="lobbyTitle"></h2><div id="enter"><input id="name" maxlength="12" autocomplete="nickname" placeholder="Your name" aria-label="Your name"></div>' +
      '<div id="choose" class="list" style="align-items:center;gap:12px"><button id="hostBtn" class="big">New party</button><div class="row" style="display:flex;gap:8px"><input id="type" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="CODE" aria-label="Room code"><button id="joinBtn" class="big alt small">Join</button></div></div>' +
      '<div id="room" class="list" style="align-items:center;gap:12px"><div class="ticket"><div id="qr"></div><div><div id="code"></div><button id="invite" class="big alt small">Invite</button></div></div><div id="people" class="list"></div><div id="bots"><button id="less" aria-label="Fewer computer players">−</button><span id="many"></span><button id="more" aria-label="More computer players">+</button></div><button id="go" class="big">▶ Start</button><p id="wait"></p></div>' +
      '<p id="err" role="alert"></p><button id="leave" class="link">🏠 Home</button>';
    doc.body.insertBefore(play, $('title').nextSibling); doc.body.insertBefore(lobby, play.nextSibling);
    if (touch) doc.body.classList.add('touch');
    o.pics.forEach(function (p) { var d = el('div'), c = el('canvas'); c.width = 216; c.height = 162; d.appendChild(c); d.appendChild(el('span', '', p[0])); doc.querySelector('.pics').appendChild(d); p.cv = c; });
    function pics() { o.pics.forEach(function (p) { var c = p.cv.getContext('2d'); c.setTransform(2.16, 0, 0, 2.16, 108, 81); c.clearRect(-60, -50, 120, 100); p[1](c); }); }
    K.sounds(o.sounds); K.muteButton($('mute'));
    $('name').value = clean(store('lb.name'));
    function faces() { $('face').innerHTML = N.svg(look); }
    $('face').addEventListener('click', function () { look = D.LOOKS[(D.LOOKS.indexOf(look) + 1) % D.LOOKS.length]; store(id + '.look', look); faces(); K.sfx('tick'); });

    st = K.stage($('stage'));
    st.onfit = function () {
      var top = mode === 'title' ? 128 : 100, below = mode === 'title' ? 270 : touch ? 158 : 46;
      if (mode === 'title' && st.h < 620) { top = 96; below = 215; }
      geo.s = Math.floor(Math.min((st.w - 12) / M.W, (st.h - top - below) / (M.H + 0.25), 64)); if (mode === 'title') geo.s = Math.max(geo.s, Math.floor(Math.min((st.w - 12) / M.W, 34)));
      geo.ox = Math.round((st.w - geo.s * (M.W - 1)) / 2); geo.oy = Math.round(top + geo.s * 0.72);
      var end = geo.oy + geo.s * (M.H - 0.45), rest = st.h - end; if (mode !== 'title' && !touch) { var extra = Math.max(0, (rest - 46) / 2); geo.oy += Math.round(extra); end += extra; }
      $('mine').style.top = Math.round(end + 6) + 'px';
      var mid = Math.min(st.h - 74, end + 40 + (st.h - end - 40) * 0.5); $('drop').style.top = mid + 'px'; $('pad').style.top = '0'; home.x = Math.max(82, st.w * 0.24); home.y = mid; stick(home.x, home.y, 0, 0);
      K.dropPics(); dirty = true; pics();
      var c = $('drop').firstChild || $('drop').appendChild(el('canvas')); c.width = c.height = 176; var q = c.getContext('2d'); q.setTransform(1.5, 0, 0, 1.5, 88, 92); T.bomb(q, D.COLORS[Math.max(0, me)]);
      $('drop').style.setProperty('--drop', D.COLORS[Math.max(0, me)]);
    };

    // ---------- controls ----------
    var home = { x: 90, y: 600 }, finger = null, fx = 0, fy = 0, keys = [], KEY = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] };
    function stick(x, y, dx, dy) { var e = $('stick'); e.style.left = x + 'px'; e.style.top = y + 'px'; e.firstChild.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; }
    function steer(a) {
      if (a.join() === input.join()) return;
      input = a; if (mode === 'guest') net.send({ t: 'in', d: a }); if (g && g.P[me]) M.steer(g.P[me], a);
    }
    function pull(x, y) {
      var dx = x - fx, dy = y - fy, d = Math.hypot(dx, dy), far = 46;
      if (d > far) { fx += dx * (1 - far / d); fy += dy * (1 - far / d); dx = x - fx; dy = y - fy; d = far; }      // the middle follows the thumb
      stick(fx, fy, dx, dy);
      if (d < 11) { steer([0, 0, 0, 0]); return; }
      var ax = Math.abs(dx), ay = Math.abs(dy), X = Math.sign(dx), Y = Math.sign(dy);
      // Keep going the same way until the thumb clearly points another way.
      var flat = ax > ay * (input[0] ? 0.8 : 1.25), up = ay >= ax * (input[1] ? 0.8 : 1.25), wide = flat || (!up && ax > ay);
      if (wide) steer([X, 0, 0, ay > ax * 0.35 ? Y : 0]); else steer([0, Y, ax > ay * 0.35 ? X : 0, 0]);
    }
    function playing() { return (mode === 'solo' || mode === 'host' || mode === 'guest') && g && !$('card').classList.contains('show'); }
    play.style.pointerEvents = 'none';
    $('stage').addEventListener('pointerdown', function (e) {
      if (!playing() || finger !== null || e.pointerType === 'mouse') return;
      finger = e.pointerId; fx = e.clientX; fy = e.clientY; if (Math.hypot(fx - home.x, fy - home.y) < 62) { fx = home.x; fy = home.y; } pull(e.clientX, e.clientY);
      try { $('stage').setPointerCapture(finger); } catch (x) { /* gone */ }
    });
    $('stage').addEventListener('pointermove', function (e) { if (e.pointerId === finger) pull(e.clientX, e.clientY); });
    function lift(e) { if (e && e.pointerId !== finger) return; finger = null; stick(home.x, home.y, 0, 0); steer([0, 0, 0, 0]); }
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) { $('stage').addEventListener(t, lift); });
    function dropNow() { if (!playing()) return; if (mode === 'guest') net.send({ t: 'drop' }); else if (g.P[me]) g.P[me].want = 0.18; }
    $('drop').addEventListener('pointerdown', function (e) { e.preventDefault(); $('drop').classList.add('down'); dropNow(); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (t) { $('drop').addEventListener(t, function () { $('drop').classList.remove('down'); }); });
    $('drop').addEventListener('click', function (e) { if (e.detail === 0) dropNow(); });
    function keySteer() { var a = keys[keys.length - 1], b = keys[keys.length - 2]; a = a ? KEY[a] : [0, 0]; b = b ? KEY[b] : [0, 0]; steer([a[0], a[1], b[0], b[1]]); }
    root.addEventListener('keydown', function (e) {
      if (!playing() || e.ctrlKey || e.metaKey) return;
      var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (k === ' ' || k === 'Enter') { e.preventDefault(); if (doc.activeElement && doc.activeElement !== doc.body) doc.activeElement.blur(); if (!e.repeat) dropNow(); return; }
      if (!KEY[k]) return; e.preventDefault(); if (keys.indexOf(k) < 0) keys.push(k); keySteer();
    });
    root.addEventListener('keyup', function (e) { var k = e.key.length === 1 ? e.key.toLowerCase() : e.key, i = keys.indexOf(k); if (i >= 0) { keys.splice(i, 1); keySteer(); } });
    root.addEventListener('blur', function () { keys = []; lift(); });

    // ---------- a round ----------
    function screen(name) { ['title', 'play', 'lobby'].forEach(function (n) { $(n).classList.toggle('show', n === name); }); doc.body.classList.toggle('playing', name !== 'title'); }
    function begin(game, who, mine) {
      g = game; seats = who; me = mine; off = g.P.map(function () { return { x: 0, y: 0 }; }); puffs = []; words = []; fly = []; acc = 0; shake = 0; keys = []; lift(); st.fit();
      if (mode === 'title') return;
      $('card').classList.remove('show'); doc.body.classList.remove('done'); screen('play'); chips(true); $('mine').hidden = me < 0;
      var where = R.PLACES && R.PLACES[g.place], sign = $('sign'); sign.firstChild.textContent = [mode === 'solo' ? 'Round ' + run.n : '', where ? where.name : ''].filter(Boolean).join(' · '); sign.lastChild.textContent = where && where.tip || '';
    }
    var lastPlace = '';
    function place(n, alone) { return R.place ? lastPlace = R.place(n, alone, lastPlace, Math.random) : undefined; }
    function rnd() { return (Math.random() * 1e9) | 0; }
    function botLooks(n, taken) { var free = D.LOOKS.filter(function (l) { return taken.indexOf(l) < 0; }), out = []; while (out.length < n) out.push(free.splice((Math.random() * free.length) | 0, 1)[0]); return out; }
    function demo() {      // four computer players behind the title
      var looks = botLooks(4, []); mode = 'title'; run = null;
      begin(M.newGame(R, looks.map(function (l, i) { return { skill: 0.5 + i * 0.12 }; }), { seed: rnd(), ready: 0, crates: R.crates, place: place(0, false) }), looks.map(function (l) { return { look: l }; }), -1);
    }
    function title() { hang(); demo(); screen('title'); faces(); $('best').textContent = save.best ? '🏅 ' + save.best.toLocaleString('en') : ''; }

    // ---------- alone ----------
    function solo() { mode = 'solo'; run = { n: 1, score: 0, lives: 3 }; soloRound(); }
    function soloRound() {
      var bots = R.solo(run.n), looks = botLooks(bots.length, [look]); run.had = run.score; run.done = false;
      begin(M.newGame(R, [{}].concat(bots), { seed: rnd(), crates: R.crates, solo: true, place: place(run.n, true) }), [{ look: look, name: 'You' }].concat(looks.map(function (l) { return { look: l }; })), 0);
    }
    function soloEnd() {
      var won = g.winners.indexOf(0) >= 0; run.score = run.had + R.score(g, run.n, won);
      if (won) { run.n++; K.sfx('win'); card({ title: 'You win!', score: run.score, list: ranks(), main: ['▶ Round ' + run.n, soloRound], side: ['🏠 Home', stop] }); return; }
      run.lives--; K.sfx('lose');
      if (run.lives) { card({ title: o.say.lost, score: run.score, list: ranks(), text: '❤️'.repeat(run.lives), main: ['↻ Try again', soloRound], side: ['🏠 Home', stop] }); return; }
      finish();
    }
    function keep() { var better = run.score > save.best; if (root.Leaderboard && root.Leaderboard.season) root.Leaderboard.season({ score: run.score }); save.plays++; save.best = Math.max(save.best, run.score); store(id + '.v1', JSON.stringify(save)); return better; }
    function finish() {
      var better = keep(); mode = 'done';
      card({ title: better ? 'New best!' : 'Good game!', score: run.score, list: [], text: 'Round ' + run.n + (better ? '' : ' · best ' + save.best.toLocaleString('en')), main: ['▶ Again', solo], side: ['🏠 Home', title] });
      run = null; if (root.Mailbox) root.Mailbox.finished(); if (root.Leaderboard && root.Leaderboard.poll) root.Leaderboard.poll();
    }
    // Leaving keeps the points of the rounds that were played to the end.
    function stop() { if (run && run.score) { finish(); return; } title(); }
    function ranks() {
      return g.P.map(function (p, i) { return { look: seats[i].look, color: D.COLORS[i], name: seats[i].name || BOTS[(i - 1 + BOTS.length) % BOTS.length], win: g.winners.indexOf(i) >= 0, n: o.rank(g, p), text: o.chip(g, p) }; }).sort(function (a, b) { return b.win - a.win || b.n - a.n; });
    }
    function row(r) { var d = el('div', 'who' + (r.win ? ' win' : '') + (r.gone ? ' gone' : '')); d.style.background = r.color; d.innerHTML = N.svg(r.look); d.appendChild(el('b', '', r.name)); d.appendChild(el('span', '', r.text === undefined ? '' : r.text)); return d; }
    function card(c) {
      $('cardTitle').textContent = c.title; $('cardScore').textContent = c.score === undefined ? '' : c.score.toLocaleString('en'); $('cardScore').hidden = c.score === undefined;
      $('cardList').textContent = ''; c.list.forEach(function (r) { $('cardList').appendChild(row(r)); }); $('cardList').hidden = !c.list.length; $('cardText').textContent = c.text || ''; $('cardText').hidden = !c.text;
      [['main', c.main], ['side', c.side]].forEach(function (b) { var e = $(b[0]); e.hidden = !b[1]; if (b[1]) { e.textContent = b[1][0]; e.onclick = b[1][1]; } });
      lift(); $('card').classList.add('show'); doc.body.classList.add('done');
    }

    // ---------- with friends ----------
    // The host keeps `room`: { code, people: [{ pid, name, look, on, crowns }], bots: [{ look, crowns }], many, n, playing }
    var net = null, room = null, pid = 'p' + Math.random().toString(36).slice(2, 12), out = 0, news = [], next = 0, seen = null, wake = null, code = '';
    try { pid = root.sessionStorage.getItem(id + '.pid') || pid; root.sessionStorage.setItem(id + '.pid', pid); } catch (e) { /* private mode */ }
    function awake() { if (root.navigator.wakeLock) root.navigator.wakeLock.request('screen').then(function (w) { wake = w; }, function () { /* not allowed */ }); }
    function hang() { if (net) { var n = net; net = null; if (room) room.people.forEach(function (p) { n.send(p.pid, { t: 'bye' }); }); else n.send({ t: 'bye' }); setTimeout(n.close, 250); } room = null; seen = null; if (wake) { try { wake.release(); } catch (e) { /* gone */ } wake = null; } if (/^#room=/.test(root.location.hash)) root.history.replaceState(null, '', root.location.pathname + root.location.search); }
    function lib(then) {
      var list = ['nightbus/vendor/peerjs.min.js', 'shared/meet.js', 'nightbus/vendor/qrcode.js']; if (root.Peer && root.qrcode) { then(); return; }
      (function more() { var f = list.shift(); if (!f) { then(); return; } var s = el('script'); s.src = '../' + f; s.onload = more; s.onerror = function () { oops('No connection'); }; doc.body.appendChild(s); })();
    }
    function oops(text) { hang(); if (mode !== 'title') demo(); doors(); $('err').textContent = text; }
    function doors() { screen('lobby'); $('lobbyTitle').textContent = 'Play with friends'; $('enter').hidden = $('choose').hidden = false; $('room').hidden = true; $('err').textContent = ''; }
    function named() { var n = clean($('name').value); if (n) store('lb.name', n); return n; }
    function busy(on) { $('hostBtn').disabled = $('joinBtn').disabled = on; }

    function hostParty() {
      var abc = 'ABCDEFGHJKMNPQRSTUVWXYZ', r = new Uint32Array(4); root.crypto.getRandomValues(r); code = ''; r.forEach(function (x) { code += abc[x % abc.length]; });
      var mine = { code: code, people: [{ pid: pid, name: named() || 'Player 1', look: look, on: true, crowns: 0 }], bots: [], many: 1, n: 0, playing: false };
      $('err').textContent = '…'; busy(true); awake();
      lib(function () {
        root.Net.name(id); busy(false);
        room = mine;
        net = root.Net.host(code, {
          ready: function () { if (room !== mine) return; mode = 'title'; tell(); },
          error: function (e) { if (room === mine && !mine.n && !$('room').offsetParent && e !== 'peer-unavailable') oops('No connection'); },
          gone: function (who) { var p = person(who); if (room !== mine || !p) return; p.on = false; swap(p); tell(); },
          message: function (who, m) { if (room === mine) hear(who, m); }
        });
      });
    }
    function person(who) { return room && room.people.filter(function (p) { return p.pid === who; })[0]; }
    function seatOf(p) { for (var i = 0; i < seats.length; i++) if (seats[i].pid && seats[i].pid === p.pid) return i; return -1; }
    // Somebody who drops out is played by the computer until they are back.
    function swap(p) { if (!room.playing) return; var i = seatOf(p), q = g && g.P[i]; if (!q) return; q.skill = p.on ? undefined : 0.5; q.person = p.on; q.think = 0; q.tile = -1; q.go = M.at(q); q.dx = q.dy = q.sx = q.sy = 0; }
    function hear(who, m) {
      var p = person(who), i;
      if (m.t === 'hello') {
        if (!p) { if (room.people.length >= 12) { net.send(who, { t: 'full' }); return; } p = { pid: who, crowns: 0 }; room.people.push(p); K.sfx('perk'); }
        p.on = true; p.name = clean(m.name) || 'Player ' + (room.people.indexOf(p) + 1); p.look = freeLook(m.look, p); swap(p); tell();
        if (room.playing) net.send(who, roundFor(p)); return;
      }
      if (!p) return;
      if (m.t === 'bye') { p.on = false; swap(p); if (!room.playing) room.people.splice(room.people.indexOf(p), 1); tell(); return; }
      if (m.t === 'look') { p.look = freeLook(m.look, p); tell(); return; }
      if (!room.playing || !g || (i = seatOf(p)) < 0) return;
      if (m.t === 'in' && Array.isArray(m.d)) M.steer(g.P[i], m.d.map(function (v) { return Math.max(-1, Math.min(1, v | 0)); }));
      if (m.t === 'drop') g.P[i].want = 0.18;
    }
    // The animal somebody asks for, or the next one that nobody else has.
    function freeLook(l, p) {
      var k = Math.max(0, D.LOOKS.indexOf(l)), n = 0; function taken(x) { return room.people.some(function (q) { return q !== p && q.look === x; }); }
      while (n++ < D.LOOKS.length && taken(D.LOOKS[k])) k = (k + 1) % D.LOOKS.length; return D.LOOKS[k];
    }
    function humans() { return room.people.filter(function (p) { return p.on; }).slice(0, M.MAX); }
    function botCount() { var h = humans().length; return Math.max(h < 2 ? 1 : 0, Math.min(room.many, M.MAX - h)); }
    function toAll(m) { room.people.forEach(function (p) { if (p.on && p.pid !== pid) net.send(p.pid, m); }); }
    function lobbyView() { return { t: 'lobby', code: room.code, bots: botCount(), playing: room.playing, people: room.people.filter(function (p) { return p.on; }).map(function (p) { return { name: p.name, look: p.look, pid: p.pid }; }) }; }
    function tell() { if (!room) return; var v = lobbyView(); toAll(v); if (!room.playing) draw(v, true); }
    function draw(v, host) {
      mode = 'title'; screen('lobby'); $('lobbyTitle').textContent = ''; $('enter').hidden = $('choose').hidden = true; $('room').hidden = false; $('err').textContent = '';
      if ($('code').textContent !== v.code || !$('qr').firstChild) { $('code').textContent = v.code; try { var q = root.qrcode(0, 'M'); q.addData(link(v.code)); q.make(); $('qr').innerHTML = q.createSvgTag({ cellSize: 5, margin: 0, scalable: true }); } catch (e) { $('qr').textContent = ''; } }
      $('people').textContent = '';
      v.people.forEach(function (p, i) {
        var mine = p.pid === pid, d = row({ look: p.look, color: D.COLORS[i % 6], name: p.name });
        if (mine) { if (!room) look = p.look; var b = el('button'); b.setAttribute('aria-label', 'Change animal'); b.innerHTML = N.svg(p.look); d.replaceChild(b, d.firstChild); b.addEventListener('click', function () { look = D.LOOKS[(D.LOOKS.indexOf(look) + 1) % D.LOOKS.length]; store(id + '.look', look); if (host) { person(pid).look = look = freeLook(look, person(pid)); tell(); } else net.send({ t: 'look', look: look }); }); }
        $('people').appendChild(d);
      });
      $('many').textContent = '🤖 ' + v.bots; $('less').hidden = $('more').hidden = !host; $('go').hidden = !host; $('wait').textContent = host ? '' : v.playing ? 'You join in the next round' : 'The host starts the game';
    }
    function link(c) { return root.location.origin + root.location.pathname + root.location.search + '#room=' + c; }
    function roundFor(p) { return { t: 'round', n: room.n, seats: seats.map(function (s) { return { look: s.look, name: s.name, crowns: s.crowns, person: s.person }; }), you: seatOf(p), g: M.pack(g) }; }
    function partyStart() { room.people = room.people.filter(function (p) { return p.on; }); room.people.forEach(function (p) { p.crowns = 0; }); room.bots = []; room.n = 0; partyRound(); }
    function partyRound() {
      if (!room) return; next = 0;
      var h = humans(), b = botCount(), i; while (room.bots.length < b) { i = room.bots.length; room.bots.push({ name: BOTS[i], look: botLooks(1, h.map(function (p) { return p.look; }).concat(room.bots.map(function (q) { return q.look; })))[0], crowns: 0 }); }
      room.n++; room.playing = true; mode = 'host';
      var who = h.concat(room.bots.slice(0, b)).map(function (p) { return { pid: p.pid, look: p.look, name: p.name, crowns: p.crowns, person: !!p.pid, src: p }; });
      begin(M.newGame(R, who.map(function (s) { return s.pid ? {} : { skill: 0.45 }; }), { seed: rnd(), crates: R.crates, place: place(room.n, false) }), who, who.findIndex(function (s) { return s.pid === pid; })); news = []; out = 0;
      room.people.forEach(function (p) { if (p.on && p.pid !== pid) net.send(p.pid, roundFor(p)); }); tell();
    }
    function partyEnd() {
      g.winners.forEach(function (i) { seats[i].src.crowns++; seats[i].crowns++; });
      var most = Math.max.apply(null, seats.map(function (s) { return s.crowns; })), done = most >= R.crowns, champs = seats.filter(function (s) { return s.crowns === most; });
      if (done && champs.length > 1) done = false;      // both got there at once: one more round
      var m = { t: 'res', done: done, list: seats.map(function (s, i) { return { look: s.look, name: s.name, color: D.COLORS[i], win: done ? s.crowns === most : g.winners.indexOf(i) >= 0, n: s.crowns, text: '👑'.repeat(s.crowns), pid: 0 }; }).sort(function (a, b) { return b.n - a.n; }) };
      m.title = done ? champs[0].name + ' wins the party!' : !g.winners.length ? 'Nobody wins!' : g.winners.map(function (i) { return seats[i].name; }).join(' & ') + (g.winners.length > 1 ? ' win!' : ' wins!');
      toAll(m); result(m, true); if (!done) next = 5;
    }
    function result(m, host) {
      K.sfx('win'); if (m.done && root.Mailbox) root.Mailbox.finished(true);
      card({ title: m.title, list: m.list, text: m.done && !host ? 'Waiting for the host' : '', main: host ? (m.done ? ['▶ Play again', partyStart] : ['▶ Next round', partyRound]) : null, side: m.done && host ? ['👥 Players', demoBack] : m.done ? ['🏠 Home', title] : null });
    }
    function demoBack() { room.playing = false; var v = lobbyView(); demo(); draw(v, true); toAll({ t: 'lobby', code: v.code, bots: v.bots, people: v.people, playing: false, back: 1 }); }

    function join(c) {
      code = c; $('err').textContent = '…'; busy(true); awake();
      lib(function () {
        root.Net.name(id); busy(false); var tries = 0, inside = false, line;
        net = line = root.Net.join(c, {
          hello: function () { return { t: 'hello', pid: pid, name: named(), look: look }; },
          lost: function () { if (net !== line) return; if (inside) K.toast($('toast'), '📡'); if (++tries > (inside ? 12 : 2)) oops('No connection'); },
          error: function (e) { if (net !== line) return; if (e === 'peer-unavailable' && !inside) oops('No party with that code'); },
          message: function (m) {
            if (net !== line) return; tries = 0;
            if (!inside) { inside = true; root.history.replaceState(null, '', '#room=' + c); }      // a reload finds the way back
            if (m.t === 'bye') oops('The party is over'); else if (m.t === 'full') oops('The party is full');
            else if (m.t === 'lobby') { if (mode !== 'guest' || m.back) { if (mode === 'guest') demo(); draw(m, false); } }
            else if (m.t === 'round') { mode = 'guest'; seen = m; begin(M.unpack(R, m.g), m.seats, m.you); $('wait').textContent = ''; }
            else if (m.t === 's' && mode === 'guest') picture(m.g);
            else if (m.t === 'res' && mode === 'guest') result(m, false);
          }
        });
      });
    }
    // A new picture from the host. Everyone glides from where they were drawn; my own player keeps its own steps.
    function picture(s) {
      var old = g, fresh = M.unpack(R, s);
      fresh.P.forEach(function (p, i) {
        var q = old.P[i], w = off[i]; if (!q) return;
        if (i === me) {
          var far = Math.hypot(q.x - p.x, q.y - p.y) > 1.3 || p.stun > 0 || p.out !== q.out, k = input[0] || input[1] ? 0.12 : 0.35;
          if (!far) { p.x = q.x + (p.x - q.x) * k; p.y = q.y + (p.y - q.y) * k; }
          M.steer(p, input);
        } else { w.x += q.x - p.x; w.y += q.y - p.y; if (Math.hypot(w.x, w.y) > 1.5) w.x = w.y = 0; }
      });
      g = fresh; events(s.e);
    }

    // ---------- what the player sees and hears ----------
    function X(i) { return geo.ox + (i % M.W) * geo.s; } function Y(i) { return geo.oy + ((i / M.W) | 0) * geo.s; }
    function events(list) {
      var quiet = mode === 'title', s = quiet ? function () { /* the title is silent */ } : K.sfx, z = geo.s;
      list.forEach(function (e) {
        if (e.e === 'drop') s('drop', 1, e.p === me ? 1 : 0.4);
        if (e.e === 'boom') { s('boom', 0.85 + Math.random() * 0.3); if (!quiet) { shake = Math.min(1, shake + 0.35); K.buzz(12); } K.burst(puffs, X(e.i), Y(e.i), 10, o.bits(e.p), z * 6, z * 0.12, z * 9); if (e.s && !quiet) word(o.say.steal, X(e.i), Y(e.i), D.COLORS[e.p]); }
        if (e.e === 'crate') K.burst(puffs, X(e.i), Y(e.i), 5, o.chips, z * 4, z * 0.1, z * 10);
        if (e.e === 'eat') { s('eat', 0.9 + Math.random() * 0.3, e.p === me ? 1 : 0.12); K.burst(puffs, X(e.i), Y(e.i), 3, o.bits(e.p), z * 2.5, z * 0.08, z * 8); }
        if (e.e === 'perk' && e.p === me) { s('perk'); word(o.say[e.k], geo.ox + g.P[me].x * z, geo.oy + (g.P[me].y - 1) * z, '#fff'); }
        if (e.e === 'out' || e.e === 'splat') { var p = g.P[e.p], x = geo.ox + p.x * z, y = geo.oy + p.y * z; s('ouch', 1, 1); K.burst(puffs, x, y, 16, o.bits(e.by), z * 7, z * 0.13, z * 9); if (e.e === 'out') fly.push({ x: x, y: y, look: (seats[e.p] || {}).look, color: D.COLORS[e.p], t: 0, dir: Math.random() < 0.5 ? -1 : 1 }); if (e.p === me) { shake = 1; K.buzz(90); } else if (e.by === me && !quiet) word(e.e === 'out' ? '+1' : o.say.hit, x, y - z, '#fff'); }
        if (e.e === 'thud') { s('thud'); if (!quiet) shake = Math.max(shake, 0.3); }
        if (e.e === 'hurry') { s('hurry'); if (!quiet) K.toast($('toast'), o.say.hurry); }
        if (e.e === 'count') s('tick'); if (e.e === 'go') s('go');
        if (e.e === 'over') calmEnd = 1.3;
      });
    }
    function word(t, x, y, color) { if (words.length > 8) words.shift(); var half = Math.min(st.w / 2, 12 + t.length * 6.4); words.push({ t: t, x: Math.max(half, Math.min(st.w - half, x)), y: y, c: color, n: 0 }); }
    function chips(fresh) {
      var box = $('chips'), most = 0, i;
      if (fresh) { box.textContent = ''; seats.forEach(function (s, k) { var d = el('div'); d.style.background = D.COLORS[k]; d.innerHTML = N.svg(s.look); d.appendChild(el('span')); box.appendChild(d); }); }
      var n = g.P.map(function (p) { return o.rank(g, p); }); most = Math.max.apply(null, n);
      for (i = 0; i < g.P.length; i++) { var d = box.children[i], c = 'chip' + (i === me ? ' me' : '') + (g.P[i].out ? ' out' : '') + (o.lead && n[i] === most && most > 0 ? ' top' : ''); if (d.className !== c) d.className = c; K.text(d.lastChild, o.chip(g, g.P[i]) || (mode !== 'solo' && seats[i].crowns ? '👑' + seats[i].crowns : '')); }
    }
    var shownBig = '';
    function hud() {
      var p = g.P[me], left = Math.ceil(g.left), big = g.ready > 0 ? String(Math.ceil(g.ready)) : '';
      K.text($('clock'), left > 0 || o.lead ? left : '!!'); K.text($('round'), mode === 'solo' ? 'R' + run.n : '👑' + R.crowns); $('lives').hidden = mode !== 'solo';
      K.text($('score'), mode === 'solo' ? (run.done ? run.score : run.had + R.score(g, run.n, false)).toLocaleString('en') : code); if (mode === 'solo') K.text($('lives'), '❤️' + run.lives);
      if (big !== shownBig) { shownBig = big; var b = $('big'); b.textContent = big; b.className = ''; if (big) { void b.offsetWidth; b.className = 'pop'; } }
      $('sign').classList.toggle('show', g.ready > 0 && !!$('sign').firstChild.textContent);
      chips(); if (!p) return;
      var h = p.out ? (o.birds && mode !== 'solo' ? '<span>🐤 ' + (p.bird > 0 ? Math.ceil(p.bird) : 'Drop!') + '</span>' : '') : o.line(g, p); if ($('mine').pkHtml !== h) { $('mine').pkHtml = h; $('mine').innerHTML = h; }
      $('drop').classList.toggle('none', p.out ? p.bird > 0 : p.live >= p.max || p.stun > 0);
    }

    // ---------- every frame ----------
    function frame(dt) {
      time += dt; shake = Math.max(0, shake - dt * 3); var i, w;
      if (mode === 'guest') guest(dt); else if (g) local(dt);
      if (next > 0 && room) { next -= dt; if (next <= 0) partyRound(); }
      if (mode === 'solo' || mode === 'host' || mode === 'guest') hud();
      if (dirty) { st.still(function (c) { T.back(c, st.w, st.h, geo, g.place); }); dirty = false; }
      st.paint(); var c = st.ctx;
      if (shake > 0 && !K.calm) c.setTransform(st.dpr, 0, 0, st.dpr, Math.sin(time * 71) * shake * 4 * st.dpr, Math.cos(time * 63) * shake * 4 * st.dpr);
      D.board(c, T, g, geo, seats, me, off, time);
      for (i = fly.length - 1; i >= 0; i--) { w = fly[i]; w.t += dt; if (w.t > 1.1) { fly.splice(i, 1); continue; } var h = D.head(w.look, geo.s * 0.9); if (h) A.put(c, h, w.x + w.dir * w.t * geo.s * 1.6, w.y - Math.sin(Math.min(1, w.t) * 3.14) * geo.s * 2.6, 1 + w.t * 0.3, w.dir * w.t * 7); }
      K.puffs(c, puffs, dt);
      for (i = words.length - 1; i >= 0; i--) { w = words[i]; w.n += dt; if (w.n > 1) { words.splice(i, 1); continue; } c.globalAlpha = Math.min(1, (1 - w.n) * 3); A.put(c, A.word(w.t, 22, w.c, '#22182e'), w.x, w.y - w.n * 34, 1); c.globalAlpha = 1; }
      if (mode === 'title') { var q = c.createLinearGradient(0, st.h - 330, 0, st.h - 150); var fade = o.fade || '20,12,34'; q.addColorStop(0, 'rgba(' + fade + ',0)'); q.addColorStop(1, 'rgba(' + fade + ',.82)'); c.fillStyle = q; c.fillRect(-9, st.h - 330, st.w + 18, 340); }
    }
    function local(dt) {
      if (!g.over && mode !== 'done') { acc += dt; while (acc >= M.STEP && !g.over) { M.step(g, M.STEP); acc -= M.STEP; } }
      var ev = g.ev.splice(0); events(ev);
      if (mode === 'host') { news = news.concat(ev); out += dt; if (out >= SEND) { out = 0; toAll({ t: 's', g: M.pack(g, news) }); news = []; } }
      if (g.over && calmEnd > 0 && mode !== 'done') { calmEnd -= dt; tidy(dt); if (calmEnd <= 0) { if (mode === 'title') demo(); else if (mode === 'solo') { run.done = true; soloEnd(); } else partyEnd(); } }
    }
    function tidy(dt) { g.F.forEach(function (f) { f.t -= dt; }); g.F = g.F.filter(function (f) { return f.t > 0; }); }
    // Between two pictures from the host, everything goes on by itself.
    function guest(dt) {
      var k = Math.exp(-dt * 13); off.forEach(function (w) { w.x *= k; w.y *= k; });
      if (g.ready > 0) { g.ready -= dt; return; }
      tidy(dt); if (g.over) return;
      g.left = Math.max(0, g.left - dt); g.B.forEach(function (b) { b.t -= dt; if (R.belt) M.ride(g, b, dt); }); g.fall.forEach(function (f) { f.t = Math.max(0, f.t - dt); });
      g.P.forEach(function (p) { M.walk(g, p, dt); });
    }

    // ---------- buttons ----------
    $('playBtn').addEventListener('click', solo);
    $('partyBtn').addEventListener('click', doors);
    $('hostBtn').addEventListener('click', hostParty);
    function tryJoin() { var c = $('type').value.trim().toUpperCase(); if (/^[A-Z]{4}$/.test(c)) join(c); else $('type').focus(); }
    $('joinBtn').addEventListener('click', tryJoin); $('type').addEventListener('keydown', function (e) { if (e.key === 'Enter') tryJoin(); });
    $('invite').addEventListener('click', function () { K.share(link($('code').textContent), o.say.invite, $('invite')); });
    $('less').addEventListener('click', function () { room.many = Math.max(0, botCount() - 1); tell(); }); $('more').addEventListener('click', function () { room.many = Math.min(M.MAX - 1, botCount() + 1); tell(); });
    $('go').addEventListener('click', partyStart); $('leave').addEventListener('click', title);
    $('back').addEventListener('click', function () { if (mode === 'solo') { if (run && run.score && !run.done) run.score = run.had; stop(); } else title(); });
    root.addEventListener('pagehide', function () { if (net) { if (room) toAll({ t: 'bye' }); else net.send({ t: 'bye' }); } });
    doc.addEventListener('visibilitychange', function () { if (!doc.hidden && net) awake(); });

    D.LOOKS.forEach(function (l) { N.img(l).addEventListener('load', function () { dirty = true; }); });
    var hash = /^#room=([A-Z]{4})$/.exec(root.location.hash);      // before title(), which clears it
    st.fit(); title();
    function invited(c) { doors(); $('type').value = c; $('hostBtn').hidden = true; }
    if (hash) invited(hash[1]); root.addEventListener('hashchange', function () { var m = /^#room=([A-Z]{4})$/.exec(root.location.hash); if (m && !net) invited(m[1]); });
    K.loop(frame, st).start();
    // For squad battles (shared/battle.js): the score right now, null when no round is going on.
    root.RoundNow = function () { return mode === 'solo' && run ? (run.done ? run.score : run.had + R.score(g, run.n, false)) : null; };
    root.__game = { view: function () { return g; }, mode: function () { return mode; }, me: function () { return me; }, seats: function () { return seats; }, room: function () { return room; }, run: function () { return run; }, stage: st, geo: geo, solo: solo };
  }
  root.MazeKit = { start: start };
})(window);
