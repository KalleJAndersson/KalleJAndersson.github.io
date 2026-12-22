/* Level shell: title screen, level buttons, stars, saving and the result card.
 * The same file is used by oddmachine, marketscales and steppingstones.
 *
 * var shell = Shell({ levels: 30, start: function (i) {...} });
 * shell.win(stars, text, perfect) / shell.fail(text) show the result card.
 * shell.expert() is true in expert mode, which has its own stars. perfect: see shared/smart.js.
 */
(function () {
  'use strict';
  window.Shell = function (opt) {
    var GAME = (/\/([^\/]+)\/(index\.html)?$/.exec(location.pathname) || [])[1] || 'game';
    var KEY = GAME + '.v1';
    var $ = function (id) { return document.getElementById(id); };
    var save = { stars: {} };
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.stars) save = s; } catch (e) { /* fresh */ }
    function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* private mode */ } }

    var level = 0, expert = false;
    save.expert = save.expert || {};
    function stars() { return expert ? save.expert : save.stars; }
    function nextOpen() {
      for (var i = 0; i < opt.levels; i++) if (!stars()[i]) return i;
      return opt.levels - 1;
    }
    function total() { return Object.keys(stars()).reduce(function (n, k) { return n + stars()[k]; }, 0); }

    function show(name) {
      ['title', 'play'].forEach(function (n) { $(n).classList.toggle('show', n === name); });
      $('result').classList.remove('show');
    }
    function home() {
      var open = nextOpen(), box = $('levels');
      box.innerHTML = '';
      for (var i = 0; i < opt.levels; i++) (function (i) {
        var b = document.createElement('button');
        b.textContent = i + 1;
        b.disabled = i > open && !(expert && save.stars[i]); // solved in the normal game: open for experts
        b.className = i === open ? 'next' : '';
        if (stars()[i]) b.setAttribute('data-stars', expert ? '🎓' : '⭐'.repeat(stars()[i]));
        b.setAttribute('aria-label', 'Level ' + (i + 1) + (stars()[i] ? ', ' + stars()[i] + ' stars' : ''));
        b.addEventListener('click', function () { play(i); });
        box.appendChild(b);
      })(i);
      $('titleStars').textContent = total() ? (expert ? '🎓 ' : '⭐ ') + total() + ' / ' + opt.levels * 3 : '';
      show('title');
    }
    function play(i) {
      level = i;
      $('lvl').textContent = (expert ? '🎓 ' : '') + 'Level ' + (i + 1);
      show('play');
      opt.start(i);
    }
    function card(title, text, won, perfect) {
      $('resTitle').textContent = title;
      $('resText').textContent = text || '';
      $('nextBtn').style.display = won ? '' : 'none';
      $('nextBtn').textContent = level + 1 < opt.levels ? '▶ Next' : '🏆 All done!';
      $('retryBtn').className = won ? 'link' : 'big';
      $('result').classList.add('show');
      $('result').scrollTop = 0;
      if (window.Smart) Smart.result($('resSmart'), { level: (expert ? 'x' : '') + (level + 1), won: won, fact: true, perfect: perfect });
      if (window.Mailbox) Mailbox.finished(); // play count: a round ended
    }

    $('playBtn').addEventListener('click', function () { play(nextOpen()); });
    $('backBtn').addEventListener('click', home);
    $('nextBtn').addEventListener('click', function () { if (level + 1 < opt.levels) play(level + 1); else home(); });
    $('retryBtn').addEventListener('click', function () { play(level); });
    if (window.Smart) Smart.expert($('expertBtn'), { min: 30, rule: opt.expertRule, on: function (on) { expert = on; home(); } });
    home();

    return {
      expert: function () { return expert; },
      win: function (got, text, perfect) {
        if (expert) got = 3;
        stars()[level] = Math.max(stars()[level] || 0, got);
        store();
        card(expert ? '🎓 Expert!' : '⭐'.repeat(got) + '☆'.repeat(3 - got), text, true, perfect);
      },
      fail: function (text) { card('Not quite!', text, false); }
    };
  };
})();
