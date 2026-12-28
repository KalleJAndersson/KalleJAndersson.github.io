#!/usr/bin/env node
/* One info file per game: <folder>/game.json. This tool fills every list in the site from them:
 *
 *   node shared/tools/games.js            writes the lists (run it after making or changing a game.json)
 *   node shared/tools/games.js --check    only says what is out of step (shared/tests/games.test.js does the same)
 *
 *   shared/leaderboard.js   READERS: how the 🏆 board reads the score ("board")
 *   shared/hill.js          GAMES: King of the Hill ("hill", for games on the shelf "battle")
 *   shared/duel.js          GAMES: duels between friends ("duel", for games with "hill" where a seed gives the same board)
 *   shared/battlemode.js    LEVELS: which levels a squad battle draws ("battleLevels")
 *   shared/progress.js      GAMES: whose saves move to a new phone
 *   shared/tests/battle-games.json   the shelf "battle"
 *   shared/badgebook.js     through shared/tools/badgebook.js
 *
 * The planner, its shelves, the Trends page and the limits for odd scores are filled in from the same files by
 * tools/new-games.js in Peasant-s-Bargain/vp. What each field means: _template/README.md.
 *
 * Lines are changed where they stand and new games come last, so the lists keep their order. A game
 * whose score is read in its own way has "board": "own" and keeps its handwritten line in READERS.
 * A secret page (<html data-secret>) must not have a game.json. */
'use strict';
const fs = require('fs'), path = require('path');
const SITE = path.join(__dirname, '..', '..');
const SHELVES = ['daily', 'battle', 'sudden', 'cup', 'peak', 'quick', 'party', 'brain', 'kids', 'swedish'];
const FIELDS = ['id', 'title', 'description', 'categories', 'mobile', 'status', 'released', 'shelves', 'solo', 'board', 'levels', 'extra', 'most', 'hill', 'battleLevels', 'good', 'duel'];

function check(folder, g, html) {
  const bad = [], say = t => bad.push(folder + '/game.json: ' + t), on = s => (g.shelves || []).includes(s);
  Object.keys(g).forEach(k => { if (!FIELDS.includes(k)) say('unknown field "' + k + '"'); });
  if (/<html[^>]* data-secret/.test(html)) say('this page is secret, so it must not have a game.json');
  if (!/^[a-z0-9-]+$/.test(g.id || '') || g.id === 'my-game') say('"id" is the name in the planner: a-z, 0-9 and -');
  if (!g.title || g.title === 'My Game') say('"title" is missing');
  if (g.description !== undefined && (!g.description || /^TEMPLATE/.test(g.description))) say('write the "description"');
  if (g.mobile !== undefined && !['yes', 'no'].includes(g.mobile)) say('"mobile" is "yes" or "no"');
  (g.shelves || []).forEach(s => { if (!SHELVES.includes(s)) say('no shelf is called "' + s + '"'); });
  if (!['points', 'stars', 'own', 'none'].includes(g.board)) say('"board" is "points", "stars", "own" or "none"');
  if (g.board === 'stars' && !(g.levels > 0)) say('"board": "stars" needs "levels"');
  if (on('sudden') && !on('battle')) say('a game on "sudden" is on "battle" too');
  if (on('battle') && !g.hill === !g.battleLevels) say('a game on "battle" has either "hill" or "battleLevels"');
  if (!on('battle') && (g.hill || g.battleLevels)) say('"hill" and "battleLevels" are for games on the shelf "battle"');
  if (g.hill && !(g.hill.secs > 0 && Array.isArray(g.hill.typical) && g.hill.typical.length === 3)) say('"hill" is { "secs": 75, "typical": [easy, medium, hard] }');
  if (g.duel && !g.hill) say('a game with "duel" has "hill" too');
  if (g.board !== 'none' && g.description && !g.levels && !g.hill && !g.most && !g.good) say('a game with a score says what a really good round gives: "hill", "good" or "most"');
  return bad;
}

