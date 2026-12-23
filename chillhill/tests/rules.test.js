var assert = require('assert');
var R = require('../js/rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function rng(s) { return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function go(run, secs) { for (var i = 0; i < secs * 30; i++) R.step(run, 1 / 30); }
function play(seed, how) {
  var run = R.newRun({ rnd: rng(seed) }), n = 0;
  while (!run.over && n < 30 * 3000) { if (n % 12 === 0) how(run); if (n === 200) R.start(run); R.step(run, 1 / 30); run.events.length = 0; n++; }
  return run;
}
test('a snowman throws itself away, and more snow brings it back', function () {
  var run = R.newRun({ rnd: rng(1) }), m = R.build(run, 'thrower', 2, 7); run.wave = 1;
  var f = R.foe(run, 'dragon', 4); f.hp = f.full = 1e6; f.s = 4; run.queue = [['candle', 1e6], ['candle', 1e6]]; run.gap = 1e6;
  m.body = 3; go(run, 6); assert.strictEqual(m.body, 0); assert.ok(m.gone);
  assert.ok(R.pour(run, m, 10) > 0); assert.ok(m.body > 0);
});
test('snow is what you build with', function () {
  var run = R.newRun(); run.snow = 25; assert.ok(R.build(run, 'thrower', 0, 6)); assert.strictEqual(run.snow, 5);
  assert.strictEqual(R.build(run, 'thrower', 0, 7), null); assert.strictEqual(R.canBuild(run, 0, 6), false); assert.strictEqual(R.canBuild(run, 5, 0), false);
});
test('a snowman on the road holds the hot things up until it has melted', function () {
  var run = R.newRun({ rnd: rng(2) }); run.wave = 1; var m = R.build(run, 'thrower', 1, 9); assert.ok(m.road); run.men[0].wait = 1e6;
  var f = R.foe(run, 'kettle', 0); go(run, 3); assert.strictEqual(f.stop, m); var s = f.s; go(run, 0.5); assert.strictEqual(f.s, s);
  go(run, 8); assert.ok(m.gone); assert.ok(f.s > s);
});
test('hot things that reach the igloo cost lives', function () {
  var run = R.newRun(); run.wave = 1; R.foe(run, 'dragon', R.WAY.length - 0.1); go(run, 1); assert.strictEqual(run.lives, 5);
});
test('doing nothing loses, a fair player gets well past the first dragon, and nobody plays for ever', function () {
  var idle = play(1, function () {}), all = [];
  for (var s = 1; s <= 10; s++) all.push(play(s, R.bot));
  if (process.env.SHOW) [idle].concat(all).forEach(function (r) { console.log('wave', r.wave, 'score', r.score, 'min', (r.t / 60).toFixed(1), 'men', r.men.length, 'over', r.over); });
  assert.ok(idle.over && idle.wave <= 3);
  var w = all.map(function (r) { return r.wave; }).sort(function (a, b) { return a - b; });
  assert.ok(w[5] >= 11 && w[9] < 45, w.join()); assert.ok(all.every(function (r) { return r.over; }));
});
console.log(passed + ' tests passed');
