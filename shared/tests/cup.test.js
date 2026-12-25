// Run with: node shared/tests/cup.test.js
var assert = require('assert'), C = require('../cup.js'), D = require('../daily.js');
assert.strictEqual(C.week(new Date('2026-12-27T22:59:00Z')), '2026-12-21', 'Sunday 23:59 in Sweden');
assert.strictEqual(C.week(new Date('2026-12-27T23:01:00Z')), '2026-12-28', 'Monday 00:01 in Sweden');
assert.strictEqual(C.week(new Date('2027-01-01T12:00:00Z')), '2026-12-28', 'across new year');
var k = C.key('2026-12-28');
assert.ok(D.isCup(k) && !D.isCup('2026-12-28'));
assert.strictEqual(C.weekOf(k), '2026-12-28');
assert.strictEqual(C.weekOf('2026-12-28'), '');
assert.strictEqual(D.date(k), '🏆 Cup');
assert.notStrictEqual(D.seed('scoops', k), D.seed('scoops', '2026-12-28'), 'not the same round as Monday\'s daily');
assert.ok(C.score(101, 500) > C.score(100, 5), 'points first');
assert.ok(C.score(100, 5) > C.score(100, 6), 'then time');
assert.strictEqual(C.show(C.score(1234, 80)), '1,234 · 1:20');
assert.strictEqual(C.show(C.score(1234, 0)), '1,234');
console.log('ok - weekly cup: weeks, keys and scores');
