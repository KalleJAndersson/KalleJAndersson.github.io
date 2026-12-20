/*
 * The Queen's Garden: the garden scene on the home screen.
 * The sky follows your own clock. Every solved bed adds flowers, and every
 * thing you buy with seeds shows up in the garden.
 */
(function (root) {
  'use strict';

  var W = 360, H = 300;
  var HORIZON = 118;

  function lerp(a, b, t) { return a + (b - a) * t; }
  function mixArr(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
  function rgb(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }
  function seeded(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  // Sky across a real day: [hour, top, horizon, light]
  var SKY = [
    [0, [18, 24, 56], [58, 54, 98], 0.25],
    [5, [30, 34, 80], [120, 90, 130], 0.3],
    [6.5, [96, 110, 170], [250, 176, 140], 0.65],
    [9, [120, 178, 226], [236, 232, 210], 1],
    [16, [112, 170, 222], [244, 228, 196], 1],
    [19, [100, 96, 160], [252, 170, 110], 0.75],
    [20.5, [48, 46, 100], [190, 104, 120], 0.45],
    [22, [22, 28, 64], [70, 60, 104], 0.28],
    [24, [18, 24, 56], [58, 54, 98], 0.25]
  ];

  function skyAt(h) {
    for (var i = 0; i < SKY.length - 1; i++) {
      var a = SKY[i], b = SKY[i + 1];
      if (h >= a[0] && h <= b[0]) {
        var f = (h - a[0]) / (b[0] - a[0]);
        f = f * f * (3 - 2 * f);
        return { top: mixArr(a[1], b[1], f), hor: mixArr(a[2], b[2], f), light: lerp(a[3], b[3], f) };
      }
    }
    return { top: SKY[0][1], hor: SKY[0][2], light: 0.25 };
  }

  var FLOWER_COLOURS = ['#e86f8c', '#f2a1b5', '#b48be0', '#f4c95d', '#f08a5d', '#fbf2e8', '#e2556a', '#8fb7f0', '#f7d6e0'];

  // Flower slots in the two parterre beds, filled in order as you solve.
  var SLOTS = (function () {
    var out = [];
    for (var i = 0; i < 60; i++) {
      var left = i % 2 === 0;
      var j = Math.floor(i / 2);
      var row = j % 3, col = Math.floor(j / 3);
      var y = 196 + row * 9 + (col % 2) * 3;
      var x = left ? (46 + col * 9 + row * 3) : (W - 46 - col * 9 - row * 3);
      out.push([x, y, Math.floor(seeded(i + 4) * FLOWER_COLOURS.length)]);
    }
    return out;
  })();

  function Garden(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.t = 0;
    this.robin = null;      // {x, y} when the robin is in the garden
    this.robinHop = 0;
    this.drops = [];
    this.fx = [];           // build dust, sparkles and petals
    this.building = null;   // { id, age } while a new thing is being built
    this.previewing = null; // { id, age } "this goes here"
    this.shown = -1;        // blooms already on show (new ones sprout)
    this.sprout = {};       // slot -> age of its sprout
    this.resize();
  }

  // Where each thing you can buy stands: [x, y at its base, grows?]
  var SPOT = {
    bench: [56, 264, 1], cat: [52, 254, 0], arch: [W / 2, 172, 1], lanterns: [W / 2, 200, 0],
    birdbath: [300, 186, 1], beehive: [48, 174, 1], hedgehog: [323, 278, 1], swans: [296, 152, 1],
    peacock: [60, 176, 1], gazebo: [322, 140, 1], sundial: [W / 2, 274, 1], orangery: [47, 122, 1],
    maze: [318, 118, 1], grand: [W / 2, 220, 1]
  };
  var BUILD_TIME = 3.2;

  function clamp01(v) { return Math.max(0, Math.min(1, v)); }
  function easeBack(k) { var s = 2.2; k -= 1; return k * k * ((s + 1) * k + s) + 1; }

  // Start the build moment for a thing just bought: the view leans in, dust
  // puffs, the thing grows out of the ground with a bounce, sparkles burst.
  Garden.prototype.build = function (id) {
    if (!SPOT[id]) return;
    this.building = { id: id, age: 0, burst: false };
    this.previewing = null;
    var sp = SPOT[id];
    for (var i = 0; i < 14; i++) {
      var a = Math.random() * Math.PI * 2;
      this.fx.push({ kind: 'dust', x: sp[0] + Math.cos(a) * 8, y: sp[1] - 2, vx: Math.cos(a) * (12 + Math.random() * 18), vy: -6 - Math.random() * 10, r: 3 + Math.random() * 3, life: 0.9 + Math.random() * 0.5, age: 0 });
    }
  };

  // Show where a thing would go before it is bought.
  Garden.prototype.preview = function (id) { if (SPOT[id]) this.previewing = { id: id, age: 0 }; };
  Garden.prototype.isBuilding = function () { return !!this.building; };

  Garden.prototype.burst = function (x, y) {
    var cols = ['#ffe08a', '#fff6d0', '#f2a1b5', '#e86f8c', '#b48be0'];
    for (var i = 0; i < 26; i++) {
      var a = Math.random() * Math.PI * 2, sp = 30 + Math.random() * 60;
      this.fx.push({ kind: i % 3 ? 'spark' : 'petal', x: x, y: y - 10, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, r: 2 + Math.random() * 2.5, col: cols[i % cols.length], life: 1 + Math.random() * 0.8, age: 0, spin: Math.random() * 6 });
    }
  };

  // Draw a bought thing, growing it if it is the one being built.
  Garden.prototype.grow = function (c, id, fn) {
    var b = this.building;
    if (!b || b.id !== id) { fn(); return; }
    var sp = SPOT[id];
    var k = clamp01((b.age - 0.35) / 0.8);
    if (k <= 0) return;
    c.save();
    if (sp[2]) {
      var g = easeBack(k);
      c.translate(sp[0], sp[1]);
      c.scale(Math.max(0.01, 0.6 + 0.4 * g), Math.max(0.01, g));
      c.translate(-sp[0], -sp[1]);
    } else c.globalAlpha = k;
    fn();
    c.restore();
  };

  Garden.prototype.drawFx = function (c, dt) {
    for (var i = this.fx.length - 1; i >= 0; i--) {
      var f = this.fx[i];
      f.age += dt;
      if (f.age >= f.life) { this.fx.splice(i, 1); continue; }
      var k = f.age / f.life;
      if (f.kind === 'dust') {
        f.vx *= 0.94; f.vy *= 0.94; f.x += f.vx * dt; f.y += f.vy * dt;
        c.fillStyle = 'rgba(214,196,160,' + (0.7 * (1 - k)) + ')';
        c.beginPath(); c.arc(f.x, f.y, f.r * (1 + k * 1.6), 0, 7); c.fill();
      } else {
        f.vy += 70 * dt; f.vx *= 0.98; f.x += f.vx * dt; f.y += f.vy * dt;
        c.save(); c.translate(f.x, f.y); c.rotate(f.spin + f.age * 6);
        c.globalAlpha = 1 - k * k;
        c.fillStyle = f.col;
        if (f.kind === 'spark') {
          var r = f.r * 1.4;
          c.beginPath(); c.moveTo(0, -r); c.lineTo(r * 0.3, -r * 0.3); c.lineTo(r, 0); c.lineTo(r * 0.3, r * 0.3);
          c.lineTo(0, r); c.lineTo(-r * 0.3, r * 0.3); c.lineTo(-r, 0); c.lineTo(-r * 0.3, -r * 0.3); c.fill();
        } else { ellipse(c, 0, 0, f.r, f.r * 0.55); c.fill(); }
        c.restore();
      }
    }
  };

  Garden.prototype.resize = function () {
    var dpr = Math.min(3, root.devicePixelRatio || 1);
    var w = this.canvas.clientWidth || W;
    this.scale = w / W;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(w * H / W * dpr);
    this.dpr = dpr;
  };

  // Is a tap (in CSS pixels on the canvas) on the robin?
  Garden.prototype.hitRobin = function (px, py) {
    if (!this.robin) return false;
    var x = px / this.scale, y = py / this.scale;
    return Math.abs(x - this.robin.x) < 22 && Math.abs(y - this.robin.y) < 22;
  };

  Garden.prototype.draw = function (state, dt, hour, robinHere) {
    var c = this.ctx;
    this.t += dt;
    var t = this.t;
    c.setTransform(this.dpr * this.scale, 0, 0, this.dpr * this.scale, 0, 0);
    // the view leans in on something being built
    var b = this.building;
    if (b) {
      b.age += dt;
      if (b.age > 1.1 && !b.burst) { b.burst = true; this.burst(SPOT[b.id][0], SPOT[b.id][1]); }
      if (b.age > BUILD_TIME) this.building = b = null;
    }
    if (b) {
      var zk = Math.sin(clamp01(b.age / BUILD_TIME) * Math.PI);
      var z = 1 + 0.55 * Math.min(1, zk * 1.6);
      var fx = SPOT[b.id][0], fy = SPOT[b.id][1] - 20;
      var ox = Math.max(0, Math.min(W - W / z, fx - W / z / 2));
      var oy = Math.max(0, Math.min(H - H / z, fy - H / z / 2));
      c.scale(z, z); c.translate(-ox, -oy);
    }
    var sky = skyAt(hour);
    var night = 1 - Math.min(1, Math.max(0, (sky.light - 0.3) / 0.4));
    var own = state.owned;
    var blooms = Object.keys(state.solved).length + Object.keys(state.daily.done).length;

    // sky
    var g = c.createLinearGradient(0, 0, 0, HORIZON);
    g.addColorStop(0, rgb(sky.top)); g.addColorStop(1, rgb(sky.hor));
    c.fillStyle = g; c.fillRect(0, 0, W, HORIZON + 2);
    if (night > 0.3) {
      for (var i = 0; i < 40; i++) {
        var tw = 0.5 + 0.5 * Math.sin(t * 2 + i * 7);
        c.fillStyle = 'rgba(255,250,230,' + ((night - 0.3) * tw * 0.9) + ')';
        c.fillRect(seeded(i) * W, seeded(i + 50) * (HORIZON - 30), 1.2, 1.2);
      }
    }
    // sun or moon on an arc over the day
    var dayF = (hour - 6) / 15;
    if (dayF > -0.05 && dayF < 1.05) {
      var sx = 40 + dayF * 280, sy = 96 - Math.sin(Math.max(0, Math.min(1, dayF)) * Math.PI) * 76;
      var sg = c.createRadialGradient(sx, sy, 2, sx, sy, 34);
      sg.addColorStop(0, 'rgba(255,240,200,0.9)'); sg.addColorStop(1, 'rgba(255,220,160,0)');
      c.fillStyle = sg; c.beginPath(); c.arc(sx, sy, 34, 0, 7); c.fill();
      c.fillStyle = '#fff3cf'; c.beginPath(); c.arc(sx, sy, 9, 0, 7); c.fill();
    } else {
      var nf = ((hour + 24 - 21) % 24) / 9;
      var mx = 60 + nf * 240, my = 80 - Math.sin(nf * Math.PI) * 50;
      c.fillStyle = 'rgba(240,236,214,0.95)'; c.beginPath(); c.arc(mx, my, 8, 0, 7); c.fill();
      c.fillStyle = rgb(sky.top); c.beginPath(); c.arc(mx + 3.5, my - 2, 7, 0, 7); c.fill();
    }

    // far trees
    var shade = function (col, k) { return rgb(mixArr(col, [20, 26, 44], night * (k || 0.7))); };
    c.fillStyle = shade([92, 128, 96]);
    c.beginPath(); c.moveTo(0, HORIZON);
    for (var x = 0; x <= W; x += 6) c.lineTo(x, HORIZON - 16 - 8 * Math.sin(x / 23) - 6 * seeded(x));
    c.lineTo(W, HORIZON); c.closePath(); c.fill();

    this.palace(c, night, shade, own);

    // lawn
    var lg = c.createLinearGradient(0, HORIZON, 0, H);
    lg.addColorStop(0, shade([126, 168, 98])); lg.addColorStop(1, shade([88, 140, 76]));
    c.fillStyle = lg; c.fillRect(0, HORIZON, W, H - HORIZON);
    // mowing stripes
    c.fillStyle = 'rgba(255,255,255,' + (0.05 * (1 - night)) + ')';
    for (i = 0; i < 9; i++) {
      c.beginPath();
      c.moveTo(W / 2 + (i - 4.5) * 12, HORIZON); c.lineTo(W / 2 + (i - 4) * 12, HORIZON);
      c.lineTo(W / 2 + (i - 4) * 60, H); c.lineTo(W / 2 + (i - 4.5) * 60, H); c.fill();
      i++;
    }
    // gravel path
    c.fillStyle = shade([226, 208, 170]);
    c.beginPath(); c.moveTo(W / 2 - 9, HORIZON); c.lineTo(W / 2 + 9, HORIZON); c.lineTo(W / 2 + 46, H); c.lineTo(W / 2 - 46, H); c.fill();
    // cross path
    c.beginPath(); c.moveTo(0, 228); c.lineTo(W, 228); c.lineTo(W, 240); c.lineTo(0, 240); c.fill();

    // back row things (far away first)
    var self = this;
    if (own.maze) this.grow(c, 'maze', function () { self.maze(c, shade); });
    if (own.orangery) this.grow(c, 'orangery', function () { self.orangery(c, night, shade); });
    if (own.gazebo) this.grow(c, 'gazebo', function () { self.gazebo(c, shade); });
    if (own.arch) this.grow(c, 'arch', function () { self.arch(c, shade, t); });
    if (own.beehive) this.grow(c, 'beehive', function () { self.hives(c, shade, t, night); });
    if (own.swans) this.grow(c, 'swans', function () { self.pond(c, shade, t); });
    if (own.peacock) this.grow(c, 'peacock', function () { self.peacock(c, shade); });
    if (own.birdbath) this.grow(c, 'birdbath', function () { self.birdbath(c, shade); });

    // the parterre beds with flowers for every solved bed
    if (this.shown < 0) this.shown = blooms;
    while (this.shown < Math.min(blooms, SLOTS.length)) {
      this.sprout[this.shown] = -0.25 * Object.keys(this.sprout).length - 0.6;
      this.shown++;
    }
    for (var sk in this.sprout) {
      this.sprout[sk] += dt;
      if (this.sprout[sk] >= 0 && this.sprout[sk] - dt < 0) this.burst(SLOTS[sk][0], SLOTS[sk][1] + 8);
      if (this.sprout[sk] > 1) delete this.sprout[sk];
    }
    this.beds(c, shade, blooms, t, night);
    var grandNow = !!own.grand && !(b && b.id === 'grand' && b.age < 0.9);
    this.fountain(c, shade, t, grandNow, dt);
    if (own.sundial) this.grow(c, 'sundial', function () { self.sundial(c, shade, hour, sky.light); });
    if (own.lanterns) this.grow(c, 'lanterns', function () { self.lanterns(c, night, t); });
    if (own.bench) this.grow(c, 'bench', function () { self.bench(c, shade, !!own.cat && !(b && b.id === 'cat' && b.age < 0.9), t); });
    if (own.hedgehog) this.grow(c, 'hedgehog', function () { self.hedgehog(c, shade, t, night); });

    // little life
    if (night < 0.5) this.butterflies(c, t);
    else this.fireflies(c, t, night);

    this.updateRobin(c, robinHere, dt, t);
    this.drawFx(c, dt);
    this.drawPreview(c, dt, t);

    // evening wash
    if (night > 0) {
      c.fillStyle = 'rgba(20,24,60,' + (night * 0.22) + ')';
      c.fillRect(0, 0, W, H);
    }
  };

  Garden.prototype.drawPreview = function (c, dt, t) {
    var p = this.previewing;
    if (!p) return;
    p.age += dt;
    if (p.age > 3) { this.previewing = null; return; }
    var sp = SPOT[p.id], a = Math.min(1, p.age * 4, (3 - p.age) * 2);
    c.save();
    c.globalAlpha = a;
    c.strokeStyle = '#ffe08a'; c.lineWidth = 2; c.setLineDash([4, 3]); c.lineDashOffset = -t * 12;
    ellipse(c, sp[0], sp[1] - 4, 22 + Math.sin(t * 5) * 2, 9); c.stroke();
    c.setLineDash([]);
    c.fillStyle = 'rgba(255,224,138,0.25)'; ellipse(c, sp[0], sp[1] - 4, 22, 9); c.fill();
    // a bobbing arrow
    var ay = sp[1] - 40 + Math.sin(t * 6) * 4;
    c.fillStyle = '#ffe08a'; c.strokeStyle = '#7a5a1a'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(sp[0], ay + 14); c.lineTo(sp[0] - 8, ay + 4); c.lineTo(sp[0] - 3, ay + 4); c.lineTo(sp[0] - 3, ay - 6);
    c.lineTo(sp[0] + 3, ay - 6); c.lineTo(sp[0] + 3, ay + 4); c.lineTo(sp[0] + 8, ay + 4); c.closePath(); c.fill(); c.stroke();
    c.restore();
  };

  Garden.prototype.palace = function (c, night, shade, own) {
    var x = 90, w = 180, y = 58;
    c.fillStyle = shade([238, 226, 204], 0.6);
    c.fillRect(x, y + 14, w, HORIZON - y - 14);
    c.fillRect(x + 66, y - 2, 48, 20);
    // roofs
    c.fillStyle = shade([126, 136, 150], 0.6);
    c.beginPath(); c.moveTo(x - 4, y + 16); c.lineTo(x + w + 4, y + 16); c.lineTo(x + w - 8, y + 6); c.lineTo(x + 8, y + 6); c.fill();
    c.beginPath(); c.moveTo(x + 62, y); c.lineTo(x + 90, y - 18); c.lineTo(x + 118, y); c.fill();
    c.fillStyle = shade([212, 176, 86], 0.6); c.fillRect(x + 89, y - 26, 2, 9);
    c.beginPath(); c.moveTo(x + 91, y - 26); c.lineTo(x + 99, y - 23); c.lineTo(x + 91, y - 20); c.fill();
    // windows, warm at night
    for (var r = 0; r < 2; r++) {
      for (var i = 0; i < 9; i++) {
        var lit = night > 0.35 && seeded(i * 3 + r) > 0.35;
        c.fillStyle = lit ? 'rgba(255,214,130,' + (0.6 + 0.4 * night) + ')' : shade([150, 170, 186], 0.6);
        c.fillRect(x + 10 + i * 19, y + 24 + r * 18, 8, 11);
      }
    }
    c.fillStyle = shade([150, 120, 90], 0.6); c.fillRect(x + w / 2 - 7, HORIZON - 16, 14, 16);
    void own;
  };

  Garden.prototype.newBlooms = function () { return Object.keys(this.sprout).length; };

  Garden.prototype.beds = function (c, shade, blooms, t, night) {
    // two long box-hedged beds left and right of the path
    [[24, 186, 118, 36], [W - 142, 186, 118, 36]].forEach(function (b) {
      c.fillStyle = shade([66, 104, 62]);
      roundRect(c, b[0] - 3, b[1] - 3, b[2] + 6, b[3] + 6, 8); c.fill();
      c.fillStyle = shade([120, 88, 64]);
      roundRect(c, b[0], b[1], b[2], b[3], 6); c.fill();
    });
    var n = Math.min(blooms, SLOTS.length);
    for (var i = 0; i < n; i++) {
      var s = SLOTS[i];
      var sway = Math.sin(t * 1.5 + i) * 0.8;
      var gk = this.sprout[i] !== undefined ? clamp01(this.sprout[i] / 0.6) : 1;
      if (gk <= 0) continue;
      if (gk < 1) {
        c.save(); c.translate(s[0], s[1] + 6); c.scale(easeBack(gk) * 1.6 + 0.01, easeBack(gk) * 1.6 + 0.01); c.translate(-s[0], -s[1] - 6);
        c.strokeStyle = shade([70, 120, 60]); c.lineWidth = 1;
        c.beginPath(); c.moveTo(s[0], s[1] + 6); c.lineTo(s[0], s[1]); c.stroke();
        flower(c, s[0], s[1], 3.2, FLOWER_COLOURS[s[2]]);
        c.restore();
        continue;
      }
      c.strokeStyle = shade([70, 120, 60]); c.lineWidth = 1;
      c.beginPath(); c.moveTo(s[0], s[1] + 6); c.lineTo(s[0] + sway, s[1]); c.stroke();
      flower(c, s[0] + sway, s[1], 3.2, rgb(mixArr(hex(FLOWER_COLOURS[s[2]]), [40, 40, 80], night * 0.5)));
    }
    // seedlings in the empty slots so you can see room to grow
    for (i = n; i < Math.min(SLOTS.length, n + 6); i++) {
      c.fillStyle = shade([110, 160, 80]);
      c.fillRect(SLOTS[i][0] - 1, SLOTS[i][1] + 2, 2, 3);
    }
  };

  Garden.prototype.fountain = function (c, shade, t, grand, dt) {
    var x = W / 2, y = 214;
    var drops = this.drops;
    if (grand) {
      c.fillStyle = shade([200, 196, 186]);
      ellipse(c, x, y + 4, 46, 12); c.fill();
      c.fillStyle = shade([120, 176, 214]); ellipse(c, x, y + 2, 40, 9); c.fill();
      c.fillStyle = shade([214, 208, 196]); c.fillRect(x - 4, y - 26, 8, 28);
      ellipse(c, x, y - 24, 18, 5); c.fill();
      c.fillStyle = shade([212, 176, 86]);
      c.beginPath(); c.moveTo(x - 6, y - 32); c.lineTo(x - 6, y - 38); c.lineTo(x - 3, y - 35); c.lineTo(x, y - 40); c.lineTo(x + 3, y - 35); c.lineTo(x + 6, y - 38); c.lineTo(x + 6, y - 32); c.fill();
      for (var k = 0; k < 8; k++) if (Math.random() < 0.6) {
        var ang = k / 8 * Math.PI * 2;
        drops.push({ x: x + Math.cos(ang) * 30, y: y, vx: -Math.cos(ang) * 14, vy: -46 - Math.random() * 6, life: 1.1 });
      }
      if (Math.random() < 0.8) drops.push({ x: x, y: y - 40, vx: (Math.random() - 0.5) * 20, vy: -30, life: 1.3 });
    } else {
      c.fillStyle = shade([196, 190, 178]);
      ellipse(c, x, y + 4, 26, 8); c.fill();
      c.fillStyle = shade([120, 176, 214]); ellipse(c, x, y + 3, 21, 5.5); c.fill();
      c.fillStyle = shade([206, 200, 188]); c.fillRect(x - 2.5, y - 12, 5, 14);
      if (Math.random() < 0.7) drops.push({ x: x, y: y - 13, vx: (Math.random() - 0.5) * 22, vy: -34 - Math.random() * 10, life: 1.2 });
    }
    c.fillStyle = 'rgba(220,240,255,0.85)';
    for (var i = drops.length - 1; i >= 0; i--) {
      var d = drops[i];
      d.vy += 70 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.life -= dt;
      if (d.life <= 0 || d.y > y + 4) { drops.splice(i, 1); continue; }
      c.fillRect(d.x, d.y, 1.4, 1.8);
    }
  };

  Garden.prototype.bench = function (c, shade, cat, t) {
    var x = 34, y = 262;
    c.fillStyle = shade([140, 96, 62]);
    c.fillRect(x, y, 44, 4); c.fillRect(x, y - 12, 44, 3); c.fillRect(x, y - 7, 44, 2);
    c.fillStyle = shade([60, 50, 46]);
    c.fillRect(x + 3, y + 4, 3, 8); c.fillRect(x + 38, y + 4, 3, 8);
    if (cat) {
      var br = Math.sin(t * 1.6) * 0.6;
      c.fillStyle = shade([226, 150, 82]);
      ellipse(c, x + 22, y - 3 - br * 0.3, 10, 5 + br * 0.4); c.fill();
      c.beginPath(); c.arc(x + 31, y - 5, 4.4, 0, 7); c.fill();
      c.beginPath(); c.moveTo(x + 28.5, y - 8); c.lineTo(x + 29.5, y - 12); c.lineTo(x + 31.5, y - 9); c.fill();
      c.beginPath(); c.moveTo(x + 31.5, y - 9); c.lineTo(x + 33.5, y - 12); c.lineTo(x + 34.5, y - 7.5); c.fill();
      c.strokeStyle = shade([226, 150, 82]); c.lineWidth = 2.5;
      c.beginPath(); c.moveTo(x + 13, y - 2); c.quadraticCurveTo(x + 6, y + 2, x + 10, y + 6 + Math.sin(t) * 1.5); c.stroke();
      c.strokeStyle = 'rgba(60,40,30,0.7)'; c.lineWidth = 0.8;
      c.beginPath(); c.moveTo(x + 29.5, y - 5); c.lineTo(x + 31, y - 5); c.moveTo(x + 32, y - 5); c.lineTo(x + 33.5, y - 5); c.stroke();
      if (Math.sin(t * 0.5) > 0.6) {
        c.fillStyle = 'rgba(255,255,255,0.8)'; c.font = 'italic 8px Georgia'; c.fillText('z', x + 36, y - 14 - (t % 2) * 3);
      }
    }
  };

  Garden.prototype.arch = function (c, shade, t) {
    var x = W / 2, y = 150;
    c.strokeStyle = shade([90, 130, 70]); c.lineWidth = 4;
    c.beginPath(); c.moveTo(x - 16, y + 12); c.lineTo(x - 16, y - 6); c.arc(x, y - 6, 16, Math.PI, 0); c.lineTo(x + 16, y + 12); c.stroke();
    for (var i = 0; i < 14; i++) {
      var a = Math.PI + i / 13 * Math.PI;
      var r = i < 3 || i > 10 ? 0 : 16;
      var px = r ? x + Math.cos(a) * 16 : (i < 3 ? x - 16 : x + 16);
      var py = r ? y - 6 + Math.sin(a) * 16 : y + 10 - (i % 3) * 7;
      flower(c, px, py, 2.2, i % 2 ? '#e2556a' : '#f2a1b5');
    }
    void t;
  };

  Garden.prototype.lanterns = function (c, night, t) {
    for (var i = 0; i < 4; i++) {
      var f = i / 3;
      [-1, 1].forEach(function (side) {
        var x = W / 2 + side * (14 + f * 42), y = 132 + f * 140;
        var s = 0.6 + f * 0.6;
        c.fillStyle = 'rgba(40,36,40,0.8)'; c.fillRect(x - 0.6 * s, y - 12 * s, 1.2 * s, 12 * s);
        var glow = night * (0.8 + 0.2 * Math.sin(t * 3 + i + side));
        if (glow > 0.05) {
          var gg = c.createRadialGradient(x, y - 13 * s, 1, x, y - 13 * s, 16 * s);
          gg.addColorStop(0, 'rgba(255,200,110,' + 0.6 * glow + ')'); gg.addColorStop(1, 'rgba(255,200,110,0)');
          c.fillStyle = gg; c.beginPath(); c.arc(x, y - 13 * s, 16 * s, 0, 7); c.fill();
        }
        c.fillStyle = glow > 0.05 ? 'rgba(255,214,140,1)' : '#c9a86a';
        c.fillRect(x - 2.2 * s, y - 16 * s, 4.4 * s, 5 * s);
      });
    }
  };

  Garden.prototype.birdbath = function (c, shade) {
    var x = 300, y = 178;
    c.fillStyle = shade([200, 194, 182]);
    c.fillRect(x - 2, y - 12, 4, 12); ellipse(c, x, y, 7, 2.5); c.fill();
    ellipse(c, x, y - 13, 10, 3); c.fill();
    c.fillStyle = shade([140, 190, 220]); ellipse(c, x, y - 13.5, 7.5, 1.8); c.fill();
  };

  Garden.prototype.hives = function (c, shade, t, night) {
    for (var i = 0; i < 2; i++) {
      var x = 30 + i * 18, y = 166;
      c.fillStyle = shade([230, 190, 100]);
      for (var k = 0; k < 4; k++) { ellipse(c, x, y - k * 4, 7 - k * 1.2, 2.6); c.fill(); }
      c.fillStyle = '#4a3420'; c.fillRect(x - 1.5, y - 1, 3, 2);
    }
    if (night < 0.5) {
      c.fillStyle = '#2b2116';
      for (var b = 0; b < 4; b++) {
        var a = t * (1.5 + b * 0.3) + b * 2;
        c.fillRect(39 + Math.cos(a) * (12 + b * 3), 154 + Math.sin(a * 1.3) * 7, 1.6, 1.6);
      }
    }
  };

  Garden.prototype.pond = function (c, shade, t) {
    var x = 296, y = 146;
    c.fillStyle = shade([84, 130, 76]); ellipse(c, x, y, 42, 11); c.fill();
    c.fillStyle = shade([120, 170, 210]); ellipse(c, x, y, 38, 9); c.fill();
    for (var i = 0; i < 2; i++) {
      var sx = x + Math.sin(t * 0.25 + i * 2.6) * 22, sy = y - 1 + i * 2;
      var dir = Math.cos(t * 0.25 + i * 2.6) > 0 ? 1 : -1;
      c.fillStyle = '#fbfaf4';
      ellipse(c, sx, sy, 5, 2.4); c.fill();
      c.strokeStyle = '#fbfaf4'; c.lineWidth = 1.4;
      c.beginPath(); c.moveTo(sx + 3 * dir, sy - 1); c.quadraticCurveTo(sx + 5 * dir, sy - 7, sx + 3 * dir, sy - 7.5); c.stroke();
      c.fillStyle = '#e8803a'; c.fillRect(sx + (dir > 0 ? 3 : -5), sy - 8, 2, 1);
    }
  };

  Garden.prototype.peacock = function (c, shade) {
    var x = 60, y = 168;
    c.fillStyle = shade([52, 96, 60]);
    c.beginPath(); c.arc(x, y - 14, 14, Math.PI, 0); c.fill();
    c.fillStyle = shade([62, 110, 68]);
    ellipse(c, x + 2, y - 6, 6, 8); c.fill();
    c.fillRect(x + 4, y - 22, 3, 12);
    c.beginPath(); c.arc(x + 6, y - 23, 3, 0, 7); c.fill();
    c.fillStyle = shade([120, 88, 64]); c.fillRect(x - 6, y, 12, 5);
  };

  Garden.prototype.gazebo = function (c, shade) {
    var x = 322, y = 128;
    c.fillStyle = shade([250, 248, 240]);
    c.fillRect(x - 14, y - 18, 2, 18); c.fillRect(x + 12, y - 18, 2, 18); c.fillRect(x - 1, y - 18, 2, 18);
    c.beginPath(); c.moveTo(x - 18, y - 18); c.lineTo(x, y - 30); c.lineTo(x + 18, y - 18); c.fill();
    c.fillRect(x - 16, y - 2, 32, 3);
  };

  Garden.prototype.sundial = function (c, shade, hour, light) {
    var x = W / 2, y = 268;
    c.fillStyle = shade([200, 194, 182]); c.fillRect(x - 3, y - 10, 6, 10);
    ellipse(c, x, y - 11, 9, 3); c.fill();
    if (light > 0.6) {
      var a = (hour - 12) / 12 * Math.PI;
      c.strokeStyle = 'rgba(60,50,40,0.6)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(x, y - 11); c.lineTo(x + Math.sin(a) * 8, y - 11 + Math.cos(a) * 2); c.stroke();
    }
  };

  Garden.prototype.orangery = function (c, night, shade) {
    var x = 20, y = 120;
    c.fillStyle = 'rgba(200,230,240,' + (0.75 - night * 0.3) + ')';
    c.fillRect(x, y - 22, 54, 22);
    c.beginPath(); c.moveTo(x, y - 22); c.quadraticCurveTo(x + 27, y - 40, x + 54, y - 22); c.fill();
    c.strokeStyle = shade([250, 250, 250]); c.lineWidth = 0.8;
    for (var i = 0; i <= 6; i++) { c.beginPath(); c.moveTo(x + i * 9, y); c.lineTo(x + i * 9, y - 22); c.stroke(); }
    for (i = 0; i < 4; i++) {
      c.fillStyle = shade([70, 120, 60]); c.beginPath(); c.arc(x + 8 + i * 13, y - 9, 5, 0, 7); c.fill();
      c.fillStyle = '#f39a2c'; c.fillRect(x + 6 + i * 13, y - 10, 2, 2); c.fillRect(x + 9 + i * 13, y - 7, 2, 2);
    }
  };

  Garden.prototype.maze = function (c, shade) {
    c.fillStyle = shade([58, 98, 60]);
    var x = 280, y = 108;
    for (var r = 0; r < 3; r++) {
      c.fillRect(x - r * 4, y + r * 4, 76 + r * 8, 3);
      if (r < 2) c.fillRect(x + 10 + r * 30 - r * 4, y + r * 4, 3, 7);
    }
  };

  Garden.prototype.hedgehog = function (c, shade, t, night) {
    var x = night > 0.5 ? 250 + ((t * 6) % 120) : 322, y = 280;
    c.fillStyle = shade([110, 84, 64]);
    ellipse(c, x, y, 8, 4.5); c.fill();
    c.fillStyle = shade([200, 170, 140]);
    c.beginPath(); c.arc(x + 7, y + 1, 2.8, 0, 7); c.fill();
    c.fillStyle = '#222'; c.fillRect(x + 9.4, y + 0.5, 1.2, 1.2);
    if (night <= 0.5) {
      c.fillStyle = shade([150, 110, 80]);
      c.fillRect(312, 268, 22, 9);
      c.beginPath(); c.moveTo(310, 268); c.lineTo(323, 260); c.lineTo(336, 268); c.fill();
      c.fillStyle = '#2b2116'; c.beginPath(); c.arc(323, 273, 3, Math.PI, 0); c.fill();
    }
  };

  Garden.prototype.butterflies = function (c, t) {
    for (var i = 0; i < 3; i++) {
      var x = 80 + i * 90 + Math.sin(t * 0.4 + i * 2) * 40, y = 180 + Math.sin(t * 0.7 + i) * 20;
      var flap = Math.abs(Math.sin(t * 9 + i));
      c.fillStyle = ['#f6d36a', '#f2a1b5', '#a8c8f0'][i];
      c.beginPath(); ellipse(c, x - 2, y, 2.4 * flap + 0.4, 2); c.fill();
      c.beginPath(); ellipse(c, x + 2, y, 2.4 * flap + 0.4, 2); c.fill();
    }
  };

  Garden.prototype.fireflies = function (c, t, night) {
    for (var i = 0; i < 10; i++) {
      var x = seeded(i) * W + Math.sin(t * 0.5 + i) * 14, y = 150 + seeded(i + 9) * 130 + Math.cos(t * 0.6 + i) * 8;
      var a = Math.max(0, Math.sin(t * 1.7 + i * 3)) * night;
      c.fillStyle = 'rgba(230,255,150,' + a + ')';
      c.beginPath(); c.arc(x, y, 1.4, 0, 7); c.fill();
    }
  };

  Garden.prototype.updateRobin = function (c, here, dt, t) {
    if (here && !this.robin) this.robin = { x: 120 + Math.random() * 120, y: 246 + Math.random() * 30, dir: 1 };
    if (!here) { this.robin = null; return; }
    var r = this.robin;
    this.robinHop -= dt;
    if (this.robinHop <= 0) {
      this.robinHop = 0.8 + Math.random() * 1.6;
      r.dir = Math.random() < 0.5 ? -1 : 1;
      r.tx = Math.max(60, Math.min(300, r.x + r.dir * (10 + Math.random() * 20)));
    }
    if (r.tx !== undefined) r.x += (r.tx - r.x) * Math.min(1, dt * 6);
    var hop = Math.abs(Math.sin(t * 10)) * (Math.abs(r.tx - r.x) > 1 ? 3 : 0);
    var x = r.x, y = r.y - hop, d = r.dir;
    // gentle ring so it's easy to spot and tap
    c.strokeStyle = 'rgba(255,240,200,' + (0.35 + 0.25 * Math.sin(t * 4)) + ')'; c.lineWidth = 1.2;
    c.beginPath(); c.arc(x, r.y - 4, 13, 0, 7); c.stroke();
    c.fillStyle = '#6b4a36'; ellipse(c, x, y - 4, 6, 4.5); c.fill();
    c.beginPath(); c.arc(x + 4 * d, y - 8, 3.2, 0, 7); c.fill();
    c.fillStyle = '#e1552f'; ellipse(c, x + 2.5 * d, y - 4.5, 3, 3); c.fill();
    c.fillStyle = '#6b4a36'; c.beginPath(); c.moveTo(x - 4 * d, y - 4); c.lineTo(x - 10 * d, y - 7); c.lineTo(x - 9 * d, y - 3); c.fill();
    c.fillStyle = '#222'; c.fillRect(x + 5 * d, y - 9, 1.2, 1.2);
    c.fillStyle = '#d9a441'; c.fillRect(x + (d > 0 ? 7 : -9), y - 8, 2, 1);
  };

  // ----- small drawing helpers (shared with the board) -----

  function ellipse(c, x, y, rx, ry) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2); }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
  }

  function flower(c, x, y, r, col) {
    c.fillStyle = col;
    for (var i = 0; i < 5; i++) {
      var a = i / 5 * Math.PI * 2;
      c.beginPath(); c.arc(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.55, 0, 7); c.fill();
    }
    c.fillStyle = '#f7d774'; c.beginPath(); c.arc(x, y, r * 0.35, 0, 7); c.fill();
  }

  function hex(h) {
    return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)];
  }

  root.QueensGarden = { Garden: Garden, skyAt: skyAt, flower: flower, roundRect: roundRect, ellipse: ellipse, hex: hex, FLOWER_COLOURS: FLOWER_COLOURS };
})(this);
