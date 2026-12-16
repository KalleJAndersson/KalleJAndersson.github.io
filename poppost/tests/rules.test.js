/* Run: node poppost/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var PP = require('../js/rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

function allDays(fn) { for (var d = 1; d <= 12; d++) fn(d, PP.dayConfig(d)); }

test('charts are valid on every day: sorted, unique bubbles, inside the sheet', function () {
  allDays(function (day, cfg) {
    for (var seed = 1; seed <= 200; seed++) {
      var notes = PP.makeChart(PP.rng(seed * 31 + day), cfg, {});
      assert.strictEqual(notes.length, Math.min(cfg.notes, PP.CELLS), 'note count day ' + day);
      var cells = {};
      notes.forEach(function (n, i) {
        assert(n.cell >= 0 && n.cell < PP.CELLS);
        assert(!cells[n.cell], 'bubble used twice');
        cells[n.cell] = true;
        assert(n.beat >= PP.COUNT_IN);
        assert.strictEqual(n.beat * 2 % 1, 0, 'notes sit on half beats');
        if (i) assert(n.beat >= notes[i - 1].beat, 'sorted');
      });
    }
  });
});

test('notes are never closer than half a beat, and no two quick notes in a row', function () {
  allDays(function (day, cfg) {
    for (var seed = 1; seed <= 200; seed++) {
      var notes = PP.makeChart(PP.rng(seed + day * 1000), cfg, {});
      var times = [];
      notes.forEach(function (n) { if (times[times.length - 1] !== n.beat) times.push(n.beat); });
      for (var i = 1; i < times.length; i++) {
        var gap = times[i] - times[i - 1];
        assert(gap >= 0.5, 'gap ' + gap);
        if (i > 1 && gap < 1) assert(times[i - 1] - times[i - 2] >= 1, 'two half-beat gaps in a row on day ' + day);
      }
    }
  });
});

test('at most two bubbles share a bump, and there are no doubles on early days', function () {
  allDays(function (day, cfg) {
    for (var seed = 1; seed <= 100; seed++) {
      var notes = PP.makeChart(PP.rng(seed), cfg, {});
      var per = {};
      notes.forEach(function (n) { per[n.beat] = (per[n.beat] || 0) + 1; });
      Object.keys(per).forEach(function (b) {
        assert(per[b] <= 2);
        if (day <= 3) assert.strictEqual(per[b], 1, 'double on day ' + day);
      });
    }
  });
});

test('the fastest note gap stays above 250 ms even in endless mode', function () {
  allDays(function (day, cfg) {
    var ms = 60000 / cfg.bpm * Math.min.apply(null, cfg.gaps);
    assert(ms >= 250, 'day ' + day + ' gap ' + ms);
  });
  assert(PP.dayConfig(99).bpm <= 120);
});

test('days get gradually harder', function () {
  for (var d = 2; d <= 12; d++) {
    assert(PP.dayConfig(d).bpm >= PP.dayConfig(d - 1).bpm);
    assert(PP.dayConfig(d).notes >= PP.dayConfig(d - 1).notes);
  }
});

test('judging windows: perfect, good, and too far', function () {
  var w = PP.windows({});
  assert.strictEqual(PP.judge(0, w), 'perfect');
  assert.strictEqual(PP.judge(-75, w), 'perfect');
  assert.strictEqual(PP.judge(100, w), 'good');
  assert.strictEqual(PP.judge(-150, w), 'good');
  assert.strictEqual(PP.judge(151, w), null);
  var soft = PP.windows({ softHands: true });
  assert.strictEqual(PP.judge(180, soft), 'good');
  assert.strictEqual(PP.judge(90, soft), 'perfect');
});

test('combo multiplier climbs and caps at x3; Combo Tape doubles the pace', function () {
  assert.strictEqual(PP.comboMult(0, {}), 1);
  assert.strictEqual(PP.comboMult(8, {}), 1.5);
  assert.strictEqual(PP.comboMult(4, { comboTape: true }), 1.5);
  assert.strictEqual(PP.comboMult(500, {}), 3);
});

test('three misses break the item; Double Wrap allows one more', function () {
  var notes = PP.makeChart(PP.rng(5), PP.dayConfig(1), {});
  var p = PP.newParcel(PP.ITEMS[0], notes, {});
  assert(!PP.miss(p, 0, {}));
  assert(!PP.miss(p, 1, {}));
  assert(PP.miss(p, 2, {}), 'third miss breaks it');
  assert(p.broken);
  assert.strictEqual(PP.parcelResult(p).stars, 0);
  var q = PP.newParcel(PP.ITEMS[0], notes, { doubleWrap: true });
  PP.miss(q, 0, {}); PP.miss(q, 1, {}); PP.miss(q, 2, {});
  assert(!q.broken);
});

test('a note can only be judged once', function () {
  var notes = PP.makeChart(PP.rng(6), PP.dayConfig(1), {});
  var p = PP.newParcel(PP.ITEMS[0], notes, {});
  assert(PP.hit(p, 0, 'perfect', {}) > 0);
  assert.strictEqual(PP.hit(p, 0, 'perfect', {}), 0);
  assert(!PP.miss(p, 0, {}));
  assert.strictEqual(p.misses, 0);
});

test('Lucky Sticker keeps the combo through the first miss only', function () {
  var notes = PP.makeChart(PP.rng(7), PP.dayConfig(3), {});
  var p = PP.newParcel(PP.ITEMS[0], notes, {});
  PP.hit(p, 0, 'perfect', { luckySticker: true });
  PP.hit(p, 1, 'perfect', { luckySticker: true });
  PP.miss(p, 2, { luckySticker: true });
  assert.strictEqual(p.combo, 2);
  PP.miss(p, 3, { luckySticker: true });
  assert.strictEqual(p.combo, 0);
});

test('stars: all perfect is 3, one good among many still 3, a miss caps at 1', function () {
  var notes = PP.makeChart(PP.rng(8), PP.dayConfig(2), {});
  var p = PP.newParcel(PP.ITEMS[0], notes, {});
  notes.forEach(function (n, i) { PP.hit(p, i, 'perfect', {}); });
  assert.strictEqual(PP.parcelResult(p).stars, 3);
  var q = PP.newParcel(PP.ITEMS[0], notes, {});
  notes.forEach(function (n, i) { PP.hit(q, i, i === 0 ? 'good' : 'perfect', {}); });
  assert.strictEqual(PP.parcelResult(q).stars, 3);
  var r = PP.newParcel(PP.ITEMS[0], notes, {});
  notes.forEach(function (n, i) { if (i) PP.hit(r, i, 'perfect', {}); else PP.miss(r, i, {}); });
  assert.strictEqual(PP.parcelResult(r).stars, 1);
});

test('golden bubble: exactly one with the perk, triple points and a stamp', function () {
  var notes = PP.makeChart(PP.rng(9), PP.dayConfig(2), { golden: true });
  assert.strictEqual(notes.filter(function (n) { return n.golden; }).length, 1);
  assert.strictEqual(PP.makeChart(PP.rng(9), PP.dayConfig(2), {}).filter(function (n) { return n.golden; }).length, 0);
  var gi = notes.findIndex(function (n) { return n.golden; });
  var p = PP.newParcel(PP.ITEMS[0], notes, {});
  assert.strictEqual(PP.hit(p, gi, 'perfect', {}), 300);
  notes.forEach(function (n, i) { PP.hit(p, i, 'perfect', {}); });
  assert.strictEqual(PP.parcelResult(p).stamps, 4);
});

/** Play a whole shift with a bot that lands each note with the given grade (or misses). */
function playShift(run, gradeFor) {
  var sh = PP.startShift(run);
  while (!sh.done) {
    var p = sh.parcels[sh.index];
    p.notes.forEach(function (n, i) {
      var g = gradeFor(i, sh.index);
      if (g === 'miss') PP.miss(p, i, run.perks); else PP.hit(p, i, g, run.perks);
    });
    PP.finishParcel(run);
  }
  return PP.endShift(run);
}

