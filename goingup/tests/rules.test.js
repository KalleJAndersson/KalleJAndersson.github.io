/* node goingup/tests/rules.test.js   (SHOW=1 prints how often a decent player wins each level, and the stars) */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js'), DEALS = require('../js/deals.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function put(g, floors, lift) { g.cards = floors.map(function (f, i) { return { x: i * 2, y: 0, bag: 0, on: [], gone: false, card: f }; }); g.left = floors.length; g.lift = lift; return g; }

test('one floor up or down, never from the roof to the cellar', function () {
  var g = put(R.deal(1, 1), [12, 1, 5], 0);
  assert.deepStrictEqual(R.moves(g), [1]); assert.strictEqual(R.serve(g, 0), null); assert.ok(R.serve(g, 1)); assert.strictEqual(g.lift, 1);
});
test('a covered card cannot be served, and a suitcase needs two rides', function () {
  var g = put(R.deal(1, 1), [4, 6, 4 + 13], 5); g.cards[0].on = [1]; g.cards[2].bag = 1;
  assert.ok(!R.fits(g, 0)); assert.ok(R.serve(g, 2).bag); assert.ok(!g.cards[2].gone); assert.strictEqual(g.left, 3);
  g.lift = 5; R.serve(g, 1); assert.ok(R.open(g, 0)); g.lift = 5; assert.ok(R.serve(g, 2)); assert.ok(g.cards[2].gone);
});
test('three floors the same way is an express ride, five in a row is a key', function () {
  var g = put(R.deal(1, 1), [1, 2, 3, 4, 5, 11], 0), pts = [0, 1, 2, 3, 4].map(function (i) { return R.serve(g, i).points; });
  assert.deepStrictEqual(pts, [10, 20, 60, 80, 100]); assert.strictEqual(g.keys, 1);
  assert.ok(R.serve(g, 5, true).won, 'a key goes to any floor'); assert.strictEqual(g.keys, 0); assert.ok(R.stars(g) === 3);
});
test('undo puts everything back, three times', function () {
  var g = R.deal(4, 29), was = JSON.stringify([g.lift, g.deck, g.score, g.left]); R.draw(g); R.undo(g); assert.strictEqual(JSON.stringify([g.lift, g.deck, g.score, g.left]), was);
  for (var i = 0; i < 4; i++) { R.draw(g); assert.strictEqual(R.undo(g), i < 2); }
});
test('every level has six deals that can be won, and no card twice', function () {
  assert.strictEqual(DEALS.length, R.LEVELS.length);
  DEALS.forEach(function (list, i) {
    assert.strictEqual(list.length, 6); var won = 0, st = [0, 0, 0, 0], n = 0;
    list.forEach(function (seed) {
      var g = R.deal(i + 1, seed), all = g.cards.map(function (c) { return c.card; }).concat(g.deck, g.lift), w = 0; assert.strictEqual(new Set(all).size, all.length); n = g.cards.length;
      for (var k = 0; k < 20; k++) { var e = R.play(i + 1, seed, 0.6, R.rng(seed + k * 7)); if (!e.left) w++; st[R.stars(e)]++; }
      assert.ok(w > 2, R.LEVELS[i].name + ' ' + seed); won += w;
    });
    if (process.env.SHOW) console.log(i + 1, R.LEVELS[i].name, n + ' cards', Math.round(won / 1.2) + '%', st.join('/'));
  });
});
console.log(passed + ' tests passed');
