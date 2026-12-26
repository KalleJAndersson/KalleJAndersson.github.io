// Run with: node tests/rules.test.js
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');

var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok  ' + name); }

test('score starts at max and drops with time', function () {
  assert.strictEqual(R.levelScore(0, 0), R.SCORE.max);
  assert.ok(R.levelScore(10, 0) < R.levelScore(5, 0));
  assert.strictEqual(R.levelScore(10, 0), 1000 - 80);
});
test('penalties count as extra seconds', function () {
  assert.strictEqual(R.levelScore(10, 5), R.levelScore(15, 0));
});
test('score never goes below the floor', function () {
  assert.strictEqual(R.levelScore(9999, 0), R.SCORE.min);
});
test('score never increases as time passes', function () {
  var prev = Infinity;
  for (var t = 0; t < 300; t += 0.5) { var s = R.levelScore(t, 0); assert.ok(s <= prev); prev = s; }
});

test('same seed gives the same scene', function () {
  var a = R.generateScene(1, 1234), b = R.generateScene(1, 1234);
  assert.deepStrictEqual(a.dermot, b.dermot);
  assert.strictEqual(a.people.length, b.people.length);
});

for (var li = 0; li < R.LEVELS.length; li++) {
  (function (li) {
    var lv = R.LEVELS[li];
    test(lv.name + ': exactly one Dermot over 200 seeds, nobody else matches him', function () {
      for (var seed = 1; seed <= 200; seed++) {
        var sc = R.generateScene(li, seed * 7919);
        var full = sc.people.filter(function (p) { return R.featureCount(p) === 4 && !(p.copy && p.item === 'none'); });      // a robot has no tea
        assert.strictEqual(full.length, 1, 'seed ' + seed);
        assert.ok(full[0].isDermot);
        sc.people.forEach(function (p) {
          if (!p.isDermot && !p.copy) assert.ok(R.featureCount(p) <= lv.decoyFeatures, 'too Dermot-like');
        });
      }
    });
    test(lv.name + ': Dermot is inside the world and not behind a prop', function () {
      for (var seed = 1; seed <= 200; seed++) {
        var sc = R.generateScene(li, seed * 104729);
        var d = sc.dermot, box = R.dermotHitBox(d);
        assert.ok(box.x0 >= 0 && box.x1 <= R.WORLD.w && box.y0 >= 0 && box.y1 <= R.WORLD.h, 'seed ' + seed);
        sc.props.forEach(function (pr) {
          if (R.PROP_SIZES[pr.type].flat) return;
          assert.ok(!R.rectsOverlap(R.personRect(d), R.propRect(pr)), 'prop overlaps Dermot, seed ' + seed);
        });
      }
    });
    test(lv.name + ': nobody stands right in front of his face', function () {
      for (var seed = 1; seed <= 200; seed++) {
        var sc = R.generateScene(li, seed * 31337), d = sc.dermot;
        sc.people.forEach(function (p) {
          if (p === d) return;
          var k = lv.size || 1, ahead = lv.float ? p.y > d.y && Math.hypot(p.x - d.x, p.y - d.y) < 34 : p.y > d.y && p.y - d.y < 32 * k && Math.abs(p.x - d.x) < 15 * k;
          assert.ok(!ahead, 'seed ' + seed);
        });
      }
    });
    test(lv.name + ': crowd is roughly the size the level asks for, with lookalikes', function () {
      var sc = R.generateScene(li, 42);
      assert.ok(sc.people.length > lv.count * 0.85, sc.people.length + ' people');
      var decoys = sc.people.filter(function (p) { return p.decoy; }).length;
      assert.ok(decoys >= lv.decoys * 0.6, decoys + ' decoys');
    });
  })(li);
}

test('hit test: clicking Dermot works, clicking away does not', function () {
  var sc = R.generateScene(2, 99), d = sc.dermot;
  assert.ok(R.hitTest(sc, d.x, d.y - 36));   // face
  assert.ok(R.hitTest(sc, d.x, d.y - 45));   // hat
  assert.ok(!R.hitTest(sc, d.x + 40, d.y));
  assert.ok(!R.hitTest(sc, d.x, d.y - 80));
});
test('hint circle always contains Dermot', function () {
  for (var seed = 1; seed < 300; seed++) {
    var sc = R.generateScene(seed % R.LEVELS.length, seed), h = R.hintCircle(sc, R.makeRng(seed));
    assert.ok(Math.hypot(h.x - sc.dermot.x, h.y - (sc.dermot.y - 24)) <= h.r, 'seed ' + seed);
  }
});

