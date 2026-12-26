/* Crumbs After Dark: screens, input and drawing. Rules in rules.js, looks in draw.js, the frame in shared/endless.js. */
(function () {
  'use strict';
  var R = window.Rules, K = window.PlayKit, A = window.Art, D = window.Draw, $ = function (id) { return document.getElementById(id); };
  var st = K.stage($('stage')), fx = EndlessKit.fx(), g = R.newGame(4), mode = 'title', u = 36, bx = 0, by = 0, time = 0, acc = 0, shake = 0, night = 0, flick = 0, marks = [], hint = false, painted = 0, face = 1, munch = 0, veil = 0, mask = document.createElement('canvas');
  K.sounds({
    crumb: [['triangle', 620, 760, 0.05, 0.08]], night: [['triangle', 520, 690, 0.06, 0.1], ['sine', 1040, 1040, 0.05, 0.03]], cake: [['triangle', 523, 659, 0.08, 0.17], ['triangle', 784, 1047, 0.16, 0.16, 0.08]], lampoff: [['square', 180, 90, 0.06, 0.09], ['sine', 330, 110, 0.4, 0.12]], lampon: [['square', 220, 300, 0.05, 0.08], ['sine', 330, 495, 0.2, 0.1]],
    spot: [['square', 740, 988, 0.09, 0.07], ['square', 988, 988, 0.14, 0.07, 0.1]], lost: [['triangle', 440, 330, 0.16, 0.09]], sheet: [['sine', 300, 700, 0.35, 0.14], ['sine', 500, 320, 0.4, 0.09, 0.3]], boo: [['sine', 220, 520, 0.18, 0.16], ['triangle', 880, 440, 0.25, 0.12, 0.1]], exit: [['triangle', 659, 659, 0.08, 0.16], ['triangle', 880, 880, 0.08, 0.16, 0.08], ['triangle', 1319, 1319, 0.24, 0.16, 0.16]],
    out: [['triangle', 523, 523, 0.09, 0.18], ['triangle', 659, 659, 0.09, 0.18, 0.09], ['triangle', 784, 784, 0.09, 0.18, 0.18], ['triangle', 1047, 1047, 0.32, 0.2, 0.27]], caught: [['sawtooth', 500, 90, 0.4, 0.12], ['triangle', 1200, 300, 0.4, 0.12]], no: [['triangle', 200, 160, 0.12, 0.12]], life: [['sine', 660, 1320, 0.3, 0.16]], over: [['triangle', 440, 220, 0.4, 0.2], ['triangle', 330, 110, 0.7, 0.2, 0.3]]
  });
  var kit = EndlessKit.create({
    hud: '<span id="cakes" aria-label="Slices of cake left"></span><span id="lives" aria-label="Lives left"></span>', dailyLabel: 'Night of the day',
    badges: [
      { id: 'room2', icon: '🚪', name: 'Get out of the first room', test: function () { return g.room > 1; } },
      { id: 'dark10', icon: '🌙', name: 'Eat 10 slices in the dark', test: function () { return g.inDark >= 10; } },
      { id: 'boo3', icon: '👻', name: 'Scare 3 guards in a round', test: function () { return g.booed >= 3; } },
      { id: 'swept', icon: '🧹', name: 'Not a crumb left in a room', test: function () { return g.swept > 0; } },
      { id: 'room8', icon: '🖼️', name: 'Reach room 8', test: function () { return g.room >= 8; } },
      { id: 'k12', icon: '👑', name: 'Score 12,000', test: function (r) { return r.score >= 12000; } }
    ],
    start: function (round) { film(function () { g = R.newGame(round.seed); mode = 'play'; clear(); hint = kit.once('steer'); }); },
    home: function () { mode = 'title'; clear(); st.fit(); }
  });
  $('play').insertAdjacentHTML('beforeend', '<button id="lamps"><span></span><i></i></button>');
  function clear() { fx.clear(); marks = []; shake = night = flick = acc = veil = 0; painted = 0; g.events = g.events.filter(function (e) { return e.type === 'room'; }); }
  st.onfit = function () {
    u = Math.floor(Math.min((st.w - 4) / (R.W + 0.52), (st.h - 56 - 82) / (R.H + 1.35), 74)); bx = Math.round((st.w - R.W * u) / 2); by = Math.round(56 + u * 0.95 + Math.max(0, (st.h - 56 - 82 - (R.H + 1.35) * u) / 2));
    K.dropPics(); painted = 0; mask.width = Math.ceil(st.w / 2); mask.height = Math.ceil(st.h / 2); if (mode === 'title') st.still(function (c) { D.hall(c, st.w, st.h); });
    if (kit) { counters(true); lampButton(true); }
  };
  function paintRoom() { painted = g.room; st.still(function (c) { D.room(c, st.w, st.h, bx, by, u, g); D.stands(c, g, bx, by, u); }); }
  function live() { return mode === 'play' && !ShowMe.on; }
  Steer($('stage'), function (d) { if (hint) { hint = false; kit.once('steer', true); } R.turn(g, d); }, live);
  function lamps() { if (!live()) return; if (R.lights(g)) kit.once('lamps', true); }
  $('lamps').addEventListener('pointerdown', function (e) { e.preventDefault(); lamps(); });
  $('lamps').addEventListener('click', function (e) { if (e.detail === 0) lamps(); });      // from the keyboard or a screen reader
  window.addEventListener('keydown', function (e) { if (!live() || e.repeat || (e.key !== ' ' && e.key !== 'Enter' && e.key !== 'l')) return; e.preventDefault(); if (document.activeElement) document.activeElement.blur(); lamps(); });

  function X(x) { return bx + (x + 0.5) * u; } function Y(y) { return by + (y + 0.5) * u; }
  function events() {
    var s = K.sfx;
    g.events.splice(0).forEach(function (e) {
      var x = X(e.x || 0), y = Y(e.y || 0);
      if (e.type === 'crumb') { munch = 0.12; s(e.dark ? 'night' : 'crumb', 0.92 + Math.random() * 0.16); fx.burst(x, y, 2, ['#c4793a', '#f4c78e'], 70, 2.5, 200); }
      if (e.type === 'cake') { munch = 0.3; s('cake', e.dark ? 1.25 : 1); fx.burst(x, y, 14, ['#ff9ec4', '#fff', '#ffe27a', '#e2334f'], 200, 4, 260); fx.ring(x, y, u * 0.7, e.dark ? '#ffe27a' : '#fff'); fx.word((e.dark ? '×2  +' : '+') + e.points, x, y - u * 0.6, e.dark); K.buzz(12); }
      if (e.type === 'dark') { s('lampoff'); flick = 0.25; K.buzz(10); } if (e.type === 'light') { s('lampon'); flick = 0.2; if (e.out) kit.toast('💡 Lights on!'); }
      if (e.type === 'nofuse') { s('no'); var b = $('lamps'); if (b.animate) b.animate([{ marginLeft: '0' }, { marginLeft: '-7px' }, { marginLeft: '7px' }, { marginLeft: '0' }], { duration: 180 }); }
      if (e.type === 'spot') { s('spot'); marks.push({ i: e.i, s: '!', t: 0 }); } if (e.type === 'lost') { s('lost'); marks.push({ i: e.i, s: '?', t: 0 }); }
      if (e.type === 'sheet') { s('sheet'); fx.ring(x, y, u, '#fff'); fx.burst(x, y, 16, ['#fff', '#cdd6f7'], 170, 5, -40); kit.toast('👻 Boo!'); }
      if (e.type === 'boo') { s('boo', 0.9 + g.chain * 0.12); fx.word('+' + e.points, x, y - u * 0.6, true); fx.burst(x, y, 12, ['#fff', '#8fb0ff'], 200, 4, 100); K.buzz(20); }
      if (e.type === 'exit') { s('exit'); kit.toast('The way out is open!'); fx.ring(x, y, u, '#ffe27a'); }
      if (e.type === 'swept') { fx.word('Not a crumb left!  +' + e.points, X(4), Y(5), true); s('exit', 1.2); }
      if (e.type === 'out') { s('out'); kit.toast('+' + e.points.toLocaleString('en')); K.buzz(25); }
      if (e.type === 'life') { s('life'); setTimeout(function () { if (mode === 'play') kit.toast('🐭 One more life!'); }, 900); }
      if (e.type === 'room') { veil = 1; marks = []; if (e.n > 1) kit.toast('Room ' + e.n); }
      if (e.type === 'caught') { s('caught'); shake = 0.9; K.buzz(90); fx.burst(x, y, 20, ['#fff', '#ffe27a', '#ff6f91'], 260, 5, 220); }
      if (e.type === 'over' && mode === 'play') over();
    });
  }
  function over() {
    mode = 'over'; K.sfx('over'); counters();
    var c = document.createElement('canvas'), q = c.getContext('2d'); c.width = 520; c.height = 220; c.style.width = '260px'; q.scale(2, 2); q.fillStyle = A.lin(q, 0, 110, '#2b3a72', '#4a5aa8'); q.fillRect(0, 0, 260, 110); q.fillStyle = '#c6e2d8'; q.fillRect(0, 84, 260, 30); D.frame(q, 58, 34, 52, 40, 2); D.frame(q, 204, 34, 52, 40, 0); A.put(q, D.guard(0, 0, 50, 'run'), 66, 66, 1); A.put(q, D.guard(1, 1, 50, ''), 196, 66, 1); A.put(q, D.mouse(0, 50, 'eek'), 130, 72, 1); A.put(q, D.cake(0, 26), 156, 92, 1);
    kit.finish({ score: g.score, title: 'Caught!', quip: 'Room ' + g.room + ' · ' + g.ate + (g.ate === 1 ? ' slice' : ' slices') + ' of cake' + (g.inDark ? ', ' + g.inDark + ' in the dark' : ''), pic: c, wait: 1400 });
  }
  function put(box, p, t) { box.textContent = ''; var c = document.createElement('canvas'); c.width = p.width; c.height = p.height; c.getContext('2d').drawImage(p, 0, 0); box.appendChild(c); if (t !== undefined) box.appendChild(document.createTextNode(t)); }
  function counters(force) {
    var a = $('lives'), b = $('cakes'); if (a.n !== g.lives || force) { a.n = g.lives; put(a, D.icon('mouse', 44), g.lives); a.setAttribute('aria-label', g.lives + ' lives left'); }
    if (b.n !== g.cakes || force) { b.n = g.cakes; put(b, D.cake(0, 44), g.cakes); b.setAttribute('aria-label', g.cakes + ' slices of cake left'); }
  }
  function lampButton(force) {
    var b = $('lamps'); if (!b) return; var k = g.dark ? 'dark' : g.fuse < 0.25 ? 'empty' : ''; b.style.setProperty('--fuse', g.fuse.toFixed(3)); if (b.k === k && !force) return; b.k = k; b.className = k;
    var s = b.querySelector('span'); s.style.cssText = 'display:flex;align-items:center;gap:8px'; put(s, D.icon(g.dark ? 'off' : 'on', 60), g.dark ? 'Lights on' : 'Lights off');
  }

  // ---------- every frame ----------
  function frame(dt) {
    time += dt; shake = Math.max(0, shake - dt * 2.2); flick = Math.max(0, flick - dt); munch = Math.max(0, munch - dt); veil = Math.max(0, veil - dt * 1.8);
    if (mode === 'title') { title(dt); return; }
    if (mode !== 'over') { acc += dt; while (acc >= R.STEP) { R.step(g, R.STEP); acc -= R.STEP; } if (painted !== g.room) paintRoom(); events(); }
    if (mode === 'play') { kit.score(g.score); counters(); } lampButton(); night += ((g.dark ? 1 : 0) - night) * Math.min(1, dt * 9);
    draw(dt);
  }
  function calm() { return K.calm || (window.VBSettings && VBSettings.calm()); }
  function draw(dt) {
    var c = st.ctx, i, o, q, m = R.pos(g.mouse), list = [], mx = X(m.x), my = Y(m.y), x, y;
    st.paint(); if (shake > 0 && !calm()) c.setTransform(st.dpr, 0, 0, st.dpr, Math.sin(time * 71) * shake * 7 * st.dpr, Math.cos(time * 63) * shake * 6 * st.dpr);
    if (g.exit) { D.hole(c, X(g.door.x), g.up ? by : by + R.H * u, u, g.up, true); q = (time * 1.5) % 1; c.globalAlpha = Math.sin(q * 3.14); var dy = g.up ? -1 : 1, ay = (g.up ? by + u * 0.75 : by + (R.H - 0.75) * u) + dy * q * u * 0.4; A.P(c, 'M' + (X(4) - u * 0.24) + ' ' + (ay - dy * u * 0.12) + ' L' + X(4) + ' ' + (ay + dy * u * 0.12) + ' L' + (X(4) + u * 0.24) + ' ' + (ay - dy * u * 0.12), null, '#e2475f', u * 0.12); c.globalAlpha = 1; }
    for (y = 0; y < R.H; y++) for (x = 0; x < R.W; x++) (function (x, y, k) {
      var f = g.food[k]; if (g.wall[k]) list.push({ y: y + 0.3, f: function () { D.thing(c, g, x, y, bx, by, u); } });
      else if (f === 1) A.put(c, D.crumb(k, u), X(x), Y(y) + u * 0.08, 1); else if (f === 2) { var s = 1 + 0.05 * Math.sin(time * 4 + k); c.globalAlpha = 0.5; K.oval(c, X(x), Y(y) + u * 0.16, u * 0.5, u * 0.28, '#fff3b0'); c.globalAlpha = 1; A.put(c, D.cake(k, u), X(x), Y(y) - Math.abs(Math.sin(time * 2.4 + k)) * u * 0.06, s); }
      else if (f === 3) A.put(c, D.sheet(u), X(x), Y(y) - Math.abs(Math.sin(time * 3)) * u * 0.1, 1);
    })(x, y, R.at(x, y));
    g.guards.forEach(function (o, i) {
      var p = R.pos(o), move = o.p > 0 && !(o.wait > 0), mood = o.faint > 0 ? 'out' : g.boo > 0 ? 'boo' : o.state === 'chase' ? 'run' : ''; if (o.dir === 1) o.face = 1; else if (o.dir === 3) o.face = -1;
      list.push({ y: p.y, f: function () { if (o.faint > 0 && o.faint < 1 && Math.floor(time * 10) % 2) return; var gx = X(p.x), gy = Y(p.y) - u * 0.36; c.save(); c.translate(gx, gy - (move ? Math.abs(Math.sin(time * 11 + i)) * u * 0.05 : 0)); if (o.face < 0) c.scale(-1, 1); if (move) c.rotate(Math.sin(time * 11 + i) * 0.05); A.put(c, D.guard(o.k, move ? Math.floor(time * 7 + i) % 2 : 0, u, mood), 0, 0); c.restore(); } });
    });
    if (g.mouse.dir === 1) face = 1; if (g.mouse.dir === 3) face = -1;
    if (!(g.mode === 'out' && g.pause < 0.75)) list.push({ y: m.y + 0.01, f: function () {
      if (g.boo > 0 && g.boo < 1.6 && Math.floor(time * 9) % 2) { /* the sheet is about to slip */ } var go = g.mouse.go && g.mode === 'run', look = g.mode === 'caught' || g.over ? 'eek' : g.boo > 0 && !(g.boo < 1.6 && Math.floor(time * 9) % 2) ? 'ghost' : '';
      c.save(); c.translate(mx, my - u * 0.26 - (go ? Math.abs(Math.sin(time * 15)) * u * 0.07 : 0)); if (face < 0) c.scale(-1, 1); c.rotate(g.mode === 'caught' ? Math.sin(time * 30) * 0.2 : go ? Math.sin(time * 15) * 0.07 : 0); var s = 1 + (munch > 0 ? 0.1 * Math.sin(munch * 40) : 0); c.scale(s, 2 - s); A.put(c, D.mouse(go ? Math.floor(time * 10) % 2 : 0, u, look), 0, 0); c.restore();
    } });
    list.sort(function (a, b) { return a.y - b.y; }).forEach(function (o) { o.f(); });
    if (night > 0.02 || flick > 0) shade(c, mx, my);
    marks = marks.filter(function (o) { o.t += dt; var p = g.guards[o.i]; if (o.t > 0.9 || !p) return false; p = R.pos(p); var s = Math.min(1, o.t * 7) * (1 + 0.3 * Math.max(0, 1 - o.t * 5)); c.globalAlpha = Math.min(1, (0.9 - o.t) * 4); A.put(c, A.word(o.s, u * 0.9, o.s === '!' ? '#ff5a6e' : '#fff', o.s === '!' ? '#fff' : '#3a4688'), X(p.x), Y(p.y) - u * 1.45, s); c.globalAlpha = 1; return true; });
    fx.draw(c, dt); if (mode === 'play') helper(c, mx, my);
    if (veil > 0) { c.fillStyle = 'rgba(13,16,36,' + Math.min(1, veil * 1.2) + ')'; c.fillRect(-20, -20, st.w + 40, st.h + 40); }
    if (g.mode === 'out' && g.pause < 0.5) { c.fillStyle = 'rgba(13,16,36,' + (1 - g.pause * 2) + ')'; c.fillRect(-20, -20, st.w + 40, st.h + 40); }
  }
  // How many tiles a torch shines before something stands in the way.
  function reach(o) { var n = 0, x = o.x, y = o.y; while (n < R.TORCH) { x += R.DX[o.dir]; y += R.DY[o.dir]; if (!R.inside(x, y) || g.wall[R.at(x, y)]) break; n++; } return n; }
  function beam(q, o, k) {      // the shape of the light, k: pixels per pixel
    var p = R.pos(o), n = Math.max(0.55, reach(o) + 0.45 - (o.nx !== o.x || o.ny !== o.y ? o.p * (reach(o) ? 1 : 0) : 0)), a = [0, 1, 2, 3][o.dir] * 1.5708 - 1.5708, x = X(p.x) * k, y = (Y(p.y) - u * 0.1) * k;
    q.save(); q.translate(x, y); q.rotate(a); q.beginPath(); q.moveTo(u * 0.1 * k, -u * 0.1 * k); q.lineTo(n * u * k, -u * 0.46 * k); q.quadraticCurveTo((n + 0.25) * u * k, 0, n * u * k, u * 0.46 * k); q.lineTo(u * 0.1 * k, u * 0.1 * k); q.closePath(); q.fill(); q.restore();
  }
  function shade(c, mx, my) {
    var q = mask.getContext('2d'), k = night, gr; if (flick > 0 && !calm()) k *= Math.floor(flick * 24) % 2 ? 0.55 : 1;
    q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'copy'; q.fillStyle = 'rgba(12,14,46,' + k * 0.95 + ')'; q.fillRect(0, 0, mask.width, mask.height); q.globalCompositeOperation = 'destination-out';
    var r = u * 2.15; gr = q.createRadialGradient(mx / 2, my / 2, r * 0.12, mx / 2, my / 2, r / 2); gr.addColorStop(0, 'rgba(0,0,0,.95)'); gr.addColorStop(0.55, 'rgba(0,0,0,.72)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = gr; q.fillRect(0, 0, mask.width, mask.height);
    if (g.boo <= 0) { q.fillStyle = 'rgba(0,0,0,.8)'; g.guards.forEach(function (o) { if (o.faint <= 0) beam(q, o, 0.5); }); }
    g.guards.forEach(function (o) { var p = R.pos(o), x = X(p.x) / 2, y = (Y(p.y) - u * 0.4) / 2, s = u * 0.62; gr = q.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, 'rgba(0,0,0,.75)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = gr; q.fillRect(x - s, y - s, s * 2, s * 2); });
    if (g.exit) { var ex = X(4) / 2, ey = (g.up ? by - u * 0.3 : by + (R.H + 0.1) * u) / 2; gr = q.createRadialGradient(ex, ey, 0, ex, ey, u * 0.7); gr.addColorStop(0, 'rgba(0,0,0,.9)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = gr; q.fillRect(ex - u, ey - u, u * 2, u * 2); }
    c.drawImage(mask, 0, 0, st.w, st.h);
    if (g.boo <= 0) { c.globalAlpha = k; g.guards.forEach(function (o) { if (o.faint > 0) return; c.fillStyle = o.state === 'chase' ? 'rgba(255,120,90,.3)' : 'rgba(255,226,120,.27)'; beam(c, o, 1); }); c.globalAlpha = 1; }
  }
  // A hand shows the swipe, and later the lamps when a guard has seen the mouse.
  function helper(c, mx, my) {
    var t = time % 1.4 / 1.4;
    if (hint && g.mode === 'run') { K.hand(c, X(3) + K.ease(t, 0.15, 0.7) * u * 2.6, Y(g.up ? 7.6 : 5.5), 88, t > 0.12 && t < 0.75 ? 1 : 0, t > 0.85 ? 0 : 1); return; }
    if (!hint && kit.once('lamps') && !g.dark && g.fuse > 0.6 && g.guards.some(function (o) { return o.state === 'chase'; })) K.hand(c, st.w / 2 + 40, st.h - 44, 80, t > 0.4 && t < 0.75 ? 1 : 0, 0.95);
  }

  // ---------- the title ----------
  function title(dt) {
    var c = st.ctx, m = st.w / 2, h = st.h, k = Math.min(1.15, st.w / 400, h / 700), fl = h * 0.7, s = 100 * k, cy = fl - 108 * k, i; st.paint();
    // the lamp above the cake and two torches that look for the mouse
    c.fillStyle = 'rgba(255,236,170,.17)'; c.beginPath(); c.moveTo(m - 20 * k, 0); c.lineTo(m + 20 * k, 0); c.lineTo(m + 128 * k, fl + 50 * k); c.lineTo(m - 128 * k, fl + 50 * k); c.fill(); K.oval(c, m, fl + 50 * k, 128 * k, 22 * k, 'rgba(255,236,170,.25)');
    var gx = Math.min(st.w * 0.4, 230 * k); [-1, 1].forEach(function (q) { var x = m + q * (gx - 14 * k), y = fl + 12 * k, a = q < 0 ? -0.35 + Math.sin(time * 0.8) * 0.5 : 3.14 + 0.35 + Math.sin(time * 0.7 + 2) * 0.5; c.save(); c.translate(x + q * -26 * k, y); c.rotate(a); c.fillStyle = 'rgba(255,226,120,.22)'; c.beginPath(); c.moveTo(0, -6 * k); c.lineTo(230 * k, -58 * k); c.quadraticCurveTo(262 * k, 0, 230 * k, 58 * k); c.lineTo(0, 6 * k); c.fill(); c.restore(); });
    A.put(c, D.grandCake(s), m, cy + 24 * k, 1);
    [-1, 1].forEach(function (q) { c.save(); c.translate(m + q * gx, fl + 6 * k); if (q > 0) c.scale(-1, 1); c.rotate(Math.sin(time * 2 + q) * 0.03); A.put(c, D.guard(q < 0 ? 0 : 2, Math.floor(time * 2 + q) % 2, 92 * k, ''), 0, 0); c.restore(); });
    var hop = Math.abs(Math.sin(time * 2.6)); A.put(c, D.mouse(Math.floor(time * 5) % 2, 72 * k, ''), m + 47 * k, cy + 30 * k - hop * 7 * k, 1, Math.sin(time * 2.6) * 0.06); A.put(c, D.cake(1, 46 * k), m + 83 * k, cy + 38 * k - hop * 9 * k, 1, 0.1);
    for (i = 0; i < 5; i++) A.put(c, D.crumb(i, 50 * k), m + (-90 + i * 46) * k, fl + (40 + (i % 2) * 14) * k, 1);
    fx.draw(c, dt);
  }

  // ---------- moving pictures before the first round ----------
  function film(then) {
    ShowMe.first({ key: 'crumbsafterdark.intro', secs: 11, skipAt: { right: 12, top: 62 }, then: then, script: function* (h) {
      g = R.newGame(4); mode = 'film'; clear(); var i, x, y; for (i = 0; i < g.wall.length; i++) { x = i % R.W; y = Math.floor(i / R.W); g.wall[i] = x % 2 === 1 && y % 2 === 1; g.food[i] = g.wall[i] ? 0 : 1; }
      [[4, 6], [0, 8], [8, 2], [0, 2]].forEach(function (q) { g.food[R.at(q[0], q[1])] = 2; }); g.food[R.at(4, 10)] = 0; g.cakes = 4; g.crumbs = 60; painted = 0; g.r = R.rng(5);
      var o = g.guards[0]; o.x = o.nx = 8; o.y = o.ny = 8; o.dir = 0; o.wait = 99; g.pause = 0.3; counters();
      function* swipe(d) { var a = { x: X(4), y: Y(8.4) }, dx = R.DX[d] * u * 1.8, dy = R.DY[d] * u * 1.8, t = 0; h.at(a); h.press(true); yield function (dt) { t += dt; var k = ShowMe.soft(t / 0.22); h.at({ x: a.x + dx * k, y: a.y + dy * k }); return t > 0.22; }; R.turn(g, d); h.press(false); }
      function till(f) { var t = 0; return function (dt) { t += dt; return f() || t > 2.5; }; }
      yield 0.7; yield* swipe(0); yield till(function () { return g.mouse.y <= 7; }); yield* swipe(1); h.hide(); yield till(function () { return !g.food[R.at(4, 6)]; }); yield till(function () { return g.mouse.x >= 6; });
      // the guard comes round the corner and sees the mouse
      o.x = 8; o.y = 6; o.nx = 7; o.ny = 6; o.dir = 3; o.p = 0; o.wait = 0; o.state = 'walk'; R.turn(g, 3); marks.push({ i: 0, s: '!', t: 0 }); K.sfx('spot'); o.state = 'chase'; o.goal = [4, 6]; yield 0.35;
      yield h.go($('lamps'), 0.45); yield h.tap(function () { R.lights(g); }); o.state = 'walk'; o.goal = [8, 10]; o.wait = 0.5; yield 0.4; h.hide(); yield till(function () { return g.mouse.x <= 2; }); o.goal = [8, 10]; yield till(function () { return g.mouse.x <= 0; }); yield* swipe(2); h.hide(); yield till(function () { return !g.food[R.at(0, 8)]; }); yield 0.9;
    } });
  }

  st.fit(); kit.home(); D.ready(function () { st.fit(); }); K.loop(frame, st).start();
  window.__game = { game: function () { return g; }, kit: kit, stage: st, mode: function () { return mode; }, bot: function (care, night, all) { R.bot(g, Math.random, care === undefined ? 0.95 : care, night, all); } };
})();
