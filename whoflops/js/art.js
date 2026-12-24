/* Who Flops First: the places behind the lanes and on the title screen. People and things come from shared/toons.js. */
(function (root) {
  'use strict';
  var S = root.Scenery, T = root.Toons, P = S.path, theme = 'banana', titleW = 0;
  // Per theme: ground from top to bottom, lane, lane edge, and what lies around.
  var LOOK = {
    banana: { ground: ['#8fd45f', '#5fae48'], lane: '#e9cf9a', edge: '#c9a566', dot: 'rgba(160,115,60,.22)' },
    ice: { ground: ['#e6f6ff', '#a9d6ee'], lane: '#bfe8fb', edge: '#8cc6e4', dot: 'rgba(255,255,255,.7)' },
    soap: { ground: ['#8a5a3c', '#6f4530'], lane: '#f3e2c8', edge: '#c9a27a', dot: 'rgba(170,115,70,.18)' },
    rake: { ground: ['#79bf52', '#4c9440'], lane: '#a9dc72', edge: '#5c9c3e', dot: 'rgba(60,130,50,.25)' },
    skate: { ground: ['#6f7690', '#4e546d'], lane: '#b4bace', edge: '#8389a0', dot: 'rgba(80,85,110,.2)' }
  };
  // The track runs through the empty space the title page keeps for it.
  function horizon() { var b = document.querySelector('.track').getBoundingClientRect(); return b.height ? Math.round(b.bottom - 150) : Math.round(root.innerHeight * 0.44); }
  function look() { return LOOK[theme]; }
  function still(c, w, h, scene) {
    if (scene === 'title' || scene === 'end') return title(c, w, h);
    var L = look(), r = S.rand(5), i, x, y, n = w * h / 7000;
    c.fillStyle = S.lin(c, 0, h, L.ground); c.fillRect(0, 0, w, h);
    if (theme === 'soap') {     // café floor: checked tiles
      var s = 64; for (y = 0; y < h; y += s) for (x = (w / 2) % (2 * s) - 2 * s; x < w; x += s) if ((Math.round(x / s) + y / s) % 2) { c.fillStyle = 'rgba(255,235,205,.1)'; c.fillRect(x, y, s, s); }
    } else if (theme === 'skate') { for (x = (w / 2) % 120 - 120; x < w; x += 120) { c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(x, 0, 3, h); } for (y = 40; y < h; y += 160) { c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(0, y, w, 3); } }
    else for (i = 0; i < n; i++) S.oval(c, r(0, w), r(0, h), r(20, 60), r(8, 20), i % 2 ? 'rgba(255,255,230,.09)' : 'rgba(20,80,60,.07)');
    var lane = Math.min(w, h * 360 / 640) / 2 + 8;      // half the width of the playing field
    for (i = 0; i < n; i++) {
      x = r(0, w); y = r(20, h);
      if (Math.abs(x - w / 2) < lane + 18) continue;
      if (theme === 'banana' || theme === 'rake') { if (i % 9 === 0) S.tree(c, x, y, r(0.9, 1.4)); else if (i % 9 < 3) S.bush(c, x, y, r(0.6, 1)); else if (i % 2) S.flower(c, x, y, 0.8, ['#fff', '#ffd1e6', '#ffe27a'][i % 3]); else S.tuft(c, x, y, 0.9); }
      else if (theme === 'ice') { if (i % 7 === 0) S.pine(c, x, y, r(0.9, 1.4), '#3f8f7a', '#2d6f66', '#fff'); else if (i % 7 === 1) T.draw(c, '⛄', x, y, 70); else if (i % 7 < 4) P(c, 'M' + x + ' ' + y + ' l14 -6 l8 9 l16 -8', null, 'rgba(255,255,255,.7)', 3); }
      else if (i % 8 === 0) T.draw(c, theme === 'soap' ? ['🪑', '☕', '🍩'][(i / 8) % 3] : ['🌳', '🥤', '👟'][(i / 8) % 3], x, y, theme === 'soap' ? 66 : 74);
    }
    S.glow(c, w / 2, h * 0.3, Math.max(300, w * 0.4), '255,250,220', 0.22);
  }
  function title(c, w, h) {
    var line = horizon();
    c.fillStyle = S.lin(c, 0, line, ['#53b7ee', '#a9e2f7', '#fdf3cf']); c.fillRect(0, 0, w, h);
    S.disc(c, w * 0.86, h * 0.1, 34, '#fff3b0'); S.glow(c, w * 0.86, h * 0.1, 130, '255,240,170', 0.6);
    S.cloud(c, w * 0.16, h * 0.13, 0.9); S.cloud(c, w * 0.62, h * 0.05, 0.6, 'rgba(255,255,255,.85)');
    S.hills(c, w, h, line - 40, 60, 250, '#a5dd9a', 3); S.hills(c, w, h, line - 12, 36, 190, '#83cb6d', 8);
    for (var x = 20, i = 0; x < w; x += 92, i++) S.tree(c, x, line + 4 + i % 2 * 6, 0.75 + i % 3 * 0.12);
    c.fillStyle = S.lin(c, line, h, ['#7ccb55', '#4c9f47']); c.fillRect(0, line, w, h - line);
    // the running track the title people slip on
    c.fillStyle = '#c9a566'; c.fillRect(0, line + 34, w, 104); c.fillStyle = '#efd7a4'; c.fillRect(0, line + 39, w, 94); c.fillStyle = 'rgba(255,255,255,.75)'; for (x = (w / 2) % 60 - 60; x < w; x += 60) c.fillRect(x, line + 84, 34, 5);
    var r = S.rand(6); for (i = 0; i < w * (h - line) / 9000; i++) { x = r(0, w); var y = r(line + 160, h); if (i % 3) S.tuft(c, x, y, 0.9, '#3f8f3f'); else S.flower(c, x, y, 0.8, ['#fff', '#ffd1e6', '#ffe27a'][i % 9 / 3]); }
  }
  // Four runners cross the title and go down on their bananas.
  var CAST = ['🧙', '👵', '🤠', '🦸'];
  function live(c, w, h, t, scene) {
    if (scene !== 'title') return;
    var line = horizon(), big = Math.min(104, w * 0.25), gap = Math.max(1, (w + 200) / 4);
    CAST.forEach(function (who, i) {
      var spot = gap * (i + 0.72) - 60, T0 = 5.6, u = (t + i * 1.4) % T0, x, y = line + 74 + i % 2 * 44, run = 2.6;
      if (u < run) { x = spot - (run - u) * 130; T.draw(c, '🍌', spot + 14, y - 8, 34); T.person(c, who, x, y, big, { run: u * 2.4 }); }
      else { var k = Math.min(1, (u - run) / 0.8); if (u > T0 - 0.5) c.globalAlpha = (T0 - u) * 2; if (k < 1) T.person(c, who, spot + k * 40, y - Math.sin(k * 3.14) * 70, big, { rot: k * 7.85, mood: 'shock', arms: 'up' }); else { T.person(c, who, spot + 40, y, big, { rot: 1.57, mood: 'dizzy' }); T.draw(c, '💫', spot + 74, y - 46 + Math.sin(t * 6) * 3, 34); } T.draw(c, '🍌', spot - k * 50, y - 8 - Math.sin(k * 3.14) * 90, 34); c.globalAlpha = 1; }
    });
  }
  var scene = S.mount({ still: still, live: live, follow: true });
  root.Art = { look: look, theme: function (id) { theme = id; scene.redraw(); } };
})(window);
