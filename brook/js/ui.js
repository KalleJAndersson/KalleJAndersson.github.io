/* Morning Brook: screen, input, timer, sharing. Rules live in rules.js. */
(function () {
  'use strict';
  var R = window.BrookRules;
  var KEY = 'morning-brook-v1';
  var $ = function (id) { return document.getElementById(id); };

  var save = load();
  var today = R.dayKey(new Date());
  var puzzle = R.makePuzzle(today);
  var day = save.days[today] || (save.days[today] = { mine: null, friends: [] });
  var cells, taps, elapsed, running = false, lastTick = 0, els = [];

  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      if (s && s.version === 1) return s;
    } catch (e) { /* fresh save */ }
    return R.newSave();
  }
  function store() {
    try { localStorage.setItem(KEY, JSON.stringify(R.prune(save, today))); } catch (e) { /* private mode */ }
  }

  // ---------- friends from a link ----------
  function importText(text) {
    var got = R.decodeShare(text);
    if (!got || !got.results.length) return null;
    var d = save.days[got.key] || (save.days[got.key] = { mine: null, friends: [] });
    var mine = (save.name || '').toLowerCase();
    var others = got.results.filter(function (r) { return r.name.toLowerCase() !== mine || !d.mine; });
    d.friends = R.merge(d.friends, others);
    store();
    return got;
  }
  if (location.hash.indexOf('r=') >= 0) {
    var got = importText(location.hash);
    history.replaceState(null, '', location.pathname + location.search);
    if (got && got.key === today) {
      var top = got.results[0];
      $('invite').textContent = 'Your friends are on today\'s brook. ' + top.name + ' leads with ' +
        R.formatTime(top.sec) + '. Can you beat it?';
      $('invite').classList.remove('hidden');
    }
  }

  // ---------- board ----------
  var NS = 'http://www.w3.org/2000/svg';
  function lilySvg() {
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.innerHTML =
      '<path class="pad" d="M50 50 L58 8 A42 42 0 1 1 42 8 Z"/>' +
      '<g class="bloom">' +
      [0, 60, 120, 180, 240, 300].map(function (r) {
        return '<ellipse cx="50" cy="32" rx="9" ry="18" transform="rotate(' + r + ' 50 50)"/>';
      }).join('') +
      '<circle class="heart" cx="50" cy="50" r="8"/></g>' +
      '<ellipse class="bud" cx="50" cy="52" rx="10" ry="15"/>';
    return svg;
  }

  function build() {
    var p = day.progress;
    var fresh = !p || !p.cells || p.cells.length !== puzzle.start.length;
    cells = fresh ? puzzle.start.slice() : p.cells.slice();
    taps = fresh ? 0 : p.taps;
    elapsed = fresh ? 0 : p.elapsed;
    var b = $('board');
    b.innerHTML = '';
    b.style.gridTemplateColumns = 'repeat(' + puzzle.n + ', 1fr)';
    els = puzzle.start.map(function (m, i) {
      var btn = document.createElement('button');
      btn.className = 'tile';
      btn.setAttribute('aria-label', 'Lily ' + (i + 1));
      btn.appendChild(lilySvg());
      btn.style.setProperty('--tilt', ((i * 47) % 360) + 'deg');
      btn.addEventListener('pointerdown', function (e) { e.preventDefault(); tap(i); });
      b.appendChild(btn);
      return btn;
    });
    paint();
  }

  function paint() {
    els.forEach(function (el, i) { el.classList.toggle('open', !cells[i]); });
    $('v-taps').textContent = taps;
    $('v-time').textContent = R.formatTime(Math.floor(elapsed / 1000));
  }

  function tap(i) {
    if (!running) return;
    R.press(puzzle.n, cells, i);
    taps++;
    if (navigator.vibrate) navigator.vibrate(8);
    var el = els[i];
    el.classList.remove('ripple'); void el.offsetWidth; el.classList.add('ripple');
    paint();
    if (R.isSolved(puzzle, cells)) finish();
    else saveProgress();
  }

  function saveProgress() {
    day.progress = { cells: cells.slice(), taps: taps, elapsed: Math.round(elapsed) };
    store();
  }

  // ---------- timer ----------
  function tick(now) {
    if (!running) return;
    if (!document.hidden) elapsed += now - lastTick;
    lastTick = now;
    $('v-time').textContent = R.formatTime(Math.floor(elapsed / 1000));
    requestAnimationFrame(tick);
  }
  document.addEventListener('visibilitychange', function () {
    if (running) { lastTick = performance.now(); saveProgress(); }
  });

  function start() {
    var name = R.cleanName($('in-name').value);
    if (!name) { $('in-name').focus(); $('in-name').placeholder = 'Name, please'; return; }
    save.name = name;
    $('cover').classList.add('hidden');
    running = true;
    lastTick = performance.now();
    saveProgress();
    requestAnimationFrame(tick);
  }

  function finish() {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    running = false;
    var sec = Math.max(1, Math.round(elapsed / 1000));
    R.recordSolve(save, today, { name: save.name, sec: sec, taps: taps });
    delete day.progress;
    store();
    $('board').classList.add('solved');
    showDone();
    renderRanks();
    renderStats();
  }

  // ---------- after solving ----------
  function myRow() { return day.mine ? [day.mine] : []; }
  function allResults() { return R.merge(day.friends.filter(function (f) { return f.name.toLowerCase() !== (save.name || '').toLowerCase(); }), myRow()); }

  // The shared leaderboard loads after this file: wait for it when the page opens on a solved day.
  function compare() {
    if (window.Leaderboard) Leaderboard.compare($('v-compare'), 'today');
    else window.addEventListener('load', function () { if (window.Leaderboard) Leaderboard.compare($('v-compare'), 'today'); }, { once: true });
  }

  function showDone() {
    var m = day.mine;
    var list = allResults();
    var place = list.findIndex(function (r) { return r === m || (r.name === m.name && r.sec === m.sec); }) + 1;
    $('v-result').textContent = 'Solved in ' + R.formatTime(m.sec) + ' 🌼';
    $('v-result-sub').textContent = m.taps + ' taps (par ' + puzzle.par + ')' +
      (list.length > 1 ? ' · You are #' + place + ' of ' + list.length + ' friends' : '');
    $('done').classList.remove('hidden');
    compare();
    var mid = new Date(); mid.setHours(24, 0, 0, 0);
    var left = Math.round((mid - new Date()) / 60000);
    $('v-next').textContent = 'Next brook in ' + Math.floor(left / 60) + ' h ' + (left % 60) + ' min.';
  }

  function shareText() {
    var m = day.mine;
    var url = location.origin + location.pathname + '#' + R.encodeShare(today, allResults());
    return 'Morning Brook #' + R.puzzleNumber(today) + ' 🪷 ' + R.formatTime(m.sec) + ', ' + m.taps +
      ' taps 🔥' + R.liveStreak(save, today) + '\n' + url;
  }

  function share() {
    var text = shareText();
    if (navigator.share) {
      navigator.share({ text: text }).catch(function () { copy(text); });
    } else copy(text);
  }
  function copy(text) {
    var done = function () { $('v-shared').classList.remove('hidden'); };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, function () { prompt('Copy this:', text); });
    else prompt('Copy this:', text);
  }

  function renderRanks() {
    var list = allResults();
    var ol = $('board-list');
    ol.innerHTML = '';
    var me = (save.name || '').toLowerCase();
    list.forEach(function (r, i) {
      var li = document.createElement('li');
      if (day.mine && r.name.toLowerCase() === me) li.className = 'me';
      var a = document.createElement('span');
      a.textContent = (i === 0 ? '🥇 ' : i === 1 ? '🥈 ' : i === 2 ? '🥉 ' : (i + 1) + '. ') + r.name;
      var b = document.createElement('span');
      b.textContent = R.formatTime(r.sec) + ' · ' + r.taps + ' taps';
      li.appendChild(a); li.appendChild(b);
      ol.appendChild(li);
    });
    $('v-empty').classList.toggle('hidden', list.length > 1 || (list.length === 1 && !day.mine));
  }

  function renderStats() {
    $('v-streak').textContent = R.liveStreak(save, today);
    $('v-best').textContent = save.best;
    $('v-played').textContent = save.played;
  }

  // ---------- wire up ----------
  $('v-day').textContent = 'Brook #' + R.puzzleNumber(today) + ' · ' +
    new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' }) +
    ' · ' + puzzle.n + '×' + puzzle.n;
  $('in-name').value = save.name || '';
  $('btn-start').addEventListener('click', start);
  $('in-name').addEventListener('keydown', function (e) { if (e.key === 'Enter') start(); });
  $('btn-share').addEventListener('click', share);
  $('btn-paste').addEventListener('click', function () {
    var got = importText($('in-paste').value);
    $('v-paste').textContent = !got ? 'No Morning Brook link found in that text.' :
      got.key !== today ? 'That was the brook of ' + got.key + ', not today\'s.' :
      'Added ' + got.results.length + ' result' + (got.results.length > 1 ? 's' : '') + '.';
    if (got) { $('in-paste').value = ''; renderRanks(); if (day.mine) showDone(); }
  });

  build();
  if (day.mine) {
    cells = cells.map(function () { return 0; });
    taps = day.mine.taps; elapsed = day.mine.sec * 1000;
    paint();
    $('cover').classList.add('hidden');
    $('board').classList.add('solved');
    showDone();
  } else if (day.progress) {
    $('btn-start').textContent = 'Carry on (' + R.formatTime(Math.floor(elapsed / 1000)) + ')';
  }
  renderRanks();
  renderStats();
  store();
})();
