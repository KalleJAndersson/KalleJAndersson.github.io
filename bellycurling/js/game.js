/* Belly Curling: screens, throwing, sweeping and the match. Rules in rules.js, looks in draw.js. */
(function () {
  'use strict';
  var R = window.Rules, K = window.PlayKit, D = window.Draw, N = R.RINKS.length;
  var $ = function (id) { return document.getElementById(id); };
  var save = K.levels('bellycurling.v1'), st = K.stage($('stage')), cam = null;
  save.open = function (n) { return n === 1 || !!save.stars(n) || !!save.stars(n - 1) || (n > 2 && !!save.stars(n - 2)); };   // one hard rink never stops you
  // phase: aim (your turn) | think (their turn) | slide | look | over
  var mode = 'title', level = 1, rink = R.RINKS[0], sheet = R.newSheet(rink), phase = 'look', turn = 0, first = 1, round = 1, sum = [0, 0], left = [[], []], fish = 0;
  var pick = null, me = null, mind = null, wait = 0, time = 0, puffs = [], moods = [], aim = null, glow = null, shake = 0;
  var view = { x: 0, h: 5, z: -5.5, tilt: 0.35 }, rub = 0, rubX = 0, broomX = 0, cheer = 0;
  // The helper: a hand shows the pull, then the rubbing, until the player has done each once. It comes back when nothing happens for a while.
  var help = { pull: false, rub: false }, show = 0, idle = 0, rubbed = 0, demo = { angle: 0, power: 0, on: true };
  try { help = JSON.parse(localStorage.getItem('bellycurling.help')) || help; } catch (e) { /* new player */ }
  function learned(what) { if (help[what]) return; help[what] = true; try { localStorage.setItem('bellycurling.help', JSON.stringify(help)); } catch (e) { /* private mode */ } }

  K.sounds({
    push: [['sine', 180, 420, 0.22, 0.25]], boing: [['sine', 160, 420, 0.16, 0.35], ['triangle', 90, 60, 0.18, 0.3]], bump: [['sine', 300, 120, 0.12, 0.35], ['triangle', 800, 300, 0.05, 0.12]], soft: [['sine', 160, 90, 0.12, 0.25]],
    splash: [['sine', 800, 120, 0.3, 0.2], ['triangle', 300, 80, 0.4, 0.14, 0.06]], fish: [['sine', 880, 1320, 0.09, 0.18], ['sine', 1320, 1760, 0.12, 0.16, 0.08]],
    sweep: [['sawtooth', 1900, 900, 0.05, 0.025]], pick: [['triangle', 520, 700, 0.07, 0.15]], sleepy: [['sine', 420, 200, 0.4, 0.15]],
    good: [['triangle', 523, 523, 0.12, 0.2], ['triangle', 659, 659, 0.12, 0.2, 0.12], ['triangle', 784, 784, 0.25, 0.2, 0.24]], bad: [['triangle', 392, 370, 0.18, 0.18], ['triangle', 311, 277, 0.35, 0.18, 0.2]],
    win: [['triangle', 523, 523, 0.12, 0.2], ['triangle', 659, 659, 0.12, 0.2, 0.12], ['triangle', 784, 784, 0.12, 0.2, 0.24], ['triangle', 1047, 1047, 0.5, 0.22, 0.36]]
  });
  st.onfit = function () {
    cam = D.camera(st.w, st.h); K.dropPics();
    // all animals before the match, so none has to be drawn for the first time in the middle of it
    R.TEAM.concat('seal', 'puffin', 'walrus', 'bear', 'fox', 'owl', 'king').forEach(function (k) { [0, 1].forEach(function (t) { ['ok', 'glee', 'ouch', 'sleep'].forEach(function (m) { D.sprite(k, t, m); }); }); });
  };

  function foeKind(s) { return mode === 'duo' || s.team === 0 ? s.kind : rink.foe; }
  function human(team) { return mode === 'duo' || (mode === 'match' && team === 0); }

  // ---------- the match ----------
  function match(m, n) {
    mode = m; level = n; rink = R.RINKS[n - 1]; round = 1; sum = [0, 0]; fish = 0; first = 1;
    $('card').classList.remove('show'); K.show('play'); document.body.classList.remove('done');
    startRound(); if (rink.tip) K.toast($('toast'), rink.tip);
  }
  function startRound() {
    sheet = R.newSheet(rink); left = [R.TEAM.slice(), R.TEAM.slice()]; turn = first; glow = null; puffs = []; hud();
    K.toast($('toast'), round > 2 ? 'One more round!' : 'Round ' + round); nextTurn();
  }
  function nextTurn() {
    me = null; aim = null; pick = left[turn][0]; show = idle = 0;
    if (human(turn)) phase = 'aim';
    else { phase = 'think'; wait = 0.7; mind = R.thinker(sheet, turn, left[turn].slice().sort(function () { return Math.random() - 0.5; }), rink.miss, Math.random); }
    team();
  }
  function throwIt(kind, angle, power) {
    left[turn].splice(left[turn].indexOf(kind), 1);
    me = R.slide(sheet, turn, kind, angle, power); phase = 'slide'; rub = rubX = 0; K.sfx('push', 1, 1); team();
    show = rubbed = 0;
    if (human(turn) && power > R.needed(kind) - 0.25) learned('pull');      // a push that was far too short: show it again
  }
  function settled() {
    sheet.stones.forEach(function (s) { s.thrown = false; });
    phase = 'look'; wait = 0.75; me = null; sheet.sweep = 0;
    if (!left[0].length && !left[1].length) {
      var c = R.count(sheet); glow = c; wait = 2.4;
      if (c.team >= 0) { sum[c.team] += c.n; cheer = 2; }
      hud();
      var name = mode === 'duo' ? ['Red', 'Blue'][c.team] : ['You', 'They'][c.team];
      K.toast($('toast'), c.team < 0 ? 'No points' : name + ' +' + c.n); K.sfx(c.team === 0 || (mode === 'duo' && c.team === 1) ? 'good' : 'bad');
    }
  }
  function lookDone() {
    if (left[0].length || left[1].length) { turn = 1 - turn; if (!left[turn].length) turn = 1 - turn; nextTurn(); return; }
    if (round >= 2 && sum[0] !== sum[1]) { finish(); return; }
    round++; first = 1 - first; startRound();
  }
  function finish() {
    phase = 'over'; var d = sum[0] - sum[1], stars = R.stars(d), pts = R.points(d, fish), won = d > 0;
    $('cardScore').innerHTML = '<b>' + sum[0] + '</b><i>–</i><b>' + sum[1] + '</b>';
    if (mode === 'duo') { card(won ? 'Red wins!' : 'Blue wins!', 0, '', '↻ Play again', function () { match('duo', 1 + level % N); }, '☰ Menu', home); K.sfx('win'); }
    else if (won) {
      var best = save.win(level, stars, pts, d);
      card(level === N ? 'Champions of the ice!' : 'You win!', stars, pts + ' points' + (fish ? ' · 🐟 ' + fish : '') + (best ? '' : ' · best ' + save.data.pts[level]), level < N ? '▶ Next rink' : '☰ Rinks', level < N ? function () { match('match', level + 1); } : home, '↻ Again', function () { match('match', level); });
      K.sfx('win'); K.burst(puffs, st.w / 2, st.h * 0.3, 60, ['#ffcf4a', '#e8434f', '#3f7fe8', '#fff'], 420, 6, 380);
      if (window.Leaderboard) Leaderboard.poll();
    } else { card('They win', 0, d < -2 ? '' : 'So close to the middle!', '↻ Try again', function () { match('match', level); }, '☰ Rinks', home); K.sfx('bad'); }
    if (window.Mailbox) Mailbox.finished();
  }
  function card(title, stars, text, main, onMain, side, onSide) {
    $('cardTitle').textContent = title; $('cardStars').innerHTML = stars ? K.stars(stars) : ''; $('cardText').textContent = text;
    $('mainBtn').textContent = main; $('mainBtn').onclick = onMain; $('sideBtn').textContent = side; $('sideBtn').onclick = onSide;
    $('card').classList.add('show'); document.body.classList.add('done');
  }
  function home() {
    mode = 'title'; K.show('title'); rink = R.RINKS[0]; sheet = R.newSheet(rink); phase = 'show'; puffs = []; glow = null; me = null;
    [['bo', 0, -1.2, 4.3], ['pip', 0, 0.1, 3.3], ['berta', 0, 1.35, 4.7], ['twirl', 0, 0.25, 5.6]].forEach(function (a) { var s = R.slide(sheet, a[1], a[0], 0, 0); s.x = a[2]; s.z = a[3]; s.vx = s.vz = 0; });
    K.grid($('levels'), save, N, function (n) { match('match', n); });
    Chapters.show($('levels'), { per: 10, names: ['Northern lights', 'Morning and carnival'], now: save.next(N) });
    K.text($('titleBest'), save.points() ? '★ ' + save.total() + '/' + N * 3 + '   🏅 ' + save.points().toLocaleString('en') : '');
  }
  function hud() {
    K.text($('rinkName'), mode === 'duo' ? 'Red – Blue' : level + '. ' + rink.name); K.text($('sumA'), sum[0]); K.text($('sumB'), sum[1]); K.text($('roundNo'), Math.min(round, 9) + '/' + Math.max(2, round));
  }
  // the penguins left to throw
  function team() {
    var el = $('team'), on = phase === 'aim'; el.classList.toggle('away', !on);
    if (!on) return;
    el.textContent = '';
    R.TEAM.forEach(function (k) {
      var b = document.createElement('button'), g = document.createElement('canvas'); g.width = 180; g.height = 180;
      g.getContext('2d').drawImage(D.sprite(k, turn, 'ok'), 0, 4, 180, 173);
      b.appendChild(g); b.appendChild(document.createTextNode(R.KINDS[k].name)); b.disabled = left[turn].indexOf(k) < 0; b.classList.toggle('on', k === pick);
      b.addEventListener('click', function () { pick = k; K.sfx('pick', { bo: 1, pip: 1.4, berta: 0.7, twirl: 1.15 }[k]); team(); });
      el.appendChild(b);
    });
  }

  // ---------- pull back to push off, then rub the ice ----------
  var cv = $('stage'), pid = null, px = 0, py = 0;
  cv.addEventListener('pointerdown', function (e) {
    if (pid !== null || mode === 'title') return;
    pid = e.pointerId; px = e.clientX; py = e.clientY; try { cv.setPointerCapture(pid); } catch (x) { /* already gone */ }
    if (phase === 'aim') aim = { x: px, y: py, angle: 0, power: 0, on: false };
  });
  cv.addEventListener('pointermove', function (e) {
    if (e.pointerId !== pid) return;
    var dx = e.clientX - px, dy = e.clientY - py; px = e.clientX; py = e.clientY;
    if (aim && phase === 'aim') {
      var reach = Math.min(st.h * 0.3, 260);
      aim.power = Math.max(0, Math.min(1, (e.clientY - aim.y - 14) / reach)); aim.on = e.clientY - aim.y > 14;
      aim.angle = Math.max(-R.TURN, Math.min(R.TURN, -(e.clientX - aim.x) / Math.min(st.w, 420) * 0.55));
    } else if (phase === 'slide' && me && human(turn) && !me.bumped) {
      rub = Math.min(1, rub + Math.sqrt(dx * dx + dy * dy) / 260); rubX = px;
      rubbed += Math.abs(dx); if (rubbed > 350) learned('rub');
    }
  });
  function up(e) {
    if (e.pointerId !== pid) return;
    pid = null; show = idle = 0;
    if (aim && phase === 'aim' && aim.on && e.type === 'pointerup') throwIt(pick, aim.angle, aim.power);
    aim = null;
  }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

  // ---------- every frame ----------
  var acc = 0, p1 = {}, p2 = {}, tick = 0;
  function events() {
    sheet.events.splice(0).forEach(function (e) {
      if (e.type === 'short') { K.sfx('sleepy'); if (mode !== 'title') K.toast($('toast'), 'Too short!'); return; }
      cam.to(e.x, 0.15, e.z, p1); var u = p1.u;
      if (e.type === 'bump') { K.burst(puffs, p1.x, p1.y, 4 + e.hard * 12, ['#fff', '#d7e8fb'], u * 3 * (0.4 + e.hard), u * 0.09, u * 5); if (e.drum) e.drum.hop = 1; K.sfx(e.drum ? 'boing' : e.soft ? 'soft' : 'bump', 0.8 + e.hard * 0.5, 0.25 + e.hard * 0.75); if (e.hard > 0.3) { K.buzz(20); shake = e.hard; } if (e.a) e.a.ouch = 0.8; if (e.b) e.b.ouch = 0.8; }
      if (e.type === 'splash') { K.burst(puffs, p1.x, p1.y, 26, ['#fff', '#9fd0ff', '#5fa6ee'], u * 5, u * 0.12, u * 9); K.sfx('splash'); K.buzz(30); }
      if (e.type === 'fish') { K.burst(puffs, p1.x, p1.y, 12, ['#ffb347', '#fff3c4'], u * 3, u * 0.09, u * 5); K.sfx('fish'); if (e.s.team === 0) fish++; }
    });
  }
  function frame(dt) {
    time += dt; cheer = Math.max(0, cheer - dt); shake = Math.max(0, shake - dt * 4);
    if (phase === 'think') {
      for (var i = 0; i < 4 && !mind.done; i++) mind.next();
      wait -= dt;
      // with a snowball about, it waits for the moment it planned for
      var lap = R.lap(rink), late = lap ? (sheet.t - mind.t0) % lap : 0;
      if (mind.done && wait <= 0 && late <= dt * 1.5) throwIt(mind.best.kind, mind.best.angle, mind.best.power);
    }
    if (phase === 'slide') {
      rub = Math.max(0, rub - dt * 2.2);
      sheet.sweep = rub;
      if (me) { cam.to(me.x, 0, me.z, p1); sheet.steer = Math.max(-1, Math.min(1, (rubX - p1.x) / (70 * cam.U))); }
      if (rub > 0.2 && (tick += dt) > 0.07) { tick = 0; K.sfx('sweep', 0.8 + Math.random() * 0.5, rub); cam.to(me.x, 0, me.z + 1, p2); K.burst(puffs, p2.x + (Math.random() - 0.5) * p2.u, p2.y, 2, '#fff', p2.u, p2.u * 0.05, 0); }
      acc += dt; while (acc >= R.STEP) { R.step(sheet, R.STEP); acc -= R.STEP; }
      events();
      if (!R.moving(sheet)) settled();
    } else if (phase === 'look') { wait -= dt; if (wait <= 0 && mode !== 'title') lookDone(); }
    if (phase !== 'slide') sheet.t += dt;          // snowballs never stop
    rink.things.forEach(function (o) { if (o.hop) o.hop = Math.max(0, o.hop - dt * 4); });
    sheet.stones.forEach(function (s) { if (s.ouch) s.ouch = Math.max(0, s.ouch - dt); });
    look(dt); draw(dt);
  }
  // Where the camera wants to be: behind the start, following a penguin, or over the rings.
  function look(dt) {
    var x = 0, h = 4.6, z = -5.2, tilt = 0.36, s = me && me.live ? me : null, fast = 3.2;
    if (mode === 'title') { h = 3.4; z = -4.2; tilt = 0.27; x = Math.sin(time * 0.25) * 0.5; }
    else if (phase === 'slide' || phase === 'look' || phase === 'over') {
      var at = s ? s.z : phase === 'slide' && sheet.stones.length && sheet.stones[sheet.stones.length - 1].z < 14 ? 8 : R.HOUSE, k = Math.max(0, Math.min(1, (at - 9) / 11));
      k = k * k * (3 - 2 * k); x = s ? s.x * 0.35 * (1 - k) : 0; h = 4.6 + 4.4 * k; tilt = 0.36 + 0.42 * k; z = Math.min(at, R.HOUSE) - 5.2 - 3.6 * k; fast = 5;
    }
    var f = Math.min(1, dt * fast);
    view.x += (x - view.x) * f; view.h += (h - view.h) * f; view.z += (z - view.z) * f; view.tilt += (tilt - view.tilt) * f;
    cam.x = view.x; cam.h = view.h; cam.z = view.z; cam.tilt = view.tilt; cam.aim();
  }

  var list = [];
  function draw(dt) {
    var c = st.ctx, w = st.w, h = st.h, i, s, U = cam.U;
    c.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
    if (shake > 0 && !K.calm) c.translate(Math.sin(time * 70) * shake * 5, 0);
    D.rink(c, cam, w, h, time, rink);
    if (glow && glow.team >= 0) glow.stones.forEach(function (g) { D.ring(c, cam, g.x, g.z, g.r + 0.16 + 0.06 * Math.sin(time * 7), '#ffcf4a'); });
    var hint = helping(dt), a = aim && aim.on ? aim : hint === 'pull' ? demo : null;
    if (a) line(c, a);
    // far things first
    list.length = 0;
    for (i = 0; i < 14; i++) [-1, 1].forEach(function (k) { var z = -1.5 + i * 2.05; if (z > cam.z + 2.2) list.push({ z: z, x: k * (3.75 + (i * 7 % 3) * 0.32), fan: i * 2 + (k > 0 ? 1 : 0) }); });
    rink.things.forEach(function (o) { if (/rock|fish|drum|ball/.test(o.kind)) list.push({ z: o.z, x: R.where(o, sheet.t), thing: o }); });
    sheet.stones.forEach(function (q) { if (q.live) list.push({ z: q.z, x: q.x, s: q }); });
    if (phase === 'aim' && pick) list.push({ z: 0, x: 0, s: { kind: pick, team: turn, r: R.KINDS[pick].r, x: 0, z: 0, vx: 0, vz: 0, spin: 0 } });
    if (phase === 'think') list.push({ z: 0, x: 0, s: { kind: 'bo', team: turn, r: 0.42, x: 0, z: 0, vx: 0, vz: 0, spin: 0 } });
    list.sort(function (a, b) { return b.z - a.z; });
    var fishNo = 0;
    for (i = 0; i < list.length; i++) {
      var o = list[i]; cam.to(o.x, 0, o.z, p1);
      if (p1.y < -80 || p1.y > h + 160 || p1.x < -120 || p1.x > w + 120) continue;
      if (o.fan !== undefined) fan(c, o.fan);
      else if (o.thing) { if (o.thing.kind === 'rock') D.rock(c, p1.x, p1.y, p1.u); else if (o.thing.kind === 'drum') D.drum(c, p1.x, p1.y, p1.u, o.thing.hop); else if (o.thing.kind === 'ball') D.ball(c, p1.x, p1.y, p1.u, o.x / o.thing.r); else if (sheet.fish[rink.things.filter(function (q) { return q.kind === 'fish'; }).indexOf(o.thing)]) D.fish(c, p1.x, p1.y, p1.u, time); }
      else stone(c, o.s);
    }
    if (rink.wind && mode !== 'title') wind(c);
    if (phase === 'slide' && me && human(turn) && me.live && !me.bumped && me.vz > 0.2) {
      if (hint === 'rub') { cam.to(me.x + Math.sin(show * 11) * 0.6, 0, me.z + 1.6, p1); D.broom(c, p1.x, p1.y, p1.u, Math.sin(show * 11) * 0.25); }
      else {
        cam.to(me.x + (rub > 0.05 ? sheet.steer * 0.4 : 0) + Math.sin(time * (rub > 0.1 ? 22 : 5)) * 0.45, 0, me.z + 1.1, p1);
        c.globalAlpha = 0.45 + 0.55 * Math.min(1, rub * 2); D.broom(c, p1.x, p1.y, p1.u, Math.sin(time * (rub > 0.1 ? 22 : 5)) * 0.25); c.globalAlpha = 1;
      }
    }
    K.puffs(c, puffs, dt);
    if (mode !== 'title') map(c, w, U);
    if (a) gauge(c, w, h, a);
    if (hint === 'pull') showPull(c, h); else if (hint === 'rub') showRub(c);
  }
  // ---------- the helper ----------
  function helping(dt) {
    if (phase === 'aim' && human(turn) && pid === null) {
      idle += dt; if (help.pull && idle < 9) return '';
      show = (show + dt) % 4.2;
      demo.power = R.needed(pick) * K.ease(show, 0.7, 1.7);
      return 'pull';
    }
    if (phase === 'slide' && !help.rub && me && me.live && human(turn) && !me.bumped && me.vz > 0.2 && rub < 0.15) { show += dt; return show > 0.35 ? 'rub' : ''; }
    return '';
  }
  // Pull down, let go, and a see-through penguin slides to the middle of the rings.
  function showPull(c, h) {
    var t = show, reach = Math.min(h * 0.3, 260), go = K.ease(t, 2.1, 3.5), off = K.ease(t, 3.8, 4.2);
    cam.to(0, 0, 0, p1);
    var x = p1.x, y = Math.min(p1.y - p1.u * 0.3, h * 0.6) + demo.power * reach;
    if (t > 2.1) {
      cam.to(0, 0, R.HOUSE * go, p1); var u = p1.u * R.KINDS[pick].r * 2.75;
      c.globalAlpha = 0.6 * (1 - off); c.drawImage(D.sprite(pick, turn, 'glee'), p1.x - u / 2, p1.y - u * 0.8, u * 1.04, u); c.globalAlpha = 1;
      if (t > 3.4) { c.globalAlpha = 1 - off; D.ring(c, cam, 0, R.HOUSE, 0.5 + K.ease(t, 3.4, 4.1) * 1.6, '#ffcf4a'); c.globalAlpha = 1; }
    }
    K.hand(c, x, y, 92, t < 2 ? K.ease(t, 0.35, 0.6) : 1 - K.ease(t, 2, 2.2), K.ease(t, 0, 0.3) * (1 - K.ease(t, 2.3, 2.7)));
  }
  function showRub(c) {
    cam.to(me.x + Math.sin(show * 11) * 0.6, 0, me.z + 1.6, p1);
    K.hand(c, p1.x, p1.y, 92, 1, K.ease(show, 0.35, 0.55));
  }
  function stone(c, s) {
    var v = Math.abs(s.vz) + Math.abs(s.vx), u = p1.u * s.r * 2.75, who = foeKind(s), mood = s.ouch > 0 ? 'ouch' : v > 0.3 ? 'glee' : s === me || !s.thrown && s.z < 1 ? 'ok' : mode === 'title' ? ['ok', 'glee'][Math.floor(time * 0.7 + s.x) & 1] : 'ok';
    if (phase === 'look' && s.live && R.dist(s) > 5) mood = 'sleep';
    var x = p1.x, y = p1.y;
    K.oval(c, x, y, p1.u * s.r * 1.12, p1.u * s.r * 1.12 * Math.min(0.9, cam.sn + 0.12), s.team ? 'rgba(63,127,232,.5)' : 'rgba(232,67,79,.5)');
    c.save(); c.translate(x, y); c.rotate(Math.sin(s.spin * 1.2 + s.z * 0.8) * (v > 0.2 ? 0.16 : 0));
    c.drawImage(D.sprite(who, s.team, mood), -u / 2, -u * 0.8, u * 1.04, u); c.restore();
  }
  function fan(c, n) {
    var who = ['bo', 'pip', 'puffin', 'berta', 'seal', 'twirl'][n % 6], jump = Math.abs(Math.sin(time * (cheer ? 9 : 2) + n * 1.3)) * p1.u * (cheer ? 0.35 : 0.05), u = p1.u * 0.95;
    K.oval(c, p1.x, p1.y - p1.u * 0.36, u * 0.36, u * 0.12, 'rgba(60,90,150,.25)');
    c.drawImage((u > 70 ? D.sprite : D.small)(who, n % 4 < 2 ? 0 : 1, cheer ? 'glee' : 'ok'), p1.x - u / 2, p1.y - u * 1.12 - jump, u * 1.04, u);
  }
  function line(c, aim) {
    var bend = -Math.sign(aim.angle) * R.KINDS[pick].curl + (rink.wind || 0), x = 0, z = 0, v = 9;
    for (var i = 1; i < 13; i++) {          // the way it starts, not where it ends
      var t = i * 0.11; x = Math.sin(aim.angle) * v * t + bend * t * t / 2; z = Math.cos(aim.angle) * v * t;
      cam.to(x, 0, z, p1); c.globalAlpha = 1 - i * 0.06; K.oval(c, p1.x, p1.y, p1.u * 0.1, p1.u * 0.055, turn ? '#2a5bb8' : '#d12f3d');
    }
    c.globalAlpha = 1;
  }
  function gauge(c, w, h, aim) {
    var x = Math.min(w - 30, w / 2 + 210), top = h * 0.34, len = h * 0.34, need = R.needed(pick), y = top + len * (1 - aim.power);
    c.fillStyle = 'rgba(20,30,80,.5)'; K.box(c, x - 13, top - 6, 26, len + 12, 13); c.fill();
    c.fillStyle = '#4f8be8'; c.fillRect(x - 8, top + len * (1 - need - 0.12), 16, len * 0.24); c.fillStyle = '#fff'; c.fillRect(x - 8, top + len * (1 - need - 0.075), 16, len * 0.15); c.fillStyle = '#ee5a63'; c.fillRect(x - 8, top + len * (1 - need - 0.03), 16, len * 0.06);
    c.fillStyle = '#ffcf4a'; c.beginPath(); c.moveTo(x - 9, y); c.lineTo(x - 24, y - 9); c.lineTo(x - 24, y + 9); c.fill(); c.fillRect(x - 9, y - 1.5, 18, 3);
  }
  function map(c, w, U) {         // the rings from above
    var r = 38, x = w / 2 - Math.min(w, 560) / 2 + 12 + r, y = 64 + r, k = r / 3.1;
    K.disc(c, x, y, r + 3, 'rgba(20,30,80,.45)'); K.disc(c, x, y, R.RING * k, '#4f8be8'); K.disc(c, x, y, 1.65 * k, '#f6fbff'); K.disc(c, x, y, 0.95 * k, '#ee5a63'); K.disc(c, x, y, 0.34 * k, '#fff');
    sheet.stones.forEach(function (s) { var dx = s.x * k, dy = (R.HOUSE - s.z) * k; if (!s.live || dx * dx + dy * dy > r * r) return; K.disc(c, x + dx, y + dy, s.r * k + 1.5, '#fff'); K.disc(c, x + dx, y + dy, s.r * k, s.team ? D.BLUE : D.RED); });
  }
  function wind(c) {
    c.fillStyle = 'rgba(255,255,255,.8)';
    for (var i = 0; i < 26; i++) { var x = ((i * 97 + time * 260 * Math.sign(rink.wind) * (0.7 + i % 3 * 0.2)) % (st.w + 40) + st.w + 40) % (st.w + 40) - 20, y = (i * 53 + time * 30) % st.h; c.fillRect(x, y, 14, 2); }
  }

  $('playBtn').addEventListener('click', function () { match('match', save.next(N)); });
  $('duoBtn').addEventListener('click', function () { match('duo', 1); });
  $('backBtn').addEventListener('click', home);
  K.muteButton($('muteBtn'));
  st.fit(); home();
  K.loop(frame, st).start();
  window.__game = { play: function (n) { match('match', n); }, stage: st, state: function () { return { phase: phase, turn: turn, sum: sum, sheet: sheet, round: round, me: me }; } };
})();
