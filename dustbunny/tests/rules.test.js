var assert = require('assert');
var R = require('../js/rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function rng(s) { return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function play(seed, how, view) {
  var run = R.newRun({ rnd: rng(seed), view: view }), i = [0, 0], n = 0;
  while (!run.over && n < 60 * 600) { if (n % 8 === 0) i = how(run); R.step(run, 1 / 60, i[0], i[1]); run.events.length = 0; n++; }
  return run;
}
test('small things stick and make you grow, big things stand in the way', function () {
  var run = R.newRun({ rnd: rng(1) });
  run.items = [{ kind: 'crumb', r: 0.5, x: 1, y: 0, a: 0, vx: 0, vy: 0, sp: 0, born: 1 }, { kind: 'sock', r: 5, x: 0, y: 4.5, a: 0, vx: 0, vy: 0, sp: 0, born: 1 }];
  var before = run.r; R.step(run, 1 / 60, 0, 0);
  assert.ok(run.r > before); assert.ok(run.score > 0); assert.strictEqual(run.events[0].kind, 'crumb');
  assert.ok(run.items.some(function (o) { return o.kind === 'sock'; })); assert.ok(run.y < 0, 'pushed away from the sock');
});
test('the cleaner takes dust, and never makes you smaller than the place allows', function () {
  var run = R.newRun({ rnd: rng(2) }); run.r = 3; run.items = [];
  run.hunter.mode = 'come'; run.hunter.x = run.x + 1; run.hunter.y = run.y;
  R.step(run, 1 / 60, 0, 0); assert.ok(run.r < 2.6 && run.r >= R.START_R); assert.ok(run.safe > 0);
});
test('eating the cleaner opens the next place and gives time', function () {
  var run = R.newRun({ rnd: rng(3) }); run.r = 8; run.time = 20; run.hunter.x = run.x + 5; run.hunter.y = run.y;
  R.step(run, 1 / 60, 0, 0); assert.strictEqual(run.stage, 1); assert.ok(run.time > 40); assert.strictEqual(run.hunter.kind, 'cat');
});
test('there is always something to eat, in every place', function () {
  R.STAGES.forEach(function (s, n) {
    for (var f = 0; f <= 1; f += 0.25) {
      var from = n ? R.STAGES[n - 1].size : R.START_R, r = from * Math.pow(s.size / from, f);
      assert.ok(s.items.filter(function (i) { return i[1] < r * R.BITE && i[1] > r * 0.12; }).length >= 3, s.name + ' at ' + r.toFixed(1));
    }
  });
});
test('a careful player gets far, a random one does not finish', function () {
  var good = [], lost = [];
  for (var s = 1; s <= 12; s++) { good.push(play(s, function (r) { return R.bot(r); })); lost.push(play(s, function (r) { var a = r.rnd() * 6.28; return [Math.cos(a), Math.sin(a)]; })); }
  if (process.env.SHOW) good.concat(lost).forEach(function (r) { console.log(r.won ? 'WON' : 'end', 'stage', r.stage + 1, R.size(r.biggest), 'score', r.score, 't', r.t.toFixed(0), 'left', r.time.toFixed(0), 'eaten', r.eaten); });
  assert.ok(good.filter(function (r) { return r.stage >= 3; }).length >= 8);
  assert.ok(lost.every(function (r) { return !r.won; }));
});
test('the number of things on the floor stays small enough to draw fast', function () {
  var run = R.newRun({ rnd: rng(5), view: { w: 20, h: 11 } }), most = 0;
  for (var i = 0; i < 6000 && !run.over; i++) { var b = R.bot(run); R.step(run, 1 / 60, b[0], b[1]); most = Math.max(most, run.items.length); }
  assert.ok(most <= 95 && most > 30, String(most));
});
console.log(passed + ' tests passed');
