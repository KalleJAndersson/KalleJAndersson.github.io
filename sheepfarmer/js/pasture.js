/*
 * The pasture picture: placeholder art drawn on a canvas. Sheep wander about
 * and get fluffier as their wool grows back. Buildings appear on the skyline
 * as you buy them.
 */
(function (root) {
  'use strict';

  var MAX_DRAWN = 36;

  function create(canvas) {
    var ctx = canvas.getContext('2d');
    var W = canvas.width, H = canvas.height;
    var flock = [];
    var puffs = [];
    var seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }

    function addSheep() {
      flock.push({
        x: 30 + rnd() * (W - 60), y: 120 + rnd() * (H - 140),
        tx: 0, ty: 0, wait: rnd() * 3, face: rnd() < 0.5 ? -1 : 1,
        bob: rnd() * 6, size: 0.85 + rnd() * 0.3
      });
      var s = flock[flock.length - 1];
      s.tx = s.x; s.ty = s.y;
    }

    function skyline(state) {
      var items = [];
      if (state.upgrades.stall) items.push('⛺');
      if (state.land.farm) items.push('🏡');
      if (state.land.ranch) items.push('⛰️');
      if (state.workers.spinmill) items.push('🏭');
      if (state.workers.textile) items.push('🏢');
      if (state.workers.factory) items.push('🏗️');
      if (state.upgrades.boutique) items.push('🛍️');
      if (state.workers.megaplant) items.push('🌐');
      if (state.workers.broker) items.push('🚢');
      return items;
    }

    function drawBackground(state) {
      var sky = ctx.createLinearGradient(0, 0, 0, 90);
      sky.addColorStop(0, '#9fd3f0');
      sky.addColorStop(1, '#d9f0fa');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, 90);
      ctx.fillStyle = '#8cc965';
      ctx.beginPath();
      ctx.moveTo(0, 95);
      ctx.quadraticCurveTo(W * 0.3, 60, W * 0.6, 88);
      ctx.quadraticCurveTo(W * 0.85, 105, W, 80);
      ctx.lineTo(W, H); ctx.lineTo(0, H);
      ctx.fill();
      ctx.fillStyle = '#76b852';
      ctx.fillRect(0, 100, W, H - 100);

      // Skyline: your growing business in the distance.
      var items = skyline(state);
      ctx.font = '22px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      for (var i = 0; i < items.length; i++) ctx.fillText(items[i], 40 + i * 42, 92);
      if (!items.length) ctx.fillText('🛖', 40, 92);

      // Fence.
      ctx.strokeStyle = '#8b6b43';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 108); ctx.lineTo(W, 108);
      ctx.moveTo(0, 116); ctx.lineTo(W, 116);
      for (var x = 8; x < W; x += 28) { ctx.moveTo(x, 100); ctx.lineTo(x, 122); }
      ctx.stroke();
    }

    function drawSheep(s, fluff, t) {
      var bob = Math.sin(t * 3 + s.bob) * (s.moving ? 1.5 : 0.3);
      var r = (9 + 7 * fluff) * s.size;
      var x = s.x, y = s.y + bob;
      // Legs.
      ctx.strokeStyle = '#333';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - r * 0.5, y + r * 0.4); ctx.lineTo(x - r * 0.5, y + r * 0.4 + 8);
      ctx.moveTo(x + r * 0.5, y + r * 0.4); ctx.lineTo(x + r * 0.5, y + r * 0.4 + 8);
      ctx.stroke();
      // Body: a cloud of puffs, whiter when woolly.
      var shade = Math.round(205 + 50 * fluff);
      ctx.fillStyle = 'rgb(' + shade + ',' + shade + ',' + (shade - 10) + ')';
      for (var i = 0; i < 6; i++) {
        var a = i / 6 * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.35, r * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
      // Head.
      ctx.fillStyle = '#3a3330';
      ctx.beginPath();
      ctx.ellipse(x + s.face * (r + 3), y - 3, 5 * s.size, 6 * s.size, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillRect(x + s.face * (r + 4), y - 5, 1.5, 1.5);
    }

    function draw(state, dt, t) {
      var want = Math.min(MAX_DRAWN, Math.max(0, Math.floor(state.sheep)));
      while (flock.length < want) addSheep();
      if (flock.length > want) flock.length = want;

      var fluff = state.sheep > 0 ? Math.min(1, state.fleece / Math.max(1e-9, root.SheepRules.fleeceCap(state))) : 0;

      flock.forEach(function (s) {
        s.wait -= dt;
        if (s.wait <= 0) {
          s.tx = Math.max(25, Math.min(W - 25, s.x + (rnd() - 0.5) * 120));
          s.ty = Math.max(132, Math.min(H - 18, s.y + (rnd() - 0.5) * 60));
          s.wait = 2 + rnd() * 5;
        }
        var dx = s.tx - s.x, dy = s.ty - s.y, d = Math.sqrt(dx * dx + dy * dy);
        s.moving = d > 1;
        if (s.moving) {
          var step = Math.min(d, 14 * dt);
          s.x += dx / d * step; s.y += dy / d * step;
          if (Math.abs(dx) > 2) s.face = dx > 0 ? 1 : -1;
        }
      });

      drawBackground(state);
      flock.slice().sort(function (a, b) { return a.y - b.y; }).forEach(function (s) { drawSheep(s, fluff, t); });

      if (state.sheep > MAX_DRAWN) {
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.fillRect(W - 128, H - 26, 122, 20);
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('+ ' + root.SheepUI.fmt(state.sheep - MAX_DRAWN, true) + ' more sheep', W - 67, H - 11);
      }

      // Floating "+wool" texts.
      for (var i = puffs.length - 1; i >= 0; i--) {
        var p = puffs[i];
        p.life -= dt;
        if (p.life <= 0) { puffs.splice(i, 1); continue; }
        p.y -= 30 * dt;
        ctx.globalAlpha = Math.min(1, p.life * 2);
        ctx.fillStyle = '#3b2a12';
        ctx.font = 'bold 15px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(p.text, p.x, p.y);
        ctx.globalAlpha = 1;
      }
    }

    function puff(x, y, text) {
      if (x == null) {
        var s = flock.length ? flock[Math.floor(rnd() * flock.length)] : { x: W / 2, y: H / 2 };
        x = s.x; y = s.y - 18;
      }
      puffs.push({ x: x, y: y, text: text, life: 1 });
      if (puffs.length > 30) puffs.shift();
    }

    return { draw: draw, puff: puff };
  }

  root.SheepPasture = { create: create };
})(this);
