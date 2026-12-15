/* Run: node sinkingship/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var SR = require('../js/rules.js');
var sim = require('../tools/sim.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function run(s, sec) { for (var i = 0; i < sec * 2 && !s.over; i++) SR.step(s, 0.5); }

test('every scenario starts dry, level and with all doors open', function () {
  SR.LEVELS.forEach(function (L, i) {
    var s = SR.newGame(i);
    assert.strictEqual(s.pax.length, L.passengers);
    assert.ok(s.h.every(function (h) { return h === 0; }));
    assert.ok(s.doors[2].every(Boolean) && s.doors[3].every(Boolean));
    assert.ok(s.pax.every(function (p) { return p.state === 'cabin' && p.r >= 1; }));
  });
});

test('the same scenario plays out the same way every time', function () {
  var a = sim.run(1, 'good').result, b = sim.run(1, 'good').result;
  assert.deepStrictEqual(a, b);
});

test('water comes in only through the breaches at first', function () {
  var s = SR.newGame(0);
  run(s, 3);
  assert.ok(s.h[0] > 0 && s.h[1] > 0);
  for (var c = 4; c < SR.NC; c++) assert.ok(s.h[c] < 0.01, 'col ' + c + ' ' + s.h[c]);
});

test('an open door lets water through, a closed one only leaks', function () {
  function after(close) {
    var s = SR.newGame(0, { breaches: [{ col: 0, size: 0.06 }], vf: 999 });
    if (close) { SR.toggleDoor(s, 2, 0); SR.toggleDoor(s, 3, 0); }
    run(s, 60);
    return s.h[1];
  }
  var open = after(false), shut = after(true);
  assert.ok(open > 0.3, 'open ' + open);
  assert.ok(shut < open / 3, 'shut ' + shut + ' vs ' + open);
});

test('water that rises above the bulkheads spills into the next compartment', function () {
  var s = SR.newGame(0, { breaches: [], vf: 999 });
  for (var r = 2; r <= 3; r++) for (var i = 0; i < SR.NC - 1; i++) s.doors[r][i] = false;
  s.h[3] = 2.8;
  run(s, 20);
  assert.ok(s.h[2] > 0.3 && s.h[4] > 0.3);
  assert.ok(s.h[3] < 2.8);
});

test('a flooded engine room cuts the power and stops the pumps', function () {
  var s = SR.newGame(2);
  s.h[s.level.engine] = 1.5;
  SR.setPump(s, 0, 0);
  s.h[0] = 0.5;
  run(s, 10);
  assert.strictEqual(s.power, false);
  assert.ok(s.events.some(function (e) { return e.type === 'power'; }));
});

test('pumps lower the water once they are set up', function () {
  var s = SR.newGame(0, { breaches: [], vf: 999 });
  s.h[7] = 0.6;
  SR.setPump(s, 0, 7);
  run(s, 4);
  assert.ok(Math.abs(s.volume - 0.6) < 0.01, 'still moving into place');
  run(s, 10);
  assert.ok(s.volume < 0.45);
});

test('stewards wake every cabin in a compartment', function () {
  var s = SR.newGame(0, { autoAlert: 0 });
  var col = s.pax[0].c;
  assert.ok(SR.sendSteward(s, col));
  run(s, 12);
  s.pax.forEach(function (p, i) { if (SR.newGame(0).pax[i].c === col) assert.notStrictEqual(p.state, 'cabin'); });
});

test('people behind closed doors with no stairway are trapped', function () {
  var L = SR.LEVELS[0], noStair = -1;
  for (var c = 1; c < SR.NC - 1; c++) if (L.stairs.indexOf(c) < 0) { noStair = c; break; }
  var s = SR.newGame(0, { breaches: [], vf: 999 });
  s.doors[3][noStair - 1] = false; s.doors[3][noStair] = false;
  var d = SR.distances(s);
  assert.strictEqual(d[3][noStair], Infinity);
  assert.ok(d[2][noStair] < Infinity);
});

test('boats fill up and get away when lowered', function () {
  var s = SR.newGame(0, { breaches: [], vf: 999, rescueAt: 9999 });
  s.pax.forEach(function (p) { p.state = 'move'; });
  run(s, 60);
  var b = s.boats[0];
  assert.ok(b.load > 0);
  assert.ok(SR.launchBoat(s, 0));
  assert.strictEqual(b.state, 'lowering');
  run(s, SR.LOWER_TIME + 1);
  assert.strictEqual(b.state, 'away');
  assert.ok(!SR.launchBoat(s, 0));
});

test('with nobody at the helm the ship sinks before help arrives on every night', function () {
  SR.LEVELS.forEach(function (L, i) {
    var r = sim.run(i, 'idle').result;
    assert.ok(r.foundered && !r.rescued, L.name);
    assert.strictEqual(r.stars, 0);
  });
});

test('good seamanship beats just launching full boats', function () {
  SR.LEVELS.forEach(function (L, i) {
    var basic = sim.run(i, 'basic').result, good = sim.run(i, 'good').result;
    assert.ok(good.saved > basic.saved, L.name + ' good ' + good.saved + ' basic ' + basic.saved);
    assert.ok(good.stars >= 2, L.name + ' good stars ' + good.stars);
  });
});

test('nobody is counted twice', function () {
  SR.LEVELS.forEach(function (L, i) {
    ['idle', 'basic', 'good'].forEach(function (k) {
      var r = sim.run(i, k).result;
      assert.strictEqual(r.saved + r.lost, r.total);
      assert.ok(r.saved >= 0 && r.saved <= r.total);
    });
  });
});

console.log(passed + ' tests passed');
