/* Find Dermot: screens, camera, input and the game loop. */
(function () {
  'use strict';
  var R = window.DermotRules, D = window.DermotDraw;
  var W = R.WORLD.w, H = R.WORLD.h;
  var BEST_KEY = 'findDermot.best', RUN_KEY = 'findDermot.run';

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
    lastTick: 0,
    penalty: 0,
    marks: [],          // wrong-click crosses {x, y, t}
    hint: null,         // {x, y, r, t}
    foundAt: 0,
    results: []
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
    ['title', 'intro', 'found', 'end'].forEach(function (p) { $(p).classList.toggle('hidden', p !== id); });
    // Blur the map whenever a dialog covers it, except after a find (so you see Dermot).
    canvas.classList.toggle('veiled', id === 'intro' || id === 'end');
    canvas.classList.toggle('still', id === 'title');
  }
  function setHud(on) { hud.classList.toggle('hidden', !on); resize(); }

  function loadBest() { return parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0; }
  function showBest() {
    var b = loadBest();
    $('best').textContent = b ? 'Best total: ' + b + ' points' : '';
    var n = state.results.length;
    $('btn-start').textContent = n ? '▶ Level ' + (n + 1) : '▶ Start';
    $('btn-over').classList.toggle('hidden', !n);
  }
  // A half-finished run waits until next time: ten levels are a lot for one bus ride.
  function saveRun() {
    try { localStorage.setItem(RUN_KEY, JSON.stringify(state.results)); } catch (e) { /* private mode */ }
  }
  function loadRun() {
    try {
      var r = JSON.parse(localStorage.getItem(RUN_KEY));
      if (Array.isArray(r) && r.length < R.LEVELS.length && r.every(function (x) { return x && isFinite(x.points) && isFinite(x.time); })) return r;
    } catch (e) { /* none */ }
    return [];
  }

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
    state.elapsed = 0; state.penalty = 0; state.marks = []; state.hint = null;
    state.lastTick = performance.now();
    show(null);
    setHud(true);
    resetCam();
    $('hud-level').textContent = (state.levelIndex + 1) + '. ' + R.LEVELS[state.levelIndex].name;
  }

  function onFound() {
    state.screen = 'found';
    state.foundAt = performance.now();
    var pts = R.levelScore(state.elapsed, state.penalty);
    state.results.push({ name: R.LEVELS[state.levelIndex].name, time: state.elapsed, penalty: state.penalty, points: pts });
    saveRun();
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
    $('btn-next').textContent = state.levelIndex + 1 < R.LEVELS.length ? 'Next level' : 'See results';
    show('found');
    dirty = true;
  }

  function showEnd() {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    state.screen = 'end';
    try { localStorage.removeItem(RUN_KEY); } catch (e) { /* private mode */ }
    setHud(false);
    var total = 0, rows = '';
    state.results.forEach(function (r) {
      total += r.points;
      rows += '<tr><td>' + r.name + '</td><td class="num">' + r.time.toFixed(1) + 's' +
        (r.penalty ? ' +' + r.penalty + 's' : '') + '</td><td class="num">' + r.points + '</td></tr>';
    });
    $('end-table').innerHTML = rows;
    $('end-total').textContent = total + ' points';
    var best = loadBest();
    if (total > best) {
      try { localStorage.setItem(BEST_KEY, String(total)); } catch (e) { /* private mode */ }
      $('end-best').textContent = best ? 'New best! Previous best was ' + best + '.' : 'Your first full run. Can you beat it?';
    } else {
      $('end-best').textContent = 'Best total: ' + best + ' points';
    }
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
    if (R.hitTest(state.scene, w.x, w.y)) {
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

  $('btn-start').onclick = function () { startIntro(state.results.length); };
  $('btn-over').onclick = function () { state.results = []; saveRun(); startIntro(0); };
  $('btn-go').onclick = startPlay;
  $('btn-next').onclick = function () {
    if (state.levelIndex + 1 < R.LEVELS.length) startIntro(state.levelIndex + 1);
    else showEnd();
  };
  $('btn-again').onclick = function () { state.results = []; startIntro(0); };
  $('btn-hint').onclick = useHint;
  $('btn-zoom-in').onclick = function () { zoomAt(viewW / 2, topInset + (viewH - topInset) / 2, 1.5); };
  $('btn-zoom-out').onclick = function () { zoomAt(viewW / 2, topInset + (viewH - topInset) / 2, 1 / 1.5); };

  window.addEventListener('keydown', function (e) {
    if (e.key === '+' || e.key === '=') $('btn-zoom-in').onclick();
    else if (e.key === '-' || e.key === '_') $('btn-zoom-out').onclick();
    else if (e.key === 'h' || e.key === 'H') useHint();
    else if (e.key === 'Enter') {
      var btn = { title: 'btn-start', intro: 'btn-go', found: 'btn-next', end: 'btn-again' }[state.screen];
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
    ctx.drawImage(state.bg, 0, 0, W, H);
    D.drawScene(ctx, state.scene, state.list);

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

    // found: pulsing ring around Dermot
    if (state.screen === 'found') {
      var d = state.scene.dermot, pulse = (now - state.foundAt) / 1000;
      ctx.strokeStyle = '#ffd45a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(d.x, d.y - 24, 34 + Math.sin(pulse * 5) * 4, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
    if (state.screen === 'play') miniMap();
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
      $('hud-time').textContent = state.elapsed.toFixed(1) + 's' + (state.penalty ? '  (+' + state.penalty + 's)' : '');
      $('hud-points').textContent = R.levelScore(state.elapsed, state.penalty);
    }
    state.lastTick = now;
    var animating = state.marks.length || state.hint || state.screen === 'found';
    if (dirty || animating) { render(now); dirty = false; }
    requestAnimationFrame(frame);
  }

  state.results = loadRun();
  buildLevel(0);   // the crowd behind the start screen; every level gets a new one when it starts
  show('title');
  showBest();
  resize();
  requestAnimationFrame(frame);

  // Small hook for automated tests.
  window.__dermot = { state: state, cam: cam, screenToWorld: screenToWorld, worldToScreen: function (x, y) {
    return { x: (x - cam.x) * cam.scale, y: (y - cam.y) * cam.scale + topInset };
  } };
})();
