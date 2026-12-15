/* Balance bot for Lamplight Point. Run: node lighthouse/tools/sim.js [seeds]
   Plays every night with a few keeper styles and prints how many ships they bring home. */
'use strict';
var LP = require('../js/rules.js');
var SEEDS = +(process.argv[2] || 12);

function angleTo(x, y) { return Math.atan2(y - LP.LIGHT.y, x - LP.LIGHT.x); }

// a keeper who reacts like a decent human: ~0.25 s reaction, looks after the most worried ship
function makeKeeper(skill) {
  var target = null, think = 0, aim = -Math.PI / 2;
  return function (s, dt) {
    think -= dt;
    if (think <= 0) {
      think = skill.react;
      var best = null, bestScore = -1e9;
      s.ships.forEach(function (sh) {
        var unknownNear = 0;
        s.rocks.forEach(function (r, j) {
          if (!sh.known[j] && Math.hypot(r.x - sh.x, r.y - sh.y) < 120) unknownNear++;
        });
        var sc = (1 - sh.bearings) * 2 + unknownNear * 0.6 - Math.abs(LP.wrapAngle(angleTo(sh.x, sh.y) - s.beam.a)) * skill.lazy;
        if (sh.y < 0) sc -= 5;
        if (sc > bestScore) { bestScore = sc; best = sh; }
      });
      s.rafts.forEach(function (r) { var sc = 4 + (LP.T.raftTime - r.time) * 0.2; if (sc > bestScore) { bestScore = sc; best = r; } });
      target = best;
      if (target) aim = angleTo(target.x, target.y) + (Math.random() - 0.5) * skill.noise;
    }
    var far = target && Math.hypot(target.x - LP.LIGHT.x, target.y - LP.LIGHT.y) > s.range * 0.8;
    var worried = s.ships.filter(function (sh) { return sh.bearings < 0.2; }).length;
    return { aim: aim, focus: skill.focus && far && s.beam.oil > 25, horn: skill.horn && worried >= 2 };
  };
}
function idle() { return function () { return {}; }; }
function sweeper() { var dir = 1; return function (s) { if (s.beam.a < -Math.PI + 0.1) dir = 1; if (s.beam.a > -0.1) dir = -1; return { turn: dir }; }; }

function playNight(n, ups, seed, bot) {
  var s = LP.createNight(n, ups, seed), dt = 1 / 30;
  while (!s.done && s.t < 600) { LP.step(s, dt, bot(s, dt)); s.events.length = 0; }
  return LP.score(s);
}

var styles = {
  idle: idle,
  sweeper: sweeper,
  casual: function () { return makeKeeper({ react: 0.45, noise: 0.25, lazy: 1.2, focus: false, horn: false }); },
  good: function () { return makeKeeper({ react: 0.25, noise: 0.12, lazy: 0.6, focus: true, horn: true }); }
};

// campaign: buy upgrades with earned coins in a fixed order
function campaign(style) {
  var ups = {}, coins = 0, order = ['gears', 'tank', 'lens', 'horn', 'wick', 'gears', 'lens', 'tank', 'wick', 'horn', 'gears', 'lens', 'tank'];
  var line = [];
  for (var n = 0; n < LP.NIGHTS.length; n++) {
    var tries = 0, res;
    do { res = playNight(n, ups, 1000 + n * 31 + tries * 7, styles[style]()); tries++; } while (!res.passed && tries < 4);
    coins += res.coins;
    line.push((res.passed ? res.stars + '*' : 'X') + (tries > 1 ? '(' + tries + ')' : ''));
    if (!res.passed) break;
    for (var k = 0; k < order.length; k++) {
      var c = LP.upgradeCost(order[k], ups[order[k]] || 0);
      if (c !== null && c <= coins) { coins -= c; ups[order[k]] = (ups[order[k]] || 0) + 1; }
    }
  }
  return line.join(' ') + '  coins left ' + coins + ' ups ' + JSON.stringify(ups);
}

if (require.main === module) {
  console.log('Saved share per night, no upgrades, avg of ' + SEEDS + ' seeds');
  Object.keys(styles).forEach(function (st) {
    var row = [];
    for (var n = 0; n < LP.NIGHTS.length; n++) {
      var sum = 0, stars = 0;
      for (var k = 0; k < SEEDS; k++) { var r = playNight(n, {}, 500 + k * 97, styles[st]()); sum += r.ratio; stars += r.stars; }
      row.push((sum / SEEDS * 100).toFixed(0) + '%/' + (stars / SEEDS).toFixed(1));
    }
    console.log(st.padEnd(8), row.join('  '));
  });
  console.log('\nCampaign with upgrades:');
  ['casual', 'good'].forEach(function (st) { console.log(st.padEnd(8), campaign(st)); });
}
module.exports = { playNight: playNight, styles: styles };
