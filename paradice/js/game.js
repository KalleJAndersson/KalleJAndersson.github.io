/* Paradice: screens, input and drawing. Rules in rules.js, looks in draw.js, the frame in shared/endless.js.
 * Ways to play: alone, island of the day, two on one phone, against Billy the goat, and the same dice as a friend (by link). */
(function () {
  'use strict';
  var R = window.Rules, K = window.PlayKit, A = window.Art, D = window.Draw, $ = function (id) { return document.getElementById(id); };
  var st = K.stage($('stage')), g = R.newGame(1), mode = 'title', kind = 'solo', time = 0, L = {}, fx = EndlessKit.fx(), vis = [], rise = [{}, {}], view = 0, swing = 0, busy = 0, after = null, wishing = false, sure = -1, sky = 0, mix = 0, was = 0, botAt = 0, lines = [], friend = dare(), round = null, bang = 0;
  var NAMES = { two: ['☀️ Sun', '🌙 Moon'], goat: ['😀 You', '🐐 Billy'] };
  K.sounds({
    roll: [['square', 210, 150, 0.04, 0.09], ['square', 260, 170, 0.04, 0.09, 0.09], ['square', 190, 130, 0.04, 0.09, 0.19], ['square', 240, 160, 0.04, 0.08, 0.3]], land: [['triangle', 330, 240, 0.06, 0.16]], keep: [['triangle', 620, 820, 0.07, 0.16]], drop: [['triangle', 620, 440, 0.07, 0.13]],
    build: [['triangle', 392, 392, 0.09, 0.2], ['triangle', 523, 523, 0.09, 0.2, 0.08], ['triangle', 659, 659, 0.24, 0.2, 0.16]], grand: [['triangle', 784, 784, 0.12, 0.2, 0.26], ['triangle', 1047, 1047, 0.45, 0.2, 0.38]], goat: [['sawtooth', 420, 360, 0.09, 0.07], ['sawtooth', 430, 340, 0.09, 0.07, 0.11], ['sawtooth', 410, 280, 0.2, 0.07, 0.22]],
    wish: [['sine', 1200, 2400, 0.3, 0.1], ['sine', 1800, 3000, 0.35, 0.07, 0.1]], no: [['square', 170, 120, 0.1, 0.06]], over: [['triangle', 523, 523, 0.12, 0.2], ['triangle', 659, 659, 0.12, 0.2, 0.12], ['triangle', 784, 784, 0.12, 0.2, 0.24], ['triangle', 1047, 1047, 0.5, 0.22, 0.36]]
  });
  var kit = EndlessKit.create({
    hud: '<span id="day" aria-label="Day"></span>', dailyLabel: 'Island of the day',
    badges: [
      { id: 'nogoat', icon: '🏡', name: 'No goat on the island', test: function () { return g.players[0].goats === 0; } },
      { id: 'castle', icon: '🐉', name: 'Build the dragon castle', test: function () { return g.players[0].plots.some(function (p) { return p.kind === 'five' && p.built; }); } },
      { id: 'plot70', icon: '🌈', name: '70 points on one plot', test: function () { return g.players[0].most >= 70; } },
      { id: 'billy', icon: '🐐', name: 'Beat Billy the goat', test: function () { return kind === 'goat' && g.players[0].score > g.players[1].score; } },
      { id: 's400', icon: '⭐', name: 'Score 400', test: function (r) { return r.score >= 400; } },
      { id: 's500', icon: '👑', name: 'Score 500', test: function (r) { return r.score >= 500; } }
    ],
    start: function (r) {
      if (r.daily) kind = 'solo'; if (kind === 'friend') r.seed = friend.seed; r.casual = kind === 'two' || kind === 'friend';      // the dice of a friend's round may be known already
      round = r; mode = 'play'; g = R.newGame(r.seed, kind === 'two' || kind === 'goat' ? 2 : 1); reset(); $('versus').hidden = g.players.length < 2; st.onfit(); tools(); if (g.players.length > 1) kit.toast(NAMES[kind][0] + ' first');
    },
    home: function () { mode = 'title'; kind = 'solo'; g = finished(7); reset(); }
  });
  $('play').insertAdjacentHTML('beforeend', '<div id="versus" hidden><span></span><span></span></div><div id="tools"><button id="wish" aria-label="A wish turns one die up by one"></button><button id="roll"></button></div>');
  $('homeBtn').insertAdjacentHTML('afterend', '<button id="challenge" class="big">🎲 Challenge a friend</button>');
  var row = document.createElement('div'); row.className = 'row'; row.innerHTML = '<button id="twoBtn" class="big">👥 2 players</button><button id="goatBtn" class="big">🐐 Beat Billy</button>'; $('playBtn').after(row);
  if (friend) { row = document.createElement('div'); row.id = 'dare'; row.innerHTML = '<p></p><button id="dareBtn" class="big"></button>'; row.firstChild.textContent = friend.name + ' got ' + friend.score + ' with these dice'; row.lastChild.textContent = '▶ Beat ' + friend.name; $('playBtn').before(row); $('dareBtn').addEventListener('click', function () { kind = 'friend'; kit.play(); }); }
  $('twoBtn').addEventListener('click', function () { kind = 'two'; kit.play(); }); $('goatBtn').addEventListener('click', function () { kind = 'goat'; kit.play(); });
  $('challenge').addEventListener('click', function () { var n = ''; try { n = localStorage.getItem('lb.name') || ''; } catch (e) { /* private mode */ } K.share(location.origin + location.pathname + '#duel=' + round.seed.toString(36) + '.' + g.players[0].score + '.' + encodeURIComponent(n || 'A friend'), 'I got ' + g.players[0].score + ' in Paradice. Same dice for you, can you beat it?', $('challenge')); });
  // A link from a friend: #duel=seed.score.name
  function dare() { var m = /^#duel=([0-9a-z]{1,8})\.(\d{1,5})\.(.*)$/.exec(location.hash), n; if (!m) return null; try { n = decodeURIComponent(m[3]); } catch (e) { n = ''; } return { seed: parseInt(m[1], 36) >>> 0, score: +m[2], name: n.replace(/\s+/g, ' ').trim().slice(0, 24) || 'A friend' }; }
  // An island that is all built, for the title
  function finished(seed) { var o = R.newGame(seed, 1); o.players[0].plots.forEach(function (p) { p.built = true; p.points = 1; }); return o; }
  function reset() { fx.clear(); vis = [0, 1, 2, 3, 4].map(function () { return { t: 0, up: 0, spin: 0 }; }); rise = [{}, {}]; lines = []; view = 0; swing = 0; busy = 0; after = null; wishing = false; sure = -1; sky = was = 0; mix = 0; botAt = 0; bang = 0; }

  // ---------- where things are ----------
  st.onfit = function () {
    var w = st.w, h = st.h, small = h < 700, duel = mode === 'play' && g.players.length > 1, top = duel ? 104 : 62, foot = small ? 168 : 210;
    if (mode === 'title') { top = small ? 104 : Math.max(150, h * 0.23); foot = small ? 262 : 330; if (friend) foot += 90; }
    L.p = Math.min(w / 4.55, (h - top - foot) / (mode === 'title' ? 2.9 : 3.2), 150); L.v = Math.round(Math.max(0.74, Math.min(1.04, ((h - top - foot) / L.p - 1.75) / 2)) * 50) / 50; L.ix = w / 2; L.iy = top + (h - top - foot) * 0.5 + L.p * 0.22; L.d = Math.min((w - 28) / 5.35, small ? 62 : 74); L.dy = h - foot + L.d * 0.62 + (small ? 4 : 14); L.bank = h - foot - 18; L.tag = Math.max(11, Math.min(15, L.p * 0.128));
    if (L.fit !== w + '|' + h) { L.fit = w + '|' + h; K.dropPics(); }
    var list = []; R.LIST.forEach(function (k) { list.push(function () { D.ghost(k, L.p); D.made(k, L.p, stage()); }); }); for (var i = 1; i < 7; i++) (function (v) { list.push(function () { D.die(v, false, L.d); D.die(v, true, L.d); }); })(i); [1, 2, 3, 4].forEach(function (n) { list.push(function () { D.sky(w, h, n); }); list.push(function () { D.island(L.p, n, L.v); }); }); EndlessKit.warm(list);
  };
  function stage() { return mode === 'title' ? 1 : g.over ? 4 : g.day < 3 ? 0 : g.day < 6 ? 1 : g.day < 8 ? 2 : g.day < 10 ? 3 : 4; }
  function spot(i) { return { x: L.ix + R.SPOTS[i].x * L.p, y: L.iy + (R.SPOTS[i].y - 1) * L.p * L.v }; }
  function dieAt(i) { return { x: st.w / 2 + (i - 2) * L.d * 1.07, y: L.dy }; }
  function mine() { return mode === 'play' && busy <= 0 && !swing && !(kind === 'goat' && g.turn === 1); }

  // ---------- a day: roll, keep, roll, build ----------
  function roll() {
    if (busy > 0) return; var l = R.roll(g); if (!l) { K.sfx('no'); return; }
    l.forEach(function (i, n) { vis[i].t = 0.62 + n * 0.09; vis[i].spin = (Math.random() < 0.5 ? -1 : 1) * (5 + Math.random() * 4); }); busy = 0.66 + l.length * 0.09; K.sfx('roll'); K.buzz(20); wishing = false; sure = -1; if (kit.once('rolled')) kit.once('rolled', true); tools();
  }
  function touch(i) {
    if (wishing) { if (R.wish(g, i)) { K.sfx('wish'); vis[i].t = 0.25; vis[i].spin = 0; var p = dieAt(i); fx.burst(p.x, p.y, 16, ['#ffe27a', '#c3a6f5', '#fff'], 220, 4, 0); fx.ring(p.x, p.y, L.d * 0.6, '#a874f0'); } wishing = false; sure = -1; tools(); return; }
    if (!R.keep(g, i)) return; K.sfx(g.dice[i].keep ? 'keep' : 'drop'); K.buzz(6); kit.once('kept', true); tools();
  }
  function build(i) {
    var p = R.me(g).plots[i], pts, e, who = g.turn; if (!g.throws || p.built || p.goat) return;
    pts = R.worth(R.me(g), i, R.values(g)); if (!pts && sure !== i && !(kind === 'goat' && g.turn === 1)) { sure = i; K.sfx('no'); kit.toast('🐐 No fit. Tap again for a goat'); return; }
    var near = R.NEXT[i].filter(function (j) { return R.me(g).plots[j].built; }), q = spot(i); e = R.build(g, i); sure = -1; wishing = false; rise[who][i] = 0.001; busy = 1.25; if (!pts) kit.once('goatmet', true); else kit.once('built', true);
    if (pts) { K.sfx('build'); if (pts >= 50) { K.sfx('grand'); kit.toast(R.KINDS[e.kind].build + '!'); } K.buzz(25); fx.word('+' + pts, q.x, q.y - L.p * 0.95, true); near.forEach(function (j) { lines.push({ a: spot(j), b: q, t: 0 }); }); fx.burst(q.x, q.y, 14, ['#fff', '#ffe27a', '#a5e57f'], 210, 5, 200); fx.ring(q.x, q.y, L.p * 0.5, '#ffe27a'); if (near.length && kit.once('near')) { kit.once('near', true); setTimeout(function () { if (mode === 'play') kit.toast('🏘️ Finished neighbours: +25% each'); }, 500); } }
    else { K.sfx('goat'); fx.burst(q.x, q.y, 10, ['#e3c48c', '#fff'], 140, 5, 260); }
    after = function () {
      if (g.over) { over(); return; }
      if (g.players.length > 1) { swing = 0.001; } tools();
    }; tools();
  }
  function tools() {
    var b = $('roll'), left = R.THROWS - g.throws, my = mine() || busy > 0 && !(kind === 'goat' && g.turn === 1), all = g.throws && g.dice.every(function (d) { return d.keep; });
    if (g.over) return;
    K.text(b, !my ? '🐐 Billy is thinking' : !g.throws ? '🎲 Roll' : left && !all ? '🎲 Roll again · ' + left : '👆 Pick a plot'); b.disabled = !my || !left || !!all; b.className = !g.throws && kit.once('rolled') ? 'nudge' : '';
    var w = $('wish'), n = R.me(g).wishes; K.text(w, '🌠 ' + n); w.disabled = !my || !n || !g.throws; w.className = wishing ? 'on' : '';
    K.text($('day'), '☀️ ' + g.day + '/' + R.DAYS);
    if (g.players.length > 1) [0, 1].forEach(function (i) { var s = $('versus').children[i]; K.text(s, NAMES[kind][i] + ' ' + g.players[i].score); s.className = g.turn === i ? 'on' : ''; });
  }
  function over() {
    mode = 'over'; K.sfx('over'); K.buzz(60); bang = 2.6; var a = g.players[0], b = g.players[1], n = a.plots.filter(function (p) { return p.built; }).length, res;
    res = { score: a.score, title: n === 10 ? 'Paradise found!' : 'A lovely island!', quip: '🏡 ' + n + ' of 10 built' + (a.bonus ? ' · wishes left +' + a.bonus : ''), wait: 2100, pic: photo(a) };
    if (kind === 'two') { var w = b.score > a.score ? 1 : 0, tie = a.score === b.score; res.score = Math.max(a.score, b.score); res.casual = true; res.title = tie ? 'A draw!' : NAMES.two[w] + ' wins!'; res.quip = NAMES.two[0] + ' ' + a.score + ' · ' + NAMES.two[1] + ' ' + b.score; res.pic = photo(g.players[w]); view = w; }
    if (kind === 'goat') { res.title = a.score > b.score ? 'You beat Billy!' : a.score === b.score ? 'A draw!' : 'Billy wins!'; res.quip = NAMES.goat[0] + ' ' + a.score + ' · ' + NAMES.goat[1] + ' ' + b.score; view = 0; }
    if (kind === 'friend') { res.casual = true; res.title = a.score > friend.score ? 'You beat ' + friend.name + '!' : a.score === friend.score ? 'A draw!' : friend.name + ' wins!'; res.quip = '😀 You ' + a.score + ' · ' + friend.name + ' ' + friend.score; }
    [0, 1].forEach(function (i) { if (g.players[i] && g.players.length > 1) K.text($('versus').children[i], NAMES[kind][i] + ' ' + g.players[i].score); }); $('challenge').hidden = kind === 'two'; kit.finish(res);
  }
  // The finished island as a picture for the result card
  function photo(pl) { var c = document.createElement('canvas'), q = c.getContext('2d'), keep = { p: L.p, ix: L.ix, iy: L.iy, v: L.v }; c.width = 600; c.height = 380; c.style.width = '290px'; q.scale(2, 2); q.drawImage(D.sky(st.w, st.h, 1), 0, 0, 300, 190); L.p = 58; L.v = 0.74; L.ix = 150; L.iy = 104; A.put(q, D.cloud(70, 1, 0), 34, 40, 1); A.put(q, D.cloud(80, 1, 1), 270, 160, 1); land(q, pl, null, 0, 1, 0); L.p = keep.p; L.ix = keep.ix; L.iy = keep.iy; L.v = keep.v; return c; }

  $('roll').addEventListener('click', function () { if (mine()) roll(); });
  $('wish').addEventListener('click', function () { if (!mine() || !g.throws || !R.me(g).wishes) return; wishing = !wishing; K.sfx('keep'); if (wishing) kit.toast('🌠 Tap a die: it goes up by one'); tools(); });
  $('stage').addEventListener('pointerdown', function (e) {
    if (!mine() || e.button > 0) return; var x = e.clientX, y = e.clientY, i, p, best = -1, near = 1e9;
    for (i = 0; i < 5; i++) { p = dieAt(i); if (Math.abs(x - p.x) < L.d * 0.54 && Math.abs(y - p.y) < L.d * 0.68) { touch(i); return; } }
    for (i = 0; i < 10; i++) { p = spot(i); var dx = (x - p.x) / L.p, dy = (y - p.y + L.p * 0.12) / L.p; if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.52) { var d = dx * dx + dy * dy; if (d < near) { near = d; best = i; } } }
    if (best >= 0) { if (!g.throws) { K.sfx('no'); return; } build(best); }
  });
  window.addEventListener('keydown', function (e) { if (e.repeat || !mine()) return; if (e.key === ' ' || e.key === 'Enter') { if (document.activeElement && document.activeElement !== document.body && e.key === 'Enter') return; e.preventDefault(); if (document.activeElement) document.activeElement.blur(); if (!$('roll').disabled) roll(); } else if (/^[1-5]$/.test(e.key)) touch(+e.key - 1); else if (e.key === 'w') $('wish').click(); });

  // ---------- Billy ----------
  function billy() {
    if (kind !== 'goat' || mode !== 'play' || g.turn !== 1 || busy > 0 || swing || g.over) return; if (time < botAt) return;
    if (!g.throws) { roll(); botAt = time + 1.7; return; }
    var t = R.think(g, 0.72, Math.random); if (t.wish !== undefined) { wishing = true; touch(t.wish); botAt = time + 0.9; return; }
    if (t.build !== undefined) { build(t.build); botAt = time + 2.4; return; }
    if (g.dice.some(function (d, i) { return d.keep !== t.keep[i]; }) && !g.shown) { g.dice.forEach(function (d, i) { d.keep = t.keep[i]; }); K.sfx('keep'); g.shown = true; botAt = time + 0.75; return; }
    g.shown = false; roll(); botAt = time + 1.6;
  }

  // ---------- every frame ----------
  function frame(dt) {
    time += dt; if (busy > 0) { busy -= dt; if (busy <= 0) { var f = after; after = null; if (f) f(); else if (mode === 'play') tools(); } }
    if (swing) { swing += dt * 1.7; if (swing >= 0.5 && view !== g.turn) { view = g.turn; } if (swing >= 1) { swing = 0; tools(); if (mode === 'play') kit.toast(kind === 'goat' && !g.turn ? '😀 Your turn' : NAMES[kind][g.turn]); botAt = time + 0.9; } }
    var s = stage(); if (s !== sky && !mix) { was = sky; sky = s; mix = mode === 'title' ? 0 : 0.001; } if (mix) { mix += dt * 0.7; if (mix >= 1) mix = 0; }
    if (mode === 'play') { kit.score(g.players[0].score); if (g.players.length > 1) K.text($('score'), kind === 'two' ? 'Day ' + g.day : String(g.players[0].score)); billy(); }
    if (bang > 0) { bang -= dt; if (Math.random() < dt * 7) { var x = st.w * (0.15 + Math.random() * 0.7), y = st.h * (0.08 + Math.random() * 0.35), k = [['#ffcf4a', '#fff'], ['#ff7a9c', '#ffd3e4'], ['#8fe3ff', '#fff'], ['#b58cff', '#fff']][Math.floor(Math.random() * 4)]; fx.burst(x, y, 22, k, 300, 4, 120); fx.ring(x, y, 26, k[0]); } }
    draw(dt);
  }
  function clouds(c, no, front) { for (var i = front ? 5 : 0; i < (front ? 7 : 5); i++) { var s = front ? 130 : 62 + i * 17, x = ((A.rnd(i + 2) * (st.w + 300) + time * (4 + i * 2.4)) % (st.w + 300)) - 150, y = front ? L.iy + L.p * (L.v + 1.35 + (i - 5) * 0.3) : st.h * (0.1 + A.rnd(i + 9) * 0.55); c.globalAlpha = front ? 0.92 : 0.85; A.put(c, D.cloud(s, no, i % 2), x, y, 1); } c.globalAlpha = 1; }
  function draw(dt) {
    var c = st.ctx, bob = K.calm ? 0 : Math.sin(time * 0.9) * 5, ox = 0; c.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
    c.drawImage(D.sky(st.w, st.h, mix ? was : sky), 0, 0, st.w, st.h); if (mix) { c.globalAlpha = mix; c.drawImage(D.sky(st.w, st.h, sky), 0, 0, st.w, st.h); c.globalAlpha = 1; } clouds(c, sky, false);
    if (swing) ox = swing < 0.5 ? -K.ease(swing, 0, 0.5) * st.w * 1.1 : (1 - K.ease(swing, 0.5, 1)) * st.w * 1.1;
    for (var i = 0; i < 4; i++) { var a = [[-2.35, 0.9, 0.2], [2.3, 0.4, 0.15], [-1.5, 1.95, 0.12], [1.75, 1.75, 0.17]][i]; rock(c, L.ix + a[0] * L.p + ox, L.iy + a[1] * L.p * L.v / 0.74 + Math.sin(time * 1.1 + i * 2) * 7, a[2] * L.p); }
    c.save(); c.translate(ox, bob); land(c, g.players[view], mode === 'play' && !swing && view === g.turn ? g : null, dt, sky, view); c.restore();
    if (mode === 'title') { clouds(c, 1, true); title(c); fx.draw(c, dt); return; }
    c.drawImage(D.bank(st.w + 40, 260, sky), -20 + Math.sin(time * 0.4) * 9, L.bank, st.w + 40, 260); if (L.bank + 256 < st.h) { c.fillStyle = D.SKY[sky].cloud[0]; c.fillRect(0, L.bank + 254, st.w, st.h); }
    if (mode === 'play') dice(c, dt); fx.draw(c, dt); if (mode === 'play') guide(c);
  }
  function rock(c, x, y, r) { A.put(c, A.unit('rock', 110, 110, r * 2, function (q) { A.P(q, 'M-44 -10 Q-30 30 -8 48 Q14 36 26 24 Q44 8 46 -10Z', A.lin(q, -10, 48, '#a9775a', '#6d4a5e')); A.O(q, 1, -12, 47, 17, '#6dbb63'); A.O(q, 1, -16, 45, 14, '#a8e07f'); }), x, y, 1); }
  // One player's island. live: the game, when it is this player's turn; then the plots show what they would give.
  function land(c, pl, live, dt, no, who) {
    var p = L.p, i, q, s, dice = live && live.throws && busy <= 0 ? R.values(live) : null, order = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], notes = []; A.put(c, D.island(p, no, L.v), L.ix, L.iy + p * 0.6, 1);
    falls(c, p);
    order.forEach(function (i) {
      q = pl.plots[i]; s = spot(i); if (q.built || q.goat) return; var w = dice ? R.worth(pl, i, dice) : 0; if (w) { c.globalAlpha = 0.55 + 0.35 * Math.sin(time * 5); A.put(c, D.glow(p * 1.5, '255,232,120', 0.95), s.x, s.y, 1); c.globalAlpha = 1; } A.put(c, D.plot(p, w || sure === i ? 'on' : 'off'), s.x, s.y, 1); });
    order.forEach(function (i) {
      q = pl.plots[i]; s = spot(i); var r = rise[who] && rise[who][i], k = 1, y = 0; if (r) { r = rise[who][i] = Math.min(1, r + dt * 1.5); k = r < 0.45 ? r / 0.45 * 1.18 : 1.18 - 0.18 * K.ease(r, 0.45, 0.8); y = -Math.sin(r * 3.14) * p * 0.12; }
      if (q.built) { c.save(); c.translate(s.x, s.y + y); c.scale(k * (r && r < 1 ? 2 - k : 1), k); A.put(c, D.made(q.kind, p, no), 0, -p * 0.46 + p * 0.06, 1); if (q.kind === 'four') A.put(c, D.sails(p * 0.95), 0, -p * 0.52, 1, time * 1.1); c.restore(); if (q.kind === 'pairs' || q.kind === 'full') smoke(c, s.x + (q.kind === 'full' ? 0.28 : 0.31) * p, s.y - p * (q.kind === 'full' ? 0.62 : 0.5), i); }
      else if (q.goat) A.put(c, D.goat(p, (time * 0.6 + i) % 3 > 1.8 ? 1 : 0), s.x, s.y - p * 0.16 + y * 2, k * 0.95);
      else {
        var w = dice ? R.worth(pl, i, dice) : 0; c.globalAlpha = w ? 0.92 : dice ? 0.5 : 0.8; A.put(c, w ? D.made(q.kind, p, no) : D.ghost(q.kind, p), s.x, s.y - p * 0.36, 0.8); c.globalAlpha = 1; notes.push([i, s, w]);
      }
    });
    notes.forEach(function (n) { A.put(c, D.tag(R.KINDS[pl.plots[n[0]].kind].name, dice && !n[2] ? 'dim' : 'plain', L.tag), n[1].x, n[1].y + p * 0.27, 1); if (n[2]) A.put(c, D.tag('+' + n[2], 'gold', L.tag * 1.5), n[1].x, n[1].y - p * 0.36 + Math.sin(time * 4 + n[0]) * 2, 1); });
    for (i = lines.length - 1; dt && i >= 0; i--) { q = lines[i]; q.t += dt * 1.3; if (q.t >= 1) { lines.splice(i, 1); continue; } for (var n = 0; n < 5; n++) { var t = Math.min(1, Math.max(0, q.t * 1.5 - n * 0.09)); K.disc(c, q.a.x + (q.b.x - q.a.x) * t, q.a.y + (q.b.y - q.a.y) * t - Math.sin(t * 3.14) * p * 0.4 - p * 0.2, 5 - n * 0.7, n ? '#ffe27a' : '#fff'); } }
    if (pl.plots.some(function (o) { return o.kind === 'five' && o.built; })) { var a = time * 0.55; A.put(c, flip(D.dragon(p * 0.72, Math.floor(time * 5) % 2), Math.sin(a) > 0), L.ix + Math.cos(a) * p * 1.7, L.iy - p * (L.v + 0.85) + Math.sin(a * 2) * p * 0.3, 1); }
  }
  function flip(pic, yes) { if (!yes) return pic; if (!pic.mirror) { var m = document.createElement('canvas'), q = m.getContext('2d'); m.width = pic.width; m.height = pic.height; q.translate(m.width, 0); q.scale(-1, 1); q.drawImage(pic, 0, 0); pic.mirror = m; } return pic.mirror; }
  function smoke(c, x, y, i) { for (var n = 0; n < 3; n++) { var t = (time * 0.35 + n / 3 + i * 0.13) % 1; c.globalAlpha = (1 - t) * 0.6; K.disc(c, x + Math.sin(t * 5 + i) * 5, y - t * L.p * 0.42, L.p * (0.035 + t * 0.05), '#fff'); } c.globalAlpha = 1; }
  // Water runs over the edge at the front
  function falls(c, p) { var x = L.ix + p * 1.52, y = L.iy + p * 1.13 * L.v, w = p * 0.24, h = p * 1.5, g2 = c.createLinearGradient(0, y, 0, y + h); g2.addColorStop(0, 'rgba(160,230,250,.98)'); g2.addColorStop(0.6, 'rgba(190,240,255,.75)'); g2.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g2; c.beginPath(); c.moveTo(x - w / 2, y); c.quadraticCurveTo(x, y - p * 0.07, x + w / 2, y); c.lineTo(x + w * 0.7, y + h); c.lineTo(x - w * 0.6, y + h); c.fill(); c.fillStyle = 'rgba(255,255,255,.8)'; for (var i = 0; i < 6; i++) { var t = (time * 0.9 + i / 6) % 1; c.globalAlpha = 1 - t; c.fillRect(x - w * 0.38 + (i % 3) * w * 0.32, y + t * h * 0.85, 2.4, p * 0.17); } c.globalAlpha = 1; }
  function dice(c, dt) {
    for (var i = 0; i < 5; i++) {
      var d = g.dice[i], v = vis[i], p = dieAt(i), y = p.y, a = 0, face = d.v || i + 1; v.up += ((d.keep ? 1 : 0) - v.up) * Math.min(1, dt * 14);
      if (v.t > 0) { v.t -= dt; var t = Math.max(0, v.t) / 0.7; y -= Math.abs(Math.sin(t * 6.3)) * L.d * 1.15 * t; a = t * v.spin; if (v.t > 0.1) face = 1 + Math.floor(A.rnd(Math.floor(time * 17) + i * 9) * 6); if (v.t <= 0) K.sfx('land', 0.9 + i * 0.06); }
      A.O(c, p.x, p.y + L.d * 0.46, L.d * 0.42, L.d * 0.1, 'rgba(70,50,120,.16)'); if (wishing) { c.globalAlpha = 0.6 + 0.4 * Math.sin(time * 7 + i); A.put(c, D.glow(L.d * 1.9, '190,130,255', 0.95), p.x, p.y, 1); }
      c.globalAlpha = g.throws ? 1 : 0.55; A.put(c, D.die(face, v.up > 0.5 && v.t <= 0, L.d), p.x, y - v.up * L.d * 0.14, 1, a); c.globalAlpha = 1;
    }
  }
  function guide(c) {
    if (busy > 0 || swing || wishing || !mine()) return; var t = time % 1.4, press = t < 0.8 ? K.ease(t, 0.3, 0.5) : 1 - K.ease(t, 0.8, 1), i, p;
    if (kit.once('rolled')) return;
    if (g.day > 1 || !g.throws) return;
    if (g.throws === 1 && kit.once('kept')) { if (kit.once('told')) { kit.once('told', true); kit.toast('👆 Tap the dice you keep'); } var v = R.values(g), n = v.map(function (o) { return v.filter(function (q) { return q === o; }).length; }); i = n.indexOf(Math.max.apply(null, n)); p = dieAt(i); K.hand(c, p.x + 6, p.y + 4, 84, press, 0.95); return; }
    if (kit.once('built') && g.throws >= 2) { i = R.choice(R.me(g), R.values(g)).plot; if (R.worth(R.me(g), i, R.values(g))) { p = spot(i); K.hand(c, p.x + 6, p.y, 84, press, 0.95); } }
  }
  function title(c) {
    var small = st.h < 700, w = Math.min(st.w, 620), one = st.w > 700, s = one ? 76 : Math.min(w / 5.1, small ? 50 : 78), y = small ? 42 : Math.max(66, st.h * 0.09);
    'PARADICE'.split('').forEach(function (ch, i) { var k = K.ease(time - i * 0.08, 0, 0.45), x = one ? i - 3.5 : i % 4 - 1.5, yy = one ? 0 : Math.floor(i / 4) * s * 1.06, hop = Math.max(0, Math.sin(time * 1.3 - i * 0.45)) * 7; A.put(c, D.letter(ch, [5, 4, 3, 2, 1, 6, 4, 5][i], s), st.w / 2 + x * s * 1.02, y + yy - hop - (1 - k) * 90, k, (A.rnd(i + 2) - 0.5) * 0.22 + (1 - k) * 3); });
  }
  st.fit(); kit.home(); st.onfit(); K.loop(frame, st).start();
  window.__game = { game: function () { return g; }, kit: kit, stage: st, mode: function () { return mode; }, layout: L, spot: spot, dieAt: dieAt, roll: roll, build: build, busy: function () { return busy > 0 || !!swing; } };
})();
