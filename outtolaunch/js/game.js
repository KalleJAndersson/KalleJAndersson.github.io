/* Out to Launch: screens, taps and everything that moves or floats. Rules in rules.js, pictures in things.js and draw.js. */
(function () {
  'use strict';
  var R = window.Rules, K = window.PlayKit, A = window.Art, D = window.Draw, T = window.Things, LEVELS = window.LEVELS;
  var $ = function (id) { return document.getElementById(id); };
  var st = K.stage($('stage')), P = {}, g = null, round = null, held = false, dirty = true, zone = 0;
  var secs = 0, seat = [], fly = [], puffs = [], words = [], air = {}, tap = {}, ended = 0, idle = 0, slowv = 0, lift = 0, shoo = null, taps = 0, frown = [];

  K.sounds({
    put: [['triangle', 300, 420, 0.06, 0.2], ['sine', 150, 90, 0.08, 0.2]], no: [['square', 200, 140, 0.14, 0.08]], raw: [['sawtooth', 2600, 1800, 0.35, 0.03], ['sine', 180, 120, 0.08, 0.2]], ready: [['sine', 1320, 1320, 0.09, 0.13], ['sine', 1760, 1760, 0.14, 0.11, 0.09]], burnt: [['sawtooth', 700, 200, 0.3, 0.05]],
    served: [['sine', 180, 900, 0.3, 0.16], ['square', 1400, 1400, 0.05, 0.04, 0.2], ['square', 1870, 1870, 0.2, 0.04, 0.26]], left: [['triangle', 330, 294, 0.16, 0.18], ['triangle', 247, 175, 0.35, 0.18, 0.17]], came: [['sine', 660, 880, 0.08, 0.08]],
    warn: [['square', 520, 390, 0.22, 0.05], ['square', 520, 390, 0.22, 0.05, 0.4], ['square', 520, 390, 0.22, 0.05, 0.8]], zero: [['sine', 220, 660, 0.7, 0.16], ['triangle', 330, 990, 0.7, 0.07]], down: [['sine', 500, 90, 0.4, 0.2], ['triangle', 120, 60, 0.2, 0.2, 0.32]], caught: [['triangle', 700, 1050, 0.1, 0.18]],
    ufo: [['sine', 500, 800, 0.25, 0.1], ['sine', 800, 500, 0.25, 0.1, 0.25], ['sine', 500, 800, 0.25, 0.1, 0.5]], shoo: [['square', 900, 200, 0.3, 0.07], ['sine', 300, 1500, 0.4, 0.12, 0.1]], stolen: [['sine', 400, 1600, 0.5, 0.15]], pour: [['sine', 260, 640, 0.8, 0.07]], shake: [['sine', 784, 1047, 0.14, 0.15]], shift: [['sine', 400, 900, 0.14, 0.12], ['sine', 900, 500, 0.2, 0.12, 0.14]],
    charged: [['triangle', 523, 1047, 0.25, 0.16]], warp: [['sawtooth', 700, 70, 0.7, 0.09], ['sine', 900, 110, 0.7, 0.18]], warpoff: [['sine', 110, 700, 0.4, 0.12]],
    win: [['triangle', 523, 523, 0.12, 0.2, 0.2], ['triangle', 659, 659, 0.12, 0.2, 0.32], ['triangle', 784, 784, 0.12, 0.2, 0.44], ['triangle', 1047, 1047, 0.5, 0.22, 0.56]], lose: [['triangle', 330, 311, 0.25, 0.18], ['triangle', 262, 196, 0.6, 0.18, 0.24]]
  });

  function pictures(w, h, draw) { var cv = document.createElement('canvas'); cv.width = w * 2; cv.height = h * 2; cv.style.width = w + 'px'; var c = cv.getContext('2d'); c.scale(2, 2); draw(c); return cv; }
  function burger(c, order, n, x, y, w, gap) { for (var i = 0; i < n; i++) { D.putLayer(c, order[i], x, y, w); y -= (T.layers[order[i]].h + (gap || 0)) * w / 100; } return y; }
  var TWISTS = {
    1: function () { return { pic: pictures(280, 118, function (c) { A.put(c, D.guest(0, 0, 78), 60, 58); burger(c, [0, 2, 3, 1], 4, 150, 100, 84, 12); A.put(c, D.guest(0, 3, 78), 236, 58); }), text: 'Welcome aboard! Build the burger in the bubble, from the bottom up.' }; },
    2: function () { return { pic: pictures(230, 80, function (c) { A.put(c, D.guest(1, 2, 60), 40, 42); burger(c, [0, 2], 2, 110, 62, 64); A.put(c, D.guest(5, 0, 60), 186, 42); }), text: 'Tap a guest to build their burger next. Every guest you keep is a heart kept.' }; },
    7: function () { return { pic: pictures(250, 110, function (c) { burger(c, [0, 2], 2, 125, 98, 84); D.putLayer(c, 3, 60, 54, 76, -0.4); D.putLayer(c, 4, 186, 44, 76, 0.3); }), text: 'When the gravity fails, open burgers come apart. Close them in time, or catch the pieces!' }; },
    13: function () { return { pic: pictures(200, 110, function (c) { A.put(c, D.saucer(130, true), 100, 36); K.hand(c, 112, 48, 60, 1); }), text: 'Burger thieves! Tap the saucer before it beams your burger up.' }; },
    19: function () { return { pic: pictures(200, 110, function (c) { A.put(c, D.cup(0, 0, 80), 40, 60); A.put(c, D.cup(0, 3, 80), 100, 60); A.put(c, D.cup(0, 6, 80), 160, 60); }), text: 'Thirsty guests! Tap a glass to fill it, and tap again to serve.' }; },
    25: function () { return { pic: pictures(220, 104, function (c) { A.put(c, D.guest(9, 0, 72), 50, 54); burger(c, [0, 2, 3, 1], 4, 112, 92, 46, 4); burger(c, [0, 2, 6, 7, 1], 5, 180, 92, 46, 4); }), text: 'This one changes shape, and its mind too. Look twice!' }; }
  };
  var kit = window.LevelKit.create({
    levels: 30, extra: 6, gate: 63, word: 'Shift', zones: ['Moon Base', 'Zero Gravity', 'Saucer Alley', 'The Milky Way', 'The Black Hole'], dailyLabel: 'Shift of the day', hud: '<span id="hearts"></span>',
    twist: function (n) { return TWISTS[n] && TWISTS[n](); },
    badges: [
      { id: 'first', icon: '🍔', name: 'Your first shift', test: function (r) { return r.won; } },
      { id: 'combo', icon: '⚡', name: 'Eight burgers in a row without a mistake', test: function (r) { return r.combo >= 8; } },
      { id: 'catch', icon: '🧑‍🚀', name: 'Five pieces caught in the air on one shift', test: function (r) { return r.caught >= 5; } },
      { id: 'ufo', icon: '🛸', name: 'Twenty saucers sent home', test: function (r, k) { k.extra.shooed = (k.extra.shooed || 0) + r.shooed; return k.extra.shooed >= 20; } },
      { id: 'clean', icon: '✨', name: 'Fifteen guests and not one wrong tap', test: function (r) { return r.won && r.slips === 0 && r.served >= 15; } },
      { id: 'hole', icon: '🌌', name: 'Out to the Black Hole', test: function (r, k) { return k.starsOf(25) > 0; } },
      { id: 'all', icon: '👨‍🍳', name: 'Every shift done', test: function (r, k) { return k.won() >= 30; } },
      { id: 'daily', icon: '📅', name: 'Five shifts of the day', test: function (r, k) { return k.save.dailies >= 5; } }
    ],
    home: function () { g = null; dirty = true; puffs = []; words = []; zone = !kit || !kit.total() ? 1 : Math.min(4, Math.floor((Math.min(30, kit.next()) - 1) / 6)); },
    start: function (r, wait) {
      round = r; held = wait; g = R.create({ n: r.n, extra: r.extra ? r.n - 30 : 0, daily: !!r.daily, seed: r.seed, pace: r.daily ? 0.92 : LEVELS[r.n - 1] }); zone = g.plan.zone;
      secs = 0; seat = g.seats.map(function () { return { x: 1, mood: 0, out: null, hop: 0 }; }); fly = []; puffs = []; words = []; air = {}; tap = {}; frown = []; ended = idle = slowv = lift = taps = 0; shoo = null; dirty = true; hud();
    }
  });
  function hud() { K.text($('hearts'), '❤️❤️❤️'.slice(0, 2 * g.hearts) + '🤍🤍🤍'.slice(0, 2 * (3 - g.hearts))); kit.info(round.daily ? '📅 ' + g.points : '🍔 ' + g.served + ' / ' + g.list.length); }

  // ---------- where everything goes ----------
  function place() {
    var w = st.w, h = st.h, top = 56, i;
    if ($('title').classList.contains('show')) { P.ta = $('title').querySelector('h1').getBoundingClientRect().bottom; P.tb = $('playBtn').getBoundingClientRect().top; P.tk = Math.min(w / 250, (P.tb - P.ta) / 270, 2.1); return; }
    P.wide = w >= 900; P.x0 = P.wide ? w - 560 : 0; P.kw = w - P.x0; var W = Math.min(P.kw - 12, 540), bx = P.x0 + (P.kw - W) / 2;
    var bins = ['raw', R.BUN].concat(R.FILLINGS.slice(0, g ? g.plan.kinds : 6)), cols = bins.length <= 4 ? bins.length : Math.ceil(bins.length / 2), rows = Math.ceil(bins.length / cols), low = P.wide ? 40 : Math.max(6, Math.min(26, (h - 620) * 0.12));
    var ch = P.wide ? Math.min(150, h * 0.185) : Math.max(58, Math.min(rows === 1 ? 104 : 92, h * 0.108)), sh = P.wide ? Math.min(150, h * 0.19) : Math.max(64, Math.min(100, h * 0.12)), y = P.wide ? Math.max(top + 24, h * 0.5 - (ch * 2 + sh + 30) / 2 + 20) + sh + 24 : h - low - rows * ch;
    P.bins = bins.map(function (k, i) { var r = Math.floor(i / cols), n = r === rows - 1 ? bins.length - r * cols : cols; return { k: k, x: bx + (W - n * W / cols) / 2 + (i % cols) * W / cols + 3, y: y + r * ch + 2, w: W / cols - 6, h: ch - 5 }; });
    var cups = g ? g.cups.length : 0, cw = Math.min(W / (4.6 + cups * 0.92), sh * 1.25), sy = P.wide ? y - sh - 24 : y - sh - 7, gw = W - cw * (1.05 + cups * 0.92) - 6;
    P.warp = { x: bx + cw * 0.5, y: sy + sh / 2, r: Math.min(cw, sh) * 0.44 }; P.grill = { x: bx + cw * 1.05, y: sy, w: gw, h: sh }; P.slots = [0, 1, 2].map(function (i) { return { x: P.grill.x + 8 + (gw - 16) * (i + 0.5) / 3, y: sy + sh / 2, w: (gw - 16) / 3, h: sh }; });
    P.cups = []; for (i = 0; i < cups; i++) P.cups.push({ x: P.grill.x + gw + 6 + cw * 0.92 * (i + 0.5), y: sy + sh / 2, w: cw * 0.92, h: sh });
    P.sw = P.wide ? P.x0 : w; P.sb = P.wide ? h : sy - 9; P.kitchen = P.wide ? 0 : P.sb; var n = g ? g.seats.length : 4, area = Math.min(P.sw - (P.wide ? 40 : 8), n * (P.wide ? 220 : 170)); P.seatW = area / n; P.sx = []; for (i = 0; i < n; i++) P.sx.push((P.sw - area) / 2 + P.seatW * (i + 0.5));
    P.plate = P.wide ? h * 0.24 : Math.max(62, Math.min(122, (P.sb - top) * 0.25)); P.desk = P.sb - P.plate; P.gs = Math.min(P.seatW * 0.98, (P.desk - top) * 0.52, 190); P.bw = Math.min(P.seatW * 0.7, 120, (P.plate - 14) * 1.15 + 20);
    var gh = P.gs * 1.24; P.bubB = P.desk - gh - 12; P.bubH = Math.min(P.bubB - top - 4, P.seatW * 1.5, 200); P.hover = P.desk - gh * 0.4;
  }
  st.onfit = function () { dirty = true; K.dropPics(); };

  // ---------- taps ----------
  function word(t, x, y, color, size) { words.push({ t: t, x: x, y: y, a: 0, color: color || '#fff', size: size || 26 }); }
  function say(t, color) { word(t, P.sw / 2, P.sb - P.plate * 0.35, color, Math.min(34, P.sw / 12)); words[words.length - 1].long = 1; }
  function inBox(b, x, y) { return x >= b.x - 3 && x <= b.x + b.w + 3 && y >= b.y - 3 && y <= b.y + b.h + 3; }
  function spot(f) { var a = air[f.id] || (air[f.id] = { t: 0 }), m = K.ease(a.t, 0, 1.1), tx = P.sw * (0.12 + 0.76 * A.rnd(f.id * 3 + 1)), ty = P.desk * (0.32 + 0.42 * A.rnd(f.id * 5 + 2)), x = P.sx[f.seat], y = P.sb - P.plate * 0.45; return { x: x + (tx - x) * m + Math.sin(a.t * 1.7 + f.id) * 10, y: y + (ty - y) * m + Math.cos(a.t * 1.3 + f.id) * 8, r: a.t * (f.id % 2 ? 0.7 : -0.7) }; }
  $('stage').addEventListener('pointerdown', function (e) {
    if (!g || held || g.over || kit.busy()) return; var x = e.clientX, y = e.clientY, i, best = null, d = Math.max(44, P.seatW * 0.42);
    if (g.ufo && Math.hypot(x - P.sx[g.ufo.seat], (y - P.ufoY) * 0.8) < Math.max(56, P.seatW * 0.55)) { shoo = { x: P.sx[g.ufo.seat], y: P.ufoY, t: 0 }; return run(R.shoo(g)); }
    g.floats.forEach(function (f) { var s = spot(f), q = Math.hypot(s.x - x, s.y - y); if (q < d) { d = q; best = f; } }); if (best) { best.at = spot(best); fly.push({ k: best.k, x: best.at.x, y: best.at.y, seat: best.seat, t: 0, back: true }); return run(R.grab(g, best.id)); }
    for (i = 0; i < P.bins.length; i++) if (inBox(P.bins[i], x, y)) { tap['b' + i] = 1; taps++; idle = 0; kit.extra.taps = Math.min(99, (kit.extra.taps || 0) + 1); return run(P.bins[i].k === 'raw' ? R.raw(g) : R.add(g, P.bins[i].k), P.bins[i]); }
    for (i = 0; i < 3; i++) { var s = P.slots[i]; if (Math.abs(x - s.x) < s.w / 2 && Math.abs(y - s.y) < s.h / 2 + 3) { idle = 0; return run(R.flip(g, i), s); } }
    for (i = 0; i < P.cups.length; i++) if (Math.abs(x - P.cups[i].x) < P.cups[i].w / 2 && Math.abs(y - P.cups[i].y) < P.cups[i].h / 2 + 3) { tap['c' + i] = 1; return run(R.cup(g, i), P.cups[i]); }
    if (Math.hypot(x - P.warp.x, y - P.warp.y) < P.warp.r + 10) { var w = R.warp(g); if (!w.length) K.sfx('no'); return run(w); }
    if (y < P.sb && x < P.sw) for (i = 0; i < g.seats.length; i++) if (g.seats[i] && Math.abs(x - P.sx[i]) < P.seatW / 2) { K.sfx('came'); return run(R.select(g, i)); }
  });
  // What happened, from a tap or from the clock. from: where a tapped thing starts its way.
  function run(ev, from) {
    ev.forEach(function (o) {
      var x = o.seat >= 0 ? P.sx[o.seat] : 0, y = P.sb - P.plate * 0.5, fx = from ? from.x + (from.w && P.bins.indexOf(from) >= 0 ? from.w / 2 : 0) : x, fy = from ? from.y + (P.bins.indexOf(from) >= 0 ? from.h / 2 : 0) : y, s;
      if (o.e === 'put') { if (!fly.some(function (f) { return f.back && f.t === 0; })) fly.push({ k: o.k, x: fx, y: fy, seat: o.seat, t: 0 }); seat[o.seat].hop = 1; K.sfx('put', 1 + 0.06 * (g.seats[o.seat] ? g.seats[o.seat].at : 6)); K.buzz(7); }
      if (o.e === 'no' || o.e === 'idle') { K.sfx('no'); K.buzz(25); if (o.e === 'no') { frown[o.seat] = 0.7; fly.push({ k: o.k, x: fx, y: fy, seat: o.seat, t: 0, wrong: true }); } }
      if (o.e === 'raw') { K.sfx('raw'); K.buzz(7); } if (o.e === 'fullgrill' || o.e === 'nobody' || o.e === 'pink') { K.sfx('no'); K.buzz(12); if (o.slot >= 0) tap['s' + o.slot] = 1; if (o.e === 'fullgrill') [0, 1, 2].forEach(function (i) { tap['s' + i] = 1; }); }
      if (o.e === 'ready') { s = P.slots[o.slot]; K.sfx('ready'); K.burst(puffs, s.x, s.y, 6, ['#fff', '#ffe27a'], 80, 4, -60); } if (o.e === 'burnt') { s = P.slots[o.slot]; K.sfx('burnt'); word('Burnt!', s.x, s.y - 20, '#ff8a5a', 20); }
      if (o.e === 'binned') { K.sfx('raw', 0.6); K.burst(puffs, fx, fy, 10, ['#3a3448', '#5a5068'], 130, 6, 200); } if (o.e === 'pour') K.sfx('pour'); if (o.e === 'full') { K.sfx('ready', 0.8); }
      if (o.e === 'shake') { fly.push({ cup: o.cup, x: fx, y: fy, seat: o.seat, t: 0 }); K.sfx('shake'); }
      if (o.e === 'served') { seat[o.seat].out = { q: o.guest, t: 0, happy: true }; K.sfx('served'); K.buzz(18); setTimeout(function () { if (g) { word('+' + o.tip, x, P.bubB - 10, '#ffe27a', 26); K.burst(puffs, x, P.hover, 16, ['#ffe27a', '#fff', '#ff6ab4', '#5af0ff'], 210, 5, 160); } }, 220); if (o.quick && !g.warp) word('Quick!', x, P.bubB + 22, '#5af0ff', 20); hud(); }
      if (o.e === 'left') { seat[o.seat].out = { q: o.guest, t: 0 }; K.sfx('left'); K.buzz([40, 40, 40]); word('♥', x, P.hover - 20, '#ff4a5e', 44); hud(); }
      if (o.e === 'came') { seat[o.seat] = { x: 1, mood: 0, out: seat[o.seat].out, hop: 0 }; K.sfx('came'); } if (o.e === 'charged') { K.sfx('charged'); if (!kit.extra.warped) say('Tap the clock!', '#5af0ff'); }
      if (o.e === 'warn') { say('Gravity failing!', '#ff8a8a'); K.sfx('warn'); } if (o.e === 'zero') { say('Catch the pieces!', '#a4f0ff'); K.sfx('zero'); } if (o.e === 'down') { K.sfx('down'); air = {}; }
      if (o.e === 'caught') { K.sfx('caught'); } if (o.e === 'ufo') K.sfx('ufo'); if (o.e === 'shoo') { K.sfx('shoo'); K.buzz(20); word('Shoo!', shoo.x, shoo.y - 30, '#ffe27a', 26); }
      if (o.e === 'stolen') { K.sfx('stolen'); word('Hey!', x, P.hover, '#ff8a5a', 28); shoo = { x: x, y: P.ufoY, t: 0, loot: true }; } if (o.e === 'shift') { seat[o.seat].shift = 0.6; K.sfx('shift'); word('No, wait…', x, P.bubB + 10, '#ffd0ff', 20); K.burst(puffs, x, P.hover, 14, ['#ffe06a', '#ff6ad0', '#7a4aff'], 160, 5, 0); }
      if (o.e === 'warp') { kit.extra.warped = 1; kit.put(); K.sfx('warp'); K.buzz([10, 20, 30]); word('Time warp!', P.sw / 2, P.desk * 0.5, '#5af0ff', 40); } if (o.e === 'warpoff') K.sfx('warpoff');
      if (o.e === 'won') { ended = 1.6; K.sfx('win'); K.burst(puffs, P.sw / 2, P.desk * 0.6, 60, ['#ffe27a', '#fff', '#ff6ab4', '#5af0ff', '#ff9a3a'], 360, 7, 200); } if (o.e === 'lost') { ended = 1.6; K.sfx('lose'); }
    });
  }
  function finish() {
    var won = g.won, h = g.hearts, types = g.list.slice(0, 3).map(function (q) { return q.type; }), z = zone;
    kit.finish({ won: won, stars: h, hearts: h, secs: secs, points: g.points, combo: g.best, caught: g.caught, shooed: g.shooed, slips: g.slips, served: g.served, title: won ? h === 3 ? 'Out of this world!' : 'Shift done!' : 'Houston, we have a problem',
      pic: pictures(300, 136, function (c) { D.space(c, 0, 300, 0, 136, z); if (won) { A.put(c, D.flame(50, 0), 150, 118, 1); A.put(c, D.rocket(66), 150, 62, 1, 0.08); types.slice(0, 2).forEach(function (t, i) { A.put(c, D.guest(t, 3, 66), i ? 254 : 46, 92); }); } else types.forEach(function (t, i) { A.put(c, D.guest(t, 2, 70), 56 + i * 94, 90); }); }),
      quip: won ? round.daily ? g.served + ' guests, ' + g.points + ' points.' : h === 3 ? 'Every guest left full and happy.' : 'One star for every heart you keep.' : g.served + ' of ' + g.list.length + ' guests fed. Keep patties on the grill, and serve the reddest bubble first.' });
  }

  // ---------- drawing ----------
  function R2(c, x, y, w, h, r, fill) { K.box(c, x, y, w, h, Math.min(r, w / 2, h / 2)); c.fillStyle = fill; c.fill(); }
  function drawTitle(c, dt, time) {
    var w = st.w, k, x = w / 2, i;
    if (dirty) { place(); st.still(function (b) { D.space(b, 0, st.w, 0, st.h, zone); b.fillStyle = A.lin(b, P.tb - 26, P.tb + 60, '#3a7a94', '#1c3a58'); b.fillRect(0, P.tb - 26, st.w, st.h); b.fillStyle = '#eefaff'; b.fillRect(0, P.tb - 26, st.w, 7); D.neon(b, 'M0 ' + (P.tb - 6) + ' H' + st.w, 'rgba(255,90,170,1)', 4); b.fillStyle = A.lin(b, P.tb + 40, st.h, 'rgba(10,14,40,0)', 'rgba(10,14,40,.85)'); b.fillRect(0, P.tb + 40, st.w, st.h); }); dirty = false; }
    k = P.tk; st.paint(); var bar = P.tb - 26, up = Math.sin(time * 1.3) * 8 * k, ry = P.ta + (bar - P.ta) * 0.4, gs = Math.min(92 * k, w / 4.3), n = Math.min(9, Math.max(4, Math.floor(w / (gs * 1.12)))), list = [5, 1, 2, 3, 0, 7, 4, 8, 6];
    for (i = 0; i < 3; i++) { A.put(c, D.flame(64 * k, (Math.floor(time * 14) + i) % 2), x + (i - 1) * 25 * k, ry + 78 * k + up + (i === 1 ? 10 : 4) * k, 1 + Math.sin(time * 30 + i) * 0.1); }
    if (Math.random() < 0.35) K.burst(puffs, x + (Math.random() - 0.5) * 50 * k, ry + 110 * k + up, 1, ['rgba(255,255,255,.7)', 'rgba(255,200,140,.7)'], 60, 9, 150);
    K.puffs(c, puffs, dt); A.put(c, D.rocket(96 * k), x, ry + up, 1, Math.sin(time * 1.7) * 0.05);
    c.save(); c.beginPath(); c.rect(0, 0, w, bar + 1); c.clip();
    for (i = 0; i < n; i++) { var gx = w / 2 + (i - (n - 1) / 2) * Math.min(gs * 1.2, w / n), hop = Math.max(0, Math.sin(time * 2.6 - i * 0.8)) * 7 * k; A.put(c, D.guest(list[i], Math.sin(time * 0.9 + i * 2) > 0 ? 3 : 0, gs), gx, bar - gs * 0.7 + gs * 0.16 - hop + gs * 0.1); }
    c.restore();
  }
  function bubble(c, i, q, time) {
    var x = P.sx[i], w = P.seatW * 0.92, b = P.bubB, h = P.bubH, part = Math.max(0, q.left / q.max), sel = g.sel === i, bad = part < 0.3, j, s = seat[i];
    if (bad && !g.zero) x += Math.sin(time * 40) * 1.6; if (s.shift > 0) x += Math.sin(s.shift * 50) * 4;
    c.beginPath(); c.moveTo(x - 9, b - 3); c.lineTo(x + 9, b - 3); c.lineTo(x, b + 11); c.fillStyle = sel ? '#fff' : '#dce6fa'; c.fill();
    if (sel) R2(c, x - w / 2 - 4, b - h - 4, w + 8, h + 8, 18, '#ffcf3a'); R2(c, x - w / 2, b - h, w, h, 15, bad ? '#ffd9d4' : sel ? '#fff' : '#dce6fa');
    // patience, along the bottom
    R2(c, x - w / 2 + 8, b - 13, w - 16, 7, 4, 'rgba(28,26,52,.16)'); R2(c, x - w / 2 + 8, b - 13, Math.max(7, (w - 16) * part), 7, 4, g.zero ? '#5ab4ff' : part > 0.5 ? '#3fc46a' : part > 0.3 ? '#ffb02e' : '#f0384a');
    var total = 0; q.order.forEach(function (k) { total += T.layers[k].h; }); var shake = q.shake >= 0, room = h - 26, bw = Math.min(w * (shake ? 0.6 : 0.74), 118), gap = Math.max(1, Math.min(9, (room * 100 / bw - total) / q.order.length)); if ((total + gap * q.order.length) * bw / 100 > room) bw = room * 100 / (total + gap * q.order.length);
    var bx = x - (shake ? w * 0.15 : 0), y = b - 19 - Math.max(0, room - (total + gap * (q.order.length - 1)) * bw / 100) * 0.35;
    for (j = 0; j < q.order.length; j++) {
      var k = q.order[j], next = j === q.at && !q.burger; c.globalAlpha = j < q.at ? 0.28 : 1; D.putLayer(c, k, bx + (next ? Math.sin(time * 7) * 2 : 0), y, bw); c.globalAlpha = 1;
      if (next && sel) { var ax = bx - bw * 0.54 - 2 + Math.sin(time * 7) * 2, ay = y - T.layers[k].h * bw / 200; c.fillStyle = '#ff3a8a'; c.beginPath(); c.moveTo(ax, ay); c.lineTo(ax - 9, ay - 7); c.lineTo(ax - 9, ay + 7); c.fill(); }
      y -= (T.layers[k].h + gap) * bw / 100;
    }
    if (shake) { c.globalAlpha = q.got ? 0.28 : 1; A.put(c, D.cup(q.shake, 6, Math.min(52, w * 0.5)), x + w * 0.32, b - h * 0.42); c.globalAlpha = 1; }
  }
  function drawScene(c, dt, time) {
    var i, q, s, zero = g.zero > 0, lamp = g.warn > 0;
    lift += ((zero ? 1 : 0) - lift) * Math.min(1, dt * 4);
    if (lamp) { c.globalAlpha = 0.18 + 0.16 * Math.sin(time * 12); c.fillStyle = '#ff2a3a'; c.fillRect(0, 50, P.sw, P.sb - 50); c.globalAlpha = 1; } else if (lift > 0.02) { c.globalAlpha = lift * 0.22; c.fillStyle = '#6a5aff'; c.fillRect(0, 50, P.sw, P.sb - 50); c.globalAlpha = 1; }
    for (i = 0; i < g.seats.length; i++) {      // guests, behind the counter
      q = g.seats[i]; s = seat[i]; if (frown[i] > 0) frown[i] -= dt; if (s.shift > 0) s.shift -= dt; var gy = P.desk - P.gs * 0.56 - lift * (10 + Math.sin(time * 1.6 + i * 2) * 7), up;
      c.save(); c.beginPath(); c.rect(0, 0, P.sw, zero ? P.sb : P.desk + 1); c.clip();
      if (s.out) { var o = s.out; o.t += dt * 1.5; if (o.t >= 1) s.out = null; else { up = o.happy ? -Math.abs(Math.sin(o.t * 9)) * 16 * (1 - o.t) : 0; A.put(c, D.guest(o.q.type, o.happy ? 3 : 2, P.gs), P.sx[i] + (o.happy ? 0 : Math.sin(o.t * 40) * 3), gy + up + K.ease(o.t, 0.45, 1) * P.gs * 1.3); } }
      if (q && !(s.out && s.out.t < 0.75)) { s.x += (0 - s.x) * Math.min(1, dt * 9); var part = q.left / q.max, m = frown[i] > 0 ? 2 : zero ? 0 : part < 0.3 ? 2 : part < 0.55 ? 1 : 0; A.put(c, D.guest(q.type, m, P.gs), P.sx[i], gy + s.x * P.gs * 1.2 + Math.sin(time * 2.2 + i * 1.7) * 2 + (m === 2 ? Math.sin(time * 30) * 1.2 : 0), 1, lift * Math.sin(time * 1.1 + i) * 0.14); }
      c.restore();
    }
    // the plates
    for (i = 0; i < g.seats.length; i++) {
      q = g.seats[i]; s = seat[i]; var x = P.sx[i], y = P.sb - (P.wide ? P.plate * 0.42 : 24), n = q ? q.at : 0, sel = g.sel === i && q; if (s.hop > 0) s.hop = Math.max(0, s.hop - dt * 6);
      if (sel) { c.globalAlpha = 0.75 + Math.sin(time * 5) * 0.2; A.put(c, A.glow(200, 'rgba(255,207,58,.95)'), x, y, P.seatW / 150); c.globalAlpha = 1; }
      K.oval(c, x, y + 5, P.bw * 0.66, P.bw * 0.13, 'rgba(6,16,34,.4)'); K.oval(c, x, y + 1, P.bw * 0.66, P.bw * 0.14, sel ? '#ffcf3a' : '#9ab4cc'); K.oval(c, x, y - 1, P.bw * 0.62, P.bw * 0.115, '#f0f8ff');
      if (!q || q.burger && q.shake < 0) { if (!q) continue; }
      var beam = g.ufo && g.ufo.seat === i ? K.ease(g.ufo.t / R.BEAM, 0.12, 1) : 0, by = y - beam * (P.sb - P.plate * 0.5 - P.ufoY - 20) - lift * 3, skip = fly.filter(function (f) { return f.seat === i && !f.wrong && f.cup === undefined; }).length, bw = P.bw * (1 - beam * 0.45), tall = 0, show = Math.max(0, n - skip); for (var j = 0; j < q.order.length; j++) tall += T.layers[q.order[j]].h; bw = Math.min(bw, (P.plate * (P.wide ? 0.62 : 0.86)) * 100 / Math.max(70, tall));
      q.top = burger(c, q.order, show, x + (beam ? Math.sin(time * 20) * 2 : 0), by, bw * (1 + s.hop * 0.05)); if (q.got && !q.burger) A.put(c, D.cup(q.shake, 6, P.bw * 0.5), x + P.bw * 0.52, y - P.bw * 0.28);
    }
    for (i = 0; i < g.seats.length; i++) if (g.seats[i] && !(seat[i].out && seat[i].out.t < 0.75) && seat[i].x < 0.4) bubble(c, i, g.seats[i], time);
    // saucers
    P.ufoY = P.bubB - P.bubH * 0.25;
    if (g.ufo) { var ux = P.sx[g.ufo.seat] + Math.sin(time * 3) * 5, uy = P.ufoY - (1 - K.ease(g.ufo.t, 0, 0.5)) * 260, us = Math.max(92, P.seatW * 1.02); if (g.ufo.t > 0.4) { c.globalAlpha = 0.32 + Math.sin(time * 18) * 0.08; c.fillStyle = '#fff6a0'; c.beginPath(); c.moveTo(ux - us * 0.15, uy); c.lineTo(ux + us * 0.15, uy); c.lineTo(ux + P.bw * 0.75, P.sb - 14); c.lineTo(ux - P.bw * 0.75, P.sb - 14); c.fill(); c.globalAlpha = 1; } A.put(c, D.saucer(us, true), ux, uy + Math.sin(time * 5) * 3, 1, Math.sin(time * 4) * 0.08); }
    if (shoo) { shoo.t += dt * 1.4; if (shoo.t > 1) shoo = null; else { var e = shoo.t * shoo.t, vx = shoo.x + e * st.w * 0.7, vy = shoo.y - e * st.h * 0.5; if (shoo.loot) D.putLayer(c, 0, vx, vy + 40, 50); A.put(c, D.saucer(Math.max(92, P.seatW * 1.02), false), vx, vy, 1 - e * 0.5, shoo.t * (shoo.loot ? 0.4 : 9)); } }
    g.floats.forEach(function (f) { spot(f); air[f.id].t += dt; var p = spot(f), last = f.left < 1.4 ? 0.5 + Math.sin(time * 18) * 0.4 : 1; c.globalAlpha = 0.8 * last; A.put(c, A.glow(140, 'rgba(255,255,255,.6)'), p.x, p.y); c.globalAlpha = last; A.put(c, D.layer(f.k, Math.max(72, P.bw)), p.x, p.y, 1, p.r); c.globalAlpha = 1; });
    if (lamp) A.put(c, A.word(Math.ceil(g.warn), 60, '#ff5a5a'), P.sw / 2, P.desk * 0.45 + 10, 1 + (g.warn % 1) * 0.3);
  }
  function drawKitchen(c, dt, time) {
    var i, b, need = {}; for (i in tap) if (tap[i] > 0) tap[i] = Math.max(0, tap[i] - dt * 6);
    P.bins.forEach(function (b, i) {
      var s = 1 - (tap['b' + i] || 0) * 0.1, x = b.x + b.w / 2, y = b.y + b.h / 2, size = Math.min(b.w * 0.8, b.h * 1.16, 124); y -= lift * (3 + Math.sin(time * 2 + i) * 3);
      if (b.k === 'raw') { A.put(c, D.patty(0, size), x, y + size * 0.16, s); A.put(c, D.patty(0, size), x, y - size * 0.02, s); } else if (b.k === R.BUN) { D.putLayer(c, 0, x, y + size * 0.3, size, 0, s); D.putLayer(c, 1, x, y + size * 0.1, size, 0, s); } else { D.putLayer(c, b.k, x, y + size * 0.24, size, 0, s); D.putLayer(c, b.k, x, y + size * 0.04, size, 0, s); }
    });
    for (i = 0; i < 3; i++) {
      var p = g.grill[i], s = P.slots[i], sh = tap['s' + i] ? Math.sin(tap['s' + i] * 20) * 4 : 0, size = Math.min(s.w * 0.86, s.h * 1.05), y = s.y + 4 - lift * (12 + Math.sin(time * 2 + i) * 5); if (!p) { c.globalAlpha = 0.3; K.oval(c, s.x, s.y + 4, size * 0.4, size * 0.12, '#ffb08a'); c.globalAlpha = 1; continue; }
      var burnt = p.t >= R.COOK + R.BURN, done = p.t >= R.COOK, hot = p.t > R.COOK + R.BURN * 0.6 && !burnt; A.put(c, D.patty(burnt ? 5 : done ? 4 : Math.floor(p.t / R.COOK * 4), size), s.x + sh + (hot ? Math.sin(time * 40) * 1.5 : 0), y, done && !burnt ? 1.06 + Math.sin(time * 6) * 0.03 : 1);
      var r = Math.min(11, s.h * 0.13), rx = s.x + s.w * 0.33, ry = s.y - s.h * 0.27; if (!done) { K.disc(c, rx, ry, r, 'rgba(0,0,0,.6)'); c.fillStyle = '#ffb02e'; c.beginPath(); c.moveTo(rx, ry); c.arc(rx, ry, r - 2, -1.571, -1.571 + 6.283 * p.t / R.COOK); c.fill(); } else if (!burnt) { K.disc(c, rx, ry, r, hot ? '#f0384a' : '#3fc46a'); c.strokeStyle = '#fff'; c.lineWidth = 2.6; c.beginPath(); if (hot) { c.moveTo(rx, ry - r * 0.5); c.lineTo(rx, ry + r * 0.15); c.moveTo(rx, ry + r * 0.5); c.lineTo(rx, ry + r * 0.52); } else { c.moveTo(rx - r * 0.45, ry); c.lineTo(rx - r * 0.1, ry + r * 0.4); c.lineTo(rx + r * 0.5, ry - r * 0.35); } c.stroke(); }
      if (Math.random() < dt * (burnt ? 9 : done ? 5 : 3)) K.burst(puffs, s.x + (Math.random() - 0.5) * size * 0.6, y - 8, 1, burnt ? 'rgba(40,34,50,.8)' : 'rgba(255,255,255,.45)', 30, burnt ? 9 : 6, -90);
    }
    P.cups.forEach(function (b, i) { var v = g.cups[i], l = v === null ? 0 : Math.min(6, Math.floor(v / R.FILL * 6)), size = Math.min(b.w * 1.15, b.h * 0.82); R2(c, b.x - b.w / 2 + 2, b.y - b.h / 2, b.w - 4, b.h, 13, i ? '#234a80' : '#7a2a62'); R2(c, b.x - 5, b.y - b.h / 2, 10, b.h * 0.16, 3, '#c4d0f0'); if (v !== null && l < 6) R2(c, b.x - 2.5, b.y - b.h * 0.38, 5, b.h * 0.72, 2, T.SHAKES[i][0]); if (l === 6) A.put(c, A.glow(150, 'rgba(255,255,255,.6)'), b.x, b.y, b.h / 110); A.put(c, D.cup(i, l, size), b.x, b.y + b.h * 0.03 - lift * 6, 1 - (tap['c' + i] || 0) * 0.1 + (l === 6 ? Math.sin(time * 6) * 0.03 : 0)); if (v === null) K.disc(c, b.x, b.y + b.h * 0.12, 7, T.SHAKES[i][0]); });
    // the time warp
    var w = P.warp, full = g.charge >= R.NEED, k = full ? 1 + Math.sin(time * 8) * 0.06 : 1, r2 = w.r * k; if (full) A.put(c, A.glow(200, 'rgba(90,240,255,.9)'), w.x, w.y, w.r / 58); K.disc(c, w.x, w.y + 3, r2, '#0a0e1e'); K.disc(c, w.x, w.y, r2, full || g.warp ? '#1fb4d9' : '#36426a'); K.disc(c, w.x, w.y, r2 * 0.74, full || g.warp ? '#e4fbff' : '#1a2342');
    for (i = 0; i < R.NEED; i++) { c.strokeStyle = g.warp ? (i < g.warp / R.WARP * R.NEED ? '#ffcf3a' : '#1a2342') : i < g.charge ? '#ffcf3a' : 'rgba(255,255,255,.18)'; c.lineWidth = r2 * 0.15; c.lineCap = 'butt'; c.beginPath(); c.arc(w.x, w.y, r2 * 0.88, -1.571 + i * 1.571 + 0.12, -1.571 + (i + 1) * 1.571 - 0.12); c.stroke(); }
    c.strokeStyle = full || g.warp ? '#1c1a34' : '#6a7ab0'; c.lineWidth = r2 * 0.11; c.lineCap = 'round'; c.beginPath(); var a = time * (g.warp ? -5 : 1.2); c.moveTo(w.x + Math.cos(a) * r2 * 0.5, w.y + Math.sin(a) * r2 * 0.5); c.lineTo(w.x, w.y); c.lineTo(w.x + Math.cos(a / 12 - 1) * r2 * 0.34, w.y + Math.sin(a / 12 - 1) * r2 * 0.34); c.stroke();
  }
  function drawFly(c, dt) {
    for (var i = fly.length - 1; i >= 0; i--) {
      var f = fly[i]; f.t += dt / (f.wrong ? 0.5 : 0.17); if (f.t >= 1) { fly.splice(i, 1); if (!f.wrong && f.cup === undefined) K.burst(puffs, P.sx[f.seat], P.sb - P.plate * 0.4, 4, '#fff', 80, 3, 60); continue; }
      var q = g.seats[f.seat], tx = P.sx[f.seat], ty = q && q.top || P.sb - P.plate * 0.4, m = f.t; if (f.wrong) { m = Math.min(1, f.t * 2.2); var o = Math.max(0, f.t - 0.45); D.putLayer(c, f.k, f.x + (tx - f.x) * m + o * 90, f.y + (ty - 20 - f.y) * m + o * o * 500, P.bw, o * 6); continue; }
      if (f.cup !== undefined) A.put(c, D.cup(f.cup, 6, P.bw * 0.7), f.x + (tx - f.x) * m, f.y + (ty - f.y) * m - Math.sin(m * 3.14) * 30); else D.putLayer(c, f.k, f.x + (tx - f.x) * m, f.y + (ty - f.y) * m - Math.sin(m * 3.14) * 40, P.bw, (1 - m) * 0.5);
    }
  }
  function help(c, time) {      // the hand shows the next tap on the first two shifts
    if (round.daily || round.n > 2 || (kit.extra.taps || 0) > 22 || g.over || idle < 1) return; var q = g.seats[g.sel], x, y, w = R.want(q), ready = -1, on = 0; g.grill.forEach(function (p, i) { if (p) { on++; if (p.t >= R.COOK) ready = i; } });
    function bin(k) { P.bins.forEach(function (b) { if (b.k === k) { x = b.x + b.w * 0.55; y = b.y + b.h * 0.5; } }); }
    if (!q) return; if (!on) bin('raw'); else if (w === R.PATTY) { if (ready < 0) return; x = P.slots[ready].x; y = P.slots[ready].y; } else bin(w === R.TOP ? R.BUN : w); var t = (time * 0.9) % 1; K.hand(c, x, y, 84, t > 0.35 && t < 0.65 ? 1 : 0);
  }
  function frame(c, dt, time) {
    if (dirty) { place(); st.still(function (b) { D.diner(b, 0, P.sw, 0, P.desk, P.sb, zone); D.kitchen(b, P.x0, P.kw, P.kitchen, st.h); D.grillplate(b, P.grill); P.bins.forEach(function (q, i) { D.drawer(b, q, q.k === 'raw' ? '#5af0ff' : ['#ff9a3a', '#ff5aa4', '#5af0a0', '#ffcf3a'][i % 4]); }); }); dirty = false; }
    if (!held && !kit.busy() && !g.over) { secs += dt; idle += dt; run(R.step(g, dt)); }
    slowv += ((g.warp > 0 ? 1 : 0) - slowv) * Math.min(1, dt * 6); var calm = dt * (1 - slowv * 0.65);
    st.paint(); drawScene(c, calm, time); if (slowv > 0.02) { c.globalAlpha = slowv * 0.2; c.fillStyle = '#2ae0ff'; c.fillRect(0, 0, P.sw, P.sb); c.globalAlpha = 1; } drawKitchen(c, dt, time); drawFly(c, dt); K.puffs(c, puffs, dt);
    for (var i = words.length - 1; i >= 0; i--) { var w = words[i]; w.a += w.long ? dt * 0.55 : dt; if (w.a > 1) { words.splice(i, 1); continue; } c.globalAlpha = Math.min(1, (1 - w.a) * 3); A.put(c, A.word(w.t, w.size, w.color), Math.max(60, Math.min(st.w - 60, w.x)), Math.max(76, w.y - w.a * 36), 0.6 + 0.4 * Math.min(1, w.a * 9)); c.globalAlpha = 1; }
    if (!held && !kit.busy()) help(c, time);
    if (ended > 0) { ended -= dt; if (ended <= 0) { finish(); ended = -1; } }
  }
  var loop = K.loop(function (dt, time) { if (g) frame(st.ctx, dt, time); else drawTitle(st.ctx, dt, time); }, st);
  st.fit(); kit.home(); loop.start();
  window.__game = { state: function () { return g; }, run: run, places: function () { return P; }, kit: kit };
})();
