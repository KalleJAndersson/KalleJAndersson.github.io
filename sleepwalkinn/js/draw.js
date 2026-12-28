/* Sleepwalk Inn: the hotel, its five wings, the guests and the props, all drawn in code.
 * A room is 100 wide and 124 high in these drawings, with 0, 0 in the middle and the carpet at y = 50. */
(function (root) {
  'use strict';
  var K = root.PlayKit, A = root.Art, P = A.P, R = A.R, O = A.O, D = A.D, lin = A.lin, both = A.both, rnd = A.rnd;
  var INK = '#2a1e3a', FLOOR = 50;
  // Each guest: nightclothes, darker, light; also on their own bed
  var WHO = [
    { c: '#f0524f', d: '#b82f3c', l: '#ffb3a6', skin: '#ffd9bd', hair: '#8a4a2a' },
    { c: '#3f8ef0', d: '#2460b8', l: '#b4d8ff', skin: '#c98a5e', hair: '#2a2030' },
    { c: '#ffc531', d: '#cf8a10', l: '#fff0b4', skin: '#ffe0c8', hair: '#f4f0ea' },
    { c: '#3dbd74', d: '#1f8450', l: '#bdf2cf', skin: '#8a5a3c', hair: '#1c1620' },
    { c: '#b06cf0', d: '#7a3cc0', l: '#e4ccff', skin: '#ffd2b0', hair: '#e8843a' }
  ];
  // Each wing: sky from the top down, wall paper, pattern, panel, wood, wood in light, trim, roof
  var WINGS = [
    { name: 'The Old Wing', sky: ['#0f4a52', '#2f8a7c', '#f0c48a'], wall: ['#a63f4c', '#8a2f40'], pat: 'rgba(255,214,160,.16)', panel: '#6a3a2c', wood: '#7a4628', top: '#e8b070', trim: '#f4d9a0', roof: ['#3d5a6a', '#2a4252'], out: '#d9b88a' },
    { name: 'The Palm Wing', sky: ['#0a5c78', '#16a0a0', '#ffd08a'], wall: ['#2f9a86', '#1f7a70'], pat: 'rgba(214,255,206,.2)', panel: '#c08a4a', wood: '#a86a30', top: '#f0cc80', trim: '#fff0c0', roof: ['#d99a4a', '#a86a2a'], out: '#f4dcae' },
    { name: 'The Alpine Wing', sky: ['#2a6ab0', '#86c4ec', '#f4e4f0'], wall: ['#c4553a', '#a43f2c'], pat: 'rgba(255,240,220,.2)', panel: '#5c3a28', wood: '#6e4226', top: '#dca468', trim: '#fff6e6', roof: ['#f4f9ff', '#bcd4ec'], out: '#8a5636' },
    { name: 'The Deep Wing', sky: ['#1cb0c0', '#0f7a9c', '#0a4a72'], wall: ['#2a6a9c', '#1c4f80'], pat: 'rgba(170,240,255,.18)', panel: '#1c3f60', wood: '#b0763a', top: '#ffd27a', trim: '#ffe6a8', roof: ['#e08a4a', '#b05a2c'], out: '#d99a50' },
    { name: 'The Star Wing', sky: ['#0a1436', '#24407a', '#d98a6a'], wall: ['#3c4a8c', '#2a3670'], pat: 'rgba(255,224,140,.26)', panel: '#7a4a5c', wood: '#8a4c3c', top: '#f0b48a', trim: '#ffe0a0', roof: ['#c4704a', '#8a4430'], out: '#e0b49a' }
  ];

  // ---------- small marks: one per guest, so that nobody has to tell colours apart ----------
  function mark(c, i, x, y, r, color) {
    c.save(); c.translate(x, y); c.scale(r / 10, r / 10); c.fillStyle = color; c.beginPath();
    if (i === 0) { for (var k = 0; k < 10; k++) { var a = -1.571 + k * 0.6283, q = k % 2 ? 4.4 : 10.5; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } }
    else if (i === 1) { c.arc(0, 0, 9.5, 0.7, 5.6); c.quadraticCurveTo(-3, 0, 7.3, 6.1); }
    else if (i === 2) { c.moveTo(0, 9); c.bezierCurveTo(-16, -2, -8, -13, 0, -5); c.bezierCurveTo(8, -13, 16, -2, 0, 9); }
    else if (i === 3) { [[0, -5], [-5, 3], [5, 3]].forEach(function (p) { c.moveTo(p[0] + 5.2, p[1]); c.arc(p[0], p[1], 5.2, 0, 7); }); c.rect(-1.4, 2, 2.8, 9); }
    else { c.moveTo(0, -10); c.lineTo(9, 0); c.lineTo(0, 10); c.lineTo(-9, 0); }
    c.closePath(); c.fill(); c.restore();
  }

  // ---------- the guests ----------
  // pose: 0 and 1 walking, 2 arms up (falling), 3 awake and cross, 4 one eye open (walking)
  function body(c, i, pose) {
    var w = WHO[i], step = pose === 1 ? -1 : 1, up = pose === 2, cross = pose === 3, wide = [24, 17, 19, 20, 18][i], tall = [0, -12, 4, -4, 6][i], hy = -22 + tall, L = '#fff';
    // slippers and legs
    if (up) { P(c, 'M-8 36 L-14 48 M8 36 L15 46', null, w.skin, 7); O(c, -16, 49, 8, 5, w.d, 0.3); O(c, 18, 47, 8, 5, w.d, -0.4); }
    else if (cross) both(function (s) { P(c, 'M' + s * 8 + ' 34 V48', null, w.skin, 7); O(c, s * 9 + 2, 49, 9, 5, w.d); });
    else { P(c, 'M-2 34 L' + (-9 * step) + ' 47 M2 34 L' + 9 * step + ' 47', null, w.skin, 7); O(c, -9 * step + 3, 49, 9, 5, w.d); O(c, 9 * step + 3, 49, 9, 5, w.d); }
    // the arm behind
    var ay = -2 + tall * 0.6; if (up) P(c, 'M-12 ' + ay + ' L-27 ' + (ay - 20), null, w.d, 9); else if (!cross) P(c, 'M8 ' + (ay - 1) + ' L35 ' + (ay - 5), null, w.d, 9);
    // the nightshirt
    var t = -10 + tall; P(c, 'M' + -wide * 0.62 + ' ' + t + ' Q0 ' + (t - 9) + ' ' + wide * 0.62 + ' ' + t + ' L' + (wide + 3) + ' 38 Q0 45 ' + -(wide + 3) + ' 38Z', lin(c, t, 40, w.c, w.c, w.d));
    c.save(); c.beginPath(); c.moveTo(-wide * 0.62, t); c.lineTo(wide * 0.62, t); c.lineTo(wide + 3, 38); c.quadraticCurveTo(0, 45, -wide - 3, 38); c.clip();
    if (i === 1 || i === 3) for (var x = -30; x < 30; x += 11) { c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(x, t - 8, 4.5, 70); } else if (i === 4) for (x = 0; x < 9; x++) D(c, -20 + x % 3 * 18 + (x > 2 && x < 6 ? 9 : 0), t + 8 + Math.floor(x / 3) * 16, 3.2, 'rgba(255,255,255,.4)');
    c.fillStyle = L; c.globalAlpha = 0.85; c.fillRect(-40, 34, 80, 3.4); c.globalAlpha = 1; c.restore();
    mark(c, i, 1, 18 + tall * 0.4, 8, L);
    // head
    var hr = i === 4 ? 17 : 18; D(c, 0, hy - 9, hr + 2, INK); D(c, 0, hy - 9, hr, w.skin);
    if (i === 0) { P(c, 'M-15 ' + (hy - 14) + ' Q-20 ' + hy + ' -12 ' + (hy + 3) + ' Q-9 ' + (hy - 8) + ' -9 ' + (hy - 18) + 'Z', w.hair); }                                          // the major
    if (i === 1) { both(function (s) { [0, 1].forEach(function (j) { D(c, s * 17 - 1, hy - 14 + j * 10, 6, w.hair); D(c, s * 17 - 1, hy - 14 + j * 10, 2.6, '#ff8ac0'); }); }); }                // the lady in curlers
    if (i === 2) { P(c, 'M-12 ' + (hy - 3) + ' Q-16 ' + (hy + 20) + ' 4 ' + (hy + 30) + ' Q22 ' + (hy + 18) + ' 17 ' + (hy - 4) + ' Q4 ' + (hy + 4) + ' -12 ' + (hy - 3) + 'Z', w.hair); }                 // grandad
    if (i === 3) { D(c, -13, hy - 14, 8, w.hair); D(c, -16, hy - 4, 7, w.hair); D(c, -12, hy + 4, 6, w.hair); }
    if (i === 4) { P(c, 'M-14 ' + (hy - 12) + ' L-23 ' + (hy + 3) + ' L-10 ' + (hy - 1) + 'Z', w.hair); }                                                                              // the girl with plaits
    O(c, 9, hy - 1, 5, 3, 'rgba(255,90,90,.35)');
    var eye = hy - 9;
    if (cross) { both(function (s) { O(c, 4 + s * 6.5, eye, 4.4, 5, '#fff'); D(c, 4 + s * 6.5, eye + 1, 2.4, INK); P(c, 'M' + (4 + s * 2) + ' ' + (eye - 5) + ' L' + (4 + s * 11) + ' ' + (eye - 9), null, INK, 2.8); }); P(c, 'M-2 ' + (hy + 4) + ' Q4 ' + (hy - 1) + ' 10 ' + (hy + 4), null, INK, 2.6); }
    else { P(c, 'M-4 ' + eye + ' q4 4 8 0', null, INK, 2.5); if (pose === 4) { D(c, 12, eye, 5.4, '#fff'); D(c, 13, eye, 2.6, INK); } else P(c, 'M9 ' + eye + ' q4 4 7 0', null, INK, 2.5); if (i !== 2) O(c, 9, hy + 1.5, up ? 3.6 : 2.4, up ? 4.6 : 2.4, '#a03a4a'); }
    if (i === 0) P(c, 'M0 ' + (hy - 1) + ' Q9 ' + (hy - 8) + ' 18 ' + (hy - 2) + ' Q12 ' + (hy + 2) + ' 9 ' + (hy - 1) + ' Q5 ' + (hy + 3) + ' 0 ' + (hy - 1) + 'Z', w.hair);
    if (i === 2) P(c, 'M2 ' + (hy + 1) + ' Q9 ' + (hy - 5) + ' 17 ' + hy, null, '#d8d2c6', 3);
    // the nightcap
    var top = hy - 21; P(c, 'M-18 ' + (top + 6) + ' Q-14 ' + (top - 20) + ' 2 ' + (top - 20) + ' Q-24 ' + (top - 30) + ' -31 ' + (top + 4) + ' Q-22 ' + (top - 8) + ' -18 ' + (top + 6) + 'Z M-18 ' + (top + 6) + ' Q-14 ' + (top - 18) + ' 0 ' + (top - 20) + ' Q15 ' + (top - 16) + ' 18 ' + (top + 6) + 'Z', w.c, INK, 2);
    R(c, -20, top + 1, 40, 8, 4, '#fff'); D(c, -31, top + 6, 5.5, '#fff');
    // the arm in front
    if (up) { P(c, 'M11 ' + ay + ' L27 ' + (ay - 21), null, w.c, 10); D(c, 29, ay - 24, 5.5, w.skin); D(c, -29, ay - 23, 5.5, w.skin); }
    else if (cross) { P(c, 'M-17 ' + (ay + 4) + ' Q-24 ' + (ay + 16) + ' -13 ' + (ay + 19) + ' M17 ' + (ay + 4) + ' Q25 ' + (ay + 16) + ' 14 ' + (ay + 19), null, w.d, 9); }
    else { P(c, 'M2 ' + (ay + 4) + ' L31 ' + (ay + 3), null, w.l, 10); P(c, 'M2 ' + (ay + 4) + ' L31 ' + (ay + 3), null, w.c, 7); D(c, 36, ay + 3, 5.6, w.skin); D(c, 40, ay - 6, 5, w.skin); }
  }
  function guest(i, pose, size) { return A.unit('guest' + i + pose, 116, 156, size, function (c) { c.translate(0, 14); body(c, i, pose); }); }

  function bed(i, state, size) {       // state: 0 empty, 1 somebody in it, asleep
    return A.unit('bed' + i + state, 110, 100, size, function (c) {
      var w = WHO[i]; c.translate(0, 0); O(c, 0, 48, 46, 5, 'rgba(20,10,30,.3)');
      R(c, -48, -2, 8, 50, 4, '#5c3320'); R(c, 40, 14, 8, 34, 4, '#5c3320'); D(c, -44, -4, 6, '#ffd27a'); D(c, 44, 13, 5, '#ffd27a'); R(c, -44, 30, 88, 9, 4, '#7a4628');
      R(c, -42, 19, 84, 14, 6, '#fffaf0'); R(c, -41, 9, 28, 15, 7, '#fff'); R(c, -41, 9, 28, 15, 7, 'rgba(160,180,220,.25)'); R(c, -40, 8, 26, 13, 6, '#fff');
      if (state) { c.save(); c.translate(-26, 6); c.rotate(-0.12); D(c, 0, 0, 14, INK); D(c, 0, 0, 12.4, w.skin); P(c, 'M-8 1 q3 3 6 0 M3 1 q3 3 6 0', null, INK, 2.2); O(c, 1, 7, 2, 2, '#a03a4a'); if (i === 2) O(c, 2, 10, 10, 5, w.hair); if (i === 0) O(c, 1, 5, 7, 2.4, w.hair); P(c, 'M-13 -4 Q-8 -20 4 -18 Q12 -15 13 -3Z', w.c); R(c, -14, -6, 28, 5.5, 2.7, '#fff'); c.restore(); }
      var h = state ? 2 : 13; P(c, 'M-14 ' + (h + 6) + ' Q10 ' + (h - 6) + ' 43 ' + (h + 8) + ' L43 37 Q14 42 -14 37Z', lin(c, h, 38, w.c, w.d)); P(c, 'M-14 ' + (h + 6) + ' Q-8 ' + (h + 2) + ' -4 ' + (h + 2) + ' L-4 38 L-14 37Z', w.l);
      D(c, 20, h + 17, 11, 'rgba(255,255,255,.95)'); mark(c, i, 20, h + 17, 8, w.d);
    });
  }

  // ---------- the props ----------
  var PROPS = {
    L: function (c) { both(function (s) { P(c, 'M' + s * 17 + ' 52 L' + s * 15 + ' -84', null, INK, 10); P(c, 'M' + s * 17 + ' 52 L' + s * 15 + ' -84', null, '#f0b04a', 6.5); }); for (var y = 40; y > -80; y -= 17) { P(c, 'M-16 ' + y + ' H16', null, INK, 8.5); P(c, 'M-16 ' + y + ' H16', null, '#ffd27a', 5); } },
    M: function (c) { R(c, -45, 26, 90, 25, 10, INK); R(c, -42.5, 28.5, 85, 20, 8, '#fff6e4'); for (var x = -35; x < 38; x += 14) { c.fillStyle = '#5aa8e8'; c.fillRect(x, 28.5, 5.5, 20); } R(c, -42.5, 28.5, 85, 6, 3, 'rgba(255,255,255,.75)'); [-21, 0, 21].forEach(function (x) { D(c, x, 38, 2.2, '#e0803a'); }); },
    P: function (c) { P(c, 'M-34 50 L24 74 M34 50 L-24 74', null, '#8a94a8', 5); P(c, 'M-58 47 H46 Q60 47 60 53 Q60 58 46 58 H-58Z', '#e8586a', INK, 3); P(c, 'M-56 49 H46 Q56 49 57 52 H-56Z', '#ffb0b0'); for (var x = -46; x < 46; x += 15) D(c, x, 54.5, 1.9, '#fff'); },
    T: function (c) { [[-32, -20, 4], [-10, -26, 0], [12, -20, 4]].forEach(function (q, i) { P(c, 'M' + q[0] + ' ' + (q[1] + (i === 1 ? 6 : 0)) + ' L' + (q[0] + 21) + ' ' + (q[1] + (i === 1 ? 0 : 6)) + ' V' + (i === 1 ? 46 : 51) + ' L' + q[0] + ' ' + (i === 1 ? 51 : 46) + 'Z', i % 2 ? '#fff0cc' : '#ffdc9a', INK, 3); }); P(c, 'M-26 30 q-3 -20 6 -32 M-24 12 l-6 -5 M-22 2 l8 -3', null, '#c4483a', 3); D(c, -18, -5, 4.4, '#f0708a'); D(c, -28, 6, 3.6, '#f0708a'); P(c, 'M18 34 q8 -18 5 -36 M22 14 l7 -5', null, '#c4483a', 3); D(c, 23, -5, 4.6, '#f0708a'); D(c, 28, 8, 3.6, '#f0708a'); P(c, 'M-6 38 Q0 20 6 38', null, '#4aa07a', 4); D(c, 0, 8, 7, '#ff9a4a'); },
    U: function (c, gone) { if (!gone) { P(c, 'M5 40 L16 -26 q2 -10 -7 -11', null, INK, 7); P(c, 'M5 40 L16 -26 q2 -10 -7 -11', null, '#ffcf4a', 3.6); P(c, 'M-2 34 L2 -14 Q9 -26 16 -12 L10 34Z', '#ff5f8a', INK, 3); P(c, 'M4 32 L8 -16', null, '#ffb0c8', 3); } P(c, 'M-17 18 H19 L15 51 H-13Z', '#4a7ac0', INK, 3); P(c, 'M-14 27 H17 M-13 41 H15', null, '#a4d0ff', 3.4); },
    R: function (c) { O(c, 0, 49, 47, 7.5, INK); O(c, 0, 48, 45, 6.4, '#d9465a'); O(c, 0, 48, 36, 4.6, '#ffd27a'); O(c, 0, 48, 28, 3.4, '#2f9a86'); O(c, 0, 48, 13, 1.7, '#fff0cc'); both(function (s) { for (var i = -1; i < 2; i++) P(c, 'M' + s * 45 + ' ' + (48 + i * 3) + ' l' + s * 7 + ' ' + i * 2, null, '#ffd27a', 2); }); }
  };
  function prop(k, size, gone) { return A.unit('prop' + k + (gone ? 'x' : ''), 128, 160, size, function (c) { PROPS[k](c, gone); }); }
  // For the tray: the same thing, fitted to a square.
  var FIT = { L: [0.44, 16], M: [0.62, -38], P: [0.5, -58], T: [0.72, -12], U: [0.72, -8], R: [0.6, -48] };
  function icon(k, px) { var cv = document.createElement('canvas'), c = cv.getContext('2d'), f = FIT[k]; cv.width = cv.height = px * 2; c.scale(px / 50, px / 50); c.translate(50, 50); c.scale(f[0] * 1.45, f[0] * 1.45); c.translate(0, f[1]); PROPS[k](c); return cv; }
  function openUmb(size) { return A.unit('umb', 110, 100, size, function (c) { P(c, 'M0 -8 V44 q0 8 8 6', null, INK, 6); P(c, 'M0 -8 V44 q0 8 8 6', null, '#ffcf4a', 3); P(c, 'M-48 0 Q-42 -42 0 -44 Q42 -42 48 0 Q36 -9 24 0 Q12 -9 0 0 Q-12 -9 -24 0 Q-36 -9 -48 0Z', '#ff5f8a', INK, 3); P(c, 'M-24 0 Q-18 -34 0 -43 Q18 -34 24 0 Q12 -9 0 0 Q-12 -9 -24 0Z', '#ffb0c8'); D(c, 0, -46, 4, '#ffcf4a'); }); }

  // ---------- fixed things ----------
  function door(size, turn) {      // the revolving door, 4 pictures
    return A.unit('rev' + turn, 104, 130, size, function (c) {
      R(c, -41, -56, 82, 108, 12, '#8a5a2a'); R(c, -36, -50, 72, 101, 9, '#143a4c'); c.fillStyle = lin(c, -50, 50, 'rgba(190,240,255,.6)', 'rgba(120,190,220,.35)'); K.box(c, -36, -50, 72, 101, 9); c.fill();
      var a = turn / 4 * Math.PI / 2; [0, 1, 2, 3].forEach(function (i) { var x = Math.cos(a + i * Math.PI / 2) * 33; P(c, 'M0 -48 L' + x + ' -46 V48 L0 50Z', 'rgba(220,250,255,' + (0.18 + 0.12 * Math.abs(Math.sin(a + i * Math.PI / 2))) + ')', '#ffd27a', 3); });
      P(c, 'M0 -50 V50', null, '#ffd27a', 5); R(c, -45, -62, 90, 14, 6, '#ffd27a'); P(c, 'M-22 -55 H-6 M-12 -59 L-6 -55 L-12 -51 M22 -55 H8', null, '#8a4a1a', 3); R(c, -40, 47, 80, 5, 2, '#ffd27a');
    });
  }
  function hall(size, open) { return A.unit('hall' + open, 84, 130, size, function (c) { R(c, -31, -44, 62, 96, 6, '#f4d9a0'); R(c, -26, -39, 52, 90, 4, open ? '#1a1024' : '#8a4a2a'); if (open) { c.drawImage(A.glow(100, 'rgba(255,190,90,.5)'), -36, -30, 72, 84); P(c, 'M-26 -39 L-40 -33 V56 L-26 51Z', '#9a5a34', INK, 2); D(c, -36, 10, 2.6, '#ffd27a'); } }); }
  function liftCab(size, open) { return A.unit('cab' + open, 96, 130, size, function (c) { R(c, -36, -50, 72, 102, 6, '#c08a3a'); R(c, -30, -43, 60, 94, 3, '#3a2430'); c.drawImage(A.glow(100, 'rgba(255,214,130,.8)'), -44, -76, 88, 100); if (!open) { for (var x = -30; x <= 30; x += 10) P(c, 'M' + x + ' -43 V50', null, '#ffd27a', 2.4); P(c, 'M-30 -20 L30 20 M-30 20 L30 -20', null, '#ffd27a', 2); } R(c, -36, -56, 72, 9, 4, '#ffe6a8'); }); }

  // ---------- outside ----------
  function pine(c, x, y, s, a, b) { for (var i = 0; i < 3; i++) P(c, 'M' + x + ' ' + (y - s * (1 - i * 0.24)) + ' L' + (x + s * (0.2 + i * 0.09)) + ' ' + (y - s * (0.52 - i * 0.22)) + ' H' + (x - s * (0.2 + i * 0.09)) + 'Z', i ? a : b); }
  function outside(c, w, h, z, ground) {
    var W = WINGS[z], i, x, y, s; c.fillStyle = lin.apply(null, [c, 0, h].concat(W.sky)); c.fillRect(0, 0, w, h);
    if (z === 0) {      // a park with clipped hedges and a low sun
      c.drawImage(A.glow(400, 'rgba(255,240,190,.75)'), w * 0.72 - 190, h * 0.16 - 190, 380, 380); D(c, w * 0.72, h * 0.16, 30, '#fff4d0');
      for (i = 0; i < w / 46 + 1; i++) { x = i * 46 + rnd(i) * 20; s = 60 + rnd(i + 9) * 70; O(c, x, ground - s * 0.35, 38, s, i % 2 ? '#22685c' : '#2a7a68'); }
      for (i = 0; i < w / 90 + 1; i++) { x = i * 90 + 20; D(c, x, ground - 62, 18, '#174c46'); D(c, x, ground - 92, 12, '#174c46'); O(c, x, ground - 14, 30, 26, '#174c46'); D(c, x - 5, ground - 66, 7, 'rgba(255,230,170,.2)'); }
      c.fillStyle = lin(c, ground, h, '#2f8a5c', '#14503f'); c.fillRect(0, ground, w, h - ground);
    } else if (z === 1) {
      D(c, w * 0.24, h * 0.2, 34, '#ffe9b0'); c.drawImage(A.glow(400, 'rgba(255,220,140,.6)'), w * 0.24 - 170, h * 0.2 - 170, 340, 340);
      c.fillStyle = lin(c, ground - h * 0.16, h, '#0f8a94', '#0a5468'); c.fillRect(0, ground - h * 0.16, w, h); for (i = 0; i < 26; i++) R(c, rnd(i) * w, ground - h * 0.15 + rnd(i + 5) * h * 0.14, 30 + rnd(i + 8) * 40, 2.4, 1, 'rgba(255,240,190,.35)');
      for (i = 0; i < w / 120 + 1; i++) { x = i * 130 + rnd(i) * 60; s = 150 + rnd(i + 3) * 160; y = ground + 10; P(c, 'M' + x + ' ' + y + ' Q' + (x + 14) + ' ' + (y - s * 0.5) + ' ' + (x + 34) + ' ' + (y - s), null, '#6a4a34', 11); for (var k = 0; k < 7; k++) { var a = -3.3 + k * 0.6; P(c, 'M' + (x + 34) + ' ' + (y - s) + ' q' + Math.cos(a) * 34 + ' ' + (Math.sin(a) * 34 - 20) + ' ' + Math.cos(a) * 74 + ' ' + (Math.sin(a) * 40 + 22), null, k % 2 ? '#0f5a4a' : '#177a58', 10); } }
      c.fillStyle = lin(c, ground, h, '#f0cc8a', '#b8804a'); c.fillRect(0, ground, w, h - ground);
    } else if (z === 2) {
      for (i = -1; i < w / 210 + 1; i++) { x = i * 210 + rnd(i + 4) * 60; s = h * (0.42 + rnd(i + 7) * 0.26); P(c, 'M' + x + ' ' + ground + ' L' + (x + 170) + ' ' + (ground - s) + ' L' + (x + 350) + ' ' + ground + 'Z', i % 2 ? '#5a8ac4' : '#6a9ad0'); P(c, 'M' + (x + 170) + ' ' + (ground - s) + ' l48 ' + s * 0.27 + ' l-24 -8 l-18 22 l-20 -24 l-30 18Z', '#fff'); }
      for (i = 0; i < w / 34 + 1; i++) pine(c, i * 34 + rnd(i) * 16, ground + 6, 70 + rnd(i + 30) * 70, '#2a5a70', '#356a80');
      c.fillStyle = lin(c, ground, h, '#ffffff', '#b4cfe8'); c.fillRect(0, ground, w, h - ground); for (i = 0; i < 90; i++) D(c, rnd(i) * w, rnd(i + 200) * h, 1 + rnd(i + 300) * 2, 'rgba(255,255,255,.85)');
    } else if (z === 3) {
      for (i = 0; i < 7; i++) { x = w * (0.05 + i * 0.16); P(c, 'M' + x + ' -10 L' + (x + 50) + ' -10 L' + (x - 60 + i * 12) + ' ' + h + ' L' + (x - 170 + i * 12) + ' ' + h + 'Z', 'rgba(190,255,250,.08)'); }
      for (i = 0; i < 30; i++) A.ring(c, rnd(i + 50) * w, rnd(i + 90) * h, 3 + rnd(i) * 8, 'rgba(220,255,255,.5)', 1.8);
      for (i = 0; i < 16; i++) { x = rnd(i + 12) * w; y = rnd(i + 31) * h * 0.8; s = i % 2 ? 1 : -1; O(c, x, y, 15, 8, ['#ffb04a', '#ff7a8a', '#ffe07a'][i % 3]); P(c, 'M' + (x - s * 12) + ' ' + y + ' l' + -s * 13 + ' -8 v16Z', ['#ffb04a', '#ff7a8a', '#ffe07a'][i % 3]); D(c, x + s * 8, y - 2, 2, INK); }
      for (i = 0; i < w / 26 + 1; i++) { x = i * 26 + rnd(i) * 12; s = 50 + rnd(i + 60) * 130; P(c, 'M' + x + ' ' + (ground + 8) + ' q-14 ' + -s * 0.3 + ' 0 ' + -s * 0.55 + ' q12 ' + -s * 0.2 + ' 2 ' + -s * 0.45, null, ['#1a8a6a', '#e0607a', '#2aa07a'][i % 3], 7); }
      c.fillStyle = lin(c, ground, h, '#d9c08a', '#7a7a78'); c.fillRect(0, ground, w, h - ground);
    } else {
      for (i = 0; i < w * h / 2600; i++) D(c, rnd(i) * w, rnd(i + 700) * h * 0.85, 0.7 + rnd(i + 300) * 1.6, 'rgba(255,250,230,.9)');
      [[0.06, 0.12], [0.78, 0.1], [0.84, 0.5], [0.03, 0.56]].forEach(function (q, j) { var pts = [], n = 5; for (i = 0; i < n; i++) pts.push([q[0] * w + i * 24 + rnd(i + j * 9) * 10, q[1] * h + rnd(i * 3 + j * 7) * 70]); P(c, 'M' + pts.map(function (p) { return p.join(' '); }).join(' L'), null, 'rgba(255,220,140,.5)', 1.6); pts.forEach(function (p) { D(c, p[0], p[1], 3.4, '#ffe7a6'); }); });
      for (i = 0; i < w / 60 + 2; i++) { x = i * 60 - 20 + rnd(i) * 30; D(c, x, ground + 6, 44 + rnd(i + 5) * 22, i % 2 ? '#e8a48c' : '#f0b89a'); } c.fillStyle = lin(c, ground, h, '#f4c4a4', '#a86a7a'); c.fillRect(0, ground + 14, w, h - ground);
    }
  }

  // ---------- one room ----------
  function paper(c, z, x, y, w, h) {
    var W = WINGS[z], i, j; c.fillStyle = lin(c, y, y + h, W.wall[0], W.wall[1]); c.fillRect(x, y, w, h); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = W.pat;
    if (z === 0) for (i = 0; i < 5; i++) c.fillRect(x + i * w / 5, y, w / 10, h);
    else if (z === 1) for (i = 0; i < 5; i++) for (j = 0; j < 4; j++) { c.save(); c.translate(x + (i + (j % 2 ? 0.5 : 0)) * w / 4, y + j * h / 4 + 8); c.rotate(0.7); c.beginPath(); c.ellipse(0, 0, w * 0.1, w * 0.035, 0, 0, 7); c.fill(); c.rotate(-1.4); c.beginPath(); c.ellipse(0, 0, w * 0.1, w * 0.035, 0, 0, 7); c.fill(); c.restore(); }
    else if (z === 2) { for (i = 0; i < 4; i++) { c.fillRect(x + i * w / 4, y, w / 9, h); c.fillRect(x, y + i * w / 4, w, w / 9); } }
    else if (z === 3) for (i = 0; i < 6; i++) for (j = 0; j < 7; j++) { c.beginPath(); c.arc(x + (i + (j % 2 ? 0.5 : 0)) * w / 5, y + j * h / 7, w / 10, 0, 3.15); c.strokeStyle = W.pat; c.lineWidth = 1.6; c.stroke(); }
    else for (i = 0; i < 9; i++) mark(c, i % 3 ? 4 : 0, x + (i % 3 + 0.3 + (Math.floor(i / 3) % 2) * 0.4) * w / 3, y + (Math.floor(i / 3) + 0.4) * h / 3.6, w * (i % 3 ? 0.022 : 0.045), W.pat);
    c.restore();
  }
  // What hangs on the wall: kind from the room's own number, so it is the same every time
  function decor(c, z, k) {
    if (k === 0) { R(c, -23, -44, 46, 52, z === 3 ? 23 : 5, WINGS[z].trim); var y = z === 3 ? 23 : 3; c.save(); K.box(c, -18, -39, 36, 42, z === 3 ? 18 : 3); c.clip(); c.fillStyle = lin(c, -40, 4, WINGS[z].sky[0], WINGS[z].sky[1]); c.fillRect(-20, -40, 40, 46); D(c, 8, -24, 7, '#fff2c0'); O(c, -8, 4, 22, 12, WINGS[z].sky[2]); c.restore(); P(c, 'M0 -39 V3 M-18 -18 H18', null, WINGS[z].trim, 2.6); }
    if (k === 1) { R(c, -22, -36, 44, 30, 3, '#ffd27a'); R(c, -18, -32, 36, 22, 2, ['#9ad0c4', '#ffb08a', '#cfe6fa', '#ffdc9a', '#5a6ab4'][z]); O(c, 2, -14, 14, 6, 'rgba(40,30,70,.45)'); P(c, 'M-10 -14 L4 -28 V-14Z', '#fff'); P(c, 'M6 -14 V-25 L14 -14Z', '#f4766a'); P(c, 'M-12 -13 H16 L12 -9 H-8Z', '#7a4628'); }
    if (k === 2) { c.drawImage(A.glow(120, 'rgba(255,214,120,.75)'), -46, -62, 92, 92); P(c, 'M0 -4 V-14 M-6 -4 H6', null, '#ffd27a', 3); P(c, 'M-12 -14 L-7 -29 H7 L12 -14Z', '#fff0c0'); }
    if (k === 3) { R(c, -10, 28, 20, 23, 4, '#c4703a'); R(c, -13, 26, 26, 7, 3, '#e08a4a'); for (var i = 0; i < 7; i++) { var a = -2.9 + i * 0.44; P(c, 'M0 27 q' + Math.cos(a) * 14 + ' ' + (Math.sin(a) * 26 - 6) + ' ' + Math.cos(a) * 27 + ' ' + Math.sin(a) * 40, null, i % 2 ? '#2f9a5a' : '#52bd74', 5); } }
    if (k === 4) { D(c, 0, -22, 16, '#ffd27a'); D(c, 0, -22, 13, '#fffaf0'); P(c, 'M0 -22 V-31 M0 -22 L6 -18', null, INK, 2.4); D(c, 0, -22, 1.8, INK); }
  }
  // Furniture on the floor; never looks like a prop, and stands in the shade
  function furniture(c, z, k) {
    var a = ['#5a7a6a', '#d07a4a', '#4a6a9a', '#c4605a', '#8a5aa0'][z], l = ['#7a9c8a', '#eca070', '#6e90c4', '#e0867a', '#ac7cc4'][z];
    if (k === 0) { R(c, -26, 6, 52, 38, 12, a); R(c, -20, 10, 40, 24, 8, l); R(c, -30, 22, 13, 24, 6, a); R(c, 17, 22, 13, 24, 6, a); R(c, -19, 30, 38, 11, 5, l); both(function (s) { P(c, 'M' + s * 22 + ' 45 v6', null, '#4a2a18', 5); }); }
    if (k === 1) { R(c, -27, -12, 54, 63, 3, '#5c3420'); [[-8, 0], [13, 3], [34, 6]].forEach(function (q) { c.fillStyle = '#2f1a14'; c.fillRect(-23, q[0], 46, 17); for (var i = 0; i < 8; i++) { var h = 10 + rnd(i + q[1]) * 6; R(c, -22 + i * 5.7, q[0] + 17 - h, 4.8, h, 1, ['#d9785a', '#e8c06a', '#6aa08a', '#7a8ac4', '#c46a8a'][Math.floor(rnd(i * 3 + q[1]) * 5)]); } }); }
    if (k === 2) { P(c, 'M-22 20 H22 M-15 20 L-18 50 M15 20 L18 50', null, '#5c3420', 6); P(c, 'M-8 17 Q-13 2 -4 -3 H4 Q13 2 8 17Z', '#a4d4e8'); [[-10, -16, '#ff9ab4'], [9, -18, '#ffe07a'], [0, -26, '#fff']].forEach(function (q) { P(c, 'M0 -2 Q' + q[0] / 2 + ' -8 ' + q[0] + ' ' + q[1], null, '#4aa06a', 2.6); D(c, q[0], q[1], 6, q[2]); D(c, q[0], q[1], 2.4, '#e8903a'); }); }
    if (k === 3) { R(c, -13, -46, 26, 97, 5, '#6a3a20'); R(c, -17, -50, 34, 9, 4, '#8a5030'); D(c, 0, -28, 10.5, '#ffd27a'); D(c, 0, -28, 8.4, '#fffaf0'); P(c, 'M0 -28 V-34 M0 -28 L4 -26', null, INK, 1.8); R(c, -7, -12, 14, 42, 3, '#2f1a14'); P(c, 'M0 -12 V14', null, '#ffd27a', 2); D(c, 0, 16, 5, '#ffd27a'); }
  }
  // The whole hotel: shell, rooms, floors. b: { x, y, cw, ch } of the top left room; draws once, then it is only copied.
  function hotel(c, L, z, b, bare) {
    var W = WINGS[z], cw = b.cw, ch = b.ch, w = cw * L.w, h = ch * L.h, k = cw / 100, ky = ch / 124, m = Math.max(6, 9 * k), x, y, X, Y, i, slab = Math.max(5, 9 * ky);
    c.fillStyle = 'rgba(10,10,40,.25)'; c.beginPath(); c.ellipse(b.x + w / 2, b.y + h + m + 6, w * 0.6, 12, 0, 0, 7); c.fill();
    // roof
    var rh = Math.min(b.y - b.top, 62 * k + 16); if (rh > 8) {
      if (z === 3 || z === 4) { P(c, 'M' + (b.x - m * 1.6) + ' ' + (b.y - m + 2) + ' Q' + (b.x + w * 0.1) + ' ' + (b.y - rh) + ' ' + (b.x + w / 2) + ' ' + (b.y - rh) + ' Q' + (b.x + w * 0.9) + ' ' + (b.y - rh) + ' ' + (b.x + w + m * 1.6) + ' ' + (b.y - m + 2) + 'Z', lin(c, b.y - rh, b.y, W.roof[0], W.roof[1])); }
      else P(c, 'M' + (b.x - m * 2.6) + ' ' + (b.y - m + 2) + ' L' + (b.x + w * 0.12) + ' ' + (b.y - rh) + ' H' + (b.x + w * 0.88) + ' L' + (b.x + w + m * 2.6) + ' ' + (b.y - m + 2) + 'Z', lin(c, b.y - rh, b.y, W.roof[0], W.roof[1]));
      for (i = 0; i < L.w; i++) { X = b.x + (i + 0.5) * cw; Y = b.y - m - rh * 0.26; if (rh > 26 && i % 2 === 0) { R(c, X - 9 * k - 2, Y - 15 * k, 18 * k + 4, 22 * k, 9 * k, W.trim); R(c, X - 7 * k, Y - 12 * k, 14 * k, 18 * k, 7 * k, '#ffe9a0'); } }
    }
    R(c, b.x - m, b.y - m, w + m * 2, h + m * 2, 6, W.out); R(c, b.x - m, b.y - m, w + m * 2, 4, 2, 'rgba(255,255,255,.4)'); R(c, b.x - m * 1.7, b.y - m, w + m * 3.4, m * 0.7, 3, W.trim);
    c.save(); c.beginPath(); c.rect(b.x, b.y, w, h); c.clip();
    for (y = 0; y < L.h; y++) for (x = 0; x < L.w; x++) {
      X = b.x + x * cw; Y = b.y + (L.h - 1 - y) * ch; paper(c, z, X, Y, cw + 1, ch + 1); var n = x * 7 + y * 13 + z * 5, at = root.Rules.at(L, x, y), free = root.Rules.bedAt(L, x, y) < 0 && root.Rules.liftAt(L, x, y) < 0 && at !== 'r' && !L.guests.some(function (g) { return g[0] === x && g[1] === y; });
      c.save(); c.translate(X + cw / 2, Y + ch / 2); c.scale(k, ky);
      if (at !== '.' && !bare) { c.fillStyle = W.panel; c.globalAlpha = 0.55; c.fillRect(-51, 22, 102, 30); c.globalAlpha = 1; c.fillStyle = W.trim; c.globalAlpha = 0.6; c.fillRect(-51, 20, 102, 3); c.globalAlpha = 1; }
      if (free) {
        var d = Math.floor(rnd(n) * 5), f = Math.floor(rnd(n + 3) * 9); c.scale(1, k / ky); c.translate(0, 2);
        if (at === '#' && f < 4) { c.globalAlpha = 0.92; furniture(c, z, f); c.globalAlpha = 1; } else if (at === '#' && d === 3) decor(c, z, 3);
        if (at !== '#' || f > 3 && d !== 3 || f === 0 && d < 2) { c.translate(0, f === 0 ? -14 : -8); if (f !== 0) decor(c, z, d === 3 ? 2 : d); }
      }
      c.restore();
      c.fillStyle = lin(c, Y, Y + ch * 0.2, 'rgba(20,8,30,.4)', 'rgba(20,8,30,0)'); c.fillRect(X, Y, cw + 1, ch * 0.2);
    }
    // floors, with frayed carpet round the holes
    for (y = 0; y < L.h; y++) for (x = 0; x < L.w; x++) {
      X = b.x + x * cw; Y = b.y + (L.h - y) * ch - slab; at = root.Rules.at(L, x, y);
      if (at === '.') { c.fillStyle = lin(c, Y - ch * 0.3, Y + slab, 'rgba(14,4,26,0)', 'rgba(14,4,26,.62)'); c.fillRect(X, Y - ch * 0.3, cw, ch * 0.3 + slab); c.fillStyle = lin(c, Y + slab, Y + ch * 0.42, 'rgba(14,4,26,.62)', 'rgba(14,4,26,0)'); c.fillRect(X, Y + slab, cw, ch * 0.42 - slab); both(function (s) { if (root.Rules.at(L, x + s, y) === '.' || root.Rules.at(L, x + s, y) === '') return; var e = s < 0 ? X : X + cw; P(c, 'M' + e + ' ' + Y + ' l' + -s * cw * 0.17 + ' ' + slab * 0.35 + ' l' + s * cw * 0.09 + ' ' + slab * 0.35 + ' l' + -s * cw * 0.04 + ' ' + slab * 0.7 + ' l' + s * cw * 0.12 + ' ' + -slab * 0.2 + 'Z', W.top, W.wood, 2); }); continue; }
      c.fillStyle = W.wood; c.fillRect(X, Y, cw + 1, slab + 1); c.fillStyle = W.top; c.fillRect(X, Y, cw + 1, Math.max(2.5, slab * 0.36)); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(X, Y + slab - 1.5, cw + 1, 2);
      if (at === 's') { c.save(); c.translate(X + cw / 2, Y); c.scale(k, k); R(c, -50, -3, 100, 14, 0, '#4a2a18'); [[-46, -4, 0.06], [-13, -6, -0.08], [18, -4, 0.07]].forEach(function (q) { c.save(); c.translate(q[0], q[1]); c.rotate(q[2]); R(c, 0, -2, 29, 8, 2, '#e0a860'); D(c, 4, 1.5, 1.8, '#6a4020'); D(c, 25, 1.5, 1.8, '#6a4020'); c.restore(); }); c.restore(); }
    }
    // lift shafts
    L.lifts.forEach(function (l) { X = b.x + (l[0] + 0.5) * cw; var y1 = b.y + (L.h - 1 - l[2]) * ch + ch * 0.1, y2 = b.y + (L.h - l[1]) * ch - slab; R(c, X - 41 * k, y1 - 6 * k, 82 * k, y2 - y1 + 6 * k, 8 * k, '#ffd27a'); c.fillStyle = '#24162e'; c.fillRect(X - 36 * k, y1, 72 * k, y2 - y1); both(function (s) { c.fillStyle = 'rgba(255,210,122,.45)'; c.fillRect(X + s * 28 * k - 1, y1, 2, y2 - y1); }); });
    // walls in between
    L.walls.forEach(function (s) { var q = s.split(','); X = b.x + (+q[0] + 1) * cw; Y = b.y + (L.h - 1 - q[1]) * ch; var t = Math.max(7, 11 * k); R(c, X - t / 2, Y, t, ch, 0, W.wood); c.fillStyle = W.top; c.fillRect(X - t / 2, Y, t * 0.35, ch); R(c, X - t * 0.8, Y + ch - slab - 7 * k, t * 1.6, 7 * k, 1, W.trim); });
    c.restore();
  }

  root.Draw = { WHO: WHO, WINGS: WINGS, INK: INK, FLOOR: FLOOR, mark: mark, guest: guest, bed: bed, prop: prop, icon: icon, umbrella: openUmb, door: door, hall: hall, cab: liftCab, outside: outside, hotel: hotel, body: body };
})(window);
