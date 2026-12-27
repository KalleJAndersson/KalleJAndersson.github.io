/* node nopopintended/tests/rules.test.js   (tools/bot.js prints how rounds go for different players) */
'use strict';
var assert = require('assert'), R = require('../js/rules.js'), round = require('../tools/bot.js'), passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function run(g, secs) { for (var i = 0; i < secs * 60 && !g.over; i++) R.step(g, R.STEP); }
function empty(seed) { var g = R.newGame(seed || 1); g.plan = []; g.events = []; return g; }
function poke(g, lat, big) { var o = { id: 1, pos: R.spot(lat, 1), r: big ? 0.27 : 0.15, big: !!big, t: 0, warn: 1, wet: 0, kind: 'seed' }; g.pokes.push(o); return o; }

test('soap runs down into the drop, and only drying loses any', function () {
  var g = empty(), before = R.whole(g) + g.drop; g.bucket = 0; run(g, 10); var top = g.film[0], after = R.whole(g) + g.drop;
  assert.ok(top < 0.65, 'top ' + top); assert.ok(g.drop > 0.12, 'drop ' + g.drop); assert.ok(after < before && after > before - 0.07, before + ' ' + after);
});
test('a bubble nobody looks after pops, from a black spot high up', function () { var g = R.newGame(2); while (!g.over) { if (g.choice) R.choose(g, g.choice[0]); R.step(g, R.STEP); } assert.ok(g.t > 30 && g.t < 80, 'secs ' + g.t); assert.ok(g.events.some(function (e) { return e.type === 'pop' && e.pos[1] > 0; })); });
test('wet film lets things slip through, dry film tears', function () {
  var g = empty(); g.film.fill(1); poke(g, 0.3); run(g, 1.2); assert.strictEqual(g.slips, 1); assert.strictEqual(g.score, 20);
  g = empty(); g.film.fill(0.5); poke(g, 0.3); run(g, 1.2); assert.strictEqual(g.torn, 1); assert.strictEqual(g.score, 0); assert.ok(R.wetness(g, R.spot(0.3, 1), 0.12) < 0.2);
});
test('the bear fills its bottle at the drop and mends thin film', function () {
  var g = empty(); g.bucket = 0; g.drop = 0.2; g.pos = R.spot(-1.4, 0); run(g, 1); assert.ok(g.bucket > 0.059);
  g.pos = R.spot(0.2, 0); g.film.fill(0.3); run(g, 1.5); assert.ok(R.wetness(g, g.pos, 0.15) > 0.55); assert.ok(g.bucket < 0.055);
});
test('a tear can be mended in time', function () { var g = empty(); g.film.fill(0.35); poke(g, 0.3); run(g, 1.2); run(g, 1); assert.ok(g.worst); g.pos = R.spot(0.3, 1); g.bucket = 0.06; run(g, 2); assert.ok(!g.worst && !g.over); });
test('dust bunnies leave when touched, burrs only when splashed', function () {
  var g = empty(); g.fluffs.push({ id: 1, pos: g.pos.slice(), burr: false, t: 1, full: 0, a: 0 }); run(g, 0.1); assert.strictEqual(g.kicks, 1);
  g = empty(); g.fluffs.push({ id: 1, pos: R.spot(0.35, 0.1), burr: true, t: 1, full: 0, a: 0 }); run(g, 0.1); assert.strictEqual(g.kicks, 0); run(g, 1); g.bucket = 0.05; g.pos = g.fluffs[0].pos.slice(); g.cool = 0; assert.ok(R.splash(g)); assert.strictEqual(g.kicks, 1);
});
test('every bubble meets the same things at the same moments and heights', function () {
  function plan(seed) { var g = R.newGame(seed); return JSON.stringify([g.plan.map(function (o) { return [o.t, o.type, Math.abs(o.turn), o.warn]; }), g.plan.filter(function (o) { return o.type === 'poke'; }).map(function (o) { return o.lat; }).sort()]); }
  for (var s = 2; s < 20; s++) assert.strictEqual(plan(s), plan(1));
});
test('gifts are dealt evenly', function () {
  var n = {}; for (var s = 1; s < 200; s++) { var g = empty(s); g.film.fill(1); g.clock = R.TIME; R.step(g, R.STEP); assert.strictEqual(g.choice.length, 3); g.choice.forEach(function (k) { n[k] = (n[k] || 0) + 1; }); }
  Object.keys(R.GIFTS).forEach(function (k) { assert.ok(n[k] > 50 && n[k] < 100, k + ' ' + n[k]); });
});
test('the same seed gives the same round', function () { assert.strictEqual(round(4, 0.6, 200).score, round(4, 0.6, 200).score); });
test('every round ends, and better players get more', function () {
  function mid(s) { var a = []; for (var i = 1; i <= 7; i++) { var g = round(i, s, 1500); assert.ok(g.over, 'seed ' + i); a.push(g.score); } return a.sort(function (x, y) { return x - y; })[3]; }
  var low = mid(0), high = mid(1); assert.ok(high > low * 3, low + ' ' + high);
});
console.log(passed + ' tests passed');
