var assert = require('assert');
var fs = require('fs');
var path = require('path');
var M = require('../moregames.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

// Games built on shared/levelkit.js, shared/endless.js or shared/mazekit/shell.js get the daily button and the end of a round from there.
var kit = function (dir) {
  var page = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  return ['levelkit', 'endless', 'mazekit/shell'].filter(function (k) { return page.indexOf('shared/' + k + '.js') >= 0; }).map(function (k) { return fs.readFileSync(path.join(__dirname, '..', k + '.js'), 'utf8'); }).join('\n');
};

var url = function (f) { return 'https://kallejandersson.github.io/' + f + '/'; };
var data = {
  ranking: ['party1', 'top', 'cozy2', 'cozy1', 'kid2', 'kid1', 'desk'],
  shelves: [{ id: 'start', games: ['cozy1', 'party1'] }, { id: 'kids', games: ['kid1', 'kid2'] }],
  games: [
    { id: 'cozy1', title: 'Cozy 1', url: url('c1'), categories: ['Cozy', 'Puzzle'] },
    { id: 'cozy2', title: 'Cozy 2', url: url('c2'), categories: ['Cozy', 'Puzzle'] },
    { id: 'top', title: 'Top', url: url('top'), categories: ['Cozy'] },
    { id: 'party1', title: 'Party', url: url('p1'), categories: ['Party'] },
    { id: 'kid1', title: 'Kid 1', url: url('k1'), categories: ['Puzzle'] },
    { id: 'kid2', title: 'Kid 2', url: url('k2'), categories: ['Skill / action'] },
    { id: 'desk', title: 'Desk', url: url('desk'), categories: ['Cozy', 'Puzzle'], mobile: 'no' },
    { id: 'other', title: 'Elsewhere', url: 'https://example.com/x/', categories: ['Cozy', 'Puzzle'] }
  ]
};
var folders = function (f, o) { return M.similar(data, f, o).map(function (g) { return g.folder; }); };

test('similar games: same kind first, then ranking, never the game itself or another site', function () {
  assert.deepStrictEqual(folders('c1'), ['c2', 'desk']);
  assert.deepStrictEqual(folders('c1', { phone: true }), ['c2', 'top'], 'no desktop-only game on a phone');
  assert.deepStrictEqual(folders('k1', { n: 1 }), ['k2'], 'a kids game leads to a kids game');
});
test('games already played come later, and an unknown game still gets the best ranked', function () {
  assert.deepStrictEqual(folders('c1', { phone: true, seen: function (f) { return f === 'c2'; } }), ['top', 'k1']);
  assert.deepStrictEqual(folders('new'), ['p1', 'top']);
  assert.deepStrictEqual(M.similar(null, 'c1'), []);
});
test('the button leads to the public planner, never the internal one', function () {
  assert.strictEqual(M.ARCADE, 'https://peasant-s-bargain.github.io/vp-planner/');
  assert.ok(!/href[^\n]*\/planner\/['"]/.test(fs.readFileSync(path.join(__dirname, '..', 'moregames.js'), 'utf8')));
});
test('every game with a daily score marks the button that starts the daily', () => {
  const { READERS } = require('../leaderboard.js');
  Object.keys(READERS).filter(g => READERS[g].today && fs.existsSync(path.join(__dirname, '../..', g))).forEach(g => {
    const dir = path.join(__dirname, '../..', g), js = path.join(dir, 'js');
    const text = [path.join(dir, 'index.html')].concat(fs.readdirSync(js).filter(f => f.endsWith('.js')).map(f => path.join(js, f)))
      .map(f => fs.readFileSync(f, 'utf8')).join('\n') + kit(dir);
    // Gossip on Pebble Lane opens with the daily case, so there is nothing to press.
    assert.ok(/data-daily|DailyRun\.mount/.test(text) || g === 'pebblelane', g + ' has no data-daily');
  });
});

test('every game that loads the mailbox reports the end of a round', function () {
  var site = path.join(__dirname, '..', '..'), missing = [];
  fs.readdirSync(site).forEach(function (f) {
    var index = path.join(site, f, 'index.html');
    if (!fs.existsSync(index) || !/shared\/mailbox\.js/.test(fs.readFileSync(index, 'utf8'))) return;
    var code = [], dir = function (d) {
      fs.readdirSync(d, { withFileTypes: true }).forEach(function (e) {
        if (e.isDirectory()) { if (!/^(vendor|lib|tests|tools|node_modules)$/.test(e.name)) dir(path.join(d, e.name)); }
        else if (/\.js$/.test(e.name)) code.push(fs.readFileSync(path.join(d, e.name), 'utf8'));
      });
    };
    dir(path.join(site, f));
    code.push(kit(path.join(site, f)));
    if (!/Mailbox\.finished\(|Leaderboard\.submit\(/.test(code.join('\n'))) missing.push(f);
  });
  assert.deepStrictEqual(missing, []);
});

console.log(passed + ' tests passed');
