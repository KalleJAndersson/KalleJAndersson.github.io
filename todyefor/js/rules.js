/* To Dye For: what a paint balloon does when it bursts. The board, the walking and the computer players are in
 * shared/mazekit/core.js. No DOM.
 *
 * An open arena with a few islands, a new one every round. People walk in eight directions and a balloon makes a
 * round splash. A burst dyes the tiles it reaches. The most tiles when the time is up wins, and nobody is ever out: a splash in
 * somebody else's colour only makes you dizzy. A balloon that is set off by another splash bursts in THAT colour. */
(function (root) {
  'use strict';
  var M = typeof module !== 'undefined' && module.exports ? require('../../shared/mazekit/core.js') : root.Maze;
  var ITEMS = ['bomb', 'power', 'speed'], STUN = 1.5, SAFE = 3.2;

  // Half of each arena (rows 0 to 6); the other half is the same, turned round. # is a paint tin.
  var ARENAS = [
    ['...........', '...........', '...#...#...', '...#...#...', '...........', '...........', '.....#.....'],
    ['...........', '...........', '..##...##..', '...........', '.....#.....', '....#......', '...#.......'],
    ['...........', '.....#.....', '.....#.....', '.#.......#.', '..#.....#..', '...........', '....#.#....'],
    ['...........', '...........', '....###....', '..#........', '..#.....#..', '........#..', '...........'],
    ['...........', '..#.....#..', '...........', '....#.#....', '...#...#...', '...........', '...........']
  ];
  // How far a splash goes: the square of the distance, for each size.
  var ROUND = [0, 1, 2, 4, 5, 8, 10], TOP = ROUND.length - 1;
  function splash(g, from, power) {
    var out = [from], seen = {}, fx = from % M.W, fy = (from / M.W) | 0, far = ROUND[Math.min(TOP, power)]; seen[from] = 1;
    for (var n = 0; n < out.length; n++) {
      var i = out[n], x = i % M.W, y = (i / M.W) | 0; if (n && g.t[i] !== M.FLOOR) continue;       // a parcel stops it
      for (var k = 0; k < 4; k++) {
        var tx = x + (k === 0) - (k === 1), ty = y + (k === 2) - (k === 3), j = ty * M.W + tx;
        if (tx < 0 || ty < 0 || tx >= M.W || ty >= M.H || seen[j] || g.t[j] === M.PILLAR || (tx - fx) * (tx - fx) + (ty - fy) * (ty - fy) > far) continue;
        seen[j] = 1; out.push(j);
      }
    }
    return out;
  }

  function dye(g, i, by) { if (g.t[i] === M.PILLAR || g.t[i] === M.CRATE) return; g.paint[i] = by; }
  function count(g) { var n = g.P.map(function () { return 0; }); g.paint.forEach(function (c) { if (c >= 0) n[c]++; }); return n; }

  var Rules = {
    id: 'todyefor', time: 75, fuse: 2, blast: 0.4, ownSafe: true, crowns: 2, count: count, free: true, clear: 3, cap: 14, reach: splash, ARENAS: ARENAS,
    board: function (g) {
      var out = []; ARENAS[Math.floor(g.rnd() * ARENAS.length)].forEach(function (row, y) { row.split('').forEach(function (c, x) { if (c === '#') { var i = y * M.W + x; out.push(i); if (i !== M.N - 1 - i) out.push(M.N - 1 - i); } }); });
      return out;
    },
    setup: function (g) { g.P.forEach(function (p) { p.max = 2; dye(g, M.at(p), p.i); }); },
    burst: function (g, f) {
      f.cells.forEach(function (i, k) {
        g.paint[i] = f.by;
        if (f.was[k] === M.CRATE && g.rnd() < 0.7) g.I[i] = ITEMS[Math.floor(g.rnd() * 3)];
      });
    },
    hit: function (g, p, f) {
      if (f.by === p.i || p.safe > 0) return;
      p.stun = STUN; p.safe = SAFE; g.P[f.by].kos++;
      var x = Math.round(p.x), y = Math.round(p.y);
      for (var a = -1; a < 2; a++) for (var b = -1; b < 2; b++) if (x + a >= 0 && y + b >= 0 && x + a < M.W && y + b < M.H) dye(g, (y + b) * M.W + x + a, f.by);
      g.ev.push({ e: 'splat', p: p.i, by: f.by });
    },
    pace: function (g, p) { var c = g.paint[M.at(p)]; return c === p.i ? 1.18 : c < 0 ? 1 : 0.86; },
    step: function (g, p, i) {
      var k = g.I[i]; if (!k) return;
      delete g.I[i];
      if (k === 'power') p.power = Math.min(TOP, p.power + 1); else if (k === 'bomb') p.max = Math.min(6, p.max + 1); else p.speed = Math.min(5, p.speed + 0.35);
      g.ev.push({ e: 'perk', p: p.i, k: k });
    },
    tick: function (g) {
      if (g.left <= 10 && !g.late) { g.late = true; g.ev.push({ e: 'hurry' }); }
      if (g.left > 0) return;
      var n = count(g), top = Math.max.apply(null, n);
      M.end(g, g.P.filter(function (p) { return n[p.i] === top; }).map(function (p) { return p.i; }));
    },
    worth: function (g, p, cells) {
      var v = -1.2;
      cells.forEach(function (i) { if (g.t[i] === M.CRATE) v += 1; else if (g.paint[i] !== p.i) v += g.paint[i] < 0 ? 0.7 : 0.9; });
      g.P.forEach(function (q) { if (q !== p && q.safe <= 0 && cells.indexOf(M.at(q)) >= 0) v += 2.5 * p.skill; });
      g.B.forEach(function (b) { if (b.by !== p.i && cells.indexOf(b.i) >= 0) v += 1.5 * p.skill; });
      return v;
    },
    like: function (g, p, i) { return g.I[i] ? 4 : 0; }
  };

  // ---------- playing alone ----------
  Rules.solo = function (n) {
    var many = [2, 2, 3, 3, 4, 4][n - 1] || 5, out = [];
    for (var i = 0; i < many; i++) out.push({ skill: Math.min(1, 0.08 + 0.11 * (n - 1) + 0.05 * i) });
    return out;
  };
  Rules.crates = 0.17;
  Rules.score = function (g, n, won) { return count(g)[0] * 10 + g.P[0].kos * 25 * n + (won ? 250 * n : 0); };

  if (typeof module !== 'undefined' && module.exports) module.exports = Rules; else root.Rules = Rules;
})(typeof window !== 'undefined' ? window : globalThis);
