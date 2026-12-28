/* Day for Knight: screens, input and drawing. Rules in rules.js, looks in draw.js, the frame in shared/endless.js. */
(function () {
  'use strict';
  var R = window.Rules, K = window.PlayKit, A = window.Art, D = window.Draw, $ = function (id) { return document.getElementById(id); };
  var st = K.stage($('stage')), g = R.newGame(3), mode = 'title', time = 0, acc = 0, u = 40, camY = 0, fx = EndlessKit.fx(), wipe = 1, shake = 0, squash = 0, spin = 0, trail = [], auto = null, demo = 3, told = {}, froze = false;
  K.sounds({
    day: [['triangle', 520, 1040, 0.14, 0.16], ['sine', 1040, 1560, 0.16, 0.07, 0.05]], night: [['triangle', 780, 390, 0.16, 0.16], ['sine', 1170, 780, 0.2, 0.07, 0.05]], land: [['sine', 190, 120, 0.08, 0.16]],
    coin: [['sine', 880, 1320, 0.09, 0.1]], mult: [['triangle', 659, 659, 0.08, 0.16], ['triangle', 988, 988, 0.2, 0.16, 0.08]], bell: [['sine', 1318, 1310, 0.7, 0.16], ['sine', 1976, 1970, 0.5, 0.06]], asleep: [['sine', 240, 420, 0.25, 0.14], ['sine', 420, 240, 0.25, 0.1, 0.2]],
    hurt: [['sawtooth', 300, 90, 0.25, 0.14], ['square', 150, 70, 0.2, 0.07]], fell: [['sine', 700, 160, 0.5, 0.16]], hoot: [['sine', 420, 380, 0.14, 0.16, 0.25], ['sine', 440, 360, 0.3, 0.16, 0.45]], heart: [['triangle', 659, 1318, 0.25, 0.18]], over: [['triangle', 440, 220, 0.4, 0.2], ['triangle', 330, 110, 0.7, 0.2, 0.3]]
  });
  var kit = EndlessKit.create({
    hud: '<span id="mult" aria-label="Points times">×1</span><span id="hearts"></span>', dailyLabel: 'Quest of the day',
    badges: [
      { id: 'm250', icon: '🏰', name: 'Run 250 metres', test: function () { return g.x >= 250; } },
      { id: 'x5', icon: '✨', name: 'Reach ×5', test: function () { return g.most >= 5; } },
      { id: 'shh', icon: '🐉', name: 'Pass 5 sleeping dragons', test: function () { return g.asleep >= 5; } },
      { id: 'm750', icon: '🛡️', name: 'Run 750 metres', test: function () { return g.x >= 750; } },
      { id: 'clean', icon: '🌗', name: '500 metres without a scratch', test: function () { return g.longest >= 500; } },
      { id: 'k50', icon: '👑', name: 'Score 50,000', test: function (r) { return r.score >= 50000; } }
    ],
    start: function (round) { g = R.newGame(round.seed); mode = 'play'; clear(); demo = kit.once('jump') ? 0 : 9; },
    home: function () { mode = 'title'; g = R.newGame(3); clear(); }
  });
  function clear() { fx.clear(); trail = []; wipe = 1; shake = squash = spin = acc = 0; auto = null; froze = false; camY = 0; }
  st.onfit = function () { K.dropPics(); u = 0; hearts(true); warm(); };
  function warm() { var l = [], s = 100; [0, 1].forEach(function (n) { [0, 1, 2, 3, 'up', 'down', 'ouch'].forEach(function (p) { l.push(function () { D.knight(s, p, n); }); }); l.push(function () { D.dragon(90, n, true); D.dragon(90, n, false); D.sky(n, st.w, st.h); }, function () { D.far(n, 0, 300); D.far(n, 1, 260); }); }); l.push(function () { D.owl(80, 0); D.owl(80, 1); D.bell(80); }); for (var k = 0; k < 2; k++) for (var w = 5; w < 13; w += 0.5) (function (a, b) { l.push(function () { D.island(a, b, true); D.island(a, b, false); }); })(k, w); EndlessKit.warm(l); }
  function hearts(force) { var b = $('hearts'); if (!b || (b.n === g.hearts && !force)) return; b.n = g.hearts; b.textContent = ''; b.setAttribute('aria-label', g.hearts + ' hearts left'); for (var i = 0; i < R.HEARTS; i++) { var c = document.createElement('canvas'), p = D.heart(26, i < g.hearts ? 1 : 0); c.width = p.width; c.height = p.height; c.getContext('2d').drawImage(p, 0, 0); b.appendChild(c); } }

  // ---------- one button: the whole screen ----------
  function tap() { if (mode !== 'play') return; if (froze) froze = false; R.jump(g); }
  $('stage').addEventListener('pointerdown', function (e) { if (e.button > 0) return; tap(); });
  window.addEventListener('keydown', function (e) { if (mode !== 'play' || e.repeat) return; if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w') { e.preventDefault(); if (document.activeElement) document.activeElement.blur(); tap(); } });

  // ---------- the first jumps are shown: time stands still until the player taps ----------
  function lesson() {
    if (mode !== 'play' || demo > 4 || g.ride) return;
    if (g.on) { if (!auto || auto.on !== g.on) { auto = { on: g.on, p: Plan.plan(g) }; } if (auto.p && g.x >= auto.p.x) { froze = true; auto.second = auto.p.after ? g.t + auto.p.after : 0; } }
    else if (auto && auto.second && g.t >= auto.second && g.jumps === 1) { froze = true; auto.second = 0; }
  }
  // The title picture plays by itself.
  function self() { if (!g.on || g.ride) { if (auto && auto.second && g.t >= auto.second && g.jumps === 1) { R.jump(g); auto.second = 0; } return; } if (!auto || auto.on !== g.on || auto.time !== g.time) auto = { on: g.on, time: g.time, p: Plan.plan(g) }; if (auto.p && g.x >= auto.p.x) { auto.second = auto.p.after ? g.t + auto.p.after : 0; R.jump(g); } }

  var note = 0, noteT = 0;
  // How far ahead the road is seen is the same on every screen: what a phone shows. A wide screen has the knight further in,
  // and islands and dragons fade in where a phone would have its edge.
  function wide() { return Math.min(8.4 + (R.speed(g.x) - 5.3) * 0.95, 14.5); }
  function left() { return Math.max(0.2, Math.min(0.5, 1 - 0.8 * wide() * u / st.w)); }
  function clear(x) { return FairPlay.fade(x - g.x, 0.8 * wide() + 0.4, 1.6); }
  function X(x) { return st.w * left() + (x - g.x) * u; } function Y(y) { return st.h * 0.6 - (y - camY) * u; }
  function events() {
    g.events.splice(0).forEach(function (e) {
      var quiet = mode === 'title', s = quiet ? function () { /* the title is silent */ } : K.sfx, x = X(e.x || 0), y = Y(e.y || 0);
      if (e.type === 'flip') { wipe = 0; s(e.time ? 'night' : 'day'); if (e.why === 2) spin = 1; if (e.why === 1 || e.why === 2) { fx.burst(x, y, 9, e.time ? ['#c9b8ff', '#fff6b8', '#8ff5ea'] : ['#ffe27a', '#fff', '#ff9a5a'], 170, 4, 60); if (!quiet) K.buzz(8); if (demo < 9 && !quiet) { demo++; if (demo > 4) { demo = 9; kit.once('jump', true); } } } }
      if (e.type === 'land') { squash = 1; s('land'); fx.burst(x, y, 6, ['#fff', e.kind === 1 ? '#8ff5ea' : '#ffe9a8'], 100, 3, 160); }
      if (e.type === 'coin') { noteT = time - noteT < 0.7 ? (note++, time) : (note = 0, time); s('coin', 0.8 * Math.pow(1.0595, [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24][Math.min(10, note)])); fx.burst(x, y, 5, e.kind ? ['#fffbe0', '#c9b8ff'] : ['#ffe27a', '#ff9a1f'], 130, 3.5, 0); }
      if (e.type === 'mult' && !quiet) { s('mult', 1 + e.n * 0.04); kit.toast('×' + e.n); }
      if (e.type === 'bell') { s('bell'); fx.ring(x, y - u, u * 1.2, '#ffe27a'); }
      if (e.type === 'asleep') { s('asleep'); if (!quiet) fx.word('Shhh +' + e.points, x, y - u * 1.6, true); }
      if (e.type === 'heart') { s('heart'); fx.burst(x, y, 12, ['#ff8fa0', '#fff'], 200, 4, 0); }
      if (e.type === 'hurt') { s(e.fell ? 'fell' : 'hurt'); if (e.fell && g.hearts > 0) s('hoot'); shake = 0.7; if (!quiet) K.buzz(70); fx.burst(x, Math.min(y, st.h - 60), 14, ['#ff8fa0', '#fff', '#ffe27a'], 260, 5, 200); if (!e.fell && !quiet && kit.once('dragon')) { kit.once('dragon', true); kit.toast('Pass it while it sleeps'); } }
      if (e.type === 'over') { if (quiet) { g = R.newGame(3); clear(); } else over(); }
    });
  }
  function over() {
    mode = 'over'; hearts(); K.sfx('over'); var c = document.createElement('canvas'), q = c.getContext('2d'), n; c.width = 520; c.height = 260; c.style.width = '260px'; q.scale(2, 2);
    for (n = 0; n < 2; n++) { q.save(); q.beginPath(); if (n) { q.moveTo(150, 0); q.lineTo(260, 0); q.lineTo(260, 130); q.lineTo(110, 130); q.closePath(); q.clip(); } q.drawImage(D.sky(n, st.w, st.h), 0, D.sky(n, st.w, st.h).height * 0.12, D.sky(n, st.w, st.h).width, D.sky(n, st.w, st.h).width * 0.5, 0, 0, 260, 130); q.drawImage(D.far(n, 1, 260), 0, 0, 900, 390, 0, 62, 260, 113); q.drawImage(D.island(n, 6, true), n ? 118 : -30, 88, 175, 100); q.restore(); }
    q.strokeStyle = '#fff'; q.lineWidth = 4; q.beginPath(); q.moveTo(150, 0); q.lineTo(110, 130); q.stroke(); A.put(q, D.knight(100, 'ouch', 0), 70, 78, 0.7); A.put(q, D.dragon(90, 1, false), 196, 88, 0.6);
    kit.finish({ score: g.score, title: 'Good knight!', quip: Math.round(g.x).toLocaleString('en') + ' m · ' + g.flips + ' flips' + (g.asleep ? ' · ' + g.asleep + ' sleeping dragon' + (g.asleep > 1 ? 's' : '') : ''), pic: c, wait: 1100 });
  }

  // ---------- every frame ----------
  function frame(dt) {
    time += dt; shake = Math.max(0, shake - dt * 2.4); squash = Math.max(0, squash - dt * 5); spin = Math.max(0, spin - dt * 2.6); wipe = Math.min(1, wipe + dt * 2.7);
    var want = Math.min(st.w / wide(), st.h / 13, 62), was = u; u = u ? u + (want - u) * Math.min(1, dt * 2) : want;
    var x0 = g.x, y0 = camY;
    if (mode !== 'over' && !froze) { acc += dt; while (acc >= R.STEP && !froze) { if (mode === 'title') self(); else lesson(); if (!froze) R.step(g, R.STEP); acc -= R.STEP; if (g.over) break; } }
    var ty = g.ride ? g.ride.ty : Math.max(g.y - 2.6, Math.min(g.y + 2.4, g.on ? g.on.y : camY)), next = g.land.filter(function (p) { return p.x + p.w > g.x + 1; })[0]; if (next && !g.on && !g.ride) ty = Math.max(ty, next.y - 1.5);
    camY += (ty - camY) * Math.min(1, dt * 4.5); fx.shift(-(g.x - x0) * u, (camY - y0) * u); if (was !== u) trail.length = 0;
    events(); if (mode === 'play') { kit.score(g.score); K.text($('mult'), '×' + g.mult); hearts(); }
    if (!g.on && !froze && mode !== 'over') { trail.push({ x: g.x, y: g.y, n: g.time }); } if (trail.length > 13 || (g.on && trail.length)) trail.shift();
    draw(dt);
  }
  function draw(dt) {
    var c = st.ctx, w = st.w, h = st.h, r, x, y; c.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
    if (shake > 0 && !K.calm) c.setTransform(st.dpr, 0, 0, st.dpr, Math.sin(time * 71) * shake * 6 * st.dpr, Math.cos(time * 63) * shake * 5 * st.dpr);
    if (wipe < 1) {      // the new time grows out of the knight
      x = X(g.x); y = Y(g.y + 0.6); r = 20 + K.ease(wipe, 0, 1) * Math.hypot(w, h) * 1.02; world(c, 1 - g.time, true); c.save(); c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.clip(); world(c, g.time, true); c.restore(); c.strokeStyle = g.time ? 'rgba(201,184,255,.9)' : 'rgba(255,240,170,.95)'; c.lineWidth = 10 * (1 - wipe) + 2; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.stroke();
    } else world(c, g.time);
    hero(c); fx.draw(c, dt); if (froze) helper(c);
    if (mode === 'title') { var k = c.createLinearGradient(0, h - 250, 0, h); k.addColorStop(0, 'rgba(30,18,80,0)'); k.addColorStop(1, 'rgba(30,18,80,.55)'); c.fillStyle = k; c.fillRect(0, h - 250, w, 250); }
  }
  function world(c, n) {
    var w = st.w, h = st.h, i, p, x, y, k, pic, s, l; c.drawImage(D.sky(n, w, h), 0, 0, w, h);
    for (i = 0; i < 5; i++) { x = ((A.rnd(i + 3) * w * 1.6 - g.x * (3 + i) - time * (4 + i * 2)) % (w + 280) + w + 280) % (w + 280) - 140; A.put(c, D.cloud(n, i % 2, 62 + i * 14), x, h * (i % 2 ? 0.1 + A.rnd(i + 8) * 0.04 : 0.38 + A.rnd(i + 8) * 0.1), 1); }
    for (l = 0; l < 2; l++) { s = l ? 260 : 300; pic = D.far(n, l, s); k = Math.max(1, h / 850); y = h * (l ? 0.62 : 0.47) + camY * (l ? 7 : 4); x = -((g.x * (l ? 13 : 6)) % (D.FAR * k)); for (; x < w; x += D.FAR * k) c.drawImage(pic, x, y, D.FAR * k + 1, s * k); if (y + s * k < h) { c.fillStyle = n ? (l ? '#42338c' : '#5a45a8') : (l ? '#c8ebb9' : '#ffe0c2'); c.fillRect(0, y + s * k - 1, w, h - y - s * k + 1); } }
    for (i = 0; i < g.land.length; i++) {
      p = g.land[i]; x = X(p.x); if (x > w + 60 || X(p.x + p.w) < -80) continue; c.globalAlpha = clear(p.x); if (!c.globalAlpha) continue; k = p.kind === R.WALL || p.kind === n; var len = Math.max(2, Math.round(p.w * 2) / 2);
      y = Y(p.y) + (k && g.on === p ? squash * 4 : 0) + (k ? 0 : Math.sin(time * 2 + p.no) * 2); c.drawImage(D.island(p.kind, len, k), x - 0.8 * u * p.w / len, y - D.OVER * u, (len + 1.6) * u * p.w / len, (D.DEEP + D.OVER) * u);
    }
    c.globalAlpha = 1;
    for (i = 0; i < g.things.length; i++) {
      p = g.things[i]; x = X(p.x); if (x < -60 || x > w + 60 || clear(p.x) < 0.5) continue; y = Y(p.y); s = u / 40;
      if (p.type === 'coin') { if (!p.got) { k = p.kind === n; A.put(c, D.coin(30, p.kind, !k), x, y + Math.sin(time * 4 + p.x) * 3, s * (k ? 0.85 + 0.15 * Math.sin(time * 5 + p.x) : 0.75)); } }
      else if (p.type === 'heart') { if (!p.got) { A.put(c, D.glow(110, '255,140,160', 0.6), x, y - 6, s * 2); A.put(c, D.heart(60, 1), x, y - 6 + Math.sin(time * 4) * 4, s); } }
      else if (p.type === 'bell') A.put(c, D.bell(80), x - 0.35 * u, y - 0.98 * u, s, p.got ? Math.sin(time * 16) * 0.08 : 0);
      else { k = p.kind === n; if (k) A.put(c, D.glow(130, p.kind ? '170,130,255' : '255,120,60', 0.55), x, y - 0.8 * u, s * 2); A.put(c, D.dragon(90, p.kind, k), x, y - (k ? 0.98 : 0.86) * u + (k ? -Math.abs(Math.sin(time * 7)) * 5 : 0), s, 0); if (!k) for (var q = 0; q < 2; q++) { var t = (time * 0.6 + q * 0.5) % 1; c.globalAlpha = 1 - t; A.put(c, A.word('z', 20 + q * 5, '#fff', '#4d31a8'), x - 8 + t * 22, y - u * 1.4 - t * 34, s); c.globalAlpha = 1; } }
    }
  }
  function hero(c) {
    var s = u / 40, x = X(g.x), y = Y(g.y), pose = g.ride || mode === 'over' ? 'ouch' : g.on ? Math.floor(g.x * 2.1) % 4 : g.vy > 0 ? 'up' : 'down', i, o;
    for (i = 0; i < trail.length; i++) { o = trail[i]; c.globalAlpha = i / trail.length * 0.5; K.disc(c, X(o.x) - 4, Y(o.y + 0.55), (3 + i) * s, o.n ? '#c9b8ff' : '#fff1a8'); } c.globalAlpha = 1;
    if (g.safe > 0 && !g.ride && mode === 'play' && Math.floor(time * 12) % 2) c.globalAlpha = 0.45;
    if (g.ride) { A.put(c, D.owl(80, Math.floor(time * 9) % 2), x, y - u * 2.7, s); }
    c.save(); c.translate(x, y - 0.95 * u); if (spin > 0) c.rotate((1 - spin) * 6.2832 * (K.calm ? 0 : 1)); else if (!g.on) c.rotate(Math.max(-0.25, Math.min(0.3, -g.vy * 0.018))); c.scale(1 + squash * 0.12, 1 - squash * 0.12); A.put(c, D.knight(100, pose, g.time), 0, squash * 5, s * 0.94); c.restore(); c.globalAlpha = 1;
  }
  function helper(c) {
    var t = time % 1.1, x = Math.min(st.w * 0.62, 330), y = st.h * 0.78, two = !g.on; c.fillStyle = 'rgba(20,12,60,.28)'; c.fillRect(-20, -20, st.w + 40, st.h + 40); hero(c); K.hand(c, x, y, 110, t < 0.6 ? K.ease(t, 0.15, 0.4) : 1 - K.ease(t, 0.6, 0.85));
    A.put(c, A.word(two ? 'Tap again!' : 'Tap!', 40, '#ffe27a', '#2a1f70'), st.w / 2, st.h * 0.3, 1 + Math.sin(time * 6) * 0.04);
    c.globalAlpha = 0.95; A.put(c, D.coin(54, g.time, false), st.w / 2 - 56, st.h * 0.385, 1); A.put(c, A.word('→', 34, '#fff', '#2a1f70'), st.w / 2, st.h * 0.385, 1); A.put(c, D.coin(54, 1 - g.time, false), st.w / 2 + 56, st.h * 0.385, 1); c.globalAlpha = 1;
  }
  st.fit(); kit.home(); K.loop(frame, st).start();
  window.__game = { game: function () { return g; }, kit: kit, stage: st, mode: function () { return mode; }, tap: tap, frozen: function () { return froze; } };
})();
