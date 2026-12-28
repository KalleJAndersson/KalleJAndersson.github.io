// node shared/tests/bigscreen.test.js
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const B = require('../bigscreen.js');
// Phones, tablets and laptops are left alone.
[[360, 640], [820, 1180], [1180, 820], [1366, 1024], [1280, 800], [1366, 650], [1440, 820]].forEach(([w, h]) => assert.strictEqual(B.factor(w, h), 1, w + 'x' + h));
assert.strictEqual(B.factor(1920, 1080), 1.421);
assert.strictEqual(B.factor(2560, 1080), 1.421);
assert.strictEqual(B.factor(3840, 2160), 2.842);
assert.strictEqual(B.units('height: 100vh; width: min(92vw, 360px)', 0.5), 'height: 50vh; width: min(46vw, 360px)');
assert.strictEqual(B.units('top: calc(50dvh - 2vmin); left: -.5vw', 0.5), 'top: calc(25dvh - 1vmin); left: -0.25vw');
assert.strictEqual(B.units('background: url(a100vh.png); margin: 3px', 0.5), 'background: url(a100vh.png); margin: 3px');
assert.strictEqual(B.media('(min-width: 900px) and (pointer: coarse)', 2), '(min-width: 1800px) and (pointer: coarse)');
assert.strictEqual(B.media('(prefers-reduced-motion: reduce)', 2), '(prefers-reduced-motion: reduce)');
assert.strictEqual(B.media('(max-aspect-ratio: 1/1)', 2), '(max-aspect-ratio: 1/1)');
// Every page that follows the settings has it too, right after them.
const SITE = path.resolve(__dirname, '..', '..');
const pages = [];
fs.readdirSync(SITE, { withFileTypes: true }).forEach(d => {
  if (!d.isDirectory() || d.name[0] === '.' || d.name === 'planner') return;
  fs.readdirSync(path.join(SITE, d.name)).filter(f => /\.html$/.test(f)).forEach(f => pages.push(path.join(SITE, d.name, f)));
});
pages.forEach(p => {
  const html = fs.readFileSync(p, 'utf8');
  if (/shared\/settings\.js/.test(html)) assert.ok(/shared\/settings\.js"><\/script>\s*<script src="[^"]*shared\/bigscreen\.js"/.test(html), path.relative(SITE, p) + ' lacks shared/bigscreen.js after settings.js');
});
console.log('bigscreen: ok, ' + pages.length + ' pages');
