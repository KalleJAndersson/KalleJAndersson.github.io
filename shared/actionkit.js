/* actionkit.js: what the action games share (dustbunny, fishinafish, chillhill, beatthegrumps).
 * Made so that nothing slow happens while playing: everything is drawn once into a small
 * picture (sprite) and then only copied, and the sharpness goes down if a device is too slow.
 *
 *   ActionKit.stage(canvas)            a canvas that fills the window: { ctx, w, h, dpr }, onfit()
 *   ActionKit.loop(stage, step, draw)  calls step(dt) and draw() every frame; .start() .stop()
 *   ActionKit.sprite(key, size, paint) a picture painted once, 0,0 in its middle
 *   ActionKit.put(ctx, sprite, x, y, scale, angle, flip)
 *   ActionKit.label(ctx, text, x, y, size, color)   text as a ready-made picture
 *   ActionKit.fx()                     puffs and floating words, with a fixed ceiling
 *   ActionKit.stick(el, active)        one-thumb steering: touch anywhere and pull, mouse, arrow keys
 *   ActionKit.sounds({name: [...]})    short sounds, no files; ActionKit.sfx(name), ActionKit.tone(...)
 *   ActionKit.path(points)             a road of straight pieces: at(distance) -> {x, y, a}
 *   ActionKit.box / dot / text / screens / mute */
