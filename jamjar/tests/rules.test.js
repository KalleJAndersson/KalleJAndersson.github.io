/* Run: node jamjar/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var JJ = require('../js/rules.js');
var sim = require('../tools/sim.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

function emptyJar(w, h) {
  var grid = [];
  for (var y = 0; y < h; y++) { var r = []; for (var x = 0; x < w; x++) r.push(0); grid.push(r); }
  return { w: w, h: h, grid: grid, capacity: w * h, goal: 0.7, filled: 0 };
}

test('every fruit has four rotations that keep its cell count and stay connected', function () {
  JJ.FRUIT_KEYS.forEach(function (k) {
    for (var r = 0; r < 4; r++) {
      var cells = JJ.cellsOf({ type: k, rot: r });
      assert.strictEqual(cells.length, JJ.FRUITS[k].cells.length, k);
      assert(cells.every(function (c) { return c[0] >= 0 && c[1] >= 0; }));
      var seen = {}, stack = [cells[0]];
      while (stack.length) {
        var c = stack.pop(), key = c[0] + ',' + c[1];
        if (seen[key]) continue; seen[key] = true;
        cells.forEach(function (d) { if (Math.abs(d[0] - c[0]) + Math.abs(d[1] - c[1]) === 1) stack.push(d); });
      }
      assert.strictEqual(Object.keys(seen).length, cells.length, k + ' connected');
    }
  });
});

test('jars never overhang, so every cell can be reached by a straight drop', function () {
  Object.keys(JJ.JARS).forEach(function (k) {
    var rows = JJ.JARS[k].rows;
    for (var y = 1; y < rows.length; y++) {
      assert(rows[y][0] >= rows[y - 1][0] && rows[y][1] <= rows[y - 1][1], k + ' row ' + y);
    }
  });
});

test('a fruit falls to the bottom and stacks on fruit below', function () {
  var jar = emptyJar(4, 5);
  var d = JJ.dropAt(jar, { type: 'cherry', rot: 0 }, 1);
  assert(d.ok); assert.strictEqual(d.row, 4);
  d.cells.forEach(function (c) { jar.grid[c[1]][c[0]] = { type: 'cherry' }; });
  var e = JJ.dropAt(jar, { type: 'berry', rot: 0 }, 2);
  assert.strictEqual(e.row, 3);
});

test('a fruit that would stick out above the lid line cannot be dropped', function () {
  var jar = emptyJar(3, 2);
  var d = JJ.dropAt(jar, { type: 'strawberry', rot: 0 }, 0); // 3 tall in a 2 tall jar
  assert(!d.ok);
  assert(!JJ.dropAt(jar, { type: 'rhubarb', rot: 0 }, 1).ok, 'too wide at col 1');
  assert(JJ.dropAt(jar, { type: 'rhubarb', rot: 0 }, 0).ok);
});

test('the glass of a rounded bottom holds fruit up', function () {
  var level = { jar: 'squat', goal: 0.7, pods: 0 };
  var jar = JJ.makeJar(level, JJ.rng(1));
  var d = JJ.dropAt(jar, { type: 'berry', rot: 0 }, 0);
  assert.strictEqual(d.row, jar.h - 3, 'corner cell sits two rows up');
});

test('bubbles are empty cells with fruit above them', function () {
  var jar = emptyJar(3, 3);
  jar.grid[1][0] = { type: 'x' }; jar.grid[1][1] = { type: 'x' };
  var b = JJ.bubbles(jar);
  assert.deepStrictEqual(b.map(String).sort(), ['0,2', '1,2']);
});

test('same seed gives the same jar and basket', function () {
  var a = JJ.newRun(7), b = JJ.newRun(7);
  JJ.startJar(a); JJ.startJar(b);
  assert.strictEqual(JSON.stringify(a.jar), JSON.stringify(b.jar));
  assert.strictEqual(JSON.stringify(a.tray), JSON.stringify(b.tray));
});

test('placing fills the jar, refills the basket, and the spoon takes it back', function () {
  var s = JJ.newRun(3); JJ.startJar(s);
  var p = s.tray[0], col = JJ.clampCol(s.jar, p, 1);
  var d = JJ.place(s, 0, col);
  assert(d.ok);
  assert.strictEqual(s.jar.filled, d.cells.length);
  assert.notStrictEqual(s.tray[0].id, p.id);
  assert(JJ.useSpoon(s));
  assert.strictEqual(s.jar.filled, 0);
  assert.strictEqual(s.tray[0].id, p.id);
  assert.strictEqual(s.tools.spoon, 0);
});

test('masher and fresh basket change the basket', function () {
  var s = JJ.newRun(4); JJ.startJar(s);
  assert(JJ.useMasher(s, 1));
  assert.strictEqual(s.tray[1].type, 'berry');
  var ids = s.tray.map(function (p) { return p.id; });
  assert(JJ.useFresh(s));
  s.tray.forEach(function (p, i) { assert.notStrictEqual(p.id, ids[i]); });
  assert(!JJ.useFresh(s), 'only one fresh basket to start');
});

test('stars follow the fill', function () {
  assert.strictEqual(JJ.starsFor(0.69, 0.7), 0);
  assert.strictEqual(JJ.starsFor(0.7, 0.7), 1);
  assert.strictEqual(JJ.starsFor(0.83, 0.7), 2);
  assert.strictEqual(JJ.starsFor(0.95, 0.7), 3);
});

test('sealing a short jar costs a heart, three short jars end the fair', function () {
  var s = JJ.newRun(5); JJ.startJar(s);
  var r = JJ.seal(s);
  assert(!r.passed); assert.strictEqual(s.hearts, 2); assert.strictEqual(s.phase, 'shop');
  JJ.nextJar(s); JJ.seal(s); JJ.nextJar(s); JJ.seal(s);
  assert.strictEqual(s.phase, 'over');
});

test('syrup fills the deepest bubbles when the lid closes', function () {
  var s = JJ.newRun(6); s.perks.syrup = true; JJ.startJar(s);
  var jar = s.jar;
  // a fruit hanging over gaps: cover row h-2 in column 2 only
  jar.grid[jar.h - 3][2] = { type: 'x' }; jar.filled++;
  var before = JJ.bubbles(jar).length;
  assert.strictEqual(before, 2);
  var r = JJ.seal(s);
  assert.strictEqual(r.syrup.length, 2);
  assert.strictEqual(JJ.bubbles(jar).length, 0);
});

test('shop: buying a perk spends coins and removes it from the offers', function () {
  var s = JJ.newRun(8); JJ.startJar(s); JJ.seal(s);
  s.coins = 50; s.offers = ['lazylid', 'masher', 'heart', 'syrup2'];
  assert(!JJ.buy(s, 'syrup2'), 'needs Sugar Syrup first');
  assert(JJ.buy(s, 'lazylid'));
  assert.strictEqual(s.coins, 45);
  assert(s.perks.lazylid);
  assert(s.offers.indexOf('lazylid') < 0);
  JJ.nextJar(s);
  assert.strictEqual(s.timeMax, JJ.lidTime(s, s.jar));
  assert(s.timeMax >= s.jar.capacity * 1.3 + 22 + 20 - 1);
});

test('balance: a careful packer passes the fair jars, a sloppy one mostly does not', function () {
  var careful = 0, sloppy = 0, n = 0;
  for (var r = 0; r < 30; r++) {
    [['g', sim.greedyPick], ['s', sim.sloppyPick]].forEach(function (pair) {
      var s = JJ.newRun(500 + r); s.hearts = 99;
      for (var j = 0; j < JJ.FAIR_JARS; j++) {
        if (j === 0) JJ.startJar(s); else JJ.nextJar(s);
        sim.playJar(s, pair[1]);
        var res = JJ.seal(s);
        if (pair[0] === 'g') { careful += res.passed ? 1 : 0; n++; } else sloppy += res.passed ? 1 : 0;
      }
    });
  }
  assert(careful / n > 0.9, 'careful pass rate ' + careful / n);
  assert(sloppy / n < 0.5, 'sloppy pass rate ' + sloppy / n);
});

test('clearing jar ten wins the fair and endless jars keep coming', function () {
  var s = JJ.newRun(9); s.hearts = 99;
  for (var j = 0; j < JJ.FAIR_JARS + 2; j++) {
    if (j === 0) JJ.startJar(s); else JJ.nextJar(s);
    sim.playJar(s, sim.greedyPick);
    JJ.seal(s);
  }
  assert(s.won);
  assert.strictEqual(s.jarNo, JJ.FAIR_JARS + 2);
});

test('level map: 30 jars, side puzzles come in one at a time', function () {
  assert.strictEqual(JJ.MAP.length, 30);
  var first = function (k) { return JJ.MAP.findIndex(function (l) { return l[k]; }); };
  assert.ok(first('order') < first('bees') && first('bees') < first('snails'), 'order, then bee, then snail');
  JJ.MAP.forEach(function (l) { assert.ok(JJ.JARS[l.jar], l.jar); });
});

test('a bee blocks two columns until it gets the fruit it wants', function () {
  var s = JJ.newLevel(7, 1);
  JJ.tick(s, JJ.MAP[6].bees[0] + 0.1);
  assert.ok(s.bee, 'the bee lands');
  var c = s.bee.cols[0];
  assert.ok(!JJ.dropAt(s.jar, { type: 'berry', rot: 0 }, c).ok, 'its columns are blocked');
  var slot = s.tray.findIndex(function (p) { return p.type === s.bee.wants; });
  assert.ok(slot >= 0, 'the basket has what it wants');
  var col = s.bee.cols[1] + 1 < s.jar.w - 1 ? s.bee.cols[1] + 1 : 0, t = s.timeLeft, d;
  for (var r = 0; r < 4 && !(d && d.ok); r++) {
    s.tray[slot].rot = r;
    for (var k = 0; k < s.jar.w && !(d && d.ok); k++) if (JJ.dropAt(s.jar, s.tray[slot], k).ok) d = JJ.place(s, slot, k);
  }
  assert.ok(d.beeFed);
  assert.strictEqual(s.bee, null);
  assert.ok(s.timeLeft > t);
  assert.ok(JJ.dropAt(s.jar, { type: 'berry', rot: 0 }, c).ok, 'columns open again');
});

test('a snail leaves when the rest of its row is full', function () {
  var s = JJ.newLevel(10, 1), jar = s.jar, sy = -1, sx = -1;
  jar.grid.forEach(function (row, y) { row.forEach(function (c, x) { if (c && c.snail) { sy = y; sx = x; } }); });
  assert.ok(sy >= 0);
  assert.strictEqual(jar.filled, 0);
  for (var x = 0; x < jar.w; x++) if (x !== sx && jar.grid[sy][x] === 0) jar.grid[sy][x] = { type: 'berry', id: 99 };
  assert.deepStrictEqual(JJ.freeSnails(jar), [[sx, sy]]);
  assert.strictEqual(jar.grid[sy][sx], 0);
});

test('missing Grandma\'s order fails the jar even when it is full enough', function () {
  var s = JJ.newLevel(5, 1);
  s.jar.grid.forEach(function (row) { row.forEach(function (c, x) { if (c === 0) row[x] = { type: 'plum', id: 1 }; }); });
  s.jar.filled = JJ.countFilled(s.jar);
  var r = JJ.seal(s);
  assert.ok(r.orderMissed);
  assert.strictEqual(r.passed, false);
  assert.strictEqual(s.phase, 'done');
});

test('balance: the side-puzzle bot passes most map levels', function () {
  var res = require('../tools/map-sim.js').run(20);
  res.forEach(function (r) { assert.ok(r.pass >= 0.4, 'level ' + r.level + ' pass ' + r.pass); });
  var avg = res.reduce(function (a, r) { return a + r.pass; }, 0) / res.length;
  assert.ok(avg > 0.85, 'average ' + avg);
});

function withFruit(rows, kinds) {
  var jar = emptyJar(rows[0].length, rows.length);
  rows.forEach(function (row, y) { row.split('').forEach(function (k, x) { if (kinds[k]) jar.grid[y][x] = kinds[k] === 'snail' ? { snail: true } : { type: kinds[k], id: k.charCodeAt(0) }; }); });
  jar.filled = JJ.countFilled(jar);
  return jar;
}
function ids() { var n = 1000; return function () { return n++; }; }
function look(jar) { return jar.grid.map(function (r) { return r.map(function (c) { return c === 0 ? '.' : c.jam ? '~' : c.snail ? '@' : c.type[0]; }).join(''); }); }

test('two equal fruits melt, and the jam runs down into the bubble', function () {
  var jar = withFruit(['.aa.', '.bb.', 'cc.d'], { a: 'cherry', b: 'cherry', c: 'fig', d: 'berry' }), n = jar.filled;
  var r = JJ.settle(jar, ids());
  assert.strictEqual(r.melted, 4);
  assert.strictEqual(jar.grid[2][2].jam, true, 'the bubble is full of jam');
  assert.strictEqual(JJ.countFilled(jar), n, 'nothing disappears');
  assert.strictEqual(JJ.bubbles(jar).length, 0);
});

test('different fruits do not melt, and jam does not melt again', function () {
  var jar = withFruit(['aabb'], { a: 'cherry', b: 'rhubarb' });
  assert.strictEqual(JJ.settle(jar, ids()).steps.length, 0);
  jar = withFruit(['aabb'], { a: 'cherry', b: 'cherry' });
  assert.strictEqual(JJ.settle(jar, ids()).steps.length, 1);
  assert.strictEqual(JJ.settle(jar, ids()).steps.length, 0);
});

test('fruit on melted fruit sinks as one piece and can start a chain', function () {
  // the plums melt and run to the left, so the berry on top sinks down beside the other berry
  var jar = withFruit(['..x.', '..a.', '..by', '...k'], { x: 'berry', a: 'plum', b: 'plum', y: 'berry', k: 'fig' });
  var r = JJ.settle(jar, ids());
  assert.strictEqual(r.steps.length, 2);
  assert.strictEqual(r.melted, 4);
  assert.strictEqual(look(jar)[3], '~~~f');
  assert.strictEqual(JJ.countFilled(jar), 5);
});

test('the spoon makes melted fruit whole again and takes the bonus back', function () {
  var s = JJ.newRun(11); JJ.startJar(s);
  var y = s.jar.h - 1;
  s.jar.grid[y][1] = { type: 'berry', id: 500 };
  s.tray[0] = { type: 'berry', rot: 0, id: 501 };
  var d = JJ.place(s, 0, 2);
  assert.strictEqual(d.melted, 2);
  assert.ok(s.sweetness > 0);
  assert.ok(JJ.useSpoon(s));
  assert.strictEqual(s.sweetness, 0);
  assert.strictEqual(s.jar.grid[y][1].id, 500);
  assert.ok(!s.jar.grid[y][1].jam);
  assert.strictEqual(s.jar.grid[y][2], 0);
});

console.log(passed + ' tests passed');
