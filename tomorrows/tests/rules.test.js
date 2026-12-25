/* Run: node tomorrows/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var TT = require('../js/rules.js');
var sim = require('../tools/sim.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

test('every decision has three options with an icon and a label', function () {
  assert.strictEqual(TT.DECISIONS.length, 7);
  TT.DECISIONS.forEach(function (d) {
    assert.strictEqual(d.options.length, 3);
    d.options.forEach(function (o) { assert(o.icon && o.label); Object.keys(o.fx).forEach(function (k) { assert(TT.PARAM[k], k); }); });
  });
});

test('same choices and seed give the same result; odds add up to one', function () {
  var c = { pace: 'race', control: 'companies' };
  var a = TT.simulate(c, { seed: 5 }), b = TT.simulate(c, { seed: 5 });
  assert.deepStrictEqual(a.odds, b.odds);
  var sum = a.odds.thrive + a.odds.muddle + a.odds.ruin + a.odds.gone;
  assert(Math.abs(sum - 1) < 1e-9);
  assert(a.story.length > 0);
});

test('careful choices beat reckless ones', function () {
  var careful = { pace: 'slow', control: 'treaty', jobs: 'retrain', planet: 'nature', humans: 'medical', home: 'space', meaning: 'arts' };
  var reckless = { pace: 'race', control: 'companies', jobs: 'market', planet: 'cities', humans: 'free', home: 'stay', meaning: 'si' };
  var a = TT.simulate(careful, { seed: 3 }), b = TT.simulate(reckless, { seed: 3 });
  assert(a.odds.thrive > b.odds.thrive + 0.4, a.odds.thrive + ' vs ' + b.odds.thrive);
  assert(b.odds.gone > a.odds.gone);
});

test('values stay in range', function () {
  var r = TT.simulate({ pace: 'race', humans: 'free', home: 'space' }, { seed: 9 });
  TT.PARAMS.forEach(function (p) {
    var v = r.mean[p.id];
    assert(v >= 0 && (p.id === 'pop' ? v <= 16 : v <= 100), p.id + '=' + v);
  });
});

test('balance: wide spread, and every postcard can be reached', function () {
  var rep = sim.report();
  assert(/thrive 100%/.test(rep.best) || /thrive 9\d%/.test(rep.best), rep.best);
  assert(/thrive [0-9]%/.test(rep.worst), rep.worst);
  TT.POSTCARDS.forEach(function (p) { assert(rep.postcards[p.id] > 0, 'postcard never reached: ' + p.id); });
});

test('daily world is the same for everyone on a day', function () {
  var a = TT.daily('2026-12-17'), b = TT.daily('2026-12-17');
  assert.deepStrictEqual(a, b);
  assert.strictEqual(a.date, '17 Dec');
  assert(TT.STARTS.indexOf(a.start) >= 0);
});

test('streak survives one missed day per week (grace day)', function () {
  var st = TT.newStreak();
  TT.markDay(st, '2027-01-01'); TT.markDay(st, '2027-01-02');
  assert.strictEqual(st.n, 2);
  assert(TT.streakAlive(st, '2027-01-04'));
  TT.markDay(st, '2027-01-04'); // missed the 3rd, grace used
  assert.strictEqual(st.n, 3); assert.strictEqual(st.grace, 0);
  TT.markDay(st, '2027-01-06'); // missed again, no grace left
  assert.strictEqual(st.n, 1);
  for (var d = 7; d <= 12; d++) TT.markDay(st, '2027-01-' + String(d).padStart(2, '0'));
  assert.strictEqual(st.n, 7); assert.strictEqual(st.grace, 1);
});

test('shelter starts empty and only owned items can be placed', function () {
  var s = TT.newSave();
  s.shelter = TT.newShelter('dome', TT.COLORS[0], TT.EMBLEMS[0], 'AB12');
  assert(s.shelter.slots.every(function (x) { return x === null; }));
  assert(TT.place(s, 0, 'bed'));
  assert(!TT.place(s, 1, 'stars'));
  assert(TT.place(s, 1, 'bed'));            // moving it
  assert.strictEqual(s.shelter.slots[0], null);
  assert.strictEqual(s.shelter.slots[1], 'bed');
});

test('a finished future collects its postcard, unlocks an item and badges', function () {
  var s = TT.newSave();
  var r = TT.simulate({}, { seed: 2 });
  var fresh = TT.record(s, r);
  assert.strictEqual(fresh.postcard, r.postcard);
  assert(s.items.indexOf(r.postcard) >= 0);
  assert(s.badges.b_first);
  var again = TT.record(s, r);
  assert.strictEqual(again.postcard, null);
  assert(TT.record(s, r, { compared3: true }).badges.indexOf('b_many') >= 0);
});

test('every postcard and badge has a shelter item', function () {
  TT.POSTCARDS.forEach(function (p) { assert(TT.ITEMS[p.id], p.id); });
  TT.BADGES.forEach(function (b) { assert(TT.ITEMS[b.id], b.id); });
});

test('share text has the bar, the made-up note and no spoilers of choices', function () {
  var r = TT.simulate({}, { seed: 2 });
  var t = TT.shareText(r, TT.daily('2026-12-20'), 3, 'x');
  assert(/Tomorrows 20 Dec 🔥3/.test(t));
  assert(/made-up/.test(t));
  assert.strictEqual(Array.from(TT.bar(r.odds)).length, 10);
});

console.log(passed + ' tests passed');
