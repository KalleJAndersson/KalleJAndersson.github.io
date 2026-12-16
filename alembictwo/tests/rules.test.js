/* Run: node alchemist/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var sim = require('../tools/sim.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

test('every recipe uses known items, has a riddle and a unique combination', function () {
  var seen = {};
  R.RECIPES.forEach(function (r) {
    assert(r.riddle && r.riddle.length > 10, r.id + ' riddle');
    assert(r.from.length === (r.triple ? 3 : 2), r.id + ' ingredient count');
    r.from.forEach(function (f) {
      assert(R.ITEM[f], r.id + ' uses missing ' + f);
      assert(R.ITEM[f].order < r.order, r.id + ' must come after ' + f);
    });
    var k = R.keyOf(r.from);
    assert(!seen[k], 'two recipes share ' + k);
    seen[k] = r.id;
  });
});

test('every item can be reached from the four elements', function () {
  var s = R.newState();
  s.upgrades.alembic = 1;
  var guard = 0;
  while (R.reachable(s).length && guard++ < 100) {
    R.reachable(s).forEach(function (r) { s.known[r.id] = true; });
  }
  R.ITEMS.forEach(function (it) { assert(s.known[it.id], it.id + ' unreachable'); });
});

test('deeper recipes are worth more than their ingredients', function () {
  R.RECIPES.forEach(function (r) {
    var sum = 0; r.from.forEach(function (f) { sum += R.VALUE[f]; });
    assert(R.VALUE[r.id] > sum, r.id);
  });
});

test('a right guess discovers and consumes, a wrong one just consumes', function () {
  var s = R.newState();
  var res = R.brew(s, ['fire', 'water']);
  assert(res.ok && res.result === 'steam' && res.discovered);
  assert.strictEqual(s.stock.fire, 4);
  assert.strictEqual(s.stock.steam, 1);
  assert(s.known.steam);
  res = R.brew(s, ['fire', 'fire']);
  assert(res.ok && res.result === null && !res.repeat);
  assert.strictEqual(s.stock.fire, 2);
  assert(R.alreadyFailed(s, ['fire', 'fire']));
  res = R.brew(s, ['fire', 'fire']);
  assert(res.repeat);
  assert.strictEqual(s.fails, 2);
});

test('the same ingredient twice needs two in stock', function () {
  var s = R.newState();
  s.stock.water = 1;
  assert.strictEqual(R.brew(s, ['water', 'water']).reason, 'stock');
  s.stock.water = 2;
  assert.strictEqual(R.brew(s, ['water', 'water']).result, 'sea');
});

test('you cannot use what you have not discovered, nor three slots without the alembic', function () {
  var s = R.newState();
  s.stock.steam = 3;
  assert.strictEqual(R.brew(s, ['steam', 'air']).reason, 'unknown');
  s.known.mercury = s.known.sulfur = s.known.salt = true;
  s.stock.mercury = s.stock.sulfur = s.stock.salt = 1;
  assert.strictEqual(R.brew(s, ['mercury', 'sulfur', 'salt']).reason, 'slots');
  s.upgrades.alembic = 1;
  var res = R.brew(s, ['salt', 'mercury', 'sulfur']);
  assert.strictEqual(res.result, 'stone_ph');
  assert(s.won);
});

test('the grimoire only shows riddles you can act on', function () {
  var s = R.newState();
  var ids = R.reachable(s).map(function (r) { return r.id; }).sort();
  assert.deepStrictEqual(ids, ['dust', 'lava', 'mist', 'mud', 'sea', 'smoke', 'steam']);
});

test('hints reveal ingredients but never the whole recipe', function () {
  var s = R.newState();
  s.gold = 1e6;
  assert(R.buyHint(s, 'steam'));
  assert.deepStrictEqual(R.hintedIngredients(s, 'steam'), ['fire']);
  assert(!R.buyHint(s, 'steam'));
  var c = R.hintCost(s, 'steam');
  s.upgrades.lens = 1;
  assert(R.hintCost(s, 'steam') < c);
});

test('gatherers and apprentices work while you wait', function () {
  var s = R.newState();
  s.known.steam = true;
  s.gold = 1000;
  assert(R.hireApprentice(s));
  assert(R.assign(s, 'steam', 1));
  assert(!R.assign(s, 'steam', 1), 'only one apprentice hired');
  R.tick(s, 10);
  assert(s.stock.steam >= 2, 'brewed ' + s.stock.steam);
  assert(s.stock.earth > 5, 'gathered earth');
  R.setAutoSell(s, 'steam', true);
  var before = s.gold;
  R.tick(s, 5);
  assert.strictEqual(s.stock.steam, 0);
  assert(s.gold > before);
});

test('apprentices stall without ingredients instead of making things from nothing', function () {
  var s = R.newState();
  s.known.steam = true;
  s.gatherers.fire = 0; s.stock.fire = 1;
  s.hired = 3; R.assign(s, 'steam', 3);
  R.tick(s, 30);
  assert.strictEqual(s.stock.steam, 1);
  assert.strictEqual(s.stock.fire, 0);
  assert(s.stalled.steam);
});

test('saves round-trip and offline time is capped', function () {
  var s = R.newState();
  R.brew(s, ['earth', 'water']);
  s.gold = 123;
  var t = R.deserialize(R.serialize(s));
  assert.strictEqual(t.gold, 123);
  assert(t.known.mud);
  assert.strictEqual(R.deserialize('garbage').gold, 0);
  var r = R.catchUp(t, 1e9);
  assert.strictEqual(r.seconds, R.OFFLINE_CAP_SECONDS);
});

test('balance: the bot wins in 25-75 minutes, clicking or not', function () {
  [3, 0].forEach(function (clicks) {
    var r = sim.run({ clicks: clicks, maxSeconds: 3 * 3600 });
    assert(r.s.won, 'bot never won with clicks=' + clicks);
    var m = r.milestones.WIN / 60;
    assert(m > 25 && m < 75, 'won after ' + m.toFixed(1) + ' min');
  });
});

console.log(passed + ' tests passed');
