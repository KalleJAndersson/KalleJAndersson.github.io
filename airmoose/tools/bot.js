/* How hard is each level? node airmoose/tools/bot.js
 * Skis every level with pilots of different skill: `look` is how far ahead they judge the hill, `late` how
 * slow the finger is, `slip` how often they get it wrong. Prints birds, stars and time. */
'use strict';
var R = require('../js/rules.js');
function ski(n, seed, look, late, slip, luck) {
  var run = R.create(n, seed), s = R.skier(), r = R.rng(luck), press = false, want = false, wait = 0, off = 0; s.y = R.ground(run, s.x);
  while (!s.done && s.t < 200) {
    if (off <= 0) { off = 0.25; if (r() < slip) { off = 0.4; want = !want; } } off -= R.STEP;
    var now = off > 0.25 ? want : R.pilot(run, s, look);
    if (now !== want) { want = now; wait = late * (0.6 + 0.8 * r()); }
    if (wait > 0) { wait -= R.STEP; if (wait <= 0) press = want; } else press = want;
    R.step(run, s, press); s.ev.length = 0;
  }
  return { run: run, s: s, stars: R.stars(run, s.birds) };
}
ski.idle = function (n, seed) { var run = R.create(n, seed), s = R.skier(); s.y = R.ground(run, s.x); while (!s.done) { R.step(run, s, false); s.ev.length = 0; } return s; };
if (require.main === module) for (var n = 0; n <= 36; n++) {
  var line = [n > 30 ? 'X' + (n - 30) : n || 'day'], run = null, seed = n ? R.level(n).seed : 20261224;
  [['good', 0.2, 0.04, 0], ['usual', 0.26, 0.1, 0.08], ['new', 0.3, 0.16, 0.25], ['never', 0, 0, 0]].forEach(function (p) {
    var b = 0, st = 0, t = 0, k = 6;
    for (var i = 0; i < k; i++) { var q; if (p[0] === 'never') { var s = ski.idle(n, seed); q = { s: s, stars: R.stars(run, s.birds) }; } else { q = ski(n, seed, p[1], p[2], p[3], i + 1); run = q.run; } b += q.s.birds / k; st += q.stars / k; t += q.s.t / k; }
    line.push(p[0] + ' ' + b.toFixed(0) + ' ' + st.toFixed(1) + '★ ' + t.toFixed(0) + 's');
  });
  console.log(line.join('  |  ') + '  |  of ' + run.total + ', snowmen ' + run.snowmen.length + ', clouds ' + run.clouds.length + ', springs ' + run.springs.length);
}
module.exports = ski;
