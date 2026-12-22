/* shell.js: the frame around a level game (own copy per game: nightbus, caferegulars, quilt).
 * Title with a level grid, saved stars, three hearts, a card for each new twist and
 * the result panel. The game itself only draws a level and calls win / miss.
 *
 *   Shell.init({ levels: 24, start: function (level) {...}, twist: function (level) { return {pic, text} or null; } })
 *   Shell.miss()  -> true when the last heart is gone
 *   Shell.win(quip) / Shell.lose(quip)
 *   Shell.wait(ms) -> promise that never resolves once the player has left the level
 */
(function () {
  'use strict';
  var GAME = (/\/([^\/]+)\/(index\.html)?$/.exec(location.pathname) || [])[1] || 'game';
  var KEY = GAME + '.v1', HEARTS = 3;
  var $ = function (id) { return document.getElementById(id); };
  var opt = null, level = 1, misses = 0, token = 0, over = false;

  // stars[i] = best stars on level i + 1 (0 = not finished); the same shape as the other level games.
  var save = { stars: [], plays: 0 };
  try {
    var s = JSON.parse(localStorage.getItem(KEY));
    if (s && Array.isArray(s.stars)) save = s;
  } catch (e) { /* fresh */ }
  function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* private mode */ } }

  function starsOf(n) { return save.stars[n - 1] || 0; }
  function opened(n) { return n === 1 || starsOf(n - 1) > 0; }
  function nextLevel() {
    for (var n = 1; n <= opt.levels; n++) if (!starsOf(n)) return n;
    return opt.levels;
  }

  function show(name) {
    ['title', 'play'].forEach(function (n) { $(n).classList.toggle('show', n === name); });
  }
  function home() {
    token++;
    var box = $('levels'), next = nextLevel();
    box.innerHTML = '';
    for (var n = 1; n <= opt.levels; n++) {
      var b = document.createElement('button');
      b.textContent = n;
      b.disabled = !opened(n);
      if (n === next) b.classList.add('next');
      if (starsOf(n)) b.dataset.stars = '⭐⭐⭐'.slice(0, starsOf(n));
      b.setAttribute('aria-label', 'Level ' + n + (starsOf(n) ? ', ' + starsOf(n) + ' stars' : ''));
      (function (k) { b.addEventListener('click', function () { play(k); }); })(n);
      box.appendChild(b);
    }
    $('playBtn').textContent = next > 1 ? '▶ ' + opt.levelName + ' ' + next : '▶ Play';
    if (opt.home) opt.home(save);
    show('title');
  }

  function hearts() { $('hearts').textContent = '❤️❤️❤️'.slice(0, 2 * (HEARTS - misses)) + '🤍🤍🤍'.slice(0, 2 * misses); }
  function play(n) {
    token++; level = n; misses = 0; over = false;
    $('result').classList.remove('show');
    $('card').classList.remove('show');
    $('lvl').textContent = opt.levelName + ' ' + n;
    ask('');
    hearts();
    show('play');
    var t = opt.twist && opt.twist(n);
    if (!t) return opt.start(n);
    if (opt.blank) opt.blank();
    $('cardPic').textContent = t.pic;
    $('cardText').textContent = t.text;
    $('card').classList.add('show');
  }
  function ask(text) { $('ask').textContent = text; }

  function miss() {
    misses++;
    hearts();
    if (navigator.vibrate) navigator.vibrate([30, 40, 30]);
    return misses >= HEARTS;
  }
  function finish(won, title, quip) {
    if (over) return;
    over = true;
    var stars = won ? HEARTS - misses : 0;
    save.plays++;
    if (stars > starsOf(level)) {
      for (var i = save.stars.length; i < level; i++) save.stars[i] = 0;
      save.stars[level - 1] = stars;
    }
    store();
    var last = level >= opt.levels;
    $('resTitle').textContent = title;
    $('resStars').textContent = won ? '⭐⭐⭐'.slice(0, stars) : '';
    $('resQuip').textContent = quip || '';
    $('nextBtn').style.display = won && !last ? '' : 'none';
    $('retryBtn').style.display = won && stars === HEARTS && !last ? 'none' : '';
    $('result').classList.add('show');
    if (window.Mailbox) Mailbox.finished();
  }

  window.Shell = {
    init: function (o) {
      opt = o;
      $('playBtn').addEventListener('click', function () { play(nextLevel()); });
      $('backBtn').addEventListener('click', home);
      $('nextBtn').addEventListener('click', function () { play(level + 1); });
      $('retryBtn').addEventListener('click', function () { play(level); });
      $('cardBtn').addEventListener('click', function () { $('card').classList.remove('show'); opt.start(level); });
      home();
    },
    ask: ask,
    miss: miss,
    win: function (quip) { finish(true, misses ? 'Well done!' : 'Perfect!', quip); },
    lose: function (quip) { finish(false, 'Oh dear!', quip); },
    wait: function (ms) {
      var mine = token;
      return new Promise(function (ok) { setTimeout(function () { if (mine === token) ok(); }, ms); });
    }
  };
})();
