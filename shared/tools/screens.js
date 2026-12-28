// Opens games on the sizes of real phones and tablets, plays past the first
// screens and reports what is cut off, covered or too small to tap.
//
//   node shared/tools/screens.js                 every game
//   node shared/tools/screens.js quilt hanoi     just these folders (a page works too: nightbus/party.html)
//   --out=/tmp/screens   where the pictures and report.json go
//   --only=small,tablet  just these screens
//   --desktop            computer screens with a mouse instead: Steam Deck, laptop, full HD, ultrawide
//   --text               with bigger text (the setting in the arcade)
//   --steps=4            how many buttons to press after the title
//
// For each game it saves <folder>.jpg: one column per screen, one row per step.
// The report can't see inside a canvas, so look at the pictures too.
// Needs Playwright with Chromium.
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright');

const SITE = path.resolve(__dirname, '..', '..');
// The part of the screen a page gets while the browser's own bars are showing.
const SCREENS = {
  small: { w: 360, h: 560, sw: 360, sh: 640 },    // small Android phone
  normal: { w: 390, h: 664, sw: 390, sh: 844 },   // normal phone
  large: { w: 430, h: 739, sw: 430, sh: 932 },    // large phone
  folded: { w: 344, h: 760, sw: 344, sh: 882 },   // foldable, closed
  unfolded: { w: 690, h: 750, sw: 690, sh: 829 }, // foldable, open
  tablet: { w: 820, h: 1106, sw: 820, sh: 1180 }
};
const TURNED = {  // for games with <html data-phone="landscape">
  small: { w: 640, h: 304, sw: 640, sh: 360 },
  normal: { w: 750, h: 342, sw: 844, sh: 390 },
  large: { w: 814, h: 382, sw: 932, sh: 430 },
  folded: { w: 760, h: 300, sw: 882, sh: 344 },
  unfolded: { w: 829, h: 610, sw: 829, sh: 690 },
  tablet: { w: 1180, h: 746, sw: 1180, sh: 820 }
};
const DESKTOP = {  // the whole window, as in an app from a store
  deck: { w: 1280, h: 800 }, laptop: { w: 1366, h: 650 }, hd: { w: 1920, h: 1080 }, ultrawide: { w: 2560, h: 1080 }
};
const MIN_TAP = 32;

const args = process.argv.slice(2);
const opt = (n, d) => { const a = args.find(x => x.startsWith('--' + n + '=')); return a ? a.split('=')[1] : d; };
const OUT = path.resolve(opt('out', '/tmp/screens'));
const STEPS = +opt('steps', 4);
const DESK = args.includes('--desktop');
const ONLY = opt('only', '') ? opt('only', '').split(',') : Object.keys(DESK ? DESKTOP : SCREENS);

const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2'
};
function serve() {
  const server = http.createServer((req, res) => {
    let file = path.join(SITE, decodeURIComponent(req.url.split('?')[0]));
    if (!file.startsWith(SITE)) { res.writeHead(403); return res.end(); }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    fs.readFile(file, (err, buf) => {
      if (err) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
      res.end(buf);
    });
  });
  return new Promise(r => server.listen(0, '127.0.0.1', () => r(server)));
}

