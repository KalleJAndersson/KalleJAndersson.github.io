/*
 * Level map balance bot. Run: node jamjar/tools/map-sim.js [runs]
 *
 * A careful packer that also minds the side puzzles: feeds the bee, fills
 * Grandma's order and keeps snail cells uncovered. Each drop takes 3 s of
 * lid time. Prints pass rate, average stars and fill for every map level.
 */
'use strict';
var JJ = require('../js/rules.js');
var DROP_SECONDS = 3;

function snailCols(jar) {
  var out = {};
  for (var y = 0; y < jar.h; y++) for (var x = 0; x < jar.w; x++) if (jar.grid[y][x] && jar.grid[y][x].snail) out[x] = y;
  return out;
}

function score(jar) {
  var b = JJ.bubbles(jar).length, top = jar.h;
  for (var y = 0; y < jar.h && top === jar.h; y++) {
    for (var x = 0; x < jar.w; x++) { var c = jar.grid[y][x]; if (c && c !== -1) { top = y; break; } }
  }
  return b * 10 + (jar.h - top);
}

function pick(s) {
  var best = null, bestScore = Infinity, sn = snailCols(s.jar);
  s.tray.forEach(function (p, slot) {
    for (var r = 0; r < 4; r++) {
      var q = { type: p.type, rot: r };
      for (var c = 0; c < s.jar.w; c++) {
        var d = JJ.dropAt(s.jar, q, c);
        if (!d.ok) continue;
        var g = s.jar.grid.map(function (row) { return row.slice(); });
        d.cells.forEach(function (k) { g[k[1]][k[0]] = { type: 'x' }; });
        var j = Object.assign({}, s.jar, { grid: g });
        JJ.freeSnails(j);
        var sc = score(j) - d.cells.length * 0.5;
        d.cells.forEach(function (k) { if (sn[k[0]] != null && k[1] < sn[k[0]]) sc += 25; }); // covers a snail
        if (s.bee && p.type === s.bee.wants) sc -= 30;
        if (s.order && s.order.got < s.order.n && p.type === s.order.type) sc -= 12;
        if (sc < bestScore) { bestScore = sc; best = { slot: slot, rot: r, col: c }; }
      }
    }
  });
  return best;
}

function playLevel(n, seed) {
  var s = JJ.newLevel(n, seed);
  for (;;) {
    if (JJ.tick(s, DROP_SECONDS)) break;
    var m = pick(s);
    if (!m) break;
    s.tray[m.slot].rot = m.rot;
    var d = JJ.place(s, m.slot, m.col);
    if (!d.ok) throw new Error('illegal move');
    if (d.full || d.stuck) break;
  }
  return JJ.seal(s);
}

function run(runs) {
  return JJ.MAP.map(function (lv, i) {
    var pass = 0, stars = 0, fill = 0;
    for (var r = 0; r < runs; r++) {
      var res = playLevel(i + 1, 5000 + r);
      pass += res.passed ? 1 : 0; stars += res.stars; fill += res.fill;
    }
    return { level: i + 1, pass: pass / runs, stars: stars / runs, fill: fill / runs };
  });
}

if (require.main === module) {
  var runs = +process.argv[2] || 100;
  run(runs).forEach(function (r) {
    var lv = JJ.MAP[r.level - 1];
    console.log(('  ' + r.level).slice(-2) + ' ' + (lv.jar + '        ').slice(0, 8) + ' goal ' + Math.round(lv.goal * 100) + '%  pass ' +
      Math.round(r.pass * 100) + '%  stars ' + r.stars.toFixed(2) + '  fill ' + Math.round(r.fill * 100) + '%' +
      (lv.bees ? '  bees ' + lv.bees.length : '') + (lv.snails ? '  snails ' + lv.snails : '') + (lv.order ? '  order ' + lv.order.n + ' ' + lv.order.type : ''));
  });
}
module.exports = { run: run, playLevel: playLevel };
