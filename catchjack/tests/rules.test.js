/* node catchjack/tests/rules.test.js */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

// A bot rider. skill = share of candy it goes for (a 7-year-old is not perfect).
function ride(li, skill, seed) {
  var r = R.newRun(li);
  if (skill === 0) r.track.items = r.track.items.filter(function (it) { return it.type !== 'candy'; });
  var rand = R.rng(seed || 1), plan = null;
  while (!r.over && r.t < 300) {
    var items = r.track.items, best = null;
    if (!plan || plan.z < r.z) {
      plan = null;
      for (var i = r.next; i < items.length && items[i].z < r.z + 25; i++) {
        var it = items[i];
        if (it.type === 'candy' && it.z > r.z + 3) { plan = rand() < skill ? it : { z: it.z, x: r.x }; break; }
      }
    }
    var goal = plan ? plan.x : r.x;
    // step aside from a bump right ahead
    for (var j = r.next; j < items.length && items[j].z < r.z + 8; j++) {
      if (items[j].type === 'bump' && Math.abs(items[j].x - goal) < 1 && rand() < skill) {
        var free = R.LANES.filter(function (x) { return !items.some(function (b) { return b.type === 'bump' && Math.abs(b.z - items[j].z) < 2 && b.x === x; }); });
        if (free.length) goal = free[0];
      }
    }
    R.steer(r, goal);
    if (skill > 0 && r.bellCd === 0 && R.gap(r) < 20) R.bell(r);
    R.tick(r, 1 / 30);
  }
  return r;
}

if (process.argv[2] === 'report') {
  R.LEVELS.forEach(function (L, li) {
    var line = L.name + ':';
    [0.3, 0.5, 0.6, 0.75, 0.9, 1].forEach(function (sk) {
      var w = 0, st = 0, t = 0;
      for (var s = 1; s <= 10; s++) { var r = ride(li, sk, s); if (r.won) { w++; st += r.stars; } t += r.t; }
      line += '  ' + sk + '→' + w + '/10 ★' + (w ? (st / w).toFixed(1) : '-') + ' ' + (t / 10).toFixed(0) + 's';
    });
    console.log(line);
  });
  process.exit(0);
}

test('each level is always the same road', function () {
  var a = R.makeTrack(2), b = R.makeTrack(2);
  assert.deepStrictEqual(a.items, b.items);
  assert.notDeepStrictEqual(R.makeTrack(1).items, a.items);
});

test('every level has every candy and each of its obstacles', function () {
  R.LEVELS.forEach(function (L, li) {
    var t = R.makeTrack(li);
    R.CANDY.forEach(function (c) { assert.ok(t.items.some(function (it) { return it.kind === c; }), L.name + ' has ' + c); });
    var bumps = t.items.filter(function (it) { return it.type === 'bump'; });
    L.bumps.forEach(function (b) { assert.ok(bumps.some(function (it) { return it.kind === b; }), L.name + ' has ' + b); });
  });
});

test('candy speeds Leah up, a hole slows her down', function () {
  var r = R.newRun(0);
  r.track.items = [{ z: 5, x: 0, type: 'candy', kind: 'plopp' }, { z: 60, x: 0, type: 'bump', kind: 'hole' }];
  for (var i = 0; i < 30; i++) R.tick(r, 1 / 30);
  assert.strictEqual(r.candies, 1);
  assert.strictEqual(r.bag.plopp, 1);
  assert.ok(r.speed > 12, 'boosted ' + r.speed);
  while (r.z < 61) R.tick(r, 1 / 30);
  for (i = 0; i < 6; i++) R.tick(r, 1 / 30);
  assert.strictEqual(r.bumps, 1);
  assert.ok(r.speed < 9, 'slowed ' + r.speed);
});

test('animals run across and reach their lane just as Leah gets there', function () {
  var it = { z: 100, x: 1.7, kind: 'squirrel', dir: 1 };
  assert.strictEqual(R.itemX(it, 100), 1.7);
  assert.ok(R.itemX(it, 75) < -R.ROAD, 'starts off the road');
  assert.strictEqual(R.itemX({ z: 5, x: 0, kind: 'rock' }, 0), 0);
});

test('steering is limited to the road', function () {
  var r = R.newRun(0);
  R.steer(r, 99);
  for (var i = 0; i < 60; i++) R.tick(r, 1 / 30);
  assert.strictEqual(r.x, R.EDGE);
});

test('the bell makes Jack wobble only when he is close, then waits', function () {
  var r = R.newRun(0); r.jz = 10;
  assert.strictEqual(R.bell(r), true);
  assert.ok(r.wobble > 0);
  assert.strictEqual(R.bell(r), false, 'cooldown');
  var far = R.newRun(0); far.jz = 100;
  assert.strictEqual(R.bell(far), false);
});

test('without candy Jack gets home first, on every level', function () {
  R.LEVELS.forEach(function (L, li) {
    var r = ride(li, 0);
    assert.ok(r.over && !r.won, L.name);
  });
});

test('balance: a decent kid catches Jack on level 1, a good rider on every level', function () {
  var wins = 0;
  for (var s = 1; s <= 10; s++) if (ride(0, 0.6, s).won) wins++;
  assert.ok(wins >= 8, 'level 1 at 60% skill: ' + wins + '/10');
  R.LEVELS.forEach(function (L, li) {
    var w = 0;
    for (var s2 = 1; s2 <= 6; s2++) if (ride(li, 0.9, s2).won) w++;
    assert.ok(w >= 5, L.name + ' at 90%: ' + w + '/6');
  });
});

test('three stars can be reached on every ride, and still take skill', function () {
  var hardThree = 0;
  R.LEVELS.forEach(function (L, li) {
    for (var s = 1; s <= 5; s++) assert.strictEqual(ride(li, 1, s).stars, 3, L.name + ' clean ride, seed ' + s);
    if (li >= 10) for (var s2 = 1; s2 <= 5; s2++) if (ride(li, 0.6, s2).stars === 3) hardThree++;
  });
  assert.ok(hardThree <= 5, 'a so-so rider rarely gets 3 stars on rides 11-20: ' + hardThree + '/50');
});

test('rides 11-20 open after ride 10 and are harder', function () {
  assert.strictEqual(R.LEVELS.length, 20);
  var save = R.freshSave();
  for (var i = 0; i < 10; i++) save.stars[i] = 1;
  assert.ok(R.unlocked(save, 10) && !R.unlocked(save, 11));
  assert.ok(R.LEVELS[10].jack > R.LEVELS[9].jack && R.LEVELS[19].len > R.LEVELS[9].len);
});

test('stars and unlocks', function () {
  var save = R.freshSave();
  assert.ok(R.unlocked(save, 0) && !R.unlocked(save, 1));
  var r = ride(0, 1);
  assert.ok(r.won && r.stars >= 1);
  var out = R.finishRun(save, r);
  assert.ok(out.unlockedNext);
  assert.ok(R.unlocked(save, 1));
  assert.strictEqual(save.best, r.stars);
});

console.log(passed + ' passed');
