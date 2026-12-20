/* The careful Candy Path bot, shared by tests/path.test.js and tools/path-calibrate.js. */
'use strict';
var CC = require('../js/rules.js');
var P = require('../js/path.js');
// same careful bot as tools/sim.js
function botThrow(state, sloppiness, think) {
  var c = state.candy, best = null;
  CC.tick(state, think);
  for (var a = 0; a < 12; a++) {
    for (var k = 0; k < 5; k++) {
      var off = [[0, 0], [15, 0], [-15, 0], [0, 15], [0, -15]][k];
      var trial = { puffs: c.puffs.map(function (p) { return Object.assign({}, p); }), x: off[0], y: off[1], angle: a * Math.PI / 6, size: c.size };
      var ev = CC.evaluate(state, trial, null, { skipCoverage: true });
      ev.offenders.forEach(function (p) { p.alive = false; });
      var ev2 = CC.evaluate(state, trial);
      if (!best || ev2.score > best.score) best = { score: ev2.score, x: trial.x, y: trial.y, angle: trial.angle };
    }
  }
  c.x = best.x; c.y = best.y; c.angle = best.angle;
  CC.evaluate(state, null, null, { skipCoverage: true }).offenders.forEach(function (p) { p.alive = false; state.plucked++; });
  var alive = c.puffs.filter(function (p) { return p.alive; });
  for (var i = 0; i < alive.length * sloppiness; i++) alive[state.rng.int(alive.length)].alive = false;
  return CC.doThrow(state);
}
function play(n, sloppiness, think) {
  var s = P.start(n);
  while (s.phase === 'aim') botThrow(s, sloppiness, think);
  return s;
}

module.exports = { play: play, botThrow: botThrow };
