/*
 * Spice Shelf: game rules.
 *
 * No DOM in this file, so Node can load it for tests (tests/rules.test.js).
 * The browser loads it as a plain <script> and gets a global `SS`.
 *
 * The shelf holds jars. Each jar holds up to CAP scoops of spice, bottom
 * first. Tap a jar, then another: every matching scoop on top pours over,
 * as many as fit. A jar may only receive onto the same spice or when empty.
 * The shelf is tidy when every jar is empty or full of one spice.
 */
(function (root) {
  'use strict';

  var CAP = 4;
  var SPICES = [
    { id: 0, name: 'Paprika', color: '#d2452f', emoji: '🟥' },
    { id: 1, name: 'Turmeric', color: '#f2b705', emoji: '🟨' },
    { id: 2, name: 'Cardamom', color: '#6f9a3c', emoji: '🟩' },
    { id: 3, name: 'Lavender', color: '#9a7ec8', emoji: '🟪' },
    { id: 4, name: 'Cinnamon', color: '#8a4b26', emoji: '🟫' },
    { id: 5, name: 'Sea salt', color: '#f4efe6', emoji: '⬜' },
    { id: 6, name: 'Saffron', color: '#f07c1b', emoji: '🟧' },
    { id: 7, name: 'Pepper', color: '#3a3533', emoji: '⬛' },
    { id: 8, name: 'Poppy seed', color: '#5f7fa6', emoji: '🟦' },
    { id: 9, name: 'Rose petal', color: '#e59bb0', emoji: '🌸' },
    { id: 10, name: 'Sumac', color: '#7e2337', emoji: '🍷' }
  ];

  // ---------------------------------------------------------------- random

  function rng(seed) {
    var s = (seed >>> 0) || 1;
    var r = function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    r.int = function (n) { return Math.floor(r() * n); };
    return r;
  }

  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  // ---------------------------------------------------------------- moves

  function top(jar) { return jar.length ? jar[jar.length - 1] : -1; }

  // How many scoops on top of `jar` are the same spice.
  function topRun(jar) {
    var n = 0, t = top(jar);
    for (var i = jar.length - 1; i >= 0 && jar[i] === t; i--) n++;
    return n;
  }

  function isDone(jar) {
    return jar.length === CAP && topRun(jar) === CAP;
  }

  // Number of scoops that would move from a to b (0 = not allowed).
  function pourAmount(jars, a, b) {
    if (a === b) return 0;
    var from = jars[a], to = jars[b];
    if (!from || !to || !from.length || isDone(from)) return 0;
    if (to.length >= CAP) return 0;
    if (to.length && top(to) !== top(from)) return 0;
    // Pointless: moving a whole single-spice jar into an empty jar.
    if (!to.length && topRun(from) === from.length) return 0;
    return Math.min(topRun(from), CAP - to.length);
  }

  // Returns new jars (does not mutate), or null if the pour is not allowed.
  function pour(jars, a, b) {
    var n = pourAmount(jars, a, b);
    if (!n) return null;
    var out = jars.map(function (j) { return j.slice(); });
    var spice = top(out[a]);
    out[a].length -= n;
    for (var i = 0; i < n; i++) out[b].push(spice);
    return out;
  }

  function isSolved(jars) {
    return jars.every(function (j) { return !j.length || isDone(j); });
  }

  function doneCount(jars) {
    return jars.filter(isDone).length;
  }

  // ---------------------------------------------------------------- solver

  function key(jars) {
    return jars.map(function (j) { return j.join(','); }).sort().join('|');
  }

  // Depth-first search with a seen-set. Returns a move list or null.
  // Not always shortest, but fast; used to prove a shelf can be solved
  // and to give hints.
  function solve(jars, limit) {
    limit = limit || 200000;
    var seen = {}, nodes = 0, path = [];
    function dfs(js) {
      if (isSolved(js)) return true;
      if (++nodes > limit) return false;
      var k = key(js);
      if (seen[k]) return false;
      seen[k] = 1;
      // Prefer moves that finish or extend a run.
      var moves = [];
      for (var a = 0; a < js.length; a++) {
        for (var b = 0; b < js.length; b++) {
          var n = pourAmount(js, a, b);
          if (!n) continue;
          var score = js[b].length ? 2 : 0;
          if (n === topRun(js[a])) score += 1;
          moves.push([score, a, b]);
        }
      }
      moves.sort(function (x, y) { return y[0] - x[0]; });
      for (var i = 0; i < moves.length; i++) {
        path.push([moves[i][1], moves[i][2]]);
        if (dfs(pour(js, moves[i][1], moves[i][2]))) return true;
        path.pop();
      }
      return false;
    }
    return dfs(jars) ? path : null;
  }

  // ---------------------------------------------------------------- levels

  function levelSpec(n) {
    // Level 1: 3 spices. One more every two levels, up to 10.
    var spices = Math.min(3 + Math.floor((n - 1) / 2), 10);
    return { spices: spices, empty: 2 };
  }

  function makeShelf(spices, empty, seed) {
    var r = rng(seed);
    for (var tries = 0; tries < 50; tries++) {
      var bag = [];
      for (var s = 0; s < spices; s++) for (var c = 0; c < CAP; c++) bag.push(s);
      for (var i = bag.length - 1; i > 0; i--) {
        var j = r.int(i + 1), t = bag[i]; bag[i] = bag[j]; bag[j] = t;
      }
      var jars = [];
      for (s = 0; s < spices; s++) jars.push(bag.slice(s * CAP, s * CAP + CAP));
      for (s = 0; s < empty; s++) jars.push([]);
      // Reject shelves that start with a finished jar or can't be solved.
      if (jars.some(function (jar) { return topRun(jar) >= 3; })) continue;
      if (solve(jars)) return jars;
    }
    throw new Error('no solvable shelf for seed ' + seed);
  }

  function level(n) {
    var spec = levelSpec(n);
    return makeShelf(spec.spices, spec.empty, hash('level-' + n));
  }

  // ---------------------------------------------------------------- daily

  var DAILY_SPICES = 8;

  function daily(dateStr) {
    return makeShelf(DAILY_SPICES, 2, hash('daily-' + dateStr));
  }

  // "YYYY-MM-DD" in local time.
  function dateKey(d) {
    function p(x) { return (x < 10 ? '0' : '') + x; }
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

  function prevDay(dateStr) {
    var p = dateStr.split('-').map(Number);
    var d = new Date(p[0], p[1] - 1, p[2] - 1, 12);
    return dateKey(d);
  }

  // Grace day: a streak survives one missed day, at most once a week.
  function graceGap(a, b) {
    var pa = String(a).split('-').map(Number), pb = String(b).split('-').map(Number);
    return Math.round((Date.UTC(pb[0], pb[1] - 1, pb[2]) - Date.UTC(pa[0], pa[1] - 1, pa[2])) / 86400000);
  }
  function graceOk(last, graceAt, key) {
    return !!last && graceGap(last, key) === 2 && (!graceAt || graceGap(graceAt, key) >= 7);
  }

  // streak = { count, best, last }. Returns a new object after solving
  // the daily shelf on `today`.
  function bumpStreak(streak, today) {
    streak = streak || { count: 0, best: 0, last: '' };
    if (streak.last === today) return streak;
    var grace = graceOk(streak.last, streak.graceAt, today);
    var count = streak.last === prevDay(today) || grace ? streak.count + 1 : 1;
    return { count: count, best: Math.max(streak.best || 0, count), last: today, graceAt: grace ? today : streak.graceAt || '' };
  }

  // The streak as it should be shown today (0 if a day was missed).
  function liveStreak(streak, today) {
    if (!streak || !streak.last) return 0;
    if (streak.last === today || streak.last === prevDay(today)) return streak.count;
    if (graceOk(streak.last, streak.graceAt, today)) return streak.count;
    return 0;
  }

  function shareText(dateStr, moves, undos, streak, jars) {
    var row = jars.filter(function (j) { return j.length; })
      .map(function (j) { return SPICES[j[0]].emoji; }).join('');
    return 'Spice Shelf ' + dateStr + '\n' + row + '\n' +
      moves + ' pours' + (undos ? ', ' + undos + ' undo' + (undos > 1 ? 's' : '') : '') +
      ' · 🔥 ' + streak + ' day streak';
  }

  var SS = {
    CAP: CAP, SPICES: SPICES, DAILY_SPICES: DAILY_SPICES,
    rng: rng, hash: hash,
    top: top, topRun: topRun, isDone: isDone, doneCount: doneCount,
    pourAmount: pourAmount, pour: pour, isSolved: isSolved, solve: solve,
    levelSpec: levelSpec, makeShelf: makeShelf, level: level, daily: daily,
    dateKey: dateKey, prevDay: prevDay, graceOk: graceOk, bumpStreak: bumpStreak, liveStreak: liveStreak,
    shareText: shareText
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = SS;
  else root.SS = SS;
})(this);
