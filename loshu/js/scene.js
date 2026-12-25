/*
 * The River Turtle: the valley on a canvas.
 * The sky follows the player's real clock (dawn, day, dusk, night).
 * The flood sinks as shells are solved, rain stops, and every place the
 * player restores shows up in the valley.
 */
(function (root) {
  'use strict';

  var W = 720, H = 440, HORIZON = 168;
  var TURTLE = { x: 372, y: 372 };

  function lerp(a, b, t) { return a + (b - a) * t; }
  function mixArr(c1, c2, t) { return [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)]; }
  function rgb(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }

  // Sky over a day by the real clock: [hour, top, horizon, light]
  var SKY = [
    [0, [18, 22, 52], [52, 50, 96], 0.12],
    [5, [30, 32, 74], [120, 86, 120], 0.25],
    [6.5, [90, 98, 160], [250, 178, 130], 0.6],
    [9, [126, 178, 222], [236, 230, 200], 1],
    [16, [118, 170, 218], [246, 226, 190], 1],
    [18.5, [96, 86, 150], [250, 164, 104], 0.7],
    [20, [44, 40, 92], [170, 96, 116], 0.35],
    [22, [22, 24, 60], [60, 54, 100], 0.15],
    [24, [18, 22, 52], [52, 50, 96], 0.12]
  ];
  function skyAt(h) {
    for (var i = 0; i < SKY.length - 1; i++) {
      var a = SKY[i], b = SKY[i + 1];
      if (h >= a[0] && h <= b[0]) {
        var f = (h - a[0]) / (b[0] - a[0]); f = f * f * (3 - 2 * f);
        return { top: mixArr(a[1], b[1], f), hor: mixArr(a[2], b[2], f), light: lerp(a[3], b[3], f) };
      }
    }
    return { top: SKY[0][1], hor: SKY[0][2], light: SKY[0][3] };
  }

  // Seeded scatter so stars and grass stay put between frames
  function scatter(n, seed) {
    var out = [], s = seed;
    for (var i = 0; i < n; i++) {
      s = (s * 9301 + 49297) % 233280; var a = s / 233280;
      s = (s * 9301 + 49297) % 233280; var b = s / 233280;
      s = (s * 9301 + 49297) % 233280; var c = s / 233280;
      out.push([a, b, c]);
    }
    return out;
  }
  var STARS = scatter(70, 7), DROPS = scatter(90, 11), FLIES = scatter(14, 23), KOI = scatter(5, 31);

  function Scene(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.t = 0;
    this.flood = 1;
    this.built = {};
    this.hourOverride = null;
    this.turtleReady = false;
    this.splash = 0;
    this.resize();
  }

  Scene.prototype.resize = function () {
    var dpr = Math.min(2, root.devicePixelRatio || 1);
    var w = this.canvas.clientWidth || W;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(w * dpr * H / W);
    this.scale = this.canvas.width / W;
  };

  /* Turn a tap (client coords) into what was tapped. */
  Scene.prototype.hit = function (clientX, clientY) {
    var r = this.canvas.getBoundingClientRect();
    var x = (clientX - r.left) / r.width * W, y = (clientY - r.top) / r.height * H;
    var dx = x - TURTLE.x, dy = y - TURTLE.y;
    if (dx * dx + dy * dy < 55 * 55) return 'turtle';
    return null;
  };

  Scene.prototype.hour = function () {
    if (this.hourOverride != null) return this.hourOverride;
    var d = new Date(); return d.getHours() + d.getMinutes() / 60;
  };

  /* Where the river's two banks are at height y (the river widens towards us). */
  function riverAt(y, widen) {
    var f = (y - HORIZON) / (H - HORIZON);
    var mid = 360 + Math.sin(f * 3.2 + 0.6) * 46 * f;
    var half = (10 + f * f * 120 + f * 40) * widen;
    return [mid - half, mid + half];
  }

  Scene.prototype.draw = function (dt) {
    this.t += dt;
    var c = this.ctx, t = this.t;
    c.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    var hour = this.hour(), sky = skyAt(hour), night = 1 - sky.light;
    var flood = this.flood, B = this.built;
    var grey = flood * 0.2; // rainy greyness while the flood is high
    var top = mixArr(sky.top, [96, 104, 118].map(function (v) { return v * (0.4 + sky.light * 0.6); }), grey);
    var hor = mixArr(sky.hor, [150, 156, 164].map(function (v) { return v * (0.4 + sky.light * 0.6); }), grey);

    var g = c.createLinearGradient(0, 0, 0, HORIZON + 20);
    g.addColorStop(0, rgb(top)); g.addColorStop(1, rgb(hor));
    c.fillStyle = g; c.fillRect(0, 0, W, H);

    // stars and moon at night, when the clouds have gone
    var clear = 1 - Math.min(1, flood * 1.4);
    if (night > 0.45 && clear > 0) {
      var a = (night - 0.45) / 0.55 * clear;
      STARS.forEach(function (s, i) {
        c.fillStyle = 'rgba(255,248,220,' + (a * (0.4 + 0.6 * Math.abs(Math.sin(t * 0.8 + i)))) + ')';
        c.fillRect(s[0] * W, s[1] * HORIZON * 0.9, 1.6, 1.6);
      });
      c.fillStyle = 'rgba(255,246,214,' + a + ')';
      c.beginPath(); c.arc(590, 52, 18, 0, Math.PI * 2); c.fill();
      c.fillStyle = rgb(top, a); c.beginPath(); c.arc(598, 47, 15, 0, Math.PI * 2); c.fill();
    } else if (night < 0.5 && clear > 0.2) {
      c.fillStyle = 'rgba(255,244,200,' + (0.85 * clear * (1 - night)) + ')';
      c.beginPath(); c.arc(140, 60, 20, 0, Math.PI * 2); c.fill();
    }

    // clouds, heavier with the flood
    var cloudA = 0.25 + flood * 0.55;
    for (var k = 0; k < 6; k++) {
      var cx = ((k * 157 + t * (4 + k)) % (W + 240)) - 120, cy = 30 + (k % 3) * 26;
      c.fillStyle = rgb(mixArr([255, 255, 255], [120, 126, 140], flood).map(function (v) { return v * (0.45 + sky.light * 0.55); }), cloudA);
      c.beginPath(); c.ellipse(cx, cy, 70 + k * 6, 16, 0, 0, Math.PI * 2); c.ellipse(cx + 40, cy - 8, 40, 14, 0, 0, Math.PI * 2); c.fill();
    }

    var light = sky.light * (1 - flood * 0.25);
    function shade(col, f) { var l = (0.3 + 0.7 * light) * (f || 1); return rgb([col[0] * l, col[1] * l, col[2] * l]); }

    // far mountains in mist
    c.fillStyle = shade([120, 140, 150]);
    c.beginPath(); c.moveTo(0, HORIZON);
    [[0, 120], [70, 88], [140, 118], [210, 70], [300, 112], [380, 96], [450, 124], [540, 64], [620, 104], [720, 84], [720, HORIZON]].forEach(function (p) { c.lineTo(p[0], p[1]); });
    c.fill();
    if (B.pagoda) drawPagoda(c, 566, 120, shade, night, t);
    if (B.monastery) drawMonastery(c, 210, 72, shade, night);
    if (B.kites) drawKites(c, shade, t);
    if (B.cranes) drawCranes(c, shade, t);
    c.fillStyle = shade([96, 128, 110]);
    c.beginPath(); c.moveTo(0, HORIZON + 6);
    [[0, 140], [90, 124], [170, 150], [250, 136], [330, 160], [420, 150], [500, 130], [600, 146], [720, 128], [720, HORIZON + 6]].forEach(function (p) { c.lineTo(p[0], p[1]); });
    c.fill();

    // the valley floor
    var lg = c.createLinearGradient(0, HORIZON, 0, H);
    lg.addColorStop(0, shade([118, 156, 96])); lg.addColorStop(1, shade([84, 124, 70]));
    c.fillStyle = lg; c.fillRect(0, HORIZON - 2, W, H);

    // hills: rice terraces on the left, tea garden on the right
    c.fillStyle = shade([104, 142, 84]);
    c.beginPath(); c.moveTo(0, 230); c.quadraticCurveTo(110, 160, 230, 200); c.lineTo(230, 260); c.lineTo(0, 290); c.fill();
    c.beginPath(); c.moveTo(720, 220); c.quadraticCurveTo(600, 158, 480, 196); c.lineTo(470, 260); c.lineTo(720, 280); c.fill();
    if (B.rice) drawTerraces(c, shade, t);
    if (B.teagarden) drawTea(c, shade);

    // the river (wider and browner in flood)
    var widen = 1 + flood * 1.4;
    var water = mixArr([84, 146, 176], [104, 150, 160], flood * 0.7);
    var rg = c.createLinearGradient(0, HORIZON, 0, H);
    rg.addColorStop(0, shade(mixArr(water, hor, 0.4))); rg.addColorStop(1, shade(water));
    c.fillStyle = rg;
    c.beginPath();
    var y;
    for (y = HORIZON; y <= H; y += 8) c.lineTo(riverAt(y, widen)[0], y);
    for (y = H; y >= HORIZON; y -= 8) c.lineTo(riverAt(y, widen)[1], y);
    c.fill();
    // flooded fields: a sheet of water over the low ground
    if (flood > 0.02) {
      var fy = lerp(H + 4, 250, flood);
      var fg = c.createLinearGradient(0, fy, 0, H);
      fg.addColorStop(0, rgb(mixArr(water, [180, 170, 150], 0.2).map(function (v) { return v * (0.35 + 0.65 * light); }), 0.0));
      fg.addColorStop(0.15, rgb(water.map(function (v) { return v * (0.35 + 0.65 * light); }), 0.75));
      fg.addColorStop(1, rgb(water.map(function (v) { return v * (0.3 + 0.6 * light); }), 0.9));
      c.fillStyle = fg;
      c.beginPath(); c.moveTo(0, fy);
      for (var x = 0; x <= W; x += 20) c.lineTo(x, fy + Math.sin(x * 0.03 + t * 0.8) * 2);
      c.lineTo(W, H); c.lineTo(0, H); c.fill();
    }
    // ripples on the water
    c.strokeStyle = 'rgba(255,255,255,' + (0.12 + 0.18 * light) + ')'; c.lineWidth = 1.2;
    for (var r = 0; r < 14; r++) {
      var ry = HORIZON + 14 + ((r * 37 + t * 9) % (H - HORIZON - 10));
      var b = riverAt(ry, widen), w = (b[1] - b[0]) * 0.18;
      var rx = lerp(b[0], b[1], 0.2 + ((r * 0.37) % 0.6));
      c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx + w, ry); c.stroke();
    }

    // restored places, back to front
    if (B.wheel) drawWheel(c, riverAt(250, widen)[0] - 8, 238, shade, t);
    if (B.plum) { drawPlum(c, 64, 300, shade, t); drawPlum(c, 128, 318, shade, t + 2); }
    if (B.teahouse) drawHouse(c, 560, 262, shade, night, t);
    if (B.market) drawMarket(c, 610, 318, shade, night);
    if (B.moongate) drawMoonGate(c, 150, 236, shade);
    if (B.shrine) drawShrine(c, 470, 222, shade, night, t);
    if (B.bridge) drawBridge(c, widen, shade);
    if (B.willow) drawWillow(c, riverAt(320, widen)[1] + 30, 330, shade, t);
    if (B.koi) drawKoi(c, 640, 392, shade, t);
    if (B.lanterns) drawLanterns(c, night, t);
    if (B.dock) drawDock(c, riverAt(360, widen)[0], 360, shade, t);
    if (B.boats) drawDragonBoat(c, widen, shade, t);
    if (B.fishers) drawFishers(c, widen, shade, t);
    if (B.bamboo) drawBamboo(c, 676, 404, shade, t);

    drawTurtle(c, TURTLE.x, TURTLE.y + Math.sin(t * 1.3) * 2, shade, t, this.turtleReady);

    // fireflies on warm nights once the rain has gone
    if (night > 0.5 && flood < 0.5) {
      FLIES.forEach(function (f, i) {
        var fx = f[0] * W + Math.sin(t * 0.6 + i) * 18, fy2 = 250 + f[1] * 150 + Math.cos(t * 0.8 + i * 2) * 10;
        var on = 0.5 + 0.5 * Math.sin(t * 2 + i * 1.7);
        c.fillStyle = 'rgba(250,240,140,' + (on * (night - 0.5) * 2) + ')';
        c.beginPath(); c.arc(fx, fy2, 2, 0, Math.PI * 2); c.fill();
      });
    }

    // rain while the river is angry
    if (flood > 0.3) {
      var ra = (flood - 0.3) / 0.7;
      c.strokeStyle = 'rgba(210,220,235,' + (0.18 + ra * 0.3) + ')'; c.lineWidth = 1;
      c.beginPath();
      DROPS.forEach(function (d, i) {
        if (i > DROPS.length * ra + 10) return;
        var dx = (d[0] * W + t * 40) % W, dy = (d[1] * H + t * (260 + d[2] * 120)) % H;
        c.moveTo(dx, dy); c.lineTo(dx - 3, dy + 11);
      });
      c.stroke();
    }

    // a ring of light on the water when a shell is solved
    if (this.splash > 0) {
      this.splash = Math.max(0, this.splash - dt * 0.6);
      var s = 1 - this.splash;
      c.strokeStyle = 'rgba(255,236,170,' + this.splash + ')'; c.lineWidth = 3;
      c.beginPath(); c.ellipse(TURTLE.x, TURTLE.y + 10, 30 + s * 260, 8 + s * 70, 0, 0, Math.PI * 2); c.stroke();
    }

    // night tint
    if (night > 0.1) { c.fillStyle = 'rgba(16,18,48,' + (night * 0.28) + ')'; c.fillRect(0, 0, W, H); }
    if (B.lanterns && night > 0.3) drawLanternGlow(c, night, t);
  };

  // ---------- places ----------

  function roof(c, x, y, w, h, col) {
    c.fillStyle = col;
    c.beginPath(); c.moveTo(x - w / 2 - 8, y + 2);
    c.quadraticCurveTo(x - w / 4, y, x, y - h);
    c.quadraticCurveTo(x + w / 4, y, x + w / 2 + 8, y + 2);
    c.quadraticCurveTo(x, y - 3, x - w / 2 - 8, y + 2); c.fill();
  }

  function drawPagoda(c, x, y, shade, night) {
    for (var i = 0; i < 5; i++) {
      var w = 34 - i * 5, yy = y - i * 12;
      c.fillStyle = shade([150, 70, 56]); c.fillRect(x - w / 2 + 4, yy - 10, w - 8, 10);
      roof(c, x, yy - 10, w, 6, shade([70, 56, 60]));
      if (night > 0.4) { c.fillStyle = 'rgba(255,200,110,' + night + ')'; c.fillRect(x - 2, yy - 7, 4, 4); }
    }
    c.fillStyle = shade([200, 170, 90]); c.fillRect(x - 1, y - 70, 2, 12);
  }

  function drawTerraces(c, shade, t) {
    for (var i = 0; i < 6; i++) {
      var y = 200 + i * 12, x0 = 10 + i * 6, x1 = 200 - i * 10;
      c.fillStyle = shade(i % 2 ? [128, 186, 92] : [146, 198, 104]);
      c.beginPath(); c.moveTo(x0, y); c.quadraticCurveTo((x0 + x1) / 2, y - 10, x1, y + 2); c.lineTo(x1, y + 9); c.quadraticCurveTo((x0 + x1) / 2, y - 1, x0, y + 9); c.fill();
      c.strokeStyle = 'rgba(200,230,255,0.25)'; c.beginPath(); c.moveTo(x0 + 10, y + 3); c.quadraticCurveTo((x0 + x1) / 2, y - 6, x1 - 10, y + 4); c.stroke();
    }
    // a farmer in a straw hat
    var fx = 90 + Math.sin(t * 0.2) * 30;
    c.fillStyle = shade([70, 90, 130]); c.fillRect(fx - 2, 222, 4, 8);
    c.fillStyle = shade([226, 200, 130]); c.beginPath(); c.moveTo(fx - 7, 223); c.lineTo(fx, 216); c.lineTo(fx + 7, 223); c.fill();
  }

  function drawTea(c, shade) {
    for (var row = 0; row < 5; row++) {
      for (var i = 0; i < 7 - row; i++) {
        var x = 520 + i * 26 + row * 12, y = 200 + row * 13;
        c.fillStyle = shade(row % 2 ? [62, 120, 66] : [74, 134, 74]);
        c.beginPath(); c.ellipse(x, y, 12, 6, 0, 0, Math.PI * 2); c.fill();
      }
    }
    c.fillStyle = shade([226, 200, 130]); c.beginPath(); c.moveTo(598, 214); c.lineTo(606, 207); c.lineTo(614, 214); c.fill();
  }

  function drawWheel(c, x, y, shade, t) {
    c.save(); c.translate(x, y);
    c.strokeStyle = shade([110, 76, 48]); c.lineWidth = 3;
    c.beginPath(); c.arc(0, 0, 18, 0, Math.PI * 2); c.stroke();
    c.rotate(t * 0.8);
    for (var i = 0; i < 8; i++) { c.rotate(Math.PI / 4); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 20); c.stroke(); c.fillStyle = shade([130, 92, 56]); c.fillRect(-3, 18, 6, 4); }
    c.restore();
    c.fillStyle = shade([150, 110, 70]); c.fillRect(x - 40, y - 10, 24, 18);
    roof(c, x - 28, y - 10, 24, 8, shade([90, 70, 60]));
  }

  function drawHouse(c, x, y, shade, night, t) {
    c.fillStyle = shade([226, 212, 184]); c.fillRect(x - 30, y - 22, 60, 24);
    c.fillStyle = shade([150, 60, 44]); c.fillRect(x - 32, y - 2, 64, 4);
    c.fillStyle = night > 0.3 ? 'rgba(255,196,110,0.95)' : shade([120, 90, 70]);
    c.fillRect(x - 20, y - 16, 10, 10); c.fillRect(x + 10, y - 16, 10, 10);
    roof(c, x, y - 22, 60, 14, shade([60, 66, 74]));
    // steam from the teapot chimney
    c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x + 18, y - 34);
    for (var i = 1; i < 6; i++) c.lineTo(x + 18 + Math.sin(t * 1.5 + i) * 3, y - 34 - i * 5);
    c.stroke();
    c.fillStyle = '#d2462f'; c.beginPath(); c.ellipse(x - 34, y - 14, 4, 5, 0, 0, Math.PI * 2); c.fill();
  }

  function drawMarket(c, x, y, shade, night) {
    var cols = [[200, 70, 60], [230, 170, 70], [90, 140, 170]];
    for (var i = 0; i < 3; i++) {
      var sx = x + i * 30 - 30;
      c.fillStyle = shade([140, 100, 70]); c.fillRect(sx - 1, y - 18, 2, 18); c.fillRect(sx + 23, y - 18, 2, 18);
      c.fillStyle = shade(cols[i]); c.fillRect(sx - 3, y - 24, 30, 7);
      c.fillStyle = shade([180, 140, 100]); c.fillRect(sx, y - 8, 24, 6);
      if (night > 0.3) { c.fillStyle = 'rgba(255,210,120,' + night + ')'; c.beginPath(); c.arc(sx + 12, y - 14, 3, 0, Math.PI * 2); c.fill(); }
    }
  }

  function drawMoonGate(c, x, y, shade) {
    c.fillStyle = shade([222, 214, 196]); c.fillRect(x - 40, y - 34, 80, 36);
    roof(c, x, y - 34, 80, 5, shade([70, 72, 80]));
    c.fillStyle = shade([96, 150, 90]); c.beginPath(); c.arc(x, y - 14, 14, 0, Math.PI * 2); c.fill();
    c.strokeStyle = shade([160, 150, 130]); c.lineWidth = 2; c.stroke();
  }

  function drawShrine(c, x, y, shade, night, t) {
    c.fillStyle = shade([180, 60, 46]); c.fillRect(x - 12, y - 16, 3, 16); c.fillRect(x + 9, y - 16, 3, 16);
    c.fillRect(x - 16, y - 20, 32, 4); c.fillRect(x - 13, y - 14, 26, 2);
    c.fillStyle = shade([120, 130, 120]); c.beginPath(); c.ellipse(x, y - 2, 8, 4, 0, Math.PI, 0); c.fill();
    if (night > 0.3) { c.fillStyle = 'rgba(255,210,130,' + (0.5 + 0.3 * Math.sin(t * 3)) * night + ')'; c.beginPath(); c.arc(x, y - 8, 3, 0, Math.PI * 2); c.fill(); }
  }

  function drawBridge(c, widen, shade) {
    var y = 268, b = riverAt(y, widen);
    c.strokeStyle = shade([150, 140, 126]); c.lineWidth = 7;
    c.beginPath(); c.moveTo(b[0] - 16, y); c.quadraticCurveTo((b[0] + b[1]) / 2, y - 46, b[1] + 16, y); c.stroke();
    c.lineWidth = 2; c.strokeStyle = shade([190, 180, 160]);
    c.beginPath(); c.moveTo(b[0] - 16, y - 7); c.quadraticCurveTo((b[0] + b[1]) / 2, y - 53, b[1] + 16, y - 7); c.stroke();
  }

  function drawWillow(c, x, y, shade, t) {
    c.fillStyle = shade([90, 70, 50]); c.fillRect(x - 3, y - 40, 6, 40);
    c.strokeStyle = shade([110, 160, 80]); c.lineWidth = 2;
    for (var i = 0; i < 16; i++) {
      var a = -1.2 + i * 0.16, sway = Math.sin(t * 0.9 + i * 0.4) * 3;
      c.beginPath(); c.moveTo(x, y - 46); c.quadraticCurveTo(x + Math.cos(a) * 30, y - 54, x + Math.cos(a) * 36 + sway, y - 8 + (i % 3) * 4); c.stroke();
    }
    c.fillStyle = shade([120, 170, 86]); c.beginPath(); c.ellipse(x, y - 48, 26, 10, 0, 0, Math.PI * 2); c.fill();
  }

  function drawPlum(c, x, y, shade, t) {
    c.strokeStyle = shade([90, 60, 50]); c.lineWidth = 4;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x - 3, y - 22); c.lineTo(x - 14, y - 34); c.moveTo(x - 3, y - 22); c.lineTo(x + 12, y - 36); c.stroke();
    for (var i = 0; i < 18; i++) {
      var a = i * 2.4, rr = 8 + (i % 4) * 4;
      c.fillStyle = shade(i % 3 ? [244, 170, 190] : [250, 214, 224]);
      c.beginPath(); c.arc(x + Math.cos(a) * rr, y - 34 + Math.sin(a) * rr * 0.6, 4, 0, Math.PI * 2); c.fill();
    }
    // a falling petal
    var py = (t * 12) % 40;
    c.fillStyle = shade([250, 200, 214]); c.fillRect(x + 10 + Math.sin(t + py) * 6, y - 30 + py, 3, 2);
  }

  function drawKoi(c, x, y, shade, t) {
    c.fillStyle = shade([90, 150, 170]); c.beginPath(); c.ellipse(x, y, 52, 18, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = shade([150, 150, 140]); c.lineWidth = 3; c.stroke();
    KOI.forEach(function (k, i) {
      var a = t * (0.4 + k[2] * 0.4) + i * 1.3;
      var fx = x + Math.cos(a) * 34 * k[0], fy = y + Math.sin(a) * 10 * k[1];
      c.fillStyle = i % 2 ? '#f08a3c' : '#fff3e6';
      c.beginPath(); c.ellipse(fx, fy, 5, 2.2, a + Math.PI / 2, 0, Math.PI * 2); c.fill();
    });
    c.fillStyle = shade([96, 160, 90]); c.beginPath(); c.ellipse(x - 30, y - 4, 7, 3, 0, 0, Math.PI * 2); c.fill();
  }

  var LANTERN_SPOTS = [[90, 270], [140, 284], [196, 296], [250, 312], [480, 300], [530, 286], [590, 278], [650, 268]];
  function drawLanterns(c, night, t) {
    LANTERN_SPOTS.forEach(function (p, i) {
      c.fillStyle = '#4a3a30'; c.fillRect(p[0] - 1, p[1] - 18, 2, 18);
      c.fillStyle = night > 0.3 ? 'rgb(255,' + Math.round(150 + 30 * Math.sin(t * 2 + i)) + ',80)' : '#c9442f';
      c.beginPath(); c.ellipse(p[0], p[1] - 22, 5, 6, 0, 0, Math.PI * 2); c.fill();
    });
  }
  function drawLanternGlow(c, night, t) {
    LANTERN_SPOTS.forEach(function (p, i) {
      var gr = c.createRadialGradient(p[0], p[1] - 22, 1, p[0], p[1] - 22, 26);
      gr.addColorStop(0, 'rgba(255,190,100,' + (0.45 * night * (0.85 + 0.15 * Math.sin(t * 2 + i))) + ')');
      gr.addColorStop(1, 'rgba(255,190,100,0)');
      c.fillStyle = gr; c.fillRect(p[0] - 26, p[1] - 48, 52, 52);
    });
  }

  function drawDock(c, x, y, shade, t) {
    c.fillStyle = shade([140, 100, 64]); c.fillRect(x - 50, y - 4, 56, 7);
    c.fillStyle = shade([100, 70, 46]); for (var i = 0; i < 4; i++) c.fillRect(x - 46 + i * 16, y + 2, 3, 10);
    var bx = x + 18 + Math.sin(t * 0.7) * 3;
    c.fillStyle = shade([120, 80, 50]); c.beginPath(); c.moveTo(bx - 22, y + 2); c.quadraticCurveTo(bx, y + 14, bx + 22, y + 2); c.fill();
    c.fillStyle = shade([60, 70, 90]); c.fillRect(bx + 4, y - 12, 4, 12);
    c.fillStyle = shade([226, 200, 130]); c.beginPath(); c.moveTo(bx - 1, y - 11); c.lineTo(bx + 6, y - 18); c.lineTo(bx + 13, y - 11); c.fill();
  }

  // ---------- the upper river places ----------

  function drawMonastery(c, x, y, shade, night) {
    c.fillStyle = shade([238, 240, 244]); // snow cap
    c.beginPath(); c.moveTo(x - 22, y + 14); c.lineTo(x, y - 2); c.lineTo(x + 24, y + 14); c.fill();
    c.fillStyle = shade([168, 72, 56]); c.fillRect(x - 8, y - 6, 16, 9);
    roof(c, x, y - 6, 16, 5, shade([64, 56, 62]));
    c.fillStyle = shade([168, 72, 56]); c.fillRect(x - 4, y - 15, 8, 6);
    roof(c, x, y - 15, 9, 4, shade([64, 56, 62]));
    if (night > 0.4) { c.fillStyle = 'rgba(255,205,120,' + night + ')'; c.fillRect(x - 2, y - 3, 4, 4); }
  }

  var KITES = [[640, 44, '#e2574c', 0], [470, 30, '#f1c24b', 1.7], [700, 92, '#5aa0d8', 3.1]];
  function drawKites(c, shade, t) {
    KITES.forEach(function (k) {
      var x = k[0] + Math.sin(t * 0.6 + k[3]) * 10, y = k[1] + Math.cos(t * 0.8 + k[3]) * 5;
      c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = 0.8;
      c.beginPath(); c.moveTo(x, y + 9); c.quadraticCurveTo(x - 20, y + 80, 640, 200); c.stroke();
      c.save(); c.translate(x, y); c.rotate(Math.sin(t + k[3]) * 0.2);
      c.fillStyle = shade(hexArr(k[2])); c.beginPath(); c.moveTo(0, -10); c.lineTo(7, 0); c.lineTo(0, 10); c.lineTo(-7, 0); c.fill();
      c.strokeStyle = shade(hexArr(k[2]), 0.7); c.lineWidth = 1; c.beginPath(); c.moveTo(0, 10);
      for (var i = 1; i <= 4; i++) c.lineTo(Math.sin(t * 3 + i + k[3]) * 3, 10 + i * 5);
      c.stroke(); c.restore();
    });
  }

  function hexArr(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }

  function drawCranes(c, shade, t) {
    c.strokeStyle = shade([250, 250, 246]); c.lineWidth = 1.6; c.lineCap = 'round';
    for (var i = 0; i < 4; i++) {
      var x = ((t * 14 + i * 26) % 900) - 90, y = 78 + i * 7 + Math.sin(t * 0.7 + i) * 4;
      var flap = Math.sin(t * 4 + i) * 4;
      c.beginPath(); c.moveTo(x - 9, y - flap); c.quadraticCurveTo(x - 4, y - 2, x, y); c.quadraticCurveTo(x + 4, y - 2, x + 9, y - flap); c.stroke();
    }
  }

  function drawFishers(c, widen, shade, t) {
    var y = 292, b = riverAt(y, widen), x = lerp(b[0], b[1], 0.3 + Math.sin(t * 0.08) * 0.12);
    c.fillStyle = shade([150, 120, 76]); c.fillRect(x - 18, y, 36, 5);
    c.fillStyle = shade([60, 60, 70]); c.fillRect(x - 2, y - 14, 4, 14);
    c.fillStyle = shade([210, 180, 110]); c.beginPath(); c.moveTo(x - 7, y - 13); c.lineTo(x, y - 19); c.lineTo(x + 7, y - 13); c.fill();
    c.strokeStyle = shade([110, 80, 50]); c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + 2, y - 10); c.lineTo(x + 22, y + 12); c.stroke();
    c.fillStyle = shade([30, 34, 40]);
    [[-12, -4], [12, -4]].forEach(function (o, i) {
      var bob = Math.sin(t * 2 + i) * 1;
      c.beginPath(); c.ellipse(x + o[0], y + o[1] + bob, 3.5, 2.2, 0, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(x + o[0] + 2.5, y + o[1] - 3 + bob, 1.6, 0, Math.PI * 2); c.fill();
    });
  }

  function drawBamboo(c, x, y, shade, t) {
    for (var i = 0; i < 7; i++) {
      var bx = x + i * 7 - (i % 2) * 3, h = 120 + (i * 37 % 50), sway = Math.sin(t * 0.9 + i) * 3;
      c.strokeStyle = shade([92, 150, 70], 0.85 + (i % 3) * 0.08); c.lineWidth = 3.2;
      c.beginPath(); c.moveTo(bx, y); c.quadraticCurveTo(bx, y - h * 0.6, bx + sway, y - h); c.stroke();
      c.strokeStyle = shade([60, 100, 50]); c.lineWidth = 1;
      for (var n = 1; n < 5; n++) { var ny = y - h * n / 5; c.beginPath(); c.moveTo(bx - 2, ny); c.lineTo(bx + 2, ny); c.stroke(); }
      c.fillStyle = shade([110, 170, 80]);
      for (var l = 0; l < 3; l++) {
        var ly = y - h + 6 + l * 16, dir = (l + i) % 2 ? 1 : -1;
        c.beginPath(); c.ellipse(bx + sway + dir * 7, ly, 8, 2, dir * 0.5, 0, Math.PI * 2); c.fill();
      }
    }
  }

  function drawDragonBoat(c, widen, shade, t) {
    var f = (t * 0.03) % 1, y = lerp(200, 330, f), b = riverAt(y, widen);
    var x = lerp(b[0], b[1], 0.55), s = 0.5 + f * 0.8;
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = shade([190, 60, 44]); c.beginPath(); c.moveTo(-40, 0); c.quadraticCurveTo(0, 10, 40, 0); c.lineTo(36, -4); c.lineTo(-36, -4); c.fill();
    c.fillStyle = shade([230, 180, 60]); c.beginPath(); c.moveTo(36, -4); c.lineTo(48, -16); c.lineTo(44, -2); c.fill();
    for (var i = 0; i < 6; i++) { c.fillStyle = shade([60, 60, 80]); c.fillRect(-28 + i * 10, -10 + Math.sin(t * 6 + i) * 1, 4, 6); }
    c.restore();
  }

  function drawTurtle(c, x, y, shade, t, ready) {
    // shell rising from the water, with the nine Lo Shu numbers as dots
    c.fillStyle = 'rgba(255,255,255,0.2)';
    c.beginPath(); c.ellipse(x, y + 16, 66 + Math.sin(t * 1.3) * 3, 10, 0, 0, Math.PI * 2); c.fill();
    var head = Math.sin(t * 0.5) > 0.6 ? 6 : 0;
    c.fillStyle = shade([96, 130, 92]);
    c.beginPath(); c.ellipse(x + 54 + head, y + 2, 14, 10, -0.2, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#1e2a20'; c.beginPath(); c.arc(x + 60 + head, y - 1, 2, 0, Math.PI * 2); c.fill();
    c.fillStyle = shade([88, 108, 70]);
    c.beginPath(); c.ellipse(x, y, 52, 24, 0, Math.PI, 0); c.lineTo(x + 52, y + 6); c.lineTo(x - 52, y + 6); c.fill();
    c.strokeStyle = shade([60, 76, 50]); c.lineWidth = 2;
    c.beginPath(); c.ellipse(x, y, 52, 24, 0, Math.PI, 0); c.stroke();
    // three by three dot square
    var LS = [4, 9, 2, 3, 5, 7, 8, 1, 6];
    for (var i = 0; i < 9; i++) {
      var col = i % 3, row = Math.floor(i / 3);
      var cx = x - 24 + col * 24, cy = y - 15 + row * 7;
      var v = LS[i], odd = v % 2;
      for (var d = 0; d < v; d++) {
        c.fillStyle = odd ? 'rgba(255,250,236,0.9)' : 'rgba(26,30,24,0.85)';
        c.beginPath(); c.arc(cx - (v - 1) * 1.15 + d * 2.3, cy, 0.95, 0, Math.PI * 2); c.fill();
      }
    }
    if (ready) {
      var bob = Math.sin(t * 3) * 2;
      c.fillStyle = 'rgba(255,248,226,0.95)';
      c.beginPath(); c.ellipse(x + 70, y - 34 + bob, 13, 11, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#6a4a20'; c.font = 'bold 15px Georgia, serif'; c.textAlign = 'center';
      c.fillText('✦', x + 70, y - 29 + bob);
    }
  }

  root.LoShuScene = Scene;
})(this);
