/* Run: node antbridge/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var TT = require('../js/rules.js');
var SOL = require('../tools/solutions.js');
var B = require('../tools/sim.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function level(id) { return TT.LEVELS.find(function (l) { return l.id === id; }); }

test('every level has a reference bridge that gets everyone home within par', function () {
  TT.LEVELS.forEach(function (lv) {
    var r = B.build(lv, SOL[lv.id]);
    assert.deepStrictEqual(r.errs, [], lv.id + ' reference bridge could not be built');
    var res = TT.runHeadless(lv, r.build);
    assert(res.pass, lv.id + ' reference bridge fails: ' + JSON.stringify(res));
    assert.strictEqual(res.home, res.total, lv.id + ' lost ants');
    assert(res.cost <= lv.par, lv.id + ' costs ' + res.cost + ' but par is ' + lv.par);
    assert(res.peak < 0.97, lv.id + ' reference bridge is too close to breaking: ' + res.peak.toFixed(2));
    assert.strictEqual(res.stars, 3);
  });
});

test('levels are well formed', function () {
  TT.LEVELS.forEach(function (lv) {
    assert(lv.par < lv.budget, lv.id + ' par must be under budget');
    assert(lv.need <= lv.ants.length && lv.need > 0);
    TT.anchorsOf(lv).forEach(function (a) { assert.strictEqual(a.x % TT.GRID, 0); assert.strictEqual(a.y % TT.GRID, 0); });
    assert(lv.left.x < lv.right.x);
  });
  var ids = TT.LEVELS.map(function (l) { return l.id; });
  assert.strictEqual(new Set(ids).size, ids.length);
});

test('with no bridge the ants wait at the edge and nobody arrives', function () {
  var lv = level('crack'), res = TT.runHeadless(lv, TT.newBuild(lv));
  assert.strictEqual(res.home, 0); assert.strictEqual(res.lost, 0); assert.strictEqual(res.waiting, 3);
  assert(!res.pass); assert.strictEqual(res.stars, 0);
  assert(res.time < 60, 'a stuck run should end on its own');
});

test('a plain chain of twigs is not a bridge', function () {
  ['puddle', 'gutter'].forEach(function (id) {
    var lv = level(id), xs = id === 'puddle' ? [400, 480, 560] : [360, 440, 520, 600], path = ['twig'];
    xs.forEach(function (x) { path.push(x, lv.left.y); });
    var res = TT.runHeadless(lv, B.build(lv, [path]).build);
    assert(!res.pass, id + ' should collapse'); assert(res.snaps > 0);
  });
});

test('pine needles cannot hold the cargo level on their own (twigs are needed at the ends)', function () {
  var lv = level('cargo');
  var weak = SOL.cargo.filter(function (p) { return p[0].charAt(0) !== '='; });
  assert(!TT.runHeadless(lv, B.build(lv, weak).build).pass);
});

test('the beetle must arrive on the beetle level', function () {
  var lv = level('beetle'), b = B.build(lv, SOL.beetle).build, sim = TT.createSim(lv, b);
  while (!sim.done) TT.step(sim);
  var r = TT.result(sim);
  assert(r.beetleHome && r.pass);
  sim.ants.forEach(function (a) { if (a.kind === 'b') a.state = 'lost'; });
  assert(!TT.result(sim).pass, 'losing the beetle should fail the job');
});

test('ants slip on slopes steeper than 55 degrees', function () {
  var lv = level('uphill'), b = TT.newBuild(lv);
  assert(TT.addBeam(b, lv, 340, 400, 360, 340, 'twig').ok); // about 72 degrees up
  var res = TT.runHeadless(lv, b);
  assert.strictEqual(res.home, 0);
  assert(res.falls.indexOf('steep') >= 0);
});

test('silk only pulls: a silk strut carries no push', function () {
  var lv = level('stem'), b = TT.newBuild(lv);
  TT.addBeam(b, lv, 320, 360, 400, 360, 'twig');
  TT.addBeam(b, lv, 360, 180, 400, 360, 'silk');
  var sim = TT.createSim(lv, b);
  for (var i = 0; i < 30; i++) { sim.done = false; TT.step(sim); }
  sim.beams.forEach(function (bm) { if (bm.mat === 'silk') assert(bm.force >= -1e-6, 'silk pushed with ' + bm.force); });
});

test('beam placement rules', function () {
  var lv = level('puddle'), b = TT.newBuild(lv);
  assert.strictEqual(TT.checkBeam(b, lv, 420, 300, 480, 300, 'twig').reason, 'Start from a pin or a joint.');
  assert(/at most 100/.test(TT.checkBeam(b, lv, 400, 340, 520, 340, 'twig').reason));
  assert(/ground/.test(TT.checkBeam(b, lv, 400, 340, 360, 380, 'twig').reason));
  assert(/not available/.test(TT.checkBeam(b, lv, 400, 340, 440, 300, 'silk').reason));
  assert(TT.addBeam(b, lv, 401, 338, 479, 343, 'twig').ok, 'points snap to the grid');
  assert.strictEqual(b.nodes[b.nodes.length - 1].x, 480);
  assert(/already/.test(TT.checkBeam(b, lv, 480, 340, 400, 340, 'twig').reason));
  var tiny = { id: 'x', left: lv.left, right: lv.right, anchors: lv.anchors, solids: [], materials: ['twig'], ants: ['a'], need: 1, budget: 5, par: 3 };
  var tb = TT.newBuild(tiny);
  assert(/budget/i.test(TT.checkBeam(tb, tiny, 400, 340, 480, 300, 'twig').reason));
});

test('erasing a beam removes the joints it leaves alone, but never pins', function () {
  var lv = level('puddle'), b = TT.newBuild(lv), pins = b.nodes.length;
  TT.addBeam(b, lv, 400, 340, 480, 340, 'twig');
  TT.addBeam(b, lv, 480, 340, 560, 340, 'twig');
  TT.addBeam(b, lv, 400, 420, 480, 340, 'needle');
  assert.strictEqual(b.nodes.length, pins + 1);
  TT.removeBeam(b, 0); TT.removeBeam(b, 0);
  assert.strictEqual(b.nodes.length, pins + 1, 'joint still used by the needle');
  TT.removeBeam(b, 0);
  assert.strictEqual(b.nodes.length, pins); assert.strictEqual(b.beams.length, 0);
});

test('a saved bridge loads back the same, and junk loads as an empty bridge', function () {
  TT.LEVELS.forEach(function (lv) {
    var b = B.build(lv, SOL[lv.id]).build, c = TT.deserialize(lv, TT.serialize(b));
    assert.strictEqual(TT.serialize(c), TT.serialize(b));
    assert.strictEqual(TT.cost(c), TT.cost(b));
  });
  var lv0 = TT.LEVELS[0];
  assert.strictEqual(TT.deserialize(lv0, '{not json').beams.length, 0);
});

test('the simulation is deterministic', function () {
  var lv = level('canyon'), b = B.build(lv, SOL.canyon).build;
  var a = TT.runHeadless(lv, b), c = TT.runHeadless(lv, b);
  assert.strictEqual(a.time, c.time); assert.strictEqual(a.peak, c.peak);
});

console.log(passed + ' tests passed');
