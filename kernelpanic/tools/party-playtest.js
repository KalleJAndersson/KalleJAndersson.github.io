/*
 * Bomb maze party games: an automated party in headless Chromium over a local PeerJS server.
 * One phone hosts, one phone and one computer join. A phone reloads in the middle of a round, one leaves, and
 * the party is played to its end. The host's clock is moved forward so that it takes about a minute.
 *
 *   npm i peer playwright        (once, anywhere)
 *   node -e "require('peer').PeerServer({ port: 9000, host: '127.0.0.1', path: '/' })" &
 *   python3 -m http.server 8123  (from the site root)
 *   GAME=kernelpanic node kernelpanic/tools/party-playtest.js      (or GAME=todyefor; the two can run side by side)
 * Screenshots go to $SHOTS (default /tmp).
 */
const { chromium } = require('playwright'), assert = require('assert');
const GAME = process.env.GAME || 'kernelpanic', BASE = (process.env.BASE || 'http://localhost:8123/') + GAME + '/', SHOTS = process.env.SHOTS || '/tmp';
const PEER = '?peer=' + (process.env.PEER || '127.0.0.1:9000'), errors = [];
(async () => {
  const b = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
  async function device(name, phone) {
    const c = await b.newContext(phone ? { viewport: { width: 390, height: 760 }, hasTouch: true, isMobile: true } : { viewport: { width: 1000, height: 640 } }), p = await c.newPage(); p.setDefaultTimeout(12000);
    p.on('pageerror', e => errors.push(name + ': ' + e.message)); return p;
  }
  const mode = (p, m) => p.waitForFunction(x => window.__game && __game.mode() === x, m, { timeout: 15000 });
  const shot = (p, n) => p.screenshot({ path: SHOTS + '/' + GAME + '-party-' + n + '.png' });
  const ann = await device('Ann', true), bo = await device('Bo', true), cy = await device('Cy', false);
  await ann.goto(BASE + PEER); await ann.tap('#partyBtn'); await ann.fill('#name', 'Ann'); await ann.tap('#hostBtn');
  await ann.waitForSelector('#room:not([hidden])'); const code = await ann.textContent('#code'); console.log(GAME, 'room', code);
  await bo.goto(BASE + PEER + '#room=' + code); await bo.fill('#name', 'Bo'); await bo.tap('#joinBtn');
  await cy.goto(BASE + PEER); await cy.click('#partyBtn'); await cy.fill('#name', 'Cy'); await cy.fill('#type', code.toLowerCase()); await cy.click('#joinBtn');
  await ann.waitForFunction(() => document.querySelectorAll('#people .who').length === 3, null, { timeout: 15000 });
  await shot(ann, 'lobby'); await shot(bo, 'lobby-guest');
  await ann.tap('#go'); await mode(bo, 'guest'); await mode(cy, 'guest'); await ann.waitForFunction(() => __game.view().time > 0.2);
  // Cy walks with the keys and drops; the host sees it, and Cy's own picture agrees with the host's.
  const seat = await cy.evaluate(() => __game.me()), from = await ann.evaluate(i => ({ x: __game.view().P[i].x, y: __game.view().P[i].y }), seat);
  await cy.keyboard.down(from.x < 5 ? 'ArrowRight' : 'ArrowLeft'); await cy.waitForTimeout(500); await cy.keyboard.press('Space'); await cy.waitForTimeout(200);
  const there = await ann.evaluate(i => ({ x: __game.view().P[i].x, bombs: __game.view().B.filter(b => b.by === i).length }), seat), here = await cy.evaluate(i => __game.view().P[i].x, seat);
  assert.ok(Math.abs(there.x - from.x) > 0.6, 'Cy moved on the host'); assert.strictEqual(there.bombs, 1); assert.ok(Math.abs(there.x - here) < 0.6, 'both see the same: ' + there.x + ' ' + here);
  await cy.keyboard.up(from.x < 5 ? 'ArrowRight' : 'ArrowLeft');
  // Bo pulls the stick with a thumb.
  const boSeat = await bo.evaluate(() => __game.me()), b0 = await ann.evaluate(i => __game.view().P[i].y, boSeat), cdp = await bo.context().newCDPSession(bo), mid = await bo.evaluate(() => { const r = document.getElementById('stick').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [mid] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: mid.x + 2, y: mid.y + (b0 < 7 ? 40 : -40) }] });
  await bo.waitForTimeout(500); await shot(bo, 'round'); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  const b1 = await ann.evaluate(i => ({ y: __game.view().P[i].y, out: __game.view().P[i].out }), boSeat); assert.ok(b1.out || Math.abs(b1.y - b0) > 0.4, 'Bo moved: ' + b0 + ' ' + b1.y);
  await shot(cy, 'round-computer');
  // A reload: the computer plays Bo until Bo is back in the same seat.
  await bo.reload(); await ann.waitForFunction(i => !__game.view().P[i].person, boSeat, { timeout: 15000 });
  await bo.fill('#name', 'Bo'); await bo.tap('#joinBtn'); await mode(bo, 'guest'); assert.strictEqual(await bo.evaluate(() => __game.me()), boSeat); await ann.waitForFunction(i => __game.view().P[i].person || __game.view().over, boSeat);
  // To the end, with a clock that is moved forward.
  let rounds = 1, last = '';
  for (let i = 0; i < 200; i++) {
    await ann.evaluate(() => { const g = __game.view(); if (__game.mode() === 'host' && !g.over && g.time > 1) { if (g.rules.id === 'todyefor') g.left = Math.min(g.left, 0.5); else g.P.forEach((p, i) => { if (i !== __game.room().n % 2) p.out = true; }); } });
    const title = await bo.evaluate(() => document.getElementById('card').classList.contains('show') ? document.getElementById('cardTitle').textContent : '');
    if (title && title !== last) { console.log(GAME, title); if (!last) await shot(bo, 'result'); last = title; }
    if (/the party/.test(title)) break; if (!title && last) { last = ''; rounds++; }
    if (rounds === 2 && i % 40 === 5) await ann.evaluate(() => { const c = document.getElementById('main'); if (c.offsetParent) c.click(); });
    await ann.waitForTimeout(400);
  }
  assert.ok(/the party/.test(last), 'the party got a winner'); await shot(ann, 'winner');
  await ann.tap('#side'); await bo.waitForSelector('#room:not([hidden])'); await cy.click('#side').catch(() => {}); 
  await ann.tap('#leave'); await bo.waitForFunction(() => /over/.test(document.getElementById('err').textContent), null, { timeout: 15000 });
  assert.deepStrictEqual(errors, []); console.log(GAME, 'party: all good'); await b.close();
})().catch(e => { console.error(GAME, String(e.stack).slice(0, 700), errors); process.exit(1); });
