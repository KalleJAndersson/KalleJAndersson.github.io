/* node puttitthere/tests/rules.test.js   (SHOW=1 prints what the bot needs on each hole) */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js'), HOLES = require('../js/holes.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

function roll(h, b, angle, power) {
  R.putt(b, angle, power);
  while (b.moving) { R.step(h, b, R.STEP); b.events.length = 0; }
  return b;
}
function copy(b) { return Object.assign({}, b, { home: { x: b.home.x, y: b.home.y }, events: [] }); }
// Steps from every tile to the cup, so the bot knows which way is forward.
function field(h) {
  var d = {}, q = [[Math.floor(h.cup.x), Math.floor(h.cup.y)]], tun = h.tunnels.map(function (t) { return [Math.floor(t.x), Math.floor(t.y)]; });
  d[q[0]] = 0;
  while (q.length) {
    var p = q.shift(), next = [[p[0] + 1, p[1]], [p[0] - 1, p[1]], [p[0], p[1] + 1], [p[0], p[1] - 1]];
    tun.forEach(function (t, i) { if (t[0] === p[0] && t[1] === p[1]) next.push(tun[1 - i]); });
    next.forEach(function (n) { if (d[n] === undefined && '#~'.indexOf(h.at(n[0], n[1])) < 0) { d[n] = d[p] + 1; q.push(n); } });
  }
  return d;
}
// The bot tries many putts and keeps the best few places to go on from.
function solve(cells, max) {
  var h = R.build(cells), far = field(h), from = [R.newBall(h)];
  for (var s = 1; s <= max; s++) {
    var got = [];
    for (var i = 0; i < from.length; i++) for (var a = 0; a < 90; a++) for (var p = 1; p <= 9; p++) {
      var b = roll(h, copy(from[i]), a / 90 * Math.PI * 2, p / 9);
      if (b.sunk) return s;
      var k = far[[Math.floor(b.x), Math.floor(b.y)]];
      if (b.strokes === s && k !== undefined) got.push({ b: b, k: k + Math.hypot(b.x - h.cup.x, b.y - h.cup.y) * 0.1 });
    }
    from = got.sort(function (x, y) { return x.k - y.k; }).slice(0, 3).map(function (g) { return g.b; });
    if (!from.length) return 99;
  }
  return 99;
}

test('18 holes, every one can be played and finished under par by a good player', function () {
  assert.strictEqual(HOLES.length, 18);
  HOLES.forEach(function (h, i) {
    assert.strictEqual(R.problem(h.cells), '', h.name);
    var n = solve(h.cells, h.par);
    if (process.env.SHOW) console.log(i + 1, h.name, 'par', h.par, 'bot', n);
    assert.ok(n < h.par, h.name + ': the bot needs ' + n);
  });
});
test('a hole survives the trip through a link, and bad links are refused', function () {
  HOLES.forEach(function (h) { assert.strictEqual(R.decode(R.encode(h.cells)), h.cells); assert.ok(R.encode(h.cells).length < 200); });
  ['', 'zzz', 'b117', 'a999999', 'a50j', '<script>', null].forEach(function (c) { assert.strictEqual(R.decode(c), null); });
});
test('water costs a stroke and puts the ball back', function () {
  var h = R.build(HOLES[3].cells), b = roll(h, R.newBall(h), -Math.PI / 2, 0.75);
  assert.strictEqual(b.strokes, 2); assert.strictEqual(b.x, h.tee.x); assert.strictEqual(b.y, h.tee.y);
});
test('the ball never leaves the course or ends in a wall', function () {
  HOLES.forEach(function (o) {
    var h = R.build(o.cells);
    for (var i = 0; i < 60; i++) {
      var b = roll(h, R.newBall(h), i * 0.37, 1), c = h.at(Math.floor(b.x), Math.floor(b.y));
      assert.ok(c !== '#' && b.x > 0 && b.y > 0 && b.x < R.W && b.y < R.H, o.name + ' ' + i);
    }
  });
});
test('fewer strokes give more points and stars', function () {
  assert.ok(R.points(3, 1) > R.points(3, 2) && R.points(3, 2) > R.points(3, 3) && R.points(3, 9) > 0);
  assert.deepStrictEqual([R.stars(3, 2), R.stars(3, 3), R.stars(3, 6)], [3, 2, 1]);
});
console.log(passed + ' passed');
