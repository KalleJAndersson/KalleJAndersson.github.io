/*
 * The canvas scene: Haarlem on the horizon, a windmill, the tavern where the
 * college meets, and your tulip fields in front. The sky warms with the fever
 * and turns grey when the market breaks. Also draws the price chart.
 */
(function (root) {
  'use strict';

  var R = root.WindTrade;
  var W = 960, H = 420;
  var sails = 0, bellSwing = 0, floaters = [], petals = [];
  var slots = null;

  function lerp(a, b, t) { return a + (b - a) * t; }
  function mix(c1, c2, t) {
    var a = parseInt(c1.slice(1), 16), b = parseInt(c2.slice(1), 16);
    var r = Math.round(lerp(a >> 16, b >> 16, t)), g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, t)), bl = Math.round(lerp(a & 255, b & 255, t));
    return 'rgb(' + r + ',' + g + ',' + bl + ')';
  }

  // Fixed tulip positions in striped rows, filled front to back.
  function buildSlots() {
    slots = [];
    var rows = 7;
    for (var r = 0; r < rows; r++) {
      var y = 300 + r * 17;
      var spacing = lerp(15, 22, r / (rows - 1));
      var count = Math.floor(W / spacing);
      for (var i = 0; i < count; i++) {
        var x = i * spacing + (r % 2 ? spacing / 2 : 0) + 6;
        var band = Math.floor(x / 190) % R.VARIETIES.length;
        slots.push({ x: x, y: y, s: lerp(0.7, 1.25, r / (rows - 1)), v: band, phase: Math.random() * 6.28, row: r });
      }
    }
    // Plant from the middle of the front row outwards, then rows behind.
    slots.sort(function (a, b) { return (b.row - a.row) * 2000 + Math.abs(a.x - W / 2) - Math.abs(b.x - W / 2); });
  }

  function tulipsShown(s) {
    var parts = 0;
    R.GARDEN.forEach(function (g, i) { parts += s.garden[g.id] * (i + 1); });
    return Math.min(slots.length, Math.round(14 * Math.log2(1 + parts) + (parts > 0 ? 4 : 0)));
  }

  function drawSky(c, s, t) {
    var m = Math.min(1, s.mania);
    var top = s.over === 'crash' ? '#5b6270' : mix('#8fc3ea', '#e9967a', m);
    var bottom = s.over === 'crash' ? '#a5a39b' : mix('#e6f2f6', '#ffd9a0', m);
    var g = c.createLinearGradient(0, 0, 0, 260);
    g.addColorStop(0, top); g.addColorStop(1, bottom);
    c.fillStyle = g; c.fillRect(0, 0, W, 260);
    // Sun sinks and reddens as the fever rises.
    var sy = lerp(70, 170, m);
    c.fillStyle = s.over === 'crash' ? 'rgba(230,230,220,0.5)' : mix('#fff5c4', '#ff7a4d', m);
    c.beginPath(); c.arc(760, sy, 34, 0, 7); c.fill();
    // Clouds drifting.
    c.fillStyle = 'rgba(255,255,255,0.7)';
    for (var i = 0; i < 4; i++) {
      var cx = ((t * 6 + i * 260) % (W + 200)) - 100, cy = 40 + i * 22;
      c.beginPath(); c.ellipse(cx, cy, 46, 13, 0, 0, 7); c.ellipse(cx + 30, cy - 7, 30, 12, 0, 0, 7); c.fill();
    }
  }

  function drawTown(c) {
    // Haarlem: gabled roofs and the great church of St. Bavo.
    c.fillStyle = '#6e7d99';
    var x = 20;
    while (x < 640) {
      var w = 26 + ((x * 7) % 17), h = 34 + ((x * 13) % 22);
      c.beginPath();
      c.moveTo(x, 250); c.lineTo(x, 250 - h); c.lineTo(x + w / 2, 250 - h - 16); c.lineTo(x + w, 250 - h); c.lineTo(x + w, 250);
      c.fill();
      x += w + 3;
    }
    c.fillStyle = '#5d6b87';
    c.fillRect(300, 170, 120, 80);          // nave
    c.beginPath(); c.moveTo(296, 172); c.lineTo(360, 140); c.lineTo(424, 172); c.fill();
    c.fillRect(345, 100, 30, 70);           // tower
    c.beginPath(); c.moveTo(340, 102); c.lineTo(360, 50); c.lineTo(380, 102); c.fill();
  }

  function drawWindmill(c, s, dt) {
    var x = 860, y = 190;
    c.fillStyle = '#7a5a43';
    c.beginPath(); c.moveTo(x - 22, 262); c.lineTo(x - 13, y); c.lineTo(x + 13, y); c.lineTo(x + 22, 262); c.fill();
    c.fillStyle = '#5b3f2e';
    c.beginPath(); c.moveTo(x - 17, y + 2); c.lineTo(x, y - 18); c.lineTo(x + 17, y + 2); c.fill();
    var speed = s.over ? 0.2 : 0.5 + 2.5 * Math.min(1, s.mania);
    sails += dt * speed;
    c.save(); c.translate(x, y - 4); c.rotate(sails);
    for (var i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2);
      c.fillStyle = '#efe6d2'; c.fillRect(3, -5, 62, 10);
      c.strokeStyle = '#5b3f2e'; c.lineWidth = 1.5; c.strokeRect(3, -5, 62, 10);
    }
    c.restore();
    c.fillStyle = '#3c2a1f'; c.beginPath(); c.arc(x, y - 4, 4, 0, 7); c.fill();
  }

  function drawCanal(c) {
    c.fillStyle = '#7f9c6a'; c.fillRect(0, 250, W, 50);
    c.fillStyle = '#4f7fae'; c.fillRect(0, 264, W, 16);
    c.fillStyle = 'rgba(255,255,255,0.35)';
    for (var i = 0; i < 12; i++) c.fillRect((i * 83) % W, 270, 22, 2);
    c.fillStyle = '#6b8f4e'; c.fillRect(0, 280, W, H - 280);
  }

  function drawTavern(c, s, dt, t) {
    var x = 40, y = 172;
    c.fillStyle = '#9b4a32'; c.fillRect(x, y, 110, 92);
    c.beginPath(); c.moveTo(x - 4, y + 2); c.lineTo(x + 30, y - 30); c.lineTo(x + 30, y - 46); c.lineTo(x + 80, y - 46); c.lineTo(x + 80, y - 30); c.lineTo(x + 114, y + 2); c.fill();
    var lit = s.over ? '#5d5047' : '#ffd77a';
    c.fillStyle = lit;
    c.fillRect(x + 14, y + 20, 22, 22); c.fillRect(x + 74, y + 20, 22, 22); c.fillRect(x + 44, y - 26, 22, 18);
    c.fillStyle = '#4a2b1c'; c.fillRect(x + 44, y + 52, 22, 40);
    // Sign with a tulip.
    c.fillStyle = '#efe0bc'; c.fillRect(x + 118, y + 10, 34, 24);
    c.strokeStyle = '#4a2b1c'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 110, y + 8); c.lineTo(x + 152, y + 8); c.stroke();
    tulip(c, x + 135, y + 32, 0.6, '#d9473a', 0);
    // Bell above the door, swings when it rings.
    bellSwing = Math.max(0, bellSwing - dt);
    var a = Math.sin(t * 18) * 0.5 * bellSwing;
    c.save(); c.translate(x + 55, y + 46); c.rotate(a);
    c.fillStyle = '#d6a632';
    c.beginPath(); c.moveTo(-7, 10); c.quadraticCurveTo(-7, 0, 0, 0); c.quadraticCurveTo(7, 0, 7, 10); c.closePath(); c.fill();
    c.restore();
  }

  function tulip(c, x, y, sc, color, droop) {
    var h = 16 * sc;
    c.strokeStyle = '#3f6b2a'; c.lineWidth = 1.6 * sc;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + droop * 6, y - h * 0.6, x + droop * 9, y - h + droop * 7); c.stroke();
    var hx = x + droop * 9, hy = y - h + droop * 7;
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(hx - 5 * sc, hy - 7 * sc);
    c.lineTo(hx - 2 * sc, hy - 3 * sc); c.lineTo(hx, hy - 8 * sc); c.lineTo(hx + 2 * sc, hy - 3 * sc);
    c.lineTo(hx + 5 * sc, hy - 7 * sc);
    c.quadraticCurveTo(hx + 6 * sc, hy + 2 * sc, hx, hy + 2 * sc);
    c.quadraticCurveTo(hx - 6 * sc, hy + 2 * sc, hx - 5 * sc, hy - 7 * sc);
    c.fill();
  }

  function drawField(c, s, t) {
    if (!slots) buildSlots();
    var n = tulipsShown(s);
    var crashed = s.over === 'crash';
    // Draw back rows first.
    var shown = slots.slice(0, n).sort(function (a, b) { return a.y - b.y; });
    shown.forEach(function (p) {
      var v = R.VARIETIES[p.v];
      var sway = Math.sin(t * 1.4 + p.phase) * 0.12;
      var color = crashed ? mix(v.color, '#7c6f63', 0.65) : v.color;
      tulip(c, p.x, p.y + 10, p.s, color, crashed ? 0.9 : sway);
    });
    if (n === 0) {
      c.fillStyle = 'rgba(60,40,20,0.35)';
      c.fillRect(380, 312, 200, 14);
    }
  }

  function drawFloaters(c, dt) {
    floaters = floaters.filter(function (f) { return (f.life -= dt) > 0; });
    c.textAlign = 'center';
    floaters.forEach(function (f) {
      c.globalAlpha = Math.min(1, f.life * 1.5);
      c.font = 'bold ' + (f.size || 22) + 'px Georgia, serif';
      c.fillStyle = f.color || '#fff';
      c.strokeStyle = 'rgba(0,0,0,0.45)'; c.lineWidth = 3;
      var y = f.y - (1.6 - f.life) * 40;
      c.strokeText(f.text, f.x, y); c.fillText(f.text, f.x, y);
    });
    c.globalAlpha = 1;
  }

  function drawPetals(c, dt) {
    petals = petals.filter(function (p) { return (p.y += p.vy * dt) < H + 10; });
    petals.forEach(function (p) {
      p.x += Math.sin(p.y / 20 + p.k) * 0.6;
      c.fillStyle = p.color;
      c.beginPath(); c.ellipse(p.x, p.y, 4, 2.4, p.k, 0, 7); c.fill();
    });
  }

  var Scene = {
    draw: function (canvas, s, dt, t) {
      var c = canvas.getContext('2d');
      drawSky(c, s, t);
      drawTown(c);
      drawWindmill(c, s, dt);
      drawCanal(c);
      drawTavern(c, s, dt, t);
      drawField(c, s, t);
      drawPetals(c, dt);
      drawFloaters(c, dt);
    },
    ring: function () { bellSwing = 1.2; },
    floater: function (text, color, x, y, size) {
      floaters.push({ text: text, color: color, x: x === undefined ? 480 + (Math.random() - 0.5) * 200 : x, y: y || 230, life: 1.6, size: size });
      if (floaters.length > 14) floaters.shift();
    },
    crash: function () {
      for (var i = 0; i < 90; i++) {
        var v = R.VARIETIES[i % R.VARIETIES.length];
        petals.push({ x: Math.random() * W, y: -Math.random() * 300, vy: 60 + Math.random() * 80, color: v.color, k: Math.random() * 6 });
      }
    },

    // Price chart: each bulb's price relative to where it started, log scale.
    chart: function (canvas, s) {
      var c = canvas.getContext('2d'), cw = canvas.width, ch = canvas.height;
      c.clearRect(0, 0, cw, ch);
      var lo = Infinity, hi = -Infinity;
      R.VARIETIES.forEach(function (v) {
        s.history[v.id].forEach(function (p) { var l = Math.log(p / v.price); lo = Math.min(lo, l); hi = Math.max(hi, l); });
      });
      lo = Math.min(lo, -0.1); hi = Math.max(hi, 0.3);
      var pad = 16, left = 8, right = cw - 96;
      function y(l) { return ch - pad - (l - lo) / (hi - lo) * (ch - 2 * pad); }
      // Gridlines at ×1, ×10, ×100 …
      c.font = '22px Georgia, serif'; c.textAlign = 'left';
      for (var k = Math.ceil(lo / Math.LN10); k <= hi / Math.LN10; k++) {
        var gy = y(k * Math.LN10);
        c.strokeStyle = k === 0 ? 'rgba(31,58,104,0.35)' : 'rgba(31,58,104,0.12)'; c.lineWidth = 1;
        c.beginPath(); c.moveTo(left, gy); c.lineTo(right, gy); c.stroke();
        c.fillStyle = 'rgba(31,58,104,0.6)';
        c.fillText('×' + (k >= 0 ? Math.pow(10, k).toLocaleString('en-US') : '1/' + Math.pow(10, -k)), right + 6, gy + 5);
      }
      R.VARIETIES.forEach(function (v) {
        var h = s.history[v.id], n = h.length;
        c.strokeStyle = v.color; c.lineWidth = 3; c.lineJoin = 'round';
        c.beginPath();
        h.forEach(function (p, i) {
          var x = left + (R.HISTORY - n + i) / (R.HISTORY - 1) * (right - left);
          var py = y(Math.log(p / v.price));
          if (i === 0) c.moveTo(x, py); else c.lineTo(x, py);
        });
        c.stroke();
      });
      // Mark open wagers on the right edge.
      s.open.forEach(function (w) {
        var v = R.byId(R.VARIETIES, w.variety);
        var py = y(Math.log(s.prices[w.variety] / v.price));
        c.fillStyle = v.color;
        c.beginPath();
        if (w.dir === 'rise') { c.moveTo(right - 8, py - 6); c.lineTo(right, py - 16); c.lineTo(right + 8, py - 6); }
        else { c.moveTo(right - 8, py + 6); c.lineTo(right, py + 16); c.lineTo(right + 8, py + 6); }
        c.fill();
      });
    }
  };

  root.WindScene = Scene;
})(this);
