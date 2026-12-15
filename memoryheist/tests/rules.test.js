/* Run: node memoryheist/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var MH = require('../js/rules.js');
var LEVELS = require('../js/levels.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

function play(lv, moves, opts) {
  opts = opts || {};
  var w = MH.newWorld(lv);
  while (w.t < (opts.delay || 0)) MH.tick(lv, w);
  var i = 0, wait = 0;
  while (!w.caught && !w.escaped && w.t < 3000) {
    if (w.player.moveLeft === 0 && wait === 0 && i < moves.length) {
      var m = moves[i++];
      if (m >= 0) MH.tryMove(lv, w, m, !!opts.run); else wait = 1;
    }
    MH.tick(lv, w);
    if (wait) wait--;
  }
  return w;
}

test('every vault parses, and guards and beams stay off the walls', function () {
  LEVELS.forEach(function (def, i) {
    var lv = MH.parseLevel(def, i);
    assert.strictEqual(lv.pedestals.filter(function (p) { return p.real; }).length, 1, def.name + ' has one real loot');
    lv.guards.forEach(function (g) { g.route.forEach(function (r) { assert(!MH.isWall(lv, r.x, r.y), def.name + ' guard in wall'); }); });
    lv.lasers.forEach(function (l) { l.tiles.forEach(function (t) { assert(!MH.isWall(lv, t[0], t[1]), def.name + ' laser in wall'); }); });
    lv.cameras.forEach(function (c) { assert(MH.isWall(lv, c.x, c.y), def.name + ' camera is mounted on a wall'); });
    assert(!MH.spottedBy(lv, 0, lv.start.x, lv.start.y, null), def.name + ' start is safe when the lights go out');
  });
});

test('every vault has a silent way through, and playing it escapes', function () {
  LEVELS.forEach(function (def, i) {
    var lv = MH.parseLevel(def, i), s = MH.solve(lv);
    assert(s, def.name + ' is solvable');
    var w = play(lv, s.moves);
    assert(w.escaped, def.name + ' replay escapes, got ' + JSON.stringify(w.caught));
    assert(w.hasLoot);
  });
});

test('hazards matter: walking the plain shortest route straight away gets you caught', function () {
  LEVELS.forEach(function (def, i) {
    var lv = MH.parseLevel(def, i);
    var naive = MH.solve(MH.parseLevel({ name: 'empty', map: def.map }, i));
    assert(play(lv, naive.moves).caught, def.name + ' is not a free walk');
  });
});

test('stepping on a decoy pedestal sets off the alarm', function () {
  var lv = MH.parseLevel({ name: 't', map: ['#####', '#SP.#', '#..L#', '#####'] });
  var w = play(lv, [1]);
  assert.strictEqual(w.caught.kind, 'decoy');
});

test('walking into a live laser is caught, waiting for it to switch off is not', function () {
  var def = { name: 't', map: ['######', '#S..L#', '######'], lasers: [{ from: [2, 1], to: [2, 1], period: 20, on: 10 }] };
  var lv = MH.parseLevel(def);
  assert.strictEqual(play(lv, [1]).caught.kind, 'laser');
  var waits = []; for (var k = 0; k < 10; k++) waits.push(-1);
  var w = play(lv, waits.concat([1, 1, 1, 3, 3, 3]));
  // the way back crosses the beam again; this only checks the first crossing
  assert(w.hasLoot || w.escaped, 'got past the beam once it was off');
});

test('guards see ahead in a cone but not through walls or behind them', function () {
  var lv = MH.parseLevel({ name: 't', map: ['#######', '#S....#', '#..#..#', '#.....#', '#######'] });
  assert(MH.guardSees(lv, 1, 1, 1, 3, 3, 1), 'straight ahead');
  assert(MH.guardSees(lv, 1, 1, 1, 3, 3, 2), 'cone widens');
  assert(!MH.guardSees(lv, 1, 1, 1, 3, 2, 2), 'not right beside at distance 1');
  assert(!MH.guardSees(lv, 3, 1, 1, 3, 2, 1), 'not behind');
  assert(!MH.guardSees(lv, 3, 1, 2, 3, 3, 3), 'not through the wall at 3,2');
});

test('running makes nearby guards stop and turn toward the noise', function () {
  var def = { name: 't', map: ['###########', '#S.......L#', '###########'], guards: [{ path: [[8, 1], [9, 1]], tpt: 10 }] };
  var lv = MH.parseLevel(def), w = MH.newWorld(lv);
  while (w.t < 0) MH.tick(lv, w);
  MH.tryMove(lv, w, 1, true);
  assert(w.guards[0].alertUntil > w.t, 'guard heard it');
  assert.strictEqual(MH.guardStates(lv, w.t, w)[0].dir, 3, 'guard turned west');
  var pc = w.guards[0].pc; MH.tick(lv, w);
  assert.strictEqual(w.guards[0].pc, pc, 'alerted guard stands still');
});

test('the world after the peek continues from what the peek showed', function () {
  var lv = MH.parseLevel(LEVELS[0], 0), w = MH.newWorld(lv);
  assert.strictEqual(w.t, -lv.peek * 10);
  var seen = []; while (w.t < 0) { MH.tick(lv, w); seen.push(MH.guardStates(lv, w.t, w)[0]); }
  var plain = MH.guardStates(lv, 0, null)[0];
  assert.deepStrictEqual(seen[seen.length - 1], plain, 'same guard spot at lights-out');
});

test('flashbulbs are limited and light the vault for a second', function () {
  var lv = MH.parseLevel(LEVELS[0], 0), w = MH.newWorld(lv);
  assert(!MH.useFlash(w), 'not during the peek');
  while (w.t < 0) MH.tick(lv, w);
  MH.tick(lv, w);
  assert(!MH.lightsOn(w));
  assert(MH.useFlash(w)); assert(MH.lightsOn(w));
  for (var i = 0; i < MH.FLASH; i++) MH.tick(lv, w);
  assert(!MH.lightsOn(w));
  assert(MH.useFlash(w)); for (var j = 0; j < MH.FLASH; j++) MH.tick(lv, w);
  assert(!MH.useFlash(w), 'only ' + MH.FLASHES);
});

test('scoring: stars and penalties', function () {
  var base = { seconds: 10, gems: 2, gemTotal: 2, flashesUsed: 0, catches: 0, par: 20 };
  var s = MH.score(base);
  assert.strictEqual(s.total, 1000 + 300 + 200); assert.strictEqual(s.stars, 3);
  assert.strictEqual(MH.score(Object.assign({}, base, { flashesUsed: 1 })).stars, 2);
  assert.strictEqual(MH.score(Object.assign({}, base, { catches: 1 })).stars, 1);
  assert.strictEqual(MH.score(Object.assign({}, base, { catches: 9, seconds: 99 })).total, 100, 'never below 100');
});

console.log(passed + ' tests passed');
