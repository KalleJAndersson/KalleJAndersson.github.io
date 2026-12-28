/* critters.js: animal heads with a dark outline, for games drawn with artkit.js (brassdismissed, pizzalanded,
 * molesindisguise). Load after artkit.js.
 *
 *   Critters.head(c, 'fox', mood)     draws a head around 0, 0, about 90 wide and 84 high, in a 110 x 110 box
 *                                     mood: '' (happy), 'shout', 'wow', 'sad', 'sleep', 'cross', 'dizzy'
 *   Critters.eyes(c, x, y, mood, r)   only the eyes, x from the middle
 *   Critters.KINDS                    the names: bear cat dog duck elephant fox frog hedgehog lion mole mouse owl panda pig rabbit raccoon sheep
 *
 * Use them inside Art.unit() so that each is drawn once and then only copied. */
(function (root) {
  'use strict';
  var A = root.Art, P = A.P, O = A.O, D = A.D, both = A.both, INK = '#2a1c3a';
  function line(c, d, fill, w) { P(c, d, fill, INK, w || 5); }
  function ball(c, x, y, rx, ry, fill, rot, w) { O(c, x, y, rx + (w || 2.5), ry + (w || 2.5), INK, rot); O(c, x, y, rx - 0.5, ry - 0.5, fill, rot); }
  function face(c, fill, dark, rx, ry) { ball(c, 0, 4, rx || 38, ry || 34, fill); c.save(); c.beginPath(); c.ellipse(0, 4, (rx || 38) - 1, (ry || 34) - 1, 0, 0, 7); c.clip(); P(c, 'M-60 50 V24 Q0 58 60 24 V50Z', dark || 'rgba(40,10,60,.13)'); O(c, -12, -22, 17, 7, 'rgba(255,255,255,.3)', -0.35); c.restore(); }
  function cheeks(c, y) { both(function (s) { O(c, s * 27, y || 15, 6.5, 4.2, 'rgba(255,90,110,.42)'); }); }
  function eyes(c, x, y, mood, r) {
    r = r || 5.4;
    both(function (s) {
      if (mood === 'sleep') P(c, 'M' + (s * x - 6) + ' ' + y + ' q6 6 12 0', null, INK, 3.6);
      else if (mood === 'dizzy') P(c, 'M' + (s * x - 5) + ' ' + (y - 5) + ' l10 10 m0 -10 l-10 10', null, INK, 3.8);
      else { var k = mood === 'wow' ? 1.35 : 1; if (mood === 'wow') { D(c, s * x, y, r * 1.9, INK); D(c, s * x, y, r * 1.5, '#fff'); k = 0.8; } O(c, s * x, y, r * k, r * 1.16 * k, INK); D(c, s * x - r * 0.32, y - r * 0.42, r * 0.38 * k, '#fff'); if (mood === 'cross') P(c, 'M' + s * (x + 9) + ' ' + (y - 13) + ' L' + s * (x - 7) + ' ' + (y - 7), null, INK, 4.4); if (mood === 'sad') P(c, 'M' + s * (x + 8) + ' ' + (y - 8) + ' L' + s * (x - 5) + ' ' + (y - 13), null, INK, 3.6); }
    });
  }
  function nose(c, y, w, col) { P(c, 'M' + -w + ' ' + (y - w * 0.5) + ' Q0 ' + (y - w) + ' ' + w + ' ' + (y - w * 0.5) + ' Q' + w * 0.7 + ' ' + (y + w * 0.6) + ' 0 ' + (y + w * 0.7) + ' Q' + -w * 0.7 + ' ' + (y + w * 0.6) + ' ' + -w + ' ' + (y - w * 0.5) + 'Z', col || INK); O(c, -w * 0.3, y - w * 0.4, w * 0.32, w * 0.18, 'rgba(255,255,255,.6)'); }
  function mouth(c, y, mood) {
    if (mood === 'shout' || mood === 'wow') { O(c, 0, y + 5, mood === 'wow' ? 5 : 9, 8, INK); O(c, 0, y + 9, mood === 'wow' ? 3 : 6, 3.6, '#ff6f80'); }
    else if (mood === 'sad' || mood === 'cross' || mood === 'dizzy') P(c, 'M-8 ' + (y + 6) + ' q8 -7 16 0', null, INK, 3.4);
    else P(c, 'M-9 ' + y + ' q4.5 6 9 0 q4.5 6 9 0', null, INK, 3.2);
  }
  function round(c, fill, inner, x, y, r) { both(function (s) { ball(c, s * x, y, r, r, fill); D(c, s * x, y + 1, r * 0.55, inner); }); }
  function pointed(c, fill, inner) { both(function (s) { line(c, 'M' + s * 36 + ' -4 L' + s * 34 + ' -44 Q' + s * 16 + ' -38 ' + s * 6 + ' -24Z', fill); P(c, 'M' + s * 30 + ' -16 L' + s * 29 + ' -34 Q' + s * 20 + ' -30 ' + s * 15 + ' -23Z', inner); }); }

  var K = {
    bear: function (c, m) { round(c, '#a8683c', '#e6b184', 28, -24, 13); face(c, '#b97848'); O(c, 0, 18, 17, 13, '#f3d2a8'); nose(c, 12, 7); mouth(c, 20, m); eyes(c, 17, 0, m); cheeks(c); },
    cat: function (c, m) { pointed(c, '#f2963e', '#ffc9b0'); face(c, '#f7a850'); P(c, 'M-8 -28 V-17 M0 -30 V-14 M8 -28 V-17 M-37 2 H-28 M-36 11 H-28 M37 2 H28 M36 11 H28', null, '#cf6f1e', 4); O(c, -7, 17, 10, 8, '#fff3e2'); O(c, 7, 17, 10, 8, '#fff3e2'); nose(c, 11, 5, '#e8627a'); mouth(c, 18, m); eyes(c, 17, 0, m); P(c, 'M-24 16 L-44 12 M-24 20 L-43 23 M24 16 L44 12 M24 20 L43 23', null, INK, 2.2); },
    dog: function (c, m) { face(c, '#f0c790'); P(c, 'M4 -29 Q30 -26 33 -4 Q26 14 12 8 Q2 -8 4 -29Z', '#fff3df'); both(function (s) { line(c, 'M' + s * 22 + ' -28 Q' + s * 50 + ' -34 ' + s * 48 + ' 4 Q' + s * 46 + ' 24 ' + s * 34 + ' 18 Q' + s * 28 + ' -4 ' + s * 22 + ' -28Z', '#8f5530'); }); O(c, 0, 19, 17, 13, '#fff6e8'); nose(c, 12, 8); mouth(c, 21, m); eyes(c, 15, -1, m); },
    duck: function (c, m) { line(c, 'M-4 -28 Q-14 -48 0 -44 Q6 -54 12 -42 Q18 -36 6 -28Z', '#ffd23f'); face(c, '#ffdc4e', 'rgba(230,120,0,.2)'); eyes(c, 18, -3, m); if (m === 'shout' || m === 'wow') { line(c, 'M-20 10 Q0 -4 20 10 Q14 30 0 32 Q-14 30 -20 10Z', '#ff9330', 4); O(c, 0, 18, 11, 7, '#8a2a30'); } else { line(c, 'M-21 13 Q0 -2 21 13 Q10 24 0 24 Q-10 24 -21 13Z', '#ff9330', 4); P(c, 'M-17 13 Q0 19 17 13', null, INK, 2.6); } cheeks(c, 10); },
    elephant: function (c, m) { both(function (s) { line(c, 'M' + s * 22 + ' -20 Q' + s * 54 + ' -38 ' + s * 54 + ' 0 Q' + s * 52 + ' 30 ' + s * 26 + ' 20Z', '#8fa6d6'); P(c, 'M' + s * 28 + ' -12 Q' + s * 46 + ' -22 ' + s * 46 + ' 0 Q' + s * 44 + ' 18 ' + s * 28 + ' 12Z', '#f6b8cc'); }); face(c, '#a4b9e4', 0, 32, 32); line(c, 'M-9 6 Q-10 30 -4 38 Q4 48 14 40 Q18 34 12 32 Q6 34 7 24 L9 6Z', '#a4b9e4', 4.4); P(c, 'M-5 18 h10 M-5 26 h9', null, '#7f95c6', 2.6); O(c, 0, 5, 9, 5, '#a4b9e4'); eyes(c, 17, -2, m); cheeks(c, 12); if (m === 'shout' || m === 'wow' || m === 'sad') O(c, -17, 25, 6, 6, INK); },
    fox: function (c, m) { pointed(c, '#f07b2c', '#5a2b1c'); face(c, '#f58a35'); c.save(); c.beginPath(); c.ellipse(0, 4, 37.5, 33.5, 0, 0, 7); c.clip(); P(c, 'M-44 8 Q-18 2 0 18 Q18 2 44 8 V50 H-44Z', '#fff4e4'); c.restore(); nose(c, 17, 7); mouth(c, 24, m); eyes(c, 18, 0, m); },
    frog: function (c, m) { both(function (s) { ball(c, s * 20, -24, 14, 14, '#66c556'); }); face(c, '#74cf62', 0, 42, 31); P(c, 'M-24 12 Q0 32 24 12', null, INK, 4); if (m === 'shout' || m === 'wow') O(c, 0, 20, 14, 9, '#8a2a40'); both(function (s) { if (m === 'sleep' || m === 'dizzy') return; D(c, s * 20, -24, 10, '#fff'); }); eyes(c, 20, -24, m === 'wow' ? '' : m, 5.6); both(function (s) { D(c, s * 4, 2, 1.8, '#2f7a3a'); }); cheeks(c, 10); },
    hedgehog: function (c, m) { var d = 'M', i; for (i = 0; i < 30; i++) { var a = i * 0.2094, r = i % 2 ? 37 : 47; d += (i ? 'L' : '') + Math.cos(a) * r * 1.02 + ' ' + (Math.sin(a) * r * 0.92 - 2); } line(c, d + 'Z', '#7a5038'); c.save(); O(c, 0, 10, 31, 27, INK); O(c, 0, 10, 28.6, 24.6, '#f6d5aa'); c.restore(); nose(c, 13, 7); mouth(c, 20, m); eyes(c, 13, 2, m); cheeks(c, 16); },
    lion: function (c, m) { for (var i = 0; i < 14; i++) ball(c, Math.cos(i * 0.4488) * 34, 3 + Math.sin(i * 0.4488) * 32, 12, 12, i % 2 ? '#c2621f' : '#d9782a'); O(c, 0, 4, 33, 31, INK); O(c, 0, 4, 30.5, 28.5, '#ffcb5c'); O(c, 0, 17, 15, 11, '#fff0cf'); nose(c, 11, 7, '#8a3a1c'); mouth(c, 19, m); eyes(c, 14, -2, m); cheeks(c, 13); },
    mole: function (c, m) { face(c, '#6d5a86', 0, 37, 35); O(c, 0, 18, 22, 14, '#a08cb8'); both(function (s) { if (m === 'dizzy' || m === 'sleep' || m === 'wow') return; P(c, 'M' + (s * 14 - 4.6) + ' -3 q4.6 -6 9.2 0', null, INK, 3.4); }); if (m === 'dizzy' || m === 'sleep' || m === 'wow') eyes(c, 14, -3, m, 4.4); ball(c, 0, 9, 11, 8.5, '#ff7fa0'); O(c, -4, 6, 4, 2, 'rgba(255,255,255,.75)', -0.3); if (m === 'shout' || m === 'wow') { O(c, 0, 26, 7, 5, INK); } else P(c, 'M-8 23 q8 6 16 0', null, INK, 3); P(c, 'M-4 24 h3.6 v5 h-3.6Z M0.6 24 h3.6 v5 h-3.6Z', '#fff', INK, 1.4); P(c, 'M-22 15 L-42 10 M-22 20 L-42 24 M22 15 L42 10 M22 20 L42 24', null, INK, 2.2); },
    mouse: function (c, m) { round(c, '#b9a7c4', '#ffc2d2', 27, -22, 18); face(c, '#d2c3dc', 0, 33, 30); nose(c, 14, 6, '#ff6f91'); mouth(c, 21, m); eyes(c, 14, 2, m); P(c, 'M-20 17 L-40 13 M-20 21 L-39 25 M20 17 L40 13 M20 21 L39 25', null, INK, 2); cheeks(c, 13); },
    owl: function (c, m) { both(function (s) { line(c, 'M' + s * 36 + ' -2 L' + s * 36 + ' -42 Q' + s * 18 + ' -36 ' + s * 6 + ' -26Z', '#80583a'); }); face(c, '#9a6d48', 0, 38, 35); both(function (s) { D(c, s * 15, 0, 17.5, INK); D(c, s * 15, 0, 15.4, '#fff3dc'); }); if (m !== 'sleep' && m !== 'dizzy') both(function (s) { D(c, s * 15, 0, 10, '#ffb930'); }); eyes(c, 15, 0, m === 'wow' ? '' : m, 6); line(c, 'M-6 9 H6 L0 21Z', '#ff9330', 3.4); if (m === 'shout') O(c, 0, 25, 5, 4, INK); },
    panda: function (c, m) { round(c, '#3a3344', '#3a3344', 27, -25, 13); face(c, '#fbfaf6'); both(function (s) { O(c, s * 17, 1, 11, 13, '#3a3344', s * -0.5); if (m !== 'sleep' && m !== 'dizzy') D(c, s * 16, 0, 6.6, '#fff'); }); if (m === 'sleep' || m === 'dizzy') both(function (s) { P(c, 'M' + (s * 16 - 6) + ' 0 q6 6 12 0', null, '#fff', 3.4); }); else eyes(c, 16, 0, m === 'wow' ? '' : m, 4.6); nose(c, 13, 6); mouth(c, 20, m); },
    pig: function (c, m) { both(function (s) { line(c, 'M' + s * 34 + ' -8 L' + s * 36 + ' -38 Q' + s * 16 + ' -36 ' + s * 8 + ' -24Z', '#f58fae'); }); face(c, '#ffb0c6'); ball(c, 0, 13, 15, 11, '#f98bab'); both(function (s) { O(c, s * 5.5, 13, 3, 4.6, '#9c3158'); }); eyes(c, 19, -3, m); if (m === 'shout' || m === 'wow') O(c, 0, 31, 7, 4.6, INK); else P(c, 'M-7 29 q7 5 14 0', null, INK, 3.2); cheeks(c, 13); },
    rabbit: function (c, m) { both(function (s) { ball(c, s * 14, -40, 9, 21, '#f7f0f8', s * 0.14); O(c, s * 14, -38, 4.6, 15, '#ffb0c4', s * 0.14); }); face(c, '#fdf8fd', 0, 35, 31); nose(c, 11, 5, '#ff7f9c'); P(c, 'M-4 21 h8 v7 h-8Z', '#fff', INK, 2); mouth(c, 17, m); eyes(c, 16, 0, m); cheeks(c, 13); },
    raccoon: function (c, m) { pointed(c, '#8b93a8', '#4a4660'); face(c, '#a9b1c4'); P(c, 'M-37 4 Q-30 -12 -10 -5 Q0 -1 10 -5 Q30 -12 37 4 Q32 16 14 13 Q0 7 -14 13 Q-32 16 -37 4Z', '#4a4660'); O(c, 0, 20, 15, 12, '#fff'); both(function (s) { D(c, s * 16, 2, 7, '#fff'); }); nose(c, 13, 7); mouth(c, 21, m); eyes(c, 16, 2, m === 'wow' ? '' : m, 4.6); },
    sheep: function (c, m) { both(function (s) { ball(c, s * 37, 4, 11, 6, '#5b4a5c', s * 0.4); }); for (var i = 0; i < 11; i++) ball(c, Math.cos(i * 0.5712 + 0.2) * 27, -4 + Math.sin(i * 0.5712 + 0.2) * 25, 12, 12, '#fff8ea'); O(c, 0, -4, 27, 25, '#fff8ea'); O(c, 0, 10, 25.5, 27.5, INK); O(c, 0, 10, 23, 25, '#f3cfb0'); [[-12, -18], [0, -22], [12, -18]].forEach(function (q) { D(c, q[0], q[1], 9, '#fff8ea'); }); nose(c, 17, 5.5, '#c05a6a'); mouth(c, 23, m); eyes(c, 11, 4, m, 4.8); }
  };
  root.Critters = { KINDS: Object.keys(K), head: function (c, kind, mood) { K[kind](c, mood || ''); }, eyes: eyes, mouth: mouth, ball: ball, line: line, INK: INK };
})(window);
