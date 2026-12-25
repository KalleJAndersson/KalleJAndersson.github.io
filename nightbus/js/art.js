/* Night Bus: the town at night behind the page. The bus is in bus.js, the passengers in animals.js. */
(function (root) {
  'use strict';
  var S = root.Scenery, lamps = [];
  function house(c, x, y, w, h, wall, roof, r) {
    c.fillStyle = wall; c.fillRect(x, y - h, w, h + 4);
    if (roof) S.path(c, 'M' + (x - 5) + ' ' + (y - h + 1) + ' L' + (x + w / 2) + ' ' + (y - h - w * 0.34) + ' L' + (x + w + 5) + ' ' + (y - h + 1) + 'Z', roof);
    else { c.fillStyle = 'rgba(255,255,255,.09)'; c.fillRect(x - 3, y - h, w + 6, 5); }
    for (var yy = y - h + 16; yy < y - 20; yy += 30) for (var xx = x + 11; xx < x + w - 16; xx += 24) {
      var lit = r() < 0.42; S.box(c, xx, yy, 13, 17, 2.5, lit ? ['#ffd97a', '#ffc35c', '#ffe8a6'][Math.floor(r(0, 3))] : 'rgba(12,16,50,.55)');
      if (lit) { c.fillStyle = 'rgba(120,70,30,.4)'; c.fillRect(xx + 5.8, yy, 1.6, 17); }
    }
  }
  function lamp(c, x, y, k) {
    S.glow(c, x + 16 * k, y - 104 * k, 74 * k, '255,220,130', 0.6);
    S.path(c, 'M' + x + ' ' + y + ' V' + (y - 104 * k) + ' q0 ' + -16 * k + ' ' + 16 * k + ' ' + -14 * k, null, '#1a1c40', 5 * k);
    S.box(c, x + 8 * k, y - 118 * k, 17 * k, 11 * k, 4 * k, '#ffe9a8'); S.oval(c, x, y, 9 * k, 3 * k, '#1a1c40');
  }
  function sky(c, w, h, line, nomoon) {
    var r = S.rand(11), i;
    c.fillStyle = S.lin(c, 0, line, ['#10154a', '#33357f', '#7a5aa6', '#d98a9c']); c.fillRect(0, 0, w, h);
    for (i = 0; i < w * line / 5200; i++) S.disc(c, r(0, w), r(0, line * 0.72), r(0.6, 1.7), 'rgba(255,250,220,' + r(0.35, 0.95) + ')');
    if (nomoon) return;   // the stage has its own
    var mx = w > 560 ? w * 0.78 : w - 62, my = 74;
    S.glow(c, mx, my, 130, '255,240,180', 0.5); S.disc(c, mx, my, 31, '#fff2bf'); S.disc(c, mx - 10, my - 7, 6, '#f0dc9a'); S.disc(c, mx + 9, my + 9, 8, '#f0dc9a'); S.disc(c, mx + 11, my - 13, 4, '#f0dc9a');
  }
  function pavement(c, w, y, h) {
    c.fillStyle = S.lin(c, y, h, ['#7a6da3', '#5a5088', '#3f3a6c']); c.fillRect(0, y, w, h - y);
    c.strokeStyle = 'rgba(25,20,60,.22)'; c.lineWidth = 2;
    for (var row = 0, yy = y; yy < h; row++, yy += 46) { c.beginPath(); c.moveTo(0, yy); c.lineTo(w, yy); for (var x = row % 2 ? 0 : 42; x < w; x += 84) { c.moveTo(x, yy); c.lineTo(x, yy + 46); } c.stroke(); }
    c.fillStyle = '#b7aace'; c.fillRect(0, y - 8, w, 9); c.fillStyle = 'rgba(20,16,50,.35)'; c.fillRect(0, y + 1, w, 5);
  }
  function still(c, w, h, scene) {
    var r = S.rand(23), x, i; lamps = [];
    if (scene === 'play') {
      sky(c, w, h, h * 0.42, w < 560);
      var b = document.getElementById('stage').getBoundingClientRect(), wide = Math.max(0, (w - b.width) / 2);
      // wide screens: the town goes on beside the stage
      var base = b.top + b.height * 0.76;
      for (x = -20; x < w; ) { var hw = r(80, 120); house(c, x, base, hw, r(90, 210), ['#2c3a78', '#37306e', '#24406f', '#40356f'][Math.floor(r(0, 4))], r() < 0.5 ? '#232058' : null, r); x += hw; }
      c.fillStyle = '#4b4a63'; c.fillRect(0, base, w, h); c.fillStyle = '#8d86a3'; c.fillRect(0, base + b.height * 0.034, w, h);
      // On a phone the stage is taller during the ride; the pavement starts where it ends at the question.
      var end = w < 560 ? b.top + Math.min(w * 0.84, h * 0.45) : b.bottom;
      pavement(c, w, end, h);
      if (wide > 60) for (x = w / 2 - b.width / 2 - 50; x > 0; x -= 190) { lamp(c, x, b.bottom - 4, 1.5); lamp(c, w - x - 24, b.bottom - 4, 1.5); }
      return;
    }
    var line = Math.min(h * 0.6, 520);
    sky(c, w, h, line);
    c.globalAlpha = 0.5; for (x = -30; x < w; ) { var fw = r(50, 90); house(c, x, line, fw, r(130, 250), '#3a3580', null, S.rand(x + 99)); x += fw + 3; } c.globalAlpha = 1;
    for (i = 0, x = -24; x < w; i++) { var ww = r(82, 122); house(c, x, line + 4, ww, r(70, 170), ['#2b2f70', '#3b2c6b', '#253a72', '#4a326f'][i % 4], i % 2 ? ['#1d1f55', '#5a2f5f'][i % 4 > 1 ? 1 : 0] : null, r); x += ww + 2; }
    for (x = 30; x < w; x += 118) S.tree(c, x + r(-20, 20), line + 6, r(0.45, 0.7), '#4a7a86', '#2f5a72', '#23446a');
    c.fillStyle = S.lin(c, line, h, ['#4a4a72', '#33335c', '#24244a']); c.fillRect(0, line + 4, w, h);
    c.fillStyle = '#9d92bd'; c.fillRect(0, line + 2, w, 7);
    c.fillStyle = 'rgba(255,236,170,.32)'; for (x = -10; x < w; x += 92) S.box(c, x, line + 60, 50, 6, 3, 'rgba(255,236,170,.3)');
    for (x = 16; x < w; x += Math.max(170, w / 6)) { lamp(c, x, line + 10, 0.95); S.oval(c, x + 16, line + 26, 74, 12, 'rgba(255,220,130,.16)'); }
  }
  function live(c, w, h, t, scene) {
    for (var i = 0; i < 14; i++) {   // twinkling
      var a = Math.sin(t * 1.4 + i * 1.9); if (a < 0.2) continue;
      var x = (i * 173.3) % w, y = 16 + (i * 61.7) % (h * 0.24);
      c.globalAlpha = a; S.path(c, 'M' + x + ' ' + (y - 4) + 'v8M' + (x - 4) + ' ' + y + 'h8', null, '#fff8d8', 1.4);
    }
    c.globalAlpha = 1;
    if (scene === 'play') return;
    var line = Math.min(h * 0.6, 520), u = (t * 60) % (w + 900) - 200;   // a car now and then
    if (u < w + 80) { S.box(c, u, line + 26, 52, 15, 6, '#e2607a'); S.box(c, u + 10, line + 15, 28, 15, 7, '#ffd9a0'); S.disc(c, u + 12, line + 42, 6, '#1a1c40'); S.disc(c, u + 40, line + 42, 6, '#1a1c40'); S.path(c, 'M' + (u + 51) + ' ' + (line + 31) + 'l64 -7v24Z', 'rgba(255,240,170,.28)'); }
  }
  root.Art = S.mount({ still: still, live: live, follow: false });
})(window);
