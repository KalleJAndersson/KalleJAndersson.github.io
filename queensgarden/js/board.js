/*
 * The Queen's Garden: the puzzle board on a canvas, with touch input.
 * Tap places (or takes away) a fountain. Drag lays pebbles on every square
 * you pass over (or clears them if you started on a pebble). Long-press lays
 * a single pebble.
 */
(function (root) {
  'use strict';

  var R = root.QueensRules;
  var G = root.QueensGarden;

  // soft bed colours, one per bed
  var BED = [
    [244, 184, 196], [196, 178, 232], [250, 214, 140], [168, 212, 236], [190, 224, 170],
    [250, 190, 150], [236, 200, 236], [214, 232, 214], [240, 230, 196], [180, 200, 230]
  ];
  var LAWN_A = [150, 196, 116], LAWN_B = [138, 186, 106];

  function rgb(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }

  function Board(canvas, handlers) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.h = handlers;
    this.p = null;
    this.view = { fountains: [], marks: [], wet: [], conflicts: [], hint: -1, dots: true };
    this.t = 0;
    this.pop = {};       // cell -> time placed (for the little bounce)
    this.bloomAt = -1;   // time the bed was solved
    this.drops = [];
    this.bind();
  }

  Board.prototype.setPuzzle = function (p) {
    this.p = p;
    this.pop = {};
    this.bloomAt = -1;
    this.drops = [];
    this.resize();
  };

  Board.prototype.resize = function () {
    var dpr = Math.min(3, root.devicePixelRatio || 1);
    var size = this.canvas.clientWidth || 320;
    this.size = size;
    this.dpr = dpr;
    this.canvas.width = Math.round(size * dpr);
    this.canvas.height = Math.round(size * dpr);
  };

  Board.prototype.setView = function (v) {
    var before = this.view.fountains;
    var self = this;
    v.fountains.forEach(function (c) { if (before.indexOf(c) < 0) self.pop[c] = self.t; });
    this.view = v;
  };

  Board.prototype.bloom = function () { this.bloomAt = this.t; };

  Board.prototype.cellAt = function (clientX, clientY) {
    if (!this.p) return -1;
    var rect = this.canvas.getBoundingClientRect();
    var n = this.p.n, pad = this.pad();
    var x = (clientX - rect.left) * (this.size / rect.width) - pad;
    var y = (clientY - rect.top) * (this.size / rect.height) - pad;
    var cs = (this.size - pad * 2) / n;
    var c = Math.floor(x / cs), r = Math.floor(y / cs);
    if (c < 0 || r < 0 || c >= n || r >= n) return -1;
    return r * n + c;
  };

  Board.prototype.pad = function () { return Math.round(this.size * 0.035); };

  Board.prototype.bind = function () {
    var self = this, cv = this.canvas;
    var down = null;
    function clear() { if (down && down.timer) clearTimeout(down.timer); down = null; }
    cv.addEventListener('pointerdown', function (e) {
      if (!self.p || self.bloomAt >= 0) return;
      e.preventDefault();
      var cell = self.cellAt(e.clientX, e.clientY);
      if (cell < 0) return;
      try { cv.setPointerCapture(e.pointerId); } catch (err) { /* old browsers */ }
      down = { cell: cell, last: cell, drag: null, long: false };
      down.timer = setTimeout(function () {
        if (!down || down.drag) return;
        down.long = true;
        self.h.onLong(cell);
      }, 420);
    });
    cv.addEventListener('pointermove', function (e) {
      if (!down) return;
      var cell = self.cellAt(e.clientX, e.clientY);
      if (cell < 0 || cell === down.last) return;
      if (!down.drag) {
        if (down.long) return;
        clearTimeout(down.timer);
        down.drag = self.view.marks.indexOf(down.cell) >= 0 ? 'erase' : 'mark';
        self.h.onDragStart();
        self.h.onDrag(down.cell, down.drag);
      }
      down.last = cell;
      self.h.onDrag(cell, down.drag);
    });
    cv.addEventListener('pointerup', function (e) {
      if (!down) return;
      var d = down; clear();
      if (!d.drag && !d.long) self.h.onTap(d.cell);
      void e;
    });
    cv.addEventListener('pointercancel', clear);
    cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  };

  Board.prototype.draw = function (dt) {
    this.t += dt;
    var p = this.p;
    if (!p) return;
    var c = this.ctx, t = this.t, v = this.view;
    var n = p.n, pad = this.pad(), size = this.size;
    var cs = (size - pad * 2) / n;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.clearRect(0, 0, size, size);

    // box-hedge frame
    c.fillStyle = '#4f7d4a';
    G.roundRect(c, 0, 0, size, size, pad * 1.4); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.08)';
    for (var i = 0; i < 60; i++) {
      var a = i / 60;
      var fx = a < 0.25 ? a * 4 * size : a < 0.5 ? size - pad / 2 : a < 0.75 ? (1 - (a - 0.5) * 4) * size : pad / 2;
      var fy = a < 0.25 ? pad / 2 : a < 0.5 ? (a - 0.25) * 4 * size : a < 0.75 ? size - pad / 2 : (1 - (a - 0.75) * 4) * size;
      c.beginPath(); c.arc(fx, fy, pad * 0.35, 0, 7); c.fill();
    }

    var bloomT = this.bloomAt >= 0 ? t - this.bloomAt : -1;

    for (var r = 0; r < n; r++) {
      for (var col = 0; col < n; col++) {
        var cell = r * n + col;
        var x = pad + col * cs, y = pad + r * cs;
        var base;
        if (p.mode === 'beds') {
          base = BED[p.regions[cell] % BED.length];
        } else base = (r + col) % 2 ? LAWN_B : LAWN_A;
        c.fillStyle = rgb(base);
        c.fillRect(x, y, cs + 0.5, cs + 0.5);
        if (p.mode === 'beds') {
          // tiny flower speckles so each bed reads as planted
          c.fillStyle = 'rgba(255,255,255,0.35)';
          for (var s = 0; s < 3; s++) {
            var sx = x + cs * (0.2 + 0.6 * pseudo(cell * 7 + s)), sy = y + cs * (0.2 + 0.6 * pseudo(cell * 13 + s));
            c.beginPath(); c.arc(sx, sy, cs * 0.035, 0, 7); c.fill();
          }
        }
        if (R.isHedge(p, cell)) this.hedge(c, x, y, cs, cell);
      }
    }

    // grid lines
    c.strokeStyle = 'rgba(60,80,50,0.18)'; c.lineWidth = 1;
    c.beginPath();
    for (i = 1; i < n; i++) {
      c.moveTo(pad + i * cs, pad); c.lineTo(pad + i * cs, size - pad);
      c.moveTo(pad, pad + i * cs); c.lineTo(size - pad, pad + i * cs);
    }
    c.stroke();

    // bed borders: little box hedges between beds
    if (p.mode === 'beds') {
      c.strokeStyle = '#4f7d4a'; c.lineWidth = Math.max(2.5, cs * 0.08); c.lineCap = 'round';
      c.beginPath();
      for (r = 0; r < n; r++) for (col = 0; col < n; col++) {
        cell = r * n + col;
        if (col < n - 1 && p.regions[cell] !== p.regions[cell + 1]) { c.moveTo(pad + (col + 1) * cs, pad + r * cs); c.lineTo(pad + (col + 1) * cs, pad + (r + 1) * cs); }
        if (r < n - 1 && p.regions[cell] !== p.regions[cell + n]) { c.moveTo(pad + col * cs, pad + (r + 1) * cs); c.lineTo(pad + (col + 1) * cs, pad + (r + 1) * cs); }
      }
      c.stroke();
    }

    // wet squares (the spray), as soft droplets
    if (v.dots && bloomT < 0) {
      for (cell = 0; cell < n * n; cell++) {
        if (!v.wet[cell]) continue;
        x = pad + (cell % n) * cs; y = pad + Math.floor(cell / n) * cs;
        c.fillStyle = 'rgba(120,180,230,0.22)';
        c.fillRect(x + 1, y + 1, cs - 2, cs - 2);
        if (v.marks.indexOf(cell) < 0) {
          c.fillStyle = 'rgba(80,140,210,0.55)';
          drop(c, x + cs / 2, y + cs / 2, cs * 0.07);
        }
      }
    }

    // pebbles
    v.marks.forEach(function (m) {
      var mx = pad + (m % n) * cs + cs / 2, my = pad + Math.floor(m / n) * cs + cs / 2;
      c.fillStyle = 'rgba(0,0,0,0.15)'; G.ellipse(c, mx + 1, my + 2, cs * 0.15, cs * 0.1); c.fill();
      c.fillStyle = '#d9d2c4'; G.ellipse(c, mx, my, cs * 0.15, cs * 0.11); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.6)'; G.ellipse(c, mx - cs * 0.04, my - cs * 0.03, cs * 0.05, cs * 0.03); c.fill();
    });

    // spray arcs between fountains that splash each other
    var bad = {};
    v.conflicts.forEach(function (pair) {
      bad[pair[0]] = bad[pair[1]] = true;
      var ax = pad + (pair[0] % n) * cs + cs / 2, ay = pad + Math.floor(pair[0] / n) * cs + cs / 2;
      var bx = pad + (pair[1] % n) * cs + cs / 2, by = pad + Math.floor(pair[1] / n) * cs + cs / 2;
      c.strokeStyle = 'rgba(232,120,70,0.75)'; c.lineWidth = Math.max(2, cs * 0.06);
      c.setLineDash([cs * 0.12, cs * 0.1]); c.lineDashOffset = -t * 30;
      c.beginPath(); c.moveTo(ax, ay);
      c.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 - cs * 0.5, bx, by); c.stroke();
      c.setLineDash([]);
    });

    // fountains
    var self = this;
    v.fountains.forEach(function (f) {
      var fx = pad + (f % n) * cs + cs / 2, fy = pad + Math.floor(f / n) * cs + cs / 2;
      var since = self.pop[f] !== undefined ? t - self.pop[f] : 9;
      var sc = since < 0.35 ? 1 + 0.25 * Math.sin(since / 0.35 * Math.PI) : 1;
      var wob = bad[f] ? Math.sin(t * 18) * cs * 0.03 : 0;
      self.fountain(c, fx + wob, fy, cs * 0.36 * sc, p.givens.indexOf(f) >= 0, !!bad[f], bloomT, f);
    });

    // the gardener's pointing ring
    if (v.hint >= 0) {
      var hx = pad + (v.hint % n) * cs + cs / 2, hy = pad + Math.floor(v.hint / n) * cs + cs / 2;
      c.strokeStyle = 'rgba(255,214,90,' + (0.6 + 0.4 * Math.sin(t * 6)) + ')';
      c.lineWidth = Math.max(3, cs * 0.08);
      c.beginPath(); c.arc(hx, hy, cs * (0.42 + 0.04 * Math.sin(t * 6)), 0, 7); c.stroke();
    }

    // bloom: flowers spread over the dry squares, water leaps
    if (bloomT >= 0) {
      for (cell = 0; cell < n * n; cell++) {
        if (v.fountains.indexOf(cell) >= 0 || R.isHedge(p, cell)) continue;
        var rr = Math.floor(cell / n), cc = cell % n;
        var delay = (Math.abs(rr - n / 2) + Math.abs(cc - n / 2)) * 0.05 + pseudo(cell) * 0.2;
        var k = Math.min(1, Math.max(0, (bloomT - delay) / 0.35));
        if (k <= 0) continue;
        var bxx = pad + cc * cs + cs / 2, byy = pad + rr * cs + cs / 2;
        var col2 = G.FLOWER_COLOURS[(cell * 7) % G.FLOWER_COLOURS.length];
        G.flower(c, bxx + (pseudo(cell + 3) - 0.5) * cs * 0.3, byy + (pseudo(cell + 5) - 0.5) * cs * 0.3, cs * 0.18 * easeBack(k), col2);
      }
    }

    // water drops
    c.fillStyle = 'rgba(210,236,255,0.95)';
    for (i = this.drops.length - 1; i >= 0; i--) {
      var d = this.drops[i];
      d.vy += cs * 7 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.life -= dt;
      if (d.life <= 0) { this.drops.splice(i, 1); continue; }
      c.beginPath(); c.arc(d.x, d.y, Math.max(1, cs * 0.025), 0, 7); c.fill();
    }
  };

  Board.prototype.hedge = function (c, x, y, cs, cell) {
    c.fillStyle = '#3e6b3c';
    G.roundRect(c, x + cs * 0.06, y + cs * 0.06, cs * 0.88, cs * 0.88, cs * 0.25); c.fill();
    for (var i = 0; i < 6; i++) {
      c.fillStyle = i % 2 ? '#4d8048' : '#35603a';
      c.beginPath();
      c.arc(x + cs * (0.25 + 0.5 * pseudo(cell * 3 + i)), y + cs * (0.25 + 0.5 * pseudo(cell * 5 + i)), cs * 0.16, 0, 7);
      c.fill();
    }
  };

  Board.prototype.fountain = function (c, x, y, r, old, bad, bloomT, cell) {
    c.fillStyle = 'rgba(0,0,0,0.18)'; G.ellipse(c, x + r * 0.08, y + r * 0.18, r, r * 0.92); c.fill();
    c.fillStyle = old ? '#b8b1a0' : '#e7e1d3';
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    c.strokeStyle = bad ? '#e8784a' : (old ? '#8f8878' : '#c9c1ae'); c.lineWidth = Math.max(1.5, r * 0.12);
    c.stroke();
    // water
    var wg = c.createRadialGradient(x - r * 0.2, y - r * 0.2, r * 0.1, x, y, r * 0.75);
    wg.addColorStop(0, '#d8f0ff'); wg.addColorStop(1, bad ? '#e8a080' : '#6fb2e4');
    c.fillStyle = wg; c.beginPath(); c.arc(x, y, r * 0.72, 0, 7); c.fill();
    // ripples
    var ph = (this.t * 0.8 + pseudo(cell)) % 1;
    c.strokeStyle = 'rgba(255,255,255,' + (0.6 * (1 - ph)) + ')'; c.lineWidth = 1;
    c.beginPath(); c.arc(x, y, r * 0.2 + r * 0.5 * ph, 0, 7); c.stroke();
    // little spout
    c.fillStyle = old ? '#a39b88' : '#d4cdbd';
    c.beginPath(); c.arc(x, y, r * 0.16, 0, 7); c.fill();
    if (old) {
      c.fillStyle = 'rgba(90,130,70,0.7)';
      c.beginPath(); c.arc(x - r * 0.7, y + r * 0.45, r * 0.18, 0, 7); c.fill();
      c.beginPath(); c.arc(x + r * 0.6, y - r * 0.6, r * 0.13, 0, 7); c.fill();
    }
    var rate = bloomT >= 0 ? 0.9 : 0.12;
    if (Math.random() < rate) {
      var jet = bloomT >= 0 ? 2.4 : 1;
      this.drops.push({ x: x, y: y - r * 0.2, vx: (Math.random() - 0.5) * r * 2.2, vy: -r * (3 + Math.random() * 2) * jet, life: 0.5 + 0.2 * jet });
    }
  };

  function drop(c, x, y, r) {
    c.beginPath();
    c.moveTo(x, y - r * 2);
    c.quadraticCurveTo(x + r * 1.3, y, x, y + r);
    c.quadraticCurveTo(x - r * 1.3, y, x, y - r * 2);
    c.fill();
  }

  function pseudo(n) { var x = Math.sin(n * 91.7 + 17.3) * 43758.5453; return x - Math.floor(x); }
  function easeBack(k) { var s = 1.7; k -= 1; return k * k * ((s + 1) * k + s) + 1; }

  // A small static drawing of an answer for the Book of Ninety-Two.
  function miniBoard(canvas, key, found) {
    var c = canvas.getContext('2d'), n = 8;
    var dpr = Math.min(3, root.devicePixelRatio || 1);
    var size = canvas.clientWidth || 72;
    canvas.width = size * dpr; canvas.height = size * dpr;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    var cs = size / n;
    for (var r = 0; r < n; r++) for (var col = 0; col < n; col++) {
      c.fillStyle = found ? rgb((r + col) % 2 ? LAWN_B : LAWN_A) : ((r + col) % 2 ? '#d9cfbb' : '#e5dcc9');
      c.fillRect(col * cs, r * cs, cs + 0.5, cs + 0.5);
    }
    if (!found) return;
    for (r = 0; r < n; r++) {
      var x = Number(key.charAt(r)) * cs + cs / 2, y = r * cs + cs / 2;
      c.fillStyle = '#e7e1d3'; c.beginPath(); c.arc(x, y, cs * 0.38, 0, 7); c.fill();
      c.fillStyle = '#6fb2e4'; c.beginPath(); c.arc(x, y, cs * 0.25, 0, 7); c.fill();
    }
  }

  root.QueensBoard = { Board: Board, miniBoard: miniBoard };
})(this);
