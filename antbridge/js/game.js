/* Tiny Truss Co.: drawing, screens and input. The rules and physics live in rules.js. */
(function () {
  'use strict';
  var TT = window.TT, SND = window.SND;
  var W = TT.W, H = TT.H, GRID = TT.GRID, M = TT.MATERIALS;

  var stage = document.getElementById('stage'), canvas = document.getElementById('view'), ctx = canvas.getContext('2d');
  var scale = 1, pxr = 1;
  var OX = 0;   // in a wide window the picture goes on this far on both sides of the 960 px building area
  function $(id) { return document.getElementById(id); }
  // touch: bigger grab radius and a magnifier, since a finger covers the beam end
  var touchMode = false;
  function grabRadius() { return (touchMode ? (upright ? 24 : 30) : 14) / V.s; }
  function beamRadius() { return (touchMode ? (upright ? 16 : 22) : 10) / V.s; }
  function show(el, on) { el.classList.toggle('hidden', !on); }

  /* The stage is SW x SH. Held sideways (or on a computer) it is the 960x600 world, scaled to fit. Held upright it
     is the whole screen, and the picture zooms in on the job's gap. V turns the world into stage pixels
     (x * V.s + V.x); base is V before the player zooms with two fingers. */
  var SW = W, SH = H, upright = false;
  var V = { x: 0, y: 0, s: 1 }, base = V;
  var BAR_TOP = 66, BAR_BOTTOM = 132, SIDE = 80;   // upright: room for the bars, and ground shown beside the gap
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function edges(v) { return { x0: -v.x / v.s, y0: -v.y / v.s, x1: (SW - v.x) / v.s, y1: (SH - v.y) / v.s }; }

  function resize() {
    var ww = window.innerWidth, wh = window.innerHeight;
    upright = wh > ww;
    document.documentElement.classList.toggle('upright', upright);
    scale = upright ? 1 : Math.min(ww / W, wh / H);
    OX = upright ? 0 : Math.max(0, Math.min(320, (ww / scale - W) / 2));
    SW = upright ? ww : W + OX * 2; SH = upright ? wh : H;
    stage.style.transform = 'translate(-50%, -50%) scale(' + scale + ')';
    stage.style.width = canvas.style.width = SW + 'px'; stage.style.height = canvas.style.height = SH + 'px';
    pxr = Math.min(2.5, Math.max(1, (window.devicePixelRatio || 1) * scale));
    canvas.width = Math.round(SW * pxr); canvas.height = Math.round(SH * pxr);
    bgCache = {}; S.drag = null; pinch = null;
    fitView();
  }
  function fitView() {
    if (!upright) { V = base = { x: OX, y: 0, s: 1 }; return; }
    var lv = S.level || TITLE_JOB, ys = lv.anchors.map(function (a) { return a.y; });
    var top = Math.min.apply(null, ys.concat(lv.left.y - 100, lv.right.y - 100)) - 40;
    var bottom = Math.max.apply(null, ys.concat(lv.left.y + 80, lv.right.y + 80)) + 60;
    var room = SH - BAR_TOP - BAR_BOTTOM;
    var s = Math.min(1.7, SW / Math.max(440, lv.right.x - lv.left.x + SIDE * 2), room / (bottom - top));
    V = base = { s: s, x: SW / 2 - (lv.left.x + lv.right.x) / 2 * s, y: BAR_TOP + room / 2 - (top + bottom) / 2 * s };
  }
  // Upright, the nest and the sugar move in to where they can be seen.
  function ends(lv) {
    var e = edges(base), n = TT.nestX(lv), g = TT.goalX(lv);
    return upright ? { nest: Math.max(n, e.x0 + 34), goal: Math.min(g, e.x1 - 42) } : { nest: n, goal: g };
  }
  window.addEventListener('resize', resize);

  /* ---------- save ---------- */
  var KEY = 'antbridge.v1';
  var save = { stars: {}, builds: {}, seen: {}, duels: 0 };
  try { var raw = localStorage.getItem(KEY); if (raw) { var o = JSON.parse(raw); save.stars = o.stars || {}; save.builds = o.builds || {}; save.seen = o.seen || {}; save.duels = o.duels || 0; } } catch (e) { /* fresh start */ }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* ignore */ } }
  function unlocked(i) { return i === 0 || (save.stars[TT.LEVELS[i - 1].id] || 0) > 0 || (S.challenge && S.challenge.li === i); }
  function newPlayer() { return !Object.keys(save.stars).some(function (k) { return save.stars[k] > 0; }); }

  /* ---------- state ---------- */
  var TITLE_JOB = TT.LEVELS[4], pinch = null;
  var S = {
    mode: 'title', li: 0, level: null, build: null, undo: [], mat: 'twig', erase: false,
    sim: null, fast: false, drag: null, ghost: false, challenge: TT.parseChallenge(location.hash), hover: null, debris: [], bubbles: [], shake: 0, doneAt: -1, homeCount: 0, t: 0
  };

  function rnd(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* ---------- scenery ---------- */
  var bgCache = {};

  // The job's picture, painted for one view. A zoomed-in one is painted again when the fingers let go.
  function background(level, view) {
    var key = level.id + (view === base ? '' : '+');
    var had = bgCache[key];
    if (!had || had.view !== view) {
      var off = document.createElement('canvas'); off.width = canvas.width; off.height = canvas.height;
      var c = off.getContext('2d'), e = edges(base); c.setTransform(pxr * view.s, 0, 0, pxr * view.s, view.x * pxr, view.y * pxr);
      TrussArt.scene(c, level, e.x0, e.x1, e.y1, e.y0, ends(level));
      had = bgCache[key] = { pic: off, view: view };
    }
    return had;
  }
  function drawBackground(level) {
    var b = background(level, pinch ? base : V), e = edges(b.view);
    ctx.drawImage(b.pic, e.x0, e.y0, e.x1 - e.x0, e.y1 - e.y0);
  }

  /* ---------- ants ---------- */
  function drawAnt(c, x, y, ang, kind, phase, s) {
    s = s || 1;
    c.save(); c.translate(x, y); c.rotate(ang); c.scale(s, s);
    var leg = Math.sin(phase) * 2.2;
    if (kind === 'b') {
      c.strokeStyle = '#1b2a1a'; c.lineWidth = 1.4;
      for (var i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * 6, -4); c.lineTo(i * 6 + (i % 2 ? leg : -leg), 2); c.stroke(); }
      c.fillStyle = '#2f5a3a'; c.beginPath(); c.ellipse(-1, -9, 12, 7.5, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#173022'; c.beginPath(); c.moveTo(-12, -9); c.lineTo(10, -9); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(-3, -13, 6, 2, -0.2, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#1d2b1e'; c.beginPath(); c.arc(12, -7, 4, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#1d2b1e'; c.beginPath(); c.moveTo(15, -9); c.lineTo(19, -14); c.stroke();
      c.restore(); return;
    }
    c.strokeStyle = '#2b1a12'; c.lineWidth = 1;
    for (var k = -1; k <= 1; k++) {
      var off = k % 2 ? leg : -leg;
      c.beginPath(); c.moveTo(k * 2.5, -4); c.lineTo(k * 4 + off, 0); c.stroke();
    }
    c.fillStyle = '#2b1a12';
    c.beginPath(); c.ellipse(-5, -5, 4.2, 3, -0.15, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.ellipse(0, -4.5, 2.4, 1.8, 0, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(4.2, -5.5, 2.3, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.moveTo(5, -7); c.quadraticCurveTo(7, -11, 9, -10); c.stroke();
    if (kind === 'c') { c.fillStyle = '#f1d9a0'; c.strokeStyle = '#b8935a'; c.beginPath(); c.rect(-4, -13, 7, 5); c.fill(); c.stroke(); }
    if (kind === 'hat') { c.fillStyle = '#f2b33d'; c.beginPath(); c.arc(4.2, -7, 2.8, Math.PI, 0); c.fill(); c.fillRect(1, -7.2, 7, 1); }
    c.restore();
  }

  function drawForeman() {
    var c = $('foremanPic').getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 90, 90);
    c.translate(42, 62); drawAnt(c, 0, 0, 0, 'hat', 0.6, 5);
  }

  /* ---------- drawing the bridge ---------- */
  function beamStyle(mat, stress, broken) {
    var m = M[mat];
    var col = m.color;
    if (stress !== undefined && stress > 0.45) {
      var k = Math.min(1, (stress - 0.45) / 0.5);
      col = 'rgb(' + Math.round(200 + 55 * k) + ',' + Math.round(170 * (1 - k)) + ',' + Math.round(60 * (1 - k)) + ')';
    }
    return { col: col, w: mat === 'twig' ? 6 : mat === 'needle' ? 3.2 : 1.6 };
  }
  function drawBeam(c, ax, ay, bx, by, mat, stress, alpha) {
    var st = beamStyle(mat, stress);
    c.globalAlpha = alpha === undefined ? 1 : alpha;
    if (mat === 'twig') {
      c.strokeStyle = '#4a2f15'; c.lineWidth = st.w + 2; c.lineCap = 'round';
      c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
    }
    c.strokeStyle = st.col; c.lineWidth = st.w; c.lineCap = 'round';
    c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
    if (mat === 'twig') { // bark lines
      c.strokeStyle = 'rgba(255,230,190,.35)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(ax, ay - 1); c.lineTo(bx, by - 1); c.stroke();
    }
    c.globalAlpha = 1;
  }
  function drawPin(c, x, y, role) {
    c.fillStyle = role ? '#d8342b' : '#c43a2f'; c.strokeStyle = '#6b1410'; c.lineWidth = 1.5;
    c.beginPath(); c.arc(x, y, 6, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(x - 2, y - 2, 2, 0, Math.PI * 2); c.fill();
  }
  function drawJoint(c, x, y) {
    c.fillStyle = '#e9d8b4'; c.strokeStyle = '#5a4128'; c.lineWidth = 1.5;
    c.beginPath(); c.arc(x, y, 3.6, 0, Math.PI * 2); c.fill(); c.stroke();
  }

  function drawBuild(c) {
    var b = S.build, lv = S.level;
    // grid of build points
    c.fillStyle = 'rgba(60,40,20,.3)';
    for (var gx = 0; gx <= W; gx += GRID) for (var gy = GRID * 3; gy < H - GRID; gy += GRID) {
      if (!TT.insideSolid(lv, gx, gy)) c.fillRect(gx - 1, gy - 1, 2, 2);
    }
    b.beams.forEach(function (bm) { var p = b.nodes[bm.a], q = b.nodes[bm.b]; drawBeam(c, p.x, p.y, q.x, q.y, bm.mat); });
    if (S.erase && S.hover) {
      var hi = TT.beamAt(b, S.hover.rx, S.hover.ry, 10 / V.s);
      if (hi >= 0) { var bm2 = b.beams[hi], p2 = b.nodes[bm2.a], q2 = b.nodes[bm2.b]; c.strokeStyle = 'rgba(220,40,30,.8)'; c.lineWidth = 10; c.lineCap = 'round'; c.beginPath(); c.moveTo(p2.x, p2.y); c.lineTo(q2.x, q2.y); c.stroke(); }
    }
    if (S.ghost) drawGhost(c);
    b.nodes.forEach(function (n) { if (n.fixed) drawPin(c, n.x, n.y, n.role); else drawJoint(c, n.x, n.y); });
    if (S.ghost && !S.drag) drawGhostHand(c);
    // drag preview
    if (S.drag) {
      var d = S.drag, chk = d.check;
      drawBeam(c, d.ax, d.ay, chk.b.x, chk.b.y, S.mat, undefined, 0.75);
      if (!chk.ok) { c.strokeStyle = 'rgba(220,40,30,.9)'; c.lineWidth = 2; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(d.ax, d.ay); c.lineTo(chk.b.x, chk.b.y); c.stroke(); c.setLineDash([]); }
      c.strokeStyle = chk.ok ? '#2f2a22' : '#b3261e'; c.lineWidth = 1.5; c.beginPath(); c.arc(chk.b.x, chk.b.y, 6, 0, Math.PI * 2); c.stroke();
    } else if (S.hover && !S.erase) {
      var hx = S.hover.x, hy = S.hover.y, on = TT.findNode(b, hx, hy) >= 0;
      c.strokeStyle = on ? 'rgba(40,120,40,.9)' : 'rgba(60,40,20,.35)'; c.lineWidth = 2;
      c.beginPath(); c.arc(hx, hy, on ? 9 : 5, 0, Math.PI * 2); c.stroke();
    }
  }
  /* The blueprint: dotted beams to trace on the first jobs, and a hand that shows the next drag. */
  function drawGhost(c) {
    var bp = TT.BLUEPRINTS[S.level.id], next = TT.nextBlueprint(S.level.id, S.build);
    c.save(); c.lineCap = 'round';
    bp.forEach(function (sg, i) {
      if (TT.hasBeamAt(S.build, sg[1], sg[2], sg[3], sg[4])) return;
      var isNext = next && next.i === i, pulse = 0.5 + 0.5 * Math.sin(S.t * 5);
      var w = sg[0] === 'twig' ? 7 : 4;
      c.setLineDash(sg[0] === 'twig' ? [10, 8] : [6, 7]); c.lineDashOffset = -S.t * 18;
      c.globalAlpha = isNext ? 0.5 + 0.4 * pulse : 0.4;
      c.strokeStyle = 'rgba(255,250,235,.9)'; c.lineWidth = w + 3;
      c.beginPath(); c.moveTo(sg[1], sg[2]); c.lineTo(sg[3], sg[4]); c.stroke();
      c.strokeStyle = M[sg[0]].color; c.lineWidth = w;
      c.beginPath(); c.moveTo(sg[1], sg[2]); c.lineTo(sg[3], sg[4]); c.stroke();
    });
    c.restore();
  }
  function drawGhostHand(c) {
    var n = TT.nextBlueprint(S.level.id, S.build);
    if (!n || n.stuck) return;
    var cyc = (S.t % 2.2) / 2.2, k = Math.min(1, Math.max(0, (cyc - 0.15) / 0.6)), e = k * k * (3 - 2 * k);
    var x = n.ax + (n.bx - n.ax) * e, y = n.ay + (n.by - n.ay) * e;
    c.save();
    c.globalAlpha = cyc > 0.9 ? (1 - cyc) * 10 : 1;
    c.fillStyle = 'rgba(255,216,107,.55)'; c.beginPath(); c.arc(n.ax, n.ay, 11 + 4 * Math.sin(S.t * 6), 0, Math.PI * 2); c.fill();
    c.font = '44px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'top';
    c.fillText('👆', x + 4, y + 2);
    c.restore();
  }
  function label(c, x, y, text, col) {
    c.font = '900 13px ui-rounded, "Arial Rounded MT Bold", "Trebuchet MS", sans-serif'; var w = c.measureText(text).width + 12;
    var k = upright ? 1 / V.s : 1, e = edges(V);   // upright: always the same size on the screen, and never outside it
    if (upright) x = clamp(x, e.x0 + (w / 2 + 4) * k, e.x1 - (w / 2 + 4) * k);
    c.save(); c.translate(x, y); c.scale(k, k);
    c.fillStyle = 'rgba(255,246,223,.92)'; roundRect(c, -w / 2, -10, w, 19, 8); c.fill();
    c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 0, 0);
    c.restore();
  }
  function roundRect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

  // Upright there is more to see below the bridge: what falls fades away down there.
  function sink(y) { return upright ? clamp(1 - (y - 540) / 70, 0, 1) : 1; }
  function drawSim(c) {
    var sim = S.sim, end = ends(S.level), alive = sim.nodes.map(function () { return false; });
    sim.beams.forEach(function (bm) {
      if (bm.broken) return;
      alive[bm.a] = alive[bm.b] = true;
      var p = sim.nodes[bm.a], q = sim.nodes[bm.b];
      drawBeam(c, p.x, p.y, q.x, q.y, bm.mat, bm.stress, sink(Math.min(p.y, q.y)));
    });
    S.debris.forEach(function (d) {
      c.save(); c.translate(d.x, d.y); c.rotate(d.rot);
      drawBeam(c, -d.len / 2, 0, d.len / 2, 0, d.mat, undefined, Math.max(0, 1 - d.age / 3) * sink(d.y));
      c.restore();
    });
    sim.nodes.forEach(function (n, i) { if (n.fixed && !n.gone) drawPin(c, n.x, n.y, n.role); else if (alive[i] && sink(n.y) > 0.5) drawJoint(c, n.x, n.y); });
    sim.ants.forEach(function (a) {
      if (a.state === 'home' || a.state === 'lost') return;
      var p = TT.antPos(sim, a), phase = S.t * 18 + a.id * 1.7;
      if (upright && (p.x < end.nest || p.x > end.goal)) return; // still in the nest, or already at the sugar
      if (a.state === 'fall') {
        var sway = Math.sin(S.t * 3 + a.id) * 0.35;
        c.save(); c.globalAlpha = sink(p.y); c.translate(p.x, p.y); c.rotate(sway);
        c.strokeStyle = 'rgba(60,40,20,.6)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-9, -24); c.lineTo(0, -6); c.lineTo(9, -24); c.stroke();
        c.fillStyle = '#6fa03a'; c.beginPath(); c.ellipse(0, -27, 13, 5, 0, Math.PI, 0); c.fill();
        c.strokeStyle = '#3f6a1e'; c.beginPath(); c.moveTo(-12, -27); c.lineTo(12, -27); c.stroke();
        drawAnt(c, 0, 0, -Math.PI / 2 + 0.3, a.kind, phase * 0.4, a.kind === 'b' ? 1.1 : 1.35);
        c.restore();
        return;
      }
      var ang = a.state === 'beam' ? p.ang : 0;
      var wiggle = a.state === 'wait' ? Math.sin(S.t * 6 + a.id) * 0.08 : 0;
      drawAnt(c, p.x, p.y, ang + wiggle, a.kind, a.state === 'wait' ? 0 : phase, 1.35);
    });
    S.bubbles.forEach(function (bb) {
      var a = sim.ants[bb.ant], p = a ? TT.antPos(sim, a) : bb;
      if (upright && (p.x > end.goal || sink(p.y) < 0.5)) return;
      var x = p.x, y = p.y - (a && a.state === 'fall' ? 44 : 22);
      c.globalAlpha = Math.min(1, (bb.life) * 2);
      label(c, x, y, bb.text, '#2f2a22');
      c.globalAlpha = 1;
    });
  }

  /* ---------- quips ---------- */
  var QUIPS = {
    cross: ['Is this up to code?', 'Don\'t look down.', 'Sugar!', 'Single file!', 'Tiny steps.', 'Wheee!', 'Who built this?', 'Smells like sugar.'],
    fall: ['Wheee!', 'I meant to do that.', 'Parachute time!', 'Scenic route!', 'Tell the queen...', 'Not again!'],
    steep: ['Too steep!', 'Whoa, slippery!'],
    wait: ['Uh, boss?', 'Where\'s the bridge?', '...', 'We wait.'],
    home: ['Sugar!', 'Made it!', 'Five stars.', 'Again!']
  };
  function quip(kind, ant, chance) {
    if (Math.random() > chance) return;
    if (S.bubbles.some(function (b) { return b.ant === ant.id; })) return;
    var list = QUIPS[kind]; S.bubbles.push({ ant: ant.id, text: list[Math.floor(Math.random() * list.length)], life: 2.2, x: ant.x, y: ant.y });
  }

  /* ---------- HUD ---------- */
  var tipTimer = 0;
  function tip(text, secs) { $('tip').textContent = text || ''; tipTimer = secs || 3; }

  function buildMatButtons() {
    var box = $('mats'); box.innerHTML = '';
    S.level.materials.forEach(function (id, i) {
      var m = M[id], btn = document.createElement('button');
      btn.className = 'mat'; btn.dataset.mat = id; btn.title = m.blurb + ' Max ' + m.maxLen + ' px.';
      btn.innerHTML = '<i style="background:' + m.color + (id === 'silk' ? ';outline:1px solid #8a9aa8' : '') + '"></i>' + m.name + ' <kbd>' + (i + 1) + '</kbd>';
      btn.addEventListener('click', function () { pickMat(id); });
      box.appendChild(btn);
    });
  }
  function pickMat(id) {
    if (S.level.materials.indexOf(id) < 0) return;
    S.mat = id; S.erase = false; refreshHud();
    tip(M[id].name + ': ' + M[id].blurb, 2.5);
  }
  function refreshHud() {
    var lv = S.level, c = TT.cost(S.build);
    $('lvlName').textContent = (S.li + 1) + '. ' + lv.name;
    $('lvlInfo').textContent = lv.ants.length + ' travellers, ' + lv.need + ' must arrive' + (lv.ants.indexOf('b') >= 0 ? ' (beetle too)' : '');
    $('crumbs').textContent = c + ' / ' + lv.budget + ' crumbs';
    $('crumbs').classList.toggle('over', c > lv.par);
    $('par').textContent = 'Third star at ' + lv.par + ' or less';
    Array.prototype.forEach.call(document.querySelectorAll('.mat'), function (b) { b.classList.toggle('on', !S.erase && b.dataset.mat === S.mat); });
    $('eraseBtn').classList.toggle('on', S.erase);
    var nb = S.ghost && S.mode === 'build' ? TT.nextBlueprint(lv.id, S.build) : null;
    Array.prototype.forEach.call(document.querySelectorAll('.mat'), function (b) { b.classList.toggle('nudge', !!nb && !S.erase && b.dataset.mat === nb.mat && S.mat !== nb.mat); });
    $('goBtn').classList.toggle('nudge', S.ghost && !nb && S.build.beams.length > 0);
    var ch = S.challenge && S.challenge.level === lv.id ? S.challenge : null;
    show($('challengeTag'), !!ch);
    if (ch) $('challengeTag').textContent = '🏆 Beat ' + ch.crumbs + ' crumbs';
    show($('touchHelp'), !S.ghost);
    $('undoBtn').disabled = !S.undo.length;
    var building = S.mode === 'build';
    show($('buildBar'), building); show($('runBar'), !building);
    $('fastBtn').classList.toggle('on', S.fast);
    if (S.sim) {
      var r = TT.result(S.sim);
      $('tally').textContent = r.home + ' of ' + r.total + ' home' + (r.lost ? ', ' + r.lost + ' parachuted' : '') + (r.waiting ? ', ' + r.waiting + ' waiting' : '');
    }
  }
  function refreshMute() { Array.prototype.forEach.call(document.querySelectorAll('.muteBtn'), function (b) { b.classList.toggle('off', SND.isMuted()); }); }

  /* ---------- screens ---------- */
  function setScreen(name) {
    S.mode = name;
    show($('title'), name === 'title'); show($('levels'), name === 'levels');
    show($('hud'), name === 'build' || name === 'run' || name === 'result');
    show($('result'), name === 'result');
    if (name !== 'build') show($('intro'), false);
  }
  function openLevels() {
    LevelTime.pause();
    var grid = $('levelGrid'); grid.innerHTML = ''; var total = 0;
    TT.LEVELS.forEach(function (lv, i) {
      var st = save.stars[lv.id] || 0; total += st;
      var card = document.createElement('button'); card.className = 'job' + (unlocked(i) ? '' : ' locked');
      var cv = document.createElement('canvas'); cv.width = 280; cv.height = 152;
      var c = cv.getContext('2d'), ts = 280 / W; c.setTransform(ts, 0, 0, ts, 0, -(H * ts - 152) / 2 - 10); TrussArt.scene(c, lv, 0, W, H);
      card.appendChild(cv);
      card.insertAdjacentHTML('beforeend', '<b>' + (i + 1) + '. ' + lv.name + '</b><span class="st">' + '★'.repeat(st) + '<i>' + '★'.repeat(3 - st) + '</i></span><small>' + lv.ants.length + ' travellers</small>');
      if (unlocked(i)) card.addEventListener('click', function () { SND.unlock(); openLevel(i); });
      grid.appendChild(card);
    });
    $('starTotal').textContent = total + ' / ' + TT.LEVELS.length * 3 + ' ★' + (save.duels ? '  ·  🏆 ' + save.duels + ' friend challenge' + (save.duels > 1 ? 's' : '') + ' won' : '');
    setScreen('levels');
  }
  function openLevel(i) {
    S.li = i; S.level = TT.LEVELS[i]; pinch = null; fitView();
    S.build = save.builds[S.level.id] ? TT.deserialize(S.level, save.builds[S.level.id]) : TT.newBuild(S.level);
    LevelTime.start(S.level.id, S.build.beams.length > 0); S.cleared = 0;
    S.undo = []; S.mat = S.level.materials[0]; S.erase = false; S.sim = null; S.fast = false;
    S.ghost = !!TT.BLUEPRINTS[S.level.id] && !(save.stars[S.level.id] > 0);
    buildMatButtons(); setScreen('build'); refreshHud();
    $('introTitle').textContent = 'Job ' + (i + 1) + ': ' + S.level.name;
    $('introText').textContent = S.ghost ? 'Follow the dotted lines.' : S.level.intro;
    $('introPics').innerHTML = introPics(S.level);
    if (S.ghost && i === 0) { tip('Drag from the red pin to the other red pin', 6); return; } // the hand shows it, no card
    show($('intro'), true); drawForeman();
    if (upright && V.s < 0.75 && window.PHONE && PHONE.is) tip('Zoom in with two fingers', 6);
  }
  function introPics(lv) {
    var kinds = { a: 0, c: 0, b: 0 }, out = [];
    lv.ants.forEach(function (k) { kinds[k]++; });
    out.push('<span>🐜 × ' + lv.ants.length + '</span>');
    if (kinds.c) out.push('<span>🍞 ' + kinds.c + ' carry crumbs</span>');
    if (kinds.b) out.push('<span>🪲 beetle</span>');
    lv.materials.forEach(function (id) { out.push('<span><i style="background:' + M[id].color + (id === 'silk' ? ';outline:1px solid #8a9aa8' : '') + '"></i>' + M[id].name + '</span>'); });
    out.push('<span>⭐ ≤ ' + lv.par + ' crumbs</span>');
    return out.join('');
  }
  function storeBuild() { save.builds[S.level.id] = TT.serialize(S.build); persist(); }
  function pushUndo() { S.undo.push(TT.serialize(S.build)); if (S.undo.length > 80) S.undo.shift(); }
  function undo() {
    if (S.mode !== 'build' || !S.undo.length) return;
    var empty = !S.build.beams.length;
    S.build = TT.deserialize(S.level, S.undo.pop()); storeBuild();
    if (empty && S.build.beams.length) { LevelTime.add(S.cleared); S.cleared = 0; } // the old bridge brings its time along
    SND.erase(); refreshHud();
  }

  function startRun() {
    if (S.mode !== 'build') return;
    show($('intro'), false);
    S.sim = TT.createSim(S.level, S.build); S.debris = []; S.bubbles = []; S.doneAt = -1; S.homeCount = 0;
    LevelTime.pause(); // the ants take the time they take
    S.mode = 'run'; S.drag = null; pinch = null; V = base; SND.go(); refreshHud(); tip('');
  }
  function backToBuild() {
    LevelTime.go();
    S.sim = null; S.debris = []; S.bubbles = []; setScreen('build'); refreshHud();
  }
  function finishRun() {
    var lv = S.level, r = TT.result(S.sim), c = TT.cost(S.build), st = TT.stars(lv, r, c);
    var time = r.pass ? LevelTime.finish(st, save.stars[lv.id]) : '';
    if (st > (save.stars[lv.id] || 0)) save.stars[lv.id] = st;
    persist();
    if (window.Leaderboard) Leaderboard.poll();
    if (window.Mailbox) Mailbox.finished(); // play count: a test run ended
    $('resTitle').textContent = r.pass ? (st === 3 ? 'Perfect bridge!' : 'Bridge open!') : 'Back to the drawing board';
    $('resStars').innerHTML = '★'.repeat(st) + '<i>' + '★'.repeat(3 - st) + '</i>';
    var lines = [r.home + ' of ' + r.total + ' made it to the sugar.'];
    if (!r.pass) {
      if (r.waiting && r.home === 0) lines.push('They waited at the edge. Connect a twig road to the red pin by the nest.');
      else if (!r.beetleHome) lines.push('The beetle did not make it and is filing a complaint.');
      else lines.push('You need ' + lv.need + '. Look for the beams that turned red.');
    } else {
      if (r.home < r.total) lines.push('Get everyone across for the second star.');
      if (c > lv.par) lines.push('You spent ' + c + ' crumbs. Build it for ' + lv.par + ' or less for the third star.');
      else lines.push('Only ' + c + ' crumbs. The accountant ant is weeping with joy.');
    }
    $('resText').textContent = lines.join(' ');
    if (time) $('resText').appendChild(document.createElement('div')).textContent = time;
    var ch = S.challenge && S.challenge.level === lv.id ? S.challenge : null, rc = $('resChallenge');
    rc.className = ''; show(rc, !!ch);
    if (ch) {
      var v = TT.challengeVerdict(ch, r, c);
      if (v === 'won') { rc.textContent = '🏆 You beat your friend! ' + c + ' crumbs vs ' + ch.crumbs + '.'; rc.className = 'won'; save.duels++; S.challenge = null; persist(); history.replaceState(null, '', location.pathname + location.search); }
      else if (v === 'tie') rc.textContent = '🤝 A tie: ' + c + ' crumbs each. One crumb less wins!';
      else if (v === 'lost') rc.textContent = '🏆 Your friend did it for ' + ch.crumbs + '. You spent ' + c + '. Try cheaper!';
      else rc.textContent = '🏆 Your friend did it for ' + ch.crumbs + ' crumbs. Keep going!';
    }
    show($('resShare'), r.pass);
    $('resShare').textContent = '📨 Challenge a friend';
    S.lastRun = { r: r, c: c, st: st };
    var hasNext = S.li + 1 < TT.LEVELS.length;
    $('resNext').disabled = !(r.pass || unlocked(S.li + 1)) || !hasNext;
    $('resNext').textContent = hasNext ? 'Next job' : 'All jobs done!';
    if (r.pass) SND.win(); else SND.lose();
    S.mode = 'result'; show($('result'), true);
  }

  /* ---------- the loop ---------- */
  var last = 0;
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; S.t += dt;
    if (tipTimer > 0) { tipTimer -= dt; if (tipTimer <= 0) $('tip').textContent = ''; }
    if (S.sim && (S.mode === 'run' || S.mode === 'result')) tickSim(dt);
    draw();
    requestAnimationFrame(frame);
  }
  var simAcc = 0;
  function tickSim(dt) {
    var sim = S.sim;
    simAcc += dt * (S.fast ? 3 : 1);
    var steps = 0;
    while (simAcc >= TT.DT && steps < 8) {
      simAcc -= TT.DT; steps++;
      if (!sim.done) { TT.step(sim, TT.DT); handleEvents(); }
    }
    // debris and bubbles always move
    S.debris.forEach(function (d) { d.vy += 500 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.rot += d.vr * dt; d.age += dt; });
    S.debris = S.debris.filter(function (d) { return d.y < H + 60; });
    S.bubbles.forEach(function (b) { b.life -= dt; }); S.bubbles = S.bubbles.filter(function (b) { return b.life > 0; });
    var peak = 0; sim.beams.forEach(function (b) { if (!b.broken && b.stress > peak) peak = b.stress; });
    if (peak > 0.8 && !sim.done) SND.creak((peak - 0.8) / 0.2);
    if (S.mode === 'run') {
      sim.ants.forEach(function (a) {
        if (a.state === 'beam') quip('cross', a, 0.0008);
        else if (a.state === 'wait' && a.waited > 0.6) quip('wait', a, 0.01);
      });
      if (sim.done && S.doneAt < 0) S.doneAt = S.t;
      if (S.doneAt >= 0 && S.t - S.doneAt > 1.0) finishRun();
      refreshHud();
    }
    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 20);
  }
  function handleEvents() {
    var sim = S.sim;
    sim.events.forEach(function (e) {
      if (e.type === 'snap') {
        var b = sim.beams[e.beam], p = sim.nodes[b.a], q = sim.nodes[b.b];
        var half = Math.hypot(q.x - p.x, q.y - p.y) / 2, ang = Math.atan2(q.y - p.y, q.x - p.x);
        [0.25, 0.75].forEach(function (t, k) {
          S.debris.push({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t, len: half, mat: b.mat, rot: ang, vr: (k ? 1 : -1) * (2 + Math.random() * 3), vx: (k ? 30 : -30), vy: -60, age: 0 });
        });
        SND.snap(); S.shake = 6;
      } else if (e.type === 'fall') {
        var a = sim.ants[e.ant]; SND.wheee(); quip(e.why === 'steep' ? 'steep' : 'fall', a, 0.7);
      } else if (e.type === 'home') {
        SND.home(S.homeCount++); quip('home', sim.ants[e.ant], 0.25);
      }
    });
    sim.events.length = 0;
  }

  // The title: the ants' own bridge, with a parade that never ends.
  function drawTitle() {
    var lv = TITLE_JOB, end = ends(lv), L = lv.left.x, R = lv.right.x, y = lv.left.y, n = 4, step = (R - L) / n, i, x;
    drawBackground(lv);
    for (i = 0; i < n; i++) {
      x = L + i * step;
      drawBeam(ctx, x, y, x + step, y, 'twig');
      drawBeam(ctx, x, y, x + step / 2, y + 62, 'twig'); drawBeam(ctx, x + step / 2, y + 62, x + step, y, 'twig');
      if (i) drawBeam(ctx, x - step / 2, y + 62, x + step / 2, y + 62, 'twig');
    }
    for (i = 0; i < n; i++) { x = L + i * step; if (i) drawJoint(ctx, x, y); drawJoint(ctx, x + step / 2, y + 62); }
    drawPin(ctx, L, y, 'start'); drawPin(ctx, R, y, 'end');
    var from = end.nest, road = end.goal - 24 - from, ants = 8;
    for (i = 0; i < ants; i++) drawAnt(ctx, from + (S.t * 42 + i * road / ants) % road, y - 2, 0, i === 5 ? 'b' : i % 3 === 2 ? 'c' : i === 0 ? 'hat' : 'a', S.t * 18 + i, 2.1);
  }

  function draw() {
    ctx.setTransform(pxr * V.s, 0, 0, pxr * V.s, V.x * pxr, V.y * pxr);
    if (!S.level) { drawTitle(); return; }
    ctx.save();
    if (S.shake > 0 && !VBSettings.calm()) ctx.translate((Math.random() - 0.5) * S.shake, (Math.random() - 0.5) * S.shake);
    drawBackground(S.level);
    if (S.mode === 'build') drawBuild(ctx); else if (S.sim) drawSim(ctx);
    ctx.restore();
    if (S.mode === 'build' && S.drag && S.drag.touch && S.drag.check) drawLoupe();
    if (S.mode === 'build' && S.drag && S.drag.check) drawDragLabel(); // after the magnifier, so it does not cover the beam in there
  }

  function drawDragLabel() {
    var d = S.drag, chk = d.check, text = Math.round(chk.len) + ' px  ' + Math.max(0, Math.round(chk.cost)) + ' crumbs';
    label(ctx, (d.ax + chk.b.x) / 2, (d.ay + chk.b.y) / 2 - 14 / V.s, text, chk.ok ? '#2f2a22' : '#b3261e');
  }

  /* A round magnifier in the top corner away from the finger, showing the beam's end. */
  var loupe = document.createElement('canvas');
  function drawLoupe() {
    var d = S.drag, ex = d.check.b.x * V.s + V.x, ey = d.check.b.y * V.s + V.y;   // in stage pixels
    var R = upright ? 62 : 78, zoom = 2.2, half = R / zoom;
    var left = d.fx > SW / 2;
    var cx = left ? R + 14 : SW - R - 14, cy = R + (upright ? BAR_TOP + 6 : 64);
    var sz = Math.round(R * 2 * pxr);
    if (loupe.width !== sz) { loupe.width = sz; loupe.height = sz; }
    var lc = loupe.getContext('2d');
    lc.setTransform(1, 0, 0, 1, 0, 0);
    lc.clearRect(0, 0, sz, sz);
    lc.fillStyle = '#e9dcc0'; lc.fillRect(0, 0, sz, sz);
    lc.drawImage(canvas, (ex - half) * pxr, (ey - half) * pxr, half * 2 * pxr, half * 2 * pxr, 0, 0, sz, sz);
    ctx.save(); ctx.setTransform(pxr, 0, 0, pxr, 0, 0);
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.closePath();
    ctx.fillStyle = '#e9dcc0'; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.drawImage(loupe, cx - R, cy - R, R * 2, R * 2);
    ctx.restore();
    ctx.lineWidth = 4; ctx.strokeStyle = '#6d5434'; ctx.stroke();
    ctx.strokeStyle = d.check.ok ? 'rgba(40,110,40,.9)' : 'rgba(200,40,30,.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx - 12, cy); ctx.lineTo(cx + 12, cy); ctx.moveTo(cx, cy - 12); ctx.lineTo(cx, cy + 12); ctx.stroke();
    ctx.restore();
  }

  /* ---------- input ---------- */
  function stagePos(e) {
    var r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * SW, y: (e.clientY - r.top) / r.height * SH };
  }
  function worldPos(e) {
    var q = stagePos(e), x = (q.x - V.x) / V.s, y = (q.y - V.y) / V.s;
    return { rx: x, ry: y, sx: q.x, x: TT.snap(x), y: TT.snap(y) };
  }
  /* Two fingers zoom in and move the picture while building. */
  var fingers = {}, erasedAt = 0;
  function twoFingers() {
    var k = Object.keys(fingers); if (k.length !== 2) return null;
    var a = fingers[k[0]], b = fingers[k[1]];
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)) };
  }
  function startPinch() {
    var t = twoFingers(); if (!t) return;
    S.drag = null;
    if (performance.now() - erasedAt < 300) undo(); // the first finger was not meant to erase
    pinch = { d: t.d, s: V.s, wx: (t.x - V.x) / V.s, wy: (t.y - V.y) / V.s };
  }
  function movePinch() {
    var t = twoFingers(); if (!t) return;
    var s = clamp(pinch.s * t.d / pinch.d, base.s, base.s * 3), e = edges(base);
    V = { s: s, x: clamp(t.x - pinch.wx * s, SW - e.x1 * s, -e.x0 * s), y: clamp(t.y - pinch.wy * s, SH - e.y1 * s, -e.y0 * s) };
  }
  function liftFinger(e) {
    delete fingers[e.pointerId];
    if (pinch) { pinch = null; if (V.s < base.s * 1.02) V = base; }
  }
  // the grid point the drag should end on: snapped, and pulled back inside the material's reach
  function dragTarget(ax, ay, px, py) {
    var m = M[S.mat], dx = px - ax, dy = py - ay, d = Math.hypot(dx, dy);
    if (d <= m.maxLen) return { x: TT.snap(px), y: TT.snap(py) };
    for (var L = m.maxLen; L > 0; L -= 2) {
      var tx = TT.snap(ax + dx / d * L), ty = TT.snap(ay + dy / d * L);
      if (Math.hypot(tx - ax, ty - ay) <= m.maxLen + 0.5) return { x: tx, y: ty };
    }
    return { x: ax, y: ay };
  }
  function nearestNode(px, py) {
    var best = -1, bd = grabRadius();
    S.build.nodes.forEach(function (n, i) { var d = Math.hypot(n.x - px, n.y - py); if (d < bd) { bd = d; best = i; } });
    return best;
  }
  function eraseAt(p) {
    var hi = TT.beamAt(S.build, p.rx, p.ry, beamRadius());
    if (hi < 0) return false;
    pushUndo(); TT.removeBeam(S.build, hi); storeBuild(); SND.erase(); refreshHud();
    return true;
  }
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  // A quick drag is not a flick or a scroll. Without this Chrome swallows the next tap on a button.
  canvas.addEventListener('touchstart', function (e) { e.preventDefault(); }, { passive: false });
  canvas.addEventListener('pointerdown', function (e) {
    SND.unlock();
    touchMode = e.pointerType === 'touch' || e.pointerType === 'pen';
    if (S.mode !== 'build') return;
    show($('intro'), false);
    if (e.isPrimary) fingers = {};
    if (e.pointerType === 'touch') { fingers[e.pointerId] = stagePos(e); if (!e.isPrimary) { startPinch(); return; } }
    var p = worldPos(e);
    if (e.button === 2 || S.erase) { if (eraseAt(p)) erasedAt = performance.now(); return; }
    var ni = nearestNode(p.rx, p.ry);
    if (ni < 0) {
      // a tap on a beam (finger, no erase mode) offers to remove it
      if (touchMode && TT.beamAt(S.build, p.rx, p.ry, beamRadius()) >= 0) { tip('To remove a beam, tap ✖ Erase, then the beam.'); return; }
      tip('Start a beam on a red pin or a joint.'); SND.bad(); return;
    }
    var n = S.build.nodes[ni];
    if (S.ghost) {
      var nb = TT.nextBlueprint(S.level.id, S.build);
      if (nb && nb.ax === n.x && nb.ay === n.y && nb.mat !== S.mat) { S.mat = nb.mat; refreshHud(); tip(M[nb.mat].name + ' picked for you', 2); }
    }
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* synthetic events */ }
    S.drag = { ax: n.x, ay: n.y, touch: touchMode, fx: p.sx };
    updateDrag(p);
  });
  function updateDrag(p) {
    var d = S.drag, t = dragTarget(d.ax, d.ay, p.rx, p.ry);
    d.check = TT.checkBeam(S.build, S.level, d.ax, d.ay, t.x, t.y, S.mat);
  }
  canvas.addEventListener('pointermove', function (e) {
    if (fingers[e.pointerId]) fingers[e.pointerId] = stagePos(e);
    if (pinch) { movePinch(); return; }
    var p = worldPos(e); S.hover = e.pointerType === 'touch' ? null : p;
    if (S.drag) S.drag.fx = p.sx;
    if (S.drag) updateDrag(p);
    if (S.mode === 'build' && e.buttons === 2) eraseAt(p);
  });
  canvas.addEventListener('pointerleave', function () { S.hover = null; });
  canvas.addEventListener('pointercancel', function (e) { liftFinger(e); S.drag = null; });
  canvas.addEventListener('pointerup', function (e) {
    liftFinger(e);
    if (!S.drag) return;
    var d = S.drag, chk = d.check; S.drag = null;
    if (!chk) return;
    if (chk.ok) {
      pushUndo();
      TT.addBeam(S.build, S.level, d.ax, d.ay, chk.b.x, chk.b.y, S.mat);
      storeBuild(); SND.place(S.mat); refreshHud();
      if (S.ghost && !TT.nextBlueprint(S.level.id, S.build)) tip('Bridge done! Press Go!', 4);
    } else if (chk.reason) { tip(chk.reason); SND.bad(); }
  });

  window.addEventListener('keydown', function (e) {
    SND.unlock();
    var k = e.key.toLowerCase();
    if (k === 'm') { SND.toggle(); refreshMute(); return; }
    if (S.mode === 'build') {
      if (k >= '1' && k <= '3') pickMat(S.level.materials[+k - 1]);
      else if (k === 'e') { S.erase = !S.erase; refreshHud(); }
      else if ((k === 'z' && (e.ctrlKey || e.metaKey)) || k === 'u') { e.preventDefault(); undo(); }
      else if (k === ' ' || k === 'enter') { e.preventDefault(); startRun(); }
      else if (k === 'escape') openLevels();
    } else if (S.mode === 'run') {
      if (k === ' ' || k === 'escape') { e.preventDefault(); backToBuild(); }
      else if (k === 'f') { S.fast = !S.fast; refreshHud(); }
    } else if (S.mode === 'result') {
      if (k === ' ' || k === 'escape') { e.preventDefault(); backToBuild(); }
      else if (k === 'enter' && !$('resNext').disabled) $('resNext').click();
    } else if (S.mode === 'title' && (k === ' ' || k === 'enter')) $('playBtn').click();
  });

  /* ---------- buttons ---------- */
  $('playBtn').addEventListener('click', function () {
    SND.unlock();
    if (S.challenge) openLevel(S.challenge.li);
    else if (newPlayer()) openLevel(0);
    else openLevels();
  });
  $('backTitle').addEventListener('click', function () { S.level = null; fitView(); setScreen('title'); });
  $('menuBtn').addEventListener('click', function () { S.sim = null; openLevels(); });
  $('eraseBtn').addEventListener('click', function () { S.erase = !S.erase; refreshHud(); if (S.erase) tip(window.PHONE && PHONE.is ? 'Tap a beam to remove it.' : 'Click a beam to remove it. Right-click works too.'); });
  $('undoBtn').addEventListener('click', undo);
  $('clearBtn').addEventListener('click', function () { if (!S.build.beams.length) return; pushUndo(); S.cleared += LevelTime.secs(); LevelTime.start(S.level.id); S.build = TT.newBuild(S.level); storeBuild(); SND.erase(); refreshHud(); tip('Cleared. Undo brings it back.'); });
  $('goBtn').addEventListener('click', startRun);
  $('editBtn').addEventListener('click', backToBuild);
  $('fastBtn').addEventListener('click', function () { S.fast = !S.fast; refreshHud(); });
  $('introOk').addEventListener('click', function () { show($('intro'), false); });
  $('resEdit').addEventListener('click', backToBuild);
  $('resShare').addEventListener('click', function () {
    var L = S.lastRun; if (!L) return;
    var url = location.origin + location.pathname;
    var text = TT.shareText(S.level, S.li, L.r, L.c, L.st, url), btn = this;
    function copied() { btn.textContent = '✅ Link copied, send it to a friend!'; }
    if (navigator.share) navigator.share({ text: text }).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(text).then(copied, function () { window.prompt('Copy this', text); });
    else window.prompt('Copy this', text);
  });
  $('resNext').addEventListener('click', function () { if (S.li + 1 < TT.LEVELS.length) openLevel(S.li + 1); });
  Array.prototype.forEach.call(document.querySelectorAll('.muteBtn'), function (b) { b.addEventListener('click', function () { SND.unlock(); SND.toggle(); refreshMute(); }); });

  function titleChallenge() {
    if (S.challenge) { var cl = $('challengeIn'); cl.textContent = '🏆 A friend built ' + TT.LEVELS[S.challenge.li].name + ' for ' + S.challenge.crumbs + ' crumbs. Can you beat it?'; show(cl, true); $('playBtn').textContent = 'Take the challenge'; }
  }

  resize(); refreshMute(); titleChallenge();
  requestAnimationFrame(frame);
  window.__tinyTruss = { S: S, view: function () { return V; }, openLevel: openLevel, startRun: startRun, save: save }; // for automated checks
})();
