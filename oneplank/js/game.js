/* One Plank Short: screens, drawing and touch. Rules live in rules.js. */
(function () {
  'use strict';
  var R = window.OPS, LEVELS = window.OPS_LEVELS, CHAPTERS = window.OPS_CHAPTERS, Draw = window.Draw, Sfx = window.Sfx;
  var KEY = 'oneplank.v1';
  var GUIDED = { b1: true, b2: true, b3: true };
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- save ---------- */
  var save = load();
  function load() {
    var s = R.freshSave();
    try {
      var got = JSON.parse(localStorage.getItem(KEY));
      if (got && got.v === 1) {
        Object.keys(s).forEach(function (k) { if (got[k] !== undefined) s[k] = got[k]; });
        s.stats = Object.assign(R.freshSave().stats, got.stats || {});
        s.daily = Object.assign(R.freshSave().daily, got.daily || {});
      }
    } catch (e) { /* fresh */ }
    return s;
  }
  function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* private mode */ } }
  function checkBadges() {
    var got = R.newBadges(save, LEVELS, CHAPTERS);
    store();
    got.forEach(function (id, i) {
      var b = R.BADGES.filter(function (x) { return x.id === id; })[0];
      setTimeout(function () { toast(b.icon + ' New badge: ' + b.name); Sfx.play('cheer'); }, 600 + i * 1900);
    });
  }

  /* ---------- screens ---------- */
  function show(id) {
    ['home', 'levels', 'play'].forEach(function (s) { $(s).classList.toggle('hidden', s !== id); });
    if (id === 'home') renderHome();
    if (id === 'levels') renderLevels();
    if (id === 'play') resize();
  }
  var toastT = 0;
  function toast(msg) {
    var t = $('toast'); t.textContent = msg; t.classList.remove('hidden');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.add('hidden'); }, 1800);
  }
  function unlocked(i) { return i === 0 || (save.stars[LEVELS[i - 1].id] || 0) > 0; }
  function nextIndex() {
    for (var i = 0; i < LEVELS.length; i++) if (!save.stars[LEVELS[i].id] && unlocked(i)) return i;
    return -1;
  }
  function renderHome() {
    document.querySelectorAll('[data-pic]').forEach(function (c) { Draw.pic(c, c.getAttribute('data-pic')); });
    var n = nextIndex();
    $('playLbl').textContent = n < 0 ? 'Play' : n === 0 ? 'Play' : 'Bridge ' + (n + 1);
    var k = R.dayKey(), st = R.streakNow(save.daily, k), done = save.daily.done[k];
    $('dailyName').textContent = 'Daily bridge ' + R.dateLabel(k);
    $('dailySub').textContent = done ? 'Done today · best ' + save.daily.scores[k] : 'Same bridge for everyone today';
    $('streakTxt').textContent = st ? '🔥' + st : '';
    $('starsSub').textContent = '⭐ ' + R.totalStars(save) + ' / ' + LEVELS.length * 3;
    $('badgesSub').textContent = Object.keys(save.badges).length + ' / ' + R.BADGES.length;
    $('soundBtn').textContent = Sfx.on() ? '🔊' : '🔇';
  }
  function renderLevels() {
    var box = $('chapterList'); box.innerHTML = '';
    $('levelsStars').textContent = '⭐ ' + R.totalStars(save);
    var next = nextIndex();
    CHAPTERS.forEach(function (ch) {
      var first = LEVELS.findIndex(function (l) { return l.id === ch.levels[0]; });
      var d = document.createElement('div'); d.className = 'chapter' + (unlocked(first) ? '' : ' locked');
      var h = document.createElement('h3'); h.textContent = ch.icon + ' ' + ch.name; d.appendChild(h);
      var grid = document.createElement('div'); grid.className = 'lvgrid';
      ch.levels.forEach(function (id) {
        var i = LEVELS.findIndex(function (l) { return l.id === id; }), st = save.stars[id] || 0;
        var b = document.createElement('button');
        b.className = 'lv' + (unlocked(i) ? '' : ' lock') + (i === next ? ' next' : '');
        b.innerHTML = (unlocked(i) ? (i + 1) : '🔒') + '<small>' + '⭐'.repeat(st) + '<span style="opacity:.25">' + '⭐'.repeat(3 - st) + '</span></small>';
        b.title = LEVELS[i].name;
        b.onclick = function () { if (unlocked(i)) startLevel(i); else { Sfx.play('nope'); toast('🔒 Cross bridge ' + i + ' first'); } };
        grid.appendChild(b);
      });
      d.appendChild(grid); box.appendChild(d);
    });
  }
  function renderBadges() {
    var g = $('badgeGrid'); g.innerHTML = '';
    R.BADGES.forEach(function (b) {
      var d = document.createElement('div'); d.className = 'badge' + (save.badges[b.id] ? '' : ' off');
      d.innerHTML = '<div class="bi">' + b.icon + '</div><b>' + b.name + '</b>' + b.text;
      g.appendChild(d);
    });
    $('badges').classList.remove('hidden');
  }

  /* ---------- a game ---------- */
  var cur = null;
  function startLevel(i) {
    begin(LEVELS[i], 'level', i);
  }
  function startDaily() {
    var k = R.dayKey();
    begin(R.dailyLevel(k), 'daily', -1, k);
  }
  function begin(level, mode, idx, day) {
    LevelTime.start(level.id);
    cur = { level: level, mode: mode, idx: idx, day: day, placed: level.bag.map(function () { return null; }),
            hints: 0, hintT: -9, hintJ: -1, startT: 0, phase: 'build', anim: 0, fell: [], fallAt: -1, stable: [],
            guided: !!GUIDED[level.id], wiggle: { i: -1, t: -9 } };
    $('levelName').textContent = (mode === 'daily' ? '☀️ ' : (idx + 1) + '. ') + level.name;
    $('result').classList.add('hidden');
    restable();
    show('play');
  }
  function restable() {
    cur.stable = R.stability(cur.level, cur.placed);
    var left = R.leftovers(cur.placed), bc = $('bagCount');
    bc.textContent = left === 0 ? '🎒 Empty!' : '🎒 ' + left + ' left';
    bc.classList.toggle('bad', left > 0);
  }
  function startClock() { if (!cur.startT) cur.startT = performance.now(); }

  /* ---------- layout ---------- */
  var cv = $('cv'), g = cv.getContext('2d'), L = { W: 0, H: 0, s: 20, ox: 0, oy: 0, ts: 16, tray: [], trayY: 0 };
  function resize() {
    if (!cur) return;
    var r = $('stage').getBoundingClientRect(), dpr = Math.min(3, window.devicePixelRatio || 1);
    L.W = r.width; L.H = r.height;
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    var I = R.info(cur.level);
    // the tray: every bag piece lying flat, packed in rows
    L.ts = Math.max(16, Math.min(30, Math.floor(L.W / 14)));
    var rowsH = packTray(true);
    var boardH = L.H - rowsH - 10;
    L.s = Math.max(10, Math.floor(Math.min(L.W / I.cols, boardH / I.rows)));
    L.ox = Math.floor((L.W - I.cols * L.s) / 2); L.oy = 0;
    L.trayY = I.rows * L.s + 10;
    packTray(false);
  }
  // lays out tray slots for all bag pieces (so slots never move); returns the tray height
  function packTray(measure) {
    var pad = L.ts * 0.7, x = pad, y = 0, rowH = L.ts, slots = [], maxW = L.W - pad;
    cur.level.bag.forEach(function (shape, i) {
      var cells = R.shapeCells(shape, 0), w = 0, h = 0;
      cells.forEach(function (c) { w = Math.max(w, c[0] + 1); h = Math.max(h, c[1] + 1); });
      var pw = w * L.ts, ph = h * L.ts;
      if (x + pw > maxW && x > pad) { x = pad; y += rowH + pad * 0.7; rowH = L.ts; }
      slots.push({ i: i, x: x, y: y, w: pw, h: ph });
      x += pw + pad; rowH = Math.max(rowH, ph);
    });
    var total = y + rowH + 8;
    if (!measure) {
      // centre each row
      var rows = {};
      slots.forEach(function (sl) { (rows[sl.y] = rows[sl.y] || []).push(sl); });
      Object.keys(rows).forEach(function (k) {
        var r = rows[k], last = r[r.length - 1], shift = (L.W - (last.x + last.w) - r[0].x) / 2;
        r.forEach(function (sl) { sl.x += shift; sl.y += L.trayY + 4; });
      });
      L.tray = slots;
    }
    return total;
  }
  if (window.ResizeObserver) new ResizeObserver(function () { resize(); }).observe($('stage'));
  window.addEventListener('resize', resize);

  /* ---------- touch ---------- */
  var drag = null;
  function pt(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function cellAt(p) { return { x: Math.floor((p.x - L.ox) / L.s), y: Math.floor((p.y - L.oy) / L.s) }; }
  cv.addEventListener('pointerdown', function (e) {
    if (!cur || cur.phase !== 'build') return;
    var p = pt(e), c = cellAt(p);
    var o = R.owners(cur.level, cur.placed, -1);
    var lift = e.pointerType === 'touch' ? L.s * 1.1 : 0;
    if (o[c.y] && o[c.y][c.x] >= 0) {
      var i = o[c.y][c.x], pc = cur.placed[i];
      drag = { i: i, from: 'board', orig: pc, rot: pc.rot, gx: (p.x - L.ox) / L.s - pc.x, gy: (p.y - L.oy) / L.s - pc.y,
               sx: p.x, sy: p.y, x: p.x, y: p.y, moved: false, lift: lift, cell: c };
    } else {
      var sl = L.tray.filter(function (t) { return !cur.placed[t.i] && p.x >= t.x - 6 && p.x <= t.x + t.w + 6 && p.y >= t.y - 8 && p.y <= t.y + t.h + 8; })[0];
      if (!sl) return;
      // grab it by the same spot, scaled up to board size
      drag = { i: sl.i, from: 'tray', orig: null, rot: 0, gx: (p.x - sl.x) / L.ts, gy: (p.y - sl.y) / L.ts,
               sx: p.x, sy: p.y, x: p.x, y: p.y, moved: false, lift: lift };
      Sfx.play('pick');
    }
    startClock();
    cv.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  cv.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var p = pt(e); drag.x = p.x; drag.y = p.y;
    if (!drag.moved && Math.hypot(p.x - drag.sx, p.y - drag.sy) > 8) {
      drag.moved = true;
      if (drag.from === 'board') { cur.placed[drag.i] = null; restable(); }
    }
  });
  function dropSpot() {
    var lift = drag.moved ? drag.lift : 0;
    return { shape: cur.level.bag[drag.i], rot: drag.rot,
             x: Math.round((drag.x - L.ox) / L.s - drag.gx), y: Math.round((drag.y - lift - L.oy) / L.s - drag.gy) };
  }
  cv.addEventListener('pointerup', function () {
    if (!drag) return;
    var d = drag; drag = null;
    if (!d.moved) {
      if (d.from === 'board') turn(d.i, d.cell);
      else { wiggleTray(d.i); }
      return;
    }
    var spot = { shape: cur.level.bag[d.i], rot: d.rot, x: 0, y: 0 };
    drag = d; var s2 = dropSpot(); drag = null;
    spot.x = s2.x; spot.y = s2.y;
    if (R.canPlace(cur.level, cur.placed, spot, d.i)) {
      cur.placed[d.i] = spot; Sfx.play('knock');
      if (cur.guided) cur.guideT = performance.now();
    } else if (d.from === 'board' && d.y < L.trayY - L.s * 0.5) {
      cur.placed[d.i] = d.orig; Sfx.play('nope');
    } else { Sfx.play('plop'); }
    restable();
  });
  cv.addEventListener('pointercancel', function () {
    if (drag && drag.from === 'board' && drag.moved) cur.placed[drag.i] = drag.orig;
    drag = null; restable();
  });
  function wiggleTray(i) { cur.wiggle = { i: i, t: performance.now() / 1000 }; Sfx.play('pick'); toast('👆 Drag it onto the bridge'); }

  // tap a placed plank to stand it up / lay it down, keeping the tapped cell where it is
  function turn(i, cell) {
    var p = cur.placed[i];
    if (!R.SHAPES[p.shape].turns) { cur.wiggle = { i: i, t: performance.now() / 1000, board: true }; Sfx.play('nope'); return; }
    var len = R.size(p.shape), k = p.rot === 1 ? cell.y - p.y : cell.x - p.x;
    var tries = [k]; for (var q = 0; q < len; q++) if (q !== k) tries.push(q);
    tries.sort(function (a, b) { return Math.abs(a - k) - Math.abs(b - k); });
    for (var j = 0; j < tries.length; j++) {
      var kk = tries[j];
      var np = p.rot === 1 ? { shape: p.shape, rot: 0, x: cell.x - kk, y: cell.y } : { shape: p.shape, rot: 1, x: cell.x, y: cell.y - kk };
      if (R.canPlace(cur.level, cur.placed, np, i)) { cur.placed[i] = np; Sfx.play('turn'); restable(); return; }
    }
    cur.wiggle = { i: i, t: performance.now() / 1000, board: true }; Sfx.play('nope'); toast('No room to turn it here');
  }

  /* ---------- hints ---------- */
  function matched(sp) {
    var want = R.cellsOf(sp).map(String).sort().join('|');
    return cur.placed.some(function (p) { return p && p.shape === sp.shape && R.cellsOf(p).map(String).sort().join('|') === want; });
  }
  // is this placed piece exactly where the plan has one?
  function onPlan(p) {
    var mine = R.cellsOf(p).map(String).sort().join('|');
    return cur.level.sol.some(function (sp) { return sp.shape === p.shape && R.cellsOf(sp).map(String).sort().join('|') === mine; });
  }
  function firstMissing() {
    for (var j = 0; j < cur.level.sol.length; j++) if (!matched(cur.level.sol[j])) return j;
    return -1;
  }
  $('hintBtn').onclick = function () {
    if (!cur || cur.phase !== 'build') return;
    var j = firstMissing();
    if (j < 0) { toast('Looks right! Press Walk'); return; }
    cur.hintJ = j; cur.hintT = performance.now() / 1000;
    cur.hints++;
    Sfx.play('plop');
    if (cur.mode === 'daily') toast('💡 Hint (−100 points)');
  };
  $('resetBtn').onclick = function () {
    if (!cur || cur.phase !== 'build') return;
    cur.placed = cur.placed.map(function () { return null; }); restable(); Sfx.play('plop');
  };

  /* ---------- walking ---------- */
  $('walkBtn').onclick = function () {
    if (!cur || cur.phase !== 'build') return;
    startClock();
    var j = R.judge(cur.level, cur.placed);
    cur.result = j; cur.anim = performance.now() / 1000;
    cur.secs = (performance.now() - cur.startT) / 1000;
    if (j.fell.length) { cur.phase = 'fall'; Sfx.play('crash'); save.stats.tipped++; store(); }
    else cur.phase = 'walk';
  };

  function finish() {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    var j = cur.result, lv = cur.level;
    var pan = $('result');
    $('shareBox').classList.add('hidden');
    $('resNext').classList.add('hidden'); $('resShare').classList.add('hidden');
    $('resRetry').textContent = '↺ Try again';
    if (!j.crossed) {
      $('resIcon').textContent = j.fell.length ? '🙃' : '💦';
      $('resTitle').textContent = j.fell.length ? 'Wobbly!' : 'Splash!';
      $('resStars').innerHTML = '';
      $('resText').textContent = j.fell.length ? 'The red pieces tip over. Put something under both ends, or under the middle.' : 'There is a gap in the road.';
      $('resRetry').textContent = '🔧 Fix it';
      cur.phase = 'build';
      checkBadges();
      pan.classList.remove('hidden');
      return;
    }
    cur.phase = 'done';
    save.stats.crossings++;
    if (j.left === 0) {
      save.stats.perfect++;
      if (!save.stats.fastest || cur.secs < save.stats.fastest) save.stats.fastest = Math.round(cur.secs * 10) / 10;
    }
    $('resIcon').textContent = j.left === 0 ? '🎉' : '🚶';
    $('resTitle').textContent = j.left === 0 ? 'Bag empty!' : 'Across!';
    var st = '';
    for (var k = 0; k < 3; k++) st += '<span class="' + (k < j.stars ? '' : 'off') + '">⭐</span>';
    $('resStars').innerHTML = st;
    for (var q = 0; q < j.stars; q++) (function (q) { setTimeout(function () { Sfx.play('star', q); }, 250 + q * 220); })(q);
    var txt = j.left === 0 ? 'Every piece used. Not one plank short!' : '🪵'.repeat(Math.min(j.left, 8)) + ' ' + j.left + ' left over. Use them all for ⭐⭐⭐';
    if (cur.mode === 'daily') {
      var score = R.dailyScore(j.stars, j.left, cur.hints, cur.secs);
      var rec = R.recordDaily(save.daily, cur.day, score);
      cur.score = score; cur.streak = save.daily.streak;
      txt += '\n' + score + ' points' + (rec.first ? '' : ' (best today: ' + save.daily.scores[cur.day] + ')') + ' · 🔥 ' + save.daily.streak + ' day' + (save.daily.streak === 1 ? '' : 's');
      $('resShare').classList.remove('hidden');
    } else {
      txt += '\n' + LevelTime.finish(j.stars, save.stars[lv.id]);
      save.stars[lv.id] = Math.max(save.stars[lv.id] || 0, j.stars);
      if (cur.idx + 1 < LEVELS.length) $('resNext').classList.remove('hidden');
      $('resShare').classList.remove('hidden');
    }
    $('resText').textContent = txt;
    $('resText').style.whiteSpace = 'pre-line';
    store();
    $('resCompare').textContent = '';
    if (cur.mode === 'daily' && window.Leaderboard) Leaderboard.compare($('resCompare'), 'today');
    checkBadges();
    setTimeout(function () { pan.classList.remove('hidden'); }, 300);
  }
  $('resRetry').onclick = function () {
    $('result').classList.add('hidden');
    if (cur.phase === 'done') { cur.phase = 'build'; cur.placed = cur.placed.map(function () { return null; }); cur.startT = 0; cur.hints = 0; LevelTime.start(cur.level.id); }
    cur.phase = 'build'; restable();
  };
  $('resNext').onclick = function () { $('result').classList.add('hidden'); startLevel(cur.idx + 1); };
  $('resHome').onclick = function () { $('result').classList.add('hidden'); show('home'); };
  $('resShare').onclick = function () {
    var j = cur.result, url = 'https://kallejandersson.github.io/oneplank/';
    var name = cur.mode === 'daily' ? 'Daily ' + R.dateLabel(cur.day) + ' · ' + cur.score + ' pts' : 'Bridge ' + (cur.idx + 1);
    var text = R.shareText(name, j.stars, j.left, cur.secs, cur.mode === 'daily' ? cur.streak : 0, url);
    save.stats.shares++; store(); checkBadges();
    if (navigator.share) { navigator.share({ text: text }).catch(function () { /* closed */ }); return; }
    var box = $('shareBox'); box.textContent = text; box.classList.remove('hidden');
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { toast('📋 Copied!'); }, function () { /* shown */ });
  };

  /* ---------- buttons ---------- */
  $('playBtn').onclick = function () { var n = nextIndex(); if (n < 0) show('levels'); else startLevel(n); };
  $('dailyBtn').onclick = startDaily;
  $('levelsBtn').onclick = function () { show('levels'); };
  $('badgesBtn').onclick = renderBadges;
  $('badgesClose').onclick = function () { $('badges').classList.add('hidden'); };
  $('backBtn').onclick = function () { cur.phase = 'build'; show(cur.mode === 'daily' ? 'home' : 'levels'); };
  $('soundBtn').onclick = function () { $('soundBtn').textContent = Sfx.toggle() ? '🔊' : '🔇'; };
  document.querySelectorAll('[data-home]').forEach(function (b) { b.onclick = function () { show('home'); }; });

  /* ---------- drawing ---------- */
  function frame(ms) {
    requestAnimationFrame(frame);
    if (!cur || $('play').classList.contains('hidden') || !L.W) return;
    var t = ms / 1000, s = L.s, lv = cur.level, I = R.info(lv);
    g.clearRect(0, 0, L.W, L.H);
    Draw.scene(g, lv, L.ox, L.oy, s, t, !!drag);
    var walkY = L.oy + (I.S.y + 1) * s;

    // guided start: the whole bridge drawn in dotted lines
    if (cur.guided && cur.phase === 'build') {
      lv.sol.forEach(function (sp) { if (!matched(sp)) Draw.outline(g, R.cellsOf(sp), L.ox, L.oy, s, 'rgba(255,200,61,1)', t); });
    }
    if (cur.hintJ >= 0 && t - cur.hintT < 3 && cur.phase === 'build') {
      Draw.outline(g, R.cellsOf(lv.sol[cur.hintJ]), L.ox, L.oy, s, 'rgba(76,175,80,1)', t);
    }

    // placed pieces
    var fallT = cur.phase === 'fall' ? t - cur.anim : 0;
    cur.placed.forEach(function (p, i) {
      if (!p) return;
      var cells = R.cellsOf(p), unstable = !cur.stable[i];
      var dx = 0, dy = 0;
      if (cur.wiggle.board && cur.wiggle.i === i && t - cur.wiggle.t < 0.4) dx = Math.sin((t - cur.wiggle.t) * 60) * 3;
      g.save();
      if (cur.phase === 'fall' && unstable) {
        dy = 0.5 * 2200 * fallT * fallT * (s / 40);
        var cx = L.ox + (cells[0][0] + 0.5) * s, cy = L.oy + (cells[0][1] + 0.5) * s;
        g.translate(cx, cy + dy); g.rotate(fallT * 2.5 * (i % 2 ? 1 : -1)); g.translate(-cx, -cy);
      } else if (unstable && cur.phase === 'build') {
        var cx2 = L.ox + (cells[0][0] + 0.5) * s, cy2 = L.oy + (cells[0][1] + 0.5) * s;
        g.translate(cx2, cy2); g.rotate(Math.sin(t * 6 + i) * 0.04); g.translate(-cx2, -cy2);
      }
      g.translate(dx, 0);
      Draw.piece(g, p.shape, cells, L.ox, L.oy, s, unstable ? { tint: '#e0533d' } : null);
      g.restore();
      if (unstable && cur.phase === 'build') {
        var mx = 0, my = 0; cells.forEach(function (c) { mx += c[0]; my += c[1]; });
        mx = L.ox + (mx / cells.length + 0.5) * s; my = L.oy + (my / cells.length + 0.5) * s;
        g.fillStyle = '#e0533d'; g.beginPath(); g.arc(mx, my, s * 0.22, 0, 7); g.fill();
        g.fillStyle = '#fff'; g.font = 'bold ' + Math.round(s * 0.32) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('!', mx, my + 1);
      }
    });
    if (cur.phase === 'fall' && fallT > 1.3) { cur.phase = 'over'; finish(); }

    // the walker
    var wx, wy = walkY, mood = '';
    if (cur.phase === 'walk' || cur.phase === 'done' || (cur.phase === 'over' && !cur.result.fell.length)) {
      var j = cur.result, wt = t - cur.anim, speed = 3.2;
      var endX = j.crossed ? I.G.x + 0.5 : j.fallAt + 0.3;
      var pos = I.S.x + 0.5 + Math.min(wt * speed, endX - I.S.x - 0.5);
      wx = L.ox + pos * s;
      if (!j.crossed && wt * speed >= endX - I.S.x - 0.5) {
        var ft = wt - (endX - I.S.x - 0.5) / speed;
        wy = walkY + 0.5 * 2400 * ft * ft * (s / 40); mood = 'oh';
        if (cur.phase === 'walk' && ft > 0.25) Sfx.play('splash');
        if (cur.phase === 'walk' && ft > 0.25) cur.phase = 'over';
        if (ft > 1.0 && !cur.overShown) { cur.overShown = true; finish(); }
      } else if (j.crossed && pos >= endX - 0.001) {
        wy = walkY - Math.abs(Math.sin((wt - (endX - I.S.x - 0.5) / speed) * 7)) * s * 0.35;
        if (cur.phase === 'walk') { cur.phase = 'done'; Sfx.play('cheer'); finish(); }
      } else if (Math.floor(wt * speed * 2) !== cur.lastStep) { cur.lastStep = Math.floor(wt * speed * 2); Sfx.play('step'); }
      if (cur.phase === 'done') confetti(t);
    } else {
      cur.overShown = false;
      wx = L.ox + (I.S.x + 0.5) * s;
    }
    if (wy < L.H + s) Draw.walker(g, wx, wy, s, cur.phase === 'walk' ? t : 0, mood);

    // tray
    g.fillStyle = 'rgba(255,248,236,.85)';
    var trayB = 0; L.tray.forEach(function (sl) { trayB = Math.max(trayB, sl.y + sl.h); });
    Draw.rr(g, 4, L.trayY - 2, L.W - 8, trayB - L.trayY + 12, 14); g.fill();
    L.tray.forEach(function (sl) {
      if (cur.placed[sl.i] || (drag && drag.i === sl.i)) {
        g.strokeStyle = 'rgba(139,85,39,.25)'; g.setLineDash([4, 4]); g.lineWidth = 1.5;
        Draw.rr(g, sl.x, sl.y, sl.w, sl.h, 6); g.stroke(); g.setLineDash([]);
        return;
      }
      var dx = cur.wiggle.i === sl.i && !cur.wiggle.board && t - cur.wiggle.t < 0.4 ? Math.sin((t - cur.wiggle.t) * 60) * 3 : 0;
      Draw.piece(g, cur.level.bag[sl.i], R.shapeCells(cur.level.bag[sl.i], 0), sl.x + dx, sl.y, L.ts);
    });

    // the piece being dragged
    if (drag && drag.moved) {
      var spot = dropSpot(), ok = R.canPlace(lv, cur.placed, spot, drag.i);
      if (spot.y >= 0) Draw.outline(g, R.cellsOf(spot), L.ox, L.oy, s, ok ? 'rgba(76,175,80,1)' : 'rgba(224,83,61,1)', t);
      var cells = R.shapeCells(spot.shape, drag.rot);
      g.save(); g.globalAlpha = 0.92;
      Draw.piece(g, spot.shape, cells, drag.x - drag.gx * s, drag.y - drag.lift - drag.gy * s, s);
      g.restore();
    }

    // guided hand
    if (cur.guided && cur.phase === 'build' && !drag) guideHand(t);
  }
  var confettiBits = null;
  function confetti(t) {
    if (!confettiBits) { confettiBits = []; for (var i = 0; i < 40; i++) confettiBits.push({ x: Math.random(), v: 0.4 + Math.random(), c: ['#ffc83d', '#e0533d', '#4caf50', '#3b7fd4'][i % 4], p: Math.random() * 6 }); }
    var ct = t - cur.anim;
    confettiBits.forEach(function (b) {
      var y = ((ct * b.v * 0.35 + b.p / 6) % 1) * L.trayY;
      g.fillStyle = b.c; g.fillRect(b.x * L.W + Math.sin(ct * 3 + b.p) * 8, y, 6, 4);
    });
  }
  // a hand that shows the next move: drag a piece onto its dotted spot, or tap it to stand it up
  function guideHand(t) {
    var j = firstMissing(); if (j < 0) return;
    var sp = cur.level.sol[j], s = L.s, cells = R.cellsOf(sp);
    var tx = L.ox + (cells[0][0] + 0.5) * s, ty = L.oy + (cells[0][1] + 0.5) * s;
    // a placed plank of this shape lying over the spot: show a tap
    var lying = -1;
    cur.placed.forEach(function (p, i) {
      if (lying >= 0 || !p || p.shape !== sp.shape || onPlan(p)) return;
      var pc = R.cellsOf(p).map(String);
      if (cells.some(function (c) { return pc.indexOf(String(c)) >= 0; })) lying = i;
    });
    g.save(); g.font = Math.round(s * 0.9) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'top';
    if (lying >= 0) {
      var k = (t * 1.2) % 1, press = k < 0.3 ? 1 - k / 0.3 * 0.25 : 0.75 + Math.min(1, (k - 0.3) / 0.2) * 0.25;
      g.fillText('👆', tx, ty + s * 0.1 + (1 - press) * s * 0.6);
      g.fillStyle = '#fff'; g.font = 'bold ' + Math.round(s * 0.55) + 'px sans-serif';
      g.fillText('↻', tx + s * 0.8, ty - s * 0.6);
      g.restore(); return;
    }
    var sl = L.tray.filter(function (q) { return !cur.placed[q.i] && cur.level.bag[q.i] === sp.shape; })[0];
    if (!sl) { g.restore(); return; }
    // a standing piece goes down flat first (then gets a tap): find a flat spot over it
    if (sp.rot === 1) {
      for (var k0 = 0; k0 < R.size(sp.shape); k0++) {
        var flat = { shape: sp.shape, rot: 0, x: sp.x - k0, y: sp.y };
        if (R.canPlace(cur.level, cur.placed, flat, -1)) { tx = L.ox + (flat.x + 0.5) * s; break; }
      }
    }
    var fx = sl.x + L.ts * 0.5, fy = sl.y + L.ts * 0.5;
    var u = (t * 0.55) % 1, e = u < 0.15 ? 0 : u > 0.8 ? 1 : (u - 0.15) / 0.65;
    e = e * e * (3 - 2 * e);
    var hx = fx + (tx - fx) * e, hy = fy + (ty - fy) * e;
    if (u > 0.15 && u < 0.85) {
      g.globalAlpha = 0.6;
      Draw.piece(g, sp.shape, R.shapeCells(sp.shape, 0), hx - s * 0.5, hy - s * 0.5, s);
      g.globalAlpha = 1;
    }
    g.fillText('👆', hx + s * 0.2, hy + s * 0.1);
    g.restore();
  }
  requestAnimationFrame(frame);

  // for browser tests
  window.OPS_DEBUG = { cur: function () { return cur; }, L: L, restable: restable };
  show('home');
})();
