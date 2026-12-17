/* Run: node queensgarden/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var CHAPTERS = require('../js/levels.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

// Brute force: every set of k cells with no conflicts (small boards only).
function bruteCount(p) {
  var N = p.n * p.n, count = 0, pick = [];
  function rec(from) {
    if (pick.length === p.k) {
      if (R.isSolved(p, pick)) count++;
      return;
    }
    for (var i = from; i < N; i++) {
      if (R.isHedge(p, i)) continue;
      var ok = pick.every(function (q) { return !R.sees(p, q, i); });
      if (!ok) continue;
      pick.push(i); rec(i + 1); pick.pop();
    }
  }
  rec(0);
  return count;
}

test('the classic puzzle has the known answer counts (n = 4..8)', function () {
  var known = { 4: 2, 5: 10, 6: 4, 7: 40, 8: 92 };
  Object.keys(known).forEach(function (n) {
    var p = R.makePuzzle({ mode: 'classic', n: Number(n) });
    assert.strictEqual(R.solve(p, { limit: 1000 }).count, known[n], 'n=' + n);
  });
});

test('the Book of 92 has 12 families: eleven of 8 and one of 4', function () {
  var a = R.allEight();
  assert.strictEqual(a.keys.length, 92);
  assert.strictEqual(a.families.length, 12);
  var sizes = a.families.map(function (f) { return f.members.length; }).sort();
  assert.deepStrictEqual(sizes, [4, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8]);
  a.keys.forEach(function (k) { assert(R.isSolved(R.makePuzzle({ mode: 'classic', n: 8 }), R.keyCells(k))); });
});

test('solver agrees with brute force on small beds and hedges', function () {
  var rng = R.makeRng(7);
  for (var i = 0; i < 12; i++) {
    var b = R.genBeds(rng, 5);
    assert.strictEqual(R.solve(b, { limit: 100 }).count, bruteCount(b));
    var h = R.genHedges(rng, 5, 4);
    if (h) {
      var free = R.makePuzzle(Object.assign(R.puzzleDef(h), { givens: [] }));
      free.k = h.k;
      assert.strictEqual(R.solve(free, { limit: 10000 }).count, bruteCount(free));
    }
  }
});

test('hedges stop the spray, beds forbid touching corners', function () {
  var h = R.makePuzzle({ mode: 'hedges', n: 3, rows: ['.#.', '...', '...'] });
  assert.strictEqual(R.sees(h, 0, 2), false);
  assert.strictEqual(R.sees(h, 0, 6), true);
  var b = R.makePuzzle({ mode: 'beds', n: 3, rows: ['ABC', 'ABC', 'ABC'] });
  assert.strictEqual(R.sees(b, 0, 4), true);   // diagonal neighbour
  assert.strictEqual(R.sees(b, 0, 7), false);  // knight's move, different bed
});

test('every level is solvable, and has one answer unless it is an open lawn', function () {
  var total = 0;
  CHAPTERS.forEach(function (ch) {
    ch.levels.forEach(function (def) {
      var p = R.makePuzzle(def);
      var s = R.solve(p, { limit: 2 });
      assert(s.count >= 1, def.id + ' has no answer');
      if (p.mode !== 'classic' || p.givens.length) assert.strictEqual(s.count, 1, def.id + ' should have one answer');
      assert(R.isSolved(p, s.solutions[0]), def.id);
      if (p.mode === 'hedges') assert.strictEqual(R.maxFountains(R.makePuzzle(def)), p.k, def.id + ' asks for the most that fit');
      total++;
    });
  });
  assert.strictEqual(total, 32);
});

test('following the hints alone finishes every level', function () {
  CHAPTERS.forEach(function (ch) {
    ch.levels.forEach(function (def) {
      var p = R.makePuzzle(def);
      var list = p.givens.slice();
      for (var step = 0; step < 60 && !R.isSolved(p, list); step++) {
        var h = R.hint(p, list);
        if (h.kind === 'place') list.push(h.cell);
        if (h.kind === 'remove') list.splice(list.indexOf(h.cell), 1);
      }
      assert(R.isSolved(p, list), def.id);
    });
  });
});

test('hints fix a wrong fountain before adding new ones', function () {
  var def = CHAPTERS[1].levels[3];
  var p = R.makePuzzle(def);
  var sol = R.solutionOf(p);
  var wrong = -1;
  for (var i = 0; i < p.n * p.n; i++) if (sol.indexOf(i) < 0) { wrong = i; break; }
  var h = R.hint(p, [wrong]);
  assert.strictEqual(h.kind, 'remove');
  assert.strictEqual(h.cell, wrong);
});

test('a year of daily beds: each has exactly one answer and builds fast', function () {
  var t = Date.now(), seen = {};
  var d = new Date(2026, 11, 16);
  for (var i = 0; i < 366; i++) {
    var key = R.dateKey(d);
    var p = R.dailyPuzzle(key);
    assert.strictEqual(R.solve(p, { limit: 2 }).count, 1, key);
    var again = R.dailyPuzzle(key);
    assert.deepStrictEqual(again.regions, p.regions, 'same bed for everyone on ' + key);
    seen[p.regions.join()] = 1;
    d.setDate(d.getDate() + 1);
  }
  assert(Object.keys(seen).length > 360, 'beds differ from day to day');
  var avg = (Date.now() - t) / 732;
  assert(avg < 150, 'average daily bed took ' + avg + ' ms');
});

test('stars, seeds and replays', function () {
  var s = R.newState(0);
  var r = R.solveLevel(s, 'court-1', 0);
  assert.strictEqual(r.stars, 3); assert.strictEqual(r.seeds, 5);
  r = R.solveLevel(s, 'court-1', 0);
  assert.strictEqual(r.seeds, 0);
  r = R.solveLevel(s, 'court-2', 2);
  assert.strictEqual(r.stars, 1); assert.strictEqual(r.seeds, 3);
  r = R.solveLevel(s, 'court-2', 1);
  assert.strictEqual(r.seeds, 1);
  assert.strictEqual(s.seeds, 9);
});

test('daily streaks grow on consecutive days and reset after a gap', function () {
  var s = R.newState(0);
  assert.strictEqual(R.solveDaily(s, '2026-12-16').streak, 1);
  assert.strictEqual(R.solveDaily(s, '2026-12-16').seeds, 0);
  assert.strictEqual(R.solveDaily(s, '2026-12-17').streak, 2);
  assert.strictEqual(R.solveDaily(s, '2026-12-18').streak, 3);
  assert(R.streakAlive(s, '2026-12-19'));
  assert(R.streakAlive(s, '2026-12-20'), 'grace day');
  assert(!R.streakAlive(s, '2026-12-21'));
  assert.strictEqual(R.solveDaily(s, '2026-12-21').streak, 1);
  assert.strictEqual(s.daily.best, 3);
});

test('book answers pay once and a full page pays a bonus', function () {
  var s = R.newState(0);
  var fam = R.allEight().families.filter(function (f) { return f.members.length === 4; })[0];
  var seeds = 0;
  fam.members.forEach(function (k) { seeds += R.recordAnswer(s, R.keyCells(k)).seeds; });
  assert.strictEqual(seeds, 4 * 2 + 5);
  assert.strictEqual(R.recordAnswer(s, R.keyCells(fam.members[0])).seeds, 0);
});

test('honey, morning dew and the robin', function () {
  var day = 86400000, t0 = Date.UTC(2026, 11, 16, 9);
  var s = R.newState(t0);
  var w = R.welcomeBack(s, t0);
  assert.strictEqual(w.dew, 0); // no dew on the very first visit
  s.owned.beehive = true;
  w = R.welcomeBack(s, t0 + day);
  assert.strictEqual(w.dew, 2);
  assert.strictEqual(s.honey, R.HONEY_CAP);
  assert.strictEqual(R.collectHoney(s), R.HONEY_CAP);
  R.tick(s, 30);
  assert(R.robinHere(s));
  assert.strictEqual(R.greetRobin(s), 1);
  assert(!R.robinHere(s));
});

test('the whole garden costs a fair amount of play', function () {
  var cost = R.ITEMS.reduce(function (a, it) { return a + it.cost; }, 0);
  // 32 levels at 3 stars pay 160; the book pays 244; dailies 5-10 each
  assert(cost > 160 && cost < 404, 'total ' + cost);
  var s = R.newState(0);
  s.seeds = 100;
  assert(!R.canBuy(s, 'cat'), 'the cat needs a bench first');
  assert(R.buy(s, 'bench')); assert(R.buy(s, 'cat'));
});

test('saves round-trip', function () {
  var s = R.newState(5);
  R.solveLevel(s, 'roses-1', 1);
  s.boards['roses-2'] = { f: [1, 2], m: [3], h: 0 };
  var back = R.deserialize(R.serialize(s));
  assert.deepStrictEqual(back, s);
  assert.strictEqual(R.deserialize('nope'), null);
});

test('grace day forgives one missed day, at most once a week', function () {
  assert.ok(R.graceOk('2026-12-31', '', '2027-01-02'), 'one missed day');
  assert.ok(!R.graceOk('2026-12-31', '', '2027-01-03'), 'two missed days');
  assert.ok(!R.graceOk('2026-12-31', '2026-12-28', '2027-01-02'), 'grace used this week');
  assert.ok(R.graceOk('2026-12-31', '2026-12-26', '2027-01-02'), 'a week later it is back');
});

console.log('\n' + passed + ' tests passed');
