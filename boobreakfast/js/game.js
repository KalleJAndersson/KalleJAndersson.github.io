/* Boo & Breakfast: screens, dragging, the domino on screen, the guests. Rules in rules.js, pictures in things.js and house.js. */
(function () {
  'use strict';
  var R = window.Rules, K = window.PlayKit, D = window.Draw, H = window.House, LEVELS = window.LEVELS, N = 42;
  var $ = function (id) { return document.getElementById(id); };
  var st = K.stage($('stage')), P = {}, g = null, round = null, held = false, dirty = true;
  var secs = 0, view = {}, gone = [], puffs = [], words = [], drag = null, chain = null, seats = [], ended = 0, ghost = null, bounce = {}, idle = 0, fresh = 0, pop = 0, warned = false;

  K.sounds({
    tap: [['sine', 520, 700, 0.08, 0.2]], drop: [['triangle', 300, 220, 0.07, 0.16]], no: [['triangle', 180, 150, 0.12, 0.2]],
    merge: [['triangle', 523, 784, 0.14, 0.2], ['sine', 1046, 1568, 0.2, 0.08, 0.03]], moon: [['sine', 1320, 1760, 0.22, 0.12]], serve: [['triangle', 659, 659, 0.1, 0.2], ['triangle', 880, 880, 0.1, 0.2, 0.09], ['sine', 1318, 1318, 0.3, 0.14, 0.18]],
    boo: [['sine', 300, 620, 0.35, 0.18], ['sine', 620, 260, 0.45, 0.16, 0.3]], cat: [['sawtooth', 640, 420, 0.22, 0.05], ['sine', 700, 430, 0.24, 0.12]],
    win: [['triangle', 392, 392, 0.14, 0.2], ['triangle', 523, 523, 0.14, 0.2, 0.13], ['triangle', 659, 659, 0.14, 0.2, 0.26], ['triangle', 784, 784, 0.5, 0.22, 0.39]], lose: [['triangle', 330, 311, 0.25, 0.18], ['triangle', 262, 220, 0.5, 0.18, 0.24]]
  });

  function pictures(list) {      // things in a row, for the twist cards
    var cv = document.createElement('canvas'), n = list.length; cv.width = n * 144; cv.height = 150; cv.style.width = Math.min(300, n * 62) + 'px';
    var c = cv.getContext('2d'); c.scale(2, 2);
    list.forEach(function (f, i) { c.save(); c.translate(36 + i * 72, 37); c.scale(0.66, 0.66); if (typeof f === 'string') { c.fillStyle = '#7a4fb0'; c.font = '900 50px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(f, 0, 0); } else f(c); c.restore(); });
    return cv;
  }
  var L = window.Things.list;
  function webbed(c) { L[0][1](c); c.drawImage(D.web(100), -57, -57, 114, 114); }
  var TWISTS = {
    1: function () { return { pic: H.card(0, function () { return false; }, 0), text: 'The house went dark long ago. Look after the guests and it comes back, one thing at a time.' }; },
    2: function () { return { pic: pictures([L[0][0], L[0][1], L[0][2], L[0][3]]), text: 'Line them up and one merge sets off the next. Every extra one gives a moon 🌙 back.' }; },
    4: function () { return { pic: pictures([webbed, '+', L[0][1]]), text: 'Stuck in a cobweb? Put the same thing on top.' }; },
    5: function () { return { pic: pictures([window.Things.trunk, '›', L[1][0]]), text: 'A trunk! It has other things in it.' }; },
    10: function () { return { pic: pictures([window.Things.cat]), text: 'The cat lies where it likes. Merge next to it and it moves.' }; },
    17: function () { return { pic: pictures([function (c) { c.drawImage(D.ghost(100), -57, -57, 114, 114); }]), text: 'A cheeky ghost swaps two things every ten taps.' }; }
  };
  function has(n) { return kit.starsOf(n) > 0; }
  function papers() { return kit.extra.papers || (kit.extra.papers = [0, 1, 2, 3, 1]); }

  var kit = window.LevelKit.create({
    levels: 30, extra: 6, gate: 63, word: 'Night', zones: ['The hall', 'The kitchen', 'The library', 'The bedroom', 'The attic'], dailyLabel: 'Full moon',
    hud: '<span id="moons"></span>',
    twist: function (n) { return TWISTS[n] && TWISTS[n](); },
    badges: [
      { id: 'open', icon: '🗝️', name: 'Open for business: your first night', test: function (r) { return r.won; } },
      { id: 'domino', icon: '🁫', name: 'A domino of three merges', test: function (r) { return r.best >= 3; } },
      { id: 'domino4', icon: '💫', name: 'A domino of four merges', test: function (r) { return r.best >= 4; } },
      { id: 'room', icon: '🏚️', name: 'A whole room is back', test: function (r, k) { for (var z = 0; z < 5; z++) { var all = true; for (var i = 1; i <= 6; i++) if (!k.starsOf(z * 6 + i)) all = false; if (all) return true; } return false; } },
      { id: 'moons', icon: '🌕', name: '25 moons back in one night', test: function (r) { return r.got >= 25; } },
      { id: 'house', icon: '🏰', name: 'The whole house is back', test: function (r, k) { return k.won() >= 30; } },
      { id: 'daily', icon: '📅', name: 'Five full moons', test: function (r, k) { return k.save.dailies >= 5; } },
      { id: 'expert', icon: '🎓', name: 'An expert night', test: function (r) { return r.won && r.round.extra; } }
    ],
    home: function () { g = null; drag = null; dirty = true; pop = fresh ? 1.2 : 0; puffs = []; words = []; },
    start: function (r, wait) {
      round = r; held = wait;
      var x = r.extra ? r.n - 30 : 0, l = r.daily ? [120, 0, 0] : LEVELS[r.n - 1];
      g = R.create({ n: r.n, extra: x, daily: !!r.daily, seed: r.seed, moons: l[0], s2: l[1], s3: l[2] });
      secs = 0; view = {}; gone = []; puffs = []; words = []; drag = chain = ghost = null; seats = [0, 0, 0].map(function (v, i) { return { t: -0.25 * i, id: 0, happy: 0 }; }); ended = 0; bounce = {}; idle = 0; warned = false; fresh = 0; dirty = true;
      hud();
    }
  });

  // ---------- where everything goes ----------
  function place() {
    var w = st.w, h = st.h; P.top = 58; P.W = Math.min(w, 560);
    var gh = Math.max(118, Math.min(190, h * 0.205)), bar = 34;
    P.cell = Math.floor(Math.min((P.W - 26) / 6, (h - P.top - gh - bar - 46) / 7));
    var used = P.top + gh + bar + P.cell * 7 + 44, slack = Math.max(0, h - used);
    P.gh = gh + Math.min(40, slack * 0.4); P.deskY = P.top + P.gh; P.barY = P.deskY + 8 + (bar) / 2 + Math.min(10, slack * 0.1);
    P.bx = (w - P.cell * 6) / 2; P.by = P.barY + bar / 2 + 12 + Math.max(0, h - P.barY - bar / 2 - 12 - P.cell * 7 - 16) * 0.4;
    P.x0 = (w - P.W) / 2; P.sw = P.W / 3; P.gs = Math.min(P.gh * 0.62, P.sw * 0.7); P.size = P.cell * 0.86;
    // the house on the title: between the name and the buttons
    var top = $('title').querySelector('h1').getBoundingClientRect().bottom || h * 0.2, low = $('playBtn').getBoundingClientRect().top || h * 0.7;
    if ($('title').classList.contains('show')) { P.hTop = top; P.hLow = low; }
    top = P.hTop || h * 0.2; low = P.hLow || h * 0.72;
    var k = Math.min((low - top - 14) / 496, (w - 34) / 410, 1.5); P.house = { k: k, x: w / 2 - 181 * k, y: low - 8 - 426 * k };
    if (P.house.y - 70 * k > top + 40) P.house.y -= (P.house.y - 70 * k - top) * 0.4;
  }
  st.onfit = function () { dirty = true; K.dropPics(); };
  function cx(i) { return P.bx + (i % 6 + 0.5) * P.cell; }
  function cy(i) { return P.by + (Math.floor(i / 6) + 0.5) * P.cell; }
  function cellAt(x, y) { var a = Math.floor((x - P.bx) / P.cell), b = Math.floor((y - P.by) / P.cell); return a >= 0 && a < 6 && b >= 0 && b < 7 ? b * 6 + a : -1; }
  function seatAt(x, y) { return y > P.top - 4 && y < P.deskY + 6 && x > P.x0 && x < P.x0 + P.W ? Math.floor((x - P.x0) / P.sw) : -1; }
  function hud() { K.text($('moons'), '🌙 ' + g.moon); kit.info((round.daily ? '📅 ' : '🛎️ ') + g.served + ' / ' + g.plan.orders); }

  // ---------- moves ----------
  function word(t, x, y, color, size) { words.push({ t: t, x: x, y: y, a: 0, color: color || '#fff', size: size || 26 }); }
  function busy() { return !g || held || g.over || chain || kit.busy(); }
  function tapBox(i) {
    var id = g.cells[i].id, to = R.tap(g, i);
    bounce[id] = 0.3;
    if (to < 0) { K.sfx('no'); kit.toast(g.moon < 1 ? 'No moons left' : 'No room!'); check(); return; }
    K.sfx('tap', 0.95 + Math.random() * 0.1); K.buzz(8);
    var it = g.cells[to]; view[it.id] = { x: cx(i), y: cy(i), k: 0.3, v: 0 };
    var h = R.haunt(g); if (h) { ghost = { t: 0, a: h[0], b: h[1] }; K.sfx('boo'); }
    if (g.moon === 5) kit.toast('5 moons left');
    hud(); check();
  }
  function land(at, spots) {      // something new at `at`
    var it = g.cells[at], n = spots.length;
    view[it.id] = { x: cx(at), y: cy(at), k: 1.35, v: 0 };
    K.burst(puffs, cx(at), cy(at), 8 + n * 5, ['#ffe28a', '#fff', '#c9a6ff', '#8fe0ff'], 120 + n * 45, 4 + n, 160);
    K.sfx('merge', Math.pow(1.122, (it.t - 1) + (n - 1) * 2)); K.buzz(10 + n * 8);
    if (n > 1) { K.sfx('moon', 1 + n * 0.08); word('+1 🌙'.replace(' 🌙', ''), cx(at) + 18, cy(at) - P.cell * 0.5, '#ffe28a', 24); words[words.length - 1].moon = true; }
  }
  function drop(a, b) {
    var how = R.can(g, a, b), one = g.cells[a], two = g.cells[b];
    if (!how) { K.sfx('no'); return; }
    R.move(g, a, b); idle = 0;
    if (how !== 'merge') { K.sfx('drop'); return; }
    gone.push({ c: one.c, t: one.t, x: view[one.id] ? view[one.id].x : cx(b), y: view[one.id] ? view[one.id].y : cy(b), tx: cx(b), ty: cy(b), a: 0 });
    delete view[one.id]; delete view[two.id];
    if (kit.extra.merges === undefined || kit.extra.merges < 9) kit.extra.merges = (kit.extra.merges || 0) + 1;
    chain = { at: b, spots: [b], t: 0.2 }; land(b, chain.spots);
  }
  function step(dt) {
    chain.t -= dt; if (chain.t > 0) return;
    var from = chain.at, was = g.cells[from], to = R.react(g, from);
    if (to >= 0) {
      gone.push({ c: was.c, t: was.t, x: cx(from), y: cy(from), tx: cx(to), ty: cy(to), a: 0 }); delete view[was.id];
      chain.at = to; chain.spots.push(to); chain.t = 0.2; land(to, chain.spots); hud();
      return;
    }
    var n = chain.spots.length, cats = R.wake(g, chain.spots);
    if (cats.length) K.sfx('cat');
    if (n > 1) word(['', '', 'Domino!', 'Domino x3!', 'Domino x4!'][n], cx(chain.at), cy(chain.at) - P.cell * 0.9, '#ffcf4a', n > 2 ? 34 : 26);
    chain = null; check();
  }
  function serve(s) {
    if (!g.seats[s] || g.over) return;
    var old = g.seats[s], f = R.find(g, s), ids = f.map(function (i) { return i < 0 ? null : { it: g.cells[i], i: i }; }), x = P.x0 + (s + 0.5) * P.sw;
    if (!R.serve(g, s)) { K.sfx('no'); seats[s].shake = 0.4; return; }
    ids.forEach(function (o, k) { gone.push({ c: o.it.c, t: o.it.t, x: cx(o.i), y: cy(o.i), tx: x, ty: P.deskY - P.gs * 0.4, a: -k * 0.35, slow: true }); delete view[o.it.id]; });
    seats[s].old = old.who; seats[s].happy = 1.1; seats[s].t = -1.1; idle = 0;
    K.sfx('serve'); K.buzz([12, 40, 18]);
    hud(); check();
  }
  function check() {
    if (g.over && !ended) { ended = 1.5; K.sfx('win'); return; }
    if (!g.over && !chain && R.stuck(g) && !ended) { ended = 1.6; g.over = true; kit.toast('Out of moons'); K.sfx('lose'); }
  }
  function finish() {
    var won = g.won, first = won && !round.daily && !kit.starsOf(round.n) && round.n <= 30, n = round.n, left = g.moon, need = R.stars(g) === 2 ? g.s3 : g.s2;
    var res = { won: won, stars: R.stars(g), secs: secs, points: g.served * 100 + (won ? left * 50 : 0), best: g.best, got: g.got,
      title: won ? round.daily ? 'What a night!' : first ? 'Look what is back!' : 'Good night!' : 'Out of moons', quip: '' };
    if (won && round.daily) res.quip = 'Every guest is asleep. ' + left + ' 🌙 left.';
    else if (won) {
      res.quip = (first ? 'In the ' + H.where(n) + ': ' + H.what(n) + '. ' : '') + (res.stars === 3 ? left + ' 🌙 left.' : left + ' 🌙 left. ' + need + ' gives ' + (res.stars + 1) + ' stars.');
      if (n <= 30) { var z = Math.floor((n - 1) / 6); res.pic = H.card(z, function (i) { return has(i) || i === n; }, papers()[z]); }
      if (first) fresh = n;
    } else res.quip = g.served + ' of ' + g.plan.orders + ' guests got what they wanted. Dominoes give moons back.';
    kit.finish(res);
  }

  // ---------- input ----------
  var cv = $('stage');
  cv.addEventListener('pointerdown', function (e) {
    if (busy() || drag) return;
    var i = cellAt(e.clientX, e.clientY), s = seatAt(e.clientX, e.clientY);
    if (s >= 0 && s < 3) { serve(s); return; }
    if (i < 0 || !g.cells[i]) return;
    var c = g.cells[i];
    if (!R.movable(c)) { bounce[c.id] = 0.3; if (c.k === 'cat') K.sfx('cat', 1, 0.6); else K.sfx('no', 1, 0.5); return; }
    drag = { i: i, id: c.id, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, far: false, p: e.pointerId, over: -1, run: [] };
    try { cv.setPointerCapture(e.pointerId); } catch (x) { /* fine */ }
  });
  cv.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.p) return;
    drag.x = e.clientX; drag.y = e.clientY;
    if (!drag.far && Math.hypot(drag.x - drag.sx, drag.y - drag.sy) > 9) drag.far = true;
    var o = cellAt(drag.x, drag.y - lift());
    if (o !== drag.over) { drag.over = o; drag.run = o >= 0 && drag.far ? R.preview(g, drag.i, o) : []; }
  });
  function lift() { return st.w < 700 ? P.cell * 0.25 : 0; }   // a finger hides what is under it
  function up(e) {
    if (!drag || e.pointerId !== drag.p) return;
    var d = drag; drag = null;
    if (busy() || !g.cells[d.i] || g.cells[d.i].id !== d.id) return;
    if (!d.far) { if (g.cells[d.i].k === 'box') tapBox(d.i); else bounce[d.id] = 0.3; return; }
    view[d.id] = { x: d.x, y: d.y - lift(), k: 1.1, v: 0 };
    var s = seatAt(d.x, d.y);
    if (s >= 0 && s < 3) { serve(s); return; }
    var o = cellAt(d.x, d.y - lift());
    if (o >= 0 && o !== d.i) drop(d.i, o);
  }
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', function () { drag = null; });
  $('title').addEventListener('click', function (e) {      // tap a room that is back: new wallpaper
    if (e.target.closest('button')) return;
    var x = (e.clientX - P.house.x) / P.house.k, y = (e.clientY - P.house.y) / P.house.k;
    H.place.forEach(function (p, z) {
      if (x < p[0] || x > p[0] + H.RW || y < p[1] || y > p[1] + H.RH) return;
      var any = false; for (var i = 1; i <= 6; i++) if (has(z * 6 + i)) any = true;
      if (!any) { K.sfx('boo', 1.2, 0.6); return; }
      papers()[z] = (papers()[z] + 1) % H.papers; kit.put(); dirty = true; K.sfx('drop');
      K.burst(puffs, e.clientX, e.clientY, 10, ['#ffe28a', '#fff', '#c9a6ff'], 120, 4, 100);
    });
  });

  // ---------- drawing ----------
  function drawTitle(c, dt, time) {
    if (dirty) { place(); st.still(function (b) { var first = !kit.save.plays; D.title(b, st.w, st.h, P.house, first ? function () { return true; } : has, papers()); }); dirty = false; }
    st.paint();
    var h = P.house, gs = 46 * h.k + 14, t = time * 0.35;
    // the ghost who runs the place floats by, behind nothing, always smiling
    D.put(c, D.ghost(gs), st.w / 2 + Math.sin(t) * (st.w > 700 ? 330 : st.w * 0.36), h.y + 40 * h.k + Math.sin(t * 2.7) * 16, 1, Math.sin(t * 2) * 0.15);
    if (pop > 0 && fresh) {
      pop -= dt; var z = Math.floor((fresh - 1) / 6), p = H.place[z];
      if (pop > 0.9 && Math.random() < 0.6) K.burst(puffs, h.x + (p[0] + Math.random() * H.RW) * h.k, h.y + (p[1] + Math.random() * H.RH) * h.k, 4, ['#ffe28a', '#fff'], 90, 4, 60);
      if (pop <= 0) fresh = 0;
    }
    K.puffs(c, puffs, dt);
  }
  function drawBar(c) {
    var w = Math.min(P.cell * 6, 420), x = (st.w - w) / 2, y = P.barY, k = Math.min(1, g.moon / g.full), size = 24;
    c.fillStyle = 'rgba(20,10,40,.55)'; K.box(c, x, y - 8, w, 16, 8); c.fill();
    if (k > 0.02) { c.fillStyle = '#ffd94f'; K.box(c, x + 2, y - 6, (w - 4) * k, 12, 6); c.fill(); c.fillStyle = 'rgba(255,255,255,.45)'; K.box(c, x + 6, y - 4, Math.max(2, (w - 12) * k), 3, 1.5); c.fill(); }
    if (!round.daily) [[g.s2, 2], [g.s3, 3]].forEach(function (s) { D.put(c, D.star(size, g.moon >= s[0]), x + w * Math.min(1, s[0] / g.full), y); });
    D.put(c, D.moon(38), x, y);
  }
  function drawSeats(c, dt, time) {
    c.save(); c.beginPath(); c.rect(0, 0, st.w, P.deskY - 4); c.clip();
    for (var s = 0; s < 3; s++) {
      var v = seats[s], q = g.seats[s], x = P.x0 + (s + 0.5) * P.sw, size = P.gs, base = P.deskY - size * 0.36;
      if (v.happy > 0) { v.happy -= dt; var j = 1.1 - v.happy; D.put(c, D.guest(v.old, size), x, base - Math.abs(Math.sin(j * 9)) * 16 * (j < 0.7 ? 1 : 0) + (j > 0.7 ? (j - 0.7) * size * 3 : 0)); if (j > 0.25) D.put(c, D.heart(30), x + 4, base - size * 0.5 - j * 34, Math.min(1, j * 2)); }
      if (!held) v.t += dt;
      if (!q || v.happy > 0) continue;
      if (v.shake > 0) v.shake -= dt;
      var inn = K.ease(Math.max(0, v.t), 0, 0.5), ok = !g.over && R.ready(g, s), f = R.find(g, s);
      D.put(c, D.guest(q.who, size), x + (v.shake > 0 ? Math.sin(v.shake * 40) * 5 : 0), base + (1 - inn) * size * 1.2 + (ok ? -Math.abs(Math.sin(time * 6 + s)) * 7 : Math.sin(time * 1.7 + s * 2) * 1.5));
      if (v.t < 0.35) continue;
      var b = Math.min(1, (v.t - 0.35) * 5), iw = Math.min(P.gh * 0.34, P.sw * 0.4), bw = q.want.length * iw + 14, bh = iw + 10, bx = Math.max(P.x0 + s * P.sw + bw / 2 + 2, Math.min(P.x0 + (s + 1) * P.sw - bw / 2 - 2, x)), by = P.top + bh / 2 + 2;
      c.save(); c.translate(bx, by); c.scale(b, b);
      c.fillStyle = ok ? '#c9f5b8' : '#fff'; K.box(c, -bw / 2, -bh / 2, bw, bh, 15); c.fill(); c.beginPath(); c.moveTo(x - bx - 8, bh / 2 - 1); c.lineTo(x - bx + 8, bh / 2 - 1); c.lineTo(x - bx, bh / 2 + 9); c.fill();
      if (ok) { c.strokeStyle = '#3fae5a'; c.lineWidth = 3; K.box(c, -bw / 2, -bh / 2, bw, bh, 15); c.stroke(); }
      q.want.forEach(function (w, i) { var ix = (i - (q.want.length - 1) / 2) * iw; D.put(c, D.item(w.c, w.t, iw * 0.88), ix, 0); if (f[i] >= 0) D.put(c, D.tick(iw * 0.4), ix + iw * 0.3, iw * 0.3); });
      c.restore();
    }
    c.restore();
  }
  function drawBoard(c, dt, time) {
    var i, it, v, over = drag && drag.far ? drag.over : -1, want = [];
    for (i = 0; i < 3; i++) if (g.seats[i]) R.find(g, i).forEach(function (k) { if (k >= 0) want.push(k); });
    if (over >= 0) {
      var how = R.can(g, drag.i, over);
      if (how || over === drag.i) { c.fillStyle = how === 'merge' ? 'rgba(255,217,79,.75)' : 'rgba(255,255,255,.3)'; K.box(c, cx(over) - P.cell / 2 + 2, cy(over) - P.cell / 2 + 2, P.cell - 4, P.cell - 4, 11); c.fill(); }
      if (drag.run.length > 1) {
        c.strokeStyle = '#ffcf4a'; c.lineWidth = 7; c.lineCap = c.lineJoin = 'round'; c.setLineDash([1, 13]); c.lineDashOffset = -time * 50; c.beginPath(); drag.run.forEach(function (k, n) { c[n ? 'lineTo' : 'moveTo'](cx(k), cy(k)); }); c.stroke(); c.setLineDash([]);
        drag.run.slice(1).forEach(function (k) { c.fillStyle = 'rgba(255,217,79,.5)'; K.box(c, cx(k) - P.cell / 2 + 2, cy(k) - P.cell / 2 + 2, P.cell - 4, P.cell - 4, 11); c.fill(); });
      }
    }
    want.forEach(function (k) { c.strokeStyle = '#7be08a'; c.lineWidth = 3; K.box(c, cx(k) - P.cell / 2 + 3, cy(k) - P.cell / 2 + 3, P.cell - 6, P.cell - 6, 10); c.stroke(); });
    for (i = 0; i < N; i++) {
      it = g.cells[i]; if (!it) continue;
      v = view[it.id] || (view[it.id] = { x: cx(i), y: cy(i), k: 0.2, v: 0 });
      if (drag && drag.id === it.id && drag.far) { v.x = drag.x; v.y = drag.y - lift(); continue; }
      var m = Math.min(1, dt * 16); v.x += (cx(i) - v.x) * m; v.y += (cy(i) - v.y) * m;
      v.v += (1 - v.k) * 420 * dt; v.v *= Math.max(0, 1 - 20 * dt); v.k += v.v * dt;
      var k = v.k; if (bounce[it.id] > 0) { bounce[it.id] -= dt; k *= 1 + Math.sin(bounce[it.id] / 0.3 * 3.14) * 0.16; }
      if (it.k === 'box') D.put(c, D.box(it.kinds[0] === 0 ? 0 : 1, P.size * 1.06, bounce[it.id] > 0), v.x, v.y, k);
      else if (it.k === 'cat') D.put(c, D.cat(P.size), v.x, v.y + Math.sin(time * 2) * 0.8, k);
      else { var glow = drag && drag.far && R.same(g.cells[drag.i], it) && i !== drag.i; if (glow) k *= 1.06 + Math.sin(time * 9) * 0.05; D.put(c, D.item(it.c, it.t, P.size), v.x, v.y, k); if (it.web) D.put(c, D.web(P.cell * 0.94), v.x, v.y); }
    }
    for (i = gone.length - 1; i >= 0; i--) { var o = gone[i]; o.a += dt * (o.slow ? 2.4 : 6.5); if (o.a >= 1) { gone.splice(i, 1); if (o.slow) K.burst(puffs, o.tx, o.ty, 12, ['#ff9db4', '#fff', '#ffe28a'], 150, 5, 120); continue; } var a = K.ease(Math.max(0, o.a), 0, 1); D.put(c, D.item(o.c, o.t, P.size), o.x + (o.tx - o.x) * a, o.y + (o.ty - o.y) * a - (o.slow ? Math.sin(a * 3.14) * 40 : 0), o.slow ? 1 : 1 - a * 0.2); }
    if (drag && drag.far && g.cells[drag.i]) { it = g.cells[drag.i]; D.put(c, it.k === 'box' ? D.box(it.kinds[0] === 0 ? 0 : 1, P.size * 1.06) : D.item(it.c, it.t, P.size), drag.x, drag.y - lift(), 1.14); }
    if (ghost) { ghost.t += dt / 1.1; var gt = ghost.t; if (gt >= 1) ghost = null; else { c.globalAlpha = Math.min(1, Math.sin(gt * 3.14) * 1.6); var e = K.ease(gt, 0.1, 0.9); D.put(c, D.ghost(P.cell * 1.15), cx(ghost.a) + (cx(ghost.b) - cx(ghost.a)) * e, cy(ghost.a) + (cy(ghost.b) - cy(ghost.a)) * e - P.cell * 0.4 - Math.sin(gt * 9) * 5); c.globalAlpha = 1; } }
  }
  // The hand that shows a new player what to do, without a word.
  function help(c, dt, time) {
    if (round.n > 2 || round.daily || (kit.extra.merges || 0) > (round.n === 1 ? 3 : 8) || drag || chain || g.over) { idle = drag ? 0 : idle; return; }
    idle += dt; if (idle < (g.taps ? 1.6 : 0.6)) return;
    var t = (time * 0.55) % 1, size = P.cell * 1.3, i, j;
    for (i = 0; i < 3; i++) if (R.ready(g, i)) { K.hand(c, P.x0 + (i + 0.5) * P.sw, P.deskY - P.gs * 0.35, size, t > 0.3 && t < 0.6 ? 1 : 0); return; }
    var best = null; for (i = 0; i < N; i++) for (j = 0; j < N; j++) if (R.can(g, i, j) === 'merge') { var r = R.preview(g, i, j).length; if (!best || r > best[2]) best = [i, j, r]; }
    if (best) { var e = K.ease(t, 0.2, 0.7); K.hand(c, cx(best[0]) + (cx(best[1]) - cx(best[0])) * e, cy(best[0]) + (cy(best[1]) - cy(best[0])) * e, size, t > 0.12 && t < 0.8 ? 1 : 0, t > 0.9 ? 1 - (t - 0.9) * 10 : 1); return; }
    for (i = 0; i < N; i++) if (g.cells[i] && g.cells[i].k === 'box') { K.hand(c, cx(i) + 4, cy(i) + 4, size, t > 0.3 && t < 0.6 ? 1 : 0); return; }
  }
  var loop = K.loop(function (dt, time) {
    var c = st.ctx;
    if (!g) { drawTitle(c, dt, time); return; }
    if (dirty) { place(); st.still(function (b) { D.play(b, st.w, st.h, P); }); dirty = false; }
    if (!held && !g.over && !kit.busy()) secs += dt;
    if (chain) step(dt);
    st.paint(); drawSeats(c, dt, time);
    // the desk's edge in front of the guests
    c.fillStyle = '#8c5a34'; c.fillRect(0, P.deskY - 6, st.w, 14); c.fillStyle = '#b07a48'; c.fillRect(0, P.deskY - 6, st.w, 4);
    drawBar(c); drawBoard(c, dt, time); K.puffs(c, puffs, dt);
    for (var i = words.length - 1; i >= 0; i--) { var w = words[i]; w.a += dt; if (w.a > 1) { words.splice(i, 1); continue; } c.globalAlpha = Math.min(1, (1 - w.a) * 2.5); D.put(c, D.word(w.t, w.size, w.color), Math.max(80, Math.min(st.w - 80, w.x)), w.y - w.a * 34, 0.8 + 0.2 * Math.min(1, w.a * 8)); if (w.moon) D.put(c, D.moon(26), Math.max(80, Math.min(st.w - 80, w.x)) + 28, w.y - w.a * 34); c.globalAlpha = 1; }
    if (!held && !kit.busy()) help(c, dt, time);
    if (ended > 0) { ended -= dt; if (ended <= 0) { finish(); ended = -1; } }
  }, st);
  st.fit(); kit.home(); loop.start();
  window.__game = { state: function () { return g; }, cell: function (i) { return [cx(i), cy(i)]; }, seat: function (i) { return [P.x0 + (i + 0.5) * P.sw, P.deskY - 20]; }, busy: busy, kit: kit };
})();
