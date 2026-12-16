/* Run: node squeakypeek/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var SP = require('../js/rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

// A careful player: swipes straight across each telling feature's patch of glass,
// several patches in one swipe when the soap lasts, until every one is clean enough.
function botSwipes(s, need) {
  var w = s.win, rad = SP.bladeRadius(s);
  function passes() {
    var segs = [];
    SP.telling(s).forEach(function (k) {
      if (SP.regionClean(s, k) >= need) return;
      var rg = SP.REGIONS[k], h = rg[3] - rg[1], rows = Math.max(1, Math.ceil(h / (rad * 1.6)));
      for (var i = 0; i < rows; i++) {
        var y = rg[1] + h * (i + 0.5) / rows;
        segs.push([rg[0] + rad * 0.3, y, rg[2] - rad * 0.3, y]);
      }
    });
    return segs.sort(function (a, b) { return a[1] - b[1]; });
  }
  var guard = 0;
  while (w.used < w.strokes && passes().length && guard++ < 20) {
    var segs = passes();
    SP.beginSwipe(s);
    var x = segs[0][0], y = segs[0][1];
    segs.forEach(function (sg) {
      SP.wipe(s, x, y, sg[0], sg[1]);
      SP.wipe(s, sg[0], sg[1], sg[2], sg[3]);
      x = sg[2]; y = sg[3];
    });
    SP.endSwipe(s);
  }
  return SP.telling(s).every(function (k) { return SP.regionClean(s, k) >= need; });
}

test('regions sit inside the glass', function () {
  Object.keys(SP.REGIONS).forEach(function (k) {
    var r = SP.REGIONS[k];
    assert(r[0] >= 0 && r[2] <= SP.GW && r[1] >= 0 && r[3] <= SP.GH && r[0] < r[2] && r[1] < r[3], k);
  });
});

test('same seed gives the same street', function () {
  var a = SP.newRun(7), b = SP.newRun(7);
  SP.startStreet(a); SP.startStreet(b);
  assert.strictEqual(JSON.stringify(a.win.cards), JSON.stringify(b.win.cards));
  assert.deepStrictEqual(a.win.grime, b.win.grime);
});

test('the three residents always look different, and each decoy differs from the real one', function () {
  for (var seed = 1; seed <= 40; seed++) {
    var s = SP.newRun(seed);
    for (var st = 0; st < 10; st++) {
      s.street = st; SP.startStreet(s);
      var c = s.win.cards, real = c[s.win.answer].look, diff = SP.streetDef(st).diff;
      assert.strictEqual(c.filter(function (x) { return x.real; }).length, 1);
      assert(!SP.sameLook(c[0].look, c[1].look) && !SP.sameLook(c[1].look, c[2].look) && !SP.sameLook(c[0].look, c[2].look));
      c.forEach(function (x) { if (!x.real) assert.strictEqual(SP.diffKeys(real, x.look).length, diff); });
      assert.strictEqual(SP.telling(s).length, diff * 2, 'decoys change different features');
      assert.strictEqual(new Set(c.map(function (x) { return x.name; })).size, 3);
    }
  }
});

test('a dirty window shows nothing; you only see what you wipe', function () {
  var s = SP.newRun(3); SP.startStreet(s);
  SP.FEATURE_KEYS.forEach(function (k) { assert.strictEqual(SP.regionClean(s, k), 0); });
  assert(SP.beginSwipe(s));
  var rg = SP.REGIONS.glasses, y = (rg[1] + rg[3]) / 2;
  SP.wipe(s, rg[0], y, rg[2], y);
  SP.endSwipe(s);
  assert(SP.regionClean(s, 'glasses') > 0.9, 'glasses ' + SP.regionClean(s, 'glasses'));
  assert.strictEqual(SP.regionClean(s, 'pet'), 0);
  assert.strictEqual(SP.regionClean(s, 'wall'), 0);
});

test('a swipe runs dry, and scrubbing back and forth does not beat mud', function () {
  var s = SP.newRun(5); SP.startStreet(s);
  SP.beginSwipe(s);
  for (var i = 0; i < 40; i++) SP.wipe(s, 0.1, 0.1 + i * 0.03, 0.9, 0.1 + i * 0.03);
  assert(s.win.swipeLeft <= 1e-9);
  assert(SP.cleanShare(s) < 0.6, 'one swipe cleaned ' + SP.cleanShare(s));
  // mud: cell of 2 wiped many times in one swipe still has 1 left
  s.win.grime[0] = 2; s.win.touched = {};
  s.win.swipeLeft = 5;
  for (var j = 0; j < 10; j++) SP.wipe(s, 0.01, 0.01, 0.02, 0.02);
  assert.strictEqual(s.win.grime[0], 1);
  SP.endSwipe(s);
});

test('swipes are capped; guessing scores fewer swipes higher', function () {
  var s = SP.newRun(9); SP.startStreet(s);
  var n = s.win.strokes;
  for (var i = 0; i < n; i++) { assert(SP.beginSwipe(s)); SP.endSwipe(s); }
  assert(!SP.beginSwipe(s));
  var lazy = SP.guess(s, s.win.answer);
  SP.nextWindow(s);
  SP.beginSwipe(s); SP.endSwipe(s);
  var quick = SP.guess(s, s.win.answer);
  assert(quick.points > lazy.points && quick.coins > lazy.coins);
  SP.nextWindow(s);
  var wrong = SP.guess(s, (s.win.answer + 1) % 3);
  assert.strictEqual(wrong.result, 'wrong'); assert.strictEqual(wrong.points, 0);
});

test('waiting too long makes them wave, for no points', function () {
  var s = SP.newRun(11); SP.startStreet(s);
  assert(!SP.tick(s, 5));
  assert(SP.tick(s, 100));
  assert.strictEqual(s.win.done.result, 'waved');
  assert.strictEqual(SP.guess(s, 0), null);
});

test('a careful player can tell every resident apart within the swipes on every street', function () {
  var worst = {};
  for (var seed = 1; seed <= 150; seed++) {
    var s = SP.newRun(seed);
    for (var st = 0; st < 10; st++) {
      s.street = st; SP.startStreet(s);
      do {
        var ok = botSwipes(s, 0.6);
        assert(ok, 'seed ' + seed + ' street ' + st + ' window ' + s.st.index + ' used ' + s.win.used + '/' + s.win.strokes);
        worst[st] = Math.max(worst[st] || 0, s.win.used);
        SP.guess(s, s.win.answer);
      } while (SP.nextWindow(s) === 'window');
    }
  }
  console.log('   most swipes per street:', JSON.stringify(worst));
});

test('a street of perfect guesses gets stars and coins, and the shop sells upgrades', function () {
  var s = SP.newRun(2); SP.startStreet(s);
  do { SP.beginSwipe(s); SP.endSwipe(s); SP.guess(s, s.win.answer); } while (SP.nextWindow(s) === 'window');
  var out = SP.endStreet(s);
  assert.strictEqual(out.stars, 3);
  assert.strictEqual(s.street, 1);
  assert(s.coins >= SP.upgradeCost(s, 'blade'));
  var r0 = SP.bladeRadius(s);
  assert(SP.buy(s, 'blade'));
  assert(SP.bladeRadius(s) > r0);
  s.coins = 999;
  assert(SP.buy(s, 'soap')); assert(!SP.buy(s, 'soap'), 'soap has one level');
  assert.strictEqual(SP.wipePower(s), 2);
  SP.buy(s, 'sponge'); SP.buy(s, 'snooze'); SP.buy(s, 'gossip');
  SP.startStreet(s);
  assert.strictEqual(s.win.strokes, SP.streetDef(1).strokes + 1);
  assert.strictEqual(s.win.wave, SP.streetDef(1).wave + 3);
  var tip = SP.gossip(s);
  assert(SP.telling(s).indexOf(tip) >= 0);
  assert.strictEqual(SP.gossip(s), null, 'once per window');
});

test('a street with mostly wrong guesses earns no stars', function () {
  var s = SP.newRun(4); SP.startStreet(s);
  do { SP.guess(s, (s.win.answer + 1) % 3); } while (SP.nextWindow(s) === 'window');
  assert.strictEqual(SP.endStreet(s).stars, 0);
});

test('streets get harder and endless keeps going', function () {
  assert(SP.streetDef(0).wave > SP.streetDef(7).wave);
  assert(SP.streetDef(0).strokes > SP.streetDef(7).strokes);
  for (var i = 0; i < 12; i++) assert(SP.streetDef(i).strokes >= 5, 'always room for a spare swipe');
  assert(SP.streetDef(12).endless && SP.streetDef(12).wave >= 8);
});

console.log(passed + ' tests passed');
