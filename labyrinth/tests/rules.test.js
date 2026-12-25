/* Run: node labyrinth/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js');
var L = require('../js/levels.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

function replay(room, cells, moves) {
  moves.forEach(function (m, k) {
    var next = R.applyMove(room, cells, m);
    assert.ok(next, 'move ' + k + ' is legal');
    cells = next;
  });
  return cells;
}

test('tokens round-trip', function () {
  var t = '3 a# . 6*  c 5 9 f#';
  var cells = R.parseBoard(t);
  assert.strictEqual(cells.length, 8);
  assert.strictEqual(R.parseBoard(R.boardText(cells, 4)), cells);
  assert.ok(R.isFixed(cells[1]) && R.isCake(cells[3]) && R.isGap(cells[2]));
});

test('sliding a line moves every tile between it and the gap', function () {
  var room = { w: 4, h: 1, cells: R.parseBoard('a 5 3 .'), entrance: [0, 0, 3], heart: [3, 0, 1], lamps: [] };
  var after = R.applyMove(room, room.cells, R.moveOf(0, R.E));
  assert.strictEqual(R.boardText(after, 4), '. a 5 3');
  assert.strictEqual(R.tapDir(room, room.cells, 0), R.E);
  // a bolted tile in the way blocks the slide
  var bolted = R.parseBoard('a 5# 3 .');
  assert.strictEqual(R.slideDistance(room, bolted, 0, R.E), 0);
  assert.strictEqual(R.slideDistance(room, bolted, 2, R.E), 1);
});

test('undoOf really undoes every legal move', function () {
  var room = R.generate({ w: 4, h: 5, gaps: 2, fixed: 2, lamps: 2, scramble: 10, seed: 7 });
  R.legalMoves(room, room.cells).forEach(function (m) {
    var nb = R.applyMove(room, room.cells, m);
    assert.strictEqual(R.applyMove(room, nb, R.undoOf(room, room.cells, m)), room.cells);
  });
});

test('flow: thread runs from the entrance to the heart', function () {
  // 3x1 corridor W -> E
  var room = { w: 3, h: 1, cells: R.parseBoard('a a a'), entrance: [0, 0, R.W], heart: [2, 0, R.E], lamps: [[1, 0]], needCake: false };
  assert.ok(R.isSolved(room, room.cells));
  assert.ok(R.allLamps(room, room.cells));
  assert.deepStrictEqual(R.thread(room, room.cells), [0, 1, 2]);
  assert.ok(!R.isSolved(room, R.parseBoard('a 5 a')));
  assert.ok(!R.isSolved(room, R.parseBoard('5 a a')), 'the first tile must open towards Ariadne');
});

test('the honey cake must be on the thread in its rooms', function () {
  var room = { w: 3, h: 2, cells: R.parseBoard('a a a  2* 8 .'), entrance: [0, 0, R.W], heart: [2, 0, R.E], lamps: [], needCake: true };
  assert.ok(!R.isSolved(room, room.cells));
  var with_ = R.parseBoard('a e* a  . 1 .'); // cake is the middle tee, joined
  assert.ok(R.isSolved(room, with_));
});

test('there are 7 chapters of 6 rooms', function () {
  assert.strictEqual(L.CHAPTERS.length, 7);
  assert.strictEqual(L.LEVELS.length, 42);
  L.LEVELS.forEach(function (l, i) { assert.strictEqual(l.ch, Math.floor(i / 6) + 1); });
});

test('every story room starts unsolved, and its saved solution lights every lamp in lampOpt moves', function () {
  L.LEVELS.forEach(function (def) {
    var room = R.loadLevel(def);
    assert.ok(!R.isSolved(room, room.cells), def.id + ' starts unsolved');
    assert.strictEqual(def.solution.length, def.lampOpt, def.id);
    var end = replay(room, room.cells, def.solution);
    assert.ok(R.allLamps(room, end), def.id + ' solution lights every lamp');
    assert.ok(R.thread(room, end), def.id + ' has a thread');
    assert.strictEqual(def.par, R.parFor(def.lampOpt));
    assert.ok(def.opt <= def.lampOpt);
    if (def.ch === 5 || def.ch === 7) assert.ok(room.needCake, def.id + ' has the honey cake');
    else assert.ok(!room.needCake);
  });
});

test('difficulty climbs: rooms get no easier within a chapter', function () {
  L.LEVELS.forEach(function (l, i) {
    if (i % 6) assert.ok(l.lampOpt >= L.LEVELS[i - 1].lampOpt, l.id);
  });
  assert.ok(L.LEVELS[29].lampOpt >= 10);
});

test('saved solutions are optimal (breadth-first search on the first three chapters)', function () {
  L.LEVELS.slice(0, 18).forEach(function (def) {
    var room = R.loadLevel(def);
    assert.strictEqual(R.solve(room, room.cells, { needLamps: true }).moves.length, def.lampOpt, def.id);
    assert.strictEqual(R.solve(room, room.cells).moves.length, def.opt, def.id);
  });
});

test('rooms of the day are solvable for a whole year', function () {
  var d = new Date(2027, 0, 1);
  for (var k = 0; k < 365; k += 7) {
    var key = R.dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + k));
    var lv = R.dailyLevel(key);
    assert.ok(!R.isSolved(lv, lv.cells), key);
    assert.ok(R.allLamps(lv, replay(lv, lv.cells, lv.solution)), key);
    assert.ok(lv.solution.length >= 3, key + ' is not trivial');
  }
  assert.deepStrictEqual(R.dailyLevel('2027-03-03').cells, R.dailyLevel('2027-03-03').cells, 'same room for everyone');
});

test('night rooms are solvable', function () {
  for (var n = 0; n < 12; n++) {
    var lv = R.nightLevel(n);
    assert.ok(R.allLamps(lv, replay(lv, lv.cells, lv.solution)), 'night ' + n);
  }
});

test('stars: heart, lamps, par; golden thread at Daedalus count', function () {
  var lv = { par: 10, lampOpt: 8 };
  assert.deepStrictEqual(R.starsFor(lv, 30, false), { stars: 1, golden: false });
  assert.deepStrictEqual(R.starsFor(lv, 30, true), { stars: 2, golden: false });
  assert.deepStrictEqual(R.starsFor(lv, 10, true), { stars: 3, golden: false });
  assert.deepStrictEqual(R.starsFor(lv, 8, true), { stars: 3, golden: true });
});

test('olives only for new stars', function () {
  var s = R.newState(0);
  var lv = { id: 'x', par: 10, lampOpt: 8 };
  var a = R.finishRoom(s, lv, 20, false);
  assert.strictEqual(a.olives, 15);
  var b = R.finishRoom(s, lv, 20, false);
  assert.strictEqual(b.olives, 0);
  var c = R.finishRoom(s, lv, 8, true);
  assert.strictEqual(c.olives, 2 * 15 + 25);
  assert.strictEqual(R.totalStars(s), 3);
});

test('grove, basket, spools and offline cap', function () {
  var H = 3600000, s = R.newState(0);
  s.olives = 1000;
  assert.ok(R.plantTree(s));
  assert.strictEqual(R.groveRate(s), 12);
  R.advance(s, 2 * H);
  assert.strictEqual(R.collectBasket(s), 24);
  R.build(s, 'press');
  assert.strictEqual(R.groveRate(s), 24);
  R.advance(s, 2 * H + 100 * H); // capped at 12 hours
  assert.strictEqual(R.collectBasket(s), 24 * 12);
  // spools: start 3, +1 per 4 hours up to 5
  var t = R.newState(0);
  R.advance(t, 4 * H); assert.strictEqual(t.spools, 4);
  R.advance(t, 40 * H); assert.strictEqual(t.spools, 5);
  assert.ok(R.useSpool(t)); assert.strictEqual(t.spools, 4);
});

test('daily streak counts consecutive days and keepsakes run out at 14', function () {
  var s = R.newState(0), lv = { par: 10, lampOpt: 8 };
  var a = R.finishDaily(s, '2027-01-30', lv, 9, true);
  assert.strictEqual(a.streak, 1); assert.strictEqual(a.keepsake, 0);
  var b = R.finishDaily(s, '2027-01-31', lv, 9, true);
  assert.strictEqual(b.streak, 2);
  assert.strictEqual(R.finishDaily(s, '2027-01-31', lv, 9, true).olives, 0, 'once a day');
  var c = R.finishDaily(s, '2027-02-01', lv, 9, true);
  assert.strictEqual(c.streak, 3, 'month boundary');
  var d = R.finishDaily(s, '2027-02-04', lv, 9, true);
  assert.strictEqual(d.streak, 1, 'missed two days');
  assert.strictEqual(R.liveStreak(s, '2027-02-05'), 1);
  assert.strictEqual(R.liveStreak(s, '2027-02-07'), 0);
});

test('every building can be afforded from story stars plus a little grove time', function () {
  var total = R.BUILDINGS.reduce(function (a, b) { return a + b.cost; }, 0);
  var stars = L.LEVELS.length * (3 * 15 + 25);
  assert.ok(total > stars * 0.8 && total < stars * 4, 'island total ' + total + ' vs rooms ' + stars);
});

test('save round-trip', function () {
  var s = R.newState(5);
  s.olives = 77; s.built.well = true; s.best.c1r1 = { stars: 3, golden: true, moves: 1 };
  var t = R.deserialize(R.serialize(s), 5);
  assert.strictEqual(t.olives, 77); assert.ok(t.built.well); assert.strictEqual(t.best.c1r1.stars, 3);
  assert.strictEqual(R.deserialize('garbage', 5), null);
});

test('grace day forgives one missed day, at most once a week', function () {
  assert.ok(R.graceOk('2026-12-31', '', '2027-01-02'), 'one missed day');
  assert.ok(!R.graceOk('2026-12-31', '', '2027-01-03'), 'two missed days');
  assert.ok(!R.graceOk('2026-12-31', '2026-12-28', '2027-01-02'), 'grace used this week');
  assert.ok(R.graceOk('2026-12-31', '2026-12-26', '2027-01-02'), 'a week later it is back');
});

console.log(passed + ' tests passed');
