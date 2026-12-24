/* Nothing But Nest: screens, throwing and what moves. Rules in rules.js, looks in draw.js, the frame in shared/levelkit.js. */
(function () {
  'use strict';
  var R = window.Rules, K = window.PlayKit, D = window.Draw, LEVELS = window.LEVELS;
  var $ = function (id) { return document.getElementById(id); };
  var st = K.stage($('stage')), lay = { s: 40, x: 0, y: 0 }, dirty = true, land = 0;
  var g = null, round = null, held = false, b = null, stage = null, clock = 0, secs = 0, left = 0, aim = null, after = 0, ended = 0, climb = 0, old = null, idle = 0, throws = 0;
  var puffs = [], trail = [], words = [], fluff = [], hits = {}, pose = 0, blink = 0;

  K.sounds({
    toss: [['triangle', 300, 760, 0.13, 0.22]], flap: [['sine', 500, 900, 0.09, 0.2], ['sine', 620, 1100, 0.09, 0.14, 0.07]], rim: [['triangle', 340, 260, 0.06, 0.2]], wood: [['triangle', 210, 140, 0.07, 0.2]], boing: [['sine', 240, 700, 0.2, 0.24]],
    owl: [['sine', 420, 330, 0.16, 0.16], ['sine', 420, 300, 0.3, 0.16, 0.2]], into: [['triangle', 587, 587, 0.1, 0.2], ['triangle', 880, 880, 0.2, 0.2, 0.1]], clean: [['sine', 1200, 500, 0.18, 0.12], ['triangle', 659, 659, 0.1, 0.2, 0.08], ['triangle', 880, 880, 0.1, 0.2, 0.18], ['triangle', 1319, 1319, 0.35, 0.2, 0.28]],
    miss: [['triangle', 330, 180, 0.25, 0.2]], heart: [['sine', 784, 1175, 0.2, 0.16, 0.3]], cheep: [['sine', 2300, 2900, 0.06, 0.08], ['sine', 2500, 3000, 0.06, 0.08, 0.1]],
    win: [['triangle', 523, 523, 0.12, 0.2], ['triangle', 659, 659, 0.12, 0.2, 0.12], ['triangle', 784, 784, 0.12, 0.2, 0.24], ['triangle', 1047, 1047, 0.5, 0.22, 0.36]], lose: [['triangle', 330, 311, 0.25, 0.18], ['triangle', 262, 196, 0.6, 0.18, 0.24]]
  });
  function picture(w, h, draw) { var cv = document.createElement('canvas'); cv.width = w * 2; cv.height = h * 2; cv.style.width = w + 'px'; var c = cv.getContext('2d'); c.scale(2, 2); draw(c); return cv; }
  var TWISTS = {
    2: function () { return { pic: picture(120, 90, function (c) { c.strokeStyle = 'rgba(80,60,40,.25)'; c.lineWidth = 3; c.setLineDash([4, 7]); c.beginPath(); c.moveTo(6, 84); c.quadraticCurveTo(30, 30, 56, 48); c.stroke(); D.put(c, D.chick(0, 'fly', 1), 74, 40, 0.62); }), text: 'Tap while the chick is in the air: it flaps once and gets a little lift.' }; },
    3: function () { return { pic: picture(150, 104, function (c) { D.basket(c, 'back', 75, 54, 46); D.put(c, D.chick(3, 'joy', 1), 75, 40, 0.5); D.basket(c, 'front', 75, 54, 46); }), text: 'Straight in without touching the edge wins back a heart.' }; },
    7: function () { return { pic: picture(70, 74, function (c) { D.apple(c, [1, 1], 36, 0, 0); }), text: 'Apples are bouncy. Use them!' }; },
    13: function () { return { pic: '🍃', text: 'It is windy here. The leaves show which way it blows.' }; },
    19: function () { return { pic: picture(150, 90, function (c) { D.ropes(c, 75, 34, 44, 0, 3); D.basket(c, 'back', 75, 34, 44); D.basket(c, 'front', 75, 34, 44); c.fillStyle = '#e2742f'; c.font = '900 26px system-ui'; c.fillText('‹', 8, 50); c.fillText('›', 134, 50); }), text: 'The nests swing. Wait for the right moment.' }; },
    25: function () { return { pic: picture(150, 100, function (c) { D.owl(c, 75, 52, 74, 0.2, 0); }), text: 'The owl is out for a glide. She does not mind being bumped.' }; }
  };
  var kit = window.LevelKit.create({
    levels: 30, extra: 6, gate: 63, word: 'Tree', zones: ['Morning glade', 'Apple orchard', 'Windy hill', 'Autumn wood', 'Owl night'], dailyLabel: 'Tree of the day', hud: '<span id="hearts"></span>',
    twist: function (n) { return TWISTS[n] && TWISTS[n](); },
    badges: [
      { id: 'first', icon: '🐣', name: 'The first tree', test: function (r) { return r.won; } },
      { id: 'clean3', icon: '🪶', name: 'Three clean ones in a row', test: function (r) { return r.row >= 3; } },
      { id: 'allclean', icon: '🎯', name: 'A whole tree with nothing but nest', test: function (r) { return r.won && r.clean === r.nests; } },
      { id: 'comeback', icon: '💪', name: 'From one heart back to three', test: function (r) { return r.won && r.low === 1 && r.stars === 3; } },
      { id: 'perfect', icon: '💖', name: 'Ten trees with three stars', test: function (r, k) { return k.perfect() >= 10; } },
      { id: 'night', icon: '🦉', name: 'Out with the owls', test: function (r, k) { return k.starsOf(25) > 0; } },
      { id: 'all', icon: '🌳', name: 'The whole wood', test: function (r, k) { return k.won() >= 30; } },
      { id: 'daily', icon: '📅', name: 'Five trees of the day', test: function (r, k) { return k.save.dailies >= 5; } }
    ],
    home: function () { g = null; round = null; land = Math.min(4, Math.floor((Math.min(30, kit ? kit.next() : 1) - 1) / 6)); puffs = []; trail = []; words = []; demo(); fit(); },
    start: function (r, wait) {
      round = r; held = wait; land = r.daily ? r.seed % 5 : r.extra ? r.n % 5 : Math.floor((r.n - 1) / 6);
      g = R.create(r.daily ? R.daily(LEVELS, r.seed) : LEVELS[r.n - 1]); g.low = 3;
      puffs = []; trail = []; words = []; secs = ended = after = climb = 0; old = null; throws = 0; next(); fit(); hud();
    }
  });
  function hud() { K.text($('hearts'), '❤️❤️❤️'.slice(0, 2 * g.hearts) + '🤍🤍🤍'.slice(0, 2 * (3 - g.hearts))); kit.info((round.daily ? '📅 ' + g.points + ' · ' : '') + '🐣 ' + Math.min(g.at, g.stages.length) + ' / ' + g.stages.length); }
  function next() { stage = R.stage(g); b = R.ball(stage); clock = 0; aim = null; after = 0; hits = {}; idle = 0; pose = 0; }
  // the title plays by itself
  function demo() { stage = { s: 1.7, n: [6.6, 8.4] }; b = R.ball(stage); clock = 0; aim = null; after = 0; }

  // ---------- where everything goes ----------
  function fit() {
    var w = st.w, h = st.h, title = !g;
    lay.s = Math.min((w - 16) / R.W, (h - 62) / R.H); lay.x = (w - lay.s * R.W) / 2; lay.y = h - (R.FLOOR + (h > 700 ? 0.75 : 0.5)) * lay.s;
    if (title) { var btn = $('playBtn').getBoundingClientRect().top; if (btn > 0) lay.y = btn - 26 - R.FLOOR * lay.s; }
    dirty = true;
  }
  st.onfit = function () { K.dropPics(); fit(); };

  // ---------- throwing: pull back anywhere and let go; a tap in the air is a flap ----------
  var cv = $('stage'), pid = null;
  cv.addEventListener('pointerdown', function (e) {
    if (!g || held || g.over || kit.busy()) return;
    if (b.flying && !b.done) { if (R.flap(b)) idle = 0; return; }
    if (pid !== null || b.done || climb > 0) return;
    pid = e.pointerId; try { cv.setPointerCapture(pid); } catch (x) { /* already gone */ }
    aim = { x: e.clientX, y: e.clientY, power: 0, angle: 0 };
  });
  cv.addEventListener('pointermove', function (e) {
    if (e.pointerId !== pid || !aim) return;
    var dx = aim.x - e.clientX, dy = aim.y - e.clientY, d = Math.sqrt(dx * dx + dy * dy);
    aim.power = d < 14 ? 0 : Math.min(1, (d - 8) / (Math.min(st.w, st.h, 460) * 0.46)); aim.angle = Math.atan2(dy, dx);
  });
  function up(e) {
    if (e.pointerId !== pid) return;
    pid = null;
    if (aim && e.type === 'pointerup' && aim.power > 0 && g && !b.flying && !g.over) { R.toss(b, aim.angle, aim.power); throws++; trail = []; K.sfx('toss', 0.8 + aim.power * 0.5); K.buzz(12); }
    aim = null; idle = 0;
  }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  window.addEventListener('keydown', function (e) { if (e.key === ' ' && g && b.flying) { e.preventDefault(); R.flap(b); } });

  // ---------- what happened ----------
  function word(t, x, y, color, size) { words.push({ t: t, x: x, y: y, a: 0, color: color || '#fff', size: size || 30 }); }
  function events() {
    var s = lay.s, quiet = !g;
    b.ev.splice(0).forEach(function (e) {
      var x = b.x * s, y = b.y * s;
      if (e.e === 'flap') { pose = 0.45; K.burst(puffs, x, y + s * 0.3, 7, '#fff', s * 3, s * 0.09, 40); if (!quiet) { K.sfx('flap'); K.buzz(8); } }
      if (e.e === 'rim' || e.e === 'wood' || e.e === 'wall') { if (!quiet) K.sfx(e.e === 'rim' ? 'rim' : 'wood', 0.9 + Math.random() * 0.2, Math.min(1, e.hard / 8)); if (e.hard > 3) K.burst(puffs, x, y, 4, ['#fff', '#e6b878'], s * 2.4, s * 0.07); }
      if (e.e === 'boing') { hits[e.i] = 1; K.burst(puffs, x, y, 7, ['#ff8f7a', '#fff'], s * 3, s * 0.08); if (!quiet) K.sfx('boing'); }
      if (e.e === 'owl') { K.burst(puffs, x, y, 7, ['#8f79b5', '#e9dff5'], s * 3, s * 0.09, 60); if (!quiet) K.sfx('owl'); }
      if (quiet) return;
      if (e.e === 'in' || e.e === 'out') {
        var was = g.hearts, r = R.count(g, b); g.low = Math.min(g.low, g.hearts);
        if (e.e === 'in') {
          var n = R.nestAt(stage, clock); K.burst(puffs, n.x * s, n.y * s, e.clean ? 30 : 16, e.clean ? ['#ffcf4a', '#ff4f5e', '#5fcdf3', '#fff', '#a98be8'] : ['#ffcf4a', '#fff'], s * 6, s * 0.1, s * 9);
          word(e.clean ? g.row > 1 ? 'Clean × ' + g.row + '!' : 'Nothing but nest!' : 'In!', n.x * s, (n.y - 1.5) * s, e.clean ? '#ffe28a' : '#fff', e.clean ? 30 : 34);
          K.sfx(e.clean ? 'clean' : 'into', 1 + Math.min(4, g.row) * 0.06); K.sfx('cheep'); K.buzz(e.clean ? [15, 30, 30] : 20);
          if (r.back) { word('❤️', (n.x + 1.3) * s, (n.y - 0.6) * s, '#fff', 34); K.sfx('heart'); }
          after = 0.95;
        } else { K.burst(puffs, x, y, 14, [D.LANDS[land].grass[0], '#fff', D.LANDS[land].bits[1]], s * 4, s * 0.1, s * 8); K.sfx('miss'); K.buzz(40); if (g.hearts < was) word('Oops', Math.max(1.2 * s, Math.min(7.8 * s, x)), y - s, '#ffd0c4', 28); after = 0.8; }
        hud(); if (g.over) { after = 0; ended = g.won ? 1.5 : 1.1; K.sfx(g.won ? 'win' : 'lose'); }
      }
    });
  }
  function finish() {
    var h = g.hearts, all = g.clean === g.stages.length;
    kit.finish({ won: g.won, stars: h, secs: secs, points: g.points, row: g.bestRow, clean: g.clean, nests: g.stages.length, low: g.low,
      pic: picture(110, 78, function (c) { if (g.won) { D.basket(c, 'back', 55, 38, 34); D.put(c, D.chick(1, 'joy', 1), 40, 28, 0.36); D.put(c, D.chick(0, 'joy', 1), 70, 27, 0.38); D.basket(c, 'front', 55, 38, 34); } else D.put(c, D.chick(0, 'oops', 2), 55, 38, 0.6); }),
      title: g.won ? all ? 'Nothing but nest!' : h === 3 ? 'All home, all happy!' : 'Everyone is home!' : 'Too many tumbles',
      quip: g.won ? (round.daily ? g.points + ' points. ' : '') + (h === 3 ? g.clean ? g.clean + ' of ' + g.stages.length + ' without touching the edge.' : 'All ' + g.stages.length + ' chicks are tucked in.' : 'Each miss costs a heart. A clean one wins it back.') : g.at + ' of ' + g.stages.length + ' chicks home. Remember the flap: tap while it flies.' });
  }

  // ---------- every frame ----------
  function frame(dt, time) {
    if (!round && g) g = null;
    var run = !held && !(g && kit.busy() && !g.over);
    if (run && !ended && !(climb > 0)) {
      if (g && !g.over) secs += dt;
      left += dt;
      while (left >= R.STEP) { left -= R.STEP; clock += R.STEP; if (b.flying) R.step(stage, b, clock); }
      events();
    }
    if (!g) play(dt);
    if (b.flying && !b.done) { trail.push(b.x, b.y); if (trail.length > 36) trail.splice(0, 2); } else if (trail.length) trail.splice(0, 2);
    if (after > 0 && g) { after -= dt; if (after <= 0) { if (b.done === 'in') { old = { st: stage, clock: clock }; next(); climb = K.calm ? 0.01 : 0.55; } else { b = R.ball(stage); hits = {}; } } }
    if (climb > 0) climb = Math.max(0, climb - dt);
    if (ended > 0) { ended -= dt; if (ended <= 0) { ended = 0; finish(); } }
    if (pose > 0) pose -= dt; idle += dt;
    draw(dt, time);
  }
  var wait = 1.2;
  function play(dt) {          // the title: it always goes in, sometimes with a flap
    if (b.done) { wait -= dt; if (wait <= 0) { b = R.ball(stage); wait = 1.1; } return; }
    if (!b.flying) { wait -= dt; aim = { power: Math.min(0.62, Math.max(0, 0.95 - wait) * 0.9), angle: demoAim.a }; if (wait <= 0) { aim = null; R.toss(b, demoAim.a, demoAim.p); wait = 1.6; } }
  }
  var demoAim = (function () { var s = { s: 1.7, n: [6.6, 8.4] }, best = { a: -1, p: 0.5 }; for (var a = -1.35; a < -0.9; a += 0.02) for (var p = 0.3; p < 0.9; p += 0.02) { var q = R.run(s, a, p, 0); if (q.done === 'in' && !q.touched) best = { a: a, p: p }; } return best; })();

  function drawStage(c, q, t, s, live) {
    var top = -lay.y - st.h, n = R.nestAt(q, t), i;
    D.ropes(c, n.x * s, n.y * s, s, top, land);
    for (i = 0; q.b && i < q.b.length; i++) D.branch(c, q.b[i], s, land);
    for (i = 0; q.m && i < q.m.length; i++) { if (live && hits[i] > 0) hits[i] = Math.max(0, hits[i] - 0.05); D.apple(c, q.m[i], s, top, live ? hits[i] : 0); }
    D.basket(c, 'back', n.x * s, n.y * s, s);
    if (!g) [[-0.62, 3, 0], [0.6, 2, 2]].forEach(function (k) { D.put(c, D.chick(k[1], b.done === 'in' ? 'joy' : 'sit', b.done === 'in' && Math.sin(time2 * 18 + k[2]) > 0 ? 1 : 0), (n.x + k[0]) * s, (n.y - 0.05 - Math.abs(Math.sin(time2 * 3 + k[2])) * 0.1) * s, s * R.BALL / 42); });
    if (live && b.done === 'in') { var up = Math.max(0, 0.95 - after), y = up < 0.25 || !g ? 0.25 - up : -0.18 - Math.abs(Math.sin(time2 * 9)) * 0.16; D.put(c, D.chick(kind(), 'joy', Math.sin(time2 * 20) > 0 ? 1 : 2), n.x * s, (n.y + (g ? y : -0.15)) * s, s * R.BALL / 38); }
    if (!live) D.put(c, D.chick(kind() + 5, 'joy', 1), n.x * s, (n.y - 0.15) * s, s * R.BALL / 38);
    D.basket(c, 'front', n.x * s, n.y * s, s);
    for (i = 0; q.o && i < q.o.length; i++) { var o = R.owlAt(q.o[i], t); D.owl(c, o.x * s, o.y * s, s, time2, Math.sign(o.vx)); }
  }
  function kind() { return g ? (b.done === 'in' ? Math.max(0, g.at - 1) : g.at) + (round.n || 0) : 0; }
  var time2 = 0, ghost = null;
  function draw(dt, time) {
    var c = st.ctx, s = lay.s, i, x, y; time2 = time;
    if (dirty) { st.still(function (d) { D.backdrop(d, st.w, st.h, lay, land); }); dirty = false; }
    st.paint();
    drawWind(c, dt);
    c.setTransform(st.dpr, 0, 0, st.dpr, lay.x * st.dpr, lay.y * st.dpr);
    var k = climb > 0 ? K.ease(1 - climb / 0.55, 0, 1) : 1, far = st.h * 0.9;
    if (k < 1 && old) { c.save(); c.translate(0, far * k); drawStage(c, old.st, old.clock, s, false); c.restore(); }
    c.save(); if (k < 1) c.translate(0, -far * (1 - k)); drawStage(c, stage, clock, s, true); c.restore();
    // the sling and the chick
    var sx = stage.s * s, sy = R.START_Y * s, pull = null, r = s * R.BALL / 38;
    if (aim && aim.power > 0) pull = { x: -Math.cos(aim.angle) * aim.power * s * 1.15, y: -Math.sin(aim.angle) * aim.power * s * 1.15 };
    if (k < 1 && old) sx = (old.st.s + (stage.s - old.st.s) * k) * s;
    D.sling(c, sx, sy, s, b.flying ? null : pull, false);
    if (pull) aimLine(c, s);
    if (!b.flying) { var hop = !pull && climb <= 0 ? Math.abs(Math.sin(time * 2.6)) * s * 0.06 : 0; D.put(c, D.chick(kind(), pull ? 'pull' : 'sit', 0), sx + (pull ? pull.x : 0), sy + (pull ? pull.y : 0) - hop, r, pull ? 0.12 * Math.sin(time * 40) * aim.power : 0); }
    D.sling(c, sx, sy, s, b.flying ? null : pull, true);
    for (i = 0; i < trail.length; i += 2) { c.globalAlpha = i / trail.length * 0.5; K.disc(c, trail[i] * s, trail[i + 1] * s, s * 0.05 + s * 0.12 * i / trail.length, '#fff'); } c.globalAlpha = 1;
    if (b.flying && b.done !== 'in') {
      var wing = pose > 0 ? (Math.floor(time * 16) % 2 ? 1 : 2) : b.vy < 0 ? 1 : 2, m = b.done === 'out' ? 'oops' : 'fly';
      D.put(c, D.chick(kind(), m, wing), b.x * s, b.y * s, r * (b.done ? 1.05 : 1), b.done ? 0 : Math.max(-0.6, Math.min(0.6, b.vx * 0.05)));
    }
    K.puffs(c, puffs, dt);
    drawWords(c, dt, s);
    if (g && !held && !kit.busy()) help(c, s, time);
    c.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
  }
  function aimLine(c, s) {        // the first part of the way
    ghost = R.ball(stage); R.toss(ghost, aim.angle, aim.power); var t = clock, i, k;
    for (i = 1; i <= 11 && !ghost.done; i++) { for (k = 0; k < 6; k++) { R.step(stage, ghost, t); t += R.STEP; } if (ghost.done) break; c.globalAlpha = 1 - i * 0.07; K.disc(c, ghost.x * s, ghost.y * s, s * (0.12 - i * 0.005), '#fff'); }
    c.globalAlpha = 1;
    // how hard: a small bar that grows and gets redder
    var x = stage.s * s, y = (R.START_Y + 1.98) * s, w = s * 2.2; c.fillStyle = 'rgba(20,24,40,.35)'; K.box(c, x - w / 2, y, w, s * 0.2, s * 0.1); c.fill(); c.fillStyle = 'hsl(' + Math.round(130 - 130 * aim.power) + ',85%,52%)'; K.box(c, x - w / 2, y, Math.max(s * 0.2, w * aim.power), s * 0.2, s * 0.1); c.fill();
  }
  function drawWind(c, dt) {
    var w = g && stage.w || 0, L = D.LANDS[land], want = w ? 26 : L.night ? 16 : 9, i, f;
    while (fluff.length < want) fluff.push({ x: Math.random() * st.w, y: Math.random() * st.h * 0.85, p: Math.random() * 6, v: 0.6 + Math.random() * 0.8 }); if (fluff.length > want) fluff.length = want;
    for (i = 0; i < fluff.length; i++) {
      f = fluff[i]; f.p += dt * 2; f.x += (w * 44 * f.v + Math.sin(f.p) * 9) * dt; f.y += (w ? Math.sin(f.p * 1.7) * 22 : 10 * f.v) * dt;
      if (f.x < -20) f.x = st.w + 15; if (f.x > st.w + 20) f.x = -15; if (f.y > st.h) f.y = -10; if (f.y < -20) f.y = st.h * 0.8;
      if (w) { c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 2; c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.x - w * 9 * f.v, f.y); c.stroke(); c.save(); c.translate(f.x, f.y); c.rotate(f.p); K.oval(c, 0, 0, 7, 3.6, L.leaf[i % 3]); c.restore(); }
      else if (L.night) { c.globalAlpha = 0.4 + 0.5 * Math.sin(f.p * 1.3); K.disc(c, f.x, f.y, 6, 'rgba(255,240,130,.25)'); K.disc(c, f.x, f.y, 2.4, '#fff3a0'); c.globalAlpha = 1; }
      else { c.save(); c.translate(f.x, f.y); c.rotate(f.p * 0.6); K.oval(c, 0, 0, 5, 2.6, land === 3 ? L.leaf[i % 3] : 'rgba(255,255,255,.75)'); c.restore(); }
    }
  }
  function drawWords(c, dt, s) {
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (var i = words.length - 1; i >= 0; i--) { var w = words[i]; w.a += dt; if (w.a > 1.2) { words.splice(i, 1); continue; } var k = Math.min(1, w.a * 7), half = 0; c.font = '900 ' + Math.round(w.size * (0.6 + 0.4 * k)) + 'px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif'; half = c.measureText(w.t).width / 2 + 8; var x = Math.max(half - lay.x, Math.min(st.w - lay.x - half, w.x)); c.globalAlpha = Math.min(1, (1.2 - w.a) * 3); c.lineWidth = 7; c.lineJoin = 'round'; c.strokeStyle = 'rgba(40,24,50,.85)'; c.strokeText(w.t, x, w.y - w.a * 34); c.fillStyle = w.color; c.fillText(w.t, x, w.y - w.a * 34); }
    c.globalAlpha = 1;
  }
  // The hand shows a new player the pull, and in the second tree the tap in the air.
  function help(c, s, time) {
    if (round.n > 2 || round.daily || g.over || aim) return;
    if (b.flying) return;
    if (idle < (throws ? 3.5 : 0.7)) return;
    var t = (idle % 2.4), sx = stage.s * s, sy = (R.START_Y - 0.9) * s, k = K.ease(t, 0.4, 1.3), dir = stage.n[0] > stage.s ? 1 : -1;
    K.hand(c, sx - dir * k * s * 1.5, sy + k * s * 1.75, 74, t > 0.25 && t < 1.7 ? 1 : 0, Math.min(1, t * 4, (2.4 - t) * 3));
  }

  st.fit(); kit.home(); fit();
  window.addEventListener('load', function () { setTimeout(fit, 60); });
  K.loop(frame, st).start();
  window.__game = { state: function () { return { g: g, b: b, stage: stage, clock: clock, lay: lay, secs: secs }; }, kit: kit, stage: st, toss: function (a, p) { R.toss(b, a, p); } };
})();
