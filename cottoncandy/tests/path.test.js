/* Run: node cottoncandy/tests/path.test.js  (no dependencies; plays the bot on every level, ~20 s) */
'use strict';
var assert = require('assert');
var CC = require('../js/rules.js');
var P = require('../js/path.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

var bot = require('../tools/path-bot.js'), play = bot.play, botThrow = bot.botThrow;

test('60 levels in 6 worlds, quotas climb within each star, 3 throws all played', function () {
  assert.strictEqual(P.LEVELS.length, 60);
  P.LEVELS.forEach(function (L) {
    assert(L.stars[0] < L.stars[1] && L.stars[1] < L.stars[2], 'level ' + L.n);
    assert(L.world >= 0 && L.world < 6);
  });
  var s = P.start(1);
  botThrow(s, 0, 2);
  assert.strictEqual(s.phase, 'aim', 'keeps going after the first throw even past the quota');
});

test('a level is the same every try', function () {
  var a = P.start(17), b = P.start(17);
  assert.strictEqual(a.hole.shape, b.hole.shape);
  assert.strictEqual(a.candy.puffs.length, b.candy.puffs.length);
});

test('new shapes open their level, bosses every 5th, free powers from level 6', function () {
  assert.strictEqual(P.level(1).shape, 'circle');
  assert.strictEqual(P.start(1).hole.shape, 'circle');
  var shown = P.LEVELS.filter(function (L) { return L.shape; }).length;
  assert(shown >= 15, 'shapes introduced: ' + shown);
  assert.strictEqual(P.level(10).boss, 'spin');
  assert.strictEqual(P.level(60).boss, 'finale');
  assert.strictEqual(P.level(5).gifts.length, 0);
  assert.deepStrictEqual(P.start(6).powers, ['peek']);
});

test('progress: stars only go up, next level unlocks with 1 star', function () {
  var prog = { stars: {}, best: {} };
  assert(P.unlocked(prog, 1) && !P.unlocked(prog, 2));
  var q = P.level(1).stars;
  assert.strictEqual(P.record(prog, 1, q[1]).stars, 2);
  assert.strictEqual(P.record(prog, 1, q[0]).newStars, 0);
  assert.strictEqual(prog.stars[1], 2);
  assert(P.unlocked(prog, 2));
  assert.strictEqual(P.totalStars(prog), 2);
  assert.strictEqual(P.nextLevel(prog), 2);
});

test('balance: a careful bot gets 3 stars everywhere, a sloppy slow one clears the first worlds', function () {
  var three = 0, low = [], slop = 0;
  for (var n = 1; n <= 60; n++) {
    var s = play(n, 0.04, 15);
    var st = P.starsFor(n, s.roundScore);
    if (st === 3) three++; else low.push(n + ':' + st);
    if (n <= 20 && P.starsFor(n, play(n, 0.2, 25).roundScore) >= 1) slop++;
  }
  console.log('   careful bot 3 stars on ' + three + '/60' + (low.length ? ' (not: ' + low.join(' ') + ')' : '') + '; sloppy bot clears ' + slop + '/20 early levels');
  assert.strictEqual(three, 60, 'careful bot 3 stars on ' + three + '/60');
  assert(slop >= 14, 'sloppy bot clears ' + slop + '/20');
});

console.log('\n' + passed + ' tests passed');
