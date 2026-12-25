/* Cotton Candy Toss: the painted fairground, the bin and the paper cone. Drawing only. */
(function (root) {
  'use strict';
  var S = root.Scenery, box = S.box, oval = S.oval, disc = S.disc, path = S.path, lin = S.lin;
  var DAY = { sky: ['#4a2f9e', '#a24fc0', '#ff8fb0', '#ffd79a'], far: '#8b4bb0', mid: '#6d3a9a', ground: ['#7a3f9f', '#4b2475'], wheel: '#fff0c9', tent: ['#ff5f8f', '#fff3e4'], tent2: ['#38bdd8', '#fff3e4'] };
  var NIGHT = { sky: ['#0e1440', '#26236b', '#4b3490', '#7c4a9e'], far: '#2c2768', mid: '#231d58', ground: ['#2f2468', '#17113d'], wheel: '#9fd4ff', tent: ['#a83a78', '#e8d6f2'], tent2: ['#2b6fae', '#dfe6f8'] };
  var LAMPS = ['#ffd84d', '#ff8cc6', '#8fe9ff', '#b6ff96'];

  function tent(c, x, y, k, col, flag) {
    S.at(c, x, y, k, function () {
      var i, n = 8, w = 200, s = w / n;
      oval(c, 0, 2, 118, 9, 'rgba(30,10,50,.3)');
      for (i = 0; i < n; i++) { c.fillStyle = col[i % 2]; c.fillRect(-w / 2 + i * s, -86, s + 0.5, 88); }
      c.fillStyle = lin(c, -86, 0, ['rgba(60,10,70,.35)', 'rgba(60,10,70,0)']); c.fillRect(-w / 2, -86, w, 88);
      path(c, 'M-22 2 L-22 -40 Q0 -66 22 -40 L22 2Z', '#3a1650'); path(c, 'M-22 2 L-22 -40 Q-8 -30 -14 2Z M22 2 L22 -40 Q8 -30 14 2Z', col[0]);
      for (i = 0; i < n; i++) { c.fillStyle = col[i % 2]; c.beginPath(); c.moveTo(0, -176); c.quadraticCurveTo((-114 + i * 28.5) * 0.35, -116, -114 + i * 28.5, -86); c.lineTo(-114 + (i + 1) * 28.5, -86); c.quadraticCurveTo((-114 + (i + 1) * 28.5) * 0.35, -116, 0, -176); c.fill(); }
      for (i = 0; i < n; i++) { c.fillStyle = col[(i + 1) % 2]; c.beginPath(); c.arc(-114 + (i + 0.5) * 28.5, -87, 14.25, 0, Math.PI); c.fill(); }
      path(c, 'M0 -174 L0 -206', null, '#fff3e4', 4); path(c, 'M2 -206 Q16 -212 30 -200 Q16 -196 2 -188Z', flag);
    });
  }
  function lamps(c, w, y0, sag, seed) {
    var n = Math.ceil(w / 230), s = w / n, i, k;
    for (i = 0; i < n; i++) {
      path(c, 'M' + i * s + ' ' + y0 + ' Q' + (i + 0.5) * s + ' ' + (y0 + sag * 2) + ' ' + (i + 1) * s + ' ' + y0, null, 'rgba(50,20,70,.7)', 2.5);
      for (k = 0; k < 6; k++) { var u = (k + 0.5) / 6, x = (i + u) * s, y = y0 + sag * 4 * u * (1 - u) + 7, col = LAMPS[(i * 6 + k + seed) % 4]; S.glow(c, x, y, 22, '255,236,170', 0.5); oval(c, x, y, 5.5, 7, col); oval(c, x - 1.6, y - 2.4, 1.6, 2.2, '#fff'); }
    }
  }

  function sky(c, W, H, night, up) {
    var P = night ? NIGHT : DAY, g = H * (up ? 0.72 : 0.8), r = S.rand(9), i;
    c.fillStyle = lin(c, 0, g, P.sky); c.fillRect(0, 0, W, H);
    if (night) {
      for (i = 0; i < 90; i++) { c.globalAlpha = r(0.3, 0.95); disc(c, r(0, W), r(0, g * 0.8), r(0.7, 2.1), '#fff'); } c.globalAlpha = 1;
      S.glow(c, W * 0.12, 150, 110, '255,244,200', 0.5); disc(c, W * 0.12, 150, 36, '#fff3c4');
    } else [[0.14, 0.2, 1], [0.5, 0.13, 0.7], [0.88, 0.26, 1.1], [0.36, 0.36, 0.6]].forEach(function (a) { S.cloud(c, W * a[0], g * a[1] + 40, a[2], 'rgba(255,214,232,.75)', 'rgba(236,150,206,.55)'); });
    S.hills(c, W, H, g - 40, 80, 210, P.far, 4); S.hills(c, W, H, g - 5, 40, 160, P.mid, 8);
  }
  function wheel(c, x, y, r, t, night) {
    var P = night ? NIGHT : DAY, i, a;
    c.lineCap = 'round'; c.strokeStyle = P.wheel; c.lineWidth = 7; c.beginPath(); c.moveTo(x - r * 0.55, y + r * 1.35); c.lineTo(x, y); c.lineTo(x + r * 0.55, y + r * 1.35); c.stroke();
    c.lineWidth = 5; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.stroke(); c.lineWidth = 2; c.beginPath(); c.arc(x, y, r * 0.86, 0, 6.2832); c.stroke();
    c.beginPath(); for (i = 0; i < 10; i++) { a = t * 0.12 + i * 0.62832; c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.stroke();
    disc(c, x, y, r * 0.12, '#ff5f8f'); disc(c, x, y, r * 0.055, '#fff');
    for (i = 0; i < 10; i++) { a = t * 0.12 + i * 0.62832; var cx = x + Math.cos(a) * r, cy = y + Math.sin(a) * r, k = r / 150; box(c, cx - 15 * k, cy + 7 * k, 30 * k, 19 * k, 7 * k, ['#ff5f8f', '#ffc93c', '#38bdd8', '#9b6bea'][i % 4]); box(c, cx - 17 * k, cy - 6 * k, 34 * k, 8 * k, 4 * k, '#fff3e4'); disc(c, cx, cy - 2, 3.4, '#ffe27a'); }
  }
  function front(c, W, H, night, up) {
    var P = night ? NIGHT : DAY, g = H * (up ? 0.72 : 0.8);
    c.fillStyle = lin(c, g, H, P.ground);
    c.beginPath(); c.moveTo(0, g + 14); c.quadraticCurveTo(W / 2, g - 26, W, g + 14); c.lineTo(W, H); c.lineTo(0, H); c.fill();
    var k = up ? 0.95 : 1.15;
    tent(c, up ? 60 : W * 0.09, g + 20, k, P.tent, '#ffd84d'); tent(c, up ? W - 70 : W * 0.91, g + 24, k * 1.05, P.tent2, '#ff8cc6');
    if (!up) { tent(c, W * 0.25, g + 4, 0.62, P.tent2, '#ffd84d'); tent(c, W * 0.76, g + 4, 0.6, P.tent, '#8fe9ff'); }
    for (var i = 0, r = S.rand(3); i < W / 16; i++) { var s = r(2, 5); c.save(); c.translate(r(0, W), r(g + 30, H)); c.rotate(r(0, 3)); c.globalAlpha = 0.55; c.fillStyle = LAMPS[i % 4]; c.fillRect(-s, -s / 2, s * 2, s); c.restore(); }
    lamps(c, W, up ? 92 : 84, 22, 0);
  }

  /** The bin seen from above: a candy-striped rim around a mint lid. */
  function lid(c, x, y, R) {
    oval(c, x + 6, y + 14, R + 14, R + 12, 'rgba(30,8,50,.4)');
    disc(c, x, y, R + 12, '#fff6ea');
    for (var i = 0; i < 32; i += 2) { c.fillStyle = '#ff5f8f'; c.beginPath(); c.moveTo(x, y); c.arc(x, y, R + 12, i / 32 * 6.2832, (i + 1) / 32 * 6.2832); c.fill(); }
    c.strokeStyle = '#8c2560'; c.lineWidth = 4; c.beginPath(); c.arc(x, y, R + 12, 0, 6.2832); c.stroke();
    var g = c.createRadialGradient(x - 70, y - 100, 20, x, y, R); g.addColorStop(0, '#c4f7ee'); g.addColorStop(0.55, '#7fdcd4'); g.addColorStop(1, '#3fa9b0');
    disc(c, x, y, R - 10, g); c.lineWidth = 4; c.strokeStyle = '#1f6f7c'; c.beginPath(); c.arc(x, y, R - 10, 0, 6.2832); c.stroke();
    c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(x, y, R - 26, 0, 6.2832); c.stroke();
    c.lineWidth = 11; c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(x, y, R - 44, 3.5, 4.3); c.stroke(); c.beginPath(); c.arc(x, y, R - 44, 4.48, 4.56); c.stroke();
    for (i = 0; i < 12; i++) { var a = (i + 0.5) / 12 * 6.2832; disc(c, x + Math.cos(a) * (R + 1), y + Math.sin(a) * (R + 1), 5, LAMPS[i % 4]); }
  }

  /** The paper cone on the title, top edge at 0, 0. */
  function cone(c, x, y, k) {
    S.at(c, x, y, k, function () {
      path(c, 'M-56 -20 Q0 6 56 -20 L9 214 Q0 222 -9 214Z', '#fff6ea', '#a63a78', 5);
      c.save(); c.clip(new Path2D('M-56 -20 Q0 6 56 -20 L9 214 Q0 222 -9 214Z'));
      for (var i = 0; i < 5; i++) path(c, 'M-70 ' + (20 + i * 48) + ' L70 ' + (-22 + i * 48), null, '#ff7ab8', 15);
      c.restore(); path(c, 'M30 -6 L5 200', null, 'rgba(120,30,90,.18)', 12);
    });
  }
  root.CCArt = { sky: sky, wheel: wheel, front: front, lid: lid, cone: cone };
})(window);
