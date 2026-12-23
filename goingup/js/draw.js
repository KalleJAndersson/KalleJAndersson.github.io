/* Going Up? How it looks: the hotel lobby (drawn once), the lift shaft, the cards and the guests on them. */
(function (root) {
  'use strict';
  var K = root.PlayKit, NAMES = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], FONT = 'ui-rounded, "Arial Rounded MT Bold", "Nunito", system-ui, sans-serif';
  var RED = '#d8374a', INK = '#2b3350';

  // ---------- the thirteen guests, a head about 100 wide with its middle at 0, 0 ----------
  function eye(c, x, y, r) { K.oval(c, x, y, r * 0.85, r, '#2a2230'); K.disc(c, x - r * 0.25, y - r * 0.35, r * 0.34, '#fff'); }
  function eyes(c, y, gap, r) { eye(c, -gap, y, r || 6); eye(c, gap, y, r || 6); }
  function cheeks(c, y, gap) { K.oval(c, -gap, y, 8, 5, 'rgba(240,90,100,.35)'); K.oval(c, gap, y, 8, 5, 'rgba(240,90,100,.35)'); }
  function smile(c, y, r, color) { c.strokeStyle = color || '#4a3038'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.arc(0, y, r || 7, 0.5, 2.64); c.stroke(); }
  function both(f) { f(-1); f(1); }
  function ear(c, s, x, y, tx, ty, w, fur, inner) {
    c.fillStyle = fur; c.beginPath(); c.moveTo(s * (x - w), y); c.quadraticCurveTo(s * (tx - w * 0.3), ty, s * tx, ty); c.quadraticCurveTo(s * (x + w), y - 12, s * (x + w), y + 10); c.fill();
    if (inner) { c.fillStyle = inner; c.beginPath(); c.moveTo(s * (x - w * 0.35), y - 4); c.lineTo(s * (tx - 2), ty + 11); c.lineTo(s * (x + w * 0.55), y + 2); c.fill(); }
  }
  var GUESTS = [
    function (c) {      // mole, in the cellar
      K.oval(c, 0, 4, 42, 38, '#6b5a66'); K.oval(c, 0, 18, 26, 18, '#8d7a86'); K.oval(c, 0, 8, 14, 10, '#f294a4'); K.oval(c, -4, 5, 4, 2.5, '#ffd3da');
      c.strokeStyle = '#e9b93c'; c.lineWidth = 3.5; both(function (s) { K.disc(c, s * 17, -8, 10, 'rgba(220,240,255,.85)'); c.beginPath(); c.arc(s * 17, -8, 10, 0, 7); c.stroke(); K.disc(c, s * 16, -7, 3.5, '#2a2230'); }); c.beginPath(); c.moveTo(-7, -9); c.lineTo(7, -9); c.stroke(); smile(c, 20, 7);
      K.oval(c, 0, -30, 30, 9, '#e9b93c'); K.box(c, -20, -46, 40, 18, 9); c.fillStyle = '#ffcf4a'; c.fill(); K.disc(c, 0, -37, 6, '#fff');
    },
    function (c) {      // mouse
      both(function (s) { K.disc(c, s * 31, -24, 23, '#9aa3b5'); K.disc(c, s * 31, -23, 15, '#f6b3bd'); });
      K.oval(c, 0, 8, 37, 34, '#b3bccd'); K.oval(c, 0, 22, 21, 16, '#e8ecf4'); eyes(c, 3, 14, 7); K.oval(c, 0, 16, 6, 5, '#e8747c'); cheeks(c, 19, 26);
      c.fillStyle = '#fff'; c.fillRect(-5, 26, 4.6, 8); c.fillRect(0.4, 26, 4.6, 8); c.strokeStyle = '#7d879b'; c.lineWidth = 1.8; both(function (s) { [14, 20].forEach(function (y) { c.beginPath(); c.moveTo(s * 18, y); c.lineTo(s * 42, y - 3 + (y - 14)); c.stroke(); }); });
    },
    function (c) {      // hedgehog
      c.fillStyle = '#6d4a34'; c.beginPath(); for (var i = 0; i < 15; i++) { var a = 2.75 + i / 14 * 3.92, b = a + 0.14; c.lineTo(Math.cos(a) * 48, 4 + Math.sin(a) * 48); c.lineTo(Math.cos(b) * 34, 4 + Math.sin(b) * 34); } c.fill();
      K.oval(c, 0, 10, 38, 32, '#8a6044'); K.oval(c, -13, 12, 21, 23, '#ffe2bf'); K.oval(c, 13, 12, 21, 23, '#ffe2bf'); K.oval(c, 0, 23, 24, 17, '#ffe2bf'); eyes(c, 8, 13); K.oval(c, 0, 19, 7, 6, '#33263a'); cheeks(c, 24, 21); smile(c, 26, 6);
    },
    function (c) {      // rabbit
      both(function (s) { K.oval(c, s * 16, -34, 11, 28, '#fff', s * 0.18); K.oval(c, s * 16, -32, 5.5, 20, '#f9b8c4', s * 0.18); });
      K.oval(c, 0, 12, 37, 32, '#fff'); K.oval(c, 0, 12, 37, 32, 'rgba(200,215,235,.35)'); K.oval(c, 0, 10, 35, 29, '#fff'); eyes(c, 7, 14, 7); K.oval(c, 0, 18, 5, 4, '#f07a90'); cheeks(c, 21, 24);
      c.fillStyle = '#eef3fa'; K.box(c, -6, 27, 12, 10, 3); c.fill(); c.strokeStyle = '#c4cddc'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, 27); c.lineTo(0, 37); c.stroke(); smile(c, 21, 6, '#a58a94');
    },
    function (c) {      // frog
      both(function (s) { K.disc(c, s * 21, -22, 17, '#5cb85a'); K.disc(c, s * 21, -23, 12, '#fff'); K.oval(c, s * 20, -22, 6, 8, '#2a2230'); K.disc(c, s * 20 - 2, -26, 2.5, '#fff'); });
      K.oval(c, 0, 8, 45, 32, '#6fcb68'); K.oval(c, 0, 20, 34, 18, '#c9f0b4'); c.strokeStyle = '#2f7a3a'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.arc(0, -8, 31, 0.6, 2.54); c.stroke(); cheeks(c, 8, 33); K.disc(c, -4, 0, 2, '#2f7a3a'); K.disc(c, 4, 0, 2, '#2f7a3a');
    },
    function (c) {      // pig
      both(function (s) { ear(c, s, 27, -18, 40, -42, 15, '#f08aa4', '#d9637f'); });
      K.oval(c, 0, 4, 43, 38, '#ffa9bd'); eyes(c, -4, 18); K.oval(c, 0, 13, 18, 13, '#f07f9b'); K.oval(c, -6, 13, 3.5, 5, '#a83f5c'); K.oval(c, 6, 13, 3.5, 5, '#a83f5c'); cheeks(c, 14, 31); smile(c, 25, 7);
    },
    function (c) {      // cat
      both(function (s) { ear(c, s, 25, -18, 36, -50, 16, '#f59a45', '#ffc9b0'); });
      K.oval(c, 0, 4, 43, 36, '#f59a45'); c.strokeStyle = '#d06a1d'; c.lineWidth = 6; c.lineCap = 'round'; [[0, -30, 0, -14], [-12, -27, -10, -16], [12, -27, 10, -16]].forEach(function (l) { c.beginPath(); c.moveTo(l[0], l[1]); c.lineTo(l[2], l[3]); c.stroke(); });
      K.oval(c, -9, 18, 14, 11, '#fff'); K.oval(c, 9, 18, 14, 11, '#fff'); both(function (s) { K.oval(c, s * 18, 0, 10, 11, '#d9f28a'); K.oval(c, s * 18, 0, 4, 9, '#2a2230'); }); K.oval(c, 0, 12, 5, 4, '#e8747c'); smile(c, 17, 6);
      c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2; both(function (s) { [14, 20].forEach(function (y) { c.beginPath(); c.moveTo(s * 24, y); c.lineTo(s * 50, y - 4 + (y - 14) * 1.5); c.stroke(); }); });
    },
    function (c) {      // fox
      both(function (s) { ear(c, s, 27, -14, 40, -50, 17, '#e8622f', '#4a2a2a'); });
      c.fillStyle = '#e8622f'; c.beginPath(); c.moveTo(-46, -8); c.quadraticCurveTo(-30, -36, 0, -34); c.quadraticCurveTo(30, -36, 46, -8); c.quadraticCurveTo(38, 18, 0, 42); c.quadraticCurveTo(-38, 18, -46, -8); c.fill();
      both(function (s) { c.fillStyle = '#fff3e4'; c.beginPath(); c.moveTo(s * 45, -5); c.quadraticCurveTo(s * 18, -2, 0, 24); c.lineTo(0, 41); c.quadraticCurveTo(s * 36, 20, s * 45, -5); c.fill(); }); eyes(c, 0, 17); K.oval(c, 0, 32, 8, 6.5, '#2a2230'); K.oval(c, -2, 30, 2.5, 1.6, '#fff');
    },
    function (c) {      // bear
      both(function (s) { K.disc(c, s * 30, -27, 15, '#8a5a3a'); K.disc(c, s * 30, -26, 8, '#c98d62'); });
      K.oval(c, 0, 4, 43, 39, '#a06a44'); K.oval(c, 0, 19, 21, 16, '#e8c49a'); eyes(c, -2, 17); K.oval(c, 0, 12, 8, 6, '#33263a'); smile(c, 18, 7); cheeks(c, 12, 31);
    },
    function (c) {      // panda
      both(function (s) { K.disc(c, s * 31, -27, 15, '#2e2a3a'); });
      K.oval(c, 0, 4, 44, 39, '#fff'); K.oval(c, 0, 6, 44, 38, 'rgba(190,205,230,.25)'); both(function (s) { K.oval(c, s * 18, 0, 12, 14, '#2e2a3a', s * 0.5); K.disc(c, s * 16, 0, 5, '#fff'); K.disc(c, s * 15.5, 1, 3.2, '#2a2230'); }); K.oval(c, 0, 15, 7, 5, '#2e2a3a'); smile(c, 19, 7); cheeks(c, 20, 28);
    },
    function (c) {      // raccoon with a bellboy's cap
      both(function (s) { ear(c, s, 28, -14, 38, -40, 14, '#7a8396', '#d5dae4'); });
      K.oval(c, 0, 8, 43, 34, '#98a1b3'); K.oval(c, 0, 24, 26, 16, '#eef1f6'); both(function (s) { K.oval(c, s * 19, 5, 17, 11, '#3a3f50', s * 0.3); K.disc(c, s * 17, 4, 6.5, '#fff'); K.disc(c, s * 16, 5, 4, '#2a2230'); }); K.oval(c, 0, 18, 7, 5.5, '#2a2230'); smile(c, 23, 6);
      K.box(c, -21, -47, 42, 24, 6); c.fillStyle = '#d8374a'; c.fill(); K.box(c, -23, -28, 46, 8, 4); c.fillStyle = '#ffcf4a'; c.fill(); K.disc(c, 0, -47, 4, '#ffcf4a'); K.disc(c, -10, -36, 2.4, '#ffcf4a'); K.disc(c, 10, -36, 2.4, '#ffcf4a');
    },
    function (c) {      // sheep with a tiara
      for (var i = 0; i < 11; i++) { var a = 2.6 + i / 10 * 4.22; K.disc(c, Math.cos(a) * 36, 2 + Math.sin(a) * 34, 14, '#f3ecff'); } K.disc(c, 0, -14, 28, '#fff');
      both(function (s) { K.oval(c, s * 38, 8, 14, 7, '#6b5a78', s * 0.45); }); K.oval(c, 0, 12, 27, 29, '#7d6a8c'); eyes(c, 6, 12); both(function (s) { c.strokeStyle = '#2a2230'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(s * 17, 1); c.lineTo(s * 22, -3); c.stroke(); }); cheeks(c, 17, 17); K.oval(c, 0, 22, 6, 4, '#f3b3c4'); smile(c, 26, 6, '#fff'); K.disc(c, -14, -19, 9, '#fff'); K.disc(c, 3, -20, 10, '#f3ecff'); K.disc(c, 16, -17, 8, '#fff');
      c.fillStyle = '#ffcf4a'; c.beginPath(); c.moveTo(-23, -28); c.lineTo(-24, -45); c.lineTo(-11, -36); c.lineTo(0, -53); c.lineTo(11, -36); c.lineTo(24, -45); c.lineTo(23, -28); c.fill(); K.disc(c, 0, -37, 4.5, '#ff5a8a'); K.disc(c, -14, -34, 3, '#7fd0ff'); K.disc(c, 14, -34, 3, '#7fd0ff');
    },
    function (c) {      // lion with a crown
      for (var i = 0; i < 14; i++) { var a = i / 14 * 6.283; K.disc(c, Math.cos(a) * 37, 5 + Math.sin(a) * 36, 14, i % 2 ? '#b8541c' : '#cf6a24'); } K.disc(c, 0, 5, 38, '#c4601f'); both(function (s) { K.disc(c, s * 27, -18, 10, '#f5b64a'); });
      K.oval(c, 0, 8, 32, 30, '#ffc95e'); K.oval(c, -8, 20, 12, 9, '#fff1d0'); K.oval(c, 8, 20, 12, 9, '#fff1d0'); eyes(c, 3, 13); K.oval(c, 0, 13, 7, 5, '#7a3a2a'); smile(c, 18, 6); cheeks(c, 15, 23);
      c.fillStyle = '#ffd94f'; c.beginPath(); c.moveTo(-24, -24); c.lineTo(-29, -48); c.lineTo(-13, -37); c.lineTo(0, -54); c.lineTo(13, -37); c.lineTo(29, -48); c.lineTo(24, -24); c.fill(); c.fillStyle = '#e0a020'; c.fillRect(-24, -29, 48, 6); K.disc(c, 0, -36, 4.5, '#d8374a');
    }
  ];

  function suit(c, n, x, y, r) {      // hearts, spades, diamonds, clubs
    c.save(); c.translate(x, y); c.scale(r, r); c.fillStyle = n % 2 ? INK : RED; c.beginPath();
    if (n === 0) { c.moveTo(0, 1); c.bezierCurveTo(-1.7, -0.3, -0.9, -1.4, 0, -0.5); c.bezierCurveTo(0.9, -1.4, 1.7, -0.3, 0, 1); }
    if (n === 1) { c.moveTo(0, -1); c.bezierCurveTo(1.7, 0.3, 0.9, 1.1, 0.18, 0.45); c.lineTo(0.42, 1); c.lineTo(-0.42, 1); c.lineTo(-0.18, 0.45); c.bezierCurveTo(-0.9, 1.1, -1.7, 0.3, 0, -1); }
    if (n === 2) { c.moveTo(0, -1.05); c.lineTo(0.8, 0); c.lineTo(0, 1.05); c.lineTo(-0.8, 0); }
    if (n === 3) { c.arc(0, -0.5, 0.47, 0, 7); c.moveTo(-0.05, 0.22); c.arc(-0.5, 0.22, 0.47, 0, 7); c.moveTo(0.97, 0.22); c.arc(0.5, 0.22, 0.47, 0, 7); c.moveTo(0.1, 0); c.lineTo(0.42, 1); c.lineTo(-0.42, 1); c.lineTo(-0.1, 0); }
    c.fill(); c.restore();
  }
  // ---------- cards, 100 x 136 with 0, 0 in the middle ----------
  var CW = 100, CH = 136;
  function face(c, card) {
    var f = card % 13, s = (card / 13) | 0;
    K.box(c, -50, -66, 100, 136, 13); c.fillStyle = 'rgba(10,30,34,.4)'; c.fill();
    K.box(c, -50, -68, 100, 135, 13); c.fillStyle = s % 2 ? '#c9d3e6' : '#f0c4bd'; c.fill(); K.box(c, -47, -65, 94, 129, 11); c.fillStyle = '#fffdf6'; c.fill();
    c.save(); K.box(c, -41, -24, 82, 82, 9); c.fillStyle = s % 2 ? '#d5e4f4' : '#ffe1d6'; c.fill(); c.clip(); K.disc(c, 0, 62, 46, s % 2 ? '#bcd2ea' : '#ffcbb9'); c.translate(0, 25); c.scale(0.74, 0.74); GUESTS[f](c); c.restore();
    c.fillStyle = s % 2 ? INK : RED; c.font = '900 41px ' + FONT; c.textAlign = 'left'; c.textBaseline = 'middle'; c.save(); c.translate(-43, -43); if (f === 9) c.scale(0.84, 1); c.fillText(NAMES[f], 0, 0); c.restore();
    suit(c, s, 28, -45, 14);
  }
  function back(c) {
    K.box(c, -50, -66, 100, 136, 13); c.fillStyle = 'rgba(10,30,34,.4)'; c.fill(); K.box(c, -50, -68, 100, 135, 13); c.fillStyle = '#8f2334'; c.fill(); K.box(c, -47, -65, 94, 129, 11); c.fillStyle = '#fff3dc'; c.fill(); K.box(c, -41, -59, 82, 117, 8); c.fillStyle = '#b32d42'; c.fill();
    c.save(); c.clip(); c.strokeStyle = 'rgba(255,214,120,.55)'; c.lineWidth = 3; for (var i = 1; i < 6; i++) { c.beginPath(); c.arc(0, 60, i * 22, 3.14, 6.29); c.stroke(); c.beginPath(); c.arc(0, -60, i * 22, 0, 3.15); c.stroke(); } c.restore();
    K.disc(c, 0, 0, 19, '#ffcf4a'); K.disc(c, 0, 0, 15, '#b32d42'); c.fillStyle = '#ffcf4a'; c.beginPath(); c.moveTo(0, -10); c.lineTo(8, -1); c.lineTo(-8, -1); c.moveTo(0, 10); c.lineTo(8, 2); c.lineTo(-8, 2); c.fill();
  }
  function bag(c) { K.oval(c, 0, 20, 24, 5, 'rgba(10,30,34,.3)'); c.strokeStyle = '#5a3420'; c.lineWidth = 5; K.box(c, -9, -23, 18, 14, 5); c.stroke(); K.box(c, -25, -14, 50, 33, 7); c.fillStyle = '#7a4527'; c.fill(); K.box(c, -23, -13, 46, 28, 6); c.fillStyle = '#b8713c'; c.fill(); c.fillStyle = '#ffcf4a'; c.fillRect(-14, -13, 5, 28); c.fillRect(9, -13, 5, 28); K.disc(c, 0, 1, 5, '#e8434f'); }
  function key(c) { c.lineCap = 'round'; c.lineJoin = 'round'; [['#7a5010', 15], ['#ffcf4a', 9]].forEach(function (q) { c.strokeStyle = q[0]; c.lineWidth = q[1]; c.beginPath(); c.arc(0, -17, 12, 0, 7); c.moveTo(0, -5); c.lineTo(0, 28); c.moveTo(0, 26); c.lineTo(11, 26); c.moveTo(0, 14); c.lineTo(9, 14); c.stroke(); }); }
  function sprite(card, w) { return K.pic(card < 0 ? 'back' : 'c' + card, 108, 144, function (d) { d.translate(54, 70); if (card < 0) back(d); else face(d, card); }, w / 100 * 2.1); }
  function put(c, card, x, y, w, turn, sx) {
    var k = w / 100, p = sprite(card, w);
    if (!turn && !sx) { c.drawImage(p, x - 54 * k, y - 70 * k, 108 * k, 144 * k); return; }
    c.save(); c.translate(x, y); if (turn) c.rotate(turn); c.scale(k * (sx || 1), k); c.drawImage(p, -54, -70, 108, 144); c.restore();
  }
  function icon(c, name, x, y, size, turn) { var p = K.pic(name, 70, 90, function (d) { d.translate(35, 47); (name === 'bag' ? bag : key)(d); }, size / 60 * 2.1), k = size / 60; c.save(); c.translate(x, y); if (turn) c.rotate(turn); c.drawImage(p, -35 * k, -47 * k, 70 * k, 90 * k); c.restore(); }

  // ---------- the lobby, drawn once. P: where everything goes (see place() in game.js) ----------
  function lobby(c, w, h, P) {
    var i, g = c.createLinearGradient(0, 0, 0, h), m = P.mid; g.addColorStop(0, '#0f3436'); g.addColorStop(0.6, '#1c5452'); g.addColorStop(1, '#123c3c'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(233,185,60,.17)'; c.lineWidth = 2;      // art deco fans
    var s = 74; for (var y = 0; y * s * 0.5 < h; y++) for (var x = -1; x * s < w + s; x++) { var fx = x * s + (y & 1) * s / 2, fy = y * s * 0.5; c.fillStyle = y & 1 ? '#184a49' : '#154344'; c.globalAlpha = 0.55; c.beginPath(); c.arc(fx, fy, s / 2, 3.1416, 6.2832); c.fill(); c.globalAlpha = 1; for (i = 1; i < 4; i++) { c.beginPath(); c.arc(fx, fy, s / 2 * i / 3 - 1, 3.1416, 6.2832); c.stroke(); } }
    g = c.createRadialGradient(m, P.top + 120, 30, m, P.top + 120, Math.max(300, h * 0.55)); g.addColorStop(0, 'rgba(255,225,150,.33)'); g.addColorStop(1, 'rgba(255,225,150,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    // marble floor
    var fy0 = P.ly + P.lh * 0.5 - 8; c.fillStyle = '#0c2c2e'; c.fillRect(0, fy0 - 8, w, h); c.fillStyle = '#e9b93c'; c.fillRect(0, fy0 - 8, w, 4);
    for (i = -14; i < 15; i++) for (var r = 0; r < 4; r++) { var a = fy0 + (h - fy0) * r * r / 14, b = fy0 + (h - fy0) * (r + 1) * (r + 1) / 14, ka = 40 + r * r * 9, kb = 40 + (r + 1) * (r + 1) * 9; c.fillStyle = (i + r) & 1 ? '#f1e6d0' : '#2c6664'; c.beginPath(); c.moveTo(m + i * ka, a); c.lineTo(m + (i + 1) * ka, a); c.lineTo(m + (i + 1) * kb, b); c.lineTo(m + i * kb, b); c.fill(); }
    if (P.x0 > 190) [P.x0 / 2 - 10, w - P.x0 / 2 + 10].forEach(function (px) {      // palms on a wide screen
      var by = fy0 + 46; for (i = 0; i < 9; i++) { var an = -2.75 + i * 0.31; c.strokeStyle = i & 1 ? '#3f8f5a' : '#57ab6c'; c.lineWidth = 15; c.lineCap = 'round'; c.beginPath(); c.moveTo(px, by - 60); c.quadraticCurveTo(px + Math.cos(an) * 70, by - 90 + Math.sin(an) * 170, px + Math.cos(an) * 128, by - 70 + Math.sin(an) * 150 + Math.abs(i - 4) * 14); c.stroke(); }
      K.oval(c, px, by + 6, 62, 12, 'rgba(8,24,26,.35)'); c.fillStyle = '#e9b93c'; c.beginPath(); c.moveTo(px - 48, by - 68); c.lineTo(px + 48, by - 68); c.lineTo(px + 34, by + 6); c.lineTo(px - 34, by + 6); c.fill(); c.fillStyle = '#b0791f'; c.fillRect(px - 50, by - 74, 100, 13);
    });
    if (P.title) return;
    // the shaft with its thirteen floors
    K.box(c, P.sx - 5, P.sy - 14, P.sw + 10, P.fh * 13 + 24, 14); c.fillStyle = '#e9b93c'; c.fill(); K.box(c, P.sx - 1, P.sy - 10, P.sw + 2, P.fh * 13 + 16, 11); c.fillStyle = '#0a2527'; c.fill();
    for (i = 0; i < 13; i++) { K.box(c, P.sx + 3, P.sy + i * P.fh + 1.5, P.sw - 6, P.fh - 3, 5); c.fillStyle = '#1d4a4b'; c.fill(); c.fillStyle = 'rgba(255,240,205,.75)'; c.font = '900 ' + Math.min(19, P.fh * 0.62) + 'px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(NAMES[12 - i], P.sx + P.sw / 2, P.sy + (i + 0.5) * P.fh + 1); }
    // the lift doors: a brass arch round the current card
    var lx = P.lx, ly = P.ly, W = P.lw, H = P.lh; K.box(c, lx - W / 2 - 13, ly - H / 2 - 30, W + 26, H + 42, [26, 26, 6, 6]); c.fillStyle = '#b0791f'; c.fill(); K.box(c, lx - W / 2 - 10, ly - H / 2 - 27, W + 20, H + 39, [23, 23, 4, 4]); c.fillStyle = '#e9b93c'; c.fill(); K.box(c, lx - W / 2 - 3, ly - H / 2 - 4, W + 6, H + 16, 5); c.fillStyle = '#071c1e'; c.fill();
    c.fillStyle = 'rgba(255,220,130,.22)'; c.fillRect(lx - W / 2 - 3, ly - H / 2 - 4, W + 6, H + 16); c.fillStyle = '#7d8f93'; c.fillRect(lx - W / 2 - 3, ly - H / 2 - 4, 6, H + 16); c.fillRect(lx + W / 2 - 3, ly - H / 2 - 4, 6, H + 16);
  }
  root.Draw = { NAMES: NAMES, FONT: FONT, CW: CW, CH: CH, put: put, icon: icon, sprite: sprite, lobby: lobby };
})(window);
