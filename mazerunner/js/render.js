/*
 * Mind the Maze drawing: the top-down map, the first-person raycaster view,
 * obstacles and monsters. All placeholder art is drawn in code, so the
 * folder has no image files to license or load.
 */
(function (root) {
  'use strict';
  var MJ = root.MJ;

  // ---------------------------------------------------------------- helpers

  function hex(c) {
    var n = parseInt(c.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgba(c, a) { var v = hex(c); return 'rgba(' + v[0] + ',' + v[1] + ',' + v[2] + ',' + a + ')'; }
  function mix(a, b, t) {
    var x = hex(a), y = hex(b);
    return 'rgb(' + Math.round(x[0] + (y[0] - x[0]) * t) + ',' + Math.round(x[1] + (y[1] - x[1]) * t) + ',' + Math.round(x[2] + (y[2] - x[2]) * t) + ')';
  }

  // ---------------------------------------------------------------- textures

  var texCache = {};
  /** 64x64 wall texture per theme, made once from the theme colours. */
  function wallTexture(themeKey) {
    if (texCache[themeKey]) return texCache[themeKey];
    var th = MJ.THEMES[themeKey], c = document.createElement('canvas');
    c.width = c.height = 64;
    var g = c.getContext('2d'), r = MJ.rng(themeKey.length * 977 + 3), i, x, y;
    g.fillStyle = th.wall; g.fillRect(0, 0, 64, 64);
    if (themeKey === 'ship') {
      // wet wooden planks with nails
      for (y = 0; y < 64; y += 8) {
        g.fillStyle = r() < 0.5 ? th.wall : th.wall2; g.fillRect(0, y, 64, 7);
        g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1;
        g.beginPath(); g.moveTo(0, y + 3 + r() * 2); g.bezierCurveTo(20, y + 2, 40, y + 6, 64, y + 3); g.stroke();
        g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(0, y + 7, 64, 1);
        x = r.int(48) + 8; g.fillRect(x, y, 1, 7);
        g.fillStyle = '#2a2a2a'; g.fillRect(x + 3, y + 3, 1, 1); g.fillRect(x - 4, y + 3, 1, 1);
      }
      g.fillStyle = 'rgba(60,140,120,0.35)'; // seaweed slime at the bottom
      for (i = 0; i < 9; i++) g.fillRect(r.int(64), 64 - 18 - r.int(14), 2, 40);
    } else if (themeKey === 'clock') {
      // riveted brass plates with a gear
      for (y = 0; y < 64; y += 32) for (x = 0; x < 64; x += 32) {
        g.fillStyle = r() < 0.5 ? th.wall : th.wall2; g.fillRect(x + 1, y + 1, 30, 30);
        g.fillStyle = '#d8c080';
        [[4, 4], [27, 4], [4, 27], [27, 27]].forEach(function (q) { g.fillRect(x + q[0], y + q[1], 2, 2); });
      }
      g.strokeStyle = 'rgba(20,14,6,0.55)'; g.lineWidth = 3;
      g.beginPath(); g.arc(32, 32, 11, 0, 7); g.stroke();
      for (i = 0; i < 8; i++) { var ga = i / 8 * Math.PI * 2; g.beginPath(); g.moveTo(32 + Math.cos(ga) * 11, 32 + Math.sin(ga) * 11); g.lineTo(32 + Math.cos(ga) * 16, 32 + Math.sin(ga) * 16); g.stroke(); }
    } else if (themeKey === 'carnival') {
      // circus tent stripes with a bulb trim
      for (x = 0; x < 64; x += 16) { g.fillStyle = th.wall2; g.fillRect(x, 0, 8, 64); }
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 0, 64, 64);
      g.fillStyle = '#2a0a18'; g.fillRect(0, 0, 64, 8);
      for (x = 4; x < 64; x += 8) { g.fillStyle = r() < 0.7 ? '#ffd23a' : '#5a4a10'; g.beginPath(); g.arc(x, 4, 2, 0, 7); g.fill(); }
    } else if (themeKey === 'garden' || themeKey === 'ice' || themeKey === 'jungle') {
      // leafy / frosty speckle
      for (i = 0; i < 420; i++) {
        g.fillStyle = r() < 0.5 ? th.wall2 : mix(th.wall, '#000000', 0.18);
        g.beginPath(); g.arc(r() * 64, r() * 64, 1 + r() * 2, 0, 7); g.fill();
      }
      if (themeKey === 'ice') {
        g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1;
        for (i = 0; i < 5; i++) { g.beginPath(); x = r.int(64); y = r.int(64); g.moveTo(x, y); for (var k = 0; k < 4; k++) { x += r.int(21) - 10; y += r.int(21) - 10; g.lineTo(x, y); } g.stroke(); }
      }
      if (themeKey === 'jungle') { // old temple stone showing through, hanging vines
        g.fillStyle = 'rgba(120,120,100,0.55)';
        for (i = 0; i < 4; i++) g.fillRect(r.int(56), r.int(56), 10 + r.int(10), 6);
        g.strokeStyle = '#2a4a1a'; g.lineWidth = 2;
        for (i = 0; i < 5; i++) { x = r.int(64); g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + r.int(9) - 4, 20, x + r.int(7) - 3, 24 + r.int(36)); g.stroke(); }
      }
    } else {
      // bricks
      var big = themeKey === 'abyss' || themeKey === 'tomb';
      var bh = big ? 16 : 8, bw = big ? 32 : 16;
      for (y = 0; y < 64; y += bh) {
        var off = (y / bh) % 2 ? bw / 2 : 0;
        for (x = -bw; x < 64; x += bw) {
          g.fillStyle = r() < 0.5 ? th.wall : th.wall2;
          g.fillRect(x + off + 1, y + 1, bw - 2, bh - 2);
        }
      }
      g.fillStyle = 'rgba(0,0,0,0.35)';
      for (y = 0; y < 64; y += bh) g.fillRect(0, y, 64, 1);
      if (themeKey === 'sewer') { // slime drips
        g.fillStyle = 'rgba(120,200,60,0.45)';
        for (i = 0; i < 7; i++) g.fillRect(r.int(64), 0, 2, 10 + r.int(30));
      }
      if (themeKey === 'volcano') { // lava cracks
        g.strokeStyle = 'rgba(255,120,20,0.8)'; g.lineWidth = 1.5;
        for (i = 0; i < 3; i++) { g.beginPath(); x = r.int(64); y = 64; g.moveTo(x, y); for (var q = 0; q < 5; q++) { x += r.int(13) - 6; y -= 8 + r.int(8); g.lineTo(x, y); } g.stroke(); }
      }
      if (themeKey === 'tomb') { // carved glyphs
        g.strokeStyle = 'rgba(70,40,10,0.55)'; g.lineWidth = 1.5;
        for (i = 0; i < 6; i++) {
          x = 4 + r.int(52); y = 3 + r.int(4) * 16; g.beginPath();
          var kind = r.int(3);
          if (kind === 0) { g.arc(x + 4, y + 5, 3, 0, 7); g.moveTo(x + 4, y + 8); g.lineTo(x + 4, y + 12); }
          else if (kind === 1) { g.moveTo(x, y + 10); g.lineTo(x + 4, y + 2); g.lineTo(x + 8, y + 10); }
          else { g.moveTo(x, y + 6); g.quadraticCurveTo(x + 4, y + 1, x + 8, y + 6); g.quadraticCurveTo(x + 4, y + 11, x, y + 6); }
          g.stroke();
        }
      }
      if (themeKey === 'manor') { // wallpaper stripes
        g.fillStyle = 'rgba(255,220,180,0.07)';
        for (x = 0; x < 64; x += 8) g.fillRect(x, 0, 3, 64);
      }
    }
    texCache[themeKey] = c;
    return c;
  }

  // ---------------------------------------------------------------- top-down map

  /** Fit the maze into the box (top .. top + H), leaving room for labels. */
  function mapLayout(m, W, H, top) {
    // narrow screens (a phone held upright) only keep a thin side margin: the labels sit above and below
    var side = W < 700 ? 16 : 80;
    var cs = Math.floor(Math.min((W - side) / m.W, (H - (W < 700 ? 40 : 60)) / m.H));
    return { cs: cs, ox: Math.floor((W - cs * m.W) / 2), oy: Math.floor(top + (H - cs * m.H) / 2) + (W < 700 ? 2 : 0) };
  }

  function drawObstacleIcon(g, kind, x, y, s) {
    g.save(); g.translate(x, y);
    if (kind === 'pit') {
      g.fillStyle = '#000'; g.beginPath(); g.ellipse(0, 0, s * 0.38, s * 0.3, 0, 0, 7); g.fill();
      g.strokeStyle = '#ff5a3a'; g.lineWidth = Math.max(1.5, s * 0.06); g.stroke();
    } else if (kind === 'beam') {
      g.fillStyle = '#e0902a'; g.fillRect(-s * 0.42, -s * 0.12, s * 0.84, s * 0.24);
      g.fillStyle = '#5a3210'; g.fillRect(-s * 0.42, -s * 0.12, s * 0.12, s * 0.24); g.fillRect(s * 0.3, -s * 0.12, s * 0.12, s * 0.24);
    } else if (kind === 'wall') {
      g.fillStyle = '#8a5a2b'; g.fillRect(-s * 0.36, -s * 0.36, s * 0.72, s * 0.72);
      g.strokeStyle = '#3b230c'; g.lineWidth = Math.max(1.5, s * 0.07);
      g.strokeRect(-s * 0.36, -s * 0.36, s * 0.72, s * 0.72);
      g.beginPath(); g.moveTo(-s * 0.36, -s * 0.36); g.lineTo(s * 0.36, s * 0.36); g.moveTo(s * 0.36, -s * 0.36); g.lineTo(-s * 0.36, s * 0.36); g.stroke();
    } else if (kind === 'blade') {
      g.fillStyle = '#d8dde6'; g.beginPath(); g.arc(0, -s * 0.05, s * 0.36, 0.15 * Math.PI, 0.85 * Math.PI); g.closePath(); g.fill();
      g.strokeStyle = '#4a4f5a'; g.lineWidth = Math.max(1.5, s * 0.06);
      g.beginPath(); g.moveTo(0, -s * 0.42); g.lineTo(0, s * 0.2); g.stroke();
    }
    g.restore();
  }

  /**
   * Draw the maze seen from above. opts.hidden draws only the outline and the
   * start, for the planning phase. opts.reveal highlights the escape route.
   */
  function drawMap(g, m, W, H, opts) {
    opts = opts || {};
    var top = opts.top || 0;
    var th = MJ.THEMES[m.theme], L = mapLayout(m, W, H, top), cs = L.cs, x, y;
    g.fillStyle = mix(th.sky, '#000000', 0.55); g.fillRect(0, 0, W, g.canvas.height);
    // ground
    g.fillStyle = mix(th.floor, '#ffffff', 0.18);
    g.fillRect(L.ox, L.oy, cs * m.W, cs * m.H);
    if (opts.hidden) {
      g.fillStyle = 'rgba(0,0,0,0.75)'; g.fillRect(L.ox, L.oy, cs * m.W, cs * m.H);
      g.fillStyle = 'rgba(255,255,255,0.6)'; g.font = 'bold 72px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('?', L.ox + cs * m.W / 2, L.oy + cs * m.H / 2);
    } else {
      for (y = 0; y < m.H; y++) for (x = 0; x < m.W; x++) {
        if (m.grid[y][x] !== 1) continue;
        g.fillStyle = th.wall; g.fillRect(L.ox + x * cs, L.oy + y * cs, cs, cs);
        g.fillStyle = th.wall2; g.fillRect(L.ox + x * cs, L.oy + y * cs, cs, Math.max(2, cs * 0.22));
      }
      if (opts.reveal) {
        g.strokeStyle = 'rgba(255,240,90,0.85)'; g.lineWidth = Math.max(3, cs * 0.18); g.lineJoin = 'round'; g.lineCap = 'round';
        g.beginPath();
        m.path.forEach(function (p, i) { var px = L.ox + (p.x + 0.5) * cs, py = L.oy + (p.y + 0.5) * cs; if (i) g.lineTo(px, py); else g.moveTo(px, py); });
        g.stroke();
      }
      Object.keys(m.obstacles).forEach(function (k) {
        var p = k.split(','); drawObstacleIcon(g, m.obstacles[k], L.ox + (+p[0] + 0.5) * cs, L.oy + (+p[1] + 0.5) * cs, cs);
      });
      // exit glow
      var ex = L.ox + (m.exit.x + 0.5) * cs, ey = L.oy + (m.exit.y + 0.5) * cs;
      var grd = g.createRadialGradient(ex, ey, 2, ex, ey, cs * 1.4);
      grd.addColorStop(0, 'rgba(255,255,200,0.95)'); grd.addColorStop(1, 'rgba(255,255,200,0)');
      g.fillStyle = grd; g.fillRect(ex - cs * 1.5, ey - cs * 1.5, cs * 3, cs * 3);
      // first level: a "?" on every spot where the player has to choose a way
      if (opts.junctions) MJ.junctions(m).forEach(function (p) {
        var jx = L.ox + (p.x + 0.5) * cs, jy = L.oy + (p.y + 0.5) * cs;
        g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(jx, jy, cs * 0.36, 0, 7); g.fill();
        g.fillStyle = '#3a2a00'; g.font = 'bold ' + Math.round(cs * 0.56) + 'px sans-serif';
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', jx, jy + cs * 0.03);
      });
      label(g, 'EXIT', ex, L.oy - 14, '#fff7b0');
    }
    if (opts.fail) { // where it went wrong
      var fx = L.ox + (opts.fail.x + 0.5) * cs, fy = L.oy + (opts.fail.y + 0.5) * cs;
      g.strokeStyle = '#ff2a2a'; g.lineWidth = 4;
      g.beginPath(); g.moveTo(fx - cs * 0.4, fy - cs * 0.4); g.lineTo(fx + cs * 0.4, fy + cs * 0.4); g.moveTo(fx + cs * 0.4, fy - cs * 0.4); g.lineTo(fx - cs * 0.4, fy + cs * 0.4); g.stroke();
    }
    // runner at the start, facing up
    var sx = L.ox + (m.start.x + 0.5) * cs, sy = L.oy + (m.start.y + 0.5) * cs;
    g.fillStyle = '#ffd23a'; g.strokeStyle = '#3a2a00'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(sx, sy - cs * 0.42); g.lineTo(sx + cs * 0.34, sy + cs * 0.3); g.lineTo(sx, sy + cs * 0.12); g.lineTo(sx - cs * 0.34, sy + cs * 0.3); g.closePath(); g.fill(); g.stroke();
    label(g, 'START', sx, L.oy + cs * m.H + 16, '#ffd23a');
    return L;
  }

  function label(g, text, x, y, color) {
    g.font = 'bold 15px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillText(text, x + 1, y + 1);
    g.fillStyle = color; g.fillText(text, x, y);
  }

  // ---------------------------------------------------------------- first person

  /*
   * cam = { x, y, a (radians, 0 = east, y down), eye (0..1 of wall height) }
   * Draws into g (an offscreen canvas of size w x h). Returns the column
   * depth buffer for sprite clipping.
   */
  var PLANE = 0.72;
  function focal(w, h) { return Math.min(h, w * 2 / 3); }
  function drawView(g, w, h, m, cam, time) {
    var th = MJ.THEMES[m.theme], tex = wallTexture(m.theme);
    var dx = Math.cos(cam.a), dy = Math.sin(cam.a), px = -dy * PLANE, py = dx * PLANE;
    // f: how tall a wall one block away is. It follows the width (h on the 3:2 desktop view),
    // so a tall view on an upright phone shows more floor and sky instead of stretched walls.
    var f = focal(w, h), half = h / 2, x;
    // sky / ceiling and floor
    var sky = g.createLinearGradient(0, 0, 0, half);
    sky.addColorStop(0, th.sky); sky.addColorStop(1, th.fog);
    g.fillStyle = sky; g.fillRect(0, 0, w, half + 1);
    var fl = g.createLinearGradient(0, half, 0, h);
    fl.addColorStop(0, th.fog); fl.addColorStop(0.35, th.floor); fl.addColorStop(1, mix(th.floor, '#000000', 0.3));
    g.fillStyle = fl; g.fillRect(0, half, w, half);

    var zbuf = new Float32Array(w);
    for (x = 0; x < w; x++) {
      var camX = 2 * x / w - 1, rdx = dx + px * camX, rdy = dy + py * camX;
      var mx = Math.floor(cam.x), my = Math.floor(cam.y);
      var ddx = Math.abs(1 / rdx), ddy = Math.abs(1 / rdy), sdx, sdy, stx, sty, side = 0, hit = 0;
      if (rdx < 0) { stx = -1; sdx = (cam.x - mx) * ddx; } else { stx = 1; sdx = (mx + 1 - cam.x) * ddx; }
      if (rdy < 0) { sty = -1; sdy = (cam.y - my) * ddy; } else { sty = 1; sdy = (my + 1 - cam.y) * ddy; }
      for (var guard = 0; guard < 200 && !hit; guard++) {
        if (sdx < sdy) { sdx += ddx; mx += stx; side = 0; } else { sdy += ddy; my += sty; side = 1; }
        if (mx < 0 || my < 0 || mx >= m.W || my >= m.H) hit = 2; // outside: daylight
        else if (m.grid[my][mx] === 1) hit = 1;
      }
      var dist = side === 0 ? sdx - ddx : sdy - ddy;
      if (dist < 0.02) dist = 0.02;
      zbuf[x] = dist;
      var lh = f / dist, top = half - (1 - cam.eye) * lh, bottom = half + cam.eye * lh;
      if (hit === 2) {
        g.fillStyle = '#fffbe0'; g.fillRect(x, top - lh, 1, bottom - top + lh);
        continue;
      }
      var wx = side === 0 ? cam.y + dist * rdy : cam.x + dist * rdx;
      wx -= Math.floor(wx);
      var tx = Math.floor(wx * 64);
      g.drawImage(tex, tx, 0, 1, 64, x, top, 1, bottom - top);
      var fog = Math.min(1, dist / th.fogDist);
      if (side === 1) { g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x, top, 1, bottom - top); }
      if (fog > 0.02) { g.fillStyle = rgba(th.fog, fog * 0.95); g.fillRect(x, top, 1, bottom - top); }
    }
    return { zbuf: zbuf, dx: dx, dy: dy, f: f };
  }

  /** Project a world point (block units; z = height, 0 floor, 1 ceiling). */
  function project(cam, info, w, h, wx, wy, wz) {
    var rx = wx - cam.x, ry = wy - cam.y;
    var depth = rx * info.dx + ry * info.dy;
    var lat = rx * -info.dy + ry * info.dx;
    return { x: w / 2 * (1 + lat / (depth * PLANE)), y: h / 2 - (wz - cam.eye) * (info.f || h) / depth, d: depth };
  }

  function clipToDepth(g, zbuf, d, h) {
    g.beginPath();
    var start = -1;
    for (var x = 0; x <= zbuf.length; x++) {
      var vis = x < zbuf.length && zbuf[x] > d;
      if (vis && start < 0) start = x;
      if (!vis && start >= 0) { g.rect(start, 0, x - start, h); start = -1; }
    }
    g.clip();
  }

  function poly(g, pts, fill, stroke) {
    g.beginPath();
    pts.forEach(function (p, i) { if (i) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); });
    g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.stroke(); }
  }

  /** Draw obstacles in view, far to near, clipped by the walls. */
  function drawObstacles(g, w, h, m, cam, info, time) {
    var th = MJ.THEMES[m.theme], list = [];
    Object.keys(m.obstacles).forEach(function (k) {
      var p = k.split(','), bx = +p[0], by = +p[1];
      var cx = bx + 0.5, cy = by + 0.5;
      var d = (cx - cam.x) * info.dx + (cy - cam.y) * info.dy;
      if (d < 0.05 || d > 12) return;
      list.push({ kind: m.obstacles[k], bx: bx, by: by, d: d, ew: m.grid[by][bx - 1] === 0 });
    });
    list.sort(function (a, b) { return b.d - a.d; });
    list.forEach(function (o) {
      // Corridor axis: east-west if the blocks left and right are open.
      var ax = o.ew ? 1 : 0, ay = o.ew ? 0 : 1, nx = ay, ny = ax; // n = across the corridor
      var cx = o.bx + 0.5, cy = o.by + 0.5;
      var P = function (along, across, z) { return project(cam, info, w, h, cx + ax * along + nx * across, cy + ay * along + ny * across, z); };
      g.save();
      clipToDepth(g, info.zbuf, o.d - 0.5, h);
      var pts, near = function (arr) { return arr.every(function (p) { return p.d > 0.04; }); };
      if (o.kind === 'pit') {
        pts = [P(-0.42, -0.5, 0), P(0.42, -0.5, 0), P(0.42, 0.5, 0), P(-0.42, 0.5, 0)];
        if (near(pts)) {
          poly(g, pts, '#020202');
          var inner = [P(-0.3, -0.5, 0), P(0.3, -0.5, 0), P(0.3, 0.5, 0), P(-0.3, 0.5, 0)];
          if (near(inner)) poly(g, inner, 'rgba(120,10,0,0.35)');
        }
      } else if (o.kind === 'beam') {
        [-0.06, 0.06].forEach(function (off, i) {
          pts = [P(off, -0.5, 0.52), P(off, 0.5, 0.52), P(off, 0.5, 0.74), P(off, -0.5, 0.74)];
          if (near(pts)) poly(g, pts, i ? '#a86018' : '#e0902a', '#5a3210');
        });
      } else if (o.kind === 'wall') {
        pts = [P(0, -0.5, 0), P(0, 0.5, 0), P(0, 0.5, 0.48), P(0, -0.5, 0.48)];
        if (near(pts)) {
          poly(g, pts, '#8a5a2b', '#3b230c');
          g.lineWidth = Math.max(1, 3 / o.d);
          for (var z = 0.145; z < 0.48; z += 0.12) { var a = P(0, -0.5, z), b = P(0, 0.5, z); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.strokeStyle = '#3b230c'; g.stroke(); }
        }
      } else if (o.kind === 'blade') {
        var ang = Math.sin(time * 2.6) * 1.15, piv = P(0, 0, 1);
        var bx = Math.sin(ang) * 0.62, bz = 1 - Math.cos(ang) * 0.62;
        var bob = P(0, bx, bz);
        if (piv.d > 0.04) {
          g.strokeStyle = '#4a4f5a'; g.lineWidth = Math.max(1, 6 / o.d);
          g.beginPath(); g.moveTo(piv.x, piv.y); g.lineTo(bob.x, bob.y); g.stroke();
          var r1 = P(0, bx - 0.25 * Math.cos(ang), bz - 0.25 * Math.sin(ang)), r2 = P(0, bx + 0.25 * Math.cos(ang), bz + 0.25 * Math.sin(ang));
          var tip = P(0, Math.sin(ang) * 0.82, 1 - Math.cos(ang) * 0.82);
          poly(g, [r1, tip, r2, bob], '#d8dde6', '#6a707c');
        }
      }
      g.restore();
    });
  }

  // ---------------------------------------------------------------- monsters

  /** A scary face, centred on (x, y), roughly `s` pixels tall. */
  function drawMonster(g, mon, x, y, s, t) {
    g.save(); g.translate(x, y); g.scale(s / 200, s / 200);
    var jitter = Math.sin(t * 40) * 2;
    g.translate(jitter, -jitter);
    var eye = mon.eyes, head = mon.head;
    function glowEye(ex, ey, r) {
      var gr = g.createRadialGradient(ex, ey, 1, ex, ey, r * 2.6);
      gr.addColorStop(0, eye); gr.addColorStop(0.35, rgba(eye, 0.6)); gr.addColorStop(1, rgba(eye, 0));
      g.fillStyle = gr; g.beginPath(); g.arc(ex, ey, r * 2.6, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(ex, ey, r * 0.45, 0, 7); g.fill();
    }
    function mouth(w, hgt, yy, teethCol) {
      g.fillStyle = '#1a0000'; g.beginPath(); g.ellipse(0, yy, w, hgt, 0, 0, 7); g.fill();
      g.fillStyle = teethCol || '#f5f0dc';
      var n = 7;
      for (var i = 0; i < n; i++) {
        var tx = -w + (2 * w) * (i + 0.5) / n, tw = w / n * 0.8;
        g.beginPath(); g.moveTo(tx - tw, yy - hgt * 0.75); g.lineTo(tx + tw, yy - hgt * 0.75); g.lineTo(tx, yy - hgt * 0.1); g.fill();
        g.beginPath(); g.moveTo(tx - tw, yy + hgt * 0.75); g.lineTo(tx + tw, yy + hgt * 0.75); g.lineTo(tx, yy + hgt * 0.15); g.fill();
      }
    }
    switch (mon.shape) {
      case 'sack':
        g.fillStyle = head; g.beginPath(); g.ellipse(0, 0, 80, 95, 0, 0, 7); g.fill();
        g.fillStyle = '#1e140c'; // hat
        g.beginPath(); g.moveTo(-110, -60); g.lineTo(110, -60); g.lineTo(30, -82); g.lineTo(10, -170); g.lineTo(-30, -82); g.closePath(); g.fill();
        g.fillStyle = '#000';
        g.beginPath(); g.moveTo(-50, -20); g.lineTo(-15, -10); g.lineTo(-40, 15); g.fill();
        g.beginPath(); g.moveTo(50, -20); g.lineTo(15, -10); g.lineTo(40, 15); g.fill();
        glowEye(-34, -4, 7); glowEye(34, -4, 7);
        g.strokeStyle = '#1a0a00'; g.lineWidth = 5; g.beginPath(); g.moveTo(-50, 45);
        for (var i = 0; i <= 10; i++) g.lineTo(-50 + i * 10, 45 + (i % 2 ? 12 : -2) + Math.sin(i) * 3);
        g.stroke();
        g.lineWidth = 3; for (i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-40 + i * 16, 36); g.lineTo(-40 + i * 16, 64); g.stroke(); }
        break;
      case 'skull':
        g.fillStyle = head; g.beginPath(); g.ellipse(0, -15, 82, 85, 0, 0, 7); g.fill();
        g.fillRect(-48, 40, 96, 55);
        g.fillStyle = '#000';
        g.beginPath(); g.ellipse(-32, -5, 24, 28, 0, 0, 7); g.fill();
        g.beginPath(); g.ellipse(32, -5, 24, 28, 0, 0, 7); g.fill();
        g.beginPath(); g.moveTo(0, 25); g.lineTo(-11, 48); g.lineTo(11, 48); g.fill();
        glowEye(-32, -3, 7); glowEye(32, -3, 7);
        g.fillStyle = '#000'; for (i = 0; i < 6; i++) g.fillRect(-42 + i * 15, 62, 4, 30);
        g.fillRect(-48, 74, 96, 4);
        break;
      case 'rat':
        g.fillStyle = head;
        g.beginPath(); g.ellipse(-70, -70, 38, 44, -0.4, 0, 7); g.ellipse(70, -70, 38, 44, 0.4, 0, 7); g.fill();
        g.fillStyle = '#d88d9a'; g.beginPath(); g.ellipse(-70, -70, 22, 28, -0.4, 0, 7); g.ellipse(70, -70, 22, 28, 0.4, 0, 7); g.fill();
        g.fillStyle = head; g.beginPath(); g.moveTo(-85, -40); g.quadraticCurveTo(0, -110, 85, -40); g.quadraticCurveTo(70, 60, 0, 100); g.quadraticCurveTo(-70, 60, -85, -40); g.fill();
        glowEye(-36, -20, 9); glowEye(36, -20, 9);
        g.fillStyle = '#2a1a1a'; g.beginPath(); g.ellipse(0, 55, 14, 9, 0, 0, 7); g.fill();
        g.fillStyle = '#f4e27a'; g.fillRect(-12, 68, 11, 30); g.fillRect(1, 68, 11, 30);
        g.strokeStyle = '#ddd'; g.lineWidth = 2;
        [-1, 1].forEach(function (sd) { for (var k = 0; k < 3; k++) { g.beginPath(); g.moveTo(sd * 20, 58 + k * 6); g.lineTo(sd * 110, 40 + k * 18); g.stroke(); } });
        break;
      case 'furry':
        g.fillStyle = head; g.beginPath();
        for (i = 0; i < 40; i++) { var a = i / 40 * Math.PI * 2, rr = i % 2 ? 100 : 82; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * 1.05); }
        g.fill();
        g.fillStyle = '#9db4c4'; g.beginPath(); g.ellipse(0, 10, 60, 62, 0, 0, 7); g.fill();
        glowEye(-26, -14, 8); glowEye(26, -14, 8);
        mouth(44, 26, 40, '#ffffff');
        break;
      case 'ghost':
        g.fillStyle = rgba(head, 0.92); g.beginPath(); g.moveTo(-85, 110); g.lineTo(-85, -20);
        g.bezierCurveTo(-85, -130, 85, -130, 85, -20); g.lineTo(85, 110);
        for (i = 0; i < 6; i++) g.quadraticCurveTo(85 - i * 28.3 - 14, 80 + (i % 2) * 50, 85 - (i + 1) * 28.3, 110);
        g.fill();
        g.fillStyle = '#000';
        g.beginPath(); g.ellipse(-30, -25, 18, 30, 0.1, 0, 7); g.ellipse(30, -25, 18, 30, -0.1, 0, 7); g.fill();
        g.beginPath(); g.ellipse(0, 45, 26, 40 + Math.sin(t * 9) * 6, 0, 0, 7); g.fill();
        break;
      case 'demon':
        g.fillStyle = '#2a0a06';
        g.beginPath(); g.moveTo(-60, -60); g.quadraticCurveTo(-120, -120, -95, -175); g.quadraticCurveTo(-90, -110, -30, -80); g.fill();
        g.beginPath(); g.moveTo(60, -60); g.quadraticCurveTo(120, -120, 95, -175); g.quadraticCurveTo(90, -110, 30, -80); g.fill();
        g.fillStyle = head; g.beginPath(); g.moveTo(-80, -50); g.quadraticCurveTo(0, -110, 80, -50); g.lineTo(60, 60); g.lineTo(0, 110); g.lineTo(-60, 60); g.closePath(); g.fill();
        g.fillStyle = '#000'; g.beginPath(); g.moveTo(-60, -30); g.lineTo(-12, -10); g.lineTo(-50, 5); g.fill(); g.beginPath(); g.moveTo(60, -30); g.lineTo(12, -10); g.lineTo(50, 5); g.fill();
        glowEye(-36, -10, 8); glowEye(36, -10, 8);
        mouth(48, 22, 52);
        break;
      case 'mummy':
        g.fillStyle = head; g.beginPath(); g.ellipse(0, 0, 78, 98, 0, 0, 7); g.fill();
        g.save(); g.beginPath(); g.ellipse(0, 0, 78, 98, 0, 0, 7); g.clip();
        g.strokeStyle = '#a8986f'; g.lineWidth = 9;
        for (i = 0; i < 9; i++) { g.beginPath(); g.moveTo(-90, -95 + i * 24); g.quadraticCurveTo(0, -80 + i * 24 + (i % 2 ? 12 : -12), 90, -100 + i * 24 + (i % 3) * 8); g.stroke(); }
        g.fillStyle = '#140c04'; g.fillRect(-80, -28, 160, 32); // the gap in the wrappings
        g.restore();
        glowEye(-30, -12, 8); glowEye(30, -12, 8);
        g.fillStyle = '#140c04'; g.beginPath(); g.ellipse(0, 50, 30, 18 + Math.sin(t * 7) * 5, 0, 0, 7); g.fill();
        g.strokeStyle = '#d8cba8'; g.lineWidth = 6; g.beginPath(); g.moveTo(40, 70); g.quadraticCurveTo(80, 110, 60, 150); g.stroke(); // loose strip
        break;
      case 'plant':
        g.fillStyle = '#2a5a1a'; // leaves behind
        [-1, 1].forEach(function (sd) { g.beginPath(); g.ellipse(sd * 95, 60, 70, 24, sd * 0.5, 0, 7); g.fill(); });
        var open = 40 + Math.sin(t * 8) * 12;
        g.fillStyle = '#1a0008'; g.fillRect(-80, -open * 0.5, 160, open);
        [-1, 1].forEach(function (sd) { // top and bottom jaw
          g.fillStyle = head; g.beginPath(); g.ellipse(0, sd * open * 0.5, 95, 70, 0, sd < 0 ? Math.PI : 0, sd < 0 ? 2 * Math.PI : Math.PI); g.fill();
          g.fillStyle = '#c23a5a'; g.beginPath(); g.ellipse(0, sd * open * 0.5, 80, 50, 0, sd < 0 ? Math.PI : 0, sd < 0 ? 2 * Math.PI : Math.PI); g.fill();
          g.fillStyle = '#f2f0c8';
          for (var tt = 0; tt < 9; tt++) { var tx2 = -80 + tt * 20; g.beginPath(); g.moveTo(tx2 - 6, sd * open * 0.5); g.lineTo(tx2 + 6, sd * open * 0.5); g.lineTo(tx2, sd * (open * 0.5 - 28)); g.fill(); }
        });
        glowEye(-40, -open * 0.5 - 42, 8); glowEye(40, -open * 0.5 - 42, 8);
        break;
      case 'squid':
        g.strokeStyle = head; g.lineCap = 'round';
        for (i = 0; i < 8; i++) { // tentacles
          var tx3 = -84 + i * 24, sw = Math.sin(t * 5 + i) * 20;
          g.lineWidth = 18 - Math.abs(i - 3.5) * 2;
          g.beginPath(); g.moveTo(tx3 * 0.7, 40); g.bezierCurveTo(tx3, 90, tx3 * 1.5 + sw, 120, tx3 * 1.3 - sw, 170); g.stroke();
        }
        g.fillStyle = head; g.beginPath(); g.moveTo(-80, 50); g.bezierCurveTo(-100, -60, -40, -150, 0, -150); g.bezierCurveTo(40, -150, 100, -60, 80, 50); g.closePath(); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.12)'; for (i = 0; i < 9; i++) { g.beginPath(); g.arc(-50 + (i * 37) % 100, -110 + (i * 23) % 120, 5, 0, 7); g.fill(); }
        g.fillStyle = '#000'; g.beginPath(); g.ellipse(-36, 0, 22, 16, 0, 0, 7); g.ellipse(36, 0, 22, 16, 0, 0, 7); g.fill();
        glowEye(-36, 0, 9); glowEye(36, 0, 9);
        g.fillStyle = '#1a0a10'; g.beginPath(); g.moveTo(-14, 34); g.lineTo(14, 34); g.lineTo(0, 62); g.fill(); // beak
        break;
      case 'clock':
        g.fillStyle = '#5a4a2a'; g.beginPath(); g.arc(0, 0, 104, 0, 7); g.fill();
        g.fillStyle = head; g.beginPath(); g.arc(0, 0, 92, 0, 7); g.fill();
        g.fillStyle = '#2a2a2a';
        for (i = 0; i < 12; i++) { var ca = i / 12 * Math.PI * 2; g.fillRect(Math.cos(ca) * 80 - 3, Math.sin(ca) * 80 - 3, 6, 6); }
        g.fillStyle = '#111'; g.beginPath(); g.ellipse(-34, -26, 22, 16, 0, 0, 7); g.ellipse(34, -26, 22, 16, 0, 0, 7); g.fill();
        glowEye(-34, -26, 8); glowEye(34, -26, 8);
        g.strokeStyle = '#111'; g.lineWidth = 7; g.lineCap = 'round';
        [t * 6, t * 0.8].forEach(function (ha, k) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.sin(ha) * (k ? 40 : 66), -Math.cos(ha) * (k ? 40 : 66)); g.stroke(); });
        g.fillStyle = '#111'; g.fillRect(-46, 40, 92, 26); // grille mouth
        g.fillStyle = '#ff5a1a'; for (i = 0; i < 6; i++) g.fillRect(-40 + i * 15, 44, 8, 18);
        break;
      case 'clown':
        g.fillStyle = '#e83a2a'; [-1, 1].forEach(function (sd) { for (var k = 0; k < 4; k++) { g.beginPath(); g.arc(sd * (88 + k * 6), -50 + k * 22, 30, 0, 7); g.fill(); } }); // hair
        g.fillStyle = head; g.beginPath(); g.ellipse(0, 0, 82, 98, 0, 0, 7); g.fill();
        g.fillStyle = '#2a4ad8'; [-1, 1].forEach(function (sd) { g.beginPath(); g.moveTo(sd * 32, -62); g.lineTo(sd * 46, -26); g.lineTo(sd * 32, 6); g.lineTo(sd * 18, -26); g.closePath(); g.fill(); });
        g.fillStyle = '#000'; g.beginPath(); g.ellipse(-32, -26, 11, 13, 0, 0, 7); g.ellipse(32, -26, 11, 13, 0, 0, 7); g.fill();
        glowEye(-32, -26, 6); glowEye(32, -26, 6);
        g.fillStyle = '#e8102a'; g.beginPath(); g.arc(0, 8, 17, 0, 7); g.fill();
        g.fillStyle = '#c8102a'; g.beginPath(); g.moveTo(-72, 30); g.quadraticCurveTo(0, 120, 72, 30); g.quadraticCurveTo(0, 80, -72, 30); g.fill(); // painted grin
        mouth(46, 18, 58);
        break;
      default: // eyes: a shadow full of eyes
        var gr = g.createRadialGradient(0, 0, 10, 0, 0, 140);
        gr.addColorStop(0, head); gr.addColorStop(0.8, rgba(head, 0.95)); gr.addColorStop(1, rgba(head, 0));
        g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 140, 0, 7); g.fill();
        var rr2 = MJ.rng(7);
        for (i = 0; i < 13; i++) { glowEye(rr2() * 180 - 90, rr2() * 150 - 95, 4 + rr2() * 7); }
        mouth(60, 24, 70);
    }
    g.restore();
  }

  root.MJDraw = {
    drawMap: drawMap, drawView: drawView, drawObstacles: drawObstacles,
    drawMonster: drawMonster, drawObstacleIcon: drawObstacleIcon, project: project,
    clipToDepth: clipToDepth, mix: mix, rgba: rgba
  };
})(this);
