/* Plays shifts at a steady tapping pace, and finds how fast each shift can be: `node outtolaunch/tools/bot.js > outtolaunch/js/levels.js`.
 * A shift is as fast as it can be while a quick player (a tap every 0.42 s) still keeps every heart
 * and an ordinary one (0.92 s) loses about as many as they should. */
'use strict';
var R = require('../js/rules.js');
function act(g) {      // the best single tap right now
  var i, q, need = 0, have = 0, ready = -1, burnt = -1, free = false, hot = R.urgent(g, function (r) { return !r.burger; });
  if (g.ufo && g.ufo.t > 0.5) return R.shoo(g);
  for (i = 0; i < g.floats.length; i++) { q = g.seats[g.floats[i].seat]; if (q && q.id === g.floats[i].guest && R.want(q) === g.floats[i].k) return R.grab(g, g.floats[i].id); }
  if (g.charge >= R.NEED && hot >= 0 && g.seats.filter(Boolean).length > 2 && g.seats[hot].left < 9) return R.warp(g);
  for (i = 0; i < g.cups.length; i++) { var wants = g.seats.some(function (r) { return r && r.shake === i && !r.got; }); if (wants && (g.cups[i] === null || g.cups[i] >= R.FILL)) return R.cup(g, i); }
  g.grill.forEach(function (p, j) { if (!p) { free = true; return; } if (p.t >= R.COOK + R.BURN) burnt = j; else { have++; if (p.t >= R.COOK && (ready < 0 || p.t > g.grill[ready].t)) ready = j; } });
  if (burnt >= 0) return R.flip(g, burnt);
  g.seats.forEach(function (r) { if (r && !r.burger) for (var j = r.at; j < r.order.length; j++) if (r.order[j] === R.PATTY) need++; });
  if (free && have < Math.min(3, need + 1)) return R.raw(g);
  var order = g.seats.map(function (r, j) { return j; }).filter(function (j) { return g.seats[j] && !g.seats[j].burger && (R.want(g.seats[j]) !== R.PATTY || ready >= 0) && !(g.zero > 1 && g.seats[j].order.length - g.seats[j].at > 3) && !(g.warn > 0 && g.warn < 1.2 && g.seats[j].at === 0); });
  if (!order.length) return null;
  order.sort(function (a, b) { return g.seats[a].left - g.seats[b].left - (a === g.sel ? 5 : 0) + (b === g.sel ? 5 : 0); }); q = g.seats[order[0]];
  if (order[0] !== g.sel) return R.select(g, order[0]);
  var w = R.want(q); return w === R.PATTY ? R.flip(g, ready) : R.add(g, w === R.TOP ? R.BUN : w);
}
function play(o, pace, wobble) {
  var g = R.create(o), t = 0.5, dt = 0.05, r = R.create(o).rand;
  for (var i = 0; i < 20000 && !g.over; i++) { R.step(g, dt); t -= dt; if (t <= 0) { act(g); t += pace * (1 + (r() - 0.5) * (wobble || 0)); } }
  return g;
}
module.exports = { play: play };
if (require.main === module) {
  var out = [];
  for (var n = 1; n <= 36; n++) {
    var x = n > 30 ? n - 30 : 0, aim = x ? 0.9 : Math.max(1.5, 3.05 - n * 0.05), best = 0.7, note = '', cost = 9;
    for (var pace = 0.7; pace < 2.3; pace += 0.04) {
      var o = { n: n, extra: x, seed: n * 7919 + 13, pace: +pace.toFixed(2) }, quick = [0, 0.3, 0.5].every(function (w) { return play(o, 0.42, w).hearts === 3; });
      if (!quick) continue; var sum = 0, m = [0, 0.2, 0.4, 0.6, 0.8, 1]; m.forEach(function (w) { sum += Math.max(0, play(o, 0.92, w).hearts); }); sum /= m.length;
      if (n < 7 ? pace < 1.1 : Math.abs(sum - aim) < cost - 0.01) { cost = Math.abs(sum - aim); best = o.pace; note = sum.toFixed(1); }
    }
    var g = play({ n: n, extra: x, seed: n * 7919 + 13, pace: best }, 0.6); if (!note) { process.exitCode = 1; note = 'NO PACE FITS'; }
    console.error(x ? 'X' + x : n, 'guests', g.list.length, 'seats', g.seats.length, 'pace', best, 'ordinary', note, 'at 0.6 s', g.hearts, 'secs', Math.round(g.time), 'warps', g.warps); out.push(best);
  }
  console.log('/* Written by tools/bot.js: how fast guests come and lose patience on each shift, then X1 to X6. */\n(function (root) {\n  var LEVELS = ' + JSON.stringify(out) + ';\n  if (typeof module !== \'undefined\' && module.exports) module.exports = LEVELS; else root.LEVELS = LEVELS;\n})(this);');
}
