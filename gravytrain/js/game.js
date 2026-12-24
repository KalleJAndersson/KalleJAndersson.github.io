/* The Gravy Train: screens, taps and everything that moves. Rules in rules.js, pictures in things.js and draw.js. */
(function () {
  'use strict';
  var R = window.Rules, K = window.PlayKit, D = window.Draw, T = window.Things;
  var $ = function (id) { return document.getElementById(id); };
  var st = K.stage($('stage')), P = {}, g = null, round = null, held = false, dirty = true, land = 0, stops = 0;
  var scroll = 0, lean = 0, leanTo = 0, puffs = [], steam = [], words = [], flying = [], view = {}, press = {}, drag = null, ended = 0, idle = 0, warn = 0, warnDir = 0, wave = 0, bump = 0, dark = 0, moo = 0;

  K.sounds({
    tap: [['triangle', 330, 420, 0.06, 0.16]], cook: [['sawtooth', 900, 400, 0.16, 0.03], ['triangle', 260, 200, 0.08, 0.16]], done: [['sine', 1046, 1046, 0.1, 0.16], ['sine', 1318, 1318, 0.16, 0.14, 0.08]], plate: [['triangle', 700, 640, 0.06, 0.16], ['sine', 1500, 1400, 0.08, 0.06]],
    no: [['triangle', 190, 150, 0.1, 0.18]], serve: [['triangle', 659, 659, 0.08, 0.2], ['triangle', 880, 880, 0.16, 0.2, 0.08]], fed: [['sine', 1318, 1760, 0.2, 0.14, 0.12]], bin: [['triangle', 200, 90, 0.16, 0.18]], burnt: [['sawtooth', 260, 140, 0.3, 0.07]],
    crash: [['square', 1900, 600, 0.08, 0.07], ['square', 2600, 900, 0.1, 0.05, 0.05], ['triangle', 300, 90, 0.2, 0.16]], horn: [['triangle', 415, 415, 0.35, 0.12], ['triangle', 523, 523, 0.35, 0.12], ['triangle', 622, 622, 0.35, 0.1]], bell: [['sine', 1175, 1175, 0.3, 0.14], ['sine', 1175, 1175, 0.4, 0.14, 0.25]],
    moo: [['sawtooth', 150, 190, 0.3, 0.07], ['sawtooth', 190, 120, 0.6, 0.07, 0.28]], left: [['triangle', 330, 220, 0.3, 0.2]], gravy: [['triangle', 523, 523, 0.1, 0.18], ['triangle', 784, 784, 0.1, 0.18, 0.09], ['triangle', 1047, 1047, 0.3, 0.2, 0.18]], pour: [['sine', 300, 700, 0.5, 0.18], ['sine', 500, 1100, 0.5, 0.1, 0.15]],
    win: [['triangle', 523, 523, 0.12, 0.2], ['triangle', 659, 659, 0.12, 0.2, 0.12], ['triangle', 784, 784, 0.12, 0.2, 0.24], ['triangle', 1047, 1047, 0.5, 0.22, 0.36]], lose: [['triangle', 330, 311, 0.25, 0.18], ['triangle', 262, 196, 0.6, 0.18, 0.24]]
  });

  function pictures(w, h, draw) { var cv = document.createElement('canvas'); cv.width = w * 2; cv.height = h * 2; cv.style.width = w + 'px'; var c = cv.getContext('2d'); c.scale(2, 2); draw(c); return cv; }
  var TWISTS = {
    3: function () { return { pic: pictures(80, 76, function (c) { D.put(c, D.sign('station', 0, 72), 40, 38); }), text: 'Red signs are stations. A crowd gets on, so cook ahead.' }; },
    4: function () { return { pic: pictures(110, 90, function (c) { D.put(c, D.boat(5, 88), 55, 45); }), text: 'Five quick servings fill the gravy boat. Pour it and everyone cheers up.' }; },
    5: function () { return { pic: pictures(250, 80, function (c) { D.put(c, D.sign('curve', 1, 62), 34, 40); D.put(c, D.plate({ main: 'sausage', sides: ['mash'] }, 80), 128, 40); c.fillStyle = '#e8483f'; c.font = '900 40px system-ui'; c.fillText('›', 176, 52); c.globalAlpha = 0.45; D.put(c, D.plate({ main: 'sausage', sides: ['mash'] }, 80), 220, 46, 1, 0.5); }), text: 'In a curve every plate slides one step, and the last one falls off. Drag plates to move them.' }; },
    11: function () { return { pic: pictures(80, 76, function (c) { D.put(c, D.sign('tunnel', 0, 72), 40, 38); }), text: 'It gets dark in the tunnel. Remember who wanted what!' }; },
    13: function () { return { pic: pictures(170, 90, function (c) { D.put(c, D.urn(84), 44, 45); D.put(c, D.cup(74), 124, 48); }), text: 'Some want tea too. The urn fills a cup by itself, just tap it.' }; },
    16: function () { return { pic: pictures(130, 100, function (c) { D.put(c, D.cow(84), 65, 50); }), text: 'A cow on the line! Nobody gets impatient while there is a cow to look at.' }; }
  };
  var kit = window.LevelKit.create({
    levels: 30, extra: 6, gate: 63, word: 'Trip', zones: ['Meadow line', 'Autumn woods', 'Over the mountains', 'Along the coast', 'The night train'], dailyLabel: 'Train of the day', hud: '<span id="hearts"></span>',
    twist: function (n) { return TWISTS[n] && TWISTS[n](); },
    badges: [
      { id: 'first', icon: '🎫', name: 'Your first trip', test: function (r) { return r.won; } },
      { id: 'steady', icon: '🍽️', name: 'Four curves without a broken plate', test: function (r) { return r.won && r.curves >= 4 && !r.broken; } },
      { id: 'gravy', icon: '🥣', name: 'Poured the gravy twice on one trip', test: function (r) { return r.pours >= 2; } },
      { id: 'quick', icon: '⚡', name: 'Fifteen quick servings on one trip', test: function (r) { return r.quick >= 15; } },
      { id: 'perfect', icon: '💖', name: 'Ten trips with nobody hungry', test: function (r, k) { return k.perfect() >= 10; } },
      { id: 'night', icon: '🌙', name: 'Aboard the night train', test: function (r, k) { return k.starsOf(25) > 0; } },
      { id: 'all', icon: '🚂', name: 'The whole line', test: function (r, k) { return k.won() >= 30; } },
      { id: 'daily', icon: '📅', name: 'Five trains of the day', test: function (r, k) { return k.save.dailies >= 5; } }
    ],
    home: function () { g = null; dirty = true; puffs = []; steam = []; words = []; land = Math.min(4, Math.floor((Math.min(30, kit ? kit.next() : 1) - 1) / 6)); },
    start: function (r, wait) {
      round = r; held = wait;
      g = R.create({ n: r.n, extra: r.extra ? r.n - 30 : 0, daily: !!r.daily, seed: r.seed });
      land = r.daily ? r.seed % 5 : r.extra ? r.n % 5 : Math.floor((r.n - 1) / 6); stops = r.seed % 7;
      puffs = []; steam = []; words = []; flying = []; view = {}; press = {}; drag = null; ended = idle = warn = wave = bump = lean = leanTo = dark = moo = 0; dirty = true; hud();
      if (!wait) K.sfx('horn');
    }
  });
  function hud() { K.text($('hearts'), '❤️❤️❤️'.slice(0, 2 * g.hearts) + '🤍🤍🤍'.slice(0, 2 * (3 - g.hearts))); kit.info((round.daily ? '📅 ' + g.points + ' · ' : '') + '🍽️ ' + g.served + ' / ' + g.total); }

  // ---------- where everything goes ----------
  function place() {
    var w = st.w, h = st.h, W = Math.min(w, 600), x0 = (w - W) / 2, s = Math.max(0.66, Math.min(1.2, h / 844)), i; P.w = w; P.W = W; P.x0 = x0; P.s = s;
    P.trackY = 78; P.carY = 98; P.binH = 98 * s; P.stoveH = 100 * s; P.passH = 96 * s; P.binY = h - P.binH; P.stoveY = P.binY - P.stoveH; P.passY = P.stoveY - P.passH; P.carH = P.passY - P.carY;
    P.win = { x: x0 + 16, y: P.carY + 32 * s, w: W - 32, h: P.carH * 0.66 };
    var n = g ? g.seats.length : 4, sw = W / n; P.sw = sw; P.size = Math.min(sw * 0.98, P.carH * 0.42, 150); P.table = 30 * s;
    P.seats = []; for (i = 0; i < n; i++) P.seats.push({ x: x0 + (i + 0.5) * sw, y: P.passY - P.table - P.size * 0.5, w: sw, size: P.size });
    P.bub = Math.min(sw * 0.86, P.carH * 0.34, 130); P.bubY = P.carY + 24 * s + P.bub * 0.47;
    P.plate = Math.min(W / 4 * 0.94, P.passH * 1.08); P.slots = []; for (i = 0; i < 4; i++) P.slots.push({ x: x0 + (i + 0.5) * W / 4, y: P.passY + P.passH / 2 + 2 });
    var np = g ? g.pans.length : 4, extra = g && g.plan.tea ? 2 : 1, cell = W / (np + extra); P.pan = Math.min(cell * 0.94, P.stoveH * 1.02); P.pans = []; for (i = 0; i < np; i++) P.pans.push({ x: x0 + (i + 0.5) * cell, y: P.stoveY + P.stoveH / 2 });
    P.tool = Math.min(cell * 0.9, P.stoveH * 0.92); P.urn = extra > 1 ? { x: x0 + (np + 0.5) * cell, y: P.stoveY + P.stoveH / 2 } : null; P.boat = { x: x0 + (np + extra - 0.5) * cell, y: P.stoveY + P.stoveH / 2 }; P.cell = cell;
    var list = g ? g.plan.mains.map(function (k) { return { k: k, main: true }; }).concat(g.plan.sides.map(function (k) { return { k: k }; })) : [], bw = W / Math.max(1, list.length);
    P.bins = list.map(function (b, i) { b.x = x0 + i * bw; b.y = P.binY + 5; b.w = bw; b.h = P.binH - 7; b.cx = b.x + bw / 2; b.cy = b.y + b.h / 2; return b; });
    if ($('title').classList.contains('show')) { var a = $('title').querySelector('h1').getBoundingClientRect().bottom, b = $('playBtn').getBoundingClientRect().top; P.rail = b - 34; P.tk = Math.min(1.5, Math.max(0.6, Math.min((b - a - 40) / 235, w / 400))); }
  }
  st.onfit = function () { dirty = true; K.dropPics(); };

  // ---------- taps ----------
  function word(t, x, y, color, size) { words.push({ t: t, x: x, y: y, a: 0, color: color || '#fff', size: size || 26 }); }
  function fly(pic, x0, y0, x1, y1, then) { flying.push({ pic: pic, x0: x0, y0: y0, x1: x1, y1: y1, t: 0, then: then }); }
  function no(key) { press[key] = -0.3; K.sfx('no'); K.buzz(12); }
  function doBin(i) {
    var b = P.bins[i];
    if (b.main) { var to = R.cook(g, b.k); if (to < 0) { no('b' + i); return; } K.sfx('cook'); view['pan' + to] = 0.2; }
    else { var s = R.side(g, b.k); if (s < 0) { no('b' + i); return; } K.sfx('plate'); view['plate' + g.plates[s].id] = Object.assign(view['plate' + g.plates[s].id] || { x: P.slots[s].x, y: P.slots[s].y }, { hop: 0.2 }); }
    press['b' + i] = 0.16; K.buzz(8);
  }
  function doPan(i) {
    var q = g.pans[i]; if (!q) return;
    var r = R.lift(g, i); if (!r) { no('p' + i); return; }
    if (r.bin) { K.sfx('bin'); puff(P.pans[i].x, P.pans[i].y, 5, true); return; }
    var id = 'plate' + g.plates[r.slot].id; view[id] = Object.assign(view[id] || { x: P.slots[r.slot].x, y: P.slots[r.slot].y }, { hop: 0.2 });
    K.sfx('plate'); K.buzz(8); K.burst(puffs, P.pans[i].x, P.pans[i].y, 6, ['#ffe28a', '#fff'], 100, 4, 80);
  }
  function served(slot, seat, p) { var s = P.slots[slot], q = P.seats[seat]; delete view['plate' + p.id]; fly(D.plate(p, P.plate), s.x, s.y, q.x, P.passY - P.table * 0.7); K.sfx('serve'); K.buzz(14); }
  function doPlate(i, seat) {
    var p = g.plates[i]; if (!p) return;
    var to = R.serve(g, i, seat);
    if (to >= 0) served(i, to, p);
    else if (to === -2) { K.sfx('bin'); puff(P.slots[i].x, P.slots[i].y, 5); delete view['plate' + p.id]; }
    else { view['plate' + p.id].shake = 0.3; K.sfx('no'); }
  }
  function doTea(seat) { var to = R.tea(g, seat); if (to < 0) { no('urn'); return; } press.urn = 0.16; fly(D.cup(P.bub * 0.5), P.urn.x, P.urn.y, P.seats[to].x + P.sw * 0.25, P.passY - P.table * 0.7); K.sfx('serve', 1.2); K.buzz(10); }
  function doPour() { if (!R.pour(g)) { no('boat'); return; } K.sfx('pour'); K.buzz([20, 30, 60]); wave = 1; kit.toast('Gravy!'); }
  function doSeat(i) {
    var had = g.plates.slice(), r = R.give(g, i);
    if (!r) { if (g.seats[i]) K.sfx('no', 1.2, 0.5); return; }
    if (r === 'tea') { fly(D.cup(P.bub * 0.5), P.urn.x, P.urn.y, P.seats[i].x + P.sw * 0.25, P.passY - P.table * 0.7); K.sfx('serve', 1.2); } else { var k = +r.slice(5); served(k, i, had[k]); }
  }
  function slotAt(x) { return Math.max(0, Math.min(3, Math.floor((x - P.x0) / (P.W / 4)))); }
  function seatAt(x, y) { return y > P.carY && y < P.passY && x > P.x0 && x < P.x0 + P.W ? Math.floor((x - P.x0) / P.sw) : -1; }
  function hit(x, y, o, r) { return o && Math.abs(x - o.x) < r && Math.abs(y - o.y) < P.stoveH / 2; }
  var cv = $('stage');
  cv.addEventListener('pointerdown', function (e) {
    if (!g || held || g.over || kit.busy()) return;
    var x = e.clientX, y = e.clientY, i; idle = 0;
    if (x < P.x0 || x > P.x0 + P.W) return;
    if (y >= P.binY) { for (i = 0; i < P.bins.length; i++) if (x >= P.bins[i].x && x < P.bins[i].x + P.bins[i].w) doBin(i); }
    else if (y >= P.stoveY) { for (i = 0; i < P.pans.length; i++) if (hit(x, y, P.pans[i], P.cell / 2)) doPan(i); if (hit(x, y, P.urn, P.cell / 2)) doTea(-1); if (hit(x, y, P.boat, P.cell / 2)) doPour(); }
    else if (y >= P.passY) { i = slotAt(x); if (g.plates[i] && !drag) { drag = { i: i, id: g.plates[i].id, x: x, y: y, sx: x, sy: y, p: e.pointerId, far: false }; try { cv.setPointerCapture(e.pointerId); } catch (q) { /* fine */ } } }
    else { i = seatAt(x, y); if (i >= 0) doSeat(i); }
  });
  cv.addEventListener('pointermove', function (e) { if (!drag || e.pointerId !== drag.p) return; drag.x = e.clientX; drag.y = e.clientY; if (Math.hypot(drag.x - drag.sx, drag.y - drag.sy) > 14) drag.far = true; });
  function up(e) {
    if (!drag || e.pointerId !== drag.p) return;
    var d = drag; drag = null; if (!g || g.over || held) return;
    var at = -1; g.plates.forEach(function (p, i) { if (p && p.id === d.id) at = i; }); if (at < 0) return;     // it slid or fell meanwhile
    if (!d.far) { doPlate(at, -1); return; }
    view['plate' + d.id].x = d.x; view['plate' + d.id].y = d.y;
    var s = seatAt(d.x, d.y);
    if (s >= 0) { if (R.here(g.seats[s])) doPlate(at, s); } else if (d.y < P.stoveY + 20) { var to = slotAt(d.x); if (to !== at) { R.swap(g, at, to); K.sfx('tap'); } }
    else if (d.y > P.binY - 10) { var p = g.plates[at]; g.plates[at] = null; delete view['plate' + p.id]; K.sfx('bin'); puff(d.x, d.y, 5); }
  }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', function () { drag = null; });
  window.addEventListener('keydown', function (e) {      // on a computer: 1 to 6 are the crates
    if (!g || held || g.over || kit.busy() || e.repeat) return;
    var n = '123456'.indexOf(e.key); if (n >= 0 && P.bins[n]) doBin(n); if (e.key === ' ') { e.preventDefault(); doPour(); }
  });

  // ---------- what happened ----------
  function puff(x, y, n, black) { for (var i = 0; i < n && steam.length < 60; i++) steam.push({ x: x + (Math.random() - 0.5) * 24, y: y, t: 0, v: 26 + Math.random() * 30, s: 0.5 + Math.random() * 0.8, b: black }); }
  function events() {
    g.ev.forEach(function (e) {
      var q = e.seat >= 0 && P.seats[e.seat];
      if (e.e === 'done') { K.sfx('done'); puff(P.pans[e.pan].x, P.pans[e.pan].y - 10, 4); }
      if (e.e === 'burnt') { K.sfx('burnt'); puff(P.pans[e.pan].x, P.pans[e.pan].y - 10, 8, true); }
      if (e.e === 'tea') { press.urn = 0.12; }
      if (e.e === 'fed') { K.sfx('fed', 0.9 + e.left * 0.4); K.burst(puffs, q.x, q.y - P.size * 0.3, 12, ['#ff8a8a', '#fff', '#ffe28a'], 150, 5, 100); word(e.left >= 0.5 ? 'Yum!' : 'Thanks', q.x, q.y - P.size * 0.6, e.left >= 0.5 ? '#ffe28a' : '#fff', 24); hud(); }
      if (e.e === 'gravy') { K.sfx('gravy'); K.burst(puffs, P.boat.x, P.boat.y, 16, ['#ffcf6a', '#fff', '#b06a2c'], 170, 5, 80); }
      if (e.e === 'left') { K.sfx('left'); K.buzz([40, 40, 40]); hud(); }
      if (e.e === 'warn') { warn = 3; warnDir = e.dir; K.sfx('horn', 1.2, 0.7); }
      if (e.e === 'curve') { leanTo = e.dir; bump = 1.6; K.buzz(30); }
      if (e.e === 'crash') { var s = P.slots[e.slot]; delete view['plate' + e.plate.id]; flying.push({ pic: D.plate(e.plate, P.plate), x0: s.x, y0: s.y, x1: s.x + e.dir * P.W * 0.3, y1: s.y + 150, t: 0, spin: e.dir * 5, fall: true, then: function () { K.sfx('crash'); K.burst(puffs, Math.max(20, Math.min(st.w - 20, s.x + e.dir * P.W * 0.2)), s.y + 60, 18, ['#fff', '#dfe8f7', '#c4d2e8'], 240, 6, 500); } }); word('Oh no!', s.x, s.y - 50, '#ff9d8a', 28); }
      if (e.e === 'station') K.sfx('bell');
      if (e.e === 'cow') { K.sfx('moo'); moo = 1.6; }
      if (e.e === 'tunnel') K.sfx('horn', 0.8);
      if (e.e === 'won') { hud(); ended = 1.6; K.sfx('win'); leanTo = 0; }
      if (e.e === 'lost') { ended = 1.6; K.sfx('lose'); leanTo = 0; }
    });
    g.ev.length = 0;
  }
  function finish() {
    var h = g.hearts, lost = 3 - h, curves = g.line.filter(function (e) { return e.k === 'curve'; }).length;
    kit.finish({ won: g.won, stars: h, secs: g.clock, points: g.points, broken: g.broken, pours: g.pours, quick: g.quick, curves: curves, title: g.won ? h === 3 ? 'Everyone is full!' : 'We made it!' : 'Too many hungry!',
      quip: g.won ? (round.daily ? g.points + ' points. ' : '') + (h === 3 ? 'All ' + g.total + ' passengers fed.' : lost + (lost === 1 ? ' passenger' : ' passengers') + ' left hungry. Each one costs a star.') : g.served + ' of ' + g.total + ' fed. Look at the signs up top and cook ahead.' });
  }

  // ---------- drawing: the title ----------
  function drawTitle(c, dt, time) {
    if (dirty) { place(); dirty = false; }
    scroll += dt * 150; var w = st.w, h = st.h, y = P.rail, k = P.tk, L = D.LANDS[land], sh = Math.min(h * 0.62, y), i;
    c.fillStyle = L.sky[0]; c.fillRect(0, 0, w, h); D.outside(c, land, 0, y + 14 - sh - (h * 0.0), w, sh, scroll);
    if (y + 14 - sh > 0) { c.fillStyle = L.sky[0]; c.fillRect(0, 0, w, y + 15 - sh); }
    c.fillStyle = L.near; c.fillRect(0, y + 10, w, h - y); c.fillStyle = L.dark; c.fillRect(0, y + 40, w, h - y);
    c.fillStyle = '#8c6a4a'; c.fillRect(0, y + 10, w, 12); c.fillStyle = '#5a4030'; for (i = -((scroll * 1.4) % 30); i < w; i += 30) c.fillRect(i, y + 9, 15, 9); c.fillStyle = '#8f9ab4'; c.fillRect(0, y + 5, w, 5);
    var bob = Math.abs(Math.sin(time * 7)) * 1.8, x = w / 2 - 8 * k + Math.sin(time * 0.6) * 6;
    // steam from the chimney
    if (Math.random() < dt * 9) steam.push({ x: x + 153 * k, y: y - 104 * k, t: 0, v: 30, s: 1.1 + Math.random() * 0.9, wind: -120 });
    drawSteam(c, dt);
    D.put(c, coach(), x - 58 * k, y - 68 * k - bob, k); D.put(c, D.engine(150), x + 122 * k, y - 50 * k, k * 0.8);
    [-150, -118, -6, 26].forEach(function (d) { wheel(c, x + d * k, y - 13 * k, 13 * k, time * 9); });
    [72, 108, 144].forEach(function (d) { wheel(c, x + d * k, y - 14 * k, 15.6 * k, time * 9); });
    if (w > 700) for (i = 1; i < 4; i++) { D.put(c, coach(), x - (58 + 226 * i) * k, y - 68 * k - Math.abs(Math.sin(time * 7 + i)) * 1.8, k); [-150, -118, -6, 26].forEach(function (d) { wheel(c, x + (d - 226 * i) * k, y - 13 * k, 13 * k, time * 9); }); }
  }
  function wheel(c, x, y, r, a) { K.disc(c, x, y, r, '#33333f'); K.disc(c, x, y, r * 0.72, '#ffcf6a'); K.disc(c, x, y, r * 0.55, '#33333f'); c.strokeStyle = '#ffcf6a'; c.lineWidth = r * 0.18; c.beginPath(); for (var i = 0; i < 2; i++) { c.moveTo(x + Math.cos(a + i * 1.571) * r * 0.6, y + Math.sin(a + i * 1.571) * r * 0.6); c.lineTo(x - Math.cos(a + i * 1.571) * r * 0.6, y - Math.sin(a + i * 1.571) * r * 0.6); } c.stroke(); }
  function coach() {
    return K.pic('coach', 230, 130, function (c) {
      c.translate(115, 65); T.R(c, -110, -56, 220, 14, 7, '#4a1f18'); T.R(c, -104, -46, 208, 92, 8, '#a83a30'); T.R(c, -104, 22, 208, 24, 6, '#8f2f2a'); T.R(c, -104, 14, 208, 6, 0, '#ffcf6a'); T.R(c, -104, 44, 208, 9, 2, '#33333f'); T.R(c, 100, 36, 14, 6, 2, '#33333f');
      [[-68, 0, 0], [0, 6, 0], [68, 4, 0]].forEach(function (q) { T.R(c, q[0] - 30, -38, 60, 46, 9, '#ffcf6a'); c.save(); K.box(c, q[0] - 26, -34, 52, 38, 6); c.fillStyle = '#ffe9c0'; c.fill(); c.clip(); T.at(c, q[0], -8, 0.46, T.folk[q[1]], 0); T.R(c, q[0] - 26, 0, 52, 6, 0, '#fff'); T.at(c, q[0], -1, 0.16, function (d) { T.plate(d, 'sausage', ['mash']); }); c.restore(); });
      c.fillStyle = '#ffe28a'; c.font = '900 12px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('THE GRAVY TRAIN', 0, 38);
    });
  }
  function drawSteam(c, dt) { for (var i = steam.length - 1; i >= 0; i--) { var s = steam[i]; s.t += dt * 0.9; if (s.t > 1) { steam.splice(i, 1); continue; } s.y -= s.v * dt; s.x += (s.wind || 0) * dt; c.globalAlpha = (1 - s.t) * (s.b ? 0.9 : 0.8); if (s.b) K.disc(c, s.x, s.y, 9 * s.s * (0.6 + s.t), 'rgba(50,40,44,.5)'); else D.put(c, D.smoke(44), s.x, s.y, s.s * (0.5 + s.t)); c.globalAlpha = 1; } }

  // ---------- drawing: a trip ----------
  function drawOutside(c, dt, time) {
    var v = R.speed(g) * (held || g.over ? 0.6 : R.idle(g) && g.served ? 2.4 : 1), w = P.win, i, tun = R.now(g, 'tunnel');
    if (!kit.busy() || g.over) scroll += dt * 250 * v;
    c.save(); c.beginPath(); c.rect(w.x - 2, w.y - 2, w.w + 4, w.h + 4); c.clip();
    c.save(); if (Math.abs(lean) > 0.01) { c.translate(w.x + w.w / 2, w.y + w.h / 2); c.rotate(-lean * 0.05); c.scale(1.12, 1.12); c.translate(-w.x - w.w / 2, -w.y - w.h / 2); }
    D.outside(c, land, w.x, w.y, w.w, w.h, scroll);
    var n = 0; g.line.forEach(function (e) {
      if (e.k === 'station') { n++; var x = w.x + w.w / 2 + R.away(g, e) * 250; if (x > w.x - 330 && x < w.x + w.w + 330) D.put(c, D.platform(stops + n, w.h), x, w.y + w.h / 2); }
      if (e.k === 'cow') { var y = w.x + w.w / 2 + R.away(g, e) * 250; if (y > w.x - 100 && y < w.x + w.w + 100) D.put(c, D.cow(w.h * 0.42), y, w.y + w.h * 0.76 + Math.sin(time * 3) * 2); }
    });
    c.restore();
    dark += ((tun ? 1 : 0) - dark) * Math.min(1, dt * 7);
    if (dark > 0.02) { c.globalAlpha = dark; c.fillStyle = '#17131f'; c.fillRect(w.x - 2, w.y - 2, w.w + 4, w.h + 4); c.fillStyle = '#ffcf6a'; for (i = 0; i < 4; i++) { var lx = w.x + w.w - ((scroll * 2.2 + i * 180) % 720); c.fillRect(lx, w.y + w.h * 0.3, 46, 5); } c.globalAlpha = 1; }
    c.restore();
  }
  function mood(s, cow) { return s.gone > 0 ? s.angry ? 2 : 0 : cow || s.wait / s.max > 0.55 ? 0 : s.wait / s.max > 0.26 ? 1 : 2; }
  function drawSeats(c, dt, time) {
    var cow = R.now(g, 'cow'), size = P.size;
    c.save(); c.beginPath(); c.rect(0, P.carY, st.w, P.passY - P.carY); c.clip();
    g.seats.forEach(function (s, i) {
      if (!s) return; var q = P.seats[i], up = K.ease(s.sat, 0, 0.35), m = mood(s, cow), x = q.x + lean * 9, y = q.y + (1 - up) * size + Math.sin(time * 8 + i) * 0.7 * R.speed(g);
      if (s.gone > 0) { if (s.angry) { y += (0.8 - s.gone) * size * 1.4; x += Math.sin(time * 40) * 3; } else { y -= Math.abs(Math.sin(time * 9)) * 10; if (s.gone < 0.3) y += (0.3 - s.gone) * size * 3.4; } }
      else if (m === 2) x += Math.sin(time * 26) * 1.6;
      D.put(c, D.folk(s.who, m, size), x, y, 1, lean * 0.09);
    });
    c.restore();
    // the tables
    P.seats.forEach(function (q, i) {
      var w = q.w * 0.92, y = P.passY - P.table, s = g.seats[i]; c.fillStyle = '#e6d8d0'; K.box(c, q.x - w / 2, y, w, P.table + 2, 7); c.fill(); c.fillStyle = '#fff'; K.box(c, q.x - w / 2, y - 2, w, P.table * 0.55, 7); c.fill();
      c.fillStyle = '#e8483f'; for (var k = 0; k < 6; k++) c.fillRect(q.x - w / 2 + 6 + k * (w - 12) / 6, y + P.table * 0.62, (w - 12) / 12, P.table * 0.42);
      if (s && s.sat > 0 && !s.angry && !flying.length) { if (!s.plate) D.put(c, D.plate({ main: s.main, sides: s.sides }, q.w * 0.5), q.x - (s.tea ? q.w * 0.12 : 0), y - 3); if (s.hadTea) D.put(c, D.cup(q.w * 0.3), q.x + q.w * 0.28, y - 8); }
    });
  }
  function drawOrders(c, dt, time) {
    var hide = dark > 0.5;
    g.seats.forEach(function (s, i) {
      if (!s || s.gone > 0 || s.sat < 0.25) return;
      var q = P.seats[i], b = P.bub, pop = Math.min(1, (s.sat - 0.25) * 6), k = Math.max(0, s.wait / s.max), bw = Math.min(P.sw - 4, b * 1.06), th = s.tea && !s.hadTea ? b * 0.46 : 0, ph = s.plate ? b * 0.84 : 0, bh = ph + th + 13, y = P.carY + 14 * P.s, ready = !hide && (g.plates.some(function (p) { return R.matches(p, s); }) || (th && g.cups > 0));
      c.save(); c.translate(q.x, y); c.scale(pop, pop); if (k < 0.26) c.rotate(Math.sin(time * 20) * 0.02);
      c.fillStyle = hide ? '#4a4460' : ready ? '#d9f7c4' : '#fffaf2'; K.box(c, -bw / 2, 0, bw, bh, 13); c.fill(); c.beginPath(); c.moveTo(-8, bh - 1); c.lineTo(8, bh - 1); c.lineTo(0, bh + 9); c.fill();
      if (ready) { c.strokeStyle = '#4fae3f'; c.lineWidth = 3; K.box(c, -bw / 2, 0, bw, bh, 13); c.stroke(); }
      if (hide) D.put(c, D.word('?', b * 0.5, '#fff', '#2b2540'), 0, bh / 2 - 4);
      else { if (ph) D.put(c, D.plate({ main: s.main, sides: s.sides }, b * 0.98), 0, ph / 2 + 1); if (th) D.put(c, D.cup(th * 1.02), 0, ph + th / 2 - 1); }
      c.fillStyle = 'rgba(60,20,10,.2)'; K.box(c, -bw / 2 + 7, bh - 11, bw - 14, 6, 3); c.fill(); c.fillStyle = k > 0.5 ? '#4fae3f' : k > 0.26 ? '#ffb02e' : '#e8483f'; if (k > 0.03) { K.box(c, -bw / 2 + 7, bh - 11, (bw - 14) * k, 6, 3); c.fill(); }
      c.restore();
    });
  }
  function drawTrack(c, time) {      // what comes next: the signs roll towards the engine
    var x = P.x0 + 12, w = P.W - 24, y = P.trackY, ahead = 24, from = x + 50, px = (w - 56) / ahead;
    c.fillStyle = 'rgba(30,12,10,.62)'; K.box(c, x, y - 15, w, 30, 15); c.fill(); c.fillStyle = '#a88a70'; c.fillRect(from - 6, y + 5, w - 58, 3); c.fillStyle = '#6b4a34'; for (var s = from + (ahead * px) - ((g.t * px) % 13); s > from - 6; s -= 13) c.fillRect(s, y + 3, 5, 8);
    g.line.forEach(function (e) { var d = e.at - g.t; if (d > ahead || g.t > e.end) return; var near = d < 3 && d > 0; D.put(c, D.sign(e.k, e.dir, 27), from + Math.max(0, d) * px, y - 1, near ? 1.12 + Math.sin(time * 12) * 0.12 : 1); });
    var last = g.end - g.t; if (last > 0 && last < ahead) { c.fillStyle = '#fff'; c.fillRect(from + last * px, y - 13, 3, 24); c.fillStyle = '#69c84f'; c.fillRect(from + last * px + 3, y - 13, 13, 9); }
    D.put(c, D.engine(36), x + 24, y - 1 + Math.sin(time * 14) * 0.6 * R.speed(g));
  }
  function squeeze(key, dt) { var p = press[key]; if (!p) return [1, 0]; press[key] = Math.abs(p) <= dt ? 0 : p - Math.sign(p) * dt; return p > 0 ? [1 - p * 0.7, 0] : [1, Math.sin(p * 50) * 4]; }
  function drawKitchen(c, dt, time) {
    var i, q, p, s, z;
    // pans
    for (i = 0; i < g.pans.length; i++) {
      s = P.pans[i]; q = g.pans[i]; z = squeeze('p' + i, dt); if (view['pan' + i] > 0) view['pan' + i] -= dt;
      D.put(c, D.pan(P.pan * 0.86), s.x + z[1], s.y);
      if (!q) continue;
      var how = R.heat(q), m = R.MAINS[q.k], n = how === 'raw' ? 0 : how === 'done' ? 1 : 2, r = P.pan * 0.45, hop = n === 1 ? Math.abs(Math.sin(time * 7)) * 5 : 0, k = 1 + Math.max(0, view['pan' + i] || 0);
      D.put(c, D.main(q.k, n, P.pan * 0.58), s.x + z[1] + (n === 0 ? Math.sin(time * 30 + i) * 0.7 : 0), s.y + 1 - hop, k);
      var part = n === 0 ? q.t / m.cook : n === 1 ? 1 - (q.t - m.cook) / m.keep : 0; c.lineWidth = 5; c.strokeStyle = 'rgba(20,24,34,.6)'; c.beginPath(); c.arc(s.x, s.y + 2, r, 0, 7); c.stroke();
      if (part > 0) { c.strokeStyle = n === 0 ? '#ffcf4a' : part > 0.4 ? '#69d84f' : '#ff5a3c'; c.lineCap = 'round'; c.beginPath(); c.arc(s.x, s.y + 2, r, -1.571, -1.571 + 6.283 * part); c.stroke(); }
      if (n === 2 && Math.random() < dt * 5) puff(s.x, s.y - 12, 1, true); if (n === 0 && Math.random() < dt * 2) puff(s.x, s.y - 12, 1);
    }
    if (P.urn) { z = squeeze('urn', dt); D.put(c, D.urn(P.tool), P.urn.x + z[1], P.urn.y - 3, z[0]); for (i = 0; i < R.CUPS; i++) { K.disc(c, P.urn.x + (i - 1) * 13, P.urn.y + P.tool * 0.44, 5, '#20242f'); if (i < g.cups) K.disc(c, P.urn.x + (i - 1) * 13, P.urn.y + P.tool * 0.44, 4, '#ffcf4a'); } }
    z = squeeze('boat', dt); var full = g.gravy >= R.SWEETS; if (full) D.put(c, D.smoke(P.tool), P.boat.x, P.boat.y, 1.5 + Math.sin(time * 6) * 0.15); D.put(c, D.boat(g.gravy, P.tool), P.boat.x + z[1], P.boat.y - (full ? Math.abs(Math.sin(time * 6)) * 7 : 0), full ? 1.06 : 0.94);
    // crates
    P.bins.forEach(function (b, i) { z = squeeze('b' + i, dt); var f = Math.min(b.w * 0.82, b.h * 0.8); D.put(c, b.main ? D.main(b.k, 0, f) : D.side(b.k, f), b.cx + z[1], b.cy, z[0]); });
    // plates on the counter; the edge blinks before a curve
    if (warn > 0) { warn -= dt; var on = Math.sin(time * 14) > -0.2, ex = warnDir > 0 ? P.x0 + P.W : P.x0; if (on) { c.fillStyle = '#e8483f'; for (i = 0; i < 3; i++) { var ax = P.x0 + P.W * (0.3 + 0.2 * i), ay = P.passY + 9; c.beginPath(); c.moveTo(ax - warnDir * 7, ay - 6); c.lineTo(ax + warnDir * 8, ay); c.lineTo(ax - warnDir * 7, ay + 6); c.fill(); } c.globalAlpha = 0.5; c.fillRect(warnDir > 0 ? ex - 9 : ex, P.passY, 9, P.passH); c.globalAlpha = 1; } }
    var risky = warn > 0 ? (warnDir > 0 ? 3 : 0) : -1;
    for (i = 0; i < 4; i++) {
      p = g.plates[i]; if (!p) continue; s = P.slots[i]; var v = view['plate' + p.id] || (view['plate' + p.id] = { x: s.x, y: s.y, hop: 0.2 });
      if (v.hop > 0) v.hop -= dt; if (v.shake > 0) v.shake -= dt;
      if (drag && drag.id === p.id && drag.far) { v.x = drag.x; v.y = drag.y; continue; }
      v.x += (s.x - v.x) * Math.min(1, dt * 9); v.y += (s.y - v.y) * Math.min(1, dt * 14);
      var fit = g.seats.some(function (o) { return R.matches(p, o); });
      if (i === risky) { c.strokeStyle = 'rgba(232,72,63,' + (0.6 + Math.sin(time * 14) * 0.4) + ')'; c.lineWidth = 5; c.beginPath(); c.ellipse(v.x, v.y + 2, P.plate * 0.52, P.plate * 0.4, 0, 0, 7); c.stroke(); }
      else if (fit) { c.strokeStyle = '#4fae3f'; c.lineWidth = 5; c.beginPath(); c.ellipse(v.x, v.y + 2, P.plate * 0.51, P.plate * 0.39, 0, 0, 7); c.stroke(); }
      D.put(c, D.plate(p, P.plate), v.x + (v.shake > 0 ? Math.sin(v.shake * 50) * 5 : 0), v.y - (fit ? Math.abs(Math.sin(time * 6)) * 5 : 0), 1 + Math.max(0, v.hop) * 0.6);
    }
    if (drag && drag.far && view['plate' + drag.id]) g.plates.forEach(function (p) { if (p && p.id === drag.id) D.put(c, D.plate(p, P.plate), drag.x, drag.y - 10, 1.1); });
  }
  // The hand that shows a new player the next step.
  function help(c, dt, time) {
    if (round.n > 2 || round.daily || g.over) return; idle += dt; if (idle < (round.n === 1 && g.served < 2 ? 0.6 : 3.5)) return;
    var at = null, i, s, k, open = g.seats.filter(function (q) { return R.here(q) && q.plate; });
    for (i = 0; i < 4 && !at; i++) if (g.plates[i] && open.some(function (q) { return R.matches(g.plates[i], q); })) at = P.slots[i];
    for (i = 0; i < g.pans.length && !at; i++) if (g.pans[i] && R.heat(g.pans[i]) !== 'raw') at = P.pans[i];
    function bin(k) { for (var j = 0; j < P.bins.length; j++) if (P.bins[j].k === k) return { x: P.bins[j].cx, y: P.bins[j].cy - 8 }; return null; }
    var cooking = g.pans.filter(Boolean).length + g.plates.filter(function (p) { return p && p.main; }).length;
    if (!at && open.length > cooking) at = bin(open[cooking].main);
    for (i = 0; i < 4 && !at; i++) if (g.plates[i]) { s = open.filter(function (q) { return R.fits(g.plates[i], q); })[0]; k = s && s.sides.filter(function (x) { return g.plates[i].sides.indexOf(x) < 0; })[0]; if (k) at = bin(k); }
    if (!at && open.length && !g.plates.some(Boolean) && open[0].sides.length) at = bin(open[0].sides[0]);
    var t = (time * 0.9) % 1; if (at) K.hand(c, at.x + 6, at.y + 8, 84, t > 0.35 && t < 0.65 ? 1 : 0);
  }
  function frame(c, dt, time) {
    if (dirty) { place(); st.still(function (b) { D.kitchen(b, st.w, st.h, P); }); dirty = false; }
    if (!held && !kit.busy() && !g.over) { R.tick(g, dt); events(); if (!g) return; }
    if (bump > 0) { bump -= dt; if (bump <= 0) leanTo = 0; } lean += (leanTo - lean) * Math.min(1, dt * 6);
    var i;
    st.paint(); drawOutside(c, dt, time); D.put(c, D.car(P), st.w / 2, P.carY + P.carH / 2); drawSeats(c, dt, time);
    if (dark > 0.02) { c.fillStyle = 'rgba(16,8,34,' + 0.5 * dark + ')'; c.fillRect(0, P.carY, st.w, P.carH); }
    c.fillStyle = '#5a221c'; c.fillRect(0, 0, st.w, P.carY); drawOrders(c, dt, time); drawTrack(c, time); drawKitchen(c, dt, time); drawSteam(c, dt);
    for (i = flying.length - 1; i >= 0; i--) { var f = flying[i]; f.t += dt * (f.fall ? 1.9 : 4.2); if (f.t >= 1) { flying.splice(i, 1); if (f.then) f.then(); continue; } var e = f.fall ? f.t : K.ease(f.t, 0, 1); D.put(c, f.pic, f.x0 + (f.x1 - f.x0) * e, f.y0 + (f.y1 - f.y0) * (f.fall ? e * e : e) - (f.fall ? Math.sin(f.t * 3.14) * 20 : Math.sin(e * 3.14) * 30), f.fall ? 1 : 1 - e * 0.45, (f.spin || 0) * f.t); }
    if (wave > 0) {      // gravy over everything
      wave -= dt / 1.1; var x = P.x0 - 120 + (1 - wave) * (P.W + 240), y = P.passY - P.size * 0.9; D.put(c, D.boat(5, 110), x, y - 30, 1, 0.5); for (i = 0; i < 3; i++) if (wave > 0.05) K.burst(puffs, x + 40, y, 2, ['#8c4a1c', '#b06a2c', '#d99a5c'], 90, 7, 420);
    }
    if (moo > 0) { moo -= dt; D.put(c, D.word('Moo!', 40, '#fff'), P.win.x + P.win.w * 0.5, P.win.y + P.win.h * 0.5 - (1.6 - moo) * 20); }
    K.puffs(c, puffs, dt);
    for (i = words.length - 1; i >= 0; i--) { var w = words[i]; w.a += dt; if (w.a > 0.9) { words.splice(i, 1); continue; } c.globalAlpha = Math.min(1, (0.9 - w.a) * 3); D.put(c, D.word(w.t, w.size, w.color), Math.max(60, Math.min(st.w - 60, w.x)), w.y - w.a * 36, 0.7 + 0.3 * Math.min(1, w.a * 9)); c.globalAlpha = 1; }
    if (!held && !kit.busy()) help(c, dt, time);
    if (ended > 0) { ended -= dt; if (ended <= 0) { finish(); ended = -1; } }
  }
  var loop = K.loop(function (dt, time) { if (g) frame(st.ctx, dt, time); else drawTitle(st.ctx, dt, time); }, st);
  st.fit(); kit.home(); loop.start();
  window.__game = { state: function () { return g; }, places: function () { return P; }, kit: kit };
})();
