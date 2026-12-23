/* Meridian: Abandon Ship. Drawing, screens and input. The rules live in rules.js (SR). */
(function () {
  'use strict';
  var W = 960, H = 600;
  var stage = document.getElementById('stage'), cv = document.getElementById('view'), g = cv.getContext('2d');
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- layout ---------- */
  var CW = 72, RH = 50, CX = 480, SEA_Y = 392;
  var scale = 1, pxr = 1;
  function resize() {
    scale = Math.min(window.innerWidth / W, window.innerHeight / H);
    stage.style.transform = 'translate(-50%, -50%) scale(' + scale + ')';
    pxr = Math.min(2.5, Math.max(1, (window.devicePixelRatio || 1) * scale));
    cv.width = W * pxr; cv.height = H * pxr;
  }
  window.addEventListener('resize', resize);
  resize();

  /* ---------- state ---------- */
  var s = null, mode = 'title', paused = false, speed = 1, tool = 'steward', hover = null;
  var seenEvents = 0, feed = [], endTimer = 0, sinkAnim = 0, creakAt = 10, levelIdx = 0, realT = 0;
  var awayBoats = [];
  var progress = loadProgress();

  function loadProgress() {
    try { var p = JSON.parse(localStorage.getItem('meridian.best') || '[]'); if (Array.isArray(p)) return p; } catch (e) {}
    return [];
  }
  function saveProgress() { try { localStorage.setItem('meridian.best', JSON.stringify(progress)); } catch (e) {} }

  /* ---------- ship geometry ---------- */
  function angle() { return s ? Math.atan2(s.trim * RH, 5 * CW) + sinkAnim * 0.12 : 0; }
  function shipY() { return SEA_Y + Math.sin(realT * 0.7) * 1.5 + sinkAnim * sinkAnim * 60; }
  function lx(u) { return (u - 5) * CW; }
  function ly(h) { return ((SR.DRAFT + (s ? s.sink : 0)) - h) * RH; }

  function toShip(sx, sy) {
    var a = angle(), dx = sx - CX, dy = sy - shipY();
    var x = dx * Math.cos(a) - dy * Math.sin(a), y = dx * Math.sin(a) + dy * Math.cos(a);
    return { u: x / CW + 5, h: SR.DRAFT + s.sink - y / RH };
  }
  function toScreen(u, h) {
    var a = -angle(), x = lx(u), y = ly(h);
    return { x: CX + x * Math.cos(a) - y * Math.sin(a), y: shipY() + x * Math.sin(a) + y * Math.cos(a) };
  }

  function hullPath() {
    g.beginPath();
    g.moveTo(lx(-0.45), ly(3.55));
    g.lineTo(lx(0.35), ly(0));
    g.lineTo(lx(9.55), ly(0));
    g.quadraticCurveTo(lx(10.1), ly(0.2), lx(10.05), ly(1.2));
    g.lineTo(lx(10.3), ly(3.35));
    g.closePath();
  }

  /* ---------- drawing ---------- */
  var stars = [];
  (function () { var r = SR.rng(7); for (var i = 0; i < 140; i++) stars.push([r() * W, r() * 300, r() * 1.4 + 0.3, r() * 6]); })();

  function drawSky() {
    var sky = g.createLinearGradient(0, 0, 0, SEA_Y);
    sky.addColorStop(0, '#03050c'); sky.addColorStop(1, '#14203a');
    g.fillStyle = sky; g.fillRect(0, 0, W, SEA_Y);
    for (var i = 0; i < stars.length; i++) {
      var st = stars[i];
      g.globalAlpha = 0.45 + 0.35 * Math.sin(realT * 1.3 + st[3]);
      g.fillStyle = '#dfe8ff'; g.fillRect(st[0], st[1], st[2], st[2]);
    }
    g.globalAlpha = 1;
    // moon
    g.fillStyle = 'rgba(240,232,210,.9)'; g.beginPath(); g.arc(820, 80, 18, 0, 7); g.fill();
    g.fillStyle = '#071022'; g.beginPath(); g.arc(828, 75, 16, 0, 7); g.fill();
    // far sea
    var sea = g.createLinearGradient(0, SEA_Y - 70, 0, H);
    sea.addColorStop(0, '#0d1a2e'); sea.addColorStop(1, '#030812');
    g.fillStyle = sea; g.fillRect(0, SEA_Y - 70, W, H);
    g.strokeStyle = 'rgba(160,190,230,.08)';
    for (var y = SEA_Y - 60; y < H; y += 14) {
      g.beginPath();
      for (var x = 0; x <= W; x += 24) g.lineTo(x, y + Math.sin(x * 0.03 + realT * 0.8 + y) * 1.5);
      g.stroke();
    }
    // moon path
    g.fillStyle = 'rgba(240,232,210,.06)'; g.fillRect(800, SEA_Y - 70, 40, H);
    // rescue ship lights on the horizon
    if (s) {
      var f = Math.min(1, s.t / s.level.rescueAt);
      if (f > 0.15) {
        var rx = 960 - f * 220, ry = SEA_Y - 72;
        g.fillStyle = 'rgba(255,220,150,' + Math.min(1, (f - 0.15) * 3) + ')';
        for (var k = 0; k < 4 + f * 6; k++) g.fillRect(rx + k * 4 * f, ry - (k % 3), 1.6 + f, 1.6 + f);
      }
    }
  }

  function drawShip() {
    var L = s.level, c, r, u;
    g.save();
    g.translate(CX, shipY());
    g.rotate(-angle());

    // superstructure behind the boats
    g.fillStyle = '#d8d2c2';
    g.fillRect(lx(2.2), ly(3.75), 6.4 * CW, 0.75 * RH);
    g.fillStyle = s.power ? '#f6d27a' : '#2b2f38';
    for (u = 2.45; u < 8.5; u += 0.32) g.fillRect(lx(u), ly(3.55), 7, 6);
    // funnels
    [3.6, 5.4, 7.2].forEach(function (fu, i) {
      g.fillStyle = '#c9852c'; g.fillRect(lx(fu), ly(5.1), 0.55 * CW, 1.35 * RH);
      g.fillStyle = '#1a1a1a'; g.fillRect(lx(fu), ly(5.1), 0.55 * CW, 0.28 * RH);
    });
    // masts and bridge
    g.strokeStyle = '#8b8577'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(lx(0.9), ly(3.4)); g.lineTo(lx(0.9), ly(5.6)); g.moveTo(lx(9.3), ly(3.3)); g.lineTo(lx(9.3), ly(5.3)); g.stroke();
    g.fillStyle = '#efe9da'; g.fillRect(lx(SR.BRIDGE + 0.05), ly(4.15), 0.9 * CW, 0.42 * RH);
    g.fillStyle = s.power ? '#9fd0ff' : '#334'; g.fillRect(lx(SR.BRIDGE + 0.15), ly(4.05), 0.7 * CW, 6);

    // hull
    hullPath();
    g.fillStyle = '#1b1f27'; g.fill();
    g.save(); hullPath(); g.clip();
    // decks / rooms
    for (r = 1; r <= 3; r++) {
      var f = SR.floorOf(r);
      for (c = 0; c < SR.NC; c++) {
        var lit = s.power ? (r === 1 ? '#3b3a3a' : '#33332f') : '#191b20';
        if (c === L.engine && r > 1) lit = s.power ? '#2c3440' : '#14181e';
        g.fillStyle = lit;
        g.fillRect(lx(c) + 1, ly(f + 1) + 1, CW - 2, RH - 2);
        if (s.power && !(c === L.engine && r > 1)) {
          g.fillStyle = 'rgba(255,214,140,.07)'; g.fillRect(lx(c) + 1, ly(f + 1) + 1, CW - 2, RH * 0.5);
        }
      }
    }
    // engine room machinery
    g.fillStyle = '#4e5866';
    g.fillRect(lx(L.engine + 0.12), ly(1.0), 0.32 * CW, 0.8 * RH);
    g.fillRect(lx(L.engine + 0.55), ly(1.0), 0.32 * CW, 0.8 * RH);
    g.fillRect(lx(L.engine + 0.2), ly(1.85), 0.6 * CW, 0.6 * RH);
    g.fillStyle = s.power ? '#7dff9a' : '#ff5a4a';
    g.beginPath(); g.arc(lx(L.engine + 0.5), ly(1.95), 3.5, 0, 7); g.fill();
    // stairs
    g.strokeStyle = '#8f8570'; g.lineWidth = 1.5;
    L.stairs.forEach(function (sc) {
      for (var rr = 1; rr <= 3; rr++) {
        var f0 = SR.floorOf(rr);
        g.beginPath();
        for (var k = 0; k <= 5; k++) {
          var uu = sc + 0.32 + k * 0.07, hh = f0 + k * 0.2;
          if (k === 0) g.moveTo(lx(uu), ly(hh)); else { g.lineTo(lx(uu), ly(hh - 0.2)); g.lineTo(lx(uu), ly(hh)); }
        }
        g.stroke();
      }
    });
    // water
    for (c = 0; c < SR.NC; c++) {
      var wh = s.h[c];
      if (wh <= 0.005) continue;
      var top = ly(wh) + Math.sin(realT * 2 + c) * 1.2;
      g.fillStyle = 'rgba(38,104,170,.78)';
      g.fillRect(lx(c), top, CW, ly(0) - top + 4);
      g.fillStyle = 'rgba(150,200,255,.35)';
      g.fillRect(lx(c), top, CW, 2);
    }
    // breaches
    L.breaches.forEach(function (b) {
      g.strokeStyle = '#000'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(lx(b.col + 0.2), ly(0.25)); g.lineTo(lx(b.col + 0.45), ly(0.45)); g.lineTo(lx(b.col + 0.7), ly(0.3)); g.stroke();
    });
    g.restore();

    // deck lines and bulkheads
    g.strokeStyle = '#6a6458'; g.lineWidth = 1.5;
    for (r = 1; r <= 3; r++) { g.beginPath(); g.moveTo(lx(-0.2), ly(r)); g.lineTo(lx(10.2), ly(r)); g.stroke(); }
    g.strokeStyle = '#a9a191'; g.lineWidth = 3;
    for (c = 1; c < SR.NC; c++) { g.beginPath(); g.moveTo(lx(c), ly(0)); g.lineTo(lx(c), ly(SR.BULKHEAD)); g.stroke(); }
    // doors
    for (r = 2; r <= 3; r++) {
      for (var i = 0; i < SR.NC - 1; i++) {
        var fl = SR.floorOf(r), open = s.doors[r][i], closing = !!s.doorMove[r][i];
        var x0 = lx(i + 1) - 5, y0 = ly(fl + 0.78), hgt = 0.78 * RH;
        var hov = hover && hover.kind === 'door' && hover.r === r && hover.i === i;
        if (open && !closing) {
          g.fillStyle = 'rgba(20,24,30,.9)'; g.fillRect(x0, y0, 10, hgt);
          g.strokeStyle = hov ? '#fff' : '#7fd492'; g.lineWidth = hov ? 2 : 1.5; g.strokeRect(x0, y0, 10, hgt);
        } else {
          var p = closing ? 1 - (s.doorMove[r][i] - s.t) / 2 : 1;
          g.fillStyle = 'rgba(20,24,30,.9)'; g.fillRect(x0, y0, 10, hgt);
          g.fillStyle = closing ? '#e0b84a' : '#b0493f'; g.fillRect(x0, y0, 10, hgt * p);
          g.strokeStyle = hov ? '#fff' : '#3a1512'; g.lineWidth = hov ? 2 : 1; g.strokeRect(x0, y0, 10, hgt);
        }
      }
    }
    // hull outline + boat deck rail
    hullPath(); g.strokeStyle = '#0b0d12'; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#121418'; g.fillRect(lx(-0.3), ly(3.05), 10.55 * CW, 4);

    // compartment hover
    if (hover && hover.kind === 'comp') {
      g.strokeStyle = tool === 'steward' ? 'rgba(255,230,160,.8)' : 'rgba(140,200,255,.8)';
      g.lineWidth = 2; g.setLineDash([5, 4]); g.strokeRect(lx(hover.c) + 2, ly(3) + 2, CW - 4, 3 * RH - 4); g.setLineDash([]);
    }

    // pumps
    s.pumps.forEach(function (p, i) {
      if (p.col < 0) return;
      var moving = s.t < p.readyAt;
      g.globalAlpha = moving ? 0.5 + 0.5 * Math.sin(realT * 8) : 1;
      g.fillStyle = s.power ? '#5aa9e6' : '#555';
      g.beginPath(); g.arc(lx(p.col + 0.5), ly(0.25), 9, 0, 7); g.fill();
      g.fillStyle = '#04101c'; g.font = 'bold 10px sans-serif'; g.textAlign = 'center';
      g.fillText('P' + (i + 1), lx(p.col + 0.5), ly(0.25) + 3.5);
      g.globalAlpha = 1;
    });
    // stewards on their way
    s.stewards.forEach(function (w) {
      if (w.col < 0) return;
      var left = Math.max(0, w.arriveAt - s.t);
      g.fillStyle = '#ffe7a6'; g.font = '14px sans-serif'; g.textAlign = 'center';
      g.globalAlpha = 0.6 + 0.4 * Math.sin(realT * 6);
      g.fillText('🔔', lx(w.col + 0.5), ly(2.55));
      g.globalAlpha = 1;
      g.font = '10px sans-serif'; g.fillText(Math.ceil(left) + 's', lx(w.col + 0.5), ly(2.3));
    });

    // passengers
    for (i = 0; i < s.pax.length; i++) {
      var pa = s.pax[i];
      if (pa.state !== 'cabin' && pa.state !== 'move' && pa.state !== 'deck') continue;
      var pos = paxPos(pa);
      var col = pa.state === 'cabin' ? '#8d7c52' : pa.trapped ? (Math.sin(realT * 8) > 0 ? '#ff9a4a' : '#a85b28') : pa.state === 'deck' ? '#ffe9b0' : '#ffffff';
      var px = lx(pos.u), py = ly(pos.h);
      g.fillStyle = col;
      if (pa.state === 'cabin') { g.fillRect(px - 4, py - 4, 8, 4); continue; }   // asleep: lying down
      g.fillRect(px - 2.5, py - 11, 5, 9);
      g.fillRect(px - 2.5, py - 3, 2, 3); g.fillRect(px + 0.5, py - 3, 2, 3);
      g.beginPath(); g.arc(px, py - 13.5, 2.6, 0, 7); g.fill();
    }

    // boats
    s.boats.forEach(function (b, i) {
      if (b.state === 'away') return;
      var bu = b.col + 0.5, bh = 3.95;
      if (b.state === 'lowering') {
        var k = 1 - (b.doneAt - s.t) / SR.LOWER_TIME;
        bh = 3.95 + (SR.seaAt(s, b.col) - 3.95) * k;
      }
      // davits
      g.strokeStyle = '#555'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(lx(bu - 0.42), ly(3.05)); g.lineTo(lx(bu - 0.42), ly(4.25)); g.lineTo(lx(bu - 0.3), ly(4.25));
      g.moveTo(lx(bu + 0.42), ly(3.05)); g.lineTo(lx(bu + 0.42), ly(4.25)); g.lineTo(lx(bu + 0.3), ly(4.25)); g.stroke();
      if (b.state === 'lowering') { g.beginPath(); g.moveTo(lx(bu - 0.3), ly(4.25)); g.lineTo(lx(bu - 0.3), ly(bh)); g.moveTo(lx(bu + 0.3), ly(4.25)); g.lineTo(lx(bu + 0.3), ly(bh)); g.stroke(); }
      var hov = hover && hover.kind === 'boat' && hover.i === i;
      drawBoat(lx(bu), ly(bh), b, hov);
    });
    g.restore();
  }

  function drawBoat(x, y, b, hov) {
    var w = 0.82 * CW, hh = 13;
    g.fillStyle = b.state === 'swamped' ? '#444' : '#f2efe6';
    g.beginPath(); g.moveTo(x - w / 2, y - hh); g.lineTo(x + w / 2, y - hh); g.lineTo(x + w / 2 - 7, y); g.lineTo(x - w / 2 + 7, y); g.closePath(); g.fill();
    g.strokeStyle = hov ? '#ffd36b' : '#7a6f5a'; g.lineWidth = hov ? 2.5 : 1; g.stroke();
    if (b.state === 'swamped') return;
    var f = b.load / b.cap;
    g.fillStyle = f >= 1 ? '#6fc48a' : '#e0a458';
    g.fillRect(x - w / 2 + 6, y - hh + 3, (w - 12) * f, 4);
    g.fillStyle = '#e9eef6'; g.font = 'bold 11px sans-serif'; g.textAlign = 'center';
    g.fillText(b.load + '/' + b.cap, x, y - hh - 4);
  }

  function drawAwayBoats() {
    for (var i = 0; i < awayBoats.length; i++) {
      var a = awayBoats[i], k = Math.min(1, (realT - a.at) / 6);
      var x = a.x0 + (a.x1 - a.x0) * k, y = a.y0 + (a.y1 - a.y0) * k + Math.sin(realT * 1.4 + i) * 1.5;
      g.save(); g.translate(x, y); g.scale(0.8 + 0.3 * k, 0.8 + 0.3 * k);
      drawBoat(0, 0, a.b, false);
      g.restore();
    }
  }

  function drawFrontSea() {
    g.fillStyle = 'rgba(6,16,32,.55)'; g.fillRect(0, SEA_Y, W, H - SEA_Y);
    g.strokeStyle = 'rgba(170,200,240,.35)'; g.lineWidth = 1.5; g.beginPath();
    for (var x = 0; x <= W; x += 12) g.lineTo(x, SEA_Y + Math.sin(x * 0.04 + realT * 1.6) * 2);
    g.stroke();
  }

  function paxPos(p) {
    var a = nodePos(p.r, p.c, p.jitter);
    if (!p.to) return a;
    var b = nodePos(p.to[0], p.to[1], p.jitter), k = Math.min(1, p.prog / p.dur);
    if (p.to[0] !== p.r) { // climbing a stair
      var sx = p.c + 0.45 + 0.2 * p.jitter;
      if (k < 0.3) return { u: a.u + (sx - a.u) * (k / 0.3), h: a.h };
      var k2 = (k - 0.3) / 0.7;
      return { u: sx, h: a.h + (b.h - a.h) * k2 };
    }
    return { u: a.u + (b.u - a.u) * k, h: a.h };
  }
  function nodePos(r, c, j) { return { u: c + 0.12 + 0.76 * j, h: SR.floorOf(r) + 0.02 + (r === 0 ? 0.08 : 0) }; }

  function draw() {
    g.setTransform(pxr, 0, 0, pxr, 0, 0);
    drawSky();
    if (s) {
      drawShip();
      drawFrontSea();
      drawAwayBoats();
    } else {
      drawTitleShip();
      drawFrontSea();
    }
  }

  // title screen: a lit liner gliding by
  var titleGame = null;
  function drawTitleShip() {
    if (!titleGame) titleGame = SR.newGame(0);
    var keep = s; s = titleGame;
    g.save(); g.translate(Math.sin(realT * 0.1) * 20, 120); g.globalAlpha = 0.45; drawShip(); g.restore();
    s = keep;
  }

  /* ---------- input ---------- */
  function pick(mx, my) {
    if (!s || s.over) return null;
    var p = toShip(mx, my), i;
    for (i = 0; i < s.boats.length; i++) {
      var b = s.boats[i];
      if (b.state !== 'loading') continue;
      if (Math.abs(p.u - (b.col + 0.5)) < 0.45 && p.h > 3.6 && p.h < 4.5) return { kind: 'boat', i: i };
    }
    for (var r = 2; r <= 3; r++) {
      var f = SR.floorOf(r);
      if (p.h < f || p.h > f + 1) continue;
      for (i = 0; i < SR.NC - 1; i++) if (Math.abs(p.u - (i + 1)) < 0.17) return { kind: 'door', r: r, i: i };
    }
    if (p.u >= 0 && p.u < SR.NC && p.h >= 0 && p.h <= 3) return { kind: 'comp', c: Math.floor(p.u) };
    return null;
  }

  function mousePos(e) {
    var rect = cv.getBoundingClientRect();
    return { x: (e.clientX - rect.left) / rect.width * W, y: (e.clientY - rect.top) / rect.height * H };
  }

  cv.addEventListener('mousemove', function (e) {
    var m = mousePos(e); hover = pick(m.x, m.y);
    cv.style.cursor = hover ? 'pointer' : 'default';
  });
  cv.addEventListener('mouseleave', function () { hover = null; });
  cv.addEventListener('pointerdown', function (e) {
    SFX.init();
    if (mode !== 'play') return;
    var m = mousePos(e), t = pick(m.x, m.y);
    if (!t) return;
    if (t.kind === 'boat') { if (SR.launchBoat(s, t.i)) { SFX.lower(); say('Lowering boat ' + (t.i + 1) + ' with ' + s.boats[t.i].load + ' aboard.'); } }
    else if (t.kind === 'door') { if (SR.toggleDoor(s, t.r, t.i)) SFX.door(); }
    else if (t.kind === 'comp') {
      if (tool === 'steward') {
        if (SR.sendSteward(s, t.c)) SFX.knock();
        else say('No steward free right now.', 'bad');
      } else {
        var pi = +tool.slice(4);
        if (SR.setPump(s, pi, t.c)) { SFX.pump(); setTool('steward'); }
      }
    }
    hover = pick(m.x, m.y);
    updateHud();
  });

  function setTool(t) {
    tool = t;
    document.querySelectorAll('.tool').forEach(function (b) { b.classList.toggle('sel', b.dataset.tool === t); });
    $('hint').textContent = t === 'steward'
      ? 'Click a compartment to send a steward. Click a door on a bulkhead to close it. Click a boat to lower it.'
      : 'Click a compartment to move pump ' + (+t.slice(4) + 1) + ' there. It takes 5 seconds to set up.';
  }

  document.addEventListener('keydown', function (e) {
    if (mode !== 'play') return;
    if (e.code === 'Space') { e.preventDefault(); togglePause(); }
    else if (e.key === 'f' || e.key === 'F') cycleSpeed();
    else if (e.key === 'm' || e.key === 'M') toggleMute();
    else if (e.key === 's' || e.key === 'S') setTool('steward');
    else if (e.key >= '1' && e.key <= '9' && +e.key <= s.pumps.length) setTool('pump' + (+e.key - 1));
    else if (e.key === 'Escape') showTitle();
  });

  function togglePause() { paused = !paused; $('pauseBtn').textContent = paused ? '▶' : '❚❚'; }
  function cycleSpeed() { speed = speed === 1 ? 2 : speed === 2 ? 3 : 1; $('speedBtn').textContent = speed + '×'; }
  function toggleMute() { SFX.toggle(); $('muteBtn').classList.toggle('off', SFX.muted); }
  $('pauseBtn').onclick = togglePause;
  $('speedBtn').onclick = cycleSpeed;
  $('muteBtn').onclick = toggleMute;
  $('menuBtn').onclick = function () { showTitle(); };
  $('muteBtn').classList.toggle('off', SFX.muted);
  document.querySelector('.tool[data-tool=steward]').onclick = function () { setTool('steward'); };

  /* ---------- feed ---------- */
  function say(text, kind) {
    var d = document.createElement('div');
    d.textContent = text; if (kind) d.className = kind;
    $('feed').appendChild(d);
    feed.push({ el: d, at: realT });
    while (feed.length > 5) feed.shift().el.remove();
  }
  function tickFeed() {
    for (var i = feed.length - 1; i >= 0; i--) {
      var age = realT - feed[i].at;
      if (age > 8) { feed[i].el.remove(); feed.splice(i, 1); }
      else if (age > 7) feed[i].el.style.opacity = 8 - age;
    }
  }

  function handleEvents() {
    while (seenEvents < s.events.length) {
      var ev = s.events[seenEvents++];
      if (ev.type === 'power') { SFX.power(); say(ev.text, 'bad'); }
      else if (ev.type === 'full') { SFX.full(); say(ev.text); }
      else if (ev.type === 'away') {
        SFX.splash(); say(ev.text, 'good');
        var idx = +ev.text.match(/\d+/)[0] - 1, b = s.boats[idx], p0 = toScreen(b.col + 0.5, SR.seaAt(s, b.col));
        var n = awayBoats.length;
        awayBoats.push({ b: b, at: realT, x0: p0.x, y0: p0.y + 8, x1: 70 + (n % 8) * 115 + (n >= 8 ? 50 : 0), y1: SEA_Y + 150 + (n % 2) * 26 });
      }
      else if (ev.type === 'swamped') { SFX.splash(); say(ev.text, 'bad'); }
      else if (ev.type === 'warn') say(ev.text, 'bad');
    }
  }

  /* ---------- HUD ---------- */
  function fmt(t) { t = Math.max(0, Math.ceil(t)); return Math.floor(t / 60) + ':' + ('0' + (t % 60)).slice(-2); }
  var hudAt = 0;
  function updateHud() {
    var c = SR.counts(s), L = s.level;
    $('sAboard').textContent = c.cabin + c.move;
    $('sDeck').textContent = c.deck;
    $('sBoats').textContent = c.away + c.inBoats;
    $('sLost').textContent = c.lost + c.lostBoats;
    var stab = Math.max(0, 1 - s.volume / L.vf);
    $('stab').style.width = (stab * 100) + '%';
    $('stab').style.background = stab > 0.6 ? '#6fc48a' : stab > 0.3 ? '#e0b84a' : '#d0605a';
    var fc = SR.forecast(s);
    $('sinkText').textContent = fc === Infinity ? 'Holding' : 'Sinks in ~' + fmt(fc);
    $('rescue').style.width = Math.min(100, s.t / L.rescueAt * 100) + '%';
    $('rescueText').textContent = 'Arrives in ' + fmt(L.rescueAt - s.t);
    $('clock').textContent = (s.power ? '' : 'NO POWER · ') + fmt(s.t) + ' since impact';
    var free = 0; s.stewards.forEach(function (w) { if (s.t >= w.busyUntil) free++; });
    $('stewardInfo').textContent = free + '/' + s.stewards.length + ' free';
    s.pumps.forEach(function (p, i) {
      var el = $('pumpInfo' + i);
      el.textContent = !s.power ? 'no power' : p.col < 0 ? 'idle' : s.t < p.readyAt ? 'moving' : 'comp. ' + (p.col + 1);
    });
  }

  /* ---------- screens ---------- */
  function show(id) {
    ['title', 'brief', 'end', 'hud'].forEach(function (k) { $(k).classList.toggle('hidden', k !== id && !(k === 'hud' && (id === 'play'))); });
  }

  function buildLevels() {
    var box = $('levels'); box.innerHTML = '';
    SR.LEVELS.forEach(function (L, i) {
      var unlocked = i === 0 || progress[i - 1] !== undefined;
      var best = progress[i];
      var b = document.createElement('button');
      b.className = 'lvlcard' + (unlocked ? '' : ' locked');
      var seats = L.boats.reduce(function (a, x) { return a + x[1]; }, 0);
      b.innerHTML = '<small>Night ' + (i + 1) + '</small><b>' + L.name + '</b><small>' + L.passengers + ' aboard · ' + seats + ' seats</small>' +
        '<span class="stars">' + (best === undefined ? '' : '★★★'.slice(0, best) + '☆☆☆'.slice(0, 3 - best)) + '</span>';
      if (unlocked) b.onclick = function () { SFX.init(); showBrief(i); };
      box.appendChild(b);
    });
  }

  function showTitle() {
    mode = 'title'; s = null; SFX.stopSea(); awayBoats = []; sinkAnim = 0;
    buildLevels(); show('title');
  }

  function showBrief(i) {
    levelIdx = i; mode = 'brief';
    var L = SR.LEVELS[i], seats = L.boats.reduce(function (a, x) { return a + x[1]; }, 0);
    $('briefName').textContent = 'Night ' + (i + 1) + ': ' + L.name;
    $('briefText').textContent = L.blurb;
    $('briefFacts').innerHTML = '<li>' + L.passengers + ' people aboard, ' + L.boats.length + ' lifeboats with ' + seats + ' seats</li>' +
      '<li>' + L.breaches.length + ' flooded compartment' + (L.breaches.length > 1 ? 's' : '') + ', ' + L.pumps + ' pumps, ' + L.stewards + ' stewards</li>' +
      '<li>A rescue ship is ' + fmt(L.rescueAt) + ' away</li>';
    show('brief');
  }
  $('backBtn').onclick = showTitle;
  $('goBtn').onclick = function () { start(levelIdx); };

  function start(i) {
    SFX.init(); SFX.startSea(); SFX.bell();
    s = SR.newGame(i); levelIdx = i; mode = 'play'; paused = false; seenEvents = 0; sinkAnim = 0; endTimer = 0; awayBoats = [];
    feed.forEach(function (f) { f.el.remove(); }); feed = [];
    $('lvlName').textContent = s.level.name;
    var pb = $('pumpBtns'); pb.innerHTML = '';
    s.pumps.forEach(function (p, k) {
      var b = document.createElement('button');
      b.className = 'tool'; b.dataset.tool = 'pump' + k;
      b.title = 'Select, then click a compartment to move this pump there';
      b.innerHTML = '<b>⛽ Pump ' + (k + 1) + '</b><small id="pumpInfo' + k + '"></small><kbd>' + (k + 1) + '</kbd>';
      b.onclick = function () { setTool('pump' + k); };
      pb.appendChild(b);
    });
    setTool('steward');
    show('play');
    say('All hands! We are taking on water at the ' + (s.level.breaches[0].col < 5 ? 'bow' : 'stern') + '. Wake the passengers.', 'bad');
    updateHud();
  }

  function showEnd() {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    mode = 'end';
    var r = s.result, L = s.level;
    var prev = progress[levelIdx];
    if (prev === undefined || r.stars > prev) progress[levelIdx] = r.stars;
    saveProgress();
    $('endTitle').textContent = r.rescued ? 'The rescue ship is here' : r.foundered ? 'The Meridian is gone' : 'Everyone is off the ship';
    $('endStars').textContent = '★★★'.slice(0, r.stars) + '☆☆☆'.slice(0, 3 - r.stars);
    $('endText').textContent = r.saved + ' of ' + r.total + ' people reached safety (' + Math.round(100 * r.saved / r.total) + '%).';
    var li = [];
    if (r.rescued) li.push('You kept her afloat for ' + fmt(r.time) + ' until help arrived. Everyone still aboard was taken off.');
    else if (r.foundered) li.push('She went down ' + fmt(r.time) + ' after the impact.');
    li.push(r.boatSaved + ' in lifeboats');
    if (r.picked) li.push(r.picked + ' pulled from the water by boats that rowed back');
    if (r.lost) li.push(r.lost + ' did not survive the night');
    li.push('Stars: 60% · 80% · 95% saved');
    $('endFacts').innerHTML = li.map(function (x) { return '<li>' + x + '</li>'; }).join('');
    $('nextBtn').classList.toggle('hidden', levelIdx >= SR.LEVELS.length - 1);
    show('end');
  }
  $('endMenu').onclick = showTitle;
  $('retryBtn').onclick = function () { start(levelIdx); };
  $('nextBtn').onclick = function () { showBrief(levelIdx + 1); };

  /* ---------- loop ---------- */
  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.1, (now - last) / 1000); last = now; realT += dt;
    if (mode === 'play' && s) {
      if (!s.over) {
        if (!paused) SR.step(s, dt * speed);
        handleEvents();
        if (s.t > creakAt) { creakAt = s.t + 8 + Math.random() * 10; if (s.volume > s.level.vf * 0.3) SFX.creak(); }
        hudAt -= dt; if (hudAt <= 0) { updateHud(); hudAt = 0.2; }
        if (s.over) { handleEvents(); updateHud(); endTimer = s.result.foundered ? 4 : 2; if (s.result.rescued) SFX.horn(); hover = null; }
      } else {
        endTimer -= dt;
        if (endTimer <= 0) showEnd();
      }
      tickFeed();
    }
    if (s && s.over && s.result.foundered) sinkAnim = Math.min(3, sinkAnim + dt * 0.9);
    draw();
    requestAnimationFrame(frame);
  }

  // hooks for automated screenshots / tests
  window.MeridianDebug = {
    start: start, get state() { return s; },
    step: function (sec) { SR.step(s, sec); handleEvents(); updateHud(); },
    showEnd: showEnd
  };

  showTitle();
  requestAnimationFrame(frame);
})();
