/* Balance bots for Meridian: Abandon Ship.  Run: node sinkingship/tools/sim.js
   idle   - does nothing at all (boats never launch)
   basic  - only launches boats when they are full or the water reaches them
   good   - alerts cabins, closes doors around the breaches once people are out,
            pumps the worst compartments, launches boats sensibly */
'use strict';
var SR = require('../js/rules.js');

function bot(kind) {
  var nextAlert = 0, closed = false;
  return function (s) {
    if (kind === 'idle') return;
    var L = s.level, i;
    var fc = SR.forecast(s);
    for (i = 0; i < s.boats.length; i++) {
      var b = s.boats[i];
      if (b.state !== 'loading' || b.load === 0) continue;
      var nearDeck = SR.seaAt(s, b.col) > SR.DECK - 0.5;
      var waitingNearby = 0;
      if (kind === 'good') {
        for (var j = 0; j < s.pax.length; j++) if (s.pax[j].boat === i && s.pax[j].state === 'deck') waitingNearby++;
      }
      var late = kind === 'good' && (fc < 25 || (b.load > b.cap * 0.5 && waitingNearby === 0 && SR.aboard(s) - countDeck(s) < 5 && s.t > 60));
      if (b.load >= b.cap || nearDeck || late) SR.launchBoat(s, i);
    }
    if (kind !== 'good') return;
    // stewards: alert the breached and fullest compartments first
    if (s.t >= nextAlert) {
      var order = L.breaches.map(function (b) { return b.col; });
      for (var c = 0; c < SR.NC; c++) if (order.indexOf(c) < 0) order.push(c);
      for (i = 0; i < order.length; i++) {
        var col = order[i], left = 0;
        for (j = 0; j < s.pax.length; j++) if (s.pax[j].c === col && s.pax[j].state === 'cabin') left++;
        if (left > 0 && SR.sendSteward(s, col)) break;
      }
      nextAlert = s.t + 1;
    }
    // pumps on the wettest unbreached-but-flooding compartments near the breach edge
    var cols = [];
    for (c = 0; c < SR.NC; c++) cols.push(c);
    cols.sort(function (a, b) { return s.h[b] - s.h[a]; });
    for (i = 0; i < s.pumps.length; i++) {
      if (s.pumps[i].col < 0 && s.h[cols[i]] > 0.2) SR.setPump(s, i, cols[i]);
    }
    // close the doors on the edge of the breached block once nobody below is moving through
    if (!closed && s.t > 25) {
      var breached = L.breaches.map(function (b) { return b.col; });
      var lo = Math.min.apply(null, breached), hi = Math.max.apply(null, breached);
      [2, 3].forEach(function (r) {
        if (lo > 0) SR.toggleDoor(s, r, lo - 1);
        if (hi < SR.NC - 1) SR.toggleDoor(s, r, hi);
      });
      closed = true;
    }
  };
}

function countDeck(s) { var n = 0; for (var i = 0; i < s.pax.length; i++) if (s.pax[i].state === 'deck') n++; return n; }

function run(li, kind) {
  var s = SR.newGame(li), b = bot(kind);
  while (!s.over) { b(s); SR.step(s, 0.5); }
  return s;
}

if (require.main === module) {
  SR.LEVELS.forEach(function (L, li) {
    var line = (li + 1) + ' ' + L.name.padEnd(20) + ' seats ' + L.boats.reduce(function (a, b) { return a + b[1]; }, 0) + '/' + L.passengers;
    ['idle', 'basic', 'good'].forEach(function (k) {
      var s = run(li, k), r = s.result;
      line += ' | ' + k + ' ' + Math.round(100 * r.saved / r.total) + '% ' + r.stars + '* ' + (r.rescued ? 'rescued' : r.foundered ? 'sank' : 'evacuated') + '@' + Math.round(r.time) + 's';
    });
    console.log(line);
  });
}
module.exports = { run: run, bot: bot };
