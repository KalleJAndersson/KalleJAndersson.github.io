/* Run: node mazerunner/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var MJ = require('../js/rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

test('same seed gives the same maze', function () {
  var c = MJ.levelConfig(5);
  assert.strictEqual(JSON.stringify(MJ.makeMaze(c, 9)), JSON.stringify(MJ.makeMaze(c, 9)));
});

test('every level builds escapable mazes whose plan only uses allowed moves', function () {
  for (var n = 1; n <= MJ.LEVELS.length + 4; n++) {
    var c = MJ.levelConfig(n);
    for (var s = 1; s <= 25; s++) {
      var m = MJ.makeMaze(c, s);
      assert(m && m.path, 'level ' + n + ' seed ' + s + ' has a route');
      m.plan.forEach(function (mv) { assert(c.moves.indexOf(mv) >= 0, 'level ' + n + ' uses ' + mv); });
      var r = MJ.simulate(m, m.plan);
      assert(r.ok, 'level ' + n + ' seed ' + s + ' expected plan escapes: ' + r.reason);
      assert.strictEqual(r.extra, 0);
    }
  }
});

test('levels 1-2 only ever need left and right', function () {
  [1, 2].forEach(function (n) {
    for (var s = 1; s <= 40; s++) MJ.makeMaze(MJ.levelConfig(n), s).plan.forEach(function (mv) {
      assert(mv === 'left' || mv === 'right');
    });
  });
});

test('each obstacle type of a level appears on the route', function () {
  for (var n = 4; n <= MJ.LEVELS.length; n++) {
    var c = MJ.levelConfig(n), m = MJ.makeMaze(c, 3), need = {};
    c.moves.forEach(function (mv) { if (MJ.MOVES[mv].obstacle) need[mv] = true; });
    Object.keys(need).forEach(function (mv) { assert(m.plan.indexOf(mv) >= 0, 'level ' + n + ' needs ' + mv); });
  }
});

test('each new move arrives with its own world, and all moves are in play from world 5', function () {
  ['jump', 'duck', 'climb', 'wait'].forEach(function (mv, k) {
    var first = 0;
    for (var n = 1; n <= MJ.LEVELS.length; n++) if (!first && MJ.levelConfig(n).moves.indexOf(mv) >= 0) first = n;
    assert.strictEqual(first, 5 + 4 * k, mv + ' first appears on level ' + first);
  });
  for (var n = 17; n <= MJ.LEVELS.length; n++) assert.strictEqual(MJ.levelConfig(n).moves.length, 7);
});

test('plans get longer as levels go up', function () {
  function avg(n) { var t = 0; for (var s = 1; s <= 20; s++) t += MJ.makeMaze(MJ.levelConfig(n), s).plan.length; return t / 20; }
  // Random mazes wobble a little from level to level, so allow a small dip between two
  // neighbours, but every world must be clearly longer than the one before.
  var prev = 0, world = [], prevWorld = 0;
  for (var n = 1; n <= MJ.LEVELS.length; n++) {
    var a = avg(n); assert(a >= prev - 0.75, 'level ' + n + ' ' + a + ' < ' + prev); prev = a;
    world.push(a);
    if (world.length === MJ.LEVELS_PER_WORLD) {
      var w = world.reduce(function (x, y) { return x + y; }) / world.length;
      assert(w > prevWorld, 'world ending at level ' + n + ' ' + w + ' <= ' + prevWorld);
      prevWorld = w; world = [];
    }
  }
});

test('any single wrong move gets you caught at that move', function () {
  for (var n = 1; n <= MJ.LEVELS.length; n++) {
    var c = MJ.levelConfig(n), m = MJ.makeMaze(c, 11);
    m.plan.forEach(function (mv, i) {
      c.moves.forEach(function (other) {
        if (other === mv) return;
        var p = m.plan.slice(); p[i] = other;
        var r = MJ.simulate(m, p);
        assert(!r.ok, 'level ' + n + ' move ' + i + ' ' + mv + '->' + other + ' should fail');
        assert.strictEqual(r.failedAt, i, 'fails at the wrong move');
        assert.strictEqual(r.steps[r.steps.length - 1].k, 'scare');
      });
    });
  }
});

test('there are 40 levels in 10 themed worlds of 4, and every theme has a monster', function () {
  assert.strictEqual(MJ.LEVELS.length, 40);
  assert.strictEqual(MJ.WORLDS.length, 10);
  var seen = {};
  MJ.LEVELS.forEach(function (c, i) {
    var w = Math.floor(i / 4);
    assert.strictEqual(c.theme, MJ.WORLDS[w].theme, 'level ' + (i + 1));
    seen[c.theme] = true;
  });
  assert.strictEqual(Object.keys(seen).length, 10);
  MJ.LEVELS.forEach(function (c, i) { assert(MJ.THEMES[c.theme] && MJ.THEMES[c.theme].monster, 'level ' + (i + 1)); });
});

test('a theme with a favourite obstacle puts more of it on the route', function () {
  for (var n = 9; n <= MJ.LEVELS.length; n++) {
    var c = MJ.levelConfig(n);
    if (!c.favor) continue;
    var fav = 0, total = 0, mv = MJ.OBSTACLES[c.favor].move;
    for (var s = 1; s <= 20; s++) MJ.makeMaze(c, s).plan.forEach(function (p) {
      if (MJ.MOVES[p].obstacle) { total++; if (p === mv) fav++; }
    });
    assert(fav / total > 0.35, 'level ' + n + ' ' + c.favor + ' share ' + (fav / total).toFixed(2));
  }
});

test('level 11 onwards keep the map at most 10 cells tall (readable on a sideways phone)', function () {
  for (var n = 11; n <= MJ.LEVELS.length + 6; n++) assert(MJ.levelConfig(n).h <= 10, 'level ' + n);
});

test('a plan that is too short fails after its last move', function () {
  var m = MJ.makeMaze(MJ.levelConfig(3), 4), p = m.plan.slice(0, -1);
  var r = MJ.simulate(m, p);
  assert(!r.ok); assert.strictEqual(r.failedAt, p.length);
});

test('scoring rewards faster memorizing and flawless runs', function () {
  var c = MJ.levelConfig(3);
  var fast = MJ.score(c, 6, 2, 0), slow = MJ.score(c, 6, 12, 0), late = MJ.score(c, 6, 99, 1);
  assert(fast.total > slow.total);
  assert.strictEqual(late.memory, 0); assert.strictEqual(late.flawless, 0);
  assert.strictEqual(late.total, late.base);
});


test('relay legs share the route evenly and rotate who starts', function () {
  var legs = MJ.relayLegs(8, 3, 0);
  assert.deepStrictEqual(legs.map(function (l) { return l.n; }), [3, 3, 2]);
  assert.deepStrictEqual(legs.map(function (l) { return l.from; }), [0, 3, 6]);
  assert.deepStrictEqual(MJ.relayLegs(8, 3, 1).map(function (l) { return l.p; }), [1, 2, 0]);
  // more runners than moves: one move each, the rest sit out
  var few = MJ.relayLegs(2, 4, 3);
  assert.deepStrictEqual(few.map(function (l) { return [l.p, l.n]; }), [[3, 1], [0, 1]]);
  for (var len = 1; len <= 30; len++) for (var r = 2; r <= 6; r++) {
    var L = MJ.relayLegs(len, r, len), sum = 0;
    L.forEach(function (l) { assert(l.n >= 1); sum += l.n; });
    assert.strictEqual(sum, len);
  }
  assert.strictEqual(MJ.legOf(legs, 0), 0);
  assert.strictEqual(MJ.legOf(legs, 2), 0);
  assert.strictEqual(MJ.legOf(legs, 3), 1);
  assert.strictEqual(MJ.legOf(legs, 7), 2);
  assert.strictEqual(MJ.legOf(legs, 99), 2);
});
test('tall mazes (phone held upright) escape and need about as many moves as the wide ones', function () {
  for (var n = 1; n <= MJ.LEVELS.length + 2; n++) {
    var c = MJ.levelConfig(n), t = MJ.tallConfig(c), wide = 0, tall = 0;
    assert(t.w <= t.h, 'level ' + n + ' is not wider than tall');
    for (var s = 1; s <= 12; s++) {
      var m = MJ.makeMaze(t, s);
      assert(MJ.simulate(m, m.plan).ok, 'tall level ' + n + ' seed ' + s + ' escapes');
      m.plan.forEach(function (mv) { assert(c.moves.indexOf(mv) >= 0, 'tall level ' + n + ' uses ' + mv); });
      tall += m.plan.length; wide += MJ.makeMaze(c, s).plan.length;
    }
    assert(Math.abs(tall - wide) <= Math.max(6, wide * 0.15), 'level ' + n + ': tall ' + tall + ' vs wide ' + wide);
  }
});
test('junctions are exactly the spots on the route where a turn is planned', function () {
  for (var n = 1; n <= 12; n++) for (var s = 1; s <= 10; s++) {
    var m = MJ.makeMaze(MJ.levelConfig(n), s), at = {};
    MJ.junctions(m).forEach(function (p) { at[MJ.key(p.x, p.y)] = true; });
    var onRoute = m.path.filter(function (p) { return at[MJ.key(p.x, p.y)]; }).length;
    var turns = m.plan.filter(function (mv) { return MJ.MOVES[mv].turn !== undefined; }).length;
    assert.strictEqual(onRoute, turns, 'level ' + n + ' seed ' + s);
  }
});
console.log(passed + ' tests passed');
