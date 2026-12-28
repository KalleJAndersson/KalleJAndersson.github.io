/* Bubble & Squeak: screens, input and drawing. Rules in rules.js, looks in draw.js, the frame in shared/endless.js. */
(function () {
  'use strict';
  var R = window.Rules, K = window.PlayKit, A = window.Art, D = window.Draw, $ = function (id) { return document.getElementById(id); };
  var st = K.stage($('stage')), g = R.newGame(5), mode = 'title', time = 0, L = {}, fx = EndlessKit.fx(), angle = -Math.PI / 2, aiming = false, seen = null, seenKey = '', falls = [], fliers = [], waves = [], slide = 0, shake = 0, pose = 'aim', poseT = 0, danger = 0, demo = null, rnd = R.rng(9);
  K.sounds({
    shoot: [['sine', 300, 900, 0.12, 0.14]], land: [['sine', 520, 380, 0.07, 0.14]], pop: [['sine', 700, 1500, 0.07, 0.2], ['triangle', 880, 1175, 0.12, 0.12, 0.03]], squeak: [['sine', 1500, 2300, 0.07, 0.09], ['sine', 2300, 1700, 0.09, 0.08, 0.07]],
    drop: [['triangle', 900, 260, 0.35, 0.16]], row: [['square', 130, 90, 0.12, 0.08], ['sawtooth', 300, 160, 0.25, 0.04, 0.05]], swap: [['triangle', 500, 720, 0.08, 0.14]], cheese: [['triangle', 659, 659, 0.1, 0.18], ['triangle', 988, 988, 0.25, 0.18, 0.1]], boom: [['sawtooth', 220, 50, 0.4, 0.16], ['sine', 120, 40, 0.5, 0.3]],
    clear: [['triangle', 523, 523, 0.1, 0.2], ['triangle', 659, 659, 0.1, 0.2, 0.1], ['triangle', 784, 784, 0.1, 0.2, 0.2], ['triangle', 1047, 1047, 0.4, 0.2, 0.3]], alarm: [['square', 440, 400, 0.09, 0.05], ['square', 440, 400, 0.09, 0.05, 0.16]], over: [['triangle', 440, 220, 0.4, 0.2], ['triangle', 330, 110, 0.7, 0.2, 0.3]]
  });
  var kit = EndlessKit.create({
    hud: '<span id="wheel" aria-label="Colours turn in this order: pink, yellow, green, blue, purple, pink"></span>', dailyLabel: 'Bath of the day',
    badges: [
      { id: 'chain3', icon: '💥', name: 'Make a chain of 3', test: function () { return g.best >= 3; } },
      { id: 'mice25', icon: '🐭', name: 'Free 25 mice in a round', test: function () { return g.mice >= 25; } },
      { id: 'ten', icon: '🫧', name: 'Pop 10 bubbles at once', test: function () { return g.most >= 10; } },
      { id: 'chain6', icon: '🌈', name: 'Make a chain of 6', test: function () { return g.best >= 6; } },
      { id: 'clear', icon: '✨', name: 'Pop every bubble there is', test: function () { return g.clears >= 1; } },
      { id: 'k100', icon: '👑', name: 'Score 100,000', test: function (r) { return r.score >= 100000; } }
    ],
    start: function (round) { mode = 'play'; g = R.newGame(round.seed); reset(); if (kit.once('aim')) demo = teach(); },
    home: function () { mode = 'title'; g = R.newGame(5); reset(); }
  });
  $('play').insertAdjacentHTML('beforeend', '<button id="cheese"><span></span></button>');
  function reset() { fx.clear(); falls = []; fliers = []; waves = []; slide = 1; shake = 0; pose = 'aim'; angle = -Math.PI / 2; aiming = false; seenKey = ''; danger = 0; demo = null; $('cheese').said = ''; button(); }

  // ---------- where things are ----------
  st.onfit = function () {
    var w = st.w, h = st.h, top = 60, high = R.SHOOT.y + 2.5; L.u = Math.min(w / R.WIDTH, (h - top) / high, 27);
    L.x = (w - L.u * R.WIDTH) / 2; L.y = top + Math.max(0, h - top - high * L.u) * 0.12; L.w = L.u * R.WIDTH; L.h = L.u * high; L.sx = L.x + R.SHOOT.x * L.u; L.sy = L.y + R.SHOOT.y * L.u; L.line = L.y + (1 + (R.ROWS - 1) * R.ROW + 1.05) * L.u;
    L.tub = L.sy + L.u * 0.9; K.dropPics(); st.still(D.room(w, h, L, L.tub)); wheel();
    var list = []; [0, 1, 2, 3, 4].forEach(function (k) { list.push(function () { D.bubble(k, false, L.u); D.bubble(k, true, L.u); D.flier(k, L.u * 3.4); }); }); list.push(function () { D.bubble('soot', false, L.u); D.bubble('cheese', false, L.u); D.hero(L.u * 3.7, 'blow'); D.hero(L.u * 3.7, 'joy'); D.hero(L.u * 3.7, 'eek'); }); EndlessKit.warm(list);
  };
  function wheel() { var b = $('wheel'), c = document.createElement('canvas'), q; if (!b) return; b.textContent = ''; c.width = 5 * 42 + 8; c.height = 44; q = c.getContext('2d'); for (var i = 0; i < 5; i++) { q.drawImage(D.bubble(i, false, 20), 2 + i * 42, 7, 30, 30); q.strokeStyle = 'rgba(255,255,255,.8)'; q.lineWidth = 3; q.lineCap = 'round'; q.beginPath(); q.moveTo(35 + i * 42, 17); q.lineTo(40 + i * 42, 22); q.lineTo(35 + i * 42, 27); if (i < 4) q.stroke(); } b.appendChild(c); }
  function X(x) { return L.x + x * L.u; } function Y(y) { return L.y + y * L.u; }
  function button() { var b = $('cheese'), s = g.cheese + '|' + g.meter + '|' + g.now; if (b.said === s) return; b.said = s; K.text(b.firstChild, '🧀' + (g.cheese > 1 ? g.cheese : '')); b.style.setProperty('--full', g.meter / R.CHEESE * 100 + '%'); b.className = g.now === 'cheese' ? 'on' : g.cheese ? '' : 'none'; b.setAttribute('aria-label', 'Cheese bubble, ' + g.cheese + ' left. ' + g.meter + ' of ' + R.CHEESE + ' mice to the next'); }

  // ---------- aim, let go ----------
  function point(e) { var dx = e.clientX - L.sx, dy = e.clientY - L.sy; if (dy > -L.u * 0.8) return false; angle = Math.max(-Math.PI + 0.14, Math.min(-0.14, Math.atan2(dy, dx))); return true; }
  function swap() { if (R.swap(g)) K.sfx('swap'); }
  function fire() { if (mode !== 'play' || g.phase !== 'ready') return; if (R.shoot(g, angle)) { K.sfx('shoot'); K.buzz(6); say('blow', 0.35); if (demo !== null) { demo = null; kit.once('aim', true); } } }
  $('stage').addEventListener('pointerdown', function (e) { if (mode !== 'play' || e.button > 0) return; if (Math.hypot(e.clientX - L.sx - L.u, e.clientY - L.sy - L.u * 0.4) < L.u * 3.1) { swap(); return; } aiming = point(e); try { $('stage').setPointerCapture(e.pointerId); } catch (x) { /* made up by a test */ } });
  $('stage').addEventListener('pointermove', function (e) { if (mode !== 'play') return; if (e.pointerType === 'mouse' && !e.buttons) aiming = point(e); else if (aiming || e.buttons) aiming = point(e); });
  $('stage').addEventListener('pointerup', function (e) { if (mode !== 'play' || !aiming) return; if (point(e)) fire(); if (e.pointerType !== 'mouse') aiming = false; });
  $('stage').addEventListener('pointercancel', function () { aiming = false; });
  $('cheese').addEventListener('click', function () { if (mode === 'play' && R.cheese(g)) { K.sfx('cheese'); kit.once('cheese', true); button(); } });
  window.addEventListener('keydown', function (e) {
    if (mode !== 'play') return; var k = e.key;
    if (k === 'ArrowLeft' || k === 'ArrowRight') { angle = Math.max(-Math.PI + 0.14, Math.min(-0.14, angle + (k === 'ArrowLeft' ? -1 : 1) * (e.repeat ? 0.045 : 0.02))); aiming = true; e.preventDefault(); } else if (e.repeat) return; else if (k === ' ' || k === 'ArrowUp') { e.preventDefault(); if (document.activeElement) document.activeElement.blur(); fire(); } else if (k === 'ArrowDown' || k === 'x') swap(); else if (k === 'c') $('cheese').click();
  });
  function look() { var k = angle.toFixed(3) + '|' + g.shots + g.phase + g.now; if (k !== seenKey) { seenKey = k; seen = R.preview(g, angle); } return seen; }
  // The first shot of a new player: a good one, shown by a hand.
  function teach() { return R.aim(g, rnd, 140, 1); }
  function say(p, t) { pose = p; poseT = t; }

  function events() {
    g.events.splice(0).forEach(function (e) {
      var x = X(e.x || 0), y = Y(e.y || 0);
      if (e.type === 'land') { K.sfx('land'); }
      if (e.type === 'pop') {
        K.sfx('pop', 0.85 + Math.min(e.chain, 9) * 0.14); K.buzz(12); burst(e.list, true); fx.word('+' + e.points.toLocaleString('en'), x, y, e.chain > 1);
        if (e.chain > 1) { kit.toast('Chain ×' + e.chain); shake = Math.min(0.6, e.chain * 0.12); say('joy', 0.9); }
      }
      if (e.type === 'turn') { e.b.turn = 1; if (kit.once('splash') && mode === 'play') { kit.once('splash', true); setTimeout(function () { kit.toast('🎨 A pop recolours its neighbours'); }, 450); } }
      if (e.type === 'drop') { K.sfx('drop'); burst(e.list, false); fx.word('+' + e.points.toLocaleString('en'), X(e.list[0].x), Y(e.list[0].y) + 20, e.list.length > 5); if (e.list.length > 5) say('joy', 0.9); }
      if (e.type === 'boom') { K.sfx('boom'); shake = 0.7; K.buzz(50); fx.ring(x, y, L.u * 4, '#ffcf4a'); fx.burst(x, y, 26, ['#ffcf4a', '#ffb52e', '#fff'], 420, 6, 200); }
      if (e.type === 'cheese') { K.sfx('cheese'); kit.toast('🧀 A cheese bubble!'); }
      if (e.type === 'row') { slide = e.n; K.sfx('row'); }
      if (e.type === 'clear') { K.sfx('clear'); kit.toast('✨ All clean! +2,000'); say('joy', 1.6); }
      if (e.type === 'over' && mode === 'play') over();
    });
  }
  function burst(list, pop) {
    list.forEach(function (o, i) {
      var x = X(o.x), y = Y(o.y), C = o.b.soot ? ['#8c8a99', '#5b5a6b', '#fff'] : [D.HUES[o.b.c][0], D.HUES[o.b.c][1], '#fff'];
      if (pop) { fx.burst(x, y, 6, C, 190, 4, 120); if (i < 5) fx.ring(x, y, L.u * 0.8, C[1]); } else falls.push({ b: o.b, x: x, y: y, vx: (Math.random() - 0.5) * 110, vy: -60 - Math.random() * 90 });
      if (o.b.mouse && pop) free(o.b, x, y, i);
    });
  }
  function free(b, x, y, i) { fliers.push({ c: b.c, x: x, y: y, t: -(i % 4) * 0.06, s: Math.random() * 6 }); setTimeout(function () { K.sfx('squeak', 0.9 + Math.random() * 0.4); }, 90 + (i % 4) * 90); }
  function over() {
    mode = 'over'; say('eek', 9); K.sfx('over'); K.buzz(90);
    var c = document.createElement('canvas'), q = c.getContext('2d'), i; c.width = 520; c.height = 220; c.style.width = '260px'; q.scale(2, 2); q.fillStyle = '#235a72'; q.fillRect(0, 0, 260, 110); for (i = 0; i < 40; i++) A.R(q, (i % 10) * 27 + (Math.floor(i / 10) % 2) * 13 - 12, Math.floor(i / 10) * 27, 25, 25, 4, 'rgba(255,255,255,.06)');
    for (i = 0; i < 7; i++) A.put(q, D.bubble(i % 5, i % 3 === 1, 16), 20 + i * 37, 20 + (i % 2) * 14, 1); A.put(q, D.hero(42, 'joy'), 130, 74, 1); A.put(q, D.duck(40), 214, 78, 1); A.put(q, D.flier(1, 40), 48, 68, 1); q.drawImage(D.suds(260, 90, 0), 0, 78, 260, 90);
    kit.finish({ score: g.score, title: 'Bath time is over!', quip: '🐭 ' + g.mice + (g.mice === 1 ? ' mouse' : ' mice') + ' freed · longest chain ' + g.best, pic: c, wait: 1400 });
  }

  // ---------- every frame ----------
  function frame(dt) {
    time += dt; shake = Math.max(0, shake - dt * 1.6); slide = Math.max(0, slide - dt * (3 + slide * 2)); if (poseT > 0) { poseT -= dt; if (poseT <= 0) pose = 'aim'; }
    if (mode === 'play') {
      FairPlay.even(dt, function (p) { R.step(g, p); }); events(); kit.score(g.score); button();
      var deep = R.depth(g) >= R.ROWS - 1; danger += ((deep ? 1 : 0) - danger) * Math.min(1, dt * 5); if (deep && !g.warned) K.sfx('alarm'); g.warned = deep; if (deep && pose === 'aim') pose = 'eek'; else if (!deep && pose === 'eek') pose = 'aim';
      if (g.came > 3 && g.cheese && g.phase === 'ready' && deep && kit.once('cheese')) { kit.once('cheese', true); kit.toast('🧀 Try the cheese!'); }
    }
    draw(dt);
  }
  function draw(dt) {
    var c = st.ctx, i, o, p, u = L.u, k; st.paint(); c.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
    for (i = 0; i < 9; i++) { k = (A.rnd(i) + time * (0.018 + A.rnd(i + 4) * 0.02)) % 1; c.globalAlpha = 0.2; A.put(c, D.bubble(i % 5, false, 12 + A.rnd(i + 7) * 12), A.rnd(i + 20) * st.w + Math.sin(time * 0.7 + i) * 16, st.h * (1.05 - k * 1.15), 1); } c.globalAlpha = 1;
    if (mode === 'title') { title(c, dt); fx.draw(c, dt); return; }
    if (shake > 0 && !K.calm) c.setTransform(st.dpr, 0, 0, st.dpr, Math.sin(time * 71) * shake * 7 * st.dpr, Math.cos(time * 63) * shake * 6 * st.dpr);
    c.save(); c.beginPath(); c.rect(L.x - 12, L.y - u * 0.5, L.w + 24, st.h); c.clip();
    // the line the bubbles must not pass
    c.setLineDash([3, 12]); c.lineWidth = 3; c.lineCap = 'round'; c.strokeStyle = danger > 0.05 ? 'rgba(255,110,120,' + (0.45 + danger * 0.5 * Math.abs(Math.sin(time * 5))) + ')' : 'rgba(255,255,255,.22)'; c.beginPath(); c.moveTo(L.x + 8, L.line); c.lineTo(L.x + L.w - 8, L.line); c.stroke(); c.setLineDash([]);
    var way = mode === 'play' && g.phase === 'ready' && (aiming || demo !== null) ? (demo !== null && !aiming ? (angle = demo, look()) : look()) : null, popping = {}, turning = {};
    if (way) { way.pop.forEach(function (q) { popping[q[0] * 20 + q[1]] = 1; }); way.turn.forEach(function (q) { turning[q[0] * 20 + q[1]] = 1; }); }
    var off = slide * R.ROW * u, marks = [];
    R.each(g, function (b, r, col) {
      p = R.place(g, r, col); var x = X(p.x), y = Y(p.y) - off, s = 1; if (b.turn > 0) { s = 1 + Math.sin(b.turn * 3.14) * 0.24; b.turn = Math.max(0, b.turn - dt * 3); }
      if (danger > 0.3 && r >= R.ROWS - 2) x += Math.sin(time * 30 + b.id) * danger; if (popping[r * 20 + col]) { s = 1 + Math.sin(time * 11) * 0.055; marks.push([x, y, 0]); } else if (turning[r * 20 + col]) marks.push([x, y, b]);
      A.put(c, D.bubble(b.soot ? 'soot' : b.c, b.mouse, u), x, y, s * 0.985); if (b.turn > 0) { c.globalAlpha = b.turn; A.ring(c, x, y, u * (1.05 + (1 - b.turn) * 0.4), '#fff', 3); c.globalAlpha = 1; }
    });
    marks.forEach(function (m) { if (!m[2]) A.ring(c, m[0], m[1], u * 0.95, '#fff', 3); else { K.disc(c, m[0] + u * 0.6, m[1] + u * 0.6, u * 0.43, '#fff'); A.put(c, D.bubble((m[2].c + 1) % 5, false, u), m[0] + u * 0.6, m[1] + u * 0.6, 0.37); } });
    c.restore(); c.drawImage(D.pipe(L.w, u), L.x - 12, L.y - u * 1.15, L.w + 24, u * 2.4);
    if (way) aimLine(c, way);
    if (g.fly) { p = R.where(g.fly); A.put(c, D.bubble(g.fly.c, false, u), X(p.x), Y(p.y), 1); if (Math.random() < 0.5) fx.burst(X(p.x), Y(p.y), 1, 'rgba(255,255,255,.7)', 30, 3, 40); }
    bath(c, dt); fx.draw(c, dt);
    if (mode === 'play' && demo !== null && !aiming) { var e = way && way.pts[Math.min(1, way.pts.length - 1)], t = time % 1.8; if (e) K.hand(c, L.sx + (X(e.x) - L.sx) * 0.62, L.sy + (Y(e.y) - L.sy) * 0.62, 88, t < 1.2 ? K.ease(t, 0.2, 0.45) : 0, 0.95); }
    if (danger > 0.05) { k = c.createLinearGradient(0, L.line, 0, st.h); k.addColorStop(0, 'rgba(255,70,90,0)'); k.addColorStop(1, 'rgba(255,70,90,' + 0.25 * danger + ')'); c.fillStyle = k; c.fillRect(0, L.line, st.w, st.h); }
  }
  function aimLine(c, way) {
    var i, a, b, d, n, left = -(time * 46 % 17), u = L.u; c.fillStyle = 'rgba(255,255,255,.85)';
    for (i = 1; i < way.pts.length; i++) { a = way.pts[i - 1]; b = way.pts[i]; d = Math.hypot(b.x - a.x, b.y - a.y) * u; for (n = left + 17; n < d; n += 17) { c.beginPath(); c.arc(X(a.x) + (X(b.x) - X(a.x)) * n / d, Y(a.y) + (Y(b.y) - Y(a.y)) * n / d, 2.9, 0, 7); c.fill(); } left = n - 17 - d; }
    if (way.cell) { var p = way.pts[way.pts.length - 1]; c.globalAlpha = 0.5; A.put(c, D.bubble(g.now, false, u), X(p.x), Y(p.y), 0.96); c.globalAlpha = 1; A.ring(c, X(p.x), Y(p.y), u * 0.96, 'rgba(255,255,255,.8)', 2); }
  }
  // The bath: suds, the mouse with its pipe, the bubble to blow and the next one, and everything that falls in.
  function bath(c, dt) {
    var u = L.u, i, o, foam = L.sy + u * 0.75, bob = Math.sin(time * 1.6) * 3; c.drawImage(D.suds(st.w + 60, 130, 1), -30 + Math.sin(time * 0.5) * 10, foam - 34 + bob * 0.6, st.w + 60, 130);
    A.put(c, D.duck(u * 3.4), L.x + u * 15.3 + (st.w > L.w + 60 ? u * 4.4 : 0), foam - u * 1.1 + bob, 1, Math.sin(time * 1.2) * 0.07);
    for (i = falls.length - 1; i >= 0; i--) { o = falls[i]; o.vy += 1500 * dt; o.y += o.vy * dt; o.x += o.vx * dt; if (o.y > foam + 6) { fx.burst(o.x, foam, 5, ['#fff', o.b.soot ? '#8c8a99' : D.HUES[o.b.c][1]], 170, 4, 240); if (o.b.mouse) free(o.b, o.x, foam - u, i); falls.splice(i, 1); continue; } A.put(c, D.bubble(o.b.soot ? 'soot' : o.b.c, o.b.mouse, u), o.x, o.y, 1); }
    for (i = fliers.length - 1; i >= 0; i--) { o = fliers[i]; o.t += dt; if (o.t < 0) continue; var drift = Math.sin(o.t * 2.6 + o.s), low = foam + 10; o.y += (o.t < 0.35 ? -90 : 120) * dt; o.x += drift * 34 * dt; if (o.y > low) { fx.burst(o.x, low - 10, 6, ['#fff', '#d3e2f5'], 130, 4, 240); fliers.splice(i, 1); continue; } A.put(c, D.flier(o.c, u * 3.1), o.x, o.y - u * 0.8, Math.min(1, 0.4 + o.t * 2.4), drift * 0.14); }
    A.put(c, D.hero(u * 3.7, pose), L.sx - u * 2.35, L.sy - u * 0.62 + (pose === 'joy' ? -Math.abs(Math.sin(time * 10)) * 8 : bob * 0.4), 1);
    if (g.phase !== 'fly' && mode === 'play') { var pop = 1 + Math.sin(time * 3) * 0.03; A.put(c, D.bubble(g.now, false, u), L.sx, L.sy - u * 0.15, pop); }
    A.put(c, D.bubble(g.next, false, u), L.sx + u * 2.4, L.sy + u * 0.15, 0.7); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2.5; c.lineCap = 'round'; c.beginPath(); c.arc(L.sx + u * 1.5, L.sy - u * 0.4, u * 0.8, -2.5, -0.6); c.stroke();
    c.drawImage(D.suds(st.w + 60, 130, 0), -30 - Math.sin(time * 0.6) * 12, foam - 8 - bob * 0.5, st.w + 60, 130); if (foam + 118 < st.h) { c.fillStyle = '#f4f9ff'; c.fillRect(0, foam + 112, st.w, st.h); } if (st.h - foam > 118) D.tub(c, st.w, st.h, foam + 62);
    // drops: shots left until the next row
    for (i = 0; i < R.pace(g.came); i++) { var x = L.sx - (R.pace(g.came) - 1) * 8 + i * 16, y = Math.min(st.h - 16, foam + 38), on = i < g.until; A.P(c, 'M' + x + ' ' + (y - 9) + ' Q' + (x + 7.5) + ' ' + (y + 1) + ' ' + (x + 4.5) + ' ' + (y + 5) + ' Q' + x + ' ' + (y + 9) + ' ' + (x - 4.5) + ' ' + (y + 5) + ' Q' + (x - 7.5) + ' ' + (y + 1) + ' ' + x + ' ' + (y - 9) + 'Z', on ? (g.until === 1 ? '#ff6b81' : '#3fa9f5') : 'rgba(120,150,190,.25)'); }
  }
  function title(c, dt) {
    var small = st.h < 700, w = Math.min(st.w, 560), s = Math.min(w / 6.35, small ? 60 : 92), y = small ? 58 : Math.max(76, st.h * 0.12), low = st.h - (small ? 208 : 256), i;
    function line(t, yy, from) { t.split('').forEach(function (ch, n) { var k = K.ease(time - (n + from) * 0.06, 0, 0.4); A.put(c, D.letter(ch, (n * 2 + from) % 5, s * 1.02), st.w / 2 + (n - (t.length - 1) / 2) * s, yy + Math.sin(time * 1.7 + n * 0.8 + from) * 5 + (1 - k) * 80, k); }); }
    line('BUBBLE', y, 0); line('&', y + s * 0.92, 3); line('SQUEAK', y + s * 1.84, 1);
    var size = Math.min(150, (low - y - s * 2.2) * 0.56), hx = st.w / 2 - size * 0.18, mouth = low - size * 0.98;
    c.drawImage(D.suds(st.w + 60, 130, 1), -30 + Math.sin(time * 0.5) * 10, low - 58, st.w + 60, 130); A.put(c, D.duck(size * 0.62), st.w / 2 + Math.min(w * 0.36, 190), low - size * 0.3 + Math.sin(time * 1.6) * 4, 1, Math.sin(time * 1.2) * 0.08);
    for (i = 0; i < 6; i++) { var t = (time * 0.2 + i / 6) % 1, r = 26; c.globalAlpha = Math.min(1, (1 - t) * 4); A.put(c, D.bubble(i % 5, i % 2 === 0, r), hx + size * 0.5 + t * (st.w * 0.22) * (i % 3 - 0.6) + Math.sin(t * 9 + i) * 12, mouth - t * (mouth - y - s * 2.1), 0.2 + Math.min(0.8, t * 5)); } c.globalAlpha = 1;
    A.put(c, D.hero(size, 'blow'), hx, low - size * 0.72, 1); if (st.w > 380) A.put(c, D.flier(1, size * 0.6), st.w / 2 - Math.min(w * 0.36, 200), low - size * 1.1 + Math.sin(time * 1.3) * 8, 1, Math.sin(time) * 0.08);
    c.drawImage(D.suds(st.w + 60, 130, 0), -30 - Math.sin(time * 0.6) * 12, low - 34, st.w + 60, 130); D.tub(c, st.w, st.h, low + 22);
  }
  st.fit(); kit.home(); K.loop(frame, st).start();
  window.__game = { game: function () { return g; }, kit: kit, stage: st, mode: function () { return mode; }, layout: L, aim: function (a) { angle = a; aiming = true; }, fire: fire, best: function () { return R.aim(g, rnd, 40, 1); } };
})();
