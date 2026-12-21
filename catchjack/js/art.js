/* All pictures, drawn in code once at start (no image files).
 * Every sprite is { img, w, h } with w/h in metres; the image's bottom centre
 * stands on the ground. Drawing functions work in metres, y up from the ground.
 */
(function () {
  'use strict';

  function sprite(w, h, ppm, draw) {
    var c = document.createElement('canvas');
    c.width = Math.ceil(w * ppm); c.height = Math.ceil(h * ppm);
    var g = c.getContext('2d');
    g.translate(c.width / 2, c.height);
    g.scale(ppm, -ppm); // metres, y up
    draw(g);
    return { img: c, w: w, h: h };
  }
  // shapes in y-up metres
  function circle(g, x, y, r, fill) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); }
  function ellipse(g, x, y, rx, ry, fill, rot) { g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); }
  function poly(g, pts, fill) {
    g.beginPath(); g.moveTo(pts[0], pts[1]);
    for (var i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.closePath(); g.fillStyle = fill; g.fill();
  }
  function rrect(g, x, y, w, h, r, fill) {
    g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill();
  }
  function line(g, x1, y1, x2, y2, w, col) {
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineWidth = w; g.strokeStyle = col; g.lineCap = 'round'; g.stroke();
  }
  function rnd(seed) { var s = seed; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

  // ---------------- trees and things ----------------
  function spruce(h, dark, light, seed) {
    var r = rnd(seed);
    return sprite(h * 0.46, h, 22, function (g) {
      rrect(g, -0.12, 0, 0.24, h * 0.3, 0.05, '#5b4030');
      var tiers = 8;
      for (var i = 0; i < tiers; i++) {
        var t = i / tiers, y0 = h * (0.1 + t * 0.82), wd = h * 0.23 * (1 - t * 0.85), ht = h * 0.22;
        var j = (r() - 0.5) * 0.15 * wd;
        poly(g, [-wd + j, y0, wd + j, y0 - 0.1, 0, y0 + ht], dark);
        poly(g, [0, y0 + ht, wd * 0.15, y0, wd + j, y0 - 0.1], light);
        // drooping tips
        for (var k = 0; k < 4; k++) circle(g, -wd + (2 * wd) * (k + 0.5) / 4 + j, y0 + 0.05, wd * 0.12, k > 1 ? light : dark);
      }
      poly(g, [-0.15, h * 0.9, 0.15, h * 0.9, 0, h], dark);
    });
  }
  function birch(h, leaf, leaf2, seed) {
    var r = rnd(seed);
    return sprite(h * 0.62, h, 22, function (g) {
      rrect(g, -0.13, 0, 0.26, h * 0.85, 0.08, '#f2efe8');
      for (var i = 0; i < 12; i++) {
        var y = r() * h * 0.8; rrect(g, -0.13 + r() * 0.08, y, 0.08 + r() * 0.1, 0.05, 0.02, '#2f2f2f');
      }
      line(g, 0, h * 0.55, -h * 0.15, h * 0.75, 0.07, '#e8e3da');
      line(g, 0, h * 0.6, h * 0.14, h * 0.8, 0.06, '#e8e3da');
      for (var k = 0; k < 16; k++) {
        var a = r() * Math.PI * 2, d = r();
        circle(g, Math.cos(a) * d * h * 0.22, h * 0.72 + Math.sin(a) * d * h * 0.2, h * (0.07 + r() * 0.05), k % 3 ? leaf : leaf2);
      }
    });
  }
  function leafy(h, cols, seed) {
    var r = rnd(seed);
    return sprite(h * 0.8, h, 22, function (g) {
      rrect(g, -0.2, 0, 0.4, h * 0.6, 0.1, '#5a4535');
      line(g, 0, h * 0.4, -h * 0.2, h * 0.6, 0.15, '#5a4535');
      line(g, 0, h * 0.45, h * 0.2, h * 0.62, 0.13, '#5a4535');
      for (var k = 0; k < 22; k++) {
        var a = r() * Math.PI * 2, d = Math.sqrt(r());
        circle(g, Math.cos(a) * d * h * 0.3, h * 0.66 + Math.sin(a) * d * h * 0.25, h * (0.07 + r() * 0.05), cols[k % cols.length]);
      }
    });
  }
  function bare(h, seed) {
    var r = rnd(seed);
    return sprite(h * 0.7, h, 22, function (g) {
      function branch(x, y, a, len, w, depth) {
        var x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
        line(g, x, y, x2, y2, w, '#6b5a4c');
        if (depth > 0) {
          branch(x2, y2, a + 0.4 + r() * 0.3, len * 0.7, w * 0.6, depth - 1);
          branch(x2, y2, a - 0.4 - r() * 0.3, len * 0.7, w * 0.6, depth - 1);
        }
      }
      branch(0, 0, Math.PI / 2, h * 0.38, 0.35, 4);
      for (var k = 0; k < 8; k++) circle(g, (r() - 0.5) * h * 0.5, h * (0.55 + r() * 0.35), 0.25, '#c9792f');
    });
  }
  function pine(h) { // the tall lone pine from the clearing
    return sprite(h * 0.35, h, 14, function (g) {
      line(g, 0, 0, 0, h * 0.95, 0.35, '#8a5a3c');
      var cols = ['#2f5233', '#3d6b3f'];
      for (var i = 0; i < 9; i++) {
        var y = h * (0.62 + i * 0.04), w = h * 0.07 * (1 - i * 0.06) + 0.5;
        ellipse(g, (i % 2 ? 1 : -1) * w * 0.4, y, w, 0.7, cols[i % 2]);
      }
    });
  }
  function boulder(w, seed, moss) {
    var r = rnd(seed);
    return sprite(w * 1.1, w * 0.75, 40, function (g) {
      var pts = [];
      for (var i = 0; i <= 10; i++) {
        var a = Math.PI * i / 10, rr = 0.5 + r() * 0.08;
        pts.push(Math.cos(a) * w * rr, Math.sin(a) * w * 0.65 * rr);
      }
      poly(g, pts, '#8c8a85');
      ellipse(g, -w * 0.1, w * 0.36, w * 0.3, w * 0.12, '#a9a7a1');
      ellipse(g, w * 0.2, w * 0.08, w * 0.25, w * 0.07, '#75736e');
      if (moss) { ellipse(g, -w * 0.25, w * 0.2, w * 0.17, w * 0.08, '#7fa83a'); ellipse(g, w * 0.15, w * 0.3, w * 0.12, w * 0.05, '#93ba45'); }
    });
  }
  function bush(w, cols, seed) {
    var r = rnd(seed);
    return sprite(w * 1.2, w * 0.9, 30, function (g) {
      for (var k = 0; k < 9; k++) circle(g, (r() - 0.5) * w * 0.8, w * (0.25 + r() * 0.3), w * (0.18 + r() * 0.12), cols[k % cols.length]);
    });
  }
  function tuft(w, cols, seed) {
    var r = rnd(seed);
    return sprite(w, w * 0.8, 40, function (g) {
      for (var k = 0; k < 18; k++) {
        var x = (r() - 0.5) * w * 0.6;
        line(g, x, 0, x + (r() - 0.5) * w * 0.7, w * (0.4 + r() * 0.35), 0.035, cols[k % cols.length]);
      }
    });
  }
  function fern(seed) {
    var r = rnd(seed);
    return sprite(1.6, 1, 40, function (g) {
      for (var k = 0; k < 7; k++) {
        var a = Math.PI * (0.15 + 0.7 * k / 6), len = 0.6 + r() * 0.2;
        var x2 = Math.cos(a) * len, y2 = Math.sin(a) * len * 1.1;
        line(g, 0, 0, x2, y2, 0.03, '#4f8a2c');
        for (var s = 1; s < 6; s++) {
          var px = x2 * s / 6, py = y2 * s / 6;
          line(g, px, py, px + 0.1, py + 0.07, 0.04, k % 2 ? '#6aa33a' : '#5d9a33');
          line(g, px, py, px - 0.1, py + 0.07, 0.04, k % 2 ? '#6aa33a' : '#5d9a33');
        }
      }
    });
  }
  function house() { // red Swedish house with white trim
    return sprite(9, 9, 24, function (g) {
      rrect(g, -4, 0, 8, 5, 0, '#a8322a');
      for (var i = 0; i < 16; i++) line(g, -4 + i * 0.5, 0, -4 + i * 0.5, 5, 0.04, 'rgba(0,0,0,.12)');
      rrect(g, -4.15, 0, 0.3, 5, 0, '#fbf8f0'); rrect(g, 3.85, 0, 0.3, 5, 0, '#fbf8f0');
      poly(g, [-4.6, 4.9, 4.6, 4.9, 0, 8.2], '#3c3f45');
      poly(g, [-3.6, 5.1, 3.6, 5.1, 0, 7.6], '#a8322a');
      line(g, -4.5, 4.95, 0, 8.15, 0.18, '#fbf8f0'); line(g, 4.5, 4.95, 0, 8.15, 0.18, '#fbf8f0');
      rrect(g, 2, 7, 0.6, 1.7, 0, '#3a3a3a');
      function win(x, y) { rrect(g, x - 0.55, y - 0.7, 1.1, 1.4, 0, '#fbf8f0'); rrect(g, x - 0.42, y - 0.57, 0.84, 1.14, 0, '#9fc9e6'); line(g, x, y - 0.57, x, y + 0.57, 0.1, '#fbf8f0'); line(g, x - 0.42, y, x + 0.42, y, 0.1, '#fbf8f0'); }
      win(-2.6, 3.3); win(2.6, 3.3); win(0, 6.2); win(-2.6, 1.3);
      rrect(g, 0.9, 0, 1.2, 2.4, 0.1, '#fbf8f0'); rrect(g, 1.05, 0, 0.9, 2.25, 0.1, '#2f6a4a');
      bushIn(g);
    });
    function bushIn(g) { for (var k = 0; k < 6; k++) circle(g, -3.5 + k * 0.7, 0.35, 0.45, k % 2 ? '#3f7a3a' : '#4d8a40'); }
  }
  function flag() {
    return sprite(2.6, 9, 24, function (g) {
      line(g, -1, 0, -1, 8.8, 0.12, '#f3f3f3');
      rrect(g, -0.95, 6.8, 2.4, 1.6, 0, '#1f5fa8');
      rrect(g, -0.95, 7.4, 2.4, 0.4, 0, '#f6c900');
      rrect(g, -0.25, 6.8, 0.4, 1.6, 0, '#f6c900');
    });
  }
  function post() {
    return sprite(0.5, 1.4, 40, function (g) {
      rrect(g, -0.07, 0, 0.14, 1.2, 0.03, '#8a6e4f');
      line(g, -0.25, 0.9, 0.25, 0.92, 0.02, '#777'); line(g, -0.25, 0.5, 0.25, 0.52, 0.02, '#777');
    });
  }
  function finish(road) {
    var W = road * 2 + 0.8;
    return sprite(W, 3.6, 40, function (g) {
      rrect(g, -W / 2, 0, 0.18, 3.5, 0.05, '#fbf8f0'); rrect(g, W / 2 - 0.18, 0, 0.18, 3.5, 0.05, '#fbf8f0');
      var n = 14, cw = (W - 0.4) / n;
      for (var i = 0; i < n; i++) for (var j = 0; j < 2; j++)
        rrect(g, -W / 2 + 0.2 + i * cw, 2.7 + j * 0.35, cw, 0.35, 0, (i + j) % 2 ? '#222' : '#fff');
      for (var k = 0; k < 9; k++) {
        var x = -W / 2 + 0.3 + k * (W - 0.6) / 8;
        poly(g, [x - 0.2, 2.68, x + 0.2, 2.68, x, 2.25], ['#e8413c', '#ffcf3a', '#3aa1e0', '#5cc15a'][k % 4]);
      }
    });
  }

  // ---------------- riders, seen from behind ----------------
  // f = pedal phase 0..1
  function seatYOf(L) { return L ? 0.74 : 0.92; }
  function rider(who, f) {
    var L = who === 'leah';
    var s = L ? 1 : 1.17;
    var H = 1.62 * s;
    return sprite(0.95 * s, H, 150, function (g) {
      g.scale(s, s);
      var ph = f * Math.PI * 2, wheel = L ? 0.52 : 0.62;
      // shadow
      ellipse(g, 0, 0.01, 0.3, 0.05, 'rgba(0,0,0,.25)');
      // rear wheel
      rrect(g, -0.06, 0, 0.12, wheel, 0.06, L ? '#d9d4ca' : '#1d1d1f');
      rrect(g, -0.03, 0.03, 0.06, wheel - 0.06, 0.03, L ? '#bdb7ab' : '#3a3a3a');
      for (var tr = 0.06; tr < wheel - 0.04; tr += 0.06) rrect(g, -0.06, tr, 0.12, 0.02, 0.01, L ? '#c4beb2' : '#2b2b2b');
      line(g, 0, wheel * 0.5, 0, seatYOf(L), 0.035, L ? '#e23b3b' : '#222'); // seat post
      if (L) { rrect(g, -0.07, wheel * 0.62, 0.14, wheel * 0.42, 0.07, '#e23b3b'); rrect(g, -0.05, wheel * 0.95, 0.1, 0.05, 0.02, '#f28c28'); }
      else { rrect(g, -0.035, wheel * 0.75, 0.07, 0.22, 0.03, '#1f6fc4'); }
      var seatY = L ? 0.74 : 0.92, gripY = L ? 0.9 : 1.02, gripX = L ? 0.3 : 0.34;
      // handlebar
      line(g, -gripX, gripY, gripX, gripY, 0.035, L ? '#222' : '#2d2d2d');
      // legs: from behind they pump up and down, knees a little out
      var crankY = L ? 0.3 : 0.36, hipX = 0.075;
      [-1, 1].forEach(function (side) {
        var a = ph + (side > 0 ? Math.PI : 0);
        var footY = crankY + Math.sin(a) * 0.14, footX = side * 0.13;
        var up = (1 + Math.sin(a)) / 2;
        var kneeX = side * (0.1 + 0.05 * up), kneeY = seatY - 0.18 + up * 0.1;
        var leg = L ? '#1c1c22' : '#18181a';
        line(g, side * hipX, seatY + 0.03, kneeX, kneeY, L ? 0.11 : 0.12, leg);
        line(g, kneeX, kneeY, footX, footY + 0.06, L ? 0.09 : 0.1, leg);
        rrect(g, footX - 0.06, footY - 0.03, 0.12, 0.025, 0.01, '#333'); // pedal
        ellipse(g, footX, footY + 0.02, 0.055, 0.045, L ? '#f0bcc4' : '#202020');
      });
      // saddle
      ellipse(g, 0, seatY, 0.11, 0.035, L ? '#f5f1ea' : '#1b1b1b');
      // body
      var top = L ? 1.16 : 1.34, waist = seatY + 0.02;
      if (L) {
        g.beginPath(); g.moveTo(-0.2, waist); g.quadraticCurveTo(-0.25, top - 0.15, -0.17, top);
        g.lineTo(0.17, top); g.quadraticCurveTo(0.25, top - 0.15, 0.2, waist); g.closePath();
        g.fillStyle = '#f6f1e7'; g.fill();
        for (var i = -2; i <= 2; i++) line(g, i * 0.08, waist + 0.08, i * 0.075, top - 0.08, 0.008, 'rgba(160,145,120,.25)');
        rrect(g, -0.2, waist - 0.01, 0.4, 0.06, 0.03, '#ebe3d3');
      } else {
        g.beginPath(); g.moveTo(-0.2, waist); g.lineTo(-0.22, top - 0.05); g.lineTo(0.22, top - 0.05); g.lineTo(0.2, waist); g.closePath();
        g.fillStyle = '#17181c'; g.fill();
        poly(g, [-0.22, top - 0.05, 0.22, top - 0.05, 0.2, top - 0.17, 0.06, top - 0.12, -0.06, top - 0.12, -0.2, top - 0.17], '#1fae4b');
        line(g, -0.205, waist + 0.03, -0.215, top - 0.15, 0.04, '#1fae4b');
        line(g, 0.205, waist + 0.03, 0.215, top - 0.15, 0.04, '#1fae4b');
      }
      // arms: shoulder, elbow out a bit, hands on the grips
      [-1, 1].forEach(function (side) {
        var sx = side * (L ? 0.16 : 0.19), sy = top - 0.07;
        var ex = side * (gripX + 0.02), ey = (sy + gripY) / 2 + 0.02;
        var sleeve = L ? '#f1ebdf' : '#17181c';
        line(g, sx, sy, ex, ey, L ? 0.115 : 0.105, sleeve);
        line(g, ex, ey, side * gripX, gripY + 0.02, L ? 0.1 : 0.09, sleeve);
        if (!L) line(g, sx, sy + 0.01, sx + side * 0.05, sy - 0.05, 0.09, '#1fae4b');
        if (L) { // black gloves with rainbow fingertips
          circle(g, side * gripX, gripY, 0.058, '#1c1c1c');
          var cols = ['#e53935', '#ffd54f', '#43a047', '#8e24aa'];
          for (var c = 0; c < 4; c++) circle(g, side * gripX + (c - 1.5) * 0.024, gripY - 0.045, 0.016, cols[c]);
        } else circle(g, side * gripX, gripY, 0.055, '#111');
      });
      // head
      var hy = top + (L ? 0.13 : 0.15);
      if (L) {
        // braid down the back
        for (var b = 0; b < 7; b++) ellipse(g, 0.03 + (b % 2 ? 0.014 : -0.014) + b * 0.006, hy - 0.08 - b * 0.05, 0.032, 0.022, b % 2 ? '#b98f3c' : '#dcb563', b % 2 ? 0.6 : -0.6);
        circle(g, 0.075, hy - 0.43, 0.02, '#e2557f');
        // flowery headband
        ellipse(g, 0, hy - 0.02, 0.135, 0.07, '#f3d7dc');
        for (var d = 0; d < 9; d++) circle(g, -0.11 + d * 0.028, hy - 0.03 + (d % 2) * 0.03, 0.012, ['#d2485e', '#7a9a4b', '#f29fb0'][d % 3]);
        // pink to yellow helmet
        var gr = g.createLinearGradient(-0.12, hy - 0.05, 0.1, hy + 0.13);
        gr.addColorStop(0, '#f2559a'); gr.addColorStop(0.55, '#f7a8c0'); gr.addColorStop(1, '#f6e27a');
        ellipse(g, 0, hy + 0.04, 0.14, 0.12, gr);
        rrect(g, -0.03, hy + 0.08, 0.06, 0.025, 0.01, '#3a2a30');
        rrect(g, -0.09, hy + 0.06, 0.04, 0.02, 0.01, '#3a2a30'); rrect(g, 0.05, hy + 0.06, 0.04, 0.02, 0.01, '#3a2a30');
      } else {
        ellipse(g, 0, hy - 0.06, 0.08, 0.05, '#e9c9a6'); // neck
        ellipse(g, 0, hy + 0.03, 0.15, 0.13, '#5d7550');
        ellipse(g, -0.04, hy + 0.08, 0.07, 0.04, '#6d8760');
        for (var v = -1; v <= 1; v++) rrect(g, v * 0.05 - 0.012, hy + 0.06, 0.024, 0.06, 0.01, '#3e4f36');
      }
    });
  }

  // ---------------- candy (looks like the real ones) ----------------
  // text in y-up metre space
  function text(g, str, x, y, size, fill, stroke, font, rot) {
    g.save(); g.translate(x, y); g.scale(1, -1); if (rot) g.rotate(rot);
    g.font = (font || '900 ') + size + 'px "Arial Rounded MT Bold", "Trebuchet MS", system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (stroke) { g.lineWidth = size * 0.18; g.lineJoin = 'round'; g.strokeStyle = stroke; g.strokeText(str, 0, 0); }
    g.fillStyle = fill; g.fillText(str, 0, 0);
    g.restore();
  }
  function crimp(g, x, y0, y1, dir, w, col) { // zig-zag sealed wrapper end
    g.beginPath(); g.moveTo(x, y0);
    var n = 8, h = (y1 - y0) / n;
    for (var i = 0; i < n; i++) { g.lineTo(x + dir * w, y0 + h * (i + 0.25)); g.lineTo(x + dir * (w - 0.02), y0 + h * (i + 0.5)); g.lineTo(x + dir * w, y0 + h * (i + 0.75)); }
    g.lineTo(x, y1); g.closePath(); g.fillStyle = col; g.fill();
  }
  function bag(g, w, h, col) { // a candy bag with a sealed top
    rrect(g, -w / 2, 0.05, w, h, 0.04, col);
    for (var i = 0; i < 10; i++) rrect(g, -w / 2 + i * w / 10, h + 0.02, w / 20, 0.04, 0.01, col);
  }
  function candy(kind) {
    return sprite(0.9, 0.8, 160, function (g) {
      var glow = g.createRadialGradient(0, 0.35, 0.02, 0, 0.35, 0.45);
      glow.addColorStop(0, 'rgba(255,255,230,.85)'); glow.addColorStop(1, 'rgba(255,255,230,0)');
      circle(g, 0, 0.35, 0.45, glow);
      if (kind === 'plopp') { // blue wrapper, red oval, white bubbly letters
        rrect(g, -0.34, 0.2, 0.68, 0.3, 0.02, '#2fa8e0');
        crimp(g, -0.34, 0.2, 0.5, -1, 0.06, '#5cc2f0'); crimp(g, 0.34, 0.2, 0.5, 1, 0.06, '#5cc2f0');
        rrect(g, -0.34, 0.43, 0.68, 0.04, 0.01, 'rgba(255,255,255,.35)');
        ellipse(g, 0.01, 0.35, 0.29, 0.125, '#6b3a1e');
        ellipse(g, 0, 0.35, 0.27, 0.11, '#d42230');
        text(g, 'PLOPP', 0, 0.345, 0.12, '#ffffff', '#c8a24a');
        circle(g, -0.25, 0.44, 0.025, '#f6c64a');
      } else if (kind === 'kex') { // yellow waffle wrapper, red ends, KEX + ribbon
        rrect(g, -0.36, 0.22, 0.72, 0.26, 0.01, '#f7c81e');
        g.save(); g.beginPath(); g.rect(-0.36, 0.22, 0.72, 0.26); g.clip();
        for (var w = -0.4; w < 0.4; w += 0.04) { line(g, w, 0.2, w + 0.3, 0.5, 0.006, 'rgba(200,120,20,.35)'); line(g, w, 0.5, w + 0.3, 0.2, 0.006, 'rgba(200,120,20,.35)'); }
        g.restore();
        crimp(g, -0.36, 0.22, 0.48, -1, 0.06, '#e52421'); crimp(g, 0.36, 0.22, 0.48, 1, 0.06, '#e52421');
        poly(g, [-0.26, 0.27, 0.26, 0.34, 0.24, 0.45, -0.24, 0.4], '#f29a10');
        text(g, 'KEX', 0, 0.365, 0.13, '#c97a1c', '#5a2a0c', null, -0.1);
        poly(g, [0.02, 0.24, 0.3, 0.28, 0.29, 0.31, 0.01, 0.27], '#d81f26');
        text(g, 'CHOKLAD', 0.16, 0.268, 0.035, '#fff', null, '800 ', -0.12);
      } else if (kind === 'bilar') { // pink, white and green foam cars
        function car(x, y, rot, col, shade) {
          g.save(); g.translate(x, y); g.rotate(rot);
          g.beginPath(); g.moveTo(-0.17, -0.05); g.lineTo(-0.17, 0.03); g.quadraticCurveTo(-0.15, 0.06, -0.08, 0.06);
          g.lineTo(-0.05, 0.11); g.lineTo(0.06, 0.11); g.lineTo(0.1, 0.05); g.quadraticCurveTo(0.17, 0.05, 0.17, 0.0); g.lineTo(0.17, -0.05); g.closePath();
          g.fillStyle = col; g.fill();
          circle(g, -0.1, -0.05, 0.04, shade); circle(g, 0.1, -0.05, 0.04, shade);
          rrect(g, -0.03, 0.06, 0.07, 0.035, 0.01, shade);
          g.restore();
        }
        car(-0.12, 0.25, 0.15, '#f6bfcb', '#eaa3b3');
        car(0.13, 0.3, -0.2, '#c9e7cf', '#acd6b5');
        car(0, 0.45, 0.05, '#fbf7ee', '#e9e1cf');
      } else if (kind === 'pimpim') { // dark blue bag, white sails, red/yellow name, red candy
        bag(g, 0.46, 0.56, '#1f3f9a');
        rrect(g, -0.23, 0.05, 0.46, 0.18, 0.04, '#d8202a');
        poly(g, [-0.12, 0.3, -0.02, 0.3, -0.02, 0.52], '#dff0ff'); poly(g, [0.0, 0.3, 0.12, 0.3, 0.0, 0.47], '#b9dcf7');
        text(g, 'Pim', -0.09, 0.28, 0.09, '#e02a2a', '#ffffff');
        text(g, 'Pim', 0.1, 0.28, 0.09, '#ffc21a', '#ffffff');
        ellipse(g, 0.03, 0.15, 0.14, 0.06, '#ff3b30'); ellipse(g, 0.0, 0.17, 0.07, 0.02, 'rgba(255,255,255,.5)');
        ellipse(g, 0.18, 0.5, 0.03, 0.006, '#fff');
      } else { // tutti frutti: orange bag, yellow sun circle, fruity jellies
        bag(g, 0.46, 0.56, '#f26a0f');
        circle(g, 0, 0.4, 0.19, '#ffb000'); circle(g, 0, 0.4, 0.155, '#ffd23a'); circle(g, 0, 0.4, 0.13, '#1c3a8f'); circle(g, 0, 0.4, 0.115, '#f7941d');
        text(g, 'Tutti', 0, 0.44, 0.075, '#ffffff', '#1c3a8f');
        text(g, 'Frutti', 0, 0.37, 0.075, '#ffffff', '#1c3a8f');
        var jc = ['#e8262b', '#ffd400', '#8cc63e', '#ff8a00', '#e8262b'];
        [[-0.15, 0.13], [-0.06, 0.1], [0.04, 0.13], [0.13, 0.1], [0.18, 0.16]].forEach(function (p, j) {
          ellipse(g, p[0], p[1], 0.055, 0.045, jc[j]); circle(g, p[0] - 0.015, p[1] + 0.015, 0.012, 'rgba(255,255,255,.6)');
        });
      }
    });
  }

  // ---------------- things on the road ----------------
  function animal(kind, frame) {
    var sq = kind === 'squirrel';
    return sprite(0.9, 0.8, 110, function (g) {
      ellipse(g, 0, 0.01, 0.25, 0.04, 'rgba(0,0,0,.2)');
      var hop = sq ? 0 : (frame ? 0.12 : 0);
      g.translate(0, hop);
      if (sq) { // red squirrel, side on, big bushy tail
        var c = '#c4541f', d = '#9a3c12';
        g.beginPath(); g.moveTo(-0.12, 0.08); g.bezierCurveTo(-0.45, 0.05, -0.45, 0.55, -0.2, 0.6); g.bezierCurveTo(-0.08, 0.62, -0.1, 0.45, -0.2, 0.4);
        g.bezierCurveTo(-0.3, 0.3, -0.2, 0.15, -0.05, 0.12); g.closePath(); g.fillStyle = d; g.fill();
        ellipse(g, 0.02, 0.15, 0.14, 0.1, c);
        ellipse(g, 0.04, 0.12, 0.07, 0.06, '#f4e3c8');
        circle(g, 0.15, 0.25, 0.075, c);
        poly(g, [0.12, 0.3, 0.14, 0.4, 0.17, 0.31], d); poly(g, [0.17, 0.3, 0.2, 0.39, 0.21, 0.3], d);
        circle(g, 0.18, 0.27, 0.014, '#111'); circle(g, 0.225, 0.24, 0.012, '#3a1a0a');
        var leg = frame ? 0.04 : -0.04;
        line(g, -0.06, 0.08, -0.08 + leg, 0.02, 0.035, d); line(g, 0.1, 0.08, 0.12 - leg, 0.02, 0.035, d);
      } else { // grey-brown rabbit with white tail
        var cR = '#a48b73', dR = '#7d6650';
        ellipse(g, -0.02, 0.16, 0.18, 0.12, cR);
        circle(g, -0.19, 0.2, 0.05, '#f6f3ee');
        circle(g, 0.15, 0.24, 0.085, cR);
        ellipse(g, 0.1, 0.42, 0.03, 0.12, dR, 0.25); ellipse(g, 0.16, 0.43, 0.03, 0.12, cR, -0.1);
        ellipse(g, 0.16, 0.43, 0.012, 0.08, '#e9b9b0', -0.1);
        circle(g, 0.19, 0.26, 0.015, '#111'); circle(g, 0.235, 0.21, 0.012, '#d98a8a');
        ellipse(g, 0.08, 0.05, 0.08, 0.03, dR); ellipse(g, -0.1, 0.05, 0.1, 0.035, dR);
      }
    });
  }
  function bump(kind, frame) {
    if (kind === 'hole') return sprite(1.6, 0.35, 70, function (g) {
      ellipse(g, 0, 0.12, 0.75, 0.13, '#6b5a48');
      ellipse(g, 0, 0.11, 0.62, 0.1, '#2c231b');
      ellipse(g, 0.05, 0.09, 0.45, 0.06, '#140f0b');
      for (var i = 0; i < 6; i++) circle(g, -0.7 + i * 0.28, 0.2 + (i % 2) * 0.04, 0.05, '#8a7a66');
    });
    if (kind === 'rock') return boulder(0.8, 99, false);
    return animal(kind, frame);
  }
  function mushroom(seed) {
    var r = rnd(seed);
    return sprite(0.9, 0.7, 60, function (g) {
      for (var k = 0; k < 2; k++) {
        var x = k ? 0.18 : -0.12, h = k ? 0.3 : 0.45, w = k ? 0.14 : 0.2;
        rrect(g, x - 0.04, 0, 0.08, h, 0.03, '#f7f2e6');
        g.beginPath(); g.ellipse(x, h, w, w * 0.7, 0, 0, Math.PI); g.fillStyle = '#d92b1f'; g.fill();
        for (var d = 0; d < 5; d++) circle(g, x + (r() - 0.5) * w * 1.4, h + r() * w * 0.5, 0.02, '#fff');
      }
    });
  }

  // ---------------- sky bits ----------------
  function cloud(seed) {
    var r = rnd(seed), c = document.createElement('canvas');
    c.width = 260; c.height = 110;
    var g = c.getContext('2d');
    for (var k = 0; k < 9; k++) {
      g.beginPath(); g.arc(50 + r() * 160, 65 + (r() - 0.5) * 30, 22 + r() * 22, 0, Math.PI * 2);
      g.fillStyle = k < 6 ? '#ffffff' : '#eef3f8'; g.fill();
    }
    return c;
  }
  // a far tree line strip, tiles sideways
  function treeline(cols, kind) {
    var c = document.createElement('canvas'); c.width = 1024; c.height = 160;
    var g = c.getContext('2d'), r = rnd(kind.length * 31 + 7);
    for (var layer = 0; layer < 2; layer++) {
      g.fillStyle = cols[layer];
      for (var x = -20; x < 1044; x += 9 + r() * 12) {
        var h = (layer ? 70 : 100) + r() * 50, w = 10 + r() * 10;
        if (kind === 'leafy' && r() < 0.6) { g.beginPath(); g.arc(x, 160 - h * 0.7, w * 1.5, 0, Math.PI * 2); g.fill(); g.fillRect(x - 3, 160 - h * 0.7, 6, h); }
        else { g.beginPath(); g.moveTo(x - w, 160); g.lineTo(x, 160 - h); g.lineTo(x + w, 160); g.fill(); }
      }
      g.fillRect(0, 140, 1024, 20);
    }
    return c;
  }

  var cache = {};
  function get(key, make) { return cache[key] || (cache[key] = make()); }

  window.ART = {
    rider: function (who, frame, frames) { return get(who + frame, function () { return rider(who, frame / frames); }); },
    candy: function (k) { return get('c' + k, function () { return candy(k); }); },
    bump: function (k, f) { return get('b' + k + (f || 0), function () { return bump(k, f || 0); }); },
    finish: function (road) { return get('finish', function () { return finish(road); }); },
    cloud: function (i) { return get('cl' + i, function () { return cloud(i * 13 + 5); }); },
    treeline: function (theme, cols, kind) { return get('tl' + theme, function () { return treeline(cols, kind); }); },
    scenery: function (type, v) {
      return get(type + v, function () {
        switch (type) {
          case 'spruce': return spruce(10 + v * 1.6, v % 2 ? '#2e5a32' : '#2a5330', v % 2 ? '#467a3f' : '#3f7339', v * 7 + 1);
          case 'spruceS': return spruce(5 + v, '#33633a', '#4f8a44', v * 5 + 3);
          case 'spruceSnow': return spruce(9 + v * 1.5, '#2d5236', '#eef4f7', v * 7 + 2);
          case 'mushroom': return mushroom(v * 47 + 15);
          case 'snowrock': return boulder(1 + v * 0.4, v * 23 + 9, false);
          case 'reeds': return tuft(1.2 + v * 0.2, ['#7d8f3a', '#a3a24a', '#5f7a35'], v * 53 + 16);
          case 'birchY': return birch(9 + v, '#f2c230', '#e0a31f', v * 3 + 2);
          case 'birchG': return birch(9 + v, '#8fbf4a', '#79ad3c', v * 3 + 4);
          case 'orange': return leafy(8 + v, ['#e0782a', '#c9542a', '#f0a03a'], v * 11 + 5);
          case 'yellowTree': return leafy(8 + v, ['#f4c542', '#e8a92c', '#f7d76a'], v * 13 + 6);
          case 'bare': return bare(8 + v, v * 17 + 7);
          case 'pine': return pine(20);
          case 'boulder': return boulder(1.4 + v * 0.5, v * 19 + 8, v % 2 === 0);
          case 'mossrock': return boulder(1 + v * 0.3, v * 23 + 9, true);
          case 'bushY': return bush(1.4 + v * 0.2, ['#c9b23a', '#a99a33', '#e0c44a'], v * 29 + 10);
          case 'bushG': return bush(1.2 + v * 0.2, ['#5d8f35', '#6fa33c', '#4e7d2d'], v * 31 + 11);
          case 'bushR': return bush(1.2 + v * 0.2, ['#c4542a', '#d9772c', '#a8422a'], v * 37 + 12);
          case 'tuft': return tuft(0.9 + v * 0.15, ['#d6bf6a', '#c2a552', '#e6d28a', '#a58f45'], v * 41 + 13);
          case 'fern': return fern(v * 43 + 14);
          case 'house': return house();
          case 'flag': return flag();
          case 'post': return post();
        }
      });
    }
  };
})();
