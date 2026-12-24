/* Grease & Glory: the six cars, seen from the side, front to the right. Ground at y = 0, about 400 wide.
 * on: six yes or no: wheels, engine, glass, cabin, lights, paint. Without them the car is the wreck from the barn. */
(function (root) {
  'use strict';
  var A = root.Art, T = root.Things, P = A.P, R = A.R, O = A.O, D = A.D, lin = A.lin;
  var STAGES = ['wheels', 'engine', 'glass', 'cabin', 'lights', 'paint'];
  var WORDS = ['stands on its wheels', 'purrs like a cat', 'has clear windows', 'has new seats', 'has lights and chrome', 'has fresh paint'];
  var PAINTS = [['#ff6a5a', '#c41f1f'], ['#5cc4f5', '#1a6fc0'], ['#ffd65a', '#e08a0c'], ['#7ae0b8', '#17896a'], ['#c49aff', '#6a3ac4'], ['#fff6e4', '#d9bf94'], ['#ff9ac4', '#d43c80'], ['#5a6072', '#1c1f2a']];
  // body: outline; holes: windows; line: chrome strip; seat: middle of the seat; hood: middle of the engine; nose, tail: lamps
  var CARS = [
    { name: 'The Bubble', paint: 1, wheels: [[-82, 27], [84, 27]], body: 'M-146 -30 C-152 -62 -128 -82 -92 -88 C-74 -134 -22 -146 14 -142 C56 -138 82 -114 96 -88 C128 -84 148 -66 146 -30Z', holes: ['M-74 -90 C-60 -122 -26 -130 -4 -130 V-90Z', 'M8 -130 C42 -129 64 -114 78 -90 H8Z'], line: 'M-128 -72 Q0 -80 128 -70', door: 'M2 -132 V-34 M80 -90 C70 -60 74 -44 60 -34', seat: [16, -88], hood: [112, -70], nose: [136, -62], tail: [-138, -60], bump: [[150, -36], [-150, -36]] },
    { name: 'The Hauler', paint: 3, wheels: [[-104, 31], [108, 31]], body: 'M-174 -38 V-92 H-32 V-94 L-24 -146 Q-22 -156 -10 -156 H44 Q56 -156 62 -144 L80 -102 C126 -102 164 -94 170 -68 V-38Z', holes: ['M-14 -100 L-8 -140 H20 V-100Z', 'M30 -140 H42 Q48 -140 52 -132 L66 -100 H30Z'], line: 'M-174 -72 H166', door: 'M-24 -94 V-42 M70 -100 V-42', bed: true, seat: [16, -98], hood: [120, -92], nose: [160, -74], tail: [-170, -72], bump: [[174, -44], [-176, -44]] },
    { name: 'The Hot Rod', paint: 0, wheels: [[-104, 38], [118, 27]], body: 'M-158 -42 C-162 -88 -134 -100 -106 -104 L-88 -138 Q-84 -146 -72 -146 H-10 Q0 -146 4 -136 L16 -104 L52 -100 L54 -46 L136 -44 V-34 H-152Z', holes: ['M-88 -106 L-74 -132 H-46 V-106Z', 'M-36 -132 H-14 Q-8 -132 -6 -126 L2 -106 H-36Z'], line: 'M-146 -76 H50', door: 'M-40 -132 V-46 M8 -104 V-46', open: true, flames: true, seat: [-38, -104], hood: [92, -78], nose: [132, -70], tail: [-150, -78], bump: [[146, -36], null] },
    { name: 'The Cruiser', paint: 6, wheels: [[-108, 29], [112, 29]], body: 'M-182 -40 L-196 -106 L-150 -88 C-110 -88 -84 -88 -62 -88 L-52 -78 H26 L40 -90 C104 -92 166 -86 180 -64 L182 -40Z', holes: [], line: 'M-186 -66 C-90 -56 20 -72 174 -66', door: 'M34 -86 V-42 M-46 -78 V-42', top: true, seat: [-6, -78], hood: [120, -88], nose: [168, -68], tail: [-184, -84], bump: [[186, -44], [-186, -42]] },
    { name: 'The Racer', paint: 2, wheels: [[-104, 31], [110, 31]], body: 'M-178 -40 C-182 -78 -166 -88 -126 -92 L-76 -98 C-54 -124 -22 -128 6 -126 C32 -122 46 -108 60 -94 C116 -90 160 -74 182 -48 V-36 H-176Z', holes: ['M-60 -98 C-42 -115 -20 -118 -10 -118 V-98Z', 'M0 -118 C22 -115 34 -106 44 -96 L0 -98Z'], line: 'M-168 -58 H172', door: 'M-6 -118 C-14 -80 -10 -60 2 -42 M56 -92 C50 -70 50 -54 40 -42', wing: true, round: '7', seat: [-6, -98], hood: [-124, -92], nose: [160, -62], tail: [-172, -68], bump: [null, null] },
    { name: 'The Rocket', paint: 5, wheels: [[-96, 30], [116, 24]], body: 'M-164 -40 L-172 -92 C-120 -104 -60 -100 -30 -100 C0 -100 70 -98 120 -84 C160 -72 188 -52 196 -44 L186 -34 H-160Z', holes: ['M-34 -100 C-26 -128 6 -132 24 -124 C38 -118 46 -106 48 -98Z'], line: 'M-160 -66 C-60 -72 80 -72 178 -48', door: 'M-40 -100 V-42 M52 -96 V-42', fins: true, seat: [4, -98], hood: [-140, -76], nose: [170, -56], tail: [-170, -76], bump: [null, null] }
  ];

  function blocks(c, x, r) { for (var i = 0; i < 3; i++) R(c, x - 20 + (i % 2) * 5, -12 - i * 11, 34, 10, 2, ['#b8653a', '#a35430', '#c4744a'][i]); if (r > 0) P(c, 'M' + x + ' ' + -r + ' v-6', null, '#3a3f4b', 8); }
  function wheel(c, x, r, spin, nice) {
    c.save(); c.translate(x, -r); c.scale(r / 44, r / 44); c.rotate(spin || 0);
    T.tread(c, 44); if (nice) { A.ring(c, 0, 0, 33, '#fff', 6); D(c, 0, 0, 27, '#3a3f4b'); for (var i = 0; i < 5; i++) { c.rotate(1.2566); P(c, 'M-4 -6 L-9 -25 Q0 -30 9 -25 L4 -6Z', '#dfe6f0'); } A.ring(c, 0, 0, 26, '#f4f8fc', 5); D(c, 0, 0, 10, '#f4f8fc'); D(c, 0, 0, 5, '#e8541e'); }
    c.restore();
  }
  function dog(c, happy) {      // Bolt, the workshop dog, from the chest up; bottom at y = 0
    P(c, 'M-24 2 C-26 -20 -16 -26 0 -26 C16 -26 26 -20 24 2Z', '#c98a4c'); P(c, 'M-22 -14 L22 -14 L0 2Z', '#e8362c'); [-9, 0, 9].forEach(function (x) { D(c, x, -10, 1.8, '#fff'); });
    A.both(function (s) { P(c, 'M' + s * 18 + ' -58 C' + s * 36 + ' -58 ' + s * 36 + ' -34 ' + s * 26 + ' -30 C' + s * 20 + ' -36 ' + s * 18 + ' -44 ' + s * 18 + ' -58Z', '#7a4a22'); });
    O(c, 0, -44, 24, 23, '#dba066'); O(c, 0, -33, 16, 12, '#fff4e0'); O(c, 0, -40, 6, 4.4, T.INK); P(c, 'M0 -36 V-31 M-9 -30 Q-4 -25 0 -31 Q4 -25 9 -30', null, T.INK, 2.4); if (happy) P(c, 'M-4 -28 Q-3 -17 1 -17 Q6 -18 4 -28Z', '#ff7a8a');
    P(c, 'M-24 -58 H24', null, '#5b3018', 6); A.both(function (s) { D(c, s * 10, -56, 10, '#c3ccd8'); D(c, s * 10, -56, 7.4, lin(c, -64, -48, '#bff0ff', '#4aa8d9')); D(c, s * 10 - 2, -59, 2, '#fff'); }); A.both(function (s) { D(c, s * 9, -45, 2.6, T.INK); });
  }
  function draw(c, i, on, o) {      // o: { spin, paint, lamp, dog, shake }
    var q = CARS[i], pt = PAINTS[o && o.paint !== undefined ? o.paint : q.paint], old = !on[5], body = new Path2D(q.body), w = o || {}; c.save();
    O(c, 0, 0, 190, 9, 'rgba(0,0,0,.35)');
    var lift = on[0] ? 0 : -4;
    q.wheels.forEach(function (v) { if (!on[0]) blocks(c, v[0], v[1]); });
    c.translate(0, lift + (w.shake || 0));
    // inside, seen through the windows
    if (q.open) { P(c, 'M52 -48 H140', null, '#3a3f4b', 9); }
    if (q.top) { if (on[3]) { [[-34, 0], [4, 0]].forEach(function (s) { R(c, s[0] - 14, -106, 24, 34, 8, '#8f1a14'); R(c, s[0] - 11, -104, 18, 30, 6, '#ff6a4a'); }); } if (w.dog) A.at(c, 2, -80, 0.8, dog, true); }
    // the body
    c.fillStyle = old ? lin(c, -150, -34, '#a8a08c', '#7a6a58') : lin(c, -150, -34, pt[0], pt[0], pt[1]); c.fill(body);
    c.save(); c.clip(body);
    if (old) {
      for (var k = 0; k < 15; k++) { var x = -170 + A.rnd(k + i * 20) * 340, y = -40 - A.rnd(k + 50 + i * 9) * 95, r = 8 + A.rnd(k + 90) * 16; D(c, x, y, r, 'rgba(150,76,30,.75)'); D(c, x + 3, y - 2, r * 0.55, 'rgba(205,120,58,.75)'); }
      R(c, -60 + i * 14, -72, 40, 26, 6, 'rgba(120,128,138,.8)'); for (k = 0; k < 4; k++) D(c, -120 + k * 74, -48, 4.4, '#3a2a20');
    } else {
      P(c, q.body, null, 'rgba(255,255,255,.25)', 8); c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(-200, -54, 400, 30); c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.ellipse(20, -150, 190, 62, 0, 0, 7); c.fill();
      if (q.flames) P(c, 'M52 -100 C20 -100 -10 -98 -30 -90 C-10 -92 -4 -88 -18 -82 C10 -86 14 -80 -6 -70 C20 -76 34 -70 14 -58 C32 -60 44 -58 54 -54Z', lin(c, -100, -54, '#ffd23f', '#ff8a1e'));
      if (q.round) { c.fillStyle = '#fff'; c.fillRect(64, -110, 16, 80); c.fillRect(-92, -110, 16, 80); D(c, 22, -74, 19, '#fff'); c.font = '900 28px ' + A.FONT; c.fillStyle = T.INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(q.round, 22, -73); }
      if (q.fins) { P(c, 'M-172 -92 L-120 -100 L-90 -34 H-160Z', '#e8362c'); P(c, 'M150 -76 L196 -44 L186 -34 H140Z', '#e8362c'); }
      if (q.top) P(c, 'M-190 -80 C-90 -68 20 -86 180 -74 L182 -52 C20 -66 -90 -48 -186 -58Z', '#fff4ea');
    }
    c.restore();
    if (q.bed) { R(c, -170, -98, 140, 9, 2, old ? '#6b4a30' : '#c98a4c'); for (k = 0; k < 6; k++) R(c, -166 + k * 24, -90, 3, 40, 1, 'rgba(0,0,0,.16)'); }
    P(c, q.door, null, 'rgba(20,16,20,.35)', 2.6); R(c, q.seat[0] - 26, -66, 15, 4, 2, on[4] ? '#fff' : '#5a4a40');
    // windows
    q.holes.forEach(function (d, k) {
      var hole = new Path2D(d); c.save(); c.fillStyle = on[2] || on[3] ? '#2b3a4e' : '#1a1614'; c.fill(hole); c.clip(hole);
      if (on[3]) { var s = q.seat; R(c, s[0] - 30, s[1] - 22, 22, 40, 7, '#c9281c'); R(c, s[0] - 27, s[1] - 20, 16, 40, 5, '#ff6a4a'); P(c, 'M' + (s[0] + 24) + ' ' + (s[1] - 14) + ' l-10 18', null, '#ffb52e', 4); if (w.dog) A.at(c, s[0] + 2, s[1] + 12, 0.78, dog, true); }
      if (on[2]) { c.fillStyle = w.dog && k ? 'rgba(150,225,255,.16)' : 'rgba(150,225,255,.42)'; c.fill(hole); P(c, 'M' + (k * 50 - 70) + ' -84 l34 -60 M' + (k * 50 - 52) + ' -84 l34 -60', null, 'rgba(255,255,255,.6)', 6); }
      else { P(c, k ? 'M20 -140 L44 -92 M52 -128 L14 -108' : 'M-60 -130 L-30 -90 L-10 -132 M-70 -100 L-20 -112', null, 'rgba(210,220,225,.55)', 2.4); }
      c.restore(); c.strokeStyle = on[4] ? '#eef3f8' : old ? '#5a4a40' : 'rgba(0,0,0,.35)'; c.lineWidth = 3.4; c.stroke(hole);
    });
    if (q.top) { if (on[2]) { P(c, 'M34 -88 L12 -126 L22 -126 L52 -88Z', 'rgba(170,232,255,.75)', on[4] ? '#eef3f8' : '#5b6474', 3.4); } else P(c, 'M34 -88 L12 -126 M52 -88 L44 -104', null, '#5a4a40', 4); if (on[3]) P(c, 'M26 -80 L12 -98 M4 -94 L20 -102', null, '#ffb52e', 4); }
    // the engine
    var h = q.hood;
    if (on[1]) {
      if (q.open) A.at(c, h[0] - 2, h[1] - 2, 0.62, T.list[1][4]); else if (i === 5 || i === 4) { A.at(c, h[0], h[1] - 12, 0.4, T.list[1][4]); } else { R(c, h[0] - 24, h[1] - 12, 40, 14, 5, '#2b2e37'); R(c, h[0] - 20, h[1] - 18, 32, 9, 4, '#dfe6f0'); }
      if (i === 5) { A.at(c, -172, -66, 1, function (c) { P(c, 'M4 -24 L-22 -30 V30 L4 24Z', T.steel(c, -30, 30)); O(c, -22, 0, 7, 29, '#2b2e37'); }); } else { P(c, 'M-40 -34 H' + (q.wheels[0][0] - 52), null, '#8e99aa', 7); P(c, 'M-40 -35 H' + (q.wheels[0][0] - 52), null, '#f4f8fc', 2.6); }
    } else { if (q.open) { P(c, 'M60 -50 V-74 H112 V-50', null, '#7a6a58', 6); P(c, 'M70 -74 q6 -14 12 0 M92 -74 q8 -10 14 4', null, '#5a4a40', 3); } else P(c, 'M' + (h[0] - 22) + ' ' + (h[1] + 8) + ' l10 12 l8 -8 l12 10', null, '#3a2a20', 4); }
    if (q.wing) { P(c, 'M-160 -84 V-112 M-128 -90 V-112', null, old ? '#5a4a40' : '#2b2e37', 6); R(c, -182, -120, 74, 11, 4, old ? '#8a7a66' : pt[1]); }
    // chrome and lamps
    if (on[4]) {
      P(c, q.line, null, '#8e99aa', 6); P(c, q.line, null, '#f8fbff', 3);
      q.bump.forEach(function (b, k) { if (b) { R(c, b[0] - 12, b[1] - 6, 24, 14, 7, T.steel(c, b[1] - 6, b[1] + 8)); } });
      O(c, q.nose[0], q.nose[1], 9, 12, '#8e99aa'); O(c, q.nose[0] + 2, q.nose[1], 7, 10, w.lamp ? '#fffbe0' : '#ffe9a0'); O(c, q.tail[0], q.tail[1], 5, 10, '#ff3a2c');
      if (i === 3) A.at(c, 166, -92, 0.26, T.list[2][4]);
    } else { O(c, q.nose[0], q.nose[1], 8, 11, '#2a201c'); O(c, q.tail[0], q.tail[1], 4, 9, '#4a2a22'); if (q.bump[0]) { c.save(); c.translate(q.bump[0][0], q.bump[0][1]); c.rotate(0.5); R(c, -12, -5, 22, 10, 5, '#7a5a40'); c.restore(); } }
    // wheel arches and wheels
    q.wheels.forEach(function (v, k) { if (!(q.open && k)) { c.save(); c.beginPath(); c.rect(-220, -200, 440, 200 - 33 - lift); c.clip(); D(c, v[0], -v[1], v[1] + 6, '#15161b'); c.restore(); } });
    c.translate(0, -lift - (w.shake || 0));
    if (on[0] && !w.bare) q.wheels.forEach(function (v) { wheel(c, v[0], v[1], w.spin, on[4]); });
    if (lift) { P(c, 'M-150 -100 q-10 -40 10 -46 M-140 -100 q6 -26 18 -24', null, '#7a9a4a', 4); }
    c.restore();
  }
  root.Cars = { list: CARS, PAINTS: PAINTS, STAGES: STAGES, WORDS: WORDS, draw: draw, wheel: wheel, dog: dog };
})(window);
