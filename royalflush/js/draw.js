/* Royal Flush. How it looks: the bathroom (drawn once), the king on his throne, the cards. */
(function (root) {
  'use strict';
  var K = root.PlayKit, R = root.Rules, NAMES = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'], FONT = 'ui-rounded, "Arial Rounded MT Bold", "Nunito", system-ui, sans-serif';
  // Each suit has its own colour, so a flush can be seen at a glance: hearts, spades, diamonds, clubs.
  var INK = ['#e0344c', '#2f3a66', '#ee8a12', '#1f9a5a'], SOFT = ['#ffe3e3', '#e0e6f6', '#fff0d2', '#dcf5e2'], EDGE = ['#f0b8bc', '#b9c4e2', '#f2d198', '#a9dcb8'];
  function suit(c, n, x, y, r, color) {
    c.save(); c.translate(x, y); c.scale(r, r); c.fillStyle = color || INK[n]; c.beginPath();
    if (n === 0) { c.moveTo(0, 1); c.bezierCurveTo(-1.7, -0.3, -0.9, -1.4, 0, -0.5); c.bezierCurveTo(0.9, -1.4, 1.7, -0.3, 0, 1); }
    if (n === 1) { c.moveTo(0, -1); c.bezierCurveTo(1.7, 0.3, 0.9, 1.1, 0.18, 0.45); c.lineTo(0.42, 1); c.lineTo(-0.42, 1); c.lineTo(-0.18, 0.45); c.bezierCurveTo(-0.9, 1.1, -1.7, 0.3, 0, -1); }
    if (n === 2) { c.moveTo(0, -1.05); c.lineTo(0.8, 0); c.lineTo(0, 1.05); c.lineTo(-0.8, 0); }
    if (n === 3) { c.arc(0, -0.5, 0.47, 0, 7); c.moveTo(-0.05, 0.22); c.arc(-0.5, 0.22, 0.47, 0, 7); c.moveTo(0.97, 0.22); c.arc(0.5, 0.22, 0.47, 0, 7); c.moveTo(0.1, 0); c.lineTo(0.42, 1); c.lineTo(-0.42, 1); c.lineTo(-0.1, 0); }
    c.fill(); c.restore();
  }
  // ---------- cards, 100 x 112 with 0, 0 in the middle ----------
  function plate(c, edge, fill, soft) { K.box(c, -47, -50, 94, 106, 16); c.fillStyle = 'rgba(20,50,70,.35)'; c.fill(); K.box(c, -47, -54, 94, 107, 16); c.fillStyle = edge; c.fill(); K.box(c, -44, -53, 88, 101, 14); c.fillStyle = fill; c.fill(); if (soft) { c.save(); c.clip(); K.disc(c, 30, 40, 52, soft); c.restore(); } }
  function face(c, card) {
    if (card === R.DUCK) { duck(c); return; }
    if (card === R.JOKER) {
      plate(c, '#8a5ce0', '#f3eaff', '#dcc8fb'); c.fillStyle = '#c98d4a'; K.box(c, -6, -44, 12, 56, 6); c.fill(); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(-3, -40, 3, 46);
      c.fillStyle = '#b32d42'; c.beginPath(); c.moveTo(-30, 36); c.quadraticCurveTo(-30, 6, 0, 6); c.quadraticCurveTo(30, 6, 30, 36); c.fill(); K.oval(c, 0, 36, 30, 7, '#7d1c2c'); c.fillStyle = '#e0533d'; c.beginPath(); c.moveTo(-23, 28); c.quadraticCurveTo(-20, 12, -4, 11); c.quadraticCurveTo(-14, 18, -15, 30); c.fill();
      [[-28, -30, 6], [28, -34, 7], [31, -8, 4.5], [-30, -4, 4.5]].forEach(function (s) { star(c, s[0], s[1], s[2], '#ffb52e'); }); return;
    }
    var s = (card / 13) | 0, r = card % 13; plate(c, EDGE[s], '#fffdf8', SOFT[s]);
    c.fillStyle = INK[s]; c.font = '900 55px ' + FONT; c.textAlign = 'left'; c.textBaseline = 'middle'; c.save(); c.translate(-38, -21); if (r === 8) c.scale(0.8, 1); c.fillText(NAMES[r], 0, 0); c.restore(); suit(c, s, 20, 24, 19);
    if (r > 8 && r < 12) { c.fillStyle = '#ffcf4a'; c.beginPath(); c.moveTo(8, -26); c.lineTo(6, -43); c.lineTo(15, -35); c.lineTo(22, -46); c.lineTo(29, -35); c.lineTo(38, -43); c.lineTo(36, -26); c.fill(); c.fillStyle = '#d99a1c'; c.fillRect(8, -29, 28, 4); }
  }
  function star(c, x, y, r, color) { c.fillStyle = color; c.beginPath(); for (var i = 0; i < 10; i++) { var a = i * 0.628 - 1.571, q = i & 1 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); }
  function duck(c) {
    plate(c, '#7cc4dc', '#bfe9f6', '#a5dcef'); K.oval(c, 0, 36, 36, 7, 'rgba(255,255,255,.7)'); K.oval(c, -4, 16, 33, 22, '#f2b61e'); K.oval(c, -4, 13, 33, 21, '#ffd23f'); c.fillStyle = '#ffd23f'; c.beginPath(); c.moveTo(-32, 12); c.quadraticCurveTo(-44, 2, -40, -8); c.quadraticCurveTo(-28, -2, -20, 0); c.fill();
    K.disc(c, 15, -14, 21, '#ffd23f'); K.oval(c, -8, 13, 17, 11, '#f2b61e', -0.2); K.oval(c, 36, -10, 12, 6, '#ff7a22'); K.disc(c, 21, -20, 4.5, '#2a2230'); K.disc(c, 19.6, -21.6, 1.6, '#fff'); K.oval(c, 5, -25, 6, 3.5, 'rgba(255,255,255,.6)', -0.6);
  }
  function put(c, card, x, y, w, turn, scale) {
    var p = K.pic('c' + card, 104, 118, function (d) { d.translate(52, 57); face(d, card); }, w / 100 * 2.1), k = w / 100 * (scale || 1);
    if (!turn) { c.drawImage(p, x - 52 * k, y - 57 * k, 104 * k, 118 * k); return; }
    c.save(); c.translate(x, y); c.rotate(turn); c.drawImage(p, -52 * k, -57 * k, 104 * k, 118 * k); c.restore();
  }

  // ---------- the king, 220 x 220, sitting; 0, 0 is the middle of the seat ----------
  function throne(c) {       // gold and velvet, and still a toilet
    K.box(c, -52, -112, 104, 92, 26); c.fillStyle = '#b0791f'; c.fill(); K.box(c, -48, -108, 96, 84, 23); c.fillStyle = '#ffcf4a'; c.fill(); K.box(c, -38, -98, 76, 70, 17); c.fillStyle = '#b32d55'; c.fill(); [[-20, -80], [20, -80], [0, -62], [-20, -44], [20, -44]].forEach(function (p) { K.disc(c, p[0], p[1], 3, '#7d1c3a'); });
    [-48, 0, 48].forEach(function (x, i) { K.disc(c, x, i === 1 ? -116 : -106, i === 1 ? 11 : 8, '#b0791f'); K.disc(c, x, i === 1 ? -118 : -108, i === 1 ? 9 : 6.5, '#ffe28a'); });
    c.fillStyle = '#c5d3df'; c.beginPath(); c.moveTo(-66, 24); c.quadraticCurveTo(-58, 52, -34, 58); c.lineTo(-42, 73); c.lineTo(42, 73); c.lineTo(34, 58); c.quadraticCurveTo(58, 52, 66, 24); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-64, 22); c.quadraticCurveTo(-54, 48, -30, 56); c.lineTo(-38, 70); c.lineTo(26, 70); c.lineTo(20, 56); c.quadraticCurveTo(44, 48, 52, 22); c.fill();
    K.oval(c, 0, 19, 74, 21, '#c5d3df'); K.oval(c, 0, 14, 74, 21, '#fff'); K.oval(c, 0, 8, 68, 16, '#d99a1c'); K.oval(c, 0, 5, 68, 16, '#ffe28a'); K.oval(c, 0, 5, 50, 10, '#2c5f8a');
  }
  function king(c, mood) {
    var up = mood === 'panic', i, s;
    // robe with ermine, feet in slippers
    [-1, 1].forEach(function (q) { K.oval(c, q * 20, 66, 17, 8, '#7d1c3a'); K.oval(c, q * 20, 63, 16, 8, '#e0446e'); K.disc(c, q * 25, 58, 5, '#fff'); });
    c.fillStyle = '#8a2348'; c.beginPath(); c.moveTo(-30, -44); c.quadraticCurveTo(-62, 0, -50, 46); c.quadraticCurveTo(0, 62, 50, 46); c.quadraticCurveTo(62, 0, 30, -44); c.fill(); c.fillStyle = '#c93a68'; c.beginPath(); c.moveTo(-28, -46); c.quadraticCurveTo(-57, 0, -46, 42); c.quadraticCurveTo(0, 56, 46, 42); c.quadraticCurveTo(57, 0, 28, -46); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-11, -44); c.lineTo(11, -44); c.lineTo(13, 51); c.lineTo(-13, 51); c.fill(); for (i = 0; i < 5; i++) K.oval(c, i % 2 ? 4 : -4, -28 + i * 17, 2, 4, '#33263a');
    c.lineCap = 'round';
    if (mood === 'calm' || mood === 'glee') {     // reads the paper
      [-1, 1].forEach(function (q) { c.strokeStyle = '#a92d54'; c.lineWidth = 20; c.beginPath(); c.moveTo(q * 34, -26); c.quadraticCurveTo(q * 56, 4, q * 42, 10); c.stroke(); });
      if (mood === 'calm') { c.fillStyle = '#d8d2c2'; c.beginPath(); c.moveTo(-50, -14); c.lineTo(0, -8); c.lineTo(50, -14); c.lineTo(50, 28); c.lineTo(0, 35); c.lineTo(-50, 28); c.fill(); c.fillStyle = '#fbf7ea'; c.beginPath(); c.moveTo(-48, -14); c.lineTo(0, -8); c.lineTo(0, 32); c.lineTo(-48, 26); c.moveTo(48, -14); c.lineTo(0, -8); c.lineTo(0, 32); c.lineTo(48, 26); c.fill(); c.strokeStyle = '#b9b2a0'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -8); c.lineTo(0, 32); for (i = 0; i < 4; i++) { c.moveTo(8, 3 + i * 7); c.lineTo(41, -1 + i * 7); c.moveTo(-41, 13 + i * 4); c.lineTo(-8, 17 + i * 4); } c.stroke(); suit(c, 0, -25, 0, 8); }
      [-1, 1].forEach(function (q) { K.disc(c, q * (mood === 'calm' ? 48 : 40), 8, 9, '#ffd2b0'); });
    } else [-1, 1].forEach(function (q) { var hy = up ? -84 : -46; c.strokeStyle = '#a92d54'; c.lineWidth = 19; c.beginPath(); c.moveTo(q * 32, -26); c.quadraticCurveTo(q * 62, -24, q * (up ? 60 : 40), hy + 12); c.stroke(); K.disc(c, q * (up ? 60 : 38), hy, 9.5, '#ffd2b0'); });
    for (i = -4; i < 5; i++) K.disc(c, i * 9, -42 + (16 - i * i) * 0.7, 9, '#fff'); for (i = -2; i < 3; i++) K.oval(c, i * 15, -36 + (4 - i * i) * 1.7, 2, 3.5, '#33263a');
    // head
    var y = -80; K.disc(c, -35, y + 4, 8, '#ffc49c'); K.disc(c, 35, y + 4, 8, '#ffc49c'); K.oval(c, 0, y, 36, 34, '#ffd2b0');
    c.fillStyle = '#f4f1ea'; c.beginPath(); c.moveTo(-36, y + 2); c.quadraticCurveTo(-40, y + 40, 0, y + 48); c.quadraticCurveTo(40, y + 40, 36, y + 2); c.quadraticCurveTo(26, y + 14, 0, y + 12); c.quadraticCurveTo(-26, y + 14, -36, y + 2); c.fill();
    K.oval(c, -11, y + 14, 13, 7, '#fff', -0.25); K.oval(c, 11, y + 14, 13, 7, '#fff', 0.25); K.oval(c, 0, y + 7, 9, 7.5, '#ff9c84'); K.oval(c, -24, y + 6, 7, 4.5, 'rgba(240,90,90,.4)'); K.oval(c, 24, y + 6, 7, 4.5, 'rgba(240,90,90,.4)');
    if (up) K.oval(c, 0, y + 28, 10, 11, '#7a2f3d'); else if (mood === 'worry') K.oval(c, 0, y + 26, 6, 5, '#7a2f3d'); else { c.fillStyle = '#7a2f3d'; c.beginPath(); c.arc(0, y + 21, mood === 'glee' ? 10 : 6, 0, 3.15); c.fill(); }
    [-13, 13].forEach(function (x) {
      s = x < 0 ? -1 : 1; c.strokeStyle = '#e8e2d6'; c.lineWidth = 6;
      if (mood === 'glee') { c.strokeStyle = '#33263a'; c.lineWidth = 4; c.beginPath(); c.arc(x, y - 4, 7, 3.4, 6.02); c.stroke(); }
      else if (mood === 'calm') { K.oval(c, x, y - 4, 5, 6, '#33263a'); K.disc(c, x - 1.5, y - 6, 2, '#fff'); }
      else { K.disc(c, x, y - 5, up ? 10 : 8, '#fff'); K.disc(c, x, y - 4 + (up ? 2 : 1), up ? 3.5 : 4, '#33263a'); }
      c.strokeStyle = '#fff'; c.lineWidth = 6; c.beginPath(); c.moveTo(x - s * 9, y - (mood === 'calm' ? 16 : 19)); c.lineTo(x + s * 9, y - (mood === 'calm' ? 17 : 24) + (mood === 'calm' ? 1 : 0) + (up || mood === 'worry' ? 8 : 0)); c.stroke();
    });
    c.fillStyle = '#b0791f'; c.beginPath(); c.moveTo(-31, y - 22); c.lineTo(-38, y - 58); c.lineTo(-17, y - 41); c.lineTo(0, y - 66); c.lineTo(17, y - 41); c.lineTo(38, y - 58); c.lineTo(31, y - 22); c.fill();
    c.fillStyle = '#ffcf4a'; c.beginPath(); c.moveTo(-28, y - 25); c.lineTo(-34, y - 52); c.lineTo(-17, y - 37); c.lineTo(0, y - 60); c.lineTo(17, y - 37); c.lineTo(34, y - 52); c.lineTo(28, y - 25); c.fill(); K.box(c, -31, y - 30, 62, 9, 4); c.fillStyle = '#ffe28a'; c.fill(); [[-38, -58, '#7fd0ff'], [0, -66, '#e8434f'], [38, -58, '#7fd0ff']].forEach(function (p) { K.disc(c, p[0], y + p[1], 5.5, p[2]); });
  }
  // s: the height of king and throne together; float: he left the throne on a rubber duck
  function sit(c, mood, x, y, s, turn, float) {
    var k = s / 210;
    if (!float) c.drawImage(K.pic('throne', 160, 220, function (d) { d.translate(80, 136); throne(d); }, k * 2.1), x - 80 * k, y - 136 * k, 160 * k, 220 * k);
    c.save(); c.translate(x, y - (float ? 0 : 27 * k)); if (turn) c.rotate(turn);
    if (float) { c.save(); c.scale(k * 1.5, k * 1.5); c.translate(0, 36); c.drawImage(K.pic('float', 110, 100, function (d) { d.translate(50, 50); d.save(); d.beginPath(); d.rect(-60, -50, 120, 84); d.clip(); d.translate(0, 0); duckBody(d); d.restore(); }, k * 3), -50, -50, 110, 100); c.restore(); }
    c.drawImage(K.pic('king' + mood, 160, 230, function (d) { d.translate(80, 150); king(d, mood); }, k * 2.1), -80 * k, -150 * k, 160 * k, 230 * k); c.restore();
  }
  function duckBody(c) { K.oval(c, -4, 14, 46, 26, '#f2b61e'); K.oval(c, -4, 10, 46, 25, '#ffd23f'); K.disc(c, 38, -14, 17, '#ffd23f'); K.oval(c, 55, -10, 9, 5, '#ff7a22'); K.disc(c, 42, -19, 3.5, '#2a2230'); }

  // ---------- the bathroom, drawn once. P: see place() in game.js ----------
  function room(c, w, h, P) {
    var s = 46, x, y, i, g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5cc4b8'); g.addColorStop(1, '#2f8f8a'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (y = 0; y * s < h; y++) for (x = 0; x * s < w; x++) { var q = Math.sin(x * 12.9 + y * 78.2) * 43758.5; q -= Math.floor(q); c.fillStyle = 'rgba(255,255,255,' + (0.07 + q * 0.1) + ')'; K.box(c, x * s + 2, y * s + 2, s - 4, s - 4, 6); c.fill(); }
    var band = P.floor; c.fillStyle = '#b32d55'; c.fillRect(0, band - 30, w, 10); c.fillStyle = '#ffcf4a'; c.fillRect(0, band - 32, w, 3); c.fillRect(0, band - 20, w, 3);
    g = c.createRadialGradient(P.mid, P.ky - 40, 20, P.mid, P.ky - 40, 260); g.addColorStop(0, 'rgba(255,250,210,.6)'); g.addColorStop(1, 'rgba(255,250,210,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    // the king's shelf, with curtains on both sides of him
    var kw = Math.min(w, P.gw + 40), k = P.ks / 170;
    [-1, 1].forEach(function (q) { var cx = P.mid + q * Math.min(w / 2, kw / 2 + 12), top = 0, l = 66 * k; c.fillStyle = '#7d1c3a'; c.beginPath(); c.moveTo(cx + q * w, top); c.lineTo(cx - q * l * 1.25, top); c.quadraticCurveTo(cx - q * l * 1.1, P.floor * 0.55, cx - q * 2, P.floor * 0.72); c.quadraticCurveTo(cx - q * l * 0.7, P.floor * 0.85, cx - q * l * 0.6, P.floor); c.lineTo(cx + q * w, P.floor); c.fill(); c.strokeStyle = 'rgba(255,150,180,.35)'; c.lineWidth = 6; for (i = 1; i < 4; i++) { c.beginPath(); c.moveTo(cx - q * l * (0.35 * i - 0.1), 0); c.quadraticCurveTo(cx - q * l * 0.3 * i, P.floor * 0.5, cx + q * 1, P.floor * 0.71); c.stroke(); } if (w > kw + 60) for (i = 1; i < 30; i++) { c.beginPath(); c.moveTo(cx + q * i * 38, 0); c.quadraticCurveTo(cx + q * (i * 38 + 12), P.floor * 0.5, cx + q * i * 38, P.floor); c.stroke(); } K.box(c, cx - q * 6 - 12, P.floor * 0.69, 34, 10, 5); c.fillStyle = '#ffcf4a'; c.fill(); });
    c.fillStyle = 'rgba(15,60,70,.25)'; K.box(c, P.mid - kw / 2, P.floor + 4, kw, 20, 8); c.fill(); K.box(c, P.mid - kw / 2, P.floor - 6, kw, 20, 8); c.fillStyle = '#d99a1c'; c.fill(); K.box(c, P.mid - kw / 2, P.floor - 8, kw, 17, 8); c.fillStyle = '#ffe28a'; c.fill(); K.box(c, P.mid - kw / 2 + 4, P.floor - 6, kw - 8, 5, 3); c.fillStyle = '#fff6d2'; c.fill();
    if (P.title) return;
    // the frame round the cards, and the drain
    K.box(c, P.gx - 7, P.gy - 5, P.gw + 14, P.gh + 14, 24); c.fillStyle = 'rgba(15,60,70,.35)'; c.fill(); K.box(c, P.gx - 7, P.gy - 8, P.gw + 14, P.gh + 14, 24); c.fillStyle = '#fff'; c.fill(); K.box(c, P.gx - 3, P.gy - 4, P.gw + 6, P.gh + 6, 20); c.fillStyle = '#2c7f86'; c.fill();
    for (i = 0; i < 25; i++) { K.box(c, P.gx + (i % 5) * P.s + P.s * 0.06, P.gy + ((i / 5) | 0) * P.sh + P.sh * 0.06, P.s * 0.88, P.sh * 0.88, 12); c.fillStyle = 'rgba(255,255,255,.08)'; c.fill(); }
    if (P.gx > 240) [[P.gx * 0.45, 0.62], [w - P.gx * 0.45, 0.62]].forEach(function (p, n) {      // mirror and towel on a wide screen
      if (n) { K.box(c, p[0] - 75, h * 0.3, 150, 12, 6); c.fillStyle = '#ffcf4a'; c.fill(); K.box(c, p[0] - 52, h * 0.3 + 3, 104, h * 0.3, 8); c.fillStyle = '#e8eefc'; c.fill(); [0.4, 0.5].forEach(function (t) { c.fillStyle = '#c93a68'; c.fillRect(p[0] - 52, h * t + 26, 104, 12); }); }
      else { K.oval(c, p[0], h * 0.42, 82, 112, '#b0791f'); K.oval(c, p[0], h * 0.42 - 3, 80, 110, '#ffcf4a'); K.oval(c, p[0], h * 0.42 - 3, 68, 97, '#cdeef4'); c.save(); c.beginPath(); c.ellipse(p[0], h * 0.42 - 3, 68, 97, 0, 0, 7); c.clip(); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 18; c.beginPath(); c.moveTo(p[0] - 60, h * 0.42 + 40); c.lineTo(p[0] + 30, h * 0.42 - 90); c.stroke(); c.lineWidth = 7; c.beginPath(); c.moveTo(p[0] - 30, h * 0.42 + 60); c.lineTo(p[0] + 60, h * 0.42 - 60); c.stroke(); c.restore(); }
    });
  }
  root.Draw = { NAMES: NAMES, FONT: FONT, INK: INK, put: put, sit: sit, room: room };
})(window);