// Runs in the page: everything that does not fit.
function audit([MIN, W, H]) {
  // W and H are the real screen: innerWidth grows when a page is too wide for a phone.
  const big = (window.BigScreen || {}).z || 1; W = Math.floor(W / big); H = Math.floor(H / big);   // shared/bigscreen.js
  const out = [];
  const name = el => {
    const c = typeof el.className === 'string' ? el.className.trim().split(/\s+/).filter(Boolean).slice(0, 2).join('.') : '';
    const t = (el.innerText || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 24);
    return el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (c ? '.' + c : '') + (t ? ' "' + t + '"' : '');
  };
  const shown = el => {
    if (!el.getClientRects().length) return false;
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.visibility === 'hidden' || +s.opacity < 0.05) return false;
    }
    return true;
  };
  // Can the player scroll to it, and how far? Returns what is left out of reach.
  const scroller = (el, axis) => {
    for (let e = el.parentElement; e; e = e.parentElement) {
      if (getComputedStyle(e).position === 'fixed') {
        const s = getComputedStyle(e);
        return /auto|scroll/.test(axis === 'y' ? s.overflowY : s.overflowX);
      }
      if (e === document.body || e === document.documentElement) break;
      const s = getComputedStyle(e);
      if (/auto|scroll/.test(axis === 'y' ? s.overflowY : s.overflowX)) return true;
    }
    if (getComputedStyle(el).position === 'fixed') return false;
    const root = getComputedStyle(document.documentElement), body = getComputedStyle(document.body);
    const o = axis === 'y' ? [root.overflowY, body.overflowY] : [root.overflowX, body.overflowX];
    return !o.includes('hidden') && !o.includes('clip');
  };
  const stuck = el => {
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) if (/fixed|sticky/.test(getComputedStyle(e).position)) return true;
    return false;
  };
  const se = document.scrollingElement;
  if (se.scrollWidth / big > W + 1) out.push('SIDEWAYS page is ' + Math.round(se.scrollWidth / big) + ' wide on ' + W);
  const taps = [...document.querySelectorAll('button,a[href],input,select,[role=button],[onclick],summary')].filter(shown);
  for (const el of taps) {
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    if (el.disabled) continue;
    // Tall tabs at the edge of the screen (the 🏆) are easy to hit although they are narrow.
    if (el.type !== 'checkbox' && el.type !== 'radio' && (r.width < MIN || r.height < MIN) && !(r.height >= 44 && r.width >= 28))
      out.push('SMALL ' + name(el) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
    const cut = Math.max(-r.left, r.right - W), cutY = Math.max(-r.top, r.bottom - H);
    if (cut > 3 && !scroller(el, 'x')) out.push('CUT-X ' + name(el) + ' by ' + Math.round(cut));
    if (cutY > 3 && !scroller(el, 'y')) out.push('CUT-Y ' + name(el) + ' by ' + Math.round(cutY));
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (x > 0 && y > 0 && x < W && y < H) {
      const top = document.elementFromPoint(x, y);
      // The guide's bubble goes away, and what scrolls under a fixed bar can be scrolled out again.
      if (top && !el.contains(top) && !top.contains(el) && !top.closest('[class^=g-]') && !(scroller(el, 'y') && stuck(top) && !stuck(el))) {
        const tr = top.getBoundingClientRect();
        if (tr.width * tr.height < W * H * 0.6) out.push('COVERED ' + name(el) + ' by ' + name(top));
      }
    }
  }
  // Text that is cut off at the side of the screen or by its own box.
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set();
  while (walk.nextNode()) {
    const el = walk.currentNode.parentElement;
    if (!walk.currentNode.nodeValue.trim() || seen.has(el) || /SCRIPT|STYLE/.test(el.tagName) || !shown(el)) continue;
    seen.add(el);
    const range = document.createRange(); range.selectNodeContents(el);
    const r = range.getBoundingClientRect();
    if (!r.width) continue;
    if ((r.right > W + 3 || r.left < -3) && !scroller(el, 'x')) out.push('TEXT-X ' + name(el));
    if ((r.bottom > H + 3 || r.top < -3) && !scroller(el, 'y')) out.push('TEXT-Y ' + name(el));
    for (let e = el, i = 0; e && e !== document.body && i < 3; e = e.parentElement, i++) {
      const s = getComputedStyle(e), b = e.getBoundingClientRect();
      if (/hidden|clip/.test(s.overflowX) && (r.right > b.right + 3 || r.left < b.left - 3)) { out.push('CLIPPED ' + name(el)); break; }
      if (/hidden|clip/.test(s.overflowY) && (r.bottom > b.bottom + 5 || r.top < b.top - 5)) { out.push('CLIPPED ' + name(el)); break; }
    }
  }
  return [...new Set(out)];
}

