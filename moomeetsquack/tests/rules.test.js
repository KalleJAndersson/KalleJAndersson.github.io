/* node moomeetsquack/tests/rules.test.js   (SHOW=1 prints how far the bots get) */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function pet(h, b, s) { return { id: Math.random(), head: h, body: b, size: s }; }

// Plans one order at a time, the most urgent first. Returns the next move.
function plan(g) {
  var used = [];
  function find(f) { for (var i = 0; i < g.board.length; i++) if (g.board[i] && used.indexOf(i) < 0 && f(g.board[i])) return i; return -1; }
  function need(k) { return g.orders.some(function (o) { return o.head === k || o.body === k; }); }
  // an animal of this size with this head and body (null: any). { at: cell } when it is there, { go: move } to get closer
  function make(h, b, size) {
    function ok(a) { return a.size === size && (!h || a.head === h) && (!b || a.body === b); }
    var i = find(function (a) { return ok(a) && ((h || b) || !need(a.head)); }); if (i < 0) i = find(ok);
    if (i >= 0) { used.push(i); return { at: i }; }
    if (size === 1) {
      var n = -1; g.nests.forEach(function (a, k) { if (ok(a) && (n < 0 || ((h || b) ? false : !need(a.head)))) n = k; });
      var free = g.board.indexOf(null);
      if (free < 0) { for (var x = 0; x < 16; x++) for (var y = 0; y < 16; y++) if (used.indexOf(x) < 0 && used.indexOf(y) < 0 && R.fits(g.board[x], g.board[y])) return { go: [{ cell: x }, { cell: y }] }; return { go: [{ cell: 0 }, { gate: true }] }; }
      return { go: [{ nest: n < 0 ? 0 : n }, { cell: free }] };
    }
    var one = make(h, null, size - 1); if (one.go) return one;
    var two = make(null, b, size - 1); if (two.go) return two;
    return { go: [{ cell: one.at }, { cell: two.at }] };
  }
  for (var o = 0; o < 3; o++) for (var c = 0; c < 16; c++) if (R.wants(g.orders[o], g.board[c])) return [{ cell: c }, { order: o }];
  var first = g.orders.map(function (q, i) { return { i: i, v: q.left - Math.pow(2, q.size - 1) }; }).filter(function (q) { return q.v > -3; }).sort(function (a, b) { return a.v - b.v; })[0];
  var q = g.orders[first ? first.i : 0];
  return make(q.head, q.body, q.size).go;
}
function play(seed, clumsy) {
  var g = R.newGame(seed), n = 0, r = seed * 0.37;
  while (!g.over && n++ < 3000) {
    var m = plan(g); r = (r * 7.13 + 0.17) % 1;
    if (r < clumsy && g.board.indexOf(null) >= 0) m = [{ nest: n % 3 }, { cell: g.board.indexOf(null) }];
    assert.ok(m && R.move(g, m[0], m[1]), 'the bot found a move');
  }
  return g;
}

