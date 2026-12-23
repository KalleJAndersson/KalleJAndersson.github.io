/* node drawtheline/tests/rules.test.js   (SHOW=1 prints the times used to set gold and silver) */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

// A plain line down the middle of the road, stepping aside for rocks, with a slightly shaky finger.
function middle(lv, shake) {
  return lv.road.map(function (p, i) {
    var x = p[0], y = p[1];
    lv.things.forEach(function (o) {
      if (o[0] !== 'rock') return;
      var d = R.dist(x, y, o[1], o[2]);
      if (d > 60) return;
      var a = lv.road[Math.max(0, i - 1)], b = lv.road[Math.min(lv.road.length - 1, i + 1)], l = R.dist(a[0], a[1], b[0], b[1]) || 1;
      var nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, side = (o[1] - x) * nx + (o[2] - y) * ny > 0 ? -1 : 1;
      var push = (lv.w / 2 - 6) * (0.5 + 0.5 * Math.cos(d / 60 * Math.PI));
      x += nx * side * push; y += ny * side * push;
    });
    return [x + Math.sin(i * 1.3) * shake, y + Math.cos(i * 0.9) * shake];
  });
}
// Brakes in time for the sharp parts, and for sheep that would be in the way.
function wise(margin) {
  var limit = null;
  function basic(r) {
    if (!limit) {
      limit = r.line.bend.map(function (b, i) {
        var p = r.line.pts[i], oil = r.lv.things.some(function (o) { return o[0] === 'oil' && R.dist(p[0], p[1], o[1], o[2]) < 75; });
        return Math.sqrt(R.GRIP * margin * (oil ? 0.45 : 1) / Math.max(b, 1e-5));
      });
      for (var i = limit.length - 2; i >= 0; i--) limit[i] = Math.min(limit[i], Math.sqrt(limit[i + 1] * limit[i + 1] + 2 * R.BRAKE * 0.8 * R.STEP));
    }
    return r.v > limit[Math.min(limit.length - 1, Math.floor(r.d / R.STEP) + 1)];
  }
  return function (r) {
    if (basic(r)) return true;
    if (!r.lv.things.some(function (o) { return o[0] === 'sheep'; })) return false;
    var c = Object.assign({}, r, { events: [], done: r.done.slice() });
    for (var t = 0; t < 0.9 && !c.over; t += 1 / 60) { R.step(c, 1 / 60, basic(c)); if (c.events.some(function (e) { return e.type === 'crash'; })) return true; }
    return false;
  };
}
function race(n, line, brake) {
  var r = R.newRace(n, line);
  while (!r.over && r.t < 90) R.step(r, 1 / 60, brake(r));
  return r;
}

test('no road runs into another part of itself, and it stays on the map', function () {
  R.LEVELS.forEach(function (lv, n) {
    lv.road.forEach(function (a, i) {
      assert.ok(a[0] > 12 && a[0] < R.W - 12 && a[1] > 20 && a[1] < R.H - 10, 'level ' + (n + 1) + ' leaves the map at ' + a);
      for (var j = i + Math.ceil(lv.w * 2.2 / R.STEP); j < lv.road.length; j += 2) {
        assert.ok(R.dist(a[0], a[1], lv.road[j][0], lv.road[j][1]) > lv.w + 4, 'level ' + (n + 1) + ' meets itself at ' + a.map(Math.round) + ' / ' + lv.road[j].map(Math.round));
      }
    });
  });
});
test('a middle line with sensible braking wins three stars on every level', function () {
  R.LEVELS.forEach(function (lv, i) {
    var r = race(i + 1, middle(lv, 1), wise(0.8));
    if (process.env.SHOW) console.log(i + 1, 'length', r.line.length, 'wise', r.t.toFixed(2), 'spins', r.spins || 0, 'gold', lv.gold, 'silver', lv.silver);
    assert.strictEqual(R.stars(r), 3, 'level ' + (i + 1) + ' took ' + r.t.toFixed(1));
  });
});
test('never braking, or cutting straight across the grass, does not give three stars', function () {
  R.LEVELS.forEach(function (lv, i) {
    var wild = race(i + 1, middle(lv, 1), function () { return false; });
    var cut = race(i + 1, [lv.p[0], lv.p[lv.p.length - 1]], function () { return false; });
    if (process.env.SHOW) console.log(i + 1, 'never brakes', wild.t.toFixed(2), 'spins', wild.spins || 0, ' straight', cut.t.toFixed(2));
    if (i > 0) assert.ok(R.stars(wild) < 3, 'level ' + (i + 1) + ' without brakes');
    if (i !== 10) assert.strictEqual(R.stars(cut), 0, 'level ' + (i + 1) + ' straight');   // 11 is a straight road
  });
});
test('the flags must be passed in order', function () {
  var lv = R.LEVELS[1];
  assert.strictEqual(R.passed(lv, lv.road), lv.flags.length);
  assert.ok(R.passed(lv, lv.road.slice().reverse()) < lv.flags.length);
});
test('a line that stops short of the flag gets no stars', function () {
  var lv = R.LEVELS[0], half = lv.road.slice(0, lv.road.length >> 1);
  assert.ok(!R.reaches(lv, half));
  assert.strictEqual(R.stars(race(1, half, wise(0.8))), 0);
});
console.log(passed + ' passed');
