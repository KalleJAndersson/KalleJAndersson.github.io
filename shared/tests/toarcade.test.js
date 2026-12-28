// Run with: node shared/tests/toarcade.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const A = require('../toarcade.js'), SITE = path.join(__dirname, '..', '..');
let passed = 0;
function test(name, f) { f(); passed++; console.log('ok - ' + name); }
const read = f => fs.readFileSync(path.join(SITE, f), 'utf8');
const pages = [];
fs.readdirSync(SITE).filter(d => !/^\./.test(d)).forEach(d => ['index.html', 'party.html'].forEach(f => {
  if (fs.existsSync(path.join(SITE, d, f)) && /shared\/(mailbox|toarcade)\.js/.test(read(d + '/' + f))) pages.push([d, f]);
}));

test('every game has a start screen the tab knows, or a line in PAGES', () => {
  assert.ok(pages.length > 70);
  pages.forEach(([d, f]) => {
    const rule = A.rule(d), html = read(d + '/' + f);
    if (!rule) return;
    const ids = rule.replace('!', '').split(',').map(s => s.slice(1));
    assert.ok(ids.some(id => html.includes('id="' + id + '"')), d + '/' + f + ': add its start screen to PAGES in shared/toarcade.js');
  });
});
test('every line in PAGES is a game', () => {
  Object.keys(A.PAGES).forEach(d => assert.ok(pages.some(p => p[0] === d), d));
});
test('mailbox.js loads it, but not in a round of King of the Hill', () => {
  assert.ok(/!HILL\) add\('toarcade\.js'\)/.test(read('shared/mailbox.js')));
});
test('the same address as the More games sheet', () => assert.strictEqual(A.ARCADE, require('../moregames.js').ARCADE));
console.log(passed + ' tests passed');