test('the head comes from the one you move, the body from the one it lands on', function () {
  var g = R.newGame(1); g.board[0] = pet('cow', 'cow', 1); g.board[1] = pet('duck', 'duck', 1);
  var out = R.move(g, { cell: 0 }, { cell: 1 });
  assert.strictEqual(out.name, 'Mooduck'); assert.deepStrictEqual([g.board[0], g.board[1].head, g.board[1].body, g.board[1].size], [null, 'cow', 'duck', 2]);
});
test('only equal sizes mix, others change places, the biggest stay as they are', function () {
  var g = R.newGame(1); g.board[0] = pet('cow', 'cow', 1); g.board[1] = pet('duck', 'duck', 2);
  assert.strictEqual(R.move(g, { cell: 0 }, { cell: 1 }).type, 'swap'); assert.ok(!R.fits(pet('cow', 'cow', 4), pet('cow', 'cow', 4)));
});
test('customers only take what they asked for, bigger is fine', function () {
  var g = R.newGame(1), o = g.orders[0]; g.board[0] = pet(o.head, o.body, o.size + 1); g.board[1] = pet(o.body, 'bee', 3);
  assert.strictEqual(R.move(g, { cell: 1 }, { order: 0 }), null); assert.strictEqual(R.move(g, { cell: 0 }, { order: 0 }).type, 'served');
  assert.ok(g.score > 0 && g.orders[0].id !== o.id);
});
test('taking a baby costs a turn, moving on the field is free, three lost customers end the game', function () {
  var g = R.newGame(1), t = g.orders[1].left; R.move(g, { nest: 0 }, { cell: 5 }); assert.strictEqual(g.orders[1].left, t - 1); R.move(g, { cell: 5 }, { cell: 6 }); assert.strictEqual(g.orders[1].left, t - 1);
  for (var i = 0; i < 200 && !g.over; i++) { g.board[0] = null; R.move(g, { nest: 0 }, { cell: 0 }); }
  assert.ok(g.over && g.hearts === 0);
});
test('there are 64 different names', function () {
  var all = {}; R.KINDS.forEach(function (h) { R.KINDS.forEach(function (b) { all[R.name({ head: h, body: b })] = 1; }); }); assert.strictEqual(Object.keys(all).length, 64);
});
test('a good player gets far, a clumsy one still serves a few, and every game ends', function () {
  var good = [], bad = [];
  for (var s = 1; s <= 12; s++) { good.push(play(s, 0)); bad.push(play(s, 0.35)); }
  if (process.env.SHOW) [good, bad].forEach(function (l) { console.log(l.map(function (g) { return g.served + '/' + g.turn + '/' + g.score; }).join('  ')); });
  function mid(l) { return l.map(function (g) { return g.served; }).sort(function (a, b) { return a - b; })[6]; }
  assert.ok(mid(good) >= 12, 'good ' + mid(good)); assert.ok(mid(bad) >= 3, 'clumsy ' + mid(bad)); assert.ok(good.concat(bad).every(function (g) { return g.over; }));
});
test('a mixed animal can be heard once, then that kind of head is hoarse for a while', function () {
  var g = R.newGame(3); g.board[0] = pet('cow', 'duck', 2); g.board[1] = pet('cow', 'pig', 3); g.board[2] = pet('cow', 'cow', 1);
  assert.strictEqual(R.speak(g, 0), null, 'nobody is waiting less than full yet');
  g.orders.forEach(function (o) { o.left = 3; });
  assert.strictEqual(R.speak(g, 2), null, 'babies have no voice'); assert.strictEqual(R.speak(g, 0).kind, 'cow');
  assert.ok(g.orders.every(function (o) { return o.left === 5; })); assert.strictEqual(R.speak(g, 1), null); assert.strictEqual(R.hoarse(g, 'cow'), R.REST);
  g.turn += R.REST; assert.ok(R.speak(g, 1));
});
test('every voice does what the book says', function () {
  function with1(h, b, s) { var g = R.newGame(5); g.board[0] = pet(h, b, s || 2); return g; }
  var g = with1('frog', 'cow'); assert.ok(R.speak(g, 0).fresh); assert.strictEqual(R.name(g.board[0]), 'Moofrog');
  g = with1('elephant', 'cow'); R.speak(g, 0); assert.strictEqual(g.board[0].size, 3); assert.strictEqual(R.speak(with1('elephant', 'cow', 4), 0), null);
  g = with1('pig', 'cow'); R.speak(g, 0); assert.strictEqual(g.board.filter(Boolean).length, 2); assert.strictEqual(g.turn, 0);
  g = with1('sheep', 'cow'); R.speak(g, 0); var left = g.orders.map(function (o) { return o.left; });
  for (var i = 1; i < 4; i++) R.move(g, { nest: 0 }, { cell: i }); assert.deepStrictEqual(g.orders.map(function (o) { return o.left; }), left); R.move(g, { nest: 0 }, { cell: 4 }); assert.strictEqual(g.orders[0].left, left[0] - 1);
  g = with1('cat', 'cow'); g.orders[1].left = 1; R.speak(g, 0); assert.strictEqual(g.orders[1].left, g.orders[1].time);
  g = with1('bee', 'cow'); R.speak(g, 0); var o = g.orders[0]; g.board[1] = pet(o.head, o.body, 2); assert.strictEqual(R.move(g, { cell: 1 }, { order: 0 }).points, 2 * (20 + o.left * 2)); assert.strictEqual(g.honey, false);
  g = with1('duck', 'cow'); R.speak(g, 0); assert.strictEqual(g.nests.length, 3);
});
test('a first round has what the first customer wants in the nests', function () {
  for (var s = 1; s < 9; s++) { var g = R.newGame(s); R.easyStart(g); R.move(g, { nest: 0 }, { cell: 0 }); R.move(g, { nest: 1 }, { cell: 0 }); assert.strictEqual(R.move(g, { cell: 0 }, { order: 0 }).type, 'served'); }
});
console.log(passed + ' passed');
