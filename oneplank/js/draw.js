/* Drawing helpers for One Plank Short (canvas only, no game state). */
(function (root) {
  'use strict';
  var D = {};

  function rr(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  D.rr = rr;

  // a piece made of cells (grid coords) drawn at pixel origin ox,oy with cell size s
  D.piece = function (g, shape, cells, ox, oy, s, opt) {
    opt = opt || {};
    var minx = Infinity, miny = Infinity, maxx = -Infinity, maxy = -Infinity;
    cells.forEach(function (c) { minx = Math.min(minx, c[0]); miny = Math.min(miny, c[1]); maxx = Math.max(maxx, c[0]); maxy = Math.max(maxy, c[1]); });
    var x = ox + minx * s, y = oy + miny * s, w = (maxx - minx + 1) * s, h = (maxy - miny + 1) * s, p = Math.max(1, s * 0.06);
    g.save();
    if (opt.alpha !== undefined) g.globalAlpha = opt.alpha;
    if (shape === 'c' || shape === 'b') {
      g.fillStyle = shape === 'b' ? '#b9783d' : '#d39a55';
      rr(g, x + p, y + p, w - 2 * p, h - 2 * p, s * 0.12); g.fill();
      g.strokeStyle = '#7a4a20'; g.lineWidth = Math.max(1.5, s * 0.08); g.stroke();
      var q = s * 0.22;
      g.beginPath(); g.moveTo(x + q, y + q); g.lineTo(x + w - q, y + h - q); g.moveTo(x + w - q, y + q); g.lineTo(x + q, y + h - q);
      g.strokeStyle = 'rgba(122,74,32,.55)'; g.lineWidth = Math.max(1.5, s * 0.1); g.stroke();
    } else {
      var vert = h > w;
      var grd = vert ? g.createLinearGradient(x, 0, x + w, 0) : g.createLinearGradient(0, y, 0, y + h);
      grd.addColorStop(0, '#e2a865'); grd.addColorStop(1, '#b97636');
      g.fillStyle = grd;
      rr(g, x + p, y + p * 1.5, w - 2 * p, h - 3 * p, s * 0.18); g.fill();
      g.strokeStyle = '#7a4a20'; g.lineWidth = Math.max(1.5, s * 0.07); g.stroke();
      // grain
      g.strokeStyle = 'rgba(122,74,32,.35)'; g.lineWidth = Math.max(1, s * 0.04);
      g.beginPath();
      if (vert) { g.moveTo(x + w * 0.4, y + s * 0.3); g.lineTo(x + w * 0.4, y + h - s * 0.4); g.moveTo(x + w * 0.62, y + s * 0.6); g.lineTo(x + w * 0.62, y + h - s * 0.25); }
      else { g.moveTo(x + s * 0.3, y + h * 0.4); g.lineTo(x + w - s * 0.4, y + h * 0.4); g.moveTo(x + s * 0.6, y + h * 0.63); g.lineTo(x + w - s * 0.25, y + h * 0.63); }
      g.stroke();
      // nails at the ends
      g.fillStyle = '#5b3a1c';
      var n = Math.max(1.2, s * 0.07);
      if (vert) { g.beginPath(); g.arc(x + w / 2, y + s * 0.25, n, 0, 7); g.arc(x + w / 2, y + h - s * 0.25, n, 0, 7); g.fill(); }
      else { g.beginPath(); g.arc(x + s * 0.25, y + h / 2, n, 0, 7); g.arc(x + w - s * 0.25, y + h / 2, n, 0, 7); g.fill(); }
    }
    if (opt.tint) { g.globalAlpha = 0.35; g.fillStyle = opt.tint; rr(g, x + p, y + p, w - 2 * p, h - 2 * p, s * 0.12); g.fill(); }
    g.restore();
  };

  // dotted outline of a piece (hints and the guided start)
  D.outline = function (g, cells, ox, oy, s, color, t) {
    var minx = Infinity, miny = Infinity, maxx = -Infinity, maxy = -Infinity;
    cells.forEach(function (c) { minx = Math.min(minx, c[0]); miny = Math.min(miny, c[1]); maxx = Math.max(maxx, c[0]); maxy = Math.max(maxy, c[1]); });
    g.save();
    g.setLineDash([s * 0.18, s * 0.14]); g.lineDashOffset = -(t || 0) * 20;
    g.strokeStyle = color; g.lineWidth = Math.max(2, s * 0.09);
    g.fillStyle = color.replace('1)', '0.18)');
    rr(g, ox + minx * s + 3, oy + miny * s + 3, (maxx - minx + 1) * s - 6, (maxy - miny + 1) * s - 6, s * 0.15);
    g.fill(); g.stroke();
    g.restore();
  };

  // the little walker: Pip with a red hat and a backpack
  D.walker = function (g, x, y, s, t, mood) {
    // x,y = feet centre
    var bob = Math.sin(t * 14) * s * 0.04, k = s / 40;
    g.save(); g.translate(x, y + bob);
    // legs
    var sw = Math.sin(t * 14) * 5 * k;
    g.strokeStyle = '#3d3d5c'; g.lineWidth = 4 * k; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-3 * k, -12 * k); g.lineTo(-3 * k + sw, 0); g.moveTo(3 * k, -12 * k); g.lineTo(3 * k - sw, 0); g.stroke();
    // backpack
    g.fillStyle = '#4a8f3a'; rr(g, -12 * k, -27 * k, 8 * k, 13 * k, 3 * k); g.fill();
    // body
    g.fillStyle = '#3b7fd4'; rr(g, -7 * k, -28 * k, 14 * k, 17 * k, 5 * k); g.fill();
    // head
    g.fillStyle = '#f2c79b'; g.beginPath(); g.arc(0, -34 * k, 7.5 * k, 0, 7); g.fill();
    // hat
    g.fillStyle = '#e0533d'; g.beginPath(); g.arc(0, -37 * k, 8 * k, Math.PI, 0); g.fill();
    g.beginPath(); g.arc(0, -46 * k, 2.5 * k, 0, 7); g.fill();
    // face
    g.fillStyle = '#3b2a1a';
    g.beginPath(); g.arc(3 * k, -34 * k, 1.2 * k, 0, 7); g.fill();
    g.strokeStyle = '#3b2a1a'; g.lineWidth = 1.2 * k; g.beginPath();
    if (mood === 'oh') g.arc(4 * k, -30 * k, 1.6 * k, 0, 7); else g.arc(3.5 * k, -31.5 * k, 2.2 * k, 0.2, Math.PI - 0.2);
    g.stroke();
    g.restore();
  };

  // ground: rock, grass on top, the river, the sky
  D.scene = function (g, level, ox, oy, s, t, showZone) {
    var m = level.map, rows = m.length, cols = m[0].length;
    var w = cols * s, h = rows * s;
    var sky = g.createLinearGradient(0, oy, 0, oy + h);
    sky.addColorStop(0, '#bfe6fb'); sky.addColorStop(1, '#e9f7ff');
    g.fillStyle = sky; g.fillRect(ox, oy, w, h);
    // far hills
    g.fillStyle = 'rgba(120,180,110,.35)';
    g.beginPath(); g.moveTo(ox, oy + s * 3.2);
    for (var i = 0; i <= 12; i++) g.lineTo(ox + w * i / 12, oy + s * (2.4 + Math.sin(i * 1.7) * 0.5));
    g.lineTo(ox + w, oy + h); g.lineTo(ox, oy + h); g.fill();
    // the chasm behind the build zone
    for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) {
      var ch = m[y][x];
      if (ch === '.' || ch === '~') {
        var dep = y / rows;
        g.fillStyle = 'rgba(70,90,110,' + (0.1 + dep * 0.35) + ')';
        g.fillRect(ox + x * s, oy + y * s, s + 0.5, s + 0.5);
      }
    }
    if (showZone) {
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1;
      for (y = 0; y < rows; y++) for (x = 0; x < cols; x++) if (m[y][x] === '.') g.strokeRect(ox + x * s + 0.5, oy + y * s + 0.5, s - 1, s - 1);
    }
    // water
    for (x = 0; x < cols; x++) for (y = 0; y < rows; y++) if (m[y][x] === '~') {
      var wy = oy + y * s + Math.sin(t * 2 + x) * s * 0.06;
      g.fillStyle = '#4fa3d9'; g.fillRect(ox + x * s, wy + s * 0.15, s + 0.5, oy + (y + 1) * s - wy - s * 0.15);
      g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(ox + x * s + s * ((t * 0.3 + x * 0.37) % 1) * 0.6, wy + s * 0.25, s * 0.25, s * 0.05);
    }
    // rock
    for (y = 0; y < rows; y++) for (x = 0; x < cols; x++) if (m[y][x] === '#') {
      var px = ox + x * s, py = oy + y * s;
      g.fillStyle = ((x * 7 + y * 3) % 5 === 0) ? '#9c7a5b' : '#a8855f';
      g.fillRect(px, py, s + 0.5, s + 0.5);
      g.fillStyle = 'rgba(80,55,35,.25)';
      g.beginPath(); g.arc(px + s * (0.3 + ((x * 13 + y * 7) % 5) / 12), py + s * (0.35 + ((x * 5 + y * 11) % 4) / 10), s * 0.09, 0, 7); g.fill();
      var above = y > 0 ? m[y - 1][x] : ' ';
      if (above !== '#') {
        g.fillStyle = above === ' ' || above === 'S' || above === 'G' ? '#6dbb4a' : '#8fae6a';
        g.fillRect(px, py, s + 0.5, s * 0.22);
        g.fillStyle = '#5aa33c';
        for (var b = 0; b < 3; b++) { g.beginPath(); g.moveTo(px + s * (0.15 + b * 0.33), py + s * 0.2); g.lineTo(px + s * (0.22 + b * 0.33), py - s * 0.08); g.lineTo(px + s * (0.29 + b * 0.33), py + s * 0.2); g.fill(); }
      }
      // shade the side that faces the chasm
      if (x + 1 < cols && m[y][x + 1] !== '#' && m[y][x + 1] !== ' ') { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(px + s * 0.8, py, s * 0.2, s); }
      if (x > 0 && m[y][x - 1] !== '#' && m[y][x - 1] !== ' ') { g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(px, py, s * 0.2, s); }
    }
    // the goal flag
    for (y = 0; y < rows; y++) for (x = 0; x < cols; x++) if (m[y][x] === 'G') {
      var fx = ox + x * s + s * 0.55, fy = oy + (y + 1) * s;
      g.strokeStyle = '#6b4a2a'; g.lineWidth = Math.max(2, s * 0.07);
      g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx, fy - s * 1.2); g.stroke();
      g.fillStyle = '#ffc83d';
      g.beginPath(); g.moveTo(fx, fy - s * 1.2); g.lineTo(fx - s * 0.5 + Math.sin(t * 4) * s * 0.05, fy - s * 1.0); g.lineTo(fx, fy - s * 0.8); g.fill();
    }
  };

  // the three pictures on the home screen
  D.pic = function (cv, which) {
    var g = cv.getContext('2d'), W = cv.width, H = cv.height, s = 12;
    g.clearRect(0, 0, W, H);
    var gs = g.createLinearGradient(0, 0, 0, H); gs.addColorStop(0, '#bfe6fb'); gs.addColorStop(1, '#e9f7ff');
    g.fillStyle = gs; rr(g, 0, 0, W, H, 10); g.fill();
    function ground() {
      g.fillStyle = '#a8855f'; g.fillRect(0, 48, 18, 32); g.fillRect(78, 48, 18, 32);
      g.fillStyle = '#6dbb4a'; g.fillRect(0, 46, 18, 4); g.fillRect(78, 46, 18, 4);
      g.fillStyle = '#4fa3d9'; g.fillRect(18, 72, 60, 8);
    }
    if (which === 'bag') {
      // a sack with planks sticking out
      [[-0.35, '#e2a865'], [0, '#c98a4b'], [0.35, '#d39a55']].forEach(function (p) {
        g.save(); g.translate(48, 50); g.rotate(p[0]); g.fillStyle = p[1]; rr(g, -4, -38, 8, 36, 2); g.fill(); g.restore();
      });
      g.fillStyle = '#c7a26b'; g.beginPath(); g.moveTo(26, 40); g.quadraticCurveTo(48, 30, 70, 40); g.lineTo(76, 72); g.quadraticCurveTo(48, 80, 20, 72); g.fill();
      g.strokeStyle = '#8a6a3a'; g.lineWidth = 2; g.beginPath(); g.moveTo(28, 44); g.quadraticCurveTo(48, 50, 68, 44); g.stroke();
    } else if (which === 'build') {
      ground();
      D.piece(g, 'p5', [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0]], 12, 36, s);
      D.piece(g, 'p3', [[0, 0], [0, 1]], 42, 48, s);
      // a hand
      g.font = '22px sans-serif'; g.fillText('👆', 52, 76);
    } else {
      ground();
      D.piece(g, 'p5', [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0]], 12, 36, s);
      D.piece(g, 'p3', [[0, 0], [0, 1]], 42, 48, s);
      D.walker(g, 60, 36, 20, 0.3);
      g.font = '14px sans-serif'; g.fillText('⭐', 72, 18); g.fillText('⭐', 54, 14); g.fillText('⭐', 36, 18);
    }
  };

  root.Draw = D;
})(this);
