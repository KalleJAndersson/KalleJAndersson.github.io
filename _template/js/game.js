/* Screens, input and saving. The rules live in rules.js (no DOM).
 *
 * TEMPLATE: the optional shared parts (DailyRun, GameGuide via js/guide.js,
 * Leaderboard) are each checked before use, so deleting their <script> lines
 * in index.html turns them off with no change here.
 */
(function () {
  'use strict';
  var R = window.Rules;

  // The folder name is the game's id: it names the save, the daily run and the
  // leaderboard, so a copied folder gets its own of each with no edits.
  var GAME = (/\/([^\/]+)\/(index\.html)?$/.exec(location.pathname) || [])[1] || 'game';
  var SAVE_KEY = GAME + '.v1';

  function load() {
    try { var s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && typeof s.best === 'number') return s; } catch (e) { /* fresh */ }
    return R.freshSave();
  }
  function store() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* private mode */ } }
  var save = load();

  var $ = function (id) { return document.getElementById(id); };
  var screen = 'title';
  function show(name) {
    screen = name;
    ['title', 'play', 'end'].forEach(function (n) { $(n).classList.toggle('show', n === name); });
  }

  // ---------- board ----------
  var tiles = [];
  for (var i = 0; i < R.SIZE * R.SIZE; i++) {
    var t = document.createElement('button');
    t.className = 'tile';
    t.setAttribute('aria-label', 'tile ' + (i + 1));
    (function (idx) {
      // pointerdown, not click: feels instant on phones
      t.addEventListener('pointerdown', function (e) { e.preventDefault(); onTap(idx); });
    })(i);
    $('board').appendChild(t);
    tiles.push(t);
  }

  var run = null, daily = null, last = 0;
  function start(seed, dailyKey) {
    run = R.newRun(seed);
    daily = dailyKey || null;
    show('play');
    emit('start');
    last = performance.now();
    requestAnimationFrame(frame);
  }
  function frame(now) {
    if (!run || screen !== 'play') return;
    R.tick(run, Math.min(0.1, (now - last) / 1000));
    last = now;
    draw();
    if (run.over) end(); else requestAnimationFrame(frame);
  }
  function draw() {
    tiles.forEach(function (t, i) { t.classList.toggle('lit', i === run.lit); });
    $('score').textContent = run.score.toLocaleString('en');
    $('combo').textContent = run.combo > 1 ? '🔥×' + run.combo : '';
    $('time').textContent = Math.ceil(R.TIME - run.t);
  }
  function onTap(i) {
    if (!run || run.over) return;
    var pts = R.tap(run, i);
    tiles[i].classList.remove('pop', 'miss');
    void tiles[i].offsetWidth; // restart the CSS animation
    tiles[i].classList.add(pts ? 'pop' : 'miss');
    if (pts && navigator.vibrate) navigator.vibrate(12);
    if (pts) emit('hit');
    draw();
  }

  function end() {
    var won = R.finishRun(save, run);
    store();
    if (window.Leaderboard && Leaderboard.season) Leaderboard.season({ score: run.score }); // every round, for the friends' leagues
    $('endScore').textContent = run.score.toLocaleString('en');
    $('endBest').textContent = run.score >= save.best && save.plays > 1 ? ' 🎉 New best!' : ' best ' + save.best.toLocaleString('en');
    $('endBadges').textContent = won.map(function (b) { return b.icon + ' ' + b.name; }).join('   ');
    $('dailyOut').innerHTML = '';
    if (daily && window.DailyRun) DailyRun.finish(GAME, daily, run.score, $('dailyOut'));
    if (window.Leaderboard) Leaderboard.poll();
    // Add level and perfect when the game has them, see the top of shared/smart.js.
    if (window.Smart && !daily) Smart.result($('smartOut'), { won: true }); else $('smartOut').textContent = '';
    if (window.Mailbox) Mailbox.finished(); // play count: a round ended
    badges();
    show('end');
    emit('end');
  }

  function badges() {
    $('titleBadges').textContent = R.BADGES.map(function (b) { return save.badges.indexOf(b.id) >= 0 ? b.icon : '▫️'; }).join(' ');
  }

  // ---------- guide hook (js/guide.js listens) ----------
  function emit(type) { if (window.TemplateGuide) window.TemplateGuide.event(type); }

  // ---------- wiring ----------
  $('playBtn').addEventListener('click', function () { start(Math.floor(Math.random() * 1e9)); });
  $('againBtn').addEventListener('click', function () { start(Math.floor(Math.random() * 1e9)); });
  $('homeBtn').addEventListener('click', function () { show('title'); });
  if (window.DailyRun) {
    DailyRun.mount({
      game: GAME, title: document.title.split(' · ')[0], url: location.origin + location.pathname,
      after: $('playBtn'), label: 'Daily run', btnClass: 'big alt',
      onPlay: function (seed, key) { start(seed, key); }
    });
  }
  badges();

  // The score so far, for squad battles and King of the Hill (null when no round is going).
  window.RoundNow = function () { return run && !run.over && screen === 'play' ? run.score : null; };

  // What js/guide.js needs to know about the game.
  window.__game = {
    screen: function () { return screen; },
    isNew: function () { return save.plays === 0; }
  };
})();
