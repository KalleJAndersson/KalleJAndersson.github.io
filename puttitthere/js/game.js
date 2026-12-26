/* Putt It There: screens, putting and the hole builder. Rules in rules.js, looks in draw.js. */
(function () {
  'use strict';
  var R = window.Rules, K = window.PlayKit, D = window.Draw, HOLES = window.HOLES, N = HOLES.length;
  var $ = function (id) { return document.getElementById(id); };
  var save = K.levels('puttitthere.v1'), st = K.stage($('stage'));
  // mode: title | level | build | test (own hole) | friend (a hole from a link)
  var mode = 'title', level = 1, hole = null, ball = null, theme = 0, friend = null;
  var lay = { s: 40, x: 0, y: 0 }, dirty = true;
  var puffs = [], trail = [], hits = {}, sinking = 0, flagUp = 0, over = false, aim = null, auto = 0, time = 0;

  K.sounds({
    putt: [['triangle', 420, 180, 0.09, 0.3]], wall: [['square', 230, 120, 0.05, 0.09]], boing: [['sine', 260, 720, 0.2, 0.25]],
    splash: [['sine', 700, 120, 0.3, 0.2], ['triangle', 300, 90, 0.35, 0.12, 0.06]], tunnel: [['sine', 300, 900, 0.18, 0.16], ['sine', 900, 400, 0.2, 0.14, 0.16]],
    sunk: [['sine', 520, 260, 0.12, 0.25], ['triangle', 659, 659, 0.12, 0.2, 0.14], ['triangle', 880, 880, 0.12, 0.2, 0.25], ['triangle', 1319, 1319, 0.3, 0.2, 0.36]],
    lip: [['triangle', 500, 350, 0.1, 0.2]], tap: [['triangle', 620, 760, 0.05, 0.12]], bad: [['triangle', 330, 200, 0.3, 0.2]]
  });

  // ---------- layout ----------
  function fit() {
    var top = 62, bottom = mode === 'build' ? 186 : 18, w = st.w, h = st.h;
    if (mode === 'title') lay.s = Math.min(Math.max(w / 7.4, h / 12), h / 10); else lay.s = Math.min((w - 10) / R.W, (h - top - bottom) / R.H);
    lay.x = (w - lay.s * R.W) / 2; lay.y = mode === 'title' ? h * 0.02 - lay.s * 0.7 : top + (h - top - bottom - lay.s * R.H) / 2;
    dirty = true;
  }
  st.onfit = fit;
  function backdrop() { st.still(function (c) { D.backdrop(c, st.w, st.h, hole, lay, D.look(theme)); }); dirty = false; }

  // ---------- one hole ----------
  function put(cells, look) {
    hole = R.build(cells); theme = look; ball = hole.tee ? R.newBall(hole) : null;
    puffs = []; trail = []; hits = {}; sinking = 0; flagUp = 0; over = false; aim = null;
    $('card').classList.remove('show'); document.body.classList.remove('done'); fit();
  }
  function hud() {
    var h = HOLES[level - 1];
    K.text($('holeName'), mode === 'level' ? h.name : mode === 'friend' ? friend.name + ': ' + friend.strokes : 'Your hole');
    K.text($('strokes'), '🏌️ ' + (ball ? ball.strokes : 0) + (mode === 'level' ? ' · par ' + h.par : ''));
    $('strokes').hidden = $('againBtn').hidden = mode === 'build'; $('tools').hidden = mode !== 'build';
  }
  function begin(m, cells, look) { mode = m; K.show('play'); put(cells, look); hud(); }
  function playLevel(n) { level = n; begin('level', HOLES[n - 1].cells, lookOf(n)); }
  function lookOf(n) { return n <= 18 ? Math.floor((n - 1) / 6) : n <= 24 ? 0 : n <= 32 ? 1 : n <= 38 ? 2 : n <= 47 ? 3 : 4; }     // meadow, beach, snow, twice, then autumn and the moon
  function again() {
    if (mode === 'level') playLevel(level); else if (mode === 'test') begin('test', draft, 0); else if (mode === 'friend') begin('friend', friend.cells, 0);
  }
  function home() {
    mode = 'title'; K.show('title'); put(HOLES[5].cells, 0); auto = 1;
    K.grid($('levels'), save, N, playLevel);
    Chapters.show($('levels'), { per: 19, names: ['Sunny days', 'The hard ones', 'Leaves and moons'], now: save.next(N) });
    K.text($('titleBest'), save.points() ? '★ ' + save.total() + '/' + N * 3 + '   🏅 ' + save.points().toLocaleString('en') : '');
  }

  function card(title, stars, text, main, onMain, side, onSide, link, onLink) {
    $('cardTitle').textContent = title; $('cardStars').innerHTML = stars ? K.stars(stars) : ''; $('cardText').textContent = text;
    [['mainBtn', main, onMain], ['sideBtn', side, onSide], ['linkBtn', link, onLink]].forEach(function (b) { var e = $(b[0]); e.hidden = !b[1]; e.textContent = b[1] || ''; e.removeAttribute('data-label'); e.onclick = b[2] || null; });
    $('card').classList.add('show'); document.body.classList.add('done');
  }
  function me() { try { var n = localStorage.getItem('lb.name') || ''; return n && window.Leaderboard ? Leaderboard.rules.cleanName(n) : n.slice(0, 20); } catch (e) { return ''; } }
  function send(cells, strokes, words) {
    var url = location.origin + location.pathname + '#hole=' + R.encode(cells) + '&s=' + strokes + '&n=' + encodeURIComponent(me());
    K.share(url, words, $('mainBtn'));
  }
  function holeOver() {
    over = true;
    var n = ball.strokes, given = !ball.sunk;
    if (mode === 'level') {
      var par = HOLES[level - 1].par;
      if (given) card('So close!', 0, R.MAX_STROKES + ' strokes used', '↻ Try again', again, '☰ Holes', home);
      else {
        var pts = R.points(par, n), best = save.win(level, R.stars(par, n), pts, n);
        card(R.word(par, n), R.stars(par, n), n + (n === 1 ? ' stroke' : ' strokes') + ' · ' + pts + ' points' + (best ? '' : ' · best ' + save.data.pts[level]),
          level < N ? '▶ Next hole' : '☰ Holes', level < N ? function () { playLevel(level + 1); } : home, '↻ Again', again);
        if (window.Leaderboard) Leaderboard.poll();
      }
    } else if (mode === 'test') {
      if (given) card('A hard one!', 0, 'You need to get it in yourself first', '✏️ Change it', build, '↻ Try again', again);
      else card(n === 1 ? 'Hole in one!' : 'In with ' + n + '!', 0, 'Can a friend beat that?', '📤 Send to a friend', function () { send(draft, n, 'I built a mini golf hole and needed ' + n + (n === 1 ? ' stroke.' : ' strokes.') + ' Can you beat it?'); }, '✏️ Change it', build, '↻ Try again', again);
    } else if (mode === 'friend') {
      var d = given ? 1 : n - friend.strokes, who = friend.name;
      if (d > 0) card(given ? 'Out of strokes' : who + ' wins', 0, 'You ' + (given ? '–' : n) + ' · ' + who + ' ' + friend.strokes, '↻ Try again', again, '🔨 Build your own', build, '☰ Holes', home);
      else card(d < 0 ? 'You win!' : 'A draw!', d < 0 ? 3 : 0, 'You ' + n + ' · ' + who + ' ' + friend.strokes, '📤 Send it back', function () { send(friend.cells, n, (d < 0 ? 'I beat your hole with ' : 'I made your hole in ') + n + '. Your turn!'); }, '🔨 Build your own', build, '↻ Try again', again);
    }
    if (window.Mailbox) Mailbox.finished();
  }

  // ---------- putting: pull back anywhere, let go ----------
  var cv = $('stage'), pid = null;
  cv.addEventListener('pointerdown', function (e) {
    if (mode === 'title' || pid !== null) return;
    pid = e.pointerId; try { cv.setPointerCapture(pid); } catch (x) { /* already gone */ }
    if (mode === 'build') { paint(e, true); return; }
    if (!over && ball && !ball.moving && !ball.sunk) aim = { x: e.clientX, y: e.clientY, power: 0, angle: 0 };
  });
  cv.addEventListener('pointermove', function (e) {
    if (e.pointerId !== pid) return;
    if (mode === 'build') { paint(e, false); return; }
    if (!aim) return;
    aim.power = Aim.pull(aim, { x: e.clientX, y: e.clientY }, st.w, st.h, Math.min(st.w, st.h, 460) * 0.42, 6);
    aim.angle = Math.atan2(aim.y - e.clientY, aim.x - e.clientX);
  });
  function up(e) {
    if (e.pointerId !== pid) return;
    pid = null; painted = -1;
    if (aim && e.type === 'pointerup' && aim.power > 0 && ball && !ball.moving) { R.putt(ball, aim.angle, aim.power * aim.power * 0.55 + aim.power * 0.45); K.sfx('putt', 1, 0.4 + aim.power * 0.6); hud(); }
    aim = null;
  }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

  // ---------- the builder ----------
  var draft = null, tool = '#', painted = -1;
  var EMPTY = Array.apply(null, Array(R.W * R.H)).map(function (_, i) { var x = i % R.W, y = Math.floor(i / R.W); return !x || !y || x === R.W - 1 || y === R.H - 1 ? '#' : x === 4 && y === 2 ? 'O' : x === 4 && y === 10 ? 'T' : '.'; }).join('');
  try { draft = localStorage.getItem('puttitthere.draft'); } catch (e) { /* none */ }
  if (R.problem(draft)) draft = EMPTY;
  var PALETTE = [['#', 'Wall'], ['a', 'Corner'], ['~', 'Water'], [':', 'Sand'], ['*', 'Ice'], ['^', 'Slope'], ['o', 'Bumper'], ['M', 'Sliding block'], ['W', 'Windmill'], ['1', 'Tunnel'], ['T', 'Start'], ['O', 'Cup'], ['.', 'Grass']];
  var TURNS = { a: 'abcd', '^': '^>v<', M: 'MN' };
  function build() { auto = 0; begin('build', draft, 0); }
  function setTile(i, t) { draft = draft.slice(0, i) + t + draft.slice(i + 1); }
  function paint(e, first) {
    var x = Math.floor((e.clientX - lay.x) / lay.s), y = Math.floor((e.clientY - lay.y) / lay.s), i = y * R.W + x;
    if (x < 1 || y < 1 || x > R.W - 2 || y > R.H - 2 || i === painted) return;
    var old = draft[i], t = tool, turn = TURNS[tool];
    if (!first && '#~:*.^'.indexOf(tool) < 0) return;
    painted = i;
    if (old === 'T' || old === 'O') { if (tool !== 'T' && tool !== 'O') return; if (old === tool) return; }
    if (turn) {        // a tap on the same kind turns it; a stroke with slopes keeps the direction
      if (turn.indexOf(old) >= 0) { if (!first) return; t = turn[(turn.indexOf(old) + 1) % turn.length]; }
      else t = turn[turned[tool] || 0];
      turned[tool] = turn.indexOf(t);
    } else if (old === t) { if (!first || t === '.') return; t = '.'; }
    var before = draft;
    if (t === 'T' || t === 'O') { var from = draft.indexOf(t); setTile(from, old === 'T' || old === 'O' ? old : '.'); }
    if (t === '1' && draft.split('1').length > 2) setTile(draft.indexOf('1'), '.');
    setTile(i, t);
    if (R.LIMIT[t] && draft.split(t).length - 1 > R.LIMIT[t]) { draft = before; K.sfx('bad'); return; }
    K.sfx('tap'); store(); put(draft, 0);
  }
  var turned = {};
  function store() { try { localStorage.setItem('puttitthere.draft', draft); } catch (e) { /* private mode */ } }
  PALETTE.forEach(function (p) {
    if (p[0] === '.') return;                 // the same tile twice clears it, so grass needs no button
    var b = document.createElement('button'), g = document.createElement('canvas'), c = g.getContext('2d'), s = 76;
    g.width = g.height = s; b.setAttribute('aria-label', p[1]); b.title = p[1];
    // draw a tiny course with just this tile and cut it out
    var cells = Array(R.W * R.H + 1).join('.').split(''); cells[6 * R.W + 4] = p[0];
    var h = R.build(cells.join('')), L = D.look(0);
    c.save(); K.box(c, 0, 0, s, s, 16); c.clip(); c.translate(-4 * s, -6 * s); D.course(c, h, s, L);
    if (p[0] === 'W') { c.translate(4.5 * s, 6.5 * s); c.scale(0.36, 0.36); c.translate(-4.5 * s, -6.5 * s); D.mill(c, h.mills[0], 0.5, s); }
    h.movers.forEach(function () { D.mover(c, { x: 4.5, y: 6.5, dx: 1, dy: 0, from: 0, span: 0, rate: 0, phase: 0 }, 0, s, L.mover); });
    h.bumpers.forEach(function (o) { D.bumper(c, o, s); });
    if (p[0] === 'O') D.flag(c, { x: 4.35, y: 6.85 }, s * 0.999, 1, 0); if (p[0] === 'T') D.ball(c, 4.5 * s, 6.5 * s, s * 0.2);
    c.restore(); b.appendChild(g);
    b.addEventListener('click', function () { tool = p[0]; pick(); K.sfx('tap'); }); b.setAttribute('data-tile', p[0]);
    $('palette').appendChild(b);
  });
  function pick() { [].forEach.call($('palette').children, function (b) { b.classList.toggle('on', b.getAttribute('data-tile') === tool); }); }
  pick();

  // ---------- every frame ----------
  function events() {
    ball.events.splice(0).forEach(function (e) {
      var s = lay.s, x = e.x * s, y = e.y * s, quiet = mode === 'title';
      if (e.type === 'wall') { if (e.hard > 0.25) K.burst(puffs, x, y, 3, 'rgba(255,255,255,.9)', s * 2, s * 0.05, 0); if (!quiet) K.sfx('wall', 0.8 + e.hard * 0.6, e.hard); }
      if (e.type === 'boing') { hits[e.i] = 1; K.burst(puffs, x, y, 6, ['#fff', '#ef4b45'], s * 3, s * 0.07, 0); if (!quiet) K.sfx('boing'); }
      if (e.type === 'splash') { K.burst(puffs, x, y, 18, ['#fff', '#bfeaff', '#5fcdf3'], s * 5, s * 0.1, s * 9); trail = []; if (!quiet) { K.sfx('splash'); K.buzz(40); K.toast($('toast'), 'Splash! +1'); } }
      if (e.type === 'tunnel') { K.burst(puffs, x, y, 8, '#c9b2ff', s * 3, s * 0.08, 0); K.burst(puffs, e.tx * s, e.ty * s, 8, '#c9b2ff', s * 3, s * 0.08, 0); trail = []; if (!quiet) K.sfx('tunnel'); }
      if (e.type === 'lip' && !quiet) { K.sfx('lip'); K.toast($('toast'), 'Too fast!'); }
      if (e.type === 'sunk') { sinking = 0.001; K.burst(puffs, hole.cup.x * s, hole.cup.y * s, 34, ['#ffcf4a', '#ff4f5e', '#5fcdf3', '#fff', '#a98be8'], s * 7, s * 0.11, s * 9); if (!quiet) { K.sfx('sunk'); K.buzz(30); } }
      if (e.type === 'rest' || e.type === 'splash') if (!quiet && ball.strokes >= R.MAX_STROKES) setTimeout(function (b) { if (b === ball && !over && !b.sunk) holeOver(); }, 500, ball);
      if (!quiet) hud();
    });
  }
  var left = 0;
  function frame(dt) {
    time += dt;
    if (mode === 'title') demo(dt);
    if (ball && mode !== 'build') {
      left += dt;
      while (left >= R.STEP) { R.step(hole, ball, R.STEP); left -= R.STEP; }
      events();
      if (ball.moving) { trail.push(ball.x, ball.y); if (trail.length > 28) trail.splice(0, 2); } else if (trail.length) trail.splice(0, 2);
      if (sinking) { var was = sinking; sinking += dt; if (was < 0.95 && sinking >= 0.95 && mode !== 'title') holeOver(); }
      var near = ball.sunk || Math.hypot(ball.x - hole.cup.x, ball.y - hole.cup.y) < 1.3;
      flagUp += ((near ? 1 : 0) - flagUp) * Math.min(1, dt * 7);
    } else flagUp = 0;
    draw(dt);
  }
  function demo(dt) {          // the title plays by itself
    if (ball.moving) return;
    auto -= dt;
    if (auto > 0) return;
    auto = 1.4;
    if (ball.sunk || ball.strokes > 5) { put(hole.cells, 0); return; }
    R.putt(ball, Math.atan2(hole.cup.y - ball.y, hole.cup.x - ball.x) + (Math.random() - 0.5) * 0.5, 0.45 + Math.random() * 0.35);
  }

  function draw(dt) {
    var c = st.ctx, s = lay.s, L = D.look(theme), i;
    if (dirty) backdrop();
    st.paint();
    c.setTransform(st.dpr, 0, 0, st.dpr, lay.x * st.dpr, lay.y * st.dpr);
    D.water(c, hole, s, time);
    var t = ball ? ball.t : 0;
    if (mode === 'build') t = time;
    for (i = 0; i < trail.length; i += 2) { c.globalAlpha = i / trail.length * 0.4; K.disc(c, trail[i] * s, trail[i + 1] * s, s * R.BALL * (0.35 + 0.6 * i / trail.length), '#fff'); }
    c.globalAlpha = 1;
    if (aim && aim.power > 0) aimLine(c, s);
    if (ball && !(ball.sunk && sinking > 0.35)) {
      var k = ball.sunk ? Math.max(0, 1 - sinking / 0.35) : 1, bx = ball.x, by = ball.y, r = s * R.BALL * (0.55 + 0.45 * k);
      if (ball.sunk) { bx += (hole.cup.x - bx) * (1 - k); by += (hole.cup.y - by) * (1 - k); }
      if (!ball.sunk) K.oval(c, bx * s + s * 0.06, by * s + s * 0.1, r, r * 0.9, 'rgba(10,50,40,.3)');
      D.ball(c, bx * s, by * s, r);
      if (!ball.moving && !aim && !ball.sunk && mode !== 'title' && mode !== 'build') { c.globalAlpha = 0.45 + 0.35 * Math.sin(time * 5); c.strokeStyle = '#fff'; c.lineWidth = s * 0.05; c.beginPath(); c.arc(bx * s, by * s, s * (0.32 + 0.04 * Math.sin(time * 5)), 0, 7); c.stroke(); c.globalAlpha = 1; }
    }
    for (i = 0; i < hole.bumpers.length; i++) { if (hits[i] > 0) hits[i] = Math.max(0, hits[i] - dt * 4); D.bumper(c, hole.bumpers[i], s, hits[i]); }
    for (i = 0; i < hole.movers.length; i++) D.mover(c, hole.movers[i], t, s, L.mover);
    for (i = 0; i < hole.mills.length; i++) D.mill(c, hole.mills[i], t, s);
    if (hole.cup) D.flag(c, hole.cup, s, time, flagUp);
    K.puffs(c, puffs, dt);
    c.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
  }
  var ghost = null;
  function aimLine(c, s) {
    var pw = aim.power, x = ball.x * s, y = ball.y * s, ux = Math.cos(aim.angle), uy = Math.sin(aim.angle);
    // the club side: a bar that grows and gets redder
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = s * 0.3; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - ux * s * 0.5, y - uy * s * 0.5); c.lineTo(x - ux * s * 2.4, y - uy * s * 2.4); c.stroke();
    c.strokeStyle = 'hsl(' + Math.round(130 - 130 * pw) + ',85%,50%)'; c.lineWidth = s * 0.2; c.beginPath(); c.moveTo(x - ux * s * 0.5, y - uy * s * 0.5); c.lineTo(x - ux * s * (0.5 + 1.9 * pw), y - uy * s * (0.5 + 1.9 * pw)); c.stroke();
    // where it starts out: the first stretch only
    ghost = { x: ball.x, y: ball.y, vx: 0, vy: 0, t: ball.t, strokes: 0, moving: false, sunk: false, still: 0, shot: 0, home: ball, inside: ball.inside, events: [] };
    R.putt(ghost, aim.angle, pw * pw * 0.55 + pw * 0.45);
    for (var i = 1; i <= 10 && ghost.moving; i++) {
      for (var k = 0; k < 9 && ghost.moving; k++) R.step(hole, ghost, R.STEP);
      if (!ghost.moving) break;
      c.globalAlpha = 1 - i * 0.075; K.disc(c, ghost.x * s, ghost.y * s, s * 0.075, '#fff');
    }
    c.globalAlpha = 1;
  }

  // ---------- wiring ----------
  $('playBtn').addEventListener('click', function () { playLevel(save.next(N)); });
  $('buildBtn').addEventListener('click', build);
  $('backBtn').addEventListener('click', function () { if (mode === 'test') build(); else home(); });
  $('againBtn').addEventListener('click', again);
  $('clearBtn').addEventListener('click', function () { draft = EMPTY; store(); put(draft, 0); });
  $('testBtn').addEventListener('click', function () { begin('test', draft, 0); });
  K.muteButton($('muteBtn'));

  // A hole from a friend: #hole=<tiles>&s=<strokes>&n=<name>
  function fromLink() {
    var m = /[#&]hole=([a-t0-9]+)/.exec(location.hash);
    if (!m) return false;
    var cells = R.decode(m[1]), s = /[#&]s=(\d{1,2})\b/.exec(location.hash), n = /[#&]n=([^&]*)/.exec(location.hash), name = '';
    try { name = decodeURIComponent(n ? n[1] : ''); } catch (e) { /* broken name */ }
    name = name.replace(/[^0-9A-Za-zÀ-ÖØ-öø-ÿ ]/g, '').trim().slice(0, 20) || 'Your friend';
    history.replaceState(null, '', location.pathname + location.search);
    if (!cells) return false;
    friend = { cells: cells, strokes: Math.max(1, Math.min(R.MAX_STROKES, s ? Number(s[1]) : 3)), name: name };
    begin('friend', cells, 0); over = true;
    card(friend.name, 0, 'built this hole and needed ' + friend.strokes + (friend.strokes === 1 ? ' stroke.' : ' strokes.') + ' Can you beat that?', '▶ Play', function () { over = false; $('card').classList.remove('show'); document.body.classList.remove('done'); });
    return true;
  }
  window.addEventListener('hashchange', fromLink);

  put(HOLES[5].cells, 0); st.fit(); home();
  fromLink();
  K.loop(frame, st).start();
  window.__game = { state: function () { return { mode: mode, ball: ball, hole: hole, lay: lay, level: level, draft: draft }; }, play: playLevel, stage: st };
})();
