var assert = require('assert');
var L = require('../leaderboard.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

test('own score is kept as the best ever, daily score per day', function () {
  var st = L.fresh();
  assert.strictEqual(L.record(st, 'Kalle', 100, 0, '2026-12-17'), false, 'first score is no "new best" toast');
  assert.strictEqual(L.record(st, 'kalle', 80, 40, '2026-12-17'), false);
  assert.strictEqual(L.record(st, 'Kalle', 150, 30, '2026-12-17'), true);
  assert.deepStrictEqual(st.entries, [{ name: 'Kalle', best: 150, day: '2026-12-17', today: 40 }]);
  L.record(st, 'Kalle', 150, 10, '2026-12-18');
  assert.strictEqual(st.entries[0].today, 10, 'a new day starts a new daily score');
});

test('a link round-trips and merges friends without duplicates', function () {
  var a = L.fresh();
  L.record(a, 'Anna', 1234, 500, '2026-12-17');
  L.record(a, 'Bo.Ek~x', 99, 0, '2026-12-16');
  var link = 'https://kallejandersson.github.io/scoops/#' + L.encode('scoops', a, '2026-12-17');
  var got = L.decode('Look at this! ' + link + ' haha');
  assert.strictEqual(got.game, 'scoops');
  assert.deepStrictEqual(got.entries.map(function (e) { return [e.name, e.best, e.today]; }),
    [['Anna', 1234, 500], ['BoEkx', 99, 0]]);
  var b = L.fresh();
  L.record(b, 'Kalle', 2000, 0, '2026-12-17');
  b.entries = L.merge(b.entries, got.entries);
  b.entries = L.merge(b.entries, got.entries);
  assert.strictEqual(b.entries.length, 3);
  assert.deepStrictEqual(L.board(b, 'best', '2026-12-17').map(function (e) { return e.name; }), ['Kalle', 'Anna', 'BoEkx']);
  assert.deepStrictEqual(L.board(b, 'today', '2026-12-17'), [{ name: 'Anna', score: 500 }]);
  assert.deepStrictEqual(L.board(b, 'today', '2026-12-18'), [], 'yesterday\'s daily scores drop off');
});

test('bad input is ignored', function () {
  assert.strictEqual(L.decode('no link here'), null);
  var got = L.decode('#lb=scoops&d=2026-12-17&s=%E0.1.1~.5.0~Ok.zz.0~Neg.-5.0');
  assert.deepStrictEqual(got.entries.map(function (e) { return e.name; }), ['Ok']);
  assert.strictEqual(L.cleanName('<b>Hej då!</b>'), 'bHej dåb');
});

test('renaming moves the player\'s scores', function () {
  var st = L.fresh();
  L.record(st, 'Kale', 10, 0, '2026-12-17');
  L.record(st, 'Kalle', 5, 0, '2026-12-17');
  L.rename(st, 'Kale', 'Kalle');
  assert.deepStrictEqual(st.entries.map(function (e) { return [e.name, e.best]; }), [['Kalle', 10]]);
});

test('big numbers are short', function () {
  assert.strictEqual(L.short(950), '950');
  assert.strictEqual(L.short(12345), '12.3k');
  assert.strictEqual(L.short(4.2e9), '4.2B');
  assert.strictEqual(L.short(18446744073709551615), '18.4Qi');
});

test('every reader has a unit and a score source', function () {
  Object.keys(L.READERS).forEach(function (g) {
    var r = L.READERS[g];
    assert.ok(r.unit && r.unit.length === 2, g);
    assert.ok(r.best || g === 'theseus', g + ' needs best() or a submit() hook');
  });
});

test('Squeaky Peek daily board shows swipes and stays off the points board', function () {
  var R = L.READERS.squeakypeek;
  assert(R.todayOwn && R.today && R.fmtToday);
  assert.strictEqual(R.fmtToday(8073), '🧽 2 · 7.3 s');
});

console.log(passed + ' tests passed');
