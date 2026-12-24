/* The Gravy Train: pictures. Food, kitchen things and passengers, each drawn around 0, 0 in a box of 100 x 100. */
(function (root) {
  'use strict';
  var K = root.PlayKit, INK = '#33241f';
  function P(c, d, fill, stroke, w) { var p = new Path2D(d); if (fill) { c.fillStyle = fill; c.fill(p); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = w || 3; c.lineCap = c.lineJoin = 'round'; c.stroke(p); } }
  function R(c, x, y, w, h, r, fill) { K.box(c, x, y, w, h, r); c.fillStyle = fill; c.fill(); }
  function O(c, x, y, rx, ry, fill, rot) { K.oval(c, x, y, rx, ry, fill, rot); }
  function lin(c, y0, y1, a, b) { var g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; }
  function both(f) { f(-1); f(1); }

  // ---------- food. how: 0 raw, 1 done, 2 burnt ----------
  var MAINS = {
    sausage: function (c, how) {
      var a = ['#f2a49a', '#b8552c', '#33292a'][how], b = ['#fbc9c0', '#e08a4c', '#4d4142'][how], d = ['#d9857c', '#7d3216', '#1c1617'][how];
      [[-9, -11], [9, 12]].forEach(function (s) { c.save(); c.translate(s[0], s[1]); c.rotate(-0.5); P(c, 'M-34 0 C-36 -14 -22 -14 0 -11 C22 -8 38 -12 36 4 C34 16 20 13 0 11 C-22 9 -33 13 -34 0Z', a); P(c, 'M-26 -5 C-14 -8 8 -4 26 -4', null, b, 5); P(c, 'M-15 -6 L-10 7 M0 -5 L5 8 M15 -4 L20 8', null, d, 3); c.restore(); });
    },
    egg: function (c, how) {
      P(c, 'M-30 -8 C-38 -30 -12 -38 2 -29 C20 -40 42 -20 34 -2 C44 18 26 34 8 27 C-8 40 -34 28 -30 8 C-40 4 -36 -4 -30 -8Z', ['rgba(255,255,255,.72)', '#fff', '#4a3d38'][how], ['rgba(230,236,245,.9)', '#d99a4c', '#241c1a'][how], 4);
      K.disc(c, 1, -1, 14, ['#ffb52e', '#ff9d1e', '#5c3a1a'][how]); O(c, -4, -6, 5, 3.6, how === 2 ? '#7a5230' : '#ffe28a', 0.6);
    },
    pie: function (c, how) {
      P(c, 'M-36 2 L-28 30 Q0 38 28 30 L36 2Z', ['#e8d4b0', '#c97a34', '#2b2220'][how]); O(c, 0, 0, 40, 21, ['#f2e2c2', '#d98a3c', '#352a27'][how]); O(c, 0, -5, 36, 18, ['#fbf0d8', '#f2b25c', '#453835'][how]);
      for (var i = 0; i < 12; i++) { var a = i * 0.5236; O(c, Math.cos(a) * 36, Math.sin(a) * 18 - 1, 7, 5, ['#f2e2c2', '#e09a48', '#3b2f2c'][how]); }
      P(c, 'M-12 -12 L-6 0 M12 -12 L6 0 M0 -15 V-3', null, ['#d9c49a', '#8f4a18', '#1c1514'][how], 4);
    },
    fish: function (c, how) {
      var a = ['#8fc0e0', '#e0a040', '#332a28'][how], b = ['#d4ecfa', '#ffd27a', '#4a3e3b'][how];
      c.save(); c.rotate(-0.25); P(c, 'M24 0 L44 -18 Q38 0 44 18Z', a); P(c, 'M-40 2 C-28 -26 10 -28 30 0 C10 26 -28 26 -40 2Z', a); P(c, 'M-34 4 C-20 18 10 18 24 2 C10 8 -18 10 -34 4Z', b); P(c, 'M-14 -14 L-8 10 M0 -15 L6 11 M13 -10 L17 8', null, ['#6fa3c9', '#a8641c', '#1c1514'][how], 3.4); K.disc(c, -26, -3, 5, '#fff'); K.disc(c, -26, -3, 2.8, INK); c.restore();
    }
  };
  var SIDES = {
    mash: function (c) { P(c, 'M-34 18 C-40 0 -26 -8 -20 -8 C-18 -26 8 -30 12 -16 C28 -18 38 0 33 16 C28 28 -28 30 -34 18Z', lin(c, -26, 26, '#fff6cf', '#f0d68a')); P(c, 'M-18 2 Q-4 -10 10 0 M-6 12 Q8 4 20 10', null, '#e0c070', 3.4); R(c, -5, -24, 14, 9, 2, '#ffd23f'); },
    peas: function (c) { [[-20, 8], [0, 12], [20, 8], [-10, -4], [11, -4], [0, -16], [-28, -4], [28, -5], [-17, -15], [18, -16]].forEach(function (p) { K.disc(c, p[0], p[1], 11, '#3f9e3a'); K.disc(c, p[0] - 1, p[1] - 1.5, 9.4, '#69c84f'); K.disc(c, p[0] - 4, p[1] - 5, 2.8, '#c4f0a0'); }); },
    carrots: function (c) { [[-15, -6, -0.5], [14, -8, 0.5], [0, 8, 0.05]].forEach(function (p) { c.save(); c.translate(p[0], p[1]); c.rotate(p[2]); P(c, 'M-8 -12 C-6 -24 -14 -26 -12 -32 M0 -13 V-34 M8 -12 C6 -24 14 -26 12 -32', null, '#4fae3f', 5); P(c, 'M-11 -14 Q0 -20 11 -14 C12 4 6 20 0 28 C-6 20 -12 4 -11 -14Z', '#ff8a2a'); P(c, 'M-8 -4 H0 M2 5 H7', null, '#d9621a', 2.6); P(c, 'M-6 -12 V2', null, '#ffb870', 3); c.restore(); }); }
  };
  function at(c, x, y, k, f, a) { c.save(); c.translate(x, y); c.scale(k, k); f(c, a); c.restore(); }
  function plate(c, main, sides) {
    O(c, 0, 9, 48, 34, 'rgba(60,30,20,.25)'); O(c, 0, 4, 48, 35, '#c4d2e8'); O(c, 0, 0, 48, 35, '#fff'); O(c, 0, 0, 38, 26, '#e6edf8'); O(c, 0, 1, 36, 24, '#f8fbff');
    var spots = sides.length === 1 ? [[22, -5]] : sides.length === 2 ? [[24, -13], [23, 13]] : [[25, -13], [23, 13], [0, -19]], k = sides.length === 1 ? 0.52 : 0.42;
    if (sides.length === 3) at(c, spots[2][0], spots[2][1], k, SIDES[sides[2]]);
    if (main) at(c, sides.length ? -15 : 0, sides.length === 3 ? 6 : 0, sides.length ? 0.58 : 0.66, MAINS[main], 1);
    sides.slice(0, 2).forEach(function (s, i) { at(c, spots[i][0], spots[i][1], k, SIDES[s]); });
  }
  function cup(c) { O(c, 0, 27, 36, 8, '#b8c8e4'); O(c, 0, 24, 36, 8, '#fff'); P(c, 'M22 -8 C44 -12 42 16 18 14', null, '#fff', 7); P(c, 'M-28 -16 H28 C28 8 18 23 0 23 C-18 23 -28 8 -28 -16Z', lin(c, -16, 23, '#fff', '#d4e0f4')); O(c, 0, -16, 28, 8, '#dfe8f7'); O(c, 0, -15, 23, 5.6, '#a85a1c'); P(c, 'M-24 2 Q0 14 24 2', null, '#e8483f', 4); P(c, 'M-8 -28 C-15 -35 -2 -38 -8 -46 M8 -28 C1 -35 14 -38 8 -46', null, 'rgba(255,255,255,.85)', 4); }
  function pan(c) { P(c, 'M34 12 L66 24', null, '#7a4a2a', 9); O(c, 0, 8, 42, 34, '#1f2530'); O(c, 0, 3, 42, 34, '#4a5468'); O(c, 0, 4, 36, 28, '#2b3342'); O(c, -8, -4, 20, 12, 'rgba(255,255,255,.05)'); }
  function boat(c, full) {      // the gravy boat; full 0 to 1
    P(c, 'M28 -10 C50 -18 50 20 24 18', null, '#a9bbd6', 8); O(c, 0, 36, 26, 7, '#8fa3c4'); O(c, 0, 33, 26, 7, '#dfe8f7'); P(c, 'M-44 -18 C-30 -14 -22 -18 -8 -16 L30 -16 C34 8 20 30 0 30 C-20 30 -34 10 -44 -18Z', lin(c, -18, 30, '#ffffff', '#b8c8e4'));
    c.save(); c.clip(new Path2D('M-38 -13 C-28 -9 -20 -13 -8 -11 L26 -11 C29 8 17 25 0 25 C-17 25 -28 8 -38 -13Z')); c.fillStyle = '#7a3d14'; c.fillRect(-50, 25 - 37 * full, 100, 60); c.fillStyle = '#b06a2c'; c.fillRect(-50, 25 - 37 * full, 100, 4); c.restore();
    P(c, 'M-44 -18 C-30 -14 -22 -18 -8 -16 L30 -16', null, '#fff', 4); P(c, 'M-26 -4 C-22 10 -14 18 -6 21', null, 'rgba(255,255,255,.7)', 4);
  }
  function urn(c) { both(function (s) { P(c, 'M' + s * 26 + ' -14 C' + s * 46 + ' -14 ' + s * 44 + ' 8 ' + s * 27 + ' 8', null, '#a8561c', 5); }); R(c, -22, 34, 44, 8, 3, '#8f4414'); R(c, -14, 26, 28, 10, 2, '#a8561c'); P(c, 'M-28 -20 C-36 6 -24 28 0 28 C24 28 36 6 28 -20Z', lin(c, -20, 28, '#ffb870', '#c96a28')); O(c, 0, -20, 28, 8, '#e08a44'); P(c, 'M-20 -22 C-18 -36 18 -36 20 -22Z', '#ffb870'); K.disc(c, 0, -37, 6, '#8f4414'); P(c, 'M-19 -10 C-24 6 -18 16 -12 20', null, 'rgba(255,255,255,.6)', 5); R(c, -4, 10, 8, 14, 3, '#8f4414'); P(c, 'M-10 10 H10', null, '#8f4414', 5); }

  // ---------- passengers: head and shoulders, the table cuts them off at about 45. mood: 0 glad, 1 waiting, 2 cross ----------
  function face(c, mood, skin, y) {
    y = y || 0;
    both(function (s) {
      if (mood === 0) P(c, 'M' + (s * 12 - 5) + ' ' + (y - 6) + ' q5 -7 10 0', null, INK, 3.4); else { O(c, s * 12, y - 6, 4.2, 5.4, INK); K.disc(c, s * 12 - 1.4, y - 8, 1.6, '#fff'); }
      if (mood === 2) P(c, 'M' + s * 19 + ' ' + (y - 19) + ' L' + s * 6 + ' ' + (y - 14), null, INK, 3.6); else P(c, 'M' + s * 7 + ' ' + (y - 17) + ' q' + s * 5 + ' -4 ' + s * 11 + ' -1', null, INK, 2.6);
      O(c, s * 20, y + 4, 5, 3.4, mood === 2 ? 'rgba(230,40,30,.55)' : 'rgba(240,90,80,.35)');
    });
    O(c, 0, y + 1, 3.6, 3, 'rgba(120,50,30,.28)');
    if (mood === 0) { P(c, 'M-9 ' + (y + 8) + ' Q0 ' + (y + 22) + ' 9 ' + (y + 8) + 'Z', '#8c2f2a'); } else if (mood === 1) P(c, 'M-6 ' + (y + 11) + ' Q0 ' + (y + 14) + ' 6 ' + (y + 11), null, INK, 3); else P(c, 'M-8 ' + (y + 15) + ' Q0 ' + (y + 7) + ' 8 ' + (y + 15), null, INK, 3.4);
  }
  function body(c, col, col2) { P(c, 'M-42 60 C-44 30 -28 20 0 20 C28 20 44 30 42 60Z', col); if (col2) P(c, 'M-12 20 L0 36 L12 20Z', col2); }
  function head(c, skin) { both(function (s) { O(c, s * 27, -6, 6, 8, skin); }); R(c, -8, 10, 16, 18, 6, skin); O(c, 0, -8, 27, 29, skin); }
  var FOLK = [
    function (c, m) { body(c, '#8f5fb0', '#fff'); O(c, 0, -14, 34, 33, '#dfe3ee'); K.disc(c, 0, -46, 13, '#dfe3ee'); head(c, '#ffd9b8'); P(c, 'M-28 -14 C-26 -42 26 -42 28 -14 C14 -28 -14 -28 -28 -14Z', '#eef1f8'); face(c, m); both(function (s) { c.strokeStyle = '#c93a4a'; c.lineWidth = 2.6; c.beginPath(); c.arc(s * 12, -6, 9.5, 0, 7); c.stroke(); }); P(c, 'M-3 -6 H3', null, '#c93a4a', 2.6); for (var i = -2; i < 3; i++) K.disc(c, i * 7, 27 - Math.abs(i) * 2, 3.6, '#fff'); },
    function (c, m) { body(c, '#22406e', '#fff'); P(c, 'M0 34 l-5 5 l5 16 l5 -16Z', '#e8483f'); head(c, '#c98a5c'); face(c, m); P(c, 'M-15 9 C-10 2 -3 4 0 7 C3 4 10 2 15 9 C8 12 3 11 0 9 C-3 11 -8 12 -15 9Z', '#2b1d18'); O(c, 0, -27, 34, 6, '#17233c'); P(c, 'M-22 -27 C-24 -50 24 -50 22 -27Z', '#22406e'); P(c, 'M-22 -31 Q0 -26 22 -31', null, '#e8483f', 5); },
    function (c, m) { body(c, '#ff8a3c'); P(c, 'M-42 60 C-44 30 -28 20 -20 21 V60Z M42 60 C44 30 28 20 20 21 V60Z', '#ffd23f'); head(c, '#ffe0c4'); P(c, 'M-24 -18 C-22 -30 20 -32 25 -16 C10 -24 -8 -24 -24 -18Z', '#b8552c'); face(c, m); P(c, 'M-28 -20 C-28 -50 28 -50 28 -20Z', '#3fa0e8'); P(c, 'M-30 -22 Q0 -34 46 -20 Q44 -14 34 -16 Q0 -24 -30 -16Z', '#2478c0'); K.disc(c, 0, -43, 4, '#ffd23f'); [[-9, 3], [-14, 1], [9, 3], [14, 1]].forEach(function (f) { K.disc(c, f[0], f[1], 1.3, '#d98a5c'); }); },
    function (c, m) { P(c, 'M-32 -14 C-42 20 -34 40 -30 44 L30 44 C34 40 42 20 32 -14Z', '#2b1d2e'); body(c, '#e8483f'); head(c, '#8c5a3c'); P(c, 'M-30 0 C-36 -46 36 -46 30 0 C26 -20 10 -26 -4 -26 C-16 -24 -26 -16 -30 0Z', '#2b1d2e'); face(c, m); P(c, 'M-26 22 Q0 40 26 22 L28 32 Q0 50 -28 32Z', '#ffd23f'); P(c, 'M8 34 L14 60 L28 56 L20 32Z', '#ffd23f'); both(function (s) { K.disc(c, s * 29, 7, 4, '#ffd23f'); }); },
    function (c, m) { body(c, '#4f8a4c'); P(c, 'M-18 24 V60 M18 24 V60', null, '#8c5a34', 8); head(c, '#f5c49a'); P(c, 'M-27 0 C-30 28 -14 32 0 32 C14 32 30 28 27 0 C22 10 14 4 0 5 C-14 4 -22 10 -27 0Z', '#c9682c'); face(c, m); O(c, 0, -25, 42, 8, '#a8874c'); P(c, 'M-24 -26 C-22 -52 22 -52 24 -26Z', '#c9a564'); P(c, 'M-24 -30 Q0 -24 24 -30', null, '#6b4a24', 5); P(c, 'M20 -40 L32 -58 L28 -38Z', '#e8483f'); },
    function (c, m) { body(c, '#2b2b38', '#e8eef8'); head(c, '#ffe0c8'); P(c, 'M-27 -10 L-30 -28 L-12 -30 L-10 -56 L0 -34 L8 -58 L12 -32 L30 -30 L27 -10 C20 -24 -20 -24 -27 -10Z', '#e83f9a'); face(c, m); K.disc(c, -28, 5, 3.4, '#ffd23f'); K.disc(c, 0, 3, 1.8, '#c4d0e4'); R(c, -14, 26, 28, 6, 3, '#6d7690'); [-9, 0, 9].forEach(function (x) { P(c, 'M' + (x - 3) + ' 27 l3 -7 l3 7Z', '#dfe6f4'); }); },
    function (c, m) { P(c, 'M-34 4 C-44 -50 44 -50 34 4 C44 20 34 32 26 30 L-26 30 C-34 32 -44 20 -34 4Z', '#f5c04a'); body(c, '#3fb6b0', '#fff'); head(c, '#ffd9bc'); P(c, 'M-28 -8 C-30 -44 30 -44 28 -8 C18 -14 10 -28 4 -30 C-4 -20 -20 -16 -28 -8Z', '#f5c04a'); face(c, m); O(c, 0, -31, 32, 5, '#c93a4a'); P(c, 'M-18 -32 C-20 -52 22 -54 20 -32Z', '#e8483f'); P(c, 'M18 -40 C30 -52 40 -44 34 -36Z', '#fff'); },
    function (c, m) { body(c, '#6d7690', '#fff'); P(c, 'M0 32 l-13 -7 v14Z M0 32 l13 -7 v14Z', '#2f8f5a'); head(c, '#a86a44'); both(function (s) { P(c, 'M' + s * 27 + ' -20 Q' + s * 36 + ' -10 ' + s * 28 + ' 2Z', '#e6e9f2'); }); face(c, m); P(c, 'M-12 8 Q0 2 12 8 L14 12 Q0 7 -14 12Z', '#e6e9f2'); c.strokeStyle = '#ffd23f'; c.lineWidth = 2.6; c.beginPath(); c.arc(12, -6, 9.5, 0, 7); c.stroke(); P(c, 'M21 -2 Q26 14 22 24', null, '#ffd23f', 1.8); R(c, -20, -62, 40, 32, 4, '#26262f'); R(c, -20, -40, 40, 7, 0, '#8f2f3c'); O(c, 0, -30, 32, 5.5, '#26262f'); },
    function (c, m) { both(function (s) { P(c, 'M' + s * 26 + ' -10 C' + s * 46 + ' 0 ' + s * 42 + ' 24 ' + s * 34 + ' 34', null, '#6b3a1c', 13); K.disc(c, s * 35, 16, 5, '#ff7db8'); }); body(c, '#ff7db8', '#fff'); head(c, '#d99a6c'); P(c, 'M-28 -4 C-32 -44 32 -44 28 -4 C22 -22 8 -28 0 -34 C-8 -28 -22 -22 -28 -4Z', '#6b3a1c'); face(c, m); P(c, 'M0 -38 C-18 -54 -22 -34 0 -38 C18 -54 22 -34 0 -38', '#ffd23f'); },
    function (c, m) { body(c, '#d9c49a'); P(c, 'M-26 24 L-6 60 M26 24 L6 60', null, '#a8874c', 4); head(c, '#ffdcc0'); P(c, 'M-30 -4 C-34 -20 -28 -30 -24 -30 L24 -30 C28 -30 34 -20 30 -4 C28 -14 24 -20 20 -22 L-20 -22 C-24 -20 -28 -14 -30 -4Z', '#33333f'); face(c, m); O(c, 0, -28, 44, 6, '#7d6a4a'); P(c, 'M-25 -28 C-25 -54 -10 -52 0 -47 C10 -52 25 -54 25 -28Z', '#a08a60'); P(c, 'M-25 -32 Q0 -27 25 -32', null, '#33241f', 5); }
  ];
  root.Things = { mains: MAINS, sides: SIDES, plate: plate, cup: cup, pan: pan, boat: boat, urn: urn, folk: FOLK, P: P, R: R, O: O, lin: lin, both: both, at: at, INK: INK };
})(window);
