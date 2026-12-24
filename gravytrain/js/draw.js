/* The Gravy Train: the dining car, the country outside (long strips that roll past) and the ready-made pictures. */
(function (root) {
  'use strict';
  var K = root.PlayKit, T = root.Things, P = T.P, R = T.R, O = T.O;
  var FONT = 'ui-rounded, "Arial Rounded MT Bold", "Nunito", system-ui, sans-serif', LONG = 960;
  function unit(key, w, h, size, f) { return K.pic(key + '@' + Math.round(size), w * size / 100, h * size / 100, function (c) { c.scale(size / 100, size / 100); c.translate(w / 2, h / 2); f(c); }); }
  function put(c, pic, x, y, k, rot) { var w = pic.width / 2 * (k || 1), h = pic.height / 2 * (k || 1); if (rot) { c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(pic, -w / 2, -h / 2, w, h); c.restore(); } else c.drawImage(pic, x - w / 2, y - h / 2, w, h); }
  function main(k, how, size) { return unit('m' + k + how, 104, 104, size, function (c) { T.mains[k](c, how); }); }
  function side(k, size) { return unit('s' + k, 104, 104, size, T.sides[k]); }
  function plate(p, size) { return unit('p' + p.main + p.sides.join(), 104, 92, size, function (c) { T.plate(c, p.main, p.sides); }); }
  function cup(size) { return unit('cup', 104, 104, size, T.cup); }
  function pan(size) { return unit('pan', 150, 104, size, T.pan); }
  function urn(size) { return unit('urn', 104, 104, size, T.urn); }
  function boat(full, size) { return unit('boat' + full, 112, 104, size, function (c) { T.boat(c, full / 5 * 0.92 + 0.02); }); }
  function folk(who, mood, size) { return unit('f' + who + mood, 110, 130, size, function (c) { T.folk[who](c, mood); }); }
  function heart(size) { return unit('heart', 100, 100, size, function (c) { P(c, 'M0 34 C-52 0 -34 -40 0 -16 C34 -40 52 0 0 34Z', '#ff5a5a'); O(c, -17, -12, 8, 6, '#ffc2b8', -0.6); }); }
  function smoke(size) { return unit('smoke', 100, 100, size, function (c) { var g = c.createRadialGradient(0, 0, 0, 0, 0, 46); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(-50, -50, 100, 100); }); }
  function cow(size) { return unit('cow', 150, 120, size, function (c) { [-34, -20, 20, 34].forEach(function (x) { R(c, x - 5, 22, 10, 34, 3, '#f4ece4'); R(c, x - 5, 48, 10, 9, 2, '#4a3a38'); }); R(c, -46, -18, 92, 50, 22, '#fff8f0'); O(c, -14, -4, 16, 12, '#4a3a38'); O(c, 24, 10, 13, 11, '#4a3a38'); P(c, 'M-44 -8 C-58 0 -56 20 -60 30', null, '#f4ece4', 4); O(c, 8, 34, 11, 7, '#ffb3b8'); O(c, 50, -20, 19, 20, '#fff8f0'); O(c, 58, -32, 9, 10, '#4a3a38'); P(c, 'M34 -30 L22 -36 L34 -22Z M66 -30 L76 -36 L66 -22Z', '#f4ece4'); P(c, 'M42 -38 q-6 -8 0 -13 M58 -38 q6 -8 0 -13', null, '#d9b48a', 5); O(c, 51, -7, 15, 10, '#ffb3b8'); K.disc(c, 46, -7, 2.4, '#b86a72'); K.disc(c, 56, -7, 2.4, '#b86a72'); K.disc(c, 43, -23, 3.6, T.INK); K.disc(c, 58, -23, 3.6, '#fff'); K.disc(c, 58, -23, 2.4, T.INK); P(c, 'M62 -4 q14 -4 16 -14', null, '#5cb85a', 3.4); K.disc(c, 79, -20, 4, '#ffd23f'); }); }
  function word(t, size, color, rim) { return K.pic('w' + t + color + Math.round(size), size * (0.72 * t.length + 1), size * 1.5, function (c) { c.font = '900 ' + size + 'px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; var x = size * (0.72 * t.length + 1) / 2, y = size * 0.75; if (rim !== 'none') { c.lineJoin = 'round'; c.lineWidth = size * 0.26; c.strokeStyle = rim || '#4a1f18'; c.strokeText(t, x, y); } c.fillStyle = color; c.fillText(t, x, y); }); }
  // What is coming on the line, as small round signs.
  function sign(k, dir, size) {
    return unit('sign' + k + (dir || ''), 100, 100, size, function (c) {
      K.disc(c, 0, 0, 46, '#4a1f18'); K.disc(c, 0, 0, 40, k === 'curve' ? '#ffd23f' : k === 'station' ? '#e8483f' : k === 'cow' ? '#69c84f' : '#5a5a74');
      if (k === 'curve') { c.scale(dir, 1); P(c, 'M-16 24 C-16 -4 -8 -12 10 -12', null, '#4a1f18', 10); P(c, 'M6 -28 L28 -12 L6 4Z', '#4a1f18'); }
      if (k === 'station') { P(c, 'M-26 -6 L0 -26 L26 -6Z', '#fff'); R(c, -19, -6, 38, 26, 2, '#fff'); R(c, -6, 4, 12, 16, 2, '#e8483f'); }
      if (k === 'tunnel') { P(c, 'M-26 24 V-2 C-26 -34 26 -34 26 -2 V24Z', '#c4c8dc'); P(c, 'M-16 24 V0 C-16 -22 16 -22 16 0 V24Z', '#20202e'); }
      if (k === 'cow') { c.save(); c.translate(-22, 12); c.scale(0.56, 0.56); c.restore(); O(c, 0, 2, 20, 21, '#fff8f0'); O(c, 9, -10, 9, 10, '#4a3a38'); O(c, 0, 14, 16, 10, '#ffb3b8'); K.disc(c, -5, 14, 2.6, '#b86a72'); K.disc(c, 5, 14, 2.6, '#b86a72'); K.disc(c, -8, -4, 4, T.INK); K.disc(c, 9, -5, 4, '#fff'); K.disc(c, 9, -5, 2.6, T.INK); P(c, 'M-18 -8 L-32 -14 L-20 0Z M18 -8 L32 -14 L20 0Z', '#fff8f0'); }
    });
  }
  function engine(size) { return unit('engine', 140, 100, size, function (c) { R(c, -58, -30, 40, 56, 5, '#e8483f'); R(c, -64, -38, 52, 11, 4, '#8f2f2a'); R(c, -50, -20, 24, 20, 3, '#bfe9ff'); R(c, -20, -12, 62, 38, 9, '#e8483f'); R(c, 18, -38, 16, 28, 2, '#33333f'); R(c, 13, -43, 26, 9, 3, '#ffd23f'); R(c, -20, 0, 62, 7, 0, '#ffd23f'); K.disc(c, 44, 8, 8, '#ffe9a0'); P(c, 'M42 26 L62 34 H42Z', '#33333f'); [-42, -12, 18].forEach(function (x) { K.disc(c, x, 30, 13, '#33333f'); K.disc(c, x, 30, 5, '#ffd23f'); }); }); }

  // ---------- the country: five regions, each a sky, a far strip and a near strip ----------
  function rnd(i) { var a = Math.sin(i * 127.1 + 3.7) * 43758.5; return a - Math.floor(a); }
  var LANDS = [
    { sky: ['#6fc8f5', '#e4f7ff'], far: '#a8dba0', near: '#6fc25a', dark: '#4fa045' },
    { sky: ['#ffb870', '#ffeccb'], far: '#d99a5c', near: '#c97a34', dark: '#a85a24' },
    { sky: ['#8fb8f0', '#f0f4ff'], far: '#9aa8cc', near: '#5fa078', dark: '#457f5c' },
    { sky: ['#4fc3f0', '#dff8ff'], far: '#3fa0d9', near: '#f2dca0', dark: '#d9bb70' },
    { sky: ['#1c2458', '#6a5aa8'], far: '#5a68a8', near: '#e4ecfb', dark: '#b8c8e8' }
  ];
  function hills(c, w, base, amp, color, seed, h) { c.fillStyle = color; c.beginPath(); c.moveTo(0, h); for (var x = 0; x <= w; x += 12) { var a = x / w * 6.2832; c.lineTo(x, base - (Math.sin(a * 2 + seed) * 0.5 + Math.sin(a * 5 + seed * 2) * 0.28 + Math.sin(a * 3 + seed * 5) * 0.4) * amp); } c.lineTo(w, h); c.fill(); }
  function pine(c, x, y, k, a, b, snow) { c.save(); c.translate(x, y); c.scale(k, k); R(c, -4, -10, 8, 14, 1, '#7a4a2a'); [[0, 26], [-18, 21], [-34, 15]].forEach(function (l, i) { P(c, 'M' + -l[1] + ' ' + (l[0] - 6) + ' L0 ' + (l[0] - 38) + ' L' + l[1] + ' ' + (l[0] - 6) + 'Z', i % 2 ? b : a); if (snow) P(c, 'M' + -l[1] * 0.45 + ' ' + (l[0] - 23) + ' L0 ' + (l[0] - 38) + ' L' + l[1] * 0.45 + ' ' + (l[0] - 23) + ' L' + l[1] * 0.1 + ' ' + (l[0] - 18) + 'Z', '#fff'); }); c.restore(); }
  function tree(c, x, y, k, a, b) { c.save(); c.translate(x, y); c.scale(k, k); R(c, -5, -26, 10, 30, 2, '#7a4a2a'); K.disc(c, 0, -46, 26, a); K.disc(c, -16, -36, 18, a); K.disc(c, 16, -36, 18, a); K.disc(c, -7, -52, 13, b); c.restore(); }
  function strip(land, layer, h) {      // LONG wide, joins up with itself
    var L = LANDS[land];
    return K.pic('strip' + land + layer + '@' + Math.round(h), LONG, h, function (c) {
      var i, x;
      function wrap(f, x, m) { f(x); if (x < m) f(x + LONG); if (x > LONG - m) f(x - LONG); }
      if (layer === 0) {
        if (land === 2) { [[120, 0.95], [330, 1.2], [560, 1], [800, 1.3]].forEach(function (m) { wrap(function (x) { var t = h * 0.72 - 130 * m[1]; P(c, 'M' + (x - 150 * m[1]) + ' ' + h * 0.8 + ' L' + x + ' ' + t + ' L' + (x + 150 * m[1]) + ' ' + h * 0.8 + 'Z', '#8c9cc8'); P(c, 'M' + (x - 42 * m[1]) + ' ' + (t + 42 * m[1]) + ' L' + x + ' ' + t + ' L' + (x + 42 * m[1]) + ' ' + (t + 42 * m[1]) + ' l-14 -8 l-14 12 l-14 -12 l-14 12Z', '#fff'); }, m[0], 200); }); }
        if (land === 3) { c.fillStyle = '#2f8fcf'; c.fillRect(0, h * 0.55, LONG, h); c.fillStyle = 'rgba(255,255,255,.35)'; for (i = 0; i < 50; i++) c.fillRect(rnd(i) * (LONG - 40), h * 0.57 + rnd(i + 60) * h * 0.4, 14 + rnd(i + 9) * 22, 2); [[200, 1], [620, 0.7], [860, 1.1]].forEach(function (b) { c.save(); c.translate(b[0], h * 0.57); c.scale(b[1], b[1]); P(c, 'M-24 0 H24 L16 12 H-16Z', '#e8483f'); P(c, 'M0 -4 V-46 L24 -8Z', '#fff'); P(c, 'M-3 -4 V-38 L-18 -8Z', '#ffd23f'); c.restore(); }); }
        else hills(c, LONG, h * 0.66, 34, L.far, land + 1, h);
        if (land === 0) [[150, 0.6], [430, 0.5], [700, 0.62]].forEach(function (b) { c.save(); c.translate(b[0], h * 0.64); c.scale(b[1], b[1]); R(c, -26, -34, 52, 38, 2, '#fff4e0'); P(c, 'M-34 -32 L0 -62 L34 -32Z', '#d9573c'); R(c, -7, -16, 14, 20, 1, '#8c5a34'); c.restore(); tree(c, b[0] + 60, h * 0.66, 0.6, '#7cc46a', '#a4dd8c'); });
        if (land === 1) for (i = 0; i < 26; i++) tree(c, 18 + i * 36.4, h * 0.7 + rnd(i) * 12, 0.62, ['#e08a3c', '#d9603c', '#e8b03c'][i % 3], ['#f0ac5c', '#f08460', '#ffd26a'][i % 3]);
        if (land === 4) for (i = 0; i < 24; i++) pine(c, 20 + i * 39.6, h * 0.72 + rnd(i) * 10, 0.8, '#3a4a80', '#46579a', true);
        return;
      }
      hills(c, LONG, h * 0.86, 12, L.dark, land + 3, h); hills(c, LONG, h * 0.91, 9, L.near, land + 7, h);
      for (i = 0; i < 9; i++) {
        x = 50 + i * 106 + rnd(i + land * 11) * 40; var y = h * 0.92 + rnd(i + 4) * 8, k = 0.95 + rnd(i + 2) * 0.35;
        if (land === 0) { if (i % 3 === 1) { c.save(); c.translate(x, y); c.scale(k * 0.7, k * 0.7); K.disc(c, -14, -16, 11, '#fff'); K.disc(c, 0, -20, 13, '#fff'); K.disc(c, 14, -16, 11, '#fff'); O(c, 26, -20, 8, 7, '#4a3a38'); R(c, -10, -8, 5, 12, 1, '#4a3a38'); R(c, 8, -8, 5, 12, 1, '#4a3a38'); c.restore(); } else tree(c, x, y, k, '#4fae4a', '#7fd06a'); }
        if (land === 1) tree(c, x, y, k * 1.15, ['#d9502c', '#e8942c', '#c93a3a'][i % 3], ['#f0805a', '#ffc05c', '#e8645c'][i % 3]);
        if (land === 2) { if (i % 4 === 2) { c.save(); c.translate(x, y); c.scale(k, k); R(c, -26, -30, 52, 34, 2, '#a86a3c'); P(c, 'M-38 -26 L0 -58 L38 -26Z', '#7a3f24'); R(c, -18, -20, 12, 12, 1, '#ffe28a'); R(c, 6, -20, 12, 12, 1, '#ffe28a'); c.restore(); } else pine(c, x, y, k * 1.2, '#2f7a54', '#3f9468'); }
        if (land === 3) { if (i % 3 === 0) { c.save(); c.translate(x, y); c.scale(k, k); R(c, -22, -44, 44, 48, 1, ['#ff9db4', '#8fd8f0', '#ffe28a'][i / 3 | 0]); P(c, 'M-27 -42 L0 -66 L27 -42Z', '#fff'); R(c, -7, -20, 14, 24, 1, '#fff'); c.restore(); } else if (i % 3 === 1) { c.save(); c.translate(x, y); c.scale(k, k); P(c, 'M0 4 V-40', null, '#fff', 4); P(c, 'M-32 -34 C-26 -62 26 -62 32 -34 Q22 -42 16 -34 Q8 -42 0 -34 Q-8 -42 -16 -34 Q-22 -42 -32 -34Z', '#e8483f'); P(c, 'M-10 -36 C-10 -50 -4 -56 0 -56 C4 -56 10 -50 10 -36 Q4 -42 0 -34 Q-6 -42 -10 -36Z', '#fff'); c.restore(); } else P(c, 'M' + x + ' ' + y + ' q-4 -26 -12 -34 M' + x + ' ' + y + ' q0 -26 2 -40 M' + x + ' ' + y + ' q4 -22 14 -30', null, '#8fae4a', 4); }
        if (land === 4) { if (i % 4 === 1) { c.save(); c.translate(x, y); c.scale(k, k); K.disc(c, 0, -14, 18, '#fff'); K.disc(c, 0, -40, 13, '#fff'); K.disc(c, -4, -43, 2, T.INK); K.disc(c, 5, -43, 2, T.INK); P(c, 'M1 -39 L14 -36 L1 -35Z', '#ff8a2a'); P(c, 'M-11 -30 Q0 -24 11 -30', null, '#e8483f', 6); R(c, -9, -62, 18, 12, 1, '#33333f'); R(c, -13, -52, 26, 4, 1, '#33333f'); c.restore(); } else pine(c, x, y, k * 1.25, '#2f5a78', '#3f7090', true); }
      }
      for (x = 0; x < LONG; x += 120) { R(c, x + 58, h * 0.52, 6, h * 0.5, 1, '#6b4a34'); R(c, x + 44, h * 0.56, 34, 5, 1, '#6b4a34'); }
    });
  }
  function sky(c, land, x, y, w, h) {
    var p = K.pic('sky' + land + '@' + Math.round(w) + 'x' + Math.round(h), w, h, function (q) {
      var L = LANDS[land]; q.fillStyle = T.lin(q, 0, h * 0.75, L.sky[0], L.sky[1]); q.fillRect(0, 0, w, h);
      if (land === 4) { for (var i = 0; i < 40; i++) K.disc(q, rnd(i) * w, rnd(i + 40) * h * 0.6, 0.8 + rnd(i + 3), 'rgba(255,255,255,.8)'); K.disc(q, w * 0.76, h * 0.22, 20, '#fff2c4'); K.disc(q, w * 0.76 - 8, h * 0.22 - 4, 17, '#2b336c'); }
      else { K.disc(q, w * 0.8, h * 0.2, 24, land === 1 ? '#fff0b8' : '#fff6c4'); [[0.2, 0.2, 1], [0.55, 0.12, 0.7], [0.42, 0.34, 0.6]].forEach(function (s) { var a = w * s[0], b = h * s[1], k = s[2]; O(q, a, b, 34 * k, 10 * k, 'rgba(255,255,255,.85)'); K.disc(q, a - 10 * k, b - 6 * k, 13 * k, 'rgba(255,255,255,.85)'); K.disc(q, a + 9 * k, b - 9 * k, 15 * k, 'rgba(255,255,255,.85)'); }); }
    }, 1);
    c.drawImage(p, x, y, w, h);
  }
  function roll(c, pic, x, y, w, h, scroll) { var o = -(((scroll % LONG) + LONG) % LONG); for (; o < w; o += LONG) c.drawImage(pic, x + o, y, LONG, h); }
  function outside(c, land, x, y, w, h, scroll) { sky(c, land, x, y, w, h); roll(c, strip(land, 0, h), x, y, w, h, scroll * 0.22); roll(c, strip(land, 1, h), x, y, w, h, scroll); }
  var STOPS = ['Butterby', 'Upper Crust', 'Little Simmer', 'Great Dumpling', 'Mash Bottom', 'Crumbleton', 'Saucy End'];
  function platform(i, h) {
    return K.pic('plat' + i + '@' + Math.round(h), 620, h, function (c) {
      var y = h * 0.84; R(c, 0, y, 620, h, 0, '#c9b8a4'); R(c, 0, y, 620, 8, 0, '#ffd23f'); R(c, 60, y - 104, 500, 12, 2, '#8f2f2a'); for (var x = 60; x < 560; x += 20) { P(c, 'M' + x + ' ' + (y - 92) + ' h20 v5 q-10 13 -20 0Z', (x / 20) % 2 ? '#fff' : '#e8483f'); } [84, 230, 390, 530].forEach(function (x) { R(c, x, y - 92, 8, 92, 1, '#5a3a34'); });
      R(c, 236, y - 66, 152, 30, 5, '#22406e'); R(c, 239, y - 63, 146, 24, 4, '#fff'); R(c, 241, y - 61, 142, 20, 3, '#22406e'); c.font = '900 15px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText(STOPS[i % STOPS.length], 312, y - 50.5);
      [[130, '#8c5a34'], [470, '#22406e']].forEach(function (b) { R(c, b[0], y - 22, 34, 22, 3, b[1]); P(c, 'M' + (b[0] + 11) + ' ' + (y - 22) + ' v-6 h12 v6', null, b[1], 3); R(c, b[0], y - 14, 34, 3, 0, '#ffd23f'); }); R(c, 430, y - 14, 26, 14, 2, '#c93a4a');
    });
  }

  // ---------- the dining car, with a hole for the window. p: places from game.js ----------
  function car(p) {
    return K.pic('car', p.w, p.carH, function (c) {
      var w = p.w, h = p.carH, win = p.win, x, i, y0 = p.carY;
      c.fillStyle = T.lin(c, 0, h, '#8f3a34', '#6b2723'); c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.05)'; for (x = (w / 2) % 26 - 26; x < w; x += 26) c.fillRect(x, 0, 13, h);
      R(c, 0, 0, w, 15, 0, '#4a1f18'); R(c, 0, 13, w, 4, 0, '#ffcf6a');
      R(c, win.x - 13, win.y - y0 - 13, win.w + 26, win.h + 26, 30, '#4a1f18'); R(c, win.x - 9, win.y - y0 - 9, win.w + 18, win.h + 18, 26, '#e0a84a'); R(c, win.x - 4, win.y - y0 - 4, win.w + 8, win.h + 8, 22, '#a86a24');
      c.globalCompositeOperation = 'destination-out'; R(c, win.x, win.y - y0, win.w, win.h, 18, '#000'); c.globalCompositeOperation = 'source-over';
      R(c, win.x + win.w / 2 - 4, win.y - y0, 8, win.h, 0, '#e0a84a');
      T.both(function (s) { var a = s < 0 ? win.x - 12 : win.x + win.w + 12, m = -s, t = win.y - y0 - 16, b = win.h + 22; P(c, 'M' + a + ' ' + t + ' h' + m * 48 + ' C' + (a + m * 48) + ' ' + (t + b * 0.4) + ' ' + (a + m * 28) + ' ' + (t + b * 0.55) + ' ' + (a + m * 10) + ' ' + (t + b * 0.62) + ' L' + (a + m * 18) + ' ' + (t + b) + ' H' + a + 'Z', '#2f8f7a'); P(c, 'M' + (a + m * 14) + ' ' + (t + 6) + ' Q' + (a + m * 16) + ' ' + (t + b * 0.35) + ' ' + (a + m * 6) + ' ' + (t + b * 0.55) + ' M' + (a + m * 32) + ' ' + (t + 6) + ' Q' + (a + m * 32) + ' ' + (t + b * 0.32) + ' ' + (a + m * 18) + ' ' + (t + b * 0.5), null, '#237061', 4); R(c, Math.min(a, a + m * 20), t + b * 0.6, 20, 7, 3, '#ffcf6a'); });
      R(c, win.x - 24, win.y - y0 - 24, win.w + 48, 9, 4, '#ffcf6a');
      // seat backs
      p.seats.forEach(function (q) { R(c, q.x - q.w * 0.43, q.y - y0 - q.size * 0.36, q.w * 0.86, q.size, 18, '#22564c'); R(c, q.x - q.w * 0.39, q.y - y0 - q.size * 0.32, q.w * 0.78, q.size, 15, '#2f7a6a'); [-0.2, 0, 0.2].forEach(function (d) { K.disc(c, q.x + d * q.w, q.y - y0 - q.size * 0.2, 2.6, '#ffcf6a'); }); });
      if (w > 760) T.both(function (s) { for (i = 0; i < 3; i++) { var cx = w / 2 + s * (p.W / 2 + 120 + i * 230); if (cx < -100 || cx > w + 100) continue; var ty = h * 0.3; R(c, cx - 74, ty - 9, 148, 120, 20, '#e0a84a'); R(c, cx - 66, ty, 132, 102, 15, ['#ffe9c0', '#d9f0e8', '#ffe0dc'][i]); T.at(c, cx, ty + 52, 0.86, [T.cup, function (q) { T.boat(q, 0.8); }, T.urn][i]); } });
    });
  }
  function kitchen(c, w, h, p) {
    c.fillStyle = '#6b2723'; c.fillRect(0, 0, w, h);
    // the white cloth of the tables, then the counter, the stove and the crates
    var y = p.passY; c.fillStyle = '#8c4a2a'; c.fillRect(0, y, w, h - y); c.fillStyle = T.lin(c, y, y + p.passH, '#e8b87c', '#c98a4c'); c.fillRect(0, y, w, p.passH); c.fillStyle = '#ffdca8'; c.fillRect(0, y, w, 5); c.fillStyle = 'rgba(120,60,20,.18)'; for (var i = 0; i < 4; i++) c.fillRect(0, y + 16 + i * p.passH / 4, w, 2); c.fillStyle = 'rgba(60,20,10,.35)'; c.fillRect(0, y + p.passH, w, 8);
    p.slots.forEach(function (s) { O(c, s.x, s.y + 3, p.plate * 0.5, p.plate * 0.36, 'rgba(120,60,20,.2)'); });
    y = p.stoveY; c.fillStyle = T.lin(c, y, y + p.stoveH, '#5d6780', '#3d4558'); c.fillRect(0, y, w, p.stoveH); c.fillStyle = '#7a86a4'; c.fillRect(0, y, w, 4);
    p.pans.forEach(function (s) { K.disc(c, s.x, s.y + 3, p.pan * 0.5, '#2b3040'); c.strokeStyle = '#ff7a3c'; c.lineWidth = 3; [0.42, 0.3].forEach(function (r) { c.beginPath(); c.arc(s.x, s.y + 3, p.pan * r, 0, 7); c.stroke(); }); });
    y = p.binY; c.fillStyle = T.lin(c, y, h, '#7a4426', '#56301c'); c.fillRect(0, y, w, h - y); c.fillStyle = '#a8663c'; c.fillRect(0, y, w, 5);
    p.bins.forEach(function (b) { R(c, b.x + 3, b.y + 6, b.w - 6, b.h - 6, 14, '#3f2214'); R(c, b.x + 3, b.y + 2, b.w - 6, b.h - 7, 14, b.main ? '#ffe9c8' : '#dff2d4'); R(c, b.x + 8, b.y + 7, b.w - 16, b.h - 17, 10, b.main ? '#ffdba4' : '#c4e6b4'); });
  }
  root.Draw = { put: put, main: main, side: side, plate: plate, cup: cup, pan: pan, urn: urn, boat: boat, folk: folk, heart: heart, smoke: smoke, cow: cow, word: word, sign: sign, engine: engine, outside: outside, platform: platform, car: car, kitchen: kitchen, strip: strip, LANDS: LANDS, LONG: LONG };
})(window);
