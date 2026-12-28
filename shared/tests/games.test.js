// Run with: node shared/tests/games.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path');
const T = require('../tools/games.js'), SITE = path.join(__dirname, '..', '..');
let passed = 0;
function test(name, f) { f(); passed++; console.log('ok - ' + name); }
const LISTS = ['shared/leaderboard.js', 'shared/hill.js', 'shared/duel.js', 'shared/battlemode.js', 'shared/progress.js', 'shared/tests/battle-games.json'];
const NEW = { id: 'new-one', title: "Bob's New One", description: 'Tap.', categories: ['Endless'], mobile: 'yes', status: 'Playable', shelves: ['daily', 'battle'], board: 'points', hill: { secs: 60, typical: [1, 2, 3] } };

// A small copy of the site: the lists, every game.json and the first page of each game.
function copy(more) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'games-')), put = (f, text) => { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), text); };
  LISTS.forEach(f => put(f, fs.readFileSync(path.join(SITE, f))));
  Object.keys(T.read(SITE).games).forEach(f => ['game.json', 'index.html'].forEach(n => put(f + '/' + n, fs.readFileSync(path.join(SITE, f, n)))));
  Object.keys(more).forEach(f => { put(f + '/game.json', JSON.stringify(more[f])); put(f + '/index.html', '<html>'); });
  return dir;
}
function load(dir, file) { return require(path.join(dir, file)); }
function write(dir) { const out = T.build(dir); Object.keys(out).forEach(f => fs.writeFileSync(path.join(dir, f), out[f])); return dir; }

test('every game.json is right, and every list is in step with them', () => {
  assert.deepStrictEqual(T.read(SITE).bad, []);
  assert.deepStrictEqual(Object.keys(T.changed(SITE)), [], 'run node shared/tools/games.js');
});
test('every game on this site with a 🏆 line has a game.json', () => {
  const games = T.read(SITE).games, text = fs.readFileSync(path.join(SITE, 'shared/leaderboard.js'), 'utf8');
  const body = text.slice(text.indexOf('  var READERS = {'), text.indexOf('\n  };', text.indexOf('  var READERS = {')));
  Array.from(body.matchAll(/^    '([^']+)':/gm), m => m[1]).forEach(f => assert.ok(games[f], f + ' has no game.json'));
});
test('a new game lands in every list, last, and nothing else moves', () => {
  const dir = write(copy({ newone: NEW, 'level-one': { id: 'level-one', title: 'L', shelves: ['battle'], board: 'stars', levels: 30, extra: 6, battleLevels: [18, 30] } }));
  const hill = load(dir, 'shared/hill.js').GAMES, was = require('../hill.js').GAMES;
  assert.deepStrictEqual(hill.slice(0, -1), was);
  assert.deepStrictEqual(hill[hill.length - 1], ['newone', "Bob's New One", 60, [1, 2, 3]]);
  assert.deepStrictEqual(load(dir, 'shared/battlemode.js').LEVELS['level-one'], [18, 30]);
  assert.ok(load(dir, 'shared/progress.js').GAMES.includes('newone'));
  assert.deepStrictEqual(JSON.parse(fs.readFileSync(path.join(dir, 'shared/tests/battle-games.json'))).slice(-2), ['level-one', 'newone']);
  const board = fs.readFileSync(path.join(dir, 'shared/leaderboard.js'), 'utf8');
  new (require('vm').Script)(board);
  assert.ok(board.includes("    'level-one': brain('level-one', 30, 6),\n    'newone': daily('newone', points('newone'))\n  };"));
  assert.deepStrictEqual(Object.keys(T.changed(dir)), [], 'a second run changes nothing');
});
test('more levels in game.json change the line where it stands', () => {
  const g = JSON.parse(fs.readFileSync(path.join(SITE, 'quilt/game.json'), 'utf8'));
  g.levels = 90;
  assert.ok(T.build(copy({ quilt: g }))['shared/leaderboard.js'].includes("'quilt': brain('quilt', 90, 6),"));
});
test('mistakes are said in words', () => {
  const wrong = (change, words) => assert.ok(T.check('x', Object.assign({}, NEW, change), '<html>').some(t => words.test(t)), String(words));
  assert.deepStrictEqual(T.check('x', NEW, '<html>'), []);
  wrong({ colour: 1 }, /unknown field/); wrong({ shelves: ['dayly'] }, /no shelf/); wrong({ board: 'stars' }, /levels/);
  wrong({ hill: undefined }, /either/); wrong({ id: 'Not Good' }, /"id"/);
  assert.ok(/secret/.test(T.check('x', NEW, '<html data-secret>')[0]));
  assert.throws(() => T.build(copy({ newone: Object.assign({}, NEW, { board: 'own' }) })), /needs a line/);
});
console.log(passed + ' tests passed');
