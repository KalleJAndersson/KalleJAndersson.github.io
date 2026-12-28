/* Sloth in a Hurry: screens, input and drawing. Rules in rules.js, looks in draw.js, the frame in shared/endless.js. */
(function () {
  'use strict';
  var R = window.Rules, K = window.PlayKit, A = window.Art, D = window.Draw, $ = function (id) { return document.getElementById(id); };
  var TOP = -5.2, TALL = 20.6;      // the part of the jungle that is seen, up and down
  var st = K.stage($('stage')), g = R.newGame(4), mode = 'title', u = 30, cam = 0, time = 0, acc = 0, shake = 0, zoneNow = 0, zoneOld = 0, fade = 1, fx = EndlessKit.fx(), glee = 0, eek = 0, trail = [], hint = false, auto = R.rng(9), n = 0, lid = 0, bite = 0;
  K.sounds({
    grab: [['triangle', 260, 380, 0.07, 0.16]], go: [['sine', 320, 620, 0.12, 0.14]], perfect: [['triangle', 523, 784, 0.12, 0.2], ['triangle', 1047, 1319, 0.14, 0.12, 0.06]], broken: [['triangle', 330, 200, 0.18, 0.14]], skim: [['sawtooth', 700, 1500, 0.16, 0.05], ['sine', 500, 1200, 0.18, 0.12]],
    berry: [['sine', 700, 1300, 0.09, 0.16]], hippo: [['sine', 130, 420, 0.22, 0.3], ['triangle', 420, 840, 0.14, 0.12, 0.12]], snap: [['square', 240, 60, 0.12, 0.14]], sting: [['sawtooth', 320, 200, 0.3, 0.12]], skip: [['triangle', 660, 660, 0.08, 0.16], ['triangle', 990, 990, 0.14, 0.16, 0.08]],
    yawn: [['sine', 420, 180, 0.7, 0.12]], zone: [['triangle', 523, 523, 0.12, 0.16], ['triangle', 659, 659, 0.12, 0.16, 0.11], ['triangle', 784, 784, 0.26, 0.16, 0.22]], splash: [['sawtooth', 900, 90, 0.35, 0.1], ['sine', 240, 60, 0.4, 0.2]], chomp: [['square', 160, 60, 0.12, 0.2]], snore: [['sawtooth', 70, 95, 0.6, 0.12], ['sine', 500, 900, 0.5, 0.06, 0.6]]
  });
  var kit = EndlessKit.create({
    hud: '<span id="combo">×1</span><span id="sleep" aria-label="How sleepy the sloth is"><canvas id="lids" width="64" height="64"></canvas><i><b id="bar"></b></i></span>', dailyLabel: 'Jungle of the day',
    badges: [
      { id: 'm150', icon: '🌅', name: 'Swing into the evening', test: function () { return g.dist >= R.ZONE; } },
      { id: 'x10', icon: '🔥', name: 'Reach ×10', test: function () { return g.best >= 10; } },
      { id: 'skim10', icon: '💦', name: 'Skim the river 10 times in one round', test: function () { return g.skims >= 10; } },
      { id: 'hippo', icon: '🦛', name: 'Bounce on a hippo', test: function () { return g.hops > 0; } },
      { id: 'm750', icon: '🌍', name: 'See all five jungles', test: function () { return g.dist >= R.ZONE * 5; } },
      { id: 'k25', icon: '👑', name: 'Score 25,000', test: function (r) { return r.score >= 25000; } }
    ],
    start: function (round) { g = R.newGame(round.seed); mode = 'play'; clear(); hint = kit.once('swing'); },
    home: function () { mode = 'title'; g = R.newGame(4); clear(); }
  });
  function clear() { fx.clear(); trail = []; shake = glee = eek = lid = bite = 0; zoneNow = zoneOld = 0; fade = 1; cam = g.x - ahead(); acc = 0; }
  // Vines come into view equally far ahead on every screen (SEEN, what a phone shows). A wide screen has the sloth further in.
  var SEEN = 8.8;
  function ahead() { return Math.max(Math.min(st.w / u * 0.24, 7), Math.min(st.w / u * 0.6, st.w / u - SEEN - 2)); }
  function clear(x) { return FairPlay.fade(x - g.x, SEEN, 1.6); }
  st.onfit = function () { u = st.h / TALL; cam = g.x - ahead(); K.dropPics(); warm(); if (kit) lids(true); };
  function warm() {
    var list = ['swing', 'fly', 'eek', 'sleepy', 'nap'].map(function (m) { return function () { D.sloth(m, u * 2.7); }; });
    list.push(function () { D.monkey(u * 1.5); D.croc(u * 2.2); D.bees(u * 1.75, 0); D.bees(u * 1.75, 1); }, function () { D.hippo(u * 1.62, 0); D.hippo(u * 1.62, 1); D.berry(u * 1.5); });
    D.ZONES.forEach(function (z, i) { list.push(function () { D.sky(i, st.w, st.h); }, function () { D.strip(i, 0); }, function () { D.strip(i, 1); }, function () { D.roof(i); }, function () { D.bank(i); }, function () { D.knot('vine', i, u * 1.05); D.knot('dry', i, u * 1.05); }); }); EndlessKit.warm(list);
  }

  // ---------- hold to hang on, let go to fly ----------
  var cv = $('stage'), pid = null;
  function down() { if (mode !== 'play') return; if (!g.started) { R.begin(g); return; } R.press(g); }
  function up() { if (mode !== 'play' || !g.started) return; var had = g.on; R.release(g); if (had) glee = 0.7; }
  cv.addEventListener('pointerdown', function (e) { if (pid !== null || e.button > 0) return; pid = e.pointerId; down(); });
  function lift(e) { if (e.pointerId !== pid) return; pid = null; up(); }
  window.addEventListener('pointerup', lift); window.addEventListener('pointercancel', lift);
  window.addEventListener('keydown', function (e) { if (mode !== 'play' || e.key !== ' ' && e.key !== 'ArrowUp') return; e.preventDefault(); if (!e.repeat) down(); });
  window.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'ArrowUp') up(); });

  function X(x) { return (x - cam) * u; } function Y(y) { return (y - TOP) * u; }
  function events() {
    g.events.splice(0).forEach(function (e) {
      var x = X(e.x === undefined ? g.x : e.x), y = Y(e.y === undefined ? g.y : e.y), quiet = mode === 'title', s = quiet ? function () { /* the title is silent */ } : K.sfx;
      if (e.type === 'points' && !quiet) fx.word((e.word === 'skip' ? 'Skip! +' : e.word === 'skim' ? 'Splash! +' : '+') + e.points.toLocaleString('en'), x, y - (e.word ? 14 : 0), !!e.word);
      if (e.type === 'grab') { s('grab'); fx.burst(X(e.x), Y(e.y), 4, D.zone(zoneNow).near, 80, 4, 200); }
      if (e.type === 'release') { s(e.q === 2 ? 'perfect' : 'go', e.q === 2 ? 0.8 + Math.min(e.combo, 24) * 0.035 : 1); if (e.q === 2) { fx.ring(x, y, u * 1.1, '#ffe27a'); fx.burst(x, y, 12, ['#ffe27a', '#fff', '#8fe07a'], 210, 4, 0); pop(); K.buzz(12); if (hint && g.perfects > 1) { hint = false; kit.once('swing', true); } } }
      if (e.type === 'broken' || e.type === 'snap' || e.type === 'sting') { s(e.type === 'broken' ? 'broken' : e.type); if (e.type !== 'broken') { eek = 0.8; shake = 0.5; K.buzz(quiet ? 0 : 40); fx.burst(x, y, 10, e.type === 'snap' ? ['#b08a60', '#7a5a3e'] : ['#ffd23f', '#2b2430'], 170, 4, 300); } }
      if (e.type === 'skip') s('skip');
      if (e.type === 'skim') { s('skim'); fx.burst(x, Y(R.WATER), 16, ['#fff', '#bfefff'], 230, 4, 520); }
      if (e.type === 'berry') { s('berry'); fx.burst(x, y, 7, ['#ee4b4b', '#fff'], 130, 3, 60); }
      if (e.type === 'hippo') { s('hippo'); glee = 0.8; fx.burst(x, Y(R.WATER), 14, ['#fff', '#bfefff'], 230, 4, 520); }
      if (e.type === 'zone') { zoneOld = zoneNow; zoneNow = e.n; fade = 0; s('zone'); }
      if (e.type === 'over' && mode === 'play') over(e.why);
    });
  }
  function pop() { var m = $('combo'); m.classList.remove('up'); void m.offsetWidth; m.classList.add('up'); }
  function over(why) {
    mode = 'over'; shake = why === 'splash' ? 0.7 : 0; K.buzz(90); bite = 0.001;
    if (why === 'splash') { K.sfx('splash'); fx.burst(X(g.x), Y(R.WATER), 34, ['#fff', '#bfefff', '#8fd6e8'], 330, 5, 560); setTimeout(function () { K.sfx('chomp'); }, 420); } else K.sfx('snore');
    var c = document.createElement('canvas'), q = c.getContext('2d'); c.width = 520; c.height = 230; c.style.width = '260px'; q.scale(2, 2);
    q.drawImage(D.sky(zoneNow, st.w, st.h), 0, 0, 260, 150); q.drawImage(D.strip(zoneNow, 1), 200, 200, 700, 300, 0, 0, 260, 112); q.fillStyle = D.zone(zoneNow).water[0]; q.fillRect(0, 88, 260, 30);
    if (why === 'splash') { A.put(q, D.croc(62), 166, 74, 1); A.put(q, D.sloth('eek', 86), 88, 56, 1, -0.2); } else { A.put(q, D.sloth('nap', 100), 130, 58, 1, 0.1); [0, 1, 2].forEach(function (i) { A.put(q, A.word('z', 18 + i * 5, '#fff', '#2b4a5e'), 172 + i * 18, 44 - i * 14, 1); }); }
    kit.finish({ score: g.score, title: why === 'splash' ? 'Splash!' : 'Zzz…', quip: g.dist.toLocaleString('en') + ' m · best ×' + g.best + ' · ' + (g.perfects === 1 ? '1 perfect jump' : g.perfects + ' perfect jumps'), pic: c, wait: 1300 });
  }
  var lidNow = -1;
  function lids(force) {       // the little face next to the bar
    var k = g.sleep > 0.9 ? 2 : g.sleep > 0.6 ? 1 : 0; if (k === lidNow && !force) return; lidNow = k;
    var c = $('lids').getContext('2d'), p = D.sloth(['swing', 'sleepy', 'nap'][k], 100); c.clearRect(0, 0, 64, 64); c.drawImage(p, p.width * 0.29, p.height * 0.23, p.width * 0.42, p.height * 0.42, 0, 0, 64, 64);
    $('sleep').className = k === 2 ? 'gone' : k ? 'tired' : ''; if (k && mode === 'play') K.sfx('yawn', k === 2 ? 0.8 : 1);
  }

  // ---------- every frame ----------
  function frame(dt) {
    time += dt; shake = Math.max(0, shake - dt * 2.4); glee = Math.max(0, glee - dt); eek = Math.max(0, eek - dt); fade = Math.min(1, fade + dt * 0.7);
    if (mode !== 'over') {
      acc += dt;
      while (acc >= R.STEP) { if (mode === 'title' && n++ % 4 === 0) R.bot(g, 0.97, auto); R.step(g, R.STEP); acc -= R.STEP; if (mode === 'title' && (g.over || g.dist > 700)) { g = R.newGame(n); clear(); } }
      events();
    } else bite += dt;
    if (mode === 'play') { kit.score(g.score); K.text($('combo'), '×' + g.combo); $('bar').style.transform = 'scaleX(' + (1 - g.sleep).toFixed(3) + ')'; lids(); }
    var was = cam, to = g.x - ahead(); cam += (to - cam) * Math.min(1, dt * 9); fx.shift(-(cam - was) * u, 0);
    lid += ((mode === 'title' ? 0 : g.why === 'asleep' ? 1 : Math.max(0, g.sleep - 0.62) / 0.38 * 0.5) - lid) * Math.min(1, dt * 6);
    draw(dt);
  }
  function roll(c, p, y, h, speed, over) { var k = h / over, l = D.LONG * k, o = -((((cam * u * speed) % l) + l) % l); for (; o < st.w; o += l) c.drawImage(p, o, y, l + 1, h); }
  function land(c, z) {
    c.drawImage(D.sky(z, st.w, st.h), 0, 0, st.w, st.h); roll(c, D.strip(z, 0), Y(1.4), 11 * u, 0.12, 500); roll(c, D.strip(z, 1), Y(-5.4), 18.6 * u, 0.38, 500);
    c.drawImage(D.water(z, 60), 0, Y(R.WATER - 0.25), st.w, st.h - Y(R.WATER - 0.25));
  }
  function draw(dt) {
    var c = st.ctx, Z = D.zone(zoneNow), i, o, k, x, y;
    c.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
    if (fade < 1) { land(c, zoneOld); c.globalAlpha = fade; } land(c, zoneNow); c.globalAlpha = 1;
    if (shake > 0 && !K.calm) c.setTransform(st.dpr, 0, 0, st.dpr, Math.sin(time * 71) * shake * 6 * st.dpr, Math.cos(time * 63) * shake * 6 * st.dpr);
    // the river
    c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = u * 0.09; c.beginPath();
    for (i = 0; i < 26; i++) { y = R.WATER + 0.05 + (i % 6) * 0.42; k = i * 1.7 + A.rnd(i) * 2; x = ((k - cam * (1 + (i % 6) * 0.06) + Math.sin(time + i) * 0.2) % 44 + 44) % 44; if (x * u < st.w + 60) { c.moveTo(x * u, Y(y)); c.lineTo(x * u + u * (0.5 + A.rnd(i + 8) * 0.9), Y(y)); } } c.stroke();
    var first = Math.floor(cam / 5); for (i = first; i < first + st.w / u / 5 + 2; i++) if (A.rnd(i + 0.5) < 0.6) A.put(c, D.lily(zoneNow, A.rnd(i) < 0.4 ? 1 : 0), X(i * 5 + A.rnd(i + 90) * 3), Y(R.WATER + 0.6 + A.rnd(i + 40) * 0.9 + Math.sin(time * 1.6 + i) * 0.04), u / 48);
    if (Z.night) for (i = 0; i < 16; i++) { x = (((A.rnd(i) * 30 - cam * 0.7 + Math.sin(time * 0.6 + i)) % 30) + 30) % 30; k = 0.5 + 0.5 * Math.sin(time * 2 + i * 1.9); c.globalAlpha = k; A.put(c, A.glow(18, 'rgba(255,240,150,.95)'), x * u, Y(3 + A.rnd(i + 60) * 8 + Math.cos(time * 0.7 + i)), 1); } c.globalAlpha = 1;
    things(c); vines(c, dt);
    runner(c, dt);
    roll(c, D.roof(zoneNow), Y(-5.2) - 6, 4.4 * u, 1.25, 250);
    if (Z.rain) { c.strokeStyle = 'rgba(235,250,255,.4)'; c.lineWidth = 2; c.beginPath(); for (i = 0; i < 40; i++) { x = ((A.rnd(i) * 1.3 * st.w - cam * u * 0.8 - time * 90) % (st.w + 80) + st.w + 80) % (st.w + 80); y = (A.rnd(i + 77) + time * (1 + A.rnd(i + 5) * 0.5)) % 1 * st.h; c.moveTo(x, y); c.lineTo(x - 5, y + 19); } c.stroke(); }
    roll(c, D.bank(zoneNow), st.h - 2.3 * u, 2.4 * u, 1.45, 150);
    fx.draw(c, dt);
    if (mode === 'play') helper(c);
    if (mode === 'title') { c.fillStyle = 'rgba(10,40,45,.14)'; c.fillRect(-9, -9, st.w + 18, st.h + 18); }
    if (lid > 0.01) lidsOver(c);
  }
  // Heavy eyelids close over the whole picture.
  function lidsOver(c) { var h = st.h * 0.56 * lid, b = Math.sin(time * 2.2) * st.h * 0.015 * lid; c.fillStyle = 'rgba(38,24,34,.93)'; c.beginPath(); c.moveTo(0, 0); c.lineTo(st.w, 0); c.lineTo(st.w, h * 0.55 + b); c.quadraticCurveTo(st.w / 2, h * 1.35 + b, 0, h * 0.55 + b); c.fill(); c.beginPath(); c.moveTo(0, st.h); c.lineTo(st.w, st.h); c.lineTo(st.w, st.h - h * 0.5 - b); c.quadraticCurveTo(st.w / 2, st.h - h * 1.15 - b, 0, st.h - h * 0.5 - b); c.fill(); }
  function rope(c, x0, y0, x1, y1, dry, slack) {
    var mx = (x0 + x1) / 2 + (slack || 0), my = (y0 + y1) / 2; c.lineCap = 'round';
    c.strokeStyle = dry ? '#6e5236' : '#2f6b34'; c.lineWidth = u * 0.24; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my, x1, y1); c.stroke();
    c.strokeStyle = dry ? '#b8935f' : '#7fc65c'; c.lineWidth = u * 0.12; c.stroke();
  }
  function vines(c) {
    var aim = !g.on && g.started && mode === 'play' ? R.next(g) : null;
    g.vines.forEach(function (v) {
      var x = X(v.x), y = Y(v.y), dry = v.kind === 'dry', mine = g.on === v, k; if (x < -u * 4 || x > st.w + u * 4 || !clear(v.x)) return; c.globalAlpha = clear(v.x);
      rope(c, x + Math.sin(v.id) * u * 0.6, -10, x, y, dry && v.kind !== 'monkey', Math.sin(time * 0.8 + v.id) * u * 0.1);
      if (v.gone) { A.put(c, D.knot('dry', zoneNow, u * 1.05), x, y, 1); return; }
      if (!mine) {
        var sway = Math.sin(time * 1.5 + v.id * 1.7) * u * 0.3; rope(c, x, y, x + sway, y + u * 2.5, dry, sway * 0.6); D.leaf(c, x + sway * 0.6, y + u * 1.2, u * 0.55, 0.7, dry ? '#c08a3e' : D.zone(zoneNow).near[2]); D.leaf(c, x + sway * 0.8, y + u * 1.8, u * 0.5, 2.5, dry ? '#c08a3e' : D.zone(zoneNow).near[2]);
        if (aim === v) { c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 3.5; c.beginPath(); c.arc(x, y, u * (0.62 + 0.08 * Math.sin(time * 9)), 0, 7); c.stroke(); }
      } else {
        // where it is perfect to let go
        k = R.quality(g) === 2; c.strokeStyle = k ? 'rgba(255,226,122,.98)' : 'rgba(255,255,255,.42)'; c.lineWidth = u * (k ? 0.42 : 0.28); c.lineCap = 'round'; c.beginPath(); c.arc(x, y, (g.len + 0.1) * u, Math.PI / 2 - R.PERFECT[1], Math.PI / 2 - R.PERFECT[0]); c.stroke();
        var jit = dry && v.t > 0.4 ? Math.sin(time * 60) * 2.5 * v.t : 0; rope(c, x + jit, y, X(g.x) - Math.sin(-g.a) * u * 0.62, Y(g.y) - Math.cos(g.a) * u * 0.62, dry);
      }
      if (v.kind === 'monkey') A.put(c, D.monkey(u * 1.5), x, y + u * 0.35, 1, Math.sin(g.t * 1.1 + (v.phase || 0)) * 0.12); else A.put(c, D.knot(v.kind, zoneNow, u * 1.05), x, y, 1);
    });
    c.globalAlpha = 1;
  }
  function things(c) {
    g.things.forEach(function (o, i) {
      var x = X(o.x), y = Y(o.y + (o.y0 || 0)); if (x < -u * 3 || x > st.w + u * 3 || clear(o.x) < 0.5) return;
      if (o.kind === 'berry') A.put(c, D.berry(u * 1.5), x, y + Math.sin(time * 3 + o.x) * u * 0.07, 1);
      if (o.kind === 'hippo') { var dip = o.dip ? Math.max(0, 1 - (g.t - o.dip) * 2.4) : 0; A.put(c, D.hippo(u * 1.62, dip > 0.05 ? 1 : 0), x, y + u * (0.08 + dip * 0.5 + Math.sin(time * 1.5 + i) * 0.05), 1); }
      if (o.kind === 'bees') A.put(c, D.bees(u * 1.75, Math.floor(time * 16) % 2), x, y, 1, Math.sin(time * 2) * 0.08);
    });
  }
  function runner(c, dt) {
    var x = X(g.x), y = Y(g.y), v = Math.hypot(g.vx, g.vy), i, q;
    if (mode !== 'over' && g.started && v > 11 && !g.on) trail.push({ x: g.x, y: g.y, t: 0 });
    for (i = trail.length - 1; i >= 0; i--) { q = trail[i]; q.t += dt * 3; if (q.t >= 1) { trail.splice(i, 1); continue; } c.globalAlpha = (1 - q.t) * 0.3; K.disc(c, X(q.x), Y(q.y), u * 0.5 * (1 - q.t * 0.7), g.combo > 9 ? '#ffb347' : g.combo > 4 ? '#ffe27a' : '#fff'); } c.globalAlpha = 1;
    if (mode === 'over' && g.why === 'splash') { if (bite < 0.4) { A.put(c, D.sloth('eek', u * 2.7), x, y + bite * u * 5, 1, g.a); } k(); return; }
    if (g.on && mode !== 'over' && R.quality(g) === 2) A.put(c, A.glow(Math.round(u * 5), 'rgba(255,226,122,.75)'), x, y, 1);
    var mood = mode === 'over' ? 'nap' : eek > 0 ? 'eek' : g.on ? g.sleep > 0.6 ? 'sleepy' : 'swing' : 'fly';
    A.put(c, D.sloth(mood, u * 2.7), x, y + (mode === 'over' ? Math.min(3, bite * bite * 2) * u : 0), 1, mood === 'fly' ? g.a * 0.7 : g.a);
    if (g.sleep > 0.55 && mode !== 'title') for (i = 0; i < 2; i++) { q = (time * 0.6 + i * 0.5) % 1; c.globalAlpha = Math.sin(q * 3.14); A.put(c, A.word('z', u * 0.7, '#fff', '#2b4a5e'), x + u * (0.9 + q * 0.7), y - u * (0.8 + q), 0.7 + q * 0.5); } c.globalAlpha = 1;
    function k() { var up = K.ease(bite, 0.32, 0.5) * (1 - K.ease(bite, 1.2, 1.6)); if (up > 0) A.put(c, D.croc(u * 2.2), x, Y(R.WATER) + u * (1.2 - up * 1.4), 1); }
  }
  // The first swings: a hand presses and holds, and lets go when the sloth is in the bright part of the arc.
  function helper(c) {
    if (g.started && !hint) return;
    var x = st.w * 0.68, y = st.h * 0.66;
    if (!g.started) { var t = time % 1.8; K.hand(c, x, y, 96, t < 1.4 ? K.ease(t, 0.3, 0.5) : 1 - K.ease(t, 1.4, 1.6)); return; }
    K.hand(c, x, y, 96, g.on ? (R.quality(g) === 2 ? 0 : 1) : R.next(g) && g.vy > -2 ? 1 : 0);
  }
  st.fit(); kit.home(); K.loop(frame, st).start();
  window.__game = { game: function () { return g; }, kit: kit, stage: st, mode: function () { return mode; }, bot: function () { R.bot(g, 1, auto); } };
})();
