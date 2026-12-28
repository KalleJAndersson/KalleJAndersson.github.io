/* The Pizza Has Landed: screens, input and drawing. Rules in rules.js, looks in draw.js, the frame in shared/endless.js. */
(function () {
  'use strict';
  var R = window.Rules, K = window.PlayKit, A = window.Art, D = window.Draw, $ = function (id) { return document.getElementById(id); };
  var st = K.stage($('stage')), fx = EndlessKit.fx(), g = R.newGame(3), mode = 'title', z = 1, time = 0, cam = { x: 0, y: -300 }, shake = 0, falls = [], hum = 0, mood = '', moodT = 0, blow = 0, eaten = null, hint = 0, spin = 0, streaks = [];
  K.sounds({
    hum: [['triangle', 150, 165, 0.12, 0.05], ['sawtooth', 75, 82, 0.12, 0.016]], up: [['sine', 260, 620, 0.2, 0.1]], soft: [['sine', 523, 523, 0.1, 0.14], ['sine', 659, 659, 0.1, 0.14, 0.09], ['sine', 1047, 1047, 0.3, 0.15, 0.18]], land: [['triangle', 200, 120, 0.12, 0.2], ['sine', 659, 784, 0.2, 0.12, 0.1]], bump: [['triangle', 190, 90, 0.14, 0.24]], drop: [['sine', 700, 260, 0.2, 0.1]], steal: [['square', 900, 620, 0.12, 0.05], ['square', 1000, 640, 0.16, 0.05, 0.14]],
    gull: [['sawtooth', 820, 1150, 0.12, 0.035], ['sawtooth', 1150, 760, 0.22, 0.035, 0.12]], crash: [['sawtooth', 240, 50, 0.4, 0.17], ['sine', 120, 40, 0.4, 0.3]], splash: [['sine', 420, 80, 0.35, 0.2], ['triangle', 900, 200, 0.25, 0.08, 0.05]], cold: [['sine', 392, 370, 0.2, 0.15], ['sine', 311, 220, 0.45, 0.15, 0.22]], gift: [['sine', 880, 1319, 0.12, 0.13], ['sine', 1319, 1760, 0.18, 0.11, 0.09]], warn: [['sine', 480, 620, 0.35, 0.05]], gust: [['sine', 300, 520, 0.8, 0.07]], boing: [['sine', 180, 420, 0.18, 0.2]], heart: [['sine', 660, 1320, 0.3, 0.15]], pizza: [['triangle', 330, 494, 0.1, 0.12]], over: [['triangle', 440, 220, 0.4, 0.2], ['triangle', 330, 110, 0.7, 0.2, 0.3]]
  });
  var kit = EndlessKit.create({
    hud: '<span id="mult" class="one">×1</span><span id="hearts"></span>', dailyLabel: 'Coast of the day',
    badges: [
      { id: 'first', icon: '🍕', name: 'Your first delivery', test: function () { return g.done > 0; } },
      { id: 'feather5', icon: '🪶', name: '5 feather-soft landings', test: function () { return g.feather >= 5; } },
      { id: 'run4', icon: '🌿', name: '4 perfect pizzas in a row', test: function () { return g.bestRun >= 4; } },
      { id: 'hot6', icon: '🔥', name: 'Serve 6 piping hot pizzas', test: function () { return g.hot >= 6; } },
      { id: 'n20', icon: '🛵', name: '20 deliveries in a round', test: function () { return g.done >= 20; } },
      { id: 'k5', icon: '👑', name: 'Score 5,000', test: function (r) { return r.score >= 5000; } }
    ],
    start: function (round) { film(function () { g = R.newGame(round.seed); mode = 'play'; clear(); hint = kit.once('fly') ? 1 : 0; }); },
    home: function () { mode = 'title'; g = R.newGame(11); clear(); }
  });
  function clear() { fx.clear(); falls = []; hands = {}; keys = {}; shake = moodT = hint = 0; mood = ''; eaten = null; streaks = []; cam.x = aimX(); cam.y = aimY(); }
  st.onfit = function () { z = Math.min(st.w / 470, st.h / 620); z = Math.round(z * 100) / 100; K.dropPics(); st.still(function (c) { D.sky(c, st.w, st.h); }); if (kit) hearts(true); var l = [function () { D.hills(0, z); }, function () { D.hills(1, z); }]; ['', 'happy', 'wow', 'sad'].forEach(function (m) { l.push(function () { D.drone(z, m); }); }); [0, 1].forEach(function (p) { l.push(function () { D.gull(z, p); }); }); l.push(function () { D.gift(z); }); EndlessKit.warm(l); };
  // What the player sees: a little ahead, towards the customer, and never much more of the sea than its surface.
  function aimX() { var p = R.goal(g), s = g.ship; return s.x + Math.max(-90, Math.min(110, (p.x - s.x) * 0.3)); }
  function aimY() { var half = st.h / z / 2; return Math.min(70 - half + 40, g.ship.y + (mode === 'title' ? -60 : 30)); }
  function X(x) { return (x - cam.x) * z + st.w / 2; } function Y(y) { return (y - cam.y) * z + st.h / 2; }

  // ---------- hands: the left of the screen flies left, the right flies right, the middle or both thumbs straight up ----------
  var hands = {}, keys = {}, botOn = null;
  function live() { return mode === 'play' && !ShowMe.on; }
  function side(x) { var third = Math.min(st.w / 3, 260), a = x - st.w / 2; return a < -third / 2 ? 'l' : a > third / 2 ? 'r' : 'm'; }
  var cv = $('stage');
  cv.addEventListener('pointerdown', function (e) { if (!live() || e.button > 0) return; hands[e.pointerId] = side(e.clientX); try { cv.setPointerCapture(e.pointerId); } catch (err) { /* gone already */ } });
  cv.addEventListener('pointermove', function (e) { if (hands[e.pointerId]) hands[e.pointerId] = side(e.clientX); });
  function up(e) { delete hands[e.pointerId]; } cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('lostpointercapture', up);
  var KEY = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowUp: 'm', w: 'm', ' ': 'm' };
  function key(e, on) { var k = KEY[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (!k || (on && (!live() || e.ctrlKey || e.metaKey || e.altKey))) return; if (on) e.preventDefault(); keys[k] = on; }
  window.addEventListener('keydown', function (e) { key(e, true); }); window.addEventListener('keyup', function (e) { key(e, false); }); window.addEventListener('blur', function () { keys = {}; hands = {}; });
  function steer() { if (botOn !== null) { R.bot(g, botOn); return; } var l = !!keys.l, r = !!keys.r, k; if (keys.m) l = r = true; for (k in hands) { if (hands[k] !== 'r') l = true; if (hands[k] !== 'l') r = true; } g.left = l; g.right = r; }

  function feel(m, secs) { mood = m; moodT = secs; }
  function events() {
    var s = K.sfx, film = mode === 'film';
    g.events.splice(0).forEach(function (e) {
      var x = X(e.x || 0), y = Y(e.y || 0);
      if (e.type === 'up') s('up'); if (e.type === 'pizza') { s('pizza'); fx.ring(X(g.ship.x), Y(g.ship.y - 26), 40 * z, '#ffe58a'); }
      if (e.type === 'landed') { eaten = { p: g.start, t: 0 }; s(e.soft ? 'soft' : 'land', e.soft ? Math.min(1.5, 0.94 + e.mult * 0.05) : 1); feel(e.tops > 5 ? 'happy' : '', 1.4); fx.burst(x, y - 20 * z, e.soft ? 22 : 10, ['#ffe58a', '#fff', '#ff7a5c'], 230, 5 * z, 200); fx.word('+' + e.points.toLocaleString('en'), x, y - 78 * z, true); if (!film) kit.toast(e.tops === R.TOPS && e.soft ? 'Perfetto! ×' + e.mult : e.soft ? 'Soft as a feather' : e.tops ? 'It has landed!' : 'Just a crust…'); K.buzz(e.soft ? 14 : 34); if (hint) kit.once('fly', true); }
      if (e.type === 'drop') { s('drop'); falls.push({ x: e.x, y: e.y, vx: e.v * 60 + g.ship.vx, vy: g.ship.vy - 40, k: e.kind, t: 0 }); feel('wow', 0.5); } if (e.type === 'steal') { s('steal'); feel('sad', 0.9); fx.burst(x, y, 8, '#fff', 120, 4 * z, 60); }
      if (e.type === 'gull') s('gull'); if (e.type === 'bump') { s('bump'); shake = Math.max(shake, 0.35); K.buzz(20); fx.burst(x, y, 6, ['#ffe9c9', '#fff'], 110, 4 * z, 60); } if (e.type === 'boing') { s('boing'); shake = Math.max(shake, 0.3); K.buzz(20); }
      if (e.type === 'gift') { s('gift'); fx.burst(x, y, 14, ['#8fe0a0', '#ffe58a', '#fff'], 200, 4 * z, 100); fx.word(e.add ? '+1 🌿' : '+' + e.points, x, y - 20, true); }
      if (e.type === 'crash') { s('crash'); shake = 1; K.buzz(90); fx.burst(x, y, 34, ['#ffd45e', '#e2413a', '#fff', '#ff9438'], 340, 7 * z, 300); } if (e.type === 'splash') { s('splash'); shake = 0.6; K.buzz(60); fx.burst(x, Y(0), 34, ['#8fe0ee', '#fff', '#3fb6c6'], 330, 7 * z, 420); }
      if (e.type === 'oops') { if (e.why === 'cold') { s('cold'); if (!film) kit.toast('Ice cold!'); } feel('sad', 1.4); if (hint) hint = 1; } if (e.type === 'warn') s('warn'); if (e.type === 'gust') s('gust'); if (e.type === 'heart') { s('heart'); hearts(); }
      if (e.type === 'over' && mode === 'play') over();
    });
  }
  function over() {
    mode = 'over'; K.sfx('over'); hearts(); mult(); var c = document.createElement('canvas'), q = c.getContext('2d'); c.width = 520; c.height = 200; c.style.width = '260px'; q.scale(2, 2); D.sky(q, 260, 100); q.fillStyle = '#2a9ab0'; q.fillRect(0, 82, 260, 20); A.put(q, D.guest(1, 1, 'sad'), 40, 62, 1); A.put(q, D.guest(4, 1, 'happy'), 220, 62, 1); A.put(q, D.drone(1.2, 'sad'), 130, 60, 1, 0.12); q.save(); q.translate(133, 34); q.rotate(0.12); A.put(q, D.pizza(1.2), 0, 0, 1); q.restore();
    kit.finish({ score: g.score, title: 'Kitchen closed!', quip: g.done + (g.done === 1 ? ' pizza' : ' pizzas') + ' · ' + g.feather + ' feather-soft · best ×' + g.top, pic: c, wait: 1300 });
  }
  function hearts(force) { var b = $('hearts'); if (b.n === g.hearts && !force) return; b.n = g.hearts; b.textContent = ''; b.setAttribute('aria-label', g.hearts + ' tries left'); for (var i = 0; i < R.HEARTS; i++) { var p = D.slice(60, i < g.hearts ? 1 : 0), c = document.createElement('canvas'); c.width = p.width; c.height = p.height; c.getContext('2d').drawImage(p, 0, 0); b.appendChild(c); } }
  function mult() { var b = $('mult'); if (b.n === g.mult) return; var more = g.mult > b.n; b.n = g.mult; b.textContent = '×' + g.mult; b.className = g.mult > 1 ? '' : 'one'; if (more) { void b.offsetWidth; b.classList.add('pop'); } }

  // ---------- every frame ----------
  function calm() { return K.calm || (window.VBSettings && VBSettings.calm()); }
  function frame(dt) {
    time += dt; shake = Math.max(0, shake - dt * 2.2); moodT -= dt; if (moodT <= 0) mood = ''; if (eaten) eaten.t += dt;
    if (mode === 'title') { g.ship.on = null; g.state = 'show'; g.ship.x = 60 + Math.sin(time * 0.4) * 50; g.ship.y = -430 + Math.sin(time * 0.9) * 16; g.ship.a = Math.cos(time * 0.4) * 0.12; g.left = g.right = true; cam.x = 60; cam.y = -330 * 1; }
    else { if (mode === 'play') steer(); if (mode !== 'over') { FairPlay.even(dt, function (p) { R.step(g, p); }); events(); } if (mode === 'play') kit.score(g.score); hearts(); mult(); var ox = cam.x, oy = cam.y, k = 1 - Math.exp(-dt * 3.2); cam.x += (aimX() - cam.x) * k + g.ship.vx * dt * 0.75; cam.y += (aimY() - cam.y) * k; fx.shift((ox - cam.x) * z, (oy - cam.y) * z); }
    var on = g.state === 'fly' && (g.left || g.right); hum -= dt; if (on && hum <= 0 && (mode === 'play' || mode === 'film')) { hum = 0.09; K.sfx('hum', 0.9 + Math.random() * 0.1 - g.ship.vy * 0.0006); }
    draw(dt);
  }
  function layer(c, pic, far, y, w) { var x = -((cam.x * far * z) % w); if (x > 0) x -= w; x -= 0; while (x < st.w) { c.drawImage(pic, x, y, w, 420 * z); x += w; } }
  function sea(c) {
    var y = Y(0), i; if (y > st.h) return; c.fillStyle = '#2a9ab0'; c.fillRect(0, y, st.w, st.h - y); c.fillStyle = '#1c7f98'; c.fillRect(0, y + 26 * z, st.w, st.h); c.fillStyle = 'rgba(255,240,190,.55)'; for (i = 0; i < 26; i++) { var x = ((i * 137 - cam.x * (0.8 + (i % 3) * 0.1)) * z) % (st.w + 80); if (x < -40) x += st.w + 80; c.fillRect(x - 20, y + (10 + (i * 29) % 90) * z, (16 + (i * 7) % 30 + Math.sin(time * 2 + i) * 8) * z, 2.2 * z); }
    c.strokeStyle = '#d9f6f2'; c.lineWidth = 3 * z; c.beginPath(); for (i = -1; i * 24 * z < st.w + 40; i++) { var wx = Math.floor(cam.x / 24) * 24 + (i - Math.ceil(st.w / z / 48)) * 24, px = X(wx); c.moveTo(px, y); c.quadraticCurveTo(px + 12 * z, y - (5 + Math.sin(time * 2 + wx) * 2) * z, px + 24 * z, y); } c.stroke();
  }
  function draw(dt) {
    var c = st.ctx, i, o, p, s = g.ship, W = D.FAR * z; st.paint(); c.save(); if (shake > 0 && !calm()) c.translate(Math.sin(time * 71) * shake * 8, Math.cos(time * 63) * shake * 7);
    var hz = Y(0) * 0.35 + st.h * 0.62; layer(c, D.hills(0, z), 0.08, hz - 330 * z, W); layer(c, D.hills(1, z), 0.24, Y(0) * 0.6 + st.h * 0.36 - 300 * z, W); var by = Y(0) * 0.6 + st.h * 0.36 + 118 * z; if (by < st.h) { c.fillStyle = '#f7b79a'; c.fillRect(0, by, st.w, st.h - by); }
    // houses, their washing, and the tables
    for (i = 0; i < g.blocks.length; i++) { o = g.blocks[i]; var x0 = X(o.x); if (x0 > st.w + 30 || x0 + o.w * z < -30) { if (x0 + o.w * z < -900 * z) o.pic = null; continue; } var n = g.blocks[i + 1]; if (n && n.x - o.x - o.w > 20 && n.x - o.x - o.w < 80) { var m = Math.min(o.h, n.h); if (m > 170) D.wash(c, x0 + o.w * z, X(n.x), Y(-m + 60), o.id, time, g.wind); } D.putHouse(c, o, x0, Y(-o.h), z); }
    if (eaten && eaten.p.i) table(c, eaten.p, 'happy'); else table(c, g.start, ''); for (i = g.pads.length - 1; i >= 0; i--) table(c, g.pads[i], i ? 'wait' : Math.abs(g.pads[i].x - s.x) < 160 ? 'wow' : ''); sea(c); for (i = 0; i < g.pads.length + 1; i++) { o = i ? g.pads[i - 1] : g.start; if (o.kind === 'boat') { c.globalAlpha = 0.9; c.fillStyle = '#d9f6f2'; c.fillRect(X(o.x - 92), Y(-2), 184 * z, 3 * z); c.globalAlpha = 1; } }
    for (i = 0; i < g.balloons.length; i++) { o = g.balloons[i]; A.put(c, D.balloon(z, o.c), X(o.x), Y(o.y + 14), 1, Math.sin(time + o.phase) * 0.05); }
    for (i = 0; i < g.gifts.length; i++) { o = g.gifts[i]; A.put(c, D.gift(z), X(o.x), Y(o.y + Math.sin(time * 1.6 + o.phase) * 9), 1, Math.sin(time * 1.3 + o.phase) * 0.12); }
    if (mode !== 'over' || g.hearts > 0) { if (mode === 'play' && g.state === 'fly') guide(c); ship(c, dt); }
    for (i = falls.length - 1; i >= 0; i--) { o = falls[i]; o.t += dt; o.vy += 420 * dt; o.x += o.vx * dt; o.y += o.vy * dt; if (o.y > 0 || o.t > 3) { if (o.y > 0) fx.burst(X(o.x), Y(0), 4, '#fff', 80, 3 * z, 200); falls.splice(i, 1); continue; } A.put(c, D.topping(o.k, 40 * z), X(o.x), Y(o.y), 1, o.t * 6); }
    for (i = 0; i < g.gulls.length; i++) { o = g.gulls[i]; c.globalAlpha = o.state === 'sit' ? FairPlay.fade(Math.abs(o.x - cam.x), 270, 90) : 1; if (c.globalAlpha <= 0) continue; c.save(); c.translate(X(o.x), Y(o.y)); if ((o.vx || -1) > 0) c.scale(-1, 1); A.put(c, D.gull(z, Math.floor(time * (o.state === 'sit' ? 4 : 9) + o.phase) % 2, o.got), 0, 0, 1); c.restore(); } c.globalAlpha = 1;
    wind(c, dt); fx.draw(c, dt); c.restore(); if (mode === 'play' || mode === 'film') { heat(c); pointer(c); if (mode === 'play') help(c); }
  }
  function table(c, p, m) {
    var x = X(p.x), y = Y(p.y), w = p.w * z; if (p.kind !== 'lift' && (x < -220 * z || x > st.w + 220 * z)) return;
    if (p.kind === 'lift') { c.strokeStyle = D.INK; c.lineWidth = 3 * z; c.beginPath(); c.moveTo(X(p.x0 - 2600), Y(p.y0 - 520)); c.lineTo(X(p.x0 - 420), Y(p.y0 - 262)); c.quadraticCurveTo(x, Y(p.y0 - 225), X(p.x0 + 420), Y(p.y0 - 262)); c.lineTo(X(p.x0 + 2600), Y(p.y0 - 520)); c.moveTo(x - w * 0.34, y); c.lineTo(x - w * 0.34, Y(p.y0 - 236)); c.moveTo(x + w * 0.34, y); c.lineTo(x + w * 0.34, Y(p.y0 - 236)); c.globalAlpha = 0.45; c.stroke(); c.globalAlpha = 1; }
    if (p.kind !== 'home') A.put(c, D.guest(p.who, z, m === 'wait' ? '' : m), x + w * 0.5 - 8 * z, y - (22 + (m === 'happy' ? Math.abs(Math.sin(time * 9)) * 9 : Math.sin(time * 3 + p.i) * 1.5)) * z, 1);
    if (p.kind === 'boat') { var b = D.stand('boat', z); A.put(c, b, x, y + 24 * z, Math.max(0.8, p.w / 128), (p.vx || 0) * 0.002); } else if (p.kind === 'lift') A.put(c, D.stand('lift', z), x, y + 28 * z, Math.max(0.7, p.w / 104)); else if (p.kind === 'balcony') { A.put(c, D.stand('br', z), x + w * 0.24, y + 36 * z, 1); }
    c.drawImage(D.table(p.w, z), x - w / 2 - 12 * z, y - 6 * z, w + 24 * z, 44 * z);
  }
  function ship(c, dt) {
    var s = g.ship, x = X(s.x), y = Y(s.y), i, o, on = (g.state === 'fly' || g.state === 'show') && (g.left || g.right), out = g.state === 'eat'; if (s.safe > 0 && s.safe < 1.2 && Math.floor(time * 10) % 2 && g.state === 'fly') return; spin += dt * (on ? 34 : 12);
    c.save(); c.translate(x, y); c.rotate(s.a);
    for (i = -1; i < 2; i += 2) { var hot = on && (g.left && g.right || (i > 0 ? g.left : g.right)), w = 27 * z * (0.45 + 0.55 * Math.abs(Math.sin(spin + i))); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(i * 39 * z, -13 * z, 29 * z, 4.6 * z, 0, 0, 7); c.fill(); c.fillStyle = D.INK; c.fillRect(i * 39 * z - w, -14.6 * z, w * 2, 3.4 * z); if (hot && !calm()) { c.fillStyle = 'rgba(255,255,255,.3)'; for (o = 0; o < 3; o++) { var l = (time * 5 + o * 0.33) % 1; c.fillRect((i * 39 - 12 + o * 11) * z, (-2 + l * 30) * z, 2.4 * z, (12 - l * 9) * z); } } }
    A.put(c, D.drone(z, mood), 0, 0, 1);
    if (!out || g.wait > 1.1) { var grow = g.state === 'new' ? Math.min(1, 1.3 - g.wait * 1.6) : 1; if (grow > 0) { c.save(); c.translate(0, -23 * z - (1 - grow) * 60 * z); A.put(c, D.pizza(z), 0, 0, Math.max(0.2, grow)); g.tops.slice().sort(function (a, b) { return a.z - b.z; }).forEach(function (o) { A.put(c, D.topping(o.kind, 31 * z), o.u * 29 * z, (o.z * 6 - 5) * z, Math.abs(o.u) > 0.85 ? 1.1 : 1, o.u * 0.8 + o.v * 0.4); }); c.restore(); if (g.heat > 0.35 && g.state !== 'new' && !calm()) { c.strokeStyle = 'rgba(255,255,255,' + (g.heat - 0.3) * 0.8 + ')'; c.lineWidth = 2.6 * z; for (i = -1; i < 2; i++) { var q = (time * 0.9 + i * 0.3 + 1) % 1; c.beginPath(); c.moveTo(i * 13 * z, (-34 - q * 12) * z); c.quadraticCurveTo((i * 13 + 6) * z, (-40 - q * 12) * z, i * 13 * z, (-46 - q * 12) * z); c.stroke(); } } } }
    c.restore();
  }
  // A line straight down to whatever is there, in the colour of the landing it would be.
  function guide(c) {
    var s = g.ship, p = R.goal(g), foot = s.y + R.LEGS, y = 0, on = false, v = s.vy; g.blocks.forEach(function (o) { if (s.x > o.x && s.x < o.x + o.w && -o.h > foot - 6) y = Math.min(y, -o.h); }); if (Math.abs(s.x - p.x) < p.w / 2 + 10 && p.y > foot - 6) { y = Math.min(y, p.y); on = y === p.y; v -= p.vy || 0; }
    if (y - foot > 330 || y - foot < 4) return; var col = v > R.HARD * 0.86 ? '#ff4f4a' : v > R.SOFT ? '#ffd23f' : '#7dffa8'; c.globalAlpha = on ? 0.95 : 0.4; c.fillStyle = on ? col : '#fff'; for (var i = foot + 6; i < y - 4; i += 13) c.fillRect(X(s.x) - 1.6 * z, Y(i), 3.2 * z, 6 * z); c.strokeStyle = on ? col : '#fff'; c.lineWidth = 3 * z; c.beginPath(); c.ellipse(X(s.x), Y(y) - 1, (on ? 26 : 16) * z, 5 * z, 0, 0, 7); c.stroke(); c.globalAlpha = 1;
  }
  function wind(c, dt) {
    var o = g.gust, i; if (o && mode !== 'title') { if (o.t < 0) { var x = o.dir > 0 ? 34 : st.w - 34, a = 0.6 + 0.4 * Math.sin(time * 14); c.globalAlpha = a; for (i = 0; i < 3; i++) { c.save(); c.translate(x + o.dir * i * 17, st.h * 0.42); c.scale(o.dir, 1); A.put(c, D.arrow(44), 0, 0, 1); c.restore(); } c.globalAlpha = 1; } else if (streaks.length < 16 && Math.random() < dt * 26) streaks.push({ x: o.dir > 0 ? -60 : st.w + 60, y: Math.random() * st.h * 0.8 + 60, t: 0, v: o.dir * (st.w * 0.9 + 300) * (0.8 + Math.random() * 0.4), l: 40 + Math.random() * 70 }); }
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2.6; for (i = streaks.length - 1; i >= 0; i--) { o = streaks[i]; o.t += dt; o.x += o.v * dt; if (o.t > 1.6) { streaks.splice(i, 1); continue; } var d = o.v > 0 ? -1 : 1; c.beginPath(); c.moveTo(o.x, o.y); c.lineTo(o.x + d * o.l, o.y); c.stroke(); }
  }
  function heat(c) {
    var w = Math.min(190, st.w * 0.46), x = st.w / 2 - w / 2 + 10, y = 66, h = g.heat; A.R(c, x - 3, y - 3, w + 6, 16, 8, 'rgba(40,16,40,.6)'); if (h > 0.02) A.R(c, x, y, Math.max(10, w * h), 10, 5, h > 0.6 ? '#ff7a3a' : h > 0.3 ? '#ffc23f' : Math.floor(time * 6) % 2 ? '#8fd6f5' : '#fff'); A.put(c, D.flame(34), x - 8, y + 2, h > 0.6 ? 1 + Math.sin(time * 12) * 0.06 : 0.85);
    for (var i = 0; i < R.TOPS; i++) { c.globalAlpha = i < g.tops.length ? 1 : 0.28; A.put(c, D.topping(g.tops[i] ? g.tops[i].kind : i % 4, 38), st.w / 2 + (i - 3.5) * 21, y + 27, 1); } c.globalAlpha = 1;
  }
  // Who is waiting, when they are outside the picture.
  function pointer(c) { var p = R.goal(g), x = X(p.x), y = Y(p.y - 30), m = 40, l = x < m, r = x > st.w - m; if (!l && !r && y > 100 && y < st.h - 20) return; var px = Math.max(m, Math.min(st.w - m, x)), py = Math.max(150, Math.min(st.h - 60, y)), a = Math.atan2(y - py, x - px); A.put(c, D.arrow(46), px + Math.cos(a) * 31, py + Math.sin(a) * 31, 1 + Math.sin(time * 6) * 0.1, a); A.put(c, D.face(p.who, 44), px, py, 1); c.font = '900 13px ' + A.FONT; c.textAlign = 'center'; c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = 'rgba(40,16,40,.8)'; var t = Math.round(Math.abs(p.x - g.ship.x) / 10) + ' m'; c.strokeText(t, px, py + 36); c.fillStyle = '#fff'; c.fillText(t, px, py + 36); }
  function help(c) {
    if (!hint || !kit.once('fly')) return; var a = g.state === 'fly' ? Math.max(0, 1 - (g.t - (help.t || g.t)) * 0.25) : 1; if (g.state !== 'fly') help.t = g.t; if (a <= 0) return; var y = st.h * 0.84;
    if (EndlessKit.mouse) { EndlessKit.keys(c, st.w / 2, y, ['←', '↑', '→'], a); return; }
    var third = Math.min(st.w / 3, 260); c.globalAlpha = a; [-1, 0, 1].forEach(function (d) { var x = st.w / 2 + d * third, b = 1 + 0.06 * Math.sin(time * 5 + d); A.R(c, x - 42 * b, y - 42 * b, 84 * b, 84 * b, 26, 'rgba(40,16,40,.55)'); A.put(c, D.arrow(80), x, y, b, d ? (d < 0 ? 3.9 : -0.78) : -1.57); }); c.globalAlpha = 1;
  }

  // ---------- moving pictures before the first round ----------
  function film(then) {
    ShowMe.first({ key: 'pizzalanded.intro', secs: 11, skipAt: { right: 12, top: 62 }, then: then, script: function* (h) {
      g = R.newGame(4); mode = 'film'; clear(); g.next = 99; var p = R.goal(g), s = g.ship, tb = Math.min(st.w / 3, 260), low = st.h * 0.86; p.w = 130; p.x = p.x0 = 330; p.y = p.y0 = -250; p.kind = 'roof'; p.who = 1; g.blocks = g.blocks.slice(0, 2); g.blocks.push({ x: 250, w: 170, h: 250, c: 5, roof: 1, id: 7 }, { x: 420, w: 140, h: 390, c: 1, roof: 0, id: 8 }); g.gulls = []; g.gifts = []; g.balloons = []; cam.x = aimX();
      var at = 1, over = 0; yield h.go({ x: st.w / 2 + tb, y: low }, 0.5);
      // the computer player flies and the hand shows what it presses
      yield function (dt) { over += dt; R.bot(g, 1, function () { return 0.5; }); if (over < 0.5) { g.left = g.right = true; } var want = g.left && g.right ? 0 : g.right ? 1 : g.left ? -1 : at; if (g.left || g.right) at = want; h.press(g.left || g.right); h.at({ x: st.w / 2 + at * tb, y: low }); return g.done > 0 || over > 11; };
      g.left = g.right = false; h.press(false); h.hide(); h.ring($('mult'), 1.1); yield 1.3;
    } });
  }

  st.fit(); kit.home(); K.loop(frame, st).start();
  window.__game = { game: function () { return g; }, kit: kit, stage: st, mode: function () { return mode; }, bot: function (sharp) { botOn = sharp === undefined ? 0.7 : sharp; }, at: function (n) { while (n-- > 0) R.deliver(g, R.goal(g), 0); var p = g.start; g.score = 0; g.ship.on = p; g.ship.x = p.x; g.ship.y = p.y - R.LEGS; g.events = []; cam.x = aimX(); cam.y = aimY(); } };
})();
