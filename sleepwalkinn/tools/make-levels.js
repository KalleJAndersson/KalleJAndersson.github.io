/* Makes the hotels in js/levels.js:  node sleepwalkinn/tools/make-levels.js > sleepwalkinn/js/levels.js   (about two minutes)
 * It looks for as long as it is given, so a new run gives other hotels: never replace hotels that people have stars in, only add new ones.
 * Every hotel is solved in all ways there are. Kept: hotels where all props are needed and the lift, the door or
 * the squeaky boards matter. Within a wing they are sorted by how hard a right answer is to come across. */
'use strict';
const R = require('../js/rules.js');
const { fork } = require('child_process');

// want: how hard, as the natural logarithm of (tries / right answers)
const n = (guests, w, h, props, count, want, more) => Object.assign({ guests, w, h, props, count, want, holes: 0.2, walls: 0.07, long: 3 }, more);
const LEVELS = [
  n(1, 5, 3, 'M', 1, 1, { must: 'M' }), n(1, 5, 3, 'L', 1, 1, { must: 'L' }), n(1, 5, 4, 'LM', 2, 2, { must: 'LM' }), n(2, 5, 4, 'LM', 2, 2.4, { must: 'LM' }), n(2, 5, 4, 'LM', 3, 3, { must: 'LM' }), n(2, 6, 4, 'LM', 3, 3.5, { must: 'LM' }),
  n(1, 5, 4, 'LP', 2, 2.2, { must: 'P' }), n(2, 6, 4, 'LMP', 2, 2.8, { must: 'P' }), n(2, 6, 4, 'LMP', 3, 3.5, { must: 'P' }), n(1, 5, 4, 'LT', 2, 2.4, { must: 'T' }), n(2, 6, 4, 'LMPT', 3, 3.8, { must: 'T' }), n(3, 6, 5, 'LMPT', 3, 4.4, { must: 'TP' }),
  n(2, 5, 4, 'LMU', 2, 2.8, { must: 'U' }), n(2, 6, 4, 'LMU', 3, 3.6, { must: 'U' }), n(3, 6, 4, 'LMPU', 3, 4.2, { must: 'U' }), n(3, 6, 5, 'LMTU', 3, 4.6, { must: 'UT' }), n(3, 6, 5, 'LMPTU', 3, 5, { must: 'U' }), n(3, 6, 5, 'LMPTU', 4, 5.4, { must: 'U' }),
  n(2, 6, 4, 'LMR', 2, 3, { must: 'R', squeaks: 2 }), n(2, 6, 4, 'LMPR', 3, 3.9, { must: 'R', squeaks: 3 }), n(3, 6, 4, 'LMT', 3, 4.3, { lifts: 1 }), n(3, 6, 5, 'LMPT', 3, 4.8, { must: 'R', squeaks: 2, lifts: 1 }), n(3, 6, 5, 'LMTU', 3, 5.2, { lifts: 2 }), n(4, 6, 5, 'LMPT', 4, 5.6, { must: 'R', squeaks: 2, lifts: 1 }),
  n(2, 6, 4, 'LMT', 2, 3.4, { doors: 1 }), n(3, 6, 5, 'LMPT', 3, 4.8, { doors: 1 }), n(3, 6, 5, 'LMPTU', 3, 5.3, { doors: 1, lifts: 1 }), n(4, 6, 5, 'LMPTU', 3, 5.6, { doors: 1 }), n(4, 6, 5, 'LMPT', 4, 6, { doors: 1, lifts: 1 }), n(4, 6, 6, 'LMPTU', 4, 6.4, { doors: 1, must: 'R', squeaks: 2 }),
  // expert
  n(4, 7, 5, 'LMPT', 4, 6.4, { lifts: 1 }), n(4, 7, 5, 'LMPTU', 4, 6.8, { doors: 1, must: 'U' }), n(4, 7, 6, 'LMPT', 4, 7, { must: 'R', squeaks: 3, lifts: 1 }), n(4, 7, 6, 'LMPTU', 4, 7.4, { doors: 2 }), n(5, 7, 6, 'LMPTU', 4, 7.7, { doors: 1, lifts: 1 }), n(5, 7, 6, 'LMPT', 5, 8.2, { doors: 1, lifts: 1, must: 'R', squeaks: 2 })
];
const DAYS = 90, SECS = 110;
const day = i => [n(3, 6, 5, 'LMPT', 3, 4.6, { lifts: 1 }), n(3, 6, 5, 'LMPTU', 3, 4.8, { must: 'U' }), n(3, 6, 5, 'LMPT', 3, 4.8, { must: 'R', squeaks: 2 }), n(3, 6, 5, 'LMPTU', 3, 4.8, { doors: 1 })][i % 4];

