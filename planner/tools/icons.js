// Home screen icons and link previews in the VB Arcade look.
//
// For every game folder that has a thumbnail (planner/thumbs/<folder>.jpg) it makes
//   planner/thumbs/icons/<folder>.png   180x180 home screen icon (game picture + VB band)
//   planner/thumbs/cards/<folder>.jpg   1200x630 link preview (Messenger, WhatsApp, Slack ...)
// and puts the <link>/<meta> tags for them in <folder>/index.html (between the
// "VB icons" comments, so running it again just refreshes them).
//
//   node planner/tools/icons.js            only games that miss an icon, a card or the tags
//   node planner/tools/icons.js --all      redo every game
//   node planner/tools/icons.js croft      just these folders
//   node planner/tools/icons.js --brand    also redraw the VB Arcade icons in planner/icons/
//
// The planner-thumbnails workflow runs it after taking new thumbnails, so a new game
// gets its icon by itself. Needs Playwright with Chromium.
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const SITE_URL = 'https://kallejandersson.github.io';
const SITE = path.resolve(__dirname, '..', '..');
const THUMBS = path.resolve(__dirname, '..', 'thumbs');
const ICONS = path.join(THUMBS, 'icons');
const CARDS = path.join(THUMBS, 'cards');
const BRAND = path.resolve(__dirname, '..', 'icons');
const SKIP = fs.readFileSync(path.join(THUMBS, 'skip.txt'), 'utf8')
  .split('\n').map(s => s.trim()).filter(s => s && !s.startsWith('#'));
const FONT = fs.readFileSync(path.join(__dirname, 'fonts', 'silkscreen-400.woff2')).toString('base64');

const C = {
  pinkTop: '#ff7cc1', pink: '#ff53a6', pinkMid: '#e93587', coral: '#f8705a',
  shadow: '#9e0b52', star: '#fff36b', cyan: '#48b9d9', cream: '#ffece4', lime: '#a3c90f',
  edge: '#b4105e', light: '#ffd7ec'
};

// The VB Arcade's own icon and link preview are dark, like the arcade itself (dark look in the arcade's css/looks.css).
const D = {
  sky: 'radial-gradient(75% 60% at 50% 42%, rgba(255,83,166,.22), transparent), linear-gradient(#35204a, #221733 50%, #100f18)',
  shadow: '#0b0a12', neon: '#ff53a6', edge: '#0f0e16', line: '#6d4a86',
  glow: n => `0 0 ${n}px rgba(255,83,166,.95), 0 0 ${n * 3}px rgba(255,83,166,.6)`
};

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const unesc = s => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");

// A five-point star as an SVG, so it is sharp at every size.
function star(size, shadow, shade = C.shadow) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.4 : 1, a = Math.PI / 5 * i - Math.PI / 2;
    pts.push((50 + 50 * r * Math.cos(a)).toFixed(1) + ',' + (53 + 50 * r * Math.sin(a)).toFixed(1));
  }
  const o = shadow ? 7 : 0;
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${100 + o} ${106 + o}" style="display:block;overflow:visible">` +
    (shadow ? `<polygon points="${pts.join(' ')}" fill="${shade}" transform="translate(${o},${o})"/>` : '') +
    `<polygon points="${pts.join(' ')}" fill="${C.star}"/></svg>`;
}

const page = (w, h, body, css = '') => `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
@font-face { font-family: Pix; src: url(data:font/woff2;base64,${FONT}) format('woff2'); }
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body { width: ${w}px; height: ${h}px; overflow: hidden; background: transparent; }
.pix { font-family: Pix, monospace; color: #fff; }
.sky { background: linear-gradient(${C.pinkTop} 0%, ${C.pink} 49%, ${C.pinkMid} 51%, ${C.coral} 100%); }
.stripe { background: repeating-linear-gradient(90deg, ${C.cyan} 0 var(--s), ${C.cream} var(--s) calc(var(--s)*2), ${C.lime} calc(var(--s)*2) calc(var(--s)*3), ${C.cream} calc(var(--s)*3) calc(var(--s)*4)); }
${css}</style></head><body>${body}</body></html>`;

