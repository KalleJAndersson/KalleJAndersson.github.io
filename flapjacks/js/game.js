/* Flapjack Weather: drawing, input, HUD and screens. Rules live in rules.js (global FJ). */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var canvas = $('view'), ctx = canvas.getContext('2d');
  var W = 0, H = 0, DPR = 1, scale = 4;
  var s = null;
  var cam = 0;                 // world y at the plate line on screen (scrolls up as the stack grows)
  var clock = 0;
  var debris = [], floaters = [], particles = [], clouds = [];
  var flash = 0, nextThunder = 6, endTimer = -1, hintFade = 0;
  var best = { days: 0, score: 0 };
  try { best = JSON.parse(localStorage.getItem('fj.best')) || best; } catch (e) { /* ignore */ }

  var FONT = 'ui-rounded, "Arial Rounded MT Bold", "Trebuchet MS", system-ui, sans-serif';

  var ICON = {
    bigladle: '🥄', castiron: '🍳', weathervane: '🐓', butter: '🧈', maple: '🍁', blueberry: '🫐', honey: '🍯', windbreak: '🌳',
    spatula: '🥢', calm: '🎐', syrup: '🍶', batter: '🥣'
  };

  // ---------------------------------------------------------------- layout

  function resize() {
    var r = canvas.getBoundingClientRect();
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    scale = W / 112;
  }
  window.addEventListener('resize', resize);

  function onTitle() { return !s || !s.round; }
  function plateLine() { return onTitle() ? H * 0.6 : H - Math.max(110, H * 0.17); }     // screen y of the plate surface
  function panLine() { return Math.min(170, H * 0.26); }           // where the pan sits on screen once the stack is tall
  function sx(x) { return W / 2 + x * scale; }
  function sy(y) { return plateLine() - (y - cam) * scale; }

  // ---------------------------------------------------------------- run flow

  function show(id) {
    ['title', 'shop', 'over'].forEach(function (k) { $(k).classList.toggle('hidden', k !== id); });
    $('hud').classList.toggle('hidden', id !== null);
  }

  // Daily weather: the whole run is seeded by the date, the same for everyone.
  var dailyKey = null;
  function newRun(seed, key) {
    film(function () {
      dailyKey = typeof key === 'string' ? key : null;
      s = FJ.newRun(dailyKey ? seed : window.BOARD_SEED || (Math.random() * 1e9) >>> 0);
      startDay();
    });
  }

  // ------------------------------------------------------------ moving pictures before the first breakfast

  var still = false;           // the film stops the kitchen for a moment while the finger comes down
  // The wind blows to the right all the time: drop above the stack and it misses, drop to the left and it lands.
  // Then two too far out make the tower tip over, and one good one fills the order.
  function film(then) {
    ShowMe.first({ key: 'fj.intro', secs: 14, skipAt: { right: 12, top: 196 }, then: function () { still = false; $('tapHint').style.opacity = ''; then(); }, script: function* (h) {
      s = FJ.newRun(2); startDay(); toastTimer = 0; $('toast').classList.remove('show'); $('tapHint').style.opacity = '0';
      var rd = s.round, WIND = 38, base = [0, 0.5, -0.5];
      rd.weather = 'breezy'; rd.gusts = [{ t: 0, a: WIND }, { t: 900, a: WIND }]; rd.target = 9; rd.batter = 12; rd.panPhase = -0.9; rd.panW = 1.9;
      base.forEach(function (x) { rd.stack.push({ x: x, w: rd.width, glued: false, perfect: false }); });
      function at(x, y) { var r = canvas.getBoundingClientRect(); return { x: r.left + x, y: r.top + y }; }
      function top() { return at(sx(FJ.support(rd).x), sy(FJ.topY(rd))); }
      function finger() { return at(W * 0.5, H - 74); }
      // wait until a pancake dropped now would land at x, then tap
      function* flip(x) {
        var t = 0;
        yield function (dt) { t += dt; if (FJ.canDrop(s) && Math.abs(FJ.predict(s) - x) < 1.3) still = true; return still || t > 5; };
        yield 0.12; yield h.tap(function () { still = false; FJ.drop(s); });
        t = 0; yield function (dt) { t += dt; return !rd.falling || t > 3; };
      }
      yield 0.5; h.ring(at(W - 34, 128), 1.7, 34); yield 0.7;                    // the windsock
      yield h.go(finger, 0.5);
      yield* flip(FJ.support(rd).x + WIND / 2); h.mark(false, function () { var p = top(); return { x: p.x + 24 * scale, y: p.y }; }); yield 0.3;
      yield* flip(FJ.support(rd).x); h.mark(true, function () { var p = top(); return { x: p.x - 24 * scale, y: p.y }; });
      yield* flip(FJ.support(rd).x + 12.5);
      yield* flip(FJ.support(rd).x + 12.5); h.mark(false, function () { var p = top(); return { x: p.x + 24 * scale, y: p.y }; });
      rd.target = rd.stack.length + 1; yield 0.3;
      yield* flip(FJ.support(rd).x); h.hide(); h.mark(true, function () { var p = top(); return { x: p.x - 24 * scale, y: p.y }; });
      yield 1.5;
    } });
  }

  function startDay() {
    FJ.startRound(s);
    cam = 0; debris = []; floaters = []; endTimer = -1; hintFade = 0;
    clouds = [];
    for (var i = 0; i < 6; i++) clouds.push({ x: Math.random() * 1.4 - 0.2, y: Math.random(), s: 0.6 + Math.random() * 0.8 });
    show(null);
    var w = FJ.WEATHER[s.round.weather];
    toast(w.icon + ' ' + w.name + ': ' + w.desc + '<br>Order: ' + s.round.target + ' pancakes', 3.5);
    renderPowers();
  }

  var toastTimer = 0;
  function toast(html, secs) {
    $('toast').innerHTML = html;
    $('toast').classList.add('show');
    toastTimer = secs || 2;
  }

  // ---------------------------------------------------------------- input

  function tryDrop() {
    if (!s || s.phase !== 'play') return;
    SFX.unlock();
    if (FJ.drop(s)) hintFade = 1;
  }
  canvas.addEventListener('pointerdown', function (e) { e.preventDefault(); tryDrop(); });
  window.addEventListener('keydown', function (e) {
    if (e.code === 'Space' || e.code === 'Enter') {
      if (s && s.phase === 'play') { e.preventDefault(); tryDrop(); }
    } else if (e.key === '1' || e.key === '2') {
      usePower(+e.key - 1);
    } else if (e.key === 'm' || e.key === 'M') toggleMute();
  });

  function usePower(i) {
    if (!s || !FJ.usePower(s, i)) return;
    renderPowers();
  }

  function toggleMute() {
    var m = SFX.toggle();
    $('muteBtn').textContent = m ? '🔇' : '🔊';
  }
  $('muteBtn').textContent = SFX.isMuted() ? '🔇' : '🔊';
  $('muteBtn').addEventListener('click', toggleMute);

  function renderPowers() {
    var box = $('powers');
    box.innerHTML = '';
    s.powers.forEach(function (id, i) {
      var b = document.createElement('button');
      b.className = 'powerBtn';
      b.textContent = ICON[id] + ' ' + FJ.POWERS[id].name;
      b.title = FJ.POWERS[id].desc;
      b.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
      b.addEventListener('click', function (e) { e.stopPropagation(); usePower(i); });
      box.appendChild(b);
    });
  }

  // ---------------------------------------------------------------- events from the rules

  function handleEvents() {
    FJ.takeEvents(s).forEach(function (ev) {
      var top = FJ.topY(s.round);
      if (ev.type === 'flip') SFX.flip();
      else if (ev.type === 'land') {
        SFX.plop();
        crumbs(ev.x, top, '#d89a45', 5);
        if (ev.glued) floater(ev.x, top + 4, 'Sticky!', '#b0631b');
        else if (ev.pts > 10) floater(ev.x, top + 4, '+' + ev.pts + ' tall!', '#7a5a2a');
      } else if (ev.type === 'perfect') {
        SFX.perfect(ev.streak);
        syrupSplash(ev.x, top);
        floater(ev.x, top + 6, ev.streak > 1 ? 'Perfect ×' + Math.min(ev.streak, 5) : 'Perfect!', '#c9711d');
      } else if (ev.type === 'bonus') {
        floater(0, FJ.topY(s.round) + 14, '🥣 ' + ev.text, '#3a86b8');
        SFX.coin();
      } else if (ev.type === 'miss') {
        SFX.miss();
        debris.push({ x: ev.x, y: top + FJ.PANCAKE_H / 2, vx: ev.dir * 22, vy: 8, rot: 0, vr: ev.dir * 4, w: s.round.width });
        floater(ev.x, top + 8, 'Whoops!', '#a23b2a');
      } else if (ev.type === 'topple') {
        SFX.topple();
        var dir = ev.pancakes[ev.pancakes.length - 1].x > (ev.from > 0 ? s.round.stack[ev.from - 1].x : 0) ? 1 : -1;
        ev.pancakes.forEach(function (p, i) {
          debris.push({ x: p.x, y: (ev.from + i) * FJ.PANCAKE_H + FJ.PANCAKE_H / 2, vx: dir * (10 + i * 5), vy: 4 + i * 2, rot: 0, vr: dir * (2 + i), w: p.w });
        });
        floater(0, FJ.topY(s.round) + 12, 'Topple! −' + ev.pancakes.length, '#a23b2a');
      } else if (ev.type === 'served') {
        SFX.served();
        floater(0, FJ.topY(s.round) + 16, 'Order up!', '#3d8b3d');
        endTimer = 1.6;
      } else if (ev.type === 'short') {
        SFX.short();
        floater(0, FJ.topY(s.round) + 16, 'Out of batter…', '#a23b2a');
        endTimer = 1.6;
      } else if (ev.type === 'power') {
        SFX.power();
        floater(0, FJ.topY(s.round) + 16, FJ.POWERS[ev.id].name, '#3a86b8');
      }
    });
  }

  function floater(x, y, text, color) { floaters.push({ x: x, y: y, text: text, color: color, t: 0 }); }

  function crumbs(x, y, color, n) {
    for (var i = 0; i < n; i++) particles.push({ x: x + (Math.random() - 0.5) * 20, y: y, vx: (Math.random() - 0.5) * 30, vy: 10 + Math.random() * 15, life: 0.6, color: color, r: 0.8 });
  }
  function syrupSplash(x, y) {
    for (var i = 0; i < 12; i++) particles.push({ x: x + (Math.random() - 0.5) * 14, y: y, vx: (Math.random() - 0.5) * 40, vy: 15 + Math.random() * 25, life: 0.8, color: i % 3 ? '#a8571a' : '#ffd77a', r: 1.1 });
  }

  // ---------------------------------------------------------------- update

  var last = 0;
  function frame(now) {
    var dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    clock += dt;
    if (s && s.round && !still && (s.phase === 'play' || endTimer > 0)) {
      FairPlay.even(dt, function (p) { FJ.step(s, p); });
      handleEvents();
      updateCamera(dt);
      if (endTimer > 0) { endTimer -= dt; if (endTimer <= 0 && !ShowMe.on) finishDay(); }
    }
    if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) $('toast').classList.remove('show'); }
    updateFx(dt);
    draw();
    if (s && s.round) updateHud();
    requestAnimationFrame(frame);
  }

  function updateCamera(dt) {
    var rd = s.round;
    var panY = FJ.topY(rd) + FJ.DROP_H + 4;
    var want = Math.max(0, panY - (plateLine() - panLine()) / scale);
    cam += (want - cam) * Math.min(1, dt * 3);
  }

  function windNow() { return s && s.round ? FJ.windAt(s.round, s.round.t) : 0; }

  function updateFx(dt) {
    var wind = windNow();
    debris.forEach(function (d) { d.vy -= 90 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.rot += d.vr * dt; });
    debris = debris.filter(function (d) { return d.y > cam - 80; });
    particles.forEach(function (p) { p.vy -= 70 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; });
    particles = particles.filter(function (p) { return p.life > 0; });
    floaters.forEach(function (f) { f.t += dt; f.y += 8 * dt; });
    floaters = floaters.filter(function (f) { return f.t < 1.4; });
    clouds.forEach(function (c) {
      c.x += (0.01 + wind * 0.0012) * dt * c.s;
      if (c.x > 1.3) c.x = -0.3; if (c.x < -0.3) c.x = 1.3;
    });
    if (s && s.round && s.round.weather === 'storm' && s.phase === 'play') {
      nextThunder -= dt;
      if (nextThunder <= 0) { flash = 1; SFX.thunder(); nextThunder = 6 + Math.random() * 8; }
    }
    flash = Math.max(0, flash - dt * 2.5);
    if (hintFade > 0) $('tapHint').style.opacity = '0';
  }

  // ---------------------------------------------------------------- drawing

  function draw() {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    var weather = s && s.round ? s.round.weather : 'sunny';
    var sky = FJArt.MOOD[weather];
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, sky[0]); g.addColorStop(1, sky[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    if (weather === 'sunny' || weather === 'breezy') FJArt.sun(ctx, W * 0.17, onTitle() ? H * 0.17 : 176, clock);
    drawClouds(weather);
    drawHills();
    if (onTitle()) { drawTable(); drawTitleStack(); drawWeatherFx('breezy'); FJArt.awning(ctx, W, 34, DPR); return; }

    drawTable();
    var rd = s.round;
    drawStack(rd);
    if (s.phase === 'play' && FJ.showsShadow(s) && !rd.ended) drawShadow(rd);
    debris.forEach(function (d) { drawPancake(d.x, d.y, d.w, d.rot, false); });
    if (rd.falling) drawFalling(rd.falling);
    drawPan(rd);
    drawParticles();
    drawWeatherFx(weather);
    drawWindsock();
    FJArt.awning(ctx, W, 80, DPR);
    drawFloaters();
    if (flash > 0 && !VBSettings.calm()) { ctx.fillStyle = 'rgba(255,255,255,' + (flash * 0.6) + ')'; ctx.fillRect(0, 0, W, H); }
  }


  function drawClouds(weather) {
    var dark = weather === 'storm' ? ['#6b778a', '#566277'] : weather === 'drizzle' ? ['#b7c1ca', '#97a4b0'] : ['#ffffff', '#d3e8f4'];
    clouds.forEach(function (c) {
      var x = c.x * W, y = 90 + c.y * H * 0.35 + cam * scale * 0.15;
      y = ((y % (H * 0.7)) + H * 0.7) % (H * 0.7) + 60;
      Scenery.cloud(ctx, x, y, 0.75 * c.s * (W / 400), dark[0], dark[1]);
    });
  }

  function drawHills() {
    var base = plateLine() + 26 + cam * scale * 0.35;
    if (base - 330 > H) return;
    FJArt.land(ctx, W, base, DPR, s && s.round ? s.round.weather : 'sunny');
  }

  function drawTable() {
    var top = sy(0) + 4;
    if (top - 80 > H) return;
    var back = top - 9;
    FJArt.table(ctx, W, back, H - plateLine() + 60, DPR);
    if (!onTitle()) FJArt.things(ctx, W, back + 6);
    FJArt.plate(ctx, W / 2, top, (s && s.round ? s.round.plateW : FJ.PLATE_W) * scale * (onTitle() ? TITLE_K : 1));
  }

  function ellipse(x, y, rx, ry) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2); ctx.fill(); }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  /** A pancake centred on world (x, y), seen from the side. rot tilts it (for falling bits). */
  function drawPancake(x, y, w, rot, glued, thick) {
    var px = sx(x), py = sy(y), pw = w * scale, ph = (thick || FJ.PANCAKE_H) * scale * 0.92;
    ctx.save();
    ctx.translate(px, py);
    if (rot) ctx.rotate(rot);
    FJArt.pancake(ctx, pw, ph, glued);
    ctx.restore();
  }

  function drawStack(rd) {
    var n = rd.stack.length;
    var wob = FJ.wobble(rd);
    var shake = wob > 0.55 ? (wob - 0.55) * Math.sin(clock * 14) * 1.6 : 0;
    for (var i = 0; i < n; i++) {
      var p = rd.stack[i];
      var lean = shake * (i + 1) / n;
      drawPancake(p.x + lean, i * FJ.PANCAKE_H + FJ.PANCAKE_H / 2, p.w, lean * 0.01, p.glued && i > 0);
    }
    if (n) {
      var t = rd.stack[n - 1];
      var bx = sx(t.x + shake), by = sy(n * FJ.PANCAKE_H) - 1;
      // butter pat on top
      ctx.save(); ctx.translate(bx, by); FJArt.butter(ctx, scale * 0.8); ctx.restore();
    }
    if (wob > 0.75 && n > 1 && !rd.ended) {
      ctx.fillStyle = 'rgba(162,59,42,' + (0.5 + 0.5 * Math.sin(clock * 10)) + ')';
      ctx.font = '900 ' + Math.round(4 * scale) + 'px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText('wobbly!', sx(rd.stack[n - 1].x), sy(n * FJ.PANCAKE_H) - 6 * scale);
    }
  }

  function drawShadow(rd) {
    var x = FJ.predict(s);
    var y = FJ.topY(rd) + FJ.PANCAKE_H / 2;
    var sup = FJ.support(rd);
    var ok = Math.abs(x - sup.x) <= sup.w / 2;
    var perfect = Math.abs(x - sup.x) <= rd.perfectW;
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = perfect ? 'rgba(60,150,60,.95)' : ok ? 'rgba(255,255,255,.95)' : 'rgba(200,60,40,.9)';
    roundRect(sx(x - rd.width / 2), sy(y) - FJ.PANCAKE_H * scale / 2, rd.width * scale, FJ.PANCAKE_H * scale * 0.92, FJ.PANCAKE_H * scale / 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawFalling(f) {
    // flip: one full turn over the fall, shown as the pancake's apparent thickness
    var a = f.age * Math.PI * 2;
    var thick = FJ.PANCAKE_H + Math.abs(Math.sin(a)) * f.w * 0.55;
    drawPancake(f.x, f.y + FJ.PANCAKE_H / 2, f.w * (0.85 + 0.15 * Math.abs(Math.cos(a))), 0, false, thick);
  }

  function drawPan(rd) {
    var x = FJ.panX(rd), y = FJ.topY(rd) + FJ.DROP_H + FJ.PANCAKE_H / 2;
    var px = sx(x), py = sy(y);
    var r = (rd.width / 2 + 3) * scale;
    // handle (points away from the middle so it never hides the pancake)
    var dir = Math.cos(rd.panPhase) >= 0 ? -1 : 1;
    FJArt.pan(ctx, px, py, r, dir, scale);
    if (!rd.falling && rd.reload <= 0 && rd.batter > 0 && !rd.ended) {
      drawPancake(x, y + FJ.PANCAKE_H * 0.35, rd.width * 0.92, 0, false, FJ.PANCAKE_H * 0.8);
      // steam
      ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 1.5;
      for (var i = -1; i <= 1; i++) {
        ctx.beginPath();
        var bx = px + i * 6 * scale, by = py - 5 * scale;
        ctx.moveTo(bx, by);
        ctx.quadraticCurveTo(bx + Math.sin(clock * 3 + i) * 6, by - 8, bx, by - 16);
        ctx.stroke();
      }
    }
  }

  function drawParticles() {
    particles.forEach(function (p) {
      ctx.globalAlpha = Math.min(1, p.life * 2);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y), p.r * scale, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  // weather particles live in screen space
  var drops = [];
  function drawWeatherFx(weather) {
    var wind = windNow();
    var want = weather === 'drizzle' ? 70 : weather === 'storm' ? 110 : weather === 'snow' ? 70 : (weather === 'gusty' || weather === 'breezy') ? 10 : 0;
    while (drops.length < want) drops.push({ x: Math.random() * W, y: Math.random() * H, k: Math.random() });
    if (drops.length > want) drops.length = want;
    var dt = 1 / 60;
    drops.forEach(function (d) {
      if (weather === 'snow') {
        d.x += (wind * 2 + Math.sin(clock + d.k * 6) * 15) * dt; d.y += (30 + d.k * 25) * dt;
        ctx.fillStyle = 'rgba(255,255,255,.9)';
        ctx.beginPath(); ctx.arc(d.x, d.y, 1.5 + d.k * 2, 0, Math.PI * 2); ctx.fill();
      } else if (weather === 'drizzle' || weather === 'storm') {
        var vx = wind * 6, vy = 420 + d.k * 200;
        d.x += vx * dt; d.y += vy * dt;
        ctx.strokeStyle = 'rgba(220,235,255,.55)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - vx * 0.03, d.y - vy * 0.03); ctx.stroke();
      } else {
        // leaves
        d.x += (wind * 7 + 20 * Math.sign(wind || 1)) * dt; d.y += (20 + Math.sin(clock * 2 + d.k * 9) * 30) * dt;
        ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(clock * 3 + d.k * 6);
        ctx.fillStyle = d.k > 0.5 ? '#7fb34d' : '#d8a93c';
        ctx.beginPath(); ctx.ellipse(0, 0, 5, 2.4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      if (d.y > H + 10) { d.y = -10; d.x = Math.random() * W; }
      if (d.x > W + 20) d.x = -20; if (d.x < -20) d.x = W + 20;
    });
  }

  function drawWindsock() {
    var wind = windNow();
    var max = 50;
    var x = W - 48, y = 122;
    ctx.strokeStyle = '#6b4a2e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x, y + 60); ctx.stroke();
    var k = Math.min(1, Math.abs(wind) / max);
    var dir = wind >= 0 ? 1 : -1;
    var len = 34;
    var droop = (1 - k) * 0.95;            // limp when calm, straight out when windy
    var ang = dir > 0 ? droop * Math.PI / 2 : Math.PI - droop * Math.PI / 2;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang + Math.sin(clock * (4 + k * 10)) * 0.05 * (0.3 + k));
    for (var i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 ? '#ffffff' : '#ef6a3a';
      var a0 = i * len / 4, a1 = (i + 1) * len / 4;
      var h0 = 7 - i * 1.2, h1 = 7 - (i + 1) * 1.2;
      ctx.beginPath();
      ctx.moveTo(a0, -h0); ctx.lineTo(a1, -h1); ctx.lineTo(a1, h1); ctx.lineTo(a0, h0); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  function drawFloaters() {
    ctx.textAlign = 'center';
    floaters.forEach(function (f) {
      var a = f.t < 1 ? 1 : 1 - (f.t - 1) / 0.4;
      ctx.globalAlpha = Math.max(0, a);
      ctx.font = '900 ' + Math.round(5 * scale * (1 + Math.max(0, 0.25 - f.t))) + 'px ' + FONT;
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,.9)';
      var x = Math.max(60, Math.min(W - 60, sx(f.x)));
      ctx.strokeText(f.text, x, sy(f.y));
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, x, sy(f.y));
    });
    ctx.globalAlpha = 1;
  }

  // A tall stack on the title, swaying a little.
  var TITLE_K = 1.45;
  function drawTitleStack() {
    var xs = [0, 1.5, -1, 2, 0.5, -1.5, 0, 1], k = TITLE_K, th = FJ.PANCAKE_H * scale * k, w = FJ.PANCAKE_W * scale * k;
    var n = Math.max(4, Math.min(xs.length, Math.floor((plateLine() - $('title').querySelector('.tag').getBoundingClientRect().bottom - 34) / th)));
    for (var i = 0; i < n; i++) {
      ctx.save(); ctx.translate(W / 2 + xs[i] * scale + Math.sin(clock * 1.6) * i * 0.5, sy(0) - th * (i + 0.5));
      FJArt.pancake(ctx, w, th * 0.94, i === 2 || i === n - 1);
      if (i === n - 1) { ctx.translate(0, -th * 0.5); FJArt.butter(ctx, scale * 1.3); }
      ctx.restore();
    }
  }

  // ---------------------------------------------------------------- HUD

  function updateHud() {
    var rd = s.round, w = FJ.WEATHER[rd.weather];
    $('hDay').textContent = 'Day ' + s.day + ' ' + w.icon;
    $('orderText').textContent = '🥞 ' + rd.stack.length + ' / ' + rd.target;
    $('orderFill').style.width = Math.min(100, rd.stack.length / rd.target * 100) + '%';
    $('hHearts').textContent = '❤️'.repeat(Math.max(0, s.hearts)) + '🤍'.repeat(Math.max(0, 3 - s.hearts));
    $('hBatter').textContent = '🥣 ' + rd.batter;
    $('hCoins').textContent = '🪙 ' + s.coins;
    var wind = windNow();
    var bars = Math.round(Math.min(1, Math.abs(wind) / 50) * 5);
    $('windArrow').textContent = Math.abs(wind) < 2 ? '·' : wind > 0 ? '→' : '←';
    $('windBars').textContent = bars ? '●'.repeat(bars) + '○'.repeat(5 - bars) : 'calm';
  }

  // ---------------------------------------------------------------- between breakfasts

  function finishDay() {
    endTimer = -1;
    if (window.Leaderboard && Leaderboard.season) Leaderboard.season({ score: s.score });
    if (s.day > best.days || s.score > best.score) {
      best = { days: Math.max(best.days, s.history.filter(function (h) { return h.served; }).length), score: Math.max(best.score, s.score) };
      try { localStorage.setItem('fj.best', JSON.stringify(best)); } catch (e) { /* ignore */ }
    }
    if (s.phase === 'over') return showOver();
    showShop();
  }

  function showShop() {
    var rd = s.round;
    $('shopTitle').textContent = rd.ended === 'served' ? 'Breakfast served! 🥞' : 'A short stack… 💔';
    $('payout').innerHTML = rd.payout.map(function (p) {
      return '<div class="line"><span>' + p[0] + '</span><b>+' + p[1] + ' 🪙</b></div>';
    }).join('') + (rd.bonuses || []).map(function (b) {
      return '<div class="line"><span>🏗️ ' + b[0] + '</span><b>+' + b[1] + ' pts</b></div>';
    }).join('') + '<div class="line"><span>Score</span><b>' + s.score + '</b></div>';
    $('wonBanner').classList.toggle('hidden', !(s.won && s.day === FJ.DAYS_TO_WIN));
    var nw = FJ.WEATHER[s.nextWeather];
    var nextOrder = FJ.orderSize(s.day + 1) + (nw.boss ? 2 : 0);
    $('forecast').innerHTML = 'Tomorrow (day ' + (s.day + 1) + '): <b>' + nw.icon + ' ' + nw.name + '</b><br>' + nw.desc + '<br>Order: <b>' + nextOrder + '</b> pancakes';
    renderShop();
    show('shop');
    if (rd.coinsEarned) SFX.coin();
  }

  function renderShop() {
    $('sCoins').textContent = s.coins;
    var box = $('offers');
    box.innerHTML = '';
    s.offers.forEach(function (o, i) {
      var def = (o.kind === 'perk' ? FJ.PERKS : FJ.POWERS)[o.id];
      var el = document.createElement('div');
      el.className = 'offer ' + o.kind + (o.sold ? ' sold' : '');
      el.innerHTML = '<div class="ic">' + ICON[o.id] + '</div><div class="tx"><div class="kind">' +
        (o.kind === 'perk' ? 'Kitchen upgrade' : 'One use') + '</div><div class="nm">' + def.name + '</div>' + def.desc + '</div>';
      var b = document.createElement('button');
      b.textContent = o.sold ? 'Bought' : o.cost + ' 🪙';
      b.disabled = !FJ.canBuy(s, i);
      b.addEventListener('click', function () { if (FJ.buy(s, i)) { SFX.coin(); renderShop(); } });
      el.appendChild(b);
      box.appendChild(el);
    });
    var owned = $('owned');
    var html = '<div>Kitchen (' + s.perks.length + '/' + FJ.PERK_SLOTS + '): ' +
      (s.perks.length ? '' : '<span class="small">nothing yet</span>') + '</div>';
    owned.innerHTML = html;
    s.perks.forEach(function (id, i) {
      var c = document.createElement('span');
      c.className = 'chip';
      c.title = FJ.PERKS[id].desc;
      c.textContent = ICON[id] + ' ' + FJ.PERKS[id].name;
      var sb = document.createElement('button');
      sb.textContent = 'sell ' + Math.floor(FJ.PERKS[id].cost / 2);
      sb.addEventListener('click', function () { FJ.sellPerk(s, i); SFX.click(); renderShop(); });
      c.appendChild(sb);
      owned.appendChild(c);
    });
    var pw = document.createElement('div');
    pw.innerHTML = 'Pocket (' + s.powers.length + '/' + FJ.POWER_SLOTS + '): ' +
      (s.powers.length ? s.powers.map(function (id) { return '<span class="chip pw">' + ICON[id] + ' ' + FJ.POWERS[id].name + '</span>'; }).join('') : '<span class="small">empty</span>');
    owned.appendChild(pw);
    $('rerollBtn').textContent = 'Restock · ' + s.rerollCost + ' 🪙';
    $('rerollBtn').disabled = s.coins < s.rerollCost;
  }

  $('rerollBtn').addEventListener('click', function () { if (FJ.reroll(s)) { SFX.click(); renderShop(); } });
  $('nextBtn').addEventListener('click', function () { SFX.unlock(); SFX.click(); startDay(); });

  function showOver() {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    var served = s.history.filter(function (h) { return h.served; }).length;
    var perfects = s.history.reduce(function (a, h) { return a + h.perfects; }, 0);
    $('overText').innerHTML = 'You served <b>' + served + '</b> breakfast' + (served === 1 ? '' : 's') + ' in ' + s.day + ' days' +
      (s.won ? ', and beat the week! 🏆' : '.') + '<br>Perfect flips: <b>' + perfects + '</b><br>Score: <b>' + s.score + '</b>' +
      '<br><span class="small">Best: ' + best.days + ' breakfasts, ' + best.score + ' points</span>';
    if (dailyKey) DailyRun.finish('flapjacks', dailyKey, s.score, $('overText'));
    show('over');
  }

  // ---------------------------------------------------------------- title

  function showTitle() {
    show('title');
    $('bestLine').textContent = best.score ? 'Best: ' + best.days + ' breakfasts served, ' + best.score + ' points' : '';
  }
  $('startBtn').addEventListener('click', function () { SFX.unlock(); SFX.click(); newRun(); });
  $('againBtn').addEventListener('click', function () {
    SFX.unlock(); SFX.click();
    if (dailyKey) newRun(DailyRun.seed('flapjacks', dailyKey), dailyKey); else newRun();
  });
  DailyRun.mount({ game: 'flapjacks', title: 'Flapjack Weather', url: 'kallejandersson.github.io/flapjacks/',
    after: $('startBtn'), label: 'Daily weather', onPlay: function (seed, key) { SFX.unlock(); SFX.click(); newRun(seed, key); } });

  resize();
  showTitle();
  requestAnimationFrame(frame);

  // for screenshots and debugging
  window.FJGame = { state: function () { return s; }, newRun: newRun, startDay: startDay };
  // For squad battles (shared/battle.js): the score right now, null when no round is going on.
  window.RoundNow = function () { return s && s.phase !== 'over' ? s.score : null; };
})();
