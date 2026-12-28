/* High Drama: screens, input and drawing. Rules in rules.js, looks in draw.js, the frame in shared/endless.js. */
(function () {
  'use strict';
  var R = window.Rules, K = window.PlayKit, A = window.Art, D = window.Draw, $ = function (id) { return document.getElementById(id); };
  var st = K.stage($('stage')), fx = EndlessKit.fx(), g = R.newGame(11), mode = 'title', u = 40, bx = 0, cam = 0, time = 0, acc = 0, shake = 0, hint = 0, wide = false, dirty = true;
  var toss = [], bits = [], squash = 0, mood = 0, moodT = 0, clap = 0, say = null, dx = 4.5, mouse = null, keyDir = 0;
  var BAH = ['Too cold!', 'Too hot!', 'Too sweet!', 'Where is my biscuit?', 'This is coffee!', 'Not THAT cup!', 'I asked for lemon!', 'Too wet!'], COL = ['#ffe27a', '#fff', '#ff7ab0', '#7fd8c8'];
  K.sounds({
    hop: [['sine', 260, 520, 0.09, 0.1]], land: [['triangle', 190, 120, 0.05, 0.1]], put: [['triangle', 220, 110, 0.12, 0.3], ['square', 420, 300, 0.05, 0.05]], no: [['square', 180, 140, 0.1, 0.05]], warn: [['sine', 880, 700, 0.1, 0.05]], bad: [['square', 330, 262, 0.14, 0.05], ['square', 330, 262, 0.14, 0.05, 0.16]],
    grab: [['triangle', 523, 784, 0.09, 0.17], ['sine', 1046, 1318, 0.1, 0.06, 0.05]], up: [['triangle', 659, 659, 0.08, 0.16], ['triangle', 784, 784, 0.08, 0.16, 0.08], ['triangle', 1047, 1047, 0.22, 0.17, 0.16]], smash: [['sawtooth', 200, 60, 0.12, 0.06], ['square', 900, 300, 0.06, 0.03]], plop: [['sine', 420, 140, 0.16, 0.08]], boing: [['sine', 160, 760, 0.34, 0.2], ['sine', 240, 1140, 0.3, 0.07, 0.03]],
    rose: [['sine', 1047, 1568, 0.12, 0.13]], ouch: [['square', 520, 180, 0.24, 0.09], ['triangle', 140, 60, 0.22, 0.3]], splash: [['sawtooth', 700, 120, 0.4, 0.07], ['sine', 300, 90, 0.4, 0.14]], heart: [['sine', 660, 1320, 0.3, 0.15]],
    aria: [['sine', 784, 1047, 0.4, 0.13], ['sine', 1047, 1397, 1, 0.13, 0.35], ['triangle', 523, 698, 1, 0.07, 0.35]], tea: [['triangle', 523, 523, 0.12, 0.17], ['triangle', 659, 659, 0.12, 0.17, 0.12], ['triangle', 784, 784, 0.12, 0.17, 0.24], ['triangle', 1047, 1047, 0.5, 0.19, 0.36]], bah: [['sawtooth', 392, 180, 0.4, 0.07], ['sine', 500, 220, 0.4, 0.12]], over: [['triangle', 392, 370, 0.3, 0.18], ['triangle', 349, 330, 0.3, 0.18, 0.3], ['triangle', 311, 155, 0.9, 0.18, 0.6]]
  });
  var kit = EndlessKit.create({
    hud: '<span id="clap"></span><span id="hearts"></span>', dailyLabel: 'Show of the day',
    badges: [
      { id: 'tea1', icon: '🫖', name: 'Serve the first cup of tea', test: function () { return g.teas >= 1; } },
      { id: 'catch25', icon: '🧳', name: 'Catch 25 things in a show', test: function () { return g.caught >= 25; } },
      { id: 'bravo', icon: '👏', name: 'Applause times five', test: function () { return g.best >= 5; } },
      { id: 'rose8', icon: '🌹', name: '8 roses in a show', test: function () { return g.roses >= 8; } },
      { id: 'tea4', icon: '🎭', name: 'Serve four cups in one show', test: function () { return g.teas >= 4; } },
      { id: 'calm', icon: '🐸', name: 'Tea served twice without a scratch', test: function () { return !!g.clean; } },
      { id: 'k15', icon: '👑', name: 'Score 15,000', test: function (r) { return r.score >= 15000; } }
    ],
    start: function (round) { film(function () { g = R.newGame(round.seed); clear(); mode = 'play'; hint = kit.once('taught') ? 1 : 0; }); },
    home: function () { mode = 'title'; g = R.newGame(11); clear(); for (var i = 0; i < 7; i++) g.toss(); }
  });
  function clear() { fx.clear(); toss = []; bits = []; acc = shake = squash = moodT = mood = clap = 0; say = null; cam = g.y; dx = 4.5; press = null; keyDir = 0; hearts(); }
  st.onfit = function () {
    u = Math.max(26, Math.min(st.w / 9.4, st.h / 12.4, 84)); bx = (st.w - 9 * u) / 2; wide = bx > u * 0.7; K.dropPics(); dirty = true; if (kit) hearts(true);
    EndlessKit.warm([0, 1, 2, 3, 4, 5, 6, 7, 8].map(function (p) { return function () { D.frog(p, u); }; }).concat(['sofa', 'ladder', 'drum', 'cactus', 'anvil', 'lamp', 'piano'].map(function (k) { return function () { for (var l = 0; l < (k === 'sofa' ? 4 : 1); l++) D.thing(k, l, u); }; }), [0, 1, 2, 3].map(function (m) { return function () { D.diva(m, u); D.thing('trunk', m, u); }; }), [function () { D.cloth(0, 9.6, u); }, function () { D.cloth(1, 9.6, u); }]));
  };

  // ---------- hands: hold and drag to walk, a short tap puts the thing down there; or arrow keys and Space ----------
  var press = null;
  function live() { return mode === 'play' && !ShowMe.on; }
  function col(px) { return Math.max(0, Math.min(8, Math.floor((px - bx) / u))); }
  $('stage').addEventListener('pointerdown', function (e) { if (!live() || e.button > 0 || press) return; press = { id: e.pointerId, x: e.clientX, sx: e.clientX, t: 0, walk: false }; try { $('stage').setPointerCapture(e.pointerId); } catch (x) { /* fine */ } });
  $('stage').addEventListener('pointermove', function (e) { mouse = e.pointerType === 'mouse' ? e.clientX : null; if (!press || press.id !== e.pointerId) return; press.x = e.clientX; if (Math.abs(e.clientX - press.sx) > 14) press.walk = true; });
  function lift(e) {
    if (!press || press.id !== e.pointerId) return; var p = press; press = null; if (!live()) return;
    if (p.walk) { g.to = null; return; }
    if (g.hold) drop(col(p.x)); else g.to = (p.x - bx) / u;
  }
  $('stage').addEventListener('pointerup', lift); $('stage').addEventListener('pointercancel', function (e) { if (press && press.id === e.pointerId) { press = null; g.to = null; } });
  function drop(c) { var me = Math.floor(g.x); if (c === me) c = me + g.face; else if (Math.abs(c - me) > 2) c = me + (c > me ? 1 : -1); if (R.put(g, c)) { K.buzz(12); if (hint) { hint = 0; kit.once('taught', true); } } }
  var KEY = { ArrowLeft: -1, a: -1, A: -1, ArrowRight: 1, d: 1, D: 1 };
  window.addEventListener('keydown', function (e) {
    if (!live() || e.ctrlKey || e.metaKey || e.altKey) return;
    if (KEY[e.key]) { e.preventDefault(); keyDir = KEY[e.key]; g.to = keyDir > 0 ? 9 : 0; } else if (e.key === ' ' || e.key === 'ArrowDown' || e.key === 's') { e.preventDefault(); if (!e.repeat) { if (g.hold) drop(Math.floor(g.x) + g.face); } } else if (e.key === 'ArrowUp' || e.key === 'w') e.preventDefault();
  });
  window.addEventListener('keyup', function (e) { if (KEY[e.key] && KEY[e.key] === keyDir) { keyDir = 0; g.to = null; } });
  window.addEventListener('blur', function () { keyDir = 0; press = null; g.to = null; });

  // ---------- what happened ----------
  function X(x) { return bx + x * u; }
  function Y(y) { return st.h * 0.7 - (y - cam) * u; }
  function set(m, secs) { mood = m; moodT = secs; }
  function events() {
    var quiet = mode !== 'play'; function s(n, p, l) { if (mode === 'play') K.sfx(n, p, l); }
    g.events.splice(0).forEach(function (e) {
      var x = X(e.x), y = Y(e.y), i;
      if (e.type === 'hop') s('hop', 1, 0.7);
      if (e.type === 'land') { s('land', 1, 0.6); squash = 0.16; if (e.far > 0.5) fx.burst(x, y, 4, ['#fff', '#ffe9b0'], 90, 3, 80); }
      if (e.type === 'warn') { s(e.bad ? 'bad' : 'warn'); }
      if (e.type === 'catch') { s('grab', 1 + Math.min(12, g.chain) * 0.03); clap = 0.7; squash = 0.2; fx.ring(x, y - u * 1.4, u * 0.7, '#ffe27a'); fx.burst(x, y - u * 1.4, 7, COL, 150, 4, 160); if (!quiet) { K.buzz(14); if (e.up) { s('up'); fx.word('Bravo! ×' + R.applause(g), x, y - u * 2.4, true); clap = 1.6; } } }
      if (e.type === 'put') { s('put'); shake = Math.max(shake, 0.12); fx.burst(x, y, 9, ['#fff', '#ffe9b0'], 150, 4, 120); }
      if (e.type === 'no') s('no');
      if (e.type === 'boing') { s('boing'); fx.ring(x, y, u * 0.6, '#fff'); if (!quiet) K.buzz(18); }
      if (e.type === 'smash') { s('smash', 1, 0.8); var c = e.bad ? ['#4fb060', '#e8503a', '#a8b0cc'] : ['#d98a4a', '#ffcf4a', '#ff9ac0']; for (i = 0; i < 7 && bits.length < 50; i++) bits.push({ x: e.x, y: e.y + 0.2, vx: Math.random() * 6 - 3, vy: 2 + Math.random() * 4, r: Math.random() * 6, c: c[i % 3], t: 0, s: 0.12 + Math.random() * 0.14 }); fx.burst(x, y, 6, ['#fff', '#ffe9b0'], 140, 5, 60); }
      if (e.type === 'plop') { s('plop'); fx.burst(x, y, 9, ['#fff', '#7fe4e4'], 190, 5, 420); }
      if (e.type === 'rose') { s('rose'); fx.burst(x, y - u * 0.4, 9, ['#ff4f6a', '#ffb0c0', '#fff'], 150, 4, 120); if (!quiet) fx.word('+' + e.points, x, y - u, false); }
      if (e.type === 'ouch') { s(e.why === 'sea' ? 'splash' : 'ouch'); shake = 0.6; if (!quiet) { K.buzz(80); if (g.hearts) kit.toast(e.why === 'sea' ? 'Splash!' : e.why === 'note' ? 'Too shrill!' : 'Ouch!'); } fx.burst(x, y - u * 0.6, 16, ['#fff', '#ff7a8a', '#ffe27a'], 260, 5, 220); set(3, 0); hearts(); if (e.why !== 'sea' && !g.clean) g.scratched = true; }
      if (e.type === 'splash') fx.burst(x, y, 24, ['#fff', '#7fe4e4', '#22a0b4'], 340, 7, 500);
      if (e.type === 'heart') { s('heart'); hearts(); }
      if (e.type === 'aria') { s('aria'); set(2, 2.6); if (!quiet) kit.toast('🎵 High note! Find the gap'); }
      if (e.type === 'tea') { s('tea'); set(3, 2.4); clap = 2.6; say = { t: 'Mmm...', a: 0, of: 1.9 }; fx.burst(X(4.5), y - u * 3, 30, COL, 320, 6, 160); if (!quiet) { fx.word('+' + e.points.toLocaleString('en'), X(4.5), y - u * 1.5, true); K.buzz([20, 40, 20]); if (e.act === 2 && !g.scratched && g.hearts === 3) g.clean = true; if (kit.once('taught')) { hint = 0; kit.once('taught', true); } } }
      if (e.type === 'bah') { s('bah'); EndlessKit.warm([D.cloth.bind(null, (e.act + 1) % 6, 9.6, u)]); set(1, 1); say = { t: BAH[(e.act + g.seed) % BAH.length], a: 0, of: 2 }; if (!quiet) kit.toast(D.ACTS[e.act % 6].name); }
      if (e.type === 'over' && mode === 'play') over();
    });
  }
  function over() {
    mode = 'over'; K.sfx('over'); hearts(); var cv = document.createElement('canvas'), q = cv.getContext('2d'), a = g.act % 6; cv.width = 520; cv.height = 230; cv.style.width = '260px'; q.scale(2, 2);
    q.drawImage(D.cloth(a, 9.6, u), 0, -160, 260, 650); A.put(q, D.diva(g.teas ? 0 : 2, 40), 190, 58, 1); A.put(q, D.frog(5, 62), 62, 78, 1); q.fillStyle = D.ACTS[a].wood; q.fillRect(0, 106, 260, 9); q.fillStyle = D.ACTS[a].top; q.fillRect(0, 104, 260, 4);
    kit.finish({ score: g.score, title: g.why === 'sea' ? 'Washed off the stage' : g.why === 'note' ? 'Blown away' : 'Curtain!', quip: Math.round(g.high) + ' m up · ' + g.caught + ' caught · ' + g.teas + (g.teas === 1 ? ' cup' : ' cups') + ' of tea served', pic: cv, wait: 1300 });
  }
  function hearts(force) { var b = $('hearts'); if (!b || b.n === g.hearts && !force) return; b.n = g.hearts; b.textContent = ''; b.setAttribute('aria-label', g.hearts + ' hearts left'); var p = D.heart(24), c = document.createElement('canvas'); c.width = p.width; c.height = p.height; c.getContext('2d').drawImage(p, 0, 0); b.appendChild(c); b.appendChild(document.createTextNode(g.hearts)); }
  function meter() { var b = $('clap'), n = R.applause(g), t = '👏 ×' + n; if (b.t === t) return; b.t = t; b.textContent = t; b.className = 'x' + n; b.setAttribute('aria-label', 'Applause times ' + n); }

  // ---------- every frame ----------
  function calm() { return K.calm || (window.VBSettings && VBSettings.calm()); }
  function frame(dt) {
    time += dt; shake = Math.max(0, shake - dt * 1.6); squash = Math.max(0, squash - dt); clap = Math.max(0, clap - dt); moodT = Math.max(0, moodT - dt); if (say) { say.a += dt; if (say.a > say.of) say = null; }
    if (press && live()) { press.t += dt; if (press.t > 0.16 && !g.hold) press.walk = true; if (press.t > 0.3) press.walk = true; if (press.walk) g.to = (press.x - bx) / u; }
    if (mode === 'title') { if (g.over || g.high > 60) { g = R.newGame(11 + Math.floor(Math.random() * 40)); clear(); } }
    if (mode !== 'over' && mode !== 'pause') { acc += dt; while (acc >= R.STEP) { if (mode === 'title') Pilot(g, R.STEP, Pilot.HARD, Math.random); R.step(g, R.STEP); acc -= R.STEP; } } events();
    if (mode === 'play') { kit.score(g.score); meter(); } else if (mode === 'film') { meter(); }
    var want = Math.max(g.y, g.sea - 1); cam += (want - cam) * Math.min(1, dt * (g.hop && g.hop.kind === 'boing' ? 7 : 4)); dx += (g.lx - dx) * Math.min(1, dt * 5); draw(dt);
  }
  function draw(dt) {
    var c = st.ctx, i, o, x, y, w = 9 * u, lo = cam - st.h * 0.3 / u - 1, hi = cam + st.h * 0.7 / u + 1, W = 9.6 * u, L = bx - 0.3 * u;
    if (dirty) { st.still(function (q) { D.house(q, st.w, st.h, L, L + W, u); }); dirty = false; } st.paint();
    c.save(); if (shake > 0 && !calm()) c.translate(Math.sin(time * 80) * shake * 8, Math.cos(time * 67) * shake * 7);
    c.save(); if (wide) { c.beginPath(); c.rect(L, -20, W, st.h + 40); c.clip(); }
    for (i = Math.max(0, Math.floor(lo / 24)); i <= Math.floor(hi / 24); i++) c.drawImage(D.cloth(i % 6, 9.6, u), L, Y((i + 1) * 24), W, 24 * u + 1);
    // the wooden floor of the stage, and the scenery
    if (lo < 0) { c.drawImage(D.apron(W, u), L, Y(0), W, u * 7); }
    g.ledges.forEach(function (l, n) { if (!n && !l.y || l.y < lo || l.y > hi + 1) return; if (l.act) { A.put(c, D.balcony(u), X(4.5), Y(l.y) + u * 0.65, 1); return; } var wd = l.b - l.a + 1, act = Math.floor((l.y - 0.1) / 24) % 6; both(function (s) { var rx = X(s < 0 ? l.a + 0.35 : l.b + 0.65); c.strokeStyle = 'rgba(50,25,50,.5)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(rx, Y(l.y)); c.lineTo(rx, Math.max(-5, Y(l.y + 7))); c.stroke(); }); c.drawImage(D.ledge(act, wd, u), X(l.a) - 6, Y(l.y), wd * u + 12, u * 0.72); });
    // lights
    g.air.forEach(function (o) { var k = o.wait > 0 ? 0.75 + 0.25 * Math.sin(time * 14) : 0.55, b = D.beam(o.bad ? 1 : 0), bw = Math.max(1, o.w) * u * 1.15, f = R.under(g, Math.max(0, Math.min(8, Math.floor(o.x))), g.y + 0.5), by = Y(f ? f.y : g.y); c.globalAlpha = k; c.drawImage(b, X(o.x) - bw / 2, 0, bw, by); K.oval(c, X(o.x), by, bw / 2, u * 0.16, o.bad ? 'rgba(255,50,70,.75)' : 'rgba(255,236,120,.8)'); c.globalAlpha = 1; });
    if (g.notes.length && g.notes[0].wait > 0) { c.globalAlpha = 0.5 + 0.3 * Math.sin(time * 12); c.drawImage(D.beam(0), X(g.gap - 1), 0, u * 3, Y(g.y)); c.globalAlpha = 1; }
    g.flowers.forEach(function (f) { if (f.y > lo && f.y < hi) A.put(c, D.rose(u * 0.8), X(f.x), Y(f.y) - u * 0.42 + Math.sin(time * 3 + f.x) * 2, 1, Math.sin(time * 2 + f.x) * 0.1); });
    g.blocks.forEach(function (b) { if (b.y > hi || b.y + b.h < lo) return; var q = b.t < 0.22 ? 1 + 0.22 * Math.sin(b.t / 0.22 * 3.14) : 1, beat = b.beat && g.t - b.beat < 0.3 ? 1 - 0.35 * Math.sin((g.t - b.beat) / 0.3 * 3.14) : 1; c.save(); c.translate(X(b.x + b.w / 2), Y(b.y)); c.scale(q, (2 - q) * beat); var p = D.thing(b.kind, b.look % 4, u); c.drawImage(p, -p.width / 4, -b.h * u / 2 - p.height / 4, p.width / 2, p.height / 2); c.restore(); });
    if (mode === 'play' || mode === 'film' || mode === 'pause') ghosts(c); diva(c, dt);
    g.air.forEach(function (o) { if (o.wait > 0) return; var k = o.y - g.y > 7 ? (o.y - g.y - 7) / 4 : 0; x = X(o.x + (dx - o.x) * k * k); A.put(c, D.thing(o.kind, o.look, u), x, Y(o.y) - u * 0.5, 1, Math.sin(time * 5 + o.turn) * (o.bad ? 0.35 : 0.18)); });
    g.notes.forEach(function (n, k) { if (n.wait > 0) return; A.put(c, D.note(u, k % 2), X(n.x), Y(n.y) - u * 0.4, 1 + 0.08 * Math.sin(time * 16 + k), Math.sin(time * 6 + k) * 0.2); });
    frog(c);
    bits = bits.filter(function (b) { b.t += dt; b.vy -= 14 * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.t > 1.2) return false; c.save(); c.translate(X(b.x), Y(b.y)); c.rotate(b.r + b.t * 9); c.fillStyle = b.c; c.fillRect(-b.s * u / 2, -b.s * u / 3, b.s * u, b.s * u * 0.66); c.restore(); return true; });
    sea(c, lo, L, W); c.restore();
    var dw = wide ? 46 : Math.max(9, u * 0.3), d = D.drape(st.h); c.drawImage(d, wide ? L - 14 : -46 + dw, 0, 46, st.h); c.save(); c.translate(wide ? L + W + 14 : st.w + 46 - dw, 0); c.scale(-1, 1); c.drawImage(d, 0, 0, 46, st.h); c.restore();
    crowd(c); c.restore(); fx.draw(c, dt); speech(c);
    if (mode === 'title') { i = c.createLinearGradient(0, 0, 0, st.h); i.addColorStop(0, 'rgba(60,14,50,.5)'); i.addColorStop(0.3, 'rgba(60,14,50,0)'); i.addColorStop(0.62, 'rgba(60,14,50,0)'); i.addColorStop(1, 'rgba(40,10,40,.72)'); c.fillStyle = i; c.fillRect(0, 0, st.w, st.h); }
    if (hint && mode === 'play') teach(c);
  }
  function both(f) { f(-1); f(1); }
  // Where a tap would put the thing: the four places round the frog
  function ghosts(c) {
    if (!g.hold || g.hop || g.stun > 0) return; var me = Math.floor(g.x), at = mouse !== null ? col(mouse) : -9; if (at === me) at = me + g.face; if (EndlessKit.mouse && (keyDir || mouse === null)) at = me + g.face;
    [-2, -1, 1, 2].forEach(function (d) { var s = R.spot(g, me + d); if (!s || (s.w === 2 && Math.abs(d) === 2)) return; var on = at === me + d; c.globalAlpha = on ? 0.95 : 0.5 + 0.12 * Math.sin(time * 5); c.strokeStyle = on ? '#fff' : '#ffe27a'; c.lineWidth = on ? 4 : 2.5; c.setLineDash([7, 6]); K.box(c, X(s.x) + 3, Y(s.y + s.h) + 3, s.w * u - 6, s.h * u - 6, 8); c.stroke(); c.setLineDash([]); if (on) { c.globalAlpha = 0.35; A.put(c, D.thing(g.hold, g.look, u), X(s.x + s.w / 2), Y(s.y + s.h / 2), 1); } }); c.globalAlpha = 1;
  }
  function frog(c) {
    var x = X(g.x), y = Y(g.y), pose, sq = squash > 0 ? 1 - squash * 0.9 : 1, tilt = 0, walk = g.to !== null && Math.abs(g.to - g.x) > 0.08 && !g.hop;
    pose = g.over ? 5 : g.stun > 0 ? 5 : g.tea > 0 ? 8 : g.hop ? (g.hop.kind === 'climb' ? 7 : 4) : g.hold ? (walk && Math.floor(time * 9) % 2 ? 6 : 3) : walk ? 1 + Math.floor(time * 9) % 2 : 0;
    if (g.air.some(function (o) { return !o.bad && o.wait <= 0 && Math.abs(o.x - g.x) < 0.9 && o.y - g.y < 5; }) && pose < 3) pose = 3;
    if (g.over && mode === 'over') { tilt = 0.25; } 
    if (g.safe > 0 && !g.stun && !g.over && Math.floor(time * 11) % 2) return; if (g.hop && g.hop.kind === 'boing') tilt = g.hop.t / g.hop.of * 6.283 * g.face;
    if (!g.hop) { c.globalAlpha = 0.3; K.oval(c, x, y + 2, u * 0.42, u * 0.08, D.INK); c.globalAlpha = 1; }
    c.save(); c.translate(x, y); if (tilt) { c.translate(0, -u * 0.5); c.rotate(tilt); c.translate(0, u * 0.5); } c.scale(g.face * (2 - sq), sq); A.put(c, D.frog(pose, u), 0, -u * 0.76, 1);
    if (!g.over && !(g.tea > 0) && !g.hold) A.put(c, D.cup(u * 0.52), 2, -u * 1.42 + (walk ? Math.sin(time * 18) * 1.5 : 0), 1, Math.sin(time * 7) * (walk ? 0.12 : 0.04)); c.restore();
    if (g.hold) { var q = R.THINGS[g.hold], h = q.h * u, up = u * (g.hold === 'ladder' ? 0.35 : 1.28); A.put(c, D.thing(g.hold, g.look, u), x, y - up - h / 2 + (walk ? Math.sin(time * 18) * 1.5 : 0), g.hold === 'ladder' ? 0.8 : 0.94, Math.sin(time * 6) * 0.03); }
  }
  function diva(c, dt) {
    var top = st.h > 600 ? 62 : 54, size = u * (st.h < 620 ? 0.68 : 0.8), y = top + size * 1.55, x = X(1.4 + dx / 9 * 6.2), m = moodT > 0 ? mood : 0, soon = null, tea = g.tea > 0;
    if (mode === 'title') { y = st.h * 0.35; x = X(4.5); size = Math.min(u, st.h * 0.075); } else if (tea) { x = X(4.5); y = Y(g.y) - size * 1.75; if (Math.abs(g.x - 4.5) < 1.6) x = X(g.x > 4.5 ? 2.2 : 6.8); }
    diva.y = diva.y === undefined ? y : diva.y + (y - diva.y) * Math.min(1, dt * 4); diva.x = diva.x === undefined ? x : diva.x + (x - diva.x) * Math.min(1, dt * 6); if (!m) g.air.forEach(function (o) { if (o.wait > 0 && o.wait < 0.9) soon = o; if (o.wait <= 0 && o.y - g.y > 7) m = 1; }); if (soon) m = 1;
    if (g.over) m = 3; if (tea) m = 3;
    var sway = Math.sin(time * 1.6) * 0.05, px = diva.x + Math.sin(time * 1.1) * 4, py = diva.y; c.strokeStyle = '#e8c890'; c.lineWidth = 3; both(function (s) { c.beginPath(); c.moveTo(px + s * size * 1.2, py - size * 1.4); c.lineTo(px + s * size * 1.2, -4); c.stroke(); });
    A.put(c, D.diva(m, size), px, py, 1 + (m === 2 ? 0.03 * Math.sin(time * 30) : 0), sway); if (soon) A.put(c, D.thing(soon.kind, soon.look, u), px - size * 0.95, py - size * 1.05, 0.62 + 0.05 * Math.sin(time * 20), Math.sin(time * 13) * 0.2);
    diva.px = px; diva.py = py; diva.s = size;
  }
  function speech(c) {
    if (!say || mode === 'title') return; var k = Math.min(1, say.a * 6, (say.of - say.a) * 5), f = Math.round(Math.max(15, u * 0.4)); c.font = '900 ' + f + 'px ' + A.FONT; var w = c.measureText(say.t).width + 26, x = Math.max(w / 2 + 8, Math.min(st.w - w / 2 - 8, diva.px)), y = diva.py + diva.s * 1.42; c.globalAlpha = Math.max(0, k);
    c.fillStyle = D.INK; K.box(c, x - w / 2 - 3, y - f - 3, w + 6, f * 2 + 6, 14); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(diva.px - 9, y - f + 2); c.lineTo(diva.px, y - f - 13); c.lineTo(diva.px + 9, y - f + 2); c.fill(); K.box(c, x - w / 2, y - f, w, f * 2, 12); c.fill(); c.fillStyle = D.INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(say.t, x, y + 1); c.textBaseline = 'alphabetic'; c.globalAlpha = 1;
  }
  function sea(c, lo, L, W) {
    if (mode === 'title') return; var s = Math.max(g.sea, lo - 1.5), y = Y(s); if (y > st.h + u) return;
    for (var k = 0; k < 3; k++) { var p = D.waves(k, W, u), off = Math.sin(time * (1.3 - k * 0.2) + k * 2) * u * 0.4 - u, yy = y - u * 0.45 + k * u * 0.42 + Math.sin(time * 2 + k * 1.7) * 3; if (k === 1) { var fx1 = X(((time * 0.9) % 13) - 2); A.put(c, D.fish(u * 0.8), fx1, yy + u * 0.25 + Math.sin(time * 3) * u * 0.18, 1, Math.sin(time * 3) * 0.12); } c.drawImage(p, L + off, yy, W + u * 2, u * 1.9); }
    c.fillStyle = '#4fc8cc'; if (y + u * 1.8 < st.h) c.fillRect(L, y + u * 1.8, W, st.h);
    var near = g.y - g.sea; if (mode === 'play' && near < 3.5) { c.globalAlpha = (3.5 - Math.max(0, near)) / 3.5 * (0.25 + 0.15 * Math.sin(time * 9)); c.fillStyle = '#ff3c50'; c.fillRect(L, st.h - 14, W, 14); c.globalAlpha = 1; }
  }
  function crowd(c) { if (!wide || bx < 150) return; var n = Math.floor((bx - 20) / 74), i, r, x, y; for (r = 0; r < 2; r++) both(function (s) { for (i = 0; i < n; i++) { x = s < 0 ? 40 + i * 74 + r * 30 : st.w - 40 - i * 74 - r * 30; y = st.h - 66 + r * 40; A.put(c, D.viewer(i * 2 + r * 3 + (s > 0 ? 1 : 0), clap > 0 && Math.floor(time * 9 + i) % 2 ? 1 : 0), x, y - (clap > 0 ? Math.abs(Math.sin(time * 9 + i)) * 9 : 0), 1); } }); }
  // The first rounds: a hand shows what to do next, until the first thing has been put down
  function teach(c) {
    var good = g.air.filter(function (o) { return !o.bad; })[0], y = st.h * 0.86; if (g.hold) { var s = R.spot(g, Math.floor(g.x) + g.face) || R.spot(g, Math.floor(g.x) - g.face); if (!s) return; if (EndlessKit.mouse) EndlessKit.keys(c, st.w / 2, y, ['Space'], 1); K.hand(c, X(s.x + s.w / 2), Y(s.y + 0.4), 84, Math.sin(time * 7) > 0 ? 1 : 0, 1); }
    else if (good) { if (EndlessKit.mouse) EndlessKit.keys(c, st.w / 2, y, ['←', '→'], 1); K.hand(c, X(good.x), y, 84, 1, 0.95); }
  }

  // ---------- moving pictures before the first round ----------
  function film(then) {
    ShowMe.first({ key: 'highdrama.intro', secs: 12, skipAt: { right: 12, top: 62 }, then: function () { g.to = null; press = null; then(); }, script: function* (h) {
      g = R.newGame(4); mode = 'film'; clear(); g.score = 0; g.ledges = [{ y: 0, a: 0, b: 8, act: 0 }, { y: 4, a: 2, b: 7, act: 0 }, { y: 8, a: 1, b: 5, act: 0 }]; g.flowers = [{ x: 4.5, y: 4 }]; g.high = 0; g.next = 99; g.sea = -9; g.x = 2.5;
      function floor(x) { return { x: X(x), y: st.h * 0.88 }; } function send(x, look) { g.air.push({ kind: 'trunk', bad: false, x: x, y: 12, wait: 0.7, of: 0.7, w: 1, look: look, turn: 0 }); g.goal = x; }
      function* fetch(x, look) { send(x, look); h.at(floor(g.x)); yield 0.25; h.press(true); var from = g.x, t = 0; yield function (dt) { t += dt; var k = ShowMe.soft(t / 0.7), at = from + (x - from) * k; h.at(floor(at)); g.to = at; return t > 0.8; }; g.to = x; t = 0; yield function (dt) { t += dt; return !!g.hold || t > 3; }; h.press(false); g.to = null; yield 0.15; }
      function* place(cc) { var s = R.spot(g, cc); yield h.go(function () { return { x: X(cc + 0.5), y: Y(s ? s.y + 0.4 : 0.4) }; }, 0.35); yield h.tap(function () { R.put(g, cc); }); yield 0.25; }
      yield* fetch(4.5, 0); yield* place(5); yield* fetch(3.5, 1); g.to = 4.4; yield 0.5; g.to = null; yield* place(5); h.at(floor(4.5)); h.press(true); g.to = 5.5; var t = 0; yield function (dt) { t += dt; h.at(floor(Math.min(5.5, 4.5 + t * 2))); return g.y >= 4 && !g.hop || t > 3; }; h.press(false); h.hide(); g.to = null; clap = 1.5; h.mark(true, { x: X(g.x), y: Y(g.y + 2.4) }); yield 1.3;
    } });
  }

  st.fit(); kit.home(); K.loop(frame, st).start();
  window.__game = { game: function () { return g; }, kit: kit, stage: st, mode: function () { return mode; }, X: X, Y: Y, bot: function (secs) { var n = Math.round(secs / R.STEP); while (n-- > 0 && !g.over) { Pilot(g, R.STEP, Pilot.HARD, Math.random); R.step(g, R.STEP); } g.events.length = 0; cam = g.y; } };
})();
