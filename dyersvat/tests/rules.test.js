/* Run: node dyersvat/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var sim = require('../tools/sim.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

test('every shade has a riddle, earlier ingredients and a unique mix', function () {
  var seen = {};
  R.RECIPES.forEach(function (r) {
    assert(r.riddle && r.riddle.length > 10, r.id + ' riddle');
    assert(r.from.length >= 2 && r.from.length <= 4, r.id + ' parts');
    r.from.forEach(function (f) { assert(R.ITEM[f] && R.ITEM[f].order < r.order, r.id + ' uses ' + f); });
    var k = R.keyOf(r.from);
    assert(!seen[k], 'two shades share ' + k);
    seen[k] = r.id;
  });
});

test('proportions matter: two madder and one weld is not one and one', function () {
  var s = R.newState();
  ['madder', 'weld'].forEach(function (f) { R.pour(s, f); });
  assert.strictEqual(R.dye(s).item, 'orange');
  ['madder', 'madder', 'weld'].forEach(function (f) { R.pour(s, f); });
  assert.strictEqual(R.dye(s).item, 'scarlet');
});

test('a wrong mix is a rag, uses the dye and is remembered', function () {
  var s = R.newState();
  R.pour(s, 'alum'); R.pour(s, 'alum');
  var before = s.stock.alum;
  var out = R.dye(s);
  assert(out.rag);
  assert.strictEqual(s.stock.alum, before - 2);
  R.pour(s, 'alum'); assert(!R.pour(s, 'alum').ok || R.wasTried(s));
});

test('you cannot pour more than you have or more than the vat holds', function () {
  var s = R.newState();
  s.stock.woad = 1;
  assert(R.pour(s, 'woad').ok);
  assert.strictEqual(R.pour(s, 'woad').why, 'empty');
  s.stock.weld = 9;
  R.pour(s, 'weld'); R.pour(s, 'weld');
  assert.strictEqual(R.pour(s, 'weld').why, 'full');
});

test('four-part cloths need the great vat', function () {
  var s = R.newState();
  R.RECIPES.forEach(function (r) { if (r.from.length < 4) s.known[r.id] = true; });
  assert(R.reachable(s).length === 0);
  s.upgrades.bigvat = 1;
  assert(R.reachable(s).length > 0);
});

test('every shade can be reached from the five dyes', function () {
  var s = R.newState();
  s.upgrades.bigvat = 1;
  var guard = 0;
  while (R.reachable(s).length && guard++ < 50) R.reachable(s).forEach(function (r) { s.known[r.id] = true; });
  R.RECIPES.forEach(function (r) { assert(s.known[r.id], r.id + ' unreachable'); });
});

test('hints never give away the last ingredient', function () {
  var s = R.newState();
  s.gold = 1e6;
  assert(R.buyHint(s, 'scarlet'));
  assert(R.buyHint(s, 'scarlet'));
  assert(!R.buyHint(s, 'scarlet'));
  assert.strictEqual(R.hintedParts(s, 'scarlet').length, 2);
});

test('dyers use stock, wait when it runs out, and fields grow dye', function () {
  var s = R.newState();
  s.known.green = true; s.gold = 100;
  R.hireDyer(s); R.assignDyer(s, 0, 'green');
  s.stock.woad = 2; s.stock.weld = 2;
  R.tick(s, R.dyerTime(s) * 3);
  assert.strictEqual(s.stock.green, 2);
  assert(s.dyers[0].waiting);
  s.fields.woad = 1;
  R.tick(s, 10);
  assert(s.stock.woad > 3);
});

test('save and load round trip, and offline catch-up is capped', function () {
  var s = R.newState();
  s.gold = 123; s.known.purple = true; s.fields.madder = 2;
  var t = R.load(R.save(s));
  assert.strictEqual(t.gold, 123); assert(t.known.purple);
  t.last = Date.now() - 48 * 3600 * 1000;
  var c = R.catchUp(t, Date.now());
  assert(c.seconds <= 8 * 3600 + 1);
  assert(R.load('nonsense') === null);
});

test('balance: the bot dyes the King\'s Banner in 25-75 minutes', function () {
  var out = sim.run();
  assert(out.won, 'bot did not win');
  var min = out.time / 60;
  assert(min > 25 && min < 75, 'bot took ' + min.toFixed(1) + ' min');
});

console.log(passed + ' tests passed');
