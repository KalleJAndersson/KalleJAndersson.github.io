/* street.js: the evening old town of Soup Delivery GP, seen from behind the scooter.
 *
 *   Street.draw(ctx, view)    houses, cobbles, lanterns, weather, and the sprites on the road
 *   Street.scooter(ctx, ...)  the scooter, its driver and the copper pot
 *   Street.pot(ctx, ...)      just the pot
 *   Street.cat(ctx, ...)      a cat from behind, running or sitting
 *
 * World units: the road is 2 wide, x = -1 to 1. The pavement goes out to the house walls at WALL.
 * view: { w, h, s, t, x, curve(i), height(i), finish, sprites: [{ s, x, draw(ctx, px, py, u) }],
 *         near(ctx, put): draws around the scooter, after it, put(x, z) gives a place on the road,
 *         ice(i): is the street icy there, gust: wind from the side now, -1..1,
 *         view: height of the picture when the page goes on below it, rider(ctx, px, py, u), look, turn } */
(function (root) {
  'use strict';
  var K = root.RaceKit;
  var CAR_Z = 3, CAM_H = 2.25, FAR = 80, WALL = 1.62, LOT = 8, CLIP = 0.4;
  var calm = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);

  // Three evenings: sunset, rain in the blue hour, snow at night.
  var LOOKS = [
    { sky: ['#e8694f', '#ffc46b', '#ffe7ad'], sun: '#fff1c4', town: '#b5546a', town2: '#8f3f63', haze: '#f6b26e', ground: '#a9705f', road: ['#a98372', '#a27c6c'], joint: 'rgba(80,40,50,.34)',
      path: ['#d9b494', '#d1ab8b'], kerb: '#f0d3ac', walls: ['#f2b04c', '#e2725b', '#f7d9a4', '#5fa69b', '#ef9a82', '#c9566a', '#f4c98b'], roof: '#8c3b3f', shade: '#7a2f5a', lit: 0.35, glow: 0.35 },
    { sky: ['#27386f', '#5a6cae', '#b7a9cf'], sun: null, town: '#34437f', town2: '#26336a', haze: '#7f88bd', ground: '#39436d', road: ['#566089', '#515b83'], joint: 'rgba(16,20,56,.4)',
      path: ['#717aa3', '#6b749d'], kerb: '#98a0c4', walls: ['#7c86bd', '#a3719a', '#5b8ba6', '#b38a8f', '#6a72a8', '#8d6b9e', '#5d9a97'], roof: '#343b69', shade: '#1b2256', lit: 0.65, glow: 0.8, rain: true },
    { sky: ['#0f1540', '#2b2f70', '#6a5c9e'], sun: '#f4f1de', town: '#232a63', town2: '#191f50', haze: '#6f73ad', ground: '#8f9bcb', road: ['#a9b4da', '#a2add4'], joint: 'rgba(70,80,140,.3)',
      path: ['#dfe6f8', '#d6def3'], kerb: '#f6f9ff', walls: ['#5a5f9f', '#8a4f78', '#47739a', '#97666f', '#504f8f', '#74538a', '#3f7d80'], roof: '#eef3ff', shade: '#12163f', lit: 0.8, glow: 0.9, snow: true, stars: true },
    // spring with cherry blossom, an autumn gale, and northern lights over the ice
    { sky: ['#6fb7dc', '#b9e0ea', '#ffe3e6'], sun: '#fffbe6', town: '#7fa8c4', town2: '#6690b0', haze: '#cfe3e2', ground: '#8dbb74', road: ['#c4b7a8', '#bcaf9f'], joint: 'rgba(90,70,70,.28)',
      path: ['#efe2cc', '#e6d8c0'], kerb: '#fff6e4', walls: ['#ffd9a0', '#f7a99a', '#fff0d0', '#9fd4c0', '#f9c3d0', '#a9cdea', '#fbe08f'], roof: '#c9604f', shade: '#7a6a9a', lit: 0.08, glow: 0.12, tree: 'cherry', drift: ['#ffc2d6', '#ffe1ea', '#ff9fc0'] },
    { sky: ['#5f5a72', '#b98a63', '#f0c27a'], sun: null, town: '#7d5f5c', town2: '#634a50', haze: '#d3a873', ground: '#9a7344', road: ['#8f7f76', '#87776e'], joint: 'rgba(50,30,30,.36)',
      path: ['#c4a077', '#ba966d'], kerb: '#e0bf90', walls: ['#c98a3f', '#a9523f', '#d9b878', '#7a8a5a', '#b8704a', '#8f4a52', '#cfa05f'], roof: '#5c3a34', shade: '#4a2f45', lit: 0.5, glow: 0.5, tree: 'autumn', drift: ['#e8842a', '#d9502f', '#f0b93a', '#a8562a'] },
    { sky: ['#071a3a', '#0f3a56', '#2f7a80'], sun: null, town: '#123250', town2: '#0c2440', haze: '#4f8fa0', ground: '#a9cbdc', road: ['#9db9d0', '#95b1c9'], joint: 'rgba(40,80,120,.3)',
      path: ['#e3f2f8', '#d9eaf3'], kerb: '#ffffff', walls: ['#2f6f8f', '#6a4f8f', '#3f8f8a', '#8f5a78', '#34588f', '#4f7f6f', '#7a6a9f'], roof: '#f2fbff', shade: '#0b1c3f', lit: 0.85, glow: 1, snow: true, stars: true, aurora: true }
  ];
  var AWNINGS = [['#d8402f', '#fff3df'], ['#1f7a6d', '#fff3df'], ['#e9a21f', '#fff8e8'], ['#40548f', '#f3ecff']];
  var LANTERNS = ['#ff6a4d', '#ffc247', '#ff9f6b', '#ffe08a'];

  // ---------- colours that fade into the evening air ----------
  var mixed = {};
  function rgb(hex) { return [1, 3, 5].map(function (i) { return parseInt(hex.substr(i, 2), 16); }); }
  function mix(a, b, k) {
    k = Math.round(k * 12); if (!k) return a;
    var key = a + b + k, m = mixed[key];
    if (!m) { var p = rgb(a), q = rgb(b); m = mixed[key] = '#' + p.map(function (v, i) { return ('0' + Math.round(v + (q[i] - v) * k / 12).toString(16)).slice(-2); }).join(''); }
    return m;
  }
  function fog(z) { return Math.max(0, Math.min(0.85, (z - 16) / 60)); }
  function hash(n) { n = Math.sin(n * 127.1 + 11.7) * 43758.5453; return n - Math.floor(n); }

  var glows = {};
  function glow(c, color, x, y, r, a) {
    var g = glows[color];
    if (!g) {
      g = glows[color] = root.document.createElement('canvas'); g.width = g.height = 64;
      var d = g.getContext('2d'), k = d.createRadialGradient(32, 32, 2, 32, 32, 32), p = rgb(color).join(',');
      k.addColorStop(0, 'rgba(' + p + ',.9)'); k.addColorStop(0.3, 'rgba(' + p + ',.35)'); k.addColorStop(1, 'rgba(' + p + ',0)');
      d.fillStyle = k; d.fillRect(0, 0, 64, 64);
    }
    var old = c.globalAlpha; c.globalAlpha = old * a; c.drawImage(g, x - r, y - r, r * 2, r * 2); c.globalAlpha = old;
  }

  // Sky and far roofs: drawn once per size and evening, wider than the screen so it can slide in the bends.
  var backs = [];
  function backdrop(w, hor, U, L) {
    var hit = backs.filter(function (b) { return b.w === w && b.hor === hor && b.L === L; })[0];
    if (hit) return hit.cv;
    var cv = root.document.createElement('canvas'), c = cv.getContext('2d'), wide = Math.ceil(w * 1.5), i;
    cv.width = wide; cv.height = Math.ceil(hor + 4);
    var sky = c.createLinearGradient(0, 0, 0, hor);
    sky.addColorStop(0, L.sky[0]); sky.addColorStop(0.65, L.sky[1]); sky.addColorStop(1, L.sky[2]);
    c.fillStyle = sky; c.fillRect(0, 0, wide, hor + 4);
    if (L.stars) for (i = 0; i < 90; i++) { c.globalAlpha = 0.3 + hash(i) * 0.6; c.fillStyle = '#fff'; c.beginPath(); c.arc(hash(i + 200) * wide, hash(i + 400) * hor * 0.8, i % 7 ? 1 : 1.8, 0, 7); c.fill(); }
    c.globalAlpha = 1;
    if (L.aurora) ['90,255,190', '80,210,255', '190,130,255'].forEach(function (col, k) {
      for (var x = 0; x < wide; x += 3) {
        var y = hor * (0.62 - k * 0.13) + Math.sin(x / (60 * U) + k * 2) * 22 * U + Math.sin(x / (23 * U) + k) * 7 * U, t = (85 + Math.sin(x / (19 * U) + k * 3) * 30) * U, g = c.createLinearGradient(0, y - t, 0, y);
        g.addColorStop(0, 'rgba(' + col + ',0)'); g.addColorStop(0.85, 'rgba(' + col + ',.34)'); g.addColorStop(1, 'rgba(' + col + ',0)'); c.fillStyle = g; c.fillRect(x, y - t, 3, t);
      }
    });
    if (L.sun) {
      var low = L.stars ? 0.45 : 0.78, r = (L.stars ? 24 : 46) * U;
      glow(c, L.sun, wide / 2, hor * low, r * 3.4, 0.8);
      c.fillStyle = L.sun; c.beginPath(); c.arc(wide / 2, hor * low, r, 0, 7); c.fill();
    }
    for (i = 0; i < 9; i++) {                         // long flat evening clouds
      var x = hash(i + 7) * wide, y = hor * (0.12 + hash(i + 31) * 0.5), cw = (60 + hash(i + 3) * 90) * U;
      c.fillStyle = L.stars ? 'rgba(150,150,210,.16)' : L.rain ? 'rgba(35,45,95,.32)' : 'rgba(255,238,200,.45)';
      K.box(c, x - cw, y, cw * 2, 9 * U, 4.5 * U); c.fill(); K.box(c, x - cw * 0.5, y - 7 * U, cw * 1.2, 9 * U, 4.5 * U); c.fill();
    }
    [[L.town, 34, 26], [L.town2, 16, 20]].forEach(function (l, row) {   // roofs, chimneys and church towers
      for (var x = -20, i = 0; x < wide + 40; i++) {
        var k = hash(i + row * 50), bw = (24 + k * 26) * U, bh = (l[1] + hash(i + 90 + row * 9) * l[2]) * U, top = hor - bh;
        c.fillStyle = l[0]; c.fillRect(x, top, bw + 1, bh + 6);
        c.beginPath(); c.moveTo(x - 2, top); c.lineTo(x + bw / 2, top - bw * 0.45); c.lineTo(x + bw + 2, top); c.fill();
        c.fillRect(x + bw * 0.7, top - bw * 0.42, 5 * U, bw * 0.4);
        if (i % 7 === 3) { c.fillRect(x + bw * 0.3, top - 46 * U, 15 * U, 50 * U); c.beginPath(); c.moveTo(x + bw * 0.3 - 3 * U, top - 45 * U); c.lineTo(x + bw * 0.3 + 7.5 * U, top - 80 * U); c.lineTo(x + bw * 0.3 + 18 * U, top - 45 * U); c.fill(); }
        c.fillStyle = '#ffd27a';
        for (var j = 0; j < 3; j++) if (hash(i * 3 + j + row) < L.lit) c.fillRect(x + bw * (0.2 + j * 0.25), top + (6 + (j % 2) * 9) * U, 3 * U, 4.5 * U);
        x += bw;
      }
    });
    backs.push({ w: w, hor: hor, L: L, cv: cv }); if (backs.length > 4) backs.shift();
    return cv;
  }

  // A round tree in the colours of the season, drawn once per season.
  var crowns = {};
  function crown(c, L, x, y, size) {
    var cv = crowns[L.tree];
    if (!cv) {
      cv = crowns[L.tree] = root.document.createElement('canvas'); cv.width = cv.height = 220;
      var d = cv.getContext('2d'), col = L.tree === 'cherry' ? ['#d9709a', '#ff9fc0', '#ffd3e0'] : ['#a8442a', '#e07a2a', '#f5b53f'], i;
      d.strokeStyle = '#5a3a35'; d.lineCap = 'round'; [[110, 216, 110, 120, 17], [110, 165, 66, 112, 9], [110, 155, 156, 108, 9]].forEach(function (l) { d.lineWidth = l[4]; d.beginPath(); d.moveTo(l[0], l[1]); d.lineTo(l[2], l[3]); d.stroke(); });
      [[110, 66, 50], [58, 98, 38], [162, 96, 38], [84, 58, 38], [140, 58, 38], [110, 106, 36]].forEach(function (b) { d.fillStyle = col[0]; d.beginPath(); d.arc(b[0], b[1] + 5, b[2], 0, 7); d.fill(); });
      [[110, 62, 48], [58, 94, 36], [162, 92, 36], [84, 54, 36], [140, 54, 36], [110, 100, 34]].forEach(function (b) { d.fillStyle = col[1]; d.beginPath(); d.arc(b[0], b[1], b[2], 0, 7); d.fill(); });
      for (i = 0; i < 46; i++) { d.fillStyle = i % 3 ? col[2] : col[0]; d.beginPath(); d.arc(32 + hash(i) * 156, 22 + hash(i + 60) * 100, 4 + hash(i + 9) * 4, 0, 7); d.fill(); }
    }
    c.drawImage(cv, x - size / 2, y - size * 0.98, size, size);
  }

  // ---------- the street ----------
  var pts = [];
  for (var made = 0; made <= FAR; made++) pts.push({ X: 0, Y: 0, x: 0, y: 0, u: 0 });
  function mod(i, n) { return ((i % n) + n) % n; }

  function draw(c, v) {
    var w = v.w, h = v.h, L = v.look, see = v.view || h;
    var U = Math.min(w / 390, see / 700), hor = Math.round(see * 0.36), f = 480 * U * (1 - 0.1 * (v.speed || 0));
    var base = Math.floor(v.s), frac = v.s - base, camX = v.x * 0.8, n;
    c.drawImage(backdrop(w, hor, U, L), -w * 0.25 * (1 + Math.max(-1, Math.min(1, v.turn || 0))), 0);
    c.fillStyle = mix(L.ground, L.haze, 0.8); c.fillRect(0, hor, w, h - hor);

    var h0 = v.height(base) * (1 - frac) + v.height(base + 1) * frac, X = 0, dx = 0;
    for (n = 0; n <= FAR; n++) {                       // the bend builds up from where the scooter is
      var p = pts[n];
      if (n > CAR_Z) { var len = n === CAR_Z + 1 ? 1 - frac : 1, b = v.curve(base + n - CAR_Z - 1); X += dx * len + b * len * len / 2; dx += b * len; }
      p.X = X; p.Y = v.height(base + n - CAR_Z) - h0; p.u = f / Math.max(0.35, n - frac);
      p.x = w / 2 + (X - camX) * p.u; p.y = hor + (CAM_H - p.Y) * p.u;
    }
    function ground(z) {                               // the middle of the road at a distance, in world units
      var k = Math.max(0, Math.min(FAR - 0.001, z + frac)), i = Math.floor(k), a = pts[i], q = pts[i + 1];
      return { X: a.X + (q.X - a.X) * (k - i), Y: a.Y + (q.Y - a.Y) * (k - i), z: z };
    }
    function at(z, x, up) {
      var g = ground(z), u = f / Math.max(0.35, z);
      return { x: w / 2 + (g.X + (x || 0) - camX) * u, y: hor + (CAM_H - g.Y - (up || 0)) * u, u: u };
    }
    function flat(p, q, a, b, col) {
      c.fillStyle = col; c.beginPath(); c.moveTo(p.x + a * p.u, p.y + 1); c.lineTo(p.x + b * p.u, p.y + 1); c.lineTo(q.x + b * q.u, q.y - 1); c.lineTo(q.x + a * q.u, q.y - 1); c.fill();
    }

    // One house: a lot of LOT units along the street, on side -1 or 1.
    function house(lot, side) {
      var id = lot * 2 + (side > 0 ? 1 : 0), z0 = lot * LOT - v.s + CAR_Z, z1 = z0 + LOT - 0.06;
      if (z1 < CLIP + 0.3 || z0 > FAR - 2) return;
      z1 = Math.min(z1, FAR - 1.5);
      var za = Math.max(CLIP, z0), ga = ground(za), gb = ground(z1), F = fog(Math.max(4, z0)), far = z0 > 34;
      function put(z, y, out) {
        var k = (z - za) / (z1 - za), u = f / z;
        return [w / 2 + (ga.X + (gb.X - ga.X) * k + side * (WALL + (out || 0)) - camX) * u, hor + (CAM_H - ga.Y - (gb.Y - ga.Y) * k - y) * u];
      }
      function poly(col, list) { c.fillStyle = col; c.beginPath(); list.forEach(function (q, i) { if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); }); c.fill(); }
      function pane(col, a, b, y0, y1, o0, o1) {       // a piece of wall from a to b along the house (0..1)
        a = Math.max(za, z0 + a * LOT); b = Math.min(z1, z0 + b * LOT); if (b <= a) return;
        poly(col, [put(a, y0, o0), put(b, y0, o0), put(b, y1, o1), put(a, y1, o1)]);
      }
      if (hash(id + 0.5) < 0.12) {                     // a small square with a tree instead of a house
        if (z0 + 3 > 1.2) { var t = at(z0 + 3, side * 2.5); if (L.tree) crown(c, L, t.x, t.y, t.u * 2.3); else K.icon(c, L.snow ? '🌲' : '🌳', t.x, t.y, t.u * 2.3); }
        return;
      }
      var wall = mix(L.walls[Math.floor(hash(id) * L.walls.length)], L.shade, side > 0 ? 0.28 : 0.06), H = 2.7 + hash(id + 9) * 1.2;
      wall = mix(wall, L.haze, F);
      var dark = mix(wall, L.shade, 0.35), trim = mix(mix('#fff1d6', L.shade, 0.15), L.haze, F), roof = mix(L.roof, L.haze, F);
      if (z0 > CLIP) poly(dark, [put(za, -0.2), put(za, H), put(za, H + 0.62, 0.7), put(za, H, 1.6), put(za, -0.2, 1.6)]);
      pane(wall, 0, 1, -0.15, H);
      pane(roof, 0, 1, H, H + 0.62, -0.1, 0.7);
      pane(L.snow ? '#ffffff' : dark, 0, 1, H - 0.07, H + 0.02, -0.1, -0.1);
      if (far) { for (var q = 0; q < 3; q++) if (hash(id * 5 + q) < L.lit) pane(mix('#ffd27a', L.haze, F), 0.15 + q * 0.28, 0.27 + q * 0.28, 1.4, 1.9); return; }
      pane(dark, 0, 1, -0.15, 0.1); pane(trim, 0, 1, 1.05, 1.11);
      for (var floor = 0; floor < (H > 3.2 ? 2 : 1); floor++) for (var i = 0; i < 4; i++) {
        var a = 0.08 + i * 0.235, y = 1.4 + floor * 0.95, lit = hash(id * 7 + i + floor * 4) < L.lit;
        if (z0 + (a + 0.12) * LOT < CLIP) continue;
        pane(trim, a - 0.012, a + 0.132, y - 0.05, y + 0.63);
        pane(lit ? '#ffd98a' : mix('#40507c', L.haze, F), a, a + 0.12, y, y + 0.58);
        if (z0 < 20) { pane(trim, a + 0.055, a + 0.066, y, y + 0.58); pane(trim, a, a + 0.12, y + 0.3, y + 0.33); }
        if (floor === 0 && id % 3 === 0) { pane('#4f8a4c', a - 0.01, a + 0.13, y - 0.16, y, -0.08, -0.08); pane('#f0637a', a + 0.01, a + 0.05, y - 0.06, y + 0.05, -0.08, -0.08); pane('#ffd24f', a + 0.07, a + 0.11, y - 0.06, y + 0.05, -0.08, -0.08); }
      }
      pane(mix('#6a3a35', L.shade, 0.2), 0.42, 0.56, 0, 0.88); pane('#ffd98a', 0.445, 0.535, 0.55, 0.8);
      if (hash(id + 4) < 0.62) {                       // a shop with lights on and a striped awning
        pane(trim, 0.06, 0.38, 0.16, 0.86); pane('#ffe09a', 0.075, 0.365, 0.2, 0.82); pane(trim, 0.6, 0.94, 0.16, 0.86); pane('#ffe09a', 0.615, 0.925, 0.2, 0.82);
        var col = AWNINGS[Math.floor(hash(id + 6) * 4)], n = z0 < 18 ? 12 : 6;
        for (i = 0; i < n; i++) { var st = mix(mix(col[i % 2], L.shade, side > 0 ? 0.2 : 0.05), L.haze, F); pane(st, 0.04 + 0.92 * i / n, 0.04 + 0.92 * (i + 1) / n, 0.8, 1.05, -0.36, 0); pane(st, 0.04 + 0.92 * i / n, 0.04 + 0.92 * (i + 1) / n, 0.72, 0.8, -0.36, -0.36); }
      } else { pane(mix('#40507c', L.haze, F), 0.12, 0.3, 0.35, 0.82); pane('#ffd98a', 0.66, 0.84, 0.35, 0.82); }
    }

    function lamp(z, side) {
      if (z < 1.3) return;
      var a = at(z, side * 1.24), u = a.u, top = a.y - u * 1.5;
      if (L.rain) { c.globalAlpha = 0.4 * (1 - fog(z)); c.fillStyle = '#ffd98a'; c.fillRect(a.x - side * u * 0.4 - u * 0.04, a.y, u * 0.08, u * 0.5); c.globalAlpha = 1; }
      glow(c, '#ffd27a', a.x, top, u * 0.75, L.glow);
      c.fillStyle = '#2c2540'; c.fillRect(a.x - u * 0.025, top, u * 0.05, u * 1.5); c.fillRect(a.x - u * 0.06, a.y - u * 0.16, u * 0.12, u * 0.16);
      c.fillStyle = '#ffeab0'; K.box(c, a.x - u * 0.08, top - u * 0.12, u * 0.16, u * 0.22, u * 0.04); c.fill();
      c.fillStyle = '#2c2540'; c.beginPath(); c.moveTo(a.x - u * 0.12, top - u * 0.1); c.lineTo(a.x, top - u * 0.22); c.lineTo(a.x + u * 0.12, top - u * 0.1); c.fill();
    }
    function lanterns(z, k) {                          // paper lanterns on a string from house to house
      if (z < 2.2 || z > 60) return;
      var u = f / z, i, q;
      c.strokeStyle = 'rgba(40,25,55,.7)'; c.lineWidth = Math.max(0.7, u * 0.012); c.beginPath();
      var row = [];
      for (i = 0; i <= 8; i++) { q = at(z, -WALL + i * WALL / 4, 2.95 - 0.42 * (1 - Math.pow(i / 4 - 1, 2))); row.push(q); if (i) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y); }
      c.stroke();
      for (i = 1; i < 8; i++) {
        q = row[i]; var col = LANTERNS[(i + k) % 4], r = u * 0.085, sway = Math.sin(v.t * 2 + i + k) * r * 0.25;
        if (z < 40) glow(c, col, q.x + sway, q.y + r, r * 3.4, 0.3 + L.glow * 0.4);
        c.fillStyle = col; c.beginPath(); c.ellipse(q.x + sway, q.y + r * 1.1, r, r * 1.15, 0, 0, 7); c.fill();
      }
    }

    // Everything that stands on the street waits until the houses of its lot are painted: a lamp in
    // front of a wall must not end up behind it. Items are painted far to near.
    var items = [], first = Math.floor((base - CAR_Z) / LOT);
    function add(z, paint) { var l = Math.floor((z + v.s - CAR_Z) / LOT); (items[l - first] || (items[l - first] = [])).push({ z: z, paint: paint }); }
    v.sprites.forEach(function (sp) {
      var z = sp.s - v.s + CAR_Z; if (z < 0.9 || z >= FAR - 1) return;
      add(z, function () {
        var g = at(z);
        c.save();
        if (z < CAR_Z) c.globalAlpha = Math.max(0, (z - 0.9) / (CAR_Z - 0.9)) * 0.7;
        sp.draw(c, g.x + (sp.x || 0) * g.u, g.y, g.u);
        c.restore();
      });
    });
    add(CAR_Z, function () {
      var me = at(CAR_Z); v.rider(c, me.x + v.x * me.u, me.y, me.u);
      if (v.near) v.near(c, function (x, z) { return at(z, x); });
    });
    for (n = 0; n < FAR - 1; n++) (function (z, i) {
      if (z < 0.9) return;
      if (mod(i, 12) === 2) add(z, function () { lamp(z, 1); }); else if (mod(i, 12) === 8) add(z, function () { lamp(z, -1); });
      if (mod(i, 15) === 5) add(z, function () { lanterns(z, Math.floor(i / 15) & 7); });
    })(n - frac, base + n - CAR_Z);
    function lot(l) {
      house(l, -1); house(l, 1);
      if (items[l - first]) items[l - first].sort(function (a, b) { return b.z - a.z; }).forEach(function (o) { o.paint(); });
    }

    for (n = FAR - 1; n >= 0; n--) {
      var a = pts[n], q = pts[n + 1], i = base + n - CAR_Z, F = fog(n), band = mod(i, 2);
      if (q.y < a.y && q.y < h) {
        c.fillStyle = mix(L.ground, L.haze, F); c.fillRect(0, q.y - 1, w, Math.min(h, a.y) - q.y + 2);
        flat(a, q, -WALL, -1, mix(L.path[mod(i >> 1, 2)], L.haze, F)); flat(a, q, 1, WALL, mix(L.path[mod(i >> 1, 2)], L.haze, F));
        flat(a, q, -1, 1, mix(L.road[band], L.haze, F));
        flat(a, q, -1.05, -0.98, mix(L.kerb, L.haze, F)); flat(a, q, 0.98, 1.05, mix(L.kerb, L.haze, F));
        if (v.ice && v.ice(i)) {                       // a long frozen puddle, with a shine that moves as you pass
          flat(a, q, -0.97, 0.97, mix('#bdeaf7', L.haze, F)); flat(a, q, -0.9 + hash(i) * 0.12, 0.88 - hash(i + 3) * 0.12, mix('#dff8ff', L.haze, F));
          if (n < 40 && mod(i, 5) < 2) flat(a, q, -0.5 + hash(i >> 2) * 0.7, -0.3 + hash(i >> 2) * 0.7, mix('#ffffff', L.haze, F));
        } else if (n < 26 && n - frac > 0.8) {                // cobbles: three rows of stones to a piece of road
          c.strokeStyle = L.joint; c.lineWidth = Math.max(0.6, a.u * 0.011); c.globalAlpha = Math.min(1, (26 - n) / 10); c.beginPath();
          for (var r = 0; r < 3; r++) {
            var e = at(n - frac + r / 3), g = at(n - frac + (r + 1) / 3), odd = mod(i * 3 + r, 2) / 2;
            c.moveTo(e.x - e.u * 0.97, e.y); c.lineTo(e.x + e.u * 0.97, e.y);
            if (n < 13) for (var j = -5; j < 5; j++) { var jx = (j + odd + 0.25) / 5.2; c.moveTo(e.x + jx * e.u, e.y); c.lineTo(g.x + jx * g.u, g.y); }
          }
          c.stroke(); c.globalAlpha = 1;
        }
        if (n < 60) { flat(a, q, -0.4, -0.37, mix(L.kerb, L.haze, F)); flat(a, q, 0.37, 0.4, mix(L.kerb, L.haze, F)); }   // old tram rails
        var fin = v.finish === undefined ? -1 : i - v.finish;
        if (fin >= 0 && fin < 3) for (var k = 0; k < 8; k++) flat(a, q, -1 + k / 4, -0.75 + k / 4, (k + fin) % 2 ? '#fff6e6' : '#d8402f');   // a table cloth for a finish line
      }
      if (mod(i, LOT) === 0) lot(i / LOT);
    }
    if (mod(base - CAR_Z, LOT)) lot(first);            // the houses right beside us

    if (!calm && (L.rain || L.snow || L.drift || v.gust)) weather(c, w, h, v, L, hor);
  }

  function weather(c, w, h, v, L, hor) {
    var fast = v.speed || 0, i, gust = v.gust || 0;
    if (gust) {                                        // white streaks show where the wind comes from
      c.strokeStyle = 'rgba(255,255,255,' + (0.5 * Math.min(1, Math.abs(gust))).toFixed(2) + ')'; c.lineWidth = 2.5; c.lineCap = 'round'; c.beginPath();
      for (i = 0; i < 16; i++) { var gx = ((hash(i) + v.t * (0.9 + hash(i + 5) * 0.6) * (gust > 0 ? 1 : -1)) % 1 + 1) % 1 * (w + 160) - 80, gy = hor + hash(i + 33) * (h - hor) * 0.75, gl = (34 + hash(i + 8) * 50) * (gust > 0 ? -1 : 1); c.moveTo(gx, gy); c.quadraticCurveTo(gx + gl / 2, gy - 7, gx + gl, gy); }
      c.stroke();
    }
    if (L.drift) {                                     // petals or leaves
      for (i = 0; i < 34; i++) {
        var k2 = (hash(i) + v.t * (0.1 + hash(i + 70) * 0.09)) % 1, lx = ((hash(i + 140) + Math.sin(v.t * 0.9 + i) * 0.04 + v.t * 0.02) % 1) * w, ly = k2 * h, sz = 3.5 + hash(i + 20) * 4.5;
        c.fillStyle = L.drift[i % L.drift.length]; c.beginPath(); c.ellipse(lx, ly, sz, sz * (0.35 + 0.35 * Math.abs(Math.sin(v.t * 3 + i))), v.t * 1.5 + i, 0, 7); c.fill();
      }
      return;
    }
    if (!L.rain && !L.snow) return;
    if (L.rain) {
      c.strokeStyle = 'rgba(215,225,255,.38)'; c.lineWidth = 1.3; c.beginPath();
      for (i = 0; i < 60; i++) {
        var k = (hash(i) + v.t * (1.5 + hash(i + 70) * 0.7)) % 1, x = hash(i + 140 + Math.floor(hash(i) + v.t * 1.5) % 50) * w, y = k * h, out = (x - w / 2) * 0.05 * (0.4 + fast);
        c.moveTo(x, y); c.lineTo(x + out, y + 18 + fast * 8);
      }
      c.stroke();
    } else {
      c.fillStyle = '#fff'; c.globalAlpha = 0.85; c.beginPath();
      for (i = 0; i < 70; i++) {                       // flakes come towards us from the end of the street
        var d = 1 - (hash(i) + v.t * 0.1 + v.s * 0.012) % 1, a = hash(i + 50) * 6.3, r = (1 / (d + 0.12) - 0.8) * w * 0.12;
        var fx = w / 2 + Math.cos(a) * r + Math.sin(v.t + i) * 6, fy = hor + Math.sin(a) * r + (1 - d) * 40, s = 0.8 + (1 - d) * 2.8;
        c.moveTo(fx + s, fy); c.arc(fx, fy, s, 0, 7);
      }
      c.fill(); c.globalAlpha = 1;
    }
  }

  // ---------- the pot ----------
  // Bottom centre at (x, y), w wide. The front is glass, so the soup is in sight.
  function pot(c, x, y, w, soup, side, front, color) {
    var h = w * 0.74, hw = w / 2;
    c.save(); c.translate(x, y);
    c.strokeStyle = '#8a431f'; c.lineWidth = w * 0.055;
    [-1, 1].forEach(function (k) { c.beginPath(); c.arc(k * hw * 1.04, -h * 0.62, w * 0.09, 0, 7); c.stroke(); });
    function belly(k) { c.beginPath(); c.moveTo(-hw * 0.9 * k, -h * 0.98); c.bezierCurveTo(-hw * 1.16 * k, -h * 0.5, -hw * 1.02 * k, 0, -hw * 0.45 * k, 0); c.lineTo(hw * 0.45 * k, 0); c.bezierCurveTo(hw * 1.02 * k, 0, hw * 1.16 * k, -h * 0.5, hw * 0.9 * k, -h * 0.98); c.closePath(); }
    var metal = c.createLinearGradient(-hw, 0, hw, 0);
    metal.addColorStop(0, '#b35a2a'); metal.addColorStop(0.22, '#ffb27a'); metal.addColorStop(0.5, '#d9773c'); metal.addColorStop(1, '#8a431f');
    c.fillStyle = metal; belly(1); c.fill();
    c.save(); c.translate(0, -h * 0.07); belly(0.84); c.clip();
    c.fillStyle = '#3a2130'; c.fillRect(-hw, -h, w, h * 1.1);
    var top = -h * (0.08 + 0.8 * soup), k = Math.max(-1, Math.min(1, side)) * hw * 0.62, wave = Math.max(-0.5, Math.min(0.5, front)) * h * 0.4;
    function surface(px) { var a = px / hw; return top - k * a - wave * 0.5 * (1 - a * a); }
    c.fillStyle = color; c.beginPath(); c.moveTo(-hw, h); c.lineTo(-hw, top + k); c.quadraticCurveTo(0, top - wave, hw, top - k); c.lineTo(hw, h); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = w * 0.035; c.beginPath(); c.moveTo(-hw, top + k); c.quadraticCurveTo(0, top - wave, hw, top - k); c.stroke();
    [[-0.5, '#ff9a3d'], [0.05, '#7cc05c'], [0.5, '#fff3df']].forEach(function (b) {   // carrot, parsley and a dumpling
      c.fillStyle = b[1]; c.beginPath(); c.arc(b[0] * hw, surface(b[0] * hw) + w * 0.03, w * 0.055, 0, 7); c.fill();
      c.strokeStyle = 'rgba(60,20,30,.3)'; c.lineWidth = w * 0.012; c.stroke();
    });
    c.restore();
    c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.ellipse(-hw * 0.62, -h * 0.55, w * 0.035, h * 0.24, 0.08, 0, 7); c.fill();
    c.fillStyle = '#ffc391'; K.box(c, -hw * 1.0, -h * 1.05, w, h * 0.12, h * 0.06); c.fill();
    c.fillStyle = 'rgba(110,45,20,.4)'; c.fillRect(-hw * 0.94, -h * 0.955, w * 0.94, h * 0.03);
    c.restore();
  }

  // ---------- the scooter ----------
  // The back wheel stands at (x, y). o: { lean, brake, soup, side, front, color, t, steam }
  function scooter(c, x, y, size, o) {
    var t = o.t || 0;
    function part(col, x, y, w, h, r) { c.fillStyle = col; K.box(c, x, y, w, h, r); c.fill(); }
    c.save(); c.translate(x, y); c.scale(size / 100, size / 100);
    c.fillStyle = 'rgba(25,10,40,.34)'; c.beginPath(); c.ellipse(0, 0, 44, 8, 0, 0, 7); c.fill();
    c.rotate(o.lean || 0);
    // the driver looks over the pot: scarf, jacket, helmet
    c.strokeStyle = '#2f2740'; c.lineWidth = 4; c.beginPath(); c.moveTo(-40, -112); c.lineTo(40, -112); c.stroke();
    [-1, 1].forEach(function (k) { c.fillStyle = '#2f2740'; c.beginPath(); c.arc(k * 45, -122, 7.5, 0, 7); c.fill(); c.fillStyle = '#cfe6f2'; c.beginPath(); c.arc(k * 45, -122, 5.4, 0, 7); c.fill(); });
    part('#f3b32f', -27, -140, 54, 48, 17); part('#d9941a', -36, -128, 13, 26, 6); part('#d9941a', 23, -128, 13, 26, 6);
    var flap = Math.sin(t * 13) * 5;
    c.fillStyle = '#d8402f'; c.beginPath(); c.moveTo(8, -139); c.quadraticCurveTo(28, -150 + flap, 46, -141 - flap); c.lineTo(45, -131 - flap); c.quadraticCurveTo(26, -138 + flap, 8, -129); c.fill();
    part('#d8402f', -17, -142, 34, 11, 5);
    c.fillStyle = '#fff3df'; c.beginPath(); c.arc(0, -156, 20, 0, 7); c.fill();
    c.save(); c.beginPath(); c.arc(0, -156, 20, 0, 7); c.clip(); c.fillStyle = '#1f7a6d'; c.fillRect(-6, -180, 12, 50); c.fillStyle = 'rgba(60,20,60,.16)'; c.fillRect(4, -180, 20, 50); c.restore();
    part('#2f2740', -19, -146, 38, 5, 2);
    // shoes, wheel, body
    part('#5a3a30', -33, -30, 13, 9, 4); part('#5a3a30', 20, -30, 13, 9, 4);
    part('#1c1826', -8, -28, 16, 29, 7); part('#45405a', -2, -27, 4, 27, 2);
    part('#b9c0cc', 14, -20, 9, 14, 4);
    c.fillStyle = '#1f9a86'; c.beginPath(); c.moveTo(-17, -62); c.bezierCurveTo(-38, -58, -34, -18, -18, -16); c.lineTo(18, -16); c.bezierCurveTo(34, -18, 38, -58, 17, -62); c.fill();
    c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.ellipse(-22, -42, 4, 13, 0.15, 0, 7); c.fill();
    c.fillStyle = 'rgba(10,40,50,.25)'; c.beginPath(); c.ellipse(21, -36, 6, 17, -0.15, 0, 7); c.fill();
    part('#fff3df', -11, -33, 22, 13, 3); part('#2f2740', -7, -28, 14, 3, 1);
    if (o.brake) glow(c, '#ff4030', 0, -45, 34, 0.9);
    c.fillStyle = o.brake ? '#ff4a3a' : '#b32330'; c.beginPath(); c.arc(0, -45, 7, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(-2, -47, 2, 0, 7); c.fill();
    part('#2f2740', -34, -66, 68, 6, 3);
    pot(c, 0, -65, 76, o.soup, o.side, o.front, o.color);
    if (o.steam && !calm) for (var i = 0; i < 4; i++) {
      var k = (t * 0.7 + i / 4) % 1; c.fillStyle = 'rgba(255,255,255,' + (0.5 * (1 - k) * Math.min(1, k * 5)).toFixed(2) + ')';
      c.beginPath(); c.arc((i - 1.5) * 15 + Math.sin(k * 6 + i) * 6, -124 - k * 58, 5 + k * 9, 0, 7); c.fill();
    }
    c.restore();
  }

  // ---------- cats ----------
  var FURS = [['#f0913c', '#c9661e'], ['#8b90a8', '#646a86'], ['#35303f', '#1f1b28'], ['#fff0dc', '#e2b98c'], ['#a9764a', '#7a4e2c'], ['#d8d3de', '#4e465c']];
  function cat(c, x, y, size, i, step, sit) {
    var fur = FURS[i % FURS.length], up = sit ? 0 : Math.abs(Math.sin(step)) * 9, k;
    c.save(); c.translate(x, y); c.scale(size / 100, size / 100);
    c.fillStyle = 'rgba(25,10,40,.3)'; c.beginPath(); c.ellipse(0, 0, 34, 7, 0, 0, 7); c.fill();
    c.translate(0, -up); c.lineCap = 'round';
    c.strokeStyle = fur[1]; c.lineWidth = 11;
    if (!sit) for (k = -1; k < 2; k += 2) { c.beginPath(); c.moveTo(k * 17, -24); c.lineTo(k * 20 + Math.sin(step + k) * 5, -4 + up * 0.7 * (k > 0 ? 1 : 0.4)); c.stroke(); }
    c.fillStyle = fur[0]; c.beginPath(); c.ellipse(0, sit ? -30 : -36, 28, sit ? 31 : 26, 0, 0, 7); c.fill();
    c.fillStyle = fur[1]; for (k = 0; k < 3; k++) { K.box(c, -9 + k, -58 + k * 11, 18 - k * 2, 4, 2); c.fill(); }
    // head and ears, over the back
    c.fillStyle = fur[0];
    [-1, 1].forEach(function (s) { c.beginPath(); c.moveTo(s * 22, -76); c.lineTo(s * 21, -103); c.lineTo(s * 4, -90); c.fill(); });
    c.beginPath(); c.ellipse(0, -74, 24, 20, 0, 0, 7); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.6;
    c.beginPath(); [-1, 1].forEach(function (s) { c.moveTo(s * 21, -70); c.lineTo(s * 36, -74); c.moveTo(s * 21, -66); c.lineTo(s * 36, -65); }); c.stroke();
    // the tail comes last, it is nearest
    var wag = Math.sin(step * (sit ? 0.5 : 0.7)) * 14;
    c.strokeStyle = fur[1]; c.lineWidth = 10; c.beginPath(); c.moveTo(0, -22); c.bezierCurveTo(16, -30, 12 + wag, -60, 24 + wag, -76); c.stroke();
    c.restore();
  }

  root.Street = { draw: draw, scooter: scooter, pot: pot, cat: cat, glow: glow, LOOKS: LOOKS, CAR_Z: CAR_Z };
})(window);
