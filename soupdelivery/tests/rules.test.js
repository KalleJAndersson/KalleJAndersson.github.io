/* node soupdelivery/tests/rules.test.js */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

// A driver who looks ahead: lets go before bends and bumps, steers round things.
// care: how much tilt they allow, 0.4 is the brim of a full pot.
function drive(n, care, fast) {
  var r = R.newRun(n), want = 0;
  while (!r.over && r.t < 120) {
    var limit = R.VMAX;
    if (!fast) {
      for (var d = 0; d < 26; d += 1) {
        var c = Math.abs(R.curveAt(r.lv, r.s + d));
        if (c > 0.0005) limit = Math.min(limit, Math.sqrt(care / (R.SIDE_K * c) + 2 * 5 * d));
      }
      want = 0;
      var next = null;
      r.things.forEach(function (o) {
        var gap = o.s - r.s;
        if (gap < 0 || gap > 22) return;
        if (o.k.wide) limit = Math.min(limit, Math.sqrt(50 + 2 * 5 * gap));
        else if (!next || gap < next.s - r.s) next = o;
      });
      if (next) want = next.x > 0 ? next.x - 0.62 : next.x + 0.62;
      want = Math.max(-0.8, Math.min(0.8, want));
    }
    // the thumb slides, it does not jump
    r.hand = (r.hand || 0) + Math.max(-1.2 / 60, Math.min(1.2 / 60, want - (r.hand || 0)));
    R.step(r, 1 / 60, r.v < limit, r.hand);
  }
  return r;
}

test('every route can be driven for three stars, without being perfect', function () {
  R.LEVELS.forEach(function (lv, i) {
    var best = [0.2, 0.25, 0.3, 0.35, 0.4].map(function (c) { return drive(i + 1, c); });
    if (process.env.SHOW) console.log(i + 1, lv.length, 'par', lv.par, best.map(function (r) { return r.t.toFixed(1) + 's/' + R.percent(r) + '%/' + r.stars; }).join('  '));
    assert.ok(best.some(function (r) { return r.stars === 3 && r.t < lv.par * 0.97; }), 'level ' + (i + 1));
  });
});
test('flooring it all the way loses the soup from level 2 on', function () {
  R.LEVELS.forEach(function (lv, i) {
    var r = drive(i + 1, 1, true);
    if (process.env.SHOW) console.log(i + 1, 'floored', r.t.toFixed(1), R.percent(r) + '%', r.stars);
    if (i > 0) assert.ok(r.stars < 3, 'level ' + (i + 1));
    if (i > 6) assert.strictEqual(r.stars, 0, 'level ' + (i + 1));
  });
});
test('a parked car keeps its soup, and soup never comes back', function () {
  var r = R.newRun(1), low = 1;
  for (var i = 0; i < 600; i++) R.step(r, 1 / 60, false, 0);
  assert.strictEqual(r.soup, 1); assert.strictEqual(r.s, 0);
  for (i = 0; i < 1200 && !r.over; i++) { R.step(r, 1 / 60, i % 60 < 40, Math.sin(i / 9)); assert.ok(r.soup <= low); low = r.soup; }
  assert.ok(low < 1);
});
test('things stand on the road, inside the route', function () {
  R.LEVELS.forEach(function (lv) { lv.things.forEach(function (o) { assert.ok(o[0] > 20 && o[0] < lv.length - 5 && Math.abs(o[1]) <= 0.5); }); });
});
test('no cats for a clean run, one from the first spill, never more than six', function () {
  var r = R.newRun(1), seen = [1, 0.99, 0.98, 0.9, 0.75, 0.5, 0].map(function (k) { r.soup = k; return R.cats(r); });
  assert.deepStrictEqual(seen, [0, 0, 1, 2, 3, 6, 6]);
});
console.log(passed + ' passed');
