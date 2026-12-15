/* Run: node memoryheist/tools/check.js  -- solvability and difficulty report per vault */
'use strict';
var MH = require('../js/rules.js'), LEVELS = require('../js/levels.js');
LEVELS.forEach(function (def, i) {
  var lv = MH.parseLevel(def, i), probs = [];
  lv.guards.forEach(function (g, k) { g.route.forEach(function (r) { if (MH.isWall(lv, r.x, r.y)) probs.push('guard ' + k + ' in wall ' + r.x + ',' + r.y); }); });
  lv.lasers.forEach(function (l, k) { l.tiles.forEach(function (t) { if (MH.isWall(lv, t[0], t[1])) probs.push('laser ' + k + ' in wall ' + t); }); });
  var s = MH.solve(lv);
  // naive: shortest path ignoring hazards, walked immediately
  var naive = MH.solve(MH.parseLevel({ name: 'x', map: def.map }, i));
  var w = MH.newWorld(lv); while (w.t < 0) MH.tick(lv, w);
  var mi = 0, caughtBy = null;
  while (!w.caught && !w.escaped && w.t < 2000) {
    if (w.player.moveLeft === 0 && mi < naive.moves.length) { var m = naive.moves[mi++]; if (m >= 0) MH.tryMove(lv, w, m, false); }
    MH.tick(lv, w);
  }
  // replay solver path in the real world to make sure they agree
  var w2 = MH.newWorld(lv); while (w2.t < 0) MH.tick(lv, w2);
  var mj = 0, wait = 0;
  if (s) while (!w2.caught && !w2.escaped && w2.t < 2000) {
    if (w2.player.moveLeft === 0 && wait === 0 && mj < s.moves.length) { var mv = s.moves[mj++]; if (mv >= 0) MH.tryMove(lv, w2, mv, false); else wait = 1; }
    MH.tick(lv, w2); if (wait) wait--;
  }
  console.log((i + 1) + ' ' + def.name + ': solve ' + (s ? (s.ticks / 10) + 's' : 'NONE') + ', naive ' + naive.ticks / 10 + 's -> ' + (w.caught ? 'caught by ' + w.caught.kind : 'ESCAPED') +
    ', replay ' + (w2.escaped ? 'ok' : 'FAIL ' + JSON.stringify(w2.caught)) + ', par ' + MH.par(lv) + (probs.length ? ' PROBLEMS ' + probs.join('; ') : ''));
});
