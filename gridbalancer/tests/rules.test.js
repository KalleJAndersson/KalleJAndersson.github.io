/* Run: node gridbalancer/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var GK = require('../js/rules.js');
var solve = require('../tools/solve.js').solve;
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

var flat = { map: ['...', '.C.', '...'], allowed: ['solar', 'wind', 'battery'],
  sun: [0, 1, 1, 0], wind: [0.5, 0.5, 0.5, 0.5], base: [0, 0, 0, 0], demand: [1, 1, 1, 1],
  exportCap: 1, startCharge: 0, budget: 20, par: [10, 8] };

test('placement respects terrain, budget and toggling', function () {
  var pl = GK.newPlacement(flat);
  assert.ok(GK.place(flat, pl, 0, 0, 'solar').ok);
  assert.ok(!GK.place(flat, pl, 1, 1, 'wind').ok, 'no turbines in the city');
  assert.ok(GK.place(flat, pl, 1, 1, 'battery').ok);
  assert.strictEqual(GK.totalCost(flat, pl), GK.PIECES.solar.cost + GK.PIECES.battery.cost);
  var tight = Object.assign({}, flat, { budget: 4 });
  var p2 = GK.newPlacement(tight);
  assert.ok(GK.place(tight, p2, 0, 0, 'solar').ok);
  assert.ok(!GK.place(tight, p2, 1, 0, 'wind').ok, 'over budget');
  assert.ok(GK.remove(tight, p2, 0, 0));
  assert.strictEqual(GK.totalCost(tight, p2), 0);
});

test('sea tiles cost extra', function () {
  var lv = GK.LEVELS[2];
  assert.strictEqual(GK.pieceCost(lv, 0, 0, 'wind'), GK.PIECES.wind.cost + 2);
});

test('wake loss: neighbouring turbines lose 25% each', function () {
  var pl = { '1,1': 'wind' };
  assert.strictEqual(GK.wakeFactor(pl, 1, 1), 1);
  pl['0,1'] = 'wind'; pl['1,0'] = 'wind';
  assert.strictEqual(GK.wakeFactor(pl, 1, 1), 0.5);
  pl['1,2'] = 'wind'; pl['2,1'] = 'wind';
  assert.strictEqual(GK.wakeFactor(pl, 1, 1), 0);
});

test('blackout when short, battery covers the gap', function () {
  var pl = { '0,0': 'solar' }; // 1 MW at full sun, demand 1 all day
  var r = GK.simulate(flat, pl);
  assert.strictEqual(r.blackouts, 2); // hours 0 and 3 dark
  assert.ok(!r.stable);
});

test('battery charges from surplus and pays it back', function () {
  var lv = Object.assign({}, flat, { exportCap: 99, wind: [0, 0, 0, 0] });
  var pl = { '0,0': 'solar', '1,0': 'solar', '2,0': 'solar', '0,1': 'battery' };
  var r = GK.simulate(lv, pl);
  assert.ok(r.hours[1].flow > 0 && r.hours[3].flow < 0);
  assert.strictEqual(r.hours[0].status, 'blackout'); // started empty
  assert.strictEqual(r.hours[3].status, 'ok');
});

test('overload when surplus passes the line limit', function () {
  var lv = Object.assign({}, flat, { exportCap: 0.5, wind: [0, 0, 0, 0], demand: [0, 0, 0, 0] });
  var r = GK.simulate(lv, { '0,0': 'solar' });
  assert.strictEqual(r.overloads, 2);
  r = GK.simulate(lv, { '0,0': 'solar', '1,0': 'battery' });
  assert.strictEqual(r.overloads, 0, 'battery soaks it up');
});

test('storm wind switches turbines off', function () {
  var lv = Object.assign({}, flat, { wind: [0.5, 1.3, 0.5, 0.5], sun: [0, 0, 0, 0], exportCap: 99 });
  var r = GK.simulate(lv, { '0,0': 'wind' });
  assert.ok(r.hours[0].wind > 0);
  assert.strictEqual(r.hours[1].wind, 0);
  assert.ok(r.hours[1].storm);
});

test('stars follow par', function () {
  var lv = flat;
  assert.strictEqual(GK.stars(lv, { stable: false, cost: 1 }), 0);
  assert.strictEqual(GK.stars(lv, { stable: true, cost: 12 }), 1);
  assert.strictEqual(GK.stars(lv, { stable: true, cost: 10 }), 2);
  assert.strictEqual(GK.stars(lv, { stable: true, cost: 8 }), 3);
});

test('level data is well formed', function () {
  GK.LEVELS.forEach(function (lv) {
    var n = lv.demand.length;
    assert.strictEqual(lv.sun.length, n, lv.id + ' sun');
    assert.strictEqual(lv.wind.length, n, lv.id + ' wind');
    assert.strictEqual(lv.base.length, n, lv.id + ' base');
    lv.map.forEach(function (row) { assert.strictEqual(row.length, lv.map[0].length, lv.id + ' map'); });
    assert.ok(lv.par[1] <= lv.par[0] && lv.par[0] <= lv.budget, lv.id + ' par');
    assert.ok(!GK.simulate(lv, GK.newPlacement(lv)).stable, lv.id + ' should not be stable empty');
  });
});

test('every level has a known three-star solution within budget', function () {
  // tests/solutions.json was found with tools/solve.js
  var sol = require('./solutions.json');
  GK.LEVELS.forEach(function (lv) {
    var pl = GK.newPlacement(lv), want = sol[lv.id];
    assert.ok(want, lv.id + ' has no stored solution');
    for (var k in want) { var p = k.split(','); assert.ok(GK.place(lv, pl, +p[0], +p[1], want[k]).ok, lv.id + ' ' + k); }
    var r = GK.simulate(lv, pl);
    assert.ok(r.stable, lv.id + ' not stable');
    assert.strictEqual(GK.stars(lv, r), 3, lv.id + ' cost ' + r.cost + ' par ' + lv.par[1]);
  });
});

test('the solver finds a stable grid for a level', function () {
  var b = solve(GK.LEVELS[1], 3, 1);
  assert.ok(b && GK.simulate(GK.LEVELS[1], b.pl).stable);
});

console.log(passed + ' tests passed');
