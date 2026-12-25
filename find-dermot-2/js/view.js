/* Find Dermot: Hide & Seek Party: a pannable, zoomable scene on a canvas (used by host and phones). */
(function (root) {
  'use strict';
  var R = root.PartyRules, D = root.PartyDraw;

  function SceneView(canvas, opts) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.opts = opts || {};
    this.scene = null; this.list = null; this.bg = null;
    this.cam = { scale: 1, x: 0, y: 0, min: 1, max: 6 };
    this.marks = []; this.bubbles = []; this.ring = null; this.ghost = null;
    this.dirty = true; this.lastDraw = 0; this.dim = 0;
    this.topInset = 0; this.bottomInset = 0;
    this.pointers = {}; this.drag = null; this.pinch = null;
    var self = this;
    if (!this.opts.noInput) this.bindInput();
    window.addEventListener('resize', function () { self.resize(); });
    this.resize();
    (function loop(now) { if (self.dead) return; self.frame(now); requestAnimationFrame(loop); })(performance.now());
  }
  var P = SceneView.prototype;

  P.setScene = function (scene) {
    this.scene = scene;
    this.list = D.buildDrawList(scene);
    var bg = document.createElement('canvas'), bs = 2;
    bg.width = scene.w * bs; bg.height = scene.h * bs;
    var b = bg.getContext('2d'); b.scale(bs, bs);
    D.drawBackground(b, scene);
    this.bg = bg;
    this.marks = []; this.bubbles = []; this.ring = null; this.ghost = null;
    this.resize(); this.reset();
  };
  // Rebuild the draw order after people were added or removed.
  P.refresh = function () { if (this.scene) this.list = D.buildDrawList(this.scene); this.dirty = true; };

  P.rect = function () { return this.canvas.getBoundingClientRect(); };
  P.resize = function () {
    var r = this.rect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.dpr = dpr; this.vw = r.width; this.vh = r.height;
    this.canvas.width = Math.max(1, Math.round(r.width * dpr)); this.canvas.height = Math.max(1, Math.round(r.height * dpr));
    var W = this.scene ? this.scene.w : R.DIMS.w, H = this.scene ? this.scene.h : R.DIMS.h;
    var avail = this.vh - this.topInset - this.bottomInset;
    // behind a card the crowd covers the whole screen; in play the whole scene must fit
    var full = /^(home|h-lobby|h-end|s-end|p-join|p-msg|p-place)$/.test(document.body.dataset.at || '');
    var fit = Math[full ? 'max' : 'min'](this.vw / W, avail / H);
    var c = this.cam, wasMin = c.scale <= c.min + 1e-6;
    c.min = fit; c.max = Math.max(fit * 7, 3);
    if (wasMin || c.scale < c.min) c.scale = c.min;
    if (full) { c.x = (W - this.vw / c.scale) / 2; c.y = (H - avail / c.scale) / 2; }
    this.clamp(); this.dirty = true;
  };
  P.setInsets = function (top, bottom) { this.topInset = top || 0; this.bottomInset = bottom || 0; this.resize(); };
  P.clamp = function () {
    var c = this.cam, W = this.scene ? this.scene.w : R.DIMS.w, H = this.scene ? this.scene.h : R.DIMS.h;
    var vw = this.vw / c.scale, vh = (this.vh - this.topInset - this.bottomInset) / c.scale;
    c.x = vw >= W ? (W - vw) / 2 : Math.max(0, Math.min(W - vw, c.x));
    c.y = vh >= H ? (H - vh) / 2 : Math.max(0, Math.min(H - vh, c.y));
  };
  P.toWorld = function (sx, sy) { return { x: this.cam.x + sx / this.cam.scale, y: this.cam.y + (sy - this.topInset) / this.cam.scale }; };
  P.toScreen = function (x, y) { return { x: (x - this.cam.x) * this.cam.scale, y: (y - this.cam.y) * this.cam.scale + this.topInset }; };
  P.zoomAt = function (sx, sy, f) {
    var w = this.toWorld(sx, sy), c = this.cam;
    c.scale = Math.max(c.min, Math.min(c.max, c.scale * f));
    c.x = w.x - sx / c.scale; c.y = w.y - (sy - this.topInset) / c.scale;
    this.clamp(); this.dirty = true;
  };
  P.zoomCenter = function (f) { this.zoomAt(this.vw / 2, this.topInset + (this.vh - this.topInset - this.bottomInset) / 2, f); };
  P.reset = function () { this.cam.scale = this.cam.min; this.cam.x = 0; this.cam.y = 0; this.resize(); };
  // Fill the screen's height (phones in portrait), centred.
  P.cover = function () {
    var W = this.scene.w, H = this.scene.h, avail = this.vh - this.topInset - this.bottomInset;
    var s = Math.max(this.cam.min, Math.min(this.cam.max, Math.max(this.vw / W, avail / H)));
    this.cam.scale = s; this.cam.x = (W - this.vw / s) / 2; this.cam.y = (H - avail / s) / 2;
    this.clamp(); this.dirty = true;
  };
  P.lookAt = function (x, y, zoom) {
    var c = this.cam;
    c.scale = Math.max(c.min, Math.min(c.max, c.min * zoom));
    c.x = x - this.vw / c.scale / 2;
    c.y = y - (this.vh - this.topInset - this.bottomInset) / c.scale / 2;
    this.clamp(); this.dirty = true;
  };

  P.bindInput = function () {
    var self = this, cv = this.canvas;
    function local(e) { var r = self.rect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    cv.addEventListener('pointerdown', function (e) {
      cv.setPointerCapture(e.pointerId);
      self.pointers[e.pointerId] = local(e);
      var ids = Object.keys(self.pointers);
      if (ids.length === 1) { var l = local(e); self.drag = { sx: l.x, sy: l.y, cx: self.cam.x, cy: self.cam.y, moved: false }; }
      else if (ids.length === 2) {
        var a = self.pointers[ids[0]], b = self.pointers[ids[1]];
        self.pinch = { dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, scale: self.cam.scale }; self.drag = null;
      }
    });
    cv.addEventListener('pointermove', function (e) {
      if (!self.pointers[e.pointerId]) return;
      var l = local(e); self.pointers[e.pointerId] = l;
      var ids = Object.keys(self.pointers);
      if (self.pinch && ids.length === 2) {
        var a = self.pointers[ids[0]], b = self.pointers[ids[1]];
        var target = self.pinch.scale * Math.hypot(a.x - b.x, a.y - b.y) / self.pinch.dist;
        self.zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, target / self.cam.scale);
      } else if (self.drag) {
        var dx = l.x - self.drag.sx, dy = l.y - self.drag.sy;
        if (Math.abs(dx) + Math.abs(dy) > 8) self.drag.moved = true;
        if (self.drag.moved) { self.cam.x = self.drag.cx - dx / self.cam.scale; self.cam.y = self.drag.cy - dy / self.cam.scale; self.clamp(); self.dirty = true; }
      }
    });
    function end(e) {
      var d = self.drag;
      delete self.pointers[e.pointerId];
      if (Object.keys(self.pointers).length < 2) self.pinch = null;
      if (!Object.keys(self.pointers).length) {
        self.drag = null;
        if (d && !d.moved && e.type === 'pointerup' && self.onTap) { var l = local(e), w = self.toWorld(l.x, l.y); self.onTap(w.x, w.y); }
      }
    }
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
    cv.addEventListener('wheel', function (e) { e.preventDefault(); var l = local(e); self.zoomAt(l.x, l.y, Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
  };

  P.mark = function (x, y) { this.marks.push({ x: x, y: y, t: performance.now() }); this.dirty = true; };
  P.say = function (x, y, text) { this.bubbles.push({ x: x, y: y, text: text, t: performance.now() }); this.dirty = true; };

  P.render = function (now) {
    var ctx = this.ctx, c = this.cam, t = now / 1000;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = '#24163f'; ctx.fillRect(0, 0, this.vw, this.vh);
    if (!this.scene) return;
    ctx.save();
    ctx.translate(0, this.topInset); ctx.scale(c.scale, c.scale); ctx.translate(-c.x, -c.y);
    ctx.drawImage(this.bg, 0, 0, this.scene.w, this.scene.h);
    var view = { x0: c.x, y0: c.y, x1: c.x + this.vw / c.scale, y1: c.y + this.vh / c.scale };
    D.drawScene(ctx, this.scene, this.list, t, view);
    var k = 1 / Math.sqrt(c.scale / c.min);

    if (this.ghost) {
      ctx.globalAlpha = 0.85 + 0.15 * Math.sin(t * 6);
      D.drawPerson(ctx, this.ghost, t);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#ffd45a'; ctx.lineWidth = 3 * k; ctx.setLineDash([6 * k, 4 * k]);
      ctx.beginPath(); ctx.arc(this.ghost.x, this.ghost.y - 24, 34, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    }
    this.marks = this.marks.filter(function (m) { return now - m.t < 1200; });
    this.marks.forEach(function (m) {
      var a = 1 - (now - m.t) / 1200, s = 8 * k;
      ctx.strokeStyle = 'rgba(220,40,40,' + a + ')'; ctx.lineWidth = 3 * k;
      ctx.beginPath(); ctx.moveTo(m.x - s, m.y - s); ctx.lineTo(m.x + s, m.y + s); ctx.moveTo(m.x + s, m.y - s); ctx.lineTo(m.x - s, m.y + s); ctx.stroke();
    });
    this.bubbles = this.bubbles.filter(function (b) { return now - b.t < 1600; });
    this.bubbles.forEach(function (b) {
      var a = Math.min(1, (1600 - (now - b.t)) / 300), fs = Math.max(9, 13 * k);
      ctx.font = 'bold ' + fs + 'px "Trebuchet MS", sans-serif';
      var w = ctx.measureText(b.text).width + fs, h = fs * 1.6, bx = b.x - w / 2, by = b.y - h - (now - b.t) / 200;
      ctx.globalAlpha = a; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#2a1a44'; ctx.lineWidth = 1.5 * k;
      ctx.beginPath(); ctx.moveTo(b.x - 4 * k, by + h); ctx.lineTo(b.x, by + h + 6 * k); ctx.lineTo(b.x + 4 * k, by + h);
      ctx.lineTo(bx + w, by + h); ctx.lineTo(bx + w, by); ctx.lineTo(bx, by); ctx.lineTo(bx, by + h); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2a1a44'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(b.text, b.x, by + h / 2);
      ctx.textBaseline = 'alphabetic'; ctx.globalAlpha = 1;
    });
    if (this.ring) {
      var r = 34 + Math.sin(t * 5) * 4;
      ctx.strokeStyle = this.ring.color || '#ffd45a'; ctx.lineWidth = 4 * k;
      ctx.beginPath(); ctx.arc(this.ring.x, this.ring.y - 24, r, 0, Math.PI * 2); ctx.stroke();
    }
    if (this.dim) { ctx.fillStyle = 'rgba(36,22,63,' + this.dim + ')'; ctx.fillRect(c.x - 10, c.y - 10, this.vw / c.scale + 20, this.vh / c.scale + 20); }
    ctx.restore();
  };
  P.frame = function (now) {
    var zoomedOut = this.cam.scale < this.cam.min * 1.8;
    var gap = this.opts.slow ? 120 : zoomedOut ? 80 : 33;
    if (this.dirty || now - this.lastDraw > gap) { this.render(now); this.dirty = false; this.lastDraw = now; }
  };

  // Draw one look as a portrait into a canvas.
  function portrait(canvas, look, dark) {
    D.drawPortrait(canvas, Object.assign({}, look, { dermot: true }), dark);
  }

  root.SceneView = SceneView;
  root.portrait = portrait;
})(typeof self !== 'undefined' ? self : this);
