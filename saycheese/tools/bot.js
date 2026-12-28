/* How rounds go for players of different skill: node saycheese/tools/bot.js [rounds] [most seconds]
 * know: how often the first guess is right; hand: how far off a cut is (share of the whole); slow: seconds to read and find */
'use strict';
const R = require('../js/rules.js');
const PLAYERS = { new: [0.6, 0.06, 6], easy: [0.75, 0.04, 5], medium: [0.88, 0.025, 4], hard: [0.97, 0.014, 2.8], best: [1, 0.009, 2] };
function round(seed, p, max) {
  const g = R.newGame(seed), r = R.rng(seed * 31 + 7), norm = () => (r() + r() + r() + r() - 2) * 1.7;
  const wait = s => { for (let t = 0; t < s && g.phase !== 'over' && g.phase !== 'result'; t += 0.05) { R.step(g, 0.05); all += 0.05; } };
  let all = 0;
  while (g.phase !== 'over' && all < max) {
    const o = g.order, fast = 0.55 + 0.45 * o.limit / 15;
    wait(p[2] * fast * (0.7 + r() * 0.6));
    if (g.phase === 'pick' && r() > p[0]) { R.pick(g, (o.pick + 1 + Math.floor(r() * 3)) % 4); wait(1.2); }
    if (g.phase === 'pick') R.pick(g, o.pick);
    wait((1 + p[2] * 0.35) * fast);
    if (g.phase === 'cut') { const hard = 1 + 0.35 * o.twists.length; R.cut(g, R.where(o.cut, Math.max(0.01, Math.min(0.99, (o.right ? 1 - o.want / o.whole : o.want / o.whole) + norm() * p[1] * hard)))); }
    if (g.phase === 'hand') { wait(0.35 + p[2] * 0.05); R.deliver(g); }
    if (g.phase === 'result') { all += 1.5; R.next(g); }
    if (g.phase === 'travel') { all += 3; R.go(g); }
  }
  g.all = all; return g;
}
if (require.main === module) {
  const n = +process.argv[2] || 200;
  [75, +process.argv[3] || 1500].forEach(max => Object.keys(PLAYERS).forEach(k => {
    const a = []; for (let i = 1; i <= n; i++) a.push(round(i, PLAYERS[k], max));
    const mid = f => { const l = a.map(f).sort((x, y) => x - y); return [l[n >> 2], l[n >> 1], l[Math.floor(n * 0.9)]].map(Math.round).join(' / '); };
    console.log('max ' + max + ' s, ' + k + ':  secs ' + mid(g => g.all) + '  score ' + mid(g => g.score) + '  customers ' + mid(g => g.n) + '  countries ' + mid(g => g.stamps));
  }));
}
module.exports = round;
