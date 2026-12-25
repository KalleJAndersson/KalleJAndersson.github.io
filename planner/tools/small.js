// Makes the small game pictures the arcade shows on its cards: planner/thumbs/small/<folder>.webp (400x250),
// from planner/thumbs/<folder>.jpg. About a third of the size, so they show quickly on a phone.
//
//   node planner/tools/small.js
//
// Only new or changed pictures are made: small/from.json remembers which picture each small one came from.
// Needs Playwright with Chromium. Run from anywhere; paths are relative to this file.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const THUMBS = path.resolve(__dirname, '..', 'thumbs');
const OUT = path.join(THUMBS, 'small');
const LIST = path.join(OUT, 'from.json');

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const had = fs.existsSync(LIST) ? JSON.parse(fs.readFileSync(LIST, 'utf8')) : {};
  const from = {}, todo = [];
  for (const f of fs.readdirSync(THUMBS).filter(f => f.endsWith('.jpg')).sort()) {
    const name = f.slice(0, -4), buf = fs.readFileSync(path.join(THUMBS, f));
    from[name] = crypto.createHash('sha1').update(buf).digest('hex').slice(0, 12);
    if (had[name] !== from[name] || !fs.existsSync(path.join(OUT, name + '.webp'))) todo.push([name, buf]);
  }
  // Pictures of games that are gone
  for (const f of fs.readdirSync(OUT)) if (f.endsWith('.webp') && !from[f.slice(0, -5)]) fs.unlinkSync(path.join(OUT, f));

  if (todo.length) {
    const browser = await require('playwright').chromium.launch();
    const page = await browser.newPage();
    for (const [name, buf] of todo) {
      const url = await page.evaluate(async src => {
        const img = new Image();
        img.src = src;
        await img.decode();
        const c = document.createElement('canvas');
        c.width = 400; c.height = 250;
        const x = c.getContext('2d');
        x.imageSmoothingQuality = 'high';
        x.drawImage(img, 0, 0, 400, 250);
        return c.toDataURL('image/webp', 0.75);
      }, 'data:image/jpeg;base64,' + buf.toString('base64'));
      fs.writeFileSync(path.join(OUT, name + '.webp'), Buffer.from(url.split(',')[1], 'base64'));
    }
    await browser.close();
  }
  fs.writeFileSync(LIST, JSON.stringify(from, null, 1) + '\n');
  console.log(todo.length + ' small pictures made, ' + Object.keys(from).length + ' in all.');
})();