// Runs in the page: marks the button most likely to lead into the game.
function pick(done) {
  const NO = /leader|lb-|mg-|ws-|share|daily|today|mute|sound|music|how to|så spelar|name|reset|friend|badge|quit|home|menu|party|expert|show me|trophy|settings|back|undo|skip|full|close/i;
  const YES = [/^[^a-z]*(play|start|begin|spela|starta|go|open)\b/i, /play|start|begin|spela/i, /new game|continue|next|ok\b|got it|ready|let's|fortsätt|nästa/i, /^\D{0,3}1\b/];
  let best = null, score = 0;
  for (const el of document.querySelectorAll('button,a[href="#"],[role=button],.level,.lvl')) {
    const r = el.getBoundingClientRect();
    if (r.width < 8 || r.height < 8 || el.disabled) continue;
    const t = (el.innerText || el.getAttribute('aria-label') || '').trim();
    if (NO.test(t + ' ' + el.id + ' ' + el.className)) continue;
    const s = getComputedStyle(el);
    if (s.visibility === 'hidden' || +s.opacity < 0.2 || s.pointerEvents === 'none') continue;
    const at = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), r.top + r.height / 2);
    if (r.top + r.height / 2 < innerHeight && r.top >= 0 && at && !el.contains(at) && !at.contains(el)) continue;
    let k = YES.findIndex(y => y.test(t));
    if (k < 0 && /\b(big|go|primary|qs-go)\b/.test(el.className)) k = 4;
    if (k < 0 && r.width > 100 && r.height > 40 && !done.length) k = 4.5;
    if (k < 0) continue;
    const key = t + '|' + el.id;
    if (done.includes(key)) continue;
    const v = 10 - k * 2 + Math.min(1, r.width * r.height / 20000);
    if (v > score) { score = v; best = el; }
  }
  document.querySelectorAll('[data-screens-go]').forEach(e => e.removeAttribute('data-screens-go'));
  if (!best) return null;
  best.setAttribute('data-screens-go', '1');
  return (best.innerText || best.getAttribute('aria-label') || '').trim() + '|' + best.id;
}

async function run(browser, base, game, size, screen, isLand) {
  const ctx = await browser.newContext({
    viewport: { width: screen.w, height: screen.h }, screen: { width: screen.sw || screen.w, height: screen.sh || screen.h },
    isMobile: !DESK, hasTouch: !DESK, deviceScaleFactor: 1, serviceWorkers: 'block'
  });
  // A secret page only opens for a player whose door is open (shared/secretdoor.js), or who has met Grandma (shared/granny.js).
  if (/<html[^>]* data-secret/.test(fs.readFileSync(path.join(SITE, /\.html$/.test(game) ? game : game + '/index.html'), 'utf8'))) await ctx.addInitScript(() => { localStorage.setItem('mb.room', '{"door":3}'); localStorage.setItem('mb.granny', '{"met":"2026-12-28"}'); });
  if (args.includes('--text')) await ctx.addInitScript(() => localStorage.setItem('mb.settings', '{"text":true,"at":1}'));
  const page = await ctx.newPage();
  const rows = [], done = [], errors = [];
  page.on('pageerror', e => errors.push('ERROR ' + e.message.slice(0, 120)));
  page.on('dialog', d => d.dismiss().catch(() => {}));
  try {
    await page.goto(base + game + (/\.html/.test(game) ? '' : '/'), { waitUntil: 'load', timeout: 30000 });
    await page.waitForTimeout(1100);
    for (let i = 0; i <= STEPS; i++) {
      const found = await page.evaluate(audit, [DESK ? 20 : MIN_TAP, screen.w, screen.h]);
      rows.push({ step: i ? done[i - 1] : 'title', found, shot: await page.screenshot({ type: 'jpeg', quality: 70 }) });
      const next = await page.evaluate(pick, done);
      if (!next || i === STEPS) break;
      done.push(next);
      await page[DESK ? 'click' : 'tap']('[data-screens-go]', { timeout: 2500 }).catch(() => page.evaluate(() => {
        const e = document.querySelector('[data-screens-go]'); if (e) e.click();
      }));
      await page.waitForTimeout(1100);
    }
  } catch (e) { errors.push('FAILED ' + e.message.split('\n')[0]); }
  await ctx.close();
  return { game, size, screen, rows, errors };
}

