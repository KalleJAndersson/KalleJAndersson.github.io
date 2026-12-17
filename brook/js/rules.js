/*
 * Morning Brook: daily puzzle rules, friend results and streaks.
 *
 * Every day has one puzzle, the same for everyone, made from the date alone.
 * The board is a grid of stream tiles. Each tile has openings on some of its
 * four sides (bit mask N=1, E=2, S=4, W=8). Tap a tile to turn it a quarter
 * turn clockwise. The puzzle is solved when water from the spring reaches
 * every tile and no stream runs into a bank or off the board.
 *
 * Friends compete without a server: a share link carries every result its
 * sender knows for that day, so the group leaderboard grows as the link is
 * passed around a chat.
 *
 * No DOM code here, so the same file runs in the browser and in Node tests.
 */
(function (root) {
  'use strict';

  var N = 1, E = 2, S = 4, W = 8;
  var DIRS = [
    { bit: N, dx: 0, dy: -1, opp: S },
    { bit: E, dx: 1, dy: 0, opp: W },
    { bit: S, dx: 0, dy: 1, opp: N },
    { bit: W, dx: -1, dy: 0, opp: E }
  ];
  var FIRST_DAY = '2026-12-17';

  // ---------- dates ----------
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dayKey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseDay(key) {
    var p = key.split('-').map(Number);
    return new Date(p[0], p[1] - 1, p[2]);
  }
  function addDays(key, n) {
    var d = parseDay(key);
    d.setDate(d.getDate() + n);
    return dayKey(d);
  }
  function isDayKey(s) { return /^\d{4}-\d{2}-\d{2}$/.test(s || ''); }
  function puzzleNumber(key) {
    return Math.round((parseDay(key) - parseDay(FIRST_DAY)) / 86400000) + 1;
  }

  // ---------- seeded random ----------
  function hashString(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---------- tiles ----------
  function rotate(m) { return ((m << 1) | (m >> 3)) & 15; }
  function rotateBy(m, k) { for (var i = 0; i < k; i++) m = rotate(m); return m; }
  // Fewest clockwise quarter turns from mask a to mask b (-1 if impossible).
  function turnsBetween(a, b) {
    for (var k = 0; k < 4; k++) if (rotateBy(a, k) === b) return k;
    return -1;
  }

  // Monday and Tuesday small, weekend big. 5 to 7 tiles wide fits a phone.
  function sizeFor(key) {
    var dow = parseDay(key).getDay(); // 0 = Sunday
    return [7, 5, 5, 6, 6, 6, 7][dow];
  }

  // Build the day's puzzle: a random spanning tree from the spring, then scramble.
  function makePuzzle(key) {
    var n = sizeFor(key);
    var rand = rng(hashString('morning-brook:' + key));
    var total = n * n;
    var sol = new Array(total).fill(0);
    var spring = Math.floor(rand() * total);
    var inTree = new Array(total).fill(false);
    inTree[spring] = true;
    // Randomised Prim: grow from a random frontier edge, which gives many branches.
    var edges = [];
    function pushEdges(i) {
      var x = i % n, y = (i / n) | 0;
      DIRS.forEach(function (d, di) {
        var nx = x + d.dx, ny = y + d.dy;
        if (nx >= 0 && ny >= 0 && nx < n && ny < n) edges.push([i, ny * n + nx, di]);
      });
    }
    pushEdges(spring);
    var count = 1, deferred = [];
    while (count < total) {
      if (!edges.length) { edges = deferred; deferred = []; }
      var k = Math.floor(rand() * edges.length);
      var e = edges[k];
      edges[k] = edges[edges.length - 1];
      edges.pop();
      if (inTree[e[1]]) continue;
      // Avoid four-way crossings: they never need turning and are dull.
      var d = DIRS[e[2]];
      var a = sol[e[0]] | d.bit;
      if (a === 15 && edges.length) { deferred.push(e); continue; }
      sol[e[0]] = a;
      sol[e[1]] |= d.opp;
      inTree[e[1]] = true;
      count++;
      pushEdges(e[1]);
    }
    // Scramble: turn each tile 0-3 times, but make sure most tiles start wrong.
    var start = sol.map(function (m) {
      var k = Math.floor(rand() * 4);
      var r = rotateBy(m, k);
      if (r === m && m !== 5 && m !== 10) r = rotateBy(m, 1 + Math.floor(rand() * 3));
      return r;
    });
    var p = { key: key, n: n, spring: spring, solution: sol, start: start };
    if (isSolved(p, start)) start[spring] = rotate(start[spring]);
    p.par = parFor(p, start);
    return p;
  }

  // Fewest taps from a board to the known solution.
  function parFor(p, tiles) {
    var sum = 0;
    for (var i = 0; i < tiles.length; i++) sum += turnsBetween(tiles[i], p.solution[i]);
    return sum;
  }

  // Which tiles get water from the spring (following open sides that meet).
  function watered(p, tiles) {
    var n = p.n, wet = new Array(tiles.length).fill(false), stack = [p.spring];
    wet[p.spring] = true;
    while (stack.length) {
      var i = stack.pop(), x = i % n, y = (i / n) | 0;
      for (var di = 0; di < 4; di++) {
        var d = DIRS[di];
        if (!(tiles[i] & d.bit)) continue;
        var nx = x + d.dx, ny = y + d.dy;
        if (nx < 0 || ny < 0 || nx >= n || ny >= n) continue;
        var j = ny * n + nx;
        if (!wet[j] && (tiles[j] & d.opp)) { wet[j] = true; stack.push(j); }
      }
    }
    return wet;
  }

  function isSolved(p, tiles) {
    var n = p.n;
    for (var i = 0; i < tiles.length; i++) {
      var x = i % n, y = (i / n) | 0;
      for (var di = 0; di < 4; di++) {
        var d = DIRS[di];
        if (!(tiles[i] & d.bit)) continue;
        var nx = x + d.dx, ny = y + d.dy;
        if (nx < 0 || ny < 0 || nx >= n || ny >= n) return false;
        if (!(tiles[ny * n + nx] & d.opp)) return false;
      }
    }
    return watered(p, tiles).every(Boolean);
  }

  // ---------- results and friends ----------
  // A result: { name, sec, taps }. Lower time wins, fewer taps breaks ties.
  function cleanName(s) {
    return String(s || '').replace(/[^0-9A-Za-zÀ-ÖØ-öø-ÿ ]/g, '').replace(/\s+/g, ' ').trim().slice(0, 12);
  }
  function compare(a, b) { return a.sec - b.sec || a.taps - b.taps || (a.name < b.name ? -1 : 1); }
  function better(a, b) { return compare(a, b) < 0; }

  // Merge results; one per name (case-insensitive), keeping each name's best.
  function merge(list, incoming) {
    var by = {};
    list.concat(incoming).forEach(function (r) {
      var name = cleanName(r && r.name);
      var sec = Math.round(Number(r && r.sec)), taps = Math.round(Number(r && r.taps));
      if (!name || !(sec > 0) || !(taps >= 0) || sec > 86400 || taps > 9999) return;
      var item = { name: name, sec: sec, taps: taps };
      var k = name.toLowerCase();
      if (!by[k] || better(item, by[k])) by[k] = item;
    });
    return Object.keys(by).map(function (k) { return by[k]; }).sort(compare);
  }

  // Link fragment: d=YYYY-MM-DD&r=Name.sec.taps~Name.sec.taps
  function encodeShare(key, results) {
    var r = results.slice(0, 30).map(function (x) {
      return encodeURIComponent(cleanName(x.name)).replace(/\./g, '%2E') + '.' + x.sec + '.' + x.taps;
    }).join('~');
    return 'd=' + key + '&r=' + r;
  }
  // Reads a fragment, a full link, or a whole pasted chat message.
  function decodeShare(text) {
    text = String(text || '');
    var d = /[#&?]d=(\d{4}-\d{2}-\d{2})/.exec(text);
    var r = /[#&?]r=([^\s&#]+)/.exec(text);
    if (!d || !r) return null;
    var results = r[1].split('~').map(function (part) {
      var bits = part.split('.');
      if (bits.length !== 3) return null;
      var name;
      try { name = decodeURIComponent(bits[0]); } catch (e) { return null; }
      return { name: name, sec: Number(bits[1]), taps: Number(bits[2]) };
    }).filter(Boolean);
    return { key: d[1], results: merge([], results) };
  }

  function formatTime(sec) {
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ':' + pad(s);
  }

  // ---------- streaks ----------
  function newSave() {
    return { version: 1, name: '', streak: 0, best: 0, lastDay: '', played: 0, days: {} };
  }
  // days[key] = { mine: result|null, friends: [results], progress: {...} }
  function recordSolve(save, key, result) {
    var day = save.days[key] || (save.days[key] = { mine: null, friends: [] });
    var first = !day.mine;
    if (first || better(result, day.mine)) day.mine = result;
    if (first) {
      save.played++;
      if (save.lastDay === addDays(key, -1)) save.streak++;
      else if (save.lastDay !== key) save.streak = 1;
      save.lastDay = key;
      if (save.streak > save.best) save.best = save.streak;
    }
    return save;
  }
  // A streak is still alive if the last solve was today or yesterday.
  function liveStreak(save, today) {
    return (save.lastDay === today || save.lastDay === addDays(today, -1)) ? save.streak : 0;
  }
  // Keep the save small: drop days older than 60 days.
  function prune(save, today) {
    var cutoff = addDays(today, -60);
    Object.keys(save.days).forEach(function (k) { if (k < cutoff) delete save.days[k]; });
    return save;
  }

  var api = {
    N: N, E: E, S: S, W: W, FIRST_DAY: FIRST_DAY,
    dayKey: dayKey, addDays: addDays, isDayKey: isDayKey, puzzleNumber: puzzleNumber,
    rotate: rotate, turnsBetween: turnsBetween, sizeFor: sizeFor,
    makePuzzle: makePuzzle, parFor: parFor, watered: watered, isSolved: isSolved,
    cleanName: cleanName, compare: compare, merge: merge,
    encodeShare: encodeShare, decodeShare: decodeShare, formatTime: formatTime,
    newSave: newSave, recordSolve: recordSolve, liveStreak: liveStreak, prune: prune
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BrookRules = api;
})(this);
