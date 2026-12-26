/* Balance bots. Run: node drawbridge/tools/sim.js
 * "keen" taps what the helper hand points at after a short reaction time.
 * "slow" reacts late and never tries for Perfect locks (a young player).
 * "idle" never taps (the bridge stays down: every ship grumbles). */
'use strict';
var DR = require('../js/rules.js');

function play(cfg, seed, bot) {
  var st = DR.newShift(cfg, seed), wantSince = {}, react = bot === 'slow' ? 0.7 : 0.25;
  while (!st.over) {
    if (bot !== 'idle') {
      var i = DR.suggest(st);
      if (bot === 'slow' && i >= 0 && st.bridges[i].mode === 'settling') i = -1;
      if (bot === 'slow') st.bridges.forEach(function (b, j) { if (b.mode === 'settling' && b.lockT > 0.9) i = j; });
      if (i >= 0) {
        wantSince[i] = wantSince[i] === undefined ? st.t : wantSince[i];
        if (st.t - wantSince[i] >= react || st.bridges[i].mode === 'settling') { DR.tap(st, i); wantSince = {}; }
      } else wantSince = {};
    }
    DR.step(st, DR.DT);
    st.events.length = 0;
  }
  return { won: st.won, stars: DR.stars(st), score: st.score, par: st.par, hearts: st.hearts, combo: st.bestCombo, perfect: st.perfect, lost: Math.round(st.lost) };
}

if (require.main === module) {
  ['keen', 'slow', 'idle'].forEach(function (bot) {
    console.log('\n== ' + bot + ' ==');
    DR.LEVELS.forEach(function (cfg, li) {
      var stars = [], pct = [], lost = [], wins = 0;
      for (var s = 1; s <= 20; s++) {
        var r = play(cfg, s * 7919 + li, bot);
        stars.push(r.stars); pct.push(r.score / r.par); lost.push(r.lost); if (r.won) wins++;
      }
      var avg = function (a) { return (a.reduce(function (x, y) { return x + y; }, 0) / a.length).toFixed(2); };
      console.log('L' + (li + 1), cfg.bridges.join('+'), 'win', wins + '/20', 'stars', avg(stars), 'score/par', avg(pct), 'held up', avg(lost));
    });
    var ds = [], dw = 0;
    for (var d = 1; d <= 20; d++) { var cfg = DR.dailyLevel(d * 104729); var r = play(cfg, d, bot); ds.push(r.stars); if (r.won) dw++; }
    console.log('daily win', dw + '/20', 'stars', ds.join(''));
  });
}

module.exports = { play: play };
