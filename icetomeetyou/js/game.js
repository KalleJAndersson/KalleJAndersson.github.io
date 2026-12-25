/* Ice to Meet You: screens, input and drawing. Rules in rules.js, looks in draw.js, the frame in shared/endless.js. */
(function () {
  'use strict';
  var R = window.Rules, K = window.PlayKit, A = window.Art, D = window.Draw, $ = function (id) { return document.getElementById(id); };
  var st = K.stage($('stage')), g = R.newGame(4), mode = 'title', time = 0, acc = 0, L = { u: 48 }, fx = EndlessKit.fx(), shake = 0, dip = 0, swim = [], seats = [], trails = {}, shards = [], rise = 0, hint = false, keys = 0, drag = null, wideNow = 2, alarm = 0;
  var SAY = { chick: 'Extra ball!', fox: 'Ice breaker!', hare: 'The wall stops!', seal: 'Heave ho!' };
  K.sounds({
    launch: [['sine', 320, 760, 0.14, 0.14]], bounce: [['sine', 240, 420, 0.12, 0.22], ['triangle', 480, 700, 0.07, 0.08]], side: [['sine', 900, 800, 0.04, 0.05]], crack: [['square', 1500, 700, 0.05, 0.05], ['triangle', 2100, 1400, 0.07, 0.08]], snow: [['triangle', 660, 520, 0.07, 0.15]], ice: [['triangle', 1320, 1760, 0.1, 0.13], ['sine', 2640, 2200, 0.14, 0.05, 0.03]],
    free: [['triangle', 784, 784, 0.08, 0.17], ['triangle', 1175, 1175, 0.18, 0.17, 0.08]], grab: [['triangle', 523, 523, 0.07, 0.18], ['triangle', 659, 659, 0.07, 0.18, 0.07], ['triangle', 1047, 1047, 0.2, 0.18, 0.14]], splash: [['sawtooth', 500, 120, 0.2, 0.06], ['sine', 300, 700, 0.2, 0.08, 0.06]], boom: [['sawtooth', 200, 45, 0.4, 0.16], ['sine', 110, 38, 0.5, 0.3]],
    leave: [['triangle', 620, 300, 0.3, 0.17], ['triangle', 400, 180, 0.3, 0.14, 0.14]], crash: [['sawtooth', 160, 40, 0.6, 0.18], ['square', 90, 50, 0.4, 0.08]], lift: [['sine', 200, 520, 0.4, 0.18]], alarm: [['square', 420, 380, 0.09, 0.05], ['square', 420, 380, 0.09, 0.05, 0.16]], over: [['triangle', 440, 220, 0.4, 0.2], ['triangle', 330, 110, 0.7, 0.2, 0.3]]
  });
  var kit = EndlessKit.create({
    hud: '<span id="mult" aria-label="Points times">×4</span>', dailyLabel: 'Ice of the day',
    badges: [
      { id: 'free5', icon: '🐧', name: 'Free 5 animals', test: function () { return g.freed >= 5; } },
      { id: 'full', icon: '🚣', name: 'Fill the boat', test: function () { return g.most >= R.SEATS; } },
      { id: 'chain12', icon: '❄️', name: 'Break 12 blocks in one bounce', test: function () { return g.best >= 12; } },
      { id: 'free25', icon: '🦭', name: 'Free 25 animals', test: function () { return g.freed >= 25; } },
      { id: 'min5', icon: '🌅', name: 'Stay afloat for 5 minutes', test: function () { return g.t >= 300; } },
      { id: 'k60', icon: '👑', name: 'Score 60,000', test: function (r) { return r.score >= 60000; } }
    ],
    start: function (round) { g = R.newGame(round.seed); mode = 'play'; clear(); hint = kit.once('drag'); },
    home: function () { mode = 'title'; g = R.newGame(4); clear(); }
  });
  function clear() { fx.clear(); swim = []; seats = []; trails = {}; shards = []; shake = dip = rise = acc = 0; drag = null; wideNow = R.width(g); }
  st.onfit = function () {
    var w = st.w, h = st.h, top = 58; L.u = Math.min(w / R.W, (h - top) / R.H, 60); L.w = L.u * R.W; L.x = (w - L.w) / 2; L.y = Math.max(top, h - L.u * R.H); L.sea = L.y + (R.BOAT + 0.45) * L.u;
    K.dropPics(); st.still(D.sky(w, h, L.sea, L)); var u = L.u, l = []; ['snow', 'ice', 'chick', 'fox', 'hare', 'seal', 'box'].forEach(function (k) { l.push(function () { D.block(k, 0, u); D.block(k, 1, u); }); if (k.length > 3 && k !== 'snow' || k === 'fox') l.push(function () { D.animal(k, 'joy', u * 1.1); D.animal(k, 'ok', u * 1.1); }); }); EndlessKit.warm(l);
  };
  function X(x) { return L.x + x * L.u; } function Y(y) { return L.y + y * L.u; }

  // ---------- the boat follows the finger, wherever it is held ----------
  $('stage').addEventListener('pointerdown', function (e) { if (mode !== 'play' || e.button > 0) return; try { $('stage').setPointerCapture(e.pointerId); } catch (x) { /* made up by a test */ } move(e, true); if (e.pointerType === 'mouse') R.go(g); });
  $('stage').addEventListener('pointermove', function (e) { if (mode === 'play' && (e.pointerType === 'mouse' || drag)) move(e); });
  $('stage').addEventListener('pointerup', function () { drag = null; }); $('stage').addEventListener('pointercancel', function () { drag = null; });
  // A finger moves the boat as far as it moves itself (times 1.25), so it never has to cover the boat. A mouse points at the place.
  function move(e, first) { if (e.pointerType === 'mouse') g.want = (e.clientX - L.x) / L.u; else { if (first || !drag) drag = { x: e.clientX }; g.want += (e.clientX - drag.x) / L.u * 1.25; drag.x = e.clientX; var h = R.width(g) / 2 - 0.1; g.want = Math.max(h, Math.min(R.W - h, g.want)); } if (hint && Math.abs(g.x - R.W / 2) > 0.9) { hint = false; kit.once('drag', true); } }
  window.addEventListener('keydown', function (e) { if (mode !== 'play') return; if (e.key === 'ArrowLeft' || e.key === 'a') keys = -1; else if (e.key === 'ArrowRight' || e.key === 'd') keys = 1; else if (e.key === ' ') R.go(g); else return; e.preventDefault(); if (document.activeElement) document.activeElement.blur(); });
  window.addEventListener('keyup', function (e) { if (/^Arrow|^[ad]$/.test(e.key)) keys = 0; });

  function shatter(kind, x, y, n) { var C = kind === 'snow' ? ['#fff', '#dcebfa'] : kind === 'box' ? ['#ff7a7a', '#ffd34d', '#fff'] : ['#d8f8ff', '#8fe0fa', '#58c3ee']; for (var i = 0; i < n && shards.length < 90; i++) shards.push({ x: x, y: y, vx: (Math.random() - 0.5) * 330, vy: -60 - Math.random() * 210, a: Math.random() * 6, va: (Math.random() - 0.5) * 14, s: 5 + Math.random() * 9, c: C[i % C.length], t: 0 }); }
  function events() {
    g.events.splice(0).forEach(function (e) {
      var quiet = mode === 'title', s = quiet ? function () { /* the title is silent */ } : K.sfx, x = X(e.x || 0), y = Y(e.y || 0);
      if (e.type === 'bounce') { dip = 1; s('bounce', 1 + e.side * 0.08); if (!quiet) K.buzz(6); fx.burst(x, Y(R.BOAT), 4, ['#fff', '#bfeaf5'], 110, 3, 260); }
      if (e.type === 'launch' || e.type === 'side') s(e.type, 1, e.type === 'side' ? 0.6 : 1);
      if (e.type === 'crack') { s('crack'); shatter('ice', x, y, 3); }
      if (e.type === 'break') { if (!e.quiet) s(e.kind === 'snow' ? 'snow' : 'ice', Math.pow(1.0595, Math.min(24, e.chain * 1.5))); shatter(e.kind, x, y, 6); if (e.kind !== 'snow' && e.kind !== 'ice' && e.kind !== 'box') { s('free'); fx.ring(x, y, L.u * 0.7, '#fff'); fx.burst(x, y, 10, ['#fff', '#ffe27a', '#8fe0fa'], 220, 4, 60); } }
      if (e.type === 'points' && !quiet && e.why === 'break' && (e.n >= 150 || g.chain % 5 === 0)) fx.word('+' + e.n.toLocaleString('en'), x, y, e.n >= 300);
      if (e.type === 'boom') { s('boom'); shake = 0.6; fx.ring(x, y, L.u * 1.6, '#ffd34d'); fx.burst(x, y, 24, ['#ffd34d', '#ff7a7a', '#fff', '#8fe0fa'], 420, 5, 120); if (!quiet) K.buzz(35); }
      if (e.type === 'catch') { s('grab'); dip = 1.4; if (!quiet) { K.buzz(20); fx.word(SAY[e.kind], Math.max(90, Math.min(st.w - 90, x)), Y(R.BOAT - 1.6), true); } fx.burst(x, Y(R.BOAT - 0.5), 12, ['#ffe27a', '#ff9ec4', '#fff'], 220, 4, 80); if (!e.full) seats.push({ x: (e.x - g.x) * L.u, y: -20, t: 0 }); }
      if (e.type === 'splash') { s('splash'); fx.burst(x, L.sea, 14, ['#fff', '#bfeaf5', '#7fd3e6'], 260, 4, 500); swim.push({ kind: e.kind, x: x, dir: e.x > R.W / 2 ? 1 : -1, t: 0 }); }
      if (e.type === 'lift') { rise = e.n; s('lift'); }
      if (e.type === 'crash') { s('crash'); shake = 1; if (!quiet) K.buzz(90); }
      if (e.type === 'gone') { s('splash', 0.8); fx.burst(x, L.sea + 10, 12, ['#fff', '#7fd3e6'], 260, 4, 500); }
      if (e.type === 'leave') { s('leave'); if (!quiet) K.buzz(60); swim.push({ kind: e.kind, x: X(e.x), dir: Math.random() < 0.5 ? -1 : 1, t: -0.5, y0: Y(R.BOAT - 0.4), hop: true }); seats.pop(); }
      if (e.type === 'over') { if (quiet) { g = R.newGame(4 + Math.floor(time)); clear(); } else over(); }
    });
  }
  function over() {
    mode = 'over'; K.sfx('over'); var c = document.createElement('canvas'), q = c.getContext('2d'), k = ['seal', 'chick', 'hare', 'fox'], i; c.width = 520; c.height = 230; c.style.width = '260px'; q.scale(2, 2); q.fillStyle = A.lin(q, 0, 90, '#7f78cf', '#f09fc0', '#ffd3b0'); q.fillRect(0, 0, 260, 115); K.disc(q, 130, 74, 26, '#fff4d0');
    q.drawImage(D.waves(st.w, 90, 1), 0, 68, st.w + 160, 90); for (i = 0; i < 4; i++) A.put(q, D.animal(k[i], 'joy', 60), 45 + i * 57, 62 + (i % 2) * 6, 0.86); q.drawImage(D.waves(st.w, 90, 2), -30, 82, st.w + 160, 90);
    kit.finish({ score: g.score, title: 'Gone swimming!', quip: g.freed + (g.freed === 1 ? ' animal' : ' animals') + ' freed · best bounce ' + g.best + ' blocks', pic: c, wait: 1200 });
  }

  // ---------- every frame ----------
  function frame(dt) {
    time += dt; shake = Math.max(0, shake - dt * 2.2); dip = Math.max(0, dip - dt * 3.5); rise *= Math.exp(-dt * 7); if (keys) g.want = Math.max(0, Math.min(R.W, g.want + keys * dt * 11));
    if (mode !== 'over') {
      if (mode === 'title') title(); if (hint) { g.wait = Math.max(g.wait, 0.85); g.still = 0.02; }
      acc += dt; while (acc >= R.STEP) { R.step(g, R.STEP); acc -= R.STEP; if (g.over) break; } events();
    }
    if (mode === 'play') { kit.score(g.score); K.text($('mult'), '×' + R.mult(g)); if (R.lowest(g) > R.LINE - 1.4 && time - alarm > 1.1) { alarm = time; K.sfx('alarm'); } }
    draw(dt);
  }
  // The title picture plays by itself.
  function title() { var b = null, t = 9; g.balls.forEach(function (q) { if (!q.held && q.vy > 0 && (R.BOAT - q.y) / q.vy < t) { t = (R.BOAT - q.y) / q.vy; b = q; } }); if (b) { var x = b.x + b.vx * t; while (x < 0 || x > R.W) x = x < 0 ? -x : 2 * R.W - x; g.want += (x + Math.sin(time) * 0.6 - g.want) * 0.2; } if (R.lowest(g) > 6) R.lift(g, 1); }
  function draw(dt) {
    var c = st.ctx, u = L.u, i, b, o, x, y, k, s, w; st.paint();
    if (shake > 0 && !K.calm) c.setTransform(st.dpr, 0, 0, st.dpr, Math.sin(time * 71) * shake * 7 * st.dpr, Math.cos(time * 63) * shake * 6 * st.dpr);
    for (i = 0; i < 12; i++) { x = (A.rnd(i) * st.w + Math.sin(time * 0.6 + i) * 22 + st.w) % st.w; y = (A.rnd(i + 20) * st.h + time * (18 + i * 3)) % L.sea; c.globalAlpha = 0.5; A.put(c, D.flake(14), x, y, 0.6 + A.rnd(i + 4) * 0.6, time * 0.4 + i); } c.globalAlpha = 1;
    // the line the wall must not pass
    k = Math.max(0, Math.min(1, (R.lowest(g) - R.LINE + 3) / 3)); if (k > 0 && mode === 'play') { c.strokeStyle = 'rgba(255,70,90,' + k * (0.55 + 0.35 * Math.sin(time * 8)) + ')'; c.lineWidth = 4; c.setLineDash([10, 10]); c.beginPath(); c.moveTo(L.x, Y(R.LINE)); c.lineTo(L.x + L.w, Y(R.LINE)); c.stroke(); c.setLineDash([]); }
    c.fillStyle = 'rgba(40,70,140,.13)'; for (i = 0; i < g.blocks.length; i++) { b = g.blocks[i]; c.fillRect(X(b.x) + 5, Y(b.y + g.down + rise) + 9, u, u); }
    for (i = 0; i < g.blocks.length; i++) {
      b = g.blocks[i]; y = Y(b.y + g.down + rise + 0.5); if (y < -u) continue; x = X(b.x + 0.5) + (b.shake > 0 ? Math.sin(time * 90) * 3 : 0); A.put(c, D.block(b.kind, b.hits < b.full ? 1 : 0, u), x, y, 1);
      if (g.still > 0 && b.kind !== 'box') { c.globalAlpha = Math.min(0.35, g.still * 0.3); c.fillStyle = '#7fe9ff'; c.fillRect(x - u / 2 + 2, y - u / 2 + 2, u - 4, u - 5); c.globalAlpha = 1; }
    }
    for (i = shards.length - 1; i >= 0; i--) { o = shards[i]; o.t += dt; if (o.t > 0.8) { shards.splice(i, 1); continue; } o.vy += 760 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.a += o.va * dt; c.save(); c.globalAlpha = Math.min(1, (0.8 - o.t) * 3); c.translate(o.x, o.y); c.rotate(o.a); c.fillStyle = o.c; c.beginPath(); c.moveTo(-o.s, o.s * 0.5); c.lineTo(0, -o.s); c.lineTo(o.s * 0.8, o.s * 0.6); c.fill(); c.restore(); } c.globalAlpha = 1;
    for (i = 0; i < g.falls.length; i++) { o = g.falls[i]; A.put(c, D.glow(u * 2.2, '255,255,255', 0.55), X(o.x), Y(o.y), 2); A.put(c, D.animal(o.kind, 'joy', u * 1.1), X(o.x), Y(o.y), 1, Math.sin(o.t * 5) * 0.22); }
    sea(c, 0); swimmers(c, dt); boat(c, dt);
    for (i = 0; i < g.balls.length; i++) {
      b = g.balls[i]; x = X(b.x); y = Y(b.y); s = trails[b.id] = trails[b.id] || []; s.push(x, y); if (s.length > 20) s.splice(0, 2); if (b.held) s.length = 0;
      for (k = 0; k < s.length; k += 2) { c.globalAlpha = k / 40; K.disc(c, s[k], s[k + 1], u * R.BALL * (0.4 + k / 34), g.fire > 0 ? '#ffb52e' : '#fff'); } c.globalAlpha = 1; if (g.fire > 0) A.put(c, D.glow(u * 1.6, '255,150,40', 0.8), x, y, 2); A.put(c, D.ball(u * 0.46, g.fire > 0 ? 1 : 0), x, y, 1, b.x * 2);
    }
    sea(c, 1); sea(c, 2); fx.draw(c, dt); if (hint && mode === 'play') helper(c);
    if (mode === 'title') { k = c.createLinearGradient(0, st.h - 260, 0, st.h); k.addColorStop(0, 'rgba(20,40,100,0)'); k.addColorStop(1, 'rgba(20,40,100,.6)'); c.fillStyle = k; c.fillRect(0, st.h - 260, st.w, 260); }
  }
  function sea(c, i) { var h = Math.max(120, st.h - L.sea + 90), y = L.sea + [-10, 12, 34][i] * L.u / 48 + Math.sin(time * 1.6 + i * 2) * 3; c.globalAlpha = i === 1 ? 0.9 : 1; c.drawImage(D.waves(st.w, h, i), -((time * (12 + i * 14)) % 40) - 20 - i * 10, y, st.w + 160, h); c.globalAlpha = 1; }
  function boat(c, dt) {
    var u = L.u, i, n = g.crew.length, w = R.width(g), x = X(g.x), y, tilt = Math.max(-0.14, Math.min(0.14, (g.vx || 0) * 0.1)), o, a; wideNow += (w - wideNow) * Math.min(1, dt * 9); y = Y(R.BOAT) + Math.sin(time * 2.2) * 2 + Math.sin(dip * 3.14) * 5;
    while (seats.length < n) seats.push({ x: 0, y: 0, t: 1 });
    c.save(); c.translate(x, y); c.rotate(tilt + Math.sin(time * 1.7) * 0.012);
    for (i = 0; i < n; i++) { o = seats[i]; o.t += dt; a = ((i + 0.5) / n - 0.5) * (wideNow * u - u * 0.35); o.x += (a - o.x) * Math.min(1, dt * 9); A.put(c, D.animal(g.crew[i], o.t < 1.2 || dip > 0.7 || g.fire > 0 ? 'joy' : 'ok', u * 1.1), o.x, -u * 0.18 - (o.t < 0.3 ? Math.sin(o.t * 10) * 14 : 0) - Math.abs(Math.sin(time * 3 + i)) * 2 + dip * 2, n > 4 ? 0.74 : 0.82, Math.sin(time * 2 + i * 1.4) * 0.05 - tilt); }
    var p = D.boat(w, u), q = wideNow / (Math.round(w * 20) / 20); c.scale(q, 1); c.drawImage(p, -p.width / 4, -2, p.width / 2, p.height / 2); c.restore();
  }
  function swimmers(c, dt) { for (var i = swim.length - 1; i >= 0; i--) { var o = swim[i]; o.t += dt; if (o.t < 0) { var k = (o.t + 0.5) * 2; A.put(c, D.animal(o.kind, 'joy', L.u * 1.1), o.x + o.dir * k * 50, o.y0 - Math.sin(k * 3.14) * 70 + k * 40, 0.9, k * o.dir * 5); if (o.t + dt >= 0) { o.x += o.dir * 50; fx.burst(o.x, L.sea, 14, ['#fff', '#bfeaf5'], 260, 4, 500); } continue; } o.x += o.dir * dt * 90; if (o.x < -70 || o.x > st.w + 70) { swim.splice(i, 1); continue; } A.put(c, D.animal(o.kind, 'joy', L.u * 1.1), o.x, L.sea + 6 + Math.sin(o.t * 6) * 4, 0.8, Math.sin(o.t * 6) * 0.12); } }
  function helper(c) { var t = time % 2.4, k = Math.sin(t / 2.4 * 6.2832), x = X(g.x) + k * L.u * 1.7, y = Y(R.BOAT) - L.u * 2.1; c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 5; c.lineCap = 'round'; A.put(c, A.word('↔', 46, '#fff', '#26407f'), X(g.x), y - L.u * 1.1, 1); K.hand(c, x, y, 100, 1); }
  st.fit(); kit.home(); K.loop(frame, st).start();
  window.__game = { game: function () { return g; }, kit: kit, stage: st, mode: function () { return mode; }, layout: L };
})();
