/* Run: node rewilding/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var R = require('../js/rules.js'), I = require('../js/idle.js'), LEVELS = require('../js/levels.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }
function lv(map, tray, givens) { return { id: 't', map: map, tray: tray, givens: givens || [] }; }

test('bees need healthy wildflowers next to them', function () {
  var g = R.newGame(lv(['...'], { flower: 1, bee: 2 }));
  assert(!R.place(g, 1, 'bee').ok, 'no flower yet');
  assert(R.place(g, 1, 'flower').ok);
  assert(R.place(g, 0, 'bee').ok);
  assert(R.place(g, 2, 'bee').won);
});

test('terrain limits where species live', function () {
  var b = R.makeBoard(lv(['.f~#'], {}));
  assert(!R.canPlace(b, 0, 'oak').ok);
  assert(R.canPlace(b, 1, 'oak').ok);
  assert(!R.canPlace(b, 2, 'flower').ok);
  assert(!R.canPlace(b, 3, 'deer').ok);
});

test('unchecked deer overgraze, and a wolf brings the plants and bees back', function () {
  // meadow row with a forest den two tiles from the deer
  var g = R.newGame(lv(['...#', '.f..'], { flower: 3, bee: 1, deer: 1, wolf: 1 }));
  // flowers at (0,0) (2,0) (0,1)? deer at (1,0) eats (0,0),(2,0); bee at (3,1) next to flower (2,1)
  assert(R.place(g, 0, 'flower').ok);
  assert(R.place(g, 2, 'flower').ok);
  assert(R.place(g, 6, 'flower').ok);
  assert(R.place(g, 7, 'bee').ok);
  assert(R.place(g, 1, 'deer').ok, 'deer can be released while overgrazing');
  var s = R.evaluate(g.board);
  assert.strictEqual(s[1].tag, 'overgrazing');
  assert.strictEqual(s[0].tag, 'grazed');
  assert.strictEqual(s[6].ok, true, 'flower not next to the deer is fine');
  assert(!R.isWon(g));
  assert(R.place(g, 3, 'wolf').won, 'wolf on the rock keeps the deer moving');
  assert(R.allHealthy(g.board));
});

test('grazed plants starve the insects that need them', function () {
  var b = R.makeBoard(lv(['...', '...'], {}));
  b.species = ['flower', 'deer', 'flower', 'bee', null, null];
  var s = R.evaluate(b);
  assert.strictEqual(s[0].tag, 'grazed');
  assert.strictEqual(s[3].ok, false);
  // and a bee cannot be released next to a grazed flower
  b.species[3] = null;
  assert(!R.canPlace(b, 3, 'bee').ok);
});

test('wolves need deer and their own territory', function () {
  var b = R.makeBoard(lv(['f.f..f', 'f.....'], {}));
  b.species = ['wolf', 'flower', 'oak', null, null, null, null, 'deer', 'flower', null, null, null];
  assert(R.evaluate(b)[0].ok);
  assert(!R.canPlace(b, 5, 'wolf').ok, 'no deer within 2 of tile 5');
  b.species[2] = null;
  assert(!R.canPlace(b, 2, 'wolf').ok, 'too close to the other wolf');
});

test('songbirds need 2 healthy insects; herons need trout; trout need reeds', function () {
  var b = R.makeBoard(lv(['.f.', 'w~w'], {}));
  b.species = ['flower', 'oak', null, null, null, null];
  assert(!R.canPlace(b, 4, 'fish').ok, 'no reeds yet');
  b.species[3] = 'reeds';
  assert(R.canPlace(b, 4, 'fish').ok);
  b.species[4] = 'fish';
  assert(R.canPlace(b, 5, 'heron').ok);
  var sb = R.makeBoard(lv(['...', '...'], {}));
  sb.species = [null, 'flower', 'bee', null, null, null];
  assert(!R.canPlace(sb, 5, 'songbird').ok, 'only 1 insect next to tile 5');
  sb.species[4] = 'bee';
  assert(R.canPlace(sb, 5, 'songbird').ok, 'bees at 2 and 4, both fed by the flower at 1');
});

test('remove gives the species back and counts toward stars', function () {
  var g = R.newGame(lv(['..'], { flower: 1, bee: 1 }));
  R.place(g, 0, 'flower');
  assert(R.remove(g, 0).ok);
  assert.strictEqual(g.tray.flower, 1);
  R.place(g, 0, 'flower'); R.place(g, 1, 'bee');
  assert(g.won);
  assert.strictEqual(R.stars(g), 2);
});

test('givens are locked', function () {
  var g = R.newGame(lv(['..'], { bee: 1 }, [[0, 0, 'flower']]));
  assert(!R.remove(g, 0).ok);
  assert(R.place(g, 1, 'bee').won);
});

test('every level has exactly one solution and a legal order to reach it', function () {
  LEVELS.forEach(function (l) {
    var res = R.solve(l, 2);
    assert.strictEqual(res.count, 1, l.id + ' solutions: ' + res.count);
    assert.strictEqual(res.solutions[0].join(), l.solution.join(), l.id + ' stored solution');
    var steps = R.orderFor(l, l.solution);
    assert(steps, l.id + ' has no legal order');
    var g = R.newGame(l);
    steps.forEach(function (s) { assert(R.place(g, s[0], s[1]).ok); });
    assert(g.won, l.id + ' replay wins');
    assert.strictEqual(R.stars(g), 3);
  });
});

test('the cascade level starts with overgrazing deer', function () {
  var l = LEVELS.filter(function (x) { return x.id === 'cascade'; })[0];
  assert(l.givens.some(function (g) { return g[2] === 'deer'; }));
  assert(l.tray.wolf >= 1);
});

test('the generator makes unique, solvable wild lands', function () {
  var st = I.newState(0);
  for (var k = 0; k < 2; k++) {
    var rec = I.wildRecipe(st), l = R.generateGood(rec, 60);
    assert(l, 'generated');
    assert.strictEqual(R.solve(l, 2).count, 1);
    assert(R.orderFor(l, l.solution));
    assert(l.givens.length <= rec.maxGivens);
    st.wild.push({ counts: {}, stars: 1 }); st.wildSeed++;
  }
});

test('idle: reserves earn BP, more with stars and upgrades', function () {
  var st = I.newState(0), l = LEVELS[0];
  assert.strictEqual(I.income(st), 0);
  var r = I.restore(st, l.id, l.solution, 1);
  assert(r.first && r.bonus >= 5);
  var base = I.income(st);
  assert(base > 0);
  I.restore(st, l.id, l.solution, 3);
  assert(Math.abs(I.income(st) - base * 1.5) < 1e-9, '3 stars = +50%');
  var bp = st.bp;
  I.tick(st, 10);
  assert(Math.abs(st.bp - bp - I.income(st) * 10) < 1e-9);
  st.bp = 1000;
  assert(I.buy(st, 'rangers').ok);
  assert(Math.abs(I.income(st) - base * 1.5 * 1.2) < 1e-9);
  assert(I.buy(st, 'seedbank').ok);
  assert(!I.buy(st, 'seedbank').ok, 'one-time');
});

test('idle: offline catch-up is capped and half rate before Citizen science', function () {
  var st = I.newState(0);
  I.restore(st, LEVELS[0].id, LEVELS[0].solution, 1);
  st.bp = 0;
  var rate = I.income(st);
  var r = I.catchUp(st, 3600 * 1000);
  assert(Math.abs(r.gained - rate * 3600 * 0.5) < 1e-6);
  r = I.catchUp(st, 3600 * 1000 + 100 * 3600 * 1000);
  assert.strictEqual(r.seconds, I.OFFLINE_CAP);
  st.upgrades.science = 1;
  r = I.catchUp(st, st.last + 1000 * 100);
  assert(Math.abs(r.gained - rate * 100) < 1e-6);
});

test('idle: levels open in order and some need land', function () {
  var st = I.newState(0);
  assert.strictEqual(I.levelState(st, LEVELS, 0), 'open');
  assert.strictEqual(I.levelState(st, LEVELS, 1), 'locked');
  for (var i = 0; i < LEVELS.length; i++) {
    if (I.levelState(st, LEVELS, i) === 'buy') {
      st.bp = 0;
      assert(!I.buyLand(st, LEVELS[i].id).ok);
      st.bp = 1e9;
      assert(I.buyLand(st, LEVELS[i].id).ok);
    }
    assert.strictEqual(I.levelState(st, LEVELS, i), 'open');
    I.restore(st, LEVELS[i].id, LEVELS[i].solution, 2);
  }
  assert.strictEqual(I.reserveCount(st), LEVELS.length);
});

console.log(passed + ' tests passed');
