// Takes a screenshot of every game folder in this site and saves it as
// planner/thumbs/<folder>.jpg, which the planner shows on each game card.
//
//   node planner/tools/thumbs.js            only games without a thumbnail
//   node planner/tools/thumbs.js --all      redo every thumbnail
//   node planner/tools/thumbs.js sandcastle hanoi   just these folders
//
// Needs Playwright with Chromium. Run from anywhere; paths are relative to this file.
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright');

const SITE = path.resolve(__dirname, '..', '..');
const OUT = path.resolve(__dirname, '..', 'thumbs');
const SKIP = fs.readFileSync(path.join(OUT, 'skip.txt'), 'utf8')
  .split('\n').map(s => s.trim()).filter(s => s && !s.startsWith('#'));

const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.gif': 'image/gif', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf'
};

function serve() {
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    let file = path.join(SITE, p);
    if (!file.startsWith(SITE)) { res.writeHead(403); return res.end(); }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    fs.readFile(file, (err, buf) => {
      if (err) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream' });
      res.end(buf);
    });
  });
  return new Promise(r => server.listen(0, '127.0.0.1', () => r(server)));
}

function gameFolders() {
  return fs.readdirSync(SITE, { withFileTypes: true })
    .filter(d => d.isDirectory() && !d.name.startsWith('.') && !SKIP.includes(d.name))
    .filter(d => fs.existsSync(path.join(SITE, d.name, 'index.html')))
    .filter(d => !/<html[^>]* data-secret/.test(fs.readFileSync(path.join(SITE, d.name, 'index.html'), 'utf8')))   // a page that must not show up
    .map(d => d.name).sort();
}

(async () => {
  const args = process.argv.slice(2);
  const all = args.includes('--all');
  const named = args.filter(a => !a.startsWith('--'));
  const folders = (named.length ? named : gameFolders())
    .filter(f => all || named.length || !fs.existsSync(path.join(OUT, f + '.jpg')));
  if (!folders.length) { console.log('All games already have a thumbnail.'); return; }

  const server = await serve();
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch();
  // 1280x800 layout, saved at half size (640x400) to keep the files small.
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 0.5 });
  let failed = 0;
  for (const f of folders) {
    const page = await ctx.newPage();
    try {
      await page.goto(base + f + '/', { waitUntil: 'load', timeout: 20000 });
      await page.addStyleTag({ content: '.ta-tab { display: none !important; }' }); // the tab back to the arcade is not part of the game
      await page.waitForTimeout(2500); // let canvases and intros draw
      await page.screenshot({ path: path.join(OUT, f + '.jpg'), type: 'jpeg', quality: 72 });
      console.log('ok   ' + f);
    } catch (e) {
      failed++;
      console.log('FAIL ' + f + ': ' + e.message.split('\n')[0]);
    }
    await page.close();
  }
  await browser.close();
  server.close();
  if (failed) process.exitCode = 1;
})();
