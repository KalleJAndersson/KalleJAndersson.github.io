/* Kör: node udda-ut/tests/rules.test.js  (inga beroenden) */
'use strict';
var assert = require('assert');
var UU = require('../js/rules.js');
var SETS = require('../js/sets.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

function game(n, mode) {
  return UU.newGame({ names: ['Anna', 'Bo', 'Cia', 'Dan', 'Eva'].slice(0, n), sets: SETS, rounds: 5, seed: 7, mode: mode });
}

test('every set has four items with emoji, name and reason', function () {
  assert(SETS.length >= 30);
  SETS.forEach(function (s) {
    assert(s.theme);
    assert.strictEqual(s.items.length, 4, s.theme);
    s.items.forEach(function (it) { assert(it.e && it.n && it.why, s.theme + ' ' + it.n); });
  });
});

test('names are trimmed, deduplicated and capped', function () {
  assert.deepStrictEqual(UU.cleanNames([' Anna ', 'anna', '', 'Bo']), ['Anna', 'Bo']);
  var many = []; for (var i = 0; i < 20; i++) many.push('P' + i);
  assert.strictEqual(UU.cleanNames(many).length, UU.MAX_PLAYERS);
});

test('pass mode needs two players, hands mode needs none', function () {
  assert.throws(function () { game(1); });
  assert.doesNotThrow(function () { UU.newGame({ names: [], sets: SETS, mode: 'hands' }); });
});

test('deck has no repeats and is reproducible from a seed', function () {
  var a = game(3), b = game(3);
  assert.deepStrictEqual(a.deck, b.deck);
  assert.strictEqual(new Set(a.deck).size, a.deck.length);
  a.orders.forEach(function (o) { assert.deepStrictEqual(o.slice().sort(), [0, 1, 2, 3]); });
});

test('majority voters score, minority does not', function () {
  var g = game(4);
  UU.castVote(g, 0, 2); UU.castVote(g, 1, 2); UU.castVote(g, 2, 2); UU.castVote(g, 3, 0);
  var r = UU.reveal(g);
  assert.deepStrictEqual(r.counts, [1, 0, 3, 0]);
  assert.deepStrictEqual(r.leaders, [2]);
  assert.deepStrictEqual(g.players.map(function (p) { return p.score; }), [1, 1, 1, 0]);
  var d = UU.discussion(g, UU.currentSet(g, SETS), function () { return 0; });
  assert.strictEqual(d.kind, 'lonely');
  assert.strictEqual(d.player, 3);
});

test('tie gives points to everyone on a leading item, revote takes them back', function () {
  var g = game(4);
  UU.castVote(g, 0, 1); UU.castVote(g, 1, 1); UU.castVote(g, 2, 3); UU.castVote(g, 3, 3);
  var r = UU.reveal(g);
  assert.deepStrictEqual(r.leaders, [1, 3]);
  assert.strictEqual(UU.discussion(g, UU.currentSet(g, SETS)).kind, 'tie');
  assert.deepStrictEqual(g.players.map(function (p) { return p.score; }), [1, 1, 1, 1]);
  UU.revote(g);
  assert.deepStrictEqual(g.players.map(function (p) { return p.score; }), [0, 0, 0, 0]);
  assert.deepStrictEqual(g.votes, {});
});

test('unanimous vote asks for a different reason', function () {
  var g = game(3);
  [0, 1, 2].forEach(function (p) { UU.castVote(g, p, 0); });
  UU.reveal(g);
  assert.strictEqual(UU.discussion(g, UU.currentSet(g, SETS)).kind, 'unanimous');
});

test('bonus point moves between players and can be removed', function () {
  var g = game(3);
  UU.castVote(g, 0, 0); UU.castVote(g, 1, 1); UU.castVote(g, 2, 1);
  UU.reveal(g);
  UU.giveBonus(g, 0);
  assert.strictEqual(g.players[0].score, 1);
  UU.giveBonus(g, 2);
  assert.strictEqual(g.players[0].score, 0);
  assert.strictEqual(g.players[2].score, 2);
  UU.giveBonus(g, 2);
  assert.strictEqual(g.players[2].score, 1);
  assert.strictEqual(g.result.bonus, null);
});

test('hands mode counts without per-player points', function () {
  var g = UU.newGame({ names: ['Anna', 'Bo'], sets: SETS, mode: 'hands', seed: 1 });
  UU.setCount(g, 0, 4); UU.setCount(g, 3, 2); UU.setCount(g, 1, -3);
  var r = UU.reveal(g);
  assert.deepStrictEqual(r.counts, [4, 0, 0, 2]);
  assert.deepStrictEqual(r.leaders, [0]);
  assert.deepStrictEqual(r.scored, []);
});

test('a full game ends after the chosen number of rounds', function () {
  var g = game(5);
  var rand = UU.rng(3);
  while (!UU.isOver(g)) {
    for (var p = 0; p < 5; p++) UU.castVote(g, p, Math.floor(rand() * 4));
    UU.reveal(g);
    UU.discussion(g, UU.currentSet(g, SETS), rand);
    UU.nextRound(g);
  }
  assert.strictEqual(g.history.length, 5);
  var s = UU.standings(g);
  for (var i = 1; i < s.length; i++) assert(s[i - 1].score >= s[i].score);
});

console.log(passed + ' tests passed');
