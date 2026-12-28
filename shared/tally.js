/* Tally marks scratched into the cabin wall (cabin.html), over the locked door: one for each whole hour played in all
 * games, like a prisoner counts days.
 *
 * Kalle, 28 Dec 2026: discreet, and the exact time with a few words when it is hovered or tapped. Only the player sees
 * them, never a friend who visits, and they give no points. The time is "mb.stats".secs (shared/arcadestats.js).
 * No DOM here, so Node can test it. */
(function (root) {
  'use strict';
  var W = 400, H = 88, TALL = 34, GROUP = 56, ROW = 44; // the wall there is, one scratch, five of them, and a row
  var SINCE = +new Date(2026, 11, 25, 12); // nothing was counted before this

  function hours(secs) { return Math.floor((secs > 0 ? secs : 0) / 3600); }
  // Every fifth goes across the four before it. More hours than there is room for make all of them smaller.
  function plan(n) {
    var groups = Math.ceil(n / 5), k = 1, row = function () { return Math.floor(W / (GROUP * k)); };
    while (row() * Math.floor(H / (ROW * k)) < groups) k *= .92;
    return { k: k, row: row(), w: Math.ceil(Math.min(groups, row()) * GROUP * k), h: Math.ceil(Math.ceil(groups / row()) * ROW * k) };
  }
  // A little crooked, but always the same for the same scratch.
  function wobble(i, salt) { var x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453; return (x - Math.floor(x) - .5) * 2; }
  // The scratches as one path, in the size plan() says.
  function path(n) {
    var q = plan(n), d = '', f = function (v) { return Math.round(v * q.k * 10) / 10; };
    for (var i = 0; i < n; i++) {
      var g = Math.floor(i / 5), x = g % q.row * GROUP + 8, y = Math.floor(g / q.row) * ROW + 5, j = i % 5;
      var a = [wobble(i, 1), wobble(i, 2), wobble(i, 3)];
      d += j === 4 ? 'M' + f(x - 5 + a[0]) + ' ' + f(y + TALL - 9 + a[1] * 3) + 'L' + f(x + 39 + a[2]) + ' ' + f(y + 8 + a[0] * 3)
        : 'M' + f(x + j * 11 + a[0] * 2) + ' ' + f(y + 1 + a[1] * 2) + 'L' + f(x + j * 11 + a[2] * 2) + ' ' + f(y + TALL + a[0] * 2);
    }
    return d;
  }
  // Dark in the groove and light along its edge, so it shows on every wallpaper.
  function draw(n) {
    var q = plan(n), d = path(n), w = Math.max(1.6, 3.6 * q.k), line = function (c, at) { return '<path d="' + d + '" transform="translate(' + at + ' ' + at + ')" fill="none" stroke="' + c + '" stroke-width="' + w.toFixed(1) + '" stroke-linecap="round"/>'; };
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + q.w + ' ' + q.h + '" width="' + q.w + '" height="' + q.h + '" aria-hidden="true">' + line('rgba(255,255,255,.4)', 1.3) + line('rgba(35,18,38,.72)', 0) + '</svg>';
  }
  function many(n, word) { return n.toLocaleString('en-GB') + ' ' + word + (n === 1 ? '' : 's'); }
  // before: this player was here before the time was counted
  function says(secs, before) {
    var h = hours(secs), m = Math.floor(secs / 60) % 60;
    return 'You have played for ' + many(h, 'hour') + (m ? ' and ' + many(m, 'minute') : '') + (before ? ' since 25 December' : '') + '. One scratch for every whole hour.';
  }

  var api = { W: W, H: H, SINCE: SINCE, hours: hours, plan: plan, draw: draw, says: says };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Tally = api;
})(typeof self !== 'undefined' ? self : this);
