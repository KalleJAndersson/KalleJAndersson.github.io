/*
 * Builds js/levels.js from the level recipes in js/rules.js.
 * Run: node loshu/tools/build-levels.js
 * The same recipe and seed always give the same puzzle.
 */
'use strict';
var fs = require('fs');
var path = require('path');
var R = require('../js/rules.js');

var levels = R.levelSpecs().map(function (spec) {
  var p = R.makePuzzle(spec);
  var out = { id: spec.id, ch: spec.ch, n: p.n, nums: p.nums, givens: p.givens };
  if (Object.keys(p.parity).length) out.parity = p.parity;
  if (p.gt.length) out.gt = p.gt;
  if (p.hideTarget) out.hideTarget = true;
  out.solution = p.solution;
  return out;
});

var text = '/* Made by tools/build-levels.js from the recipes in rules.js. Do not edit by hand. */\n' +
  '(function (root) {\n  var LEVELS = [\n' +
  levels.map(function (l) { return '    ' + JSON.stringify(l); }).join(',\n') +
  '\n  ];\n  if (typeof module !== \'undefined\' && module.exports) module.exports = LEVELS;\n  else root.LoShuLevels = LEVELS;\n})(this);\n';
fs.writeFileSync(path.join(__dirname, '../js/levels.js'), text);
console.log('wrote ' + levels.length + ' levels');
