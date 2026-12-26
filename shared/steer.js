/* steer.js: up, right, down and left for games on a grid (congatulations, crumbsafterdark). Swipe anywhere on the
 * element, also several turns in one stroke without lifting the finger, or use the arrow keys or WASD.
 *
 *   Steer(element, function (dir) {...}, function () { return true while a round is going on; })
 *   dir: 0 up, 1 right, 2 down, 3 left. The same direction can come more than once in a row. */
(function (root) {
  'use strict';
  var FAR = 15;      // pixels before a movement of the finger counts
  var KEYS = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3, w: 0, d: 1, s: 2, a: 3, W: 0, D: 1, S: 2, A: 3 };
  function way(dx, dy, far) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) < far) return -1;
    return Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 1 : 3 : dy > 0 ? 2 : 0;
  }
  function Steer(el, turn, on) {
    var id = null, x = 0, y = 0;
    el.addEventListener('pointerdown', function (e) { if (e.button > 0 || !on()) return; id = e.pointerId; x = e.clientX; y = e.clientY; if (el.setPointerCapture) try { el.setPointerCapture(id); } catch (err) { /* already gone */ } });
    el.addEventListener('pointermove', function (e) {
      if (e.pointerId !== id || !on()) return;
      var d = way(e.clientX - x, e.clientY - y, FAR);
      if (d < 0) return;
      x = e.clientX; y = e.clientY; turn(d);
    });
    ['pointerup', 'pointercancel'].forEach(function (t) { el.addEventListener(t, function (e) { if (e.pointerId === id) id = null; }); });
    root.addEventListener('keydown', function (e) {
      if (!on() || !(e.key in KEYS) || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault(); if (!e.repeat) turn(KEYS[e.key]);
    });
  }
  Steer.way = way;
  Steer.DX = [0, 1, 0, -1]; Steer.DY = [-1, 0, 1, 0];
  root.Steer = Steer;
})(window);
