/* No Pop Intended: screens, input and drawing. Rules in rules.js, the soap film in film.js, pictures in draw.js, the frame in shared/endless.js. */
(function () {
  'use strict';
  var R = window.Rules, K = window.PlayKit, A = window.Art, D = window.Draw, $ = function (id) { return document.getElementById(id); };
  var st = K.stage($('stage')), film = Film.create(), fx = EndlessKit.fx(), g = R.newGame(5), mode = 'title', time = 0, acc = 0, shake = 0, Rb = 150, cx = 0, cy = 0, yaw = 0, pitch = 0.3, cam = null;
  var look = { dir: 1, walk: 0, mood: 'ok', moodT: 0 }, seen = 'garden', was = null, fade = 0, leaving = [], pop = null, rand = R.rng(99), mind = {}, hint = 0, squash = 0, trail = [], LOW = R.spot(-Math.PI / 2, 0), HIGH = R.spot(Math.PI / 2, 0);
  K.sounds({
    pour: [['sine', 520, 760, 0.09, 0.035]], fill: [['sine', 300, 620, 0.1, 0.06]], full: [['triangle', 784, 1047, 0.14, 0.13]], slip: [['sine', 660, 1320, 0.16, 0.16], ['triangle', 990, 1480, 0.22, 0.1, 0.08]], big: [['triangle', 523, 523, 0.1, 0.18], ['triangle', 784, 784, 0.1, 0.18, 0.1], ['triangle', 1047, 1568, 0.3, 0.18, 0.2]],
    torn: [['sawtooth', 420, 90, 0.22, 0.12], ['sine', 180, 60, 0.35, 0.25]], kick: [['triangle', 420, 980, 0.12, 0.17]], splash: [['sine', 900, 300, 0.18, 0.14], ['triangle', 500, 1100, 0.2, 0.08, 0.05]], ouch: [['square', 240, 120, 0.12, 0.07]], coming: [['sine', 880, 700, 0.12, 0.06]], bigcoming: [['triangle', 330, 294, 0.25, 0.15], ['triangle', 330, 262, 0.4, 0.15, 0.28]],
    alarm: [['square', 620, 620, 0.09, 0.045], ['square', 620, 620, 0.09, 0.045, 0.16]], phew: [['triangle', 523, 659, 0.12, 0.12], ['triangle', 784, 784, 0.2, 0.12, 0.12]], joined: [['sine', 300, 900, 0.22, 0.14]], fell: [['sine', 700, 160, 0.4, 0.1]],
    place: [['triangle', 523, 523, 0.1, 0.16], ['triangle', 659, 659, 0.1, 0.16, 0.1], ['triangle', 880, 880, 0.3, 0.17, 0.2]], gift: [['sine', 660, 1320, 0.24, 0.16], ['sine', 990, 1980, 0.3, 0.1, 0.1]], pop: [['square', 1200, 80, 0.07, 0.25], ['sine', 500, 60, 0.25, 0.3]], over: [['triangle', 440, 330, 0.35, 0.16, 0.5], ['triangle', 330, 220, 0.6, 0.16, 0.85]]
  });
  var kit = EndlessKit.create({
    hud: '<span id="place" aria-label="Place"></span>', dailyLabel: 'Bubble of the day',
    badges: [
      { id: 'slip10', icon: '🌼', name: 'Let 10 things slip through', test: function () { return g.slips >= 10; } },
      { id: 'clean1', icon: '✨', name: 'A place without a single tear', test: function () { return g.clean >= 1; } },
      { id: 'save3', icon: '😅', name: 'Save the bubble at the last moment 3 times', test: function () { return g.saves >= 3; } },
      { id: 'place5', icon: '☔', name: 'Reach the rainy street', test: function () { return g.place >= 5; } },
      { id: 'place8', icon: '🌅', name: 'Float above the clouds', test: function () { return g.place >= 8; } },
      { id: 'k6', icon: '👑', name: 'Score 6,000', test: function (r) { return r.score >= 6000; } }
    ],
    start: function (round) { film1(function () { begin(round.seed); hint = kit.once('go') ? 8 : 0; }); },
    home: function () { begin(5); mode = 'title'; mind = {}; if (st.w) size(); }
  });
  $('play').insertAdjacentHTML('beforeend', '<button id="splash" aria-label="Splash"></button><div id="gifts" class="gifts" data-qs-keep><h2 id="giftTitle"></h2><div id="giftList"></div></div>');
  function begin(seed) { g = R.newGame(seed); mode = 'play'; seen = 'garden'; was = null; fade = 0; pop = null; leaving = []; trail = []; acc = shake = 0; yaw = 0; pitch = 0.3; look.mood = 'ok'; fx.clear(); go = null; held = null; keys = {}; $('gifts').classList.remove('show'); if (st.w) size(); }
  function calm() { return K.calm || (window.VBSettings && VBSettings.calm()); }

  // The bubble has more room in a round than on the title.
  function size() { var title = mode === 'title', room = st.h - (title ? 250 : 170); Rb = Math.min(st.w * 0.415, room * 0.44, 400); cx = st.w / 2; cy = title ? st.h * 0.47 : 62 + (st.h - 62) * 0.455; aim(1); }
  st.onfit = function () {
    size(); K.dropPics();
    EndlessKit.warm(R.PLACES.slice(0, 2).map(function (p) { return function () { D.scene(p.id, W(), st.h); }; }).concat(R.PLACES.slice(0, 2).map(function (p) { return function () { D.thing(p.item, S(0.36)); D.thing(p.big, S(0.62)); }; })));
  };
  function W() { return Math.round(st.w * 1.16); }
  function S(k) { return Math.round(Rb * k); }

  // ---------- where things are ----------
  // The camera goes round with the bear, but up is always up: soap must be seen to run down.
  function aim(k) {
    var p = g.pos, right = [Math.cos(yaw), 0, -Math.sin(yaw)], front = [Math.sin(yaw), 0, Math.cos(yaw)], sx = R.dot(p, right), sz = R.dot(p, front), flat = Math.hypot(sx, sz), want = Math.max(-0.95, Math.min(0.95, Math.asin(Math.max(-1, Math.min(1, p[1]))) * 0.8));
    if (k >= 1 && flat > 0.05) yaw = Math.atan2(p[0], p[2]); else if (sz < 0 && Math.abs(sx) < 0.03) yaw += k * 0.1; else yaw += k * Math.atan2(sx, Math.max(0.35, sz)) * Math.min(1, flat * 1.6);
    pitch += (want - pitch) * k; var cp = Math.cos(pitch), sp = Math.sin(pitch), s = Math.sin(yaw), c = Math.cos(yaw);
    cam = [[c, 0, -s], [-sp * s, cp, -sp * c], [cp * s, sp, cp * c]];
  }
  function at(p) { return { x: cx + R.dot(p, cam[0]) * Rb, y: cy - R.dot(p, cam[1]) * Rb, z: R.dot(p, cam[2]) }; }
  function under(x, y) {      // the point of the film under the finger, or the nearest edge. The drop, and just outside top and bottom, mean the poles
    var a = (x - cx) / Rb, b = (cy - y) / Rb, l = Math.hypot(a, b), q = at(LOW), z;
    if (q.z > -0.75 && Math.abs(x - q.x) < Rb * 0.26 && y > q.y - Rb * 0.1 && y < q.y + Rb * 0.6) return LOW; if (l > 0.98 && Math.abs(a) < 0.35) return b < 0 ? LOW : HIGH; if (l > 0.985) { a *= 0.985 / l; b *= 0.985 / l; } z = Math.sqrt(Math.max(0, 1 - a * a - b * b));
    return R.unit([0, 1, 2].map(function (i) { return cam[0][i] * a + cam[1][i] * b + cam[2][i] * z; }));
  }
  // How much something standing at p leans on the screen: feet towards the middle near the edge.
  function lean(q) { var x = (q.x - cx) / Rb, y = (cy - q.y) / Rb, r = Math.hypot(x, y); return Math.atan2(x, Math.max(y, -0.25) + 0.9) * Math.min(1, r * 1.1); }

  // ---------- hands ----------
  var held = null, go = null, keys = {}, cv = $('stage');
  function live() { return mode === 'play' && !ShowMe.on && !g.choice && !g.over; }
  cv.addEventListener('pointerdown', function (e) { if (!live() || e.button > 0) return; held = { id: e.pointerId, x: e.clientX, y: e.clientY }; used(); try { cv.setPointerCapture(e.pointerId); } catch (err) { /* already gone */ } });
  cv.addEventListener('pointermove', function (e) { if (held && e.pointerId === held.id) { held.x = e.clientX; held.y = e.clientY; } });
  function up(e) { if (held && e.pointerId === held.id) { if (live()) go = under(held.x, held.y); held = null; } }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  function used() { if (hint) hint = Math.min(hint, 2.5); kit.once('go', true); }
  function splash() { if (live() && R.splash(g)) { kit.once('splash', true); events(); } }
  $('splash').addEventListener('pointerdown', function (e) { e.preventDefault(); splash(); });
  $('splash').addEventListener('click', function (e) { if (!e.detail) splash(); });
  var KEY = { ArrowUp: 'u', w: 'u', ArrowRight: 'r', d: 'r', ArrowDown: 'd', s: 'd', ArrowLeft: 'l', a: 'l' };
  window.addEventListener('keydown', function (e) {
    if (mode !== 'play' || ShowMe.on || e.ctrlKey || e.metaKey || e.altKey) return;
    if (g.choice && !g.over) { if (/^[123]$/.test(e.key)) take(g.choice[e.key - 1]); return; }
    if (e.key === ' ') { e.preventDefault(); if (document.activeElement) document.activeElement.blur(); if (!e.repeat) splash(); return; }
    var k = KEY[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (k && live()) { e.preventDefault(); keys[k] = true; go = null; used(); }
  });
  window.addEventListener('keyup', function (e) { var k = KEY[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (k) keys[k] = false; });
  window.addEventListener('blur', function () { keys = {}; held = null; });
  function steer() {
    var x = (keys.r ? 1 : 0) - (keys.l ? 1 : 0), y = (keys.u ? 1 : 0) - (keys.d ? 1 : 0), p = g.pos, v, d, k; g.mv = [0, 0, 0];
    if (x || y) { v = [0, 1, 2].map(function (i) { return cam[0][i] * x + cam[1][i] * y; }); d = R.dot(v, p); v = R.unit([v[0] - p[0] * d, v[1] - p[1] * d, v[2] - p[2] * d]); g.mv = v; return; }
    var to = held ? under(held.x, held.y) : go; if (!to) return; d = R.gap(p, to); if (d < 0.035) { if (!held) go = null; return; }
    v = R.toward(p, to); k = Math.min(1, d * 5); g.mv = [v[0] * k, v[1] * k, v[2] * k];
  }

  // ---------- what happens ----------
  function say(t) { if (mode === 'play' && !ShowMe.on) kit.toast(t); }
  function events() {
    var quiet = mode === 'title', s = quiet ? function () { /* the title is silent */ } : K.sfx;
    g.events.splice(0).forEach(function (e) {
      var q = e.pos ? at(e.pos) : { x: cx, y: cy, z: 1 }, back = q.z < 0;
      if (e.points && !quiet && !ShowMe.on && e.type !== 'done' && e.type !== 'clean') fx.word('+' + e.points.toLocaleString('en'), q.x, q.y - Rb * 0.16, e.big);
      if (e.type === 'coming' && e.what === 'poke') s(e.big ? 'bigcoming' : 'coming', e.big ? 1 : 0.9 + Math.random() * 0.2);
      if (e.type === 'slip') { s(e.big ? 'big' : 'slip', 0.9 + Math.min(12, g.slips) * 0.02); fx.ring(q.x, q.y, Rb * (e.big ? 0.3 : 0.17), '#9ffff0'); fx.burst(q.x, q.y, back ? 5 : 14, ['#9ffff0', '#fff', '#ffb3f0'], 170, 4, 60); cheer('joy', 0.9); leaving.push({ kind: e.kind, pos: e.pos, big: e.big, t: 0, ok: true }); if (!quiet) K.buzz(e.big ? 30 : 12); }
      if (e.type === 'torn') { s('torn'); shake = Math.max(shake, e.big ? 1 : 0.6); fx.burst(q.x, q.y, 18, ['#fff', '#ffd0e8', '#b8a8ff'], 260, 4, 240); cheer('eek', 1.2); leaving.push({ kind: e.kind, pos: e.pos, big: e.big, t: 0, ok: false }); if (!quiet) K.buzz(60); if (kit.once('torn') && !quiet && !ShowMe.on) { kit.once('torn', true); say('Too dry! Mend the hole'); } }
      if (e.type === 'kick') { s('kick', e.burr ? 0.75 : 1 + Math.random() * 0.2); fx.burst(q.x, q.y, 10, e.burr ? ['#9dbb52', '#fff'] : ['#ece5f6', '#fff', '#ff7a8f'], 210, 4, 120); trail.push({ burr: e.burr, pos: e.pos, t: 0, spin: Math.random() < 0.5 ? -1 : 1 }); cheer('joy', 0.6); if (!quiet) K.buzz(14); }
      if (e.type === 'splash') { s('splash'); squash = 1; fx.ring(q.x, q.y, Rb * e.r * 0.75, '#9ffff0'); fx.ring(q.x, q.y, Rb * e.r * 0.45, '#fff'); fx.burst(q.x, q.y, 26, ['#9ffff0', '#8fc8ff', '#e0b8ff', '#fff'], 330, 5, 160); K.buzz(20); }
      if (e.type === 'ouch') { s('ouch'); shake = Math.max(shake, 0.4); cheer('eek', 0.8); if (!quiet) K.buzz(35); if (!quiet && kit.once('burr') && !ShowMe.on) { kit.once('burr', true); say('Prickly! Use the splash'); } }
      if (e.type === 'joined') { s('joined'); fx.ring(q.x, q.y, Rb * 0.36, '#fff'); fx.burst(q.x, q.y, 10, ['#fff', '#9ffff0'], 120, 4, 0); }
      if (e.type === 'fell') { s('fell'); q = at(LOW); fx.burst(q.x, q.y + Rb * 0.3, 8, ['#9ff7e6', '#c98aff'], 60, 6, 500); }
      if (e.type === 'phew') { s('phew'); if (!quiet && !ShowMe.on) fx.word('Phew!', cx, cy - Rb * 0.55, true); cheer('joy', 1); }
      if (e.type === 'place') { was = seen; seen = e.place.id; fade = was === seen ? 0 : 1; if (e.n > 1) { s('place'); say(e.place.name); } var next = R.PLACES[e.n % R.PLACES.length]; if (mode !== 'title') EndlessKit.warm([function () { D.scene(next.id, W(), st.h); }, function () { D.thing(next.item, S(0.36)); }, function () { D.thing(next.big, S(0.62)); }]); }
      if (e.type === 'done' && !quiet) { fx.word('+' + e.points.toLocaleString('en'), cx, cy - Rb * 0.3, true); if (e.clean) fx.word('No tears! +' + e.points.toLocaleString('en'), cx, cy - Rb * 0.52, true); }
      if (e.type === 'choice' && !quiet && !ShowMe.on) setTimeout(function () { if (g.choice && mode === 'play') offer(); }, 650);
      if (e.type === 'gift') s('gift');
      if (e.type === 'pop') burst(e.pos, s);
    });
  }
  function cheer(m, t) { look.mood = m; look.moodT = t; }
  function offer() {
    var box = $('giftList'); $('giftTitle').textContent = 'A gift for the journey'; box.textContent = ''; held = null; go = null; keys = {};
    g.choice.forEach(function (k) {
      var b = document.createElement('button'), p = D.gift(k, 74), c = document.createElement('canvas'), n = g.gifts[k] || 0, t = document.createElement('span'); c.width = p.width; c.height = p.height; c.getContext('2d').drawImage(p, 0, 0);
      t.innerHTML = '<b></b><small></small>'; t.firstChild.textContent = R.GIFTS[k].name + (n ? ' ' + (n + 1) : ''); t.lastChild.textContent = R.GIFTS[k].text; b.appendChild(c); b.appendChild(t); b.setAttribute('data-gift', k); b.addEventListener('click', function () { take(k); }); box.appendChild(b);
    });
    $('gifts').classList.add('show');
  }
  function take(k) { if (!$('gifts').classList.contains('show')) return; $('gifts').classList.remove('show'); R.choose(g, k); events(); }
  function burst(pos, s) {
    var q = at(pos), i; s('pop'); s('over'); shake = 1.2; pop = { pos: pos, a: 0.02, t: 0, bear: at(g.pos), friends: g.friends.map(function (f) { return at(f.pos); }) };
    for (i = 0; i < 46; i++) { var a = Math.random() * 6.3; fx.burst(cx + Math.cos(a) * Rb, cy + Math.sin(a) * Rb, 1, ['#9ffff0', '#fff', '#ffb3f0', '#ffe27a', '#8fc8ff'], 190, 4, 320); } fx.ring(q.x, q.y, Rb * 0.5, '#fff');
    if (mode === 'title') { mode = 'title'; return; }
    if (ShowMe.on) return; mode = 'over'; K.buzz(120); var p = R.here(g), lap = g.place > R.PLACES.length;
    var c = document.createElement('canvas'), d = c.getContext('2d'); c.width = 520; c.height = 230; c.style.width = '260px'; d.drawImage(D.scene(p.id, W(), st.h), 0, st.h * 0.3 * D.scene(p.id, W(), st.h).height / st.h, D.scene(p.id, W(), st.h).width, D.scene(p.id, W(), st.h).width * 230 / 520, 0, 0, 520, 230); d.scale(2, 2); seed(d, 130, 74, 74, -0.1); D.bear(d, 130, 88, 62, { look: 0, dir: 1, walk: null, mood: 'zz', load: 0 });
    kit.finish({ score: g.score, title: 'Pop!', quip: p.name + ' · place ' + g.place + (lap ? ', second trip' : '') + ' · ' + g.slips + ' slipped through', pic: c, wait: 2300 });
  }
  // The dandelion seed that carries the bear down when the bubble is gone. No bear is ever hurt.
  function seed(c, x, y, s, turn) { D.poke(c, 'seed', x, y, s, turn, 1); }

  // ---------- every frame ----------
  function frame(dt) {
    time += dt; shake = Math.max(0, shake - dt * 2.6); fade = Math.max(0, fade - dt * 0.9); squash = Math.max(0, squash - dt * 4); look.moodT -= dt; if (look.moodT < 0) look.mood = g.worst && g.worst.k > 0.35 ? 'eek' : 'ok';
    if (mode === 'title') demo(dt);
    else if (mode === 'play' && !ShowMe.on) { steer(); run(dt); events(); }
    if (pop) { pop.t += dt; pop.a = Math.min(3.5, 0.02 + pop.t * 0.8 + pop.t * pop.t * 5); if (mode === 'title' && pop.t > 2.6) { begin(Math.floor(time)); mode = 'title'; mind = {}; size(); } }
    else aim(Math.min(1, dt * 3.4));
    if (mode === 'play') { kit.score(g.score); hud(); }
    draw(dt);
  }
  function run(dt) { acc += dt; while (acc >= R.STEP) { R.step(g, R.STEP); acc -= R.STEP; } }
  function demo(dt) { acc += dt; while (acc >= R.STEP) { if (!g.over) R.bot(g, 0.95, rand, mind); R.step(g, R.STEP); acc -= R.STEP; } events(); }
  function hud() {
    var b = $('splash'), z = R.sizes(g), full = Math.round(Math.min(1, g.bucket / z.bucket) * 12) / 12, can = R.canSplash(g), el = $('place'); b.hidden = !!g.choice || g.over;
    if (b.full !== full || b.size !== Rb) { b.full = full; b.size = Rb; b.textContent = ''; var p = D.bucket(58, full), c = document.createElement('canvas'); c.width = p.width; c.height = p.height; c.getContext('2d').drawImage(p, 0, 0); b.appendChild(c); }
    var k = can ? g.fluffs.some(function (f) { return f.t > 0 && R.gap(f.pos, g.pos) < z.splash; }) ? 'can now' : 'can' : ''; if (b.className !== k) b.className = k;
    K.text(el, 'Place ' + g.place); var part = Math.round(Math.min(1, g.clock / R.TIME) * 50) * 2; if (el.part !== part) { el.part = part; el.style.setProperty('--p', part + '%'); }
  }

  function backdrop(c, id, a, dx, dy) { c.globalAlpha = a; c.drawImage(D.scene(id, W(), st.h), -st.w * 0.08 + dx, dy, W(), st.h); c.globalAlpha = 1; }
  function draw(dt) {
    var c = st.ctx, i, o, q, k, L = D.LIGHT[seen], drift = Math.sin(yaw) * st.w * 0.045 + Math.sin(time * 0.13) * st.w * 0.02, Cy = cy, off = calm() ? 0 : Math.sin(time * 0.9) * 5;
    c.setTransform(st.dpr, 0, 0, st.dpr, 0, 0); c.lineJoin = c.lineCap = 'round';
    backdrop(c, seen, 1, -drift, 0); if (fade > 0 && was) { backdrop(c, was, K.ease(fade, 0, 1), -drift, 0); }
    D.air(c, seen, st.w, st.h, time, calm());
    if (shake > 0 && !calm()) c.translate(Math.sin(time * 73) * shake * 6, Math.cos(time * 61) * shake * 5);
    cy += off; if (g.sun && !pop) sun(c);
    if (!pop) { inside(c); things(c, true); }
    // the film itself
    var size = Math.min(720, Rb * 2 * Film.PAD * Math.min(1.5, st.dpr)), half = Rb * Film.PAD, wob = calm() ? 0.004 : 0.009 + shake * 0.03 + fade * 0.02;
    if (!pop || pop.a < 3.4) c.drawImage(film.draw(size, { cam: cam, film: g.film, rows: R.ROWS, cols: R.COLS, time: calm() ? time * 0.4 : time, top: L.top, low: L.low, glow: L.glow, ice: seen === 'winter' ? 1 - fade : 0, wob: wob, pop: pop }), cx - half, cy - half, half * 2, half * 2);
    if (!pop) { drop(c); things(c, false); people(c); ways(c); } else falling(c, dt);
    fx.draw(c, dt);
    cy = Cy; if (hint > 0 && mode === 'play' && !ShowMe.on && !g.choice) hands(c, dt);
    if (mode === 'title') { k = c.createLinearGradient(0, st.h - 280, 0, st.h); k.addColorStop(0, 'rgba(35,18,80,0)'); k.addColorStop(1, 'rgba(35,18,80,.7)'); c.fillStyle = k; c.fillRect(-20, st.h - 280, st.w + 40, 300); }
  }
  function sun(c) { var q = at(g.sun.pos); if (q.z < -0.2) return; c.globalAlpha = 0.75 * Math.min(1, (q.z + 0.2) * 3); A.put(c, A.glow(200, 'rgba(255,190,80,.95)'), cx + (q.x - cx) * 1.25, cy + (q.y - cy) * 1.25, Rb / 95 * (1 + Math.sin(time * 3) * 0.04)); c.globalAlpha = 1; }
  // What has slipped through floats around in the bubble for the rest of the trip.
  function inside(c) { g.inside.forEach(function (o, i) { var a = time * 0.23 + o.id * 2.4, r = Rb * (0.18 + 0.5 * A.rnd(o.id)), x = cx + Math.cos(a) * r, y = cy + Math.sin(a * 1.3 + o.id) * r * 0.75 + Rb * 0.05; c.globalAlpha = 0.85; D.poke(c, o.kind, x, y, S(0.2), a * 0.8 + o.id, 1); }); c.globalAlpha = 1; }

  // The ring where something will touch, and what is on its way. behind: draw what is on the far side.
  function circle(c, p, r, from, to) { var a = Math.abs(p[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0], s = R.unit([a[1] * p[2] - a[2] * p[1], a[2] * p[0] - a[0] * p[2], a[0] * p[1] - a[1] * p[0]]), t = [p[1] * s[2] - p[2] * s[1], p[2] * s[0] - p[0] * s[2], p[0] * s[1] - p[1] * s[0]], co = Math.cos(r), si = Math.sin(r), n = 30, i; c.beginPath(); for (i = 0; i <= n; i++) { var w = 1.5708 + (from + (to - from) * i / n) * 6.2832, x = Math.cos(w) * si, y = Math.sin(w) * si, q = at([p[0] * co - s[0] * x + t[0] * y, p[1] * co - s[1] * x + t[1] * y, p[2] * co - s[2] * x + t[2] * y]); if (i) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y); } }
  function things(c, behind) {
    var i, o, q, k, dim = behind ? 0.5 : 1;
    for (i = 0; i < g.pokes.length; i++) {
      o = g.pokes[i]; q = at(o.pos); if ((q.z < 0) !== behind) continue; var left = o.warn - o.t, ok = o.wet >= 1, hot = left < 2.2 && !ok; k = Math.min(1, o.t * 3);
      c.globalAlpha = dim * k; circle(c, o.pos, o.r, 0, 1); c.fillStyle = ok ? 'rgba(120,255,225,.22)' : hot && Math.sin(time * 16) > 0 ? 'rgba(255,70,90,.4)' : 'rgba(30,15,60,.22)'; c.fill(); c.strokeStyle = 'rgba(30,15,60,.65)'; c.lineWidth = Rb * 0.05; c.stroke(); c.strokeStyle = ok ? '#7dffe0' : hot ? '#ff5a6e' : '#fff'; c.lineWidth = Rb * 0.022; c.stroke();
      if (!ok && o.wet > 0.02) { circle(c, o.pos, o.r, 0, o.wet); c.strokeStyle = '#7dffe0'; c.lineWidth = Rb * 0.04; c.stroke(); }
      circle(c, o.pos, o.r * (1 + 1.5 * Math.max(0, left / o.warn)), 0, 1); c.strokeStyle = ok ? 'rgba(125,255,224,.75)' : 'rgba(255,255,255,.75)'; c.lineWidth = 2; c.stroke();
      if (ok && !behind) { c.save(); c.translate(q.x, q.y); c.scale(Rb / 150, Rb / 150); A.P(c, 'M-10 0 L-3 8 L11 -9', null, D.INK, 10); A.P(c, 'M-10 0 L-3 8 L11 -9', null, '#7dffe0', 5); c.restore(); }
      flying(c, o.kind, o.pos, o.big, 0.06 + 0.17 * Math.max(0, left), dim * k, left);
    }
    for (i = leaving.length - 1; i >= 0; i--) { o = leaving[i]; q = at(o.pos); if ((q.z < 0) !== behind) continue; if (o.big) flying(c, o.kind, o.pos, true, o.t < 0.35 ? -o.t * 1.1 : -0.385 + (o.t - 0.35) * 2.4, dim * Math.min(1, (1.4 - o.t) * 3), 0); else if (!o.ok) flying(c, o.kind, o.pos, false, o.t * 1.5, dim * Math.max(0, 1 - o.t), 0); else { c.globalAlpha = dim * Math.max(0, 1 - o.t * 1.6); D.poke(c, o.kind, q.x + (cx - q.x) * o.t, q.y + (cy - q.y) * o.t, S(0.3), Math.atan2(cx - q.x, q.y - cy) + 3.1416, 1 - o.t * 0.3); } }
    for (i = 0; i < g.drips.length; i++) { o = g.drips[i]; q = at(o.pos); if ((q.z < 0) !== behind) continue; k = 1 + 0.3 * Math.max(0, 4 - o.t); c.globalAlpha = dim * Math.min(1, o.t * 2); c.setLineDash([3, 7]); circle(c, o.pos, 0.2, 0, 1); c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.stroke(); c.setLineDash([]); A.put(c, droplet(S(0.34)), cx + (q.x - cx) * k, cy + (q.y - cy) * k - Math.max(0, 4 - o.t) * Rb * 0.05, 1 + 0.35 * Math.max(0, q.z) * (k - 1) * 2); }
    for (i = 0; i < g.fluffs.length; i++) { o = g.fluffs[i]; q = at(o.pos); if ((q.z < 0) !== behind) continue; k = o.t < 0 ? 1 + o.t * -0.8 : 1; c.globalAlpha = dim * (o.t < 0 ? 0.8 : 1); if (o.t >= 0) A.O(c, q.x, q.y, Rb * 0.1, Rb * 0.06, 'rgba(20,10,50,.35)'); A.put(c, D.fluff(o.burr, S(0.24), Math.floor(time * 5 + o.id) % 3), cx + (q.x - cx) * k, cy + (q.y - cy) * k - Rb * 0.07 - Math.abs(Math.sin(time * 5 + o.id)) * Rb * 0.02, (0.85 + 0.45 * o.full) * k, lean(q)); }
    if (g.worst && g.worst.k > 0.08) {
      q = at(g.worst.pos); if ((q.z < 0) === behind) { k = 0.5 + 0.5 * Math.sin(time * (8 + 14 * g.worst.k)); c.globalAlpha = dim * Math.min(1, g.worst.k * 5); circle(c, g.worst.pos, 0.17 + 0.02 * k, 0, 1); c.strokeStyle = 'rgba(20,5,40,.8)'; c.lineWidth = Rb * 0.06; c.stroke(); c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = Rb * 0.03; c.stroke(); circle(c, g.worst.pos, 0.17 + 0.02 * k, 0, 1 - g.worst.k); c.strokeStyle = k > 0.5 ? '#ff4d63' : '#ff9a5a'; c.lineWidth = Rb * 0.036; c.stroke(); if (!behind) A.put(c, bang(S(0.24)), q.x, q.y, 1 + 0.12 * k); }
    }
    c.globalAlpha = 1;
  }
  function flying(c, kind, pos, big, out, alpha, left) {
    var q = at(pos), n = Math.max(0.15, Math.hypot(q.x - cx, q.y - cy)), away = 1 + out, near = 1 + Math.max(0, q.z) * Math.max(0, out) * 0.7, x = cx + (q.x - cx) * away, y = cy + (q.y - cy) * away - Math.max(0, q.z) * Math.max(0, out) * Rb * 0.35, turn = Math.atan2(q.x - cx, cy - q.y);
    if (Math.max(0, q.z) > 0.2) turn *= Math.min(1, n / Rb * 1.2); if (left > 0 && !big) turn += Math.sin(time * 3 + pos[0] * 9) * 0.16; c.globalAlpha = alpha * (out > 0.2 && q.z > 0 ? Math.max(0.45, 1 - out * q.z * 0.5) : 1); D.poke(c, kind, x, y, big ? S(0.62) : S(0.36), turn, near); c.globalAlpha = 1;
  }
  function droplet(s) { return A.unit('drip', 110, 110, s, function (c) { var r = c.createRadialGradient(-12, -14, 4, 0, 0, 46); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(0.35, 'rgba(160,255,240,.55)'); r.addColorStop(0.75, 'rgba(150,170,255,.6)'); r.addColorStop(1, 'rgba(255,160,235,.95)'); A.D(c, 0, 0, 44, r); A.ring(c, 0, 0, 44, '#fff', 4); A.O(c, -17, -20, 11, 6, '#fff', -0.7); }); }
  function bang(s) { return A.unit('bang', 100, 100, s, function (c) { A.D(c, 0, 0, 40, D.INK); A.D(c, 0, 0, 34, '#ff4d63'); A.R(c, -5.5, -23, 11, 27, 5.5, '#fff'); A.D(c, 0, 14, 6.5, '#fff'); }); }
  // The drop that hangs at the bottom: all the soap that has run down.
  function drop(c) {
    var q = at(LOW), k = Math.min(1, g.drop / R.DROP_MAX), s = Rb * (0.10 + 0.2 * Math.sqrt(k)), sway = Math.sin(time * 1.7) * 0.06, i; if (q.z < -0.75) return;
    c.save(); c.translate(q.x, q.y - s * 0.25); c.rotate(sway); c.globalAlpha = 0.95; var l = c.createLinearGradient(0, 0, 0, s * 2); l.addColorStop(0, 'rgba(140,255,235,0)'); l.addColorStop(0.25, 'rgba(140,255,235,.6)'); l.addColorStop(0.5, 'rgba(110,170,255,.9)'); l.addColorStop(1, 'rgba(225,130,255,.95)'); c.beginPath(); c.moveTo(-s * 0.95, 0); c.bezierCurveTo(-s * 0.5, s * 0.35, -s * 0.75, s * 0.9, -s * 0.62, s * 1.3); c.bezierCurveTo(-s * 0.45, s * 2, s * 0.45, s * 2, s * 0.62, s * 1.3); c.bezierCurveTo(s * 0.75, s * 0.9, s * 0.5, s * 0.35, s * 0.95, 0); c.fillStyle = l; c.fill(); var e = c.createLinearGradient(0, s * 0.3, 0, s); e.addColorStop(0, 'rgba(255,255,255,0)'); e.addColorStop(1, 'rgba(255,255,255,.9)'); c.strokeStyle = e; c.lineWidth = 2; c.stroke(); A.O(c, -s * 0.26, s * 1.15, s * 0.13, s * 0.3, 'rgba(255,255,255,.85)', 0.2); A.D(c, s * 0.24, s * 1.5, s * 0.07, 'rgba(255,255,255,.8)'); c.restore(); c.globalAlpha = 1;
    if (g.bucket < R.sizes(g).bucket * 0.16 && !g.filling && g.drop > 0.006 && mode === 'play') { var up = Math.abs(Math.sin(time * 4)) * Rb * 0.05, by = q.y + s * 1.5 + Rb * 0.06, px = q.x + s + Rb * 0.2; A.ring(c, q.x, q.y + s * 0.6, s * 1.25 + up, 'rgba(30,15,60,.7)', 7); A.ring(c, q.x, q.y + s * 0.6, s * 1.25 + up, '#ffcf4a', 4); A.put(c, D.bucket(S(0.26), 0.5), px, by - Rb * 0.1 - up, 1); }
    if (g.filling) for (i = 0; i < 5; i++) { var t = (time * 1.8 + i / 5) % 1, p = at(g.pos); A.D(c, q.x + (p.x - q.x) * t + Math.sin(i * 9 + time * 8) * 7, q.y + s + (p.y - Rb * 0.16 - q.y - s) * t, Rb * 0.022, ['#9ff7e6', '#fff', '#c9a8ff'][i % 3]); }
  }
  function people(c) {
    var list = g.friends.map(function (f) { return { p: f.pos, f: f }; }); list.push({ p: g.pos }); list.forEach(function (o) { o.q = at(o.p); }); list.sort(function (a, b) { return a.q.z - b.q.z; });
    list.forEach(function (o) {
      var q = o.q, me = !o.f, f = o.f, v = me ? g.vel : f.v || [0, 0, 0], sx = R.dot(v, cam[0]), fast = Math.sqrt(R.dot(v, v)), h = me ? look : f, s = Rb * (me ? 0.38 : 0.28); if (Math.abs(sx) > 0.12) h.dir = sx < 0 ? -1 : 1; if (fast > 0.1) h.walk = (h.walk || 0) + fast * 0.26;
      c.globalAlpha = q.z < 0 ? 0.35 : 1; A.O(c, q.x, q.y + s * 0.1, s * 0.5, s * 0.13, 'rgba(20,10,50,.35)');
      if (me && g.pouring) for (var i = 0; i < 6; i++) { var t = (time * 1.6 + i / 6) % 1, a = i * 2.4 + 1; c.globalAlpha = 1 - t; A.D(c, q.x + Math.cos(a) * t * Rb * 0.26, q.y + Math.sin(a) * t * Rb * 0.17, Rb * 0.024 * (1.4 - t), ['#9ffff0', '#fff', '#ffb3f0'][i % 3]); } c.globalAlpha = q.z < 0 ? 0.35 : 1;
      c.save(); c.translate(q.x, q.y - s * 0.24); if (me && squash) c.scale(1 + squash * 0.16, 1 - squash * 0.2);
      D.bear(c, 0, 0, s, { look: me ? 0 : 1 + f.look, dir: h.dir || 1, turn: lean(q) * 0.75, walk: fast > 0.1 ? h.walk : null, load: me ? g.bucket / R.sizes(g).bucket : f.load / 0.022, mood: me ? look.mood : 'ok', blink: (time + (me ? 0 : 1.3)) % 3.4 < 0.12, pour: me && g.pouring }); c.restore(); c.globalAlpha = 1;
    });
    for (var i = trail.length - 1; i >= 0; i--) { var o = trail[i], q = at(o.pos), k; o.t += 1 / 60; if (o.t > 0.9) { trail.splice(i, 1); continue; } k = 1 + o.t * 2.6; A.put(c, D.fluff(o.burr, S(0.24), 0), cx + (q.x - cx) * k + o.spin * o.t * 60, cy + (q.y - cy) * k - o.t * 190 + o.t * o.t * 340, 1 - o.t * 0.4, o.spin * o.t * 11); }
    for (i = leaving.length - 1; i >= 0; i--) { leaving[i].t += 1 / 60; if (leaving[i].t > 1.4) leaving.splice(i, 1); }
  }
  // Signs on the edge of the bubble for what goes on round the back.
  function ways(c) {
    if (mode === 'title') return; var list = [];
    g.pokes.forEach(function (o) { if (o.wet < 1) list.push({ p: o.pos, kind: o.kind, k: (o.warn - o.t) / o.warn, big: o.big }); }); if (g.worst && g.worst.k > 0.08) list.push({ p: g.worst.pos, k: 1 - g.worst.k, bad: true });
    list.forEach(function (o) {
      var q = at(o.p), x = q.x - cx, y = q.y - cy, l = Math.hypot(x, y) || 1; if (q.z > 0.12) return; var r = Math.min(Rb * 1.09, st.w / 2 - 27), s = Rb * 0.115 * (o.big || o.bad ? 1.2 : 1); x = cx + x / l * r; y = cy + y / l * Rb * 1.09; s = Math.max(17, s);
      A.D(c, x, y, s + 3, 'rgba(30,15,60,.75)'); A.D(c, x, y, s, o.bad ? '#ff4d63' : '#fff'); if (o.bad) { A.put(c, bang(60), x, y, s / 24 * (1 + 0.1 * Math.sin(time * 14))); } else { c.save(); c.beginPath(); c.arc(x, y, s, 0, 7); c.clip(); D.poke(c, o.kind, x, y + s * 0.8, o.big ? 40 : 52, 0, s / 26); c.restore(); } c.strokeStyle = o.k < 0.35 ? '#ff4d63' : '#ffcf4a'; c.lineWidth = 4; c.beginPath(); c.arc(x, y, s + 2, -1.57, -1.57 + 6.283 * Math.max(0.02, o.k)); c.stroke();
    });
  }
  function falling(c) {
    var t = pop.t, list = [{ q: pop.bear, look: 0 }].concat(pop.friends.map(function (q, i) { return { q: q, look: i + 1 }; }));
    list.forEach(function (o, i) { var open = K.ease(t, 0.25, 0.7), s = Rb * (i ? 0.28 : 0.38), x = o.q.x + Math.sin(t * 1.8 + i) * 34 * open, y = o.q.y + (t < 0.35 ? t * t * 420 : 51 + (t - 0.35) * 62), sway = Math.sin(t * 1.8 + i + 0.6) * 0.18 * open; if (open > 0) seed(c, x, y - s * 0.3, s * 1.5 * open, sway); D.bear(c, x, y, s, { look: o.look, dir: 1, turn: sway, walk: t * 7, load: 0, mood: t < 0.6 ? 'eek' : 'joy' }); });
    g.inside.forEach(function (o) { var a = o.id * 2.4, r = Rb * (0.2 + 0.4 * A.rnd(o.id)); c.globalAlpha = Math.max(0, 1 - t * 0.5); D.poke(c, o.kind, cx + Math.cos(a) * r * (1 + t * 0.7), cy + Math.sin(a) * r * (1 + t * 0.5) + t * t * 60, S(0.2), a + t * 2, 1); }); c.globalAlpha = 1;
  }
  function hands(c, dt) {
    hint -= dt; if (hint <= 0) return; var a = Math.min(1, hint, (8 - hint) * 3), y = Math.min(st.h - 110, cy + Rb * 1.25);
    if (EndlessKit.mouse) { EndlessKit.keys(c, cx, y, ['W', 'A', 'S', 'D'], a); return; } if (held) return; K.hand(c, cx + Math.sin(time * 1.8) * Rb * 0.45, cy + Rb * 0.3 - Math.cos(time * 1.8) * Rb * 0.2, 86, 1, a);
  }

  // ---------- moving pictures before the first round: fetch soap, wet the ring, and the seed slips through ----------
  function film1(then) {
    ShowMe.first({ key: 'nopopintended.intro', secs: 12, skipAt: { right: 12, top: 62 }, then: then, script: function* (h) {
      begin(5); g.plan = []; g.fluffs = []; g.bucket = 0; g.drop = 0.2; g.pos = R.spot(-0.55, 0); aim(1);
      function tick(dt) { steer(); run(dt); g.plan = []; events(); }
      function upTo(done, max) { var t = 0; return function (dt) { t += dt; tick(dt); return done() || t > max; }; }
      function* walk(to, done, max) { var t = 0; yield h.go(function () { return at(to()); }, 0.45); h.press(true); yield function (dt) { t += dt; var q = at(to()); h.at(q); held = { id: -1, x: q.x, y: q.y }; tick(dt); return done() || t > max; }; h.press(false); held = null; go = null; }
      g.pokes.push({ id: 1, pos: R.spot(0.45, 0.35), r: 0.15, big: false, t: 0, warn: 30, wet: 0, kind: 'seed' }); g.id = 1; near(g.pokes[0].pos);
      yield upTo(function () { return false; }, 0.5);
      yield* walk(function () { return R.spot(-1.3, 0); }, function () { return g.bucket > 0.057; }, 3.2);
      var p = g.pokes[0]; h.ring(function () { return at(p.pos); }, 1.4, Rb * 0.2); p.warn = p.t + 4.6;
      yield* walk(function () { return p.pos; }, function () { return p.wet >= 1.05 || g.pokes.length === 0; }, 3.6);
      h.hide(); yield upTo(function () { return g.pokes.length === 0; }, 4); h.mark(true, { x: cx, y: cy - Rb * 0.1 }); yield upTo(function () { return false; }, 1.1);
    } });
    function near(pos) { for (var i = 0; i < g.film.length; i++) { var r = (i / R.COLS) | 0, c = i % R.COLS, q = R.spot(Math.PI / 2 - (r + 0.5) * Math.PI / R.ROWS, (c + 0.5) * 2 * Math.PI / R.COLS); if (R.gap(q, pos) < 0.42) g.film[i] = 0.4; } }
  }
  st.fit(); kit.home(); K.loop(frame, st).start();
  window.__game = { game: function () { return g; }, kit: kit, stage: st, film: film, mode: function () { return mode; }, set: function (f) { f(g); aim(1); }, bot: function (skill, secs) { for (var i = 0; i < secs * 60 && !g.over; i++) { R.bot(g, skill, rand, mind); R.step(g, R.STEP); g.events.length = 0; } $('gifts').classList.remove('show'); seen = R.here(g).id; was = null; aim(1); } };
})();
