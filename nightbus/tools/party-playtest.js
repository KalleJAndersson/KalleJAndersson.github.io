/*
 * Night Bus party: automated playtest in headless Chromium over a local PeerJS server.
 * One phone hosts; three more phones and a shared screen join. It plays both modes with real
 * taps, uses every lifeline, reloads a phone in the middle of a game and prints what happened.
 *
 *   npm i peer playwright        (once, anywhere)
 *   node -e "require('peer').PeerServer({ port: 9000, host: '127.0.0.1', path: '/' })" &
 *   python3 -m http.server 8123  (from the site root)
 *   node nightbus/tools/party-playtest.js
 * MODE=all or MODE=pairs plays just one of them, so the two can run side by side.
 * Screenshots go to $SHOTS (default /tmp).
 */
const { chromium } = require('playwright');
const assert = require('assert');
const BASE = process.env.BASE || 'http://localhost:8123/nightbus/party.html';
const PEER = 'peer=' + (process.env.PEER || '127.0.0.1:9000');
const SHOTS = process.env.SHOTS || '/tmp';
const errors = [];
const phase = (p, ph) => p.waitForFunction(x => window.__party.view() && window.__party.view().phase === x, ph, { timeout: 90000 });
const view = p => p.evaluate(() => window.__party.view());

