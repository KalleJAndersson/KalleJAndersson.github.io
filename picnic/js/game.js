/* Picnic Pack: screens, drag and drop, sound and saving. Rules live in rules.js. */
(function () {
  'use strict';
  var PP = window.PP, N = PP.SIZE;
  var KEY = 'picnicpack-v1';
  var $ = function (id) { return document.getElementById(id); };

  var save = load();
  var g = null;           // game being played
  var dayKey = '';        // set when the game is a daily one
  var cells = [];         // board cell elements
  var drag = null;

  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      if (s && s.daily) return Object.assign(PP.newSave(), s);
    } catch (e) { /* fresh save */ }
    return PP.newSave();
  }
  function store() {
    if (g && !g.over) { if (g.mode === 'daily') save.dailyRun = { key: dayKey, game: g }; else save.current = g; }
    try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* private mode */ }
  }
  function today() { return PP.dateKey(new Date()); }

  // ---------- sound (tiny Web Audio blips, no files) ----------
  var ac = null;
  function tone(freq, dur, type, vol, delay) {
    if (!save.sound) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      var t = ac.currentTime + (delay || 0);
      var o = ac.createOscillator(), v = ac.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
      v.gain.setValueAtTime(vol || 0.15, t); v.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(v); v.connect(ac.destination); o.start(t); o.stop(t + dur);
    } catch (e) { /* no audio */ }
  }
  function sndPlace() { tone(330, 0.09, 'triangle', 0.18); }
  function sndClear(n, combo) {
    var base = 523 * Math.pow(1.06, Math.min(combo, 8));
    for (var i = 0; i < Math.min(n + 1, 5); i++) tone(base * [1, 1.25, 1.5, 2, 2.5][i], 0.25, 'sine', 0.12, i * 0.07);
  }
  function sndNo() { tone(160, 0.12, 'square', 0.05); }
  function buzz(ms) { if (navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { /* none */ } }

  // ---------- home ----------
  function showHome() {
    g = null;
    $('play').classList.add('hidden');
    $('endCard').classList.add('hidden');
    $('home').classList.remove('hidden');
    var k = today(), d = save.daily, st = PP.shownStreak(save, k);
    var best = d.scores[k] || 0;
    $('targetTxt').textContent = PP.DAILY_TARGET;
    var sub = 'Picnic ' + PP.dateLabel(k) + ' · same treats for everyone · goal ' + PP.DAILY_TARGET;
    if (d.done[k]) sub = '✓ Packed today with ' + best + ' pts ' + starTxt(best) + '. Try for more stars!';
    else if (save.dailyRun && save.dailyRun.key === k) sub = 'Picnic ' + PP.dateLabel(k) + ' · you have one laid out, carry on';
    else if (best) sub = 'Best today ' + best + ' of ' + PP.DAILY_TARGET + '. Tries are free, have another go.';
    $('dailySub').textContent = sub;
    $('streakLine').textContent = st
      ? (d.done[k] ? '🔥 ' + st + '-day streak' : '🔥 Reach ' + PP.DAILY_TARGET + ' to keep your ' + st + '-day streak')
      : (d.bestStreak ? 'Start a new 🔥 streak today (best ' + d.bestStreak + ')' : 'Reach the goal on consecutive days for a 🔥 streak');
    $('classicSub').textContent = save.current && !save.current.over
      ? 'Your picnic is still laid out (' + save.current.score + ' pts). Tap to carry on.'
      : 'Endless picnic. Best ' + save.best + ' pts.';
  }
  function starTxt(score) { var s = PP.stars(score); return s ? '⭐'.repeat(s) : ''; }

  // ---------- game screen ----------
  function start(mode) {
    var k = today();
    if (mode === 'daily') {
      dayKey = k;
      g = save.dailyRun && save.dailyRun.key === k && !save.dailyRun.game.over ? save.dailyRun.game : PP.dailyGame(k);
    } else {
      dayKey = '';
      if (!(save.current && !save.current.over)) { save.current = PP.newGame(window.BOARD_SEED || (Math.random() * 2e9) | 0, 'classic'); save.games++; }
      g = save.current;
    }
    $('home').classList.add('hidden');
    $('endCard').classList.add('hidden');
    $('play').classList.remove('hidden');
    $('modeTxt').textContent = mode === 'daily' ? PP.dateLabel(k) : 'Score';
    $('goalLbl').textContent = mode === 'daily' ? 'Goal' : 'Best';
    renderBoard(); renderTray(); renderHud();
    store();
    if (g.over) setTimeout(endGame, 400);
  }

  function buildBoard() {
    var b = $('board');
    for (var i = 0; i < N * N; i++) {
      var c = document.createElement('div');
      c.className = 'cell ' + (((i >> 3) + (i & 7)) % 2 ? 'dk' : 'lt');
      b.appendChild(c); cells.push(c);
    }
  }
  function foodEl(food) {
    var f = document.createElement('div');
    if (food === PP.HILL) { f.className = 'hill'; f.appendChild(Art.hill($('board').clientWidth / 8 || 44)); return f; }
    var F = PP.FOODS[food];
    f.className = 'food'; Art.tile(f, F, $('board').clientWidth / 8 || 44);
    return f;
  }
  function renderBoard() {
    for (var i = 0; i < N * N; i++) {
      var c = cells[i];
      c.classList.remove('preview', 'willclear', 'pop', 'land');
      c.innerHTML = '';
      if (g.board[i]) c.appendChild(foodEl(g.board[i]));
    }
    drawAnts();
  }
  function antEl(a) {
    var e = document.createElement('div'), n = document.createElement('b');
    e.className = 'ant' + (a.t <= 2 ? ' soon' : ''); e.appendChild(Art.ant($('board').clientWidth / 8 || 44));
    n.textContent = a.t; e.appendChild(n); return e;
  }
  function drawAnts(came) {
    cells.forEach(function (c) { var o = c.querySelector('.ant:not(.fly)'); if (o) o.remove(); });
    (g.ants || []).forEach(function (a) { var e = antEl(a); if (a.i === came) e.classList.add('new'); cells[a.i].appendChild(e); });
  }
  // What the ants did after a drop.
  function antNews(A) {
    A.shooed.forEach(function (i, n) {
      var old = cells[i].querySelector('.ant'); if (old) old.remove();
      var e = antEl({ t: '' }); e.classList.add('fly'); e.style.setProperty('--dx', (n % 2 ? -1 : 1) * (60 + n * 25) + 'px'); cells[i].appendChild(e);
      setTimeout(function () { e.remove(); }, 800);
      tone(700, 0.1, 'triangle', 0.12, 0.1 + n * 0.08); tone(1100, 0.18, 'triangle', 0.1, 0.18 + n * 0.08);
    });
    if (A.dug.length) { tone(130, 0.2, 'triangle', 0.18); buzz(40); }
    if (A.came >= 0) { tone(880, 0.05, 'square', 0.03); tone(990, 0.05, 'square', 0.03, 0.07); }
  }
  function renderHud() {
    $('scoreTxt').textContent = g.score;
    var goal = g.mode === 'daily' ? PP.DAILY_TARGET : Math.max(save.best, g.score);
    $('goalTxt').textContent = goal;
    if (g.mode === 'daily' && g.score >= PP.DAILY_TARGET) $('goalTxt').textContent = '✓ ' + starTxt(g.score);
    $('goalFill').style.width = Math.min(100, 100 * g.score / Math.max(1, g.mode === 'daily' ? PP.DAILY_TARGET : save.best || 1000)) + '%';
    $('soundBtn').classList.toggle('off', !save.sound);
  }

  function pieceEl(id, cellPx) {
    var p = PP.PIECES[id], w = 0, h = 0;
    p.cells.forEach(function (c) { h = Math.max(h, c[0] + 1); w = Math.max(w, c[1] + 1); });
    var el = document.createElement('div');
    el.className = 'piece';
    el.style.gridTemplateColumns = 'repeat(' + w + ',' + cellPx + 'px)';
    el.style.gridAutoRows = cellPx + 'px';
    var F = PP.FOODS[p.food];
    for (var r = 0; r < h; r++) for (var c = 0; c < w; c++) {
      var d = document.createElement('div');
      var on = p.cells.some(function (x) { return x[0] === r && x[1] === c; });
      d.className = on ? 'pc' : 'gap';
      if (on) { Art.tile(d, F, cellPx); }
      el.appendChild(d);
    }
    return el;
  }
  function boardCellPx() { return (cells[0].getBoundingClientRect().width) || 40; }

  function renderTray() {
    var tray = $('tray');
    tray.innerHTML = '';
    var small = Math.min(26, boardCellPx() * 0.6);
    g.tray.forEach(function (id, slot) {
      var s = document.createElement('div');
      s.className = 'slot';
      if (id !== null) {
        var el = pieceEl(id, small);
        if (!PP.fitsAnywhere(g.board, id)) el.classList.add('nofit');
        s.appendChild(el);
        s.addEventListener('pointerdown', function (e) { startDrag(e, slot, s); });
      }
      tray.appendChild(s);
    });
  }

  // ---------- drag and drop ----------
  function startDrag(e, slot, slotEl) {
    if (!g || g.over || drag) return;
    e.preventDefault();
    var id = g.tray[slot], cp = boardCellPx();
    var ghost = $('ghost');
    ghost.innerHTML = '';
    ghost.appendChild(pieceEl(id, cp - 2));
    ghost.style.display = 'block';
    var rows = 0, cols = 0;
    PP.PIECES[id].cells.forEach(function (c) { rows = Math.max(rows, c[0] + 1); cols = Math.max(cols, c[1] + 1); });
    // lift the piece above the finger on touch so it stays visible
    var lift = e.pointerType === 'mouse' ? rows * cp / 2 : rows * cp + 30;
    drag = { slot: slot, id: id, slotEl: slotEl, cp: cp, w: cols * cp, lift: lift, row: null, col: null, pid: e.pointerId };
    slotEl.classList.add('lifted');
    moveDrag(e);
    tone(440, 0.05, 'triangle', 0.06);
  }

  function moveDrag(e) {
    if (!drag || e.pointerId !== drag.pid) return;
    var x = e.clientX - drag.w / 2, y = e.clientY - drag.lift;
    var ghost = $('ghost');
    ghost.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    var r0 = cells[0].getBoundingClientRect(), step = drag.cp + 2;
    var col = Math.round((x - r0.left) / step), row = Math.round((y - r0.top) / step);
    if (row === drag.row && col === drag.col) return;
    drag.row = row; drag.col = col;
    showPreview();
  }

  function clearPreview() { cells.forEach(function (c) { c.classList.remove('preview', 'willclear'); var f = c.querySelector('.food.pv'); if (f) f.remove(); }); }
  function showPreview() {
    clearPreview();
    if (!PP.canPlace(g.board, drag.id, drag.row, drag.col)) { drag.ok = false; return; }
    drag.ok = true;
    var p = PP.PIECES[drag.id];
    p.cells.forEach(function (c) {
      var cell = cells[(drag.row + c[0]) * N + drag.col + c[1]];
      var f = foodEl(p.food); f.classList.add('pv');
      cell.appendChild(f); cell.classList.add('preview');
    });
    var l = PP.linesAfter(g.board, drag.id, drag.row, drag.col);
    l.rows.forEach(function (r) { for (var c = 0; c < N; c++) cells[r * N + c].classList.add('willclear'); });
    l.cols.forEach(function (c) { for (var r = 0; r < N; r++) cells[r * N + c].classList.add('willclear'); });
  }

  function endDrag(e) {
    if (!drag || (e && e.pointerId !== drag.pid)) return;
    var d = drag; drag = null;
    $('ghost').style.display = 'none';
    clearPreview();
    d.slotEl.classList.remove('lifted');
    if (!d.ok || !e || e.type === 'pointercancel') { if (d.row !== null && d.ok === false && onBoard(d)) sndNo(); return; }
    var placedAt = PP.PIECES[d.id].cells.map(function (c) { return (d.row + c[0]) * N + d.col + c[1]; });
    var res = PP.place(g, d.slot, d.row, d.col);
    if (!res) return;
    afterPlace(res, placedAt, PP.PIECES[d.id].food);
  }
  function onBoard(d) { return d.row > -3 && d.col > -3 && d.row < N && d.col < N; }

  function afterPlace(res, placedAt, food) {
    // draw placed food, then pack away the full lines
    placedAt.forEach(function (i) { var c = cells[i]; c.innerHTML = ''; c.appendChild(foodEl(food)); c.classList.add('land'); });
    sndPlace(); buzz(8);
    if (res.lines) {
      res.cleared.forEach(function (i) {
        var c = cells[i];
        if (!c.querySelector('.food')) c.appendChild(foodEl(food));
        c.classList.add('pop');
      });
      sndClear(res.lines, res.combo); buzz(25);
      var msg = res.spotless ? 'Spotless! +' + res.points : (res.ants.shooed.length ? 'Shoo! ' : res.lines > 1 ? res.lines + ' lines! ' : 'Packed! ') + '+' + res.points;
      if (res.combo > 1) msg += ' · combo ×' + res.combo;
      toast(msg);
      setTimeout(function () { if (g) { renderBoard(); drawAnts(res.ants.came); } }, res.ants.shooed.length ? 700 : 360);
    } else if (res.ants.dug.length) renderBoard();
    else drawAnts(res.ants.came);
    antNews(res.ants);
    if (res.ants.came >= 0 && !save.antSeen) { save.antSeen = true; setTimeout(function () { toast('An ant! Pack that treat away before 0', 2600); }, res.lines ? 1100 : 300); }
    else if (res.ants.dug.length && !save.hillSeen) { save.hillSeen = true; toast('Anthill! Pack a line beside it', 2600); }
    if (g.mode === 'classic' && window.Leaderboard && Leaderboard.season) Leaderboard.season({ score: g.score });
    if (g.mode === 'classic' && g.score > save.best) save.best = g.score;
    if (g.mode === 'daily' && g.score >= PP.DAILY_TARGET && g.score - res.points < PP.DAILY_TARGET) {
      var fin = PP.finishDaily(save, dayKey, g.score);
      if (fin.newlyDone) setTimeout(function () { toast('🧺 Goal reached! 🔥 ' + fin.streak); tone(784, 0.4, 'sine', 0.12); tone(988, 0.5, 'sine', 0.1, 0.12); }, res.lines ? 900 : 100);
    }
    renderTray(); renderHud(); store();
    if (g.over) setTimeout(endGame, res.lines ? 900 : 500);
  }

  var toastT = 0;
  function toast(text, ms) {
    var t = $('toast');
    t.textContent = text; t.style.animationDuration = (ms || 1000) + 'ms'; t.classList.toggle('long', !!ms); t.classList.remove('show'); void t.offsetWidth; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('show'); }, ms || 1000);
  }

  // ---------- end of picnic ----------
  function endGame() {
    if (!g) return;
    if (window.Mailbox) Mailbox.finished(); // the round is over
    var share = $('shareBtn'), box = $('shareBox');
    share.classList.add('hidden'); box.classList.add('hidden');
    $('endScore').textContent = g.score + ' pts';
    $('endCompare').textContent = '';
    if (g.mode === 'daily') {
      // Equal points: the faster picnic wins, so the best try keeps its time.
      var d = save.daily, was = d.scores[dayKey] || 0, secs = Math.round(g.secs || 0);
      d.times = d.times || {};
      if (g.score > was || (g.score === was && secs < d.times[dayKey])) d.times[dayKey] = secs;
      PP.finishDaily(save, dayKey, g.score);
      save.dailyRun = null;
      var st = PP.stars(g.score), streak = PP.shownStreak(save, dayKey);
      $('endTitle').textContent = st ? 'Picnic packed!' : 'The ants got there first';
      $('endStars').textContent = st ? '⭐'.repeat(st) + '☆'.repeat(3 - st) : '🐜';
      $('endText').textContent = st
        ? '🔥 ' + streak + '-day streak. ' + (st < 3 ? 'Next star at ' + (st === 1 ? PP.DAILY_TARGET * 2.5 : PP.DAILY_TARGET * 5) + '. ' : '') + 'A new picnic is laid out tomorrow.'
        : 'You need ' + PP.DAILY_TARGET + ' to keep the streak. Same treats every try today, so have another go.';
      var text = PP.shareText(dayKey, save.daily.scores[dayKey], streak, g.lines);
      box.textContent = text; box.classList.remove('hidden');
      share.classList.remove('hidden');
      share.onclick = function () { shareResult(text); };
    } else {
      save.current = null;
      var best = g.score >= save.best;
      $('endTitle').textContent = best && g.score ? 'New best picnic!' : 'Blanket full';
      $('endStars').textContent = best && g.score ? '🏆' : '🧺';
      $('endText').textContent = 'Best ' + save.best + ' pts. ' + g.lines + ' lines packed away' + (g.shooed ? ', ' + g.shooed + (g.shooed === 1 ? ' ant' : ' ants') + ' shooed' : '') + '.';
    }
    store();
    if (g.mode === 'daily' && window.Leaderboard) Leaderboard.compare($('endCompare'), 'today');
    $('endCard').classList.remove('hidden');
    tone(392, 0.3, 'sine', 0.1); tone(330, 0.4, 'sine', 0.1, 0.15);
  }

  function shareResult(text) {
    if (navigator.share) { navigator.share({ text: text }).catch(function () {}); return; }
    var done = function () { $('shareBtn').textContent = 'Copied ✓'; setTimeout(function () { $('shareBtn').textContent = 'Share result'; }, 1500); };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, function () {});
  }

  // ---------- wiring ----------
  setInterval(function () {
    if (g && !g.over && g.mode === 'daily' && !document.hidden && !$('play').classList.contains('hidden')) g.secs = (g.secs || 0) + 1;
  }, 1000);
  buildBoard();
  window.addEventListener('pointermove', moveDrag, { passive: false });
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  $('dailyBtn').onclick = function () { start('daily'); };
  $('classicBtn').onclick = function () { start('classic'); };
  $('homeBtn').onclick = function () { store(); showHome(); };
  $('endHomeBtn').onclick = showHome;
  $('againBtn').onclick = function () { start(g && g.mode === 'daily' ? 'daily' : 'classic'); };
  $('soundBtn').onclick = function () { save.sound = !save.sound; renderHud(); store(); };
  window.addEventListener('resize', function () { if (g) renderTray(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) store(); });
  window.PicnicDebug = { get game() { return g; }, save: save, end: endGame };
  showHome();
  // For squad battles (shared/battle.js): the score right now, null when no round is going on.
  window.RoundNow = function () { return g && !g.over && g.mode === 'classic' ? g.score : null; };
})();
