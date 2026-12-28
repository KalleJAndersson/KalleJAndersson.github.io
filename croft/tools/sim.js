/* Balance bot: node croft/tools/sim.js
   A simple greedy farmer: pick, water, plant the best seed it can afford, dig if energy is left,
   fill orders, sell the rest when broke, buy the cheapest shop item it can, then sleep. */
'use strict';
var TC = require('../js/rules.js');

function bestSeed(s) {
  // Prefer seeds that someone asked for, then the priciest one it can afford many of.
  var asked = {};
  s.orders.forEach(function (o) { for (var id in o.want) asked[id] = 1; });
  var ids = TC.CROP_IDS.filter(function (id) { return TC.CROPS[id].seed * 2 <= s.coins; });
  ids.sort(function (a, b) { return (asked[b] || 0) - (asked[a] || 0) || TC.CROPS[b].sell / TC.CROPS[b].grow - TC.CROPS[a].sell / TC.CROPS[a].grow; });
  return ids[0] || 'carrot';
}

function playDay(s, letterKey) {
  var acts = 0, i;
  for (i = 0; i < s.tiles.length; i++) if (TC.plan(s, i).act === 'pick') { TC.tap(s, i); acts++; }
  for (i = 0; i < s.tiles.length; i++) if (TC.plan(s, i).act === 'water' && TC.tap(s, i).ok) acts++;
  for (var k = s.orders.length - 1; k >= 0; k--) if (TC.deliver(s, k).ok) acts++;
  if (letterKey && TC.sendLetter(s, letterKey).ok) acts++;
  if (s.coins < 12) TC.sellAll(s);
  s.seedSel = letterKey && !s.daily.done[letterKey] ? Object.keys(TC.dailyLetter(letterKey).want)[s.day % 2 ? 0 : Object.keys(TC.dailyLetter(letterKey).want).length - 1] : bestSeed(s);
  for (i = 0; i < s.tiles.length; i++) if (TC.plan(s, i).act === 'plant' && TC.tap(s, i).ok) { acts++; TC.tap(s, i); }
  for (i = 0; i < s.tiles.length && s.energy >= 3; i++) if (s.tiles[i].t === 'grass') { TC.tap(s, i); TC.tap(s, i); TC.tap(s, i); acts += 3; }
  var shop = Object.keys(TC.DECOR).concat(Object.keys(TC.UPGRADES))
    .filter(function (id) { return !s.decor[id] && !s.upg[id]; })
    .sort(function (a, b) { return (TC.DECOR[a] || TC.UPGRADES[a]).cost - (TC.DECOR[b] || TC.UPGRADES[b]).cost; });
  if (shop.length && s.coins > (TC.DECOR[shop[0]] || TC.UPGRADES[shop[0]]).cost + 15) { TC.buy(s, shop[0]); acts++; }
  // Scarecrows go where the dearest crop is in danger.
  s.guests.map(function (g, k) { var at = TC.target(s, g); return { k: k, worth: at < 0 ? 0 : TC.CROPS[s.tiles[at].c].sell }; })
    .sort(function (a, b) { return b.worth - a.worth; }).slice(0, TC.guards(s)).forEach(function (x) { TC.guard(s, x.k); acts++; });
  TC.sleep(s);
  return acts;
}

function run(seed, days, letterKey) {
  var s = TC.newSave(seed), allAt = 0, letterDay = 0, taps = 0;
  var total = Object.keys(TC.DECOR).length + Object.keys(TC.UPGRADES).length;
  for (var d = 0; d < days; d++) {
    taps += playDay(s, letterKey);
    if (letterKey && !letterDay && s.daily.done[letterKey]) letterDay = s.day - 1;
    if (!allAt && Object.keys(s.decor).length + Object.keys(s.upg).length === total) allAt = s.day;
  }
  return { s: s, allAt: allAt, letterDay: letterDay, tapsPerDay: taps / days };
}

if (require.main === module) {
  var all = [], letter = [], taps = 0, N = 40;
  for (var n = 0; n < N; n++) {
    var key = TC.dateKey(new Date(2026, 11, 17 + n));
    var r = run(n + 1, 80, key);
    all.push(r.allAt || 999); letter.push(r.letterDay || 999); taps += r.tapsPerDay;
  }
  all.sort(function (a, b) { return a - b; }); letter.sort(function (a, b) { return a - b; });
  console.log('days until whole shop bought, median', all[N >> 1], 'range', all[0], '-', all[N - 1]);
  console.log('days a brand-new croft needs for the daily letter, median', letter[N >> 1], 'max', letter[N - 1]);
  console.log('taps per day', (taps / N).toFixed(1));
}
module.exports = { run: run, playDay: playDay };
