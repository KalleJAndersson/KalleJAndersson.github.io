var assert = require('assert');
var L = require('../leaderboard.js'), S = require('../smart.js'), C = require('../dayclock.js'), D = require('../daily.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function board(scores, you) { return { best: scores.map(function (s, i) { return { name: 'P' + i, score: s }; }), you: { best: you || 0 } }; }
function say(st, o) { return L.verdict(st, Object.assign({ word: 'smart' }, o)); }

test('the player and the made-up guests never count as other players', function () {
  var b = board([90, 50, 40, 30], 2);
  b.best.push({ name: 'Puffinator', score: 20 }, { name: 'VecnaPal', score: 10 }, { name: 'Kalle', score: 5 });
  var o = L.others(b, 'best', 'kalle');
  assert.deepStrictEqual(o.list.map(function (e) { return e.score; }), [90, 40, 30]);
});

test('few players: counts, never a percentage', function () {
  var st = L.standing(L.others(board([90, 40, 30]), 'best', ''), 50);
  assert.strictEqual(st.percent, null);
  assert.strictEqual(say(st), 'Smarter than 2 of 3 other players');
  assert.strictEqual(say(L.standing({ list: [] }, 50)), 'First one here! You set the mark.');
  assert.strictEqual(say(L.standing(L.others(board([9, 8]), 'best', ''), 5)), 'Number 3 of 3');
  assert.strictEqual(say(L.standing(L.others(board([5, 4]), 'best', ''), 5)), 'Shared first place with 1 other');
  assert.strictEqual(say(L.standing(L.others(board([5, 4]), 'best', ''), 6), { today: true }), 'Smartest of 3 players today');
  assert.strictEqual(say(st, { sv: true }), 'Smartare än 2 av 3 andra spelare');
});

test('ten others or more: a percentage, equal scores do not count as beaten', function () {
  var st = L.standing(L.others(board([10, 9, 8, 7, 6, 5, 5, 3, 2, 1]), 'best', ''), 5);
  assert.strictEqual(st.percent, 30);
  assert.strictEqual(say(st), 'Smarter than 30% of players');
  assert.strictEqual(st.half, 0, 'half are level or behind');
  assert.strictEqual(L.standing(L.others(board([10, 9, 8, 7, 6, 5, 4, 3, 2, 1]), 'best', ''), 1).half, 5);
});

test('a cut list only claims the place', function () {
  var many = []; for (var i = 0; i < 50; i++) many.push(1000 - i);
  var st = L.standing(L.others(board(many), 'best', ''), 990);
  assert.strictEqual(st.percent, null);
  assert.ok(/^Number 11 in the world$/.test(say(st)));
  var b = board(many); b.others = { best: many.concat([5, 4, 3]), today: [], cut: false };
  st = L.standing(L.others(b, 'best', ''), 10);
  assert.strictEqual(st.n, 53, 'the newer mailbox sends every score');
  assert.strictEqual(st.next.name, 'P49');
});

test('top 10%: first place while there are few players', function () {
  function top(n, ahead) { return L.topTenth({ n: n, place: ahead + 1 }); }
  assert.ok(!top(0, 0), 'alone is not a top 10%');
  assert.ok(top(5, 0) && !top(5, 1));
  assert.ok(top(29, 2) && !top(29, 3));
});

test('equal points: the faster round wins; more points always win', function () {
  assert.ok(L.withTime(100, 20) > L.withTime(100, 21));
  assert.ok(L.withTime(101, 9000) > L.withTime(100, 1));
  assert.ok(L.withTime(100, 50000) > L.withTime(99, 0));
  assert.deepStrictEqual(L.splitTime(L.withTime(1234, 83)), { points: 1234, secs: 83 });
  assert.deepStrictEqual(L.splitTime(L.withTime(1234, null)), { points: 1234, secs: null });
  assert.strictEqual(L.withTime(0, 5), 0);
  var r = L.READERS.scoops;
  assert.strictEqual(r.fmtToday(L.withTime(1234, 83)), '1,234 · ⏱ 1:23');
  var t = L.timed({}, function () { return 83; });
  assert.strictEqual(t.fmtToday(t.today('x')), '⏱ 1:23');
  assert.ok(t.today('x') > L.timed({}, function () { return 84; }).today('x'));
  assert.strictEqual(L.timed({}, function () { return 0; }).today('x'), 0);
});

test('daily run keeps the time of its best score', function () {
  var st = D.fresh();
  D.record(st, '2026-12-22', 100, 60); assert.strictEqual(st.times['2026-12-22'], 60);
  D.record(st, '2026-12-22', 90, 10); assert.strictEqual(st.times['2026-12-22'], 60);
  D.record(st, '2026-12-22', 100, 50); assert.strictEqual(st.times['2026-12-22'], 50);
  D.record(st, '2026-12-22', 120, 80); assert.strictEqual(st.times['2026-12-22'], 80);
  var old = { last: '', streak: 0, best: 0, graceAt: '', scores: { '2026-12-22': 5 } };
  D.record(old, '2026-12-22', 5, 0); assert.deepStrictEqual(old.times, {}, 'old saves have no times');
});

test('day clock: sleeps do not count, hints cost, the first solve stays', function () {
  var st = C.fresh('a');
  C.step(st, 4000); C.step(st, 3600e3);
  assert.strictEqual(st.ms, 4000 + C.MAX_STEP);
  st.extra += 30; C.end(st, 10);
  assert.strictEqual(C.total(st), 49);
  C.step(st, 1000); C.end(st, 99);
  assert.strictEqual(C.total(st), 49);
  assert.strictEqual(C.roll(st, 'a'), st);
  assert.strictEqual(C.roll(st, 'b').done, false);
});

test('rarity: counts for few, percent for many', function () {
  assert.strictEqual(S.rarity({ tried: 0, solved: 0 }, true), '');
  assert.ok(/first to solve/.test(S.rarity({ tried: 1, solved: 1 }, true)));
  assert.ok(/First solve! 1 other player has tried/.test(S.rarity({ tried: 2, solved: 1 }, true)));
  assert.ok(/3 of 7 players/.test(S.rarity({ tried: 7, solved: 3 }, true)));
  assert.ok(/Only 4%/.test(S.rarity({ tried: 100, solved: 4 }, true)));
  assert.ok(/ 80%/.test(S.rarity({ tried: 10, solved: 8 }, false)));
  assert.ok(/Fewer than 1%/.test(S.rarity({ tried: 1000, solved: 2 }, true)));
});

test('perfect solution, bets and facts', function () {
  assert.strictEqual(S.perfect({ you: 7, best: 5, unit: 'hops' }), '🎯 You: 7 hops. Best possible: 5');
  assert.strictEqual(S.perfect({ you: 5, best: 5, unit: 'hops' }), '💎 Perfect: 5 hops. Nobody can do better');
  assert.ok(/^🎯/.test(S.perfect({ you: 10, best: 20, unit: 'points', higher: true })));
  var st = {};
  assert.deepStrictEqual([S.settle(st, true, true), S.settle(st, false, true), S.settle(st, false, false), S.settle(st, true, false)], [2, 1, 0, -2]);
  assert.deepStrictEqual(st, { points: 1, sure: [1, 2] });
  S.settle(st, true, false);
  assert.strictEqual(st.points, 0, 'never below zero');
  Object.keys(S.FACTS).forEach(function (g) { assert.ok(S.FACTS[g].length >= 5 && L.READERS[g].brain, g); });
});

console.log(passed + ' tests passed');
