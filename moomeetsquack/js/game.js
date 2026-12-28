/* Moo Meets Quack: screens, dragging and drawing. Rules in rules.js, looks in draw.js. */
(function () {
  'use strict';
  var R = window.Rules, K = window.PlayKit, D = window.Draw;
  var $ = function (id) { return document.getElementById(id); };
  var st = K.stage($('stage')), save = { best: 0, book: [] };
  try { var old = JSON.parse(localStorage.getItem('moomeetsquack.v1')); if (old && Array.isArray(old.book)) save = old; } catch (e) { /* fresh */ }
  function store() { try { localStorage.setItem('moomeetsquack.v1', JSON.stringify(save)); } catch (e) { /* private mode */ } }

  var mode = 'title', g = null, time = 0, lay = {}, dirty = true, puffs = [], words = [], bounce = {}, drag = null, comes = [0, 0, 0], leaving = [], glide = [], shown = 0, top3 = null, rings = [], helpT = 0, idle = 0;
  K.sounds({
    pick: [['sine', 420, 560, 0.07, 0.18]], put: [['sine', 260, 180, 0.08, 0.2]], mix: [['triangle', 330, 660, 0.12, 0.2], ['triangle', 495, 990, 0.16, 0.18, 0.08]],
    fresh: [['triangle', 659, 659, 0.09, 0.18, 0.12], ['triangle', 880, 880, 0.09, 0.18, 0.2], ['triangle', 1175, 1175, 0.2, 0.18, 0.28]],
    served: [['triangle', 523, 523, 0.1, 0.2], ['triangle', 784, 784, 0.1, 0.2, 0.09], ['triangle', 1047, 1047, 0.24, 0.2, 0.18]], left: [['triangle', 330, 240, 0.25, 0.2], ['triangle', 240, 160, 0.35, 0.2, 0.2]], no: [['square', 180, 150, 0.09, 0.06]],
    bye: [['sine', 500, 900, 0.2, 0.12]], over: [['triangle', 392, 392, 0.15, 0.2], ['triangle', 330, 330, 0.15, 0.2, 0.16], ['triangle', 262, 262, 0.4, 0.2, 0.32]],
    cow: [['sawtooth', 170, 120, 0.4, 0.07]], duck: [['square', 620, 380, 0.1, 0.06], ['square', 600, 360, 0.1, 0.06, 0.13]], pig: [['sawtooth', 260, 420, 0.09, 0.07], ['sawtooth', 280, 200, 0.12, 0.07, 0.1]], cat: [['triangle', 600, 900, 0.14, 0.13], ['triangle', 900, 480, 0.24, 0.13, 0.14]],
    sheep: [['sawtooth', 420, 390, 0.09, 0.06], ['sawtooth', 430, 390, 0.09, 0.06, 0.1], ['sawtooth', 420, 330, 0.16, 0.06, 0.2]], frog: [['square', 150, 260, 0.08, 0.08], ['square', 160, 300, 0.1, 0.08, 0.12]], elephant: [['sawtooth', 300, 760, 0.3, 0.07], ['sawtooth', 760, 640, 0.2, 0.06, 0.28]], bee: [['sawtooth', 230, 260, 0.4, 0.05]]
  });

  // ---------- where things are ----------
  function fit() {
    var w = st.w, h = st.h, top = 58, m = 8;
    var cw = Math.min(w - m * 2, 470), guests = Math.min(150, h * 0.19), tray = Math.min(104, h * 0.135);
    var cell = Math.min(cw / 4, (h - top - guests - tray - 30) / 4), free = h - top - guests - tray - cell * 4, gap = Math.min(free / 3, 26);
    var used = guests + tray + cell * 4 + gap * 2, y = top + Math.max(4, (h - top - used) / 2);
    lay = { x: w / 2 - cell * 2, cell: cell, cw: cw, gx: w / 2 - cw / 2, gw: cw / 3, gy: y, gh: guests, y: y + guests + gap, ty: y + guests + gap * 2 + cell * 4, th: tray, tw: cw / 4 };
    dirty = true;
  }
  st.onfit = fit;
  function backdrop() {
    st.still(function (c) {
    var w = st.w, h = st.h, U = Math.min(1.5, Math.max(0.8, h / 760)), title = mode === 'title' || mode === 'book';
    D.farm(c, w, h, title ? h * 0.42 : lay.gy + lay.gh * 0.5, U);
    if (!title) {
      var L = lay, i, p = 7;
      c.fillStyle = 'rgba(20,80,30,.2)'; K.box(c, L.x - p, L.y - p + 5, L.cell * 4 + p * 2, L.cell * 4 + p * 2, 24); c.fill();
      c.fillStyle = '#c98f55'; K.box(c, L.x - p, L.y - p, L.cell * 4 + p * 2, L.cell * 4 + p * 2, 24); c.fill();
      c.fillStyle = '#7cc95d'; K.box(c, L.x - 1, L.y - 1, L.cell * 4 + 2, L.cell * 4 + 2, 19); c.fill();
      for (i = 0; i < 16; i++) { c.fillStyle = (i + (i >> 2)) % 2 ? '#a8e283' : '#b9ec95'; K.box(c, L.x + (i % 4) * L.cell + 2, L.y + (i >> 2) * L.cell + 2, L.cell - 4, L.cell - 4, 15); c.fill(); }
    }
    });
    dirty = false;
  }
  function spot(i) { return { x: lay.x + (i % 4 + 0.5) * lay.cell, y: lay.y + ((i >> 2) + 0.93) * lay.cell }; }
  function nestAt(i) { return { x: lay.gx + (i + 0.5) * lay.tw, y: lay.ty + lay.th * 0.72 }; }
  function orderAt(i) { return { x: lay.gx + (i + 0.5) * lay.gw, y: lay.gy }; }
  function under(x, y) {
    var L = lay, i;
    if (x >= L.x && x < L.x + L.cell * 4 && y >= L.y && y < L.y + L.cell * 4) return { cell: Math.floor((x - L.x) / L.cell) + 4 * Math.floor((y - L.y) / L.cell) };
    if (y >= L.gy - 20 && y < L.y - 4) { i = Math.floor((x - L.gx) / L.gw); return i >= 0 && i < 3 ? { order: i } : null; }
    if (y >= L.ty - 6) { i = Math.floor((x - L.gx) / L.tw); return i >= 0 && i < 3 ? { nest: i } : i === 3 ? { gate: true } : null; }
    return null;
  }

  // ---------- rounds ----------
  function start() {
    g = R.newGame(Date.now() % 1e9, save.book); if (!save.helped) R.easyStart(g); rings = []; helpT = idle = 0; mode = 'play'; puffs = []; words = []; bounce = {}; drag = null; comes = [0, -0.15, -0.3]; leaving = []; glide = []; shown = 0; top3 = null;
    $('card').classList.remove('show'); K.show('play'); document.body.classList.remove('done'); dirty = true; hud();
  }
  function home() {
    mode = 'title'; g = null; drag = null; puffs = []; words = []; K.show('title'); dirty = true; $('card').classList.remove('show');
    K.text($('bookCount'), save.book.length + '/64'); K.text($('titleBest'), save.best ? '🏅 ' + save.best.toLocaleString('en') : '');
  }
  function hud() { K.text($('hearts'), '❤️❤️❤️'.slice(0, g.hearts * 2) + '🤍🤍🤍'.slice(0, (R.HEARTS - g.hearts) * 2)); }
  function over() {
    var best = g.score > save.best; mode = 'over'; if (window.Leaderboard && Leaderboard.season) Leaderboard.season({ score: g.score }); save.best = Math.max(save.best, g.score); store(); K.sfx('over');
    $('cardTitle').textContent = best ? 'New best!' : 'Closing time!'; $('cardScore').textContent = g.score.toLocaleString('en');
    $('cardText').textContent = g.served + ' happy customer' + (g.served === 1 ? '' : 's') + (g.found ? ' · ' + g.found + ' new animal' + (g.found === 1 ? '' : 's') : '') + (best ? '' : ' · best ' + save.best.toLocaleString('en'));
    var c = $('cardPic').getContext('2d'), a = top3 || { head: 'cow', body: 'duck', size: 2 }; c.clearRect(0, 0, 360, 300); c.save(); c.translate(32, 10); c.scale(2.3, 2.3); D.draw(c, a, 'glee'); c.restore();
    setTimeout(function () { if (mode === 'over') { $('card').classList.add('show'); document.body.classList.add('done'); } }, 900);
    if (window.Leaderboard) Leaderboard.poll();
    if (window.Mailbox) Mailbox.finished();
  }

  function act(from, to) {
    var a = from.nest !== undefined ? g.nests[from.nest] : g.board[from.cell], guest = to.order !== undefined ? g.orders[to.order].guest : 0, out = R.move(g, from, to);
    if (!out) return null;
    var p = to.cell !== undefined ? spot(to.cell) : to.order !== undefined ? { x: orderAt(to.order).x, y: lay.gy + lay.gh * 0.6 } : { x: lay.gx + 3.5 * lay.tw, y: lay.ty + lay.th * 0.6 }, u = lay.cell;
    if (from.nest !== undefined) bounce[g.nests[from.nest].id] = -0.25;
    if (out.type === 'put' || out.type === 'swap') { bounce[a.id] = 0; K.sfx('put'); }
    if (out.type === 'swap') { var q = spot(to.cell), b = g.board[from.cell]; if (b) glide.push({ id: b.id, x: q.x, y: q.y, t: 0 }); }
    if (out.type === 'mix') {
      bounce[out.a.id] = 0; K.sfx('mix', 0.85 + out.a.size * 0.1); setTimeout(function () { K.sfx(out.a.head); }, 130);
      K.burst(puffs, p.x, p.y - u * 0.4, 14 + out.a.size * 4, ['#fff', '#ffe27a', '#ffb1d0'], u * 2.6, u * 0.055, u);
      say(p.x, p.y - u * 0.9, out.name + '!', out.fresh ? '#ffe27a' : '#fff', 17);
      if (!top3 || out.a.size >= top3.size) top3 = out.a;
      if (out.fresh) { save.book = g.book.slice(); store(); K.sfx('fresh'); say(p.x, p.y - u * 1.18, '📖 +' + out.points, '#ffe27a', 15); K.buzz(20); }
    }
    if (out.type === 'served') {
      comes[to.order] = -0.45; leaving.push({ i: to.order, guest: guest, mood: 'glee', t: 0, a: out.a }); K.sfx('served'); K.buzz(25);
      K.burst(puffs, p.x, p.y, 26, ['#ff7fae', '#ffe27a', '#fff', '#8fe3ff'], u * 3.4, u * 0.06, u * 2); say(p.x, p.y - 10, '+' + out.points, '#ffe27a', 26);
    }
    if (out.type === 'bye') { K.sfx('bye'); K.burst(puffs, p.x, p.y, 8, '#fff', u, u * 0.05, 0); }
    (out.left || []).forEach(function (l) { comes[l.order] = -0.45; leaving.push({ i: l.order, guest: l.guest, mood: 'cross', t: 0 }); K.sfx('left'); K.buzz(90); K.toast($('toast'), '💔'); });
    if (out.type === 'served' && !save.helped) { save.helped = true; store(); }
    helpT = idle = 0;
    hud(); if (g.over) over();
    return out;
  }
  // A tap on a mixed animal: it says its noise, and the noise does something.
  function speak(cell) {
    var a = g.board[cell], p = spot(cell), rest = a.size > 1 ? R.hoarse(g, a.head) : 0, out = R.speak(g, cell);
    if (!out) { K.sfx('no'); bounce[a.id] = 0.2; if (rest) say(p.x, p.y - lay.cell * 0.9, 'hoarse: ' + rest, '#fff', 15); return null; }
    var noise = NOISE[out.kind], mid = { x: p.x, y: p.y - lay.cell * 0.5 };
    if (!save.spoke) { save.spoke = true; store(); }
    helpT = idle = 0; bounce[a.id] = 0; K.sfx(out.kind); setTimeout(function () { K.sfx(out.kind, 1.15); }, 330); K.buzz(20);
    for (var i = 0; i < 3; i++) rings.push({ x: mid.x, y: mid.y, t: -i * 0.16 });
    K.toast($('toast'), ''); $('toast').innerHTML = noise + '<small>' + (out.kind === 'frog' ? 'Now it is a ' + R.name(a) + '!' : out.says) + '</small>';
    out.orders.forEach(function (o) { var q = orderAt(o); K.burst(puffs, q.x, lay.gy + lay.gh * 0.8, 10, ['#6bcf6a', '#fff'], lay.cell * 2, lay.cell * 0.05, 0); });
    if (out.kind === 'duck') g.nests.forEach(function (n) { bounce[n.id] = -0.2; });
    if (out.kind === 'pig') { bounce[g.board[out.to].id] = 0; glide.push({ id: g.board[out.to].id, x: p.x, y: p.y, t: 0 }); }
    if (out.kind === 'elephant' || out.kind === 'frog') K.burst(puffs, mid.x, mid.y, 18, ['#fff', '#ffe27a', '#ffb1d0'], lay.cell * 2.6, lay.cell * 0.055, lay.cell);
    if (out.fresh) { save.book = g.book.slice(); store(); K.sfx('fresh'); say(p.x, p.y - lay.cell * 1.18, '📖 +' + out.points, '#ffe27a', 15); }
    hud();
    return out;
  }
  var NOISE = { cow: 'Mooo!', duck: 'Quack!', pig: 'Oink!', cat: 'Meow!', sheep: 'Baaa!', frog: 'Ribbit!', elephant: 'Toooot!', bee: 'Buzzz!' };
  function say(x, y, s, color, size) { words.push({ x: Math.max(60, Math.min(st.w - 60, x)), y: y, s: s, color: color, size: size, t: 0 }); }

  // ---------- dragging ----------
  var cv = $('stage'), pid = null;
  cv.addEventListener('pointerdown', function (e) {
    if (mode !== 'play' || pid !== null) return;
    var t = under(e.clientX, e.clientY), a = t && (t.cell !== undefined ? g.board[t.cell] : t.nest !== undefined ? g.nests[t.nest] : null);
    if (!a) return;
    pid = e.pointerId; try { cv.setPointerCapture(pid); } catch (x) { /* already gone */ }
    drag = { from: t, a: a, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, moved: false, lift: e.pointerType === 'mouse' ? 0.4 : 0.75, t: 0 }; K.sfx('pick', 1.3 - a.size * 0.12);
  });
  cv.addEventListener('pointermove', function (e) { if (e.pointerId !== pid || !drag) return; drag.x = e.clientX; drag.y = e.clientY; if (Math.hypot(drag.x - drag.x0, drag.y - drag.y0) > 9) drag.moved = true; });
  function target() { return under(drag.x, drag.y - (drag.moved ? lay.cell * drag.lift * 0.35 : 0)); }
  function up(e) {
    if (e.pointerId !== pid) return;
    pid = null; var d = drag; if (!d) return;
    var t = target(), out = null; drag = null;
    if (e.type !== 'pointerup' || mode !== 'play') return;
    if (!d.moved) { if (d.from.nest !== undefined) { var free = g.board.indexOf(null); if (free >= 0) out = act(d.from, { cell: free }); if (out) glide.push({ id: d.a.id, x: nestAt(d.from.nest).x, y: nestAt(d.from.nest).y, t: 0 }); else K.sfx('no'); } else speak(d.from.cell); return; }
    if (t && t.nest === undefined) out = act(d.from, t);
    if (!out) { glide.push({ id: d.a.id, x: d.x, y: d.y + lay.cell * 0.2, t: 0 }); if (t && t.nest === undefined && t.cell !== d.from.cell) K.sfx('no'); }
  }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

  // ---------- every frame ----------
  function ease(t) { return 1 - Math.pow(1 - t, 3); }
  function squash(a, dt) {        // a soft landing, then a slow breath
    var b = bounce[a.id];
    if (b !== undefined) { b += dt; if (b > 0.5) delete bounce[a.id]; else bounce[a.id] = b; if (b < 0) return 0; return 1 + Math.sin(b * 25) * 0.22 * (1 - b / 0.5); }
    return 1 + Math.sin(time * 2.6 + a.id * 1.9) * 0.018;
  }
  function animal(c, a, x, y, wide, dt, mood) {
    for (var i = 0; i < glide.length; i++) if (glide[i].id === a.id) { var k = ease(glide[i].t); x = glide[i].x + (x - glide[i].x) * k; y = glide[i].y + (y - glide[i].y) * k; }
    var s = squash(a, dt); if (s) D.put(c, a, x, y, wide, s, mood || (bounce[a.id] !== undefined ? 'glee' : 'ok'));
  }
  function frame(dt) {
    time += dt;
    var c = st.ctx, i;
    if (dirty) backdrop();
    st.paint();
    if (!g) { title(c); return; }
    if (shown !== g.score) { shown += Math.ceil((g.score - shown) * Math.min(1, dt * 9)); K.text($('score'), shown.toLocaleString('en')); }
    for (i = glide.length - 1; i >= 0; i--) { glide[i].t += dt * 5.5; if (glide[i].t >= 1) glide.splice(i, 1); }
    var L = lay, to = drag && drag.moved ? target() : null, held = drag && drag.moved ? drag.a : null, preview = null;
    for (i = 0; i < 3; i++) customer(c, i, dt, held);
    for (i = leaving.length - 1; i >= 0; i--) { var l = leaving[i]; l.t += dt * 1.3; if (l.t >= 1) { leaving.splice(i, 1); continue; } var o = orderAt(l.i); c.globalAlpha = 1 - l.t * l.t; c.drawImage(D.guest(l.guest, l.mood), o.x - 40, L.gy + L.gh - 74 - Math.abs(Math.sin(l.t * 9)) * 14, 80, 75); if (l.a) D.put(c, l.a, o.x, L.gy + L.gh * 0.62 - l.t * 30, L.gw * 0.62, 1, 'glee', false); c.globalAlpha = 1; }
    // the field
    for (i = 0; i < 16; i++) {
      var a = g.board[i], x = L.x + (i % 4) * L.cell, y = L.y + (i >> 2) * L.cell, can = held && a && a !== held && R.fits(held, a), on = to && to.cell === i;
      if (can || (on && !a)) { c.fillStyle = on ? 'rgba(255,240,150,.85)' : 'rgba(255,255,255,' + (0.32 + 0.16 * Math.sin(time * 6)) + ')'; K.box(c, x + 3, y + 3, L.cell - 6, L.cell - 6, 14); c.fill(); }
      if (can && on) preview = R.mix(held, a);
    }
    for (i = 0; i < 16; i++) { var b = g.board[i]; if (!b || b === held) continue; var p = spot(i), can2 = R.canSpeak(g, i); animal(c, b, p.x, p.y, L.cell * 1.02, dt); if (bounce[b.id] === undefined || bounce[b.id] >= 0) D.badge(c, L.x + (i % 4 + 1) * L.cell - 14, L.y + (i >> 2) * L.cell + 14, 10, b.size); if (can2) D.note(c, L.x + (i % 4) * L.cell + 15, L.y + (i >> 2) * L.cell + 15 + Math.sin(time * 4 + i) * 1.5, 13); }
    for (i = rings.length - 1; i >= 0; i--) { var ri = rings[i]; ri.t += dt * 1.4; if (ri.t >= 1) { rings.splice(i, 1); continue; } if (ri.t > 0) { c.globalAlpha = 1 - ri.t; c.strokeStyle = '#fff'; c.lineWidth = 6 * (1 - ri.t) + 1; c.beginPath(); c.arc(ri.x, ri.y, L.cell * (0.4 + ri.t * 2.6), 0, 7); c.stroke(); } }
    c.globalAlpha = 1;
    // nests and gate
    for (i = 0; i < 3; i++) { var n = nestAt(i); D.nest(c, n.x, n.y, L.tw * 0.94); if (g.nests[i] && g.nests[i] !== held) animal(c, g.nests[i], n.x, n.y + 2, Math.min(L.cell, L.tw) * 1.12, dt); }
    D.gate(c, L.gx + 3.5 * L.tw, L.ty + L.th * 0.9, L.tw * 0.78, held && to && to.gate && drag.from.cell !== undefined);
    if (held) {
      drag.t += dt; var hx = drag.x, hy = drag.y - L.cell * drag.lift + L.cell * 0.5, show = preview || held;
      K.oval(c, drag.x, hy + 8, L.cell * 0.32, L.cell * 0.08, 'rgba(20,70,30,.22)');
      if (preview) { c.fillStyle = 'rgba(255,255,255,.94)'; var w = L.cell * 1.25, py = hy - L.cell * 1.75, px = Math.max(w / 2 + 4, Math.min(st.w - w / 2 - 4, hx)); K.box(c, px - w / 2, py, w, L.cell * 1.08, 20); c.fill(); c.beginPath(); c.moveTo(px - 10, py + L.cell * 1.07); c.lineTo(px + 10, py + L.cell * 1.07); c.lineTo(px, py + L.cell * 1.07 + 12); c.fill(); D.put(c, show, px, py + L.cell * 1.0, L.cell * 1.02, 1, 'glee', false); D.badge(c, px + w / 2 - 13, py + 13, 10, show.size); }
      D.put(c, held, hx, hy, L.cell * 1.12, 1 + Math.sin(drag.t * 12) * 0.03, 'ok', false);
    }
    K.puffs(c, puffs, dt);
    if (mode === 'play' && !drag) helper(c, dt);
    c.textAlign = 'center'; c.lineJoin = 'round';
    for (i = words.length - 1; i >= 0; i--) { var q = words[i]; q.t += dt * 0.95; if (q.t >= 1) { words.splice(i, 1); continue; } c.globalAlpha = Math.min(1, 2.4 - q.t * 2.4); c.font = '900 ' + q.size + 'px ui-rounded, system-ui, sans-serif'; c.strokeStyle = 'rgba(40,50,60,.75)'; c.lineWidth = 5; c.strokeText(q.s, q.x, q.y - ease(q.t) * 26); c.fillStyle = q.color; c.fillText(q.s, q.x, q.y - ease(q.t) * 26); }
    c.globalAlpha = 1;
  }
  // ---------- the helper: a hand plays the first order with a new player, and later shows the first voice ----------
  function helpMove() {
    var o = g.orders[0], i, at = function (f) { for (var n = 0; n < 16; n++) if (g.board[n] && f(g.board[n], n)) return n; return -1; };
    if (save.helped) { i = save.spoke ? -1 : at(function (a, n) { return R.canSpeak(g, n); }); return i < 0 ? null : { a: spot(i), tap: true }; }
    i = at(function (a) { return R.wants(o, a); }); if (i >= 0) return { a: spot(i), b: { x: orderAt(0).x, y: lay.gy + lay.gh * 0.55 } };
    var b = at(function (a) { return a.size === 1 && a.body === o.body; });
    var h = -1, n = -1; g.nests.forEach(function (a, k) { if (a.head === o.head) h = k; if (a.body === o.body) n = k; });
    if (b >= 0 && h >= 0) return { a: nestAt(h), b: spot(b) };
    if (b >= 0) { i = at(function (a, k) { return a.size === 1 && a.head === o.head && k !== b; }); return i < 0 ? null : { a: spot(i), b: spot(b) }; }
    i = g.board[5] ? g.board.indexOf(null) : 5; return n >= 0 && i >= 0 ? { a: nestAt(n), b: spot(i) } : null;
  }
  function helper(c, dt) {
    idle += dt; if (idle < 0.7) return;
    var m = helpMove(); if (!m) return;
    helpT += dt; var t = helpT % (m.tap ? 1.7 : 2.6), up3 = lay.cell * 0.35, k = m.tap ? 0 : K.ease(t, 0.6, 1.6), x = m.a.x + ((m.b || m.a).x - m.a.x) * k, y = m.a.y - up3 + ((m.b || m.a).y - m.a.y) * k, end = m.tap ? 1 : 1.7;
    if (!m.tap && k > 0) { c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 5; c.setLineDash([1, 12]); c.lineCap = 'round'; c.beginPath(); c.moveTo(m.a.x, m.a.y - up3); c.lineTo(x, y); c.stroke(); c.setLineDash([]); }
    K.hand(c, x, y, 84, t < end ? K.ease(t, 0.3, 0.5) : 1 - K.ease(t, end, end + 0.2), K.ease(t, 0, 0.25) * (1 - K.ease(t, end + 0.2, end + 0.6)));
  }
  function customer(c, i, dt, held) {
    var o = g.orders[i], L = lay, p = orderAt(i), k = comes[i] = Math.min(1, comes[i] + dt * 2.4); if (k <= 0) return;
    var up2 = (1 - ease(k)) * 60, part = o.left / o.time, low = o.left <= 3, w = L.gw - 8, bh = L.gh * 0.62, x = p.x - w / 2, y = L.gy + up2 * 0.4, yes = held && R.wants(o, held), gs = Math.min(74, L.gh * 0.52);
    c.globalAlpha = Math.max(0, k);
    c.drawImage(D.guest(o.guest, low ? 'cross' : 'ok'), p.x - w * 0.5, L.gy + L.gh - gs * 0.93 + up2, gs, gs * 0.93);
    c.fillStyle = yes ? '#fff3a8' : '#fff'; K.box(c, x, y, w, bh, 18); c.fill(); c.beginPath(); c.moveTo(x + w * 0.2, y + bh - 1); c.lineTo(x + w * 0.4, y + bh - 1); c.lineTo(x + w * 0.24, y + bh + 11); c.fill();
    if (yes) { c.strokeStyle = '#ffb52e'; c.lineWidth = 4; K.box(c, x, y, w, bh, 18); c.stroke(); }
    var wide = Math.min(w * 0.86, bh * 1.08); D.put(c, { head: o.head, body: o.body, size: 4 }, p.x, y + bh * 0.95, wide, 1 + (yes ? Math.sin(time * 12) * 0.05 : 0), yes ? 'glee' : 'ok', false); D.badge(c, x + w - 14, y + 14, 11, o.size);
    // turns left: a bar and a number
    var bx = p.x - w * 0.02, by = L.gy + L.gh - 25 + up2, bw = w * 0.5;
    c.fillStyle = 'rgba(30,60,40,.45)'; K.box(c, bx, by, bw, 22, 11); c.fill(); c.fillStyle = low ? '#ef5f5f' : part < 0.5 ? '#ffb52e' : '#6bcf6a'; K.box(c, bx + 3, by + 3, Math.max(16, (bw - 6) * part), 16, 8); c.fill();
    c.fillStyle = '#fff'; c.font = '900 14px ui-rounded, system-ui, sans-serif'; c.textAlign = 'center'; c.fillText(g.doze ? 'z' + 'zz'.slice(0, g.doze - 1) : o.left, bx + bw / 2, by + 16); if (g.honey) D.coin(c, x + 15, y + 15, 12); c.globalAlpha = 1;
  }

  // The title is the whole idea in one picture: this and that become something else.
  var SHOW = [['cow', 'duck'], ['elephant', 'bee'], ['cat', 'frog'], ['duck', 'cow'], ['pig', 'elephant'], ['bee', 'sheep'], ['frog', 'cat'], ['sheep', 'pig']];
  function title(c) {
    var w = st.w, h = st.h, U = Math.min(w / 390, h / 760, 1.5), n = Math.floor(time / 3.2) % SHOW.length, t = time % 3.2, a = SHOW[n][0], b = SHOW[n][1], y = h * (h < 620 ? 0.57 : 0.62), k = Math.min(1, Math.max(0, (t - 0.7) / 0.35)), gap = 88 * U * (1 - k * k);
    if (k < 1) { D.put(c, { head: a, body: a, size: 2 }, w / 2 - gap, y - Math.sin(k * 3.14) * 40 * U, 200 * U, 1 + Math.sin(time * 7) * 0.02); D.put(c, { head: b, body: b, size: 2 }, w / 2 + gap, y, 200 * U, 1 + Math.sin(time * 7 + 1) * 0.02); return; }
    var q = t - 1.05, s = 1 + Math.sin(q * 20) * 0.2 * Math.max(0, 1 - q * 1.8), m = { head: a, body: b, size: 4 };
    c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); for (var i = 0; i < 12; i++) { var g0 = i * 0.5236 + time * 0.25; c.moveTo(w / 2, y - 75 * U); c.arc(w / 2, y - 75 * U, 150 * U * Math.min(1, q * 6), g0, g0 + 0.26); } c.fill();
    D.put(c, m, w / 2, y + 8 * U, 225 * U, s, 'glee');
    c.font = '900 ' + 26 * U + 'px ui-rounded, system-ui, sans-serif'; c.textAlign = 'center'; c.lineJoin = 'round'; c.strokeStyle = 'rgba(40,70,40,.7)'; c.lineWidth = 6; c.strokeText(R.name(m) + '!', w / 2, y + 48 * U); c.fillStyle = '#ffe27a'; c.fillText(R.name(m) + '!', w / 2, y + 48 * U);
  }

  // ---------- the book: every head on every body ----------
  function book() {
    mode = 'book'; K.show('book'); K.text($('bookTitle'), save.book.length + '/64');
    var s = Math.min(56, (Math.min(st.w, 460) - 62) / 8), cv2 = $('bookPic'), c = cv2.getContext('2d'), d = Math.min(3, (window.devicePixelRatio || 1) * 1.5);
    cv2.width = s * 8 * d; cv2.height = s * 8 * d; cv2.style.width = cv2.style.height = s * 8 + 'px'; c.scale(d, d);
    R.KINDS.forEach(function (h, i) { R.KINDS.forEach(function (b, j) {
      var a = { head: h, body: b, size: 4 }, know = save.book.indexOf(R.name(a)) >= 0;
      c.fillStyle = know ? '#d5f2bf' : '#efe6d6'; K.box(c, j * s + 1.5, i * s + 1.5, s - 3, s - 3, 10); c.fill();
      if (know) D.put(c, a, (j + 0.5) * s, (i + 0.92) * s, s * 0.95, 1, 'ok', false);
      else { c.fillStyle = '#c9bca6'; c.font = '900 ' + s * 0.45 + 'px ui-rounded, system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('?', (j + 0.5) * s, (i + 0.66) * s); }
    }); });
  }

  // Under the book: what the voices do.
  R.KINDS.forEach(function (k) {
    var row = document.createElement('div'), cv3 = document.createElement('canvas'), p = document.createElement('p'), b = document.createElement('b');
    cv3.width = 140; cv3.height = 124; D.draw(cv3.getContext('2d'), { head: k, body: k }, 'glee');
    b.textContent = NOISE[k]; p.appendChild(b); p.appendChild(document.createTextNode(' ' + R.VOICE[k])); row.appendChild(cv3); row.appendChild(p); $('voices').appendChild(row);
  });

  $('playBtn').addEventListener('click', start); $('againBtn').addEventListener('click', start);
  $('homeBtn').addEventListener('click', home); $('backBtn').addEventListener('click', home);
  $('bookBtn').addEventListener('click', book); $('closeBook').addEventListener('click', home);
  K.muteButton($('muteBtn'));
  st.fit(); home();
  K.loop(frame, st).start();
  window.__game = { game: function () { return g; }, lay: function () { return lay; }, stage: st, mode: function () { return mode; }, spot: spot, nestAt: nestAt, orderAt: orderAt };
  // For squad battles (shared/battle.js): the score right now, null when no round is going on.
  window.RoundNow = function () { return mode === 'play' && g ? g.score : null; };
})();
