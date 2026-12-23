/*
 * Cotton Candy Toss: rendering, input and screens.
 * All game rules live in rules.js (global CC); this file only draws and reacts.
 */
(function () {
  'use strict';

  var W = 960, H = 640, CX = 480, CY = 338, LID_R = 262;
  var $ = function (id) { return document.getElementById(id); };
  var stage = $('stage'), canvas = $('view'), ctx = canvas.getContext('2d');

  var S = null;            // rules state (CC.newRun)
  var mode = 'title';      // title | aim | anim | shop | over
  var anim = null;         // throw animation
  var particles = [], floaters = [];
  var ev = null, evTimer = 0;
  var pointer = { x: 0, y: 0, inside: false, down: false, dragCandy: false, lastPluck: null, offX: 0, offY: 0 };
  var spawnT = 1;          // new candy "spin in" animation, 0..1
  var shake = 0;
  var best = 0;
  try { best = +localStorage.getItem('cc.best') || 0; } catch (e) { /* ignore */ }

  // ------------------------------------------------------------ layout / scaling

  var pixelScale = 1;
  function fit() {
    // on a phone held sideways the stage gets wider than the 960 px play area, so the HUD
    // can move out to the sides (see phone.js and style.css)
    var SW = window.PHONE ? PHONE.wideWidth(W, H) : W;
    stage.style.width = SW + 'px';
    var s = Math.min(window.innerWidth / SW, window.innerHeight / H);
    stage.style.transform = 'scale(' + s + ') translate(-' + SW / 2 + 'px,-' + H / 2 + 'px)';
    pixelScale = Math.min(3, s * (window.devicePixelRatio || 1));
    canvas.width = Math.round(W * pixelScale);
    canvas.height = Math.round(H * pixelScale);
  }
  window.addEventListener('resize', fit);
  fit();

  // ------------------------------------------------------------ sprites

  function makeSprite(inner, mid, outer) {
    var c = document.createElement('canvas'), n = 64;
    c.width = c.height = n;
    var g = c.getContext('2d');
    var grad = g.createRadialGradient(n * 0.38, n * 0.34, 2, n / 2, n / 2, n / 2);
    grad.addColorStop(0, inner);
    grad.addColorStop(0.55, mid);
    grad.addColorStop(0.92, outer);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.beginPath(); g.arc(n / 2, n / 2, n / 2, 0, Math.PI * 2); g.fill();
    // a few sugar strands
    g.strokeStyle = 'rgba(255,255,255,0.35)';
    g.lineWidth = 1;
    for (var i = 0; i < 5; i++) {
      var a = Math.random() * 6.28;
      g.beginPath(); g.arc(n / 2, n / 2, n * (0.18 + Math.random() * 0.22), a, a + 1.2); g.stroke();
    }
    return c;
  }
  var SPR = {
    plain: [
      makeSprite('#fff0f8', '#ffb6dc', '#f37fb9'),
      makeSprite('#fff5fb', '#ffc8e6', '#f593c6'),
      makeSprite('#fbf0ff', '#e4c2ff', '#c18bf2')
    ],
    gold: [makeSprite('#fffbe0', '#ffe066', '#e0a800')],
    sour: [makeSprite('#f4ffe6', '#b8f27a', '#6fbf2a')]
  };
  function spriteFor(p) {
    var list = SPR[p.type];
    if (p.type !== 'plain') return list[0];
    return list[p.hue < -0.45 ? 2 : p.hue < 0.2 ? 0 : 1];
  }

  // ------------------------------------------------------------ helpers

  function toWorld(x, y) { return { x: x - CX, y: y - CY }; }
  function polyPath(poly, ox, oy, k) {
    ox = ox || 0; oy = oy || 0; k = k || 1;
    ctx.beginPath();
    poly.forEach(function (p, i) {
      var x = CX + ox + p.x * k, y = CY + oy + p.y * k;
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    });
    ctx.closePath();
  }
  function floater(text, x, y, color, size) {
    floaters.push({ text: text, x: x, y: y, color: color || '#fff', size: size || 28, t: 0 });
  }
  function fmt(n) { return Math.round(n).toLocaleString('en-US'); }

  // ------------------------------------------------------------ drawing

  var bgCache = null, bgNight = false;
  function isNight() { return !!(S && S.round > CC.T.fairRound && mode !== 'title'); }
  function drawBackground() {
    if (bgCache && bgNight !== isNight()) bgCache = null;
    if (!bgCache) {
      bgNight = isNight();
      bgCache = document.createElement('canvas');
      bgCache.width = W; bgCache.height = H;
      var g = bgCache.getContext('2d');
      var grad = g.createLinearGradient(0, 0, 0, H);
      if (bgNight) {
        // the Night Fair: deep blue sky, stars and a big moon
        grad.addColorStop(0, '#0b1030'); grad.addColorStop(0.6, '#1b1748'); grad.addColorStop(1, '#120c2a');
      } else {
        grad.addColorStop(0, '#2b1450'); grad.addColorStop(0.6, '#4a1d5e'); grad.addColorStop(1, '#2a1238');
      }
      g.fillStyle = grad; g.fillRect(0, 0, W, H);
      if (bgNight) {
        var sr = CC.rng(99);
        for (var st = 0; st < 90; st++) {
          g.globalAlpha = sr.range(0.25, 0.9); g.fillStyle = '#fff';
          g.beginPath(); g.arc(sr.range(0, W), sr.range(0, H), sr.range(0.6, 1.8), 0, 6.3); g.fill();
        }
        g.globalAlpha = 1;
        var mg = g.createRadialGradient(110, 90, 10, 110, 90, 90);
        mg.addColorStop(0, 'rgba(255,244,200,0.35)'); mg.addColorStop(1, 'rgba(255,244,200,0)');
        g.fillStyle = mg; g.fillRect(20, 0, 180, 180);
        g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(110, 90, 34, 0, 6.3); g.fill();
        g.fillStyle = 'rgba(200,180,120,0.35)';
        [[98, 80, 7], [122, 100, 5], [112, 74, 4]].forEach(function (c) { g.beginPath(); g.arc(c[0], c[1], c[2], 0, 6.3); g.fill(); });
      }
      // fairground string lights
      for (var row = 0; row < 2; row++) {
        for (var i = 0; i < 24; i++) {
          var x = i * 42 + 10 + row * 21, y = 120 + row * 400 + Math.sin(i * 0.9) * 10;
          var col = ['#ffd84d', '#ff7ab8', '#7fe3ff', '#a6ff8a'][(i + row) % 4];
          var lg = g.createRadialGradient(x, y, 0, x, y, 14);
          lg.addColorStop(0, col); lg.addColorStop(1, 'rgba(0,0,0,0)');
          g.globalAlpha = 0.35; g.fillStyle = lg; g.fillRect(x - 14, y - 14, 28, 28);
          g.globalAlpha = 0.9; g.fillStyle = col; g.beginPath(); g.arc(x, y, 2.5, 0, 6.3); g.fill();
        }
      }
      g.globalAlpha = 1;
      // bin lid
      var lid = g.createRadialGradient(CX - 60, CY - 80, 30, CX, CY, LID_R);
      lid.addColorStop(0, '#9fb6c2'); lid.addColorStop(0.7, '#6c8796'); lid.addColorStop(1, '#3e5361');
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.arc(CX + 6, CY + 10, LID_R + 8, 0, 6.3); g.fill();
      g.fillStyle = lid; g.beginPath(); g.arc(CX, CY, LID_R, 0, 6.3); g.fill();
      g.strokeStyle = '#2d3e4a'; g.lineWidth = 8; g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 2;
      g.beginPath(); g.arc(CX, CY, LID_R - 14, 0, 6.3); g.stroke();
      // rivets
      for (var k = 0; k < 12; k++) {
        var a = k / 12 * 6.283;
        g.fillStyle = '#c9d8df';
        g.beginPath(); g.arc(CX + Math.cos(a) * (LID_R - 24), CY + Math.sin(a) * (LID_R - 24), 3, 0, 6.3); g.fill();
      }
    }
    ctx.drawImage(bgCache, 0, 0);
  }

  function drawHole(poly) {
    ctx.save();
    polyPath(poly);
    var g = ctx.createRadialGradient(CX, CY, 10, CX, CY, 220);
    g.addColorStop(0, '#05010a'); g.addColorStop(1, '#1d1626');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = '#25333d'; ctx.lineWidth = 6; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.restore();
  }

  function drawOutline(poly, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    polyPath(poly);
    ctx.setLineDash([10, 7]);
    ctx.lineDashOffset = -performance.now() / 60;
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 5; ctx.stroke();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.restore();
  }

  function drawCandy(candy, opts) {
    opts = opts || {};
    var k = opts.scale || 1, ox = opts.ox || 0, oy = opts.oy || 0;
    var ccx = CX + ox + candy.x * k, ccy = CY + oy + candy.y * k;
    // soft shadow on the lid
    if (!opts.noShadow) {
      ctx.save();
      ctx.globalAlpha = 0.25 * (opts.alpha == null ? 1 : opts.alpha);
      ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.ellipse(ccx + 14, ccy + 20, 150 * k * candy.size, 120 * k * candy.size, 0, 0, 6.3); ctx.fill();
      ctx.restore();
    }
    ctx.save();
    if (opts.alpha != null) ctx.globalAlpha = opts.alpha;
    var off = opts.offenders;
    for (var i = 0; i < candy.puffs.length; i++) {
      var p = candy.puffs[i];
      if (!p.alive) continue;
      var w = CC.puffWorld(candy, p);
      var x = CX + ox + w.x * k, y = CY + oy + w.y * k, r = w.r * k * 1.08;
      ctx.drawImage(spriteFor(p), x - r, y - r, r * 2, r * 2);
      if (off && off.has(p)) {
        ctx.strokeStyle = 'rgba(255,60,60,0.9)'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(x, y, r * 0.55, 0, 6.3); ctx.stroke();
      }
    }
    // the paper cone (seen from above): the drag handle
    if (!opts.noStick) {
      var a = candy.angle;
      ctx.translate(ccx, ccy); ctx.rotate(a); ctx.scale(k, k);
      ctx.fillStyle = '#fffaf0'; ctx.strokeStyle = '#c9558f'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 15, 0, 6.3); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#ff7ab8'; ctx.lineWidth = 3;
      for (var s = 0; s < 3; s++) { ctx.beginPath(); ctx.arc(0, 0, 11, s * 2.09, s * 2.09 + 1); ctx.stroke(); }
      ctx.fillStyle = '#c9558f'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, 6.3); ctx.fill();
    }
    ctx.restore();
  }

  function drawCursor() {
    if (!pointer.inside || mode !== 'aim') return;
    var w = toWorld(pointer.x, pointer.y), c = S.candy;
    var onStick = Math.hypot(w.x - c.x, w.y - c.y) < 20;
    canvas.style.cursor = pointer.dragCandy ? 'grabbing' : onStick ? 'grab' : 'crosshair';
    if (onStick || pointer.dragCandy) return;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(pointer.x, pointer.y, Math.max(6, CC.pluckRadius(S)), 0, 6.3); ctx.stroke();
    ctx.restore();
  }

  function drawParticles(dt) {
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.t += dt;
      if (p.t >= p.life) { particles.splice(i, 1); continue; }
      if (p.target) {
        var u = Math.min(1, p.t / p.life), e = u * u;
        p.x = p.x0 + (p.target.x - p.x0) * e + Math.sin(u * 3.14) * p.wob;
        p.y = p.y0 + (p.target.y - p.y0) * e - Math.sin(u * 3.14) * 60;
      } else {
        p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      }
      var r = p.r * (1 - 0.6 * p.t / p.life);
      ctx.globalAlpha = 1 - p.t / p.life * 0.7;
      ctx.drawImage(p.sprite, p.x - r, p.y - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 1;
  }

  function drawFloaters(dt) {
    for (var i = floaters.length - 1; i >= 0; i--) {
      var f = floaters[i];
      f.t += dt;
      if (f.t > 1.4) { floaters.splice(i, 1); continue; }
      var pop = Math.min(1, f.t * 6);
      ctx.save();
      ctx.globalAlpha = f.t > 1 ? 1 - (f.t - 1) / 0.4 : 1;
      ctx.font = 'bold ' + Math.round(f.size * (0.6 + 0.4 * pop)) + 'px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(40,10,50,0.8)';
      ctx.strokeText(f.text, f.x, f.y - f.t * 40);
      ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y - f.t * 40);
      ctx.restore();
    }
  }

  // ------------------------------------------------------------ throw animation

  function cloneCandy(c) {
    return { puffs: c.puffs.filter(function (p) { return p.alive; }).map(function (p) { return Object.assign({}, p); }), x: c.x, y: c.y, angle: c.angle, size: c.size };
  }

  function throwCandy() {
    if (mode !== 'aim') return;
    var poly = CC.holeWorld(S.hole, CC.holeScale(S));
    var offenders = new Set(CC.evaluate(S, null, null, { skipCoverage: true }).offenders);
    var snap = cloneCandy(S.candy);
    var aliveNow = S.candy.puffs.filter(function (q) { return q.alive; });
    snap.puffs.forEach(function (p, i) { p.off = offenders.has(aliveNow[i]); });
    var res = CC.doThrow(S);
    anim = { t: 0, candy: snap, poly: poly, res: res, done: false, burst: false };
    mode = 'anim';
    SFX.whoosh();
    syncHud();
  }

  function stepAnim(dt) {
    var a = anim;
    a.t += dt;
    var T1 = 0.32, T2 = 0.95;
    var res = a.res;
    drawHole(a.poly);
    if (a.t < T1) {
      var u = a.t / T1;
      drawCandy(a.candy, { scale: 1 + 0.18 * Math.sin(u * Math.PI / 2), oy: -40 * Math.sin(u * Math.PI / 2), noStick: false });
    } else if (res.fits || res.scraped) {
      if (res.scraped && !a.burst) {
        a.burst = true;
        burstOffenders(a.candy);
        SFX.splat();
      }
      var v = Math.min(1, (a.t - T1) / (T2 - T1));
      var k = 1.18 - 0.9 * v * v;
      ctx.save();
      if (v > 0.35) { polyPath(a.poly); ctx.clip(); }
      drawCandy(a.candy, { scale: k, oy: -40 * (1 - v), alpha: 1 - v * 0.6, noShadow: true });
      ctx.restore();
      if (v >= 1 && !a.done) {
        a.done = true;
        SFX.plop();
        if (res.swish) { SFX.swish(); floater('SWISH!', CX, CY - 70, '#9fe8ff', 40); }
        floater('+' + fmt(res.score), CX, CY - 20, '#ffd84d', 38);
        if (res.scraped) floater('scraped 60%', CX, CY + 24, '#ffb0b0', 20);
      }
    } else {
      if (!a.burst) {
        a.burst = true;
        shake = 0.4;
        burstOffenders(a.candy);
        SFX.splat();
        floater('SPLAT!', CX, CY - 30, '#ff6b6b', 48);
        floater(a.res.offenders.length + ' bits stuck out', CX, CY + 18, '#ffd0d0', 20);
      }
      var w = Math.min(1, (a.t - T1) / (T2 - T1));
      drawCandy(a.candy, { scale: 1.18 - 0.18 * w, oy: -40 * (1 - w) + 40 * w * w, alpha: 1 - w });
    }
    if (a.t > T2 + 0.55) {
      anim = null;
      afterThrow();
    }
  }

  function burstOffenders(candy) {
    candy.puffs.forEach(function (p) {
      if (!p.off) return;
      p.alive = false;
      var w = CC.puffWorld(candy, p);
      var dir = Math.atan2(w.y - candy.y, w.x - candy.x);
      particles.push({
        x: CX + w.x, y: CY + w.y, vx: Math.cos(dir) * (200 + Math.random() * 200), vy: -200 - Math.random() * 250,
        r: w.r, t: 0, life: 0.9, sprite: spriteFor(p)
      });
    });
  }

  function afterThrow() {
    if (S.path && (S.phase === 'roundWon' || S.phase === 'gameOver')) {
      pathEnd();
    } else if (S.phase === 'roundWon') {
      if (S.total > best) saveBest(S.total);
      openShop();
    } else if (S.phase === 'gameOver') {
      gameOver();
    } else {
      mode = 'aim';
      spawnT = 0;
      ev = null;
    }
    syncHud();
  }

  // ------------------------------------------------------------ main loop

  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    ctx.setTransform(pixelScale, 0, 0, pixelScale, 0, 0);
    if (shake > 0) {
      shake -= dt;
      ctx.translate((Math.random() - 0.5) * 12 * shake, (Math.random() - 0.5) * 12 * shake);
    }
    drawBackground();

    if (S && (mode === 'aim' || mode === 'shop' || mode === 'over')) {
      if (mode === 'aim') {
        S.holdCandy = pointer.dragCandy;
        CC.tick(S, dt);
        evTimer -= dt;
        if (!ev || evTimer <= 0) { ev = CC.evaluate(S); evTimer = 0.15; updateReadout(); }
      }
      var poly = CC.holeWorld(S.hole, CC.holeScale(S));
      drawHole(poly);
      if (mode === 'aim') {
        spawnT = Math.min(1, spawnT + dt * 3.5);
        var e = 1 - Math.pow(1 - spawnT, 3);
        var hints = CC.showsHints(S) && ev ? new Set(ev.offenders) : null;
        drawCandy(S.candy, { scale: e, offenders: hints });
        var alpha = 0.9;
        if (S.boss === 'blind') alpha = Math.max(0, Math.sin(performance.now() / 260)) > 0.93 ? 0.9 : 0.06;
        drawOutline(poly, alpha);
        if (S.boss === 'wind') drawWind(dt);
        drawCursor();
      }
    } else if (S && mode === 'anim' && anim) {
      stepAnim(dt);
    } else if (mode === 'title') {
      drawTitleCandy(now);
    }
    drawParticles(dt);
    drawFloaters(dt);
    requestAnimationFrame(frame);
  }

  var gusts = [];
  function drawWind(dt) {
    var w = CC.windAt(S.time), sp = Math.hypot(w.x, w.y) || 1;
    while (gusts.length < 26) gusts.push({ x: Math.random() * W, y: Math.random() * H, len: 30 + Math.random() * 50 });
    ctx.save();
    ctx.strokeStyle = 'rgba(220,235,255,0.35)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    gusts.forEach(function (g) {
      g.x += w.x * dt * 9; g.y += w.y * dt * 9;
      if (g.x < -60) g.x = W + 50; if (g.x > W + 60) g.x = -50;
      if (g.y < -60) g.y = H + 50; if (g.y > H + 60) g.y = -50;
      ctx.beginPath(); ctx.moveTo(g.x, g.y); ctx.lineTo(g.x - w.x / sp * g.len, g.y - w.y / sp * g.len); ctx.stroke();
    });
    ctx.restore();
  }

  var titleCandy = null;
  function drawTitleCandy(now) {
    if (!titleCandy) { titleCandy = CC.makeCandy(CC.rng(7), { goldChance: 0.03 }); titleCandy.y = 30; }
    titleCandy.angle = now / 4000;
    drawCandy(titleCandy, { scale: 1.05, alpha: 0.35 });
  }

  // ------------------------------------------------------------ input

  function stagePoint(e) {
    var r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
  }

  function pluckAt(x, y) {
    var w = toWorld(x, y);
    var removed = CC.pluck(S, w.x, w.y);
    if (!removed.length) return;
    SFX.pluck();
    var target = { x: 820, y: 34 };
    removed.forEach(function (p) {
      var pw = CC.puffWorld(S.candy, p);
      particles.push({ x0: CX + pw.x, y0: CY + pw.y, x: CX + pw.x, y: CY + pw.y, r: pw.r, t: 0, life: 0.55 + Math.random() * 0.2, sprite: spriteFor(p), target: target, wob: (Math.random() - 0.5) * 80 });
    });
    ev = null;
  }

  canvas.addEventListener('pointerdown', function (e) {
    SFX.unlock();
    if (mode !== 'aim') return;
    var p = stagePoint(e);
    pointer.x = p.x; pointer.y = p.y; pointer.down = true; pointer.inside = true;
    canvas.setPointerCapture(e.pointerId);
    var w = toWorld(p.x, p.y), c = S.candy;
    if (Math.hypot(w.x - c.x, w.y - c.y) < 20) {
      pointer.dragCandy = true;
      pointer.offX = c.x - w.x; pointer.offY = c.y - w.y;
    } else {
      pluckAt(p.x, p.y);
      pointer.lastPluck = p;
    }
  });

  canvas.addEventListener('pointermove', function (e) {
    var p = stagePoint(e);
    pointer.x = p.x; pointer.y = p.y; pointer.inside = true;
    if (!pointer.down || mode !== 'aim') return;
    if (pointer.dragCandy) {
      var w = toWorld(p.x, p.y);
      CC.moveCandy(S, w.x + pointer.offX, w.y + pointer.offY);
      ev = null;
      return;
    }
    // pluck along the drag path
    var lp = pointer.lastPluck, d = Math.hypot(p.x - lp.x, p.y - lp.y), step = 7;
    for (var s = step; s <= d; s += step) pluckAt(lp.x + (p.x - lp.x) * s / d, lp.y + (p.y - lp.y) * s / d);
    if (d >= step) pointer.lastPluck = p;
  });

  function release() { pointer.down = false; pointer.dragCandy = false; }
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('pointerleave', function () { pointer.inside = false; });
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  canvas.addEventListener('wheel', function (e) {
    if (mode !== 'aim') return;
    e.preventDefault();
    CC.rotateCandy(S, (e.deltaY > 0 ? 1 : -1) * 0.07);
    ev = null;
  }, { passive: false });

  window.addEventListener('keydown', function (e) {
    if (e.key === 'm' || e.key === 'M') { toggleMute(); return; }
    if (mode !== 'aim') {
      if ((e.key === 'Enter' || e.key === ' ') && mode === 'title') startRun();
      return;
    }
    var k = e.key.toLowerCase();
    if (k === 'q') { CC.rotateCandy(S, -0.12); ev = null; }
    else if (k === 'e') { CC.rotateCandy(S, 0.12); ev = null; }
    else if (k === ' ') { e.preventDefault(); throwCandy(); }
    else if (k === '1' || k === '2' || k === '3') usePower(+k - 1);
    else if (k.indexOf('arrow') === 0) {
      var dx = k === 'arrowleft' ? -6 : k === 'arrowright' ? 6 : 0, dy = k === 'arrowup' ? -6 : k === 'arrowdown' ? 6 : 0;
      CC.moveCandy(S, S.candy.x + dx, S.candy.y + dy);
      ev = null;
      e.preventDefault();
    }
  });

  // hold-to-repeat rotate buttons (for touch screens)
  function holdButton(btn, fn) {
    var timer = null;
    btn.addEventListener('pointerdown', function (e) { e.preventDefault(); fn(); timer = setInterval(fn, 60); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (t) { btn.addEventListener(t, function () { clearInterval(timer); }); });
  }
  holdButton($('rotL'), function () { if (mode === 'aim') { CC.rotateCandy(S, -0.06); ev = null; } });
  holdButton($('rotR'), function () { if (mode === 'aim') { CC.rotateCandy(S, 0.06); ev = null; } });
  $('throwBtn').addEventListener('click', throwCandy);
  $('muteBtn').addEventListener('click', toggleMute);
  function toggleMute() { var m = SFX.toggle(); $('muteBtn').textContent = m ? '✕' : '♪'; }
  $('muteBtn').textContent = SFX.isMuted() ? '✕' : '♪';

  // ------------------------------------------------------------ HUD

  function usePower(i) {
    var id = CC.usePower(S, i);
    if (!id) return;
    SFX.coin();
    floater(CC.POWERS[id].name + '!', CX, 110, '#9fe8ff', 26);
    if (id === 'comb') {
      // comb sends its plucked bits to the jar too (they were marked dead by the rules)
      floater('combed', CX, 140, '#fff', 18);
    }
    ev = null;
    syncHud();
  }

  function syncHud() {
    if (!S) return;
    $('hRound').textContent = S.path ? 'Lv ' + S.path.n : S.round <= CC.T.lastRound ? S.round + '/' + CC.T.lastRound : S.round;
    $('hRound').previousElementSibling.textContent = S.path ? CCPath.WORLDS[S.path.world].icon : 'Round';
    $('hCoins').parentNode.classList.toggle('hidden', !!S.path);
    $('hThrows').textContent = S.throwsLeft;
    $('hCoins').textContent = S.coins;
    $('quotaFill').style.width = Math.min(100, S.roundScore / S.quota * 100) + '%';
    $('quotaText').textContent = fmt(S.roundScore) + ' / ' + fmt(S.quota);
    if (S.path) {
      // the bar runs to three stars; the text shows the next star to reach
      var q = S.path.stars, got = CCPath.starsFor(S.path.n, S.roundScore);
      $('quotaFill').style.width = Math.min(100, S.roundScore / q[2] * 100) + '%';
      $('quotaText').textContent = fmt(S.roundScore) + (got < 3 ? ' / ' + fmt(q[got]) + ' ' : ' ') + '⭐'.repeat(got) + '☆'.repeat(3 - got);
    }
    var boss = $('boss');
    if (S.boss) { boss.classList.remove('hidden'); boss.textContent = CC.BOSSES[S.boss].name + ': ' + CC.BOSSES[S.boss].desc; }
    else boss.classList.add('hidden');
    var hi = 'Hole: <b>' + S.hole.label + '</b>';
    if (CC.has(S, 'fortune') && S.nextHole) hi += '<br>Next: ' + S.nextHole.label;
    $('holeInfo').innerHTML = hi;
    $('perkList').innerHTML = S.perks.map(function (id) {
      return '<div class="perk" title="' + CC.PERKS[id].desc + '">' + CC.PERKS[id].name + '</div>';
    }).join('');
    var slots = $('powerSlots');
    slots.innerHTML = '';
    for (var i = 0; i < CC.MAX_POWERS; i++) {
      var id = S.powers[i];
      var b = document.createElement('button');
      b.className = 'power' + (id ? ' full' : '');
      if (id) {
        b.innerHTML = '<span class="n">' + CC.POWERS[id].name + '</span><span class="key">press ' + (i + 1) + ' · hover for info</span>';
        b.title = CC.POWERS[id].desc;
        b.addEventListener('click', (function (j) { return function () { usePower(j); }; })(i));
      } else {
        b.innerHTML = '<span class="key">empty power slot</span>';
        b.disabled = true;
      }
      slots.appendChild(b);
    }
    $('throwBtn').disabled = mode !== 'aim';
  }

  function updateReadout() {
    if (!ev) return;
    var melt = Math.round(S.candy.size * 100);
    var html = 'Fluff <b>' + fmt(ev.fluff) + '</b> × snug <b>' + ev.mult.toFixed(2) + '</b>';
    var pot = Math.round(Math.max(0, ev.fluff) * ev.mult * (S.fx.doubleDip ? 2 : 1) * (S.boss === 'sour' ? 1.25 : 1));
    if (CC.showsHints(S)) {
      html += ev.fits ? ' = <span class="good">' + fmt(pot) + ' · fits!</span>'
        : ' · <span class="bad">' + ev.offenders.length + ' bits stick out</span>';
    } else {
      html += ' = <b>' + fmt(pot) + '</b> if it fits';
    }
    html += ' · candy ' + melt + '%';
    $('readout').innerHTML = html;
  }

  // ------------------------------------------------------------ screens

  function show(id) {
    ['title', 'shop', 'over', 'map', 'pathEnd'].forEach(function (s) { $(s).classList.toggle('hidden', s !== id); });
    $('hud').classList.toggle('hidden', !(mode === 'aim' || mode === 'anim'));
  }

  var dailyKey = null;     // set while playing the daily run
  function startRun(seed, key) {
    SFX.unlock();
    dailyKey = typeof key === 'string' ? key : null;
    S = CC.newRun(dailyKey ? seed : (Math.random() * 4294967295) >>> 0);
    CC.startRound(S);
    mode = 'aim';
    spawnT = 0; ev = null; particles = []; floaters = [];
    show(null);
    syncHud();
    floater('Round 1: hints are on. Pluck the red-ringed bits!', CX, 120, '#fff', 20);
  }

  function openShop() {
    var pay = CC.payout(S);
    mode = 'shop';
    SFX.coin();
    $('shopTitle').textContent = 'Round ' + S.round + ' cleared! ' + fmt(S.roundScore) + ' / ' + fmt(S.quota);
    $('payout').innerHTML = pay.lines.map(function (l) {
      return '<div class="line"><span>' + l[0] + '</span><b>+' + l[1] + '</b></div>';
    }).join('');
    var banner = S.justWon ? 'You beat the Night Fair and the whole fair is yours! Every round from here is endless mode.'
      : S.justFair ? 'You beat the Sugar Fair! Night falls and the Night Fair opens: 10 more rounds, each with a brand new hole shape.' : '';
    $('wonBanner').textContent = banner;
    $('wonBanner').classList.toggle('hidden', !banner);
    renderShop();
    show('shop');
  }

  function renderShop() {
    $('sCoins').textContent = S.coins;
    var box = $('shopItems');
    box.innerHTML = '';
    S.shop.forEach(function (it, i) {
      var def = CC.itemDef(it), can = CC.canBuy(S, i);
      var d = document.createElement('div');
      d.className = 'card' + (it.kind === 'power' ? ' power' : '') + (it.sold ? ' sold' : '');
      var label = it.sold ? 'Sold' : can === 'full' ? 'Slots full' : 'Buy · ' + def.cost;
      d.innerHTML = '<div class="kind">' + (it.kind === 'perk' ? 'Perk · lasts the run' : 'Power · one use') + '</div>' +
        '<div class="nm">' + def.name + '</div><div class="ds">' + def.desc + '</div>';
      var b = document.createElement('button');
      b.textContent = label;
      b.disabled = can !== 'ok';
      b.addEventListener('click', function () { if (CC.buy(S, i)) { SFX.coin(); renderShop(); } });
      d.appendChild(b);
      box.appendChild(d);
    });
    var owned = $('owned');
    owned.innerHTML = 'Perks ' + S.perks.length + '/' + CC.MAX_PERKS + ' (click one to sell for half): ' +
      (S.perks.length ? '' : 'none yet') + ' · Powers ' + S.powers.length + '/' + CC.MAX_POWERS + ': ' +
      (S.powers.map(function (p) { return CC.POWERS[p].name; }).join(', ') || 'none');
    owned.innerHTML += '<br>';
    S.perks.forEach(function (id) {
      var s = document.createElement('span');
      s.className = 'perk'; s.textContent = CC.PERKS[id].name + ' (sell ' + Math.floor(CC.PERKS[id].cost / 2) + ')';
      s.title = CC.PERKS[id].desc;
      s.addEventListener('click', function () { CC.sellPerk(S, id); SFX.click(); renderShop(); });
      owned.appendChild(s);
    });
    var rb = $('rerollBtn');
    rb.textContent = 'Reroll (' + S.rerollCost + ')';
    rb.disabled = S.coins < S.rerollCost;
    var nr = S.round + 1, bossNext = CC.bossPreview(nr), lv = CC.NIGHT_FAIR[nr];
    var info = 'Next: round ' + nr + (lv ? ' · <b>' + lv.name + '</b>' : '') + ', quota ' + fmt(CC.quota(nr, bossNext));
    if (lv) info += '<br>New hole: ' + CC.SHAPES[lv.shape].label;
    if (bossNext) info += '<br><span class="bossName">' + (typeof bossNext === 'string' ? 'Boss: ' + CC.BOSSES[bossNext].name + '!' : 'Boss round! Something odd will happen.') + '</span>';
    $('nextInfo').innerHTML = info;
  }
  $('rerollBtn').addEventListener('click', function () { if (CC.reroll(S)) { SFX.click(); renderShop(); } });
  $('nextBtn').addEventListener('click', function () {
    CC.leaveShop(S);
    mode = 'aim'; spawnT = 0; ev = null;
    show(null);
    syncHud();
    gusts = [];
    if (S.level) {
      floater('Night Fair ' + (S.round - CC.T.fairRound) + '/' + (CC.T.lastRound - CC.T.fairRound) + ': ' + S.level.name, CX, 190, '#ffe9a8', 28);
      floater('New hole: ' + S.hole.label, CX, 222, '#cfe6ff', 20);
    }
    if (S.boss) floater('BOSS: ' + CC.BOSSES[S.boss].name, CX, S.level ? 256 : 130, '#ff8cc6', 30);
  });

  function saveBest(v) {
    best = v;
    try { localStorage.setItem('cc.best', String(v)); } catch (e) { /* ignore */ }
  }

  function gameOver() {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    mode = 'over';
    SFX.lose();
    var newBest = S.total > best;
    if (newBest) saveBest(S.total);
    $('overText').innerHTML = 'You reached round <b>' + S.round + '</b> with <b>' + fmt(S.roundScore) + ' / ' + fmt(S.quota) + '</b>.<br>' +
      'Total score <b>' + fmt(S.total) + '</b>' + (newBest ? ' · new best!' : ' · best ' + fmt(best)) + '<br>' +
      'Best single throw: ' + fmt(S.bestThrow);
    if (dailyKey) DailyRun.finish('cottoncandy', dailyKey, S.total, $('overText'));
    show('over');
  }

  // ------------------------------------------------------------ Candy Path (map of 60 levels)

  var prog = { stars: {}, best: {} };
  try { var sp = JSON.parse(localStorage.getItem('cc.path') || 'null'); if (sp && sp.stars) prog = sp; } catch (e) { /* ignore */ }
  function saveProg() { try { localStorage.setItem('cc.path', JSON.stringify(prog)); } catch (e) { /* ignore */ } }
  var pathLevel = 1;

  function pathTag() {
    var t = CCPath.totalStars(prog);
    $('pathTag').textContent = t ? '⭐' + t + '/' + CCPath.COUNT * 3 : '';
  }

  var STEP = 92, PAD = 70;
  function nodeY(n, h) { return h * (0.52 + 0.27 * Math.sin(n * 0.9)); }
  function openMap() {
    mode = 'map';
    show('map');
    var box = $('mapPath'), h = $('mapScroll').clientHeight || 520;
    box.innerHTML = '';
    box.style.width = (PAD * 2 + STEP * (CCPath.COUNT - 1)) + 'px';
    CCPath.WORLDS.forEach(function (w, i) {
      var d = document.createElement('div');
      d.className = 'world';
      d.style.left = (i ? PAD + STEP * (i * 10 - 0.5) : 0) + 'px';
      d.style.width = (STEP * 10) + 'px';
      d.style.background = 'linear-gradient(180deg, ' + w.color + '33, transparent 70%)';
      d.innerHTML = '<b>' + w.icon + ' ' + w.name + '</b>';
      box.appendChild(d);
    });
    // the candy-stripe road between the nodes
    var svg = '<svg width="' + box.style.width.replace('px', '') + '" height="' + h + '" style="position:absolute;left:0;top:0">';
    var pts = [];
    for (var n = 1; n <= CCPath.COUNT; n++) pts.push((PAD + STEP * (n - 1)) + ',' + nodeY(n, h).toFixed(1));
    svg += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="#fff" stroke-width="16" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>';
    svg += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="#ff8cc6" stroke-width="16" stroke-dasharray="14 14" stroke-linejoin="round"/></svg>';
    box.insertAdjacentHTML('beforeend', svg);
    var cur = CCPath.nextLevel(prog);
    CCPath.LEVELS.forEach(function (L) {
      var b = document.createElement('button'), open = CCPath.unlocked(prog, L.n), st = prog.stars[L.n] || 0;
      b.className = 'node' + (L.boss ? ' boss' : '') + (open ? '' : ' locked') + (L.n === cur ? ' current' : '');
      b.style.left = (PAD + STEP * (L.n - 1)) + 'px';
      b.style.top = nodeY(L.n, h) + 'px';
      b.innerHTML = (open ? (L.boss ? '👹' : '') + L.n : '🔒') +
        (open && st ? '<span class="st">' + '⭐'.repeat(st) + '</span>' : '') +
        (L.shape && L.n > 1 && open ? '<span class="sh">new: ' + CC.SHAPES[L.shape].label + '</span>' : '');
      b.title = 'Level ' + L.n + (L.boss ? ' · ' + CC.BOSSES[L.boss].name : '');
      if (open) b.addEventListener('click', function () { SFX.click(); startPath(L.n); });
      box.appendChild(b);
    });
    $('mapStars').textContent = '⭐ ' + CCPath.totalStars(prog) + ' / ' + CCPath.COUNT * 3;
    var sc = $('mapScroll');
    sc.scrollLeft = Math.max(0, PAD + STEP * (cur - 1) - sc.clientWidth / 2);
  }

  function startPath(n) {
    SFX.unlock();
    dailyKey = null;
    pathLevel = n;
    S = CCPath.start(n);
    mode = 'aim';
    spawnT = 0; ev = null; particles = []; floaters = [];
    show(null);
    syncHud();
    var L = S.path, msg = 'Level ' + n;
    if (L.boss) msg += ': ' + CC.BOSSES[L.boss].name + '!';
    else if (L.shape && n > 1) msg += ': new hole, ' + CC.SHAPES[L.shape].label + '!';
    else if (n === 1) msg += ': pluck the red-ringed bits!';
    floater(msg, CX, 120, '#fff', 22);
    if (L.gifts.length) floater('Free power' + (L.gifts.length > 1 ? 's' : '') + ': ' + L.gifts.map(function (g) { return CC.POWERS[g].name; }).join(' + '), CX, 156, '#ffd84d', 18);
  }

  function pathEnd() {
    mode = 'pathEnd';
    var n = S.path.n, res = CCPath.record(prog, n, S.roundScore), q = S.path.stars;
    saveProg(); pathTag();
    if (!res.stars) SFX.lose();
    $('peTitle').textContent = res.stars ? 'Level ' + n + ' cleared!' : 'So close! Level ' + n;
    var st = '';
    for (var i = 0; i < 3; i++) st += '<span class="' + (i < res.stars ? '' : 'dim') + '" style="animation-delay:' + (0.2 + i * 0.3) + 's">⭐</span>';
    $('peStars').innerHTML = st;
    for (var k = 0; k < res.stars; k++) setTimeout(SFX.coin, 250 + k * 300);
    $('peText').innerHTML = 'Score <b>' + fmt(S.roundScore) + '</b>' + (res.best > S.roundScore ? ' · best ' + fmt(res.best) : '') +
      '<br><span class="small">⭐ ' + fmt(q[0]) + ' · ⭐⭐ ' + fmt(q[1]) + ' · ⭐⭐⭐ ' + fmt(q[2]) + '</span>' +
      (res.stars < 3 ? '<br><span class="small">Same candy and holes every try: learn it and beat it.</span>' : '');
    $('peNext').classList.toggle('hidden', !(res.stars || prog.stars[n]) || n >= CCPath.COUNT);
    show('pathEnd');
  }

  $('pathBtn').addEventListener('click', function () { SFX.unlock(); openMap(); });
  $('mapBack').addEventListener('click', function () { mode = 'title'; pathTag(); show('title'); });
  $('peMap').addEventListener('click', openMap);
  $('peRetry').addEventListener('click', function () { startPath(pathLevel); });
  $('peNext').addEventListener('click', function () { startPath(pathLevel + 1); });
  pathTag();

  $('startBtn').addEventListener('click', function () { startRun(); });
  $('againBtn').addEventListener('click', function () { if (dailyKey) startRun(DailyRun.seed('cottoncandy', dailyKey), dailyKey); else startRun(); });
  DailyRun.mount({ game: 'cottoncandy', title: 'Cotton Candy Toss', url: 'kallejandersson.github.io/cottoncandy/',
    after: $('startBtn'), label: 'Daily candy', onPlay: startRun });
  $('bestLine').textContent = best ? 'Best total score: ' + fmt(best) : '';

  // expose for automated checks
  window.__cc = { get state() { return S; }, get mode() { return mode; }, throwCandy: throwCandy };

  show('title');
  requestAnimationFrame(frame);
})();
