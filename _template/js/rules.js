/* Game rules with no DOM, so Node can test them (node <folder>/tests/rules.test.js).
 *
 * TEMPLATE: this is a tiny demo game ("tap the glowing tile before it fades")
 * that only shows where things go. Replace it with your game's real rules, and
 * keep this file free of document/window so tests and balance bots can run it.
 *
 * Everything random comes from rng(seed), so the daily run (same seed for
 * everyone, from shared/daily.js) gives every player the same game.
 */
(function (root) {
  'use strict';

  var SIZE = 4;          // 4 x 4 tiles
  var TIME = 20;         // seconds a run lasts
  var LIT_FOR = 1.6;     // seconds a tile stays lit, shrinks as you score

  // Small fast seeded random numbers (mulberry32). Same seed = same numbers.
  function rng(seed) {
    var a = seed >>> 0 || 1;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function newRun(seed) {
    var r = { rand: rng(seed), t: 0, score: 0, hits: 0, misses: 0, combo: 0, bestCombo: 0, lit: -1, litAt: 0, over: false };
    light(r);
    return r;
  }
  function light(r) {
    var next;
    do { next = Math.floor(r.rand() * SIZE * SIZE); } while (next === r.lit);
    r.lit = next; r.litAt = r.t;
  }
  function litFor(r) { return Math.max(0.6, LIT_FOR - r.hits * 0.03); }

  // Move the clock on by dt seconds. A tile that fades unhit breaks the combo.
  function tick(r, dt) {
    if (r.over) return r;
    r.t = Math.min(TIME, r.t + dt);
    if (r.t - r.litAt >= litFor(r)) { r.combo = 0; light(r); }
    if (r.t >= TIME) r.over = true;
    return r;
  }

  // The player tapped tile i. Returns the points won (0 for a miss).
  function tap(r, i) {
    if (r.over) return 0;
    if (i !== r.lit) { r.misses++; r.combo = 0; return 0; }
    var fast = Math.max(0, 1 - (r.t - r.litAt) / litFor(r));
    r.combo++; r.hits++;
    r.bestCombo = Math.max(r.bestCombo, r.combo);
    var pts = Math.round((50 + 50 * fast) * (1 + Math.min(r.combo, 10) / 10));
    r.score += pts;
    light(r);
    return pts;
  }

  // Badges: small goals that suit every age. test(run, save) sees the finished
  // run and the save after it was counted.
  var BADGES = [
    { id: 'first', icon: '🌱', name: 'First run', test: function (r, s) { return s.plays >= 1; } },
    { id: 'combo5', icon: '🔥', name: '5 in a row', test: function (r) { return r.bestCombo >= 5; } },
    { id: 'clean', icon: '✨', name: 'No misses', test: function (r) { return r.over && r.misses === 0 && r.hits >= 5; } },
    { id: 'k2', icon: '🏅', name: '2,000 points', test: function (r) { return r.score >= 2000; } },
    { id: 'regular', icon: '📅', name: 'Played 5 times', test: function (r, s) { return s.plays >= 5; } }
  ];

  function freshSave() { return { best: 0, plays: 0, badges: [] }; }

  // Count a finished run in the save. Returns the badges won just now.
  function finishRun(save, r) {
    save.plays++;
    save.best = Math.max(save.best, r.score);
    var won = [];
    BADGES.forEach(function (b) {
      if (save.badges.indexOf(b.id) < 0 && b.test(r, save)) { save.badges.push(b.id); won.push(b); }
    });
    return won;
  }

  var api = { SIZE: SIZE, TIME: TIME, BADGES: BADGES, rng: rng, newRun: newRun, tick: tick, tap: tap,
    litFor: litFor, freshSave: freshSave, finishRun: finishRun };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Rules = api;
})(this);
