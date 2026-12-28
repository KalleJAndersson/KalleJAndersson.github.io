/* Axe Questions Later: screens, steering and drawing. The rules are in rules.js (no DOM), the pictures in art.js. */
(function () {
  'use strict';
  var K = window.ActionKit, R = window.Rules, P = window.Pics, T = Math.PI * 2;
  var $ = function (id) { return document.getElementById(id); };
  var save = K.best('axequestions.v1'), st = K.stage($('stage')), fx = K.fx(), show = K.screens(['title', 'play', 'end']);
  var screen = 'title', g, paused = false, zoom = 1, clock = 0, shake = 0, dark = 0, walk = 0, side = 1, ground = [], seen = {}, sayAt = 0, rings = [], openedAt = 0;
  try { seen = JSON.parse(localStorage.getItem('axequestions.seen')) || {}; } catch (e) { /* new here */ }
  K.sounds({
    swing: [['noise', 1800, 700, 0.1, 0.1]], chop: [['triangle', 220, 120, 0.08, 0.3], ['noise', 900, 400, 0.06, 0.2]], stone: [['square', 900, 600, 0.05, 0.08], ['noise', 2600, 1400, 0.06, 0.2]],
    take: [['sine', 420, 840, 0.12, 0.2], ['noise', 500, 200, 0.18, 0.2]], clink: [['square', 1500, 1400, 0.06, 0.07]], make: [['triangle', 523, 523, 0.09, 0.2], ['triangle', 784, 784, 0.16, 0.2, 0.09]],
    hit: [['sine', 520, 260, 0.08, 0.2]], rest: [['sine', 700, 1500, 0.18, 0.14], ['triangle', 1050, 1050, 0.1, 0.07, 0.07]], hurt: [['sawtooth', 260, 90, 0.22, 0.2], ['noise', 700, 200, 0.15, 0.25]],
    aim: [['square', 540, 540, 0.06, 0.06], ['square', 540, 540, 0.06, 0.06, 0.12]], stomp: [['sine', 110, 40, 0.4, 0.5], ['noise', 300, 90, 0.35, 0.4]], spark: [['sine', 1200, 500, 0.16, 0.08]], toss: [['noise', 1100, 2000, 0.09, 0.08]],
    dusk: [['triangle', 330, 330, 0.3, 0.2], ['triangle', 311, 311, 0.3, 0.2, 0.28], ['triangle', 220, 208, 0.7, 0.24, 0.56]], dawn: [['triangle', 392, 392, 0.15, 0.2], ['triangle', 523, 523, 0.15, 0.2, 0.14], ['triangle', 659, 659, 0.15, 0.2, 0.28], ['triangle', 784, 784, 0.4, 0.2, 0.42]],
    gift: [['sine', 659, 659, 0.1, 0.2], ['sine', 988, 988, 0.25, 0.2, 0.1]], over: [['triangle', 392, 392, 0.2, 0.2], ['triangle', 330, 330, 0.2, 0.2, 0.2], ['triangle', 262, 262, 0.5, 0.2, 0.4]]
  });
  var FACES = { hands: '🐾', boots: '🥾', heart: '❤️', handle: '📏', acorn: '🌰', teeth: '🦷', jam: '🥪', boomer: '🪃', sorry: '💌', lamp: '🏮', bark: '🦺' };

  // ---------- steering: touch anywhere and pull, let go to stop. Mouse: hold the button. Arrow keys or WASD ----------
  var stick = steer($('stage'));
  function steer(el) {
    var s = { x: 0, y: 0, at: null }, id = null, keys = {}, REACH = 44;
    var MAP = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] };
    function aim(dx, dy, reach) { var d = Math.hypot(dx, dy), k = d < 7 ? 0 : Math.min(1, d / reach) / d; s.x = dx * k; s.y = dy * k; }
    s.stop = function () { id = null; keys = {}; s.x = s.y = 0; s.at = null; };
    el.addEventListener('pointerdown', function (e) {
      if (screen !== 'play' || id !== null || e.button > 0) return;
      e.preventDefault(); id = e.pointerId; s.mouse = e.pointerType === 'mouse'; s.at = { x: e.clientX, y: e.clientY };
      try { el.setPointerCapture(id); } catch (x) { /* already gone */ }
      if (s.mouse) aim(e.clientX - st.w / 2, e.clientY - middle(), 60);
    });
    el.addEventListener('pointermove', function (e) {
      if (e.pointerId !== id || !s.at) return;
      if (s.mouse) { aim(e.clientX - st.w / 2, e.clientY - middle(), 60); return; }
      var dx = e.clientX - s.at.x, dy = e.clientY - s.at.y, d = Math.hypot(dx, dy), far = REACH * 1.3;
      if (d > far) { s.at.x += dx * (1 - far / d); s.at.y += dy * (1 - far / d); }      // the centre follows the thumb
      aim(e.clientX - s.at.x, e.clientY - s.at.y, REACH);
    });
    ['pointerup', 'pointercancel'].forEach(function (n) { el.addEventListener(n, function (e) { if (e.pointerId === id) { id = null; s.at = null; s.x = s.y = 0; } }); });
    function key(on) {
      return function (e) {
        if (!MAP[e.code] || e.ctrlKey || e.metaKey || screen !== 'play') return;
        e.preventDefault(); if (on) keys[e.code] = 1; else delete keys[e.code];
        var x = 0, y = 0; Object.keys(keys).forEach(function (n) { x += MAP[n][0]; y += MAP[n][1]; }); aim(x * 100, y * 100, 90);
      };
    }
    window.addEventListener('keydown', key(true)); window.addEventListener('keyup', key(false)); window.addEventListener('blur', s.stop);
    s.draw = function (c) {
      if (!s.at || s.mouse) return;
      c.globalAlpha = 0.3; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(s.at.x, s.at.y, REACH, 0, T); c.stroke();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(s.at.x + s.x * REACH, s.at.y + s.y * REACH, 17, 0, T); c.fill(); c.globalAlpha = 1;
    };
    return s;
  }
  function middle() { return screen === 'title' ? st.h * 0.87 : st.h * 0.52; }     // the title leaves room for the words

  // ---------- what happens ----------
  function begin(demo) {
    g = R.newGame(demo ? 5 : (Date.now() ^ Math.random() * 1e9) >>> 0); fx.clear(); rings = []; shake = dark = 0;
    var r = R.rng(g.seed + 9); ground = [];
    for (var i = 0; i < 230; i++) { var a = r() * T, d = Math.sqrt(r()) * (R.ISLAND - 40); if (d > 60) ground.push({ x: Math.cos(a) * d, y: Math.sin(a) * d, n: Math.floor(r() * r() * 7) }); }
  }
  function toast(t) { var e = $('toast'); e.textContent = t; e.classList.remove('show'); void e.offsetWidth; e.classList.add('show'); sayAt = clock; }
  function once(key, t) { if (seen[key]) return; seen[key] = 1; toast(t); try { localStorage.setItem('axequestions.seen', JSON.stringify(seen)); } catch (e) { /* private mode */ } }
  function buzz(n) { if (navigator.vibrate) navigator.vibrate(n); }
  var CHIPS = { tree: ['#9a6745', '#e7bd87', '#69c46a'], rock: ['#97a1b5', '#d0d7e4'], bush: ['#4aa35a', '#e8406a'], crystal: ['#9d7bf0', '#e2d4ff'] };
  var MIST = { tree: ['#a9ffd6', '#fff'], rock: ['#d5e3ff', '#fff'], bush: ['#ff9dbb', '#fff'], crystal: ['#e2b8ff', '#fff'], wisp: ['#c8f4ff', '#fff'], oak: ['#a9ffd6', '#ffe27a', '#fff'] };
  function take() {
    var quiet = screen !== 'play';
    g.events.splice(0).forEach(function (e) {
      var x = e.x, y = e.y;
      if (e.type === 'chop') fx.burst(x, y - 18, 4, CHIPS[e.kind], 120, 4, 60);
      else if (e.type === 'take') { fx.burst(x, y - 22, 14, CHIPS[e.kind], 190, 7, 90); fx.say('+' + e.n, x, y - 46, 24, '#fff'); if (e.sorry) fx.say('💌', x, y - 76, 26, '#fff'); }
      else if (e.type === 'hit') fx.burst(x, y - 18, e.big ? 9 : 3, MIST[e.kind], e.big ? 230 : 130, 4);
      else if (e.type === 'rest') { fx.burst(x, y - 20, e.kind === 'oak' ? 40 : 11, MIST[e.kind], e.kind === 'oak' ? 360 : 190, 7); fx.say('+' + e.points, x, y - 50, e.points > 60 ? 27 : 21, '#ffe27a'); }
      else if (e.type === 'fade' || e.type === 'rise') fx.burst(x, y - 14, 7, MIST[e.kind], 110, 6);
      else if (e.type === 'stomp') { rings.push({ x: x, y: y, t: 0 }); shake = 1; }
      if (quiet) return;
      if (e.type === 'chop') K.sfx(e.kind === 'rock' || e.kind === 'crystal' ? 'stone' : 'chop');
      else if (e.type === 'take') { K.sfx('take'); once('take', 'It will remember that…'); }
      else if (e.type === 'clink') { K.sfx('clink'); fx.say('🪓 ' + e.need, x, y - 64, 22, '#ffb0a6'); }
      else if (e.type === 'swing') K.sfx('swing');
      else if (e.type === 'hit') K.sfx('hit', e.big ? 0.7 : 1);
      else if (e.type === 'rest') K.sfx('rest', e.kind === 'oak' ? 0.5 : 1);
      else if (e.type === 'hurt') { K.sfx('hurt'); shake = 1; buzz(70); }
      else if (e.type === 'aim') K.sfx('aim', e.big ? 0.6 : 1);
      else if (e.type === 'stomp') K.sfx('stomp');
      else if (e.type === 'spark') K.sfx('spark');
      else if (e.type === 'cone' || e.type === 'throw') K.sfx('toss');
      else if (e.type === 'make') { K.sfx('make'); if (e.what !== 'fire') fx.burst(g.p.x, g.p.y - 30, 12, ['#ffd34d', '#fff'], 170, 5); else fx.burst(0, -20, 16, ['#ffb52e', '#ff7a2e'], 170, 6); }
      else if (e.type === 'dusk') { K.sfx('dusk'); toast(e.boss ? 'Night ' + e.day + '\nThe Old Oak wakes!' : e.day === 1 ? 'Night 1\nIt all wants its wood back!' : 'Night ' + e.day); }
      else if (e.type === 'dawn') { K.sfx('dawn'); fx.say('+' + e.points, g.p.x, g.p.y - 70, 27, '#ffe27a'); if (e.extra) fx.say('Not a scratch! +' + e.extra, g.p.x, g.p.y - 100, 22, '#fff'); }
      else if (e.type === 'offer') offer(e.from);
      else if (e.type === 'over') over();
    });
  }
  function step(dt) {
    clock += dt;
    if (screen === 'title') { var m = R.bot(g, { greed: 9, dodge: 0.8 }); R.step(g, dt, m[0], m[1]); if (g.over || g.day > 4) begin(true); }
    else if (screen === 'play' && !paused) FairPlay.even(dt, function (p) { R.step(g, p, stick.x, stick.y); });
    else if (screen !== 'end') return;
    if (g.offer && screen === 'play' && !$('offer').classList.contains('show')) offer(g.offer.from);
    take();
    if (Math.abs(g.p.vx) > 15) side = g.p.vx > 0 ? 1 : -1; else if (g.p.swing > 0.5) side = Math.cos(g.p.face) >= 0 ? 1 : -1;
    if (screen === 'end' || g.offer) g.p.vx = g.p.vy = 0;
    walk = Math.hypot(g.p.vx, g.p.vy) > 20 ? walk + dt * 13 : 0;
    var full = g.night ? 0.74 : g.clock < 5 ? 0.3 * (1 - g.clock / 5) : 0; dark += (full - dark) * Math.min(1, dt * 2); shake = Math.max(0, shake - dt * 3);
    for (var i = rings.length - 1; i >= 0; i--) if ((rings[i].t += dt * 2.4) > 1) rings.splice(i, 1);
    if (screen === 'play' && !paused) {
      if (g.t > 0.6) once('start', 'Walk to a tree,\nthen let go to chop');
      if (clock - sayAt > 2.5) { if (R.can(g, 'axe')) once('axe', 'Make a better axe!'); else if (g.night && g.fire < 0.3) once('fire', 'Feed the fire!\nIts light slows them down'); }
    }
  }

  // ---------- one frame ----------
  var shade = K.canvas(4, 4), COAST = [];
  for (var i = 0; i < 40; i++) COAST.push(1 + Math.sin(i / 40 * T * 3 + 1) * 0.012 + Math.sin(i / 40 * T * 7) * 0.008);
  function coast(c, r) {      // the island's edge: a closed soft line
    c.beginPath();
    for (var i = 0; i <= 40; i++) { var a = (i + 0.5) / 40 * T, q = i / 40 * T, m = r * COAST[i % 40], n = r * (COAST[i % 40] + COAST[(i + 1) % 40]) / 2, x = Math.cos(a) * n, y = Math.sin(a) * n; if (i) c.quadraticCurveTo(Math.cos(q) * m / 0.997, Math.sin(q) * m / 0.997, x, y); else c.moveTo(x, y); }
    c.closePath();
  }
  function draw(dt) {
    var c = st.ctx, p = g.p, cx = st.w / 2, cy = middle(), z = zoom, i, o;
    st.home(); c.fillStyle = '#3aa0c4'; c.fillRect(0, 0, st.w, st.h);
    var sx = shake > 0 && !K.calm ? Math.sin(clock * 71) * shake * 6 : 0, sy = shake > 0 && !K.calm ? Math.cos(clock * 83) * shake * 6 : 0;
    c.translate(cx + sx, cy + sy); c.scale(z, z); c.translate(-p.x, -p.y);
    var w = st.w / 2 / z + 70, top = p.y - cy / z - 60, low = p.y + (st.h - cy) / z + 110;
    function on(q) { return Math.abs(q.x - p.x) < w && q.y > top && q.y < low; }
    // the sea, the sand and the grass
    if (Math.hypot(p.x, p.y) + Math.hypot(st.w, st.h) / z > R.ISLAND) {
      var wave = Math.sin(clock * 1.3) * 5;
      coast(c, R.ISLAND + 92 + wave); c.fillStyle = '#58b9d3'; c.fill(); coast(c, R.ISLAND + 58 - wave * 0.6); c.fillStyle = '#c9f1ee'; c.fill(); coast(c, R.ISLAND + 48); c.fillStyle = '#f0d79b'; c.fill();
      coast(c, R.ISLAND + 8); c.fillStyle = '#69ad4c'; c.fill();
    }
    coast(c, R.ISLAND); c.fillStyle = '#86c95c'; c.fill();
    c.fillStyle = '#92d266'; for (i = 0; i < 26; i++) { var a = i * 2.4, d = 150 + (i * 137) % 640; o = { x: Math.cos(a) * d, y: Math.sin(a) * d }; if (Math.abs(o.x - p.x) < w + 90) { c.beginPath(); c.ellipse(o.x, o.y, 70 + i % 4 * 16, 40 + i % 3 * 10, 0, 0, T); c.fill(); } }
    c.fillStyle = '#cdb678'; c.beginPath(); c.ellipse(0, 6, 66, 44, 0, 0, T); c.fill();
    for (i = 0; i < ground.length; i++) if (on(ground[i])) P.put(c, P.bit(ground[i].n), ground[i].x, ground[i].y, 1);
    for (i = 0; i < g.stumps.length; i++) if (on(g.stumps[i])) stump(c, g.stumps[i]);
    for (i = 0; i < g.rise.length; i++) if (g.rise[i].x !== undefined && on(g.rise[i])) stump(c, g.rise[i]);
    warnings(c);
    // what stands up, from the back to the front
    var list = [{ y: 0, f: fire }, { y: p.y, f: beaver }];
    g.things.forEach(function (t) { if (on(t)) list.push({ y: t.y, f: thing, o: t }); });
    g.chests.forEach(function (t) { if (on(t)) list.push({ y: t.y, f: chest, o: t }); });
    g.throwers.forEach(function (t) { if (on(t)) list.push({ y: t.y, f: squirrel, o: t }); });
    list.sort(function (q, r) { return q.y - r.y; });
    var aim = screen === 'play' && !g.night && Math.hypot(stick.x, stick.y) < 0.2 ? R.target(g) : null;
    if (aim) { c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 3; c.beginPath(); c.ellipse(aim.x, aim.y - 2, aim.r + 9, aim.r * 0.55 + 5, 0, 0, T); c.stroke(); }
    list.forEach(function (q) { q.f(c, q.o); });
    if (dark > 0.02) night(c, cx + sx, cy + sy);
    // ghosts shine in the dark
    g.ghosts.sort(function (q, r) { return q.y - r.y; }).forEach(function (q) { if (on(q)) ghost(c, q); });
    g.shots.forEach(function (s) { if (s.kind === 'spark') { K.put(c, P.glow('spark', 'rgba(200,130,255,.6)'), s.x, s.y, 0.4); K.put(c, P.spark(), s.x, s.y, 1, clock * 8); } else if (s.kind === 'cone') K.put(c, P.cone(), s.x, s.y - 12, 1, clock * 14); else K.put(c, P.axe(g.axe), s.x, s.y - 16, 0.6, clock * 18); });
    fx.draw(c, paused || g.offer ? 0 : dt);
    st.home();
    if (screen === 'play') { arrows(c); stick.draw(c); hud(); }
  }
  function shade2(c, x, y, k) { K.put(c, P.shadow(), x, y, k); }
  function thing(c, t) {
    var b = t.born < 1 ? 0.3 + 0.7 * t.born : 1; shade2(c, t.x, t.y + 1, b * t.r / 22);
    var hides = t.kind === 'tree' && t.y > g.p.y && t.y < g.p.y + 85 && Math.abs(t.x - g.p.x) < 34;      // never lose sight of the beaver
    if (hides) c.globalAlpha = 0.5;
    P.put(c, P.thing(t.kind, t.id), t.x, t.y, b, t.shake > 0 ? Math.sin(clock * 50) * 0.07 * t.shake : t.kind === 'tree' ? Math.sin(clock * 1.2 + t.id) * 0.012 : 0);
    c.globalAlpha = 1;
    if (t.hp < t.full) bar(c, t.x, t.y + 14, 40, t.hp / t.full, '#ffcf4a');
  }
  function bar(c, x, y, w, k, color) { K.box(c, x - w / 2 - 2, y - 2, w + 4, 9, 4); c.fillStyle = 'rgba(20,16,40,.7)'; c.fill(); K.box(c, x - w / 2, y, Math.max(3, w * k), 5, 2.5); c.fillStyle = color; c.fill(); }
  function stump(c, s) {
    P.put(c, P.left(s.kind), s.x, s.y, 1);
    var k = g.night ? 1 : Math.max(0.15, 1 - g.clock / 25), blink = (clock * 0.6 + s.x) % 3 < 0.12;      // they are watching, more and more
    if (blink) return;
    c.globalAlpha = k; [-5, 5].forEach(function (d) { K.dot(c, s.x + d, s.y - 5, 3.6, '#eafff2', 4.4); K.dot(c, s.x + d + (g.p.x > s.x ? 1 : -1), s.y - 4.5, 1.7, '#2a1c49', 2.2); }); c.globalAlpha = 1;
  }
  function chest(c, t) {
    shade2(c, t.x, t.y + 1, 0.95); P.put(c, P.chest(t.open), t.x, t.y, 1);
    if (t.open) return;
    var ok = g.coins >= R.price(g); c.globalAlpha = ok || t.near ? 1 : 0.75; K.put(c, P.icon('coin'), t.x - 13, t.y - 50, 0.6); K.label(c, String(R.price(g)), t.x + 9, t.y - 50, 19, ok ? '#ffe27a' : '#fff'); c.globalAlpha = 1;
  }
  function squirrel(c, t) { shade2(c, t.x, t.y + 2, 0.7); P.put(c, P.squirrel(), t.x, t.y - (t.cool > 0.8 ? 5 : 0), 1, 0, Math.cos(t.a) < 0); }
  function fire(c) {
    P.put(c, P.logs(), 0, 6, 1); if (g.fire <= 0) return;
    var k = 0.45 + g.fire * 0.75;
    for (var n = 0; n < 3; n++) { var j = Math.sin(clock * (9 + n * 3) + n) * 0.07; c.save(); c.translate(0, 2); c.scale((1 - n * 0.28) * k * (1 - j), (1 - n * 0.3) * k * (1 + j)); K.put(c, P.flame(n), 0, -30, 1); c.restore(); }
    bar(c, 0, 26, 50, g.fire, '#ff9d3c');
  }
  function beaver(c) {
    var p = g.p, hop = walk ? Math.abs(Math.sin(walk)) * 5 : 0, gone = g.over;
    shade2(c, p.x, p.y + 2, 0.75);
    if (p.safe > 0 && !gone && Math.floor(clock * 14) % 2) c.globalAlpha = 0.5;
    var turn = p.swing > 0 ? p.face + (1 - p.swing) * 2.2 * side - 1.1 * side : side > 0 ? -0.9 : Math.PI + 0.9, behind = Math.sin(turn) < -0.2 && p.swing <= 0, long = 1 + 0.15 * g.gifts.handle;
    function tool() { c.save(); c.translate(p.x + side * 9, p.y - 16 - hop); c.rotate(turn); if (side < 0) c.scale(1, -1); K.put(c, P.axe(g.axe), 0, 0, 0.86 * long); c.restore(); }
    if (p.swing > 0.25 && g.night) { c.strokeStyle = 'rgba(255,255,255,' + p.swing * 0.55 + ')'; c.lineWidth = 11; c.beginPath(); c.arc(p.x, p.y - 12, R.reach(g) * 0.8, p.face - 1.1, p.face + 1.1); c.stroke(); }
    if (behind) tool();
    P.put(c, P.beaver(p.safe > 0.5 || gone ? 'ouch' : 'ok'), p.x, p.y - hop, 1, gone ? 1.35 : Math.sin(walk) * 0.07, side < 0);
    if (!behind) tool();
    c.globalAlpha = 1;
  }
  function ghost(c, q) {
    var up = q.up, bob = Math.sin(q.wob) * 4, k = (0.3 + 0.7 * up), wide = Math.min(1, q.hp / q.full);
    c.globalAlpha = 0.5 * up; K.put(c, P.glow('g', 'rgba(150,255,220,.55)'), q.x, q.y - 22, q.kind === 'oak' ? 1.7 : 0.75); c.globalAlpha = up < 1 ? 0.3 + 0.6 * up : 0.94;
    var turn = q.mode === 'roll' ? clock * 18 : q.mode === 'aim' ? Math.sin(clock * 60) * 0.08 : Math.sin(q.wob * 0.6) * 0.06;
    if (q.mode === 'roll') { c.save(); c.translate(q.x, q.y - 22); c.rotate(turn); P.put(c, P.ghost(q.kind, q.hot > 0), 0, 22, k); c.restore(); }
    else P.put(c, P.ghost(q.kind, q.hot > 0), q.x, q.y - bob * 0.5 + (1 - up) * 14, k, turn, g.p.x < q.x);
    c.globalAlpha = 1;
    if (wide < 1) bar(c, q.x, q.y + 10, q.kind === 'oak' ? 90 : 34, Math.max(0, wide), '#8dffc9');
  }
  // On the ground: where a ghost is about to roll or stomp.
  function warnings(c) {
    g.ghosts.forEach(function (q) {
      if (q.mode !== 'aim') return;
      c.fillStyle = 'rgba(255,70,60,' + (0.3 + 0.14 * Math.sin(clock * 30)) + ')';
      if (q.kind === 'oak') { c.beginPath(); c.arc(q.x, q.y, R.STOMP, 0, T); c.fill(); }
      else { c.save(); c.translate(q.x, q.y); c.rotate(Math.atan2(q.dy, q.dx)); c.beginPath(); c.moveTo(0, -20); c.lineTo(270, -20); c.lineTo(300, 0); c.lineTo(270, 20); c.lineTo(0, 20); c.fill(); c.restore(); }
    });
    rings.forEach(function (r) { c.strokeStyle = 'rgba(255,240,200,' + (1 - r.t) + ')'; c.lineWidth = 12 * (1 - r.t) + 1; c.beginPath(); c.arc(r.x, r.y, R.STOMP * (0.3 + 0.7 * r.t), 0, T); c.stroke(); });
  }
  // The dark, with holes for the lights. Painted at a quarter of the size: it is soft anyway.
  function night(c, cx, cy) {
    var W = Math.ceil(st.w / 4), H = Math.ceil(st.h / 4), n, p = g.p, z = zoom;
    if (shade.width !== W || shade.height !== H) { shade.width = W; shade.height = H; }
    n = shade.getContext('2d'); n.setTransform(1, 0, 0, 1, 0, 0); n.globalCompositeOperation = 'source-over'; n.clearRect(0, 0, W, H); n.fillStyle = 'rgba(17,16,62,' + dark + ')'; n.fillRect(0, 0, W, H);
    n.globalCompositeOperation = 'destination-out';
    function hole(x, y, r, k) { n.globalAlpha = k; K.put(n, P.glow('hole', '#000'), (cx + (x - p.x) * z) / 4, (cy + (y - p.y) * z) / 4, r * z / 400); }
    var f = R.light(g); if (f) { hole(0, 0, f * 1.35 + Math.sin(clock * 9) * 4, 1); hole(0, 0, f * 1.2, 0.8); }
    hole(p.x, p.y - 14, 170, 0.95); g.throwers.forEach(function (t) { hole(t.x, t.y - 10, 80, 0.6); }); n.globalAlpha = 1;
    c.save(); st.home(); c.drawImage(shade, 0, 0, W * 4, H * 4); c.restore();
    if (f) { c.globalAlpha = Math.min(1, dark * 1.2); K.put(c, P.glow('warm', 'rgba(255,170,60,.42)'), 0, -6, f / 95); c.globalAlpha = 1; }
    c.strokeStyle = 'rgba(255,220,140,' + dark * 0.45 + ')'; c.lineWidth = 2.5; if (f) { c.setLineDash([10, 12]); c.beginPath(); c.arc(0, 0, f, 0, T); c.stroke(); c.setLineDash([]); }
  }
  // At the edge of the screen: the way to the fire, and to a chest there are coins for.
  function arrows(c) {
    var p = g.p, cx = st.w / 2, cy = middle(), list = [];
    list.push({ x: 0, y: 0, s: P.flame(1), k: 0.42, dy: 10 });
    if (g.coins >= R.price(g)) { var best = null, d0 = 1e9; g.chests.forEach(function (t) { var d = Math.hypot(t.x - p.x, t.y - p.y); if (!t.open && d < d0) { d0 = d; best = t; } }); if (best) list.push({ x: best.x, y: best.y, s: P.chest(false), k: 0.62, dy: 9 }); }
    list.forEach(function (o) {
      var dx = (o.x - p.x) * zoom, dy = (o.y - p.y) * zoom, up = cy - 160, down = st.h - cy - 125, k = Math.max(Math.abs(dx) / (cx - 30), dy < 0 ? -dy / up : dy / down);
      if (k < 1.12) return;
      var x = cx + dx / k, y = cy + dy / k, a = Math.atan2(dy, dx);
      c.fillStyle = 'rgba(20,16,44,.72)'; c.beginPath(); c.arc(x, y, 21, 0, T); c.fill(); c.fillStyle = '#ffcf4a'; c.beginPath(); c.moveTo(x + Math.cos(a) * 31, y + Math.sin(a) * 31); c.lineTo(x + Math.cos(a + 0.45) * 22, y + Math.sin(a + 0.45) * 22); c.lineTo(x + Math.cos(a - 0.45) * 22, y + Math.sin(a - 0.45) * 22); c.fill();
      P.put(c, o.s, x, y + o.dy, o.k);
    });
  }

  // ---------- the top rows and the buttons: written only when something changed ----------
  var was = {};
  function changed(key, v) { if (was[key] === v) return false; was[key] = v; return true; }
  function pic(paint, size) { var cv = K.canvas(size * 2, size * 2), c = cv.getContext('2d'); c.translate(size, size); c.scale(2, 2); paint(c); return cv; }
  function small(name) { return pic(function (c) { K.put(c, P.icon(name), 0, 0, 0.62); }, 24); }
  function count(box, cv, n) { var s = document.createElement('span'); s.appendChild(cv); s.appendChild(document.createTextNode(n)); box.appendChild(s); }
  var GHOSTS = ['tree', 'rock', 'bush', 'crystal'], face = { tree: [0.3, 12], rock: [0.42, 9], bush: [0.72, 9], crystal: [0.38, 11] };
  function hud() {
    K.text($('dayText'), (g.night ? '🌙 ' : '☀️ ') + g.day); K.text($('score'), g.score.toLocaleString('en'));
    var part = Math.round(100 * Math.max(0, g.clock) / (g.night ? R.NIGHT : R.DAY)); if (changed('part', part)) $('clock').style.transform = 'scaleX(' + part / 100 + ')';
    if (changed('mode', (g.night ? 2 : 0) + (g.clock < 8 ? 1 : 0))) { $('play').classList.toggle('night', g.night); $('play').classList.toggle('late', !g.night && g.clock < 8); }
    var i, box;
    if (changed('hp', g.p.hp + '/' + g.p.max)) {
      box = $('hearts'); box.textContent = ''; box.setAttribute('aria-label', g.p.hp + ' of ' + g.p.max + ' hearts');
      if (g.p.max > 7) count(box, small('heart'), g.p.hp + '/' + g.p.max); else for (i = 0; i < g.p.max; i++) box.appendChild(small(i < g.p.hp ? 'heart' : 'noheart'));
    }
    var coins = Math.floor(g.coins + 1e-6);
    if (changed('bag', [g.wood, g.stone, g.berry, g.crystal, coins].join())) { box = $('bag'); box.textContent = ''; ['wood', 'stone', 'berry', 'crystal'].forEach(function (k) { if (g[k] || k !== 'crystal') count(box, small(k), g[k]); }); count(box, small('coin'), coins); }
    var now = g.night ? { all: g.ghosts.length + g.rise.length } : g.tonight;
    if (changed('tonight', g.night + JSON.stringify(now))) {
      box = $('tonight'); box.textContent = '';
      if (g.night) count(box, pic(function (c) { P.put(c, P.ghost('wisp'), 0, 9, 0.5); }, 24), now.all);
      else if (GHOSTS.some(function (k) { return now[k]; })) { box.innerHTML = '<em>Tonight</em>'; GHOSTS.forEach(function (k) { if (now[k]) count(box, pic(function (c) { P.put(c, P.ghost(k), 0, face[k][1], face[k][0]); }, 24), now[k] * (R.GHOSTS[k].many || 1)); }); }
    }
    var cost = R.costs(g);
    MAKE.forEach(function (m) {
      var ok = R.can(g, m.id), full = m.id === 'thrower' && g.throwers.length >= 5, key = ok + '|' + g.axe + '|' + Object.keys(cost[m.id]).map(function (k) { return cost[m.id][k] + (g[k] >= cost[m.id][k] ? 'y' : 'n'); }).join() + full;
      if (!changed('m' + m.id, key)) return;
      m.b.classList.toggle('can', ok); m.b.setAttribute('aria-disabled', !ok); m.cost.textContent = '';
      if (m.id === 'axe') { var n = pic(m.paint, 42); m.b.replaceChild(n, m.cv); m.cv = n; }
      if (full) { m.cost.textContent = '5/5'; return; }
      Object.keys(cost[m.id]).forEach(function (k) { var s = document.createElement('span'); if (g[k] < cost[m.id][k]) s.className = 'no'; s.appendChild(small(k)); s.appendChild(document.createTextNode(cost[m.id][k])); m.cost.appendChild(s); });
    });
  }
  var MAKE = [
    { id: 'axe', name: 'Better axe', paint: function (c) { K.put(c, P.axe(g.axe + 1), -13, 9, 0.62, -0.6); } },
    { id: 'fire', name: 'Feed the fire', paint: function (c) { P.put(c, P.logs(), 0, 12, 0.6); P.put(c, P.flame(0), 0, 10, 0.52); P.put(c, P.flame(1), 0, 10, 0.36); } },
    { id: 'pie', name: 'Bake a pie: two hearts back', paint: function (c) { K.put(c, P.icon('pie'), 0, 1, 1.05); } },
    { id: 'thrower', name: 'A squirrel that throws pine cones', paint: function (c) { P.put(c, P.squirrel(), 1, 16, 0.66); } }
  ];
  function make(id) { if (screen === 'play' && !paused && !g.offer) { if (R.make(g, id)) take(); else K.sfx('clink'); } }
  function buttons() {
    MAKE.forEach(function (m, i) {
      m.b = document.createElement('button'); m.b.id = 'make-' + m.id; m.b.setAttribute('aria-label', m.name); m.cv = pic(m.paint, 42); m.cost = document.createElement('div'); m.cost.className = 'cost';
      var k = document.createElement('kbd'); k.textContent = i + 1; m.b.append(m.cv, m.cost, k); $('make').appendChild(m.b); m.b.addEventListener('click', function () { make(m.id); });
    });
  }

  // ---------- gifts, pause and screens ----------
  function offer(from) {
    var box = $('gifts'); stick.stop(); box.textContent = ''; openedAt = performance.now(); K.sfx('gift');
    $('offerTitle').textContent = from === 'dawn' ? 'Morning gift' : 'Treasure!';
    g.offer.ids.forEach(function (id, i) {
      var G = R.GIFTS[id], b = document.createElement('button'), n = g.gifts[id];
      b.innerHTML = '<span class="face">' + FACES[id] + '</span><b>' + G.name + (n ? ' <u>' + '●'.repeat(n) + '</u>' : '') + '</b><small>' + G.text + '</small>';
      b.addEventListener('click', function () { pick(i); }); box.appendChild(b);
    });
    $('toast').classList.remove('show'); $('offer').classList.add('show');
  }
  function pick(i) {
    if (!g.offer || i >= g.offer.ids.length || performance.now() - openedAt < 350) return;      // a thumb that was still steering picks nothing
    R.choose(g, i); $('offer').classList.remove('show'); K.sfx('make'); fx.burst(g.p.x, g.p.y - 30, 16, ['#ffd34d', '#ff9ec0', '#fff'], 200, 6);
  }
  function pause(on) { if (screen !== 'play' || g.over) return; paused = on; stick.stop(); $('pause').classList.toggle('show', on); }
  function start() { K.audio(); stick.stop(); paused = false; begin(false); was = {}; screen = 'play'; show('play'); }
  function over() {
    screen = 'end'; stick.stop(); K.sfx('over'); buzz([60, 40, 120]);
    var better = save.add(g.score), nights = g.day - 1, mine = g;
    $('endTitle').textContent = nights ? nights + (nights === 1 ? ' night survived' : ' nights survived') : 'Haunted already!';
    $('endText').textContent = 'You took ' + g.taken + ' things. ' + g.rested + (g.rested === 1 ? ' ghost' : ' ghosts') + ' put to rest.';
    $('endScore').textContent = g.score.toLocaleString('en');
    $('endSplit').textContent = 'Ghosts ' + (g.score - g.nights).toLocaleString('en') + ' + nights ' + g.nights.toLocaleString('en');
    $('endBest').textContent = better ? '🎉 New best!' : 'Best ' + save.get().toLocaleString('en');
    $('endCompare').textContent = '';
    setTimeout(function () {
      if (g !== mine) return;
      show('end');
      if (window.Leaderboard) { Leaderboard.poll(); Leaderboard.compare($('endCompare'), 'best'); }
      if (window.Mailbox) Mailbox.finished();
    }, 1100);
  }
  function home() { paused = false; $('pause').classList.remove('show'); screen = 'title'; begin(true); show('title'); titleBest(); }
  function titleBest() { $('titleBest').textContent = save.get() ? '🏅 Best ' + save.get().toLocaleString('en') : ''; }
  $('playBtn').addEventListener('click', start); $('againBtn').addEventListener('click', start); $('homeBtn').addEventListener('click', home); $('quit').addEventListener('click', home);
  $('pauseBtn').addEventListener('click', function () { pause(true); }); $('goOn').addEventListener('click', function () { pause(false); });
  K.mute($('muteBtn'));
  window.addEventListener('keydown', function (e) {
    if (screen !== 'play' || e.repeat) return;
    if (e.key === 'Escape') { if (!g.offer) pause(!paused); return; }
    var n = '1234'.indexOf(e.key); if (n < 0 || e.key === '') return;
    if (g.offer) pick(n); else make(MAKE[n].id);
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden) { if (!g.offer) pause(true); loop.stop(); } else loop.start(); });

  st.onfit = function () { zoom = Math.max(0.8, Math.min(1.6, Math.min(st.w, st.h * 0.8) / 430)); };
  var loop = K.loop(st, step, draw);
  st.fit(); begin(true); buttons(); titleBest();
  function card(id, fn) { var c = $(id).getContext('2d'); c.scale(2, 2); fn(c); }
  card('pic1', function (c) { P.put(c, P.thing('tree', 0), 60, 56, 0.52); P.put(c, P.beaver('ok'), 24, 56, 0.72); K.put(c, P.axe(1), 32, 42, 0.6, -0.5); });
  card('pic2', function (c) { P.put(c, P.left('tree'), 42, 50, 1.7); [-9, 9].forEach(function (d) { K.dot(c, 42 + d, 41, 6, '#fff', 7); K.dot(c, 40 + d, 42, 3, '#2a1c49', 3.6); }); });
  card('pic3', function (c) { K.box(c, 0, 0, 84, 62, 12); c.fillStyle = '#282560'; c.fill(); P.put(c, P.ghost('tree'), 58, 54, 0.46); P.put(c, P.ghost('bush'), 40, 26, 0.5); P.put(c, P.beaver('ok'), 20, 56, 0.6, 0); });
  loop.start();
  window.__game = { get g() { return g; }, start: start, screen: function () { return screen; }, stick: stick, loop: loop, step: step, draw: draw, take: take };
  // For squad battles (shared/battle.js): the score right now, null when no round is going on.
  window.RoundNow = function () { return screen === 'play' ? g.score : null; };
})();
