/*
 * Morning Brook: daily puzzle rules, friend results and streaks.
 *
 * Every day has one puzzle, the same for everyone, made from the date alone.
 * The board is a pond of water lilies, some closed buds, some open. Tapping a
 * lily pad ripples the water: it and its four neighbours flip between bud and
 * bloom. The puzzle is solved when every lily is open. Par is the true fewest
 * taps, worked out by the solver below.
 *
 * Friends compete without a server: a share link carries every result its
 * sender knows for that day, so the group leaderboard grows as the link is
 * passed around a chat.
 *
 * No DOM code here, so the same file runs in the browser and in Node tests.
 */
(function (root) {
  'use strict';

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

  // ---------- the lily board ----------
  // cells[i] = 1 means a closed bud, 0 an open bloom. Tapping a pad wakes or
  // closes it and its four neighbours. Solved when every lily is open.
  function sizeFor(key) {
    var dow = parseDay(key).getDay(); // 0 = Sunday
    return [7, 5, 5, 6, 6, 6, 7][dow];
  }

  function press(n, cells, i) {
    var x = i % n, y = (i / n) | 0;
    cells[i] ^= 1;
    if (x > 0) cells[i - 1] ^= 1;
    if (x < n - 1) cells[i + 1] ^= 1;
    if (y > 0) cells[i - n] ^= 1;
    if (y < n - 1) cells[i + n] ^= 1;
    return cells;
  }

  // Fewest taps that open every lily (-1 if it can't be done). Try every set
  // of taps on the top row, then each row below is forced: tap under each
  // bud that is still closed. At most 2^7 = 128 tries.
  function fewestTaps(n, cells) {
    var best = -1;
    for (var mask = 0; mask < (1 << n); mask++) {
      var c = cells.slice(), taps = 0;
      for (var x = 0; x < n; x++) if (mask & (1 << x)) { press(n, c, x); taps++; }
      for (var y = 1; y < n; y++) {
        for (x = 0; x < n; x++) if (c[(y - 1) * n + x]) { press(n, c, y * n + x); taps++; }
      }
      var ok = true;
      for (x = 0; x < n; x++) if (c[(n - 1) * n + x]) { ok = false; break; }
      if (ok && (best < 0 || taps < best)) best = taps;
    }
    return best;
  }

  // The day's board: start from all open and tap random pads, so it is always
  // solvable. Retry until the shortest answer is long enough to be a puzzle.
  function makePuzzle(key) {
    var n = sizeFor(key);
    var rand = rng(hashString('morning-brook-lilies:' + key));
    var minPar = n + 2, maxPar = n * 2 + 2;
    for (var attempt = 0; ; attempt++) {
      var cells = new Array(n * n).fill(0);
      var k = minPar + Math.floor(rand() * (maxPar - minPar + 1));
      var picked = {};
      for (var t = 0; t < k; t++) {
        var i = Math.floor(rand() * n * n);
        if (picked[i]) { t--; continue; }
        picked[i] = true;
        press(n, cells, i);
      }
      var par = fewestTaps(n, cells);
      if ((par >= minPar && par <= maxPar) || attempt > 200) {
        return { key: key, n: n, start: cells, par: par };
      }
    }
  }

  function isSolved(p, cells) {
    for (var i = 0; i < cells.length; i++) if (cells[i]) return false;
    return true;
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
  // Grace day: a streak survives one missed day, at most once a week.
  function graceGap(a, b) {
    var pa = String(a).split('-').map(Number), pb = String(b).split('-').map(Number);
    return Math.round((Date.UTC(pb[0], pb[1] - 1, pb[2]) - Date.UTC(pa[0], pa[1] - 1, pa[2])) / 86400000);
  }
  function graceOk(last, graceAt, key) {
    return !!last && graceGap(last, key) === 2 && (!graceAt || graceGap(graceAt, key) >= 7);
  }

  // days[key] = { mine: result|null, friends: [results], progress: {...} }
  function recordSolve(save, key, result) {
    var day = save.days[key] || (save.days[key] = { mine: null, friends: [] });
    var first = !day.mine;
    if (first || better(result, day.mine)) day.mine = result;
    if (first) {
      save.played++;
      var grace = graceOk(save.lastDay, save.graceAt, key);
      if (grace) save.graceAt = key;
      if (save.lastDay === addDays(key, -1) || grace) save.streak++;
      else if (save.lastDay !== key) save.streak = 1;
      save.lastDay = key;
      if (save.streak > save.best) save.best = save.streak;
    }
    return save;
  }
  // A streak is still alive if the last solve was today or yesterday.
  function liveStreak(save, today) {
    return (save.lastDay === today || save.lastDay === addDays(today, -1) ||
      graceOk(save.lastDay, save.graceAt, today)) ? save.streak : 0;
  }
  // Keep the save small: drop days older than 60 days.
  function prune(save, today) {
    var cutoff = addDays(today, -60);
    Object.keys(save.days).forEach(function (k) { if (k < cutoff) delete save.days[k]; });
    return save;
  }

  var api = {
    FIRST_DAY: FIRST_DAY,
    dayKey: dayKey, addDays: addDays, isDayKey: isDayKey, puzzleNumber: puzzleNumber,
    sizeFor: sizeFor, press: press, fewestTaps: fewestTaps,
    makePuzzle: makePuzzle, isSolved: isSolved,
    cleanName: cleanName, compare: compare, merge: merge,
    encodeShare: encodeShare, decodeShare: decodeShare, formatTime: formatTime,
    newSave: newSave, recordSolve: recordSolve, liveStreak: liveStreak, graceOk: graceOk, prune: prune
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BrookRules = api;
})(this);
