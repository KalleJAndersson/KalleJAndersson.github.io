/* Flea Market Crates rules. No DOM, so Node tests can run it. */
(function (root) {
  'use strict';
  var START = Date.UTC(2026, 11, 17); // day 1
  var COINS = 4;                      // the last coin gone ends the round
  var EXPERT_COINS = 2;               // on the expert levels
  var EMOJI = ['🍊', '🍐', '🫐', '🍒'];

  // Day number from the player's own calendar date, so the puzzle changes at their midnight.
  function dayNumber(date) {
    var t = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
    return Math.max(1, Math.round((t - START) / 864e5) + 1);
  }

  // day 9 -> '25 Dec'
  function dateLabel(day) { var d = new Date(START + (day - 1) * 864e5); return d.getUTCDate() + ' ' + 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[d.getUTCMonth()]; }

  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(list, rand) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rand() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function parse(raw) {
    return raw.map(function (s, level) {
      var parts = s.split('|');
      return { name: parts[0], words: parts[1].split(','), level: level };
    });
  }

  function build(raw, seed) {
    var groups = parse(raw), all = [];
    groups.forEach(function (g) { all = all.concat(g.words); });
    return { groups: groups, order: shuffle(all, rng(seed)), coins: COINS };
  }
  function puzzleFor(day, list) {
    var p = build(list[(day - 1) % list.length], day * 7919 + 17);
    p.day = day;
    return p;
  }
  // i counts from 0; the expert levels come after the ordinary ones.
  function levelFor(i, puzzles) {
    var n = puzzles.levels.length, p = build(i < n ? puzzles.levels[i] : puzzles.extra[i - n], (i + 1) * 104729 + 5);
    if (i >= n) p.coins = EXPERT_COINS;
    return p;
  }
  // Perfect gives three stars, one wrong crate two, more than that one.
  function starsFor(mistakes) { return mistakes === 0 ? 3 : mistakes === 1 ? 2 : 1; }

  // A saved, unfinished day only fits if its words are still on the table
  // (the puzzles were in Swedish until 24 Dec 2026).
  function fits(p, st) {
    return !!st && st.day === p.day && (st.done || st.order.every(function (w) { return groupOf(p, w) >= 0; }));
  }

  function groupOf(p, word) {
    for (var i = 0; i < p.groups.length; i++) if (p.groups[i].words.indexOf(word) >= 0) return i;
    return -1;
  }

  function newState(p) {
    return { day: p.day, order: p.order.slice(), found: [], guesses: [], tried: [], mistakes: 0, done: false, won: false };
  }

  // words: the four picked words. Returns what happened, and changes st.
  function guess(p, st, words) {
    if (st.done) return { error: 'done' };
    if (!words || words.length !== 4) return { error: 'count' };
    var key = words.slice().sort().join(',');
    if (st.tried.indexOf(key) >= 0) return { repeat: true };
    st.tried.push(key);
    var groups = words.map(function (w) { return groupOf(p, w); });
    st.guesses.push(groups.map(function (g) { return p.groups[g].level; }));
    var counts = {}, best = 0;
    groups.forEach(function (g) { counts[g] = (counts[g] || 0) + 1; best = Math.max(best, counts[g]); });
    if (best === 4) {
      var gi = groups[0];
      st.found.push(gi);
      st.order = st.order.filter(function (w) { return words.indexOf(w) < 0; });
      if (st.found.length === 4) { st.done = true; st.won = true; }
      return { correct: gi };
    }
    st.mistakes++;
    if (st.mistakes >= p.coins) st.done = true;
    return { wrong: true, oneAway: best === 3, lost: st.done };
  }

  function shareText(st, streak) {
    var lines = ['Flea Market Crates ' + dateLabel(st.day) + ' ' + (st.won ? '🧺 ' + (COINS - st.mistakes) + '/' + COINS + ' coins left' : '🪙 out of coins')];
    st.guesses.forEach(function (g) { lines.push(g.map(function (l) { return EMOJI[l]; }).join('')); });
    if (streak > 0) lines.push('🔥 ' + streak + (streak === 1 ? ' day' : ' days') + ' in a row');
    return lines.join('\n');
  }

  function newStats() { return { played: 0, won: 0, streak: 0, best: 0, lastDay: 0, lastWonDay: 0, mistakes: [0, 0, 0, 0] }; }

  // Grace day: a streak survives one missed day, at most once a week.
  function graceOk(last, graceAt, day) { return !!last && day - last === 2 && (!graceAt || day - graceAt >= 7); }

  // Call once when a day's puzzle ends. A streak is days in a row solved.
  function finish(stats, day, won, mistakes) {
    if (stats.lastDay === day) return stats;
    stats.played++;
    stats.lastDay = day;
    if (won) {
      stats.won++;
      var grace = stats.streak > 0 && graceOk(stats.lastWonDay, stats.graceAt, day);
      if (grace) stats.graceAt = day;
      stats.streak = stats.lastWonDay === day - 1 || grace ? stats.streak + 1 : 1;
      stats.lastWonDay = day;
      stats.best = Math.max(stats.best, stats.streak);
      stats.mistakes[Math.min(3, mistakes)]++;
    } else {
      stats.streak = 0;
    }
    return stats;
  }

  // The streak to show today: it is broken once a whole day passes unsolved.
  function currentStreak(stats, today) {
    return stats.lastWonDay >= today - 1 || graceOk(stats.lastWonDay, stats.graceAt, today) ? stats.streak : 0;
  }

  var api = { START: START, COINS: COINS, EXPERT_COINS: EXPERT_COINS, EMOJI: EMOJI, levelFor: levelFor, starsFor: starsFor, fits: fits, dayNumber: dayNumber, dateLabel: dateLabel, parse: parse, puzzleFor: puzzleFor,
    groupOf: groupOf, newState: newState, guess: guess, shareText: shareText, newStats: newStats,
    finish: finish, currentStreak: currentStreak, graceOk: graceOk, shuffle: shuffle, rng: rng };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.LoppisRules = api;
})(this);
