/* node sofasogood/tests/rules.test.js   (SHOW=1 prints how often a thoughtful player wins, and how long games are) */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function rng(a) { return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function think(g, how, r) { var th = R.thinker(g, how, r), n = 0; while (!th.done) { th.next(); assert.ok(n++ < 50); } return th.best; }

test('a hop goes to a neighbour, then you push one', function () {
  var g = R.newGame(['Aoo', 'ooo', 'ooB'], 0);
  assert.ok(!R.hop(g, 0) && !R.hop(g, 1), 'not on the other one, not too far');
  assert.ok(R.hop(g, 5)); assert.strictEqual(g.phase, 'push');
  assert.ok(!R.push(g, 0) && !R.push(g, 5), 'nobody is pushed'); assert.ok(R.push(g, 1)); assert.strictEqual(g.turn, 1); assert.strictEqual(g.t[1], 0);
});
test('an armchair holds one extra time, a trampoline jumps over lava', function () {
  var g = R.newGame(['A.o', 'o.o', 'SoB'], 0); assert.ok(R.hop(g, 7) && R.push(g, 6)); assert.strictEqual(g.t[6], 1);
  g = R.newGame(['Aoo.T', 'ooo.o'], 0); g.at[0] = 4; assert.ok(R.hops(g, 0).indexOf(2) >= 0);
});
test('books fall over when you hop off them, a stone table cannot be pushed', function () {
  var g = R.newGame(['Aoo', 'oWo', 'o#B'], 0); assert.ok(R.hop(g, 4) && !R.push(g, 7) && R.pushes(g).indexOf(7) < 0 && R.push(g, 8)); assert.strictEqual(g.t[4], 4);
  R.hop(g, 1); R.push(g, 0); R.hop(g, 5); assert.strictEqual(g.t[4], 0, 'the books are gone'); assert.strictEqual(g.phase, 'push');
  g = R.newGame(['A.B', '#.o'], 1); g.t[0] = 5; g.at[1] = 0; assert.ok(R.hop(g, 3)); assert.strictEqual(g.phase, 'push');
});
test('no two stone tables touch, so nobody can walk on them for ever', function () {
  R.LEVELS.forEach(function (L) { var g = R.newGame(L.map, 0); g.t.forEach(function (t, i) { if (t !== 5) return; g.t.forEach(function (u, j) { if (u === 5 && j !== i) assert.ok(Math.max(Math.abs(i % g.w - j % g.w), Math.abs((i / g.w | 0) - (j / g.w | 0))) > 1, L.name); }); }); });
});
test('nowhere to hop: the other one wins', function () {
  var g = R.newGame(['A.o', 'o.o', '..B'], 0); R.hop(g, 5); assert.strictEqual(R.hops(g, 0).length, 2); R.push(g, 3); assert.strictEqual(g.phase, 'over'); assert.strictEqual(g.winner, 0);
});
test('every board is fair to look at: both stand on a cushion and can reach each other', function () {
  R.LEVELS.forEach(function (L) { var w = L.map[0].length; L.map.forEach(function (r) { assert.strictEqual(r.length, w, L.name); }); var g = R.newGame(L.map, 0); assert.ok(g.at[0] >= 0 && g.at[1] >= 0 && R.hops(g, 0).length >= 3 && R.hops(g, 1).length >= 3 && R.reach(g, 0) > 15, L.name); });
});
test('games end, and later opponents are harder', function () {
  var you = { skill: 0.85 }, N = process.env.SHOW ? 40 : 10, slow = 0, rate = R.LEVELS.map(function (L, i) {
    var won = 0, len = 0, st = [0, 0, 0, 0];
    for (var s = 0; s < N; s++) {
      var g = R.newGame(L.map, 0), r = rng(s * 77 + i);
      while (g.phase !== 'over') { var t = Date.now(), m = think(g, g.turn ? L : you, r); slow = Math.max(slow, Date.now() - t); assert.ok(R.hop(g, m.hop)); if (g.phase === 'push' && m.push >= 0) assert.ok(R.push(g, m.push)); }
      if (g.winner === 0) { won++; st[R.stars(g)]++; } len += g.moves;
    }
    if (process.env.SHOW) console.log(L.name, 'player wins', Math.round(won / N * 100) + '%', 'moves', Math.round(len / N), 'stars', st.slice(1).join('/'));
    return won / N;
  });
  if (process.env.SHOW) console.log('slowest thought', slow, 'ms');
  assert.ok(rate[0] > 0.8 && rate[0] + rate[1] > rate[10] + rate[11]);
  var part = function (a, b) { return rate.slice(a, b).reduce(function (x, y) { return x + y; }, 0); };
  assert.ok(part(0, 6) > part(18, 24), 'the last rooms are harder than the first'); rate.slice(0, -1).forEach(function (x, i) { assert.ok(x > 0, R.LEVELS[i].name + ' cannot be won'); });
});
console.log(passed + ' tests passed');
