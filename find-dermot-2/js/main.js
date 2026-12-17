/* Find Dermot 2: screens, camera, input and the game loop. */
(function () {
  'use strict';
  var R = window.StarRules, D = window.StarDraw, DR = window.DailyRun;
  var GAME = 'find-dermot-2';
  var URL = 'https://kallejandersson.github.io/find-dermot-2/';

  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var $ = function (id) { return document.getElementById(id); };
  var hud = $('hud');

  // ---------- save ----------
  function loadSave() {
    try { var s = JSON.parse(localStorage.getItem(R.SAVE_KEY)); if (s && s.levels) return Object.assign(R.freshSave(), s); } catch (e) { /* fresh */ }
    return R.freshSave();
  }
  function storeSave() { try { localStorage.setItem(R.SAVE_KEY, JSON.stringify(save)); } catch (e) { /* private mode */ } }
  var save = loadSave();

  var state = {
    screen: 'title', mode: 'level', level: null, levelIndex: 0, dayKey: null,
    scene: null, list: null, bg: null,
    elapsed: 0, lastTick: 0, penalty: 0, wrong: 0, hints: 0,
    found: {}, foundCount: 0, firstAt: null, dermot: false,
    marks: [], bubbles: [], hint: null, foundAt: 0, result: null
  };
  var cam = { scale: 1, x: 0, y: 0, min: 1, max: 6 };
  var dpr = 1, viewW = 0, viewH = 0, topInset = 0;
  var dirty = true;

  // ---------- sound (tiny Web Audio blips, no files) ----------
  var audio = null;
  function ac() {
    if (!audio) { try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audio = false; } }
    if (audio && audio.state === 'suspended') audio.resume();
    return audio || null;
  }
  function tone(freq, dur, type, vol, when) {
    var a = ac(); if (!a) return;
    var t0 = a.currentTime + (when || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(vol || 0.15, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(a.destination); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function shutter() {
    var a = ac(); if (!a) return;
    var len = Math.floor(a.sampleRate * 0.12), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3) * (i < len * 0.3 || i > len * 0.55 ? 1 : 0.2);
    var s = a.createBufferSource(), g = a.createGain(); g.gain.value = 0.5;
    s.buffer = buf; s.connect(g); g.connect(a.destination); s.start();
    tone(880, 0.12, 'triangle', 0.08, 0.15); tone(1320, 0.2, 'triangle', 0.08, 0.25);
  }
  function buzz() { tone(140, 0.18, 'square', 0.06); }
  function cheer() { tone(660, 0.1, 'triangle', 0.1); tone(990, 0.16, 'triangle', 0.1, 0.1); }

  // ---------- sizing & camera ----------
  function sceneW() { return state.scene ? state.scene.w : R.DIMS.land.w; }
  function sceneH() { return state.scene ? state.scene.h : R.DIMS.land.h; }
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewW = window.innerWidth; viewH = window.innerHeight;
    canvas.width = Math.round(viewW * dpr); canvas.height = Math.round(viewH * dpr);
    topInset = hud.classList.contains('hidden') ? 0 : hud.offsetHeight;
    var fit = Math.min(viewW / sceneW(), (viewH - topInset) / sceneH());
    var wasMin = cam.scale <= cam.min + 1e-6;
    cam.min = fit; cam.max = Math.max(fit * 6, 3);
    if (wasMin || cam.scale < cam.min) cam.scale = cam.min;
    clampCam();
    dirty = true;
  }
  function clampCam() {
    var W = sceneW(), H = sceneH();
    var vw = viewW / cam.scale, vh = (viewH - topInset) / cam.scale;
    cam.x = vw >= W ? (W - vw) / 2 : Math.max(0, Math.min(W - vw, cam.x));
    cam.y = vh >= H ? (H - vh) / 2 : Math.max(0, Math.min(H - vh, cam.y));
  }
  function screenToWorld(sx, sy) { return { x: cam.x + sx / cam.scale, y: cam.y + (sy - topInset) / cam.scale }; }
  function zoomAt(sx, sy, factor) {
    var before = screenToWorld(sx, sy);
    cam.scale = Math.max(cam.min, Math.min(cam.max, cam.scale * factor));
    cam.x = before.x - sx / cam.scale;
    cam.y = before.y - (sy - topInset) / cam.scale;
    clampCam(); dirty = true;
  }
  function resetCam() { cam.scale = cam.min; cam.x = 0; cam.y = 0; clampCam(); dirty = true; }
  function lookAt(x, y, scale) {
    cam.scale = Math.max(cam.min, Math.min(cam.max, scale));
    cam.x = x - viewW / cam.scale / 2;
    cam.y = y - (viewH - topInset) / cam.scale / 2;
    clampCam(); dirty = true;
  }

  // ---------- screens ----------
  var PANELS = ['title', 'intro', 'found', 'badges'];
  function show(id) { PANELS.forEach(function (p) { $(p).classList.toggle('hidden', p !== id); }); }
  function setHud(on) { hud.classList.toggle('hidden', !on); resize(); }
  var toastTimer = null;
  function toast(text, ms) {
    var t = $('toast'); t.textContent = text; t.classList.remove('hidden');
    t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.add('hidden'); }, ms || 1800);
  }
  function flash() { var f = $('flash'); f.classList.add('on'); requestAnimationFrame(function () { requestAnimationFrame(function () { f.classList.remove('on'); }); }); }

  function celebOf(level) { return R.CELEB_BY_ID[level.celebs[0]]; }
  function lookWithItem(c) { return Object.assign({}, c.look, { item: c.item }); }

  function buildWall() {
    var wall = $('wall'); wall.innerHTML = '';
    var open = R.unlockedCount(save);
    R.LEVELS.forEach(function (lv, i) {
      var b = document.createElement('button');
      b.className = 'tile' + (i >= open ? ' locked' : '') + (i === open - 1 && !save.levels[lv.id] ? ' next' : '') + (lv.finale ? ' finale' : '');
      var cv = document.createElement('canvas'); cv.width = 128; cv.height = 148;
      if (lv.finale) drawTrophy(cv, i >= open);
      else D.drawPortrait(cv, lookWithItem(celebOf(lv)), i >= open);
      var nm = document.createElement('div'); nm.className = 'nm';
      nm.textContent = i >= open ? '???' : lv.finale ? 'Gala' : celebOf(lv).name.split(' ').slice(-1)[0];
      var st = document.createElement('div'); st.className = 'st';
      var got = save.levels[lv.id] ? save.levels[lv.id].stars : 0;
      st.textContent = i >= open ? '🔒' : got ? '⭐'.repeat(got) : '';
      b.appendChild(cv); b.appendChild(nm); b.appendChild(st);
      if (i < open) b.onclick = function () { startLevel(i); };
      wall.appendChild(b);
    });
    var n = Object.keys(save.badges).length;
    $('badge-count').textContent = n + '/' + R.BADGES.length;
  }
  function drawTrophy(cv, dark) {
    var c = cv.getContext('2d'), s = cv.width / 64;
    c.save(); c.scale(s, s);
    c.fillStyle = dark ? '#2a2140' : '#e8c04a';
    c.beginPath(); c.moveTo(18, 14); c.lineTo(46, 14); c.quadraticCurveTo(46, 40, 32, 44); c.quadraticCurveTo(18, 40, 18, 14); c.fill();
    c.fillRect(29, 44, 6, 10); c.fillRect(22, 54, 20, 5);
    c.lineWidth = 3; c.strokeStyle = c.fillStyle;
    c.beginPath(); c.arc(16, 22, 6, Math.PI * 0.5, Math.PI * 1.5); c.stroke();
    c.beginPath(); c.arc(48, 22, 6, -Math.PI * 0.5, Math.PI * 0.5); c.stroke();
    if (!dark) { c.fillStyle = '#fff6c0'; D.star(c, 32, 26, 7); }
    c.restore();
  }

  function goTitle() {
    state.screen = 'title';
    setHud(false);
    buildWall();
    var next = Math.min(R.unlockedCount(save) - 1, R.LEVELS.length - 1);
    if (save.levels[R.LEVELS[next].id] && next === R.LEVELS.length - 1) next = 0;
    $('btn-play').textContent = '▶ Play' + (Object.keys(save.levels).length ? ': ' + (R.LEVELS[next].finale ? 'the Gala' : celebOf(R.LEVELS[next]).name.split(' ')[0]) : '');
    $('btn-play').onclick = function () { startLevel(next); };
    show('title');
    if (DR) DR.refresh(GAME);
    // A random busy scene behind the menu.
    buildScene(R.LEVELS[Math.floor(Math.random() * 8)], (Math.random() * 2147483647) | 0);
    resetCam();
  }

  function buildScene(level, seed) {
    state.level = level;
    var dims = viewH > viewW * 1.1 ? R.DIMS.tall : R.DIMS.land;
    state.scene = R.generateScene(level, seed, dims);
    state.list = D.buildDrawList(state.scene);
    var bg = document.createElement('canvas'), bs = 2;
    bg.width = state.scene.w * bs; bg.height = state.scene.h * bs;
    var bctx = bg.getContext('2d'); bctx.scale(bs, bs);
    D.drawBackground(bctx, state.scene);
    state.bg = bg;
    resize();
  }

  function startLevel(i) {
    ac();
    state.mode = 'level'; state.levelIndex = i; state.dayKey = null;
    buildScene(R.LEVELS[i], (Math.random() * 2147483647) | 0);
    showIntro();
  }
  function startDaily(seed, key) {
    ac();
    state.mode = 'daily'; state.dayKey = key;
    buildScene(R.dailyLevel(seed), seed);
    showIntro();
  }

  function showIntro() {
    state.screen = 'intro';
    var lv = state.level, pics = $('intro-pics'); pics.innerHTML = '';
    var chips = $('intro-chips'); chips.innerHTML = '';
    if (lv.finale) {
      lv.celebs.forEach(function (id) {
        var cv = document.createElement('canvas'); cv.width = 84; cv.height = 98; cv.style.width = '50px'; cv.style.height = '58px';
        D.drawPortrait(cv, lookWithItem(R.CELEB_BY_ID[id])); pics.appendChild(cv);
      });
      $('intro-name').textContent = '🏆 ' + lv.name;
      $('intro-crime').textContent = lv.blurb;
      ['Catch all 8', 'Tap each star', 'Fans are here too'].forEach(function (t) { var li = document.createElement('li'); li.textContent = t; chips.appendChild(li); });
      $('intro-note').textContent = 'Each star still has their own giveaway in hand.';
    } else {
      var c = celebOf(lv);
      var cv = document.createElement('canvas'); cv.width = 170; cv.height = 196; cv.style.width = '130px'; cv.style.height = '150px';
      D.drawPortrait(cv, lookWithItem(c)); pics.appendChild(cv);
      $('intro-name').textContent = (lv.daily ? '📅 ' : '') + c.name;
      $('intro-crime').textContent = c.crime;
      c.features.forEach(function (f) { var li = document.createElement('li'); li.textContent = f.label; chips.appendChild(li); });
      var ev = document.createElement('li'); ev.className = 'ev'; ev.textContent = '+ ' + c.itemName; chips.appendChild(ev);
      $('intro-note').textContent = 'Superfans dress up like ' + c.name.split(' ')[0] + '. Only the real one has ' + c.itemName + '.' +
        (save.badges.dermot ? '' : ' Psst: Dermot is hiding somewhere too.');
    }
    show('intro');
    setHud(false);
    resetCam();
  }

  function startPlay() {
    state.screen = 'play';
    state.elapsed = 0; state.penalty = 0; state.wrong = 0; state.hints = 0;
    state.found = {}; state.foundCount = 0; state.firstAt = null; state.dermot = false;
    state.marks = []; state.bubbles = []; state.hint = null;
    state.lastTick = performance.now();
    show(null);
    var lv = state.level, row = $('hud-row');
    row.innerHTML = '';
    if (lv.finale) {
      $('hud-face').classList.add('hidden'); row.classList.remove('hidden');
      lv.celebs.forEach(function (id) {
        var cv = document.createElement('canvas'); cv.width = 52; cv.height = 60; cv.dataset.star = id;
        D.drawPortrait(cv, lookWithItem(R.CELEB_BY_ID[id])); row.appendChild(cv);
      });
      $('hud-level').textContent = '0 / 8 caught';
    } else {
      $('hud-face').classList.remove('hidden'); row.classList.add('hidden');
      D.drawPortrait($('hud-face'), lookWithItem(celebOf(lv)));
      $('hud-level').textContent = lv.daily ? 'Daily #' + DR.number(state.dayKey) : (state.levelIndex + 1) + '. ' + lv.name;
    }
    setHud(true);
    resetCam();
  }

  function catchStar(t) {
    state.found[t.star] = true;
    state.foundCount++;
    if (state.firstAt == null) state.firstAt = state.elapsed;
    shutter(); flash();
    if (state.level.finale) {
      var cv = $('hud-row').querySelector('[data-star="' + t.star + '"]'); if (cv) cv.classList.add('got');
      $('hud-level').textContent = state.foundCount + ' / 8 caught';
      if (state.foundCount < state.scene.targets.length) { toast('📸 Got ' + R.CELEB_BY_ID[t.star].name + '!'); state.marks.push({ x: t.x, y: t.y - 24, t: performance.now(), ok: true }); return; }
    }
    finishScene(t);
  }

  function finishScene(lastStar) {
    state.screen = 'found';
    state.foundAt = performance.now();
    var lv = state.level;
    var points = R.levelScore(lv, state.elapsed, state.penalty);
    var stars = R.starsFor(lv, points);
    var total = points + (state.dermot ? R.DERMOT_BONUS : 0);
    var streak = 0, dailyRes = null;
    $('paper-daily').innerHTML = '';
    if (state.mode === 'daily') { dailyRes = DR.finish(GAME, state.dayKey, total, $('paper-daily')); streak = dailyRes.streak;
      var dupe = $('paper-daily').querySelector('button'); if (dupe) dupe.parentNode.removeChild(dupe); }
    var newBadges = R.applyRun(save, {
      levelId: lv.id, daily: state.mode === 'daily', points: total, stars: stars, wrong: state.wrong, hints: state.hints,
      dermot: state.dermot, streak: streak, fastest: lv.finale ? null : state.elapsed
    }, DR ? DR.key() : '');
    storeSave();
    state.result = { points: points, total: total, stars: stars, streak: streak };

    lookAt(lastStar.x, lastStar.y - 24, cam.min * 3);
    var c = lv.finale ? null : celebOf(lv);
    $('paper-date').textContent = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) + (lv.daily ? ' · DAILY #' + DR.number(state.dayKey) : '');
    $('paper-head').textContent = lv.finale ? 'ALL 8 STARS NICKED AT GALA!' : c.headline;
    $('paper-sub').textContent = lv.finale ? '"We only wanted to hold them," say stars. Trophies returned.' : c.sub;
    var sh = '';
    for (var i = 1; i <= 3; i++) sh += i <= stars ? '⭐' : '<span class="off">⭐</span>';
    $('paper-stars').innerHTML = sh;
    $('paper-points').textContent = '+' + total.toLocaleString('en') + ' points';
    var extra = state.elapsed.toFixed(1) + ' s' + (state.penalty ? ' (+' + state.penalty + ' s penalty)' : '');
    if (state.dermot) extra += ' · 🫖 Dermot bonus +' + R.DERMOT_BONUS;
    $('paper-extra').textContent = extra;
    var more = state.mode === 'level' && state.levelIndex + 1 < R.LEVELS.length;
    $('btn-next').textContent = more ? 'Next star ▶' : 'Menu';
    $('btn-share').onclick = function () { shareResult(c, lv); };
    show('found');
    drawPhoto(lastStar);
    if (newBadges.length) {
      newBadges.forEach(function (id, k) {
        var b = R.BADGES.filter(function (x) { return x.id === id; })[0];
        setTimeout(function () { cheer(); toast(b.icon + ' Badge: ' + b.name, 2200); }, 900 + k * 2400);
      });
    }
    dirty = true;
  }

  function shareResult(c, lv) {
    var r = state.result, text;
    if (state.mode === 'daily') text = DR.shareText('Find Dermot 2', URL, state.dayKey, r.total, r.streak) + '\n' + '⭐'.repeat(r.stars) + ' caught ' + c.name;
    else if (lv.finale) text = '🏆 Find Dermot 2: I caught all 8 stars at the Glitter Awards in ' + state.elapsed.toFixed(1) + ' s ' + '⭐'.repeat(r.stars) + '\n' + URL;
    else text = R.shareLine(lv.name, c.name, state.elapsed, r.stars, r.total) + '\n' + URL;
    var b = $('btn-share');
    if (navigator.share) navigator.share({ text: text }).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { b.textContent = '✓ Copied!'; setTimeout(function () { b.textContent = '📤 Share'; }, 1500); });
  }

  // The front-page photo: a close crop of the scene around the star.
  function drawPhoto(t) {
    var pc = $('photo'), c = pc.getContext('2d'), s = 3.2;
    var vw = pc.width / s, vh = pc.height / s, x0 = t.x - vw / 2 + 6, y0 = t.y - 30 - vh / 2;
    c.save();
    c.fillStyle = '#ddd'; c.fillRect(0, 0, pc.width, pc.height);
    c.scale(s, s); c.translate(-x0, -y0);
    c.drawImage(state.bg, 0, 0, state.scene.w, state.scene.h);
    D.drawScene(c, state.scene, state.list, performance.now() / 1000, { x0: x0, y0: y0, x1: x0 + vw, y1: y0 + vh });
    c.restore();
    // newspaper look: a bit of grain and a circle around the culprit
    c.strokeStyle = '#d63a2f'; c.lineWidth = 3;
    c.beginPath(); c.ellipse((t.x - x0) * s, (t.y - 24 - y0) * s, 50, 92, 0.1, 0, Math.PI * 2); c.stroke();
    c.fillStyle = 'rgba(0,0,0,0.06)';
    for (var i = 0; i < 900; i++) c.fillRect(Math.random() * pc.width, Math.random() * pc.height, 1, 1);
  }

  function showBadges() {
    var list = $('badge-list'); list.innerHTML = '';
    R.BADGES.forEach(function (b) {
      var on = !!save.badges[b.id], d = document.createElement('div');
      d.className = 'badge' + (on ? '' : ' off');
      d.innerHTML = '<span class="ic">' + b.icon + '</span><span><b></b><small></small></span>';
      d.querySelector('b').textContent = b.name; d.querySelector('small').textContent = b.desc;
      list.appendChild(d);
    });
    show('badges');
  }

  // ---------- input ----------
  var pointers = {}, drag = null, pinch = null;
  canvas.addEventListener('pointerdown', function (e) {
    canvas.setPointerCapture(e.pointerId);
    pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ids = Object.keys(pointers);
    if (ids.length === 1) drag = { sx: e.clientX, sy: e.clientY, cx: cam.x, cy: cam.y, moved: false };
    else if (ids.length === 2) {
      var a = pointers[ids[0]], b = pointers[ids[1]];
      pinch = { dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, scale: cam.scale };
      drag = null;
    }
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!pointers[e.pointerId]) return;
    pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ids = Object.keys(pointers);
    if (pinch && ids.length === 2) {
      var a = pointers[ids[0]], b = pointers[ids[1]];
      var target = pinch.scale * Math.hypot(a.x - b.x, a.y - b.y) / pinch.dist;
      zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, target / cam.scale);
    } else if (drag) {
      var dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
      if (Math.abs(dx) + Math.abs(dy) > 8) { drag.moved = true; canvas.classList.add('dragging'); }
      if (drag.moved) { cam.x = drag.cx - dx / cam.scale; cam.y = drag.cy - dy / cam.scale; clampCam(); dirty = true; }
    }
  });
  function endPointer(e) {
    var wasDrag = drag;
    delete pointers[e.pointerId];
    if (Object.keys(pointers).length < 2) pinch = null;
    if (Object.keys(pointers).length === 0) {
      canvas.classList.remove('dragging');
      drag = null;
      if (wasDrag && !wasDrag.moved && e.type === 'pointerup') handleTap(e.clientX, e.clientY);
    }
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('wheel', function (e) {
    e.preventDefault();
    if (state.screen !== 'play' && state.screen !== 'found') return;
    zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0015));
  }, { passive: false });
  canvas.addEventListener('dblclick', function (e) { if (state.screen === 'play') zoomAt(e.clientX, e.clientY, 2); });

  var FAN_LINES = ['I\'m just a fan!', 'Autograph? No? OK.', 'Everyone says that!', 'I wish I was them!', 'Not me, I\'m Kevin.', 'Same outfit, no fame.'];
  var CROWD_LINES = ['Who, me?', 'Rude!', 'Nope!', 'I\'m on my lunch break.', 'Wrong person, pal.', 'Do I look famous?', 'Hey!', 'Not today.'];
  function handleTap(sx, sy) {
    if (state.screen !== 'play') return;
    var w = screenToWorld(sx, sy);
    var t = R.starAt(state.scene, w.x, w.y, state.found);
    if (t) { catchStar(t); return; }
    if (!state.dermot && R.dermotAt(state.scene, w.x, w.y)) {
      state.dermot = true; cheer();
      toast('🫖 You found Dermot! +' + R.DERMOT_BONUS);
      state.bubbles.push({ x: state.scene.dermot.x, y: state.scene.dermot.y - 54, text: 'Cuppa? ☕', t: performance.now() });
      return;
    }
    var p = R.personAt(state.scene, w.x, w.y);
    if (p && (p.star || p.dermot)) return; // already caught
    state.penalty += R.PENALTY.wrong; state.wrong++;
    buzz();
    if (navigator.vibrate) navigator.vibrate(40);
    state.marks.push({ x: w.x, y: w.y, t: performance.now() });
    if (p) {
      var lines = p.fan ? FAN_LINES : CROWD_LINES;
      state.bubbles.push({ x: p.x, y: p.y - 54, text: lines[Math.floor(Math.random() * lines.length)], t: performance.now() });
    }
    dirty = true;
  }

  function useHint() {
    if (state.screen !== 'play') return;
    var left = state.scene.targets.filter(function (t) { return !state.found[t.star]; });
    if (!left.length) return;
    state.penalty += R.PENALTY.hint; state.hints++;
    var h = R.hintCircle(state.scene, left[Math.floor(Math.random() * left.length)]);
    h.t = performance.now();
    state.hint = h;
    resetCam();
  }

  $('btn-go').onclick = startPlay;
  $('btn-next').onclick = function () {
    if (state.mode === 'level' && state.levelIndex + 1 < R.LEVELS.length) startLevel(state.levelIndex + 1);
    else goTitle();
  };
  $('btn-hint').onclick = useHint;
  $('btn-quit').onclick = goTitle;
  $('btn-badges').onclick = showBadges;
  $('btn-badges-close').onclick = function () { show('title'); };
  $('btn-zoom-in').onclick = function () { zoomAt(viewW / 2, topInset + (viewH - topInset) / 2, 1.6); };
  $('btn-zoom-out').onclick = function () { zoomAt(viewW / 2, topInset + (viewH - topInset) / 2, 1 / 1.6); };

  window.addEventListener('keydown', function (e) {
    if (e.key === '+' || e.key === '=') $('btn-zoom-in').onclick();
    else if (e.key === '-' || e.key === '_') $('btn-zoom-out').onclick();
    else if (e.key === 'h' || e.key === 'H') useHint();
    else if (e.key === 'Escape' && state.screen !== 'title') goTitle();
    else if (e.key === 'Enter') {
      var btn = { title: 'btn-play', intro: 'btn-go', found: 'btn-next' }[state.screen];
      if (btn) $(btn).click();
    }
  });
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', function () { state.lastTick = performance.now(); });

  // ---------- rendering ----------
  function render(now) {
    var t = now / 1000;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#24163f';
    ctx.fillRect(0, 0, viewW, viewH);
    if (!state.scene) return;
    var W = state.scene.w, H = state.scene.h;
    ctx.save();
    ctx.translate(0, topInset);
    ctx.scale(cam.scale, cam.scale);
    ctx.translate(-cam.x, -cam.y);
    ctx.drawImage(state.bg, 0, 0, W, H);
    var view = { x0: cam.x, y0: cam.y, x1: cam.x + viewW / cam.scale, y1: cam.y + (viewH - topInset) / cam.scale };
    D.drawScene(ctx, state.scene, state.list, t, view);

    var k = 1 / Math.sqrt(cam.scale / cam.min);
    state.marks = state.marks.filter(function (m) { return now - m.t < 1200; });
    state.marks.forEach(function (m) {
      var a = 1 - (now - m.t) / 1200, s = 8 * k;
      if (m.ok) {
        ctx.strokeStyle = 'rgba(91,224,138,' + a + ')'; ctx.lineWidth = 4 * k;
        ctx.beginPath(); ctx.arc(m.x, m.y, 30 + (1 - a) * 20, 0, Math.PI * 2); ctx.stroke();
        return;
      }
      ctx.strokeStyle = 'rgba(220,40,40,' + a + ')'; ctx.lineWidth = 3 * k;
      ctx.beginPath(); ctx.moveTo(m.x - s, m.y - s); ctx.lineTo(m.x + s, m.y + s);
      ctx.moveTo(m.x + s, m.y - s); ctx.lineTo(m.x - s, m.y + s); ctx.stroke();
    });

    // found stars in the finale get a green ring
    state.scene.targets.forEach(function (tg) {
      if (!state.found[tg.star] || state.screen !== 'play') return;
      ctx.strokeStyle = 'rgba(91,224,138,0.9)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(tg.x, tg.y - 24, 30, 0, Math.PI * 2); ctx.stroke();
    });

    // speech bubbles
    state.bubbles = state.bubbles.filter(function (b) { return now - b.t < 1600; });
    state.bubbles.forEach(function (b) {
      var a = Math.min(1, (1600 - (now - b.t)) / 300), fs = Math.max(9, 13 * k);
      ctx.font = 'bold ' + fs + 'px "Trebuchet MS", sans-serif';
      var w = ctx.measureText(b.text).width + fs, h = fs * 1.6, bx = b.x - w / 2, by = b.y - h - (now - b.t) / 200;
      ctx.globalAlpha = a;
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#2a1a44'; ctx.lineWidth = 1.5 * k;
      ctx.beginPath(); ctx.moveTo(b.x - 4 * k, by + h); ctx.lineTo(b.x, by + h + 6 * k); ctx.lineTo(b.x + 4 * k, by + h);
      ctx.lineTo(bx + w, by + h); ctx.lineTo(bx + w, by); ctx.lineTo(bx, by); ctx.lineTo(bx, by + h); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2a1a44'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(b.text, b.x, by + h / 2);
      ctx.textBaseline = 'alphabetic'; ctx.globalAlpha = 1;
    });

    if (state.hint) {
      var age = now - state.hint.t;
      if (age > 3000) state.hint = null;
      else {
        var ha = Math.min(1, (3000 - age) / 600) * 0.55;
        ctx.fillStyle = 'rgba(20,10,40,' + ha + ')';
        ctx.beginPath(); ctx.rect(-50, -50, W + 100, H + 100);
        ctx.arc(state.hint.x, state.hint.y, state.hint.r, 0, Math.PI * 2, true); ctx.fill();
        ctx.strokeStyle = 'rgba(255,212,90,' + (ha * 1.6) + ')'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(state.hint.x, state.hint.y, state.hint.r, 0, Math.PI * 2); ctx.stroke();
      }
    }
    if (state.screen === 'title' || state.screen === 'intro') {
      ctx.fillStyle = 'rgba(36,22,63,0.45)'; ctx.fillRect(cam.x - 10, cam.y - 10, viewW / cam.scale + 20, viewH / cam.scale + 20);
    }
    ctx.restore();
  }

  var lastDraw = 0;
  function frame(now) {
    if (state.screen === 'play') {
      var dt = Math.min(0.25, (now - state.lastTick) / 1000);
      state.elapsed += dt;
      $('hud-time').textContent = state.elapsed.toFixed(1) + 's' + (state.penalty ? ' (+' + state.penalty + ')' : '');
      $('hud-points').textContent = R.levelScore(state.level, state.elapsed, state.penalty);
    }
    state.lastTick = now;
    // Things wiggle, so redraw ~30 times a second while playing, less on menus.
    // Zoomed right out everything is tiny and there is a lot to draw, so wiggle slower.
    var gap = state.screen === 'play' || state.screen === 'found' ? (cam.scale < cam.min * 1.8 ? 80 : 33) : 120;
    if (dirty || now - lastDraw > gap) { render(now); dirty = false; lastDraw = now; }
    requestAnimationFrame(frame);
  }

  // ---------- start ----------
  resize();
  goTitle();
  if (DR) {
    DR.mount({ game: GAME, title: 'Find Dermot 2', url: URL, after: $('btn-play'), label: 'Daily star', btnClass: 'daily-btn',
      onPlay: function (seed, key) { startDaily(seed, key); } });
  }
  requestAnimationFrame(frame);

  // Small hook for automated tests.
  window.__fd2 = { state: state, cam: cam, save: function () { return save; }, worldToScreen: function (x, y) {
    return { x: (x - cam.x) * cam.scale, y: (y - cam.y) * cam.scale + topInset };
  } };
})();
