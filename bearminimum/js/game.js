/* Bear Minimum: screens, input and drawing. Rules in rules.js, looks in draw.js, the frame in shared/endless.js. */
(function () {
  'use strict';
  var R = window.Rules, K = window.PlayKit, A = window.Art, D = window.Draw, $ = function (id) { return document.getElementById(id); };
  var st = K.stage($('stage')), fx = EndlessKit.fx(), g = R.newGame(3), mode = 'title', u = 48, left = 0, top = 96, low = 88, cam = -1.6, time = 0, acc = 0, shake = 0, flash = 0, tool = 'dig', hold = null, spot = null, crumbs = [], later = [], mole = { x: 4, y: -1, fx: 4, fy: -1, t: 1, look: '' }, wrongs = {}, scare = 0, cached = {};
  K.sounds({
    dig: [['triangle', 190, 90, 0.1, 0.2], ['square', 900, 300, 0.03, 0.02]], open: [['triangle', 330, 420, 0.08, 0.1]], flood: [['triangle', 392, 523, 0.1, 0.14], ['triangle', 523, 784, 0.14, 0.14, 0.08], ['triangle', 784, 1047, 0.18, 0.12, 0.17]],
    tuck: [['sine', 392, 523, 0.16, 0.18], ['sine', 523, 659, 0.24, 0.15, 0.12]], wrong: [['triangle', 330, 196, 0.22, 0.16]], none: [['triangle', 220, 180, 0.12, 0.12]], gem: [['triangle', 1047, 1568, 0.16, 0.14], ['sine', 2093, 2093, 0.2, 0.05, 0.1]], fly: [['sine', 784, 1568, 0.3, 0.13]],
    roar: [['sawtooth', 130, 62, 0.6, 0.2], ['square', 92, 50, 0.7, 0.12], ['sawtooth', 240, 90, 0.4, 0.08, 0.05]], save: [['triangle', 523, 523, 0.09, 0.2], ['triangle', 659, 659, 0.09, 0.2, 0.09], ['triangle', 784, 784, 0.09, 0.2, 0.18], ['triangle', 1047, 1047, 0.32, 0.22, 0.27]],
    layer: [['sine', 262, 523, 0.5, 0.12], ['sine', 330, 659, 0.5, 0.1, 0.1]], tick: [['square', 1200, 1100, 0.03, 0.03]], heart: [['sine', 660, 1320, 0.3, 0.16]], over: [['triangle', 440, 220, 0.4, 0.2], ['triangle', 330, 110, 0.7, 0.2, 0.3]]
  });
  var kit = EndlessKit.create({
    hud: '<span id="hearts" aria-label="Hearts left"></span>', dailyLabel: 'Dig of the day',
    badges: [
      { id: 'tuck10', icon: '🛏️', name: 'Tuck in 10 bears in a round', test: function () { return g.tucked >= 10; } },
      { id: 'deep20', icon: '🍄', name: 'Dig down to 20', test: function () { return g.deep >= 20; } },
      { id: 'times10', icon: '🍯', name: 'A sack worth ×10', test: function () { return g.high >= 10; } },
      { id: 'quiet30', icon: '🤫', name: 'Tuck in 30 bears and wake none', test: function () { return g.tucked >= 30 && g.why === 'dark' && g.streak === g.longest && g.hearts === R.HEARTS; } },
      { id: 'deep45', icon: '💎', name: 'Dig down to 45', test: function () { return g.deep >= 45; } },
      { id: 'k100', icon: '👑', name: 'Score 100,000', test: function (r) { return r.score >= 100000; } }
    ],
    start: function (round) { film(function () { g = R.newGame(round.seed); mode = 'play'; clear(); }); },
    home: function () { mode = 'title'; clear(); st.fit(); }
  });
  $('play').insertAdjacentHTML('beforeend', '<div id="lamp"><span id="oil"><i></i></span><span id="deep">0</span></div><div id="tools"><button id="save"></button><div id="tool"><button id="claw" aria-label="Dig"></button><button id="blanket" aria-label="Tuck in a bear"><b></b></button></div></div>');
  // A battle or a hill round that ends in the middle of a dig counts what the end of a round would give: half of the sack.
  var banked = window.RoundNow; window.RoundNow = function () { var n = banked(); return n === null || g.over ? n : n + Math.floor(R.sum(g) / 2); };
  function picture(el, p) { var c = document.createElement('canvas'), old = el.querySelector('canvas'); c.width = p.width; c.height = p.height; c.getContext('2d').drawImage(p, 0, 0); if (old) old.remove(); el.insertBefore(c, el.firstChild); }
  function clear() { fx.clear(); crumbs = []; later = []; wrongs = {}; shake = flash = acc = scare = 0; hold = spot = null; cam = -1.7; pick('dig'); mole = { x: 4, y: -1, fx: 4, fy: -1, t: 1, look: '' }; }
  st.onfit = function () {
    top = 92; low = 86; u = Math.floor(Math.min((st.w - 6) / R.W, (st.h - top - low) / (st.h > 600 ? 9.5 : 7.6), 78)); left = Math.round((st.w - u * R.W) / 2); K.dropPics(); cached = {};
    if (kit) { hearts(true); picture($('lamp'), D.lantern(70)); picture($('claw'), D.claw(80)); picture($('blanket'), D.quilt(80)); }
    if (mode === 'title') st.still(function (c) { spot = D.cover(c, st.w, st.h); });
    var l = []; [0, 1].forEach(function (n) { [0, 1, 2, 3, 4, 5, 6, 7].forEach(function (i) { [0, 1].forEach(function (q) { l.push(function () { D.soil(n, i, q, u); }); }); }); }); EndlessKit.warm(l);
  };
  function X(x) { return left + (x + 0.5) * u; } function Y(y) { return top + (y - cam + 0.5) * u; }
  function rows() { return (st.h - top - low) / u; }

  // ---------- tap to dig, hold (or the blanket button, or the right mouse button) to tuck in ----------
  function pick(t) { tool = t; if ($('claw')) { $('claw').className = t === 'dig' ? 'on' : ''; $('blanket').className = t === 'tuck' ? 'on' : ''; } }
  function tile(e) { var x = Math.floor((e.clientX - left) / u), y = Math.floor((e.clientY - top) / u + cam); return x < 0 || x >= R.W || y < 0 ? null : { x: x, y: y, px: e.clientX, py: e.clientY, t: 0 }; }
  function live() { return mode === 'play' && !ShowMe.on; }
  $('stage').addEventListener('pointerdown', function (e) { if (!live()) return; var t = tile(e); if (!t) return; if (e.button === 2) { act('tuck', t); return; } if (e.button) return; hold = t; });
  window.addEventListener('pointermove', function (e) { if (hold && Math.abs(e.clientX - hold.px) + Math.abs(e.clientY - hold.py) > 24) hold = null; });
  window.addEventListener('pointerup', function () { if (hold && live()) { var h = hold; hold = null; act(tool, h); } hold = null; });
  window.addEventListener('pointercancel', function () { hold = null; });
  $('stage').addEventListener('contextmenu', function (e) { e.preventDefault(); });
  $('claw').addEventListener('click', function () { pick('dig'); }); $('blanket').addEventListener('click', function () { pick(tool === 'tuck' ? 'dig' : 'tuck'); });
  $('save').addEventListener('click', function () { if (live()) R.save(g); });
  window.addEventListener('keydown', function (e) { if (!live() || e.repeat) return; if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (document.activeElement) document.activeElement.blur(); R.save(g); } if (e.key === 'b' || e.key === 'Shift') pick(tool === 'tuck' ? 'dig' : 'tuck'); });
  function act(what, t) { if (what === 'tuck' && R.cell(g, t.x, t.y).open) what = 'dig'; var ok = what === 'tuck' ? R.tuck(g, t.x, t.y) : R.dig(g, t.x, t.y); if (ok) walk(t.x, t.y); }
  function walk(x, y) { mole.fx = mole.x; mole.fy = mole.y; mole.x = x; mole.y = y; mole.t = 0; }

  function dust(x, y, n) { var L = D.layer(Math.floor(y / R.LAYER)); fx.burst(X(x), Y(y), n, [L[0], L[1], L[2]], 170, u * 0.07, 520); }
  function events() {
    var s = mode === 'title' ? function () { /* silent */ } : K.sfx;
    g.events.splice(0).forEach(function (e) {
      var x = X(e.x || 0), y = Y(e.y || 0), n = 'x' + e.x + 'y' + e.y;
      if (e.type === 'dig') { s('dig', 0.9 + Math.random() * 0.25); s(e.n > 5 ? 'flood' : 'open', Math.min(1.7, 0.9 + g.mult * 0.05)); dust(e.x, e.y, e.n > 5 ? 14 : 7); fx.word('+' + e.points, x, y - u * 0.3, e.n > 5); K.buzz(8); }
      if (e.type === 'gem' || e.type === 'fly') later.push({ e: e, t: 0.12 + e.d * 0.035 });
      if (e.type === 'tuck') { s('tuck', 0.9 + e.mult * 0.045); fx.ring(x, y, u * 0.7, '#ffd0d8'); fx.word('×' + e.mult, x, y - u * 0.4, true); K.buzz(15); kit.once('tuck', true); pop($('save')); }
      if (e.type === 'wrong') { s('wrong'); wrongs[n] = time; fx.word('No bear!', x, y - u * 0.5); }
      if (e.type === 'none') { s('none'); wrongs[n] = time; if (kit.once('noblanket')) { kit.once('noblanket', true); } kit.toast('No blankets left'); }
      if (e.type === 'far' || e.type === 'count') { s('none', 1.2); wrongs[n] = time; }
      if (e.type === 'wake') { s('roar'); shake = 1; flash = 0.5; scare = 1.3; K.buzz([60, 40, 90]); dust(e.x, e.y, 20); if (e.lost) fx.word('−' + e.lost.toLocaleString('en'), x, y - u * 0.9, true); mole.look = 'eek'; }
      if (e.type === 'save') { s('save'); fx.burst(st.w / 2 - 60, st.h - 60, 26, ['#ffe27a', '#ffb52e', '#fff', '#7fe0a4'], 380, 5, 420); kit.toast('+' + e.points.toLocaleString('en')); K.buzz(30); kit.once('save', true); }
      if (e.type === 'layer') { s('layer'); }
      if (e.type === 'blanket') { pop($('blanket')); fx.word('+1 blanket', st.w - Math.max(70, left + 60), st.h - low - 14); }
      if (e.type === 'heart') { s('heart'); kit.toast('❤️ A heart back!'); }
      if (e.type === 'over' && mode === 'play') over(e);
    });
  }
  function pop(el) { if (K.calm || !el.animate) return; el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.09)' }, { transform: 'scale(1)' }], { duration: 220 }); }
  function over(e) {
    mode = 'over'; K.sfx('over'); hearts(); lamp();
    var c = document.createElement('canvas'), q = c.getContext('2d'), L = D.layer(Math.floor(Math.max(0, g.deep) / R.LAYER)); c.width = 520; c.height = 220; c.style.width = '260px'; q.scale(2, 2); q.fillStyle = A.lin(q, 0, 110, L[1], L[2]); q.fillRect(0, 0, 260, 110); D.den(q, 88, 52, 0.8, g.deep + 1); A.put(q, D.mole(0, 62, e.why === 'bear' ? 'eek' : ''), 206, 66, 1); A.put(q, D.zed(40), 148, 26, 1); A.put(q, D.zed(56), 162, 14, 1);
    kit.finish({ score: g.score, title: e.why === 'dark' ? 'Lights out!' : 'Everybody is awake!', quip: 'Depth ' + (g.deep + 1) + ' · ' + g.tucked + ' bears tucked in' + (e.half ? ' · half of the sack: +' + e.half.toLocaleString('en') : ''), pic: c, wait: 1500 });
  }
  function hearts(force) { var box = $('hearts'); if (box.n === g.hearts && !force) return; box.n = g.hearts; box.textContent = ''; box.setAttribute('aria-label', g.hearts + ' hearts left'); picture(box, D.heart(70)); box.appendChild(document.createTextNode(g.hearts)); }
  var beep = 0;
  function lamp() {
    var k = g.oil / R.OIL, b = $('oil'), low = g.oil < 9 && !g.over; b.firstChild.style.transform = 'scaleX(' + k.toFixed(3) + ')'; if (b.low !== low) { b.low = low; b.className = low ? 'low' : ''; }
    if (low && live() && time - beep > (g.oil < 4 ? 0.4 : 0.8)) { beep = time; K.sfx('tick'); } K.text($('deep'), '⬇ ' + Math.max(0, g.deep + 1));
    var s = $('save'), n = R.sum(g), t = n + '|' + g.mult; if (s.t !== t) { s.t = t; s.textContent = ''; s.className = n ? 'ready' : ''; s.appendChild(document.createTextNode(n ? 'Save ' + n.toLocaleString('en') : 'Save')); if (n) { var i = document.createElement('small'); i.textContent = g.sack.toLocaleString('en') + ' × ' + g.mult; s.appendChild(i); } }
    K.text($('blanket').querySelector('b'), g.blankets); $('tool').className = g.blankets ? '' : 'none';
  }

  // ---------- every frame ----------
  function frame(dt) {
    time += dt; shake = Math.max(0, shake - dt * 1.9); flash = Math.max(0, flash - dt * 1.6); scare = Math.max(0, scare - dt);
    if (mode === 'title') { title(dt); return; }
    if (mode !== 'over') { acc += dt; while (acc >= R.STEP) { R.step(g, R.STEP); acc -= R.STEP; } events(); }
    if (hold && live() && tool === 'dig') { hold.t += dt; if (hold.t > 0.36) { var h = hold; hold = null; if (!R.known(R.cell(g, h.x, h.y))) act('tuck', h); } }
    if (mode === 'play') { kit.score(g.score); hearts(); }
    if (mode !== 'over') lamp();
    var to = Math.max(-1.7, g.deep - rows() * 0.6), was = cam; cam += (to - cam) * Math.min(1, dt * 3.4); fx.shift(0, (was - cam) * u);
    later = later.filter(function (q) { q.t -= dt; if (q.t > 0) return true; var x = X(q.e.x), y = Y(q.e.y); K.sfx(q.e.type); fx.burst(x, y, 12, q.e.type === 'gem' ? ['#ffe27a', '#ffb52e', '#fff'] : ['#fff59a', '#fff'], 190, 4, 60); fx.word(q.e.type === 'gem' ? '+' + q.e.points : '+8 s', x, y - u * 0.4, true); return false; });
    draw(dt);
  }
  // A piece of the ground beside and behind the shaft, one layer at a time.
  function ground(c, n) {
    var y = Y(n * R.LAYER) - u / 2, h = u * R.LAYER, k = 'w' + n; if (y > st.h || y + h < 0) { delete cached[k]; return; }
    if (!cached[k]) { var b = cached[k] = document.createElement('canvas'); b.width = Math.ceil(st.w); b.height = Math.ceil(h + 1); var q = b.getContext('2d'); if (left > 8) { D.wall(q, 0, 0, left, h, n, n * 2 + 1); D.wall(q, st.w - left, 0, left, h, n, n * 2 + 2); } else { D.wall(q, 0, 0, st.w, h, n, n); } q.fillStyle = D.layer(n)[3]; q.fillRect(left - 3, 0, u * R.W + 6, h + 1); for (var i = 0; i < 40; i++) K.oval(q, left + A.rnd(i + n * 50) * u * R.W, A.rnd(i * 3 + n) * h, 3 + A.rnd(i) * 7, 3, 'rgba(255,255,255,.045)'); }
    c.drawImage(cached[k], 0, y);
  }
  function draw(dt) {
    var c = st.ctx, calm = K.calm || (window.VBSettings && VBSettings.calm()), x, y, i, o, p, now = g.t, gy = Y(0) - u / 2;
    c.setTransform(st.dpr, 0, 0, st.dpr, 0, 0); c.fillStyle = '#2a1512'; c.fillRect(0, 0, st.w, st.h);
    if (shake > 0 && !calm) c.setTransform(st.dpr, 0, 0, st.dpr, Math.sin(time * 71) * shake * 8 * st.dpr, Math.cos(time * 63) * shake * 7 * st.dpr);
    var y0 = Math.max(0, Math.floor(cam - top / u)), y1 = Math.ceil(cam + (st.h - top) / u); for (i = Math.floor(y0 / R.LAYER); i <= Math.floor(y1 / R.LAYER); i++) ground(c, i);
    if (gy > -30) { var sh = Math.max(230, gy + 40); if (!cached.sky) { cached.sky = document.createElement('canvas'); cached.sky.width = st.w * 2; cached.sky.height = 640; o = cached.sky.getContext('2d'); o.scale(2, 2); D.above(o, st.w, 320, 300); D.grass(o, st.w, 304, 1); } c.fillStyle = '#6fb7e8'; c.fillRect(0, 0, st.w, Math.max(0, gy - 280)); c.drawImage(cached.sky, 0, gy - 306, st.w, 320); }
    R.row(g, y1 + 1);
    for (y = y0; y <= y1; y++) for (x = 0; x < R.W; x++) {
      o = g.rows[y][x]; p = 'x' + x + 'y' + y; var px = left + x * u, py = Y(y) - u / 2, age = now - o.at, wob = wrongs[p] !== undefined ? time - wrongs[p] : 9; if (wob > 0.4) { wob = 0; } else wob = Math.sin(wob * 40) * (0.4 - wob) * u * 0.16;
      if (o.open && age >= 0) {
        if (o.item && age < 0.2) A.put(c, o.item === 'gem' ? D.gem(u) : D.fly(u), px + u / 2, py + u / 2, 1); else if (o.item && !o.n) { c.globalAlpha = Math.max(0, 1 - (age - 0.2) * 3); if (c.globalAlpha > 0) A.put(c, o.item === 'gem' ? D.gem(u) : D.fly(u), px + u / 2, py + u / 2 - age * u * 0.5, 1); c.globalAlpha = 1; }
        if (o.n) A.put(c, D.digit(o.n, u), px + u / 2 + wob, py + u * 0.53, Math.min(1, 0.4 + age * 5));
        if (age < 0.16) { c.globalAlpha = 1 - age / 0.16; c.save(); c.translate(px + u / 2, py + u / 2); c.scale(1 - age * 2, 1 - age * 2); c.drawImage(D.soil(Math.floor(y / R.LAYER), (x * 5 + y * 3) % 8, 1, u), -u / 2, -u / 2, u, u); c.restore(); c.globalAlpha = 1; }
      } else if (o.tuck) { var q = Math.min(1, age * 5); A.put(c, D.sleeper(x * 3 + y * 7, u), px + u / 2, py + u / 2, q * (1 + 0.22 * Math.sin(q * 3.14)) * (1 + 0.012 * Math.sin(time * 2 + x))); }
      else if (o.woke) { A.put(c, D.angry(x + y, u), px + u / 2 + (age < 1.2 ? Math.sin(time * 50) * 3 : 0), py + u / 2, age < 1.1 ? 1.25 + 0.75 * Math.sin(Math.min(1, age / 1.1) * 3.14) : 0.92); }
      else { var near = R.near(g, x, y) ? 1 : 0, down = hold && hold.x === x && hold.y === y && near ? 1 : 0; c.drawImage(D.soil(Math.floor(y / R.LAYER), (x * 5 + y * 3) % 8, near, u), px + wob + down * u * 0.04, py + down * u * 0.04, u * (1 - down * 0.08), u * (1 - down * 0.08)); }
    }
    for (y = y0; y <= y1; y++) for (x = 0; x < R.W; x++) { o = g.rows[y][x]; if (!o.tuck) continue; for (i = 0; i < 2; i++) { var z = (time * 0.5 + x * 0.3 + y * 0.7 + i * 0.5) % 1; c.globalAlpha = Math.sin(z * 3.14); A.put(c, D.zed(u), X(x) + u * (0.2 + z * 0.24), Y(y) - u * (0.2 + z * 0.5), 0.5 + z * 0.5); } c.globalAlpha = 1; }
    // the mole hops to where it digs, and its lamp lights the way
    mole.t = Math.min(1, mole.t + dt * 6); if (scare <= 0) mole.look = ''; var mx = X(mole.fx + (mole.x - mole.fx) * mole.t), my = Y(mole.fy + (mole.y - mole.fy) * mole.t) - Math.sin(mole.t * 3.14) * u * 0.5, busy = mole.t < 1 || time % 3 < 0.3, deepest = R.cell(g, mole.x, mole.y);
    if (mole.t >= 1) { mole.fx = mole.x; mole.fy = mole.y; }
    var dark = Math.max(0, 1 - g.oil / 16), r = Math.max(st.w, st.h) * (0.95 - dark * 0.42), v = c.createRadialGradient(mx, my, r * 0.25, mx, my, r); v.addColorStop(0, 'rgba(18,6,20,0)'); v.addColorStop(1, 'rgba(18,6,20,' + (0.42 + dark * 0.42) + ')'); c.fillStyle = v; c.fillRect(-20, Math.max(-20, gy), st.w + 40, st.h + 40);
    var small = deepest && (deepest.n || deepest.tuck || deepest.woke) ? 1 : 0; A.put(c, D.mole(busy ? Math.floor(time * 12) % 2 : 0, u, mole.look), mx + small * u * 0.36, my - small * u * 0.4 - (small ? 0 : u * 0.1), small ? 0.62 : 0.95);
    if (hold && tool === 'dig' && hold.t > 0.1) { c.strokeStyle = '#ffd0d8'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.arc(X(hold.x), Y(hold.y), u * 0.62, -1.57, -1.57 + 6.28 * Math.min(1, (hold.t - 0.1) / 0.26)); c.stroke(); }
    if (gy < top) { y = Math.min(1, (top - gy) / u) * 0.9; v = c.createLinearGradient(0, 0, 0, top + 14); v.addColorStop(0, 'rgba(26,12,16,' + y + ')'); v.addColorStop(0.82, 'rgba(26,12,16,' + y + ')'); v.addColorStop(1, 'rgba(26,12,16,0)'); c.fillStyle = v; c.fillRect(-20, -20, st.w + 40, top + 34); }
    v = c.createLinearGradient(0, st.h - low - 14, 0, st.h - low + 16); v.addColorStop(0, 'rgba(26,12,16,0)'); v.addColorStop(1, 'rgba(26,12,16,.8)'); c.fillStyle = v; c.fillRect(-20, st.h - low - 14, st.w + 40, low + 34);
    fx.draw(c, dt); if (mode === 'play') helper(c);
    if (flash > 0 && !calm) { c.fillStyle = 'rgba(255,90,70,' + flash * 0.6 + ')'; c.fillRect(-20, -20, st.w + 40, st.h + 40); }
  }
  // Points at the first tile, and later at a full sack that has never been saved.
  function helper(c) {
    var t = time % 1.3 / 1.3; if (g.deep < 0) { K.hand(c, X(4), Y(0), 88, t > 0.45 && t < 0.75 ? 1 : 0, 1); return; }
    if (kit.once('save') && g.mult >= 4) K.hand(c, st.w / 2 - 60, st.h - 40, 80, t > 0.45 && t < 0.75 ? 1 : 0, 0.95);
  }
  function title(dt) {
    var c = st.ctx, i, z; st.paint(); if (!spot) return;
    var up = Math.sin(Math.min(1, Math.max(0, (time % 5 - 0.4) * 2)) * 1.57); A.put(c, D.mole(Math.floor(time * 3) % 2, 74 * spot.k, ''), spot.x, spot.y - 8 * spot.k - up * 16 * spot.k + 14 * spot.k, 1);
    spot.zz.forEach(function (q, n) { for (i = 0; i < 3; i++) { z = (time * 0.28 + n * 0.23 + i / 3) % 1; c.globalAlpha = Math.sin(z * 3.14); A.put(c, D.zed(70 * spot.k), q[0] + z * 26 * spot.k * (n % 2 ? 1 : -1), q[1] - z * 46 * spot.k, 0.5 + z * 0.8); } }); c.globalAlpha = 1;
    for (i = 0; i < 9; i++) { z = (time * 0.09 + i * 0.137) % 1; K.oval(c, (A.rnd(i) * 1.2 * st.w + z * 90) % st.w, z * spot.y, 7, 3.6, ['#ffd36b', '#ff7a5c', '#f0b83a'][i % 3], time * 1.4 + i); }
    fx.draw(c, dt);
  }

  // ---------- moving pictures before the first round ----------
  function film(then) {
    ShowMe.first({ key: 'bearminimum.intro', secs: 11, skipAt: { right: 12, top: 92 }, then: then, script: function* (h) {
      g = R.newGame(2); mode = 'film'; clear(); hearts(); R.row(g, 30); ['........', '........', '..b.....', 'b..b..b.', '..b...b.'].forEach(function (r, y) { for (var x = 0; x < 8; x++) { g.rows[y][x].bear = r[x] === 'b'; g.rows[y][x].item = ''; } });
      function at(x, y) { return function () { return { x: X(x), y: Y(y) }; }; }
      yield 0.5; yield h.go(at(4, 0), 0.6); yield h.tap(function () { R.dig(g, 4, 0); walk(4, 0); }); yield 1.1;
      h.ring(at(2, 1), 1.5, u * 0.5); yield 0.5; h.ring(at(2, 2), 1.3, u * 0.5); yield h.go(at(2, 2), 0.7); h.press(true); hold = { x: 2, y: 2, t: 0 }; var t = 0; yield function (dt) { t += dt; if (hold) hold.t = t; return t > 0.42; }; hold = null; h.press(false); R.tuck(g, 2, 2); walk(2, 2); h.mark(true, at(2, 2)); yield 1.2;
      yield h.go(at(2, 3), 0.5); yield h.tap(function () { R.dig(g, 2, 3); walk(2, 3); }); yield 0.9; h.ring($('save'), 1.3); yield h.go($('save'), 0.8); yield h.tap(function () { R.save(g); }); yield 1.3;
    } });
  }

  st.fit(); kit.home(); K.loop(frame, st).start();
  window.__game = { game: function () { return g; }, kit: kit, stage: st, mode: function () { return mode; }, bot: function (slip) { R.bot(g, Math.random, slip || 0, true, 1500); walk(g.mole.x, g.mole.y); } };
})();
