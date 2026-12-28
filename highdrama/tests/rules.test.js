/* node highdrama/tests/rules.test.js */
'use strict';
const assert = require('assert'), R = require('../js/rules.js'), pilot = require('../js/pilot.js'), play = require('../tools/bot.js'); let n = 0;
function test(name, f) { f(); n++; console.log('ok  ' + name); }
const run = (g, secs, each) => { for (let i = 0; i < secs / R.STEP; i++) { if (each) each(g); R.step(g, R.STEP); } };
const bare = () => { const g = R.newGame(1); g.next = 1e9; g.sea = -99; g.ledges = [{ y: 0, a: 0, b: 8, act: 0 }, { y: 900, a: 0, b: 8, act: 0 }]; g.flowers = []; return g; };
const drop = (g, kind, x) => g.air.push({ kind, bad: !!R.THINGS[kind].bad, x, y: g.y + 6, wait: 0, of: 0, w: R.THINGS[kind].w, look: 0, turn: 0 });

test('the same seed gives the same show', () => { const a = play(5, pilot.GOOD, 60).g, b = play(5, pilot.GOOD, 60).g; assert.strictEqual(a.score, b.score); assert.deepStrictEqual(a.ledges, b.ledges); assert.notDeepStrictEqual(R.newGame(6).ledges, R.newGame(5).ledges); });
test('what falls on the frog is caught, carried and put down as a step', () => {
  const g = bare(); drop(g, 'trunk', 4.5); run(g, 1); assert.strictEqual(g.hold, 'trunk'); assert.strictEqual(g.chain, 1);
  assert.ok(R.put(g, 5)); assert.strictEqual(g.hold, null); assert.deepStrictEqual([g.blocks[0].x, g.blocks[0].y], [5, 0]);
  g.to = 5.5; run(g, 1); assert.strictEqual(g.y, 1);
});
test('two crates are a step the frog can hop, three are too high', () => { for (const k of [2, 3]) { const g = bare(); for (let i = 0; i < k; i++) g.blocks.push({ x: 6, y: i, w: 1, h: 1, kind: 'trunk', t: 0 }); g.to = 6.5; run(g, 1.5); assert.strictEqual(g.y, k === 2 ? 2 : 0); } });
test('a ladder takes the frog three up, a drum sends it to a ledge five up', () => {
  let g = bare(); g.blocks.push({ x: 5, y: 0, w: 1, h: 3, kind: 'ladder', t: 0 }); g.to = 5.5; run(g, 1.5); assert.strictEqual(g.y, 3);
  g = bare(); g.ledges.splice(1, 0, { y: 6, a: 3, b: 7, act: 0 }); g.blocks.push({ x: 5, y: 0, w: 1, h: 1, kind: 'drum', t: 0 }); g.to = 5.5; run(g, 2); assert.strictEqual(g.y, 6);
});
test('with full hands nothing more is caught, and nothing useful hurts', () => { const g = bare(); g.hold = 'sofa'; drop(g, 'trunk', 4.5); run(g, 2); assert.strictEqual(g.hold, 'sofa'); assert.strictEqual(g.hearts, 3); });
test('a cactus costs a heart, the thing in hand and the applause; three of them end the show', () => {
  const g = bare(); g.hold = 'trunk'; g.chain = 9; drop(g, 'cactus', 4.5); run(g, 1.2); assert.strictEqual(g.hearts, 2); assert.strictEqual(g.hold, null); assert.strictEqual(R.applause(g), 1);
  drop(g, 'anvil', 4.5); run(g, 0.9); assert.strictEqual(g.hearts, 2, 'safe for a moment'); for (let i = 0; i < 2; i++) { run(g, 2.5); drop(g, 'anvil', g.x); run(g, 1); } assert.ok(g.over);
});
test('the waves take a heart and lift the frog to a dry ledge', () => { const g = bare(); g.ledges.splice(1, 0, { y: 4, a: 2, b: 6, act: 0 }); g.sea = 0.5; g.t = 10; run(g, 1.5); assert.strictEqual(g.hearts, 2); assert.strictEqual(g.y, 4); });
test('the frog does not walk off a high ledge', () => { const g = bare(); g.ledges.splice(1, 0, { y: 5, a: 3, b: 5, act: 0 }); g.y = 5; g.to = 8.5; run(g, 2); assert.strictEqual(g.y, 5); assert.ok(g.x < 6); });
test('every ledge can be reached sideways from the one below, and is at most 5 up', () => { for (let s = 1; s <= 60; s++) { const g = R.newGame(s); g.high = 300; R.more(g); for (let i = 1; i < g.ledges.length; i++) { const a = g.ledges[i - 1], b = g.ledges[i]; assert.ok(b.y - a.y <= 5 && b.y - a.y >= 3, s + ' ' + a.y + ' ' + b.y); assert.ok(b.a <= a.b + 1 && b.b >= a.a - 1 && b.a >= 0 && b.b <= 8); } } });
test('tea is served on every golden balcony and gives points', () => { const g = bare(); g.ledges.splice(1, 0, { y: 2, a: 0, b: 8, act: 1 }); run(g, 1); assert.strictEqual(g.teas, 1); assert.ok(g.score >= 250); });
test('a high note always leaves a gap', () => { for (let s = 1; s < 40; s++) { const g = R.newGame(s); g.act = 1; g.aria = 0; g.t = 9; R.step(g, R.STEP); assert.ok(g.notes.length >= 6); assert.ok(g.notes.every(q => Math.abs(q.x - g.gap - 0.5) > 1)); } });
test('better players get further, and everybody meets the end', () => { const mid = k => { const a = []; for (let s = 1; s <= 9; s++) { const g = play(s, pilot[k]).g; assert.ok(g.over); a.push(g.score); } return a.sort((x, y) => x - y)[4]; }; const e = mid('EASY'), h = mid('HARD'); assert.ok(e > 1500 && h > e * 1.3, e + ' ' + h); });
console.log(n + ' tests passed');
