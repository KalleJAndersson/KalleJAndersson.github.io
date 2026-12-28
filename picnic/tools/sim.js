/* Balance bots. Run: node picnic/tools/sim.js */
'use strict';
var PP = require('../js/rules.js');

var BIG3 = PP.PIECES.filter(function (p) { return p.food === 'pie'; })[0].id;
var LONG_H = PP.PIECES.filter(function (p) { return p.cells.length === 5 && p.cells[4][1] === 4; })[0].id;
var LONG_V = PP.PIECES.filter(function (p) { return p.cells.length === 5 && p.cells[4][0] === 4; })[0].id;

function moves(g) {
  var out = [];
  g.tray.forEach(function (id, slot) {
    if (id === null) return;
    for (var r = 0; r < PP.SIZE; r++) for (var c = 0; c < PP.SIZE; c++)
      if (PP.canPlace(g.board, id, r, c)) out.push([slot, r, c]);
  });
  return out;
}

// Open space quality: how many of all piece shapes still fit somewhere.
function roominess(board) {
  var n = 0, big = [BIG3, LONG_H, LONG_V];
  big.forEach(function (id) {
    for (var r = 0; r < 8; r++) for (var c = 0; c < 8; c++) if (PP.canPlace(board, id, r, c)) n += 0.3;
  });
  // lonely empty cells (no empty neighbour) are hard to fill
  for (var i = 0; i < 64; i++) if (!board[i]) {
    var r0 = i >> 3, c0 = i & 7, open = 0;
    [[1,0],[-1,0],[0,1],[0,-1]].forEach(function (d) { var r = r0 + d[0], c = c0 + d[1]; if (r >= 0 && c >= 0 && r < 8 && c < 8 && !board[r * 8 + c]) open++; });
    if (!open) n -= 3; else if (open === 1) n -= 0.5;
  }
  return n;
}

// calm: without ants, as it was before 28 Dec 2026
function play(seed, kind, calm) {
  var g = PP.newGame(seed, 'classic', calm);
  var guard = 0;
  while (!g.over && guard++ < 5000) {
    var ms = moves(g);
    if (!ms.length) break;
    var pick;
    if (kind === 'random') pick = ms[Math.floor(Math.random() * ms.length)];
    else {
      var best = -1e9;
      ms.forEach(function (m) {
        var id = g.tray[m[0]];
        var l = PP.linesAfter(g.board, id, m[1], m[2]);
        var b = g.board.slice();
        PP.PIECES[id].cells.forEach(function (c) { b[(m[1] + c[0]) * 8 + m[2] + c[1]] = 'x'; });
        l.rows.forEach(function (r) { for (var c = 0; c < 8; c++) b[r * 8 + c] = ''; });
        l.cols.forEach(function (c) { for (var r = 0; r < 8; r++) b[r * 8 + c] = ''; });
        var v = (l.rows.length + l.cols.length) * 10 + roominess(b) + antWorth(g, l) + Math.random() * 0.1;
        if (v > best) { best = v; pick = m; }
      });
    }
    PP.place(g, pick[0], pick[1], pick[2]);
  }
  return g;
}

// Lines with an ant in them are worth more, the more so when it is about to dig; so are lines beside an anthill.
function antWorth(g, l) {
  var v = 0;
  function hit(i) { return l.rows.indexOf(i >> 3) >= 0 || l.cols.indexOf(i & 7) >= 0; }
  (g.ants || []).forEach(function (a) { if (hit(a.i)) v += 5 + 10 / a.t; });
  g.board.forEach(function (x, i) { if (x === PP.HILL && (hit(i - 8) || hit(i + 8) || hit(i - 1) || hit(i + 1))) v += 4; });
  return v;
}

function run(kind, n, calm) {
  var scores = [];
  for (var i = 0; i < n; i++) scores.push(play(PP.dailySeed('2027-01-' + (i + 1)), kind, calm).score);
  scores.sort(function (a, b) { return a - b; });
  var hit = scores.filter(function (s) { return s >= PP.DAILY_TARGET; }).length;
  return { kind: kind, median: scores[n >> 1], p10: scores[Math.floor(n * 0.1)], p90: scores[Math.floor(n * 0.9)], hitTarget: hit + '/' + n };
}

if (require.main === module) {
  console.log(run('random', 40));
  console.log(run('careful', 60));
  console.log('without ants', run('careful', 60, true));
}
module.exports = { play: play, run: run };
