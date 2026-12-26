/* Market Scales: all pictures. Fruit and scales are SVG (viewBox units), the greengrocer's shop is the canvas behind the page. */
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
    ball('mIron', '#9aa6bd', '#5b6679', '#343c4c') + down('mBrass', '#ffe08a', '#c98a24') + down('mBrassD', '#d9a03a', '#8f5a16') + down('mWood', '#b9783f', '#7d4a24') + down('mShop', '#2c7a55', '#1a5038') + '</defs></svg>';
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

  // Bruno the shopkeeper, 120 x 130, cut off at the counter.
  var BEAR = '<g class="bear"><ellipse cx="60" cy="128" rx="50" ry="46" fill="#a86a3c"/><path d="M28 96Q60 112 92 96L98 134H22Z" fill="#fff8e6"/><path d="M40 100H80V134H40Z" fill="#2f8f52"/><path d="M40 101L33 94M80 101L87 94" stroke="#2f8f52" stroke-width="5"/><circle cx="26" cy="34" r="14" fill="#a86a3c"/><circle cx="94" cy="34" r="14" fill="#a86a3c"/><circle cx="26" cy="35" r="7" fill="#e6b184"/><circle cx="94" cy="35" r="7" fill="#e6b184"/>' +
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
    var slat = ''; for (var i = 0; i < 9; i++) slat += '<path d="M' + (44 + i * 31) + ' 166V240" stroke="#123f2c" stroke-width="2.4" opacity=".55"/>';
    return '<svg viewBox="0 0 300 250"><path d="M78 -6V14M222 -6V14" stroke="#7d4a24" stroke-width="3"/><rect x="58" y="10" width="184" height="28" rx="9" fill="#7d4a24"/><rect x="62" y="13" width="176" height="22" rx="7" fill="#1f5c40"/>' +
      [['berry', 84], ['pear', 117], ['apple', 150], ['lemon', 183], ['grapes', 216]].map(function (q) { return use(q[0], q[1] - 9, 15, 18); }).join('') + '<g transform="translate(90 44)">' + BEAR + '</g>' +
      '<rect x="12" y="162" width="276" height="80" rx="4" fill="url(#mShop)"/>' + slat + '<rect x="4" y="149" width="292" height="15" rx="6" fill="#fff9ea"/><rect x="4" y="158" width="292" height="6" rx="3" fill="#d8cba8"/>' +
      crate(20, 196, 'apple') + crate(98, 196, 'lemon') + crate(176, 196, 'grapes') + '<g transform="translate(248 162)">' + use('pine', -9, 8, 42) + use('melon', -14, 42, 46) + '</g></svg><div class="onstall">' + scale + '</div>';
  }

  // ---------- the shop ----------
  var GREEN = '#1f5c40', DEEP = '#123f2c', WOOD = '#b9783f';
  // One piece of fruit or veg, r is half its height, standing on y.
  var VEG = {
    apple: function (c, x, y, r) { S.disc(c, x, y - r, r, '#e23b3b'); S.oval(c, x - r * 0.35, y - r * 1.4, r * 0.3, r * 0.2, 'rgba(255,255,255,.6)', -0.6); P(c, 'M' + x + ' ' + (y - r * 1.9) + 'q2 -5 6 -6', null, '#4f8f3a', 2.5); },
    orange: function (c, x, y, r) { S.disc(c, x, y - r, r, '#ff9a2e'); S.oval(c, x - r * 0.35, y - r * 1.4, r * 0.3, r * 0.2, 'rgba(255,255,255,.55)', -0.6); S.disc(c, x + 1, y - r * 1.85, 2, '#4f8f3a'); },
    lime: function (c, x, y, r) { S.oval(c, x, y - r * 0.8, r * 1.05, r * 0.8, '#8ccf3f'); S.oval(c, x - r * 0.35, y - r * 1.1, r * 0.3, r * 0.16, 'rgba(255,255,255,.6)', -0.4); },
    plum: function (c, x, y, r) { S.oval(c, x, y - r, r * 0.82, r, '#7a3fa8'); S.oval(c, x - r * 0.3, y - r * 1.4, r * 0.2, r * 0.3, 'rgba(255,255,255,.4)', 0.4); },
    tomato: function (c, x, y, r) { S.oval(c, x, y - r * 0.85, r * 1.08, r * 0.88, '#ff5a3c'); P(c, 'M' + (x - 6) + ' ' + (y - r * 1.6) + 'l6 3l6 -3M' + x + ' ' + (y - r * 1.5) + 'v-5', null, '#3f8f3a', 3); },
    carrot: function (c, x, y, r) { P(c, 'M' + (x - r * 0.6) + ' ' + (y - r * 1.5) + 'Q' + x + ' ' + (y - r * 2) + ' ' + (x + r * 0.6) + ' ' + (y - r * 1.5) + 'L' + x + ' ' + (y + 4) + 'Z', '#ff8a2a'); P(c, 'M' + x + ' ' + (y - r * 1.7) + 'l-6 -12M' + x + ' ' + (y - r * 1.7) + 'v-15M' + x + ' ' + (y - r * 1.7) + 'l6 -12', null, '#4fae48', 3.5); },
    cabbage: function (c, x, y, r) { S.disc(c, x, y - r, r * 1.15, '#5fae4a'); S.disc(c, x, y - r * 1.05, r * 0.85, '#a5dc7a'); P(c, 'M' + x + ' ' + (y - 2) + 'V' + (y - r * 1.6) + 'M' + x + ' ' + (y - r) + 'l-7 -6M' + x + ' ' + (y - r) + 'l7 -6', null, '#e4f7c8', 2.2); },
    leek: function (c, x, y, r) { P(c, 'M' + x + ' ' + y + 'V' + (y - r * 1.6), null, '#f4f7dc', r * 0.7); P(c, 'M' + x + ' ' + (y - r * 1.5) + 'l-7 -16M' + x + ' ' + (y - r * 1.5) + 'v-20M' + x + ' ' + (y - r * 1.5) + 'l7 -16', null, '#3f9a4a', 5); }
  }, KINDS = ['apple', 'carrot', 'orange', 'cabbage', 'plum', 'lime', 'tomato', 'leek'];
  // A slanted crate full of one kind, its front edge on y.
  function box(c, x, y, w, kind) {
    var n = Math.max(3, Math.round(w / 25)), g = w / n, i;
    S.box(c, x, y - 42, w, 34, 4, '#6d3f1e');
    for (i = 0; i < n - 1; i++) VEG[kind](c, x + g * (i + 1), y - 27, g * 0.5); for (i = 0; i < n; i++) VEG[kind](c, x + g * (i + 0.5), y - 15, g * 0.5);
    S.box(c, x - 3, y - 18, w + 6, 18, 3, WOOD); c.fillStyle = '#dba568'; c.fillRect(x - 3, y - 18, w + 6, 4);
    S.box(c, x + w / 2 - 15, y - 14, 30, 15, 3, '#fff8e2'); c.fillStyle = '#c0392b'; c.fillRect(x + w / 2 - 9, y - 9, 11, 2.6); c.fillRect(x + w / 2 - 9, y - 5, 18, 2);
  }
  // A dark green rack from x to x + w, with shelves from y up; seed picks the goods.
  function rack(c, x, w, top, y, seed) {
    S.box(c, x - 9, top - 12, w + 18, y - top + 12, 5, DEEP); c.fillStyle = '#184c35'; c.fillRect(x, top, w, y - top); S.box(c, x - 15, top - 20, w + 30, 13, 5, '#2c7a55');
    for (var yy = y - 16, k = seed; yy - 66 > top; yy -= 78, k += 2) { var half = w > 190 ? (w - 24) / 2 : w - 16; box(c, x + 8, yy, half, KINDS[k % 8]); if (w > 190) box(c, x + 16 + half, yy, half, KINDS[(k + 1) % 8]); c.fillStyle = '#2c7a55'; c.fillRect(x - 4, yy, w + 8, 8); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x, yy + 8, w, 6); }
  }
  function wall(c, w, y) {
    c.fillStyle = S.lin(c, 0, y, ['#fff9e4', '#e4efd2']); c.fillRect(0, 0, w, y); c.strokeStyle = 'rgba(70,130,90,.2)'; c.lineWidth = 1.6; c.beginPath();
    for (var yy = 0, r = 0; yy < y; yy += 24, r++) { c.moveTo(0, yy); c.lineTo(w, yy); for (var x = (w / 2) % 48 - (r % 2 ? 24 : 0); x < w; x += 48) { c.moveTo(x, yy); c.lineTo(x, yy + 24); } } c.stroke();
    c.fillStyle = GREEN; c.fillRect(0, 0, w, 12); c.fillStyle = '#e8b84e'; c.fillRect(0, 12, w, 3);
  }
  function tiles(c, w, y, h) {
    c.fillStyle = '#f3f0dc'; c.fillRect(0, y, w, h - y); c.save(); c.beginPath(); c.rect(0, y, w, h - y); c.clip();
    for (var yy = y, r = 0, hh = 20; yy < h; yy += hh, hh += 7, r++) { var k = 0.75 + (yy - y) / 520, k2 = 0.75 + (yy + hh - y) / 520, a = 62; for (var i = -30; i < 30; i++) if ((i + r) & 1) P(c, 'M' + (w / 2 + i * a * k) + ' ' + yy + 'L' + (w / 2 + (i + 1) * a * k) + ' ' + yy + 'L' + (w / 2 + (i + 1) * a * k2) + ' ' + (yy + hh) + 'L' + (w / 2 + i * a * k2) + ' ' + (yy + hh) + 'Z', '#5fa77c'); }
    c.restore(); c.fillStyle = S.lin(c, y, y + 60, ['rgba(10,50,30,.35)', 'rgba(10,50,30,0)']); c.fillRect(0, y, w, 60); c.fillStyle = DEEP; c.fillRect(0, y - 9, w, 10);
  }
  function basket(c, x, y, k, kind) { S.at(c, x, y, k, function () { S.oval(c, 0, 2, 52, 9, 'rgba(10,40,25,.3)'); [-26, 0, 26].forEach(function (q) { VEG[kind](c, q, -34, 16); }); [-36, -13, 13, 36].forEach(function (q) { VEG[kind](c, q, -26, 15); }); P(c, 'M-50 -34H50L40 0H-40Z', '#d99a4e'); P(c, 'M-47 -23H47M-43 -11H43M-30 -34L-24 0M-10 -34L-8 0M10 -34L8 0M30 -34L24 0', null, '#a8683a', 3); P(c, 'M-52 -34H52', null, '#e8b878', 7); }); }
  function still(c, w, h, scene) {
    var i, mid = w / 2, wide = w > 800;
    if (scene === 'play') {
      var top = document.getElementById('scale').getBoundingClientRect(), line = Math.round(top.bottom - top.height * 0.06);
      wall(c, w, line + 6);
      if (wide) { rack(c, mid - 560, 260, 90, line, 0); rack(c, mid + 300, 260, 90, line, 3); }
      else { rack(c, 10, w * 0.42 - 10, 110, line, 0); rack(c, w * 0.58, w * 0.42 - 10, 110, line, 3); c.fillStyle = 'rgba(247,248,226,.74)'; c.fillRect(0, 15, w, line); }          // a soft haze, so the scales stand out
      // the counter: a pale stone top on a green front
      c.fillStyle = 'rgba(10,50,30,.25)'; c.fillRect(0, line - 12, w, 12); c.fillStyle = '#fff9ea'; c.fillRect(0, line - 6, w, 22); c.fillStyle = '#d8cba8'; c.fillRect(0, line + 12, w, 6);
      c.fillStyle = S.lin(c, line + 18, h, ['#2c7a55', GREEN, DEEP]); c.fillRect(0, line + 18, w, h); c.fillStyle = 'rgba(8,36,24,.4)'; c.fillRect(0, line + 18, w, 5);
      for (i = Math.ceil(-mid / 46); i < mid / 46; i++) { c.fillStyle = 'rgba(8,36,24,.3)'; c.fillRect(mid + i * 46, line + 18, 2.4, h); c.fillStyle = 'rgba(255,255,255,.06)'; c.fillRect(mid + i * 46 + 3, line + 18, 3, h); }
      if (wide) { basket(c, mid - 330, line + 4, 1.1, 'tomato'); basket(c, mid + 330, line + 4, 1.1, 'orange'); }
      return;
    }
    var y = Math.max(250, h * 0.5); wall(c, w, y); tiles(c, w, y, h);
    if (w > 1050) { rack(c, mid - 610, 370, 96, y, 0); rack(c, mid + 240, 370, 96, y, 3); } else if (wide) { rack(c, 14, mid - 230, 96, y, 0); rack(c, mid + 216, mid - 230, 96, y, 3); }
    else { rack(c, -40, w * 0.3 + 40, 160, y, 0); rack(c, w * 0.7, w * 0.3 + 40, 160, y, 5); }
    if (wide) { basket(c, mid - 480, y + 95, 1.25, 'carrot'); basket(c, mid - 325, y + 140, 1.3, 'apple'); basket(c, mid + 480, y + 95, 1.25, 'cabbage'); basket(c, mid + 325, y + 140, 1.3, 'orange'); }
  }
  function lamp(c, x, y, a, lit) {
    c.save(); c.translate(x, 0); c.rotate(a); if (lit) S.put(c, S.pic('lamplight', 240, 240, function (p) { S.glow(p, 0, 0, 118, '255,226,130', 0.6); }), 0, y + 16);
    P(c, 'M0 0V' + (y - 22), null, '#2b3a30', 3); P(c, 'M-30 ' + y + 'Q-28 ' + (y - 24) + ' 0 ' + (y - 26) + 'Q28 ' + (y - 24) + ' 30 ' + y + 'Z', '#e8b84e'); P(c, 'M-20 ' + (y - 8) + 'Q-16 ' + (y - 19) + ' -4 ' + (y - 21), null, 'rgba(255,255,255,.6)', 3); S.oval(c, 0, y + 1, 12, 8, '#fffbe0'); c.fillStyle = '#c98a24'; c.fillRect(-31, y - 3, 62, 4); c.restore();
  }
  function string(c, x, y, a, kind) {      // bananas, garlic or chillies on a hook
    c.save(); c.translate(x, 12); c.rotate(a); P(c, 'M0 0V' + y, null, '#8a6a3a', 2.5); var i;
    if (kind === 0) for (i = -2; i <= 2; i++) P(c, 'M0 ' + y + 'q' + i * 14 + ' 14 ' + i * 9 + ' 44', null, i % 2 ? '#ffd42e' : '#f2bb1e', 11);
    else for (i = 0; i < 5; i++) { var s = i % 2 ? 9 : -9; if (kind === 1) { S.disc(c, s, y + i * 14, 11, '#fbf6ee'); P(c, 'M' + s + ' ' + (y + i * 14 - 10) + 'v16', null, '#d9c3dc', 2); } else P(c, 'M0 ' + (y + i * 12 - 6) + 'q' + s * 1.8 + ' 2 ' + s * 1.7 + ' 20', null, '#e2382f', 7); }
    c.restore();
  }
  function live(c, w, h, t, scene) {
    if (scene === 'play') return;
    var mid = w / 2, sway = function (i) { return Math.sin(t * 1.1 + i * 1.7) * 0.035; };
    if (w > 800) { lamp(c, mid - 425, 66, sway(0), true); lamp(c, mid + 425, 66, sway(1), true); string(c, mid - 205, 40, sway(2), 0); string(c, mid + 205, 40, sway(3), 2); if (w > 1400) { string(c, mid - 650, 50, sway(4), 1); string(c, mid + 650, 50, sway(5), 0); } }
    else { lamp(c, 36, 92, sway(0), true); lamp(c, w - 36, 92, sway(1), true); }
  }
  root.Art = { thing: draw, hero: hero, scene: S.mount({ still: still, live: live, follow: true }) };
})(window);
