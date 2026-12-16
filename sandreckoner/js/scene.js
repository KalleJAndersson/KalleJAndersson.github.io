/*
 * The Sand Reckoner: the beach at Syracuse, drawn on a canvas.
 * Pure drawing code. It reads a small "view" object from ui.js each frame:
 *   { spheres, progress, owned, labels[], night (optional override) }
 */
(function (root) {
  'use strict';

  var W = 960, H = 560;
  var HORIZON = 228, SHORE = 336;
  var DAY_SECONDS = 300;           // one full day and night every five minutes

  var cv, cx, view = { spheres: 0, progress: 0, owned: {}, labels: [], current: '' };
  var t0 = performance.now();
  var timeOffset = 0.12;           // start the game in the soft morning
  var particles = [], floaters = [];
  var stars = [], dots = [], clouds = [], boats = [];

  function rand(seed) {
    var x = Math.sin(seed * 999.13) * 43758.5453;
    return x - Math.floor(x);
  }

  function build() {
    var i;
    for (i = 0; i < 160; i++) stars.push({ x: rand(i + 1) * W, y: rand(i + 300) * (HORIZON - 10), r: 0.5 + rand(i + 600) * 1.4, tw: rand(i + 900) * 6.28 });
    // Sand stipple for the sphere diagram: points in a unit disc, sorted from
    // the middle outwards, so filling looks like sand piling up from the centre.
    for (i = 0; i < 900; i++) {
      var a = rand(i + 2000) * Math.PI * 2;
      var r = Math.sqrt(rand(i + 3000));
      dots.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, r: r, s: 0.8 + rand(i + 4000) * 1.4, c: rand(i + 5000) });
    }
    dots.sort(function (p, q) { return p.r - q.r; });
    for (i = 0; i < 5; i++) clouds.push({ x: rand(i + 70) * W, y: 30 + rand(i + 80) * 110, s: 0.6 + rand(i + 90) * 0.8, v: 4 + rand(i + 100) * 6 });
    for (i = 0; i < 4; i++) boats.push({ x: rand(i + 40) * W, y: HORIZON + 14 + i * 16, v: (rand(i + 50) - 0.5) * 10, s: 0.6 + i * 0.18, sail: ['#f4ead6', '#e0a46a', '#c96f4a', '#e8d9a8'][i] });
  }

  // ---------- colour helpers ----------

  function mix(a, b, f) {
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  }
  function rgb(c, alpha) {
    var s = Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]);
    return alpha === undefined ? 'rgb(' + s + ')' : 'rgba(' + s + ',' + alpha + ')';
  }

  // Sky keyframes over the day: [phase, top colour, horizon colour]
  var SKY = [
    [0.00, [52, 60, 112], [236, 160, 140]],   // dawn
    [0.10, [120, 170, 214], [250, 214, 170]], // morning
    [0.35, [104, 172, 226], [206, 232, 240]], // midday
    [0.55, [120, 140, 200], [252, 190, 120]], // golden hour
    [0.65, [70, 56, 120], [232, 120, 110]],   // dusk
    [0.75, [18, 24, 58], [52, 56, 104]],      // night
    [0.92, [16, 22, 54], [46, 50, 96]],       // late night
    [1.00, [52, 60, 112], [236, 160, 140]]    // dawn again
  ];

  function skyAt(p) {
    for (var i = 0; i < SKY.length - 1; i++) {
      var a = SKY[i], b = SKY[i + 1];
      if (p >= a[0] && p <= b[0]) {
        var f = (p - a[0]) / (b[0] - a[0]);
        return { top: mix(a[1], b[1], f), low: mix(a[2], b[2], f) };
      }
    }
    return { top: SKY[0][1], low: SKY[0][2] };
  }

  // 0 in full day, 1 in deep night.
  function darkness(p) {
    if (p < 0.08) return 1 - p / 0.08 * 0.9 - 0.1 * (p / 0.08);
    if (p < 0.55) return 0;
    if (p < 0.72) return (p - 0.55) / 0.17;
    if (p < 0.95) return 1;
    return 1 - (p - 0.95) / 0.05 * 0.2;
  }

  // ---------- drawing ----------

  function drawSky(p, now) {
    var sky = skyAt(p);
    var g = cx.createLinearGradient(0, 0, 0, HORIZON);
    g.addColorStop(0, rgb(sky.top));
    g.addColorStop(1, rgb(sky.low));
    cx.fillStyle = g;
    cx.fillRect(0, 0, W, HORIZON + 2);

    var dark = darkness(p);
    // Stars: more of them appear as Archimedes counts further out.
    if (dark > 0.05) {
      var extra = Math.min(stars.length, 60 + view.spheres * 10);
      for (var i = 0; i < extra; i++) {
        var st = stars[i];
        var a = dark * (0.5 + 0.5 * Math.sin(now / 900 + st.tw));
        cx.fillStyle = 'rgba(255,248,225,' + a.toFixed(3) + ')';
        cx.beginPath(); cx.arc(st.x, st.y, st.r, 0, 6.283); cx.fill();
      }
      // Late in the game the night sky shows Archimedes' imaginary spheres.
      if (view.spheres >= 7) {
        cx.strokeStyle = 'rgba(255,230,170,' + (0.18 * dark).toFixed(3) + ')';
        cx.lineWidth = 1;
        for (var k = 0; k < view.spheres - 6; k++) {
          cx.beginPath();
          cx.ellipse(W * 0.5, HORIZON + 30, 120 + k * 110, 70 + k * 55, 0, Math.PI, 2 * Math.PI);
          cx.stroke();
        }
      }
    }

    // Sun by day, moon by night, both on a gentle arc.
    var dayP = (p + 0.04) / 0.72;      // 0..1 while the sun is up
    if (dayP > 0 && dayP < 1) {
      var sx = 80 + dayP * (W - 160);
      var sy = HORIZON + 10 - Math.sin(dayP * Math.PI) * 190;
      var sg = cx.createRadialGradient(sx, sy, 4, sx, sy, 70);
      sg.addColorStop(0, 'rgba(255,240,200,0.95)');
      sg.addColorStop(0.3, 'rgba(255,214,150,0.45)');
      sg.addColorStop(1, 'rgba(255,200,140,0)');
      cx.fillStyle = sg;
      cx.beginPath(); cx.arc(sx, sy, 70, 0, 6.283); cx.fill();
      cx.fillStyle = '#fff3d6';
      cx.beginPath(); cx.arc(sx, sy, 18, 0, 6.283); cx.fill();
    }
    var nightP = (p - 0.66) / 0.36;
    if (nightP > 0 && nightP < 1) {
      var mx = 120 + nightP * (W - 240);
      var my = HORIZON - Math.sin(nightP * Math.PI) * 170;
      cx.fillStyle = 'rgba(250,244,220,0.95)';
      cx.beginPath(); cx.arc(mx, my, 14, 0, 6.283); cx.fill();
      cx.fillStyle = rgb(skyAt(p).top);
      cx.beginPath(); cx.arc(mx + 6, my - 3, 12, 0, 6.283); cx.fill();
    }

    // Clouds drift by during the day.
    var cloudA = 0.75 * (1 - dark) + 0.12;
    clouds.forEach(function (c) {
      var x = ((c.x + now / 1000 * c.v) % (W + 200)) - 100;
      cx.fillStyle = 'rgba(255,250,240,' + cloudA.toFixed(3) + ')';
      cx.beginPath();
      cx.ellipse(x, c.y, 46 * c.s, 13 * c.s, 0, 0, 6.283);
      cx.ellipse(x + 26 * c.s, c.y - 8 * c.s, 30 * c.s, 13 * c.s, 0, 0, 6.283);
      cx.ellipse(x - 24 * c.s, c.y - 4 * c.s, 24 * c.s, 10 * c.s, 0, 0, 6.283);
      cx.fill();
    });
  }

  function drawFarLand(p) {
    var dark = darkness(p);
    var land = mix([150, 140, 150], [40, 44, 74], dark);
    // Etna, far away to the north, with a wisp of smoke.
    cx.fillStyle = rgb(mix(land, skyAt(p).low, 0.45));
    cx.beginPath();
    cx.moveTo(620, HORIZON); cx.lineTo(760, HORIZON - 58); cx.lineTo(778, HORIZON - 60);
    cx.lineTo(930, HORIZON); cx.closePath(); cx.fill();
    // Syracuse on its headland: walls, houses and a temple.
    cx.fillStyle = rgb(land);
    cx.fillRect(0, HORIZON - 14, 210, 14);
    var houses = [[10, 10], [30, 16], [52, 12], [70, 20], [96, 14], [150, 18], [176, 11]];
    houses.forEach(function (h) { cx.fillRect(h[0], HORIZON - 14 - h[1], 18, h[1]); });
    // Temple of Athena: steps, columns, pediment.
    cx.fillRect(112, HORIZON - 40, 36, 4);
    for (var c = 0; c < 6; c++) cx.fillRect(114 + c * 6, HORIZON - 36, 3, 22);
    cx.beginPath(); cx.moveTo(110, HORIZON - 40); cx.lineTo(130, HORIZON - 50); cx.lineTo(150, HORIZON - 40); cx.fill();
    // Lit windows at night.
    if (dark > 0.4) {
      cx.fillStyle = 'rgba(255,200,110,' + (dark * 0.9).toFixed(2) + ')';
      [[14, 4], [36, 8], [74, 9], [100, 6], [156, 9], [180, 5]].forEach(function (w) { cx.fillRect(w[0], HORIZON - 14 - w[1], 3, 3); });
    }
  }

  function drawSea(p, now) {
    var dark = darkness(p);
    var top = mix([88, 168, 184], [22, 40, 80], dark);
    var low = mix([60, 140, 160], [18, 34, 66], dark);
    var g = cx.createLinearGradient(0, HORIZON, 0, SHORE + 20);
    g.addColorStop(0, rgb(top));
    g.addColorStop(1, rgb(low));
    cx.fillStyle = g;
    cx.fillRect(0, HORIZON, W, SHORE - HORIZON + 30);

    // Sparkles on the water.
    cx.fillStyle = 'rgba(255,255,240,' + (0.35 - dark * 0.2).toFixed(2) + ')';
    for (var i = 0; i < 40; i++) {
      var x = (rand(i + 7) * W + now / 60 * (0.5 + rand(i + 8))) % W;
      var y = HORIZON + 6 + rand(i + 9) * (SHORE - HORIZON - 20);
      var w = 6 + 8 * Math.abs(Math.sin(now / 700 + i));
      cx.fillRect(x, y, w, 1.5);
    }

    // Fishing boats; more of them as the counting becomes famous.
    var nb = Math.min(boats.length, 1 + Math.floor(view.spheres / 3));
    for (var b = 0; b < nb; b++) {
      var bo = boats[b];
      var bx = ((bo.x + now / 1000 * bo.v) % (W + 120) + W + 120) % (W + 120) - 60;
      var by = bo.y + Math.sin(now / 800 + b) * 1.5;
      var s = bo.s;
      cx.fillStyle = rgb(mix([110, 70, 40], [30, 30, 50], dark));
      cx.beginPath();
      cx.moveTo(bx - 22 * s, by); cx.lineTo(bx + 22 * s, by);
      cx.lineTo(bx + 15 * s, by + 7 * s); cx.lineTo(bx - 15 * s, by + 7 * s); cx.fill();
      cx.fillRect(bx - 1, by - 30 * s, 2, 30 * s);
      cx.fillStyle = rgb(mix(hex(bo.sail), [60, 60, 90], dark * 0.7));
      cx.beginPath(); cx.moveTo(bx + 1, by - 29 * s); cx.lineTo(bx + 18 * s, by - 4 * s); cx.lineTo(bx + 1, by - 4 * s); cx.fill();
    }
  }

  function hex(h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }

  function drawBeach(p, now) {
    var dark = darkness(p);
    // The tide line slides gently up and down the sand.
    var tide = Math.sin(now / 1000 * (2 * Math.PI / 11)) * 9;
    var sandTop = mix([240, 214, 166], [92, 86, 104], dark * 0.85);
    var sandLow = mix([226, 190, 136], [70, 64, 86], dark * 0.85);
    var g = cx.createLinearGradient(0, SHORE, 0, H);
    g.addColorStop(0, rgb(sandTop));
    g.addColorStop(1, rgb(sandLow));
    cx.fillStyle = g;
    cx.beginPath();
    cx.moveTo(0, SHORE + tide);
    for (var x = 0; x <= W; x += 20) cx.lineTo(x, SHORE + tide + Math.sin(x / 70 + now / 1500) * 5);
    cx.lineTo(W, H); cx.lineTo(0, H); cx.fill();

    // Wet sand and foam.
    cx.strokeStyle = 'rgba(255,255,255,' + (0.75 - dark * 0.4).toFixed(2) + ')';
    cx.lineWidth = 3;
    cx.beginPath();
    for (var x2 = 0; x2 <= W; x2 += 20) {
      var y = SHORE + tide + Math.sin(x2 / 70 + now / 1500) * 5;
      if (x2 === 0) cx.moveTo(x2, y); else cx.lineTo(x2, y);
    }
    cx.stroke();
    cx.strokeStyle = 'rgba(255,255,255,' + (0.3 - dark * 0.15).toFixed(2) + ')';
    cx.lineWidth = 1.5;
    cx.beginPath();
    for (var x3 = 0; x3 <= W; x3 += 20) {
      var y3 = SHORE + tide - 10 + Math.sin(x3 / 50 + now / 1100) * 4;
      if (x3 === 0) cx.moveTo(x3, y3); else cx.lineTo(x3, y3);
    }
    cx.stroke();

    // Little shells and pebbles.
    for (var i = 0; i < 26; i++) {
      var sx = rand(i + 111) * W, sy = SHORE + 30 + rand(i + 222) * (H - SHORE - 40);
      cx.fillStyle = rgb(mix(i % 3 ? [250, 236, 220] : [214, 150, 130], [80, 76, 96], dark * 0.8));
      cx.beginPath(); cx.ellipse(sx, sy, 3, 2, rand(i) * 3, 0, 6.283); cx.fill();
    }
  }

  // The diagram Archimedes draws in the sand: one ring per filled sphere,
  // and the sphere being filled now, slowly covered in counted sand.
  function drawDiagram(p, now) {
    var dark = darkness(p);
    var ox = 600, oy = 452, R = 200, squash = 0.36;
    var line = rgb(mix([150, 108, 64], [190, 170, 140], dark * 0.7));

    // Counted sand piling up inside the current ring.
    var n = Math.floor(dots.length * Math.max(0, Math.min(1, view.progress)));
    for (var i = 0; i < n; i++) {
      var d = dots[i];
      var c = d.c < 0.5 ? [196, 150, 92] : d.c < 0.85 ? [214, 172, 112] : [250, 230, 190];
      cx.fillStyle = rgb(mix(c, [120, 110, 130], dark * 0.6));
      cx.fillRect(ox + d.x * R - d.s / 2, oy + d.y * R * squash - d.s / 2, d.s, d.s);
    }

    // Rings for filled spheres, each smaller as the count moves outwards.
    var rings = Math.min(view.spheres, 6);
    cx.lineWidth = 1.5;
    cx.strokeStyle = line;
    for (var k = 1; k <= rings; k++) {
      var rr = R * Math.pow(0.66, k);
      cx.beginPath(); cx.ellipse(ox, oy, rr, rr * squash, 0, 0, 6.283); cx.stroke();
    }
    // The current ring, drawn with a stick: a little wobbly.
    cx.lineWidth = 2.5;
    cx.beginPath();
    for (var a = 0; a <= 64; a++) {
      var ang = a / 64 * Math.PI * 2;
      var wob = 1 + Math.sin(ang * 5 + 1.3) * 0.012;
      var x = ox + Math.cos(ang) * R * wob, y = oy + Math.sin(ang) * R * squash * wob;
      if (a === 0) cx.moveTo(x, y); else cx.lineTo(x, y);
    }
    cx.stroke();
    // A diameter line, like in the old geometry books.
    cx.setLineDash([6, 6]);
    cx.lineWidth = 1;
    cx.beginPath(); cx.moveTo(ox - R, oy); cx.lineTo(ox + R, oy); cx.stroke();
    cx.setLineDash([]);

    // Label written in the sand.
    cx.fillStyle = line;
    cx.font = 'italic 17px Georgia, serif';
    cx.textAlign = 'center';
    cx.fillText(view.current || '', ox, oy + R * squash + 24);
    cx.textAlign = 'left';
  }

  function person(x, y, s, robe, skin, opts) {
    opts = opts || {};
    var bob = opts.bob || 0;
    cx.fillStyle = robe;
    cx.beginPath();
    cx.moveTo(x - 9 * s, y); cx.lineTo(x + 9 * s, y); cx.lineTo(x + 5 * s, y - 24 * s + bob); cx.lineTo(x - 5 * s, y - 24 * s + bob);
    cx.fill();
    cx.fillStyle = skin;
    cx.beginPath(); cx.arc(x, y - 30 * s + bob, 6.5 * s, 0, 6.283); cx.fill();
    if (opts.hair) {
      cx.fillStyle = opts.hair;
      cx.beginPath(); cx.arc(x, y - 32 * s + bob, 6.5 * s, Math.PI, 2 * Math.PI); cx.fill();
    }
  }

  function drawArchimedes(p, now) {
    var dark = darkness(p);
    var x = 300, y = 488;
    var shade = function (c) { return rgb(mix(c, [60, 60, 90], dark * 0.6)); };
    // Oil lamp glow at night: the cosiest part of the beach.
    if (dark > 0.2) {
      var lg = cx.createRadialGradient(x + 40, y - 10, 5, x + 40, y - 10, 160);
      lg.addColorStop(0, 'rgba(255,190,100,' + (0.45 * dark).toFixed(3) + ')');
      lg.addColorStop(1, 'rgba(255,190,100,0)');
      cx.fillStyle = lg;
      cx.beginPath(); cx.arc(x + 40, y - 10, 160, 0, 6.283); cx.fill();
    }
    // Lamp.
    cx.fillStyle = shade([150, 96, 60]);
    cx.beginPath(); cx.ellipse(x + 40, y - 2, 10, 4, 0, 0, 6.283); cx.fill();
    if (dark > 0.2) {
      var fl = 1 + Math.sin(now / 90) * 0.15;
      cx.fillStyle = 'rgba(255,214,120,0.95)';
      cx.beginPath(); cx.ellipse(x + 48, y - 9, 2.5 * fl, 5 * fl, 0, 0, 6.283); cx.fill();
    }
    // Seated body in a white chiton with a terracotta cloak.
    cx.fillStyle = shade([246, 242, 230]);
    cx.beginPath(); cx.ellipse(x, y - 18, 20, 24, 0, 0, 6.283); cx.fill();
    cx.fillStyle = shade([200, 110, 76]);
    cx.beginPath(); cx.moveTo(x - 20, y - 30); cx.lineTo(x + 2, y - 40); cx.lineTo(x - 6, y); cx.lineTo(x - 22, y - 4); cx.fill();
    // Legs crossed in front.
    cx.fillStyle = shade([246, 242, 230]);
    cx.beginPath(); cx.ellipse(x + 10, y + 2, 22, 7, 0, 0, 6.283); cx.fill();
    // Head, bald on top with a white beard.
    cx.fillStyle = shade([222, 176, 136]);
    cx.beginPath(); cx.arc(x + 2, y - 50, 11, 0, 6.283); cx.fill();
    cx.fillStyle = shade([236, 236, 236]);
    cx.beginPath(); cx.ellipse(x + 6, y - 42, 7, 9, 0.3, 0, 6.283); cx.fill();
    cx.beginPath(); cx.arc(x - 7, y - 52, 4, 0, 6.283); cx.fill();
    // Arm and drawing stick, moving slowly as he thinks.
    var sway = Math.sin(now / 1400) * 0.12;
    var hx = x + 22, hy = y - 22;
    cx.strokeStyle = shade([222, 176, 136]);
    cx.lineWidth = 5;
    cx.beginPath(); cx.moveTo(x + 8, y - 30); cx.lineTo(hx, hy); cx.stroke();
    cx.strokeStyle = shade([120, 84, 50]);
    cx.lineWidth = 2.5;
    cx.beginPath(); cx.moveTo(hx, hy);
    cx.lineTo(hx + Math.cos(0.5 + sway) * 80, hy + Math.sin(0.5 + sway) * 34); cx.stroke();
  }

  // Helpers appear on the beach as you hire them.
  function drawHelpers(p, now) {
    var dark = darkness(p);
    var o = view.owned || {};
    var dim = function (c) { return rgb(mix(c, [60, 60, 90], dark * 0.6)); };
    var skin = dim([214, 166, 124]);

    // Children with buckets near the water.
    var kids = Math.min(6, o.child > 0 ? 1 + Math.floor(Math.log(o.child) / Math.log(3)) : 0);
    var kidCols = [[96, 156, 190], [230, 160, 70], [170, 100, 150], [110, 170, 110], [220, 110, 90], [240, 210, 110]];
    for (var i = 0; i < kids; i++) {
      var kx = 60 + i * 70 + (i % 2) * 18, ky = 372 + (i % 2) * 14;
      var bob = Math.abs(Math.sin(now / 400 + i * 1.7)) * -3;
      person(kx, ky, 0.7, dim(kidCols[i]), skin, { bob: bob, hair: dim([90, 60, 40]) });
      cx.fillStyle = dim([200, 80, 60]);
      cx.fillRect(kx + 7, ky - 8, 7, 7);
    }
    // Fisherman with a sieve at the waterline.
    if (o.sieve > 0) {
      person(820, 380, 1, dim([110, 120, 140]), skin, { hair: dim([200, 200, 200]) });
      cx.strokeStyle = dim([120, 90, 60]);
      cx.lineWidth = 1;
      var sh = Math.sin(now / 160) * 2;
      cx.beginPath(); cx.ellipse(842 + sh, 360, 14, 5, 0, 0, 6.283); cx.stroke();
      for (var m = -12; m <= 12; m += 4) { cx.beginPath(); cx.moveTo(842 + sh + m, 357); cx.lineTo(842 + sh + m, 363); cx.stroke(); }
    }
    // Hourglass on a little table.
    if (o.hourglass > 0) {
      var hx = 120, hy = 470;
      cx.fillStyle = dim([140, 96, 60]);
      cx.fillRect(hx - 18, hy, 36, 5);
      cx.fillRect(hx - 15, hy + 5, 3, 16); cx.fillRect(hx + 12, hy + 5, 3, 16);
      cx.fillStyle = dim([220, 236, 240]);
      cx.beginPath(); cx.moveTo(hx - 9, hy - 28); cx.lineTo(hx + 9, hy - 28); cx.lineTo(hx, hy - 14); cx.lineTo(hx + 9, hy); cx.lineTo(hx - 9, hy); cx.lineTo(hx, hy - 14); cx.fill();
      var f = (now / 6000) % 1;
      cx.fillStyle = dim([222, 180, 110]);
      cx.beginPath(); cx.moveTo(hx - 9 * (1 - f), hy - 28 + 14 * f); cx.lineTo(hx + 9 * (1 - f), hy - 28 + 14 * f); cx.lineTo(hx, hy - 14); cx.fill();
      cx.beginPath(); cx.moveTo(hx - 9, hy); cx.lineTo(hx + 9, hy); cx.lineTo(hx + 9 * (1 - f), hy - 14 * f); cx.lineTo(hx - 9 * (1 - f), hy - 14 * f); cx.fill();
    }
    // Pupils with sand tables.
    if (o.abax > 0) {
      for (var q = 0; q < Math.min(3, 1 + Math.floor(Math.log10(o.abax + 1))); q++) {
        var px = 420 + q * 46, py = 546;
        person(px, py, 0.8, dim([120 + q * 30, 140, 170 - q * 20]), skin, { hair: dim([70, 50, 30]) });
        cx.fillStyle = dim([230, 200, 150]);
        cx.fillRect(px + 8, py - 18, 18, 12);
        cx.strokeStyle = dim([150, 110, 70]);
        cx.strokeRect(px + 8, py - 18, 18, 12);
      }
    }
    // A sleepy donkey.
    if (o.donkey > 0) {
      var dx = 900, dy = 470;
      cx.fillStyle = dim([150, 140, 136]);
      cx.beginPath(); cx.ellipse(dx, dy, 30, 15, 0, 0, 6.283); cx.fill();
      cx.fillRect(dx - 24, dy + 6, 5, 22); cx.fillRect(dx - 10, dy + 6, 5, 22); cx.fillRect(dx + 8, dy + 6, 5, 22); cx.fillRect(dx + 20, dy + 6, 5, 22);
      var nod = Math.sin(now / 2000) * 3;
      cx.beginPath(); cx.ellipse(dx - 36, dy - 12 + nod, 12, 8, -0.5, 0, 6.283); cx.fill();
      cx.beginPath(); cx.ellipse(dx - 34, dy - 26 + nod, 3, 9, -0.2, 0, 6.283); cx.fill();
      cx.beginPath(); cx.ellipse(dx - 28, dy - 26 + nod, 3, 9, 0.2, 0, 6.283); cx.fill();
      cx.fillStyle = dim([190, 110, 70]);
      cx.fillRect(dx - 10, dy - 14, 20, 14);
    }
    // Archimedes' screw turning on the shore.
    if (o.screw > 0) {
      var sx = 760, sy = 400;
      cx.save();
      cx.translate(sx, sy); cx.rotate(-0.5);
      cx.fillStyle = dim([168, 120, 74]);
      cx.fillRect(-46, -8, 92, 16);
      cx.strokeStyle = dim([110, 74, 44]);
      cx.lineWidth = 2;
      var off = (now / 300) % 12;
      for (var z = -46 + off; z < 46; z += 12) { cx.beginPath(); cx.moveTo(z, -8); cx.lineTo(z + 6, 8); cx.stroke(); }
      cx.restore();
    }
    // Glassblower's kiln, glowing.
    if (o.glass > 0) {
      var gx = 50, gy = 540;
      cx.fillStyle = dim([170, 100, 70]);
      cx.beginPath(); cx.arc(gx, gy, 26, Math.PI, 2 * Math.PI); cx.fill();
      cx.fillStyle = 'rgba(255,' + (150 + Math.floor(40 * Math.sin(now / 300))) + ',60,0.9)';
      cx.beginPath(); cx.arc(gx, gy, 9, Math.PI, 2 * Math.PI); cx.fill();
    }
    // Bronze mirror catching the light.
    if (o.mirror > 0) {
      var mx = 210, my = 400;
      cx.fillStyle = dim([120, 84, 50]);
      cx.fillRect(mx - 2, my, 4, 26);
      var glint = (1 - dark) * (0.5 + 0.5 * Math.sin(now / 500));
      cx.fillStyle = rgb(mix([206, 150, 70], [255, 240, 200], glint));
      cx.beginPath(); cx.ellipse(mx, my - 6, 14, 16, 0.2, 0, 6.283); cx.fill();
    }
    // A bronze star globe with turning rings.
    if (o.orrery > 0) {
      var ox = 860, oy = 548, rot = now / 1600;
      cx.strokeStyle = dim([200, 150, 70]);
      cx.lineWidth = 2;
      cx.beginPath(); cx.ellipse(ox, oy - 26, 18, 18, 0, 0, 6.283); cx.stroke();
      cx.beginPath(); cx.ellipse(ox, oy - 26, 18 * Math.abs(Math.cos(rot)), 18, 0, 0, 6.283); cx.stroke();
      cx.beginPath(); cx.ellipse(ox, oy - 26, 18, 6, rot * 0.3, 0, 6.283); cx.stroke();
      cx.fillStyle = dim([120, 84, 50]); cx.fillRect(ox - 2, oy - 8, 4, 8);
    }
    // Scrolls from Alexandria.
    if (o.library > 0) {
      for (var r = 0; r < 4; r++) {
        cx.fillStyle = dim([236, 220, 180]);
        cx.fillRect(330 + r * 3, 540 - r * 7, 34, 7);
        cx.fillStyle = dim([150, 100, 60]);
        cx.fillRect(328 + r * 3, 539 - r * 7, 3, 9); cx.fillRect(363 + r * 3, 539 - r * 7, 3, 9);
      }
    }
    // Gulls.
    cx.strokeStyle = rgb(mix([80, 80, 90], [200, 200, 220], dark));
    cx.lineWidth = 1.5;
    for (var gI = 0; gI < 3; gI++) {
      var gxx = ((now / 1000 * (14 + gI * 5) + gI * 300) % (W + 100)) - 50;
      var gyy = 70 + gI * 26 + Math.sin(now / 900 + gI) * 8;
      var flap = Math.sin(now / 180 + gI) * 4;
      cx.beginPath(); cx.moveTo(gxx - 9, gyy - flap); cx.quadraticCurveTo(gxx - 4, gyy - 4, gxx, gyy);
      cx.quadraticCurveTo(gxx + 4, gyy - 4, gxx + 9, gyy - flap); cx.stroke();
    }
  }

  function drawParticles(dt) {
    for (var i = particles.length - 1; i >= 0; i--) {
      var q = particles[i];
      q.vy += 500 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt;
      if (q.life <= 0) { particles.splice(i, 1); continue; }
      cx.fillStyle = 'rgba(' + q.c + ',' + Math.min(1, q.life * 2).toFixed(2) + ')';
      cx.fillRect(q.x, q.y, q.s, q.s);
    }
    cx.textAlign = 'center';
    for (var j = floaters.length - 1; j >= 0; j--) {
      var f = floaters[j];
      f.y -= 30 * dt; f.life -= dt;
      if (f.life <= 0) { floaters.splice(j, 1); continue; }
      cx.font = 'bold ' + f.size + 'px Georgia, serif';
      cx.lineWidth = 4;
      cx.strokeStyle = 'rgba(70,40,20,' + Math.min(0.6, f.life).toFixed(2) + ')';
      cx.strokeText(f.text, f.x, f.y);
      cx.fillStyle = 'rgba(' + f.c + ',' + Math.min(1, f.life).toFixed(2) + ')';
      cx.fillText(f.text, f.x, f.y);
    }
    cx.textAlign = 'left';
  }

  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    var p = view.phase !== undefined ? view.phase : (((now - t0) / 1000 / DAY_SECONDS + timeOffset) % 1);
    cx.clearRect(0, 0, W, H);
    drawSky(p, now);
    drawFarLand(p);
    drawSea(p, now);
    drawBeach(p, now);
    drawDiagram(p, now);
    drawHelpers(p, now);
    drawArchimedes(p, now);
    drawParticles(dt);
    requestAnimationFrame(frame);
  }

  function toCanvas(ev) {
    var r = cv.getBoundingClientRect();
    return { x: (ev.clientX - r.left) / r.width * W, y: (ev.clientY - r.top) / r.height * H };
  }

  root.SandScene = {
    init: function (canvas) {
      cv = canvas;
      cx = cv.getContext('2d');
      build();
      requestAnimationFrame(frame);
    },
    setView: function (v) { view = v; },
    // Jump to a time of day (0 = dawn, 0.3 = noon, 0.8 = night). Handy for testing.
    setTimeOfDay: function (p) { timeOffset = p - ((performance.now() - t0) / 1000 / DAY_SECONDS) % 1; },
    toCanvas: toCanvas,
    // Sand flying up from a scoop, plus a floating "+N".
    burst: function (x, y, text, big) {
      var n = big ? 60 : 14;
      for (var i = 0; i < n; i++) {
        particles.push({ x: x, y: y, vx: (Math.random() - 0.5) * (big ? 420 : 180), vy: -120 - Math.random() * (big ? 320 : 200),
          life: 0.6 + Math.random() * 0.6, s: 1.5 + Math.random() * 2, c: Math.random() < 0.7 ? '214,172,112' : '250,232,196' });
      }
      if (text) floaters.push({ x: x, y: y - 10, text: text, life: 1.2, size: big ? 26 : 18, c: big ? '255,226,150' : '255,248,230' });
    },
    W: W, H: H
  };
})(this);
