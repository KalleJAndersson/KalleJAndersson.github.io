/* shell.js: the frame around a level game (own copy per game: nightbus, caferegulars, quilt).
 * Title with a level grid, saved stars, three hearts, a card for each new twist and
 * the result panel. The game itself only draws a level and calls win / miss.
 *
 *   Shell.init({ levels: 24, start: function (level) {...}, twist: function (level) { return {pic or html, text, go} or null; } })
 *   extra: 6, expertStars: 181   expert levels after the last one, open from 181 stars; the ordinary levels never change
 *   Shell.miss()  -> true when the last heart is gone
 *   Shell.win(quip, taps, title, secs) / Shell.lose(quip, title)   title is optional; taps = the fewest taps that solve it;
 *       secs = how long it took: with equal stars the lowest sum of best times wins (shared/leaderboard.js, levelScore)
 *   Shell.expert() -> true while an extra level is played: one heart
 *   Shell.wait(ms) -> promise that never resolves once the player has left the level
 */
(function () {
  'use strict';
  var GAME = (/\/([^\/]+)\/(index\.html)?$/.exec(location.pathname) || [])[1] || 'game';
  var KEY = GAME + '.v1', HEARTS = 3;
  var $ = function (id) { return document.getElementById(id); };
  var opt = null, level = 1, misses = 0, token = 0, over = false;
  var BATTLE = window.BattleMode && BattleMode.on ? BattleMode : null; // opened from a squad battle: shared/battlemode.js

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
  // Best time in seconds on each level, next to its stars: from a win with as many stars as shown.
  // Levels won before 24 Dec 2026 have none; the leaderboard counts those as SLOWEST.
  if (!Array.isArray(save.times)) save.times = [];
  if (!Array.isArray(save.extraTimes)) save.extraTimes = [];
  var SLOWEST = 600;
  function times(n) { return isExtra(n) ? save.extraTimes : save.times; }
  function timeOf(n) { return Number(times(n)[slot(n)]) || 0; }
  function put(to, i, v) { while (to.length < i) to.push(0); to[i] = v; }
  function clock(s) {
    var t = Math.round(s * 10), m = Math.floor(t / 600), sec = (t % 600) / 10;
    if (m >= 60) return Math.floor(m / 60) + ' h ' + m % 60 + ' min';
    return m + ':' + (sec < 10 ? '0' : '') + sec.toFixed(1);
  }
  function isExtra(n) { return n > opt.levels; }
  function list(n) { return isExtra(n) ? save.extra : save.stars; }
  function slot(n) { return isExtra(n) ? n - opt.levels - 1 : n - 1; }
  function name(n) { return isExtra(n) ? 'X' + (n - opt.levels) : String(n); }
  // The stars that open the extra levels. The leaderboard leaves save.expert out.
  function total() {
    return save.stars.concat(save.expert, save.extra).reduce(function (t, v) { return t + (Number(v) || 0); }, 0);
  }
  // The level's name on the month's board. The extra ones were 61 to 66 while there were 60 ordinary ones, and stay so.
  function monthly(n) { return isExtra(n) ? 60 + n - opt.levels : n > 60 ? 'n' + n : n; }
  function count() { return opt.levels + opt.extra; }
  function reach() { return total() >= opt.expertStars ? count() : opt.levels; }
  function full() { return isExtra(level) ? 1 : HEARTS; }
  function starsOf(n) { return list(n)[slot(n)] || 0; }
  function opened(n) {
    if (isExtra(n)) return n <= reach() || starsOf(n) > 0; // solved while they opened at 60 stars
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
      if (starsOf(n) && !timeOf(n)) b.classList.add('untimed');
      b.setAttribute('aria-label', 'Level ' + name(n) + (starsOf(n) ? ', ' + starsOf(n) + ' stars' : ''));
      (function (k) { b.addEventListener('click', function () { play(k); }); })(n);
      box.appendChild(b);
    }
    Chapters.show(box, { per: 30, names: ['The big chest', 'The attic', 'Under the bed'], now: next });
    $('playBtn').textContent = next > 1 ? '▶ ' + opt.levelName + ' ' + name(next) : '▶ Play';
    tally();
    if (opt.home) opt.home(save);
    show('title');
    if (BATTLE) BATTLE.open();
  }

  // What the leaderboard goes by: stars first, then the total time.
  function tally() {
    var stars = 0, secs = 0, untimed = 0;
    for (var n = 1; n <= count(); n++) if (starsOf(n)) {
      stars += starsOf(n);
      secs += timeOf(n) || SLOWEST;
      if (!timeOf(n)) untimed++;
    }
    $('tally').textContent = stars ? '⭐ ' + stars + ' of ' + HEARTS * count() + ' · ⏱ ' + clock(secs) : '';
    $('tallyNote').textContent = !stars ? '' : untimed ? 'No time yet on ' + untimed + (untimed === 1 ? ' quilt' : ' quilts') + ' (marked ⏱). Each counts as 10 minutes until you win it again.'
      : 'Most stars wins. Same stars? The fastest wins.';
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
  function finish(won, title, quip, taps, secs) {
    if (over) return;
    over = true;
    var stars = !won ? 0 : isExtra(level) ? HEARTS : HEARTS - misses;
    save.plays++;
    var had = starsOf(level), best = timeOf(level), timed = '';
    if (won && secs) {
      secs = Math.min(SLOWEST, Math.max(0.1, Math.round(secs * 10) / 10));
      timed = '⏱ ' + clock(secs);
      if (stars < had) timed += ' · only a win with ' + had + ' stars can beat your time';
      else if (stars > had || !best || secs < best) {
        put(times(level), slot(level), secs);
        if (stars === had && best) timed += ' · new best! Before: ' + clock(best);
      } else timed += ' · your best: ' + clock(best);
    }
    if (BATTLE) { if (won) BATTLE.won(level, stars, secs); }
    else if (won && window.Leaderboard && Leaderboard.season) Leaderboard.season({ level: monthly(level), stars: stars, secs: secs });
    if (stars > had) put(list(level), slot(level), stars);
    store();
    var last = level >= reach();
    $('resTitle').textContent = title;
    $('resStars').textContent = !won ? '' : '⭐⭐⭐'.slice(0, stars);
    $('resQuip').textContent = quip || '';
    $('resTime').textContent = timed;
    $('nextBtn').style.display = won && !last && !BATTLE ? '' : 'none';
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
      // 26 Dec 2026: 60 quilts became 80, and the extra ones moved from 140 stars to 181. Whoever had opened them keeps them open.
      if (!save.grown) { save.grown = total() >= 140 ? 'open' : 'yes'; store(); }
      if (save.grown === 'open') opt.expertStars = 140;
      $('playBtn').addEventListener('click', function () { play(nextLevel()); });
      $('backBtn').addEventListener('click', home);
      $('homeBtn').addEventListener('click', home);
      $('nextBtn').addEventListener('click', function () { play(level + 1); });
      $('retryBtn').addEventListener('click', function () { play(level); });
      $('cardBtn').addEventListener('click', function () { $('card').classList.remove('show'); opt.start(level); });
      if (BATTLE) BATTLE.mount({ play: play, word: opt.levelName });
      if (window.Smart) Smart.expert($('expertBtn'), { min: opt.expertStars, score: total, extra: opt.extra, label: opt.expertLabel, rule: opt.expertRule, on: function () { play(nextExtra()); } });
      home();
    },
    ask: ask,
    name: name,
    expert: function () { return isExtra(level); },
    miss: miss,
    misses: function () { return misses; },
    win: function (quip, taps, title, secs) { finish(true, title || (misses ? 'Well done!' : 'Perfect!'), quip, taps, secs); },
    lose: function (quip, title) { finish(false, title || 'Oh dear!', quip); },
    wait: function (ms) {
      var mine = token;
      return new Promise(function (ok) { setTimeout(function () { if (mine === token) ok(); }, ms); });
    }
  };
})();
