// Run with: node afterhours/tests/rules.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const M = require('../js/micro.js'), Night = require('../js/night.js'), { play, HANDS } = require('../tools/bot.js');
const here = path.join(__dirname, '..'), site = path.join(here, '..'), read = f => fs.readFileSync(path.join(here, f), 'utf8');
function test(name, fn) { fn(); console.log('ok -', name); }

const ALL = M.LIST.concat(M.BOSSES);

test('every tiny game can be won on every level by human hands, and never by doing nothing', () => {
  ALL.forEach(m => [1, 2, 3].forEach(L => {
    let won = 0;
    for (let i = 0; i < 6; i++) if (play(m.id, L, i * 77 + L, 1, HANDS).done === 'win') won++;
    assert.ok(won >= 1, m.id + ' level ' + L + ' was never won');
    assert.strictEqual(play(m.id, L, 5 + L, 1, null).done, 'lose', m.id + ' level ' + L + ' is won by doing nothing');
  }));
});

test('every tiny game has a drawing', () => {
  const paint = read('js/paint.js');
  ALL.forEach(m => assert.ok(new RegExp('\\b' + m.id + '\\b').test(paint), m.id));
  assert.strictEqual(new Set(ALL.map(m => m.id)).size, ALL.length, 'no id twice');
});

test('a night: a boss every tenth round, faster and faster, over after three mistakes', () => {
  const night = Night.create(7), bosses = [], paces = [];
  for (let n = 1; n <= 40; n++) { const r = night.next(); assert.strictEqual(r.n, n); if (r.boss) bosses.push(n); else paces.push(r.pace); assert.ok(!night.done(true).over); }
  assert.deepStrictEqual(bosses, [10, 20, 30, 40]);
  paces.forEach((p, i) => assert.ok(!i || p >= paces[i - 1]));
  assert.ok(paces[paces.length - 1] > paces[0] * 1.4);
  const short = Night.create(8); let over = 0, lost = 0;
  while (!over && lost < 9) { short.next(); lost++; over = short.done(false).over; }
  assert.strictEqual(lost, 3);
});

test('no two nights are the same, and no tiny game comes twice in a row', () => {
  const list = seed => { const n = Night.create(seed), out = []; for (let i = 0; i < 60; i++) { out.push(n.next().id); n.done(true); } return out; };
  assert.notDeepStrictEqual(list(1), list(2));
  for (let s = 0; s < 30; s++) list(s).forEach((id, i, a) => assert.ok(!i || id !== a[i - 1], id + ' twice'));
});

test('the page keeps the secret: nothing on it, and nothing of the game loaded, before the door is open', () => {
  const page = read('index.html');
  assert.ok(/<html[^>]* data-secret/.test(page) && /noindex/.test(page));
  assert.ok(!/After Hours|micro\.js|arcade\.js/.test(page.replace(/<!--[\s\S]*?-->/g, '')), 'the page gives it away');
  assert.ok(/SecretDoor\.allowed\(\)/.test(read('js/gate.js')));
});

test('it is in no public list of the site', () => {
  ['shared/offline.json', 'shared/badgebook.js', 'shared/leaderboard.js', 'shared/moregames.js', 'planner/data/seed.json', 'index.html', 'sitemap.xml'].forEach(f => {
    const p = path.join(site, f);
    if (fs.existsSync(p)) assert.ok(!/after ?hours/i.test(fs.readFileSync(p, 'utf8')), f + ' names it');
  });
});
