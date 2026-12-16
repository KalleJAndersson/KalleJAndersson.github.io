/*
 * Balance bot. Plays every day of a week with a perfect-memory player and a
 * forgetful one, and prints the time used next to the rain time.
 * Run: node sockline/tools/sim.js [games] [week]
 */
'use strict';
var SL = require('../js/rules.js');
var GAMES = +process.argv[2] || 200;
var WEEK = +process.argv[3] || 1;
var TAP = 1.0, LOOK = 0.9;      // seconds per tap, extra seconds looking at a mismatch

/** forget: chance a remembered sock is forgotten each turn (0 = perfect memory). */
function play(seed, week, day, forget) {
  var s = SL.newDay(week, day, seed), r = SL.rng(seed + 1);
  var mem = {};                     // cell -> sock id the bot remembers
  function cellOf(id) { return s.cells.indexOf(id); }
  function tap(cell) {
    var ev = SL.flip(s, cell);
    watch(SL.tick(s, TAP));
    return ev;
  }
  // Gusts move socks; the bot watches them roll, so it follows the swap.
  function watch(evs) {
    evs.forEach(function (e) {
      if (e.type !== 'gust') return;
      var a = mem[e.cells[0]], b = mem[e.cells[1]];
      delete mem[e.cells[0]]; delete mem[e.cells[1]];
      if (a != null) mem[e.cells[1]] = a;
      if (b != null) mem[e.cells[0]] = b;
    });
  }
  function forgetSome() { Object.keys(mem).forEach(function (c) { if (r() < forget) delete mem[c]; }); }
  function live(c) { return !s.done[s.cells[c]] && s.up.indexOf(s.cells[c]) < 0; }
  function knownCellOfPair(p, except) {
    for (var c in mem) if (+c !== except && mem[c] === s.cells[c] && live(+c) && s.socks[mem[c]].pair === p) return +c;
    return null;
  }
  function unknownCells(except) {
    var u = [];
    s.cells.forEach(function (id, c) { if (c !== except && live(c) && mem[c] !== id) u.push(c); });
    if (!u.length) s.cells.forEach(function (id, c) { if (c !== except && live(c)) u.push(c); });
    return u;
  }
  while (!s.over) {
    if (s.up.length === 0) {
      forgetSome();
      var pick = null;
      for (var c in mem) {
        if (mem[c] !== s.cells[c] || !live(+c) || s.socks[mem[c]].pair < 0) continue;
        if (knownCellOfPair(s.socks[mem[c]].pair, +c) != null) { pick = +c; break; }
      }
      if (pick == null) pick = r.pick(unknownCells(-1));
      mem[pick] = s.cells[pick];
      tap(pick);
    } else {
      var first = s.cells.indexOf(s.up[0]);
      var p1 = s.socks[s.up[0]].pair;
      var c2 = p1 >= 0 ? knownCellOfPair(p1, first) : null;
      if (c2 == null) c2 = r.pick(unknownCells(first));
      mem[c2] = s.cells[c2];
      var e2 = tap(c2);
      if (e2.type === 'mismatch') { watch(SL.tick(s, LOOK)); SL.rollBack(s); }
    }
  }
  return s;
}

if (require.main !== module) { module.exports = { play: play }; return; }
console.log('Week ' + WEEK + ', ' + GAMES + ' games per day. time = seconds used when cleared.');
console.log('day        rain   perfect: clear  time  stars | forgetful(25%): clear  time  stars');
SL.DAYS.forEach(function (d, day) {
  function stats(forget) {
    var cl = 0, t = 0, st = 0;
    for (var g = 0; g < GAMES; g++) {
      var s = play(1000 + g * 31, WEEK, day, forget);
      var res = SL.dayResult(s);
      if (s.cleared) { cl++; t += s.time; }
      st += res.stars;
    }
    return [(100 * cl / GAMES).toFixed(0) + '%', cl ? (t / cl).toFixed(0) : '-', (st / GAMES).toFixed(2)];
  }
  var a = stats(0), b = stats(0.25);
  var info = SL.dayInfo(WEEK, day);
  console.log((d.name + '          ').slice(0, 10) + ' ' + String(info.rainTime).padStart(4) + '   ' +
    a[0].padStart(13) + a[1].padStart(6) + a[2].padStart(7) + ' | ' + b[0].padStart(21) + b[1].padStart(6) + b[2].padStart(7));
});
