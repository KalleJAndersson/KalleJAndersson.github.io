/* Balance sim: node sandcastle/tools/sim.js
 * Plays a few castles through a whole tide on several days and prints how many towers survive. */
'use strict';
var R = require('../js/rules.js');

function runDay(st) { var n = 0; while (st.phase !== 'done' && n < 400 * 30) { R.step(st); n++; } return R.results(st); }

/* a careful builder: tower on damp sand at natural height b, wall + moat in front of it */
function build(st, b, opts) {
  var y = R.rowForHeight(b) + 0.5, cx = 48;
  st.sand = 99;
  if (opts.moat) for (var x = cx - 9; x <= cx + 9; x += 0.5) R.applyDig(st, x, y + 8, 0.4);
  if (opts.wall) {
    for (var pass = 0; pass < opts.wall; pass++) for (var x2 = cx - 8; x2 <= cx + 8; x2 += 0.5) { R.applyBuild(st, x2, y + 4, 0.15); R.applyBuild(st, x2, y + 5.5, 0.15); }
    // side walls
    for (var p2 = 0; p2 < opts.wall; p2++) for (var yy = y - 2; yy <= y + 4; yy += 0.5) { R.applyBuild(st, cx - 7, yy, 0.12); R.applyBuild(st, cx + 7, yy, 0.12); }
  }
  if (opts.pat) for (var p = 0; p < 3; p++) for (var x3 = cx - 8; x3 <= cx + 8; x3 += 0.5) { R.applyPat(st, x3, y + 4, 0.2); R.applyPat(st, x3, y + 5.5, 0.2); }
  st.sand = 99;
  var r = R.placeTower(st, cx, y);
  if (!r.ok) throw new Error('tower ' + r.reason);
  R.startTide(st);
}

var cases = [
  ['bare tower b=0.8', 0.8, {}],
  ['bare tower b=1.0', 1.0, {}],
  ['bare tower b=1.2', 1.2, {}],
  ['wall b=0.9', 0.9, { wall: 2 }],
  ['wall+pat b=0.9', 0.9, { wall: 2, pat: 1 }],
  ['wall+pat+moat b=0.9', 0.9, { wall: 2, pat: 1, moat: 1 }],
  ['wall+pat+moat b=0.75', 0.75, { wall: 3, pat: 1, moat: 1 }],
];
var days = [1, 3, 5, 7];
var t0 = Date.now();
cases.forEach(function (c) {
  var line = c[0].padEnd(24);
  days.forEach(function (d) {
    var st = R.createBeach({ day: d, seed: 1234 });
    build(st, c[1], c[2]);
    var res = runDay(st);
    var tw = st.towers[0];
    line += ' d' + d + ':' + (res.standing ? 'ok ' : '-- ') + (tw.now / tw.init).toFixed(2);
  });
  console.log(line);
});
console.log('ms', Date.now() - t0);
