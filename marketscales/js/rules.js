/* Market Scales rules, no DOM.
 *
 * Every fruit weighs a whole number of kilos that the player never sees. The clues
 * are earlier weighings: t 0 = level, -1 = left side heavier, 1 = right side
 * heavier. Iron weights (w1, w2, w5) weigh what they say. The player fills the
 * right pan from the stock until it weighs the same as the left pan.
 */
(function (root) {
  'use strict';

  var IRON = { w1: 1, w2: 2, w5: 5 };
  var TRIES = 3;

  function weigh(items, w) { return items.reduce(function (s, id) { return s + (IRON[id] || w[id]); }, 0); }
  // 0 level, -1 left heavier, 1 right heavier
  function tilt(left, right, w) { var d = weigh(right, w) - weigh(left, w); return d > 0 ? 1 : d < 0 ? -1 : 0; }
  function fits(clues, w) { return clues.every(function (c) { return tilt(c.l, c.r, w) === c.t; }); }

  // Every fruit in the level, iron left out.
  function fruits(level) {
    var seen = {};
    level.clues.forEach(function (c) { c.l.concat(c.r).forEach(function (id) { seen[id] = 1; }); });
    level.left.concat(Object.keys(level.stock)).forEach(function (id) { seen[id] = 1; });
    return Object.keys(seen).filter(function (id) { return !IRON[id]; }).sort();
  }
  // All weights 1..max that agree with the clues: what a perfect thinker knows.
  function possible(level, clues, max) {
    var ids = fruits(level), out = [], w = {};
    (function go(k) {
      if (k === ids.length) { if (fits(clues, w)) out.push(Object.assign({}, w)); return; }
      for (var v = 1; v <= max; v++) { w[ids[k]] = v; go(k + 1); }
    })(0);
    return out;
  }
  // Every way to fill the right pan from the stock.
  function fills(level) {
    var ids = Object.keys(level.stock), out = [];
    (function go(k, pan) {
      if (k === ids.length) { if (pan.length) out.push(pan); return; }
      for (var n = 0, p = pan; n <= level.stock[ids[k]]; n++, p = p.concat(ids[k])) go(k + 1, p);
    })(0, []);
    return out;
  }
  // The fills that are certain to balance, whatever the hidden weights are.
  function answers(level, clues, max) {
    var ws = possible(level, clues, max);
    if (!ws.length) return [];
    return fills(level).filter(function (p) { return ws.every(function (w) { return tilt(level.left, p, w) === 0; }); });
  }
  // The fewest pieces that balance the scale.
  function fewest(level) {
    return fills(level).reduce(function (n, p) { return p.length < n && !tilt(level.left, p, level.w) ? p.length : n; }, Infinity);
  }
  function stars(misses) { return Math.max(0, TRIES - misses); }

  var api = { IRON: IRON, TRIES: TRIES, weigh: weigh, tilt: tilt, fits: fits, fruits: fruits, possible: possible, fills: fills, answers: answers, fewest: fewest, stars: stars };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Rules = api;
})(this);
