/* Air Moose: screens, the one finger and what moves. Rules in rules.js, looks in draw.js, the frame in shared/levelkit.js. */
(function () {
  'use strict';
  var R = window.Rules, K = window.PlayKit, D = window.Draw;
  var $ = function (id) { return document.getElementById(id); };
  var st = K.stage($('stage')), dirty = true, land = 0, S = 22, cam = { x: 0, y: 0, z: 1 };      // S: pixels per metre when close
  var run = null, m = null, round = null, held = false, press = false, left = 0, ended = 0, time = 0, playing = false, tilt = 0;
  var puffs = [], words = [], flakes = [], falling = [], trail = [], shake = 0, flash = 0, squash = 0, hop = 0, flip = 0, chain = 0, chainT = 0, pips = 0;
  var filming = false, coach = 0, brake = 1, want = false, wantT = 0, guide = 0, missed = {};      // the helpers, see the end of the file

  var RAINBOW = ['#ff5b5b', '#ffa63d', '#ffe14d', '#5fd38a', '#58b7ff'];
  K.sounds({
    jump: [['sine', 300, 620, 0.18, 0.12]], land: [['triangle', 170, 90, 0.1, 0.24]], soft: [['triangle', 523, 784, 0.12, 0.18], ['sine', 1046, 1568, 0.16, 0.1, 0.06]], hard: [['triangle', 150, 60, 0.18, 0.4], ['square', 220, 90, 0.1, 0.06]], bird: [['sine', 1400, 2100, 0.07, 0.13], ['sine', 1700, 2400, 0.07, 0.1, 0.07]],
    off: [['sine', 1300, 700, 0.18, 0.1]], snowman: [['triangle', 240, 90, 0.16, 0.34], ['sine', 900, 500, 0.1, 0.08, 0.05]], cloud: [['sawtooth', 120, 50, 0.4, 0.16], ['square', 1800, 200, 0.12, 0.05]], turbo: [['triangle', 392, 784, 0.16, 0.2], ['triangle', 523, 1047, 0.16, 0.2, 0.12], ['triangle', 784, 1568, 0.45, 0.22, 0.24]], flock: [['sine', 1047, 1047, 0.09, 0.14], ['sine', 1319, 1319, 0.09, 0.14, 0.08], ['sine', 1568, 1568, 0.2, 0.14, 0.16]], smash: [['square', 180, 60, 0.12, 0.14], ['triangle', 500, 1200, 0.2, 0.2, 0.04]],
    spring: [['sine', 260, 900, 0.5, 0.16], ['sine', 390, 1300, 0.5, 0.08, 0.08]], call: [['triangle', 784, 784, 0.22, 0.16], ['triangle', 622, 622, 0.3, 0.16, 0.22]],
    win: [['triangle', 523, 523, 0.12, 0.2], ['triangle', 659, 659, 0.12, 0.2, 0.12], ['triangle', 784, 784, 0.12, 0.2, 0.24], ['triangle', 1047, 1047, 0.5, 0.22, 0.36]], lose: [['triangle', 330, 311, 0.25, 0.18], ['triangle', 262, 196, 0.6, 0.18, 0.24]]
  });
  function picture(w, h, draw) { var cv = document.createElement('canvas'); cv.width = w * 2; cv.height = h * 2; cv.style.width = w + 'px'; var c = cv.getContext('2d'); c.scale(2, 2); draw(c); return cv; }
  function hill(c, w, h) { c.fillStyle = '#dcebfa'; c.beginPath(); c.moveTo(0, h * 0.4); c.bezierCurveTo(w * 0.25, h * 0.4, w * 0.3, h, w * 0.5, h * 0.98); c.bezierCurveTo(w * 0.7, h * 0.96, w * 0.75, h * 0.5, w, h * 0.5); c.lineTo(w, h); c.lineTo(0, h); c.fill(); }
  var TWISTS = {
    2: function () { return { pic: picture(200, 110, function (c) { hill(c, 200, 110); D.put(c, D.moose('tuck'), 62, 40, 0.36, 0.7); D.put(c, D.bird(1, 1), 150, 24, 0.6); D.put(c, D.bird(1, 0), 178, 30, 0.6); }), text: 'Land where the snow goes down: smooth! Three smooth ones and the moose goes turbo.' }; },
    7: function () { return { pic: picture(90, 116, function (c) { D.put(c, D.snowman(0), 45, 58, 0.95); }), text: 'Snowmen! Fly over them, or lose two passengers and your speed.' }; },
    13: function () { return { pic: '♨️', text: 'Hot springs. Let go over the steam and it lifts you high.' }; },
    19: function () { return { pic: picture(150, 100, function (c) { D.put(c, D.cloud(0), 75, 50, 0.95); }), text: 'Storm clouds. Press to dive under them.' }; },
    25: function () { return { pic: '🌌', text: 'Night flight. Longer hills and higher jumps.' }; }
  };
  var kit = window.LevelKit.create({
    levels: 30, extra: 6, gate: 63, word: 'Flight', zones: ['Blue morning', 'Snowman ridge', 'Hot springs', 'Grumpy weather', 'Northern lights'], dailyLabel: 'Flight of the day', hud: '<span id="birds"></span>',
    twist: function (n) { return TWISTS[n] && TWISTS[n](); },
    badges: [
      { id: 'first', icon: '🎿', name: 'The first flight', test: function (r) { return r.won; } },
      { id: 'soft', icon: '☁️', name: 'Four soft landings in a row', test: function (r) { return r.row >= 4; } },
      { id: 'full', icon: '🐦', name: 'Every single bird on board', test: function (r) { return r.birds >= r.total; } },
      { id: 'kept', icon: '🧳', name: 'Thirty birds and not one lost', test: function (r) { return r.birds >= 30 && !r.lost; } },
      { id: 'high', icon: '🚀', name: 'Ten metres above the snow', test: function (r) { return r.top >= 10; } },
      { id: 'night', icon: '🌌', name: 'Under the northern lights', test: function (r, k) { return k.starsOf(25) > 0; } },
      { id: 'all', icon: '🫎', name: 'Captain of Air Moose', test: function (r, k) { return k.won() >= 30; } },
      { id: 'daily', icon: '📅', name: 'Five flights of the day', test: function (r, k) { return k.save.dailies >= 5; } }
    ],
    home: function () { playing = false; round = null; land = Math.min(4, Math.floor((Math.min(30, kit ? kit.next() : 1) - 1) / 6)); demo(); },
    start: function (r, wait) {
      if (r.n === 1 && !r.daily && !kit.total() && window.ShowMe) film(function () { fly(r, wait); }); else fly(r, wait);
    }
  });
  function fly(r, wait) {
    round = r; held = wait; playing = true; press = false; filming = false;
    land = r.daily ? r.seed % 5 : r.extra ? r.n % 5 : Math.floor((r.n - 1) / 6);
    coach = r.n === 1 && !r.daily && !kit.starsOf(1) ? 7 : 0;
    guide = r.daily ? (kit.won() < 6 ? 1 : 0) : r.n <= 6 || missed[r.n] ? 1 : r.n <= 12 ? 0.55 : 0;
    load(r.daily ? R.daily(r.seed) : R.level(r.n)); hud(); if (!wait) K.sfx('call');
  }
  function load(q) { run = q; m = R.skier(); m.y = R.ground(run, m.x); puffs = []; words = []; falling = []; trail = []; ended = 0; flip = chain = chainT = pips = 0; brake = 1; want = false; wantT = 0; tilt = -0.5; left = 0; dirty = true; cam.z = 1; aimCam(1); }
  function demo() { load(R.create(12, 4242)); m.x = 40; m.y = R.ground(run, 40); m.vx = 9; }
  function hud() {
    var n = R.stars(run, m.birds), next = run.need[Math.min(2, n)];
    $('birds').innerHTML = '★★★'.slice(0, n) + '<i>' + '☆☆☆'.slice(0, 3 - n) + '</i>';
    kit.info((round.daily ? '📅 ' : '') + '🐦 ' + m.birds + (n < 3 ? ' / ' + next : ' ✓'));
  }
  st.onfit = function () { K.dropPics(); dirty = true; if (run) aimCam(1); };

  // ---------- the one finger ----------
  var cv = $('stage'), fingers = 0;
  function down() { if (!playing || held || filming || kit.busy()) return; press = true; }
  cv.addEventListener('pointerdown', function (e) { fingers++; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } down(); });
  function up() { fingers = Math.max(0, fingers - 1); if (!fingers && !filming) press = false; }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  window.addEventListener('blur', function () { fingers = 0; press = false; });
  window.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'ArrowDown') { if (playing) e.preventDefault(); if (!e.repeat) down(); } });
  window.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'ArrowDown') press = false; });

  // ---------- camera ----------
  function px(x) { return (x - cam.x) * S * cam.z; }
  function py(y) { return st.h * cam.base - (y - cam.y) * S * cam.z; }
  function aimCam(k) {
    S = Math.max(st.w / 40, Math.min(st.w / 19.5, st.h / 20)); var gy = R.ground(run, m.x), high = m.y - gy, title = !playing;
    var wide = Math.max(m.vx - 9, 0) * 0.017 + Math.max(0, high - 4) * 0.035, z = title ? 1 : Math.max(0.62, 1 - wide);
    cam.z += (z - cam.z) * Math.min(1, k); cam.x = m.x - st.w * Math.max(0.25, Math.min(0.55, 1 - 14.6 * S / st.w)) / (S * cam.z);      // a wide screen sees no further ahead than a phone
    cam.base = title ? 0.5 : 0.64; var y = gy * 0.55 + m.y * 0.45, top = m.y + 4.5 - st.h * (cam.base - 0.13) / (S * cam.z); cam.y += (Math.max(y, top) - cam.y) * Math.min(1, k * 1.6);
  }

  // ---------- what happened ----------
  // Words stand over the antlers, also where the moose is big.
  function word(t, x, y, color, size) { var k = Math.max(1, S * cam.z / 21); y = py(m.y) + (y - py(m.y)) * k; size = (size || 30) * Math.min(1.5, k); words.push({ t: t, x: x, y: y, a: 0, color: color || '#fff', size: size || 30 }); }
  function events() {
    m.ev.splice(0).forEach(function (e) {
      var x = px(m.x), y = py(m.y), snow = D.LANDS[land].snow, loud = playing && !filming;
      if (e.e === 'bird') { hop = 0.2; K.burst(puffs, x + 20, y - 50, 6, ['#fff', '#ffe28a'], 120, 4, 60); chain = chainT > 0 ? Math.min(12, chain + 1) : 0; chainT = 1.3; if (playing) K.sfx('bird', 1 + chain * 0.06); if (loud) K.buzz(8); if (playing) hud(); }
      if (e.e === 'flock') { pips = 1.4; K.burst(puffs, x + 20, y - 80, 16, ['#ffe28a', '#fff', '#ff9ac0'], 240, 5, 120); if (loud) { K.sfx('flock'); word('Whole flock!', x + 30, y - 150, '#fff', 25); } }
      if (e.e === 'turbo') { pips = 0; K.burst(puffs, x, y - 40, 36, RAINBOW, 380, 7, 200); if (playing) K.sfx('turbo'); if (loud) { K.buzz([20, 30, 60]); words = []; word('TURBO!', x + 40, y - 190, '#ffcf4a', 46); } }
      if (e.e === 'smash') { shake = 0.15; K.burst(puffs, x + 20, y - 30, 34, e.what === 'cloud' ? ['#7b88ab', '#fff', '#ffd23f'] : ['#fff', '#e2ecf8', '#ff9a2e'], 420, 8, 500); if (loud) { K.sfx('smash'); K.buzz(20); word('Strike!', x + 30, y - 120, '#fff', 32); } }
      if (e.e === 'soft') { squash = 0.2; pips = 1.4; K.burst(puffs, x, y, 14, [snow[0], '#ffe28a'], 230, 5, 260); if (loud) { K.sfx('soft', 1 + Math.min(6, e.row) * 0.07); K.buzz(12); word(e.row > 1 ? 'Smooth × ' + e.row : 'Smooth!', x + 20, y - 110, '#ffe28a', 26 + Math.min(4, e.row) * 2); } }
      if (e.e === 'land') { squash = 0.12; K.burst(puffs, x, y, 7, snow[0], 150, 4, 300); if (loud) K.sfx('land', 1, Math.min(1, 0.3 + e.into / 8)); }
      if (e.e === 'hard') { squash = 0.3; shake = 0.25; K.burst(puffs, x, y, 20, [snow[0], snow[1]], 260, 6, 420); if (loud) { K.sfx('hard'); K.buzz(45); word('Bump!', x + 20, y - 110, '#ffd0c4', 30); } }
      if (e.e === 'snowman') { shake = 0.3; K.burst(puffs, x, y - 20, 30, ['#fff', '#e2ecf8', '#ff9a2e'], 330, 8, 500); if (loud) { K.sfx('snowman'); K.buzz([40, 30, 40]); word('Splat!', x + 20, y - 120, '#fff', 32); } }
      if (e.e === 'cloud') { shake = 0.3; flash = 0.25; if (loud) { K.sfx('cloud'); K.buzz([30, 20, 60]); word('Zap!', x + 20, y - 120, '#ffe28a', 34); } }
      if (e.e === 'spring') { if (loud) { K.sfx('spring'); word('Whoosh!', x + 20, y - 120, '#fff', 28); } }
      if (e.e === 'off') { falling.push({ x: m.x, y: m.y + 3, to: e.x, t: 0, kind: m.lost % 5 }); if (loud) { K.sfx('off'); hud(); } }
      if (e.e === 'done' && loud) { ended = 1.7; press = false; var won = R.stars(run, m.birds) > 0; K.sfx(won ? 'win' : 'lose'); if (won) K.burst(puffs, x + 40, y - 80, 40, ['#ffcf4a', '#ff4f5e', '#5fcdf3', '#fff', '#a98be8'], 360, 6, 300); }
    });
  }
  function finish() {
    var n = R.stars(run, m.birds), need = run.need[Math.min(2, n)];
    if (!round.daily) missed[round.n] = !n;
    kit.finish({ won: n > 0, stars: n, secs: m.t, points: m.birds * 10, row: m.bestRow, birds: m.birds, total: run.total, lost: m.lost, top: m.top,
      pic: picture(200, 112, function (c) { hill(c, 200, 112); D.put(c, D.moose(n ? 'cheer' : 'dizzy'), 92, 52, 0.42); for (var i = 0; i < Math.min(6, m.birds); i++) D.put(c, D.bird(i, 2), 92 + (D.SEATS[i][0] - 7) * 0.42, 52 + (D.SEATS[i][1] + 91) * 0.42, 0.3); }),
      title: n === 3 ? 'Fully booked!' : n ? 'Landed safely!' : 'Flight cancelled',
      quip: (m.birds + ' of ' + run.total + ' birds on board. ') + (n === 3 ? 'Thank you for flying Air Moose.' : need - m.birds + ' more for ' + (n ? 'the next star.' : 'take-off.' + (round.daily ? '' : ' Golden snow shows where to hold.'))) });
  }

  // ---------- every frame ----------
  function frame(dt, now) {
    time = now; var go = !(playing && (held || (kit.busy() && !ended)));
    if (go && !m.done) {
      left += dt * help(dt);
      while (left >= R.STEP && !m.done) { left -= R.STEP; R.step(run, m, playing ? press : R.pilot(run, m, 0.16)); }
      if (m.air !== frame.air) { if (m.air && playing && m.vy > 3) K.sfx('jump', 1, 0.5); flip = m.air && !press && !K.calm && m.vy > (m.turbo > 0 ? 5 : 7.5) ? 0.01 : 0; frame.air = m.air; }
      events();
      if (m.turbo > 0) { trail.push(m.x, m.y); if (Math.random() < dt * 40) K.burst(puffs, px(m.x) - 20, py(m.y) - 30, 1, RAINBOW, 90, 6, 60); } else if (trail.length) trail.splice(0, 2);
      if (trail.length > 60) trail.splice(0, 2);
      if (!m.air) { if (press && R.slope(run, m.x) < -0.06 && Math.random() < dt * 30) K.burst(puffs, px(m.x) - 10, py(m.y), 1, '#ffd95e', 120, 5, 200); if (Math.random() < dt * m.vx * 1.6) puffs.length < 90 && puffs.push({ x: px(m.x) - 14, y: py(m.y), vx: -30 - Math.random() * 50, vy: -20 - Math.random() * 50, r: 2 + Math.random() * 3.5, t: 0, life: 0.5, fall: 160, color: D.LANDS[land].snow[0] }); }
    } else if (m.done && playing) { m.vx = Math.max(0, m.vx - dt * 9); m.x += m.vx * dt; m.y = R.ground(run, m.x); }
    if (!playing && m.x > run.len - 60) demo();
    if (ended > 0) { ended -= dt; if (ended <= 0) { ended = 0; finish(); } }
    if (shake > 0) shake -= dt; if (flash > 0) flash -= dt; if (squash > 0) squash -= dt; if (hop > 0) hop -= dt; if (chainT > 0) chainT -= dt; if (pips > 0) pips -= dt; if (flip > 0) { flip += dt / 0.75; if (flip >= 1) flip = 0; }
    aimCam(Math.min(1, dt * 3.2)); draw(dt);
  }

  function draw(dt) {
    var c = st.ctx, L = D.LANDS[land], w = st.w, h = st.h, z = S * cam.z, i, x, y, o;
    if (dirty) { st.still(function (d) { D.sky(d, w, h, land); }); dirty = false; }
    st.paint();
    c.save(); if (shake > 0 && !K.calm) c.translate(Math.sin(time * 90) * shake * 16, Math.cos(time * 77) * shake * 12);
    var k = Math.max(1, h / 900), lift = Math.max(-40, Math.min(90, (cam.y - R.ground(run, m.x)) * 7));
    D.roll(c, D.strip(land, 0), h * cam.base - 300 * k + lift * 0.4, w, h, cam.x * 2.4, k); D.roll(c, D.strip(land, 1), h * cam.base - 205 * k + lift, w, h, cam.x * 7, k);
    // trees and the lodge stand on the snow, behind the moose
    var from = cam.x - 3, to = cam.x + w / z + 3;
    for (i = Math.floor(from / 3.1); i <= to / 3.1; i++) { if (D.rnd(i + 500) < 0.42) continue; x = i * 3.1 + D.rnd(i) * 2; if (Math.abs(x - run.len - 14) < 5 || run.springs.some(function (q) { return Math.abs(q.x - x) < q.w + 1; })) continue; o = 0.55 + D.rnd(i + 40) * 0.6; D.put(c, D.pine(land, (i % 3 + 3) % 3), px(x), py(R.ground(run, x)) - 64 * o * z / 26 + 4, o * z / 26); }
    if (run.len + 14 < to + 6) { x = run.len + 14; D.put(c, D.lodge(land), px(x), py(R.ground(run, x)) - 118 * z / 34, z / 34); }
    for (i = 0; i < run.springs.length; i++) steam(c, run.springs[i], z);
    // the snow
    var step = 6, pts = []; for (x = -10; x <= w + 12; x += step) pts.push(x, py(R.ground(run, cam.x + x / z)));
    band(c, pts, 0, h, L.snow[1]); band(c, pts, 0.42 * z, h, L.snow[2]); band(c, pts, 2.6 * z, h, L.snow[3]);
    c.strokeStyle = L.snow[0]; c.lineWidth = Math.max(4, z * 0.26); c.lineJoin = 'round'; c.beginPath(); for (i = 0; i < pts.length; i += 2) c[i ? 'lineTo' : 'moveTo'](pts[i], pts[i + 1] + z * 0.1); c.stroke();
    if (guide && playing) golden(c, from, to, z);
    c.fillStyle = 'rgba(255,255,255,.35)'; for (i = Math.floor(from / 1.7); i <= to / 1.7; i++) { x = i * 1.7 + D.rnd(i) * 1.5; y = 0.9 + D.rnd(i + 80) * 6; c.beginPath(); c.arc(px(x), py(R.ground(run, x)) + y * z, 1 + D.rnd(i + 9) * 2, 0, 7); c.fill(); }
    // the finish
    if (run.len < to) { x = px(run.len); y = py(R.ground(run, run.len)); D.P(c, 'M' + x + ' ' + y + ' v' + -4.6 * z, null, '#e8443c', 5); for (i = 0; i < 12; i++) { c.fillStyle = (i + Math.floor(i / 4)) % 2 ? '#fff' : '#33333f'; c.fillRect(x + (i % 4) * z * 0.42 + 2, y - 4.6 * z + Math.floor(i / 4) * z * 0.42 + Math.sin(time * 6 + i % 4) * 2, z * 0.43, z * 0.43); } }
    for (i = 0; i < run.snowmen.length; i++) { o = run.snowmen[i]; if (o.x < from || o.x > to) continue; D.put(c, D.snowman(o.hit ? 1 : 0), px(o.x), py(R.ground(run, o.x)) - 58 * z / 46 + 3, z / 46, o.hit ? 0 : Math.sin(time * 2 + i) * 0.04); }
    for (i = 0; i < run.clouds.length; i++) { o = run.clouds[i]; if (o.x < from - 2 || o.x > to + 2) continue; D.put(c, D.cloud(o.hit ? 1 : 0), px(o.x), py(o.y) + Math.sin(time * 2 + i) * 4, z / 26 * (o.hit ? 0.8 : 1)); }
    for (i = 0; i < run.birds.length; i++) { o = run.birds[i]; if (o.got || o.x < from || o.x > to || (o.back && m.t - o.at < 0.7)) continue; D.put(c, D.bird(o.kind, Math.sin(time * 14 + i) > 0 ? 1 : 0), px(o.x), py(o.y) + Math.sin(time * 4 + i) * 3, z / 30); }
    for (i = falling.length - 1; i >= 0; i--) { o = falling[i]; o.t += dt / 0.7; if (o.t >= 1) { falling.splice(i, 1); continue; } x = o.x + (o.to - o.x) * o.t; y = o.y + (R.ground(run, o.to) + 1.6 - o.y) * o.t + 12 * o.t * (1 - o.t); D.put(c, D.bird(o.kind, Math.sin(time * 30) > 0 ? 1 : 0), px(x), py(y), z / 30, o.t * 6); }
    rainbow(c, z); drawMoose(c, dt, z);
    K.puffs(c, puffs, dt); snowfall(c, dt, L);
    c.restore();
    if (flash > 0 && !K.calm) { c.fillStyle = 'rgba(255,255,255,' + flash * 2.4 + ')'; c.fillRect(0, 0, w, h); }
    drawWords(c, dt);
    if (playing && !held && !kit.busy()) { bar(c, w); if (!filming) say(c, w, h); }
  }
  function band(c, p, down, h, color) { c.fillStyle = color; c.beginPath(); c.moveTo(p[0], h + 5); for (var i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1] + down * (1 + 0.25 * Math.sin((p[i] / S + cam.x) * 0.5))); c.lineTo(p[p.length - 2], h + 5); c.fill(); }
  function steam(c, s, z) { var g = R.ground(run, s.x), i, t; if (px(s.x) < -80 || px(s.x) > st.w + 80) return; K.oval(c, px(s.x), py(g) + 3, s.w * z * 0.8, z * 0.4, '#4fb8c8'); for (i = 0; i < 11; i++) { t = (time * 0.45 + i / 11) % 1; c.globalAlpha = (1 - t) * 0.75; D.put(c, D.puff(), px(s.x + Math.sin(i * 2.4 + t * 3) * s.w * 0.6), py(g + t * 8), z / 22 * (0.8 + t)); } c.globalAlpha = 1; }
  function drawMoose(c, dt, z) {
    var slope = R.slope(run, m.x), want = m.air ? Math.max(-0.7, Math.min(0.75, -m.vy * 0.045 + (press ? 0.15 : -0.08))) : -Math.atan(slope), i, k = z / 40, sq = squash > 0 ? 1 - squash * 0.5 : 1;
    tilt += (want - tilt) * Math.min(1, dt * (m.air ? 6 : 16)); if (m.dizzy > 0) tilt += Math.sin(time * 26) * 0.06;
    var mood = m.done ? 'cheer' : m.dizzy > 0 ? 'dizzy' : (playing ? press : m.vy < -2) ? 'tuck' : m.air && m.airT > 0.12 ? 'fly' : 'glide', x = px(m.x), y = py(m.y), g = py(R.ground(run, m.x));
    if (m.air) { c.globalAlpha = Math.max(0.08, 0.3 - (g - y) / st.h * 0.5); K.oval(c, x, g + 2, z * 1.3, z * 0.24, '#2c4a7a', -Math.atan(slope)); c.globalAlpha = 1; }
    if (m.turbo > 0) { c.globalAlpha = Math.min(0.8, m.turbo); D.put(c, glow(), x, y - 85 * k, k * 2.1); c.globalAlpha = 1; }
    c.save(); c.translate(x, y); c.rotate(tilt); c.scale(k, k * sq);
    if (flip > 0) { c.translate(0, -80); c.rotate(-6.2832 * K.ease(flip, 0, 1)); c.translate(0, 80); }
    // passengers behind the head first, then the moose, then the rest
    var n = Math.min(D.SEATS.length, m.birds), low = mood === 'tuck';
    var p = D.moose(mood); c.drawImage(p, -108, -220, 230, 230);
    for (i = 0; i < n; i++) { var q = D.SEATS[i], sx = q[0], sy = q[1] + 14; if (low) { var a = 0.28; sx = q[0] * Math.cos(a) - q[1] * Math.sin(a); sy = q[0] * Math.sin(a) + q[1] * Math.cos(a) + 36; } D.put(c, D.bird(i * 2 + 1, 2), sx, sy - 12 + Math.sin(time * 11 + i * 1.7) * 1.5 - (hop > 0 ? Math.sin(hop / 0.2 * 3.14) * 7 : 0), 0.72); }
    c.restore();
  }
  function snowfall(c, dt, L) {
    var want = L.falling ? 60 : L.night ? 0 : 14, i, f; while (flakes.length < want) flakes.push({ x: Math.random() * st.w, y: Math.random() * st.h, r: 1 + Math.random() * 2.4 }); if (flakes.length > want) flakes.length = want;
    c.fillStyle = 'rgba(255,255,255,.85)'; for (i = 0; i < flakes.length; i++) { f = flakes[i]; f.y += (26 + f.r * 22) * dt; f.x -= (m.vx * 6 * f.r * 0.4 + 8) * dt; if (f.y > st.h) f.y = -5; if (f.x < -5) f.x = st.w + 5; c.beginPath(); c.arc(f.x, f.y, f.r, 0, 7); c.fill(); }
  }
  function bar(c, w) {        // how far to the lodge
    var W = Math.min(w, 560) - 28, x = (w - W) / 2, y = 66, k = Math.min(1, m.x / run.len); c.fillStyle = 'rgba(20,24,40,.35)'; K.box(c, x, y, W, 9, 4.5); c.fill(); c.fillStyle = '#ffcf4a'; K.box(c, x, y, Math.max(9, W * k), 9, 4.5); c.fill(); K.disc(c, x + W * k, y + 4.5, 8, '#fff'); K.disc(c, x + W * k, y + 4.5, 5, '#8a5a3c'); power(c, x, y + 28);
  }
  function drawWords(c, dt) {
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (var i = words.length - 1; i >= 0; i--) { var w = words[i]; w.a += dt; if (w.a > 0.95) { words.splice(i, 1); continue; } var k = Math.min(1, w.a * 8); c.font = '900 ' + Math.round(w.size * (0.6 + 0.4 * k)) + 'px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif'; var half = c.measureText(w.t).width / 2 + 8, x = Math.max(half, Math.min(st.w - half, w.x)), y = Math.max(96, w.y - w.a * 40); c.globalAlpha = Math.min(1, (0.95 - w.a) * 4); c.lineWidth = 7; c.lineJoin = 'round'; c.strokeStyle = 'rgba(30,50,90,.85)'; c.strokeText(w.t, x, y); c.fillStyle = w.color; c.fillText(w.t, x, y); }
    c.globalAlpha = 1;
  }

  // ---------- turbo ----------
  function glow() { return K.pic('glow', 200, 200, function (c) { var g = c.createRadialGradient(100, 100, 10, 100, 100, 98); g.addColorStop(0, 'rgba(255,236,150,.95)'); g.addColorStop(0.5, 'rgba(255,214,90,.45)'); g.addColorStop(1, 'rgba(255,214,90,0)'); c.fillStyle = g; c.fillRect(0, 0, 200, 200); }); }
  function rainbow(c, z) {
    if (trail.length < 4) return;
    c.lineCap = c.lineJoin = 'round'; c.lineWidth = z * 0.34;
    for (var j = 0; j < RAINBOW.length; j++) {
      c.strokeStyle = RAINBOW[j]; c.beginPath();
      for (var i = 0; i < trail.length; i += 2) c[i ? 'lineTo' : 'moveTo'](px(trail[i]), py(trail[i + 1] + 0.5 + (4 - j) * 0.32));
      c.stroke();
    }
  }
  // Smooth landings and whole flocks fill three dots; three of them are a turbo. They show under the bar, and in the snow
  // below the moose just after one is won.
  function dots(c, x, y, r) { for (var i = 0; i < R.CHARGE; i++) { K.disc(c, x + i * r * 2.7, y, r, 'rgba(20,24,40,.5)'); K.disc(c, x + i * r * 2.7, y, r * 0.72, i < m.charge ? '#ffcf4a' : 'rgba(255,255,255,.35)'); } }
  function power(c, x, y) {
    if (m.turbo > 0) { c.fillStyle = 'rgba(20,24,40,.5)'; K.box(c, x, y - 7, 92, 14, 7); c.fill(); c.fillStyle = '#ff7a59'; K.box(c, x + 2, y - 5, Math.max(10, 88 * m.turbo / R.TURBO), 10, 5); c.fill(); } else dots(c, x + 8, y, 8);
    if (pips > 0 && m.charge) { c.globalAlpha = Math.min(1, pips * 3); dots(c, px(m.x) - 32, py(R.ground(run, m.x)) + 46, 12); c.globalAlpha = 1; }
  }

  // ---------- help for new players ----------
  // Golden snow: hold over it, let go over the white. In the air a ring shows where a dive would end, golden when that is good.
  function golden(c, from, to, z) {
    var x, on = false, a = guide, w = Math.max(9, z * 0.5);
    c.beginPath(); for (x = Math.floor(from * 4) / 4; x <= to; x += 0.25) { if (R.gold(run, x)) { c[on ? 'lineTo' : 'moveTo'](px(x), py(R.ground(run, x)) + w * 0.42); on = true; } else on = false; }
    c.lineCap = c.lineJoin = 'round'; c.globalAlpha = a * 0.35; c.strokeStyle = '#ffcf4a'; c.lineWidth = w * 2.1; c.stroke(); c.globalAlpha = a; c.strokeStyle = '#ffc21f'; c.lineWidth = w; c.stroke(); c.globalAlpha = 1;
    if (m.air && m.airT > 0.12 && !m.done) { x = R.lands(run, m, true); on = R.slope(run, x) < -0.08; c.globalAlpha = a; K.oval(c, px(x), py(R.ground(run, x)), z * 1.15, z * 0.42, on ? '#e8443c' : 'rgba(40,60,100,.45)', -Math.atan(R.slope(run, x))); K.oval(c, px(x), py(R.ground(run, x)), z * 0.72, z * 0.24, on ? '#fff' : 'rgba(255,255,255,.5)', -Math.atan(R.slope(run, x))); c.globalAlpha = 1; }
  }
  // The first flight waits for the player: when it is time to hold or to let go, time nearly stops until the finger has done
  // it. After a few right ones it runs on its own. Returns how fast time goes. (The clock of the flight stops with it.)
  function help(dt) {
    if (filming) press = R.pilot(run, m, 0.16);
    if (!coach || !playing || filming) return 1;
    var now = R.pilot(run, m, 0.12);
    if (now !== want) { if (wantT > 0.15 && press === want) coach--; want = now; wantT = 0; } else wantT += dt * brake;
    brake += ((wantT > 0.06 && press !== want ? 0.02 : 1) - brake) * Math.min(1, dt * 16);
    return brake;
  }
  function say(c, w, h) {
    if (!coach || m.done) return;
    var y = h * 0.8, big = Math.max(1, Math.min(1.6, Math.min(w, h) / 480)); say.k = (say.k || 0) + ((want ? 1 : 0) - (say.k || 0)) * 0.3; K.hand(c, w * 0.66, y, 96 * big, say.k, 0.95);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 ' + Math.round((brake < 0.5 ? 34 : 28) * big) + 'px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif'; c.lineWidth = 7; c.lineJoin = 'round'; c.strokeStyle = 'rgba(30,50,90,.85)'; var t = want ? 'Hold!' : 'Let go!'; c.strokeText(t, w * 0.34, y + 22); c.fillStyle = want ? '#ffcf4a' : '#fff'; c.fillText(t, w * 0.34, y + 22);
  }
  // Moving pictures before the very first flight: a hand skis the real hill, up to the first turbo.
  function film(then) {
    window.ShowMe.first({ key: 'airmoose.intro', secs: 8, skipAt: { right: 12, top: 88 }, then: function () { filming = false; press = false; then(); }, script: function* (h) {
      round = { n: 1 }; land = 0; guide = 1; coach = 0; held = false; playing = true; load(R.level(1)); hud(); filming = true;
      function spot() { return { x: st.w * 0.66, y: st.h * 0.8 }; }
      yield h.go(spot, 0.4);
      var t = 0, after = 0;
      yield function (dt) { t += dt; h.at(spot()); h.press(press); if (m.turbos) after += dt; return after > 1.8 || t > 9 || m.done; };
    } });
  }

  st.fit(); kit.home();
  K.loop(frame, st).start();
  window.__game = { state: function () { return { run: run, m: m, cam: cam, S: S, press: press, coach: coach, brake: brake, want: want, filming: filming }; }, kit: kit, stage: st, press: function (v) { press = v; } };
})();
