/* All in One Basket: screens, input and drawing. Rules in rules.js, looks in draw.js, the frame in shared/endless.js. */
(function () {
  'use strict';
  var R = window.Rules, K = window.PlayKit, A = window.Art, D = window.Draw, $ = function (id) { return document.getElementById(id); };
  var st = K.stage($('stage')), fx = EndlessKit.fx(), g = R.newGame(3), mode = 'title', u = 40, bx = 0, cam = 1, time = 0, acc = 0, shake = 0, hint = 0, marks = [], fly = [], wob = 0, wobv = 0, lastX = 4, dance = 0, held = null, COL = ['#ffe27a', '#fff', '#ff9d84', '#c9a9ec', '#7fe0a4'];
  K.sounds({
    hop: [['triangle', 420, 640, 0.06, 0.07]], bump: [['sine', 160, 110, 0.07, 0.12]], egg: [['triangle', 660, 990, 0.09, 0.16]], gold: [['triangle', 880, 1760, 0.2, 0.16], ['sine', 2093, 2637, 0.25, 0.06, 0.1]], corn: [['square', 330, 660, 0.12, 0.05], ['square', 440, 880, 0.16, 0.05, 0.1]],
    sell: [['triangle', 523, 523, 0.09, 0.18], ['triangle', 659, 659, 0.09, 0.18, 0.09], ['triangle', 784, 784, 0.09, 0.18, 0.18], ['triangle', 1047, 1047, 0.34, 0.2, 0.27]], coin: [['sine', 1568, 2093, 0.1, 0.1]],
    ouch: [['square', 700, 300, 0.12, 0.09], ['square', 620, 180, 0.3, 0.09, 0.12], ['sine', 140, 50, 0.2, 0.25]], bell: [['sine', 1175, 1175, 0.16, 0.08], ['sine', 988, 988, 0.16, 0.08, 0.2]], train: [['sawtooth', 90, 60, 0.9, 0.09], ['square', 520, 500, 0.5, 0.04]], honk: [['square', 392, 392, 0.12, 0.045], ['square', 494, 494, 0.12, 0.045]], fox: [['sawtooth', 140, 90, 0.4, 0.09]], heart: [['sine', 660, 1320, 0.3, 0.16]], over: [['triangle', 440, 220, 0.4, 0.2], ['triangle', 330, 110, 0.7, 0.2, 0.3]]
  });
  var kit = EndlessKit.create({
    hud: '<span id="pot"></span><span id="hearts"></span>', dailyLabel: 'Road of the day',
    badges: [
      { id: 'sell1', icon: '🧺', name: 'Sell your first eggs', test: function () { return g.sold > 0; } },
      { id: 'eggs8', icon: '🥚', name: '8 eggs in one basket', test: function () { return g.sold >= 8 && g.most >= 8; } },
      { id: 'gold3', icon: '⭐', name: 'Sell 3 golden eggs in a round', test: function () { return g.goldSold >= 3; } },
      { id: 'farm8', icon: '🚜', name: 'Reach the eighth farm', test: function () { return g.rows[g.far].s >= 8; } },
      { id: 'pay1500', icon: '💰', name: '1,500 points for one basket', test: function () { return g.best >= 1500; } },
      { id: 'k10', icon: '👑', name: 'Score 10,000', test: function (r) { return r.score >= 10000; } }
    ],
    start: function (round) { film(function () { g = R.newGame(round.seed); mode = 'play'; clear(); hint = kit.once('hop') ? 7 : 0; }); },
    home: function () { mode = 'title'; g = R.newGame(3); clear(); }
  });
  function clear() { fx.clear(); marks = []; fly = []; shake = acc = dance = 0; cam = 1; held = null; wob = wobv = 0; lastX = 4; }
  st.onfit = function () {
    u = Math.floor(Math.max(30, Math.min(st.w / 9.3, st.h / (st.h > 600 ? 13.4 : 10.5), 76))); bx = Math.round((st.w - 9 * u) / 2); K.dropPics(); st.still(function (c) { c.fillStyle = '#c9a9ec'; c.fillRect(0, 0, st.w, st.h); }); if (kit) { hearts(true); $('pot').t = null; }
    var l = []; [0, 1, 2, 3].forEach(function (d) { [0, 1, 2].forEach(function (p) { l.push(function () { D.hen(d, p, u); }); }); }); R.CARS.forEach(function (k) { [0, 1, 2, 3].forEach(function (i) { l.push(function () { D.car(k.name, i, k.len, u); }); }); }); [0, 1, 2].forEach(function (i) { l.push(function () { D.train(i, u, 0); }); l.push(function () { D.train(i, u, 1); }); }); l.push(function () { D.fox(0, u); }); l.push(function () { D.stall(u); }); EndlessKit.warm(l);
  };

  // ---------- hands: tap to hop on, swipe to the sides or back; or keys, held down to keep hopping ----------
  function live() { return mode === 'play' && !ShowMe.on; }
  function used() { if (hint && kit.once('hop')) { kit.once('hop', true); hint = Math.min(hint, 2.5); } }
  var tap = null;      // Steer and the rules both count up, right, down, left
  // One stroke is one hop; a long stroke, or one that turns, is more.
  $('stage').addEventListener('pointerdown', function (e) { if (live() && !(e.button > 0)) tap = { id: e.pointerId, went: false, x: e.clientX, y: e.clientY, lx: 0, ly: 0, dir: -1 }; });
  $('stage').addEventListener('pointermove', function (e) { if (tap && tap.id === e.pointerId) { tap.x = e.clientX; tap.y = e.clientY; } });
  Steer($('stage'), function (d) {
    if (tap) { if (d === tap.dir && Math.max(Math.abs(tap.x - tap.lx), Math.abs(tap.y - tap.ly)) < u * 1.5) return; tap.went = true; tap.dir = d; tap.lx = tap.x; tap.ly = tap.y; }
    R.go(g, d); used();
  }, live);
  $('stage').addEventListener('pointerup', function (e) { if (tap && tap.id === e.pointerId && !tap.went && live()) { R.go(g, 0); used(); } tap = null; });
  var KEY = { ArrowUp: 0, w: 0, ' ': 0, ArrowRight: 1, d: 1, ArrowDown: 2, s: 2, ArrowLeft: 3, a: 3 };
  window.addEventListener('keydown', function (e) { var k = KEY[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (k === undefined || !live() || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); if (e.repeat) return; held = { k: k, t: 0.2 }; if (e.key === ' ') { R.go(g, 0); used(); } });
  window.addEventListener('keyup', function (e) { var k = KEY[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (held && held.k === k) held = null; });

  function X(x) { return bx + (x + 0.5) * u; }
  function Y(y) { return st.h * 0.66 - (y - cam) * u; }      // the middle of a row
  function events() {
    var quiet = mode === 'title', s = quiet ? function () { /* the title is silent */ } : K.sfx;
    g.events.splice(0).forEach(function (e) {
      var x = X(e.x || 0), y = Y(e.y || 0);
      if (e.type === 'hop') { s('hop', 1.15 - Math.min(e.weight, 14) * 0.035); wobv += g.face === 1 ? -3 : g.face === 3 ? 3 : 0.6; }
      if (e.type === 'bump') s('bump');
      if (e.type === 'egg' || e.type === 'gold') { s(e.type, e.type === 'egg' ? 0.85 + Math.min(e.n, 16) * 0.05 : 1); fx.ring(x, y, u * 0.6, '#ffe27a'); fx.burst(x, y, e.type === 'gold' ? 16 : 6, ['#ffe27a', '#fff'], 150, 4, 160); if (!quiet) { K.buzz(8); if (e.type === 'gold') fx.word('+3', x, y - u, true); } wobv += 2; }
      if (e.type === 'corn') { s('corn'); if (!quiet) { kit.toast('🌽 Quick feet!'); K.buzz(20); } fx.burst(x, y, 14, ['#ffcf3a', '#fff0a8'], 200, 4, 200); }
      if (e.type === 'sell' && e.n) {
        s('sell'); dance = 1; for (var i = 0; i < Math.min(16, e.n); i++) fly.push({ x: x, y: e.y, gold: i < e.gold, t: -i * 0.05, dir: e.x > 4 ? 1 : -1, n: i }); fx.burst(x, y, 26, COL, 300, 5, 320); if (!quiet) { fx.word('+' + e.points.toLocaleString('en'), x, y - u * 1.2, true); K.buzz(30); }
      }
      if (e.type === 'heart') { s('heart'); if (!quiet) kit.toast('❤️ A heart back!'); }
      if (e.type === 'fox') { s('fox'); if (!quiet) K.buzz(25); }
      if (e.type === 'ouch') {
        s('ouch'); shake = 0.8; if (!quiet) K.buzz(80); fx.burst(x, y, 14, ['#fff', '#ffe27a'], 260, 5, 200);
        for (i = 0; i < 9; i++) marks.push({ f: 1, x: e.x, y: e.y, vx: Math.random() * 5 - 2.5, vy: Math.random() * 3 + 0.5, r: Math.random() * 6, t: 0 }); for (i = 0; i < Math.min(9, e.eggs); i++) marks.push({ x: e.x + (Math.random() - 0.5) * Math.min(3.4, 0.9 + e.eggs * 0.25), y: e.y + (Math.random() - 0.5) * 0.8, k: 0.5 + Math.random() * 0.4, t: -i * 0.03 });
        if (!quiet && g.hearts) kit.toast(e.why === 'fox' ? '🦊 Got you!' : 'Oops!');
      }
      if (e.type === 'over' && mode === 'play') over();
    });
  }
  function over() {
    mode = 'over'; K.sfx('over'); hearts(); pot();
    var c = document.createElement('canvas'), q = c.getContext('2d'), s = g.rows[g.far].s; c.width = 520; c.height = 200; c.style.width = '260px'; q.scale(2, 2); [['yard', 0], ['road', 1], ['verge', 2]].forEach(function (o) { q.drawImage(D.strip(o[0], s, 260, -50, 40, 1, o[1] === 1, o[1] === 1), 0, 62 - o[1] * 40 + 2, 260, 42); });
    A.put(q, D.car('tractor', 0, 2.1, 40), 200, 36, 1); A.put(q, D.splat(40), 78, 40, 1); A.put(q, D.splat(30), 112, 50, 1); A.put(q, D.hen(1, 0, 52), 50, 70, 1); A.put(q, D.egg(30), 92, 86, 1); A.put(q, D.egg(30, true), 112, 88, 1);
    kit.finish({ score: g.score, title: g.why === 'fox' ? 'The fox won' : 'Scrambled!', quip: 'Farm ' + (s + 1) + ' · ' + g.sold + (g.sold === 1 ? ' egg' : ' eggs') + ' sold' + (g.best ? ' · best basket ' + g.best.toLocaleString('en') : ''), pic: c, wait: 1300 });
  }
  function copy(p) { var c = document.createElement('canvas'); c.width = p.width; c.height = p.height; c.getContext('2d').drawImage(p, 0, 0); return c; }
  function hearts(force) { var b = $('hearts'); if (b.n === g.hearts && !force) return; b.n = g.hearts; b.textContent = ''; b.setAttribute('aria-label', g.hearts + ' hearts left'); b.appendChild(copy(D.heart(70))); b.appendChild(document.createTextNode(g.hearts)); }
  function pot() { var b = $('pot'), t = g.eggs + g.gold ? R.pot(g).toLocaleString('en') : '0'; if (b.t === t) return; b.t = t; b.className = t === '0' ? 'none' : ''; b.textContent = ''; b.setAttribute('aria-label', t + ' points in the basket'); b.appendChild(copy(D.egg(60))); b.appendChild(document.createTextNode(t)); }

  // ---------- every frame ----------
  function calm() { return K.calm || (window.VBSettings && VBSettings.calm()); }
  function frame(dt) {
    time += dt; shake = Math.max(0, shake - dt * 2.2); dance = Math.max(0, dance - dt);
    if (mode === 'title' && !g.hop && !g.down) { R.bot(g, 7, 0.35, 1); if (g.t > 60 || g.over) { g = R.newGame(3 + Math.floor(Math.random() * 50)); clear(); } }
    if (mode === 'play' && held && (held.t -= dt) <= 0 && !g.want.length && (!g.hop || g.hop.t > g.hop.of * 0.6)) R.go(g, held.k);
    if (mode !== 'over') { acc += dt; while (acc >= R.STEP) { R.step(g, R.STEP); acc -= R.STEP; } events(); }
    if (mode === 'play') kit.score(g.score); if (mode === 'play' || mode === 'film') { hearts(); pot(); }
    var p = R.where(g), to = g.down > 0.5 ? cam : p.y; cam += (to - cam) * Math.min(1, dt * (Math.abs(to - cam) > 5 ? 9 : 5)); wobv += (-wob * 90 - wobv * 7) * dt; wob += wobv * dt; draw(dt, p);
  }
  function near(q, list, y) { return !!list[y] && list[y].type === q.type; }
  function draw(dt, p) {
    var c = st.ctx, q, y, i, x, lo = Math.max(0, Math.floor(cam - (st.h * 0.34) / u) - 1), hi = Math.min(g.rows.length - 1, Math.ceil(cam + (st.h * 0.66) / u) + 2), W = st.w; st.paint();
    if (shake > 0 && !calm()) c.setTransform(st.dpr, 0, 0, st.dpr, Math.sin(time * 71) * shake * 7 * st.dpr, Math.cos(time * 63) * shake * 6 * st.dpr);
    for (y = lo; y <= hi; y++) { q = g.rows[y]; c.drawImage(D.strip(q.type, q.s, W, bx, u, y, !near(q, g.rows, y - 1), !near(q, g.rows, y + 1)), 0, Math.round(Y(y) - u / 2), W, u + 2); }
    if (lo === 0) for (y = -1; Y(y) - u / 2 < st.h; y--) c.drawImage(D.strip('verge', 0, W, bx, u, y + 50, false, false), 0, Math.round(Y(y) - u / 2), W, u + 2);
    marks = marks.filter(function (m) { if (m.f || m.y < lo) return m.f ? true : false; m.t += dt; if (m.t > 0) { var k = Math.min(1, m.t * 6); A.put(c, D.splat(u), X(m.x), Y(m.y), m.k * (k + 0.25 * Math.sin(k * 3.14))); } return true; });
    // from the far side to the near one, so that nearer things cover those behind
    for (y = hi; y >= lo; y--) { row(c, g.rows[y], y, dt); if (y === p.row) hen(c, p); if (Math.floor(g.fox) === y && mode !== 'title') fox(c); }
    if (g.fox < lo && mode !== 'title') fox(c);
    fly = fly.filter(function (o) { o.t += dt; if (o.t < 0) return true; var k = o.t / 0.55; if (k >= 1) { K.sfx('coin', 0.8 + o.n * 0.05, 0.6); return false; } var tx = shop(o.dir), x0 = o.x + (tx - o.x) * k, y0 = Y(o.y) - u * 0.8 - Math.sin(k * 3.14) * u * 1.5; A.put(c, D.egg(u * 0.55, o.gold), x0, y0, 1, k * 6); return true; });
    marks = marks.filter(function (m) { if (!m.f) return true; m.t += dt; m.x += m.vx * dt; m.y += m.vy * dt; m.vx *= 1 - dt * 2; m.vy -= dt * 3; c.globalAlpha = Math.max(0, 1 - m.t / 1.4); A.put(c, D.feather(u * 0.6), X(m.x), Y(m.y), 1, m.r + m.t * 3); c.globalAlpha = 1; return m.t < 1.4; });
    fx.draw(c, dt); if (g.corn > 0 && mode !== 'over' && Math.random() < dt * 30) fx.burst(X(p.x), Y(p.y) + u * 0.3, 1, ['#ffcf3a', '#fff0a8'], 60, 4, -40);
    danger(c, p); if (mode === 'title') { var k = c.createLinearGradient(0, 0, 0, st.h); k.addColorStop(0, 'rgba(70,30,110,.62)'); k.addColorStop(0.3, 'rgba(70,30,110,0)'); k.addColorStop(0.62, 'rgba(70,30,110,0)'); k.addColorStop(1, 'rgba(50,20,90,.7)'); c.fillStyle = k; c.fillRect(0, 0, W, st.h); }
    if (hint > 0 && mode === 'play') hands(c, dt);
  }
  function shop(dir) { var side = bx > u * 1.6 ? 5.5 : 3.6; return X(4 + dir * side); }
  function row(c, q, y, dt) {
    var i, x, yy = Y(y), k, n;
    if (q.type === 'mat') { [-1, 1].forEach(function (d) { if (bx > u * 1.6 || (d > 0 && q.s % 2 === 0) || (d < 0 && q.s % 2)) { var big = bx > u * 1.6; A.put(c, D.stall(u), big ? X(4 + d * 5.9) : X(4 + d * 5.05), yy - u * 0.35, big ? 1 : 0.8); } }); }
    for (k in q.blocks) A.put(c, D.bush(q.blocks[k], q.s, u), X(+k), yy - u * 0.12, 1);
    if (q.type !== 'road' && q.type !== 'rail') for (n = 0; n < 2 && bx > u; n++) for (i = 1; i * u < bx + u; i++) if (A.rnd(y * 13 + i * 7 + n * 91) < 0.34 && !(q.type === 'mat' && i < 4)) A.put(c, D.bush(1 + Math.floor(A.rnd(y + i * 3 + n) * 2), q.s, u), n ? X(8 + i) : X(-i), yy - u * 0.12, 1);
    for (k in q.things) {
      x = X(+k); var t = q.things[k]; if (t === 'corn') { A.put(c, D.corn(u * 0.8), x, yy - u * 0.12 - Math.abs(Math.sin(time * 3)) * u * 0.1, 1); continue; }
      A.put(c, D.nest(u), x, yy + u * 0.16, 1); var hop = Math.abs(Math.sin(time * 2.2 + +k)) * u * 0.04; A.put(c, D.egg(u * 0.78, t === 'gold'), x, yy - u * 0.08 - hop, 1); if (t === 'gold') { c.globalAlpha = 0.5 + 0.4 * Math.sin(time * 6); A.D(c, x + u * 0.22, yy - u * 0.32, u * 0.06, '#fff'); c.globalAlpha = 1; }
    }
    if (q.type === 'road') q.cars.forEach(function (o) {
      var at = R.car(q, o, g.t), p = q.period, from = (-bx) / u - 3, to = (st.w - bx) / u + 3; for (var a = at + Math.ceil((from - at) / p) * p; a < to; a += p) { c.globalAlpha = side(a, o.len / 2); if (c.globalAlpha) put(c, D.car(o.name, o.look, o.len, u), X(a), yy - u * 0.14 + Math.sin(time * 17 + o.x) * 0.6, q.dir); } c.globalAlpha = 1;
    });
    if (q.type === 'rail') {
      var tr = R.train(q, g.t), warn = tr < 0; [-0.5, 8.5].forEach(function (z) { A.put(c, D.signal(warn || tr < 0.6 ? 1 + Math.floor(time * 5) % 2 : 0, u * 0.85), X(z), yy - u * 0.3, 1); });
      if (warn && mode === 'play' && Math.floor(tr * 2.4) !== q.rang && y - cam < 9 && y > cam - 2) K.sfx('bell', 1, 0.8); q.rang = warn ? Math.floor(tr * 2.4) : 9;
      if (tr >= 0 && tr < 3) { if (q.roar !== Math.floor(g.t) && tr < 0.1 && mode === 'play' && Math.abs(y - cam) < 9) { q.roar = Math.floor(g.t); K.sfx('train'); } var f = R.nose(q, g.t); for (i = 0; i < 4; i++) { x = f - q.dir * (2 + i * 4); if (X(x) > -u * 3 && X(x) < st.w + u * 3) put(c, D.train(q.look, u, i ? 1 : 0), X(x), yy - u * 0.14, q.dir); } }
    }
  }
  // Cars drive in at the edge of the lanes, as on a phone: on a wide screen they fade in there.
  function side(x, half) { return FairPlay.fade(Math.max(-x, x - 8) - half, 0.8, 1); }
  function put(c, pic, x, y, dir) { if (dir > 0) { A.put(c, pic, x, y, 1); return; } c.save(); c.translate(x, y); c.scale(-1, 1); A.put(c, pic, 0, 0, 1); c.restore(); }
  function hen(c, p) {
    if (g.down > 0 || (g.over && mode !== 'title')) return; if (g.safe > 0 && g.far > 0 && g.why && Math.floor(time * 10) % 2) return;
    var n = g.eggs + g.gold, up = g.hop ? Math.sin(p.k * 3.14159) * u * 0.42 : dance ? Math.abs(Math.sin(time * 11)) * u * 0.22 : 0, x = X(p.x), y = Y(p.y), pose = g.hop ? 1 : 0, i;
    c.globalAlpha = 0.28; K.oval(c, x, y + u * 0.36, u * (0.36 - up / u * 0.2), u * 0.1, '#33104a'); c.globalAlpha = 1; y -= up + u * 0.06; var turn = dance ? Math.sin(time * 14) * 0.14 : 0;
    A.put(c, D.hen(g.face, pose, u), x, y, 1, turn); if (!n) return;
    // the basket on top, with every egg in it, swaying
    var by = y - u * 0.72, lay = [4, 4, 3, 3, 2, 2, 1], done = 0, r = 0, s = u * 0.42; c.save(); c.translate(x, by); c.rotate(Math.max(-0.35, Math.min(0.35, wob * 0.1))); A.put(c, D.basket(u * 0.95, true), 0, 0, 1);
    while (done < n && r < 9) { var m = Math.min(lay[Math.min(r, 6)], n - done); for (i = 0; i < m; i++) A.put(c, D.egg(s, done + i < g.gold), (i - (m - 1) / 2) * u * 0.15 + wob * r * u * 0.02, -u * (0.14 + r * 0.115), 1, (i - (m - 1) / 2) * 0.12); done += m; r++; }
    A.put(c, D.basket(u * 0.95, false), 0, 0, 1); c.restore();
  }
  function fox(c) { if (g.far < 1) return; var p = R.where(g), x = X(p.x + Math.sin(time * 1.4) * 1.2), y = Y(g.fox); if (y > st.h + u) return; A.put(c, D.fox(Math.floor(time * 7) % 2, u), x, y - Math.abs(Math.sin(time * 11)) * u * 0.08, 1); }
  function danger(c, p) {      // the fox is near: eyes at the lower edge, and it gets dark there
    if (mode !== 'play' || g.down > 0) return; var far = p.y - g.fox; if (far > 6) return; var a = Math.min(1, (6 - far) / 3.5), k = c.createLinearGradient(0, st.h - u * 3, 0, st.h); k.addColorStop(0, 'rgba(120,20,30,0)'); k.addColorStop(1, 'rgba(120,20,30,' + 0.55 * a + ')'); c.fillStyle = k; c.fillRect(0, st.h - u * 3, st.w, u * 3);
    if (Y(g.fox) > st.h + u * 0.4) { A.put(c, D.fox(0, u), X(p.x), st.h + u * (0.75 - 0.35 * a), 1); }
  }
  function hands(c, dt) {
    hint -= dt; if (hint <= 0) return; var a = Math.min(1, hint, (7 - hint) * 3), y = st.h * 0.84; if (EndlessKit.mouse) { EndlessKit.keys(c, st.w / 2, y, ['←', '↑', '↓', '→'], a); return; }
    var k = time % 3, s = k > 1.6 ? K.ease(k, 1.8, 2.3) : 0; K.hand(c, X(4) + (k > 1.6 ? (s - 0.5) * u * 2.6 : 0), y - u * 0.4, 88, k > 1.6 ? (k > 1.75 && k < 2.4 ? 1 : 0) : Math.sin(k * 12) > 0 ? 1 : 0, a);
  }

  // ---------- moving pictures before the first round ----------
  function film(then) {
    ShowMe.first({ key: 'allinonebasket.intro', secs: 9, skipAt: { right: 12, top: 62 }, then: then, script: function* (h) {
      g = R.newGame(5); mode = 'film'; clear(); g.score = 0; [1, 2].forEach(function (y) { g.rows[y].things = {}; g.rows[y].blocks = {}; }); g.rows[1].things = { 5: 'egg', 8: 'egg' }; g.rows[2].things = { 5: 'egg', 6: 'egg', 1: 'egg' };
      // two quiet roads, then the mat
      var road = g.rows.filter(function (q) { return q.type === 'road'; }), mat = null; [0, 1].forEach(function (i) { var q = { y: 3 + i, type: 'road', s: 0, blocks: {}, things: {}, dir: i ? -1 : 1, v: 2.2, period: 11, off: i ? 4 : 1.5, kind: 'car', cars: [{ x: 0, len: i ? 2.1 : 1.75, name: i ? 'tractor' : 'car', look: i }] }; g.rows[3 + i] = q; }); g.rows.length = 5; mat = { y: 5, type: 'mat', s: 1, blocks: {}, things: {} }; g.rows.push(mat);
      for (var y = 6; y < 30; y++) g.rows.push({ y: y, type: 'yard', s: 1, blocks: {}, things: y % 2 ? {} : { 2: 'egg', 6: 'egg' } });
      function still() { return !g.hop && !g.want.length; } var spot = { x: X(4), y: st.h * 0.86 };
      function* swipe(d) { var t = 0; h.at(spot); h.press(true); yield function (dt) { t += dt; var k = ShowMe.soft(t / 0.2); h.at({ x: spot.x + R.DX[d] * u * 1.6 * k, y: spot.y - R.DY[d] * u * k }); return t > 0.2; }; R.go(g, d); h.press(false); yield still; }
      function* tapUp() { h.at(spot); yield h.tap(function () { R.go(g, 0); }); yield still; }
      yield 0.4; yield* swipe(1); yield* tapUp(); yield* swipe(1); h.ring($('pot'), 1.2); yield 0.7;
      function clearAhead() { for (var t = 0; t < 1; t += 0.05) if (R.hit(g.rows[g.y + 1], g.x, g.t + t)) return false; return true; }
      yield clearAhead; yield* tapUp(); yield clearAhead; yield* tapUp(); yield* tapUp(); h.hide(); yield 1.3;
    } });
  }

  st.fit(); kit.home(); K.loop(frame, st).start();
  window.__game = { game: function () { return g; }, kit: kit, stage: st, mode: function () { return mode; }, bot: function (eggs) { R.bot(g, eggs || 5, 0.2, 1); } };
})();
