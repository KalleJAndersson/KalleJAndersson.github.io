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
function one(kind, x, y) { var run = R.newRun({ rnd: rng(3) }); run.wave = 1; run.snow = 500; return { run: run, man: R.build(run, kind, x, y) }; }
test('Triplet throws at three at once, Longshot at the strongest far away', function () {
  var a = one('triplet', 2, 7), f = [0, 1, 2, 3].map(function (i) { return R.foe(a.run, 'kettle', 3 + i * 0.3); }); go(a.run, 0.4);
  assert.strictEqual(a.run.balls.length, 3); assert.ok(a.run.balls.every(function (b) { return b.foe !== f[0]; }));
  var b = one('longshot', 2, 6); R.foe(b.run, 'candle', 5); var big = R.foe(b.run, 'dragon', 1.2); go(b.run, 0.4);
  assert.strictEqual(b.run.balls.length, 1); assert.strictEqual(b.run.balls[0].foe, big);
});
test('Wally holds the road longer than a thrower, but not for ever even when filled all the time', function () {
  function held(kind, fill) { var a = one(kind, 1, 9), f = R.foe(a.run, 'chili', 0), n = 0; a.man.wait = 1e9; a.man.body = 20; while (f.s < 3 && n++ < 30 * 600) { if (fill) { a.run.snow = 100; a.man.body = Math.min(R.MEN[kind].max, a.man.body + 5 / 30); } R.step(a.run, 1 / 30); } return n / 30; }
  assert.ok(held('wally') > held('thrower') * 1.3); assert.ok(held('wally', true) < 240);
});
test('Cloudia gives snow when a wave is cleared', function () {
  function after(kind) { var a = one(kind, 0, 0); a.run.snow = a.run.calm = 0; R.step(a.run, 1 / 30); return a.run.snow; }
  assert.strictEqual(Math.round(after('cloudia') - after('breezy')), 10);
});
test('Scoop fills up the one next to it, never another Scoop, and not from nothing', function () {
  var a = one('scoop', 3, 3), t = R.build(a.run, 'thrower', 4, 4), s = R.build(a.run, 'scoop', 2, 3), away = R.build(a.run, 'thrower', 7, 7);
  a.run.queue = [['candle', 1]]; a.run.gap = 1e6; t.body = away.body = 2; s.body = 5; go(a.run, 20);
  assert.ok(t.body >= 20); assert.strictEqual(away.body, 2); assert.strictEqual(s.body, 5); assert.ok(a.man.body < 30 && a.man.body > 10);
});
test('a snowman can be sold for most of its snow, and never at a profit', function () {
  var a = one('thrower', 0, 6), had = a.run.snow; assert.strictEqual(R.sell(a.run, a.man), 14); assert.strictEqual(a.run.snow, had + 14);
  assert.strictEqual(a.run.men.length, 0); assert.ok(R.canBuild(a.run, 0, 6)); assert.strictEqual(R.sell(a.run, a.man), -1);
  assert.ok(R.worth({ body: 1000 }) / 1000 * R.MEN.scoop.extra < 1);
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
