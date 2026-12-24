/* node marketscales/tools/make-levels.js  writes js/levels.js.
 * Keeps a random level only if the clues prove an answer, and every clue is
 * needed for it. */
'use strict';
var fs = require('fs'), path = require('path');
var R = require('../js/rules.js');
var a = 77;
function rnd() { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
function int(lo, hi) { return lo + Math.floor(rnd() * (hi - lo + 1)); }
function pick(l) { return l[int(0, l.length - 1)]; }
function shuffle(l) { l = l.slice(); for (var i = l.length - 1; i > 0; i--) { var j = int(0, i), t = l[i]; l[i] = l[j]; l[j] = t; } return l; }

var ALL = ['apple', 'lemon', 'melon', 'banana', 'grapes', 'berry', 'pine', 'pear'];
// n levels, f fruits, clues, tilted clues, iron: weights in play, size: most things on a clue side,
// stock: 'fruit' | 'iron', min: fewest things in the shortest answer
var TIERS = [
  { n: 3, f: 2, clues: 2, tilted: 0, iron: 1, side: 2, stock: 'iron', min: 2 },
  { n: 5, f: 3, clues: 3, tilted: 0, iron: 1, side: 3, stock: 'iron', min: 2 },
  { n: 4, f: 1, clues: 2, tilted: 2, iron: 1, side: 2, stock: 'iron', min: 2 },
  { n: 5, f: 2, clues: 3, tilted: 2, iron: 1, side: 3, stock: 'iron', min: 2 },
  { n: 6, f: 4, clues: 3, tilted: 0, iron: 0, side: 3, stock: 'fruit', min: 3 }
];
// Only in expert mode, where you weigh once: more fruit, or scales that only say heavier and lighter.
var EXTRA = [
  { n: 3, f: 4, clues: 4, tilted: 2, iron: 1, side: 3, stock: 'iron', min: 3 },
  { n: 3, f: 5, clues: 4, tilted: 0, iron: 0, side: 3, stock: 'fruit', min: 3 }
];
function side(ids, max) { var out = []; for (var n = int(1, max); n--;) out.push(pick(ids)); return out.sort(); }

function make(t) {
  for (;;) {
    var ids = shuffle(ALL).slice(0, t.f), w = {}, clues = [], guard = 0;
    ids.forEach(function (id) { w[id] = int(1, 9); });
    if (new Set(Object.values(w)).size < t.f) continue;
    var pool = t.iron ? ids.concat(Object.keys(R.IRON)) : ids;
    while (clues.length < t.clues && guard++ < 3000) {
      var l = side(ids, t.side), r = side(pool, t.side);
      if (l.some(function (x) { return r.indexOf(x) >= 0; })) continue;
      var tl = R.tilt(l, r, w), wantTilt = clues.length < t.tilted;
      if (wantTilt ? tl === 0 : tl !== 0) continue;
      if (clues.some(function (c) { return String(c.l) + c.r === String(l) + r || String(c.l) + c.r === String(r) + l; })) continue;
      clues.push({ l: l, r: r, t: tl });
    }
    if (clues.length < t.clues) continue;
    for (var k = 0; k < 6; k++) {
      var left = side(ids, 2), stock = {};
      if (t.stock === 'iron') stock = { w1: 2, w2: 2, w5: 2 };
      else ids.forEach(function (id) { if (left.indexOf(id) < 0) stock[id] = 5; });
      if (!Object.keys(stock).length) continue;
      var level = { left: left, stock: stock, clues: shuffle(clues), w: w };
      var a1 = R.answers(level, clues, 9);
      if (!a1.length) continue;
      var best = Math.min.apply(null, a1.map(function (p) { return p.length; }));
      if (best < t.min || best > 5) continue;
      if (t.clues > 1 && clues.some(function (c) { return R.answers(level, clues.filter(function (d) { return d !== c; }), 9).length; })) continue;
      if (!R.answers(level, clues, t.f > 3 ? 14 : 20).length) continue;
      return level;
    }
  }
}
// The first seven teach swapping one step at a time, so they are written by hand.
function level(balance, left, stock, w) {
  return { left: left, stock: stock, clues: balance.map(function (c) { return { l: c[0], r: c[1], t: 0 }; }), w: w };
}
var levels = [
  level([[['banana'], ['grapes', 'grapes']]], ['banana'], { grapes: 5 }, { banana: 6, grapes: 3 }),
  level([[['pine'], ['berry', 'berry']]], ['pine', 'pine'], { berry: 5 }, { pine: 8, berry: 4 }),
  level([[['melon'], ['pear', 'pear']], [['pear'], ['berry', 'berry']]], ['melon'], { berry: 5 }, { melon: 8, pear: 4, berry: 2 }),
  level([[['pine'], ['melon', 'apple']], [['melon'], ['apple', 'apple']]], ['pine'], { apple: 5 }, { pine: 6, melon: 4, apple: 2 }),
  level([[['melon'], ['banana', 'lemon']], [['banana'], ['berry', 'berry']]], ['melon'], { lemon: 5, berry: 5 }, { melon: 7, banana: 4, lemon: 3, berry: 2 }),
  level([[['apple', 'apple'], ['pine']], [['pine'], ['grapes', 'grapes', 'grapes', 'grapes']]], ['apple'], { grapes: 5 }, { apple: 4, pine: 8, grapes: 2 }),
  level([[['melon'], ['pear', 'apple']], [['pear', 'pear'], ['apple']]], ['melon'], { pear: 5 }, { melon: 6, pear: 2, apple: 4 })
];
// The same puzzle with other fruit counts as the same puzzle.
var seen = {}, lone = {};
function shape(l) {
  var names = {}, n = 0;
  return JSON.stringify([l.clues, l.left]).replace(/"([a-z]{4,})"/g, function (m, id) { return names[id] || (names[id] = 'f' + n++); });
}
function add(t, to) {
  for (var i = 0; i < t.n;) {
    var l = make(t), k = shape(l), kg = t.f === 1 && Object.values(l.w)[0];
    if (seen[k] || lone[kg]) continue;
    if (kg) lone[kg] = 1; // the one-fruit levels all get another weight
    seen[k] = 1; to.push(l); i++;
  }
}
var extra = [];
TIERS.forEach(function (t) { add(t, levels); });
EXTRA.forEach(function (t) { add(t, extra); });
function text(list) { return list.map(function (l) { return '  ' + JSON.stringify(l).replace(/"(\w+)":/g, '$1:').replace(/"/g, "'"); }).join(',\n'); }
fs.writeFileSync(path.join(__dirname, '../js/levels.js'),
  '/* Made by tools/make-levels.js. See rules.js for the fields. */\nvar LEVELS = [\n' +
  text(levels) + '\n];\n// Only in expert mode, numbered on from LEVELS.\nvar EXTRA_LEVELS = [\n' + text(extra) +
  '\n];\nif (typeof module !== \'undefined\') { module.exports = LEVELS; LEVELS.EXTRA = EXTRA_LEVELS; }\n');
console.log(levels.length + ' levels and ' + extra.length + ' extra');
