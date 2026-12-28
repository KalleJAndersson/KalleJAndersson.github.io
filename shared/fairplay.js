/* Fair play: the same round on a phone and on a computer.
 *
 *   FairPlay.fade(d, reach, soft)  how clearly something d ahead is drawn: 1 up to `reach` (what a phone shows),
 *                                  then fading to 0 over `soft`. A wide screen shows more scenery, never more warning.
 *   FairPlay.even(dt, step)        calls step(part) with parts of at most 1/120 s, so that a fast screen (120 or
 *                                  144 pictures a second) and a slow one play by the same physics.
 *   FairPlay.pace(share)           how fast points run out when only `share` (0-1) of a picture fits on the screen
 *                                  and the rest must be dragged into view: 1 for all of it, down towards 0.6.
 *
 * Tests: node shared/tests/fairplay.test.js */
(function (root) {
  'use strict';
  var PART = 1 / 120;
  function fade(d, reach, soft) { return Math.max(0, Math.min(1, 1 - (d - reach) / (soft || 1))); }
  function even(dt, step) {
    var n = Math.max(1, Math.ceil(dt / PART - 0.05)), i;
    for (i = 0; i < n; i++) step(dt / n);
  }
  function pace(share) { return 0.6 + 0.4 * Math.max(0, Math.min(1, share)); }
  var api = { fade: fade, even: even, pace: pace };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FairPlay = api;
})(typeof self !== 'undefined' ? self : this);
