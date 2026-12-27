// What counts as a personal record, and what it says. Run with: node shared/tests/record.test.js
var assert = require('assert');
var R = require('../record.js'), L = require('../leaderboard.js'), G = L.READERS;
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function total(rows) { return L.starScore(rows.map(function (r) { return { stars: r[0], secs: r[1] }; })); }
function say(game, from, to, r, sv) { var w = R.what(G[game], from, to, r); return w && R.words(G[game], w, sv); }

test('a game that goes by its best round', function () {
  assert.strictEqual(say('cattower', 1240, 1380, { score: 1380 }), '1,240 → 1,380 points');
  assert.strictEqual(say('cattower', 12340, 12380, { score: 12380 }, true).replace(/\s/g, ' '), '12 340 → 12 380 poäng', 'big ones in full, or both look the same');
  assert.strictEqual(say('cattower', 0, 1380, { score: 1380 }), null, 'the first score beats nothing');
  assert.strictEqual(say('cattower', 1240, 1380, { score: 90 }), null, 'the best came from somewhere else, such as another phone');
  assert.strictEqual(say('cattower', 1240, 1380, null), null, 'no round is over');
});

test('stars and times: only a level that was won before', function () {
  var had = total([[3, 20], [2, 30]]);
  assert.strictEqual(say('quilt', had, total([[3, 20], [2, 30], [3, 12]]), { level: 2, stars: 3, secs: 12 }), null, 'a new level');
  assert.strictEqual(say('quilt', had, total([[3, 20], [3, 41]]), { level: 1, stars: 3, secs: 41 }), '+1 ⭐ on this level');
  assert.strictEqual(say('quilt', had, total([[3, 16.8], [2, 30]]), { level: 0, stars: 3, secs: 16.8 }), '3.2 s faster on this level');
  assert.strictEqual(say('quilt', had, total([[3, 16.8], [2, 30]]), { level: 0, stars: 3, secs: 16.8 }, true), '3.2 s snabbare på den här banan');
  assert.strictEqual(say('drawbridge', had, total([[3, 16.8], [2, 30]]), { level: 0, stars: 3, secs: 16.8 }), '3.2 s less waiting on this level');
  assert.strictEqual(say('quilt', total([[3, 0]]), total([[3, 21]]), { level: 0, stars: 3, secs: 21 }), null, 'it had no time before');
  assert.strictEqual(say('quilt', 5, had, { level: 0, stars: 3, secs: 20 }), null, 'stars saved in the old way');
});

test('levels with points, or stars without a time', function () {
  assert.strictEqual(say('puttitthere', 5000, 5120, { level: 3, points: 900 }), '+120 points on this level');
  assert.strictEqual(say('puttitthere', 5000, 5900, { level: 4, points: 900 }), null, 'a new level');
  assert.strictEqual(say('fossiljakt', 10, 12, { level: 'x', stars: 3 }), '+2 ⭐ on this level');
  assert.strictEqual(say('fossiljakt', 10, 13, { level: 'y', stars: 3 }), null);
});

test('a faster finish, and scores that only grow', function () {
  assert.strictEqual(say('hanoi', L.RACE_BASE - 7200, L.RACE_BASE - 6000, null), '02:00:00 → 01:40:00');
  assert.strictEqual(say('croft', 100, 200, { score: 200 }), null);
});

test('every game with a board has words for its records', function () {
  Object.keys(G).forEach(function (f) { if (!G[f].grow) assert.ok(!/undefined|NaN/.test(R.words(G[f], { from: 3000100, to: 3000200 })), f); });
});
console.log(passed + ' tests passed');
