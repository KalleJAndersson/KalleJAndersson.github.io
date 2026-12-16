/* Run: node cottoncandy/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var CC = require('../js/rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

test('every hole shape has area 1 and contains its centre', function () {
  Object.keys(CC.SHAPES).forEach(function (k) {
    var u = CC.SHAPES[k].unit;
    assert(Math.abs(CC.polyArea(u) - 1) < 1e-6, k + ' area');
    assert(CC.pointInPoly(0, 0, u) || k === 'ell', k + ' centre');
  });
});

test('signed distance is positive inside and negative outside', function () {
  var sq = [{ x: -1, y: -1 }, { x: 1, y: -1 }, { x: 1, y: 1 }, { x: -1, y: 1 }];
  assert(Math.abs(CC.signedDist(0, 0, sq) - 1) < 1e-9);
  assert(Math.abs(CC.signedDist(3, 0, sq) + 2) < 1e-9);
});

test('same seed gives the same candy', function () {
  var a = CC.makeCandy(CC.rng(42)), b = CC.makeCandy(CC.rng(42));
  assert.strictEqual(JSON.stringify(a), JSON.stringify(b));
  assert(a.puffs.length > 80 && a.puffs.length < 220, 'puff count ' + a.puffs.length);
});

test('a fresh candy does not fit, and plucking the offenders makes it fit', function () {
  var s = CC.newRun(1); CC.startRound(s);
  var ev = CC.evaluate(s);
  assert(!ev.fits && ev.offenders.length > 0);
  ev.offenders.forEach(function (p) { p.alive = false; });
  var ev2 = CC.evaluate(s);
  assert(ev2.fits, 'fits after removing offenders');
  assert(ev2.score > 0);
});

test('plucking more lowers the score', function () {
  var s = CC.newRun(2); CC.startRound(s);
  CC.evaluate(s).offenders.forEach(function (p) { p.alive = false; });
  var before = CC.evaluate(s).score;
  var alive = s.candy.puffs.filter(function (p) { return p.alive; });
  alive.slice(0, 15).forEach(function (p) { p.alive = false; });
  assert(CC.evaluate(s).score < before);
});

test('pluck removes the puff under the cursor', function () {
  var s = CC.newRun(3); CC.startRound(s);
  var p = s.candy.puffs[s.candy.puffs.length - 1];
  var w = CC.puffWorld(s.candy, p);
  var removed = CC.pluck(s, w.x, w.y);
  assert(removed.indexOf(p) >= 0);
  assert.strictEqual(s.plucked, removed.length);
  assert.strictEqual(CC.pluck(s, 5000, 5000).length, 0, 'clicking empty space plucks nothing');
});

test('a splat scores 0 and resets the streak; scraper keeps 60%', function () {
  var s = CC.newRun(4); CC.startRound(s); s.streak = 3;
  var res = CC.doThrow(s);
  assert(!res.fits && res.score === 0 && s.streak === 0);
  var t = CC.newRun(4); CC.startRound(t); t.perks.push('scraper');
  var full = CC.evaluate(t);
  var r2 = CC.doThrow(t);
  assert(r2.scraped && r2.score > 0);
  assert(Math.abs(r2.score - Math.round(full.fluff * full.mult * 0.6)) <= 1);
});

test('round flow: win -> payout -> shop -> next round; lose after last throw', function () {
  var s = CC.newRun(5); CC.startRound(s);
  s.roundScore = s.quota;
  CC.evaluate(s).offenders.forEach(function (p) { p.alive = false; });
  CC.doThrow(s);
  assert.strictEqual(s.phase, 'roundWon');
  var coins = s.coins, pay = CC.payout(s);
  assert.strictEqual(s.coins, coins + pay.total);
  assert.strictEqual(s.phase, 'shop');
  assert.strictEqual(s.shop.length, 5);
  CC.leaveShop(s);
  assert.strictEqual(s.round, 2);
  for (var i = 0; i < 3; i++) CC.doThrow(s);
  assert.strictEqual(s.phase, 'gameOver');
});

test('shop: buying costs coins, respects slots, sells for half', function () {
  var s = CC.newRun(6); CC.startRound(s); s.coins = 100; CC.payout(s);
  var perkIdx = s.shop.findIndex(function (it) { return it.kind === 'perk'; });
  var id = s.shop[perkIdx].id, before = s.coins;
  assert(CC.buy(s, perkIdx));
  assert.strictEqual(s.coins, before - CC.PERKS[id].cost);
  assert(!CC.buy(s, perkIdx), 'cannot buy twice');
  s.powers = ['peek', 'peek', 'peek'];
  var powIdx = s.shop.findIndex(function (it) { return it.kind === 'power'; });
  assert.strictEqual(CC.canBuy(s, powIdx), 'full');
  var c = s.coins; CC.sellPerk(s, id);
  assert.strictEqual(s.coins, c + Math.floor(CC.PERKS[id].cost / 2));
});

test('powers: comb makes it fit, shoehorn widens, double dip doubles', function () {
  var s = CC.newRun(7); CC.startRound(s);
  s.powers = ['comb', 'doubleDip'];
  CC.usePower(s, 0);
  assert(CC.evaluate(s).fits);
  var single = CC.evaluate(s).score;
  CC.usePower(s, 0);
  assert(Math.abs(CC.evaluate(s).score - single * 2) <= 1);
  var t = CC.newRun(8); CC.startRound(t);
  var n = CC.evaluate(t).offenders.length;
  t.powers = ['shoehorn']; CC.usePower(t, 0);
  assert(CC.evaluate(t).offenders.length < n);
});

test('melting shrinks the candy over time, freezer stops it', function () {
  var s = CC.newRun(9); CC.startRound(s);
  CC.tick(s, 10);
  assert(s.candy.size < 1);
  var t = CC.newRun(9); CC.startRound(t); t.powers = ['freezer']; CC.usePower(t, 0);
  CC.tick(t, 10);
  assert.strictEqual(t.candy.size, 1);
});

test('quota rises each round and boss rounds are a bit lower', function () {
  for (var r = 2; r <= 20; r++) assert(CC.quota(r) > CC.quota(r - 1));
  assert(CC.quota(4, true) < CC.quota(4));
});

function jumpTo(seed, round) {
  var s = CC.newRun(seed); s.round = round - 1; CC.startRound(s); return s;
}

test('the Night Fair adds 10 rounds, each opening with its own new hole shape', function () {
  assert.strictEqual(CC.T.lastRound - CC.T.fairRound, 10);
  var seen = {};
  for (var r = CC.T.fairRound + 1; r <= CC.T.lastRound; r++) {
    var lv = CC.NIGHT_FAIR[r];
    assert(lv && lv.name && CC.SHAPES[lv.shape], 'level ' + r);
    assert(!seen[lv.shape], 'shape used twice: ' + lv.shape); seen[lv.shape] = true;
    var s = jumpTo(100 + r, r);
    assert.strictEqual(s.hole.shape, lv.shape, 'round ' + r + ' first hole');
    assert.strictEqual(s.level, lv);
    // the new shape does not show up before its round
    for (var i = 0; i < 40; i++) assert.notStrictEqual(CC.makeHole(CC.rng(i + 1), r - 1).shape, lv.shape);
  }
  assert.strictEqual(jumpTo(1, 12).level, null);
});

test('new shapes are proper outlines that a plucked candy can fit', function () {
  Object.keys(CC.NIGHT_FAIR).forEach(function (r) {
    var s = jumpTo(200 + +r, +r);
    var ev = CC.evaluate(s);
    assert(!ev.fits, r + ' fresh candy should not fit');
    ev.offenders.forEach(function (p) { p.alive = false; });
    var ev2 = CC.evaluate(s);
    assert(ev2.fits && ev2.score > 100, r + ' fits after plucking, score ' + ev2.score);
  });
});

test('Night Fair bosses: wind pushes, the bin shrinks, the finale spins and shrinks', function () {
  var w = jumpTo(1, 16);
  assert.strictEqual(w.boss, 'wind');
  var x0 = w.candy.x, y0 = w.candy.y; CC.tick(w, 2);
  assert(Math.hypot(w.candy.x - x0, w.candy.y - y0) > 5, 'candy drifted');
  w.holdCandy = true; var x1 = w.candy.x; CC.tick(w, 2);
  assert.strictEqual(w.candy.x, x1, 'no drift while the player holds the candy');

  var k = jumpTo(2, 20);
  assert.strictEqual(k.boss, 'shrink');
  var a0 = k.hole.area; CC.tick(k, 5);
  assert(k.hole.area < a0 * 0.95);
  CC.tick(k, 500);
  assert(Math.abs(k.hole.area - a0 * CC.T.shrinkMin) < 1e-6, 'shrinking stops at the floor');

  var f = jumpTo(3, 22);
  assert.strictEqual(f.boss, 'finale');
  var ang = f.hole.angle, fa = f.hole.area; CC.tick(f, 3);
  assert(f.hole.angle > ang && f.hole.area < fa);
  assert(CC.quota(22, 'finale') < CC.quota(22, true));
});

test('clearing round 12 opens the Night Fair, clearing round 22 wins', function () {
  var s = jumpTo(4, 12); CC.payout(s);
  assert(s.fairCleared && s.justFair && !s.won);
  CC.leaveShop(s);
  assert.strictEqual(s.round, 13); assert(!s.justFair);
  var t = jumpTo(5, 22); CC.payout(t);
  assert(t.won && t.justWon);
  CC.leaveShop(t);
  assert.strictEqual(t.level, null, 'endless after the finale');
});

console.log(passed + ' tests passed');
