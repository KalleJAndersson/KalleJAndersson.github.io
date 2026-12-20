/*
 * Prints what the careful bot (tools/sim.js style, 15 s of thinking per throw) scores on every
 * Candy Path level. Paste the list into BOT in js/path.js after changing rules or levels.
 * Run: node cottoncandy/tools/path-calibrate.js
 */
'use strict';
var CC = require('../js/rules.js');
var P = require('../js/path.js');
var bot = require('./path-bot.js');
var out = [];
for (var n = 1; n <= P.COUNT; n++) out.push(bot.play(n, 0.04, 15).roundScore);
console.log('  var BOT = [' + out.join(', ') + '];');

