/* Before the Tide: drawing, screens and input. Rules live in rules.js, sounds in audio.js. */
(function () {
  'use strict';
  var R = window.SandRules, A = window.BeachAudio;
  var W = R.W, H = R.H, N = R.N, CS = 10, CW = 960, CH = 600;
  var LW = 480, LH = 300;   // the sand is drawn at this size and smoothed up, which keeps it soft
  var SAVE_KEY = 'beforeTheTide.v1';

  function $(id) { return document.getElementById(id); }
  var canvas = $('view'), ctx = canvas.getContext('2d');
  var lo = document.createElement('canvas'); lo.width = LW; lo.height = LH;
  var lctx = lo.getContext('2d'), img = lctx.createImageData(LW, LH), px = img.data;

  /* ---------- save ---------- */
  var save = load();
  function load() {
    var d = { day: 1, bestDay: 1, jar: {}, postcards: [], sound: true, music: true, seenHelp: false };
    try { var s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s) for (var k in s) d[k] = s[k]; } catch (e) { /* first visit */ }
    return d;
  }
  function persist() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); }
    catch (e) { if (save.postcards.length > 4) { save.postcards.shift(); persist(); } }
  }
  A.setSound(save.sound); A.setMusic(save.music);

  /* ---------- state ---------- */
  var st = null, screen = 'title', tool = 'build', speed = 2, acc = 0, doneTimer = -1;
  var pocket = [], pointer = { x: 48, y: 30, down: false, inside: false }, time = 0;
  var crab = null, gulls = [], clouds = [], sparkles = [], floaters = [], gullTimer = 3;
  var grass = [];
  var dug = 0, piled = 0;   // sand dug and piled today, read by the guided start (js/guide.js)
  // tells the guided start what the player just did
  function emit(type, data) { if (window.TideGuide) window.TideGuide.event(type, data); }
  function guiding() { return !!(window.TideGuide && window.TideGuide.running()); }

  /* ---------- precomputed sampling for the soft sand image ---------- */
  var colX0 = new Int32Array(LW), colFx = new Float32Array(LW), rowY0 = new Int32Array(LH), rowFy = new Float32Array(LH);
  (function () {
    for (var x = 0; x < LW; x++) { var g = (x + 0.5) * W / LW - 0.5, x0 = Math.max(0, Math.min(W - 2, Math.floor(g))); colX0[x] = x0; colFx[x] = Math.max(0, Math.min(1, g - x0)); }
    for (var y = 0; y < LH; y++) { var gy = (y + 0.5) * H / LH - 0.5, y0 = Math.max(0, Math.min(H - 2, Math.floor(gy))); rowY0[y] = y0; rowFy[y] = Math.max(0, Math.min(1, gy - y0)); }
  })();
  var speck = new Float32Array(LW * LH);
  for (var si = 0; si < speck.length; si++) speck[si] = Math.random() * 2 - 1;
  var SH = new Float32Array(N);

  for (var gi = 0; gi < 70; gi++) {
    var gx = Math.random() * CW, gy = Math.random() * 55;
    if (gx > 20 && gx < 240 && gy > 5) continue;
    grass.push({ x: gx, y: gy, n: 3 + Math.floor(Math.random() * 4), s: 0.7 + Math.random() * 0.6, p: Math.random() * 6 });
  }
  for (var ci = 0; ci < 4; ci++) clouds.push({ x: Math.random() * 1300 - 150, y: Math.random() * 600, r: 120 + Math.random() * 140, v: 6 + Math.random() * 6 });

  /* ---------- drawing the beach ---------- */
  function renderSand() {
    var h = st.h, wet = st.wet, D = st.depth, i, x, y;
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      i = y * W + x;
      var l = x > 0 ? h[i - 1] : h[i], r = x < W - 1 ? h[i + 1] : h[i], u = y > 0 ? h[i - W] : h[i], d = y < H - 1 ? h[i + W] : h[i];
      SH[i] = (r - l) + (d - u);
    }
    var tt = time, p = 0;
    for (var py = 0; py < LH; py++) {
      var y0 = rowY0[py], fy = rowFy[py], gy1 = 1 - fy;
      for (var qx = 0; qx < LW; qx++, p++) {
        var x0 = colX0[qx], fx = colFx[qx], gx1 = 1 - fx;
        var a = y0 * W + x0, b = a + 1, c = a + W, e = c + 1;
        var w00 = gx1 * gy1, w10 = fx * gy1, w01 = gx1 * fy, w11 = fx * fy;
        var hv = h[a] * w00 + h[b] * w10 + h[c] * w01 + h[e] * w11;
        var wv = wet[a] * w00 + wet[b] * w10 + wet[c] * w01 + wet[e] * w11;
        var dv = D[a] * w00 + D[b] * w10 + D[c] * w01 + D[e] * w11;
        var sv = SH[a] * w00 + SH[b] * w10 + SH[c] * w01 + SH[e] * w11;
        var sp = speck[p];
        // sand: dry is pale cream, wet is a warm toffee, built-up sand a touch lighter
        var rr = 245 - 32 * wv, gg = 228 - 40 * wv, bb = 192 - 50 * wv;
        if (hv > 0) { rr += 6 * Math.min(1, hv); gg += 6 * Math.min(1, hv); bb += 8 * Math.min(1, hv); }
        else if (hv < 0) { rr += 30 * hv; gg += 34 * hv; bb += 30 * hv; }
        var lit = 1 + Math.max(-0.3, Math.min(0.22, sv * 0.5));
        // a soft outline where built sand meets the beach, so walls read as shapes
        var rim = hv - 0.1; if (rim > -0.06 && rim < 0.06) lit -= (0.06 - Math.abs(rim)) * 1.2;
        rr = rr * lit + sp * 5; gg = gg * lit + sp * 5; bb = bb * lit + sp * 4;
        if (py < 18) { var dune = (18 - py) / 18; gg += 4 * dune; bb -= 6 * dune; }
        if (dv > 0) {
          // water: clear and pale in the shallows, deeper teal further out, foam at the edge
          var deep = Math.min(1, dv * 1.6), al = Math.min(0.9, 0.3 + dv * 2.2);
          var wr = 172 - 100 * deep, wg = 230 - 62 * deep, wb = 220 - 20 * deep;
          var shimmer = Math.sin(tt * 1.7 + qx * 0.21 + py * 0.13) * Math.sin(tt * 1.1 - qx * 0.07 + py * 0.31);
          wr += shimmer * 7 + sv * 20; wg += shimmer * 7 + sv * 20; wb += shimmer * 6 + sv * 16;
          rr = rr * (1 - al) + wr * al; gg = gg * (1 - al) + wg * al; bb = bb * (1 - al) + wb * al;
          var edge = 0.03 + 0.012 * Math.sin(tt * 2.3 + qx * 0.35 + py * 0.2) + sp * 0.006;
          if (dv < edge) { var f = 1 - dv / edge; f = f * f * 0.85; rr += (255 - rr) * f; gg += (255 - gg) * f; bb += (252 - bb) * f; }
        } else if (dv > -0.025) {
          // a thin glossy line where the water just left
          var gl = (1 + dv / 0.025) * 0.25 * wv; rr += 20 * gl; gg += 25 * gl; bb += 30 * gl;
        }
        var o = p * 4;
        px[o] = rr; px[o + 1] = gg; px[o + 2] = bb; px[o + 3] = 255;
      }
    }
    lctx.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(lo, 0, 0, CW, CH);
  }

  function evening() { return st ? R.tideProgress(st) : 0; }

  function drawSky() {
    // warm light that slides from afternoon to sunset as the tide comes and goes
    var e = evening();
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    var dusk = Math.max(0, (e - 0.8) / 0.2);
    var r = Math.round(255 - 12 * dusk), g = Math.round(250 - 30 * e - 8 * dusk), b = Math.round(240 - 50 * e + 22 * dusk);
    ctx.fillStyle = 'rgb(' + r + ',' + g + ',' + b + ')';
    ctx.fillRect(0, 0, CW, CH);
    ctx.globalCompositeOperation = 'source-over';
    var grad = ctx.createLinearGradient(0, 0, 0, CH);
    grad.addColorStop(0, 'rgba(255,236,190,' + (0.12 + 0.12 * e) + ')');
    grad.addColorStop(1, 'rgba(255,190,170,' + (0.06 * e) + ')');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, CW, CH);
    ctx.restore();
  }

  function drawClouds(dt) {
    for (var k = 0; k < clouds.length; k++) {
      var c = clouds[k];
      c.x += c.v * dt;
      if (c.x - c.r > CW + 100) { c.x = -c.r - 100; c.y = Math.random() * CH; }
      var g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, c.r);
      g.addColorStop(0, 'rgba(70,60,90,0.07)'); g.addColorStop(1, 'rgba(70,60,90,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(c.x, c.y, c.r * 1.4, c.r, 0, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawGrass() {
    ctx.save(); ctx.lineCap = 'round';
    for (var k = 0; k < grass.length; k++) {
      var g = grass[k];
      for (var b = 0; b < g.n; b++) {
        var ang = -Math.PI / 2 + (b - g.n / 2) * 0.28 + Math.sin(time * 1.3 + g.p) * 0.08;
        var len = (10 + b % 3 * 4) * g.s;
        ctx.strokeStyle = b % 2 ? '#9fb873' : '#86a463'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(g.x, g.y + 6);
        ctx.quadraticCurveTo(g.x + Math.cos(ang) * len * 0.5, g.y + 6 + Math.sin(ang) * len * 0.6, g.x + Math.cos(ang) * len, g.y + 6 + Math.sin(ang) * len);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawScenery() {
    var S = R.SCENERY, x0 = S.x0 * CS + 6, y0 = S.y0 * CS + 8;
    ctx.save();
    // towel
    ctx.translate(x0 + 40, y0 + 46); ctx.rotate(-0.08);
    ctx.fillStyle = 'rgba(90,70,40,0.12)'; roundRect(-36, -26, 120, 60, 6); ctx.fill();
    var cols = ['#f7b2a8', '#fff6ea', '#8fcfc8', '#fff6ea'];
    for (var k = 0; k < 8; k++) { ctx.fillStyle = cols[k % 4]; ctx.fillRect(-40 + k * 15, -30, 15, 58); }
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2; ctx.strokeRect(-40, -30, 120, 58);
    ctx.restore();
    // parasol shadow and parasol
    var cx = x0 + 145, cy = y0 + 30;
    ctx.fillStyle = 'rgba(80,60,40,0.16)'; ctx.beginPath(); ctx.ellipse(cx + 18, cy + 22, 46, 34, 0, 0, Math.PI * 2); ctx.fill();
    for (var s = 0; s < 8; s++) {
      ctx.fillStyle = s % 2 ? '#fff4e2' : '#f2a65a';
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, 40, s * Math.PI / 4, (s + 1) * Math.PI / 4); ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(160,100,50,0.4)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(cx, cy, 40, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#c47d3c'; ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill();
    // a little red bucket and a cup of something cold
    ctx.fillStyle = 'rgba(80,60,40,0.18)'; ctx.beginPath(); ctx.ellipse(x0 + 108, y0 + 82, 13, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8746a'; ctx.beginPath(); ctx.arc(x0 + 104, y0 + 78, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c95a52'; ctx.beginPath(); ctx.arc(x0 + 104, y0 + 78, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e9cf94'; ctx.beginPath(); ctx.arc(x0 + 104, y0 + 78, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#9fd3e3'; ctx.beginPath(); ctx.arc(x0 + 132, y0 + 84, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f6e27a'; ctx.beginPath(); ctx.arc(x0 + 131, y0 + 83, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  var FLAG = ['#f28b82', '#8fcfc8', '#ffd166', '#b8a1e3', '#8ec5ff', '#ffadd2'];
  function drawTowers() {
    for (var k = 0; k < st.towers.length; k++) {
      var tw = st.towers[k], x = tw.x * CS, y = tw.y * CS, rad = R.TOWER_R * CS * 0.72;
      if (tw.standing) {
        var health = Math.max(0, Math.min(1, (tw.now / tw.init - 0.5) * 2));
        // the flat, bucket-pressed top of the tower
        var tr = rad * (0.75 + 0.25 * health), tg = ctx.createRadialGradient(x - tr * 0.35, y - tr * 0.35, 1, x, y, tr * 1.15);
        tg.addColorStop(0, 'rgba(255,246,222,0.95)'); tg.addColorStop(0.8, 'rgba(240,219,175,0.9)'); tg.addColorStop(1, 'rgba(200,165,110,0)');
        ctx.fillStyle = tg; ctx.beginPath(); ctx.arc(x, y, tr * 1.15, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(160,120,70,' + (0.25 * health) + ')'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(x, y, tr * 0.55, 0, Math.PI * 2); ctx.stroke();
        // crenellations on the rim
        for (var c = 0; c < 8; c++) {
          if (health < 0.6 && c % 3 === 1) continue;
          var a = c / 8 * Math.PI * 2 + 0.2, cx = x + Math.cos(a) * rad, cy = y + Math.sin(a) * rad;
          ctx.fillStyle = 'rgba(120,90,50,0.25)'; ctx.fillRect(cx - 2.5, cy - 0.5, 6, 6);
          ctx.fillStyle = '#f6e4bd'; ctx.fillRect(cx - 3.5, cy - 3.5, 6, 6);
        }
        // pole shadow, pole, flag
        var sway = Math.sin(time * 2.2 + k) * 0.08;
        ctx.strokeStyle = 'rgba(90,60,30,0.22)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 16, y + 12); ctx.stroke();
        var tx = x + 3 + sway * 10, ty = y - 26 * (0.5 + 0.5 * health);
        ctx.strokeStyle = '#8a6a45'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(tx, ty); ctx.stroke();
        var wave = Math.sin(time * 5 + k * 1.7) * 2.5;
        ctx.fillStyle = FLAG[tw.color];
        ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(tx + 7, ty + 1 + wave, tx + 14, ty + 4 + wave * 0.6);
        ctx.quadraticCurveTo(tx + 7, ty + 6 - wave * 0.4, tx, ty + 9); ctx.closePath(); ctx.fill();
      } else {
        // the flag lies on the sand where the tower was
        ctx.save(); ctx.translate(x + 4, y + 3); ctx.rotate(0.5 + k);
        ctx.strokeStyle = '#8a6a45'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(10, 0); ctx.stroke();
        ctx.fillStyle = FLAG[tw.color]; ctx.globalAlpha = 0.85;
        ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(20, 3); ctx.lineTo(10, 7); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    }
  }

  function drawShell(c, type, x, y, s, rot) {
    c.save(); c.translate(x, y); c.rotate(rot || 0); c.scale(s, s);
    c.fillStyle = 'rgba(90,60,30,0.18)'; c.beginPath(); c.ellipse(1.5, 2, 6, 4.5, 0, 0, Math.PI * 2); c.fill();
    if (type === 'scallop') {
      c.fillStyle = '#ffc9a8'; c.beginPath(); c.moveTo(0, 5); c.arc(0, 0, 7, Math.PI * 1.08, Math.PI * 1.92); c.closePath(); c.fill();
      c.strokeStyle = '#e59a78'; c.lineWidth = 0.8;
      for (var k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(0, 5); c.lineTo(k * 2.6, -5.5); c.stroke(); }
      c.fillStyle = '#f2b08f'; c.fillRect(-2, 4, 4, 2.5);
    } else if (type === 'spiral') {
      c.fillStyle = '#f3e1c4'; c.beginPath(); c.ellipse(0, 0, 4, 7, 0.3, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#b98d5f'; c.lineWidth = 0.9;
      c.beginPath(); for (var a = 0; a < 12; a += 0.2) { var r = 0.5 + a * 0.33; c.lineTo(Math.cos(a) * r * 0.6, -3 + Math.sin(a) * r * 0.35 + a * 0.6); } c.stroke();
    } else if (type === 'star') {
      c.fillStyle = '#f59c74'; c.beginPath();
      for (var p = 0; p < 10; p++) { var ang = p * Math.PI / 5 - Math.PI / 2, rr = p % 2 ? 2.6 : 7; c.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr); }
      c.closePath(); c.fill();
      c.fillStyle = '#ffd0b5'; for (var q = 0; q < 5; q++) { var aa = q * Math.PI * 2 / 5 - Math.PI / 2; c.fillRect(Math.cos(aa) * 3.5 - 0.6, Math.sin(aa) * 3.5 - 0.6, 1.2, 1.2); }
    } else if (type === 'glass') {
      c.fillStyle = 'rgba(140,210,170,0.85)'; c.beginPath(); c.moveTo(-5, -2); c.quadraticCurveTo(-3, -6, 3, -4); c.quadraticCurveTo(7, 0, 3, 4); c.quadraticCurveTo(-4, 6, -5, -2); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.ellipse(-1, -2, 2, 1, -0.5, 0, Math.PI * 2); c.fill();
    } else {
      c.fillStyle = '#fbd3dc'; c.beginPath(); c.arc(0, 0, 5.5, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#e9a5b5'; c.lineWidth = 0.8;
      for (var m = -2; m <= 2; m++) { c.beginPath(); c.moveTo(m * 2, -5); c.lineTo(m * 2.2, 5); c.stroke(); }
    }
    c.restore();
  }

  function drawShells() {
    for (var k = 0; k < st.shells.length; k++) {
      var s = st.shells[k], bob = 1 + 0.06 * Math.sin(time * 3 + k);
      drawShell(ctx, s.type, s.x * CS, s.y * CS, 1.15 * bob, s.rot);
      // a soft glint so shells are easy to spot
      var gl = (Math.sin(time * 2 + k * 2.1) + 1) / 2;
      if (gl > 0.85) { ctx.fillStyle = 'rgba(255,255,255,' + ((gl - 0.85) * 5) + ')'; ctx.beginPath(); ctx.arc(s.x * CS + 4, s.y * CS - 5, 2, 0, Math.PI * 2); ctx.fill(); }
    }
    for (var d = 0; d < st.decor.length; d++) { var dc = st.decor[d]; drawShell(ctx, dc.type, dc.x * CS, dc.y * CS, 0.9, d * 1.3); }
  }

  /* ---------- the crab and the gulls ---------- */
  function newCrab() { return { x: 70 * CS, y: (R.rowForHeight(0.75)) * CS, tx: 0, ty: 0, wait: 2, wave: 0, step: 0 }; }
  function updateCrab(dt) {
    if (!crab) crab = newCrab();
    var gx = Math.floor(crab.x / CS), gy = Math.floor(crab.y / CS);
    var i = Math.max(0, Math.min(N - 1, gy * W + gx));
    crab.wave = Math.max(0, crab.wave - dt);
    if (st.flooded[i]) { crab.ty = crab.y - 40; crab.tx = crab.x + (Math.random() - 0.5) * 20; crab.wait = 0; }
    if (crab.wait > 0) { crab.wait -= dt; return; }
    var dx = crab.tx - crab.x, dy = crab.ty - crab.y, d = Math.hypot(dx, dy);
    if (d < 3 || !crab.tx) {
      // wander to a spot just above the waterline
      var tries = 0;
      do {
        crab.tx = Math.max(30, Math.min(CW - 30, crab.x + (Math.random() - 0.5) * 260));
        var col = Math.floor(crab.tx / CS), line = H - 1;
        while (line > 0 && st.flooded[line * W + col]) line--;
        crab.ty = (line - 2 - Math.random() * 6) * CS;
        tries++;
      } while (tries < 5 && R.isScenery(Math.floor(crab.tx / CS), Math.floor(crab.ty / CS)));
      crab.wait = 1 + Math.random() * 4;
      return;
    }
    var sp = 34 * dt;
    crab.x += dx / d * Math.min(sp, d); crab.y += dy / d * Math.min(sp, d); crab.step += dt * 14;
  }
  function drawCrab() {
    if (!crab) return;
    var x = crab.x, y = crab.y, legs = Math.sin(crab.step) * 1.5, claw = crab.wave > 0 ? Math.sin(time * 14) * 3 - 3 : 0;
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = 'rgba(90,60,30,0.2)'; ctx.beginPath(); ctx.ellipse(2, 3, 10, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d9694f'; ctx.lineWidth = 1.5;
    for (var k = 0; k < 3; k++) {
      ctx.beginPath(); ctx.moveTo(-5, -1 + k * 2.5); ctx.lineTo(-11, 1 + k * 3 + (k % 2 ? legs : -legs)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(5, -1 + k * 2.5); ctx.lineTo(11, 1 + k * 3 + (k % 2 ? -legs : legs)); ctx.stroke();
    }
    ctx.fillStyle = '#f07c5e'; ctx.beginPath(); ctx.ellipse(0, 0, 8, 5.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f59a7e'; ctx.beginPath(); ctx.ellipse(-1, -1.5, 5, 2.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f07c5e';
    ctx.beginPath(); ctx.arc(-9, -6 + claw, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(9, -6 + claw, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3d2a20'; ctx.beginPath(); ctx.arc(-2.5, -5.5, 1.4, 0, Math.PI * 2); ctx.arc(2.5, -5.5, 1.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  function spawnGulls() {
    var n = 1 + Math.floor(Math.random() * 3), fromLeft = Math.random() < 0.5, y = 60 + Math.random() * 380;
    for (var k = 0; k < n; k++) gulls.push({ x: fromLeft ? -40 - k * 50 : CW + 40 + k * 50, y: y + k * 22 - Math.random() * 30, vx: (fromLeft ? 1 : -1) * (55 + Math.random() * 25), vy: (Math.random() - 0.5) * 12, ph: Math.random() * 6, alt: 0.6 + Math.random() * 0.5 });
    A.gull(fromLeft ? -0.6 : 0.6);
  }
  function updateGulls(dt) {
    gullTimer -= dt;
    if (gullTimer <= 0) { gullTimer = 10 + Math.random() * 16; spawnGulls(); }
    for (var k = gulls.length - 1; k >= 0; k--) {
      var g = gulls[k]; g.x += g.vx * dt; g.y += g.vy * dt + Math.sin(time + k) * 0.2; g.ph += dt * 6;
      if (g.x < -120 || g.x > CW + 120) gulls.splice(k, 1);
    }
  }
  function drawGull(g, shadow) {
    var flap = Math.sin(g.ph) * 0.5, dir = g.vx > 0 ? 1 : -1, sx = shadow ? g.alt * 60 : 0, sy = shadow ? g.alt * 45 : 0;
    ctx.save(); ctx.translate(g.x + sx, g.y + sy); ctx.scale(dir, 1);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = shadow ? 'rgba(60,50,40,0.13)' : '#fdfcf8'; ctx.lineWidth = shadow ? 4 : 3.4;
    ctx.beginPath(); ctx.moveTo(-14, -4 - flap * 10); ctx.quadraticCurveTo(-6, -6 - flap * 4, 0, 0); ctx.quadraticCurveTo(6, -6 - flap * 4, 14, -4 - flap * 10); ctx.stroke();
    if (!shadow) {
      ctx.strokeStyle = '#8e939b'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-14, -4 - flap * 10); ctx.lineTo(-11, -4.5 - flap * 8); ctx.moveTo(14, -4 - flap * 10); ctx.lineTo(11, -4.5 - flap * 8); ctx.stroke();
      ctx.fillStyle = '#fdfcf8'; ctx.beginPath(); ctx.ellipse(1, 0, 5, 2.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f2b544'; ctx.fillRect(5.5, -0.8, 3, 1.4);
    }
    ctx.restore();
  }

  function updateSparkles(dt) {
    if (Math.random() < dt * 6) {
      var i = Math.floor(Math.random() * N);
      if (st.flooded[i] && st.depth[i] > 0.08) sparkles.push({ x: (i % W + Math.random()) * CS, y: (Math.floor(i / W) + Math.random()) * CS, life: 0.7 });
    }
    for (var k = sparkles.length - 1; k >= 0; k--) { sparkles[k].life -= dt; if (sparkles[k].life <= 0) sparkles.splice(k, 1); }
  }
  function drawSparkles() {
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2;
    for (var k = 0; k < sparkles.length; k++) {
      var s = sparkles[k], a = Math.sin(s.life / 0.7 * Math.PI), r = 3 * a;
      ctx.globalAlpha = a * 0.9;
      ctx.beginPath(); ctx.moveTo(s.x - r, s.y); ctx.lineTo(s.x + r, s.y); ctx.moveTo(s.x, s.y - r); ctx.lineTo(s.x, s.y + r); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function floatText(x, y, text, color) { floaters.push({ x: x, y: y, text: text, color: color || '#fff8ec', life: 1.4 }); }
  function drawFloaters(dt) {
    ctx.font = 'bold 15px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center';
    for (var k = floaters.length - 1; k >= 0; k--) {
      var f = floaters[k]; f.life -= dt; f.y -= 22 * dt;
      if (f.life <= 0) { floaters.splice(k, 1); continue; }
      ctx.globalAlpha = Math.min(1, f.life);
      ctx.fillStyle = 'rgba(74,56,38,0.5)'; ctx.fillText(f.text, f.x + 1, f.y + 1);
      ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawCursor() {
    if (screen !== 'play' || !pointer.inside) return;
    var x = pointer.x * CS, y = pointer.y * CS;
    ctx.save(); ctx.lineWidth = 2;
    if (tool === 'tower') {
      var ok = R.canPlaceTower(st, pointer.x, pointer.y).ok;
      ctx.strokeStyle = ok ? 'rgba(255,255,255,0.9)' : 'rgba(220,110,90,0.8)';
      ctx.fillStyle = ok ? 'rgba(255,255,255,0.18)' : 'rgba(220,110,90,0.12)';
      ctx.beginPath(); ctx.arc(x, y, R.TOWER_R * CS, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (tool === 'shell') {
      if (pocket.length) drawShell(ctx, pocket[0], x, y, 1.2, 0);
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.stroke();
    } else {
      var r = (tool === 'dig' ? R.DIG_R : tool === 'pat' ? R.PAT_R : R.BUILD_R) * CS;
      ctx.setLineDash([5, 4]); ctx.lineDashOffset = -time * 12;
      ctx.strokeStyle = tool === 'dig' ? 'rgba(80,140,150,0.9)' : tool === 'pat' ? 'rgba(200,130,110,0.9)' : 'rgba(255,255,255,0.95)';
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  function render(dt) {
    renderSand();
    drawClouds(dt);
    drawGrass();
    drawScenery();
    drawShells();
    drawTowers();
    drawSparkles();
    drawCrab();
    for (var k = 0; k < gulls.length; k++) drawGull(gulls[k], true);
    drawSky();
    for (var g = 0; g < gulls.length; g++) drawGull(gulls[g], false);
    drawFloaters(dt);
    drawCursor();
  }

  /* ---------- a ready-made castle for the title screen ---------- */
  function demoBeach() {
    var b = R.createBeach({ day: 1, seed: 4242 });
    b.sand = 99;
    var y = R.rowForHeight(1.05) + 0.5;
    for (var x = 36; x <= 60; x += 0.5) R.applyDig(b, x, y + 8, 0.35);
    for (var p = 0; p < 2; p++) for (var x2 = 38; x2 <= 58; x2 += 0.5) R.applyBuild(b, x2, y + 4.5, 0.14);
    for (var p2 = 0; p2 < 2; p2++) for (var yy = y - 3; yy <= y + 4.5; yy += 0.5) { R.applyBuild(b, 38, yy, 0.12); R.applyBuild(b, 58, yy, 0.12); }
    for (var x3 = 38; x3 <= 58; x3 += 1) R.applyPat(b, x3, y + 4.5, 0.3);
    b.sand = 99;
    R.placeTower(b, 42, y + 0.5); R.placeTower(b, 54, y + 0.5); R.placeTower(b, 48, y - 2.5);
    R.placeDecor(b, 45, y + 4.5, 'scallop'); R.placeDecor(b, 51, y + 4.5, 'star');
    for (var s = 0; s < 60; s++) R.step(b);
    return b;
  }

  /* ---------- HUD ---------- */
  var hudEls = { day: $('dayText'), phase: $('phaseText'), fill: $('tideFill'), sun: $('sunIcon'), sand: $('sandText'), pocket: $('pocketCount'), main: $('mainBtn'), hint: $('hint') };
  var PHASE_TEXT = { build: 'Low tide. No rush at all.', rise: 'The tide is coming in', high: 'High tide', ebb: 'The tide is going out', done: 'Sunset' };
  function updateHud() {
    hudEls.day.textContent = 'Day ' + st.day + ' of summer';
    hudEls.phase.textContent = PHASE_TEXT[st.phase];
    var e = R.tideProgress(st);
    hudEls.fill.style.width = (e * 100).toFixed(1) + '%';
    hudEls.sun.style.background = e < 0.6 ? '#ffcf5a' : e < 0.9 ? '#ffab5e' : '#f78c7c';
    var scoops = Math.floor(st.sand * 10);
    hudEls.sand.textContent = scoops;
    hudEls.sand.parentNode.parentNode.classList.toggle('low', scoops < R.TOWER_COST * 10);
    hudEls.pocket.textContent = pocket.length;
    hudEls.main.textContent = st.phase === 'build' ? 'Let the tide come in' : 'Speed ×' + speed;
    hudEls.hint.textContent = hintText();
    hudEls.hint.classList.toggle('hidden', guiding());
  }
  function hintText() {
    if (st.phase === 'build') {
      if (!st.towers.length) return 'Turn your bucket over on the darker, damp sand to make a tower (3). Dry sand up top is too crumbly.';
      if (st.sand < R.TOWER_COST && R.castleVolume(st) < 15) return 'Your bucket is nearly empty. Dig a moat (2) and the sand goes straight into it.';
      if (R.castleVolume(st) < 20 + st.towers.length * 14) return 'Pile up a wall (1) between your towers and the sea, then pat it firm (4).';
      if (!st.decor.length && pocket.length) return 'Press a shell into the walls (5). Purely for looks, and very important.';
      return 'When it feels done, let the tide come in. You can keep patching walls while it rises.';
    }
    if (st.phase === 'rise') return 'Keep patching the walls if you like. Moats calm the waves, patted sand holds longer.';
    if (st.phase === 'high') return 'High tide. Hold on, little castle.';
    if (st.phase === 'ebb') return 'The sea is heading back out. Nearly sunset.';
    return 'What a day.';
  }

  var toastTimer = 0;
  function toast(text) { var t = $('toast'); t.textContent = text; t.classList.remove('hidden'); toastTimer = 2.4; }

  function selectTool(name) {
    tool = name;
    var btns = document.querySelectorAll('.tool');
    for (var k = 0; k < btns.length; k++) btns[k].classList.toggle('active', btns[k].getAttribute('data-tool') === name);
    emit('tool', { tool: name });
  }

  /* ---------- screens ---------- */
  function show(name) {
    screen = name;
    ['title', 'postcard', 'scrapbook', 'help'].forEach(function (s) { $(s).classList.toggle('hidden', s !== name); });
    $('hud').classList.toggle('hidden', name !== 'play');
    canvas.style.cursor = name === 'play' ? 'none' : 'default';
  }

  function showTitle() {
    st = demoBeach(); crab = null; pocket = [];
    $('playBtn').textContent = (save.day > 1 ? 'Back to the beach (day ' + save.day + ')' : 'Go to the beach') + ' ▶';
    $('newSummerBtn').classList.toggle('hidden', save.day <= 1);
    show('title');
  }

  function startDay(day, seed) {
    st = R.createBeach({ day: day, seed: seed || ((Date.now() & 0xffff) + day * 7919) });
    pocket = []; speed = 2; acc = 0; doneTimer = -1; crab = null; floaters = []; dug = 0; piled = 0;
    // no rules screen any more: a new player goes straight to the sand and the picture guide shows the way
    var fresh = !save.seenHelp && !save.postcards.length;
    if (!save.seenHelp) { save.seenHelp = true; persist(); }
    selectTool(day === 1 && (fresh || save.day === 1) ? 'tower' : 'build');
    show('play');
    if (window.TideGuide) window.TideGuide.auto(fresh);
    updateHud();
    dayBanner(day);
  }

  /* a big "Day 3" ribbon that drops in and fades, so every day starts with a little moment */
  var bannerTimer = null;
  function dayBanner(day) {
    var b = $('dayBanner');
    $('bannerDay').textContent = 'Day ' + day;
    b.classList.remove('hidden', 'go'); void b.offsetWidth; b.classList.add('go');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(function () { b.classList.add('hidden'); }, 2600);
  }

  /* a sea-foam wave washes over the screen while the beach changes underneath */
  var wiping = false;
  function wave(fn) {
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || wiping) { fn(); return; }
    wiping = true;
    var w = $('wipe'); w.classList.remove('run'); void w.offsetWidth; w.classList.add('run');
    A.tideStart();
    setTimeout(fn, 430);
    setTimeout(function () { w.classList.remove('run'); wiping = false; }, 1000);
  }

  function tideButton() {
    if (st.phase === 'build') {
      if (!st.towers.length) { toast('Make at least one tower first (3)'); A.nope(); return; }
      R.startTide(st); A.tideStart(); toast('Here comes the sea'); emit('tide');
    } else {
      speed = speed === 2 ? 4 : speed === 4 ? 8 : 2; A.click();
    }
    updateHud();
  }

  var MOODS = {
    all: 'Every tower made it through high tide. The gulls are quietly impressed.',
    most: 'Most of the castle held. A really good day at the beach.',
    some: 'A brave little castle. A few towers saw the whole tide.',
    none: 'The sea borrowed your castle. It does that. Tomorrow is another low tide.'
  };
  function showPostcard() {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    var res = R.results(st);
    var thumb = document.createElement('canvas'); thumb.width = 480; thumb.height = 300;
    thumb.getContext('2d').drawImage(canvas, 0, 0, 480, 300);
    var url = thumb.toDataURL('image/jpeg', 0.82);
    var small = document.createElement('canvas'); small.width = 240; small.height = 150;
    small.getContext('2d').drawImage(canvas, 0, 0, 240, 150);
    save.postcards.push({ day: res.day, stars: res.stars, mood: res.mood, standing: res.standing, towers: res.towers, img: small.toDataURL('image/jpeg', 0.7), at: Date.now() });
    if (save.postcards.length > 16) save.postcards.shift();
    save.bestDay = Math.max(save.bestDay, res.day);
    save.day = Math.max(save.day, res.day + 1);
    persist();

    $('pcImg').src = url;
    $('pcDay').textContent = 'Day ' + res.day + ' of summer';
    var stars = ''; for (var k = 0; k < 3; k++) stars += k < res.stars ? '★' : '<i>★</i>';
    $('pcStars').innerHTML = stars;
    $('pcMood').textContent = MOODS[res.mood];
    $('pcStats').innerHTML = '<li>' + res.standing + ' of ' + res.towers + (res.towers === 1 ? ' tower' : ' towers') + ' still standing</li>' +
      '<li>' + Math.round(res.kept * 100) + '% of the castle left at sunset</li>' +
      (res.charm ? '<li>' + res.charm + (res.charm === 1 ? ' shell' : ' shells') + ' still decorating it</li>' : '') +
      '<li>Tomorrow the tide comes in a little higher</li>';
    $('pcStamp').innerHTML = 'Day<br>' + res.day;
    A.postcard();
    show('postcard');
  }

  function showScrapbook(back) {
    scrapBack = back;
    var cards = $('cards'); cards.innerHTML = '';
    if (!save.postcards.length) cards.innerHTML = '<div class="empty">No postcards yet. Every day at the beach sends one here.</div>';
    for (var k = save.postcards.length - 1; k >= 0; k--) {
      var p = save.postcards[k], d = document.createElement('div'); d.className = 'mini';
      var im = document.createElement('img'); im.src = p.img; d.appendChild(im);
      var b = document.createElement('b'); b.textContent = 'Day ' + p.day + '  ' + '★★★'.slice(0, p.stars); d.appendChild(b);
      var s = document.createElement('span'); s.textContent = p.standing + ' of ' + p.towers + ' towers stood'; d.appendChild(s);
      cards.appendChild(d);
    }
    var jar = $('jar'); jar.innerHTML = '';
    var NAMES = { scallop: 'Scallop', spiral: 'Spiral', star: 'Starfish', glass: 'Sea glass', cockle: 'Cockle' };
    R.SHELL_TYPES.forEach(function (t) {
      var w = document.createElement('div'), c = document.createElement('canvas'); c.width = 44; c.height = 44;
      var cc = c.getContext('2d'); if (!save.jar[t]) cc.globalAlpha = 0.25;
      drawShell(cc, t, 22, 22, 2.4, 0);
      var label = document.createElement('span'); label.textContent = NAMES[t] + ' ×' + (save.jar[t] || 0);
      w.appendChild(c); w.appendChild(label); jar.appendChild(w);
    });
    show('scrapbook');
  }
  var scrapBack = 'title', helpBack = 'title';

  function drawShellToolIcon() {
    var c = $('shellToolIcon').getContext('2d'); c.clearRect(0, 0, 40, 40);
    drawShell(c, pocket.length ? pocket[0] : 'scallop', 20, 21, 2.2, 0);
  }

  /* ---------- input ---------- */
  function toGrid(e) {
    var r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
  }
  canvas.addEventListener('pointerdown', function (e) {
    A.init();
    if (screen !== 'play') return;
    var g = toGrid(e); pointer.x = g.x; pointer.y = g.y; pointer.inside = true;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* old browsers */ }
    if (crab && Math.hypot(crab.x - g.x * CS, crab.y - g.y * CS) < 14) {
      crab.wave = 1.4; crab.wait = 1.4; A.crab(); floatText(crab.x, crab.y - 14, '♥', '#f28b82'); return;
    }
    var sh = st.phase !== 'done' ? R.collectShellAt(st, g.x, g.y, 1.5) : null;
    if (sh) {
      pocket.push(sh.type); save.jar[sh.type] = (save.jar[sh.type] || 0) + 1; persist();
      A.shellPick(); floatText(sh.x * CS, sh.y * CS - 10, '+1 shell'); drawShellToolIcon(); updateHud(); return;
    }
    if (st.phase === 'done') return;
    if (tool === 'tower') {
      var res = R.placeTower(st, g.x, g.y);
      if (res.ok) { A.towerPlop(panOf(g.x)); floatText(res.tower.x * CS, res.tower.y * CS - 30, 'tower!'); emit('tower'); }
      else { A.nope(); toast({ dry: 'Too dry up here. Towers need the darker, damp sand.', water: 'That spot is under water.', sand: 'Not enough sand. Dig a little (2).', close: 'A bit too close to another tower.', scenery: 'That is your towel.' }[res.reason]); }
      updateHud(); return;
    }
    if (tool === 'shell') {
      if (!pocket.length) { A.nope(); toast('Your pocket is empty. Tap shells on the beach to pick them up.'); return; }
      if (R.placeDecor(st, g.x, g.y, pocket[0])) { pocket.shift(); A.shellPlace(); drawShellToolIcon(); }
      else { A.nope(); toast('Shells need a dry bit of castle to sit on.'); }
      updateHud(); return;
    }
    pointer.down = true;
  });
  canvas.addEventListener('pointermove', function (e) { var g = toGrid(e); pointer.x = g.x; pointer.y = g.y; pointer.inside = true; });
  canvas.addEventListener('pointerleave', function () { pointer.inside = false; pointer.down = false; });
  window.addEventListener('pointerup', function () { pointer.down = false; });
  function panOf(gx) { return Math.max(-0.8, Math.min(0.8, gx / W * 2 - 1)); }

  function useHeldTool(dt) {
    if (!pointer.down || screen !== 'play' || st.phase === 'done') return;
    var x = pointer.x, y = pointer.y, amount = 0;
    if (tool === 'build') {
      if (st.sand <= 0.01) { if (toastTimer <= 0) toast('Your bucket is empty. Dig (2) to fill it.'); return; }
      amount = R.applyBuild(st, x, y, dt); piled += amount;
    } else if (tool === 'dig') { amount = R.applyDig(st, x, y, dt); dug += amount; }
    else if (tool === 'pat') amount = R.applyPat(st, x, y, dt);
    if (amount > 0.002) A.grain(tool, panOf(x));
  }

  document.querySelectorAll('.tool').forEach(function (b) {
    b.addEventListener('click', function () { A.init(); A.click(); selectTool(b.getAttribute('data-tool')); });
  });
  var TOOL_KEYS = { '1': 'build', '2': 'dig', '3': 'tower', '4': 'pat', '5': 'shell' };
  window.addEventListener('keydown', function (e) {
    A.init();
    var k = e.key.toLowerCase();
    if (k === 'm') { toggleSound(); return; }
    if (k === 'n') { toggleMusic(); return; }
    if (screen === 'play') {
      if (TOOL_KEYS[k]) { selectTool(TOOL_KEYS[k]); return; }
      if (k === ' ') { e.preventDefault(); tideButton(); return; }
      if (k === 'h') { helpBack = 'play'; show('help'); return; }
    } else if (screen === 'help' && (k === 'escape' || k === 'h')) { show(helpBack); }
  });

  function toggleSound() { save.sound = !save.sound; A.setSound(save.sound); persist(); syncAudioBtns(); }
  function toggleMusic() { save.music = !save.music; A.setMusic(save.music); persist(); syncAudioBtns(); }
  function syncAudioBtns() { $('soundBtn').classList.toggle('off', !save.sound); $('musicBtn').classList.toggle('off', !save.music); }

  function on(id, fn) { $(id).addEventListener('click', function () { A.init(); A.click(); fn(); }); }
  on('playBtn', function () { wave(function () { startDay(save.day); }); });
  on('newSummerBtn', function () { save.day = 1; persist(); wave(function () { startDay(1); }); });
  on('replayGuideBtn', function () {
    if (screen === 'help' && helpBack === 'play') show('play');
    else { save.day = save.day || 1; startDay(save.day); }
    if (window.TideGuide) window.TideGuide.restart();
  });
  on('scrapBtn', function () { showScrapbook('title'); });
  on('howBtn', function () { helpBack = 'title'; show('help'); });
  on('closeHelpBtn', function () { show(helpBack); });
  on('closeScrapBtn', function () { show(scrapBack); });
  on('nextBtn', function () { startDay(save.day); });
  on('againBtn', function () { startDay(st.day); });
  on('pcScrapBtn', function () { showScrapbook('postcard'); });
  on('mainBtn', tideButton);
  on('soundBtn', toggleSound);
  on('musicBtn', toggleMusic);
  on('helpBtn', function () { helpBack = 'play'; show('help'); });
  on('homeBtn', function () { showTitle(); });

  /* ---------- fit the 960x600 stage to the window ---------- */
  function fit() {
    // on a phone held sideways the stage gets wider than the 960 px beach and the tools move
    // out to the sides (see phone.js and style.css)
    var SW = window.PHONE ? PHONE.wideWidth(CW, CH) : CW;
    $('stage').style.width = SW + 'px';
    var s = Math.min(window.innerWidth / SW, window.innerHeight / CH);
    $('stage').style.transform = 'translate(-50%,-50%) scale(' + s + ')';
  }
  window.addEventListener('resize', fit); fit();

  /* ---------- main loop ---------- */
  var last = performance.now(), hudTimer = 0;
  function frame(now) {
    var dt = Math.min(0.1, (now - last) / 1000); last = now; time += dt;
    if (screen === 'play') {
      useHeldTool(dt);
      // the slack water at the top and the ebb run at least x4 so the day never drags
      var sp = (st.phase === 'high' || st.phase === 'ebb') ? Math.max(4, speed) : speed;
      acc += dt * sp;
      var steps = 0;
      while (acc >= R.DT && steps < 16) {
        var evs = R.step(st); acc -= R.DT; steps++;
        for (var k = 0; k < evs.length; k++) handleEvent(evs[k]);
      }
      if (st.phase === 'done') {
        if (doneTimer < 0) doneTimer = 1.6;
        doneTimer -= dt;
        if (doneTimer <= 0 && doneTimer > -1) { doneTimer = -5; showPostcard(); }
      }
      hudTimer -= dt;
      if (hudTimer <= 0) { hudTimer = 0.25; updateHud(); }
    } else if (screen === 'title') {
      acc += dt;
      while (acc >= R.DT) { R.step(st); acc -= R.DT; }
    }
    if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) $('toast').classList.add('hidden'); }
    updateCrab(dt * (screen === 'play' ? speed : 1));
    updateGulls(dt);
    updateSparkles(dt);
    surfSound();
    A.update();
    render(dt);
    requestAnimationFrame(frame);
  }

  function handleEvent(ev) {
    if (ev.type === 'towerFell') { A.towerFall(panOf(ev.tower.x)); floatText(ev.tower.x * CS, ev.tower.y * CS - 20, 'whoosh', '#e8f6f4'); }
    else if (ev.type === 'phase' && ev.phase === 'high') toast('High tide');
    else if (ev.type === 'phase' && ev.phase === 'ebb') toast('The tide is turning');
  }

  /* the surf sound follows the wave in the middle of the beach */
  function surfSound() {
    if (!st) return;
    var x = 48, p = st.params, tt = st.t + st.offs[x] + 20, ph = tt / p.period - Math.floor(tt / p.period);
    var pulse = ph < 0.3 ? ph / 0.3 : 1 - (ph - 0.3) / 0.7;
    var line = H - 1; while (line > 0 && st.flooded[line * W + x]) line--;
    var near = Math.max(0, Math.min(1, (H - line) / (H * 0.6)));
    A.setSurf(pulse, ph < 0.3, near);
  }

  /* picture tiles on the title and help screens reuse the toolbar's drawings */
  var EXTRA_ICONS = {
    tide: '<svg viewBox="0 0 40 40"><circle cx="29" cy="11" r="6" fill="#ffcf5a"/><path d="M3 24c5-5 9-5 14 0s9 5 14 0 6-4 6-4v16H3z" fill="#8fd4cc" stroke="#4b8f97" stroke-width="2" stroke-linejoin="round"/><path d="M3 30c5-4 9-4 14 0s9 4 14 0" fill="none" stroke="#e9fbf7" stroke-width="2.2" stroke-linecap="round"/></svg>',
    card: '<svg viewBox="0 0 40 40"><rect x="4" y="8" width="32" height="24" rx="2" fill="#fffaf0" stroke="#c9a36e" stroke-width="2" transform="rotate(-6 20 20)"/><rect x="8" y="12" width="15" height="12" fill="#9fdcd6" transform="rotate(-6 20 20)"/><path d="M9 24l4-5 3 3 3-4 4 6z" fill="#f0d39a" transform="rotate(-6 20 20)"/><rect x="26" y="11" width="6" height="7" fill="#ffe9d8" stroke="#e2a79a" stroke-dasharray="1.5 1" transform="rotate(-6 20 20)"/><path d="M26 25h6M26 28h5" stroke="#c9a36e" stroke-width="1.4" transform="rotate(-6 20 20)"/></svg>'
  };
  function iconHTML(name) {
    if (EXTRA_ICONS[name]) return EXTRA_ICONS[name];
    var svg = document.querySelector('.tool[data-tool="' + name + '"] svg');
    return svg ? svg.outerHTML : '';
  }
  document.querySelectorAll('[data-icon]').forEach(function (el) {
    var name = el.getAttribute('data-icon');
    if (name === 'shell') {
      var c = document.createElement('canvas'); c.width = 40; c.height = 40;
      drawShell(c.getContext('2d'), 'scallop', 20, 21, 2.2, 0); el.insertBefore(c, el.firstChild);
    } else el.insertAdjacentHTML('afterbegin', iconHTML(name));
  });

  // read by js/guide.js
  window.__tide = {
    state: function () { return st; },
    screen: function () { return screen; },
    tool: function () { return tool; },
    dug: function () { return dug; },
    piled: function () { return piled; },
    CS: CS
  };

  syncAudioBtns();
  drawShellToolIcon();
  showTitle();
  requestAnimationFrame(frame);
})();
