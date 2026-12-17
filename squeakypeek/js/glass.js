/*
 * Squeaky Peek: the window on screen. Draws the facade, the room behind the glass,
 * the grime and all the cleaning effects (foam, drips, sparkles, streaks to polish,
 * pigeons, rain), and turns swipes into SP.wipe calls.
 * Used by the single-player game (game.js) and by party mode (party-host.js and
 * party-phone.js), so it holds no game flow of its own.
 *
 *   var view = new SPGlass(canvas, { input: true, onSeg: fn, ... });
 *   view.setState(S);  view.fit(width, height);  view.frame(dt);  // each animation frame
 */
(function (root) {
  'use strict';
  var SP = root.SP, SPDraw = root.SPDraw;
  var M = 0.07, MB = 0.17;                         // facade margin around the glass (glass units)
  var LW = SP.GW + 2 * M, LH = SP.GH + M + MB;     // canvas size in glass units
  var REGION_KEYS = SP.FEATURE_KEYS.concat(['story']);
  function region(k) { return k === 'story' ? SP.STORY_REGION : SP.REGIONS[k]; }
  function audio() { return root.SPAudio || null; }
  function noop() {}

  function cleanIn(win, rg) {
    var g = win.grime, n = 0, clean = 0;
    var x0 = Math.max(0, Math.floor(rg[0] / SP.CELL)), x1 = Math.min(SP.COLS - 1, Math.floor(rg[2] / SP.CELL));
    var y0 = Math.max(0, Math.floor(rg[1] / SP.CELL)), y1 = Math.min(SP.ROWS - 1, Math.floor(rg[3] / SP.CELL));
    for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) { n++; if (!g[y * SP.COLS + x]) clean++; }
    return n ? clean / n : 0;
  }

  function Glass(canvas, opts) {
    var self = this;
    this.c = canvas; this.ctx = canvas.getContext('2d');
    this.o = opts || {};
    this.u = 200; this.dpr = 1; this.S = null; this.win = null;
    this.clock = 0; this.revealT = -1; this.climb = 0; this.tip = null;
    this.ptr = { down: false, x: 0, y: 0, gx: 0, gy: 0, lastT: 0, speed: 0, angle: 0, dryWarned: false, path: [] };
    this.remote = null;                         // party host: where the cleaner's squeegee is
    this.small = document.createElement('canvas');
    this.small.width = SP.COLS; this.small.height = SP.ROWS;
    this.sctx = this.small.getContext('2d');
    this.smallImg = this.sctx.createImageData(SP.COLS, SP.ROWS);
    this.grimeC = document.createElement('canvas'); this.gctx = this.grimeC.getContext('2d');
    this.texC = document.createElement('canvas'); this.tctx = this.texC.getContext('2d');
    this.noise = [];
    for (var i = 0; i < SP.COLS * SP.ROWS; i++) this.noise.push(Math.random());
    this.rain = [];
    for (var j = 0; j < 70; j++) this.rain.push({ x: Math.random() * LW, y: Math.random() * LH, v: 1.6 + Math.random() * 0.8 });
    this.resetFx();
    if (this.o.input) this.bindInput();
    window.addEventListener('resize', function () { if (self.lastBox) self.fit(self.lastBox[0], self.lastBox[1]); });
  }

  Glass.LW = LW; Glass.LH = LH; Glass.M = M;
  var P = Glass.prototype;

  P.resetFx = function () {
    this.fx = { drops: [], foam: [], sparks: [], streaks: [], floaters: [], pigeons: [] };
    this.revealed = {}; this.lastVer = -1; this.tip = null; this.revealT = -1;
  };

  P.setState = function (S) {
    this.S = S;
    if (S && S.win !== this.win) { this.win = S.win; this.resetFx(); }
  };

  // New floor in a tower: the facade scrolls past as the gondola rises.
  P.climbUp = function () { this.climb = 1; };
  P.reveal = function () { this.revealT = 0; };

  // ------------------------------------------------------------ size

  P.fit = function (aw, ah) {
    this.lastBox = [aw, ah];
    this.u = Math.max(60, Math.min(aw / LW, ah / LH));
    this.dpr = Math.min(3, window.devicePixelRatio || 1);
    var u = this.u, d = this.dpr;
    this.c.style.width = Math.round(LW * u) + 'px';
    this.c.style.height = Math.round(LH * u) + 'px';
    this.c.width = Math.round(LW * u * d);
    this.c.height = Math.round(LH * u * d);
    this.grimeC.width = this.texC.width = Math.round(SP.GW * u * d);
    this.grimeC.height = this.texC.height = Math.round(SP.GH * u * d);
    this.buildTexture();
    this.lastVer = -1;
    return { w: LW * u, h: LH * u, glassBottom: (M + SP.GH) * u };
  };

  P.buildTexture = function () {
    var t = this.tctx, w = this.texC.width, h = this.texC.height, d = this.dpr;
    t.clearRect(0, 0, w, h);
    for (var i = 0; i < 70; i++) {          // swirly smudges like an old wipe, and rain specks
      t.strokeStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.22)' : 'rgba(90,90,80,.10)';
      t.lineWidth = 2 + Math.random() * 10 * d;
      var x = Math.random() * w, y = Math.random() * h, r = (20 + Math.random() * 80) * d, a = Math.random() * 6;
      t.beginPath(); t.arc(x, y, r, a, a + 1 + Math.random() * 2); t.stroke();
    }
    for (var j = 0; j < 260; j++) {
      t.fillStyle = Math.random() < 0.6 ? 'rgba(80,70,60,.25)' : 'rgba(255,255,255,.45)';
      t.beginPath(); t.arc(Math.random() * w, Math.random() * h, (0.6 + Math.random() * 2.4) * d, 0, 7); t.fill();
    }
  };

  P.night = function () { return !!(this.S && this.S.win && this.S.win.def && this.S.win.def.night); };

  P.renderGrime = function () {
    var g = this.S.win.grime, d = this.smallImg.data, night = this.night();
    for (var i = 0; i < g.length; i++) {
      var n = (this.noise[i] - 0.5) * 14, k = i * 4;
      if (g[i] === 0) { d[k + 3] = 0; continue; }
      if (g[i] >= 2) { d[k] = 132 + n; d[k + 1] = 100 + n; d[k + 2] = 70 + n; }
      else if (night) { d[k] = 104 + n; d[k + 1] = 112 + n; d[k + 2] = 146 + n; }
      else { d[k] = 222 + n; d[k + 1] = 230 + n; d[k + 2] = 234 + n; }
      d[k + 3] = 255;
    }
    this.sctx.putImageData(this.smallImg, 0, 0);
    var gc = this.gctx;
    gc.clearRect(0, 0, this.grimeC.width, this.grimeC.height);
    gc.imageSmoothingEnabled = true;
    gc.drawImage(this.small, 0, 0, this.grimeC.width, this.grimeC.height);
    gc.globalCompositeOperation = 'source-atop';
    gc.drawImage(this.texC, 0, 0);
    gc.globalCompositeOperation = 'source-over';
    this.lastVer = this.S.win.ver;
  };

  // ------------------------------------------------------------ effects

  P.floater = function (text, x, y, color) {
    this.fx.floaters.push({ text: text, x: Math.max(0.22, Math.min(SP.GW - 0.22, x)), y: Math.max(0.1, y), t: 0, color: color || '#fff' });
  };
  P.sparkle = function (x, y, n, gold) {
    for (var i = 0; i < (n || 10); i++) {
      var a = Math.random() * 6.3, v = 0.15 + Math.random() * 0.35;
      this.fx.sparks.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.6 + Math.random() * 0.5, gold: !!gold });
    }
  };

  // After the grime changed: a sparkle the first time each telling spot is clean.
  P.checkRegions = function () {
    if (this.o.regions === false) return;
    var w = this.S.win, self = this, fresh = 0;
    REGION_KEYS.forEach(function (k) {
      var c = cleanIn(w, region(k));
      if (!self.revealed[k] && c >= 0.8) {
        self.revealed[k] = true; fresh++;
        var rg = region(k);
        self.sparkle((rg[0] + rg[2]) / 2, (rg[1] + rg[3]) / 2, 14, true);
      } else if (self.revealed[k] && c < 0.5) self.revealed[k] = false;   // pigeons and rain undo it
    });
    if (fresh && audio()) audio().sparkle(Object.keys(this.revealed).filter(function (k) { return self.revealed[k]; }).length);
  };

  // Foam and drips along a wipe, and polishing any streak the blade passes over.
  P.wipeFx = function (x0, y0, x1, y1, cleared) {
    var rad = SP.bladeRadius(this.S), f = this.fx;
    var nx = -(y1 - y0), ny = x1 - x0, nl = Math.sqrt(nx * nx + ny * ny) || 1;
    nx /= nl; ny /= nl;
    for (var i = 0; i < 2; i++) {
      var side = i ? 1 : -1, k = Math.random();
      f.foam.push({ x: x0 + (x1 - x0) * k + nx * side * rad * (0.7 + Math.random() * 0.3), y: y0 + (y1 - y0) * k + ny * side * rad * (0.7 + Math.random() * 0.3),
        r: 0.006 + Math.random() * 0.012, life: 0.7 + Math.random() * 0.6 });
    }
    if (cleared && Math.random() < 0.5) f.drops.push({ x: x1 + (Math.random() - 0.5) * rad, y: y1, vy: 0, life: 1.4 });
    var polished = 0;
    f.streaks.forEach(function (s) {
      s.pts.forEach(function (p) {
        if (p.dead) return;
        var dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1e-9;
        var t = Math.max(0, Math.min(1, ((p.x - x0) * dx + (p.y - y0) * dy) / l2));
        var ex = x0 + dx * t - p.x, ey = y0 + dy * t - p.y;
        if (ex * ex + ey * ey < rad * rad) { p.dead = true; polished++; }
      });
    });
    if (polished) {
      this.sparkle(x1, y1, Math.min(8, polished), false);
      if (audio() && Math.random() < 0.5) audio().shine();
    }
  };

  // A finished swipe leaves faint water streaks along both edges, to polish off later.
  P.leaveStreaks = function (path) {
    if (path.length < 3) return;
    var rad = SP.bladeRadius(this.S);
    for (var side = -1; side <= 1; side += 2) {
      var pts = [];
      for (var i = 0; i < path.length; i++) {
        var a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)];
        var nx = -(b.y - a.y), ny = b.x - a.x, nl = Math.sqrt(nx * nx + ny * ny) || 1;
        pts.push({ x: path[i].x + nx / nl * side * rad * 0.9, y: path[i].y + ny / nl * side * rad * 0.9 });
      }
      this.fx.streaks.push({ pts: pts });
    }
    if (this.fx.streaks.length > 16) this.fx.streaks.splice(0, this.fx.streaks.length - 16);
  };

  // Events from the rules (pigeons, rival). The screen also gets them back to show toasts.
  P.takeEvents = function () {
    var w = this.S && this.S.win;
    if (!w || !w.events.length) return [];
    var ev = w.events.splice(0, w.events.length), self = this;
    ev.forEach(function (e) {
      if (e.type === 'pigeon') {
        self.fx.pigeons.push({ t: 0, x: e.x, y: e.y });
        self.floater('Splat!', e.x, e.y, '#ffe0b2');
        for (var i = 0; i < 8; i++) self.fx.drops.push({ x: e.x + (Math.random() - 0.5) * 0.08, y: e.y + Math.random() * 0.04, vy: 0.1, life: 1, mud: true });
        if (audio()) audio().splat();
      }
    });
    return ev;
  };

  // Party host: the cleaner's swipes arrive over the network.
  P.remoteSeg = function (x0, y0, x1, y1, cleared) {
    this.remote = { x: x1, y: y1, a: Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2, t: 0.35 };
    this.wipeFx(x0, y0, x1, y1, cleared);
    this.checkRegions();
  };

  // ------------------------------------------------------------ drawing

  P.drawFacade = function () {
    var g = this.ctx, u = this.u, W = LW * u, H = LH * u, night = this.night(), def = this.S.win.def || {};
    if (def.tower !== undefined) {                       // a glassy skyscraper
      g.fillStyle = night ? '#1f2a48' : '#5d7fa3';
      g.fillRect(0, 0, W, H);
      var ph = 0.34 * u, pw = 0.29 * u, shift = (this.climb * 2.2 * u) % ph;
      g.fillStyle = night ? 'rgba(255,230,150,.10)' : 'rgba(255,255,255,.12)';
      for (var y = -ph + shift; y < H; y += ph) for (var x = -pw / 2; x < W; x += pw) g.fillRect(x + 3, y + 3, pw - 6, ph - 6);
      g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2;                // gondola ropes
      g.beginPath(); g.moveTo(0.02 * u, 0); g.lineTo(0.02 * u, H); g.moveTo(W - 0.02 * u, 0); g.lineTo(W - 0.02 * u, H); g.stroke();
      return;
    }
    g.fillStyle = night ? '#3b3155' : '#c8735a';
    g.fillRect(0, 0, W, H);
    g.fillStyle = night ? 'rgba(0,0,0,.18)' : 'rgba(120,50,30,.22)';
    var bh = 0.06 * u, bw = 0.16 * u;
    for (var row = 0, yy = 0; yy < H; row++, yy += bh) {
      for (var xx = (row % 2) * bw / 2 - bw; xx < W; xx += bw) { g.fillRect(xx + 1, yy + bh - 2, bw - 2, 2); g.fillRect(xx, yy, 2, bh); }
    }
  };

  P.drawFrame = function () {
    var g = this.ctx, u = this.u, night = this.night(), def = this.S.win.def || {};
    var x = M * u, y = M * u, w = SP.GW * u, h = SP.GH * u, f = 0.035 * u;
    g.fillStyle = def.boss ? '#e8c25a' : night ? '#d8d4e8' : '#fbf7ef';
    g.fillRect(x - f, y - f, w + 2 * f, f);
    g.fillRect(x - f, y + h, w + 2 * f, f);
    g.fillRect(x - f, y, f, h);
    g.fillRect(x + w, y, f, h);
    if (def.tower !== undefined) {                       // the gondola you stand on
      var gy = y + h + 1.3 * f;
      g.fillStyle = '#ffb300'; g.fillRect(x - 2 * f, gy, w + 4 * f, 0.05 * u);
      g.fillStyle = '#5d4037';
      for (var i = 0; i < 9; i++) g.fillRect(x - 2 * f + i * (w + 4 * f) / 8 - 2, gy + 0.05 * u, 4, 0.06 * u);
      g.fillRect(x - 2 * f, gy + 0.1 * u, w + 4 * f, 0.018 * u);
      g.fillStyle = '#fff'; g.font = 'bold ' + Math.round(0.045 * u) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(def.boss ? '★ PENTHOUSE ★' : (def.name || '').toUpperCase(), x + w / 2, gy + 0.026 * u);
      return;
    }
    g.fillStyle = night ? '#a9a3c2' : '#e8e0d0';           // outside sill and flower box
    g.fillRect(x - 2 * f, y + h + f, w + 4 * f, f * 0.9);
    var by = y + h + 1.9 * f, bhh = (MB - 0.1) * u;
    g.fillStyle = night ? '#5a4a3a' : '#8c5a35';
    g.fillRect(x + 0.06 * u, by, w - 0.12 * u, bhh);
    var cols = ['#ff6f91', '#ffc75f', '#f9f871', '#ff9671', '#d65db1'];
    for (var k = 0; k < 9; k++) {
      var fx = x + 0.1 * u + k * (w - 0.2 * u) / 8, fy = by - 0.015 * u;
      g.fillStyle = '#4caf50'; g.beginPath(); g.arc(fx, fy + 0.01 * u, 0.025 * u, 0, 7); g.fill();
      g.fillStyle = cols[k % cols.length]; g.beginPath(); g.arc(fx, fy - 0.01 * u, 0.018 * u, 0, 7); g.fill();
    }
  };

  P.drawSqueegee = function (x, y, angle) {
    var g = this.ctx, r = SP.bladeRadius(this.S) * this.u;
    g.save(); g.translate(x, y); g.rotate(angle || 0);
    g.fillStyle = '#2b2b2b'; g.fillRect(-r, -4, 2 * r, 8);
    g.fillStyle = '#f2c14e'; g.fillRect(-r * 0.9, -12, r * 1.8, 9);
    g.fillStyle = '#e4572e'; g.fillRect(-5, -12 - r * 0.9, 10, r * 0.9);
    g.restore();
  };

  P.drawPigeon = function (px, py, flap) {
    var g = this.ctx, u = this.u, s = 0.05 * u;
    g.save(); g.translate(px, py);
    g.fillStyle = '#8e9aa6'; g.beginPath(); g.ellipse(0, 0, s, s * 0.6, 0, 0, 7); g.fill();
    g.fillStyle = '#6b7785'; g.beginPath(); g.arc(s * 0.9, -s * 0.4, s * 0.45, 0, 7); g.fill();
    g.fillStyle = '#4caf50'; g.fillRect(s * 0.5, -s * 0.1, s * 0.4, s * 0.15);
    g.fillStyle = '#f4a261'; g.beginPath(); g.moveTo(s * 1.3, -s * 0.45); g.lineTo(s * 1.6, -s * 0.35); g.lineTo(s * 1.3, -s * 0.25); g.fill();
    g.fillStyle = '#000'; g.beginPath(); g.arc(s * 1.0, -s * 0.5, s * 0.08, 0, 7); g.fill();
    g.fillStyle = '#a7b3bf';
    g.beginPath(); g.moveTo(-s * 0.3, -s * 0.2); g.lineTo(s * 0.2, -s * 0.2); g.lineTo(-s * 0.1, -s * 0.2 - s * 1.1 * flap); g.fill();
    g.restore();
  };

  P.draw = function () {
    var S = this.S;
    if (!S || !S.win) return;
    var g = this.ctx, u = this.u, w = S.win, f = this.fx, night = this.night();
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.drawFacade();
    var gx = M * u, gy = M * u;
    g.save();
    g.translate(gx, gy);
    var wave = this.revealT >= 0 && this.o.waveOnReveal !== false ? Math.min(1, Math.max(0, (this.revealT - 0.3) / 0.4)) : 0;
    if (this.o.backdrop) this.o.backdrop(g, u, this);    // Squeaky Peek Party (/peekparty/): a player's own photo
    else SPDraw.drawRoom(g, w.cards[w.answer].look, u, { t: this.clock, night: night, wave: wave, story: SP.STORIES[w.story].id });
    if (w.ver !== this.lastVer) this.renderGrime();
    var fade = this.revealT >= 0 ? Math.max(0, 1 - this.revealT / 0.7) : 1;
    if (fade > 0) {
      g.globalAlpha = fade;
      g.drawImage(this.grimeC, 0, 0, SP.GW * u, SP.GH * u);
      // water streaks left by earlier swipes
      g.strokeStyle = night ? 'rgba(200,210,255,.35)' : 'rgba(255,255,255,.55)';
      g.lineWidth = Math.max(1.5, 0.006 * u); g.lineCap = 'round';
      f.streaks.forEach(function (s) {
        g.beginPath();
        var on = false;
        s.pts.forEach(function (p) {
          if (p.dead) { on = false; return; }
          if (on) g.lineTo(p.x * u, p.y * u); else g.moveTo(p.x * u, p.y * u);
          on = true;
        });
        g.stroke();
      });
      g.globalAlpha = 1;
    }
    // glass sheen
    g.fillStyle = 'rgba(255,255,255,.10)';
    g.beginPath(); g.moveTo(0.1 * u, 0); g.lineTo(0.35 * u, 0); g.lineTo(0, 0.45 * u); g.lineTo(0, 0.2 * u); g.fill();
    // nosy neighbour tip
    if (this.tip && this.tip.t > 0) {
      var rg = region(this.tip.key), p = 0.5 + 0.5 * Math.sin(this.clock * 8);
      g.strokeStyle = 'rgba(255,200,40,' + (0.5 + 0.5 * p) + ')';
      g.lineWidth = 3; g.setLineDash([8, 6]);
      g.strokeRect(rg[0] * u, rg[1] * u, (rg[2] - rg[0]) * u, (rg[3] - rg[1]) * u);
      g.setLineDash([]);
    }
    // foam
    f.foam.forEach(function (b) {
      g.globalAlpha = Math.min(1, b.life * 1.5) * 0.85;
      g.fillStyle = '#fff'; g.beginPath(); g.arc(b.x * u, b.y * u, b.r * u, 0, 7); g.fill();
      g.strokeStyle = 'rgba(150,200,230,.8)'; g.lineWidth = 1; g.stroke();
    });
    g.globalAlpha = 1;
    // drips
    f.drops.forEach(function (d) {
      g.fillStyle = d.mud ? 'rgba(120,85,50,' + Math.min(1, d.life) * 0.9 + ')' : 'rgba(200,235,255,' + Math.min(1, d.life) * 0.8 + ')';
      g.beginPath(); g.ellipse(d.x * u, d.y * u, 2.2, 3.4, 0, 0, 7); g.fill();
    });
    // sparkles
    f.sparks.forEach(function (s) {
      var r = (s.gold ? 0.016 : 0.01) * u * Math.min(1, s.life * 2);
      g.fillStyle = s.gold ? '#fff3b0' : '#ffffff';
      g.beginPath();
      g.moveTo(s.x * u, s.y * u - r); g.lineTo(s.x * u + r * 0.3, s.y * u - r * 0.3); g.lineTo(s.x * u + r, s.y * u);
      g.lineTo(s.x * u + r * 0.3, s.y * u + r * 0.3); g.lineTo(s.x * u, s.y * u + r); g.lineTo(s.x * u - r * 0.3, s.y * u + r * 0.3);
      g.lineTo(s.x * u - r, s.y * u); g.lineTo(s.x * u - r * 0.3, s.y * u - r * 0.3); g.closePath(); g.fill();
    });
    g.restore();
    this.drawFrame();
    // rain over everything
    if (w.rain && this.revealT < 0) {
      g.strokeStyle = 'rgba(200,225,255,.55)'; g.lineWidth = 1.2;
      g.beginPath();
      this.rain.forEach(function (r) { g.moveTo(r.x * u, r.y * u); g.lineTo((r.x - 0.012) * u, (r.y + 0.05) * u); });
      g.stroke();
    }
    // pigeons flying past
    var self = this;
    f.pigeons.forEach(function (pg) {
      var k = pg.t / 1.6, px = (-0.15 + k * (LW + 0.3)) * u, py = (M + pg.y - 0.25 + Math.sin(k * 3.1) * -0.12) * u;
      self.drawPigeon(px, py, Math.abs(Math.sin(pg.t * 18)));
    });
    // floating labels
    f.floaters.forEach(function (fl) {
      g.globalAlpha = Math.max(0, 1 - fl.t / 1.2);
      g.font = 'bold ' + Math.round(0.06 * u) + 'px "Trebuchet MS", sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.45)';
      var fx = (M + fl.x) * u, fy = (M + fl.y - fl.t * 0.12) * u;
      g.strokeText(fl.text, fx, fy); g.fillStyle = fl.color; g.fillText(fl.text, fx, fy);
    });
    g.globalAlpha = 1;
    if (this.ptr.down && w.swiping) this.drawSqueegee(this.ptr.x, this.ptr.y, this.ptr.angle);
    else if (this.remote && this.remote.t > 0) this.drawSqueegee((M + this.remote.x) * u, (M + this.remote.y) * u, this.remote.a);
  };

  P.frame = function (dt) {
    this.clock += dt;
    var f = this.fx;
    if (this.revealT >= 0) this.revealT += dt;
    if (this.climb > 0) this.climb = Math.max(0, this.climb - dt * 0.8);
    if (this.tip) this.tip.t -= dt;
    if (this.remote) this.remote.t -= dt;
    f.drops.forEach(function (d) { d.vy += dt * 0.5; d.y += d.vy * dt; d.life -= dt; });
    f.drops = f.drops.filter(function (d) { return d.life > 0 && d.y < SP.GH; });
    f.foam.forEach(function (b) { b.life -= dt; b.y += dt * 0.01; });
    f.foam = f.foam.filter(function (b) { return b.life > 0; });
    if (f.foam.length > 220) f.foam.splice(0, f.foam.length - 220);
    f.sparks.forEach(function (s) { s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 0.92; s.vy *= 0.92; s.life -= dt; });
    f.sparks = f.sparks.filter(function (s) { return s.life > 0; });
    f.floaters.forEach(function (fl) { fl.t += dt; });
    f.floaters = f.floaters.filter(function (fl) { return fl.t < 1.2; });
    f.pigeons.forEach(function (p) { p.t += dt; });
    f.pigeons = f.pigeons.filter(function (p) { return p.t < 1.6; });
    this.rain.forEach(function (r) { r.y += r.v * dt; r.x -= r.v * dt * 0.25; if (r.y > LH) { r.y = -0.05; r.x = Math.random() * (LW + 0.2); } });
    this.draw();
  };

  // ------------------------------------------------------------ input

  P.toGlass = function (e) {
    var r = this.c.getBoundingClientRect();
    var px = e.clientX - r.left, py = e.clientY - r.top;
    return { px: px, py: py, x: px / this.u - M, y: py / this.u - M };
  };

  P.bindInput = function () {
    var self = this, c = this.c, o = this.o, ptr = this.ptr;
    c.style.touchAction = 'none';
    c.addEventListener('pointerdown', function (e) {
      if (audio()) audio().unlock();
      if (!self.S || !self.S.win || self.S.win.done || (o.canSwipe && !o.canSwipe())) return;
      e.preventDefault();
      var p = self.toGlass(e);
      if (!SP.beginSwipe(self.S)) { (o.onBlocked || noop)(); return; }
      try { c.setPointerCapture(e.pointerId); } catch (err) { /* old browsers */ }
      ptr.down = true; ptr.x = p.px; ptr.y = p.py; ptr.gx = p.x; ptr.gy = p.y;
      ptr.lastT = performance.now(); ptr.speed = 0; ptr.dryWarned = false; ptr.angle = 0;
      ptr.path = [{ x: p.x, y: p.y }];
      (o.onSwipeStart || noop)();
      // a tap clears a little spot too
      var cl = SP.wipe(self.S, p.x, p.y, p.x + 0.001, p.y);
      (o.onSeg || noop)(p.x, p.y, p.x + 0.001, p.y);
      if (cl) self.checkRegions();
      if (audio()) audio().squeakStart();
    });
    c.addEventListener('pointermove', function (e) {
      if (!ptr.down) return;
      e.preventDefault();
      var p = self.toGlass(e), now = performance.now();
      var dx = p.x - ptr.gx, dy = p.y - ptr.gy, dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 0.004) return;
      var w = self.S.win, had = w.swipeLeft;
      var cleared = SP.wipe(self.S, ptr.gx, ptr.gy, p.x, p.y);
      (o.onSeg || noop)(ptr.gx, ptr.gy, p.x, p.y);
      if (had > 0) {
        self.wipeFx(ptr.gx, ptr.gy, p.x, p.y, cleared);
        ptr.path.push({ x: p.x, y: p.y });
      }
      if (cleared) self.checkRegions();
      var dt = Math.max(1, now - ptr.lastT) / 1000;
      ptr.speed = ptr.speed * 0.6 + (dist / dt) * 0.4;
      ptr.angle = Math.atan2(dy, dx) + Math.PI / 2;
      ptr.lastT = now; ptr.x = p.px; ptr.y = p.py; ptr.gx = p.x; ptr.gy = p.y;
      if (audio()) audio().squeakSpeed(w.swipeLeft > 0 ? ptr.speed : 0);
      if (had > 0 && w.swipeLeft <= 0 && !ptr.dryWarned) {
        ptr.dryWarned = true;
        if (audio()) { audio().squeakStop(); audio().dry(); }
        (o.onDry || noop)();
      }
    });
    function up() { self.release(); }
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', up);
  };

  // Lift the squeegee (also called by the game when you guess mid-swipe).
  P.release = function () {
    var ptr = this.ptr;
    if (!ptr.down) return null;
    ptr.down = false;
    if (audio()) audio().squeakStop();
    var res = this.S && this.S.win ? SP.endSwipe(this.S) : null;
    this.leaveStreaks(ptr.path);
    if (res && res.good && res.combo >= 2) {
      this.floater('Combo ×' + res.combo + '!', ptr.gx, ptr.gy, '#ffe066');
      if (audio()) audio().combo(res.combo);
    } else if (res && res.good) {
      this.floater('Smooth!', ptr.gx, ptr.gy, '#c8f7ff');
    }
    (this.o.onSwipeEnd || noop)(res);
    return res;
  };

  root.SPGlass = Glass;
})(this);
