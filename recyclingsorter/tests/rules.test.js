/* Run: node recyclingsorter/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var RS = require('../js/rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

// a perfect player: acts on the front item as soon as it is a third of the way along
function perfect(s, react) {
  var it = RS.front(s);
  if (!it || it.x < (react || 0.3)) return;
  var need = RS.prepNeeded(it, s.rules);
  if (need === 'dismantle') RS.dismantle(s, it.uid);
  else if (need === 'rinse') RS.rinse(s, it.uid);
  else RS.sort(s, it.uid, RS.binFor(it.type, s.rules));
}
// a player who never learns new rules: sorts by the material only, the level 1-3 way
function stubborn(s) {
  var it = RS.front(s);
  if (!it || it.x < 0.3) return;
  var bin = RS.binFor(it.type, RS.rulesFor(3));
  if (s.bins.indexOf(bin) < 0) bin = 'rest';
  RS.sort(s, it.uid, bin);
}
function run(n, seed, player, maxT) {
  var s = RS.createShift(n, seed), dt = 1 / 30;
  while (!s.over && s.time < (maxT || 600)) { RS.step(s, dt); player(s); }
  return s;
}

test('every item has a name in both languages and a known material', function () {
  Object.keys(RS.ITEMS).forEach(function (k) {
    var it = RS.ITEMS[k];
    assert.ok(it.name.en && it.name.sv, k);
    assert.ok(['paper', 'plastic', 'glass', 'metal', 'food', 'textile', 'hazard', 'rest'].indexOf(it.mat) >= 0, k);
    (it.parts || []).forEach(function (p) { assert.ok(RS.ITEMS[p], k + ' part ' + p); });
  });
});

test('one new rule per level, and each level has a config', function () {
  for (var n = 1; n <= RS.LEVELS.length; n++) assert.ok(RS.newRule(n), 'level ' + n);
  assert.strictEqual(RS.RULES.length + RS.DAYS.length, RS.LEVELS.length);
  RS.DAYS.forEach(function (d, i) {
    assert.strictEqual(d.level, RS.RULES.length + 1 + i);
    assert.ok(d.title.sv && d.text.sv, d.id);
    assert.ok(RS.poolFor(d.level).some(function (k) { return RS.touchedBy(k, d.more); }), d.id);
  });
});

test('every item that can show up has its bin available on that level', function () {
  for (var n = 1; n <= RS.ENDLESS; n++) {
    var rules = RS.rulesFor(n), bins = RS.binsFor(rules);
    RS.poolFor(n).forEach(function (k) {
      assert.ok(bins.indexOf(RS.binFor(k, rules)) >= 0, k + ' on level ' + n);
      (RS.ITEMS[k].parts || []).forEach(function (p) { assert.ok(bins.indexOf(RS.binFor(p, rules)) >= 0, p); });
    });
  }
});

test('every new rule changes the answer for some item the player already met or meets now', function () {
  for (var n = 2; n <= RS.RULES.length; n++) {
    var before = RS.rulesFor(n - 1), now = RS.rulesFor(n), changed = 0;
    RS.poolFor(n).forEach(function (k) {
      var item = { type: k, rinsed: false };
      if (RS.binFor(k, before) !== RS.binFor(k, now) || RS.prepNeeded(item, before) !== RS.prepNeeded(item, now)) changed++;
    });
    if (now.strict) continue; // zero tolerance changes the penalty, not the bins
    assert.ok(changed > 0, 'level ' + n + ' rule ' + RS.newRule(n).id);
  }
});

test('rules get stricter: the pizza box moves from Paper to Residual', function () {
  assert.strictEqual(RS.binFor('pizzabox', RS.rulesFor(3)), 'paper');
  assert.strictEqual(RS.binFor('pizzabox', RS.rulesFor(4)), 'rest');
  assert.strictEqual(RS.judge({ type: 'pizzabox' }, 'paper', RS.rulesFor(4)).reason, 'greasy');
});

test('a dirty yogurt cup needs a rinse once rinsing is a rule', function () {
  var r4 = RS.rulesFor(4), r5 = RS.rulesFor(5);
  assert.ok(RS.judge({ type: 'yogurt', rinsed: false }, 'plastic', r4).ok);
  assert.strictEqual(RS.judge({ type: 'yogurt', rinsed: false }, 'plastic', r5).reason, 'rinse');
  assert.ok(RS.judge({ type: 'yogurt', rinsed: true }, 'plastic', r5).ok);
});

test('composites are fine whole until the take-apart rule, then their parts split up', function () {
  assert.ok(RS.judge({ type: 'jar' }, 'glass', RS.rulesFor(7)).ok);
  assert.strictEqual(RS.judge({ type: 'jar' }, 'glass', RS.rulesFor(8)).reason, 'dismantle');
  var s = RS.createShift(8, 1);
  var jar = RS.spawn(s, 'jar', 0.5), q = s.conf.quota;
  var res = RS.dismantle(s, jar.uid);
  assert.deepStrictEqual(res.parts.map(function (p) { return p.type; }), ['jarglass', 'lid']);
  assert.strictEqual(s.conf.quota, q + 1);
  assert.ok(RS.sort(s, res.parts[0].uid, 'glass').ok);
  assert.ok(RS.sort(s, res.parts[1].uid, 'metal').ok);
});

test('deposit items pay a coin, glass splits by colour, drinking glass is Residual', function () {
  var s = RS.createShift(10, 2);
  var can = RS.spawn(s, 'can', 0.5);
  assert.ok(RS.sort(s, can.uid, 'deposit').coin);
  assert.strictEqual(RS.binFor('wine', s.rules), 'glassColor');
  assert.strictEqual(RS.binFor('clearbottle', s.rules), 'glassClear');
  assert.strictEqual(RS.binFor('drinkglass', s.rules), 'rest');
  assert.strictEqual(RS.judge({ type: 'drinkglass' }, 'glassClear', s.rules).reason, 'notPack');
});

test('zero tolerance doubles the contamination per mistake', function () {
  var a = RS.createShift(10, 3), b = RS.createShift(11, 3);
  RS.sort(a, RS.spawn(a, 'newspaper').uid, 'rest');
  RS.sort(b, RS.spawn(b, 'newspaper').uid, 'rest');
  assert.strictEqual(a.dirt, 1); assert.strictEqual(b.dirt, 2);
});

test('items that fall off the belt count as missed and contaminate', function () {
  var s = RS.createShift(1, 4);
  var t = 0;
  while (!s.over && t < 200) { RS.step(s, 0.1); t += 0.1; }
  assert.ok(s.over && !s.won);
  assert.ok(s.missed >= 1);
});

test('a perfect player clears every level with three stars', function () {
  for (var n = 1; n <= RS.LEVELS.length; n++) {
    for (var seed = 1; seed <= 5; seed++) {
      var s = run(n, seed * 97 + n, perfect);
      assert.ok(s.won, 'level ' + n + ' seed ' + seed);
      assert.strictEqual(RS.stars(s), 3);
      assert.strictEqual(s.correct, s.conf.quota);
    }
  }
});

test('a player who ignores new rules fails the later levels', function () {
  var failed = 0;
  for (var n = 6; n <= RS.RULES.length; n++) {
    var s = run(n, 1234 + n, stubborn);
    if (!s.won) failed++;
  }
  assert.ok(failed >= 4, 'stubborn player failed ' + failed + ' of 6');
});

test('a slow perfect player (acts at 90% of the belt) still keeps up on the last level', function () {
  var s = run(RS.LEVELS.length, 77, function (s) { perfect(s, 0.85); });
  assert.ok(s.won);
});

test('the endless shift speeds up and eventually beats a slow player', function () {
  var s = run(RS.ENDLESS, 5, function (s) {
    var it = RS.front(s);
    if (it && it.x > 0.5 && s.rand() < 0.03) {
      var need = RS.prepNeeded(it, s.rules);
      if (need === 'dismantle') RS.dismantle(s, it.uid);
      else if (need === 'rinse') RS.rinse(s, it.uid);
      else RS.sort(s, it.uid, RS.binFor(it.type, s.rules));
    }
  }, 2000);
  assert.ok(s.over && !s.won);
  assert.ok(s.sorted > 10);
});

test('combo raises points: x1.5 from 5 in a row', function () {
  assert.strictEqual(RS.multiplier(0), 1);
  assert.strictEqual(RS.multiplier(5), 1.5);
  assert.strictEqual(RS.multiplier(10), 2);
});

console.log('\n' + passed + ' tests passed');
