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


// ------------------------------------------------------------ new: stories, hazards, combo, towers, daily, party

test('every window has a story and three different story choices, one of them right', function () {
  for (var seed = 1; seed <= 30; seed++) {
    var s = SP.newRun(seed); SP.startStreet(s);
    var w = s.win;
    assert(w.story >= 0 && w.story < SP.STORIES.length);
    assert.strictEqual(new Set(w.storyChoices).size, 3);
    assert(w.storyChoices.indexOf(w.story) >= 0);
  }
  var r = SP.STORY_REGION;
  assert(r[0] >= 0 && r[2] <= SP.GW && r[3] <= SP.GH);
});

test('the story bonus is bigger the less glass you wiped, and only counts once', function () {
  assert(SP.storyBonus(0.05) > SP.storyBonus(0.5) && SP.storyBonus(0.5) > SP.storyBonus(1) - 1);
  assert(SP.storyBonus(1) >= 20);
  var s = SP.newRun(21); SP.startStreet(s);
  assert.strictEqual(SP.guessStory(s, 0), null, 'not before the resident');
  SP.guess(s, s.win.answer);
  var before = s.score, right = s.win.storyChoices.indexOf(s.win.story);
  var st = SP.guessStory(s, right);
  assert(st.right && st.bonus > 100, 'barely wiped: ' + st.bonus);
  assert.strictEqual(s.score, before + st.bonus);
  assert.strictEqual(SP.guessStory(s, right), null);
  SP.nextWindow(s);
  SP.guess(s, s.win.answer);
  var wrong = SP.guessStory(s, (s.win.storyChoices.indexOf(s.win.story) + 1) % 3);
  assert(!wrong.right && wrong.bonus === 0);
});

test('pigeons splat mud on a telling spot, preferably one you cleaned', function () {
  var s = SP.newRun(8); s.street = 1; SP.startStreet(s);
  var w = s.win, k = SP.telling(s)[0], rg = SP.REGIONS[k], y = (rg[1] + rg[3]) / 2;
  SP.beginSwipe(s);
  for (var yy = rg[1]; yy <= rg[3]; yy += 0.03) SP.wipe(s, rg[0], yy, rg[2], yy);
  SP.endSwipe(s);
  var cleanBefore = SP.regionClean(s, k);
  assert(w.pigeonAt.length === 1);
  SP.tick(s, w.pigeonAt[0] + 0.01);
  var ev = w.events.filter(function (e) { return e.type === 'pigeon'; });
  assert.strictEqual(ev.length, 1);
  assert(SP.telling(s).indexOf(ev[0].key) >= 0);
  if (cleanBefore > 0.3 && SP.telling(s).filter(function (t) { return SP.regionClean(s, t) > 0.3; }).length === 1) {
    assert.strictEqual(ev[0].key, k);
  }
  assert(w.grime.some(function (g) { return g === 2; }), 'mud on the glass');
});

test('rain lets fog creep back over clean glass that borders grime', function () {
  var s = SP.newRun(12); s.street = 2; SP.startStreet(s);
  var w = s.win;
  assert(w.rain > 0);
  SP.beginSwipe(s);
  SP.wipe(s, 0.1, 0.6, 0.9, 0.6);
  SP.endSwipe(s);
  var clean0 = SP.cleanShare(s);
  for (var i = 0; i < 40; i++) SP.tick(s, 0.25);
  assert(SP.cleanShare(s) < clean0, 'fogged up again');
  // clean glass far from any grime stays clean
  var t = SP.newRun(12); t.street = 2; SP.startStreet(t);
  for (var c = 0; c < t.win.grime.length; c++) t.win.grime[c] = 0;
  for (var j = 0; j < 40; j++) SP.tick(t, 0.25);
  assert.strictEqual(SP.cleanShare(t), 1);
});

test('the rival across the street: beat them for a bonus', function () {
  var s = SP.newRun(14); s.street = 3; SP.startStreet(s);
  var w = s.win;
  assert(w.rivalAt > 0 && w.rivalAt < w.wave);
  var quick = SP.guess(s, w.answer);
  assert(quick.rivalBeat);
  SP.nextWindow(s);
  SP.tick(s, s.win.rivalAt + 0.1);
  assert(s.win.rivalDone && s.win.events.some(function (e) { return e.type === 'rival'; }));
  var slow = SP.guess(s, s.win.answer);
  assert(!slow.rivalBeat);
});

