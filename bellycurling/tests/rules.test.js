/* node bellycurling/tests/rules.test.js   (SHOW=1 prints how often a decent player wins on each rink) */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function rng(a) { return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function settle(sh) { var n = 0; while (R.moving(sh)) { R.step(sh, R.STEP); assert.ok(n++ < 4000, 'comes to rest'); } return sh; }
var plain = { things: [] };

test('the right power stops every penguin near the middle', function () {
  R.TEAM.forEach(function (k) { var sh = R.newSheet(plain), s = R.slide(sh, 0, k, 0, R.needed(k)); settle(sh); assert.ok(R.dist(s) < 0.3, k + ' ' + R.dist(s)); });
});
test('sweeping makes it go further and steers it', function () {
  var a = R.newSheet(plain), b = R.newSheet(plain), s = R.slide(a, 0, 'bo', 0, 0.3), q = R.slide(b, 0, 'bo', 0, 0.3);
  b.sweep = 1; b.steer = 1; settle(a); settle(b);
  assert.ok(q.z > s.z + 2 && q.x > 0.8, q.z + ' ' + q.x);
});
test('a heavy penguin knocks others further than a light one', function () {
  function hit(k) { var sh = R.newSheet(plain); var o = R.slide(sh, 1, 'bo', 0, 0); o.z = 16; o.vz = 0; R.slide(sh, 0, k, 0, 0.55); settle(sh); return o.live ? o.z : 99; }
  assert.ok(hit('berta') > hit('pip') + 0.5);
});
test('points: one for each penguin closer than the best of the others', function () {
  function put(list) { return { stones: list.map(function (l) { return { team: l[0], x: 0, z: R.HOUSE + l[1], r: 0.42, live: true }; }) }; }
  assert.deepStrictEqual([R.count(put([[0, 0.2], [0, 1], [1, 1.5], [0, 2]])).n, R.count(put([[1, 0.2], [0, 1]])).team, R.count(put([[0, 5]])).team], [2, 1, -1]);
});
test('drums kick, polished ice glides, bubbles push, and a snowball rolls from side to side', function () {
  function go(things, x, power) { var sh = R.newSheet({ things: things }), s = R.slide(sh, 0, 'bo', 0, power); s.x = x; settle(sh); return s; }
  assert.ok(go([{ kind: 'drum', x: 0, z: 18, r: 0.46 }], 0, 0.9).z < go([{ kind: 'rock', x: 0, z: 18, r: 0.42 }], 0, 0.9).z - 0.3);
  assert.ok(go([{ kind: 'slick', x: 0, z: 9, r: 1.2 }], 0, 0.3).z > go([], 0, 0.3).z + 1);
  assert.ok(go([{ kind: 'blow', x: 0, z: 9, r: 1.2, push: 1.5 }], 0, 0.5).x > 0.5);
  var b = { kind: 'ball', z: 9, r: 0.55, far: 2, pace: 1.7, from: 0 }; assert.ok(Math.abs(R.where(b, 0)) < 0.01 && R.where(b, R.lap({ things: [b] }) / 4) > 1.99);
});
test('at least twice the 10 rinks there were; snowballs stay before the red line and share one pace', function () {
  assert.ok(R.RINKS.length >= 20);
  R.RINKS.forEach(function (r) { var balls = r.things.filter(function (o) { return o.kind === 'ball'; }); balls.forEach(function (o) { assert.ok(o.z + o.r < R.SHORT && o.pace === balls[0].pace && o.far + o.r < R.SIDE + 0.1, r.name); }); });
});
test('a decent player wins the first rinks and has to work for the last ones', function () {
  function match(rink, rand, you) {
    var sum = [0, 0];
    for (var e = 0; e < 2 || (sum[0] === sum[1] && e < 6); e++) {
      var sh = R.newSheet(rink), left = [R.TEAM.slice(), R.TEAM.slice()];
      for (var i = 0; i < 8; i++) {
        var team = (i + e + 1) % 2, th = R.thinker(sh, team, left[team], team ? rink.miss : you, rand);
        while (!th.done) th.next();
        left[team].splice(left[team].indexOf(th.best.kind), 1);
        R.slide(sh, team, th.best.kind, th.best.angle, th.best.power); settle(sh); sh.t += rand() * 3; sh.stones.forEach(function (s) { s.thrown = false; }); sh.events.length = 0;
      }
      var c = R.count(sh); if (c.team >= 0) sum[c.team] += c.n;
    }
    return sum[0] - sum[1];
  }
  var games = process.env.SHOW ? 24 : 8, rates = R.RINKS.map(function (r, i) {
    var won = 0, rand = rng(i + 5);
    for (var g = 0; g < games; g++) if (match(r, rand, 1.3) > 0) won++;
    if (process.env.SHOW) console.log(i + 1, r.name, Math.round(100 * won / games) + '% won');
    return won / games;
  });
  assert.ok(rates[0] + rates[1] + rates[2] > rates[7] + rates[8] + rates[9]);
  assert.ok(rates[10] + rates[11] > rates[18] + rates[19]);
  rates.forEach(function (r, i) { assert.ok(r > 0, 'rink ' + (i + 1) + ' can be won'); });
});
test('points grow with the margin, a lost match gives none', function () {
  assert.ok(R.points(4, 0) > R.points(1, 2)); assert.strictEqual(R.points(0, 3), 0); assert.strictEqual(R.stars(1) + R.stars(2) + R.stars(5), 6);
});
console.log(passed + ' passed');
