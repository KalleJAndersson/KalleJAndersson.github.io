/* Level shell: title screen, level buttons, stars, saving and the result card.
 * Started as a copy of oddmachine/js/shell.js. Differences here: the save also holds the daily
 * crates (shell.save, shell.store), the player can open the daily from the title (opt.home,
 * shell.show), and shell.restartClock() starts the level's time again.
 *
 * var shell = Shell({ levels: 30, extra: 6, expertStars: 63, start: function (i) {...} });
 * shell.win(stars, text, perfect) / shell.fail(text) show the result card. perfect: see shared/smart.js.
 *
 * extra: expert levels after the last one (i = 30, 31, ...), open from expertStars stars. The
 * ordinary levels never change. shell.expert() is true while an extra level is played.
 * A level is timed from start() to win(): with equal stars the lowest sum of best times wins
 * (shared/leaderboard.js, levelScore).
 */
(function () {
  'use strict';
  window.Shell = function (opt) {
    var GAME = (/\/([^\/]+)\/(index\.html)?$/.exec(location.pathname) || [])[1] || 'game';
    var KEY = GAME + '.v1';
    var $ = function (id) { return document.getElementById(id); };
    var save = { stars: {} };
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && typeof s === 'object') save = s; } catch (e) { /* fresh */ }
    function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* private mode */ } }

    // Stars and best times in seconds by level, counted from 0. Extra levels have lists of their own,
    // so more ordinary levels can be added later. Levels won before 24 Dec 2026 have no time; the
    // leaderboard counts those as SLOWEST.
    // save.expert: stars from 22-24 Dec 2026, when expert mode was a harder copy of every level.
    // They count for nothing now, but the levels they opened stay open.
    var SLOWEST = 600, level = 0, began = 0;
    ['stars', 'expert', 'times', 'extra', 'extraTimes'].forEach(function (k) { save[k] = save[k] || {}; });
    function count() { return opt.levels + opt.extra; }
    function isExtra(i) { return i >= opt.levels; }
    function slot(i) { return isExtra(i) ? i - opt.levels : i; }
    function stars(i) { return (isExtra(i) ? save.extra : save.stars)[slot(i)] || 0; }
    function time(i) { return (isExtra(i) ? save.extraTimes : save.times)[slot(i)] || 0; }
    function name(i) { return isExtra(i) ? 'X' + (slot(i) + 1) : String(i + 1); }
    function total() { for (var i = 0, n = 0; i < count(); i++) n += stars(i); return n; }
    function reach() { return total() >= opt.expertStars ? count() : opt.levels; }
    function opened(i) {
      if (isExtra(i)) return i < reach();
      return !i || stars(i - 1) > 0 || stars(i) > 0 || save.expert[i - 1] > 0;
    }
    function nextOpen() {
      for (var i = 0; i < reach(); i++) if (!stars(i)) return i;
      return reach() - 1;
    }
    // Where the 🎓 button goes: the first extra level without stars.
    function nextExtra() {
      for (var i = opt.levels; i < count(); i++) if (!stars(i)) return i;
      return opt.levels;
    }
    function clock(s) {
      var t = Math.round(s * 10), m = Math.floor(t / 600), sec = (t % 600) / 10;
      if (m >= 60) return Math.floor(m / 60) + ' h ' + m % 60 + ' min';
      return m + ':' + (sec < 10 ? '0' : '') + sec.toFixed(1);
    }

    function show(name) {
      ['title', 'play'].forEach(function (n) { $(n).classList.toggle('show', n === name); });
      $('result').classList.remove('show');
    }
    function home() {
      var next = nextOpen(), box = $('levels');
      box.innerHTML = '';
      for (var i = 0; i < count(); i++) (function (i) {
        var b = document.createElement('button');
        b.disabled = !opened(i);
        b.textContent = isExtra(i) && b.disabled ? opt.expertStars + '⭐' : name(i);
        if (isExtra(i)) b.classList.add('extra');
        if (i === next) b.classList.add('next');
        if (stars(i)) b.setAttribute('data-stars', '⭐'.repeat(stars(i)));
        if (stars(i) && !time(i)) b.classList.add('untimed');
        b.setAttribute('aria-label', 'Level ' + name(i) + (stars(i) ? ', ' + stars(i) + ' stars' : ''));
        b.addEventListener('click', function () { play(i); });
        box.appendChild(b);
      })(i);
      tally();
      if (opt.home) opt.home();
      show('title');
    }
    // What the leaderboard goes by: stars first, then the total time.
    function tally() {
      var secs = 0, untimed = 0;
      for (var i = 0; i < count(); i++) if (stars(i)) {
        secs += time(i) || SLOWEST;
        if (!time(i)) untimed++;
      }
      $('titleStars').textContent = total() ? '⭐ ' + total() + ' of ' + count() * 3 + ' · ⏱ ' + clock(secs) : '';
      $('tallyNote').textContent = !total() ? '' : untimed ? 'No time yet on ' + untimed + (untimed === 1 ? ' level' : ' levels') + ' (marked ⏱). Each counts as 10 minutes until you win it again.'
        : 'Most stars wins. Same stars? The fastest wins.';
    }
    function play(i) {
      level = i;
      $('lvl').textContent = (isExtra(i) ? '🎓 ' : '') + 'Level ' + name(i);
      show('play');
      began = Date.now();   // runs on if the page is hidden, or a screenshot would stop it
      opt.start(i);
    }
    function card(title, text, won, perfect, timed) {
      $('resTitle').textContent = title;
      $('resText').textContent = text || '';
      $('resTime').textContent = timed || '';
      $('nextBtn').style.display = won ? '' : 'none';
      $('nextBtn').textContent = level + 1 < reach() ? '▶ Next' : '🏆 All done!';
      $('retryBtn').className = won ? 'link' : 'big';
      $('result').classList.add('show');
      $('result').scrollTop = 0;
      if (window.Smart) Smart.result($('resSmart'), { level: isExtra(level) ? 'extra' + (slot(level) + 1) : level + 1, won: won, fact: true, perfect: perfect });
      if (window.Mailbox) Mailbox.finished(); // play count: a round ended
    }
    // Keeps the time of the best win: more stars first, then faster. Returns the line for the card.
    function record(got, secs) {
      secs = Math.min(SLOWEST, Math.max(0.1, Math.round(secs * 10) / 10));
      var had = stars(level), best = time(level), line = '⏱ ' + clock(secs);
      if (window.Leaderboard && Leaderboard.season) Leaderboard.season({ level: level, stars: got, secs: secs });
      if (got < had) return line + ' · only a win with ' + had + ' stars can beat your time';
      (isExtra(level) ? save.extra : save.stars)[slot(level)] = got;
      if (got === had && best && secs >= best) return line + ' · your best: ' + clock(best);
      (isExtra(level) ? save.extraTimes : save.times)[slot(level)] = secs;
      return line + (got === had && best ? ' · new best! Before: ' + clock(best) : '');
    }

    $('playBtn').addEventListener('click', function () { play(nextOpen()); });
    $('backBtn').addEventListener('click', home);
    $('nextBtn').addEventListener('click', function () { if (level + 1 < reach()) play(level + 1); else home(); });
    $('retryBtn').addEventListener('click', function () { play(level); });
    if (window.Smart) Smart.expert($('expertBtn'), { min: opt.expertStars, score: total, extra: opt.extra, label: '🎓 Expert levels', rule: opt.expertRule, on: function () { play(nextExtra()); } });
    home();

    return {
      save: save, store: store, show: show, home: home,
      restartClock: function () { began = Date.now(); },
      expert: function () { return isExtra(level); },
      win: function (got, text, perfect) {
        if (isExtra(level)) got = 3;
        var timed = record(got, (Date.now() - began) / 1000);
        store();
        card((isExtra(level) ? '🎓 ' : '') + '⭐'.repeat(got) + '☆'.repeat(3 - got), text, true, perfect, timed);
      },
      fail: function (text) { card('Out of coins!', text, false); }
    };
  };
})();
