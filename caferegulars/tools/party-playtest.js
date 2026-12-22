/*
 * Café Regulars party: automated playtest in headless Chromium over a local PeerJS server.
 * One phone hosts; two more phones and a shared screen join. The crew serves with real taps,
 * a phone reloads in the middle of a day, the host takes a break, and then the café is left to close.
 *
 *   npm i peer playwright        (once, anywhere)
 *   node -e "require('peer').PeerServer({ port: 9000, host: '127.0.0.1', path: '/' })" &
 *   python3 -m http.server 8123  (from the site root)
 *   node caferegulars/tools/party-playtest.js
 * DAYS=6 stops after day 6 (default 2) and FROM=6 jumps straight to day 6. Screenshots go to $SHOTS (default /tmp).
 */
const { chromium } = require('playwright');
const assert = require('assert');
const BASE = process.env.BASE || 'http://localhost:8123/caferegulars/party.html';
const PEER = 'peer=' + (process.env.PEER || '127.0.0.1:9000');
const SHOTS = process.env.SHOTS || '/tmp', FROM = +(process.env.FROM || 1), DAYS = +(process.env.DAYS || Math.max(FROM, 2));
const errors = [];
const phase = (p, ph) => p.waitForFunction(x => window.__party.view() && window.__party.view().phase === x, ph, { timeout: 150000 });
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
  const shot = (p, n) => p.screenshot({ path: SHOTS + '/cafe-' + n + '.png' });

  const host = await device('Ann', PHONE, ''), phones = [host];
  await shot(host, 'home');
  await host.fill('#name', 'Ann'); await host.click('#hostBtn'); await phase(host, 'lobby');
  const code = (await view(host)).code;
  for (const n of ['Bo', 'Cy']) {
    const p = await device(n, n === 'Cy' ? SMALL : PHONE, 'room=' + code + '&');
    await p.fill('#name', n); await p.click('#joinBtn'); await phase(p, 'lobby');
    phones.push(p);
  }
  const tv = await device('tv', { viewport: { width: 1280, height: 720 } }, 'room=' + code + '&');
  await tv.click('#tvBtn'); await phase(tv, 'lobby');
  await host.waitForFunction(() => window.__party.view().players.length === 3);
  await shot(host, 'lobby'); await shot(tv, 'lobby-tv');
  await host.click('#startBtn');
  if (FROM > 1) await host.evaluate(n => { const s = window.__party.game().state(); s.phase = 'done'; s.day = n - 1; document.getElementById('nextBtn').click(); }, FROM);

  // What should be served now: the playtest looks into the host's game, the players would shout.
  const jobs = () => host.evaluate(() => {
    const g = window.__party.game();
    return g.today().guests.filter(x => x.st === 'wait').flatMap(x => x.order.filter(d => !x.got.includes(d)).map(d => ({ who: x.id, face: x.face, dish: d, pid: g.holder(d), part: g.view('x').guests.find(y => y.id === x.id).left / x.dur })));
  });
  const pids = async () => Object.fromEntries(await Promise.all(phones.map(async p => [(await view(p)).me, p])));
  let by = await pids();
  async function serve(j) {
    const p = by[j.pid];
    await p.locator('#tray [data-dish="' + j.dish + '"]').dispatchEvent('pointerdown');
    // The middle of the guest, wherever the guest is right now.
    const at = await p.evaluate(face => { const e = [...document.querySelectorAll('.guest')].find(x => x.querySelector('.face').textContent === face); if (!e) return null; const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + 45]; }, j.face);
    if (at) await p.touchscreen.tap(at[0], at[1]);
  }
  const fits = p => p.evaluate(() => {
    const t = [...document.querySelectorAll('#tray button')].map(x => x.getBoundingClientRect()), room = document.getElementById('room').getBoundingClientRect();
    return { bottom: Math.max(...t.map(x => x.bottom)) <= innerHeight, top: Math.min(...t.map(x => x.top)) >= room.bottom, smallest: Math.round(Math.min(...t.map(x => x.height))) };
  });

  let papers = false;
  for (let d = FROM; d <= DAYS; d++) {
    await phase(host, 'ready'); await host.waitForTimeout(350);
    await shot(host, 'day' + d + '-ready'); 
    await Promise.all(phones.concat(tv).map(p => phase(p, 'work')));
    for (const p of phones) { const f = await fits(p); assert(f.bottom && f.top && f.smallest >= 44, JSON.stringify(f)); }
    let shots = 0, reloaded = false;
    for (;;) {
      const v = await view(host);
      if (v.phase !== 'work') break;
      const told = [];
      for (const p of phones) if ((await view(p)).guests.some(g => g.say)) told.push(p);
      if (v.guests.filter(g => g.st === 'wait').length >= Math.min(3, d + 1) && told.length && shots < 1) {
        shots++;
        await shot(told[0], 'day' + d + '-ear'); await shot(phones.find(p => p !== told[0]), 'day' + d + '-other'); await shot(phones[2], 'day' + d + '-small'); await shot(tv, 'day' + d + '-tv');
      }
      if (v.papers && !papers) { papers = true; await host.waitForTimeout(400); await shot(host, 'papers'); }
      if (d === 2 && !reloaded) {
        reloaded = true;
        const cy = phones[2], me = (await view(cy)).me, had = (await view(cy)).tray;
        await cy.reload(); await cy.fill('#name', 'Cy'); await cy.click('#joinBtn'); await phase(cy, 'work');
        assert.strictEqual((await view(cy)).me, me); assert.deepStrictEqual((await view(cy)).tray, had);
        await host.click('#backBtn'); await phones[1].waitForFunction(() => window.__party.view().paused);
        await shot(phones[1], 'pause'); await shot(host, 'pause-host');
        await host.click('#stayBtn'); await phones[1].waitForFunction(() => !window.__party.view().paused);
      }
      const j = (await jobs()).filter(x => x.part < 0.7)[0];
      if (j) await serve(j);
      await host.waitForTimeout(120);
    }
    const v = await view(host);
    console.log('day', d, v.phase, 'hearts', v.hearts, 'happy', v.happy);
    assert.strictEqual(v.phase, 'done'); assert(v.hearts === 5 || d > 4);
    await host.waitForTimeout(350); await shot(host, 'day' + d + '-done');
    await host.click('#nextBtn');
  }
  // One wrong dish, one tap on somebody else's secret, and then nobody serves any more.
  await phase(host, 'work');
  await host.waitForFunction(() => window.__party.view().guests.some(g => g.st === 'wait'));
  const wrong = await host.evaluate(() => { const g = window.__party.game(), x = g.today().guests.find(y => y.st === 'wait'), d = g.today().menu.find(z => !x.order.includes(z)); return { face: x.face, dish: d, pid: g.holder(d) }; });
  await serve(wrong);
  await phones[1].waitForFunction(() => window.__party.view().news.some(x => x.kind === 'wrong')); await phones[1].waitForTimeout(250);
  await shot(phones[1], 'wrong');
  await Promise.all(phones.concat(tv).map(p => phase(p, 'end')));
  await shot(host, 'end'); await shot(tv, 'end-tv');
  assert.strictEqual(await host.textContent('#record'), '🏆 New record!');
  await host.click('#againBtn'); await phase(phones[1], 'lobby');
  await b.close();
  console.log(errors.length ? errors : 'no page errors');
  process.exit(errors.length ? 1 : 0);
})().catch(e => { console.error(e, errors); process.exit(1); });
