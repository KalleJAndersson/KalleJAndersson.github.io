/*
 * Find Dermot: Hide & Seek Party: automated party playtest. One host screen and four phones play a whole game
 * in headless Chromium, over a local PeerJS server, and it prints what happened.
 * It covers: joining by room link, hiding (random look, a place, a spot), seeking with a wrong
 * tap first, a seeker who never finds him (the host ends the round), a phone reloading between
 * rounds (must come back as the same player), the hider's phone vanishing while dressing (the
 * host must notice and skip the turn), and the results screen.
 *
 *   npm i peer playwright        (once, anywhere)
 *   node -e "require('peer').PeerServer({ port: 9000, host: '127.0.0.1', path: '/' })" &
 *   python3 -m http.server 8123  (from the site root)
 *   node find-dermot-2/tools/playtest.js
 * Screenshots go to $SHOTS (default /tmp).
 */
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8123/find-dermot-2/';
const PEER = 'peer=' + (process.env.PEER || '127.0.0.1:9000');
const SHOTS = process.env.SHOTS || '/tmp';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
  const log = [];
  function watch(p, name) { p.on('pageerror', e => log.push(name + ' ERROR ' + e.message)); p.on('console', m => { if (m.type() === 'error') log.push(name + ' console ' + m.text()); }); }
  const hctx = await b.newContext({ viewport: { width: 1280, height: 720 } });
  const host = await hctx.newPage(); watch(host, 'host');
  await host.goto(BASE + '?' + PEER); await host.click('#btn-host');
  await host.waitForFunction(() => /^[A-Z]{4}$/.test(document.getElementById('h-code').textContent));
  const code = await host.textContent('#h-code');
  console.log('room', code);
  const names = ['Ann', 'Bo', 'Cy', 'Di'];
  const phones = [];
  for (const n of names) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true });
    const p = await ctx.newPage(); watch(p, n);
    await p.goto(BASE + '?room=' + code + '&' + PEER);
    await p.fill('#p-name', n); await p.click('#p-go');
    phones.push({ n, p, ctx });
  }
  await host.waitForFunction(() => document.getElementById('h-count').textContent === '4', null, { timeout: 15000 });
  console.log('4 joined');
  await host.screenshot({ path: SHOTS + '/fd2-lobby.png' });
  await host.click('#h-start');
  let rounds = 0;
  for (let r = 0; r < 4; r++) {
    // wait for dress phase
    await host.waitForFunction((r) => window.__host.S().phase === 'dress' && window.__host.S().round >= r || window.__host.S().phase === 'end', r, { timeout: 15000 });
    if (await host.evaluate(() => window.__host.S().phase) === 'end') break;
    r = await host.evaluate(() => window.__host.S().round);
    const hiderPid = await host.evaluate(() => window.__host.S().hider);
    let hider = null;
    for (const ph of phones) { if (await ph.p.evaluate(() => window.__phone && window.__phone.me())) { const me = await ph.p.evaluate(() => window.__phone.me()); if (me === hiderPid) hider = ph; } }
    console.log('round', r + 1, 'hider', hider && hider.n);
    if (r === 2) {
      // the hider's phone drops out while dressing: the host should skip their turn
      await hider.p.close();
      phones.splice(phones.indexOf(hider), 1);
      console.log('  hider left during dressing');
      continue;
    }
    await hider.p.click('#p-random'); await hider.p.click('#p-dress-done');
    await hider.p.click('.place >> nth=' + (r % 3));
    await sleep(300);
    await hider.p.evaluate(() => { const v = window.__phone.view; v.onTap(300 + Math.random() * 400, 450); });
    await hider.p.click('#p-hide-done');
    await host.waitForFunction(() => window.__host.S().phase === 'seek', null, { timeout: 8000 });
    if (r === 0) await hider.p.screenshot({ path: SHOTS + '/fd2-hider.png' });
    const seekers = phones.filter(x => x !== hider);
    await sleep(3600);
    if (r === 0) await seekers[0].p.screenshot({ path: SHOTS + '/fd2-seeker.png' });
    let i = 0;
    for (const s of seekers) {
      i++;
      if (r === 1 && i === seekers.length) { console.log('  ' + s.n + ' does not find him; host ends the round'); continue; }
      await s.p.evaluate(() => { const v = window.__phone.view, sk = window.__phone.seek(); v.onTap(5, sk.scene.h - 20); });
      await sleep(400 + 300 * i);
      await s.p.evaluate(() => { const v = window.__phone.view, sk = window.__phone.seek(); v.onTap(sk.scene.dermot.x, sk.scene.dermot.y - 20); });
    }
    if (r === 1) { await sleep(800); await host.click('#h-skip'); }
    await host.waitForFunction(() => window.__host.S().phase === 'reveal', null, { timeout: 10000 });
    const S = await host.evaluate(() => { const S = window.__host.S(); return { found: S.found, result: S.result }; });
    console.log('  reveal', JSON.stringify(S));
    if (r === 0) { await host.screenshot({ path: SHOTS + '/fd2-reveal.png' }); await seekers[0].p.screenshot({ path: SHOTS + '/fd2-phone-reveal.png' }); }
    rounds++;
    // a seeker reloads their phone between rounds: they should come back as the same player
    if (r === 0) {
      const s = seekers[0];
      await s.p.reload(); await sleep(2500);
      const count = await host.evaluate(() => window.__host.S().joinOrder.length);
      console.log('  after a phone reload the host has', count, 'players');
    }
    await host.click('#h-next');
  }
  await sleep(1500);
  const end = await host.evaluate(() => ({ phase: window.__host.S().phase, round: window.__host.S().round, order: window.__host.S().order.length, final: window.__host.S().final }));
  console.log('end', JSON.stringify(end).slice(0, 400));
  await host.screenshot({ path: SHOTS + '/fd2-end.png' });
  if (phones[0]) await phones[0].p.screenshot({ path: SHOTS + '/fd2-phone-end.png' });
  console.log(log.slice(0, 20).join('\n') || 'no errors');
  if (end.phase !== 'end') process.exitCode = 1;
  await b.close();
})().catch(e => { console.log('FAILED', e.message.split('\n')[0]); process.exit(1); });
