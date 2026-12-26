/* Two Scoops, Please!: the beach behind the stand, and the pictures of scoops, cones and guests. */
(function () {
  'use strict';
  var S = Scenery, P = S.path, O = S.oval, D = S.disc, Q = S.box, INK = '#3b2430';

  // ---------- one scoop, radius 1 drawn at 60, without face ----------
  var FLECK = { vanilla: ['#c9a02e', 1.6, 14], strawberry: ['#c4245f', 3, 10], chocolate: ['#4d210c', 4.4, 11], mint: ['#5b3a2a', 5, 10], blueberry: ['#3346b8', 5, 9], mango: ['#ffe08a', 4, 9] };
  function ball(f) {
    return S.pic('scoop' + f.id, 150, 150, function (c) {
      var r = 60, i, a, rd = S.rand(f.name.length * 13 + 5), k = FLECK[f.id] || FLECK.vanilla;
      function edge() { c.beginPath(); c.moveTo(-r, 0); c.bezierCurveTo(-r, -r * 1.25, r, -r * 1.25, r, 0); c.quadraticCurveTo(r * 1.13, r * 0.24, r * 0.78, r * 0.2); c.quadraticCurveTo(r * 0.62, r * 0.46, r * 0.36, r * 0.24); c.quadraticCurveTo(r * 0.12, r * 0.5, -r * 0.14, r * 0.26); c.quadraticCurveTo(-r * 0.4, r * 0.5, -r * 0.6, r * 0.22); c.quadraticCurveTo(-r * 1.16, r * 0.3, -r, 0); c.closePath(); }
      edge(); c.lineWidth = 5; c.strokeStyle = f.dark; c.lineJoin = 'round'; c.stroke();
      var g = c.createRadialGradient(-r * 0.35, -r * 0.65, r * 0.1, 0, -r * 0.2, r * 1.25); g.addColorStop(0, '#fff'); g.addColorStop(0.22, f.color); g.addColorStop(0.68, f.color); g.addColorStop(1, f.dark);
      c.fillStyle = g; c.fill(); c.save(); c.clip();
      for (i = 0; i < 5; i++) P(c, 'M' + -r * 1.1 + ' ' + (-r * 0.62 + i * 20) + 'Q0 ' + (-r * 0.9 + i * 22) + ' ' + r * 1.1 + ' ' + (-r * 0.6 + i * 20), null, 'rgba(255,255,255,.13)', 4);
      for (i = 0; i < k[2] * 2; i++) { a = rd(0, 6.28); var d = Math.sqrt(rd()) * r; O(c, Math.cos(a) * d, -r * 0.35 + Math.sin(a) * d * 0.75, k[1], k[1] * 0.62, k[0], a); }
      c.restore(); O(c, -r * 0.42, -r * 0.62, r * 0.22, r * 0.11, 'rgba(255,255,255,.75)', -0.6); D(c, -r * 0.7, -r * 0.38, r * 0.05, 'rgba(255,255,255,.75)');
    });
  }
  function cone() {   // 120 wide at the rim, 144 high, rim at y = -72
    return S.pic('cone', 150, 170, function (c) {
      c.translate(0, -72); var i;
      c.beginPath(); c.moveTo(-60, 0); c.lineTo(60, 0); c.quadraticCurveTo(30, 90, 5, 141); c.quadraticCurveTo(0, 147, -5, 141); c.quadraticCurveTo(-30, 90, -60, 0); c.closePath();
      var g = c.createLinearGradient(-60, 0, 60, 0); g.addColorStop(0, '#d98f3c'); g.addColorStop(0.35, '#ffcf86'); g.addColorStop(1, '#c97a2a'); c.fillStyle = g; c.fill();
      c.save(); c.clip(); for (i = -8; i <= 8; i++) { P(c, 'M' + i * 19 + ' 0L' + (i * 19 + 84) + ' 144M' + i * 19 + ' 0L' + (i * 19 - 84) + ' 144', null, 'rgba(150,80,20,.5)', 3); P(c, 'M' + (i * 19 + 2.5) + ' 0L' + (i * 19 + 86.5) + ' 144', null, 'rgba(255,240,200,.35)', 1.6); } c.restore();
      Q(c, -65, -8, 130, 15, 7, '#b86f28'); Q(c, -65, -9, 130, 12, 6, '#f0b25e'); for (i = -5; i <= 5; i++) Q(c, i * 11.5 - 3, -7, 5, 8, 2, '#d9933f');
    });
  }

  var LOOKS = [
    { skin: '#ffd9b8', hair: '#5a3524', hat: 'cap', hatC: '#3fa0e8', shirt: '#ff6f91' },
    { skin: '#9a6240', hair: '#2a1a18', hat: 'bun', hatC: '#ff5c93', shirt: '#4fb8f0' },
    { skin: '#f6c7a0', hair: '#eba63f', hat: 'sun', hatC: '#fff0a0', shirt: '#ff9a3f' },
    { skin: '#c68b5e', hair: '#33201a', hat: 'none', hatC: '', shirt: '#3fc48a' },
    { skin: '#ffe2c9', hair: '#d0602f', hat: 'bow', hatC: '#35c9a5', shirt: '#a67cf0' },
    { skin: '#b0764f', hair: '#8a8794', hat: 'cap', hatC: '#ffa62e', shirt: '#f0584f' }
  ];
  function guest(c, i, mood) {
    var L = LOOKS[i], girl = L.hat === 'bow' || L.hat === 'sun' || L.hat === 'bun', s;
    if (girl) { P(c, 'M-50 0Q-62 60 -46 76H46Q62 60 50 0Z', L.hair); }
    P(c, 'M-66 128Q-68 66 -30 58H30Q68 66 66 128Z', L.shirt); c.save(); c.beginPath(); c.rect(-70, 50, 140, 78); c.clip();
    if (i % 3 === 0) for (s = 0; s < 4; s++) P(c, 'M-70 ' + (76 + s * 17) + 'Q0 ' + (88 + s * 17) + ' 70 ' + (76 + s * 17), null, 'rgba(255,255,255,.75)', 6);
    else if (i % 3 === 1) [[-36, 84], [-10, 98], [18, 84], [42, 100], [-46, 112], [10, 118]].forEach(function (q) { D(c, q[0], q[1], 5, 'rgba(255,255,255,.75)'); });
    else [[-34, 96], [30, 100], [0, 112]].forEach(function (q) { S.flower(c, q[0], q[1] + 20, 1.2, '#fff', '#ffd23f', false); });
    c.restore();
    Q(c, -13, 40, 26, 26, 11, L.skin); P(c, 'M-20 58Q0 78 20 58', null, 'rgba(120,50,30,.18)', 5);
    [-1, 1].forEach(function (k) { D(c, k * 43, 12, 9, L.skin); D(c, k * 43, 12, 4.5, 'rgba(200,90,70,.35)'); });
    if (!girl || L.hat === 'bun') D(c, 0, -6, 46, L.hair); else D(c, 0, -5, 49, L.hair);
    O(c, 0, 10, 42, 42, L.skin); O(c, 0, 32, 30, 16, 'rgba(255,255,255,.12)');
    P(c, 'M-44 2Q-46 -44 0 -44Q46 -44 44 2Q34 -22 12 -24Q-6 -12 -26 -20Q-38 -14 -44 2Z', L.hair); P(c, 'M-22 -36Q0 -42 18 -36', null, 'rgba(255,255,255,.28)', 4);
    [-1, 1].forEach(function (k) {
      if (mood === 'delighted') P(c, 'M' + (k * 16 - 7) + ' 9q7 -11 14 0', null, INK, 4);
      else { O(c, k * 16, 6, 6, 8, INK); D(c, k * 16 - 2, 3, 2.5, '#fff'); D(c, k * 16 + 2, 9, 1.3, '#fff'); }
      if (mood === 'grumpy') P(c, 'M' + k * 26 + ' -9L' + k * 9 + ' -4', null, L.hair, 4.5); else P(c, 'M' + k * 25 + ' -8Q' + k * 17 + ' ' + (mood === 'waiting' || mood === 'meh' ? -9 : -14) + ' ' + k * 9 + ' -9', null, L.hair, 3.6);
      O(c, k * 27, 21, 8, 5.5, 'rgba(255,90,120,.38)');
    });
    O(c, 0, 17, 4, 3, 'rgba(180,80,50,.35)');
    if (mood === 'delighted') { P(c, 'M-15 25Q0 29 15 25Q14 44 0 44Q-14 44 -15 25Z', '#8a2438'); O(c, 0, 40, 8, 4, '#ff8a9a'); }
    else P(c, mood === 'happy' ? 'M-12 27Q0 39 12 27' : mood === 'grumpy' ? 'M-11 35Q0 25 11 35' : 'M-8 31H9', null, INK, 4);
    if (L.hat === 'cap') { P(c, 'M-47 -12Q-46 -58 0 -58Q46 -58 47 -12Q0 -28 -47 -12Z', L.hatC); P(c, 'M-10 -22Q40 -36 70 -14Q52 -10 -8 -14Z', 'rgba(30,20,80,.28)'); P(c, 'M-10 -24Q42 -40 72 -18Q50 -14 -8 -17Z', L.hatC); D(c, 0, -58, 5, L.hatC); D(c, -12, -39, 9, '#fff'); S.at(c, -12, -39, 0.12, function () { Toons.star(c, 0, 0, 55, '#ffb52e'); }); }
    else if (L.hat === 'bun') { D(c, 0, -60, 19, L.hair); O(c, -6, -67, 6, 3, 'rgba(255,255,255,.25)', -0.5); Q(c, -15, -49, 30, 8, 4, L.hatC); P(c, 'M34 -30l14 -6M34 -30l4 -14', null, L.hatC, 5); D(c, 34, -30, 5, L.hatC); [-1, 1].forEach(function (k) { D(c, k * 43, 26, 4, '#ffd23f'); }); }
    else if (L.hat === 'sun') { O(c, 0, -22, 80, 17, '#d9b04a'); O(c, 0, -25, 80, 16, L.hatC); P(c, 'M-40 -27Q-38 -66 0 -66Q38 -66 40 -27Q0 -16 -40 -27Z', '#ffe27a'); P(c, 'M-40 -31Q0 -20 40 -31L39 -41Q0 -30 -39 -41Z', '#ff5c93'); S.flower(c, 30, -8, 1.1, '#fff', '#ffb52e', false); }
    else if (L.hat === 'bow') { P(c, 'M22 -42Q46 -66 54 -52Q56 -38 24 -38ZM22 -42Q-2 -66 -8 -52Q-10 -38 20 -38Z', L.hatC, '#1f9a7c', 3); D(c, 22, -42, 7, '#1f9a7c'); [[-24, 16], [-18, 20], [-28, 20], [20, 17], [27, 19]].forEach(function (q) { D(c, q[0], q[1] - 2, 1.4, 'rgba(190,90,40,.6)'); }); }
    else { [-26, -12, 2, 16, 29].forEach(function (x, n) { D(c, x, -40 + Math.abs(n - 2) * 5, 13, L.hair); }); c.lineWidth = 3; c.strokeStyle = '#2f4a8a'; [-16, 16].forEach(function (x) { c.beginPath(); c.arc(x, 6, 13, 0, 7); c.stroke(); }); P(c, 'M-3 5h6', null, '#2f4a8a', 3); }
  }

  window.Art = {
    scoop: function (c, f, x, y, r, rot, melt) { c.save(); c.translate(x, y); if (rot) c.rotate(rot); var k = r / 60 / 2; c.scale(k * (1 + 0.05 * melt), k * (1 - 0.13 * melt)); c.drawImage(ball(f), -150, -150); c.restore(); },
    cone: function (c, x, y, w, h) { c.drawImage(cone(), x - w * 1.25, y - h * 13 / 144, w * 2.5, h * 170 / 144); },
    guest: function (c, x, y, look, mood, s) { var i = look % 6; S.put(c, S.pic('guest' + i + mood, 170, 210, function (d) { d.translate(0, -28); guest(d, i, mood); }), x, y + 28 * s, s); },
    // Awning, posts and counter: the stand, as wide as the canvas.
    stand: function (c, W, H) {
      if (this.w !== W + 'x' + H) {
        this.w = W + 'x' + H; var cv = this.cv = document.createElement('canvas'), d, x, i = 0, COL = ['#ff5c93', '#fff']; cv.width = W * 2; cv.height = H * 2; d = cv.getContext('2d'); d.scale(2, 2);
        [0, W - 15].forEach(function (px) { Q(d, px, 0, 15, H, 0, '#d98a56'); Q(d, px + 2, 0, 5, H, 0, '#ffcf9a'); });
        d.fillStyle = 'rgba(60,40,90,.16)'; d.fillRect(0, 26, W, 26);
        for (x = 0; x < W; x += 54, i++) { d.fillStyle = i % 2 ? '#e3dcea' : '#d63c74'; d.beginPath(); d.rect(x, 0, 54, 25); d.arc(x + 27, 25, 27, 0, Math.PI); d.fill(); d.fillStyle = COL[i % 2]; d.beginPath(); d.rect(x, 0, 54, 20); d.arc(x + 27, 20, 27, 0, Math.PI); d.fill(); }
        d.fillStyle = 'rgba(255,255,255,.28)'; d.fillRect(0, 0, W, 7);
        Q(d, 0, H - 46, W, 60, 0, '#c9763f'); for (x = 0; x < W; x += 60) { Q(d, x + 2, H - 30, 56, 40, 4, '#e59a5e'); Q(d, x + 6, H - 27, 48, 4, 2, '#f7bf8a'); }
        Q(d, 0, H - 48, W, 16, 0, '#ffd9ae'); Q(d, 0, H - 48, W, 5, 0, '#fff3df'); d.fillStyle = 'rgba(80,30,20,.2)'; d.fillRect(0, H - 32, W, 5);
      }
      c.drawImage(this.cv, 0, 0, W, H);
    },
    // Only the counter, in front of a cone that is held low.
    counter: function (c, W, H, alpha) { c.globalAlpha = alpha; c.drawImage(this.cv, 0, (H - 48) * 2, W * 2, 96, 0, H - 48, W, 48); c.globalAlpha = 1;
    }
  };

  // ---------- the beach ----------
  function boat(c, x, y, k, sail) { S.at(c, x, y, k, function () { P(c, 'M0 -4V-52', null, '#8a5a34', 3); P(c, 'M3 -50Q34 -30 32 -9H3Z', sail); P(c, 'M-3 -44Q-22 -26 -21 -9H-3Z', '#fff'); P(c, 'M-30 -5H36Q30 10 18 10H-16Q-26 8 -30 -5Z', '#d9503f'); P(c, 'M-28 0H34', null, '#fff', 3); }); }
  function parasol(c, x, y, k, a, b) { S.at(c, x, y, k, function () { O(c, 14, 4, 60, 9, 'rgba(140,80,20,.22)'); c.rotate(0.12); P(c, 'M0 4V-118', null, '#fff', 6); for (var i = -3; i < 3; i++) P(c, 'M0 -134Q' + i * 27 + ' -128 ' + i * 25 + ' -76Q' + (i + 0.5) * 25 + ' -86 ' + (i + 1) * 25 + ' -76Q' + (i + 1) * 27 + ' -128 0 -134Z', i % 2 ? a : b); D(c, 0, -136, 5, '#ffd23f'); }); }
  function beach(c, w, h, s) {
    var hz = h * (s === 'title' ? 0.4 : 0.36), sand = hz + h * 0.13, r = S.rand(6), i, u = Math.min(1.5, Math.max(0.9, w / 700));
    c.fillStyle = S.lin(c, 0, hz, ['#34a8f0', '#8fdcfa', '#fff0cf']); c.fillRect(0, 0, w, hz + 2);
    S.glow(c, w * 0.8, h * 0.17, h * 0.3, '255,240,160', 0.9); D(c, w * 0.8, h * 0.17, 40 * u, '#ffe27a'); D(c, w * 0.8, h * 0.17, 33 * u, '#fff0a8');
    S.hills(c, w * 0.42, hz + 1, hz - 4, 34, 120, '#6fc7a8', 2);
    c.fillStyle = S.lin(c, hz, sand, ['#1f8fd0', '#38b8e0', '#8fe6e4']); c.fillRect(0, hz, w, sand - hz + 30);
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, sand - 5); for (i = 0; i <= w + 60; i += 60) c.quadraticCurveTo(i - 30, sand + (i / 60 % 2 ? 11 : -7), i, sand); c.lineTo(w, h); c.lineTo(0, h); c.fill();
    c.fillStyle = S.lin(c, sand, h, ['#f0cf90', '#ffe3a8', '#fbd58c']); c.beginPath(); c.moveTo(0, sand + 5); for (i = 0; i <= w + 60; i += 60) c.quadraticCurveTo(i - 30, sand + (i / 60 % 2 ? 20 : 3), i, sand + 10); c.lineTo(w, h); c.lineTo(0, h); c.fill();
    for (i = 0; i < w * h / 2600; i++) O(c, r(0, w), r(sand + 24, h), r(1, 3), r(0.7, 1.6), i % 3 ? 'rgba(190,120,50,.3)' : 'rgba(255,255,255,.7)');
    for (i = 0; i < 6; i++) P(c, 'M' + r(0, w) + ' ' + r(sand + 40, h) + 'q40 -10 90 0', null, 'rgba(200,140,60,.28)', 4);
    function star(x, y, k, col) { S.at(c, x, y, k, function () { Toons.star(c, 1, 3, 17, 'rgba(150,80,20,.25)'); Toons.star(c, 0, 0, 16, col); D(c, -4, -2, 1.6, INK); D(c, 4, -2, 1.6, INK); }); }
    if (w > 760) {
      Toons.draw(c, '🌴', w * 0.07, sand - 20, h * 0.5); Toons.draw(c, '🌴', w * 0.95, sand + 20, h * 0.42);
      parasol(c, w * 0.17, h * 0.8, 1.5, '#ff5c93', '#fff'); parasol(c, w * 0.84, h * 0.86, 1.8, '#ffb52e', '#fff'); Toons.draw(c, '🦆', w * 0.25, h * 0.86, 60); star(w * 0.77, h * 0.92, 1.3, '#ff8a5a'); star(w * 0.1, h * 0.93, 1, '#ff7aa8');
    } else if (s === 'title') { Toons.draw(c, '🌴', w * 0.03, sand - 4, h * 0.27); parasol(c, w * 0.86, h * 0.76, 0.95, '#ff5c93', '#fff'); star(w * 0.14, h * 0.8, 1.1, '#ff8a5a'); }
    else { parasol(c, w * 0.85, sand + 90, 0.85, '#ff5c93', '#fff'); Toons.draw(c, '🦆', w * 0.13, sand + 74, 44); star(w * 0.17, h * 0.72, 1, '#ff8a5a'); }
  }
  function byId(k) { return SC.FLAVOR[k]; }
  function face(c, r, blink, happy) {
    [-1, 1].forEach(function (s) { if (blink) P(c, 'M' + (s * r * 0.3 - 5) + ' ' + -r * 0.16 + 'h10', null, INK, 3); else { O(c, s * r * 0.3, -r * 0.18, r * 0.1, r * 0.13, INK); D(c, s * r * 0.3 - r * 0.03, -r * 0.23, r * 0.04, '#fff'); } O(c, s * r * 0.54, r * 0.02, r * 0.13, r * 0.08, 'rgba(255,60,110,.4)'); });
    if (happy) P(c, 'M' + -r * 0.17 + ' ' + -r * 0.02 + 'Q0 ' + r * 0.04 + ' ' + r * 0.17 + ' ' + -r * 0.02 + 'Q' + r * 0.14 + ' ' + r * 0.2 + ' 0 ' + r * 0.2 + 'Q' + -r * 0.14 + ' ' + r * 0.2 + ' ' + -r * 0.17 + ' ' + -r * 0.02, '#8a2438'); else P(c, 'M' + -r * 0.13 + ' 0Q0 ' + r * 0.15 + ' ' + r * 0.13 + ' 0', null, INK, r * 0.06);
  }
  S.mount({
    scene: function () { return document.getElementById('title').classList.contains('hidden') ? 'play' : 'title'; },
    follow: true, still: beach,
    live: function (c, w, h, t, s) {
      var hz = h * (s === 'title' ? 0.4 : 0.36), i, cl = S.pic('cloud', 130, 70, function (d) { S.cloud(d, 0, 6, 1); });
      [[0.1, 0.1, 0.9, 5], [0.6, 0.27, 0.6, 3], [0.85, 0.06, 0.7, 4]].forEach(function (q) { S.put(c, cl, (w * q[0] + t * q[3]) % (w + 160) - 80, h * q[1], q[2]); });
      for (i = 0; i < w / 46; i++) { var a = 0.4 + 0.35 * Math.sin(t * 1.4 + i * 1.9); P(c, 'M' + ((i * 83 + Math.sin(t * 0.5 + i) * 10) % w) + ' ' + (hz + 12 + (i * 37) % (h * 0.1)) + 'q9 -5 18 0q9 5 18 0', null, 'rgba(255,255,255,' + a.toFixed(2) + ')', 2); }
      boat(c, (w * 0.3 + t * 7) % (w + 120) - 60, hz + 14 + Math.sin(t * 1.5) * 2, 0.8, '#ffd23f');
      [0, 1].forEach(function (g) { var x = (t * (24 + g * 9) + g * w * 0.5) % (w + 80) - 40, y = h * (0.23 + g * 0.06) + Math.sin(t + g) * 10, f = Math.sin(t * 6 + g) * 6; P(c, 'M' + (x - 15) + ' ' + (y - f) + 'Q' + (x - 6) + ' ' + (y - 7) + ' ' + x + ' ' + y + 'Q' + (x + 6) + ' ' + (y - 7) + ' ' + (x + 15) + ' ' + (y - f), null, '#fff', 3.4); });
      if (s !== 'title') return;
      // the big cone between the name and the buttons
      var b = document.querySelector('.track').getBoundingClientRect(), all = ['strawberry', 'mint', 'vanilla'], r = Math.min(b.height / 6.2, 58), y0 = b.bottom - r * 1.95, x0 = w / 2;
      O(c, x0 + 8, b.bottom + r * 0.1, r * 0.95, r * 0.16, 'rgba(150,80,20,.25)');
      Art.cone(c, x0, y0, r, r * 2.1);
      all.forEach(function (f, n) { var lean = Math.sin(t * 1.3) * n * n * 0.022, x = x0 + lean * r * 2, y = y0 - r * 0.45 - n * r * 1.3 - Math.abs(Math.sin(t * 2.6 + n * 0.5)) * n * 2; Art.scoop(c, byId(f), x, y, r, lean, 0); c.save(); c.translate(x, y); c.rotate(lean); face(c, r, (t + n * 1.3) % 3.4 < 0.13, n === 2); c.restore(); if (n === 2) { D(c, x + r * 0.05, y - r * 0.98, r * 0.24, '#b8132f'); D(c, x + r * 0.03, y - r, r * 0.21, '#f0304a'); D(c, x - r * 0.04, y - r * 1.07, r * 0.06, '#fff'); P(c, 'M' + x + ' ' + (y - r * 1.18) + 'q4 -14 14 -18', null, '#5a8a34', 3); } });
    }
  });
})();
