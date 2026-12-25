/* Pull back to aim: how hard a pull is. No DOM (node shared/tests/aim.test.js).
 * Used by Putt It There and Nothing But Nest; use it for every game where a longer pull is a harder shot. */
(function (root) {
  'use strict';
  var EDGE = 16, EDGE_DOWN = 26, LEAST = 24;      // px kept free at the sides and top, and at the bottom of the screen

  // 0..1. from, to: where the finger went down and is now; w, h: the screen; full: the pull for full power
  // when there is room; slack: px that count for nothing. Close to an edge the first bit of a pull feels the
  // same, then the power climbs faster, so it is full just before the finger runs out of screen.
  function pull(from, to, w, h, full, slack) {
    var dx = to.x - from.x, dy = to.y - from.y, d = Math.sqrt(dx * dx + dy * dy);
    if (d < slack + 6) return 0;
    var rx = dx > 0 ? w - EDGE - from.x : from.x - EDGE, ry = dy > 0 ? h - EDGE_DOWN - from.y : from.y - EDGE;
    var room = Math.min(dx ? rx * d / Math.abs(dx) : Infinity, dy ? ry * d / Math.abs(dy) : Infinity);
    room = Math.min(full, Math.max(LEAST, room - slack));
    var u = Math.min(1, (d - slack) / room), k = room / full;
    return k * u + (1 - k) * u * u * u;
  }

  var api = { pull: pull };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Aim = api;
})(typeof window !== 'undefined' ? window : this);
