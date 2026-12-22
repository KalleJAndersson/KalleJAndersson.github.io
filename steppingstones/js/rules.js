/* Stepping Stones rules, no DOM.
 *
 * The river is a grid of stones. The frog starts on the near bank (below the
 * last row), hops up, down, left or right, and each stone changes its total:
 * "4" adds, "-3" takes away, "x2" doubles, "." is open water. A trailing "*" is a fly
 * that must be eaten before the far bank opens. A stone sinks once the frog
 * has left it. From the top row it can hop ashore only with the exact target.
 */
(function (root) {
  'use strict';

  function parse(level) {
    var g = { w: level.rows[0].length, h: level.rows.length, target: level.target, cells: [], flies: 0 };
    level.rows.forEach(function (row) {
      row.forEach(function (c) {
        var fly = /\*$/.test(c), t = c.replace('*', '');
        if (fly) g.flies++;
        g.cells.push(t === '.' ? null : { label: t.replace('-', '−').replace('x', '×'), fly: fly, times: t[0] === 'x', v: +t.replace('x', '') });
      });
    });
    return g;
  }
  function total(g, path) {
    return path.reduce(function (s, i) { var c = g.cells[i]; return c.times ? s * c.v : s + c.v; }, 0);
  }
  function flies(g, path) { return path.filter(function (i) { return g.cells[i].fly; }).length; }

  // Where the frog can hop next (stone indexes).
  function moves(g, path) {
    var out = [], w = g.w, i, at = path[path.length - 1];
    if (!path.length) {
      for (i = 0; i < w; i++) out.push((g.h - 1) * w + i);
    } else {
      if (at % w) out.push(at - 1);
      if (at % w < w - 1) out.push(at + 1);
      if (at >= w) out.push(at - w);
      if (at < (g.h - 1) * w) out.push(at + w);
    }
    return out.filter(function (n) { return g.cells[n] && path.indexOf(n) < 0; });
  }
  function atTop(g, path) { return path.length > 0 && path[path.length - 1] < g.w; }
  function canLand(g, path) { return atTop(g, path) && total(g, path) === g.target && flies(g, path) === g.flies; }
  function stars(backs) { return backs === 0 ? 3 : backs <= 3 ? 2 : 1; }

  // Calls fn(path) for every path that ends in the top row.
  function eachPath(g, fn) {
    (function go(path) {
      if (atTop(g, path)) fn(path);
      moves(g, path).forEach(function (m) { path.push(m); go(path); path.pop(); });
    })([]);
  }

  var api = { parse: parse, total: total, flies: flies, moves: moves, atTop: atTop, canLand: canLand, stars: stars, eachPath: eachPath };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Rules = api;
})(this);
