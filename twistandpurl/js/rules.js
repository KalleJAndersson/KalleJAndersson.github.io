/* Twist & Purl: the rules, no DOM. Test: node twistandpurl/tests/rules.test.js
 *
 * Strands of wool hang from Grandma's needle. In every row two neighbours may cross. Each strand must end at the pompom
 * of its own colour. The board, b:
 *   n, rows     strands and rows
 *   top, goal   colours (0-6) from left to right, on the needle and at the pompoms
 *   buttons     [row, place, colour]   the strand that comes out of that row at that place must have this colour
 *   dyes        [row, place, colour]   the strand that comes out of that row at that place gets this colour
 *   holes       [row, gap]             a moth has been here: nothing can cross
 *   pins        [row, gap]             Grandma has already crossed these two, and it stays
 *   par         the fewest crossings that will do
 * gap g lies between the places g and g + 1. The player's own crossings, x: { 'row,gap': true }. */
(function (root) {
  'use strict';
  function rng(seed) { var s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function has(list, r, g) { return list.some(function (h) { return h[0] === r && h[1] === g; }); }
  function key(r, g) { return r + ',' + g; }
  function crossed(b, x, r, g) { return !!x[key(r, g)] || has(b.pins, r, g); }

  // Why nothing can be crossed here: 'hole', 'pin', 'next' (right beside one of Grandma's), or '' when it can.
  function why(b, r, g) {
    if (r < 0 || g < 0 || r >= b.rows || g >= b.n - 1) return 'out';
    return has(b.holes, r, g) ? 'hole' : has(b.pins, r, g) ? 'pin' : has(b.pins, r, g - 1) || has(b.pins, r, g + 1) ? 'next' : '';
  }
  // Crosses, or takes the crossing out again. A strand can only cross one neighbour in a row, so an old one beside it goes.
  // Returns 'on', 'off' or '' when nothing happened.
  function tap(b, x, r, g) {
    if (why(b, r, g)) return '';
    if (x[key(r, g)]) { delete x[key(r, g)]; return 'off'; }
    delete x[key(r, g - 1)]; delete x[key(r, g + 1)]; x[key(r, g)] = true;
    return 'on';
  }
  function count(x) { return Object.keys(x).length; }
  function dye(b, r, seq) { b.dyes.forEach(function (d) { if (d[0] === r) seq[d[1]] = d[2]; }); }
  function fits(b, r, seq) { return b.buttons.every(function (q) { return q[0] !== r || seq[q[1]] === q[2]; }); }

  // Follows every strand down. at[r][i]: which strand hangs at place i above row r; color[r][i]: its colour there.
  function run(b, x) {
    var at = [b.top.map(function (c, i) { return i; })], color = [b.top.slice()], r, g;
    for (r = 0; r < b.rows; r++) {
      var a = at[r].slice(), c = color[r].slice();
      for (g = 0; g < b.n - 1; g++) if (crossed(b, x, r, g)) { var t = a[g]; a[g] = a[g + 1]; a[g + 1] = t; t = c[g]; c[g] = c[g + 1]; c[g + 1] = t; }
      dye(b, r, c); at.push(a); color.push(c);
    }
    var buttons = b.buttons.map(function (q) { return color[q[0] + 1][q[1]] === q[2]; }), ends = b.goal.map(function (c, i) { return color[b.rows][i] === c; });
    return { at: at, color: color, buttons: buttons, ends: ends, done: buttons.concat(ends).every(Boolean) };
  }

  // Every way to cross in one row, as lists of gaps.
  function ways(b, r) {
    var out = [];
    (function go(g, list) {
      if (g >= b.n - 1) { out.push(list); return; }
      go(g + 1, list);
      if (!why(b, r, g)) go(g + 2, list.concat(g));
    })(0, []);
    return out;
  }
  // The cheapest way to finish: { par, ways (how many there are with that few), x } or null. near: the player's crossings;
  // of all the cheapest ways the one most like them is chosen, for a hint that fits what is there.
  function solve(b, near) {
    var now = {}, steps = [], r;
    now[b.top.join('')] = { cost: 0, off: 0, n: 1 };
    for (r = 0; r < b.rows; r++) {
      var next = {}, all = ways(b, r);
      Object.keys(now).forEach(function (k) {
        var from = now[k];
        all.forEach(function (w) {
          var s = k.split(''), off = from.off, cost = from.cost + w.length;
          w.concat(b.pins.filter(function (p) { return p[0] === r; }).map(function (p) { return p[1]; })).forEach(function (g) { var t = s[g]; s[g] = s[g + 1]; s[g + 1] = t; });
          s = s.map(Number); dye(b, r, s);
          if (!fits(b, r, s)) return;
          if (near) for (var g = 0; g < b.n - 1; g++) if (!!near[key(r, g)] !== w.indexOf(g) >= 0) off++;
          var id = s.join(''), old = next[id];
          if (!old || cost < old.cost || (cost === old.cost && off < old.off)) next[id] = { cost: cost, off: off, n: old && old.cost === cost ? old.n + from.n : from.n, from: k, w: w };
          else if (cost === old.cost) old.n += from.n;
        });
      });
      steps.push(next); now = next;
    }
    var end = now[b.goal.join('')], x = {}, at = b.goal.join('');
    if (!end) return null;
    for (r = b.rows - 1; r >= 0; r--) { var e = steps[r][at]; e.w.forEach(function (g) { x[key(r, g)] = true; }); at = e.from; }
    return { par: end.cost, ways: end.n, x: x };
  }
  // One right step for a player who asks: { r, g } to tap, on a way that is finished with as few crossings as possible.
  function hint(b, x) {
    var s = solve(b, x), wrong = null, r, g;
    if (!s) return null;
    for (r = 0; r < b.rows; r++) for (g = 0; g < b.n - 1; g++) {
      var k = key(r, g);
      if (s.x[k] && !x[k]) return { r: r, g: g };
      if (x[k] && !s.x[k] && !wrong) wrong = { r: r, g: g };
    }
    return wrong;
  }
  function stars(par, used, helped) { var s = used <= par ? 3 : used <= par + 2 ? 2 : 1; return helped ? Math.min(2, s) : s; }

  // ---------- making boards (tools/make-levels.js) ----------
  // o: { n, rows, moves: [least, most], buttons, holes, pins, dyes, colors (fewer than n: twins) }
  // Knits something at random, then takes the crossings out and leaves only the needle, the pompoms and what is in the way.
  function make(o, rand) {
    function int(n) { return Math.floor(rand() * n); }
    function mix(a) { for (var i = a.length - 1; i > 0; i--) { var j = int(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    var i, r, g, b = { n: o.n, rows: o.rows, top: [], goal: [], buttons: [], dyes: [], holes: [], pins: [], par: 0 }, x = {}, all = mix([0, 1, 2, 3, 4, 5, 6]);
    for (i = 0; i < o.n; i++) b.top.push(all[i % (o.colors || o.n)]);
    mix(b.top);
    var spots = []; for (r = 0; r < o.rows; r++) for (g = 0; g < o.n - 1; g++) spots.push([r, g]);
    var want = o.moves[0] + int(o.moves[1] - o.moves[0] + 1) + (o.pins || 0), used = 0;
    mix(spots).forEach(function (s) { if (used < want && !x[key(s[0], s[1])] && !x[key(s[0], s[1] - 1)] && !x[key(s[0], s[1] + 1)]) { x[key(s[0], s[1])] = true; used++; } });
    if (used < want) return null;
    mix(Object.keys(x)).slice(0, o.pins || 0).forEach(function (k) { b.pins.push(k.split(',').map(Number)); delete x[k]; });
    mix(spots).some(function (s) { if (b.holes.length >= (o.holes || 0)) return true; if (!x[key(s[0], s[1])] && !why(b, s[0], s[1])) b.holes.push(s); return false; });
    var joints = []; for (r = 0; r < o.rows - 1; r++) for (i = 0; i < o.n; i++) joints.push([r, i]);
    mix(joints);
    for (i = 0; i < (o.dyes || 0); i++) { var d = joints.pop(); b.dyes.push([d[0], d[1], all[int(o.colors || o.n)]]); }
    var end = run(b, x), tidy = true;
    b.dyes.forEach(function (d) { var above = end.at[d[0] + 1][d[1]], old = end.color[d[0]][end.at[d[0]].indexOf(above)]; if (old === d[2]) tidy = false; });
    if (!tidy) return null;
    b.goal = end.color[o.rows].slice();
    // Buttons where they change something: the cheapest way without them must miss them.
    for (i = 0; i < (o.buttons || 0); i++) {
      var s0 = solve(b); if (!s0) return null;
      var seen = run(b, s0.x), q = joints.filter(function (j) { return end.color[j[0] + 1][j[1]] !== seen.color[j[0] + 1][j[1]] && !has(b.buttons, j[0], j[1]); })[0];
      if (!q) return null;
      b.buttons.push([q[0], q[1], end.color[q[0] + 1][q[1]]]);
    }
    var s = solve(b); if (!s) return null;
    b.par = s.par;
    return { board: b, ways: s.ways };
  }

  var api = { rng: rng, key: key, why: why, crossed: crossed, tap: tap, count: count, run: run, ways: ways, solve: solve, hint: hint, stars: stars, make: make };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Rules = api;
})(typeof self !== 'undefined' ? self : this);
