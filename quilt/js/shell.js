/* shell.js: the frame around a level game (own copy per game: nightbus, caferegulars, quilt;
 * only quilt has the extra expert levels, opened by stars).
 * Title with a level grid, saved stars, three hearts, a card for each new twist and
 * the result panel. The game itself only draws a level and calls win / miss.
 *
 *   Shell.init({ levels: 24, start: function (level) {...}, twist: function (level) { return {pic or html, text, go} or null; } })
 *   extra: 6, expertStars: 60   expert levels after the last one, open from 60 stars; the ordinary levels never change
 *   Shell.miss()  -> true when the last heart is gone
 *   Shell.win(quip, taps, title) / Shell.lose(quip, title)   title is optional; taps = the fewest taps that solve it
 *   Shell.expert() -> true while an extra level is played: one heart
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

  // Extra levels have a list of their own, so more ordinary levels can be added later.
  // save.expert: stars from 22-24 Dec 2026, when expert mode was a harder copy of every level. They still count.
  if (!Array.isArray(save.expert)) save.expert = [];
  if (!Array.isArray(save.extra)) save.extra = [];
  function isExtra(n) { return n > opt.levels; }
  function list(n) { return isExtra(n) ? save.extra : save.stars; }
  function slot(n) { return isExtra(n) ? n - opt.levels - 1 : n - 1; }
  function name(n) { return isExtra(n) ? 'X' + (n - opt.levels) : String(n); }
  // All stars, as the leaderboard counts them.
  function total() {
    return save.stars.concat(save.expert, save.extra).reduce(function (t, v) { return t + (Number(v) || 0); }, 0);
  }
  function count() { return opt.levels + opt.extra; }
  function reach() { return total() >= opt.expertStars ? count() : opt.levels; }
  function full() { return isExtra(level) ? 1 : HEARTS; }
  function starsOf(n) { return list(n)[slot(n)] || 0; }
  function opened(n) {
    if (isExtra(n)) return n <= reach();
    return n === 1 || starsOf(n - 1) > 0 || starsOf(n) > 0 || save.expert[n - 2] > 0;
  }
  function nextLevel() {
    for (var n = 1; n <= reach(); n++) if (!starsOf(n)) return n;
    return reach();
  }

  // Where the 🎓 button goes: the first extra level without stars.
  function nextExtra() {
    for (var n = opt.levels + 1; n < count(); n++) if (!starsOf(n)) return n;
    return starsOf(count()) ? opt.levels + 1 : count();
  }

  function show(name) {
    ['title', 'play'].forEach(function (n) { $(n).classList.toggle('show', n === name); });
  }
  function home() {
    token++;
    var box = $('levels'), next = nextLevel();
    box.innerHTML = '';
    for (var n = 1; n <= count(); n++) {
      var b = document.createElement('button');
      b.textContent = name(n);
      if (isExtra(n)) { b.classList.add('extra'); if (!opened(n)) b.textContent = opt.expertStars + '⭐'; }
      b.disabled = !opened(n);
      if (n === next) b.classList.add('next');
      if (starsOf(n)) b.dataset.stars = '⭐⭐⭐'.slice(0, starsOf(n));
      b.setAttribute('aria-label', 'Level ' + name(n) + (starsOf(n) ? ', ' + starsOf(n) + ' stars' : ''));
      (function (k) { b.addEventListener('click', function () { play(k); }); })(n);
      box.appendChild(b);
    }
    $('playBtn').textContent = next > 1 ? '▶ ' + opt.levelName + ' ' + name(next) : '▶ Play';
    if (opt.home) opt.home(save);
    show('title');
  }

  function hearts() { $('hearts').textContent = '❤️❤️❤️'.slice(0, 2 * (full() - misses)) + '🤍🤍🤍'.slice(0, 2 * misses); }
  function play(n) {
    token++; level = n; misses = 0; over = false;
    $('result').classList.remove('show');
    $('card').classList.remove('show');
    $('lvl').textContent = (isExtra(n) ? '🎓 ' : '') + opt.levelName + ' ' + name(n);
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
    var stars = !won ? 0 : isExtra(level) ? HEARTS : HEARTS - misses;
    save.plays++;
    if (stars > starsOf(level)) {
      var to = list(level);
      for (var i = to.length; i < slot(level); i++) to[i] = 0;
      to[slot(level)] = stars;
    }
    store();
    var last = level >= reach();
    $('resTitle').textContent = title;
    $('resStars').textContent = !won ? '' : '⭐⭐⭐'.slice(0, stars);
    $('resQuip').textContent = quip || '';
    $('nextBtn').style.display = won && !last ? '' : 'none';
    $('retryBtn').style.display = won && stars === HEARTS && !last ? 'none' : '';
    $('result').classList.add('show');
    $('result').scrollTop = 0;
    if (window.Smart) Smart.result($('resSmart'), { level: isExtra(level) ? 'extra' + (level - opt.levels) : level, won: won, fact: true,
      perfect: won && taps ? { you: taps + misses, best: taps, unit: 'taps', one: 'tap' } : null });
    if (window.Mailbox) Mailbox.finished();
  }

  window.Shell = {
    init: function (o) {
      opt = o;
      opt.extra = o.extra || 0;
      $('playBtn').addEventListener('click', function () { play(nextLevel()); });
      $('backBtn').addEventListener('click', home);
      $('nextBtn').addEventListener('click', function () { play(level + 1); });
      $('retryBtn').addEventListener('click', function () { play(level); });
      $('cardBtn').addEventListener('click', function () { $('card').classList.remove('show'); opt.start(level); });
      if (window.Smart) Smart.expert($('expertBtn'), { min: opt.expertStars, score: total, extra: opt.extra, label: opt.expertLabel, rule: opt.expertRule, on: function () { play(nextExtra()); } });
      home();
    },
    ask: ask,
    name: name,
    expert: function () { return isExtra(level); },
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
