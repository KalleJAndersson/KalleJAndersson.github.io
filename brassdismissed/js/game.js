/* Brass Dismissed: screens, input and drawing. Rules in rules.js, the tune in music.js, looks in draw.js, the frame in shared/endless.js. */
(function () {
  'use strict';
  var R = window.Rules, K = window.PlayKit, A = window.Art, D = window.Draw, $ = function (id) { return document.getElementById(id); };
  var st = K.stage($('stage')), fx = EndlessKit.fx(), g = R.newGame(3), q = null, mode = 'title', time = 0, shake = 0, cry = 0, aim = 2, aimX = 0, oops = 0, arm = 0, step = 0, fly = [], naps = [], notes = [], pads = [], lit = {}, later = [], hint = 0;
  K.sounds({
    toss: [['sine', 260, 520, 0.09, 0.09]], puff: [['triangle', 210, 110, 0.12, 0.2], ['sine', 90, 60, 0.12, 0.2]], fine: [['triangle', 210, 110, 0.12, 0.2], ['sine', 1319, 1319, 0.07, 0.07], ['sine', 1760, 1760, 0.16, 0.07, 0.06]], flop: [['sine', 240, 130, 0.16, 0.14]], miss: [['sine', 300, 170, 0.14, 0.1]],
    knock: [['triangle', 160, 120, 0.1, 0.22]], clang: [['square', 1240, 1180, 0.18, 0.05], ['square', 1860, 1760, 0.24, 0.035]], quilt: [['sine', 330, 660, 0.2, 0.18], ['sine', 494, 988, 0.25, 0.14, 0.08], ['sine', 80, 50, 0.3, 0.3, 0.1]], full: [['sine', 784, 784, 0.12, 0.1], ['sine', 988, 988, 0.12, 0.1, 0.1], ['sine', 1319, 1319, 0.25, 0.1, 0.2]],
    wake: [['sawtooth', 620, 440, 0.32, 0.12], ['sawtooth', 660, 430, 0.4, 0.13, 0.36]], part: [['triangle', 880, 440, 0.2, 0.12]], bird: [['sine', 2200, 2900, 0.07, 0.06], ['sine', 2500, 3300, 0.07, 0.06, 0.1]], caught: [['sine', 1047, 2093, 0.16, 0.13], ['sine', 1568, 3136, 0.18, 0.1, 0.09]], heart: [['sine', 660, 1320, 0.3, 0.14]], more: [['triangle', 659, 1319, 0.16, 0.12]], over: [['triangle', 440, 220, 0.4, 0.2], ['triangle', 330, 110, 0.7, 0.2, 0.3]]
  });
  var kit = EndlessKit.create({
    hud: '<span id="mult" class="one">×1</span><span id="hearts"></span>', dailyLabel: 'Band of the day',
    badges: [
      { id: 'quiet1', icon: '🤫', name: 'Send a whole band home', test: function () { return g.wave > 1; } },
      { id: 'run25', icon: '🎵', name: '25 hits in a row', test: function () { return g.bestRun >= 25; } },
      { id: 'bird3', icon: '🐤', name: 'Catch 3 canaries in a round', test: function () { return g.birds >= 3; } },
      { id: 'clean4', icon: '😴', name: '4 bands and the baby never woke', test: function () { return g.clean >= 4; } },
      { id: 'perfect90', icon: '🎯', name: 'Play to band 6 with 8 of 10 throws perfect', test: function () { return g.wave >= 6 && g.perfect >= g.thrown * 0.8; } },
      { id: 'k100', icon: '👑', name: 'Score 100,000', test: function (r) { return r.score >= 100000; } }
    ],
    start: function (round) { film(function () { g = R.newGame(round.seed, Number(kit.own.lag) || 0); mode = 'play'; clear(); hint = kit.once('beat') ? 9 : 0; }); },
    home: function () { mode = 'title'; clear(); show(); }
  });
  function clear() { fx.clear(); fly = []; naps = []; notes = []; later = []; pads = [0, 0, 0, 0, 0]; lit = {}; shake = cry = oops = arm = hint = 0; aim = 2; }
  // The band on the stairs behind the title.
  function show() { g = R.newGame(5); g.wave = 5; g.pos = 0; g.bpm = 104; [['trumpet', 0, 2], ['flute', 2, 2], ['trombone', 4, 2], ['drum', 1, 4], ['cymbal', 3, 4], ['tuba', 2, 6], ['trumpet', 0, 6], ['drum', 4, 6]].forEach(function (m) { R.add(g, m[0], m[1], m[2]); }); }
  st.onfit = function () {
    q = D.room(st.w, st.h); K.dropPics(); st.still(function (c) { D.hall(c, q); }); aimX = q.pad(aim).x; if (kit) hearts(true);
    var l = []; R.KINDS.forEach(function (k) { [0, 1].forEach(function (p) { l.push(function () { D.man(k, S(), p, ''); }); if (k === 'cymbal') l.push(function () { D.man(k, S(), p, 'closed'); }); }); l.push(function () { D.man(k, S(), 0, 'sleep'); }); }); [['', 0], ['', 1], ['throw', 0], ['oops', 0]].forEach(function (p) { l.push(function () { D.usher(U(), p[0], p[1]); }); }); l.push(function () { D.pram(P(), 'cry'); }, function () { D.pillow(S() * 0.8, 'quilt'); }, function () { D.pillow(S() * 0.8); }); EndlessKit.warm(l);
  };
  function S() { return Math.round(q.size); } function U() { return Math.round(Math.min(66, (q.h - q.y1) * 0.36)); } function P() { return Math.round(Math.min(72, (q.h - q.y1) * 0.36)); }

  // ---------- hands: tap a lane on the beat; on a computer the keys 1 to 5, or arrows and the space bar ----------
  function live() { return mode === 'play' && !ShowMe.on; }
  function toss(lane) {
    aim = lane; var how = R.toss(g, lane); if (how === 'wait') return; if (how === 'perfect' && hint) { kit.once('beat', true); hint = Math.min(hint, 1); } events();
  }
  $('stage').addEventListener('pointerdown', function (e) { if (live() && !(e.button > 0)) toss(q.laneAt(e.clientX)); });
  $('stage').addEventListener('pointermove', function (e) { if (live() && e.pointerType === 'mouse') aim = q.laneAt(e.clientX); });
  window.addEventListener('keydown', function (e) {
    if (!live() || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; var n = '12345'.indexOf(e.key), k = 'asdfg'.indexOf(e.key.toLowerCase()); if (e.key.length > 1) n = k = -1;
    if (n >= 0 || k >= 0) toss(n >= 0 ? n : k); else if (e.key === 'ArrowLeft') aim = Math.max(0, aim - 1); else if (e.key === 'ArrowRight') aim = Math.min(4, aim + 1); else if (e.key === ' ' || e.key === 'ArrowUp') toss(aim); else return; e.preventDefault();
  });

  function wait(secs, f) { later.push({ t: secs, f: f }); }
  function spot(lane, row) { var p = q.at(lane, row); return { x: p.x, y: p.y - S() * 0.55 * p.k, k: p.k, feet: p.y }; }
  function events() {
    var s = K.sfx, film = mode === 'film';
    g.events.splice(0).forEach(function (e) {
      var p = e.lane === undefined ? null : spot(e.lane, Math.max(0, e.row || 0)), pd = e.lane === undefined || e.lane < 0 || e.lane > 4 ? null : q.pad(e.lane);
      if (e.type === 'beat') { step = 1 - step; if (g.band.length && !K.calm) sing(); }
      if (e.type === 'throw') {
        arm = 1; pads[e.lane] = e.how === 'perfect' ? 2 : 1; var y = e.how === 'flop' ? pd.y - q.lane * 0.7 : e.row < 0 ? q.y0 - 10 : p.y; s('toss', 0.9 + e.lane * 0.05); fly.push({ x0: pd.x, y0: pd.y - 12, x1: e.how === 'flop' ? pd.x : p.x, y1: y, k: e.how === 'flop' ? 1 : p.k, t: 0, quilt: e.quilt, how: e.how });
        if (e.how === 'perfect') { fx.ring(pd.x, pd.y, q.lane * 0.42, '#ffe27a'); K.buzz(12); } if (e.how === 'flop') { s('flop'); fx.word(e.off < 0 ? 'Too soon' : 'Too late', pd.x, pd.y - q.lane * 0.75); } if (e.quilt) wait(0.12, function () { s('quilt'); shake = Math.max(shake, 0.5); });
      }
      if (e.type === 'miss') s('miss');
      if (e.type === 'out') {
        wait(0.11, function () { s(e.how === 'good' ? 'puff' : 'fine', 0.92 + (g.combo % 12) * 0.03); fx.burst(p.x, p.y, e.how === 'good' ? 9 : 16, ['#fff', '#eef4ff', '#ffe9b0'], 190, 5 * p.k, 60); fx.ring(p.x, p.y, 30 * p.k, e.how === 'good' ? '#fff' : '#ffe27a'); fx.word('+' + e.points, p.x, p.y - 14, e.how !== 'good'); });
        naps.push({ kind: e.kind, x: p.x, y: p.feet, k: p.k, t: -0.11, dir: e.lane === 2 ? (e.id % 2 ? 1 : -1) : e.lane < 2 ? -1 : 1 });
      }
      if (e.type === 'knock') wait(0.11, function () { s('knock'); fx.burst(p.x, p.y, 7, '#fff', 130, 4 * p.k, 60); });
      if (e.type === 'clang') wait(0.11, function () { s('clang'); fx.ring(p.x, p.y, 34 * p.k, '#ffd75e'); fx.word('Clang!', p.x, p.y - 12); });
      if (e.type === 'part') wait(0.3, function () { var i = R.KINDS.indexOf(e.kind), b = signAt(i); s('part'); lit[e.kind] = -1; fx.ring(b.x, b.y, 22, '#ff9cbd'); fx.word('+' + e.points, b.x, b.y + 34, true); });
      if (e.type === 'full') { s('full'); if (!film) kit.toast('Quilt ready!'); }
      if (e.type === 'more') s('more', 0.8 + e.mult * 0.05);
      if (e.type === 'wake') { s('wake'); cry = 2.2; oops = 1.2; shake = 1; K.buzz(90); fx.burst(q.cx, q.h - P() * 0.7, 18, ['#7fdcff', '#fff'], 240, 5, 300); naps.push({ kind: e.kind, x: q.at(e.lane, 9).x, y: q.y1, k: 1, t: 0, dir: e.lane < 2 ? -1 : 1, awake: true }); }
      if (e.type === 'wave' && !film) { if (e.fresh) { kit.toast({ tuba: 'Tuba: two hits', cymbal: 'Cymbals: not on 4!', trombone: 'Trombone: two steps', flute: 'Flute: they sway' }[e.fresh]); } else kit.toast(e.n === R.ENCORE ? 'Encore! Twice as fast' : 'Band ' + e.n); }
      if (e.type === 'silence' && !film) { kit.toast('Shhh… +' + e.points.toLocaleString('en')); }
      if (e.type === 'bird') s('bird'); if (e.type === 'caught') { s('caught'); var b = spot(e.lane, 0); fx.burst(b.x, b.y - 20, 16, ['#ffe04a', '#fff'], 220, 5, 60); fx.word('+' + e.points, b.x, b.y - 30, true); }
      if (e.type === 'heart') { s('heart'); hearts(); }
      if (e.type === 'over' && mode === 'play') over();
    });
  }
  function sing() { var m = g.band[Math.floor(Math.random() * g.band.length)], p = spot(m.lane, m.row); if (notes.length < 12) notes.push({ x: p.x + (Math.random() - 0.5) * 20, y: p.y - 24 * p.k, n: Math.floor(Math.random() * 6), t: 0, k: p.k }); }
  function over() {
    mode = 'over'; K.sfx('over'); hearts(); mult(); kit.own.lag = Math.round(g.lag * 1000) / 1000;
    var c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 520; c.height = 200; c.style.width = '260px'; x.scale(2, 2); x.fillStyle = A.lin(x, 0, 100, '#0f6a70', '#0a3a48'); x.fillRect(0, 0, 260, 100); A.R(x, 0, 78, 260, 22, 0, '#a42f52'); A.R(x, 0, 76, 260, 4, 0, '#ffc94a');
    ['drum', 'trumpet', 'tuba', 'trombone', 'cymbal'].forEach(function (k, i) { A.put(x, D.man(k, 42, i % 2, ''), [24, 60, 200, 236, 164][i], 50, 1); }); A.put(x, D.pram(56, 'cry'), 112, 52, 1);
    kit.finish({ score: g.score, title: 'The baby is up!', quip: 'Band ' + g.wave + ' · ' + g.out + ' sent home · ' + Math.round(100 * g.perfect / Math.max(1, g.thrown)) + '% perfect', pic: c, wait: 1400 });
  }
  function hearts(force) { var b = $('hearts'); if (b.n === g.hearts && !force) return; b.n = g.hearts; b.textContent = ''; b.setAttribute('aria-label', g.hearts + ' dummies left'); for (var i = 0; i < R.HEARTS; i++) { var p = D.dummy(60, i < g.hearts ? 1 : 0), c = document.createElement('canvas'); c.width = p.width; c.height = p.height; c.getContext('2d').drawImage(p, 0, 0); b.appendChild(c); } }
  function mult() { var b = $('mult'), m = R.mult(g); if (b.n === m) return; var more = m > b.n; b.n = m; b.textContent = '×' + m; b.className = m > 1 ? '' : 'one'; if (more) { void b.offsetWidth; b.classList.add('pop'); } }

  // ---------- every frame ----------
  function calm() { return K.calm || (window.VBSettings && VBSettings.calm()); }
  function frame(dt) {
    time += dt; shake = Math.max(0, shake - dt * 2.4); cry = Math.max(0, cry - dt); oops = Math.max(0, oops - dt); arm = Math.max(0, arm - dt * 5); if (hint) hint = Math.max(0.0001, hint - dt); if (hint < 0.01) hint = 0;
    if (mode === 'title') { g.pos += dt * g.bpm / 60; step = Math.floor(g.pos) % 2; }
    else if (mode !== 'over') { FairPlay.even(dt, function (p) { R.step(g, p); }); events(); if (mode === 'play') kit.score(g.score); hearts(); mult(); Music.tick(g); }
    for (var i = later.length - 1; i >= 0; i--) if ((later[i].t -= dt) <= 0) later.splice(i, 1)[0].f();
    draw(dt);
  }
  function signAt(i) { return { x: st.w / 2 + (i - 2.5) * 40, y: 80 }; }
  function soft(k) { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); }
  function draw(dt) {
    var c = st.ctx, i, p, u, beat = g.pos - Math.floor(g.pos), bounce = Math.pow(1 - beat, 3), s = S(); st.paint(); c.save(); if (shake > 0 && !calm()) c.translate(Math.sin(time * 71) * shake * 7, Math.cos(time * 63) * shake * 6);
    // a light runs down the steps and is at the bottom exactly on the beat
    for (i = 0; i < 9; i++) { u = 1 - Math.abs(beat * 9.6 - i - 0.6) / 1.5; if (u <= 0) continue; p = q.at(2, i + 0.42 + 0.56); c.globalAlpha = u * 0.55; c.fillStyle = '#fff3c0'; var w = q.lane * p.k * 2.5; c.fillRect(q.cx - w, p.y - 4, w * 2, 5); } c.globalAlpha = 1;
    band(c, bounce, s); if (mode !== 'title') singer(c); nappers(c, dt); bottom(c, dt, beat, bounce);
    for (i = fly.length - 1; i >= 0; i--) { p = fly[i]; p.t += dt / (p.how === 'flop' ? 0.24 : 0.13); if (p.t >= 1) { if (p.how === 'flop') fx.burst(p.x1, p.y1, 5, '#fff', 70, 4, 100); fly.splice(i, 1); continue; } u = p.t; A.put(c, D.pillow(s * 0.8, p.quilt ? 'quilt' : ''), p.x0 + (p.x1 - p.x0) * u, p.y0 + (p.y1 - p.y0) * u - Math.sin(u * 3.14) * 26, (p.quilt ? 2.6 : 1.1) * (1 + (p.k - 1) * u), u * 5); }
    for (i = notes.length - 1; i >= 0; i--) { p = notes[i]; p.t += dt * 0.8; if (p.t >= 1) { notes.splice(i, 1); continue; } c.globalAlpha = Math.min(1, 2 - p.t * 2); A.put(c, D.note(44, p.n), p.x + Math.sin(p.t * 7 + p.n) * 8, p.y - p.t * 46, p.k * (0.6 + p.t * 0.4), Math.sin(p.t * 6) * 0.25); } c.globalAlpha = 1;
    fx.draw(c, dt); c.restore(); if (mode === 'play' || mode === 'film' || mode === 'over') signs(c, dt); if (hint && mode === 'play') help(c, beat);
  }
  function band(c, bounce, s) {
    var list = g.band.slice().sort(function (a, b) { return a.row - b.row || a.lane - b.lane; }), shut = R.closed(g), b4 = ((Math.floor(g.pos) % 4) + 4) % 4;
    list.forEach(function (m) {
      var u = soft((g.pos - m.moved) / 0.42), a = q.at(m.fromLane, m.fromRow), b = q.at(m.lane, m.row), x = a.x + (b.x - a.x) * u, y = a.y + (b.y - a.y) * u - Math.sin(u * 3.14) * 9, k = a.k + (b.k - a.k) * u, hit = g.pos - m.hit < 0.4, sq = 1 + bounce * 0.05;
      if (m.fromRow < 0) c.globalAlpha = u; var pic = D.man(m.kind, s, (step + m.lane) % 2, m.kind === 'cymbal' && shut ? 'closed' : ''), w = pic.width / 2 * k, h = pic.height / 2 * k; c.save(); c.translate(x + (hit ? Math.sin(time * 60) * 3 : 0), y); c.rotate(Math.sin(g.pos * 3.14 + m.lane) * 0.05); c.scale(1 / sq, sq); if (hit) c.scale(1.1, 0.9); c.drawImage(pic, -w / 2, -h * 0.925, w, h); c.restore(); c.globalAlpha = 1;
      if (m.kind === 'cymbal' && b4 === 2 && !shut) { c.globalAlpha = 0.6; A.ring(c, x, y - s * 0.6 * k, s * 0.55 * k * (1.5 - (g.pos % 1) * 0.5), '#ffd75e', 2.5); c.globalAlpha = 1; }
      if (m.kind === 'tuba' && m.hp === 1 && !hit) A.put(c, D.zed(30), x + 20 * k, y - s * 1.5 * k + Math.sin(time * 4) * 3, 0.7);
    });
  }
  function singer(c) { if (!g.bird) return; var u = soft((g.pos - g.bird.moved) / 0.6), l = g.bird.lane - g.bird.dir * (1 - u), p = q.at(l, 0), y = p.y - S() * 1.45 + Math.sin(time * 6) * 6; c.save(); c.translate(p.x, y); c.scale(g.bird.dir, 1); A.put(c, D.bird(54, Math.floor(time * 9) % 2), 0, 0, 1); c.restore(); }
  function nappers(c, dt) {
    for (var i = naps.length - 1; i >= 0; i--) {
      var n = naps[i]; n.t += dt; if (n.t < 0) { var p0 = D.man(n.kind, S(), 0, ''); c.drawImage(p0, n.x - p0.width / 4 * n.k, n.y - p0.height / 2 * n.k * 0.925, p0.width / 2 * n.k, p0.height / 2 * n.k); continue; } var u = n.t / 1.25; if (u >= 1) { naps.splice(i, 1); continue; }
      var x = n.x + n.dir * u * u * (st.w * 0.5 + 60), y = n.y - Math.sin(Math.min(1, u * 1.25) * 3.14) * 70 - S() * 0.5 * n.k; c.globalAlpha = Math.min(1, (1 - u) * 4); A.put(c, D.man(n.kind, S(), 0, n.awake ? '' : 'sleep'), x, y - 14, n.k * 0.92, n.dir * (0.3 + u * 0.5)); if (!n.awake) { A.put(c, D.pillow(S() * 0.8), x - n.dir * 3, y + S() * 0.62 * n.k, n.k * 1.2, n.dir * 0.2); A.put(c, D.zed(30), x + 20, y - S() * n.k - u * 20, 0.6 + u * 0.5); } c.globalAlpha = 1;
    }
  }
  function bottom(c, dt, beat, bounce) {
    var i, p, near = beat > 0.5 ? (beat - 0.5) * 2 : 0;
    if (mode !== 'title') for (i = 0; i < 5; i++) { p = q.pad(i); pads[i] = Math.max(0, pads[i] - dt * 4); var on = bounce > 0.6; A.put(c, D.pad(q.lane * 0.92, pads[i] > 0 ? 'gold' : on ? 'on' : ''), p.x, p.y, 1 + (on ? 0.05 : 0) + pads[i] * 0.06); if (near && mode !== 'over') { c.save(); c.translate(p.x, p.y); c.scale(1, 0.46); c.globalAlpha = near * 0.8; A.ring(c, 0, 0, q.lane * (0.36 + (1 - near) * 0.42), '#fff3c0', 3.5); c.restore(); } }
    c.globalAlpha = 1; aimX += (q.pad(aim).x - aimX) * Math.min(1, dt * 26); var u = U(), ux = aimX, uy = q.y1 + (q.h - q.y1) * 0.2 - u * 0.12, run = Math.abs(q.pad(aim).x - aimX) > 6;
    if (mode !== 'title') { A.put(c, D.usher(u, oops ? 'oops' : arm > 0 ? 'throw' : '', run ? Math.floor(time * 14) % 2 : 0), ux, uy - bounce * 2, 1); if (!oops && mode !== 'over' && arm < 0.3) A.put(c, D.pillow(u * 0.62, g.hush >= R.FULL ? 'quilt' : ''), ux, uy + u * 0.12 - bounce * 3, g.hush >= R.FULL ? 1.25 + Math.sin(time * 9) * 0.08 : 1);
    if (g.hush) { c.strokeStyle = 'rgba(20,10,40,.6)'; c.lineWidth = 7; c.beginPath(); c.arc(ux, uy + u * 0.1, u * 0.62, 2.2, 7.22); c.stroke(); c.strokeStyle = g.hush >= R.FULL ? '#ff9cbd' : '#ffd75e'; c.lineWidth = 4; c.beginPath(); c.arc(ux, uy + u * 0.1, u * 0.62, 2.2, 2.2 + 5.02 * g.hush / R.FULL); c.stroke(); } }
    var py = q.h - P() * 0.8, px = q.cx, rock = Math.sin(g.pos * 1.57) * 0.04; A.put(c, D.pram(P(), cry || mode === 'over' ? 'cry' : 'sleep'), px + (cry && !calm() ? Math.sin(time * 40) * 3 : 0), py, 1, rock); if (!cry && mode !== 'over') for (i = 0; i < 2; i++) { var z = (time * 0.45 + i * 0.5) % 1; c.globalAlpha = Math.min(1, (1 - z) * 2, z * 4); A.put(c, D.zed(34), px + P() * 0.3 + z * 18, py - P() * 0.5 - z * 26, 0.5 + z * 0.5, 0.2); } c.globalAlpha = 1;
  }
  // The parts that are playing: a sign goes dark when the last one of a kind is gone.
  function signs(c, dt) {
    var open = R.KINDS.filter(function (k) { return R.FROM[k] <= Math.max(1, g.wave); }), i, k, p, b = 1 + 0.08 * Math.pow(1 - (g.pos - Math.floor(g.pos)), 3); R.KINDS.forEach(function (k, i) { if (open.indexOf(k) < 0) return; p = signAt(i); var on = R.playing(g, k); lit[k] = lit[k] < 0 ? Math.min(0, lit[k] + dt * 2) : 0; A.put(c, D.sign(k, 36, on ? 1 : 0), p.x, p.y, (on ? b : 0.92) * (1 - lit[k] * 0.4)); });
  }
  // The first round of a new player: tap when the ring meets the shell.
  function help(c, beat) {
    var a = Math.min(1, hint * 2, (9 - hint) * 3), low = null; g.band.forEach(function (m) { if (!low || m.row > low.row) low = m; }); if (!low) return; var x = q.at(low.lane, low.row).x;
    if (EndlessKit.mouse) EndlessKit.keys(c, st.w / 2, q.y1 - 40, ['1', '2', '3', '4', '5'], a); else K.hand(c, x, q.at(low.lane, low.row).y - 20, 84, beat > 0.85 || beat < 0.18 ? 1 : 0, a);
  }

  // ---------- moving pictures before the first round ----------
  function film(then) {
    ShowMe.first({ key: 'brassdismissed.intro', secs: 10, skipAt: { right: 12, top: 104 }, then: then, script: function* (h) {
      g = R.newGame(4); mode = 'film'; clear(); g.wave = 1; g.pos = 0; g.bpm = 88; g.quiet = 0; g.parts = { trumpet: true, drum: true }; var list = [R.add(g, 'trumpet', 1, 5), R.add(g, 'drum', 3, 4), R.add(g, 'trumpet', 1, 3), R.add(g, 'drum', 4, 2), R.add(g, 'trumpet', 2, 2)]; list.forEach(function (m) { m.fromRow = m.row; m.moved = -1; }); g.rows = [[null, null, 'trumpet', null, null]];
      function at(m) { return function () { var p = spot(m.lane, m.row); return { x: p.x, y: p.y }; }; }
      function beat() { var goal = Math.ceil(g.pos + 0.12), t = 0; return function (dt) { t += dt; return g.pos >= goal || t > 2; }; }
      for (var i = 0; i < 4; i++) { var m = [list[0], list[1], list[3], list[4]][i]; yield h.go(at(m), i ? 0.42 : 0.6); h.ring(at(m), 0.8, S() * 0.6); if (i === 0) yield beat(); yield beat(); h.press(true); aim = m.lane; R.toss(g, m.lane); events(); yield 0.16; h.press(false); }
      h.hide(); yield 1.1;
    } });
  }

  st.fit(); kit.home(); K.loop(frame, st).start();
  window.__game = { game: function () { return g; }, kit: kit, stage: st, mode: function () { return mode; }, bot: function (sharp) { var old = R.step; R.step = function (x, dt) { if (mode === 'play') { R.bot(x, sharp === undefined ? 0.6 : sharp, true); x.events.forEach(function (e) { if (e.type === 'throw') { aim = e.lane; } }); } old(x, dt); }; }, at: function (w) { g.wave = w; g.rows = []; } };
})();