async function sheet(browser, game, runs) {
  const page = await browser.newPage({ viewport: { width: 1500, height: 800 } });
  const n = Math.max(...runs.map(r => r.rows.length));
  let html = '<body style="margin:0;background:#333;color:#fff;font:12px sans-serif"><table cellspacing=6><tr>' +
    runs.map(r => '<td>' + r.size + ' ' + r.screen.w + 'x' + r.screen.h).join('');
  for (let i = 0; i < n; i++) html += '<tr>' + runs.map(r => '<td valign=top>' + (r.rows[i]
    ? '<img height=' + (r.screen.w > r.screen.h ? 200 : 400) + ' src="data:image/jpeg;base64,' + r.rows[i].shot.toString('base64') + '">' : '')).join('');
  await page.setContent(html + '</table>');
  await (await page.$('table')).screenshot({ path: path.join(OUT, game.replace(/\W+/g, '-') + '.jpg'), type: 'jpeg', quality: 75 });
  await page.close();
}

(async () => {
  const skip = fs.readFileSync(path.join(SITE, 'planner/thumbs/skip.txt'), 'utf8').split('\n').map(s => s.trim());
  const named = args.filter(a => !a.startsWith('--'));
  const games = named.length ? named : fs.readdirSync(SITE).filter(d => !skip.includes(d) && !/^[._]/.test(d) &&
    fs.existsSync(path.join(SITE, d, 'index.html')) && fs.existsSync(path.join(SITE, d, 'js')));
  fs.mkdirSync(OUT, { recursive: true });
  const server = await serve(), base = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch();
  const report = {};
  // Eight pages at a time: they mostly wait.
  const jobs = [], byGame = {};
  for (const game of games) {
    const file = path.join(SITE, /\.html/.test(game) ? game : game + '/index.html');
    const land = /data-phone="landscape"/.test(fs.readFileSync(file, 'utf8'));
    byGame[game] = [];
    ONLY.forEach((size, i) => jobs.push(async () => {
      byGame[game][i] = await run(browser, base, game, size, (DESK ? DESKTOP : land ? TURNED : SCREENS)[size]);
      if (byGame[game].filter(Boolean).length === ONLY.length) await finish(game, byGame[game]);
    }));
  }
  async function finish(game, runs) {
    await sheet(browser, game, runs);
    // One line per problem, with the steps and screens it shows on.
    const lines = {};
    const add = (k, step, size) => {
      const l = lines[k] = lines[k] || { steps: new Set(), sizes: {} };
      l.steps.add(step); l.sizes[size.split(':')[0]] = size;
    };
    for (const r of runs) {
      r.errors.forEach(e => add(e, '-', r.size));
      r.rows.forEach((row, i) => row.found.forEach(f => {
        const m = f.match(/ (?:by )?(\d+(?:x\d+)?)$/);
        add(m ? f.slice(0, m.index) : f, i, r.size + (m ? ':' + m[1] : ''));
      }));
      delete byGame[game];
    }
    report[game] = Object.keys(lines).map(k => [...lines[k].steps].join('') + ' ' + k + '  [' + Object.values(lines[k].sizes).join(' ') + ']');
    console.log('\n## ' + game + '  (' + runs.map(r => r.rows.length).join('/') + ' steps)\n' + (report[game].join('\n') || 'fits'));
  }
  await Promise.all([1, 2, 3, 4, 5, 6, 7, 8].map(async () => { for (let j; (j = jobs.shift());) await j(); }));
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 1));
  await browser.close(); server.close();
})();
