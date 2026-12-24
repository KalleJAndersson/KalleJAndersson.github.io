/* scenery.js: a painted, living background for games that are made of page elements.
 *
 *   Scenery.mount({
 *     still: function (c, w, h, scene) {...},      the part that stands still, painted once per screen and size
 *     live:  function (c, w, h, t, scene) {...},   what moves, every frame; t in seconds
 *     scene: function () { return 'title'; }       optional; the default is the id of the .screen.show element
 *     follow: true                                 optional: paint again on scroll, for scenes drawn around page elements
 *   })                                             returns { redraw() }: paint the still part again
 *
 * It puts one canvas behind the page (z-index -1). With "reduce motion" the live part is drawn once.
 * Rules for live(): simple shapes and Scenery.pic() copies only. No blur, no new gradients, no emoji text.
 *
 * Drawing helpers: path, box, oval, disc, lin, glow, pic, put, rand, cloud, hills, tree, pine, bush, tuft, flower, face
 * Look of the page itself (logo, buttons, level tiles, cards): scenery.css */
(function (root) {
  'use strict';
  var doc = root.document;
  var calm = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var INK = '#2b2350';

  // ---------- drawing helpers ----------
  function path(c, d, fill, stroke, w) {
    var p = new Path2D(d);
    if (fill) { c.fillStyle = fill; c.fill(p); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = w || 3; c.lineCap = c.lineJoin = 'round'; c.stroke(p); }
  }
  function box(c, x, y, w, h, r, fill) {
    r = Math.min(r || 0, w / 2, h / 2);
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
  }
  function oval(c, x, y, rx, ry, fill, rot) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot || 0, 0, 6.2832); c.fill(); }
  function disc(c, x, y, r, fill) { oval(c, x, y, r, r, fill); }
  // Colours from y0 to y1, spread evenly.
  function lin(c, y0, y1, colors) { var g = c.createLinearGradient(0, y0, 0, y1); colors.forEach(function (k, i) { g.addColorStop(i / (colors.length - 1), k); }); return g; }
  function glow(c, x, y, r, rgb, a) {
    var g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(0.5, 'rgba(' + rgb + ',' + a * 0.35 + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // The same "random" numbers every time, so a resize does not move the trees.
  function rand(seed) { var a = seed >>> 0 || 1; return function (lo, hi) { a = (a * 1664525 + 1013904223) >>> 0; var v = a / 4294967296; return hi === undefined ? v : lo + v * (hi - lo); }; }

  // A drawing made once and then copied; draw(c) works around 0, 0 in the middle.
  var pics = {};
  function pic(key, w, h, draw) {
    if (pics[key]) return pics[key];
    var p = pics[key] = doc.createElement('canvas');
    p.width = Math.ceil(w * 2); p.height = Math.ceil(h * 2);
    var c = p.getContext('2d'); c.scale(2, 2); c.translate(w / 2, h / 2); draw(c);
    return p;
  }
  function put(c, p, x, y, k, rot, flip) {
    c.save(); c.translate(x, y); if (rot) c.rotate(rot); if (flip) c.scale(-1, 1);
    k = (k || 1) / 2; c.drawImage(p, -p.width * k / 2, -p.height * k / 2, p.width * k, p.height * k); c.restore();
  }
  function at(c, x, y, k, draw) { c.save(); c.translate(x, y); c.scale(k, k); draw(c); c.restore(); }

  // ---------- nature ----------
  function cloud(c, x, y, k, color, shade) {
    at(c, x, y, k, function () {
      if (shade) { oval(c, 0, 8, 58, 14, shade); disc(c, -26, 2, 18, shade); disc(c, 24, 2, 19, shade); }
      color = color || '#fff'; oval(c, 0, 4, 58, 13, color); disc(c, -26, -4, 19, color); disc(c, 0, -14, 25, color); disc(c, 26, -4, 20, color);
    });
  }
  // A row of rounded hills whose tops lie around y.
  function hills(c, w, h, y, high, step, fill, seed) {
    var r = rand(seed || 7), x = -step * r(), up = true;
    c.fillStyle = fill; c.beginPath(); c.moveTo(-step, h); c.lineTo(-step, y); 
    while (x < w + step) { var s = step * r(0.8, 1.25); c.quadraticCurveTo(x + s / 2, y + (up ? -high * r(0.7, 1.2) : high * 0.25), x + s, y + high * 0.12 * r(-1, 1)); x += s; up = !up; }
    c.lineTo(w + step * 2, h); c.closePath(); c.fill();
  }
  function tree(c, x, y, k, light, mid, dark) {
    light = light || '#8fd45f'; mid = mid || '#5fb548'; dark = dark || '#3b8f43';
    at(c, x, y, k, function () {
      oval(c, 0, 2, 34, 7, 'rgba(20,40,40,.2)');
      path(c, 'M-6 2 Q-4 -20 -7 -46 L7 -46 Q4 -20 8 2Z', '#8a5a34'); path(c, 'M1 -14 L14 -34 M-1 -20 L-13 -38', null, '#8a5a34', 5); path(c, 'M3 0 Q2 -20 4 -44', null, '#6d4426', 3);
      [[-22, -52, 22], [22, -52, 22], [0, -70, 30], [-4, -46, 22]].forEach(function (b) { disc(c, b[0], b[1] + 5, b[2], dark); });
      [[-22, -56, 20], [22, -56, 20], [0, -74, 28], [0, -52, 20]].forEach(function (b) { disc(c, b[0], b[1], b[2], mid); });
      [[-26, -63, 10], [-8, -86, 13], [18, -64, 9]].forEach(function (b) { oval(c, b[0], b[1], b[2], b[2] * 0.7, light, -0.5); });
    });
  }
  function pine(c, x, y, k, mid, dark, snow) {
    mid = mid || '#3f9463'; dark = dark || '#2d7350';
    at(c, x, y, k, function () {
      oval(c, 0, 2, 26, 5, 'rgba(20,40,40,.2)'); box(c, -5, -14, 10, 16, 2, '#7a4d2e');
      [[0, 30], [-22, 25], [-42, 19]].forEach(function (l) { path(c, 'M0 ' + (l[0] - 46) + ' L' + l[1] + ' ' + (l[0] - 8) + ' Q0 ' + (l[0] + 2) + ' ' + -l[1] + ' ' + (l[0] - 8) + 'Z', mid); path(c, 'M0 ' + (l[0] - 46) + ' L' + l[1] + ' ' + (l[0] - 8) + ' Q' + l[1] * 0.5 + ' ' + (l[0] - 2) + ' 2 ' + (l[0] - 3) + 'Z', dark);
        if (snow) path(c, 'M0 ' + (l[0] - 46) + ' L' + l[1] * 0.45 + ' ' + (l[0] - 30) + ' Q0 ' + (l[0] - 22) + ' ' + -l[1] * 0.45 + ' ' + (l[0] - 30) + 'Z', snow); });
    });
  }
  function bush(c, x, y, k, mid, dark, light) {
    at(c, x, y, k, function () {
      dark = dark || '#3b8f43'; mid = mid || '#5fb548'; light = light || '#8fd45f';
      [[-24, -10, 17], [24, -10, 17], [0, -18, 23]].forEach(function (b) { disc(c, b[0], b[1], b[2], dark); });
      [[-24, -13, 14], [23, -13, 14], [0, -22, 19]].forEach(function (b) { disc(c, b[0], b[1], b[2], mid); });
      oval(c, -8, -32, 8, 4, light, -0.4); oval(c, -29, -20, 6, 3, light, -0.5);
    });
  }
  function tuft(c, x, y, k, color) { at(c, x, y, k, function () { path(c, 'M-7 0 Q-8 -8 -12 -13 M-2 0 Q-3 -12 -4 -19 M3 0 Q4 -10 8 -16 M7 0 Q10 -5 14 -8', null, color || '#4fa345', 3); }); }
  function flower(c, x, y, k, color, eye, stem) {
    at(c, x, y, k, function () {
      if (stem !== false) { path(c, 'M0 0 Q2 -10 0 -20', null, stem || '#3f8f3f', 3); oval(c, 6, -8, 6, 3, stem || '#3f8f3f', -0.6); }
      for (var i = 0; i < 5; i++) { var a = i * 1.2566 - 1.57; disc(c, Math.cos(a) * 6, -22 + Math.sin(a) * 6, 4.8, color); }
      disc(c, 0, -22, 4, eye || '#ffd23f');
    });
  }
  // Two eyes, cheeks and a mouth around 0, 0. mood: 'smile' (default), 'o', 'sad', 'grin', 'sleep'
  function face(c, x, y, k, mood, ink) {
    ink = ink || INK;
    at(c, x, y, k, function () {
      [-1, 1].forEach(function (s) {
        if (mood === 'sleep') path(c, 'M' + (s * 9 - 4) + ' 0 q4 4 8 0', null, ink, 2.4);
        else { oval(c, s * 9, 0, 4, 5.4, ink); disc(c, s * 9 - 1.3, -2, 1.6, '#fff'); }
        oval(c, s * 16, 7, 4.4, 2.8, 'rgba(255,90,120,.4)');
      });
      if (mood === 'o') oval(c, 0, 9, 3.4, 4.4, ink);
      else if (mood === 'sad') path(c, 'M-5 11 Q0 6 5 11', null, ink, 2.4);
      else if (mood === 'grin') path(c, 'M-7 5 Q0 7 7 5 Q6 14 0 14 Q-6 14 -7 5Z', ink);
      else path(c, 'M-5 6 Q0 12 5 6', null, ink, 2.4);
    });
  }

  // ---------- the canvas behind the page ----------
  function mount(o) {
    var cv = doc.createElement('canvas'), back = doc.createElement('canvas'), c = cv.getContext('2d', { alpha: false });
    var w = 0, h = 0, dpr = 1, was = null, stale = true, last = -1;
    cv.id = 'scenery'; cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:fixed;left:0;top:0;z-index:-1;pointer-events:none;display:block';
    doc.body.insertBefore(cv, doc.body.firstChild);
    var where = o.scene || function () { var s = doc.querySelector('.screen.show'); return s ? s.id : was; };
    function fit() {
      w = root.innerWidth; h = root.innerHeight;
      dpr = Math.min(2, root.devicePixelRatio || 1, Math.sqrt(2.6e6 / Math.max(1, w * h)));
      cv.width = back.width = Math.max(1, Math.round(w * dpr)); cv.height = back.height = Math.max(1, Math.round(h * dpr));
      cv.style.width = w + 'px'; cv.style.height = h + 'px'; stale = true;
    }
    function frame(now) {
      root.requestAnimationFrame(frame);
      if (doc.hidden) return;
      var s = where();
      if (s !== was) { was = s; stale = true; }
      // 30 pictures a second are enough behind a game, and leave the phone cool
      if (!stale && (calm || !o.live || now - last < 30)) return;
      last = now;
      if (stale) { var b = back.getContext('2d', { alpha: false }); b.setTransform(dpr, 0, 0, dpr, 0, 0); b.save(); o.still(b, w, h, s); b.restore(); stale = false; }
      c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(back, 0, 0); c.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (o.live) { c.save(); o.live(c, w, h, calm ? 1 : now / 1000, s); c.restore(); }
    }
    fit();
    root.addEventListener('resize', function () { if (root.innerWidth !== w || root.innerHeight !== h) fit(); });
    // follow: the still part is drawn around page elements, so it has to move when they scroll
    if (o.follow) doc.addEventListener('scroll', function () { stale = true; }, true);
    root.requestAnimationFrame(frame);
    return { redraw: function () { stale = true; } };
  }

  root.Scenery = { mount: mount, path: path, box: box, oval: oval, disc: disc, lin: lin, glow: glow, rand: rand, pic: pic, put: put, at: at,
    cloud: cloud, hills: hills, tree: tree, pine: pine, bush: bush, tuft: tuft, flower: flower, face: face, INK: INK, calm: calm };
})(window);