test('long swipes over fresh grime build a combo, scrubbing breaks it', function () {
  var s = SP.newRun(15); SP.startStreet(s);
  var w = s.win;
  SP.beginSwipe(s); SP.wipe(s, 0.05, 0.2, 0.95, 0.2); var a = SP.endSwipe(s);
  assert(a.good && a.combo === 1);
  SP.beginSwipe(s); SP.wipe(s, 0.05, 0.5, 0.95, 0.5); var b = SP.endSwipe(s);
  assert(b.good && b.combo === 2);
  SP.beginSwipe(s); SP.wipe(s, 0.05, 0.2, 0.95, 0.2); var c = SP.endSwipe(s);
  assert(!c.good && c.combo === 0, 'same strip again');
  assert.strictEqual(w.bestCombo, 2);
  var done = SP.guess(s, w.answer);
  assert.strictEqual(done.combo, 2);
  assert(done.points >= SP.BASE_POINTS + 2 * SP.COMBO_POINTS);
});

test('towers: floors get harder, the top is a boss window with four look-alikes', function () {
  SP.TOWERS.forEach(function (t, n) {
    var first = SP.towerFloor(n, 0), boss = SP.towerFloor(n, t.floors - 1);
    assert(boss.boss && boss.cards === 4 && boss.pigeons >= 1 && boss.rain > 0 && boss.rival > 0);
    assert(SP.towerFloor(n, t.floors - 2).mud >= first.mud);
    var s = SP.newTower(5, n); SP.startStreet(s);
    s.st.index = t.floors - 1; SP.startWindow(s);
    assert.strictEqual(s.win.cards.length, 4);
    assert.strictEqual(new Set(s.win.cards.map(function (c) { return c.name; })).size, 4);
    var c = s.win.cards, real = c[s.win.answer].look;
    c.forEach(function (x) { if (!x.real) assert.strictEqual(SP.diffKeys(real, x.look).length, 1); });
    assert.strictEqual(SP.telling(s).length, 3);
  });
});

test('a careful player can climb every tower within the swipes', function () {
  var worst = {};
  for (var seed = 1; seed <= 80; seed++) {
    SP.TOWERS.forEach(function (t, n) {
      var s = SP.newTower(seed, n); SP.startStreet(s);
      do {
        assert(botSwipes(s, 0.6), 'tower ' + n + ' floor ' + s.st.index + ' seed ' + seed);
        worst[n] = Math.max(worst[n] || 0, s.win.used);
        SP.guess(s, s.win.answer);
      } while (SP.nextWindow(s) === 'window');
      assert.strictEqual(s.tower.ropes, SP.ROPES);
    });
  }
  console.log('   most swipes per tower:', JSON.stringify(worst));
});

test('three misses cut every rope', function () {
  var s = SP.newTower(3, 0); SP.startStreet(s);
  for (var i = 0; i < 3; i++) {
    assert(!SP.towerFailed(s));
    SP.guess(s, (s.win.answer + 1) % s.win.cards.length);
    SP.nextWindow(s);
  }
  assert(SP.towerFailed(s));
});

test('the daily window is the same for everyone and ranks fewest swipes first', function () {
  var a = SP.newRun(777), b = SP.newRun(777);
  SP.startStreet(a, SP.dailyDef(777)); SP.startStreet(b, SP.dailyDef(777));
  assert.strictEqual(JSON.stringify(a.win.cards), JSON.stringify(b.win.cards));
  assert.strictEqual(a.win.story, b.win.story);
  var two = SP.dailyScore({ result: 'right', used: 2, timeLeft: 1 });
  var three = SP.dailyScore({ result: 'right', used: 3, timeLeft: 15.5 });
  assert(two > three, 'fewer swipes beat a quicker guess');
  assert(SP.dailyScore({ result: 'right', used: 2, timeLeft: 9 }) > two);
  assert.strictEqual(SP.dailyScore({ result: 'wrong', used: 1 }), 0);
  assert.deepStrictEqual(SP.dailyFromScore(three), { used: 3, secs: 15.5 });
  for (var d = 1; d < 60; d++) {
    var s = SP.newRun(d * 101); SP.startStreet(s, SP.dailyDef(d * 101));
    assert(botSwipes(s, 0.6), 'daily ' + d);
    assert(s.win.used <= SP.DAILY_MAX_SWIPES);
  }
});

test('party: the same seed and the same swipes give the same glass on every device', function () {
  var host = SP.newRun(4242), phone = SP.newRun(4242);
  SP.startStreet(host, SP.partyDef()); SP.startStreet(phone, SP.partyDef());
  assert.strictEqual(JSON.stringify(host.win.cards), JSON.stringify(phone.win.cards));
  var segs = [[0.1, 0.3, 0.8, 0.35], [0.8, 0.35, 0.2, 0.9], [0.2, 0.9, 0.9, 1.1]];
  [host, phone].forEach(function (s) {
    SP.beginSwipe(s); segs.forEach(function (g) { SP.wipe(s, g[0], g[1], g[2], g[3]); }); SP.endSwipe(s);
  });
  assert.deepStrictEqual(host.win.grime, phone.win.grime);
  assert(!SP.tick(host, 300), 'the party clock lives on the host, not in the window');
  assert.strictEqual(host.win.pigeonAt.length + host.win.rain + host.win.rivalAt, 0);
});

console.log(passed + ' tests passed');
