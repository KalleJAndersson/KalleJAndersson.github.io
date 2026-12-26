/* Faux Paws: screens, input and drawing. Rules in rules.js, paintings in shared/shapes.js, looks in draw.js, the frame in shared/endless.js. */
(function () {
  'use strict';
  var R = window.Rules, K = window.PlayKit, A = window.Art, D = window.Draw, S = window.Shapes, $ = function (id) { return document.getElementById(id); };
  var st = K.stage($('stage')), g = R.newGame(7), mode = 'title', time = 0, L = {}, fx = EndlessKit.fx(), pen = null, judge = null, pop = 0, shake = 0, hint = false, show = 0, tick = 9, turn = 0, next = null;
  var OTHER = 1; // the demo's painting when the player's first one is the usual heart
  var SAY = { mirror: 'Draw it mirrored!', flip: 'Draw it upside down!', ghost: 'Invisible ink!', torch: 'Lights out!' };
  K.sounds({
    look: [['triangle', 523, 784, 0.16, 0.14]], blank: [['sine', 520, 260, 0.16, 0.14], ['sawtooth', 900, 300, 0.12, 0.03]], scratch: [['sawtooth', 2300, 1900, 0.035, 0.018]], paint: [['sine', 300, 900, 0.5, 0.1]], tick: [['square', 1100, 1050, 0.03, 0.05]],
    good: [['triangle', 659, 659, 0.09, 0.18], ['triangle', 880, 880, 0.2, 0.18, 0.09]], great: [['triangle', 523, 523, 0.09, 0.18], ['triangle', 659, 659, 0.09, 0.18, 0.09], ['triangle', 784, 784, 0.09, 0.18, 0.18], ['triangle', 1047, 1047, 0.35, 0.2, 0.27]], bad: [['sawtooth', 220, 110, 0.35, 0.12], ['square', 180, 90, 0.3, 0.06, 0.1]],
    whistle: [['square', 2300, 2500, 0.12, 0.06], ['square', 2300, 2500, 0.45, 0.07, 0.17]], over: [['triangle', 440, 220, 0.4, 0.2, 0.5], ['triangle', 330, 110, 0.7, 0.2, 0.8]], calm: [['sine', 660, 990, 0.3, 0.12, 0.3]]
  });
  var kit = EndlessKit.create({
    hud: '<span id="mult" aria-label="Points times">×1</span><span id="strikes"></span>', dailyLabel: 'Heist of the day',
    badges: [
      { id: 'copy5', icon: '🖼️', name: 'Sell 5 copies', test: function () { return g.passed >= 5; } },
      { id: 'p90', icon: '🎨', name: 'A copy of 90%', test: function () { return g.bestPct >= 90; } },
      { id: 'twist3', icon: '🪞', name: 'Sell 3 copies with a twist', test: function () { return g.twists >= 3; } },
      { id: 'row3', icon: '🔥', name: 'Three masterpieces in a row', test: function () { return g.best >= 3; } },
      { id: 'copy20', icon: '🏛️', name: 'Sell 20 copies', test: function () { return g.passed >= 20; } },
      { id: 'k15', icon: '👑', name: 'Score 15,000', test: function (r) { return r.score >= 15000; } }
    ],
    start: function (round) { if (!kit.once('intro')) return begin(round, kit.once('draw')); mode = 'demo'; next = round; g = R.newGame(7); if (R.newGame(round.seed).job.shape === g.job.shape) g = R.newGame(OTHER); g.left = g.job.look = 2.4; clear(); },
    home: function () { mode = 'title'; next = null; g = R.newGame(7); clear(); }
  });
  function begin(round, help) { g = R.newGame(round.seed); mode = 'play'; next = null; clear(); hint = help; if (hint) g.left = g.job.look = 3.4; }
  function ready() { if (mode !== 'demo') return; kit.once('intro', true); begin(next, true); }      // the raccoon has shown how, or was cut short by a tap
  function guide() { return mode === 'title' || mode === 'demo' || (mode === 'play' && hint); }
  function clear() { fx.clear(); pen = judge = null; pop = 1; shake = 0; tick = 9; strikes(); }
  st.onfit = function () {
    var w = st.w, h = st.h, tall = h > 620; L.s = Math.min(w * 0.8, (h - 60) * (tall ? 0.52 : 0.56), 460); L.x = (w - L.s) / 2; L.y = Math.max(112, 60 + (h - 60) * 0.12); L.floor = Math.min(h - 96, L.y + L.s * 1.09 + Math.max(24, (h - L.y - L.s) * 0.2));
    K.dropPics(); st.still(D.museum(w, h, L)); strikes(true);
    EndlessKit.warm([function () { D.frame(L.s, 0); }].concat(['look', 'work', 'joy', 'oops'].map(function (m) { return function () { D.raccoon(L.r, m); }; }), [0, 1, 2, 3].map(function (m) { return function () { D.guard(L.r, m); }; }))); L.r = Math.min(100, (h - L.floor) * 0.72 + 26);
  };
  function strikes(force) { var b = $('strikes'), n = g ? g.strikes : 0; if (!b || (b.n === n && !force)) return; b.n = n; b.textContent = ''; b.setAttribute('aria-label', n + ' of 3 warnings'); for (var i = 0; i < R.STRIKES; i++) { var s = document.createElement('i'); s.className = i < n ? 'on' : ''; s.textContent = '!'; b.appendChild(s); } }

  // ---------- one line, drawn anywhere on or near the canvas ----------
  function at(e) { return [(e.clientX - L.x) / L.s * 100, (e.clientY - L.y) / L.s * 100]; }
  $('stage').addEventListener('pointerdown', function (e) {
    if (mode === 'demo' && !(e.button > 0)) { ready(); return; }
    if (mode !== 'play' || e.button > 0 || pen) return; if (g.phase === 'judge') { if (R.skip(g)) events(); return; }
    var p = at(e); if (p[0] < -14 || p[0] > 114 || p[1] < -14 || p[1] > 114) return; if (g.phase === 'look') { if (g.t < 0.5 || g.job.look - g.left < 0.45) return; R.blank(g); events(); }
    pen = { id: e.pointerId, pts: [p] }; try { $('stage').setPointerCapture(e.pointerId); } catch (x) { /* made up by a test */ }
  });
  $('stage').addEventListener('pointermove', function (e) { if (!pen || e.pointerId !== pen.id) return; (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]).forEach(function (q) { var p = at(q), l = pen.pts[pen.pts.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 0.7) { pen.pts.push([Math.max(-6, Math.min(106, p[0])), Math.max(-6, Math.min(106, p[1]))]); if (pen.pts.length % 4 === 0) K.sfx('scratch', 0.8 + Math.random() * 0.5); } }); });
  function lift(e) { if (!pen || (e && e.pointerId !== pen.id)) return; var line = pen.pts; pen = null; if (R.finish(g, line)) { if (hint) { hint = false; kit.once('draw', true); } events(); } else if (g.phase === 'draw' && line.length > 3) kit.toast('One long line'); }
  $('stage').addEventListener('pointerup', lift); $('stage').addEventListener('pointercancel', lift);

  function events() {
    if (mode === 'demo' && judge && g.events.some(function (e) { return e.type === 'look'; })) ready();
    g.events.splice(0).forEach(function (e) {
      var quiet = mode === 'title', s = quiet ? function () { /* the title is silent */ } : K.sfx, m = L.x + L.s / 2;
      if (e.type === 'look') { judge = null; pop = 0; show = 0; tick = 9; s('look'); if (g.job.twist && !quiet) kit.toast(SAY[g.job.twist]); }
      if (e.type === 'draw') { s('blank'); show = 1; tick = 9; }
      if (e.type === 'judge') { var r = g.result; judge = { t: 0, r: r, said: false, job: g.job }; if (r.line) s('paint'); }
      if (e.type === 'over') { if (quiet) { g = R.newGame(7); clear(); } else { K.sfx('whistle'); over(); } }
      if (e.type === 'late' && !quiet) kit.toast('Too slow!'); void m;
    });
  }
  function verdict() {      // said when the paint is dry
    var r = judge.r, x = L.x + L.s / 2, y = L.y + L.s * 0.5, great = r.pct >= R.GREAT; judge.said = true; if (mode === 'title') return; if (mode === 'demo') { K.sfx('great'); fx.burst(x, y, 34, ['#ffcf4a', '#e0506a', '#4fa8f0', '#5cb85a', '#fff'], 460, 5, 260); return; }
    if (!r.ok) { K.sfx('bad'); shake = 0.7; K.buzz(80); } else { K.sfx(great ? 'great' : 'good', great ? 1 + Math.min(5, g.streak) * 0.05 : 1); K.buzz(great ? 25 : 10); fx.word('+' + r.points.toLocaleString('en'), x, L.y - 8, true); fx.burst(x, y, great ? 34 : 14, ['#ffcf4a', '#e0506a', '#4fa8f0', '#5cb85a', '#fff'], great ? 460 : 280, 5, 260); if (great) kit.toast(g.streak > 1 ? 'Masterpiece ×' + r.mult : 'Masterpiece!'); }
    if (r.calm) K.sfx('calm');
  }
  function over() {
    mode = 'over'; K.sfx('over'); strikes(); var l = g.wall.filter(function (w) { return w.ok; }).sort(function (a, b) { return b.pct - a.pct; }).slice(0, 6), c = document.createElement('canvas'), q = c.getContext('2d'); if (!l.length) l = g.wall.slice(0, 1);
    var cols = Math.min(3, l.length || 1), rows = Math.ceil(l.length / 3) || 1, z = l.length > 1 ? 66 : 96, w = 268, h = rows * (z + 32) + 12; c.width = w * 2; c.height = h * 2; c.style.width = w + 'px'; q.scale(2, 2); q.fillStyle = A.lin(q, 0, h, '#3c5a8f', '#4f78a3'); q.fillRect(0, 0, w, h);
    l.forEach(function (o, i) { var n = Math.min(cols, l.length - Math.floor(i / 3) * 3), x = w / 2 + (i % 3 - (n - 1) / 2) * (z + 20) - z / 2, y = 12 + Math.floor(i / 3) * (z + 32); q.drawImage(D.frame(z, 1), x - z * 0.09 - 6, y - z * 0.09 - 6, z * 1.18 + 12, z * 1.18 + 12); hang(q, o, x, y, z); A.put(q, A.word(o.pct + '%', 15, '#fff', '#2b3f73'), x + z / 2, y + z + 12, 1); });
    kit.finish({ score: g.score, title: 'Caught red-pawed!', quip: g.passed + (g.passed === 1 ? ' copy' : ' copies') + ' sold · best ' + g.bestPct + '%', pic: c, wait: judge && judge.r.line ? 2100 : 1300 });
  }
  function hang(c, o, x, y, z) { c.save(); c.translate(x, y); c.scale(z / 100, z / 100); c.beginPath(); c.rect(0, 0, 100, 100); c.clip(); D.copy(c, o.shape, o.twist, o.line, 1); c.restore(); }

  // ---------- every frame ----------
  // The title: the raccoon copies one painting after another by himself.
  function self(dt) { var j = g.job, w, n; if (g.phase === 'draw') { if (!self.l || self.j !== j) { self.j = j; w = R.wanted(j); self.l = w.map(function (p, i) { var u = i / w.length * 6.283; return [p[0] * 0.92 + 4 + Math.sin(u * 2 + 1) * 1.6 + Math.sin(u * 5) * 0.8, p[1] * 0.92 + 4 + Math.cos(u * 3) * 1.5]; }); self.t = 0; } self.t += dt; n = Math.floor(self.t / 2.2 * self.l.length); pen = { pts: self.l.slice(0, Math.max(2, n)) }; if (n >= self.l.length - 2) { pen = null; R.finish(g, self.l.slice(0, -2)); g.strikes = 0; g.over = false; } } }
  function frame(dt) {
    time += dt; pop = Math.min(1, pop + dt * 3.4); shake = Math.max(0, shake - dt * 2); show = Math.max(0, show - dt * 4); turn += ((g.phase === 'draw' ? 1 : 0) - turn) * Math.min(1, dt * 8);
    if (mode === 'title' || mode === 'demo') self(dt);
    if (mode !== 'over') {
      if (pen && g.phase === 'draw' && g.left <= dt + 0.02 && mode === 'play') { g.left = 0.05; lift(); if (g.phase === 'draw') { R.step(g, 0.1); } } else if (!(hint && g.phase === 'draw' && !pen)) R.step(g, dt);
      events(); if (mode === 'play' && g.phase === 'draw' && g.left < 3.05 && Math.ceil(g.left) < tick) { tick = Math.ceil(g.left); K.sfx('tick'); }
    }
    if (judge) { judge.t += dt; if (!judge.said && judge.t > (judge.r.line ? 0.75 : 0.05)) verdict(); }
    if (mode === 'play') { kit.score(g.phase === 'judge' && judge && !judge.said ? g.score - g.result.points : g.score); K.text($('mult'), '×' + R.mult(g)); if (!judge || judge.said) strikes(); }
    draw(dt);
  }
  function draw(dt) {
    var c = st.ctx, s = L.s, m = L.x + s / 2, j = g.job, k, t, x, y, i, r; st.paint();
    if (shake > 0 && !K.calm) c.setTransform(st.dpr, 0, 0, st.dpr, Math.sin(time * 71) * shake * 7 * st.dpr, Math.cos(time * 63) * shake * 6 * st.dpr);
    if (judge) j = judge.job; k = K.calm ? 1 : 1 - Math.pow(1 - pop, 3); c.save(); c.translate(m, L.y - 60); c.rotate((1 - k) * 0.12 * (g.n % 2 ? 1 : -1)); c.translate(-m, -(L.y - 60) - (1 - k) * 90);
    c.drawImage(D.frame(s, 0), L.x - s * 0.09 - 6, L.y - s * 0.09 - 6, s * 1.18 + 12, s * 1.18 + 12); c.save(); c.translate(L.x, L.y); c.scale(s / 100, s / 100); c.beginPath(); c.rect(0, 0, 100, 100); c.clip();
    if (judge) {
      r = judge.r; if (r.line) { D.copy(c, j.shape, j.twist, r.line, K.calm ? 1 : Math.min(1, judge.t / 0.75)); if (judge.said) { c.save(); c.translate(-r.r.x / r.r.k, -r.r.y / r.r.k); c.scale(1 / r.r.k, 1 / r.r.k); c.globalAlpha = Math.min(1, (judge.t - 0.75) * 3) * 0.95; c.setLineDash([3, 3.4]); c.lineCap = 'round'; c.lineWidth = 1.7 * r.r.k; c.strokeStyle = '#fff'; c.stroke(D.line(R.wanted(j))); c.restore(); } } else D.paper(c, '#fff', 0);
    } else if (g.phase === 'look') {
      D.original(c, j.shape); if (guide() && !j.twist) trace(c, j); if (j.twist === 'torch' && mode !== 'title') { t = (j.look - g.left) / j.look; x = 50 + Math.sin(t * 9) * 26; y = 14 + t * 74; c.beginPath(); c.rect(-9, -9, 118, 118); c.arc(x, y, 27, 0, 6.2832, true); c.fillStyle = '#14122c'; c.fill(); c.strokeStyle = 'rgba(255,235,150,.7)'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 27, 0, 7); c.stroke(); }
    } else {
      D.paper(c, '#fff', 0); if (show > 0) { c.globalAlpha = show; D.original(c, j.shape); c.globalAlpha = 1; }
      if (pen && pen.pts.length > 1) { c.lineJoin = c.lineCap = 'round'; c.strokeStyle = '#2b2540'; c.lineWidth = 2.8; var p = j.twist === 'ghost' && mode === 'play' ? pen.pts.slice(-9) : pen.pts; c.stroke(D.line(p, true)); x = p[p.length - 1]; A.D(c, x[0], x[1], 2.6, '#e0506a'); if (pen.pts.length > 14) { c.setLineDash([2, 4]); c.lineWidth = 1.2; c.strokeStyle = 'rgba(43,37,64,.3)'; c.beginPath(); c.moveTo(x[0], x[1]); c.lineTo(pen.pts[0][0], pen.pts[0][1]); c.stroke(); c.setLineDash([]); A.D(c, pen.pts[0][0], pen.pts[0][1], 2.2, '#2f9e6e'); } }
    }
    c.restore(); c.restore();
    // how long is left, as a line under the lamp
    if (g.phase !== 'judge' && mode === 'play') { k = Math.max(0, g.left / (g.phase === 'look' ? j.look : j.draw)); y = L.y - s * 0.09 - 26; if (hint && g.phase === 'draw') k = 1; A.R(c, m - s * 0.42, y, s * 0.84, 12, 6, 'rgba(15,12,40,.55)'); if (k > 0.03) A.R(c, m - s * 0.42 + 2, y + 2, (s * 0.84 - 4) * k, 8, 4, g.phase === 'look' ? '#ffe27a' : k < 0.3 ? '#ff5a6e' : '#7fe0a4'); eye(c, m - s * 0.42 - 2, y + 6); }
    if (j.twist && mode !== 'title') { A.put(c, D.sign(j.twist, 58), L.x + s * 1.02, L.y - s * 0.03, 1 + Math.sin(time * 5) * 0.05); }
    if (judge && judge.said) {
      k = Math.min(1, (judge.t - 0.75) * 5); A.put(c, D.stamp(judge.r.pct, judge.r.ok, judge.r.pct >= R.GREAT), L.x + s * 0.76, L.y + s * 0.94, 2.2 - 1.2 * k);
      x = L.x - s * 0.1; y = L.y + s * 0.74; t = s * 0.34; c.save(); c.translate(x + t / 2, y + t / 2); c.scale(k, k); c.rotate(-0.07); c.translate(-t / 2, -t / 2); c.drawImage(D.frame(t, 1), -t * 0.09 - 6, -t * 0.09 - 6, t * 1.18 + 12, t * 1.18 + 12); c.scale(t / 100, t / 100); c.beginPath(); c.rect(0, 0, 100, 100); c.clip(); D.original(c, j.shape); c.restore();
      if (judge.r.pct && mode === 'play') A.put(c, A.word('“' + j.shape.name + '”', 15, '#fff', '#2b2540'), m, L.y + s * 1.09 + 32, 1);
    }
    people(c); if (guide() && !judge && !j.twist) mind(c, j); fx.draw(c, dt); if (pen && g.phase === 'draw' && (mode === 'title' || mode === 'demo')) { x = pen.pts[pen.pts.length - 1]; K.hand(c, L.x + x[0] * s / 100, L.y + x[1] * s / 100, 92, 1); } if (hint && mode === 'play' && g.phase === 'draw' && !pen) helper(c);
    if (mode === 'title') { k = c.createLinearGradient(0, st.h - 250, 0, st.h); k.addColorStop(0, 'rgba(20,14,50,0)'); k.addColorStop(1, 'rgba(20,14,50,.6)'); c.fillStyle = k; c.fillRect(0, st.h - 250, st.w, 250); }
  }
  function eye(c, x, y) { var look = g.phase === 'look'; A.D(c, x, y, 16, '#fff'); if (look) { A.O(c, x, y, 11, 7, '#cfe6ff'); A.D(c, x, y, 5.5, '#2b2540'); A.D(c, x - 2, y - 2, 1.8, '#fff'); } else { c.save(); c.translate(x, y); c.rotate(0.7); A.R(c, -3, -11, 6, 15, 2, '#c98a4a'); A.P(c, 'M-3.5 4 H3.5 Q4 9 0 13 Q-4 9 -3.5 4Z', '#e0506a'); c.restore(); } }
  function people(c) {
    var w = Math.min(st.w, L.s * 1.75), l = (st.w - w) / 2, y = Math.min(st.h - L.r * 0.92, L.floor + L.r * 0.36), said = judge && judge.said, m = mode === 'over' ? 'oops' : said ? judge.r.ok ? 'joy' : 'oops' : g.phase === 'look' ? 'look' : 'work', n = mode === 'over' ? 3 : Math.min(2, g.strikes), hop = m === 'joy' ? Math.abs(Math.sin(time * 9)) * 14 : Math.sin(time * 2.4) * 2; if (judge && !said) n = Math.min(2, Math.max(0, g.strikes - (judge.r.ok ? 0 : 1)));
    if (mode === 'title') y = Math.min(y, st.h - 270);
    A.O(c, l + L.r * 0.95, y + L.r * 1.06, L.r * 0.6, L.r * 0.1, 'rgba(30,10,30,.3)'); A.O(c, l + w - L.r * 0.85, y + L.r * 1.06, L.r * 0.6, L.r * 0.1, 'rgba(30,10,30,.3)');
    A.put(c, D.raccoon(L.r, m), l + L.r * 1.0, y - hop, 1, m === 'work' ? Math.sin(time * 7) * 0.03 : 0); A.put(c, D.guard(L.r, n), l + w - L.r * 0.85, y + Math.sin(time * 1.6) * 1.5 - (n === 3 ? Math.abs(Math.sin(time * 12)) * 8 : 0), 1);
    if (n === 0) for (var i = 0; i < 2; i++) { var t = (time * 0.5 + i * 0.5) % 1; c.globalAlpha = 1 - t; A.put(c, A.word('z', 20 + i * 5, '#fff', '#2b407f'), l + w - L.r * 0.5 + t * 16, y - L.r * 0.9 - t * 40, 1); c.globalAlpha = 1; }
  }
  // Look: a light runs along the outline, the part to remember.
  function trace(c, j) {
    var w = R.wanted(j), k = Math.min(1, Math.max(0, (j.look - g.left - 0.25) / (j.look - 0.6))), n = Math.max(2, Math.floor(k * w.length)), e = w[n - 1]; if (k <= 0) return; if (K.calm) n = w.length;
    c.lineJoin = c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 5.4; c.stroke(D.line(w.slice(0, n), true)); c.strokeStyle = '#ffb51f'; c.lineWidth = 3; c.stroke(D.line(w.slice(0, n), true)); if (k < 1 && !K.calm) { A.D(c, e[0], e[1], 4.6, '#fff'); A.D(c, e[0], e[1], 3, '#ffb51f'); }
  }
  // The raccoon's thought: an open eye while the painting is there, then the painting as he remembers it.
  function mind(c, j) {
    var w = Math.min(st.w, L.s * 1.75), z = Math.min(46, L.r * 0.5), x = (st.w - w) / 2 + w * 0.53, y = Math.min(st.h - L.r * 0.92, L.floor + L.r * 0.36), k; if (mode === 'title') y = Math.min(y, st.h - 270); y += Math.sin(time * 2) * 2;
    A.D(c, x - z * 1.12, y + z * 0.5, z * 0.13, '#fff'); A.D(c, x - z * 0.92, y + z * 0.66, z * 0.08, '#fff'); A.D(c, x, y, z + 3, 'rgba(30,20,60,.3)'); A.D(c, x, y, z, '#fff');
    if (g.phase === 'look') { k = time % 2.2 < 0.12 ? 0.12 : 1; A.O(c, x, y, z * 0.74, z * 0.48 * k, '#cfe6ff'); c.strokeStyle = '#2b2540'; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y, z * 0.74, z * 0.48 * k, 0, 0, 7); c.stroke(); if (k === 1) { A.D(c, x, y - 1, z * 0.32, '#2b2540'); A.D(c, x - z * 0.1, y - z * 0.13, z * 0.1, '#fff'); } }
    else { c.save(); c.beginPath(); c.arc(x, y, z - 4, 0, 7); c.clip(); c.translate(x - z * 0.82, y - z * 0.82); c.scale(z * 1.64 / 100, z * 1.64 / 100); D.original(c, j.shape); c.restore(); }
  }
  // The hand draws the first painting for a new player, once around, as a pale line.
  function helper(c) { var w = R.wanted(g.job), k = (time * 0.32) % 1.15, n = Math.max(2, Math.floor(Math.min(1, k) * w.length)), p = w.slice(0, n), e = p[n - 1]; c.save(); c.translate(L.x, L.y); c.scale(L.s / 100, L.s / 100); c.globalAlpha = 0.3; c.lineJoin = c.lineCap = 'round'; c.lineWidth = 3; c.strokeStyle = '#2b2540'; c.stroke(D.line(p, true)); c.restore(); c.globalAlpha = 1; K.hand(c, L.x + e[0] * L.s / 100, L.y + e[1] * L.s / 100, 92, 1); }
  st.fit(); kit.home(); K.loop(frame, st).start();
  window.__game = { game: function () { return g; }, kit: kit, stage: st, mode: function () { return mode; }, layout: L };
  void S;
})();
