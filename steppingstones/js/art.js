/* Stepping Stones: all pictures. SVG strings for the frog, the stones and the fly, and the pond behind the page. */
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
      '<ellipse class="ring" cx="50" cy="60" rx="54" ry="42" fill="none" stroke="#fff" stroke-width="2.4" opacity=".45"/>' +
      '<ellipse cx="51" cy="66" rx="47" ry="36" fill="#0f5e74" opacity=".4"/><path d="' + d + '" fill="' + k[2] + '" transform="translate(0 11)"/><path d="' + d + '" fill="url(#' + id + ')"/>' +
      (kind === 'plus' ? '<path d="M7 52C6 34 14 18 28 11C24 22 26 26 18 32C22 40 12 44 7 52Z" fill="' + k[3] + '"/><path d="M8 42C10 28 18 18 27 12" stroke="#93c766" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="82" cy="66" r="2.4" fill="#a39c88"/><circle cx="76" cy="74" r="1.8" fill="#a39c88"/>'
        : kind === 'minus' ? '<path d="M70 12l-6 12 8 6-3 9M20 70l9-3 4 7" stroke="' + k[2] + '" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".6"/>'
          : '<path d="M80 18l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" fill="#fff"/><path d="M20 64l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="#fff"/>') +
      '<ellipse cx="36" cy="18" rx="15" ry="5" fill="#fff" opacity=".6" transform="rotate(-18 36 18)"/></svg>';
  }
  var FLY = '<svg viewBox="0 0 40 34"><g class="wings" fill="#e8fbff" opacity=".9"><ellipse cx="11" cy="11" rx="10" ry="6" transform="rotate(28 11 11)"/><ellipse cx="29" cy="11" rx="10" ry="6" transform="rotate(-28 29 11)"/></g><ellipse cx="20" cy="20" rx="9" ry="10" fill="#4a4470"/><path d="M12 21h16M13 26h14" stroke="#ffd447" stroke-width="2.6"/><circle cx="15.5" cy="13" r="4.6" fill="#ff6b5e"/><circle cx="24.5" cy="13" r="4.6" fill="#ff6b5e"/><circle cx="14.5" cy="12" r="1.5" fill="#fff"/><circle cx="23.5" cy="12" r="1.5" fill="#fff"/></svg>';

  // Title: the frog on a lily pad with three stones in front of it.
  function hero() {
    return '<div class="lily"><svg viewBox="0 0 220 60"><ellipse cx="110" cy="36" rx="100" ry="21" fill="#0f5e74" opacity=".35"/><path d="M110 28L206 18A98 22 0 1 1 176 10Z" fill="#3f9d40"/><path d="M110 24L206 14A98 21 0 1 1 176 7Z" fill="#6cc24a"/><path d="M110 24L20 18M110 24L50 40M110 24L112 45M110 24L170 38M110 24L82 5" stroke="#4fa843" stroke-width="2.6" fill="none" stroke-linecap="round"/></svg>' + frog('sit') + '</div>' +
      '<div class="row"><i>' + stone('plus', 0) + '<b>+3</b></i><i>' + stone('times', 1) + '<b>×2</b></i><i>' + stone('minus', 2) + '<b>−1</b></i></div>';
  }

  // ---------- the scene ----------
  var P = S.path, water = { y: 0, h: 0 };
  function lily(c, x, y, k, bloom) {
    S.at(c, x, y, k, function () {
      S.oval(c, 2, 5, 30, 12, 'rgba(10,80,95,.3)'); P(c, 'M0 0 L27 -7 A30 12 0 1 1 15 -10Z', '#57b14b'); P(c, 'M0 0 L-22 -4 M0 0 L-8 9 M0 0 L14 7', null, '#83d164', 1.6);
      if (bloom) { [[-9, -7, -0.7], [9, -7, 0.7], [-5, -11, -0.3], [5, -11, 0.3], [0, -9, 0]].forEach(function (b) { S.oval(c, b[0] - 6, b[1], 4.5, 9, bloom, b[2]); }); S.disc(c, -6, -5, 3, '#ffd447'); }
    });
  }
  function reeds(c, x, y, k) {
    S.at(c, x, y, k, function () {
      P(c, 'M-14 0 Q-18 -40 -30 -66 M-4 0 Q-6 -50 -2 -92 M8 0 Q10 -40 22 -78 M16 0 Q24 -30 40 -46', null, '#3f8f45', 5);
      P(c, 'M-10 0 Q-10 -30 -18 -52 M4 0 Q6 -40 10 -62', null, '#74bf52', 4);
      S.box(c, -7, -108, 10, 28, 5, '#7a4a2a'); S.box(c, 19, -96, 10, 26, 5, '#8c5631'); P(c, 'M-2 -108 V-116 M24 -96 V-104', null, '#3f8f45', 2.4);
    });
  }
  function waterfill(c, w, y, h) {
    c.fillStyle = S.lin(c, y, y + h, ['#2b9fb4', '#49c3cf', '#39aec2', '#2490a8']); c.fillRect(0, y, w, h);
    var r = S.rand(5); c.lineCap = 'round';
    for (var i = 0; i < w * h / 7000; i++) { var x = r(0, w), yy = y + r(14, h - 14), l = r(12, 34); P(c, 'M' + x + ' ' + yy + ' q' + l / 2 + ' ' + -5 + ' ' + l + ' 0', null, 'rgba(255,255,255,.2)', 2.4); }
  }
  function bank(c, w, y, dir) {   // a lip of earth and grass along the water; dir 1: land below
    c.fillStyle = '#7d5330'; c.fillRect(0, dir > 0 ? y - 3 : y - 9, w, 12); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(0, dir > 0 ? y - 6 : y + 3, w, 3);
    c.fillStyle = '#6fbf48'; for (var x = -10; x < w + 20; x += 22) S.oval(c, x, dir > 0 ? y + 9 : y - 9, 15, 7, '#6fbf48');
  }
  function still(c, w, h, scene) {
    var r = S.rand(3), i, x;
    if (scene === 'play') {
      // Seen from above: meadow, and the river right across the window where the stones lie.
      var el = document.getElementById('river'), b = el.getBoundingClientRect(), y = b.top + 60, d = b.height - 120;
      water = { y: y, h: d };
      c.fillStyle = S.lin(c, 0, h, ['#7fce55', '#5db04a', '#3f9148']); c.fillRect(0, 0, w, h);
      for (i = 0; i < w * h / 5200; i++) { x = r(0, w); var g = r(0, h); if (g > y - 26 && g < y + d + 12) continue; S.oval(c, x, g, r(18, 46), r(8, 18), r() < 0.5 ? 'rgba(255,255,220,.07)' : 'rgba(20,90,50,.09)'); }
      for (i = 0; i < w * h / 9000; i++) { x = r(0, w); g = r(8, h); if (g > y - 16 && g < y + d + 34) continue; if (r() < 0.5) S.tuft(c, x, g, 0.7, '#4b9c42'); else S.flower(c, x, g, 0.55, ['#fff', '#ffd1e6', '#ffe27a', '#c9b4ff'][i % 4], i % 4 === 2 ? '#e58a2e' : '#ffc93a'); }
      waterfill(c, w, y, d); bank(c, w, y, -1); bank(c, w, y + d, 1);
      if (w > 560) for (i = 0; i < w / 130; i++) { x = i * 130 + r(0, 60); if (Math.abs(x - w / 2) < b.width / 2 + 24) continue; lily(c, x, y + r(40, Math.max(50, d - 30)), r(0.9, 1.4), i % 2 ? '#ffc4de' : null); }
      for (x = 26; x < w; x += 170) if (Math.abs(x - w / 2) > b.width / 2 + 20) { reeds(c, x, y + 6, 0.7); reeds(c, x + 70, y + d + 16, 0.95); S.bush(c, x + 30, y + d + 90, 1.1); S.tree(c, x + 90, y - 14, 1); }
      if (w < 560) { reeds(c, 10, y + d + 22, 0.55); reeds(c, w - 12, y + 4, 0.5); }
      return;
    }
    // Title: the pond at sunrise.
    var line = h * 0.34;
    c.fillStyle = S.lin(c, 0, line + 30, ['#4fa9d8', '#9fdcd8', '#ffeec0']); c.fillRect(0, 0, w, h);
    S.glow(c, w * 0.5, line - 10, Math.max(220, w * 0.42), '255,240,170', 0.8); S.disc(c, w * 0.5, line - 6, 42, '#fff6cf');
    S.cloud(c, w * 0.16, h * 0.08, 0.9, 'rgba(255,255,255,.85)'); S.cloud(c, w * 0.86, h * 0.14, 0.7, 'rgba(255,255,255,.8)');
    S.hills(c, w, h, line - 26, 60, 230, '#8ccdb0', 4); S.hills(c, w, h, line - 6, 40, 170, '#67b98a', 9);
    var side = Math.max(0, w / 2 - 230);
    for (x = -10; x < w + 40; x += 74) { if (Math.abs(x - w / 2) < Math.min(w * 0.22, 150)) continue; S.tree(c, x + r(-14, 14), line + 12, r(0.7, 1.15), '#a5dd72', '#5fb35a', '#3a8a50'); }
    c.fillStyle = '#5fb548'; c.fillRect(0, line + 6, w, 16);
    waterfill(c, w, line + 20, h - line); S.oval(c, w / 2, line + 60, Math.min(w * 0.4, 260), 26, 'rgba(255,246,200,.28)');
    for (i = 0; i < 10; i++) { x = r(0, w); if (Math.abs(x - w / 2) < 200 && w > 560) x = i % 2 ? w * 0.08 * r(0.4, 2) : w - w * 0.08 * r(0.4, 2); lily(c, x, line + 70 + r(0, h - line - 100), r(0.8, 1.6), i % 3 === 0 ? '#ffc4de' : i % 3 === 1 ? '#fff' : null); }
    reeds(c, 16, h + 6, w > 560 ? 1.8 : 1.1); reeds(c, w - 24, h + 8, w > 560 ? 2 : 1.15);
    if (side > 160) { reeds(c, side * 0.5, line + 44, 0.9); reeds(c, w - side * 0.45, line + 50, 1); S.bush(c, w * 0.04, line + 22, 1.5); S.bush(c, w * 0.95, line + 22, 1.7); }
  }
  var dragon = null;
  function live(c, w, h, t, scene) {
    dragon = dragon || S.pic('dragonfly', 60, 44, function (d) { [[-13, -8, 0.4], [13, -8, -0.4], [-11, 3, -0.3], [11, 3, 0.3]].forEach(function (q) { S.oval(d, q[0], q[1], 13, 4.6, 'rgba(230,250,255,.85)', q[2]); }); S.box(d, -2.6, -12, 5.2, 32, 2.6, '#e2467c'); S.disc(d, 0, -12, 5, '#b52f63'); });
    // light on the water
    var y0 = scene === 'play' ? water.y : h * 0.34 + 24, high = scene === 'play' ? water.h : h - y0;
    for (var i = 0; i < 16; i++) {
      var a = Math.sin(t * 1.3 + i * 2.1); if (a < 0) continue;
      var x = (i * 149.3 + t * 9) % (w + 60) - 30, y = y0 + 14 + (i * 83.7) % Math.max(20, high - 28);
      c.globalAlpha = a * 0.6; S.oval(c, x, y, 13 * a, 1.8, '#fff');
    }
    c.globalAlpha = 1;
    [0, 1].forEach(function (k) {
      var u = t * (0.32 + k * 0.1) + k * 3, x = w / 2 + Math.cos(u) * w * 0.44, y = (scene === 'play' ? water.y + 20 : h * 0.24) + Math.sin(u * 2.3) * 40 + k * 60;
      S.put(c, dragon, x, y + Math.sin(t * 9) * 2, k ? 0.65 : 0.85, Math.cos(u * 2.3) * 0.3 + 1.2 * (Math.sin(u) > 0 ? -1 : 1));
    });
  }
  root.Art = { frog: frog, stone: stone, fly: FLY, hero: hero, scene: S.mount({ still: still, live: live, follow: true }) };
})(window);
