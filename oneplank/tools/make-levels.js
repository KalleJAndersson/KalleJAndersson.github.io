/* Builds js/levels.js. Run: node oneplank/tools/make-levels.js
   The first three bridges are hand-made lessons, the rest come from the generator
   with fixed seeds, so the levels never change unless this script is run again. */
'use strict';
var fs = require('fs'), path = require('path');
var R = require('../js/rules.js');

// a hand-made map: gap width w, stumps { column: top row }
function map(w, depth, stumps, minCols) {
  var C = Math.max(minCols || 8, w + 4), road = 3, H = road + 1 + depth;
  var a = Math.floor((C - w) / 2), nl = a - 1, nr = a + w, out = [];
  for (var y = 0; y < H; y++) {
    var row = '';
    for (var x = 0; x < C; x++) {
      var ch = ' ';
      if (y === road - 1 && x === 0) ch = 'S';
      else if (y === road - 1 && x === C - 1) ch = 'G';
      else if (y >= road) {
        if (x < nl || x > nr) ch = '#';
        else if (x === nl || x === nr) ch = y === road ? '.' : '#';
        else if (stumps[x - a] !== undefined && y >= road + stumps[x - a]) ch = '#';
        else ch = y === H - 1 ? '~' : '.';
      }
      row += ch;
    }
    out.push(row);
  }
  return { map: out, nl: nl, a: a };
}

var levels = [];
// 1: one plank, notch to notch
(function () {
  var m = map(2, 5, {});
  levels.push({ id: 'b1', name: 'First Plank', map: m.map, bag: ['p4'], sol: [{ shape: 'p4', rot: 0, x: m.nl, y: 3 }] });
})();
// 2: two planks need two posts: turn a plank to stand it up
(function () {
  var m = map(4, 5, { 1: 3, 2: 3 });
  var a = m.a;
  levels.push({ id: 'b2', name: 'Stand It Up', map: m.map, bag: ['p3', 'p3', 'p2', 'p2'], sol: [
    { shape: 'p3', rot: 0, x: m.nl, y: 3 }, { shape: 'p3', rot: 0, x: m.nl + 3, y: 3 },
    { shape: 'p2', rot: 1, x: a + 1, y: 4 }, { shape: 'p2', rot: 1, x: a + 2, y: 4 }] });
})();
// 3: the road needs only one plank, but the bag has two: use every piece
(function () {
  var m = map(3, 6, { 1: 4 });
  levels.push({ id: 'b3', name: 'Every Plank Counts', map: m.map, bag: ['p5', 'p3'], sol: [
    { shape: 'p5', rot: 0, x: m.nl, y: 3 }, { shape: 'p3', rot: 1, x: m.a + 1, y: 4 }] });
})();

