/* Photo Peek Party: a party at night behind every screen, with a mirror ball, hanging photos and guests taking pictures.
 * Painted with shared/scenery.js; the guests are from shared/toons.js. The start screen is #home. */
(function () {
  'use strict';
  var S = Scenery, box = S.box, oval = S.oval, disc = S.disc, path = S.path, lin = S.lin;
  var start = document.getElementById('home'), CONFETTI = ['#ffe14d', '#3fe0e8', '#ff7ac0', '#fff', '#9dff8a'];
  var LEFT = [['👵', 0.06, 0], ['🧔', 0.15, 26], ['👩‍🦰', 0.245, 0]], RIGHT = [['🧑‍🎤', 0.755, 0], ['👸', 0.85, 26], ['🧑', 0.94, 0]];
  function at() { return start.classList.contains('hidden') ? 'in' : 'home'; }
  function floorAt(w, h) { return w > 900 ? h * 0.76 : h * 0.86; }

  // One instant photo on a peg, its top edge in the middle at x, y.
  function photo(c, x, y, s, rot, n) {
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(s / 100, s / 100);
    box(c, -46, 4, 100, 118, 5, 'rgba(30,0,50,.35)'); box(c, -50, 0, 100, 118, 5, '#fffdf8');
    c.save(); box(c, -42, 8, 84, 80, 3, null); c.clip();
    c.fillStyle = lin(c, 8, 88, [['#ffd76a', '#ff8f5a'], ['#8fe3ff', '#d8f7ff'], ['#c7a6ff', '#ff9fd0'], ['#7fe0b0', '#e8ffd0'], ['#2b2d6e', '#7a4fb0']][n % 5]); c.fillRect(-42, 8, 84, 80);
    if (n % 5 === 0) { disc(c, 0, 62, 24, '#fff1b8'); path(c, 'M-42 88V70Q-20 52 0 70T42 66V88Z', '#b8473f'); }
    else if (n % 5 === 1) { path(c, 'M-42 88L-12 36L6 62L18 46L46 88Z', '#5f7fb8'); path(c, 'M-21 52L-12 36L-3 50L-12 56Z', '#fff'); }
    else if (n % 5 === 2) { Toons.person(c, '👩‍🦰', -14, 128, 100); Toons.person(c, '🧔', 20, 132, 100); }
    else if (n % 5 === 3) { S.tree(c, 0, 88, 0.72); }
    else { disc(c, 18, 28, 9, '#fff3c4'); for (var i = 0; i < 5; i++) { box(c, -42 + i * 18, 50 + (i * 7) % 16, 16, 50, 1, '#191a45'); disc(c, -34 + i * 18, 62 + (i * 7) % 16, 2, '#ffe07a'); } }
    path(c, 'M-42 8H4L-42 60Z', 'rgba(255,255,255,.18)'); c.restore();
    path(c, 'M-24 103q12 -8 22 0t24 -2', null, 'rgba(70,40,110,.45)', 3); box(c, -5, -11, 10, 24, 3, CONFETTI[n % 3]); c.restore();
  }
  // Photos on a sagging string from x0 to x1.
  function line(c, x0, x1, y, sag, n, size, seed) {
    path(c, 'M' + x0 + ' ' + y + ' Q' + (x0 + x1) / 2 + ' ' + (y + sag * 2) + ' ' + x1 + ' ' + y, null, 'rgba(255,235,255,.75)', 2.5);
    for (var i = 0; i < n; i++) { var q = (i + 0.5) / n; photo(c, x0 + (x1 - x0) * q, y + 4 * sag * q * (1 - q), size, (i % 2 ? 1 : -1) * 0.06, i + seed); }
  }
  function camera(c, x, y, k, color) {
    c.save(); c.translate(x, y); c.scale(k, k); box(c, -8, -19, 18, 10, 3, '#2b2146'); box(c, -21, -13, 42, 28, 6, '#2b2146'); box(c, -21, -5, 42, 11, 0, color);
    disc(c, 0, 1, 11, '#efe9ff'); disc(c, 0, 1, 8.5, '#1a1430'); disc(c, 0, 1, 5, '#4a66c8'); disc(c, -2.6, -1.8, 2, '#fff'); box(c, 11, -11, 7, 5, 1.5, '#fff6b8'); c.restore();
  }
  function still(c, w, h, s) {
    var f = floorAt(w, h), i, j, mid = w / 2;
    c.fillStyle = lin(c, 0, f, ['#3b0f6b', '#8a1a8c', '#e0308a']); c.fillRect(0, 0, w, f + 2);
    // coloured light from the ceiling
    [[0.04, 0.34, '63,224,232'], [0.3, 0.02, '255,225,77'], [0.7, 0.98, '63,224,232'], [0.96, 0.66, '255,225,77']].forEach(function (b) {
      var x0 = w * b[0], x1 = w * b[1], g = c.createLinearGradient(0, 0, 0, f); g.addColorStop(0, 'rgba(' + b[2] + ',.34)'); g.addColorStop(1, 'rgba(' + b[2] + ',0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(x0 - 6, 0); c.lineTo(x0 + 6, 0); c.lineTo(x1 + 110, f); c.lineTo(x1 - 110, f); c.fill();
    });
    // the dance floor: lit squares running towards the player
    c.fillStyle = '#2a0b52'; c.fillRect(0, f, w, h - f);
    var rows = 5, r = S.rand(5), TILE = ['#ff4fa3', '#7a35d8', '#25b8d0', '#ffc93a', '#4a1f96'];
    function ry(q) { return f + (h - f) * Math.pow(q / rows, 1.5); }
    for (j = 0; j < rows; j++) for (i = -12; i < 12; i++) {
      var y0 = ry(j), y1 = ry(j + 1), a = Math.max(70, w / 12), k0 = 0.62 + 0.5 * (y0 - f) / (h - f), k1 = 0.62 + 0.5 * (y1 - f) / (h - f);
      c.globalAlpha = r(0.45, 0.95); c.fillStyle = TILE[Math.floor(r(0, 5)) % 5]; c.beginPath(); c.moveTo(mid + i * a * k0 + 2, y0 + 2); c.lineTo(mid + (i + 1) * a * k0 - 2, y0 + 2); c.lineTo(mid + (i + 1) * a * k1 - 2, y1 - 1); c.lineTo(mid + i * a * k1 + 2, y1 - 1); c.fill();
    }
    c.globalAlpha = 1; c.fillStyle = 'rgba(255,190,240,.8)'; c.fillRect(0, f - 2, w, 4);
    if (w > 900) {
      var gap = Math.min(300, w * 0.24), n = Math.max(2, Math.floor((mid - gap - 90) / 135)); line(c, -10, mid - gap - 90, h * 0.13, 26, n, 104, 0); line(c, mid + gap + 90, w + 10, h * 0.13, 26, n, 104, 2);
      LEFT.concat(RIGHT).forEach(function (g, i) { guest(c, g, w, h, i); });
    } else if (s === 'home') { [[0.02, 0.3, -0.16, 4], [0.98, 0.27, 0.14, 1], [0, 0.6, 0.12, 2], [1, 0.62, -0.12, 0]].forEach(function (p) { photo(c, w * p[0], h * p[1], 92, p[2], p[3]); }); }
  }
  function spot(g, w, h) { var size = Math.min(230, h * 0.3); return { x: w * g[1], y: floorAt(w, h) + 34 + g[2], size: size }; }
  function guest(c, g, w, h, i) {
    var p = spot(g, w, h); oval(c, p.x, p.y, p.size * 0.26, 9, 'rgba(20,0,50,.4)'); Toons.person(c, g[0], p.x, p.y, p.size, { mood: 'happy' }); camera(c, p.x, p.y - p.size * 0.36, p.size / 105, CONFETTI[i % 3]);
  }
  function ball(c, x, y, r, t) {
    path(c, 'M' + x + ' -5V' + (y - r), null, '#d9c8ff', 2.5);
    S.put(c, S.pic('halo' + r, r * 5, r * 5, function (p) { S.glow(p, 0, 0, r * 2.4, '255,220,255', 0.55); }), x, y); disc(c, x, y, r, '#8d7fc0');
    for (var a = -4; a <= 4; a++) { var la = a * 0.34, yy = y + Math.sin(la) * r, rr = Math.cos(la) * r; for (var b = 0; b < 12; b++) { var lo = (b * 0.5236 + t * 0.5) % 6.2832; if (Math.cos(lo) < 0.12) continue; c.fillStyle = ['#fff', '#cfe9ff', '#ffb6e4', '#b9a8ee', '#fff1a8', '#a493dd'][(b * 5 + a + 8) % 6]; c.fillRect(x + Math.sin(lo) * rr - r * 0.11 * Math.cos(lo), yy - r * 0.13, r * 0.22 * Math.cos(lo), r * 0.26); } }
  }
  function live(c, w, h, t, s) {
    var i, big = w > 900, f = floorAt(w, h);
    // light spots from the mirror ball wander over the wall
    c.fillStyle = '#ffe3ff'; for (i = 0; i < (big ? 34 : 16); i++) { var x = ((i * 173.3 + t * (16 + i % 4 * 5)) % (w + 60)) - 30, y = (i * 97.7) % f; c.globalAlpha = 0.1 + 0.12 * (0.5 + 0.5 * Math.sin(t * 1.5 + i)); c.beginPath(); c.ellipse(x, y, 9, 6, -0.4, 0, 6.2832); c.fill(); } c.globalAlpha = 1;
    if (big) ball(c, w * 0.5 - Math.min(330, w * 0.26), h * 0.12, 46, t); else if (s === 'home') ball(c, 32, 26, 21, t);
    for (i = 0; i < (big ? 40 : 18); i++) { var cx = (i * 211.7 + Math.sin(t * 0.8 + i) * 26) % w, cy = (i * 131.3 + t * (26 + i % 5 * 7)) % (h + 40) - 20; c.save(); c.translate(cx, cy); c.rotate(t * (0.6 + i % 3 * 0.3) + i); c.fillStyle = CONFETTI[i % 5]; c.fillRect(-5, -2.5, 10, 5 * Math.abs(Math.sin(t * 2 + i)) + 1); c.restore(); }
    if (!big || S.calm) return;
    // one camera at a time flashes, softly and never more than about once a second
    var turn = Math.floor(t / 1.3), q = t / 1.3 - turn, all = LEFT.concat(RIGHT), p = spot(all[(turn * 5 + 2) % all.length], w, h); if (q > 0.35) return;
    c.globalAlpha = Math.sin(q / 0.35 * 3.1416) * 0.9; S.put(c, S.pic('flash', 200, 200, function (d) { S.glow(d, 0, 0, 96, '255,250,225', 1); path(d, 'M0 -74Q5 -5 74 0Q5 5 0 74Q-5 5 -74 0Q-5 -5 0 -74Z', '#fffef2'); }), p.x + p.size * 0.13, p.y - p.size * 0.44, p.size / 200); c.globalAlpha = 1;
  }
  S.mount({ still: still, live: live, scene: at });
})();
