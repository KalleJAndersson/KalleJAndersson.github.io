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
        var full = sc.people.filter(function (p) { return R.featureCount(p) === 4; });
        assert.strictEqual(full.length, 1, 'seed ' + seed);
        assert.ok(full[0].isDermot);
        sc.people.forEach(function (p) {
          if (!p.isDermot) assert.ok(R.featureCount(p) <= lv.decoyFeatures, 'too Dermot-like');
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
          var ahead = p.y > d.y && p.y - d.y < 32 && Math.abs(p.x - d.x) < 15;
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

console.log('\n' + passed + ' tests passed');
