/* racekit.js: what the racing games share (backseatgrandma, soupdelivery, drawtheline).
 *
 *   RaceKit.road(ctx, view)   the road seen from behind the car, with hills, bends and sprites
 *   RaceKit.car(ctx, ...)     a little car from behind or from the front, drawn in code
 *   RaceKit.steer(el, opts)   one-thumb steering: slide anywhere, arrow keys on a computer
 *   RaceKit.icon(ctx, ...)    an emoji as a ready-made picture (much faster than text)
 *   RaceKit.sfx(name)         short sounds, no files; RaceKit.muteButton(el) turns them off
 *   RaceKit.engine(speed)     a soft hum that follows the speed; 0 = off
 *   RaceKit.text(el, text)    writes to the page only when the text has changed
 *   RaceKit.stage(canvas)     a canvas that fills the window; stage.tick(dt) lowers the sharpness if the device is slow
 *   RaceKit.saves(key)        level saves: stars, best result, what is unlocked
 *   RaceKit.grid(el, ...)     the level buttons with stars
 *
 * World units: the road is 2 wide, x = -1 is its left edge and x = 1 its right edge. */
(function (root) {
  'use strict';
  var CAR_Z = 3;        // how far in front of the camera the player's car drives
  var CAM_H = 2.3, FAR = 95;

  // ---------- pictures ----------
  // Emoji are slow to draw as text when the size changes every frame, so each one is drawn once
  // in three sizes and then only copied. Bottom centre at (x, y), as tall as `size`.
  var icons = {}, SIZES = [48, 128, 320];
  function icon(ctx, char, x, y, size) {
    var k = size > 170 ? 2 : size > 56 ? 1 : 0, key = char + k, cv = icons[key];
    if (!cv) {
      var px = SIZES[k];
      cv = icons[key] = root.document.createElement('canvas');
      cv.width = cv.height = Math.ceil(px * 1.3);
      var c = cv.getContext('2d');
      var T = root.Toons;                 // a drawing from toons.js where there is one
      if (T && T.folk[char]) T.person(c, char, cv.width / 2, px * 1.04, px * 0.95, { arms: 'up' });
      else if (T && T.has(char)) T.draw(c, char, cv.width / 2, px * 0.57, px);
      else {
        c.font = px + 'px system-ui'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = '#000';
        c.fillText(char, cv.width / 2, px * 1.05);
      }
    }
    var full = size * 1.3;
    ctx.drawImage(cv, x - full / 2, y - size * 1.05, full, full);
  }

  // Sky, sun, clouds and hills: drawn once per size and colour set, a little wider than the
  // screen so it can slide sideways in the bends.
  var backs = [];
  function backdrop(w, h, hor, U, C) {
    var hit = backs.filter(function (b) { return b.w === w && b.hor === hor && b.C === C; })[0];
    if (hit) return hit.cv;
    var cv = root.document.createElement('canvas'), c = cv.getContext('2d'), wide = Math.ceil(w * 1.5), i;
    cv.width = wide; cv.height = Math.ceil(hor + 4);
    var sky = c.createLinearGradient(0, 0, 0, hor);
    sky.addColorStop(0, C.sky[0]); sky.addColorStop(1, C.sky[1]);
    c.fillStyle = sky; c.fillRect(0, 0, wide, hor + 4);
    var sx = wide * 0.64, sy = hor * 0.62, sr = 26 * U, glow = c.createRadialGradient(sx, sy, sr * 0.5, sx, sy, sr * 5);
    glow.addColorStop(0, 'rgba(255,250,215,.9)'); glow.addColorStop(0.4, 'rgba(255,250,215,.28)'); glow.addColorStop(1, 'rgba(255,250,215,0)');
    c.fillStyle = glow; c.fillRect(0, 0, wide, hor + 4);
    c.fillStyle = C.sun || '#fff6d0'; c.beginPath(); c.arc(sx, sy, sr, 0, 7); c.fill();
    if (C.stars) for (i = 0; i < 90; i++) { c.globalAlpha = 0.3 + (i * 37 % 10) / 14; c.fillStyle = '#fff'; c.beginPath(); c.arc((i * 197) % wide, (i * 71) % (hor * 0.8), i % 7 ? 1 : 1.8, 0, 7); c.fill(); }
    c.globalAlpha = 1;
    for (i = 0; i < wide / (150 * U); i++) {
      var x = (i * 151 + 40) * U, y = hor * (0.34 + 0.3 * ((i * 37) % 10) / 10), r = (12 + (i * 13) % 11) * U;
      [[0.22, 'rgba(90,110,170,.16)'], [0, C.cloud || 'rgba(255,255,255,.95)']].forEach(function (layer) {
        c.fillStyle = layer[1]; c.beginPath();
        [[0, -0.25, 1.1], [1.15, 0.1, 0.85], [-1.15, 0.15, 0.8], [2, 0.42, 0.5], [-1.95, 0.45, 0.48], [0, 0.45, 0.5], [0.9, 0.5, 0.45], [-0.9, 0.5, 0.45]].forEach(function (b) { c.moveTo(x + b[0] * r, y); c.arc(x + b[0] * r, y + (b[1] + layer[0]) * r, r * b[2], 0, 7); });
        c.fill();
      });
    }
    // far mountains with light on one side, then two rows of hills with trees on them
    var peak = C.peak || ['#a9bfe0', '#c6d6ee', '#fff'], step = 92 * U;
    for (i = -1; i < wide / step + 1; i++) {
      var mx = i * step + (i * 53 % 30) * U, mh = (46 + (i * 41 + 60) % 34) * U, mw = 78 * U;
      c.fillStyle = peak[0]; c.beginPath(); c.moveTo(mx - mw, hor + 4); c.lineTo(mx, hor - mh); c.lineTo(mx + mw, hor + 4); c.fill();
      c.fillStyle = peak[1]; c.beginPath(); c.moveTo(mx, hor - mh); c.lineTo(mx + 8 * U, hor - mh * 0.5); c.lineTo(mx - 6 * U, hor - mh * 0.3); c.lineTo(mx + 10 * U, hor + 4); c.lineTo(mx + mw, hor + 4); c.fill();
      c.fillStyle = peak[2]; c.beginPath(); c.moveTo(mx, hor - mh); c.lineTo(mx + mw * 0.25, hor - mh * 0.75); c.lineTo(mx + 7 * U, hor - mh * 0.8); c.lineTo(mx, hor - mh * 0.68); c.lineTo(mx - 7 * U, hor - mh * 0.8); c.lineTo(mx - mw * 0.25, hor - mh * 0.75); c.fill();
    }
    [[0.62, 24, 10, 70], [1, 11, 8, 45]].forEach(function (l, k) {
      function top(hx) { var a = hx / (l[3] * U) + k * 2; return hor - (l[1] + l[2] * Math.sin(a) + l[2] * 0.6 * Math.sin(a * 2.3 + 1)) * U; }
      c.fillStyle = k ? C.hills : (C.hills2 || C.hills); if (!k && !C.hills2) c.globalAlpha = 0.6; 
      c.beginPath(); c.moveTo(0, hor + 4);
      for (var hx = 0; hx <= wide + 12; hx += 12) c.lineTo(hx, top(hx));
      c.lineTo(wide + 12, hor + 4); c.fill(); c.globalAlpha = 1;
      if (k) for (i = 0; i < wide / (17 * U); i++) if ((i * 29) % 7 < 4) {
        var tx = (i * 17 + (i * 31) % 11) * U, ty = top(tx) + 3 * U, tr = (4 + (i * 13) % 5) * U;
        c.fillStyle = C.woods || 'rgba(30,80,60,.45)'; c.beginPath();
        if (i % 3) c.arc(tx, ty - tr, tr, 0, 7); else { c.moveTo(tx - tr, ty); c.lineTo(tx, ty - tr * 3); c.lineTo(tx + tr, ty); }
        c.fill();
      }
    });
    backs.push({ w: w, hor: hor, C: C, cv: cv });
    if (backs.length > 4) backs.shift();
    return cv;
  }

  // ---------- the road ----------
  // view: { w, h, s, x, curve(i), height(i), length, loop, sprites: [{ s, x, draw(ctx, px, py, u, z) }],
  //         view: height of the picture when the canvas goes on below it (title screens),
  //         car(ctx, px, py, u), tree(i, side) -> { icon, size, x }, colors, finish, speed 0..1 }
  // u is the size on screen of one world unit at that distance.
  var pts = [];
  for (var made = 0; made <= FAR; made++) pts.push({ x: 0, y: 0, u: 0 });
  function wrap(i, n) { return ((i % n) + n) % n; }
  function road(ctx, v) {
    var w = v.w, h = v.h, C = v.colors, fast = v.speed || 0;
    var see = v.view || h;                              // view: fit the picture in this height, the road runs on below it
    var U = Math.min(w / 390, see / 640), hor = Math.round(see * 0.36);
    var f = 480 * U * (1 - 0.1 * fast);                 // the view widens with speed
    var base = Math.floor(v.s), frac = v.s - base, camX = v.x * 0.8, n;
    var back = backdrop(w, h, hor, U, C), slide = w * 0.25 * (1 + Math.max(-1, Math.min(1, v.turn || 0)));
    ctx.drawImage(back, -slide, 0);
    ctx.fillStyle = C.grass[0]; ctx.fillRect(0, hor, w, h - hor);

    var h0 = v.height(base) * (1 - frac) + v.height(base + 1) * frac;
    // The bend builds up from where the car is, so the road under it is always straight ahead.
    // The first piece counts only for the part that is left of it: without that the far road
    // jumps sideways every time the car gets to a new piece.
    var X = 0, dx = 0;
    for (n = 0; n <= FAR; n++) {
      var s = f / Math.max(0.35, n - frac), p = pts[n];
      if (n > CAR_Z) {
        var len = n === CAR_Z + 1 ? 1 - frac : 1, bend = v.curve(base + n - CAR_Z - 1);
        X += dx * len + bend * len * len / 2; dx += bend * len;
      }
      p.x = w / 2 + (X - camX) * s; p.y = hor + (CAM_H - (v.height(base + n - CAR_Z) - h0)) * s; p.u = s;
    }
    function at(z) {              // screen place of a distance in front of the camera
      var k = z + frac, i = Math.max(0, Math.min(FAR - 1, Math.floor(k))), p = pts[i], q = pts[i + 1];
      var u = f / Math.max(0.35, z), m = p.u === q.u ? k - i : Math.max(0, Math.min(1, (u - p.u) / (q.u - p.u)));
      return { x: p.x + (q.x - p.x) * m, y: p.y + (q.y - p.y) * m, u: u };
    }
    var bySeg = {};
    v.sprites.forEach(function (sp) {
      var z = sp.s - v.s;
      if (v.loop) { z = wrap(z, v.length); if (z > v.length - 5) z -= v.length; }
      z += CAR_Z;
      if (z < 0.9 || z >= FAR - 1) return;
      var k = Math.floor(z + frac);
      (bySeg[k] || (bySeg[k] = [])).push({ z: z, sp: sp });
    });
    var carSeg = Math.floor(CAR_Z + frac);

    function quad(p, q, a1, b1, col) {
      ctx.fillStyle = col; ctx.beginPath();
      ctx.moveTo(p.x + a1 * p.u, p.y + 1); ctx.lineTo(p.x + b1 * p.u, p.y + 1);
      ctx.lineTo(q.x + b1 * q.u, q.y - 1); ctx.lineTo(q.x + a1 * q.u, q.y - 1);   // 1 px over the next piece, so no seams show
      ctx.fill();
    }
    for (n = FAR - 1; n >= 0; n--) {
      var a = pts[n], q = pts[n + 1], i = base + n - CAR_Z;  // road marks belong to the car's own distance
      if (q.y < a.y && q.y < h) {
        var band = wrap(i >> 2, 2);
        ctx.fillStyle = C.grass[band]; ctx.fillRect(0, q.y - 1, w, Math.min(h, a.y) - q.y + 2);
        quad(a, q, -1, 1, C.road[band]);
        if (n < 45) { ctx.globalAlpha = 0.1; quad(a, q, -0.62, -0.34, '#14141c'); quad(a, q, 0.34, 0.62, '#14141c'); ctx.globalAlpha = 1; }   // worn by wheels
        var kerb = wrap(i >> 1, 2) ? C.kerb[0] : C.kerb[1];
        quad(a, q, -1.14, -0.99, kerb); quad(a, q, 0.99, 1.14, kerb);
        if (n < 60) { quad(a, q, -0.93, -0.905, C.line); quad(a, q, 0.905, 0.93, C.line); }
        if (wrap(i, 6) < 3) quad(a, q, -0.02, 0.02, C.line);
        var fin = v.finish === undefined ? null : v.loop ? wrap(i - v.finish, v.length) : i - v.finish;
        if (fin === 0 || fin === 1) for (var c = 0; c < 8; c++) quad(a, q, -1 + c / 4, -0.75 + c / 4, (c + fin) % 2 ? '#fff' : '#222');
      }
      var near = Math.max(0, Math.min(1, (n - frac - 0.8) / 2.6));    // things fade as they pass the camera
      if (near > 0 && n < 70 && wrap(i, 8) === 0) {                   // posts along the road: they show the speed
        for (var sd = -1; sd < 2; sd += 2) {
          var bx = a.x + sd * 1.24 * a.u, bw = a.u * 0.05, bh = a.u * 0.34;
          ctx.globalAlpha = near;
          ctx.fillStyle = '#fbf7ec'; ctx.fillRect(bx - bw / 2, a.y - bh, bw, bh);
          ctx.fillStyle = '#e4402f'; ctx.fillRect(bx - bw / 2, a.y - bh * 0.85, bw, bh * 0.24);
        }
        ctx.globalAlpha = 1;
      }
      var rows = w > h ? 3 : 1;                                       // wide screens show more land beside the road
      if (v.tree && near > 0) for (var side = -1; side < 2; side += 2) for (var row = 0; row < rows; row++) {
        var t = v.tree(i + row * 17, side);
        if (!t || a.u < 3) continue;
        var tx = a.x + side * (t.x + row * 2.4) * a.u, big = a.u * t.size;
        if (tx < -big || tx > w + big) continue;
        ctx.globalAlpha = near;
        icon(ctx, t.icon, tx, a.y + big * 0.04, big);
        ctx.globalAlpha = 1;
      }
      if (bySeg[n]) bySeg[n].sort(function (a, b) { return b.z - a.z; }).forEach(function (o) {
        var g = at(o.z);
        ctx.save();
        if (o.z < CAR_Z) ctx.globalAlpha = Math.max(0, (o.z - 0.9) / (CAR_Z - 0.9)) * 0.7;
        o.sp.draw(ctx, g.x + (o.sp.x || 0) * g.u, g.y, g.u, o.z - CAR_Z);
        ctx.restore();
      });
      if (n === carSeg) { var me = at(CAR_Z); v.car(ctx, me.x + v.x * me.u, me.y, me.u); }
    }
    if (fast > 0.55 && !calm) {                          // streaks of wind at the edges at top speed
      ctx.strokeStyle = 'rgba(255,255,255,' + (fast - 0.55) * 0.75 + ')'; ctx.lineWidth = 2; ctx.beginPath();
      for (n = 0; n < 12; n++) {
        var go = (n * 0.37 + v.s * 0.045) % 1, ang = (n % 2 ? 0 : Math.PI) + ((n * 53) % 10 - 5) * 0.13, r1 = w * (0.36 + go * 0.4), r2 = r1 + 22 + go * 60;
        ctx.moveTo(w / 2 + Math.cos(ang) * r1, h * 0.52 + Math.sin(ang) * r1); ctx.lineTo(w / 2 + Math.cos(ang) * r2, h * 0.52 + Math.sin(ang) * r2);
      }
      ctx.stroke();
    }
  }
  var calm = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);

  // Puffs and crumbs: burst(list, x, y, how many, colour, speed), then puffs(ctx, list, dt) every frame.
  function burst(list, x, y, n, color, power, size) {
    for (var i = 0; i < n && list.length < 90; i++) {
      var a = Math.random() * 6.3, v = power * (0.4 + Math.random() * 0.6);
      list.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - power * 0.3, r: (size || 4) * (0.6 + Math.random() * 0.8), life: 0.55, color: color });
    }
  }
  function puffs(ctx, list, dt) {
    for (var i = list.length - 1; i >= 0; i--) {
      var p = list[i]; p.life -= dt;
      if (p.life <= 0) { list.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.r += 9 * dt;
      ctx.globalAlpha = Math.min(1, p.life * 2.2); ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // ---------- a car ----------
  // Bottom centre at (x, y), wd wide. o: { color, lean, front, brake, behind(ctx, wd), roof(ctx, wd), window(ctx, wd) }
  function box(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function part(ctx, fill, x, y, w, h, r) { ctx.fillStyle = fill; box(ctx, x, y, w, h, r); ctx.fill(); }
  function car(ctx, x, y, wd, o) {
    ctx.save(); ctx.translate(x, y); ctx.scale(wd / 100, wd / 100);      // below, the car is 100 wide
    ctx.fillStyle = 'rgba(10,8,30,.32)'; ctx.beginPath(); ctx.ellipse(0, 0, 62, 10, 0, 0, 7); ctx.fill();
    [-1, 1].forEach(function (k) {
      part(ctx, '#17161f', k * 37 - 11, -24, 22, 25, 6); part(ctx, '#34323f', k * 37 - 7, -24, 4, 24, 1); part(ctx, '#34323f', k * 37 + 3, -24, 4, 24, 1);
    });
    ctx.rotate(o.lean || 0);
    if (o.behind) o.behind(ctx, 100);
    // cabin
    part(ctx, o.color, -39, -87, 78, 52, 17); part(ctx, 'rgba(15,5,40,.2)', -39, -87, 78, 52, 17);
    part(ctx, o.color, -36, -88, 72, 12, 6); part(ctx, 'rgba(255,255,255,.4)', -30, -87, 60, 4, 2);
    part(ctx, 'rgba(10,5,30,.45)', -33, -80, 66, 35, 10);
    part(ctx, o.front ? '#cdeefc' : '#31465e', -31, -78, 62, 32, 8);
    if (!o.front) part(ctx, '#4d6b8a', -31, -60, 62, 14, 6);
    if (o.window) o.window(ctx, 100);
    ctx.fillStyle = 'rgba(255,255,255,.34)'; ctx.beginPath(); ctx.moveTo(-23, -78); ctx.lineTo(-9, -78); ctx.lineTo(-18, -46); ctx.lineTo(-31, -46); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-4, -78); ctx.lineTo(0, -78); ctx.lineTo(-9, -46); ctx.lineTo(-13, -46); ctx.fill();
    // mirrors, body
    [-1, 1].forEach(function (k) { part(ctx, o.color, k * 47 - 6, -60, 12, 9, 4); part(ctx, 'rgba(15,5,40,.25)', k * 47 - 6, -55, 12, 4, 2); });
    part(ctx, o.color, -51, -52, 102, 40, 14);
    part(ctx, 'rgba(255,255,255,.18)', -47, -51, 94, 17, 10); part(ctx, 'rgba(255,255,255,.55)', -42, -50, 84, 4, 2);
    part(ctx, 'rgba(15,5,40,.22)', -51, -28, 102, 16, 9);
    if (!o.front) part(ctx, 'rgba(15,5,40,.28)', -30, -44, 60, 1.6, 0.8);
    // bumper, plate, lights
    part(ctx, '#9aa1b2', -53, -20, 106, 10, 5); part(ctx, '#f4f2ec', -53, -21, 106, 6, 3);
    if (!o.front) part(ctx, '#6c7284', 24, -10, 12, 5, 2.5);
    part(ctx, '#2b2350', -17, -38, 34, 14, 3); part(ctx, '#fff', -15.5, -36.5, 31, 11, 2); part(ctx, '#2b2350', -10, -32.5, 20, 3, 1);
    [-1, 1].forEach(function (k) {
      ctx.fillStyle = 'rgba(15,5,40,.35)'; ctx.beginPath(); ctx.arc(k * 38, -34, o.brake ? 10.5 : 9.5, 0, 7); ctx.fill();
      ctx.fillStyle = o.front ? '#fff6b0' : o.brake ? '#ff3b30' : '#c42a34'; ctx.beginPath(); ctx.arc(k * 38, -34, o.brake ? 9 : 8, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.65)'; ctx.beginPath(); ctx.arc(k * 38 - 2.5, -36.5, 2.4, 0, 7); ctx.fill();
      if (o.brake && !o.front) { ctx.fillStyle = 'rgba(255,60,40,.25)'; ctx.beginPath(); ctx.arc(k * 38, -34, 19, 0, 7); ctx.fill(); }
    });
    if (o.roof) o.roof(ctx, 100);
    ctx.restore();
  }

  // ---------- the title screen ----------
  // The game's own road behind the page. paint(ctx, w, h, view, t) every frame while the title is showing;
  // view = where the empty .track element on the page ends, so the car can drive just above the buttons.
  function living(paint) {
    var doc = root.document, page = doc.getElementById('title'), cv = doc.createElement('canvas'), c = cv.getContext('2d', { alpha: false }), track = page.querySelector('.track'), w = 0, h = 0, last = 0, t = 0;
    cv.id = 'living'; cv.setAttribute('aria-hidden', 'true');
    doc.body.insertBefore(cv, doc.body.firstChild);
    function fit() {
      w = root.innerWidth; h = root.innerHeight;
      var d = Math.min(2, root.devicePixelRatio || 1, Math.sqrt(2e6 / (w * h)));
      cv.width = Math.round(w * d); cv.height = Math.round(h * d); c.setTransform(d, 0, 0, d, 0, 0); last = 0;
    }
    function frame(now) {
      root.requestAnimationFrame(frame);
      if (doc.hidden || !page.classList.contains('show') || now - last < 30 || (calm && last)) return;
      t += last ? Math.min(0.1, (now - last) / 1000) : 0; last = now;
      paint(c, w, h, track.getBoundingClientRect().bottom + page.scrollTop, calm ? 2 : t);
    }
    root.addEventListener('resize', fit); fit(); root.requestAnimationFrame(frame);
  }

  // ---------- one-thumb steering ----------
  // Slide anywhere: the car goes where the thumb goes. steer.x is where the player wants the car,
  // steer.down is true while the screen (or space / arrow up) is held.
  function steer(el, opts) {
    var st = { x: 0, down: false }, id = null, px = 0, keys = {};
    var max = opts.max || 0.8;
    function put(x) { st.x = Math.max(-max, Math.min(max, x)); }
    el.addEventListener('pointerdown', function (e) {
      if (id !== null) return;
      e.preventDefault(); id = e.pointerId; px = e.clientX; st.down = true;
      try { el.setPointerCapture(id); } catch (x) { /* already gone */ }
    });
    el.addEventListener('pointermove', function (e) {
      if (e.pointerId !== id) return;
      put(st.x + (e.clientX - px) / (Math.min(root.innerWidth, 480) * 0.26)); px = e.clientX;
    });
    function up(e) { if (e.pointerId === id) { id = null; st.down = !!(keys.ArrowUp || keys[' ']); } }
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    function key(on) {
      return function (e) {
        if (!opts.active()) return;
        if (/^(Arrow(Left|Right|Up)| )$/.test(e.key)) e.preventDefault(); else return;
        keys[e.key] = on; st.down = id !== null || !!(keys.ArrowUp || keys[' ']);
      };
    }
    root.addEventListener('keydown', key(true)); root.addEventListener('keyup', key(false));
    function release() { keys = {}; id = null; st.down = false; }
    root.addEventListener('blur', release);
    st.tick = function (dt) { put(st.x + ((keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0)) * 4 * dt); };
    // A thumb that is already down keeps steering, so a new round does not need a new touch.
    st.reset = function () { st.x = 0; };
    st.release = release;
    return st;
  }

  // ---------- sound ----------
  var ac = null, muted = false;
  try { muted = root.localStorage.getItem('race.mute') === '1'; } catch (e) { /* sound on */ }
  var SOUNDS = {   // [type, from Hz, to Hz, seconds, volume, delay]
    crash: [['sawtooth', 160, 40, 0.35, 0.25], ['square', 90, 30, 0.3, 0.15]],
    good: [['triangle', 660, 660, 0.09, 0.2], ['triangle', 990, 990, 0.14, 0.2, 0.09]],
    bad: [['triangle', 330, 220, 0.25, 0.2]],
    pick: [['sine', 880, 1320, 0.09, 0.18]],
    lap: [['triangle', 523, 523, 0.1, 0.2], ['triangle', 659, 659, 0.1, 0.2, 0.1], ['triangle', 784, 784, 0.2, 0.2, 0.2]],
    call: [['square', 520, 700, 0.1, 0.08], ['square', 600, 480, 0.14, 0.08, 0.12]],
    slosh: [['sine', 260, 120, 0.22, 0.2]],
    meow: [['triangle', 520, 880, 0.12, 0.13], ['triangle', 880, 430, 0.26, 0.13, 0.12]],
    skid: [['sawtooth', 900, 600, 0.3, 0.06]],
    go: [['square', 440, 440, 0.1, 0.1], ['square', 880, 880, 0.25, 0.1, 0.16]]
  };
  function sfx(name) {
    if (muted) return;
    try {
      ac = ac || new (root.AudioContext || root.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      SOUNDS[name].forEach(function (s) {
        var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + (s[5] || 0);
        o.type = s[0]; o.frequency.setValueAtTime(s[1], t); o.frequency.exponentialRampToValueAtTime(s[2], t + s[3]);
        g.gain.setValueAtTime(s[4], t); g.gain.exponentialRampToValueAtTime(0.001, t + s[3]);
        o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + s[3]);
      });
    } catch (e) { /* no sound here */ }
  }
  var hum = null;
  function engine(speed) {
    if (!ac || (muted && !hum)) return;
    try {
      if (!hum) {
        if (!speed) return;
        hum = { o: ac.createOscillator(), g: ac.createGain(), f: ac.createBiquadFilter() };
        hum.o.type = 'sawtooth'; hum.f.type = 'lowpass'; hum.f.frequency.value = 260; hum.g.gain.value = 0;
        hum.o.connect(hum.f); hum.f.connect(hum.g); hum.g.connect(ac.destination); hum.o.start();
      }
      hum.o.frequency.setTargetAtTime(48 + 75 * speed, ac.currentTime, 0.08);
      hum.g.gain.setTargetAtTime(speed && !muted ? 0.035 : 0, ac.currentTime, 0.1);
    } catch (e) { /* no sound here */ }
  }
  function muteButton(b) {
    function draw() { b.textContent = muted ? '🔇' : '🔊'; b.setAttribute('aria-label', muted ? 'Sound on' : 'Sound off'); }
    b.addEventListener('click', function () {
      muted = !muted; draw();
      try { root.localStorage.setItem('race.mute', muted ? '1' : '0'); } catch (e) { /* private mode */ }
    });
    draw();
  }

  // ---------- canvas ----------
  function stage(cv) {
    var st = { ctx: cv.getContext('2d', { alpha: false }), w: 0, h: 0, sharp: 1, dpr: 1 }, slow = 0, seen = 0;
    st.fit = function () {
      st.w = root.innerWidth; st.h = root.innerHeight;
      // never more than about 2.6 million dots: big sharp screens would spend all their time filling them
      var dpr = Math.min(2, root.devicePixelRatio || 1, Math.sqrt(2.6e6 / (st.w * st.h))) * st.sharp;
      st.dpr = dpr;
      cv.style.width = st.w + 'px'; cv.style.height = st.h + 'px';
      cv.width = Math.round(st.w * dpr); cv.height = Math.round(st.h * dpr);
      st.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (st.onfit) st.onfit();
    };
    root.addEventListener('resize', st.fit);
    // Frames that keep taking too long: draw fewer dots. Smooth beats sharp in a race. If that does
    // not help (a phone saving battery shows 30 frames whatever we do), go back to sharp and stay.
    var sum = 0, before = 0, tries = 0;
    st.tick = function (dt) {
      if (dt > 0.2) return;                 // the page was away
      seen++; sum += dt; if (dt > 0.021) slow++;
      if (seen < 45) return;
      var mean = sum / seen, lag = slow > 22;
      if (before && mean > before * 0.88) { st.sharp = 1; tries = 9; st.fit(); }
      else if (lag && tries < 3) { tries++; st.sharp *= 0.75; st.fit(); }
      else lag = false;
      before = lag && tries < 9 ? mean : 0;
      seen = slow = sum = 0;
    };
    return st;
  }

  // ---------- levels ----------
  // old(stars, best, level): points for a level won before points were kept.
  function saves(key, old) {
    var s = null;
    try { s = JSON.parse(root.localStorage.getItem(key)); } catch (e) { /* fresh */ }
    if (!s || !s.stars) s = { stars: {}, best: {} };
    function put() {
      s.points = Object.keys(s.pts).reduce(function (a, k) { return a + s.pts[k]; }, 0);   // read by shared/leaderboard.js
      try { root.localStorage.setItem(key, JSON.stringify(s)); } catch (e) { /* private mode */ }
    }
    if (!s.pts) { s.pts = {}; Object.keys(s.stars).forEach(function (n) { s.pts[n] = old(s.stars[n], s.best[n], Number(n)); }); if (Object.keys(s.stars).length) put(); }
    return {
      points: function () { return s.points || 0; },
      stars: function (n) { return s.stars[n] || 0; },
      best: function (n) { return s.best[n]; },
      total: function () { return Object.keys(s.stars).reduce(function (a, k) { return a + s.stars[k]; }, 0); },
      open: function (n) { return n === 1 || !!s.stars[n - 1] || !!s.stars[n]; },
      // Counts a won level. Returns true when the time is a new best.
      win: function (n, stars, time, points) {
        var first = s.best[n] === undefined, better = first || time < s.best[n];
        if (root.Leaderboard && root.Leaderboard.season) root.Leaderboard.season({ level: n, points: points });
        s.stars[n] = Math.max(s.stars[n] || 0, stars);
        if (better) s.best[n] = time;
        s.pts[n] = Math.max(s.pts[n] || 0, points); put();
        return better && !first;
      }
    };
  }
  function next(save, count) { for (var n = 1; n <= count; n++) if (!save.stars(n)) return n; return count; }
  function text(el, t) { if (el.rkText !== t) { el.rkText = t; el.textContent = t; } }
  function grid(el, save, count, pick) {
    el.innerHTML = '';
    for (var n = 1; n <= count; n++) (function (k) {
      var b = root.document.createElement('button');
      b.textContent = k; b.disabled = !save.open(k);
      if (save.stars(k)) b.setAttribute('data-stars', '⭐⭐⭐'.slice(0, save.stars(k)));
      if (k === next(save, count) && !save.stars(k)) b.className = 'next';
      b.setAttribute('aria-label', 'Level ' + k + ', ' + save.stars(k) + ' stars');
      b.addEventListener('click', function () { pick(k); });
      el.appendChild(b);
    })(n);
  }

  root.RaceKit = { road: road, car: car, living: living, icon: icon, burst: burst, puffs: puffs, engine: engine, text: text, box: box, steer: steer, sfx: sfx, muteButton: muteButton,
    stage: stage, saves: saves, next: next, grid: grid };
})(window);
