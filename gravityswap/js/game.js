/* Gravity Swap: drawing, screens and input. The rules and physics live in rules.js. */
(function () {
  'use strict';
  var GS = window.GS, SND = window.SND, DR = window.DailyRun;
  var W = GS.W, H = GS.H, M = GS.MATERIALS, ARROWS = GS.ARROWS;

  var canvas = document.getElementById('view'), ctx = canvas.getContext('2d'), field = document.getElementById('field');
  var k = 1, pxr = 1, cssW = 300;
  function $(id) { return document.getElementById(id); }
  function show(el, on) { el.classList.toggle('hidden', !on); }
  var touchMode = false;
  function grabRadius() { return touchMode ? 34 : 16; }

  function resize() {
    var fw = field.clientWidth, fh = field.clientHeight;
    if (!fw || !fh) { fw = window.innerWidth; fh = window.innerHeight; }
    cssW = Math.max(200, Math.floor(Math.min(fw - 8, (fh - 8) * W / H)));
    var cssH = Math.round(cssW * H / W);
    canvas.style.width = cssW + 'px'; canvas.style.height = cssH + 'px';
    pxr = Math.min(3, window.devicePixelRatio || 1);
    canvas.width = Math.round(cssW * pxr); canvas.height = Math.round(cssH * pxr);
    k = canvas.width / W;
    bgCache = {};
  }
  window.addEventListener('resize', function () { requestAnimationFrame(resize); });

  /* ---------- save ---------- */
  var KEY = 'gravitySwap.save.v1';
  var save = { stars: {}, builds: {}, seen: {}, badges: {}, duels: 0, daily: {} };
  try { var raw = JSON.parse(localStorage.getItem(KEY)); if (raw) for (var sk in save) if (raw[sk] !== undefined) save[sk] = raw[sk]; } catch (e) { /* fresh start */ }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* private mode */ } }
  function unlocked(i) { return i === 0 || (save.stars[GS.LEVELS[i - 1].id] || 0) > 0 || (S.challenge && S.challenge.li === i); }
  function newPlayer() { return !Object.keys(save.stars).some(function (id) { return save.stars[id] > 0; }); }
  function totalStars() { var t = 0; for (var id in save.stars) t += save.stars[id]; return t; }

  /* ---------- state ---------- */
  var S = {
    mode: 'title', li: 0, level: null, build: null, undo: [], mat: 'plank', erase: false, dailyKey: null,
    sim: null, fast: false, drag: null, ghost: false, challenge: GS.parseChallenge(location.hash),
    debris: [], motes: [], shake: 0, doneAt: -1, homeCount: 0, t: 0, lastDown: 'down'
  };

  /* ---------- scenery ---------- */
  var SKIES = {
    dawn:  { top: '#ffd6b8', bot: '#b9d4ff', cloud: 'rgba(255,255,255,.7)', stars: false, grass: '#7cc65a', rock: '#9b8ab8', rock2: '#7d6c9c', glow: '#ffe7a8' },
    day:   { top: '#8ec9ff', bot: '#dff1ff', cloud: 'rgba(255,255,255,.85)', stars: false, grass: '#6cbf4a', rock: '#a08e78', rock2: '#7f6e5a', glow: '#fff3c4' },
    dusk:  { top: '#6e5aa8', bot: '#ffb08a', cloud: 'rgba(255,220,210,.55)', stars: false, grass: '#5aa84a', rock: '#8a6f8f', rock2: '#654f6c', glow: '#ffd27a' },
    night: { top: '#121a3d', bot: '#3a3f7a', cloud: 'rgba(170,180,240,.25)', stars: true, grass: '#3f8f5a', rock: '#5b5f8f', rock2: '#40446e', glow: '#a8c8ff' }
  };
  var bgCache = {};
  function rnd(seed) { return GS.rng(seed); }
  function polyPath(c, poly) { c.beginPath(); poly.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); }

  function cloud(c, x, y, s) {
    c.beginPath();
    c.arc(x, y, 22 * s, 0, Math.PI * 2); c.arc(x + 26 * s, y - 10 * s, 26 * s, 0, Math.PI * 2);
    c.arc(x + 54 * s, y, 20 * s, 0, Math.PI * 2); c.arc(x + 28 * s, y + 8 * s, 22 * s, 0, Math.PI * 2);
    c.fill();
  }

  function drawScene(c, level) {
    var P = SKIES[level.sky] || SKIES.day, r = rnd(level.id.length * 977 + level.left.x * 3 + level.right.y), i;
    var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, P.top); g.addColorStop(1, P.bot);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (P.stars) { c.fillStyle = '#fff'; for (i = 0; i < 90; i++) { c.globalAlpha = 0.3 + r() * 0.7; c.fillRect(r() * W, r() * H, 1.6, 1.6); } c.globalAlpha = 1; }
    // far islands
    c.fillStyle = 'rgba(255,255,255,.18)';
    for (i = 0; i < 4; i++) { var fx = r() * W, fy = 120 + r() * 560, fw = 40 + r() * 50; c.beginPath(); c.moveTo(fx - fw, fy); c.lineTo(fx + fw, fy); c.lineTo(fx + fw * 0.3, fy + fw * 0.8); c.lineTo(fx - fw * 0.4, fy + fw * 0.6); c.fill(); }
    c.fillStyle = P.cloud;
    for (i = 0; i < 7; i++) cloud(c, r() * W - 40, 60 + r() * 680, 0.6 + r() * 0.8);
    // the islands
    GS.islandPolys(level).forEach(function (poly, side) {
      var top = poly[0][1];
      c.save(); polyPath(c, poly); c.clip();
      var rg = c.createLinearGradient(0, top, 0, top + 200); rg.addColorStop(0, P.rock); rg.addColorStop(1, P.rock2);
      c.fillStyle = rg; c.fillRect(0, 0, W, H);
      for (var s = 0; s < 120; s++) { c.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.12)' : 'rgba(255,255,255,.12)'; c.fillRect(r() * W, top + 14 + r() * 190, 3 + r() * 6, 2 + r() * 4); }
      c.fillStyle = '#8a5f3a'; c.fillRect(0, top + 8, W, 10);
      c.fillStyle = P.grass; c.fillRect(0, top - 2, W, 12);
      c.restore();
      // grass tufts and crystals hanging under
      c.strokeStyle = P.grass; c.lineWidth = 2;
      var x0 = side ? poly[0][0] : 0, x1 = side ? W : poly[1][0];
      for (var b = 0; b < 40; b++) { var bx = x0 + r() * (x1 - x0); c.beginPath(); c.moveTo(bx, top + 1); c.lineTo(bx + (r() - 0.5) * 5, top - 5 - r() * 6); c.stroke(); }
      var bottom = poly.reduce(function (m, p) { return Math.max(m, p[1]); }, 0);
      for (var cr = 0; cr < 3; cr++) {
        var cx = side ? poly[0][0] + 40 + cr * 45 : poly[1][0] - 50 - cr * 45, cy = bottom - 30 + cr * 8;
        c.fillStyle = P.glow; c.globalAlpha = 0.85;
        c.beginPath(); c.moveTo(cx - 7, cy); c.lineTo(cx + 7, cy); c.lineTo(cx, cy + 22 + cr * 4); c.fill(); c.globalAlpha = 1;
      }
    });
    // rocks you can't build through
    (level.rocks || []).forEach(function (poly) {
      polyPath(c, poly); c.fillStyle = P.rock; c.fill();
      c.strokeStyle = P.rock2; c.lineWidth = 3; c.stroke();
      c.fillStyle = P.grass; c.fillRect(poly[0][0] + 4, poly[0][1] - 3, poly[1][0] - poly[0][0] - 8, 5);
    });
    // floating anchor stones under the free pins
    (level.pins || []).forEach(function (p) {
      if (GS.insideSolid(level, p.x + 3, p.y + 3) || GS.insideSolid(level, p.x - 3, p.y + 3) || nearIsland(level, p)) return;
      c.fillStyle = P.rock2; c.beginPath(); c.moveTo(p.x - 14, p.y - 2); c.lineTo(p.x + 14, p.y - 2); c.lineTo(p.x + 7, p.y + 14); c.lineTo(p.x - 5, p.y + 16); c.closePath(); c.fill();
      c.fillStyle = P.glow; c.globalAlpha = 0.5; c.beginPath(); c.arc(p.x, p.y, 13, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
    });
    // barns: home pen on the left, meadow barn on the right
    barn(c, level.left.x - 70, level.left.y, '#d0583f', false);
    barn(c, level.right.x + 70, level.right.y, '#4f8fd0', true);
  }
  function nearIsland(level, p) {
    return (Math.abs(p.x - level.left.x) < 1 && p.y > level.left.y) || (Math.abs(p.x - level.right.x) < 1 && p.y > level.right.y);
  }
  function barn(c, x, y, col, flowers) {
    c.fillStyle = col; c.fillRect(x - 24, y - 34, 48, 34);
    c.fillStyle = '#5a3a2a'; c.beginPath(); c.moveTo(x - 30, y - 32); c.lineTo(x, y - 54); c.lineTo(x + 30, y - 32); c.closePath(); c.fill();
    c.fillStyle = '#fff6df'; c.fillRect(x - 9, y - 22, 18, 22);
    c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 9, y - 22); c.lineTo(x + 9, y); c.moveTo(x + 9, y - 22); c.lineTo(x - 9, y); c.stroke();
    if (flowers) for (var i = 0; i < 5; i++) { c.fillStyle = ['#ff7aa8', '#ffd84a', '#fff'][i % 3]; c.beginPath(); c.arc(x - 40 + i * 9 + (i % 2) * 70, y - 4, 3, 0, Math.PI * 2); c.fill(); }
  }
  function background(level) {
    var key = level.id + (level.daily ? S.dailyKey : '') + '@' + canvas.width;
    if (!bgCache[key]) {
      var off = document.createElement('canvas'); off.width = canvas.width; off.height = canvas.height;
      var c = off.getContext('2d'); c.setTransform(k, 0, 0, k, 0, 0); drawScene(c, level);
      bgCache = {}; bgCache[key] = off;
    }
    return bgCache[key];
  }

  /* ---------- sheep ---------- */
  // x,y: where the hooves touch; ang: the plank's angle; up: unit vector pointing away from gravity
  function drawSheep(c, x, y, ang, kind, phase, up, sc) {
    sc = (sc || 1) * 1.3;
    c.save(); c.translate(x, y); c.rotate(ang);
    // local "up" is (0,-1) rotated by ang; flip the sheep if gravity points the other way
    var lux = Math.sin(ang), luy = -Math.cos(ang);
    if (up && lux * up[0] + luy * up[1] < 0) c.scale(1, -1);
    c.scale(sc, sc);
    var ram = kind === 'r', s = ram ? 1.35 : 1, leg = Math.sin(phase) * 2.5;
    c.strokeStyle = '#2b2b3a'; c.lineWidth = 2.2 * s; c.lineCap = 'round';
    [-5, 5].forEach(function (lx, i) { c.beginPath(); c.moveTo(lx * s, -6 * s); c.lineTo(lx * s + (i ? leg : -leg), 0); c.stroke(); });
    c.fillStyle = ram ? '#e9e2d4' : '#fff';
    c.strokeStyle = 'rgba(80,80,110,.35)'; c.lineWidth = 1;
    [[-6, -11, 6], [0, -14, 7], [6, -11, 6], [-2, -9, 6], [4, -8, 5]].forEach(function (p) { c.beginPath(); c.arc(p[0] * s, p[1] * s, p[2] * s, 0, Math.PI * 2); c.fill(); c.stroke(); });
    c.fillStyle = '#2b2b3a'; c.beginPath(); c.ellipse(11 * s, -11 * s, 4.2 * s, 3.4 * s, 0.3, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(12.5 * s, -12 * s, 1.1 * s, 0, Math.PI * 2); c.fill();
    if (ram) { c.strokeStyle = '#b08a4a'; c.lineWidth = 2.4; c.beginPath(); c.arc(9 * s, -13 * s, 3.6 * s, Math.PI * 0.9, Math.PI * 2.4); c.stroke(); }
    c.restore();
  }

  /* ---------- the bridge ---------- */
  function beamStyle(mat, stress) {
    var col = M[mat].color;
    if (stress !== undefined && stress > 0.45) {
      var t = Math.min(1, (stress - 0.45) / 0.5);
      col = 'rgb(' + Math.round(210 + 45 * t) + ',' + Math.round(160 * (1 - t) + 40) + ',' + Math.round(70 * (1 - t) + 30) + ')';
    }
    return { col: col, w: mat === 'plank' ? 8 : mat === 'rod' ? 4.2 : 2.4 };
  }
  function drawBeam(c, ax, ay, bx, by, mat, stress, alpha) {
    var st = beamStyle(mat, stress);
    c.globalAlpha = alpha === undefined ? 1 : alpha; c.lineCap = 'round';
    if (mat !== 'rope') { c.strokeStyle = mat === 'plank' ? '#6b4320' : '#3d4870'; c.lineWidth = st.w + 2.5; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); }
    c.strokeStyle = st.col; c.lineWidth = st.w;
    if (mat === 'rope') c.setLineDash([5, 3]);
    c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
    c.setLineDash([]);
    if (mat === 'plank') {
      c.strokeStyle = 'rgba(255,240,210,.45)'; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(ax, ay - 1.5); c.lineTo(bx, by - 1.5); c.stroke();
    }
    c.globalAlpha = 1;
  }
  function drawPin(c, x, y, role) {
    c.fillStyle = role ? '#ff5a4a' : '#e8463a'; c.strokeStyle = '#7a1a12'; c.lineWidth = 2;
    c.beginPath(); c.arc(x, y, 7, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.arc(x - 2, y - 2, 2.2, 0, Math.PI * 2); c.fill();
  }
  function drawJoint(c, x, y) {
    c.fillStyle = '#f4f0e6'; c.strokeStyle = '#3d4870'; c.lineWidth = 2;
    c.beginPath(); c.arc(x, y, 4.5, 0, Math.PI * 2); c.fill(); c.stroke();
  }
  function drawBuild(c) {
    var b = S.build;
    if (S.ghost) drawGhost(c);
    var order = ['rope', 'rod', 'plank'];
    order.forEach(function (mat) { b.beams.forEach(function (bm) { if (bm.mat !== mat) return; var p = b.nodes[bm.a], q = b.nodes[bm.b]; drawBeam(c, p.x, p.y, q.x, q.y, bm.mat); }); });
    if (S.drag && S.drag.check) {
      var d = S.drag, ch = d.check;
      drawBeam(c, d.ax, d.ay, ch.b.x, ch.b.y, S.mat, undefined, ch.ok ? 0.75 : 0.35);
      c.strokeStyle = ch.ok ? 'rgba(40,150,60,.9)' : 'rgba(210,40,30,.9)'; c.lineWidth = 2;
      c.beginPath(); c.arc(ch.b.x, ch.b.y, 9, 0, Math.PI * 2); c.stroke();
      // reach circle
      c.strokeStyle = 'rgba(255,255,255,.35)'; c.setLineDash([4, 6]); c.beginPath(); c.arc(d.ax, d.ay, M[S.mat].maxLen, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
      label(c, (d.ax + ch.b.x) / 2, (d.ay + ch.b.y) / 2 - 16, ch.ok ? '🪙 ' + Math.round(ch.cost) : '✖', ch.ok ? '#26305a' : '#a01a10');
    }
    b.nodes.forEach(function (n) { if (n.fixed) drawPin(c, n.x, n.y, n.role); else drawJoint(c, n.x, n.y); });
    if (S.hover && !S.drag && S.mode === 'build') {
      var ni = nearestNode(S.hover.rx, S.hover.ry);
      if (ni >= 0) { var hn = b.nodes[ni]; c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2; c.beginPath(); c.arc(hn.x, hn.y, 11, 0, Math.PI * 2); c.stroke(); }
    }
    // a little hint of what's coming: the first sheep waiting at the barn
    drawSheep(c, S.level.left.x - 34, S.level.left.y, 0, 's', S.t * 2, [0, -1]);
  }
  function drawGhost(c) {
    var bp = GS.BLUEPRINTS[S.level.id], nb = GS.nextBlueprint(S.level.id, S.build);
    if (!bp) return;
    bp.forEach(function (sg) {
      if (GS.hasBeamAt(S.build, sg[1], sg[2], sg[3], sg[4])) return;
      c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = sg[0] === 'plank' ? 6 : 3; c.setLineDash([6, 7]); c.lineCap = 'round';
      c.beginPath(); c.moveTo(sg[1], sg[2]); c.lineTo(sg[3], sg[4]); c.stroke(); c.setLineDash([]);
    });
    if (nb && !S.drag) {
      var pulse = 0.5 + 0.5 * Math.sin(S.t * 5);
      c.strokeStyle = 'rgba(255,207,74,' + (0.5 + 0.5 * pulse) + ')'; c.lineWidth = nb.mat === 'plank' ? 9 : 6;
      c.beginPath(); c.moveTo(nb.ax, nb.ay); c.lineTo(nb.bx, nb.by); c.stroke();
      var t = (S.t * 0.7) % 1.3; t = Math.min(1, t);
      hand(c, nb.ax + (nb.bx - nb.ax) * t, nb.ay + (nb.by - nb.ay) * t);
    }
  }
  function hand(c, x, y) {
    c.save(); c.translate(x, y); c.font = '34px sans-serif'; c.textAlign = 'left'; c.textBaseline = 'top';
    c.fillText('👆', -10, 2); c.restore();
  }
  function label(c, x, y, text, col) {
    c.font = 'bold 15px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    var w = c.measureText(text).width + 12;
    c.fillStyle = 'rgba(255,250,240,.92)'; roundRect(c, x - w / 2, y - 11, w, 22, 8); c.fill();
    c.fillStyle = col; c.fillText(text, x, y + 1);
  }
  function roundRect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

  function upOf(g) { var l = Math.hypot(g[0], g[1]); return l < 30 ? null : [-g[0] / l, -g[1] / l]; }

  function drawSim(c) {
    var sim = S.sim, alive = sim.nodes.map(function () { return false; });
    ['rope', 'rod', 'plank'].forEach(function (mat) {
      sim.beams.forEach(function (bm) {
        if (bm.broken || bm.mat !== mat) return;
        alive[bm.a] = alive[bm.b] = true;
        var p = sim.nodes[bm.a], q = sim.nodes[bm.b];
        drawBeam(c, p.x, p.y, q.x, q.y, bm.mat, bm.stress);
      });
    });
    S.debris.forEach(function (d) {
      var hx = Math.cos(d.rot) * d.len / 2, hy = Math.sin(d.rot) * d.len / 2;
      drawBeam(c, d.x - hx, d.y - hy, d.x + hx, d.y + hy, d.mat, 1.2, Math.max(0, 1 - d.age / 2.5));
    });
    sim.nodes.forEach(function (n, i) { if (n.fixed && !n.gone) drawPin(c, n.x, n.y, n.role); else if (alive[i]) drawJoint(c, n.x, n.y); });
    var up = upOf(sim.g) || S.lastUp || [0, -1];
    if (upOf(sim.g)) S.lastUp = up;
    sim.sheep.forEach(function (s) {
      var phase = S.t * 12 + s.id;
      if (s.state === 'beam') { var p = GS.sheepPos(sim, s); drawSheep(c, p.x, p.y, p.ang, s.kind, phase, up); }
      else if (s.state === 'door' || s.state === 'stuck') drawSheep(c, S.level.left.x - 14, S.level.left.y, 0, s.kind, 0, [0, -1]);
      else if (s.state === 'float') {
        // drifting under a little umbrella that opens against gravity
        var u = up;
        c.save(); c.translate(s.x, s.y);
        c.strokeStyle = '#5a4a3a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, 0); c.lineTo(u[0] * 42, u[1] * 42); c.stroke();
        c.fillStyle = s.id % 2 ? '#ff7aa8' : '#7ac8ff';
        var a = Math.atan2(u[1], u[0]);
        c.beginPath(); c.arc(u[0] * 42, u[1] * 42, 18, a + Math.PI / 2, a - Math.PI / 2, true); c.closePath(); c.fill();
        c.restore();
        drawSheep(c, s.x, s.y, Math.atan2(u[0], -u[1]), s.kind, phase * 0.3, up);
      }
    });
  }

  // gravity dial: big arrow in the corner, and wool motes drifting the way gravity pulls
  function drawDial(c, g) {
    var x = W - 46, y = 50, l = Math.hypot(g[0], g[1]);
    c.fillStyle = 'rgba(20,28,60,.55)'; c.beginPath(); c.arc(x, y, 30, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2; c.stroke();
    if (l < 60) { c.fillStyle = '#fff'; c.font = 'bold 13px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('float', x, y); return; }
    c.save(); c.translate(x, y); c.rotate(Math.atan2(g[1], g[0]) - Math.PI / 2);
    c.fillStyle = '#ffcf4a'; c.strokeStyle = '#8a5a10'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(-6, -18); c.lineTo(6, -18); c.lineTo(6, 4); c.lineTo(14, 4); c.lineTo(0, 22); c.lineTo(-14, 4); c.lineTo(-6, 4); c.closePath(); c.fill(); c.stroke();
    c.restore();
  }
  function updateMotes(dt, g) {
    var gl = Math.hypot(g[0], g[1]);
    while (S.motes.length < 40) S.motes.push({ x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * 2.5, v: 0.4 + Math.random() * 0.6 });
    S.motes.forEach(function (m) {
      m.x += g[0] / 600 * 60 * m.v * dt + (gl < 60 ? Math.sin(S.t + m.r * 9) * 8 * dt : 0);
      m.y += g[1] / 600 * 60 * m.v * dt + (gl < 60 ? Math.cos(S.t + m.r * 7) * 8 * dt : 0);
      if (m.x < -5) m.x += W + 10; if (m.x > W + 5) m.x -= W + 10;
      if (m.y < -5) m.y += H + 10; if (m.y > H + 5) m.y -= H + 10;
    });
  }

  /* ---------- HUD ---------- */
  var tipTimer = 0;
  function tip(text, secs) { $('tip').textContent = text || ''; tipTimer = secs || 3; }
  function planHtml(level, cur) {
    var out = '<span class="' + (cur === 0 ? 'now' : '') + '">⬇</span>';
    level.swaps.forEach(function (s, i) { out += '<i>›</i><span class="' + (cur === i + 1 ? 'now' : '') + '">' + ARROWS[s.to] + '</span>'; });
    return out;
  }
  function buildMatButtons() {
    var box = $('mats'); box.innerHTML = '';
    S.level.materials.forEach(function (id) {
      var m = M[id], btn = document.createElement('button');
      btn.className = 'mat'; btn.dataset.mat = id;
      btn.innerHTML = '<i style="background:' + m.color + (id === 'rope' ? ';outline:1px dashed #8a7a5a' : '') + '"></i><span><b>' + m.name + '</b><small>' +
        (id === 'plank' ? 'sheep walk on it' : id === 'rod' ? 'push + pull' : 'pull only') + '</small></span>';
      btn.addEventListener('click', function () { pickMat(id); });
      box.appendChild(btn);
    });
  }
  function pickMat(id) { if (!id || S.level.materials.indexOf(id) < 0) return; S.mat = id; S.erase = false; refreshHud(); }
  function refreshHud() {
    if (!S.level) return;
    var c = GS.cost(S.build), lv = S.level;
    $('lvlName').textContent = lv.daily ? lv.name : (S.li + 1) + '. ' + lv.name;
    $('coins').textContent = '🪙 ' + c + ' / ' + lv.budget;
    $('coins').classList.toggle('over', c > lv.budget);
    $('par').textContent = '★ at ' + lv.par + ' or less';
    var cur = 0;
    if (S.sim) S.sim.swapTimes.forEach(function (t, i) { if (S.sim.t >= t) cur = i + 1; });
    $('plan').innerHTML = planHtml(lv, S.mode === 'build' ? -1 : cur);
    $('goPlan').textContent = '⬇' + lv.swaps.map(function (s) { return ARROWS[s.to]; }).join('');
    $('eraseBtn').classList.toggle('on', S.erase);
    var nb = S.ghost ? GS.nextBlueprint(lv.id, S.build) : null;
    Array.prototype.forEach.call(document.querySelectorAll('.mat'), function (b) {
      b.classList.toggle('on', !S.erase && b.dataset.mat === S.mat);
      b.classList.toggle('nudge', !!nb && !S.erase && b.dataset.mat === nb.mat && S.mat !== nb.mat);
    });
    $('goBtn').classList.toggle('nudge', S.ghost && !nb && S.build.beams.length > 0);
    $('undoBtn').disabled = !S.undo.length;
    $('fastBtn').classList.toggle('on', S.fast);
    if (S.sim) {
      var html = '';
      S.sim.level.herd.forEach(function (kind, i) {
        var sh = S.sim.sheep[i], st = sh ? sh.state : 'wait';
        html += '<span class="' + (st === 'wait' || st === 'door' || st === 'beam' ? 'wait' : '') + '">' +
          (st === 'home' ? (kind === 'r' ? '🐏' : '🐑') : st === 'lost' || st === 'float' || st === 'stuck' ? '☂️' : (kind === 'r' ? '🐏' : '🐑')) + '</span>';
      });
      $('tally').innerHTML = html;
    }
  }
  function refreshMute() { Array.prototype.forEach.call(document.querySelectorAll('.muteBtn'), function (b) { b.classList.toggle('off', SND.isMuted()); }); }

  /* ---------- screens ---------- */
  function setScreen(name) {
    S.mode = name;
    ['title', 'map', 'badges'].forEach(function (id) { show($(id), name === id); });
    var playing = name === 'build' || name === 'run' || name === 'result';
    show($('top'), playing);
    show($('buildBar'), name === 'build');
    show($('runBar'), name === 'run' || name === 'result');
    show($('result'), name === 'result');
    if (name !== 'build') show($('intro'), false);
    if (name === 'title' && DR) DR.refresh('gravityswap');
    requestAnimationFrame(resize);
  }
  function openMap() {
    S.sim = null;
    var grid = $('levelGrid'); grid.innerHTML = '';
    GS.LEVELS.forEach(function (lv, i) {
      var st = save.stars[lv.id] || 0, open = unlocked(i), card = document.createElement('button');
      card.className = 'isl' + (open ? '' : ' locked');
      var cv = document.createElement('canvas'); cv.width = 240; cv.height = 160;
      card.appendChild(cv);
      card.insertAdjacentHTML('beforeend', '<b>' + (i + 1) + '. ' + lv.name + '</b><span class="meta"><span>⬇' +
        lv.swaps.map(function (s) { return ARROWS[s.to]; }).join('') + '</span><span class="st">' + '★'.repeat(st) + '<i>' + '★'.repeat(3 - st) + '</i></span></span>');
      thumb(cv, lv);
      if (open) card.addEventListener('click', function () { SND.unlock(); openLevel(i); });
      else card.disabled = true;
      grid.appendChild(card);
    });
    $('starTotal').textContent = '★ ' + totalStars() + ' / ' + GS.LEVELS.length * 3;
    setScreen('map');
  }
  function thumb(cv, lv) {
    var c = cv.getContext('2d'), sx = cv.width / 400;
    c.setTransform(sx, 0, 0, sx, -100 * sx, -(Math.min(lv.left.y, lv.right.y) - 120) * sx);
    drawScene(c, lv);
    var b = save.builds[lv.id] ? GS.deserialize(lv, save.builds[lv.id]) : GS.newBuild(lv);
    b.beams.forEach(function (bm) { var p = b.nodes[bm.a], q = b.nodes[bm.b]; drawBeam(c, p.x, p.y, q.x, q.y, bm.mat); });
    b.nodes.forEach(function (n) { if (n.fixed) drawPin(c, n.x, n.y, n.role); });
  }
  function openBadges() {
    var list = $('badgeList'); list.innerHTML = '';
    var n = 0;
    GS.BADGES.forEach(function (b) {
      var have = !!save.badges[b.id]; if (have) n++;
      var row = document.createElement('div'); row.className = 'badge' + (have ? '' : ' no');
      row.innerHTML = '<span class="ic">' + b.icon + '</span><span><b>' + b.name + '</b><small>' + b.text + '</small></span>';
      list.appendChild(row);
    });
    $('badgeCount').textContent = n + ' / ' + GS.BADGES.length;
    setScreen('badges');
  }

  function openLevel(i, daily) {
    S.li = i; S.level = daily || GS.LEVELS[i]; S.sim = null; S.undo = []; S.erase = false; S.fast = false;
    var key = S.level.daily ? 'daily-' + S.dailyKey : S.level.id;
    S.build = save.builds[key] ? GS.deserialize(S.level, save.builds[key]) : GS.newBuild(S.level);
    S.ghost = !!GS.BLUEPRINTS[S.level.id] && !(save.stars[S.level.id] > 0);
    S.mat = S.level.materials[0];
    var nb = S.ghost ? GS.nextBlueprint(S.level.id, S.build) : null;
    if (nb) S.mat = nb.mat;
    buildMatButtons();
    setScreen('build');
    var ch = S.challenge && S.challenge.level === S.level.id ? S.challenge : null;
    show($('challengeTag'), !!ch);
    if (ch) $('challengeTag').textContent = '🏆 Beat ' + ch.coins + ' coins';
    // the intro card: once per island (always for the daily, since it changes)
    var seenKey = S.level.daily ? 'daily-' + S.dailyKey : S.level.id;
    if (!save.seen[seenKey]) {
      $('introPlan').innerHTML = planHtml(S.level, -1);
      $('introTitle').textContent = S.level.name;
      $('introText').textContent = S.level.intro;
      introPics(S.level);
      show($('intro'), true);
      save.seen[seenKey] = 1; persist();
    }
    refreshHud();
    if (S.ghost) tip('Drag along the glowing line', 4);
  }
  function introPics(lv) {
    var sheep = 0, rams = 0;
    lv.herd.forEach(function (x) { if (x === 'r') rams++; else sheep++; });
    var out = ['<span>🐑 ×' + sheep + '</span>'];
    if (rams) out.push('<span>🐏 ×' + rams + '</span>');
    out.push('<span>🏁 ' + lv.need + ' must get home</span>');
    lv.materials.forEach(function (id) { out.push('<span><i style="background:' + M[id].color + '"></i>' + M[id].name + '</span>'); });
    $('introPics').innerHTML = out.join('');
  }

  function storeBuild() { save.builds[S.level.daily ? 'daily-' + S.dailyKey : S.level.id] = GS.serialize(S.build); persist(); }
  function pushUndo() { S.undo.push(GS.serialize(S.build)); if (S.undo.length > 80) S.undo.shift(); }
  function undo() {
    if (!S.undo.length || S.mode !== 'build') return;
    S.build = GS.deserialize(S.level, S.undo.pop()); storeBuild(); SND.erase(); refreshHud();
  }

  function startRun() {
    if (S.mode !== 'build') return;
    if (!S.build.beams.length) { tip('Build a bridge first: drag from a red pin.'); SND.bad(); return; }
    show($('intro'), false);
    S.sim = GS.createSim(S.level, S.build); S.debris = []; S.doneAt = -1; S.homeCount = 0; S.lastUp = [0, -1];
    S.drag = null; setScreen('run'); SND.go(); refreshHud(); tip('');
  }
  function backToBuild() { S.sim = null; S.debris = []; setScreen('build'); refreshHud(); }

  function finishRun() {
    var lv = S.level, r = GS.result(S.sim), c = GS.cost(S.build), st = GS.stars(lv, r, c);
    if (!lv.daily && st > (save.stars[lv.id] || 0)) save.stars[lv.id] = st;
    var duelWon = false, streak = 0;
    $('resTitle').textContent = r.pass ? (st === 3 ? 'Perfect bridge!' : 'Bridge open!') : 'Oops, try again!';
    $('resStars').innerHTML = '★'.repeat(st) + '<i>' + '★'.repeat(3 - st) + '</i>';
    $('resHerd').textContent = GS.herdLine(r);
    var lines = [];
    if (!r.pass) {
      if (r.stuck === r.total) lines.push('Nobody could get on. Start with a plank from the red pin by the barn.');
      else lines.push('You need ' + lv.need + ' home. Watch which beams turn red, before and after the swap.');
    } else {
      if (r.home < r.total) lines.push('Get everyone home for ★★.');
      lines.push(c > lv.par ? 'You spent ' + c + ' coins. ' + lv.par + ' or less gets ★★★.' : 'Only ' + c + ' coins!');
    }
    $('resText').textContent = lines.join(' ');
    var ch = S.challenge && S.challenge.level === lv.id ? S.challenge : null, rc = $('resChallenge');
    rc.className = ''; show(rc, !!ch);
    if (ch) {
      var v = GS.challengeVerdict(ch, r, c);
      if (v === 'won') { rc.textContent = '🏆 You beat your friend! ' + c + ' vs ' + ch.coins + ' coins.'; rc.className = 'won'; save.duels++; duelWon = true; S.challenge = null; history.replaceState(null, '', location.pathname + location.search); show($('challengeTag'), false); }
      else if (v === 'tie') rc.textContent = '🤝 A tie at ' + c + ' coins. One coin less wins!';
      else if (v === 'lost') rc.textContent = '🏆 Your friend did it for ' + ch.coins + '. You spent ' + c + '.';
      else rc.textContent = '🏆 Your friend did it for ' + ch.coins + ' coins. Keep going!';
    }
    // daily: points, streak and the shared Share button
    $('resDaily').innerHTML = '';
    if (lv.daily) {
      if (r.pass && DR) { var dr = DR.finish('gravityswap', S.dailyKey, GS.dailyScore(lv, r, c), $('resDaily')); streak = dr.streak; }
      else $('resText').textContent += ' (The daily counts once your bridge passes.)';
    }
    // badges
    var got = GS.earnedBadges({ level: lv, res: r, starsMap: save.stars, streak: streak, duelWon: duelWon }).filter(function (id) { return !save.badges[id]; });
    got.forEach(function (id) { save.badges[id] = new Date().toISOString().slice(0, 10); });
    $('resBadges').innerHTML = got.map(function (id) { var b = GS.BADGES.filter(function (x) { return x.id === id; })[0]; return '🏅 New badge: ' + b.icon + ' ' + b.name; }).join('<br>');
    persist();
    show($('resShare'), r.pass && !lv.daily);
    $('resShare').textContent = '📨 Challenge a friend';
    S.lastRun = { r: r, c: c, st: st };
    var hasNext = !lv.daily && S.li + 1 < GS.LEVELS.length;
    $('resNext').disabled = lv.daily ? false : !hasNext || !unlocked(S.li + 1);
    $('resNext').textContent = lv.daily ? 'Island map' : hasNext ? 'Next island' : 'All islands done!';
    if (r.pass) SND.win(); else SND.lose();
    setScreen('result');
  }

  /* ---------- loop ---------- */
  var last = 0, simAcc = 0;
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; S.t += dt;
    if (tipTimer > 0) { tipTimer -= dt; if (tipTimer <= 0) $('tip').textContent = ''; }
    if (S.sim && (S.mode === 'run' || S.mode === 'result')) tickSim(dt);
    if (S.level && (S.mode === 'build' || S.mode === 'run' || S.mode === 'result')) draw(dt);
    requestAnimationFrame(frame);
  }
  function tickSim(dt) {
    var sim = S.sim;
    simAcc += dt * (S.fast ? 3 : 1);
    var steps = 0;
    while (simAcc >= GS.DT && steps < 10) {
      simAcc -= GS.DT; steps++;
      if (!sim.done) { GS.step(sim, GS.DT); handleEvents(); }
    }
    var gl = Math.hypot(sim.g[0], sim.g[1]) || 1;
    S.debris.forEach(function (d) { d.vx += sim.g[0] / gl * 400 * dt; d.vy += sim.g[1] / gl * 400 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.rot += d.vr * dt; d.age += dt; });
    S.debris = S.debris.filter(function (d) { return d.age < 2.5; });
    var peak = 0; sim.beams.forEach(function (b) { if (!b.broken && b.stress > peak) peak = b.stress; });
    if (peak > 0.8 && !sim.done) SND.creak((peak - 0.8) / 0.2);
    if (S.mode === 'run') {
      if (sim.done && S.doneAt < 0) S.doneAt = S.t;
      if (S.doneAt >= 0 && S.t - S.doneAt > 0.8) finishRun();
      refreshHud();
    }
    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 20);
  }
  function handleEvents() {
    var sim = S.sim;
    sim.events.forEach(function (e) {
      if (e.type === 'snap') {
        var b = sim.beams[e.beam], p = sim.nodes[b.a], q = sim.nodes[b.b];
        var half = Math.hypot(q.x - p.x, q.y - p.y) / 2, ang = Math.atan2(q.y - p.y, q.x - p.x);
        [0.25, 0.75].forEach(function (t, i) {
          S.debris.push({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t, len: half, mat: b.mat, rot: ang, vr: (i ? 1 : -1) * (2 + Math.random() * 3), vx: (i ? 30 : -30), vy: 0, age: 0 });
        });
        SND.snap(); S.shake = 7;
      } else if (e.type === 'float') { SND.wheee(); }
      else if (e.type === 'home') { SND.home(S.homeCount++); if (S.homeCount % 3 === 1) SND.baa(sim.sheep[e.sheep].kind === 'r'); }
      else if (e.type === 'swap') {
        SND.swap(); S.shake = 4;
        var ban = $('swapBanner'); ban.textContent = (e.to === 'up' || e.to === 'down' ? 'FLIP! ' : 'SWING! ') + ARROWS[e.to];
        show(ban, false); void ban.offsetWidth; show(ban, true);
        setTimeout(function () { show(ban, false); }, 1400);
      }
    });
    sim.events.length = 0;
  }

  function draw(dt) {
    var c = ctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(background(S.level), 0, 0);
    var sx = S.shake ? (Math.random() - 0.5) * S.shake : 0, sy = S.shake ? (Math.random() - 0.5) * S.shake : 0;
    c.setTransform(k, 0, 0, k, sx * k, sy * k);
    var g = S.sim ? S.sim.g : [0, 600];
    updateMotes(dt, g);
    c.fillStyle = 'rgba(255,255,255,.55)';
    S.motes.forEach(function (m) { c.beginPath(); c.arc(m.x, m.y, m.r, 0, Math.PI * 2); c.fill(); });
    if (S.sim) drawSim(c); else drawBuild(c);
    if (S.sim) drawDial(c, g);
    if (S.drag && S.drag.touch && S.drag.check) drawLoupe();
  }

  // a magnifier above the finger, so you can see where the beam ends
  var loupe = document.createElement('canvas');
  function drawLoupe() {
    var d = S.drag, ex = d.check.b.x, ey = d.check.b.y;
    var R = 70, zoom = 2, half = R / zoom;
    var cx = Math.max(R + 8, Math.min(W - R - 8, ex)), cy = ey - 150 < R + 8 ? ey + 150 : ey - 150;
    var sz = Math.round(R * 2 * k);
    if (loupe.width !== sz) { loupe.width = sz; loupe.height = sz; }
    var lc = loupe.getContext('2d');
    lc.setTransform(1, 0, 0, 1, 0, 0); lc.clearRect(0, 0, sz, sz);
    lc.drawImage(canvas, (ex - half) * k, (ey - half) * k, half * 2 * k, half * 2 * k, 0, 0, sz, sz);
    var c = ctx;
    c.save(); c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.closePath();
    c.fillStyle = '#dfe9ff'; c.fill();
    c.save(); c.clip(); c.drawImage(loupe, cx - R, cy - R, R * 2, R * 2); c.restore();
    c.lineWidth = 4; c.strokeStyle = '#3b4a80'; c.stroke();
    c.strokeStyle = d.check.ok ? 'rgba(40,150,60,.9)' : 'rgba(210,40,30,.9)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(cx - 12, cy); c.lineTo(cx + 12, cy); c.moveTo(cx, cy - 12); c.lineTo(cx, cy + 12); c.stroke();
    c.restore();
  }

  /* ---------- input ---------- */
  function worldPos(e) {
    var r = canvas.getBoundingClientRect();
    var x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
    return { rx: x, ry: y };
  }
  function dragTarget(ax, ay, px, py) {
    var m = M[S.mat], dx = px - ax, dy = py - ay, d = Math.hypot(dx, dy);
    // magnet: a pin or joint near the finger wins over the plain grid point
    var near = nearestNode(px, py, true);
    if (near >= 0) { var n = S.build.nodes[near]; if (Math.hypot(n.x - ax, n.y - ay) <= m.maxLen + 0.5) return { x: n.x, y: n.y }; }
    if (d <= m.maxLen) return { x: GS.snap(px), y: GS.snap(py) };
    for (var L = m.maxLen; L > 0; L -= 2) {
      var tx = GS.snap(ax + dx / d * L), ty = GS.snap(ay + dy / d * L);
      if (Math.hypot(tx - ax, ty - ay) <= m.maxLen + 0.5) return { x: tx, y: ty };
    }
    return { x: ax, y: ay };
  }
  function nearestNode(px, py, small) {
    var best = -1, bd = small ? grabRadius() * 0.6 : grabRadius();
    S.build.nodes.forEach(function (n, i) { var d = Math.hypot(n.x - px, n.y - py); if (d < bd) { bd = d; best = i; } });
    return best;
  }
  function eraseAt(p) {
    var hi = GS.beamAt(S.build, p.rx, p.ry, touchMode ? 24 : 12);
    if (hi < 0) return false;
    pushUndo(); GS.removeBeam(S.build, hi); storeBuild(); SND.erase(); refreshHud();
    return true;
  }
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  canvas.addEventListener('pointerdown', function (e) {
    SND.unlock();
    touchMode = e.pointerType === 'touch' || e.pointerType === 'pen';
    if (S.mode !== 'build') return;
    show($('intro'), false);
    var p = worldPos(e);
    if (e.button === 2 || S.erase) { eraseAt(p); return; }
    var ni = nearestNode(p.rx, p.ry);
    if (ni < 0) {
      if (GS.beamAt(S.build, p.rx, p.ry, touchMode ? 24 : 12) >= 0) { tip('To remove a beam, tap ✖ Erase, then the beam.'); return; }
      tip('Start on a red pin or a joint.'); SND.bad(); return;
    }
    var n = S.build.nodes[ni];
    if (S.ghost) {
      var nb = GS.nextBlueprint(S.level.id, S.build);
      if (nb && nb.ax === n.x && nb.ay === n.y && nb.mat !== S.mat) { S.mat = nb.mat; refreshHud(); }
    }
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* synthetic events */ }
    S.drag = { ax: n.x, ay: n.y, touch: touchMode };
    updateDrag(p);
  });
  function updateDrag(p) {
    var d = S.drag, t = dragTarget(d.ax, d.ay, p.rx, p.ry);
    d.check = GS.checkBeam(S.build, S.level, d.ax, d.ay, t.x, t.y, S.mat);
  }
  canvas.addEventListener('pointermove', function (e) {
    var p = worldPos(e); S.hover = e.pointerType === 'touch' ? null : p;
    if (S.drag) updateDrag(p);
    else if (S.mode === 'build' && e.buttons === 2) eraseAt(p);
  });
  canvas.addEventListener('pointerleave', function () { S.hover = null; });
  function endDrag() {
    if (!S.drag) return;
    var d = S.drag, chk = d.check; S.drag = null;
    if (!chk) return;
    if (chk.ok) {
      pushUndo();
      GS.addBeam(S.build, S.level, d.ax, d.ay, chk.b.x, chk.b.y, S.mat);
      storeBuild(); SND.place(S.mat); refreshHud();
      if (S.ghost && !GS.nextBlueprint(S.level.id, S.build)) tip('Bridge done! Press Go!', 4);
    } else if (chk.reason) { tip(chk.reason); SND.bad(); }
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', function () { S.drag = null; });

  window.addEventListener('keydown', function (e) {
    SND.unlock();
    var key = e.key.toLowerCase();
    if (key === 'm') { SND.toggle(); refreshMute(); return; }
    if (S.mode === 'build') {
      if (key >= '1' && key <= '3') pickMat(S.level.materials[+key - 1]);
      else if (key === 'e') { S.erase = !S.erase; refreshHud(); }
      else if ((key === 'z' && (e.ctrlKey || e.metaKey)) || key === 'u') { e.preventDefault(); undo(); }
      else if (key === ' ' || key === 'enter') { e.preventDefault(); if (!$('intro').classList.contains('hidden')) show($('intro'), false); else startRun(); }
      else if (key === 'escape') openMap();
    } else if (S.mode === 'run') {
      if (key === ' ' || key === 'escape') { e.preventDefault(); backToBuild(); }
      else if (key === 'f') { S.fast = !S.fast; refreshHud(); }
    } else if (S.mode === 'result') {
      if (key === ' ' || key === 'escape') { e.preventDefault(); backToBuild(); }
      else if (key === 'enter' && !$('resNext').disabled) $('resNext').click();
    } else if (S.mode === 'title' && (key === ' ' || key === 'enter')) $('playBtn').click();
  });

  /* ---------- buttons ---------- */
  $('playBtn').addEventListener('click', function () {
    SND.unlock();
    if (S.challenge) openLevel(S.challenge.li);
    else if (newPlayer()) openLevel(0);
    else openMap();
  });
  $('badgeBtn').addEventListener('click', openBadges);
  $('badgesBack').addEventListener('click', function () { setScreen('title'); });
  $('backTitle').addEventListener('click', function () { S.level = null; setScreen('title'); });
  $('menuBtn').addEventListener('click', openMap);
  $('eraseBtn').addEventListener('click', function () { S.erase = !S.erase; refreshHud(); if (S.erase) tip('Tap a beam to remove it.'); });
  $('undoBtn').addEventListener('click', undo);
  $('clearBtn').addEventListener('click', function () { if (!S.build.beams.length) return; pushUndo(); S.build = GS.newBuild(S.level); storeBuild(); SND.erase(); refreshHud(); tip('Cleared. Undo brings it back.'); });
  $('goBtn').addEventListener('click', startRun);
  $('editBtn').addEventListener('click', backToBuild);
  $('fastBtn').addEventListener('click', function () { S.fast = !S.fast; refreshHud(); });
  $('introOk').addEventListener('click', function () { show($('intro'), false); });
  $('resEdit').addEventListener('click', backToBuild);
  $('resShare').addEventListener('click', function () {
    var lr = S.lastRun, url = location.origin + location.pathname;
    var text = GS.shareText(S.level, S.li, lr.r, lr.c, lr.st, url), btn = $('resShare');
    function copied() { btn.textContent = '✅ Copied! Send it to a friend'; }
    if (navigator.share) navigator.share({ text: text }).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(text).then(copied, function () { window.prompt('Copy this', text); });
    else window.prompt('Copy this', text);
  });
  $('resNext').addEventListener('click', function () {
    if (S.level.daily) { openMap(); return; }
    if (S.li + 1 < GS.LEVELS.length) openLevel(S.li + 1);
  });
  Array.prototype.forEach.call(document.querySelectorAll('.muteBtn'), function (b) { b.addEventListener('click', function () { SND.unlock(); SND.toggle(); refreshMute(); }); });

  /* ---------- daily island ---------- */
  if (DR) DR.mount({
    game: 'gravityswap', title: '🌉 Gravity Swap', url: location.origin + location.pathname, after: $('playRow'), label: 'Daily Island', btnClass: 'daily',
    onPlay: function (seed, key) { SND.unlock(); S.dailyKey = key; openLevel(-1, GS.dailyLevel(seed, DR.number(key))); }
  });

  /* ---------- title pictures ---------- */
  var titleLevel = { id: 'title', sky: 'day', left: { x: 260, y: 400 }, right: { x: 340, y: 400 }, pins: [], rocks: [] };
  function titlePics() {
    [1, 2, 3].forEach(function (n) {
      var cv = $('pic' + n), c = cv.getContext('2d'), sc = cv.width / 200;
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
      c.setTransform(sc, 0, 0, sc, -200 * sc, -300 * sc);
      drawScene(c, titleLevel);
      var t = S.t;
      if (n === 1) {
        var f = Math.min(1, (t * 0.6) % 1.4);
        drawBeam(c, 260, 400, 260 + 80 * f, 400, 'plank');
        drawPin(c, 260, 400, 'start'); drawPin(c, 340, 400, 'end');
        hand(c, 260 + 80 * f, 400);
      } else if (n === 2) {
        drawBeam(c, 260, 400, 340, 400, 'plank'); drawPin(c, 260, 400, 'start'); drawPin(c, 340, 400, 'end');
        var flip = Math.sin(t * 1.6) > 0;
        drawSheep(c, 300, 400, 0, 's', t * 8, flip ? [0, -1] : [0, 1], 1.1);
        c.setTransform(sc, 0, 0, sc, 0, 0);
        c.font = 'bold 30px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillStyle = '#ffcf4a'; c.fillText(flip ? '⬇' : '⬆', 170, 30);
      } else {
        drawBeam(c, 260, 400, 340, 400, 'plank'); drawPin(c, 260, 400, 'start'); drawPin(c, 340, 400, 'end');
        var x = 260 + ((t * 30) % 110);
        drawSheep(c, Math.min(x, 380), 400, 0, 's', t * 10, [0, -1], 1.1);
        c.font = '22px sans-serif'; c.fillText('🏠', 380, 360);
      }
    });
  }
  (function titleLoop() { if (S.mode === 'title') titlePics(); setTimeout(titleLoop, 80); })();

  if (S.challenge) {
    var cl = GS.LEVELS[S.challenge.li];
    $('challengeIn').textContent = '🏆 A friend built Island ' + (S.challenge.li + 1) + ' (' + cl.name + ') for ' + S.challenge.coins + ' coins. Beat it!';
    show($('challengeIn'), true);
    $('playBtn').textContent = 'Take the challenge';
  }

  // let tools (and tests in a browser) poke at the state
  window.GSGame = { S: S, openLevel: openLevel, openMap: openMap, startRun: startRun, save: save };

  refreshMute();
  setScreen('title');
  resize();
  requestAnimationFrame(frame);
})();
