/* shell.js: the frame around a level game (own copy per game: nightbus, caferegulars, quilt).
 * Title with a level grid, saved stars, three hearts, a card for each new twist and
 * the result panel. The game itself only draws a level and calls win / miss.
 *
 *   Shell.init({ levels: 24, start: function (level) {...}, twist: function (level) { return {pic or html, text, go} or null; } })
 *   Shell.miss()  -> true when the last heart is gone
 *   Shell.win(quip, taps, title) / Shell.lose(quip, title)   title is optional; taps = the fewest taps that solve it
 *   Shell.expert() -> true in expert mode: one heart, own stars (shared/smart.js)
 *   Shell.wait(ms) -> promise that never resolves once the player has left the level
 */
(function () {
  'use strict';
  var GAME = (/\/([^\/]+)\/(index\.html)?$/.exec(location.pathname) || [])[1] || 'game';
  var KEY = GAME + '.v1', HEARTS = 3;
  var $ = function (id) { return document.getElementById(id); };
  var opt = null, level = 1, misses = 0, token = 0, over = false, expert = false;

  // stars[i] = best stars on level i + 1 (0 = not finished); the same shape as the other level games.
  var save = { stars: [], plays: 0 };
  try {
    var s = JSON.parse(localStorage.getItem(KEY));
    if (s && Array.isArray(s.stars)) save = s;
  } catch (e) { /* fresh */ }
  function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* private mode */ } }

  if (!Array.isArray(save.expert)) save.expert = [];
  function list() { return expert ? save.expert : save.stars; }
  function full() { return expert ? 1 : HEARTS; }
  function starsOf(n) { return list()[n - 1] || 0; }
  // In expert mode every level that is solved in the normal game is open too.
  function opened(n) { return n === 1 || starsOf(n - 1) > 0 || (expert && save.stars[n - 1] > 0); }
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
      if (starsOf(n)) b.dataset.stars = expert ? '🎓' : '⭐⭐⭐'.slice(0, starsOf(n));
      b.setAttribute('aria-label', 'Level ' + n + (starsOf(n) ? ', ' + starsOf(n) + ' stars' : ''));
      (function (k) { b.addEventListener('click', function () { play(k); }); })(n);
      box.appendChild(b);
    }
    $('playBtn').textContent = next > 1 ? '▶ ' + opt.levelName + ' ' + next : '▶ Play';
    if (opt.home) opt.home(save);
    show('title');
  }

  function hearts() { $('hearts').textContent = '❤️❤️❤️'.slice(0, 2 * (full() - misses)) + '🤍🤍🤍'.slice(0, 2 * misses); }
  function play(n) {
    token++; level = n; misses = 0; over = false;
    $('result').classList.remove('show');
    $('card').classList.remove('show');
    $('lvl').textContent = (expert ? '🎓 ' : '') + opt.levelName + ' ' + n;
    ask('');
    hearts();
    show('play');
    var t = opt.twist && opt.twist(n);
    if (!t) return opt.start(n);
    if (opt.blank) opt.blank();
    if (t.html) $('cardPic').innerHTML = t.html; else $('cardPic').textContent = t.pic;
    $('cardBtn').textContent = t.go || '▶ Go';
    $('cardText').textContent = t.text;
    $('card').classList.add('show');
  }
  function ask(text) { $('ask').textContent = text; }

  function miss() {
    misses++;
    hearts();
    if (navigator.vibrate) navigator.vibrate([30, 40, 30]);
    return misses >= full();
  }
  function finish(won, title, quip, taps) {
    if (over) return;
    over = true;
    var stars = !won ? 0 : expert ? HEARTS : HEARTS - misses;
    save.plays++;
    if (stars > starsOf(level)) {
      for (var i = list().length; i < level; i++) list()[i] = 0;
      list()[level - 1] = stars;
    }
    store();
    var last = level >= opt.levels;
    $('resTitle').textContent = title;
    $('resStars').textContent = !won ? '' : expert ? '🎓' : '⭐⭐⭐'.slice(0, stars);
    $('resQuip').textContent = quip || '';
    $('nextBtn').style.display = won && !last ? '' : 'none';
    $('retryBtn').style.display = won && stars === HEARTS && !last ? 'none' : '';
    $('result').classList.add('show');
    $('result').scrollTop = 0;
    if (window.Smart) Smart.result($('resSmart'), { level: expert ? 'x' + level : level, won: won, fact: true,
      perfect: won && taps ? { you: taps + misses, best: taps, unit: 'taps', one: 'tap' } : null });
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
      if (window.Smart) Smart.expert($('expertBtn'), { min: 30, rule: opt.expertRule, on: function (on) { expert = on; home(); } });
      home();
    },
    ask: ask,
    expert: function () { return expert; },
    miss: miss,
    misses: function () { return misses; },
    win: function (quip, taps, title) { finish(true, title || (misses ? 'Well done!' : 'Perfect!'), quip, taps); },
    lose: function (quip, title) { finish(false, title || 'Oh dear!', quip); },
    wait: function (ms) {
      var mine = token;
      return new Promise(function (ok) { setTimeout(function () { if (mine === token) ok(); }, ms); });
    }
  };
})();
