/* The Odd Machine: all pictures. The machine and the sweets are SVG, the inventor's workshop is the canvas behind the page. */
(function (root) {
  'use strict';
  var S = root.Scenery, P = S.path;
  var LIGHT = ['#ff9a8a', '#86bdff', '#ffe48a'], COL = ['#e8403c', '#2f7de0', '#f7b91c'], DARK = ['#9e1f2b', '#17498f', '#b87908'];

  // Shared colours, outside the screens: a gradient inside a hidden screen does not paint.
  var defs = document.createElement('div');
  defs.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'; defs.setAttribute('aria-hidden', 'true');
  function down(id, list) { return '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1">' + list.map(function (k, i) { return '<stop offset="' + i / (list.length - 1) + '" stop-color="' + k + '"/>'; }).join('') + '</linearGradient>'; }
  defs.innerHTML = '<svg width="0" height="0"><defs>' + COL.map(function (k, i) { return '<radialGradient id="oC' + i + '" cx=".36" cy=".28" r=".85"><stop stop-color="' + LIGHT[i] + '"/><stop offset=".62" stop-color="' + k + '"/><stop offset="1" stop-color="' + DARK[i] + '"/></radialGradient>'; }).join('') +
    down('oTeal', ['#6fe0cf', '#2fa89c', '#1b716e']) + down('oBrass', ['#ffe39a', '#e6a93a', '#9a6218']) + down('oCopper', ['#ffb48a', '#cf7043', '#8a3f22']) + down('oDark', ['#3a3557', '#221c3a']) + down('oBelt', ['#5a5474', '#2f2947']) +
    '<radialGradient id="oGlass" cx=".35" cy=".25" r=".9"><stop stop-color="#fff" stop-opacity=".85"/><stop offset=".5" stop-color="#bff4ff" stop-opacity=".35"/><stop offset="1" stop-color="#7fd6ea" stop-opacity=".55"/></radialGradient></defs></svg>';
  document.body.appendChild(defs);

  function ball(c, x, y, r) { return '<ellipse cx="' + x + '" cy="' + (y + r + 1.5) + '" rx="' + r * 0.8 + '" ry="2" fill="#33254d" opacity=".16"/><circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="url(#oC' + c + ')"/><ellipse cx="' + (x - r * 0.35) + '" cy="' + (y - r * 0.45) + '" rx="' + r * 0.32 + '" ry="' + r * 0.2 + '" fill="#fff" opacity=".8"/>'; }
  // it: { s: shape, c: colour, b: big }. Around 0, 0; at most 32 units wide.
  function thing(it) {
    var f = 'fill="url(#oC' + it.c + ')" stroke="' + DARK[it.c] + '" stroke-width="1.6" stroke-linejoin="round"';
    var body = ['<circle r="14" ' + f + '/>', '<rect x="-13" y="-13" width="26" height="26" rx="6" ' + f + '/>', '<path d="M0 -14Q2.5 -14 4 -11L15 9Q16 13 12 13H-12Q-16 13 -15 9L-4 -11Q-2.5 -14 0 -14Z" ' + f + '/>'][it.s];
    var e = it.s === 2 ? 3.5 : -2, shine = it.s === 2 ? '<path d="M-3 -7L-7 0" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>' : '<ellipse cx="-6" cy="-9" rx="4" ry="2" fill="#fff" opacity=".75" transform="rotate(-20 -6 -9)"/>';
    return '<ellipse cx="0" cy="15" rx="12" ry="2.4" fill="#33254d" opacity=".18"/>' + body + shine + '<g fill="#fff"><circle cx="-4.6" cy="' + e + '" r="3.5"/><circle cx="4.6" cy="' + e + '" r="3.5"/></g><g fill="#221833"><circle cx="-4" cy="' + (e + 0.4) + '" r="1.9"/><circle cx="4" cy="' + (e + 0.4) + '" r="1.9"/></g><path d="M-3 ' + (e + 5.4) + 'q3 2.6 6 0" stroke="#221833" stroke-width="1.5" fill="none" stroke-linecap="round"/>';
  }

  function gear(x, y, r, back, teeth) {
    var t = ''; teeth = teeth || 8;
    for (var i = 0; i < teeth; i++) t += '<rect x="-3.4" y="' + (-r - 5) + '" width="6.8" height="9" rx="2" transform="rotate(' + i * 360 / teeth + ')"/>';
    return '<g transform="translate(' + x + ' ' + y + ')"><g class="gear' + (back ? ' back' : '') + '" fill="url(#oBrass)" stroke="#8d5a1c" stroke-width="1">' + t + '<circle r="' + r + '"/><circle r="' + r * 0.55 + '" fill="#c98a2c"/><circle r="' + r * 0.24 + '" fill="#6d4210"/></g></g>';
  }
  function rivets(list) { return list.map(function (q) { return '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="2.6" fill="#1b716e"/><circle cx="' + (q[0] - 0.7) + '" cy="' + (q[1] - 0.7) + '" r="1.3" fill="#a9f2e6"/>'; }).join(''); }
  function bulb(x, y, c, d) { return '<circle cx="' + x + '" cy="' + y + '" r="5" fill="#221c3a"/><circle class="bulb" style="animation-delay:' + d + 's" cx="' + x + '" cy="' + y + '" r="3.8" fill="' + c + '"/>'; }
  // 220 x 176, with the ways in and out at the left and the right (y 68 to 124).
  var MACHINE = '<svg class="body" viewBox="0 -14 220 190"><ellipse cx="110" cy="170" rx="96" ry="7" fill="#0c0820" opacity=".4"/>' +
    '<path d="M154 30V12Q154 4 162 4H172" fill="none" stroke="#8a3f22" stroke-width="17"/><path d="M154 30V12Q154 4 162 4H172" fill="none" stroke="url(#oCopper)" stroke-width="13"/><rect x="168" y="-7" width="8" height="22" rx="3" fill="#cf7043"/>' +
    '<g fill="#fff"><circle class="smoke" cx="184" cy="2" r="6"/><circle class="smoke s2" cx="184" cy="2" r="5"/><circle class="smoke s3" cx="184" cy="2" r="7"/></g>' +
    '<path d="M62 28V6" stroke="#8d5a1c" stroke-width="4"/><g class="antenna"><circle cx="62" cy="2" r="7" fill="url(#oC0)"/><circle cx="60" cy="0" r="2" fill="#fff" opacity=".8"/></g>' +
    '<path d="M86 28Q86 2 110 2Q134 2 134 28Z" fill="#241d3f"/><path d="M98 26Q100 12 110 12Q120 12 122 26" stroke="#ffd447" stroke-width="3.4" fill="none" class="spark"/><path d="M86 28Q86 2 110 2Q134 2 134 28Z" fill="url(#oGlass)"/><rect x="82" y="24" width="56" height="8" rx="4" fill="url(#oBrass)"/>' +
    '<rect x="6" y="116" width="208" height="16" rx="8" fill="url(#oBelt)"/><path d="M14 119H206" stroke="#8f88ad" stroke-width="2" stroke-dasharray="7 7" class="belt"/><g fill="#8f88ad"><circle cx="16" cy="125" r="4"/><circle cx="34" cy="125" r="4"/><circle cx="186" cy="125" r="4"/><circle cx="204" cy="125" r="4"/></g>' +
    '<path d="M56 148l-5 18h20l3 -18ZM164 148l5 18h-20l-3 -18Z" fill="url(#oCopper)"/>' +
    '<rect x="38" y="27" width="144" height="126" rx="28" fill="#145956"/><rect x="40" y="25" width="140" height="124" rx="26" fill="url(#oTeal)"/><path d="M52 38Q58 31 70 31H140" stroke="#d6fff5" stroke-width="5" stroke-linecap="round" fill="none" opacity=".75"/>' +
    '<rect x="20" y="66" width="32" height="54" rx="9" fill="url(#oBrass)" stroke="#8d5a1c" stroke-width="1.5"/><rect x="25" y="72" width="16" height="42" rx="6" fill="url(#oDark)"/><rect x="168" y="66" width="32" height="54" rx="9" fill="url(#oBrass)" stroke="#8d5a1c" stroke-width="1.5"/><rect x="179" y="72" width="16" height="42" rx="6" fill="url(#oDark)"/>' +
    '<rect x="62" y="50" width="96" height="50" rx="23" fill="#17635d"/><rect x="62" y="48" width="96" height="50" rx="23" fill="#1f7e77"/>' +
    '<g class="eyes"><circle cx="88" cy="73" r="19" fill="url(#oBrass)"/><circle cx="132" cy="73" r="19" fill="url(#oBrass)"/><circle cx="88" cy="73" r="15.5" fill="#fff"/><circle cx="132" cy="73" r="15.5" fill="#fff"/><g class="look"><circle cx="90" cy="75" r="7.5" fill="#221833"/><circle cx="130" cy="75" r="7.5" fill="#221833"/><circle cx="93" cy="72" r="2.6" fill="#fff"/><circle cx="133" cy="72" r="2.6" fill="#fff"/></g></g>' +
    '<ellipse cx="66" cy="102" rx="8" ry="5" fill="#ff8f8f" opacity=".6"/><ellipse cx="154" cy="102" rx="8" ry="5" fill="#ff8f8f" opacity=".6"/><g class="mouth"><rect x="82" y="103" width="56" height="19" rx="9.5" fill="#123f44"/><path d="M87 104h46v5q-23 5-46 0Z" fill="#fff"/><path d="M98 104v6M110 104v7M122 104v6" stroke="#b9d9d6" stroke-width="1.6"/></g>' +
    gear(64, 136, 11) + gear(156, 136, 11, true) + bulb(96, 136, '#ff6b5e', 0) + bulb(110, 136, '#ffd447', 0.3) + bulb(124, 136, '#7dea7a', 0.6) + rivets([[52, 56], [168, 56], [110, 40], [80, 40], [140, 40]]) + '</svg>';

  // ---------- the workshop ----------
  function shelf(c, x, y, w, n, r) {
    var i, q = x + 8; c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x, y + 9, w, 6);
    for (i = 0; i < n && q < x + w - 20; i++) {
      var kind = Math.floor(r(0, 5)), col = ['#d9574a', '#4a8fd0', '#e6a93a', '#5cb58a', '#a77bd6'][Math.floor(r(0, 5))];
      if (kind === 0) { S.box(c, q, y - 34, 22, 34, 6, 'rgba(190,240,255,.35)'); S.box(c, q + 2, y - 22, 18, 21, 4, col); S.box(c, q + 1, y - 39, 20, 7, 2, '#b98a4e'); q += 30; }
      else if (kind === 1) { for (var k = 0; k < 3; k++) { S.box(c, q, y - 38 + k * 3, 9, 38 - k * 3, 2, ['#d9574a', '#4a8fd0', '#e6a93a'][k]); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(q + 1, y - 30 + k * 3, 7, 2.4); q += 10; } q += 8; }
      else if (kind === 2) { cog(c, q + 17, y - 17, 13, '#c98a2c'); q += 42; }
      else if (kind === 3) { P(c, 'M' + q + ' ' + y + ' L' + (q + 8) + ' ' + (y - 24) + ' V' + (y - 34) + ' H' + (q + 18) + ' V' + (y - 24) + ' L' + (q + 26) + ' ' + y + 'Z', 'rgba(190,240,255,.4)'); P(c, 'M' + (q + 3) + ' ' + (y - 1) + ' L' + (q + 7) + ' ' + (y - 14) + ' H' + (q + 19) + ' L' + (q + 23) + ' ' + (y - 1) + 'Z', col); q += 34; }
      else { S.box(c, q, y - 28, 30, 28, 4, '#8b5a34'); S.box(c, q + 4, y - 24, 22, 20, 3, '#ab7443'); q += 38; }
    }
    c.fillStyle = '#8a5530'; c.fillRect(x, y, w, 9); c.fillStyle = '#b87a48'; c.fillRect(x, y, w, 3);
  }
  function cog(c, x, y, r, col) { c.save(); c.translate(x, y); c.fillStyle = col; for (var i = 0; i < 10; i++) { c.rotate(0.6283); c.fillRect(-r * 0.17, -r * 1.25, r * 0.34, r * 0.5); } S.disc(c, 0, 0, r, col); S.disc(c, 0, 0, r * 0.5, 'rgba(0,0,0,.3)'); c.restore(); }
  function pipe(c, d, col, light, w) { P(c, d, null, 'rgba(0,0,0,.25)', w + 6); P(c, d, null, col, w); P(c, d, null, light, w * 0.25); }
  function windowAt(c, x, y, k) {
    S.at(c, x, y, k, function () {
      S.glow(c, 0, 0, 130, '150,190,255', 0.4); S.disc(c, 0, 0, 58, '#6d4429'); S.disc(c, 0, 0, 50, '#1b2a5e'); c.save(); c.beginPath(); c.arc(0, 0, 50, 0, 6.3); c.clip(); c.fillStyle = S.lin(c, -50, 50, ['#16235a', '#4b62ae']); c.fillRect(-50, -50, 100, 100);
      S.disc(c, 16, -14, 17, '#fff2c0'); S.disc(c, 24, -18, 15, '#2b3f86'); [[-28, -20], [-12, -34], [-34, 4], [34, 16]].forEach(function (q) { S.disc(c, q[0], q[1], 1.8, '#fff'); }); P(c, 'M-60 60V26L-34 12L-20 26V34H0V18L14 6L30 20V36H60V60Z', '#141a40'); c.restore();
      P(c, 'M0 -50V50M-50 0H50', null, '#6d4429', 6); P(c, 'M-40 -42Q-20 -56 4 -56', null, '#a87247', 4);
    });
  }
  var floor = 0;
  function still(c, w, h, scene) {
    var m = scene === 'play' && document.getElementById('machine').getBoundingClientRect();
    floor = Math.round(m ? m.bottom - m.height * 0.12 : Math.min(h * 0.56, 480));
    var r = S.rand(11), x, y, i;
    c.fillStyle = S.lin(c, 0, floor, ['#3c2d5e', '#5f4783', '#7a568c']); c.fillRect(0, 0, w, h);
    for (y = 0, i = 0; y < floor; y += 24, i++) for (x = (i % 2) * -29; x < w; x += 58) { var a = r(); if (a < 0.42) S.box(c, x + 2, y + 2, 54, 20, 4, a < 0.2 ? 'rgba(20,8,50,.2)' : 'rgba(255,220,255,.075)'); }
    S.glow(c, w / 2, floor - 130, Math.max(280, w * 0.34), '255,196,120', scene === 'play' ? 0.4 : 0.55);
    var wide = w > 760, mid = w / 2;
    pipe(c, 'M-10 ' + (floor - 60) + ' H' + (wide ? mid - 330 : 14) + ' V-10', '#c4683f', '#ffb48a', 14); pipe(c, 'M' + (w + 10) + ' ' + (floor - 34) + ' H' + (wide ? mid + 340 : w - 16) + ' V-10', '#8b7bb8', '#cbbcf0', 14);
    if (wide) {
      windowAt(c, mid - 450 < 90 ? 90 : mid - 450, floor * 0.34, 1.15);
      [[mid - 560, floor * 0.66], [mid + 380, floor * 0.36], [mid + 380, floor * 0.64]].forEach(function (q) { shelf(c, q[0], q[1], 200, 7, r); });
      cog(c, mid + 306, 70, 40, '#a77430'); cog(c, mid + 262, 132, 24, '#8a5f28');
    } else if (scene !== 'play') { shelf(c, 34, floor * 0.52, 74, 2, r); shelf(c, w - 104, floor * 0.42, 70, 2, r); shelf(c, w - 104, floor * 0.64, 70, 2, r); }
    // wooden floor
    c.fillStyle = S.lin(c, floor, h, ['#a9693c', '#74432a', '#4a2a22']); c.fillRect(0, floor, w, h - floor); c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(0, floor, w, 8); c.fillStyle = '#5a3524'; c.fillRect(0, floor - 9, w, 10);
    for (i = -14; i < 15; i++) P(c, 'M' + (mid + i * 60) + ' ' + floor + ' L' + (mid + i * 150) + ' ' + h, null, 'rgba(40,16,10,.3)', 2.4);
    S.oval(c, mid, floor + 34, Math.min(w * 0.6, 330), 46, '#7c3b6d'); S.oval(c, mid, floor + 34, Math.min(w * 0.56, 306), 40, '#a8558a'); S.oval(c, mid, floor + 34, Math.min(w * 0.46, 260), 30, '#7c3b6d');
  }
  function live(c, w, h, t, scene) {
    // dust in the lamp light, and the hanging lamp on wide screens
    for (var i = 0; i < 18; i++) { var x = (i * 97 + Math.sin(t * 0.3 + i) * 40 + w) % w, y = (i * 61 - t * 7 + floor * 40) % floor; c.globalAlpha = 0.25 + 0.25 * Math.sin(t + i); S.disc(c, x, y, 1.6 + i % 3 * 0.5, '#ffe6b0'); }
    c.globalAlpha = 1;
    if (w > 760) [-1, 1].forEach(function (s) { c.save(); c.translate(w / 2 + s * 250, 0); c.rotate(Math.sin(t * 0.9 + s) * 0.05); c.fillStyle = '#2b2040'; c.fillRect(-2, 0, 4, 70); P(c, 'M-30 92Q-26 66 0 66Q26 66 30 92Z', '#e2574c'); S.oval(c, 0, 92, 30, 6, '#8f2e33'); S.disc(c, 0, 94, 9, '#fff3c0'); c.restore(); });
  }
  root.Art = { ball: ball, thing: thing, machine: MACHINE, scene: S.mount({ still: still, live: live, follow: true }) };
})(window);