function good(o, L) {
  if (o.guests > 1 && new Set(L.props).size < Math.min(o.count > 3 ? 3 : 2, new Set(o.props).size)) return null;
  const s = R.solve(L, 12000); if (!s.full || s.least < o.count) return null;
  const N = R.play(L, L.answer), did = e => N.ev.some(v => v.e === e);
  if (o.lifts && !did('lift') || o.doors && !N.ev.some(v => v.e === 'door' && v.n > 1) || (o.must || '').includes('U') && !did('float')) return null;
  return Math.log(s.tries / s.found.length);
}
if (process.argv[2] === 'work') {
  const part = +process.argv[3], of = +process.argv[4], jobs = [];
  LEVELS.forEach((o, i) => jobs.push({ o, id: 'L' + i, weight: i < 14 ? 0.6 : i < 24 ? 2 : 7 })); for (let i = 0; i < DAYS; i++) jobs.push({ o: day(i), id: 'D' + i, weight: 0.35 });
  const mine = jobs.filter((j, i) => i % of === part), all = mine.reduce((a, j) => a + j.weight, 0);
  for (const j of mine) {
    const rand = R.rng(j.id.charCodeAt(0) * 9973 + +j.id.slice(1) * 131 + 11), end = Date.now() + SECS * 1000 * j.weight / all; let best = null, off = 99, hard = 0, kept = 0;
    while (Date.now() < end || !best && Date.now() < end + 60000) { const L = R.make(j.o, rand); if (!L) continue; const h = good(j.o, L); if (h === null) continue; kept++; if (Math.abs(h - j.o.want) < off) { off = Math.abs(h - j.o.want); best = L; hard = h; if (off < 0.05) break; } }
    process.send({ id: j.id, L: best, hard, kept });
  }
  process.exit(0);
} else {
  const out = {}, of = Math.max(2, require('os').cpus().length); let left = of;
  for (let i = 0; i < of; i++) fork(__filename, ['work', i, of]).on('message', m => { out[m.id] = m; if (m.id[0] === 'L') console.error(m.id, m.L ? m.L.props + ' ' + m.hard.toFixed(2) + ' of ' + m.kept : 'NOTHING'); }).on('exit', () => {
    if (--left) return;
    // expert hotels from the easiest to the hardest
    const X = [30, 31, 32, 33, 34, 35], sorted = X.map(i => out['L' + i]).sort((a, b) => a.hard - b.hard); X.forEach((i, k) => { out['L' + i] = sorted[k]; });
    const list = (c, k) => Array.from({ length: k }, (x, i) => '  ' + JSON.stringify(out[c + i].L).replace(/"(\w+)":/g, '$1:')).join(',\n');
    console.log('/* Made by tools/make-levels.js. Do not change by hand. */\n(function (root) {\nvar LEVELS = [\n' + list('L', LEVELS.length) + '\n], DAYS = [\n' + list('D', DAYS) + '\n];\nvar api = { LEVELS: LEVELS, DAYS: DAYS };\nif (typeof module !== \'undefined\' && module.exports) module.exports = api; else root.Levels = api;\n})(typeof self !== \'undefined\' ? self : this);');
  });
}
