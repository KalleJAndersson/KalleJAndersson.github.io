// Run with: node twistandpurl/tests/rules.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const R = require('../js/rules.js'), LEVELS = require('../js/levels.js'), LINES = require('../js/lines.js');
const site = path.join(__dirname, '../..');
let passed = 0;
function test(name, f) { f(); passed++; console.log('ok - ' + name); }
const board = o => Object.assign({ n: 3, rows: 2, top: [0, 1, 2], goal: [1, 0, 2], buttons: [], dyes: [], holes: [], pins: [], par: 1 }, o);

test('a crossing swaps two neighbours, and a second tap takes it out', () => {
  const b = board(), x = {};
  assert.ok(!R.run(b, x).done);
  assert.strictEqual(R.tap(b, x, 0, 0), 'on'); assert.ok(R.run(b, x).done);
  assert.strictEqual(R.tap(b, x, 0, 1), 'on'); assert.deepStrictEqual(Object.keys(x), ['0,1'], 'a strand crosses one neighbour in a row');
  assert.strictEqual(R.tap(b, x, 0, 1), 'off'); assert.strictEqual(R.count(x), 0);
  assert.strictEqual(R.tap(b, x, 2, 0), ''); assert.strictEqual(R.tap(b, x, 0, 2), '');
});
test('holes and Grandma’s pins are in the way', () => {
  const b = board({ n: 4, top: [0, 1, 2, 3], holes: [[0, 0]], pins: [[1, 1]] });
  assert.deepStrictEqual([R.why(b, 0, 0), R.why(b, 1, 1), R.why(b, 1, 0), R.why(b, 1, 2), R.why(b, 0, 1)], ['hole', 'pin', 'next', 'next', '']);
  assert.deepStrictEqual(R.run(b, {}).color[2], [0, 2, 1, 3]);
});
test('buttons look at the wool under them, dye changes it from there on', () => {
  const b = board({ goal: [1, 5, 2], buttons: [[0, 0, 1]], dyes: [[1, 1, 5]] });
  assert.ok(R.run(b, { '0,0': true }).done); assert.ok(!R.run(b, { '1,0': true }).done, 'too late for the button');
});
test('three stars for the fewest crossings, never with help', () => {
  assert.deepStrictEqual([R.stars(4, 4), R.stars(4, 6), R.stars(4, 7), R.stars(4, 4, true), R.stars(4, 9, true)], [3, 2, 1, 2, 1]);
});
test('every level: well made, and par is right', () => {
  assert.strictEqual(LEVELS.length, 42);
  LEVELS.forEach((b, i) => {
    const s = R.solve(b), name = 'level ' + (i + 1);
    assert.strictEqual(s.par, b.par, name); assert.strictEqual(R.count(s.x), b.par, name); assert.ok(R.run(b, s.x).done, name); assert.ok(!R.run(b, {}).done, name);
    Object.keys(s.x).forEach(k => { const [r, g] = k.split(',').map(Number); assert.strictEqual(R.why(b, r, g), '', name); assert.ok(!s.x[r + ',' + (g + 1)], name); });
    assert.ok(b.n <= 7 && b.rows <= 8, name + ' fits a small phone');
  });
});
test('Grandma’s help always leads to the end, whatever the player has done', () => {
  LEVELS.slice(0, 32).forEach((b, i) => {
    const rand = R.rng(i + 1), x = {};
    for (let k = 0; k < 6; k++) R.tap(b, x, Math.floor(rand() * b.rows), Math.floor(rand() * (b.n - 1)));
    let steps = 0;
    while (!R.run(b, x).done) { const h = R.hint(b, x); assert.ok(h && R.tap(b, x, h.r, h.g), 'level ' + (i + 1)); assert.ok(++steps < 40, 'level ' + (i + 1) + ' never ends'); }
  });
});
test('Grandma has something to say in every temper, and never about points', () => {
  assert.strictEqual(LINES.length, 5);
  LINES.forEach(t => ['start', 'three', 'two', 'one', 'offer', 'helped'].forEach(k => { assert.ok(t[k].length > 1, k); t[k].forEach(l => assert.ok(l.length < 95 && !/points/i.test(l), l)); }));
});
test('it is in no list, and the gate asks whether she has been met', () => {
  assert.ok(/<html[^>]* data-secret/.test(fs.readFileSync(path.join(site, 'twistandpurl/index.html'), 'utf8')));
  assert.ok(!fs.existsSync(path.join(site, 'twistandpurl/game.json')));
  assert.ok(/Granny\.met\(\)/.test(fs.readFileSync(path.join(site, 'twistandpurl/js/gate.js'), 'utf8')));
  assert.strictEqual(require('../../shared/badgebook.js').twistandpurl.secret, 'mb.granny', 'its badges give points, but only show for those who have met her');
  ['shared/offline.json', 'shared/moregames.js', 'shared/leaderboard.js', 'shared/strategybook.js', 'games.html', 'planner/data/seed.json'].forEach(f => {
    if (fs.existsSync(path.join(site, f))) assert.ok(!/twistandpurl|Twist & Purl/i.test(fs.readFileSync(path.join(site, f), 'utf8')), f);
  });
});
console.log(passed + ' tests passed');