// { folder: info }, folders in alphabetical order
function read(site) {
  const games = {}, bad = [], ids = {};
  fs.readdirSync(site).sort().forEach(folder => {
    const file = path.join(site, folder, 'game.json');
    if (/^[_.]/.test(folder) || !fs.existsSync(file)) return;
    let g;
    try { g = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { bad.push(folder + '/game.json: ' + e.message); return; }
    bad.push(...check(folder, g, fs.readFileSync(path.join(site, folder, 'index.html'), 'utf8')));
    if (ids[g.id]) bad.push(folder + '/game.json: ' + ids[g.id] + ' has the same id');
    ids[g.id] = folder;
    games[folder] = g;
  });
  return { games, bad };
}

const q = s => "'" + String(s).replace(/[\\']/g, '\\$&') + "'";
// The part of a file between two texts.
function between(text, from, to, change) {
  const a = text.indexOf(from), b = text.indexOf(to, a + from.length);
  if (a < 0 || b < 0) throw new Error('did not find ' + from.trim());
  return text.slice(0, a + from.length) + change(text.slice(a + from.length, b)) + text.slice(b);
}
// The old order, without what has gone and with what is new last.
function keep(old, now) { return old.filter(x => now.includes(x)).concat(now.filter(x => !old.includes(x))); }

function reader(folder, g) {
  const f = q(folder), score = g.board === 'stars' ? 'brain(' + [f, g.levels, g.extra || 0].join(', ') + ')' : 'points(' + f + ')';
  return '    ' + f + ': ' + (g.shelves && g.shelves.includes('daily') ? 'daily(' + f + ', ' + score + ')' : score) + ',';
}
function readers(text, games) {
  return between(text, '  var READERS = {\n', '\n  };', body => {
    let lines = body.split('\n');
    Object.keys(games).forEach(folder => {
      const g = games[folder], at = lines.findIndex(l => l.startsWith('    ' + q(folder) + ':'));
      if (g.board === 'own') { if (at < 0) throw new Error(folder + ': "board": "own" needs a line of its own in READERS in shared/leaderboard.js'); return; }
      if (g.board === 'none') { if (at >= 0) throw new Error(folder + ': has a line in READERS, but "board" is "none"'); return; }
      if (at < 0) { lines[lines.length - 1] = lines[lines.length - 1].replace(/([^,])$/, '$1,'); lines.push(reader(folder, g)); } else lines[at] = reader(folder, g);
    });
    lines[lines.length - 1] = lines[lines.length - 1].replace(/,$/, '');
    return lines.join('\n');
  });
}
function hill(text, games) {
  return between(text, '  var GAMES = [\n', '\n  ];', body => {
    const old = body.split('\n').map(l => (/^ *\['([^']+)'/.exec(l) || [])[1]);
    return keep(old, Object.keys(games).filter(f => games[f].hill)).map(f => {
      const g = games[f], h = g.hill, more = g.most ? [h.start ? q(h.start) : 'undefined', g.most] : h.start ? [q(h.start)] : [];
      return '    [' + [q(f), q(g.title), h.secs, '[' + h.typical.join(', ') + ']'].concat(more).join(', ') + ']';
    }).join(',\n');
  });
}
function duel(text, games) {
  return between(text, '  var GAMES = [\n', '\n  ];', body => {
    const old = body.split('\n').map(l => (/^ *\['([^']+)'/.exec(l) || [])[1]);
    return keep(old, Object.keys(games).filter(f => games[f].duel)).map(f => '    [' + [q(f), q(games[f].title)].concat(games[f].hill.start ? q(games[f].hill.start) : []).join(', ') + ']').join(',\n');
  });
}
function rows(items, n, sep) {
  const out = [];
  for (let i = 0; i < items.length; i += n) out.push('    ' + items.slice(i, i + n).join(sep));
  return out;
}
function levels(text, games) {
  return between(text, '  var LEVELS = {\n', '\n  };', body => {
    const old = Array.from(body.matchAll(/'?([\w-]+)'?: \[/g), m => m[1]);
    return rows(keep(old, Object.keys(games).filter(f => games[f].battleLevels)).map(f =>
      (/^\w+$/.test(f) ? f : q(f)) + ': [' + games[f].battleLevels.join(', ') + ']'), 6, ', ').join(',\n');
  });
}
function progress(text, games) {
  return between(text, '  var GAMES = (', ").split(' ')", body => {
    // Only ever added to: games by link, the secret one and removed ones (their saves move along too) have no game.json.
    const old = Array.from(body.matchAll(/'([^']*)'/g), m => m[1]).join('').split(' ');
    const all = Array.from(new Set(old.concat(Object.keys(games)))).sort();
    return rows(all, 10, ' ').map((l, i, a) => (i ? '    ' : '') + "'" + l.trim() + (i < a.length - 1 ? " ' +" : "'")).join('\n');
  });
}

// { file: its new text }
function build(site) {
  const { games, bad } = read(site), out = {};
  if (bad.length) throw new Error(bad.join('\n'));
  const change = (file, f) => { out[file] = f(fs.readFileSync(path.join(site, file), 'utf8'), games); };
  change('shared/leaderboard.js', readers);
  change('shared/hill.js', hill);
  change('shared/duel.js', duel);
  change('shared/battlemode.js', levels);
  change('shared/progress.js', progress);
  change('shared/tests/battle-games.json', text => JSON.stringify(keep(JSON.parse(text), Object.keys(games).filter(f => (games[f].shelves || []).includes('battle')))) + '\n');
  return out;
}
function changed(site) {
  const out = build(site);
  Object.keys(out).forEach(f => { if (out[f] === fs.readFileSync(path.join(site, f), 'utf8')) delete out[f]; });
  return out;
}

module.exports = { read, build, changed, check };
if (require.main === module) {
  let out;
  try { out = changed(SITE); } catch (e) { console.error(e.message); process.exit(1); }
  const files = Object.keys(out);
  if (process.argv.includes('--check')) {
    console.log(files.length ? 'Out of step, run node shared/tools/games.js: ' + files.join(', ') : 'Every list is in step.');
    process.exit(files.length ? 1 : 0);
  }
  files.forEach(f => fs.writeFileSync(path.join(SITE, f), out[f]));
  require('child_process').execFileSync(process.execPath, [path.join(__dirname, 'badgebook.js')], { stdio: 'inherit' });
  console.log(files.length ? 'Changed: ' + files.join(', ') : 'The lists were in step already.');
}
