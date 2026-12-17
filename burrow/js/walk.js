/* Burrow: walk inside your bunker.
 * A side-on view of every room you have dug, drawn from the real state of the run:
 * shelves fill with your food, tanks show the water level, the crew stand where they work,
 * pets and things you picked up along the way are there too. Hold ◀ ▶, drag, or tap a room.
 * Also draws the crew portraits used everywhere in the game (Look.svg). */
(function (root) {
  'use strict';

  // ---------- looks and portraits ----------
  var SKIN = ['#f1d0b2', '#dfae86', '#c28a5f', '#8f5d3d', '#5e3b25'];
  var HAIR = ['#2a1d14', '#5a3a22', '#9a6430', '#d6b26a', '#1b1b1b', '#7a3b1f'];
  var GREY = ['#b9b5ae', '#d8d5cf', '#8f8c86'];
  var SHIRT = ['#5b6b4e', '#3f5a73', '#7a4b3a', '#62625e', '#8a7a4f', '#4d4060', '#2f4f4f', '#8b5a2b'];
  var STYLES = ['short', 'long', 'bun', 'curly', 'crop', 'bald'];
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function lookOf(m) {
    if (m.look) return m.look;
    var h = hash(m.name || '?');
    var age = m.age || 'adult';
    var style = STYLES[h % STYLES.length];
    if (age === 'kid' && style === 'bald') style = 'short';
    return { skin: SKIN[(h >>> 3) % SKIN.length], hair: age === 'elder' ? GREY[(h >>> 6) % GREY.length] : HAIR[(h >>> 6) % HAIR.length],
      style: style, shirt: SHIRT[(h >>> 9) % SHIRT.length], beard: age !== 'kid' && age !== 'teen' && (h >>> 12) % 4 === 0 };
  }
  function shade(hex, f) {
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    var c = function (v) { return Math.max(0, Math.min(255, Math.round(v * f))); };
    return 'rgb(' + c(r) + ',' + c(g) + ',' + c(b) + ')';
  }
  // A small head-and-shoulders portrait as SVG markup.
  function svg(m, size) {
    var L = lookOf(m), kid = m.age === 'kid', s = size || 48, hair = L.hair, sk = L.skin;
    var head = kid ? 'cx="32" cy="30" rx="11" ry="12"' : 'cx="32" cy="27" rx="11.5" ry="13.5"';
    var hy = kid ? 30 : 27;
    var hairBack = '', hairTop = '';
    if (L.style === 'long') hairBack = '<path d="M19 ' + (hy - 2) + ' Q18 ' + (hy + 20) + ' 22 ' + (hy + 22) + ' L42 ' + (hy + 22) + ' Q46 ' + (hy + 20) + ' 45 ' + (hy - 2) + ' Z" fill="' + hair + '"/>';
    if (L.style === 'bun') hairBack = '<circle cx="32" cy="' + (hy - 15) + '" r="6" fill="' + hair + '"/>';
    if (L.style !== 'bald') {
      var top = L.style === 'curly' ? '<path d="M19 ' + hy + ' Q17 ' + (hy - 16) + ' 32 ' + (hy - 16) + ' Q47 ' + (hy - 16) + ' 45 ' + hy + ' Q43 ' + (hy - 8) + ' 38 ' + (hy - 9) + ' Q32 ' + (hy - 6) + ' 26 ' + (hy - 9) + ' Q21 ' + (hy - 8) + ' 19 ' + hy + ' Z" fill="' + hair + '"/>'
        : L.style === 'crop' ? '<path d="M21 ' + (hy - 4) + ' Q22 ' + (hy - 14) + ' 32 ' + (hy - 14) + ' Q42 ' + (hy - 14) + ' 43 ' + (hy - 4) + ' Q38 ' + (hy - 10) + ' 32 ' + (hy - 10) + ' Q26 ' + (hy - 10) + ' 21 ' + (hy - 4) + ' Z" fill="' + hair + '"/>'
        : '<path d="M20 ' + (hy + 1) + ' Q19 ' + (hy - 15) + ' 32 ' + (hy - 15) + ' Q45 ' + (hy - 15) + ' 44 ' + (hy + 1) + ' Q42 ' + (hy - 7) + ' 34 ' + (hy - 8) + ' Q26 ' + (hy - 9) + ' 20 ' + (hy + 1) + ' Z" fill="' + hair + '"/>';
      hairTop = top;
    }
    var beard = L.beard ? '<path d="M22 ' + (hy + 4) + ' Q24 ' + (hy + 16) + ' 32 ' + (hy + 16) + ' Q40 ' + (hy + 16) + ' 42 ' + (hy + 4) + ' Q38 ' + (hy + 9) + ' 32 ' + (hy + 9) + ' Q26 ' + (hy + 9) + ' 22 ' + (hy + 4) + ' Z" fill="' + hair + '"/>' : '';
    var lines = m.age === 'elder' ? '<path d="M25 ' + (hy - 6) + ' h5 M34 ' + (hy - 6) + ' h5" stroke="' + shade(sk, 0.7) + '" stroke-width="0.8"/>' : '';
    return '<svg class="portrait" width="' + s + '" height="' + s + '" viewBox="0 0 64 64" aria-hidden="true">' +
      '<rect width="64" height="64" rx="12" fill="#3a3d36"/>' +
      '<rect width="64" height="64" rx="12" fill="url(#pg)" opacity=".0"/>' +
      hairBack +
      '<path d="M' + (kid ? 14 : 10) + ' 64 Q' + (kid ? 15 : 11) + ' ' + (kid ? 46 : 44) + ' 32 ' + (kid ? 45 : 43) + ' Q' + (kid ? 49 : 53) + ' ' + (kid ? 46 : 44) + ' ' + (kid ? 50 : 54) + ' 64 Z" fill="' + L.shirt + '"/>' +
      '<rect x="28" y="' + (kid ? 38 : 36) + '" width="8" height="8" fill="' + shade(sk, 0.85) + '"/>' +
      '<ellipse ' + head + ' fill="' + sk + '"/>' +
      '<ellipse cx="' + (kid ? 21 : 20.5) + '" cy="' + (hy + 1) + '" rx="2" ry="3" fill="' + shade(sk, 0.9) + '"/><ellipse cx="' + (kid ? 43 : 43.5) + '" cy="' + (hy + 1) + '" rx="2" ry="3" fill="' + shade(sk, 0.9) + '"/>' +
      hairTop + beard + lines +
      '<circle cx="27.5" cy="' + (hy + 1) + '" r="1.3" fill="#1d1a17"/><circle cx="36.5" cy="' + (hy + 1) + '" r="1.3" fill="#1d1a17"/>' +
      '<path d="M29 ' + (hy + 7) + ' Q32 ' + (hy + 9) + ' 35 ' + (hy + 7) + '" stroke="' + shade(sk, 0.6) + '" stroke-width="1.2" fill="none"/>' +
      '</svg>';
  }

  // ---------- the walk ----------
  var RW = 300, H = 220, FLOOR = 192, CEIL = 26, WALL = 14;
  var NAMES = { hatch: 'Entrance', empty: 'Unfinished space' };
  var W = {};

  function roomsOf(st) {
    var list = [];
    st.cells.forEach(function (c, i) {
      if (!c.open) return;
      list.push({ i: i, room: c.room || 'empty', broken: c.broken });
    });
    list.forEach(function (r, k) { r.x = k * (RW + WALL); });
    return list;
  }
  var ROOM_OF_JOB = { grow: 'garden', cook: 'pantry', fix: 'workshop', heal: 'infirmary', teach: 'library', learn: 'library', host: 'common', rest: 'bunks', forage: 'hatch', build: 'hatch' };
  function placePeople(st, rooms) {
    var by = {};
    var find = function (id) { for (var k = 0; k < rooms.length; k++) if (rooms[k].room === id) return k; return -1; };
    st.crew.forEach(function (m, n) {
      if (n === 0) return;
      var want = st.phase === 'after' ? ROOM_OF_JOB[m.job] : ['common', 'bunks', 'pantry', 'workshop'][n % 4];
      var k = find(want);
      if (k < 0 && want === 'fix') k = find('gen');
      if (k < 0) k = find('common');
      if (k < 0) k = find('bunks');
      if (k < 0) k = Math.min(rooms.length - 1, n % rooms.length);
      (by[k] = by[k] || []).push(m);
    });
    return by;
  }

  function open(st, opts) {
    close();
    W.st = st; W.opts = opts || {};
    W.rooms = roomsOf(st);
    W.people = placePeople(st, W.rooms);
    W.x = 60; W.vx = 0; W.dir = 1; W.target = null; W.t = 0; W.step = 0;
    W.canvas = opts.canvas; W.ctx = W.canvas.getContext('2d');
    W.caption = opts.caption; W.map = opts.map;
    W.decor = st.decor || [];
    if (st.piano && W.decor.indexOf('piano') < 0) W.decor = W.decor.concat(['piano']);
    buildMap();
    resize();
    W.onResize = function () { resize(); };
    window.addEventListener('resize', W.onResize);
    W.keys = {};
    W.onKey = function (e) { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { W.keys[e.key] = e.type === 'keydown'; e.preventDefault(); } };
    window.addEventListener('keydown', W.onKey); window.addEventListener('keyup', W.onKey);
    // tap or drag on the picture walks there
    var down = null;
    W.canvas.onpointerdown = function (e) { down = e.clientX; W.canvas.setPointerCapture(e.pointerId); walkTo(e); };
    W.canvas.onpointermove = function (e) { if (down !== null) walkTo(e); };
    W.canvas.onpointerup = function () { down = null; };
    W.last = performance.now();
    W.raf = requestAnimationFrame(loop);
    describe(true);
  }
  function walkTo(e) {
    var r = W.canvas.getBoundingClientRect(), sx = (e.clientX - r.left) / r.width * W.vw;
    W.target = Math.max(30, Math.min(maxX(), W.cam + sx));
  }
  function hold(dir, on) { W.hold = on ? dir : 0; if (on) W.target = null; }
  function close() {
    if (W.raf) cancelAnimationFrame(W.raf);
    W.raf = 0;
    if (W.onResize) window.removeEventListener('resize', W.onResize);
    if (W.onKey) { window.removeEventListener('keydown', W.onKey); window.removeEventListener('keyup', W.onKey); }
  }
  function maxX() { return W.rooms.length * (RW + WALL) - WALL - 30; }
  function resize() {
    var c = W.canvas, dpr = Math.min(2, window.devicePixelRatio || 1), w = c.clientWidth || 360, h = c.clientHeight || 240;
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    W.scale = c.height / H; W.vw = c.width / W.scale; W.dpr = dpr;
  }
  function buildMap() {
    if (!W.map) return;
    W.map.innerHTML = '';
    W.rooms.forEach(function (r, k) {
      var R = W.opts.rooms[r.room];
      var b = document.createElement('button');
      b.textContent = r.room === 'hatch' ? '🪜' : r.room === 'empty' ? '⬚' : R.icon;
      b.title = roomName(r);
      b.onclick = function () { W.target = r.x + RW / 2; };
      W.map.appendChild(b);
    });
  }
  function roomName(r) { return NAMES[r.room] || W.opts.rooms[r.room].name; }
  function current() {
    var k = Math.floor(W.x / (RW + WALL));
    return Math.max(0, Math.min(W.rooms.length - 1, k));
  }
  function loop(now) {
    var dt = Math.min(0.05, (now - W.last) / 1000); W.last = now; W.t += dt;
    var want = 0;
    if (W.hold) want = W.hold;
    else if (W.keys.ArrowLeft) want = -1;
    else if (W.keys.ArrowRight) want = 1;
    else if (W.target !== null) { var d = W.target - W.x; if (Math.abs(d) < 4) W.target = null; else want = d > 0 ? 1 : -1; }
    W.vx = want * 150;
    if (want) { W.dir = want; W.step += dt * 9; }
    W.x = Math.max(30, Math.min(maxX(), W.x + W.vx * dt));
    W.cam = Math.max(0, Math.min(Math.max(0, maxX() + 30 - W.vw), W.x - W.vw / 2));
    draw();
    var k = current();
    if (k !== W.room) { W.room = k; describe(); }
    W.raf = requestAnimationFrame(loop);
  }

  // ---------- what you see in each room ----------
  function describe() {
    if (!W.caption) return;
    var r = W.rooms[current()], st = W.st, n = st.crew.length, lines = [], R = W.opts.rooms[r.room];
    var mo = function (u) { return (u * 3 / Math.max(1, n)).toFixed(1) + ' months for ' + n; };
    switch (r.room) {
      case 'hatch': lines.push(st.phase === 'after' && W.opts.up ? 'The hatch is open. Daylight comes down the ladder.' : st.phase === 'prep' ? 'Steel hatch, ladder and coat hooks. Outside, the world carries on as normal.' : 'The hatch is bolted shut.'); break;
      case 'empty': lines.push('Bare dug-out space. Build something here during prep.'); break;
      case 'pantry': lines.push(st.food + ' units of food on the shelves: about ' + mo(st.food) + '.', 'Room for ' + W.opts.foodCap + ' units.'); break;
      case 'tank': lines.push(st.water + ' units of water stored: about ' + mo(st.water) + '.', 'Tank capacity ' + W.opts.waterCap + ' units.'); break;
      case 'gen': lines.push(st.fuel + ' jerrycans of diesel by the wall.', st.fuel > 0 ? 'The generator hums.' : 'The generator is silent. No fuel.'); break;
      case 'garden': lines.push(st.seeds + ' tins of seeds.', st.grown ? st.grown + ' units of food grown so far.' : 'Trays wait for seedlings.'); break;
      case 'infirmary': lines.push(st.meds + ' medicine kits in the cabinet.'); break;
      case 'workshop': lines.push(st.parts + ' boxes of spare parts and tools.'); break;
      case 'bunks': lines.push(n + ' people, ' + W.opts.beds + ' beds.' + (n > W.opts.beds ? ' Some sleep on the floor.' : '')); break;
      default: if (R) lines.push(R.desc);
    }
    if (r.broken) lines.unshift('⚠️ Broken. Needs repair.');
    var ppl = (W.people[current()] || []).map(function (m) { return m.name; });
    if (current() === 0 && !ppl.length) ppl = [];
    if (ppl.length) lines.push('Here: ' + ppl.join(', ') + '.');
    var extra = decorHere(r.room).map(function (d) { return DECOR_TEXT[d]; }).filter(Boolean);
    if (extra.length) lines.push(extra.join(' '));
    W.caption.innerHTML = '<b>' + esc(roomName(r)) + '</b><span>' + lines.map(esc).join('<br>') + '</span>';
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var DECOR_PLACE = { piano: 'common', guitar: 'common', mural: 'common', bunting: 'common', board: 'common', dog: 'common', cat: 'pantry', bird: 'nook', sunset: 'nook', photos: 'bunks', chart: 'pantry', book: 'library' };
  var DECOR_TEXT = { piano: 'The old piano, squeezed against the wall.', guitar: 'A guitar leans in the corner.', mural: 'A painted meadow runs along the wall.', bunting: 'Birthday bunting still hangs up.',
    board: 'The crew vote board.', dog: 'The dog sleeps on a blanket.', cat: 'The cat guards the pantry.', bird: 'A small bird in a cage.', sunset: 'A painted sunset hangs here.',
    photos: 'A wall of photos from home.', chart: 'The chore chart.', book: 'A handwritten book of stories.' };
  function decorHere(room) {
    return W.decor.filter(function (d) {
      var p = DECOR_PLACE[d];
      if (p === room) return true;
      // no such room: show it in the first room we have
      if (!W.rooms.some(function (r) { return r.room === p; }) && room === 'hatch') return true;
      return false;
    });
  }

  // ---------- drawing ----------
  function draw() {
    var c = W.ctx, s = W.scale;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#16130f'; c.fillRect(0, 0, W.canvas.width, W.canvas.height);
    c.setTransform(s, 0, 0, s, -W.cam * s, 0);
    // soil above and below
    var g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#3b2f24'); g.addColorStop(1, '#2a2119');
    c.fillStyle = g; c.fillRect(W.cam - 20, 0, W.vw + 40, H);
    W.rooms.forEach(function (r, k) {
      if (r.x + RW < W.cam - 20 || r.x > W.cam + W.vw + 20) return;
      drawRoom(c, r, k);
    });
    drawPlayer(c);
  }
  function rect(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y, w, h); }
  function drawRoom(c, r, k) {
    var x = r.x, st = W.st;
    // concrete shell
    var wall = c.createLinearGradient(0, CEIL, 0, FLOOR);
    wall.addColorStop(0, '#77746c'); wall.addColorStop(1, '#5d5a53');
    if (r.room === 'cooler') { wall = c.createLinearGradient(0, CEIL, 0, FLOOR); wall.addColorStop(0, '#6f7378'); wall.addColorStop(1, '#565a5f'); }
    if (r.room === 'empty') { wall = '#4d4036'; }
    rect(c, x, CEIL, RW, FLOOR - CEIL, wall);
    // formwork lines in the concrete
    c.strokeStyle = 'rgba(0,0,0,.08)'; c.lineWidth = 1;
    for (var yy = CEIL + 30; yy < FLOOR; yy += 34) { c.beginPath(); c.moveTo(x, yy); c.lineTo(x + RW, yy); c.stroke(); }
    if (st.cells[r.i] && W.opts.wall) { c.fillStyle = W.opts.wall; c.globalAlpha = 0.16; c.fillRect(x, CEIL, RW, FLOOR - CEIL - 40); c.globalAlpha = 1; }
    rect(c, x, FLOOR, RW, 12, '#4a463f'); rect(c, x, FLOOR, RW, 2, '#2f2c27');
    rect(c, x, CEIL - 10, RW, 10, '#4a463f');
    rect(c, x, FLOOR - 40, RW, 2, 'rgba(0,0,0,.12)');
    // wall between rooms with a doorway
    if (k > 0) {
      rect(c, x - WALL, CEIL - 10, WALL, FLOOR - CEIL + 22, '#3e3b35');
      rect(c, x - WALL, CEIL + 60, WALL, FLOOR - CEIL - 60, '#2a2722');
      rect(c, x - WALL - 2, CEIL + 56, WALL + 4, 6, '#55514a');
    }
    ROOMS_DRAW[r.room] ? ROOMS_DRAW[r.room](c, x, st, r) : null;
    decorHere(r.room).forEach(function (d) { DECOR_DRAW[d] && DECOR_DRAW[d](c, x, st); });
    var ppl = W.people[k] || [];
    ppl.forEach(function (m, n) { person(c, x + 70 + n * 52 + (n % 2) * 10, FLOOR, m, poseFor(m, r.room), Math.sin(W.t * 2 + n) * 0.6); });
    // lamp and light
    var lit = r.room !== 'empty' && (st.phase === 'prep' || st.fuel > 0 || (st.built && st.built.windmill) || r.room === 'stove');
    lamp(c, x + RW / 2, lit);
    if (lit) {
      var rg = c.createRadialGradient(x + RW / 2, CEIL + 10, 10, x + RW / 2, FLOOR, RW * 0.8);
      rg.addColorStop(0, 'rgba(255,220,160,.16)'); rg.addColorStop(1, 'rgba(255,220,160,0)');
      c.fillStyle = rg; c.fillRect(x, CEIL, RW, FLOOR - CEIL);
    } else { c.fillStyle = 'rgba(10,10,20,.45)'; c.fillRect(x, CEIL, RW, FLOOR - CEIL); }
    // vignette at the room edges
    var vg = c.createLinearGradient(x, 0, x + RW, 0);
    vg.addColorStop(0, 'rgba(0,0,0,.25)'); vg.addColorStop(0.15, 'rgba(0,0,0,0)'); vg.addColorStop(0.85, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.25)');
    c.fillStyle = vg; c.fillRect(x, CEIL, RW, FLOOR - CEIL);
    if (r.broken) cracks(c, x);
    // name plate
    c.font = '600 9px ui-monospace, Menlo, Consolas, monospace';
    var label = roomName(r).toUpperCase(), tw = c.measureText(label).width + 10;
    rect(c, x + 8, CEIL + 4, tw, 13, r.broken ? '#8a2f22' : '#2c2a25');
    c.fillStyle = r.broken ? '#ffd9cf' : '#e8dcc0'; c.fillText(label, x + 13, CEIL + 13.5);
  }
  function lamp(c, x, on) {
    rect(c, x - 1, CEIL, 2, 8, '#2b2926');
    c.fillStyle = '#3b3833'; c.beginPath(); c.moveTo(x - 12, CEIL + 14); c.lineTo(x + 12, CEIL + 14); c.lineTo(x + 7, CEIL + 7); c.lineTo(x - 7, CEIL + 7); c.fill();
    c.fillStyle = on ? '#ffe3a8' : '#6b675f'; c.beginPath(); c.arc(x, CEIL + 15, 3.5, 0, Math.PI); c.fill();
  }
  function cracks(c, x) {
    c.strokeStyle = 'rgba(20,10,5,.7)'; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(x + 180, CEIL); c.lineTo(x + 170, CEIL + 30); c.lineTo(x + 186, CEIL + 52); c.lineTo(x + 176, CEIL + 80); c.stroke();
    c.beginPath(); c.moveTo(x + 40, FLOOR); c.lineTo(x + 52, FLOOR - 25); c.lineTo(x + 46, FLOOR - 42); c.stroke();
    rect(c, x + RW - 60, FLOOR - 16, 44, 16, '#d4a017');
    c.fillStyle = '#1b1b1b'; for (var i = 0; i < 5; i++) { c.beginPath(); c.moveTo(x + RW - 60 + i * 10, FLOOR); c.lineTo(x + RW - 54 + i * 10, FLOOR - 16); c.lineTo(x + RW - 50 + i * 10, FLOOR - 16); c.lineTo(x + RW - 56 + i * 10, FLOOR); c.fill(); }
  }
  function shelf(c, x, y, w) { rect(c, x, y, w, 3, '#6b4f36'); rect(c, x, y + 3, w, 1, '#3e2c1e'); }
  function frame(c, x, y, w, h) { rect(c, x, y, 3, h, '#4b4f53'); rect(c, x + w - 3, y, 3, h, '#4b4f53'); }

  var ROOMS_DRAW = {
    hatch: function (c, x, st) {
      var up = W.opts.up;
      // shaft with daylight
      rect(c, x + 120, CEIL - 10, 60, 10, up ? '#cfe6f5' : '#2b2926');
      if (up) { var lg = c.createLinearGradient(0, CEIL, 0, FLOOR); lg.addColorStop(0, 'rgba(220,240,255,.45)'); lg.addColorStop(1, 'rgba(220,240,255,0)'); c.fillStyle = lg; c.beginPath(); c.moveTo(x + 120, CEIL); c.lineTo(x + 180, CEIL); c.lineTo(x + 215, FLOOR); c.lineTo(x + 85, FLOOR); c.fill(); }
      else { rect(c, x + 116, CEIL - 2, 68, 6, '#5d6064'); rect(c, x + 145, CEIL + 4, 10, 4, '#3a3c3f'); }
      // ladder
      rect(c, x + 132, CEIL, 4, FLOOR - CEIL, '#8a8d90'); rect(c, x + 164, CEIL, 4, FLOOR - CEIL, '#8a8d90');
      for (var y = CEIL + 12; y < FLOOR; y += 16) rect(c, x + 136, y, 28, 3, '#9a9da0');
      // coats and boots
      rect(c, x + 30, CEIL + 40, 60, 3, '#3e3a33');
      ['#5b6b4e', '#7a4b3a', '#3f5a73'].forEach(function (col, i) { c.fillStyle = col; c.beginPath(); c.moveTo(x + 36 + i * 18, CEIL + 43); c.lineTo(x + 28 + i * 18, CEIL + 95); c.lineTo(x + 48 + i * 18, CEIL + 95); c.closePath(); c.fill(); });
      rect(c, x + 34, FLOOR - 10, 14, 10, '#2a2420'); rect(c, x + 52, FLOOR - 10, 14, 10, '#2a2420');
      // emergency kit and a fire extinguisher
      rect(c, x + 220, FLOOR - 50, 16, 40, '#b3261e'); rect(c, x + 224, FLOOR - 58, 8, 8, '#2b2926');
      rect(c, x + 244, FLOOR - 28, 40, 28, '#556b2f'); rect(c, x + 260, FLOOR - 32, 8, 4, '#333');
    },
    empty: function (c, x) {
      c.fillStyle = '#3a2f26';
      for (var i = 0; i < 9; i++) { c.beginPath(); c.arc(x + 20 + i * 33, FLOOR - 2, 10 + (i % 3) * 4, Math.PI, 0); c.fill(); }
      rect(c, x + 200, FLOOR - 70, 4, 70, '#7a5b3a'); rect(c, x + 186, FLOOR - 72, 30, 6, '#6b6b6b');
    },
    pantry: function (c, x, st) {
      var cap = W.opts.foodCap || 1, fill = Math.max(0, Math.min(1, st.food / cap));
      var slots = 3 * 26, n = Math.round(slots * fill), drawn = 0;
      for (var row = 0; row < 3; row++) {
        var y = CEIL + 48 + row * 40;
        shelf(c, x + 20, y + 30, 200);
        for (var i = 0; i < 26; i++) {
          if (drawn >= n) break;
          var cx = x + 24 + i * 7.5, kind = (i + row) % 5;
          if (kind < 3) { rect(c, cx, y + 16, 6, 14, ['#b8bcc0', '#c9a227', '#9a3b2e'][kind]); rect(c, cx, y + 20, 6, 5, kind === 1 ? '#7a5c12' : '#e8e2d0'); }
          else { rect(c, cx, y + 12, 6, 18, kind === 3 ? '#d9c9a3' : '#c78a3a'); rect(c, cx + 1, y + 10, 4, 3, '#555'); }
          drawn++;
        }
      }
      frame(c, x + 18, CEIL + 50, 204, 128);
      // sacks
      var sacks = Math.min(3, Math.floor(st.food / 8));
      for (var s2 = 0; s2 < sacks; s2++) { c.fillStyle = '#c8b48a'; c.beginPath(); c.ellipse(x + 245 + s2 * 18, FLOOR - 16, 12, 17, 0, 0, Math.PI * 2); c.fill(); rect(c, x + 240 + s2 * 18, FLOOR - 33, 10, 4, '#8a7a5a'); }
      if (st.food === 0) { c.fillStyle = 'rgba(255,240,220,.7)'; c.font = '10px ui-monospace, monospace'; c.fillText('EMPTY', x + 100, CEIL + 120); }
    },
    tank: function (c, x, st) {
      var cap = W.opts.waterCap || 1, f = Math.max(0, Math.min(1, st.water / cap));
      [0, 1].forEach(function (t) {
        var tx = x + 30 + t * 120, ty = CEIL + 40, tw = 90, th = FLOOR - ty - 6;
        rect(c, tx, ty, tw, th, '#3d5566');
        var lvl = th * f;
        var wg = c.createLinearGradient(0, ty + th - lvl, 0, ty + th);
        wg.addColorStop(0, '#5fa8d3'); wg.addColorStop(1, '#2f6f96');
        c.fillStyle = wg; c.fillRect(tx + 4, ty + th - lvl, tw - 8, lvl);
        rect(c, tx + 4, ty + th - lvl, tw - 8, 2 + Math.sin(W.t * 2 + t) * 0.6, '#9fd3f0');
        c.strokeStyle = '#25343d'; c.lineWidth = 3; c.strokeRect(tx, ty, tw, th);
        for (var b = ty + 25; b < ty + th; b += 30) rect(c, tx, b, tw, 2, '#25343d');
      });
      rect(c, x + 260, CEIL + 10, 6, FLOOR - CEIL - 10, '#6e7377'); rect(c, x + 120, CEIL + 30, 146, 6, '#6e7377');
      c.fillStyle = '#ddd'; c.beginPath(); c.arc(x + 263, CEIL + 70, 9, 0, 7); c.fill();
      c.strokeStyle = '#b3261e'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + 263, CEIL + 70); c.lineTo(x + 263 + Math.cos(Math.PI * (1 + f)) * 7, CEIL + 70 + Math.sin(Math.PI * (1 + f)) * 7); c.stroke();
    },
    gen: function (c, x, st, r) {
      var on = st.fuel > 0 && !r.broken, jig = on ? Math.sin(W.t * 40) * 0.5 : 0;
      rect(c, x + 60, FLOOR - 70 + jig, 130, 70, '#c9a227'); rect(c, x + 60, FLOOR - 70 + jig, 130, 8, '#8f7418');
      rect(c, x + 75, FLOOR - 55 + jig, 50, 35, '#2b2926'); for (var i = 0; i < 6; i++) rect(c, x + 78, FLOOR - 52 + i * 5 + jig, 44, 2, '#55514a');
      rect(c, x + 140, FLOOR - 52 + jig, 36, 22, '#3a3c3f');
      c.fillStyle = on ? (Math.sin(W.t * 6) > 0 ? '#6cff6c' : '#2f7f2f') : '#5a1f1f'; c.beginPath(); c.arc(x + 150, FLOOR - 41, 3, 0, 7); c.fill();
      rect(c, x + 170, CEIL, 8, FLOOR - CEIL - 70, '#5d6064');
      if (on) { c.fillStyle = 'rgba(200,200,200,.15)'; c.beginPath(); c.arc(x + 174, CEIL + 4 - (W.t * 20 % 20), 8, 0, 7); c.fill(); }
      var cans = Math.min(14, st.fuel);
      for (var k = 0; k < cans; k++) { var cx = x + 205 + (k % 5) * 17, cy = FLOOR - 22 - Math.floor(k / 5) * 22; rect(c, cx, cy, 14, 22, k % 2 ? '#2f5d2f' : '#b3261e'); rect(c, cx + 3, cy - 3, 5, 3, '#222'); }
    },
    garden: function (c, x, st, r) {
      var grow = Math.min(1, ((st.grown || 0) + (st.sown ? 6 : 0)) / 30);
      [0, 1].forEach(function (row) {
        var y = CEIL + 70 + row * 58;
        rect(c, x + 20, y - 40, 260, 4, '#2b2926');
        c.fillStyle = r.broken ? '#555' : 'rgba(230,140,255,.85)'; c.fillRect(x + 30, y - 36, 240, 3);
        if (!r.broken) { var lg = c.createLinearGradient(0, y - 34, 0, y); lg.addColorStop(0, 'rgba(220,130,255,.18)'); lg.addColorStop(1, 'rgba(220,130,255,0)'); c.fillStyle = lg; c.fillRect(x + 30, y - 34, 240, 34); }
        rect(c, x + 24, y, 252, 10, '#5a3e2b'); rect(c, x + 24, y + 10, 252, 3, '#3e2c1e');
        for (var i = 0; i < 14; i++) {
          var px = x + 34 + i * 17.5, h = 4 + 22 * grow * (0.7 + 0.3 * Math.sin(i * 1.7 + row));
          if (st.seeds === 0 && !st.sown && !(st.grown > 0)) continue;
          c.strokeStyle = '#3f7d34'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(px, y); c.lineTo(px, y - h); c.stroke();
          c.fillStyle = '#58a845'; c.beginPath(); c.ellipse(px - 4, y - h * 0.6, 4, 2, -0.5, 0, 7); c.fill(); c.beginPath(); c.ellipse(px + 4, y - h * 0.8, 4, 2, 0.5, 0, 7); c.fill();
          if (grow > 0.6 && i % 3 === 0) { c.fillStyle = '#d8402f'; c.beginPath(); c.arc(px + 2, y - h * 0.5, 2.2, 0, 7); c.fill(); }
        }
      });
    },
    bunks: function (c, x, st) {
      for (var b = 0; b < 2; b++) {
        var bx = x + 20 + b * 140;
        rect(c, bx, CEIL + 40, 4, FLOOR - CEIL - 40, '#4b4f53'); rect(c, bx + 116, CEIL + 40, 4, FLOOR - CEIL - 40, '#4b4f53');
        for (var lv = 0; lv < 3; lv++) {
          var y = CEIL + 62 + lv * 44;
          rect(c, bx, y, 120, 6, '#4b4f53'); rect(c, bx + 4, y - 7, 112, 7, ['#6b7d5c', '#7a6a55', '#5c6b7a'][(lv + b) % 3]);
          rect(c, bx + 6, y - 11, 20, 5, '#e8e2d0');
        }
      }
      var sleepers = W.st.crew.filter(function (m) { return st.phase === 'after' && m.job === 'rest'; }).length;
      for (var s2 = 0; s2 < Math.min(6, sleepers); s2++) { var b2 = s2 % 2, lv2 = Math.floor(s2 / 2); c.fillStyle = '#8a7a64'; c.beginPath(); c.ellipse(x + 80 + b2 * 140, CEIL + 52 + lv2 * 44, 34, 6, 0, 0, 7); c.fill(); }
    },
    infirmary: function (c, x, st) {
      rect(c, x + 40, FLOOR - 40, 120, 8, '#d8d8d8'); rect(c, x + 44, FLOOR - 32, 4, 32, '#9a9da0'); rect(c, x + 150, FLOOR - 32, 4, 32, '#9a9da0'); rect(c, x + 46, FLOOR - 48, 30, 8, '#ffffff');
      rect(c, x + 170, CEIL + 60, 3, FLOOR - CEIL - 60, '#9a9da0'); rect(c, x + 162, CEIL + 60, 18, 3, '#9a9da0'); rect(c, x + 166, CEIL + 64, 10, 18, 'rgba(200,230,255,.8)');
      rect(c, x + 200, CEIL + 40, 80, 110, '#e8e8e8'); rect(c, x + 200, CEIL + 40, 80, 4, '#c8c8c8');
      rect(c, x + 233, CEIL + 52, 14, 4, '#c0392b'); rect(c, x + 238, CEIL + 47, 4, 14, '#c0392b');
      for (var i = 0; i < Math.min(9, st.meds); i++) rect(c, x + 208 + (i % 3) * 24, CEIL + 75 + Math.floor(i / 3) * 24, 18, 14, i % 2 ? '#c0392b' : '#ffffff');
    },
    workshop: function (c, x, st) {
      rect(c, x + 30, CEIL + 40, 160, 80, '#9c7b55');
      for (var i = 0; i < 10; i++) for (var j = 0; j < 5; j++) { c.fillStyle = '#6b5236'; c.beginPath(); c.arc(x + 40 + i * 15, CEIL + 50 + j * 15, 1, 0, 7); c.fill(); }
      rect(c, x + 50, CEIL + 55, 4, 40, '#555'); rect(c, x + 44, CEIL + 52, 16, 6, '#b3261e');
      rect(c, x + 80, CEIL + 60, 30, 5, '#777'); rect(c, x + 120, CEIL + 50, 4, 45, '#c9a227'); rect(c, x + 150, CEIL + 55, 20, 20, '#3f5a73');
      rect(c, x + 20, FLOOR - 50, 200, 8, '#6b4f36'); rect(c, x + 26, FLOOR - 42, 6, 42, '#4a3524'); rect(c, x + 208, FLOOR - 42, 6, 42, '#4a3524');
      rect(c, x + 60, FLOOR - 62, 30, 12, '#4b4f53'); rect(c, x + 130, FLOOR - 58, 40, 8, '#8a8d90');
      for (var k = 0; k < Math.min(8, st.parts); k++) rect(c, x + 232 + (k % 2) * 28, FLOOR - 18 - Math.floor(k / 2) * 18, 26, 16, '#c45a1a');
    },
    common: function (c, x) {
      rect(c, x + 30, FLOOR - 6, 240, 6, '#7a3b2e'); rect(c, x + 40, FLOOR - 6, 220, 2, '#a85a3a');
      rect(c, x + 40, FLOOR - 40, 110, 26, '#5c6b4a'); rect(c, x + 36, FLOOR - 52, 12, 46, '#4c5a3c'); rect(c, x + 142, FLOOR - 52, 12, 46, '#4c5a3c'); rect(c, x + 44, FLOOR - 58, 102, 20, '#4c5a3c');
      rect(c, x + 175, FLOOR - 30, 60, 6, '#6b4f36'); rect(c, x + 180, FLOOR - 24, 4, 24, '#4a3524'); rect(c, x + 226, FLOOR - 24, 4, 24, '#4a3524');
      rect(c, x + 188, FLOOR - 38, 14, 8, '#e8e2d0'); rect(c, x + 206, FLOOR - 36, 10, 6, '#3f5a73');
    },
    nook: function (c, x) {
      rect(c, x + 60, FLOOR - 45, 60, 30, '#7a4b3a'); rect(c, x + 52, FLOOR - 70, 16, 70, '#6a3f30'); rect(c, x + 112, FLOOR - 60, 14, 60, '#6a3f30'); rect(c, x + 58, FLOOR - 75, 56, 30, '#6a3f30');
      rect(c, x + 150, FLOOR - 110, 3, 110, '#2b2926'); c.fillStyle = '#d9b36a'; c.beginPath(); c.moveTo(x + 138, FLOOR - 110); c.lineTo(x + 166, FLOOR - 110); c.lineTo(x + 160, FLOOR - 126); c.lineTo(x + 144, FLOOR - 126); c.fill();
      var lg = c.createRadialGradient(x + 151, FLOOR - 105, 2, x + 151, FLOOR - 80, 70); lg.addColorStop(0, 'rgba(255,210,140,.3)'); lg.addColorStop(1, 'rgba(255,210,140,0)'); c.fillStyle = lg; c.fillRect(x + 80, FLOOR - 130, 140, 130);
      rect(c, x + 200, FLOOR - 26, 30, 26, '#8a5a3a'); c.fillStyle = '#3f7d34'; c.beginPath(); c.arc(x + 215, FLOOR - 38, 16, 0, 7); c.fill();
    },
    filter: function (c, x, st, r) {
      var on = st.fuel > 0 && !r.broken;
      rect(c, x + 20, CEIL + 10, 260, 22, '#8a8d90'); for (var i = 0; i < 6; i++) rect(c, x + 20 + i * 45, CEIL + 10, 3, 22, '#6e7174');
      rect(c, x + 100, CEIL + 50, 100, 110, '#9aa0a6'); rect(c, x + 110, CEIL + 60, 80, 60, '#55595e');
      c.save(); c.translate(x + 150, CEIL + 90); c.rotate(on ? W.t * 12 : 0.3);
      c.fillStyle = '#c8ccd0'; for (var b = 0; b < 4; b++) { c.rotate(Math.PI / 2); c.beginPath(); c.ellipse(0, -12, 5, 12, 0, 0, 7); c.fill(); } c.restore();
      rect(c, x + 110, CEIL + 130, 80, 22, '#e8e2d0'); c.fillStyle = '#333'; c.font = '7px ui-monospace, monospace'; c.fillText('HEPA · NBC', x + 125, CEIL + 144);
      rect(c, x + 145, CEIL + 32, 10, 18, '#8a8d90');
    },
    radio: function (c, x) {
      rect(c, x + 40, FLOOR - 50, 180, 8, '#6b4f36'); rect(c, x + 46, FLOOR - 42, 6, 42, '#4a3524'); rect(c, x + 208, FLOOR - 42, 6, 42, '#4a3524');
      rect(c, x + 70, FLOOR - 86, 90, 36, '#3a3c3f'); rect(c, x + 78, FLOOR - 80, 40, 14, '#d2b45a'); c.fillStyle = '#222'; c.beginPath(); c.arc(x + 140, FLOOR - 70, 8, 0, 7); c.fill();
      c.fillStyle = Math.sin(W.t * 3) > 0 ? '#ff5a3c' : '#5a1f1f'; c.beginPath(); c.arc(x + 154, FLOOR - 82, 2, 0, 7); c.fill();
      rect(c, x + 170, FLOOR - 66, 20, 16, '#2b2926');
      rect(c, x + 60, CEIL + 40, 140, 80, '#d9cba3'); c.strokeStyle = '#8a7a4f'; c.lineWidth = 1; for (var i = 0; i < 6; i++) { c.beginPath(); c.moveTo(x + 64, CEIL + 50 + i * 12); c.bezierCurveTo(x + 100, CEIL + 40 + i * 13, x + 150, CEIL + 60 + i * 10, x + 196, CEIL + 48 + i * 12); c.stroke(); }
      c.fillStyle = '#b3261e'; c.beginPath(); c.arc(x + 120, CEIL + 78, 3, 0, 7); c.fill();
      rect(c, x + 240, CEIL, 3, FLOOR - CEIL - 50, '#2b2926');
    },
    library: function (c, x, st) {
      for (var sh = 0; sh < 2; sh++) {
        var bx = x + 25 + sh * 135;
        rect(c, bx, CEIL + 30, 115, FLOOR - CEIL - 30, '#5a3e2b');
        for (var row = 0; row < 4; row++) {
          var y = CEIL + 40 + row * 38;
          rect(c, bx + 5, y + 30, 105, 4, '#3e2c1e');
          for (var i = 0; i < 13; i++) { var h = 22 + ((i * 7 + row * 3 + sh) % 8); rect(c, bx + 7 + i * 8, y + 30 - h, 7, h, ['#8b2e2e', '#2f4f6f', '#4f6b3a', '#c9a227', '#6b4f8a', '#d9cba3'][(i + row * 2 + sh) % 6]); }
        }
      }
    },
    shield: function (c, x) {
      rect(c, x + 70, FLOOR - 120, 110, 120, '#8a8d90'); c.strokeStyle = '#5d6064'; c.lineWidth = 1;
      for (var i = 0; i < 12; i++) { c.beginPath(); c.moveTo(x + 70 + i * 10, FLOOR - 120); c.lineTo(x + 70 + i * 10, FLOOR); c.stroke(); c.beginPath(); c.moveTo(x + 70, FLOOR - 120 + i * 10); c.lineTo(x + 180, FLOOR - 120 + i * 10); c.stroke(); }
      rect(c, x + 85, FLOOR - 60, 40, 24, '#3a3c3f'); rect(c, x + 135, FLOOR - 50, 30, 14, '#2f4f2f'); rect(c, x + 95, FLOOR - 100, 60, 20, '#2b2926');
    },
    pump: function (c, x, st, r) {
      rect(c, x + 80, FLOOR - 4, 90, 16, '#1f2a30'); var wl = (W.st.disaster === 'flood' && W.st.phase !== 'prep') ? 10 : 4; rect(c, x + 84, FLOOR + 12 - wl, 82, wl, '#3d6f8f');
      rect(c, x + 110, FLOOR - 40, 30, 36, '#3f5a73'); rect(c, x + 122, CEIL + 10, 6, FLOOR - CEIL - 50, '#6e7377'); rect(c, x + 122, CEIL + 10, 160, 6, '#6e7377');
      c.fillStyle = r.broken ? '#5a1f1f' : '#6cff6c'; c.beginPath(); c.arc(x + 125, FLOOR - 30, 2.5, 0, 7); c.fill();
    },
    braces: function (c, x) {
      c.strokeStyle = '#5d6a75'; c.lineWidth = 8;
      c.beginPath(); c.moveTo(x + 10, CEIL + 4); c.lineTo(x + RW - 10, FLOOR - 4); c.stroke(); c.beginPath(); c.moveTo(x + RW - 10, CEIL + 4); c.lineTo(x + 10, FLOOR - 4); c.stroke();
      rect(c, x + 40, CEIL, 12, FLOOR - CEIL, '#6e7b86'); rect(c, x + RW - 52, CEIL, 12, FLOOR - CEIL, '#6e7b86'); rect(c, x, CEIL, RW, 10, '#6e7b86');
      c.fillStyle = '#3b444c'; [[46, 40], [46, 150], [RW - 46, 40], [RW - 46, 150]].forEach(function (p) { c.beginPath(); c.arc(x + p[0], CEIL + p[1], 2.5, 0, 7); c.fill(); });
    },
    stove: function (c, x, st) {
      rect(c, x + 100, FLOOR - 60, 70, 60, '#2b2926'); rect(c, x + 112, FLOOR - 46, 46, 30, '#151311');
      var fl = 0.6 + 0.4 * Math.sin(W.t * 9) * Math.sin(W.t * 5.3);
      var fg = c.createRadialGradient(x + 135, FLOOR - 24, 2, x + 135, FLOOR - 24, 26); fg.addColorStop(0, 'rgba(255,200,80,' + fl + ')'); fg.addColorStop(1, 'rgba(255,90,20,0)');
      c.fillStyle = fg; c.fillRect(x + 112, FLOOR - 46, 46, 30);
      rect(c, x + 128, CEIL, 12, FLOOR - CEIL - 60, '#2b2926');
      var glow = c.createRadialGradient(x + 135, FLOOR - 30, 5, x + 135, FLOOR - 30, 120); glow.addColorStop(0, 'rgba(255,150,60,.18)'); glow.addColorStop(1, 'rgba(255,150,60,0)'); c.fillStyle = glow; c.fillRect(x, CEIL, RW, FLOOR - CEIL);
      for (var i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#7a5534' : '#8f6640'; c.beginPath(); c.arc(x + 210 + (i % 4) * 16, FLOOR - 8 - Math.floor(i / 4) * 15, 7.5, 0, 7); c.fill(); }
    },
    cooler: function (c, x) {
      c.fillStyle = 'rgba(0,0,0,.12)'; for (var i = 0; i < 10; i++) for (var j = 0; j < 5; j++) c.fillRect(x + (j % 2) * 15 + i * 30, CEIL + j * 32, 28, 30);
      for (var k = 0; k < 4; k++) rect(c, x + 30 + k * 50, FLOOR - 30, 44, 30, '#8a6a44');
      rect(c, x + 250, CEIL + 50, 8, 50, '#e8e2d0'); rect(c, x + 252, CEIL + 75, 4, 23, '#3f7fbf'); c.fillStyle = '#3f7fbf'; c.beginPath(); c.arc(x + 254, CEIL + 100, 5, 0, 7); c.fill();
    },
    playroom: function (c, x) {
      rect(c, x + 20, FLOOR - 4, 260, 4, '#c9a227');
      [['#c0392b', 40], ['#2f6f96', 62], ['#4f8a3a', 84]].forEach(function (b) { rect(c, x + b[1], FLOOR - 18, 18, 18, b[0]); });
      rect(c, x + 62, FLOOR - 36, 18, 18, '#d9b36a');
      rect(c, x + 150, FLOOR - 30, 70, 6, '#e8e2d0'); rect(c, x + 155, FLOOR - 24, 4, 24, '#ccc'); rect(c, x + 211, FLOOR - 24, 4, 24, '#ccc');
      for (var i = 0; i < 4; i++) { rect(c, x + 40 + i * 55, CEIL + 50, 40, 30, '#f3efe4'); c.strokeStyle = ['#c0392b', '#2f6f96', '#4f8a3a', '#c9a227'][i]; c.lineWidth = 2; c.beginPath(); c.arc(x + 60 + i * 55, CEIL + 65, 8, 0, 7); c.stroke(); }
      c.fillStyle = '#8b5a2b'; c.beginPath(); c.arc(x + 250, FLOOR - 20, 12, 0, 7); c.fill(); c.beginPath(); c.arc(x + 242, FLOOR - 32, 5, 0, 7); c.arc(x + 258, FLOOR - 32, 5, 0, 7); c.fill();
    }
  };
  var DECOR_DRAW = {
    piano: function (c, x) { rect(c, x + 236, FLOOR - 70, 56, 70, '#2a1d14'); rect(c, x + 238, FLOOR - 44, 52, 6, '#f3efe4'); for (var i = 0; i < 8; i++) rect(c, x + 240 + i * 6.5, FLOOR - 44, 3, 4, '#111'); },
    guitar: function (c, x) { c.fillStyle = '#a0662e'; c.beginPath(); c.ellipse(x + 20, FLOOR - 18, 9, 13, 0, 0, 7); c.fill(); rect(c, x + 18, FLOOR - 62, 4, 40, '#4a3524'); },
    mural: function (c, x) { var g = c.createLinearGradient(0, CEIL + 30, 0, CEIL + 90); g.addColorStop(0, 'rgba(140,190,220,.55)'); g.addColorStop(1, 'rgba(120,170,90,.55)'); c.fillStyle = g; c.fillRect(x + 160, CEIL + 30, 120, 60); c.fillStyle = 'rgba(230,200,60,.7)'; for (var i = 0; i < 6; i++) { c.beginPath(); c.arc(x + 170 + i * 19, CEIL + 82, 2.5, 0, 7); c.fill(); } },
    bunting: function (c, x) { for (var i = 0; i < 12; i++) { c.fillStyle = ['#c0392b', '#c9a227', '#2f6f96', '#4f8a3a'][i % 4]; c.beginPath(); c.moveTo(x + 30 + i * 20, CEIL + 2); c.lineTo(x + 46 + i * 20, CEIL + 2); c.lineTo(x + 38 + i * 20, CEIL + 14); c.fill(); } },
    board: function (c, x) { rect(c, x + 175, CEIL + 34, 60, 40, '#9c7b55'); for (var i = 0; i < 3; i++) rect(c, x + 182 + i * 16, CEIL + 42, 12, 10, '#f3efe4'); },
    dog: function (c, x) { var b = Math.sin(W.t * 1.5) * 0.8; rect(c, x + 160, FLOOR - 3, 50, 3, '#8a3b2e'); c.fillStyle = '#8b5a2b'; c.beginPath(); c.ellipse(x + 185, FLOOR - 10 + b * 0.3, 18, 8, 0, 0, 7); c.fill(); c.beginPath(); c.arc(x + 168, FLOOR - 12, 7, 0, 7); c.fill(); c.fillStyle = '#5a3a22'; c.beginPath(); c.ellipse(x + 164, FLOOR - 10, 3, 5, 0.4, 0, 7); c.fill(); },
    cat: function (c, x) { c.fillStyle = '#3a3a3a'; c.beginPath(); c.ellipse(x + 120, CEIL + 115, 10, 6, 0, 0, 7); c.fill(); c.beginPath(); c.arc(x + 111, CEIL + 111, 5, 0, 7); c.fill(); c.beginPath(); c.moveTo(x + 108, CEIL + 108); c.lineTo(x + 109, CEIL + 102); c.lineTo(x + 112, CEIL + 107); c.fill(); c.strokeStyle = '#3a3a3a'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 130, CEIL + 115); c.quadraticCurveTo(x + 138, CEIL + 120 + Math.sin(W.t * 3) * 3, x + 134, CEIL + 126); c.stroke(); },
    bird: function (c, x) { rect(c, x + 240, CEIL + 20, 2, 24, '#555'); c.strokeStyle = '#b8a060'; c.lineWidth = 1; c.beginPath(); c.arc(x + 241, CEIL + 64, 18, Math.PI, 0); c.lineTo(x + 259, CEIL + 82); c.lineTo(x + 223, CEIL + 82); c.closePath(); c.stroke(); c.fillStyle = '#e0b020'; c.beginPath(); c.ellipse(x + 241, CEIL + 72 + Math.sin(W.t * 4), 5, 4, 0, 0, 7); c.fill(); },
    sunset: function (c, x) { rect(c, x + 190, CEIL + 36, 70, 46, '#6b4f36'); var g = c.createLinearGradient(0, CEIL + 40, 0, CEIL + 78); g.addColorStop(0, '#e98b4a'); g.addColorStop(1, '#2f4f6f'); c.fillStyle = g; c.fillRect(x + 194, CEIL + 40, 62, 38); },
    photos: function (c, x) { for (var i = 0; i < 6; i++) { rect(c, x + 135 + (i % 3) * 14 - 4, CEIL + 34 + Math.floor(i / 3) * 16, 12, 12, '#f3efe4'); rect(c, x + 137 + (i % 3) * 14 - 4, CEIL + 36 + Math.floor(i / 3) * 16, 8, 7, ['#7a8a9a', '#a08a6a', '#6a8a6a'][i % 3]); } },
    chart: function (c, x) { rect(c, x + 240, CEIL + 40, 40, 50, '#f3efe4'); for (var i = 0; i < 5; i++) { rect(c, x + 244, CEIL + 46 + i * 8, 32, 1, '#999'); rect(c, x + 270, CEIL + 44 + i * 8, 4, 4, '#c9a227'); } },
    book: function (c, x) { rect(c, x + 135, FLOOR - 14, 22, 14, '#8b2e2e'); rect(c, x + 135, FLOOR - 14, 22, 2, '#e8e2d0'); }
  };
  function poseFor(m, room) {
    if (W.st.phase === 'after' && m.job === 'rest') return room === 'bunks' ? 'hidden' : 'sit';
    if (room === 'common' || room === 'nook' || room === 'library' || room === 'radio') return 'sit';
    return 'stand';
  }
  function person(c, x, floor, m, pose, bob) {
    if (pose === 'hidden') return;
    var L = lookOf(m), k = m.age === 'kid' ? 0.68 : m.age === 'teen' ? 0.9 : 1, sit = pose === 'sit';
    var hh = 60 * k, top = floor - (sit ? hh * 0.78 : hh) + (bob || 0);
    c.save();
    c.translate(x, 0);
    // legs
    var pants = shade(L.shirt, 0.55);
    if (sit) { rect(c, -6 * k, floor - 20 * k, 16 * k, 6 * k, pants); rect(c, 8 * k, floor - 20 * k, 5 * k, 20 * k, pants); rect(c, -9 * k, floor - 20 * k, 16 * k, 6 * k, pants); }
    else { rect(c, -6 * k, floor - 26 * k, 5 * k, 26 * k, pants); rect(c, 1 * k, floor - 26 * k, 5 * k, 26 * k, pants); rect(c, -7 * k, floor - 3, 7 * k, 3, '#2a2420'); rect(c, 0, floor - 3, 7 * k, 3, '#2a2420'); }
    // body
    var by = top + 13 * k;
    c.fillStyle = L.shirt; c.beginPath(); c.moveTo(-9 * k, by + 24 * k); c.lineTo(-10 * k, by + 4 * k); c.quadraticCurveTo(0, by - 2 * k, 10 * k, by + 4 * k); c.lineTo(9 * k, by + 24 * k); c.fill();
    rect(c, -12 * k, by + 4 * k, 3 * k, 16 * k, L.shirt); rect(c, 9 * k, by + 4 * k, 3 * k, 16 * k, L.shirt);
    rect(c, -12 * k, by + 19 * k, 3 * k, 3 * k, L.skin); rect(c, 9 * k, by + 19 * k, 3 * k, 3 * k, L.skin);
    // head
    c.fillStyle = L.skin; c.beginPath(); c.ellipse(0, top + 6 * k, 6 * k, 7 * k, 0, 0, 7); c.fill();
    if (L.style !== 'bald') { c.fillStyle = L.hair; c.beginPath(); c.ellipse(0, top + 2 * k, 6.4 * k, 4.6 * k, 0, Math.PI, 0); c.fill(); if (L.style === 'long') rect(c, -6.4 * k, top + 2 * k, 3 * k, 10 * k, L.hair); if (L.style === 'bun') { c.beginPath(); c.arc(0, top - 3 * k, 3 * k, 0, 7); c.fill(); } }
    if (L.beard) { c.fillStyle = L.hair; c.beginPath(); c.ellipse(0, top + 10 * k, 5 * k, 3 * k, 0, 0, Math.PI); c.fill(); }
    c.restore();
    // name under
    c.font = '7px ui-monospace, monospace'; c.fillStyle = 'rgba(240,230,210,.75)';
    var w = c.measureText(m.name).width; c.fillText(m.name, x - w / 2, floor + 9);
  }
  function drawPlayer(c) {
    var m = W.st.crew[0]; if (!m) return;
    var L = lookOf(m), x = W.x, floor = FLOOR, walk = W.vx !== 0, sw = walk ? Math.sin(W.step) * 6 : 0, top = floor - 62;
    c.save(); c.translate(x, 0); if (W.dir < 0) c.scale(-1, 1);
    var pants = shade(L.shirt, 0.55);
    // legs swing
    c.fillStyle = pants;
    c.save(); c.translate(-3, floor - 27); c.rotate(sw * 0.05); c.fillRect(-2.5, 0, 5, 27); c.restore();
    c.save(); c.translate(3, floor - 27); c.rotate(-sw * 0.05); c.fillRect(-2.5, 0, 5, 27); c.restore();
    var by = top + 13;
    c.fillStyle = L.shirt; c.beginPath(); c.moveTo(-9, by + 24); c.lineTo(-10, by + 4); c.quadraticCurveTo(0, by - 2, 10, by + 4); c.lineTo(9, by + 24); c.fill();
    c.save(); c.translate(0, by + 4); c.rotate(-sw * 0.06); c.fillRect(-3, 0, 5, 17); c.fillStyle = L.skin; c.fillRect(-3, 16, 5, 3); c.restore();
    // torch beam
    c.fillStyle = 'rgba(255,240,200,.08)'; c.beginPath(); c.moveTo(8, by + 12); c.lineTo(80, by - 10); c.lineTo(80, by + 50); c.fill();
    rect(c, 6, by + 10, 6, 3, '#333');
    c.fillStyle = L.skin; c.beginPath(); c.ellipse(1, top + 6, 6, 7, 0, 0, 7); c.fill();
    if (L.style !== 'bald') { c.fillStyle = L.hair; c.beginPath(); c.ellipse(0, top + 2, 6.4, 4.6, 0, Math.PI, 0); c.fill(); if (L.style === 'long') c.fillRect(-6.4, top + 2, 3, 10); if (L.style === 'bun') { c.beginPath(); c.arc(-2, top - 3, 3, 0, 7); c.fill(); } }
    if (L.beard) { c.fillStyle = L.hair; c.beginPath(); c.ellipse(1, top + 10, 5, 3, 0, 0, Math.PI); c.fill(); }
    c.fillStyle = '#1d1a17'; c.fillRect(3, top + 5, 1.5, 1.5);
    c.restore();
  }

  root.Look = { of: lookOf, svg: svg, SKIN: SKIN, HAIR: HAIR, STYLES: STYLES, SHIRT: SHIRT };
  root.BunkerWalk = { open: open, close: close, hold: hold, refresh: function () { if (W.st) describe(); } };
})(this);
