/* node sleepwalkinn/tests/rules.test.js */
'use strict';
const assert = require('assert'), R = require('../js/rules.js'), V = require('../js/levels.js'); let n = 0;
function test(name, f) { f(); n++; console.log('ok  ' + name); }
const hotel = o => Object.assign({ w: 6, h: 3, rows: ['######', '######', '######'], walls: [], lifts: [], beds: [[5, 0]], guests: [[0, 0, 1, 0]], props: '' }, o);
const stars = (L, p) => R.result(R.play(L, p || {})).stars;

test('36 hotels and at least 100 of the day, each with an answer that gives three stars', () => {
  assert.strictEqual(V.LEVELS.length, 36); assert.ok(V.DAYS.length >= 100);
  V.LEVELS.concat(V.DAYS).forEach((L, i) => { const props = {}; Object.keys(L.answer).forEach(k => { const q = k.split(','); assert.ok(R.legal(L, props, L.answer[k], +q[0], +q[1]), 'hotel ' + i + ' ' + k); props[k] = L.answer[k]; }); assert.strictEqual(Object.values(props).sort().join(''), L.props); assert.strictEqual(stars(L, props), 3, 'hotel ' + i); });
});
test('no hotel solves itself, and every bed stands on a floor of its own', () => V.LEVELS.concat(V.DAYS).forEach((L, i) => { assert.ok(stars(L) < 3, 'hotel ' + i); assert.strictEqual(new Set(L.beds.map(String)).size, L.beds.length); L.beds.forEach(b => assert.strictEqual(R.at(L, b[0], b[1]), '#')); assert.strictEqual(L.beds.length, L.guests.length); }));
test('new props come one at a time', () => { const first = {}; V.LEVELS.forEach((L, i) => { L.props.split('').forEach(k => { if (first[k] === undefined) first[k] = i + 1; }); if (L.lifts.length && !first.lift) first.lift = i + 1; if (L.rows.join('').includes('r') && !first.door) first.door = i + 1; }); assert.deepStrictEqual(first, { M: 1, L: 2, P: 7, T: 10, U: 13, R: 19, lift: 21, door: 25 }); });
test('a guest walks straight on, turns at a wall and finds the bed', () => { assert.strictEqual(stars(hotel()), 3); assert.strictEqual(stars(hotel({ guests: [[1, 0, -1, 0]] })), 3); });
test('a fall of one floor stirs, two floors wake, a mattress makes it soft', () => {
  const one = hotel({ rows: ['######', '##.###', '######'], guests: [[0, 1, 1, 0]] }), two = hotel({ rows: ['##.###', '##.###', '######'], guests: [[0, 2, 1, 0]] });
  assert.strictEqual(stars(one), 2); assert.strictEqual(stars(one, { '2,0': 'M' }), 3); assert.strictEqual(stars(two), 0); assert.strictEqual(stars(two, { '2,0': 'M' }), 3);
});
test('ladder up, board across, screen round', () => {
  assert.strictEqual(stars(hotel({ beds: [[5, 1]] }), { '3,0': 'L' }), 3); assert.strictEqual(stars(hotel({ rows: ['######', '##.###', '######'], guests: [[0, 1, 1, 0]], beds: [[5, 1]] }), { '2,1': 'P' }), 3);
  assert.strictEqual(stars(hotel({ beds: [[0, 1]], guests: [[1, 1, 1, 0]] }), { '3,1': 'T' }), 3);
});
test('one umbrella carries only the first guest who takes it', () => { const L = hotel({ rows: ['######', '###.##', '######'], guests: [[0, 1, 1, 0], [0, 1, 1, 2]], beds: [[5, 1], [5, 0]] }), N = R.play(L, { '1,1': 'U' }); assert.strictEqual(N.guests[0].stir, 0); assert.strictEqual(N.guests[0].st, 'sleep'); assert.strictEqual(N.guests[1].stir, 1); });
test('a squeaky board stirs, a rug keeps it quiet', () => { const L = hotel({ rows: ['######', '######', '##s###'] }); assert.strictEqual(stars(L), 2); assert.strictEqual(stars(L, { '2,0': 'R' }), 3); });
test('the revolving door lets every other guest through', () => { const L = hotel({ rows: ['######', '######', '###r##'], guests: [[1, 0, 1, 0], [1, 0, 1, 2]], beds: [[5, 0], [0, 0]] }); assert.strictEqual(stars(L), 3); });
test('the lift takes guests to its other floor', () => assert.strictEqual(stars(hotel({ lifts: [[3, 0, 2]], beds: [[5, 2]] })), 3));
test('in the morning everybody who is still walking wakes', () => { const N = R.advance(R.night(hotel({ beds: [[5, 2]] }), {}), R.NIGHT + 1); assert.ok(N.over); assert.strictEqual(N.guests[0].why, 'morning'); assert.strictEqual(R.result(N).stars, 0); });
test('small and large steps in time give the same night', () => { const L = V.LEVELS[29], a = R.play(L, L.answer), b = R.night(L, L.answer); for (let t = 0; t < 60; t += 0.013) R.advance(b, t); R.advance(b, 60); assert.deepStrictEqual(a.guests.map(g => [g.x, g.y, g.st]), b.guests.map(g => [g.x, g.y, g.st])); });
console.log(n + ' tests passed');
