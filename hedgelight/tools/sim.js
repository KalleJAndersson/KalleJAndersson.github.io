/* Balance bots. Run: node hedgelight/tools/sim.js
   "kite" steers away from nearby moths and toward dewdrops (a fair player);
   "idle" stands still (should always lose). */
'use strict';
var HL = require('../js/rules.js');

function kite(g) {
  var p = g.p, ax = 0, ay = 0;
  g.foes.forEach(function (f) {
    var dx = p.x - f.x, dy = p.y - f.y, d2 = dx * dx + dy * dy;
    if (d2 < 170 * 170) { var w = (f.type === 'boss' ? 4 : 1) / Math.max(d2, 100); ax += dx * w; ay += dy * w; }
  });
  var best = null, bd = 1e9;
  g.drops.forEach(function (d) { var e = (d.x - p.x) * (d.x - p.x) + (d.y - p.y) * (d.y - p.y); if (e < bd) { bd = e; best = d; } });
  if (best && bd < 250 * 250) { var l = Math.sqrt(bd) || 1; ax += (best.x - p.x) / l * 0.012; ay += (best.y - p.y) / l * 0.012; }
  var m = Math.sqrt(ax * ax + ay * ay);
  return m ? { x: ax / m, y: ay / m } : { x: 0, y: 0 };
}
var PREF = ['glow', 'spark', 'flies', 'ember', 'quills', 'coals', 'wick', 'paws', 'dew', 'flame', 'heart', 'snack'];
function pick(g, rnd) {
  if (rnd) return Math.floor(Math.random() * g.offer.length);
  var bi = 0;
  g.offer.forEach(function (k, i) { if (PREF.indexOf(k) < PREF.indexOf(g.offer[bi])) bi = i; });
  return bi;
}
function play(seed, bot, rnd, endless) {
  var g = HL.newRun(seed, endless), maxFoes = 0;
  while (!g.over && g.t < 7200) {
    if (g.offer) HL.choose(g, pick(g, rnd));
    HL.step(g, bot === 'idle' ? null : kite(g));
    g.fx.length = 0;
    maxFoes = Math.max(maxFoes, g.foes.length);
  }
  return { won: g.won, t: g.t, level: g.level, kills: g.kills, score: HL.score(g), hp: g.p.hp, maxFoes: maxFoes, nights: g.nights };
}
function report(name, bot, rnd, n) {
  var won = 0, t = 0, lv = 0, sc = 0, mf = 0, k = 0;
  for (var i = 0; i < n; i++) {
    var r = play(HL.dailySeed('2027-01-' + (i + 1)), bot, rnd);
    won += r.won; t += r.t; lv += r.level; sc += r.score; mf = Math.max(mf, r.maxFoes); k += r.kills;
  }
  console.log(name + ': dawn ' + Math.round(100 * won / n) + '%, avg ' + HL.clock(t / n) + ', level ' + (lv / n).toFixed(1) +
    ', kills ' + Math.round(k / n) + ', score ' + Math.round(sc / n) + ', peak foes ' + mf);
  return won / n;
}
if (require.main === module) {
  var n = +process.argv[2] || 20;
  report('kite, smart picks', 'kite', false, n);
  report('kite, random picks', 'kite', true, n);
  report('standing still', 'idle', false, n);
  var runs = [];
  for (var i = 0; i < n; i++) runs.push(play(HL.dailySeed('2027-01-' + (i + 1)), 'kite', false, true));
  runs.sort(function (a, b) { return a.t - b.t; });
  console.log('endless, smart picks: ' + runs.map(function (r) { return HL.clock(r.t); }).join(' ') + ', best score ' + runs[n - 1].score + ', peak foes ' + Math.max.apply(null, runs.map(function (r) { return r.maxFoes; })));
}
module.exports = { play: play, report: report, kite: kite };
