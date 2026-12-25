/* node todyefor/tests/rules.test.js   (the board itself is tested in kernelpanic/tests) */
'use strict';
const assert = require('assert'), M = require('../../shared/mazekit/core.js'), R = require('../js/rules.js');
function empty(n) { return M.newGame(R, Array.from({ length: n || 2 }, () => ({})), { seed: 3, ready: 0, crates: 0 }); }
function put(p, x, y) { p.x = x; p.y = y; }
function run(g, s) { for (let t = 0; t < s; t += M.STEP) M.step(g, M.STEP); }
const at = (x, y) => y * M.W + x;

// a burst dyes its cross, and your own does nothing to you
let g = empty(), p = g.P[0]; put(p, 2, 2); put(g.P[1], 10, 12); M.drop(g, p); run(g, 2.1);
[[2, 2], [0, 2], [4, 2], [2, 0], [2, 4]].forEach(a => assert.strictEqual(g.paint[at(...a)], 0)); assert.strictEqual(p.stun, 0); assert.strictEqual(R.count(g)[0], 9 + 1);
// a balloon set off by somebody else's splash bursts in their colour
g = empty(); put(g.P[0], 0, 0); M.drop(g, g.P[0]); run(g, 1); put(g.P[1], 2, 0); M.drop(g, g.P[1]); put(g.P[1], 10, 12); put(g.P[0], 0, 8); run(g, 1.2);
assert.strictEqual(g.paint[at(4, 0)], 0); assert.ok(g.ev.some(e => e.e === 'boom' && e.s)); assert.strictEqual(g.P[1].live, 0);
// a splash in another colour: dizzy, not out, and safe for a while after it
g = empty(); put(g.P[0], 2, 2); put(g.P[1], 4, 2); M.drop(g, g.P[0]); run(g, 2.1); assert.ok(g.P[1].stun > 1 && !g.P[1].out); assert.strictEqual(g.P[0].kos, 1); assert.strictEqual(g.paint[at(4, 3)], 0);
assert.ok(!M.drop(g, g.P[1])); run(g, 1.6); assert.strictEqual(g.P[1].stun, 0); assert.ok(g.P[1].safe > 0);
// faster on your own colour
g = empty(); p = g.P[0]; put(p, 0, 2); M.steer(p, [1, 0, 0, 0]); run(g, 1); const white = p.x; g.paint.fill(0); put(p, 0, 2); run(g, 1); const own = p.x; g.paint.fill(1); put(p, 0, 2); run(g, 1); assert.ok(own > white && white > p.x);
// the time ends it; most tiles wins, a tie is shared
g = empty(); g.paint.fill(-1); g.paint[0] = 0; g.paint[2] = 1; run(g, R.time + 1); assert.ok(g.over); assert.deepStrictEqual(g.winners, [0, 1]);
let good = 0, bad = 0;
for (let s = 1; s <= 25; s++) { g = M.newGame(R, [{ skill: 1 }, { skill: 0 }, { skill: 1 }, { skill: 0 }], { seed: s, ready: 0, crates: R.crates }); run(g, 76); assert.ok(g.over); g.winners.forEach(i => i % 2 ? bad++ : good++); }
assert.ok(good > bad * 2, good + ' to ' + bad);
console.log('todyefor: all good (good computer players won ' + good + ', beginners ' + bad + ')');
