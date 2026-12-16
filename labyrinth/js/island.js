/*
 * The Labyrinth of Daedalus: Crete, drawn on a canvas. The sky follows your
 * own clock, the labyrinth on the hill mends as you open rooms, and every
 * olive tree and building you pay for appears in its place.
 */
(function (root) {
  'use strict';

  var D = root.LabyrinthDraw;
  var VW = 360, VH = 240;

  var TREE_SPOTS = [[118, 150], [134, 140], [102, 160], [228, 146], [244, 156], [140, 166], [260, 146], [86, 172], [212, 168], [150, 182], [272, 162], [196, 186]];

  function Island(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.stars = [];
    for (var i = 0; i < 60; i++) this.stars.push([Math.random() * VW, Math.random() * 100, Math.random() * 1.2 + 0.3, Math.random() * 6]);
    this.goats = [0, 1, 2].map(function (k) { return { x: 112 + k * 14, dir: k % 2 ? 1 : -1 }; });
  }

  Island.prototype.resize = function () {
    var c = this.canvas, r = c.getBoundingClientRect(), dpr = Math.min(2.5, root.devicePixelRatio || 1);
    var w = Math.max(100, Math.round(r.width)), h = Math.max(60, Math.round(r.height));
    if (c.width !== Math.round(w * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    this.scale = (w * dpr) / VW;
  };

  /* 0 = deep night, 1 = full day, from the local hour. */
  function daylight(d) {
    var h = d.getHours() + d.getMinutes() / 60;
    if (h < 5 || h >= 21) return 0;
    if (h < 8) return (h - 5) / 3;
    if (h >= 18) return 1 - (h - 18) / 3;
    return 1;
  }

  function mix(a, b, t) {
    return 'rgb(' + [0, 1, 2].map(function (i) { return Math.round(a[i] + (b[i] - a[i]) * t); }).join(',') + ')';
  }

  Island.prototype.draw = function (now, s, info) {
    var ctx = this.ctx;
    if (!this.scale) this.resize();
    ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    var day = info.daylight != null ? info.daylight : daylight(new Date());
    var night = 1 - day, t = now / 1000;

    // sky
    var sky = ctx.createLinearGradient(0, 0, 0, 120);
    sky.addColorStop(0, mix([24, 28, 62], [120, 178, 224], day));
    sky.addColorStop(1, mix([70, 62, 110], [250, 214, 170], day));
    ctx.fillStyle = sky; ctx.fillRect(0, 0, VW, 120);
    if (night > 0.2) {
      this.stars.forEach(function (st) {
        ctx.globalAlpha = (night - 0.2) * (0.5 + 0.5 * Math.sin(t * 1.5 + st[3]));
        ctx.fillStyle = '#fff'; ctx.fillRect(st[0], st[1], st[2], st[2]);
      });
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(255, 246, 214,' + night.toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(300, 30, 11, 0, 7); ctx.fill();
      ctx.fillStyle = mix([24, 28, 62], [120, 178, 224], day);
      ctx.beginPath(); ctx.arc(305, 27, 10, 0, 7); ctx.fill();
    }
    if (day > 0.1) {
      ctx.fillStyle = 'rgba(255, 236, 170,' + day.toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(64, 34 + (1 - day) * 50, 12, 0, 7); ctx.fill();
    }
    // far mountains
    ctx.fillStyle = mix([46, 46, 86], [150, 170, 190], day);
    ctx.beginPath(); ctx.moveTo(0, 112); ctx.lineTo(50, 92); ctx.lineTo(90, 104); ctx.lineTo(140, 86); ctx.lineTo(200, 104); ctx.lineTo(250, 90); ctx.lineTo(320, 106); ctx.lineTo(360, 96); ctx.lineTo(360, 120); ctx.lineTo(0, 120); ctx.fill();

    // sea
    var sea = ctx.createLinearGradient(0, 110, 0, VH);
    sea.addColorStop(0, mix([34, 52, 96], [70, 140, 190], day));
    sea.addColorStop(1, mix([18, 26, 54], [32, 92, 150], day));
    ctx.fillStyle = sea; ctx.fillRect(0, 110, VW, VH - 110);
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1;
    for (var w = 0; w < 7; w++) {
      var wy = 122 + w * 17, ph = t * 0.6 + w;
      ctx.beginPath();
      for (var x = 0; x <= VW; x += 12) ctx.lineTo(x, wy + Math.sin(x / 22 + ph) * 1.5);
      ctx.stroke();
    }
    if (night > 0.3) { // moon path
      ctx.fillStyle = 'rgba(255, 240, 200,' + (0.12 * night).toFixed(2) + ')';
      for (var k = 0; k < 8; k++) ctx.fillRect(285 + Math.sin(t + k) * 6, 120 + k * 13, 30 - k * 2, 2);
    }

    // the island
    ctx.fillStyle = mix([150, 120, 80], [228, 200, 140], day); // beach
    blob(ctx, [[22, 214], [40, 150], [100, 118], [180, 100], [262, 112], [326, 146], [346, 206], [300, 226], [180, 232], [70, 230]]);
    ctx.fillStyle = mix([60, 72, 48], [138, 154, 84], day); // grass
    blob(ctx, [[40, 206], [56, 152], [108, 124], [180, 108], [256, 120], [316, 152], [328, 200], [290, 216], [180, 222], [80, 220]]);
    ctx.fillStyle = mix([70, 80, 54], [160, 170, 96], day);
    blob(ctx, [[130, 136], [180, 112], [236, 128], [214, 140], [150, 146]]);

    var lit = night > 0.35;
    this.drawLabyrinth(ctx, 180, 122, info.progress, lit, t);

    var B = s.built;
    if (B.garden) this.garden(ctx, 182, 154, t, info.asterion);
    if (B.vineyard) this.vineyard(ctx, 212, 120);
    if (B.theatre) this.theatre(ctx, 168, 204, lit);
    if (B.well) this.well(ctx, 92, 190);
    if (B.workshop) this.house(ctx, 62, 168, '#b65a32', lit, 'bench');
    if (B.loom) this.house(ctx, 252, 186, '#3f6fa0', lit, 'loom');
    if (B.press) this.press(ctx, 222, 200, t);
    if (B.hives) this.hives(ctx, 300, 188, t);
    if (B.feathers) this.house(ctx, 290, 150, '#e6dccb', lit, 'doves', t);
    if (B.lighthouse) this.lighthouse(ctx, 336, 176, night, t);
    if (B.harbour) this.harbour(ctx, 30, 212, t, info.boatHome);
    for (var i = 0; i < s.trees; i++) this.tree(ctx, TREE_SPOTS[i][0], TREE_SPOTS[i][1], t + i);
    if (B.goats) this.goatsDraw(ctx, t);
    if (info.owl) this.owl(ctx, 150, 98, t);
    if (night > 0.3) { // fireflies
      for (var f = 0; f < 10; f++) {
        var fx = 60 + (f * 37 % 240) + Math.sin(t * 0.7 + f) * 8, fy = 140 + (f * 23 % 70) + Math.cos(t * 0.9 + f * 2) * 5;
        ctx.fillStyle = 'rgba(255, 240, 150,' + (0.4 + 0.4 * Math.sin(t * 3 + f)).toFixed(2) + ')';
        ctx.beginPath(); ctx.arc(fx, fy, 1.1, 0, 7); ctx.fill();
      }
    }
  };

  function blob(ctx, pts) {
    ctx.beginPath();
    var n = pts.length;
    ctx.moveTo((pts[0][0] + pts[n - 1][0]) / 2, (pts[0][1] + pts[n - 1][1]) / 2);
    for (var i = 0; i < n; i++) {
      var a = pts[i], b = pts[(i + 1) % n];
      ctx.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    }
    ctx.fill();
  }

  /* The labyrinth on the hill: rings of wall come back with every room opened. */
  Island.prototype.drawLabyrinth = function (ctx, cx, cy, progress, lit, t) {
    var rings = [[34, 16], [25, 11.5], [16, 7], [8, 3]];
    var segs = [];
    rings.forEach(function (r, ri) {
      for (var k = 0; k < 8; k++) {
        if ((k + ri * 3) % 8 === 0) continue; // a doorway in each ring
        segs.push([r[0], r[1], k]);
      }
    });
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath(); ctx.ellipse(cx, cy + 2, 38, 18, 0, 0, 7); ctx.fill();
    var shown = Math.round(segs.length * Math.max(0.12, progress));
    segs.forEach(function (sg, i) {
      var done = i < shown, a0 = sg[2] * Math.PI / 4, a1 = a0 + Math.PI / 4;
      ctx.strokeStyle = done ? '#efe2c4' : 'rgba(200, 180, 140, 0.35)';
      ctx.lineWidth = done ? 2.6 : 1.4;
      ctx.beginPath(); ctx.ellipse(cx, cy, sg[0], sg[1], 0, a0 + 0.05, a1 - 0.05); ctx.stroke();
    });
    // a lamp at the heart once it is reached
    if (progress >= 1 || lit) {
      ctx.fillStyle = 'rgba(255, 200, 100,' + (0.5 + 0.3 * Math.sin(t * 2)).toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(cx, cy, progress >= 1 ? 3.5 : 2, 0, 7); ctx.fill();
    }
  };

  Island.prototype.tree = function (ctx, x, y, t) {
    ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(x, y + 1, 7, 2, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#6b4a2e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - 2, y - 5, x + 1, y - 9); ctx.stroke();
    var sway = Math.sin(t * 0.8) * 0.6;
    ctx.fillStyle = '#7d8f4e';
    ctx.beginPath(); ctx.arc(x - 4 + sway, y - 11, 5, 0, 7); ctx.arc(x + 4 + sway, y - 11, 5, 0, 7); ctx.arc(x + sway, y - 15, 5.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#9fb06a'; ctx.beginPath(); ctx.arc(x - 1 + sway, y - 16, 2.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#3d4a22';
    ctx.beginPath(); ctx.arc(x - 3 + sway, y - 10, 0.9, 0, 7); ctx.arc(x + 3 + sway, y - 13, 0.9, 0, 7); ctx.fill();
  };

  Island.prototype.house = function (ctx, x, y, accent, lit, kind, t) {
    ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(x - 10, y, 22, 2);
    ctx.fillStyle = '#f5efe2'; ctx.fillRect(x - 10, y - 14, 20, 14);
    ctx.fillStyle = '#e4dccb'; ctx.fillRect(x - 10, y - 16, 20, 3);
    ctx.fillStyle = accent; ctx.fillRect(x - 3, y - 8, 6, 8);
    ctx.fillStyle = lit ? '#ffd27a' : '#3f6fa0';
    ctx.fillRect(x - 8, y - 11, 3, 3); ctx.fillRect(x + 5, y - 11, 3, 3);
    if (kind === 'bench') { ctx.fillStyle = '#8a5a3a'; ctx.fillRect(x + 11, y - 4, 8, 2); ctx.fillRect(x + 12, y - 2, 1, 2); ctx.fillRect(x + 17, y - 2, 1, 2); }
    if (kind === 'loom') { ctx.strokeStyle = '#8a5a3a'; ctx.lineWidth = 1; ctx.strokeRect(x + 12, y - 9, 6, 9); ctx.strokeStyle = '#d8343a'; ctx.beginPath(); ctx.moveTo(x + 13, y - 8); ctx.lineTo(x + 13, y - 1); ctx.moveTo(x + 15, y - 8); ctx.lineTo(x + 15, y - 1); ctx.stroke(); }
    if (kind === 'doves') {
      ctx.fillStyle = '#fff';
      for (var k = 0; k < 3; k++) {
        var dx = x - 6 + k * 8 + Math.sin(t * 1.3 + k) * 3, dy = y - 24 - k * 2 + Math.cos(t * 2 + k) * 2;
        ctx.beginPath(); ctx.moveTo(dx - 3, dy); ctx.quadraticCurveTo(dx, dy - 2 - Math.sin(t * 8 + k) * 1.5, dx + 3, dy); ctx.quadraticCurveTo(dx, dy + 1, dx - 3, dy); ctx.fill();
      }
    }
  };

  Island.prototype.well = function (ctx, x, y) {
    ctx.fillStyle = '#b9a58a'; ctx.beginPath(); ctx.ellipse(x, y - 2, 6, 3, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#2f5d8a'; ctx.beginPath(); ctx.ellipse(x, y - 3, 4, 1.8, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#6b4a2e'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x - 5, y - 2); ctx.lineTo(x - 5, y - 11); ctx.lineTo(x + 5, y - 11); ctx.lineTo(x + 5, y - 2); ctx.stroke();
    ctx.fillStyle = '#b65a32'; ctx.beginPath(); ctx.moveTo(x - 7, y - 11); ctx.lineTo(x, y - 15); ctx.lineTo(x + 7, y - 11); ctx.fill();
  };

  Island.prototype.press = function (ctx, x, y, t) {
    ctx.fillStyle = '#a89a86'; ctx.beginPath(); ctx.ellipse(x, y - 2, 9, 4, 0, 0, 7); ctx.fill();
    var a = t * 0.8;
    ctx.fillStyle = '#cfc3ae'; ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * 4, y - 5, 3, 4.5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#6e7f3a'; ctx.beginPath(); ctx.arc(x + 10, y - 2, 2.4, 0, 7); ctx.fill();
    ctx.fillStyle = '#b65a32'; ctx.fillRect(x - 13, y - 6, 3, 6);
  };

  Island.prototype.hives = function (ctx, x, y, t) {
    for (var k = 0; k < 3; k++) {
      var hx = x + k * 8 - 8;
      ctx.fillStyle = '#e6b04a'; ctx.beginPath(); ctx.arc(hx, y - 3, 3.6, Math.PI, 0); ctx.fill();
      ctx.fillRect(hx - 3.6, y - 3, 7.2, 3);
      ctx.strokeStyle = '#b07d26'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(hx - 3, y - 2); ctx.lineTo(hx + 3, y - 2); ctx.stroke();
    }
    ctx.fillStyle = '#2b1a12';
    for (var b = 0; b < 4; b++) { ctx.beginPath(); ctx.arc(x + Math.sin(t * 2 + b * 2) * 12, y - 10 + Math.cos(t * 3 + b) * 4, 0.8, 0, 7); ctx.fill(); }
  };

  Island.prototype.vineyard = function (ctx, x, y) {
    for (var r = 0; r < 3; r++) {
      ctx.strokeStyle = '#5a6b2e'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x + r * 3, y + r * 5); ctx.lineTo(x + 28 + r * 3, y + 6 + r * 5); ctx.stroke();
      ctx.fillStyle = '#6b3d7a';
      for (var k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(x + 3 + k * 6 + r * 3, y + 1.5 + k * 1.2 + r * 5, 1.1, 0, 7); ctx.fill(); }
    }
  };

  Island.prototype.theatre = function (ctx, x, y, lit) {
    for (var r = 0; r < 4; r++) {
      ctx.strokeStyle = r % 2 ? '#d9cbb0' : '#eadfc8'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(x, y, 10 + r * 3.2, 4 + r * 1.6, 0, Math.PI, 0); ctx.stroke();
    }
    ctx.fillStyle = lit ? '#ffd27a' : '#b65a32'; ctx.beginPath(); ctx.arc(x, y - 1, 1.6, 0, 7); ctx.fill();
  };

  Island.prototype.lighthouse = function (ctx, x, y, night, t) {
    ctx.fillStyle = '#f5efe2'; ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.lineTo(x - 2.5, y - 26); ctx.lineTo(x + 2.5, y - 26); ctx.lineTo(x + 4, y); ctx.fill();
    ctx.fillStyle = '#b65a32'; ctx.fillRect(x - 3.4, y - 14, 6.8, 3); ctx.fillRect(x - 3, y - 30, 6, 4);
    ctx.fillStyle = '#ffd27a'; ctx.fillRect(x - 2, y - 29, 4, 2.5);
    if (night > 0.3) {
      var a = Math.sin(t * 0.7) * 0.6;
      ctx.save(); ctx.translate(x, y - 28); ctx.rotate(a + Math.PI);
      var g = ctx.createLinearGradient(0, 0, 60, 0); g.addColorStop(0, 'rgba(255, 230, 150, 0.45)'); g.addColorStop(1, 'rgba(255, 230, 150, 0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(60, -8); ctx.lineTo(60, 8); ctx.fill();
      ctx.restore();
    }
  };

  Island.prototype.harbour = function (ctx, x, y, t, home) {
    ctx.fillStyle = '#8a6a48'; ctx.fillRect(x - 4, y - 2, 26, 3);
    for (var k = 0; k < 4; k++) ctx.fillRect(x - 2 + k * 7, y, 1.4, 6);
    var bx = home ? x + 6 : x - 20 + Math.sin(t * 0.2) * 6, by = (home ? y + 8 : y + 18) + Math.sin(t * 1.4) * 1;
    ctx.fillStyle = '#6b3d2a'; ctx.beginPath(); ctx.moveTo(bx - 9, by); ctx.lineTo(bx + 9, by); ctx.lineTo(bx + 6, by + 4); ctx.lineTo(bx - 6, by + 4); ctx.fill();
    ctx.strokeStyle = '#4a3020'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by - 14); ctx.stroke();
    ctx.fillStyle = '#f5efe2'; ctx.beginPath(); ctx.moveTo(bx + 1, by - 13); ctx.lineTo(bx + 9, by - 2); ctx.lineTo(bx + 1, by - 2); ctx.fill();
    if (home) { ctx.fillStyle = '#6e7f3a'; ctx.fillRect(bx - 6, by - 4, 5, 4); ctx.fillStyle = '#9fb06a'; ctx.fillRect(bx - 5, by - 5, 3, 1.5); }
  };

  Island.prototype.goatsDraw = function (ctx, t) {
    this.goats.forEach(function (g, k) {
      g.x += g.dir * 0.05; if (g.x < 100 || g.x > 160) g.dir *= -1;
      var y = 200 + k * 3, x = g.x, hop = Math.abs(Math.sin(t * 2 + k)) * 0.8;
      ctx.fillStyle = '#f2efe8'; ctx.beginPath(); ctx.ellipse(x, y - 3 - hop, 3.8, 2.3, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(x + g.dir * 3.6, y - 5 - hop, 1.6, 0, 7); ctx.fill();
      ctx.strokeStyle = '#6b5a4a'; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(x - 2, y - 1 - hop); ctx.lineTo(x - 2, y + 0.5); ctx.moveTo(x + 2, y - 1 - hop); ctx.lineTo(x + 2, y + 0.5); ctx.stroke();
    });
  };

  Island.prototype.garden = function (ctx, x, y, t, asterion) {
    var cols = ['#f19bb0', '#f6c94f', '#ffffff', '#c38be0'];
    for (var k = 0; k < 18; k++) {
      var fx = x - 18 + (k * 13 % 36), fy = y - 2 + (k * 7 % 10);
      ctx.fillStyle = cols[k % 4]; ctx.beginPath(); ctx.arc(fx, fy, 1.5, 0, 7); ctx.fill();
    }
    if (asterion) { // Asterion sits in the sun
      var b = Math.sin(t) * 0.4;
      ctx.fillStyle = '#9a6442'; ctx.beginPath(); ctx.ellipse(x, y + 2 + b, 5, 5.5, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(x, y - 5 + b, 4, 0, 7); ctx.fill();
      ctx.strokeStyle = '#f3e6c8'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(x - 3, y - 7 + b); ctx.quadraticCurveTo(x - 7, y - 8 + b, x - 6, y - 11 + b); ctx.moveTo(x + 3, y - 7 + b); ctx.quadraticCurveTo(x + 7, y - 8 + b, x + 6, y - 11 + b); ctx.stroke();
      ctx.fillStyle = '#f0d3b5'; ctx.beginPath(); ctx.ellipse(x, y - 3 + b, 2.4, 1.6, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#f6c94f'; ctx.beginPath(); ctx.arc(x - 2.5, y - 8.5 + b, 1, 0, 7); ctx.arc(x + 2.5, y - 8.5 + b, 1, 0, 7); ctx.fill();
    }
  };

  Island.prototype.owl = function (ctx, x, y, t) {
    var blink = (t % 4) < 0.15;
    ctx.fillStyle = '#8a7058'; ctx.beginPath(); ctx.ellipse(x, y, 5, 6.5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#c9b08a'; ctx.beginPath(); ctx.ellipse(x, y + 1.5, 3.2, 4, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff6d0';
    if (!blink) { ctx.beginPath(); ctx.arc(x - 2, y - 2.5, 1.8, 0, 7); ctx.arc(x + 2, y - 2.5, 1.8, 0, 7); ctx.fill(); ctx.fillStyle = '#2b1a12'; ctx.beginPath(); ctx.arc(x - 2, y - 2.5, 0.8, 0, 7); ctx.arc(x + 2, y - 2.5, 0.8, 0, 7); ctx.fill(); }
    else { ctx.fillStyle = '#2b1a12'; ctx.fillRect(x - 3.5, y - 2.8, 3, 0.6); ctx.fillRect(x + 0.5, y - 2.8, 3, 0.6); }
    ctx.fillStyle = '#e0913a'; ctx.beginPath(); ctx.moveTo(x - 0.8, y - 1); ctx.lineTo(x + 0.8, y - 1); ctx.lineTo(x, y + 0.5); ctx.fill();
    ctx.fillStyle = '#f2efe8'; ctx.beginPath(); ctx.arc(x, y - 12 - Math.sin(t * 2) * 1.5, 0, 0, 7); ctx.fill();
  };

  Island.prototype.hitOwl = function (px, py) {
    var r = this.canvas.getBoundingClientRect();
    var x = px / r.width * VW, y = py / r.height * VH;
    return Math.hypot(x - 150, y - 98) < 18;
  };

  root.LabyrinthIsland = Island;
  root.LabyrinthIsland.daylight = daylight;
})(this);
