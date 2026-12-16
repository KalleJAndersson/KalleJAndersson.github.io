/*
 * Balance bot. Run: node scoops/tools/sim.js
 * The bot waits until the scooper is close to straight above the top scoop
 * and then taps the right tub. `skill` is how tight that window is and how
 * long it takes to react; `aim` picks how fussy it is.
 */
'use strict';
var SC = require('../js/rules.js');

function play(seed, skill, opts) {
  opts = opts || {};
  var run = SC.newRun(seed);
  var r = SC.rng(seed * 31 + 7);
  var dt = 1 / 30;
  var days = opts.days || 7;
  var out = [];
  for (var d = 0; d < days; d++) {
    var day = SC.newDay(run);
    var cooldown = 0.6;
    var guard = 0;
    while (!SC.dayOver(day) && guard++ < 100000) {
      var ev = SC.step(run, day, dt);
      if (SC.dayOver(day)) break;
      if (ev.left) { cooldown = 0.8; continue; }
      cooldown -= dt;
      if (cooldown > 0) continue;
      var c = SC.current(day), st = day.cone.stack;
      if (st.length === c.order.length) { SC.serve(run, day); cooldown = 0.8; continue; }
      var top = st.length ? st[st.length - 1].x : 0;
      var x = SC.scooperX(run, day);
      var win = skill.window * (1 + 0.3 * (r() - 0.5));
      if (Math.abs(x - top) < win) {
        SC.drop(run, day, c.order[st.length]);
        cooldown = skill.react;
      }
    }
    var res = SC.endDay(run, day);
    out.push({ day: day.day, earned: day.earned, target: day.target, stars: res.stars, left: day.left, perfect: day.perfect });
    if (opts.shop !== false) {
      // buy the cheapest affordable upgrade until broke
      for (;;) {
        var best = null;
        SC.UPGRADES.forEach(function (u) {
          var cst = SC.upgradeCost(run, u.id);
          if (cst !== null && cst <= run.coins && (!best || cst < best.c)) best = { id: u.id, c: cst };
        });
        if (!best) break;
        SC.buy(run, best.id);
      }
    }
  }
  return { days: out, run: run };
}

if (require.main === module) {
  var skills = {
    sloppy: { window: 0.7, react: 0.5 },
    casual: { window: 0.4, react: 0.45 },
    careful: { window: 0.18, react: 0.35 }
  };
  Object.keys(skills).forEach(function (k) {
    var tot = [0, 0, 0, 0, 0, 0, 0], left = 0, n = 20;
    for (var s = 1; s <= n; s++) {
      var res = play(s, skills[k]);
      res.days.forEach(function (d, i) { tot[i] += d.stars; left += d.left; });
    }
    console.log(k.padEnd(8), 'avg stars per day:', tot.map(function (t) { return (t / n).toFixed(1); }).join(' '),
      ' customers walked off per run:', (left / n).toFixed(1));
  });
}

module.exports = { play: play };