var CHAPTERS = [
  { id: 'brook', name: 'The Brook', badge: 'brook', icon: '🌿', from: 4, specs: [
    { w: 3, depth: 5, stumps: [1, 1], maxH: 3, maxLen: 5, pieces: [2, 3] },
    { w: 4, depth: 5, stumps: [1, 2], maxH: 3, maxLen: 5, pieces: [4, 5] },
    { w: 4, depth: 6, stumps: [2, 2], maxH: 4, maxLen: 5, pieces: [4, 5] },
    { w: 5, depth: 6, stumps: [2, 2], maxH: 4, maxLen: 5, pieces: [4, 6] },
    { w: 5, depth: 6, stumps: [2, 3], maxH: 4, maxLen: 5, pieces: [5, 7] }] },
  { id: 'crates', name: 'Crate Canyon', badge: 'crates', icon: '📦', specs: [
    { w: 4, depth: 5, stumps: [1, 2], maxH: 3, maxLen: 4, crate: true, pieces: [4, 5] },
    { w: 4, depth: 6, stumps: [2, 2], maxH: 4, maxLen: 4, crate: true, box: true, even: true, pieces: [4, 6] },
    { w: 5, depth: 6, stumps: [2, 2], maxH: 4, maxLen: 5, crate: true, box: true, even: true, pieces: [5, 7] },
    { w: 5, depth: 6, stumps: [2, 3], maxH: 4, maxLen: 5, crate: true, pieces: [6, 8] },
    { w: 5, depth: 7, stumps: [2, 3], maxH: 5, maxLen: 5, crate: true, box: true, even: true, pieces: [6, 8] },
    { w: 6, depth: 7, stumps: [3, 3], maxH: 5, maxLen: 5, crate: true, box: true, even: true, pieces: [7, 9] },
    { w: 6, depth: 7, stumps: [3, 4], maxH: 5, maxLen: 4, crate: true, box: true, even: true, pieces: [8, 10] },
    { w: 6, depth: 7, stumps: [3, 4], maxH: 5, maxLen: 5, crate: true, box: true, even: true, pieces: [9, 11] }] },
  { id: 'gorge', name: 'Shelf Gorge', badge: 'gorge', icon: '🏔️', specs: [
    { w: 5, depth: 6, stumps: [1, 2], maxH: 4, maxLen: 5, shelf: true, crate: true, pieces: [5, 7] },
    { w: 5, depth: 7, stumps: [2, 2], maxH: 5, maxLen: 5, shelf: true, crate: true, pieces: [6, 8] },
    { w: 6, depth: 7, stumps: [2, 3], maxH: 5, maxLen: 5, shelf: true, crate: true, pieces: [7, 9] },
    { w: 6, depth: 7, stumps: [2, 3], maxH: 5, maxLen: 5, shelf: true, crate: true, box: true, even: true, pieces: [8, 10] },
    { w: 6, depth: 7, stumps: [3, 3], maxH: 5, maxLen: 5, shelf: true, crate: true, box: true, even: true, pieces: [9, 11] },
    { w: 6, depth: 7, stumps: [3, 4], maxH: 5, maxLen: 5, shelf: true, crate: true, box: true, even: true, pieces: [10, 12] },
    { w: 6, depth: 7, stumps: [3, 4], maxH: 5, maxLen: 4, shelf: true, crate: true, box: true, even: true, pieces: [10, 13] },
    { w: 6, depth: 7, stumps: [4, 4], maxH: 5, maxLen: 5, shelf: true, crate: true, box: true, even: true, pieces: [11, 14] }] },
  // 25 Dec 2026: wider and deeper gaps, more pieces
  { id: 'storm', name: 'Storm Cliffs', badge: 'storm', icon: '⛈️', specs: [
    { w: 6, depth: 8, stumps: [3, 4], maxH: 6, maxLen: 5, shelf: true, crate: true, box: true, even: true, pieces: [11, 13] },
    { w: 6, depth: 8, stumps: [4, 4], maxH: 6, maxLen: 5, shelf: true, crate: true, box: true, even: true, pieces: [12, 14] },
    { w: 7, depth: 7, stumps: [3, 4], maxH: 5, maxLen: 5, shelf: true, crate: true, box: true, even: true, pieces: [11, 13] },
    { w: 7, depth: 7, stumps: [3, 4], maxH: 5, maxLen: 5, shelf: true, crate: true, box: true, even: true, pieces: [12, 14] },
    { w: 7, depth: 7, stumps: [4, 4], maxH: 5, maxLen: 4, shelf: true, crate: true, box: true, even: true, pieces: [12, 15] },
    { w: 7, depth: 8, stumps: [3, 4], maxH: 6, maxLen: 5, shelf: true, crate: true, box: true, even: true, pieces: [13, 15] },
    { w: 7, depth: 8, stumps: [4, 4], maxH: 6, maxLen: 5, shelf: true, crate: true, box: true, even: true, pieces: [13, 15] },
    { w: 7, depth: 8, stumps: [4, 5], maxH: 6, maxLen: 4, shelf: true, crate: true, box: true, even: true, pieces: [14, 16] },
    { w: 8, depth: 7, stumps: [4, 5], maxH: 5, maxLen: 5, shelf: true, crate: true, box: true, even: true, pieces: [13, 15] },
    { w: 8, depth: 7, stumps: [4, 5], maxH: 5, maxLen: 5, shelf: true, crate: true, box: true, even: true, pieces: [14, 16] },
    { w: 8, depth: 8, stumps: [4, 5], maxH: 6, maxLen: 5, shelf: true, crate: true, box: true, even: true, pieces: [14, 17] },
    { w: 8, depth: 8, stumps: [5, 5], maxH: 6, maxLen: 5, shelf: true, crate: true, box: true, even: true, pieces: [15, 18] }] }
];
var NAMES = {
  brook: ['Stepping Stones', 'Mossy Gap', 'Frog Hop', 'Willow Bend', 'Brook Mouth'],
  crates: ['First Crate', 'Box Rock', 'Dusty Ledge', 'Rattle Bridge', 'Twin Pillars', 'Mule Track', 'Crate Stack', 'Canyon Floor'],
  gorge: ['The Shelf', 'Pigeon Perch', 'Echo Ledge', 'Goat Path', 'Wind Gap', 'Hanging Garden', 'Eagle Rest', 'The Last Gap'],
  storm: ['Thunder Step', 'Raven Rock', 'Wet Rope', 'Broken Pier', 'Gull Stairs', 'Lightning Tree', 'Deep Fog', 'Rolling Thunder', 'Wide Water', 'Loose Stones', 'Eye of the Storm', 'Clear Skies']
};

var chapters = [];
CHAPTERS.forEach(function (ch) {
  var ids = ch.id === 'brook' ? ['b1', 'b2', 'b3'] : [];
  ch.specs.forEach(function (spec, i) {
    var seed = R.hash(ch.id + ':' + i), lv = null;
    // the generator retries inside; try a few seeds until the level is not a repeat
    for (var s = 0; s < 50 && !lv; s++) lv = R.generate(seed + s, spec);
    if (!lv) throw new Error('no level for ' + ch.id + ' ' + i);
    var id = ch.id[0] + (ids.length + 1);
    levels.push({ id: id, name: NAMES[ch.id][i], map: lv.map, bag: lv.bag, sol: lv.sol });
    ids.push(id);
  });
  chapters.push({ id: ch.id, name: ch.name, badge: ch.badge, icon: ch.icon, levels: ids });
});

// check every level with the real rules
levels.forEach(function (lv) {
  var j = R.judge(lv, lv.sol);
  if (!j.crossed || j.left) throw new Error('level ' + lv.id + ' is not solvable');
  if (lv.sol.length !== lv.bag.length) throw new Error('bag mismatch ' + lv.id);
});

var out = '/* Made by tools/make-levels.js. Do not edit by hand. */\n(function (root) {\n' +
  '  var LEVELS = ' + JSON.stringify(levels, null, 0).replace(/\},\{"id"/g, '},\n    {"id"') + ';\n' +
  '  var CHAPTERS = ' + JSON.stringify(chapters) + ';\n' +
  '  var api = { LEVELS: LEVELS, CHAPTERS: CHAPTERS };\n' +
  "  if (typeof module !== 'undefined' && module.exports) module.exports = api; else { root.OPS_LEVELS = LEVELS; root.OPS_CHAPTERS = CHAPTERS; }\n" +
  '})(this);\n';
fs.writeFileSync(path.join(__dirname, '../js/levels.js'), out);
levels.forEach(function (lv) {
  console.log(lv.id, lv.name.padEnd(20), lv.bag.length + ' pieces', lv.bag.join(' '));
});
