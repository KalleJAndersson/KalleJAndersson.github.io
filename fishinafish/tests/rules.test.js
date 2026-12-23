var assert = require('assert');
var R = require('../js/rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function rng(s) { return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function empty(seed) { var run = R.newRun({ rnd: rng(seed) }); run.fish = []; run.safe = 0; return run; }
function put(run, k, x, y) { var f = R.make(run, k, x, y); f.hungry = false; run.fish.push(f); return f; }
function play(seed, greedy) {
  var run = R.newRun({ rnd: rng(seed) }), b = [0, 0], n = 0;
  while (!run.over && n < 60 * 400) { if (n % 9 === 0) b = R.bot(run, greedy); if (run.belly && n % 10 === 0) R.tap(run); R.step(run, 1 / 60, b[0], b[1]); run.events.length = 0; n++; }
  return run;
}
test('a fish in a fish is worth more than the two of them loose', function () {
  var run = empty(1), a = put(run, 0.8, 50, 0), b = put(run, 0.4, 50, 0), loose = R.worth(run, a) + R.worth(run, b);
  R.meal(run, a, b); assert.strictEqual(a.depth, 1); assert.ok(R.worth(run, a) > loose * 1.4);
  for (var i = 1; i < R.MULT.length; i++) assert.ok(R.MULT[i] >= R.MULT[i - 1] * 2);
});
test('each meal makes a fish bigger, until you can not eat it any more', function () {
  var run = empty(2), a = put(run, 0.85, 50, 0);
  assert.ok(a.r <= run.r * R.CAN); R.meal(run, a, put(run, 0.6, 50, 0)); R.meal(run, a, put(run, 0.5, 50, 0)); assert.ok(a.r > run.r * R.CAN);
});
test('you eat smaller fish and grow', function () {
  var run = empty(3); put(run, 0.5, run.r * 0.5, 0); var r = run.r; R.step(run, 1 / 60, 0, 0);
  assert.strictEqual(run.eaten, 1); assert.ok(run.r > r);
});
test('a bigger fish swallows you: tickle it to get out, with its lunch', function () {
  var run = empty(4), f = put(run, 2, 0, 0); f.inside = R.make(run, 0.5, 0, 0); f.depth = 1;
  R.step(run, 1 / 60, 0, 0); assert.ok(run.belly); assert.strictEqual(run.hearts, 2);
  for (var i = 0; i < 8; i++) R.tap(run);
  assert.ok(!run.belly); assert.ok(run.safe > 2); assert.ok(run.score > 0); assert.strictEqual(R.tap(run), false);
});
test('the third time it is over', function () {
  var run = empty(5); run.hearts = 1; put(run, 2, 0, 0); R.step(run, 1 / 60, 0, 0); assert.ok(run.over); assert.ok(run.eatenBy);
});
test('hunting for full fish pays better than eating whatever is close', function () {
  var smart = [], greedy = [];
  for (var s = 1; s <= 12; s++) { smart.push(play(s)); greedy.push(play(s, true)); }
  if (process.env.SHOW) smart.concat(greedy).forEach(function (r) { console.log('score', r.score, 't', r.t.toFixed(0), 'hearts', r.hearts, R.size(r.r), 'zone', r.zone + 1, 'eaten', r.eaten, 'deepest', r.deepest); });
  var sum = function (l) { return l.reduce(function (a, r) { return a + r.score; }, 0); };
  assert.ok(sum(smart) > sum(greedy) * 1.15, sum(smart) + ' / ' + sum(greedy));
  assert.ok(smart.some(function (r) { return r.deepest >= 2; }));
});
console.log(passed + ' tests passed');
