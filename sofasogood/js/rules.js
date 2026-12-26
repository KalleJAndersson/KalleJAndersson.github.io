/* Sofa So Good. The rules: hop to a cushion next to you, then push any free one into the lava.
 * Whoever has nowhere to hop loses. No page or canvas here.
 * A board is a list of w * h numbers: 0 lava, 1 cushion, 2 armchair (holds one extra time), 3 trampoline (jumps two away, also over lava),
 * 4 stack of books (falls over as soon as you hop off it), 5 stone table (cannot be pushed). */
(function (root) {
  'use strict';
  var DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]];
  var CODE = { '.': 0, 'o': 1, 'S': 2, 'T': 3, 'W': 4, '#': 5 };
  // A the other one, B you. skill 0..1: how often it plays its best move; look: does it think about your answer
  var LEVELS = [
    { name: 'Teddy',        who: 'teddy',   skill: 0.05, map: ['oAooo', 'ooooo', 'ooooo', 'ooooo', 'oooBo'] },
    { name: 'Milo',         who: 'milo',    skill: 0.2, map: ['ooAoo', 'ooSoo', 'ooooo', 'ooooo', 'ooSoo', 'ooBoo'] },
    { name: 'Biscuit',      who: 'dog',     skill: 0.3,  map: ['ooAooo', 'oooooo', 'oo..oo', 'oo..oo', 'oooooo', 'oooBoo'] },
    { name: 'Fia',          who: 'fia',     skill: 0.4,  map: ['oAoooo', 'oToooo', 'oooooo', 'oooooo', 'ooooTo', 'ooooBo'] },
    { name: 'Grandpa',      who: 'grandpa', skill: 0.5,  map: ['.oAoo.', 'oSooSo', 'oooooo', 'oooooo', 'oSooSo', '.oBoo.'] },
    { name: 'Mittens',      who: 'cat',     skill: 0.6,  map: ['ooAoo', 'oTooo', 'o.o.o', 'ooSoo', 'o.o.o', 'oooTo', 'ooBoo'] },
    { name: 'The twins',    who: 'twin',    skill: 0.65,  map: ['oooAoo', 'o.oo.o', 'oooooo', 'oTooTo', 'oooooo', 'o.oo.o', 'ooBooo'] },
    { name: 'Babysitter',   who: 'sitter',  skill: 0.7,  map: ['ooAo..', 'oooooo', 'oSooTo', 'oTooSo', 'oooooo', '..oBoo'] },
    { name: 'Dusty 3000',   who: 'robot',   skill: 0.6, look: 1, map: ['oAoooo', 'oooooo', 'oo..oo', 'oo..oo', 'oooooo', 'ooooBo'] },
    { name: 'Dad',          who: 'dad',     skill: 0.7, look: 1, map: ['ooAooo', 'oSooSo', 'oooooo', 'ToooTo', 'oooooo', 'oSooSo', 'oooBoo'] },
    { name: 'Granny',       who: 'granny',  skill: 0.8, look: 1, map: ['oAoo.o', 'ooToo.', 'oooooo', 'oooooo', '.ooToo', 'o.ooBo'] },
    { name: 'Hot Lava Lou', who: 'lou',     skill: 0.75, look: 1, deep: 1, map: ['ooAooo', 'oSooTo', 'oo..oo', 'oooooo', 'oo..oo', 'oTooSo', 'oooBoo'] },
    // 26 Dec: out in the garden, where stacks of books fall over when you leave them
    { name: 'Postie Pim',    who: 'postie',  place: 'garden', tip: 4, skill: 0.6, look: 1, map: ['ooAooo', 'oWooWo', 'oooooo', 'oooooo', 'oWooWo', 'oooBoo'] },
    { name: 'Quackers',      who: 'duck',    place: 'garden', skill: 0.6, look: 1, map: ['.oAoo.', 'ooWWoo', 'oo..oo', 'WooooW', 'oo..oo', 'ooWWoo', '.ooBo.'] },
    { name: 'Gardener Gus',  who: 'gus',     place: 'garden', skill: 0.7, look: 1, map: ['oAoWoo', 'ooSooo', 'WooooT', 'TooooW', 'oooSoo', 'ooWoBo'] },
    { name: 'Clover',        who: 'bunny',   place: 'garden', skill: 0.75, look: 1, map: ['ooAoo.', 'oToWoo', 'oo.oWo', 'oWo.oo', 'ooWoTo', '.ooBoo'] },
    { name: 'Gnorman',       who: 'gnome',   place: 'garden', skill: 0.75, look: 1, map: ['WoAooW', 'oooSoo', 'oW..Wo', 'oooooo', 'oW..Wo', 'ooSooo', 'WooBoW'] },
    { name: 'Aunt Astrid',   who: 'aunt',    place: 'garden', skill: 0.75, look: 1, deep: 1, map: ['ooAoWo', 'oSWooT', 'oooooo', 'Wo..oW', 'oooooo', 'TooWSo', 'oWoBoo'] },
    // ... and up in the attic, with stone tables that nobody can push
    { name: 'Sheet Pete',    who: 'ghost',   place: 'attic', tip: 5, skill: 0.6, look: 1, map: ['ooAooo', 'o#oo#o', 'oooooo', 'oooooo', 'o#oo#o', 'oooBoo'] },
    { name: 'Rascal',        who: 'raccoon', place: 'attic', skill: 0.7, look: 1, map: ['.oAoo.', 'oooT#o', 'oo..oo', 'oSooSo', 'oo..oo', 'o#Tooo', '.ooBo.'] },
    { name: 'Captain Crumb', who: 'pirate',  place: 'attic', skill: 0.75, look: 1, map: ['oAooWo', '#ooToo', 'ooW..o', 'oooooo', 'o..Woo', 'ooToo#', 'oWooBo'] },
    { name: 'Sir Clank',     who: 'knight',  place: 'attic', skill: 0.8, look: 1, map: ['ooAooo', 'S#oo#S', 'oooooo', 'WoTToW', 'oooooo', 'S#oo#S', 'oooBoo'] },
    { name: 'Hazel',         who: 'witch',   place: 'attic', skill: 0.75, look: 1, deep: 1, map: ['WoAo.o', 'ooT#oo', 'o.ooWo', 'oooooo', 'oWoo.o', 'oo#Too', 'o.oBoW'] },
    { name: 'Magma Mia',     who: 'mia',     place: 'attic', skill: 0.85, look: 1, deep: 1, map: ['WoAooo', 'o#oT.o', 'oo..oW', 'oWooWo', 'Wo..oo', 'o.To#o', 'oooBoW'] }
  ];
  var DUO = [1, 3, 4, 5, 6, 7, 9, 11, 12, 14, 18, 21];       // boards for two players, by level number - 1

  function newGame(map, first) {
    var g = { w: map[0].length, h: map.length, t: [], at: [-1, -1], turn: first || 0, phase: 'hop', winner: -1, moves: 0, last: -1 };
    map.forEach(function (row, y) { row.split('').forEach(function (ch, x) {
      var i = y * g.w + x; g.t[i] = ch in CODE ? CODE[ch] : 1;
      if (ch === 'A' && g.at[1] < 0) g.at[1] = i; if (ch === 'B') g.at[0] = i;
    }); });
    return g;
  }
  function near(g, i, far) {      // cushions one step away; from a trampoline also two steps, over anything
    var x = i % g.w, y = (i / g.w) | 0, out = [], a, b, k, n;
    for (k = 0; k < 8; k++) for (n = 1; n <= (far ? 2 : 1); n++) {
      a = x + DIRS[k][0] * n; b = y + DIRS[k][1] * n;
      if (a >= 0 && b >= 0 && a < g.w && b < g.h && g.t[b * g.w + a]) out.push(b * g.w + a);
    }
    return out;
  }
  function hops(g, who) { var i = g.at[who], other = g.at[1 - who]; return near(g, i, g.t[i] === 3).filter(function (j) { return j !== other; }); }
  function pushes(g) { var out = []; for (var i = 0; i < g.t.length; i++) if (g.t[i] && g.t[i] !== 5 && i !== g.at[0] && i !== g.at[1]) out.push(i); return out; }
  function sink(g, i) { g.t[i] = g.t[i] === 2 ? 1 : 0; }
  function hop(g, to) {
    if (g.phase !== 'hop' || hops(g, g.turn).indexOf(to) < 0) return false;
    var from = g.at[g.turn];
    g.at[g.turn] = to; g.phase = 'push'; g.moves++;
    if (g.t[from] === 4) g.t[from] = 0;
    if (!pushes(g).length) pass(g);      // only stone left around them
    return true;
  }
  function push(g, i) { if (g.phase !== 'push' || !g.t[i] || g.t[i] === 5 || i === g.at[0] || i === g.at[1]) return false; sink(g, i); g.last = i; pass(g); return true; }
  function pass(g) { g.turn = 1 - g.turn; g.phase = 'hop'; if (!hops(g, g.turn).length) { g.phase = 'over'; g.winner = 1 - g.turn; } }

  // Cushions one player could still get to, if the other stood still.
  function reach(g, who) {
    var seen = {}, list = [g.at[who]], n = 0, other = g.at[1 - who]; seen[list[0]] = 1;
    while (list.length) { var i = list.pop(); near(g, i, g.t[i] === 3).forEach(function (j) { if (!seen[j] && j !== other) { seen[j] = 1; n++; list.push(j); } }); }
    return n;
  }
  // How good the board is for one player: who gets where first, and who has hops left.
  var D = [new Int8Array(64), new Int8Array(64)], Q = new Int16Array(64);
  function fill(g, who, d) {
    var a = 0, b = 0, i, k, n, x, y, p, q, j; for (i = 0; i < g.t.length; i++) d[i] = 99;
    Q[b++] = g.at[who]; d[g.at[who]] = 0;
    while (a < b) {
      i = Q[a++]; x = i % g.w; y = (i / g.w) | 0; n = g.t[i] === 3 ? 2 : 1;
      for (k = 0; k < 8; k++) for (var s = 1; s <= n; s++) { p = x + DIRS[k][0] * s; q = y + DIRS[k][1] * s; if (p < 0 || q < 0 || p >= g.w || q >= g.h) continue; j = q * g.w + p; if (g.t[j] && d[j] === 99 && j !== g.at[1 - who]) { d[j] = d[i] + 1; Q[b++] = j; } }
    }
  }
  function worth(g, me, next) {      // next: who moves now
    fill(g, 0, D[0]); fill(g, 1, D[1]);
    var a = D[me], b = D[1 - me], v = 0, mine = 0, its = 0;
    for (var i = 0; i < g.t.length; i++) {
      if (a[i] === 1) mine++; if (b[i] === 1) its++;
      if (a[i] < 99 || b[i] < 99) v += a[i] < b[i] ? 1 : b[i] < a[i] ? -1 : next === me ? 0.3 : -0.3;
    }
    if (!mine && next === me) return -500; if (!its && next !== me) return 500;
    return v + 1.6 * (Math.min(mine, 5) - Math.min(its, 5)) - (mine < 2 ? 7 : 0) + (its < 2 ? 7 : 0);
  }
  function copy(g) { return { w: g.w, h: g.h, t: g.t.slice(), at: g.at.slice(), turn: g.turn, phase: g.phase, winner: g.winner, moves: g.moves, last: g.last }; }
  // All whole turns (hop + push), best first. Only pushes near a player are looked at; the rest hardly matter.
  function turns(g, keep) {
    var me = g.turn, out = [];
    hops(g, me).forEach(function (h) {
      var a = copy(g); hop(a, h);
      if (a.phase !== 'push') { out.push({ hop: h, push: -1, v: worth(a, me, a.turn) }); return; }
      var ox = a.at[1 - me] % g.w, oy = (a.at[1 - me] / g.w) | 0, ps = pushes(a), close = ps.filter(function (i) { return Math.max(Math.abs(i % g.w - ox), Math.abs(((i / g.w) | 0) - oy)) <= 2; });
      (close.length ? close : ps).forEach(function (i) { var was = a.t[i]; sink(a, i); out.push({ hop: h, push: i, v: worth(a, me, 1 - me) }); a.t[i] = was; });
    });
    out.sort(function (a, b) { return b.v - a.v; });
    return keep ? out.slice(0, keep) : out;
  }
  function play(g, m) { var a = copy(g); hop(a, m.hop); if (a.phase === 'push') push(a, m.push); return a; }
  // Works a little at a time, so a frame never waits for it: next() until done, then best.
  function thinker(g, how, rand) {
    var th = { done: false, best: null }, list = turns(g), i = 0, me = g.turn;
    list.forEach(function (m) { m.v += rand() * 0.6; }); list.sort(function (a, b) { return b.v - a.v; });
    if (rand() > how.skill) {          // a careless turn: anything that is not plainly losing, or for the little ones just anything
      var any = how.skill < 0.2 ? list : list.filter(function (m) { return m.v > -40; }); if (!any.length) any = list;
      th.best = any[Math.floor((how.skill < 0.2 ? rand() : 0.15 + rand() * 0.6) * any.length)]; th.done = true;
    } else if (!how.look) { th.best = list[0]; th.done = true; }
    else list = list.slice(0, how.deep ? 14 : 12);
    th.next = function () {
      if (th.done) return;
      var m = list[i++]; if (!m) { th.done = true; return; }
      var a = play(g, m), v;
      if (a.phase === 'over') v = a.winner === me ? 900 : -900;
      else {
        v = 1e9; turns(a, how.deep ? 5 : 1).forEach(function (r) {
          var b = play(a, r), q = -r.v;
          if (b.phase === 'over') q = b.winner === me ? 900 : -900; else if (how.deep) { var c = turns(b, 1)[0]; q = c ? c.v : -900; }
          if (q < v) v = q;
        });
      }
      if (!th.best || v > th.score) { th.best = m; th.score = v; }
    };
    return th;
  }
  function stars(g) { var n = reach(g, 0); return n >= 7 ? 3 : n >= 3 ? 2 : 1; }
  function points(level, g) { return 100 + level * 25 + Math.min(12, reach(g, 0)) * 10; }

  var api = { LEVELS: LEVELS, DUO: DUO, newGame: newGame, hops: hops, pushes: pushes, hop: hop, push: push, reach: reach, turns: turns, thinker: thinker, copy: copy, stars: stars, points: points };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(this);
