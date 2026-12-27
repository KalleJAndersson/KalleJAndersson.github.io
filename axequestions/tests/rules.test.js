/* node axequestions/tests/rules.test.js   (tools/bot.js prints how rounds go for different players) */
'use strict';
var assert = require('assert'), R = require('../js/rules.js'), bots = require('../tools/bot.js'), passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function run(g, secs, x, y) { for (var i = 0; i < secs * 40 && !g.over && !g.offer; i++) R.step(g, 1 / 40, x || 0, y || 0); }
function beside(g, kind) { var o = g.things.filter(function (t) { return t.kind === kind; })[0]; g.things = [o]; g.p.x = o.x; g.p.y = o.y + o.r + 14; return o; }
function middle(list) { return list.sort(function (a, b) { return a - b; })[list.length >> 1]; }

test('every island has the same things at the same distances', function () {
  for (var s = 1; s < 60; s++) {
    var g = R.newGame(s);
    R.RINGS.forEach(function (ring) { Object.keys(R.THINGS).forEach(function (k) {
      assert.strictEqual(g.things.filter(function (o) { var d = Math.hypot(o.x, o.y); return o.kind === k && d >= ring.from && d < ring.to; }).length, ring[k]);
    }); });
    assert.deepStrictEqual(g.chests.map(function (c) { return Math.round(Math.hypot(c.x, c.y)); }), R.CHESTS);
  }
});
test('standing still chops, walking away does not', function () {
  var g = R.newGame(1); beside(g, 'tree'); run(g, 1, 0, 1); assert.strictEqual(g.wood, 0);
  g = R.newGame(1); beside(g, 'tree'); run(g, 3); assert.strictEqual(g.wood, 3); assert.strictEqual(g.tonight.tree, 1); assert.strictEqual(g.stumps.length, 1);
});
test('a crystal needs the third axe', function () {
  var g = R.newGame(1); beside(g, 'crystal'); run(g, 6); assert.strictEqual(g.crystal, 0); g.axe = 3; run(g, 6); assert.strictEqual(g.crystal, 2);
});
test('what was taken rises where it stood, and a bush gives three', function () {
  var g = R.newGame(1); g.things = []; g.stumps = [{ kind: 'tree', x: 300, y: 0 }, { kind: 'bush', x: -300, y: 0 }]; g.p.max = g.p.hp = 99; R.dusk(g);
  var seen = {}; for (var i = 0; i < 400 && g.night; i++) { R.step(g, 1 / 40, 0, 0); g.events.splice(0).forEach(function (e) { if (e.type === 'rise') seen[e.kind] = Math.round(e.x); }); }
  assert.strictEqual(seen.tree, 300); assert.strictEqual(seen.bush, -300); assert.ok('wisp' in seen);
  g = R.newGame(1); R.spawn(g, 'bush', 0, 0); assert.strictEqual(g.ghosts.length, 3);
});
test('loot, coins, tools and chests give no points', function () {
  var g = R.newGame(1); beside(g, 'tree'); run(g, 3); g.wood = g.stone = g.berry = g.crystal = g.coins = 500; g.p.hp = 2;
  ['axe', 'fire', 'pie', 'thrower'].forEach(function (k) { assert.ok(R.make(g, k), k); });
  g.p.x = g.chests[0].x; g.p.y = g.chests[0].y + 34; R.step(g, 1 / 40, 0, 0); assert.ok(g.offer); R.choose(g, 0); assert.strictEqual(g.score, 0);
});
test('nights give 50 times the day, half as much more without a scratch', function () {
  [[0, 75], [1, 50]].forEach(function (c) { var g = R.newGame(1); R.dusk(g); g.hurt += c[0]; g.clock = 0.001; g.rise = []; R.step(g, 1 / 40, 0, 0); assert.strictEqual(g.score, c[1]); assert.strictEqual(g.day, 2); assert.strictEqual(g.offer.ids.length, 3); });
});
test('every gift is offered equally often', function () {
  var g = R.newGame(4), n = {}; for (var i = 0; i < 1100; i++) { g.offer = null; R.deal(g, 'dawn'); assert.strictEqual(new Set(g.offer.ids).size, 3); g.offer.ids.forEach(function (k) { n[k] = (n[k] || 0) + 1; }); }
  Object.keys(R.GIFTS).forEach(function (k) { assert.ok(Math.abs(n[k] - 300) < 12, k + ' ' + n[k]); });
});
test('nothing is bought without enough of everything', function () {
  var g = R.newGame(1); g.wood = 100; assert.ok(!R.make(g, 'axe')); assert.strictEqual(g.wood, 100); g.stone = 3; assert.ok(R.make(g, 'axe')); assert.strictEqual(g.axe, 2); assert.strictEqual(g.stone, 0);
});
test('better players get more points, luck decides little, and every round ends', function () {
  var mid = {}; ['takes nothing', 'careful', 'good', 'very good'].forEach(function (name) {
    var pts = []; for (var s = 1; s <= 9; s++) { var g = bots.round(s * 101, bots.PLAYERS[name]); assert.ok(g.over, name + ' never ends'); pts.push(g.score); }
    mid[name] = middle(pts);
    if (name === 'very good') assert.ok(pts[7] < pts[1] * 1.6, 'the same player gets ' + pts.join(' '));
  });
  assert.ok(mid['takes nothing'] * 2 < mid.careful && mid.careful * 1.3 < mid.good && mid.good * 1.3 < mid['very good'], JSON.stringify(mid));
});
console.log(passed + ' tests passed');