// VB Arcade app icon, drawn on a 512 box and scaled for the smaller sizes.
function brandIcon() {
  return page(512, 512, `
<div style="background:${D.sky};position:absolute;inset:0">
  <div style="position:absolute;left:0;right:0;top:22px;height:8px;background:${D.line};opacity:.75"></div>
  <div style="position:absolute;left:50%;top:62px;transform:translateX(-50%)">${star(200, true, D.shadow)}</div>
  <div class="pix" style="position:absolute;left:0;right:0;top:248px;text-align:center;font-size:178px;line-height:1;letter-spacing:6px;text-shadow:11px 11px 0 ${D.shadow}, ${D.glow(16)}">VB</div>
  <div class="stripe" style="filter:brightness(.72);--s:32px;position:absolute;left:0;right:0;bottom:30px;height:44px"></div>
  <div style="position:absolute;left:0;right:0;bottom:0;height:30px;background:${D.edge}"></div>
</div>`);
}

// Small tab icon: just the star and VB, chunky so it reads at 32px.
function brandFavicon() {
  return page(64, 64, `
<div style="background:${D.sky};position:absolute;inset:0;border-radius:12px;overflow:hidden">
  <div style="position:absolute;left:4px;top:4px">${star(24, false)}</div>
  <div class="pix" style="position:absolute;right:3px;bottom:5px;font-size:30px;line-height:1;text-shadow:0 0 5px ${D.neon}, 3px 3px 0 ${D.shadow}">VB</div>
  <div class="stripe" style="filter:brightness(.72);--s:6px;position:absolute;left:0;right:0;bottom:0;height:5px"></div>
</div>`);
}

// VB Arcade link preview: the logo above a row of game pictures.
function brandCard(thumbs) {
  const pics = thumbs.map((t, i) => `<img src="${t}" style="width:262px;height:164px;object-fit:cover;border:5px solid #ffd6ec;
    box-shadow:${D.glow(9)};transform:rotate(${[-4, 3, -2, 4][i % 4]}deg)">`).join('');
  return page(1200, 630, `
<div style="background:${D.sky};position:absolute;inset:0">
  <div style="position:absolute;left:0;right:0;top:26px;height:8px;background:${D.line};opacity:.75"></div>
  <div style="position:absolute;left:0;right:0;top:84px;display:flex;justify-content:center;align-items:center;gap:34px">
    ${star(150, true, D.shadow)}
    <div class="pix" style="font-size:128px;line-height:1;letter-spacing:4px;text-shadow:9px 9px 0 ${D.shadow}, ${D.glow(12)}">VB Arcade</div>
  </div>
  <div style="position:absolute;left:0;right:0;top:300px;display:flex;justify-content:center;gap:30px">${pics}</div>
  <div class="stripe" style="filter:brightness(.72);--s:40px;position:absolute;left:0;right:0;bottom:30px;height:46px"></div>
  <div style="position:absolute;left:0;right:0;bottom:0;height:30px;background:${D.edge}"></div>
</div>`);
}

// Game home screen icon: the game's picture with a VB band along the bottom.
function gameIcon(thumb) {
  return page(180, 180, `
<div style="position:absolute;inset:0;background:${C.pink}">
  <div style="position:absolute;left:0;top:0;width:180px;height:132px;overflow:hidden">
    <img src="${thumb}" style="width:180px;height:132px;object-fit:cover;transform:scale(1.3);transform-origin:50% 45%"></div>
  <div class="sky" style="position:absolute;left:0;right:0;top:128px;height:40px;display:flex;align-items:center;justify-content:center;gap:9px;
    border-top:3px solid ${C.light}">
    ${star(26, true)}<span class="pix" style="font-size:26px;line-height:1;text-shadow:3px 3px 0 ${C.shadow}">VB</span>
  </div>
  <div class="stripe" style="--s:12px;position:absolute;left:0;right:0;bottom:0;height:12px"></div>
</div>`);
}

