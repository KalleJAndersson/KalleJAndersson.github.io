/* racekit.js: what the racing games share (backseatgrandma, soupdelivery, drawtheline).
 *
 *   RaceKit.road(ctx, view)   the road seen from behind the car, with hills, bends and sprites
 *   RaceKit.car(ctx, ...)     a little car from behind or from the front, drawn in code
 *   RaceKit.steer(el, opts)   one-thumb steering: slide anywhere, arrow keys on a computer
 *   RaceKit.sfx(name)         short sounds, no files; RaceKit.muteButton(el) turns them off
 *   RaceKit.stage(canvas)     a canvas that fills the window, sharp on phones
 *   RaceKit.saves(key)        level saves: stars, best result, what is unlocked
 *   RaceKit.grid(el, ...)     the level buttons with stars
 *
 * World units: the road is 2 wide, x = -1 is its left edge and x = 1 its right edge. */
(function (root) {
  'use strict';
  var CAR_Z = 3;        // how far in front of the camera the player's car drives
  var CAM_H = 2.3, FAR = 95;

  // ---------- the road ----------
  // view: { w, h, s, x, curve(i), height(i), length, loop, sprites: [{ s, x, draw(ctx, px, py, u, z) }],
  //         car(ctx, px, py, u), tree(i, side) -> emoji or '', colors, finish }
  // u is the size on screen of one world unit at that distance.
  function road(ctx, v) {
    var w = v.w, h = v.h, C = v.colors;
    var U = Math.min(w / 390, h / 640), f = 480 * U, hor = h * 0.36;
    var base = Math.floor(v.s), frac = v.s - base, camX = v.x * 0.8;
    var sky = ctx.createLinearGradient(0, 0, 0, hor);
    sky.addColorStop(0, C.sky[0]); sky.addColorStop(1, C.sky[1]);
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
    // far hills slide the other way in bends
    var turn = v.turn || 0;
    ctx.fillStyle = C.hills;
    ctx.beginPath(); ctx.moveTo(0, hor + 40);
    for (var hx = 0; hx <= w + 20; hx += 20) {
      var a = (hx + turn * 260) / (90 * U);
      ctx.lineTo(hx, hor - (18 + 14 * Math.sin(a) + 9 * Math.sin(a * 2.3 + 1)) * U);
    }
    ctx.lineTo(w, hor + 40); ctx.fill();
    ctx.fillStyle = C.grass[0]; ctx.fillRect(0, hor, w, h - hor);

    var h0 = v.height(base) * (1 - frac) + v.height(base + 1) * frac;
    // The bend and hills build up from where the car is, so the road under it is always straight ahead.
    var pts = [], X = 0, dx = 0, n;
    for (n = 0; n <= FAR; n++) {
      var z = n - frac, s = f / Math.max(0.35, z);
      if (n > 3) { dx += v.curve(base + n - 3); X += dx; }
      pts.push({ x: w / 2 + (X - camX) * s, y: hor + (CAM_H - (v.height(base + n - 3) - h0)) * s, u: s });
    }
    function at(z) {              // screen place of a distance in front of the camera
      var k = z + frac, i = Math.max(0, Math.min(FAR - 1, Math.floor(k))), t = k - i, p = pts[i], q = pts[i + 1];
      var u = f / Math.max(0.35, z), m = p.u === q.u ? t : Math.max(0, Math.min(1, (u - p.u) / (q.u - p.u)));
      return { x: p.x + (q.x - p.x) * m, y: p.y + (q.y - p.y) * m, u: u };
    }
    var bySeg = {};
    v.sprites.forEach(function (sp) {
      var z = sp.s - v.s;
      if (v.loop) { z = ((z % v.length) + v.length) % v.length; if (z > v.length - 5) z -= v.length; }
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
      var p = pts[n], q = pts[n + 1], i = base + n - 3;  // road marks belong to the car's own distance
      if (q.y < p.y) {
        var band = (((i >> 2) % 2) + 2) % 2;
        ctx.fillStyle = C.grass[band]; ctx.fillRect(0, q.y - 1, w, p.y - q.y + 2);
        quad(p, q, -1.14, 1.14, (((i >> 1) % 2) + 2) % 2 ? C.kerb[0] : C.kerb[1]);
        quad(p, q, -1, 1, C.road[band]);
        if ((((i % 6) + 6) % 6) < 3) quad(p, q, -0.02, 0.02, C.line);
        var fin = v.finish === undefined ? null : v.loop ? ((i - v.finish) % v.length + v.length) % v.length : i - v.finish;
        if (fin === 0 || fin === 1) for (var c = 0; c < 8; c++) quad(p, q, -1 + c / 4, -0.75 + c / 4, (c + fin) % 2 ? '#fff' : '#222');
      }
      if (v.tree && n > 2) [-1, 1].forEach(function (side) {
        var t = v.tree(i, side);
        if (!t || p.u < 3) return;
        var big = p.u * t.size;
        ctx.globalAlpha = n < 5 ? 0.5 : 1;
        ctx.font = big + 'px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = '#000';
        ctx.fillText(t.icon, p.x + side * t.x * p.u, p.y + big * 0.08);
        ctx.globalAlpha = 1;
      });
      if (bySeg[n]) bySeg[n].sort(function (a, b) { return b.z - a.z; }).forEach(function (o) {
        var g = at(o.z);
        ctx.save();
        if (o.z < CAR_Z) ctx.globalAlpha = Math.max(0, (o.z - 0.9) / (CAR_Z - 0.9)) * 0.7;
        o.sp.draw(ctx, g.x + (o.sp.x || 0) * g.u, g.y, g.u, o.z - CAR_Z);
        ctx.restore();
      });
      if (n === carSeg) { var me = at(CAR_Z); v.car(ctx, me.x + v.x * me.u, me.y, me.u); }
    }
  }

  // ---------- a car ----------
  // Bottom centre at (x, y), wd wide. o: { color, lean, front, brake, ghost, roof(ctx, wd), window(ctx, wd) }
  function box(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function car(ctx, x, y, wd, o) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(0, 0, wd * 0.58, wd * 0.09, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#1c1c22';
    [-1, 1].forEach(function (k) { box(ctx, k * wd * 0.36 - wd * 0.1, -wd * 0.2, wd * 0.2, wd * 0.21, wd * 0.05); ctx.fill(); });
    ctx.rotate(o.lean || 0);
    // cabin, then body
    ctx.fillStyle = o.color; box(ctx, -wd * 0.38, -wd * 0.86, wd * 0.76, wd * 0.5, wd * 0.16); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.14)'; box(ctx, -wd * 0.38, -wd * 0.86, wd * 0.76, wd * 0.5, wd * 0.16); ctx.fill();
    ctx.fillStyle = o.front ? '#cfeaf5' : '#2a3a4a'; box(ctx, -wd * 0.31, -wd * 0.79, wd * 0.62, wd * 0.32, wd * 0.09); ctx.fill();
    if (o.window) o.window(ctx, wd);
    ctx.fillStyle = o.color; box(ctx, -wd * 0.5, -wd * 0.5, wd, wd * 0.38, wd * 0.12); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.25)'; box(ctx, -wd * 0.44, -wd * 0.48, wd * 0.88, wd * 0.07, wd * 0.03); ctx.fill();
    ctx.fillStyle = '#e8e4da'; box(ctx, -wd * 0.5, -wd * 0.2, wd, wd * 0.08, wd * 0.04); ctx.fill();
    ctx.fillStyle = o.front ? '#fff6b0' : o.brake ? '#ff3b30' : '#a8262a';
    [-1, 1].forEach(function (k) { ctx.beginPath(); ctx.arc(k * wd * 0.37, -wd * 0.33, wd * (o.brake ? 0.085 : 0.07), 0, 7); ctx.fill(); });
    if (o.roof) o.roof(ctx, wd);
    ctx.restore();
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
      put(st.x + (e.clientX - px) / (Math.min(root.innerWidth, 480) * 0.3)); px = e.clientX;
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
    st.tick = function (dt) { put(st.x + ((keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0)) * 2.6 * dt); };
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
    var st = { ctx: cv.getContext('2d'), w: 0, h: 0 };
    st.fit = function () {
      var dpr = Math.min(2, root.devicePixelRatio || 1);
      st.w = root.innerWidth; st.h = root.innerHeight;
      cv.style.width = st.w + 'px'; cv.style.height = st.h + 'px';
      cv.width = Math.round(st.w * dpr); cv.height = Math.round(st.h * dpr);
      st.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (st.onfit) st.onfit();
    };
    root.addEventListener('resize', st.fit);
    return st;
  }

  // ---------- levels ----------
  function saves(key) {
    var s = null;
    try { s = JSON.parse(root.localStorage.getItem(key)); } catch (e) { /* fresh */ }
    if (!s || !s.stars) s = { stars: {}, best: {} };
    return {
      stars: function (n) { return s.stars[n] || 0; },
      best: function (n) { return s.best[n]; },
      total: function () { return Object.keys(s.stars).reduce(function (a, k) { return a + s.stars[k]; }, 0); },
      open: function (n) { return n === 1 || !!s.stars[n - 1] || !!s.stars[n]; },
      // Counts a won level. Returns true when the time is a new best.
      win: function (n, stars, time) {
        var first = s.best[n] === undefined, better = first || time < s.best[n];
        s.stars[n] = Math.max(s.stars[n] || 0, stars);
        if (better) s.best[n] = time;
        try { root.localStorage.setItem(key, JSON.stringify(s)); } catch (e) { /* private mode */ }
        return better && !first;
      }
    };
  }
  function next(save, count) { for (var n = 1; n <= count; n++) if (!save.stars(n)) return n; return count; }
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

  root.RaceKit = { road: road, car: car, box: box, steer: steer, sfx: sfx, muteButton: muteButton,
    stage: stage, saves: saves, next: next, grid: grid };
})(window);