(function (root) {
  'use strict';
  var doc = root.document, TAU = Math.PI * 2;
  var FONT = 'ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", "Nunito", system-ui, sans-serif';

  // ---------- canvas ----------
  function stage(cv) {
    var st = { cv: cv, ctx: cv.getContext('2d', { alpha: false }), w: 0, h: 0, sharp: 1, dpr: 1 };
    var slow = 0, seen = 0, sum = 0, before = 0, tries = 0;
    st.fit = function () {
      st.w = root.innerWidth; st.h = root.innerHeight;
      // never more than about 2.6 million dots: big sharp screens would spend all their time filling them
      st.dpr = Math.min(2, root.devicePixelRatio || 1, Math.sqrt(2.6e6 / (st.w * st.h))) * st.sharp;
      cv.style.width = st.w + 'px'; cv.style.height = st.h + 'px';
      cv.width = Math.round(st.w * st.dpr); cv.height = Math.round(st.h * st.dpr);
      st.home();
      if (st.onfit) st.onfit();
    };
    st.home = function () { st.ctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0); };
    root.addEventListener('resize', st.fit);
    // Frames that keep taking too long: draw fewer dots. If that does not help (a phone saving
    // battery shows 30 frames whatever we do), go back to sharp and stay there.
    st.tick = function (dt) {
      if (dt > 0.2) return;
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
  function loop(st, step, draw) {
    var on = false, last = 0;
    function frame(now) {
      if (!on) return;
      var dt = Math.max(0, (now - last) / 1000); last = now;
      st.tick(dt);
      dt = Math.min(0.1, dt);
      for (var left = dt; left > 1e-6; left -= 1 / 40) step(Math.min(left, 1 / 40));
      draw(dt);
      root.requestAnimationFrame(frame);
    }
    return {
      start: function () { if (on) return; on = true; root.requestAnimationFrame(function (t) { last = t; frame(t); }); },
      stop: function () { on = false; }
    };
  }

  // ---------- pictures ----------
  var sprites = {};
  function canvas(w, h) { var c = doc.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
  // paint(c) draws around 0,0 inside a square of `size`. res: dots per unit, 2 is sharp on phones.
  function sprite(key, size, paint, res) {
    var s = sprites[key];
    if (s) return s;
    res = res || 2;
    var cv = canvas(size * res, size * res), c = cv.getContext('2d');
    c.scale(res, res); c.translate(size / 2, size / 2); c.lineJoin = c.lineCap = 'round';
    paint(c);
    s = sprites[key] = { cv: cv, size: size };
    // A half and a quarter size copy: shrinking a big picture every frame is slow and flickers.
    s.small = size * res > 120 ? half(cv) : null;
    s.tiny = s.small && size * res > 240 ? half(s.small) : null;
    s.res = res;
    return s;
  }
  function half(cv) { var h = canvas(cv.width / 2, cv.height / 2); h.getContext('2d').drawImage(cv, 0, 0, h.width, h.height); return h; }
  function put(ctx, s, x, y, scale, angle, flip) {
    var d = s.size * scale, need = d * 2, cv = s.cv;
    if (s.small && need <= cv.width * 0.5) cv = s.tiny && need <= cv.width * 0.25 ? s.tiny : s.small;
    if (!angle && !flip) { ctx.drawImage(cv, x - d / 2, y - d / 2, d, d); return; }
    ctx.save(); ctx.translate(x, y); if (angle) ctx.rotate(angle); if (flip) ctx.scale(-1, 1);
    ctx.drawImage(cv, -d / 2, -d / 2, d, d); ctx.restore();
  }
  // Words: painted once per text and colour. The oldest go when there are many.
  var words = new Map();
  function label(ctx, text, x, y, size, color, edge) {
    var key = text + '|' + color + '|' + (edge || ''), w = words.get(key);
    if (!w) {
      var cv = canvas(4, 4), c = cv.getContext('2d'), f = '900 48px ' + FONT;
      c.font = f;
      cv.width = Math.ceil(c.measureText(text).width) + 24; cv.height = 72;
      c.font = f; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      c.lineWidth = 11; c.strokeStyle = edge || 'rgba(20,20,35,.75)'; c.strokeText(text, cv.width / 2, 38);
      c.fillStyle = color || '#fff'; c.fillText(text, cv.width / 2, 38);
      w = cv; words.set(key, w);
      if (words.size > 120) words.delete(words.keys().next().value);
    }
    var k = size / 48;
    ctx.drawImage(w, x - w.width * k / 2, y - w.height * k / 2, w.width * k, w.height * k);
  }

  // ---------- puffs and floating words ----------
  function fx() {
    var P = [], T = [];
    return {
      burst: function (x, y, n, colors, power, size, up) {
        for (var i = 0; i < n && P.length < 140; i++) {
          var a = Math.random() * TAU, v = power * (0.35 + Math.random() * 0.65);
          P.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (up || 0), r: size * (0.5 + Math.random() * 0.8), life: 0.4 + Math.random() * 0.35, g: up ? 400 : 0, color: colors[i % colors.length] });
        }
      },
      say: function (text, x, y, size, color) { if (T.length > 14) T.shift(); T.push({ text: text, x: x, y: y, size: size, color: color, t: 0 }); },
      clear: function () { P.length = T.length = 0; },
      draw: function (ctx, dt) {
        var i, p, j = 0;
        for (i = 0; i < P.length; i++) {
          p = P[i]; p.life -= dt;
          if (p.life <= 0) continue;
          P[j++] = p;
          p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.vx *= 1 - 2 * dt; if (!p.g) p.vy *= 1 - 2 * dt;
          ctx.globalAlpha = Math.min(1, p.life * 3); ctx.fillStyle = p.color;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r * Math.min(1, p.life * 3), 0, TAU); ctx.fill();
        }
        P.length = j; j = 0;
        for (i = 0; i < T.length; i++) {
          p = T[i]; p.t += dt;
          if (p.t > 1) continue;
          T[j++] = p;
          var grow = p.t < 0.12 ? 0.5 + p.t / 0.12 * 0.65 : p.t < 0.2 ? 1.15 - (p.t - 0.12) * 1.9 : 1;
          ctx.globalAlpha = Math.min(1, (1 - p.t) * 3);
          label(ctx, p.text, p.x, p.y - p.t * 34, p.size * grow, p.color);
        }
        T.length = j; ctx.globalAlpha = 1;
      }
    };
  }

  // ---------- one-thumb steering ----------
  // st.x, st.y: the direction, at most 1 long. Touch anywhere and pull; a mouse just points
  // (away from the middle of the window); arrow keys and WASD work too.
  function stick(el, active) {
    var st = { x: 0, y: 0, touch: null }, id = null, ox = 0, oy = 0, keys = {}, REACH = 46;
    function aim(dx, dy, reach) {
      var d = Math.hypot(dx, dy), k = d < 5 ? 0 : Math.min(1, d / reach) / d;
      st.x = dx * k; st.y = dy * k;
    }
    el.addEventListener('pointerdown', function (e) {
      if (!active()) return;
      e.preventDefault();
      if (e.pointerType === 'mouse') { aim(e.clientX - root.innerWidth / 2, e.clientY - root.innerHeight / 2, 90); return; }
      if (id !== null) return;
      id = e.pointerId; ox = e.clientX; oy = e.clientY; st.touch = { x: ox, y: oy, px: ox, py: oy };
      try { el.setPointerCapture(id); } catch (x) { /* already gone */ }
    });
    el.addEventListener('pointermove', function (e) {
      if (!active()) return;
      if (e.pointerType === 'mouse') { aim(e.clientX - root.innerWidth / 2, e.clientY - root.innerHeight / 2, 90); return; }
      if (e.pointerId !== id) return;
      var dx = e.clientX - ox, dy = e.clientY - oy, d = Math.hypot(dx, dy);
      if (d > REACH * 1.3) { ox += dx * (1 - REACH * 1.3 / d); oy += dy * (1 - REACH * 1.3 / d); }   // the centre follows the thumb
      aim(e.clientX - ox, e.clientY - oy, REACH);
      st.touch = { x: ox, y: oy, px: e.clientX, py: e.clientY };
    });
    // Lifting the thumb keeps the direction: the player is never left standing still by mistake.
    function up(e) { if (e.pointerId === id) { id = null; st.touch = null; } }
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    var MAP = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] };
    function key(on) {
      return function (e) {
        var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
        if (!MAP[k] || !active() || e.ctrlKey || e.metaKey) return;
        e.preventDefault(); keys[k] = on;
        var x = 0, y = 0; Object.keys(keys).forEach(function (n) { if (keys[n]) { x += MAP[n][0]; y += MAP[n][1]; } });
        aim(x * 100, y * 100, 90);
      };
    }
    root.addEventListener('keydown', key(true)); root.addEventListener('keyup', key(false));
    st.reset = function () { st.x = st.y = 0; id = null; st.touch = null; keys = {}; };
    st.draw = function (ctx) {
      var t = st.touch; if (!t) return;
      ctx.globalAlpha = 0.28; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(t.x, t.y, REACH, 0, TAU); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(t.x + st.x * REACH, t.y + st.y * REACH, 17, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
    };
    return st;
  }

  // ---------- sound ----------
  var ac = null, out = null, muted = false, SOUNDS = {}, lastPlayed = {};
  try { muted = root.localStorage.getItem('action.mute') === '1'; } catch (e) { /* sound on */ }
  // The sound system, once the player has touched the page (browsers refuse it before that).
  function audio() {
    try {
      if (!ac) {
        ac = new (root.AudioContext || root.webkitAudioContext)();
        out = ac.createDynamicsCompressor(); out.connect(ac.destination);
      }
      if (ac.state === 'suspended') ac.resume();
    } catch (e) { ac = null; }
    return ac;
  }
  // tone(type, from Hz, to Hz, seconds, volume, delay or null, at): at = exact time on audio().currentTime
  function tone(type, from, to, len, vol, delay, at) {
    if (muted || !ac) return;
    var t = at || ac.currentTime + (delay || 0), g = ac.createGain(), o;
    if (type === 'noise') {
      o = ac.createBufferSource(); o.buffer = hiss();
      var f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len); f.Q.value = 0.8;
      o.connect(f); f.connect(g);
    } else {
      o = ac.createOscillator(); o.type = type;
      o.frequency.setValueAtTime(from, t); if (to !== from) o.frequency.exponentialRampToValueAtTime(to, t + len);
      o.connect(g);
    }
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    g.connect(out); o.start(t); o.stop(t + len + 0.02);
  }
  var noise = null;
  function hiss() {
    if (noise) return noise;
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    for (var d = noise.getChannelData(0), i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return noise;
  }
  // pitch: 1 = as written, 2 = one octave up
  function sfx(name, pitch) {
    if (muted || !SOUNDS[name] || !audio()) return;
    if (ac.currentTime - (lastPlayed[name] || -1) < 0.045) return;   // many at once sound like one
    lastPlayed[name] = ac.currentTime;
    SOUNDS[name].forEach(function (s) { tone(s[0], s[1] * (pitch || 1), s[2] * (pitch || 1), s[3], s[4], s[5]); });
  }
  function mute(b) {
    function draw() { b.textContent = muted ? '🔇' : '🔊'; b.setAttribute('aria-label', muted ? 'Sound on' : 'Sound off'); }
    b.addEventListener('click', function () {
      muted = !muted; draw(); if (!muted) audio();
      try { root.localStorage.setItem('action.mute', muted ? '1' : '0'); } catch (e) { /* private mode */ }
    });
    draw();
  }

  // ---------- small things ----------
  function box(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath(); c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function dot(c, x, y, r, color, ry, angle) {
    if (color) c.fillStyle = color;
    c.beginPath(); c.ellipse(x, y, r, ry || r, angle || 0, 0, TAU); c.fill();
  }
  function text(el, t) { t = String(t); if (el.pkText !== t) { el.pkText = t; el.textContent = t; } }
  function screens(names) {
    return function (name) {
      doc.body.classList.toggle('playing', name === 'play');
      names.forEach(function (n) { doc.getElementById(n).classList.toggle('show', n === name); });
    };
  }
  // The best score, kept as { best, plays }. Returns the save with add(score) -> true for a new best.
  function best(key) {
    var s = null;
    try { s = JSON.parse(root.localStorage.getItem(key)); } catch (e) { /* fresh */ }
    if (!s || typeof s.best !== 'number') s = { best: 0, plays: 0 };
    return {
      get: function () { return s.best; },
      add: function (score) {
        var first = !s.plays, better = score > s.best;
        if (root.Leaderboard && root.Leaderboard.season) root.Leaderboard.season({ score: score });
        s.plays++; s.best = Math.max(s.best, score);
        try { root.localStorage.setItem(key, JSON.stringify(s)); } catch (e) { /* private mode */ }
        return better && !first;
      }
    };
  }
  function path(pts) {
    var parts = [], total = 0;
    for (var i = 1; i < pts.length; i++) {
      var dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1], len = Math.hypot(dx, dy);
      parts.push({ s: total, len: len, x: pts[i - 1][0], y: pts[i - 1][1], dx: dx / len, dy: dy / len }); total += len;
    }
    return { length: total, points: pts, at: function (s) {
      var k = 0; while (k < parts.length - 1 && s >= parts[k + 1].s) k++;
      var p = parts[k], d = Math.min(p.len, s - p.s);
      return { x: p.x + p.dx * d, y: p.y + p.dy * d, dx: p.dx, dy: p.dy };
    } };
  }

  var api = { path: path };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.ActionKit = { stage: stage, loop: loop, sprite: sprite, canvas: canvas, put: put, label: label, fx: fx, stick: stick, audio: audio, tone: tone, sfx: sfx,
    sounds: function (s) { SOUNDS = s; }, muted: function () { return muted; }, mute: mute, box: box, dot: dot, text: text, screens: screens, best: best, path: path, FONT: FONT,
    calm: !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches) };
})(typeof window !== 'undefined' ? window : globalThis);
