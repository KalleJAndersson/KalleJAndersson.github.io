/* node sneezerocket/tests/rules.test.js */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

function median(p, boosts, venue, ups) {
  var s = [];
  for (var seed = 1; seed <= 40; seed++) s.push(R.score(R.simulate(seed, p, boosts, venue, ups)));
  s.sort(function (a, b) { return a - b; });
  return s[20];
}

test('holding longer tips your head back: angle and power both grow', function () {
  assert.ok(R.angleOf(0.8) > R.angleOf(0.2));
  assert.ok(R.speedOf(0.8) > R.speedOf(0.2));
});

test('a middle hold beats a tiny one, and holding too long goes straight up', function () {
  var mid = median(0.55), tiny = median(0.1);
  assert.ok(mid > tiny * 2, mid + ' vs ' + tiny);
  var r = R.newRun(3);
  while (r.phase === 'hold') R.hold(r, 1 / 60);
  assert.ok(r.auto);
  while (r.phase === 'fly') R.tick(r, 1 / 60);
  assert.ok(R.score(r) < mid / 3, 'auto sneeze ' + R.score(r));
});

test('mid-air tissues push you further; they run out', function () {
  assert.ok(median(0.55, [0.8, 1.4, 2]) > median(0.55));
  var r = R.newRun(4); r.p = 0.5; R.release(r);
  for (var i = 0; i < R.TISSUES; i++) assert.ok(R.boost(r));
  assert.ok(!R.boost(r));
});

test('chili peppers in the air give extra tissues', function () {
  var got = 0;
  for (var seed = 1; seed <= 40; seed++) {
    var r = R.simulate(seed, 0.55, [1, 1.6, 2.2]);
    got += r.got;
  }
  assert.ok(got > 0);
  var p = R.newRun(1).peppers[0];
  assert.ok(p.y < R.GROUND - 100, 'peppers float in the air');
});

test('five rooms, each with its own things to bump into, and every flight ends', function () {
  assert.strictEqual(R.VENUES.length, 5);
  var icons = {};
  R.VENUES.forEach(function (v) {
    ['spring', 'shush', 'sticky', 'roll', 'thud'].forEach(function (e) { assert.ok(v.kinds[e], v.id + ' ' + e); icons[v.kinds[e].icon] = 1; });
    for (var seed = 1; seed <= 15; seed++) {
      var r = R.simulate(seed, 0.3 + (seed % 7) / 10, [1], v.id);
      assert.strictEqual(r.phase, 'done'); assert.ok(r.t < 60);
      var xs = r.hits.map(function (h) { return h.x; });
      assert.strictEqual(new Set(xs).size, xs.length, 'each thing is hit once');
    }
  });
  assert.ok(Object.keys(icons).length >= 20);
});

test('upgrades: bought with coins, make you go further, and stop at their max', function () {
  assert.ok(median(0.55, [1, 1.6, 2.2, 2.8], 'library', { tissues: 1, lungs: 4, sauce: 3 }) > median(0.55, [1, 1.6, 2.2, 2.8]));
  var s = R.freshSave();
  assert.ok(!R.buy(s, 'tissues'));
  s.coins = 10000;
  var n = 0; while (R.buy(s, 'tissues')) n++;
  assert.strictEqual(n, 4); assert.strictEqual(s.ups.tissues, 4);
  assert.strictEqual(R.newRun(1, 'library', s.ups).tissues, R.TISSUES + 4);
});

test('a long sneeze opens the next room; coins are the score; old saves still load', function () {
  var s = R.freshSave();
  var short = R.simulate(2, 0.1), res = R.finishRun(s, short);
  assert.strictEqual(s.unlocked, 1); assert.strictEqual(s.coins, R.score(short)); assert.ok(res.best);
  var far = null;
  for (var seed = 1; seed <= 60 && !far; seed++) { var r = R.simulate(seed, 0.55, [1, 1.6, 2.2]); if (R.metres(r) >= R.VENUES[0].unlock) far = r; }
  assert.ok(far);
  assert.ok(R.finishRun(s, far).opened); assert.strictEqual(s.unlocked, 2);
  var old = R.upgradeSave({ best: 120, bestM: 95, plays: 3 });
  assert.strictEqual(old.unlocked, 2); assert.strictEqual(old.coins, 0); assert.strictEqual(old.rooms.library.bestM, 95);
});

console.log(passed + ' passed');
