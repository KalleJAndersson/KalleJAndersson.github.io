/* 📊 What the player does across all games, for the Granny’s Arcade badges on the trophy shelf (shared/trophies.js):
 * time played, different games in one day, own best scores beaten in one day and more.
 *
 * shared/mailbox.js loads it in every game, so a new game needs nothing. Time counts while the game is on screen
 * and was touched in the last two minutes. shared/leaderboard.js tells about a beaten best score (event "vb-beat").
 *
 * The time played also goes to Mailbox.time(), which counts it for the Trends page. Nothing else is sent. Save: "mb.stats" = { secs, days: different days played, day: the last of them,
 *   now: { secs, games: [folder], beat: [folder], daily: n } that day,
 *   top: { secs, games, beat, daily } the best day of each, fav: { folder: days played }, early, xmas, back } */
(function (root) {
  'use strict';
  var TICK = 10, IDLE = 120e3, WEEK = 7 * 864e5;

  function list(x) { return Array.isArray(x) ? x : []; }
  // One more thing happened. e: { game, at: Date, secs, beat: a best score was beaten, daily: finished today in all games,
  // last: when this game was played before (ms) }. Returns the new stats; `s` may be null.
  function count(s, e) {
    var old = s && typeof s === 'object' ? s : {}, two = function (n) { return (n < 10 ? '0' : '') + n; };
    var day = e.at.getFullYear() + '-' + two(e.at.getMonth() + 1) + '-' + two(e.at.getDate()), same = old.day === day, was = (same && old.now) || {}, top = old.top || {};
    var now = { secs: (was.secs || 0) + (e.secs || 0), games: list(was.games).slice(), beat: list(was.beat).slice(), daily: Math.max(was.daily || 0, e.daily || 0) };
    var fav = Object.assign({}, old.fav);
    if (now.games.indexOf(e.game) < 0) { now.games.push(e.game); fav[e.game] = (fav[e.game] || 0) + 1; }
    if (e.beat && now.beat.indexOf(e.game) < 0) now.beat.push(e.game);
    var hour = e.at.getHours(), xmas = e.at.getMonth() === 11 && (e.at.getDate() === 24 || e.at.getDate() === 25);
    return {
      secs: (old.secs || 0) + (e.secs || 0), days: (old.days || 0) + (same ? 0 : 1), day: day, now: now,
      top: { secs: Math.max(top.secs || 0, now.secs), games: Math.max(top.games || 0, now.games.length), beat: Math.max(top.beat || 0, now.beat.length), daily: Math.max(top.daily || 0, now.daily) },
      fav: fav, early: !!old.early || (hour >= 4 && hour < 7), xmas: !!old.xmas || xmas, back: !!old.back || (e.last > 0 && e.at - e.last >= WEEK)
    };
  }

  var api = { count: count };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.ArcadeStats = api;

  var M = root.Mailbox, doc = root.document, KEY = 'mb.stats';
  if (!M || !M.game) return;
  function get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  var last = Number(get('mb.last.' + M.game)) || 0, touched = 0;
  function add(e) {
    var at = new Date(), marks = M.dailyMarks();
    e.game = M.game; e.at = at; e.last = last;
    var s = count(get(KEY), Object.assign({ daily: 0 }, e));
    s = count(s, { game: M.game, at: at, daily: Object.keys(marks).filter(function (g) { return String(marks[g]).split(',')[0] === s.day; }).length });
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (err) { /* private mode */ }
  }
  ['pointerdown', 'pointermove', 'touchstart', 'keydown'].forEach(function (ev) {
    doc.addEventListener(ev, function () { var first = !touched; if (ev === 'pointermove' && first) return; touched = Date.now(); if (first) add({}); }, { capture: true, passive: true });
  });
  doc.addEventListener('vb-beat', function () { add({ beat: true }); });
  setInterval(function () { if (touched && !doc.hidden && Date.now() - touched < IDLE) { add({ secs: TICK }); if (M.time) M.time(TICK); } }, TICK * 1000);
})(typeof self !== 'undefined' ? self : this);
