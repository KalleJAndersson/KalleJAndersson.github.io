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
    var limit = R.VMAX, lv = r.lv, room = 0;
    if (!fast) {
      for (var d = 0; d < 44; d += 1) {
        var c = Math.abs(R.curveAt(lv, r.s + d)), w = Math.abs(R.windAt(lv, r.s + d));
        if (d) room += R.iceAt(lv, r.s + d) ? 0.25 : 1;          // brakes hardly bite on ice
        if (c > 0.0005) limit = Math.min(limit, Math.sqrt(care / (R.SIDE_K * c) + 2 * 5 * room));
        if (w > 1) limit = Math.min(limit, Math.sqrt(Math.pow(care * R.VMAX / (w * 0.02), 2) + 2 * 5 * room));
      }
      want = 0;
      var next = null;
      r.things.forEach(function (o) {
        var gap = o.s - r.s;
        if (gap < 0 || gap > (o.k.v < 0 ? 30 : 22)) return;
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
test('twice the 12 roads there were: gusts, ice, bikes and ducks', function () {
  assert.ok(R.LEVELS.length >= 24);
  R.LEVELS.forEach(function (lv, i) { (lv.ice || []).concat(lv.wind || []).forEach(function (z) { assert.ok(z[0] > 20 && z[0] < z[1] && z[1] < lv.length, 'level ' + (i + 1)); }); });
});
test('a bike comes towards you and can be hit, or passed on the other side', function () {
  function ride(x) { var r = R.newRun(1), hit = false; r.things = [{ s: 60, x: 0.4, x0: 0.4, kind: 'bike', k: { r: 0.36, v: -4 }, phase: 0, done: false }]; for (var i = 0; i < 900; i++) { R.step(r, 1 / 60, true, x); hit = hit || r.events.some(function (e) { return e.type === 'crash'; }); } return hit; }
  assert.strictEqual(ride(0.4), true); assert.strictEqual(ride(-0.4), false);
});
test('ice makes the brakes weak, wind pushes sideways, thick soup calms down faster', function () {
  function stop(ice) { var r = R.newRun(1); r.lv = Object.assign({}, r.lv, { ice: ice ? [[0, 200]] : [] }); r.v = 12; for (var i = 0; i < 30; i++) R.step(r, 1 / 60, false, 0); return r.v; }
  assert.ok(stop(true) > stop(false) + 2);
  var r = R.newRun(1); r.lv = Object.assign({}, r.lv, { wind: [[0, 100, 17]] }); r.s = 40; r.v = 12; for (var i = 0; i < 30; i++) R.step(r, 1 / 60, true, 0); assert.ok(r.x > 0.03, r.x);
  function calm(thick) { var r = R.newRun(1); r.lv = Object.assign({}, r.lv, { thick: thick }); r.side = 0.3; for (var i = 0; i < 90; i++) R.step(r, 1 / 60, false, 0); return Math.abs(r.side) + Math.abs(r.vside); }
  assert.ok(calm(3) < calm(0.5));
});
test('no cats for a clean run, one from the first spill, never more than six', function () {
  var r = R.newRun(1), seen = [1, 0.99, 0.98, 0.9, 0.75, 0.5, 0].map(function (k) { r.soup = k; return R.cats(r); });
  assert.deepStrictEqual(seen, [0, 0, 1, 2, 3, 6, 6]);
});
console.log(passed + ' passed');
