/* Drawbridge Rush: drawing, input, screens and saving. Rules live in rules.js. */
(function () {
  'use strict';
  var KEY = 'drawbridgeRush.v1', GAME = 'drawbridge';
  var cv = document.getElementById('cv'), cx = cv.getContext('2d');
  var $ = function (id) { return document.getElementById(id); };
  var W = DR.W, H = DR.H, RL = DR.RIVER_L, RR = DR.RIVER_R, MID = DR.MID;

  // ---------- save ----------
  function load() {
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.stars) return s; } catch (e) { /* fresh */ }
    return { stars: {}, best: {}, perfectLocks: 0, badges: {}, shifts: 0, bestScore: 0, best3: 0 };
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private mode */ } }
  function loadDaily() {
    try { var d = JSON.parse(localStorage.getItem('daily.' + GAME)); if (d && d.scores) return d; } catch (e) { /* fresh */ }
    return DailyRun.fresh();
  }
  function storeDaily(d) { try { localStorage.setItem('daily.' + GAME, JSON.stringify(d)); } catch (e) { /* ok */ } }
  var S = load();

  // ---------- canvas fit ----------
  var dpr = 1, scale = 1, ox = 0, oy = 0, vw = 0, vh = 0;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    vw = window.innerWidth; vh = window.innerHeight;
    cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
    scale = Math.min(vw / W, vh / H) * dpr;
    ox = (cv.width - W * scale) / 2; oy = (cv.height - H * scale) / 2;
    // on tall phones keep a little more room at the top for the HUD
    if (vh / vw > H / W) oy = Math.max(oy * 0.6, oy - 30 * dpr) + 20 * dpr;
  }
  window.addEventListener('resize', resize);
  resize();
  function viewTop() { return -oy / scale; }
  function viewBottom() { return (cv.height - oy) / scale; }
  function viewLeft() { return -ox / scale; }
  function viewRight() { return (cv.width - ox) / scale; }

  // ---------- state ----------
  var st = null, mode = 'home', levelIdx = 0, dailyKey = '', demo = null, hintOn = false;
  var floats = [], shake = 0, lastTs = 0, acc = 0, paused = false, endShown = false;
  var deco = makeDeco(7);

  function makeDeco(seed) {
    var r = DR.rng(seed), d = [];
    for (var i = 0; i < 120; i++) {
      var left = r() < 0.5, x = left ? -60 + r() * (RL - 20 + 60) : RR + 22 + r() * (W + 60 - RR - 22);
      d.push({ x: x, y: -200 + r() * (H + 400), k: r() < 0.62 ? 'tree' : r() < 0.6 ? 'house' : 'flower', c: Math.floor(r() * 4), s: 0.7 + r() * 0.6 });
    }
    return d;
  }

  // ---------- drawing ----------
  var PAL = {
    day: { grass: '#93d36a', grass2: '#86c95e', river: '#3fb0e0', river2: '#8fdcf2', bank: '#f3dda4', tree: ['#3f9f58', '#57b562', '#2f8a56', '#74c25e'], roof: ['#ec5f4c', '#4f86e8', '#f2a93a', '#a06be0'], rail: '#6b5a48', sleeper: '#8a6d4f', sky: null },
    night: { grass: '#2c4a3a', grass2: '#27423a', river: '#1d3557', river2: '#27466e', bank: '#6e6450', tree: ['#1f3d30', '#25473a', '#183328', '#2b4f3d'], roof: ['#7a4038', '#38507a', '#7a6238', '#5a3f7a'], rail: '#4a4038', sleeper: '#5a4a3a', sky: '#0b1230' }
  };
  // The towns towards the sea, each with its own colours. deco: what stands on the banks.
  function theme(o) { var p = {}, k; for (k in PAL.day) p[k] = PAL.day[k]; for (k in o) p[k] = o[k]; return p; }
  PAL.mist = theme({ grass: '#8fb79c', grass2: '#86ae94', river: '#6f9fb4', river2: '#a9cdd6', bank: '#cfcfae', tree: ['#4f7f6c', '#628f78', '#426e63', '#789f86'], roof: ['#a8705f', '#6d83a8', '#b3965e', '#8a7a9e'] });
  PAL.coral = theme({ grass: '#f3d58c', grass2: '#eecb7c', river: '#22bfc4', river2: '#8ff0e4', bank: '#fff0c4', roof: ['#ff7f6a', '#2fb0c8', '#ffb347', '#f58bb8'], deco: 'palm' });
  PAL.iron = theme({ grass: '#b89d7c', grass2: '#ae9272', river: '#5b8a9c', river2: '#8fb6c0', bank: '#8d8078', tree: ['#7d8a4e', '#6e7b45', '#8d9455', '#5f6f42'], roof: ['#a8523e', '#7d5a50', '#5f6a7c', '#c07a3e'], deco: 'chimney' });
  PAL.bay = theme({ grass: '#a5dd7e', grass2: '#98d472', river: '#2f8fe0', river2: '#8fd0ff', bank: '#fff3d0', tree: ['#3f9f58', '#ff9fc0', '#57b562', '#ffc0d4'], deco: 'tent' });
  PAL.storm = theme({ grass: '#5f8a72', grass2: '#577f69', river: '#2f5f7c', river2: '#6f9fb4', bank: '#9a957e', tree: ['#355f50', '#406e58', '#2c5248', '#4c7a60'], roof: ['#8a4a48', '#48608a', '#8a7048', '#6a5088'] });
  PAL.snow = theme({ grass: '#e9f2fa', grass2: '#dde9f4', river: '#4a9fd0', river2: '#c2e8f8', bank: '#c5d2de', tree: ['#3f7f6a', '#4c8f76', '#35705e', '#5a9c84'], roof: ['#d8604c', '#4f78c8', '#d8953a', '#8a62c0'], deco: 'pine' });
  PAL.snowNight = theme({ grass: '#5a6f96', grass2: '#53678d', river: '#1f3f6a', river2: '#4a78a8', bank: '#7f90ab', tree: ['#27504e', '#2f5c58', '#214644', '#376660'], roof: ['#7a4038', '#38507a', '#7a6238', '#5a3f7a'], rail: '#3a3640', sleeper: '#4a4450', deco: 'pine' });
  function palOf(g) { var c = g && g.cfg; return !c ? PAL.day : c.theme === 'snow' && c.night ? PAL.snowNight : c.theme ? PAL[c.theme] : c.night ? PAL.night : PAL.day; }

  function rr(x, y, w, h, r) { cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r); cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath(); }

  // a round treetop with a wavy edge
  function blob(x, y, r, n) { cx.beginPath(); for (var i = 0; i < n; i++) { var a = i / n * 6.283; cx.moveTo(x, y); cx.arc(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.52, 0, 7); } cx.fill(); }

  function drawWorld(g, time) {
    var P = palOf(g), top = viewTop() - 10, bot = viewBottom() + 10, lft = viewLeft() - 10, rgt = viewRight() + 10;
    cx.fillStyle = P.grass; cx.fillRect(lft, top, rgt - lft, bot - top);
    // mowed stripes
    cx.fillStyle = P.grass2;
    for (var y = Math.floor(top / 40) * 40; y < bot; y += 40) cx.fillRect(lft, y, rgt - lft, 20);
    // banks + river
    cx.fillStyle = P.bank; cx.fillRect(RL - 7, top, RR - RL + 14, bot - top);
    cx.fillStyle = P.river; cx.fillRect(RL, top, RR - RL, bot - top);
    cx.fillStyle = P.river2; cx.fillRect(RL, top, 5, bot - top); cx.fillRect(RR - 5, top, 5, bot - top); cx.fillStyle = 'rgba(255,255,255,.1)'; cx.fillRect(RL + 26, top, RR - RL - 52, bot - top);
    // ripples flowing down
    cx.strokeStyle = P.river2; cx.lineWidth = 2;
    for (var i = 0; i < 26; i++) {
      var rx = RL + 10 + ((i * 37) % (RR - RL - 20)), ry = ((i * 83 + time * 22) % (bot - top + 60)) + top - 30;
      cx.beginPath(); cx.moveTo(rx, ry); cx.quadraticCurveTo(rx + 6, ry + 4, rx + 12, ry); cx.stroke();
    }
    // scenery
    deco.forEach(function (d) {
      if (d.y < top - 30 || d.y > bot + 30) return;
      if (g && g.bridges.some(function (b) { return d.y > b.y - 62 && d.y < b.y + 30; })) return;
      if (P.deco && special(d, P, g, time)) return;
      if (d.k === 'tree') {
        cx.fillStyle = 'rgba(20,50,40,.2)'; cx.beginPath(); cx.arc(d.x + 4, d.y + 6, 15 * d.s, 0, 7); cx.fill();
        cx.fillStyle = P.tree[d.c]; blob(d.x, d.y, 15 * d.s, 7);
        cx.fillStyle = 'rgba(255,255,255,.2)'; blob(d.x - 3 * d.s, d.y - 4 * d.s, 8 * d.s, 5);
      } else if (d.k === 'house') {
        var w = 32 * d.s, h = 25 * d.s;
        cx.fillStyle = 'rgba(0,0,0,.15)'; rr(d.x - w / 2 + 3, d.y - h / 2 + 5, w, h, 4); cx.fill();
        cx.fillStyle = P.roof[d.c]; rr(d.x - w / 2, d.y - h / 2, w, h, 4); cx.fill();
        cx.fillStyle = 'rgba(255,255,255,.28)'; cx.fillRect(d.x - w / 2 + 2, d.y - 1.5, w - 4, 3); cx.fillStyle = 'rgba(40,20,60,.16)'; cx.fillRect(d.x - w / 2 + 1, d.y + 1.5, w - 2, h / 2 - 2);
        cx.fillStyle = '#fff3da'; cx.fillRect(d.x + w * 0.18, d.y - h * 0.36, 5, 5);
        if (P.deco === 'pine') { cx.fillStyle = 'rgba(255,255,255,.9)'; rr(d.x - w / 2, d.y - h / 2, w, h * 0.42, 4); cx.fill(); }
        if (g && g.cfg.night) { cx.fillStyle = '#ffd98a'; cx.fillRect(d.x - 3, d.y + h / 2 - 1, 6, 3); }
      } else {
        cx.fillStyle = ['#ffd84a', '#ff8fb1', '#ffffff', '#c58bff'][d.c];
        for (var f = 0; f < 3; f++) { cx.beginPath(); cx.arc(d.x + f * 5, d.y + (f % 2) * 4, 2, 0, 7); cx.fill(); }
      }
    });
    if (!g) return;
    // railway lines
    g.bridges.forEach(function (b) {
      [b.y - 8, b.y + 8].forEach(function (ty) {
        cx.fillStyle = P.sleeper;
        for (var x = Math.floor(lft / 9) * 9; x < rgt; x += 9) { if (x > RL - 8 && x < RR + 8) continue; cx.fillRect(x, ty - 5, 4, 10); }
        cx.fillStyle = P.rail; cx.fillRect(lft, ty - 4, RL - 7 - lft, 2); cx.fillRect(lft, ty + 2, RL - 7 - lft, 2);
        cx.fillRect(RR + 7, ty - 4, rgt - RR - 7, 2); cx.fillRect(RR + 7, ty + 2, rgt - RR - 7, 2);
      });
      // stone abutments
      cx.fillStyle = '#9a9488'; cx.fillRect(RL - 10, b.y - 19, 10, 38); cx.fillRect(RR, b.y - 19, 10, 38);
    });
  }

  // What grows and stands in one town only. True when it is drawn.
  function special(d, P, g, time) {
    var x = d.x, y = d.y, k = d.s, i, a;
    if (P.deco === 'palm' && d.k === 'tree') {
      cx.fillStyle = 'rgba(120,80,20,.2)'; cx.beginPath(); cx.arc(x + 5, y + 7, 13 * k, 0, 7); cx.fill();
      for (i = 0; i < 7; i++) { a = i * 0.9 + d.c + Math.sin(time * 1.2 + x) * 0.05; cx.save(); cx.translate(x, y); cx.rotate(a); cx.fillStyle = i & 1 ? '#3fae6a' : '#2f9a5c'; cx.beginPath(); cx.moveTo(0, -3 * k); cx.quadraticCurveTo(12 * k, -8 * k, 21 * k, 1); cx.quadraticCurveTo(12 * k, 1, 0, 3 * k); cx.fill(); cx.restore(); }
      cx.fillStyle = '#8a5a2e'; [[-2, -1], [2, 0], [0, 3]].forEach(function (p) { cx.beginPath(); cx.arc(x + p[0] * k, y + p[1] * k, 2.4 * k, 0, 7); cx.fill(); }); return true;
    }
    if (P.deco === 'palm' && d.k === 'flower') { cx.fillStyle = d.c & 1 ? '#ff8f7a' : '#fff7e6'; cx.beginPath(); for (i = 0; i < 10; i++) { a = i * 0.628 + d.c; var q = i & 1 ? 2.2 : 5; cx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } cx.fill(); return true; }
    if (P.deco === 'chimney' && d.k === 'house' && d.c < 3) {
      cx.fillStyle = 'rgba(0,0,0,.18)'; rr(x - 17, y - 9, 40, 28, 3); cx.fill(); cx.fillStyle = P.roof[d.c]; rr(x - 20, y - 14, 40, 28, 3); cx.fill();
      cx.fillStyle = 'rgba(0,0,0,.16)'; for (i = 0; i < 4; i++) cx.fillRect(x - 20 + i * 10, y - 14, 5, 28);
      cx.fillStyle = '#5a4a48'; cx.beginPath(); cx.arc(x + 9, y - 4, 6, 0, 7); cx.fill(); cx.fillStyle = '#2f2628'; cx.beginPath(); cx.arc(x + 9, y - 4, 3.6, 0, 7); cx.fill();
      for (i = 0; i < 3; i++) { a = (time * 0.35 + i / 3 + d.s) % 1; cx.fillStyle = 'rgba(240,236,232,' + 0.5 * (1 - a) + ')'; cx.beginPath(); cx.arc(x + 9 + a * 16, y - 4 - a * 26, 4 + a * 8, 0, 7); cx.fill(); }
      return true;
    }
    if (P.deco === 'tent' && d.k === 'house') {
      cx.fillStyle = 'rgba(0,0,0,.15)'; cx.beginPath(); cx.arc(x + 3, y + 5, 17 * k, 0, 7); cx.fill();
      for (i = 0; i < 8; i++) { cx.fillStyle = i & 1 ? '#fff' : P.roof[d.c]; cx.beginPath(); cx.moveTo(x, y); cx.arc(x, y, 17 * k, i * 0.7854, (i + 1) * 0.7854); cx.fill(); }
      cx.fillStyle = '#ffd84a'; cx.beginPath(); cx.arc(x, y, 3, 0, 7); cx.fill(); return true;
    }
    if (P.deco === 'pine' && d.k === 'tree') {
      cx.fillStyle = 'rgba(60,90,130,.2)'; cx.beginPath(); cx.arc(x + 4, y + 6, 14 * k, 0, 7); cx.fill();
      [[16, 0], [11, 1], [6, 2]].forEach(function (p) { [[p[0], P.tree[d.c]], [p[0] * 0.72, 'rgba(255,255,255,' + (g && g.cfg.night ? 0.45 : 0.75) + ')']].forEach(function (l) { cx.fillStyle = l[1]; cx.beginPath(); for (i = 0; i < 16; i++) { a = i * 0.3927 + p[1] * 0.2; var q = l[0] * k * (i & 1 ? 0.72 : 1); cx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } cx.fill(); }); }); return true;
    }
    if (P.deco === 'pine' && d.k === 'flower') { cx.fillStyle = 'rgba(255,255,255,.7)'; cx.beginPath(); cx.ellipse(x, y, 13 * k, 5 * k, 0, 0, 7); cx.fill(); return true; }
    return false;
  }

  // Rain, snow, gusts and fog, over everything but the bridges' own buttons.
  function weather(g, time) {
    var th = g.cfg.theme, L = viewLeft(), T = viewTop(), w = viewRight() - L, h = viewBottom() - T, i, x, y, wind = DR.windy(g);
    if (th === 'bay') {      // flags over the finish
      var top = T + 62; cx.strokeStyle = 'rgba(255,255,255,.8)'; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(L, top); cx.quadraticCurveTo(L + w / 2, top + 26, L + w, top); cx.stroke();
      for (i = 0; i < 15; i++) { var k = (i + 0.5) / 15; x = L + w * k; y = top + 52 * k * (1 - k); cx.fillStyle = ['#ff6b5a', '#ffd34a', '#5ab4ff', '#7ad07a'][i % 4]; cx.beginPath(); cx.moveTo(x - 6, y); cx.lineTo(x + 6, y); cx.lineTo(x + Math.sin(time * 3 + i) * 1.5, y + 12); cx.fill(); }
    }
    if (th === 'storm') {
      cx.fillStyle = wind ? 'rgba(20,34,60,.24)' : 'rgba(20,34,60,.12)'; cx.fillRect(L, T, w, h);
      cx.strokeStyle = 'rgba(210,230,250,.4)'; cx.lineWidth = 1.3; cx.beginPath(); var sl = wind ? 13 : 4;
      for (i = 0; i < 70; i++) { x = L + ((i * 97.3 + time * (wind ? 420 : 60)) % (w + 40)) - 20; y = T + ((i * 61.7 + time * 520) % (h + 30)) - 15; cx.moveTo(x, y); cx.lineTo(x + sl, y + 13); }
      cx.stroke();
    }
    if (th === 'snow') {
      cx.fillStyle = g.cfg.night ? 'rgba(255,255,255,.75)' : 'rgba(255,255,255,.95)'; cx.beginPath();
      for (i = 0; i < 60; i++) { x = L + ((i * 83.1 + Math.sin(time * 0.8 + i) * 14 + time * (wind ? 260 : 8)) % (w + 20) + w + 20) % (w + 20) - 10; y = T + ((i * 57.7 + time * (22 + i % 5 * 7)) % (h + 20)) - 10; cx.moveTo(x + 2, y); cx.arc(x, y, 1.2 + i % 3 * 0.7, 0, 7); }
      cx.fill();
    }
    if (wind) {
      cx.strokeStyle = 'rgba(255,255,255,.6)'; cx.lineWidth = 3; cx.lineCap = 'round';
      for (i = 0; i < 7; i++) { x = L - 90 + ((i * 131 + time * 330) % (w + 180)); y = T + 90 + (i * 0.618 % 1) * (h - 150); cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x + 46, y); cx.bezierCurveTo(x + 68, y, x + 66, y - 17, x + 53, y - 14); cx.stroke(); }
      cx.lineCap = 'butt';
    }
  }
  // Fog lies between the bridges. What moves in it still shows its lamp.
  var puff = null;
  function drawFog(g, time) {
    var L = viewLeft(), R = viewRight(), T = viewTop(), B = viewBottom(), i, x, y;
    if (!puff) { puff = document.createElement('canvas'); puff.width = puff.height = 128; var c = puff.getContext('2d'), gr = c.createRadialGradient(64, 64, 6, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 128, 128); }
    var ys = [], e = g.bridges.map(function (b) { return b.y; }), a = T - 30; e.concat([B + 90]).forEach(function (b, n) { var to = b - (n < e.length ? 92 : 60); for (y = a; y <= to; y += 34) ys.push([y, 1]); a = b + 62; });
    cx.globalAlpha = g.cfg.night ? 0.42 : 0.62;
    ys.forEach(function (o, n) { for (i = 0; i < 5; i++) { x = L - 80 + ((i * 118 + n * 71 + time * (n & 1 ? 9 : -9)) % (R - L + 160) + (R - L + 160)) % (R - L + 160); cx.drawImage(puff, x - 80, o[0] - 42, 160, 84); } });
    [L, R].forEach(function (side) { g.bridges.forEach(function (b, n) { cx.drawImage(puff, side - 75 + Math.sin(time * 0.7 + n) * 6, b.y - 50, 150, 100); }); });
    cx.globalAlpha = 1;
    g.ships.forEach(function (s) { if (DR.SHIPS[s.kind].tall && s.s > 0) lamp(MID, s.s - 6, s.id, time); });
    g.trains.forEach(function (t) { if (t.s > -20 && t.s < W + 30) lamp(t.dir > 0 ? t.s - 3 : W - t.s + 3, g.bridges[t.b].y + (t.dir > 0 ? -8 : 8), t.id, time); });
  }
  function lamp(x, y, id, time) { var r = 11 + Math.sin(time * 5 + id) * 1.5; cx.fillStyle = 'rgba(255,214,90,.35)'; cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fill(); cx.fillStyle = 'rgba(255,240,170,.95)'; cx.beginPath(); cx.arc(x, y, 3.6, 0, 7); cx.fill(); }

  function deckRails(x, y, w) {
    cx.fillStyle = '#6b5a48';
    [y - 8, y + 8].forEach(function (ty) { cx.fillRect(x, ty - 4, w, 2); cx.fillRect(x, ty + 2, w, 2); });
  }

  function drawBridge(b, i, g, time) { if (b.type !== 'sink' || b.pos <= 0) drawDeck(b, time); drawControls(b); }
  function drawDeck(b, time) {
    var p = b.pos, y = b.y, col = b.mode === 'locked' ? '#b8743c' : '#c98a4f';
    cx.save();
    if (b.type === 'lift') {
      var half = (RR - RL) / 2, len = half * Math.cos(p * 1.35), lift = Math.sin(p * 1.35);
      // shadows on the water
      cx.fillStyle = 'rgba(0,0,0,.18)';
      cx.fillRect(RL, y - 14 + 6 + lift * 10, len, 28); cx.fillRect(RR - len, y - 14 + 6 + lift * 10, len, 28);
      [[RL, 1], [RR, -1]].forEach(function (s) {
        var x0 = s[0], dir = s[1];
        cx.fillStyle = col;
        var x1 = x0 + dir * len, wTip = 30 + lift * 10;
        cx.beginPath(); cx.moveTo(x0, y - 15); cx.lineTo(x1, y - wTip / 2); cx.lineTo(x1, y + wTip / 2); cx.lineTo(x0, y + 15); cx.closePath(); cx.fill();
        cx.fillStyle = 'rgba(255,255,255,' + (0.1 + lift * 0.25) + ')'; cx.fill();
        if (p < 0.05) deckRails(Math.min(x0, x1), y, Math.abs(x1 - x0));
        // counterweight tower
        cx.fillStyle = '#7d6a58'; cx.fillRect(x0 - dir * 10 - 5, y - 22, 10, 8); cx.fillRect(x0 - dir * 10 - 5, y + 14, 10, 8);
      });
    } else if (b.type === 'swing') {
      var a = -p * Math.PI / 2, px = RL - 4;
      cx.translate(px, y); cx.rotate(a);
      cx.fillStyle = 'rgba(0,0,0,.18)'; cx.fillRect(4, -10, RR - px, 28);
      cx.fillStyle = col; cx.fillRect(0, -15, RR - px, 30);
      // truss sides
      cx.strokeStyle = '#7a4f2a'; cx.lineWidth = 2;
      for (var k = 0; k < 6; k++) { cx.beginPath(); cx.moveTo(k * 18, -15); cx.lineTo(k * 18 + 18, 15); cx.stroke(); }
      if (p < 0.05) { cx.translate(-px, -y); deckRails(px, y, RR - px); cx.translate(px, y); }
      cx.fillStyle = '#5a5a5a'; cx.beginPath(); cx.arc(0, 0, 7, 0, 7); cx.fill();
    } else if (b.type === 'sink') {
      // sinking: the whole deck goes down into the water, and ships sail over it
      var deep = p * 9, sw = RR - RL;
      if (p < 0.12) { cx.fillStyle = 'rgba(0,0,0,.18)'; cx.fillRect(RL, y - 8, sw, 28); }
      cx.globalAlpha = 1 - p * 0.62; cx.fillStyle = col; cx.fillRect(RL + p * 5, y - 15 + deep, sw - p * 10, 30 - p * 5);
      cx.fillStyle = 'rgba(80,45,20,.35)'; for (var pk = 1; pk < 8; pk++) cx.fillRect(RL + pk * sw / 8, y - 15 + deep, 2, 30 - p * 5);
      if (p < 0.05) deckRails(RL, y, sw);
      cx.globalAlpha = 1;
      if (p > 0) {
        cx.fillStyle = 'rgba(40,150,200,' + p * 0.35 + ')'; cx.fillRect(RL, y - 17, sw, 44);
        cx.strokeStyle = 'rgba(255,255,255,' + (b.mode === 'open' ? 0.4 : 0.85) + ')'; cx.lineWidth = 2;
        for (var bb = 0; bb < 9; bb++) { var bt = (time * 1.1 + bb * 0.37) % 1; cx.beginPath(); cx.arc(RL + 9 + bb * 10.4, y + 12 - bt * 26, 1.5 + bt * 3, 0, 7); cx.stroke(); }
      }
      cx.fillStyle = '#6d7f8c'; [RL - 9, RR + 1].forEach(function (px2) { cx.fillRect(px2, y - 24, 8, 48); }); cx.fillStyle = '#ffd34a'; [RL - 7, RR + 3].forEach(function (px2) { cx.fillRect(px2, y - 20 + p * 32, 4, 8); });
    } else {
      // fold: four panels concertina toward the right bank
      var n = 4, full = RR - RL, vis = full * (1 - p * 0.84), pw = vis / n;
      cx.fillStyle = 'rgba(0,0,0,.18)'; cx.fillRect(RR - vis, y - 8, vis, 28);
      for (var j = 0; j < n; j++) {
        var x0 = RR - vis + j * pw;
        cx.fillStyle = j % 2 ? col : '#d9a066';
        cx.fillRect(x0, y - 15 - p * 4 * (j % 2 ? 1 : -1), pw + 0.5, 30 + p * 4);
        cx.fillStyle = 'rgba(0,0,0,' + (p * 0.25 * (j % 2)) + ')'; cx.fillRect(x0, y - 15, pw, 30);
      }
      if (p < 0.05) deckRails(RL, y, full);
      cx.fillStyle = '#5a5a5a'; for (var h2 = 1; h2 < n; h2++) cx.fillRect(RR - vis + h2 * pw - 1, y - 16, 2, 32);
    }
    cx.restore();

  }
  function drawControls(b) {
    var y = b.y;
    // signals: trains (by the stop lines), ships (on the bank above)
    var tg = b.mode === 'locked', sg = b.mode === 'open';
    light(DR.STOP - 4, y - 20, tg); light(W - DR.STOP + 4, y + 20, tg);
    light(RR + 14, DR.shipStop(b) - 8, sg, true);

    // the control knob (the big tap target), right of the river above the tracks
    var kx = 300, ky = y - 34;
    cx.fillStyle = 'rgba(0,0,0,.2)'; cx.beginPath(); cx.arc(kx + 2, ky + 3, 17, 0, 7); cx.fill();
    cx.fillStyle = '#fff8e6'; cx.beginPath(); cx.arc(kx, ky, 17, 0, 7); cx.fill();
    cx.strokeStyle = '#3b3b3b'; cx.lineWidth = 2; cx.stroke();
    if (b.mode === 'settling') {
      var T = DR.TYPES[b.type], frac = Math.min(1, b.lockT / Math.min(T.autoLock, 1.6));
      var w0 = DR.LOCK_WIN[0] / Math.min(T.autoLock, 1.6), w1 = DR.LOCK_WIN[1] / Math.min(T.autoLock, 1.6);
      cx.lineWidth = 6; cx.strokeStyle = '#e8ddc8'; cx.beginPath(); cx.arc(kx, ky, 22, 0, 7); cx.stroke();
      cx.strokeStyle = '#3cc46a'; cx.beginPath(); cx.arc(kx, ky, 22, -Math.PI / 2 + w0 * 6.283, -Math.PI / 2 + w1 * 6.283); cx.stroke();
      var na = -Math.PI / 2 + frac * 6.283;
      cx.strokeStyle = '#d0402a'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(kx, ky); cx.lineTo(kx + Math.cos(na) * 24, ky + Math.sin(na) * 24); cx.stroke();
    }
    var icon = b.pending ? '⏳' : b.mode === 'locked' ? '⬆️' : b.mode === 'open' ? '⬇️' : b.mode === 'settling' ? '🔓' : '⚙️';
    cx.font = '18px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.fillText(icon, kx, ky + 1);
    cx.font = '13px system-ui, sans-serif'; cx.fillText(b.mode === 'locked' ? '🔒' : '', RL - 18, y - 30);
    cx.fillText(DR.TYPES[b.type].icon, kx + 30, ky);
  }

  function light(x, y, green, ship) {
    cx.fillStyle = '#333'; cx.fillRect(x - 5, y - 6, 10, 12);
    cx.fillStyle = green ? '#45e07a' : '#ff4a3a';
    cx.beginPath(); cx.arc(x, y, 3.6, 0, 7); cx.fill();
    if (ship) { cx.fillStyle = '#333'; cx.fillRect(x - 1, y + 6, 2, 6); }
  }

  var TRAIN_COLS = [['#d0402a', '#f0c060'], ['#2a6fd0', '#e8e8e8'], ['#2f9a5a', '#f6d38a'], ['#7a3fb0', '#f0b0d0']];
  function drawTrain(tr, g) {
    var b = g.bridges[tr.b], y = b.y + (tr.dir > 0 ? -8 : 8), L = DR.trainK(tr).len, cars = tr.freight ? 6 : 3;
    var front = tr.dir > 0 ? tr.s : W - tr.s, cols = tr.express ? ['#e8a400', '#ffd23a'] : tr.freight ? ['#4a4458', '#8a5a3a'] : TRAIN_COLS[tr.id % 4];
    var carL = L / cars;
    for (var c = 0; c < cars; c++) {
      var x0 = tr.dir > 0 ? front - (c + 1) * carL + 1 : front + c * carL + 1;
      cx.fillStyle = 'rgba(0,0,0,.2)'; rr(x0 + 2, y - 5, carL - 3, 13, 3); cx.fill();
      cx.fillStyle = c === 0 ? cols[0] : cols[1]; rr(x0, y - 6, carL - 3, 12, 3); cx.fill();
      if (c === 0) {
        cx.fillStyle = '#333'; var cab = tr.dir > 0 ? x0 + 2 : x0 + carL - 11; cx.fillRect(cab, y - 4, 6, 8);
        cx.fillStyle = '#ffe9a0'; cx.beginPath(); cx.arc(tr.dir > 0 ? x0 + carL - 4 : x0 + 1, y, 2.2, 0, 7); cx.fill();
      } else if (tr.freight) {
        cx.fillStyle = ['#d0604a', '#4a8fd0', '#e0b040', '#5aa86a', '#e8e0d0'][(c + tr.id) % 5]; cx.fillRect(x0 + 2.5, y - 4, carL - 8, 8); cx.fillStyle = 'rgba(0,0,0,.18)'; cx.fillRect(x0 + 8, y - 4, 2, 8); cx.fillRect(x0 + 15, y - 4, 2, 8);
      } else { cx.fillStyle = 'rgba(255,255,255,.5)'; for (var wdw = 0; wdw < 3; wdw++) cx.fillRect(x0 + 4 + wdw * 8, y - 3, 5, 6); }
    }
    if (tr.express) {
      // golden express: speed lines behind it
      cx.strokeStyle = 'rgba(255,230,120,.8)'; cx.lineWidth = 1.5;
      var tail = tr.dir > 0 ? front - L : front + L;
      for (var sl = -1; sl <= 1; sl++) { cx.beginPath(); cx.moveTo(tail, y + sl * 4); cx.lineTo(tail - tr.dir * (14 + 6 * Math.abs(sl)), y + sl * 4); cx.stroke(); }
    }
    if (tr.s < 0) {
      // arriving soon: an arrow at the edge of the screen
      var ex = tr.dir > 0 ? Math.max(viewLeft(), -30) + 16 : Math.min(viewRight(), W + 30) - 16;
      var t = 1 - Math.min(1, -tr.s / 250);
      cx.fillStyle = 'rgba(255,255,255,.9)'; cx.beginPath(); cx.arc(ex, y, 13, 0, 7); cx.fill();
      cx.strokeStyle = '#d0402a'; cx.lineWidth = 3; cx.beginPath(); cx.arc(ex, y, 13, -Math.PI / 2, -Math.PI / 2 + t * 6.283); cx.stroke();
      cx.font = '14px system-ui, "Apple Color Emoji", sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(tr.express ? '🚄' : tr.freight ? '🚃' : '🚂', ex, y + 1);
    }
    if (tr.waitT > 0.6) patience(tr.dir > 0 ? front - 10 : front + 10, y - 16, tr.waitT / DR.trainK(tr).patience, tr.grumped);
  }

  function drawShip(sh) {
    var K = DR.SHIPS[sh.kind], bow = sh.s, stern = sh.s - K.len, x = K.tall ? MID : RL + 17;
    if (sh.kind === 'ducks') {
      for (var d = 0; d < 4; d++) {
        var dy = bow - d * 8, r = d === 0 ? 5 : 3;
        cx.fillStyle = d === 0 ? '#f6e7c0' : '#ffd84a'; cx.beginPath(); cx.arc(x + Math.sin(d + sh.s / 10) * 2, dy, r, 0, 7); cx.fill();
        if (d === 0) { cx.fillStyle = '#f08a2a'; cx.fillRect(x - 1, dy + 4, 2, 3); }
      }
      return;
    }
    var w = sh.kind === 'canoe' ? 8 : sh.kind === 'race' ? 13 : sh.kind === 'barge' ? 26 : 20;
    cx.fillStyle = 'rgba(255,255,255,.35)'; cx.beginPath(); cx.moveTo(x - w / 2 - 4, stern - 6); cx.lineTo(x, stern + 6); cx.lineTo(x + w / 2 + 4, stern - 6); cx.fill();
    cx.fillStyle = 'rgba(0,0,0,.2)'; cx.beginPath(); cx.ellipse(x + 3, (bow + stern) / 2 + 4, w / 2, K.len / 2, 0, 0, 7); cx.fill();
    if (sh.kind === 'barge') {
      cx.fillStyle = '#5a3f2a'; rr(x - w / 2, stern, w, K.len, 6); cx.fill();
      var cc = ['#d0604a', '#4a8fd0', '#e0b040'];
      for (var c = 0; c < 4; c++) { cx.fillStyle = cc[(c + sh.id) % 3]; cx.fillRect(x - w / 2 + 4, stern + 6 + c * 15, w - 8, 12); }
      cx.fillStyle = '#eee'; cx.fillRect(x - 6, stern + 1, 12, 6);
    } else if (sh.kind === 'race') {
      cx.fillStyle = '#fff'; cx.beginPath(); cx.moveTo(x, bow); cx.quadraticCurveTo(x + w / 2 + 2, bow - 14, x + w / 2 - 1, stern); cx.lineTo(x - w / 2 + 1, stern); cx.quadraticCurveTo(x - w / 2 - 2, bow - 14, x, bow); cx.fill(); cx.strokeStyle = '#2b5a9a'; cx.lineWidth = 1.5; cx.stroke();
      cx.fillStyle = ['#ff4f5e', '#ffb52e', '#8a5ce0', '#2fb46a'][sh.id % 4]; cx.beginPath(); cx.moveTo(x, bow - 5); cx.quadraticCurveTo(x + 17, bow - 14, x + 13, bow - 26); cx.lineTo(x, bow - 27); cx.fill();
      cx.fillStyle = '#2b3a5c'; cx.fillRect(x - 1, bow - 28, 2, 24);
    } else if (sh.kind === 'sail') {
      cx.fillStyle = '#f6f0e4'; cx.beginPath(); cx.moveTo(x, bow); cx.quadraticCurveTo(x + w / 2 + 2, bow - K.len * 0.4, x + w / 2, stern); cx.lineTo(x - w / 2, stern); cx.quadraticCurveTo(x - w / 2 - 2, bow - K.len * 0.4, x, bow); cx.fill();
      cx.strokeStyle = '#9a7b5a'; cx.lineWidth = 1.5; cx.stroke();
      cx.fillStyle = ['#ff6b5a', '#ffd34a', '#5ab4ff', '#7ad07a'][sh.id % 4];
      cx.beginPath(); cx.moveTo(x, bow - K.len * 0.3); cx.lineTo(x + 14, bow - K.len * 0.55); cx.lineTo(x, bow - K.len * 0.8); cx.fill();
      cx.fillStyle = '#5a3f2a'; cx.fillRect(x - 1.5, bow - K.len * 0.85, 3, K.len * 0.6);
    } else {
      cx.fillStyle = '#c0702a'; cx.beginPath(); cx.ellipse(x, (bow + stern) / 2, w / 2, K.len / 2, 0, 0, 7); cx.fill();
      cx.fillStyle = '#ffd34a'; cx.beginPath(); cx.arc(x, (bow + stern) / 2, 2.5, 0, 7); cx.fill();
    }
    if (K.tall && sh.s < 0) {
      var ey = Math.max(viewTop(), -60) + 22;
      cx.fillStyle = 'rgba(255,255,255,.9)'; cx.beginPath(); cx.arc(x, ey, 13, 0, 7); cx.fill();
      cx.font = '14px system-ui, "Apple Color Emoji", sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
      cx.fillText(sh.kind === 'barge' ? '🚢' : '⛵', x, ey + 1);
    }
    if (K.tall && sh.waitT > 0.6) patience(x + 22, bow - 10, sh.waitT / K.patience, sh.grumped);
  }

  function patience(x, y, f, grumped) {
    cx.font = '16px system-ui, "Apple Color Emoji", sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    if (grumped) { cx.fillText('😠', x, y); return; }
    cx.fillStyle = 'rgba(255,255,255,.85)'; cx.beginPath(); cx.arc(x, y, 9, 0, 7); cx.fill();
    cx.fillStyle = f < 0.5 ? '#45c46a' : f < 0.8 ? '#f0b030' : '#e0402a';
    cx.beginPath(); cx.moveTo(x, y); cx.arc(x, y, 8, -Math.PI / 2, -Math.PI / 2 + (1 - Math.min(1, f)) * 6.283); cx.closePath(); cx.fill();
  }

  function drawHand(g, time) {
    var i = DR.suggest(g);
    if (i < 0) return;
    var b = g.bridges[i], kx = 300, ky = b.y - 34, bob = Math.sin(time * 8) * 5;
    cx.strokeStyle = 'rgba(255,255,255,' + (0.5 + 0.5 * Math.sin(time * 8)) + ')'; cx.lineWidth = 3;
    cx.beginPath(); cx.arc(kx, ky, 27, 0, 7); cx.stroke();
    cx.font = '34px system-ui, "Apple Color Emoji", sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.fillText('👆', kx + 10, ky + 34 + bob);
  }

  function drawFloats(dt) {
    cx.textAlign = 'center'; cx.textBaseline = 'middle';
    floats = floats.filter(function (f) {
      f.t += dt; f.y -= dt * 24;
      cx.globalAlpha = Math.max(0, 1 - f.t / 1.3);
      cx.font = 'bold ' + (f.big ? 20 : 15) + 'px system-ui, "Apple Color Emoji", sans-serif';
      cx.lineWidth = 4; cx.strokeStyle = 'rgba(0,0,0,.55)'; cx.strokeText(f.text, f.x, f.y);
      cx.fillStyle = f.col || '#fff'; cx.fillText(f.text, f.x, f.y);
      cx.globalAlpha = 1;
      return f.t < 1.3;
    });
  }

  function render(g, time, dt) {
    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.clearRect(0, 0, cv.width, cv.height);
    var sx = shake > 0 && !VBSettings.calm() ? (Math.random() - 0.5) * shake * 6 : 0;
    cx.setTransform(scale, 0, 0, scale, ox + sx * dpr, oy);
    drawWorld(g, time);
    if (!g) return;
    g.ships.forEach(function (s) { if (!DR.SHIPS[s.kind].tall) drawShip(s); });
    g.bridges.forEach(function (b) { if (b.type === 'sink' && b.pos > 0) drawDeck(b, time); });
    // ships under the bridges, trains on top
    g.ships.forEach(function (s) { if (DR.SHIPS[s.kind].tall) drawShip(s); });
    g.bridges.forEach(function (b, i) { drawBridge(b, i, g, time); });
    g.trains.forEach(function (t) { drawTrain(t, g); });
    if (g.cfg.fog) { drawFog(g, time); g.bridges.forEach(drawControls); }
    weather(g, time);
    if (g.cfg.night) {
      cx.fillStyle = 'rgba(10,16,48,.25)'; cx.fillRect(viewLeft(), viewTop(), viewRight() - viewLeft(), viewBottom() - viewTop());
    }
    if (DR.rushHour(g) && !g.over) {
      // Rush hour: a pulsing warm glow round the edges
      var pulse = 0.22 + 0.12 * Math.sin(time * 6), vw = viewRight() - viewLeft(), vh = viewBottom() - viewTop();
      cx.strokeStyle = 'rgba(255,90,40,' + pulse * 2 + ')'; cx.lineWidth = 14;
      cx.strokeRect(viewLeft() + 7, viewTop() + 7, vw - 14, vh - 14);
    }
    if (g === st && hintOn) drawHand(g, time);
    if (g === st) drawFloats(dt);
  }

  // ---------- events from the rules ----------
  function handleEvents(g) {
    if (g !== st) { g.events.length = 0; return; }
    g.events.forEach(function (e) {
      var b = e.b !== undefined ? g.bridges[e.b] : null;
      if (e.type === 'move') Sfx.gears();
      else if (e.type === 'lock') {
        if (e.perfect) { Sfx.perfect(); floats.push({ x: 300, y: b.y - 60, text: 'Perfect! +50', col: '#7dffa0', t: 0, big: true }); S.perfectLocks = (S.perfectLocks || 0) + 1; }
        else Sfx.clunk();
      } else if (e.type === 'wait') Sfx.nope();
      else if (e.type === 'bell') { if (e.express) { Sfx.whistle(); floats.push({ x: MID, y: b.y - 40, text: '🚄 Express! Don\'t stop it', col: '#ffd84a', t: 0, big: true }); } else Sfx.bell(); }
      else if (e.type === 'rush') { Sfx.rush(); banner('⏰ RUSH HOUR!<br><span class="newb">Everything pays double</span>', 2000); }
      else if (e.type === 'gust') { if (e.on) Sfx.wind(); }
      else if (e.type === 'ship') { if (e.kind !== 'race') Sfx.horn(); }
      else if (e.type === 'cross') {
        Sfx.cross(e.combo);
        floats.push({ x: e.x, y: e.y - 26, text: (e.express && e.smooth ? '🚄 ' : '') + '+' + e.pts + (e.rush ? ' ×2' : ''), col: e.smooth ? (e.express ? '#ffd84a' : '#ffe46a') : '#ddd', t: 0, big: e.express && e.smooth });
      } else if (e.type === 'grump') {
        Sfx.grump(); shake = 0.4;
        floats.push({ x: e.x, y: e.y - 20, text: '😠 -❤️', t: 0, big: true });
      }
    });
    g.events.length = 0;
  }

  // ---------- HUD ----------
  function hud() {
    $('score').textContent = st.score.toLocaleString('en');
    $('combo').textContent = (st.combo >= 2 ? ' ⚡x' + st.combo : '') + (DR.rushHour(st) && !st.over ? ' ⏰×2' : '');
    $('gust').classList.toggle('hidden', !(st.gusts.length && !st.over && (DR.windy(st) || DR.gustSoon(st)))); $('gust').classList.toggle('now', DR.windy(st));
    $('timeFill').style.width = Math.min(100, st.t / st.time * 100) + '%';
    $('hearts').textContent = '❤️'.repeat(Math.max(0, st.hearts)) + '🤍'.repeat(3 - Math.max(0, st.hearts));
  }
  function banner(text, ms) {
    var el = $('banner'); el.innerHTML = text; el.classList.remove('hidden');
    clearTimeout(banner.t); banner.t = setTimeout(function () { el.classList.add('hidden'); }, ms || 1800);
  }

  // ---------- flow ----------
  function startLevel(i) {
    levelIdx = i; dailyKey = '';
    var cfg = DR.LEVELS[i];
    begin(cfg, 1000 + i * 37 + (S.shifts || 0) * 101);
    var seen = {};
    for (var j = 0; j < i; j++) DR.LEVELS[j].bridges.forEach(function (t) { seen[t] = 1; });
    var fresh = cfg.bridges.filter(function (t) { return !seen[t]; });
    hintOn = !!cfg.hint || !(S.stars[i + 1] > 0) && i < 2;
    banner('Shift ' + (i + 1) + ' · ' + cfg.name + (cfg.news ? '<br><span class="newb">' + cfg.news + '</span>' : fresh.length ? '<br><span class="newb">New: ' + DR.TYPES[fresh[0]].icon + ' ' + DR.TYPES[fresh[0]].name + (fresh[0] === 'fold' ? ' · tap 🔓 to lock!' : '') + '</span>' : ''), cfg.news ? 3600 : 2600);
  }
  function startDaily() {
    dailyKey = DailyRun.key();
    var seed = DailyRun.seed(GAME, dailyKey);
    begin(DR.dailyLevel(seed), seed);
    hintOn = false;
    banner('📅 Today\'s shift ' + DailyRun.date(dailyKey) + '<br><span class="newb">' + st.cfg.bridges.map(function (t) { return DR.TYPES[t].icon; }).join(' ') + '</span>', 2400);
  }
  function begin(cfg, seed) {
    Sfx.unlock();
    st = DR.newShift(cfg, seed);
    mode = 'play'; endShown = false; floats = [];
    $('home').classList.add('hidden'); $('endCard').classList.add('hidden'); $('hud').classList.remove('hidden');
    hud();
  }
  function goHome() {
    st = null; mode = 'home';
    $('hud').classList.add('hidden'); $('endCard').classList.add('hidden'); $('banner').classList.add('hidden');
    $('home').classList.remove('hidden');
    demo = DR.newShift(DR.dailyLevel(12345 + Math.floor(Math.random() * 999)), 99);
    refreshHome();
  }

  // How long everybody was held up, all together. The least for each shift is kept: it decides between equal stars on the leaderboard.
  function waited(idx, had, stars, secs) {
    var all = {}, old, now; try { all = JSON.parse(localStorage.getItem('drawbridge.times')) || {}; } catch (e) { /* none yet */ }
    old = all[idx]; now = DR.leastWait(old, had, stars, secs);
    if (now && now !== old) { all[idx] = now; try { localStorage.setItem('drawbridge.times', JSON.stringify(all)); } catch (e) { /* private mode */ } }
    return '\n⏳ ' + secs.toFixed(1) + ' s of waiting' + (old && now !== old && old.s === now.s ? ' · new best!' : now && now === old ? ' · best ' + now.t.toFixed(1) + ' s' : '');
  }
  function finish() {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    endShown = true;
    var stars = DR.stars(st), idx = levelIdx + 1, extra = '', streak = 0, held = '';
    S.shifts = (S.shifts || 0) + 1;
    S.bestScore = Math.max(S.bestScore || 0, st.score);
    S.expressSmooth = (S.expressSmooth || 0) + (st.expressSmooth || 0);
    if (!dailyKey) {
      var had = S.stars[idx] || 0; S.stars[idx] = Math.max(had, stars);
      S.best[idx] = Math.max(S.best[idx] || 0, st.score);
      if (st.won && window.Leaderboard && Leaderboard.season) Leaderboard.season({ level: idx, stars: stars, secs: Math.max(0.1, st.lost) });
      if (st.won) held = waited(idx, had, stars, st.lost);
    }
    var dl = $('endDaily'); dl.textContent = '';
    if (dailyKey && st.won) {
      var d = loadDaily(), r = DailyRun.record(d, dailyKey, st.score);
      storeDaily(d); streak = r.streak;
      extra = ' · 🔥' + streak;
      dl.textContent = '📅 Best today ' + r.score.toLocaleString('en') + ' · 🔥 ' + streak + (streak === 1 ? ' day' : ' days in a row');
    } else if (dailyKey) dl.textContent = 'Win today\'s shift to keep your 🔥 streak.';
    if (dailyKey) { var dd = loadDaily(); streak = DailyRun.shown(dd, DailyRun.key()); }
    var got = DR.newBadges(S, st, streak);
    got.forEach(function (id) { S.badges[id] = DailyRun.key(); });
    save();

    $('endStars').textContent = stars ? '⭐'.repeat(stars) + '☆'.repeat(3 - stars) : '💔';
    $('endTitle').textContent = st.won ? (stars === 3 ? 'Bridge master!' : 'Shift done!') : 'Too many grumbles';
    $('endScore').textContent = st.score.toLocaleString('en') + ' points';
    $('endText').textContent = '✅ ' + st.crossed.smooth + ' smooth  ·  🔒 ' + st.perfect + ' perfect  ·  ⚡ best x' + st.bestCombo + held;
    var eb = $('endBadges'); eb.innerHTML = '';
    got.forEach(function (id) {
      var B = DR.BADGES.filter(function (x) { return x.id === id; })[0];
      var c = document.createElement('div'); c.className = 'chip'; c.textContent = B.icon + ' ' + B.name; eb.appendChild(c);
    });
    var hasNext = !dailyKey && st.won && levelIdx + 1 < DR.LEVELS.length;
    $('nextBtn').classList.toggle('hidden', !hasNext);
    $('shareBtn').dataset.text = DR.shareText(st, dailyKey ? 'Daily ' + DailyRun.date(dailyKey) : 'Shift ' + idx, extra);
    if (st.won) Sfx.win(); else Sfx.lose();
    setTimeout(function () { $('endCard').classList.remove('hidden'); }, 600);
  }

  function share() {
    var text = $('shareBtn').dataset.text || '';
    if (navigator.share) navigator.share({ text: text }).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { $('shareBtn').textContent = '✓ Copied'; setTimeout(function () { $('shareBtn').textContent = '📤 Share'; }, 1500); });
  }

  // ---------- home ----------
  function nextLevel() {
    for (var i = 0; i < DR.LEVELS.length; i++) if (!(S.stars[i + 1] > 0)) return i;
    return -1;
  }
  var TOWN = ['🌻', '🦢', '⚙️', '🏮', '🌫️', '🐠', '🏭', '⛵', '⛈️', '❄️'];
  function unlocked(i) { return i === 0 || S.stars[i] > 0; }
  function refreshHome() {
    var n = nextLevel();
    $('playBig').textContent = n < 0 ? '▶ Play again' : n === 0 ? '▶ Play' : '▶ Shift ' + (n + 1);
    $('playSub').textContent = n < 0 ? 'All ' + DR.LEVELS.length + ' shifts done. Go for ⭐⭐⭐!' : DR.LEVELS[n].name + ' · ' + DR.LEVELS[n].bridges.map(function (t) { return DR.TYPES[t].icon; }).join(' ');
    var k = DailyRun.key(), d = loadDaily(), sh = DailyRun.shown(d, k), done = k in d.scores;
    $('dailyBig').textContent = '📅 Today\'s shift ' + DailyRun.date(k);
    $('dailySub').textContent = done ? '✓ Best today: ' + d.scores[k].toLocaleString('en') : 'Same river for everyone today';
    $('streakLine').textContent = sh ? '🔥 ' + sh + (sh === 1 ? ' day' : ' days') + ' in a row' : '🔥 Win it to start a streak';
    var box = $('levels'); box.innerHTML = '';
    DR.LEVELS.forEach(function (L, i) {
      if (i % 3 === 0) { var t = document.createElement('div'); t.className = 'town' + (unlocked(i) ? '' : ' far'); t.innerHTML = '<i>' + TOWN[i / 3] + '</i>' + L.name; box.appendChild(t); }
      var b = document.createElement('button'), s = S.stars[i + 1] || 0;
      b.className = 'lvl' + (unlocked(i) ? '' : ' locked') + (i === n ? ' next' : '');
      b.innerHTML = '<b>' + (unlocked(i) ? i + 1 : '🔒') + '</b><span>' + (s ? '⭐'.repeat(s) : L.bridges.map(function (t) { return DR.TYPES[t].icon; }).join('')) + '</span>';
      b.disabled = !unlocked(i);
      b.addEventListener('click', function () { startLevel(i); });
      box.appendChild(b);
    });
    $('badgeCount').textContent = Object.keys(S.badges).length + '/' + DR.BADGES.length;
    $('soundHome').textContent = Sfx.on ? '🔊' : '🔇';
    $('soundBtn').textContent = Sfx.on ? '🔊' : '🔇';
  }
  function showBadges() {
    var g = $('badgeGrid'); g.innerHTML = '';
    DR.BADGES.forEach(function (B) {
      var c = document.createElement('div'); c.className = 'badge' + (S.badges[B.id] ? ' got' : '');
      c.innerHTML = '<span class="bi">' + B.icon + '</span><b>' + B.name + '</b><small>' + B.text + '</small>';
      g.appendChild(c);
    });
    $('badgeCard').classList.remove('hidden');
  }

  // ---------- input ----------
  cv.addEventListener('pointerdown', function (e) {
    if (mode !== 'play' || !st || st.over) return;
    e.preventDefault();
    var ly = (e.clientY * dpr - oy) / scale, best = -1, bd = 1e9;
    st.bridges.forEach(function (b, i) { var d = Math.abs(ly - (b.y - 12)); if (d < bd) { bd = d; best = i; } });
    if (best >= 0 && bd < 95) { Sfx.tap(); DR.tap(st, best); }
  });
  document.addEventListener('keydown', function (e) {
    if (mode !== 'play' || !st) return;
    var n = parseInt(e.key, 10);
    if (n >= 1 && n <= st.bridges.length) DR.tap(st, n - 1);
  });
  $('playBtn').addEventListener('click', function () { var n = nextLevel(); startLevel(n < 0 ? DR.LEVELS.length - 1 : n); });
  $('dailyBtn').addEventListener('click', startDaily);
  $('homeBtn').addEventListener('click', goHome);
  $('endHomeBtn').addEventListener('click', goHome);
  $('againBtn').addEventListener('click', function () { if (dailyKey) startDaily(); else startLevel(levelIdx); });
  $('nextBtn').addEventListener('click', function () { startLevel(levelIdx + 1); });
  $('shareBtn').addEventListener('click', share);
  $('badgesBtn').addEventListener('click', showBadges);
  $('badgeClose').addEventListener('click', function () { $('badgeCard').classList.add('hidden'); });
  function toggleSound() { Sfx.toggle(); refreshHome(); }
  $('soundBtn').addEventListener('click', toggleSound);
  $('soundHome').addEventListener('click', toggleSound);
  document.addEventListener('visibilitychange', function () { paused = document.hidden; lastTs = 0; });

  // ---------- loop ----------
  var clock = 0;
  function frame(ts) {
    requestAnimationFrame(frame);
    var dt = lastTs ? Math.min(0.1, (ts - lastTs) / 1000) : 0;
    lastTs = ts;
    if (paused) return;
    clock += dt; shake = Math.max(0, shake - dt);
    if (mode === 'play' && st) {
      if (!st.over) {
        acc += dt;
        while (acc >= DR.DT && !st.over) { DR.step(st, DR.DT); acc -= DR.DT; handleEvents(st); }
        hud();
      } else if (!endShown) finish();
      render(st, clock, dt);
    } else {
      if (!demo || demo.over) demo = DR.newShift(DR.dailyLevel(777 + Math.floor(clock)), 5);
      acc += dt;
      while (acc >= DR.DT) {
        var i = DR.suggest(demo);
        if (i >= 0) DR.tap(demo, i);
        DR.step(demo, DR.DT); demo.events.length = 0; acc -= DR.DT;
      }
      render(demo, clock, dt);
    }
  }

  // test hook (used by the screenshot script)
  window.__dr = { get st() { return st; }, startLevel: startLevel, startDaily: startDaily, S: function () { return S; } };

  goHome();
  requestAnimationFrame(frame);
})();
