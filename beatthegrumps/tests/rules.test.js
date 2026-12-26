var assert = require('assert');
var R = require('../js/rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function play(level, tune) {
  var run = R.newRun(level), n = 0;
  while (!run.over && n < 30 * 1500) { if (n % 20 === 0) R.bot(run, tune); if (n === 150) R.start(run); R.step(run, 1 / 30); run.events.length = 0; n++; }
  return run;
}
function scene() { var run = R.newRun(4); run.coins = 9999; run.wave = 1; run.queue = [['grump', 1e6]]; run.gap = 1e6; return run; }
test('two instruments on the same beat do more than one after the other', function () {
  function harm(sh) { var run = scene(), f = R.foe(run, 'boss', 4.4); R.build(run, 'drum', 1, 5); var m = R.build(run, 'trumpet', 1, 6); m.shift = sh; for (var b = 0; b < 8; b++) { run.beat = b; R.note(run); } return f.full - f.hp; }
  assert.ok(harm(2) > harm(0) * 1.7, harm(2) + ' / ' + harm(0));
});
test('headphones: only a chord gets through', function () {
  var run = scene(), f = R.foe(run, 'phones', 4.4); run.beat = 0; R.build(run, 'drum', 1, 5); R.note(run); var one = f.full - f.hp;
  R.build(run, 'bells', 1, 6); f.hp = f.full; R.note(run); assert.ok(f.full - f.hp > one * 10);
});
test('moving a beat goes round and comes back', function () {
  var run = scene(), m = R.build(run, 'drum', 1, 5); assert.ok(R.plays(m, 0) && R.plays(m, 4) && !R.plays(m, 1));
  R.shift(m, 1); assert.ok(R.plays(m, 1) && R.plays(m, 5)); for (var i = 0; i < 7; i++) R.shift(m, 1); assert.strictEqual(m.shift, 0); R.shift(m, -1); assert.strictEqual(m.shift, 7);
});
test('upgrades cost coins, selling gives most of them back', function () {
  var run = scene(), m = R.build(run, 'bells', 1, 5), c = run.coins; assert.ok(R.upgrade(run, m)); assert.ok(run.coins < c); R.upgrade(run, m); assert.strictEqual(R.upgrade(run, m), false); R.sell(run, m); assert.strictEqual(run.band.length, 0);
});
test('the critic wants three at once', function () {
  var run = scene(), f = R.foe(run, 'critic', 4.4); run.beat = 0; R.build(run, 'drum', 1, 5); R.build(run, 'bells', 1, 6); R.note(run); var two = f.full - f.hp;
  var m = R.build(run, 'trumpet', 0, 6); m.shift = 6; f.hp = f.full; R.note(run); assert.ok(f.full - f.hp > two * 8, two + ' / ' + (f.full - f.hp));
});
test('kids jump out of a pram, on the same road', function () {
  var run = scene(), f = R.foe(run, 'pram', 4.4); f.hp = 1; run.beat = 0; R.build(run, 'drum', 1, 5); R.note(run);
  assert.deepStrictEqual(run.foes.map(function (k) { return k.kind + k.way; }), ['kid0', 'kid0', 'kid0']);
});
test('a moaner spoils the mood of the others, never past where they began', function () {
  var run = scene(), f = R.foe(run, 'grump', 3), m = R.foe(run, 'moaner', 3.5); f.hp = f.full / 2; R.note(run); assert.ok(f.hp > f.full / 2);
  for (var i = 0; i < 60; i++) R.note(run); assert.strictEqual(f.hp, f.full); assert.strictEqual(m.hp, m.full);
});
test('grumps take turns on two roads', function () {
  var i = R.LEVELS.findIndex(function (l) { return l.way2; }), run = R.newRun(i); R.start(run); for (var k = 0; k < 90; k++) R.step(run, 1 / 30);
  assert.ok(run.foes.some(function (f) { return f.way === 0; }) && run.foes.some(function (f) { return f.way === 1; }));
});
test('at least twice the 8 levels there were, and nothing stands on a road', function () {
  assert.ok(R.LEVELS.length >= 16);
  R.LEVELS.forEach(function (l) {
    assert.ok(l.band.length <= 5 && l.waves.join().split(/[^a-z]+/).filter(Boolean).every(function (k) { return R.FOES[k]; }), l.name);
    (l.block || []).forEach(function (b) { assert.ok(!l.road[b.join()], l.name + ' ' + b); });
    if (l.way2) assert.deepStrictEqual(l.way2[l.way2.length - 1], l.way[l.way.length - 1]);
  });
});
test('every road starts outside, stays on the map and ends at the plug', function () {
  R.LEVELS.forEach(function (l) { [l.way].concat(l.way2 ? [l.way2] : []).forEach(function (way) { assert.ok(way[0].some(function (v) { return v < 0 || v > 8; })); way.slice(1).forEach(function (p) { assert.ok(p[0] > 0 && p[0] < 8 && p[1] > 0 && p[1] < 9); }); }); l.waves.forEach(function (w) { assert.ok(R.parse(w).length); }); });
});
test('a band that plays together can win every level, one that does not has a hard time', function () {
  var good = R.LEVELS.map(function (l, i) { return play(i, true); }), bad = R.LEVELS.map(function (l, i) { return play(i, false); });
  if (process.env.SHOW) good.forEach(function (r, i) { var b = bad[i]; console.log(r.l.name, '| together', r.won, 'lives', r.lives, 'wave', r.wave, 'score', r.score, (r.t / 60).toFixed(1) + ' min', 'band', r.band.length, 'chord', r.bestChord, '| apart', b.won, 'lives', b.lives, 'wave', b.wave); });
  assert.ok(good.every(function (r) { return r.won; }));
  assert.ok(bad.filter(function (r) { return !r.won || r.lives < 5; }).length >= 12);
});
console.log(passed + ' tests passed');
