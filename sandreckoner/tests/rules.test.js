/* Run: node sandreckoner/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var sim = require('../tools/sim.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

test('a new beach starts empty, with only the first order of numbers', function () {
  var s = R.newState();
  assert.strictEqual(s.grains, 0);
  assert.strictEqual(s.orders, 1);
  assert.strictEqual(R.cap(s), 1e8);
  assert.strictEqual(R.grainsPerSecond(s), 0);
});

test('scooping counts at least one grain', function () {
  var s = R.newState();
  assert.strictEqual(R.scoop(s), 1);
  assert.strictEqual(s.grains, 1);
  assert.strictEqual(s.counted, 1);
});

test('helpers cost more each time and count sand over time', function () {
  var s = R.newState();
  s.grains = 1000;
  assert(R.buy(s, 'child'));
  assert.strictEqual(s.grains, 990);
  assert.strictEqual(R.itemCost(R.findItem('child'), 1), Math.ceil(10 * 1.15));
  R.advance(s, 10);
  assert.strictEqual(s.counted, 10);
});

test('helpers locked behind a sphere cannot be bought yet', function () {
  var s = R.newState();
  s.grains = 1e9;
  assert(!R.buy(s, 'hourglass'));
  s.spheres = 1;
  assert(R.buy(s, 'hourglass'));
});

test('bulk cost matches buying one at a time, and max affordable is exact', function () {
  var item = R.findItem('sieve');
  var sum = 0;
  for (var i = 0; i < 25; i++) sum += item.cost * Math.pow(1.15, 3 + i);
  assert(Math.abs(R.bulkCost(item, 3, 25) - sum) <= 1);
  var s = R.newState();
  s.grains = 123456;
  var n = R.maxAffordable(s, 'sieve');
  assert(R.bulkCost(item, 0, n) <= s.grains);
  assert(R.bulkCost(item, 0, n + 1) > s.grains);
});

test('counting stops at the largest number Archimedes can name', function () {
  var s = R.newState();
  s.counted = 1e8 - 5;
  assert.strictEqual(R.addGrains(s, 100), 5);
  assert(R.atCap(s));
  assert.strictEqual(R.addGrains(s, 100), 0);
  s.insight = R.ORDER_COST[2];
  assert(R.nameOrder(s));
  assert.strictEqual(s.orders, 2);
  assert.strictEqual(R.cap(s), 1e16);
  assert.strictEqual(R.addGrains(s, 100), 100);
});

test('naming an order costs insight and the ladder ends at the eighth', function () {
  var s = R.newState();
  s.insight = 10;
  assert(!R.nameOrder(s));
  s.orders = 8;
  s.insight = 1e99;
  assert(!R.canNameOrder(s));
  assert.strictEqual(R.cap(s), 1e64);
  assert(R.cap(s) > R.GOAL);
});

test('every sphere fits under the cap of some order', function () {
  R.SPHERES.forEach(function (sp) { assert(sp.grains <= 1e64, sp.id); });
  for (var i = 1; i < R.SPHERES.length; i++) assert(R.SPHERES[i].grains > R.SPHERES[i - 1].grains);
});

test('filling a sphere multiplies counting and announces it', function () {
  var s = R.newState();
  s.owned.child = 1;
  assert.strictEqual(R.grainsPerSecond(s), 1);
  R.addGrains(s, 1e4);
  assert.strictEqual(s.spheres, 1);
  assert.strictEqual(R.grainsPerSecond(s), R.SPHERES[0].mult);
  assert.deepStrictEqual(s.events[0], { type: 'sphere', index: 0 });
});

test('one huge delivery can fill several spheres at once', function () {
  var s = R.newState();
  s.orders = 3;
  R.addGrains(s, 2e15);
  assert.strictEqual(s.spheres, 3);
});

test('the last sphere finishes the game at 10^63', function () {
  var s = R.newState();
  s.orders = 8;
  R.addGrains(s, 5e63);
  assert(s.finished);
  assert.strictEqual(s.counted, 1e63, 'stops exactly at the goal');
  assert.strictEqual(s.spheres, R.SPHERES.length);
  assert.strictEqual(R.addGrains(s, 5), 0);
});

test('discoveries need insight and a filled sphere, and multiply', function () {
  var s = R.newState();
  s.owned.child = 10;
  s.insight = 1e9;
  assert(!R.discover(s, 'lever'));
  s.spheres = 1;
  var before = R.grainsPerSecond(s);
  assert(R.discover(s, 'lever'));
  assert.strictEqual(R.grainsPerSecond(s), before * 2);
  assert(!R.discover(s, 'lever'), 'only once');
});

test('Eureka makes scooping three times better', function () {
  var s = R.newState();
  s.insight = 100;
  var before = R.grainsPerScoop(s);
  R.discover(s, 'eureka');
  assert.strictEqual(R.grainsPerScoop(s), before * 3);
});

test('pondering always gives at least one insight', function () {
  var s = R.newState();
  assert.strictEqual(R.ponder(s), 1);
  s.owned.walk = 100;
  assert(R.ponder(s) > 1);
});

test('Greek-style numbers read like Archimedes', function () {
  assert.strictEqual(R.greek(42), '42');
  assert.strictEqual(R.greek(1e4), '1 myriad');
  assert.strictEqual(R.greek(35000), '3.5 myriad');
  assert.strictEqual(R.greek(1e8), '1 unit of the second order');
  assert.strictEqual(R.greek(1e9), '10 units of the second order');
  assert.strictEqual(R.greek(3.5e28), '3.5 myriad units of the fourth order');
  assert.strictEqual(R.greek(1e63), '1,000 myriad units of the eighth order');
});

test('saves round-trip and ignore junk', function () {
  var s = R.newState(2);
  s.grains = 1234; s.counted = 5678; s.insight = 9; s.orders = 3; s.spheres = 2;
  s.owned.sieve = 7; s.found.eureka = true;
  var t = R.deserialize(R.serialize(s));
  ['grains', 'counted', 'insight', 'orders', 'spheres', 'edition'].forEach(function (k) {
    assert.strictEqual(t[k], s[k], k);
  });
  assert.strictEqual(t.owned.sieve, 7);
  assert(t.found.eureka);
  assert.strictEqual(R.deserialize('not json'), null);
  assert.strictEqual(R.deserialize('{"version":99}'), null);
});

test('time away is caught up, up to eight hours', function () {
  var s = R.newState();
  s.owned.child = 1;
  s.lastTick = 0;
  var applied = R.catchUp(s, 24 * 3600 * 1000);
  assert.strictEqual(applied, 8 * 3600);
});

test('a new edition starts over three times faster', function () {
  var s = R.newState();
  assert.strictEqual(R.newEdition(s), null);
  s.finished = true;
  var t = R.newEdition(s);
  assert.strictEqual(t.edition, 1);
  t.owned.child = 1;
  assert.strictEqual(R.grainsPerSecond(t), 3);
});

test('balance: an active player reaches the stars in 30 to 75 minutes', function () {
  var r = sim.play({ cps: 4 });
  assert(r.state.finished, 'finished');
  var min = r.state.playSeconds / 60;
  assert(min > 30 && min < 75, 'took ' + min.toFixed(1) + ' min');
  assert.strictEqual(r.marks.length, R.SPHERES.length);
});

test('balance: no sphere takes more than 15 minutes for an active player', function () {
  var r = sim.play({ cps: 4 });
  var last = 0;
  r.marks.forEach(function (m) {
    assert(m.t - last < 15 * 60, m.sphere + ' took ' + ((m.t - last) / 60).toFixed(1) + ' min');
    last = m.t;
  });
});

test('balance: a relaxed player (1 click a second) still finishes within two hours', function () {
  var r = sim.play({ cps: 1 });
  assert(r.state.finished);
  assert(r.state.playSeconds < 2 * 3600);
});

test('balance: a second edition is faster than the first', function () {
  var a = sim.play({ cps: 2 });
  var b = sim.play({ cps: 2, edition: 1 });
  assert(b.state.playSeconds < a.state.playSeconds);
});

console.log(passed + ' tests passed');
