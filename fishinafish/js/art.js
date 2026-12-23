/* Fish in a Fish pictures, all drawn in code. A fish is 2 long (nose at x = 1), facing right.
 * Body and tail are two pictures, so the tail can wag without drawing anything new. */
(function (root) {
  'use strict';
  var K = root.ActionKit, INK = '#22304f', T = Math.PI * 2;
  // body colour, belly colour, fins; h = half height; b = where the belly is (x, y, radius)
  var FISH = {
    minnow: { col: '#7fd4e8', low: '#dff7fb', fin: '#3fa9cc', h: 0.42 },
    gold: { col: '#ff9a3d', low: '#ffe0b0', fin: '#f2642c', h: 0.62 },
    stripe: { col: '#ffd84a', low: '#fff5c4', fin: '#ef8f2a', h: 0.68, bands: '#3b4fa0' },
    puff: { col: '#b6d957', low: '#f8fbd8', fin: '#7ba83a', h: 0.72, spots: '#7ba83a' },
    piranha: { col: '#e2566b', low: '#ffc9b8', fin: '#a72f52', h: 0.7, teeth: 1 },
    tuna: { col: '#4e7fd1', low: '#e3ecfb', fin: '#2f559d', h: 0.56, back: '#345fae' },
    angler: { col: '#8a5fb8', low: '#dcc4f0', fin: '#5e3b8c', h: 0.76, teeth: 1, lamp: 1 },
    shark: { col: '#8496ad', low: '#f1f5fa', fin: '#5d6f88', h: 0.54, teeth: 1, shark: 1 },
    me: { col: '#ff7fae', low: '#ffe3ee', fin: '#e0437f', h: 0.72, me: 1 }
  };
  function outline(x, h) {
    x.beginPath(); x.moveTo(1, 0.02);
    x.bezierCurveTo(0.86, -h * 0.95, 0.25, -h * 1.12, -0.1, -h * 0.98); x.bezierCurveTo(-0.45, -h * 0.82, -0.62, -0.18, -0.66, 0);
    x.bezierCurveTo(-0.62, 0.2, -0.45, h * 0.9, -0.05, h); x.bezierCurveTo(0.35, h * 1.08, 0.85, h * 0.85, 1, 0.02); x.closePath();
  }
  function fin(x, col, pts) { x.fillStyle = col; x.beginPath(); x.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 4) x.quadraticCurveTo(pts[i], pts[i + 1], pts[i + 2], pts[i + 3]); x.closePath(); x.fill(); x.stroke(); }
  // mood: 'calm' small and harmless, 'mad' can eat you, 'open' mouth open
  function body(kind, mood) { return K.sprite('fish-' + kind + mood, 2.7, function (x) {
    var f = FISH[kind], h = f.h, i; x.strokeStyle = INK; x.lineWidth = 0.065;
    if (f.shark) fin(x, f.fin, [-0.25, -h * 0.85, -0.12, -h * 2.1, -0.3, -h * 2.25, 0.2, -h * 1.6, 0.32, -h * 0.8]);
    else fin(x, f.fin, [-0.45, -h * 0.7, -0.45, -h * 1.75, -0.12, -h * 1.55, 0.3, -h * 1.5, 0.35, -h * 0.85]);
    fin(x, f.fin, [-0.3, h * 0.8, -0.5, h * 1.5, -0.28, h * 1.4, 0, h * 1.4, 0.06, h * 0.9]);
    outline(x, h); var g = x.createLinearGradient(0, -h, 0, h); g.addColorStop(0, f.back || f.col); g.addColorStop(0.42, f.col); g.addColorStop(0.72, f.low); g.addColorStop(1, f.low);
    x.fillStyle = g; x.fill(); x.save(); x.clip();
    if (f.bands) { x.fillStyle = f.bands; [-0.42, 0.42].forEach(function (b) { x.beginPath(); x.ellipse(b, -0.1, 0.09, h * 1.1, 0.15, 0, T); x.fill(); }); }
    if (f.spots) { x.fillStyle = f.spots; [[-0.4, -0.3], [-0.12, -0.5], [0.2, -0.55], [-0.2, -0.22], [0.12, -0.3]].forEach(function (p) { x.beginPath(); x.arc(p[0], p[1], 0.07, 0, T); x.fill(); }); }
    x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.ellipse(0.1, -h * 0.72, 0.42, 0.07, 0.03, 0, T); x.fill();
    if (f.shark) { x.strokeStyle = f.fin; x.lineWidth = 0.05; for (i = 0; i < 3; i++) { x.beginPath(); x.arc(0.28 - i * 0.1, 0, 0.17, -0.7, 0.7); x.stroke(); } }
    x.restore();
    x.strokeStyle = INK; x.lineWidth = 0.065; outline(x, h); x.stroke();
    // mouth
    var open = mood === 'open' || (mood === 'mad' && f.teeth);
    if (open) {
      x.fillStyle = '#6d1f3e'; x.beginPath(); x.moveTo(1.02, -0.16); x.quadraticCurveTo(0.52, 0.02, 0.6, 0.14); x.quadraticCurveTo(0.72, 0.36, 0.94, 0.3); x.quadraticCurveTo(0.86, 0.08, 1.02, -0.16); x.fill(); x.stroke();
      if (f.teeth) { x.fillStyle = '#fff'; [[0.92, -0.1], [0.8, -0.05], [0.69, 0.01]].forEach(function (p) { x.beginPath(); x.moveTo(p[0] - 0.05, p[1]); x.lineTo(p[0] + 0.05, p[1] - 0.03); x.lineTo(p[0], p[1] + 0.13); x.fill(); }); }
    } else { x.lineWidth = 0.055; x.beginPath(); x.arc(0.84, 0.08, 0.13, 0.7, 2.9); x.stroke(); }
    // eye
    var ey = -h * 0.36, er = f.me ? 0.2 : mood === 'mad' ? 0.14 : 0.16;
    x.lineWidth = 0.045; x.fillStyle = '#fff'; x.beginPath(); x.arc(0.52, ey, er, 0, T); x.fill(); x.stroke();
    x.fillStyle = mood === 'mad' ? '#d3231b' : INK; x.beginPath(); x.arc(0.57, ey + 0.01, er * 0.56, 0, T); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.arc(0.54, ey - er * 0.3, er * 0.22, 0, T); x.fill();
    if (mood === 'mad') { x.lineWidth = 0.09; x.beginPath(); x.moveTo(0.34, ey - 0.23); x.lineTo(0.72, ey - 0.08); x.stroke(); }
    if (f.me) {     // a napkin, ready for dinner, and rosy cheeks
      x.fillStyle = 'rgba(224,40,110,.35)'; x.beginPath(); x.ellipse(0.52, 0.17, 0.11, 0.07, 0, 0, T); x.fill();
      x.strokeStyle = INK; x.lineWidth = 0.05; x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0.72, 0.36); x.lineTo(0.3, 0.3); x.lineTo(0.42, 0.86); x.closePath(); x.fill(); x.stroke();
      x.fillStyle = '#e8402f'; [[0.45, 0.42], [0.58, 0.45], [0.45, 0.6]].forEach(function (p) { x.beginPath(); x.arc(p[0], p[1], 0.035, 0, T); x.fill(); });
    }
    if (f.lamp) { x.strokeStyle = f.fin; x.lineWidth = 0.06; x.beginPath(); x.moveTo(0.2, -h); x.quadraticCurveTo(0.6, -h * 1.75, 0.98, -h * 1.05); x.stroke(); x.fillStyle = '#fff6a0'; x.beginPath(); x.arc(0.99, -h * 0.98, 0.12, 0, T); x.fill(); x.strokeStyle = INK; x.lineWidth = 0.04; x.stroke(); }
  }, 120); }
  function tail(kind) { return K.sprite('tail-' + kind, 1.4, function (x) {      // joined at x = 0.4 of its own square
    var f = FISH[kind]; x.strokeStyle = INK; x.lineWidth = 0.065; x.fillStyle = f.fin; x.beginPath(); x.moveTo(0.5, -0.07); x.quadraticCurveTo(0.15, -0.12, -0.18, -0.5); x.quadraticCurveTo(-0.12, 0, -0.18, 0.5); x.quadraticCurveTo(0.15, 0.12, 0.5, 0.07); x.closePath(); x.fill(); x.stroke();
  }, 90); }
  // the belly as seen through the skin, behind what is in it
  function belly() { return K.sprite('belly', 1.1, function (x) { var g = x.createRadialGradient(-0.1, -0.12, 0.05, 0, 0, 0.5); g.addColorStop(0, '#fffdf2'); g.addColorStop(1, '#ffe08a'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 0.47, 0, T); x.fill(); x.strokeStyle = INK; x.lineWidth = 0.05; x.stroke(); }, 120); }
  function glow(n) { return K.sprite('glow' + n, 4, function (x) { var col = ['255,255,255', '255,214,70', '255,120,60', '255,70,160'][Math.min(3, n)], g = x.createRadialGradient(0, 0, 0.5, 0, 0, 1.9); g.addColorStop(0, 'rgba(' + col + ',.75)'); g.addColorStop(1, 'rgba(' + col + ',0)'); x.fillStyle = g; x.fillRect(-2, -2, 4, 4); }, 40); }

  function seeds(s) { return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  var WATER = [['#8fe3c9', '#2f9c93', '#17605f'], ['#7fe3f5', '#2a9ed0', '#15579a'], ['#5fbdf0', '#2467bd', '#122f74'], ['#3a63b5', '#1f2f78', '#0b1038']];
  // the water: drawn at half size and once per place
  function water(n, w, h) {
    var cv = K.canvas(w / 2, h / 2), x = cv.getContext('2d'), W = cv.width, H = cv.height, c = WATER[n], g = x.createLinearGradient(0, 0, 0, H), r = seeds(5 + n);
    g.addColorStop(0, c[0]); g.addColorStop(0.45, c[1]); g.addColorStop(1, c[2]); x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (var i = 0; i < 7; i++) {
      var X = W * (i + r() * 0.8) / 6.5, wd = W * (0.04 + r() * 0.08); g = x.createLinearGradient(0, 0, 0, H * 0.8);
      g.addColorStop(0, 'rgba(255,255,235,' + (n === 3 ? 0.1 : 0.2) + ')'); g.addColorStop(1, 'rgba(255,255,235,0)'); x.fillStyle = g;
      x.beginPath(); x.moveTo(X, 0); x.lineTo(X + wd, 0); x.lineTo(X + wd * 2.4 - W * 0.18, H * 0.8); x.lineTo(X - W * 0.22, H * 0.8); x.fill();
    }
    return cv;
  }
  // plants and rocks along the bottom: a strip that repeats sideways. near: 0 far away, 1 close
  function strip(n, near, w) {
    var cv = K.canvas(w, 230), x = cv.getContext('2d'), r = seeds(n * 10 + near + 3), i;
    var dark = [['#2b8a80', '#1c6a66'], ['#2280bb', '#17548f'], ['#1d53a0', '#133a7c'], ['#1b2767', '#101848']][n][near];
    function twice(X, fn) { [X, X - w, X + w].forEach(function (px) { x.save(); x.translate(px, 230); fn(); x.restore(); }); }
    function lump(X, wd, hg) { twice(X, function () { x.beginPath(); x.moveTo(-wd, 2); x.bezierCurveTo(-wd * 0.8, -hg, wd * 0.6, -hg * 1.25, wd, 2); x.fill(); }); }
    x.fillStyle = x.strokeStyle = dark; x.lineCap = 'round'; x.fillRect(0, 222, w, 10);
    for (i = 0; i < 6; i++) lump(r() * w, 60 + r() * 90, 30 + r() * 60);
    var many = near ? 7 : 10;
    for (i = 0; i < many; i++) (function (X, hg, kind, lean) {
      twice(X, function () {
        if (n === 0 || (n === 2 && kind < 0.6) || (n === 3 && kind < 0.3)) { for (var k = -1; k < 2; k++) { x.lineWidth = 11 - Math.abs(k) * 3; x.beginPath(); x.moveTo(k * 9, 0); x.bezierCurveTo(k * 22 + 14, -hg * 0.35, k * 20 - 16, -hg * 0.65, k * 26 + lean, -hg * (1 - Math.abs(k) * 0.25)); x.stroke(); } }
        else if (n === 1) {
          if (kind < 0.5) { x.lineWidth = 13; (function br(l, a, px, py, d) { var qx = px + Math.sin(a) * l, qy = py - Math.cos(a) * l; x.lineWidth = 5 + d * 4; x.beginPath(); x.moveTo(px, py); x.lineTo(qx, qy); x.stroke(); if (d) { br(l * 0.72, a - 0.5, qx, qy, d - 1); br(l * 0.72, a + 0.45, qx, qy, d - 1); } })(hg * 0.36, 0, 0, 0, 3); }
          else { x.beginPath(); x.arc(0, -hg * 0.25, hg * 0.33, 0, T); x.fill(); x.fillRect(-9, -hg * 0.2, 18, hg * 0.2); }
        } else { x.beginPath(); x.moveTo(-26, 0); x.lineTo(-12, -hg); x.lineTo(6, -hg * 0.9); x.lineTo(28, 0); x.fill(); }
      });
    })(w * (i + r() * 0.7) / many, (near ? 90 : 120) + r() * 90, r(), (r() - 0.5) * 50);
    return cv;
  }
  function bubble() { return K.sprite('bubble', 2.2, function (x) { x.fillStyle = 'rgba(255,255,255,.16)'; x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 0.12; x.beginPath(); x.arc(0, 0, 0.95, 0, T); x.fill(); x.stroke(); x.fillStyle = 'rgba(255,255,255,.8)'; x.beginPath(); x.arc(-0.35, -0.38, 0.2, 0, T); x.fill(); }, 24); }
  root.Art = { FISH: FISH, body: body, tail: tail, belly: belly, glow: glow, water: water, strip: strip, bubble: bubble };
})(window);
