// Headless balance checks for the BIOSTACK sim. Run: node body-sim/tests/sim.test.js
const assert = require('assert');
const S = require('../js/sim.js');

function play(id, tweak, days) {
  const s = S.createState(id, 42);
  if (tweak) tweak(s.protocol);
  for (let i = 0; i < days; i++) S.step(s);
  return s;
}
const tuned = (p) => {
  p.protein = 170; p.sleep = 8.5; p.caffeine = 100;
  for (const k in p.doses) p.doses[k] = 1.1;
  p.plan = ['strength', 'rest', 'strength', 'cardio', 'strength', 'rest', 'rest'];
};

// The default protocol should not win the contracts out of the box.
for (const id of ['recomp', 'cut', 'flu']) {
  const s = play(id, null, 60);
  assert.ok(s.outcome && !s.outcome.win, id + ': default protocol should not win');
}
// A sensible protocol should win each contract.
assert.ok(play('recomp', (p) => { tuned(p); p.carbs = 270; }, 45).outcome.win, 'recomp should be winnable');
assert.ok(play('cut', (p) => { tuned(p); p.carbs = 110; p.fat = 60; p.protein = 190; }, 60).outcome.win, 'cut should be winnable');
assert.ok(play('flu', tuned, 40).outcome.win, 'flu should be winnable');

// Same seed gives the same run (saves replay deterministically).
const a = play('sandbox', null, 30), b = play('sandbox', null, 30);
assert.strictEqual(a.body.lean, b.body.lean);

// All values stay finite and in range, even with an abusive protocol.
const x = play('sandbox', (p) => { p.sleep = 4; p.caffeine = 600; p.volume = 1.5; p.plan.fill('hiit');
  for (const k in p.doses) p.doses[k] = 3; }, 120);
for (const v of [x.energy, x.mood, x.fatigue, x.immune, x.bioScore, x.body.lean, x.body.fat]) assert.ok(Number.isFinite(v));
assert.ok(x.bioScore >= 0 && x.bioScore <= 100);

console.log('sim tests passed');
