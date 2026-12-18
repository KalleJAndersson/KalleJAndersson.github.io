/* node gravityswap/tests/rules.test.js */
'use strict';
var assert = require('assert');
var GS = require('../js/rules.js'), SOL = require('../tools/solutions.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function lv(id) { return GS.LEVELS.filter(function (l) { return l.id === id; })[0]; }

test('every island has a known bridge that gets the whole herd home for 3 stars', function () {
  GS.LEVELS.forEach(function (l) {
    var r = GS.runHeadless(l, GS.buildPaths(l, SOL[l.id]));
    assert.ok(r.pass, l.id + ' should pass');
    assert.strictEqual(r.home, r.total, l.id + ' everyone home');
    assert.strictEqual(r.swapped, l.swaps.length, l.id + ' every swap happened');
    assert.strictEqual(r.stars, 3, l.id + ' 3 stars');
    assert.ok(r.peak < 0.95, l.id + ' not on the edge of breaking (' + r.peak.toFixed(2) + ')');
  });
});

test('a bare plank deck snaps (it needs bracing)', function () {
  var l = lv('truss'), r = GS.runHeadless(l, GS.buildPaths(l, [['plank', 180, 400, 260, 400, 340, 400, 420, 400]]));
  assert.ok(!r.pass);
});

test('ropes from above only: fine until gravity flips, then it falls up', function () {
  var l = lv('rope');
  var b = GS.buildPaths(l, [['plank', 160, 400, 240, 400, 300, 400, 360, 400, 440, 400],
    ['rope', 220, 200, 240, 400], ['rope', 220, 200, 300, 400], ['rope', 380, 200, 360, 400]]);
  var sim = GS.createSim(l, b), snapG = null;
  while (!sim.done) {
    GS.step(sim);
    sim.events.forEach(function (e) { if (e.type === 'snap' && !snapG) snapG = sim.g.slice(); });
    sim.events.length = 0;
  }
  assert.ok(!GS.result(sim).pass);
  assert.ok(snapG && snapG[1] < 0, 'it broke while gravity pointed up');
});

test('gravity flips smoothly through weightless, and turns swing round', function () {
  var l = { swaps: [{ after: 1, to: 'up' }] };
  var sim = { level: l, t: 5, swapTimes: [5] };
  assert.deepStrictEqual(GS.gravityAt(sim).map(Math.round), [0, 600]);
  sim.t = 5 + GS.SWAP_TIME / 2;
  assert.ok(Math.hypot.apply(null, GS.gravityAt(sim)) < 1, 'weightless half way');
  sim.t = 9; assert.deepStrictEqual(GS.gravityAt(sim).map(Math.round), [0, -600]);
  sim = { level: { swaps: [{ after: 1, to: 'right' }] }, t: 5 + GS.SWAP_TIME / 2, swapTimes: [5] };
  var g = GS.gravityAt(sim);
  assert.ok(Math.abs(Math.hypot(g[0], g[1]) - 600) < 1 && g[0] > 0 && g[1] > 0, 'a turn keeps full strength');
  assert.strictEqual(GS.downName([600, 0]), 'right');
  assert.strictEqual(GS.downName([0, -600]), 'up');
});

test('daily islands are the same for everyone and always crossable by the plain truss', function () {
  assert.deepStrictEqual(GS.dailyLevel(1234, 3), GS.dailyLevel(1234, 3));
  for (var s = 1; s <= 40; s++) {
    var l = GS.dailyLevel(s * 7919 + 13, s), span = l.right.x - l.left.x;
    var r = GS.runHeadless(l, GS.buildPaths(l, GS.trussPaths(l.left.x, l.right.x, l.left.y, 80, span / 80)));
    assert.ok(r.pass && r.home === r.total, 'daily seed ' + s);
    assert.ok(r.cost <= l.par && l.par < l.budget);
    assert.ok(GS.dailyScore(l, r, r.cost) > 0);
  }
  assert.strictEqual(GS.dailyScore(GS.dailyLevel(1, 1), { pass: false, home: 3 }, 10), 0);
});

test('building rules: start on a pin, max length, no beams in rock, budget', function () {
  var l = lv('steps'), b = GS.newBuild(l);
  assert.strictEqual(GS.checkBeam(b, l, 200, 200, 240, 200, 'plank').reason, 'Start from a pin or a joint.');
  assert.ok(/at most/.test(GS.checkBeam(b, l, 140, 440, 260, 440, 'plank').reason));
  assert.ok(/island|rock/.test(GS.checkBeam(b, l, 140, 440, 100, 480, 'rod').reason));
  assert.ok(GS.addBeam(b, l, 140, 440, 220, 440, 'plank').ok);
  assert.strictEqual(GS.cost(b), 8);
  var s = GS.serialize(b), back = GS.deserialize(l, s);
  assert.strictEqual(back.beams.length, 1);
  assert.strictEqual(GS.deserialize(lv('great'), s).beams.length, 0, 'a save from another island is ignored');
  GS.removeBeam(b, 0);
  assert.strictEqual(b.beams.length, 0); assert.strictEqual(b.nodes.length, GS.anchorsOf(l).length);
});

test('blueprints trace a bridge that passes', function () {
  Object.keys(GS.BLUEPRINTS).forEach(function (id) {
    var l = lv(id), b = GS.newBuild(l), nb, n = 0;
    while ((nb = GS.nextBlueprint(id, b)) && n++ < 50) assert.ok(GS.addBeam(b, l, nb.ax, nb.ay, nb.bx, nb.by, nb.mat).ok, id);
    var r = GS.runHeadless(l, b);
    assert.ok(r.pass && r.stars === 3, id + ' blueprint gets 3 stars');
  });
});

test('friend challenge links and share text', function () {
  var ch = GS.parseChallenge('#c=truss.60');
  assert.deepStrictEqual(ch, { level: 'truss', li: 2, coins: 60 });
  assert.strictEqual(GS.parseChallenge('#c=nope.5'), null);
  assert.strictEqual(GS.parseChallenge('#c=hop.999'), null);
  assert.strictEqual(GS.challengeVerdict(ch, { pass: true }, 55), 'won');
  assert.strictEqual(GS.challengeVerdict(ch, { pass: true }, 60), 'tie');
  assert.strictEqual(GS.challengeVerdict(ch, { pass: false }, 10), 'fail');
  var t = GS.shareText(lv('double'), 6, { home: 9, total: 10 }, 80, 2, 'https://x/gravityswap/');
  assert.ok(/⬇⬆⬇/.test(t) && t.indexOf("🐑".repeat(9) + "☂️") >= 0 && /#c=double\.80$/.test(t));
});

test('badges', function () {
  var b = GS.earnedBadges({ level: lv('sidewind'), res: { pass: true, home: 8, total: 8, ramHome: false }, starsMap: { hop: 3, prop: 3, truss: 3 }, streak: 3, duelWon: true });
  ['first', 'herd', 'side', 'thrifty', 'streak3', 'duel'].forEach(function (id) { assert.ok(b.indexOf(id) >= 0, id); });
  assert.ok(b.indexOf('all') < 0 && b.indexOf('rope') < 0);
  GS.BADGES.forEach(function (x) { assert.ok(x.icon && x.name && x.text); });
});

console.log(passed + ' tests passed');
