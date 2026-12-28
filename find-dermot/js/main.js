/* Find Dermo: screens, camera, input and the game loop. */
(function () {
  'use strict';
  var R = window.DermotRules, D = window.DermotDraw;
  var W = R.WORLD.w, H = R.WORLD.h;
  var BEST_KEY = 'findDermot.best', RUN_KEY = 'findDermot.run', SAVE_KEY = 'findDermot.places';

  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var $ = function (id) { return document.getElementById(id); };
  var hud = $('hud');

  var state = {
    screen: 'title',
    levelIndex: 0,
    scene: null,
    list: null,
    bg: null,
    elapsed: 0,         // seconds spent searching this level
    spent: 0,           // the same seconds for the points: slower where only a part of the map fits on the screen
    lastTick: 0,
    penalty: 0,
    marks: [],          // wrong-click crosses {x, y, t}
    hint: null,         // {x, y, r, t}
    foundAt: 0,
    torch: null         // where the mouse is, on the screen (a finger has the torch in the middle)
  };
  var cam = { scale: 1, x: 0, y: 0, min: 1, max: 6 };
  var dpr = 1, viewW = 0, viewH = 0, topInset = 0;
  var dirty = true;
  var CALM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  // ---------- portraits ----------
  function drawPortrait(c) {
    var cx = c.getContext('2d');
    cx.clearRect(0, 0, c.width, c.height);
    var s = c.height / 58;
    cx.save();
    cx.translate(c.width / 2 - 2 * s, c.height - 4 * s);
    cx.scale(s, s);
    D.drawPerson(cx, Object.assign({}, R.DERMOT_LOOK, { x: 0, y: 0, isDermot: true }));
    cx.restore();
  }
  Array.prototype.forEach.call(document.querySelectorAll('.portrait, .mini-portrait'), drawPortrait);

  // ---------- sizing & camera ----------
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewW = window.innerWidth; viewH = window.innerHeight;
    canvas.width = Math.round(viewW * dpr); canvas.height = Math.round(viewH * dpr);
    topInset = hud.classList.contains('hidden') ? 0 : hud.offsetHeight;
    // Computers show the whole map. An upright phone would only get a thin strip of it,
    // so there the map fills the screen and you drag it sideways.
    var a = viewW / W, b = (viewH - topInset) / H;
    var fit = viewW < viewH ? Math.max(a, b) : Math.min(a, b);
    var wasMin = cam.scale <= cam.min + 1e-6;
    cam.min = fit; cam.max = fit * 6;
    if (wasMin || cam.scale < cam.min) cam.scale = cam.min;
    clampCam();
    dirty = true;
  }
  function clampCam() {
    var vw = viewW / cam.scale, vh = (viewH - topInset) / cam.scale;
    cam.x = vw >= W ? (W - vw) / 2 : Math.max(0, Math.min(W - vw, cam.x));
    cam.y = vh >= H ? (H - vh) / 2 : Math.max(0, Math.min(H - vh, cam.y));
  }
  function screenToWorld(sx, sy) {
    return { x: cam.x + sx / cam.scale, y: cam.y + (sy - topInset) / cam.scale };
  }
  function zoomAt(sx, sy, factor) {
    var before = screenToWorld(sx, sy);
    cam.scale = Math.max(cam.min, Math.min(cam.max, cam.scale * factor));
    cam.x = before.x - sx / cam.scale;
    cam.y = before.y - (sy - topInset) / cam.scale;
    clampCam();
    dirty = true;
  }
  function resetCam(at) {
    cam.scale = cam.min;
    cam.x = (at ? at.x : W / 2) - viewW / cam.scale / 2; cam.y = (at ? at.y : H / 2) - (viewH - topInset) / cam.scale / 2;
    clampCam(); dirty = true;
  }

  // ---------- screens ----------
  function show(id) {
    ['title', 'places', 'intro', 'found', 'end'].forEach(function (p) { $(p).classList.toggle('hidden', p !== id); });
    // Blur the map whenever a dialog covers it, except after a find (so you see Dermo).
    canvas.classList.toggle('veiled', id === 'intro' || id === 'end' || id === 'places');
    canvas.classList.toggle('still', id === 'title');
  }
  function setHud(on) { hud.classList.toggle('hidden', !on); resize(); }

  // ---------- what is saved ----------
  // The best points for each place count. A total from when there were ten places and one long run
  // (before 26 Dec) stands for those ten until they add up to more.
  var OLD = 10, save = loadSave();
  function loadBest() { return parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0; }
  function loadSave() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { /* none */ }
    if (s && s.pts) return s;
    s = { pts: {}, old: 0 };
    try {
      s.old = loadBest();
      (JSON.parse(localStorage.getItem(RUN_KEY)) || []).slice(0, OLD).forEach(function (r, i) { if (r && isFinite(r.points)) s.pts[R.LEVELS[i].id] = r.points; });
    } catch (e) { /* no half-finished run */ }
    return s;
  }
  function total() { return R.totalOf(save.pts, save.old, OLD); }
  function keep() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(save)); localStorage.removeItem(RUN_KEY);
      if (total() > loadBest()) localStorage.setItem(BEST_KEY, String(total()));   // read by shared/leaderboard.js
    } catch (e) { /* private mode */ }
  }
  function points(i) { return save.pts[R.LEVELS[i].id] || 0; }
  function open(i) { return i === 0 || !!points(i) || !!points(i - 1) || (save.old > 0 && i <= OLD); }
  // The place to go on with: the first new one, then any that has no points yet. -1: all found.
  function next() {
    var n = R.LEVELS.length, i;
    for (i = save.old ? OLD : 0; i < n; i++) if (!points(i) && open(i)) return i;
    for (i = 0; i < n; i++) if (!points(i) && open(i)) return i;
    return -1;
  }
  function showBest() {
    var t = Math.max(total(), loadBest()), n = next();
    $('best').textContent = t ? 'Total: ' + t.toLocaleString('en') + ' points' : '';
    $('btn-start').textContent = n < 0 ? '▶ Play again' : t ? '▶ Level ' + (n + 1) : '▶ Start';
    $('btn-places').classList.toggle('hidden', !t);
  }
  function showPlaces() {
    var g = $('place-grid'), n = next(); g.textContent = '';
    R.LEVELS.forEach(function (lv, i) {
      var b = document.createElement('button'), e = document.createElement('i'), t = document.createElement('b'), p = document.createElement('span');
      b.disabled = !open(i); b.className = i === n ? 'next' : '';
      e.textContent = open(i) ? lv.icon : '🔒'; t.textContent = lv.name; p.textContent = points(i) || (i === n ? '▶' : '');
      b.appendChild(e); b.appendChild(t); b.appendChild(p); b.onclick = function () { startIntro(i); }; g.appendChild(b);
    });
    state.screen = 'places'; setHud(false); show('places');
    var at = g.children[Math.max(0, n)];      // start at the place to go on with
    g.scrollTop = at.offsetTop - g.children[0].offsetTop - g.clientHeight / 2 + at.offsetHeight / 2;
  }
  function goTitle() { state.screen = 'title'; buildLevel(0); show('title'); showBest(); setHud(false); }

  function buildLevel(i) {
    state.levelIndex = i;
    state.scene = R.generateScene(i, (Math.random() * 2147483647) | 0);
    state.list = D.buildDrawList(state.scene);
    // Ground layer is drawn once into an offscreen canvas.
    var bg = document.createElement('canvas');
    var bs = 2;
    bg.width = W * bs; bg.height = H * bs;
    var bctx = bg.getContext('2d');
    bctx.scale(bs, bs);
    D.drawBackground(bctx, state.scene);
    state.bg = bg;
    var small = state.small = document.createElement('canvas');
    small.width = 240; small.height = Math.round(240 * H / W);
    small.getContext('2d').drawImage(bg, 0, 0, small.width, small.height);
  }

  function startIntro(i) {
    state.screen = 'intro';
    buildLevel(i);
    var lv = R.LEVELS[i];
    $('intro-num').textContent = 'Level ' + (i + 1) + ' of ' + R.LEVELS.length;
    $('intro-name').textContent = lv.name;
    $('intro-blurb').textContent = lv.blurb;
    show('intro');
    setHud(false);
    resetCam();
  }

  function startPlay() {
    state.screen = 'play';
    state.elapsed = 0; state.spent = 0; state.penalty = 0; state.marks = []; state.hint = null; state.torch = null;
    state.lastTick = performance.now();
    show(null);
    setHud(true);
    resetCam();
    $('hud-level').textContent = (state.levelIndex + 1) + '. ' + R.LEVELS[state.levelIndex].name;
  }

  function onFound() {
    state.screen = 'found';
    state.foundAt = performance.now();
    var pts = R.levelScore(state.spent, state.penalty);
    var id = R.LEVELS[state.levelIndex].id, was = save.pts[id] || 0;
    if (window.Leaderboard && Leaderboard.season) Leaderboard.season({ level: id, points: pts });
    save.pts[id] = Math.max(was, pts); keep();
    $('found-best').textContent = !was ? '' : pts > was ? 'New best here! It was ' + was + '.' : 'Best here: ' + was;
    // Zoom in on him so the player sees who they found.
    var d = state.scene.dermot;
    cam.scale = Math.max(cam.scale, Math.min(cam.max, cam.min * 3));
    cam.x = d.x - viewW / cam.scale / 2;
    cam.y = d.y - 24 - (viewH - topInset) / cam.scale / 2;
    clampCam();
    var txt = 'Found in ' + state.elapsed.toFixed(1) + ' seconds';
    if (state.penalty) txt += ' (+' + state.penalty + 's in penalties)';
    $('found-text').textContent = txt + '.';
    $('found-points').textContent = '+' + pts;
    $('btn-next').textContent = state.levelIndex + 1 < R.LEVELS.length ? 'Next level' : 'All places';
    show('found');
    if (window.Mailbox) Mailbox.finished(); // the round is over
    dirty = true;
  }

  function showEnd() {
    state.screen = 'end';
    setHud(false);
    $('end-table').innerHTML = R.LEVELS.map(function (lv, i) { return '<tr><td>' + lv.icon + ' ' + lv.name + '</td><td class="num">' + (points(i) || '–') + '</td></tr>'; }).join('');
    $('end-total').textContent = Math.max(total(), loadBest()).toLocaleString('en') + ' points';
    $('end-best').textContent = 'Every place can be played again for more points.';
    show('end');
  }

  // ---------- input ----------
  var pointers = {}, drag = null, pinch = null;

  canvas.addEventListener('pointerdown', function (e) {
    if (state.screen !== 'play' && state.screen !== 'found') return;
    canvas.setPointerCapture(e.pointerId);
    pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ids = Object.keys(pointers);
    if (ids.length === 1) {
      drag = { sx: e.clientX, sy: e.clientY, cx: cam.x, cy: cam.y, moved: false };
    } else if (ids.length === 2) {
      var a = pointers[ids[0]], b = pointers[ids[1]];
      pinch = { dist: Math.hypot(a.x - b.x, a.y - b.y), scale: cam.scale };
      drag = null;
    }
  });
  canvas.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'mouse' && state.scene && state.scene.level.dark) { state.torch = { x: e.clientX, y: e.clientY }; dirty = true; }
    if (!pointers[e.pointerId]) return;
    pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ids = Object.keys(pointers);
    if (pinch && ids.length === 2) {
      var a = pointers[ids[0]], b = pointers[ids[1]];
      var dist = Math.hypot(a.x - b.x, a.y - b.y);
      var target = pinch.scale * dist / pinch.dist;
      zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, target / cam.scale);
    } else if (drag) {
      var dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
      if (Math.abs(dx) + Math.abs(dy) > 6) { drag.moved = true; canvas.classList.add('dragging'); }
      if (drag.moved) {
        cam.x = drag.cx - dx / cam.scale; cam.y = drag.cy - dy / cam.scale;
        clampCam(); dirty = true;
      }
    }
  });
  function endPointer(e) {
    var wasDrag = drag;
    delete pointers[e.pointerId];
    if (Object.keys(pointers).length < 2) pinch = null;
    if (Object.keys(pointers).length === 0) {
      canvas.classList.remove('dragging');
      drag = null;
      if (wasDrag && !wasDrag.moved && e.type === 'pointerup') handleClick(e.clientX, e.clientY);
    }
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);

  canvas.addEventListener('wheel', function (e) {
    e.preventDefault();
    if (state.screen !== 'play' && state.screen !== 'found') return;
    zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0015));
  }, { passive: false });

  function handleClick(sx, sy) {
    if (state.screen !== 'play') return;
    var w = screenToWorld(sx, sy);
    var hit = R.hitTest(state.scene, w.x, w.y);
    // Where people walk, a tap lands where he was a moment ago: that counts too.
    for (var ago = 0.1; !hit && state.scene.level.move && ago < 0.45; ago += 0.1) {
      R.stroll(state.scene, Math.max(0, state.elapsed - ago)); hit = R.hitTest(state.scene, w.x, w.y);
    }
    if (state.scene.level.move) R.stroll(state.scene, state.elapsed);
    if (hit) {
      onFound();
    } else {
      state.penalty += R.SCORE.wrongClickPenalty;
      state.marks.push({ x: w.x, y: w.y, t: performance.now() });
      dirty = true;
    }
  }

  function useHint() {
    if (state.screen !== 'play') return;
    state.penalty += R.SCORE.hintPenalty;
    var h = R.hintCircle(state.scene);
    h.t = performance.now();
    state.hint = h;
    resetCam(h);
  }

  $('btn-start').onclick = function () { var n = next(); if (n < 0) showPlaces(); else startIntro(n); };
  $('btn-places').onclick = $('btn-again').onclick = showPlaces;
  $('btn-back').onclick = goTitle;
  $('btn-retry').onclick = function () { startIntro(state.levelIndex); };
  $('btn-go').onclick = startPlay;
  $('btn-next').onclick = function () {
    if (state.levelIndex + 1 < R.LEVELS.length) startIntro(state.levelIndex + 1);
    else if (next() < 0) showEnd();
    else showPlaces();
  };
  $('btn-hint').onclick = useHint;
  $('btn-zoom-in').onclick = function () { zoomAt(viewW / 2, topInset + (viewH - topInset) / 2, 1.5); };
  $('btn-zoom-out').onclick = function () { zoomAt(viewW / 2, topInset + (viewH - topInset) / 2, 1 / 1.5); };

  window.addEventListener('keydown', function (e) {
    if (e.key === '+' || e.key === '=') $('btn-zoom-in').onclick();
    else if (e.key === '-' || e.key === '_') $('btn-zoom-out').onclick();
    else if (e.key === 'h' || e.key === 'H') useHint();
    else if (e.key === 'Enter') {
      var btn = { title: 'btn-start', intro: 'btn-go', found: 'btn-next', places: 'btn-back', end: 'btn-again' }[state.screen];
      if (btn) $(btn).click();
    }
  });
  window.addEventListener('resize', resize);
  // Don't count time while the tab is hidden.
  document.addEventListener('visibilitychange', function () { state.lastTick = performance.now(); });

  // ---------- rendering ----------
  function render(now) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#1d2433';
    ctx.fillRect(0, 0, viewW, viewH);
    if (!state.scene) {
      return;
    }
    ctx.save();
    ctx.translate(0, topInset);
    ctx.scale(cam.scale, cam.scale);
    ctx.translate(-cam.x, -cam.y);
    crowdNow();
    var lv = state.scene.level;
    if (state.screen === 'play') {
      if (lv.fog || lv.snow) weather(lv);
      if (lv.dark || lv.lights) darkness(now);
    }

    // wrong-click crosses fade out over 1.2s
    state.marks = state.marks.filter(function (m) { return now - m.t < 1200; });
    state.marks.forEach(function (m) {
      var a = 1 - (now - m.t) / 1200, s = 8 / Math.sqrt(cam.scale / cam.min);
      ctx.strokeStyle = 'rgba(220,40,40,' + a + ')'; ctx.lineWidth = 3 / Math.sqrt(cam.scale / cam.min);
      ctx.beginPath(); ctx.moveTo(m.x - s, m.y - s); ctx.lineTo(m.x + s, m.y + s);
      ctx.moveTo(m.x + s, m.y - s); ctx.lineTo(m.x - s, m.y + s); ctx.stroke();
    });

    // hint: dim everything outside a circle for 3 seconds
    if (state.hint) {
      var age = now - state.hint.t;
      if (age > 3000) state.hint = null;
      else {
        var ha = Math.min(1, (3000 - age) / 600) * 0.55;
        ctx.fillStyle = 'rgba(10,15,30,' + ha + ')';
        ctx.beginPath(); ctx.rect(-50, -50, W + 100, H + 100);
        ctx.arc(state.hint.x, state.hint.y, state.hint.r, 0, Math.PI * 2, true);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,212,90,' + (ha * 1.6) + ')'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(state.hint.x, state.hint.y, state.hint.r, 0, Math.PI * 2); ctx.stroke();
      }
    }

    // found: pulsing ring around Dermo
    if (state.screen === 'found') {
      var d = state.scene.dermot, pulse = (now - state.foundAt) / 1000;
      ctx.strokeStyle = '#ffd45a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(d.x, d.y - 24 * (d.size || 1), 34 * (d.size || 1) + Math.sin(pulse * 5) * 4, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
    if (state.screen === 'play') miniMap();
  }

  // Places where something moves all the time, so every picture is a new one.
  function alive(lv) { return !!(lv.move || lv.fog || lv.snow || lv.lights); }

  // The map and everybody on it. Where only fog, snow or spotlights move, the crowd is kept as a picture until the camera moves.
  var kept = document.createElement('canvas'), keptFor = '';
  function crowdNow() {
    var sc = state.scene, lv = sc.level, view = { x0: cam.x, y0: cam.y, x1: cam.x + viewW / cam.scale, y1: cam.y + (viewH - topInset) / cam.scale, sharp: cam.scale * dpr };
    R.stroll(sc, state.screen === 'play' || state.screen === 'found' ? state.elapsed : 0);
    if (!alive(lv) || lv.move) { ctx.drawImage(state.bg, 0, 0, W, H); D.drawScene(ctx, sc, state.list, view); return; }
    var key = [sc.seed, cam.x, cam.y, cam.scale, canvas.width, canvas.height, topInset].join();
    if (key !== keptFor) {
      keptFor = key; kept.width = canvas.width; kept.height = canvas.height;
      var c = kept.getContext('2d'); c.setTransform(dpr * cam.scale, 0, 0, dpr * cam.scale, -cam.x * cam.scale * dpr, (topInset - cam.y * cam.scale) * dpr);
      c.drawImage(state.bg, 0, 0, W, H); D.drawScene(c, sc, state.list, view);
    }
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(kept, 0, 0); ctx.restore();
  }

  // Fog banks and blowing snow, in map units. They drift all the time, so nobody stays hidden.
  var puff = null;
  function weather(lv) {
    var t = state.elapsed, seed = state.scene.seed % 1000, i;
    if (!puff) {
      puff = document.createElement('canvas'); puff.width = puff.height = 128;
      var g = puff.getContext('2d'), f = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      f.addColorStop(0, 'rgba(236,241,243,1)'); f.addColorStop(0.55, 'rgba(236,241,243,.96)'); f.addColorStop(1, 'rgba(236,241,243,0)');
      g.fillStyle = f; g.fillRect(0, 0, 128, 128);
    }
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();      // no weather outside the map
    for (i = 0; i < (lv.fog || 0); i++) {
      var a = 230 + (i * 71) % 130, b = a * 0.62, v = 26 + (i * 17) % 22;
      var x = (i * 397 + seed * 3 + t * v) % (W + 2 * a) - a, y = 200 + (i * 263 + seed) % 780 + Math.sin(t * 0.3 + i) * 26;
      ctx.drawImage(puff, x - a, y - b, a * 2, b * 2);
    }
    if (lv.snow) {
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineCap = 'round';
      for (var k = 0; k < 3; k++) {
        var sp = CALM ? 40 : 230 + k * 90;
        ctx.lineWidth = 2.4 + k * 1.3; ctx.beginPath();
        for (i = 0; i < 190; i++) {
          var fx = (i * 173.3 + k * 57 + t * sp) % (W + 60) - 30, fy = (i * 311.7 + k * 91 + t * sp * 0.42) % (H + 40) - 20;
          ctx.moveTo(fx, fy); ctx.lineTo(fx - 9, fy - 4);
        }
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Spotlights that wander over the map on their own.
  function spotlights(lv, t) {
    var list = [], v = CALM ? 0.09 : 0.17, tall = lv.walk.y1 - lv.walk.y0 - 90;
    for (var i = 0; i < lv.lights; i++) list.push({
      x: W * (0.5 + 0.47 * Math.sin(t * v * (1 + (i % 3) * 0.23) + i * 2.4 + state.scene.seed % 7)),
      y: lv.walk.y0 + 60 + tall * (0.5 + 0.5 * Math.sin(t * v * (1.31 + (i % 4) * 0.17) + i * 1.7)),
      r: lv.rows ? 185 : 150
    });
    return list;
  }

  // The power is out: only the torch, the street lamps on batteries and a hint give light.
  var night = null;
  function darkness(now) {
    var k = 0.5, w = Math.ceil(viewW * k), h = Math.ceil(viewH * k);
    if (!night) night = document.createElement('canvas');
    if (night.width !== w || night.height !== h) { night.width = w; night.height = h; }
    var c = night.getContext('2d'); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(8,10,32,' + (state.scene.level.night || 0.95) + ')'; c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'destination-out';
    function light(x, y, r, a) { var g = c.createRadialGradient(x * k, y * k, 0, x * k, y * k, r * k); g.addColorStop(0, 'rgba(0,0,0,' + a + ')'); g.addColorStop(0.7, 'rgba(0,0,0,' + a * 0.9 + ')'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect((x - r) * k, (y - r) * k, r * 2 * k, r * 2 * k); }
    var t = state.torch || { x: viewW / 2, y: topInset + (viewH - topInset) / 2 };
    var lv = state.scene.level;
    if (lv.dark) light(t.x, t.y, Math.max(105, Math.min(viewW, viewH) * 0.24) * (lv.torch || 1), 1);
    (lv.lit || []).forEach(function (q) { light((q[0] - cam.x) * cam.scale, (q[1] - cam.y) * cam.scale + topInset, q[2] * cam.scale, 0.9); });      // the stage
    if (lv.lights) spotlights(lv, state.elapsed).forEach(function (q) { light((q.x - cam.x) * cam.scale, (q.y - cam.y) * cam.scale + topInset, q.r * cam.scale, 1); });
    state.scene.props.forEach(function (p) { if (p.type === 'lamp') light((p.x - cam.x) * cam.scale, (p.y - 60 - cam.y) * cam.scale + topInset, 62 * cam.scale, 0.75); });
    if (state.hint && now - state.hint.t < 3000) light((state.hint.x - cam.x) * cam.scale, (state.hint.y - cam.y) * cam.scale + topInset, state.hint.r * cam.scale * 1.1, 1);
    ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.drawImage(night, 0, 0, viewW, viewH); ctx.restore();
  }

  // Which part of the map you are looking at, when it does not all fit.
  function miniMap() {
    var vw = viewW / cam.scale, vh = (viewH - topInset) / cam.scale;
    if (vw > W * 0.95 && vh > H * 0.95) return;
    var w = Math.min(120, viewW * 0.3), k = w / W, h = H * k, x = 12, y = viewH - h - 16;
    ctx.fillStyle = '#fff7e3'; ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
    ctx.drawImage(state.small, x, y, w, h);
    ctx.fillStyle = 'rgba(20,26,40,.45)'; ctx.fillRect(x, y, w, h);
    var l = Math.max(0, cam.x), t = Math.max(0, cam.y), rw = Math.min(W - l, vw), rh = Math.min(H - t, vh);
    ctx.drawImage(state.small, l / W * state.small.width, t / H * state.small.height, rw / W * state.small.width, rh / H * state.small.height, x + l * k, y + t * k, rw * k, rh * k);
    ctx.strokeStyle = '#ffd45a'; ctx.lineWidth = 2.5; ctx.strokeRect(x + l * k, y + t * k, rw * k, rh * k);
  }

  // The start screen: the crowd on the beach drifts slowly past.
  var crowd = null;
  function drift(now) {
    if (!crowd) {
      crowd = document.createElement('canvas'); crowd.width = W * 2; crowd.height = H * 2;
      var c = crowd.getContext('2d'); c.scale(2, 2);
      c.drawImage(state.bg, 0, 0, W, H); D.drawScene(c, state.scene, state.list);
    }
    var s = Math.max(viewW / W, viewH / H) * 1.25, x = (W - viewW / s) * (0.5 + 0.5 * Math.sin(CALM ? 0 : now / 14000)), y = (H - viewH / s) * 0.6;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.drawImage(crowd, x * 2, y * 2, viewW / s * 2, viewH / s * 2, 0, 0, viewW, viewH);
  }

  function frame(now) {
    if (state.screen === 'title') { drift(now); requestAnimationFrame(frame); return; }
    crowd = null;
    if (state.screen === 'play') {
      var dt = Math.min(0.25, (now - state.lastTick) / 1000);
      state.elapsed += dt;
      state.spent += dt * FairPlay.pace(Math.min(1, viewW / (cam.min * W)) * Math.min(1, (viewH - topInset) / (cam.min * H)));
      if (alive(state.scene.level)) dirty = true;
      $('hud-time').textContent = state.elapsed.toFixed(1) + 's' + (state.penalty ? '  (+' + state.penalty + 's)' : '');
      $('hud-points').textContent = R.levelScore(state.spent, state.penalty);
    }
    state.lastTick = now;
    var animating = state.marks.length || state.hint || state.screen === 'found';
    if (dirty || animating) { render(now); dirty = false; }
    requestAnimationFrame(frame);
  }

  if (Object.keys(save.pts).length || save.old) keep();
  buildLevel(0);   // the crowd behind the start screen; every level gets a new one when it starts
  show('title');
  showBest();
  resize();
  requestAnimationFrame(frame);

  // Small hook for automated tests.
  window.__dermot = { state: state, play: startIntro, cam: cam, screenToWorld: screenToWorld, worldToScreen: function (x, y) {
    return { x: (x - cam.x) * cam.scale, y: (y - cam.y) * cam.scale + topInset };
  } };
})();
