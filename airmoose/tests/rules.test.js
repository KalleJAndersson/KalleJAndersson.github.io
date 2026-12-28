/* node airmoose/tests/rules.test.js */
'use strict';
var assert = require('assert'), R = require('../js/rules.js'), ski = require('../tools/bot.js'), n = 0;
function test(name, f) { f(); n++; console.log('ok  ' + name); }

test('every level gives three stars to a good pilot, and all birds are within reach', function () {
  for (var l = 1; l <= 36; l++) {
    var seed = R.level(l).seed, best = 0;
    for (var i = 1; i <= 6; i++) best = Math.max(best, ski(l, seed, 0.2, 0.04, 0, i).stars);
    assert.strictEqual(best, 3, 'level ' + l);
    var run = R.level(l); assert.strictEqual(run.birds.length, run.total); assert.ok(run.need[0] < run.need[1] && run.need[1] < run.need[2] && run.need[2] < run.total);
  }
});
test('never pressing gives at most one star after the first levels', function () {
  for (var l = 1; l <= 36; l++) { var s = ski.idle(l, R.level(l).seed); assert.ok(R.stars(R.level(l), s.birds) <= (l < 6 ? 2 : 1), 'level ' + l); }
});
test('a new player gets through the first levels, also with an eye only for the golden snow', function () {
  for (var l = 1; l <= 6; l++) {
    var seed = R.level(l).seed, fresh = 0, gold = 0, i;
    for (i = 1; i <= 6; i++) { fresh += ski(l, seed, 0.3, 0.16, 0.25, i).stars / 6; gold += ski.gold(l, seed, i).stars / 6; }
    assert.ok(fresh >= 1.4 && gold >= 1.4, 'level ' + l + ': ' + fresh + ', ' + gold);
  }
});
test('a dive that ends in a downhill is smooth, and three of them give a turbo', function () {
  var run = R.level(1), s = R.skier(), soft = 0, turbo = 0; s.y = R.ground(run, s.x);
  while (!s.done && !turbo) { R.step(run, s, R.pilot(run, s, 0.16)); s.ev.splice(0).forEach(function (e) { if (e.e === 'soft') soft++; if (e.e === 'turbo') turbo++; }); }
  assert.strictEqual(turbo, 1); assert.ok(soft >= 1); assert.ok(s.turbo > 4);
});
test('in a turbo a snowman costs nothing', function () {
  var run = R.create(1, 5), s = R.skier(); run.birds = []; run.snowmen = [{ x: 12, hit: false }]; s.y = R.ground(run, s.x); s.birds = 5; s.turbo = 4;
  while (s.x < 14) R.step(run, s, false);
  assert.strictEqual(s.birds, 5); assert.ok(run.snowmen[0].hit);
});
test('the same finger gives the same run', function () { var a = ski(20, 99, 0.2, 0.05, 0.1, 3).s, b = ski(20, 99, 0.2, 0.05, 0.1, 3).s; assert.strictEqual(a.t, b.t); assert.strictEqual(a.birds, b.birds); });
test('a snowman costs two birds, and they can be caught again', function () {
  var run = R.create(1, 5), s = R.skier(); run.birds = []; run.snowmen = [{ x: 12, hit: false }]; s.y = R.ground(run, s.x); s.birds = 5;
  while (s.x < 14) R.step(run, s, false);
  assert.strictEqual(s.birds, 3); assert.strictEqual(run.birds.length, 2); assert.ok(run.birds.every(function (b) { return b.x > s.x; }));
});
test('the daily run can be done on any day', function () {
  for (var d = 0; d < 40; d++) { var seed = R.daily(1000 + d * 7717).seed, best = 0; for (var i = 1; i <= 4; i++) best = Math.max(best, ski(0, seed, 0.2, 0.04, 0, i).stars); assert.ok(best >= 2, 'seed ' + seed); }
});
console.log(n + ' tests passed');
