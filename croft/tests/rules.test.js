/* Run: node croft/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var TC = require('../js/rules.js');
var sim = require('../tools/sim.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

test('a new croft has a small dug bed, coins and three requests', function () {
  var s = TC.newSave(1);
  assert.strictEqual(s.tiles.length, 16);
  assert.strictEqual(s.tiles.filter(function (t) { return t.t === 'soil'; }).length, 4);
  assert.strictEqual(s.orders.length, 3);
  assert.strictEqual(s.energy, TC.BASE_ENERGY);
});

test('tap digs, plants, waters, then waits', function () {
  var s = TC.newSave(1);
  assert.strictEqual(TC.tap(s, 0).act, 'dig');
  assert.strictEqual(s.energy, TC.BASE_ENERGY - 2);
  assert.strictEqual(TC.tap(s, 0).act, 'plant');
  assert.strictEqual(s.coins, 30 - TC.CROPS.carrot.seed);
  assert.strictEqual(TC.tap(s, 0).act, 'water');
  var r = TC.tap(s, 0);
  assert(!r.ok && r.act === 'wait');
});

test('only watered crops grow overnight, and ripe ones can be picked', function () {
  var s = TC.newSave(1);
  s.tomorrow = 'sun';
  TC.tap(s, 5); TC.tap(s, 5);  // plant + water
  TC.tap(s, 6);                // plant, left dry
  TC.sleep(s); s.tomorrow = 'sun';
  assert.strictEqual(s.tiles[5].age, 1);
  assert.strictEqual(s.tiles[6].age, 0);
  TC.tap(s, 5); TC.sleep(s);
  assert.strictEqual(TC.plan(s, 5).act, 'pick');
  assert(TC.tap(s, 5).ok);
  assert.strictEqual(s.basket.carrot, 1);
  assert.strictEqual(s.tiles[5].t, 'soil');
});

test('strawberries stay planted and ripen again', function () {
  var s = TC.newSave(1);
  s.tiles[5] = { t: 'crop', c: 'strawberry', age: 3, wet: false };
  TC.tap(s, 5);
  assert.strictEqual(s.tiles[5].t, 'crop');
  assert.strictEqual(s.tiles[5].grown, true);
  assert.strictEqual(TC.plan(s, 5).act, 'water');
});

test('the copper can waters every thirsty plant with one tap', function () {
  var s = TC.newSave(1);
  [5, 6, 9].forEach(function (i) { s.tiles[i] = { t: 'crop', c: 'carrot', age: 0, wet: false }; });
  s.tiles[10] = { t: 'crop', c: 'carrot', age: 2, wet: false }; // ripe, not watered
  s.upg.can = true;
  var e = s.energy, r = TC.tap(s, 5);
  assert(r.ok && r.act === 'water' && r.all === 3);
  assert(s.tiles[5].wet && s.tiles[6].wet && s.tiles[9].wet && !s.tiles[10].wet);
  assert.strictEqual(s.energy, e);
});

test('without the can, watering is one plant at a time', function () {
  var s = TC.newSave(1);
  [5, 6].forEach(function (i) { s.tiles[i] = { t: 'crop', c: 'carrot', age: 0, wet: false }; });
  TC.tap(s, 5);
  assert(s.tiles[5].wet && !s.tiles[6].wet);
});

test('rain waters every crop', function () {
  var s = TC.newSave(1);
  TC.tap(s, 5);
  s.tomorrow = 'rain';
  TC.sleep(s);
  assert(s.tiles[5].wet);
});

test('no energy, no work; seeds need coins', function () {
  var s = TC.newSave(1);
  s.energy = 1;
  assert(!TC.tap(s, 0).ok);
  s.energy = 5; s.coins = 0;
  assert(!TC.tap(s, 5).ok);
});

test('delivering an order pays more than selling and gives a heart', function () {
  var s = TC.newSave(1);
  var o = s.orders[0], sell = 0;
  for (var id in o.want) { s.basket[id] = o.want[id]; sell += TC.CROPS[id].sell * o.want[id]; }
  var before = s.coins, r = TC.deliver(s, 0);
  assert(r.ok);
  assert(s.coins - before > sell);
  assert.strictEqual(s.hearts[o.who], 1);
  assert.strictEqual(s.orders.length, 2);
});

test('the daily letter is the same for everyone and changes by date', function () {
  assert.deepStrictEqual(TC.dailyLetter('2026-12-17'), TC.dailyLetter('2026-12-17'));
  var seen = {};
  for (var d = 1; d <= 20; d++) seen[JSON.stringify(TC.dailyLetter('2027-01-' + String(d).padStart(2, '0')).want)] = 1;
  assert(Object.keys(seen).length > 8);
});

test('streak grows on following days and breaks after a missed day', function () {
  var s = TC.newSave(1);
  function fill(key) { var w = TC.dailyLetter(key).want; for (var id in w) s.basket[id] = (s.basket[id] || 0) + w[id]; return TC.sendLetter(s, key); }
  assert.strictEqual(fill('2026-12-17').streak, 1);
  assert(!TC.sendLetter(s, '2026-12-17').ok);
  assert.strictEqual(fill('2026-12-18').streak, 2);
  assert.strictEqual(TC.shownStreak(s, '2026-12-19'), 2);
  assert.strictEqual(TC.shownStreak(s, '2026-12-20'), 2, 'grace day');
  assert.strictEqual(TC.shownStreak(s, '2026-12-21'), 0);
  assert.strictEqual(fill('2026-12-21').streak, 1);
  assert.strictEqual(s.daily.best, 2);
  assert(/letter 21 Dec/.test(TC.shareText(s, '2026-12-21')));
});

test('decor adds coziness and energy, the bigger garden keeps crops', function () {
  var s = TC.newSave(1);
  s.coins = 1000;
  s.tiles[5] = { t: 'crop', c: 'carrot', age: 1, wet: true };
  assert(TC.buy(s, 'roses').ok && TC.buy(s, 'flowerbox').ok);
  assert.strictEqual(TC.cozy(s), 9);
  assert.strictEqual(TC.maxEnergy(s), TC.BASE_ENERGY + 2);
  assert.strictEqual(s.energy, TC.BASE_ENERGY + 2);
  assert(!TC.buy(s, 'plot6').ok);
  assert(TC.buy(s, 'plot5').ok);
  assert.strictEqual(s.tiles.length, 25);
  assert.strictEqual(s.tiles[6].c, 'carrot'); // row 1 col 1 in a 5-wide grid
});

test('balance: a greedy bot buys the whole shop in 25-80 croft days', function () {
  for (var seed = 1; seed <= 5; seed++) {
    var r = sim.run(seed, 100);
    assert(r.allAt >= 25 && r.allAt <= 80, 'seed ' + seed + ' took ' + r.allAt);
  }
});

test('grace day forgives one missed day, at most once a week', function () {
  assert.ok(TC.graceOk('2026-12-31', '', '2027-01-02'), 'one missed day');
  assert.ok(!TC.graceOk('2026-12-31', '', '2027-01-03'), 'two missed days');
  assert.ok(!TC.graceOk('2026-12-31', '2026-12-28', '2027-01-02'), 'grace used this week');
  assert.ok(TC.graceOk('2026-12-31', '2026-12-26', '2027-01-02'), 'a week later it is back');
});

function crop(c, age) { return { t: 'crop', c: c, age: age, wet: false }; }

test('no visitors the first days, then more and more, and never two in one lane', function () {
  var s = TC.newSave(3), seen = [];
  for (var d = 0; d < 30; d++) {
    TC.sleep(s); seen.push(s.guests.length);
    var lanes = s.guests.map(function (g) { return g.side + g.lane; });
    assert.strictEqual(new Set(lanes).size, lanes.length);
  }
  assert.deepStrictEqual(seen.slice(0, 3), [0, 0, 1], 'the first one comes on day 4');
  assert.strictEqual(Math.max.apply(null, seen), 2, 'a small garden never gets more than two');
});

test('a visitor eats the first crop it likes in its lane, so a cheap one can be bait', function () {
  var s = TC.newSave(1);
  s.tiles[4] = crop('sunflower', 1); s.tiles[5] = crop('carrot', 0); s.tiles[6] = crop('lettuce', 3);
  s.guests = [{ who: 'rabbit', side: 'row', lane: 1 }];
  assert.strictEqual(TC.target(s, s.guests[0]), 5);
  var r = TC.sleep(s);
  assert.strictEqual(r.visits[0].crop, 'carrot');
  assert.strictEqual(s.tiles[5].t, 'soil');
  assert.strictEqual(s.tiles[6].c, 'lettuce');
});

test('the scarecrow saves the lane, earns coins, and moves when it is needed elsewhere', function () {
  var s = TC.newSave(1);
  s.tiles[5] = crop('carrot', 1);
  s.guests = [{ who: 'crow', side: 'col', lane: 0 }, { who: 'rabbit', side: 'col', lane: 1 }];
  assert(TC.guard(s, 0)); assert(TC.guard(s, 1));
  assert.deepStrictEqual(s.guard, [1]);
  s.upg.scare2 = true;
  assert(TC.guard(s, 0));
  assert.deepStrictEqual(s.guard, [1, 0]);
  assert(!TC.guard(s, 0), 'a second tap takes it away');
  var coins = s.coins; TC.sleep(s);
  assert.strictEqual(s.coins, coins + TC.FRIGHT);
  assert.strictEqual(s.tiles[5].c, 'carrot');
});

test('four ripe crops in a square become a giant after a night, one tap picks it', function () {
  var s = TC.newSave(1);
  [5, 6, 9, 10].forEach(function (i) { s.tiles[i] = crop('carrot', 2); });
  assert.deepStrictEqual(TC.sleep(s).giants, ['carrot']);
  s.guests = [{ who: 'rabbit', side: 'row', lane: 1 }];
  assert.strictEqual(TC.target(s, s.guests[0]), -1, 'too big to eat');
  s.coins = 500; assert(TC.buy(s, 'plot5').ok);        // the garden grows around it
  var at = s.tiles.findIndex(function (t) { return t.big === 3; }), r = TC.tap(s, at);
  assert(r.giant); assert.strictEqual(s.basket.carrot, 8);
  assert.strictEqual(s.tiles.filter(function (t) { return t.big !== undefined || t.t === 'crop'; }).length, 0);
});

test('requests run out of time, a croft from before the visitors goes on as it was', function () {
  var s = TC.newSave(1);
  s.orders[0].left = 1; delete s.orders[1].left;
  delete s.nights; delete s.guests; delete s.guard;
  var keep = s.orders[1], r = TC.sleep(s);
  assert(s.orders.indexOf(keep) >= 0);
  assert.strictEqual(s.orders.length, 3);
  assert(r.news.some(function (n) { return /ran out of time/.test(n); }));
  assert.deepStrictEqual(s.guests, []);
});

console.log(passed + ' tests passed');