// Game link preview: VB Arcade bar on top, the game picture and its name below.
function gameCard(thumb, name) {
  // Silkscreen letters are about 0.8em wide: keep the longest word on one line.
  const longest = Math.max(...name.split(/\s+/).map(w => w.length));
  const size = Math.min(name.length > 22 ? 64 : name.length > 14 ? 76 : 92, Math.floor(420 / (longest * 0.82)));
  return page(1200, 630, `
<div style="position:absolute;inset:0;background:#fff0f7">
  <div class="sky" style="position:absolute;left:0;right:0;top:0;height:104px;display:flex;align-items:center;gap:20px;padding-left:40px">
    ${star(62, true)}<span class="pix" style="font-size:54px;letter-spacing:2px;text-shadow:5px 5px 0 ${C.shadow}">VB Arcade</span>
  </div>
  <div class="stripe" style="--s:24px;position:absolute;left:0;right:0;top:104px;height:22px"></div>
  <img src="${thumb}" style="position:absolute;left:44px;top:168px;width:640px;height:400px;object-fit:cover;border:8px solid #fff;
    box-shadow:12px 12px 0 ${C.shadow};transform:rotate(-2deg)">
  <div style="position:absolute;left:730px;right:40px;top:160px;bottom:40px;display:flex;flex-direction:column;justify-content:center;gap:40px">
    <div class="pix" style="color:#c2136b;font-size:${size}px;line-height:1.05;text-shadow:5px 5px 0 #ffc6e2;overflow-wrap:break-word">${esc(name)}</div>
    <div class="pix" style="align-self:flex-start;background:${C.star};color:${C.shadow};font-size:44px;padding:14px 30px 16px;border:5px solid ${C.shadow};
      box-shadow:7px 7px 0 ${C.shadow}">&#9654; Play</div>
  </div>
</div>`);
}

