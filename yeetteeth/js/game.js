/* Yeet the Teeth: screens, drawing and input. Rules and physics are in rules.js (no DOM). */
(function () {
  'use strict';
  var R = window.Rules;
  var GAME = 'yeetteeth', SAVE_KEY = GAME + '.v1';
  var W = R.W, H = R.H, N = R.LEVELS.length;

  function load() {
    try { var s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && s.unlocked) return s; } catch (e) { /* fresh */ }
    return R.freshSave();
  }
  function store() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* private mode */ } }
  var save = load();

  var $ = function (id) { return document.getElementById(id); };
  var screen = 'title';
  function show(name) {
    screen = name;
    ['title', 'play', 'end'].forEach(function (n) { $(n).classList.toggle('show', n === name); });
  }

  var cv = $('stage'), ctx = cv.getContext('2d'), scale = 1;
  function fit() {
    var dpr = Math.min(3, window.devicePixelRatio || 1);
    scale = Math.min(window.innerWidth / W, window.innerHeight / H);
    cv.style.width = W * scale + 'px'; cv.style.height = H * scale + 'px';
    cv.width = Math.round(W * scale * dpr); cv.height = Math.round(H * scale * dpr);
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
  }
  window.addEventListener('resize', fit);

  // ---------- a level ----------
  var lv = null, n = 1, phase = 'angle', clock = 0, tau = 0, angle = 45, power = 0, shot = null, ghost = null,
    throws = 0, last = 0, acc = 0, missAt = 0, shout = null;
  var MISS = ['Clonk.', 'So close!', 'Nope.', 'Whoops!', 'Not even close.', 'Ouch.'];

  function startLevel(k) {
    n = k; lv = R.LEVELS[k - 1];
    phase = 'angle'; clock = 0; tau = 0; shot = null; ghost = null; throws = 0; shout = null; parts = [];
    $('ask').textContent = lv.t + ' → ' + lv.into;
    $('lvl').textContent = k + '/' + N;
    $('result').classList.remove('show');
    show('play'); fit();
    last = performance.now();
    requestAnimationFrame(frame);
  }

  function frame(now) {
    if (screen !== 'play' || phase === 'done') return;
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    clock += dt;
    stepParts(dt);
    if (phase === 'angle') { tau += dt; angle = R.aimAngle(tau); }
    else if (phase === 'power') { tau += dt; power = R.aimPower(tau); }
    else if (phase === 'fly') {
      acc += dt;
      while (acc >= R.DT && !shot.result) {
        R.step(lv, shot); acc -= R.DT;
        if (shot.path.length < 600 && Math.round(shot.t / R.DT) % 4 === 0) shot.path.push([shot.x, shot.y]);
      }
      if (shot.result === 'hit') return win();
      if (shot.result === 'miss') { phase = 'missed'; missAt = clock; burst(shot.x, shot.y + 8, 10, ['rgba(120,100,80,.6)', 'rgba(160,140,120,.5)']); shout = { text: MISS[throws % MISS.length], x: shot.x, y: shot.y, at: clock }; }
    } else if (phase === 'missed' && clock - missAt > 0.7) {
      ghost = shot.path; shot = null; phase = 'angle'; tau = 0;
    }
    draw();
    requestAnimationFrame(frame);
  }

  function tap() {
    if (phase === 'angle') { phase = 'power'; tau = 0; if (navigator.vibrate) navigator.vibrate(8); }
    else if (phase === 'power') {
      throws++;
      shot = R.makeShot(lv, angle, power, clock);
      phase = 'fly'; acc = 0;
      shout = { text: 'YEET!', x: R.LAUNCH.x + 40, y: R.LAUNCH.y - 70, at: clock }; throwAt = clock;
      if (navigator.vibrate) navigator.vibrate(15);
    }
  }

  function win() {
    phase = 'done';
    R.finishLevel(save, n, throws);
    store();
    if (window.Leaderboard) Leaderboard.poll();
    if (window.Mailbox) Mailbox.finished();
    if (navigator.vibrate) navigator.vibrate([20, 40, 30]);
    shout = { text: 'PLOP! 🎉', x: shot.x, y: lv.tgt.y - 40, at: clock }; doneAt = clock;
    burst(shot.x, lv.tgt.y, 40, ['#ffcf4a', '#e8453c', '#4cc26b', '#3e8ed0', '#b45ad6'], 260);
    celebrate();
    var st = R.stars(throws);
    $('resTitle').textContent = new Array(st + 1).join('⭐') + new Array(4 - st).join('☆');
    $('resQuip').textContent = (throws === 1 ? 'First try! ' : throws + ' throws. ') + lv.t + ' is home in ' + lv.into + '.';
    $('nextBtn').style.display = n < N ? '' : 'none';
    $('retryBtn').textContent = '↻ Replay';
    $('result').classList.add('show');
    if (n === N) setTimeout(function () { $('endStars').textContent = R.starTotal(save) + ' / ' + N * 3; show('end'); }, 1200);
  }

  // ---------- drawing ----------
  // Rooms and homes are only looks: which room a level is in, and the colour and style of the home.
  var ROOMS = {
    living: { wall: ['#f3dfc1', '#e6c79d'], stripe: 'rgba(170,110,60,.07)', floor: '#9a6a43', plank: '#86593a', skirting: '#f8efe0' },
    kitchen: { wall: ['#e9f1e4', '#cfe0c6'], tile: 'rgba(255,255,255,.5)', floor: '#c9b28f', plank: '#b39c79', skirting: '#ffffff' },
    bath: { wall: ['#dff1f7', '#bfe0ec'], tile: 'rgba(255,255,255,.55)', floor: '#e8e2da', plank: '#d2cabe', skirting: '#ffffff' },
    garden: { sky: ['#9fd7ff', '#e5f6ff'], floor: '#6fae4a', plank: '#5e9a3d' }
  };
  var LOOK = [ // per level: room, home colour, style (glass, solid, woven, metal)
    ['bath', '#cdefff', 'glass'], ['living', '#c98f52', 'solid'], ['living', '#c9a063', 'woven'], ['bath', '#e7c58f', 'woven'],
    ['kitchen', '#8a99a6', 'metal'], ['kitchen', '#3b3b3b', 'metal'], ['garden', '#5b7fa6', 'metal'], ['bath', '#ffffff', 'solid'],
    ['bath', '#ffffff', 'solid'], ['kitchen', '#e8645a', 'solid'], ['living', '#d9534f', 'solid'], ['living', '#6d8fc9', 'solid'],
    ['kitchen', '#cdefff', 'glass'], ['bath', '#f2c94c', 'solid'], ['garden', '#3e8ed0', 'glass'], ['kitchen', '#9aa5ad', 'metal'],
    ['living', '#ffffff', 'solid'], ['living', '#c9a063', 'woven'], ['garden', '#b5563c', 'solid'], ['living', '#b0283a', 'solid']
  ];
  var parts = [], throwAt = -9, doneAt = -9;
  // After a hit the game loop stops; keep the confetti and wobble going a moment.
  function celebrate() {
    var t0 = performance.now(), prev = t0;
    (function loop(now) {
      if (screen !== 'play' || phase !== 'done') return;
      var dt = Math.min(0.05, (now - prev) / 1000); prev = now;
      clock += dt; stepParts(dt); draw();
      if (now - t0 < 1600) requestAnimationFrame(loop);
    })(t0);
  }

  function draw() {
    var look = LOOK[n - 1] || LOOK[0], room = ROOMS[look[0]];
    drawRoom(room);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (lv.wind) drawWind();
    (lv.pads || []).forEach(drawPad);
    (lv.walls || []).forEach(function (b) { drawBlock(b, look[0]); });
    drawTarget(look);
    if (ghost) {
      ctx.fillStyle = 'rgba(60,40,20,.28)';
      ghost.forEach(function (p, i) { if (i % 2 === 0) { ctx.beginPath(); ctx.arc(p[0], p[1], 2.2, 0, 7); ctx.fill(); } });
    }
    drawThrower();
    if (phase === 'angle' || phase === 'power') drawAim();
    drawThing();
    parts.forEach(function (p) {
      ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
      ctx.fillStyle = p.c;
      if (p.sq) ctx.fillRect(p.x - 3, p.y - 2, 6, 4); else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
    });
    ctx.globalAlpha = 1;
    if (shout && clock - shout.at < 0.9) {
      var k = (clock - shout.at) / 0.9, sc = 1 + Math.max(0, 0.3 - k) * 2;
      ctx.save(); ctx.translate(Math.max(70, Math.min(W - 70, shout.x)), shout.y - k * 30); ctx.scale(sc, sc); ctx.rotate(-0.08);
      ctx.font = '900 28px system-ui'; ctx.lineWidth = 6; ctx.strokeStyle = '#2b2622'; ctx.fillStyle = '#ffcf4a';
      ctx.strokeText(shout.text, 0, 0); ctx.fillText(shout.text, 0, 0); ctx.restore();
    }
    var tip = phase === 'angle' ? '👆 Tap to set the angle' : phase === 'power' ? '👆 Tap to YEET!' : '';
    if (tip) {
      ctx.font = 'bold 15px system-ui'; var w = ctx.measureText(tip).width + 24;
      ctx.fillStyle = 'rgba(255,255,255,.85)'; pill(W / 2 - w / 2, 64, w, 28, 14); ctx.fill();
      ctx.fillStyle = '#4a3020'; ctx.fillText(tip, W / 2, 79);
    }
    if (throws) { ctx.font = 'bold 13px system-ui'; ctx.fillStyle = 'rgba(60,35,15,.6)'; ctx.fillText('Throws: ' + throws, W / 2, 104); }
  }

  function drawRoom(room) {
    var F = R.FLOOR;
    if (room.sky) {
      var g = ctx.createLinearGradient(0, 0, 0, F); g.addColorStop(0, room.sky[0]); g.addColorStop(1, room.sky[1]);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, F);
      ctx.fillStyle = 'rgba(255,255,255,.9)';
      [[70, 150, 1], [250, 110, 1.3], [320, 210, .8]].forEach(function (c) {
        var x = (c[0] + clock * 6 * c[2]) % (W + 80) - 40;
        ctx.beginPath(); ctx.arc(x, c[1], 16 * c[2], 0, 7); ctx.arc(x + 18 * c[2], c[1] - 8 * c[2], 20 * c[2], 0, 7); ctx.arc(x + 38 * c[2], c[1], 15 * c[2], 0, 7); ctx.fill();
      });
      ctx.fillStyle = '#8bc46a'; ctx.beginPath(); ctx.ellipse(90, F + 10, 160, 60, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#7ab85a'; ctx.beginPath(); ctx.ellipse(300, F + 14, 140, 48, 0, Math.PI, 0); ctx.fill();
      // fence
      ctx.fillStyle = '#f4ead8';
      for (var fx = 6; fx < W; fx += 22) { ctx.fillRect(fx, F - 54, 12, 54); ctx.beginPath(); ctx.moveTo(fx, F - 54); ctx.lineTo(fx + 6, F - 62); ctx.lineTo(fx + 12, F - 54); ctx.fill(); }
      ctx.fillRect(0, F - 44, W, 6); ctx.fillRect(0, F - 20, W, 6);
    } else {
      var gw = ctx.createLinearGradient(0, 0, 0, F); gw.addColorStop(0, room.wall[0]); gw.addColorStop(1, room.wall[1]);
      ctx.fillStyle = gw; ctx.fillRect(0, 0, W, F);
      if (room.stripe) { ctx.fillStyle = room.stripe; for (var x = 0; x < W; x += 36) ctx.fillRect(x, 0, 16, F); }
      if (room.tile) {
        ctx.strokeStyle = room.tile; ctx.lineWidth = 2;
        for (var ty = F - 220; ty < F; ty += 30) { ctx.beginPath(); ctx.moveTo(0, ty); ctx.lineTo(W, ty); ctx.stroke(); }
        for (var tx = 0; tx < W; tx += 30) { ctx.beginPath(); ctx.moveTo(tx, F - 220); ctx.lineTo(tx, F); ctx.stroke(); }
      }
      // a window and a picture, for a lived-in room
      ctx.fillStyle = '#fff'; pill(118, 128, 96, 110, 8); ctx.fill();
      var gs = ctx.createLinearGradient(0, 134, 0, 232); gs.addColorStop(0, '#9fd7ff'); gs.addColorStop(1, '#dff3ff');
      ctx.fillStyle = gs; ctx.fillRect(124, 134, 84, 98);
      ctx.fillStyle = '#fff'; ctx.fillRect(164, 134, 4, 98); ctx.fillRect(124, 180, 84, 4);
      ctx.fillStyle = 'rgba(214,92,92,.85)'; ctx.beginPath(); ctx.moveTo(112, 122); ctx.quadraticCurveTo(130, 190, 116, 248); ctx.lineTo(108, 248); ctx.lineTo(108, 122); ctx.fill();
      ctx.beginPath(); ctx.moveTo(220, 122); ctx.quadraticCurveTo(202, 190, 216, 248); ctx.lineTo(224, 248); ctx.lineTo(224, 122); ctx.fill();
      ctx.fillStyle = '#7a5230'; ctx.fillRect(104, 118, 124, 6);
      ctx.fillStyle = '#b8864b'; pill(268, 150, 56, 44, 4); ctx.fill(); ctx.fillStyle = '#fff6e0'; ctx.fillRect(273, 155, 46, 34);
      ctx.font = '22px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('👵', 296, 173);
      ctx.fillStyle = room.skirting; ctx.fillRect(0, F - 12, W, 12);
    }
    // floor
    ctx.fillStyle = room.floor; ctx.fillRect(0, F, W, H - F);
    ctx.strokeStyle = room.plank; ctx.lineWidth = 2;
    for (var py = F + 12; py < H; py += 14) { ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(W, py); ctx.stroke(); }
    ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(0, F, W, 4);
  }

  function drawBlock(b, room) {
    var shelf = b.h < 20;
    var g = ctx.createLinearGradient(b.x, 0, b.x + b.w, 0);
    g.addColorStop(0, shelf ? '#a8743f' : '#8b5a33'); g.addColorStop(1, shelf ? '#8b5a2e' : '#6e4426');
    ctx.fillStyle = 'rgba(0,0,0,.15)'; pill(b.x + 4, b.y + 4, b.w, b.h, 4); ctx.fill();
    ctx.fillStyle = g; pill(b.x, b.y, b.w, b.h, 4); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(b.x + 2, b.y + 2, b.w - 4, 3);
    if (!shelf && b.h > 60) { // planks of a tall cupboard
      ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 1;
      for (var y = b.y + 30; y < b.y + b.h - 6; y += 30) { ctx.beginPath(); ctx.moveTo(b.x + 2, y); ctx.lineTo(b.x + b.w - 2, y); ctx.stroke(); }
    }
    if (shelf && b.y + b.h < R.FLOOR - 4) { // brackets under a shelf
      ctx.fillStyle = '#5a3a20';
      ctx.beginPath(); ctx.moveTo(b.x + 10, b.y + b.h); ctx.lineTo(b.x + 22, b.y + b.h); ctx.lineTo(b.x + 10, b.y + b.h + 14); ctx.fill();
      ctx.beginPath(); ctx.moveTo(b.x + b.w - 10, b.y + b.h); ctx.lineTo(b.x + b.w - 22, b.y + b.h); ctx.lineTo(b.x + b.w - 10, b.y + b.h + 14); ctx.fill();
    }
  }

  function drawPad(p) {
    var squish = shot && shot.boing && shot.t - shot.boing < 0.2 ? 6 * (1 - (shot.t - shot.boing) / 0.2) : 0;
    ctx.fillStyle = '#555';
    ctx.fillRect(p.x + 6, p.y, 5, R.FLOOR - p.y); ctx.fillRect(p.x + p.w - 11, p.y, 5, R.FLOOR - p.y);
    ctx.strokeStyle = '#999'; ctx.lineWidth = 2;
    for (var x = p.x + 4; x < p.x + p.w - 2; x += 8) { ctx.beginPath(); ctx.moveTo(x, p.y - 3); ctx.lineTo(x + 3, p.y + 3 + squish); ctx.stroke(); }
    ctx.fillStyle = '#e8453c'; pill(p.x - 2, p.y - 6, p.w + 4, 6, 3); ctx.fill();
    ctx.fillStyle = '#222'; ctx.beginPath(); ctx.moveTo(p.x + 2, p.y - 1); ctx.quadraticCurveTo(p.x + p.w / 2, p.y + 4 + squish * 2, p.x + p.w - 2, p.y - 1); ctx.lineTo(p.x + 2, p.y - 1); ctx.fill();
  }

  function drawTarget(look) {
    var g = lv.tgt, x = R.targetX(lv, clock), col = look[1], style = look[2];
    var L = x - g.w / 2 - 6, Rr = x + g.w / 2 + 6, top = g.y, bot = g.y + g.h + 6;
    var wob = phase === 'done' ? Math.sin(clock * 30) * 2 * Math.max(0, 1 - (clock - doneAt) * 2) : 0;
    ctx.save(); ctx.translate(wob, 0);
    ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.beginPath(); ctx.ellipse(x, bot + 2, (Rr - L) / 2 + 4, 5, 0, 0, 7); ctx.fill();
    // the inside (dark) and the front
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(L + 6, top, Rr - L - 12, g.h);
    if (style === 'glass') {
      ctx.fillStyle = 'rgba(200,235,255,.45)'; pill(L, top, Rr - L, bot - top, 6); ctx.fill();
      ctx.fillStyle = 'rgba(120,190,255,.45)'; ctx.fillRect(L + 4, top + g.h * 0.45, Rr - L - 8, g.h * 0.55);
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(L + 8, top + 6); ctx.lineTo(L + 8, bot - 8); ctx.stroke();
      ctx.strokeStyle = 'rgba(80,140,180,.8)'; ctx.lineWidth = 2; pill(L, top, Rr - L, bot - top, 6); ctx.stroke();
    } else {
      var gg = ctx.createLinearGradient(L, 0, Rr, 0);
      gg.addColorStop(0, shade(col, 0.15)); gg.addColorStop(0.5, col); gg.addColorStop(1, shade(col, -0.2));
      ctx.fillStyle = gg; pill(L, top + 4, Rr - L, bot - top - 4, style === 'metal' ? 4 : 8); ctx.fill();
      if (style === 'woven') {
        ctx.strokeStyle = 'rgba(90,55,25,.45)'; ctx.lineWidth = 2;
        for (var y = top + 10; y < bot - 2; y += 7) { ctx.beginPath(); ctx.moveTo(L + 2, y); ctx.lineTo(Rr - 2, y); ctx.stroke(); }
        for (var xx = L + 6; xx < Rr - 2; xx += 9) { ctx.beginPath(); ctx.moveTo(xx, top + 6); ctx.lineTo(xx, bot - 2); ctx.stroke(); }
      } else if (style === 'metal') {
        ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2;
        for (var mx = L + 8; mx < Rr - 4; mx += 10) { ctx.beginPath(); ctx.moveTo(mx, top + 8); ctx.lineTo(mx, bot - 4); ctx.stroke(); }
      }
      ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 2; pill(L, top + 4, Rr - L, bot - top - 4, style === 'metal' ? 4 : 8); ctx.stroke();
    }
    // rim
    ctx.fillStyle = style === 'glass' ? 'rgba(255,255,255,.95)' : shade(col, 0.3);
    pill(L - 3, top - 2, Rr - L + 6, 8, 4); ctx.fill();
    // label: what this home is
    var s = Math.max(16, Math.min(30, g.h * 0.6, g.w * 0.6));
    ctx.font = s + 'px system-ui'; ctx.fillStyle = '#000';
    ctx.fillText(lv.icon, x, top + 4 + (bot - top) / 2 + 2);
    if (g.amp) { ctx.font = 'bold 14px system-ui'; ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillText('⟷', x, bot + 14); }
    ctx.restore();
  }

  function drawWind() {
    var dir = lv.wind > 0 ? 1 : -1, strength = Math.min(1, Math.abs(lv.wind) / 300);
    var fx = dir > 0 ? 24 : W - 24, fy = 150;
    // a box fan on a stand
    ctx.fillStyle = '#5d6a75'; ctx.fillRect(fx - 3, fy + 22, 6, 40); ctx.fillRect(fx - 14, fy + 60, 28, 5);
    ctx.fillStyle = '#dfe6ea'; ctx.beginPath(); ctx.arc(fx, fy, 22, 0, 7); ctx.fill();
    ctx.strokeStyle = '#5d6a75'; ctx.lineWidth = 3; ctx.stroke();
    ctx.save(); ctx.translate(fx, fy); ctx.rotate(clock * 18 * dir);
    ctx.fillStyle = '#8fa7b6';
    for (var b = 0; b < 3; b++) { ctx.rotate(Math.PI * 2 / 3); ctx.beginPath(); ctx.ellipse(0, -9, 5, 10, 0, 0, 7); ctx.fill(); }
    ctx.restore();
    ctx.strokeStyle = 'rgba(90,140,190,' + (0.25 + strength * 0.4) + ')'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (var i = 0; i < 9; i++) {
      var y = 100 + i * 50, x = ((clock * 160 * strength * dir + i * 83) % (W + 80) + W + 80) % (W + 80) - 40;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 15 * dir, y - 5, x + 30 * dir, y); ctx.stroke();
    }
  }

  // The thrower: a little cartoon person whose arm follows the aim and whips forward on a throw.
  function drawThrower() {
    var bx = 30, by = R.FLOOR, k = Math.max(0, 1 - (clock - throwAt) / 0.35);
    ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.beginPath(); ctx.ellipse(bx, by + 2, 20, 4, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#3d5a99'; ctx.fillRect(bx - 9, by - 22, 7, 22); ctx.fillRect(bx + 2, by - 22, 7, 22); // legs
    ctx.fillStyle = '#e8645a'; pill(bx - 13, by - 52, 26, 32, 10); ctx.fill(); // shirt
    ctx.fillStyle = '#f2c79a'; ctx.beginPath(); ctx.arc(bx, by - 64, 13, 0, 7); ctx.fill(); // head
    ctx.fillStyle = '#6b4226'; ctx.beginPath(); ctx.arc(bx, by - 68, 13, Math.PI, 0); ctx.fill(); // hair
    ctx.fillStyle = '#2b2622'; ctx.beginPath(); ctx.arc(bx + 4, by - 64, 1.8, 0, 7); ctx.arc(bx + 9, by - 64, 1.8, 0, 7); ctx.fill();
    ctx.strokeStyle = '#2b2622'; ctx.lineWidth = 1.5; ctx.beginPath();
    if (phase === 'power') ctx.arc(bx + 7, by - 58, 3, 0, Math.PI); else ctx.arc(bx + 7, by - 57, 2.5, Math.PI, 0);
    ctx.stroke();
    // arm from the shoulder toward the launch point (or flung forward after a throw)
    var sx = bx + 6, sy = by - 46, a = (phase === 'angle' || phase === 'power' ? angle : 20 - k * 60) * Math.PI / 180;
    var ex = sx + Math.cos(a) * 20, ey = sy - Math.sin(a) * 20;
    ctx.strokeStyle = '#f2c79a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
  }

  function drawThing() {
    var th = shot || { x: R.LAUNCH.x, y: R.LAUNCH.y, spin: 0, vx: 0, vy: 0 };
    if (shot) { // shadow on the floor
      var hgt = Math.max(0, R.FLOOR - th.y);
      ctx.fillStyle = 'rgba(0,0,0,' + Math.max(0.04, 0.2 - hgt / 2500) + ')';
      ctx.beginPath(); ctx.ellipse(th.x, R.FLOOR + 2, Math.max(4, 12 - hgt / 60), 3, 0, 0, 7); ctx.fill();
    }
    var sp = Math.min(1, Math.hypot(th.vx || 0, th.vy || 0) / 900);
    ctx.save(); ctx.translate(th.x, th.y); ctx.rotate(th.spin);
    ctx.scale(1 + sp * 0.15, 1 - sp * 0.1);
    ctx.fillStyle = '#000'; ctx.font = '28px system-ui'; ctx.fillText(lv.t, 0, 1); ctx.restore();
    if (th.y < 0) { ctx.font = '16px system-ui'; ctx.fillText('⬆️' + lv.t, th.x, 14); }
  }

  function drawAim() {
    var a = angle * Math.PI / 180, ox = R.LAUNCH.x, oy = R.LAUNCH.y;
    // the dial the arrow swings in
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 10; ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.arc(ox, oy, 64, -R.MAX_A * Math.PI / 180, -R.MIN_A * Math.PI / 180); ctx.stroke();
    var len = phase === 'power' ? 46 + power * 62 : 64;
    var col = phase === 'power' ? 'hsl(' + (120 - power * 120) + ',80%,45%)' : '#ffffff';
    ctx.save(); ctx.translate(ox, oy); ctx.rotate(-a);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(0, -3, len, 8);
    ctx.fillStyle = col; ctx.strokeStyle = '#2b2622'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(4, -4); ctx.lineTo(len - 12, -4); ctx.lineTo(len - 12, -10); ctx.lineTo(len + 4, 0); ctx.lineTo(len - 12, 10); ctx.lineTo(len - 12, 4); ctx.lineTo(4, 4); ctx.closePath();
    ctx.fill(); ctx.stroke(); ctx.restore();
    if (phase === 'power') { // power thermometer
      var bx = 10, top = 300, hgt = 170;
      ctx.fillStyle = 'rgba(255,255,255,.75)'; pill(bx - 3, top - 3, 22, hgt + 6, 11); ctx.fill();
      var gr = ctx.createLinearGradient(0, top + hgt, 0, top); gr.addColorStop(0, '#4cc26b'); gr.addColorStop(0.6, '#ffcf4a'); gr.addColorStop(1, '#e8453c');
      ctx.fillStyle = gr; pill(bx, top + hgt - hgt * power, 16, Math.max(8, hgt * power), 8); ctx.fill();
      ctx.font = '16px system-ui'; ctx.fillText('💪', bx + 8, top - 16);
    }
  }

  function burst(x, y, n, colors, up) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 180;
      parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (up || 0), r: 2 + Math.random() * 3, age: 0, life: 0.6 + Math.random() * 0.5,
        c: colors[i % colors.length], sq: !!up });
    }
  }
  function stepParts(dt) {
    parts = parts.filter(function (p) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.sq ? 500 : 120) * dt; return p.age < p.life; });
  }
  function shade(hex, f) {
    var c = parseInt(hex.slice(1), 16), r = c >> 16, g = (c >> 8) & 255, b = c & 255;
    function m(v) { return Math.round(Math.max(0, Math.min(255, f > 0 ? v + (255 - v) * f : v * (1 + f)))); }
    return 'rgb(' + m(r) + ',' + m(g) + ',' + m(b) + ')';
  }
  function pill(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  cv.addEventListener('pointerdown', function (e) { e.preventDefault(); tap(); });

  // ---------- title and level grid ----------
  function levelsGrid() {
    var box = $('levels'); box.innerHTML = '';
    for (var k = 1; k <= N; k++) {
      var b = document.createElement('button');
      b.textContent = k <= save.unlocked ? k : '🔒';
      b.disabled = k > save.unlocked;
      if (save.stars[k]) b.setAttribute('data-stars', new Array(save.stars[k] + 1).join('⭐'));
      if (k === save.unlocked && !save.done) b.classList.add('next');
      (function (l) { b.addEventListener('click', function () { startLevel(l); }); })(k);
      box.appendChild(b);
    }
    $('titleStars').textContent = '⭐ ' + R.starTotal(save) + ' / ' + N * 3;
    $('playBtn').textContent = save.unlocked > 1 ? '▶ Level ' + save.unlocked : '▶ Play';
  }
  function home() { phase = 'done'; levelsGrid(); show('title'); }

  $('playBtn').addEventListener('click', function () { startLevel(save.unlocked); });
  $('nextBtn').addEventListener('click', function () { startLevel(Math.min(N, n + 1)); });
  $('retryBtn').addEventListener('click', function () { startLevel(n); });
  $('backBtn').addEventListener('click', home);
  $('homeBtn').addEventListener('click', home);
  levelsGrid();
})();
