/* toons.js: drawn pictures that replace emoji in the games, so they look the same and as good on every phone.
 * Needs scenery.js.
 *
 *   Toons.has('🍌')                         is there a drawing?
 *   Toons.draw(c, '🍌', x, y, size)         on a canvas, centred, size = height in px; falls back to the emoji
 *   Toons.person(c, '👵', x, y, size, o)    a whole person, x, y = the feet. o: { run: 0..1 step, mood, rot, arms }
 *                                         mood: shock, dizzy, sleep, sneeze, strain; also Toons.person(c, 'sneezer', ...)
 *   Toons.el('🍌', 40)                      a <canvas> for the page
 *   Toons.fill(element)                     puts drawings in every [data-toon="🍌"] inside
 *
 * Each drawing is made once per size (rounded up) and then only copied. Things are drawn in a 100 x 100 box around 0, 0. */
(function (root) {
  'use strict';
  var S = root.Scenery, P = S.path, O = S.oval, D = S.disc, R = S.box, L = S.lin, INK = '#2b2350';
  function shine(c, x, y, rx, ry, rot, a) { O(c, x, y, rx, ry, 'rgba(255,255,255,' + (a || 0.6) + ')', rot || 0); }
  function eyes(c, x, y, d, r) { [-1, 1].forEach(function (s) { D(c, x + s * d, y, r, INK); D(c, x + s * d - r * 0.3, y - r * 0.35, r * 0.36, '#fff'); }); }
  function smile(c, x, y, w) { P(c, 'M' + (x - w) + ' ' + y + ' Q' + x + ' ' + (y + w * 1.1) + ' ' + (x + w) + ' ' + y, null, INK, 3); }

  var T = {
    '🍌': function (c) { P(c, 'M-34 -30C-30 14 0 38 40 26Q48 20 42 13C16 16 -6 2 -14 -34Q-24 -46 -34 -30Z', L(c, -40, 34, ['#ffe25a', '#ffd42e', '#e8a51a'])); P(c, 'M-23 -36C-18 -2 6 20 40 20', null, '#d9981a', 3); P(c, 'M-35 -30L-32 -47L-18 -46L-14 -33Z', '#7d6a2a'); P(c, 'M39 27q9 -2 5 -13l-8 3Z', '#5f4a22'); P(c, 'M-16 -18Q-6 2 12 10', null, 'rgba(255,255,255,.7)', 5); },
    '🕳️': function (c) { O(c, 0, 4, 48, 27, '#e9fbff'); O(c, 0, 6, 43, 22, '#5fb6d9'); O(c, 0, 9, 38, 17, '#1c4d78'); O(c, 0, 13, 28, 10, '#123357'); P(c, 'M-46 -8L-34 -20M40 -14L48 -26M-20 28L-28 40M26 26L36 38', null, '#8fd0ec', 4); },
    '🧼': function (c) { O(c, 0, 30, 42, 8, 'rgba(40,30,60,.18)'); R(c, -40, -16, 80, 46, 18, '#e86f9d'); R(c, -40, -22, 80, 44, 18, L(c, -22, 22, ['#ffc4da', '#ff94bb'])); R(c, -24, -11, 48, 22, 10, '#ffd7e7'); shine(c, -22, -15, 11, 3.5, -0.1, 0.9); [[-30, -34, 11], [-10, -40, 7], [30, -32, 13], [44, -12, 7], [12, -34, 5]].forEach(function (b) { D(c, b[0], b[1], b[2], 'rgba(200,240,255,.75)'); shine(c, b[0] - b[2] * 0.3, b[1] - b[2] * 0.35, b[2] * 0.28, b[2] * 0.2, 0, 1); }); },
    '🪵': function (c) { P(c, 'M8 48L-4 -28', null, '#7a4d2a', 10); P(c, 'M6 46L-6 -28', null, '#c98a4b', 6); P(c, 'M-36 -24L30 -34', null, '#6b7687', 9); P(c, 'M-36 -26L30 -36', null, '#a9b4c6', 4); for (var i = 0; i < 6; i++) P(c, 'M' + (-34 + i * 12.6) + ' ' + (-26 - i * 1.6) + ' q-4 -8 0 -16', null, '#6b7687', 4.5); },   // a garden rake: the thing people step on
    '🪨': function (c) { O(c, 2, 30, 44, 9, 'rgba(30,30,50,.22)'); P(c, 'M-42 28Q-46 2 -28 -12Q-20 -34 6 -32Q30 -30 34 -8Q48 6 42 28Q0 40 -42 28Z', L(c, -34, 34, ['#c3c9d6', '#8f97a8', '#676e80'])); P(c, 'M-28 -12Q-20 -34 6 -32L-2 -10L-18 0Z', '#dfe4ee'); P(c, 'M-2 -10L18 -2L34 -8M18 -2L14 20M-18 0L-24 18', null, 'rgba(50,55,75,.35)', 3); },
    '🪑': function (c) { O(c, 0, 44, 32, 5, 'rgba(40,20,10,.2)'); P(c, 'M-22 44L-20 6M22 44L20 6', null, '#7d4a24', 8); R(c, -26, -48, 52, 46, 9, '#a8683a'); R(c, -19, -41, 38, 30, 6, '#e2574c'); shine(c, -9, -34, 7, 3, -0.3, 0.45); R(c, -30, -4, 60, 15, 6, '#c98a4b'); R(c, -27, -7, 54, 9, 4.5, '#ff7a6a'); },
    '🍯': function (c) { O(c, 0, 40, 34, 6, 'rgba(60,30,0,.2)'); P(c, 'M-26 -22C-44 -8 -42 38 -20 40H20C42 38 44 -8 26 -22Z', L(c, -22, 40, ['#ffc64a', '#e0881a'])); P(c, 'M-30 -8Q-20 8 -12 -4Q-4 16 4 -2Q14 10 20 -6Q28 2 31 -8L26 -22H-26Z', '#ffe58a'); R(c, -28, -36, 56, 15, 6, '#8a5a34'); shine(c, -24, 8, 4, 11, 0.15, 0.55); },
    '❄️': function (c) { for (var i = 0; i < 6; i++) { c.save(); c.rotate(i * 1.0472); P(c, 'M0 0V-42M0 -22L-11 -32M0 -22L11 -32M0 -34L-6 -40M0 -34L6 -40', null, '#6cc3ee', 8); P(c, 'M0 0V-42M0 -22L-11 -32M0 -22L11 -32', null, '#eafaff', 3.4); c.restore(); } },
    '💨': function (c) { [[-14, -16, 1], [4, 4, 1.2], [-20, 24, 0.8]].forEach(function (q) { P(c, 'M' + (q[0] - 26) + ' ' + q[1] + ' H' + (q[0] + 26) + ' q14 -2 10 -13 q-6 -9 -14 -2', null, '#7fa9c9', 9); P(c, 'M' + (q[0] - 26) + ' ' + q[1] + ' H' + (q[0] + 26) + ' q14 -2 10 -13 q-6 -9 -14 -2', null, '#fff', 5); }); },
    '💫': function (c) { P(c, 'M-38 8C-30 -16 30 -22 38 -4C40 12 -10 20 -22 12', null, '#ffb52e', 5); [[-30, -12, 13], [30, 8, 11], [4, -24, 10]].forEach(function (q) { star(c, q[0], q[1], q[2], '#ffd447'); }); },
    '⭐': function (c) { star(c, 0, 2, 44, '#e59a12'); star(c, 0, -1, 40, '#ffcf3a'); shine(c, -9, -12, 7, 4, -0.5, 0.7); },

    // ---------- Yeet the Teeth: things ----------
    '🦷': function (c) { P(c, 'M-34 -14Q-34 -40 -10 -36Q0 -33 10 -36Q34 -40 34 -14Q34 4 26 14Q22 40 14 42Q6 42 4 20Q0 12 -4 20Q-6 42 -14 42Q-22 40 -26 14Q-34 4 -34 -14Z', L(c, -38, 42, ['#fff', '#f3f0ff', '#cfd0ec'])); shine(c, -19, -20, 7, 10, 0.3, 1); eyes(c, 0, -8, 11, 4.6); smile(c, 0, 0, 8); O(c, -21, 0, 5, 3, 'rgba(255,110,130,.5)'); O(c, 21, 0, 5, 3, 'rgba(255,110,130,.5)'); },
    '🍕': function (c) { P(c, 'M-42 -28Q0 -48 42 -28L4 44Q0 48 -4 44Z', '#d98a3a'); P(c, 'M-36 -19Q0 -34 36 -19L3 40Q0 43 -3 40Z', '#ffd45e'); P(c, 'M-42 -28Q0 -48 42 -28Q44 -20 36 -17Q0 -33 -36 -17Q-44 -20 -42 -28Z', '#e8a04c'); [[-13, -9, 8], [13, -7, 8], [1, 14, 7]].forEach(function (q) { D(c, q[0], q[1], q[2], '#c93a2e'); shine(c, q[0] - 2, q[1] - 3, 3, 2, 0, 0.4); }); P(c, 'M-2 -18l6 4M12 8l5 -4M-10 8l4 5', null, '#4f9d45', 4); },
    '🐈': function (c) { P(c, 'M26 30C48 30 48 4 36 -2', null, '#e58a36', 9); O(c, 0, 24, 30, 20, '#f2a04c'); P(c, 'M-30 -14L-32 -44L-12 -32ZM30 -14L32 -44L12 -32Z', '#e58a36'); P(c, 'M-26 -24L-27 -36L-18 -30ZM26 -24L27 -36L18 -30Z', '#ffc9b0'); O(c, 0, -10, 32, 27, '#f7ad5a'); P(c, 'M-6 -36V-26M0 -37V-24M6 -36V-26M-31 -8H-22M31 -8H22', null, '#cf7424', 4); O(c, 0, 0, 14, 9, '#fff3e2'); eyes(c, 0, -12, 13, 5); P(c, 'M-3 -4H3L0 0Z', '#e8627a'); P(c, 'M0 0Q-4 7 -8 3M0 0Q4 7 8 3M-18 -2L-34 -5M-18 3L-33 6M18 -2L34 -5M18 3L33 6', null, '#7a4420', 2); O(c, -14, 40, 9, 6, '#fff3e2'); O(c, 14, 40, 9, 6, '#fff3e2'); },
    '🧦': function (c) { P(c, 'M-14 -42H20V8Q22 18 10 26L-14 40Q-34 44 -36 28Q-34 18 -14 8Z', '#e2574c'); P(c, 'M-14 -26H20V-14H-14ZM-14 -4H20V6L-14 8Z', '#fff'); R(c, -17, -46, 40, 14, 5, '#ffcf4a'); P(c, 'M-36 28Q-34 18 -20 11L-12 39Q-34 44 -36 28Z', '#ffcf4a'); shine(c, -7, -4, 3, 12, 0, 0.3); },
    '🥚': function (c) { P(c, 'M0 -42C22 -42 34 -8 34 8C34 30 18 42 0 42C-18 42 -34 30 -34 8C-34 -8 -22 -42 0 -42Z', L(c, -42, 42, ['#fffdf6', '#fff0d8', '#e6c9a0'])); shine(c, -12, -18, 7, 12, 0.4, 1); eyes(c, 0, 4, 11, 4.4); smile(c, 0, 12, 6); O(c, -21, 13, 5, 3, 'rgba(255,110,110,.45)'); O(c, 21, 13, 5, 3, 'rgba(255,110,110,.45)'); },
    '🐟': function (c) { P(c, 'M22 0L46 -24Q50 0 46 24Z', '#2f7fc0'); P(c, 'M-6 -20Q6 -40 22 -30L16 -12Z', '#2f7fc0'); O(c, -6, 2, 38, 25, L(c, -24, 26, ['#7cd0ff', '#3f9ade'])); O(c, -4, 13, 28, 12, '#d9f3ff'); P(c, 'M8 -10q8 10 0 22M18 -8q6 8 0 18', null, 'rgba(255,255,255,.5)', 3); D(c, -24, -3, 8, '#fff'); D(c, -26, -3, 4.5, INK); D(c, -27, -5, 1.6, '#fff'); P(c, 'M-42 9Q-36 14 -30 10', null, INK, 3); },
    '🧻': function (c) { O(c, 0, 34, 32, 8, 'rgba(40,40,70,.16)'); P(c, 'M-30 -26V28Q0 42 30 28V-26Z', L(c, -26, 34, ['#fff', '#e4e8f4'])); P(c, 'M30 -20V44L18 38L10 44V30Q24 32 30 24Z', '#f3f5fc'); O(c, 0, -26, 30, 12, '#fff'); O(c, 0, -26, 12, 5, '#b98a5c'); O(c, 0, -25, 8, 3, '#7a5230'); P(c, 'M-30 -4Q0 10 30 -4M-30 12Q0 26 30 12', null, '#ccd3e6', 2, 1); },
    '🦆': function (c) { P(c, 'M30 4Q46 0 44 -14Q34 -6 24 -8Z', '#f2b92a'); O(c, 6, 18, 36, 23, L(c, -4, 42, ['#ffe45c', '#f7b91c'])); D(c, -14, -16, 22, '#ffe04a'); P(c, 'M2 14Q22 8 30 20Q18 34 2 26Z', '#eda417'); P(c, 'M-34 -16Q-52 -16 -48 -8Q-40 -2 -30 -8Z', '#f07a2a'); D(c, -20, -21, 5, INK); D(c, -21.6, -23, 1.8, '#fff'); shine(c, -10, -30, 7, 3.5, 0.3); },
    '🍩': function (c) { D(c, 0, 3, 40, '#c9843e'); D(c, 0, 0, 40, '#e8ae66'); c.fillStyle = '#ff86b3'; c.beginPath(); for (var i = 0; i <= 24; i++) { var a = i * 0.2618, r = i % 2 ? 37 : 31; c.quadraticCurveTo(Math.cos(a - 0.13) * 40, Math.sin(a - 0.13) * 40 - 2, Math.cos(a) * r, Math.sin(a) * r - 2); } c.fill(); D(c, 0, 1, 13, '#c9843e'); D(c, 0, 4, 11, '#8a5a34'); ['#fff', '#ffe04a', '#6fd3ff', '#9be564'].forEach(function (k, j) { for (var q = 0; q < 3; q++) { var b = j * 1.57 + q * 2.1; c.save(); c.translate(Math.cos(b) * 24, Math.sin(b) * 24 - 2); c.rotate(b * 3); R(c, -4, -1.5, 8, 3.4, 1.7, k); c.restore(); } }); shine(c, -18, -24, 8, 3.6, -0.6); },
    '🎾': function (c) { D(c, 0, 0, 40, L(c, -40, 40, ['#e6ff6a', '#b5dc2a'])); P(c, 'M-26 -30Q-6 0 -26 30M26 -30Q6 0 26 30', null, '#fff', 5.5); shine(c, -8, -26, 9, 4, -0.2); },
    '👟': function (c) { P(c, 'M-40 -20Q-34 -30 -22 -24L-6 -26Q4 -8 26 -4Q44 0 44 18H-42Z', L(c, -28, 18, ['#5fb0f2', '#2f78c8'])); R(c, -44, 14, 90, 16, 8, '#fff'); P(c, 'M-40 23H40', null, '#ff6a5a', 4); P(c, 'M-10 -20L2 -26M-4 -12L8 -19M4 -6L15 -13', null, '#fff', 4.5); P(c, 'M-36 6Q-20 -10 -14 14Z', '#ffcf4a'); },
    '🍪': function (c) { D(c, 0, 3, 40, '#a8662c'); D(c, 0, 0, 40, L(c, -40, 40, ['#f2bd72', '#d18d42'])); [[-16, -16, 7], [14, -20, 6], [20, 8, 8], [-8, 12, 7], [-26, 6, 4], [4, 28, 5], [0, -4, 4]].forEach(function (q) { D(c, q[0], q[1], q[2], '#5a3018'); D(c, q[0] - 1.5, q[1] - 2, q[2] * 0.4, '#8a5230'); }); shine(c, -20, -27, 8, 3.4, -0.6, 0.5); },
    '🪥': function (c) { c.save(); c.rotate(0.6); R(c, -5, -14, 11, 60, 5.5, '#2f9fd0'); R(c, -5, -14, 5, 58, 2.5, '#7fd6f5'); R(c, -5, -46, 11, 34, 5, '#2f9fd0'); R(c, -16, -45, 12, 6, 2, '#fff'); R(c, -16, -38, 12, 6, 2, '#ff8fb5'); R(c, -16, -31, 12, 6, 2, '#fff'); P(c, 'M-18 -46Q-30 -40 -20 -32Q-26 -24 -16 -24V-46Z', '#c9f3ff'); c.restore(); },
    '🐸': function (c) { O(c, 0, 14, 38, 28, L(c, -14, 42, ['#a4e05a', '#4caf45'])); O(c, 0, 28, 24, 13, '#eaf7b8'); [-1, 1].forEach(function (s) { D(c, s * 20, -18, 15, '#6cc24a'); D(c, s * 20, -19, 11, '#fff'); D(c, s * 19, -18, 6.5, INK); D(c, s * 19 + 2, -21, 2.4, '#fff'); O(c, s * 27, 12, 6, 4, 'rgba(255,110,120,.5)'); }); P(c, 'M-18 6Q0 20 18 6', null, '#1c5a35', 4); },
    '🥔': function (c) { P(c, 'M-38 6C-40 -22 -14 -36 8 -32C36 -28 44 0 36 20C28 38 -6 40 -22 32C-34 26 -38 18 -38 6Z', L(c, -34, 38, ['#e6bd84', '#b8834a'])); [[-20, -14], [18, -20], [26, 12], [-6, 28], [-28, 12]].forEach(function (q) { O(c, q[0], q[1], 3.6, 2.2, '#8a5a2c', 0.4); }); eyes(c, 0, 0, 11, 4.4); smile(c, 0, 9, 6); },
    '💍': function (c) { c.lineWidth = 11; c.strokeStyle = '#d9981a'; c.beginPath(); c.arc(0, 16, 24, 0, 6.3); c.stroke(); c.lineWidth = 6; c.strokeStyle = '#ffd95e'; c.beginPath(); c.arc(0, 15, 24, 0, 6.3); c.stroke(); P(c, 'M-22 -32H22L30 -20L0 6L-30 -20Z', '#5cc8f2'); P(c, 'M-22 -32H22L12 -20H-12ZM-12 -20L0 6L-30 -20Z', '#b8f0ff'); P(c, 'M12 -20L0 6L-12 -20Z', '#86dcf8'); },
    '🧸': function (c) { [-1, 1].forEach(function (s) { D(c, s * 24, -32, 11, '#a8683a'); D(c, s * 24, -32, 6, '#e6b184'); O(c, s * 28, 16, 10, 14, '#a8683a', s * -0.5); O(c, s * 17, 38, 12, 10, '#a8683a'); O(c, s * 17, 40, 7, 6, '#e6b184'); }); O(c, 0, 18, 25, 25, '#b97a48'); O(c, 0, 20, 15, 16, '#e6b184'); O(c, 0, -16, 29, 25, '#c48a55'); O(c, 0, -8, 13, 10, '#f3d2a8'); eyes(c, 0, -20, 11, 4); O(c, 0, -12, 4.6, 3.2, '#3a2018'); smile(c, 0, -7, 5); P(c, 'M0 8L-13 2V15ZM0 8L13 2V15Z', '#e2574c'); D(c, 0, 8, 4, '#a8332b'); },
    '🐔': function (c) { P(c, 'M26 6Q46 -8 44 -26Q30 -20 20 -8Z', '#e9e2d6'); O(c, 4, 14, 34, 27, L(c, -10, 40, ['#fff', '#e6dccb'])); D(c, -14, -18, 19, '#fff'); D(c, -20, -38, 7, '#e2453c'); D(c, -11, -41, 8, '#e2453c'); D(c, -2, -36, 6, '#e2453c'); P(c, 'M-32 -20L-48 -13L-31 -9Z', '#f7a92a'); O(c, -29, -2, 5, 8, '#e2453c'); D(c, -20, -21, 4.4, INK); D(c, -21.4, -23, 1.5, '#fff'); P(c, 'M4 10Q24 4 32 18Q18 30 4 22Z', '#d9ccb6'); P(c, 'M-4 38V46M12 38V46', null, '#f08a2a', 5); },
    '👑': function (c) { P(c, 'M-40 26L-44 -22L-20 -2L0 -36L20 -2L44 -22L40 26Z', L(c, -36, 28, ['#ffe57a', '#f2b01c'])); R(c, -41, 20, 82, 15, 5, '#d9901a'); [-44, 0, 44].forEach(function (x, i) { D(c, x, i === 1 ? -38 : -24, 6, '#ffe57a'); }); D(c, 0, 27, 5, '#e2445c'); D(c, -22, 27, 4, '#3f9ade'); D(c, 22, 27, 4, '#3f9ade'); shine(c, -24, 6, 3, 9, -0.2, 0.6); },

    // ---------- Yeet the Teeth: labels of the homes ----------
    '🥛': function (c) { P(c, 'M-26 -38H26L20 38Q0 44 -20 38Z', 'rgba(210,235,250,.9)'); P(c, 'M-24 -14Q0 -8 24 -14L20 36Q0 42 -20 36Z', '#fff'); P(c, 'M-26 -38H26L20 38Q0 44 -20 38Z', null, '#8fb9d6', 4); },
    '📦': function (c) { P(c, 'M-40 -14L0 -30L40 -14V26L0 42L-40 26Z', '#b9834a'); P(c, 'M-40 -14L0 2V42L-40 26Z', '#d9a468'); P(c, 'M-40 -14L0 -30L40 -14L0 2Z', '#edc48a'); P(c, 'M-22 -21L18 -5V8L10 11V-2L-29 -18Z', '#c9713c'); },
    '🧺': function (c) { c.lineWidth = 6; c.strokeStyle = '#a8703a'; c.beginPath(); c.arc(0, -8, 28, 3.14, 0); c.stroke(); P(c, 'M-38 -10H38L28 36H-28Z', '#d9a05b'); P(c, 'M-34 4H34M-31 18H31M-20 -8L-16 34M0 -8V34M20 -8L16 34', null, '#a8703a', 4); R(c, -42, -15, 84, 11, 5, '#e8bd7c'); },
    '🗑️': function (c) { P(c, 'M-28 -20H28L22 40H-22Z', '#7e8c9c'); P(c, 'M-12 -10L-9 32M0 -10V32M12 -10L9 32', null, '#5a6675', 5); R(c, -34, -30, 68, 11, 5, '#a9b6c4'); R(c, -10, -40, 20, 11, 4, '#7e8c9c'); },
    '🍳': function (c) { P(c, 'M22 18L46 42', null, '#7a4d2a', 11); D(c, -6, -4, 38, '#343a46'); D(c, -6, -6, 32, '#4d5564'); P(c, 'M-28 -8Q-26 -30 -6 -26Q18 -30 18 -8Q20 14 -4 14Q-28 16 -28 -8Z', '#fff'); D(c, -5, -7, 11, '#ffb52e'); shine(c, -9, -11, 4, 2.6, -0.4, 0.9); },
    '🐧': function (c) { O(c, 0, 4, 32, 38, '#2f3a5c'); O(c, 0, 12, 22, 28, '#fff'); O(c, -9, -12, 11, 12, '#fff'); O(c, 9, -12, 11, 12, '#fff'); eyes(c, 0, -12, 9, 4.6); P(c, 'M-8 -4H8L0 6Z', '#f7a92a'); O(c, -12, 41, 10, 5, '#f7a92a'); O(c, 12, 41, 10, 5, '#f7a92a'); },
    '🚽': function (c) { R(c, 8, -44, 28, 48, 6, '#dfe8f2'); R(c, 4, -48, 36, 10, 4, '#fff'); P(c, 'M-40 -4H28Q28 22 8 28L12 44H-20L-16 28Q-38 22 -40 -4Z', '#fff'); O(c, -6, -5, 35, 9, '#c9d8e6'); O(c, -6, -4, 26, 5, '#6fbfe6'); },
    '🛁': function (c) { P(c, 'M-44 -4H44Q42 30 24 32H-24Q-42 30 -44 -4Z', '#fff'); R(c, -48, -9, 96, 10, 5, '#d9e6f0'); [[-26, -14, 11], [-8, -20, 14], [14, -15, 11], [30, -13, 8]].forEach(function (b) { D(c, b[0], b[1], b[2], '#dff5ff'); shine(c, b[0] - 3, b[1] - 4, 3, 2, 0, 1); }); P(c, 'M-24 32V42M24 32V42', null, '#e0a83c', 7); },
    '☕': function (c) { c.lineWidth = 8; c.strokeStyle = '#e8645a'; c.beginPath(); c.arc(28, 4, 14, 0, 6.3); c.stroke(); P(c, 'M-32 -16H28L24 30Q-2 40 -28 30Z', '#e8645a'); O(c, -2, -16, 30, 8, '#ff9a8c'); O(c, -2, -15, 24, 5, '#6b3a20'); P(c, 'M-12 -28q-6 -8 0 -16M6 -28q-6 -8 0 -16', null, '#c9b8b0', 4); },
    '🐕': function (c) { P(c, 'M-30 -26Q-46 -18 -40 12Q-28 14 -24 -4ZM30 -26Q46 -18 40 12Q28 14 24 -4Z', '#7a4a2a'); O(c, 0, 0, 31, 34, '#c98a50'); O(c, 0, 14, 19, 16, '#f7e2c4'); O(c, 13, -10, 12, 13, '#a8683a'); eyes(c, 0, -9, 13, 5); O(c, 0, 5, 8, 5.6, INK); P(c, 'M0 10V16M-9 16Q0 24 9 16', null, INK, 3); P(c, 'M-5 20Q0 34 6 20Z', '#ff7d92'); },
    '🫙': function (c) { R(c, -26, -24, 52, 64, 13, 'rgba(200,238,250,.9)'); [[-10, 24], [10, 22], [0, 6], [-13, 4], [13, 2]].forEach(function (q) { D(c, q[0], q[1], 9, '#d9a05b'); D(c, q[0] - 2, q[1] - 2, 2.4, '#5a3018'); }); R(c, -24, -40, 48, 16, 5, '#e2574c'); shine(c, -18, 0, 3.4, 18, 0, 0.9); },
    '🥤': function (c) { P(c, 'M6 -26L16 -48H26', null, '#fff', 6); P(c, 'M-24 -24H24L17 42H-17Z', '#e2453c'); P(c, 'M-22 -6H22L20 14H-20Z', '#fff'); R(c, -28, -32, 56, 11, 5, '#f4f6fb'); D(c, 0, 4, 7, '#3f9ade'); },
    '🪷': function (c) { O(c, 0, 26, 44, 13, '#57b14b'); [[-24, 4, -0.9], [24, 4, 0.9], [-13, -8, -0.4], [13, -8, 0.4], [0, -12, 0]].forEach(function (b, i) { O(c, b[0], b[1] + 6, 11, 25, i === 4 ? '#ffd9ea' : i > 1 ? '#ffb5d4' : '#ff94bf', b[2]); }); O(c, 0, 18, 11, 6, '#ffd447'); },
    '🍲': function (c) { R(c, -46, -8, 92, 12, 6, '#8a3f35'); P(c, 'M-36 -12H36V18Q34 38 14 38H-14Q-34 38 -36 18Z', L(c, -12, 38, ['#ea6a55', '#b83a34'])); O(c, 0, -12, 36, 10, '#ffd9a0'); O(c, 0, -11, 31, 7, '#e8932e'); D(c, -12, -12, 5, '#6cc24a'); D(c, 8, -10, 5, '#ffe08a'); D(c, 20, -13, 4, '#e2453c'); P(c, 'M-10 -26q-7 -8 0 -16M10 -26q-7 -8 0 -16', null, 'rgba(255,255,255,.85)', 5); shine(c, -24, 10, 4, 10, 0.1, 0.4); },
    '🍵': function (c) { P(c, 'M-30 -14H30Q30 24 10 28H-10Q-30 24 -30 -14Z', '#6fbf8a'); O(c, 0, -14, 30, 9, '#a7e0b6'); O(c, 0, -13, 24, 6, '#b8c94a'); R(c, -14, 26, 28, 7, 3, '#4a9468'); P(c, 'M-8 -28q-6 -7 0 -14M8 -28q-6 -7 0 -14', null, '#a9c9b4', 4); },
    '🛏️': function (c) { R(c, -46, -34, 10, 72, 4, '#8a5a34'); R(c, 36, -14, 10, 52, 4, '#8a5a34'); R(c, -40, 2, 80, 24, 6, '#f4f6fb'); P(c, 'M-10 -2H34Q40 -2 40 6V26H-10Z', '#6fa4e0'); D(c, 6, 8, 3, '#fff'); D(c, 20, 14, 3, '#fff'); D(c, 30, 6, 3, '#fff'); R(c, -36, -10, 27, 17, 7, '#fff'); },
    '🏠': function (c) { R(c, 18, -44, 12, 24, 2, '#a8584a'); R(c, -32, -10, 64, 50, 4, L(c, -10, 40, ['#fff2d6', '#f0d2a0'])); P(c, 'M-46 -4L0 -44L46 -4L38 4L0 -28L-38 4Z', '#d9483b'); P(c, 'M-34 0L0 -30L34 0Z', '#e8d0a0'); R(c, -9, 10, 18, 30, 4, '#8a5230'); D(c, 5, 26, 2, '#ffd447'); R(c, -27, 8, 13, 13, 2, '#8fd3ff'); R(c, 14, 8, 13, 13, 2, '#8fd3ff'); P(c, 'M-20.5 8V21M20.5 8V21M-27 14.5H-14M14 14.5H27', null, '#fff', 2); },
    '🟥': function (c) { P(c, 'M-40 -20Q0 -30 40 -20Q48 4 40 26Q0 34 -40 26Q-48 4 -40 -20Z', L(c, -24, 30, ['#e8475c', '#a8243c'])); P(c, 'M-40 -20Q0 -30 40 -20Q48 4 40 26Q0 34 -40 26Q-48 4 -40 -20Z', null, '#ffcf4a', 4); [[-42, -22], [42, -22], [-42, 28], [42, 28]].forEach(function (q) { D(c, q[0], q[1], 7, '#ffcf4a'); }); D(c, 0, 2, 5, '#ffcf4a'); },

    // ---------- Germ Rocket ----------
    '🛒': function (c) { P(c, 'M-46 -34H-32L-20 18H34', null, '#59647a', 7); P(c, 'M-30 -22H44L34 8H-22Z', '#8b5a34'); [[-22, '#d9574a', 26], [-10, '#4a8fd0', 32], [2, '#e6a93a', 24], [14, '#5cb58a', 30], [26, '#a77bd6', 25]].forEach(function (b) { R(c, b[0], -b[2] - 4, 11, b[2] - 2, 2, b[1]); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(b[0] + 2, -b[2] + 4, 7, 3); }); P(c, 'M-30 -8H42L34 8H-22Z', '#a8703f'); D(c, -12, 34, 9, INK); D(c, 28, 34, 9, INK); D(c, -12, 34, 4, '#cfd6e4'); D(c, 28, 34, 4, '#cfd6e4'); },
    '🌍': function (c) { P(c, 'M-34 24A40 40 0 0 1 -24 -36', null, '#c98a2c', 6); P(c, 'M0 30V42M-20 44H20', null, '#8a5a24', 8); D(c, 2, -4, 32, L(c, -36, 28, ['#6cc8f5', '#2f86d0'])); P(c, 'M-18 -24Q-4 -36 8 -28Q4 -14 -8 -12Q-10 0 -20 -4Q-28 -14 -18 -24ZM10 -8Q26 -14 32 -2Q26 16 14 20Q6 10 10 -8ZM-14 8Q-4 8 -2 20Q-10 26 -18 18Z', '#6cc24a'); shine(c, -10, -24, 8, 4, -0.5, 0.5); },
    '📚': function (c) { [['#d9483b', 26, 84], ['#3f8fd0', 8, 72], ['#4fae58', -10, 80], ['#e6a93a', -28, 64]].forEach(function (b, i) { var x = -b[2] / 2 + (i % 2 ? 4 : -2); R(c, x, b[1], b[2], 17, 4, b[0]); c.fillStyle = '#fff7e2'; c.fillRect(x + 6, b[1] + 4, b[2] - 6, 9); c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(x + 6, b[1] + 8, b[2] - 6, 1.6); R(c, x, b[1], 12, 17, 4, b[0]); }); },
    '🎂': function (c) { O(c, 0, 42, 46, 6, '#d5dcea'); R(c, -40, 8, 80, 34, 8, '#fff0f5'); R(c, -28, -18, 56, 30, 8, '#ffd3e2'); R(c, -16, -40, 32, 25, 7, '#fff0f5'); [[-40, 80, 10], [-28, 56, -16], [-16, 32, -38]].forEach(function (q) { for (var x = q[0] + 6; x < q[0] + q[1]; x += 11) O(c, x, q[2] + 2, 6.4, 7, '#ff94bf'); }); P(c, 'M0 -38C-14 -52 -14 -30 0 -40C14 -30 14 -52 0 -38Z', '#e2445c'); },
    '💐': function (c) { P(c, 'M-20 2L-6 44H8L22 2Z', '#a9d9f5'); P(c, 'M-20 2L-6 44L0 8Z', '#7fbfe6'); O(c, -26, -4, 13, 7, '#4fa84a', 0.5); O(c, 26, -4, 13, 7, '#4fa84a', -0.5); [[-18, -14, '#ff7aa8'], [16, -14, '#ffcf4a'], [0, -30, '#fff'], [0, -8, '#c9a0ff'], [-22, -32, '#ffb27a'], [22, -32, '#ff94bf']].forEach(function (f) { for (var i = 0; i < 5; i++) D(c, f[0] + Math.cos(i * 1.257) * 8, f[1] + Math.sin(i * 1.257) * 8, 6.5, f[2]); D(c, f[0], f[1], 5, f[2] === '#ffcf4a' ? '#e2574c' : '#ffd447'); }); },
    '🍾': function (c) { P(c, 'M-9 -34H9V-14Q22 -4 22 10V38Q22 44 14 44H-14Q-22 44 -22 38V10Q-22 -4 -9 -14Z', L(c, -34, 44, ['#4fae6a', '#1f6a44'])); R(c, -11, -36, 22, 20, 4, '#ffcf4a'); D(c, 0, -42, 8, '#d9a468'); R(c, -22, 10, 44, 20, 0, '#fff3d6'); star(c, 0, 20, 8, '#e59a12'); shine(c, -14, 0, 3, 9, 0.2, 0.6); [[-20, -44, 4], [18, -46, 5], [26, -34, 3]].forEach(function (b) { D(c, b[0], b[1], b[2], '#fff3b0'); }); },
    '🎁': function (c) { R(c, -36, -8, 72, 50, 6, L(c, -8, 42, ['#8d6fe0', '#5f43b5'])); R(c, -42, -22, 84, 19, 6, '#a98bf0'); c.fillStyle = '#ffcf4a'; c.fillRect(-8, -22, 16, 64); P(c, 'M0 -22C-34 -20 -34 -50 -16 -46Q-4 -42 0 -22C34 -20 34 -50 16 -46Q4 -42 0 -22Z', '#ffcf4a'); P(c, 'M0 -24C-20 -24 -24 -40 -16 -38ZM0 -24C20 -24 24 -40 16 -38Z', '#d9901a'); },
    '🍿': function (c) { [[-22, -22, 13], [-4, -32, 15], [18, -24, 14], [4, -16, 13], [-14, -12, 11], [24, -10, 10]].forEach(function (q) { D(c, q[0], q[1] + 2, q[2], '#f2cf72'); D(c, q[0] - 1, q[1], q[2] * 0.85, '#fff6d0'); }); P(c, 'M-34 -12H34L25 42H-25Z', '#fff'); P(c, 'M-34 -12H-20L-15 42H-25ZM-7 -12H7L5 42H-5ZM20 -12H34L25 42H15Z', '#e2453c'); },
    '🎞️': function (c) { P(c, 'M20 30Q48 34 46 44H8Z', '#3a3557'); D(c, 0, 0, 40, '#59546f'); D(c, 0, 0, 34, '#8d88a8'); for (var i = 0; i < 5; i++) D(c, Math.cos(i * 1.257 - 1.57) * 20, Math.sin(i * 1.257 - 1.57) * 20, 8, '#3a3557'); D(c, 0, 0, 6, '#3a3557'); shine(c, -18, -26, 7, 3, -0.6, 0.5); },
    '💺': function (c) { R(c, -30, -46, 60, 60, 16, '#8f1f33'); R(c, -24, -41, 48, 48, 12, '#c93a4c'); P(c, 'M0 -38V4', null, '#8f1f33', 3); R(c, -34, 6, 68, 24, 9, '#d9485a'); R(c, -44, -8, 14, 42, 6, '#5a3524'); R(c, 30, -8, 14, 42, 6, '#5a3524'); P(c, 'M-24 30V46M24 30V46', null, '#3a2a30', 7); },
    '🧀': function (c) { P(c, 'M-44 6L28 -30Q44 -22 44 6Z', '#ffe27a'); R(c, -44, 4, 88, 32, 5, '#f7b92a'); [[-22, 20, 8], [10, 14, 6], [26, 26, 8], [-2, 30, 5], [16, -10, 6]].forEach(function (q) { O(c, q[0], q[1], q[2], q[2] * 0.85, '#d9901a'); }); },
    '🕯️': function (c) { S.glow(c, 0, -32, 40, '255,200,90', 0.55); P(c, 'M0 -50C12 -34 12 -20 0 -20C-12 -20 -12 -34 0 -50Z', '#ff9d2e'); P(c, 'M0 -38C6 -30 5 -23 0 -23C-5 -23 -6 -30 0 -38Z', '#fff0a0'); R(c, -11, -18, 22, 46, 4, '#fff6e2'); P(c, 'M-11 -14Q-6 4 -3 -8Q2 8 6 -10L11 -14V-18H-11Z', '#fff'); O(c, 0, 32, 30, 9, '#c98a24'); O(c, 0, 29, 30, 8, '#ffcf4a'); R(c, -5, 34, 10, 12, 2, '#c98a24'); },
    '🎒': function (c) { c.lineWidth = 6; c.strokeStyle = '#a83a30'; c.beginPath(); c.arc(0, -34, 11, 3.14, 0); c.stroke(); R(c, -34, -34, 68, 78, 22, L(c, -34, 44, ['#ff7a62', '#d9483b'])); R(c, -24, 6, 48, 30, 9, '#ffcf4a'); P(c, 'M-24 16H24', null, '#d9901a', 3); R(c, -5, 12, 10, 10, 3, '#fff'); R(c, -42, -2, 11, 34, 5, '#a83a30'); R(c, 31, -2, 11, 34, 5, '#a83a30'); P(c, 'M-26 -10Q0 0 26 -10', null, '#a83a30', 4); },
    '🖊️': function (c) { c.save(); c.rotate(0.8); R(c, -8, -44, 16, 70, 5, L(c, -44, 26, ['#5fb0f2', '#2f6fc0'])); P(c, 'M-8 26H8L0 46Z', '#ffe0b0'); P(c, 'M-3 38H3L0 46Z', INK); R(c, 5, -42, 5, 32, 2, '#ffcf4a'); R(c, -5, -50, 10, 8, 3, '#e2453c'); c.restore(); },
    '🌶️': function (c) { P(c, 'M-24 -22C-10 -36 16 -30 18 -10C20 12 34 28 46 32C24 44 -2 32 -14 14C-20 4 -28 -10 -24 -22Z', L(c, -30, 38, ['#ff6a4a', '#d91f2e'])); P(c, 'M-28 -18Q-20 -36 0 -32Q2 -24 -8 -22Q-14 -14 -28 -18Z', '#4fa84a'); P(c, 'M-18 -30Q-24 -40 -34 -42', null, '#3f8f3f', 6); P(c, 'M-6 -10Q0 10 14 20', null, 'rgba(255,255,255,.55)', 5); },
    '🦠': function (c) { for (var i = 0; i < 9; i++) { var a = i * 0.698; P(c, 'M' + Math.cos(a) * 26 + ' ' + Math.sin(a) * 26 + ' L' + Math.cos(a) * 41 + ' ' + Math.sin(a) * 41, null, '#5fae35', 6); D(c, Math.cos(a) * 42, Math.sin(a) * 42, 6, '#8fd84a'); } D(c, 0, 0, 31, L(c, -30, 30, ['#b4ec62', '#62b53a'])); D(c, -14, 17, 4, '#4f9a2e'); D(c, 18, -16, 5, '#4f9a2e'); D(c, 19, 12, 3, '#4f9a2e'); eyes(c, 0, -4, 10, 5.5); P(c, 'M-10 -14L-3 -10M10 -14L3 -10', null, INK, 3); P(c, 'M-9 9Q0 18 9 9Z', INK); shine(c, -13, -20, 6, 3, -0.5); },

    // ---------- by the road ----------
    '🌳': function (c) { S.tree(c, 0, 47, 0.93); },
    '🌲': function (c) { S.pine(c, 0, 47, 1.05); },
    '🌻': function (c) { P(c, 'M0 46Q-4 20 0 -8', null, '#4f9a3f', 7); O(c, -13, 26, 13, 6, '#5fb548', 0.5); O(c, 13, 18, 13, 6, '#5fb548', -0.5); for (var i = 0; i < 12; i++) O(c, Math.cos(i * 0.5236) * 21, -18 + Math.sin(i * 0.5236) * 21, 11, 6, i % 2 ? '#ffb81c' : '#ffd23f', i * 0.5236); D(c, 0, -18, 14, '#7a4a20'); D(c, 0, -18, 9, '#5a3214'); },
    '🌵': function (c) { O(c, 0, 45, 26, 5, 'rgba(80,50,20,.25)'); P(c, 'M-26 -8V4Q-26 14 -10 14M26 -20V-4Q26 6 10 6', null, '#3f8f52', 15); P(c, 'M0 40V-30', null, '#4fa862', 25); P(c, 'M-26 -9V4Q-26 13 -12 14M26 -21V-4Q26 5 12 6', null, '#4fa862', 10); P(c, 'M-6 38V-28M6 38V-28', null, '#2f7a46', 2.4); D(c, 0, -43, 7, '#ff7aa8'); D(c, 0, -43, 3, '#ffd447'); D(c, 26, -30, 5, '#ff7aa8'); },
    '🌴': function (c) { O(c, 0, 46, 24, 4, 'rgba(80,50,20,.25)'); P(c, 'M2 46Q12 14 0 -18', null, '#8a5a34', 11); P(c, 'M4 34l8 -2M7 20l8 -1M6 6l8 0', null, '#6b4224', 3); [[-46, -14], [-34, -42], [4, -50], [38, -40], [48, -10]].forEach(function (q, i) { P(c, 'M0 -20Q' + q[0] * 0.5 + ' ' + (q[1] - 16) + ' ' + q[0] + ' ' + q[1] + ' Q' + q[0] * 0.5 + ' ' + (q[1] + 6) + ' 0 -20Z', i % 2 ? '#5fb548' : '#3f9a4a'); }); D(c, -6, -14, 6, '#8a4a24'); D(c, 6, -12, 6, '#7a3f1e'); },
    '⛄': function (c) { O(c, 0, 44, 32, 5, 'rgba(60,90,120,.25)'); D(c, 0, 22, 25, '#dbe9f5'); D(c, -2, 20, 24, '#fff'); D(c, 0, -14, 18, '#dbe9f5'); D(c, -1, -15, 17, '#fff'); P(c, 'M-20 10L-42 -6M20 10L42 -8', null, '#7a4d2a', 4); eyes(c, 0, -17, 6, 2.6); P(c, 'M0 -13L16 -9L0 -8Z', '#f28a2a'); R(c, -16, -2, 32, 9, 4, '#e2453c'); R(c, 6, 2, 9, 20, 3, '#e2453c'); R(c, -20, -34, 40, 6, 3, INK); R(c, -13, -49, 26, 17, 3, INK); D(c, 0, 18, 2.6, INK); D(c, 0, 28, 2.6, INK); },
    '🐑': function (c) { P(c, 'M-16 24V40M14 24V40M-6 26V41M22 22V38', null, '#4a4058', 6); [[-22, 4, 16], [-6, -8, 18], [14, -6, 17], [26, 8, 14], [4, 14, 20], [-14, 16, 16]].forEach(function (q) { D(c, q[0], q[1] + 2, q[2], '#dcd5e6'); D(c, q[0], q[1], q[2] * 0.94, '#fff'); }); O(c, -32, -8, 12, 15, '#5a5068'); O(c, -42, -14, 7, 4, '#5a5068', -0.4); D(c, -30, -22, 9, '#fff'); D(c, -35, -10, 3.4, '#fff'); D(c, -35.5, -10, 2, INK); D(c, -27, -10, 3.4, '#fff'); D(c, -27.5, -10, 2, INK); },
    '⚡': function (c) { P(c, 'M8 -46L-26 6H-4L-10 46L28 -10H4Z', '#ffd93a', '#d9901a', 5); },
    '🏁': function (c) { P(c, 'M-34 46V-44', null, '#59647a', 7); P(c, 'M-31 -44H42V6H-31Z', '#fff'); for (var i = 0; i < 4; i++) for (var j = 0; j < 3; j++) if ((i + j) % 2) { c.fillStyle = INK; c.fillRect(-31 + i * 18.25, -44 + j * 16.7, 18.25, 16.7); } },
    '🏎️': function (c) { O(c, 0, 26, 46, 6, 'rgba(20,10,40,.25)'); R(c, -46, -14, 12, 22, 3, '#a8243c'); P(c, 'M-44 16Q-42 -4 -18 -6L-8 -18H8L18 -4L46 6V18H-44Z', L(c, -18, 18, ['#ff6a55', '#d92f35'])); P(c, 'M-6 -15H6L13 -4H-10Z', '#22304f'); D(c, -2, -20, 8, '#fff'); R(c, -2, -22, 9, 5, 2, '#3f9ade'); [-26, 26].forEach(function (x) { D(c, x, 16, 13, INK); D(c, x, 16, 6, '#cfd6e4'); }); D(c, -8, 6, 7, '#fff'); },
    '👆': function (c) { S.at(c, 4, 4, 0.95, function () { P(c, 'M-8 -40Q0 -48 8 -40V-4L26 0Q36 4 34 16L28 38Q24 46 14 46H-4Q-12 46 -18 38L-32 14Q-34 4 -24 4Q-16 6 -8 16Z', '#fff', INK, 5); P(c, 'M8 -2V10M18 0V11', null, 'rgba(43,35,80,.4)', 3); }); },
    '✏️': function (c) { c.save(); c.rotate(0.75); R(c, -9, -40, 18, 62, 2, '#ffcf3a'); c.fillStyle = '#f2a91c'; c.fillRect(3, -36, 6, 58); R(c, -9, -48, 18, 12, 4, '#ff8fa8'); c.fillStyle = '#b9c2d2'; c.fillRect(-9, -38, 18, 6); P(c, 'M-9 22H9L0 46Z', '#ffe0b8'); P(c, 'M-3.6 36H3.6L0 46Z', INK); c.restore(); },
    '👻': function (c) { P(c, 'M-32 42V-6C-32 -48 32 -48 32 -6V42Q22 28 14 40Q7 30 0 40Q-7 30 -14 40Q-22 28 -32 42Z', L(c, -40, 42, ['#fff', '#cfe0ff'])); eyes(c, 0, -10, 11, 5.5); O(c, 0, 6, 5, 7, INK); O(c, -21, 1, 5, 3, 'rgba(255,110,150,.5)'); O(c, 21, 1, 5, 3, 'rgba(255,110,150,.5)'); },
    '👀': function (c) { [-22, 22].forEach(function (x) { O(c, x, 0, 20, 28, INK); O(c, x, 0, 16, 24, '#fff'); D(c, x + 5, 4, 9, INK); D(c, x + 2, 0, 3, '#fff'); }); }
  };
  T['💥'] = function (c) { star(c, 0, 0, 46, '#ff7a3a', 9); star(c, 0, 0, 30, '#ffd447', 9); };
  // ---------- Picnic Pack: food ----------
  function berryDots(c, list, r, dark, mid) { list.forEach(function (q) { D(c, q[0], q[1] + 2, r, dark); D(c, q[0], q[1], r * 0.92, mid); shine(c, q[0] - r * 0.3, q[1] - r * 0.4, r * 0.3, r * 0.2, -0.5, 0.7); }); }
  T['🫐'] = function (c) { P(c, 'M-4 -20Q-18 -46 -38 -34Q-28 -16 -4 -20ZM-2 -20Q14 -46 34 -36Q26 -16 -2 -20Z', '#5fb548'); berryDots(c, [[-20, -2], [20, -4], [0, 22]], 22, '#35449e', '#5a74dc'); [[-20, -4], [20, -6], [0, 20]].forEach(function (q) { star(c, q[0] + 3, q[1] + 3, 8, '#2c3a8c'); }); };
  T['🍓'] = function (c) { P(c, 'M0 46C-20 40 -42 10 -36 -14C-30 -32 -8 -28 0 -24C8 -28 30 -32 36 -14C42 10 20 40 0 46Z', L(c, -28, 46, ['#ff6a6a', '#e8324a', '#b81f3c'])); [[-18, -4], [0, -8], [18, -4], [-10, 12], [10, 12], [0, 28], [-24, 10], [24, 10]].forEach(function (q) { O(c, q[0], q[1], 2.4, 3.6, '#ffe08a'); }); P(c, 'M0 -22L-26 -16L-16 -30L-28 -40L-8 -36L0 -50L8 -36L28 -40L16 -30L26 -16Z', '#4fa345'); shine(c, -24, -8, 4, 8, 0.4, 0.5); };
  T['🥖'] = function (c) { c.save(); c.rotate(-0.7); R(c, -48, -15, 96, 32, 16, '#a8622a'); R(c, -47, -17, 94, 29, 15, L(c, -17, 12, ['#f5c06a', '#d98f3f'])); [-28, -8, 12, 32].forEach(function (x) { P(c, 'M' + (x - 7) + ' 6Q' + (x - 2) + ' -4 ' + (x + 6) + ' -11', null, '#ffe9b8', 7); }); c.restore(); };
  T['🥪'] = function (c) { P(c, 'M-44 24L0 -38L44 24Z', '#c98a4b', '#c98a4b', 8); P(c, 'M-36 18L0 -32L36 18Z', '#fff0cf', '#fff0cf', 5); P(c, 'M-46 24q8 10 15 0q8 10 16 0q8 10 15 0q8 10 16 0q8 10 15 0q8 9 15 0V18H-46Z', '#6fbf4a'); R(c, -45, 24, 90, 8, 4, '#ff7a8a'); R(c, -45, 31, 90, 6, 3, '#ffd23f'); R(c, -46, 36, 92, 10, 5, '#d99a55'); D(c, -8, 0, 2, '#e8cf9a'); D(c, 9, 8, 2.4, '#e8cf9a'); D(c, 2, -12, 2, '#e8cf9a'); };
  T['🥕'] = function (c) { c.save(); c.rotate(0.6); P(c, 'M0 -22Q-20 -44 -14 -50Q-2 -44 0 -28Q0 -52 8 -52Q12 -40 4 -24Q18 -42 24 -36Q20 -22 4 -18Z', '#4fa345'); P(c, 'M-17 -14Q-16 -24 0 -24Q16 -24 17 -14Q14 20 0 50Q-14 20 -17 -14Z', L(c, -24, 50, ['#ffa244', '#f07a1e'])); P(c, 'M-15 -8h12M15 2h-10M-11 14h9M9 24h-6', null, '#c95a12', 3); shine(c, -7, -12, 3, 8, 0.1, 0.5); c.restore(); };
  T['🍇'] = function (c) { P(c, 'M0 -28V-46', null, '#7a4d2a', 6); P(c, 'M2 -34Q18 -54 38 -40Q30 -22 2 -28Z', '#5fb548'); berryDots(c, [[-24, -16], [0, -20], [24, -16], [-13, 4], [13, 4], [0, 24]], 14, '#5a2f96', '#9a62d6'); D(c, 0, 40, 9, '#5a2f96'); D(c, 0, 38, 8, '#9a62d6'); };
  T['🍉'] = function (c) { P(c, 'M-46 -14Q0 -26 46 -14Q40 42 0 42Q-40 42 -46 -14Z', '#2f8f4a'); P(c, 'M-39 -15Q0 -25 39 -15Q34 34 0 34Q-34 34 -39 -15Z', '#eaffd0'); P(c, 'M-34 -16Q0 -24 34 -16Q30 28 0 28Q-30 28 -34 -16Z', L(c, -20, 28, ['#ff7a7a', '#ee3f55'])); [[-16, -6], [0, -9], [16, -6], [-8, 8], [9, 8], [0, 19]].forEach(function (q) { O(c, q[0], q[1], 2.6, 4, INK); }); };
  T['🍋'] = function (c) { c.save(); c.rotate(-0.5); P(c, 'M-46 0Q-40 -8 -34 -14Q-16 -32 8 -30Q28 -28 36 -12Q44 -8 47 0Q44 8 36 12Q28 28 8 30Q-16 32 -34 14Q-40 8 -46 0Z', L(c, -30, 30, ['#fff07a', '#ffd92e', '#dfa516'])); shine(c, -10, -15, 13, 5, -0.2, 0.7); [[4, 8], [18, 2], [-10, 12], [14, 16]].forEach(function (q) { D(c, q[0], q[1], 1.8, '#d9a31a'); }); c.restore(); P(c, 'M30 -28Q32 -48 50 -46Q50 -28 30 -28Z', '#5fb548'); };
  T['🥐'] = function (c) { P(c, 'M-46 26C-48 -10 -24 -34 0 -34C24 -34 48 -10 46 26C46 36 32 34 28 24C22 8 12 4 0 4C-12 4 -22 8 -28 24C-32 34 -46 36 -46 26Z', '#a8602a'); P(c, 'M-43 22C-44 -10 -22 -31 0 -31C22 -31 44 -10 43 22C42 30 34 28 30 19C24 4 12 0 0 0C-12 0 -24 4 -30 19C-34 28 -42 30 -43 22Z', L(c, -31, 26, ['#ffc870', '#dc8f3c'])); P(c, 'M-12 -30Q-14 -14 -8 0M12 -30Q14 -14 8 0M-32 -17Q-28 -4 -24 7M32 -17Q28 -4 24 7', null, '#a8602a', 4); shine(c, 0, -23, 8, 3, 0, 0.5); };
  T['🍰'] = function (c) { P(c, 'M-42 -4L30 -26Q44 -22 44 -6V34H-42Z', '#ffe2a8'); P(c, 'M-42 12H44V20H-42Z', '#ff6a8a'); P(c, 'M-42 34H44V28H-42Z', '#eab868'); P(c, 'M-44 -2L28 -28Q46 -26 46 -8V-1Q40 9 34 0Q28 9 21 0Q14 9 8 0Q1 9 -6 0Q-12 9 -18 0Q-26 9 -31 0Q-38 8 -44 -2Z', '#fff'); P(c, 'M-44 -2L28 -28Q46 -26 46 -8Z', '#ffd2e0'); S.at(c, 10, -30, 0.4, function () { T['🍓'](c); }); };
  T['🥧'] = function (c) { O(c, 0, 26, 40, 14, '#8a94a8'); P(c, 'M-46 4H46L36 28Q0 42 -36 28Z', '#c9d1de'); O(c, 0, 2, 47, 25, '#b56a2a'); O(c, 0, -2, 46, 24, '#efb45c'); O(c, 0, -3, 35, 17, '#b8324a'); P(c, 'M-34 -6L10 13M-22 -15L28 6M-4 -19L35 -4M-30 4L4 -19M-14 12L26 -14M6 14L35 -4', null, '#f5c678', 6); for (var i = 0; i < 14; i++) { var a = i * 0.4488; D(c, Math.cos(a) * 41, -2 + Math.sin(a) * 20.5, 5, i % 2 ? '#f5c678' : '#e2a04a'); } };
  // ---------- Trickle & Bloom ----------
  T['🌷'] = function (c) { P(c, 'M0 48V-4', null, '#3f8f3f', 7); P(c, 'M0 44Q-34 36 -32 4Q-6 14 0 44ZM0 44Q34 38 30 10Q6 18 0 44Z', '#5fb548'); P(c, 'M-24 -36Q-12 -30 -10 -22Q-6 -38 0 -46Q6 -38 10 -22Q12 -30 24 -36Q30 2 0 4Q-30 2 -24 -36Z', L(c, -46, 4, ['#ff9ac0', '#f0457f'])); P(c, 'M-10 -22Q-10 -8 0 2Q10 -8 10 -22', null, 'rgba(180,20,80,.45)', 3); shine(c, -17, -18, 3.4, 9, 0.1, 0.55); };
  T['🌱'] = function (c) { P(c, 'M0 46Q-2 18 -4 -12', null, '#a9c765', 7); P(c, 'M-2 24Q-36 28 -40 2Q-12 -4 -2 24ZM0 34Q34 32 34 8Q6 8 0 34Z', '#c4dd7c', '#7fa046', 3); P(c, 'M-18 -14Q-22 -38 -4 -48Q14 -38 10 -14Q-4 -4 -18 -14Z', '#e9b7cf', '#b87a98', 3); P(c, 'M-4 -46Q-10 -26 -4 -10', null, '#b87a98', 3); };   // thirsty, still closed
  function star(c, x, y, r, color, n) { n = n || 5; c.fillStyle = color; c.strokeStyle = color; c.lineWidth = r * 0.22; c.lineJoin = 'round'; c.beginPath(); for (var i = 0; i < n * 2; i++) { var a = -1.5708 + i * Math.PI / n, q = i % 2 ? r * 0.5 : r * 0.88; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); c.stroke(); }

  // ---------- people ----------
  // hair: short, long, bun, bald, curls, mohawk, none. top: the clothes; kind: shirt, dress, suit, robe, apron, cape, gown.
  var FOLK = {
    '🧑': { hair: 'short', hc: '#6b4226', top: '#3f9ade', legs: '#38466b' }, '👵': { skin: '#f6cfae', hair: 'bun', hc: '#e1deea', top: '#a56bc4', kind: 'dress', glasses: 1 },
    '🧔': { skin: '#d9a070', hair: 'short', hc: '#3f2a20', beard: '#3f2a20', top: '#d9574a', legs: '#4a4458' }, '👩‍🦰': { hair: 'long', hc: '#e0682a', top: '#4fae8a', legs: '#5a4a8a' },
    '🧒': { small: 1, hair: 'short', hc: '#e8b84a', top: '#ffb52e', legs: '#3f7fc0' }, '👴': { hair: 'bald', hc: '#e4e2ea', beard: '#f1eff5', top: '#8a9a5a', legs: '#6b5a48', glasses: 1 },
    '🤵': { hair: 'short', hc: '#2b2230', top: '#2f2f45', legs: '#2f2f45', kind: 'suit' }, '👩‍🍳': { skin: '#c98a5c', hair: 'bun', hc: '#3a2520', top: '#fff', legs: '#59647a', kind: 'apron', hat: 'chef' },
    '🧑‍🎤': { hair: 'mohawk', hc: '#ff4f9a', top: '#4a3a7a', legs: '#2b2350', star: 1 }, '🦸': { hair: 'short', hc: '#2b2230', top: '#2f7de0', legs: '#2f7de0', kind: 'cape', cape: '#e2382f', mask: '#e2382f' },
    '🧙': { hair: 'long', hc: '#f1eff5', beard: '#f1eff5', top: '#5a4ab8', kind: 'robe', hat: 'wizard' }, '🤠': { skin: '#e8b48a', hair: 'short', hc: '#8a5a30', top: '#c9713c', legs: '#4a6a9a', hat: 'cowboy' },
    '👩‍🦳': { hair: 'bun', hc: '#8f8a9c', top: '#6a7a4a', kind: 'dress', glasses: 1, cross: 1 }, '👰': { skin: '#f6cfae', hair: 'long', hc: '#7a4a28', top: '#fff', kind: 'gown', hat: 'veil' },
    '🤴': { hair: 'short', hc: '#d9a03a', top: '#b0283a', legs: '#fff', kind: 'suit', hat: 'crown', cross: 1 }, '👸': { hair: 'long', hc: '#6b3a24', top: '#ff94bf', kind: 'gown', hat: 'crown' },
    '👩‍🏫': { skin: '#c98a5c', hair: 'bun', hc: '#2f2030', top: '#3f8f7a', kind: 'dress', glasses: 1, cross: 1 }, '🧑‍🎓': { hair: 'short', hc: '#4a3020', top: '#38466b', kind: 'robe', hat: 'cap' },
    sneezer: { hair: 'short', hc: '#8a4a24', top: '#5cb58a', legs: '#38466b', nose: '#f0524a', scarf: '#e2453c' }
  };
  // Feet at 0, 0; about 100 tall. run: 0 to 1 through one step, or undefined when standing.
  function body(c, f, run, mood, arms) {
    var skin = f.skin || '#f5c79c', a = run === undefined ? 0 : Math.sin(run * 6.2832), leg = f.legs || '#4a4458', skirt = f.kind === 'dress' || f.kind === 'gown' || f.kind === 'robe';
    var up = run === undefined ? 0 : Math.abs(a) * 3;
    c.save(); if (f.small) c.scale(0.86, 0.86);
    c.translate(0, -up);
    if (f.kind === 'cape') P(c, 'M-14 -52Q-30 -20 ' + (-26 - a * 5) + ' -6Q0 -14 ' + (26 - a * 5) + ' -6Q30 -20 14 -52Z', f.cape);
    [-1, 1].forEach(function (s) { var lift = Math.max(0, a * s) * 9; P(c, 'M' + s * 7 + ' -24V' + (-5 - lift), null, skirt ? skin : leg, 9); O(c, s * 8.5, -2 - lift, 8, 4.6, f.hat === 'cowboy' ? '#7a4524' : INK); });
    if (skirt) P(c, 'M-13 -52Q-16 -30 ' + (f.kind === 'gown' ? -29 : -22) + ' ' + (f.kind === 'dress' ? -14 : -6) + ' Q0 ' + (f.kind === 'dress' ? -9 : -1) + ' ' + (f.kind === 'gown' ? 29 : 22) + ' ' + (f.kind === 'dress' ? -14 : -6) + ' Q16 -30 13 -52Z', f.top);
    else R(c, -16, -53, 32, 33, 11, f.top);
    P(c, 'M-11 -47Q-14 -34 -13 -24', null, 'rgba(255,255,255,.25)', 5);
    [-1, 1].forEach(function (s) {
      var hx = s * (arms === 'up' ? 27 : f.cross ? 15 : 24), hy = arms === 'up' ? -78 : f.cross ? -34 : -30 + a * s * 9, sleeve = f.top === '#fff' ? '#e6e9f3' : f.top;
      P(c, 'M' + s * 13 + ' -47Q' + s * (f.cross ? 27 : 24) + ' ' + (hy + -47) / 2 + ' ' + hx + ' ' + hy, null, sleeve, 9); P(c, 'M' + s * 13 + ' -47Q' + s * (f.cross ? 27 : 24) + ' ' + (hy + -47) / 2 + ' ' + hx + ' ' + hy, null, 'rgba(0,0,0,.1)', 9); D(c, hx, hy, 5.4, skin);
    });
    if (f.kind === 'suit') { P(c, 'M-7 -53L0 -38L7 -53Z', '#fff'); P(c, 'M0 -48L-7 -52V-44ZM0 -48L7 -52V-44Z', f.hat ? '#ffcf4a' : '#e2382f'); if (f.hat) P(c, 'M-14 -50L12 -24', null, '#ffcf4a', 5); }
    if (f.scarf) { R(c, -15, -56, 30, 9, 4.5, f.scarf); R(c, 4, -52, 8, 17, 3, f.scarf); }
    if (f.kind === 'apron') { R(c, -11, -46, 22, 28, 5, '#ff8a7a'); P(c, 'M-8 -46V-53M8 -46V-53', null, '#ff8a7a', 3); }
    if (f.kind === 'cape' || f.star) star(c, 0, -37, 7, '#ffcf4a');
    if (f.kind === 'robe' && f.hat === 'wizard') { star(c, -8, -20, 4, '#ffd447'); star(c, 8, -30, 4, '#ffd447'); }
    // head
    c.translate(0, -73);
    if (f.hat === 'veil') P(c, 'M-22 -16Q-34 20 -26 48Q0 38 26 48Q34 20 22 -16Z', 'rgba(255,255,255,.75)');
    if (f.hair === 'long') P(c, 'M-23 -6Q-30 24 -20 28L20 28Q30 24 23 -6Z', f.hc);
    if (f.hair === 'bun') { D(c, 0, -25, 10, f.hc); }
    D(c, -21, 2, 5, skin); D(c, 21, 2, 5, skin); O(c, 0, 0, 21.5, 21, skin);
    if (f.beard) P(c, 'M-21 1Q-20 ' + (f.hat === 'wizard' ? 46 : 25) + ' 0 ' + (f.hat === 'wizard' ? 50 : 25) + ' Q20 ' + (f.hat === 'wizard' ? 46 : 25) + ' 21 1Q14 9 8 6Q0 3 -8 6Q-14 9 -21 1Z', f.beard);
    if (f.hair === 'short' || f.hair === 'bun' || f.hair === 'long') P(c, 'M-23 0Q-26 -25 0 -25Q26 -25 23 0Q18 -10 8 -13Q-8 -10 -15 -12Q-20 -8 -23 0Z', f.hc);
    if (f.hair === 'bald') { O(c, -21, 0, 5.5, 9, f.hc); O(c, 21, 0, 5.5, 9, f.hc); shine(c, -7, -14, 6, 3, -0.4, 0.5); }
    if (f.hair === 'mohawk') P(c, 'M-10 -16L-13 -34L-5 -28L0 -42L5 -28L13 -34L10 -16Z', f.hc);
    if (f.mask) { R(c, -19, -7, 38, 12, 6, f.mask); }
    [-1, 1].forEach(function (s) {
      if (mood === 'dizzy') P(c, 'M' + (s * 8 - 4) + ' -4l8 8M' + (s * 8 + 4) + ' -4l-8 8', null, INK, 3);
      else if (mood === 'sneeze' || mood === 'strain') P(c, 'M' + s * 13 + ' -5L' + s * 5 + ' 0L' + s * 13 + ' 4', null, INK, 3);
      else if (mood === 'sleep') P(c, 'M' + (s * 8 - 4) + ' 0q4 4 8 0', null, INK, 2.6);
      else { var r = mood === 'shock' ? 5.6 : 3.6; if (mood === 'shock' || f.mask) D(c, s * 8, 0, r + (f.mask ? 1.6 : 0), '#fff'); D(c, s * 8, 0, mood === 'shock' ? 2.6 : 3.4, INK); if (mood !== 'shock') D(c, s * 8 - 1.1, -1.3, 1.2, '#fff'); }
      if (!f.beard) O(c, s * 14, 7, 4, 2.6, 'rgba(255,90,110,.4)');
      if (f.glasses) { c.strokeStyle = '#59506e'; c.lineWidth = 2; c.beginPath(); c.arc(s * 8, 0, 6.8, 0, 6.3); c.stroke(); }
      if (f.cross && !mood) P(c, 'M' + s * 13 + ' -11L' + s * 4 + ' -7', null, '#59506e', 3);
    });
    if (f.nose) O(c, 0, 4, 5, 4, f.nose);
    if (mood === 'sneeze') { O(c, 0, 13, 8, 7, '#7c2540'); O(c, 0, 17, 5, 3, '#ff7d92'); } else if (mood === 'strain') P(c, 'M-6 13q3 -4 6 0t6 0', null, INK, 2.6);
    else if (mood === 'shock') O(c, 0, 12, 4.6, 6, '#7c2540'); else if (mood === 'dizzy') P(c, 'M-6 12q3 -4 6 0t6 0', null, INK, 2.6); else if (f.cross) O(c, 0, 11, 3, 3.6, '#7c2540'); else P(c, 'M-6 8Q0 15 6 8', f.beard ? '#fff' : null, INK, 2.6);
    if (f.hat === 'chef') { R(c, -17, -28, 34, 13, 3, '#fff'); [[-13, -34, 10], [0, -39, 13], [13, -34, 10]].forEach(function (q) { D(c, q[0], q[1], q[2], '#fff'); }); P(c, 'M-17 -17H17', null, '#d5dcea', 3); }
    if (f.hat === 'cowboy') { O(c, 0, -14, 34, 7, '#8a5228'); P(c, 'M-18 -15Q-18 -40 -7 -34Q0 -30 7 -34Q18 -40 18 -15Z', '#a8683a'); P(c, 'M-18 -18H18', null, '#e2382f', 4); }
    if (f.hat === 'wizard') { P(c, 'M-20 -13L4 -58L20 -13Z', '#4a3a9e'); O(c, 0, -13, 29, 6, '#5a4ab8'); star(c, 3, -27, 5.5, '#ffd447'); }
    if (f.hat === 'crown') P(c, 'M-15 -16L-17 -34L-7 -25L0 -38L7 -25L17 -34L15 -16Z', '#ffcf4a', '#d9901a', 1.6);
    if (f.hat === 'veil') { P(c, 'M-20 -16Q0 -30 20 -16', null, '#fff', 6); [-12, 0, 12].forEach(function (x) { D(c, x, -23 + Math.abs(x) * 0.25, 4.4, '#ff94bf'); }); }
    if (f.hat === 'cap') { P(c, 'M-30 -21L0 -33L30 -21L0 -10Z', INK); P(c, 'M24 -21V-4', null, '#ffcf4a', 3); D(c, 24, -3, 3.4, '#ffcf4a'); }
    c.restore();
  }

  // ---------- drawing them ----------
  var made = {}, count = 0;
  function bucket(px) { var b = 24; while (b < px && b < 400) b = Math.ceil(b * 1.35); return b; }
  function make(key, w, h, scale, draw) {
    if (made[key]) return made[key];
    if (count > 260) { made = {}; count = 0; }
    var p = document.createElement('canvas'); p.width = Math.ceil(w * scale); p.height = Math.ceil(h * scale); count++;
    var c = p.getContext('2d'); c.scale(scale, scale); draw(c); return (made[key] = p);
  }
  function has(ch) { return !!(T[ch] || FOLK[ch]); }
  function scaleOf(c, size) { var m = c.getTransform ? c.getTransform() : { a: 1, b: 0 }; return bucket(size * Math.max(0.5, Math.hypot(m.a, m.b))); }
  function person(c, ch, x, y, size, o) {
    o = o || {}; var f = FOLK[ch], b = scaleOf(c, size), step = o.run === undefined ? undefined : Math.floor(o.run * 8) % 8;
    var p = make(['p', ch, b, step, o.mood, o.arms].join(), 100, 150, b / 100, function (d) { d.translate(50, 140); body(d, f, step === undefined ? undefined : step / 8, o.mood, o.arms); }), k = size / 100;
    c.save(); c.translate(x, y); if (o.rot) { c.translate(0, -size * 0.45); c.rotate(o.rot); c.translate(0, size * 0.45); }
    c.drawImage(p, -50 * k, -140 * k, 100 * k, 150 * k); c.restore();
  }
  function draw(c, ch, x, y, size) {
    if (FOLK[ch]) return person(c, ch, x, y + size / 2, size * 0.98);
    if (!T[ch]) { c.font = size + 'px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ch, x, y); return; }
    var b = scaleOf(c, size), p = make(ch + b, 120, 120, b / 100, function (d) { d.translate(60, 60); T[ch](d); });
    c.drawImage(p, x - size * 0.6, y - size * 0.6, size * 1.2, size * 1.2);
  }
  function el(ch, px) {
    var cv = document.createElement('canvas'), k = Math.min(3, root.devicePixelRatio || 1); cv.width = cv.height = Math.round(px * k); cv.style.width = cv.style.height = px + 'px'; cv.className = 'toon';
    var c = cv.getContext('2d'); c.scale(k, k); draw(c, ch, px / 2, px / 2, px * 0.88); return cv;
  }
  function fill(box) { [].forEach.call((box || document).querySelectorAll('[data-toon]'), function (e) { e.textContent = ''; e.appendChild(el(e.getAttribute('data-toon'), Number(e.getAttribute('data-size')) || 48)); }); }

  root.Toons = { has: has, draw: draw, person: person, el: el, fill: fill, star: star, things: T, folk: FOLK };
})(window);
