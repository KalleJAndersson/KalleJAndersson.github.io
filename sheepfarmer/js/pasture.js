/*
 * The farm picture, drawn on a canvas. Sheep wander about and get fluffier as
 * their wool grows back. The farmhouse stands to the left (tap it to step
 * inside), and buildings appear on the hills as you buy them.
 *
 * Everything that stands still is drawn once into a second canvas and only
 * redrawn when you buy something or the size changes.
 */
(function (root) {
  'use strict';

  var MAX_DRAWN = 36;
  var W = 520, H = 340;            // drawing units; the canvas itself is as sharp as the screen
  var FENCE = 196;                 // sheep stay below this line
  var TAU = Math.PI * 2;
  var HOUSE = { x: 14, y: 62, w: 172, h: 138 };

  // ---- Small drawing helpers ---------------------------------------------

  function poly(g, pts, fill) {
    g.beginPath();
    for (var i = 0; i < pts.length; i += 2) g[i ? 'lineTo' : 'moveTo'](pts[i], pts[i + 1]);
    g.closePath();
    g.fillStyle = fill; g.fill();
  }
  function rect(g, x, y, w, h, fill) { g.fillStyle = fill; g.fillRect(x, y, w, h); }
  function dot(g, x, y, r, fill) { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  function oval(g, x, y, rx, ry, fill) { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); }
  function line(g, pts, color, w) {
    g.strokeStyle = color; g.lineWidth = w; g.lineCap = 'round';
    g.beginPath();
    for (var i = 0; i < pts.length; i += 2) g[i ? 'lineTo' : 'moveTo'](pts[i], pts[i + 1]);
    g.stroke();
  }
  function hill(g, pts, top, low, y0, y1) {
    var c = g.createLinearGradient(0, y0, 0, y1);
    c.addColorStop(0, top); c.addColorStop(1, low);
    g.beginPath();
    g.moveTo(pts[0], pts[1]);
    for (var i = 2; i < pts.length; i += 4) g.quadraticCurveTo(pts[i], pts[i + 1], pts[i + 2], pts[i + 3]);
    g.lineTo(W, H); g.lineTo(0, H); g.closePath();
    g.fillStyle = c; g.fill();
  }
  function tree(g, x, y, s, a, b) {
    rect(g, x - 2 * s, y - 10 * s, 4 * s, 10 * s, '#76502f');
    dot(g, x - 6 * s, y - 15 * s, 8 * s, a); dot(g, x + 6 * s, y - 15 * s, 8 * s, a); dot(g, x, y - 22 * s, 9 * s, a);
    dot(g, x - 3 * s, y - 23 * s, 5 * s, b); dot(g, x - 8 * s, y - 17 * s, 4 * s, b);
  }
  function pine(g, x, y, s, c) {
    rect(g, x - 1.5 * s, y - 5 * s, 3 * s, 5 * s, '#6b4a2c');
    poly(g, [x - 9 * s, y - 4 * s, x, y - 20 * s, x + 9 * s, y - 4 * s], c);
    poly(g, [x - 7 * s, y - 13 * s, x, y - 29 * s, x + 7 * s, y - 13 * s], c);
  }
  function windows(g, x, y, cols, rows, dx, dy, w, h) {
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) rect(g, x + c * dx, y + r * dy, w, h, (r * 3 + c) % 4 === 1 ? '#fff0b8' : '#ffd877');
  }

  // ---- The farmhouse -----------------------------------------------------

  function cottage(g) {
    var base = 200, i, j;
    oval(g, 102, base + 2, 98, 8, 'rgba(50,70,20,.25)');
    // chimney
    rect(g, 132, 62, 20, 40, '#8f8374');
    for (i = 0; i < 4; i++) for (j = 0; j < 2; j++) rect(g, 133 + j * 10 - (i % 2) * 2, 67 + i * 9, 8, 7, (i + j) % 2 ? '#a99c8b' : '#9b8e7e');
    rect(g, 129, 59, 26, 6, '#776c5f'); rect(g, 135, 52, 6, 8, '#b5623f'); rect(g, 144, 52, 6, 8, '#b5623f');
    // side room with a lean-to roof
    rect(g, 146, 158, 36, base - 158, '#e9d9b6');
    poly(g, [142, 160, 146, 136, 172, 138, 190, 162], '#a86a3c');
    for (i = 0; i < 4; i++) line(g, [150 + i * 9, 140, 151 + i * 10, 159], 'rgba(80,40,15,.35)', 1.2);
    // walls: warm plaster over a stone foot, with oak timber
    rect(g, 30, 122, 118, base - 122, '#f7ead0');
    rect(g, 30, 122, 118, 10, 'rgba(110,70,30,.25)');
    for (i = 0; i < 14; i++) rect(g, 28 + i * 11.2, base - 12 + (i % 2), 10, 12, ['#a99c8b', '#97897a', '#b8ab9a'][i % 3]);
    ['34', '86', '144'].forEach(function (x) { rect(g, x - 2, 122, 5, base - 134, '#8a5a30'); });
    rect(g, 30, 150, 14, 4, '#8a5a30'); rect(g, 74, 150, 12, 4, '#8a5a30');
    // thatched roof with a rounded front and a scalloped ridge
    var th = g.createLinearGradient(0, 70, 0, 134);
    th.addColorStop(0, '#dcae5e'); th.addColorStop(1, '#b07f3a');
    g.fillStyle = th;
    g.beginPath();
    g.moveTo(16, 131); g.quadraticCurveTo(32, 84, 48, 74); g.lineTo(130, 74); g.quadraticCurveTo(148, 86, 163, 131);
    g.quadraticCurveTo(150, 137, 138, 131); g.quadraticCurveTo(90, 126, 42, 131); g.quadraticCurveTo(28, 137, 16, 131); g.fill();
    g.save(); g.clip();
    for (i = 0; i < 34; i++) line(g, [50 + i * 2.4, 74, 14 + i * 4.6, 136], i % 3 ? 'rgba(120,76,24,.28)' : 'rgba(255,232,170,.4)', 1.3);
    g.restore();
    g.fillStyle = '#c08e44';
    g.beginPath(); g.moveTo(44, 80); g.quadraticCurveTo(46, 69, 54, 69); g.lineTo(125, 69); g.quadraticCurveTo(134, 70, 136, 80);
    for (i = 0; i < 8; i++) g.quadraticCurveTo(130 - i * 11.5, 88, 124.5 - i * 11.5, 80);
    g.fill();
    line(g, [48, 76, 132, 76], '#8f6426', 1.4);
    // attic window under its own little roof
    g.fillStyle = '#a87532'; g.beginPath(); g.moveTo(68, 113); g.quadraticCurveTo(89, 78, 110, 113); g.fill();
    rect(g, 78, 98, 22, 18, '#8a5a30'); rect(g, 80, 100, 18, 14, '#ffd877'); rect(g, 88, 100, 2, 14, '#8a5a30'); rect(g, 80, 106, 18, 2, '#8a5a30');
    // windows with shutters and flower boxes
    [[45, 146], [112, 146]].forEach(function (p) {
      rect(g, p[0] - 1, p[1] - 1, 26, 26, '#8a5a30');
      rect(g, p[0] + 1, p[1] + 1, 22, 22, '#ffd877');
      g.fillStyle = '#fff6e0'; g.beginPath(); g.moveTo(p[0] + 1, p[1] + 1); g.quadraticCurveTo(p[0] + 10, p[1] + 6, p[0] + 1, p[1] + 15); g.moveTo(p[0] + 23, p[1] + 1); g.quadraticCurveTo(p[0] + 14, p[1] + 6, p[0] + 23, p[1] + 15); g.fill();
      rect(g, p[0] + 11, p[1], 2, 24, '#8a5a30'); rect(g, p[0], p[1] + 11, 24, 2, '#8a5a30');
      rect(g, p[0] - 9, p[1] - 1, 8, 26, '#4f8a86'); rect(g, p[0] + 25, p[1] - 1, 8, 26, '#4f8a86');
      dot(g, p[0] - 5, p[1] + 8, 1.8, '#f7ead0'); dot(g, p[0] + 29, p[1] + 8, 1.8, '#f7ead0');
      rect(g, p[0] - 4, p[1] + 26, 32, 6, '#7a4a24');
      for (i = 0; i < 6; i++) { dot(g, p[0] - 1 + i * 5.2, p[1] + 25, 3.4, '#5d8f45'); dot(g, p[0] - 1 + i * 5.2, p[1] + 23 - i % 2 * 2, 2.3, ['#e8604c', '#fff3dc', '#f4b43c'][i % 3]); }
    });
    // round-topped front door with a wreath and a lantern
    g.fillStyle = '#7a4a24'; g.beginPath(); g.moveTo(77, base); g.lineTo(77, 160); g.quadraticCurveTo(91, 142, 105, 160); g.lineTo(105, base); g.fill();
    g.fillStyle = '#b8483a'; g.beginPath(); g.moveTo(80, base); g.lineTo(80, 162); g.quadraticCurveTo(91, 147, 102, 162); g.lineTo(102, base); g.fill();
    line(g, [87, 158, 87, 198], '#96382c', 1.2); line(g, [95, 158, 95, 198], '#96382c', 1.2);
    g.strokeStyle = '#5d8f45'; g.lineWidth = 3.4; g.beginPath(); g.arc(91, 170, 5.5, 0, TAU); g.stroke(); dot(g, 91, 176, 2, '#f4b43c');
    dot(g, 99, 182, 1.7, '#f4c95a');
    dot(g, 108, 156, 9, 'rgba(255,216,110,.35)'); rect(g, 105.5, 152, 5, 8, '#4d4642'); rect(g, 106.5, 154, 3, 4, '#ffe08a');
    // ivy on the corner, round window on the side room, rain barrel, firewood
    [[32, 134], [29, 142], [34, 148], [29, 156], [33, 164], [28, 171], [33, 178], [36, 140], [28, 185]].forEach(function (p, n) { dot(g, p[0], p[1], 5.5 - n % 3, n % 2 ? '#5d8f45' : '#74a658'); });
    dot(g, 161, 176, 7.5, '#8a5a30'); dot(g, 161, 176, 5.5, '#ffd877'); line(g, [156, 176, 166, 176], '#8a5a30', 1.4); line(g, [161, 171, 161, 181], '#8a5a30', 1.4);
    for (i = 0; i < 3; i++) for (j = 0; j < 4 - i; j++) { dot(g, 156 + j * 8 + i * 4, base - 3 - i * 7, 4, '#b07a44'); dot(g, 156 + j * 8 + i * 4, base - 3 - i * 7, 2.4, '#e0b47c'); }
    // path, stepping stones and garden
    g.fillStyle = '#e3cb98'; g.beginPath(); g.moveTo(79, base); g.lineTo(103, base); g.quadraticCurveTo(112, 214, 128, 224); g.lineTo(84, 224); g.quadraticCurveTo(84, 212, 79, base); g.fill();
    oval(g, 91, 204, 8, 2.6, '#bfae92'); oval(g, 97, 211, 9, 3, '#c9b99e'); oval(g, 105, 219, 11, 3.4, '#bfae92');
    for (i = 0; i < 10; i++) {
      var fx = i < 6 ? 22 + i * 10 : 112 + (i - 6) * 10, fy = 204 + i % 3 * 3;
      line(g, [fx, fy + 2, fx, fy - 7], '#5d8f45', 2); dot(g, fx - 3, fy - 1, 3, '#6fa04f');
      dot(g, fx, fy - 9, 3.2, ['#e8604c', '#fff3dc', '#c98bc0', '#f4b43c'][i % 4]); dot(g, fx, fy - 9, 1.2, '#fbe08a');
    }
    // the mailbox sign that says "come in"
    rect(g, 137, 200, 3, 18, '#7a4a24'); poly(g, [128, 196, 146, 196, 151, 201, 146, 206, 128, 206], '#a86f38');
  }

  // ---- Buildings on the hills --------------------------------------------
  // Each one stands on (0, 0).

  var BUILDINGS = {
    ranch: [204, 118, 1, function (g) {
      rect(g, -16, -13, 32, 13, '#8a5a30'); poly(g, [-20, -12, -12, -23, 12, -23, 20, -12], '#6b4120');
      rect(g, -4, -9, 8, 9, '#4a2c14'); rect(g, -13, -9, 5, 5, '#ffd877'); rect(g, 8, -9, 5, 5, '#ffd877');
      line(g, [-30, -4, -18, -4], '#8a5a30', 1.4); line(g, [18, -4, 32, -4], '#8a5a30', 1.4);
      [-28, -22, 22, 28].forEach(function (x) { line(g, [x, -7, x, 0], '#8a5a30', 1.4); });
      [[-30, 5], [-22, 8], [26, 7]].forEach(function (p) { oval(g, p[0], p[1], 4, 2.8, '#fff8ea'); dot(g, p[0] + 4, p[1] - 1, 1.4, '#3a3330'); });
    }],
    factory: [342, 126, 1, function (g) {
      rect(g, 12, -48, 7, 34, '#a8563f'); rect(g, 11, -50, 9, 4, '#7c3b2b');
      rect(g, -26, -20, 54, 20, '#c98264');
      for (var i = 0; i < 4; i++) poly(g, [-26 + i * 13.5, -20, -26 + i * 13.5, -31, -12.5 + i * 13.5, -20], '#8e4a38');
      windows(g, -22, -15, 5, 1, 10, 0, 6, 7);
    }],
    megaplant: [434, 122, 1, function (g) {
      rect(g, -34, -26, 68, 26, '#8fb0ba'); rect(g, -34, -29, 68, 4, '#e8604c'); rect(g, -12, -46, 24, 20, '#a9c5cd');
      rect(g, -28, -58, 7, 33, '#d9e2e2'); rect(g, 21, -64, 7, 39, '#d9e2e2'); rect(g, -28, -52, 7, 4, '#e8604c'); rect(g, 21, -58, 7, 4, '#e8604c');
      windows(g, -29, -20, 8, 2, 7.6, 9, 5, 5); dot(g, 0, -36, 7, '#fff8ea'); dot(g, 0, -36, 4, '#e8b32e');
    }],
    textile: [398, 149, 1, function (g) {
      rect(g, -27, -30, 54, 30, '#c2694c'); poly(g, [-31, -29, -21, -42, 21, -42, 31, -29], '#5d6f78'); rect(g, -5, -53, 10, 12, '#e9d9b6'); poly(g, [-8, -52, 0, -61, 8, -52], '#5d6f78');
      windows(g, -22, -25, 5, 2, 9.6, 10, 6, 6); rect(g, -4, -9, 8, 9, '#5b3518');
      line(g, [-24, 1, 24, 1], '#8a4430', 1.5);
    }],
    spinmill: [346, 171, 1, function (g) {
      oval(g, -22, 4, 26, 5, '#79b8cc'); oval(g, -26, 3, 12, 1.8, '#bfe2ea');
      rect(g, -16, -30, 38, 30, '#b8ab9a'); for (var i = 0; i < 9; i++) rect(g, -14 + i % 3 * 12 + (i > 5 ? 3 : 0), -8 + Math.floor(i / 3) * -9, 8, 5, i % 2 ? '#a3968a' : '#cabeae');
      poly(g, [-21, -28, 3, -49, 27, -28], '#8a5030'); windows(g, -8, -23, 2, 1, 14, 0, 7, 8); rect(g, 0, -11, 8, 11, '#5b3518');
      g.strokeStyle = '#6b4120'; g.lineWidth = 3; g.beginPath(); g.arc(-20, -9, 13, 0, TAU); g.stroke();
      for (i = 0; i < 8; i++) line(g, [-20, -9, -20 + Math.cos(i * TAU / 8) * 15, -9 + Math.sin(i * TAU / 8) * 15], '#8a5a30', 2);
    }],
    farm: [470, 178, 1, function (g) {
      rect(g, 22, -44, 14, 44, '#d3c7b2'); g.fillStyle = '#8a969a'; g.beginPath(); g.arc(29, -44, 7, Math.PI, TAU); g.fill();
      rect(g, -26, -27, 48, 27, '#b8432f'); poly(g, [-31, -26, -21, -42, -2, -51, 17, -42, 27, -26], '#6b3a28'); poly(g, [-26, -27, -18, -39, -2, -46, 14, -39, 22, -27], '#c9523c');
      rect(g, -10, -19, 16, 19, '#f7ead0'); rect(g, -8, -17, 12, 17, '#8f3224'); line(g, [-8, -17, 4, 0], '#f7ead0', 1.6); line(g, [4, -17, -8, 0], '#f7ead0', 1.6);
      rect(g, -6, -37, 8, 8, '#f7ead0'); rect(g, -4, -35, 4, 6, '#e2b04a'); oval(g, -34, -4, 7, 6, '#e2b04a'); oval(g, -34, -4, 3, 2.6, '#c08a2c');
    }],
    boutique: [270, 178, 1, function (g) {
      rect(g, -17, -31, 34, 31, '#eab7b0'); rect(g, -19, -35, 38, 5, '#a8506a'); rect(g, -13, -16, 14, 13, '#fff0b8'); rect(g, 5, -17, 8, 17, '#a8506a');
      for (var i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#fff8ea' : '#d0607a'; g.beginPath(); g.moveTo(-17 + i * 5.7, -25); g.lineTo(-11.3 + i * 5.7, -25); g.lineTo(-11.3 + i * 5.7, -19); g.arc(-14.2 + i * 5.7, -19, 2.85, 0, Math.PI); g.fill(); }
      poly(g, [-9, -13, -3, -13, -1, -4, -11, -4], '#5d8f9c');
    }],
    stall: [214, 194, 1, function (g) {
      line(g, [-17, 0, -17, -24], '#7a4a24', 2.6); line(g, [17, 0, 17, -24], '#7a4a24', 2.6);
      rect(g, -20, -12, 40, 12, '#a86f38'); rect(g, -21, -13, 42, 3, '#c98f52');
      dot(g, -11, -16, 4, '#c9503f'); dot(g, -3, -16, 4, '#fff8ea'); dot(g, 5, -16, 4, '#5d8f9c'); dot(g, 13, -16, 4, '#e2b04a');
      for (var i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#fff3dc' : '#c9503f'; g.beginPath(); g.moveTo(-15 + i * 5, -36); g.lineTo(-10 + i * 5, -36); g.lineTo(-14 + i * 8 - 1, -25); g.arc(-19 + i * 8, -25, 4, 0, Math.PI); g.fill(); }
    }],
    broker: [274, 137, 1, function (g) {
      oval(g, 0, 3, 44, 7, '#6fb0c8'); oval(g, -12, 4, 20, 2, '#b5dde8');
      poly(g, [-18, -6, 20, -6, 14, 3, -13, 3], '#7a3f2a'); line(g, [0, -6, 0, -34], '#5b3518', 2);
      g.fillStyle = '#fff8ea'; g.beginPath(); g.moveTo(2, -33); g.quadraticCurveTo(18, -22, 14, -9); g.lineTo(2, -9); g.fill(); g.beginPath(); g.moveTo(-2, -30); g.quadraticCurveTo(-14, -20, -13, -9); g.lineTo(-2, -9); g.fill();
      poly(g, [0, -38, 10, -35.5, 0, -33], '#e8604c');
    }]
  };
  // Back to front.
  var ORDER = [['workers', 'factory'], ['workers', 'megaplant'], ['land', 'ranch'], ['workers', 'broker'], ['workers', 'textile'], ['upgrades', 'boutique'], ['workers', 'spinmill'], ['land', 'farm'], ['upgrades', 'stall']];

  function has(state, o) { return !!(state[o[0]] && state[o[0]][o[1]]); }

  function scenery(g, state) {
    var i, sky = g.createLinearGradient(0, 0, 0, 130);
    sky.addColorStop(0, '#7dbbd8'); sky.addColorStop(0.6, '#c9e6e3'); sky.addColorStop(1, '#ffeec4');
    rect(g, 0, 0, W, 150, sky);
    var sun = g.createRadialGradient(404, 38, 6, 404, 38, 92);
    sun.addColorStop(0, 'rgba(255,240,180,.95)'); sun.addColorStop(0.2, 'rgba(255,236,170,.5)'); sun.addColorStop(1, 'rgba(255,236,170,0)');
    rect(g, 300, 0, W - 300, 135, sun); dot(g, 404, 38, 15, '#fff4c4');
    // far blue mountains
    poly(g, [120, 130, 190, 74, 222, 96, 272, 56, 318, 98, 350, 84, 410, 124, 520, 92, 520, 140, 120, 140], '#a9c8c9');
    poly(g, [272, 56, 256, 69, 266, 72, 273, 67, 282, 73, 290, 72], '#f4f7ee'); poly(g, [190, 74, 180, 82, 190, 84, 200, 81], '#f4f7ee');
    hill(g, [0, 112, 110, 70, 250, 108, 400, 142, W, 96], '#a5c883', '#8fb868', 90, 160);
    for (i = 0; i < 9; i++) pine(g, 192 + i * 39 + i % 2 * 9, 112 + [2, 5, 9, 12, 14, 14, 10, 7, 1][i], 0.62 + i % 3 * 0.12, i % 2 ? '#6d9a66' : '#5f8d5e');
    hill(g, [0, 134, 180, 104, 330, 136, 440, 156, W, 126], '#93bf62', '#7fb04f', 115, 200);
    // patchwork fields, hedges
    g.globalAlpha = 0.5;
    poly(g, [396, 146, 462, 140, 488, 156, 414, 164], '#d9c766'); poly(g, [466, 139, 520, 132, 520, 152, 492, 155], '#a7c95e');
    g.globalAlpha = 1;
    [[205, 134], [212, 137], [368, 154], [376, 156], [505, 140], [513, 138]].forEach(function (p) { dot(g, p[0], p[1], 5, '#5f8f47'); });
    hill(g, [0, 170, 200, 146, 340, 172, 440, 184, W, 164], '#86b952', '#6fa544', 150, 240);
    tree(g, 306, 184, 0.8, '#578a43', '#76a856'); tree(g, 502, 182, 1.15, '#578a43', '#76a856'); tree(g, 12, 176, 1.5, '#4f8040', '#6c9e50'); tree(g, 206, 164, 0.8, '#5f9148', '#7cae5b');
    ORDER.forEach(function (o) {
      if (!has(state, o)) return;
      var b = BUILDINGS[o[1]];
      g.save(); g.translate(b[0], b[1]); oval(g, 0, 1, 26, 3.4, 'rgba(50,70,20,.2)'); b[3](g); g.restore();
    });
    // the near meadow
    var m = g.createLinearGradient(0, FENCE - 6, 0, H);
    m.addColorStop(0, '#83bb4c'); m.addColorStop(1, '#5f9a3a');
    g.fillStyle = m; g.beginPath(); g.moveTo(0, 196); g.quadraticCurveTo(200, 190, 340, 197); g.quadraticCurveTo(440, 202, W, 194); g.lineTo(W, H); g.lineTo(0, H); g.fill();
    g.globalAlpha = 0.16;
    oval(g, 150, 262, 130, 20, '#e8f29a'); oval(g, 400, 302, 140, 18, '#e8f29a'); oval(g, 380, 236, 90, 11, '#2f6a24');
    g.globalAlpha = 1;
    for (i = 0; i < 120; i++) {
      var x = (i * 137.5) % W, y = 216 + (i * 61.8) % (H - 222), s = 1 + (y - 200) / 160;
      if (y < 228 && x < 190) continue;
      line(g, [x, y, x - 2 * s, y - 4 * s], 'rgba(56,104,34,.5)', 1.1); line(g, [x, y, x + 1.5 * s, y - 5 * s], 'rgba(170,212,104,.7)', 1.1);
      if (i % 6 === 0) { dot(g, x + 7, y - 2, 1.9 * s, i % 4 ? '#fffaf0' : '#f6d05c'); dot(g, x + 7, y - 2, 0.8 * s, '#e8a83c'); }
    }
    cottage(g);
    // rustic fence from the garden to the edge
    for (i = 0; i < 2; i++) { line(g, [166, 206 + i * 8, W, 203 + i * 8], '#7d5430', 3.4); line(g, [166, 205 + i * 8, W, 202 + i * 8], '#b98a55', 1.4); }
    for (i = 0; i < 12; i++) { var px = 170 + i * 31; rect(g, px - 2.5, 198 - i % 2, 5, 21, '#8a5f36'); rect(g, px - 2.5, 198 - i % 2, 2, 21, '#b98a55'); }
  }

  // ---- The moving parts --------------------------------------------------

  function create(canvas) {
    var ctx = canvas.getContext('2d');
    var still = root.document.createElement('canvas'), stillKey = '';
    var flock = [], puffs = [], scale = 1;
    var seed = 7;
    var calm = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }

    function fit() {
      var css = canvas.clientWidth || W;
      var w = Math.round(css * Math.min(2.5, root.devicePixelRatio || 1));
      if (canvas.width !== w) { canvas.width = w; canvas.height = Math.round(w * H / W); }
      scale = canvas.width / W;
    }

    function addSheep() {
      var first = !flock.length;
      var s = {
        x: first ? 285 : 30 + rnd() * (W - 60), y: first ? 268 : FENCE + 42 + rnd() * (H - FENCE - 58),
        wait: 1 + rnd() * 3, face: rnd() < 0.5 ? -1 : 1, bob: rnd() * 6, size: 0.92 + rnd() * 0.25, dark: !first && rnd() < 0.08
      };
      s.tx = s.x; s.ty = s.y;
      flock.push(s);
    }

    function drawStill(state) {
      var key = canvas.width + '|' + ORDER.map(function (o) { return has(state, o) ? 1 : 0; }).join('');
      if (key !== stillKey) {
        stillKey = key;
        still.width = canvas.width; still.height = canvas.height;
        var g = still.getContext('2d');
        g.scale(scale, scale);
        scenery(g, state);
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(still, 0, 0);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
    }

    function smoke(x, y, t, n, size) {
      for (var i = 0; i < n; i++) {
        var u = ((calm ? 0.5 : t * 0.16) + i / n) % 1;
        ctx.globalAlpha = 0.6 * Math.sin(Math.PI * Math.min(1, u * 1.05));
        dot(ctx, x + Math.sin(u * 5 + i) * 5 * u + u * 16, y - u * 40 * size, (2.5 + u * 8) * size, '#fffaf2');
      }
      ctx.globalAlpha = 1;
    }

    function drawAir(state, t) {
      [[40, 30, 1], [230, 22, 0.8], [330, 50, 0.6]].forEach(function (c, i) {
        var x = (c[0] + (calm ? 0 : t * (2 + i))) % (W + 120) - 50;
        ctx.globalAlpha = 0.85;
        oval(ctx, x, c[1], 30 * c[2], 8 * c[2], '#fff'); oval(ctx, x - 9 * c[2], c[1] - 6 * c[2], 13 * c[2], 9 * c[2], '#fff'); oval(ctx, x + 9 * c[2], c[1] - 8 * c[2], 15 * c[2], 11 * c[2], '#fff');
      });
      ctx.globalAlpha = 1;
      smoke(138, 50, t, 5, 1); smoke(147, 51, t + 1.7, 3, 0.7);
      if (state.workers.factory) smoke(357, 76, t, 4, 0.7);
      if (state.workers.megaplant) { smoke(409, 64, t, 4, 0.7); smoke(458, 58, t + 1, 4, 0.7); }
    }

    function drawSheep(s, fluff, t) {
      var near = 0.86 + (s.y - FENCE) / (H - FENCE) * 0.5;       // bigger towards the front
      var k = s.size * near, r = 12 + 7 * fluff;
      var walk = s.moving && !calm ? Math.sin(t * 9 + s.bob) : 0;
      var wool = s.dark ? ['#8a7566', '#6f5c4f', '#a5907f'] : ['#fffaf0', '#e6dcc8', '#ffffff'];
      var skin = s.dark ? '#3b2f29' : '#4a3d37';
      ctx.save();
      oval(ctx, s.x, s.y + 1, (r + 5) * k, 4 * k, 'rgba(40,70,20,.28)');
      ctx.translate(s.x, s.y); ctx.scale(s.face * k, k);
      var lift = Math.abs(walk) * 1.4;
      // legs
      [[-8, 1], [-3, -1], [5, 1], [10, -1]].forEach(function (l) { line(ctx, [l[0], -11, l[0] + walk * 3 * l[1], -1], skin, 3.4); });
      ctx.translate(0, -13 - r * 0.45 - lift);
      // tail, then a cloud of curls that grows with the wool
      dot(ctx, -r - 1, 0, 3.6 + fluff * 1.5, wool[1]);
      var n = 9, i, a;
      for (i = 0; i < n; i++) { a = i / n * TAU; dot(ctx, Math.cos(a) * r * 0.76, Math.sin(a) * r * 0.5 + 1.5, r * 0.42, wool[1]); }
      for (i = 0; i < n; i++) { a = i / n * TAU; dot(ctx, Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.46 - 1, r * 0.4, wool[0]); }
      oval(ctx, 0, -1, r * 0.8, r * 0.55, wool[0]);
      ctx.strokeStyle = wool[1]; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
      if (fluff > 0.25) [[-7, -4], [1, -7], [-2, 2], [6, 0], [-10, 3]].forEach(function (c) { ctx.beginPath(); ctx.arc(c[0], c[1], 2.6, 0.3, 3.6); ctx.stroke(); });
      // head: ears, face, woolly fringe, a blink now and then
      var hx = r * 0.82 + 5, graze = !s.moving && Math.sin(t * 0.5 + s.bob * 3) > 0.35, hy = graze ? 6 : -5;
      ctx.translate(hx, hy); ctx.rotate(graze ? 0.5 : 0);
      oval(ctx, -6, -1, 5, 2.4, skin); oval(ctx, 0, 0, 6.2, 7.4, skin); oval(ctx, 2.6, 3.4, 3.8, 3.4, s.dark ? '#5a4a40' : '#6b5a52');
      dot(ctx, -3, -6.5, 3.4, wool[0]); dot(ctx, 1, -7.5, 3.6, wool[2]); dot(ctx, 4, -5.8, 2.6, wool[0]);
      if ((t + s.bob) % 4 < 0.14) line(ctx, [0.8, -1, 3.6, -1], '#fff', 1.2);
      else { dot(ctx, 2.2, -1.2, 2, '#fff'); dot(ctx, 2.8, -1.2, 1.1, '#1e1714'); }
      ctx.restore();
    }

    function drawDog(t) {
      var x = 200, y = 250;
      oval(ctx, x, y + 1, 15, 3.4, 'rgba(40,70,20,.28)');
      ctx.save(); ctx.translate(x, y);
      var wag = calm ? 0 : Math.sin(t * 7) * 4;
      line(ctx, [-9, -5, -17, -9 + wag], '#2f2a28', 4); dot(ctx, -17, -9 + wag, 2.3, '#fbf4e6');
      oval(ctx, -3, -8, 9.5, 9, '#2f2a28'); oval(ctx, 5, -11, 6, 10, '#2f2a28'); oval(ctx, 7, -8, 4, 7, '#fbf4e6');
      line(ctx, [4, -6, 4, 0], '#fbf4e6', 3.4); line(ctx, [9, -6, 9, 0], '#fbf4e6', 3.4);
      dot(ctx, 9, -23, 7, '#2f2a28'); poly(ctx, [3, -26, 3, -34, 9, -29], '#2f2a28'); poly(ctx, [10, -29, 15, -33, 15, -25], '#2f2a28');
      oval(ctx, 12.5, -20.5, 5, 3.6, '#fbf4e6'); line(ctx, [10, -29, 11, -21], '#fbf4e6', 2.2); dot(ctx, 17, -21.5, 1.7, '#1e1714'); dot(ctx, 7, -24, 1.3, '#fff'); dot(ctx, 13, -25, 1.3, '#1e1714');
      line(ctx, [4, -16, 12, -15.5], '#c9503f', 2.6);
      ctx.restore();
    }

    function label(text, x, y, size) {
      ctx.font = 'bold ' + size + 'px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center'; ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(255,250,235,.95)'; ctx.lineWidth = 4; ctx.strokeText(text, x, y);
      ctx.fillStyle = '#5b3518'; ctx.fillText(text, x, y);
    }

    function draw(state, dt, t) {
      fit();
      var want = Math.min(MAX_DRAWN, Math.max(0, Math.floor(state.sheep)));
      while (flock.length < want) addSheep();
      if (flock.length > want) flock.length = want;

      var fluff = state.sheep > 0 ? Math.min(1, state.fleece / Math.max(1e-9, root.SheepRules.fleeceCap(state))) : 0;

      flock.forEach(function (s) {
        s.wait -= dt;
        if (s.wait <= 0) {
          s.tx = Math.max(30, Math.min(W - 30, s.x + (rnd() - 0.5) * 140));
          s.ty = Math.max(FENCE + 40, Math.min(H - 10, s.y + (rnd() - 0.5) * 66));
          s.wait = 2 + rnd() * 6;
        }
        var dx = s.tx - s.x, dy = s.ty - s.y, d = Math.sqrt(dx * dx + dy * dy);
        s.moving = d > 1;
        if (s.moving) {
          var step = Math.min(d, 15 * dt);
          s.x += dx / d * step; s.y += dy / d * step;
          if (Math.abs(dx) > 2) s.face = dx > 0 ? 1 : -1;
        }
      });

      drawStill(state);
      drawAir(state, t);
      var dog = !!state.upgrades.dog;
      flock.slice().sort(function (a, b) { return a.y - b.y; }).forEach(function (s) {
        if (dog && s.y > 250) { drawDog(t); dog = false; }
        drawSheep(s, fluff, t);
      });
      if (dog) drawDog(t);

      if (state.sheep > MAX_DRAWN) label('+ ' + root.SheepUI.fmt(state.sheep - MAX_DRAWN, true) + ' more sheep', W - 84, H - 10, 14);

      // Floating "+wool" texts.
      for (var i = puffs.length - 1; i >= 0; i--) {
        var p = puffs[i];
        p.life -= dt;
        if (p.life <= 0) { puffs.splice(i, 1); continue; }
        p.y -= 34 * dt;
        ctx.globalAlpha = Math.min(1, p.life * 2);
        p.bits.forEach(function (b) { var u = 1 - p.life; dot(ctx, p.x0 + b[0] * u, p.y0 + b[1] * u + 34 * u * u, b[2], '#fffaf0'); });
        label(p.text, p.x, p.y, 17);
        ctx.globalAlpha = 1;
      }
    }

    function puff(x, y, text) {
      if (x == null) {
        var s = flock.length ? flock[Math.floor(rnd() * flock.length)] : { x: W / 2, y: H / 2 };
        x = s.x; y = s.y - 34;
      }
      var bits = [];
      if (!calm && text.charAt(0) === '+') for (var i = 0; i < 6; i++) bits.push([(rnd() - 0.5) * 70, -10 - rnd() * 34, 2 + rnd() * 3]);
      puffs.push({ x: x, y: y, x0: x, y0: y, text: text, life: 1, bits: bits });
      if (puffs.length > 30) puffs.shift();
    }

    /** Is this spot (drawing units) on the farmhouse? */
    function onHouse(x, y) { return x > HOUSE.x && x < HOUSE.x + HOUSE.w && y > HOUSE.y && y < HOUSE.y + HOUSE.h; }

    return { draw: draw, puff: puff, onHouse: onHouse, W: W, H: H };
  }

  root.SheepPasture = { create: create };
})(this);
