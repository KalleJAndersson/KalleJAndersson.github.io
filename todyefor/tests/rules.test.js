/* node todyefor/tests/rules.test.js   (the board itself is tested in kernelpanic/tests) */
'use strict';
const assert = require('assert'), M = require('../../shared/mazekit/core.js'), R = require('../js/rules.js');
function empty(n) { const g = M.newGame(R, Array.from({ length: n || 2 }, () => ({})), { seed: 3, ready: 0, crates: 0 }); g.t.fill(M.FLOOR); return g; }
function put(p, x, y) { p.x = x; p.y = y; }
function run(g, s) { for (let t = 0; t < s; t += M.STEP) M.step(g, M.STEP); }
const at = (x, y) => y * M.W + x;

// the arenas: open, alike from both ends, every tile can be reached and nobody starts in a corner they cannot leave
for (let seed = 1; seed < 40; seed++) {
  const g = M.newGame(R, Array(6).fill({}), { seed, crates: R.crates }), tins = g.t.filter(t => t === M.PILLAR).length;
  assert.ok(tins >= 8 && tins <= 16, 'tins ' + tins); assert.deepStrictEqual(g.t, g.t.slice().reverse()); g.P.forEach(p => assert.strictEqual(g.t[M.at(p)], M.FLOOR));
  const seen = new Set([0]), todo = [0]; while (todo.length) { const i = todo.pop(), x = i % M.W, y = (i / M.W) | 0; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(d => { const a = x + d[0], b = y + d[1], j = at(a, b); if (a >= 0 && b >= 0 && a < M.W && b < M.H && !seen.has(j) && g.t[j] !== M.PILLAR) { seen.add(j); todo.push(j); } }); }
  assert.strictEqual(seen.size, M.N - tins);
}
// walking: eight ways, pushed aside by a corner, never into a tin, never stuck beside one's own balloon
let g = empty(), p = g.P[0]; put(p, 2, 2); M.steer(p, [1, 0, 0, 1]); run(g, 1); assert.ok(Math.abs(p.x - p.y) < 0.01 && p.x > 4 && p.x < 5);
g = empty(); p = g.P[0]; g.t[at(4, 4)] = M.PILLAR; put(p, 3.6, 2); M.steer(p, [0, 1, 0, 0]); run(g, 2); assert.ok(p.y > 5 && p.x < 3.3);
put(p, 4, 2); run(g, 1); assert.ok(p.y < 3.25); assert.strictEqual(p.x, 4);
g = empty(); p = g.P[0]; put(p, 5.4, 5); M.drop(g, p); [[0, 1, 0, 0], [1, 0, 0, 0], [-1, 0, 0, 0], [0, -1, 0, 0]].forEach(d => { put(p, 5.4, 5); M.steer(p, d); run(g, 0.4); assert.ok(Math.hypot(p.x - 5.4, p.y - 5) > 0.8, 'leaves ' + d); });
// a burst is round, a parcel stops it, and your own does nothing to you
g = empty(); p = g.P[0]; put(p, 5, 5); put(g.P[1], 10, 12); g.paint.fill(-1); g.t[at(5, 4)] = M.CRATE; g.t[at(4, 5)] = M.PILLAR; p.power = 3; M.drop(g, p); run(g, 2.1);
[[5, 5], [6, 5], [7, 5], [5, 7], [6, 6], [5, 4]].forEach(a => assert.strictEqual(g.paint[at(...a)], 0)); [[4, 5], [5, 3], [7, 6], [3, 5]].forEach(a => assert.strictEqual(g.paint[at(...a)], -1)); assert.strictEqual(p.stun, 0); assert.strictEqual(g.t[at(5, 4)], M.FLOOR);
// a balloon set off by somebody else's splash bursts in their colour
g = empty(); put(g.P[0], 0, 0); M.drop(g, g.P[0]); run(g, 1); put(g.P[1], 1, 0); M.drop(g, g.P[1]); put(g.P[1], 10, 12); put(g.P[0], 0, 8); run(g, 1.2);
assert.strictEqual(g.paint[at(2, 0)], 0); assert.ok(g.ev.some(e => e.e === 'boom' && e.s)); assert.strictEqual(g.P[1].live, 0);
// a splash in another colour: dizzy, not out, and safe for a while after it
g = empty(); put(g.P[0], 2, 2); put(g.P[1], 3, 2); M.drop(g, g.P[0]); run(g, 2.1); assert.ok(g.P[1].stun > 1 && !g.P[1].out); assert.strictEqual(g.P[0].kos, 1); assert.strictEqual(g.paint[at(4, 3)], 0);
assert.ok(!M.drop(g, g.P[1])); run(g, 1.6); assert.strictEqual(g.P[1].stun, 0); assert.ok(g.P[1].safe > 0);
// faster on your own colour
g = empty(); p = g.P[0]; put(p, 0, 2); M.steer(p, [1, 0, 0, 0]); run(g, 1); const white = p.x; g.paint.fill(0); put(p, 0, 2); run(g, 1); const own = p.x; g.paint.fill(1); put(p, 0, 2); run(g, 1); assert.ok(own > white && white > p.x);
// the time ends it; most tiles wins, a tie is shared
g = empty(); g.paint.fill(-1); g.paint[0] = 0; g.paint[2] = 1; run(g, R.time + 1); assert.ok(g.over); assert.deepStrictEqual(g.winners, [0, 1]);
// computer players: everybody keeps going in every arena
for (let s = 1; s <= 12; s++) { g = M.newGame(R, [0, 0.2, 0.5, 1].map(k => ({ skill: k })), { seed: s, ready: 0, crates: R.crates }); const n = [0, 0, 0, 0]; for (let t = 0; t < 40; t += M.STEP) { M.step(g, M.STEP); g.ev.splice(0).forEach(e => { if (e.e === 'drop') n[e.p]++; }); } assert.ok(Math.min(...n) >= 5, 'seed ' + s + ': ' + n); }
let good = 0, bad = 0;
for (let s = 1; s <= 25; s++) { g = M.newGame(R, [{ skill: 1 }, { skill: 0 }, { skill: 1 }, { skill: 0 }], { seed: s, ready: 0, crates: R.crates }); run(g, 76); assert.ok(g.over); g.winners.forEach(i => i % 2 ? bad++ : good++); }
assert.ok(good > bad * 2, good + ' to ' + bad);
console.log('todyefor: all good (good computer players won ' + good + ', beginners ' + bad + ')');
