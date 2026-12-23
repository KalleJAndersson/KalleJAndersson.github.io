/* Little Big Bang: screens, aiming and drawing. Rules in rules.js, looks in draw.js. */
(function () {
  'use strict';
  var R = window.Rules, K = window.PlayKit, D = window.Draw;
  var $ = function (id) { return document.getElementById(id); };
  var st = K.stage($('stage')), save = { best: 0, sky: 1 };
  try { save = JSON.parse(localStorage.getItem('littlebigbang.v1')) || save; } catch (e) { /* fresh */ }
  var mode = 'title', g = R.newGame(1), u = 30, cx = 0, cy = 0, dirty = true, angle = -1.57, want = -1.57, time = 0, puffs = [], rings = [], words = [], shown = 0, shake = 0, flash = 0, joy = {}, auto = 0;

  K.sounds({
    drop: [['sine', 500, 300, 0.1, 0.14]], land: [['sine', 190, 110, 0.09, 0.22]], merge: [['sine', 392, 784, 0.16, 0.22], ['triangle', 784, 1175, 0.14, 0.1, 0.05]],
    hole: [['sawtooth', 90, 30, 2, 0.12], ['sine', 440, 60, 2, 0.2]], gulp: [['sine', 700, 200, 0.12, 0.12]], bang: [['sawtooth', 200, 40, 0.8, 0.16], ['triangle', 523, 1047, 0.5, 0.2, 0.1], ['triangle', 659, 1319, 0.6, 0.2, 0.25]],
    over: [['triangle', 440, 220, 0.4, 0.2], ['triangle', 330, 110, 0.7, 0.2, 0.3]], warn: [['square', 660, 660, 0.07, 0.05]]
  });

  st.onfit = function () {
    var top = 58, bottom = 74, room = R.START + 0.55;
    u = Math.min(st.w / 2 / room, (st.h - top - bottom) / 2 / (R.START + 0.95)); cx = st.w / 2; cy = top + (st.h - top - bottom) / 2; dirty = true; K.dropPics(); D.ready(u);
  };
  function backdrop() { st.still(function (c) { D.sky(c, st.w, st.h, g.sky, cx, cy, u); }); dirty = false; }

  function start() {
    g = R.newGame(Date.now() % 1e9); mode = 'play'; puffs = []; rings = []; words = []; shown = 0; flash = 0; joy = {}; dirty = true;
    $('card').classList.remove('show'); K.show('play'); document.body.classList.remove('done'); hud();
  }
  function home() {
    mode = 'title'; K.show('title'); g = R.newGame(7); dirty = true; $('card').classList.remove('show');
    [[9, 0.1, -0.2], [6, 2.9, 1.2], [5, -2.6, 1.7], [4, 1.6, -2.9], [3, -2.2, -2], [2, -0.6, 3.1], [1, 1.2, 3], [2, 3.4, -1.2], [0, -3.5, 0]].forEach(function (b) { R.add(g, b[0], b[1], b[2]); });
    K.text($('titleBest'), save.best ? '🏅 ' + save.best.toLocaleString('en') : '');
  }
  function hud() { $('sky').hidden = g.sky < 2; K.text($('sky'), '×' + g.sky); }
  function over() {
    var best = g.score > save.best; mode = 'over';
    save.best = Math.max(save.best, g.score); save.sky = Math.max(save.sky || 1, g.sky);
    try { localStorage.setItem('littlebigbang.v1', JSON.stringify(save)); } catch (e) { /* private mode */ }
    $('cardTitle').textContent = best ? 'New best!' : 'Out of orbit!'; $('cardScore').textContent = g.score.toLocaleString('en');
    var kind = g.sky > 1 ? R.SUN : g.best; $('cardText').textContent = (g.sky > 1 ? 'Sky number ' + g.sky : 'Biggest: ' + R.KINDS[kind].name) + (best ? '' : ' · best ' + save.best.toLocaleString('en'));
    var c = $('cardPic').getContext('2d'); c.clearRect(0, 0, 240, 240); c.save(); c.translate(120, 120); D.body(c, kind, 78, 'glee'); c.restore();
    setTimeout(function () { if (mode === 'over') { $('card').classList.add('show'); document.body.classList.add('done'); } }, 900);
    if (window.Leaderboard) Leaderboard.poll();
    if (window.Mailbox) Mailbox.finished();
  }

  // ---------- aim by pointing, let go to drop ----------
  var cv = $('stage'), pid = null;
  function point(e) { var x = e.clientX - cx, y = e.clientY - cy; if (x * x + y * y > 100) want = Math.atan2(y, x); }
  cv.addEventListener('pointerdown', function (e) { if (mode !== 'play' || pid !== null) return; pid = e.pointerId; try { cv.setPointerCapture(pid); } catch (x) { /* already gone */ } point(e); });
  cv.addEventListener('pointermove', function (e) { if (mode === 'play' && (e.pointerId === pid || (pid === null && e.pointerType === 'mouse'))) point(e); });
  function up(e) { if (e.pointerId !== pid) return; pid = null; if (e.type === 'pointerup' && mode === 'play') { point(e); angle = want; let_go(); } }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  window.addEventListener('keydown', function (e) {
    if (mode !== 'play') return;
    if (e.key === 'ArrowLeft') want -= 0.12; else if (e.key === 'ArrowRight') want += 0.12; else if (e.key === ' ') let_go(); else return;
    e.preventDefault();
  });
  function let_go() { if (R.drop(g, angle)) K.sfx('drop'); }

  // ---------- every frame ----------
  var acc = 0, warned = 0;
  function events() {
    g.events.splice(0).forEach(function (e) {
      var x = cx + (e.x || 0) * u, y = cy + (e.y || 0) * u, quiet = mode === 'title', r;
      if (e.type === 'land' && e.hard > 0.25 && !quiet) K.sfx('land', 1.5 - Math.max(0, e.kind) * 0.12, e.hard);
      if (e.type === 'merge') {
        r = R.radius(e.kind) * u; rings.push({ x: x, y: y, r: r, t: 0 }); joy[g.id] = 0.9;
        K.burst(puffs, x, y, 6 + e.kind * 2, ['#fff', '#ffe27a', '#ff9ad0', '#8fe3ff'], r * 4 + 60, 2.5 + e.kind * 0.4, 0);
        words.push({ x: x, y: y - r * 0.4, t: 0, s: '+' + e.points, big: e.chain > 1 ? 1 : 0 });
        if (!quiet) { K.sfx('merge', 0.7 + e.kind * 0.07 + e.chain * 0.12); if (e.kind > 4) { shake = 0.25 + e.kind * 0.07; K.buzz(15); } if (e.chain === 3 || e.chain === 5) K.toast($('toast'), 'Chain ×' + e.chain); }
      }
      if (e.type === 'hole') { K.sfx('hole'); K.buzz(200); shake = 1; words.push({ x: x, y: y, t: 0, s: '+' + e.points, big: 1 }); K.toast($('toast'), 'Black hole!'); }
      if (e.type === 'gulp') K.sfx('gulp', 0.8 + Math.random() * 0.8);
      if (e.type === 'bang') { flash = 1; shake = 1; dirty = true; hud(); K.sfx('bang'); K.toast($('toast'), 'Big bang! ×' + g.sky); K.burst(puffs, cx, cy, 90, ['#fff', '#ffe27a', '#ff9ad0', '#8fe3ff'], u * 13, 5, 0); }
      if (e.type === 'over') { K.sfx('over'); K.buzz(120); K.burst(puffs, x, y, 24, ['#ff5a6e', '#fff'], 200, 4, 0); if (mode === 'play') over(); }
    });
  }
  function frame(dt) {
    time += dt; shake = Math.max(0, shake - dt * 2.4); flash = Math.max(0, flash - dt * 1.4);
    var turn = Math.atan2(Math.sin(want - angle), Math.cos(want - angle)); angle += turn * Math.min(1, dt * 22);
    if (mode !== 'over') { acc += dt; while (acc >= R.STEP) { R.step(g, R.STEP); acc -= R.STEP; } events(); }
    if (g.danger > 0.25 && mode === 'play' && time - warned > 0.45) { warned = time; K.sfx('warn'); }
    if (shown !== g.score) { shown += Math.ceil((g.score - shown) * Math.min(1, dt * 9)); K.text($('score'), shown.toLocaleString('en')); }
    draw(dt);
  }
  function draw(dt) {
    var c = st.ctx, i, b, o;
    if (dirty) backdrop();
    st.paint();
    var sx = 0, sy = 0; if (shake > 0 && !K.calm) { sx = Math.sin(time * 71) * shake * 6; sy = Math.cos(time * 63) * shake * 6; }
    c.setTransform(st.dpr, 0, 0, st.dpr, sx * st.dpr, sy * st.dpr);
    var hot = g.danger > 0.12, L = R.LIMIT * u;
    c.strokeStyle = hot ? 'rgba(255,90,110,' + (0.65 + 0.35 * Math.sin(time * 14)) + ')' : 'rgba(255,255,255,.55)'; c.lineWidth = hot ? 4 : 2.5; c.setLineDash([u * 0.3, u * 0.28]); c.lineDashOffset = -time * 8; c.beginPath(); c.arc(cx, cy, L, 0, 7); c.stroke(); c.setLineDash([]);
    if (mode === 'play' && !g.hole) aimLine(c);
    if (g.hole) D.hole(c, cx + g.hx * u, cy + g.hy * u, u * Math.min(1.5, g.hole * 2.5) * (g.hole > 2 && !g.list.length ? 1.2 : 1), time);
    for (i = 0; i < g.list.length; i++) {
      b = g.list[i]; o = joy[b.id];
      if (o > 0) joy[b.id] = o - dt;
      var pop = o > 0.6 ? 1 + Math.sin((0.9 - o) / 0.3 * 3.14) * 0.09 : 1;
      D.put(c, b.kind, cx + b.x * u, cy + b.y * u, b.r * u * pop, b.a, u, b.out > 0.3 || g.hole ? 'worry' : o > 0 ? 'glee' : 'ok');
    }
    if (mode === 'play' && !g.hole) {
      var k = Math.min(1, 1 - (g.ready - g.t) / 0.42), hx = cx + Math.cos(angle) * R.START * u, hy = cy + Math.sin(angle) * R.START * u;
      if (k > 0) D.put(c, g.held, hx, hy, R.radius(g.held) * u * k, g.held === R.COMET ? time * 2 : 0, u, 'ok');
    }
    for (i = rings.length - 1; i >= 0; i--) { o = rings[i]; o.t += dt * 2.6; if (o.t >= 1) { rings.splice(i, 1); continue; } c.globalAlpha = 1 - o.t; c.strokeStyle = '#fff'; c.lineWidth = 5 * (1 - o.t) + 1; c.beginPath(); c.arc(o.x, o.y, o.r * (1 + o.t * 0.9), 0, 7); c.stroke(); }
    c.globalAlpha = 1; K.puffs(c, puffs, dt);
    if (mode !== 'title') { c.textAlign = 'center'; for (i = words.length - 1; i >= 0; i--) { o = words[i]; o.t += dt * 1.3; if (o.t >= 1) { words.splice(i, 1); continue; } c.globalAlpha = Math.min(1, 2 - o.t * 2); c.font = '900 ' + (o.big ? 24 : 18) + 'px ui-rounded, system-ui, sans-serif'; c.fillStyle = o.big ? '#ffe27a' : '#fff'; c.fillText(o.s, o.x, o.y - o.t * 34); } c.globalAlpha = 1; row(c); }
    if (flash > 0) { c.fillStyle = 'rgba(255,255,255,' + flash * 0.9 + ')'; c.fillRect(-20, -20, st.w + 40, st.h + 40); }
  }
  function aimLine(c) {
    var r = R.radius(g.held), d = R.landing(g, angle, r), ux = Math.cos(angle), uy = Math.sin(angle);
    c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath();
    for (var q = R.START - r - 0.25; q > d; q -= 0.34) { var x = cx + ux * q * u, y = cy + uy * q * u; c.moveTo(x + 2.2, y); c.arc(x, y, 2.2, 0, 7); } c.fill();
    c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1.5; c.beginPath(); c.arc(cx + ux * d * u, cy + uy * d * u, r * u, 0, 7); c.stroke();
  }
  // At the bottom: what comes next, and what becomes what.
  function row(c) {
    var n = R.KINDS.length, wide = Math.min(st.w - 24, 480), y = st.h - 36, x0 = (st.w - wide) / 2, gap = (wide - 78) / n;
    c.fillStyle = 'rgba(10,6,40,.45)'; K.box(c, x0, y - 25, wide, 50, 25); c.fill();
    c.fillStyle = 'rgba(255,255,255,.18)'; K.box(c, x0, y - 25, 62, 50, 25); c.fill();
    D.put(c, g.next, x0 + 31, y, Math.min(17, 9 + (g.next < 0 ? 5 : g.next * 2)), 0, u, 'ok');
    for (var i = 0; i < n; i++) { var far = i <= g.best || i < 5 || g.sky > 1; c.globalAlpha = far ? 1 : 0.35; D.put(c, i, x0 + 72 + gap * (i + 0.5), y, Math.min(gap * 0.42, 6 + i * 0.9), 0, u, 'ok'); }
    c.globalAlpha = 1;
  }

  $('playBtn').addEventListener('click', start); $('againBtn').addEventListener('click', start);
  $('homeBtn').addEventListener('click', home); $('backBtn').addEventListener('click', home);
  K.muteButton($('muteBtn'));
  st.fit(); home();
  K.loop(frame, st).start();
  window.__game = { game: function () { return g; }, stage: st, drop: function (a) { angle = want = a; let_go(); }, mode: function () { return mode; } };
})();
