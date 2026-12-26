/* Bank Holiday: screens, input and drawing. Rules in rules.js, looks in draw.js, the frame in shared/endless.js. */
(function () {
  'use strict';
  var R = window.Rules, K = window.PlayKit, A = window.Art, D = window.Draw, $ = function (id) { return document.getElementById(id); };
  var st = K.stage($('stage')), fx = EndlessKit.fx(), g = R.newGame(3), mode = 'title', u = 40, bx = 0, by = 0, time = 0, acc = 0, shake = 0, lean = 0, hint = 0, scene = 0, gone = [], rain = [];
  var shown = { x: 0, y: 0, id: 0, rot: 0, spin: 0 }, puff = 0, COL = ['#ff5a6e', '#ffd23f', '#5ad1ff', '#7fe0a4', '#fff'];
  K.sounds({
    move: [['triangle', 330, 300, 0.04, 0.05]], turn: [['triangle', 480, 620, 0.06, 0.08]], lock: [['sine', 150, 70, 0.12, 0.24], ['triangle', 260, 160, 0.06, 0.08]], thud: [['sine', 120, 50, 0.16, 0.26]],
    clear: [['triangle', 523, 523, 0.09, 0.17], ['triangle', 659, 659, 0.09, 0.17, 0.08], ['triangle', 880, 880, 0.2, 0.18, 0.16]], big: [['triangle', 784, 784, 0.1, 0.17], ['triangle', 988, 988, 0.1, 0.17, 0.09], ['triangle', 1175, 1175, 0.1, 0.17, 0.18], ['triangle', 1568, 1568, 0.32, 0.17, 0.27]],
    lean: [['sine', 880, 880, 0.26, 0.13], ['sine', 698, 698, 0.36, 0.13, 0.24]], slide: [['sawtooth', 90, 190, 0.4, 0.05], ['triangle', 600, 180, 0.4, 0.05]], wall: [['sine', 170, 50, 0.24, 0.3], ['square', 130, 70, 0.08, 0.05]],
    land: [['triangle', 523, 523, 0.1, 0.18], ['triangle', 784, 784, 0.1, 0.18, 0.1], ['triangle', 1047, 1047, 0.36, 0.2, 0.2]], over: [['triangle', 440, 220, 0.4, 0.2], ['triangle', 330, 110, 0.7, 0.2, 0.3]]
  });
  var kit = EndlessKit.create({
    hud: '<span id="trip"></span>', dailyLabel: 'Flight of the day',
    badges: [
      { id: 'port1', icon: '🛬', name: 'Land the first flight', test: function () { return g.flight >= 1; } },
      { id: 'bank1', icon: '🤸', name: 'Let a tilt fill a shelf', test: function () { return g.bestBank > 0; } },
      { id: 'two', icon: '🧳', name: '1,000 points at once', test: function () { return g.most >= 1000; } },
      { id: 'chain2', icon: '🎢', name: 'A shelf that fills the next one', test: function () { return g.bestChain >= 2; } },
      { id: 'port8', icon: '🌍', name: 'Land eight flights', test: function () { return g.flight >= 8; } },
      { id: 'k20', icon: '👑', name: 'Score 20,000', test: function (r) { return r.score >= 20000; } }
    ],
    start: function (round) { film(function () { clear(); g = R.newGame(round.seed); mode = 'play'; hint = kit.once('hands') ? 7 : 0; trip(); }); },
    home: function () { mode = 'title'; clear(); view(0); }
  });
  function clear() { fx.clear(); gone = []; acc = shake = 0; shown.id = 0; hold = null; held = {}; }
  function view(n) { scene = n; st.still(function (c) { D.sky(c, st.w, st.h, n); }); }
  st.onfit = function () {
    var top = 58; u = Math.floor(Math.min((st.w - 26) / (R.W + D.RIM * 2), (st.h - top - 16) / (R.H + D.DOME + D.RIM * 2), 62)); bx = Math.round((st.w - R.W * u) / 2); by = Math.round(top + (D.DOME + D.RIM) * u + Math.max(0, (st.h - top - 10 - (R.H + D.DOME + D.RIM * 2) * u) / 2));
    K.dropPics(); view(scene); var l = [function () { D.body(u); }]; R.KINDS.forEach(function (k, i) { [0, 1, 2, 3].forEach(function (q) { l.push(function () { D.bag(i, q, u); }); }); }); EndlessKit.warm(l);
  };
  function X(x) { return bx + (x + 0.5) * u; } function Y(y) { return by + (y + 0.5) * u; }

  // ---------- hands: drag sideways, tap to turn, flick down to drop; or keys ----------
  var hold = null, held = {}, cv = $('stage');
  function live() { return mode === 'play' && !ShowMe.on; }
  function used() { if (hint && kit.once('hands')) { kit.once('hands', true); hint = Math.min(hint, 2.5); } }
  cv.addEventListener('pointerdown', function (e) { if (!live() || e.button > 0) return; hold = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: time, bag: g.now && g.now.id, went: false, ly: e.clientY, lt: e.timeStamp, v: 0 }; try { cv.setPointerCapture(e.pointerId); } catch (err) { /* already gone */ } });
  cv.addEventListener('pointermove', function (e) {
    if (!hold || e.pointerId !== hold.id || !live()) return;
    var far = u * 0.82, dt = Math.max(1, e.timeStamp - hold.lt); hold.v = hold.v * 0.5 + 0.5 * (e.clientY - hold.ly) / dt; hold.ly = e.clientY; hold.lt = e.timeStamp;
    while (Math.abs(e.clientX - hold.x) > far) { var d = e.clientX > hold.x ? 1 : -1; hold.x += d * far; hold.went = true; hold.y0 = e.clientY; R.move(g, d); used(); }
    var dy = e.clientY - hold.y0; g.soft = !!g.now && hold.bag === g.now.id && dy > u * 1.3 && Math.abs(e.clientX - hold.x) < far; if (g.soft) hold.went = true;
  });
  function up(e) {
    if (!hold || e.pointerId !== hold.id) return; var h = hold; hold = null; if (!live()) return; g.soft = false;
    if (e.type === 'pointercancel') return;
    var dy = e.clientY - h.y0; if (dy > u * 0.9 && h.v > 0.55 && g.now && h.bag === g.now.id) { R.drop(g); used(); } else if (!h.went && Math.hypot(e.clientX - h.x0, e.clientY - h.y0) < 14) { R.turn(g); used(); }
  }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  var KEY = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowDown: 's', s: 's', ArrowUp: 't', w: 't', x: 't', ' ': 'x', Enter: 'x' };
  window.addEventListener('keydown', function (e) {
    var k = KEY[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (!k || !live() || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault(); if (e.repeat) return; used();
    if (k === 'l' || k === 'r') { R.move(g, k === 'l' ? -1 : 1); held.dir = k; held.t = 0.16; } if (k === 't') R.turn(g); if (k === 'x') R.drop(g); if (k === 's') g.soft = held.s = true;
  });
  window.addEventListener('keyup', function (e) { var k = KEY[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (k === held.dir) held.dir = null; if (k === 's') { held.s = false; g.soft = false; } });
  function repeat(dt) { if (!held.dir) return; held.t -= dt; while (held.t <= 0) { held.t += 0.045; if (!R.move(g, held.dir === 'l' ? -1 : 1)) break; } }

  // ---------- what happened ----------
  function dust(b, power) { var s = R.shape(b); fx.burst(bx + (b.x + s.w / 2) * u, by + (b.y + s.h) * u, power, ['#fff', '#cfe0ff'], 90, 3.5, 40); }
  function events() {
    var quiet = mode === 'title', s = quiet ? function () { /* the title is silent */ } : K.sfx;
    g.events.splice(0).forEach(function (e) {
      if (e.type === 'move') s('move'); if (e.type === 'turn') { s('turn'); shown.spin -= Math.PI / 2; }
      if (e.type === 'new' && held.s) g.soft = true;
      if (e.type === 'lock') { s('lock'); var b = g.bags.filter(function (q) { return q.id === e.id; })[0]; if (b) dust(b, e.fell > 2 ? 9 : 4); if (e.fell > 3) shake = Math.max(shake, 0.25); if (!quiet) K.buzz(8); }
      if (e.type === 'clear') {
        s(e.bank || e.chain > 1 || e.rows.length > 1 ? 'big' : 'clear', 0.94 + e.chain * 0.06); var mid = by + (e.rows[0] + 0.5) * u;
        e.rows.forEach(function (y) { for (var x = 0; x < R.W; x++) if (R.hull(x, y)) fx.burst(X(x), Y(y), 3, COL, 190, 4, 240); });
        e.bags.forEach(function (b, i) { gone.push({ b: b, t: -i * 0.03 }); });
        if (!quiet) { fx.word('+' + e.points.toLocaleString('en'), X(R.W / 2 - 0.5), mid, true); if (e.bank) fx.word('Tilt ×3', X(R.W / 2 - 0.5), mid - 34, true); else if (e.chain > 1) fx.word('Chain ×' + e.chain, X(R.W / 2 - 0.5), mid - 34, true); K.buzz(30); }
      }
      if (e.type === 'lean') s('lean'); if (e.type === 'slide' && e.any) s('slide'); if (e.type === 'wall') { s('wall'); shake = 0.5; if (!quiet) K.buzz(35); } if (e.type === 'thud') { s('thud'); shake = Math.max(shake, 0.2); }
      if (e.type === 'land' && !quiet) { s('land'); view(e.n); kit.toast('🛬 ' + D.PORTS[(e.n - 1) % D.PORTS.length]); fx.word('+' + e.points, X(R.W / 2 - 0.5), Y(1.5), true); fx.burst(st.w / 2, by + 2 * u, 30, COL, 330, 5, 300); }
      if (e.type === 'over' && mode === 'play') over();
      if (!quiet) trip();
    });
  }
  function trip() { var b = $('trip'), n = g.shelves % R.SHELVES, k = g.flight + '-' + n; if (b.k === k) return; b.k = k; b.textContent = ''; var t = document.createElement('b'); t.textContent = '✈️' + (g.flight + 1); b.appendChild(t); for (var i = 0; i < R.SHELVES; i++) { var q = document.createElement('i'); if (i < n) q.className = 'on'; b.appendChild(q); } b.setAttribute('aria-label', 'Flight ' + (g.flight + 1) + ', ' + n + ' of ' + R.SHELVES + ' shelves'); }
  function over() {
    mode = 'over'; K.sfx('over'); shake = 0.8;
    var c = document.createElement('canvas'), q = c.getContext('2d'); c.width = 520; c.height = 200; c.style.width = '260px'; q.scale(2, 2); D.sky(q, 260, 100, scene);
    [[1, 0, 26, 62], [5, 1, 92, 66], [4, 2, 160, 66], [0, 0, 203, 84]].forEach(function (b) { A.put(q, D.bag(b[0], b[1], 27), b[2], b[3], 1); }); A.put(q, D.pilot(0, true, 44), 230, 36, 1);
    kit.finish({ score: g.score, title: 'All packed!', quip: (g.flight ? g.flight + (g.flight === 1 ? ' flight' : ' flights') + ' to ' + D.PORTS[(g.flight - 1) % D.PORTS.length] + ' · ' : '') + g.shelves + ' shelves' + (g.bestBank ? ' · best tilt ' + g.bestBank.toLocaleString('en') : ''), pic: c, wait: 1300 });
  }

  // ---------- every frame ----------
  function calm() { return K.calm || (window.VBSettings && VBSettings.calm()); }
  function frame(dt) {
    time += dt; shake = Math.max(0, shake - dt * 2.4);
    if (mode === 'title') { title(dt); return; }
    if (mode === 'play') repeat(dt);
    if (mode !== 'over') { acc += dt; while (acc >= R.STEP) { R.step(g, R.STEP); acc -= R.STEP; } events(); }
    if (mode === 'play') kit.score(g.score);
    draw(dt);
  }
  function tilt() {      // how far over the plane is, in radians
    var p = g.p, a = 0.115 * (calm() ? 0.4 : 1), d = g.dir;
    if (g.phase === 'lean') return d * a * K.ease(p, 0, 0.95); if (g.phase === 'slide') return d * a; if (g.phase === 'back') return d * a * (1 - K.ease(p, 0, 1));
    return g.left <= 1 && !g.inBank && !g.over ? d * a * (0.12 + 0.07 * Math.sin(time * 9)) : Math.sin(time * 0.9) * 0.006;
  }
  function clouds(c, dt, fast) {
    puff += dt * (fast || 1); for (var i = 0; i < 7; i++) { var z = 0.5 + A.rnd(i + 5) * 0.8, size = Math.min(150, st.w * 0.3) * z, w = size * 2.4, x = ((A.rnd(i) * (st.w + w) - puff * (14 + z * 22)) % (st.w + w) + st.w + w) % (st.w + w) - w / 2; A.put(c, D.cloud(i % 3, scene, Math.round(size / 10) * 10), x, st.h * (0.12 + 0.8 * A.rnd(i + 40)) + Math.sin(time * 0.5 + i) * 6, 1); }
  }
  function plane(c, a) {      // everything after this is drawn in the leaning plane
    var mx = st.w / 2, my = by + R.H * u * 0.45, side = bx - D.RIM * u, long = Math.max(u * 0.6, Math.min(side + u, u * 8));
    c.translate(mx, my); c.rotate(a); c.scale(1 - Math.abs(a) * 0.4, 1 - Math.abs(a) * 0.4); c.translate(-mx, -my + Math.sin(time * 1.3) * 1.6);
    var w = D.wing(u, long), wy = by + R.H * u * 0.62; A.put(c, w, bx - D.RIM * u - long + (long + u) / 2, wy, 1); c.save(); c.translate(st.w, 0); c.scale(-1, 1); A.put(c, w, bx - D.RIM * u - long + (long + u) / 2, wy, 1); c.restore();
    var b = D.body(u); c.drawImage(b, bx - 1.2 * u, by - (1.2 + D.DOME) * u, b.width / 2, b.height / 2);
    // the flight deck
    var y = by - u * 1.12, size = u * 1.13, left = Math.max(0, g.left), hot = left <= 1 || g.inBank, of = R.every(g);
    A.put(c, D.gauge(g.dir, left, Math.max(of, left), Math.round(size), hot && time * 5 % 1 < 0.5), bx + u * 1.35, y, hot ? 1 + Math.sin(time * 12) * 0.05 : 1);
    A.put(c, D.pilot(g.inBank || hot ? g.dir : 0, g.over || g.phase === 'lean' || g.phase === 'slide', Math.round(size)), bx + R.W * u / 2, y, 1);
    A.put(c, D.glass(Math.round(size * 0.93)), bx + (R.W - 1.35) * u, y, 1);
    if (g.next && !g.over) { var s = R.SHAPES[g.next.kind][0], k = Math.min(0.5, 1.12 / Math.max(s.w, s.h)); A.put(c, D.bag(g.next.kind, g.next.look, u), bx + (R.W - 1.35) * u, y, k); }
  }
  function draw(dt) {
    var c = st.ctx, i, b, s, a = tilt(), x, y; st.paint(); lean += (a - lean) * Math.min(1, dt * 14); clouds(c, dt);
    c.save(); if (shake > 0 && !calm()) c.translate(Math.sin(time * 71) * shake * 6, Math.cos(time * 63) * shake * 5); plane(c, lean);
    // the side everything will slide to
    if (!g.over && (g.left <= 2 || g.inBank) && g.phase !== 'back') for (i = 0; i < 3; i++) { c.globalAlpha = (g.left <= 1 ? 0.75 : 0.4) * Math.max(0, Math.sin(time * 6 - i * 0.9)); for (y = 3; y < 11; y += 3.5) A.put(c, D.chevron(g.dir, Math.round(u * 0.7)), bx + R.W * u / 2 + g.dir * (R.W / 2 - 1.6 + i * 0.55) * u, by + y * u, 1); } c.globalAlpha = 1;
    // bags
    c.save(); c.clip(new Path2D(hullClip())); var k = g.phase === 'slide' ? Math.pow(g.p, 1.9) : g.phase === 'drop' ? g.p * g.p : 1;
    for (i = 0; i < g.bags.length; i++) { b = g.bags[i]; if (g.leaving.indexOf(b) >= 0) continue; D.put(c, b, bx + (b.x + b.ox * (1 - k)) * u, by + (b.y + b.oy * (1 - k)) * u, u); }
    if (g.now) ghostAndBag(c, dt); c.restore();
    // full shelves: light runs along them and the bags fly out
    gone = gone.filter(function (o) { o.t += dt; var t = Math.max(0, o.t) / 0.4; if (t >= 1) return false; b = o.b; s = R.shape(b); c.globalAlpha = 1 - Math.pow(t, 3); var grow = 1 + Math.sin(Math.min(1, t * 2.2) * Math.PI) * 0.1 - t * t * 0.55; D.put(c, b, bx + b.x * u, by + (b.y - t * t * 1.6) * u, u, grow); if (t < 0.4) { c.globalAlpha = 0.6 * (1 - t / 0.4); c.fillStyle = '#fff'; R.shape(b).c.forEach(function (q) { c.fillRect(bx + (b.x + q[0]) * u, by + (b.y + q[1]) * u, u, u); }); } c.globalAlpha = 1; return true; });
    fx.draw(c, dt); c.restore();
    if (hint > 0 && mode === 'play') hands(c, dt);
  }
  var clipped = { u: 0, d: '' };
  function hullClip() { var k = u + ',' + bx + ',' + by; if (clipped.u !== k) { var w = R.W * u, h = R.H * u; clipped = { u: k, d: 'M' + (bx - u * 0.04) + ' ' + (by - u * 0.05) + ' H' + (bx + w + u * 0.04) + ' V' + (by + h + u * 0.05) + ' H' + (bx - u * 0.04) + 'Z' }; } return clipped.d; }
  function ghostAndBag(c, dt) {
    var b = g.now, s = R.shape(b), n = R.floor(g), soft = Math.min(1, dt * 26);
    if (shown.id !== b.id) { shown.id = b.id; shown.x = b.x; shown.y = b.y - 1; shown.spin = 0; shown.cx = b.x + s.w / 2; shown.cy = b.y + s.h / 2 - 1; }
    if (n > 0) { c.fillStyle = 'rgba(255,255,255,.2)'; c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = Math.max(1.5, u * 0.05); s.c.forEach(function (q) { K.box(c, bx + (b.x + q[0]) * u + 3, by + (b.y + n + q[1]) * u + 3, u - 6, u - 6, u * 0.18); c.fill(); c.stroke(); }); }
    shown.cx += (b.x + s.w / 2 - shown.cx) * soft; var fall = g.phase === 'fall' && R.fits(g.m, b, 0, 1) ? Math.min(1, g.down / R.pace(g)) * (g.soft ? 0 : 1) : 0, cy = b.y + s.h / 2 + fall * 0.9; shown.cy += (cy - shown.cy) * Math.min(1, dt * (g.soft ? 40 : 24)); shown.spin += (0 - shown.spin) * Math.min(1, dt * 20);
    A.put(c, D.bag(b.kind, b.look, u), bx + shown.cx * u, by + shown.cy * u, 1.02, b.rot * Math.PI / 2 + shown.spin);
  }
  function hands(c, dt) {      // the first round: what a finger, or the keys, can do
    hint -= dt; if (hint <= 0) return; var a = Math.min(1, hint, (7 - hint) * 3), y = by + R.H * u * 0.62;
    if (EndlessKit.mouse) { EndlessKit.keys(c, st.w / 2, y, ['←', '→', '↑', 'Space'], a); return; }
    var k = time % 1.6 / 1.6, dx = Math.sin(k * 6.28) * u * 1.6; K.hand(c, st.w / 2 + dx, y, 92, 1, a);
  }

  // ---------- the title: the plane flies along with bags raining past ----------
  function title(dt) {
    var c = st.ctx, i, size = Math.min(76, st.w * 0.17, st.h * 0.1), my = st.h * 0.5; st.paint(); clouds(c, dt, 2.2);
    if (rain.length < Math.min(16, 6 + st.w / 110)) rain.push({ kind: rain.length % 8, look: Math.floor(Math.random() * 4), x: Math.random(), y: rain.z ? -0.2 : Math.random(), v: 0.1 + Math.random() * 0.08, r: Math.random() * 6, w: (Math.random() - 0.5) * 1.6 }); else rain.z = 1;
    rain.forEach(function (o) { o.y += o.v * dt; o.r += o.w * dt; if (o.y > 1.2) { o.y = -0.2; o.x = Math.random(); } A.put(c, D.bag(o.kind, o.look, Math.round(size * 0.62)), o.x * st.w, o.y * st.h, 1, o.r); });
    // the plane from the side, with the pilot
    var sway = Math.sin(time * 1.1) * 0.12, w = Math.min(st.w * 0.92, 560); c.save(); c.translate(st.w / 2, my + Math.sin(time * 1.7) * 9); c.rotate(sway); A.put(c, jet(w), 0, 0, 1);
    var pr = w / 500; A.put(c, D.pilot(1, sway > 0.09, Math.round(58 * pr * 1.25)), 166 * pr, -22 * pr, 1); c.restore();
    fx.draw(c, dt); var k = c.createLinearGradient(0, st.h - 260, 0, st.h); k.addColorStop(0, 'rgba(20,60,130,0)'); k.addColorStop(1, 'rgba(20,60,130,.62)'); c.fillStyle = k; c.fillRect(0, st.h - 260, st.w, 260);
  }
  function jet(w) {
    return A.unit('jet', 540, 290, w / 5.2, function (c) {
      var P = A.P, INK = '#2a2347', i; P(c, 'M-60 -40 L-128 -112 H-92 L20 -44Z', '#dfe7f2', INK, 5);
      P(c, 'M-205 -34 L-248 -124 H-204 L-146 -50Z', '#ff7a5c', INK, 6); P(c, 'M-252 -18 Q-252 -50 -196 -52 H130 Q226 -50 246 4 Q250 40 176 46 H-150 Q-226 30 -252 -18Z', A.lin(c, -52, 48, '#fff', '#f1f5fb', '#b9c6da'), INK, 6);
      P(c, 'M-212 4 Q-120 28 40 25 H243 Q230 44 176 44 H-150 Q-196 34 -212 4Z', '#ff7a5c'); P(c, 'M-226 -30 L-272 -44 H-244 L-190 -28Z', '#dfe7f2', INK, 5);
      for (i = 0; i < 7; i++) { A.D(c, -148 + i * 36, -18, 13, INK); A.D(c, -148 + i * 36, -18, 10, '#8fd4f7'); }
      ['#f7a857', '#fff', '#a96b40', '#ffa9c1', '#66c556'].forEach(function (q, n) { var x = -148 + (n + 1) * 36; c.save(); c.beginPath(); c.arc(x, -18, 10, 0, 7); c.clip(); A.D(c, x, -12, 8.5, q); A.both(function (s) { A.D(c, x + s * 6, -20, 3.4, q); A.D(c, x + s * 3, -13, 1.5, INK); }); c.restore(); });
      P(c, 'M-10 14 L-108 112 Q-112 120 -96 120 H-64 L78 18Z', A.lin(c, 14, 120, '#fff', '#c4cfdf'), INK, 6); P(c, 'M-104 112 H-62', null, '#ff7a5c', 9);
      A.R(c, -40, 62, 66, 30, 15, INK); A.R(c, -36, 66, 58, 22, 11, '#ffcf4a'); A.O(c, 20, 77, 6, 11, '#fff');
    });
  }

  // ---------- moving pictures before the first round ----------
  function film(then) {
    ShowMe.first({ key: 'bankholiday.intro', secs: 6.5, skipAt: { right: 12, top: 62 }, then: then, script: function* (h) {
      clear(); g = R.newGame(2); mode = 'film'; trip(); g.left = 1; g.dir = -1;
      // a hold where this giraffe, turned once and dropped at the right, makes two full shelves when the plane tips
      g.bags = [[1, 2, 0, 1, 11], [2, 3, 3, 5, 11], [4, 2, 2, 3, 11], [1, 3, 3, 6, 10], [5, 2, 1, 6, 7], [5, 3, 1, 3, 8], [5, 2, 0, 0, 9], [4, 2, 0, 1, 7]].map(function (q) { return { id: ++g.id, kind: q[0], look: q[1], rot: q[2], x: q[3], y: q[4], ox: 0, oy: 0 }; });
      g.now = { id: ++g.id, kind: 6, look: 0, rot: 0, x: 2, y: 0, ox: 0, oy: 0 }; g.next = { kind: 3, look: 0 }; g.m = R.grid(g.bags);
      function till(f) { var t = 0; return function (dt) { t += dt; return f() || t > 4; }; }
      function drag(dx, dy, secs, on) { var a = { x: X(3) + (on || 0) * u, y: Y(5.6) }, t = 0; h.at(a); h.press(true); return function (dt) { t += dt; var k = ShowMe.soft(t / secs); h.at({ x: a.x + u * dx * k, y: a.y + u * dy * k }); while (dx && g.now && g.now.x < 5 && k * 3 > g.now.x - 2 + 0.7) R.move(g, 1); return t > secs + 0.05; }; }
      yield h.go({ x: X(3), y: Y(5.6) }, 0.5); yield h.tap(function () { R.turn(g); }); yield 0.3;
      yield drag(3.2, 0, 0.7); h.press(false); yield 0.25; h.ring({ x: bx + u * 1.35, y: by - u * 1.12 }, 1.3, u * 0.8); yield 0.5;
      yield drag(0, 3.4, 0.18, 3); h.press(false); h.hide(); R.drop(g); yield till(function () { return g.now; }); yield 0.6;
    } });
  }

  st.fit(); kit.home(); K.loop(frame, st).start();
  window.__game = { game: function () { return g; }, kit: kit, stage: st, mode: function () { return mode; }, bot: function (sharp, hands) { R.bot(g, sharp || 1, hands || 6); }, view: view, set: function (q) { g = q; } };
})();
