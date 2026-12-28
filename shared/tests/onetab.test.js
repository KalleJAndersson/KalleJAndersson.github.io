// Run with: node shared/tests/onetab.test.js
// The arcade and the games share one tab: every way back has to go through Mailbox.wayBack, and nothing opens a new tab.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const SITE = path.join(__dirname, '..', '..'), read = f => fs.readFileSync(path.join(SITE, f), 'utf8');
let passed = 0;
function test(name, f) { f(); passed++; console.log('ok - ' + name); }

test('pages with a link to the arcade load mailbox.js, or bring the news through back.html', () => {
  fs.readdirSync(SITE).filter(f => /\.html$/.test(f) && f !== 'privacy.html').forEach(f => {
    if (/href="https:\/\/peasant-s-bargain\.github\.io\/arcade\/"/.test(read(f))) assert.ok(/shared\/mailbox\.js/.test(read(f)), f);
  });
});
test('no game or shared script opens a new tab', () => {
  const files = fs.readdirSync(path.join(SITE, 'shared')).filter(f => /\.js$/.test(f)).map(f => 'shared/' + f);
  fs.readdirSync(SITE).forEach(d => {
    if (!fs.existsSync(path.join(SITE, d, 'game.json'))) return;
    files.push(d + '/index.html');
    if (fs.existsSync(path.join(SITE, d, 'js'))) fs.readdirSync(path.join(SITE, d, 'js')).filter(f => /\.js$/.test(f)).forEach(f => files.push(d + '/js/' + f));
  });
  assert.ok(files.length > 200);
  files.forEach(f => assert.ok(!/target\s*[=:]\s*['"]_blank|window\.open\(/.test(read(f)), f));
});
test('back.html loads only what it needs and is kept for playing without internet', () => {
  assert.ok(/MAILBOX_ONLY = true/.test(read('back.html')) && /!root\.MAILBOX_ONLY/.test(read('shared/mailbox.js')));
  assert.ok(require('../tools/offline.js').build().shared.files.includes('back.html'));
});
console.log(passed + ' tests passed');
