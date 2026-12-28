/* Stepping Stones: all pictures. SVG strings for the frog, the stones and the fly, and the Japanese ink painting behind the page. */
(function (root) {
  'use strict';
  var S = root.Scenery;

  var made = 0;   // every picture needs its own gradient id: one inside a hidden screen does not paint
  // mood: 'sit' or 'happy'. Drawn in a 100 x 100 box, feet at the bottom.
  function frog(mood) {
    var g = 'fg' + ++made;
    var happy = mood === 'happy';
    return '<svg class="frogpic ' + (mood || 'sit') + '" viewBox="0 0 100 100"><defs><linearGradient id="' + g + '" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#a4e05a"/><stop offset="1" stop-color="#4caf45"/></linearGradient></defs>' +
      '<ellipse cx="50" cy="93" rx="38" ry="6" fill="rgba(10,50,50,.28)"/>' +
      '<g class="legs" fill="#3f9d40"><path d="M22 90Q2 88 8 70Q14 54 34 62L38 88Z"/><path d="M78 90Q98 88 92 70Q86 54 66 62L62 88Z"/></g>' +
      '<g fill="#58b84a"><path d="M6 92q6-8 14-4q8-3 12 5q-14 3-26-1Z"/><path d="M94 92q-6-8-14-4q-8-3-12 5q14 3 26-1Z"/></g>' +
      '<g class="body"><path d="M50 24C78 24 86 46 82 66C79 84 66 92 50 92C34 92 21 84 18 66C14 46 22 24 50 24Z" fill="url(#' + g + ')"/>' +
      '<path d="M50 58C68 58 72 68 70 77C67 87 60 91 50 91C40 91 33 87 30 77C28 68 32 58 50 58Z" fill="#eaf7b8"/>' +
      '<ellipse cx="38" cy="32" rx="10" ry="4" fill="#d3f58c" opacity=".7" transform="rotate(-16 38 32)"/>' +
      '<circle cx="24" cy="66" r="3" fill="#3f9d40"/><circle cx="78" cy="60" r="2.6" fill="#3f9d40"/><circle cx="74" cy="70" r="2" fill="#3f9d40"/>' +
      '<g class="eyes"><circle cx="30" cy="23" r="14" fill="#6cc24a"/><circle cx="70" cy="23" r="14" fill="#6cc24a"/><circle cx="30" cy="22" r="10.5" fill="#fff"/><circle cx="70" cy="22" r="10.5" fill="#fff"/>' +
      (happy ? '<path d="M23 24q7-9 14 0M63 24q7-9 14 0" fill="none" stroke="#1c3d33" stroke-width="4" stroke-linecap="round"/>'
        : '<circle cx="32" cy="23" r="6.5" fill="#1c3d33"/><circle cx="68" cy="23" r="6.5" fill="#1c3d33"/><circle cx="34" cy="20" r="2.4" fill="#fff"/><circle cx="70" cy="20" r="2.4" fill="#fff"/>') + '</g>' +
      '<ellipse cx="25" cy="48" rx="6" ry="4" fill="#ff8f8f" opacity=".55"/><ellipse cx="75" cy="48" rx="6" ry="4" fill="#ff8f8f" opacity=".55"/>' +
      (happy ? '<path d="M34 44Q50 48 66 44Q63 60 50 60Q37 60 34 44Z" fill="#7c2540"/><path d="M42 56q8-6 16 0q-8 6-16 0Z" fill="#ff7d92"/>' : '<path d="M33 44Q50 58 67 44" fill="none" stroke="#1c5a35" stroke-width="3.4" stroke-linecap="round"/>') +
      '</g></svg>';
  }

  // kind: 'plus' grey rock, 'minus' red clay, 'times' purple crystal. n varies the shape.
  var KIND = { plus: ['#fbf8ec', '#cfc9b6', '#8d8674', '#6d9f4a'], minus: ['#ffd9cf', '#ee8f7b', '#a84c3e', '#ffb09c'], times: ['#efe2ff', '#b28ff0', '#6b46b0', '#e2ccff'] };
  var SHAPE = ['M50 6C78 4 96 22 94 46C93 74 74 86 48 86C22 86 5 70 6 44C7 20 24 8 50 6Z', 'M44 6C72 2 95 16 95 42C96 68 80 87 52 86C24 86 4 74 6 48C6 24 20 9 44 6Z', 'M54 5C80 8 97 26 93 50C90 76 70 88 46 86C20 84 4 66 7 42C10 18 30 3 54 5Z'];
  function stone(kind, n) {
    var k = KIND[kind], d = SHAPE[n % 3], id = 'st' + ++made;
    return '<svg class="rock" viewBox="0 0 100 104"><defs><radialGradient id="' + id + '" cx=".38" cy=".26" r=".85"><stop stop-color="' + k[0] + '"/><stop offset=".75" stop-color="' + k[1] + '"/><stop offset="1" stop-color="' + k[2] + '"/></radialGradient></defs>' +
      '<ellipse class="ring" cx="50" cy="60" rx="54" ry="42" fill="none" stroke="#4f6470" stroke-width="2.4" opacity=".45"/>' +
      '<ellipse cx="51" cy="66" rx="47" ry="36" fill="#33454f" opacity=".35"/><path d="' + d + '" fill="' + k[2] + '" transform="translate(0 11)"/><path d="' + d + '" fill="url(#' + id + ')"/>' +
      (kind === 'plus' ? '<path d="M7 52C6 34 14 18 28 11C24 22 26 26 18 32C22 40 12 44 7 52Z" fill="' + k[3] + '"/><path d="M8 42C10 28 18 18 27 12" stroke="#93c766" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="82" cy="66" r="2.4" fill="#a39c88"/><circle cx="76" cy="74" r="1.8" fill="#a39c88"/>'
        : kind === 'minus' ? '<path d="M70 12l-6 12 8 6-3 9M20 70l9-3 4 7" stroke="' + k[2] + '" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".6"/>'
          : '<path d="M80 18l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" fill="#fff"/><path d="M20 64l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="#fff"/>') +
      '<ellipse cx="36" cy="18" rx="15" ry="5" fill="#fff" opacity=".6" transform="rotate(-18 36 18)"/></svg>';
  }
  var FLY = '<svg viewBox="0 0 40 34"><g class="wings" fill="#e8fbff" opacity=".9"><ellipse cx="11" cy="11" rx="10" ry="6" transform="rotate(28 11 11)"/><ellipse cx="29" cy="11" rx="10" ry="6" transform="rotate(-28 29 11)"/></g><ellipse cx="20" cy="20" rx="9" ry="10" fill="#4a4470"/><path d="M12 21h16M13 26h14" stroke="#ffd447" stroke-width="2.6"/><circle cx="15.5" cy="13" r="4.6" fill="#ff6b5e"/><circle cx="24.5" cy="13" r="4.6" fill="#ff6b5e"/><circle cx="14.5" cy="12" r="1.5" fill="#fff"/><circle cx="23.5" cy="12" r="1.5" fill="#fff"/></svg>';

  // Title: the frog on a flat rock with three stones in front of it.
  function hero() {
    return '<div class="lily"><svg viewBox="0 0 220 60"><ellipse cx="110" cy="44" rx="106" ry="15" fill="#33454f" opacity=".22"/><path d="M12 28Q10 52 54 55Q120 62 178 53Q212 48 208 27Z" fill="#4a4f5c"/><path d="M8 26Q16 8 70 8Q150 2 196 13Q216 20 208 30Q186 42 110 43Q24 44 8 26Z" fill="#8d95a3"/><path d="M8 26Q16 8 70 8Q92 6 104 7Q70 20 60 40Q22 38 8 26Z" fill="#7f9a58"/><path d="M16 23Q28 13 66 12" stroke="#a9c178" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M128 36q30 0 56-9M150 16l16 5" stroke="#6b7280" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>' + frog('sit') + '</div>' +
      '<div class="row"><i>' + stone('plus', 0) + '<b>+3</b></i><i>' + stone('times', 1) + '<b>×2</b></i><i>' + stone('minus', 2) + '<b>−1</b></i></div>';
  }

  // ---------- the scene ----------
  // Ink and a little red on rice paper.
  var P = S.path, water = { y: 0, h: 0 }, INK = '43,50,62';
  function ink(a) { return 'rgba(' + INK + ',' + a + ')'; }
  function paper(c, w, h) {
    c.fillStyle = S.lin(c, 0, h, ['#f8efd9', '#f3e6c8', '#ecdab6']); c.fillRect(0, 0, w, h);
    var r = S.rand(12); for (var i = 0; i < w * h / 2600; i++) { var x = r(0, w), y = r(0, h); P(c, 'M' + x + ' ' + y + ' q' + r(-9, 9) + ' ' + r(-4, 4) + ' ' + r(-16, 16) + ' ' + r(-6, 6), null, i % 2 ? 'rgba(160,125,70,.13)' : 'rgba(255,255,255,.4)', 1); }
  }
  // A mountain in one wash of ink: dark along the ridge, gone in the mist below.
  function mountain(c, x, y, wide, high, a, seed) {
    var r = S.rand(seed), n = 9, i, g = c.createLinearGradient(0, y - high, 0, y); g.addColorStop(0, ink(a)); g.addColorStop(0.55, ink(a * 0.45)); g.addColorStop(1, ink(0));
    c.fillStyle = g; c.beginPath(); c.moveTo(x - wide, y);
    for (i = 1; i < n; i++) { var u = i / n * 2 - 1, top = y - high * Math.pow(1 - Math.abs(u), 1.25) * r(0.86, 1.1); c.lineTo(x + u * wide, top); }
    c.lineTo(x + wide, y); c.closePath(); c.fill();
    P(c, 'M' + (x - wide * 0.2) + ' ' + (y - high * 0.66) + ' L' + x + ' ' + (y - high * 0.98) + ' L' + (x + wide * 0.13) + ' ' + (y - high * 0.74), null, ink(a * 0.8), 2.4);
  }
  function bamboo(c, x, y, high, k, a, seed) {
    var r = S.rand(seed), lean = r(-0.05, 0.05), n = Math.ceil(high / (58 * k)), i;
    c.save(); c.translate(x, y); c.rotate(lean);
    for (i = 0; i < n; i++) {
      var y0 = -i * 58 * k, w = 11 * k; S.box(c, -w / 2, y0 - 55 * k, w, 55 * k, 3 * k, 'rgba(86,112,82,' + a + ')'); S.box(c, -w / 2, y0 - 55 * k, w * 0.32, 55 * k, 2 * k, 'rgba(205,218,170,' + a * 0.6 + ')'); S.box(c, -w * 0.68, y0 - 58 * k, w * 1.36, 4 * k, 2 * k, 'rgba(43,58,50,' + a + ')');
      if (i > 1) for (var j = 0; j < 4; j++) leaf(c, (j % 2 ? 5 : -5) * k, y0 - 56 * k, k * r(0.8, 1.3), (j % 2 ? 1 : -1) * r(0.5, 1.5) + (j % 2 ? 0 : Math.PI), a);
    }
    c.restore();
  }
  function leaf(c, x, y, k, rot, a) { c.save(); c.translate(x, y); c.rotate(rot); c.scale(k, k); P(c, 'M0 0 Q14 -9 40 0 Q14 6 0 0Z', 'rgba(52,78,58,' + a + ')'); c.restore(); }
  function waterfill(c, w, y, h, k) {   // fish scale waves, one row over the other
    k = k || 34; c.save(); c.beginPath(); c.rect(0, y, w, h); c.clip();
    c.fillStyle = S.lin(c, y, y + h, ['#b9cbc9', '#a3bbbd', '#8faab0']); c.fillRect(0, y, w, h);
    for (var row = 0, yy = y + k * 0.5; yy < y + h + k; yy += k * 0.5, row++) for (var x = row % 2 ? 0 : k; x < w + k; x += k * 2) {
      c.fillStyle = row % 2 ? '#a9c0c0' : '#b1c6c4'; c.beginPath(); c.arc(x, yy + k * 0.5, k, 0, 6.2832); c.fill(); c.strokeStyle = 'rgba(70,96,108,.26)'; c.lineWidth = 1.5; [1, 0.7, 0.4].forEach(function (q) { c.beginPath(); c.arc(x, yy + k * 0.5, k * q, Math.PI, 6.2832); c.stroke(); });
    }
    c.restore();
  }
  function shore(c, w, y, dir) {   // a wet brush stroke and pebbles along the water
    var r = S.rand(dir > 0 ? 21 : 34), x; c.fillStyle = ink(0.75); c.beginPath(); c.moveTo(0, y - 3); for (x = 0; x <= w + 30; x += 30) c.lineTo(x, y - 2 + r(-2.4, 1)); for (x = w + 30; x >= 0; x -= 30) c.lineTo(x, y + 3 + r(-1, 3)); c.closePath(); c.fill();
    for (x = 4; x < w; x += r(20, 46)) { var k = r(5, 11), q = y + dir * r(4, 9); S.oval(c, x, q + 2, k * 1.1, k * 0.66, ink(0.5)); S.oval(c, x, q, k, k * 0.6, ['#c9c4b5', '#a9adb1', '#e3dcc9'][(k * 7 | 0) % 3]); }
  }
  function raked(c, w, y0, y1) { c.strokeStyle = 'rgba(150,118,66,.26)'; c.lineWidth = 2; for (var y = y0; y < y1; y += 13) { c.beginPath(); c.moveTo(-10, y); for (var x = -10; x < w + 60; x += 60) c.quadraticCurveTo(x + 30, y + (Math.round((x + 10) / 60) % 2 ? 5 : -5), x + 60, y); c.stroke(); } }
  function still(c, w, h, scene) {
    var i; paper(c, w, h);
    if (scene === 'play') {
      // Seen from above: raked sand, and the river right across the window where the stones lie.
      var el = document.getElementById('river'), b = el.getBoundingClientRect(), y = b.top + 60, d = b.height - 120;
      water = { y: y, h: d };
      raked(c, w, 8, y - 14); raked(c, w, y + d + 22, h); waterfill(c, w, y, d); shore(c, w, y, -1); shore(c, w, y + d, 1);
      if (w > 640) for (i = 0; i < 5; i++) { bamboo(c, 18 + i * (w / 2 - b.width / 2 - 40) / 5, h + 20, h * (0.5 + (i * 37 % 40) / 100), 1.1, 0.85 - i * 0.12, i + 3); bamboo(c, w - 18 - i * (w / 2 - b.width / 2 - 40) / 5, h + 20, h * (0.55 + (i * 53 % 40) / 100), 1.15, 0.85 - i * 0.12, i + 13); }
      else { bamboo(c, 7, h + 10, h * 0.2, 0.8, 0.6, 4); bamboo(c, w - 8, h + 10, h * 0.26, 0.8, 0.6, 9); }
      return;
    }
    // Title: a red sun over mountains in the mist.
    var line = h * 0.42, R = Math.min(w * 0.36, h * 0.2, 190);
    S.disc(c, w * 0.5, line - R * 0.72, R, '#dd4a35'); S.disc(c, w * 0.5, line - R * 0.72, R * 0.95, '#e2553d');
    for (i = 0; i < Math.max(2, w / 420); i++) mountain(c, w * (0.12 + i * 0.37), line + 24, 190, h * 0.25, 0.3, i + 5);
    for (i = 0; i < Math.max(2, w / 360); i++) mountain(c, w * (0.92 - i * 0.3), line + 24, 160, h * 0.17, 0.5, i + 15);
    [[0.3, -34, 170], [0.75, -16, 210], [0.1, -8, 150]].forEach(function (m) { S.oval(c, w * m[0], line + m[1], m[2], 11, 'rgba(250,243,224,.7)'); S.oval(c, w * m[0] + 60, line + m[1] + 9, m[2] * 0.7, 8, 'rgba(250,243,224,.8)'); });
    waterfill(c, w, line + 18, h - line, 40); shore(c, w, line + 18, -1);
    [[0.012, 1, 1.25], [0.07, 0.82, 1], [0.99, 1, 1.3], [0.93, 0.76, 1]].forEach(function (q, k) { bamboo(c, w * q[0], h + 20, h * q[1], q[2], w < 560 ? 0.6 : 0.95, k + 2); });
    if (w > 700) [[0.13, 0.9, 1.1], [0.18, 0.6, 0.85], [0.87, 0.95, 1.1], [0.81, 0.58, 0.85]].forEach(function (q, k) { bamboo(c, w * q[0], h + 20, h * q[1], q[2], 0.6, k + 8); });
  }
  function fish(k, color, spot) {
    return S.pic('koi' + k, 90, 44, function (d) { S.oval(d, 3, 8, 30, 8, 'rgba(43,50,62,.18)'); P(d, 'M-22 0 Q-34 -12 -42 -11 Q-36 0 -42 11 Q-34 12 -22 0Z', color, null); P(d, 'M6 -8 Q-2 -19 -9 -17 L-4 -7Z M6 8 Q-2 19 -9 17 L-4 7Z', color); P(d, 'M-26 0 Q-6 -13 18 -10 Q34 -6 36 0 Q34 6 18 10 Q-6 13 -26 0Z', '#fffaf0'); P(d, 'M20 -10 Q34 -6 36 0 Q26 4 16 -1 Q12 -6 20 -10Z M-10 -8 Q4 -11 8 -4 Q4 6 -8 7 Q-16 0 -10 -8Z', spot); S.disc(d, 29, -4, 1.6, '#2b323e'); S.disc(d, 29, 4, 1.6, '#2b323e'); });
  }
  function live(c, w, h, t, scene) {
    var y0 = scene === 'play' ? water.y + 16 : h * 0.42 + 60, high = scene === 'play' ? water.h - 32 : h - y0 - 20;
    for (var i = 0; i < 3; i++) {      // carp under the surface
      var dir = i % 2 ? -1 : 1, x = (t * (15 + i * 5) + i * 311) % (w + 160) - 80, y = y0 + high * [0.5, 0.16, 0.86][i] + Math.sin(t * 0.7 + i * 2) * 12;
      c.globalAlpha = 0.72; S.put(c, fish(i, i === 1 ? '#f3b04a' : '#e2553d', i === 1 ? '#f3b04a' : '#e2553d'), dir > 0 ? x : w - x, y, [0.95, 0.75, 0.85][i], Math.sin(t * 3 + i) * 0.08, dir < 0);
    }
    c.globalAlpha = 1;
    for (i = 0; i < 6; i++) { var u = t * 0.055 + i * 0.171, f = u % 1; leaf(c, (i * 0.19 + 0.05 + Math.floor(u) * 0.37) % 1 * w + Math.sin(t * 0.9 + i) * 26, f * (h + 60) - 30, 0.55, Math.sin(t * 1.3 + i * 2) * 0.9, 0.7); }
  }
  root.Art = { frog: frog, stone: stone, fly: FLY, hero: hero, scene: S.mount({ still: still, live: live, follow: true }) };
})(window);
