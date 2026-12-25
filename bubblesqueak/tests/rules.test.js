/* node bubblesqueak/tests/rules.test.js   (tools/bot.js prints how rounds go for different players) */
'use strict';
var assert = require('assert'), R = require('../js/rules.js'), round = require('../tools/bot.js'), passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
// A board from text: 0 to 4 colours, s soot, m a mouse in pink, . nothing. The first row is a long one.
function board(rows, now) { var g = R.newGame(1); g.odd = 0; g.rows = rows.map(function (l) { return l.split('').map(function (ch, i) { return ch === '.' ? null : { id: 100 + i, c: ch === 'm' ? 0 : ch === 's' ? 0 : +ch, soot: ch === 's', mouse: ch === 'm' }; }); }); g.now = now; g.next = now; g.until = 99; g.score = 0; return g; }
function popped(g) { return g.events.filter(function (e) { return e.type === 'pop'; }).map(function (e) { return e.list.length; }); }
function settle(g) { for (var i = 0; i < 400 && g.phase !== 'ready' && !g.over; i++) R.step(g, 0.05); }
var UP = -Math.PI / 2;

test('three alike pop, two do not', function () {
  var g = board(['112101111', '........', '.........', '........'], 0); g.rows[0][4] = null; R.shoot(g, UP); settle(g); assert.strictEqual(g.popped, 0);
  g = board(['333001333'], 0); g.rows[0][5] = { id: 9, c: 0 }; g.rows.push(new Array(8).fill(null)); R.shoot(g, UP); R.step(g, 9); assert.strictEqual(g.events.filter(function (e) { return e.type === 'pop'; })[0].list.length, 4);
});
test('the neighbours of a pop turn to the next colour, soot does not', function () {
  var g = board(['222001s22'], 0); g.rows[0][5] = { id: 9, c: 0 }; R.shoot(g, UP); R.step(g, 9); assert.strictEqual(R.get(g, 0, 2).c, 3); assert.strictEqual(R.get(g, 0, 1).c, 2); assert.strictEqual(R.get(g, 0, 6).c, 0); assert.ok(R.get(g, 0, 6).soot);
});
test('a splash that makes three alike pops them as a chain, worth more', function () {
  var g = board(['133200044'], 0); g.rows[0][6].c = 1; g.rows[0][3] = { id: 9, c: 2 }; R.shoot(g, UP); settle(g); assert.deepStrictEqual(popped(g).slice(0, 2), [3, 3]); assert.ok(g.best >= 2);
});
test('what hangs loose falls, and mice in it are freed', function () { var g = board(['111.0.111', '...00...', '...m.....'], 0); g.rows[2][3].c = 3; R.shoot(g, UP); settle(g); assert.strictEqual(g.mice, 1); });
test('the preview says exactly what the shot does', function () {
  var r = R.rng(4); for (var s = 1; s <= 25; s++) { var g = R.newGame(s), a = -2.8 + r() * 2.4, w = R.preview(g, a), before = JSON.stringify(g.rows); assert.strictEqual(JSON.stringify(R.newGame(s).rows), before); R.shoot(g, a); g.events = []; while (g.phase === 'fly') R.step(g, 0.05); var p = g.events.filter(function (e) { return e.type === 'pop'; })[0]; assert.strictEqual(w.pop.length, p ? p.list.length : 0, 'seed ' + s); }
});
test('swap trades the two bubbles; cheese can be put back and blows a hole in soot too', function () {
  var g = R.newGame(3), a = g.now, b = g.next; R.swap(g); assert.deepStrictEqual([g.now, g.next], [b, a]); R.cheese(g); assert.strictEqual(g.now, 'cheese'); assert.strictEqual(g.cheese, 0); R.cheese(g); assert.strictEqual(g.now, b); assert.strictEqual(g.cheese, 1);
  g = board(['ssssssssss'.slice(0, 9)], 0); g.cheese = 1; R.cheese(g); R.shoot(g, UP); g.rows[0][4].id = 777; while (g.phase === 'fly') R.step(g, 0.05); assert.ok(g.popped >= 3); R.each(g, function (b) { assert.notStrictEqual(b.id, 777); });
});
test('no two bubbles ever share a place, and none hangs loose', function () {
  for (var s = 1; s <= 6; s++) { var g = R.newGame(s), r = R.rng(s); for (var i = 0; i < 60 && !g.over; i++) { R.shoot(g, -2.9 + r() * 2.6); settle(g); g.rows.forEach(function (l, y) { assert.ok(l.length <= R.width(g, y), 'row ' + y); }); R.each(g, function (b, y, x) { assert.ok(y === 0 || R.around(g, y, x).some(function (q) { return R.get(g, q[0], q[1]); })); }); } }
});
test('the same seed and shots give the same round', function () { assert.strictEqual(round(3, 6, 0.5).score, round(3, 6, 0.5).score); });
test('every round ends, and better aim gives more', function () {
  function mid(a, b) { return [1, 2, 3, 4, 5].map(function (s) { var g = round(s, a, b); assert.ok(g.over, 'seed ' + s); return g.score; }).sort(function (x, y) { return x - y; })[2]; }
  var low = mid(1, 0), high = mid(30, 1); assert.ok(high > low * 2, low + ' ' + high);
});
console.log(passed + ' tests passed');