(async () => {
  const b = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
  async function device(name, size, url) {
    const ctx = await b.newContext(size), p = await ctx.newPage();
    p.on('pageerror', e => errors.push(name + ': ' + e.message));
    await p.goto(BASE + '?' + url + PEER);
    return p;
  }
  const PHONE = { viewport: { width: 390, height: 760 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 };
  const SMALL = { viewport: { width: 360, height: 600 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 };
  const shot = (p, n) => p.screenshot({ path: SHOTS + '/nightbus-' + n + '.png' });

  const host = await device('Ann', PHONE, '');
  await shot(host, 'home');
  await host.fill('#name', 'Ann'); await host.click('#hostBtn');
  await phase(host, 'lobby');
  const code = (await view(host)).code, phones = [host];
  for (const n of ['Bo', 'Cy', 'Di']) {
    const p = await device(n, n === 'Di' ? SMALL : PHONE, 'room=' + code + '&');
    await p.fill('#name', n); await p.click('#joinBtn'); await phase(p, 'lobby');
    phones.push(p);
  }
  const tv = await device('tv', { viewport: { width: 1280, height: 720 } }, 'room=' + code + '&');
  await tv.click('#tvBtn'); await phase(tv, 'lobby');
  await host.click('#nights button:has-text("5")');
  console.log('room', code, (await view(host)).players.length, 'players + shared screen');

  // Puts right (or all but `miss`) answers in with taps, like a person would.
  async function solve(p, miss = 0, only) {
    const todo = await p.evaluate(() => { const r = window.__party.ride(), b = window.__party.view().my.board;
      return r.answerSlots.map((id, i) => ({ id, i, there: b[i] === id || (r.cfg.ask !== 'seats' && b.includes(id)) })).filter(x => x.id && !x.there); });
    for (const x of todo.slice(0, todo.length - miss).filter((_, k) => only === undefined || k % 2 === only)) {
      await p.tap('#tray [data-id="' + x.id + '"]');
      if ((await view(p)).mode === 'pairs') await p.locator('#bus .win').nth(x.i).tap();
      await p.waitForFunction(id => window.__party.view().my.board.includes(id), x.id, { timeout: 5000 });
    }
  }
  const fits = p => p.evaluate(() => { const r = document.getElementById('readyBtn').getBoundingClientRect(), t = [...document.querySelectorAll('#tray button')].map(x => x.getBoundingClientRect());
    return { ready: r.bottom <= innerHeight, smallest: Math.round(Math.min(...t.map(x => x.height))), overlap: Math.max(...t.map(x => x.bottom)) > document.getElementById('lives').getBoundingClientRect().top + 1 }; });

  async function game(mode) {
    await host.click('[data-mode="' + mode + '"]');
    if (mode === 'pairs') {
      assert(await host.isDisabled('#startBtn'));
      await host.click('.person:has-text("Bo")');
      await host.waitForSelector('.person:has-text("Ann 🤝 Bo")');
    }
    await shot(host, mode + '-lobby'); await shot(tv, mode + '-lobby-tv');
    await host.click('#startBtn');
    const lives = ['fog', 'bump', 'peek', 'ticket'];
    for (let n = 0; n < 5; n++) {
      await phase(host, 'ready'); if (n < 2) await shot(phones[1], mode + n + '-ready');
      await phase(host, 'watch');
      if (n === 1) { await host.waitForTimeout(4200); await shot(host, mode + '1-watch'); await shot(phones[2], mode + '1-watch-solo'); await shot(tv, mode + '1-watch-tv'); }
      if (n === 2) { await host.waitForSelector('.walker.sneak, .never', { timeout: 60000 }).catch(() => 0); await host.waitForTimeout(350); await shot(host, mode + '2-sneak'); }
      await Promise.all(phones.concat(tv).map(p => phase(p, 'ask')));
      const [ann, bo, cy, di] = phones;
      if (n === 3) {
        // Di's phone reloads and must come back as the same player
        await di.reload(); await di.fill('#name', 'Di'); await di.click('#joinBtn'); await phase(di, 'ask');
        assert((await view(di)).my, 'Di is back on the same side');
      }
      await solve(cy, 1);
      if (n < 4) {
        await ann.tap('[data-life="' + lives[n] + '"]');
        await ann.waitForFunction(k => window.__party.view().my.used === k, lives[n]);
        await shot(lives[n] === 'peek' || lives[n] === 'ticket' ? ann : cy, mode + '-' + lives[n]);
      }
      if (n === 1 || n === 4) for (const p of phones) { const f = await fits(p); assert(f.ready && !f.overlap && f.smallest >= 34, JSON.stringify(f)); }
      if (n === 2) await ann.waitForTimeout(1500);
      if (mode === 'pairs') { await Promise.all([solve(ann, 0, 0), solve(bo, 0, 1)]); await solve(ann); }
      else { await solve(ann); await solve(bo, 1); }
      const sneak = await ann.evaluate(() => (window.__party.ride().sneak || {}).who);
      if (sneak) { await ann.tap('.sneakBtn'); await ann.waitForTimeout(80); if (n === 2) await shot(ann, mode + '-stowaway'); await ann.tap('#sneakPick button:has-text("' + sneak + '")'); await ann.waitForFunction(w => window.__party.view().my.accuse === w, sneak); }
      await shot(di, mode + n + '-ask-small'); await shot(ann, mode + n + '-ask'); if (n === 1) await shot(tv, mode + '1-ask-tv');
      await cy.waitForTimeout(100);
      for (const p of phones) if ((await view(p)).my.board.some(Boolean)) await p.tap('#readyBtn');
      if (n === 1) await phase(host, 'reveal');           // Di never answers: the clock has to end it
      else if ((await view(host)).phase === 'ask') { await solve(di, 1); if ((await view(di)).phase === 'ask') await di.tap('#readyBtn'); await phase(host, 'reveal'); }
      await host.waitForTimeout(500);
      console.log(mode, 'night', n + 1, (await view(host)).sides.map(s => s.names + ' ' + s.points + ' (' + s.last.right + '/' + s.last.of + ')').join(', '));
      await shot(host, mode + n + '-reveal'); if (n === 1) await shot(tv, mode + '1-reveal-tv');
      await host.click('#nextBtn');
    }
    await Promise.all(phones.concat(tv).map(p => phase(p, 'end')));
    await shot(host, mode + '-end'); await shot(tv, mode + '-end-tv');
    const s = (await view(host)).sides;
    assert(s[0].points === Math.max(...s.map(x => x.points)), 'the side that got everything right wins');
    await host.click('#againBtn'); await phase(host, 'lobby');
  }
  for (const m of (process.env.MODE || 'all,pairs').split(',')) await game(m);
  await b.close();
  console.log(errors.length ? errors : 'no page errors');
  process.exit(errors.length ? 1 : 0);
})().catch(e => { console.error(e, errors); process.exit(1); });
