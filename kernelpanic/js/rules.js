/* Kernel Panic: what a corn cob does when it pops. The board, the walking and the computer players are in
 * shared/mazekit/core.js. No DOM.
 *
 * Every pop leaves popcorn on the tiles it reached. Popcorn stops the next pop, so it is a shield, but it is slow
 * to wade through. Walking through it eats it, and every FEED mouthfuls make you better at something. */
(function (root) {
  'use strict';
  var M = typeof module !== 'undefined' && module.exports ? require('../../shared/mazekit/core.js') : root.Maze;
  var FEED = 8, PERKS = ['power', 'bomb', 'speed'], FALL = 0.3, WARN = 1.6;

  // The order in which the buckets come down at the end: round and round, from the edge to the middle.
  var ROUND = (function () {
    var out = [], seen = {}, x = 0, y = 0, d = 0, D = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    for (var n = 0; n < M.N; n++) {
      out.push(y * M.W + x); seen[y * M.W + x] = 1;
      var nx = x + D[d][0], ny = y + D[d][1];
      if (nx < 0 || ny < 0 || nx >= M.W || ny >= M.H || seen[ny * M.W + nx]) { d = (d + 1) % 4; nx = x + D[d][0]; ny = y + D[d][1]; }
      x = nx; y = ny;
    }
    return out;
  })();

  var ORDER = []; ROUND.forEach(function (i, k) { ORDER[i] = k; });

  function knock(g, p, by) {
    p.out = true; p.walk = false; p.dx = p.dy = p.sx = p.sy = 0; p.bird = 3; p.last = g.time;
    if (by >= 0 && by !== p.i) g.P[by].kos++;
    g.ev.push({ e: 'out', p: p.i, by: by });
  }
  var Rules = {
    id: 'kernelpanic', time: 60, fuse: 2.2, blast: 0.45, ownSafe: false, crowns: 3, FEED: FEED, PERKS: PERKS,
    setup: function (g) { g.next = 0; g.wait = 0; },
    settle: function (g, f) {
      f.cells.forEach(function (i, k) { if (f.was[k] !== M.SOFT && g.t[i] === M.FLOOR && !M.bombAt(g, i) && !M.hot(g, i)) g.t[i] = M.SOFT; });
    },
    hit: function (g, p, f) { knock(g, p, f.by); },
    pace: function (g, p) { return g.t[M.at(p)] === M.SOFT ? 0.52 : 1; },
    step: function (g, p, i) {
      if (g.t[i] !== M.SOFT) return;
      g.t[i] = M.FLOOR; p.ate++; g.ev.push({ e: 'eat', i: i, p: p.i });
      if (p.ate % FEED) return;
      var perk = PERKS[(p.ate / FEED - 1) % 3];
      if (perk === 'power') p.power = Math.min(7, p.power + 1); else if (perk === 'bomb') p.max = Math.min(5, p.max + 1); else p.speed = Math.min(5, p.speed + 0.4);
      g.ev.push({ e: 'perk', p: p.i, k: perk });
    },
    tick: function (g, dt) {
      if (g.left <= 0) {
        g.wait -= dt;
        if (g.wait <= 0) {
          while (g.next < M.N && (g.t[ROUND[g.next]] === M.PILLAR)) g.next++;
          if (g.next < M.N) { if (!g.next) g.ev.push({ e: 'hurry' }); g.fall.push({ i: ROUND[g.next++], t: WARN }); g.wait += FALL; }
        }
        g.fall = g.fall.filter(function (f) {
          f.t -= dt; if (f.t > 0) return true;
          var b = M.bombAt(g, f.i); if (b) { g.B.splice(g.B.indexOf(b), 1); if (!b.bird) g.P[b.own].live--; }
          g.t[f.i] = M.SOLID; g.ev.push({ e: 'thud', i: f.i });
          g.P.forEach(function (p) { if (!p.out && M.at(p) === f.i) knock(g, p, -1); });
          return false;
        });
      }
      var alive = g.P.filter(function (p) { return !p.out; });
      if (alive.length < 2) M.end(g, alive.map(function (p) { return p.i; }));
      else if (g.solo && g.P[0].out) M.end(g, []);
    },
    worth: function (g, p, cells) {
      var v = 0;
      cells.forEach(function (i) { if (g.t[i] === M.CRATE) v += 1.1; });
      g.P.forEach(function (q) { if (q !== p && !q.out && cells.indexOf(M.at(q)) >= 0) v += 1.5 + 3 * p.skill; });
      return v;
    },
    like: function (g, p, i) {
      var v = g.t[i] === M.SOFT ? 2.4 : 0, x = i % M.W, y = (i / M.W) | 0;
      if (g.left < 14) v += (ORDER[i] - g.next) / 14 * (0.2 + p.skill);        // the buckets come from the edge
      g.P.forEach(function (q) { if (q !== p && !q.out) { var d = Math.abs(q.x - x) + Math.abs(q.y - y); if (d < 7) v += (7 - d) * 0.5 * p.skill; } });
      return v;
    }
  };

  // ---------- playing alone ----------
  Rules.solo = function (n) {      // the computer players of round n
    var many = [2, 3, 3, 4, 4][n - 1] || 5, out = [];
    for (var i = 0; i < many; i++) out.push({ skill: Math.min(1, 0.1 + 0.11 * (n - 1) + 0.05 * i) });
    return out;
  };
  Rules.crates = 0.6;
  Rules.score = function (g, n, won) { var p = g.P[0]; return p.kos * 100 * n + p.ate * 5 + (won ? 250 * n : 0); };

  if (typeof module !== 'undefined' && module.exports) module.exports = Rules; else root.Rules = Rules;
})(typeof window !== 'undefined' ? window : globalThis);
