/* Grease & Glory: screens, swipes and everything that slides. Rules in rules.js, pictures in things.js, cars.js and draw.js. */
(function () {
  'use strict';
  var R = window.Rules, K = window.PlayKit, A = window.Art, D = window.Draw, T = window.Things, C = window.Cars, LEVELS = window.LEVELS, N = R.N;
  var $ = function (id) { return document.getElementById(id); };
  var st = K.stage($('stage')), P = {}, g = null, round = null, held = false, dirty = true, job = { car: 3, stage: 6 };
  var secs = 0, view = {}, gone = [], fly = [], puffs = [], words = [], smoke = [], touch = null, armed = false, ended = 0, idle = 0, needle = 1, shake = 0, rev = 0, tags = [], warned = false, shown = null, glow = 0;

  K.sounds({
    slide: [['triangle', 210, 150, 0.07, 0.13]], no: [['triangle', 160, 130, 0.1, 0.18]], merge: [['square', 1400, 900, 0.04, 0.035], ['triangle', 330, 494, 0.12, 0.2], ['sine', 988, 1318, 0.14, 0.08, 0.03]],
    fit: [['square', 620, 300, 0.05, 0.06], ['square', 620, 300, 0.05, 0.06, 0.09], ['square', 620, 300, 0.05, 0.06, 0.18], ['triangle', 523, 784, 0.2, 0.2, 0.24]], tape: [['sawtooth', 300, 900, 0.18, 0.05], ['sine', 1200, 1800, 0.2, 0.12, 0.12]],
    hen: [['square', 900, 1300, 0.07, 0.04], ['square', 1100, 700, 0.12, 0.05, 0.08], ['square', 1200, 800, 0.14, 0.05, 0.22]], magnet: [['sine', 160, 420, 0.35, 0.18]], low: [['sine', 700, 700, 0.09, 0.12], ['sine', 700, 700, 0.09, 0.12, 0.18]],
    engine: [['sawtooth', 48, 120, 0.5, 0.16], ['sawtooth', 70, 60, 0.3, 0.12, 0.5], ['sawtooth', 60, 170, 0.6, 0.16, 0.75], ['square', 40, 100, 1.2, 0.05, 0.1]], win: [['triangle', 392, 392, 0.12, 0.2, 0.9], ['triangle', 523, 523, 0.12, 0.2, 1.02], ['triangle', 659, 659, 0.12, 0.2, 1.14], ['triangle', 784, 784, 0.5, 0.22, 1.26]],
    lose: [['sawtooth', 110, 60, 0.5, 0.1], ['triangle', 262, 196, 0.5, 0.16, 0.4]], paint: [['sawtooth', 2400, 3200, 0.25, 0.02], ['sine', 700, 1000, 0.15, 0.12]]
  });

  function pictures(w, h, draw) { var cv = document.createElement('canvas'); cv.width = w * 2; cv.height = h * 2; cv.style.width = w + 'px'; var c = cv.getContext('2d'); c.scale(2, 2); draw(c); return cv; }
  function row(list) { return pictures(list.length * 66, 72, function (c) { list.forEach(function (q, i) { if (typeof q === 'string') { c.fillStyle = '#ff7a2c'; c.font = '900 34px system-ui'; c.textAlign = 'center'; c.fillText(q, 33 + i * 66, 47); } else A.put(c, q, 33 + i * 66, 36); }); }); }
  var TWISTS = {
    1: function () { return { pic: pictures(290, 128, function (c) { D.whole(c, 0, none(), 1, 145, 120, 280); }), text: 'A real barn find! Swipe the parts together and put it back on the road.' }; },
    3: function () { return { pic: row([D.tile(0, 2, 60), '+', D.thing('tape', 58), '›', D.tile(0, 3, 60)]), text: 'Three merges in one swipe give a roll of tape. Tape goes with anything.' }; },
    6: function () { return { pic: row([D.tile(1, 2, 60), '›', D.tile(1, 2, 60, true)]), text: 'Rusted stuck. Slide the same part into it and it comes loose.' }; },
    10: function () { return { pic: row([D.thing('vice', 66)]), text: 'The vice is bolted down. Parts stop against it, and that can be handy.' }; },
    15: function () { return { pic: row([D.thing('hen', 66)]), text: 'There is always a hen in the barn. Merge next to her and she flies off and leaves you a swipe.' }; }
  };
  function none() { return [false, false, false, false, false, false]; }
  function stages(car, plus) {      // what is done on this car; car 5 is the expert one
    return none().map(function (v, i) { var n = car * 6 + i + 1; return plus === n || kit.starsOf(n) > 0; });
  }
  function paints() { return kit.extra.paint || (kit.extra.paint = C.list.map(function (q) { return q.paint; })); }

  var kit = window.LevelKit.create({
    levels: 30, extra: 6, gate: 63, word: 'Job', zones: C.list.slice(0, 5).map(function (q) { return q.name; }), dailyLabel: 'Job of the day', hud: '<span id="fuel"></span>',
    twist: function (n) { return TWISTS[n] && TWISTS[n](); },
    badges: [
      { id: 'first', icon: '🔧', name: 'Your first job', test: function (r) { return r.won; } },
      { id: 'triple', icon: '🎞️', name: 'Three merges in one swipe', test: function (r) { return r.best >= 3; } },
      { id: 'quad', icon: '💥', name: 'Four merges in one swipe', test: function (r) { return r.best >= 4; } },
      { id: 'car', icon: '🏁', name: 'A whole car is back on the road', test: function (r, k) { for (var z = 0; z < 5; z++) { var all = true; for (var i = 1; i <= 6; i++) if (!k.starsOf(z * 6 + i)) all = false; if (all) return true; } return false; } },
      { id: 'full', icon: '⛽', name: 'Done with half the tank left', test: function (r) { return r.won && r.left >= 0.5; } },
      { id: 'hands', icon: '🧲', name: 'Ten jobs without the magnet', test: function (r, k) { if (r.won && r.magnets === 2) k.extra.clean = (k.extra.clean || 0) + 1; return (k.extra.clean || 0) >= 10; } },
      { id: 'all', icon: '🏆', name: 'All five cars', test: function (r, k) { return k.won() >= 30; } },
      { id: 'daily', icon: '📅', name: 'Five jobs of the day', test: function (r, k) { return k.save.dailies >= 5; } }
    ],
    home: function () { g = null; dirty = true; puffs = []; words = []; smoke = []; rev = 0; job = homeCar(); },
    start: function (r, wait) {
      round = r; held = wait;
      var x = r.extra ? r.n - 30 : 0, l = r.daily ? [90, 0, 0] : LEVELS[r.n - 1];
      g = R.create({ n: r.n, extra: x, daily: !!r.daily, seed: r.seed, fuel: l[0], s2: l[1], s3: l[2] });
      job = r.daily ? { car: r.seed % 5, stage: (r.seed >> 4) % 6 } : { car: Math.floor((r.n - 1) / 6), stage: (r.n - 1) % 6 };
      job.on = r.daily ? none().map(function (v, i) { return i < job.stage; }) : stages(job.car).map(function (v, i) { return v && i !== job.stage; });
      secs = 0; view = {}; gone = []; fly = []; puffs = []; words = []; smoke = []; touch = null; armed = false; ended = idle = shake = rev = glow = 0; needle = 0; warned = false; shown = null; dirty = true; tags = g.need.map(function () { return { x: null, y: 0, got: 0 }; });
      hud();
    }
  });
  function homeCar() {
    if (!kit || !kit.save.plays) return { car: 3, stage: 6, on: none().map(function () { return true; }) };
    var n = Math.min(36, kit.next()), car = Math.floor((n - 1) / 6), on = stages(car);
    if (car > 0 && car < 6 && !on.some(Boolean)) { car--; on = stages(car); }      // the last one you finished, until the next has begun
    return { car: car, on: on };
  }
  function hud() { K.text($('fuel'), '⛽ ' + g.fuel); kit.info((round.daily ? '📅 ' : '🔧 ') + g.done + ' / ' + g.need.length); }

  // ---------- where everything goes ----------
  function place() {
    var w = st.w, h = st.h, top = 56; P.w = w; P.h = h;
    if ($('title').classList.contains('show')) {
      var a = $('title').querySelector('h1').getBoundingClientRect().bottom, b = $('playBtn').getBoundingClientRect().top;
      P.tw = Math.min(w * 0.98, (b - a) * 1.75, 640); P.tfloor = b - Math.max(26, (b - a) * 0.13); P.wall = P.tfloor - 34; return;
    }
    var bar = Math.max(60, Math.min(86, h * 0.1)), foot = Math.max(54, Math.min(74, h * 0.085)), W = Math.min(w, 560);
    // a wide window: the car to the left, the workbench as a column to the right
    P.wide = w >= 900; P.left = P.wide ? w - 580 : 0; P.sx = P.wide ? P.left / 2 : w / 2; P.bw = w - P.left; P.bar = bar; P.foot = foot;
    P.cell = Math.floor(Math.min((W - 26) / 5, (h - top - (P.wide ? 0 : 96) - bar - foot - 40) / 5, P.wide ? 104 : 92));
    var rest = h - top - bar - foot - P.cell * 5 - 40, scene = P.wide ? 0 : Math.min(rest, 250); P.sceneB = P.wide ? h : top + scene; P.top = P.wide ? 0 : top + scene;
    var slack = Math.max(0, rest - scene); P.barY = (P.wide ? top : P.sceneB) + 12 + bar / 2 + slack * 0.15; P.bx = P.left + (P.bw - P.cell * 5) / 2; P.by = P.barY + bar / 2 + 11 + slack * 0.2; P.footY = P.by + P.cell * 5 + 12 + foot / 2 + slack * 0.2;
    P.floor = P.wide ? h * 0.66 : P.sceneB - Math.min(30, scene * 0.16); P.cw = P.wide ? Math.min(P.left * 0.88, 640) : Math.min(W * 0.84, scene * 2.0, 430); P.ground = P.floor + (P.wide ? 44 : 12); P.size = P.cell * 0.95;
    P.W = Math.min(P.bw, P.cell * 5 + 40); P.x0 = P.left + (P.bw - P.W) / 2;
    P.dialW = Math.min(bar * 1.42, P.W * 0.3); P.dial = { x: P.x0 + P.dialW * 0.56, y: P.barY }; P.tagW = Math.min(bar * 0.8, (P.W - P.dialW - 20) / 3); P.tagX = P.x0 + P.W - 14 - P.tagW * 3.08;
    P.mag = { x: P.bx + P.cell * 4.5, y: P.footY, r: foot * 0.62 }; P.next = { x: P.bx + P.cell * 0.5, y: P.footY };
  }
  st.onfit = function () { dirty = true; K.dropPics(); };
  function cx(i) { return P.bx + (i % N + 0.5) * P.cell; }
  function cy(i) { return P.by + (Math.floor(i / N) + 0.5) * P.cell; }
  function cellAt(x, y) { var a = Math.floor((x - P.bx) / P.cell), b = Math.floor((y - P.by) / P.cell); return a >= 0 && a < N && b >= 0 && b < N ? b * N + a : -1; }

  // ---------- moves ----------
  function word(t, x, y, color, size) { words.push({ t: t, x: x, y: y, a: 0, color: color || '#fff', size: size || 28 }); }
  function busy() { return !g || held || g.over || ended || kit.busy(); }
  function swipe(dir) {
    if (busy()) return;
    armed = false; idle = 0;
    var s = R.swipe(g, dir), d = R.DIRS[dir];
    if (!s) { K.sfx('no'); K.buzz(12); g.cells.forEach(function (q) { if (q && view[q.id] && !q.rust && q.k !== 'vice') { view[q.id].x += d[0] * 7; view[q.id].y += d[1] * 7; } }); check(); return; }
    kit.extra.swipes = Math.min(99, (kit.extra.swipes || 0) + 1);
    K.sfx('slide'); K.buzz(6); shown = d;
    s.merges.forEach(function (m, k) {
      [m.a, m.b].forEach(function (q) { var v = view[q.id] || { x: cx(m.from), y: cy(m.from) }; gone.push({ q: q, x: v.x, y: v.y, tx: cx(m.at), ty: cy(m.at), t: 0 }); delete view[q.id]; });
      view[m.part.id] = { x: cx(m.at), y: cy(m.at), k: 1.3, v: 0, wait: 0.1, boom: true, t: m.part.t, n: s.merges.length };
    });
    if (s.merges.length) setTimeout(function () { K.sfx('merge', Math.pow(1.122, s.merges[0].part.t - 1 + (s.merges.length - 1) * 2)); K.buzz(10 + s.merges.length * 8); }, 90);
    if (s.merges.length > 1) word('×' + s.merges.length, cx(s.merges[0].at), cy(s.merges[0].at) - P.cell * 0.4, '#ffcf4a', 26 + s.merges.length * 4);
    s.taken.forEach(function (o, k) {
      delete view[o.part.id]; tags[o.need].wait = true;
      fly.push({ c: o.part.c, t: o.part.t, x: cx(o.at), y: cy(o.at), a: -0.3 - k * 0.22, need: o.need });
    });
    s.hens.forEach(function (h) { delete view[h.id]; fly.push({ hen: true, x: cx(h.at), y: cy(h.at), a: -0.1 }); word('+1', cx(h.at), cy(h.at) - 24, '#9ff08a', 26); K.sfx('hen'); });
    if (s.came >= 0 && g.cells[s.came]) { var q = g.cells[s.came]; view[q.id] = { x: cx(s.came) + d[0] * -P.cell * -0.0 - d[0] * P.cell * 0.9, y: cy(s.came) - d[1] * P.cell * 0.9, k: 0.4, v: 0, wait: 0.07 }; }
    if (s.tape >= 0 && g.cells[s.tape]) { view[g.cells[s.tape].id] = { x: cx(s.tape), y: cy(s.tape), k: 0, v: 0, wait: 0.2 }; setTimeout(function () { K.sfx('tape'); }, 200); kit.toast('Tape!'); }
    if (g.fuel === 10 && !warned && !g.over) { warned = true; kit.toast('10 swipes left'); K.sfx('low'); }
    hud(); check();
  }
  function check() {
    if (ended) return;
    if (g.over && g.won) { ended = 3; return; }
    if (R.stuck(g)) { ended = 1.5; g.over = true; kit.toast(g.fuel < 1 ? 'Out of fuel' : 'Jammed!'); K.sfx('lose'); return; }
    if (R.jammed(g)) { kit.toast('Use the magnet!'); armed = true; }
  }
  function lift(i) {
    var q = R.lift(g, i); armed = false; if (!q) { K.sfx('no'); return; }
    var v = view[q.id] || { x: cx(i), y: cy(i) }; delete view[q.id];
    fly.push({ up: true, q: q, x: v.x, y: v.y, a: 0 }); K.sfx('magnet'); K.buzz(20); check();
  }
  function finish() {
    var won = g.won, s = R.stars(g), on = job.on.slice(), name = C.list[job.car].name, first = won && !round.daily && !kit.starsOf(round.n), pt = paints()[job.car]; if (won) on[job.stage] = true;
    kit.finish({ won: won, stars: s, secs: secs, points: g.points, best: g.best, left: g.fuel / g.full, magnets: g.magnets,
      title: won ? round.daily ? 'Good as new!' : first && job.stage === 5 ? 'Back on the road!' : 'Nice work!' : 'Out of fuel', pic: won ? pictures(300, 140, function (c) { D.garage(c, 300, 0, 140, 104, job.car, false); D.whole(c, job.car, on, pt, 150, 126, 276, { look: on.every(Boolean) ? 'dog' : on[4] ? 'on' : '' }); }) : null,
      quip: won ? round.daily ? g.points + ' points with ' + g.fuel + ' swipes left.' : name + ' ' + C.WORDS[job.stage] + '. ' + g.fuel + ' ⛽ left' + (s < 3 ? ', ' + (s === 2 ? g.s3 : g.s2) + ' gives ' + (s + 1) + ' stars.' : '.') : 'The car got ' + g.done + ' of ' + g.need.length + ' parts. Keep the big ones in a corner and the small ones moving.' });
  }

  // ---------- input ----------
  var cv = $('stage');
  cv.addEventListener('pointerdown', function (e) {
    if (!g) { titleTap(e.clientX, e.clientY); return; }
    if (busy()) return;
    if (Math.hypot(e.clientX - P.mag.x, e.clientY - P.mag.y) < P.mag.r + 8) { if (!g.magnets) { K.sfx('no'); return; } armed = !armed; K.sfx('slide', 1.5); return; }
    var i = cellAt(e.clientX, e.clientY);
    if (armed && i >= 0 && g.cells[i]) { lift(i); return; }
    touch = { x: e.clientX, y: e.clientY, p: e.pointerId }; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* fine */ }
  });
  cv.addEventListener('pointermove', function (e) {
    if (!touch || e.pointerId !== touch.p) return;
    var x = e.clientX - touch.x, y = e.clientY - touch.y; if (Math.max(Math.abs(x), Math.abs(y)) < 26) return;
    touch = null; swipe(Math.abs(x) > Math.abs(y) ? x > 0 ? 'right' : 'left' : y > 0 ? 'down' : 'up');
  });
  cv.addEventListener('pointerup', function () { touch = null; }); cv.addEventListener('pointercancel', function () { touch = null; });
  window.addEventListener('keydown', function (e) {
    var d = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down' }[e.key];
    if (d && !busy()) { e.preventDefault(); swipe(d); }
  });
  function titleTap(x, y) {      // a tap on a painted car: another colour
    if (Math.abs(x - st.w / 2) > P.tw / 2 || y > P.tfloor + 10 || y < P.tfloor - P.tw * 0.42) return;
    if (!job.on[5]) { rev = 0.8; K.sfx('engine', 1.3, 0.6); return; }
    paints()[job.car] = (paints()[job.car] + 1) % C.PAINTS.length; kit.put(); K.sfx('paint'); rev = 0.5;
    K.burst(puffs, st.w / 2, P.tfloor - P.tw * 0.18, 26, C.PAINTS[paints()[job.car]], 260, 8, 60);
  }

  // ---------- drawing ----------
  function drawSmoke(c, dt) { for (var i = smoke.length - 1; i >= 0; i--) { var s = smoke[i]; s.t += dt / s.l; if (s.t > 1) { smoke.splice(i, 1); continue; } s.x += s.vx * dt; s.y += s.vy * dt; c.globalAlpha = (1 - s.t) * 0.7; A.put(c, D.smoke(60), s.x, s.y, s.s * (0.4 + s.t)); c.globalAlpha = 1; } }
  function exhaust(x, y, hard) { if (smoke.length < 40) smoke.push({ x: x, y: y, vx: -40 - Math.random() * (hard ? 120 : 30), vy: -14 - Math.random() * 24, t: 0, l: 1 + Math.random() * 0.6, s: hard ? 1.5 : 0.7 }); }
  function drawTitle(c, dt, time) {
    if (dirty) { place(); st.still(function (b) { D.garage(b, st.w, 0, st.h, P.wall, job.car, true); }); dirty = false; }
    st.paint(); if (rev > 0) rev -= dt;
    var x = st.w / 2, y = P.tfloor, w = P.tw, on = job.on, full = on.every(Boolean), run = on[1] && on[0], pt = paints()[job.car], up = run ? Math.sin(time * (rev > 0 ? 60 : 34)) * (rev > 0 ? 1.8 : 0.6) : 0;
    if (st.w > 1000) [[-1, 1, 3], [1, 4, 2]].forEach(function (s) { var d = !kit.save.plays || kit.starsOf(s[1] * 6 + 6) ? none().map(function () { return true; }) : stages(s[1]); if (s[1] !== job.car) D.whole(c, s[1], d, paints()[s[1]], x + s[0] * (w * 0.5 + 220), y - 18, 360); });
    if (on[4]) { c.globalAlpha = 0.5 + Math.sin(time * 3) * 0.05; A.put(c, A.glow(150, 'rgba(255,240,180,.9)'), x + C.list[job.car].nose[0] * w / 400, y + C.list[job.car].nose[1] * w / 400, w / 400); c.globalAlpha = 1; }
    if (run && Math.random() < dt * (rev > 0 ? 40 : 5)) exhaust(x - w * 0.42, y - w * 0.09, rev > 0);
    drawSmoke(c, dt);
    D.whole(c, job.car, on, pt, x, y, w, { up: up, look: full ? 'dog' : on[4] ? 'on' : '' });
    if (!full) A.put(c, D.dog(w * 0.19, time % 5 > 3.4), x + w * 0.4, y - w * 0.055 + Math.sin(time * 2) * 1.5);
    K.puffs(c, puffs, dt);
  }
  function drawScene(c, dt, time) {
    c.save(); c.beginPath(); c.rect(0, 0, P.left || st.w, P.sceneB); c.clip();
    if (shake > 0) shake -= dt; if (rev > 0) rev -= dt;
    var x = P.sx, on = job.on.slice(), pt = paints()[job.car], run = rev > 0 && on[1]; if (glow > 0) on[job.stage] = true;
    if (rev > 0 && Math.random() < dt * 30) exhaust(x - P.cw * 0.42, P.ground - 14, true);
    drawSmoke(c, dt);
    var up = shake > 0 ? Math.sin(shake * 60) * 4 * shake / 0.3 : run ? Math.sin(time * 60) * 1.4 : 0, full = on.every(Boolean);
    D.whole(c, job.car, on, pt, x, P.ground, P.cw, { up: up, look: full && glow > 0 ? 'dog' : on[4] ? 'on' : '' });
    if (!(full && glow > 0)) A.put(c, D.dog(Math.min(74, P.cw * 0.2), glow > 0 || rev > 0 || fly.length > 0), x + P.cw * 0.5 + (P.wide ? -20 : 6), (P.wide ? P.ground + 34 : P.sceneB) - Math.min(74, P.cw * 0.2) * 0.36 + Math.sin(time * 2) * 1.2);
    c.restore();
  }
  function drawBar(c, dt, time) {
    var d = P.dial, k = P.dialW / 120, i, f = g.fuel / g.full; needle += (f - needle) * Math.min(1, dt * 5);
    A.put(c, D.dial(P.dialW / 1.2), d.x, d.y);
    var oy = d.y + 34 * k, a = Math.PI * (1 + Math.max(0, Math.min(1, needle))) + (f < 0.12 ? Math.sin(time * 30) * 0.02 : 0);
    if (!round.daily) [g.s2, g.s3].forEach(function (s) { var b = Math.PI * (1 + s / g.full); A.put(c, D.star(24 * Math.max(0.8, k), g.fuel >= s), d.x + Math.cos(b) * 45 * k, oy + Math.sin(b) * 45 * k); });
    c.strokeStyle = '#e8362c'; c.lineWidth = 4 * k; c.lineCap = 'round'; c.beginPath(); c.moveTo(d.x, oy); c.lineTo(d.x + Math.cos(a) * 34 * k, oy + Math.sin(a) * 34 * k); c.stroke(); K.disc(c, d.x, oy, 6 * k, T.INK);
    // what the car wants now
    var slot = 0;
    g.need.forEach(function (q, i) {
      var t = tags[i]; if (q.done && !t.wait) { if (t.got > 0) t.got -= dt; else return; }
      if (!q.done && slot >= R.SHOWN) return;
      if (slot >= R.SHOWN && !t.wait) return;
      var tx = P.tagX + slot * P.tagW * 1.05 + P.tagW * 0.45, ty = P.barY + 2; if (t.x === null) { t.x = st.w + 60; }
      if (!(q.done && !t.wait)) { t.x += (tx - t.x) * Math.min(1, dt * 9); slot++; }
      t.px = t.x; t.py = ty;
      var near = !q.done && g.cells.some(function (b) { return b && b.k === 'part' && b.c === q.c && b.t === q.t - 1; }), out = q.done && !t.wait ? 1 - t.got / 0.5 : 0;
      c.globalAlpha = 1 - out; A.put(c, D.tag(P.tagW / 0.95, near ? 'near' : ''), t.x, ty - out * 30, 1, Math.sin(time * 1.6 + i) * 0.04); A.put(c, D.part(q.c, q.t, P.tagW * 0.78), t.x, ty + P.tagW * 0.1 - out * 30, 1); c.globalAlpha = 1;
    });
    var more = g.need.filter(function (q) { return !q.done; }).length - R.SHOWN; if (more > 0) A.put(c, A.word('+' + more, 17, '#fff4dc', '#3a2014'), P.tagX + 2.98 * P.tagW, P.barY + P.tagW * 0.6);
  }
  function drawCell(c, q, x, y, k, rot, time) {
    if (q.k === 'part') A.put(c, D.tile(q.c, q.t, P.size, q.rust), x, y, k, rot);
    else A.put(c, D.thing(q.k, P.size * 0.92), x, y + (q.k === 'hen' ? Math.sin(time * 5) * 1.5 : 0), k, rot);
  }
  function drawBoard(c, dt, time) {
    var i, q, v;
    if (armed) { c.strokeStyle = 'rgba(255,90,70,' + (0.6 + Math.sin(time * 8) * 0.3) + ')'; c.lineWidth = 5; K.box(c, P.bx - 5, P.by - 5, P.cell * 5 + 10, P.cell * 5 + 10, 20); c.stroke(); }
    c.save(); c.beginPath(); c.rect(P.bx - 3, P.by - 3, P.cell * 5 + 6, P.cell * 5 + 6); c.clip();
    for (i = gone.length - 1; i >= 0; i--) { var o = gone[i]; o.t += dt / 0.1; if (o.t >= 1) { gone.splice(i, 1); continue; } drawCell(c, o.q, o.x + (o.tx - o.x) * o.t, o.y + (o.ty - o.y) * o.t, 1, 0, time); }
    for (i = 0; i < N * N; i++) {
      q = g.cells[i]; if (!q) continue;
      v = view[q.id] || (view[q.id] = { x: cx(i), y: cy(i), k: 0, v: 0, wait: i * 0.02 });
      if (v.wait > 0) { v.wait -= dt; if (v.wait <= 0 && v.boom) { v.boom = false; K.burst(puffs, v.x, v.y, 6 + v.t * 3, ['#ffe27a', '#fff', T.TINT[q.c || 0][0]], 130 + v.t * 25, 4, 240); } continue; }
      var m = Math.min(1, dt * 26); v.x += (cx(i) - v.x) * m; v.y += (cy(i) - v.y) * m; v.v += (1 - v.k) * 520 * dt; v.v *= Math.max(0, 1 - 22 * dt); v.k += v.v * dt;
      drawCell(c, q, v.x, v.y, v.k * (armed && q.k !== 'vice' ? 0.94 + Math.sin(time * 14 + i) * 0.02 : 1), 0, time);
    }
    c.restore();
    // the next part, and the magnet
    var f = P.foot, n = P.next; R2(c, n.x - f * 0.5, n.y - f * 0.5, f, f, 14, 'rgba(20,14,16,.5)'); if (g.next) A.put(c, D.tile(g.next.c, g.next.t, f * 0.8), n.x, n.y); A.put(c, A.word('NEXT', 13, '#fff4dc', '#3a2014'), n.x + f * 0.5 + 26, n.y);
    var on = g.magnets > 0, mk = armed ? 1.12 + Math.sin(time * 9) * 0.04 : 1; K.disc(c, P.mag.x, P.mag.y + 3, f * 0.5 * mk, 'rgba(0,0,0,.4)'); K.disc(c, P.mag.x, P.mag.y, f * 0.5 * mk, armed ? '#ffcf4a' : on ? '#3a4458' : '#4a3a34'); c.globalAlpha = on ? 1 : 0.4; A.put(c, D.thing('magnet', f * 0.66), P.mag.x, P.mag.y, mk); c.globalAlpha = 1; K.disc(c, P.mag.x + f * 0.38, P.mag.y - f * 0.34, 11, on ? '#ff5a3c' : '#6d7789'); A.put(c, A.word(g.magnets, 14, '#fff', 'none'), P.mag.x + f * 0.38, P.mag.y - f * 0.34);
  }
  function R2(c, x, y, w, h, r, fill) { K.box(c, x, y, w, h, r); c.fillStyle = fill; c.fill(); }
  function drawFly(c, dt, time) {
    for (var i = fly.length - 1; i >= 0; i--) {
      var o = fly[i]; o.a += dt * (o.hen ? 1.1 : o.up ? 1.6 : 1.7);
      if (o.hen) { if (o.a > 1) { fly.splice(i, 1); continue; } var e = Math.max(0, o.a); A.put(c, D.thing(Math.sin(time * 40) > 0 ? 'henup' : 'hen', P.size), o.x + e * st.w * 0.5, o.y - e * st.h * 0.7 + Math.sin(e * 20) * 12, 1, 0.2); if (Math.random() < 0.4) K.burst(puffs, o.x + e * st.w * 0.5, o.y - e * st.h * 0.7, 1, ['#fff8ea'], 40, 4, 60); continue; }
      if (o.up) { if (o.a > 1) { fly.splice(i, 1); continue; } var q = Math.max(0, o.a), y = o.y - K.ease(q, 0.25, 1) * (o.y + 90); c.strokeStyle = '#5b6474'; c.lineWidth = 4; c.beginPath(); c.moveTo(o.x, 0); c.lineTo(o.x, y - P.cell * 0.9); c.stroke(); drawCell(c, o.q, o.x, y, 1, Math.sin(time * 9) * 0.1, time); A.put(c, D.thing('magnet', P.cell * 0.8), o.x, y - P.cell * 0.72); continue; }
      if (o.a < 0) { drawCell(c, { k: 'part', c: o.c, t: o.t }, o.x, o.y, 1 + (o.a > -0.2 ? (o.a + 0.2) * 1.2 : 0), 0, time); continue; }
      if (o.a >= 1) {
        fly.splice(i, 1); tags[o.need].wait = false; tags[o.need].got = 0.5; shake = 0.3; K.sfx('fit', 0.94 + g.done * 0.02); K.buzz([12, 30, 12, 30, 12]);
        K.burst(puffs, o.ex, o.ey, 18, ['#ffe27a', '#fff', '#ff9a4a'], 230, 5, 380);
        if (g.won && !fly.some(function (f) { return f.need !== undefined; })) { ended = 2.3; glow = 9; rev = job.on[1] || job.stage === 1 ? 2.2 : 0; K.sfx('engine', 1, rev ? 1 : 0.01); K.sfx('win'); K.burst(puffs, P.sx, P.ground - 50, 46, ['#ffe27a', '#fff', '#ff7a2c', '#5cc4f5'], 340, 7, 240); }
        continue;
      }
      if (o.ex === undefined) { var hd = C.list[job.car], k = P.cw / 400, s = [hd.wheels[o.need % 2], hd.hood, hd.nose, hd.seat][o.c]; o.ex = P.sx + s[0] * k; o.ey = P.ground + (o.c ? s[1] : -s[1]) * k; }
      var m = K.ease(o.a, 0, 1), sz = 1.12 - m * 0.62; A.put(c, D.part(o.c, o.t, P.size), o.x + (o.ex - o.x) * m, o.y + (o.ey - o.y) * m - Math.sin(m * 3.14) * 50, sz, m * 6.28);
    }
  }
  function help(c, dt, time) {      // the hand swipes the way that brings two alike together
    if (round.n > 3 || round.daily || (kit.extra.swipes || 0) > (round.n === 3 ? 99 : 14)) return; idle += dt; if (idle < (round.n === 1 ? 0.8 : round.n === 3 && !g.swipes ? 0.8 : 4)) return;
    var best = '', n = 0; ['left', 'right', 'down', 'up'].forEach(function (d) { var s = R.slide(g.cells, d); if (s && s.merges.length + 0.1 > n) { if (s.merges.length + 0.1 > n + 0.05 || !best) { n = s.merges.length + 0.1; best = d; } } }); if (!best) return;
    var d = R.DIRS[best], t = (time * 0.62) % 1, m = K.ease(t, 0.25, 0.7) - 0.5, x = P.bx + P.cell * 2.5 + d[0] * m * P.cell * 2.6, y = P.by + P.cell * 2.5 + d[1] * m * P.cell * 2.6;
    if (t < 0.85) K.hand(c, x, y, 92, t > 0.18 && t < 0.74 ? 1 : 0);
  }
  function frame(c, dt, time) {
    if (dirty) { place(); st.still(function (b) { b.fillStyle = '#14161c'; b.fillRect(0, 0, st.w, st.h); D.garage(b, P.left || st.w, 0, P.sceneB, P.floor, job.car, P.wide); D.bench(b, P); }); dirty = false; }
    if (!held && !g.over && !kit.busy()) secs += dt;
    st.paint(); drawScene(c, dt, time); drawBar(c, dt, time);
    if (!held || !kit.busy()) drawBoard(c, dt, time);
    drawFly(c, dt, time); K.puffs(c, puffs, dt);
    for (var i = words.length - 1; i >= 0; i--) { var w = words[i]; w.a += dt; if (w.a > 0.9) { words.splice(i, 1); continue; } c.globalAlpha = Math.min(1, (0.9 - w.a) * 3); A.put(c, A.word(w.t, w.size, w.color), Math.max(50, Math.min(st.w - 50, w.x)), w.y - w.a * 40, 0.6 + 0.4 * Math.min(1, w.a * 9)); c.globalAlpha = 1; }
    if (!held && !busy()) help(c, dt, time);
    if (ended > 0) { ended -= dt; if (ended <= 0) { finish(); ended = -1; } }
  }
  var loop = K.loop(function (dt, time) { if (g) frame(st.ctx, dt, time); else drawTitle(st.ctx, dt, time); }, st);
  st.fit(); kit.home(); loop.start();
  window.__game = { state: function () { return g; }, swipe: swipe, places: function () { return P; }, kit: kit };
})();
