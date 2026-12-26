/* Find Dermot: Hide & Seek Party, played alone. The game dresses Dermot up and hides him in all
 * 8 places, one after the other; the points of the rounds add up to the leaderboard score. */
(function (root) {
  'use strict';
  var R = root.PartyRules, U = root.UI, $ = U.$;
  var KEY = 'find-dermot-2.v1', COUNTDOWN = 3;
  var view = null, rounds = [], at = 0, done = [];

  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function store(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* private mode */ } }
  function total() { return done.reduce(function (n, s) { return n + R.seekPoints(s); }, 0); }

  function begin() {
    rounds = R.soloRounds((Math.random() * 2147483647) | 0);
    at = 0; done = [];
    play();
  }
  function play() {
    var r = rounds[at];
    root.Phone.hunt(Object.assign({ startIn: COUNTDOWN }, r), function (secs) { over(secs); }, function () { over(null); });
  }
  function over(secs) {
    var r = rounds[at], place = R.placeById(r.place);
    done.push(secs);
    if (secs == null) {
      view.onTap = null;
      view.ring = { x: r.pos.x, y: r.pos.y };
      $('p-hud-title').textContent = '⌛ Here he was!';
      $('p-hud-sub').textContent = '+0 pts';
      U.sound.buzz();
    }
    U.show(['p-hud', 's-bar']);
    view.setInsets($('p-hud').offsetHeight, $('s-bar').offsetHeight);   // so the bar never covers him
    view.lookAt(r.pos.x, r.pos.y - 24, 3);
    $('s-text').textContent = place.icon + ' ' + (at + 1) + ' of ' + rounds.length + ' · ' + total().toLocaleString('en') + ' pts';
    $('s-next').textContent = at + 1 < rounds.length ? 'Next ▶' : '🏆 See result';
  }
  function next() {
    at++;
    if (at < rounds.length) play(); else end();
  }
  function end() {
    var s = load(), points = total(), old = s.best || 0;
    if (root.Leaderboard && root.Leaderboard.season) root.Leaderboard.season({ score: points });
    s.best = Math.max(old, points); s.runs = (s.runs || 0) + 1;
    store(s);
    view.ring = null; view.dim = 0.3; view.setInsets(0, 0);
    var found = done.filter(function (x) { return x != null; }).length;
    $('s-title').textContent = 'You found him ' + found + ' of ' + done.length + ' times';
    $('s-points').textContent = points.toLocaleString('en');
    $('s-best').textContent = points > old ? '⭐ New best!' : 'Your best: ' + s.best.toLocaleString('en');
    $('s-rounds').innerHTML = done.map(function (x, i) {
      return '<span><b>' + R.placeById(rounds[i].place).icon + '</b>' + (x == null ? '✗' : x.toFixed(1) + 's') + '</span>';
    }).join('');
    U.show('s-end');
    U.sound.fanfare();
    if (root.Leaderboard) { root.Leaderboard.poll(); root.Leaderboard.compare($('s-compare'), 'best'); }
    if (root.Mailbox) root.Mailbox.finished();
  }

  function start(v) {
    view = root.Phone.useView(v);
    // For squad battles (shared/battle.js): the score right now, null when no round is going on.
    root.RoundNow = function () { return at < rounds.length ? total() : null; };
    $('s-next').onclick = next;
    $('s-again').onclick = begin;
    $('s-menu').onclick = function () { location.href = './'; };
    begin();
    window.__solo = { view: view, round: function () { return rounds[at]; }, total: total };
  }

  root.Solo = { start: start };
})(typeof self !== 'undefined' ? self : this);
