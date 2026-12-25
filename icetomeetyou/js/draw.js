/* Ice to Meet You: how everything looks. Pictures are made once in code and then copied. */
(function (root) {
  'use strict';
  var A = root.Art, K = root.PlayKit, P = A.P, D = A.D, O = A.O, R = A.R, rnd = A.rnd, lin = A.lin, both = A.both, INK = '#26324f';

  function glow(size, rgb, a) { return K.pic('gl' + rgb + a + Math.round(size), size, size, function (c) { var g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2); g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); c.fillStyle = g; c.fillRect(0, 0, size, size); }, 1); }
  function eyes(c, y, gap, mood, r) { both(function (s) { var x = s * gap; if (mood === 'cold') P(c, 'M' + (x - r) + ' ' + y + ' q' + r + ' ' + r + ' ' + r * 2 + ' 0', null, INK, 3); else if (mood === 'joy') P(c, 'M' + (x - r) + ' ' + (y + 2) + ' q' + r + ' ' + -r * 1.6 + ' ' + r * 2 + ' 0', null, INK, 3.6); else { D(c, x, y, r, INK); D(c, x - r * 0.3, y - r * 0.35, r * 0.36, '#fff'); } O(c, s * (gap + 7), y + 9, 5.5, 3.4, 'rgba(255,110,130,.45)'); }); }
  // An animal around 0, 0, about 90 high. mood: 'cold' (frozen), 'ok', 'joy'
  var BODY = {
    chick: function (c, m) {
      both(function (s) { O(c, s * 11, 40, 11, 5.5, '#ffa02e'); if (m === 'joy') P(c, 'M' + s * 24 + ' 8 Q' + s * 46 + ' -4 ' + s * 44 + ' -22 Q' + s * 30 + ' -16 ' + s * 20 + ' -4Z', '#5f6f96'); else P(c, 'M' + s * 24 + ' -2 Q' + s * 38 + ' 14 ' + s * 30 + ' 28 Q' + s * 22 + ' 20 ' + s * 20 + ' 8Z', '#5f6f96'); });
      O(c, 0, 8, 30, 33, lin(c, -24, 40, '#8fa0c8', '#6f80ab')); O(c, 0, 16, 21, 23, '#fff'); O(c, 0, -20, 27, 24, '#3c4a72'); both(function (s) { O(c, s * 10, -16, 13, 14, '#fff'); }); eyes(c, -18, 10, m, 5); P(c, 'M-7 -10 Q0 -15 7 -10 Q0 0 -7 -10Z', '#ffa02e'); P(c, 'M-6 -43 q2 -10 6 -3 q4 -9 6 3', null, '#3c4a72', 4);
    },
    fox: function (c, m) {
      P(c, 'M18 34 Q56 36 46 0 Q42 -10 34 -4 Q36 16 16 22Z', lin(c, -8, 36, '#fff', '#c9dcf2')); O(c, 0, 24, 22, 19, lin(c, 4, 44, '#fff', '#d5e4f5')); both(function (s) { O(c, s * 10, 41, 8, 5, '#fff'); P(c, 'M' + s * 9 + ' -30 L' + s * 27 + ' -50 Q' + s * 34 + ' -30 ' + s * 29 + ' -14Z', '#e6f0fb'); P(c, 'M' + s * 16 + ' -30 L' + s * 25 + ' -41 Q' + s * 28 + ' -30 ' + s * 25 + ' -20Z', '#ffb3c0'); });
      P(c, 'M-34 -14 Q-30 -36 0 -36 Q30 -36 34 -14 Q26 0 12 8 Q0 18 -12 8 Q-26 0 -34 -14Z', lin(c, -36, 14, '#fff', '#dce9f8')); eyes(c, -14, 14, m, 5); O(c, 0, 5, 5.5, 4, INK); if (m === 'joy') P(c, 'M-6 10 Q0 18 6 10', '#e0566f');
    },
    hare: function (c, m) {
      both(function (s) { c.save(); c.translate(s * 11, -28); c.rotate(s * (m === 'joy' ? 0.35 : m === 'cold' ? 0.62 : 0.12)); O(c, 0, -15, 9, 23, '#fff'); O(c, 0, -13, 4.6, 16, '#ffb3c0'); O(c, 0, -34, 5, 4, '#5a678c'); c.restore(); });
      O(c, 0, 22, 24, 21, lin(c, 0, 43, '#fff', '#dbe5f3')); both(function (s) { O(c, s * 13, 40, 12, 6, '#fff'); if (m === 'joy') O(c, s * 27, 6, 6, 11, '#fff', s * 0.7); }); O(c, 0, -12, 28, 24, lin(c, -36, 12, '#fff', '#e8f0fa')); eyes(c, -14, 12, m, 5); O(c, 0, -5, 4, 3, '#ff7f9a'); P(c, 'M-5 1 q2.5 3 5 0 q2.5 3 5 0', null, INK, 2.4); if (m !== 'cold') R(c, -4, 3, 8, 7, 2, '#fff');
      P(c, 'M-22 10 Q0 22 22 10', null, '#3fb5c9', 7); P(c, 'M12 13 l6 16', null, '#3fb5c9', 7);
    },
    seal: function (c, m) {
      P(c, 'M20 30 Q44 34 50 16 Q40 14 34 18 Q38 8 30 6 Q22 16 16 20Z', '#8fa3bd'); O(c, 0, 16, 31, 28, lin(c, -10, 44, '#c6d4e4', '#93a7c0')); O(c, 0, 24, 20, 19, '#edf4fb'); both(function (s) { P(c, m === 'joy' ? 'M' + s * 24 + ' 14 Q' + s * 46 + ' 8 ' + s * 45 + ' -8 Q' + s * 30 + ' -6 ' + s * 20 + ' 4Z' : 'M' + s * 24 + ' 16 Q' + s * 42 + ' 28 ' + s * 36 + ' 40 Q' + s * 24 + ' 38 ' + s * 18 + ' 26Z', '#8fa3bd'); });
      O(c, 0, -14, 29, 25, lin(c, -38, 10, '#d3dfec', '#a9bbd0')); [[-14, -31], [2, -35], [14, -29]].forEach(function (d) { O(c, d[0], d[1], 4, 2.8, 'rgba(90,110,145,.4)'); }); eyes(c, -16, 12, m, 5.6); both(function (s) { O(c, s * 6.5, -2, 8, 6.5, '#f7fbff'); P(c, 'M' + s * 11 + ' -3 l' + s * 17 + ' -3 M' + s * 11 + ' 0 l' + s * 16 + ' 3', null, 'rgba(60,80,115,.55)', 1.7); }); O(c, 0, -7, 5, 3.8, INK); if (m === 'joy') P(c, 'M-5 4 Q0 12 5 4', '#e0566f');
    }
  };
  function animal(kind, mood, size) { return A.sticker('an' + kind + mood, size, function (c) { c.scale(0.92, 0.92); BODY[kind](c, mood); }, '#fff'); }

  // ---------- blocks: 100 x 100, a hair of space between ----------
  function chip(c, d, C, w) { P(c, d, null, C, w); }
  function block(kind, worn, u) {
    return A.unit('bl' + kind + worn, 104, 104, u, function (c) {
      var i; c.translate(-50, -50);
      if (kind === 'snow') {
        R(c, 3, 5, 94, 92, 20, '#9fc3e6'); R(c, 3, 3, 94, 86, 20, lin(c, 0, 90, '#ffffff', '#ddeefc')); O(c, 26, 18, 14, 7, '#fff', -0.3); for (i = 0; i < 6; i++) O(c, 18 + rnd(i) * 64, 28 + rnd(i + 5) * 48, 5 + rnd(i) * 5, 3 + rnd(i) * 2, 'rgba(150,190,230,.32)'); return;
      }
      if (kind === 'box') {
        R(c, 4, 6, 92, 90, 12, '#8d2f4e'); R(c, 4, 4, 92, 85, 12, lin(c, 0, 90, '#ff7a7a', '#e23c5c')); c.fillStyle = '#ffd34d'; c.fillRect(42, 4, 16, 85); c.fillRect(4, 40, 92, 15); P(c, 'M50 47 Q24 20 20 40 Q18 56 50 47 Q82 56 80 40 Q76 20 50 47Z', '#ffe58a', '#d98a08', 3); [[22, 20], [78, 22], [24, 74], [78, 72]].forEach(function (s) { P(c, 'M' + s[0] + ' ' + (s[1] - 8) + ' l2.4 5.6 l5.6 2.4 l-5.6 2.4 l-2.4 5.6 l-2.4 -5.6 l-5.6 -2.4 l5.6 -2.4Z', '#fff'); }); return;
      }
      var full = kind === 'ice'; R(c, 3, 4, 94, 93, 16, full ? '#2f8fc4' : '#4aa9d6'); R(c, 3, 3, 94, 88, 16, full ? lin(c, 0, 92, '#a6ecff', '#58c3ee', '#3aa0dc') : lin(c, 0, 92, '#6cc4f2', '#3f9fe0', '#2f7fca'));
      if (!full) { c.save(); c.translate(50, 54); c.scale(0.86, 0.86); BODY[kind](c, 'cold'); c.restore(); c.globalAlpha = 0.16; R(c, 3, 3, 94, 88, 16, '#5fc8f5'); c.globalAlpha = 1; }
      P(c, 'M14 40 L40 12 H58 L14 58Z M14 72 L72 12 H80 L16 80Z', 'rgba(255,255,255,' + (full ? 0.4 : 0.3) + ')'); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 4; K.box(c, 6, 6, 88, 82, 13); c.stroke();
      if (worn) { chip(c, 'M52 4 L44 26 L60 42 L46 60 L54 90 M60 42 L84 50 M46 60 L18 66 M44 26 L24 22', '#fff', 5); chip(c, 'M52 4 L44 26 L60 42 L46 60 L54 90 M60 42 L84 50 M46 60 L18 66', 'rgba(30,100,160,.55)', 2); }
      if (!full) { P(c, 'M8 14 Q8 6 18 6 H82 Q92 6 92 14 Q84 22 76 14 Q68 26 58 15 Q48 24 40 14 Q30 24 22 15 Q14 22 8 14Z', '#fff'); }
    });
  }
  function ball(size, hot) { return A.unit('ball' + hot, 100, 100, size, function (c) { D(c, 0, 0, 46, hot ? '#ff8a1f' : '#8fb4da'); D(c, -2, -3, 42, hot ? lin(c, -45, 40, '#fff3a8', '#ffb52e') : lin(c, -45, 40, '#ffffff', '#dcebfa')); O(c, -14, -18, 13, 9, '#fff', -0.6); if (!hot) [[14, 8], [-8, 18], [18, -14]].forEach(function (d) { O(c, d[0], d[1], 6, 4, 'rgba(140,175,215,.35)'); }); }); }
  // The rubber boat, `wide` blocks at u; the middle of its upper edge is at 0, 0 of the picture.
  function boat(wide, u) {
    wide = Math.round(wide * 20) / 20; var W = wide * u + 20, H = u * 1.3;
    return K.pic('boat' + wide + '@' + Math.round(u), W, H, function (c) {
      var x = 10, w = wide * u, r = u * 0.25; R(c, x + r * 0.5, r, w - r, u * 0.62, r, '#a8283f'); P(c, 'M' + (x + 2) + ' ' + r * 1.4 + ' H' + (x + w - 2) + ' Q' + (x + w - u * 0.1) + ' ' + u * 0.86 + ' ' + (x + w - u * 0.45) + ' ' + u * 0.9 + ' H' + (x + u * 0.45) + ' Q' + (x + u * 0.1) + ' ' + u * 0.86 + ' ' + (x + 2) + ' ' + r * 1.4 + 'Z', lin(c, 0, u, '#ff5a5f', '#d8344f'));
      R(c, x, 0, w, r * 2, r, lin(c, 0, r * 2, '#ff9a8f', '#ff5a5f')); R(c, x + r, r * 0.35, w - r * 2, r * 0.45, r * 0.22, 'rgba(255,255,255,.65)'); c.fillStyle = '#ffe9b0'; c.fillRect(x + u * 0.3, u * 0.62, w - u * 0.6, u * 0.09);
      for (var i = 0; i < 3; i++) { D(c, x + w * (0.25 + i * 0.25), u * 0.62, u * 0.07, '#fff'); }
    });
  }
  // ---------- behind everything ----------
  function berg(c, x, y, s, i) { P(c, 'M' + (x - s) + ' ' + y + ' L' + (x - s * 0.72) + ' ' + (y - s * 0.5) + ' L' + (x - s * 0.35) + ' ' + (y - s * 0.62) + ' L' + (x - s * 0.1) + ' ' + (y - s * (1 + rnd(i) * 0.3)) + ' L' + (x + s * 0.3) + ' ' + (y - s * 0.7) + ' L' + (x + s * 0.55) + ' ' + (y - s * 0.75) + ' L' + (x + s) + ' ' + y + 'Z', lin(c, y - s, y, '#ffffff', '#c9e2f7')); P(c, 'M' + (x - s * 0.1) + ' ' + (y - s * (1 + rnd(i) * 0.3)) + ' L' + (x + s * 0.3) + ' ' + (y - s * 0.7) + ' L' + (x + s * 0.55) + ' ' + (y - s * 0.75) + ' L' + (x + s) + ' ' + y + ' H' + (x + s * 0.16) + ' L' + x + ' ' + (y - s * 0.5) + 'Z', 'rgba(120,150,215,.38)'); }
  function sky(w, h, sea, L) {
    return function (c) {
      var i, x, r = Math.min(70, w * 0.16); c.fillStyle = lin(c, 0, sea, '#3b4fae', '#7f78cf', '#f09fc0', '#ffd3b0'); c.fillRect(0, 0, w, h);
      for (i = 0; i < 60; i++) D(c, rnd(i) * w, rnd(i + 90) * sea * 0.45, 0.6 + rnd(i + 5), 'rgba(255,255,255,' + (0.3 + rnd(i + 7) * 0.5) + ')');
      for (i = 0; i < 3; i++) { x = sea * (0.14 + i * 0.1); var g = c.createLinearGradient(0, x - 60, 0, x + 110); g.addColorStop(0, 'rgba(120,255,214,0)'); g.addColorStop(0.55, ['rgba(120,255,214,.36)', 'rgba(150,220,255,.26)', 'rgba(210,150,255,.26)'][i]); g.addColorStop(1, 'rgba(120,255,214,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(-10, x); c.bezierCurveTo(w * 0.3, x - 90, w * 0.6, x + 70, w + 10, x - 40); c.lineTo(w + 10, x + 60); c.bezierCurveTo(w * 0.6, x + 170, w * 0.3, x + 10, -10, x + 100); c.fill(); }
      c.drawImage(glow(r * 7, '255,240,200', 0.8), w * 0.5 - r * 3.5, sea - r * 4, r * 7, r * 7); D(c, w * 0.5, sea - r * 0.3, r, '#fff4d0');
      var n = Math.ceil(w / 110) + 1; for (i = 0; i < n; i++) berg(c, i * 110 + rnd(i + 2) * 40 - 20, sea + 4, 54 + rnd(i + 20) * 46, i);
      if (L.x > 24) both(function (s) {      // a wide window: cliffs of ice stand on both sides
        var e = s < 0 ? L.x : L.x + L.w, room = L.x, n, q, z, low = sea + 70;
        [['#e6f7ff', '#8fcdf0', 0, 18], ['#c4e9fb', '#6fb4e4', 0.24, 26], ['#a3d6f3', '#5a9bd4', 0.5, 30], ['#86bfe8', '#4a82c0', 0.76, 30]].forEach(function (t, m) {      // one jagged step behind the other, darker outwards
          z = e + s * room * t[2]; if (m && room * 0.24 < 40) return; q = 'M' + (z + s * (room + 20)) + ' -10 L' + z + ' -10'; n = 8 + m; for (i = 0; i <= n; i++) q += ' L' + (z + s * (i % 2 ? 6 + rnd(i + m * 9 + s) * t[3] : 0)) + ' ' + low * i / n; P(c, q + ' L' + (z + s * (room + 20)) + ' ' + low + 'Z', lin(c, 0, sea, t[0], t[1]));
          for (i = 0; i < n; i++) { var y0 = low * i / n, y1 = low * (i + 1) / n, d = Math.min(90, room * 0.2) * (0.5 + rnd(i * 3 + m) * 0.5); P(c, 'M' + (z + s * (i % 2 ? 6 + rnd(i + m * 9 + s) * t[3] : 0)) + ' ' + y0 + ' L' + (z + s * (i % 2 ? 0 : 6 + rnd(i + 1 + m * 9 + s) * t[3])) + ' ' + y1 + ' L' + (z + s * (d + 24)) + ' ' + (y0 + (y1 - y0) * 0.45) + 'Z', i % 2 ? 'rgba(255,255,255,.42)' : 'rgba(255,255,255,.16)'); }
        });
      });
    };
  }
  // One band of waves, wide enough to slide sideways.
  function waves(w, h, i) { return K.pic('wave' + i, w + 160, h, function (c) { var d = 'M0 ' + h + ' V14', x; for (x = 0; x < w + 160; x += 40) d += ' q10 ' + -11 + ' 20 0 t20 0'; P(c, d + ' V' + h + 'Z', lin(c, 0, h, ['#4fc1d6', '#2f9fc4', '#2280ae'][i], ['#2f8fbe', '#1f6da3', '#174f86'][i])); P(c, d.replace('M0 ' + h + ' V14', 'M0 14'), null, 'rgba(255,255,255,.55)', 3); for (x = 0; x < 9; x++) R(c, rnd(x + i * 9) * w, 26 + rnd(x + 3) * h * 0.5, 24, 3, 1.5, 'rgba(255,255,255,.22)'); }, 1.5); }
  function flake(size) { return A.unit('flake', 60, 60, size, function (c) { for (var i = 0; i < 6; i++) { c.save(); c.rotate(i * 1.0472); P(c, 'M0 0 V-24 M0 -14 l-7 -7 M0 -14 l7 -7', null, '#fff', 4); c.restore(); } }); }
  root.Draw = { glow: glow, animal: animal, block: block, ball: ball, boat: boat, sky: sky, waves: waves, flake: flake };
})(window);
