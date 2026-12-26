/* Conga-tulations: screens, input and drawing. Rules in rules.js, looks in draw.js, the frame in shared/endless.js. */
(function () {
  'use strict';
  var R = window.Rules, K = window.PlayKit, A = window.Art, D = window.Draw, $ = function (id) { return document.getElementById(id); };
  var st = K.stage($('stage')), fx = EndlessKit.fx(), g = R.newGame(3), mode = 'title', u = 40, bx = 0, by = 0, time = 0, acc = 0, shake = 0, glow = 0, runaways = [], hops = [], gone = null, seats = 0, big = 0, hint = 0, POSE = [0, 1, 2, 3], COL = ['#ff5a6e', '#ffd23f', '#5ad1ff', '#7fe0a4', '#c08cff', '#fff'];
  K.sounds({
    d0: [['sine', 150, 70, 0.16, 0.2]], d1: [['triangle', 320, 210, 0.07, 0.07]], d2: [['triangle', 420, 300, 0.07, 0.08]], d3: [['sine', 230, 120, 0.14, 0.17], ['square', 2400, 1800, 0.03, 0.018]],
    pick: [['triangle', 523, 784, 0.1, 0.16]], join: [['triangle', 659, 880, 0.09, 0.12]], same: [['triangle', 784, 1175, 0.12, 0.16], ['sine', 1568, 1568, 0.14, 0.06, 0.06]], trio: [['triangle', 784, 784, 0.08, 0.15], ['triangle', 988, 988, 0.08, 0.15, 0.08], ['triangle', 1319, 1319, 0.2, 0.16, 0.16]],
    star: [['triangle', 880, 1760, 0.2, 0.16], ['sine', 2093, 2637, 0.25, 0.06, 0.1]], honk: [['square', 392, 392, 0.12, 0.05], ['square', 494, 494, 0.12, 0.05], ['square', 392, 392, 0.2, 0.05, 0.18], ['square', 494, 494, 0.2, 0.05, 0.18]], seat: [['triangle', 440, 520, 0.07, 0.14]],
    leave: [['triangle', 523, 523, 0.09, 0.18], ['triangle', 659, 659, 0.09, 0.18, 0.09], ['triangle', 784, 784, 0.09, 0.18, 0.18], ['triangle', 1047, 1047, 0.34, 0.2, 0.27]], crash: [['sawtooth', 300, 70, 0.35, 0.13], ['square', 160, 60, 0.22, 0.1], ['triangle', 900, 260, 0.5, 0.1, 0.12]], heart: [['sine', 660, 1320, 0.3, 0.16]], over: [['triangle', 440, 220, 0.4, 0.2], ['triangle', 330, 110, 0.7, 0.2, 0.3]]
  });
  var kit = EndlessKit.create({
    hud: '<span id="pot" aria-label="Points in the line"></span><span id="hearts" aria-label="Hearts left"></span>', dailyLabel: 'Party of the day',
    badges: [
      { id: 'taxi1', icon: '🚕', name: 'Fill a taxi', test: function () { return g.cabs > 0; } },
      { id: 'trio3', icon: '👯', name: 'Three of a kind in a row, three times', test: function () { return g.trio >= 3; } },
      { id: 'line15', icon: '💃', name: 'A line of 15 guests', test: function () { return g.longest >= 15; } },
      { id: 'cab2000', icon: '💰', name: '2,000 points in one taxi', test: function () { return g.best >= 2000; } },
      { id: 'line25', icon: '🐉', name: 'A line of 25 guests', test: function () { return g.longest >= 25; } },
      { id: 'k20', icon: '👑', name: 'Score 20,000', test: function (r) { return r.score >= 20000; } }
    ],
    start: function (round) { film(function () { g = R.newGame(round.seed); mode = 'play'; clear(); hint = kit.once('steer') ? 5 : 0; }); },
    home: function () { mode = 'title'; clear(); }
  });
  function clear() { fx.clear(); runaways = []; hops = []; gone = null; shake = glow = acc = 0; }
  st.onfit = function () {
    u = Math.floor(Math.min((st.w - 10) / R.W, (st.h - 68) / (R.H + 2.5), 68)); bx = Math.round((st.w - R.W * u) / 2); by = Math.round(58 + u * 1.12 + Math.max(0, (st.h - 58 - (R.H + 2.5) * u) / 2));
    K.dropPics(); st.still(function (c) { D.room(c, st.w, st.h, bx, by, u); }); if (kit) hearts(true);
    var l = []; D.KIND.forEach(function (k, i) { POSE.forEach(function (p) { l.push(function () { D.dancer(i, p, false, u); }); }); }); POSE.forEach(function (p) { l.push(function () { D.leader(p, u); }); }); l.push(function () { D.taxi(u); }); EndlessKit.warm(l);
  };
  Steer($('stage'), function (d) { if (hint) { kit.once('steer', true); hint = Math.min(hint, 0.4); } R.turn(g, d); }, function () { return mode === 'play' && !ShowMe.on; });

  function X(x) { return bx + (x + 0.5) * u; } function Y(y) { return by + (y + 0.5) * u; }
  function events() {
    var quiet = mode === 'title', s = quiet ? function () { /* the title is silent */ } : K.sfx;
    g.events.splice(0).forEach(function (e) {
      var x = X(e.x || 0), y = Y(e.y || 0);
      if (e.type === 'pick') { s(e.star ? 'star' : 'pick'); fx.ring(x, y, u * 0.7, e.star ? '#ffe27a' : '#fff'); fx.burst(x, y, e.star ? 16 : 6, e.star ? ['#ffe27a', '#fff'] : COL, 170, 4, 200); }
      if (e.type === 'join') {
        hops.push({ n: e.n, x: X(e.fx), y: Y(e.fy), t: 0 }); var same = e.run > 1; s(e.run === 3 ? 'trio' : same ? 'same' : 'join', e.run === 3 ? 1 : 0.8 + Math.min(e.n, 24) * 0.035);
        if (!quiet) { fx.word('+' + e.points, x, y - u * 0.8, same || e.star); K.buzz(8); if (e.run === 3) kit.toast('Trio!'); } if (same) fx.burst(x, y - u * 0.3, 8, ['#ffe27a', '#ff9ec4'], 150, 3.5, 100);
      }
      if (e.type === 'taxi') { s('honk'); if (!quiet && !e.moved) kit.toast('🚕 Taxi!'); fx.ring(x, y, u * 1.4, '#ffe27a'); }
      if (e.type === 'seat') { seats++; s('seat', 0.9 + Math.min(e.n, 30) * 0.04); fx.burst(x, y, 4, COL, 150, 4, 260); if (!quiet) K.buzz(6); }
      if (e.type === 'leave') {
        s('leave'); gone = { x: x, y: y, t: 0, dir: e.x < R.W / 2 ? 1 : -1 }; seats = 0; glow = 1; fx.burst(x, y, 34, COL, 330, 5, 320);
        if (!quiet) { kit.toast('+' + e.points.toLocaleString('en')); K.buzz(35); }
      }
      if (e.type === 'heart') { s('heart'); if (!quiet) setTimeout(function () { kit.toast('❤️ A heart back!'); }, 1300); }
      if (e.type === 'table' || e.type === 'waiter') fx.burst(x, y, 6, ['#fff', '#ffd3c4'], 90, 4, 0);
      if (e.type === 'gone') fx.burst(x, y, 6, ['#ffe27a', '#fff'], 90, 3, -60);
      if (e.type === 'crash') { s('crash'); shake = 0.8; if (!quiet) K.buzz(80); fx.burst(x, y, 18, ['#fff', '#ffe27a', '#ff5a6e'], 260, 5, 260); e.line.forEach(function (o, i) { var a = Math.random() * 6.28; runaways.push({ kind: o.kind, x: X(o.x), y: Y(o.y), vx: Math.cos(a) * u * 6, vy: Math.sin(a) * u * 6, t: -i * 0.02 }); }); if (!quiet && e.lost && g.hearts) kit.toast('Oops!'); }
      if (e.type === 'over' && mode === 'play') over();
    });
  }
  function over() {
    mode = 'over'; K.sfx('over'); hearts();
    var c = document.createElement('canvas'), q = c.getContext('2d'), i; c.width = 520; c.height = 220; c.style.width = '260px'; q.scale(2, 2); q.fillStyle = A.lin(q, 0, 110, '#0f5c66', '#0b454f'); q.fillRect(0, 0, 260, 110); q.fillStyle = '#ffc9b5'; q.fillRect(0, 78, 260, 40); for (i = 0; i < 8; i++) { q.fillStyle = '#fff0dc'; q.fillRect(i * 40 - 10, 78, 20, 40); }
    A.put(q, D.leader(3, 46), 34, 60, 1); for (i = 0; i < 5; i++) A.put(q, D.dancer([0, 1, 2, 3, 5][i], i % 4, i === 2, 46), 78 + i * 38, 64, 1);
    kit.finish({ score: g.score, title: 'What a party!', quip: (g.cabs === 1 ? '1 taxi' : g.cabs + ' taxis') + ' · longest line ' + g.longest + (g.best ? ' · best taxi ' + g.best.toLocaleString('en') : ''), pic: c, wait: 1300 });
  }
  function hearts(force) {
    var box = $('hearts'); if (box.n === g.hearts && !force) return; box.n = g.hearts; box.textContent = ''; box.setAttribute('aria-label', g.hearts + ' hearts left');
    var p = D.heart(1), c = document.createElement('canvas'); c.width = p.width; c.height = p.height; c.getContext('2d').drawImage(p, 0, 0); box.appendChild(c); box.appendChild(document.createTextNode(g.hearts));
  }
  // What the line is worth now, or how many guests are missing before a taxi comes.
  function pot() {
    var b = $('pot'), n = R.count(g), go = !!g.taxi, t = go ? (g.mode === 'ride' ? g.gain : R.pot(g)).toLocaleString('en') : n + '/' + R.need(g);
    if (b.t === t && b.go === go) return; b.t = t; b.go = go; b.textContent = ''; b.className = go ? '' : 'wait';
    var p = D.cab(44), c = document.createElement('canvas'); c.width = p.width; c.height = p.height; var q = c.getContext('2d'); q.drawImage(p, 0, 0); if (!go) { q.globalCompositeOperation = 'source-in'; q.fillStyle = '#fff'; q.fillRect(0, 0, c.width, c.height); } b.appendChild(c); b.appendChild(document.createTextNode(t));
  }

  // ---------- every frame ----------
  var lastBeat = 0;
  function frame(dt) {
    time += dt; shake = Math.max(0, shake - dt * 2.2); glow = Math.max(0, glow - dt * 0.7);
    if (mode === 'title') { title(dt); return; }
    if (mode !== 'over') { acc += dt; while (acc >= R.STEP) { R.step(g, R.STEP); acc -= R.STEP; } events(); if (g.beat !== lastBeat) { lastBeat = g.beat; if (g.mode === 'dance') K.sfx('d' + g.beat % 4); } }
    if (mode === 'play') kit.score(g.score);
    if (mode !== 'over') { hearts(); pot(); }
    draw(dt);
  }
  function pose(i) { return POSE[(g.beat + i * 3) % 4]; }
  function drawDancer(c, kind, star, x, y, p, hop, turn) { var lift = Math.abs(Math.sin(hop * 3.14159)) * u * 0.09; if (turn) { c.save(); c.translate(x, y - lift); c.rotate(turn); A.put(c, D.dancer(kind, p, star, u), 0, -u * 0.4); c.restore(); } else A.put(c, D.dancer(kind, p, star, u), x, y - u * 0.4 - lift); }
  function lights(c, k) {      // coloured spots that wander over the floor
    for (var i = 0; i < 5; i++) { c.globalAlpha = k; var z = u * 5, x = bx + R.W * u * (0.5 + 0.42 * Math.sin(time * (0.5 + i * 0.13) + i * 2)), y = by + R.H * u * (0.5 + 0.43 * Math.cos(time * (0.43 + i * 0.11) + i * 1.7)); c.drawImage(D.spot(z, ['255,90,150', '255,200,40', '60,190,255', '90,220,130', '180,110,255'][i]), x - z / 2, y - z / 2, z, z); } c.globalAlpha = 1;
  }
  function band(c) { var side = bx - u * 0.4; if (side <= 110) return; var s = Math.min(150, side * 0.62), hit = Math.pow(1 - Math.min(1, g.p), 2); [0, 1, 2, 3].forEach(function (i) { var p = D.drummer(i, s); A.put(c, p, i % 2 ? st.w - side * 0.5 : side * 0.5, st.h * (i < 2 ? 0.55 : 0.2) + (i < 2 ? s * 0.1 : 0) - ((g.beat + i) % 2 ? hit * 9 : 0), 1); }); }
  function cab(c, x, y, dir) { c.save(); c.translate(x, y); if (dir < 0) c.scale(-1, 1); A.put(c, D.taxi(u), 0, 0); c.restore(); }
  function draw(dt) {
    var c = st.ctx, i, o, x, y, k, list = [], sw = K.calm || (window.VBSettings && VBSettings.calm());
    st.paint(); if (shake > 0 && !sw) c.setTransform(st.dpr, 0, 0, st.dpr, Math.sin(time * 71) * shake * 7 * st.dpr, Math.cos(time * 63) * shake * 6 * st.dpr);
    c.save(); c.beginPath(); c.rect(bx, by, R.W * u, R.H * u); c.clip(); lights(c, 0.34 + glow * 0.5); c.restore(); band(c);
    // the taxi, its door and the red carpet
    if (g.taxi) {
      var up = g.taxi.y < 0, dy = up ? by - u * 0.36 : by + R.H * u; x = X(g.taxi.x); k = 1 - Math.pow(1 - Math.min(1, g.taxi.t / 0.7), 3);
      c.fillStyle = '#ffe7a0'; c.fillRect(x - u * 0.62, dy - 1, u * 1.24, u * 0.37 + 2); c.fillStyle = '#d13c55'; c.fillRect(x - u * 0.48, up ? dy : by + (R.H - 1.5) * u, u * 0.96, u * 1.86); c.fillStyle = 'rgba(255,231,160,.9)'; c.fillRect(x - u * 0.48, up ? dy : by + (R.H - 1.5) * u, u * 0.07, u * 1.86); c.fillRect(x + u * 0.41, up ? dy : by + (R.H - 1.5) * u, u * 0.07, u * 1.86);
      for (i = 0; i < 2; i++) { var z = (time * 1.6 + i * 0.5) % 1, ay = up ? by + u * (1.35 - z * 1.2) : by + (R.H - 1.35 + z * 1.2) * u; c.globalAlpha = Math.sin(z * 3.14); A.P(c, 'M' + (x - u * 0.2) + ' ' + (ay + (up ? 1 : -1) * u * 0.1) + ' L' + x + ' ' + (ay - (up ? 1 : -1) * u * 0.1) + ' L' + (x + u * 0.2) + ' ' + (ay + (up ? 1 : -1) * u * 0.1), null, '#fff', u * 0.1); } c.globalAlpha = 1;
      cab(c, x - (1 - k) * st.w, (up ? by - u * 0.82 : by + (R.H + 0.84) * u) + Math.sin(time * 24) * 0.7 - (g.mode === 'ride' ? Math.abs(Math.sin(time * 22)) * 3 : 0), 1);
    }
    if (gone) { gone.t += dt; x = gone.x + gone.dir * gone.t * gone.t * u * 22; if (gone.t > 1.4) gone = null; else cab(c, x, gone.y < by ? by - u * 0.82 : by + (R.H + 0.84) * u, gone.dir); }
    g.tables.forEach(function (t) { list.push({ y: t.y, f: function () { var q = Math.min(1, t.t * 4); A.put(c, D.table(u), X(t.x), Y(t.y) - u * 0.16, q * (1 + 0.15 * Math.sin(q * 3.14))); } }); });
    g.waiters.forEach(function (w) { var px = w.px + (w.x - w.px) * w.p; list.push({ y: w.y, f: function () { c.save(); c.translate(X(px), Y(w.y) - u * 0.4); if (w.dir < 0) c.scale(-1, 1); c.rotate(Math.sin(time * 9) * 0.04); A.put(c, D.waiter(Math.floor(time * 4.4) % 2, u), 0, 0); c.restore(); } }); });
    g.guests.forEach(function (o, n) {
      list.push({ y: o.y, f: function () {
        var q = Math.min(1, o.t * 3.5), left = R.STAR - o.t; if (o.star && left < 2.5 && Math.floor(time * 7) % 2) return;
        var px = X(o.x), py = Y(o.y), r = u * (0.46 + 0.05 * Math.sin(time * 5 + n)); c.globalAlpha = 0.75; K.oval(c, px, py + u * 0.1, r, r * 0.55, o.star ? '#ffd23f' : '#fff'); c.globalAlpha = 1;
        if (o.twin) drawDancer(c, o.kind, false, px + u * 0.24, py - u * 0.14, Math.floor(time * 2.2 + 1) % 2 ? 0 : 2, time * 2.2); c.save(); c.translate(px - (o.twin ? u * 0.18 : 0), py); c.scale(q, q); drawDancer(c, o.kind, o.star, 0, 0, Math.floor(time * 2.2 + n) % 2 ? 0 : 2, time * 2.2 + n); c.restore();
      } });
    });
    // the line, the last one first
    for (i = g.line.length - 1; i >= 0; i--) (function (o, n) {
      var px = o.px + (o.x - o.px) * g.p, py = o.py + (o.y - o.py) * g.p, h = null; hops.forEach(function (q) { if (q.n === n) h = q; });
      if (n && g.mode === 'ride' && o.x === g.taxi.x && o.y === g.taxi.y && g.p > 0.7) return;
      list.push({ y: py, f: function () {
        var x = X(px), y = Y(py), bob = g.beat + g.p + n * 0.5, near = n > 1 && g.line[n - 1].kind === o.kind;
        if (n && near) { c.globalAlpha = 0.8; K.oval(c, x, y + u * 0.12, u * 0.45, u * 0.24, '#ffe27a'); c.globalAlpha = 1; }
        if (h) { var t = Math.min(1, h.t / 0.32); x = h.x + (x - h.x) * t; y = h.y + (y - h.y) * t - Math.sin(t * 3.14) * u * 1.1; }
        if (!n) { if (g.mode === 'ride') { x += u * 1.0; } var dz = g.mode === 'dizzy'; if (dz && Math.floor(time * 9) % 2 && g.since > 0.5) return; c.save(); c.translate(x, y - Math.abs(Math.sin(bob * 3.14)) * u * 0.1); if (dz) c.rotate(Math.sin(time * 8) * 0.2); A.put(c, D.leader(dz ? 1 : g.mode === 'ride' ? Math.floor(time * 7) % 4 : pose(0), u, dz), 0, -u * 0.44); if (dz) for (var s = 0; s < 3; s++) A.put(c, star(), Math.cos(time * 5 + s * 2.1) * u * 0.6, -u * 1.15 + Math.sin(time * 5 + s * 2.1) * u * 0.18, u / 60); c.restore(); }
        else drawDancer(c, o.kind, o.star, x, y, pose(n), bob);
      } });
    })(g.line[i], i);
    hops = hops.filter(function (q) { q.t += dt; return q.t < 0.32; });
    list.sort(function (a, b) { return a.y - b.y; }).forEach(function (q) { q.f(); });
    runaways = runaways.filter(function (o) { o.t += dt; if (o.t > 0) { o.x += o.vx * dt; o.y += o.vy * dt; } c.globalAlpha = Math.max(0, Math.min(1, 1.6 - o.t * 1.4)); drawDancer(c, o.kind, false, o.x, o.y, Math.floor(time * 10) % 2 ? 0 : 2, time * 5, Math.sin(time * 14) * 0.2); c.globalAlpha = 1; return o.t < 1.15; });
    if (g.wait > 0 && mode === 'play') { o = g.line[0]; A.put(c, A.word('!', u * 0.9, '#fff', '#d13c55'), X(o.x) + u * 0.5, Y(o.y) - u * 1.1, 1); }
    fx.draw(c, dt); if (hint > 0 && mode === 'play') { hint -= dt; if (hint > 0) { k = time % 1.3 / 1.3; o = g.line[0]; var far = K.ease(k, 0.15, 0.7) * u * 3; K.hand(c, X(5) - u * 1.5 + far, Y(10.6), 88, k > 0.12 && k < 0.75 ? 1 : 0, k > 0.85 ? 0 : 1); } }
  }
  function star() { return A.unit('star', 60, 60, 60, function (c) { var d = 'M', i; for (i = 0; i < 10; i++) { var a = i * 0.6283 - 1.5708, r = i % 2 ? 11 : 25; d += (i ? 'L' : '') + Math.cos(a) * r + ' ' + Math.sin(a) * r; } A.P(c, d + 'Z', '#ffd23f', '#fff', 3); }); }

  // ---------- the title: a line that dances in a loop ----------
  function title(dt) {
    var c = st.ctx, n = 17, i, beat = time / 0.27, wide = Math.min(st.w * 0.86, 560), high = Math.min(st.h * 0.36, 330), mx = st.w / 2, my = st.h * 0.5, size = Math.min(76, st.w * 0.155, st.h * 0.105), was = u, list = [];
    st.paint(); lights(c, 0.6); g.p = beat % 1; g.beat = Math.floor(beat); band(c); u = Math.round(size); 
    for (i = 0; i <= n; i++) { var a = time * 0.42 - i * 0.355, x = mx + Math.sin(a) * (wide / 2 - size * 0.5), y = my + Math.sin(a * 2) * (high / 2 - size * 0.4); list.push({ x: x, y: y, n: i }); }
    list.sort(function (p, q) { return p.y - q.y; }).forEach(function (o) { var p = (Math.floor(beat) + o.n * 3) % 4; if (o.n) drawDancer(c, [0, 0, 1, 2, 2, 5, 3, 3, 4, 0, 1, 1, 5, 2, 3, 4, 4][(o.n - 1) % 17], o.n === 7, o.x, o.y, p, beat); else A.put(c, D.leader(p, u), o.x, o.y - u * 0.36 - Math.abs(Math.sin(beat * 3.14)) * u * 0.1, 1.12); });
    u = was; fx.draw(c, dt); if (Math.random() < dt * 5) fx.burst(Math.random() * st.w, -10, 1, COL, 60, 5, 130);
    var k = c.createLinearGradient(0, st.h - 260, 0, st.h); k.addColorStop(0, 'rgba(6,40,48,0)'); k.addColorStop(1, 'rgba(6,40,48,.75)'); c.fillStyle = k; c.fillRect(0, st.h - 260, st.w, 260);
  }

  // ---------- moving pictures before the first round ----------
  function film(then) {
    ShowMe.first({ key: 'congatulations.intro', secs: 9, skipAt: { right: 12, top: 62 }, then: then, script: function* (h) {
      g = R.newGame(2); mode = 'film'; clear(); g.guests = []; g.r = R.rng(9); hearts();
      [[5, 6, 0], [8, 6, 0], [8, 9, 1], [4, 9, 1]].forEach(function (q) { g.guests.push({ x: q[0], y: q[1], kind: q[2], t: 0 }); }); var spare = [[9, 2, 4], [1, 11, 3], [1, 2, 5], [9, 11, 2]];
      g.r = (function (r) { return function () { return r() * 0.999; }; })(g.r);
      function* swipe(d, ok) { var a = { x: X(5), y: Y(10.8) }, dx = R.DX[d] * u * 1.7, dy = R.DY[d] * u * 1.3, t = 0; h.at(a); h.press(true); yield function (dt) { t += dt; var k = ShowMe.soft(t / 0.22); h.at({ x: a.x + dx * k, y: a.y + dy * k }); return t > 0.22; }; R.turn(g, d); h.press(false); }
      function till(f) { var t = 0; return function (dt) { t += dt; return f() || t > 2.4; }; }
      var o = g.line[0]; yield till(function () { return o.y <= 7; }); yield* swipe(1); yield till(function () { return o.x >= 7; }); yield* swipe(2); yield till(function () { return o.y >= 8; }); yield* swipe(3); yield till(function () { return g.line[0].x <= 5; });
      if (!g.taxi) { R.taxi(g); } g.taxi.x = 2; g.taxi.y = -1; pot(); yield till(function () { return g.line[0].x <= 3; }); yield* swipe(0); h.ring({ x: X(2), y: Y(-0.6) }, 1.6, u); yield till(function () { return g.mode === 'ride'; }); h.hide(); yield till(function () { return !g.taxi; }); yield 0.9;
    } });
  }

  st.fit(); kit.home(); D.ready(function () { st.fit(); }); K.loop(frame, st).start();
  window.__game = { game: function () { return g; }, kit: kit, stage: st, mode: function () { return mode; }, bot: function (sharp, stop) { R.bot(g, sharp || 1, Math.random, stop || 9); } };
})();
