/* Moles in Disguise: screens, input and drawing. Rules in rules.js, looks in draw.js, the frame in shared/endless.js. */
(function () {
  'use strict';
  var R = window.Rules, K = window.PlayKit, A = window.Art, D = window.Draw, $ = function (id) { return document.getElementById(id); };
  var st = K.stage($('stage')), fx = EndlessKit.fx(), g = R.newGame(3), q = null, mode = 'title', time = 0, shake = 0, swings = [], hats = [], flying = [], bumps = [], mouse = null, intro = null, acc = 0, hint = 0;
  K.sounds({
    pop: [['sine', 300, 560, 0.09, 0.09]], dig: [['triangle', 110, 80, 0.09, 0.12], ['triangle', 100, 75, 0.09, 0.12, 0.16]], swing: [['sine', 420, 200, 0.07, 0.06]], mole: [['triangle', 260, 90, 0.13, 0.28], ['square', 700, 1100, 0.07, 0.035, 0.03]], quick: [['triangle', 260, 90, 0.13, 0.28], ['sine', 1175, 1175, 0.08, 0.09, 0.04], ['sine', 1568, 1568, 0.16, 0.09, 0.1]], crack: [['square', 520, 180, 0.09, 0.06], ['triangle', 900, 300, 0.12, 0.1]], miss: [['triangle', 130, 80, 0.1, 0.14]],
    friend: [['sawtooth', 440, 300, 0.16, 0.1], ['sawtooth', 330, 200, 0.3, 0.1, 0.16]], escape: [['square', 520, 780, 0.08, 0.05], ['square', 660, 990, 0.08, 0.05, 0.1], ['square', 520, 1040, 0.16, 0.05, 0.2]], bye: [['sine', 880, 1175, 0.07, 0.03]], lens: [['sine', 784, 784, 0.1, 0.12], ['sine', 1047, 1047, 0.1, 0.12, 0.1], ['sine', 1568, 1568, 0.3, 0.12, 0.2]], boss: [['triangle', 147, 147, 0.2, 0.22], ['triangle', 147, 147, 0.1, 0.22, 0.26], ['triangle', 117, 117, 0.45, 0.24, 0.42]], bosshit: [['triangle', 180, 70, 0.2, 0.32], ['square', 420, 700, 0.09, 0.05, 0.03]],
    bossdown: [['triangle', 392, 392, 0.1, 0.18], ['triangle', 523, 523, 0.1, 0.18, 0.1], ['triangle', 659, 659, 0.1, 0.18, 0.2], ['triangle', 1047, 1047, 0.35, 0.18, 0.3]], wave: [['sine', 523, 523, 0.09, 0.1], ['sine', 659, 659, 0.16, 0.1, 0.1]], clear: [['triangle', 523, 523, 0.09, 0.15], ['triangle', 784, 784, 0.22, 0.15, 0.1]], grow: [['sine', 392, 1175, 0.35, 0.14]], more: [['triangle', 659, 1319, 0.16, 0.11]], over: [['triangle', 440, 220, 0.4, 0.2], ['triangle', 330, 110, 0.7, 0.2, 0.3]]
  });
  var kit = EndlessKit.create({
    hud: '<span id="mult" class="one">×1</span><span id="lens"></span>', dailyLabel: 'Garden of the day',
    badges: [
      { id: 'moles10', icon: '🥕', name: 'Bop 10 moles in a round', test: function () { return g.moles >= 10; } },
      { id: 'run20', icon: '🔨', name: '20 right in a row', test: function () { return g.best >= 20; } },
      { id: 'boss', icon: '🎩', name: 'Send the Molefather home', test: function () { return g.bosses > 0; } },
      { id: 'clean3', icon: '🏅', name: '3 mornings without losing a vegetable', test: function () { return g.clean >= 3; } },
      { id: 'kind', icon: '💐', name: 'Reach morning 8 and never bop a neighbour', test: function () { return g.wave >= 8 && !g.wrong; } },
      { id: 'k30', icon: '👑', name: 'Score 30,000', test: function (r) { return r.score >= 30000; } }
    ],
    start: function (round) { film(function () { g = R.newGame(round.seed); mode = 'play'; clear(); hint = kit.once('bop') ? 1 : 0; }); },
    home: function () { mode = 'title'; clear(); show(); }
  });
  function clear() { fx.clear(); swings = []; hats = []; flying = []; bumps = []; intro = null; shake = acc = hint = 0; }
  function made(kind, mole, quality, tells, spot) { return { id: ++g.id, spot: spot, from: spot, kind: kind, mole: mole, q: quality, tells: tells || [], pot: false, hp: 1, t: 1, up: 1e9, state: 'up' }; }
  // The yard behind the title.
  function show() { g = R.newGame(5); g.out = q && q.wide ? [made('owl', true, 3, ['claws'], 0), made('cat', false, 0, [], 3), made('dog', true, 1, [], 4), made('pig', true, 0, [], 7), made('sheep', false, 0, [], 8), made('duck', true, 2, ['nose', 'loot'], 11)] : [made('dog', true, 1, [], 0), made('cat', false, 0, [], 2), made('owl', true, 3, ['nose'], 4), made('pig', true, 0, [], 3), made('sheep', false, 0, [], 5)]; }
  st.onfit = function () {
    q = D.room(st.w, st.h); K.dropPics(); st.still(function (c) { D.yard(c, q); }); if (kit) { lens(true); if (mode === 'title') show(); }
    var l = []; for (var i = 0; i < 4; i++) (function (k) { l.push(function () { D.pot(k, q.size, 1); }); })(i); [0, 1].forEach(function (n) { l.push(function () { D.mound(q.size, n); }); }); R.KINDS.slice(0, 3).forEach(function (k) { l.push(function () { D.who(made(k, false, 0, [], 0), q.size, ''); }); l.push(function () { D.who(made(k, true, 0, [], 0), q.size, ''); }); l.push(function () { D.who(made(k, true, 0, [], 0), q.size, 'hit'); }); }); EndlessKit.warm(l);
  };

  // ---------- hands: tap or click a pot; on a wide screen also the keys that lie the same way as the pots ----------
  var ROWS = ['qwer', 'asdf', 'zxcv'];
  function live() { return mode === 'play' && !ShowMe.on; }
  function hit(spot) { if (spot < 0) return; var p = q.at(spot); swings.push({ x: p.x, y: p.y - q.size * 0.42, t: 0 }); if (g.rest > 0) return; var r = R.bop(g, spot); K.sfx('swing'); if (r === 'mole' && hint) { kit.once('bop', true); hint = 0; } events(); }
  $('stage').addEventListener('pointerdown', function (e) { if (live() && !(e.button > 0)) hit(q.spot(e.clientX, e.clientY)); });
  $('stage').addEventListener('pointermove', function (e) { mouse = e.pointerType === 'mouse' ? { x: e.clientX, y: e.clientY } : null; });
  window.addEventListener('keydown', function (e) { if (!live() || e.repeat || e.ctrlKey || e.metaKey || e.altKey || !q.wide || e.key.length > 1) return; for (var r = 0; r < 3; r++) { var c = ROWS[r].indexOf(e.key.toLowerCase()); if (c >= 0) { e.preventDefault(); hit(r * 4 + c); } } });

  function events() {
    var s = K.sfx, film = mode === 'film';
    g.events.splice(0).forEach(function (e) {
      var p = e.spot === undefined ? null : q.at(e.spot), x = p && p.x, y = p && p.y - q.size * 0.5;
      if (e.type === 'pop') { s('pop', 0.9 + (e.spot % 5) * 0.06); fx.burst(p.x, p.y, 5, ['#8a5238', '#c98a5a'], 120, q.size * 0.035, 400); } if (e.type === 'dig') s('dig');
      if (e.type === 'mole' || e.type === 'bosshit' || e.type === 'bossdown') { var big = e.type !== 'mole'; s(big ? e.type : e.quick ? 'quick' : 'mole', big ? 1 : 0.92 + Math.min(12, R.mult(g)) * 0.03); K.buzz(big ? 30 : 16); fx.burst(x, y, big ? 24 : 13, ['#ffe27a', '#fff', '#ff9db4'], 230, q.size * 0.045, 200); fx.ring(x, y, q.size * 0.4, e.quick ? '#ffe27a' : '#fff'); fx.word((e.quick ? 'Quick! ' : '') + '+' + e.points.toLocaleString('en'), x, y - q.size * 0.3, big || e.quick); shake = Math.max(shake, big ? 0.6 : 0.22); if (!big) hats.push({ k: e.kind, x: x, y: y - q.size * 0.2, vx: (Math.random() - 0.5) * 260, vy: -330, t: 0 }); }
      if (e.type === 'bossdown') { shake = 1; if (!film) kit.toast('The Molefather is out!'); } if (e.type === 'crack') { s('crack'); K.buzz(12); fx.burst(x, y - q.size * 0.2, 14, ['#f08a5a', '#c4553c', '#f79c6a'], 230, q.size * 0.05, 500); }
      if (e.type === 'miss') { s('miss'); fx.burst(p.x, p.y, 5, ['#fff3dc'], 90, 3, 200); } if (e.type === 'friend') { s('friend'); shake = 0.7; K.buzz(80); if (!film) fx.word('A neighbour!', x, y - q.size * 0.3, true); } if (e.type === 'escape') s('escape'); if (e.type === 'bye') s('bye');
      if (e.type === 'veg') { var b = seat(e.veg); flying.push({ v: e.veg, x0: b.x, y0: b.y, x1: x, y1: y, t: 0 }); fx.ring(b.x, b.y, 34, '#ff6a7a'); }
      if (e.type === 'lens') { s('lens'); if (!film) kit.toast('Now you see them!'); } if (e.type === 'boss') { s('boss'); if (!film) kit.toast('The Molefather!'); }
      if (e.type === 'wave' && !film) { s('wave'); kit.toast('Morning ' + e.n); if (e.fresh || e.n === 1) intro = { kind: e.fresh || 'dog', t: 0 }; }
      if (e.type === 'clear' && !film) { s('clear'); fx.word('+' + e.points.toLocaleString('en'), st.w / 2, q.top + q.ch, true); if (e.grew) { s('grow'); var n = seat(g.veg[g.veg.length - 1]); fx.burst(n.x, n.y, 16, ['#9be08a', '#ffe27a'], 170, 5, 60); } kit.toast(e.clean ? 'Not one missing!' : 'Morning saved'); }
      if (e.type === 'more') s('more', 0.8 + Math.min(12, e.mult) * 0.05); if (e.type === 'over' && mode === 'play') over();
    });
  }
  function over() {
    mode = 'over'; K.sfx('over'); lens(); mult(); intro = null; var c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 520; c.height = 200; c.style.width = '260px'; x.scale(2, 2); x.fillStyle = '#c9674f'; x.fillRect(0, 0, 260, 100); for (var r = 0; r < 7; r++) for (var i = -1; i < 10; i++) A.R(x, i * 30 + (r % 2 ? 15 : 0) + 1, r * 12 + 1, 28, 10, 2, A.rnd(r * 9 + i) < 0.4 ? '#d9795c' : '#bf5b48'); A.R(x, 0, 80, 260, 20, 0, '#e8946c');
    [['dog', 40], ['owl', 130], ['pig', 220]].forEach(function (m, i) { A.put(x, D.who(made(m[0], true, 0, [], 0), 64, 'away'), m[1], 44 + (i % 2) * 6, 1); A.put(x, D.pot(i, 64, 1), m[1], 70 + (i % 2) * 6, 1); });
    kit.finish({ score: g.score, title: 'The bench is empty!', quip: 'Morning ' + g.wave + ' · ' + g.moles + (g.moles === 1 ? ' mole' : ' moles') + ' · ' + (g.wrong ? g.wrong + (g.wrong === 1 ? ' neighbour' : ' neighbours') + ' bopped' : 'no neighbour bopped'), pic: c, wait: 1500 });
  }
  function lens(force) { var b = $('lens'), n = g.shown > 0 ? 6 : g.lens, on = g.shown > 0 ? 1 : 0; if (b.n === n + '-' + on && !force) return; b.n = n + '-' + on; b.textContent = ''; b.setAttribute('aria-label', 'Magnifying glass ' + n + ' of 6'); var p = D.lens(80, n, on), c = document.createElement('canvas'); c.width = p.width; c.height = p.height; c.getContext('2d').drawImage(p, 0, 0); b.appendChild(c); }
  function mult() { var b = $('mult'), m = R.mult(g); if (b.n === m) return; var more = m > b.n; b.n = m; b.textContent = '×' + m; b.className = m > 1 ? '' : 'one'; if (more) { void b.offsetWidth; b.classList.add('pop'); } }

  // ---------- every frame ----------
  function calm() { return K.calm || (window.VBSettings && VBSettings.calm()); }
  function frame(dt) {
    time += dt; shake = Math.max(0, shake - dt * 2.6); if (mode === 'play' || mode === 'film') { acc += dt; while (acc >= R.STEP) { R.step(g, R.STEP); acc -= R.STEP; } events(); if (mode === 'play') kit.score(g.score); lens(); mult(); }
    if (intro && (intro.t += dt) > 1.75) intro = null; draw(dt);
  }
  function seat(i) { var w = Math.min(st.w - 26, 470); return { x: st.w / 2 + (i - 2) * w * 0.19, y: q.shelf - q.veg * 0.46 }; }
  function rise(o) { if (o.state === 'up') return Math.min(1, o.t / 0.13) * (o.t < 0.2 ? 1 + Math.sin(Math.min(1, o.t / 0.2) * 3.14) * 0.1 : 1) * Math.min(1, Math.max(0, (o.up - o.t) / 0.1) * 0.5 + 0.5); if (o.state === 'bye') return Math.max(0, 0.5 - o.gone * 2.5); if (o.state === 'hit') return o.gone < 0.42 ? 0.82 : Math.max(0, 0.82 - (o.gone - 0.42) * 2.6); if (o.state === 'away') return o.gone < 0.5 ? 1 : Math.max(0, 1 - (o.gone - 0.5) * 4); return 0; }
  function draw(dt) {
    var c = st.ctx, i, o, p, S = q.size; st.paint(); c.save(); if (shake > 0 && !calm()) c.translate(Math.sin(time * 71) * shake * 6, Math.cos(time * 63) * shake * 5);
    bench(c); for (i = 0; i < 12; i++) { p = q.at(i); A.put(c, D.pot(i, S, 0), p.x, p.y, 1); } digging(c);
    for (i = 0; i < 12; i++) {
      p = q.at(i); var here = null; for (var n = 0; n < g.out.length; n++) if (g.out[n].spot === i && g.out[n].state !== 'dig') here = g.out[n]; var b = g.boss && g.boss.spot === i && (g.boss.state === 'up' || g.boss.state === 'hit') ? g.boss : null;
      if (here) {
        var up = rise(here), wob = here.state === 'hit' && here.gone < 0.4 ? Math.sin(here.gone * 40) * 0.09 : mode === 'title' ? Math.sin(time * 1.7 + i) * 0.04 : Math.sin(here.t * 6 + i) * 0.03, look = here.state === 'hit' ? 'hit' : here.state === 'away' ? 'away' : '', pic = D.who(here, S, look), sink = (1 - up) * S * 0.95, squash = here.state === 'hit' ? 0.9 + Math.min(0.1, here.gone * 0.25) : 1;
        c.save(); c.beginPath(); c.rect(p.x - S, p.y - S * 2, S * 2, S * 2 + S * 0.05); c.clip(); c.translate(p.x, p.y + sink); c.rotate(wob); c.scale(1 / Math.sqrt(squash), squash); A.put(c, pic, 0, -S * 0.3 + S * 0.0, 1); c.restore();
        if (up > 0.6 && here.state !== 'away') A.put(c, D.hands(here, S), p.x, p.y + S * 0.02 + sink * 0.4, 1);
      }
      if (b) { var bu = b.state === 'up' ? Math.min(1, b.t / 0.13) * Math.min(1, Math.max(0, (b.up - b.t) / 0.1)) : Math.max(0, 0.85 - Math.max(0, b.t - 0.15) * 2.6), bs = S * 1.02; c.save(); c.beginPath(); c.rect(p.x - S, p.y - S * 2, S * 2, S * 2.05); c.clip(); A.put(c, D.boss(bs, b.state === 'hit' ? 'hit' : ''), p.x, p.y - bs * 0.32 + (1 - bu) * S * 1.1, 1, Math.sin(time * 9) * 0.03); c.restore(); if (bu > 0.5) for (n = 0; n < b.max; n++) { A.D(c, p.x + (n - (b.max - 1) / 2) * 13, p.y - S * 1.16, 5.5, '#2a1c3a'); A.D(c, p.x + (n - (b.max - 1) / 2) * 13, p.y - S * 1.16, 3.8, n < b.hp ? '#ff5a7a' : '#7a6a8a'); } }
      A.put(c, D.pot(i, S, 1), p.x, p.y, 1);
      if (g.shown > 0 && ((here && here.mole && here.state === 'up') || b)) A.put(c, D.ring(S * 0.86, 0), p.x, p.y - S * 0.42, 1 + Math.sin(time * 14) * 0.05);
    }
    if (mode === 'over' || (g.boss && g.boss.state === 'done')) { /* nothing more to show for the boss */ }
    for (i = hats.length - 1; i >= 0; i--) { o = hats[i]; o.t += dt; o.vy += 900 * dt; o.x += o.vx * dt; o.y += o.vy * dt; if (o.t > 1.1) { hats.splice(i, 1); continue; } c.globalAlpha = Math.min(1, (1.1 - o.t) * 4); A.put(c, D.hat(o.k, S * 0.84), o.x, o.y, 1, o.t * o.vx * 0.04); c.globalAlpha = 1; }
    for (i = flying.length - 1; i >= 0; i--) { o = flying[i]; o.t += dt * 1.9; if (o.t >= 1) { flying.splice(i, 1); continue; } var u = o.t * o.t * (3 - 2 * o.t); A.put(c, D.veg(o.v, q.veg), o.x0 + (o.x1 - o.x0) * u, o.y0 + (o.y1 - o.y0) * u - Math.sin(u * 3.14) * 50, 1 - u * 0.45, u * 7); }
    for (i = swings.length - 1; i >= 0; i--) { o = swings[i]; o.t += dt; if (o.t > 0.24) { swings.splice(i, 1); continue; } var a = o.t < 0.06 ? 0.75 - o.t / 0.06 * 1.2 : -0.45 + (o.t - 0.06) * 2; c.save(); c.translate(o.x + S * 0.42, o.y + S * 0.34); c.rotate(a); c.globalAlpha = o.t > 0.16 ? (0.24 - o.t) * 12 : 1; A.put(c, D.mallet(S * 0.8), -S * 0.42, -S * 0.42, 1); c.restore(); }
    if (mouse && mode === 'play' && !swings.length) { c.globalAlpha = 0.85; A.put(c, D.mallet(S * 0.62), mouse.x + S * 0.18, mouse.y + S * 0.12, 1, 0.35); c.globalAlpha = 1; }
    fx.draw(c, dt); c.restore(); if (intro) meet(c); if (hint && mode === 'play') help(c);
  }
  function bench(c) { if (mode === 'title') return; for (var i = 0; i < R.VEG; i++) { var p = seat(i), on = g.veg.indexOf(i) >= 0, low = g.veg.length === 1 && on; if (on) A.put(c, D.veg(i, q.veg), p.x + (low ? Math.sin(time * 30) * 1.5 : 0), p.y + Math.sin(time * 2 + i) * 1.2, 1, Math.sin(time * 1.6 + i * 2) * 0.03); else { c.globalAlpha = 0.35; A.O(c, p.x, q.shelf - 2, q.veg * 0.34, 5, '#3a1f3a'); c.globalAlpha = 1; } A.put(c, D.rosette(30, 1), p.x + q.veg * 0.02, q.shelf + 14, 1); } }
  // The bump of tiles that a mole pushes along on its way.
  function digging(c) {
    var list = g.out.filter(function (o) { return o.state === 'dig'; }); if (g.boss && g.boss.state === 'dig') list.push(g.boss);
    list.forEach(function (o) { var a = q.at(o.from), b = q.at(o.spot), S = q.size, u = Math.max(0, Math.min(1, 1 + o.t / R.DIG)), k = Math.min(1, u * 5), y0 = a.y + S * 0.42, y1 = b.y + S * 0.42; if (Math.abs(a.x - b.x) > q.cw * 1.6) a = { x: b.x + (a.x > b.x ? 1 : -1) * q.cw, y: b.y }; y0 = a.y + S * 0.42; for (var n = 3; n >= 0; n--) { var v = u - n * 0.09; if (v < 0) continue; A.put(c, D.mound(S * 0.66, (Math.floor(time * 12) + n) % 2), a.x + (b.x - a.x) * v, y0 + (y1 - y0) * v, k * (1 - n * 0.2)); } });
  }
  // Somebody new: how they look, and how a mole looks that pretends to be them.
  function meet(c) {
    var t = intro.t, a = Math.min(1, t * 6, (1.75 - t) * 6), w = Math.min(st.w - 40, 330), h = w * 0.5, x = st.w / 2, y = Math.max(q.top + h * 0.75, st.h * 0.52), s = w * 0.29; c.save(); c.globalAlpha = a; c.translate(x, y); c.scale(0.9 + a * 0.1, 0.9 + a * 0.1); A.R(c, -w / 2 - 4, -h / 2 - 4, w + 8, h + 8, 24, '#2a1c3a'); A.R(c, -w / 2, -h / 2, w, h, 20, '#fff3dc'); A.R(c, 0, -h / 2, w / 2, h, [0, 20, 20, 0], '#ffd9dc');
    [0, 1].forEach(function (m) { var px = (m ? 1 : -1) * w * 0.25, o = made(intro.kind, !!m, g.wave < 2 ? 0 : g.wave < 4 ? 1 : 2, g.wave < 4 ? [] : ['nose', 'claws'], 0); c.save(); c.beginPath(); c.rect(px - w * 0.24, -h / 2, w * 0.48, h - 6); c.clip(); A.put(c, D.who(o, s, ''), px, h * 0.2, 1); A.put(c, D.hands(o, s), px, h * 0.2 + s * 0.32, 1); c.restore(); c.save(); c.translate(px + w * 0.17, -h * 0.34); A.D(c, 0, 0, 15, '#2a1c3a'); A.D(c, 0, 0, 12.4, m ? '#ff4f6a' : '#3fbf74'); A.P(c, m ? 'M-5 -5 L5 5 M5 -5 L-5 5' : 'M-6 0 L-2 5 L6 -5', null, '#fff', 4); c.restore(); if (m) A.put(c, D.mallet(44), px + w * 0.16, h * 0.28, 1, Math.sin(time * 14) * 0.3); }); c.restore();
  }
  function help(c) { var low = null; g.out.forEach(function (o) { if (o.mole && o.state === 'up') low = o; }); if (!low || EndlessKit.mouse) return; var p = q.at(low.spot); K.hand(c, p.x + 6, p.y - q.size * 0.3, 80, Math.sin(time * 12) > 0 ? 1 : 0, 1); }

  // ---------- moving pictures before the first round ----------
  function film(then) {
    ShowMe.first({ key: 'molesindisguise.intro', secs: 9, skipAt: { right: 12, top: 62 }, then: then, script: function* (h) {
      g = R.newGame(4); mode = 'film'; clear(); g.wave = 1; g.rest = 0; g.end = 99; g.boss = { state: 'none' }; g.plan = []; var A1 = q.wide ? [1, 6, 9] : [1, 3, 8];
      function put(spot, kind, mole, quality, up) { var o = made(kind, mole, quality, [], spot); o.from = (spot + 1) % 12; o.t = mole ? -R.DIG : 0; o.up = up; o.state = mole ? 'dig' : 'up'; g.out.push(o); if (mole) events(); K.sfx(mole ? 'dig' : 'pop'); return o; }
      function face(o) { return function () { var p = q.at(o.spot); return { x: p.x, y: p.y - q.size * 0.4 }; }; }
      var m = put(A1[0], 'dog', true, 0, 9); yield h.go(function () { return { x: st.w * 0.7, y: st.h * 0.8 }; }, 0.4); yield 0.7; yield h.go(face(m), 0.45); yield h.tap(function () { hit(m.spot); }); yield 0.35;
      var f = put(A1[1], 'dog', false, 0, 1.7); yield h.go(face(f), 0.4); h.mark(false, face(f)()); yield 1.4; var a = put(A1[2], 'cat', true, 1, 9), b = put(A1[0], 'cat', false, 0, 2.6); yield 0.95; yield h.go(face(a), 0.4); yield h.tap(function () { hit(a.spot); }); h.hide(); yield 1.2; b.up = 0;
    } });
  }

  st.fit(); kit.home(); K.loop(frame, st).start();
  window.__game = { game: function () { return g; }, kit: kit, stage: st, mode: function () { return mode; }, bot: function (sharp) { var old = R.step; R.step = function (x, dt) { if (mode === 'play') R.bot(x, sharp === undefined ? 0.7 : sharp); old(x, dt); }; }, at: function (w) { g.wave = w - 1; } };
})();
