/* Beat the Grumps: screens, touch and drawing. Rules in rules.js (no DOM), pictures in art.js, sound in music.js. */
(function () {
  'use strict';
  var K = window.ActionKit, R = window.Rules, A = window.Art, M = window.Music, N = R.LEVELS.length, KEY = 'beatthegrumps.v1';
  var $ = function (id) { return document.getElementById(id); };
  var st = K.stage($('stage')), fx = K.fx(), show = K.screens(['title', 'play', 'end']);
  var screen = 'title', run, level = 0, clock = 0, shake = 0, o = { left: 0, top: 0, tile: 40, strip: 0 }, places = {}, pick = null, hover = null, hold = null, chosen = null, glad = [], notes = [], botT = 0, heard = -1, chordT = 0, chordN = 0, hinted = false;
  K.sounds({
    build: [['triangle', 440, 880, 0.12, 0.2], ['noise', 900, 400, 0.08, 0.12]], up: [['triangle', 523, 523, 0.08, 0.2], ['triangle', 784, 784, 0.08, 0.2, 0.08], ['triangle', 1046, 1046, 0.16, 0.2, 0.16]], no: [['square', 200, 160, 0.12, 0.08]], click: [['square', 660, 660, 0.03, 0.08]],
    glad: [['sine', 660, 1320, 0.12, 0.09]], hurt: [['sawtooth', 220, 60, 0.45, 0.25], ['noise', 400, 100, 0.4, 0.25]], wave: [['triangle', 392, 392, 0.12, 0.16], ['triangle', 523, 523, 0.2, 0.16, 0.13]],
    win: [['triangle', 523, 523, 0.14, 0.22], ['triangle', 659, 659, 0.14, 0.22, 0.13], ['triangle', 784, 784, 0.14, 0.22, 0.26], ['triangle', 1046, 1046, 0.5, 0.25, 0.39]], end: [['sawtooth', 300, 40, 1.1, 0.2]]
  });

  // ---------- save: stars and points for each level, and the points added up for the 🏆 board ----------
  var save = null;
  try { save = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* fresh */ }
  if (!save || !save.stars) save = { stars: {}, pts: {}, points: 0 };
  function keep(n, stars, pts) {
    var better = pts > (save.pts[n] || 0) && save.pts[n] !== undefined;
    if (window.Leaderboard && Leaderboard.season) Leaderboard.season({ level: n, points: pts });
    save.stars[n] = Math.max(save.stars[n] || 0, stars); save.pts[n] = Math.max(save.pts[n] || 0, pts);
    save.points = Object.keys(save.pts).reduce(function (a, k) { return a + save.pts[k]; }, 0);
    try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* private mode */ }
    return better;
  }
  // one hard level never stops you: the one after it is open too
  function open(n) { return n === 0 || save.stars[n - 1] || save.stars[n] || (n > 1 && save.stars[n - 2]); }
  function next() { for (var n = 0; n < N; n++) if (!save.stars[n]) return n; return N - 1; }

  // ---------- layout: board, the 8 beats under it, then the band; beside the board on a wide screen ----------
  function fit() {
    var wide = st.w > st.h * 1.05, top = 66, low = wide ? 66 : 170;
    document.body.classList.toggle('wide', wide);
    o.tile = Math.min((st.w - (wide ? 440 : 0)) / R.COLS, (st.h - top - low) / R.ROWS);
    o.left = Math.round((st.w - o.tile * R.COLS) / 2); o.top = Math.round(top + Math.max(0, st.h - top - low - o.tile * R.ROWS) / 2);
    o.strip = o.top + o.tile * R.ROWS + 7; o.stripW = Math.min(st.w - 16, Math.max(340, o.tile * R.COLS)); places = {};
    document.body.style.setProperty('--side', (o.left + o.tile * R.COLS + 16) + 'px');
    if (run) place(run.level);
  }
  function place(n) { return places[n] || (places = {}, places[n] = A.place(st.w, st.h, o, n, Math.min(2, window.devicePixelRatio || 1, Math.sqrt(2.6e6 / (st.w * st.h))))); }
  function X(x) { return o.left + x * o.tile; }
  function Y(y) { return o.top + y * o.tile; }

  function begin(n, demo) {
    level = n; run = R.newRun(n); fx.clear(); glad = []; notes = []; shake = chordT = 0; heard = -1; chosen = pick = hold = hover = null; place(n);
    if (demo) { run.coins = 700; for (var i = 0; i < 12; i++) R.bot(run, true); R.start(run); for (i = 0; i < 30 * 9; i++) R.step(run, 1 / 30); run.events.length = 0; }
    else { shop(); panel(); }
  }
  function take() {
    var quiet = screen === 'title';
    run.events.splice(0).forEach(function (e) {
      if (e.type === 'note') { if (notes.length < 40) notes.push({ kind: e.m.kind, x: e.m.x + 0.5, y: e.m.y + 0.2, f: e.f, tx: e.f.x, ty: e.f.y, t: 0 }); return; }
      if (e.type === 'hit') {
        if (e.chord > 1) fx.burst(X(e.f.x), Y(e.f.y), 3 + e.chord * 2, ['#ffd23e', '#ff7fd0', '#58b4ff'], 60 + e.chord * 35, 4);
        if (!quiet && e.chord > 1 && (chordT <= 0 || e.chord > chordN)) { chordN = e.chord; chordT = 0.55; fx.say((e.chord > 3 ? 'WOW! ' : '') + 'CHORD ×' + e.chord, X(e.f.x), Y(e.f.y) - o.tile * 0.7, 15 + e.chord * 3, ['', '', '#fff', '#ffd23e', '#ff9a4d', '#ff7fd0', '#ff7fd0'][Math.min(6, e.chord)]); if (e.chord > 2) M.chord(level, run.bar, e.chord); }
        else if (!quiet && e.deaf && Math.random() < 0.3) fx.say(e.deaf > 2 ? '🧐 ×3?' : '🎧 ×2?', X(e.f.x), Y(e.f.y) - o.tile * 0.6, 17, '#d6d0e8');
        return;
      }
      if (e.type === 'cheered') { glad.push({ kind: e.f.kind, x: e.f.x, y: e.f.y, t: 0, way: e.f.x < 4 ? -1 : 1 }); if (glad.length > 16) glad.shift(); fx.burst(X(e.f.x), Y(e.f.y), 7, ['#ffd23e', '#ff7fae', '#5fd16a'], 110, 5, 60); if (!quiet) K.sfx('glad', 0.8 + Math.min(4, e.chord) * 0.15); return; }
      if (quiet) return;
      if (e.type === 'build' || e.type === 'up') { K.sfx(e.type); fx.burst(X(e.m.x + 0.5), Y(e.m.y + 0.6), 12, [A.COLOR[e.m.kind], '#fff'], 120, 5); }
      else if (e.type === 'hurt') { K.sfx('hurt'); shake = 1; if (navigator.vibrate) navigator.vibrate(90); fx.say('−' + e.hurt + ' 💡', X(run.l.goal.x), Y(8.2), 28, '#ff8a7a'); }
      else if (e.type === 'wave') { K.sfx('wave'); toast(e.last ? 'Last wave!' : 'Wave ' + e.wave + ' of ' + run.l.waves.length); }
      else if (e.type === 'cleared') { fx.say('+' + e.pay + ' 🪙', X(4), Y(5), 28, '#ffd23e'); if (level === 0 && !hinted && !ShowMe.on) { hinted = true; toast('Tap a musician to move its beat.\nSame beat = chord!'); } }
      else if (e.type === 'over') over();
    });
  }
  function toast(t, tip) { if (ShowMe.on) return; var e = $('toast'); e.textContent = t; if (tip) { var i = document.createElement('small'); i.textContent = tip; e.appendChild(i); } e.classList.remove('show'); void e.offsetWidth; e.classList.add('show'); }

  // ---------- the band to choose from, and the buttons for one musician ----------
  function shop() {
    var box = $('shop'); box.innerHTML = '';
    run.l.band.forEach(function (kind) {
      var b = document.createElement('button'), k = R.BAND[kind]; b.className = 'card'; b.setAttribute('data-kind', kind); b.setAttribute('aria-label', k.name + ' on ' + k.plays + ', ' + k.cost + ' coins');
      b.innerHTML = '<canvas width="112" height="104"></canvas><b></b><i></i>'; b.querySelector('b').textContent = { drum: 'all near', bells: 'often', trumpet: 'far, strong', bass: 'slows', diva: 'counts as 2', crash: 'one big bang' }[kind]; b.querySelector('i').textContent = k.cost;
      b.style.setProperty('--c', A.COLOR[kind]); K.put(b.querySelector('canvas').getContext('2d'), A.who(kind, false), 56, 55, 88);
      b.addEventListener('pointerdown', function (e) { e.preventDefault(); choose(kind); hold = { id: e.pointerId, card: true }; try { b.setPointerCapture(e.pointerId); } catch (x) { /* already gone */ } });
      b.addEventListener('pointermove', function (e) { if (hold && hold.card && e.pointerId === hold.id) hover = square(e); });
      b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('click', function () { choose(kind); });
      box.appendChild(b);
    });
    choose(run.l.band[0]);
  }
  function choose(kind) { pick = kind; chosen = null; panel(); Array.prototype.forEach.call(document.querySelectorAll('.card'), function (b) { b.classList.toggle('on', b.getAttribute('data-kind') === kind); }); }
  function panel() {
    $('panel').classList.toggle('show', !!chosen); $('shop').classList.toggle('hide', !!chosen);
    if (!chosen) return;
    var c = R.upCost(chosen); $('upBtn').textContent = c ? '⬆ ' + c + ' 🪙' : '⭐ Max'; $('upBtn').disabled = !c; $('upBtn').classList.toggle('poor', c > run.coins); $('sellBtn').textContent = '✕ +' + Math.floor(chosen.spent * 0.7);
    var pic = $('panelPic').getContext('2d'); pic.clearRect(0, 0, 112, 112); K.put(pic, A.who(chosen.kind, false), 56, 58, 90);
  }
  $('backBeat').addEventListener('click', function () { move(-1); }); $('foreBeat').addEventListener('click', function () { move(1); });
  function move(by) { if (!chosen) return; R.shift(chosen, by); K.sfx('click'); }
  $('upBtn').addEventListener('click', function () { if (!chosen) return; if (!R.upgrade(run, chosen)) K.sfx('no'); take(); panel(); });
  $('sellBtn').addEventListener('click', function () { if (!chosen) return; R.sell(run, chosen); chosen = null; K.sfx('click'); panel(); });
  $('okBtn').addEventListener('click', function () { chosen = null; panel(); });

  // ---------- touch ----------
  var stage = $('stage');
  function square(e) { var x = Math.floor((e.clientX - o.left) / o.tile), y = Math.floor((e.clientY - o.top) / o.tile); return { x: x, y: y, on: x >= 0 && y >= 0 && x < R.COLS && y < R.ROWS }; }
  function put(q) {
    if (!q.on) return;
    if (run.coins < R.BAND[pick].cost) { K.sfx('no'); $('coins').classList.remove('nope'); void $('coins').offsetWidth; $('coins').classList.add('nope'); return; }
    if (!R.build(run, pick, q.x, q.y)) K.sfx('no');
  }
  stage.addEventListener('pointerdown', function (e) {
    if (screen !== 'play' || hold) return; e.preventDefault();
    var q = square(e), m = q.on && R.at(run, q.x, q.y), sx = (st.w - o.stripW) / 2;
    if (chosen && e.clientY > o.strip && e.clientY < o.strip + 52 && e.clientX > sx && e.clientX < sx + o.stripW) {     // a beat in the strip: the chosen one starts there
      chosen.shift = (Math.floor((e.clientX - sx) / o.stripW * 8) - R.BAND[chosen.kind].beats[0] + 16) % 8; K.sfx('click'); return;
    }
    if (m) { chosen = chosen === m ? null : m; K.sfx('click'); panel(); return; }
    if (chosen) { chosen = null; panel(); return; }
    try { stage.setPointerCapture(e.pointerId); } catch (x) { /* already gone */ }
    hold = { id: e.pointerId }; hover = q;
  });
  stage.addEventListener('pointermove', function (e) { if (screen !== 'play') return; if (hold ? e.pointerId === hold.id : e.pointerType === 'mouse') hover = square(e); });
  function up(e) { if (!hold || e.pointerId !== hold.id) return; hold = null; var q = square(e); if (e.pointerType !== 'mouse') hover = null; if (screen === 'play' && e.type !== 'pointercancel') put(q); }
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  $('next').addEventListener('click', function () { if (R.start(run)) take(); });
  window.addEventListener('keydown', function (e) { if (screen !== 'play' || !chosen) return; if (e.key === 'ArrowLeft') move(-1); else if (e.key === 'ArrowRight') move(1); else if (e.key === 'Escape') { chosen = null; panel(); } });

  // ---------- one frame ----------
  function step(dt) {
    clock += dt; chordT = Math.max(0, chordT - dt); shake = Math.max(0, shake - dt * 2.2);
    if (screen === 'title') { if ((botT -= dt) < 0) { botT = 0.8; run.lives = 5; if (run.over || (!run.foes.length && !run.queue.length && !R.start(run))) begin(level, true); } }
    if (screen !== 'end' || run.won) { FairPlay.even(dt, function (p) { if (!run.over) R.step(run, p); }); take(); }
    var i, n, k = 0; for (i = 0; i < run.band.length; i++) { n = run.band[i]; n.played = Math.max(0, n.played - dt * 4.5); n.hit = Math.max(0, n.hit - dt * 3); }
    for (i = 0; i < notes.length; i++) { n = notes[i]; n.t += dt / 0.2; if (n.f.hp > 0) { n.tx = n.f.x; n.ty = n.f.y; } if (n.t < 1) notes[k++] = n; } notes.length = k; k = 0;
    for (i = 0; i < glad.length; i++) { n = glad[i]; n.t += dt; if (n.t < 1.5) glad[k++] = n; } glad.length = k;
    if (screen === 'play') listen();
  }
  // Sound is planned a little ahead on the sound clock, so the beat is steady even if a frame is late.
  function listen() {
    var left = run.beatLen - run.beatT, beat = (run.beat + 1) % R.BEATS, id = (run.bar + (beat ? 0 : 1)) * 8 + beat;
    if (left > 0.09 || heard === id || run.over) return; heard = id;
    if (K.muted()) return; var ac = K.audio(); if (!ac) return;
    var at = ac.currentTime + Math.max(0, left) + 0.01, bar = run.bar + (beat ? 0 : 1), seen = {};
    M.tick(beat, at);
    run.band.forEach(function (m) {
      if (!R.plays(m, beat)) return; var k = m.kind; seen[k] = (seen[k] || 0) + 1; if (seen[k] > 2) return;       // three of the same would only be louder
      var near = run.foes.some(function (f) { return Math.hypot(m.x + 0.5 - f.x, m.y + 0.5 - f.y) < R.BAND[k].range + 0.6; });
      M.play(m, level, bar, beat, at, near);
    });
  }
  function ring(c, x, y, r, col) { c.globalAlpha = 0.16; c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.globalAlpha = 0.7; c.strokeStyle = col; c.lineWidth = 2; c.stroke(); c.globalAlpha = 1; }
  function player(c, m, t) {
    var x = X(m.x + 0.5), y = Y(m.y + 0.5), p = m.played, on = p > 0.35, hop = Math.sin(Math.min(1, p) * Math.PI) * t * 0.1;
    if (p > 0) { c.globalAlpha = p; K.put(c, A.glow(m.kind), x, y, t * (0.75 + 0.25 * p)); c.globalAlpha = 1; }
    K.put(c, A.shadow(), x, y + t * 0.42, t);
    K.put(c, A.who(m.kind, on), x, y - t * 0.04 - hop, t * (1.02 + p * 0.09 + m.up * 0.04), Math.sin(clock * 3 + m.id) * 0.03);
    for (var i = 0; i < m.up; i++) K.label(c, '★', x - t * 0.3 + i * t * 0.22, y + t * 0.4, t * 0.3, '#ffd23e');
  }
  function foe(c, f, t) {
    var x = X(f.x), s = t * (A.SIZE[f.kind] || 0.98), sp = R.FOES[f.kind].sp * (f.slow > 0 ? 0.5 : 1), ph = clock * (4 + sp * 5) + f.id, y = Y(f.y) - s * 0.12 - Math.abs(Math.sin(ph)) * t * 0.07, k = f.hit > 0 ? 1.13 : 1, g = 1 - f.hp / f.full;
    K.put(c, A.shadow(), x, Y(f.y) + s * 0.3, s); K.put(c, A.grump(f.kind, false), x, y, s * k, Math.sin(ph) * 0.07);
    if (g > 0.03) { c.globalAlpha = Math.min(0.85, g); K.put(c, A.grump(f.kind, true), x, y, s * k, Math.sin(ph) * 0.07); c.globalAlpha = 1; }
    if (g > 0) { var w = s * 0.62; c.fillStyle = 'rgba(15,8,35,.6)'; c.fillRect(x - w / 2, y - s * 0.62, w, 5); c.fillStyle = '#ff7fae'; c.fillRect(x - w / 2, y - s * 0.62, w * g, 5); }
  }
  function draw(dt) {
    var c = st.ctx, t = o.tile, i, all = [], n, w = st.w, on = run.beat, pulse = Math.max(0, 1 - run.beatT / run.beatLen);
    st.home(); c.drawImage(place(run.level), 0, 0, st.w, st.h);
    // the string of lights blinks with the beat: one lamp for every light bulb that is left counts below
    for (i = 0; i < Math.max(9, Math.ceil(w / 46)); i++) { var u = (i + 0.5) / Math.max(9, Math.ceil(w / 46)), q = ((u - 0.1) * 2 % 1 + 1) % 1, lit = (i + on) % 2 === 0; c.fillStyle = ['#ffd23e', '#ff7fae', '#5fd1c4', '#ff9a4d'][i % 4]; c.globalAlpha = lit ? 0.6 + 0.4 * pulse : 0.38; c.beginPath(); c.arc(u * w, 62 + Math.sin(q * Math.PI) * 16, lit ? 6 : 5, 0, 7); c.fill(); } c.globalAlpha = 1;
    if (shake > 0 && !K.calm) c.translate(Math.sin(clock * 71) * shake * 7, Math.cos(clock * 83) * shake * 7);
    if (screen === 'play') {
      if (chosen) ring(c, X(chosen.x + 0.5), Y(chosen.y + 0.5), R.BAND[chosen.kind].range * t, A.COLOR[chosen.kind]);
      else if (hover && hover.on && !R.at(run, hover.x, hover.y)) {
        var ok = R.canBuild(run, hover.x, hover.y); c.fillStyle = ok ? 'rgba(255,255,255,.28)' : 'rgba(240,70,60,.35)'; K.box(c, X(hover.x) + 2, Y(hover.y) + 2, t - 4, t - 4, 9); c.fill();
        if (ok) { ring(c, X(hover.x + 0.5), Y(hover.y + 0.5), R.BAND[pick].range * t, A.COLOR[pick]); c.globalAlpha = 0.6; K.put(c, A.who(pick, false), X(hover.x + 0.5), Y(hover.y + 0.46), t); c.globalAlpha = 1; }
      }
    }
    K.put(c, A.amp(!run.over || run.won), X(run.l.goal.x), Y(run.l.goal.y + 0.15), t * (0.98 + (on % 4 ? 0 : 0.05 * pulse)));
    run.band.forEach(function (m) { all.push({ y: m.y + 0.9, m: m }); }); run.foes.forEach(function (f) { all.push({ y: f.y + 0.35, f: f }); }); all.sort(function (a, b) { return a.y - b.y; });
    all.forEach(function (a) { if (a.m) player(c, a.m, t); else foe(c, a.f, t); });
    glad.forEach(function (g) { var s = t * (A.SIZE[g.kind] || 0.98), hop = Math.abs(Math.sin(g.t * 9)) * t * 0.35; c.globalAlpha = Math.min(1, (1.5 - g.t) * 2.5); K.put(c, A.grump(g.kind, true), X(g.x + g.way * g.t * 0.7), Y(g.y) - hop - g.t * t * 0.5, s, Math.sin(g.t * 13) * 0.25); }); c.globalAlpha = 1;
    for (i = 0; i < notes.length; i++) { n = notes[i]; K.put(c, A.note(n.kind), X(n.x + (n.tx - n.x) * n.t), Y(n.y + (n.ty - n.y) * n.t) - Math.sin(n.t * Math.PI) * t * 0.45, t * 0.52, Math.sin(n.t * 6) * 0.3); }
    fx.draw(c, dt); st.home();
    if (screen === 'play') { strip(c); hud(); }
    else if (screen === 'title') poster(c);
  }
  // the whole band along the bottom of the title, playing on the beat
  function poster(c) {
    var s = Math.min(st.w / 5.1, st.h * 0.17, 150), kinds = ['drum', 'bells', 'trumpet', 'bass', 'diva'];
    kinds.forEach(function (k, i) {
      var p = R.BAND[k].beats.indexOf(run.beat) >= 0 ? Math.max(0, 1 - run.beatT / run.beatLen * 0.8) : 0, x = st.w / 2 + (i - 2) * s * 1.02, y = st.h - s * 0.62 - (i % 2 ? s * 0.12 : 0);
      if (p) { c.globalAlpha = p; K.put(c, A.glow(k), x, y, s * 0.8); c.globalAlpha = 1; }
      K.put(c, A.shadow(), x, y + s * 0.42, s); K.put(c, A.who(k, p > 0.3), x, y - Math.sin(p * Math.PI) * s * 0.1, s * (1 + p * 0.05), Math.sin(clock * 3 + i) * 0.03);
    });
  }
  // The 8 beats: who plays on which. Two or more colours in one column can make a chord.
  function strip(c) {
    var w = o.stripW, x0 = (st.w - w) / 2, y0 = o.strip, h = 48, cw = w / 8, i;
    c.fillStyle = 'rgba(18,10,40,.78)'; K.box(c, x0, y0, w, h, 13); c.fill();
    for (i = 0; i < 8; i++) {
      var x = x0 + i * cw, now = i === run.beat, seen = {}, kinds = [];
      run.band.forEach(function (m) { if (R.plays(m, i) && !seen[m.kind]) { seen[m.kind] = 1; kinds.push(m.kind); } });
      c.fillStyle = now ? 'rgba(255,255,255,.34)' : i % 4 ? 'rgba(255,255,255,.07)' : 'rgba(255,255,255,.15)'; K.box(c, x + 2, y0 + 3, cw - 4, h - 6, 9); c.fill();
      var mine = chosen && R.plays(chosen, i); if (mine) { c.strokeStyle = A.COLOR[chosen.kind]; c.lineWidth = 3; c.stroke(); }
      kinds.forEach(function (k, n) { var many = kinds.length, dx = many < 3 ? (n - (many - 1) / 2) * 15 : (n % 3 - 1) * 14 + (n > 2 ? 7 : 0), dy = many < 4 ? 0 : n < 3 ? -7 : 8; c.fillStyle = A.COLOR[k]; c.beginPath(); c.arc(x + cw / 2 + dx, y0 + h / 2 + dy, now ? 8 : 6, 0, 7); c.fill(); });
    }
  }
  var cards = null;
  function hud() {
    K.text($('coins'), '🪙 ' + run.coins); K.text($('lives'), '💡 ' + run.lives); K.text($('wave'), Math.max(1, run.wave) + '/' + run.l.waves.length); K.text($('score'), run.score.toLocaleString('en'));
    cards = document.getElementsByClassName('card'); for (var i = 0; i < cards.length; i++) { var poor = run.coins < R.BAND[cards[i].getAttribute('data-kind')].cost; if (cards[i].pkPoor !== poor) { cards[i].pkPoor = poor; cards[i].classList.toggle('poor', poor); } }
    if (chosen) { var p = R.upCost(chosen) > run.coins; if (p !== panel.poor) { panel.poor = p; $('upBtn').classList.toggle('poor', p); } }
    var calm = !ShowMe.on && !run.queue.length && !run.foes.length && !run.over && run.wave < run.l.waves.length, b = $('next'); if (b.pkOn !== calm) { b.pkOn = calm; b.classList.toggle('show', calm); }
    if (calm) K.text(b, run.wave ? '▶ Next +' + Math.floor(run.rest) + '🪙' : '▶ Start');
  }

  // ---------- screens ----------
  function start(n) { K.audio(); film(function () { go(n); }); }
  // Moving pictures before the first level: two musicians beside the road, each on beats of its own, hardly reach
  // the big grump. Move one of them to the beats of the other, and it is a chord.
  function film(then) {
    ShowMe.first({ key: 'beatthegrumps.intro', secs: 13, skipAt: { right: 12, top: 78 }, then: then, script: function* (h) {
      begin(0, false); run.l = Object.assign({}, run.l, { band: ['drum', 'trumpet'] }); run.coins = 160; run.wave = 1; run.rest = 99; screen = 'play'; show('play'); shop();
      function at(x, y) { return function () { return { x: X(x), y: Y(y) }; }; }
      function card(k) { return document.querySelector('.card[data-kind="' + k + '"]'); }
      function* bring(kind, x, y) {
        yield h.go(card(kind), 0.55); choose(kind); h.press(true); yield 0.15;
        var a = card(kind).getBoundingClientRect(), t = 0; a = { x: a.left + a.width / 2, y: a.top + a.height / 2 };
        yield function (dt) { t += dt; var k = ShowMe.soft(t / 0.7), b = { x: X(x + 0.5), y: Y(y + 0.5) }, p = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }; h.at(p); hover = square({ clientX: p.x, clientY: p.y }); return t > 0.8; };
        hover = null; put({ x: x, y: y, on: true }); h.press(false); yield 0.25;
      }
      yield 0.6;
      yield* bring('drum', 3, 2);
      var f = R.foe(run, 'big', 1.6, 0); f.hp = f.full = 125; K.sfx('wave');
      yield* bring('trumpet', 4, 2);
      h.hide(); yield 0.5;
      h.ring(function () { return { x: st.w / 2, y: o.strip + 24, w: o.stripW, h: 48, round: 13 }; }, 1.5); yield 1.3;      // the beats: never in the same square
      var m = R.at(run, 4, 2);
      yield h.go(at(4.5, 2.5), 0.5); yield h.tap(function () { chosen = m; K.sfx('click'); panel(); });
      yield h.go($('backBeat'), 0.5); yield h.tap(function () { move(-1); }); yield 0.12; yield h.tap(function () { move(-1); });
      h.hide(); h.ring(function () { return { x: st.w / 2 - o.stripW * 7 / 16, y: o.strip + 24, w: o.stripW / 8, h: 48, round: 9 }; }, 2.2);
      var t = 0; yield function (dt) { t += dt; return run.cheered > 0 || t > 6; };
      h.mark(true, at(4, 4)); yield 1.4;
    } });
  }
  function go(n) { begin(n, false); screen = 'play'; show('play'); toast(n ? R.LEVELS[n].name : 'Tap beside the road\nto place your band', R.LEVELS[n].tip); }
  function over() {
    screen = 'end'; chosen = null; K.sfx(run.won ? 'win' : 'end'); var better = run.won && keep(level, run.stars, run.score), last = level === N - 1;
    if (run.won) for (var i = 0; i < 5; i++) fx.burst(st.w * (0.15 + i * 0.17), st.h * 0.35, 22, ['#ffd23e', '#ff7fae', '#5fd1c4', '#ff9a4d'], 330, 7, 160);
    $('endTitle').textContent = run.won ? (last ? 'Everybody dances!' : 'Encore!') : 'They pulled the plug!'; $('endStars').textContent = run.won ? '⭐⭐⭐'.slice(0, run.stars) : ''; $('endSize').textContent = 'You cheered up ' + run.cheered + ' grumps.' + (run.bestChord > 1 ? ' Best chord: ×' + run.bestChord + '.' : '');
    $('endScore').textContent = run.score.toLocaleString('en'); $('endBest').textContent = better ? '🎉 New best!' : save.points ? 'All levels: ' + save.points.toLocaleString('en') : '';
    $('againBtn').textContent = run.won && !last ? '▶ Next' : '↻ Again'; $('endCompare').textContent = '';
    setTimeout(function () { show('end'); if (window.Leaderboard) { Leaderboard.poll(); Leaderboard.compare($('endCompare'), 'best'); } if (window.Mailbox) Mailbox.finished(); }, run.won ? 1300 : 900);
  }
  function home() { screen = 'title'; begin(next(), true); show('title'); title(); }
  function title() {
    $('titleBest').textContent = save.points ? '🏅 ' + save.points.toLocaleString('en') : ''; var box = $('levels'); box.innerHTML = '';
    R.LEVELS.forEach(function (l, n) { var b = document.createElement('button'); b.textContent = n + 1; b.disabled = !open(n); b.setAttribute('aria-label', 'Level ' + (n + 1) + ', ' + l.name + ', ' + (save.stars[n] || 0) + ' stars'); if (save.stars[n]) b.setAttribute('data-stars', '⭐⭐⭐'.slice(0, save.stars[n])); if (n === next()) b.className = 'next1'; b.addEventListener('click', function () { start(n); }); box.appendChild(b); });
    if (window.Chapters) Chapters.show(box, { per: 8, names: ['Home town', 'On tour', 'World stars'], now: next() + 1 });
  }
  $('playBtn').addEventListener('click', function () { start(next()); }); $('homeBtn').addEventListener('click', home); $('againBtn').addEventListener('click', function () { start(run.won ? Math.min(N - 1, level + 1) : level); });
  K.mute($('muteBtn'));
  document.addEventListener('visibilitychange', function () { if (document.hidden) loop.stop(); else loop.start(); });
  st.onfit = fit;
  var loop = K.loop(st, step, draw);
  st.fit(); begin(next(), true); title();
  function pic(id, fn) { var cv = $(id), c = cv.getContext('2d'); c.scale(2, 2); c.fillStyle = '#4b3d80'; K.box(c, 0, 0, 84, 62, 12); c.fill(); fn(c); }
  pic('pic1', function (c) { K.put(c, A.who('drum', true), 24, 34, 42); K.put(c, A.note('drum'), 47, 17, 19); K.put(c, A.grump('grump', false), 66, 35, 34); });
  pic('pic2', function (c) { [['drum', 15], ['trumpet', 42], ['bells', 69]].forEach(function (p) { K.put(c, A.glow(p[0]), p[1], 27, 17); K.put(c, A.who(p[0], true), p[1], 26, 29); c.fillStyle = A.COLOR[p[0]]; c.beginPath(); c.arc(42 + (p[1] - 42) * 0.42, 52, 5, 0, 7); c.fill(); }); });
  pic('pic3', function (c) { K.put(c, A.grump('grump', true), 23, 34, 38, -0.15); K.put(c, A.grump('big', true), 58, 34, 42, 0.12); });
  var todo = []; Object.keys(R.FOES).forEach(function (k) { todo.push(function () { A.grump(k, false); }, function () { A.grump(k, true); }); }); Object.keys(R.BAND).forEach(function (k) { todo.push(function () { A.who(k, false); A.glow(k); }, function () { A.who(k, true); A.note(k); }); });
  (function warm() { if (todo.length) { todo.pop()(); setTimeout(warm, 25); } })();
  loop.start();
  window.__game = { run: function () { return run; }, start: start, screen: function () { return screen; }, layout: o, stage: st, bot: function () { R.bot(run, true); } };
})();
