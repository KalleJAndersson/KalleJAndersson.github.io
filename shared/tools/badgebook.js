#!/usr/bin/env node
/* Writes shared/badgebook.js: every badge in every game, for the trophy shelf (trophies.html).
 * Run it after adding or changing a game's badges:  node shared/tools/badgebook.js
 * shared/tests/trophies.test.js fails when the file is out of step.
 *
 * Found by itself: games on levelkit.js and endless.js (a `badges: [` list in js/game.js, saved in
 * <folder>.v1 as a list of ids). A game with a list of its own needs a line in OWN. */
'use strict';
const fs = require('fs'), path = require('path');
const SITE = path.join(__dirname, '..', '..');

// folder: the file with the list, its name there, the save key and where in the save the won ones are.
const OWN = {
  burrow: { file: 'js/data.js', list: 'BADGES', save: 'burrow-v1', at: 'profile.badges' },
  drawbridge: { file: 'js/rules.js', list: 'BADGES', save: 'drawbridgeRush.v1', at: 'badges' },
  iceroad: { file: 'js/rules.js', list: 'BADGES', save: 'iceroad.v1', at: 'badges' },
  oneplank: { file: 'js/rules.js', list: 'BADGES', save: 'oneplank.v1', at: 'badges' },
  'rice-chessboard': { file: 'js/game.js', list: 'ACHIEVEMENTS', save: 'peasantsBargain.save.v1', at: 'achievements' }
};

// Games in no public list whose badges still count (Kalle, 28 Dec 2026, about Grandma's knitting game). secret: the save that a player
// has when they know the game. Shown to nobody else: badges() in shared/trophies.js and badge() in the arcade's js/card.js.
const SECRET = { twistandpurl: { file: 'js/knit.js', title: 'Twist & Purl', secret: 'mb.granny' } };

function title(folder) {
  if (SECRET[folder]) return SECRET[folder].title;
  const m = /<title>([^<]+)<\/title>/.exec(fs.readFileSync(path.join(SITE, folder, 'index.html'), 'utf8'));
  return m[1].split(/\s[·|–—-]\s/)[0].trim().replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&');
}

// { folder: { title, save, at, badges: [[id, icon, name, how it is won]] } }
function build() {
  const book = {};
  fs.readdirSync(SITE).sort().forEach(folder => {
    const file = path.join(SITE, folder, SECRET[folder] ? SECRET[folder].file : 'js/game.js');
    if (/^[_.]/.test(folder)) return;
    if (OWN[folder]) {
      const o = OWN[folder];
      book[folder] = { title: title(folder), save: o.save, at: o.at,
        badges: require(path.join(SITE, folder, o.file))[o.list].map(b => [b.id, b.icon, b.name, b.desc || b.text || '']) };
      return;
    }
    if (!fs.existsSync(file)) return;
    const text = fs.readFileSync(file, 'utf8');
    if (!/\b(LevelKit|EndlessKit)\.create\(/.test(text)) return;
    const from = text.indexOf('badges: ['), part = text.slice(from, text.indexOf('\n    ]', from)), badges = [];
    const find = /\{ id: '([^']+)', icon: '([^']+)', name: '((?:[^'\\]|\\.)+)', test:/g;
    let m;
    while (from >= 0 && (m = find.exec(part))) badges.push([m[1], m[2], m[3].replace(/\\(.)/g, '$1'), '']);
    if (badges.length !== (part.match(/\bid:/g) || []).length) throw new Error(folder + ': a badge is written in a way this tool does not read');
    if (badges.length) book[folder] = { title: title(folder), save: folder + '.v1', at: 'badges', badges };
    if (book[folder] && SECRET[folder]) book[folder].secret = SECRET[folder].secret;
  });
  return book;
}

function write() {
  const book = build();
  return '/* Every badge in every game: [id, icon, name, how it is won].\n' +
    ' * Written by shared/tools/badgebook.js, do not edit by hand. */\n' +
    '(function (root) {\n  var BOOK = {\n' +
    Object.keys(book).map(f => {
      const g = book[f];
      return '    ' + JSON.stringify(f) + ': { title: ' + JSON.stringify(g.title) + ', save: ' + JSON.stringify(g.save) + ', at: ' + JSON.stringify(g.at) + (g.secret ? ', secret: ' + JSON.stringify(g.secret) : '') + ', badges: [\n' +
        g.badges.map(b => '      ' + JSON.stringify(b)).join(',\n') + ' ] }';
    }).join(',\n') +
    '\n  };\n  if (typeof module !== \'undefined\' && module.exports) module.exports = BOOK;\n  else root.BadgeBook = BOOK;\n})(this);\n';
}

module.exports = { OWN, build, write };
if (require.main === module) {
  fs.writeFileSync(path.join(SITE, 'shared/badgebook.js'), write());
  const b = build();
  console.log(Object.keys(b).length + ' games, ' + Object.values(b).reduce((n, g) => n + g.badges.length, 0) + ' badges');
}
