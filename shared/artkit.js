/* artkit.js: short drawing helpers on top of playkit.js, for games whose pictures are drawn in code
 * (greaseglory, lootbehold, outtolaunch). Load after playkit.js.
 *
 *   A.P(c, path, fill, stroke, width)   an SVG path          A.R / A.O / A.D   rounded box, oval, disc
 *   A.lin(c, y0, y1, a, b, ...)         gradient downwards    A.both(f)         f(-1), f(1): left and right alike
 *   A.unit(key, w, h, size, draw)       a picture made once: draw around 0, 0 in w x h, shown at `size` per 100
 *   A.put(c, pic, x, y, scale, turn)    copies a picture with its middle at x, y
 *   A.sticker(key, size, draw, rim, look)  the same with a pale rim, so it stands out from what lies under it
 *   A.word(text, size, color, rim)      big letters with a rim, as a picture
 *   A.glow(size, color)                 soft light                A.rnd(i)      the same "random" number every time
 * Pictures are made at 2 dots per pixel; A.put counts on that. */
(function (root) {
  'use strict';
  var K = root.PlayKit, FONT = 'ui-rounded, "Arial Rounded MT Bold", "Nunito", system-ui, sans-serif';
  function P(c, d, fill, stroke, w) { var p = new Path2D(d); if (fill) { c.fillStyle = fill; c.fill(p); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = w || 3; c.lineCap = c.lineJoin = 'round'; c.stroke(p); } }
  function R(c, x, y, w, h, r, fill) { K.box(c, x, y, w, h, r); c.fillStyle = fill; c.fill(); }
  function O(c, x, y, rx, ry, fill, rot) { K.oval(c, x, y, rx, ry, fill, rot); }
  function D(c, x, y, r, fill) { K.disc(c, x, y, r, fill); }
  function ring(c, x, y, r, color, w) { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.stroke(); }
  function lin(c, y0, y1) { var g = c.createLinearGradient(0, y0, 0, y1), n = arguments.length - 3; for (var i = 0; i < n; i++) g.addColorStop(n > 1 ? i / (n - 1) : 0, arguments[i + 3]); return g; }
  function both(f) { f(-1); f(1); }
  function at(c, x, y, k, f, a, b) { c.save(); c.translate(x, y); c.scale(k, k); f(c, a, b); c.restore(); }
  function rnd(i) { var a = Math.sin(i * 127.1 + 3.7) * 43758.5; return a - Math.floor(a); }
  function unit(key, w, h, size, f) { return K.pic(key + '@' + Math.round(size), w * size / 100, h * size / 100, function (c) { c.scale(size / 100, size / 100); c.translate(w / 2, h / 2); f(c); }); }
  function put(c, pic, x, y, k, rot) {
    var w = pic.width / 2 * (k === undefined ? 1 : k), h = pic.height / 2 * (k === undefined ? 1 : k);
    if (rot) { c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(pic, -w / 2, -h / 2, w, h); c.restore(); } else c.drawImage(pic, x - w / 2, y - h / 2, w, h);
  }
  function word(t, size, color, rim) {
    t = String(t);
    return K.pic('w' + t + color + rim + Math.round(size), size * (0.72 * t.length + 1), size * 1.5, function (c) {
      var x = size * (0.72 * t.length + 1) / 2, y = size * 0.75; c.font = '900 ' + size + 'px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
      if (rim !== 'none') { c.lineJoin = 'round'; c.lineWidth = size * 0.26; c.strokeStyle = rim || '#22222e'; c.strokeText(t, x, y); }
      c.fillStyle = color; c.fillText(t, x, y);
    });
  }
  // look: a colour laid over the picture (for things that lie under others), or ''.
  function sticker(key, size, f, rim, look) {
    return K.pic('k' + key + (look || '') + '@' + Math.round(size), size * 1.2, size * 1.2, function (c) {
      var n = Math.round(size * 2.4), a = document.createElement('canvas'), b = document.createElement('canvas'), q, i, e = size * 0.07;
      a.width = b.width = a.height = b.height = n;
      q = a.getContext('2d'); q.translate(n / 2, n / 2); q.scale(size * 2 / 100, size * 2 / 100); f(q);
      q = b.getContext('2d'); q.drawImage(a, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = rim || '#fff'; q.fillRect(0, 0, n, n);
      c.setTransform(1, 0, 0, 1, 0, 0);
      for (i = 0; i < 14; i++) c.drawImage(b, Math.cos(i * 0.449) * e, Math.sin(i * 0.449) * e);
      c.drawImage(a, 0, 0);
      if (look) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = look; c.fillRect(0, 0, n, n); }
    });
  }
  function glow(size, color) { return K.pic('glow' + color + Math.round(size), size, size, function (c) { var g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2); g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, size, size); }, 2); }

  root.Art = { FONT: FONT, P: P, R: R, O: O, D: D, ring: ring, lin: lin, both: both, at: at, rnd: rnd, unit: unit, put: put, word: word, sticker: sticker, glow: glow };
})(window);
