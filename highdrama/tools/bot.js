/* node highdrama/tools/bot.js [rounds]   plays with three computer players and prints what they reach */
'use strict';
const R = require('../js/rules.js'), pilot = require('../js/pilot.js');
function play(seed, skill, secs) { const g = R.newGame(seed), rand = R.rng(seed + 77); const why = {}; while (!g.over && g.t < (secs || 900)) { pilot(g, R.STEP, skill, rand); R.step(g, R.STEP); g.events.splice(0).forEach(e => { if (e.type === 'ouch') why[e.why] = (why[e.why] || 0) + 1; }); } return { g, why }; }
module.exports = play;
if (require.main === module) {
  const n = +process.argv[2] || 24;
  for (const k of ['EASY', 'GOOD', 'HARD']) {
    const all = [], at75 = [], why = {}; for (let s = 1; s <= n; s++) { const p = play(s, pilot[k]); all.push(p.g); for (const w in p.why) why[w] = (why[w] || 0) + p.why[w]; at75.push(play(s, pilot[k], 75).g.score); }
    const mid = f => all.map(f).sort((a, b) => a - b)[n >> 1]; at75.sort((a, b) => a - b);
    console.log(k, 'score', mid(g => g.score), 'top', Math.max(...all.map(g => g.score)), 'height', mid(g => g.high), 'secs', Math.round(mid(g => g.t)), 'caught', mid(g => g.caught), 'after 75 s', at75[n >> 1], JSON.stringify(why));
  }
}
