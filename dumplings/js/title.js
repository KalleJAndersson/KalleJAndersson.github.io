/*
 * The title picture: a dumpling stall at an evening market, drawn on a canvas.
 * It fills the window on phones and computers. The stall is built around the
 * page's own elements: the counter top follows #counter, the sign follows h1.
 */
(function (root) {
  'use strict';
  var TAU = Math.PI * 2;

  function create(art) {
    var doc = root.document;
    var canvas = doc.getElementById('titleArt'), g = canvas.getContext('2d');
    var counter = doc.getElementById('counter'), sign = doc.querySelector('#title h1'), box = doc.getElementById('title');
    var back = doc.createElement('canvas'), key = '', W, H, dpr, cx, half, top, signBox;
    var calm = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var specks = [1, 2, 3, 4, 5, 6].map(art.specks);
    var steps = {};
    [].forEach.call(doc.querySelectorAll('canvas[data-step]'), function (c) { steps[c.getAttribute('data-step')] = c.getContext('2d'); });

    function rr(c, x, y, w, h, r) {
      c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
      c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
    }
    function box4(c, x, y, w, h, r, fill) { rr(c, x, y, w, h, r); c.fillStyle = fill; c.fill(); }
    function dot(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
    function oval(c, x, y, a, b, fill) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, TAU); c.fill(); }
    function glow(c, x, y, r, rgb, a) {
      var k = c.createRadialGradient(x, y, 0, x, y, r);
      k.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); k.addColorStop(1, 'rgba(' + rgb + ',0)');
      c.fillStyle = k; c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    function wood(c, x, y, w, h, a, b, gap) {
      var k = c.createLinearGradient(0, y, 0, y + h); k.addColorStop(0, a); k.addColorStop(1, b);
      c.fillStyle = k; c.fillRect(x, y, w, h);
      c.fillStyle = 'rgba(50,20,5,.28)';
      for (var i = gap; i < w; i += gap) c.fillRect(x + i, y, 2, h);
      c.fillStyle = 'rgba(255,220,160,.1)';
      for (i = gap; i < w; i += gap) c.fillRect(x + i + 2, y, 2, h);
    }

    function measure() {
      W = box.clientWidth; H = box.clientHeight;
      dpr = Math.min(2, root.devicePixelRatio || 1);
      var o = box.getBoundingClientRect(), r = counter.getBoundingClientRect(), s = sign.getBoundingClientRect();
      top = Math.round(r.top - o.top); cx = W / 2; half = Math.min(W / 2, 330);
      signBox = { x: s.left - o.left, y: s.top - o.top, w: s.width, h: s.height };
      return [W, H, dpr, top, Math.round(signBox.y), Math.round(signBox.w)].join();
    }

    // ---- the parts that stand still

    function street(c) {
      var i, k = c.createLinearGradient(0, 0, 0, top + 60);
      k.addColorStop(0, '#2b2350'); k.addColorStop(0.45, '#6b3d6e'); k.addColorStop(0.8, '#d9705a'); k.addColorStop(1, '#f7b06a');
      c.fillStyle = k; c.fillRect(0, 0, W, H);
      for (i = 0; i < 60; i++) dot(c, (i * 197.3) % W, (i * 71.7) % (top * 0.6), 0.6 + i % 3 * 0.5, 'rgba(255,240,210,.7)');
      var mx = Math.max(cx + half + 90, 0);
      if (mx < W - 40) { glow(c, mx, 110, 130, '255,236,190', 0.5); dot(c, mx, 110, 34, '#fff0cc'); dot(c, mx - 10, 102, 6, '#f3ddb0'); dot(c, mx + 9, 118, 8, '#f3ddb0'); }
      // two rows of rooftops with upturned eaves and lit windows
      [[0.52, '#4e2f5c', 118, 90], [0.74, '#3a2146', 150, 112]].forEach(function (row, n) {
        for (var x = -40 - n * 60, j = 0; x < W + 40; j++) {
          var w = row[2] + (j * 53 + n * 31) % 60, h = row[3] + (j * 37) % 70, y = top * row[0] + 60 - (j * 29 % 50);
          c.fillStyle = row[1];
          c.fillRect(x + 10, y, w - 20, H - y);
          c.beginPath(); c.moveTo(x - 14, y + 6); c.quadraticCurveTo(x + 12, y, x + w * 0.24, y - 26); c.lineTo(x + w * 0.76, y - 26);
          c.quadraticCurveTo(x + w - 12, y, x + w + 14, y + 6); c.lineTo(x + w + 4, y + 13); c.lineTo(x - 4, y + 13); c.fill();
          for (var a = 0; a < 3; a++) for (var b = 0; b < 5; b++) if ((a * 5 + b * 3 + j) % 4) box4(c, x + 22 + a * (w - 44) / 3, y + 26 + b * 38, 13, 18, 2, (a + b + j) % 3 ? '#ffc566' : '#ff9a52');
          x += w + 6;
        }
      });
      // paving
      k = c.createLinearGradient(0, top + 40, 0, H); k.addColorStop(0, '#6a3b4c'); k.addColorStop(1, '#2e1a2e');
      c.fillStyle = k; c.fillRect(0, top + 70, W, H);
      c.strokeStyle = 'rgba(255,190,130,.13)'; c.lineWidth = 2;
      for (i = 0; i < 9; i++) { c.beginPath(); c.moveTo(0, top + 78 + i * i * 7); c.lineTo(W, top + 78 + i * i * 7); c.stroke(); }
      glow(c, cx, top + 120, half * 1.9, '255,170,80', 0.35);
      // neighbours on wide screens: a tea stall and a noodle cart
      if (W > half * 2 + 240) { neighbour(c, cx - half - 150, top + 96, '#4f8a86', '#f3e2bd', '茶'); neighbour(c, cx + half + 150, top + 96, '#d98f35', '#fff0d0', '面'); }
      if (W > half * 2 + 760) { neighbour(c, cx - half - 390, top + 70, '#8a5a8e', '#f6dfe0', '花'); neighbour(c, cx + half + 390, top + 70, '#5d7fa8', '#e6eef2', '魚'); }
    }

    function neighbour(c, x, y, col, pale, word) {
      glow(c, x, y - 60, 170, '255,190,100', 0.4);
      c.fillStyle = '#4a2a1c'; c.fillRect(x - 88, y - 170, 8, 170); c.fillRect(x + 80, y - 170, 8, 170);
      c.fillStyle = '#a8653f'; c.fillRect(x - 80, y - 170, 160, 120); glow(c, x, y - 100, 90, '255,205,120', 0.5);
      c.fillStyle = '#4a2a1c'; c.fillRect(x - 78, y - 104, 156, 5);
      for (var i = 0; i < 7; i++) { box4(c, x - 70 + i * 21, y - 122, 14, 18, 4, ['#c9604d', '#f3e2bd', '#6f9a8d', '#e2b04a'][i % 4]); oval(c, x - 63 + i * 21, y - 122, 6, 2.4, '#fff4d8'); }
      wood(c, x - 98, y - 56, 196, 66, '#8a5230', '#5b3018', 28); box4(c, x - 104, y - 62, 208, 11, 4, '#b87a44');
      dot(c, x, y - 22, 20, pale); c.fillStyle = col; c.font = 'bold 24px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(word, x, y - 21); c.textBaseline = 'alphabetic';
      awning(c, x - 108, y - 200, 216, 36, 8, col, pale);
    }

    function awning(c, x, y, w, h, n, a, b) {
      var u = w / n, i;
      c.save(); c.shadowColor = 'rgba(30,10,10,.45)'; c.shadowBlur = 14; c.shadowOffsetY = 8;
      c.fillStyle = b; c.fillRect(x + 6, y, w - 12, h); c.restore();
      for (i = 0; i < n; i++) {
        c.fillStyle = i % 2 ? b : a;
        c.beginPath(); c.moveTo(x + 14 + i * (w - 28) / n, y); c.lineTo(x + 14 + (i + 1) * (w - 28) / n, y); c.lineTo(x + (i + 1) * u, y + h);
        c.arc(x + (i + 0.5) * u, y + h, u / 2, 0, Math.PI); c.closePath(); c.fill();
      }
      var k = c.createLinearGradient(0, y, 0, y + h); k.addColorStop(0, 'rgba(255,255,255,.22)'); k.addColorStop(1, 'rgba(60,15,5,.2)');
      c.fillStyle = k; c.beginPath(); c.moveTo(x + 14, y); c.lineTo(x + w - 14, y); c.lineTo(x + w, y + h); c.lineTo(x, y + h); c.fill();
      box4(c, x + 6, y - 7, w - 12, 10, 4, '#6b3a1e');
    }

    function stall(c) {
      var l = cx - half, w = half * 2, aw = signBox.y + signBox.h * 0.62, i, x;
      // inside: warm back wall, shelves with jars and bowls, a lucky cat
      var k = c.createLinearGradient(0, aw, 0, top); k.addColorStop(0, '#7a3f28'); k.addColorStop(1, '#c47a45');
      c.fillStyle = k; c.fillRect(l + 10, aw, w - 20, top - aw + 10);
      c.fillStyle = 'rgba(60,20,8,.2)'; for (i = 0; i < w; i += 34) c.fillRect(l + 10 + i, aw, 2, top - aw);
      glow(c, cx, top - 60, half * 1.05, '255,205,120', 0.75);
      var sy = aw + (top - aw) * 0.46;
      [[l + 22, half * 0.52], [cx + half - 22 - half * 0.52, half * 0.52]].forEach(function (s, n) {
        c.fillStyle = '#54290f'; c.fillRect(s[0], sy, s[1], 6); c.fillStyle = '#a5683a'; c.fillRect(s[0], sy, s[1], 2);
        if (n === 0) {
          for (var q = 0; q < 3; q++) {
            var jx = s[0] + 5 + q * (s[1] - 8) / 3, jw = (s[1] - 8) / 3 - 5;
            box4(c, jx, sy - 34, jw, 34, 6, 'rgba(235,245,240,.55)'); box4(c, jx + 3, sy - 22, jw - 6, 20, 4, ['#e39b8a', '#a9cf7c', '#9b7457'][q]); box4(c, jx - 1, sy - 39, jw + 2, 8, 3, '#c9423b');
          }
        } else {
          cat(c, s[0] + s[1] * 0.3, sy, 0.8);
          for (q = 0; q < 4; q++) { x = s[0] + s[1] * 0.78; box4(c, x - 17, sy - 9 - q * 8, 34, 8, 4, q % 2 ? '#f4f1ea' : '#7fa3cc'); }
        }
      });
      // posts, counter
      wood(c, l + 2, aw, 14, H - aw, '#8a4f2a', '#5b2f16', 99); wood(c, l + w - 16, aw, 14, H - aw, '#8a4f2a', '#5b2f16', 99);
      wood(c, l, top + 10, w, H - top, '#a4562f', '#6e3218', half / 4);
      k = c.createLinearGradient(0, top + 12, 0, top + 44); k.addColorStop(0, 'rgba(40,12,4,.55)'); k.addColorStop(1, 'rgba(40,12,4,0)'); c.fillStyle = k; c.fillRect(l, top + 12, w, 34);
      box4(c, l - 8, top - 6, w + 16, 20, 6, '#d99a5c'); box4(c, l - 8, top - 6, w + 16, 6, 3, '#f2c48a');
      // little sauce dish, chopsticks and a plate of raw ones on the counter
      var side = half * 0.83;
      oval(c, cx - side, top - 6, 25, 6, '#dfe7ea'); oval(c, cx - side, top - 9, 24, 6, '#fff'); oval(c, cx - side, top - 9, 17, 4, '#5a2a18');
      c.lineCap = 'round'; c.strokeStyle = '#c8423b'; c.lineWidth = 4; c.beginPath(); c.moveTo(cx - side - 26, top - 3); c.lineTo(cx - side + 34, top - 17); c.moveTo(cx - side - 20, top + 1); c.lineTo(cx - side + 38, top - 10); c.stroke();
      oval(c, cx + side, top - 5, 30, 6, '#dfe7ea'); oval(c, cx + side, top - 8, 29, 6, '#fff');
      art.dumpling(c, cx + side - 11, top - 17, 15, 'halfmoon', art.ideal('halfmoon', 5, null), 1, 'veg', specks[1], { steamed: true });
      art.dumpling(c, cx + side + 11, top - 16, 15, 'halfmoon', art.ideal('halfmoon', 5, null), 1, 'shrimp', specks[2], { steamed: true });
      // awning and the sign board behind the title
      awning(c, l - 12, signBox.y + signBox.h * 0.28, w + 24, signBox.h * 0.62, 10, '#c8352f', '#fff0d8');
      var b = { x: signBox.x - 24, y: signBox.y - 10, w: signBox.w + 48, h: signBox.h + 18 };
      c.save(); c.shadowColor = 'rgba(30,8,4,.6)'; c.shadowBlur = 18; c.shadowOffsetY = 7; box4(c, b.x, b.y, b.w, b.h, 18, '#6b3216'); c.restore();
      box4(c, b.x + 5, b.y + 5, b.w - 10, b.h - 10, 13, '#ffe9bf'); rr(c, b.x + 10, b.y + 10, b.w - 20, b.h - 20, 9); c.strokeStyle = '#d99a3c'; c.lineWidth = 2; c.stroke();
    }

    function cat(c, x, y, s) {
      c.save(); c.translate(x, y); c.scale(s, s);
      oval(c, 0, -16, 17, 17, '#fffaf0'); dot(c, 0, -38, 15, '#fffaf0');
      c.fillStyle = '#fffaf0'; c.beginPath(); c.moveTo(-14, -42); c.lineTo(-12, -58); c.lineTo(-2, -50); c.moveTo(14, -42); c.lineTo(12, -58); c.lineTo(2, -50); c.fill();
      c.fillStyle = '#e8705f'; c.beginPath(); c.moveTo(-11, -47); c.lineTo(-10, -54); c.lineTo(-5, -50); c.moveTo(11, -47); c.lineTo(10, -54); c.lineTo(5, -50); c.fill();
      c.strokeStyle = '#4a2c1d'; c.lineWidth = 2; c.lineCap = 'round';
      [-6, 6].forEach(function (e) { c.beginPath(); c.arc(e, -38, 3, Math.PI, TAU); c.stroke(); });
      dot(c, 0, -33, 1.7, '#e8705f'); dot(c, -10, -33, 2.6, 'rgba(240,130,110,.6)'); dot(c, 10, -33, 2.6, 'rgba(240,130,110,.6)');
      c.fillStyle = '#c8352f'; c.fillRect(-12, -26, 24, 4); dot(c, 0, -21, 4, '#f4b740'); oval(c, 0, -9, 7, 9, '#f4b740');
      c.restore();
    }

    // ---- the parts that move

    function lantern(c, x, y, s, t, i) {
      var sway = calm ? 0 : Math.sin(t * 1.1 + i * 1.7) * 0.07;
      c.save(); c.translate(x, y); c.rotate(sway);
      glow(c, 0, 30 * s, 66 * s, '255,150,70', 0.5 + (calm ? 0 : Math.sin(t * 2.3 + i) * 0.06));
      c.fillStyle = '#4a2214'; c.fillRect(-1, 0, 2, 12 * s);
      var k = c.createRadialGradient(0, 30 * s, 2, 0, 30 * s, 26 * s); k.addColorStop(0, '#ffd27a'); k.addColorStop(0.45, '#f2603c'); k.addColorStop(1, '#c02c28');
      oval(c, 0, 30 * s, 22 * s, 18 * s, k);
      c.strokeStyle = 'rgba(130,20,15,.4)'; c.lineWidth = 1.4;
      [7, 15].forEach(function (a) { c.beginPath(); c.ellipse(0, 30 * s, a * s, 18 * s, 0, 0, TAU); c.stroke(); });
      box4(c, -10 * s, 10 * s, 20 * s, 5 * s, 2, '#f4b740'); box4(c, -10 * s, 45 * s, 20 * s, 5 * s, 2, '#f4b740');
      c.strokeStyle = '#f4b740'; c.lineWidth = 2; [-4, 0, 4].forEach(function (a) { c.beginPath(); c.moveTo(a * s, 50 * s); c.lineTo(a * s, (62 + Math.abs(a) * -0.8) * s); c.stroke(); });
      c.restore();
    }
    function string(c, x0, y0, x1, y1, sag, n, s, t) {
      c.strokeStyle = '#3a1a14'; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag * 2, x1, y1); c.stroke();
      for (var i = 0; i < n; i++) { var u = (i + 0.5) / n, v = 1 - u; lantern(c, v * v * x0 + 2 * u * v * (x0 + x1) / 2 + u * u * x1, v * v * y0 + 2 * u * v * ((y0 + y1) / 2 + sag * 2) + u * u * y1, s, t, i + x0); }
    }

    function face(c, x, y, s, t, i) {
      var shut = !calm && (t * 0.9 + i * 1.37) % 3.4 < 0.13;
      c.strokeStyle = '#4a2c1d'; c.lineWidth = 2.2 * s; c.lineCap = 'round';
      [-9, 9].forEach(function (e) {
        if (shut) { c.beginPath(); c.moveTo(x + (e - 3) * s, y); c.lineTo(x + (e + 3) * s, y); c.stroke(); }
        else { dot(c, x + e * s, y, 3.1 * s, '#4a2c1d'); dot(c, x + (e + 1) * s, y - 1.1 * s, 1.1 * s, '#fff'); }
      });
      c.beginPath(); c.arc(x, y + 2.5 * s, 4 * s, 0.2, Math.PI - 0.2); c.stroke();
      oval(c, x - 15 * s, y + 5 * s, 4 * s, 2.6 * s, 'rgba(240,120,100,.5)'); oval(c, x + 15 * s, y + 5 * s, 4 * s, 2.6 * s, 'rgba(240,120,100,.5)');
    }

    /** One bamboo tier, seen a little from above. */
    function tier(c, x, y, w, h) {
      var ry = w * 0.13, k = c.createLinearGradient(x - w, 0, x + w, 0);
      k.addColorStop(0, '#b07a35'); k.addColorStop(0.35, '#eccb86'); k.addColorStop(0.7, '#d5a758'); k.addColorStop(1, '#94622a');
      c.fillStyle = k; c.beginPath(); c.moveTo(x - w, y - h); c.lineTo(x - w, y); c.ellipse(x, y, w, ry, 0, Math.PI, 0, true); c.lineTo(x + w, y - h); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(110,66,20,.6)'; c.lineWidth = 2;
      [0.16, 0.84].forEach(function (q) { c.beginPath(); c.ellipse(x, y - h * q, w, ry, 0, 0, Math.PI); c.stroke(); });
      c.lineWidth = 1; c.strokeStyle = 'rgba(110,66,20,.32)';
      for (var i = 1; i < 14; i++) { var a = i / 14 * Math.PI; c.beginPath(); c.moveTo(x + Math.cos(a) * w, y - h * 0.84 + Math.sin(a) * ry); c.lineTo(x + Math.cos(a) * w, y - h * 0.16 + Math.sin(a) * ry); c.stroke(); }
    }

    function steamer(c, x, base, w, t, tall) {
      var h = w * 0.27, i, n = tall ? 3 : 2, ry = w * 0.13, y = base;
      oval(c, x, base + 1, w * 1.08, ry * 1.05, 'rgba(50,18,5,.4)');
      for (i = 0; i < n; i++) { tier(c, x, y, w, h); y -= h; }
      // open top tier: rim, paper, dumplings that bob in the steam
      oval(c, x, y, w, ry, '#8f5f28'); oval(c, x, y, w * 0.94, ry * 0.88, '#5b3514'); oval(c, x, y + 2, w * 0.9, ry * 0.8, '#fff6df');
      var kinds = [['purse', 8, 'shrimp', -0.5, -0.2, 0.3], ['purse', 8, 'veg', 0.5, -0.2, 0.3], ['purse', 8, 'pork', 0, 0.02, 0.37]];
      kinds.forEach(function (d, j) {
        var r = w * d[5], bob = calm ? 0 : Math.sin(t * 1.8 + j * 2.1) * 2, px = x + d[3] * w, py = y + d[4] * ry - r * 0.42 + bob;
        c.save(); c.translate(px, py); c.scale(1.12, 0.98 + (calm ? 0 : Math.sin(t * 1.8 + j * 2.1 + 1) * 0.02));
        bun(c, r, ['#fbe3d2', '#eaf0d2', '#fff6e6'][j]);
        face(c, 0, r * 0.2, r / 34, t, j);
        c.restore();
      });
      // front wall over their feet
      c.save(); c.beginPath(); c.rect(x - w, y, w * 2, h * 2); c.clip();
      c.beginPath(); c.ellipse(x, y, w, ry, 0, 0, Math.PI); c.ellipse(x, y - 1, w * 0.93, ry * 0.72, 0, Math.PI, 0, true); c.closePath();
      var k = c.createLinearGradient(x - w, 0, x + w, 0); k.addColorStop(0, '#c08a42'); k.addColorStop(0.4, '#f4d798'); k.addColorStop(1, '#a87232'); c.fillStyle = k; c.fill(); c.restore();
      return y;
    }

    /** A pleated purse dumpling seen from the front. */
    function bun(c, r, tint) {
      var k = c.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r * 1.15); k.addColorStop(0, '#fffdf8'); k.addColorStop(0.7, tint); k.addColorStop(1, '#dcbd92');
      c.fillStyle = k; c.beginPath(); c.moveTo(-r * 0.2, -r * 0.92); c.bezierCurveTo(-r * 0.55, -r * 0.62, -r * 1.02, -r * 0.4, -r, r * 0.16); c.bezierCurveTo(-r * 0.98, r * 0.72, r * 0.98, r * 0.72, r, r * 0.16); c.bezierCurveTo(r * 1.02, -r * 0.4, r * 0.55, -r * 0.62, r * 0.2, -r * 0.92); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(150,105,60,.75)'; c.lineWidth = Math.max(1.4, r * 0.045); c.lineCap = 'round'; c.stroke();
      c.strokeStyle = 'rgba(160,115,70,.55)';
      [-0.72, -0.42, -0.14, 0.14, 0.42, 0.72].forEach(function (a) { c.beginPath(); c.moveTo(a * r * 0.2, -r * 0.84); c.quadraticCurveTo(a * r * 0.75, -r * 0.6, a * r * 1.02, -r * (0.2 - Math.abs(a) * 0.05)); c.stroke(); });
      c.fillStyle = '#f6e3c4'; c.beginPath(); c.moveTo(-r * 0.24, -r * 0.86);
      for (var i = 0; i < 4; i++) c.quadraticCurveTo(-r * 0.24 + r * 0.12 * (i + 0.5), -r * 1.2, -r * 0.24 + r * 0.12 * (i + 1), -r * 0.95);
      c.lineTo(r * 0.24, -r * 0.86); c.quadraticCurveTo(0, -r * 0.74, -r * 0.24, -r * 0.86); c.fill(); c.strokeStyle = 'rgba(150,105,60,.75)'; c.stroke();
    }

    function steam(c, x, y, w, tall, t) {
      for (var i = 0; i < 9; i++) {
        var u = ((calm ? 0.35 : t * 0.13) + i / 9) % 1, px = x + ((i * 0.37) % 1 - 0.5) * w * 1.5 + Math.sin(u * 5 + i * 2) * 16, py = y - u * tall, r = 20 + u * w * 0.42;
        glow(c, px, py, r, '255,250,240', 0.3 * Math.sin(Math.PI * u));
      }
    }

    // ---- three small moving pictures: fill, pinch, steam

    function hand(c, x, y, down) {
      c.save(); c.translate(x, y + (down ? 0 : -9)); c.rotate(-0.35);
      c.fillStyle = '#ffd9b8'; c.strokeStyle = '#8a5a3c'; c.lineWidth = 3; c.lineJoin = 'round';
      rr(c, -8, 0, 17, 44, 8); c.fill(); c.stroke(); rr(c, -12, 28, 42, 38, 14); c.fill(); c.stroke();
      c.fillRect(-6, 24, 13, 14); box4(c, -10, 60, 38, 20, 5, '#c8352f');
      c.restore();
    }

    function drawSteps(t) {
      var c = steps.fill, u = calm ? 0.75 : t / 3.2 % 1, f, n, i;
      c.clearRect(0, 0, 240, 216);
      f = Math.max(0, Math.min(1, (u - 0.1) / 0.55));
      art.flat(c, 112, 112, 80, 0, [], f, 'pork', specks[0]);
      c.lineCap = 'round'; c.lineWidth = 13; c.strokeStyle = 'rgba(110,60,25,.22)'; c.beginPath(); c.moveTo(222, 184); c.lineTo(222, 32); c.stroke();
      c.strokeStyle = '#6fbf5c'; c.beginPath(); c.moveTo(222, 78); c.lineTo(222, 46); c.stroke();
      if (f > 0) { c.lineWidth = 6; c.strokeStyle = '#b8665a'; c.beginPath(); c.moveTo(222, 184); c.lineTo(222, 184 - f * 122); c.stroke(); dot(c, 222, 184 - f * 122, 10, '#b8665a'); dot(c, 222, 184 - f * 122, 6, '#fff'); }

      c = steps.pinch; u = calm ? 0.6 : t / 3.2 % 1; c.clearRect(0, 0, 240, 216);
      var at = art.ideal('triangle', 3, -Math.PI / 2);
      n = u < 0.18 ? 0 : u < 0.4 ? 1 : u < 0.62 ? 2 : 3;
      if (n < 3) {
        art.flat(c, 120, 114, 84, 0, at.slice(0, n), 1, 'veg', specks[1]);
        for (i = n; i < 3; i++) { dot(c, 120 + Math.cos(at[i]) * 90, 114 + Math.sin(at[i]) * 90, 8, 'rgba(200,66,59,.65)'); }
        hand(c, 120 + Math.cos(at[n]) * 82, 114 + Math.sin(at[n]) * 82, (u / 0.22 + 0.18) % 1 > 0.75);
      } else art.dumpling(c, 120, 122, 92, 'triangle', at, 1, 'veg', specks[1], { steamed: true });

      c = steps.steam; c.clearRect(0, 0, 240, 216);
      tier(c, 120, 186, 96, 46);
      oval(c, 120, 140, 96, 13, '#8f5f28'); oval(c, 120, 141, 88, 10, '#fff6df');
      u = calm ? 0 : t;
      [[-46, 34, '#fbe3d2'], [46, 34, '#eaf0d2'], [0, 40, '#fff6e6']].forEach(function (d, j) { c.save(); c.translate(120 + d[0], 124 - (j === 2 ? 2 : 6) + Math.sin(u * 2 + j * 2) * 1.6); bun(c, d[1], d[2]); face(c, 0, d[1] * 0.2, d[1] / 34, t, j + 3); c.restore(); });
      c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 7; c.lineCap = 'round';
      [70, 120, 170].forEach(function (x, j) {
        var v = calm ? 0.4 : (t * 0.45 + j * 0.33) % 1; c.globalAlpha = Math.sin(Math.PI * v);
        c.beginPath(); c.moveTo(x, 66 - v * 22); c.bezierCurveTo(x - 14, 54 - v * 22, x + 14, 40 - v * 22, x, 26 - v * 22); c.stroke();
      });
      c.globalAlpha = 1;
    }

    function draw(t) {
      var k = measure();
      if (!W || !H) return;
      if (k !== key) {
        key = k;
        canvas.width = back.width = Math.round(W * dpr); canvas.height = back.height = Math.round(H * dpr);
        var c = back.getContext('2d'); c.scale(dpr, dpr); street(c); stall(c);
      }
      g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(back, 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0);
      var room = top - (signBox.y + signBox.h), w = Math.min(half * 0.6, Math.max(40, room * 0.5)), lamp = room < 230 ? 0.7 : 0.95;
      if (W > half * 2 + 200) {
        var side = cx - half; string(g, -20, 70, side - 10, 120, 40, Math.max(2, Math.round(side / 130)), 1, t); string(g, W - side + 10, 120, W + 20, 70, 40, Math.max(2, Math.round(side / 130)), 1, t);
      }
      lantern(g, cx - half * 0.72, signBox.y + signBox.h * 1.02, lamp, t, 1); lantern(g, cx + half * 0.72, signBox.y + signBox.h * 1.02, lamp, t, 2);
      var y = steamer(g, cx, top - 2, w, t, room > w * 2.7);
      steam(g, cx, y - 6, w, Math.max(70, room * 0.75), t);
      drawSteps(t);
    }

    return { draw: draw };
  }

  root.PleatTitle = { create: create };
})(window);
