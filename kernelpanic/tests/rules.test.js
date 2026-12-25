/* node kernelpanic/tests/rules.test.js   (the board that both bomb maze games share, and popcorn) */
'use strict';
const assert = require('assert'), M = require('../../shared/mazekit/core.js'), R = require('../js/rules.js');
function empty(n, opts) { const g = M.newGame(R, Array.from({ length: n || 2 }, () => ({})), Object.assign({ seed: 3, ready: 0, crates: 0 }, opts)); return g; }
function put(p, x, y) { p.x = x; p.y = y; }
function run(g, s) { for (let t = 0; t < s; t += M.STEP) M.step(g, M.STEP); }
const at = (x, y) => y * M.W + x;

// the board: alike from both ends, room to get away from every start
for (let seed = 1; seed < 30; seed++) {
  const g = M.newGame(R, Array(6).fill({}), { seed, crates: 0.6 });
  assert.deepStrictEqual(g.t, g.t.slice().reverse());
  assert.strictEqual(new Set(g.P.map(M.at)).size, 6);
  g.P.forEach(p => { let n = 0; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(d => { if (M.open(g, p, p.x + d[0], p.y + d[1])) n++; }); assert.ok(n >= 2); });
}
// walking: stops at a pillar, slides round a corner, takes the second direction at a wall
let g = empty(), p = g.P[0]; put(p, 1, 0);
M.steer(p, [0, 1, 0, 0]); run(g, 0.5); assert.deepStrictEqual([p.x, p.y], [1, 0]);
put(p, 1.4, 0); run(g, 1); assert.strictEqual(p.x, 2); assert.ok(p.y > 1);
put(p, 1, 0); M.steer(p, [0, 1, 1, 0]); run(g, 0.2); assert.ok(p.x > 1.2);
put(p, 0, 0); M.steer(p, [-1, 0, 0, 0]); run(g, 0.3); assert.strictEqual(p.x, 0);
// a cob: you can step off it, not back on; the cross stops at pillars; popcorn stays behind
g = empty(); p = g.P[0]; put(p, 2, 2); put(g.P[1], 10, 12); assert.ok(M.drop(g, p)); assert.ok(!M.drop(g, p));
M.steer(p, [1, 0, 0, 0]); run(g, 0.4); assert.ok(p.x > 3); M.steer(p, [-1, 0, 0, 0]); run(g, 1); assert.strictEqual(p.x, 3);
put(p, 8, 8); M.steer(p, [0, 0, 0, 0]); run(g, 1.8); assert.strictEqual(g.B.length, 0); assert.strictEqual(p.live, 0);
[[2, 2], [0, 2], [4, 2], [2, 0], [2, 4]].forEach(a => assert.strictEqual(g.t[at(...a)], M.SOFT)); assert.strictEqual(g.t[at(5, 2)], M.FLOOR);
// popcorn shields: the next pop stops at it, and takes it away
assert.ok(!M.reach(g, at(6, 2), 4).includes(at(3, 2))); assert.ok(M.reach(g, at(6, 2), 4).includes(at(4, 2)));
put(p, 6, 2); p.power = 4; M.drop(g, p); put(p, 8, 8); run(g, 3); assert.strictEqual(g.t[at(4, 2)], M.FLOOR); assert.strictEqual(g.t[at(3, 2)], M.SOFT);
// eating makes stronger; wading is slower
g = empty(); p = g.P[0]; put(p, 0, 2); for (let x = 1; x < 11; x++) g.t[at(x, 2)] = M.SOFT;
M.steer(p, [1, 0, 0, 0]); run(g, 1); assert.ok(p.x < 3.2); run(g, 6); assert.strictEqual(p.ate, 10); assert.strictEqual(p.power, 3);
// one sets off the next at once, and the first player gets the credit
g = empty(3); put(g.P[0], 0, 0); put(g.P[1], 2, 0); put(g.P[2], 4, 0); M.drop(g, g.P[0]); run(g, 1); M.drop(g, g.P[1]); put(g.P[0], 0, 6); put(g.P[1], 10, 12); run(g, 1.3);
assert.ok(g.P[2].out); assert.strictEqual(g.P[0].kos, 1); assert.ok(!g.over);
// out: a bird that crosses everything; only people get one, and it waits between cobs
M.steer(g.P[2], [0, 1, 0, 0]); run(g, 1); assert.ok(g.P[2].y > 3); assert.ok(!M.drop(g, g.P[2])); run(g, 3); assert.ok(M.drop(g, g.P[2]));
// everybody out in the same pop: nobody wins
g = empty(2); put(g.P[0], 0, 0); put(g.P[1], 1, 0); M.drop(g, g.P[0]); run(g, 3); assert.ok(g.over); assert.deepStrictEqual(g.winners, []);
// the cups always end the round, and playing alone ends when you are out
g = empty(2); run(g, 120); assert.ok(g.over); assert.ok(g.time < 110);
g = empty(3, { solo: true }); put(g.P[0], 0, 0); M.drop(g, g.P[0]); run(g, 3); assert.ok(g.over);
// what the phones get is what the host has
g = M.newGame(R, [{}, { skill: 0.5 }, { skill: 0.5 }], { seed: 5, ready: 0, crates: 0.6 }); run(g, 9);
const v = M.unpack(R, JSON.parse(JSON.stringify(M.pack(g)))); assert.deepStrictEqual(v.t, g.t); assert.deepStrictEqual(v.paint, g.paint); assert.strictEqual(v.B.length, g.B.length); assert.deepStrictEqual(M.at(v.P[1]), M.at(g.P[1]));
// computer players: rounds end, and the good ones win more
for (let s = 1; s <= 30; s++) { g = M.newGame(R, R.solo(1).concat(R.solo(4)), { seed: s, ready: 0, crates: R.crates }); const did = new Set(); for (let t = 0; t < 12; t += M.STEP) { M.step(g, M.STEP); g.ev.splice(0).forEach(e => { if (e.e === 'drop') did.add(e.p); }); } assert.strictEqual(did.size, 6, 'everybody gets going, seed ' + s); }
let good = 0, bad = 0;
for (let s = 1; s <= 40; s++) { g = M.newGame(R, [{ skill: 1 }, { skill: 0 }, { skill: 1 }, { skill: 0 }], { seed: s, ready: 0, crates: R.crates }); run(g, 130); assert.ok(g.over); g.winners.forEach(i => i % 2 ? bad++ : good++); }
assert.ok(good > bad, good + ' to ' + bad);
console.log('kernelpanic: all good (good computer players won ' + good + ', beginners ' + bad + ')');
