/* The Alembic Works 2: the pixel-art title picture, an alchemist's lab by night. Drawn on a tiny canvas and blown up with hard pixels. */
(function () {
  'use strict';
  var modal = document.getElementById('modal'), cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.className = 'labPic'; document.body.insertBefore(cv, document.body.firstChild);
  function R(x, y, w, h, col) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  // a pixel map: one letter per pixel, blank = nothing
  function map(rows, x, y, pal, k) { k = k || 1; rows.forEach(function (row, j) { for (var i = 0; i < row.length; i++) if (pal[row[i]]) R(x + i * k, y + j * k, k, k, pal[row[i]]); }); }
  function blob(cx, cy, rx, ry, col) { c.fillStyle = col; for (var y = -ry; y <= ry; y++) { var w = Math.round(rx * Math.sqrt(1 - y * y / (ry * ry))); c.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2, 1); } }
  function bottle(x, y, col, hi, tall) { R(x + 2, y - (tall ? 13 : 10), 3, 3, '#a8602c'); R(x + 2, y - (tall ? 10 : 7), 3, 3, '#cfe8f0'); if (tall) R(x + 1, y - 8, 5, 8, col); else { R(x, y - 5, 7, 5, col); R(x + 1, y - 6, 5, 1, col); } R(x + 1, y - 4, 1, 2, hi); }
  var MAN = ['......pppp......', '.....pppppp.....', '....ppyppppp....', '...ppppppyppp...', '..pppppppppppp..', 'qqqqqqqqqqqqqqqq', '....ssssssss....', '...wsskssksw....', '...wssssssssw...', '...wwswwwwsww...', '....wwwrrwww....', '....wwwwwwww....', '..ppwwwwwwwwpp..', '.pppppwwwwppppp.', '.ppppppwwpppppp.', 'pppppppyypppppps', 'ppp.ppppppppppss', 'ss..pppppppp....', 'ss..pppppppp....', '....yyyyyyyy....', '...pppppppppp...', '...pppppppppp...', '..pppppppppppp..', '..pppppppppppp..', '..qqqqqqqqqqqq..'];
  function draw() {
    var on = modal.classList.contains('intro') && !modal.classList.contains('hidden'); if ((document.body.dataset.at === 'title') !== on) document.body.dataset.at = on ? 'title' : 'play'; cv.style.display = on ? 'block' : 'none'; if (!on) return;
    var k = Math.max(3, Math.round(Math.min(innerWidth / 118, innerHeight / 190))), W = Math.ceil(innerWidth / k), H = Math.ceil(innerHeight / k), f = Math.round(H * 0.74), m = W >> 1, x, y, i; cv.width = W; cv.height = H; cv.style.width = W * k + 'px'; cv.style.height = H * k + 'px';
    R(0, 0, W, f, '#4a4a9a'); for (y = 0; y < f; y += 8) for (x = (y / 8 % 2) * 9 - 9; x < W; x += 18) { R(x, y, 17, 7, (x * 7 + y * 3) % 5 ? '#5a5cb0' : '#686cc0'); R(x, y, 17, 1, '#7a80d0'); }
    R(0, f, W, H - f, '#a8602c'); for (y = f; y < H; y += 7) { R(0, y, W, 1, '#7a4024'); for (x = (y * 5) % 23; x < W; x += 31) R(x, y, 1, 7, '#7a4024'); R(0, y + 1, W, 1, '#c27a3c'); }
    // the round window with the moon
    var wy = Math.round(H * 0.38); blob(m, wy, 21, 21, '#7a4024'); blob(m, wy, 18, 18, '#2a2c70'); blob(m + 5, wy - 4, 7, 7, '#f4f0a0'); blob(m + 8, wy - 6, 6, 6, '#2a2c70'); [[-9, -7], [-4, 6], [-12, 3], [10, 9], [1, -13]].forEach(function (q) { R(m + q[0], wy + q[1], 1, 1, '#fff'); }); R(m - 1, wy - 18, 2, 36, '#7a4024'); R(m - 18, wy - 1, 36, 2, '#7a4024');
    // shelves with bottles on both walls
    var C = [['#ff6b5a', '#ffc0b0'], ['#6dd06a', '#d0ffc0'], ['#ffd257', '#fff6c0'], ['#5cc6f2', '#d8f6ff'], ['#d07ae8', '#ffd8ff']]; [[0, m - 26], [m + 26, W]].forEach(function (q, s) { for (i = 0; i < 2; i++) { y = Math.round(H * (0.37 + i * 0.12)); for (x = q[0] + 3, k = s * 2 + i; x < q[1] - 8; x += 10, k++) bottle(x, y, C[k % 5][0], C[k % 5][1], k % 3 === 0); R(q[0], y, q[1] - q[0], 3, '#c27a3c'); R(q[0], y + 3, q[1] - q[0], 1, '#7a4024'); } });
    // the big cauldron on its fire
    var py = f + 1; [[-17, 9], [-11, 13], [-5, 10], [1, 14], [7, 10], [13, 12]].forEach(function (q) { R(m + q[0], py + 6 - q[1], 5, q[1], '#ff7a3a'); R(m + q[0] + 1, py + 8 - q[1] * 0.6, 3, q[1] * 0.6, '#ffe07a'); }); R(m - 22, py + 5, 44, 4, '#7a4024'); blob(m, py - 14, 24, 17, '#2b2350'); blob(m - 2, py - 15, 20, 14, '#40387a'); R(m - 26, py - 30, 52, 5, '#2b2350'); R(m - 24, py - 29, 48, 2, '#6a62b0'); R(m - 22, py - 33, 44, 3, '#6dd06a'); R(m - 17, py - 34, 34, 1, '#b8f59a'); R(m - 14, py - 20, 3, 6, '#8a84d0');
    [[-12, 40, 3], [4, 44, 4], [13, 38, 2], [-3, 52, 2], [9, 57, 2]].forEach(function (q) { blob(m + q[0], py - q[1], q[2], q[2], '#8ae67a'); R(m + q[0] - 1, py - q[1] - 1, 1, 1, '#fff'); });
    // the alchemist, a cat, a pile of books
    map(MAN, m - 53, f - 41, { p: '#e0504a', q: '#a8302c', y: '#ffd257', s: '#f5c79c', w: '#fff', k: '#2b2350', r: '#c8433a' }, 2); map(['k....k..', 'kk..kk..', 'kkkkkk..', 'kykkyk..', 'kkkkkk.k', '.kkkkk.k', '.kkkkkk.', '.kkkkkk.', '.kkkkkk.'], m + 30, f - 5, { k: '#2b2350', y: '#ffe07a' }, 2); [['#5cc6f2', 22], ['#6dd06a', 18], ['#ffd257', 20]].forEach(function (q, j) { R(m + 30, f + 25 - j * 5, q[1], 5, q[0]); R(m + 32, f + 26 - j * 5, 2, 3, '#fff'); });
  }
  new MutationObserver(draw).observe(modal, { attributes: true, attributeFilter: ['class'] }); addEventListener('resize', draw); draw();
})();
