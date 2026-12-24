/* Market Scales: all pictures. Fruit and scales are SVG (viewBox units), the market square is the canvas behind the page. */
(function (root) {
  'use strict';
  var S = root.Scenery, P = S.path;

  // Colours shared by all the SVGs; kept outside the screens, because a gradient inside a hidden screen does not paint.
  var defs = document.createElement('div');
  defs.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'; defs.setAttribute('aria-hidden', 'true');
  function ball(id, a, b, c) { return '<radialGradient id="' + id + '" cx=".35" cy=".28" r=".85"><stop stop-color="' + a + '"/><stop offset=".6" stop-color="' + b + '"/><stop offset="1" stop-color="' + c + '"/></radialGradient>'; }
  function down(id, a, b) { return '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient>'; }
  defs.innerHTML = '<svg width="0" height="0"><defs>' + ball('mRed', '#ff8a70', '#e23b3b', '#a81f36') + ball('mYel', '#fff3a0', '#ffd42e', '#e09a12') + ball('mGrn', '#a7e06a', '#4fae48', '#256b3a') +
    ball('mPur', '#c79bff', '#8a4fd0', '#54278f') + ball('mPear', '#eef59a', '#b9d443', '#7d9a22') + ball('mPine', '#ffd97a', '#f2a52c', '#b8651a') + ball('mBer', '#ff8d8d', '#f0304a', '#b0163a') +
    ball('mIron', '#9aa6bd', '#5b6679', '#343c4c') + down('mBrass', '#ffe08a', '#c98a24') + down('mBrassD', '#d9a03a', '#8f5a16') + down('mWood', '#b9783f', '#7d4a24') + '</defs></svg>';
  document.body.appendChild(defs);

  var leaf = '<path d="M50 22C54 8 70 2 82 6C80 20 66 27 50 22Z" fill="#5cb84a"/><path d="M54 20Q66 14 76 9" stroke="#36803a" stroke-width="2.4" fill="none"/>';
  function grape(x, y) { return '<circle cx="' + x + '" cy="' + y + '" r="14.5" fill="url(#mPur)"/><ellipse cx="' + (x - 5) + '" cy="' + (y - 6) + '" rx="4" ry="2.8" fill="#fff" opacity=".6"/>'; }
  // Each stands on the bottom edge of a 100 x 100 box.
  var FRUIT = {
    apple: '<path d="M50 28C34 16 8 24 8 56C8 82 28 100 42 99Q50 96 58 99C72 100 92 82 92 56C92 24 66 16 50 28Z" fill="url(#mRed)"/><path d="M50 30Q48 16 55 6" stroke="#6d4426" stroke-width="6" stroke-linecap="round" fill="none"/>' + leaf + '<ellipse cx="28" cy="44" rx="8" ry="13" fill="#fff" opacity=".55" transform="rotate(24 28 44)"/>',
    lemon: '<path d="M6 66C4 56 14 54 20 44C34 24 66 22 82 44C86 52 98 54 95 66C94 74 86 74 80 82C66 102 34 102 20 84C14 76 8 76 6 66Z" fill="url(#mYel)"/><path d="M60 30C62 16 78 12 88 18C84 30 72 36 60 30Z" fill="#5cb84a"/><ellipse cx="36" cy="48" rx="13" ry="6" fill="#fff" opacity=".65" transform="rotate(-24 36 48)"/><g fill="#d99a16"><circle cx="58" cy="78" r="2"/><circle cx="70" cy="68" r="2"/><circle cx="46" cy="86" r="2"/></g>',
    melon: '<ellipse cx="50" cy="56" rx="47" ry="44" fill="url(#mGrn)"/><path d="M22 24Q8 54 24 90M40 14Q28 54 42 99M62 14Q74 54 60 99M80 26Q92 56 78 88" stroke="#1f6a3a" stroke-width="7" fill="none" stroke-linecap="round" stroke-dasharray="13 3"/><path d="M50 14Q50 4 62 4" stroke="#7d9a3a" stroke-width="5" fill="none" stroke-linecap="round"/><ellipse cx="30" cy="34" rx="12" ry="6" fill="#fff" opacity=".45" transform="rotate(-36 30 34)"/>',
    banana: '<path d="M12 34C16 78 50 100 86 88Q96 82 90 76C64 80 42 66 34 26Q26 14 12 34Z" fill="url(#mYel)"/><path d="M34 22C50 60 70 72 92 72Q98 66 92 62C76 58 58 44 50 16Q42 8 34 22Z" fill="#ffe25a"/><path d="M34 22C50 60 70 72 92 72" stroke="#c98a12" stroke-width="3" fill="none"/><path d="M30 22L36 4L48 6L49 20Z" fill="#7d6a2a"/><path d="M86 88q8-2 6-9l-8 3ZM92 72q7-3 3-9l-7 4Z" fill="#5f4a22"/><path d="M48 28Q58 48 76 58" stroke="#fff" stroke-width="4" opacity=".6" fill="none" stroke-linecap="round"/>',
    grapes: '<path d="M50 24L54 4" stroke="#7a5a2c" stroke-width="6" stroke-linecap="round"/><path d="M52 18C58 2 84 2 92 14C82 28 64 30 52 18Z" fill="#5cb84a"/>' + [[22, 36], [50, 34], [78, 36], [36, 56], [64, 56], [50, 74]].map(function (q) { return grape(q[0], q[1]); }).join('') + grape(24, 58) + grape(76, 58) + grape(38, 76) + grape(62, 76) + grape(50, 86),
    berry: '<path d="M50 24C80 18 96 34 86 58C78 80 62 100 50 100C38 100 22 80 14 58C4 34 20 18 50 24Z" fill="url(#mBer)"/><path d="M50 30C38 40 30 30 20 32C24 20 36 16 46 20L44 6L56 6L54 20C64 16 76 20 80 32C70 30 62 40 50 30Z" fill="#4fae48"/><g fill="#ffe08a"><ellipse cx="32" cy="50" rx="2.4" ry="3.6"/><ellipse cx="50" cy="52" rx="2.4" ry="3.6"/><ellipse cx="68" cy="50" rx="2.4" ry="3.6"/><ellipse cx="41" cy="66" rx="2.4" ry="3.6"/><ellipse cx="59" cy="66" rx="2.4" ry="3.6"/><ellipse cx="50" cy="82" rx="2.4" ry="3.6"/></g><ellipse cx="24" cy="46" rx="4" ry="9" fill="#fff" opacity=".5" transform="rotate(16 24 46)"/>',
    pine: '<path d="M50 40C40 30 26 30 20 18C34 18 36 24 42 26C36 14 40 6 50 0C60 6 64 14 58 26C64 24 66 18 80 18C74 30 60 30 50 40Z" fill="#3f9d48"/><path d="M50 38C46 24 46 14 50 4C54 14 54 24 50 38Z" fill="#7dcb5c"/><ellipse cx="50" cy="67" rx="31" ry="33" fill="url(#mPine)"/><path d="M26 47L72 92M20 62L58 100M40 36L80 76M74 47L28 92M80 62L42 100M60 36L20 76" stroke="#a85a16" stroke-width="3" opacity=".7"/><ellipse cx="38" cy="52" rx="6" ry="9" fill="#fff" opacity=".4" transform="rotate(24 38 52)"/>',
    pear: '<path d="M50 14C66 14 66 34 70 46C76 58 88 62 88 76C88 94 70 100 50 100C30 100 12 94 12 76C12 62 24 58 30 46C34 34 34 14 50 14Z" fill="url(#mPear)"/><path d="M50 16Q48 6 56 0" stroke="#6d4426" stroke-width="5.5" stroke-linecap="round" fill="none"/><path d="M52 12C58 0 74 0 82 6C76 18 64 20 52 12Z" fill="#5cb84a"/><ellipse cx="34" cy="62" rx="7" ry="13" fill="#fff" opacity=".5" transform="rotate(24 34 62)"/><g fill="#8a9a2c"><circle cx="66" cy="74" r="2"/><circle cx="58" cy="86" r="2"/><circle cx="74" cy="84" r="2"/></g>'
  };
  function iron(kg) { return '<circle cx="50" cy="20" r="13" fill="none" stroke="#454f61" stroke-width="9"/><path d="M26 32H74Q80 32 82 40L94 92Q95 100 87 100H13Q5 100 6 92L18 40Q20 32 26 32Z" fill="url(#mIron)"/><path d="M24 40L14 86" stroke="#fff" stroke-width="5" opacity=".35" stroke-linecap="round"/><text x="50" y="84" text-anchor="middle" font-size="48" font-weight="900" fill="#fff">' + kg + '</text>'; }
  function draw(id, kg) { return kg ? iron(kg) : FRUIT[id]; }

  // Bruno the stallkeeper, 120 x 130, cut off at the counter.
  var BEAR = '<g class="bear"><ellipse cx="60" cy="128" rx="50" ry="46" fill="#a86a3c"/><path d="M28 96Q60 112 92 96L98 134H22Z" fill="#2f8f7a"/><path d="M42 104V134M78 104V134" stroke="#fff" stroke-width="4" opacity=".5"/><circle cx="26" cy="34" r="14" fill="#a86a3c"/><circle cx="94" cy="34" r="14" fill="#a86a3c"/><circle cx="26" cy="35" r="7" fill="#e6b184"/><circle cx="94" cy="35" r="7" fill="#e6b184"/>' +
    '<ellipse cx="60" cy="64" rx="43" ry="39" fill="#b97a48"/><ellipse cx="60" cy="78" rx="23" ry="18" fill="#f0cfa4"/><ellipse cx="60" cy="68" rx="8" ry="5.5" fill="#3a2018"/><path d="M60 74V80M50 81Q60 91 70 81" stroke="#3a2018" stroke-width="3.4" fill="none" stroke-linecap="round"/><g class="wink"><circle cx="42" cy="58" r="5.6" fill="#3a2018"/><circle cx="78" cy="58" r="5.6" fill="#3a2018"/><circle cx="40" cy="56" r="2" fill="#fff"/><circle cx="76" cy="56" r="2" fill="#fff"/></g><ellipse cx="30" cy="72" rx="7" ry="4.6" fill="#ff8f7a" opacity=".55"/><ellipse cx="90" cy="72" rx="7" ry="4.6" fill="#ff8f7a" opacity=".55"/>' +
    '<ellipse cx="60" cy="32" rx="50" ry="10" fill="#e8b84e"/><path d="M32 32Q32 4 60 4Q88 4 88 32Z" fill="#ffd970"/><path d="M32 26Q60 36 88 26V33Q60 42 32 33Z" fill="#d9483b"/></g>';
  function use(id, x, y, s, rot) { return '<g transform="translate(' + x + ' ' + y + ') rotate(' + (rot || 0) + ') scale(' + s / 100 + ')">' + FRUIT[id] + '</g>'; }
  function crate(x, y, id, back) {
    var s = '';
    [[2, -17], [22, -20], [42, -17]].forEach(function (q, i) { s += use(id, x + q[0], y + q[1], 24, (i - 1) * 8); });
    return s + '<path d="M' + x + ' ' + (y) + 'h68l-5 27h-58Z" fill="url(#mWood)"/><path d="M' + (x + 1) + ' ' + (y + 9) + 'h66M' + (x + 3) + ' ' + (y + 18) + 'h62" stroke="#5f3818" stroke-width="2.4"/><path d="M' + x + ' ' + y + 'h68v4h-67Z" fill="#dba568"/>';
  }
  // scale: the small balance from game.js, as an SVG string.
  function hero(scale) {
    var awn = ''; for (var i = 0; i < 8; i++) awn += '<path d="M' + (10 + i * 35) + ' 14h35l' + (i < 4 ? -2 : 2) + ' 34q-16 18-33 0Z" fill="' + (i % 2 ? '#fffaf0' : '#e2493b') + '"/>';
    return '<svg viewBox="0 0 300 250"><path d="M20 30V230M280 30V230" stroke="#8a5727" stroke-width="9"/><g transform="translate(90 44)">' + BEAR + '</g>' +
      '<rect x="6" y="150" width="288" height="14" rx="5" fill="#dba568"/><rect x="12" y="162" width="276" height="80" fill="url(#mWood)"/><path d="M12 188h276M12 214h276" stroke="#5f3818" stroke-width="3" opacity=".55"/>' +
      crate(20, 196, 'apple') + crate(98, 196, 'lemon') + crate(176, 196, 'grapes') + '<g transform="translate(248 162)">' + use('pine', -9, 8, 42) + use('melon', -14, 42, 46) + '</g>' +
      awn + '<rect x="6" y="6" width="288" height="12" rx="6" fill="#b5342a"/></svg><div class="onstall">' + scale + '</div>';
  }

  // ---------- the scene ----------
  var HOUSE = ['#e8875f', '#f2c14e', '#7fb7a6', '#d9746c', '#9cb0d9', '#f0a57a'];
  function house(c, x, y, w, h, i) {
    var col = HOUSE[i % 6], roof = i % 2 ? '#a8483c' : '#8a4a5c', a, b;
    c.fillStyle = col; c.fillRect(x, y - h, w, h); c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(x, y - h, w * 0.4, h);
    P(c, 'M' + (x - 8) + ' ' + (y - h + 2) + ' L' + (x + w / 2) + ' ' + (y - h - w * 0.52) + ' L' + (x + w + 8) + ' ' + (y - h + 2) + 'Z', roof); P(c, 'M' + (x + w / 2) + ' ' + (y - h - w * 0.52) + ' L' + (x + w + 8) + ' ' + (y - h + 2) + ' H' + (x + w / 2) + 'Z', 'rgba(0,0,0,.12)');
    S.box(c, x + w * 0.72, y - h - w * 0.5, 11, 26, 2, '#9a5a4a'); S.disc(c, x + w / 2, y - h - w * 0.16, 7, '#fff3c4');
    for (a = 0; a < 2; a++) for (b = 0; b < Math.floor(h / 58); b++) {
      var wx = x + w * (0.16 + a * 0.44), wy = y - h + 16 + b * 56; S.box(c, wx - 3, wy - 3, w * 0.24 + 6, 36, 4, '#fff7e6'); S.box(c, wx, wy, w * 0.24, 30, 3, (a + b + i) % 3 ? '#6f9fc0' : '#ffe08a'); c.fillStyle = '#fff7e6'; c.fillRect(wx + w * 0.12 - 1, wy, 2.4, 30); c.fillRect(wx, wy + 13, w * 0.24, 2.4);
      S.box(c, wx - 5, wy + 32, w * 0.24 + 10, 8, 3, '#8a5727'); [0, 1, 2].forEach(function (k) { S.disc(c, wx + k * w * 0.11, wy + 30, 4.6, ['#ff7a8c', '#fff', '#ffc93a'][(k + b + i) % 3]); });
    }
  }
  function town(c, w, h, line) {
    c.fillStyle = S.lin(c, 0, line, ['#6fb9e8', '#bfe3ee', '#fff0cf']); c.fillRect(0, 0, w, h);
    S.glow(c, w * 0.78, line * 0.3, Math.max(160, w * 0.2), '255,244,190', 0.9); S.disc(c, w * 0.78, line * 0.3, 26, '#fff6cf');
    S.cloud(c, w * 0.2, line * 0.22, 0.9, '#fff'); S.cloud(c, w * 0.56, line * 0.14, 0.6, 'rgba(255,255,255,.85)');
    S.hills(c, w, h, line - 90, 60, 260, '#a9d6b0', 6);
    var r = S.rand(8), x = -30, i = 0;
    while (x < w + 20) { var ww = r(82, 112); house(c, x, line, ww, r(96, 170), i++); x += ww + 2; }
  }
  function cobbles(c, w, y, h) {
    c.fillStyle = S.lin(c, y, h, ['#e3c39a', '#c79d70']); c.fillRect(0, y, w, h - y);
    for (var yy = y + 8, row = 0; yy < h + 20; yy += 20 + row, row++) for (var x = (row % 2) * -26; x < w; x += 52 + row * 2) S.box(c, x + 2, yy, 46 + row * 2, 14 + row, 8, (x + row * 3) % 5 < 2 ? 'rgba(255,240,210,.32)' : 'rgba(120,75,40,.13)');
  }
  function still(c, w, h, scene) {
    if (scene === 'play') {
      var top = document.getElementById('scale').getBoundingClientRect(), line = Math.round(top.bottom - top.height * 0.06);
      town(c, w, h, line + 6);
      c.fillStyle = 'rgba(255,240,214,.5)'; c.fillRect(0, 0, w, line);          // a soft haze, so the scales stand out
      // the counter
      c.fillStyle = 'rgba(80,40,10,.28)'; c.fillRect(0, line - 12, w, 14);
      c.fillStyle = S.lin(c, line - 6, h, ['#c98a4b', '#a8683a', '#7d4a24']); c.fillRect(0, line - 4, w, h - line + 4); c.fillStyle = '#e6b478'; c.fillRect(0, line - 4, w, 7); c.fillStyle = 'rgba(70,35,10,.35)'; c.fillRect(0, line + 40, w, 4);
      var r = S.rand(4), i;
      for (i = 0; i < (h - line) / 16; i++) { var gx = r(0, w), gy = line + r(8, h - line); P(c, 'M' + gx + ' ' + gy + ' q40 ' + r(-5, 5) + ' ' + r(60, 150) + ' 0', null, 'rgba(90,48,18,.16)', 2.2); }
      if (w > 900) for (i = 0; i < 2; i++) { var sx = i ? w / 2 + 300 : w / 2 - 480; [[0, 0], [58, 0], [116, 0], [29, -44], [87, -44]].forEach(function (q, k) { S.disc(c, sx + 32 + q[0], line - 22 + q[1], 27, i ? '#d98a1e' : '#b5283a'); S.disc(c, sx + 30 + q[0], line - 25 + q[1], 24, i ? '#ffb52e' : '#e8483f'); S.oval(c, sx + 22 + q[0], line - 35 + q[1], 7, 4, 'rgba(255,255,255,.6)', -0.6); }); }
      awning(c, w, 26); return;
    }
    var y = Math.max(250, h * 0.42); town(c, w, h, y); cobbles(c, w, y, h);
    if (w > 800) [[w * 0.12, '#3f8fc4', y + 120], [w * 0.88, '#5fa84a', y + 100]].forEach(function (q) { stall(c, q[0], q[2], q[1]); });
    awning(c, w, 0);
  }
  function stall(c, x, y, color) {
    S.oval(c, x, y + 4, 130, 14, 'rgba(90,50,20,.25)'); c.fillStyle = '#8a5727'; c.fillRect(x - 104, y - 190, 9, 190); c.fillRect(x + 95, y - 190, 9, 190);
    c.fillStyle = S.lin(c, y - 70, y, ['#c98a4b', '#8a5727']); c.fillRect(x - 112, y - 70, 224, 70); c.fillStyle = '#e6b478'; c.fillRect(x - 118, y - 74, 236, 9);
    for (var i = 0; i < 9; i++) { S.disc(c, x - 92 + i * 23, y - 84, 13, ['#e8483f', '#ffb52e', '#7cc24a'][Math.floor(i / 3)]); S.oval(c, x - 96 + i * 23, y - 90, 4, 2.4, 'rgba(255,255,255,.6)', -0.5); }
    for (i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#fffaf0' : color; c.beginPath(); c.moveTo(x - 124 + i * 31, y - 212); c.lineTo(x - 93 + i * 31, y - 212); c.lineTo(x - 93 + i * 31, y - 172); c.arc(x - 108.5 + i * 31, y - 172, 15.5, 0, 3.1416); c.fill(); }
  }
  function awning(c, w, drop) {
    if (!drop) return;
    for (var x = (w / 2) % 80 - 80, i = 0; x < w; x += 40, i++) { S.disc(c, x + 20, drop + 6, 20, 'rgba(90,40,10,.18)'); c.fillStyle = i % 2 ? '#fffaf0' : '#e2493b'; c.fillRect(x, 0, 40, drop); S.disc(c, x + 20, drop, 20, i % 2 ? '#fffaf0' : '#e2493b'); }
  }
  function live(c, w, h, t, scene) {
    if (scene === 'play') return;
    // bunting between the houses, and two pigeons
    var i, n = Math.ceil(w / 44), y = 34;
    c.strokeStyle = '#fffaf0'; c.lineWidth = 2; c.beginPath(); for (i = 0; i <= n; i++) c.lineTo(i * 44, y + Math.sin(i * 0.7) * 10); c.stroke();
    for (i = 0; i < n; i++) { var x = i * 44 + 22, yy = y + (Math.sin(i * 0.7) + Math.sin(i * 0.7 + 0.7)) * 5, s = Math.sin(t * 2 + i) * 3; c.fillStyle = ['#e2493b', '#ffc93a', '#4fae8a', '#fffaf0'][i % 4]; c.beginPath(); c.moveTo(x - 12, yy); c.lineTo(x + 12, yy); c.lineTo(x + s, yy + 22); c.fill(); }
    for (i = 0; i < 3; i++) { var bx = (t * 34 + i * 60) % (w + 300) - 100, by = 120 + i * 22 + Math.sin(t + i) * 12, f = Math.sin(t * 9 + i) * 7; c.strokeStyle = '#5a6a80'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(bx - 10, by - f); c.quadraticCurveTo(bx - 4, by - 3, bx, by); c.quadraticCurveTo(bx + 4, by - 3, bx + 10, by - f); c.stroke(); }
  }
  root.Art = { thing: draw, hero: hero, scene: S.mount({ still: still, live: live, follow: true }) };
})(window);