test('42 places, and each has its own id, picture and icon', function () {
  assert.strictEqual(R.LEVELS.length, 42);
  global.self = { DermotRules: R }; require('../js/places.js'); require('../js/places2.js'); var P = global.self.DermotPlaces, ids = {};
  R.LEVELS.forEach(function (l, i) { assert.ok(!ids[l.id] && l.icon, l.name); ids[l.id] = 1; if (i >= 10) assert.ok(P.GROUNDS[l.id], l.name + ' has no ground'); if (i >= 22) Object.keys(l.props).forEach(function (k) { assert.ok(P.PROPS[k] || ['bench', 'speaker', 'lamp', 'kiosk', 'crates', 'balloons'].indexOf(k) >= 0, k + ' has no picture'); }); });
  delete global.self;
});
test('the later the place, the more lookalikes, unless the place makes it hard in another way', function () {
  var other = ['dark', 'move', 'fog', 'lights', 'photo', 'float', 'copies'], most = 0;
  R.LEVELS.forEach(function (l, i) {
    if (i === 10 || i === 22) most = 0;       // each batch of places starts a little easier
    if (other.some(function (k) { return l[k]; })) return;
    assert.ok(l.decoys >= most, l.name); most = l.decoys;
  });
});
test('in the stadium everybody has a seat of their own', function () {
  var sc = R.generateScene(11, 5), seen = {};
  sc.people.forEach(function (p) { var k = p.x + ',' + p.y; assert.ok(!seen[k]); seen[k] = 1; });
});
test('swimmers are in the pool, and now and then Dermot is one of them', function () {
  var wet = 0; for (var s = 1; s < 80; s++) { var sc = R.generateScene(10, s * 31); if (sc.dermot.swim) wet++; assert.ok(sc.people.filter(function (p) { return p.swim; }).length > 10); }
  assert.ok(wet > 2 && wet < 60, wet);
});
function at(id) { for (var i = 0; i < R.LEVELS.length; i++) if (R.LEVELS[i].id === id) return i; }
test('in the old photograph nobody else has his four shapes, whatever the colour', function () {
  for (var s = 1; s < 150; s++) R.generateScene(at('photo'), s * 77).people.forEach(function (p) { assert.ok(p.isDermot || R.shapeCount(p) < 4); });
});
test('in the marathon and at the crossing everybody walks, stays on the map, and no prop can hide Dermot', function () {
  ['marathon', 'crossing'].forEach(function (id) {
    for (var s = 1; s < 60; s++) {
      var sc = R.generateScene(at(id), s * 13), x = sc.dermot.x;
      assert.ok(sc.props.every(function (p) { return p.y < sc.dermot.y - 48; }));
      for (var t = 0; t < 120; t += 7.3) {
        R.stroll(sc, t);
        sc.people.forEach(function (p) { assert.ok(p.x >= 29 && p.x <= R.WORLD.w - 29); });
        assert.ok(R.hitTest(sc, sc.dermot.x, sc.dermot.y - 30));
      }
      R.stroll(sc, 0); assert.ok(Math.abs(sc.dermot.x - x) < 1e-6);
    }
  });
});
test('a floating Dermot is hit on his hat, whichever way up he is', function () {
  for (var s = 1; s < 80; s++) {
    var sc = R.generateScene(at('orbit'), s * 19), d = sc.dermot;
    assert.ok(R.hitTest(sc, d.x + 20 * Math.sin(d.turn), d.y - 24 - 20 * Math.cos(d.turn)));
    assert.ok(!R.hitTest(sc, d.x + 45 * Math.sin(d.turn), d.y - 24 - 45 * Math.cos(d.turn)));
  }
});
test('forty robots, and nobody stands in front of the real mug', function () {
  for (var s = 1; s < 80; s++) {
    var sc = R.generateScene(at('factory'), s * 23), d = sc.dermot;
    assert.ok(sc.people.filter(function (p) { return p.copy; }).length > 30); assert.strictEqual(d.item, 'mug');
    sc.people.forEach(function (p) { assert.ok(p === d || !(p.y > d.y && p.y - d.y < 32 && Math.abs(p.x - d.x) < 24)); });
  }
});
test('the total: an old total stands for the first ten places until they add up to more', function () {
  assert.strictEqual(R.totalOf({}, 0, 10), 0); assert.strictEqual(R.totalOf({ beach: 900, pool: 800 }, 7000, 10), 7800);
  var all = {}; R.LEVELS.forEach(function (l) { all[l.id] = 900; }); assert.strictEqual(R.totalOf(all, 7000, 10), 42 * 900);
});

console.log('\n' + passed + ' tests passed');
