/* Meet Me Halfway: screens, drawing and touch input. Rules live in rules.js, beam physics in
   ../antbridge/js/rules.js (Tiny Truss Co.). */
(function () {
  'use strict';
  var HW = window.HW, TT = HW.TT, W = HW.W, H = HW.H, MID = HW.MID, GRID = HW.GRID;
  var canvas = document.getElementById('view'), ctx = canvas.getContext('2d');
  function $(id) { return document.getElementById(id); }
  function show(el, on) { (typeof el === 'string' ? $(el) : el).classList.toggle('hidden', !on); }
  var SCREENS = ['title', 'canyons', 'pass', 'result', 'send', 'badges'];
  function screen(id) { SCREENS.forEach(function (s) { show(s, s === id); }); document.body.classList.toggle('playing', !id); }

  var SIDE = {
    L: { name: 'Red builder', dot: '🔴', color: '#e0533a', roof: '#d8462f', side: 'left' },
    R: { name: 'Blue builder', dot: '🔵', color: '#3a8ee0', roof: '#2f6fc0', side: 'right' }
  };
  function other(side) { return side === 'L' ? 'R' : 'L'; }
  var MATS = {
    twig: { name: 'Plank', color: '#9a6a3a', light: '#c89462', width: 7, tip: 'Kids walk on planks' },
    needle: { name: 'Stick', color: '#7f8f3a', light: '#a9b95a', width: 4, tip: 'Light bracing' },
    silk: { name: 'Vine', color: '#3f9a4a', light: '#7fd07a', width: 2.5, tip: 'Only pulls, long' }
  };
  function niceReason(r) {
    return String(r || '').replace(/Twigs?/g, 'Plank').replace(/Pine needles?/g, 'Stick').replace(/Spider silks?/g, 'Vine')
      .replace(/ px long/, ' long').replace(/crumbs/g, 'coins').replace(/the red pins/, 'the pins').replace('Over budget!', 'Out of coins!');
  }

  /* ---------- sound ---------- */
  var actx = null, muted = false;
  try { muted = localStorage.getItem('halfway.mute') === '1'; } catch (e) { /* ignore */ }
  function tone(f, d, type, v, slide) {
    if (muted) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      var o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
      g.gain.setValueAtTime(v || 0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
      o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + d + 0.02);
    } catch (e) { /* no audio */ }
  }
  var SND = {
    place: function () { tone(520, 0.08, 'triangle', 0.1); tone(780, 0.06, 'sine', 0.06); },
    erase: function () { tone(300, 0.1, 'triangle', 0.08, 200); },
    bad: function () { tone(160, 0.15, 'square', 0.05); },
    snap: function () { tone(220, 0.2, 'sawtooth', 0.08, 60); },
    shake: function () { [523, 659, 784, 1047].forEach(function (f, i) { setTimeout(function () { tone(f, 0.18, 'triangle', 0.1); }, i * 90); }); },
    tug: function () { tone(180, 0.35, 'sawtooth', 0.06, 420); setTimeout(function () { tone(660, 0.2, 'triangle', 0.1); }, 380); },
    miss: function () { tone(400, 0.5, 'sine', 0.08, 150); },
    home: function () { tone(880 + Math.random() * 200, 0.07, 'sine', 0.05); },
    fog: function () { tone(200, 0.9, 'sine', 0.05, 500); }
  };
  function syncMute() { document.querySelectorAll('.muteBtn').forEach(function (b) { b.style.opacity = muted ? 0.4 : 1; }); }
  document.querySelectorAll('.muteBtn').forEach(function (b) {
    b.addEventListener('click', function () { muted = !muted; try { localStorage.setItem('halfway.mute', muted ? '1' : '0'); } catch (e) { /* ignore */ } syncMute(); });
  });
  syncMute();

  /* ---------- save ---------- */
  var KEY = 'halfway.v1';
  var save = { stars: {}, best: {}, badges: {}, played: 0 };
  try { var raw = JSON.parse(localStorage.getItem(KEY)); if (raw) { save.stars = raw.stars || {}; save.best = raw.best || {}; save.badges = raw.badges || {}; save.played = raw.played || 0; } } catch (e) { /* fresh */ }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* private mode */ } }
  function unlocked(i) { return i === 0 || (save.stars[HW.CANYONS[i - 1].id] || 0) > 0; }
  function totalStars() { var t = 0; for (var k in save.stars) t += save.stars[k]; return t; }

  /* ---------- state ---------- */
  var S = {
    mode: 'title', play: null, side: 'L', half: null, undo: [], mat: 'twig', erase: false, shout: '',
    drag: null, cam: null, toastT: 0, t: 0,
    sim: null, joined: null, revealT: 0, phase: '', fast: false, homeSeen: 0, endAt: 0, res: null
  };
  var BASE = location.origin + location.pathname;

  /* ---------- camera ---------- */
  var cssW = 0, cssH = 0, dpr = 1;
  function resize() {
    var r = canvas.getBoundingClientRect();
    cssW = r.width; cssH = r.height; dpr = Math.min(2.5, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(cssW * dpr)); canvas.height = Math.max(1, Math.round(cssH * dpr));
    bg = {};
  }
  window.addEventListener('resize', function () { resize(); });
  // what the camera shows: a builder sees their own half, the reveal frames both cliffs.
  // On a tall phone the extra height becomes sky, so the bridge fills the width.
  function camFor(view) {
    var lv = S.play.level, x0, x1;
    if (view === 'L') { x0 = HW.VIEW.L[0]; x1 = HW.VIEW.L[1]; }
    else if (view === 'R') { x0 = HW.VIEW.R[0]; x1 = HW.VIEW.R[1]; }
    else { x0 = Math.max(0, lv.left.x - 120); x1 = Math.min(W, lv.right.x + 120); }
    var w = x1 - x0, minH = H - 110, s = Math.min(cssW / w, cssH / minH);
    var h = Math.min(H + 120, cssH / s), y0 = H - h;
    return { x0: x0, y0: y0, w: w, h: h, s: s, ox: (cssW - w * s) / 2, oy: Math.max(0, cssH - h * s), view: view };
  }
  function toWorld(cx, cy) { var c = S.cam; return { x: c.x0 + (cx - c.ox) / c.s, y: c.y0 + (cy - c.oy) / c.s }; }

  /* ---------- scenery ---------- */
  var bg = {};
  function rnd(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  var PLACES = {
    meadow: { sky: ['#8fd3f4', '#e6f7ff'], hill: '#9ccc6b', top: '#6fb544', ground: '#a0723f', deep: '#7a5530', water: '#4fa3d1' },
    river: { sky: ['#a6dcef', '#f2fbff'], hill: '#8bbf8a', top: '#5fa864', ground: '#9a8670', deep: '#6f604f', water: '#3c8fc4' },
    forest: { sky: ['#b5e3c8', '#effbf0'], hill: '#5d9a5b', top: '#4a8c3f', ground: '#7a5a3a', deep: '#523a24', water: '#3f8a8a' }
  };
  function polyPath(c, poly) { c.beginPath(); poly.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); }
  function house(c, x, y, roof, flip) {
    c.fillStyle = '#fff3dc'; c.fillRect(x - 14, y - 18, 28, 18);
    c.fillStyle = roof; c.beginPath(); c.moveTo(x - 18, y - 17); c.lineTo(x, y - 32); c.lineTo(x + 18, y - 17); c.closePath(); c.fill();
    c.fillStyle = '#7a4a2a'; c.fillRect(x + (flip ? -9 : 3), y - 10, 6, 10);
    c.fillStyle = '#8fd3f4'; c.fillRect(x + (flip ? 3 : -9), y - 14, 6, 6);
  }
  function drawWorld(c, level) {
    var P = PLACES[level.place] || PLACES.meadow, r = rnd(level.id.length * 131 + level.left.y), i;
    var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, P.sky[0]); g.addColorStop(1, P.sky[1]);
    c.fillStyle = g; c.fillRect(-50, 0, W + 100, H);
    // sun and clouds
    c.fillStyle = '#fff1a8'; c.beginPath(); c.arc(820, 130, 34, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,.8)';
    for (i = 0; i < 5; i++) { var cx = r() * W, cy = 110 + r() * 80; c.beginPath(); c.arc(cx, cy, 18, 0, 7); c.arc(cx + 20, cy - 8, 22, 0, 7); c.arc(cx + 42, cy, 16, 0, 7); c.fill(); }
    // far hills
    c.fillStyle = P.hill; c.globalAlpha = 0.6; c.beginPath(); c.moveTo(-50, H);
    for (i = 0; i <= 12; i++) c.lineTo(i * 85 - 50, 300 + Math.sin(i * 1.7 + level.left.x) * 40);
    c.lineTo(W + 50, H); c.fill(); c.globalAlpha = 1;
    // river at the bottom
    c.fillStyle = P.water; c.fillRect(-50, H - 50, W + 100, 50);
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2;
    for (i = 0; i < 9; i++) { c.beginPath(); c.moveTo(i * 120 + 10, H - 30 + (i % 2) * 12); c.lineTo(i * 120 + 50, H - 30 + (i % 2) * 12); c.stroke(); }
    // cliffs and rocks
    TT.solidsOf(level).forEach(function (poly, k) {
      c.fillStyle = P.ground; polyPath(c, poly); c.fill();
      c.fillStyle = P.deep; c.globalAlpha = 0.25;
      for (var j = 0; j < 10; j++) { var px = poly[0][0] + (k === 0 ? r() * 300 : r() * 60), py = 380 + r() * 200; c.fillRect(px, py, 18, 6); }
      c.globalAlpha = 1;
    });
    var L = level.left, R = level.right;
    c.fillStyle = P.top; c.fillRect(-50, L.y - 6, L.x + 50, 8); c.fillRect(R.x, R.y - 6, W - R.x + 50, 8);
    // villages
    house(c, L.x - 120, L.y - 4, SIDE.L.roof, false); house(c, L.x - 70, L.y - 4, '#e07a3a', false);
    house(c, R.x + 120, R.y - 4, SIDE.R.roof, true); house(c, R.x + 70, R.y - 4, '#5a6fd0', true);
    c.font = '18px sans-serif'; c.textAlign = 'center';
    c.fillText('🚩', L.x - 30, L.y - 12); c.fillText('🏁', R.x + 30, R.y - 12);
    // hooks
    level.anchors.forEach(function (a) { if (a.y < 250) { c.fillStyle = '#6b5a4a'; c.fillRect(a.x - 26, a.y - 30, 52, 22); c.strokeStyle = '#6b5a4a'; c.lineWidth = 3; c.beginPath(); c.moveTo(a.x, a.y - 8); c.lineTo(a.x, a.y); c.stroke(); } });
  }
  function worldBg(level) {
    var k = level.id;
    if (!bg[k]) {
      var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      drawWorld(cv.getContext('2d'), level); bg[k] = cv;
    }
    return bg[k];
  }

  /* ---------- drawing pieces ---------- */
  function beamLine(c, ax, ay, bx, by, mat, stress, ghost) {
    var m = MATS[mat];
    c.lineCap = 'round';
    if (mat === 'silk') {
      c.strokeStyle = m.color; c.lineWidth = m.width; c.setLineDash(ghost ? [4, 4] : []);
      c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); c.setLineDash([]);
      // little leaves
      var n = Math.floor(Math.hypot(bx - ax, by - ay) / 30);
      c.fillStyle = m.light;
      for (var i = 1; i <= n; i++) { var t = i / (n + 1); c.beginPath(); c.ellipse(ax + (bx - ax) * t + 3, ay + (by - ay) * t, 4, 2, 0.6, 0, 7); c.fill(); }
      return;
    }
    var col = m.color;
    if (stress > 0.6) col = stress > 0.85 ? '#e0402a' : '#e8922a';
    c.strokeStyle = col; c.lineWidth = m.width;
    c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
    if (mat === 'twig') { c.strokeStyle = m.light; c.lineWidth = 2; c.beginPath(); c.moveTo(ax, ay - 1.5); c.lineTo(bx, by - 1.5); c.stroke(); }
  }
  function joint(c, x, y, fixed, color) {
    c.fillStyle = fixed ? (color || '#c0392b') : '#fff'; c.strokeStyle = '#3b2b1e'; c.lineWidth = 2;
    c.beginPath(); c.arc(x, y, fixed ? 6 : 4.5, 0, 7); c.fill(); c.stroke();
  }
  function drawHalf(c, half, color, alpha) {
    c.globalAlpha = alpha == null ? 1 : alpha;
    half.beams.forEach(function (b) { var p = half.nodes[b.a], q = half.nodes[b.b]; beamLine(c, p.x, p.y, q.x, q.y, b.mat, 0); });
    half.nodes.forEach(function (n) { joint(c, n.x, n.y, n.fixed, color); });
    c.globalAlpha = 1;
  }
  // fog over the other half; `edge` is where it starts, `dir` +1 = to the right
  function fogWall(c, edge, dir, t, alpha) {
    if (alpha <= 0) return;
    c.save(); c.globalAlpha = alpha;
    var g = c.createLinearGradient(edge, 0, edge + dir * 50, 0);
    g.addColorStop(0, 'rgba(240,245,250,0)'); g.addColorStop(1, 'rgba(240,245,250,.97)');
    c.fillStyle = g; c.fillRect(Math.min(edge, edge + dir * 50), -200, 50, H + 200);
    c.fillStyle = 'rgba(240,245,250,.97)';
    if (dir > 0) c.fillRect(edge + 50, -200, W, H + 200); else c.fillRect(-W, -200, edge - 50 + W, H + 200);
    c.fillStyle = 'rgba(255,255,255,.9)';
    for (var i = 0; i < 9; i++) {
      var y = 100 + i * 60, x = edge + dir * (16 + Math.sin(t * 0.8 + i * 1.9) * 10);
      c.beginPath(); c.arc(x, y, 26, 0, 7); c.arc(x + dir * 22, y + 14, 22, 0, 7); c.fill();
    }
    c.restore();
  }
  function midPost(c, shoutFrom, shout, t) {
    c.save();
    c.strokeStyle = 'rgba(80,90,110,.55)'; c.lineWidth = 2; c.setLineDash([6, 6]);
    c.beginPath(); c.moveTo(MID, 100); c.lineTo(MID, H - 50); c.stroke(); c.setLineDash([]);
    if (shout) {
      var band = HW.BANDS.filter(function (b) { return b.id === shout; })[0];
      var y0 = band.ys[0] - 10, y1 = band.ys[2] + 10, col = SIDE[shoutFrom].color;
      c.globalAlpha = 0.25 + 0.15 * Math.sin(t * 4);
      c.fillStyle = col; c.fillRect(MID - 16, y0, 32, y1 - y0);
      c.globalAlpha = 1; c.font = '16px sans-serif'; c.textAlign = 'center';
      c.fillText(SIDE[shoutFrom].dot + '📣', MID, y0 - 6);
    }
    c.restore();
  }
  function gridDots(c, side) {
    c.fillStyle = 'rgba(40,40,60,.13)';
    var x0 = side === 'L' ? 0 : MID, x1 = side === 'L' ? MID : W;
    for (var x = x0; x <= x1; x += GRID) for (var y = 100; y < H - 40; y += GRID) {
      if (!TT.insideSolid(S.play.level, x, y)) c.fillRect(x - 1, y - 1, 2, 2);
    }
  }

  var KIDS = ['🧒', '👧', '👦'];
  function drawTraveller(c, ant, p, t) {
    var x = p.x, y = p.y;
    c.save(); c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    if (ant.state === 'fall') {
      c.font = '16px sans-serif'; c.fillText('🎈', x + 4, y - 26);
      c.strokeStyle = '#555'; c.lineWidth = 1; c.beginPath(); c.moveTo(x + 4, y - 24); c.lineTo(x, y - 14); c.stroke();
    }
    var bob = ant.state === 'walkL' || ant.state === 'walkR' || ant.state === 'beam' ? Math.abs(Math.sin(t * 10 + ant.id)) * 2 : 0;
    if (ant.kind === 'b') { c.font = '26px sans-serif'; c.save(); c.translate(x, y - bob); c.scale(-1, 1); c.fillText('🐐', 0, -2); c.restore(); }
    else {
      c.font = '17px sans-serif'; c.fillText(KIDS[ant.id % 3], x, y - 2 - bob);
      if (ant.kind === 'c') { c.font = '11px sans-serif'; c.fillText('🧺', x + 8, y - 4 - bob); }
    }
    c.restore();
  }

  /* ---------- frame ---------- */
  function frame(now) {
    var dt = Math.min(0.05, (now - (S.last || now)) / 1000); S.last = now; S.t += dt;
    if (S.mode === 'build' || S.mode === 'reveal' || S.mode === 'view') render(dt);
    requestAnimationFrame(frame);
  }
  function begin() {
    var c = ctx, cam = S.cam;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = (PLACES[S.play.level.place] || PLACES.meadow).sky[0]; c.fillRect(0, 0, cssW, cssH);
    c.translate(cam.ox, cam.oy); c.scale(cam.s, cam.s); c.translate(-cam.x0, -cam.y0);
    c.save(); c.beginPath(); c.rect(cam.x0 - 2, cam.y0 - 2, cam.w + 4, cam.h + 4); c.clip();
    var P = PLACES[S.play.level.place] || PLACES.meadow;
    if (cam.y0 < 0) { c.fillStyle = P.sky[0]; c.fillRect(cam.x0 - 2, cam.y0 - 2, cam.w + 4, 4 - cam.y0); }
    c.drawImage(worldBg(S.play.level), 0, 0);
  }
  function render(dt) {
    if (!S.cam || !cssW) return;
    var c = ctx, lv = S.play.level, t = S.t;
    begin();
    if (S.mode === 'build') {
      gridDots(c, S.side);
      var mine = S.side;
      // hint hand on the very first canyon until the first beam
      if (lv.id === 'creek' && !S.half.beams.length && !S.drag) {
        var e = mine === 'L' ? lv.left : lv.right, k = (t % 2) / 2, hx = e.x + (MID - e.x) * Math.min(1, k * 1.3);
        c.setLineDash([5, 6]); c.strokeStyle = 'rgba(60,40,20,.5)'; c.lineWidth = 5; c.beginPath(); c.moveTo(e.x, e.y); c.lineTo(MID, e.y); c.stroke(); c.setLineDash([]);
        c.font = '30px sans-serif'; c.textAlign = 'center'; c.fillText('👆', hx + 6, e.y + 34);
      }
      drawHalf(c, S.half, SIDE[mine].color);
      if (S.drag && S.drag.to) {
        var d = S.drag, chk = d.check;
        beamLine(c, d.from.x, d.from.y, d.to.x, d.to.y, S.mat, 0, true);
        c.strokeStyle = chk.ok ? '#2fa84f' : '#e0402a'; c.lineWidth = 3;
        c.beginPath(); c.arc(d.to.x, d.to.y, 10, 0, 7); c.stroke();
        if (d.to.x === MID && chk.ok) { c.font = '18px sans-serif'; c.textAlign = 'center'; c.fillText('🤝', MID + (mine === 'L' ? 18 : -18), d.to.y - 12); }
      }
      var sh = S.play.shouts[other(mine)];
      midPost(c, other(mine), sh, t);
      if (S.shout && !sh) midPost(c, mine, S.shout, t);
      fogWall(c, mine === 'L' ? MID + 6 : MID - 6, mine === 'L' ? 1 : -1, t, 1);
    } else {
      revealStep(dt);
      drawReveal(c, t);
    }
    c.restore();
  }

  /* ---------- building ---------- */
  function startBuild(side) {
    S.mode = 'build'; S.side = side; S.half = HW.newHalf(S.play.level, side); S.undo = []; S.erase = false;
    S.shout = ''; S.drag = null;
    S.mat = 'twig';
    screen(null); show('top', true); show('tools', true); show('watchBar', false);
    var canShout = !S.play.shouts[other(side)] && S.play.kind !== 'daily' && !S.play.second;
    show('shoutBtn', canShout);
    buildMats(); refreshHud();
    resize(); S.cam = camFor(side);
    var sh = S.play.shouts[other(side)];
    if (sh) toast(SIDE[other(side)].dot + ' shouted: ' + bandName(sh) + '!', 2.6);
    else toast(S.play.level.tip, 3.2);
  }
  function bandName(id) { var b = HW.BANDS.filter(function (x) { return x.id === id; })[0]; return b ? b.icon + ' ' + b.name : ''; }
  function buildMats() {
    var box = $('mats'); box.innerHTML = '';
    S.play.level.materials.forEach(function (id) {
      var b = document.createElement('button'), m = MATS[id];
      b.className = 'tool' + (S.mat === id && !S.erase ? ' on' : '');
      b.innerHTML = '<span class="sw" style="background:' + m.color + '"></span><small>' + m.name + '</small>';
      b.title = m.tip;
      b.addEventListener('click', function () { S.mat = id; S.erase = false; buildMats(); refreshHud(); });
      box.appendChild(b);
    });
    $('eraseBtn').classList.toggle('on', S.erase);
  }
  function refreshHud() {
    var lv = S.play.level, sd = SIDE[S.side];
    $('whoName').textContent = sd.dot + ' ' + (S.play.kind === 'daily' ? 'You' : sd.name);
    $('whoInfo').textContent = lv.icon + ' ' + lv.name;
    var left = lv.budget - HW.cost(S.half);
    $('money').textContent = '🪙 ' + left;
    $('money').classList.toggle('over', left < 5);
    $('shoutTxt').textContent = S.shout ? bandName(S.shout) : 'Shout';
    $('shoutBtn').classList.toggle('on', !!S.shout);
    $('undoBtn').disabled = !S.undo.length;
    $('doneBtn').disabled = !S.half.beams.length;
  }
  var toastTimer = 0;
  function toast(msg, secs) {
    var el = $('toast'); el.textContent = msg; show(el, true);
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { show(el, false); }, (secs || 1.8) * 1000);
  }
  function nearestNode(p, r) {
    var best = -1, bd = r;
    S.half.nodes.forEach(function (n, i) { var d = Math.hypot(n.x - p.x, n.y - p.y); if (d < bd) { bd = d; best = i; } });
    return best;
  }
  function pointer(e) { var r = canvas.getBoundingClientRect(); return toWorld(e.clientX - r.left, e.clientY - r.top); }
  canvas.addEventListener('pointerdown', function (e) {
    if (S.mode !== 'build') return;
    var p = pointer(e), grab = Math.max(14, 28 / S.cam.s);
    if (S.erase) {
      var bi = TT.beamAt(S.half, p.x, p.y, Math.max(10, 20 / S.cam.s));
      if (bi >= 0) { S.undo.push(TT.serialize(S.half)); TT.removeBeam(S.half, bi); SND.erase(); refreshHud(); }
      return;
    }
    var ni = nearestNode(p, grab);
    if (ni < 0) { toast('Start from a pin ● or a joint'); SND.bad(); return; }
    var n = S.half.nodes[ni];
    S.drag = { id: e.pointerId, from: { x: n.x, y: n.y }, to: null, check: null };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!S.drag || S.mode !== 'build') return;
    var p = pointer(e), d = S.drag;
    // snap onto a nearby joint when close
    var ni = nearestNode(p, Math.max(10, 18 / S.cam.s));
    var q = ni >= 0 ? S.half.nodes[ni] : { x: TT.snap(p.x), y: TT.snap(p.y) };
    // the fog line is sticky: dragging just past it lands on it
    if (S.side === 'L' && q.x > MID && p.x < MID + 30) q = { x: MID, y: q.y };
    if (S.side === 'R' && q.x < MID && p.x > MID - 30) q = { x: MID, y: q.y };
    d.to = { x: q.x, y: q.y };
    d.check = HW.checkHalf(S.half, S.play.level, d.from.x, d.from.y, q.x, q.y, S.mat);
    var lv = S.play.level, c = HW.cost(S.half) + Math.round(d.check.cost || 0);
    $('money').textContent = '🪙 ' + (lv.budget - c);
  });
  function endDrag() {
    if (!S.drag) return;
    var d = S.drag; S.drag = null;
    if (!d.to || (d.to.x === d.from.x && d.to.y === d.from.y)) { refreshHud(); return; }
    var before = TT.serialize(S.half);
    var r = HW.addHalf(S.half, S.play.level, d.from.x, d.from.y, d.to.x, d.to.y, S.mat);
    if (r.ok) { S.undo.push(before); SND.place(); if (d.to.x === MID) toast('You reached the fog! 🌫️', 1.2); }
    else if (r.reason) { toast(niceReason(r.reason), 2.2); SND.bad(); }
    refreshHud();
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', function () { S.drag = null; refreshHud(); });

  $('eraseBtn').addEventListener('click', function () { S.erase = !S.erase; buildMats(); });
  $('shoutBtn').addEventListener('click', function () {
    var order = ['', 'high', 'mid', 'low'], i = order.indexOf(S.shout);
    S.shout = order[(i + 1) % order.length]; refreshHud();
    toast(S.shout ? 'You shout: ' + bandName(S.shout) + '. Your friend will see it.' : 'No shout. Mind readers!', 1.8);
  });
  $('doneBtn').addEventListener('click', function () {
    if (S.mode !== 'build' || !S.half.beams.length) return;
    var deck = HW.deckY(S.half);
    if (deck < 0 && !S.doneWarned) { S.doneWarned = true; toast('Your plank road does not reach the fog yet. Tap Done again to send it anyway.', 3); return; }
    S.doneWarned = false;
    finishHalf();
  });
  $('menuBtn').addEventListener('click', function () { goTitle(); });

  // the snapshot keeps only nodes/beams; rebuild it as a half of the right side
  function restoreHalf(json) {
    var o = JSON.parse(json), h = HW.newHalf(S.play.level, S.side);
    h.nodes = o.n.map(function (n) { return { x: n[0], y: n[1], fixed: !!n[2], role: n[3] }; });
    h.beams = o.b.map(function (b) { return { a: b[0], b: b[1], mat: b[2] }; });
    return h;
  }

  /* ---------- the flow of a game ---------- */
  function finishHalf() {
    var P = S.play;
    P.halves[S.side] = S.half;
    if (S.shout) P.shouts[S.side] = S.shout;
    var next = other(S.side);
    show('tools', false); show('top', false);
    if (P.halves[next]) { startReveal(); return; }
    if (P.kind === 'same') {
      P.second = true;
      passCard('🙈', 'Pass the phone to ' + SIDE[next].dot + ' ' + SIDE[next].name,
        SIDE[S.side].dot + ' No peeking at the other half!' + (S.shout ? ' You shouted ' + bandName(S.shout) + '.' : ''),
        'I am ' + SIDE[next].name + ' ' + SIDE[next].dot, function () { startBuild(next); });
    } else if (P.kind === 'link') {
      var url = BASE + HW.halfHash(P.level, S.half, S.shout);
      $('sendUrl').value = url;
      screen('send');
    }
  }
  function passCard(icon, title, text, go, fn, peek) {
    $('passIcon').textContent = icon; $('passTitle').textContent = title; $('passText').textContent = text;
    $('passGo').textContent = '▶ ' + go; $('passPeek').innerHTML = peek || '';
    S.passFn = fn; S.mode = 'pass'; screen('pass'); show('top', false); show('tools', false); show('watchBar', false);
  }
  $('passGo').addEventListener('click', function () { if (S.passFn) S.passFn(); });
  $('passBack').addEventListener('click', goTitle);

  function newPlay(kind, level, first) {
    return { kind: kind, level: level, first: first || 'L', halves: { L: null, R: null }, shouts: { L: '', R: '' }, second: false };
  }
  function startSame(li, first) {
    var lv = HW.CANYONS[li]; first = first || 'L';
    S.play = newPlay('same', lv, first);
    passCard(lv.icon, lv.name, SIDE[first].dot + ' ' + SIDE[first].name + ' builds first. ' + SIDE[other(first)].dot + ' look away!',
      'I am ' + SIDE[first].name + ' ' + SIDE[first].dot, function () { startBuild(first); },
      '<span>' + SIDE.L.dot + ' left</span><span>🌫️</span><span>right ' + SIDE.R.dot + '</span>');
  }
  function startLink(li) {
    var lv = HW.CANYONS[li];
    S.play = newPlay('link', lv, 'L');
    passCard(lv.icon, lv.name, 'You build the ' + SIDE.L.dot + ' left half. Then send a link to a friend, who builds the right half.',
      'Start building', function () { startBuild('L'); });
  }
  function startDaily(seed, key) {
    var d = HW.daily(seed);
    S.play = newPlay('daily', d.level, d.botSide);
    S.play.halves[d.botSide] = d.bot; S.play.shouts[d.botSide] = d.shout; S.play.key = key; S.play.second = true;
    passCard('🦫', 'Daily canyon #' + DailyRun.number(key) + ': ' + d.level.name,
      'Bo the beaver built the ' + SIDE[d.botSide].side + ' half and shouted ' + bandName(d.shout) + '. Build the ' + SIDE[d.you].side + ' half and meet Bo!',
      'Build my half', function () { startBuild(d.you); });
  }

  /* ---------- the reveal ---------- */
  function startReveal() {
    var P = S.play;
    S.mode = 'reveal'; screen(null); show('top', true); show('tools', false); show('watchBar', true);
    $('whoName').textContent = '🌫️ The fog lifts…'; $('whoInfo').textContent = P.level.icon + ' ' + P.level.name;
    $('money').textContent = '🪙 ' + (HW.cost(P.halves.L) + HW.cost(P.halves.R)) + ' / par ' + P.level.par;
    resize(); S.cam = camFor('all');
    S.joined = HW.join(P.level, P.halves.L, P.halves.R);
    S.sim = null; S.revealT = 0; S.phase = 'fog'; S.fast = false; S.homeSeen = 0; S.snapSeen = 0; S.endAt = 0;
    $('fastBtn').classList.remove('on');
    SND.fog();
  }
  function revealStep(dt) {
    if (S.mode !== 'reveal') return;
    S.revealT += dt;
    if (S.phase === 'fog' && S.revealT > 1.6) {
      S.phase = 'join'; S.revealT = 0;
      var m = S.joined.meet;
      if (m === 'handshake') { SND.shake(); $('whoName').textContent = '🤝 Handshake! A perfect meet'; }
      else if (m === 'tug') { SND.tug(); $('whoName').textContent = '🪢 Close! Tugged together'; }
      else { SND.miss(); $('whoName').textContent = '🌫️ Oh no, the halves missed!'; }
    } else if (S.phase === 'join' && S.revealT > 1.4) {
      S.phase = 'cross'; S.revealT = 0;
      S.sim = TT.createSim(S.play.level, S.joined.build);
      $('whoName').textContent = '🚶 Here they come!';
    } else if (S.phase === 'cross') {
      var n = S.fast ? 5 : 1;
      for (var i = 0; i < n && !S.sim.done; i++) TT.step(S.sim, TT.DT);
      var r = TT.result(S.sim);
      if (r.home > S.homeSeen) { S.homeSeen = r.home; SND.home(); }
      var snaps = S.sim.events.filter(function (e) { return e.type === 'snap'; }).length;
      if (snaps > S.snapSeen) { S.snapSeen = snaps; SND.snap(); }
      $('whoName').textContent = '🏁 ' + r.home + ' of ' + r.total + ' across (need ' + r.need + ')';
      if (S.sim.done && !S.endAt) S.endAt = S.t;
      if (S.endAt && S.t - S.endAt > 1.2) finishReveal();
    }
  }
  function drawReveal(c, t) {
    var P = S.play, lv = P.level;
    if (S.phase === 'fog' || S.phase === 'join') {
      var k = S.phase === 'fog' ? Math.min(1, S.revealT / 1.6) : 1;
      var lift = S.phase === 'join' ? Math.min(1, S.revealT / 0.6) : 0;
      // draw the two halves, the right one slightly apart while tugging
      drawHalf(c, P.halves.L, SIDE.L.color);
      drawHalf(c, P.halves.R, SIDE.R.color);
      // fog in the middle thins out
      c.save(); c.globalAlpha = (1 - k) * 0.95; c.fillStyle = '#f0f5fa'; c.fillRect(MID - 90, 90, 180, H);
      c.globalAlpha = 1 - k;
      c.fillStyle = '#fff';
      for (var i = 0; i < 8; i++) { var y = 110 + i * 62 - k * 80; c.beginPath(); c.arc(MID - 30 + Math.sin(i) * 20, y, 30, 0, 7); c.arc(MID + 20, y + 10, 26, 0, 7); c.fill(); }
      c.restore();
      if (S.phase === 'join') {
        c.save(); c.textAlign = 'center';
        var j = S.joined, size = 22 + 14 * Math.sin(Math.min(1, S.revealT / 0.5) * Math.PI / 2);
        if (j.meet === 'miss') {
          var l = j.deck.l, r = j.deck.r;
          c.font = '28px sans-serif'; c.fillText('❌', MID, Math.min(l < 0 ? 400 : l, r < 0 ? 400 : r) - 20);
        }
        j.joins.forEach(function (jn) {
          if (jn.shared) return;
          c.font = size + 'px sans-serif';
          c.fillText(jn.kind === 'handshake' ? '🤝' : '🪢', MID, jn.y - 14 - lift * 6);
        });
        c.restore();
      }
      return;
    }
    // crossing: draw the simulated bridge and travellers
    var sim = S.sim;
    if (!sim) return;
    sim.beams.forEach(function (b) {
      if (b.broken) return;
      var p = sim.nodes[b.a], q = sim.nodes[b.b];
      beamLine(c, p.x, p.y, q.x, q.y, b.mat, b.stress);
    });
    sim.nodes.forEach(function (n) {
      if (n.gone) return;
      joint(c, n.x, n.y, n.fixed, n.x < MID ? SIDE.L.color : n.x > MID ? SIDE.R.color : '#8a6a4a');
    });
    S.joined.joins.forEach(function (jn) { if (!jn.shared) { c.font = '16px sans-serif'; c.textAlign = 'center'; c.fillText(jn.kind === 'handshake' ? '🤝' : '🪢', MID, jn.y - 12); } });
    sim.ants.forEach(function (a) {
      if (a.state === 'home' || a.state === 'lost') return;
      var p = TT.antPos(sim, a);
      drawTraveller(c, a, p, t);
    });
  }
  $('fastBtn').addEventListener('click', function () { S.fast = !S.fast; $('fastBtn').classList.toggle('on', S.fast); });
  $('skipBtn').addEventListener('click', function () {
    if (S.mode !== 'reveal') return;
    if (S.phase !== 'cross') { S.phase = 'cross'; S.sim = TT.createSim(S.play.level, S.joined.build); }
    var guard = 0;
    while (!S.sim.done && guard++ < 20000) TT.step(S.sim, TT.DT);
    finishReveal();
  });

  function finishReveal() {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    var P = S.play, lv = P.level;
    S.mode = 'result'; show('watchBar', false); show('top', false);
    var r = TT.result(S.sim), crumbs = HW.cost(P.halves.L) + HW.cost(P.halves.R);
    r.meet = S.joined.meet; r.joins = S.joined.joins; r.crumbs = crumbs;
    var g = HW.grade(lv, r, r.meet, crumbs); r.stars = g.stars; r.points = g.points;
    S.res = r;
    save.played++;
    if (P.kind !== 'daily') save.stars[lv.id] = Math.max(save.stars[lv.id] || 0, r.stars);
    save.best[lv.id] = Math.max(save.best[lv.id] || 0, r.points);
    var shouts = (P.shouts.L ? 1 : 0) + (P.shouts.R ? 1 : 0), streak = 0;
    $('resDaily').innerHTML = '';
    if (P.kind === 'daily') { var d = DailyRun.finish('halfway', P.key, r.points, $('resDaily')); streak = d.streak; }
    var got = HW.earned(lv, r, { mode: P.kind === 'replay' ? 'link' : P.kind, shouts: shouts, streak: streak });
    if (HW.CANYONS.every(function (c) { return save.stars[c.id] > 0; })) got.push('allCanyons');
    var fresh = got.filter(function (id) { return !save.badges[id]; });
    fresh.forEach(function (id) { save.badges[id] = DailyRun.key(); });
    persist();
    // result card
    $('resMeet').textContent = r.meet === 'handshake' ? '🤝' : r.meet === 'tug' ? '🪢' : '🌫️';
    $('resTitle').textContent = r.pass ? (r.stars === 3 ? 'Perfect bridge!' : 'Bridge built!') : (r.meet === 'miss' ? 'Missed in the fog!' : 'Not quite!');
    $('resStars').textContent = '★★★'.slice(0, r.stars) + '☆☆☆'.slice(0, 3 - r.stars);
    var walk = '', i; for (i = 0; i < r.home; i++) walk += '🧒'; for (i = 0; i < r.total - r.home; i++) walk += '🎈';
    $('resLine').innerHTML = walk + '<br>' + (r.meet === 'handshake' ? '★ Met exactly' : r.meet === 'tug' ? '☆ Tugged (one step apart)' : '☆ The halves did not meet') +
      ' · ' + (crumbs <= lv.par ? '★' : '☆') + ' 🪙 ' + crumbs + ' / ' + lv.par + '<br><b>' + r.points + ' points</b>';
    var bx = $('resBadges'); bx.innerHTML = '';
    fresh.forEach(function (id) {
      var b = HW.BADGES.filter(function (x) { return x.id === id; })[0];
      var el = document.createElement('div'); el.className = 'badge'; el.innerHTML = '<span class="ic">' + b.icon + '</span><b>' + b.name + '</b>';
      bx.appendChild(el);
    });
    var li = HW.canyonIndex(lv.id);
    show('resNext', P.kind === 'same' && r.pass && li < HW.CANYONS.length - 1);
    show('resAgain', P.kind === 'same');
    $('resShare').textContent = P.kind === 'link' && P.fromLink ? '📨 Send the result back' : 'Share result';
    screen('result');
    if (r.pass) SND.shake();
  }
  $('resShare').addEventListener('click', function () {
    var P = S.play, url = BASE + HW.resultHash(P.level, P.halves.L, P.halves.R, P.shouts.L, P.shouts.R);
    if (P.kind === 'daily') url = BASE;
    share(HW.shareText(P.level, S.res, url), $('resShare'));
  });
  $('resNext').addEventListener('click', function () { startSame(HW.canyonIndex(S.play.level.id) + 1, 'L'); });
  $('resAgain').addEventListener('click', function () { startSame(HW.canyonIndex(S.play.level.id), other(S.play.first)); });
  $('resView').addEventListener('click', function () {
    S.mode = 'view'; screen(null); show('top', true); show('watchBar', false);
    $('whoName').textContent = '👀 Tap to go back'; resize(); S.cam = camFor('all');
  });
  canvas.addEventListener('click', function () { if (S.mode === 'view') { S.mode = 'result'; show('top', false); screen('result'); } });
  $('resMenu').addEventListener('click', goTitle);

  function share(text, btn) {
    if (navigator.share) { navigator.share({ text: text }).catch(function () {}); return; }
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { var o = btn.textContent; btn.textContent = 'Copied!'; setTimeout(function () { btn.textContent = o; }, 1500); });
  }
  $('sendShare').addEventListener('click', function () {
    var P = S.play;
    share('🌉 I built my half of "' + P.level.name + '" in Meet Me Halfway. Build the other half without peeking, and let’s see if we meet! ' + $('sendUrl').value, $('sendShare'));
  });
  $('sendUrl').addEventListener('focus', function () { this.select(); });
  $('sendMenu').addEventListener('click', goTitle);

  /* ---------- menus ---------- */
  function goTitle() {
    S.mode = 'title'; S.drag = null;
    show('top', false); show('tools', false); show('watchBar', false);
    $('starTotal').textContent = '★ ' + totalStars() + ' / ' + HW.CANYONS.length * 3;
    $('badgeCount').textContent = Object.keys(save.badges).length + '/' + HW.BADGES.length;
    if (window.DailyRun) DailyRun.refresh('halfway');
    if (location.hash && !/^#vp\./.test(location.hash)) history.replaceState(null, '', location.pathname);
    show('linkIn', false);
    screen('title');
  }
  function pickCanyon(kind) {
    S.pickKind = kind;
    $('pickTitle').textContent = kind === 'link' ? '📨 Pick a canyon to send' : '▶ Pick a canyon';
    var grid = $('canyonGrid'); grid.innerHTML = '';
    HW.CANYONS.forEach(function (lv, i) {
      var b = document.createElement('button'), open = unlocked(i), st = save.stars[lv.id] || 0;
      b.className = 'card' + (open ? '' : ' locked');
      b.innerHTML = '<span class="ic">' + (open ? lv.icon : '🔒') + '</span><b>' + (i + 1) + '. ' + lv.name + '</b><span class="st">' +
        '★★★'.slice(0, st) + '☆☆☆'.slice(0, 3 - st) + '</span>';
      b.addEventListener('click', function () {
        if (!open) { b.animate && b.animate([{ transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'none' }], 200); return; }
        if (kind === 'link') startLink(i); else startSame(i, 'L');
      });
      grid.appendChild(b);
    });
    screen('canyons');
  }
  $('sameBtn').addEventListener('click', function () { pickCanyon('same'); });
  $('linkBtn').addEventListener('click', function () { pickCanyon('link'); });
  $('backTitle').addEventListener('click', goTitle);
  $('badgeBtn').addEventListener('click', function () {
    var grid = $('badgeGrid'); grid.innerHTML = '';
    HW.BADGES.forEach(function (b) {
      var el = document.createElement('div'); el.className = 'badge' + (save.badges[b.id] ? '' : ' off');
      el.innerHTML = '<span class="ic">' + b.icon + '</span><b>' + b.name + '</b><br>' + b.text;
      grid.appendChild(el);
    });
    screen('badges');
  });
  $('badgeBack').addEventListener('click', goTitle);

  /* ---------- links ---------- */
  function openLink(h) {
    var hp = HW.parseHalf(h);
    if (hp) {
      var you = other(hp.side);
      S.play = newPlay('link', hp.level, hp.side);
      S.play.halves[hp.side] = hp.half; S.play.shouts[hp.side] = hp.shout; S.play.second = true; S.play.fromLink = true;
      passCard('📨', 'A friend built half a bridge!',
        'They built the ' + SIDE[hp.side].dot + ' ' + SIDE[hp.side].side + ' half of ' + hp.level.icon + ' ' + hp.level.name + ' and hid it in the fog.' +
        (hp.shout ? ' They shouted ' + bandName(hp.shout) + '.' : ' They did not shout.') + ' Build the ' + SIDE[you].dot + ' ' + SIDE[you].side + ' half and meet them!',
        'Build my half', function () { startBuild(you); });
      return true;
    }
    var rp = HW.parseResult(h);
    if (rp) {
      S.play = newPlay('replay', rp.level, 'L');
      S.play.halves = { L: rp.L, R: rp.R }; S.play.shouts = { L: rp.shoutL, R: rp.shoutR };
      passCard('🌉', 'Your bridge is back!', 'Your friend finished ' + rp.level.icon + ' ' + rp.level.name + '. Watch the fog lift and see if you met.',
        'Lift the fog', function () { startReveal(); });
      return true;
    }
    return false;
  }

  /* ---------- start ---------- */
  $('undoBtn').addEventListener('click', function () {
    if (S.mode !== 'build' || !S.undo.length) return;
    S.half = restoreHalf(S.undo.pop()); SND.erase(); refreshHud();
  });
  if (window.DailyRun) {
    DailyRun.mount({ game: 'halfway', title: '🌉 Meet Me Halfway', url: BASE, after: $('dailyHere'), btnClass: 'mid', label: 'Daily canyon with Bo 🦫',
      onPlay: function (seed, key) { startDaily(seed, key); } });
  }
  var startHash = location.hash;
  resize();
  goTitle();
  openLink(startHash);
  window.addEventListener('hashchange', function () { if (location.hash) openLink(location.hash); });
  requestAnimationFrame(frame);
  window.HWGame = { S: S, save: save, startSame: startSame, startDaily: startDaily };
})();
