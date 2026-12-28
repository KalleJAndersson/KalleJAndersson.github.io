/* Royal Flush. Screens, drawing a line through the cards, and the water. Rules in rules.js, looks in draw.js. */
(function () {
  'use strict';
  var R = window.Rules, K = window.PlayKit, D = window.Draw;
  var $ = function (id) { return document.getElementById(id); };
  var st = K.stage($('stage')), save = { best: 0, hand: 0 }, P = {};
  try { save = JSON.parse(localStorage.getItem('royalflush.v1')) || save; } catch (e) { /* fresh */ }
  var mode = 'title', g = R.newGame(5), path = [], kind = 0, drop = [], gone = [], words = [], puffs = [], water = 28, time = 0, dirty = true, shown = 0, busy = 0, wrong = 0, wrongs = [], glad = 0, shake = 0, whirl = 0, over = 0, ey = 0;
  var help = 0, idle = 0, show = 0, tip = null;
  try { help = +localStorage.getItem('royalflush.help') || 0; } catch (e) { /* new player */ }

  K.sounds({
    pick: [['triangle', 392, 392, 0.09, 0.18]], off: [['triangle', 330, 294, 0.07, 0.12]], hand: [['sine', 784, 988, 0.12, 0.14]], no: [['triangle', 190, 160, 0.14, 0.2]],
    flush: [['sawtooth', 620, 70, 0.7, 0.07], ['sine', 900, 120, 0.75, 0.16], ['sine', 260, 60, 0.8, 0.2, 0.15]], land: [['sine', 220, 130, 0.07, 0.14]], duck: [['square', 700, 1100, 0.07, 0.06], ['square', 1100, 650, 0.09, 0.06, 0.08]],
    good: [['triangle', 523, 523, 0.12, 0.2, 0.15], ['triangle', 784, 784, 0.25, 0.2, 0.27]], great: [['triangle', 523, 523, 0.12, 0.2, 0.1], ['triangle', 659, 659, 0.12, 0.2, 0.2], ['triangle', 784, 784, 0.12, 0.2, 0.3], ['triangle', 1047, 1047, 0.5, 0.22, 0.4]],
    drip: [['sine', 700, 1300, 0.06, 0.08]], more: [['sawtooth', 120, 220, 0.4, 0.07], ['sine', 440, 660, 0.3, 0.14]], over: [['sine', 440, 110, 0.6, 0.22], ['sine', 330, 80, 0.9, 0.22, 0.35]]
  });

  // ---------- where everything goes ----------
  function place() {
    var w = st.w, h = st.h; P.title = mode === 'title'; P.mid = w / 2;
    P.ks = Math.max(96, Math.min(200, h * 0.2)); var top = 58, room = h - top - P.ks * 1.07 - 52;
    P.s = Math.min((Math.min(w, 560) - 18) / 5, room / 5 / 1.12); P.sh = P.s * 1.12; P.gw = P.s * 5; P.gh = P.sh * 5; P.gx = (w - P.gw) / 2;
    var spare = Math.max(0, room - P.gh); P.ky = top + P.ks * 0.73 + spare * 0.12; P.floor = P.ky + P.ks * 0.345; P.gy = P.floor + 24 + spare * 0.18;
    if (P.title) { P.ks = Math.min(h * 0.4, w * 0.85); P.ky = h * 0.54; P.floor = P.ky + P.ks * 0.345; P.gw = Math.min(w, 560) - 40; }
    $('now').style.top = (P.floor + 4) + 'px';
  }
  function X(i) { return P.gx + (i % 5 + 0.5) * P.s; }
  function Y(i) { return P.gy + (((i / 5) | 0) + 0.5) * P.sh; }
  st.onfit = function () { place(); dirty = true; K.dropPics(); warm(); };
  function warm() { var c = document.createElement('canvas').getContext('2d'); for (var i = 0; i < 52; i++) D.put(c, i, 0, 0, P.s); D.put(c, R.JOKER, 0, 0, P.s); D.put(c, R.DUCK, 0, 0, P.s); ['calm', 'worry', 'panic', 'glee'].forEach(function (m) { D.sit(c, m, 0, 0, P.ks, 0, true); D.sit(c, m, 0, 0, P.ks); }); }

  function start() {
    mode = 'play'; g = R.newGame(window.BOARD_SEED || Date.now() % 1e9); reset(); $('card').classList.remove('show'); $('hands').classList.remove('show'); K.show('play'); document.body.classList.remove('done');
    for (var i = 0; i < 25; i++) drop[i] = 5.5 + (4 - ((i / 5) | 0)) * 0.5 + (i % 5) * 0.25; hud();
  }
  function reset() { path = []; kind = 0; drop = []; gone = []; words = []; puffs = []; water = g.water; shown = 0; busy = 0; over = 0; wrong = glad = shake = whirl = 0; idle = show = 0; tip = null; K.dropPics(); place(); warm(); dirty = true; now(); }
  function home() { mode = 'title'; g = R.newGame(5); $('card').classList.remove('show'); K.show('title'); reset(); water = 22; K.text($('titleBest'), save.best ? '🏅 ' + save.best.toLocaleString('en') : ''); }
  function hud() { K.text($('times'), '×' + R.level(g)); }
  function now() { var e = $('now'); if (path.length < 2) { e.className = 'now'; return; } var H = R.HANDS[kind]; e.textContent = kind ? H.name + '  +' + H.points * R.level(g) : '…'; e.className = 'now on' + (kind > 5 ? ' great' : kind > 1 ? ' good' : ''); }

  // ---------- draw a line with the finger ----------
  var cv = $('stage'), pid = null;
  function at(e) {
    var x = (e.clientX - P.gx) / P.s, y = (e.clientY - P.gy) / P.sh, a = Math.floor(x), b = Math.floor(y); if (a < 0 || b < 0 || a > 4 || b > 4) return -1;
    x -= a + 0.5; y -= b + 0.5; return !path.length || x * x + y * y < 0.19 ? b * 5 + a : -1;         // not the corners, so a slanted line is easy
  }
  function touch(e) {
    var i = at(e); if (i < 0 || i === path[path.length - 1]) return;
    if (path.length > 1 && i === path[path.length - 2]) { path.pop(); K.sfx('off'); }
    else if (R.can(g, path, i)) { path.push(i); K.sfx('pick', Math.pow(1.122, path.length - 1)); K.buzz(6); }
    else return;
    var k = path.length > 1 ? R.hand(g, path) : 0; if (k > kind) K.sfx('hand', 0.8 + k * 0.08); kind = k; now();
  }
  cv.addEventListener('pointerdown', function (e) { if (mode !== 'play' || pid !== null || busy > 0 || over) return; pid = e.pointerId; try { cv.setPointerCapture(pid); } catch (x) { /* already gone */ } path = []; kind = 0; idle = show = 0; tip = null; touch(e); });
  cv.addEventListener('pointermove', function (e) { if (e.pointerId !== pid) return; var l = e.getCoalescedEvents ? e.getCoalescedEvents() : null; if (l && l.length) l.forEach(touch); else touch(e); });
  function up(e) {
    if (e.pointerId !== pid) return; pid = null; idle = show = 0;
    if (e.type === 'pointerup' && path.length > 1) { if (kind || !R.best(g, 2).hand) go(); else { wrong = 0.35; wrongs = path.slice(); K.sfx('no'); } }
    path = []; kind = 0; now();
  }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

  function go() {
    var was = path.map(function (i) { return { card: g.grid[i], x: X(i), y: Y(i) }; }), r, before = g.grid.slice(), mx = 0, my = 0;
    r = R.flush(g, path); if (!r) return;
    if (!help) { help = 1; try { localStorage.setItem('royalflush.help', '1'); } catch (e) { /* private mode */ } }
    r.ducks.forEach(function (i) { was.push({ card: before[i], x: X(i), y: Y(i), duck: 1 }); K.burst(puffs, X(i), Y(i), 10, ['#fff', '#bfe9f6'], 200, 4, 200); });
    was.forEach(function (o, i) { mx += o.x / was.length; my += o.y / was.length; o.t = -i * 0.05; o.a = i * 1.3; gone.push(o); });
    drop = []; r.falls.forEach(function (f) { drop[f.to] = f.by + (f.fresh ? 0.35 : 0); }); busy = 0.42; whirl = 1; hud();
    K.sfx('flush', 1.1 - Math.min(0.4, r.hand * 0.05)); if (r.ducks.length) K.sfx('duck'); if (r.hand >= 6) K.sfx('great'); else if (r.hand >= 3) K.sfx('good'); K.buzz(r.hand > 3 ? 40 : 15);
    words.push({ s: '+' + r.points.toLocaleString('en'), x: Math.max(60, Math.min(st.w - 60, mx)), y: my, t: 0, big: r.hand > 2 });
    if (r.hand >= 3) { K.toast($('toast'), R.HANDS[r.hand].name.replace(/!?$/, '!')); glad = 1.6; K.burst(puffs, mx, my, 10 + r.hand * 6, ['#ffcf4a', '#ff5a8a', '#fff', '#8fe3ff'], 280 + r.hand * 25, 5, 260); shake = r.hand > 5 ? 0.8 : 0.3; }
    if (r.hand === 9) for (var i = 0; i < 4; i++) K.burst(puffs, st.w * (0.2 + i * 0.2), P.gy, 30, ['#ffcf4a', '#ffe28a', '#fff'], 480, 7, 380);
    if (r.up && !r.over) setTimeout(function () { if (mode === 'play' && !over) { K.toast($('toast'), '×' + R.level(g)); K.sfx('more'); } }, r.hand >= 3 ? 1300 : 500);
    if (r.over) over = 3;
  }
  function finish() {
    var best = g.score > save.best; if (window.Leaderboard && Leaderboard.season) Leaderboard.season({ score: g.score }); save.best = Math.max(save.best, g.score); save.hand = Math.max(save.hand || 0, g.best);
    try { localStorage.setItem('royalflush.v1', JSON.stringify(save)); } catch (e) { /* private mode */ }
    $('cardTitle').textContent = best ? 'New best!' : 'All wet!'; $('cardScore').textContent = g.score.toLocaleString('en');
    $('cardText').textContent = 'Best hand: ' + R.HANDS[g.best].name.replace('!', '') + (best ? '' : ' · best ' + save.best.toLocaleString('en'));
    $('card').classList.add('show'); document.body.classList.add('done'); if (window.Leaderboard) Leaderboard.poll(); if (window.Mailbox) Mailbox.finished();
  }

  // ---------- every frame ----------
  function frame(dt) {
    time += dt; shake = Math.max(0, shake - dt * 2); glad = Math.max(0, glad - dt); wrong = Math.max(0, wrong - dt); whirl = Math.max(0, whirl - dt * 0.9);
    if (busy > 0) busy -= dt;
    var to = mode === 'title' ? 22 : g.water, was = water; water += (to - water) * Math.min(1, dt * (to < water ? 3.4 : 2)); if (over && was < 99 && water >= 99) K.sfx('over');
    if (shown !== g.score) { shown += Math.ceil((g.score - shown) * Math.min(1, dt * 8)); K.text($('score'), shown.toLocaleString('en')); } else if (mode === 'play') K.text($('score'), shown.toLocaleString('en'));
    if (over > 0) { over -= dt; if (over <= 0) { over = -1; finish(); } }
    draw(dt);
  }
  function level(w) { var low = st.h - 12, high = P.title ? P.floor : P.floor - 2; return low + (high - low) * w / 100; }
  function wave(c, y, amp, speed, color) {
    c.fillStyle = color; c.beginPath(); c.moveTo(-10, st.h + 10); for (var x = -10; x <= st.w + 30; x += 26) c.lineTo(x, y + Math.sin(x * 0.021 + time * speed) * amp + Math.sin(x * 0.047 - time * speed * 0.7) * amp * 0.5); c.lineTo(st.w + 40, st.h + 10); c.fill();
  }
  function draw(dt) {
    var c = st.ctx, i, o, k, x, y;
    if (dirty) { st.still(function (b) { D.room(b, st.w, st.h, P); }); dirty = false; }
    st.paint();
    if (shake > 0 && !K.calm) c.setTransform(st.dpr, 0, 0, st.dpr, Math.sin(time * 71) * shake * 6 * st.dpr, Math.cos(time * 63) * shake * 6 * st.dpr);
    var wy = level(water), amp = 5 + whirl * 7, drowned = over !== 0 && water > 97;
    ey += ((drowned ? 1 : 0) - ey) * Math.min(1, dt * 2);
    wave(c, wy - 5, amp, 1.7, 'rgba(120,205,240,.55)'); wave(c, wy, amp, 2.3, '#3f9fdc');
    var mood = glad > 0 ? 'glee' : mode === 'title' ? 'calm' : g.water > 72 || over ? 'panic' : g.water > 46 ? 'worry' : 'calm', jig = mood === 'panic' ? Math.sin(time * 16) * 2.5 : mood === 'glee' ? -Math.abs(Math.sin(time * 10)) * 6 : 0;
    D.sit(c, mood, P.mid + (mood === 'panic' ? jig : 0) + Math.sin(time * 0.9) * 40 * ey, P.ky + (mood === 'glee' ? jig : 0) - ey * P.ks * 0.12 + Math.sin(time * 3) * 5 * ey, P.ks, ey * Math.sin(time * 1.8) * 0.12, ey > 0.05);
    if (mode === 'play') {
      for (i = 0; i < 25; i++) if (drop[i] > 0) { drop[i] = Math.max(0, drop[i] - dt * (6 + (5.6 - Math.min(5.5, drop[i])) * 1.6)); if (drop[i] === 0 && i % 5 === 2) K.sfx('land'); }
      c.save(); c.beginPath(); c.rect(P.gx - 3, P.gy - 4, P.gw + 6, P.gh + 6); c.clip();
      for (i = 0; i < 25; i++) { y = Y(i) - (drop[i] || 0) * P.sh; if (y < P.gy - P.sh) continue; x = X(i) + (wrong > 0 && wrongs.indexOf(i) >= 0 ? Math.sin(wrong * 50) * 5 : 0); if (path.indexOf(i) < 0) D.put(c, g.grid[i], x, y, P.s * 0.94); }
      c.restore();
    }
    // the water in front: what lies under it is still easy to read
    wave(c, wy + 2, amp, 2.3, mode === 'title' ? 'rgba(63,159,220,.82)' : 'rgba(45,140,215,.3)');
    if (mode !== 'play') { bubbles(c, wy); return; }
    bubbles(c, wy);
    c.fillStyle = 'rgba(255,255,255,.55)'; for (i = 0; i < 6; i++) { x = ((i * 137 + time * 22) % (st.w + 60)) - 30; K.oval(c, x, wy + 8 + Math.sin(x * 0.021 + time * 2.3) * amp, 16, 2.2, 'rgba(255,255,255,.55)'); }
    line(c);
    for (i = gone.length - 1; i >= 0; i--) {       // round and round and down the drain
      o = gone[i]; o.t += dt * 1.55; if (o.t >= 1) { gone.splice(i, 1); continue; } k = Math.max(0, o.t); var q = k * k * (3 - 2 * k), rad = (1 - q) * Math.min(120, P.s * 1.6) * Math.min(1, k * 4), an = o.a + k * 11;
      x = o.x + (P.mid - o.x) * q + Math.cos(an) * rad; y = o.y + (st.h - 26 - o.y) * q + Math.sin(an) * rad * 0.5; D.put(c, o.card, x, y, P.s * 0.94, k * 9, 1 - q * 0.82);
    }
    if (whirl > 0) { c.strokeStyle = 'rgba(255,255,255,' + whirl * 0.7 + ')'; c.lineWidth = 3; for (i = 0; i < 3; i++) { c.beginPath(); c.ellipse(P.mid, st.h - 20, 26 + i * 28, 7 + i * 6, 0, time * 9 + i * 2, time * 9 + i * 2 + 3.6); c.stroke(); } }
    helper(c, dt); K.puffs(c, puffs, dt);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (i = words.length - 1; i >= 0; i--) { o = words[i]; o.t += dt * 0.95; if (o.t >= 1) { words.splice(i, 1); continue; } c.globalAlpha = Math.min(1, 2 - o.t * 2); c.font = '900 ' + (o.big ? 34 : 26) + 'px ' + D.FONT; c.fillStyle = 'rgba(35,25,60,.8)'; c.fillText(o.s, o.x, o.y - o.t * 50 + 3); c.fillStyle = o.big ? '#ffcf4a' : '#fff'; c.fillText(o.s, o.x, o.y - o.t * 50); }
    c.globalAlpha = 1;
  }
  function bubbles(c, wy) { for (var i = 0; i < 14; i++) { var k = (time * (0.12 + i % 5 * 0.03) + i * 0.37) % 1, y = st.h + (wy - st.h) * k; if (y > wy + 10) K.disc(c, (i * 0.137 * st.w * 3.1) % st.w + Math.sin(time * 2 + i) * 6, y, 2 + i % 4, 'rgba(255,255,255,.4)'); } }
  function trace(c, list, color) {
    c.lineCap = c.lineJoin = 'round'; c.strokeStyle = 'rgba(35,25,60,.55)'; c.lineWidth = P.s * 0.2; c.beginPath(); list.forEach(function (i, n) { c[n ? 'lineTo' : 'moveTo'](X(i), Y(i) + 3); }); c.stroke(); c.strokeStyle = color; c.lineWidth = P.s * 0.13; c.stroke();
  }
  function line(c) {
    if (!path.length) return; var color = kind > 5 ? '#ff5a8a' : kind > 1 ? '#ffcf4a' : kind ? '#7fe0a0' : '#fff', i;
    path.forEach(function (i) { D.put(c, g.grid[i], X(i), Y(i) - 4, P.s, Math.sin(time * 9 + i) * 0.03); c.strokeStyle = color; c.lineWidth = 5; K.box(c, X(i) - P.s * 0.48, Y(i) - 4 - P.s * 0.55, P.s * 0.96, P.s * 1.08, P.s * 0.17); c.stroke(); });
    if (path.length > 1) { c.globalAlpha = 0.6; trace(c, path, color); c.globalAlpha = 1; } for (i = 0; i < path.length; i++) K.disc(c, X(path[i]), Y(path[i]), P.s * 0.09, color);
  }
  // The helper: a hand draws a line through a pair until the player has flushed one. It comes back when nothing happens for a while.
  function helper(c, dt) {
    if (over || busy > 0 || pid !== null || $('hands').classList.contains('show') || drop.some(function (d) { return d > 0; })) { show = 0; tip = null; return; }
    idle += dt; if (idle < (help ? 12 : 0.4)) return;
    if (!tip) tip = R.best(g, 3).path;
    show = (show + dt) % 2.8; var a = K.ease(show, 0, 0.3) * (1 - K.ease(show, 2.3, 2.8)), k = K.ease(show, 0.6, 1.8) * (tip.length - 1), n = Math.min(tip.length - 2, Math.floor(k)), f = k - n;
    if (tip.length < 2) return;
    var x = X(tip[n]) + (X(tip[n + 1]) - X(tip[n])) * f, y = Y(tip[n]) + (Y(tip[n + 1]) - Y(tip[n])) * f;
    c.globalAlpha = a * 0.75; trace(c, tip.slice(0, n + 1 + (f > 0.95 ? 1 : 0)), '#7fe0a0'); c.strokeStyle = '#7fe0a0'; c.lineWidth = P.s * 0.13; c.beginPath(); c.moveTo(X(tip[n]), Y(tip[n])); c.lineTo(x, y); c.stroke(); c.globalAlpha = 1;
    K.hand(c, x, y, 92, K.ease(show, 0.3, 0.6) * (1 - K.ease(show, 2, 2.2)), a);
  }

  // ---------- the list of hands, best first ----------
  (function () {
    var show = { pair: '8♥ 8♠ x x x', two: '5♦ 5♣ J♥ J♠ x', three: '7♥ 7♠ 7♦ x x', straight: '4♥ 5♠ 6♠ 7♣ 8♦', flush: '2♣ 5♣ 9♣ J♣ K♣', house: '9♥ 9♠ 9♣ K♦ K♥', four: 'Q♥ Q♠ Q♦ Q♣ x', sflush: '5♠ 6♠ 7♠ 8♠ 9♠', royal: '10♥ J♥ Q♥ K♥ A♥' };
    R.HANDS.slice(1).reverse().forEach(function (H) {
      var d = document.createElement('div'), s = document.createElement('span');
      show[H.id].split(' ').forEach(function (t) { var i = document.createElement('i'); if (t === 'x') i.className = 'x'; else { i.textContent = t.slice(0, -1); i.style.color = D.INK['♥♠♦♣'.indexOf(t.slice(-1))]; } s.appendChild(i); });
      var n = document.createElement('b'), p = document.createElement('b'); n.textContent = H.name.replace('!', ''); p.textContent = H.points; d.appendChild(s); d.appendChild(n); d.appendChild(p); $('handList').appendChild(d);
    });
  })();
  $('handsBtn').addEventListener('click', function () { if (!over) $('hands').classList.toggle('show'); idle = 0; });
  $('closeBtn').addEventListener('click', function () { $('hands').classList.remove('show'); });
  $('playBtn').addEventListener('click', start);
  $('mainBtn').textContent = '▶ Again'; $('mainBtn').addEventListener('click', start); $('sideBtn').addEventListener('click', home); $('backBtn').addEventListener('click', home);
  K.muteButton($('muteBtn'));
  st.fit(); home();
  K.loop(frame, st).start();
  window.__game = { play: start, stage: st, state: function () { return { mode: mode, g: g, busy: busy > 0 || drop.some(function (d) { return d > 0; }), over: over }; }, at: function (i) { return [X(i), Y(i)]; } };
  // For squad battles (shared/battle.js): the score right now, null when no round is going on.
  window.RoundNow = function () { return mode === 'play' && g ? g.score : null; };
})();
