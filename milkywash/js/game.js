/* Milky Wash: screens, input and drawing. Rules in rules.js, looks in draw.js, the frame in shared/endless.js. */
(function () {
  'use strict';
  var R = window.Rules, K = window.PlayKit, A = window.Art, D = window.Draw, $ = function (id) { return document.getElementById(id); };
  var st = K.stage($('stage')), fx = EndlessKit.fx(), g = R.newGame(3), mode = 'title', z = 1, time = 0, acc = 0, shake = 0, hint = 0, tail = [], snapped = 0, flash = 0, COL = ['#8fe8ff', '#fff', '#ff9ad1', '#ffe27a'];
  K.sounds({
    shot: [['sine', 620, 980, 0.07, 0.035]], hit: [['triangle', 300, 200, 0.05, 0.08]], big: [['triangle', 220, 90, 0.18, 0.2], ['sine', 500, 160, 0.14, 0.1]], small: [['triangle', 340, 150, 0.14, 0.17], ['sine', 900, 400, 0.1, 0.07]],
    peg: [['triangle', 520, 660, 0.08, 0.15]], pair: [['triangle', 659, 659, 0.08, 0.17], ['triangle', 988, 988, 0.2, 0.18, 0.08]], snap: [['sawtooth', 500, 120, 0.16, 0.09], ['triangle', 420, 140, 0.4, 0.14, 0.08]], lost: [['sine', 400, 240, 0.12, 0.06]], ate: [['square', 200, 140, 0.07, 0.05], ['square', 180, 120, 0.07, 0.05, 0.1]],
    ouch: [['sine', 160, 45, 0.32, 0.3], ['sawtooth', 320, 70, 0.3, 0.12]], moth: [['triangle', 880, 700, 0.1, 0.08], ['triangle', 880, 700, 0.1, 0.08, 0.14]], shoo: [['triangle', 700, 1400, 0.16, 0.16], ['sine', 1400, 2100, 0.2, 0.08, 0.1]], warn: [['square', 740, 740, 0.12, 0.045], ['square', 740, 740, 0.12, 0.045, 0.24], ['square', 740, 740, 0.12, 0.045, 0.48]], iron: [['sawtooth', 220, 90, 0.6, 0.08]],
    soap: [['sine', 523, 1047, 0.14, 0.14], ['sine', 784, 1568, 0.2, 0.14, 0.12]], wave: [['triangle', 392, 392, 0.1, 0.15], ['triangle', 523, 523, 0.1, 0.15, 0.1], ['triangle', 784, 784, 0.24, 0.16, 0.2]], heart: [['sine', 660, 1320, 0.3, 0.16]], over: [['triangle', 440, 220, 0.4, 0.2], ['triangle', 330, 110, 0.7, 0.2, 0.3]]
  });
  var kit = EndlessKit.create({
    hud: '<span id="mult">×1</span><span id="hearts"></span>', dailyLabel: 'Wash of the day',
    badges: [
      { id: 'pair1', icon: '🧦', name: 'Your first pair', test: function () { return g.pairs > 0; } },
      { id: 'run8', icon: '✨', name: '8 pairs without snapping the line', test: function () { return g.bestRun >= 8; } },
      { id: 'moth3', icon: '🦋', name: 'Chase away 3 moths in a round', test: function () { return g.moths >= 3; } },
      { id: 'clean3', icon: '🫧', name: '3 loads without a bump', test: function () { return g.clean >= 3; } },
      { id: 'x15', icon: '🚀', name: 'Reach ×15', test: function () { return g.top >= 15; } },
      { id: 'k50', icon: '👑', name: 'Score 50,000', test: function (r) { return r.score >= 50000; } }
    ],
    start: function (round) { film(function () { g = R.newGame(round.seed, st.w, st.h); mode = 'play'; clear(); hint = kit.once('fly') ? 7 : 0; }); },
    home: function () { mode = 'title'; clear(); }
  });
  function clear() { fx.clear(); tail = []; shake = acc = snapped = flash = 0; stick = null; keys = {}; pointer = null; }
  st.onfit = function () {
    R.resize(g, st.w, st.h); z = st.w / g.w; K.dropPics(); st.still(function (c) { D.sky(c, st.w, st.h); }); if (kit) hearts(true);
    var l = []; for (var i = 0; i < 10; i++) (function (k) { l.push(function () { D.sock(k, S(58)); }); })(i); [0, 1, 2, 3].forEach(function (k) { l.push(function () { D.big(k, S(90)); }); l.push(function () { D.small(k, S(80)); }); l.push(function () { D.white(tag(D.big(k, S(90)), 'b' + k)); }); l.push(function () { D.white(tag(D.small(k, S(80)), 's' + k)); }); }); EndlessKit.warm(l);
  };
  function S(n) { return Math.round(n * z); }
  function tag(p, k) { p.key = k; return p; }

  // ---------- hands: a stick wherever the finger lands; on a computer the mouse aims, keys or the button fly ----------
  var stick = null, keys = {}, pointer = null, FAR = 46;
  function live() { return mode === 'play' && !ShowMe.on; }
  function used() { if (hint && kit.once('fly')) { kit.once('fly', true); hint = Math.min(hint, 2.5); } }
  var cv = $('stage');
  cv.addEventListener('pointerdown', function (e) { if (!live() || e.button > 0) return; if (e.pointerType === 'mouse') { pointer = { x: e.clientX, y: e.clientY, down: true }; used(); } else if (!stick) { stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; } try { cv.setPointerCapture(e.pointerId); } catch (err) { /* already gone */ } });
  cv.addEventListener('pointermove', function (e) {
    if (!live()) return; if (e.pointerType === 'mouse') { pointer = { x: e.clientX, y: e.clientY, down: !!(e.buttons & 1) }; return; } if (!stick || e.pointerId !== stick.id) return;
    var dx = e.clientX - stick.x, dy = e.clientY - stick.y, d = Math.hypot(dx, dy); if (d > FAR * 1.35) { stick.x = e.clientX - dx / d * FAR * 1.35; stick.y = e.clientY - dy / d * FAR * 1.35; dx = e.clientX - stick.x; dy = e.clientY - stick.y; } stick.dx = dx; stick.dy = dy; if (d > 14) used();
  });
  function up(e) { if (e.pointerType === 'mouse') { if (pointer) pointer.down = false; } else if (stick && e.pointerId === stick.id) stick = null; }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  var KEY = { ArrowUp: 'u', w: 'u', ArrowRight: 'r', d: 'r', ArrowDown: 'd', s: 'd', ArrowLeft: 'l', a: 'l' };
  function key(e, on) { var k = KEY[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (!k || (on && (!live() || e.ctrlKey || e.metaKey || e.altKey))) return; if (on) { e.preventDefault(); used(); } keys[k] = on; }
  window.addEventListener('keydown', function (e) { key(e, true); }); window.addEventListener('keyup', function (e) { key(e, false); }); window.addEventListener('blur', function () { keys = {}; });
  function steer() {
    g.mx = g.my = 0; var kx = (keys.r ? 1 : 0) - (keys.l ? 1 : 0), ky = (keys.d ? 1 : 0) - (keys.u ? 1 : 0), d;
    if (stick) { d = Math.hypot(stick.dx, stick.dy); if (d > 7) { g.aim = Math.atan2(stick.dx, -stick.dy); var p = Math.max(0, Math.min(1, (d - 16) / (FAR - 16))); g.mx = stick.dx / d * p; g.my = stick.dy / d * p; } return; }
    if (pointer) { var dx = pointer.x - g.ship.x * z, dy = pointer.y - g.ship.y * z; d = Math.hypot(dx, dy); if (d > 12) { g.aim = Math.atan2(dx, -dy); if (pointer.down) { p = Math.min(1, d / 90); g.mx = dx / d * p; g.my = dy / d * p; } } }
    if (kx || ky) { d = Math.hypot(kx, ky); g.mx = kx / d; g.my = ky / d; if (!pointer) g.aim = Math.atan2(kx, -ky); }
  }

  function events() {
    var s = K.sfx;
    g.events.splice(0).forEach(function (e) {
      var x = (e.x || 0) * z, y = (e.y || 0) * z;
      if (e.type === 'shot') s('shot', 0.95 + Math.random() * 0.1); if (e.type === 'hit') { s('hit'); fx.burst(x, y, 4, ['#d9f4ff', '#fff'], 120, 4 * z, -30); }
      if (e.type === 'burst') { s(e.big ? 'big' : 'small'); fx.burst(x, y, e.big ? 20 : 12, COL, e.big ? 270 : 200, 6 * z, 0); fx.ring(x, y, (e.big ? 50 : 32) * z, '#fff'); { fx.word('+' + e.points.toLocaleString('en'), x, y); K.buzz(e.big ? 18 : 10); } if (e.big) shake = Math.max(shake, 0.25); }
      if (e.type === 'peg') { s('peg', 0.9 + e.n * 0.12); fx.ring(x, y, 22 * z, '#fff'); K.buzz(6); }
      if (e.type === 'pair') { s('pair', Math.min(2, 0.9 + e.mult * 0.035)); fx.burst(x, y, 16, ['#ffe27a', '#fff', D.SOCKS[e.kind][0]], 240, 5 * z, 0); fx.ring(x, y, 34 * z, '#ffe27a'); { fx.word('+' + e.points.toLocaleString('en'), x, y - 14, true); K.buzz(16); } }
      if (e.type === 'snap') { s('snap'); snapped = 1; shake = Math.max(shake, 0.4); { kit.toast('🧦 Snap!'); K.buzz(45); } }
      if (e.type === 'lost') { s('lost'); fx.burst(x, y, 5, ['#fff', '#cfe0ff'], 60, 4 * z, -30); } if (e.type === 'ate') { s('ate'); fx.burst(x, y, 6, ['#fff', '#e8d3ff'], 90, 3 * z, 60); }
      if (e.type === 'ouch') { s('ouch'); shake = 1; flash = 1; fx.burst(x, y, 26, ['#fff', '#8fe8ff', '#ff9438'], 330, 6 * z, 0); K.buzz(90); }
      if (e.type === 'moth') s('moth'); if (e.type === 'shoo') { s('shoo'); fx.burst(x, y, 14, ['#e8d3ff', '#ffe27a'], 200, 4 * z, 60); fx.word('+' + e.points.toLocaleString('en'), x, y, true); }
      if (e.type === 'warn') s('warn'); if (e.type === 'iron') s('iron'); if (e.type === 'soap') { s('soap'); fx.ring(x, y, 60 * z, '#8fe8ff'); kit.toast('🫧 Triple bubbles!'); }
      if (e.type === 'wave' && mode === 'play') { s('wave'); kit.toast('Load ' + e.n); } if (e.type === 'clear') fx.word('+' + e.points, st.w / 2, st.h * 0.3, true); if (e.type === 'heart') { s('heart'); kit.toast('❤️ A heart back!'); }
      if (e.type === 'over' && mode === 'play') over();
    });
  }
  function over() {
    mode = 'over'; K.sfx('over'); hearts(); mult();
    var c = document.createElement('canvas'), q = c.getContext('2d'); c.width = 520; c.height = 200; c.style.width = '260px'; q.scale(2, 2); D.sky(q, 260, 100); q.strokeStyle = '#fff'; q.lineWidth = 2; q.beginPath(); q.moveTo(0, 20); q.quadraticCurveTo(130, 44, 260, 18); q.stroke();
    [0, 1, 2, 4, 7].forEach(function (k, i) { var x = 26 + i * 34 + (i > 2 ? 58 : 0), y = 30 + Math.sin(i / 4 * 3.14) * 8; A.put(q, D.sock(k, 44), x, y + 22, 1, i % 2 ? 0.1 : -0.1); A.put(q, D.peg(34, true), x - 4, y + 4, 1); }); A.put(q, D.ship(56, true), 142, 62, 1, 0.25);
    kit.finish({ score: g.score, title: 'All washed out!', quip: 'Load ' + g.wave + ' · ' + g.pairs + (g.pairs === 1 ? ' pair' : ' pairs') + ' · best ×' + g.top, pic: c, wait: 1300 });
  }
  function hearts(force) { var b = $('hearts'); if (b.n === g.hearts && !force) return; b.n = g.hearts; b.textContent = ''; b.setAttribute('aria-label', g.hearts + ' hearts left'); var p = D.heart(70), c = document.createElement('canvas'); c.width = p.width; c.height = p.height; c.getContext('2d').drawImage(p, 0, 0); b.appendChild(c); b.appendChild(document.createTextNode(g.hearts)); }
  function mult() { var b = $('mult'); if (b.n === g.mult) return; var more = g.mult > b.n; b.n = g.mult; b.textContent = '×' + g.mult; b.className = g.mult > 1 ? '' : 'one'; if (more) { void b.offsetWidth; b.classList.add('pop'); } }

  // ---------- every frame ----------
  function calm() { return K.calm || (window.VBSettings && VBSettings.calm()); }
  function frame(dt) {
    time += dt; shake = Math.max(0, shake - dt * 2.2); flash = Math.max(0, flash - dt * 2.5); snapped = Math.max(0, snapped - dt * 1.6);
    if (mode === 'title') { title(dt); return; }
    if (mode === 'play') steer();
    if (mode !== 'over') { acc += dt; while (acc >= R.STEP) { R.step(g, R.STEP); acc -= R.STEP; } events(); } else drifting(dt);
    if (mode === 'play') kit.score(g.score); if (mode === 'play' || mode === 'film') { hearts(); mult(); }
    draw(dt);
  }
  function drifting(dt) { g.bundles.concat(g.socks).forEach(function (o) { o.x = (o.x + o.vx * dt + g.w) % g.w; o.y = (o.y + o.vy * dt + g.h) % g.h; o.a += o.spin * dt; }); }
  // Something that is half out on one side is half in on the other.
  function round(c, pic, o, r, k, turn) { var x = o.x, y = o.y, i, j, xs = [x], ys = [y]; if (x < r) xs.push(x + g.w); if (x > g.w - r) xs.push(x - g.w); if (y < r) ys.push(y + g.h); if (y > g.h - r) ys.push(y - g.h); for (i = 0; i < xs.length; i++) for (j = 0; j < ys.length; j++) A.put(c, pic, xs[i] * z, ys[j] * z, k, turn); }
  function draw(dt) {
    var c = st.ctx, i, o, k, s = g.ship; st.paint(); c.save(); if (shake > 0 && !calm()) c.translate(Math.sin(time * 71) * shake * 8, Math.cos(time * 63) * shake * 7);
    if (g.box) { k = g.box.t > 11 && Math.floor(time * 8) % 2 ? 0.4 : 1; c.globalAlpha = k; round(c, D.box(S(62)), g.box, 40, 1 + Math.sin(time * 5) * 0.06, Math.sin(time * 2) * 0.2); c.globalAlpha = 1; }
    for (i = 0; i < g.socks.length; i++) {
      o = g.socks[i]; var near = R.gap(g, o, s).d < 190, ok = R.matches(g, o), left = R.LIFE - o.t; if (left < 3 && Math.floor(time * 9) % 2) continue;
      if (ok) round(c, D.halo(1, S(58)), o, 40, 1 + Math.sin(time * 7) * 0.09, 0); else if (g.line.length >= R.PEGS && near) round(c, D.halo(0, S(54)), o, 40, 1, 0);
      round(c, D.sock(o.kind, S(58)), o, 30, Math.min(1, 0.4 + o.t * 3), Math.sin(o.a) * 0.7);
    }
    for (i = 0; i < g.shots.length; i++) { o = g.shots[i]; A.put(c, D.shot(S(38)), o.x * z, o.y * z, Math.min(1, 0.5 + o.t * 4) * (o.t > 0.62 ? (0.74 - o.t) * 8 : 1)); }
    for (i = 0; i < g.bundles.length; i++) { o = g.bundles[i]; var p = o.big ? D.big(o.look, S(90)) : D.small(o.look, S(80)), max = o.big ? 3 : 2; round(c, o.hit > 0.05 ? D.white(tag(p, (o.big ? 'b' : 's') + o.look)) : p, o, o.r + 12, 1 + Math.sin(time * 3 + o.id) * 0.025 - (max - o.hp) * 0.05, o.a); }
    if (g.moth) { o = g.moth; A.put(c, D.moth(Math.floor(time * 14) % 2, S(66)), o.x * z, o.y * z, o.hit ? 1.2 : 1, o.vx * 0.003); }
    machine(c, dt);
    if (g.iron) { o = g.iron; if (o.t < 0) { var wx = Math.max(34, Math.min(g.w - 34, o.x)) * z, wy = Math.max(110, Math.min(g.h * z - 34, o.y * z)); c.globalAlpha = 0.16 + 0.12 * Math.sin(time * 16); c.fillStyle = '#ff5a4a'; if (o.vx) c.fillRect(0, (o.y - 30) * z, st.w, 60 * z); else c.fillRect((o.x - 30) * z, 0, 60 * z, st.h); c.globalAlpha = 1; A.put(c, D.warn(S(56)), wx, wy, 1 + Math.sin(time * 16) * 0.12); } else { for (k = 1; k < 5; k++) { c.globalAlpha = 0.3 - k * 0.06; A.D(c, (o.x - o.vx * k * 0.05) * z, (o.y - o.vy * k * 0.05) * z, (30 - k * 4) * z, '#ff9438'); } c.globalAlpha = 1; c.save(); c.translate(o.x * z, o.y * z); if (o.vx < 0) c.scale(-1, 1); if (o.vy) c.rotate(o.vy > 0 ? 1.57 : -1.57); A.put(c, D.iron(S(76)), 0, 0, 1); c.restore(); } }
    fx.draw(c, dt); c.restore();
    if (flash > 0 && !calm()) { c.globalAlpha = flash * 0.4; c.fillStyle = '#fff'; c.fillRect(0, 0, st.w, st.h); c.globalAlpha = 1; }
    washline(c);
    if (stick && live()) { c.globalAlpha = 0.35; A.ring(c, stick.x, stick.y, FAR, '#fff', 3); c.globalAlpha = 0.6; A.D(c, stick.x + stick.dx, stick.y + stick.dy, 19, '#fff'); c.globalAlpha = 1; }
    if (hint > 0 && mode === 'play') hands(c, dt);
  }
  // The title: a big washing machine between two lines of socks, with laundry drifting by.
  function title(dt) {
    var c = st.ctx, w = st.w, h = st.h, i, k, m = Math.min(w, h * 0.75), big = Math.round(Math.min(230, m * 0.5)), cy = h * 0.47, n = Math.max(5, Math.min(11, Math.round(w / 74))); st.paint();
    [[0.1, 0.36, 1, 0], [0.86, 0.62, 0, 1], [0.72, 0.19, 3, 2], [0.24, 0.66, 2, 3]].forEach(function (q, j) { var small = j > 1, p = small ? D.small(q[2], Math.round(m * 0.2)) : D.big(q[2], Math.round(m * 0.27)); A.put(c, p, w * q[0] + Math.sin(time * 0.6 + j * 2) * 14, h * q[1] + Math.cos(time * 0.5 + j) * 12, 1, Math.sin(time * 0.4 + j) * 0.5 + j); });
    function line(y0, y1, sag, from) {
      function at(t) { return { x: -10 + (w + 20) * t, y: y0 + (y1 - y0) * t + Math.sin(t * 3.1416) * sag }; } c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); for (var t = 0; t <= 1.001; t += 0.04) { var q = at(t); if (t) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y); } c.stroke();
      for (var j = 0; j < n; j++) { var o = at((j + 0.5) / n), s = Math.min(84, w / n * 1.02), turn = Math.sin(time * 2 + j * 0.9 + from) * 0.13; A.put(c, D.sock((j * 3 + from) % 10, Math.round(s)), o.x + 3 - Math.sin(turn) * s * 0.4, o.y + s * 0.42, 1, turn); A.put(c, D.peg(Math.round(s * 0.8), true), o.x, o.y + 3, 1); }
    }
    line(h * 0.27, h * 0.21, h * 0.05, 0);
    var x = w / 2 + Math.sin(time * 0.8) * w * 0.05, y = cy + Math.sin(time * 1.3) * 10, a = Math.sin(time * 0.8 + 0.6) * 0.16 + 0.1; c.save(); c.translate(x, y); c.rotate(a); [-1, 1].forEach(function (d) { A.put(c, D.flame(Math.round(big * 0.7), Math.floor(time * 16 + d) % 3), d * big * 0.17, big * 0.62, 1); }); c.restore(); A.put(c, D.ship(big), x, y, 1, a);
    if (Math.random() < dt * 9) fx.burst(x - Math.sin(a) * -big * 0.6, y + big * 0.72, 1, ['#d9f4ff', '#fff', '#8fe8ff'], 90, 9, 60);
    for (i = 0; i < 9; i++) { k = (time * 0.16 + i / 9) % 1; c.globalAlpha = Math.sin(k * 3.14) * 0.95; A.put(c, D.shot(60), x + Math.sin(a) * big * 0.65 + Math.sin(i * 2.4 + time) * w * 0.05 + (A.rnd(i) - 0.5) * w * 0.7 * k, y - big * 0.62 - k * h * 0.4, 0.35 + A.rnd(i + 4) * 0.8); } c.globalAlpha = 1; fx.draw(c, dt);
    k = c.createLinearGradient(0, h - 260, 0, h); k.addColorStop(0, 'rgba(25,15,75,0)'); k.addColorStop(1, 'rgba(25,15,75,.75)'); c.fillStyle = k; c.fillRect(0, h - 260, w, 260);
  }
  function machine(c, dt) {
    var s = g.ship, i, x = s.x * z, y = s.y * z; if (g.over && mode !== 'title') return;
    // the odd socks fly along behind on a string
    var n = g.line.length, back = { x: s.x - Math.sin(s.a) * 24, y: s.y + Math.cos(s.a) * 24 }, was = back; while (tail.length < n) tail.push({ x: back.x, y: back.y }); tail.length = n;
    for (i = 0; i < n; i++) { var o = tail[i], d = R.gap(g, o, was), want = 27; o.x = was.x - (d.d > 0.1 ? d.x / d.d : 0) * Math.min(d.d, want); o.y = was.y - (d.d > 0.1 ? d.y / d.d : -1) * Math.min(d.d, want); o.y += dt * 14; c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 2; c.beginPath(); c.moveTo(was.x * z, was.y * z); c.lineTo(o.x * z, o.y * z); c.stroke(); was = o; }
    for (i = n - 1; i >= 0; i--) { A.put(c, D.sock(g.line[i], S(40)), tail[i].x * z, tail[i].y * z, 1, Math.sin(time * 5 + i) * 0.3); }
    if (s.safe > 0 && s.safe < 1 && Math.floor(time * 10) % 2) return; var push = Math.hypot(g.mx, g.my);
    if (push > 0.1) { c.save(); c.translate(x, y); c.rotate(Math.atan2(g.mx, -g.my)); A.put(c, D.flame(S(60), Math.floor(time * 20) % 3), 0, 36 * z, 0.7 + push * 0.5); c.restore(); if (Math.random() < dt * 24) fx.burst(x - g.mx * 34 * z, y - g.my * 34 * z, 1, ['#d9f4ff', '#fff'], 50, 5 * z, 0); }
    round(c, D.ship(S(62), flash > 0), s, 40, g.gun > 0.15 ? 1.05 : 1, s.a); if (s.safe > 0) A.put(c, D.shield(S(76)), x, y, 1 + Math.sin(time * 8) * 0.04); if (g.soap > 0) { c.globalAlpha = g.soap < 2 && Math.floor(time * 8) % 2 ? 0.2 : 0.8; c.strokeStyle = '#8fe8ff'; c.lineWidth = 4; c.beginPath(); c.arc(x, y, 38 * z, -1.57, -1.57 + 6.283 * g.soap / R.WASH); c.stroke(); c.globalAlpha = 1; }
  }
  function washline(c) {      // the pegs under the top row: what is on the line now, and how much room is left
    var w = Math.min(190, st.w * 0.5), x0 = st.w / 2 - w / 2, y = 72, i, sag = 8, full = g.line.length >= R.PEGS; c.globalAlpha = snapped > 0 ? 1 - snapped * 0.7 : 0.95; c.strokeStyle = full ? '#ff9aa6' : '#fff'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x0, y); c.quadraticCurveTo(st.w / 2, y + sag * 2, x0 + w, y); c.stroke();
    for (i = 0; i < R.PEGS; i++) { var px = x0 + w * (i + 0.5) / R.PEGS, py = y + sag * (i === 1 ? 1 : 0.55), on = i < g.line.length; if (on) A.put(c, D.sock(g.line[i], 44), px + 3, py + 22, 1, Math.sin(time * 3 + i) * 0.1); A.put(c, D.peg(36, on), px, py + 3, 1); } c.globalAlpha = 1;
  }
  function hands(c, dt) {
    hint -= dt; if (hint <= 0) return; var a = Math.min(1, hint, (7 - hint) * 3), y = st.h * 0.8, t = time * 2.4;
    if (EndlessKit.mouse) { EndlessKit.keys(c, st.w / 2, y, ['W', 'A', 'S', 'D'], a); c.globalAlpha = a; mouse(c, st.w / 2, y + 62); c.globalAlpha = 1; return; }
    if (stick) return; c.globalAlpha = a * 0.5; A.ring(c, st.w / 2, y, FAR, '#fff', 3); c.globalAlpha = 1; K.hand(c, st.w / 2 + Math.sin(t) * 34, y - Math.cos(t) * 34, 88, 1, a);
  }
  function mouse(c, x, y) { A.put(c, A.unit('mouse', 60, 70, 74, function (q) { A.P(q, 'M-17 -10 Q-17 -28 0 -28 Q17 -28 17 -10 V10 Q17 28 0 28 Q-17 28 -17 10Z', '#fff', '#2b2350', 5); A.P(q, 'M0 -26 V-4 M-16 -4 H16', null, '#2b2350', 3.5); A.P(q, 'M-14 -7 V-11 Q-13 -24 -2.5 -25 V-7Z', '#ffcf4a'); }), x + Math.sin(time * 3) * 26, y, 1); }

  // ---------- moving pictures before the first round ----------
  function film(then) {
    ShowMe.first({ key: 'milkywash.intro', secs: 9, skipAt: { right: 12, top: 62 }, then: then, script: function* (h) {
      g = R.newGame(4, st.w, st.h); mode = 'film'; clear(); g.wave = 1; g.next = null; var s = g.ship, W = g.w, H = g.h; s.x = W * 0.3; s.y = H * 0.62; s.safe = 0; s.a = 0.3; g.line = [1];
      var b = R.bundle(g, false, W * 0.62, H * 0.36, 2, [0, 1]); b.vx = 12; b.vy = 4; b.look = 1; var far = R.bundle(g, true, W * 0.14, H * 0.2, 0, [0, 1, 2, 3]); far.vx = 6; far.vy = 2;
      var home = { x: st.w * 0.5, y: st.h * 0.84 }; function till(f, max) { var t = 0; return function (dt) { t += dt; return f() || t > (max || 3); }; }
      // the hand holds the stick towards a target in the world, only aiming or also flying
      function hold(target, fly) { var d = R.gap(g, s, target()), n = Math.hypot(d.x, d.y) || 1, r = fly ? 44 : 20; g.aim = Math.atan2(d.x, -d.y); h.at({ x: home.x + d.x / n * r, y: home.y + d.y / n * r }); g.mx = fly ? d.x / n * 0.8 : 0; g.my = fly ? d.y / n * 0.8 : 0; }
      yield h.go(home, 0.4); h.press(true); yield till(function () { hold(function () { return b; }, false); return g.bundles.indexOf(b) < 0; });
      function find(k) { return g.socks.filter(function (o) { return o.kind === k; })[0]; } g.socks.forEach(function (o) { o.vx *= 0.4; o.vy *= 0.4; }); yield 0.3; var yes = find(1); if (yes) h.ring(function () { return { x: yes.x * z, y: yes.y * z }; }, 1, S(30));
      yield till(function () { var o = find(1); if (o) hold(function () { return o; }, true); return !o; }); h.ring($('mult'), 1.1); yield till(function () { var o = find(0); if (o) hold(function () { return o; }, true); return !o; }); g.mx = g.my = 0; h.press(false); h.hide(); yield 0.9;
    } });
  }

  st.fit(); kit.home(); K.loop(frame, st).start();
  window.__game = { game: function () { return g; }, kit: kit, stage: st, mode: function () { return mode; }, bot: function (sharp) { steer = function () { R.bot(g, sharp || 0.6, true); }; } };
})();
