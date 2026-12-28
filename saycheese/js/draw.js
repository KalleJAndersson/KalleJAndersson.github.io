/* Say Cheese, Eric!: every picture. Eric, his hats, the countries, the cheeses. Drawn in code with shared/artkit.js. */
(function (root) {
  'use strict';
  var A = root.Art, K = root.PlayKit, R = root.Rules, P = A.P, O = A.O, D = A.D, INK = '#33224a';
  var SKIN = '#ffd8b4', HAIR = '#ffd75e', HAIR2 = '#eeb02e';

  // ---------- Eric ----------
  var HATS = {
    se: function (c) { P(c, 'M-45 -52 Q-44 -104 0 -106 Q44 -104 45 -52Z', '#2f78c4', INK, 5); P(c, 'M-30 -84 L-20 -74 L-10 -84 L0 -74 L10 -84 L20 -74 L30 -84', null, '#ffd23f', 5); A.R(c, -50, -64, 100, 18, 9, '#ffd23f'); A.ring(c, 0, -110, 11, INK, 5); D(c, 0, -110, 11, '#ffd23f'); },
    uk: function (c) { P(c, 'M-34 -58 Q-38 -106 0 -106 Q38 -106 34 -58Z', '#3b3a4a', INK, 5); P(c, 'M-35 -66 H35', null, '#7d2f3c', 9); P(c, 'M-60 -60 Q0 -44 60 -60 Q56 -48 0 -46 Q-56 -48 -60 -60Z', '#3b3a4a', INK, 5); },
    fr: function (c) { P(c, 'M-52 -62 Q-62 -92 -8 -98 Q56 -98 50 -66 Q40 -54 0 -56 Q-40 -54 -52 -62Z', '#d8413c', INK, 5); P(c, 'M-4 -98 q0 -9 7 -11', null, INK, 6); P(c, 'M-36 -80 Q-20 -90 2 -90', null, '#f58a78', 5); },
    ch: function (c) { P(c, 'M-32 -60 Q-30 -104 -6 -100 Q0 -92 8 -101 Q32 -102 32 -60Z', '#3f8a52', INK, 5); P(c, 'M-33 -66 H33', null, '#e8453c', 9); P(c, 'M-58 -60 Q0 -46 58 -60 Q46 -46 0 -46 Q-46 -46 -58 -60Z', '#3f8a52', INK, 5); P(c, 'M26 -68 Q34 -104 54 -112 Q52 -86 30 -66Z', '#fff', INK, 4); },
    it: function (c) { P(c, 'M-36 -58 L-40 -80 Q-62 -92 -48 -108 Q-34 -122 -18 -110 Q0 -128 18 -110 Q34 -122 48 -108 Q62 -92 40 -80 L36 -58Z', '#fff', INK, 5); P(c, 'M-37 -68 H37', null, '#dfe3ee', 6); },
    nl: function (c) { P(c, 'M-52 -60 Q0 -48 52 -60 Q46 -50 0 -48 Q-46 -50 -52 -60Z', '#f0c869', INK, 4); P(c, 'M-34 -58 Q-34 -88 0 -88 Q34 -88 34 -58 Q0 -50 -34 -58Z', '#ffe08a', INK, 5); P(c, 'M-34 -64 Q0 -56 34 -64', null, '#e8453c', 8); P(c, 'M34 -62 L46 -84', null, '#3f9a4e', 5); P(c, 'M36 -84 L34 -108 L43 -99 L49 -111 L55 -98 L63 -105 L58 -83 Q46 -76 36 -84Z', '#ff6a3d', INK, 4); },
    es: function (c) { P(c, 'M-44 -52 Q-46 -102 0 -104 Q46 -102 44 -52Z', '#ffc42e', INK, 5); P(c, 'M-50 -54 Q0 -42 50 -54', null, INK, 12); P(c, 'M-50 -54 Q0 -42 50 -54', null, '#f0981a', 6); D(c, 0, -78, 14, INK); D(c, 0, -78, 10, '#fffbd0'); },
    gr: function (c) { P(c, 'M-44 -46 Q-44 -78 0 -82 Q44 -78 44 -46', null, '#4d9a3f', 6); for (var i = 0; i < 9; i++) { var a = -2.95 + i * 0.35; O(c, Math.cos(a) * 45, -44 + Math.sin(a) * 42, 13, 6.5, INK, a + 1.1); O(c, Math.cos(a) * 45, -44 + Math.sin(a) * 42, 10.5, 4.6, i % 2 ? '#7cc45c' : '#5aa846', a + 1.1); } },
    us: function (c) { P(c, 'M-30 -60 Q-34 -108 -14 -108 Q0 -98 14 -108 Q34 -108 30 -60Z', '#b9793f', INK, 5); P(c, 'M-31 -68 H31', null, '#6b3f1e', 9); P(c, 'M-74 -72 Q-52 -52 0 -58 Q52 -52 74 -72 Q62 -42 0 -44 Q-62 -42 -74 -72Z', '#cf8e50', INK, 5); },
    mx: function (c) { P(c, 'M-24 -62 Q-18 -118 0 -118 Q18 -118 24 -62Z', '#ffcf5a', INK, 5); P(c, 'M-22 -76 L-11 -68 L0 -76 L11 -68 L22 -76', null, '#e8453c', 6); P(c, 'M-86 -74 Q-60 -52 0 -56 Q60 -52 86 -74 Q82 -38 0 -40 Q-82 -38 -86 -74Z', '#ffcf5a', INK, 5); P(c, 'M-76 -60 Q-40 -47 0 -48 Q40 -47 76 -60', null, '#2fa87a', 5); },
    in: function (c) { P(c, 'M-46 -50 Q-52 -98 0 -102 Q52 -98 46 -50 Q0 -70 -46 -50Z', '#ff8a2e', INK, 5); P(c, 'M-44 -62 Q-6 -100 40 -84M-34 -84 Q4 -82 45 -60M-10 -101 Q20 -84 44 -72', null, '#ffb45e', 5); D(c, 0, -74, 9, INK); D(c, 0, -74, 6, '#4fd0b4'); },
    ge: function (c) { P(c, 'M-46 -48 Q-54 -100 0 -106 Q54 -100 46 -48Z', '#efe6d6', INK, 5); for (var i = 0; i < 16; i++) A.ring(c, -36 + A.rnd(i) * 72, -92 + A.rnd(i + 30) * 38, 5, '#d3c3a6', 3); },
    no: function (c) { P(c, 'M-46 -50 Q-46 -96 0 -100 Q46 -96 46 -50Z', '#d8413c', INK, 5); for (var i = -2; i < 3; i++) P(c, 'M' + (i * 17 - 5) + ' -76 l5 -6 l5 6 l-5 6Z', '#fff'); A.R(c, -50, -64, 100, 18, 9, '#fff'); P(c, 'M0 -100 Q22 -118 34 -100', null, INK, 11); P(c, 'M0 -100 Q22 -118 34 -100', null, '#d8413c', 6); D(c, 37, -95, 9, INK); D(c, 37, -95, 6.5, '#fff'); },
    dk: function (c) { P(c, 'M-40 -56 Q-50 -92 -14 -100 Q44 -104 42 -58Z', '#2f3f63', INK, 5); P(c, 'M-42 -62 Q0 -72 43 -62', null, '#1f2b48', 11); P(c, 'M-44 -58 Q-4 -72 40 -58 Q30 -44 -2 -46 Q-34 -44 -44 -58Z', '#1f2b48', INK, 4); D(c, 0, -70, 6, '#ffcf4a'); },
    de: function (c) { P(c, 'M-38 -58 Q-42 -110 -16 -106 Q-2 -96 12 -107 Q40 -108 38 -58Z', '#8a9a5b', INK, 5); P(c, 'M-39 -68 H39', null, '#5a4030', 10); P(c, 'M-62 -62 Q0 -46 62 -62 Q50 -46 0 -46 Q-50 -46 -62 -62Z', '#8a9a5b', INK, 5); for (var i = 0; i < 6; i++) P(c, 'M-30 -72 Q' + (-52 + i * 7) + ' -96 ' + (-58 + i * 9) + ' -114', null, i % 2 ? '#fff' : '#d9c3a0', 4.5); },
    pt: function (c) { P(c, 'M-44 -52 Q-46 -92 -10 -98 Q40 -104 56 -74 Q60 -62 48 -60 Q44 -66 44 -52Z', '#2e2b38', INK, 5); P(c, 'M-46 -58 Q0 -70 45 -56', null, '#3f9a5a', 10); D(c, 55, -64, 9, INK); D(c, 55, -64, 6.5, '#d8413c'); },
    tr: function (c) { P(c, 'M-34 -56 L-27 -106 Q0 -114 27 -106 L34 -56 Q0 -46 -34 -56Z', '#c8323c', INK, 5); P(c, 'M0 -108 Q34 -112 42 -84', null, INK, 4); P(c, 'M38 -86 h8 l3 22 h-14Z', '#ffcf4a', INK, 3); P(c, 'M-24 -96 L-28 -66', null, '#ef7d80', 5); },
    pl: function (c) { P(c, 'M-34 -58 Q-34 -98 0 -100 Q34 -98 34 -58Z', '#3a3340', INK, 5); P(c, 'M-34 -66 H34', null, '#fff', 9); for (var i = -2; i < 3; i++) D(c, i * 14, -66, 3.4, '#d8413c'); P(c, 'M-60 -60 Q0 -46 60 -60 Q48 -46 0 -46 Q-48 -46 -60 -60Z', '#3a3340', INK, 5); P(c, 'M28 -68 Q56 -84 58 -112 Q36 -100 28 -68Z', '#fff', INK, 4); },
    br: function (c) { P(c, 'M-46 -54 Q-48 -102 0 -104 Q48 -102 46 -54Z', '#ffcf3a', INK, 5); P(c, 'M-17 -57 Q-19 -96 0 -104 Q19 -96 17 -57Z', '#3f9a5a', INK, 3); D(c, 0, -80, 9, '#fff'); D(c, 0, -104, 6, INK); P(c, 'M-50 -56 Q0 -76 50 -56 Q62 -42 40 -44 Q0 -56 -40 -44 Q-62 -42 -50 -56Z', '#3f9a5a', INK, 5); },
    eg: function (c) { P(c, 'M-46 -50 Q-50 -98 0 -102 Q50 -98 46 -50 L58 0 L42 6 Q48 -44 0 -58 Q-48 -44 -42 6 L-58 0Z', '#ffcf4a', INK, 5); [[-22, -90, -32, -60], [0, -100, 0, -62], [22, -90, 32, -60]].forEach(function (q) { P(c, 'M' + q[0] + ' ' + q[1] + ' L' + q[2] + ' ' + q[3], null, '#2f78c4', 7); }); A.both(function (q) { P(c, 'M' + q * 47 + ' -30 L' + q * 52 + ' -4', null, '#2f78c4', 6); }); P(c, 'M0 -62 Q-12 -76 0 -88 Q10 -80 2 -74', null, INK, 8); P(c, 'M0 -62 Q-12 -76 0 -88 Q10 -80 2 -74', null, '#3f9a5a', 4); }
  };
  // look: { hat, smile 1..5, blink, chew, dive, love }
  function eric(size, o) {
    var s = o.smile || 1, key = 'eric' + [o.hat || '', s, o.blink ? 1 : 0, o.chew || 0, o.dive ? 1 : 0, o.love ? 1 : 0].join(',');
    return A.unit(key, 230, 260, size, function (c) {
      c.translate(0, 6);
      // body, striped shirt, apron
      P(c, 'M-88 124 Q-88 58 -34 46 H34 Q88 58 88 124Z', '#fff', INK, 6);
      c.save(); c.clip(new Path2D('M-88 124 Q-88 58 -34 46 H34 Q88 58 88 124Z')); for (var i = 0; i < 5; i++) P(c, 'M-90 ' + (62 + i * 17) + ' H90', null, '#4a9bd8', 7); c.restore();
      P(c, 'M-44 124 V78 Q0 92 44 78 V124Z', '#ffcf4a', INK, 5); P(c, 'M-42 80 L-28 48M42 80 L28 48', null, INK, 11); P(c, 'M-42 80 L-28 48M42 80 L28 48', null, '#ffcf4a', 6);
      P(c, 'M-17 118 L15 98 Q22 104 21 118Z', '#fff3c0', INK, 4); D(c, 8, 111, 3, '#e8a51a');
      A.R(c, -17, 22, 34, 34, 12, '#f2bd94');
      // head
      A.both(function (q) { O(c, q * 46, -14, 10, 13, INK); O(c, q * 46, -14, 7, 10, '#f7c39c'); });
      P(c, 'M-46 -30 Q-48 38 0 42 Q48 38 46 -30 Q44 -74 0 -74 Q-44 -74 -46 -30Z', SKIN, INK, 5);
      A.both(function (q) { O(c, q * 30, 6, 11, 7.5, 'rgba(255,110,110,.38)'); });
      if (o.chew) A.both(function (q) { O(c, q * 34, 12, 14, 12, '#ffcaa4'); O(c, q * 34, 10, 9, 6, 'rgba(255,110,110,.45)'); });
      // hair: a big blond wave
      P(c, 'M-48 -12 Q-58 -62 -30 -78 Q-14 -98 18 -90 Q56 -88 50 -12 Q44 -24 42 -42 Q20 -34 -2 -50 Q-20 -34 -40 -38 Q-44 -24 -48 -12Z', HAIR, INK, 5);
      P(c, 'M-30 -72 Q-6 -84 20 -56M-6 -86 Q26 -82 40 -52M-40 -56 Q-34 -66 -22 -68', null, HAIR2, 4.5); P(c, 'M-22 -82 Q0 -92 18 -84', null, '#fff0a8', 4);
      // eyes
      A.both(function (q) {
        P(c, 'M' + q * 27 + ' -31 Q' + q * 18 + ' -37 ' + q * 10 + ' -32', null, '#d9982a', 5);
        if (o.love) { c.save(); c.translate(q * 18, -15); P(c, 'M0 10 C-18 -2 -10 -14 0 -6 C10 -14 18 -2 0 10Z', '#f0435a', INK, 3); c.restore(); }
        else if (o.blink || o.chew) P(c, 'M' + (q * 18 - 8) + ' -14 Q' + q * 18 + ' -23 ' + (q * 18 + 8) + ' -14', null, INK, 5);
        else { O(c, q * 18, -16, 6.5, 8.5, INK); D(c, q * 18 - 2, -19, 2.8, '#fff'); D(c, q * 18 + 2, -12, 1.5, '#8fd4f7'); }
      });
      P(c, 'M-4 -3 Q0 3 5 -2', null, '#e0976b', 4);
      // the smile, wider and wider
      if (o.chew) { P(c, 'M-13 17 Q0 ' + (o.chew > 1 ? 30 : 24) + ' 13 17', null, INK, 5); D(c, 18, 24, 2.5, '#ffd75e'); D(c, -15, 27, 2, '#ffd75e'); }
      else {
        var w = 15 + s * 3.8, d = 12 + s * 4.2, y = 12 - s * 0.9, m = 'M' + -w + ' ' + y + ' Q0 ' + (y + 5) + ' ' + w + ' ' + y + ' Q' + w * 0.8 + ' ' + (y + d) + ' 0 ' + (y + d) + ' Q' + -w * 0.8 + ' ' + (y + d) + ' ' + -w + ' ' + y + 'Z';
        P(c, m, '#8c2437'); c.save(); c.clip(new Path2D(m)); O(c, 0, y + d + 1, w * 0.6, d * 0.42, '#ff7f8f'); P(c, 'M' + -w + ' ' + (y - 3) + ' Q0 ' + (y + 4) + ' ' + w + ' ' + (y - 3) + ' V' + (y + d * 0.36) + ' Q0 ' + (y + d * 0.36 + 6) + ' ' + -w + ' ' + (y + d * 0.36) + 'Z', '#fff'); c.restore();
        P(c, m, null, INK, 4.5); A.both(function (q) { P(c, 'M' + q * (w - 1) + ' ' + (y - 4) + ' q' + q * 5 + ' 3 ' + q * 3 + ' 8', null, INK, 3.5); });
      }
      if (o.dive) { A.R(c, -40, -36, 80, 40, 18, INK); A.R(c, -34, -31, 68, 30, 14, '#9fe3ff'); A.both(function (q) { O(c, q * 16, -15, 6, 8, INK); D(c, q * 16 - 2, -18, 2.6, '#fff'); }); P(c, 'M-28 -22 L-18 -30', null, '#fff', 5); P(c, 'M46 10 Q62 6 60 -30 V-92', null, INK, 15); P(c, 'M46 10 Q62 6 60 -30 V-92', null, '#ff6a5a', 8); }
      else if (o.hat) { c.save(); c.translate(0, o.hat === 'gr' ? 0 : 4); HATS[o.hat](c); c.restore(); }
      // a hand with a piece of cheese, never far away
      if (!o.dive) {
        P(c, 'M86 118 Q104 96 84 70', null, INK, 30); P(c, 'M86 118 Q104 96 84 70', null, '#fff', 20); P(c, 'M94 104 L80 98M96 90 L82 82', null, '#4a9bd8', 6);
        c.save(); c.translate(82, 44); c.rotate(-0.25);
        P(c, o.chew ? 'M-20 10 L-2 -8 Q4 2 12 -6 Q14 4 22 2 V16 H-20Z' : 'M-24 10 L18 -18 Q26 -10 26 16 H-24Z', '#ffd447', INK, 4.5); D(c, 8, 4, 4.5, '#e8a51a'); D(c, -6, 9, 3, '#e8a51a');
        c.restore(); O(c, 82, 64, 15, 12, INK); O(c, 82, 64, 11.5, 8.5, SKIN);
      }
    });
  }
  function heart(size) { return A.unit('heart', 60, 60, size, function (c) { P(c, 'M0 22 C-40 -4 -20 -30 0 -12 C20 -30 40 -4 0 22Z', '#f0435a', '#fff', 5); }); }

  // ---------- the customers ----------
  var WHO = ['🐻', '🦊', '🐰', '🐷', '🐼', '🐯', '🐔', '🐮', '🐨', '🦁', '🐶', '🐱', '🦉', '🦔', '🐺', '🐐', '👴', '👵', '👧', '👦'], COATS = ['#5a9bd6', '#e8705f', '#6db56a', '#a678c9', '#f0a03c', '#46b3a6'];
  function guestHead(i) { return root.Animals.img(WHO[i % WHO.length]); }
  function coat(i, size) { return A.unit('coat' + i % 6, 130, 90, size, function (c) { P(c, 'M-56 46 Q-58 -28 0 -30 Q58 -28 56 46Z', COATS[i % 6], INK, 5); P(c, 'M-26 -26 Q0 2 26 -26 L18 -30 H-18Z', '#fff', INK, 4); D(c, 0, 14, 5, '#fff'); D(c, 0, 32, 5, '#fff'); }); }
  function guest(c, i, x, y, size, mood, t) {       // x, y = the middle of the bottom. mood: 0 calm .. 1 out of patience
    var k = size / 100, hop = mood === 'happy' ? Math.abs(Math.sin(t * 9)) * 8 * k : 0, lean = mood > 0.7 ? Math.sin(t * 22) * 0.03 : Math.sin(t * 1.6) * 0.02, im = guestHead(i);
    A.put(c, coat(i, size), x, y - 32 * k - hop, 1); c.save(); c.translate(x, y - 58 * k - hop); c.rotate(lean); if (im.complete && im.width) c.drawImage(im, -44 * k, -84 * k, 88 * k, 97 * k); c.restore();
  }

  // ---------- cheeses ----------
  function outline(cut, w, inset) {
    var p = new Path2D(), n = 60, i, x, e, h = R.TALL[cut.shape] * w, q = inset || 0;
    if (cut.shape === 'wheel') { p.arc(w / 2, w / 2, w / 2 - q, 0, 7); return p; }
    for (i = 0; i <= n; i++) { x = (1 - Math.cos(i / n * Math.PI)) / 2; e = R.top(cut, x); p.lineTo(q + x * (w - q * 2), Math.min(h - e[0] * w - q, h - e[1] * w + q)); }
    for (i = n; i >= 0; i--) { x = (1 - Math.cos(i / n * Math.PI)) / 2; e = R.top(cut, x); p.lineTo(q + x * (w - q * 2), Math.max(h - e[1] * w + q, h - e[0] * w - q)); }
    p.closePath(); return p;
  }
  function spots(c, w, h, n, seed, f) { for (var i = 0; i < n; i++) f(A.rnd(seed + i) * w, A.rnd(seed + i + 71) * h, A.rnd(seed + i + 143), i); }
  var TOP = {       // drawn inside the cheese, w x h
    eyes: function (c, w, h) { spots(c, w, h, 16, 3, function (x, y, r) { O(c, x, y, w * (0.008 + r * 0.008), w * (0.006 + r * 0.006), 'rgba(150,95,20,.35)', r * 3); }); },
    seeds: function (c, w, h) { spots(c, w, h, 60, 9, function (x, y, r) { O(c, x, y, w * 0.013, w * 0.0055, '#7a4a20', r * 6); }); },
    blue: function (c, w, h) { spots(c, w, h, 26, 21, function (x, y, r) { var a = r * 6, l = w * (0.03 + r * 0.05); P(c, 'M' + x + ' ' + y + ' q' + Math.cos(a) * l + ' ' + Math.sin(a) * l + ' ' + Math.cos(a + 1) * l * 1.4 + ' ' + Math.sin(a + 1) * l * 1.4, null, r < 0.5 ? '#4f7f9c' : '#5f9a86', w * (0.012 + r * 0.012)); D(c, x, y, w * 0.013, '#3f6f8f'); }); },
    crack: function (c, w, h) { spots(c, w, h, 11, 33, function (x, y, r) { var l = w * 0.05; P(c, 'M' + x + ' ' + y + ' l' + l + ' ' + (r - 0.5) * l + ' l' + l * 0.5 + ' ' + l * 0.4, null, 'rgba(150,90,20,.32)', w * 0.008); }); },
    crumb: function (c, w, h) { spots(c, w, h, 40, 45, function (x, y, r) { P(c, 'M' + x + ' ' + y + ' q' + w * 0.012 + ' ' + -w * 0.012 + ' ' + w * 0.026 + ' ' + (r - 0.5) * w * 0.02, null, 'rgba(120,95,50,.25)', w * 0.008); }); },
    gloss: function (c, w, h) { c.globalAlpha = 0.35; P(c, 'M' + w * 0.08 + ' ' + h * 0.2 + ' H' + w * 0.6, null, '#fff', w * 0.03); c.globalAlpha = 1; },
    velvet: function (c, w, h) { c.globalAlpha = 0.85; O(c, w / 2, h / 2, w * 0.45, h * 0.45, '#fffdf4'); c.globalAlpha = 1; spots(c, w, h, 14, 51, function (x, y, r) { O(c, x, y, w * 0.05, w * 0.012, 'rgba(230,205,150,.5)', r * 3); }); },
    wash: function (c, w, h) { c.globalAlpha = 0.65; for (var i = 0; i < 6; i++) P(c, 'M0 ' + h * (0.08 + i * 0.17) + ' q' + w * 0.25 + ' ' + -h * 0.08 + ' ' + w * 0.5 + ' 0 t' + w * 0.5 + ' 0', null, i % 2 ? '#f0964a' : '#e8803a', h * 0.09); c.globalAlpha = 1; },
    straw: function (c, w, h) { P(c, 'M0 ' + h / 2 + ' H' + w, null, '#c99a45', h * 0.12); P(c, 'M0 ' + h * 0.47 + ' H' + w, null, '#f0d28a', h * 0.05); },
    holes: function (c, w, h) { [[0.2, 0.35, 0.075], [0.46, 0.66, 0.09], [0.7, 0.3, 0.08], [0.86, 0.7, 0.055], [0.12, 0.76, 0.05]].forEach(function (q) { hole(c, q[0] * w, q[1] * h, q[2] * w, '#d9982a'); }); },
    herbs: function (c, w, h) { spots(c, w, h, 34, 61, function (x, y, r) { O(c, x, y, w * 0.016, w * 0.007, r < 0.5 ? '#6f9a3f' : '#4d7a35', r * 6); }); },
    rosette: function (c, w, h) { for (var i = 0; i < 11; i++) { var a = i * 0.571; O(c, w / 2 + Math.cos(a) * h * 0.24, h * 0.5 + Math.sin(a) * h * 0.24, h * 0.15, h * 0.07, i % 2 ? '#ffe08e' : '#fffbe6', a); } D(c, w / 2, h / 2, h * 0.09, '#eebf5a'); },
    dots: function (c, w, h) { for (var i = 0; i < 40; i++) { var a = i * 0.157; D(c, w / 2 + Math.cos(a) * w * 0.41, h / 2 + Math.sin(a) * h * 0.41, w * 0.009, '#a8701f'); } spots(c, w, h, 24, 81, function (x, y) { D(c, x, y, w * 0.006, '#fffdf0'); }); },
    wet: function (c, w, h) { spots(c, w, h, 9, 91, function (x, y, r) { O(c, x, y, w * 0.013, w * 0.018, 'rgba(110,190,230,.55)'); D(c, x - w * 0.004, y - w * 0.006, w * 0.005, '#fff'); }); },
    wax: function (c, w, h) { c.fillStyle = '#e0352f'; c.fillRect(0, 0, w, h); O(c, w * 0.3, h * 0.24, w * 0.13, h * 0.06, 'rgba(255,255,255,.5)', -0.5); P(c, 'M' + w * 0.2 + ' ' + h * 0.72 + ' Q' + w / 2 + ' ' + h * 0.98 + ' ' + w * 0.8 + ' ' + h * 0.72, null, '#a82224', w * 0.02); },
    zigzag: function (c, w, h) { [0.13, 0.87].forEach(function (y) { var d = 'M0 ' + h * y; for (var i = 1; i < 24; i++) d += ' L' + w * i / 23 + ' ' + h * (y + (i % 2 ? 0.07 : -0.07)); P(c, d, null, '#8d6a3c', w * 0.013); }); },
    oil: function (c, w, h) { c.lineWidth = w * 0.09; c.strokeStyle = 'rgba(224,110,40,.55)'; K.box(c, 0, 0, w, h, w * 0.1); c.stroke(); O(c, w * 0.3, h * 0.25, w * 0.1, h * 0.05, 'rgba(255,255,255,.55)', -0.2); },
    smoke: function (c, w, h) { c.fillStyle = A.lin(c, 0, h, 'rgba(110,55,20,.5)', 'rgba(110,55,20,0)', 'rgba(110,55,20,.45)'); c.fillRect(0, 0, w, h); },
    chilli: function (c, w, h) { spots(c, w, h, 34, 101, function (x, y, r) { O(c, x, y, w * 0.016, w * 0.009, ['#e2352f', '#3f9a4e', '#f07a2a'][Math.floor(r * 3)], r * 6); }); },
    bricks: function (c, w, h) { for (var y = 0; y < 4; y++) { P(c, 'M0 ' + h * y / 4 + ' H' + w, null, 'rgba(200,110,50,.55)', w * 0.01); for (var x = 0; x < 6; x++) P(c, 'M' + w * (x + (y % 2) / 2) / 5 + ' ' + h * y / 4 + ' v' + h / 4, null, 'rgba(200,110,50,.55)', w * 0.01); } },
    yarn: function (c, w, h) { for (var i = 0; i < 9; i++) { var y = h * (i / 8); P(c, 'M0 ' + y + ' Q' + w / 2 + ' ' + (y + h * (i % 2 ? 0.28 : -0.22)) + ' ' + w + ' ' + y, null, i % 2 ? '#e2d3a6' : '#d8c58f', w * 0.014); } P(c, 'M' + w * 0.2 + ' 0 Q' + w * 0.62 + ' ' + h / 2 + ' ' + w * 0.3 + ' ' + h + 'M' + w * 0.42 + ' 0 Q' + w * 0.9 + ' ' + h / 2 + ' ' + w * 0.52 + ' ' + h, null, '#cdb87e', w * 0.014); },
    basket: function (c, w, h) { for (var i = -6; i < 14; i++) P(c, 'M' + w * i / 9 + ' 0 l' + h + ' ' + h + 'M' + w * i / 9 + ' ' + h + ' l' + h + ' ' + -h, null, 'rgba(170,160,120,.4)', w * 0.012); },
    threads: function (c, w, h) { for (var i = 0; i < 26; i++) { var x = w * i / 25; P(c, 'M' + x + ' 0 q' + w * 0.06 + ' ' + h * 0.3 + ' ' + (A.rnd(i) - 0.5) * w * 0.14 + ' ' + h * 0.55 + ' t0 ' + h * 0.5, null, i % 2 ? '#d9cba4' : '#fff', w * 0.012); } },
    band: function (c, w, h) { A.ring(c, w / 2, h / 2, w * 0.36, 'rgba(170,95,20,.28)', w * 0.012); A.ring(c, w / 2, h / 2, w * 0.12, 'rgba(170,95,20,.28)', w * 0.012); O(c, w * 0.32, h * 0.26, w * 0.1, h * 0.03, 'rgba(255,255,255,.45)', -0.7); }
  };
  function hole(c, x, y, r, color) { D(c, x, y, r, color); D(c, x + r * 0.12, y + r * 0.16, r * 0.8, 'rgba(120,70,10,.5)'); c.lineWidth = Math.max(1.5, r * 0.12); c.strokeStyle = 'rgba(110,60,10,.55)'; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); }
  // The whole cheese as a canvas, 2 dots per pixel, with `pad` pixels of air round it. plain: the picture on a label.
  function cheese(ch, cut, w, plain) {
    var h = R.TALL[cut.shape] * w, pad = 8, W = w + pad * 2, H = h + pad * 2, a = document.createElement('canvas'), b = document.createElement('canvas'), out = document.createElement('canvas'), c, i, rind = Math.max(2.5, w * 0.022), look = ch.look;
    [a, b, out].forEach(function (q) { q.width = Math.ceil(W * 2); q.height = Math.ceil(H * 2); });
    c = a.getContext('2d'); c.scale(2, 2); c.translate(pad, pad);
    c.fillStyle = look.r; c.fill(outline(cut, w)); c.save(); c.clip(outline(cut, w, rind));
    c.fillStyle = look.p; c.fillRect(0, 0, w, h); look.d.forEach(function (d) { if (d !== 'holes' || plain) TOP[d](c, w, h); });
    c.fillStyle = A.lin(c, 0, h, 'rgba(255,255,255,.28)', 'rgba(255,255,255,0)', 'rgba(140,80,0,.13)'); c.fillRect(0, 0, w, h); c.restore();
    cut.gone.forEach(function (g) { if (g.hole) hole(c, g.x * w, h - g.y * w, g.r * w, '#d9982a'); });
    c.globalCompositeOperation = 'destination-out'; cut.gone.forEach(function (g) { if (!g.hole) D(c, g.x * w, h - g.y * w, g.r * w, '#000'); }); c.globalCompositeOperation = 'source-over';
    c = b.getContext('2d'); c.drawImage(a, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = INK; c.fillRect(0, 0, b.width, b.height);
    c = out.getContext('2d'); for (i = 0; i < 16; i++) c.drawImage(b, Math.cos(i * 0.3927) * 5, Math.sin(i * 0.3927) * 5); c.drawImage(a, 0, 0);
    out.pad = pad; out.w = w; out.h = h; return out;
  }
  // On a label the cheese is seen a little from above: a block with its lid and side, a drum cut in half.
  var icons = {};
  function solidIcon(ch, w) {
    var drum = ch.shape === 'drum', fw = drum ? w : w * 0.86, flat = cheese(ch, { shape: 'block', slope: 0, gone: [] }, fw, true), h = flat.h, up = drum ? w * 0.27 : w * 0.17, pad = flat.pad, out = document.createElement('canvas'), c = out.getContext('2d'), side = w - fw, dark = A.lin(c, 0, up + h, 'rgba(255,255,255,.3)', 'rgba(60,20,0,.12)');
    out.width = Math.ceil((w + pad * 2) * 2); out.height = Math.ceil((h + up + pad * 2) * 2); c.scale(2, 2); c.translate(pad, pad);
    function part(d, over) { P(c, d, ch.look.r, INK, 5); P(c, d, over); }
    if (drum) part('M0 ' + (up + 3) + ' C' + w * 0.04 + ' ' + -up * 0.33 + ' ' + w * 0.96 + ' ' + -up * 0.33 + ' ' + w + ' ' + (up + 3) + 'Z', dark);
    else { part('M0 ' + (up + 3) + ' L' + side + ' 0 H' + w + ' L' + fw + ' ' + (up + 3) + 'Z', dark); part('M' + fw + ' ' + up + ' L' + w + ' 0 V' + h + ' L' + fw + ' ' + (up + h) + 'Z', 'rgba(60,20,0,.2)'); }
    c.drawImage(flat, -pad, up - pad, flat.width / 2, flat.height / 2); return out;
  }
  function icon(ch, w) { var k = ch.id + '@' + w; if (!icons[k]) icons[k] = ch.shape === 'drum' || ch.shape === 'block' ? solidIcon(ch, w) : cheese(ch, { shape: ch.shape, slope: 0, gone: [] }, w, true); return icons[k]; }

  // ---------- the countries ----------
  var LOOK = { se: ['#8fd3f5', '#e4f6ff', '#2f78c4', '#ffd23f'], uk: ['#a9d4ea', '#eef7f4', '#c8393f', '#ffffff'], fr: ['#ffc7a8', '#fff0dc', '#3f66b8', '#ffffff'], ch: ['#7cc8f2', '#e6f7ff', '#e0413a', '#ffffff'], it: ['#ffd08a', '#fff3d6', '#3f9a5a', '#ffffff'], nl: ['#9ddcf5', '#f0fbff', '#ff8a3d', '#ffffff'],
    es: ['#5b4a78', '#8c6a7c', '#e8a02c', '#c8393f'], gr: ['#59b8ee', '#dff5ff', '#3f8fd8', '#ffffff'], us: ['#8ccdf0', '#fdf3dc', '#c8393f', '#ffffff'], mx: ['#ffb45e', '#ffeac2', '#2fa87a', '#ff6f91'], in: ['#ffb38a', '#ffeed0', '#ff8a2e', '#4fb08a'], ge: ['#93b8ea', '#f2eefc', '#a83c50', '#fff3dc'],
    no: ['#7fb4e0', '#e8f4fc', '#c8323c', '#2f4f8f'], dk: ['#a8dcf2', '#fdf6e6', '#c8323c', '#ffffff'], de: ['#b5dcf0', '#fff6dc', '#3a3340', '#ffcf3a'], pt: ['#7fd0ee', '#fff2d2', '#3f9a5a', '#d8413c'], tr: ['#ffb99a', '#ffeedd', '#c8323c', '#46b3a6'], pl: ['#a4cdf0', '#f3f6ee', '#d8413c', '#ffffff'], br: ['#6fd0f0', '#fff3c4', '#3f9a5a', '#ffcf3a'], eg: ['#ffcf8a', '#fff0cc', '#2f78c4', '#ffcf4a'] };
  function hills(c, w, y, k, color, seed, tall) { var d = 'M0 ' + (y + 60 * k); for (var x = 0; x <= w + 160 * k; x += 80 * k) d += (x ? ' Q' + (x - 40 * k) + ' ' + (y - tall * k * (0.5 + A.rnd(seed + Math.round(x / k)) * 1.1)) + ' ' : ' L') + x + ' ' + y; P(c, d + ' V' + (y + 200 * k) + ' H0Z', color); }
  function house(c, x, y, w, h, wall, roof) { A.R(c, x - w / 2, y - h, w, h, 2, wall); P(c, 'M' + (x - w * 0.62) + ' ' + (y - h) + ' L' + x + ' ' + (y - h - w * 0.5) + ' L' + (x + w * 0.62) + ' ' + (y - h) + 'Z', roof); A.R(c, x - w * 0.12, y - h * 0.5, w * 0.24, h * 0.5, 1, 'rgba(60,40,60,.5)'); A.both(function (s) { A.R(c, x + s * w * 0.3 - w * 0.08, y - h * 0.75, w * 0.16, h * 0.24, 1, '#fff6d0'); }); }
  function pine(c, x, y, h, color) { P(c, 'M' + x + ' ' + (y - h) + ' l' + h * 0.24 + ' ' + h * 0.5 + ' h' + -h * 0.1 + ' l' + h * 0.18 + ' ' + h * 0.42 + ' h' + -h * 0.64 + ' l' + h * 0.18 + ' ' + -h * 0.42 + ' h' + -h * 0.1 + 'Z', color); }
  function arms(c, x, y, r, color) { for (var i = 0; i < 4; i++) { c.save(); c.translate(x, y); c.rotate(0.5 + i * 1.571); A.R(c, -1.5, 0, 3, r, 1, '#6b4a30'); A.R(c, 2, r * 0.2, r * 0.22, r * 0.78, 1, color); c.restore(); } }
  // Each is drawn with the ground at y = 0, about 150 wide and 130 tall.
  var MARK = {
    se: function (c) { pine(c, -62, 4, 74, '#3f7f56'); pine(c, 66, 4, 90, '#34704b'); house(c, 0, 4, 66, 44, '#c23b31', '#5a3a3a'); A.both(function (s) { A.R(c, s * 33 - 2, -40, 4, 44, 1, '#fff'); }); P(c, 'M-34 4 V-40 L0 -73 L34 -40 V4', null, '#fff', 3.5); },
    uk: function (c) { P(c, 'M-90 10 Q-50 -66 -6 -92 Q30 -84 90 10Z', '#6cae5a'); P(c, 'M-6 -92 Q10 -50 40 6', null, '#8cc873', 14); P(c, 'M-70 -14 Q-50 -34 -30 -36M-40 -6 Q-20 -30 0 -30', null, '#4d8f45', 5); D(c, 14, -44, 11, INK); D(c, 14, -44, 8.5, '#ffa94a'); [[4, -66, '#e8453c'], [-8, -76, '#3f78c4']].forEach(function (q) { D(c, q[0], q[1] - 9, 4.5, SKIN); P(c, 'M' + q[0] + ' ' + (q[1] - 4) + ' l3 9 l7 4M' + (q[0] + 3) + ' ' + (q[1] + 5) + ' l-6 5M' + (q[0] - 7) + ' ' + (q[1] - 6) + ' L' + q[0] + ' ' + q[1] + ' l8 -5', null, q[2], 3.6); }); },
    fr: function (c) { P(c, 'M-30 4 Q-8 -40 -4 -128 H4 Q8 -40 30 4 H16 Q0 -28 -16 4Z', '#8a6f8f'); P(c, 'M-20 -30 H20M-11 -66 H11', null, '#8a6f8f', 6); P(c, 'M0 -128 V-140', null, '#8a6f8f', 3); A.both(function (s) { for (var i = 0; i < 3; i++) { O(c, s * (50 + i * 16), -8 - i * 3, 12, 16, i % 2 ? '#6da35e' : '#5a9150'); } }); },
    ch: function (c) { P(c, 'M-110 6 L-46 -96 L-12 -46 L26 -132 L108 6Z', '#7f93b8'); P(c, 'M-46 -96 L-62 -70 L-50 -76 L-40 -66 L-30 -74Z M26 -132 L4 -84 L16 -94 L28 -80 L40 -94 L52 -84Z', '#fff'); P(c, 'M26 -132 L108 6 H40Z', 'rgba(50,60,110,.18)'); P(c, 'M-110 6 Q0 -34 110 6Z', '#78ba62'); house(c, -30, -2, 34, 18, '#a86b3c', '#6b4028'); },
    it: function (c) { c.save(); c.translate(8, 4); c.rotate(0.08); for (var i = 0; i < 6; i++) { A.R(c, -15, -20 - i * 18, 30, 18, 2, i % 2 ? '#fff8ea' : '#f0e2c8'); for (var j = 0; j < 4; j++) A.R(c, -12 + j * 7, -15 - i * 18, 3.6, 11, 1.8, '#b99a76'); } A.R(c, -11, -122, 22, 14, 2, '#fff8ea'); c.restore(); [-60, -42, 62].forEach(function (x, i) { O(c, x, -34 + i % 2 * 6, 8, 40, i % 2 ? '#4a8550' : '#3c7446'); }); },
    nl: function (c) { P(c, 'M-20 4 L-13 -74 H13 L20 4Z', '#b5553f'); P(c, 'M-15 -74 Q0 -100 15 -74Z', '#5a3a3a'); A.R(c, -5, -18, 10, 22, 2, '#fff6d0'); arms(c, 0, -76, 50, '#fff'); for (var i = 0; i < 18; i++) { var x = -84 + i * 10; if (Math.abs(x) > 22) { P(c, 'M' + x + ' 6 v-9', null, '#4d9a4a', 2.5); D(c, x, -6, 4.4, ['#ff5f6d', '#ffcf3a', '#ff8fc0'][i % 3]); } } },
    es: function (c) { P(c, 'M-120 6 Q-100 -130 0 -136 Q100 -130 120 6Z', '#4a3a54'); P(c, 'M-78 6 Q-66 -98 0 -102 Q66 -98 78 6Z', '#ffcf8a'); P(c, 'M-78 6 Q-40 -30 0 -26 Q40 -30 78 6Z', '#b98a52'); P(c, 'M-16 -10 L-11 -54 H11 L16 -10Z', '#fff6e4'); P(c, 'M-13 -54 Q0 -72 13 -54Z', '#5a4a6a'); arms(c, 0, -55, 30, '#f6e2bc'); [-52, -30, 26, 48].forEach(function (x, i) { P(c, 'M' + (x - 5) + ' ' + (-92 + Math.abs(x) * 0.5) + ' l5 ' + (18 + i * 3) + ' l5 ' + -(18 + i * 3) + 'Z', '#4a3a54'); }); },
    gr: function (c) { P(c, 'M-110 8 Q-60 -40 0 -44 Q70 -40 110 8Z', '#d9c39a'); [[-52, -12, 36, 26], [40, -14, 40, 24], [-8, -34, 44, 34]].forEach(function (q) { A.R(c, q[0] - q[2] / 2, q[1] - q[3], q[2], q[3] + 8, 3, '#fff'); A.R(c, q[0] - 5, q[1] - q[3] * 0.5, 10, q[3] * 0.5 + 6, 5, '#3f8fd8'); }); P(c, 'M-28 -68 Q-28 -96 -8 -97 Q12 -96 12 -68Z', '#3f8fd8'); P(c, 'M-8 -97 V-110M-13 -105 H-3', null, '#fff', 3.5); P(c, 'M24 -38 Q24 -54 40 -55 Q56 -54 56 -38Z', '#3f8fd8'); },
    us: function (c) { P(c, 'M-38 4 V-46 L-24 -70 H16 L30 -46 V4Z', '#c23b31'); P(c, 'M-42 -44 L-25 -73 H17 L34 -44', null, '#fff', 5); A.R(c, -17, -28, 26, 32, 2, '#fff'); P(c, 'M-15 -26 L7 2M7 -26 L-15 2', null, '#c23b31', 4); A.R(c, 42, -84, 26, 88, 4, '#c9d3de'); P(c, 'M42 -84 Q55 -104 68 -84Z', '#8fa0b2'); for (var i = 0; i < 6; i++) P(c, 'M' + (-96 + i * 9) + ' 4 q-2 -14 2 -24M' + (-96 + i * 9) + ' -6 q6 -4 7 -10', null, '#8fb43f', 3.5); },
    mx: function (c) { for (var i = 0; i < 5; i++) A.R(c, -66 + i * 12, -20 - i * 18, 132 - i * 24, 24, 2, i % 2 ? '#d9a05b' : '#c98c48'); A.R(c, -13, -110, 26, 20, 2, '#e8b878'); P(c, 'M-9 4 L-5 -90 H5 L9 4Z', '#f0cb92'); [-86, 88].forEach(function (x) { P(c, 'M' + x + ' 6 V-46M' + x + ' -16 h-14 v-16M' + x + ' -24 h13 v-14', null, '#3f8f56', 10); }); },
    in: function (c) { A.both(function (s) { A.R(c, s * 62 - 5, -84, 10, 88, 2, '#fff'); P(c, 'M' + (s * 62 - 8) + ' -84 Q' + s * 62 + ' -102 ' + (s * 62 + 8) + ' -84Z', '#f6e2d2'); }); A.R(c, -40, -48, 80, 52, 3, '#fff'); P(c, 'M-24 -48 Q-38 -78 0 -104 Q38 -78 24 -48Z', '#fff6ee'); P(c, 'M0 -104 V-116', null, '#e8a02c', 4); A.both(function (s) { P(c, 'M' + (s * 31 - 8) + ' -48 Q' + s * 31 + ' -72 ' + (s * 31 + 8) + ' -48Z', '#f6e2d2'); A.R(c, s * 27 - 6, -32, 12, 34, 6, '#e3c4b8'); }); P(c, 'M-12 4 V-22 Q0 -42 12 -22 V4Z', '#d3a99c'); },
    ge: function (c) { P(c, 'M-116 6 L-60 -88 L-20 -40 L44 -116 L116 6Z', '#7d88b4'); P(c, 'M44 -116 L26 -92 L40 -98 L50 -88 L62 -94Z M-60 -88 L-72 -68 L-60 -74 L-50 -76Z', '#fff'); P(c, 'M-116 8 Q0 -30 116 8Z', '#83b566'); [[-26, 82], [18, 66], [44, 50]].forEach(function (q) { A.R(c, q[0] - 9, -q[1], 18, q[1], 1, '#b7a894'); A.R(c, q[0] - 12, -q[1] - 9, 24, 11, 1, '#9c8c78'); A.R(c, q[0] - 3, -q[1] * 0.6, 6, 10, 1, '#5a4a4a'); }); },
    no: function (c) { P(c, 'M-120 6 L-92 -112 L-50 -86 L-26 6Z', '#6f83a8'); P(c, 'M120 6 L96 -126 L46 -80 L24 6Z', '#7f93b8'); P(c, 'M-92 -112 L-98 -86 L-84 -92 L-74 -80 L-64 -95Z M96 -126 L74 -106 L82 -98 L90 -106 L100 -98Z', '#fff'); P(c, 'M-34 6 Q0 -26 32 6Z', '#4f9ac4'); P(c, 'M-20 -4 Q0 6 22 -4 Q20 -12 27 -20 Q17 -14 14 -10 H-12 Q-16 -14 -26 -20 Q-20 -10 -20 -4Z', '#7a4a2a'); P(c, 'M1 -10 V-46', null, '#5a3520', 3); P(c, 'M-14 -42 Q1 -47 16 -42 Q19 -28 15 -17 Q1 -22 -13 -17 Q-10 -30 -14 -42Z', '#fff'); P(c, 'M-5 -44 V-20M7 -44 V-20', null, '#d8413c', 4); },
    dk: function (c) { ['#e8705f', '#ffcf4a', '#5a9bd6', '#f0a03c', '#7cc49a'].forEach(function (q, i) { var x = -72 + i * 36, h = [66, 80, 60, 76, 64][i]; A.R(c, x - 17, -h, 34, h + 4, 1, q); P(c, 'M' + (x - 19) + ' ' + -h + ' L' + x + ' ' + (-h - 22) + ' L' + (x + 19) + ' ' + -h + 'Z', '#a84f3c'); for (var k = 0; k < 6; k++) A.R(c, x - 11 + k % 2 * 13, -h + 8 + Math.floor(k / 2) * 17, 8, 10, 1, '#fff'); }); P(c, 'M-104 -4 H104 V10 H-104Z', '#5fb0d8'); P(c, 'M-34 0 h44 l-6 9 h-32Z', '#fff'); P(c, 'M-12 0 V-34 L10 -6 H-12', '#fff6e0', '#5a4a4a', 2); },
    de: function (c) { pine(c, -78, 6, 62, '#3f7a50'); pine(c, 80, 6, 72, '#376b47'); P(c, 'M-66 6 Q0 -54 66 6Z', '#6f9a5a'); A.R(c, -34, -62, 68, 48, 1, '#f3ead8'); [[-40, 88, 18], [36, 76, 16], [2, 112, 20]].forEach(function (q) { A.R(c, q[0] - q[2] / 2, -q[1], q[2], q[1] - 14, 1, '#fff8ea'); P(c, 'M' + (q[0] - q[2] * 0.7) + ' ' + -q[1] + ' L' + q[0] + ' ' + (-q[1] - 32) + ' L' + (q[0] + q[2] * 0.7) + ' ' + -q[1] + 'Z', '#4f6f9a'); A.R(c, q[0] - 3, -q[1] + 10, 6, 11, 3, '#5a4a5a'); }); P(c, 'M-9 -14 V-30 Q0 -42 9 -30 V-14Z', '#6b4a30'); },
    pt: function (c) { P(c, 'M-110 6 Q-60 -20 0 -14 Q60 -10 110 6Z', '#4fa8cf'); P(c, 'M34 0 Q50 -34 72 -34 Q96 -30 112 6 H30Z', '#c9a46a'); A.R(c, 62, -92, 22, 60, 2, '#fff'); [0, 1].forEach(function (i) { A.R(c, 62, -80 + i * 24, 22, 11, 0, '#d8413c'); }); A.R(c, 66, -106, 14, 14, 2, '#ffe27a'); P(c, 'M62 -105 L73 -118 L84 -105Z', '#d8413c'); P(c, 'M-86 -20 Q-40 0 14 -20 L2 4 H-70Z', '#7a4a2a'); P(c, 'M-34 -14 V-112', null, '#5a3520', 5); P(c, 'M-72 -98 Q-34 -108 6 -98 Q14 -66 2 -38 Q-34 -50 -68 -38 Q-60 -68 -72 -98Z', '#fff'); P(c, 'M-33 -88 V-58M-48 -73 H-18', null, '#d8413c', 9); },
    tr: function (c) { [[-70, -92, 17, '#e8705f', '#ffcf4a'], [66, -104, 19, '#46b3a6', '#fff'], [22, -128, 11, '#a678c9', '#ffcf4a']].forEach(function (q) { P(c, 'M' + (q[0] - 4) + ' ' + (q[1] + q[2] * 1.5) + ' h8 v6 h-8Z', '#7a4a2a'); O(c, q[0], q[1], q[2], q[2] * 1.15, q[3]); O(c, q[0], q[1], q[2] * 0.42, q[2] * 1.15, q[4]); }); P(c, 'M-60 4 L-52 -46 L-30 -58 L-24 -84 L-10 -58 L10 -46 L22 -74 L36 -46 L52 -34 L64 4Z', '#e3b98a'); [[-24, -84], [22, -74], [-52, -46]].forEach(function (q) { P(c, 'M' + (q[0] - 12) + ' ' + (q[1] + 16) + ' L' + q[0] + ' ' + (q[1] - 10) + ' L' + (q[0] + 12) + ' ' + (q[1] + 16) + 'Z', '#8a6a5a'); }); [[-30, -24], [-4, -30], [24, -22], [40, -8], [-46, -8]].forEach(function (q) { A.R(c, q[0] - 4, q[1] - 8, 8, 13, 4, '#6b4a42'); }); },
    pl: function (c) { P(c, 'M-116 6 L-70 -92 L-44 -54 L-8 -122 L30 -52 L62 -98 L116 6Z', '#8394b4'); P(c, 'M-8 -122 L-26 -88 L-12 -96 L0 -84 L10 -92Z M-70 -92 L-82 -66 L-70 -72 L-60 -68Z M62 -98 L48 -78 L62 -82 L74 -74Z', '#fff'); P(c, 'M-116 8 Q0 -32 116 8Z', '#7fb866'); A.R(c, -34, -26, 60, 28, 1, '#8a5a34'); P(c, 'M-44 -24 L-22 -62 H14 L36 -24Z', '#5a3a28'); P(c, 'M-34 -14 H26M-34 -4 H26', null, '#6b4428', 3); A.R(c, -10, -20, 13, 22, 1, '#3a2620'); [[-68, 0], [58, -2], [80, 4]].forEach(function (q) { O(c, q[0], q[1] - 8, 11, 8, '#fff'); O(c, q[0] + 11, q[1] - 11, 4.5, 4, '#4a3f4a'); }); },
    br: function (c) { P(c, 'M-120 6 Q-60 -40 0 -22 Q60 -40 120 6Z', '#4fa86a'); P(c, 'M12 6 Q22 -106 48 -112 Q80 -104 92 6Z', '#6f8f7a'); P(c, 'M30 -40 Q36 -96 48 -106', null, '#9ab8a0', 6); P(c, 'M-104 10 Q-40 -8 30 10Z', '#ffe6a8'); [[-60, 84, -1], [-28, 62, 1]].forEach(function (q) { P(c, 'M' + q[0] + ' 4 Q' + (q[0] + q[2] * 10) + ' ' + -q[1] / 2 + ' ' + q[0] + ' ' + -q[1], null, '#8a5a34', 6); for (var i = 0; i < 6; i++) { var a = -2.9 + i * 0.52; P(c, 'M' + q[0] + ' ' + -q[1] + ' q' + Math.cos(a) * 18 + ' ' + (Math.sin(a) * 18 - 6) + ' ' + Math.cos(a) * 34 + ' ' + (Math.sin(a) * 20 + 8), null, i % 2 ? '#3f9a4e' : '#58b45e', 7); } D(c, q[0] + 4, -q[1] + 5, 4, '#6b4028'); }); },
    eg: function (c) { D(c, 78, -98, 17, '#fff3b0'); [[-46, 88, 92, '#e0b060', '#c8944a'], [34, 116, 124, '#edc272', '#cf9c50'], [86, 50, 56, '#e0b060', '#c8944a']].forEach(function (q) { P(c, 'M' + (q[0] - q[2] / 2) + ' 6 L' + q[0] + ' ' + -q[1] + ' L' + (q[0] + q[2] / 2) + ' 6Z', q[3]); P(c, 'M' + q[0] + ' ' + -q[1] + ' L' + (q[0] + q[2] / 2) + ' 6 H' + (q[0] + q[2] * 0.12) + 'Z', q[4]); }); P(c, 'M-104 6 q2 -26 14 -26 q8 -16 16 0 q8 0 8 -14 q4 -8 14 -2 l-1 6 q-6 0 -7 14 v22 h-5 v-16 h-24 v16 h-5 v-18 q-4 6 -4 18Z', '#9a6a3c'); }
  };
  // The whole still picture: sky, country, Eric's cart. y: where the counter starts.
  function scene(c, w, h, y, id) {
    var L = LOOK[id], k = Math.min(1.7, y / 215), i, n = Math.max(1, Math.round(w / (380 * k)));
    c.fillStyle = A.lin(c, 0, y, L[0], L[1]); c.fillRect(0, 0, w, h);
    if (id !== 'es') { c.globalAlpha = 0.8; for (i = 0; i < 3 + w / 260; i++) { var x = A.rnd(i + 11) * w, cy = y * (0.16 + 0.4 * A.rnd(i + 40)), q = (10 + 8 * A.rnd(i + 60)) * k; D(c, x, cy, q, '#fff'); D(c, x + q, cy + q * 0.2, q * 0.8, '#fff'); D(c, x - q, cy + q * 0.25, q * 0.75, '#fff'); A.R(c, x - q * 1.7, cy + q * 0.2, q * 3.4, q * 0.8, q * 0.4, '#fff'); } c.globalAlpha = 1; }
    var ground = { se: ['#8fc97e', '#6fb065'], uk: ['#9ad184', '#7bbd68'], fr: ['#b9d38a', '#94bd6c'], ch: ['#94cf7e', '#76b862'], it: ['#d9cf82', '#b8bd66'], nl: ['#a5db88', '#86c86c'], es: ['#5a4660', '#463650'], gr: ['#5fc0e8', '#3f9fd4'], us: ['#e8cf7a', '#c9b25a'], mx: ['#e8b56a', '#d39a50'], in: ['#c9cf82', '#9fbd6c'], ge: ['#a3c98a', '#84b56c'],
      no: ['#8fbf98', '#6fa680'], dk: ['#a8d98c', '#86c070'], de: ['#a6cc84', '#83b064'], pt: ['#d9cf8a', '#b5b868'], tr: ['#dcb27a', '#c4965e'], pl: ['#9fcf80', '#7cb562'], br: ['#7cc98a', '#4fa86a'], eg: ['#f0cd86', '#dcb062'] }[id];
    hills(c, w, y - 34 * k, k, ground[0], 3, 26);
    for (i = 0; i < n; i++) A.at(c, w * (i + 0.5) / n, y - 22 * k, k * (n > 1 && i % 2 === 0 ? 0.92 : 1), MARK[id]);
    hills(c, w, y - 14 * k, k, ground[1], 9, 12);
    // a string of little flags
    P(c, 'M-10 ' + 54 + ' Q' + w / 2 + ' ' + 86 + ' ' + (w + 10) + ' 54', null, 'rgba(50,35,75,.55)', 2); for (i = 0; i < w / 26; i++) { x = 13 + i * 26; var t = x / w, fy = 54 + 64 * t * (1 - t); P(c, 'M' + (x - 8) + ' ' + fy + ' h16 l-8 15Z', i % 2 ? L[2] : L[3]); }
    // the counter: a cloth in the country's colours, then the bench
    c.fillStyle = A.lin(c, y, h, '#d99a56', '#a8693a'); c.fillRect(0, y, w, h - y);
    for (i = 1; i < 9; i++) P(c, 'M0 ' + (y + i * 62) + ' H' + w, null, 'rgba(90,45,15,.16)', 3);
    for (i = 0; i * 34 < w + 34; i++) { P(c, 'M' + i * 34 + ' ' + y + ' h34 v13 a17 13 0 0 1 -34 0Z', i % 2 ? L[2] : L[3]); }
    c.fillStyle = 'rgba(50,25,20,.16)'; c.fillRect(0, y + 26, w, 7);
    c.fillStyle = '#f0c184'; c.fillRect(0, y - 9, w, 11); c.fillStyle = 'rgba(80,40,10,.3)'; c.fillRect(0, y + 1, w, 2.5);
  }
  function sea(c, w, h) { c.fillStyle = A.lin(c, 0, h, '#ffe88c', '#ffc93c', '#f0981a'); c.fillRect(0, 0, w, h); }

  // ---------- tools ----------
  function knife(len) { return K.pic('knife' + Math.round(len), 60, len + 78, function (c) { c.translate(30, 4); P(c, 'M-5 0 Q-9 ' + len * 0.4 + ' -7 ' + len + ' H7 V0 Q0 -5 -5 0Z', A.lin(c, 0, len, '#ffffff', '#d5dfeb'), INK, 3.5); P(c, 'M3 6 V' + (len - 6), null, '#a9b8ca', 2.5); A.R(c, -11, len - 2, 22, 12, 4, INK); A.R(c, -8, len + 1, 16, 6, 2, '#ffcf4a'); A.R(c, -13, len + 8, 26, 58, 12, INK); A.R(c, -9.5, len + 11, 19, 51, 9, '#d8413c'); A.R(c, -6, len + 16, 4, 36, 2, '#f58a78'); }); }
  function slice(size, on) { return A.unit('life' + (on ? 1 : 0), 100, 80, size, function (c) { P(c, 'M-42 20 L26 -28 Q44 -18 44 20 V30 H-42Z', on ? '#ffd447' : 'rgba(255,255,255,.18)', on ? INK : 'rgba(255,255,255,.4)', 7); if (on) { D(c, 14, 4, 8, '#e8a51a'); D(c, -10, 18, 5, '#e8a51a'); } }); }
  function puff(size) { return A.unit('steam', 100, 100, size, function (c) { var g = c.createRadialGradient(0, 0, 4, 0, 0, 48); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.55, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(-50, -50, 100, 100); }); }

  function sheep(size) {
    return A.unit('sheep', 150, 120, size, function (c) {
      [-28, -12, 14, 30].forEach(function (x) { A.R(c, x - 5, 20, 10, 34, 4, INK); });
      var puffs = [[-38, 4, 20], [-24, -18, 21], [2, -26, 22], [26, -16, 21], [36, 6, 19], [14, 18, 21], [-16, 18, 21], [0, 0, 28]];
      puffs.forEach(function (q) { D(c, q[0], q[1], q[2] + 5, INK); }); puffs.forEach(function (q) { D(c, q[0], q[1], q[2], '#fffaf0'); });
      O(c, 50, -12, 20, 24, INK); O(c, 50, -12, 15.5, 19.5, '#5a4a5c'); O(c, 34, -24, 11, 6, INK, -0.4); D(c, 47, -40, 13, INK); D(c, 47, -40, 9, '#fffaf0');
      D(c, 54, -16, 5, '#fff'); D(c, 55, -15, 2.6, INK); P(c, 'M50 -1 q6 5 11 0', null, '#fff', 3);
    });
  }

  root.Draw = { INK: INK, LOOK: LOOK, eric: eric, heart: heart, guest: guest, guestHead: guestHead, cheese: cheese, icon: icon, outline: outline, scene: scene, sea: sea, mark: MARK, knife: knife, slice: slice, puff: puff, sheep: sheep, dropIcons: function () { icons = {}; } };
})(window);
