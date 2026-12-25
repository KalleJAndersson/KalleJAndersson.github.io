/* Makes js/words.js from the SCOWL word lists (npm package wordlist-english):
 *   node shorething/tools/make-words.js <folder with the package's json files> > shorething/js/words.js
 * COMMON: everyday words, used by the crab and the bot. MORE: other words that also count. 3 to 10 letters. */
'use strict';
var fs = require('fs'), path = require('path'), dir = process.argv[2];
// RUDE never counts. GRIM counts when a player writes it, but the crab never suggests it.
var RUDE = /^(fuck|shit|cunt|nigg|fagg|fags?$|slut|whore|twat|wank|rape(s|d|r)?$|raping|rapist|spics?$|kike|gook|coons?$|paki|negro|chinks?$|japs?$|bitch|cocksuck|porn)/;
var GRIM = /^(dyke|piss|cocks?$|dicks?$|penis|vagin|tits?$|titt|arses?$|ass(es|hole|holes)?$|bastard|anal$|anus|semen|orgasm|spaz|retard|bollock|turd|crap|damn|erotic|sex|nazi|kill|murder|suicid|corpse|cocain|heroin$|condom|genital|incest|masturb|molest|nude|nudity|prostitut|rectum|scrot|testic|tortur|drunk|hell$|devil|dead|death|die[sd]?$|dying|gun|bomb|terror|abuse|abort|slave|drug|breast|naked|hate|suck)/;
function load(levels) {
  var out = {};
  ['english', 'american', 'british'].forEach(function (d) { levels.forEach(function (l) { JSON.parse(fs.readFileSync(path.join(dir, d + '-words-' + l + '.json'), 'utf8')).forEach(function (w) { if (/^[a-z]{3,10}$/.test(w) && !/q(?!u)/.test(w) && !RUDE.test(w)) out[w] = 1; }); }); });
  return out;
}
var common = load([10, 20, 35]), more = load([40, 50, 55, 60, 70]);
Object.keys(common).forEach(function (w) { if (GRIM.test(w)) { delete common[w]; more[w] = 1; } });
// Sorted words, each as the number of letters it shares with the one before (a digit) and the rest of it.
function pack(words) { var last = ''; return words.sort().map(function (w) { var n = 0; while (n < 9 && n < w.length - 1 && w[n] === last[n]) n++; last = w; return n + w.slice(n); }).join(''); }
console.log("/* Word lists for Shore Thing, made by tools/make-words.js from SCOWL (http://wordlist.aspell.net).\n * SCOWL is Copyright 2000-2016 by Kevin Atkinson. Permission to use, copy, modify, distribute and sell these word lists,\n * the associated scripts, the output created from the scripts, and its documentation for any purpose is hereby granted\n * without fee, provided that the above copyright notice appears in all copies and that both that copyright notice and\n * this permission notice appear in supporting documentation. Kevin Atkinson makes no representations about the suitability\n * of this array for any purpose. It is provided \"as is\" without express or implied warranty. */");
console.log('(function (root) {\n  var W = { common: \'' + pack(Object.keys(common)) + '\',\n    more: \'' + pack(Object.keys(more).filter(function (w) { return !common[w]; })) + '\' };\n  if (typeof module !== \'undefined\' && module.exports) module.exports = W; else root.WORDS = W;\n})(this);');
