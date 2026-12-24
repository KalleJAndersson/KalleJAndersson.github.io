/* Plays a night for the balance numbers. smart: builds a staircase before each merge, so the domino runs. */
'use strict';
var R = require('../js/rules.js');
function mergeAt(g, a, b) {
  if (R.move(g, a, b) !== 'merge') return false;
  var spots = [b], at = b;
  while ((at = R.react(g, at)) >= 0) spots.push(at);
  R.wake(g, spots);
  return true;
}
// A walk of `len` neighbouring places we may use, starting at `from`.
function walk(g, from, len, path) {
  path = path || [from];
  if (path.length === len) return path;
  var next = R.near(from);
  for (var i = 0; i < next.length; i++) {
    var c = g.cells[next[i]];
    if (path.indexOf(next[i]) >= 0 || (c && !R.movable(c))) continue;
    var r = walk(g, next[i], len, path.concat(next[i]));
    if (r) return r;
  }
  return null;
}
function play(o, smart) {
  var g = R.create(o), guard = 0;
  function at(c, t, not) { var out = []; g.cells.forEach(function (x, i) { if (x && x.k === 'item' && x.c === c && x.t === t && i !== not) out.push(i); }); return out; }
  function wanted(c, t) { return g.seats.some(function (s) { return s && s.want.some(function (w) { return w.c === c && w.t === t; }); }); }
  function top(c) { var m = 0; g.seats.concat(g.queue.slice(0, smart ? 2 : 0)).forEach(function (s) { if (s) s.want.forEach(function (w) { if (w.c === c) m = Math.max(m, w.t); }); }); return m || R.TOP; }
  function serveAll() { for (var s = 0, did = false; s < R.SEATS; s++) if (R.serve(g, s)) { did = true; s = -1; } return did; }
  function step() {
    for (var c = 0; c < 4; c++) for (var t = 1; t < R.TOP; t++) {
      var two = at(c, t);
      if (two.length < 2 || t >= top(c)) continue;
      var loose = two.filter(function (i) { return !g.cells[i].web; });
      if (wanted(c, t) && loose.length && two.length < 3) continue;
      var a = two.filter(function (i) { return !g.cells[i].web; })[0], b = two.filter(function (i) { return i !== a; })[0];
      if (a === undefined) continue;
      if (smart) {
        var run = [b], k = t + 1;
        while (k < R.TOP && k < top(c)) { var up = at(c, k).filter(function (i) { return !g.cells[i].web; })[0]; if (up === undefined) break; run.push(up); k++; }
        if (run.length > 1) {
          var path = null;
          if (g.cells[b].web) path = walk(g, b, run.length);
          else for (var s = 0; s < 42 && !path; s++) if (!g.cells[s] || R.movable(g.cells[s])) path = walk(g, s, run.length);
          if (path && path.indexOf(a) < 0) {
            var ids = run.map(function (i) { return g.cells[i].id; }), aid = g.cells[a].id;
            path.forEach(function (p, i) { var from = g.cells.findIndex(function (x) { return x && x.id === ids[i]; }); if (from !== p) { var x = g.cells[from]; g.cells[from] = g.cells[p]; g.cells[p] = x; } });
            a = g.cells.findIndex(function (x) { return x && x.id === aid; }); b = path[0];
          }
        }
      }
      if (mergeAt(g, a, b)) return true;
    }
    return false;
  }
  // How much a box can still give that the guests at the desk are missing.
  function need(i) {
    return g.cells[i].kinds.reduce(function (n, c) {
      var want = 0, have = 0;
      g.seats.forEach(function (s, k) { if (s) { var f = R.find(g, k); s.want.forEach(function (w, j) { if (w.c === c && f[j] < 0) want += Math.pow(2, w.t); }); } });
      g.cells.forEach(function (x) { if (x && x.k === 'item' && x.c === c && !x.web) have += Math.pow(2, x.t); });
      return n + (want ? want + 1 / (1 + have) : 0);
    }, 0);
  }
  while (!g.over && guard++ < 3000) {
    if (serveAll() || step()) continue;
    var boxes = []; g.cells.forEach(function (x, i) { if (x && x.k === 'box') boxes.push(i); });
    boxes.sort(function (a, b) { return need(b) - need(a); });
    if (R.tap(g, boxes[0]) < 0) {
      // full board: merge anything
      var hit = false; for (var i = 0; i < 42 && !hit; i++) for (var j = 0; j < 42 && !hit; j++) if (R.can(g, i, j) === 'merge') hit = mergeAt(g, i, j);
      if (!hit) break;
    }
    R.haunt(g);
  }
  return g;
}
module.exports = { play: play };
if (require.main === module) {
  // Prints the table for js/levels.js: moons to start with, moons left for two and three stars.
  var out = [];
  for (var n = 1; n <= 36; n++) {
    var x = n > 30 ? n - 30 : 0, o = { n: n, extra: x, seed: n * 7919 + 13 }, a = play(o, false), b = play(o, true), low = 999 - a.moon, high = 999 - b.moon;
    var moons = Math.ceil(Math.max(low, high) * 1.12 + 3), left = moons - high;
    out.push([moons, Math.round(left * 0.36), Math.round(left * 0.72)]);
    console.error(x ? 'X' + x : n, 'plain', a.won, low, 'smart', b.won, high, 'chain', b.best, 'got', a.got, b.got, out[out.length - 1].join(' '));
  }
  console.log('/* Written by tools/bot.js: [moons at the start, left for 2 stars, left for 3 stars] per night, then X1 to X6. */\n(function (root) {\n  var LEVELS = ' + JSON.stringify(out) + ';\n  if (typeof module !== \'undefined\' && module.exports) module.exports = LEVELS; else root.LEVELS = LEVELS;\n})(this);');
}
