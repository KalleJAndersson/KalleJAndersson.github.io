/* Run: node lighthouse/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var LP = require('../js/rules.js');
var sim = require('../tools/sim.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function run(s, seconds, input) { for (var t = 0; t < seconds; t += 1 / 30) { LP.step(s, 1 / 30, typeof input === 'function' ? input(s) : input); s.events.length = 0; } }

test('the same seed builds the same night', function () {
  var a = LP.createNight(3, {}, 42), b = LP.createNight(3, {}, 42);
  assert.deepStrictEqual(a.rocks.map(function (r) { return [r.x, r.y, r.r]; }), b.rocks.map(function (r) { return [r.x, r.y, r.r]; }));
});

test('rocks leave a channel, keep clear of the harbours and sit at sea', function () {
  for (var n = 0; n < 12; n++) {
    for (var seed = 1; seed < 30; seed++) {
      var s = LP.createNight(n, {}, seed);
      s.rocks.forEach(function (r, i) {
        assert(r.y + r.r < LP.coastY(r.x) - 40, 'rock on land');
        s.cfg.harbours.forEach(function (h) { assert(Math.hypot(r.x - LP.HARBOURS[h].x, r.y - LP.coastY(LP.HARBOURS[h].x)) > 80); });
        for (var j = 0; j < i; j++) {
          var o = s.rocks[j];
          assert(Math.hypot(r.x - o.x, r.y - o.y) - r.r - o.r >= 54, 'channel too narrow');
        }
      });
      assert(s.rocks.length >= s.cfg.rocks - 2, 'night ' + n + ' got too few rocks');
    }
  }
});

test('the beam lights what it points at and not what is behind it', function () {
  var s = LP.createNight(0, {}, 1);
  s.beam.a = -Math.PI / 2;
  assert(LP.lightAt(s, LP.LIGHT.x, LP.LIGHT.y - 200) > 0.4);
  assert.strictEqual(LP.lightAt(s, LP.LIGHT.x + 250, LP.LIGHT.y - 120), 0);
  assert.strictEqual(LP.lightAt(s, LP.LIGHT.x, LP.LIGHT.y - 500), 0, 'out of range');
});

test('focusing reaches further but burns oil faster', function () {
  var s = LP.createNight(0, {}, 1), far = LP.LIGHT.y - 420;
  s.beam.a = -Math.PI / 2;
  assert.strictEqual(LP.lightAt(s, LP.LIGHT.x, far), 0);
  run(s, 1, { aim: -Math.PI / 2, focus: true });
  assert(LP.lightAt(s, LP.LIGHT.x, far) > 0, 'focused beam reaches far');
  var a = LP.createNight(0, {}, 1), b = LP.createNight(0, {}, 1);
  run(a, 5, { focus: false }); run(b, 5, { focus: true });
  assert(b.beam.oil < a.beam.oil - 5);
});

test('an empty lamp still glows, but only close by', function () {
  var s = LP.createNight(0, {}, 1);
  s.beam.oil = 0; s.beam.a = -Math.PI / 2;
  assert(LP.lightAt(s, LP.LIGHT.x, LP.LIGHT.y - 100) > 0);
  assert.strictEqual(LP.lightAt(s, LP.LIGHT.x, LP.LIGHT.y - 250), 0);
});

test('fog soaks up the beam', function () {
  var s = LP.createNight(0, {}, 1), clear = LP.lightAt(s, LP.LIGHT.x, LP.LIGHT.y - 250);
  s.fogs.push({ x: LP.LIGHT.x, y: LP.LIGHT.y - 180, r: 100, density: 0.7, seed: 0 });
  assert(LP.lightAt(s, LP.LIGHT.x, LP.LIGHT.y - 250) < clear * 0.6);
});

test('the lens turns at a limited speed, and gears make it faster', function () {
  var s = LP.createNight(0, {}, 1), g = LP.createNight(0, { gears: 3 }, 1);
  LP.step(s, 0.1, { aim: -0.2 }); LP.step(g, 0.1, { aim: -0.2 });
  assert(Math.abs(s.beam.a + Math.PI / 2 - LP.T.turn * 0.1) < 1e-9);
  assert(g.beam.a > s.beam.a);
});

test('pointing down to the west does not flip the beam east', function () {
  var s = LP.createNight(0, {}, 1);
  s.beam.a = -Math.PI + 0.1;
  LP.step(s, 0.1, { aim: Math.PI - 0.1 });
  assert(s.beam.a < -Math.PI + 0.1, 'kept turning west, got ' + s.beam.a);
});

test('ships in the light gain bearings and learn nearby rocks, ships in the dark lose them', function () {
  var s = LP.createNight(0, {}, 1);
  var sh = LP.spawnShip(s);
  sh.x = LP.LIGHT.x; sh.y = 280; sh.bearings = 0.5;
  s.rocks = [{ x: LP.LIGHT.x + 60, y: 240, r: 12, shape: [1], lit: 0 }];
  s.spawnLeft = 0; s.flashAt = 1e9;
  LP.step(s, 0.5, { aim: -Math.PI / 2 });
  assert(sh.bearings > 0.5);
  assert(sh.known[0], 'lookout saw the rock');
  var d = LP.createNight(0, {}, 1), sh2 = LP.spawnShip(d);
  d.flashAt = 1e9; sh2.x = 250; sh2.y = 330; sh2.bearings = 0.5;
  LP.step(d, 1, { aim: -0.1 });
  assert(sh2.bearings < 0.5);
});

test('a ship that knows a rock steers round it', function () {
  function sail(knows) {
    var s = LP.createNight(0, {}, 1);
    s.spawnLeft = 0; s.flashAt = 1e9; s.wind.x = 0; s.wind.y = 0;
    var sh = LP.spawnShip(s), h = LP.HARBOURS[0];
    sh.x = h.x; sh.y = 120; sh.heading = Math.PI / 2; sh.bearings = 1;
    s.rocks = [{ x: h.x, y: 280, r: 16, shape: [1], lit: 0 }];
    if (knows) sh.known[0] = true;
    for (var t = 0; t < 40 && !s.done; t += 1 / 30) {
      sh.bearings = 1; LP.step(s, 1 / 30, { aim: -0.05 }); s.events.length = 0;
      s.wind.x = 0; s.wind.y = 0;
    }
    return s;
  }
  var blind = sail(false), seen = sail(true);
  assert.strictEqual(blind.wrecked, 1, 'a ship that never saw the rock hits it');
  assert.strictEqual(seen.saved, 1, 'a ship that saw it gets home');
});

test('the foghorn steadies nearby ships and then needs time', function () {
  var s = LP.createNight(2, {}, 1), sh = LP.spawnShip(s);
  s.flashAt = 1e9; sh.x = 400; sh.y = 300; sh.bearings = 0.1;
  LP.step(s, 0.01, { horn: true, aim: -0.1 });
  assert(sh.bearings > 0.35);
  var b = sh.bearings;
  LP.step(s, 0.01, { horn: true, aim: -0.1 });
  assert(sh.bearings <= b, 'still cooling down');
});

test('survivors in the light are picked up by the lifeboat', function () {
  var s = LP.createNight(0, {}, 1);
  s.spawnLeft = 0; s.flashAt = 1e9;
  s.rafts.push({ x: LP.LIGHT.x, y: 300, time: 10, got: 0, type: 'dinghy' });
  run(s, 2, { aim: -Math.PI / 2 });
  assert.strictEqual(s.rescued, 1);
  assert(s.done);
  var d = LP.createNight(0, {}, 1);
  d.spawnLeft = 0; d.flashAt = 1e9;
  d.rafts.push({ x: 100, y: 200, time: 3, got: 0, type: 'dinghy' });
  run(d, 4, { aim: -0.1 });
  assert.strictEqual(d.lostRafts, 1);
});

test('every ship ends saved or wrecked, and the night ends', function () {
  for (var n = 0; n < 10; n++) {
    var s = LP.createNight(n, {}, 7 + n);
    run(s, 400, { turn: Math.sin(n) });
    assert(s.done, 'night ' + n + ' finished');
    assert.strictEqual(s.saved + s.wrecked, s.cfg.ships);
  }
});

test('stars follow the share of ships brought home', function () {
  var s = LP.createNight(0, {}, 1);
  s.saved = 5; assert.strictEqual(LP.score(s).stars, 3);
  s.saved = 4; assert.strictEqual(LP.score(s).stars, 2);
  s.saved = 2; s.rescued = 1; assert.strictEqual(LP.score(s).stars, 1);
  s.saved = 2; s.rescued = 0; assert.strictEqual(LP.score(s).passed, false);
});

test('upgrades cost more each level and stop at the max', function () {
  LP.UPGRADES.forEach(function (u) {
    for (var l = 1; l < u.max; l++) assert(u.cost[l] > u.cost[l - 1]);
    assert.strictEqual(LP.upgradeCost(u.id, u.max), null);
  });
});

test('balance: an attentive keeper beats doing nothing, and the first night is gentle', function () {
  var good = 0, idle = 0, first = 0;
  for (var k = 0; k < 6; k++) {
    good += sim.playNight(4, {}, 300 + k, sim.styles.good()).ratio;
    idle += sim.playNight(4, {}, 300 + k, sim.styles.idle()).ratio;
    first += sim.playNight(0, {}, 300 + k, sim.styles.casual()).ratio;
  }
  assert(good / 6 > idle / 6 + 0.3, 'keeping watch matters');
  assert(first / 6 > 0.7, 'night one is forgiving');
});

console.log('\n' + passed + ' tests passed');
