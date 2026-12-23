/* Ice Road: screens, drawing, input and the season animation. Rules live in rules.js. */
(function () {
  'use strict';
  var R = window.IceRoad, W = R.W, H = R.H, G = R.GRID, WATER = R.WATER;
  var $ = function (id) { return document.getElementById(id); };
  var SAVE_KEY = 'iceroad.v1';
  var GAME = 'iceroad';
  var URL_HOME = 'https://kallejandersson.github.io/iceroad/';

  /* ---------- save ---------- */
  var save = (function () {
    try { var s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && s.stars) return Object.assign(R.freshSave(), s); } catch (e) { /* fresh */ }
    return R.freshSave();
  })();
  function store() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* private mode */ } }

  /* ---------- blueprints: dotted ghost beams + a hand on the first lakes, until passed ---------- */
  var BLUEPRINTS = {
    creek: [[288, 192, 352, 192, 'plank']],
    bay: [[256, 192, 320, 192, 'plank'], [320, 192, 384, 192, 'plank'], [256, 224, 320, 192, 'pole'], [384, 224, 320, 192, 'pole']]
  };

  /* ---------- state ---------- */
  var cur = null;           // { lake, index, dailyKey, build, mat, erase, undo, peek, sel }
  var mode = 'title';
  var run = null;           // the season animation
  var view = $('view'), ctx = view.getContext('2d');
  var scale = 1, dpr = 1;
  var drag = null, hover = null;
  var tipTimer = 0;

  /* ---------- layout ---------- */
  // The camera frames the part of the world that matters for this lake, so a phone held
  // upright still gets big pins. cam = { x, y, w, h } in world px.
  var cam = { x: 0, y: 0, w: W, h: H };
  function lakeBox(lake) {
    var xs = [lake.left.x, lake.right.x], ys = [lake.left.y, lake.right.y, WATER];
    R.pinsOf(lake).forEach(function (p) { xs.push(p.x); ys.push(p.y); });
    var x0 = Math.max(0, Math.min.apply(null, xs) - 80), x1 = Math.min(W, Math.max.apply(null, xs) + 80);
    var y0 = Math.max(0, Math.min.apply(null, ys) - 110), y1 = Math.min(H, WATER + 70);
    return { x0: x0, x1: x1, y0: y0, y1: y1 };
  }
  function resize() {
    var box = $('play').getBoundingClientRect();
    var w = Math.max(100, box.width - 8), h = Math.max(60, box.height - 8);
    var lb = cur ? lakeBox(cur.lake) : { x0: 0, x1: W, y0: 0, y1: H };
    scale = Math.min(w / (lb.x1 - lb.x0), h / (lb.y1 - lb.y0));
    var vw = Math.min(W, w / scale), vh = Math.min(H, h / scale);
    var cx = (lb.x0 + lb.x1) / 2, cy = (lb.y0 + lb.y1) / 2;
    cam = { x: Math.max(0, Math.min(W - vw, cx - vw / 2)), y: Math.max(0, Math.min(H - vh, cy - vh / 2)), w: vw, h: vh };
    dpr = Math.min(2.5, window.devicePixelRatio || 1);
    view.style.width = Math.round(vw * scale) + 'px';
    view.style.height = Math.round(vh * scale) + 'px';
    view.width = Math.round(vw * scale * dpr);
    view.height = Math.round(vh * scale * dpr);
  }
  function camTransform(c) { c.setTransform(scale * dpr, 0, 0, scale * dpr, -cam.x * scale * dpr, -cam.y * scale * dpr); }
  window.addEventListener('resize', function () { resize(); });

  /* ---------- drawing ---------- */
  var SKY = [['#c9def2', '#f4f8fc'], ['#b7dbf5', '#fbf3e3'], ['#93cdf0', '#e8f6ee']];
  function drawScene(c, lake, o) {
    o = o || {};
    var season = o.season || 0, melt = o.melt == null ? 1 : o.melt, t = o.time || 0;
    var g = c.createLinearGradient(0, 0, 0, WATER);
    g.addColorStop(0, SKY[season][0]); g.addColorStop(1, SKY[season][1]);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // far hills
    c.fillStyle = season === 2 ? '#9cc5a1' : '#dbe8f3';
    c.beginPath(); c.moveTo(0, 170);
    for (var x = 0; x <= W; x += 40) c.lineTo(x, 150 + Math.sin(x * 0.013 + 1) * 22 + Math.sin(x * 0.041) * 8);
    c.lineTo(W, WATER); c.lineTo(0, WATER); c.fill();
    if (season < 2) { // snow flakes
      c.fillStyle = 'rgba(255,255,255,.8)';
      for (var i = 0; i < (season === 0 ? 40 : 12); i++) {
        var fx = (i * 97 + t * 14 * (1 + i % 3)) % W, fy = (i * 61 + t * 22 * (1 + i % 2)) % WATER;
        c.beginPath(); c.arc(fx, fy, 1.2 + (i % 3) * 0.6, 0, 7); c.fill();
      }
    }
    // water
    var wg = c.createLinearGradient(0, WATER, 0, H);
    wg.addColorStop(0, season === 2 ? '#4f9bd6' : '#5d8fbf'); wg.addColorStop(1, '#1d4a77');
    c.fillStyle = wg; c.fillRect(0, WATER, W, H - WATER);
    c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 1.5;
    for (var k = 0; k < 6; k++) {
      var wy = WATER + 14 + k * 20, off = (t * 12 + k * 37) % 60;
      c.beginPath();
      for (x = -60 + off; x < W; x += 60) { c.moveTo(x, wy); c.quadraticCurveTo(x + 15, wy - 4, x + 30, wy); }
      c.stroke();
    }
    // ice
    drawIce(c, lake, season, melt);
    // trees behind the shore
    (lake.trees || []).forEach(function (tx) { drawTree(c, tx, lake, season); });
    // shores and rocks
    var sol = R.solidsOf(lake);
    sol.forEach(function (poly, i) {
      c.fillStyle = i < 2 ? '#7a6a58' : '#8d99ae';
      c.beginPath(); poly.forEach(function (p, j) { if (j) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); c.fill();
      if (i < 2) {
        // top cap: snow or grass
        var top = poly[0][1];
        c.fillStyle = season === 2 ? '#6fae4a' : season === 1 ? '#e9f0f2' : '#ffffff';
        var x0 = i === 0 ? 0 : poly[0][0], x1 = i === 0 ? poly[1][0] : W;
        c.fillRect(x0, top - 2, x1 - x0, 9);
        if (season === 1) { c.fillStyle = '#8aa36a'; for (var q = x0 + 6; q < x1; q += 26) c.fillRect(q, top + 2, 10, 4); }
        // stripes
        c.fillStyle = 'rgba(0,0,0,.12)';
        for (var yy = top + 22; yy < H; yy += 22) c.fillRect(x0, yy, x1 - x0, 3);
      } else {
        c.fillStyle = season === 2 ? 'rgba(255,255,255,.15)' : 'rgba(255,255,255,.9)';
        c.beginPath(); c.ellipse(poly[2][0], poly[2][1] + 3, 18, 5, 0, 0, 7); c.fill();
      }
    });
    if (o.grid) {
      c.fillStyle = 'rgba(40,70,100,.22)';
      for (x = 0; x <= W; x += G) for (var y = 0; y <= WATER; y += G) { c.beginPath(); c.arc(x, y, 1.3, 0, 7); c.fill(); }
    }
  }
  function drawIce(c, lake, season, melt) {
    (lake.ice || []).forEach(function (s) {
      var now = R.SEASONS[season].ice[s.thick ? 'thick' : 'thin'];
      var before = season > 0 ? R.SEASONS[season - 1].ice[s.thick ? 'thick' : 'thin'] : now;
      var a = now > 0 ? 1 : before > 0 ? 1 - melt : 0;
      if (a <= 0.01) return;
      var h = s.thick ? (now > 0.6 || (now === 0 && before > 0.6) ? 9 : 6) : 5;
      c.globalAlpha = a;
      c.fillStyle = s.thick ? '#f6fbff' : 'rgba(184,222,245,.95)';
      c.fillRect(s.from, WATER - 1, s.to - s.from, h);
      c.fillStyle = s.thick ? '#cfe4f3' : '#8fc3e4';
      c.fillRect(s.from, WATER - 1 + h, s.to - s.from, 2);
      if (season === 1 && now > 0) { // cracks in the thaw
        c.strokeStyle = 'rgba(80,130,170,.6)'; c.lineWidth = 1;
        for (var x = s.from + 10; x < s.to; x += 23) { c.beginPath(); c.moveTo(x, WATER); c.lineTo(x + 5, WATER + 4); c.lineTo(x + 2, WATER + h); c.stroke(); }
      }
      c.globalAlpha = 1;
    });
  }
  function drawTree(c, tx, lake, season) {
    var base = tx < W / 2 ? lake.left.y : lake.right.y, top = 64;
    c.fillStyle = '#5b3d22'; c.fillRect(tx - 4, top, 8, base - top);
    for (var i = 0; i < 4; i++) {
      var y = top + 6 + i * 26, w = 18 + i * 8;
      c.fillStyle = season === 2 ? '#2f6b3a' : '#2c5a3c';
      c.beginPath(); c.moveTo(tx, y - 18); c.lineTo(tx - w, y + 16); c.lineTo(tx + w, y + 16); c.closePath(); c.fill();
      if (season < 2) { c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.moveTo(tx, y - 18); c.lineTo(tx - w * 0.5, y); c.lineTo(tx + w * 0.5, y); c.closePath(); c.fill(); }
    }
  }
  var MAT_STYLE = {
    plank: { w: 7, out: '#4a2f14', col: '#a8713b' },
    pole: { w: 4, out: '#5a4524', col: '#d8b77a' },
    cable: { w: 2.2, out: null, col: '#3b4452' }
  };
  function heat(u) {
    if (u <= 0.5) return null;
    var k = Math.min(1, (u - 0.5) / 0.5);
    return 'rgba(' + 255 + ',' + Math.round(200 - 170 * k) + ',' + 30 + ',' + (0.45 + 0.5 * k) + ')';
  }
  // positions of nodes, with sag drawn bigger so you can see it
  function nodePos(build, frame) {
    return build.nodes.map(function (n, i) {
      if (!frame) return { x: n.x, y: n.y };
      var ux = frame.ux[i] * 260, uy = frame.uy[i] * 260, m = Math.hypot(ux, uy);
      if (m > 9) { ux *= 9 / m; uy *= 9 / m; }
      return { x: n.x + ux, y: n.y + uy };
    });
  }
  function drawBuild(c, build, o) {
    o = o || {};
    var pos = o.pos || nodePos(build, o.frame), f = o.frame;
    var order = ['cable', 'pole', 'plank'];
    order.forEach(function (mat) {
      build.beams.forEach(function (b, i) {
        if (b.mat !== mat) return;
        if (f && f.broken[i]) return;
        var a = pos[b.a], e = pos[b.b];
        if (f && f.hanging[i]) {
          // hangs from whichever end is still held
          var held = (f.gone[b.a] || !build.nodes[b.a].pin) && build.nodes[b.b].pin && !f.gone[b.b] ? b.b : b.a;
          var other = held === b.a ? b.b : b.a, L = R.beamLength(build, b);
          if (o.hangFree !== false) { a = pos[held]; e = { x: pos[held].x + 2, y: pos[held].y + L }; pos[other] = e; }
        }
        var st = MAT_STYLE[b.mat];
        c.lineCap = 'round';
        if (st.out) { c.strokeStyle = st.out; c.lineWidth = st.w + 2.5; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(e.x, e.y); c.stroke(); }
        c.strokeStyle = st.col; c.lineWidth = st.w; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(e.x, e.y); c.stroke();
        if (b.mat === 'plank') { c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(a.x, a.y - 1.5); c.lineTo(e.x, e.y - 1.5); c.stroke(); }
        if (f && f.use[i] > 0.5) { c.strokeStyle = heat(f.use[i]); c.lineWidth = st.w + 1; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(e.x, e.y); c.stroke(); }
        if (o.highlight === i) { c.strokeStyle = 'rgba(231,76,60,.85)'; c.lineWidth = st.w + 5; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(e.x, e.y); c.stroke(); }
      });
    });
    // joints and pins
    build.nodes.forEach(function (n, i) {
      var p = pos[i];
      if (!n.pin) {
        c.fillStyle = '#f1f7fc'; c.strokeStyle = '#2b3d50'; c.lineWidth = 1.5;
        c.beginPath(); c.arc(p.x, p.y, 3.6, 0, 7); c.fill(); c.stroke();
      }
      if (o.sel === i) { c.strokeStyle = '#ffb703'; c.lineWidth = 3; c.beginPath(); c.arc(p.x, p.y, 10, 0, 7); c.stroke(); }
    });
  }
  function drawPins(c, build, season, o) {
    o = o || {};
    build.nodes.forEach(function (n, i) {
      if (!n.pin) return;
      var gone = o.frame ? o.frame.gone[i] : n.kind === 'ice' && R.capacity(n, season) <= 0;
      var x = n.x, y = n.y;
      if (n.kind === 'ice') {
        if (gone) {
          if (o.ghosts) { c.strokeStyle = 'rgba(30,60,90,.45)'; c.setLineDash([2, 2]); c.lineWidth = 1.4; c.beginPath(); c.arc(x, y, 4.5, 0, 7); c.stroke(); c.setLineDash([]); }
          return;
        }
        var weak = R.capacity(n, season) < R.ICE_CAP * 0.6;
        c.fillStyle = n.thick ? '#ffffff' : '#aad7f3';
        c.strokeStyle = '#2c6e9e'; c.lineWidth = 1.6;
        c.beginPath(); c.moveTo(x, y - 6); c.lineTo(x + 5, y); c.lineTo(x, y + 6); c.lineTo(x - 5, y); c.closePath(); c.fill(); c.stroke();
        if (weak) { c.strokeStyle = '#2c6e9e'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - 2, y - 3); c.lineTo(x + 1, y); c.lineTo(x - 1, y + 3); c.stroke(); }
        if (o.frame && o.frame.pinUse[i] > 0.4) {
          c.strokeStyle = heat(o.frame.pinUse[i] / Math.max(0.01, R.capacity(n, season) / R.ICE_CAP) / 2 + 0.5) || 'transparent';
          c.lineWidth = 2; c.beginPath(); c.arc(x, y, 8, 0, 7); c.stroke();
        }
        return;
      }
      if (n.kind === 'start' || n.kind === 'end') {
        c.fillStyle = '#2a9d8f'; c.strokeStyle = '#fff'; c.lineWidth = 2;
        c.beginPath(); c.arc(x, y, 5.5, 0, 7); c.fill(); c.stroke();
        return;
      }
      c.fillStyle = '#e63946'; c.strokeStyle = '#fff'; c.lineWidth = 2;
      c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); c.stroke();
    });
  }
  function emoji(c, ch, x, y, size, flip, ang) {
    c.save(); c.translate(x, y); if (ang) c.rotate(ang); if (flip) c.scale(-1, 1);
    c.font = size + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    c.fillStyle = '#000';
    c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText(ch, 0, 0); c.restore();
  }
  // where along a road (list of {from,to,len,at}) distance d is, using drawn positions
  function roadPoint(path, pos, d, lake) {
    var total = path.length ? path[path.length - 1].at + path[path.length - 1].len : 0;
    if (d <= 0) return { x: lake.left.x + d, y: lake.left.y, ang: 0 };
    if (d >= total) return { x: lake.right.x + (d - total), y: lake.right.y, ang: 0 };
    for (var k = 0; k < path.length; k++) {
      var p = path[k];
      if (d <= p.at + p.len + 1e-6) {
        var t = (d - p.at) / p.len, a = pos[p.from], b = pos[p.to];
        return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, ang: Math.atan2(b.y - a.y, b.x - a.x) };
      }
    }
    return { x: lake.right.x, y: lake.right.y, ang: 0 };
  }
  var VEH_SIZE = { truck: 40, bus: 40, sled: 32, walker: 26, moose: 34, bike: 26 };
  function drawVehicle(c, vid, p) {
    var v = R.VEHICLES[vid];
    emoji(c, v.icon, p.x, p.y - 3, VEH_SIZE[vid] || 30, true, p.ang);
  }

  /* ---------- the build screen ---------- */
  function blueprint() {
    if (!cur || cur.lake.daily) return null;
    var bp = BLUEPRINTS[cur.lake.id];
    if (!bp || (save.stars[cur.lake.id] || 0) > 0) return null;
    return bp.filter(function (s) {
      var a = R.findNode(cur.build, s[0], s[1]), b = R.findNode(cur.build, s[2], s[3]);
      return !(a >= 0 && b >= 0 && cur.build.beams.some(function (bb) { return (bb.a === a && bb.b === b) || (bb.a === b && bb.b === a); }));
    });
  }
  function drawBuildScreen(now) {
    var c = ctx, lake = cur.lake, t = now / 1000;
    camTransform(c);
    drawScene(c, lake, { season: cur.peek, grid: true, time: t });
    // the vehicle waiting on the left shore
    var v = lake.loads[cur.peek];
    drawVehicle(c, v[0], { x: Math.max(26, lake.left.x - 34), y: lake.left.y, ang: 0 });
    c.fillStyle = 'rgba(16,33,58,.75)'; c.font = 'bold 11px sans-serif'; c.textAlign = 'center';
    c.fillText(v[1] + ' kg', Math.max(26, lake.left.x - 34), lake.left.y + 22);
    // blueprint ghosts + hand
    var bp = blueprint();
    if (bp && bp.length) {
      c.setLineDash([5, 6]); c.lineCap = 'round';
      bp.forEach(function (s) { c.strokeStyle = 'rgba(42,157,143,.75)'; c.lineWidth = s[4] === 'plank' ? 6 : 3.5; c.beginPath(); c.moveTo(s[0], s[1]); c.lineTo(s[2], s[3]); c.stroke(); });
      c.setLineDash([]);
      if (!drag) {
        var s0 = bp[0], k = (t % 1.8) / 1.4; k = Math.min(1, k);
        var hx = s0[0] + (s0[2] - s0[0]) * k, hy = s0[1] + (s0[3] - s0[1]) * k;
        emoji(c, '👆', hx + 6, hy + 30, 30, false, 0);
      }
    }
    var hl = -1;
    if (cur.erase && hover) hl = R.beamAt(cur.build, hover.x, hover.y, 14 / scale);
    drawBuild(c, cur.build, { sel: cur.sel, highlight: hl });
    drawPins(c, cur.build, cur.peek, { ghosts: true });
    // the beam being drawn
    if (drag && drag.end) {
      var a = cur.build.nodes[drag.from], e = drag.end, chk = drag.check;
      var st = MAT_STYLE[cur.mat];
      c.strokeStyle = chk && chk.ok ? 'rgba(42,157,143,.9)' : 'rgba(230,57,70,.85)';
      c.lineWidth = st.w + 2; c.lineCap = 'round';
      c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(e.x, e.y); c.stroke();
      c.fillStyle = '#fff'; c.strokeStyle = '#12263f'; c.lineWidth = 2;
      c.beginPath(); c.arc(e.x, e.y, 6, 0, 7); c.fill(); c.stroke();
      if (chk) {
        var label = chk.ok ? '🪙 ' + Math.round(chk.cost) : '';
        if (label) { c.font = 'bold 13px sans-serif'; c.fillStyle = '#12263f'; c.textAlign = 'center'; c.fillText(label, (a.x + e.x) / 2, (a.y + e.y) / 2 - 10); }
      }
      // reach circle
      c.strokeStyle = 'rgba(16,33,58,.18)'; c.lineWidth = 1; c.setLineDash([3, 5]);
      c.beginPath(); c.arc(a.x, a.y, R.MATERIALS[cur.mat].maxLen, 0, 7); c.stroke(); c.setLineDash([]);
    }
  }

  /* ---------- input ---------- */
  function toWorld(e) {
    var r = view.getBoundingClientRect();
    return { x: cam.x + (e.clientX - r.left) / r.width * cam.w, y: cam.y + (e.clientY - r.top) / r.height * cam.h };
  }
  function nodeNear(p, rad) {
    var best = -1, bd = rad;
    cur.build.nodes.forEach(function (n, i) {
      if (n.kind === 'ice' && R.capacity(n, 0) <= 0) return;
      var d = R.dist(n.x, n.y, p.x, p.y);
      if (d < bd) { bd = d; best = i; }
    });
    return best;
  }
  // the grid point within reach that is closest to the finger
  function bestEnd(from, p) {
    var a = cur.build.nodes[from], m = R.MATERIALS[cur.mat], reach = m.maxLen;
    var near = nodeNear(p, 16 / scale);
    if (near >= 0 && near !== from && R.dist(a.x, a.y, cur.build.nodes[near].x, cur.build.nodes[near].y) <= reach + 0.5) return { x: cur.build.nodes[near].x, y: cur.build.nodes[near].y };
    var best = null, bd = Infinity;
    for (var gx = R.snap(a.x - reach); gx <= a.x + reach; gx += G) {
      for (var gy = R.snap(a.y - reach); gy <= a.y + reach; gy += G) {
        var l = R.dist(a.x, a.y, gx, gy);
        if (l > reach + 0.5 || l < G - 0.5) continue;
        var d = R.dist(gx, gy, p.x, p.y);
        if (d < bd) { bd = d; best = { x: gx, y: gy }; }
      }
    }
    return best;
  }
  function pushUndo() { cur.undo.push(R.serialize(cur.build)); if (cur.undo.length > 60) cur.undo.shift(); }
  function tryBeam(from, end) {
    var a = cur.build.nodes[from];
    var chk = R.checkBeam(cur.build, cur.lake, a.x, a.y, end.x, end.y, cur.mat);
    if (!chk.ok) { if (chk.reason) { tip(chk.reason); SFX.nope(); } return -1; }
    pushUndo();
    R.addBeam(cur.build, cur.lake, a.x, a.y, end.x, end.y, cur.mat);
    SFX.place();
    changed();
    return R.findNode(cur.build, chk.b.x, chk.b.y);
  }
  function changed() {
    if (!cur.lake.daily) { save.builds[cur.lake.id] = R.serialize(cur.build); store(); }
    else { try { localStorage.setItem('iceroad.dailyBuild', JSON.stringify({ k: cur.dailyKey, b: R.serialize(cur.build) })); } catch (e) { /* ignore */ } }
    hud();
  }
  view.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  view.addEventListener('pointerdown', function (e) {
    if (mode !== 'build') return;
    e.preventDefault();
    var p = toWorld(e);
    hover = p;
    if (e.button === 2 || cur.erase) {
      var bi = R.beamAt(cur.build, p.x, p.y, 16 / scale);
      if (bi >= 0) { pushUndo(); R.removeBeam(cur.build, bi); cur.sel = -1; SFX.erase(); changed(); }
      return;
    }
    try { view.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    var n = nodeNear(p, 24 / scale);
    if (n >= 0) drag = { from: n, start: p, moved: false, touch: e.pointerType !== 'mouse' };
    else if (cur.sel >= 0) drag = { from: cur.sel, start: p, moved: true, tap: true, touch: e.pointerType !== 'mouse' };
    else { tip('Start at a pin ● or a joint'); SFX.nope(); return; }
    drag.end = null; drag.p = p;
  });
  view.addEventListener('pointermove', function (e) {
    if (mode !== 'build') return;
    var p = toWorld(e);
    hover = p;
    if (!drag) return;
    drag.p = p;
    if (!drag.moved && R.dist(p.x, p.y, drag.start.x, drag.start.y) > 12 / scale) drag.moved = true;
    if (drag.moved) {
      drag.end = bestEnd(drag.from, p);
      var a = cur.build.nodes[drag.from];
      drag.check = drag.end ? R.checkBeam(cur.build, cur.lake, a.x, a.y, drag.end.x, drag.end.y, cur.mat) : null;
      if (drag.touch) showLoupe(e);
    }
  });
  function endDrag(e) {
    if (!drag) return;
    hideLoupe();
    var d = drag; drag = null;
    if (mode !== 'build') return;
    var p = e && e.clientX != null ? toWorld(e) : d.p;
    if (!d.moved) {
      // a tap on a node: select it, or build to it from the selected one
      if (cur.sel === d.from) cur.sel = -1;
      else if (cur.sel >= 0) { tryBeam(cur.sel, cur.build.nodes[d.from]); cur.sel = d.from; }
      else cur.sel = d.from;
      return;
    }
    var end = bestEnd(d.from, p);
    if (!end) return;
    var made = tryBeam(d.from, end);
    if (d.tap) cur.sel = made >= 0 ? made : cur.sel;
    else cur.sel = -1;
  }
  view.addEventListener('pointerup', endDrag);
  view.addEventListener('pointercancel', function () { drag = null; hideLoupe(); });
  view.addEventListener('pointerleave', function () { hover = null; });

  var loupe = $('loupe'), lctx = loupe.getContext('2d');
  function showLoupe(e) {
    var r = view.getBoundingClientRect(), pr = $('play').getBoundingClientRect();
    loupe.classList.remove('hidden');
    var px = (e.clientX - r.left) * dpr, py = (e.clientY - r.top) * dpr, zoom = 2.2, size = 120;
    var src = size / zoom * dpr;
    lctx.fillStyle = '#fff'; lctx.fillRect(0, 0, size, size);
    lctx.drawImage(view, px - src / 2, py - src / 2, src, src, 0, 0, size, size);
    lctx.strokeStyle = 'rgba(16,33,58,.6)'; lctx.lineWidth = 1;
    lctx.beginPath(); lctx.moveTo(size / 2, size / 2 - 8); lctx.lineTo(size / 2, size / 2 + 8); lctx.moveTo(size / 2 - 8, size / 2); lctx.lineTo(size / 2 + 8, size / 2); lctx.stroke();
    // keep it away from the finger
    var left = e.clientX - pr.left < pr.width / 2;
    loupe.style.left = left ? 'auto' : '8px'; loupe.style.right = left ? '8px' : 'auto';
  }
  function hideLoupe() { loupe.classList.add('hidden'); }

  document.addEventListener('keydown', function (e) {
    if (mode === 'build') {
      if (e.key === '1' || e.key === '2' || e.key === '3') { var m = cur.lake.materials[+e.key - 1]; if (m) setMat(m); }
      else if (e.key === 'e' || e.key === 'E') toggleErase();
      else if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')) { e.preventDefault(); undo(); }
      else if (e.key === ' ') { e.preventDefault(); startRun(); }
      else if (e.key === 'Escape') { cur.sel = -1; }
    } else if (mode === 'run' && e.key === ' ') { e.preventDefault(); toBuild(); }
  });

  /* ---------- HUD ---------- */
  function hud() {
    var c = R.cost(cur.build), lake = cur.lake;
    $('coins').innerHTML = '🪙 ' + c + ' <small>/ ' + lake.budget + '</small>';
    $('coins').title = '⭐⭐⭐ at ' + lake.par + ' or less, ⭐⭐ at ' + lake.good;
    $('coins').classList.toggle('over', c > lake.budget);
    $('undoBtn').disabled = !cur.undo.length;
    $('clearBtn').disabled = !cur.build.beams.length;
    $('goBtn').classList.toggle('glow', !!cur.build.beams.length && R.roadPath(cur.build) != null && !blueprintLeft());
  }
  function blueprintLeft() { var b = blueprint(); return b && b.length > 0; }
  function seasonStrip(states) {
    var box = $('seasons'); box.innerHTML = '';
    R.SEASONS.forEach(function (s, i) {
      var l = cur.lake.loads[i], v = R.VEHICLES[l[0]];
      var b = document.createElement('button');
      b.className = 'sea' + (states ? ' ' + (states[i] || '') : cur.peek === i ? ' on' : '');
      b.innerHTML = '<b>' + s.icon + '</b>' + v.icon + ' <small>' + l[1] + '</small>';
      b.title = s.name + ': ' + v.name + ', ' + l[1] + ' kg. Tap to see the ice.';
      b.addEventListener('click', function () { if (mode !== 'build') return; cur.peek = i; seasonStrip(); tip(peekTip(i)); });
      box.appendChild(b);
    });
  }
  function peekTip(i) {
    var lake = cur.lake;
    if (i === 0) return '❄️ All the ice is solid. ' + R.VEHICLES[lake.loads[0][0]].icon + ' ' + lake.loads[0][1] + ' kg';
    if (i === 1) return '🌤️ Thin ice gone, thick ice weaker. ' + R.VEHICLES[lake.loads[1][0]].icon + ' ' + lake.loads[1][1] + ' kg';
    return '🌊 No ice at all. ' + R.VEHICLES[lake.loads[2][0]].icon + ' ' + lake.loads[2][1] + ' kg';
  }
  function setMat(m) {
    cur.mat = m; cur.erase = false;
    document.querySelectorAll('.mat').forEach(function (b) { b.classList.toggle('on', b.dataset.mat === m); });
    $('eraseBtn').classList.remove('on');
  }
  function toggleErase() {
    cur.erase = !cur.erase; cur.sel = -1;
    $('eraseBtn').classList.toggle('on', cur.erase);
    document.querySelectorAll('.mat').forEach(function (b) { b.classList.toggle('on', !cur.erase && b.dataset.mat === cur.mat); });
    if (cur.erase) tip('Tap a beam to remove it');
  }
  function undo() {
    if (!cur.undo.length) return;
    cur.build = R.deserialize(Object.assign({}, cur.lake, { budget: 1e9 }), cur.undo.pop());
    cur.sel = -1; SFX.erase(); changed();
  }
  function buildMats() {
    var box = $('mats'); box.innerHTML = '';
    cur.lake.materials.forEach(function (m, i) {
      var M = R.MATERIALS[m], b = document.createElement('button');
      b.className = 'mat ' + m; b.dataset.mat = m;
      b.innerHTML = '<i style="background:' + MAT_STYLE[m].col + ';' + (MAT_STYLE[m].out ? 'box-shadow:0 0 0 1.5px ' + MAT_STYLE[m].out : '') + '"></i>' + M.name;
      b.title = M.name + (M.road ? ': the road' : M.rope ? ': only pulls, very long' : ': bracing, not a road') + ' (' + (i + 1) + ')';
      b.addEventListener('click', function () { setMat(m); tip(M.road ? '🪵 Planks are the road' : M.rope ? '🪢 Cables only pull. Hang things from them' : '🦯 Poles brace. Make triangles!'); });
      box.appendChild(b);
    });
  }
  function tip(text, ms) {
    $('tip').textContent = text;
    clearTimeout(tipTimer);
    tipTimer = setTimeout(function () { $('tip').textContent = ''; }, ms || 2600);
  }

  /* ---------- screens ---------- */
  function show(id) {
    ['title', 'lakes'].forEach(function (s) { $(s).classList.toggle('hidden', s !== id); });
    var playing = id === 'build' || id === 'run';
    $('top').classList.toggle('hidden', !playing);
    $('seasons').classList.toggle('hidden', !playing);
    $('tools').classList.toggle('hidden', id !== 'build');
    $('runBar').classList.toggle('hidden', id !== 'run');
    ['intro', 'result', 'badges'].forEach(function (c) { $(c).classList.add('hidden'); });
    mode = id;
    requestAnimationFrame(resize);
  }
  function openLake(index, dailyKey, dailySeed) {
    var lake;
    if (dailyKey) lake = R.dailyLake(dailySeed, DailyRun.number(dailyKey)) || R.LAKES[2];
    else lake = R.LAKES[index];
    cur = { lake: lake, index: index, dailyKey: dailyKey || '', mat: lake.materials[0], erase: false, undo: [], peek: 0, sel: -1 };
    var saved = '';
    if (dailyKey) { try { var d = JSON.parse(localStorage.getItem('iceroad.dailyBuild')); if (d && d.k === dailyKey) saved = d.b; } catch (e) { /* none */ } }
    else saved = save.builds[lake.id] || '';
    cur.build = saved ? R.deserialize(Object.assign({}, lake, { budget: 1e9 }), saved) : R.newBuild(lake);
    show('build');
    $('lakeName').textContent = lake.name;
    buildMats(); setMat(cur.mat); seasonStrip(); hud();
    introCard();
  }
  function seasonCards(box, states) {
    box.innerHTML = '';
    R.SEASONS.forEach(function (s, i) {
      var l = cur.lake.loads[i], v = R.VEHICLES[l[0]];
      var d = document.createElement('div');
      d.className = 'sc ' + (states ? states[i] || '' : '');
      d.innerHTML = '<b>' + s.icon + '</b><span>' + v.icon + '</span>' + l[1] + ' kg' +
        (states ? '<span>' + (states[i] === 'ok' ? '✅' : states[i] === 'bad' ? '💦' : '⬜') + '</span>' : '');
      d.title = s.name + ': ' + v.name;
      box.appendChild(d);
    });
  }
  function introCard() {
    $('introTitle').textContent = cur.lake.name;
    seasonCards($('introSeasons'));
    $('introTip').textContent = cur.lake.tip || '';
    $('intro').classList.remove('hidden');
  }
  $('introOk').addEventListener('click', function () { $('intro').classList.add('hidden'); });

  function lakesScreen() {
    show('lakes');
    $('starTotal').textContent = '⭐ ' + R.totalStars(save) + ' / ' + R.LAKES.length * 3;
    var grid = $('lakeGrid'); grid.innerHTML = '';
    R.LAKES.forEach(function (lake, i) {
      var open = R.unlocked(save, i), st = save.stars[lake.id] || 0;
      var b = document.createElement('button');
      b.className = 'lake' + (open ? '' : ' locked');
      var cv = document.createElement('canvas'); cv.width = 300; cv.height = 180;
      b.appendChild(cv);
      var name = document.createElement('b'); name.textContent = (i + 1) + '. ' + lake.name; b.appendChild(name);
      var s = document.createElement('span'); s.className = 'st';
      s.innerHTML = open ? '★★★'.slice(0, st) + '<i>' + '★★★'.slice(0, 3 - st) + '</i>' : '🔒';
      b.appendChild(s);
      var loads = document.createElement('small');
      loads.textContent = lake.loads.map(function (l) { return R.VEHICLES[l[0]].icon; }).join(' → ');
      b.appendChild(loads);
      if (open) b.addEventListener('click', function () { openLake(i); });
      grid.appendChild(b);
      miniLake(cv, lake, save.builds[lake.id]);
    });
  }
  function miniLake(cv, lake, built, season, veh) {
    var c = cv.getContext('2d'), s = cv.width / W;
    c.setTransform(s, 0, 0, s, 0, 0);
    drawScene(c, lake, { season: season || 0 });
    if (built) {
      var b = typeof built === 'string' ? R.deserialize(Object.assign({}, lake, { budget: 1e9 }), built) : built;
      drawBuild(c, b, {});
      if (veh) {
        var path = R.roadPath(b);
        if (path) {
          var tot = 0; path.forEach(function (p) { p.len = R.beamLength(b, b.beams[p.beam]); p.at = tot; tot += p.len; });
          drawVehicle(c, veh, roadPoint(path, nodePos(b), tot * 0.5, lake));
        }
      }
      drawPins(c, b, season || 0, {});
    } else drawPins(c, R.newBuild(lake), season || 0, {});
  }

  /* ---------- running the three seasons ---------- */
  var FRAME_TIME = 0.03, BANNER = 1.3;
  function startRun() {
    if (mode !== 'build') return;
    var c = R.cost(cur.build);
    if (c > cur.lake.budget) { tip('Over budget! Remove something first.'); SFX.nope(); return; }
    if (!R.roadPath(cur.build)) { tip('The road must reach the far shore 🟢 → 🟢 (planks, not too steep)'); SFX.nope(); return; }
    var res = R.runAll(cur.build, cur.lake);
    run = { res: res, si: 0, phase: 'banner', t: 0, fast: false, collapse: null, splashes: [] };
    cur.sel = -1;
    show('run');
    $('fastBtn').classList.remove('on');
    runStates();
    banner(0);
  }
  function runStates() {
    var st = R.SEASONS.map(function (s, i) {
      if (i < run.si) return 'ok';
      if (i === run.si) return run.phase === 'collapse' || run.phase === 'done-bad' ? 'bad' : 'now';
      return '';
    });
    seasonStrip(st);
    var s = R.SEASONS[Math.min(run.si, 2)];
    $('runInfo').textContent = s.icon + ' ' + s.name;
  }
  function banner(si) {
    var s = R.SEASONS[si], l = cur.lake.loads[si], v = R.VEHICLES[l[0]];
    $('banner').innerHTML = s.icon + ' ' + s.name + '<small>' + v.icon + ' ' + v.name + ' · ' + l[1] + ' kg</small>';
    $('banner').classList.remove('hidden');
    if (si > 0) SFX.melt();
  }
  function stepRun(dt) {
    if (!run) return;
    if (run.fast) dt *= 3;
    run.t += dt;
    var sr = run.res.seasons[run.si];
    if (run.phase === 'banner') {
      if (run.t > BANNER) {
        $('banner').classList.add('hidden');
        run.phase = 'drive'; run.t = 0; run.lastEv = 0;
        sr.events.forEach(function (e) { if (e.type === 'melt') { /* shown by the ice fade */ } });
      }
      return;
    }
    if (run.phase === 'drive') {
      var fi = Math.min(sr.frames.length - 1, Math.floor(run.t / FRAME_TIME));
      // sounds for snaps and cracks up to this frame
      var tt = sr.frames[fi].t;
      sr.events.forEach(function (e, k) {
        if (k < run.lastEv || e.type === 'melt') return;
        if (e.t <= tt + 1e-9) { run.lastEv = k + 1; if (e.type === 'snap') SFX.snap(); else SFX.crack(); }
      });
      if (fi % 8 === 0 && fi !== run.lastRumble) { run.lastRumble = fi; if (sr.vehicle === 'truck' || sr.vehicle === 'bus') SFX.rumble(); }
      if (fi >= sr.frames.length - 1 && run.t > sr.frames.length * FRAME_TIME + 0.25) {
        if (sr.ok) {
          SFX.pass();
          if (run.si < R.SEASONS.length - 1) { run.si++; run.phase = 'banner'; run.t = 0; runStates(); banner(run.si); }
          else { run.phase = 'done'; run.t = 0; runStates(); setTimeout(finishRun, 500); }
        } else {
          run.phase = 'collapse'; run.t = 0; runStates();
          startCollapse(sr);
        }
      }
      return;
    }
    if (run.phase === 'collapse') {
      stepCollapse(dt);
      if (run.t > 2.4) { run.phase = 'done-bad'; setTimeout(finishRun, 200); }
    }
  }
  function frameNow() {
    var sr = run.res.seasons[run.si];
    if (run.phase === 'banner') return sr.frames[0];
    return sr.frames[Math.min(sr.frames.length - 1, Math.floor(run.t / FRAME_TIME))];
  }
  function drawRun(now) {
    var c = ctx, lake = cur.lake, t = now / 1000, sr = run.res.seasons[Math.min(run.si, run.res.seasons.length - 1)];
    camTransform(c);
    var melt = run.phase === 'banner' ? Math.min(1, run.t / (BANNER * 0.8)) : 1;
    drawScene(c, lake, { season: sr.season, melt: melt, time: t });
    if (run.phase === 'collapse' || run.phase === 'done-bad') { drawCollapse(c); return; }
    var f = frameNow();
    var pos = nodePos(cur.build, f);
    drawBuild(c, cur.build, { frame: f, pos: pos });
    drawPins(c, cur.build, sr.season, { frame: f });
    // the vehicle
    var v = R.VEHICLES[sr.vehicle], back = v.axles[v.axles.length - 1];
    var d = run.phase === 'banner' ? -20 : f.veh ? f.veh.d - back / 2 : -20;
    if (run.phase === 'done') d = sr.length + 40;
    if (sr.path) drawVehicle(c, sr.vehicle, roadPoint(sr.path, pos, d, lake));
    else drawVehicle(c, sr.vehicle, { x: lake.left.x - 30, y: lake.left.y, ang: 0 });
  }

  /* collapse: a simple falling sim from the last frame, only for the picture */
  function startCollapse(sr) {
    var f = sr.frames[sr.frames.length - 1], pos = nodePos(cur.build, f);
    var b = cur.build;
    var col = {
      nodes: pos.map(function (p, i) { var n = b.nodes[i]; return { x: p.x, y: p.y, px: p.x, py: p.y, fixed: n.pin && !f.gone[i] }; }),
      beams: b.beams.map(function (bb, i) { return { a: bb.a, b: bb.b, L: R.beamLength(b, bb), mat: bb.mat, on: !f.broken[i] }; }),
      veh: null, splashed: false, vy: 0
    };
    if (sr.path) {
      var v = R.VEHICLES[sr.vehicle], back = v.axles[v.axles.length - 1];
      var p = roadPoint(sr.path, pos, f.veh ? f.veh.d - back / 2 : 0, cur.lake);
      col.veh = { x: p.x, y: p.y, px: p.x, py: p.y + 0.5, ang: p.ang, id: sr.vehicle };
    }
    // the last beam that snapped gets a little kick
    run.collapse = col;
    SFX.snap();
  }
  function stepCollapse(dt) {
    var col = run.collapse; if (!col) return;
    var h = Math.min(dt, 1 / 30), g = 700;
    col.nodes.forEach(function (n) {
      if (n.fixed) return;
      var vx = (n.x - n.px) * 0.995, vy = (n.y - n.py) * 0.995;
      if (n.y > WATER) { vx *= 0.85; vy *= 0.8; vy -= 0.4; }
      n.px = n.x; n.py = n.y; n.x += vx; n.y += vy + g * h * h;
    });
    for (var it = 0; it < 12; it++) {
      col.beams.forEach(function (b) {
        if (!b.on) return;
        var a = col.nodes[b.a], c = col.nodes[b.b], dx = c.x - a.x, dy = c.y - a.y, d = Math.hypot(dx, dy) || 1;
        if (b.mat === 'cable' && d < b.L) return;
        var diff = (d - b.L) / d, wa = a.fixed ? 0 : 1, wc = c.fixed ? 0 : 1, s = wa + wc;
        if (!s) return;
        a.x += dx * diff * wa / s; a.y += dy * diff * wa / s; c.x -= dx * diff * wc / s; c.y -= dy * diff * wc / s;
      });
      col.nodes.forEach(function (n) {
        if (n.fixed) return;
        if (R.insideSolid(cur.lake, n.x, n.y)) { n.x = n.px; n.y = n.py; }
        if (n.y > H - 4) n.y = H - 4;
      });
    }
    if (col.veh) {
      var v = col.veh, vy = (v.y - v.py);
      if (v.y > WATER + 6) { vy *= 0.6; if (!col.splashed) { col.splashed = true; SFX.splash(); splash(v.x); } }
      v.py = v.y; v.y += vy + g * h * h * (v.y > WATER + 6 ? 0.15 : 1);
      v.ang += (v.y > WATER ? 0.6 : 1.5) * h;
      if (v.y > H + 30) v.y = H + 30;
    }
    run.splashes.forEach(function (s) { s.x += s.vx * h; s.y += s.vy * h; s.vy += 500 * h; s.life -= h; });
    run.splashes = run.splashes.filter(function (s) { return s.life > 0; });
  }
  function splash(x) {
    for (var i = 0; i < 26; i++) run.splashes.push({ x: x + (Math.random() - 0.5) * 30, y: WATER, vx: (Math.random() - 0.5) * 160, vy: -120 - Math.random() * 220, life: 0.6 + Math.random() * 0.5 });
  }
  function drawCollapse(c) {
    var col = run.collapse; if (!col) return;
    var pos = col.nodes.map(function (n) { return { x: n.x, y: n.y }; });
    c.lineCap = 'round';
    col.beams.forEach(function (b) {
      if (!b.on) return;
      var st = MAT_STYLE[b.mat], a = pos[b.a], e = pos[b.b];
      if (st.out) { c.strokeStyle = st.out; c.lineWidth = st.w + 2.5; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(e.x, e.y); c.stroke(); }
      c.strokeStyle = st.col; c.lineWidth = st.w; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(e.x, e.y); c.stroke();
    });
    drawPins(c, cur.build, run.res.seasons[run.si].season, { frame: { gone: run.res.seasons[run.si].frames.slice(-1)[0].gone, pinUse: [] } });
    if (col.veh) drawVehicle(c, col.veh.id, col.veh);
    // water in front so things sink into it
    c.fillStyle = 'rgba(40,100,160,.55)'; c.fillRect(0, WATER + 8, W, H - WATER - 8);
    c.fillStyle = 'rgba(255,255,255,.9)';
    run.splashes.forEach(function (s) { c.beginPath(); c.arc(s.x, s.y, 2.5, 0, 7); c.fill(); });
  }

  /* ---------- result ---------- */
  function finishRun() {
    if (!run) return;
    if (window.Mailbox) Mailbox.finished(); // the round is over
    var res = run.res, lake = cur.lake;
    var states = R.SEASONS.map(function (s, i) { return i < res.passed ? 'ok' : i === res.passed ? 'bad' : 'skip'; });
    seasonCards($('resSeasons'), states);
    var titles = ['Splash in deep winter!', 'Splash in the thaw!', 'Splash at break-up!'];
    $('resTitle').textContent = res.ok ? 'The road held all season!' : titles[res.passed];
    $('resStars').innerHTML = res.ok ? '★★★'.slice(0, res.stars) + '<i>' + '★★★'.slice(0, 3 - res.stars) + '</i>' : '';
    var why = '';
    if (!res.ok) {
      var sr = res.seasons[res.passed];
      why = sr.why === 'noroad' ? 'A plank on the road was gone.' : sr.at === 0 && res.passed > 0 ? 'When the ice melted, the bridge had nothing to stand on.' : 'Something snapped. Red beams were working too hard.';
    } else {
      why = '🪙 ' + res.cost + ' coins.' + (res.stars < 3 ? ' ⭐⭐⭐ at ' + lake.par + ' or less.' : '');
    }
    $('resText').textContent = why;
    var newBadges = [], ctxB = { res: res, lake: lake };
    $('resBadges').innerHTML = '';
    var old = $('result').querySelector('.dailyResult'); if (old) old.parentNode.removeChild(old);
    if (res.ok) {
      if (!lake.daily) {
        save.stars[lake.id] = Math.max(save.stars[lake.id] || 0, res.stars);
        save.best[lake.id] = Math.min(save.best[lake.id] || Infinity, res.cost);
      } else {
        var r = DailyRun.finish(GAME, cur.dailyKey, R.points(lake, res), $('resBadges').parentNode.querySelector('#resText'));
        ctxB.daily = true; ctxB.streak = r.streak;
      }
      SFX.win();
    }
    newBadges = R.checkBadges(save, ctxB);
    store();
    newBadges.forEach(function (id) {
      var bd = R.BADGES.filter(function (b) { return b.id === id; })[0];
      var s = document.createElement('span'); s.textContent = bd.icon + ' ' + bd.name; $('resBadges').appendChild(s);
    });
    var next = !lake.daily && cur.index + 1 < R.LAKES.length && R.unlocked(save, cur.index + 1);
    $('resNext').textContent = next ? 'Next ▶' : 'Lakes';
    $('resNext').classList.toggle('glow', res.ok);
    $('resEdit').classList.toggle('glow', !res.ok);
    $('resShare').classList.toggle('hidden', !res.ok && res.passed === 0);
    $('result').classList.remove('hidden');
    run.lastRes = res;
  }
  $('resEdit').addEventListener('click', toBuild);
  $('resNext').addEventListener('click', function () {
    var lake = cur.lake;
    if (!lake.daily && cur.index + 1 < R.LAKES.length && R.unlocked(save, cur.index + 1)) openLake(cur.index + 1);
    else lakesScreen();
  });
  $('resShare').addEventListener('click', function () {
    var res = run && run.lastRes; if (!res) return;
    var lake = cur.lake;
    var text = '🧊 Ice Road · ' + lake.name + '\n' + R.shareLine(lake, res) + (res.ok ? ' ' + '⭐'.repeat(res.stars) : '') + '\n' + URL_HOME;
    var b = $('resShare');
    var done = function () { b.textContent = '✓ Shared'; var got = R.checkBadges(save, { shared: true }); store(); got.forEach(badgeToast); };
    if (navigator.share) navigator.share({ text: text }).then(done).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { done(); b.textContent = '✓ Copied'; });
  });
  function toBuild() {
    run = null;
    $('banner').classList.add('hidden');
    show('build');
    seasonStrip(); hud();
    $('resShare').textContent = '📤 Share';
  }
  $('editBtn').addEventListener('click', toBuild);
  $('fastBtn').addEventListener('click', function () { if (run) { run.fast = !run.fast; $('fastBtn').classList.toggle('on', run.fast); } });
  $('goBtn').addEventListener('click', startRun);
  $('eraseBtn').addEventListener('click', toggleErase);
  $('undoBtn').addEventListener('click', undo);
  $('clearBtn').addEventListener('click', function () { if (!cur.build.beams.length) return; pushUndo(); cur.build = R.newBuild(cur.lake); cur.sel = -1; SFX.erase(); changed(); });
  $('menuBtn').addEventListener('click', function () { run = null; $('banner').classList.add('hidden'); lakesScreen(); });
  $('playBtn').addEventListener('click', function () {
    // brand new players go straight to the first lake
    if (!R.totalStars(save) && !Object.keys(save.builds).length) openLake(0); else lakesScreen();
  });
  $('backTitle').addEventListener('click', function () { show('title'); });
  document.querySelectorAll('.muteBtn').forEach(function (b) {
    b.classList.toggle('off', SFX.muted());
    b.addEventListener('click', function () { var m = SFX.toggle(); document.querySelectorAll('.muteBtn').forEach(function (x) { x.classList.toggle('off', m); }); });
  });

  /* ---------- badges ---------- */
  function badgeToast(id) {
    var bd = R.BADGES.filter(function (b) { return b.id === id; })[0]; if (!bd) return;
    var t = $('toast'); t.textContent = '🏅 ' + bd.icon + ' ' + bd.name; t.classList.remove('hidden');
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.add('hidden'); }, 2600);
  }
  $('badgeBtn').addEventListener('click', function () {
    var g = $('badgeGrid'); g.innerHTML = '';
    R.BADGES.forEach(function (b) {
      var d = document.createElement('div'); d.className = 'bdg' + (save.badges[b.id] ? '' : ' no');
      d.innerHTML = '<span>' + b.icon + '</span><b></b>'; d.querySelector('b').textContent = b.name;
      d.appendChild(document.createTextNode(b.text));
      g.appendChild(d);
    });
    $('badges').classList.remove('hidden');
  });
  $('badgesOk').addEventListener('click', function () { $('badges').classList.add('hidden'); });

  /* ---------- daily lake ---------- */
  DailyRun.mount({
    game: GAME, title: '🧊 Ice Road', url: URL_HOME, after: $('playBtn').parentNode, label: 'Daily lake', btnClass: 'big',
    onPlay: function (seed, key) { openLake(-1, key, seed); }
  });
  (function () { // streak badges for players who already have one
    var st = null; try { st = JSON.parse(localStorage.getItem('daily.' + GAME)); } catch (e) { /* none */ }
    if (st) { R.checkBadges(save, { streak: DailyRun.shown(st, DailyRun.key()) }); store(); }
  })();

  /* ---------- title pictures ---------- */
  function titlePics() {
    var lake = R.LAKES[2];
    var demo = R.fromList(Object.assign({}, lake, { budget: 1e9 }), [
      [192, 192, 256, 192, 'plank'], [256, 192, 320, 192, 'plank'], [320, 192, 384, 192, 'plank'], [384, 192, 448, 192, 'plank'],
      [192, 224, 256, 192, 'pole'], [448, 224, 384, 192, 'pole'], [256, 192, 320, 128, 'pole'], [384, 192, 320, 128, 'pole'], [320, 128, 320, 192, 'pole'],
      [256, 192, 256, 256, 'pole'], [320, 192, 320, 256, 'pole'], [384, 192, 384, 256, 'pole']]);
    document.querySelectorAll('canvas.pic').forEach(function (cv) {
      var i = +cv.dataset.pic, c = cv.getContext('2d'), s = cv.width / 380, ox = -130;
      c.setTransform(s, 0, 0, s, ox * s, -40 * s);
      drawScene(c, lake, { season: i });
      var fr = { ux: demo.nodes.map(function () { return 0; }), uy: demo.nodes.map(function () { return 0; }), use: demo.beams.map(function () { return 0; }),
        broken: demo.beams.map(function () { return false; }), gone: demo.nodes.map(function (n) { return n.kind === 'ice' && R.capacity(n, i) <= 0; }),
        hanging: demo.beams.map(function (b) { return i === 2 && (demo.nodes[b.a].kind === 'ice' || demo.nodes[b.b].kind === 'ice'); }), pinUse: demo.nodes.map(function () { return 0; }) };
      drawBuild(c, demo, { frame: fr });
      drawPins(c, demo, i, { frame: fr });
      drawVehicle(c, ['truck', 'sled', 'walker'][i], { x: 320, y: 192, ang: 0 });
    });
  }

  /* ---------- loop ---------- */
  var last = 0;
  function loop(now) {
    var dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    if (mode === 'build' && cur) drawBuildScreen(now);
    else if (mode === 'run' && run) { stepRun(dt); if (run) drawRun(now); }
    requestAnimationFrame(loop);
  }

  // test hook for the browser checks
  window.__iceroad = { cam: function () { return cam; }, R: R, open: openLake, save: function () { return save; }, cur: function () { return cur; }, run: function () { return run; }, start: startRun, finish: finishRun };

  resize();
  titlePics();
  show('title');
  requestAnimationFrame(loop);
})();
