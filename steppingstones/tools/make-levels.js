/* node steppingstones/tools/make-levels.js  writes js/levels.js.
 * Picks random rivers whose target has only a few answers, none of them the
 * straight walk across, so you have to plan the sum. */
'use strict';
var fs = require('fs'), path = require('path');
var R = require('../js/rules.js');
var a = 20261222;
function rnd() { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
function int(lo, hi) { return lo + Math.floor(rnd() * (hi - lo + 1)); }

// [levels, width, height, biggest number, holes, minus stones, x2 stones, flies, extra hops, most answers]
var TIERS = [
  [2, 3, 2, 4, 0, 0, 0, 0, 0, 2],
  [3, 3, 3, 5, 0, 0, 0, 0, 1, 3],
  [5, 3, 4, 7, 1, 0, 0, 0, 2, 2],
  [5, 4, 4, 9, 2, 0, 0, 0, 2, 2],
  [5, 4, 4, 9, 1, 3, 0, 0, 2, 2],
  [5, 4, 4, 9, 1, 1, 2, 0, 2, 2],
  [5, 4, 5, 9, 3, 2, 2, 1, 3, 2]
];
// Only in expert mode, where you cannot go back: one single answer, and more flies.
var EXTRA = [
  [3, 4, 5, 9, 3, 3, 2, 2, 4, 1],
  [3, 5, 5, 9, 6, 3, 3, 2, 4, 1]
];
function make(t) {
  var w = t[1], h = t[2], n = w * h;
  for (;;) {
    var cells = [], i, spots = [];
    for (i = 0; i < n; i++) { cells.push(String(int(1, t[3]))); spots.push(i); }
    spots.sort(function () { return rnd() - .5; });
    for (i = 0; i < t[4]; i++) cells[spots.pop()] = '.';
    for (i = 0; i < t[5]; i++) cells[spots.pop()] = '-' + int(1, 6);
    for (i = 0; i < t[6]; i++) cells[spots.pop()] = 'x2';
    for (i = 0; i < t[7]; i++) cells[spots.pop()] += '*';
    var rows = [];
    for (i = 0; i < h; i++) rows.push(cells.slice(i * w, i * w + w));
    var g = R.parse({ rows: rows, target: 0 }), by = {};
    R.eachPath(g, function (p) {
      if (R.flies(g, p) < g.flies) return;
      var s = R.total(g, p), e = by[s] = by[s] || { n: 0, min: 99 };
      e.n++; e.min = Math.min(e.min, p.length);
    });
    var ok = Object.keys(by).filter(function (s) {
      return +s > 0 && +s < 80 && by[s].n <= t[9] && by[s].min >= h + t[8] && by[s].min <= h + t[8] + 3;
    });
    if (ok.length) return { target: +ok[int(0, ok.length - 1)], rows: rows };
  }
}
function all(tiers) { var out = []; tiers.forEach(function (t) { for (var i = 0; i < t[0]; i++) out.push(make(t)); }); return out; }
var levels = all(TIERS), extra = all(EXTRA);
function text(list) { return list.map(function (l) { return '  ' + JSON.stringify(l).replace(/"/g, "'").replace("'target'", 'target').replace("'rows'", 'rows'); }).join(',\n'); }
fs.writeFileSync(path.join(__dirname, '../js/levels.js'),
  '/* Made by tools/make-levels.js. See rules.js for what the stones mean. */\nvar LEVELS = [\n' + text(levels) +
  '\n];\n// Only in expert mode, numbered on from LEVELS.\nvar EXTRA_LEVELS = [\n' + text(extra) +
  '\n];\nif (typeof module !== \'undefined\') { module.exports = LEVELS; LEVELS.EXTRA = EXTRA_LEVELS; }\n');
console.log(levels.length + ' levels and ' + extra.length + ' extra');
