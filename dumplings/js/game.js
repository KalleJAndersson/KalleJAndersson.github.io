/*
 * Pleat & Steam: drawing, touch input and screens.
 * All game rules live in rules.js (global DG); this file only draws and reacts.
 * The board is a square canvas drawn in a 400 x 400 coordinate space.
 */
(function () {
  'use strict';

  var TAU = Math.PI * 2, L = 400, CX = 200, CY = 200, R = 132;
  var $ = function (id) { return document.getElementById(id); };
  var canvas = $('view'), ctx = canvas.getContext('2d');
  var board = $('board');

  var FILL_COLORS = {
    pork: { base: '#e39b8a', dark: '#b8665a', speck: '#6aa84f' },
    veg: { base: '#a9cf7c', dark: '#6f9a4a', speck: '#f4f0d0' },
    shrimp: { base: '#f5a27a', dark: '#d9734d', speck: '#fff1e0' },
    mushroom: { base: '#9b7457', dark: '#6b4c36', speck: '#e8d6b8' }
  };
  var DOUGH = { raw: '#f8eedb', edge: '#e2c99f', crease: 'rgba(160,120,80,.55)', steamed: '#fdf8ef' };

  var S = null;               // rules state
  var phase = 'title';        // title | fill | fold | pinch | finish | steam | result | over
  var cur = null;             // dumpling on the board
  var holding = null;         // bowl being held
  var finish = null;          // finish animation
  var steamAnim = null;       // steaming animation
  var particles = [], floaters = [];
  var seen = {};              // shapes the player has made this run (first one gets guide dots)
  var best = { day: 0, total: 0 };
  try { best = JSON.parse(localStorage.getItem('pleat.best')) || best; } catch (e) { /* ignore */ }

  // ------------------------------------------------------------ layout

  var scale = 1;
  function fit() {
    var w = board.clientWidth, h = board.clientHeight;
    var side = Math.max(120, Math.min(w, h));
    canvas.style.width = side + 'px';
    canvas.style.height = side + 'px';
    var dpr = Math.min(3, window.devicePixelRatio || 1);
    canvas.width = Math.round(side * dpr);
    canvas.height = Math.round(side * dpr);
    scale = canvas.width / L;
  }
  window.addEventListener('resize', fit);

  function toBoard(e) {
    var r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * L, y: (e.clientY - r.top) / r.height * L };
  }

  // ------------------------------------------------------------ small helpers

  function wrap(a) { a %= TAU; return a < 0 ? a + TAU : a; }
  function angDiff(a, b) { var d = wrap(a - b); return d > Math.PI ? d - TAU : d; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(t) { return t < 0 ? 0 : t > 1 ? 1 : 1 - Math.pow(1 - t, 3); }
  function floater(text, x, y, color, size) { floaters.push({ text: text, x: x, y: y, color: color || '#4a2c1d', size: size || 26, t: 0 }); }
  function puff(x, y, n, color, speed) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * TAU, v = (speed || 30) * (0.4 + Math.random());
      particles.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 10, r: 3 + Math.random() * 5, t: 0, life: 0.6 + Math.random() * 0.4, color: color || 'rgba(255,255,255,0.8)' });
    }
  }
  function makeSpecks(seed) {
    var r = DG.rng(seed), out = [];
    for (var i = 0; i < 14; i++) out.push({ a: r() * TAU, d: Math.sqrt(r()) * 0.8, s: 0.6 + r() * 0.8 });
    var bumps = [];
    for (i = 0; i < 9; i++) bumps.push(0.9 + r() * 0.2);
    return { specks: out, bumps: bumps, wobble: r() * TAU };
  }

  // ------------------------------------------------------------ drawing pieces

  function fillingBlob(g, x, y, rf, filling, look) {
    var c = FILL_COLORS[filling] || FILL_COLORS.pork;
    g.beginPath();
    var n = look.bumps.length;
    for (var i = 0; i <= 36; i++) {
      var a = i / 36 * TAU, k = i / 36 * n;
      var b = look.bumps[Math.floor(k) % n] * (1 - (k % 1)) + look.bumps[Math.ceil(k) % n] * (k % 1);
      var px = x + Math.cos(a) * rf * b, py = y + Math.sin(a) * rf * b;
      if (i) g.lineTo(px, py); else g.moveTo(px, py);
    }
    var grad = g.createRadialGradient(x - rf * 0.3, y - rf * 0.35, rf * 0.1, x, y, rf * 1.1);
    grad.addColorStop(0, c.base); grad.addColorStop(1, c.dark);
    g.fillStyle = grad; g.fill();
    g.fillStyle = c.speck;
    look.specks.forEach(function (sp) {
      g.beginPath(); g.arc(x + Math.cos(sp.a) * sp.d * rf, y + Math.sin(sp.a) * sp.d * rf, rf * 0.06 * sp.s, 0, TAU); g.fill();
    });
  }

  /** Flat round wrapper with pinches pulled in at `angles` (wrapper frame), turned by `rot`. */
  function drawFlat(g, x, y, r, rot, angles, fill, filling, look, opts) {
    opts = opts || {};
    g.save(); g.translate(x, y); g.rotate(rot);
    // shadow
    g.fillStyle = 'rgba(90,50,20,.18)';
    g.beginPath(); g.ellipse(4, 8, r * 1.02, r * 1.0, 0, 0, TAU); g.fill();
    // outline with dents
    g.beginPath();
    for (var i = 0; i <= 120; i++) {
      var a = i / 120 * TAU, rr = r * (1 + 0.012 * Math.sin(7 * a + look.wobble));
      angles.forEach(function (p) { var d = angDiff(a, p); rr -= r * 0.13 * Math.exp(-(d * d) / 0.012); });
      if (i) g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    g.closePath();
    var grad = g.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.2, 0, 0, r);
    grad.addColorStop(0, '#fffaf0'); grad.addColorStop(1, DOUGH.raw);
    g.fillStyle = grad; g.fill();
    g.strokeStyle = DOUGH.edge; g.lineWidth = 3; g.stroke();
    // flour dust
    g.fillStyle = 'rgba(255,255,255,.7)';
    look.specks.forEach(function (sp) { g.beginPath(); g.arc(Math.cos(sp.a * 2) * sp.d * r, Math.sin(sp.a * 3) * sp.d * r, 1.5, 0, TAU); g.fill(); });
    if (fill > 0) fillingBlob(g, 0, 0, r * 0.42 * Math.sqrt(fill), filling, look);
    // creases
    g.strokeStyle = DOUGH.crease; g.lineWidth = 2.2; g.lineCap = 'round';
    angles.forEach(function (p) {
      [-0.07, 0.07].forEach(function (o) {
        g.beginPath();
        g.moveTo(Math.cos(p + o) * r * 0.97, Math.sin(p + o) * r * 0.97);
        g.quadraticCurveTo(Math.cos(p + o * 0.3) * r * 0.82, Math.sin(p + o * 0.3) * r * 0.82, Math.cos(p) * r * 0.66, Math.sin(p) * r * 0.66);
        g.stroke();
      });
    });
    if (opts.guides) drawGuides(g, opts.guides, r);
    g.restore();
  }

  function drawGuides(g, list, r) {
    g.fillStyle = 'rgba(200,66,59,.35)';
    g.strokeStyle = 'rgba(200,66,59,.6)'; g.lineWidth = 1.5;
    list.forEach(function (a) {
      g.beginPath(); g.arc(Math.cos(a) * r * 1.1, Math.sin(a) * r * 1.1, 5, 0, TAU); g.fill(); g.stroke();
    });
  }

  /** Folded half-moon. Pleats sit on the top arc; `foldU` 0..1 animates the bottom half flipping up. */
  function drawHalfMoon(g, x, y, r, angles, fill, filling, look, opts) {
    opts = opts || {};
    var u = opts.foldU == null ? 1 : opts.foldU;
    g.save(); g.translate(x, y);
    g.fillStyle = 'rgba(90,50,20,.18)';
    g.beginPath(); g.ellipse(4, 6, r, r * (0.55 + 0.45 * (1 - u)), 0, Math.PI, TAU); g.lineTo(r, 10); g.lineTo(-r, 10); g.fill();
    // top half with dents
    function topPath(rad, dent) {
      g.beginPath();
      g.moveTo(-rad, 0);
      for (var i = 0; i <= 80; i++) {
        var a = Math.PI + i / 80 * Math.PI, rr = rad;
        if (dent) angles.forEach(function (p) { var d = angDiff(a, p); rr -= rad * 0.1 * Math.exp(-(d * d) / 0.01); });
        g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      g.closePath();
    }
    topPath(r, u >= 1);
    var grad = g.createRadialGradient(-r * 0.3, -r * 0.5, r * 0.1, 0, -r * 0.2, r);
    grad.addColorStop(0, '#fffaf0'); grad.addColorStop(1, opts.steamed ? DOUGH.steamed : DOUGH.raw);
    g.fillStyle = grad; g.fill();
    g.strokeStyle = DOUGH.edge; g.lineWidth = 3; g.stroke();
    if (u < 0.5 && fill > 0) {
      g.save(); topPath(r, false); g.clip();
      fillingBlob(g, 0, 0, r * 0.42 * Math.sqrt(fill), filling, look);
      g.restore();
    }
    // bottom half flipping up: scaleY goes 1 -> -1
    var sy = 1 - 2 * u;
    if (u < 1) {
      g.save(); g.scale(1, sy);
      g.beginPath(); g.arc(0, 0, r, 0, Math.PI); g.closePath();
      g.fillStyle = sy > 0 ? DOUGH.raw : '#f1e2c6'; g.fill();
      g.strokeStyle = DOUGH.edge; g.lineWidth = 3 / Math.max(0.2, Math.abs(sy)); g.stroke();
      if (sy > 0 && fill > 0) {
        g.save(); g.beginPath(); g.arc(0, 0, r, 0, Math.PI); g.clip();
        fillingBlob(g, 0, 0, r * 0.42 * Math.sqrt(fill), filling, look);
        g.restore();
      }
      g.restore();
    } else {
      // filling bulge and pleats
      if (opts.steamed) {
        var c = FILL_COLORS[filling] || FILL_COLORS.pork;
        g.globalAlpha = 0.22; g.fillStyle = c.base;
        g.beginPath(); g.ellipse(0, -r * 0.3, r * 0.5 * Math.sqrt(fill), r * 0.28 * Math.sqrt(fill), 0, 0, TAU); g.fill();
        g.globalAlpha = 1;
      }
      g.fillStyle = 'rgba(255,255,255,.55)';
      g.beginPath(); g.ellipse(-r * 0.2, -r * 0.45, r * 0.3, r * 0.1, -0.3, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(170,130,90,.4)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(-r * 0.92, -2); g.lineTo(r * 0.92, -2); g.stroke();
      g.strokeStyle = DOUGH.crease; g.lineWidth = 2.4; g.lineCap = 'round';
      angles.forEach(function (p) {
        g.beginPath();
        g.moveTo(Math.cos(p) * r * 0.95, Math.sin(p) * r * 0.95);
        g.quadraticCurveTo(Math.cos(p + 0.12) * r * 0.82, Math.sin(p + 0.12) * r * 0.82, Math.cos(p + 0.05) * r * 0.68, Math.sin(p + 0.05) * r * 0.68);
        g.stroke();
      });
    }
    if (opts.guides) drawGuides(g, opts.guides, r);
    g.restore();
  }

  /** Corner dumpling (three or four corners) made from the actual pinches. */
  function drawCorners(g, x, y, r, angles, fill, filling, opts) {
    var a = angles.map(wrap).sort(function (p, q) { return p - q; });
    var n = a.length, cr = r * 0.9;
    g.save(); g.translate(x, y);
    function outline(off) {
      g.beginPath();
      for (var i = 0; i < n; i++) {
        var p = a[i], q = i + 1 < n ? a[i + 1] : a[0] + TAU, mid = (p + q) / 2, half = (q - p) / 2;
        var rm = cr * Math.cos(Math.min(half, 1.45)) * 0.5 + r * 0.42 * (0.85 + 0.25 * fill);
        var mx = Math.cos(mid) * rm, my = Math.sin(mid) * rm;
        var px = Math.cos(p) * cr, py = Math.sin(p) * cr, qx = Math.cos(q) * cr, qy = Math.sin(q) * cr;
        var cx = 2 * mx - (px + qx) / 2, cy = 2 * my - (py + qy) / 2;
        if (!i) g.moveTo(px + off, py + off);
        g.quadraticCurveTo(cx + off, cy + off, qx + off, qy + off);
      }
      g.closePath();
    }
    g.fillStyle = 'rgba(90,50,20,.18)'; outline(5); g.fill();
    outline(0);
    var grad = g.createRadialGradient(-r * 0.25, -r * 0.3, r * 0.1, 0, 0, r);
    grad.addColorStop(0, '#fffdf7'); grad.addColorStop(1, opts.steamed ? DOUGH.steamed : DOUGH.raw);
    g.fillStyle = grad; g.fill();
    g.strokeStyle = DOUGH.edge; g.lineWidth = 3; g.stroke();
    if (opts.steamed) {
      var c = FILL_COLORS[filling] || FILL_COLORS.pork;
      g.globalAlpha = 0.2; g.fillStyle = c.base;
      g.beginPath(); g.arc(0, 0, r * 0.4 * Math.sqrt(fill), 0, TAU); g.fill(); g.globalAlpha = 1;
    }
    // seams from the middle to each corner, with little crimps
    g.strokeStyle = DOUGH.crease; g.lineWidth = 3; g.lineCap = 'round';
    a.forEach(function (p) {
      g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(p) * cr * 0.92, Math.sin(p) * cr * 0.92); g.stroke();
      for (var k = 1; k <= 3; k++) {
        var d = cr * 0.22 * k, nx = -Math.sin(p) * 5, ny = Math.cos(p) * 5;
        g.beginPath();
        g.moveTo(Math.cos(p) * d - nx, Math.sin(p) * d - ny);
        g.lineTo(Math.cos(p) * (d + 6) + nx, Math.sin(p) * (d + 6) + ny);
        g.stroke();
      }
    });
    g.fillStyle = '#efdcbc';
    g.beginPath(); g.arc(0, 0, r * 0.08, 0, TAU); g.fill();
    g.restore();
  }

  /** Little purse: round, with crimps spiralling into a knot on top. */
  function drawPurse(g, x, y, r, angles, fill, filling, opts) {
    var pr = r * (0.68 + 0.08 * Math.min(fill, 1.5));
    g.save(); g.translate(x, y);
    g.fillStyle = 'rgba(90,50,20,.18)';
    g.beginPath(); g.arc(5, 6, pr, 0, TAU); g.fill();
    // scalloped edge between crimps
    var a = angles.map(wrap).sort(function (p, q) { return p - q; });
    g.beginPath();
    for (var i = 0; i <= 120; i++) {
      var t = i / 120 * TAU, rr = pr;
      a.forEach(function (p) { var d = angDiff(t, p); rr -= pr * 0.06 * Math.exp(-(d * d) / 0.006); });
      if (i) g.lineTo(Math.cos(t) * rr, Math.sin(t) * rr); else g.moveTo(Math.cos(t) * rr, Math.sin(t) * rr);
    }
    g.closePath();
    var grad = g.createRadialGradient(-pr * 0.3, -pr * 0.35, pr * 0.1, 0, 0, pr);
    grad.addColorStop(0, '#fffdf7'); grad.addColorStop(1, opts.steamed ? DOUGH.steamed : DOUGH.raw);
    g.fillStyle = grad; g.fill();
    g.strokeStyle = DOUGH.edge; g.lineWidth = 3; g.stroke();
    if (opts.steamed) {
      var c = FILL_COLORS[filling] || FILL_COLORS.pork;
      g.globalAlpha = 0.2; g.fillStyle = c.base;
      g.beginPath(); g.arc(0, 0, pr * 0.7, 0, TAU); g.fill(); g.globalAlpha = 1;
    }
    g.strokeStyle = DOUGH.crease; g.lineWidth = 2.4; g.lineCap = 'round';
    a.forEach(function (p) {
      g.beginPath();
      g.moveTo(Math.cos(p) * pr * 0.95, Math.sin(p) * pr * 0.95);
      g.quadraticCurveTo(Math.cos(p - 0.45) * pr * 0.55, Math.sin(p - 0.45) * pr * 0.55, Math.cos(p - 0.9) * pr * 0.16, Math.sin(p - 0.9) * pr * 0.16);
      g.stroke();
    });
    g.fillStyle = '#f3e3c6';
    g.beginPath(); g.arc(0, 0, pr * 0.14, 0, TAU); g.fill();
    g.strokeStyle = DOUGH.edge; g.lineWidth = 2; g.stroke();
    g.restore();
  }

  function drawSpill(g, x, y, r, filling, angle) {
    var c = FILL_COLORS[filling] || FILL_COLORS.pork;
    g.save(); g.translate(x, y);
    g.fillStyle = c.base;
    for (var i = 0; i < 6; i++) {
      var a = angle + (i - 2.5) * 0.25, d = r * (0.75 + (i % 3) * 0.15);
      g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, r * (0.12 + (i % 2) * 0.06), 0, TAU); g.fill();
    }
    g.strokeStyle = '#a3542f'; g.lineWidth = 3;
    g.beginPath();
    g.moveTo(Math.cos(angle) * r * 0.2, Math.sin(angle) * r * 0.2);
    g.lineTo(Math.cos(angle + 0.2) * r * 0.45, Math.sin(angle + 0.2) * r * 0.45);
    g.lineTo(Math.cos(angle - 0.1) * r * 0.7, Math.sin(angle - 0.1) * r * 0.7);
    g.stroke();
    g.restore();
  }

  /** Any finished dumpling. */
  function drawDumpling(g, x, y, r, shape, angles, fill, filling, look, opts) {
    opts = opts || {};
    if (shape === 'halfmoon') drawHalfMoon(g, x, y + r * 0.25, r, angles, fill, filling, look, { steamed: opts.steamed });
    else if (shape === 'purse') drawPurse(g, x, y, r, angles, fill, filling, opts);
    else drawCorners(g, x, y, r, angles, fill, filling, opts);
    if (opts.burst) drawSpill(g, x, y, r, filling, opts.burstAt == null ? -0.6 : opts.burstAt);
  }

  // ------------------------------------------------------------ board scenes

  var bgCache = null;
  function background() {
    if (!bgCache) {
      bgCache = document.createElement('canvas');
      bgCache.width = bgCache.height = 800;
      var g = bgCache.getContext('2d');
      g.scale(2, 2);
      // wooden board
      g.fillStyle = '#d9a873';
      g.beginPath(); g.arc(CX, CY, 188, 0, TAU); g.fill();
      for (var i = 0; i < 26; i++) {
        g.strokeStyle = 'rgba(140,90,50,' + (0.08 + (i % 3) * 0.04) + ')';
        g.lineWidth = 1 + (i % 4);
        g.beginPath(); g.arc(CX, CY, 186 - i * 7, 0, TAU); g.stroke();
      }
      g.strokeStyle = '#a9733f'; g.lineWidth = 6;
      g.beginPath(); g.arc(CX, CY, 188, 0, TAU); g.stroke();
      // flour
      for (i = 0; i < 160; i++) {
        var a = Math.random() * TAU, d = Math.sqrt(Math.random()) * 175;
        g.fillStyle = 'rgba(255,255,255,' + (0.15 + Math.random() * 0.35) + ')';
        g.beginPath(); g.arc(CX + Math.cos(a) * d, CY + Math.sin(a) * d, 0.8 + Math.random() * 2, 0, TAU); g.fill();
      }
    }
    ctx.drawImage(bgCache, 0, 0, L, L);
  }

  function guidesFor() {
    if (!cur || !cur.guides) return null;
    var o = S.order;
    var first = DG.SHAPES[o.shape].closed && cur.angles.length ? cur.angles[0] : null;
    if (o.shape === 'purse' && first == null) first = wrap(-Math.PI / 2 - cur.rot);
    return DG.idealAngles(o.shape, o.pleats, first);
  }

  function drawMeter() {
    // filling meter: an arc under the wrapper
    var a0 = Math.PI * 0.78, a1 = Math.PI * 0.22, span = TAU - (a0 - a1), rr = R + 30;
    function at(v) { return a0 + span * (v / DG.FILL.max); }
    ctx.lineCap = 'round';
    ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(90,50,20,.25)';
    ctx.beginPath(); ctx.arc(CX, CY, rr, a0, a0 + span); ctx.stroke();
    ctx.strokeStyle = '#7cc46a';
    ctx.beginPath(); ctx.arc(CX, CY, rr, at(1 - DG.FILL.band), at(1 + DG.FILL.band)); ctx.stroke();
    ctx.strokeStyle = 'rgba(200,66,59,.55)';
    ctx.beginPath(); ctx.arc(CX, CY, rr, at(1.3), a0 + span); ctx.stroke();
    if (cur.fill > 0) {
      var c = FILL_COLORS[cur.filling] || FILL_COLORS.pork;
      ctx.lineWidth = 6; ctx.strokeStyle = c.dark;
      ctx.beginPath(); ctx.arc(CX, CY, rr, a0, at(Math.min(cur.fill, DG.FILL.max))); ctx.stroke();
      var e = at(Math.min(cur.fill, DG.FILL.max));
      ctx.fillStyle = '#fff'; ctx.strokeStyle = c.dark; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(CX + Math.cos(e) * rr, CY + Math.sin(e) * rr, 8, 0, TAU); ctx.fill(); ctx.stroke();
    }
    ctx.lineCap = 'butt';
  }

  function drawBoard(dt) {
    var o = S.order;
    if (phase === 'fill' || phase === 'title' || (phase === 'fold' && cur.foldU === 0)) {
      drawFlat(ctx, CX, CY, R, 0, [], cur.fill, cur.filling, cur.look);
      if (phase === 'fill') drawMeter();
      if (phase === 'fold') {
        ctx.setLineDash([8, 8]); ctx.strokeStyle = 'rgba(160,110,70,.7)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(CX - R - 10, CY); ctx.lineTo(CX + R + 10, CY); ctx.stroke(); ctx.setLineDash([]);
        var bob = Math.sin(performance.now() / 250) * 6;
        ctx.fillStyle = 'rgba(200,66,59,.85)';
        ctx.beginPath(); ctx.moveTo(CX, CY + 40 + bob); ctx.lineTo(CX - 16, CY + 64 + bob); ctx.lineTo(CX + 16, CY + 64 + bob); ctx.fill();
        ctx.fillRect(CX - 6, CY + 62 + bob, 12, 24);
      }
    } else if (phase === 'fold' || (phase === 'pinch' && o.shape === 'halfmoon')) {
      drawHalfMoon(ctx, CX, CY, R, cur.angles, cur.fill, cur.filling, cur.look, { foldU: cur.foldU, guides: phase === 'pinch' ? guidesFor() : null });
    } else if (phase === 'pinch') {
      drawFlat(ctx, CX, CY, R, cur.rot, cur.angles, cur.fill, cur.filling, cur.look, { guides: guidesFor() });
      if (o.shape === 'purse') {
        // the pinch spot at the top
        ctx.fillStyle = '#c8423b';
        ctx.beginPath(); ctx.moveTo(CX, CY - R - 8); ctx.lineTo(CX - 14, CY - R - 32); ctx.lineTo(CX + 14, CY - R - 32); ctx.fill();
      }
    } else if (phase === 'finish') {
      var f = finish, u = f.t;
      var pop = u < 0.25 ? 0.85 + 0.15 * ease(u / 0.25) * 1.1 : 1;
      var away = ease((u - 0.65) / 0.35);
      var x = lerp(CX, L - 30, away), y = lerp(CY, -20, away), k = R * pop * (1 - 0.75 * away);
      drawDumpling(ctx, x, y, k, f.shape, f.angles, f.fill, f.filling, f.look);
    }
  }

  // ------------------------------------------------------------ steaming scene

  function basketSpots(n) {
    var out = [], rr = n <= 4 ? 80 : 92, size = n <= 4 ? 62 : n <= 5 ? 54 : 48;
    for (var i = 0; i < n; i++) {
      var a = -Math.PI / 2 + i / n * TAU + (n === 4 ? Math.PI / 4 : 0);
      out.push({ x: CX + Math.cos(a) * rr, y: CY + Math.sin(a) * rr, r: size });
    }
    if (n === 1) out[0] = { x: CX, y: CY, r: 80 };
    return out;
  }

  function drawSteam(dt) {
    var a = steamAnim;
    a.t += dt;
    var t = a.t, n = a.items.length, spots = basketSpots(n);
    // steamer
    ctx.fillStyle = 'rgba(90,50,20,.25)'; ctx.beginPath(); ctx.arc(CX + 4, CY + 6, 182, 0, TAU); ctx.fill();
    ctx.fillStyle = '#d8b26e'; ctx.beginPath(); ctx.arc(CX, CY, 180, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#a77d3c'; ctx.lineWidth = 10; ctx.stroke();
    ctx.fillStyle = '#e9cf98'; ctx.beginPath(); ctx.arc(CX, CY, 165, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(150,110,50,.35)'; ctx.lineWidth = 2;
    ctx.save(); ctx.beginPath(); ctx.arc(CX, CY, 165, 0, TAU); ctx.clip();
    for (var i = -8; i <= 8; i++) { ctx.beginPath(); ctx.moveTo(CX + i * 20, CY - 165); ctx.lineTo(CX + i * 20, CY + 165); ctx.stroke(); }
    ctx.restore();
    // parchment liner
    ctx.fillStyle = 'rgba(255,250,235,.8)'; ctx.beginPath(); ctx.arc(CX, CY, 140, 0, TAU); ctx.fill();

    a.items.forEach(function (b, i) {
      var sp = spots[i], at = 2.9 + i * 0.6, shown = t >= at;
      if (shown && !b.revealed) {
        b.revealed = true;
        var v = b.verdict;
        if (v.grade === 'burst') { SFX.burst(); puff(sp.x, sp.y, 10, (FILL_COLORS[b.attempt.filling] || FILL_COLORS.pork).base, 60); }
        else if (v.grade === 'perfect') SFX.perfect(); else SFX.good();
        floater(v.saved ? 'Lucky cat!' : v.gradeName, sp.x, sp.y - sp.r * 0.6, v.grade === 'burst' ? '#c8423b' : v.grade === 'perfect' ? '#2f7a2d' : '#6b4a33', 22);
        if (b.pay) { floater('+' + b.pay, sp.x, sp.y + sp.r * 0.3, '#b7791f', 20); setTimeout(SFX.coin, 120); }
      }
      var burst = shown && b.verdict.grade === 'burst';
      var gap = burstAngle(b);
      drawDumpling(ctx, sp.x, sp.y, sp.r, b.order.shape, b.attempt.angles, b.attempt.fill, b.attempt.filling, b.look,
        { steamed: t > 2.4, burst: burst, burstAt: gap });
    });

    // lid
    var lidY = t < 0.4 ? lerp(-260, 0, ease(t / 0.4)) : t < 2.2 ? 0 : lerp(0, -460, ease((t - 2.2) / 0.5));
    if (t > 0.38 && !a.clack) { a.clack = true; SFX.lid(); SFX.steam(); }
    if (lidY > -440) {
      ctx.save(); ctx.translate(0, lidY);
      ctx.fillStyle = '#c99a52'; ctx.beginPath(); ctx.arc(CX, CY, 184, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#8c6430'; ctx.lineWidth = 8; ctx.stroke();
      for (i = 0; i < 9; i++) { ctx.strokeStyle = 'rgba(120,80,30,.35)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(CX, CY, 160 - i * 18, 0, TAU); ctx.stroke(); }
      ctx.fillStyle = '#a77d3c'; ctx.fillRect(CX - 40, CY - 8, 80, 16);
      ctx.restore();
    }
    if (t > 0.4 && t < 2.6 && Math.random() < dt * 30) {
      particles.push({ x: CX + (Math.random() - 0.5) * 300, y: CY + (Math.random() - 0.5) * 200, vx: (Math.random() - 0.5) * 10, vy: -40 - Math.random() * 30, r: 10 + Math.random() * 14, t: 0, life: 1.4, color: 'rgba(255,255,255,0.55)' });
    }
    var end = 2.9 + n * 0.6 + 0.9;
    if (t > end && !a.done) { a.done = true; showResult(); }
  }

  function burstAngle(b) {
    // spill out of the biggest gap
    var ang = b.attempt.angles.map(wrap).sort(function (p, q) { return p - q; });
    if (ang.length < 2) return -0.6;
    var bestGap = -1, at = 0;
    for (var i = 0; i < ang.length; i++) {
      var nx = i + 1 < ang.length ? ang[i + 1] : ang[0] + TAU;
      if (nx - ang[i] > bestGap) { bestGap = nx - ang[i]; at = (ang[i] + nx) / 2; }
    }
    return b.order.shape === 'halfmoon' ? -Math.PI / 2 : at;
  }

  // ------------------------------------------------------------ main loop

  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (phase === 'title') { titleScene.draw(now / 1000); requestAnimationFrame(frame); return; }
    update(dt);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, L, L);
    if (phase === 'steam' || (phase === 'result' && steamAnim) || (phase === 'over' && steamAnim)) drawSteam(phase === 'steam' ? dt : 0);
    else if (S && S.order) { background(); drawBoard(dt); }
    else if (phase === 'finish') { background(); drawBoard(dt); }
    else background();
    particles = particles.filter(function (p) {
      p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt;
      var k = 1 - p.t / p.life;
      if (k <= 0) return false;
      ctx.globalAlpha = k; ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1.5 - k * 0.5), 0, TAU); ctx.fill();
      return true;
    });
    ctx.globalAlpha = 1;
    floaters = floaters.filter(function (f) {
      f.t += dt;
      if (f.t > 1.4) return false;
      ctx.globalAlpha = f.t > 1 ? 1 - (f.t - 1) / 0.4 : 1;
      ctx.font = 'bold ' + f.size + 'px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center'; ctx.lineWidth = 5; ctx.strokeStyle = '#fffaf0';
      ctx.strokeText(f.text, f.x, f.y - f.t * 26); ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y - f.t * 26);
      return true;
    });
    ctx.globalAlpha = 1;
    requestAnimationFrame(frame);
  }

  function update(dt) {
    if (!S) return;
    if (phase === 'fill' && holding) {
      cur.fill = Math.min(DG.FILL.max, cur.fill + DG.fillRate(S) * dt);
      if (Math.random() < dt * 8) puff(CX + (Math.random() - 0.5) * 40, CY - 20, 1, (FILL_COLORS[cur.filling] || FILL_COLORS.pork).base, 20);
    }
    if (phase === 'fold' && cur.folding) {
      cur.foldU = Math.min(1, cur.foldU + dt / 0.35);
      if (cur.foldU >= 1) { cur.folding = false; startPinch(); }
    }
    if (phase === 'pinch' && S.order.shape === 'purse') cur.rot += DG.spinSpeed(S, S.order) * dt;
    if (phase === 'finish') {
      finish.t += dt / 1.15;
      if (finish.t >= 1) afterFinish();
    }
  }

  // ------------------------------------------------------------ flow

  function newDumpling() {
    var o = S.order;
    cur = {
      fill: 0, filling: null, angles: [], rot: 0, foldU: 0, folding: false,
      look: makeSpecks(S.day * 100 + S.basket.length * 7 + 3),
      guides: DG.guidesOn(S) || !seen[o.shape]
    };
    phase = 'fill';
    renderTicket(); renderBasket();
    setBowls(true);
    $('pinchBar').classList.add('hidden'); $('bowls').classList.remove('hidden');
    hint('Hold the <b>' + DG.FILLINGS[o.filling].name + '</b> bowl. Let go in the green band.');
  }

  function afterFill() {
    if (cur.fill < 0.12) { cur.fill = 0; cur.filling = null; hint('Hold a little longer to spoon some in.'); return; }
    setBowls(false);
    if (S.order.shape === 'halfmoon') {
      phase = 'fold';
      hint('Swipe up (or tap) to fold it in half.');
    } else startPinch();
  }

  function startPinch() {
    phase = 'pinch';
    $('bowls').classList.add('hidden'); $('pinchBar').classList.remove('hidden');
    var o = S.order;
    if (o.shape === 'halfmoon') hint('Tap along the curved edge: <b>' + o.pleats + ' pleats</b>, evenly spaced.');
    else if (o.shape === 'purse') hint('It turns! Tap as it passes the arrow: <b>' + o.pleats + ' pleats</b> in one steady turn.');
    else hint('Tap the edge to pinch <b>' + o.pleats + ' corners</b>, evenly apart.');
    updatePinchCount();
  }

  function updatePinchCount() {
    $('pinchCount').textContent = cur.angles.length + ' / ' + S.order.pleats;
    $('undoBtn').disabled = !cur.angles.length;
  }

  function addPinch(localAngle, sx, sy) {
    cur.angles.push(localAngle);
    SFX.pinch();
    puff(sx, sy, 5, 'rgba(255,255,255,0.9)', 35);
    updatePinchCount();
    if (cur.angles.length >= S.order.pleats) startFinish();
  }

  function startFinish() {
    var o = S.order;
    seen[o.shape] = true;
    var attempt = { filling: cur.filling, fill: cur.fill, angles: cur.angles.slice() };
    var v = DG.submit(S, attempt);
    S.basket[S.basket.length - 1].look = cur.look;
    finish = { t: 0, shape: o.shape, angles: attempt.angles, fill: attempt.fill, filling: attempt.filling, look: cur.look };
    phase = 'finish';
    $('pinchBar').classList.add('hidden');
    SFX.plop();
    var word = v.neat >= 0.85 ? 'Neat pleats!' : v.neat >= 0.6 ? 'Nice' : v.neat >= 0.3 ? 'A bit lopsided' : 'Wonky!';
    floater(word, CX, CY - R - 10, v.neat >= 0.6 ? '#2f7a2d' : '#a3542f', 28);
    var notes = [];
    if (v.wrong) notes.push('Oops, that was not the filling they asked for.');
    if (attempt.fill > 1.2) notes.push('That one is very full. Hope it holds…');
    else if (attempt.fill < 0.6) notes.push('A bit thin on filling.');
    hint(notes.join(' ') || 'Into the steamer it goes.');
  }

  function afterFinish() {
    finish = null;
    renderBasket();
    if (DG.basketFull(S)) startSteam();
    else newDumpling();
  }

  function startSteam() {
    phase = 'steam';
    var res = DG.steam(S);
    steamAnim = { t: 0, items: res.basket, res: res };
    $('bowls').classList.add('hidden'); $('pinchBar').classList.add('hidden');
    hint('Steaming… (tap to skip)');
    $('tWho').textContent = 'Basket full'; $('tWhat').textContent = 'Steaming…'; $('tFilling').textContent = 'Lid on, fingers crossed';
    renderTop();
  }

  function showResult() {
    var res = steamAnim.res;
    phase = 'result';
    var lines = res.basket.map(function (b) {
      var v = b.verdict, sh = DG.SHAPES[b.order.shape];
      var name = sh.name + (sh.min !== sh.max ? ' (' + b.order.pleats + ')' : '');
      return '<div class="line"><span>' + name + ' · ' + DG.FILLINGS[b.order.filling].name +
        (v.notes.length ? '<br><span class="n">' + v.notes.join(', ') + '</span>' : '') + '</span>' +
        '<span class="g-' + v.grade + '">' + (v.saved ? 'Lucky cat' : v.gradeName) + ' +' + b.pay + '</span></div>';
    });
    $('rLines').innerHTML = lines.join('');
    $('rTitle').textContent = res.passed ? 'Day ' + S.day + ' done!' : 'Not enough today';
    $('rTotal').innerHTML = res.passed
      ? 'Earned ' + res.earned + ' coins (goal ' + res.quota + ') ✓'
      : '<span class="fail">Earned ' + res.earned + ' of the ' + res.quota + ' coins you needed.</span>';
    var justWon = res.passed && S.day === DG.WIN_DAY;
    $('wonBanner').classList.toggle('hidden', !justWon);
    saveBest();
    if (res.passed) {
      DG.rollOffers(S);
      renderMarket();
      $('market').classList.remove('hidden');
      $('nextBtn').textContent = 'Open day ' + (S.day + 1);
    } else {
      $('market').classList.add('hidden');
      $('nextBtn').textContent = 'Close the stall';
      SFX.sad();
    }
    show('result');
    hint('');
  }

  function renderMarket() {
    $('mCoins').textContent = S.coins;
    $('offers').innerHTML = '';
    if (!S.offers.length) $('offers').innerHTML = '<p class="small">Nothing new at the market today.</p>';
    S.offers.forEach(function (k) {
      var p = DG.PERKS[k], c = DG.perkCost(S, k);
      var row = document.createElement('div'); row.className = 'offer';
      row.innerHTML = '<div class="t"><b>' + p.name + '</b>' + p.desc + '</div>';
      var btn = document.createElement('button');
      btn.textContent = 'Buy ' + c;
      btn.disabled = S.coins < c;
      btn.addEventListener('click', function () {
        if (DG.buy(S, k)) { SFX.coin(); renderMarket(); renderTop(); }
      });
      row.appendChild(btn);
      $('offers').appendChild(row);
    });
    $('owned').textContent = S.perks.length ? 'Your kitchen: ' + S.perks.map(function (k) { return DG.PERKS[k].name; }).join(', ') : '';
  }

  function saveBest() {
    if (window.Leaderboard && Leaderboard.season) Leaderboard.season({ score: S.total });
    var day = S.over ? S.day - 1 : S.day;
    if (S.total > best.total || day > best.day) {
      best = { day: Math.max(best.day, day), total: Math.max(best.total, S.total) };
      try { localStorage.setItem('pleat.best', JSON.stringify(best)); } catch (e) { /* ignore */ }
    }
  }

  function startDay() {
    DG.startDay(S);
    steamAnim = null;
    show(null);
    buildBowls();
    renderTop();
    newDumpling();
    var shapes = DG.unlockedShapes(S.day), newest = shapes[shapes.length - 1];
    if (DG.SHAPES[newest].unlock === S.day && S.day > 1) floater('New: ' + DG.SHAPES[newest].name + '!', CX, 40, '#c8423b', 24);
    var fills = DG.unlockedFillings(S.day), nf = fills[fills.length - 1];
    if (DG.FILLINGS[nf].unlock === S.day && S.day > 1) floater('New filling: ' + DG.FILLINGS[nf].name, CX, 72, '#b7791f', 20);
  }

  // Daily order: the whole stall run is seeded by the date, the same for everyone.
  var dailyKey = null;
  function newRun(seed, key) {
    dailyKey = typeof key === 'string' ? key : null;
    S = DG.newRun(dailyKey ? seed : window.BOARD_SEED || (Date.now() ^ (Math.random() * 1e9)) >>> 0);
    seen = {};
    startDay();
  }

  // ------------------------------------------------------------ DOM bits

  function hint(html) { $('hint').innerHTML = html; }
  function show(id) {
    ['title', 'result', 'over'].forEach(function (s) { $(s).classList.toggle('hidden', s !== id); });
  }

  function renderTop() {
    $('vDay').textContent = S.day;
    $('vGoal').textContent = DG.quota(S.day);
    $('vCoins').textContent = S.coins;
  }

  var tctx = $('ticketIcon').getContext('2d');
  function renderTicket() {
    var o = S.order, sh = DG.SHAPES[o.shape];
    $('tWho').textContent = 'Order ' + (S.basket.length + 1) + ' of ' + DG.basketSize(S);
    $('tWhat').textContent = sh.name + (o.shape === 'triangle' || o.shape === 'square' ? '' : ' · ' + o.pleats + ' pleats');
    $('tFilling').textContent = DG.FILLINGS[o.filling].name;
    $('tChip').style.background = FILL_COLORS[o.filling].base;
    tctx.setTransform(1, 0, 0, 1, 0, 0);
    tctx.clearRect(0, 0, 128, 128);
    var ideal = DG.idealAngles(o.shape, o.pleats, o.shape === 'triangle' ? -Math.PI / 2 : o.shape === 'square' ? -Math.PI / 4 : null);
    drawDumpling(tctx, 64, o.shape === 'halfmoon' ? 58 : 64, 54, o.shape, ideal, 1, o.filling, makeSpecks(1), { steamed: true });
  }

  function renderBasket() {
    var n = DG.basketSize(S), html = '';
    for (var i = 0; i < n; i++) html += '<span class="slot' + (i < S.basket.length ? ' done' : '') + '"></span>';
    $('basket').innerHTML = html;
  }

  function buildBowls() {
    var wrapEl = $('bowls');
    wrapEl.innerHTML = '';
    DG.unlockedFillings(S.day).forEach(function (k) {
      var b = document.createElement('button');
      b.className = 'bowl'; b.dataset.k = k;
      b.innerHTML = '<span class="dish"><i style="background:' + FILL_COLORS[k].base + '"></i></span><span>' + DG.FILLINGS[k].name + '</span>';
      b.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        SFX.unlock();
        if (phase !== 'fill' || holding) return;
        if (cur.filling && cur.filling !== k && cur.fill > 0) return;
        holding = k; cur.filling = k;
        b.classList.add('active');
        try { b.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        SFX.spoonStart();
      });
      var release = function () {
        if (holding !== k) return;
        holding = null; b.classList.remove('active');
        SFX.spoonStop();
        afterFill();
      };
      b.addEventListener('pointerup', release);
      b.addEventListener('pointercancel', release);
      b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      wrapEl.appendChild(b);
    });
  }

  function setBowls(on) {
    Array.prototype.forEach.call(document.querySelectorAll('.bowl'), function (b) { b.disabled = !on; });
  }

  // ------------------------------------------------------------ board input

  var swipe = null;
  canvas.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    SFX.unlock();
    var p = toBoard(e), o = S && S.order;
    if (phase === 'steam') { steamAnim.t = Math.max(steamAnim.t, 2.9 + steamAnim.items.length * 0.6); return; }
    if (phase === 'fold') { swipe = { y: p.y }; return; }
    if (phase !== 'pinch' || !o) return;
    var dx = p.x - CX, dy = p.y - CY, dist = Math.sqrt(dx * dx + dy * dy);
    if (o.shape === 'purse') {
      var top = wrap(-Math.PI / 2 - cur.rot);
      addPinch(top, CX, CY - R);
      return;
    }
    if (dist < R * 0.3 || dist > R * 1.6) { hint('Tap near the edge of the wrapper.'); return; }
    var a = wrap(Math.atan2(dy, dx));
    if (o.shape === 'halfmoon' && a < Math.PI) { hint('Pleats go on the curved top edge.'); return; }
    addPinch(a, CX + Math.cos(a) * R, CY + Math.sin(a) * R);
  });
  canvas.addEventListener('pointermove', function (e) {
    if (phase !== 'fold' || !swipe || cur.folding) return;
    if (swipe.y - toBoard(e).y > 30) doFold();
  });
  canvas.addEventListener('pointerup', function () {
    if (phase === 'fold' && swipe && !cur.folding) doFold();
    swipe = null;
  });
  function doFold() {
    swipe = null;
    if (cur.folding || cur.foldU > 0) return;
    cur.folding = true;
    SFX.fold();
    hint('');
  }

  $('undoBtn').addEventListener('click', function () {
    if (phase !== 'pinch' || !cur.angles.length) return;
    cur.angles.pop();
    SFX.undo();
    updatePinchCount();
  });

  // ------------------------------------------------------------ buttons

  $('startBtn').addEventListener('click', function () { SFX.unlock(); SFX.click(); newRun(); });
  $('nextBtn').addEventListener('click', function () {
    SFX.click();
    if (S.over) {
      var day = S.day - 1;
      $('overText').innerHTML = 'You ran the stall for <b>' + day + ' day' + (day === 1 ? '' : 's') + '</b> and earned <b>' + S.total + ' coins</b> in all.' +
        (S.won ? '<br>You beat day ' + DG.WIN_DAY + ': the best stall in town!' : '') +
        '<br><span class="small">Best: ' + best.day + ' days, ' + best.total + ' coins</span>';
      if (dailyKey) DailyRun.finish('dumplings', dailyKey, S.total, $('overText'));
      if (window.Mailbox) Mailbox.finished(); // the round is over
      show('over'); phase = 'over';
      return;
    }
    startDay();
  });
  $('againBtn').addEventListener('click', function () {
    SFX.click();
    if (dailyKey) newRun(DailyRun.seed('dumplings', dailyKey), dailyKey); else newRun();
  });
  DailyRun.mount({ game: 'dumplings', title: 'Pleat & Steam', url: 'kallejandersson.github.io/dumplings/',
    after: $('startBtn'), label: 'Daily order', onPlay: function (seed, key) { SFX.unlock(); SFX.click(); newRun(seed, key); } });
  var mute = $('muteBtn');
  function muteLook() { mute.classList.toggle('off', SFX.isMuted()); }
  mute.addEventListener('click', function () { SFX.toggle(); muteLook(); });
  muteLook();

  // read-only peek for the guide (js/guide.js) and automated play tests
  window.PLEAT = {
    state: function () { return S; }, phase: function () { return phase; },
    isNew: function () { return !best.day; },
    fill: function () { return cur ? cur.fill : 0; },
    pinches: function () { return cur ? cur.angles.length : 0; },
    /** Where to pinch next, 0..1 across the board, or null. */
    nextPinch: function () {
      if (phase !== 'pinch' || !cur) return null;
      var o = S.order;
      if (o.shape === 'purse') return { x: 0.5, y: (CY - R) / L };
      var n = cur.angles.length;
      var list = DG.idealAngles(o.shape, o.pleats, DG.SHAPES[o.shape].closed ? (n ? cur.angles[0] : -Math.PI / 2) : null);
      var a = list.filter(function (p) { return !cur.angles.some(function (q) { return Math.abs(angDiff(p, q)) < 0.35; }); })[0];
      return a == null ? null : { x: (CX + Math.cos(a) * R) / L, y: (CY + Math.sin(a) * R) / L };
    }
  };

  // the evening market behind the title, drawn with the game's own dumplings
  var titleScene = PleatTitle.create({ dumpling: drawDumpling, flat: drawFlat, specks: makeSpecks, ideal: DG.idealAngles });

  if (best.day) $('bestLine').textContent = 'Your best: ' + best.day + ' days, ' + best.total + ' coins';

  // something to show in the bars behind the title screen
  S = DG.newRun(7); DG.startDay(S);
  cur = { fill: 1, filling: 'pork', angles: [], rot: 0, foldU: 0, look: makeSpecks(5) };
  buildBowls(); renderTop(); renderTicket(); renderBasket();
  phase = 'title';
  fit();
  requestAnimationFrame(frame);
  // For squad battles (shared/battle.js): the score right now, null when no round is going on.
  window.RoundNow = function () { return phase !== 'title' && phase !== 'over' ? S.total : null; };
})();