// Two games called Find Dermot would look the same on a home screen.
const FULL_NAMES = { 'find-dermot-2': 'Find Dermot: Hide & Seek Party' };
function gameName(html, folder) {
  if (FULL_NAMES[folder]) return FULL_NAMES[folder];
  const m = html.match(/<title>([^<]*)<\/title>/i);
  const t = m ? unesc(m[1]).trim() : folder;
  return t.split(/ · | – | - |: | \(/)[0].trim() || folder;
}

const START = '<!-- VB icons (planner/tools/icons.js) -->';
const END = '<!-- /VB icons -->';

// Short fingerprint of the thumbnail: changes the icon URLs (so phones fetch the new
// one) and tells this script to redraw when a screenshot is retaken.
const version = thumb => require('crypto').createHash('sha1').update(fs.readFileSync(thumb)).digest('hex').slice(0, 8);

function tags(folder, name, v) {
  return [START,
    `<link rel="icon" type="image/png" sizes="32x32" href="/planner/icons/vb-32.png">`,
    `<link rel="icon" type="image/png" sizes="180x180" href="/planner/thumbs/icons/${folder}.png?v=${v}">`,
    `<link rel="apple-touch-icon" href="/planner/thumbs/icons/${folder}.png?v=${v}">`,
    `<meta name="apple-mobile-web-app-title" content="${esc(name)}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="VB Arcade">`,
    `<meta property="og:title" content="${esc(name)}">`,
    `<meta property="og:url" content="${SITE_URL}/${folder}/">`,
    `<meta property="og:image" content="${SITE_URL}/planner/thumbs/cards/${folder}.jpg?v=${v}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    END].join('\n  ');
}

// Puts the tags in the page's <head>; returns true if the file changed.
function patchHtml(folder, name, v) {
  const file = path.join(SITE, folder, 'index.html');
  const html = fs.readFileSync(file, 'utf8');
  const block = tags(folder, name, v);
  let out;
  const a = html.indexOf(START), b = html.indexOf(END);
  if (a >= 0 && b > a) out = html.slice(0, a) + block + html.slice(b + END.length);
  else out = html.replace(/(\n?)([ \t]*)<\/head>/i, (m, nl, ind) => `${nl}  ${block}\n${ind}</head>`);
  if (out === html) return false;
  fs.writeFileSync(file, out);
  return true;
}

function gameFolders() {
  return fs.readdirSync(SITE, { withFileTypes: true })
    .filter(d => d.isDirectory() && !d.name.startsWith('.') && !d.name.startsWith('_') && !SKIP.includes(d.name))
    .filter(d => fs.existsSync(path.join(SITE, d.name, 'index.html')))
    .filter(d => !/<html[^>]* data-secret/.test(fs.readFileSync(path.join(SITE, d.name, 'index.html'), 'utf8')))   // a page that must not show up
    .filter(d => fs.existsSync(path.join(THUMBS, d.name + '.jpg')))
    .map(d => d.name).sort();
}

const dataUrl = file => 'data:image/jpeg;base64,' + fs.readFileSync(file).toString('base64');

async function shoot(browser, html, w, h, scale, out, type) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
  const p = await ctx.newPage();
  await p.setContent(html, { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: out, type, quality: type === 'jpeg' ? 84 : undefined, omitBackground: type === 'png' });
  await ctx.close();
}

(async () => {
  const args = process.argv.slice(2);
  const all = args.includes('--all');
  const named = args.filter(a => !a.startsWith('--'));
  const folders = named.length ? named : gameFolders();
  fs.mkdirSync(ICONS, { recursive: true });
  fs.mkdirSync(CARDS, { recursive: true });
  const browser = await chromium.launch();

  if (args.includes('--brand')) {
    fs.mkdirSync(BRAND, { recursive: true });
    for (const [px, name] of [[512, 'vb-512.png'], [192, 'vb-192.png'], [180, 'vb-180.png']]) {
      await shoot(browser, brandIcon(), 512, 512, px / 512, path.join(BRAND, name), 'png');
    }
    await shoot(browser, brandFavicon(), 64, 64, 0.5, path.join(BRAND, 'vb-32.png'), 'png');
    const pick = ['croft', 'queensgarden', 'mazerunner', 'hanoi'].map(f => path.join(THUMBS, f + '.jpg')).filter(fs.existsSync);
    await shoot(browser, brandCard(pick.map(dataUrl)), 1200, 630, 1, path.join(BRAND, 'vb-card.jpg'), 'jpeg');
    console.log('ok   VB Arcade icons in planner/icons/');
  }

  let made = 0;
  for (const f of folders) {
    const thumb = path.join(THUMBS, f + '.jpg');
    const html = path.join(SITE, f, 'index.html');
    if (!fs.existsSync(thumb) || !fs.existsSync(html)) { console.log('skip ' + f + ' (no thumbnail or index.html)'); continue; }
    const icon = path.join(ICONS, f + '.png'), card = path.join(CARDS, f + '.jpg');
    const htmlText = fs.readFileSync(html, 'utf8');
    const name = gameName(htmlText, f);
    const v = version(thumb);
    // Redraw when asked, when missing, or when the thumbnail changed since the last drawing.
    if (all || named.length || !fs.existsSync(icon) || !fs.existsSync(card) || !htmlText.includes(`/${f}.png?v=${v}"`)) {
      const src = dataUrl(thumb);
      await shoot(browser, gameIcon(src), 180, 180, 1, icon, 'png');
      await shoot(browser, gameCard(src, name), 1200, 630, 1, card, 'jpeg');
      made++;
    }
    const changed = patchHtml(f, name, v);
    if (changed) console.log('ok   ' + f + ' (' + name + ')');
  }
  await browser.close();
  console.log(made ? `Drew icons for ${made} game(s).` : 'All games already have icons.');
})();
