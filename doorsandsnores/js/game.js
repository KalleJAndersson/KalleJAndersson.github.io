/* Doors & Snores: screens, input and drawing. Rules in rules.js, looks in draw.js, the frame in shared/endless.js. */
(function () {
  'use strict';
  var R = window.Rules, K = window.PlayKit, A = window.Art, D = window.Draw, $ = function (id) { return document.getElementById(id); };
  var st = K.stage($('stage')), g = R.newGame(2), mode = 'title', time = 0, L = { k: 4, x: 0, y: 76 }, fx = EndlessKit.fx(), shake = 0, red = 0, enter = 1, wob = {}, fly = null, night = 0, snore = 0, idle = 0, auto = 0, press = {}, half = 0;
  var S = {}; window.Shapes.forEach(function (s) { S[s.id] = s; });
  var SAY = { key: 'Find the key!', match: 'Which key fits?', order: 'Same order!', count: 'How many?', dark: 'Lights off?', shadow: 'Whose shadow?' };
  K.sounds({
    press: [['sine', 520, 700, 0.08, 0.16]], dial: [['square', 900, 700, 0.03, 0.05], ['sine', 440, 520, 0.05, 0.12]], found: [['triangle', 784, 784, 0.08, 0.16], ['triangle', 1175, 1175, 0.18, 0.16, 0.08]], empty: [['sawtooth', 210, 150, 0.12, 0.05]], lamp: [['square', 1400, 900, 0.03, 0.06]],
    half: [['triangle', 523, 784, 0.16, 0.18]], open: [['triangle', 523, 523, 0.08, 0.18], ['triangle', 659, 659, 0.08, 0.18, 0.08], ['triangle', 784, 784, 0.08, 0.18, 0.16], ['triangle', 1047, 1047, 0.24, 0.2, 0.24], ['sawtooth', 90, 150, 0.35, 0.05, 0.1]],
    noise: [['square', 160, 90, 0.18, 0.13], ['sawtooth', 700, 200, 0.25, 0.1], ['square', 240, 120, 0.2, 0.08, 0.1]], snore: [['sawtooth', 62, 88, 0.7, 0.035], ['sine', 500, 260, 0.6, 0.02, 0.85]], grunt: [['sawtooth', 120, 80, 0.3, 0.1]], roar: [['sawtooth', 140, 60, 0.9, 0.2], ['square', 90, 50, 0.8, 0.1]], over: [['triangle', 440, 220, 0.4, 0.2, 0.7], ['triangle', 330, 110, 0.7, 0.2, 1]]
  });
  var kit = EndlessKit.create({
    hud: '<span id="mult" aria-label="Points times">×1</span><span id="doors" aria-label="Doors opened"></span>', dailyLabel: 'House of the day',
    badges: [
      { id: 'd5', icon: '🚪', name: 'Open 5 doors', test: function () { return g.doors >= 5; } },
      { id: 'quiet8', icon: '🤫', name: '8 doors without a sound', test: function () { return g.most >= 8; } },
      { id: 'fast', icon: '⚡', name: 'Open a door in 2 seconds', test: function () { return g.fast <= 2; } },
      { id: 'two5', icon: '🔐', name: 'Open 5 doors with two locks', test: function () { return g.twos >= 5; } },
      { id: 'd25', icon: '🏰', name: 'Open 25 doors', test: function () { return g.doors >= 25; } },
      { id: 'k25', icon: '👑', name: 'Score 25,000', test: function (r) { return r.score >= 25000; } }
    ],
    start: function (round) { g = R.newGame(round.seed); mode = 'play'; clear(); },
    home: function () { mode = 'title'; g = R.newGame(2); clear(); }
  });
  function clear() { fx.clear(); shake = red = night = idle = auto = half = 0; enter = 1; wob = {}; press = {}; fly = null; paint(); }
  function paint() { if (st.w) st.still(D.room(st.w, st.h, L, g.room)); }
  st.onfit = function () { var low = st.h < 560 ? 80 : 122; L.k = Math.min(st.w / 100, (st.h - 78 - low) / 140); L.x = (st.w - 100 * L.k) / 2; L.y = 78; L.troll = Math.min(100, st.w / 4.1, 100); K.dropPics(); paint(); var k = L.k, l = [0, 1, 2].map(function (m) { return function () { D.troll(L.troll, m); }; }); ['wait', 'joy', 'eek'].forEach(function (m) { l.push(function () { D.guest(k * 21, m); }); }); R.SHAPES.concat(R.COLORS).forEach(function (s) { l.push(function () { D.button(s, 17.6 * k, ''); D.button(s, 17.6 * k, 'lit'); }); }); R.CRITTERS.forEach(function (s) { l.push(function () { D.critter(s, 9.4 * k, 0); D.critter(s, 9.4 * k, 1); }); }); R.ITEMS.forEach(function (s) { l.push(function () { D.item(S[s], 17 * k); }); }); EndlessKit.warm(l); };
  function X(x) { return L.x + x * L.k; } function Y(y) { return L.y + y * L.k; }

  // ---------- tap ----------
  function hit(px, py) { var x = (px - L.x) / L.k, y = (py - L.y) / L.k, best = null, d = 1e9; R.targets(g).forEach(function (t) { var dx = Math.max(0, Math.abs(x - t.x) - t.w / 2), dy = Math.max(0, Math.abs(y - t.y) - t.h / 2), q = Math.hypot(dx, dy); if (q < d && q < 2.4) { d = q; best = t; } }); return best; }
  $('stage').addEventListener('pointerdown', function (e) { if (mode !== 'play' || e.button > 0 || enter < 0.5) return; var t = hit(e.clientX, e.clientY); if (t) go(t.id); });
  function go(id) { idle = 0; press[id] = 1; R.tap(g, id); events(); }

  function events() {
    g.events.splice(0).forEach(function (e) {
      var quiet = mode === 'title', s = quiet ? function () { /* the title is silent */ } : K.sfx, t = e.id && place(e.id), x = t ? X(t.x) : X(50), y = t ? Y(t.y) : Y(70);
      if (e.type === 'room') { enter = 0; wob = {}; press = {}; fly = null; idle = 0; half = 0; auto = -1.6; paint(); if (!quiet) say(); }
      if (e.type === 'press') { s('press', Math.pow(1.122, e.n)); fx.ring(x, y, 6 * L.k, '#ffe27a'); }
      if (e.type === 'dial') s('dial', 1 + e.n * 0.06);
      if (e.type === 'lamp') s('lamp');
      if (e.type === 'found') { s('found'); wob[e.id] = 1; fly = { x: x, y: y, t: 0 }; fx.burst(x, y, 12, ['#ffe27a', '#fff'], 220, 4, 80); }
      if (e.type === 'empty') { s('empty'); wob[e.id] = 1; fx.burst(x, y, 6, ['rgba(255,255,255,.7)', '#d9cdb8'], 90, 5, -40); }
      if (e.type === 'noise') { s('noise'); s('grunt'); shake = 0.7; red = 1; wob[e.id] = 1; if (!quiet) { K.buzz(80); fx.word('−4 s', x, y - 14, true); } }
      if (e.type === 'half') { s('half'); half = 1; fx.burst(X(50), Y(72), 16, ['#ffe27a', '#fff', '#7fe0a4'], 260, 4, 120); if (!quiet) setTimeout(say, 60); }
      if (e.type === 'open') { s('open', 1 + Math.min(8, g.clean) * 0.02); if (!quiet) { K.buzz(22); fx.word('+' + e.points.toLocaleString('en'), X(50), Y(46), true); if (e.quick > 0.72) fx.word('Quick!', X(50), Y(60)); } fx.burst(X(50), Y(70), 22, ['#ffe27a', '#fff', '#ff9ec4', '#8fe0fa'], 340, 5, 160); }
      if (e.type === 'over') { if (quiet) { g = R.newGame(2 + Math.floor(time)); clear(); } else over(); }
    });
  }
  function say() { var k = R.lock(g); if (k && mode === 'play' && kit.once('say-' + k.type)) { kit.once('say-' + k.type, true); kit.toast(SAY[k.type]); } }
  function place(id) { var l = R.targets(g).concat(g.room.spots), i; for (i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return places[id]; }
  var places = {};
  function over() {
    mode = 'over'; K.sfx('roar'); K.sfx('over'); shake = 1; var c = document.createElement('canvas'), q = c.getContext('2d'); c.width = 520; c.height = 230; c.style.width = '260px'; q.scale(2, 2); q.fillStyle = A.lin(q, 0, 115, '#665fa0', '#7870b3'); q.fillRect(0, 0, 260, 115); var f = D.leaf(L.k, g.room.tone); q.drawImage(f, 180, 14, 52, 84); q.fillStyle = '#7a4c35'; q.fillRect(0, 97, 260, 20); A.put(q, D.troll(L.troll, 2), 96, 74, 0.42 * 100 / L.troll); A.put(q, D.guest(L.k * 21, 'eek'), 206, 80, 0.62 * 82 / (L.k * 21));
    kit.finish({ score: g.score, title: 'Who’s there?!', quip: g.doors + (g.doors === 1 ? ' door' : ' doors') + ' opened' + (g.most > 2 ? ' · ' + g.most + ' in a row without a sound' : ''), pic: c, wait: 1400 });
  }

  // ---------- every frame ----------
  function frame(dt) {
    time += dt; shake = Math.max(0, shake - dt * 2.2); red = Math.max(0, red - dt * 2); half = Math.max(0, half - dt * 2.5); enter = Math.min(1, enter + dt * 2.8); idle += dt; night += ((g.room.dark ? 1 : 0) - night) * Math.min(1, dt * 12);
    Object.keys(wob).forEach(function (k) { wob[k] = Math.max(0, wob[k] - dt * 2.2); }); Object.keys(press).forEach(function (k) { press[k] = Math.max(0, press[k] - dt * 6); }); if (fly) { fly.t += dt * 2.6; if (fly.t >= 1) fly = null; }
    if (mode !== 'over') {
      if (mode === 'title') { auto += dt; g.sleep = Math.max(g.sleep, 30); if (auto > 1.1 && !g.room.open) { auto = R.lock(g) && R.lock(g).type === 'count' ? 0.7 : 0.35; R.tap(g, R.answer(g)); } }
      if (!(mode === 'play' && g.n === 1 && !g.room.open && kit.once('first') && g.inRoom > 1)) R.step(g, dt); if (g.n > 1 && mode === 'play') kit.once('first', true); events();
    }
    if (mode === 'play') { kit.score(g.score); K.text($('mult'), '×' + R.mult(g)); K.text($('doors'), '🚪 ' + g.doors); snore += dt; if (snore > 2.6) { snore = 0; K.sfx('snore', g.sleep < 12 ? 1.3 : 1); } }
    draw(dt);
  }
  function draw(dt) {
    var c = st.ctx, k = L.k, r = g.room, w = g.walk > 0 ? 1.05 - g.walk : 0, z, e, t; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#0e0a1c'; c.fillRect(0, 0, st.cv.width, st.cv.height); c.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
    if (shake > 0 && !K.calm) c.translate(Math.sin(time * 71) * shake * 7, Math.cos(time * 63) * shake * 6);
    // through the door: the picture grows around it
    z = 1; if (w > 0.45) { t = (w - 0.45) / 0.6; z = 1 + t * t * 3.2; } else if (enter < 1) z = 0.86 + 0.14 * (1 - Math.pow(1 - enter, 3));
    c.save(); if (z !== 1 && !K.calm) { c.translate(X(50), Y(74)); c.scale(z, z); c.translate(-X(50), -Y(74)); }
    c.drawImage(st.back, 0, 0, st.w, st.h); inside(c, dt, w); c.restore();
    e = w > 0.6 ? (w - 0.6) / 0.42 : enter < 0.6 ? 1 - enter / 0.6 : 0; if (e > 0) { c.fillStyle = 'rgba(14,10,28,' + Math.min(1, e) + ')'; c.fillRect(-20, -20, st.w + 40, st.h + 40); }
    troll(c); if (mode !== 'title') meter(c); fx.draw(c, dt);
    if (red > 0) { c.fillStyle = 'rgba(255,50,70,' + red * 0.25 + ')'; c.fillRect(-20, -20, st.w + 40, st.h + 40); }
    if (mode === 'play' && !r.open && enter >= 1) hint(c); void k;
  }
  function inside(c, dt, w) {
    var k = L.k, r = g.room, q = R.lock(g), all = r.locks, i, o, t, s, x, y, open = Math.min(1, w / 0.4), M = function (a) { return all.filter(function (l) { return l.type === a; })[0]; };
    if (night < 0.98) { A.put(c, D.glow(60 * k, '255,214,140', 0.22), X(50), Y(30), 2.6); }
    // shelf: books, bottles or keys
    o = M('order'); if (o) { for (i = 0; i < o.len; i++) { x = 50 + (i - (o.len - 1) / 2) * (o.how === 'size' ? 14.5 : 11.5); if (o.how === 'size') A.put(c, D.bottle(o.row[i], o.sizes[i], 18 * k), X(x), Y(21), 1); else A.put(c, D.book(o.row[i], i, 19 * k), X(x), Y(20.6), 1); } }
    o = M('match'); if (o && !(all.indexOf(o) < r.at)) { x = o.keys.length; for (i = 0; i < x; i++) { t = 50 + (i - (x - 1) / 2) * 76 / x; s = Math.sin(time * 1.6 + i) * 0.05 + (wob['hook' + i] ? Math.sin(time * 30) * wob['hook' + i] * 0.3 : 0); if (fly && fly.hook === i) continue; A.put(c, D.key(o.keys[i], o.tones[i % 5], 21 * k), X(t), Y(19), 1 + (press['hook' + i] || 0) * 0.15, s); } }
    o = M('shadow'); if (o) { A.put(c, D.glow(46 * k, '255,220,130', 0.5), X(14), Y(50), 2); A.put(c, D.shade(S[o.need], o.turn, 24 * k), X(14), Y(50), 1 + Math.sin(time * 9) * 0.008); candle(c, 14, 70); }
    if (M('dark')) A.put(c, D.lamp(20 * k, r.dark ? 0 : 1), X(50), Y(18), 1, Math.sin(time * 1.3) * 0.03);
    door(c, open, q); o = M('order'); if (o) arrow(c, o.how);
    r.spots.forEach(function (p, n) {
      var a = wob[p.id] || 0, here = q && q.type === 'key' && q.at === p.id, big = Math.max(p.w, p.h * 0.9) * k * 1.06, dy = 0, tilt = a ? Math.sin(time * 26) * a * 0.2 : 0; if (p.kind === 'rug') big = 36 * k; if (p.open) tilt += p.on === 'wall' ? 0.3 : 0.16;
      if (p.on !== 'wall' && p.kind !== 'rug') A.O(c, X(p.x), Y(p.y + p.h * 0.5 - 0.5), p.w * 0.5 * k, 2 * k, 'rgba(30,10,20,.28)');
      if (here && !p.open) A.put(c, D.goldkey(11 * k), X(p.x + (p.x > 50 ? -1 : 1) * p.w * (p.kind === 'rug' ? 0.5 : 0.36)), Y(p.y - p.h * (p.kind === 'rug' ? 0.32 : 0.4)), 1, p.x > 50 ? -1.2 : 0);
      A.put(c, D.thing(p.kind, n + r.n, big), X(p.x), Y(p.y + dy) - a * 6, 1 + (press[p.id] || 0) * 0.06, tilt);
      if (here && !p.open) { t = (time + n * 0.3) % 1.5; if (t < 0.5) glint(c, X(p.x + (p.x > 50 ? -1 : 1) * p.w * 0.4), Y(p.y - p.h * 0.42), Math.sin(t * 6.28) * 5.5 * k); }
    });
    r.critters.forEach(function (o, n) { t = Math.sin(time * 1.4 + n * 2); y = o.y + (o.kind === 'moth' ? t * 0.9 : 0); if (o.kind === 'spider' && o.y < 104) { c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(X(o.x), Y(o.y - 14)); c.lineTo(X(o.x), Y(y)); c.stroke(); } A.put(c, D.critter(o.kind, 9.6 * k, Math.floor(time * (o.kind === 'moth' ? 7 : 1.5) + n) % 2), X(o.x), Y(y), 1, t * 0.09); });
    guest(c, w);
    if (night > 0.02) { c.save(); c.globalAlpha = night; c.fillStyle = 'rgba(10,8,34,.86)'; c.fillRect(-st.w, -st.h, st.w * 3, st.h * 3); o = M('dark'); if (o) { o.marks.forEach(function (m, n) { A.put(c, D.mark(m.shape, 21 * k), X(m.x), Y(m.y), 1 + Math.sin(time * 3 + n) * 0.05); }); if (q === o) panel(c, q, true); } A.put(c, D.lamp(20 * k, 0), X(50), Y(18), 1, Math.sin(time * 1.3) * 0.03); c.restore(); }
    if (fly) { t = K.ease(fly.t, 0, 1); A.put(c, D.goldkey(13 * k), fly.x + (X(50) - fly.x) * t, fly.y + (Y(72) - fly.y) * t - Math.sin(t * 3.14) * 40, 1 + Math.sin(t * 3.14) * 0.5, t * 6.28); }
  }
  function glint(c, x, y, r) { c.fillStyle = '#fff'; c.beginPath(); for (var i = 0; i < 8; i++) { var a = i * 0.7854, q = i % 2 ? r * 0.2 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); }
  function candle(c, x, y) { var k = L.k; A.R(c, X(x) - 1.6 * k, Y(y), 3.2 * k, 6 * k, 3, '#fff6e0'); A.R(c, X(x) - 4 * k, Y(y + 5.6), 8 * k, 1.8 * k, 4, '#c98d2c'); var f = 1 + Math.sin(time * 13) * 0.12; A.O(c, X(x), Y(y - 1.8), 1.3 * k, 2.6 * k * f, '#ffb52e'); A.O(c, X(x), Y(y - 1.2), 0.7 * k, 1.5 * k * f, '#fff3b8'); }
  // Which way to read the shelf
  function arrow(c, how) {
    var k = L.k, x = X(50), y = Y(33), s = Math.sin(time * 5) * 0.7 * k, d = how === 'left' ? -1 : 1, i; A.R(c, x - 13 * k, y - 3.3 * k, 26 * k, 6.6 * k, 3.3 * k, how === 'right' ? 'rgba(30,18,48,.75)' : '#e5404e'); c.fillStyle = c.strokeStyle = '#fff'; c.lineWidth = 0.9 * k; c.lineCap = c.lineJoin = 'round';
    if (how === 'size') { for (i = 0; i < 4; i++) K.disc(c, x + (-8 + i * 5.2) * k, y, (0.7 + i * 0.55) * k * (Math.floor(time * 3) % 5 === i ? 1.25 : 1), '#fff'); return; }
    c.beginPath(); c.moveTo(x - d * 8 * k + s * d, y); c.lineTo(x + d * 8 * k + s * d, y); c.moveTo(x + d * 5.6 * k + s * d, y - 1.9 * k); c.lineTo(x + d * 8 * k + s * d, y); c.lineTo(x + d * 5.6 * k + s * d, y + 1.9 * k); c.stroke();
  }
  function door(c, open, q) {
    var k = L.k, B = R.DOOR, x = X(B.x), y = Y(B.y), wide = 1 - K.ease(open, 0, 1) * 0.86; if (open > 0) { c.save(); K.box(c, x, y, B.w * k, B.h * k, [12 * k, 12 * k, 0, 0]); c.clip(); c.fillStyle = A.lin(c, y, y + B.h * k, '#ffe9a8', '#ffb765'); c.fillRect(x, y, B.w * k, B.h * k); for (var i = -3; i < 4; i++) A.P(c, 'M' + X(50) + ' ' + Y(60) + ' L' + X(50 + i * 16 - 4) + ' ' + Y(120) + ' L' + X(50 + i * 16 + 4) + ' ' + Y(120) + 'Z', 'rgba(255,255,255,.3)'); c.restore(); }
    c.save(); c.translate(x, y); c.transform(wide, open * 0.05, 0, 1, 0, 0); c.drawImage(D.leaf(k, g.room.tone), 0, 0, B.w * k, B.h * k); c.restore(); if (open < 0.02 && q) panel(c, q, false);
    if (g.room.locks.length > 1 && open < 0.02) g.room.locks.forEach(function (l, n) { var done = n < g.room.at; K.disc(c, X(47 + n * 6), Y(43.6), 2.1 * k, '#3a2c44'); K.disc(c, X(47 + n * 6), Y(43.6), 1.5 * k, done ? '#7fe0a4' : '#ff5a6e'); });
  }
  function panel(c, q, dark) {
    var k = L.k, l = R.targets(g), i, t, s, a; if (!dark) c.drawImage(D.plate(k), X(29.5), Y(48), 41 * k, 50 * k); l.forEach(function (o) { places[o.id] = o; });
    if (q.type === 'key' || q.type === 'match') { var pulse = 1 + Math.sin(time * 4) * 0.02 + half * 0.1; K.disc(c, X(50), Y(72), 15 * k * pulse, '#2b2038'); K.disc(c, X(50), Y(71.4), 14 * k * pulse, '#d9a23c'); K.disc(c, X(50), Y(71.4), 11.8 * k * pulse, '#f5c95e'); c.save(); c.translate(X(50), Y(71.4)); if (q.type === 'key') { K.disc(c, 0, -2.4 * k, 3.6 * k, '#2b2038'); A.P(c, 'M' + -1.6 * k + ' 0 L' + -3 * k + ' ' + 7 * k + ' H' + 3 * k + ' L' + 1.6 * k + ' 0Z', '#2b2038'); } else { c.scale(k * 0.255, k * 0.255); D.shape(c, q.shape, '#2b2038', '#8a5a1c', 5); } c.restore(); return; }
    l.forEach(function (o) {
      i = +o.id.slice(-1); a = press[o.id] || 0; s = 1 - a * 0.1; t = X(o.x) + (wob[o.id] ? Math.sin(time * 60) * wob[o.id] * 5 : 0);
      if (o.id.slice(0, 3) === 'btn') { var w = Math.min(o.w, o.h) * k * 1.12; if (q.type === 'shadow') A.put(c, D.item(S[q.items[i]], w), t, Y(o.y), s); else { var name = q.buttons[i], lit = q.type === 'order' ? q.seq.slice(0, q.done).indexOf(name) >= 0 : q.lit.indexOf(name) >= 0; A.put(c, D.button(name, w, lit ? 'lit' : dark ? 'dark' : ''), t, Y(o.y), s); } }
      if (o.id.slice(0, 4) === 'dial') { A.R(c, t - o.w * k / 2, Y(o.y - o.h / 2) + 3, o.w * k, o.h * k, 9, '#2b2038'); A.R(c, t - o.w * k / 2, Y(o.y - o.h / 2) + a * 3, o.w * k, o.h * k - 2, 9, '#fff3dc'); A.put(c, D.critter(q.what[i], Math.min(13, o.h * 0.95) * k, 0), t - o.w * k * 0.25, Y(o.y), 1); A.put(c, A.word(q.set[i], Math.round(Math.min(11, o.h * 0.72) * k), '#4c3a63', 'none'), t + o.w * k * 0.2, Y(o.y) + 1, 1 + a * 0.25); }
      if (o.id === 'ok') { A.R(c, t - o.w * k / 2, Y(o.y - o.h / 2) + 5, o.w * k, o.h * k - 2, 11, '#1f6e3e'); A.R(c, t - o.w * k / 2, Y(o.y - o.h / 2) + a * 4, o.w * k, o.h * k - 3, 11, '#58c47a'); c.strokeStyle = '#fff'; c.lineWidth = 1.5 * k; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(t - 3 * k, Y(o.y) + a * 4); c.lineTo(t - 0.8 * k, Y(o.y + 2.2) + a * 4); c.lineTo(t + 3.6 * k, Y(o.y - 2.4) + a * 4); c.stroke(); }
    });
  }
  function guest(c, w) {
    var k = L.k, t = Math.min(1, w / 0.6), x = 73.5, y = 108, m = mode === 'over' || red > 0.2 ? 'eek' : g.room.open || half > 0 ? 'joy' : 'wait', s = 1, hop = m === 'joy' ? Math.abs(Math.sin(time * 11)) * 5 : Math.abs(Math.sin(time * 2.2)) * 0.8; if (w > 0) { x += (50 - x) * t; y -= 5 * t; s = 1 - t * 0.25; } if (enter < 1 && w === 0) hop += (1 - enter) * 8;
    A.O(c, X(x), Y(y + 6.6), 6 * k * s, 1.4 * k, 'rgba(30,10,20,.3)'); A.put(c, D.guest(21 * k, m), X(x), Y(y - 2.5 - hop), s, Math.sin(time * 2.2) * 0.04);
  }
  function troll(c) {
    var low = g.sleep / R.FULL, m = mode === 'over' ? 2 : low < 0.26 || red > 0.3 ? 1 : 0, b = Math.sin(time * (m ? 3.4 : 2.1)), size = L.troll * 100 / 100, h = size * 2.2, y = st.h - h * 0.34 + (mode === 'title' ? -168 : 0) + (mode === 'over' ? -h * 0.2 : 0) + (m === 1 && low < 0.26 ? Math.sin(time * 40) * 1.2 : 0), x = st.w / 2;
    if (mode === 'title') { var q = c.createLinearGradient(0, y + h * 0.3, 0, y + h * 0.55); q.addColorStop(0, 'rgba(43,28,60,0)'); q.addColorStop(1, 'rgba(43,28,60,1)'); c.fillStyle = q; c.fillRect(-10, y + h * 0.3, st.w + 20, st.h); }
    c.save(); c.translate(x, y + h * 0.5); c.scale(1 - b * 0.006, 1 + b * 0.018); A.put(c, D.troll(size, m), 0, -h * 0.5, 1); c.restore();
    if (m < 2) { var r = (0.5 + 0.5 * b) * size * 0.15 + 5; K.disc(c, x + size * 0.2 + r * 0.6, y + size * 0.5 - r * 0.7, r, 'rgba(190,232,255,.6)'); K.disc(c, x + size * 0.2 + r * 0.3, y + size * 0.5 - r * 1.05, r * 0.24, '#fff'); if (!m) for (var i = 0; i < 3; i++) { var t = (time * 0.42 + i / 3) % 1; c.globalAlpha = Math.sin(t * 3.14); A.put(c, A.word('Z', 22 + i * 4, '#fff', '#4a3a66'), x + size * (0.9 + t * 0.6), y - size * (0.1 + t * 0.9), 0.7 + t * 0.6, 0.2); c.globalAlpha = 1; } }
  }
  function meter(c) {
    var w = Math.min(st.w * 0.86, 440), x = (st.w - w) / 2, y = 61, k = Math.max(0, g.sleep / R.FULL), low = k < 0.26; if (st.h < 560) y = 56; A.R(c, x, y, w, 16, 8, 'rgba(15,10,35,.7)'); if (k > 0.03) A.R(c, x + 3, y + 3, (w - 6) * k, 10, 5, low ? (Math.sin(time * 14) > 0 ? '#ff5a6e' : '#ffb0b8') : '#9fd8ff'); K.disc(c, x + 2, y + 8, 14, '#4a3f8f'); c.save(); c.translate(x + 2, y + 8); c.scale(0.3, 0.3); D.shape(c, 'moon', '#ffe27a', '#ffe27a', 1); c.restore();
  }
  // A hand shows the first door, and helps whoever is stuck early on.
  function hint(c) {
    var first = g.n === 1 && kit.once('first'), id = R.answer(g), t, k; if (!id || !(first ? idle > 0.7 : g.n < 7 && idle > 6 && g.inRoom > 6)) return; t = place(id); if (!t) return; k = time % 1.1; K.hand(c, X(t.x), Y(t.y), 96, k < 0.6 ? K.ease(k, 0.15, 0.4) : 1 - K.ease(k, 0.6, 0.85));
  }
  st.fit(); kit.home(); K.loop(frame, st).start();
  window.__game = { game: function () { return g; }, kit: kit, stage: st, mode: function () { return mode; }, layout: L, go: go };
})();
