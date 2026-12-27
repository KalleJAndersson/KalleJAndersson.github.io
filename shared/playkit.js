/* playkit.js: what the sports and merge games share (puttitthere, bellycurling, littlebigbang, moomeetsquack),
 * and the duels and card games (knockitoff, sofasogood, goingup, royalflush).
 *
 *   PlayKit.stage(canvas)        a canvas that fills the window; stage.tick(dt) lowers the sharpness on a slow device
 *   stage.still(draw), paint()   the part of the picture that stands still
 *   PlayKit.loop(fn)             fn(dt, time) every frame; { start, stop }; long gaps are cut to 1/20 s
 *   PlayKit.pic(key, w, h, draw) a drawing made once and then only copied (fast); PlayKit.dropPics() after a resize
 *   PlayKit.box / burst / puffs  rounded box, particles
 *   PlayKit.sounds({...}), sfx(name, pitch), muteButton(el)   short sounds, no files
 *   PlayKit.text, toast, count   write to the page only when something changed
 *   PlayKit.levels(key)          level saves: stars and points per level, total points for the leaderboard
 *   PlayKit.grid(el, ...)        the level buttons with stars
 *   PlayKit.share(url, text, button)
 *
 * Anything drawn every frame should be a pic() or simple shapes: no emoji text, no blur, no shadowBlur,
 * no new gradients. That is what makes a game slow on a phone. */
