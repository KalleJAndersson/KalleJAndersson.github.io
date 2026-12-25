/* Kör: node udda-ut/tests/party.test.js  (inga beroenden) */
'use strict';
var assert = require('assert');
var UP = require('../js/party-rules.js');
var SETS = require('../js/sets.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

var P = ['a', 'b', 'c', 'd', 'e'];

test('room codes and names are cleaned', function () {
  assert.strictEqual(UP.roomCode(UP.makeRng(1)).length, 4);
  assert.strictEqual(UP.cleanCode(' ab-c d9e'), 'ABCD');
  assert.strictEqual(UP.cleanName('  <Åsa>  Bo  '), 'Åsa Bo');
  assert.strictEqual(UP.cleanAvatar('💣', 1), UP.AVATARS[1]);
  assert.strictEqual(UP.cleanAvatar('🐼', 0), '🐼');
});

test('mix draws random modes, never the same twice in a row, and uses them all', function () {
  var seen = {}, rand = UP.makeRng(9), prev = null;
  for (var r = 0; r < 200; r++) { var m = UP.modeFor('mix', r, rand, prev); assert.notStrictEqual(m, prev); seen[m] = true; prev = m; }
  assert.deepStrictEqual(Object.keys(seen).sort(), UP.MIX_ORDER.slice().sort());
  assert.strictEqual(UP.MIX_ORDER.indexOf('agree'), -1);   // Enas! is out of the game (Kalle, 20 Dec)
  var a = UP.plan({ sets: SETS, rounds: 10, mode: 'mix', pids: P, seed: 1 }).map(function (r) { return r.mode; }).join();
  var b = UP.plan({ sets: SETS, rounds: 10, mode: 'mix', pids: P, seed: 2 }).map(function (r) { return r.mode; }).join();
  assert.notStrictEqual(a, b);
  assert.strictEqual(UP.modeFor('lone', 3), 'lone');
  assert.strictEqual(UP.modeFor('nonsense', 0), 'flock');
});

test('plan picks distinct sets and rotates judges fairly', function () {
  var plan = UP.plan({ sets: SETS, rounds: 12, mode: 'judge', pids: ['a', 'b', 'c'], seed: 5 });
  assert.strictEqual(plan.length, 12);
  var sets = plan.map(function (r) { return r.set; });
  assert.strictEqual(new Set(sets).size, 12);
  var count = {};
  plan.forEach(function (r) { count[r.judge] = (count[r.judge] || 0) + 1; assert.deepStrictEqual(r.order.slice().sort(), [0, 1, 2, 3]); });
  assert.deepStrictEqual(Object.keys(count).sort(), ['a', 'b', 'c']);
  Object.keys(count).forEach(function (k) { assert.strictEqual(count[k], 4); });
  var mixed = UP.plan({ sets: SETS, rounds: 30, mode: 'mix', pids: P, seed: 1 });
  mixed.forEach(function (r) {
    assert.strictEqual(!!r.judge, r.mode === 'judge');
    assert.strictEqual(r.clue != null, r.mode === 'clue');
    assert.strictEqual(r.egg != null, r.mode === 'egg');
  });
});

test('clue: right item scores with speed, the reveal points at it', function () {
  var r = UP.scoreRound({ mode: 'clue', clue: 2, players: P, votes: { a: 2, b: 2, c: 1 }, times: { a: 0, b: 20 } });
  assert.strictEqual(r.out, 2); assert.strictEqual(r.spot, 2);
  assert.deepStrictEqual(r.match, ['a', 'b']);
  assert.strictEqual(r.points.a, UP.BASE + UP.SPEED);
  assert.strictEqual(r.points.b, UP.BASE);
  assert.strictEqual(r.points.c, 0);
  assert.ok(/Ledtråden/.test(UP.talkPrompt(r, {}, [{ n: 'A' }, { n: 'B' }, { n: 'C' }, { n: 'D' }], UP.makeRng(1))));
});

test('egg: finders share the egg, a lone finder gets more', function () {
  var r = UP.scoreRound({ mode: 'egg', egg: 1, players: P, votes: { a: 1, b: 1, c: 0 } });
  assert.strictEqual(r.points.a, UP.EGG); assert.strictEqual(r.points.c, 0);
  var r2 = UP.scoreRound({ mode: 'egg', egg: 3, players: P, votes: { a: 3, b: 1 } });
  assert.strictEqual(r2.points.a, UP.EGG_ALONE);
});

test('every set has a clue for each item', function () {
  SETS.forEach(function (s) { s.items.forEach(function (it) { assert.ok(it.why && it.why.length > 3, s.theme + ' ' + it.n); }); });
});

test('owners spread items evenly', function () {
  var o = UP.assignOwners(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'], UP.makeRng(3));
  var per = [0, 0, 0, 0];
  Object.keys(o).forEach(function (k) { per[o[k]]++; });
  assert.deepStrictEqual(per, [2, 2, 2, 2]);
});

test('flock: majority scores, faster scores more', function () {
  var r = UP.scoreRound({ mode: 'flock', players: P, votes: { a: 0, b: 0, c: 0, d: 1, e: 2 }, times: { a: 0, b: 10, c: 20, d: 1, e: 1 } });
  assert.strictEqual(r.out, 0);
  assert.deepStrictEqual(r.match, ['a', 'b', 'c']);
  assert.strictEqual(r.points.a, UP.BASE + UP.SPEED);
  assert.strictEqual(r.points.b, UP.BASE + UP.SPEED / 2);
  assert.strictEqual(r.points.c, UP.BASE);
  assert.strictEqual(r.points.d, 0);
  assert.strictEqual(r.points.e, 0);
});

test('flock: a tie scores both leading groups and nobody goes out', function () {
  var r = UP.scoreRound({ mode: 'flock', players: P, votes: { a: 0, b: 0, c: 1, d: 1, e: 3 }, times: {} });
  assert.strictEqual(r.out, null);
  assert.deepStrictEqual(r.match, ['a', 'b', 'c', 'd']);
  assert.strictEqual(r.points.e, 0);
});

test('judge: guessers who match the judge score, judge gets points per match', function () {
  var r = UP.scoreRound({ mode: 'judge', judge: 'a', players: P, votes: { a: 2, b: 2, c: 2, d: 0, e: 1 }, times: { b: 0, c: 0 } });
  assert.strictEqual(r.judgePick, 2);
  assert.strictEqual(r.out, 2);
  assert.deepStrictEqual(r.match, ['b', 'c']);
  assert.strictEqual(r.points.b, UP.BASE + UP.SPEED);
  assert.strictEqual(r.points.a, 2 * UP.JUDGE_PER);
  assert.deepStrictEqual(r.counts, [1, 1, 2, 0]);   // domarens röst räknas inte i staplarna
  assert.strictEqual(r.voters[2].indexOf('a'), -1);
});

test('judge: too obvious (everyone matched) gives the judge only a little', function () {
  var r = UP.scoreRound({ mode: 'judge', judge: 'a', players: ['a', 'b', 'c'], votes: { a: 1, b: 1, c: 1 } });
  assert.strictEqual(r.points.a, UP.JUDGE_PER);
  var none = UP.scoreRound({ mode: 'judge', judge: 'a', players: ['a', 'b'], votes: { b: 1 } });
  assert.strictEqual(none.judgePick, null);
  assert.strictEqual(none.points.b, 0);
});

test('lone: only players alone on their pick score', function () {
  var r = UP.scoreRound({ mode: 'lone', players: P, votes: { a: 0, b: 0, c: 1, d: 2, e: 2 } });
  assert.deepStrictEqual(r.alone, ['c']);
  assert.strictEqual(r.points.c, UP.LONE_ALONE);
  assert.strictEqual(r.points.a + r.points.b + r.points.d + r.points.e, 0);
  var small = UP.scoreRound({ mode: 'lone', players: P, votes: { a: 0, b: 0, c: 0, d: 1, e: 1 } });
  assert.deepStrictEqual(small.match, ['d', 'e']);
  assert.strictEqual(small.points.d, UP.LONE_SMALL);
  var same = UP.scoreRound({ mode: 'lone', players: ['a', 'b'], votes: { a: 3, b: 3 } });
  assert.strictEqual(same.points.a + same.points.b, 0);
});

test('agree: only a unanimous vote by everyone scores, kept owners get extra', function () {
  var owners = { a: 0, b: 1, c: 2, d: 3 };
  var ok = UP.scoreRound({ mode: 'agree', players: ['a', 'b', 'c', 'd'], owners: owners, votes: { a: 3, b: 3, c: 3, d: 3 } });
  assert.ok(ok.team);
  assert.strictEqual(ok.out, 3);
  assert.strictEqual(ok.points.a, UP.AGREE_ALL + UP.AGREE_KEEP);
  assert.strictEqual(ok.points.d, UP.AGREE_ALL);   // d:s sak åkte ut
  var split = UP.scoreRound({ mode: 'agree', players: ['a', 'b', 'c', 'd'], owners: owners, votes: { a: 3, b: 3, c: 3, d: 2 } });
  assert.ok(!split.team);
  assert.strictEqual(split.points.a, 0);
  var missing = UP.scoreRound({ mode: 'agree', players: ['a', 'b', 'c'], owners: owners, votes: { a: 1, b: 1 } });
  assert.ok(!missing.team, 'someone who did not vote breaks the agreement');
});

test('talk prompts mention names and items', function () {
  var items = SETS[0].items;
  var r = UP.scoreRound({ mode: 'lone', players: P, votes: { a: 0, b: 0, c: 1 } });
  assert.ok(/Cia/.test(UP.talkPrompt(r, { c: 'Cia' }, items, function () { return 0; })));
  var j = UP.scoreRound({ mode: 'judge', judge: 'a', players: P, votes: { a: 2, b: 1 } });
  assert.ok(UP.talkPrompt(j, {}, items).indexOf(items[2].n) >= 0);
  var none = UP.scoreRound({ mode: 'flock', players: P, votes: {} });
  assert.ok(/Ingen/.test(UP.talkPrompt(none, {}, items)));
});

test('standings sort by score and hand out awards', function () {
  var st = UP.standings([
    { pid: 'a', name: 'A', score: 900, flock: 3, alone: 0, read: 0, bonus: 0, fast: [2, 3] },
    { pid: 'b', name: 'B', score: 1500, flock: 1, alone: 2, read: 1, bonus: 1, fast: [5, 6] },
    { pid: 'c', name: 'C', score: 100, flock: 0, alone: 0, read: 0, bonus: 0, fast: [1] }
  ]);
  assert.deepStrictEqual(st.list.map(function (p) { return p.pid; }), ['b', 'a', 'c']);
  assert.strictEqual(st.awards.flock, 'a');
  assert.strictEqual(st.awards.lone, 'b');
  assert.strictEqual(st.awards.mind, 'b');
  assert.strictEqual(st.awards.talk, 'b');
  assert.strictEqual(st.awards.fast, 'a');   // c svarade för få gånger
});

test('a whole simulated mix party stays consistent', function () {
  var rand = UP.makeRng(42);
  var pids = ['a', 'b', 'c', 'd'];
  var plan = UP.plan({ sets: SETS, rounds: 12, mode: 'mix', pids: pids, seed: 9 });
  var score = { a: 0, b: 0, c: 0, d: 0 };
  plan.forEach(function (r) {
    var votes = {}, times = {};
    pids.forEach(function (p) { votes[p] = Math.floor(rand() * 4); times[p] = rand() * 20; });
    var res = UP.scoreRound({ mode: r.mode, judge: r.judge, votes: votes, times: times, owners: UP.assignOwners(pids, rand), players: pids });
    pids.forEach(function (p) { assert.ok(res.points[p] >= 0 && res.points[p] <= 1000, r.mode + ' ' + res.points[p]); score[p] += res.points[p]; });
  });
  assert.ok(Object.keys(score).some(function (p) { return score[p] > 0; }));
});

test('alone: 15 different sets, a clear clue each time, less and less time', function () {
  UP.SOLO_SKIP.forEach(function (k) {
    assert.ok(SETS.some(function (s) { return s.items.some(function (it) { return s.theme + ':' + it.n === k; }); }), k + ' is no item');
  });
  for (var seed = 1; seed < 200; seed++) {
    var plan = UP.soloPlan(SETS, seed), sets = {}, last = 99;
    assert.strictEqual(plan.length, UP.SOLO_ROUNDS);
    plan.forEach(function (r) {
      sets[r.set] = 1;
      var set = SETS[r.set], it = set.items[r.order[r.clue]];
      assert.ok(it.why && UP.SOLO_SKIP.indexOf(set.theme + ':' + it.n) < 0);
      assert.ok(r.limit <= last && r.limit >= 7); last = r.limit;
    });
    assert.strictEqual(Object.keys(sets).length, UP.SOLO_ROUNDS);
  }
});

console.log('\n' + passed + ' tests passed');
