/* Loot & Behold: the five places, the ground the loot lies on, the belt, and the ready-made pictures. */
(function (root) {
  'use strict';
  var A = root.Art, T = root.Things, F = root.Folk, K = root.PlayKit, P = A.P, R = A.R, O = A.O, D = A.D, lin = A.lin, both = A.both, rnd = A.rnd, INK = T.INK;
  // sky from top to bottom, ground, slabs, joints, floating specks
  var LANDS = [
    { sky: ['#123c4a', '#2f8a72', '#c6e88a'], ground: ['#5fae4a', '#2f6e3e'], slab: ['#4a7a4e', '#3c6844'], joint: '#2b5236', speck: '#f4ffa0', dust: '#d8ff9a' },
    { sky: ['#171536', '#3d3478', '#8a6ac4'], ground: ['#5e5a8a', '#36335c'], slab: ['#57527f', '#4a466e'], joint: '#332f54', speck: '#8affc4', dust: '#c4b0ff' },
    { sky: ['#123a6e', '#3f8fd0', '#c4f0ff'], ground: ['#e4f6ff', '#8ac0e4'], slab: ['#6ea4cc', '#5f94be'], joint: '#4a7ca6', speck: '#ffffff', dust: '#ffffff' },
    { sky: ['#2a0c1c', '#8a1e24', '#ff8a34'], ground: ['#5a2a30', '#301420'], slab: ['#5e3038', '#4f2830'], joint: '#ff7a2c', speck: '#ffb52e', dust: '#ff9a4a' },
    { sky: ['#24103c', '#6a2a6e', '#ffb45a'], ground: ['#ffcf4a', '#b8741e'], slab: ['#6e4a62', '#603f57'], joint: '#47293f', speck: '#ffe88a', dust: '#ffe27a' }
  ];
  function treasure(c, x, y, w, h, seed) {      // a heap of gold with things sticking out
    P(c, 'M' + (x - w) + ' ' + y + ' Q' + (x - w * 0.55) + ' ' + (y - h * 0.5) + ' ' + (x - w * 0.1) + ' ' + (y - h) + ' Q' + (x + w * 0.45) + ' ' + (y - h * 0.62) + ' ' + (x + w) + ' ' + y + 'Z', lin(c, y - h, y, '#ffe06a', '#e8961e'));
    for (var i = 0; i < w * h / 130; i++) { var u = rnd(seed + i) * 2 - 1, top = h * (1 - Math.abs(u)) * 0.94, xx = x + u * w * 0.92, yy = y - rnd(seed + i + 50) * top; O(c, xx, yy, 6, 3.6, i % 3 ? '#ffd23f' : '#fff0a0', rnd(i) - 0.5); O(c, xx, yy + 1.8, 6, 2.4, 'rgba(150,80,10,.35)', rnd(i) - 0.5); }
    [['#e8364a', -0.42], ['#38b8ff', 0.36], ['#4ad98a', 0.06]].forEach(function (g, i) { var gx = x + g[1] * w, gy = y - h * (1 - Math.abs(g[1])) * 0.62, s = 7 + i * 1.5; P(c, 'M' + (gx - s) + ' ' + gy + ' L' + (gx - s * 0.5) + ' ' + (gy - s * 0.8) + ' H' + (gx + s * 0.5) + ' L' + (gx + s) + ' ' + gy + ' L' + gx + ' ' + (gy + s) + 'Z', g[0]); P(c, 'M' + (gx - s) + ' ' + gy + ' L' + (gx - s * 0.5) + ' ' + (gy - s * 0.8) + ' H' + gx + ' L' + (gx - s * 0.2) + ' ' + gy + 'Z', 'rgba(255,255,255,.55)'); });
  }
  function torch(c, x, y, k, color) { c.drawImage(A.glow(220, color), x - 110 * k, y - 125 * k, 220 * k, 220 * k); P(c, 'M' + (x - 5 * k) + ' ' + y + ' h' + 10 * k + ' l' + -3 * k + ' ' + 34 * k + ' h' + -4 * k + 'Z', '#5a3a2a'); R(c, x - 9 * k, y - 4 * k, 18 * k, 8 * k, 3 * k, '#93a5c4'); }
  // A place, from y0 to y1 with its ground line at floor; u: how big things are.
  function place(c, x0, w, y0, y1, floor, zone) {
    var L = LANDS[zone], h = floor - y0, u = Math.max(0.55, Math.min(2.2, h / 170)), i, x, s;
    c.save(); c.beginPath(); c.rect(x0, y0, w, y1 - y0); c.clip();
    c.fillStyle = lin(c, y0, floor, L.sky[0], L.sky[1], L.sky[2]); c.fillRect(x0, y0, w, y1 - y0);
    c.drawImage(A.glow(400, 'rgba(255,246,200,.75)'), x0 + w * 0.5 - h * 1.1, floor - h * 1.25, h * 2.2, h * 1.8);
    if (zone === 0) {
      for (i = 0; i < 4; i++) { x = x0 + w * (0.1 + i * 0.27); P(c, 'M' + (x + h * 0.5) + ' ' + y0 + ' l' + 26 * u + ' 0 L' + (x + 10 * u) + ' ' + floor + ' l' + -50 * u + ' 0Z', 'rgba(255,250,190,.13)'); }
      for (var row = 0; row < 3; row++) for (i = -1; i < w / (62 * u) + 1; i++) { x = x0 + (i + rnd(i + row * 9) * 0.7) * 62 * u; if (row === 2 && Math.abs(x - x0 - w / 2) < w * 0.36) continue; s = (6 + row * 6) * u; P(c, 'M' + (x - s) + ' ' + floor + ' Q' + (x - s * 0.5) + ' ' + (floor - h * 0.5) + ' ' + (x - s * 0.6) + ' ' + y0 + ' h' + s * 1.3 + ' Q' + (x + s * 0.4) + ' ' + (floor - h * 0.5) + ' ' + (x + s * 1.1) + ' ' + floor + 'Z', ['#4a9a7c', '#2b6e62', '#1c4a48'][row]); }
      for (i = -1; i < w / (46 * u) + 1; i++) D(c, x0 + i * 46 * u + rnd(i) * 20, y0 + rnd(i + 3) * 14 * u, (24 + rnd(i + 5) * 16) * u, i % 2 ? '#1f5a4e' : '#28695a');
      [[0.07, 1], [0.93, 1.2], [0.86, 0.7]].forEach(function (m, i) { x = x0 + w * m[0]; s = m[1] * u; c.drawImage(A.glow(120, 'rgba(110,240,255,.7)'), x - 45 * s, floor - 70 * s, 90 * s, 90 * s); R(c, x - 4 * s, floor - 26 * s, 8 * s, 28 * s, 3 * s, '#dff8f0'); P(c, 'M' + (x - 17 * s) + ' ' + (floor - 22 * s) + ' Q' + x + ' ' + (floor - 52 * s) + ' ' + (x + 17 * s) + ' ' + (floor - 22 * s) + 'Z', '#4ad9e8'); D(c, x - 5 * s, floor - 30 * s, 2.6 * s, '#fff'); });
    } else if (zone === 1) {
      for (i = -1; i < w / (120 * u) + 1; i++) { x = x0 + w / 2 + (i - Math.round(w / (240 * u))) * 120 * u; P(c, 'M' + (x + 14 * u) + ' ' + floor + ' V' + (floor - h * 0.5) + ' Q' + (x + 60 * u) + ' ' + (floor - h * 1.02) + ' ' + (x + 106 * u) + ' ' + (floor - h * 0.5) + ' V' + floor + 'Z', 'rgba(170,140,255,.2)'); R(c, x - 13 * u, y0, 26 * u, h, 2, '#2b2656'); R(c, x - 13 * u, y0, 8 * u, h, 2, '#3f3876'); R(c, x - 19 * u, floor - h * 0.52, 38 * u, 9 * u, 3, '#4f4788'); R(c, x - 19 * u, floor - 13 * u, 38 * u, 13 * u, 3, '#4f4788'); torch(c, x, floor - h * 0.36, u * 0.8, 'rgba(110,255,190,.6)'); P(c, 'M' + x + ' ' + (floor - h * 0.36 - 26 * u) + ' q' + 11 * u + ' ' + 14 * u + ' 0 ' + 24 * u + ' q' + -11 * u + ' ' + -10 * u + ' 0 ' + -24 * u + 'Z', '#a4ffd9'); }
      [[0.06, 1], [0.95, 1.15]].forEach(function (m) { x = x0 + w * m[0]; s = m[1] * u; P(c, 'M' + (x - 17 * s) + ' ' + (floor + 2) + ' V' + (floor - 32 * s) + ' Q' + x + ' ' + (floor - 56 * s) + ' ' + (x + 17 * s) + ' ' + (floor - 32 * s) + ' V' + (floor + 2) + 'Z', '#8a84b8'); P(c, 'M' + x + ' ' + (floor - 34 * s) + ' v' + 18 * s + ' M' + (x - 7 * s) + ' ' + (floor - 28 * s) + ' h' + 14 * s, null, '#5a5488', 4 * s); });
    } else if (zone === 2) {
      for (i = 0; i < w / (70 * u) + 1; i++) { x = x0 + i * 70 * u; s = (0.7 + rnd(i) * 0.9) * u; P(c, 'M' + (x - 34 * s) + ' ' + (floor + 4) + ' L' + (x - 12 * s) + ' ' + (floor - 92 * s) + ' L' + (x + 10 * s) + ' ' + (floor - 60 * s) + ' L' + (x + 38 * s) + ' ' + (floor + 4) + 'Z', 'rgba(160,220,255,.55)'); P(c, 'M' + (x - 12 * s) + ' ' + (floor - 92 * s) + ' L' + (x + 10 * s) + ' ' + (floor - 60 * s) + ' L' + x + ' ' + (floor + 4) + 'Z', 'rgba(255,255,255,.4)'); }
      for (i = 0; i < w / (24 * u) + 1; i++) { s = (22 + rnd(i + 8) * 60) * u * (0.35 + Math.abs(i * 24 * u / w - 0.5) * 1.5); P(c, 'M' + (x0 + i * 24 * u - 13 * u) + ' ' + y0 + ' h' + 26 * u + ' L' + (x0 + i * 24 * u) + ' ' + (y0 + s) + 'Z', i % 2 ? '#e4f8ff' : '#a4dcff'); }
    } else if (zone === 3) {
      for (i = 0; i < w / (90 * u) + 1; i++) { x = x0 + (i + rnd(i) * 0.4) * 90 * u; s = (0.8 + rnd(i + 4) * 0.8) * u; P(c, 'M' + (x - 60 * s) + ' ' + (floor + 4) + ' L' + (x - 18 * s) + ' ' + (floor - 84 * s) + ' H' + (x + 14 * s) + ' L' + (x + 60 * s) + ' ' + (floor + 4) + 'Z', i % 2 ? '#5a1a26' : '#46121f'); if (i % 2) P(c, 'M' + (x - 8 * s) + ' ' + (floor - 84 * s) + ' Q' + (x + 6 * s) + ' ' + (floor - 50 * s) + ' ' + (x - 8 * s) + ' ' + (floor + 4) + ' h' + 20 * s + ' Q' + (x + 16 * s) + ' ' + (floor - 40 * s) + ' ' + (x + 8 * s) + ' ' + (floor - 84 * s) + 'Z', lin(c, floor - 84 * s, floor, '#ffe27a', '#ff6a1e')); }
      for (i = 0; i < w / (40 * u) + 1; i++) { s = (16 + rnd(i + 8) * 34) * u; P(c, 'M' + (x0 + i * 40 * u - 26 * u) + ' ' + y0 + ' h' + 52 * u + ' L' + (x0 + i * 40 * u + 4 * u) + ' ' + (y0 + s) + 'Z', '#240a18'); }
    } else {
      both(function (d) { for (i = 0; i < 3; i++) { x = x0 + w / 2 + d * (w * 0.2 + i * 92 * u); R(c, x - 14 * u, y0, 28 * u, h, 2, '#3a1a4e'); R(c, x - 14 * u, y0, 9 * u, h, 2, '#5a2e6e'); R(c, x - 21 * u, y0 + h * 0.4, 42 * u, 9 * u, 3, '#d9962e'); } });
      for (i = 0; i < w / (130 * u) + 1; i++) treasure(c, x0 + i * 130 * u, floor + 5, 92 * u, (34 + rnd(i + 2) * 38) * u, i * 71);
    }
    c.fillStyle = lin(c, floor, y1, L.ground[0], L.ground[1]); c.fillRect(x0, floor, w, y1 - floor);
    P(c, 'M' + x0 + ' ' + floor + ' H' + (x0 + w), null, 'rgba(255,255,255,.25)', 3);
    for (i = 0; i < w / 30; i++) { x = x0 + rnd(i + 20) * w; s = floor + 8 + rnd(i + 40) * Math.max(4, y1 - floor - 12); if (zone === 0) P(c, 'M' + (x - 5) + ' ' + s + ' l2 -9 l3 7 l3 -9 l2 11', null, '#8ad95a', 2.6); else if (zone === 4) O(c, x, s, 7, 4, i % 2 ? '#fff0a0' : '#e8961e'); else O(c, x, s, 5 + rnd(i) * 9, 3, zone === 3 ? '#ff8a34' : 'rgba(255,255,255,.22)'); }
    c.restore();
  }
  // The floor the loot lies on, seen from above.
  function ground(c, x, y, w, h, zone) {
    var L = LANDS[zone], s = 74, i, j, k = 0; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = L.joint; c.fillRect(x, y, w, h);
    for (j = 0; j < h / s + 1; j++) for (i = -1; i < w / s + 1; i++) { k++; var a = 3 + rnd(k) * 3, xx = x + i * s + (j % 2 ? s / 2 : 0), yy = y + j * s; R(c, xx + a / 2, yy + a / 2, s - a, s - a, 11, L.slab[k % 5 === 0 ? 0 : Math.floor(rnd(k + 7) * 2)]); R(c, xx + a / 2 + 4, yy + a / 2 + 3, s - a - 8, 5, 3, 'rgba(255,255,255,.09)'); if (rnd(k + 3) > 0.84) P(c, 'M' + (xx + 18) + ' ' + (yy + 16) + ' l12 15 l-5 11 l14 12', null, L.joint, 2.4); }
    c.fillStyle = lin(c, y, y + 34, 'rgba(10,6,20,.5)', 'rgba(10,6,20,0)'); c.fillRect(x, y, w, 34);
    var g = c.createRadialGradient(x + w / 2, y + h * 0.46, Math.min(w, h) * 0.2, x + w / 2, y + h * 0.46, Math.max(w, h) * 0.72); g.addColorStop(0, 'rgba(255,240,200,.16)'); g.addColorStop(1, 'rgba(10,6,24,.5)'); c.fillStyle = g; c.fillRect(x, y, w, h); c.restore();
  }
  function belt(c, x, w, y, h, bx, gap, zone) {      // the leather belt with seven pouches
    c.fillStyle = lin(c, y - 14, y + 4, 'rgba(10,6,20,0)', 'rgba(10,6,20,.55)'); c.fillRect(x, y - 14, w, 18);
    c.fillStyle = lin(c, y, y + h, '#a8623a', '#6b3520'); c.fillRect(x, y, w, h + 60); c.fillStyle = '#d99a5a'; c.fillRect(x, y, w, 3); P(c, 'M' + x + ' ' + (y + 10) + ' H' + (x + w), null, 'rgba(255,220,160,.6)', 2); c.setLineDash([9, 7]); P(c, 'M' + x + ' ' + (y + h - 9) + ' H' + (x + w), null, 'rgba(255,220,160,.6)', 2.4); c.setLineDash([]);
    for (var i = 0; i < 7; i++) { var xx = bx + i * gap, s = gap * 0.92, yy = y + h / 2 - s / 2; R(c, xx + gap * 0.04, yy + 3, s, s, s * 0.26, '#4a2212'); R(c, xx + gap * 0.04, yy, s, s, s * 0.26, i === 6 ? '#7a2a24' : '#5e2e1a'); R(c, xx + gap * 0.04 + 3, yy + 5, s - 6, s - 9, s * 0.22, i === 6 ? '#5a1c1c' : '#472012'); }
    both(function (d) { var xx = d < 0 ? bx - 13 : bx + gap * 7 + 13; if (xx > x + 4 && xx < x + w - 4) D(c, xx, y + h / 2, 5, '#ffcf4a'); });
  }

  function thing(k, size, dim) { return A.sticker('t' + k, size, T.list[k], '#fff6de', dim ? 'rgba(28,18,44,.5)' : ''); }
  function lock(how, size) { return A.unit('l' + how, 104, 104, size, T.locks[how]); }
  function shadow(size) { return A.glow(size, 'rgba(10,4,20,.5)'); }
  var MOVES = {
    hit: function (c) { P(c, 'M0 -47 L11 -28 L31 -37 L29 -15 L48 -6 L32 8 L39 29 L17 26 L6 46 L-8 28 L-29 37 L-28 14 L-47 5 L-31 -8 L-37 -30 L-15 -26Z', '#ff4a4a'); P(c, 'M-18 -16 Q-12 6 -20 22 M0 -20 Q6 4 -1 26 M18 -16 Q24 6 17 20', null, '#fff', 7); },
    steal: function (c) { D(c, 0, 0, 44, '#ffb52e'); P(c, 'M-20 34 L-24 2 Q-26 -10 -17 -10 Q-12 -10 -11 0 L-10 -24 Q-9 -33 -2 -33 Q4 -33 4 -24 L6 -28 Q8 -34 14 -32 Q20 -30 19 -22 L19 -14 Q23 -18 28 -14 Q31 -11 30 -4 L25 20 Q23 30 18 34Z', '#3a2a48'); P(c, 'M-20 26 H22', null, '#8a62d9', 7); P(c, 'M4 -22 L4 -2 M19 -14 L17 0', null, '#5a4470', 3); },
    heal: function (c) { P(c, 'M0 40 C-58 4 -42 -42 -14 -34 C-6 -32 -2 -26 0 -20 C2 -26 6 -32 14 -34 C42 -42 58 4 0 40Z', '#4ad96a'); P(c, 'M0 -14 V18 M-16 2 H16', null, '#fff', 9); },
    mix: function (c) { D(c, 0, 0, 44, '#8a5aff'); P(c, 'M-22 6 A23 23 0 0 1 16 -17 M22 -6 A23 23 0 0 1 -16 17', null, '#fff', 8); P(c, 'M10 -32 L30 -18 L8 -6Z M-10 32 L-30 18 L-8 6Z', '#fff'); }
  };
  function move(id, how, size) { return id === 'lock' ? A.unit('m' + how, 104, 104, size, function (c) { D(c, 0, 0, 46, { web: '#5a4a8a', frost: '#2f7ac4', flame: '#5a1420', spore: '#5a2a7a' }[how]); A.at(c, 0, 0, 0.8, T.locks[how]); }) : A.unit('m' + id, 104, 104, size, MOVES[id]); }
  function foe(id, mood, size) { return A.unit('f' + id + mood, 210, 190, size, function (c) { c.translate(0, 20); F.monsters[id](c, mood); }); }
  function hero(mood, arm, size) { return A.unit('h' + mood + '-' + arm, 170, 170, size, function (c) { c.translate(0, 18); F.hero(c, mood, arm / 4); }); }
  function flame(size, k) { return A.unit('flame' + k, 40, 60, size, function (c) { P(c, k ? 'M2 -26 Q16 -4 10 14 Q0 28 -11 12 Q-14 0 -4 -8 Q-2 -18 2 -26Z' : 'M-3 -24 Q12 -10 11 8 Q4 28 -9 14 Q-17 4 -8 -8 Q-2 -14 -3 -24Z', '#ff9a2e'); P(c, 'M0 -6 Q9 6 4 16 Q-4 20 -6 10 Q-5 2 0 -6Z', '#fff0a0'); }); }

  root.Draw = { LANDS: LANDS, place: place, ground: ground, belt: belt, treasure: treasure, thing: thing, lock: lock, shadow: shadow, move: move, foe: foe, hero: hero, flame: flame };
})(window);
