/*
 * Balance bot. Run: node jamjar/tools/sim.js [runs]
 *
 * Plays jars with a simple greedy packer (fewest new bubbles, then lowest
 * stack) and a sloppy packer (random legal drops), ignoring the shop.
 * Prints the average fill and pass rate per fair jar, and how many drops
 * each jar took, so the lid timer can be checked against ~3 s per drop.
 */
'use strict';
var JJ = require('../js/rules.js');

function score(jar) {
  var b = JJ.bubbles(jar).length, top = jar.h;
  for (var y = 0; y < jar.h && top === jar.h; y++) {
    for (var x = 0; x < jar.w; x++) { var c = jar.grid[y][x]; if (c && c !== -1) { top = y; break; } }
  }
  return b * 10 + (jar.h - top);
}

function clone(jar) {
  return Object.assign({}, jar, { grid: jar.grid.map(function (r) { return r.slice(); }) });
}

function moves(s) {
  var out = [];
  s.tray.forEach(function (p, slot) {
    for (var r = 0; r < 4; r++) {
      var q = { type: p.type, rot: r };
      for (var c = 0; c < s.jar.w; c++) {
        var d = JJ.dropAt(s.jar, q, c);
        if (d.ok) out.push({ slot: slot, rot: r, col: c, cells: d.cells });
      }
    }
  });
  return out;
}

function greedyPick(s) {
  var best = null, bestScore = Infinity;
  moves(s).forEach(function (m) {
    var j = clone(s.jar);
    m.cells.forEach(function (c) { j.grid[c[1]][c[0]] = { type: 'x' }; });
    var sc = score(j) - m.cells.length * 0.5;
    if (sc < bestScore) { bestScore = sc; best = m; }
  });
  return best;
}

function sloppyPick(s) {
  var m = moves(s);
  return m.length ? m[s.rng.int(m.length)] : null;
}

function playJar(s, pick) {
  var drops = 0;
  for (;;) {
    var m = pick(s);
    if (!m) break;
    s.tray[m.slot].rot = m.rot;
    var d = JJ.place(s, m.slot, m.col);
    if (!d.ok) throw new Error('bot made an illegal move');
    drops++;
    if (d.full || d.stuck) break;
  }
  return drops;
}

function run(pickName, pick, runs) {
  var rows = [];
  for (var i = 0; i < JJ.FAIR_JARS; i++) rows.push({ fill: 0, pass: 0, drops: 0, time: 0, n: 0 });
  for (var r = 0; r < runs; r++) {
    var s = JJ.newRun(1000 + r);
    s.hearts = 99;
    for (var j = 0; j < JJ.FAIR_JARS; j++) {
      if (j === 0) JJ.startJar(s); else JJ.nextJar(s);
      var drops = playJar(s, pick);
      var t = s.timeMax;
      var res = JJ.seal(s);
      var row = rows[j];
      row.fill += res.fill; row.pass += res.passed ? 1 : 0; row.drops += drops; row.time += t; row.n++;
    }
  }
  console.log('\n' + pickName + ' packer, ' + runs + ' runs');
  console.log('jar  kind      goal  fill  pass  drops  lid(s)  s/drop');
  rows.forEach(function (row, i) {
    var L = JJ.LEVELS[i];
    console.log(
      String(i + 1).padStart(3) + '  ' + L.jar.padEnd(8) + '  ' + (L.goal * 100).toFixed(0) + '%  ' +
      (row.fill / row.n * 100).toFixed(0).padStart(3) + '%  ' + (row.pass / row.n * 100).toFixed(0).padStart(3) + '%  ' +
      (row.drops / row.n).toFixed(1).padStart(5) + '  ' + (row.time / row.n).toFixed(0).padStart(6) + '  ' +
      (row.time / row.drops).toFixed(1).padStart(6));
  });
}

if (require.main === module) {
  var runs = +process.argv[2] || 200;
  run('Greedy', greedyPick, runs);
  run('Sloppy', sloppyPick, runs);
}

module.exports = { greedyPick: greedyPick, sloppyPick: sloppyPick, playJar: playJar };
