/* Run: node sockline/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var SL = require('../js/rules.js');
var bot = require('../tools/sim.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

function cellOf(s, id) { return s.cells.indexOf(id); }
function pairIds(s, p) { return s.socks.filter(function (k) { return k.pair === p; }).map(function (k) { return k.id; }); }

test('same seed gives the same basket', function () {
  var a = SL.newDay(1, 3, 42), b = SL.newDay(1, 3, 42);
  assert.strictEqual(JSON.stringify([a.socks, a.cells]), JSON.stringify([b.socks, b.cells]));
});

test('every day has exact pairs, odd socks with no twin, and no two pairs alike', function () {
  for (var w = 1; w <= 3; w++) {
    SL.DAYS.forEach(function (d, day) {
      for (var seed = 1; seed < 40; seed++) {
        var s = SL.newDay(w, day, seed);
        assert.strictEqual(s.socks.length, s.info.pairs * 2 + d.odd);
        assert.strictEqual(s.cells.length, s.socks.length);
        var byKey = {};
        s.socks.forEach(function (k) { var key = SL.lookKey(k.look); (byKey[key] = byKey[key] || []).push(k); });
        Object.keys(byKey).forEach(function (key) {
          var g = byKey[key];
          if (g[0].pair < 0) assert.strictEqual(g.length, 1, 'odd sock is unique');
          else { assert.strictEqual(g.length, 2, 'pair look appears twice'); assert.strictEqual(g[0].pair, g[1].pair); }
        });
        assert(s.socks.length <= 25, 'fits a 5x5 basket');
      }
    });
  }
});

test('later days have near-twins that differ in one thing', function () {
  var near = 0;
  for (var seed = 1; seed < 30; seed++) {
    var s = SL.newDay(1, 4, seed), looks = s.socks.map(function (k) { return k.look; });
    looks.forEach(function (a) {
      looks.forEach(function (b) {
        var diff = ['color', 'accent', 'pattern', 'length'].filter(function (k) { return a[k] !== b[k]; }).length;
        if (diff === 1) near++;
      });
    });
  }
  assert(near > 50, 'near twins: ' + near);
});

test('two matching socks go on the line and score', function () {
  var s = SL.newDay(1, 0, 7), ids = pairIds(s, 0);
  assert.strictEqual(SL.flip(s, cellOf(s, ids[0])).type, 'first');
  var ev = SL.flip(s, cellOf(s, ids[1]));
  assert.strictEqual(ev.type, 'match');
  assert.strictEqual(ev.points, 10);
  assert.deepStrictEqual(s.pegged, [0]);
  assert.strictEqual(SL.flip(s, cellOf(s, ids[0])).type, 'ignored', 'pegged socks cannot be turned');
  var ids1 = pairIds(s, 1);
  SL.flip(s, cellOf(s, ids1[0]));
  assert.strictEqual(SL.flip(s, cellOf(s, ids1[1])).points, 20, 'streak doubles the next pair');
});

test('discovering new socks is not a slip, forgetting a seen one is', function () {
  var s = SL.newDay(1, 0, 9);
  var a = pairIds(s, 0), b = pairIds(s, 1), c = pairIds(s, 2);
  SL.flip(s, cellOf(s, a[0]));
  var ev = SL.flip(s, cellOf(s, b[0]));
  assert.strictEqual(ev.type, 'mismatch'); assert.strictEqual(ev.slip, false);
  SL.rollBack(s);
  // b[1] is new; its partner b[0] was seen, but you turned b[1] first, so the
  // second pick is where the slip can happen.
  SL.flip(s, cellOf(s, b[1]));
  ev = SL.flip(s, cellOf(s, c[0]));
  assert.strictEqual(ev.slip, true, 'knew where b[0] was');
  assert.strictEqual(s.slips, 1); assert.strictEqual(s.streak, 0);
  SL.rollBack(s);
  assert.strictEqual(s.up.length, 0);
});

test('only two socks can be up at once', function () {
  var s = SL.newDay(1, 0, 3), a = pairIds(s, 0), b = pairIds(s, 1);
  SL.flip(s, cellOf(s, a[0])); SL.flip(s, cellOf(s, b[0]));
  assert.strictEqual(SL.flip(s, cellOf(s, a[1])).type, 'ignored');
});

test('pegging every pair clears the day, odd sock left in the basket', function () {
  var s = SL.newDay(1, 0, 5), last;
  for (var p = 0; p < s.info.pairs; p++) {
    var ids = pairIds(s, p);
    SL.flip(s, cellOf(s, ids[0])); last = SL.flip(s, cellOf(s, ids[1]));
  }
  assert(last.cleared && s.over && s.cleared);
  var res = SL.dayResult(s);
  assert.strictEqual(res.stars, 3);
  assert.strictEqual(res.oddSocks.length, 1);
  assert.strictEqual(res.pins, s.info.pairs + 6);
});

test('the rain ends the day and only the first star needs a clear', function () {
  var s = SL.newDay(1, 1, 5);
  var evs = SL.tick(s, s.rainTime + 1);
  assert(evs.some(function (e) { return e.type === 'rain'; }));
  assert(s.over && !s.cleared);
  assert.strictEqual(SL.dayResult(s).stars, 0);
  assert.strictEqual(SL.flip(s, 0).type, 'ignored');
});

test('gusts swap two face-down socks and never touch pegged or face-up ones', function () {
  var s = SL.newDay(1, 2, 11), ids = pairIds(s, 0), up = pairIds(s, 1)[0];
  SL.flip(s, cellOf(s, ids[0])); SL.flip(s, cellOf(s, ids[1]));
  SL.flip(s, cellOf(s, up));
  var before = s.cells.slice().sort().join();
  for (var i = 0; i < 50; i++) {
    var g = SL.gust(s);
    assert(g && g[0] !== g[1]);
    assert(!s.done[s.cells[g[0]]] && !s.done[s.cells[g[1]]]);
    assert.notStrictEqual(s.cells[g[0]], up); assert.notStrictEqual(s.cells[g[1]], up);
  }
  assert.strictEqual(s.cells.slice().sort().join(), before);
  assert.strictEqual(SL.newDay(1, 0, 1).nextGust, Infinity, 'no wind on Monday');
});

test('powers: sun adds time, peek reveals, dog pegs a pair', function () {
  var s = SL.newDay(1, 3, 2), t = s.rainTime;
  SL.usePower(s, 'sun'); assert.strictEqual(s.rainTime, t + 12);
  var pk = SL.usePower(s, 'peek');
  assert.strictEqual(pk.ids.length, s.socks.length);
  assert(s.socks.every(function (k) { return s.seen[k.id]; }));
  var d = SL.usePower(s, 'dog');
  assert.strictEqual(d.type, 'dog'); assert.strictEqual(s.pegged.length, 1);
});

test('lost socks fill the collection in order and stop at the end', function () {
  var col = [];
  var added = SL.collect(col, [{ color: 'red' }, { color: 'blue' }]);
  assert.strictEqual(added.length, 2); assert.strictEqual(col[0].name, SL.LOST_SOCKS[0]);
  for (var i = 0; i < 40; i++) SL.collect(col, [{}]);
  assert.strictEqual(col.length, SL.LOST_SOCKS.length);
});

test('run: a week is seven days, then week 2 is a bit faster', function () {
  var run = SL.newRun(3);
  for (var d = 0; d < 7; d++) {
    var s = SL.startDay(run); SL.tick(s, 999);
    var f = SL.finishDay(run, s);
    assert.strictEqual(f.weekDone, d === 6);
    SL.nextDay(run);
  }
  assert.strictEqual(run.week, 2); assert.strictEqual(run.day, 0);
  assert(SL.dayInfo(2, 6).rainTime < SL.dayInfo(1, 6).rainTime);
  run.pins = 4;
  assert(SL.buy(run, 'sun')); assert.strictEqual(run.pins, 0);
  assert(!SL.buy(run, 'dog'), 'cannot afford');
});

test('balance: a perfect-memory bot gets 3 stars and a forgetful one usually clears in week 1', function () {
  SL.DAYS.forEach(function (d, day) {
    var cleared = 0;
    for (var g = 0; g < 40; g++) {
      var p = bot.play(500 + g, 1, day, 0);
      assert.strictEqual(SL.dayResult(p).stars, 3, d.name + ' perfect bot');
      if (bot.play(500 + g, 1, day, 0.25).cleared) cleared++;
    }
    assert(cleared >= 30, d.name + ' forgetful clears ' + cleared + '/40');
  });
});

console.log(passed + ' tests passed');

test('wrong pairs bring mischief from week 2 (kitten swaps keep every sock)', function () {
  var s = SL.newDay(2, 0, 7), seen = {};
  for (var t = 0; t < 30 && !s.over; t++) {
    var a = null, b = null;
    for (var i = 0; i < s.socks.length && b === null; i++) for (var j = i + 1; j < s.socks.length; j++) {
      if (!s.done[i] && !s.done[j] && (s.socks[i].pair < 0 || s.socks[i].pair !== s.socks[j].pair)) { a = i; b = j; break; }
    }
    if (a === null) break;
    var before = s.cells.slice().sort().join();
    SL.flip(s, s.cells.indexOf(a)); var ev = SL.flip(s, s.cells.indexOf(b));
    if (ev && ev.mischief) seen[ev.mischief.type] = true;
    assert.strictEqual(s.cells.slice().sort().join(), before, 'no sock lost');
    SL.rollBack(s);
  }
  assert.ok(seen.kitten, 'kitten seen');
  assert.ok(SL.dayInfo(1, 0).mischief.length === 0, 'Monday week 1 is calm');
  assert.deepStrictEqual(SL.dayInfo(5, 0).mischief, ['kitten', 'magpie', 'thunder']);
  assert.ok(SL.dayInfo(9, 6).pairs <= 12);
});

test('expert week: sooner rain and double points', function () {
  var a = SL.newDay(1, 0, 7), b = SL.newDay(1, 0, 7, true);
  assert.ok(b.rainTime < a.rainTime);
  a.score = b.score = 100;
  assert.strictEqual(SL.dayResult(b).total, 2 * SL.dayResult(a).total);
});
