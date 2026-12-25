/* The Peasant's Bargain: rice terraces under the king's palace, and the bet itself on the title: the king, the board and you. */
(function () {
  'use strict';
  var S = Scenery, box = S.box, oval = S.oval, disc = S.disc, path = S.path, lin = S.lin;
  function at() { var a = document.getElementById('splash').classList.contains('hidden') ? 'play' : 'title'; if (document.body.dataset.at !== a) document.body.dataset.at = a; return a; }
  // The palace, floors from the ground up; x, y = the middle of its foot.
  function palace(c, x, y, k) {
    S.at(c, x, y, k, function () {
      box(c, -190, -16, 380, 22, 4, '#d9c4a4'); box(c, -176, -28, 352, 14, 3, '#efe0c4');
      [[300, 62], [210, 54], [126, 48]].reduce(function (b, f, n) {
        var w = f[0], h = f[1], i; box(c, -w / 2, b - h, w, h, 2, '#c93f35'); c.fillStyle = 'rgba(90,10,40,.2)'; c.fillRect(w * 0.2, b - h, w * 0.3, h);
        for (i = 0; i < w / 42; i++) { box(c, -w / 2 + 12 + i * 42, b - h + 14, 20, h - 22, 4, '#ffe3a0'); c.fillStyle = '#8d2a2e'; c.fillRect(-w / 2 + 21 + i * 42, b - h + 14, 2.5, h - 22); }
        var r = b - h, e = w / 2 + 34; path(c, 'M' + -e + ' ' + (r - 6) + ' Q' + (-w / 2) + ' ' + (r - 4) + ' ' + (-w / 2 + 26) + ' ' + (r - 34) + ' H' + (w / 2 - 26) + ' Q' + w / 2 + ' ' + (r - 4) + ' ' + e + ' ' + (r - 6) + ' L' + (w / 2) + ' ' + (r + 8) + ' H' + (-w / 2) + 'Z', '#2d7f78'); path(c, 'M' + (-w / 2 + 24) + ' ' + (r - 34) + ' H' + (w / 2 - 24), null, '#ffd257', 7);
        path(c, 'M' + -w / 2 + ' ' + (r + 7) + ' H' + w / 2, null, '#ffd257', 5); if (n === 2) { path(c, 'M0 ' + (r - 36) + ' v-26', null, '#ffd257', 7); disc(c, 0, r - 64, 8, '#ffd257'); }
        return r - 34;
      }, -28);
      box(c, -24, -76, 48, 50, 8, '#6d1f35'); box(c, -17, -68, 34, 42, 6, '#46142d');
    });
  }
  // Terraces of water with green rice in rows
  function terraces(c, w, h, y, n, r) {
    for (var i = 0; i < n; i++) {
      var top = y + (h - y) * i / n, next = y + (h - y) * (i + 1) / n, a = (i % 2 ? 1 : -1) * 16;
      var d = 'M-10 ' + top + ' Q' + w * 0.3 + ' ' + (top - 18 + a) + ' ' + w * 0.55 + ' ' + (top + a * 0.4) + ' T' + (w + 10) + ' ' + (top - a);
      path(c, d + ' V' + (h + 20) + ' H-10Z', i % 2 ? '#7cc463' : '#93d06a'); c.save(); c.translate(0, 13); path(c, d + ' V' + (h + 20) + ' H-10Z', i % 2 ? '#8edbe0' : '#a6e6e4'); c.restore();
      c.save(); c.translate(0, 13); path(c, d, null, 'rgba(255,255,255,.55)', 3); c.restore();
      for (var j = 0; j < w / 30; j++) { var ty = top + 26 + r(0, 1) * Math.max(4, next - top - 24); S.tuft(c, r(0, w), ty, 0.45 + 0.6 * (i + 1) / n, i % 2 ? '#3f9a47' : '#56ad4a'); }
    }
  }
  function still(c, w, h, s) {
    var title = s === 'title', y = title ? h * 0.5 : h * 0.4, r = S.rand(8);
    c.fillStyle = lin(c, 0, y, ['#5cc0ee', '#bdeaf4', '#ffeec2']); c.fillRect(0, 0, w, h);
    S.glow(c, w * 0.14, h * 0.1, 170, '255,238,170', 0.9); disc(c, w * 0.14, h * 0.1, 32, '#ffe07a');
    [[0.86, 0.06, 0.8], [0.4, 0.28, 0.55], [0.08, 0.26, 0.6]].forEach(function (a) { S.cloud(c, w * a[0], h * a[1], a[2], '#fff', '#d5edf6'); });
    S.hills(c, w, h, y - 66, 90, 260, '#9fc9dc', 5); S.hills(c, w, h, y - 26, 60, 210, '#8fcf94', 2);
    palace(c, title || w < 700 ? w * 0.5 : w * 0.88, y + 2, Math.min(w / 500, 0.95) * 0.82);
    S.tree(c, w * 0.06, y + 12, 0.8, '#ffc9dc', '#ff9fc0', '#e8759f'); S.tree(c, w * 0.95, y + 14, 0.9, '#ffc9dc', '#ff9fc0', '#e8759f');
    terraces(c, w, h, y + 8, 5, r);
  }
  // The rice farmer: a cheerful face under a wide straw hat.
  function farmer(c, x, y, size, rot) {
    c.save(); c.translate(x, y); c.rotate(rot || 0); c.scale(size / 100, size / 100); Toons.person(c, '🧑', 0, 0, 100, {});
    path(c, 'M-37 -76 Q-10 -88 0 -112 Q10 -88 37 -76 Q0 -66 -37 -76Z', '#f2c65a', '#c98f2e', 2); path(c, 'M-22 -80 Q-4 -92 0 -108 M-6 -75 Q0 -92 0 -108 M14 -76 Q6 -92 0 -108', null, '#d9a33e', 1.6); path(c, 'M-37 -76 Q0 -66 37 -76', null, '#ffe08a', 2.4); c.restore();
  }
  // The board on the title in perspective: rice doubles from square to square.
  function live(c, w, h, t, s) {
    if (s !== 'title') return;
    var k = Math.min(w / 372, h / 780, 1.25), cx = w / 2, top = h * 0.585, bh = 176 * k, i, j;
    function pt(u, v) { var half = (112 + 56 * v) * k; return [cx + (u - 0.5) * 2 * half, top + bh * v]; }
    function quad(a, b, x, y, fill) { var p = [pt(a, b), pt(x, b), pt(x, y), pt(a, y)]; path(c, 'M' + p.map(function (q) { return q[0] + ' ' + q[1]; }).join('L') + 'Z', fill); }
    var A = pt(-0.06, -0.05), B = pt(1.06, -0.05), C = pt(1.05, 1.06), D = pt(-0.05, 1.06);
    path(c, 'M' + (D[0] + 12 * k) + ' ' + (D[1] + 24 * k) + ' H' + (C[0] - 12 * k) + ' L' + (C[0] + 8) + ' ' + (C[1] + 44 * k) + ' H' + (D[0] - 8) + 'Z', 'rgba(20,70,60,.22)');
    path(c, 'M' + A + 'L' + B + 'L' + C + 'L' + D + 'Z', '#a3352f', '#a3352f', 9 * k); path(c, 'M' + D[0] + ' ' + D[1] + ' H' + C[0] + ' V' + (C[1] + 22 * k) + ' H' + D[0] + 'Z', '#7d2028', '#7d2028', 9 * k); path(c, 'M' + (D[0] + 6) + ' ' + (D[1] + 11 * k) + ' H' + (C[0] - 6), null, '#ffd257', 4 * k);
    // the king and the farmer stand behind it
    Toons.person(c, '🤴', cx - 84 * k, top + 22 * k, 178 * k, { mood: (t % 9) > 5.6 ? 'shock' : '', rot: Math.sin(t * 1.6) * 0.025 }); farmer(c, cx + 84 * k, top + 22 * k + Math.min(0, -Math.sin(t * 3) * 5), 166 * k, Math.sin(t * 1.5 + 1) * 0.03);
    path(c, 'M' + A + 'L' + B + 'L' + C + 'L' + D + 'Z', '#a3352f');
    for (j = 0; j < 4; j++) for (i = 0; i < 4; i++) quad(i / 4, j / 4, (i + 1) / 4, (j + 1) / 4, (i + j) % 2 ? '#a86a40' : '#ffe6b6');
    var step = Math.min(16, (t % 9) * 2.6);
    for (j = 0; j < 4; j++) for (i = 0; i < 4; i++) {
      var n = j * 4 + (j % 2 ? 3 - i : i), g = Math.min(1, step - n); if (g <= 0) continue;
      var p = pt((i + 0.5) / 4, (j + 0.72) / 4), q = (0.75 + j * 0.13) * k * (g < 1 ? 0.6 + g * 0.4 : 1), R = 4 + n * 1.35;
      if (n < 3) for (var m = 0; m <= n; m++) oval(c, p[0] + (m - n / 2) * 11 * q, p[1] - 4 * q, 4.5 * q, 7 * q, '#fff', 0.5);
      else { oval(c, p[0], p[1] + 1, R * 1.25 * q, 6 * q, 'rgba(60,30,20,.25)'); path(c, 'M' + (p[0] - R * 1.2 * q) + ' ' + p[1] + ' Q' + (p[0] - R * 0.5 * q) + ' ' + (p[1] - R * 1.7 * q) + ' ' + p[0] + ' ' + (p[1] - R * 1.75 * q) + ' Q' + (p[0] + R * 0.6 * q) + ' ' + (p[1] - R * 1.6 * q) + ' ' + (p[0] + R * 1.2 * q) + ' ' + p[1] + ' Q' + p[0] + ' ' + (p[1] + 6 * q) + ' ' + (p[0] - R * 1.2 * q) + ' ' + p[1] + 'Z', '#fffdf4'); path(c, 'M' + (p[0] + R * 0.2 * q) + ' ' + (p[1] - R * 1.6 * q) + ' Q' + (p[0] + R * 0.7 * q) + ' ' + (p[1] - R * 1.3 * q) + ' ' + (p[0] + R * 1.15 * q) + ' ' + p[1] + ' H' + (p[0] + R * 0.4 * q) + 'Z', '#ead9b4'); }
    }
  }
  Scenery.mount({ still: still, live: live, scene: at });
  // The two in the speech row, drawn from the waist up.
  window.RiceArt = { head: function (el, who) {
    if (el.dataset.who === who) return; el.dataset.who = who; el.textContent = '';
    var v = document.createElement('canvas'); v.width = v.height = 168; el.appendChild(v); var c = v.getContext('2d'); c.scale(3, 3); if (who === 'farmer') farmer(c, 28, 86, 80); else Toons.person(c, who, 28, 98, 92, {});
  } };
})();
