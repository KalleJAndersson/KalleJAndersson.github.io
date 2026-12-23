/* Run: node sheepfarmer/tests/farmhouse.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var F = require('../js/farmhouse.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

test('furniture from an old room is kept, each piece where it fits', function () {
  var old = {};
  F.ITEMS.forEach(function (it, i) { old[i * 2 + 1] = it.id; });       // anywhere, also chairs on the wall
  var now = F.tidy(old);
  assert.deepStrictEqual(Object.values(now).sort(), F.ITEMS.map(function (it) { return it.id; }).sort());
  Object.keys(now).forEach(function (s) { assert(F.fits(now[s], s), now[s] + ' at ' + s); });
});

test('furniture that already fits stays put', function () {
  var cells = { 3: 'clock', 18: 'chair', 29: 'dog' };
  assert.deepStrictEqual(F.tidy(cells), cells);
});

test('unknown and double pieces are dropped', function () {
  assert.deepStrictEqual(F.tidy({ 18: 'chair', 19: 'chair', 20: 'ufo' }), { 18: 'chair' });
});

test('pieces unlock in order', function () {
  assert.deepStrictEqual(F.unlocked(1).map(function (i) { return i.id; }), ['chair', 'yarn']);
  assert.strictEqual(F.nextItem(1).id, 'bed');
  assert.strictEqual(F.nextItem(11), null);
});

test('the room draws every piece, at every hour', function () {
  var cells = F.tidy(F.ITEMS.reduce(function (o, it, i) { o[i + 12] = it.id; return o; }, {}));
  [3, 7, 12, 19, 23].forEach(function (h) {
    var svg = F.roomSVG({ wall: 0, floor: 0, cells: cells }, null, h);
    assert.strictEqual(svg.split('class="fh-placed"').length - 1, F.ITEMS.length);
    assert(!/undefined|NaN/.test(svg));
  });
  F.ITEMS.forEach(function (it) { assert(!/undefined|NaN/.test(F.pic(it.id))); });
});

console.log(passed + ' tests passed');
