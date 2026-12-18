/* Echo Crossing: drawing, input, saving. Rules live in rules.js (global EC). */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var KEY = 'echocrossing.v1', GAME = 'echocrossing';
  var URL_ = 'https://kallejandersson.github.io/echocrossing/';
  var save = load();
  save.lvl = save.lvl || 1;          // highest unlocked level
  save.stars = save.stars || {};     // level -> best stars (the leaderboard sums these)
  save.badges = save.badges || {};
  save.fixes = save.fixes || 0; save.swaps = save.swaps || 0; save.clean = save.clean || 0;
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* private mode */ } }

  // ---------------------------------------------------------------- sound
  var ac = null, muted = !!save.muted;
  function tone(freq, dur, type, vol, slide, delay) {
    if (muted) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      var o = ac.createOscillator(), gn = ac.createGain(), t = ac.currentTime + (delay || 0);
      o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
      gn.gain.setValueAtTime(vol || .12, t); gn.gain.exponentialRampToValueAtTime(.001, t + dur);
      o.connect(gn); gn.connect(ac.destination); o.start(t); o.stop(t + dur + .02);
    } catch (e) { /* no audio */ }
  }
  function noise(dur, vol, freq) {
    if (muted) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      var len = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var src = ac.createBufferSource(), f = ac.createBiquadFilter(), gn = ac.createGain();
      src.buffer = buf; f.type = 'lowpass'; f.frequency.value = freq || 1200; gn.gain.value = vol || .2;
      src.connect(f); f.connect(gn); gn.connect(ac.destination); src.start();
    } catch (e) { /* no audio */ }
  }
  var SFX = {
    step: function (w) { tone(150 - w * 25, .09, 'sine', .22); tone(420 + Math.random() * 80, .12, 'triangle', .05, 260); },
    creak: function () { tone(260, .22, 'sawtooth', .035, 180); },
    fix: function () { tone(900, .05, 'square', .06); tone(900, .05, 'square', .06, null, .11); },
    swap: function () { noise(.18, .12, 2400); tone(330, .14, 'sine', .08, 520); },
    no: function () { tone(180, .16, 'square', .05, 140); },
    snap: function () { noise(.25, .35, 1800); tone(120, .3, 'sawtooth', .08, 60); },
    splash: function () { noise(.6, .35, 900); },
    win: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, .25, 'triangle', .1, null, i * .11); }); }
  };

  // ---------------------------------------------------------------- state
  var mode = 'level', lvNum = 1, dayKey = '', lv = null, s = null;
  var undo = [], busy = false, peek = -1, firstSwapSeen = !!save.swapSeen;
  var anim = null;      // crossing animation
  var parts = [];       // particles + floating texts
  var shakeP = {};      // plank index -> time of shake
  var drag = null, down = null;
  var pipSide = 0;      // 0 = left cliff, 1 = right cliff

  function setupLevel(m, n) {
    mode = m;
    if (m === 'daily') {
      dayKey = DailyRun.key();
      lv = EC.daily(DailyRun.seed(GAME, dayKey));
      $('lvName').textContent = '📅 Daily #' + DailyRun.number(dayKey);
    } else {
      lvNum = n; lv = EC.LEVELS[n - 1];
      $('lvName').textContent = 'Level ' + n;
    }
    s = EC.start(lv); undo = []; peek = -1; anim = null; parts = []; pipSide = 0; busy = false;
    hideAll();
    resize(); ui();
  }

  // ---------------------------------------------------------------- UI
  function ui() {
    $('coins').textContent = s.coins;
    $('swapsN').textContent = s.swapsLeft;
    $('swapPill').style.display = lv.swaps ? '' : 'none';
    $('undoBtn').disabled = !undo.length || busy;
    var go = $('goBtn');
    go.disabled = busy || s.won;
    go.classList.toggle('pulse', !busy && !s.won && !EC.danger(lv, s).length && lvNum <= 3 && mode === 'level');
    var trip = $('trip'); trip.innerHTML = '';
    lv.cross.forEach(function (c, j) {
      var b = document.createElement('button');
      b.className = 'leg' + (j < s.cross ? ' done' : j === s.cross ? ' now' : '') + (j === peek ? ' peek' : '');
      b.innerHTML = (c.dir > 0 ? '' : '<small>◀</small>') + EC.GAITS[c.g].icon + (c.w > 1 ? '🎒' : '') + (c.dir > 0 ? '<small>▶</small>' : '');
      b.title = EC.GAITS[c.g].name + (c.w > 1 ? ' with a heavy bag (wears 2)' : '');
      b.addEventListener('click', function () { if (j > s.cross) { peek = peek === j ? -1 : j; ui(); } });
      trip.appendChild(b);
    });
  }
  var toastT = 0;
  function toast(text, ms) {
    var t = $('toast'); t.textContent = text; t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('on'); }, ms || 1600);
  }
  function shakeEl(id) { var e = $(id); e.classList.remove('shake'); void e.offsetWidth; e.classList.add('shake'); }
  function hideAll() { ['title', 'levels', 'badges', 'win'].forEach(function (id) { $(id).classList.add('hidden'); }); }
  function show(id) { hideAll(); $(id).classList.remove('hidden'); }

  // ---------------------------------------------------------------- geometry
  var cv = $('cv'), cx = cv.getContext('2d'), W = 0, H = 0, G = {};
  function resize() {
    var r = cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    W = Math.max(200, r.width); H = Math.max(160, r.height);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!lv) return;
    var cliff = Math.max(26, Math.min(W * 0.09, 70));
    var span = W - cliff * 2, pw = span / lv.n;
    var by = H * (H > W * 1.1 ? 0.47 : 0.44);
    G = { cliff: cliff, x0: cliff, x1: W - cliff, pw: pw, by: by, sag: Math.min(H * 0.05, pw * 0.5),
      ph: Math.max(11, Math.min(pw * 0.32, 22)), river: H * 0.74, pip: Math.max(26, Math.min(pw * 0.95, 56)) };
  }
  function plankX(i) { return G.x0 + G.pw * (i + 0.5); }
  function plankY(i) { return G.by + G.sag * Math.sin(Math.PI * (i + 0.5) / lv.n); }
  function sideX(side) { return side ? W - G.cliff * 0.5 : G.cliff * 0.5; }
  function hitPlank(x, y, loose) {
    if (x < G.x0 || x > G.x1) return -1;
    if (!loose && (y < G.by - G.pip * 1.6 || y > G.by + G.sag + 60)) return -1;
    return Math.min(lv.n - 1, Math.floor((x - G.x0) / G.pw));
  }

  // ---------------------------------------------------------------- drawing
  var T0 = performance.now(), now = 0;
  function frame(t) {
    now = t - T0;
    if (lv) { stepAnim(); draw(); }
    requestAnimationFrame(frame);
  }
  function draw() {
    var sky = cx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#9fd3ea'); sky.addColorStop(0.6, '#f5ead0'); sky.addColorStop(1, '#f5ead0');
    cx.fillStyle = sky; cx.fillRect(0, 0, W, H);
    // far hills
    cx.fillStyle = '#b9d7b0';
    cx.beginPath(); cx.moveTo(0, G.by - 10);
    for (var x = 0; x <= W; x += 20) cx.lineTo(x, G.by - 30 - 22 * Math.sin(x / 90) - 12 * Math.sin(x / 37));
    cx.lineTo(W, G.river); cx.lineTo(0, G.river); cx.fill();
    // river
    var rv = cx.createLinearGradient(0, G.river, 0, H);
    rv.addColorStop(0, '#5fb3cf'); rv.addColorStop(1, '#2f7ea0');
    cx.fillStyle = rv; cx.fillRect(0, G.river, W, H - G.river);
    cx.strokeStyle = 'rgba(255,255,255,.45)'; cx.lineWidth = 2;
    for (var k = 0; k < 4; k++) {
      var wy = G.river + 10 + k * 14, off = (now / 40 + k * 70) % 120;
      cx.beginPath();
      for (var wx = -off; wx < W; wx += 120) { cx.moveTo(wx, wy); cx.quadraticCurveTo(wx + 15, wy - 4, wx + 30, wy); }
      cx.stroke();
    }
    drawCliff(0); drawCliff(1);
    // ropes
    cx.strokeStyle = '#7a5a36'; cx.lineWidth = 3;
    [-G.pip * 0.9, 0].forEach(function (dy) {
      cx.beginPath(); cx.moveTo(G.x0 - 4, G.by + dy - 6);
      for (var i = 0; i <= lv.n; i++) cx.lineTo(G.x0 + G.pw * i, G.by + dy - 6 + G.sag * Math.sin(Math.PI * i / lv.n));
      cx.lineTo(G.x1 + 4, G.by + dy - 6); cx.stroke();
    });
    // posts
    cx.fillStyle = '#6b4a2b';
    [G.x0 - 8, G.x1 + 2].forEach(function (px) { cx.fillRect(px, G.by - G.pip * 1.05, 6, G.pip * 1.05 + 4); });

    var planks = anim ? anim.planks : s.planks;
    var c = anim ? null : EC.next(lv, s), st = c ? EC.steps(lv.n, c) : [], wear = {};
    st.forEach(function (i) { wear[i] = (wear[i] || 0) + c.w; });
    var pc = peek >= 0 ? lv.cross[peek] : null, pst = pc ? EC.steps(lv.n, pc) : [];
    for (var i = 0; i < lv.n; i++) {
      if (anim && anim.broken === i) continue;
      if (drag && drag.i === i && drag.on) continue;
      drawPlank(i, planks[i], plankX(i), plankY(i), wear[i] || 0, 1);
    }
    // footprints of the next crossing (or a peeked one)
    if (!anim && !s.won) {
      var dg = {};
      EC.danger(lv, s).forEach(function (i) { dg[i] = 1; });
      st.forEach(function (i) { foot(plankX(i), plankY(i) - G.ph * 0.15, dg[i], c.w, c.dir); });
      pst.forEach(function (i) { foot(plankX(i) + G.pw * 0.22, plankY(i) - G.ph * 0.15, false, pc.w, pc.dir, '#3d84c6'); });
    }
    if (drag && drag.on) {
      var tj = hitPlank(drag.x, drag.y, true);
      if (tj >= 0 && tj !== drag.i) {
        cx.strokeStyle = '#3d84c6'; cx.lineWidth = 3; cx.setLineDash([6, 5]);
        rr(plankX(tj) - G.pw / 2 + 1, plankY(tj) - G.ph / 2 - 4, G.pw - 2, G.ph + 8, 6); cx.stroke(); cx.setLineDash([]);
      }
      drawPlank(drag.i, s.planks[drag.i], drag.x, drag.y - 18, 0, 1.15);
    }
    // the echo: a see-through Pip that hops the next route in a loop
    if (!anim && !s.won && st.length) drawEcho(c, st);
    if (anim && anim.fall) drawPieces(anim);
    drawPipNow();
    drawParts();
    drawHand(st);
  }
  function drawPieces(A) {
    var t = (now - A.fall.t0) / 1000, yy = A.fall.y + 380 * t * t;
    if (yy > G.river + 20) return;
    cx.fillStyle = '#6d5a48';
    cx.save(); cx.translate(A.fall.x - 8, yy); cx.rotate(t * 4); cx.fillRect(-G.pw * 0.22, -4, G.pw * 0.44, 8); cx.restore();
    cx.save(); cx.translate(A.fall.x + 8, yy + 6); cx.rotate(-t * 5); cx.fillRect(-G.pw * 0.2, -4, G.pw * 0.4, 8); cx.restore();
  }
  function rr(x, y, w, h, r) {
    cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r);
    cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath();
  }
  function drawCliff(side) {
    var w = G.cliff, x = side ? W - w : 0;
    cx.fillStyle = '#9a7652';
    cx.beginPath();
    if (!side) { cx.moveTo(0, G.by - 4); cx.lineTo(w + 2, G.by - 4); cx.lineTo(w - 10, H); cx.lineTo(0, H); }
    else { cx.moveTo(W, G.by - 4); cx.lineTo(x - 2, G.by - 4); cx.lineTo(x + 10, H); cx.lineTo(W, H); }
    cx.fill();
    cx.fillStyle = '#7fb56a'; cx.fillRect(side ? x - 2 : 0, G.by - 10, w + 2, 8);
    cx.fillStyle = 'rgba(0,0,0,.12)';
    for (var k = 0; k < 4; k++) cx.fillRect(x + 6 + (k * 13) % (w - 12 || 1), G.by + 20 + k * 30, 10, 5);
  }
  var COL = { wood: ['#c48a52', '#8d5b2e'], stone: ['#a9adb3', '#6f747b'], vine: ['#7cb85f', '#47803a'] };
  function drawPlank(i, p, x, y, use, sc) {
    var T = EC.TYPES[p.t], w = (G.pw - 5) * sc, h = G.ph * sc, wob = 0;
    if (shakeP[i] && now - shakeP[i] < 400) wob = Math.sin((now - shakeP[i]) / 25) * 4;
    var dip = anim && anim.dip[i] ? Math.max(0, 1 - (now - anim.dip[i]) / 260) * 5 : 0;
    cx.save(); cx.translate(x + wob, y + dip);
    if (p.hp === 0) cx.rotate(0.06 * (i % 2 ? 1 : -1));
    var danger = use && p.hp < use && !anim;
    if (danger) {
      cx.shadowColor = 'rgba(230,50,30,' + (0.6 + 0.4 * Math.sin(now / 160)) + ')'; cx.shadowBlur = 16;
    }
    cx.fillStyle = p.hp === 0 ? '#6d5a48' : COL[p.t][0];
    rr(-w / 2, -h / 2, w, h, 4); cx.fill();
    cx.shadowBlur = 0;
    cx.strokeStyle = COL[p.t][1]; cx.lineWidth = 2; cx.stroke();
    if (p.t === 'wood') { cx.strokeStyle = 'rgba(90,50,20,.3)'; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(-w / 2 + 4, -h * 0.1); cx.lineTo(w / 2 - 4, -h * 0.15); cx.stroke(); }
    if (p.t === 'vine') { cx.fillStyle = '#a5d98a'; for (var l = -1; l <= 1; l++) { cx.beginPath(); cx.ellipse(l * w * 0.28, -h / 2, 4, 2.5, l, 0, 7); cx.fill(); } }
    if (p.t === 'stone') { cx.fillStyle = 'rgba(0,0,0,.25)'; cx.font = Math.round(h * 0.7) + 'px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('⚓', 0, 1); }
    // cracks: one per lost point
    var lost = T.max - p.hp;
    cx.strokeStyle = 'rgba(40,20,10,.75)'; cx.lineWidth = 1.5;
    for (var k = 0; k < lost; k++) {
      var cxp = -w / 2 + w * ((k * 0.37 + 0.2 + i * 0.13) % 0.8 + 0.1);
      cx.beginPath(); cx.moveTo(cxp, -h / 2); cx.lineTo(cxp + 3, -h * 0.1); cx.lineTo(cxp - 2, h * 0.15); cx.lineTo(cxp + 2, h / 2); cx.stroke();
    }
    cx.restore();
    // hit points: dots under the plank; dots this crossing will use blink
    if (sc !== 1) return;
    var r = Math.max(2.6, Math.min(4.2, G.pw / 14)), gap = r * 2.7, n = T.max, sx = x - (n - 1) * gap / 2, py = y + h / 2 + r + 5 + dip;
    for (var d = 0; d < n; d++) {
      var filled = d < p.hp, using = !anim && filled && d >= p.hp - use;
      cx.beginPath(); cx.arc(sx + d * gap, py, r, 0, 7);
      if (filled) {
        cx.fillStyle = COL[p.t][1];
        if (using) cx.globalAlpha = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(now / 180));
        cx.fill(); cx.globalAlpha = 1;
      } else { cx.strokeStyle = 'rgba(80,60,40,.35)'; cx.lineWidth = 1.2; cx.stroke(); }
    }
    if (danger) {
      cx.fillStyle = '#d4432c'; cx.font = 'bold ' + Math.round(r * 4) + 'px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
      cx.fillText('!', x, py + r * 4);
    }
  }
  function foot(x, y, bad, w, dir, col) {
    var s1 = Math.max(3, Math.min(5.5, G.pw / 10));
    cx.fillStyle = bad ? '#d4432c' : (col || 'rgba(60,40,20,.6)');
    for (var f = 0; f < (w > 1 ? 2 : 1); f++) {
      var ox = (f - (w > 1 ? 0.5 : 0)) * s1 * 3.2;
      cx.beginPath(); cx.ellipse(x + ox - s1 * 0.8, y - s1 * 0.3, s1 * 0.55, s1, 0.2 * dir, 0, 7); cx.fill();
      cx.beginPath(); cx.ellipse(x + ox + s1 * 0.8, y + s1 * 0.3, s1 * 0.55, s1, 0.2 * dir, 0, 7); cx.fill();
    }
  }
  // Pip: round traveller with a green hat. alpha < 1 for the echo.
  function drawPip(x, y, alpha, facing, bag, squash, splash) {
    var u = G.pip / 40;
    cx.save(); cx.translate(x, y); cx.scale(facing * u, u * (1 - (squash || 0)));
    cx.globalAlpha = alpha;
    if (bag) { cx.fillStyle = '#8b5a2b'; rr(-17, -27, 11, 15, 3); cx.fill(); }
    cx.strokeStyle = '#3b3226'; cx.lineWidth = 3; cx.lineCap = 'round';
    var lg = splash ? 0 : Math.sin(now / 90) * 2;
    cx.beginPath(); cx.moveTo(-4, -6); cx.lineTo(-5 + lg, 0); cx.moveTo(4, -6); cx.lineTo(5 - lg, 0); cx.stroke();
    cx.fillStyle = '#f0a43a'; cx.beginPath(); cx.ellipse(0, -15, 11, 11, 0, 0, 7); cx.fill();
    cx.fillStyle = '#f7d3ae'; cx.beginPath(); cx.arc(1, -30, 8, 0, 7); cx.fill();
    cx.fillStyle = '#3b3226'; cx.beginPath(); cx.arc(4, -31, 1.5, 0, 7); cx.fill();
    cx.fillStyle = '#4f9a4a'; cx.beginPath(); cx.moveTo(-9, -35); cx.lineTo(10, -35); cx.lineTo(-2, -50); cx.fill();
    cx.fillStyle = '#e0612f'; cx.beginPath(); cx.arc(-2, -50, 2.5, 0, 7); cx.fill();
    cx.restore();
  }
  function stoodY(x) { return G.by - 8; }
  function drawPipNow() {
    if (anim) { drawPip(anim.px, anim.py, 1, anim.face, anim.c.w > 1, anim.squash, anim.fall); return; }
    var x = sideX(pipSide), c = EC.next(lv, s);
    if (s.won) {
      var j = Math.abs(Math.sin(now / 160)) * 14;
      drawPip(x, stoodY(x) - j, 1, pipSide ? -1 : 1, false);
      return;
    }
    drawPip(x, stoodY(x), 1, pipSide ? -1 : 1, c && c.w > 1);
  }
  function drawEcho(c, st) {
    var pts = route(c, st), per = 420, total = per * (pts.length - 1) + 900;
    var t = (now % total) / per, k = Math.floor(t);
    if (k >= pts.length - 1) return;
    var f = t - k, a = pts[k], b = pts[k + 1];
    var x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f - Math.sin(Math.PI * f) * G.pip * 0.55;
    drawPip(x, y, 0.28, c.dir, c.w > 1);
  }
  function route(c, st) {
    var from = c.dir > 0 ? 0 : 1, pts = [{ x: sideX(from), y: stoodY() }];
    st.forEach(function (i) { pts.push({ x: plankX(i), y: plankY(i) - G.ph / 2, i: i }); });
    pts.push({ x: sideX(1 - from), y: stoodY() });
    return pts;
  }
  function drawParts() {
    parts = parts.filter(function (p) { return now - p.t0 < p.life; });
    parts.forEach(function (p) {
      var a = (now - p.t0) / p.life;
      if (p.text) {
        cx.globalAlpha = 1 - a; cx.fillStyle = p.col || '#3b3226'; cx.font = 'bold 18px sans-serif'; cx.textAlign = 'center';
        cx.fillText(p.text, p.x, p.y - a * 34); cx.globalAlpha = 1; return;
      }
      var tt = (now - p.t0) / 1000;
      cx.globalAlpha = 1 - a; cx.fillStyle = p.col;
      cx.fillRect(p.x + p.vx * tt, p.y + p.vy * tt + 300 * tt * tt, p.sz, p.sz);
      cx.globalAlpha = 1;
    });
  }
  function burst(x, y, col, n, spd) {
    for (var k = 0; k < n; k++) {
      var an = Math.random() * Math.PI * 2, v = (spd || 80) * (0.4 + Math.random());
      parts.push({ x: x, y: y, vx: Math.cos(an) * v, vy: Math.sin(an) * v - 60, col: col, sz: 2 + Math.random() * 3, t0: now, life: 600 + Math.random() * 300 });
    }
  }
  function floatText(x, y, text, col) { parts.push({ x: x, y: y, text: text, col: col, t0: now, life: 900 }); }

  // Teaching hand on the first levels: tap a red plank; on level 2, drag it away.
  function drawHand(st) {
    if (anim || s.won || drag || mode !== 'level' || lvNum > 3) return;
    var dg = EC.danger(lv, s); if (!dg.length) return;
    var i = dg[0], x = plankX(i), y = plankY(i) + G.ph, b = Math.sin(now / 200) * 6;
    if (lv.swaps && s.swapsLeft && !firstSwapSeen) {
      var on = {}; st.forEach(function (k) { on[k] = 1; });
      var to = -1;
      for (var k = 0; k < lv.n; k++) if (!on[k] && (to < 0 || s.planks[k].hp > s.planks[to].hp)) to = k;
      if (to >= 0) {
        var f = (now % 1800) / 1400; if (f > 1) f = 1;
        x = x + (plankX(to) - x) * f; y = y - Math.sin(Math.PI * f) * 30; b = 0;
      }
    }
    cx.font = Math.round(G.pip * 0.8) + 'px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'top';
    cx.fillText('👆', x + 4, y + b);
  }

  // ---------------------------------------------------------------- input
  function pt(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  cv.addEventListener('pointerdown', function (e) {
    if (busy || s.won || !lv) return;
    var p = pt(e), i = hitPlank(p.x, p.y);
    if (i < 0) return;
    down = { i: i, x: p.x, y: p.y };
    try { cv.setPointerCapture(e.pointerId); } catch (err) { /* old browsers */ }
  });
  cv.addEventListener('pointermove', function (e) {
    if (!down) return;
    var p = pt(e);
    if (!drag && Math.hypot(p.x - down.x, p.y - down.y) > 12) {
      if (!lv.swaps || !s.swapsLeft) { shakeEl('swapPill'); SFX.no(); down = null; return; }
      if (EC.TYPES[s.planks[down.i].t].fixed) { shakeP[down.i] = now; SFX.no(); toast('⚓ Stone planks are too heavy to move'); down = null; return; }
      drag = { i: down.i, on: true };
    }
    if (drag) { drag.x = p.x; drag.y = p.y; }
  });
  function up(e) {
    if (!down) return;
    var p = pt(e), i = down.i;
    if (drag) {
      var j = hitPlank(p.x, p.y, true);
      drag = null;
      if (j >= 0 && j !== i) doSwap(i, j);
    } else doFix(i);
    down = null;
  }
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', function () { down = null; drag = null; });

  function snap() { undo.push(EC.clone(s)); }
  function doFix(i) {
    var p = s.planks[i], T = EC.TYPES[p.t];
    if (p.hp >= T.max) { shakeP[i] = now; SFX.no(); floatText(plankX(i), plankY(i) - 20, '✓ full', '#47803a'); return; }
    if (s.coins < T.cost) { shakeEl('coinPill'); SFX.no(); return; }
    snap(); EC.fix(s, i); save.fixes++;
    SFX.fix(); burst(plankX(i), plankY(i), '#e9c46a', 8, 60);
    floatText(plankX(i), plankY(i) - 24, '🔨 −' + T.cost + '🪙', '#8d5b2e');
    peek = -1; ui();
  }
  function doSwap(i, j) {
    if (!EC.canSwap(s, i, j)) {
      if (!s.swapsLeft) shakeEl('swapPill');
      else { shakeP[j] = now; toast('⚓ Stone planks are too heavy to move'); }
      SFX.no(); return;
    }
    snap(); EC.swap(s, i, j); save.swaps++;
    if (!firstSwapSeen) { firstSwapSeen = true; save.swapSeen = 1; store(); }
    SFX.swap(); burst(plankX(j), plankY(j), '#9fd3ea', 8, 60); burst(plankX(i), plankY(i), '#9fd3ea', 8, 60);
    peek = -1; ui();
  }
  $('undoBtn').addEventListener('click', function () {
    if (busy || !undo.length) return;
    s = undo.pop(); SFX.swap(); ui();
  });

  // ---------------------------------------------------------------- crossing
  $('goBtn').addEventListener('click', function () {
    if (busy || s.won) return;
    var before = EC.clone(s), c = EC.next(lv, s), res = EC.go(lv, s);
    busy = true; peek = -1; store();
    anim = { c: c, pts: route(c, res.steps), k: 0, t0: now, res: res, before: before,
      planks: EC.clone(before.planks), dip: {}, face: c.dir, px: sideX(c.dir > 0 ? 0 : 1), py: stoodY(), broken: -1 };
    ui();
  });
  function hopTime(a, b) { return 260 + Math.min(240, Math.abs(b.x - a.x) * 1.2); }
  function stepAnim() {
    var A = anim; if (!A) return;
    if (A.fall) return fallAnim(A);
    var a = A.pts[A.k], b = A.pts[A.k + 1];
    if (!a) { anim = null; busy = false; return; }
    if (!b) return endCross(A);
    var d = hopTime(a, b), f = Math.min(1, (now - A.t0) / d);
    A.px = a.x + (b.x - a.x) * f;
    A.py = a.y + (b.y - a.y) * f - Math.sin(Math.PI * f) * G.pip * 0.55;
    A.squash = f > 0.85 ? (f - 0.85) * 1.2 : 0;
    if (f < 1) return;
    // landed on b
    A.k++; A.t0 = now;
    if (b.i == null) return;
    var stepNo = A.k - 1;
    if (!A.res.ok && stepNo === A.res.at) {
      A.fall = { t0: now, x: b.x, y: b.y }; A.broken = b.i;
      SFX.snap(); burst(b.x, b.y, '#8d5b2e', 18, 140);
      return;
    }
    var p = A.planks[b.i]; p.hp -= A.c.w; A.dip[b.i] = now;
    SFX.step(A.c.w); if (p.hp <= 1) SFX.creak();
    burst(b.x, b.y + 2, 'rgba(150,110,70,.8)', 4, 40);
  }
  function fallAnim(A) {
    var t = (now - A.fall.t0) / 1000;
    A.px = A.fall.x; A.py = Math.min(G.river + 10, A.fall.y + 420 * t * t);
    if (A.py >= G.river + 10 && !A.fall.splashed) {
      A.fall.splashed = true; SFX.splash();
      burst(A.px, G.river + 4, '#e8f6fb', 26, 170);
      toast('💦 Splash! Pip is fine. Try that crossing again.', 2200);
    }
    if (A.fall.splashed) A.py = G.river + 10 + Math.sin(now / 150) * 3;
    if (t > 2.1) {
      var falls = s.falls;
      s = A.before; s.falls = falls;
      anim = null; busy = false; undo = []; ui();
    }
  }
  function endCross(A) {
    anim = null; busy = false; undo = [];
    pipSide = A.c.dir > 0 ? 1 : 0;
    floatText(sideX(pipSide), G.by - G.pip * 1.6, '+' + lv.toll + '🪙', '#8d5b2e');
    tone(880, .12, 'triangle', .08);
    ui();
    if (s.won) setTimeout(won, 700);
  }

  // ---------------------------------------------------------------- winning
  var BADGES = [
    { id: 'first', icon: '👣', name: 'First steps', test: function () { return save.lvl > 1; } },
    { id: 'fixer', icon: '🔨', name: 'Fix 25 planks', test: function () { return save.fixes >= 25; } },
    { id: 'shuffle', icon: '↔️', name: 'Swap 15 planks', test: function () { return save.swaps >= 15; } },
    { id: 'steady', icon: '🧘', name: '5 levels, no splash', test: function () { return save.clean >= 5; } },
    { id: 'half', icon: '🌉', name: 'Reach level 12', test: function () { return save.lvl >= 12; } },
    { id: 'stars', icon: '⭐', name: '30 stars', test: function () { return starTotal() >= 30; } },
    { id: 'daily', icon: '📅', name: 'Daily crossing', test: function () { return !!save.dailies; } },
    { id: 'streak3', icon: '🔥', name: '3-day streak', test: function () { return (save.bestStreak || 0) >= 3; } },
    { id: 'streak7', icon: '🌟', name: '7-day streak', test: function () { return (save.bestStreak || 0) >= 7; } },
    { id: 'master', icon: '🏆', name: 'All 24 levels', test: function () { return save.lvl > EC.LEVELS.length; } }
  ];
  function starTotal() { var t = 0; for (var k in save.stars) t += save.stars[k]; return t; }
  function checkBadges() {
    var fresh = [];
    BADGES.forEach(function (b) { if (!save.badges[b.id] && b.test()) { save.badges[b.id] = DailyRun.key(); fresh.push(b); } });
    return fresh;
  }
  function badgeEl(b, got) {
    var d = document.createElement('div'); d.className = 'badge' + (got ? '' : ' no');
    d.innerHTML = '<span>' + b.icon + '</span>' + b.name; return d;
  }
  var lastShare = '';
  function won() {
    SFX.win();
    for (var k = 0; k < 4; k++) burst(W * (0.2 + k * 0.2), G.by - 40, ['#e0612f', '#ffd65c', '#3e8fb0', '#7cb85f'][k], 14, 160);
    var stars = EC.starsFor(lv, s), score = EC.score(lv, s);
    if (!s.falls) save.clean++;
    var text = '🪙 ' + s.coins + ' left' + (s.falls ? ' · 💦 ' + s.falls : ' · no splash');
    $('shareBox').classList.add('hidden'); $('shareBtn').classList.add('hidden');
    if (mode === 'daily') {
      var r = DailyRun.finish(GAME, dayKey, score);
      save.dailies = (save.dailies || 0) + 1;
      save.bestStreak = Math.max(save.bestStreak || 0, r.streak);
      text = score + ' points · 🔥 ' + r.streak + (r.streak === 1 ? ' day' : ' days') + '<br>' + text;
      lastShare = shareText(stars, score, r.streak);
      $('shareBox').textContent = lastShare;
      $('shareBox').classList.remove('hidden'); $('shareBtn').classList.remove('hidden');
      $('nextBtn').textContent = 'Levels ▶';
      $('winTitle').textContent = 'Daily crossing done!';
    } else {
      save.stars[lvNum] = Math.max(save.stars[lvNum] || 0, stars);
      if (lvNum >= save.lvl) save.lvl = lvNum + 1;
      $('nextBtn').textContent = lvNum < EC.LEVELS.length ? 'Next ▶' : '🏆';
      $('winTitle').textContent = lvNum === EC.LEVELS.length ? 'Every bridge held!' : 'Bridge held!';
      if (stars < 3 && !s.falls) text += '<br><small>⭐⭐⭐ = finish with 🪙 ' + lv.par + '+</small>';
      if (s.falls) text += '<br><small>⭐⭐⭐ = no splash</small>';
    }
    $('winStars').innerHTML = [1, 2, 3].map(function (n) { return '<span class="' + (n <= stars ? '' : 'off') + '">★</span>'; }).join('');
    $('winText').innerHTML = text;
    var fresh = checkBadges(), wb = $('winBadges'); wb.innerHTML = '';
    fresh.forEach(function (b) { wb.appendChild(badgeEl(b, true)); });
    store();
    show('win');
  }
  function shareText(stars, score, streak) {
    var bar = lv.cross.map(function (c) { return EC.GAITS[c.g].icon + (c.w > 1 ? '🎒' : ''); }).join(' ');
    return 'Echo Crossing daily #' + DailyRun.number(dayKey) + '\n' + '⭐'.repeat(stars) + ' ' + score + ' points\n' +
      bar + '\n🌉 ' + lv.cross.length + ' crossings · 🪙 ' + s.coins + ' left' + (s.falls ? ' · 💦 ' + s.falls : '') +
      (streak ? '\n🔥 ' + streak : '') + '\n' + URL_;
  }
  $('shareBtn').addEventListener('click', function () {
    var b = $('shareBtn');
    if (navigator.share) navigator.share({ text: lastShare }).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(lastShare).then(function () { b.textContent = '✓ Copied'; });
  });
  $('nextBtn').addEventListener('click', function () {
    if (mode === 'daily') return openLevels();
    if (lvNum < EC.LEVELS.length) setupLevel('level', lvNum + 1); else openLevels();
  });
  $('againBtn').addEventListener('click', function () { setupLevel(mode, lvNum); });
  $('winMenu').addEventListener('click', openTitle);

  // ---------------------------------------------------------------- menus
  function openTitle() {
    var st = dailyState(), k = DailyRun.key(), streak = DailyRun.shown(st, k);
    $('dailyBtn').textContent = '📅 Daily crossing #' + DailyRun.number(k) + (k in st.scores ? ' ✓' : '');
    $('dailyLine').textContent = (k in st.scores ? '✓ ' + st.scores[k] + ' points today. ' : 'Same bridge for everyone today. ') +
      (streak ? '🔥 ' + streak + ' in a row' : '');
    $('playBtn').textContent = save.lvl > 1 ? '▶ Level ' + Math.min(save.lvl, EC.LEVELS.length) : '▶ Play';
    $('badgeN').textContent = Object.keys(save.badges).length + '/' + BADGES.length;
    show('title');
  }
  function dailyState() {
    try { var x = JSON.parse(localStorage.getItem('daily.' + GAME)); if (x && x.scores) return x; } catch (e) { /* fresh */ }
    return DailyRun.fresh();
  }
  function openLevels() {
    var grid = $('grid'); grid.innerHTML = '';
    EC.LEVELS.forEach(function (l, k) {
      var n = k + 1, b = document.createElement('button'), st = save.stars[n] || 0;
      b.innerHTML = (n <= save.lvl ? n : '🔒') + '<small>' + '★'.repeat(st) + '</small>';
      b.disabled = n > save.lvl;
      if (n === Math.min(save.lvl, EC.LEVELS.length)) b.className = 'cur';
      b.addEventListener('click', function () { setupLevel('level', n); });
      grid.appendChild(b);
    });
    show('levels');
  }
  function openBadges() {
    var list = $('badgeList'); list.innerHTML = '';
    BADGES.forEach(function (b) { list.appendChild(badgeEl(b, !!save.badges[b.id])); });
    show('badges');
  }
  $('playBtn').addEventListener('click', function () { setupLevel('level', Math.min(save.lvl, EC.LEVELS.length)); });
  $('dailyBtn').addEventListener('click', function () { setupLevel('daily'); });
  $('mapBtn').addEventListener('click', openLevels);
  $('badgeBtn').addEventListener('click', openBadges);
  $('backBtn').addEventListener('click', openTitle);
  Array.prototype.forEach.call(document.querySelectorAll('.close'), function (b) { b.addEventListener('click', openTitle); });
  $('muteBtn').addEventListener('click', function () {
    muted = !muted; save.muted = muted; store(); $('muteBtn').classList.toggle('off', muted);
  });
  $('muteBtn').classList.toggle('off', muted);

  window.addEventListener('resize', resize);
  if (window.ResizeObserver) new ResizeObserver(resize).observe($('stage'));

  // Behind the title card, show level 1 so the bridge is already there.
  setupLevel('level', Math.min(save.lvl, EC.LEVELS.length));
  if (/[#&]daily/.test(location.hash)) setupLevel('daily'); else openTitle();
  requestAnimationFrame(frame);

  // For tests and the screenshot tool.
  window.ECdebug = { state: function () { return s; }, level: function () { return lv; }, setup: setupLevel,
    fix: doFix, swap: doSwap, go: function () { $('goBtn').click(); }, busy: function () { return busy; } };
})();
