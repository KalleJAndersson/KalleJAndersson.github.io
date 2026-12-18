/*
 * Living Bridge: a simple gardener bot. No DOM. Used by tools/sim.js to check
 * every level can be crossed, and by the daily ravine maker (rules.dailyLevel)
 * so each daily is always crossable. The browser loads it too (global LBBot)
 * for the 💡 hint.
 */
(function (root) {
  'use strict';
  var LB = root.LB || (typeof require !== 'undefined' ? require('./rules.js') : null);

  // First step { d: direction index, dist } from a bud towards the nearest goal, or null.
  // goals: 'far' = far cliff or the other plant, 'dew' = nearest undrunk dew drop.
  function route(st, tip, goal) {
    var lv = st.lv, start = LB.k(tip.x, tip.y), prev = {}, queue = [start];
    prev[start] = null;
    function isGoal(x, y) {
      var key = LB.k(x, y), c = st.cells[key];
      if (goal === 'dew') return lv.dew[key] && !st.drunk[key] && !c;
      if (c) return c.plant !== tip.plant;
      return x === (tip.side === 0 ? lv.w - 1 : 0);
    }
    for (var i = 0; i < queue.length; i++) {
      var cur = queue[i], p = cur.split(',').map(Number);
      if (i > 0 && isGoal(p[0], p[1])) {
        var step = cur;
        while (prev[step] !== start) step = prev[step];
        var s = step.split(',').map(Number);
        var dist = 0;
        for (var q = cur; q !== start; q = prev[q]) dist++;
        for (var d = 0; d < 8; d++) if (tip.x + LB.DIRS[d][0] === s[0] && tip.y + LB.DIRS[d][1] === s[1]) return { d: d, dist: dist };
      }
      // Prefer straight moves first so stems stay short and tidy.
      [0, 4, 2, 6, 1, 3, 5, 7].forEach(function (d) {
        var x = p[0] + LB.DIRS[d][0], y = p[1] + LB.DIRS[d][1], key = LB.k(x, y);
        if (!LB.inside(lv, x, y) || lv.rocks[key] || key in prev) return;
        var c = st.cells[key];
        if (c && c.plant === tip.plant) return;
        if (c && !isGoal(x, y)) return;
        if (i === 0 && !LB.canSteer(st, tip, d)) return;
        prev[key] = cur;
        if (!c) queue.push(key); else queue.push(key);
      });
    }
    return null;
  }

  // One gardening turn: snip wild shoots, point buds the right way.
  function tend(st, opts) {
    opts = opts || {};
    LB.tips(st).forEach(function (t) {
      var key = LB.k(t.x, t.y);
      if (!st.cells[key] || !st.cells[key].tip) return;
      var r = opts.dew ? route(st, t, 'dew') : null;
      if (t.wild) {
        if (r && r.dist <= 3) LB.steer(st, key, r.d); else LB.snip(st, key);
        return;
      }
      if (!opts.dew || (r && r.dist > 2)) r = null;
      r = r || route(st, t, 'far');
      if (r) LB.steer(st, key, r.d);
    });
  }

  // Play a whole level. opts.dew: fetch dew drops first. opts.sturdy: wait for an extra ring.
  function play(lv, opts) {
    opts = opts || {};
    var st = LB.start(lv), w = LB.weight(lv);
    while (st.day < lv.days + (opts.noLimit ? 30 : 0)) {
      tend(st, opts);
      LB.grow(st);
      var p = LB.bestPath(st, 1);
      if (p && p.rings >= w + (opts.sturdy ? 1 : 0)) return LB.cross(st);
      if (st.day >= lv.days && !opts.noLimit) return LB.cross(st);
    }
    return LB.cross(st);
  }

  function best(lv, noLimit) {
    var top = null;
    [{}, { sturdy: 1 }, { dew: 1 }, { dew: 1, sturdy: 1 }].forEach(function (o) {
      o.noLimit = noLimit;
      var r = play(lv, o);
      if (r.ok && (!top || r.score > top.score)) top = r;
    });
    return top;
  }

  var api = { route: route, tend: tend, play: play, best: best };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.LBBot = api;
})(this);
