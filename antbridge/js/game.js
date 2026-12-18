/* Tiny Truss Co.: drawing, screens and input. The rules and physics live in rules.js. */
(function () {
  'use strict';
  var TT = window.TT, SND = window.SND;
  var W = TT.W, H = TT.H, GRID = TT.GRID, M = TT.MATERIALS;

  var stage = document.getElementById('stage'), canvas = document.getElementById('view'), ctx = canvas.getContext('2d');
  var scale = 1, pxr = 1;
  function $(id) { return document.getElementById(id); }
  // touch: bigger grab radius and a magnifier, since a finger covers the beam end
  var touchMode = false;
  function grabRadius() { return touchMode ? 30 : 14; }
  function show(el, on) { el.classList.toggle('hidden', !on); }

  function resize() {
    scale = Math.min(window.innerWidth / W, window.innerHeight / H);
    stage.style.transform = 'translate(-50%, -50%) scale(' + scale + ')';
    pxr = Math.min(2.5, Math.max(1, (window.devicePixelRatio || 1) * scale));
    canvas.width = Math.round(W * pxr); canvas.height = Math.round(H * pxr);
    bgCache = {};
  }
  window.addEventListener('resize', resize);

  /* ---------- save ---------- */
  var KEY = 'antbridge.v1';
  var save = { stars: {}, builds: {}, seen: {}, duels: 0 };
  try { var raw = localStorage.getItem(KEY); if (raw) { var o = JSON.parse(raw); save.stars = o.stars || {}; save.builds = o.builds || {}; save.seen = o.seen || {}; save.duels = o.duels || 0; } } catch (e) { /* fresh start */ }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* ignore */ } }
  function unlocked(i) { return i === 0 || (save.stars[TT.LEVELS[i - 1].id] || 0) > 0 || (S.challenge && S.challenge.li === i); }
  function newPlayer() { return !Object.keys(save.stars).some(function (k) { return save.stars[k] > 0; }); }

  /* ---------- state ---------- */
  var S = {
    mode: 'title', li: 0, level: null, build: null, undo: [], mat: 'twig', erase: false,
    sim: null, fast: false, drag: null, ghost: false, challenge: TT.parseChallenge(location.hash), hover: null, debris: [], bubbles: [], shake: 0, doneAt: -1, homeCount: 0, t: 0
  };

  function rnd(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* ---------- scenery ---------- */
  var PLACES = {
    sidewalk: { sky: ['#f7e2b8', '#f2c98e'], ground: '#a9a49a', ground2: '#8f8a80', top: '#c7c2b6', deep: '#2a2622', water: null },
    puddle:   { sky: ['#cfe0ea', '#a9c6d6'], ground: '#7a5a3a', ground2: '#5f4429', top: '#7aa548', deep: '#2f4a5c', water: '#5b8fb0' },
    garden:   { sky: ['#d9f0d0', '#a8d8a0'], ground: '#6b4b2e', ground2: '#52371f', top: '#5f9e3c', deep: '#263e2c', water: '#4f8a8a' },
    kitchen:  { sky: ['#f4efe6', '#e2d8c6'], ground: '#c99a62', ground2: '#a87a45', top: '#e7c48f', deep: '#3a3d44', water: '#8aa4b8' }
  };
  var bgCache = {};

  function polyPath(c, poly) { c.beginPath(); poly.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); }

  function drawScene(c, level) {
    var P = PLACES[level.place], r = rnd(level.id.length * 977 + level.left.x), i;
    var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, P.sky[0]); g.addColorStop(1, P.sky[1]);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // giant background things, to make the ants feel tiny
    c.save(); c.globalAlpha = 0.22;
    if (level.place === 'garden' || level.place === 'puddle') {
      for (i = 0; i < 26; i++) {
        var gx = r() * W, gh = 160 + r() * 260, lean = (r() - 0.5) * 80;
        c.fillStyle = r() < 0.5 ? '#3f7a2c' : '#5b9440';
        c.beginPath(); c.moveTo(gx - 10, H); c.quadraticCurveTo(gx + lean * 0.3, H - gh * 0.6, gx + lean, H - gh); c.quadraticCurveTo(gx + lean * 0.3 + 8, H - gh * 0.6, gx + 12, H); c.fill();
      }
    } else if (level.place === 'sidewalk') {
      c.fillStyle = '#8c7a5c';
      for (i = 0; i < 5; i++) { c.beginPath(); c.ellipse(r() * W, 60 + r() * 160, 60 + r() * 90, 30 + r() * 30, r(), 0, Math.PI * 2); c.fill(); } // blurry leaves far away
    } else {
      c.strokeStyle = '#9b8c74'; c.lineWidth = 3;
      for (i = 0; i <= W; i += 120) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, H); c.stroke(); }
      for (i = 0; i <= H; i += 120) { c.beginPath(); c.moveTo(0, i); c.lineTo(W, i); c.stroke(); }
    }
    c.restore();
    // the gap: water or a dark drop
    var low = Math.max(level.left.y, level.right.y);
    var dg = c.createLinearGradient(0, low, 0, H);
    dg.addColorStop(0, 'rgba(0,0,0,0)'); dg.addColorStop(1, P.deep);
    c.fillStyle = dg; c.fillRect(0, low, W, H - low);
    if (P.water) {
      c.fillStyle = P.water; c.globalAlpha = 0.85; c.fillRect(0, 540, W, 60); c.globalAlpha = 1;
      c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 2;
      for (i = 0; i < 14; i++) { var wx = r() * W; c.beginPath(); c.moveTo(wx, 552 + r() * 40); c.lineTo(wx + 20 + r() * 30, 552 + r() * 40); c.stroke(); }
    }
    // flower stalks on the silk level
    if (level.id === 'stem') {
      (level.anchors || []).forEach(function (a) {
        c.strokeStyle = '#4f8a2c'; c.lineWidth = 12; c.beginPath(); c.moveTo(a.x, H); c.lineTo(a.x, a.y + 4); c.stroke();
        c.fillStyle = '#5f9e3c'; c.beginPath(); c.ellipse(a.x + 26, 470, 30, 10, -0.4, 0, Math.PI * 2); c.fill();
        for (var k = 0; k < 6; k++) { var an = k / 6 * Math.PI * 2; c.fillStyle = a.x < 480 ? '#f07aa0' : '#f6c94a'; c.beginPath(); c.ellipse(a.x + Math.cos(an) * 26, a.y - 22 + Math.sin(an) * 26, 20, 12, an, 0, Math.PI * 2); c.fill(); }
        c.fillStyle = '#f9e07a'; c.beginPath(); c.arc(a.x, a.y - 22, 16, 0, Math.PI * 2); c.fill();
      });
    }
    // ledges and solids
    TT.solidsOf(level).forEach(function (poly, idx) {
      var top = poly.reduce(function (m, p) { return Math.min(m, p[1]); }, H);
      var isLedge = idx < 2, overhead = !isLedge && top < 300;
      c.save(); polyPath(c, poly); c.clip();
      if (overhead) {
        c.fillStyle = level.place === 'kitchen' ? '#9aa2ab' : '#7a5232'; c.fill();
        c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(0, top + 3, W, 5);
      } else if (!isLedge) {
        var pg = c.createRadialGradient(480, top + 20, 5, 480, top + 60, 120); pg.addColorStop(0, '#b9b4ab'); pg.addColorStop(1, '#6e6a63');
        c.fillStyle = pg; c.fillRect(0, 0, W, H);
      } else {
        c.fillStyle = P.ground; c.fillRect(0, 0, W, H);
        for (var s = 0; s < 260; s++) { c.fillStyle = r() < 0.5 ? P.ground2 : 'rgba(255,255,255,.12)'; c.fillRect(r() * W, top + r() * (H - top), 2 + r() * 4, 2 + r() * 3); }
        if (level.place === 'kitchen') { c.fillStyle = 'rgba(90,60,30,.25)'; for (var k2 = top + 14; k2 < H; k2 += 22) c.fillRect(0, k2, W, 2); }
        c.fillStyle = P.top; c.fillRect(0, top, W, 7);
        if (level.place === 'garden' || level.place === 'puddle') {
          c.strokeStyle = P.top; c.lineWidth = 2;
          for (var b = 0; b < 120; b++) { var bx = r() * W; c.beginPath(); c.moveTo(bx, top + 3); c.lineTo(bx + (r() - 0.5) * 6, top - 4 - r() * 8); c.stroke(); }
        }
      }
      c.restore();
    });
    // nest and sugar
    var nx = TT.nestX(level), gx2 = TT.goalX(level), ly = level.left.y, ry = level.right.y;
    c.fillStyle = '#8c6a44'; c.beginPath(); c.ellipse(nx, ly + 2, 34, 16, 0, Math.PI, 0); c.fill();
    c.fillStyle = '#2a1a10'; c.beginPath(); c.ellipse(nx, ly - 1, 9, 5, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fffdf6'; c.strokeStyle = '#c9c2b2'; c.lineWidth = 1.5;
    c.fillRect(gx2 - 8, ry - 30, 30, 30); c.strokeRect(gx2 - 8, ry - 30, 30, 30);
    c.fillStyle = '#ece6d8'; c.beginPath(); c.moveTo(gx2 - 8, ry - 30); c.lineTo(gx2 + 2, ry - 38); c.lineTo(gx2 + 32, ry - 38); c.lineTo(gx2 + 22, ry - 30); c.fill(); c.stroke();
    c.fillStyle = 'rgba(200,190,170,.6)'; for (i = 0; i < 12; i++) c.fillRect(gx2 - 6 + r() * 26, ry - 28 + r() * 26, 2, 2);
  }

  function background(level) {
    var key = level.id + '@' + pxr;
    if (!bgCache[key]) {
      var off = document.createElement('canvas'); off.width = Math.round(W * pxr); off.height = Math.round(H * pxr);
      var c = off.getContext('2d'); c.setTransform(pxr, 0, 0, pxr, 0, 0); drawScene(c, level);
      bgCache[key] = off;
    }
    return bgCache[key];
  }

  /* ---------- ants ---------- */
  function drawAnt(c, x, y, ang, kind, phase, s) {
    s = s || 1;
    c.save(); c.translate(x, y); c.rotate(ang); c.scale(s, s);
    var leg = Math.sin(phase) * 2.2;
    if (kind === 'b') {
      c.strokeStyle = '#1b2a1a'; c.lineWidth = 1.4;
      for (var i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * 6, -4); c.lineTo(i * 6 + (i % 2 ? leg : -leg), 2); c.stroke(); }
      c.fillStyle = '#2f5a3a'; c.beginPath(); c.ellipse(-1, -9, 12, 7.5, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#173022'; c.beginPath(); c.moveTo(-12, -9); c.lineTo(10, -9); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(-3, -13, 6, 2, -0.2, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#1d2b1e'; c.beginPath(); c.arc(12, -7, 4, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#1d2b1e'; c.beginPath(); c.moveTo(15, -9); c.lineTo(19, -14); c.stroke();
      c.restore(); return;
    }
    c.strokeStyle = '#2b1a12'; c.lineWidth = 1;
    for (var k = -1; k <= 1; k++) {
      var off = k % 2 ? leg : -leg;
      c.beginPath(); c.moveTo(k * 2.5, -4); c.lineTo(k * 4 + off, 0); c.stroke();
    }
    c.fillStyle = '#2b1a12';
    c.beginPath(); c.ellipse(-5, -5, 4.2, 3, -0.15, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.ellipse(0, -4.5, 2.4, 1.8, 0, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(4.2, -5.5, 2.3, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.moveTo(5, -7); c.quadraticCurveTo(7, -11, 9, -10); c.stroke();
    if (kind === 'c') { c.fillStyle = '#f1d9a0'; c.strokeStyle = '#b8935a'; c.beginPath(); c.rect(-4, -13, 7, 5); c.fill(); c.stroke(); }
    if (kind === 'hat') { c.fillStyle = '#f2b33d'; c.beginPath(); c.arc(4.2, -7, 2.8, Math.PI, 0); c.fill(); c.fillRect(1, -7.2, 7, 1); }
    c.restore();
  }

  function drawForeman() {
    var c = $('foremanPic').getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 90, 90);
    c.translate(42, 62); drawAnt(c, 0, 0, 0, 'hat', 0.6, 5);
  }

  /* ---------- drawing the bridge ---------- */
  function beamStyle(mat, stress, broken) {
    var m = M[mat];
    var col = m.color;
    if (stress !== undefined && stress > 0.45) {
      var k = Math.min(1, (stress - 0.45) / 0.5);
      col = 'rgb(' + Math.round(200 + 55 * k) + ',' + Math.round(170 * (1 - k)) + ',' + Math.round(60 * (1 - k)) + ')';
    }
    return { col: col, w: mat === 'twig' ? 6 : mat === 'needle' ? 3.2 : 1.6 };
  }
  function drawBeam(c, ax, ay, bx, by, mat, stress, alpha) {
    var st = beamStyle(mat, stress);
    c.globalAlpha = alpha === undefined ? 1 : alpha;
    if (mat === 'twig') {
      c.strokeStyle = '#4a2f15'; c.lineWidth = st.w + 2; c.lineCap = 'round';
      c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
    }
    c.strokeStyle = st.col; c.lineWidth = st.w; c.lineCap = 'round';
    c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
    if (mat === 'twig') { // bark lines
      c.strokeStyle = 'rgba(255,230,190,.35)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(ax, ay - 1); c.lineTo(bx, by - 1); c.stroke();
    }
    c.globalAlpha = 1;
  }
  function drawPin(c, x, y, role) {
    c.fillStyle = role ? '#d8342b' : '#c43a2f'; c.strokeStyle = '#6b1410'; c.lineWidth = 1.5;
    c.beginPath(); c.arc(x, y, 6, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(x - 2, y - 2, 2, 0, Math.PI * 2); c.fill();
  }
  function drawJoint(c, x, y) {
    c.fillStyle = '#e9d8b4'; c.strokeStyle = '#5a4128'; c.lineWidth = 1.5;
    c.beginPath(); c.arc(x, y, 3.6, 0, Math.PI * 2); c.fill(); c.stroke();
  }

  function drawBuild(c) {
    var b = S.build, lv = S.level;
    // grid of build points
    c.fillStyle = 'rgba(60,40,20,.18)';
    for (var gx = 0; gx <= W; gx += GRID) for (var gy = GRID * 3; gy < H - GRID; gy += GRID) {
      if (!TT.insideSolid(lv, gx, gy)) c.fillRect(gx - 1, gy - 1, 2, 2);
    }
    b.beams.forEach(function (bm) { var p = b.nodes[bm.a], q = b.nodes[bm.b]; drawBeam(c, p.x, p.y, q.x, q.y, bm.mat); });
    if (S.erase && S.hover) {
      var hi = TT.beamAt(b, S.hover.rx, S.hover.ry, 10);
      if (hi >= 0) { var bm2 = b.beams[hi], p2 = b.nodes[bm2.a], q2 = b.nodes[bm2.b]; c.strokeStyle = 'rgba(220,40,30,.8)'; c.lineWidth = 10; c.lineCap = 'round'; c.beginPath(); c.moveTo(p2.x, p2.y); c.lineTo(q2.x, q2.y); c.stroke(); }
    }
    if (S.ghost) drawGhost(c);
    b.nodes.forEach(function (n) { if (n.fixed) drawPin(c, n.x, n.y, n.role); else drawJoint(c, n.x, n.y); });
    if (S.ghost && !S.drag) drawGhostHand(c);
    // drag preview
    if (S.drag) {
      var d = S.drag, chk = d.check;
      drawBeam(c, d.ax, d.ay, chk.b.x, chk.b.y, S.mat, undefined, 0.75);
      if (!chk.ok) { c.strokeStyle = 'rgba(220,40,30,.9)'; c.lineWidth = 2; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(d.ax, d.ay); c.lineTo(chk.b.x, chk.b.y); c.stroke(); c.setLineDash([]); }
      var lbl = Math.round(chk.len) + ' px  ' + Math.max(0, Math.round(chk.cost)) + ' crumbs';
      label(c, (d.ax + chk.b.x) / 2, (d.ay + chk.b.y) / 2 - 14, lbl, chk.ok ? '#2f2a22' : '#b3261e');
      c.strokeStyle = chk.ok ? '#2f2a22' : '#b3261e'; c.lineWidth = 1.5; c.beginPath(); c.arc(chk.b.x, chk.b.y, 6, 0, Math.PI * 2); c.stroke();
    } else if (S.hover && !S.erase) {
      var hx = S.hover.x, hy = S.hover.y, on = TT.findNode(b, hx, hy) >= 0;
      c.strokeStyle = on ? 'rgba(40,120,40,.9)' : 'rgba(60,40,20,.35)'; c.lineWidth = 2;
      c.beginPath(); c.arc(hx, hy, on ? 9 : 5, 0, Math.PI * 2); c.stroke();
    }
  }
  /* The blueprint: dotted beams to trace on the first jobs, and a hand that shows the next drag. */
  function drawGhost(c) {
    var bp = TT.BLUEPRINTS[S.level.id], next = TT.nextBlueprint(S.level.id, S.build);
    c.save(); c.lineCap = 'round';
    bp.forEach(function (sg, i) {
      if (TT.hasBeamAt(S.build, sg[1], sg[2], sg[3], sg[4])) return;
      var isNext = next && next.i === i, pulse = 0.5 + 0.5 * Math.sin(S.t * 5);
      var w = sg[0] === 'twig' ? 7 : 4;
      c.setLineDash(sg[0] === 'twig' ? [10, 8] : [6, 7]); c.lineDashOffset = -S.t * 18;
      c.globalAlpha = isNext ? 0.5 + 0.4 * pulse : 0.4;
      c.strokeStyle = 'rgba(255,250,235,.9)'; c.lineWidth = w + 3;
      c.beginPath(); c.moveTo(sg[1], sg[2]); c.lineTo(sg[3], sg[4]); c.stroke();
      c.strokeStyle = M[sg[0]].color; c.lineWidth = w;
      c.beginPath(); c.moveTo(sg[1], sg[2]); c.lineTo(sg[3], sg[4]); c.stroke();
    });
    c.restore();
  }
  function drawGhostHand(c) {
    var n = TT.nextBlueprint(S.level.id, S.build);
    if (!n || n.stuck) return;
    var cyc = (S.t % 2.2) / 2.2, k = Math.min(1, Math.max(0, (cyc - 0.15) / 0.6)), e = k * k * (3 - 2 * k);
    var x = n.ax + (n.bx - n.ax) * e, y = n.ay + (n.by - n.ay) * e;
    c.save();
    c.globalAlpha = cyc > 0.9 ? (1 - cyc) * 10 : 1;
    c.fillStyle = 'rgba(255,216,107,.55)'; c.beginPath(); c.arc(n.ax, n.ay, 11 + 4 * Math.sin(S.t * 6), 0, Math.PI * 2); c.fill();
    c.font = '44px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'top';
    c.fillText('👆', x + 4, y + 2);
    c.restore();
  }
  function label(c, x, y, text, col) {
    c.font = 'bold 12px Trebuchet MS, sans-serif'; var w = c.measureText(text).width + 12;
    c.fillStyle = 'rgba(255,246,223,.92)'; roundRect(c, x - w / 2, y - 10, w, 19, 8); c.fill();
    c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x, y);
  }
  function roundRect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

  function drawSim(c) {
    var sim = S.sim, alive = sim.nodes.map(function () { return false; });
    sim.beams.forEach(function (bm) {
      if (bm.broken) return;
      alive[bm.a] = alive[bm.b] = true;
      var p = sim.nodes[bm.a], q = sim.nodes[bm.b];
      drawBeam(c, p.x, p.y, q.x, q.y, bm.mat, bm.stress);
    });
    S.debris.forEach(function (d) {
      c.save(); c.translate(d.x, d.y); c.rotate(d.rot);
      drawBeam(c, -d.len / 2, 0, d.len / 2, 0, d.mat, undefined, Math.max(0, 1 - d.age / 3));
      c.restore();
    });
    sim.nodes.forEach(function (n, i) { if (n.fixed && !n.gone) drawPin(c, n.x, n.y, n.role); else if (alive[i]) drawJoint(c, n.x, n.y); });
    sim.ants.forEach(function (a) {
      if (a.state === 'home' || a.state === 'lost') return;
      var p = TT.antPos(sim, a), phase = S.t * 18 + a.id * 1.7;
      if (a.state === 'fall') {
        var sway = Math.sin(S.t * 3 + a.id) * 0.35;
        c.save(); c.translate(p.x, p.y); c.rotate(sway);
        c.strokeStyle = 'rgba(60,40,20,.6)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-9, -24); c.lineTo(0, -6); c.lineTo(9, -24); c.stroke();
        c.fillStyle = '#6fa03a'; c.beginPath(); c.ellipse(0, -27, 13, 5, 0, Math.PI, 0); c.fill();
        c.strokeStyle = '#3f6a1e'; c.beginPath(); c.moveTo(-12, -27); c.lineTo(12, -27); c.stroke();
        drawAnt(c, 0, 0, -Math.PI / 2 + 0.3, a.kind, phase * 0.4, a.kind === 'b' ? 1.1 : 1.35);
        c.restore();
        return;
      }
      var ang = a.state === 'beam' ? p.ang : 0;
      var wiggle = a.state === 'wait' ? Math.sin(S.t * 6 + a.id) * 0.08 : 0;
      drawAnt(c, p.x, p.y, ang + wiggle, a.kind, a.state === 'wait' ? 0 : phase, 1.35);
    });
    S.bubbles.forEach(function (bb) {
      var a = sim.ants[bb.ant], p = a ? TT.antPos(sim, a) : bb;
      var x = p.x, y = p.y - (a && a.state === 'fall' ? 44 : 22);
      c.globalAlpha = Math.min(1, (bb.life) * 2);
      label(c, x, y, bb.text, '#2f2a22');
      c.globalAlpha = 1;
    });
  }

  /* ---------- quips ---------- */
  var QUIPS = {
    cross: ['Is this up to code?', 'Don\'t look down.', 'Sugar!', 'Single file!', 'Tiny steps.', 'Wheee!', 'Who built this?', 'Smells like sugar.'],
    fall: ['Wheee!', 'I meant to do that.', 'Parachute time!', 'Scenic route!', 'Tell the queen...', 'Not again!'],
    steep: ['Too steep!', 'Whoa, slippery!'],
    wait: ['Uh, boss?', 'Where\'s the bridge?', '...', 'We wait.'],
    home: ['Sugar!', 'Made it!', 'Five stars.', 'Again!']
  };
  function quip(kind, ant, chance) {
    if (Math.random() > chance) return;
    if (S.bubbles.some(function (b) { return b.ant === ant.id; })) return;
    var list = QUIPS[kind]; S.bubbles.push({ ant: ant.id, text: list[Math.floor(Math.random() * list.length)], life: 2.2, x: ant.x, y: ant.y });
  }

  /* ---------- HUD ---------- */
  var tipTimer = 0;
  function tip(text, secs) { $('tip').textContent = text || ''; tipTimer = secs || 3; }

  function buildMatButtons() {
    var box = $('mats'); box.innerHTML = '';
    S.level.materials.forEach(function (id, i) {
      var m = M[id], btn = document.createElement('button');
      btn.className = 'mat'; btn.dataset.mat = id; btn.title = m.blurb + ' Max ' + m.maxLen + ' px.';
      btn.innerHTML = '<i style="background:' + m.color + (id === 'silk' ? ';outline:1px solid #8a9aa8' : '') + '"></i>' + m.name + ' <kbd>' + (i + 1) + '</kbd>';
      btn.addEventListener('click', function () { pickMat(id); });
      box.appendChild(btn);
    });
  }
  function pickMat(id) {
    if (S.level.materials.indexOf(id) < 0) return;
    S.mat = id; S.erase = false; refreshHud();
    tip(M[id].name + ': ' + M[id].blurb, 2.5);
  }
  function refreshHud() {
    var lv = S.level, c = TT.cost(S.build);
    $('lvlName').textContent = (S.li + 1) + '. ' + lv.name;
    $('lvlInfo').textContent = lv.ants.length + ' travellers, ' + lv.need + ' must arrive' + (lv.ants.indexOf('b') >= 0 ? ' (beetle too)' : '');
    $('crumbs').textContent = c + ' / ' + lv.budget + ' crumbs';
    $('crumbs').classList.toggle('over', c > lv.par);
    $('par').textContent = 'Third star at ' + lv.par + ' or less';
    Array.prototype.forEach.call(document.querySelectorAll('.mat'), function (b) { b.classList.toggle('on', !S.erase && b.dataset.mat === S.mat); });
    $('eraseBtn').classList.toggle('on', S.erase);
    var nb = S.ghost && S.mode === 'build' ? TT.nextBlueprint(lv.id, S.build) : null;
    Array.prototype.forEach.call(document.querySelectorAll('.mat'), function (b) { b.classList.toggle('nudge', !!nb && !S.erase && b.dataset.mat === nb.mat && S.mat !== nb.mat); });
    $('goBtn').classList.toggle('nudge', S.ghost && !nb && S.build.beams.length > 0);
    var ch = S.challenge && S.challenge.level === lv.id ? S.challenge : null;
    show($('challengeTag'), !!ch);
    if (ch) $('challengeTag').textContent = '🏆 Beat ' + ch.crumbs + ' crumbs';
    show($('touchHelp'), !S.ghost);
    $('undoBtn').disabled = !S.undo.length;
    var building = S.mode === 'build';
    show($('buildBar'), building); show($('runBar'), !building);
    $('fastBtn').classList.toggle('on', S.fast);
    if (S.sim) {
      var r = TT.result(S.sim);
      $('tally').textContent = r.home + ' of ' + r.total + ' home' + (r.lost ? ', ' + r.lost + ' parachuted' : '') + (r.waiting ? ', ' + r.waiting + ' waiting' : '');
    }
  }
  function refreshMute() { Array.prototype.forEach.call(document.querySelectorAll('.muteBtn'), function (b) { b.classList.toggle('off', SND.isMuted()); }); }

  /* ---------- screens ---------- */
  function setScreen(name) {
    S.mode = name;
    show($('title'), name === 'title'); show($('levels'), name === 'levels');
    show($('hud'), name === 'build' || name === 'run' || name === 'result');
    show($('result'), name === 'result');
    if (name !== 'build') show($('intro'), false);
  }
  function openLevels() {
    var grid = $('levelGrid'); grid.innerHTML = ''; var total = 0;
    TT.LEVELS.forEach(function (lv, i) {
      var st = save.stars[lv.id] || 0; total += st;
      var card = document.createElement('button'); card.className = 'job' + (unlocked(i) ? '' : ' locked');
      var cv = document.createElement('canvas'); cv.width = 280; cv.height = 152;
      var c = cv.getContext('2d'), ts = 280 / W; c.setTransform(ts, 0, 0, ts, 0, -(H * ts - 152) / 2 - 10); drawScene(c, lv);
      card.appendChild(cv);
      card.insertAdjacentHTML('beforeend', '<b>' + (i + 1) + '. ' + lv.name + '</b><span class="st">' + '★'.repeat(st) + '<i>' + '★'.repeat(3 - st) + '</i></span><small>' + lv.ants.length + ' travellers</small>');
      if (unlocked(i)) card.addEventListener('click', function () { SND.unlock(); openLevel(i); });
      grid.appendChild(card);
    });
    $('starTotal').textContent = total + ' / ' + TT.LEVELS.length * 3 + ' ★' + (save.duels ? '  ·  🏆 ' + save.duels + ' friend challenge' + (save.duels > 1 ? 's' : '') + ' won' : '');
    setScreen('levels');
  }
  function openLevel(i) {
    S.li = i; S.level = TT.LEVELS[i];
    S.build = save.builds[S.level.id] ? TT.deserialize(S.level, save.builds[S.level.id]) : TT.newBuild(S.level);
    S.undo = []; S.mat = S.level.materials[0]; S.erase = false; S.sim = null; S.fast = false;
    S.ghost = !!TT.BLUEPRINTS[S.level.id] && !(save.stars[S.level.id] > 0);
    buildMatButtons(); setScreen('build'); refreshHud();
    $('introTitle').textContent = 'Job ' + (i + 1) + ': ' + S.level.name;
    $('introText').textContent = S.ghost ? 'Follow the dotted lines.' : S.level.intro;
    $('introPics').innerHTML = introPics(S.level);
    if (S.ghost && i === 0) { tip('Drag from the red pin to the other red pin', 6); return; } // the hand shows it, no card
    show($('intro'), true); drawForeman();
  }
  function introPics(lv) {
    var kinds = { a: 0, c: 0, b: 0 }, out = [];
    lv.ants.forEach(function (k) { kinds[k]++; });
    out.push('<span>🐜 × ' + lv.ants.length + '</span>');
    if (kinds.c) out.push('<span>🍞 ' + kinds.c + ' carry crumbs</span>');
    if (kinds.b) out.push('<span>🪲 beetle</span>');
    lv.materials.forEach(function (id) { out.push('<span><i style="background:' + M[id].color + (id === 'silk' ? ';outline:1px solid #8a9aa8' : '') + '"></i>' + M[id].name + '</span>'); });
    out.push('<span>⭐ ≤ ' + lv.par + ' crumbs</span>');
    return out.join('');
  }
  function storeBuild() { save.builds[S.level.id] = TT.serialize(S.build); persist(); }
  function pushUndo() { S.undo.push(TT.serialize(S.build)); if (S.undo.length > 80) S.undo.shift(); }
  function undo() {
    if (S.mode !== 'build' || !S.undo.length) return;
    S.build = TT.deserialize(S.level, S.undo.pop()); storeBuild(); SND.erase(); refreshHud();
  }

  function startRun() {
    if (S.mode !== 'build') return;
    show($('intro'), false);
    S.sim = TT.createSim(S.level, S.build); S.debris = []; S.bubbles = []; S.doneAt = -1; S.homeCount = 0;
    S.mode = 'run'; S.drag = null; SND.go(); refreshHud(); tip('');
  }
  function backToBuild() {
    S.sim = null; S.debris = []; S.bubbles = []; setScreen('build'); refreshHud();
  }
  function finishRun() {
    var lv = S.level, r = TT.result(S.sim), c = TT.cost(S.build), st = TT.stars(lv, r, c);
    if (st > (save.stars[lv.id] || 0)) save.stars[lv.id] = st;
    persist();
    if (window.Leaderboard) Leaderboard.poll();
    if (window.Mailbox) Mailbox.finished(); // play count: a test run ended
    $('resTitle').textContent = r.pass ? (st === 3 ? 'Perfect bridge!' : 'Bridge open!') : 'Back to the drawing board';
    $('resStars').innerHTML = '★'.repeat(st) + '<i>' + '★'.repeat(3 - st) + '</i>';
    var lines = [r.home + ' of ' + r.total + ' made it to the sugar.'];
    if (!r.pass) {
      if (r.waiting && r.home === 0) lines.push('They waited at the edge. Connect a twig road to the red pin by the nest.');
      else if (!r.beetleHome) lines.push('The beetle did not make it and is filing a complaint.');
      else lines.push('You need ' + lv.need + '. Look for the beams that turned red.');
    } else {
      if (r.home < r.total) lines.push('Get everyone across for the second star.');
      if (c > lv.par) lines.push('You spent ' + c + ' crumbs. Build it for ' + lv.par + ' or less for the third star.');
      else lines.push('Only ' + c + ' crumbs. The accountant ant is weeping with joy.');
    }
    $('resText').textContent = lines.join(' ');
    var ch = S.challenge && S.challenge.level === lv.id ? S.challenge : null, rc = $('resChallenge');
    rc.className = ''; show(rc, !!ch);
    if (ch) {
      var v = TT.challengeVerdict(ch, r, c);
      if (v === 'won') { rc.textContent = '🏆 You beat your friend! ' + c + ' crumbs vs ' + ch.crumbs + '.'; rc.className = 'won'; save.duels++; S.challenge = null; persist(); history.replaceState(null, '', location.pathname + location.search); }
      else if (v === 'tie') rc.textContent = '🤝 A tie: ' + c + ' crumbs each. One crumb less wins!';
      else if (v === 'lost') rc.textContent = '🏆 Your friend did it for ' + ch.crumbs + '. You spent ' + c + '. Try cheaper!';
      else rc.textContent = '🏆 Your friend did it for ' + ch.crumbs + ' crumbs. Keep going!';
    }
    show($('resShare'), r.pass);
    $('resShare').textContent = '📨 Challenge a friend';
    S.lastRun = { r: r, c: c, st: st };
    var hasNext = S.li + 1 < TT.LEVELS.length;
    $('resNext').disabled = !(r.pass || unlocked(S.li + 1)) || !hasNext;
    $('resNext').textContent = hasNext ? 'Next job' : 'All jobs done!';
    if (r.pass) SND.win(); else SND.lose();
    S.mode = 'result'; show($('result'), true);
  }

  /* ---------- the loop ---------- */
  var last = 0;
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; S.t += dt;
    if (tipTimer > 0) { tipTimer -= dt; if (tipTimer <= 0) $('tip').textContent = ''; }
    if (S.sim && (S.mode === 'run' || S.mode === 'result')) tickSim(dt);
    draw();
    requestAnimationFrame(frame);
  }
  var simAcc = 0;
  function tickSim(dt) {
    var sim = S.sim;
    simAcc += dt * (S.fast ? 3 : 1);
    var steps = 0;
    while (simAcc >= TT.DT && steps < 8) {
      simAcc -= TT.DT; steps++;
      if (!sim.done) { TT.step(sim, TT.DT); handleEvents(); }
    }
    // debris and bubbles always move
    S.debris.forEach(function (d) { d.vy += 500 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.rot += d.vr * dt; d.age += dt; });
    S.debris = S.debris.filter(function (d) { return d.y < H + 60; });
    S.bubbles.forEach(function (b) { b.life -= dt; }); S.bubbles = S.bubbles.filter(function (b) { return b.life > 0; });
    var peak = 0; sim.beams.forEach(function (b) { if (!b.broken && b.stress > peak) peak = b.stress; });
    if (peak > 0.8 && !sim.done) SND.creak((peak - 0.8) / 0.2);
    if (S.mode === 'run') {
      sim.ants.forEach(function (a) {
        if (a.state === 'beam') quip('cross', a, 0.0008);
        else if (a.state === 'wait' && a.waited > 0.6) quip('wait', a, 0.01);
      });
      if (sim.done && S.doneAt < 0) S.doneAt = S.t;
      if (S.doneAt >= 0 && S.t - S.doneAt > 1.0) finishRun();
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
        [0.25, 0.75].forEach(function (t, k) {
          S.debris.push({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t, len: half, mat: b.mat, rot: ang, vr: (k ? 1 : -1) * (2 + Math.random() * 3), vx: (k ? 30 : -30), vy: -60, age: 0 });
        });
        SND.snap(); S.shake = 6;
      } else if (e.type === 'fall') {
        var a = sim.ants[e.ant]; SND.wheee(); quip(e.why === 'steep' ? 'steep' : 'fall', a, 0.7);
      } else if (e.type === 'home') {
        SND.home(S.homeCount++); quip('home', sim.ants[e.ant], 0.25);
      }
    });
    sim.events.length = 0;
  }

  function draw() {
    ctx.setTransform(pxr, 0, 0, pxr, 0, 0);
    if (!S.level) {
      ctx.drawImage(background(TT.LEVELS[4]), 0, 0, W, H);
      // a little parade on the title screen
      for (var i = 0; i < 9; i++) {
        var x = ((S.t * 40 + i * 70) % (W + 140)) - 70;
        drawAnt(ctx, x, 360, 0, i % 3 === 2 ? 'c' : 'a', S.t * 18 + i, 1.4);
      }
      return;
    }
    ctx.save();
    if (S.shake > 0) ctx.translate((Math.random() - 0.5) * S.shake, (Math.random() - 0.5) * S.shake);
    ctx.drawImage(background(S.level), 0, 0, W, H);
    if (S.mode === 'build') drawBuild(ctx); else if (S.sim) drawSim(ctx);
    ctx.restore();
    if (S.mode === 'build' && S.drag && S.drag.touch && S.drag.check) drawLoupe();
  }

  /* A round magnifier in the top corner away from the finger, showing the beam's end. */
  var loupe = document.createElement('canvas');
  function drawLoupe() {
    var d = S.drag, ex = d.check.b.x, ey = d.check.b.y;
    var R = 78, zoom = 2.2, half = R / zoom;
    var left = (d.fx != null ? d.fx : ex) > W / 2;
    var cx = left ? R + 14 : W - R - 14, cy = R + 64;
    var sz = Math.round(R * 2 * pxr);
    if (loupe.width !== sz) { loupe.width = sz; loupe.height = sz; }
    var lc = loupe.getContext('2d');
    lc.setTransform(1, 0, 0, 1, 0, 0);
    lc.clearRect(0, 0, sz, sz);
    lc.drawImage(canvas, (ex - half) * pxr, (ey - half) * pxr, half * 2 * pxr, half * 2 * pxr, 0, 0, sz, sz);
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.closePath();
    ctx.fillStyle = '#e9dcc0'; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.drawImage(loupe, cx - R, cy - R, R * 2, R * 2);
    ctx.restore();
    ctx.lineWidth = 4; ctx.strokeStyle = '#6d5434'; ctx.stroke();
    ctx.strokeStyle = d.check.ok ? 'rgba(40,110,40,.9)' : 'rgba(200,40,30,.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx - 12, cy); ctx.lineTo(cx + 12, cy); ctx.moveTo(cx, cy - 12); ctx.lineTo(cx, cy + 12); ctx.stroke();
    ctx.restore();
  }

  /* ---------- input ---------- */
  function worldPos(e) {
    var r = canvas.getBoundingClientRect();
    var x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
    return { rx: x, ry: y, x: TT.snap(x), y: TT.snap(y) };
  }
  // the grid point the drag should end on: snapped, and pulled back inside the material's reach
  function dragTarget(ax, ay, px, py) {
    var m = M[S.mat], dx = px - ax, dy = py - ay, d = Math.hypot(dx, dy);
    if (d <= m.maxLen) return { x: TT.snap(px), y: TT.snap(py) };
    for (var L = m.maxLen; L > 0; L -= 2) {
      var tx = TT.snap(ax + dx / d * L), ty = TT.snap(ay + dy / d * L);
      if (Math.hypot(tx - ax, ty - ay) <= m.maxLen + 0.5) return { x: tx, y: ty };
    }
    return { x: ax, y: ay };
  }
  function nearestNode(px, py) {
    var best = -1, bd = grabRadius();
    S.build.nodes.forEach(function (n, i) { var d = Math.hypot(n.x - px, n.y - py); if (d < bd) { bd = d; best = i; } });
    return best;
  }
  function eraseAt(p) {
    var hi = TT.beamAt(S.build, p.rx, p.ry, touchMode ? 22 : 10);
    if (hi < 0) return false;
    pushUndo(); TT.removeBeam(S.build, hi); storeBuild(); SND.erase(); refreshHud();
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
      // a tap on a beam (finger, no erase mode) offers to remove it
      if (touchMode && TT.beamAt(S.build, p.rx, p.ry, 22) >= 0) { tip('To remove a beam, tap ✖ Erase, then the beam.'); return; }
      tip('Start a beam on a red pin or a joint.'); SND.bad(); return;
    }
    var n = S.build.nodes[ni];
    if (S.ghost) {
      var nb = TT.nextBlueprint(S.level.id, S.build);
      if (nb && nb.ax === n.x && nb.ay === n.y && nb.mat !== S.mat) { S.mat = nb.mat; refreshHud(); tip(M[nb.mat].name + ' picked for you', 2); }
    }
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* synthetic events */ }
    S.drag = { ax: n.x, ay: n.y, touch: touchMode };
    updateDrag(p);
  });
  function updateDrag(p) {
    var d = S.drag, t = dragTarget(d.ax, d.ay, p.rx, p.ry);
    d.check = TT.checkBeam(S.build, S.level, d.ax, d.ay, t.x, t.y, S.mat);
  }
  canvas.addEventListener('pointermove', function (e) {
    var p = worldPos(e); S.hover = e.pointerType === 'touch' ? null : p;
    if (S.drag) S.drag.fx = p.rx;
    if (S.drag) updateDrag(p);
    if (S.mode === 'build' && e.buttons === 2) eraseAt(p);
  });
  canvas.addEventListener('pointerleave', function () { S.hover = null; });
  canvas.addEventListener('pointerup', function () {
    if (!S.drag) return;
    var d = S.drag, chk = d.check; S.drag = null;
    if (!chk) return;
    if (chk.ok) {
      pushUndo();
      TT.addBeam(S.build, S.level, d.ax, d.ay, chk.b.x, chk.b.y, S.mat);
      storeBuild(); SND.place(S.mat); refreshHud();
      if (S.ghost && !TT.nextBlueprint(S.level.id, S.build)) tip('Bridge done! Press Go!', 4);
    } else if (chk.reason) { tip(chk.reason); SND.bad(); }
  });

  window.addEventListener('keydown', function (e) {
    SND.unlock();
    var k = e.key.toLowerCase();
    if (k === 'm') { SND.toggle(); refreshMute(); return; }
    if (S.mode === 'build') {
      if (k >= '1' && k <= '3') pickMat(S.level.materials[+k - 1]);
      else if (k === 'e') { S.erase = !S.erase; refreshHud(); }
      else if ((k === 'z' && (e.ctrlKey || e.metaKey)) || k === 'u') { e.preventDefault(); undo(); }
      else if (k === ' ' || k === 'enter') { e.preventDefault(); startRun(); }
      else if (k === 'escape') openLevels();
    } else if (S.mode === 'run') {
      if (k === ' ' || k === 'escape') { e.preventDefault(); backToBuild(); }
      else if (k === 'f') { S.fast = !S.fast; refreshHud(); }
    } else if (S.mode === 'result') {
      if (k === ' ' || k === 'escape') { e.preventDefault(); backToBuild(); }
      else if (k === 'enter' && !$('resNext').disabled) $('resNext').click();
    } else if (S.mode === 'title' && (k === ' ' || k === 'enter')) $('playBtn').click();
  });

  /* ---------- buttons ---------- */
  $('playBtn').addEventListener('click', function () {
    SND.unlock();
    if (S.challenge) openLevel(S.challenge.li);
    else if (newPlayer()) openLevel(0);
    else openLevels();
  });
  $('backTitle').addEventListener('click', function () { S.level = null; setScreen('title'); });
  $('menuBtn').addEventListener('click', function () { S.sim = null; openLevels(); });
  $('eraseBtn').addEventListener('click', function () { S.erase = !S.erase; refreshHud(); if (S.erase) tip(window.PHONE && PHONE.is ? 'Tap a beam to remove it.' : 'Click a beam to remove it. Right-click works too.'); });
  $('undoBtn').addEventListener('click', undo);
  $('clearBtn').addEventListener('click', function () { if (!S.build.beams.length) return; pushUndo(); S.build = TT.newBuild(S.level); storeBuild(); SND.erase(); refreshHud(); tip('Cleared. Undo brings it back.'); });
  $('goBtn').addEventListener('click', startRun);
  $('editBtn').addEventListener('click', backToBuild);
  $('fastBtn').addEventListener('click', function () { S.fast = !S.fast; refreshHud(); });
  $('introOk').addEventListener('click', function () { show($('intro'), false); });
  $('resEdit').addEventListener('click', backToBuild);
  $('resShare').addEventListener('click', function () {
    var L = S.lastRun; if (!L) return;
    var url = location.origin + location.pathname;
    var text = TT.shareText(S.level, S.li, L.r, L.c, L.st, url), btn = this;
    function copied() { btn.textContent = '✅ Link copied, send it to a friend!'; }
    if (navigator.share) navigator.share({ text: text }).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(text).then(copied, function () { window.prompt('Copy this', text); });
    else window.prompt('Copy this', text);
  });
  $('resNext').addEventListener('click', function () { if (S.li + 1 < TT.LEVELS.length) openLevel(S.li + 1); });
  Array.prototype.forEach.call(document.querySelectorAll('.muteBtn'), function (b) { b.addEventListener('click', function () { SND.unlock(); SND.toggle(); refreshMute(); }); });

  /* the three little pictures on the title card */
  function titlePics() {
    var lv = TT.LEVELS[0], pics = [$('pic1'), $('pic2'), $('pic3')];
    pics.forEach(function (cv, k) {
      var c = cv.getContext('2d'), s = 2; cv.width = 120 * s; cv.height = 70 * s; c.setTransform(s, 0, 0, s, 0, 0);
      c.fillStyle = '#a9a49a'; c.fillRect(0, 42, 46, 28); c.fillRect(74, 42, 46, 28);
      c.fillStyle = '#c7c2b6'; c.fillRect(0, 42, 46, 4); c.fillRect(74, 42, 46, 4);
      if (k === 0) { c.setLineDash([5, 4]); c.strokeStyle = '#8a5a2b'; c.lineWidth = 4; c.beginPath(); c.moveTo(46, 42); c.lineTo(74, 42); c.stroke(); c.setLineDash([]); c.font = '22px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; c.textAlign = 'center'; c.fillText('👆', 72, 66); }
      else drawBeam(c, 46, 42, 74, 42, 'twig');
      drawPin(c, 46, 42, 'start'); drawPin(c, 74, 42, 'end');
      if (k === 1) { c.fillStyle = '#f2b33d'; c.strokeStyle = '#8a5a10'; c.lineWidth = 2; roundRect(c, 38, 6, 44, 22, 8); c.fill(); c.stroke(); c.fillStyle = '#2f2a22'; c.font = 'bold 13px Trebuchet MS, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Go!', 60, 17); }
      if (k === 2) {
        c.fillStyle = '#fffdf6'; c.strokeStyle = '#c9c2b2'; c.lineWidth = 1; c.fillRect(96, 24, 18, 18); c.strokeRect(96, 24, 18, 18);
        [20, 54, 84].forEach(function (x, j) { drawAnt(c, x, 42, 0, j === 1 ? 'c' : 'a', j, 1.1); });
      }
    });
    if (S.challenge) { var cl = $('challengeIn'); cl.textContent = '🏆 A friend built ' + TT.LEVELS[S.challenge.li].name + ' for ' + S.challenge.crumbs + ' crumbs. Can you beat it?'; show(cl, true); $('playBtn').textContent = 'Take the challenge'; }
  }

  resize(); refreshMute(); titlePics();
  requestAnimationFrame(frame);
  window.__tinyTruss = { S: S, openLevel: openLevel, startRun: startRun, save: save }; // for automated checks
})();
