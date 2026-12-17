/*
 * Squeaky Peek Party: rules with no DOM (Node tests: tests/party.test.js).
 * One player cleans the window on their phone, it shows on the big screen, and
 * everyone else guesses who lives there on their own phone.
 */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.PeekParty = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var MAX_PLAYERS = 8, LIMIT = 35, COUNTDOWN = 3;
  var GUESS_BASE = 500, GUESS_SPEED = 500;           // right guess: 500 + up to 500 for speed
  var CLEAN_PER_RIGHT = 150, CLEAN_PER_SPARE = 40;   // cleaner: per right guesser, more if they guessed early

  function makeRng(seed) {
    var s = (seed >>> 0) || 1;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function guessPoints(secs, limit) {
    return GUESS_BASE + Math.round(GUESS_SPEED * Math.max(0, 1 - secs / (limit || LIMIT)));
  }

  // guesses: { pid: { card, secs, used } } (used = swipes the cleaner had used when they guessed)
  function scoreRound(r) {
    var out = { guess: {}, clean: 0, right: [], wrong: [], missed: [] };
    r.guessers.forEach(function (pid) {
      var g = r.guesses[pid];
      if (!g) { out.missed.push(pid); out.guess[pid] = 0; return; }
      if (g.card === r.answer) {
        out.right.push(pid);
        out.guess[pid] = guessPoints(g.secs, r.limit);
        out.clean += CLEAN_PER_RIGHT + CLEAN_PER_SPARE * Math.max(0, r.strokes - g.used);
      } else { out.wrong.push(pid); out.guess[pid] = 0; }
    });
    return out;
  }

  function turnOrder(pids, laps, seed) {
    var rng = makeRng(seed), order = [];
    for (var l = 0; l < laps; l++) {
      var lap = pids.slice();
      for (var i = lap.length - 1; i > 0; i--) { var j = Math.floor(rng() * (i + 1)), t = lap[i]; lap[i] = lap[j]; lap[j] = t; }
      if (order.length && lap[0] === order[order.length - 1] && lap.length > 1) { var s = lap[0]; lap[0] = lap[1]; lap[1] = s; }
      order = order.concat(lap);
    }
    return order;
  }

  // players: [{ pid, name, guess, clean, right }] -> sorted list + award winners
  function standings(players) {
    var list = players.map(function (p) {
      var o = {}; for (var k in p) o[k] = p[k];
      o.total = (p.guess || 0) + (p.clean || 0);
      return o;
    });
    list.sort(function (a, b) { return b.total - a.total || b.guess - a.guess; });
    function top(key) {
      var best = null;
      list.forEach(function (p) { if (p[key] > 0 && (!best || p[key] > best[key])) best = p; });
      return best ? best.pid : null;
    }
    return { list: list, sharpest: top('guess'), cleaner: top('clean') };
  }

  var CODE_LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ';
  function roomCode(rng) {
    rng = rng || Math.random;
    var c = '';
    for (var i = 0; i < 4; i++) c += CODE_LETTERS[Math.floor(rng() * CODE_LETTERS.length)];
    return c;
  }
  function cleanCode(s) { return String(s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); }
  function cleanName(s) { return String(s || '').replace(/[^0-9A-Za-zÀ-ÖØ-öø-ÿ ]/g, '').replace(/\s+/g, ' ').trim().slice(0, 12); }
  // A swipe message from the cleaner: numbers inside the glass, or null.
  function cleanSeg(a) {
    if (!a || a.length !== 4) return null;
    var out = [];
    for (var i = 0; i < 4; i++) {
      var v = +a[i];
      if (!isFinite(v)) return null;
      out.push(Math.max(-0.2, Math.min(1.6, v)));
    }
    return out;
  }

  return {
    MAX_PLAYERS: MAX_PLAYERS, LIMIT: LIMIT, COUNTDOWN: COUNTDOWN,
    GUESS_BASE: GUESS_BASE, CLEAN_PER_RIGHT: CLEAN_PER_RIGHT, CLEAN_PER_SPARE: CLEAN_PER_SPARE,
    guessPoints: guessPoints, scoreRound: scoreRound, turnOrder: turnOrder, standings: standings,
    roomCode: roomCode, cleanCode: cleanCode, cleanName: cleanName, cleanSeg: cleanSeg
  };
});
