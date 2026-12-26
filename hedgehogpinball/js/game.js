/* Hedgehog Pinball: screens, input and drawing. Rules in rules.js, looks in draw.js, the frame in shared/endless.js. */
(function () {
  'use strict';
  var R = window.Rules, K = window.PlayKit, A = window.Art, D = window.Draw, $ = function (id) { return document.getElementById(id); };
  var st = K.stage($('stage')), g = R.newGame(3), mode = 'title', u = 30, ox = 0, oy = 0, dirty = true, time = 0, acc = 0, fx = EndlessKit.fx(), shake = 0, owl = null, flash = 0, L = D.NIGHTS[0], face = {}, bump = [0, 0], auto = { r: R.rng(5) }, hint = 0, trail = [];
  var SAY = { frog: '🐸 Boing!', rabbit: '🐰 Two hedgehogs!', owl: '🦉 I will catch you', beaver: '🦫 Dam!', mole: 'Tunnel!', fox: '🦊 Off for a walk', squirrel: '🐿️ Acorns!', bear: '🐻 Stomp!', firefly: '✨ Double points!' };

  K.sounds({
    flip: [['square', 180, 90, 0.05, 0.06]], shot: [['sine', 220, 520, 0.1, 0.16]], wall: [['triangle', 170, 90, 0.06, 0.14]], shroom: [['sine', 330, 700, 0.12, 0.2]], nudge: [['triangle', 300, 200, 0.12, 0.2]],
    wake: [['triangle', 523, 523, 0.09, 0.2], ['triangle', 659, 659, 0.09, 0.2, 0.08], ['triangle', 880, 880, 0.2, 0.2, 0.16]], hit: [['triangle', 440, 660, 0.1, 0.2], ['sine', 880, 1100, 0.08, 0.08, 0.03]], acorn: [['sine', 900, 1400, 0.09, 0.14]],
    stamp: [['sine', 110, 40, 0.35, 0.4]], dig: [['sawtooth', 200, 60, 0.25, 0.1]], pop: [['sine', 200, 800, 0.16, 0.2]], saved: [['sine', 260, 1040, 0.35, 0.22]], lost: [['triangle', 440, 220, 0.3, 0.2], ['triangle', 330, 110, 0.5, 0.2, 0.2]],
    party: [['triangle', 523, 523, 0.12, 0.2], ['triangle', 659, 659, 0.12, 0.2, 0.12], ['triangle', 784, 784, 0.12, 0.2, 0.24], ['triangle', 1047, 1047, 0.5, 0.22, 0.36]], go: [['sine', 700, 300, 0.2, 0.14]], over: [['triangle', 392, 196, 0.5, 0.2], ['triangle', 294, 98, 0.8, 0.2, 0.35]]
  });
  var kit = EndlessKit.create({
    hud: '<span id="mult">×1</span><span id="left" aria-label="Hedgehogs left"></span>', dailyLabel: 'Forest of the day',
    badges: [
      { id: 'party', icon: '🎉', name: 'Wake the whole forest', test: function () { return g.night > 1; } },
      { id: 'x15', icon: '🔥', name: 'Reach ×15', test: function () { return g.best >= 15; } },
      { id: 'night4', icon: '🌙', name: 'Reach the fourth night', test: function () { return g.night >= 4; } },
      { id: 'woke40', icon: '⏰', name: 'Wake 40 animals in one round', test: function () { return g.woken >= 40; } },
      { id: 'k100', icon: '💯', name: 'Score 100,000', test: function (r) { return r.score >= 1e5; } },
      { id: 'm1', icon: '👑', name: 'Score 1,000,000', test: function (r) { return r.score >= 1e6; } }
    ],
    start: function (round) { g = R.newGame(round.seed); mode = 'play'; clear(); hint = kit.once('flip') ? 1 : 0; },
    home: function () { mode = 'title'; g = R.newGame(3); clear(); }
  });
  function clear() { fx.clear(); trail = []; owl = null; shake = flash = 0; face = {}; dirty = true; held = {}; }

  st.onfit = function () {
    var top = mode === 'title' ? 58 : 58; u = Math.min(st.w / 10.1, (st.h - top - 8) / R.H); ox = (st.w - 10 * u) / 2; oy = top + Math.max(0, (st.h - top - R.H * u) * 0.35); dirty = true; K.dropPics(); warm();
    if (kit) lives();
  };
  function warm() {
    var list = [];
    ['up', 'hey', 'zz'].forEach(function (m) { R.NAMES.forEach(function (k) { list.push(function () { D.animal(k, m, u * 0.76 * (k === 'bear' ? 1.12 : 1) * 2.5); }); }); });
    list.push(function () { D.dam(u * 1.35); D.acorn(u * 1.05); D.puff(u * 3.4); D.puff(u * 3); D.hog(u * R.R * 2.35, true, ''); D.hog(u * R.R * 2.35, false, 'eek'); }); EndlessKit.warm(list);
  }
  function lives() {
    var box = $('left'); if (box.count === g.left && box.u === u) return; box.count = g.left; box.u = u; box.textContent = ''; box.setAttribute('aria-label', g.left + ' hedgehogs left');
    var c = document.createElement('canvas'), p = D.hog(26); c.width = p.width; c.height = p.height; c.getContext('2d').drawImage(p, 0, 0); box.appendChild(c); box.appendChild(document.createTextNode(g.left));
  }

  // ---------- input: the left half of the screen is the left flipper ----------
  var cv = $('stage'), held = {};
  function sides() { var on = [false, false], k; for (k in held) on[held[k]] = true; R.press(g, 0, on[0]); R.press(g, 1, on[1]); }
  function down(id, side) { if (mode !== 'play') return; if (g.state === 'carry' && R.let_go(g)) { K.sfx('go'); if (hint) hint = 2; return; } held[id] = side; sides(); if (hint === 2) { hint = 0; kit.once('flip', true); } }
  cv.addEventListener('pointerdown', function (e) { if (e.button > 0) return; down(e.pointerId, e.clientX < st.w / 2 ? 0 : 1); });
  function up(e) { delete held[e.pointerId]; sides(); }
  window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  window.addEventListener('blur', function () { held = {}; sides(); });
  var KEYS = { ArrowLeft: 0, a: 0, z: 0, ArrowRight: 1, d: 1, m: 1 };
  window.addEventListener('keydown', function (e) { if (mode !== 'play') return; if (e.key === ' ' || e.key === 'ArrowDown') { e.preventDefault(); if (!e.repeat && g.state === 'carry') down('space', 0); delete held.space; return; } if (KEYS[e.key] === undefined) return; e.preventDefault(); if (!e.repeat) down(e.key, KEYS[e.key]); });
  window.addEventListener('keyup', function (e) { if (held[e.key] !== undefined) { delete held[e.key]; sides(); } });

  // ---------- what happened ----------
  function X(x) { return ox + x * u; } function Y(y) { return oy + y * u; }
  function events() {
    g.events.splice(0).forEach(function (e) {
      var x = X(e.x || 5), y = Y(e.y || 5), quiet = mode === 'title', s = quiet ? function () { /* the title is silent */ } : K.sfx;
      if (e.type === 'points') { if (!quiet) fx.word('+' + e.points.toLocaleString('en'), x, y, e.big); return; }
      if (e.type === 'flip') s('flip'); if (e.type === 'shot') s('shot'); if (e.type === 'wall') s('wall', 1, Math.min(1, e.hard / 16));
      if (e.type === 'shroom') { s('shroom'); bump[e.n] = 1; } if (e.type === 'dam') s('wall', 1.4);
      if (e.type === 'nudge') { s('nudge'); fx.burst(x, y, 5, ['#9fc4e8', '#fff'], 90, 3, 60); }
      if (e.type === 'hit') { s('hit', 0.9 + Math.min(e.chain, 14) * 0.06); fx.ring(x, y, u * 0.8, '#fff'); fx.burst(x, y, 6, ['#ffe27a', '#fff'], 150, 3, 0); }
      if (e.type === 'wake') { s('wake', 0.9 + R.awake(g) * 0.06); fx.ring(x, y, u * 0.9, '#ffe27a'); fx.burst(x, y, 18, ['#ffe27a', '#fff', '#9fe0b4', '#ff9ad0'], 230, 4, 80); shake = 0.35; pop(); if (!quiet) { K.buzz(20); kit.toast(SAY[e.kind]); } }
      if (e.type === 'lucky') { s('acorn', 1.3); fx.burst(x, y, 14, ['#ffe27a'], 260, 4, 0); }
      if (e.type === 'acorn') { s('acorn'); fx.burst(x, y, 6, ['#ffcf4a', '#fff'], 120, 3, 0); }
      if (e.type === 'stamp') { s('stamp'); shake = 1; fx.ring(x, y, u * 2.6, '#ffb27a'); }
      if (e.type === 'dig' || e.type === 'pop') { s(e.type); fx.burst(x, y, 10, ['#8a5f3f', '#5f3e28', '#c09468'], 150, 4, 420); }
      if (e.type === 'saved') { s('saved'); if (e.by === 'spring') { fx.burst(X(5), Y(R.H - 0.4), 16, ['#9fe0b4', '#fff'], 260, 4, 200); if (!quiet) kit.toast('Once more!'); } else if (!quiet) kit.toast('🦉 Got you!'); }
      if (e.type === 'lost') { s('lost'); if (!quiet) K.buzz(80); pop(); }
      if (e.type === 'party') { s('party'); flash = 0.6; shake = 0.6; if (!quiet) kit.toast('🎉 Forest party!'); for (var i = 0; i < 5; i++) fx.burst(X(1.5 + i * 1.8), Y(4 + (i % 2) * 4), 18, ['#ffe27a', '#ff9ad0', '#8fe3ff', '#9fe0b4'], 260, 4, 240); }
      if (e.type === 'night') { dirty = true; flash = 0.8; if (!quiet) kit.toast('🌙 Night ' + e.night); }
      if (e.type === 'go') owl = { x: ox + R.carried(g).x * u, y: Y(R.carried(g).y) - u * 0.75, t: 0 };
      if (e.type === 'over' && mode === 'play') over();
    });
  }
  function pop() { var m = $('mult'); m.classList.remove('up'); void m.offsetWidth; m.classList.add('up'); }
  function over() {
    mode = 'over'; K.sfx('over'); lives();
    var c = document.createElement('canvas'), q = c.getContext('2d'), woke = g.animals.filter(function (a) { return a.awake; }), i; c.width = 520; c.height = 220; c.style.width = '260px';
    q.scale(2, 2); q.fillStyle = A.lin(q, 0, 110, L.sky[1], L.moss[1]); q.fillRect(0, 0, 260, 110); for (i = 0; i < 30; i++) K.disc(q, A.rnd(i) * 260, A.rnd(i + 40) * 60, 0.6 + A.rnd(i + 9), '#fff'); K.oval(q, 130, 118, 170, 34, L.moss[2]);
    A.put(q, D.hog(66), 130, 66, 1); woke.slice(0, 4).forEach(function (a, k) { A.put(q, D.animal(a.kind, 'hey', 44), [76, 184, 34, 226][k], 74 + (k > 1 ? 5 : 0), 1); });
    kit.finish({ score: g.score, title: 'Good night!', quip: (g.woken === 1 ? '1 animal' : g.woken + ' animals') + ' woken · best ×' + g.best + ' · night ' + g.night, pic: c });
  }

  // ---------- every frame ----------
  function frame(dt) {
    time += dt; shake = Math.max(0, shake - dt * 2.6); flash = Math.max(0, flash - dt * 1.6);
    if (mode !== 'over') {
      acc += dt;
      while (acc >= R.STEP) { if (mode === 'title' && (auto.n = (auto.n || 0) + 1) % 5 === 0) R.bot(g, 1, auto.r); R.step(g, R.STEP); acc -= R.STEP; if (mode === 'title' && g.over) { g = R.newGame(Math.floor(time * 60) + 1); dirty = true; } }
      events();
    }
    if (mode === 'play') { kit.score(g.score); K.text($('mult'), '×' + g.mult); lives(); }
    draw(dt);
  }
  function draw(dt) {
    var c = st.ctx, i, a, b, p, q, k;
    if (dirty) { st.still(function (d) { L = D.forest(d, st.w, st.h, g.night, ox, oy, u); }); dirty = false; }
    st.paint();
    if (shake > 0 && !K.calm) c.setTransform(st.dpr, 0, 0, st.dpr, Math.sin(time * 71) * shake * 5 * st.dpr, Math.cos(time * 63) * shake * 5 * st.dpr);
    // fireflies in the air
    for (i = 0; i < 12; i++) { q = 0.5 + 0.5 * Math.sin(time * (1 + i * 0.13) + i * 2); c.globalAlpha = 0.25 + q * 0.6; A.put(c, D.puff(16), X(1 + A.rnd(i) * 8 + Math.sin(time * 0.4 + i) * 0.7), Y(2 + A.rnd(i + 30) * 11 + Math.cos(time * 0.5 + i * 2) * 0.6), 0.6 + q * 0.5); } c.globalAlpha = 1;
    if (g.animals.some(function (o) { return o.kind === 'mole'; })) A.put(c, D.hole(u * 1.25, g.tunnel.open ? 1 : 0), X(g.tunnel.x), Y(g.tunnel.y + 0.3), 1);
    if (g.glow > 0) { c.globalAlpha = Math.min(0.5, g.glow * 0.3) * (0.8 + 0.2 * Math.sin(time * 9)); g.balls.forEach(function (o) { if (!(o.under > 0)) A.put(c, D.puff(u * 3.4), X(o.x), Y(o.y), 1); }); c.globalAlpha = 1; }
    g.acorns.forEach(function (o, n) { k = K.ease(o.t, 0, 1); A.put(c, D.acorn(u * 1.05), X(o.fx + (o.x - o.fx) * k), Y(o.fy + (o.y - o.fy) * k - Math.sin(k * 3.14) * 1.5 + (k === 1 ? Math.sin(time * 3 + n) * 0.06 : 0)), 1, (1 - k) * 6); });
    // the lucky one to wake first
    if (g.state === 'carry' && g.lit >= 0 || g.first && g.lit >= 0) { a = g.animals[g.lit]; c.strokeStyle = 'rgba(255,226,122,' + (0.55 + 0.35 * Math.sin(time * 6)) + ')'; c.lineWidth = 4; c.beginPath(); c.arc(X(a.x), Y(a.y), u * (a.r + 0.32 + 0.06 * Math.sin(time * 6)), 0, 7); c.stroke(); A.put(c, D.star(u * 0.8), X(a.x) + u * 0.8, Y(a.y) - u * 0.85, 1, Math.sin(time * 3) * 0.2); }
    for (i = 0; i < g.animals.length; i++) animal(c, g.animals[i], i);
    for (i = 0; i < 2; i++) { bump[i] = Math.max(0, bump[i] - dt * 4); k = 1 + Math.sin(bump[i] * 9) * bump[i] * 0.22; A.put(c, D.shroom(u * 1.15), X(R.SHROOMS[i][0]), Y(R.SHROOMS[i][1]), k); }
    if (g.dam > 0) { c.globalAlpha = g.dam < 2.5 ? 0.55 + 0.45 * Math.sin(time * 14) : 1; A.put(c, D.dam(u * 1.35), X(R.DAM[0]), Y(R.DAM[1] + 0.12), 1); c.globalAlpha = 1; }
    if (g.safe > 0 && g.state === 'play') { c.strokeStyle = 'rgba(159,224,180,' + (g.safe < 2 ? 0.35 + 0.35 * Math.sin(time * 12) : 0.7) + ')'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); for (i = 0; i <= 14; i++) c[i ? 'lineTo' : 'moveTo'](X(3.5 + i * 3 / 14), Y(R.H - 0.35 + (i % 2) * 0.22)); c.stroke(); c.lineCap = 'butt'; }
    flippers(c);
    for (i = trail.length - 1; i >= 0; i--) { q = trail[i]; q.t += dt * 3.4; if (q.t >= 1) { trail.splice(i, 1); continue; } c.globalAlpha = (1 - q.t) * 0.28; K.disc(c, q.x, q.y, u * R.R * (1 - q.t * 0.5), L.glow); } c.globalAlpha = 1;
    for (i = 0; i < g.balls.length; i++) { b = g.balls[i]; if (b.under > 0) continue; if (b.vx * b.vx + b.vy * b.vy > 70 && trail.length < 40) trail.push({ x: X(b.x), y: Y(b.y), t: 0 }); A.put(c, D.hog(u * R.R * 2.35, b.little, b.y > 14.9 && b.vy > 2 ? 'eek' : ''), X(b.x), Y(b.y), 1, b.a); }
    if (g.state === 'carry') { p = R.carried(g); owlAt(c, X(p.x), Y(p.y) - u * 0.95, Math.cos(g.carry * 1.5)); A.put(c, D.hog(u * R.R * 2.35), X(p.x), Y(p.y), 1, Math.sin(time * 5) * 0.14); }
    else if (owl) { owl.t += dt; owl.y -= dt * u * 5; if (owl.y < -80) owl = null; else owlAt(c, owl.x, owl.y, 0); }
    fx.draw(c, dt);
    if (mode === 'play') helper(c);
    if (mode === 'title') { c.fillStyle = 'rgba(8,16,38,.32)'; c.fillRect(-9, -9, st.w + 18, st.h + 18); }
    if (flash > 0 && !K.calm) { c.fillStyle = 'rgba(255,248,215,' + flash * 0.7 + ')'; c.fillRect(-20, -20, st.w + 40, st.h + 40); }
  }
  function animal(c, a, i) {
    var size = u * a.r * 2.5, x = X(a.x), y = Y(a.y), k = 1 + Math.sin(a.bump * 9) * a.bump * 0.16, party = g.state === 'party';
    if (!a.awake) {
      A.put(c, D.animal(a.kind, 'zz', size), x, y, k * (1 + Math.sin(time * 1.8 + i) * 0.025));
      for (var z = 0; z < 2; z++) { var t = (time * 0.5 + z * 0.5 + i * 0.3) % 1; c.globalAlpha = Math.sin(t * 3.14) * 0.85; A.put(c, A.word('z', u * 0.42, '#cfe6ff', '#1c3454'), x + u * (0.55 + t * 0.4), y - u * (0.6 + t * 0.7), 0.7 + t * 0.5); } c.globalAlpha = 1;
      if (a.need > 1) for (z = 0; z < a.need; z++) { K.disc(c, x + (z - (a.need - 1) / 2) * u * 0.34, y + u * (a.r + 0.32), u * 0.12, '#14233f'); K.disc(c, x + (z - (a.need - 1) / 2) * u * 0.34, y + u * (a.r + 0.32), u * 0.085, z < a.hits ? '#ffe27a' : '#5b7898'); }
      return;
    }
    var hop = party ? Math.abs(Math.sin(time * 7 + i)) * 0.5 : a.kind === 'fox' ? Math.abs(Math.sin(time * 8)) * 0.12 : 0;
    A.put(c, D.puff(u * 3), x, y, 1); A.put(c, D.animal(a.kind, a.bump > 0.1 || party ? 'hey' : 'up', size), x, y - hop * u, k, a.kind === 'fox' ? Math.sin(time * 8) * 0.07 : party ? Math.sin(time * 9 + i) * 0.15 : Math.sin(time * 2.4 + i) * 0.04);
    if (a.kind === 'owl' && a.used) { c.globalAlpha = 0.85; A.put(c, A.word('✓', u * 0.5, '#9fe0b4', '#1c3454'), x + u * 0.8, y - u * 0.7, 1); c.globalAlpha = 1; }
  }
  function owlAt(c, x, y, lean) {
    var f = Math.sin(time * 11) * 0.5;
    A.both(function (s) { c.save(); c.translate(x + s * u * 0.5, y); c.rotate(s * (f - 0.2)); c.scale(s, 1); A.P(c, 'M0 0 Q' + u * 0.7 + ' ' + -u * 0.75 + ' ' + u * 1.35 + ' ' + -u * 0.15 + ' Q' + u * 1.15 + ' ' + u * 0.05 + ' ' + u * 1.05 + ' ' + u * 0.12 + ' Q' + u * 0.85 + ' ' + u * 0.1 + ' ' + u * 0.7 + ' ' + u * 0.28 + ' Q' + u * 0.4 + ' ' + u * 0.2 + ' 0 ' + u * 0.4 + 'Z', '#7a573f', '#fff8dc', 2.5); c.restore(); });
    A.put(c, D.animal('owl', 'up', u * 1.7), x, y, 1, lean * 0.12);
  }
  function flippers(c) {
    for (var s = 0; s < 2; s++) {
      var t = R.tip(g, s), len = Math.hypot(t[2] - t[0], t[3] - t[1]), p = D.flipper(len, R.THICK, u), x = X(t[0]), y = Y(t[1]);
      c.save(); c.translate(x, y); c.rotate(Math.atan2(t[3] - t[1], t[2] - t[0])); if (s) c.scale(1, -1); c.drawImage(p, -(R.THICK * u + 4), -p.height / 4, p.width / 2, p.height / 2); c.restore();
    }
  }
  // The first round: a hand taps to let go, then at the side where the hedgehog comes.
  function helper(c) {
    var t = time % 1.3, press = t < 0.7 ? K.ease(t, 0.25, 0.4) : 1 - K.ease(t, 0.75, 0.9);
    if (g.state === 'carry' && (hint || g.carry > 5)) { K.hand(c, st.w * 0.5, Y(9), 90, press); return; }
    if (hint !== 2 || !g.balls.length) return;
    var b = g.balls[0]; if (b.y > 9) { var side = b.x < 5 ? 0 : 1; K.hand(c, X(side ? 8 : 2), Math.min(st.h - 90, Y(15.4)), 90, press); }
  }

  st.fit(); kit.home(); K.loop(frame, st).start();
  window.__game = { game: function () { return g; }, set: function (v) { g = v; dirty = true; }, kit: kit, stage: st, mode: function () { return mode; }, bot: function () { R.bot(g, 1, auto.r); } };
})();
