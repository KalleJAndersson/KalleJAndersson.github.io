/*
 * The Labyrinth of Daedalus: draws a room on a canvas and turns taps and
 * swipes into moves. Everything is drawn with shapes, no image files.
 */
(function (root) {
  'use strict';

  var R = root.LabyrinthRules;
  var SLIDE_MS = 150;

  function Board(canvas, cb) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.cb = cb || {};
    this.room = null;
    this.cells = '';
    this.offsets = {};      // cell index -> { dx, dy } in cells, easing to 0
    this.slideStart = 0;
    this.shake = null;      // { cell, t }
    this.hint = null;       // { move, t }
    this.threadT = 0;       // when the full thread started drawing
    this.solved = false;
    this.particles = [];
    this.petT = -1e9;
    this.flowInfo = null;
    this.dpr = 1;
    this.geo = null;
    this.bindInput();
  }

  Board.prototype.setRoom = function (room, cells) {
    this.room = room;
    this.cells = cells;
    this.offsets = {};
    this.hint = null;
    this.solved = false;
    this.particles = [];
    this.refreshFlow();
    this.resize();
  };

  Board.prototype.refreshFlow = function () {
    this.flowInfo = R.flow(this.room, this.cells);
    var solved = R.isSolved(this.room, this.cells, this.flowInfo);
    if (solved && !this.solved) this.threadT = performance.now();
    this.solved = solved;
    this.threadPath = solved ? R.thread(this.room, this.cells) : this.partialThread();
  };

  /* While unsolved, the thread runs as far towards the heart as the joined corridors go. */
  Board.prototype.partialThread = function () {
    var f = this.flowInfo, room = this.room, w = room.w;
    if (!f.reached[f.start]) return null;
    var best = f.start, bestD = 1e9;
    for (var i = 0; i < f.reached.length; i++) {
      if (!f.reached[i]) continue;
      var d = Math.abs(i % w - room.heart[0]) + Math.abs(((i / w) | 0) - room.heart[1]);
      if (d < bestD) { bestD = d; best = i; }
    }
    var path = [], k = best;
    while (k >= 0) { path.push(k); k = f.parent[k]; }
    return path.reverse();
  };

  /* Cells changed by a move: slide the moved tiles in from where they were. */
  Board.prototype.applyMove = function (prevCells, move, nextCells) {
    var room = this.room, i = move >> 2, dir = move & 3;
    var d = R.slideDistance(room, prevCells, i, dir);
    var step = R.DY[dir] * room.w + R.DX[dir];
    this.offsets = {};
    for (var k = 0; k < d; k++) this.offsets[i + step * (k + 1)] = { dx: -R.DX[dir], dy: -R.DY[dir] };
    this.slideStart = performance.now();
    this.cells = nextCells;
    this.hint = null;
    this.refreshFlow();
  };

  Board.prototype.setCells = function (cells) { this.cells = cells; this.offsets = {}; this.refreshFlow(); };
  Board.prototype.bump = function (cell) { this.shake = { cell: cell, t: performance.now() }; };
  Board.prototype.showHint = function (move) { this.hint = { move: move, t: performance.now() }; };
  Board.prototype.celebrate = function () {
    var g = this.geo; if (!g) return;
    var hp = this.gatePoint(this.room.heart, 0.9);
    for (var i = 0; i < 40; i++) {
      this.particles.push({ x: hp.x, y: hp.y, vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 3 - 0.5,
        life: 1, kind: i % 3, color: ['#f6c94f', '#f19bb0', '#ffffff', '#d8343a'][i % 4] });
    }
  };

  // ---------- geometry ----------

  Board.prototype.resize = function () {
    var c = this.canvas, rect = c.getBoundingClientRect();
    var dpr = Math.min(2.5, root.devicePixelRatio || 1);
    var W = Math.max(200, Math.round(rect.width)), H = Math.max(200, Math.round(rect.height));
    if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) {
      c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
    }
    this.dpr = dpr;
    if (!this.room) return;
    var room = this.room, margin = 1.7;
    var cell = Math.floor(Math.min(W / (room.w + margin), H / (room.h + margin * 1.15)));
    var bw = cell * room.w, bh = cell * room.h;
    this.geo = { W: W, H: H, cell: cell, x0: Math.round((W - bw) / 2), y0: Math.round((H - bh) / 2) };
  };

  Board.prototype.cellXY = function (i) {
    var g = this.geo, w = this.room.w;
    return { x: g.x0 + (i % w) * g.cell, y: g.y0 + ((i / w) | 0) * g.cell };
  };

  /* A point just outside the room on a gate's side; dist in cells from the cell centre. */
  Board.prototype.gatePoint = function (gate, dist) {
    var g = this.geo, cx = g.x0 + (gate[0] + 0.5) * g.cell, cy = g.y0 + (gate[1] + 0.5) * g.cell;
    return { x: cx + R.DX[gate[2]] * dist * g.cell, y: cy + R.DY[gate[2]] * dist * g.cell };
  };

  Board.prototype.cellAt = function (x, y) {
    var g = this.geo; if (!g) return -1;
    var cx = Math.floor((x - g.x0) / g.cell), cy = Math.floor((y - g.y0) / g.cell);
    if (cx < 0 || cy < 0 || cx >= this.room.w || cy >= this.room.h) return -1;
    return cy * this.room.w + cx;
  };

  // ---------- input ----------

  Board.prototype.bindInput = function () {
    var self = this, down = null;
    function pos(e) { var r = self.canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    this.canvas.addEventListener('pointerdown', function (e) {
      if (!self.room) return;
      var p = pos(e);
      down = { x: p.x, y: p.y, cell: self.cellAt(p.x, p.y), id: e.pointerId };
      try { self.canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      e.preventDefault();
    });
    this.canvas.addEventListener('pointerup', function (e) {
      if (!down || !self.room) return;
      var p = pos(e), dx = p.x - down.x, dy = p.y - down.y, start = down;
      down = null;
      if (start.cell < 0) {
        var hp = self.gatePoint(self.room.heart, 0.95);
        if (Math.hypot(p.x - hp.x, p.y - hp.y) < self.geo.cell * 0.7) { self.petT = performance.now(); if (self.cb.onPet) self.cb.onPet(); }
        return;
      }
      var dist = Math.hypot(dx, dy), move = -1;
      if (dist > Math.max(14, self.geo.cell * 0.18)) {
        var dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? R.E : R.W) : (dy > 0 ? R.S : R.N);
        if (R.canMove(self.room, self.cells, R.moveOf(start.cell, dir))) move = R.moveOf(start.cell, dir);
      } else {
        var td = R.tapDir(self.room, self.cells, start.cell);
        if (td >= 0) move = R.moveOf(start.cell, td);
      }
      if (move >= 0) { if (self.cb.onMove) self.cb.onMove(move); }
      else { self.bump(start.cell); if (self.cb.onBump) self.cb.onBump(); }
    });
    this.canvas.addEventListener('pointercancel', function () { down = null; });
  };

  /* Arrow keys: slide the stone next to an empty space in that direction. */
  Board.prototype.keyMove = function (dir) {
    var room = this.room, cells = this.cells;
    for (var g = 0; g < cells.length; g++) {
      if (!R.isGap(cells[g])) continue;
      var x = g % room.w - R.DX[dir], y = ((g / room.w) | 0) - R.DY[dir];
      if (x < 0 || y < 0 || x >= room.w || y >= room.h) continue;
      var m = R.moveOf(y * room.w + x, dir);
      if (R.canMove(room, cells, m)) return m;
    }
    return -1;
  };

  // ---------- drawing ----------

  Board.prototype.draw = function (now) {
    var ctx = this.ctx, g = this.geo;
    if (!this.room || !g) return;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, g.W, g.H);
    var room = this.room, cell = g.cell, bw = cell * room.w, bh = cell * room.h;

    // warm glow on the floor and the outer wall
    var glow = ctx.createRadialGradient(g.W / 2, g.H / 2, 10, g.W / 2, g.H / 2, Math.max(bw, bh));
    glow.addColorStop(0, 'rgba(255, 196, 110, 0.20)'); glow.addColorStop(1, 'rgba(255, 196, 110, 0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, g.W, g.H);
    var pad = cell * 0.16;
    roundRect(ctx, g.x0 - pad, g.y0 - pad, bw + pad * 2, bh + pad * 2, cell * 0.22);
    ctx.fillStyle = '#5a4436'; ctx.fill();
    ctx.strokeStyle = '#7a5d48'; ctx.lineWidth = 2; ctx.stroke();
    roundRect(ctx, g.x0 - 2, g.y0 - 2, bw + 4, bh + 4, cell * 0.12);
    ctx.fillStyle = '#2b2030'; ctx.fill();

    this.drawGate(this.room.entrance, '#e8b65a');
    this.drawGate(this.room.heart, '#f19bb0');

    // stones
    var t = Math.min(1, (now - this.slideStart) / SLIDE_MS), ease = 1 - Math.pow(1 - t, 3);
    var f = this.flowInfo;
    for (var i = 0; i < this.cells.length; i++) {
      var ch = this.cells[i];
      if (R.isGap(ch)) continue;
      var p = this.cellXY(i), off = this.offsets[i];
      var ox = off ? off.dx * (1 - ease) * cell : 0, oy = off ? off.dy * (1 - ease) * cell : 0;
      if (this.shake && this.shake.cell === i) {
        var st = (now - this.shake.t) / 260;
        if (st < 1) ox += Math.sin(st * 30) * (1 - st) * cell * 0.06;
      }
      this.drawStone(p.x + ox, p.y + oy, ch, f.reached[i] === 1, now, i);
    }
    // lamps sit in floor niches and shine through
    var self = this;
    room.lamps.forEach(function (l) { self.drawLamp(l[0], l[1], f.reached[l[1] * room.w + l[0]] === 1, now); });

    this.drawThread(now, ease);
    this.drawAriadne(now);
    this.drawAsterion(now);
    if (this.hint) this.drawHint(now);
    this.drawParticles();
  };

  Board.prototype.drawGate = function (gate, color) {
    var ctx = this.ctx, g = this.geo, c = g.cell;
    var p = this.gatePoint(gate, 0.5), w = c * 0.5, h = c * 0.3;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(gate[2] * Math.PI / 2);
    ctx.fillStyle = '#2b2030';
    ctx.fillRect(-w / 2, -h, w, h + 2);
    ctx.fillStyle = color; ctx.globalAlpha = 0.35;
    ctx.fillRect(-w / 2 + 3, -h + 3, w - 6, h - 3);
    ctx.restore();
  };

  var STONE = ['#d8b98c', '#d3b184', '#dcc097', '#cfae80'];

  Board.prototype.drawStone = function (x, y, ch, lit, now, i) {
    var ctx = this.ctx, c = this.geo.cell, inset = c * 0.04, r = c * 0.12;
    var o = R.openings(ch), fixed = R.isFixed(ch);
    var x1 = x + inset, y1 = y + inset, s = c - inset * 2;
    // body
    roundRect(ctx, x1, y1 + 2, s, s, r); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fill();
    roundRect(ctx, x1, y1, s, s, r);
    var grad = ctx.createLinearGradient(x1, y1, x1, y1 + s);
    var base = fixed ? '#c9a77a' : STONE[o % 4];
    grad.addColorStop(0, lighten(base, 18)); grad.addColorStop(1, base);
    ctx.fillStyle = grad; ctx.fill();
    // a few speckles, same for the same stone
    ctx.fillStyle = 'rgba(110, 80, 50, 0.18)';
    for (var k = 0; k < 4; k++) {
      var sx = ((o * 37 + k * 53) % 100) / 100, sy = ((o * 61 + k * 29) % 100) / 100;
      ctx.beginPath(); ctx.arc(x1 + s * (0.15 + sx * 0.7), y1 + s * (0.15 + sy * 0.7), c * 0.018, 0, 7); ctx.fill();
    }
    // carved corridor
    var cx = x + c / 2, cy = y + c / 2, cw = c * 0.3;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    function corridor(width, style) {
      ctx.strokeStyle = style; ctx.lineWidth = width;
      ctx.beginPath();
      for (var sd = 0; sd < 4; sd++) {
        if (!(o & (1 << sd))) continue;
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + R.DX[sd] * (c / 2 - inset * 0.2), cy + R.DY[sd] * (c / 2 - inset * 0.2));
      }
      ctx.stroke();
      if (isDeadEnd(o)) { ctx.beginPath(); ctx.arc(cx, cy, width / 2, 0, 7); ctx.fillStyle = style; ctx.fill(); }
    }
    ctx.save();
    roundRect(ctx, x1, y1, s, s, r); ctx.clip();
    corridor(cw + c * 0.06, 'rgba(255, 240, 210, 0.45)');
    corridor(cw, lit ? '#8a5a2c' : '#6d5440');
    if (lit) {
      var pulse = 0.75 + 0.25 * Math.sin(now / 600 + i);
      ctx.shadowColor = 'rgba(255, 190, 80, 0.9)'; ctx.shadowBlur = c * 0.25;
      corridor(cw * 0.55, 'rgba(255, 200, 100,' + (0.75 * pulse).toFixed(2) + ')');
      ctx.shadowBlur = 0;
    } else {
      corridor(cw * 0.45, 'rgba(40, 28, 22, 0.35)');
    }
    ctx.restore();
    if (fixed) {
      ctx.strokeStyle = '#a8742e'; ctx.lineWidth = c * 0.05;
      roundRect(ctx, x1 + c * 0.03, y1 + c * 0.03, s - c * 0.06, s - c * 0.06, r * 0.8); ctx.stroke();
      [[0.13, 0.13], [0.87, 0.13], [0.13, 0.87], [0.87, 0.87]].forEach(function (b) {
        var bx = x1 + s * b[0], by = y1 + s * b[1];
        ctx.beginPath(); ctx.arc(bx, by, c * 0.05, 0, 7);
        ctx.fillStyle = '#c58a35'; ctx.fill();
        ctx.beginPath(); ctx.arc(bx - c * 0.012, by - c * 0.012, c * 0.018, 0, 7);
        ctx.fillStyle = '#f2cf86'; ctx.fill();
      });
    }
    if (R.isCake(ch)) this.drawCake(cx, cy, c, now);
  };

  Board.prototype.drawCake = function (cx, cy, c, now) {
    var ctx = this.ctx, w = c * 0.36, h = c * 0.2;
    ctx.save(); ctx.translate(cx, cy + c * 0.04);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(0, h * 0.6, w * 0.6, h * 0.25, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#c98a45'; roundRect(ctx, -w / 2, -h / 2, w, h, h * 0.3); ctx.fill();
    ctx.fillStyle = '#f4c04e'; ctx.beginPath(); ctx.ellipse(0, -h / 2, w / 2, h * 0.28, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-w * 0.25, -h * 0.25, w * 0.07, h * 0.3, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(w * 0.15, -h * 0.2, w * 0.06, h * 0.35, 0, 0, 7); ctx.fill();
    // a little flower on top
    var b = Math.sin(now / 400) * c * 0.01;
    ctx.fillStyle = '#f19bb0';
    for (var k = 0; k < 5; k++) { var a = k * 1.256; ctx.beginPath(); ctx.arc(Math.cos(a) * c * 0.03, -h * 0.65 + Math.sin(a) * c * 0.03 + b, c * 0.025, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(0, -h * 0.65 + b, c * 0.02, 0, 7); ctx.fill();
    ctx.restore();
  };

  Board.prototype.drawLamp = function (lx, ly, lit, now) {
    var ctx = this.ctx, c = this.geo.cell, g = this.geo;
    var x = g.x0 + (lx + 0.76) * c, y = g.y0 + (ly + 0.24) * c, s = c * 0.15;
    // the niche in the floor the lamp sits in
    ctx.fillStyle = lit ? 'rgba(120, 70, 20, 0.35)' : 'rgba(50, 34, 26, 0.45)';
    ctx.beginPath(); ctx.ellipse(x + s * 0.3, y - s * 0.1, s * 1.75, s * 1.15, 0, 0, 7); ctx.fill();
    if (lit) {
      var fl = 0.85 + 0.15 * Math.sin(now / 130 + lx * 3 + ly);
      var rg = ctx.createRadialGradient(x, y - s * 0.6, 1, x, y - s * 0.6, c * 0.55 * fl);
      rg.addColorStop(0, 'rgba(255, 214, 120, 0.75)'); rg.addColorStop(1, 'rgba(255, 214, 120, 0)');
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y - s * 0.6, c * 0.55 * fl, 0, 7); ctx.fill();
    }
    // clay lamp
    ctx.fillStyle = lit ? '#c0623b' : '#a58d78';
    ctx.beginPath(); ctx.ellipse(x, y, s, s * 0.5, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + s * 0.6, y - s * 0.2); ctx.lineTo(x + s * 1.5, y - s * 0.35); ctx.lineTo(x + s * 0.6, y + s * 0.3); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(x - s * 0.1, y - s * 0.15, s * 0.35, s * 0.15, 0, 0, 7); ctx.fill();
    if (lit) {
      var h = s * (1.1 + 0.25 * Math.sin(now / 90 + lx));
      ctx.fillStyle = '#ffcf4d';
      ctx.beginPath(); ctx.moveTo(x + s * 1.45, y - s * 0.4 - h); ctx.quadraticCurveTo(x + s * 1.9, y - s * 0.5, x + s * 1.45, y - s * 0.3); ctx.quadraticCurveTo(x + s * 1.0, y - s * 0.5, x + s * 1.45, y - s * 0.4 - h); ctx.fill();
      ctx.fillStyle = '#fff6d0'; ctx.beginPath(); ctx.arc(x + s * 1.45, y - s * 0.55, s * 0.18, 0, 7); ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x + s * 1.45, y - s * 0.45); ctx.quadraticCurveTo(x + s * 1.2, y - s * 0.9, x + s * 1.5, y - s * 1.3); ctx.stroke();
    }
  };

  Board.prototype.threadPoints = function () {
    var path = this.threadPath; if (!path) return null;
    var g = this.geo, c = g.cell, self = this, pts = [];
    pts.push(this.gatePoint(this.room.entrance, 0.75));
    path.forEach(function (i) { var p = self.cellXY(i); pts.push({ x: p.x + c / 2, y: p.y + c / 2 }); });
    if (this.solved) pts.push(this.gatePoint(this.room.heart, 0.75));
    return pts;
  };

  Board.prototype.drawThread = function (now, ease) {
    var pts = this.threadPoints(); if (!pts || pts.length < 2) return;
    if (ease < 1) return; // let the stones land first
    var ctx = this.ctx, c = this.geo.cell;
    var frac = this.solved ? Math.min(1, (now - this.threadT) / 900) : 1;
    var total = 0, segs = [];
    for (var i = 1; i < pts.length; i++) { var d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); segs.push(d); total += d; }
    var left = total * frac;
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = c * 0.07;
    trace(1.5);
    ctx.strokeStyle = this.solved ? '#e23b3f' : 'rgba(216, 52, 58, 0.8)';
    ctx.lineWidth = c * 0.05;
    if (this.solved) { ctx.shadowColor = 'rgba(255, 90, 90, 0.8)'; ctx.shadowBlur = c * 0.12; }
    trace(0);
    ctx.restore();
    function trace(dy) {
      var rest = left;
      ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y + dy);
      for (var k = 1; k < pts.length && rest > 0; k++) {
        var seg = segs[k - 1], tt = Math.min(1, rest / seg);
        // a slight wobble so it reads as thread, not a ruler line
        var mx = pts[k - 1].x + (pts[k].x - pts[k - 1].x) * tt, my = pts[k - 1].y + (pts[k].y - pts[k - 1].y) * tt;
        var wob = Math.sin(k * 2.3) * c * 0.04;
        var qx = (pts[k - 1].x + mx) / 2 + (pts[k].y === pts[k - 1].y ? 0 : wob), qy = (pts[k - 1].y + my) / 2 + (pts[k].x === pts[k - 1].x ? 0 : wob);
        ctx.quadraticCurveTo(qx, qy + dy, mx, my + dy);
        rest -= seg;
      }
      ctx.stroke();
    }
  };

  Board.prototype.drawAriadne = function (now) {
    var ctx = this.ctx, c = this.geo.cell, p = this.gatePoint(this.room.entrance, 1.0);
    var s = c * 0.42, bob = Math.sin(now / 700) * s * 0.03;
    ctx.save(); ctx.translate(p.x, p.y + bob);
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(0, s * 0.95, s * 0.6, s * 0.14, 0, 0, 7); ctx.fill();
    // dress
    ctx.fillStyle = '#3f6fa0';
    ctx.beginPath(); ctx.moveTo(-s * 0.55, s * 0.95); ctx.quadraticCurveTo(0, -s * 0.2, s * 0.55, s * 0.95); ctx.fill();
    ctx.fillStyle = '#f2c35b'; ctx.fillRect(-s * 0.3, s * 0.32, s * 0.6, s * 0.08);
    // head and hair
    ctx.fillStyle = '#3a2418'; ctx.beginPath(); ctx.arc(0, -s * 0.12, s * 0.36, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(s * 0.18, -s * 0.48, s * 0.17, 0, 7); ctx.fill();
    ctx.fillStyle = '#e9b993'; ctx.beginPath(); ctx.arc(0, -s * 0.05, s * 0.28, 0, 7); ctx.fill();
    ctx.fillStyle = '#3a2418'; ctx.beginPath(); ctx.arc(0, -s * 0.2, s * 0.29, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#2b1a12';
    ctx.beginPath(); ctx.arc(-s * 0.1, -s * 0.03, s * 0.035, 0, 7); ctx.arc(s * 0.1, -s * 0.03, s * 0.035, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(230, 120, 110, 0.5)';
    ctx.beginPath(); ctx.arc(-s * 0.17, s * 0.06, s * 0.05, 0, 7); ctx.arc(s * 0.17, s * 0.06, s * 0.05, 0, 7); ctx.fill();
    // ball of thread
    ctx.fillStyle = '#d8343a'; ctx.beginPath(); ctx.arc(s * 0.0, s * 0.55, s * 0.2, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ff7b7b'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(s * 0.0, s * 0.55, s * 0.12, 0.3, 2.6); ctx.stroke();
    ctx.restore();
  };

  Board.prototype.drawAsterion = function (now) {
    var ctx = this.ctx, c = this.geo.cell, p = this.gatePoint(this.room.heart, 0.95);
    var s = c * 0.42, awake = this.solved, pet = (now - this.petT) < 900;
    var breathe = Math.sin(now / (awake ? 500 : 1100)) * s * 0.04;
    ctx.save(); ctx.translate(p.x, p.y + breathe);
    if (pet) ctx.rotate(Math.sin((now - this.petT) / 70) * 0.08);
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(0, s * 0.85, s * 0.6, s * 0.13, 0, 0, 7); ctx.fill();
    // horns
    ctx.strokeStyle = '#f3e6c8'; ctx.lineWidth = s * 0.14; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-s * 0.35, -s * 0.3); ctx.quadraticCurveTo(-s * 0.75, -s * 0.45, -s * 0.62, -s * 0.8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s * 0.35, -s * 0.3); ctx.quadraticCurveTo(s * 0.75, -s * 0.45, s * 0.62, -s * 0.8); ctx.stroke();
    // ears
    ctx.fillStyle = '#8b5a3a';
    ctx.beginPath(); ctx.ellipse(-s * 0.55, -s * 0.05, s * 0.22, s * 0.11, -0.4, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(s * 0.55, -s * 0.05, s * 0.22, s * 0.11, 0.4, 0, 7); ctx.fill();
    // head
    ctx.fillStyle = '#9a6442'; ctx.beginPath(); ctx.ellipse(0, 0, s * 0.45, s * 0.5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#f0d3b5'; ctx.beginPath(); ctx.ellipse(0, s * 0.28, s * 0.32, s * 0.22, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#7a4a30';
    ctx.beginPath(); ctx.arc(-s * 0.1, s * 0.3, s * 0.04, 0, 7); ctx.arc(s * 0.1, s * 0.3, s * 0.04, 0, 7); ctx.fill();
    // eyes
    ctx.strokeStyle = '#2b1a12'; ctx.fillStyle = '#2b1a12'; ctx.lineWidth = s * 0.05;
    if (awake || pet) {
      ctx.beginPath(); ctx.arc(-s * 0.18, -s * 0.05, s * 0.065, 0, 7); ctx.arc(s * 0.18, -s * 0.05, s * 0.065, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-s * 0.16, -s * 0.08, s * 0.022, 0, 7); ctx.arc(s * 0.2, -s * 0.08, s * 0.022, 0, 7); ctx.fill();
    } else {
      ctx.beginPath(); ctx.arc(-s * 0.18, -s * 0.07, s * 0.07, 0.2, Math.PI - 0.2); ctx.stroke();
      ctx.beginPath(); ctx.arc(s * 0.18, -s * 0.07, s * 0.07, 0.2, Math.PI - 0.2); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(240, 130, 130, 0.45)';
    ctx.beginPath(); ctx.arc(-s * 0.3, s * 0.1, s * 0.07, 0, 7); ctx.arc(s * 0.3, s * 0.1, s * 0.07, 0, 7); ctx.fill();
    // flower crown
    var cols = ['#f6c94f', '#f19bb0', '#ffffff', '#f19bb0', '#f6c94f'];
    for (var k = 0; k < 5; k++) {
      var a = Math.PI + 0.45 + k * 0.53, fx = Math.cos(a) * s * 0.42, fy = Math.sin(a) * s * 0.42 - s * 0.05;
      ctx.fillStyle = cols[k]; ctx.beginPath(); ctx.arc(fx, fy, s * 0.085, 0, 7); ctx.fill();
      ctx.fillStyle = '#e0913a'; ctx.beginPath(); ctx.arc(fx, fy, s * 0.03, 0, 7); ctx.fill();
    }
    ctx.restore();
    // sleepy Zs, or hearts once the thread arrives
    ctx.save();
    var tt = (now / 1000) % 3;
    ctx.globalAlpha = Math.max(0, 1 - tt / 3);
    ctx.font = 'bold ' + Math.round(s * 0.4) + 'px Georgia, serif';
    if (!awake) { ctx.fillStyle = '#e8e2ff'; ctx.fillText('z', p.x + s * 0.55 + tt * s * 0.15, p.y - s * 0.4 - tt * s * 0.25); }
    else {
      ctx.fillStyle = '#ff7b8f';
      heartShape(ctx, p.x + s * 0.65, p.y - s * 0.5 - tt * s * 0.3, s * 0.16);
      heartShape(ctx, p.x - s * 0.7, p.y - s * 0.3 - ((tt + 1.5) % 3) * s * 0.3, s * 0.12);
    }
    ctx.restore();
  };

  Board.prototype.drawHint = function (now) {
    var h = this.hint, ctx = this.ctx, c = this.geo.cell;
    var age = now - h.t; if (age > 6000) { this.hint = null; return; }
    var i = h.move >> 2, dir = h.move & 3, p = this.cellXY(i);
    var pulse = 0.5 + 0.5 * Math.sin(age / 160);
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 215, 110,' + (0.55 + 0.45 * pulse).toFixed(2) + ')';
    ctx.lineWidth = c * 0.07; ctx.shadowColor = '#ffd36e'; ctx.shadowBlur = c * 0.3;
    roundRect(ctx, p.x + c * 0.05, p.y + c * 0.05, c * 0.9, c * 0.9, c * 0.14); ctx.stroke();
    // arrow towards the slide
    var cx = p.x + c / 2 + R.DX[dir] * c * (0.2 + 0.12 * pulse), cy = p.y + c / 2 + R.DY[dir] * c * (0.2 + 0.12 * pulse);
    ctx.translate(cx, cy); ctx.rotate(dir * Math.PI / 2);
    ctx.fillStyle = '#fff2c2'; ctx.beginPath();
    ctx.moveTo(0, -c * 0.2); ctx.lineTo(c * 0.16, 0); ctx.lineTo(c * 0.06, 0); ctx.lineTo(c * 0.06, c * 0.14);
    ctx.lineTo(-c * 0.06, c * 0.14); ctx.lineTo(-c * 0.06, 0); ctx.lineTo(-c * 0.16, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
  };

  Board.prototype.drawParticles = function () {
    var ctx = this.ctx;
    this.particles = this.particles.filter(function (p) { return p.life > 0; });
    this.particles.forEach(function (p) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.05; p.vx *= 0.99; p.life -= 0.012;
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      if (p.kind === 0) heartShape(ctx, p.x, p.y, 5);
      else { ctx.beginPath(); ctx.arc(p.x, p.y, p.kind === 1 ? 3 : 2, 0, 7); ctx.fill(); }
    });
    ctx.globalAlpha = 1;
  };

  // ---------- helpers ----------

  function isDeadEnd(o) { return o === 1 || o === 2 || o === 4 || o === 8; }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }

  function heartShape(ctx, x, y, s) {
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.9);
    ctx.bezierCurveTo(x - s * 1.4, y - s * 0.1, x - s * 0.6, y - s * 1.1, x, y - s * 0.35);
    ctx.bezierCurveTo(x + s * 0.6, y - s * 1.1, x + s * 1.4, y - s * 0.1, x, y + s * 0.9);
    ctx.fill();
  }

  function lighten(hex, amt) {
    var n = parseInt(hex.slice(1), 16);
    var r = Math.min(255, (n >> 16) + amt), g = Math.min(255, ((n >> 8) & 255) + amt), b = Math.min(255, (n & 255) + amt);
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  root.LabyrinthBoard = Board;
  root.LabyrinthDraw = { roundRect: roundRect, heartShape: heartShape, lighten: lighten };
})(this);
