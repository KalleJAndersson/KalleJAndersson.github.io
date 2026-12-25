/*
 * Ferry Tales: the riverside, drawn on a canvas seen from above.
 * Far bank at the top, near bank at the bottom, the river between.
 * Seasons change the grass, time of day changes the light, and what the
 * player has built shows up along the banks. Passengers and the boat are
 * DOM elements laid on top (see ui.js).
 */
(function (root) {
  'use strict';

  var FAR = 0.3, NEAR = 0.7; // river edges as fractions of the height

  var SEASONS = {
    spring: { grass: '#a8cf86', grass2: '#94c277', path: '#d9c79a', water: ['#6fb3c9', '#4d93b0'], dots: ['#f7c6d9', '#fff3f7', '#f4a6c0'], tree: '#7fb35f', bush: '#86ba68' },
    summer: { grass: '#8fc46a', grass2: '#7db35a', path: '#dcc58e', water: ['#5fa9c4', '#3f86a6'], dots: ['#fff6b0', '#ffffff', '#f6d65a'], tree: '#5e9c48', bush: '#6aa851' },
    autumn: { grass: '#c7b46c', grass2: '#b9a35c', path: '#d8be8c', water: ['#5b98ad', '#3d7891'], dots: ['#e0782f', '#c9502b', '#f0b03a'], tree: '#d0782f', bush: '#b8652c' },
    winter: { grass: '#eef3f6', grass2: '#dfe8ee', path: '#d6dde3', water: ['#5e8ea3', '#41728a'], dots: ['#ffffff', '#dfeaf2', '#c9d9e6'], tree: '#5d7f6a', bush: '#9fb3b5' },
    night:  { grass: '#5f8a72', grass2: '#527c66', path: '#a89a86', water: ['#3f6f94', '#2b5075'], dots: ['#ffe9a8', '#cfe0ff', '#fff6d6'], tree: '#3f6b57', bush: '#4a7762' },
    flood:  { grass: '#93ad7a', grass2: '#839e6b', path: '#b59f78', water: ['#7d9a8f', '#5d7f79'], dots: ['#e6ead0', '#ffffff', '#c9d8a4'], tree: '#64875a', bush: '#6f9163' }
  };

  // fixed pseudo-random decorations so the banks do not shimmer between frames
  function prand(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  /* 0 = full day, 1 = full night, from a local hour 0..24. */
  function nightness(hour) {
    if (hour >= 7.5 && hour <= 17) return 0;
    if (hour >= 20 || hour <= 5) return 1;
    if (hour > 17) return (hour - 17) / 3;
    return 1 - (hour - 5) / 2.5;
  }

  function draw(ctx, W, H, o) {
    var S = SEASONS[o.season] || SEASONS.spring;
    var t = o.t || 0, built = o.built || {};
    var night = nightness(o.hour === undefined ? 12 : o.hour);
    var farY = FAR * H, nearY = NEAR * H, dockX = W / 2;

    // ---- banks ----
    ctx.fillStyle = S.grass; ctx.fillRect(0, 0, W, farY + 6);
    ctx.fillRect(0, nearY - 6, W, H - nearY + 6);
    // soft grass texture
    for (var i = 0; i < 70; i++) {
      var gx = prand(i) * W, gy = prand(i + 99) < 0.5 ? prand(i + 7) * farY : nearY + prand(i + 7) * (H - nearY);
      ctx.fillStyle = S.grass2;
      ctx.beginPath(); ctx.ellipse(gx, gy, 10 + prand(i + 3) * 18, 5 + prand(i + 4) * 7, 0, 0, Math.PI * 2); ctx.fill();
    }
    // paths up from each jetty
    ctx.fillStyle = S.path;
    roundRect(ctx, dockX - W * 0.05, 0, W * 0.1, farY, 6); ctx.fill();
    roundRect(ctx, dockX - W * 0.05, nearY, W * 0.1, H - nearY, 6); ctx.fill();
    // flowers / leaves / snow tufts
    for (i = 0; i < 46; i++) {
      var fx = prand(i + 200) * W, fy = prand(i + 300) < 0.5 ? prand(i + 400) * (farY - 10) : nearY + 10 + prand(i + 400) * (H - nearY - 10);
      if (Math.abs(fx - dockX) < W * 0.06) continue;
      ctx.fillStyle = S.dots[i % S.dots.length];
      ctx.beginPath(); ctx.arc(fx, fy, 1.8 + prand(i + 500) * 1.6, 0, Math.PI * 2); ctx.fill();
    }

    // ---- river ----
    var g = ctx.createLinearGradient(0, farY, 0, nearY);
    g.addColorStop(0, S.water[0]); g.addColorStop(0.5, S.water[1]); g.addColorStop(1, S.water[0]);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, farY);
    for (var x = 0; x <= W; x += 12) ctx.lineTo(x, farY + Math.sin(x * 0.05 + 1) * 3 + 2);
    ctx.lineTo(W, nearY);
    for (x = W; x >= 0; x -= 12) ctx.lineTo(x, nearY + Math.sin(x * 0.04) * 3 - 2);
    ctx.closePath(); ctx.fill();
    // bank edges: mud / snow line
    ctx.strokeStyle = o.season === 'winter' ? 'rgba(255,255,255,0.9)' : 'rgba(120, 90, 50, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath(); for (x = 0; x <= W; x += 12) ctx.lineTo(x, farY + Math.sin(x * 0.05 + 1) * 3 + 2); ctx.stroke();
    ctx.beginPath(); for (x = 0; x <= W; x += 12) ctx.lineTo(x, nearY + Math.sin(x * 0.04) * 3 - 2); ctx.stroke();

    // flowing ripples (river runs left to right)
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
    for (i = 0; i < 16; i++) {
      var ry = farY + 14 + prand(i + 600) * (nearY - farY - 28);
      var speed = 12 + prand(i + 700) * 16;
      var rx = ((prand(i + 800) * (W + 80) + t * speed) % (W + 80)) - 40;
      var len = 14 + prand(i + 900) * 22;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.quadraticCurveTo(rx + len / 2, ry - 3, rx + len, ry); ctx.stroke();
    }
    if (o.season === 'winter') {
      // ice floes drifting
      ctx.fillStyle = 'rgba(240,248,255,0.75)';
      for (i = 0; i < 6; i++) {
        var iy = farY + 20 + prand(i + 1000) * (nearY - farY - 40);
        var ix = ((prand(i + 1100) * (W + 60) + t * 6) % (W + 60)) - 30;
        ctx.beginPath(); ctx.ellipse(ix, iy, 10 + prand(i) * 8, 5 + prand(i + 1) * 3, prand(i + 2), 0, Math.PI * 2); ctx.fill();
      }
    } else if (night < 0.5) {
      // sun glints
      ctx.fillStyle = 'rgba(255,255,255,' + (0.5 - night) + ')';
      for (i = 0; i < 10; i++) {
        var sx = prand(i + 1200) * W, sy = farY + 10 + prand(i + 1300) * (nearY - farY - 20);
        var tw = Math.sin(t * 2 + i * 1.7);
        if (tw > 0.6) { ctx.beginPath(); ctx.arc(sx, sy, 1.4, 0, Math.PI * 2); ctx.fill(); }
      }
    }

    // reeds along the banks
    for (i = 0; i < 18; i++) {
      var side = i % 2, reedX = prand(i + 1400) * W;
      if (Math.abs(reedX - dockX) < W * 0.12) continue;
      var baseY = side ? nearY + 2 : farY + 2;
      reeds(ctx, reedX, baseY, t, o.season, side);
    }

    // ---- built things ----
    if (built.bridge) bridge(ctx, W * 0.08, farY, nearY);
    if (built.mill) mill(ctx, W * 0.9, farY, t, night, S);
    if (built.ducks) ducks(ctx, W, farY, nearY, t);
    jetty(ctx, dockX, farY, -1, W); jetty(ctx, dockX, nearY, 1, W);

    trees(ctx, W, H, farY, nearY, S, built, t);

    if (built.bakery) house(ctx, W * 0.1, farY * 0.42, W * 0.13, '#b5533c', '#f3e3c3', night, 'bakery', t);
    if (built.teahouse) house(ctx, W * 0.9, farY * 0.36, W * 0.13, '#4f7a5a', '#f6ead2', night, 'tea', t);
    if (built.fisher) house(ctx, W * 0.09, farY * 0.86, W * 0.1, '#6b5a48', '#d9c3a0', night, 'hut', t);
    if (built.market) market(ctx, W * 0.1, nearY + (H - nearY) * 0.62, W);
    if (built.bell) bellTower(ctx, W * 0.9, nearY + (H - nearY) * 0.55, W, night);
    if (built.flowers) flowerBoxes(ctx, dockX, nearY, W);

    // ---- light ----
    if (night > 0) {
      ctx.fillStyle = 'rgba(20, 28, 64,' + (0.5 * night) + ')';
      ctx.fillRect(0, 0, W, H);
      // a warm dusk band
      if (night < 1) {
        ctx.fillStyle = 'rgba(255, 150, 90,' + (0.12 * Math.sin(night * Math.PI)) + ')';
        ctx.fillRect(0, 0, W, H);
      }
      glows(ctx, W, H, farY, nearY, dockX, night, built, t);
    }

    // ---- weather / particles ----
    particles(ctx, W, H, o.season, night, t);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function reeds(ctx, x, y, t, season, side) {
    ctx.strokeStyle = season === 'winter' ? '#9aa89a' : season === 'autumn' ? '#a8894a' : '#5f8f43';
    ctx.lineWidth = 1.6;
    for (var k = 0; k < 4; k++) {
      var sway = Math.sin(t * 1.2 + x * 0.1 + k) * 2;
      var h = 10 + k * 3;
      var dir = side ? -1 : 1; // reeds lean into the water
      ctx.beginPath(); ctx.moveTo(x + k * 3, y); ctx.quadraticCurveTo(x + k * 3 + sway, y + dir * h * 0.5, x + k * 3 + sway * 1.5, y + dir * h); ctx.stroke();
    }
    if (season !== 'winter') {
      ctx.fillStyle = '#7a4e2c';
      ctx.beginPath(); ctx.ellipse(x + 5 + Math.sin(t * 1.2 + x * 0.1) * 3, y + (side ? -12 : 12), 1.8, 4, 0, 0, Math.PI * 2); ctx.fill();
    }
  }

  function jetty(ctx, x, edgeY, dir, W) {
    var w = Math.min(W * 0.16, 70), len = 26;
    var y0 = dir < 0 ? edgeY - 8 : edgeY - len + 8;
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(x - w / 2 + 3, y0 + 3, w, len);
    ctx.fillStyle = '#a77b4f'; ctx.fillRect(x - w / 2, y0, w, len);
    ctx.strokeStyle = '#7c5737'; ctx.lineWidth = 1;
    for (var px = x - w / 2 + 8; px < x + w / 2; px += 8) { ctx.beginPath(); ctx.moveTo(px, y0); ctx.lineTo(px, y0 + len); ctx.stroke(); }
    // posts
    ctx.fillStyle = '#5c3f26';
    var postY = dir < 0 ? y0 + len - 3 : y0 + 3;
    [x - w / 2 + 2, x + w / 2 - 2].forEach(function (px) { ctx.beginPath(); ctx.arc(px, postY, 3.5, 0, Math.PI * 2); ctx.fill(); });
  }

  function trees(ctx, W, H, farY, nearY, S, built, t) {
    var spots = [[0.24, 0.12], [0.78, 0.2], [0.33, 0.9], [0.7, 0.95]];
    spots.forEach(function (s, i) {
      var x = W * s[0], y = s[1] < 0.5 ? farY * s[1] / 0.3 : nearY + (H - nearY) * ((s[1] - 0.7) / 0.3);
      bush(ctx, x, y, 9 + i % 2 * 3, S.bush);
    });
    if (built.willow) {
      var wx = W * 0.07, wy = nearY + (H - nearY) * 0.24;
      ctx.fillStyle = 'rgba(0,0,0,0.14)'; ctx.beginPath(); ctx.ellipse(wx + 6, wy + 8, 28, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = S.tree; ctx.beginPath(); ctx.arc(wx, wy, 21, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = S.bush; ctx.lineWidth = 2;
      for (var k = 0; k < 10; k++) {
        var lx = wx - 16 + k * 3.6, sway = Math.sin(t * 0.9 + k) * 1.5;
        ctx.beginPath(); ctx.moveTo(lx, wy - 10); ctx.quadraticCurveTo(lx + sway, wy + 6, lx + sway * 2, wy + 20); ctx.stroke();
      }
      if (S === SEASONS.winter) { ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.ellipse(wx - 4, wy - 12, 12, 6, 0, 0, Math.PI * 2); ctx.fill(); }
    }
  }

  function bush(ctx, x, y, r, c) {
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.beginPath(); ctx.ellipse(x + 3, y + 4, r * 1.2, r * 0.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.arc(x - r * 0.5, y, r * 0.75, 0, Math.PI * 2); ctx.arc(x + r * 0.5, y, r * 0.75, 0, Math.PI * 2); ctx.arc(x, y - r * 0.45, r * 0.8, 0, Math.PI * 2); ctx.fill();
  }

  /* A little house, seen from the front. kind adds a detail: bakery sign, tea steam, fishing net. */
  function house(ctx, x, y, w, roof, wall, night, kind, t) {
    var h = w * 0.62;
    ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.beginPath(); ctx.ellipse(x + 4, y + h / 2 + 3, w * 0.6, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = wall; ctx.fillRect(x - w / 2, y - h / 2, w, h);
    ctx.fillStyle = roof;
    ctx.beginPath(); ctx.moveTo(x - w / 2 - 4, y - h / 2 + 1); ctx.lineTo(x, y - h / 2 - w * 0.42); ctx.lineTo(x + w / 2 + 4, y - h / 2 + 1); ctx.closePath(); ctx.fill();
    // door
    ctx.fillStyle = '#7a5235'; ctx.fillRect(x - w * 0.09, y + h / 2 - h * 0.55, w * 0.18, h * 0.55);
    // windows, warm at night
    var lit = night > 0.3;
    ctx.fillStyle = lit ? '#ffd37a' : '#9cc3d6';
    ctx.fillRect(x - w * 0.36, y - h * 0.18, w * 0.16, w * 0.14);
    ctx.fillRect(x + w * 0.2, y - h * 0.18, w * 0.16, w * 0.14);
    if (kind === 'bakery') {
      ctx.fillStyle = '#e0a84a'; ctx.beginPath(); ctx.ellipse(x, y - h / 2 - w * 0.12, w * 0.12, w * 0.06, 0, 0, Math.PI * 2); ctx.fill();
      smoke(ctx, x + w * 0.28, y - h / 2 - w * 0.3, t, 'rgba(255,255,255,0.55)');
    } else if (kind === 'tea') {
      smoke(ctx, x - w * 0.25, y - h / 2 - w * 0.25, t + 2, 'rgba(255,255,255,0.5)');
      ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.arc(x + w * 0.5 + 6, y - h * 0.1, 3.5, 0, Math.PI * 2); ctx.fill(); // paper lantern
    } else if (kind === 'hut') {
      ctx.strokeStyle = 'rgba(80,60,40,0.6)'; ctx.lineWidth = 0.8;
      for (var k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(x + w / 2 + 2, y - h / 2 + k * 4); ctx.lineTo(x + w / 2 + 14, y + h / 2 - 6 + k * 2); ctx.stroke(); }
    }
  }

  function smoke(ctx, x, y, t, c) {
    ctx.fillStyle = c;
    for (var k = 0; k < 4; k++) {
      var p = ((t * 0.35 + k / 4) % 1);
      ctx.globalAlpha = 1 - p;
      ctx.beginPath(); ctx.arc(x + Math.sin(t + k * 2) * 3 + p * 6, y - p * 22, 2 + p * 4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function mill(ctx, x, farY, t, night, S) {
    var wx = x - 4, wy = farY + 8, r = 15;
    house(ctx, x, farY * 0.75, 40, '#8a5a3c', '#e8d6b5', night, 'mill', t);
    ctx.save(); ctx.translate(wx, wy); ctx.rotate(t * 0.8);
    ctx.strokeStyle = '#6b4a2e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    for (var k = 0; k < 8; k++) {
      var a = k / 8 * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * (r + 3), Math.sin(a) * (r + 3)); ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    for (k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(wx + 10 + k * 5, wy + r - 2 + Math.sin(t * 4 + k) * 2, 2, 0, Math.PI * 2); ctx.fill(); }
  }

  function market(ctx, x, y, W) {
    var cols = ['#d9534f', '#f0ad4e', '#5bc0de'];
    for (var k = 0; k < 2; k++) {
      var sx = x - 14 + k * 26, sy = y - k * 10;
      ctx.fillStyle = '#8b6a45'; ctx.fillRect(sx - 10, sy, 20, 10);
      for (var s = 0; s < 4; s++) { ctx.fillStyle = s % 2 ? '#fff' : cols[k]; ctx.fillRect(sx - 12 + s * 6, sy - 8, 6, 8); }
      ctx.fillStyle = ['#e74c3c', '#f1c40f', '#27ae60'][k]; ctx.beginPath(); ctx.arc(sx - 4, sy + 4, 2.5, 0, Math.PI * 2); ctx.arc(sx + 3, sy + 4, 2.5, 0, Math.PI * 2); ctx.fill();
    }
  }

  function bellTower(ctx, x, y, W, night) {
    ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.beginPath(); ctx.ellipse(x + 4, y + 22, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d8c9ac'; ctx.fillRect(x - 10, y - 20, 20, 42);
    ctx.fillStyle = '#7d4b3a'; ctx.beginPath(); ctx.moveTo(x - 14, y - 19); ctx.lineTo(x, y - 40); ctx.lineTo(x + 14, y - 19); ctx.closePath(); ctx.fill();
    ctx.fillStyle = night > 0.3 ? '#ffd37a' : '#3a2a22'; ctx.fillRect(x - 6, y - 14, 12, 12);
    ctx.fillStyle = '#d4a017'; ctx.beginPath(); ctx.arc(x, y - 7, 4, Math.PI, 0); ctx.fill();
  }

  function flowerBoxes(ctx, x, nearY, W) {
    var w = Math.min(W * 0.16, 70);
    [x - w / 2 - 12, x + w / 2 + 4].forEach(function (bx) {
      ctx.fillStyle = '#8b5a2b'; ctx.fillRect(bx, nearY + 6, 8, 18);
      for (var k = 0; k < 4; k++) {
        ctx.fillStyle = k % 2 ? '#e74c3c' : '#f4d03f';
        ctx.beginPath(); ctx.arc(bx + 4, nearY + 8 + k * 4.5, 2.6, 0, Math.PI * 2); ctx.fill();
      }
    });
  }

  function bridge(ctx, x, farY, nearY) {
    var w = 34;
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(x - w / 2 + 5, farY - 4, w, nearY - farY + 8);
    var g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    g.addColorStop(0, '#9c9486'); g.addColorStop(0.5, '#c9c0ae'); g.addColorStop(1, '#9c9486');
    ctx.fillStyle = g; ctx.fillRect(x - w / 2, farY - 10, w, nearY - farY + 20);
    ctx.strokeStyle = 'rgba(80,70,60,0.35)'; ctx.lineWidth = 1;
    for (var y = farY - 6; y < nearY + 10; y += 9) { ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x + w / 2, y); ctx.stroke(); }
    ctx.fillStyle = '#857d70'; ctx.fillRect(x - w / 2 - 2, farY - 10, 4, nearY - farY + 20); ctx.fillRect(x + w / 2 - 2, farY - 10, 4, nearY - farY + 20);
  }

  function ducks(ctx, W, farY, nearY, t) {
    var y = farY + (nearY - farY) * 0.18;
    var x = ((t * 9) % (W + 120)) - 60;
    for (var k = 0; k < 4; k++) {
      var dx = x - k * 16, s = k ? 0.6 : 1, bob = Math.sin(t * 3 + k) * 1;
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(dx - 10 * s, y + 4 * s); ctx.lineTo(dx - 18 * s, y + 7 * s); ctx.stroke();
      ctx.fillStyle = k ? '#f4d35e' : '#8a6a46';
      ctx.beginPath(); ctx.ellipse(dx, y + bob, 7 * s, 4.5 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = k ? '#f4d35e' : '#2e6b3a';
      ctx.beginPath(); ctx.arc(dx + 5 * s, y - 3 * s + bob, 3 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e67e22'; ctx.fillRect(dx + 7.5 * s, y - 3.5 * s + bob, 3 * s, 1.6 * s);
    }
  }

  function glows(ctx, W, H, farY, nearY, dockX, night, built, t) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    var lights = [];
    if (built.lantern) {
      var w = Math.min(W * 0.16, 70);
      lights.push([dockX - w / 2 - 6, farY - 10, 40], [dockX + w / 2 + 6, nearY + 10, 40], [dockX - w / 2 - 6, nearY + 10, 40]);
    }
    if (built.bakery) lights.push([W * 0.1, farY * 0.42, 34]);
    if (built.teahouse) lights.push([W * 0.9, farY * 0.36, 34]);
    if (built.bell) lights.push([W * 0.9, nearY + (H - nearY) * 0.5, 26]);
    if (built.fisher) lights.push([W * 0.09, farY * 0.86, 22]);
    lights.forEach(function (l, i) {
      var flick = 0.85 + Math.sin(t * 7 + i * 3) * 0.05 + Math.sin(t * 13 + i) * 0.04;
      var g = ctx.createRadialGradient(l[0], l[1], 0, l[0], l[1], l[2] * flick);
      g.addColorStop(0, 'rgba(255, 190, 100,' + (0.55 * night) + ')');
      g.addColorStop(1, 'rgba(255, 160, 80, 0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(l[0], l[1], l[2] * flick, 0, Math.PI * 2); ctx.fill();
      // reflection on the water
      if (l[1] < farY + 4 || l[1] > nearY - 4) {
        var ry = l[1] < farY + 4 ? farY + 14 : nearY - 14;
        ctx.fillStyle = 'rgba(255, 190, 110,' + (0.18 * night) + ')';
        ctx.fillRect(l[0] - 2 + Math.sin(t * 2 + i) * 2, ry - 8, 4, 16);
      }
    });
    if (built.lantern) {
      ctx.globalCompositeOperation = 'source-over';
      var w2 = Math.min(W * 0.16, 70);
      [[dockX - w2 / 2 - 6, farY - 10], [dockX + w2 / 2 + 6, nearY + 10], [dockX - w2 / 2 - 6, nearY + 10]].forEach(function (p) {
        ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.ellipse(p[0], p[1], 3.5, 4.5, 0, 0, Math.PI * 2); ctx.fill();
      });
    }
    ctx.restore();
  }

  function particles(ctx, W, H, season, night, t) {
    var i, x, y, p;
    if (season === 'winter') {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (i = 0; i < 40; i++) {
        p = (t * (0.04 + prand(i) * 0.04) + prand(i + 50)) % 1;
        x = prand(i + 60) * W + Math.sin(t + i) * 8; y = p * H;
        ctx.beginPath(); ctx.arc(x, y, 1 + prand(i + 70) * 1.5, 0, Math.PI * 2); ctx.fill();
      }
    } else if (season === 'autumn') {
      for (i = 0; i < 10; i++) {
        p = (t * (0.03 + prand(i) * 0.03) + prand(i + 50)) % 1;
        x = prand(i + 60) * W + Math.sin(t * 1.3 + i) * 20; y = p * H;
        ctx.save(); ctx.translate(x, y); ctx.rotate(t * 2 + i);
        ctx.fillStyle = ['#d35400', '#e67e22', '#c0392b'][i % 3];
        ctx.beginPath(); ctx.ellipse(0, 0, 4, 2, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
    } else if (season === 'spring' && night < 0.5) {
      for (i = 0; i < 10; i++) {
        p = (t * (0.025 + prand(i) * 0.02) + prand(i + 50)) % 1;
        x = (prand(i + 60) * W + p * 80) % W; y = p * H;
        ctx.save(); ctx.translate(x, y); ctx.rotate(t + i);
        ctx.fillStyle = 'rgba(247, 190, 210, 0.9)';
        ctx.beginPath(); ctx.ellipse(0, 0, 3, 1.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
    }
    if (night > 0.4 && season !== 'winter') {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (i = 0; i < 14; i++) {
        x = prand(i + 70) * W + Math.sin(t * 0.5 + i * 2) * 18;
        y = prand(i + 80) * H + Math.cos(t * 0.4 + i) * 14;
        var a = (Math.sin(t * 2 + i * 1.3) * 0.5 + 0.5) * night;
        var g = ctx.createRadialGradient(x, y, 0, x, y, 7);
        g.addColorStop(0, 'rgba(230, 255, 140,' + a + ')'); g.addColorStop(1, 'rgba(230,255,140,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
  }

  root.FerryScene = { draw: draw, FAR: FAR, NEAR: NEAR, nightness: nightness, SEASONS: SEASONS };
})(this);
