// Run with: node shared/tests/battle.test.js
'use strict';
var assert = require('assert'), B = require('../battle.js');
var passed = 0;
function test(name, f) { f(); passed++; console.log('ok - ' + name); }
var g = function (f) { return { folder: f }; };
var on = { code: 'C', phase: 'on', us: 'b', playing: true, a: { name: 'Foxes' }, b: { name: 'Us' }, start: 1000, end: 100000, games: [Object.assign(g('x'), { seed: 7 }), g('y')], extra: null };

test('only battles that are going on are kept, and the rounds not sent yet stay', function () {
  var s = B.digest({ now: 5000, squads: [{ battles: [on, Object.assign({}, on, { phase: 'over' }), Object.assign({}, on, { us: '' })] }] }, { wait: [1] }, 3000);
  assert.deepStrictEqual(s, { skew: 2000, wait: [1], at: 3000, battles: [{ code: 'C', phase: 'on', us: 'b', open: false, foe: 'Foxes', start: 1000, end: 100000, games: ['x', 'y'], seeds: { x: 7, y: 0 }, playing: true }] });
});
test('a round belongs to a battle in one of its games, between the start and the end', function () {
  var s = B.digest({ now: 0, squads: [{ battles: [on] }] }, null, 0);
  assert.ok(B.live(s, 'x', 1000) && !B.live(s, 'x', 999) && !B.live(s, 'x', 100000) && !B.live(s, 'z', 2000));
  s.battles[0].playing = false;
  assert.ok(!B.live(s, 'x', 2000), 'came to the squad after it began');
});
test('after a tie only the surprise game counts, with its own clock', function () {
  var s = B.digest({ now: 0, squads: [{ battles: [Object.assign({}, on, { phase: 'on2', extra: { start: 200000, end: 500000, game: g('z') } })] }] }, null, 0);
  assert.ok(B.live(s, 'z', 200001) && !B.live(s, 'x', 200001));
});
test('an open challenge that waits is kept, a challenge by link is not', function () {
  var sent = { code: 'D', phase: 'sent', us: 'a', a: { name: 'Us' }, b: null, start: 0, end: 0, games: [], extra: null, playing: false };
  var s = B.digest({ now: 0, squads: [{ battles: [sent, Object.assign({}, sent, { open: true })] }] }, null, 0);
  assert.deepStrictEqual(s.battles.map(function (b) { return [b.open, b.foe]; }), [[true, '']]);
  assert.ok(B.askIn(s, 5000) === 30000 && !B.live(s, 'x', 5000));
});
test('it asks again right after a start or an end, and never without a battle', function () {
  assert.strictEqual(B.askIn({ battles: [] }, 0), 0);
  assert.strictEqual(B.askIn({ battles: [{ start: 5000, end: 9000, games: [] }] }, 0), 6000);
  assert.strictEqual(B.askIn({ battles: [{ start: 1, end: 9000, games: ['x'] }] }, 4000), 6000);
});
test('how the squads stand after a round', function () {
  var side = function (n) { return { avg: n }; };
  assert.strictEqual(B.standing({ a: side(null), b: side(5), lead: 'b' }, 'a'), 'One more from your squad has to play this one.');
  assert.strictEqual(B.standing({ a: side(7), b: side(5), lead: 'a' }, 'b'), 'Your squad is behind 5 to 7.');
  assert.strictEqual(B.standing({ a: side(5), b: side(5), lead: '' }, 'b'), 'All square at 5.');
  assert.deepStrictEqual([B.points(52814), B.points(1.2e6), B.points(74.5), B.points(null), B.left(34 * 60e3), B.left(45e3)], ['52,814', '1.2M', '74.5', '–', '34 min', '45 s']);
});
// ---------- shared/battlemode.js ----------
var fs = require('fs'), path = require('path'), SITE = path.join(__dirname, '..', '..'), BM = require('../battlemode.js');
test('three hard levels, never the same, and the same for the same seed', function () {
  Object.keys(BM.LEVELS).forEach(function (f) {
    var p = BM.LEVELS[f], seen = {};
    for (var s = 0; s < 400; s++) {
      var d = BM.draw(f, s * 7919);
      assert.deepStrictEqual(d, BM.draw(f, s * 7919));
      assert.ok(d.length === 3 && d[0] >= p[0] && d[0] < d[1] && d[1] < d[2] && d[2] <= p[1], f + ' ' + d);
      d.forEach(function (n) { seen[n] = 1; });
    }
    assert.strictEqual(Object.keys(seen).length, p[1] - p[0] + 1, f + ': every level can come');
  });
});
test('a star more beats any time, and faster is better', function () {
  assert.ok(BM.points(3, 9999) > BM.points(2, 1) && BM.points(2, 10) > BM.points(2, 20) && BM.points(0, 1) === 0);
});
test('games that need battlemode.js load it before their own scripts', function () {
  Object.keys(BM.FRESH).concat(Object.keys(BM.LEVELS)).forEach(function (f) {
    var html = fs.readFileSync(path.join(SITE, f, 'index.html'), 'utf8'), at = html.indexOf('shared/battlemode.js"');
    assert.ok(at > 0 && at < html.indexOf('src="js/'), f);
  });
});
test('every battle game with a score can tell it when the time is up', function () {
  var shelf = JSON.parse(fs.readFileSync(path.join(SITE, 'shared', 'tests', 'battle-games.json'), 'utf8'));
  shelf.forEach(function (f) {
    if (BM.LEVELS[f]) return;
    var html = fs.readFileSync(path.join(SITE, f, 'index.html'), 'utf8');
    var all = (html.match(/src="[^"]+\.js/g) || []).map(function (x) { return x.slice(5); }).filter(function (x) { return !/shared\/battle/.test(x); });
    assert.ok(all.some(function (x) { return /RoundNow = /.test(fs.readFileSync(path.join(SITE, f, x), 'utf8')); }), f + ' has no RoundNow');
  });
});
console.log(passed + ' tests passed');
