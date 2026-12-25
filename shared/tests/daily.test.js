var assert = require('assert');
var D = require('../daily.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

test('the seed is the same for everyone on a day and differs per game and day', function () {
  assert.strictEqual(D.seed('scoops', '2026-12-20'), D.seed('scoops', '2026-12-20'));
  assert.notStrictEqual(D.seed('scoops', '2026-12-20'), D.seed('scoops', '2026-12-21'));
  assert.notStrictEqual(D.seed('scoops', '2026-12-20'), D.seed('poppost', '2026-12-20'));
  assert.strictEqual(D.date('2026-12-25'), '25 Dec');
  assert.strictEqual(D.date('2027-05-01', 'sv'), '1 maj');
});

test('streak grows on following days, keeps the best score, forgives one missed day a week', function () {
  var s = D.fresh();
  assert.deepStrictEqual(D.record(s, '2026-12-30', 100), { first: true, streak: 1, score: 100 });
  assert.deepStrictEqual(D.record(s, '2026-12-30', 300), { first: false, streak: 1, score: 300 });
  assert.strictEqual(D.record(s, '2026-12-31', 50).streak, 2);
  assert.strictEqual(D.record(s, '2027-01-01', 50).streak, 3, 'across new year');
  assert.strictEqual(D.shown(s, '2027-01-02'), 3);
  assert.strictEqual(D.shown(s, '2027-01-03'), 3, 'grace day');
  assert.strictEqual(D.record(s, '2027-01-03', 50).streak, 4, 'grace day used');
  assert.strictEqual(D.shown(s, '2027-01-05'), 0, 'only one grace a week');
  assert.strictEqual(D.record(s, '2027-01-05', 50).streak, 1);
  assert.strictEqual(s.best, 4);
  assert.ok(D.graceOk('2027-01-08', '2027-01-03', '2027-01-10'), 'a week later it is back');
  assert.strictEqual(D.shown(D.fresh(), '2027-01-05'), 0);
});

test('share text has no spoilers and fits a chat', function () {
  var t = D.shareText('Pop Post', 'kallejandersson.github.io/poppost/', '2026-12-18', 12345, 2);
  assert.strictEqual(t, 'Pop Post daily 18 Dec\n12,345 points · 🔥2\nkallejandersson.github.io/poppost/');
});

console.log(passed + ' tests passed');
