/* Going Up? Screens, taps, flying cards and drawing. Rules in rules.js, looks in draw.js, the shuffles in deals.js. */
(function () {
  'use strict';
  var R = window.Rules, K = window.PlayKit, D = window.Draw, N = R.LEVELS.length;
  var $ = function (id) { return document.getElementById(id); };
  var save = K.levels('goingup.v1'), st = K.stage($('stage')), P = {};
  var mode = 'title', level = 1, g = null, dirty = true, time = 0, puffs = [], words = [], fly = [], wrong = [], came = 0, ended = 0, using = false, car = 0, shown = 0, glow = 0, flip = 0;
  var help = 0, idle = 0, show = 0;
  try { help = +localStorage.getItem('goingup.help') || 0; } catch (e) { /* new player */ }

  K.sounds({
    card: [['triangle', 523, 523, 0.12, 0.2], ['sine', 1046, 1046, 0.18, 0.08]], down: [['triangle', 440, 440, 0.12, 0.2], ['sine', 880, 880, 0.18, 0.08]], draw: [['triangle', 300, 200, 0.09, 0.2], ['sine', 700, 500, 0.05, 0.08, 0.05]],
    no: [['triangle', 190, 160, 0.12, 0.2]], key: [['sine', 1320, 1320, 0.1, 0.16], ['sine', 1760, 1760, 0.25, 0.16, 0.09]], express: [['triangle', 784, 1568, 0.18, 0.12]], bag: [['sine', 160, 80, 0.16, 0.3]], deal: [['triangle', 420, 300, 0.05, 0.1]], undo: [['triangle', 500, 300, 0.12, 0.15]],
    win: [['triangle', 523, 523, 0.12, 0.2], ['triangle', 659, 659, 0.12, 0.2, 0.12], ['triangle', 784, 784, 0.12, 0.2, 0.24], ['triangle', 1047, 1047, 0.5, 0.22, 0.36]], lose: [['triangle', 392, 370, 0.2, 0.18], ['triangle', 311, 260, 0.45, 0.18, 0.2]]
  });

  // ---------- where everything goes ----------
  function place() {
    var w = st.w, h = st.h, W = Math.min(w, 660), x0 = (w - W) / 2; P.x0 = x0; P.title = mode === 'title'; P.top = 62;
    P.sw = Math.max(34, Math.min(50, W * 0.1)); P.sx = x0 + 8; P.fh = Math.min(44, (h - P.top - 36) / 13); P.sy = P.top + 14 + Math.max(0, (h - P.top - 36 - P.fh * 13) / 2);
    var left = P.sx + P.sw + 10, right = x0 + W - 6, rows = R.LEVELS[level - 1].rows, wide = 0, first = 99; P.mid = (left + right) / 2;
    if (P.title) { P.mid = w / 2; left = x0; }
    rows.forEach(function (r) { wide = Math.max(wide, r.length + 1); first = Math.min(first, r.search(/\S/)); });
    P.lw = Math.min(100, h * 0.115); P.lh = P.lw * 1.36; P.lx = P.mid; P.ly = h - P.lh / 2 - 30 - Math.min(30, h * 0.02);
    var top = P.top + 6, room = P.ly - P.lh / 2 - 52 - top;
    P.cw = Math.min((right - left) / ((wide - first) / 2) * 0.96, room / 1.36 / (1 + (rows.length - 1) * 0.5), 92); P.dx = (right - left) / ((wide - first) / 2) < P.cw * 1.12 ? (right - left) / (wide - first) : P.cw * 0.56; P.ch = P.cw * 1.36; P.dy = Math.min(P.ch * 0.66, Math.max(P.ch * 0.5, (room - P.ch) / Math.max(1, rows.length - 1)));
    P.bx = P.mid - (wide + first) / 2 * P.dx; P.by = top + P.ch / 2 + Math.max(0, (room - P.ch - (rows.length - 1) * P.dy) * 0.45);
    P.deckX = P.lx - P.lw / 2 - 13 - (P.lx - P.lw / 2 - 13 - left) / 2; P.keyX = P.lx + P.lw / 2 + 13 + (right - P.lx - P.lw / 2 - 13) / 2; P.dw = Math.min(P.lw * 0.86, (P.lx - P.lw / 2 - 13 - left) * 0.8);
  }
  function cx(i) { return P.bx + (g.cards[i].x + 1) * P.dx; }
  function cy(i) { return P.by + g.cards[i].y * P.dy; }
  st.onfit = function () { place(); dirty = true; K.dropPics(); warm(); };
  function warm() { if (!g) return; g.cards.forEach(function (q) { D.sprite(q.card, P.lw); }); g.deck.concat(g.lift).forEach(function (q) { D.sprite(q, P.lw); }); D.sprite(-1, P.lw); }

  function begin(n) {
    mode = 'play'; level = n; var tries = save.data.tries || (save.data.tries = {}), list = window.Deals[n - 1]; tries[n] = (tries[n] || 0) + 1; save.put();
    g = R.deal(n, list[(tries[n] - 1) % list.length]); reset(); $('card').classList.remove('show'); K.show('play'); document.body.classList.remove('done'); K.toast($('toast'), R.LEVELS[n - 1].name); hud();
  }
  function reset() { fly = []; puffs = []; words = []; wrong = []; came = 0; ended = 0; using = false; idle = show = 0; shown = 0; car = R.floor(g.lift); flip = 1; K.dropPics(); place(); warm(); dirty = true; }
  function home() {
    mode = 'title'; level = 1; g = R.deal(3, 12); $('card').classList.remove('show'); K.show('title'); reset(); came = 9;
    K.grid($('levels'), save, N, begin); K.text($('titleBest'), save.points() ? '★ ' + save.total() + '/' + N * 3 + '   🏅 ' + save.points().toLocaleString('en') : '');
  }
  function hud() { $('undoBtn').disabled = !g.past.length || g.undone >= R.UNDO || !!ended; K.text($('undoBtn'), '↶ ' + (R.UNDO - g.undone)); }

  // ---------- moves ----------
  function serve(i) {
    var from = { x: cx(i), y: cy(i) }, card = g.cards[i].card, r = R.serve(g, i, using); if (!r) { nope(i); return; }
    using = false; idle = show = 0; if (!help) { help = 1; try { localStorage.setItem('goingup.help', '1'); } catch (e) { /* private mode */ } }
    fly.push({ card: card, x: from.x, y: from.y, t: 0, w: P.cw }); K.sfx(r.dir < 0 ? 'down' : 'card', Math.pow(1.0595, Math.min(14, g.chain - 1)), 0.9); K.buzz(8);
    words.push({ s: '+' + r.points, x: from.x, y: from.y - P.ch * 0.3, t: 0, big: r.express });
    K.burst(puffs, from.x, from.y, r.express ? 12 : 6, r.express ? ['#ffcf4a', '#fff', '#ffe9a8'] : ['#fff', '#ffe9a8'], 150, 4, 0);
    if (r.bag) K.sfx('bag');
    if (r.express) { K.sfx('express', 1 + g.ride * 0.05); if (g.ride === 3) K.toast($('toast'), 'Express ×2'); }
    if (r.key) { K.sfx('key'); K.burst(puffs, P.keyX, P.ly, 18, ['#ffcf4a', '#fff'], 190, 4, 0); glow = 1; }
    if (r.won) { ended = 1.7; K.sfx('win'); }
    after();
  }
  function after() { if (!ended && R.stuck(g)) ended = 1.4; hud(); }
  function nope(i) { wrong[i] = 0.35; K.sfx('no'); }
  function next() {
    if (!g.deck.length) { K.sfx('no'); return; }
    R.draw(g); fly.push({ card: g.lift, x: P.deckX, y: P.ly, t: 0, w: P.dw, turn: 1 }); K.sfx('draw'); using = false; idle = show = 0; after();
  }
  function finish() {
    var won = g.left === 0;
    if (won) {
      var pts = R.finalScore(g), stars = R.stars(g), best = save.win(level, stars, pts, R.spare(g));
      card(level === N ? 'Top floor!' : 'Everyone is home!', stars, pts.toLocaleString('en'), g.best + ' in a row' + (best ? '' : ' · best ' + save.data.pts[level].toLocaleString('en')), level < N ? '▶ Next' : '☰ Floors', level < N ? function () { begin(level + 1); } : home, '↻ Again', function () { begin(level); });
      for (var i = 0; i < 4; i++) K.burst(puffs, P.mid + (i - 1.5) * 90, st.h * 0.3, 16, ['#ffcf4a', '#e8434f', '#7fd0ff', '#fff'], 330, 6, 380);
      if (window.Leaderboard) Leaderboard.poll();
    } else {
      var can = g.past.length && g.undone < R.UNDO; K.sfx('lose');
      card(g.left + (g.left === 1 ? ' guest' : ' guests') + ' left', 0, '', '', '↻ Try again', function () { begin(level); }, can ? '↶ Undo' : '☰ Floors', can ? function () { $('card').classList.remove('show'); document.body.classList.remove('done'); ended = 0; undo(); } : home);
    }
    if (window.Mailbox) Mailbox.finished();
  }
  function undo() { if (ended || !R.undo(g)) return; fly = []; using = false; K.sfx('undo'); hud(); }
  function card(title, stars, score, text, main, onMain, side, onSide) {
    $('cardTitle').textContent = title; $('cardStars').innerHTML = stars ? K.stars(stars) : ''; $('cardScore').textContent = score; $('cardText').textContent = text;
    $('mainBtn').textContent = main; $('mainBtn').onclick = onMain; $('sideBtn').textContent = side; $('sideBtn').onclick = onSide;
    $('card').classList.add('show'); document.body.classList.add('done');
  }

  $('stage').addEventListener('pointerdown', function (e) {
    if (mode !== 'play' || ended || came < 0.5) return;
    var x = e.clientX, y = e.clientY, i;
    for (i = g.cards.length - 1; i >= 0; i--) if (!g.cards[i].gone && Math.abs(x - cx(i)) < P.cw / 2 && Math.abs(y - cy(i)) < P.ch / 2) { if (R.open(g, i)) serve(i); else nope(i); return; }
    if (y > P.ly - P.lh / 2 - 26) {
      if (x < P.lx - P.lw / 2 && x > P.deckX - P.dw) next();
      else if (x > P.lx + P.lw / 2) { if (g.keys) { using = !using; K.sfx('key', 0.8); } else K.sfx('no'); }
    }
  });
  window.addEventListener('keydown', function (e) { if (mode === 'play' && !ended && came >= 0.5 && e.key === ' ') { next(); e.preventDefault(); } });

  // ---------- every frame ----------
  function frame(dt) {
    time += dt; came += dt; glow = Math.max(0, glow - dt); flip = Math.min(1, flip + dt * 4);
    car += (R.floor(g.lift) - car) * Math.min(1, dt * 9); shown += Math.max(1, Math.ceil((g.score - shown) * dt * 9)); if (shown > g.score) shown = g.score;
    if (mode === 'play') K.text($('info'), shown.toLocaleString('en'));
    if (ended > 0) { ended -= dt; if (ended <= 0) { ended = -1; finish(); } }
    draw(dt);
  }
  function draw(dt) {
    var c = st.ctx, i, o, k, x, y, n = g.cards.length, playing = mode === 'play';
    if (dirty) { st.still(function (b) { D.lobby(b, st.w, st.h, P); }); dirty = false; }
    st.paint();
    if (playing) shaft(c);
    for (i = 0; i < n; i++) {
      o = g.cards[i]; if (o.gone) continue;
      x = cx(i); y = cy(i); k = Math.min(1, Math.max(0, (came - i * 0.028) * 3.2)); if (k <= 0) continue;
      if (k < 1) { k = 1 - (1 - k) * (1 - k); x = P.deckX + (x - P.deckX) * k; y = P.ly + (y - P.ly) * k; }
      if (wrong[i] > 0) { wrong[i] -= dt; x += Math.sin(wrong[i] * 50) * 5; }
      var free = R.open(g, i); if (using && free) y -= 4 + Math.sin(time * 7 + i) * 3;
      if (!playing) y += Math.sin(time * 1.5 + o.x * 0.5) * 4;
      D.put(c, o.card, x, y, P.cw, !playing ? Math.sin(time + i) * 0.02 : 0);
      if (o.bag) D.icon(c, 'bag', x + P.cw * 0.2, y + P.ch * 0.31, P.cw * 0.62);
      if (using && free) { c.strokeStyle = '#ffcf4a'; c.lineWidth = 4; K.box(c, x - P.cw / 2, y - P.ch / 2, P.cw, P.ch, P.cw * 0.13); c.stroke(); }
      if (!free && playing) { c.fillStyle = 'rgba(12,40,44,.42)'; K.box(c, x - P.cw / 2, y - P.ch / 2, P.cw, P.ch, P.cw * 0.13); c.fill(); }
    }
    if (!playing) return;
    lift(c, dt); deck(c); keys(c); helper(c, dt);
    K.puffs(c, puffs, dt);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (i = words.length - 1; i >= 0; i--) { o = words[i]; o.t += dt * 1.25; if (o.t >= 1) { words.splice(i, 1); continue; } c.globalAlpha = Math.min(1, 2 - o.t * 2); c.font = '900 ' + (o.big ? 27 : 21) + 'px ' + D.FONT; c.fillStyle = 'rgba(8,30,32,.75)'; c.fillText(o.s, o.x, o.y - o.t * 40 + 2.5); c.fillStyle = o.big ? '#ffcf4a' : '#fff'; c.fillText(o.s, o.x, o.y - o.t * 40); }
    c.globalAlpha = 1;
  }
  function shaft(c) {
    var f = R.floor(g.lift), y = P.sy + (12 - car) * P.fh, i, a = 0.45 + 0.25 * Math.sin(time * 4);
    [f - 1, f + 1].forEach(function (q) { if (q < 0 || q > 12) return; var yy = P.sy + (12 - q) * P.fh; c.fillStyle = 'rgba(255,207,74,' + a + ')'; K.box(c, P.sx + 3, yy + 1.5, P.sw - 6, P.fh - 3, 5); c.fill(); num(c, q, yy, '#fff'); });
    c.fillStyle = '#ffcf4a'; K.box(c, P.sx + 1, y - 1, P.sw - 2, P.fh + 2, 7); c.fill(); c.fillStyle = '#fffdf6'; K.box(c, P.sx + 5, y + 3, P.sw - 10, P.fh - 6, 4); c.fill(); i = Math.round(car); num(c, i, y, '#17403f');
  }
  function num(c, n, y, color) { var p = K.pic('f' + n + color, 50, 30, function (d) { d.font = '900 22px ' + D.FONT; d.textAlign = 'center'; d.textBaseline = 'middle'; d.fillStyle = color; d.fillText(D.NAMES[n], 25, 16); }), k = Math.min(1, P.fh / 34); c.drawImage(p, P.sx + P.sw / 2 - 25 * k, y + P.fh / 2 - 15 * k, 50 * k, 30 * k); }
  function lift(c, dt) {
    var under = g.lift, i, o, k;
    if (fly.length) under = fly[0].under === undefined ? (fly[0].under = under0) : fly[0].under;
    if (under >= 0) D.put(c, under, P.lx, P.ly, P.lw);
    for (i = 0; i < fly.length; i++) {
      o = fly[i]; o.t += dt * 3.6; k = Math.min(1, o.t); var q = 1 - (1 - k) * (1 - k), x = o.x + (P.lx - o.x) * q, y = o.y + (P.ly - o.y) * q - Math.sin(k * 3.14) * 34, w = o.w + (P.lw - o.w) * q;
      if (o.turn) D.put(c, k < 0.5 ? -1 : o.card, x, y, w, 0, Math.max(0.05, Math.abs(Math.cos(k * 3.14)))); else D.put(c, o.card, x, y, w, Math.sin(k * 3.14) * 0.2);
    }
    while (fly.length && fly[0].t >= 1) under0 = fly.shift().card;
    if (!fly.length) under0 = g.lift;
    // which way the lift is going, and five lamps until the next key
    var ay = P.ly - P.lh / 2 - 15, hot = g.ride >= 3;
    [[-1, 1], [1, -1]].forEach(function (s) { var on = g.dir === s[1] && g.chain; c.fillStyle = on ? (hot ? '#fff' : '#d8374a') : 'rgba(90,55,10,.45)'; var ax = P.lx + s[0] * P.lw * 0.38, z = on ? 8 + (hot ? Math.sin(time * 12) * 2 : 0) : 7; c.beginPath(); c.moveTo(ax, ay - s[1] * z); c.lineTo(ax + z, ay + s[1] * z * 0.7); c.lineTo(ax - z, ay + s[1] * z * 0.7); c.fill(); });
    k = g.chain && g.chain % R.CHAIN === 0 ? (glow > 0 ? 5 : 0) : g.chain % R.CHAIN;
    for (i = 0; i < 5; i++) { K.disc(c, P.lx + (i - 2) * P.lw * 0.115, ay, P.lw * 0.045, i < k ? '#d8374a' : 'rgba(90,55,10,.45)'); if (i < k) K.disc(c, P.lx + (i - 2) * P.lw * 0.115 - 1, ay - 1, P.lw * 0.018, '#ffd0d0'); }
  }
  var under0 = -2;
  function deck(c) {
    var n = g.deck.length, i, low = Math.min(4, Math.ceil(n / 4)); c.strokeStyle = 'rgba(255,240,205,.3)'; c.lineWidth = 3; K.box(c, P.deckX - P.dw / 2, P.ly - P.dw * 0.68, P.dw, P.dw * 1.36, P.dw * 0.13); c.stroke();
    for (i = 0; i < low; i++) D.put(c, -1, P.deckX - i * 2, P.ly - i * 3, P.dw);
    count(c, n, P.deckX, P.ly + P.dw * 0.68 + 4);
  }
  function count(c, n, x, y) { var p = K.pic('n' + n, 44, 32, function (d) { K.box(d, 3, 3, 38, 26, 13); d.fillStyle = '#0a2527'; d.fill(); d.font = '900 18px ' + D.FONT; d.textAlign = 'center'; d.textBaseline = 'middle'; d.fillStyle = '#ffcf4a'; d.fillText(n, 22, 17); }); c.drawImage(p, x - 22, y - 16, 44, 32); }
  function keys(c) {
    var s = Math.min(P.dw * 0.62, 44);
    for (var i = 0; i < R.KEYS; i++) { var on = i < g.keys, x = P.keyX + (i - 1) * s * 0.62, y = P.ly + (i === 1 ? -s * 0.2 : s * 0.1); c.globalAlpha = on ? 1 : 0.2; D.icon(c, 'key', x, y + (on && using && i === g.keys - 1 ? -14 + Math.sin(time * 8) * 3 : 0), s * (on && glow > 0 && i === g.keys - 1 ? 1 + glow * 0.5 : 1), (i - 1) * 0.22); }
    c.globalAlpha = 1;
  }
  // The helper: a hand taps a guest one floor away, or the deck, until the player has served one. It comes back when nothing happens for a while.
  function helper(c, dt) {
    if (ended || came < 1.4) return;
    idle += dt; if (idle < (help ? 11 : 0.4)) return;
    var ms = R.moves(g), x = P.deckX, y = P.ly, w = P.dw; if (ms.length) { x = cx(ms[0]); y = cy(ms[0]); w = P.cw; }
    show = (show + dt) % 2.2; var a = K.ease(show, 0, 0.3) * (1 - K.ease(show, 1.8, 2.2));
    c.globalAlpha = a; c.strokeStyle = '#ffcf4a'; c.lineWidth = 5; K.box(c, x - w / 2 - 2, y - w * 0.68 - 2, w + 4, w * 1.36 + 4, w * 0.15); c.stroke(); if (ms.length) { K.box(c, P.lx - P.lw / 2 - 2, P.ly - P.lh / 2 - 2, P.lw + 4, P.lh + 4, P.lw * 0.15); c.stroke(); } c.globalAlpha = 1;
    K.hand(c, x, y + w * 0.2, 88, K.ease(show, 0.6, 0.9) * (1 - K.ease(show, 1.2, 1.5)), a);
  }

  $('playBtn').addEventListener('click', function () { begin(save.next(N)); });
  $('backBtn').addEventListener('click', home);
  $('undoBtn').addEventListener('click', undo);
  K.muteButton($('muteBtn'));
  g = R.deal(3, 12); st.fit(); home();
  K.loop(frame, st).start();
  window.__game = { play: begin, stage: st, state: function () { return { mode: mode, g: g, level: level, ended: ended, fly: fly.length }; }, at: function (i) { return i < 0 ? [P.deckX, P.ly] : [cx(i), cy(i)]; }, keyAt: function () { return [P.keyX, P.ly]; } };
})();
