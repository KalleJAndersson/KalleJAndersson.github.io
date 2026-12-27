/* Sofa So Good. Screens, taps, hops and drawing; also two phones by link. Rules in rules.js, looks in draw.js. */
(function () {
  'use strict';
  var R = window.Rules, K = window.PlayKit, D = window.Draw, N = R.LEVELS.length;
  var $ = function (id) { return document.getElementById(id); };
  var save = K.levels('sofasogood.v1'), st = K.stage($('stage'));
  var COLOR = ['#ff9a3c', '#4f9df0'];
  // mode: title | match (against the family) | duo (one phone) | link (two phones); me: my side when linked
  var mode = 'title', level = 1, L = R.LEVELS[0], map = L.map, g = R.newGame(map, 0), who = ['you', 'pal'], names = ['', ''], me = 0, first = 0, soft = [];
  var s = 60, rh = 50, ox = 0, oy = 0, line = 120, dirty = true, time = 0, puffs = [], place = '', blobs = [], sinks = [], shake = 0;
  var act = [], mind = null, wait = 0, ended = 0, guys = [], safe = [];
  var help = 0, idle = 0, show = 0;
  try { help = +localStorage.getItem('sofasogood.help') || 0; } catch (e) { /* new player */ }

  K.sounds({
    hop: [['sine', 260, 620, 0.16, 0.22]], land: [['sine', 210, 120, 0.1, 0.25]], boing: [['sine', 180, 900, 0.25, 0.22], ['triangle', 360, 1300, 0.2, 0.08]], push: [['triangle', 300, 180, 0.1, 0.25]],
    sink: [['sine', 520, 70, 0.45, 0.25], ['sawtooth', 160, 60, 0.4, 0.05, 0.05]], creak: [['sawtooth', 210, 150, 0.12, 0.08]], no: [['triangle', 200, 170, 0.1, 0.14]], turn: [['sine', 660, 880, 0.08, 0.12]],
    fall: [['sine', 900, 120, 0.7, 0.25], ['sawtooth', 300, 50, 0.5, 0.07, 0.6]], win: [['triangle', 523, 523, 0.12, 0.2], ['triangle', 659, 659, 0.12, 0.2, 0.12], ['triangle', 784, 784, 0.12, 0.2, 0.24], ['triangle', 1047, 1047, 0.5, 0.22, 0.36]],
    lose: [['triangle', 392, 370, 0.2, 0.18], ['triangle', 311, 260, 0.45, 0.18, 0.2]], bubble: [['sine', 200, 420, 0.07, 0.05]]
  });
  st.onfit = fit;
  function fit() {
    line = Math.max(112, st.h * 0.2); var room = st.h - line - 86;       // the steps sit below the board
    s = Math.min((Math.min(st.w, 640) - 16) / g.w, room / (g.h * 0.8 + 0.1), 104); rh = s * 0.8;
    ox = (st.w - g.w * s) / 2; oy = line + s * 0.12 + Math.max(0, (room - g.h * rh) * 0.5); dirty = true; K.dropPics(); warm();
  }
  function warm() {
    var c = document.createElement('canvas').getContext('2d'), i;
    for (i = 0; i < 6; i++) D.tile(c, 1, i, 0, 0, s); D.tile(c, 2, 0, 0, 0, s); D.tile(c, 3, 0, 0, 0, s); D.tile(c, 4, 0, 0, 0, s); D.tile(c, 5, 0, 0, 0, s);
    who.forEach(function (n) { ['ok', 'glee', 'worry'].forEach(function (m) { D.sprite(n, m, s); }); });
  }
  function X(i) { return ox + (i % g.w + 0.5) * s; }
  function Y(i) { return oy + (((i / g.w) | 0) + 0.5) * rh; }

  // ---------- a match ----------
  function deal(m, starts) {
    map = m; place = (R.LEVELS.filter(function (l) { return l.map === m; })[0] || {}).place; g = R.newGame(map, starts); first = starts; act = []; sinks = []; puffs = []; mind = null; ended = 0; wait = 0.5; idle = show = 0; shake = 0;
    soft = g.t.map(function (_, i) { var y = (i / g.w) | 0; return (i % g.w + y * (y + 2)) % 6; });
    guys = [0, 1].map(function (p) { return { i: g.at[p], from: g.at[p], t: 1, squash: 0, fall: 0 }; }); fit(); steps();
  }
  function play() { $('card').classList.remove('show'); K.show('play'); document.body.classList.remove('done'); }
  function match(n) { mode = 'match'; level = n; L = R.LEVELS[n - 1]; who = ['you', L.who]; names = ['You', L.name]; me = 0; deal(L.map, n % 2 ? 0 : 1); play(); K.toast($('toast'), L.name); tip(L.tip); }
  // A new kind of thing to stand on: a picture of it and what it does, until the first hop.
  function tip(kind) {
    $('tip').hidden = !kind; if (!kind) return;
    var cv = $('tipPic'), c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); D.tile(c, kind, 0, 60, 64, 100);
    $('tipText').textContent = kind === 4 ? 'Falls when you hop off' : 'Can’t be pushed';
  }
  var board = 0;
  function duo() { mode = 'duo'; who = ['you', 'pal']; names = ['Orange', 'Blue']; deal(R.LEVELS[R.DUO[board % R.DUO.length]].map, board % 2); board++; play(); }
  function home() {
    if (net) hangUp();
    mode = 'title'; K.show('title'); $('card').classList.remove('show'); who = ['you', 'pal']; names = ['', '']; L = R.LEVELS[6]; deal(R.LEVELS[3].map, 0);
    K.grid($('levels'), save, N, match);
    K.text($('titleBest'), save.points() ? '★ ' + save.total() + '/' + N * 3 + '   🏅 ' + save.points().toLocaleString('en') : '');
  }
  function human(p) { return mode === 'duo' || (mode === 'match' && p === 0) || (mode === 'link' && p === me); }
  function busy() { return act.length > 0 || guys[0].t < 1 || guys[1].t < 1; }

  function steps() {
    var on = g.phase !== 'over' && mode !== 'title', b = $('steps').children;
    $('steps').classList.toggle('off', !on || !human(g.turn)); $('steps').style.setProperty('--me', COLOR[g.turn]);
    b[0].classList.toggle('on', on && g.phase === 'hop'); b[2].classList.toggle('on', on && g.phase === 'push');
    var p = g.phase === 'over' ? g.winner : g.turn; $('who').textContent = names[p]; $('who').style.background = COLOR[p]; $('who').style.visibility = names[p] ? '' : 'hidden';
    safe = [];      // where the player on the move may tap
    if (on && human(g.turn)) safe = g.phase === 'hop' ? R.hops(g, g.turn) : R.pushes(g);
  }
  function doHop(i, mine) {
    var p = g.turn, from = g.at[p], was = g.t[from], far = was === 3; if (!R.hop(g, i)) return false;
    $('tip').hidden = true; if (was === 4) sinks.push({ i: from, kind: 4, n: 0, t: 0, whole: true });
    guys[p] = { i: i, from: from, t: 0, squash: 0, fall: 0, high: far ? 1.7 : 1, who: p }; K.sfx(far ? 'boing' : 'hop', p ? 0.85 : 1); if (g.phase !== 'push') { mind = null; if (g.phase === 'over') over(); } steps(); if (mine) tell({ t: 'hop', i: i }); return true;
  }
  function doPush(i, mine) {
    var p = g.turn, was = g.t[i]; if (!R.push(g, i)) return false;
    var left = g.t[i];
    sinks.push({ i: i, kind: was, n: soft[i], t: 0, whole: !left }); if (left) { K.sfx('creak'); }
    guys[p].shove = 0.3; K.sfx('push'); K.buzz(15); if (mine) tell({ t: 'push', i: i });
    if (g.phase === 'over') { over(); guys[1 - g.winner].t = 1; } else if (human(g.turn) && mode !== 'duo') setTimeout(function () { K.sfx('turn'); }, 350);
    steps(); wait = 0.55; return true;
  }
  function over() { ended = 2.6; if (mode === 'link') wins[g.winner]++; }
  function finish() {
    var won = g.winner === 0, mine = mode === 'link' ? g.winner === me : won;
    if (mode === 'title') { deal(R.LEVELS[3].map, 0); return; }
    if (mode === 'match' && won) {
      var pts = R.points(level, g), stars = R.stars(g), best = save.win(level, stars, pts, R.reach(g, 0));
      card(level === N ? 'King of the sofa!' : 'You win!', stars, pts + ' points' + (best ? '' : ' · best ' + save.data.pts[level]), level < N ? '▶ Next' : '☰ Rooms', level < N ? function () { match(level + 1); } : home, '↻ Again', function () { match(level); });
      K.sfx('win'); if (window.Leaderboard) Leaderboard.poll();
    } else if (mode === 'match') { card(names[1] + (level === 7 ? ' win' : ' wins'), 0, '', '↻ Try again', function () { match(level); }, '☰ Rooms', home); K.sfx('lose'); }
    else if (mode === 'duo') { card(names[g.winner] + ' wins!', 0, '', '↻ Play again', duo, '☰ Menu', home); K.sfx('win'); }
    else { card(mine ? 'You win!' : names[g.winner] + ' wins', 0, tally(), '↻ Play again', again, '☰ Menu', home); K.sfx(mine ? 'win' : 'lose'); }
    if (window.Mailbox) Mailbox.finished();
  }
  function card(title, stars, text, main, onMain, side, onSide) {
    $('cardTitle').textContent = title; $('cardStars').innerHTML = stars ? K.stars(stars) : ''; $('cardText').textContent = text;
    $('mainBtn').textContent = main; $('mainBtn').onclick = onMain; $('mainBtn').hidden = !main; $('mainBtn').disabled = false; $('sideBtn').textContent = side; $('sideBtn').onclick = onSide;
    $('card').classList.add('show'); document.body.classList.add('done');
  }

  // ---------- two phones ----------
  // The one who sends the link is side 0 and picks the board; each phone checks the other's moves against the rules.
  var net = null, code = '', ready = [0, 0], wins = [0, 0], pending = [];
  function tell(m) { if (mode === 'link' && net) net.say(m); }
  function myName() { var n = ''; try { n = localStorage.getItem('lb.name') || ''; } catch (e) { /* private mode */ } return n; }
  function clean(n) { return String(n || '').replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, 18) || 'Friend'; }
  function tally() { return wins[0] || wins[1] ? names[0] + ' ' + wins[0] + ' – ' + wins[1] + ' ' + names[1] : ''; }
  function load(then) { if (window.Peer) { then(); return; } var list = ['vendor/peerjs.min.js', '../shared/meet.js']; (function more() { var f = list.shift(); if (!f) { then(); return; } var e = document.createElement('script'); e.src = f; e.onload = more; e.onerror = function () { lost('No connection'); }; document.body.appendChild(e); })(); }
  function lost(words) { if (!net && mode !== 'link') return; hangUp(); mode = 'link'; card(words, 0, '', '', null, '☰ Menu', home); }
  function hangUp() { var n = net; net = null; pending = []; if (n) { n.say({ t: 'bye' }); setTimeout(n.close, 200); } if (location.hash) history.replaceState(null, '', location.pathname + location.search); }
  function invite() {
    names = ['', '']; mode = 'link'; steps(); me = 0; code = ''; wins = [0, 0]; ready = [0, 0];
    var abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', rnd = new Uint32Array(8); crypto.getRandomValues(rnd); rnd.forEach(function (r) { code += abc[r % abc.length]; });
    var link = location.origin + location.pathname + location.search + '#room=' + code, friend = null; net = { say: function () {}, close: function () {} };
    K.show('play'); card('Waiting for your friend', 0, 'Keep this page open.', '🔗 Send link', function () { K.share(link, 'The floor is lava! Play me at Sofa So Good:', $('mainBtn')); }, '☰ Menu', home); $('mainBtn').disabled = true;
    var mine = net;
    load(function () {
      if (net !== mine) return;
      var room = Net.host(code, {
        ready: function () { if (net === mine) $('mainBtn').disabled = false; },
        message: function (conn, m) {
          if (net !== mine) return;
          if (m.t === 'hi' && !friend) { friend = conn; names = [clean(myName() || 'Friend'), clean(m.name)]; if (names[0] === names[1]) names[1] += ' 2'; start(); }
          else if (conn === friend) hear(m); else room.send(conn, { t: 'full' });
        },
        closed: function (conn) { if (net === mine && conn === friend) lost('Your friend left'); },
        error: function (e) { if (net === mine && !friend) lost('No connection'); }
      });
      mine.say = function (m) { if (friend) room.send(friend, m); }; mine.close = function () { try { room.peer.destroy(); } catch (e) { /* gone */ } };
    });
  }
  function join(c) {
    names = ['', '']; mode = 'link'; steps(); me = 1; wins = [0, 0]; ready = [0, 0]; K.show('play'); card('Joining…', 0, '', '', null, '☰ Menu', home);
    var mine = net = { say: function () {}, close: function () {} };
    load(function () {
      if (net !== mine) return;
      var j = Net.join(c, {
        open: function () { j.send({ t: 'hi', name: myName() }); },
        message: function (m) { if (net === mine) hear(m); },
        closed: function () { if (net === mine) lost('Your friend left'); },
        error: function (e) { if (net === mine) lost(e === 'peer-unavailable' ? 'This game is over' : 'No connection'); }
      });
      mine.say = j.send; mine.close = j.close;
    });
  }
  function start() { var b = (Math.random() * R.DUO.length) | 0, f = (wins[0] + wins[1]) % 2; tell({ t: 'start', board: b, first: f, names: names }); begin(b, f); }
  function begin(b, f) { ready = [0, 0]; pending = []; who = ['you', 'pal']; deal(R.LEVELS[R.DUO[b]].map, f); play(); K.toast($('toast'), f === me ? 'You start' : names[f] + ' starts'); }
  function again() { ready[me] = 1; $('mainBtn').textContent = 'Waiting…'; $('mainBtn').disabled = true; tell({ t: 'again' }); if (me === 0 && ready[1]) start(); }
  function hear(m) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'bye') lost('Your friend left');
    else if (m.t === 'full') lost('This game is full');
    else if (m.t === 'again') { ready[1 - me] = 1; if (me === 0 && ready[0]) start(); }
    else if (m.t === 'start' && me === 1) { var b = m.board | 0; if (b < 0 || b >= R.DUO.length) return; names = [clean(m.names && m.names[0]), clean(m.names && m.names[1])]; begin(b, m.first ? 1 : 0); }
    else if (m.t === 'hop' || m.t === 'push') pending.push({ t: m.t, i: m.i | 0 });
  }

  // ---------- taps ----------
  var cv = $('stage');
  cv.addEventListener('pointerdown', function (e) {
    if (mode === 'title' || g.phase === 'over' || busy() || !human(g.turn)) return;
    var x = Math.floor((e.clientX - ox) / s), y = Math.floor((e.clientY - oy + s * 0.04) / rh);
    if (x < 0 || y < 0 || x >= g.w || y >= g.h) return;
    var i = y * g.w + x; idle = show = 0;
    if (safe.indexOf(i) < 0) { K.sfx('no'); if (g.t[i]) guys[g.turn].shove = 0.25; return; }
    if (g.phase === 'hop') doHop(i, true); else { if (!help && mode === 'match') { help = 1; try { localStorage.setItem('sofasogood.help', '1'); } catch (x2) { /* private mode */ } } doPush(i, true); }
  });

  // ---------- every frame ----------
  function frame(dt) {
    time += dt; shake = Math.max(0, shake - dt * 2.5); var i, p, q;
    for (i = 0; i < 2; i++) {
      p = guys[i]; if (p.shove > 0) p.shove -= dt; if (p.squash > 0) p.squash -= dt;
      if (p.t < 1) { p.t = Math.min(1, p.t + dt / (p.high > 1 ? 0.55 : 0.36)); if (p.t >= 1) { p.squash = 0.22; K.sfx('land'); K.burst(puffs, X(p.i), Y(p.i), 7, ['#fff', '#ffe9c8'], s * 2, s * 0.06, 0); } }
    }
    if (ended > 0) {
      p = guys[1 - g.winner]; if (ended < 2.1 && !p.fall) { p.fall = 0.001; K.sfx('fall'); } if (p.fall) { var a = p.fall; p.fall += dt; if (a < 0.62 && p.fall >= 0.62) splash(X(p.i) + p.dx, Y(p.i) + s * 0.55, 34); }
      ended -= dt; if (ended <= 0) finish();
    } else if (g.phase !== 'over' && !busy()) {
      if (mode === 'link' && pending.length && !human(g.turn)) { wait -= dt; if (wait <= 0) { q = pending.shift(); if (q.t === 'hop') doHop(q.i); else doPush(q.i); wait = 0.3; } }
      else if (mode === 'title' || (mode === 'match' && g.turn === 1)) computer(dt);
    }
    draw(dt);
  }
  function computer(dt) {
    if (g.phase === 'hop' && !mind) { mind = R.thinker(g, L, Math.random); wait = Math.max(wait, 0.65); }
    if (mind) mind.next();
    wait -= dt; if (wait > 0 || (mind && !mind.done)) return;
    if (g.phase === 'hop') { doHop(mind.best.hop); wait = 0.5; return; }
    var i = mind ? mind.best.push : -1; mind = null;
    if (!doPush(i)) doPush(R.pushes(g)[0]);
  }
  function splash(x, y, n) { K.burst(puffs, x, y, n, ['#ffe066', '#ff9a2e', '#ff5a1f', '#fff3c4'], s * 5, s * 0.1, s * 12); shake = 0.6; K.buzz(40); }

  function draw(dt) {
    var c = st.ctx, i, o, k, x, y, lift;
    if (dirty) { st.still(function (b) { D.room(b, st.w, st.h, line, Math.max(52, Math.min(90, s)), place); }); dirty = false; }
    st.paint();
    if (shake > 0 && !K.calm) c.setTransform(st.dpr, 0, 0, st.dpr, Math.sin(time * 71) * shake * 5 * st.dpr, Math.cos(time * 63) * shake * 5 * st.dpr);
    lava(c, dt);
    for (i = sinks.length - 1; i >= 0; i--) {
      o = sinks[i]; var was = o.t; o.t += dt / (o.whole ? 1.05 : 0.4); if (o.t >= 1) { sinks.splice(i, 1); continue; }
      if (!o.whole) continue;
      if (was < 0.18 && o.t >= 0.18) { K.sfx('sink'); splash(X(o.i), Y(o.i) + s * 0.2, 16); shake = 0.25; }
      k = Math.max(0, (o.t - 0.12) / 0.88); x = X(o.i); y = Y(o.i) + s * 0.25 * k; c.globalAlpha = 1 - k * k; D.tile(c, o.kind, o.n, x, y, s, Math.sin(o.t * 9) * 0.18 * (1 - k) + k * 0.35, 1 - k * 0.45); c.globalAlpha = 1;
      K.oval(c, x, y + s * 0.2, s * 0.5 * (1 - k * 0.3), s * 0.26 * k, 'rgba(255,110,30,' + 0.75 * (1 - k) + ')');
    }
    var hint = helper(dt), pulse = 0.5 + 0.5 * Math.sin(time * 5), hopping = g.phase === 'hop', list = !busy() && ended <= 0 ? safe : [];
    for (var row = 0; row < g.h; row++) {
      for (i = row * g.w; i < (row + 1) * g.w; i++) if (g.t[i]) {
        var half = g.t[i] === 1 && map[row][i - row * g.w] === 'S', wob = 0; y = Y(i) + bob(i);
        for (k = 0; k < sinks.length; k++) if (sinks[k].i === i) wob = Math.sin(sinks[k].t * 25) * 0.14 * (1 - sinks[k].t);
        if (g.t[i] === 4 && !K.calm) wob += Math.sin(time * 2.6 + i) * (g.at[0] === i || g.at[1] === i ? 0.05 : 0.018);      // books are never quite still
        if (!hopping && list.length) { wob += Math.sin(time * 9 + i * 1.7) * 0.022; }
        K.oval(c, X(i), Y(i) + s * 0.4, s * 0.49, s * 0.16, 'rgba(130,20,10,.32)');
        D.tile(c, half ? 1 : g.t[i], half ? 3 : soft[i], X(i), y, s, wob);
        if (hopping && list.indexOf(i) >= 0) D.ring(c, X(i), y, s, 'rgba(255,255,255,' + (0.6 + 0.4 * pulse) + ')', pulse * 0.03 - 0.05);
        for (k = 0; k < 2; k++) if (g.at[k] === i && guys[k].t >= 1) K.oval(c, X(i), y, s * 0.34, s * 0.2, k ? 'rgba(63,127,232,.45)' : 'rgba(255,120,30,.5)');
      }
      for (k = 0; k < 2; k++) { o = guys[k]; var r = ((o.t < 1 ? Math.max(o.i, o.from) : o.i) / g.w) | 0; if (r === row) guy(c, o, k); }
    }
    if (hint >= 0) K.hand(c, X(hint), Y(hint), 88, K.ease(show, 0.5, 0.8) * (1 - K.ease(show, 1.1, 1.4)), K.ease(show, 0, 0.3) * (1 - K.ease(show, 1.5, 1.8)));
    K.puffs(c, puffs, dt);
  }
  function bob(i) { return Math.sin(time * 1.6 + i * 2.1) * s * 0.018; }
  function guy(c, o, p) {
    var x = X(o.i), y = Y(o.i) + bob(o.i) + s * 0.06, sx = 1, sy = 1, turn = 0, few = g.phase !== 'over' && R.hops(g, p).length <= 2, mood = few ? 'worry' : 'ok';
    if (o.t < 1) { var x0 = X(o.from), y0 = Y(o.from), k = o.t; x = x0 + (x - x0) * k; y = y0 + (y - y0) * k - Math.sin(k * 3.1416) * s * 0.75 * (o.high || 1); mood = 'glee'; sy = 1.07; sx = 0.95; }
    else if (o.squash > 0) { k = Math.sin(o.squash / 0.22 * 3.14); sy = 1 - k * 0.16; sx = 1 + k * 0.12; }
    else if (g.phase === 'over' && g.winner === p) { mood = 'glee'; y -= Math.abs(Math.sin(time * 7)) * s * 0.25; }
    else { sy = 1 + Math.sin(time * 3 + p * 2) * 0.012; }
    if (o.shove > 0) turn = Math.sin(o.shove * 21) * 0.13;
    if (o.fall) {      // the last hop, into the lava
      k = Math.min(1, o.fall / 0.62); o.dx = (o.i % g.w < g.w / 2 ? 1 : -1) * s * 0.35; x += o.dx * k; mood = 'worry';
      if (k < 1) { y += k * s * 0.5 - Math.sin(k * 3.14) * s * 0.9; turn = k * 0.4; }
      else { var d = Math.min(1, (o.fall - 0.62) / 1.2); y += s * 0.5; c.save(); c.beginPath(); c.rect(x - s, y - s * 2, s * 2, s * 2); c.clip(); D.put(c, who[p], 'worry', x + Math.sin(time * 14) * s * 0.03, y + s * (0.25 + d * 1.15), s, 1, 1, Math.sin(time * 9) * 0.1); c.restore(); K.oval(c, x, y, s * 0.42, s * 0.12, '#ffb52e'); return; }
    }
    if (g.turn === p && ended <= 0 && o.t >= 1 && mode !== 'title') { k = y - s * 1.5 + Math.sin(time * 5) * s * 0.05; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x - s * 0.17, k - 3); c.lineTo(x + s * 0.17, k - 3); c.lineTo(x, k + s * 0.17); c.fill(); c.fillStyle = COLOR[p]; c.beginPath(); c.moveTo(x - s * 0.11, k); c.lineTo(x + s * 0.11, k); c.lineTo(x, k + s * 0.11); c.fill(); }
    D.put(c, who[p], mood, x, y, s, sx, sy, turn);
  }
  // Slow bubbles that grow and pop; plain circles.
  function lava(c, dt) {
    while (blobs.length < 22) blobs.push({ x: Math.random(), y: Math.random(), t: -Math.random() * 3, r: 0.1 + Math.random() * 0.14 });
    for (var i = 0; i < blobs.length; i++) {
      var b = blobs[i]; b.t += dt * 0.7; if (b.t < 0) continue;
      if (b.t >= 1) { b.x = Math.random(); b.y = Math.random(); b.t = -Math.random() * 2; continue; }
      var x = b.x * st.w, y = line + 14 + b.y * (st.h - line - 14), r = b.r * s * Math.min(1, b.t * 1.6);
      if (b.t < 0.82) { K.oval(c, x, y, r * 1.25, r * 0.8, 'rgba(170,30,15,.35)'); K.disc(c, x, y - r * 0.25, r, '#ff9a2e'); K.disc(c, x - r * 0.25, y - r * 0.5, r * 0.42, '#ffe28a'); }
      else { c.globalAlpha = (1 - b.t) / 0.18; c.strokeStyle = '#ffe28a'; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y, r * (1 + (b.t - 0.82) * 5), r * (0.6 + (b.t - 0.82) * 3), 0, 0, 6.283); c.stroke(); c.globalAlpha = 1; }
    }
  }
  // The helper: a hand taps a cushion to hop to, then one to push, until the player has done both. It comes back after a while.
  var spot = -1;
  function helper(dt) {
    if (mode === 'title' || ended > 0 || g.phase === 'over' || busy() || !human(g.turn)) { show = idle = 0; spot = -1; return -1; }
    idle += dt; if (idle < (help || mode === 'link' ? 12 : 0.6)) return -1;
    if (show === 0) spot = g.phase === 'hop' ? safe[(Math.random() * safe.length) | 0] : (function () { var n = R.hops(g, 1 - g.turn).filter(function (i) { return safe.indexOf(i) >= 0; }); return n.length ? n[0] : safe[0]; })();
    show += dt; if (show > 2) { show = 0; return -1; }
    return spot;
  }

  $('playBtn').addEventListener('click', function () { match(save.next(N)); });
  $('duoBtn').addEventListener('click', duo);
  $('linkBtn').addEventListener('click', invite);
  $('backBtn').addEventListener('click', home);
  K.muteButton($('muteBtn'));
  st.fit(); home();
  var room = /^#room=([A-Z0-9]{8})$/.exec(location.hash); if (room) join(room[1]);
  window.addEventListener('hashchange', function () { var m = /^#room=([A-Z0-9]{8})$/.exec(location.hash); if (m) { if (net) hangUp(); join(m[1]); } });
  window.addEventListener('pagehide', function () { tell({ t: 'bye' }); });
  K.loop(frame, st).start();
  window.__game = { play: match, stage: st, state: function () { return { mode: mode, g: g, level: level, me: me, names: names, busy: busy() }; }, at: function (i) { return [X(i), Y(i)]; } };
})();
