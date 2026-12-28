// Makes js/levels.js: node twistandpurl/tools/make-levels.js
// Every level: many random boards from Rules.make, and the one that comes closest to the wanted number of cheapest ways.
// Few ways = hard to find. The boards are drawn from fixed seeds, so the same table gives the same levels.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), W = require('worker_threads'), R = require('../js/rules.js');
// n strands, rows, [fewest, most crossings], ways wanted, then what is in the way.
const T = [
  // scarves: only crossings
  [3, 2, [1, 1], 1], [3, 3, [2, 2], 2], [4, 3, [2, 3], 2], [4, 4, [3, 4], 4], [5, 4, [4, 5], 5], [5, 5, [6, 7], 6],
  // mittens: buttons
  [4, 4, [2, 3], 3, { buttons: 1 }], [4, 4, [3, 4], 2, { buttons: 1 }], [5, 5, [4, 5], 4, { buttons: 1 }], [5, 5, [5, 6], 3, { buttons: 2 }], [5, 6, [6, 7], 4, { buttons: 2 }], [6, 6, [7, 8], 4, { buttons: 2 }],
  // hats: moth holes
  [4, 4, [3, 4], 2, { holes: 2 }], [5, 5, [4, 5], 3, { holes: 3 }], [5, 5, [5, 6], 2, { holes: 4 }], [5, 6, [6, 7], 3, { holes: 4, buttons: 1 }], [6, 6, [7, 8], 3, { holes: 5, buttons: 1 }], [6, 7, [8, 9], 3, { holes: 6, buttons: 2 }],
  // socks: what Grandma has pinned
  [4, 4, [2, 3], 2, { pins: 1 }], [5, 5, [4, 5], 3, { pins: 2 }], [5, 5, [5, 6], 2, { pins: 2, holes: 2 }], [5, 6, [6, 7], 2, { pins: 2, buttons: 2 }], [6, 6, [7, 8], 3, { pins: 3, buttons: 1 }], [6, 7, [8, 9], 2, { pins: 3, buttons: 2, holes: 2 }],
  // jumpers: paint
  [4, 4, [2, 3], 2, { dyes: 1 }], [4, 5, [3, 4], 2, { dyes: 1, holes: 2 }], [5, 5, [4, 5], 2, { dyes: 1, buttons: 1 }], [5, 6, [6, 7], 2, { dyes: 2, holes: 2 }], [6, 6, [7, 8], 2, { dyes: 2, pins: 2 }], [6, 7, [8, 9], 2, { dyes: 2, buttons: 2, holes: 2 }],
  // blankets: everything
  [5, 6, [6, 7], 1, { holes: 3, pins: 1, buttons: 2 }], [6, 6, [7, 8], 1, { holes: 3, pins: 2, dyes: 1 }], [6, 7, [8, 9], 1, { buttons: 3, holes: 3 }], [6, 7, [9, 10], 1, { pins: 3, dyes: 2, buttons: 1 }], [6, 8, [10, 11], 1, { buttons: 3, holes: 4, pins: 1 }], [6, 8, [10, 12], 1, { buttons: 2, holes: 4, pins: 2, dyes: 2 }],
  // expert
  [6, 8, [10, 12], 1, { buttons: 3, holes: 6 }], [6, 8, [8, 12], 1, { dyes: 3, pins: 2, holes: 3 }], [7, 7, [10, 12], 1, { buttons: 3, holes: 5 }], [7, 8, [11, 13], 1, { buttons: 3, pins: 3 }], [7, 8, [10, 14], 1, { dyes: 3, buttons: 2, holes: 4 }], [7, 8, [11, 15], 1, { buttons: 3, holes: 5, pins: 2, dyes: 2 }]
];
function level(i) {
  const [n, rows, moves, ways, more] = T[i];
  let best = null, score = 1e9;
  const o = Object.assign({ n, rows, moves }, more), tries = n > 6 ? 60 : n > 5 ? 160 : 400;
  for (let k = 0; k < tries; k++) {
    const m = R.make(o, R.rng(i * 100003 + k * 31 + 5));
    if (!m || m.board.par < moves[0] || m.board.par > moves[1]) continue;
    // Each pompom that hangs right under its colour from the start makes it duller.
    const still = R.run(m.board, {}).ends.filter(Boolean).length;
    const s = Math.abs(Math.log(m.ways / ways)) + still * 0.25 + (moves[1] - m.board.par) * 0.2;
    if (s < score) { score = s; best = m; }
  }
  if (!best) throw new Error('level ' + (i + 1) + ': no board, ask for less');
  return best;
}
if (!W.isMainThread) {
  W.parentPort.on('message', i => W.parentPort.postMessage([i, level(i)]));
} else {
  const out = [], todo = T.map((t, i) => i).reverse(), crew = os.cpus().map(() => new W.Worker(__filename));   // the heavy ones first
  crew.forEach(w => {
    const more = () => { if (todo.length) w.postMessage(todo.shift()); else w.terminate(); };
    w.on('message', ([i, m]) => { out[i] = m; if (out.filter(Boolean).length === T.length) save(out); more(); });
    w.on('error', e => { throw e; });
    more();
  });
}
function save(out) {
  out.forEach((m, i) => console.log(i + 1, 'par', m.board.par, 'ways', m.ways));
  fs.writeFileSync(path.join(__dirname, '../js/levels.js'), '/* Made by tools/make-levels.js: 36 levels and 6 expert ones. What the fields mean: js/rules.js */\n(function (root) {\n  var L = [\n' +
  out.map(m => '    ' + JSON.stringify(m.board)).join(',\n') + '\n  ];\n  if (typeof module !== \'undefined\' && module.exports) module.exports = L; else root.LEVELS = L;\n})(this);\n');
}
