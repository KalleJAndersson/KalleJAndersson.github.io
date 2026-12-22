/* Level shell: title screen, level buttons, stars, saving and the result card.
 * The same file is used by oddmachine, marketscales and steppingstones.
 *
 * var shell = Shell({ levels: 30, start: function (i) {...} });
 * shell.win(stars, text) / shell.fail(text) show the result card.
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

    var level = 0;
    function nextOpen() {
      for (var i = 0; i < opt.levels; i++) if (!save.stars[i]) return i;
      return opt.levels - 1;
    }
    function total() { return Object.keys(save.stars).reduce(function (n, k) { return n + save.stars[k]; }, 0); }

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
        b.disabled = i > open;
        b.className = i === open ? 'next' : '';
        if (save.stars[i]) b.setAttribute('data-stars', '⭐'.repeat(save.stars[i]));
        b.setAttribute('aria-label', 'Level ' + (i + 1) + (save.stars[i] ? ', ' + save.stars[i] + ' stars' : ''));
        b.addEventListener('click', function () { play(i); });
        box.appendChild(b);
      })(i);
      $('titleStars').textContent = total() ? '⭐ ' + total() + ' / ' + opt.levels * 3 : '';
      show('title');
    }
    function play(i) {
      level = i;
      $('lvl').textContent = 'Level ' + (i + 1);
      show('play');
      opt.start(i);
    }
    function card(title, text, won) {
      $('resTitle').textContent = title;
      $('resText').textContent = text || '';
      $('nextBtn').style.display = won ? '' : 'none';
      $('nextBtn').textContent = level + 1 < opt.levels ? '▶ Next' : '🏆 All done!';
      $('retryBtn').className = won ? 'link' : 'big';
      $('result').classList.add('show');
      if (window.Mailbox) Mailbox.finished(); // play count: a round ended
    }

    $('playBtn').addEventListener('click', function () { play(nextOpen()); });
    $('backBtn').addEventListener('click', home);
    $('nextBtn').addEventListener('click', function () { if (level + 1 < opt.levels) play(level + 1); else home(); });
    $('retryBtn').addEventListener('click', function () { play(level); });
    home();

    return {
      win: function (stars, text) {
        save.stars[level] = Math.max(save.stars[level] || 0, stars);
        store();
        card('⭐'.repeat(stars) + '☆'.repeat(3 - stars), text, true);
      },
      fail: function (text) { card('Not quite!', text, false); }
    };
  };
})();