(function (root) {
  'use strict';
  var doc = root.document;
  var calm = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);

  // ---------- canvas ----------
  function stage(cv) {
    var st = { cv: cv, ctx: cv.getContext('2d', { alpha: false }), w: 0, h: 0, dpr: 1, onfit: null, back: null }, full = 1, sharp = 1;
    function size() {
      st.dpr = full * sharp; cv.width = Math.round(st.w * st.dpr); cv.height = Math.round(st.h * st.dpr);
      st.ctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
    }
    st.fit = function () {
      st.w = root.innerWidth; st.h = root.innerHeight;
      // never more than about 2.6 million dots, so a big sharp screen does not spend its time filling them
      full = Math.min(2, root.devicePixelRatio || 1, Math.sqrt(2.6e6 / (st.w * st.h)));
      cv.style.width = st.w + 'px'; cv.style.height = st.h + 'px';
      size(); if (st.onfit) st.onfit();
    };
    // Everything that stands still: draw(ctx) once, then st.paint() copies it as the start of a frame.
    // It stays as it is when only the sharpness changes, so that never costs a slow frame.
    st.still = function (draw) {
      var b = st.back || (st.back = doc.createElement('canvas')), w = Math.round(st.w * full), h = Math.round(st.h * full);
      if (b.width !== w || b.height !== h) { b.width = w; b.height = h; }
      var c = b.getContext('2d', { alpha: false }); c.setTransform(full, 0, 0, full, 0, 0); draw(c);
    };
    st.paint = function () {
      st.ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (st.back.width === cv.width) st.ctx.drawImage(st.back, 0, 0); else st.ctx.drawImage(st.back, 0, 0, cv.width, cv.height);
      st.ctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
    };
    root.addEventListener('resize', function () { if (root.innerWidth !== st.w || root.innerHeight !== st.h) st.fit(); });
    // Frames that keep taking too long: draw fewer dots. If that does not help (a phone saving
    // battery shows 30 frames whatever we do), go back to sharp and stay there.
    var seen = 0, sum = 0, slow = 0, before = 0, tries = 0;
    st.tick = function (dt) {
      if (dt > 0.2 || tries > 8) return;
      seen++; sum += dt; if (dt > 0.021) slow++;
      if (seen < 45) return;
      var mean = sum / seen, lag = slow > 22;
      if (before && mean > before * 0.88) { sharp = 1; tries = 9; size(); }
      else if (lag && tries < 3) { tries++; sharp *= 0.75; size(); }
      else lag = false;
      before = lag && tries < 9 ? mean : 0;
      seen = slow = sum = 0;
    };
    return st;
  }
  function loop(fn, st) {
    var raf = 0, last = 0, time = 0;
    function frame(now) {
      raf = root.requestAnimationFrame(frame);
      var dt = Math.max(0, (now - last) / 1000); last = now;
      if (st) st.tick(dt);
      dt = Math.min(0.05, dt); time += dt;
      fn(dt, time);
    }
    return {
      start: function () { if (!raf) { last = root.performance.now(); raf = root.requestAnimationFrame(frame); } },
      stop: function () { root.cancelAnimationFrame(raf); raf = 0; }
    };
  }

  // ---------- ready-made pictures ----------
  var pics = {};
  // w and h in CSS pixels; draw(ctx) works in the same pixels. res: dots per pixel.
  function pic(key, w, h, draw, res) {
    var p = pics[key];
    if (p) return p;
    p = pics[key] = doc.createElement('canvas');
    res = res || 2;
    p.width = Math.max(1, Math.ceil(w * res)); p.height = Math.max(1, Math.ceil(h * res));
    var c = p.getContext('2d'); c.scale(res, res); draw(c);
    return p;
  }
  function dropPics() { pics = {}; }
  function box(c, x, y, w, h, r) {
    var a = r, b = r, d = r, e = r;
    if (typeof r === 'object') { a = r[0]; b = r[1]; d = r[2]; e = r[3]; }   // top left, top right, bottom right, bottom left
    c.beginPath(); c.moveTo(x + a, y);
    c.arcTo(x + w, y, x + w, y + h, b); c.arcTo(x + w, y + h, x, y + h, d);
    c.arcTo(x, y + h, x, y, e); c.arcTo(x, y, x + w, y, a); c.closePath();
  }
  function disc(c, x, y, r, color) { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); }
  function oval(c, x, y, rx, ry, color, rot) { c.fillStyle = color; c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, 6.2832); c.fill(); }

  // The helper's hand, for showing a new player the move: fingertip at x, y, leaning in from the right edge. press: 0 hovering, 1 touching.
  function hand(c, x, y, size, press, alpha) {
    var p = pic('hand', 80, 100, function (d) {
      d.translate(40, 4); d.lineJoin = 'round';
      function shape(grow, color) {
        d.fillStyle = color;
        [[-9, 0, 18, 62, 9], [6, 32, 16, 34, 8], [19, 36, 14, 30, 7], [-9, 42, 42, 36, 13]].forEach(function (b) { box(d, b[0] - grow, b[1] - grow, b[2] + grow * 2, b[3] + grow * 2, b[4] + grow); d.fill(); });
        d.save(); d.translate(-7, 62); d.rotate(-0.65); box(d, -8 - grow, -26 - grow, 16 + grow * 2, 34 + grow * 2, 8 + grow); d.fill(); d.restore();
      }
      shape(3.5, '#2b2350'); shape(0, '#fff');
      d.strokeStyle = 'rgba(43,35,80,.35)'; d.lineWidth = 2.5; d.lineCap = 'round';
      [[7, 46, 60], [20, 48, 60]].forEach(function (l) { d.beginPath(); d.moveTo(l[0], l[1]); d.lineTo(l[0], l[2]); d.stroke(); });
      box(d, -9, 76, 40, 13, 5); d.fillStyle = '#ffcf4a'; d.fill(); d.strokeStyle = '#2b2350'; d.lineWidth = 3.5; d.stroke();
    }, 3), k = size / 100 * (1.14 - 0.14 * press), was = c.globalAlpha;
    if (alpha === undefined) alpha = 1;
    if (press > 0.5) { c.globalAlpha = was * alpha * 0.9; c.strokeStyle = '#ffcf4a'; c.lineWidth = 4; c.beginPath(); c.arc(x, y, size * 0.24, 0, 6.2832); c.stroke(); }
    c.globalAlpha = was * alpha;
    c.save(); c.translate(x, y + (1 - press) * size * 0.1); c.rotate(-0.3 + 1.1 * ease(x / root.innerWidth, 0.6, 0.95)); c.drawImage(p, -40 * k, -4 * k, 80 * k, 100 * k); c.restore();
    c.globalAlpha = was;
  }
  // How far along a helper's loop is between two moments, soft at both ends.
  function ease(t, from, to) { t = Math.max(0, Math.min(1, (t - from) / (to - from))); return t * t * (3 - 2 * t); }

  function burst(list, x, y, n, color, power, size, fall) {
    if (calm) n = Math.ceil(n / 3);
    for (var i = 0; i < n && list.length < 140; i++) {
      var a = Math.random() * 6.3, v = power * (0.35 + Math.random() * 0.65);
      list.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: size * (0.5 + Math.random() * 0.8), t: 0, life: 0.45 + Math.random() * 0.4,
        fall: fall === undefined ? 300 : fall, color: Array.isArray(color) ? color[i % color.length] : color });
    }
  }
  function puffs(c, list, dt) {
    for (var i = list.length - 1; i >= 0; i--) {
      var p = list[i]; p.t += dt;
      if (p.t >= p.life) { list[i] = list[list.length - 1]; list.pop(); continue; }
      p.vx *= 1 - 1.5 * dt; p.vy = p.vy * (1 - 1.5 * dt) + p.fall * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      c.globalAlpha = Math.min(1, (1 - p.t / p.life) * 2);
      disc(c, p.x, p.y, p.r * (1 - 0.4 * p.t / p.life), p.color);
    }
    c.globalAlpha = 1;
  }

  // ---------- sound ----------
  // { name: [[type, from Hz, to Hz, seconds, volume, delay], ...] }
  var ac = null, list = {}, muted = false;
  try { muted = root.localStorage.getItem('play.mute') === '1'; } catch (e) { /* sound on */ }
  function wake() {      // phones only let sound start from a touch
    if (muted) return;
    try { ac = ac || new (root.AudioContext || root.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { /* no sound here */ }
  }
  ['pointerup', 'keydown'].forEach(function (t) { root.addEventListener(t, wake, { passive: true }); });
  function sounds(o) { for (var k in o) list[k] = o[k]; }
  function sfx(name, pitch, loud) {
    if (muted || !ac || ac.state !== 'running' || !list[name]) return;
    pitch = pitch || 1; loud = loud === undefined ? 1 : loud;
    if (loud < 0.02) return;
    list[name].forEach(function (s) {
      var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + (s[5] || 0);
      o.type = s[0]; o.frequency.setValueAtTime(s[1] * pitch, t); o.frequency.exponentialRampToValueAtTime(s[2] * pitch, t + s[3]);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(s[4] * loud, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0008, t + s[3]);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + s[3] + 0.02);
    });
  }
  function muteButton(b) {
    function draw() { b.textContent = muted ? '🔇' : '🔊'; b.setAttribute('aria-label', muted ? 'Sound on' : 'Sound off'); }
    b.addEventListener('click', function () {
      muted = !muted; draw(); wake();
      try { root.localStorage.setItem('play.mute', muted ? '1' : '0'); } catch (e) { /* private mode */ }
    });
    draw();
  }
  function buzz(ms) { if (!muted && root.navigator.vibrate) root.navigator.vibrate(ms); }

  // ---------- page ----------
  function text(el, t) { t = String(t); if (el.pkText !== t) { el.pkText = t; el.textContent = t; } }
  function toast(el, t) { el.textContent = t; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); }
  function show(name) {
    [].forEach.call(doc.querySelectorAll('.screen'), function (s) { s.classList.toggle('show', s.id === name); });
    doc.body.classList.toggle('playing', name === 'play');     // hides the 🏆 tab during a round
  }
  function share(url, words, button) {
    if (root.Mailbox && root.Mailbox.shorten) root.Mailbox.shorten(url, function (short) { send(short, words, button); }); else send(url, words, button);
  }
  function send(url, words, button) {
    function said(t) { if (!button) return; var old = button.getAttribute('data-label') || button.textContent; button.setAttribute('data-label', old); button.textContent = t; setTimeout(function () { button.textContent = old; }, 1800); }
    var phone = root.matchMedia && root.matchMedia('(pointer: coarse)').matches;
    if (phone && root.navigator.share) { root.navigator.share({ text: words, url: url }).catch(function (e) { if (e && e.name === 'NotAllowedError') said('Tap again'); /* else closed */ }); return; }
    var all = words + ' ' + url;
    if (root.navigator.clipboard && root.navigator.clipboard.writeText) root.navigator.clipboard.writeText(all).then(function () { said('✓ Link copied'); }, function () { root.prompt('Copy this link', all); });
    else root.prompt('Copy this link', all);
  }

  // ---------- levels ----------
  function levels(key) {
    var s = null;
    try { s = JSON.parse(root.localStorage.getItem(key)); } catch (e) { /* fresh */ }
    if (!s || !s.stars || !s.pts) s = { stars: {}, pts: {}, best: {}, points: 0 };
    function put() {
      s.points = Object.keys(s.pts).reduce(function (a, k) { return a + s.pts[k]; }, 0);   // read by shared/leaderboard.js
      try { root.localStorage.setItem(key, JSON.stringify(s)); } catch (e) { /* private mode */ }
    }
    return {
      data: s, put: put,
      points: function () { return s.points || 0; },
      stars: function (n) { return s.stars[n] || 0; },
      best: function (n) { return s.best[n]; },
      total: function () { return Object.keys(s.stars).reduce(function (a, k) { return a + s.stars[k]; }, 0); },
      open: function (n) { return n === 1 || !!s.stars[n - 1] || !!s.stars[n]; },
      next: function (count) { for (var n = 1; n <= count; n++) if (!s.stars[n]) return n; return count; },
      // Counts a won level; best: the highest is kept. Returns true for a new best.
      win: function (n, stars, points, best) {
        var better = !(s.pts[n] >= points);
        if (root.Leaderboard && root.Leaderboard.season) root.Leaderboard.season({ level: n, points: points });
        s.stars[n] = Math.max(s.stars[n] || 0, stars); s.pts[n] = Math.max(s.pts[n] || 0, points);
        if (better) s.best[n] = best;
        put(); return better;
      }
    };
  }
  function grid(el, save, count, pick) {
    el.textContent = '';
    var next = save.next(count);
    for (var n = 1; n <= count; n++) (function (k) {
      var b = doc.createElement('button');
      b.textContent = k; b.disabled = !save.open(k);
      if (save.stars(k)) b.setAttribute('data-stars', '★★★'.slice(0, save.stars(k)));
      if (k === next && !save.stars(k)) b.className = 'next';
      b.setAttribute('aria-label', 'Level ' + k + ', ' + save.stars(k) + ' stars');
      b.addEventListener('click', function () { pick(k); });
      el.appendChild(b);
    })(n);
  }
  function stars(n) { return [1, 2, 3].map(function (k) { return '<i class="' + (k <= n ? 'on' : '') + '" style="animation-delay:' + (k * 0.14) + 's">★</i>'; }).join(''); }

  root.PlayKit = { stage: stage, loop: loop, pic: pic, dropPics: dropPics, box: box, disc: disc, oval: oval, hand: hand, ease: ease, burst: burst, puffs: puffs, calm: calm,
    sounds: sounds, sfx: sfx, muteButton: muteButton, buzz: buzz, text: text, toast: toast, show: show, share: share, levels: levels, grid: grid, stars: stars };
})(window);
