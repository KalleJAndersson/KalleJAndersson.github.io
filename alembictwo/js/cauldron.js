/*
 * Placeholder cauldron art, drawn on a canvas: a pot over a fire with
 * bubbles tinted by whatever is in it. Effects: puff (success) and fizzle (failure).
 */
(function (root) {
  'use strict';

  function Cauldron(canvas) {
    // pixel look: draw full size off screen, then shrink 3x onto the page canvas (see js/pixel.js)
    this.px = root.PixelPot ? root.PixelPot(canvas, 3) : null;
    this.c = this.px ? this.px.canvas : canvas;
    this.g = this.c.getContext('2d');
    this.color = '#5a7d5a';
    this.target = '#5a7d5a';
    this.bubbles = [];
    this.parts = [];
    this.t = 0;
    this.flash = 0;
  }

  function hex(c) {
    var n = parseInt(c.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function mix(a, b, k) {
    var x = hex(a), y = hex(b);
    var r = x.map(function (v, i) { return Math.round(v + (y[i] - v) * k); });
    return '#' + r.map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join('');
  }

  Cauldron.prototype.setColors = function (colors) {
    if (!colors.length) { this.target = '#5a7d5a'; return; }
    var c = colors[0];
    for (var i = 1; i < colors.length; i++) c = mix(c, colors[i], 1 / (i + 1));
    this.target = c;
  };

  Cauldron.prototype.puff = function (color, big) {
    for (var i = 0; i < (big ? 70 : 30); i++) {
      var a = -Math.PI / 2 + (Math.random() - 0.5) * 1.8;
      var sp = 60 + Math.random() * (big ? 220 : 120);
      this.parts.push({ x: 180, y: 120, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: 1, r: 3 + Math.random() * 6, color: color, star: big && Math.random() < 0.4 });
    }
    this.flash = big ? 1 : 0.4;
  };

  Cauldron.prototype.fizzle = function () {
    for (var i = 0; i < 18; i++) {
      this.parts.push({ x: 150 + Math.random() * 60, y: 125, vx: (Math.random() - 0.5) * 30,
        vy: -20 - Math.random() * 40, life: 1, r: 8 + Math.random() * 10, color: '#555555', smoke: true });
    }
  };

  Cauldron.prototype.step = function (dt) {
    this.t += dt;
    this.color = mix(this.color, this.target, Math.min(1, dt * 3));
    if (Math.random() < dt * 6) this.bubbles.push({ x: 110 + Math.random() * 140, y: 128, r: 2 + Math.random() * 6, life: 1 });
    this.bubbles.forEach(function (b) { b.life -= dt * 1.4; b.y -= dt * 10; });
    this.bubbles = this.bubbles.filter(function (b) { return b.life > 0; });
    this.parts.forEach(function (p) {
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (!p.smoke) p.vy += 160 * dt;
      p.life -= dt * (p.smoke ? 0.7 : 1.1);
    });
    this.parts = this.parts.filter(function (p) { return p.life > 0; });
    this.flash = Math.max(0, this.flash - dt * 2);
  };

  Cauldron.prototype.draw = function () {
    var g = this.g, W = this.c.width, H = this.c.height, t = this.t;
    g.clearRect(0, 0, W, H);

    // logs
    g.fillStyle = '#5b3a22';
    g.fillRect(95, 244, 170, 10);
    // flames, drawn first so they lick up around the pot
    for (var i = 0; i < 9; i++) {
      var fx = 100 + i * 20, fh = 46 + Math.sin(t * 9 + i * 1.7) * 12 - Math.abs(i - 4) * 3;
      g.fillStyle = i % 2 ? '#f6a13a' : '#e8553a';
      g.beginPath();
      g.moveTo(fx - 13, 246); g.quadraticCurveTo(fx, 246 - fh * 2, fx + 13, 246); g.fill();
    }
    // pot body
    g.fillStyle = '#2b2b33';
    g.beginPath(); g.ellipse(180, 165, 105, 58, 0, 0, Math.PI); g.fill();
    g.fillRect(75, 125, 210, 41);
    // legs
    g.fillRect(105, 212, 10, 30); g.fillRect(245, 212, 10, 30);
    // rim and brew surface
    g.fillStyle = '#3d3d48';
    g.beginPath(); g.ellipse(180, 125, 112, 22, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = this.color;
    g.beginPath(); g.ellipse(180, 127, 98, 15, 0, 0, Math.PI * 2); g.fill();
    // bubbles
    var col = this.color;
    this.bubbles.forEach(function (b) {
      g.globalAlpha = Math.max(0, b.life);
      g.strokeStyle = mix(col, '#ffffff', 0.5); g.lineWidth = 2;
      g.beginPath(); g.arc(b.x, b.y, b.r, 0, Math.PI * 2); g.stroke();
    });
    g.globalAlpha = 1;
    // particles
    this.parts.forEach(function (p) {
      g.globalAlpha = Math.max(0, p.life) * (p.smoke ? 0.5 : 1);
      g.fillStyle = p.color;
      if (p.star) {
        g.font = (10 + p.r * 2) + 'px serif'; g.fillText('✦', p.x, p.y);
      } else {
        g.beginPath(); g.arc(p.x, p.y, p.r * (p.smoke ? 2 - p.life : 1), 0, Math.PI * 2); g.fill();
      }
    });
    g.globalAlpha = 1;
    if (this.flash > 0) {
      g.fillStyle = 'rgba(255,240,200,' + (this.flash * 0.35) + ')';
      g.fillRect(0, 0, W, H);
    }
    if (this.px) this.px.blit();
  };

  root.Cauldron = Cauldron;
})(this);
