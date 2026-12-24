/* Yeet the Teeth: the rooms, the furniture and the title scene. Things and people come from shared/toons.js. */
(function (root) {
  'use strict';
  var S = root.Scenery, T = root.Toons, P = S.path, R = S.box, room = 'bath', F = 600, W = 360, H = 640;
  var LOOK = {
    living: { wall: ['#f7d9a8', '#eab678'], stripe: 'rgba(200,110,50,.12)', floor: ['#b87545', '#7d4a2c'], base: '#fff3dc' },
    kitchen: { wall: ['#c9ecd8', '#8fd0b4'], tile: '#fff', floor: ['#e6d3b0', '#c4a878'], base: '#fff' },
    bath: { wall: ['#a9def2', '#74bfe0'], tile: '#fff', floor: ['#e9edf5', '#bfc9da'], base: '#fff' },
    garden: { floor: ['#7ccb55', '#4c9f47'] }
  };
  // The stage is 360 x 640 in the middle of the window; the room goes on to all sides. s: scale, ox, oy: its corner.
  function view(w, h) { var s = Math.min(w / W, h / H); return { s: s, ox: (w - W * s) / 2, oy: (h - H * s) / 2 }; }
  function windowPane(c, x, y, k) {
    S.at(c, x, y, k, function () {
      R(c, -54, -62, 108, 124, 8, '#fff'); c.fillStyle = S.lin(c, -56, 56, ['#5fbcf0', '#d9f4ff']); c.fillRect(-47, -55, 94, 110); S.cloud(c, 14, -20, 0.5); c.save(); c.beginPath(); c.rect(-47, -55, 94, 110); c.clip(); S.oval(c, -20, 62, 50, 26, '#8fd45f'); S.oval(c, 34, 64, 50, 24, '#6cc04a'); c.restore();
      c.fillStyle = '#fff'; c.fillRect(-3, -55, 6, 110); c.fillRect(-47, -5, 94, 6); R(c, -60, 58, 120, 10, 4, '#e9e4f2');
      [-1, 1].forEach(function (d) { P(c, 'M' + d * 66 + ' -70 H' + d * 20 + ' Q' + d * 30 + ' 10 ' + d * 62 + ' 40 V70 H' + d * 74 + ' V-70Z', '#f0705e'); P(c, 'M' + d * 60 + ' -66 Q' + d * 56 + ' 0 ' + d * 66 + ' 60 M' + d * 44 + ' -66 Q' + d * 46 + ' -10 ' + d * 58 + ' 26', null, '#d24a40', 3); });
      R(c, -80, -78, 160, 9, 4.5, '#8a5a34'); S.disc(c, -80, -73, 7, '#b9783f'); S.disc(c, 80, -73, 7, '#b9783f');
    });
  }
  function frame(c, x, y, k, who, color) { S.at(c, x, y, k, function () { R(c, -34, -38, 72, 82, 6, 'rgba(80,40,20,.2)'); R(c, -37, -42, 74, 82, 6, '#d9981a'); R(c, -31, -36, 62, 70, 4, '#ffd95e'); c.save(); c.beginPath(); c.rect(-27, -32, 54, 62); c.clip(); c.fillStyle = color; c.fillRect(-27, -32, 54, 62); T.person(c, who, 0, 78, 104, {}); c.restore(); }); }
  function shelfOf(c, x, y, list) { R(c, x - 58, y + 1, 118, 9, 4, 'rgba(80,40,20,.2)'); R(c, x - 60, y - 2, 120, 9, 4, '#a8683a'); c.fillStyle = '#c98a4b'; c.fillRect(x - 58, y - 2, 116, 3); list.forEach(function (e, i) { T.draw(c, e, x - 38 + i * 38, y - 19, 34); }); }
  function wall(c, x0, x1, y0, L) {
    c.fillStyle = S.lin(c, Math.min(0, y0), F, L.wall); c.fillRect(x0, y0, x1 - x0, F - y0);
    var x, y;
    if (L.stripe) for (x = Math.floor(x0 / 44) * 44; x < x1; x += 44) { c.fillStyle = L.stripe; c.fillRect(x, y0, 22, F - y0); for (y = Math.floor(y0 / 50) * 50; y < F; y += 50) { S.disc(c, x + 33, y + 20, 3, 'rgba(255,255,255,.35)'); } }
    if (L.tile) { for (y = F - 224; y < F - 14; y += 28) for (x = Math.floor(x0 / 28) * 28; x < x1; x += 28) R(c, x + 1.5, y + 1.5, 25, 25, 4, (x * 3 + y) % 140 === 0 ? 'rgba(255,255,255,.75)' : 'rgba(255,255,255,.42)'); R(c, x0, F - 232, x1 - x0, 9, 0, '#fff'); }
    c.fillStyle = L.base; c.fillRect(x0, F - 15, x1 - x0, 15); c.fillStyle = 'rgba(80,50,40,.18)'; c.fillRect(x0, F - 3, x1 - x0, 3);
  }
  function floorOf(c, x0, x1, y1, L, tiles) {
    c.fillStyle = S.lin(c, F, y1, L.floor); c.fillRect(x0, F, x1 - x0, y1 - F); c.fillStyle = 'rgba(40,20,20,.16)'; c.fillRect(x0, F, x1 - x0, 5);
    for (var y = F + 16, i = 0; y < y1; y += 18 + i * 5, i++) { c.fillStyle = 'rgba(60,30,20,.13)'; c.fillRect(x0, y, x1 - x0, 2.4); for (var x = Math.floor(x0 / 90) * 90 + i % 2 * 45; x < x1; x += 90) if (!tiles) c.fillRect(x, y - 18 - i * 5, 2.4, 18 + i * 5); }
  }
  function still(c, w, h, scene) {
    var title = scene !== 'play', v = view(w, h);
    if (title) { v.s = Math.min(1.25, Math.max(0.9, h / 844)); v.ox = w / 2 - 180 * v.s; v.oy = horizon() - F * v.s; }
    c.translate(v.ox, v.oy); c.scale(v.s, v.s);
    var x0 = -v.ox / v.s - 2, x1 = (w - v.ox) / v.s + 2, y0 = -v.oy / v.s - 2, y1 = (h - v.oy) / v.s + 2, id = title ? 'living' : room, L = LOOK[id], x, i;
    if (id === 'garden') {
      c.fillStyle = S.lin(c, Math.min(0, y0), F, ['#55b8ee', '#b5e6f8', '#fff1cc']); c.fillRect(x0, y0, x1 - x0, F - y0); S.glow(c, 300, 70, 130, '255,242,180', 0.8); S.disc(c, 300, 70, 28, '#fff3b0');
      S.cloud(c, 70, 150, 0.7); S.cloud(c, x1 - 60, 200, 0.8); S.cloud(c, x0 + 40, 90, 0.9);
      c.save(); c.translate(x0, 0); S.hills(c, x1 - x0, F + 10, F - 90, 60, 200, '#a5dd9a', 4); S.hills(c, x1 - x0, F + 10, F - 50, 40, 160, '#83cb6d', 6); c.restore();
      for (x = Math.floor(x0 / 110) * 110 + 30; x < x1; x += 110) S.tree(c, x, F - 40, 1);
      for (x = Math.floor(x0 / 24) * 24; x < x1; x += 24) P(c, 'M' + x + ' ' + F + ' V' + (F - 50) + ' L' + (x + 7.5) + ' ' + (F - 60) + ' L' + (x + 15) + ' ' + (F - 50) + ' V' + F + 'Z', '#fffaf0'); c.fillStyle = '#e6dccb'; c.fillRect(x0, F - 42, x1 - x0, 6); c.fillRect(x0, F - 18, x1 - x0, 6);
      c.fillStyle = S.lin(c, F, y1, L.floor); c.fillRect(x0, F, x1 - x0, y1 - F); for (x = Math.floor(x0 / 34) * 34, i = 0; x < x1; x += 34, i++) { S.tuft(c, x, F + 3, 0.8, '#3f8f3f'); if (i % 3 === 0) S.flower(c, x + 12, F + 24, 0.8, ['#fff', '#ffd1e6', '#ffe27a'][i % 9 / 3]); }
      return;
    }
    wall(c, x0, x1, y0, L); floorOf(c, x0, x1, y1, L, id === 'bath');
    S.glow(c, 180, 250, 330, '255,250,220', 0.35);
    if (title) { frame(c, 44, F - 226, 0.8, '👵', '#8fc7a0'); frame(c, 322, F - 236, 0.8, '🧔', '#f2b8a0'); }
    else { windowPane(c, 165, 186, 0.95); frame(c, 300, 180, 0.72, '👵', '#8fc7a0'); }
    // the rest of the room, on wide screens
    var more = { living: [['📚', '🧸', '🕯️'], ['🎁', '🌍', '📚'], '🧔', '🤠'], kitchen: [['🍯', '🍵', '🫙'], ['☕', '🍲', '🍳'], '👩‍🍳', '👩‍🦰'], bath: [['🧼', '🪥', '🦆'], ['🧻', '🧴', '🧼'], '🧑', '👩‍🦰'] }[id];
    if (x0 < -200) { shelfOf(c, -120, 330, more[0]); frame(c, -120, 170, 1, more[2], '#a9c7ef'); if (x0 < -330) windowPane(c, -290, 200, 1); T.draw(c, id === 'living' ? '💺' : '🪑', -150, F - 62, 130); if (id === 'living') T.draw(c, '🐕', -260, F - 34, 64); }
    if (x1 > 560) { shelfOf(c, 480, 300, more[1].filter(T.has)); frame(c, 480, 160, 1, more[3], '#ffcf8a'); if (x1 > 690) windowPane(c, 650, 200, 1); T.draw(c, '🌵', 620, F - 45, 96); T.draw(c, '🧺', 480, F - 36, 82); }
  }
  function horizon() { var b = document.querySelector('.track').getBoundingClientRect(); return b.height ? Math.round(b.bottom - 26) : 420; }
  // Title: Grandpa has lost his teeth, and somebody throws them back.
  function live(c, w, h, t, scene) {
    if (scene === 'play') { if (room === 'garden') for (var q = 0; q < 2; q++) S.cloud(c, (t * (8 + q * 5) + q * 260) % (w + 200) - 100, h * (0.16 + q * 0.09), 0.7 + q * 0.3); return; }
    var y = horizon() + 12, k = Math.min(1.15, w / 390), u = t % 3.4, a = w / 2 - 128 * k, b = w / 2 + 118 * k, big = 128 * k, fly = Math.min(1, Math.max(0, (u - 0.7) / 1.3)), home = u > 2;
    S.oval(c, a, y, 34, 7, 'rgba(60,30,20,.2)'); S.oval(c, b, y, 34, 7, 'rgba(60,30,20,.2)');
    T.person(c, '🧒', a, y, big, { arms: u > 0.6 && u < 1.1 ? 'up' : undefined, rot: u < 0.7 ? -0.12 * Math.sin(u * 4.5) : 0 });
    T.person(c, '👴', b, y - (home ? Math.abs(Math.sin((u - 2) * 9)) * 9 : 0), big, { mood: home ? undefined : 'shock', arms: 'up' });
    if (!home) { var x = a + 20 + (b - a - 26) * fly, yy = y - 92 * k - Math.sin(fly * 3.1416) * 66; c.save(); c.translate(x, yy); c.rotate(fly * 12.6); T.draw(c, '🦷', 0, 0, 44 * k); c.restore(); if (fly > 0 && fly < 1) for (var i = 1; i < 5; i++) { var g = Math.max(0, fly - i * 0.05); c.globalAlpha = 0.5 - i * 0.1; S.disc(c, a + 20 + (b - a - 26) * g, y - 92 * k - Math.sin(g * 3.1416) * 66, 7 - i, '#fff'); } c.globalAlpha = 1; }
    else T.draw(c, '⭐', b + 40 * k, y - 116 * k - (u - 2) * 14, 30);
  }
  var scene = S.mount({ still: still, live: live, follow: true });
  root.Art = { room: function (id) { room = id; scene.redraw(); } };
})(window);
