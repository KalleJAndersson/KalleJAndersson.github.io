// node iceroad/tests/rules.test.js
var assert = require('assert');
var R = require('../js/rules.js');
var D = require('../../shared/daily.js');
var SOL = require('../tools/solutions.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function free(lake) { return Object.assign({}, lake, { budget: 1e9 }); }

test('one plank crosses the creek in every season', function () {
  var lake = R.LAKES[0], b = R.fromList(lake, [[288, 192, 352, 192, 'plank']]);
  var res = R.runAll(b, lake);
  assert.ok(res.ok);
  assert.strictEqual(res.cost, 6);
  assert.strictEqual(res.stars, 3);
  assert.strictEqual(res.usedIce, false);
});

test('a bridge that only stands on ice falls when the ice melts', function () {
  var lake = R.LAKES[1];
  var b = R.fromList(free(lake), [[256, 192, 288, 192, 'plank'], [288, 192, 320, 192, 'plank'], [320, 192, 352, 192, 'plank'], [352, 192, 384, 192, 'plank'],
    [288, 192, 288, 256, 'pole'], [320, 192, 320, 256, 'pole'], [352, 192, 352, 256, 'pole']]);
  var res = R.runAll(b, free(lake));
  assert.strictEqual(res.passed, 1, 'winter holds');
  assert.strictEqual(res.seasons[1].why, 'fell');
  assert.ok(res.seasons[1].events.some(function (e) { return e.type === 'melt'; }), 'the thin ice pins melt in the thaw');
});

test('without triangles the road folds', function () {
  var lake = free(R.LAKES[2]);
  var b = R.fromList(lake, [[192, 192, 256, 192, 'plank'], [256, 192, 320, 192, 'plank'], [320, 192, 384, 192, 'plank'], [384, 192, 448, 192, 'plank']]);
  var res = R.runAll(b, lake);
  assert.strictEqual(res.passed, 0);
});

test('a too heavy truck snaps a beam, and damage stays for later seasons', function () {
  var lake = free(R.LAKES[2]);
  var res = R.runAll(R.fromList(lake, R.referenceTruss(lake)), lake);
  assert.strictEqual(res.passed, 0, 'the plain truss alone is too weak for the truck');
  assert.ok(res.seasons[0].events.some(function (e) { return e.type === 'snap'; }));
});

test('cables only pull', function () {
  var lake = free(R.LAKES[5]);
  var b = R.fromList(lake, [[160, 192, 224, 192, 'plank'], [128, 64, 224, 192, 'cable']]);
  var r = R.solve(b, lake, 2, { broken: [], gone: [] }, []);
  assert.ok(r.force[1] >= 0);
});

test('every lake has a known bridge that passes within par', function () {
  R.LAKES.forEach(function (lake) {
    var list = SOL[lake.id];
    assert.ok(list, 'solution for ' + lake.id);
    var b = R.fromList(lake, list), res = R.runAll(b, lake);
    assert.ok(res.ok, lake.id + ' passes');
    assert.ok(res.cost <= lake.par, lake.id + ' cost ' + res.cost + ' <= par ' + lake.par);
    assert.ok(lake.par < lake.good && lake.good < lake.budget, lake.id + ' thresholds in order');
  });
});

test('daily lakes are the same for everyone and always solvable', function () {
  var a = R.dailyLake(D.seed('iceroad', '2026-12-18'), '18 Dec'), b = R.dailyLake(D.seed('iceroad', '2026-12-18'), '18 Dec');
  assert.deepStrictEqual(a, b);
  for (var d = 1; d <= 20; d++) {
    var k = '2027-01-' + (d < 10 ? '0' : '') + d, lake = R.dailyLake(D.seed('iceroad', k), D.date(k));
    assert.ok(lake && lake.daily, k);
    var res = R.runAll(R.dailyReference(lake), lake);
    assert.ok(res.ok, k + ' reference passes');
    assert.ok(res.cost <= lake.budget, k + ' within budget');
    assert.ok(R.points(lake, res) > 3000);
  }
});

test('daily streak keeps a grace day', function () {
  var st = D.fresh();
  D.record(st, '2026-12-18', 3100);
  D.record(st, '2026-12-20', 3200);
  assert.strictEqual(st.streak, 2);
});

test('badges', function () {
  var save = R.freshSave();
  var lake = R.LAKES[0], res = R.runAll(R.fromList(lake, [[288, 192, 352, 192, 'plank']]), lake);
  save.stars.creek = 3;
  var got = R.checkBadges(save, { res: res, lake: lake });
  assert.ok(got.indexOf('first') >= 0 && got.indexOf('thrift') >= 0 && got.indexOf('noice') >= 0);
  assert.deepStrictEqual(R.checkBadges(save, { res: res, lake: lake }), [], 'only once');
  assert.deepStrictEqual(R.checkBadges(save, { streak: 7 }), ['streak3', 'streak7']);
});

test('builds survive a save round trip', function () {
  var lake = R.LAKES[1], b = R.fromList(lake, SOL.bay);
  var c = R.deserialize(lake, R.serialize(b));
  assert.strictEqual(R.cost(c), R.cost(b));
  assert.strictEqual(c.beams.length, b.beams.length);
});

console.log(passed + ' tests passed');
