const assert = require('assert');
const R = require('../js/rules.js');

// Every level and a year of dailies: solvable, not pre-solved, 3-openings max.
for (let n = 1; n <= R.LEVEL_COUNT; n++) {
  const p = R.level(n);
  assert.ok(!R.solved(p), 'level ' + n + ' starts unsolved');
  assert.ok(R.solved(p, p.sol), 'level ' + n + ' solution waters all flowers');
  assert.ok(p.sol.every((m) => R.bits(m) >= 1 && R.bits(m) <= 3));
  assert.ok(p.flowers.length >= 1);
  // Applying the par taps solves it.
  const q = { ...p, tiles: p.tiles.slice() };
  let taps = 0;
  q.tiles.forEach((m, i) => { const k = R.tapsTo(m, p.sol[i]); for (let j = 0; j < k; j++) { R.tap(q, i); taps++; } });
  assert.strictEqual(taps, p.par);
  assert.ok(R.solved(q));
  assert.strictEqual(R.starsFor(taps, p.par), 3);
}
const a = R.level(5), b = R.level(5);
assert.deepStrictEqual(a.tiles, b.tiles, 'levels are deterministic');
let d = '2026-01-01';
for (let i = 0; i < 365; i++) { const p = R.daily(d); assert.ok(!R.solved(p) && R.solved(p, p.sol)); d = nextDay(d); }
function nextDay(s) { const t = new Date(s + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + 1); return t.toISOString().slice(0, 10); }

// Stars, wallet, shop.
assert.strictEqual(R.starsFor(10, 10), 3);
assert.strictEqual(R.starsFor(18, 10), 2);
assert.strictEqual(R.starsFor(30, 10), 1);
const st = R.fresh();
assert.ok(!R.buy(st, 'weeds'));
st.best[1] = 3; st.best[2] = 2;
assert.strictEqual(R.unlocked(st), 3);
assert.ok(R.buy(st, 'weeds') && R.buy(st, 'path'));
assert.ok(!R.buy(st, 'weeds'), 'cannot buy twice');
assert.strictEqual(R.wallet(st), 0);
assert.ok(R.RESTORE.reduce((s, r) => s + r.cost, 0) <= R.LEVEL_COUNT * 3);

// Daily streak.
assert.strictEqual(R.finishDaily(st, '2026-12-15', 3), 3);
assert.strictEqual(R.finishDaily(st, '2026-12-15', 3), 0, 'once a day');
R.finishDaily(st, '2026-12-16', 2);
R.finishDaily(st, '2026-12-17', 1); // streak 3 -> +1 bonus
assert.strictEqual(st.daily.streak, 3);
assert.strictEqual(st.dew, 3 + 2 + 2);
assert.ok(R.streakAlive(st, '2026-12-18') && R.streakAlive(st, '2026-12-19') && !R.streakAlive(st, '2026-12-20'));
R.finishDaily(st, '2026-12-20', 3);
assert.strictEqual(st.daily.streak, 1);
assert.strictEqual(st.daily.bestStreak, 3);
// Grace day: one missed day a week is forgiven.
assert.ok(R.graceOk('2026-12-31', '', '2027-01-02'), 'one missed day');
assert.ok(!R.graceOk('2026-12-31', '', '2027-01-03'), 'two missed days');
assert.ok(!R.graceOk('2026-12-31', '2026-12-28', '2027-01-02'), 'grace used this week');
assert.ok(R.graceOk('2026-12-31', '2026-12-26', '2027-01-02'), 'a week later it is back');
console.log('trickle rules: all tests passed');
