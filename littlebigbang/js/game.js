/* Little Big Bang: screens, aiming and drawing. Rules in rules.js, looks in draw.js. */
(function () {
  'use strict';
  var R = window.Rules, K = window.PlayKit, D = window.Draw;
  var $ = function (id) { return document.getElementById(id); };
  var st = K.stage($('stage')), save = { best: 0, sky: 1 };
  try { save = JSON.parse(localStorage.getItem('littlebigbang.v1')) || save; } catch (e) { /* fresh */ }
  var mode = 'title', g = R.newGame(1), u = 30, cx = 0, cy = 0, dirty = true, angle = -1.57, want = -1.57, time = 0, puffs = [], rings = [], words = [], shown = 0, shake = 0, flash = 0, joy = {}, auto = 0;
  // The helper: a hand shows how to aim and let go, then where two alike meet, until the first merge. It comes back when nothing happens for a while.
  var help = 0, show = 0, idle = 0, from = 0, goal = null;
  // What a new sky does, and what each planet does when it is made. The words show the first time only.
  var SKY = { spin: '🌀 Spinning sky', ice: '🧊 Slippery sky', beat: '💓 Beating heart', twins: '👯 Two by two' };
  var POWER = [0, ['freeze', '❄️ Freeze!'], ['tide', '🌙 Pull!'], ['bump', '💥 Bump!'], ['grow', '🌱 Grow!'], ['build', '🏠 Someone moved in!'], ['magnet', '🧲 Magnet!'], ['storm', '🌪️ Storm!'], ['melt', '🔥 Melt!'], ['melt', '☀️ Burn!']];
  var fx = [], armed = false, swipe = null, bx = 0, by = 0, BR = 27, flicked = 0, turning = 0;
  try { flicked = +localStorage.getItem('littlebigbang.flick') || 0; } catch (e) { /* new player */ }
  try { help = +localStorage.getItem('littlebigbang.help') || 0; } catch (e) { /* new player */ }

  K.sounds({
    drop: [['sine', 500, 300, 0.1, 0.14]], land: [['sine', 190, 110, 0.09, 0.22]], merge: [['sine', 392, 784, 0.16, 0.22], ['triangle', 784, 1175, 0.14, 0.1, 0.05]],
    hole: [['sawtooth', 90, 30, 2, 0.12], ['sine', 440, 60, 2, 0.2]], gulp: [['sine', 700, 200, 0.12, 0.12]], bang: [['sawtooth', 200, 40, 0.8, 0.16], ['triangle', 523, 1047, 0.5, 0.2, 0.1], ['triangle', 659, 1319, 0.6, 0.2, 0.25]],
    freeze: [['triangle', 2100, 2600, 0.12, 0.07], ['triangle', 2900, 3300, 0.16, 0.05, 0.06]], tide: [['sine', 150, 420, 0.5, 0.16]], bump: [['sine', 220, 70, 0.18, 0.3]], grow: [['triangle', 500, 1000, 0.2, 0.14]],
    magnet: [['sine', 260, 520, 0.25, 0.14], ['sine', 260, 520, 0.25, 0.14, 0.28]], storm: [['sawtooth', 120, 420, 0.5, 0.05], ['sawtooth', 420, 120, 0.4, 0.05, 0.4]], melt: [['sawtooth', 900, 120, 0.3, 0.07]],
    build: [['triangle', 660, 660, 0.08, 0.14], ['triangle', 880, 880, 0.14, 0.14, 0.09]], rocket: [['sawtooth', 90, 700, 0.8, 0.07], ['sine', 1047, 1568, 0.25, 0.16, 0.7]], away: [['triangle', 600, 240, 0.4, 0.14]],
    full: [['triangle', 523, 523, 0.09, 0.18], ['triangle', 784, 784, 0.09, 0.18, 0.1], ['triangle', 1047, 1047, 0.2, 0.18, 0.2]], flick: [['sine', 200, 1200, 0.6, 0.2], ['triangle', 1200, 300, 0.6, 0.12, 0.3]],
    over: [['triangle', 440, 220, 0.4, 0.2], ['triangle', 330, 110, 0.7, 0.2, 0.3]], warn: [['square', 660, 660, 0.07, 0.05]]
  });

  st.onfit = function () {
    var top = 58, bottom = 74, room = R.START + 0.55;
    u = Math.min(st.w / 2 / room, (st.h - top - bottom) / 2 / (R.START + 0.95)); cx = st.w / 2; cy = top + (st.h - top - bottom) / 2;
    bx = st.w / 2 + Math.min(st.w - 24, 480) / 2 - BR - 6; by = st.h - 36 - 25 - 14 - BR; dirty = true; K.dropPics(); D.ready(u);
  };
  function backdrop() { st.still(function (c) { D.sky(c, st.w, st.h, g.sky, cx, cy, u); }); dirty = false; }

  function start() {
    g = R.newGame(window.BOARD_SEED || Date.now() % 1e9); mode = 'play'; show = idle = 0; goal = null;
    if (!help) g.next = g.held;      // two alike to begin with, so the first merge is there to be made
    puffs = []; rings = []; words = []; fx = []; armed = false; swipe = null; shown = 0; flash = 0; joy = {}; dirty = true;
    $('card').classList.remove('show'); K.show('play'); document.body.classList.remove('done'); hud();
  }
  function home() {
    mode = 'title'; K.show('title'); g = R.newGame(7); dirty = true; $('card').classList.remove('show');
    [[9, 0.1, -0.2], [6, 2.9, 1.2], [5, -2.6, 1.7], [4, 1.6, -2.9], [3, -2.2, -2], [2, -0.6, 3.1], [1, 1.2, 3], [2, 3.4, -1.2], [0, -3.5, 0]].forEach(function (b) { R.add(g, b[0], b[1], b[2]); });
    K.text($('titleBest'), save.best ? '🏅 ' + save.best.toLocaleString('en') : '');
  }
  function hud() { $('sky').hidden = g.sky < 2; K.text($('sky'), g.rules.map(function (r) { return SKY[r].split(' ')[0]; }).join('') + ' ×' + g.sky); }
  function over() {
    var best = g.score > save.best; mode = 'over';
    if (window.Leaderboard && Leaderboard.season) Leaderboard.season({ score: g.score });
    save.best = Math.max(save.best, g.score); save.sky = Math.max(save.sky || 1, g.sky);
    keep();
    $('cardTitle').textContent = best ? 'New best!' : 'Out of orbit!'; $('cardScore').textContent = g.score.toLocaleString('en');
    var kind = g.sky > 1 ? R.SUN : g.best; $('cardText').textContent = (g.sky > 1 ? 'Sky number ' + g.sky : 'Biggest: ' + R.KINDS[kind].name) + (best ? '' : ' · best ' + save.best.toLocaleString('en'));
    var c = $('cardPic').getContext('2d'); c.clearRect(0, 0, 240, 240); c.save(); c.translate(120, 120); D.body(c, kind, 78, 'glee'); c.restore();
    setTimeout(function () { if (mode === 'over') { $('card').classList.add('show'); document.body.classList.add('done'); } }, 900);
    if (window.Leaderboard) Leaderboard.poll();
    if (window.Mailbox) { Mailbox.finished(); if (Mailbox.peak) Mailbox.peak(g.score); }
  }

  // ---------- aim by pointing, let go to drop ----------
  var cv = $('stage'), pid = null;
  // The flick: press the button and swipe, or press it, then swipe anywhere.
  function button(e) { var x = e.clientX - bx, y = e.clientY - by; return x * x + y * y < (BR + 12) * (BR + 12); }
  function flick(w) { if (!R.flick(g, w)) return; armed = false; idle = show = 0; goal = null; flicked = 1; try { localStorage.setItem('littlebigbang.flick', '1'); } catch (x) { /* private mode */ } K.sfx('flick'); K.buzz(60); shake = 0.7; }
  function swiped(e) {
    var s = swipe, dx = e.clientX - s.x, dy = e.clientY - s.y, far = Math.sqrt(dx * dx + dy * dy); swipe = null;
    if (e.type !== 'pointerup') return;
    if (far < 30) { armed = s.button ? !s.armed : armed; return; }
    // which way round the middle the finger went; straight across the middle goes by left or right
    var mx = (s.x + e.clientX) / 2 - cx, my = (s.y + e.clientY) / 2 - cy, way = mx * dy - my * dx;
    if (Math.abs(way) < far * u) way = dx || dy;
    flick((way < 0 ? -1 : 1) * Math.min(1, far / 260));
  }
  function point(e) { idle = show = 0; goal = null; var x = e.clientX - cx, y = e.clientY - cy; if (x * x + y * y > 100) want = Math.atan2(y, x); }
  cv.addEventListener('pointerdown', function (e) { if (mode !== 'play' || pid !== null) return; pid = e.pointerId; swipe = g.flick >= 1 && !g.hole && (armed || button(e)) ? { x: e.clientX, y: e.clientY, button: button(e), armed: armed } : null; if (swipe) armed = true; idle = show = 0; goal = null; try { cv.setPointerCapture(pid); } catch (x) { /* already gone */ } if (!swipe && !button(e)) point(e); else if (!swipe) pid = null; });
  cv.addEventListener('pointermove', function (e) { if (swipe || armed) return; if (mode === 'play' && (e.pointerId === pid || (pid === null && e.pointerType === 'mouse'))) point(e); });
  function up(e) { if (e.pointerId !== pid) return; pid = null; if (swipe) { swiped(e); return; } if (e.type === 'pointerup' && mode === 'play') { point(e); angle = want; let_go(); } }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  window.addEventListener('keydown', function (e) {
    if (mode !== 'play') return;
    idle = show = 0; goal = null;
    if (e.key === 'ArrowLeft') want -= 0.12; else if (e.key === 'ArrowRight') want += 0.12; else if (e.key === ' ') let_go(); else if (e.key === 'f') flick(1); else return;
    e.preventDefault();
  });
  function let_go() { idle = show = 0; goal = null; if (R.drop(g, angle)) K.sfx('drop'); }

  // ---------- every frame ----------
  var acc = 0, warned = 0;
  function events() {
    g.events.splice(0).forEach(function (e) {
      var x = cx + (e.x || 0) * u, y = cy + (e.y || 0) * u, quiet = mode === 'title', r;
      if (e.type === 'land' && e.hard > 0.25 && !quiet) K.sfx('land', 1.5 - Math.max(0, e.kind) * 0.12, e.hard);
      if (e.type === 'merge') {
        r = R.radius(e.kind) * u; rings.push({ x: x, y: y, r: r, t: 0 }); joy[g.id] = 0.9;
        K.burst(puffs, x, y, 6 + e.kind * 2, ['#fff', '#ffe27a', '#ff9ad0', '#8fe3ff'], r * 4 + 60, 2.5 + e.kind * 0.4, 0);
        words.push({ x: x, y: y - r * 0.4, t: 0, s: '+' + e.points, big: e.chain > 1 ? 1 : 0 });
        if (mode === 'play' && !help) { help = 1; try { localStorage.setItem('littlebigbang.help', '1'); } catch (x) { /* private mode */ } }
        if (!quiet) { K.sfx('merge', 0.7 + e.kind * 0.07 + e.chain * 0.12); if (e.kind > 4) { shake = 0.25 + e.kind * 0.07; K.buzz(15); } if (e.chain === 3 || e.chain === 5) K.toast($('toast'), 'Chain ×' + e.chain); }
        if (e.lost && !quiet) { K.sfx('away'); for (var q = 0; q < 7; q++) fx.push({ type: 'away', x: x, y: y, a: q * 0.9 + 0.3, t: 0, len: 1.2, n: q }); }
      }
      if (e.type === 'power' && !quiet) made(e, x, y);
      if (e.type === 'build') { rings.push({ x: x, y: y, r: R.radius(R.HOME) * u, t: 0 }); if (!quiet) K.sfx('build', 0.8 + e.stage * 0.15); }
      if (e.type === 'rocket') { K.sfx('rocket'); fx.push({ type: 'rocket', x: x, y: y, t: 0, len: 1.1 }); told('rocket', '🚀 A gift from Home!'); }
      if (e.type === 'full') K.sfx('full');
      if (e.type === 'hole') { armed = false; swipe = null; K.sfx('hole'); K.buzz(200); shake = 1; words.push({ x: x, y: y, t: 0, s: '+' + e.points, big: 1 }); K.toast($('toast'), 'Black hole!'); }
      if (e.type === 'gulp') K.sfx('gulp', 0.8 + Math.random() * 0.8);
      if (e.type === 'bang') { flash = 1; shake = 1; dirty = true; hud(); K.sfx('bang'); K.toast($('toast'), g.rules.map(function (r) { return SKY[r]; }).join(' ')); fx = []; K.burst(puffs, cx, cy, 90, ['#fff', '#ffe27a', '#ff9ad0', '#8fe3ff'], u * 13, 5, 0); }
      if (e.type === 'over') { K.sfx('over'); K.buzz(120); K.burst(puffs, x, y, 24, ['#ff5a6e', '#fff'], 200, 4, 0); if (mode === 'play') over(); }
    });
  }
  function told(key, words) { save.told = save.told || {}; if (save.told[key]) return; save.told[key] = 1; keep(); K.toast($('toast'), words); }
  function keep() { try { localStorage.setItem('littlebigbang.v1', JSON.stringify(save)); } catch (e) { /* private mode */ } }
  function made(e, x, y) {
    var p = POWER[e.kind], to = e.hits.map(function (h) { return { x: cx + h.x * u, y: cy + h.y * u, r: R.radius(h.kind) * u }; });
    if (e.kind === 1 || e.kind === 4 || e.kind === 8 || e.kind === 9) { if (!to.length) return; }       // nothing near enough to do it to
    K.sfx(p[0]); told(e.kind, p[1]); fx.push({ type: p[0], x: x, y: y, r: R.radius(e.kind) * u, to: to, t: 0, len: p[0] === 'storm' ? 0.9 : 0.6 });
    if (p[0] === 'melt') to.forEach(function (h) { K.burst(puffs, h.x, h.y, 12, ['#ffcf4a', '#ff7a3d', '#ff5a6e'], h.r * 5 + 60, 4, -160); });
    if (p[0] === 'grow') to.forEach(function (h) { K.burst(puffs, h.x, h.y, 9, ['#7dffcf', '#fff'], h.r * 4 + 60, 3, 0); });
    if (p[0] === 'freeze') to.forEach(function (h) { K.burst(puffs, h.x, h.y, 4, ['#fff', '#bfe9ff'], 70, 3, 60); });
  }
  function frame(dt) {
    time += dt; helper(dt); shake = Math.max(0, shake - dt * 2.4); flash = Math.max(0, flash - dt * 1.4);
    var turn = Math.atan2(Math.sin(want - angle), Math.cos(want - angle)); angle += turn * Math.min(1, dt * 22);
    if (mode !== 'over') { acc += dt; while (acc >= R.STEP) { R.step(g, R.STEP); acc -= R.STEP; } events(); }
    if (g.danger > 0.25 && mode === 'play' && time - warned > 0.45) { warned = time; K.sfx('warn'); }
    if (shown !== g.score) { shown += Math.ceil((g.score - shown) * Math.min(1, dt * 9)); K.text($('score'), shown.toLocaleString('en')); }
    draw(dt);
  }
  function draw(dt) {
    var c = st.ctx, i, b, o;
    if (dirty) backdrop();
    st.paint();
    var sx = 0, sy = 0; if (shake > 0 && !K.calm) { sx = Math.sin(time * 71) * shake * 6; sy = Math.cos(time * 63) * shake * 6; }
    c.setTransform(st.dpr, 0, 0, st.dpr, sx * st.dpr, sy * st.dpr);
    var hot = g.danger > 0.12, L = R.LIMIT * u; under(c, L, dt);
    c.strokeStyle = hot ? 'rgba(255,90,110,' + (0.65 + 0.35 * Math.sin(time * 14)) + ')' : 'rgba(255,255,255,.55)'; c.lineWidth = hot ? 4 : 2.5; c.setLineDash([u * 0.3, u * 0.28]); c.lineDashOffset = -time * 8; c.beginPath(); c.arc(cx, cy, L, 0, 7); c.stroke(); c.setLineDash([]);
    if (mode === 'play' && !g.hole && !armed) aimLine(c);
    if (g.hole) D.hole(c, cx + g.hx * u, cy + g.hy * u, u * Math.min(1.5, g.hole * 2.5) * (g.hole > 2 && !g.list.length ? 1.2 : 1), time);
    for (i = 0; i < g.list.length; i++) {
      b = g.list[i]; o = joy[b.id];
      if (o > 0) joy[b.id] = o - dt;
      var pop = o > 0.6 ? 1 + Math.sin((0.9 - o) / 0.3 * 3.14) * 0.09 : 1;
      D.put(c, b.kind, cx + b.x * u, cy + b.y * u, b.r * u * pop, b.a, u, b.out > 0.3 || g.hole ? 'worry' : o > 0 || b.kind === R.HOME && b.life > 9 || g.swirl && g.swirl.big ? 'glee' : 'ok');
    }
    for (i = 0; i < g.list.length; i++) { b = g.list[i]; if (b.kind === R.HOME && b.landed) D.town(c, R.stage(b), cx + b.x * u, cy + b.y * u, b.r * u, b.a, u); if (b.ice > 0) { c.globalAlpha = Math.min(1, b.ice * 2); D.ice(c, cx + b.x * u, cy + b.y * u, b.r * u); c.globalAlpha = 1; } }
    if (mode === 'play' && !g.hole) {
      var k = Math.min(1, 1 - (g.ready - g.t) / 0.42), hx = cx + Math.cos(angle) * R.START * u, hy = cy + Math.sin(angle) * R.START * u;
      if (k > 0) D.put(c, g.held, hx, hy, R.radius(g.held) * u * k, g.held === R.COMET ? time * 2 : 0, u, 'ok');
      if (k > 0 && R.has(g, 'twins')) D.put(c, g.held, 2 * cx - hx, 2 * cy - hy, R.radius(g.held) * u * k, g.held === R.COMET ? time * 2 : 0, u, 'ok');
    }
    above(c, dt); if (goal) showHand(c);
    for (i = rings.length - 1; i >= 0; i--) { o = rings[i]; o.t += dt * 2.6; if (o.t >= 1) { rings.splice(i, 1); continue; } c.globalAlpha = 1 - o.t; c.strokeStyle = '#fff'; c.lineWidth = 5 * (1 - o.t) + 1; c.beginPath(); c.arc(o.x, o.y, o.r * (1 + o.t * 0.9), 0, 7); c.stroke(); }
    c.globalAlpha = 1; K.puffs(c, puffs, dt);
    if (mode !== 'title') { c.textAlign = 'center'; for (i = words.length - 1; i >= 0; i--) { o = words[i]; o.t += dt * 1.3; if (o.t >= 1) { words.splice(i, 1); continue; } c.globalAlpha = Math.min(1, 2 - o.t * 2); c.font = '900 ' + (o.big ? 24 : 18) + 'px ui-rounded, system-ui, sans-serif'; c.fillStyle = o.big ? '#ffe27a' : '#fff'; c.fillText(o.s, o.x, o.y - o.t * 34); } c.globalAlpha = 1; row(c); D.swirl(c, bx, by, BR, g.flick, time, armed); if (mode === 'play' && g.flick >= 1 && !g.hole && pid === null && (armed || !flicked)) showFlick(c); }
    if (flash > 0 && !K.calm) { c.fillStyle = 'rgba(255,255,255,' + flash * 0.9 + ')'; c.fillRect(-20, -20, st.w + 40, st.h + 40); }
  }
  // ---------- what the skies and the planets do ----------
  // Behind the planets: signs of the rule of this sky, and the lines between two of a kind.
  function under(c, L, dt) {
    var i, a, b;
    if (R.has(g, 'spin') || g.swirl) {
      var w = g.swirl ? g.swirl.w : 1; turning += w * dt * 0.7; c.strokeStyle = g.swirl ? 'rgba(255,255,255,.4)' : 'rgba(255,255,255,.2)'; c.lineWidth = u * 0.16; c.lineCap = 'round';
      for (i = 0; i < 6; i++) { a = turning + i * 1.0472; b = L * (0.35 + (i % 3) * 0.27); c.beginPath(); c.arc(cx, cy, b, a, a + 0.6); c.stroke(); } c.lineCap = 'butt';
    }
    if (R.has(g, 'beat')) { a = g.t % R.BEAT / R.BEAT; c.strokeStyle = 'rgba(255,150,170,' + 0.6 * (1 - a) + ')'; c.lineWidth = u * 0.22 * (1 - a) + 1; c.beginPath(); c.arc(cx, cy, L * (1 - 0.75 * Math.sqrt(a)), 0, 7); c.stroke(); }
    if (R.has(g, 'ice')) { c.strokeStyle = 'rgba(220,245,255,.5)'; c.lineWidth = u * 0.12; c.lineCap = 'round'; c.beginPath(); for (i = 0; i < 3; i++) { a = 3.6 + i * 0.3; b = L * (0.92 - i * 0.07); c.moveTo(cx + Math.cos(a) * b, cy + Math.sin(a) * b); c.arc(cx, cy, b, a, a + 0.75 - i * 0.2); } c.stroke(); c.lineCap = 'butt'; }
    if (g.tide > 0) { c.strokeStyle = 'rgba(255,250,215,.5)'; c.lineWidth = 3; for (i = 0; i < 3; i++) { a = (g.tide * 1.6 + i / 3) % 1; c.beginPath(); c.arc(cx, cy, L * a, 0, 7); c.stroke(); } }
  }
  // In front of them: the power that just went off, rockets and people leaving.
  function above(c, dt) {
    var i, o, k, b;
    if (g.magnet > 0) {
      c.strokeStyle = 'rgba(255,130,190,.9)'; c.lineWidth = 3; c.setLineDash([5, 7]); c.lineDashOffset = -time * 40; c.beginPath();
      for (i = 0; i < g.list.length; i++) { b = g.list[i]; if (b.twin && !b.twin.gone) { c.moveTo(cx + b.x * u, cy + b.y * u); c.lineTo(cx + b.twin.x * u, cy + b.twin.y * u); } }
      c.stroke(); c.setLineDash([]);
    }
    for (i = fx.length - 1; i >= 0; i--) {
      o = fx[i]; o.t += dt / o.len; k = o.t;
      if (k >= 1) { fx.splice(i, 1); if (o.type === 'rocket' && mode === 'play') K.burst(puffs, (st.w - Math.min(st.w - 24, 480)) / 2 + 31, st.h - 36, 14, ['#ffcf4a', '#fff'], 150, 4, 0); continue; }
      if (o.type === 'rocket') {
        var tx = (st.w - Math.min(st.w - 24, 480)) / 2 + 31, ty = st.h - 36, q = k * k, mx = o.x + (o.x < cx ? -1 : 1) * u * 2.5, my = o.y - u * 4, n = 1 - q;       // up, over and down to what comes next
        var dx = 2 * n * (mx - o.x) + 2 * q * (tx - mx), dy = 2 * n * (my - o.y) + 2 * q * (ty - my);
        var rx = n * n * o.x + 2 * n * q * mx + q * q * tx, ry = n * n * o.y + 2 * n * q * my + q * q * ty; D.rocket(c, rx, ry, u * 1.1, Math.atan2(dx, -dy));
        if (puffs.length < 100) puffs.push({ x: rx, y: ry, vx: -dx * 0.1, vy: -dy * 0.1, r: 3.5, t: 0, life: 0.4, fall: 0, color: '#ffcf4a' });
        continue;
      }
      c.globalAlpha = 1 - k;
      if (o.type === 'away') { var d = u * (1 + k * 3.4), px = o.x + Math.cos(o.a) * d, py = o.y + Math.sin(o.a) * d; K.oval(c, px, py - 4, 5, 6, '#c9f1ff'); K.oval(c, px, py, 11, 4.5, ['#ff9ad0', '#ffcf4a', '#7dffcf'][o.n % 3]); }
      if (o.type === 'freeze') { c.strokeStyle = '#d5f3ff'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); for (var s = 0; s < 6; s++) { var a = s * 1.0472, r1 = o.r * (0.9 + k), r2 = r1 + u * 0.5; c.moveTo(o.x + Math.cos(a) * r1, o.y + Math.sin(a) * r1); c.lineTo(o.x + Math.cos(a) * r2, o.y + Math.sin(a) * r2); } c.stroke(); c.lineCap = 'butt'; }
      if (o.type === 'bump') { c.strokeStyle = '#ffb27a'; c.lineWidth = 9 * (1 - k) + 1; c.beginPath(); c.arc(o.x, o.y, o.r + k * u * 1.7, 0, 7); c.stroke(); }
      if (o.type === 'grow' || o.type === 'melt') { c.strokeStyle = o.type === 'grow' ? '#7dffcf' : '#ffb347'; c.lineWidth = 7 * (1 - k) + 1; c.beginPath(); o.to.forEach(function (h) { c.moveTo(o.x, o.y); c.lineTo(h.x, h.y); }); c.stroke(); }
      if (o.type === 'magnet') { c.strokeStyle = '#ff9ad0'; c.lineWidth = 4; c.beginPath(); c.arc(o.x, o.y, o.r + (1 - k) * u * 2, 0, 7); c.stroke(); }
      c.globalAlpha = 1;
    }
  }
  // The first time the meter is full, a hand shows the swipe.
  function showFlick(c) {
    var t = time % 2.6, k = K.ease(t, 0.6, 1.2), a = 0.2 - k * 2.2, R0 = u * 2.6;       // from the button, then round the pile
    if (armed) { K.hand(c, cx + Math.cos(a) * R0, cy + Math.sin(a) * R0, 84, 1 - K.ease(t, 1.3, 1.5), K.ease(t, 0, 0.3) * (1 - K.ease(t, 1.5, 1.9))); return; }
    var x1 = cx + u * 2, y1 = cy - u * 1.5; K.hand(c, bx + (x1 - bx) * k, by + (y1 - by) * k, 84, t < 1.2 ? K.ease(t, 0.3, 0.5) : 1 - K.ease(t, 1.3, 1.5), K.ease(t, 0, 0.3) * (1 - K.ease(t, 1.5, 1.9)));
  }
  // ---------- the helper ----------
  // Where to point: at one of the same kind that nothing is in the way of, or anywhere for the very first one.
  function target() {
    var r = R.radius(g.held), best = null;
    if (!g.list.length) return { angle: angle + 1.9, d: 0, b: null };
    g.list.forEach(function (b) {
      if (b.kind !== g.held || !b.landed) return;
      var a = Math.atan2(b.y, b.x), d = R.landing(g, a, r), x = Math.cos(a) * d - b.x, y = Math.sin(a) * d - b.y;
      if (Math.sqrt(x * x + y * y) < b.r + r + 0.05 && (!best || d > best.d)) best = { angle: a, d: d, b: b };
    });
    return best;
  }
  function helper(dt) {
    if (mode !== 'play' || g.hole || armed || g.flick >= 1 && !flicked || g.t < g.ready || pid !== null) { show = 0; goal = null; return; }
    idle += dt;
    if (idle < (help ? 9 : 0.5)) return;
    if (!goal) {
      goal = target(); if (!goal) return;
      show = 0; from = angle; var way = Math.atan2(Math.sin(goal.angle - from), Math.cos(goal.angle - from));
      if (Math.abs(way) < 0.6) { from = goal.angle - 1.3; way = 1.3; }      // already there: come from the side, so the move can be seen
      goal.way = way;
    }
    if (goal.b && goal.b.gone) { goal = null; return; }
    show += dt; want = from + goal.way * K.ease(show, 0.6, 1.7);
    if (show > 3.6) goal = null;
  }
  function showHand(c) {
    var t = show, x = cx + Math.cos(angle) * R.START * u, y = cy + Math.sin(angle) * R.START * u;
    if (t > 2) {          // a see-through one falls, and two alike become the next kind
      var k = K.ease(t, 2, 2.6), b = goal.b, x1 = b ? cx + b.x * u : cx, y1 = b ? cy + b.y * u : cy, fade = 1 - K.ease(t, 3.2, 3.6), hit = b && t > 2.55;
      c.globalAlpha = (hit ? 0.92 : 0.6) * fade;
      if (hit) {
        var r = R.radius(b.kind + 1) * u * (1.25 * K.ease(t, 2.55, 2.75) - 0.25 * K.ease(t, 2.75, 2.9));
        D.put(c, b.kind + 1, x1, y1, r, 0, u, 'glee');
        c.strokeStyle = '#ffcf4a'; c.lineWidth = 4; c.beginPath(); c.arc(x1, y1, r + 5 + 8 * K.ease(t, 2.6, 3.2), 0, 7); c.stroke();
      } else D.put(c, g.held, x + (x1 - x) * k * k, y + (y1 - y) * k * k, R.radius(g.held) * u, 0, u, 'glee');
      c.globalAlpha = 1;
    }
    K.hand(c, x, y, 84, t < 1.9 ? K.ease(t, 0.3, 0.55) : 1 - K.ease(t, 1.9, 2.1), K.ease(t, 0, 0.3) * (1 - K.ease(t, 2.3, 2.7)));
  }
  function aimLine(c) {
    var r = R.radius(g.held), d = R.landing(g, angle, r), ux = Math.cos(angle), uy = Math.sin(angle);
    c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath();
    for (var q = R.START - r - 0.25; q > d; q -= 0.34) { var x = cx + ux * q * u, y = cy + uy * q * u; c.moveTo(x + 2.2, y); c.arc(x, y, 2.2, 0, 7); } c.fill();
    c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1.5; c.beginPath(); c.arc(cx + ux * d * u, cy + uy * d * u, r * u, 0, 7); c.stroke();
    if (R.has(g, 'twins')) { d = R.landing(g, angle + Math.PI, r); c.beginPath(); c.arc(cx - ux * d * u, cy - uy * d * u, r * u, 0, 7); c.stroke(); }
  }
  // At the bottom: what comes next, and what becomes what.
  function row(c) {
    var n = R.top(g) + 2, wide = Math.min(st.w - 24, 480), y = st.h - 36, x0 = (st.w - wide) / 2, gap = (wide - 78) / n;
    c.fillStyle = 'rgba(10,6,40,.45)'; K.box(c, x0, y - 25, wide, 50, 25); c.fill();
    c.fillStyle = 'rgba(255,255,255,.18)'; K.box(c, x0, y - 25, 62, 50, 25); c.fill();
    D.put(c, g.next, x0 + 31, y, Math.min(17, 9 + (g.next < 0 ? 5 : g.next * 2)), 0, u, 'ok');
    for (var i = 0; i < n - 1; i++) { var far = i <= g.best || i < 5 || g.sky > 1; c.globalAlpha = far ? 1 : 0.35; D.put(c, i, x0 + 72 + gap * (i + 0.5), y, Math.min(gap * 0.42, 6 + i * 0.9), 0, u, 'ok'); }
    c.globalAlpha = 1; D.hole(c, x0 + 72 + gap * (n - 0.45), y, Math.min(gap * 0.24, 9), time * 0.4);
  }

  $('playBtn').addEventListener('click', start); $('againBtn').addEventListener('click', start);
  $('homeBtn').addEventListener('click', home); $('backBtn').addEventListener('click', home);
  K.muteButton($('muteBtn'));
  st.fit(); home();
  K.loop(frame, st).start();
  window.__game = { game: function () { return g; }, stage: st, drop: function (a) { angle = want = a; let_go(); }, mode: function () { return mode; }, flick: flick, at: function () { return { x: bx, y: by }; } };
  // For squad battles (shared/battle.js): the score right now, null when no round is going on.
  window.RoundNow = function () { return mode === 'play' && g ? g.score : null; };
})();