test('a perfect player clears all 7 days, earning enough stamps for every perk', function () {
  var run = PP.newRun(11);
  for (var d = 1; d <= 7; d++) {
    var sum = playShift(run, function () { return 'perfect'; });
    assert(sum.passed);
    assert.strictEqual(sum.stars, 15);
  }
  assert.strictEqual(run.day, 8);
  var total = PP.PERKS.reduce(function (a, p) { return a + p.cost; }, 0);
  assert(run.stamps >= total, 'stamps ' + run.stamps + ' < ' + total);
});

test('a sloppy player who misses half the bubbles repeats the day, keeps stamps, no game over', function () {
  var run = PP.newRun(12);
  var sum = playShift(run, function (i) { return i % 2 ? 'miss' : 'good'; });
  assert(!sum.passed);
  assert.strictEqual(run.day, 1);
  assert(run.shift === null);
  // A casual player (one miss per parcel, otherwise good) still gets through.
  var sum2 = playShift(run, function (i) { return i === 0 ? 'miss' : 'good'; });
  assert(sum2.passed);
  assert.strictEqual(run.day, 2);
  assert(run.stamps >= 5, 'stamps after a casual day ' + run.stamps);
});

test('shop: buy once, need the stamps', function () {
  var run = PP.newRun(1);
  assert(!PP.buy(run, 'golden'));
  run.stamps = 20;
  assert(PP.buy(run, 'golden'));
  assert.strictEqual(run.stamps, 15);
  assert(!PP.buy(run, 'golden'), 'cannot buy twice');
  assert(!PP.buy(run, 'nope'));
});

test('Slow Belt slows the tempo by 10%', function () {
  assert.strictEqual(PP.bpmFor(5, { slowBelt: true }), Math.round(PP.dayConfig(5).bpm * 0.9));
});

test('every shift has 5 different items', function () {
  var run = PP.newRun(3);
  var sh = PP.startShift(run);
  var ids = sh.parcels.map(function (p) { return p.item.id; });
  assert.strictEqual(new Set(ids).size, 5);
});

console.log(passed + ' tests passed');
