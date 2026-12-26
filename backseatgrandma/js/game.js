/* Backseat Grandma: screens, drawing and Grandma's voice. The rules are in rules.js (no DOM). */
(function () {
  'use strict';
  var R = window.Rules, K = window.RaceKit, G = window.Grandma;
  var SAVE = 'backseatgrandma.v1';
  var $ = function (id) { return document.getElementById(id); };
  var best = 0;
  try { best = Number(JSON.parse(localStorage.getItem(SAVE)).best) || 0; } catch (e) { /* first time */ }

  var LINES = {
    hello: ['Seat belt on, {you}? I’ll tell you where to go.', 'Off we go, {you}! I know the way. Mostly.', 'I used to drive a tractor, {you}. Same thing.'],
    left: ['LEFT, {you}!', 'Left! LEFT!', 'Go left!', 'Left here, {you}!'],
    right: ['RIGHT, {you}!', 'Right! RIGHT!', 'Go right!', 'Right here, {you}!'],
    told: ['Told you so!', 'Grandma knows best.', 'See? I was right.', 'Always listen to me, {you}.'],
    oops: ['Oh. I meant the other left.', 'Did I mix them up again?', 'The other one, {you}. Obviously.', 'Left, right… it’s all road.'],
    clever: ['You didn’t listen. Good thing too.', 'Oh! I said the wrong one. Clever {you}.', 'Hm. You were right to ignore me.'],
    stubborn: ['I SAID the other way, {you}!', 'Nobody listens to Grandma.', 'And what did I just tell you?'],
    ghost: ['Who taught THAT one to drive? Oh. You, on lap {lap}.', 'That was you, {you}. From lap {lap}.', 'Lap {lap} you is a menace, {you}.', 'You crashed into yourself, {you}. Rude.'],
    lap: ['Another lap? I’m not even dizzy.', 'I’ve seen that tree before.', 'Are we there yet, {you}?', 'Faster, {you}! My soup is on.'],
    fresh: ['Ooh, I’ve got something new to fiddle with.']
  };
  var lastLine = {};
  function line(kind, lap) {
    var all = LINES[kind], i;
    do { i = Math.floor(Math.random() * all.length); } while (all.length > 1 && i === lastLine[kind]);
    lastLine[kind] = i;
    return G.fill(all[i].replace('{lap}', lap)).replace(/^./, function (c) { return c.toUpperCase(); });
  }

  // ---------- Grandma ----------
  var hush = 0, FACES = {};
  function say(text, mood, cls, secs, prop) {
    var el = $('gran');
    el.className = 'gran talk ' + (cls || '') + (prop ? ' holds' : '');
    $('granFace').innerHTML = FACES[mood] || (FACES[mood] = G.face(mood));
    $('granSays').textContent = text;
    if (prop) { $('granProp').textContent = ''; $('granProp').appendChild(Toons.el(prop, 46)); }
    hush = secs;
  }
  function quiet() {
    $('gran').className = 'gran'; $('granSays').textContent = '';
    $('granFace').innerHTML = FACES.calm || (FACES.calm = G.face('calm'));
  }
  function arrow(side) { $('arrow').className = 'arrow' + (side < 0 ? ' l' : side > 0 ? ' r' : ''); $('arrow').textContent = side < 0 ? '⬅' : side > 0 ? '➡' : ''; }
  function toast(text) { var t = $('toast'); t.textContent = text; t.classList.remove('show'); void t.offsetWidth; t.classList.add('show'); }

  // ---------- the road ----------
  var st = K.stage($('stage')), screen = 'title', run = null, last = 0, raf = 0, bits = [], frameDt = 0, shake = 0;
  var steer = K.steer($('stage'), { max: 0.8, active: function () { return screen === 'play' && run && !run.over; } });
  var COLORS = { sky: ['#7ec8f2', '#fde8c4'], hills: '#8fb59a', grass: ['#7cc05c', '#74b755'], road: ['#666a75', '#61656f'], kerb: ['#f5efe2', '#d9534f'], line: '#e9e5d8' };
  var DUSK = { peak: ['#7a68a8', '#957cb8', '#ffd9c0'], sky: ['#5b4b8a', '#f7a977'], hills: '#7c6a94', grass: ['#6a9a62', '#63925b'], road: ['#5a5a6a', '#555565'], kerb: ['#f5efe2', '#c84b6a'], line: '#e3dccb' };
  var NIGHT = { stars: true, peak: ['#2a2f5c', '#363c70', '#8f97c9'], woods: 'rgba(10,15,40,.5)', sun: '#f1eed8', cloud: 'rgba(190,190,230,.25)', sky: ['#141a3c', '#40386e'], hills: '#2c2f57', grass: ['#2f5a4a', '#2b5344'], road: ['#3e4152', '#3a3d4d'], kerb: ['#cfcadb', '#9b3b58'], line: '#b9b5c9' };
  var TINTS = ['#6fd3ff', '#ffd166', '#9be564', '#ff9ecd', '#c3a6ff', '#ffb27a', '#7ff0d0', '#f4f1a1', '#ff8c8c', '#b8c6ff'];
  function curve(i) { var a = i / R.LEN * Math.PI * 2; return 0.0075 * Math.sin(a * 2 + 0.6) + 0.005 * Math.sin(a * 3); }
  function height(i) { var a = i / R.LEN * Math.PI * 2; return 1.5 * Math.sin(a * 2) + 0.7 * Math.sin(a * 5 + 1); }
  function tree(i, side) {
    var k = ((i * 7 + (side > 0 ? 3 : 0)) % 31 + 31) % 31;
    if (k > 3) return k % 3 === 0 && k < 26 ? { icon: k % 2 ? 'bush' : 'flowers', size: k % 2 ? 0.6 : 0.42, x: 1.45 + k * 0.07 } : null;
    return { icon: ['🌳', '🌲', '🌻', '🌳'][k], size: k === 2 ? 0.8 : 2.1, x: 1.7 + (k * 0.5) };
  }

  function eyesOn(c, w) {   // two eyes in the front window
    [-1, 1].forEach(function (k) {
      c.fillStyle = '#fff'; c.beginPath(); c.arc(k * w * 0.12, -w * 0.62, w * 0.1, 0, 7); c.fill();
      c.fillStyle = '#2b2350'; c.beginPath(); c.arc(k * w * 0.12, -w * 0.6, w * 0.055, 0, 7); c.fill();
    });
  }
  function ghostSprite(g) {
    var tint = TINTS[(g.lap - 1) % TINTS.length];
    return { s: R.ghostAt(g, run.f) * R.LEN, x: R.ghostX(g, run.f), draw: function (c, x, y, u) {
      var wd = Math.max(13, u * 0.48);
      c.globalAlpha *= 0.82;
      K.car(c, x, y - Math.sin(run.t * 5 + g.lap) * wd * 0.03, wd, { color: tint, front: true, window: eyesOn });
      c.globalAlpha = 1;
      var px = Math.max(11, u * 0.13);
      c.font = '900 ' + px + 'px system-ui'; c.textAlign = 'center'; c.lineWidth = px * 0.25; c.strokeStyle = '#2b2622'; c.fillStyle = tint;
      c.strokeText('Lap ' + g.lap, x, y - wd * 1.02); c.fillText('Lap ' + g.lap, x, y - wd * 1.02);
    } };
  }
  function gateSprite(g) {
    return { s: g.f * R.LEN, x: 0, draw: function (c, x, y, u) {
      var H = u * 1.25, W = u * 1.55;
      c.fillStyle = '#2f6b3a'; K.box(c, x - W, y - H, W * 2, H, u * 0.18); c.fill();
      c.fillStyle = '#3d8248';
      for (var i = 0; i < 9; i++) { c.beginPath(); c.arc(x - W + (i + 0.5) * W * 2 / 9, y - H, u * 0.2, 0, 7); c.fill(); }
      [-1, 1].forEach(function (side) {
        var blocked = side !== g.free, see = blocked && R.shown(run, g) && !g.done;
        c.fillStyle = see ? '#7a2f2f' : '#16301d';
        c.beginPath(); c.moveTo(x + side * u * 0.55 - u * 0.4, y); c.lineTo(x + side * u * 0.55 - u * 0.4, y - u * 0.5);
        c.arc(x + side * u * 0.55, y - u * 0.5, u * 0.4, Math.PI, 0); c.lineTo(x + side * u * 0.55 + u * 0.4, y); c.fill();
        if (see) {
          K.icon(c, g.block, x + side * u * 0.55, y - u * 0.02, u * 0.62);
        }
      });
    } };
  }
  function draw() {
    var s = run.f * R.LEN, sprites = [], c = st.ctx;
    run.gates.forEach(function (g) { if (!g.done || run.f - g.f < 0.03) sprites.push(gateSprite(g)); });
    // The next lap's first gate is not decided yet, but its hedge is already in sight.
    if (run.f > 0.6) sprites.push(gateSprite({ f: R.GATES[0], free: 1, done: true }));
    run.ghosts.forEach(function (g) { sprites.push(ghostSprite(g)); });
    run.sweets.forEach(function (k) {
      if (!k.got && k.f > run.f - 0.01) sprites.push({ s: k.f * R.LEN, x: k.x, draw: function (cc, x, y, u) {
        K.icon(cc, '🍪', x, y - u * (0.1 + 0.05 * Math.sin(run.t * 6)), u * 0.34);
      } });
    });
    c.save();
    if (shake > 0 && !VBSettings.calm()) c.translate(Math.sin(run.t * 90) * shake * 14, Math.cos(run.t * 70) * shake * 9);
    var day = Math.floor((run.lap - 1) / 3) % 3;
    K.road(c, { w: st.w, h: st.h, s: s, x: run.x, curve: curve, height: height, length: R.LEN, loop: true, sprites: sprites, tree: tree, finish: 0,
      speed: run.slow > 0 ? 0.2 : 0.6 + Math.min(0.4, run.lap * 0.05), colors: [COLORS, DUSK, NIGHT][day], turn: Math.sin(run.f * Math.PI * 4) * 0.3,
      car: function (cc, x, y, u) {
        if (run.safe > 0 && Math.floor(run.t * 12) % 2) cc.globalAlpha = 0.45;
        run.carX = x; run.carY = y;
        K.car(cc, x, y - Math.abs(Math.sin(run.t * 17)) * u * 0.012, u * 0.5, { color: '#e4573d', lean: run.lean * 0.12, window: grandmaHead });
        cc.globalAlpha = 1;
      } });
    K.puffs(c, bits, frameDt);
    c.restore();
  }
  // Grandma's grey bun in the back window; it leans in the bends.
  function grandmaHead(c, w) {
    c.save(); c.beginPath(); c.rect(-w * 0.31, -w * 0.8, w * 0.62, w * 0.33); c.clip();
    c.fillStyle = '#e4e1ea';
    c.beginPath(); c.arc(w * (0.13 - run.lean * 0.05), -w * 0.55, w * 0.12, 0, 7); c.fill();
    c.beginPath(); c.arc(w * (0.13 - run.lean * 0.05), -w * 0.7, w * 0.06, 0, 7); c.fill();
    c.fillStyle = '#6b4a33'; c.beginPath(); c.arc(-w * 0.15, -w * 0.55, w * 0.1, 0, 7); c.fill();
    c.restore();
  }

  function hud() {
    K.text($('hearts'), '❤️❤️❤️'.slice(0, run.hearts * 2) || '💔');
    K.text($('lap'), 'Lap ' + run.lap);
    K.text($('cookies'), '🍪 ' + run.cookies + '/' + R.HEART_COST);
  }

  // ---------- a run ----------
  function show(name) { screen = name; if (name === 'title') document.body.classList.remove('driving'); ['title', 'play'].forEach(function (n) { $(n).classList.toggle('show', n === name); }); }
  function start() {
    run = R.newRun(Math.floor(Math.random() * 1e9)); run.lean = 0; shake = 0;
    steer.reset(); arrow(0);
    $('result').classList.remove('show'); document.body.classList.add('driving');
    show('play'); st.fit(); hud();
    say(line('hello'), 'happy', '', 2.2);
    K.sfx('go');
    last = performance.now(); cancelAnimationFrame(raf);
    raf = requestAnimationFrame(frame);
  }
  function frame(now) {
    if (screen !== 'play' || !run || run.over) return;
    st.tick((now - last) / 1000);
    advance(Math.min(0.05, (now - last) / 1000)); last = now;
    if (!run.over) raf = requestAnimationFrame(frame);
  }
  function advance(dt) {
    frameDt = dt;
    steer.tick(dt);
    for (var left = dt; left > 0 && !run.over; left -= 1 / 120) {
      var ox = run.x, part = Math.min(left, 1 / 120);
      R.step(run, part, steer.x);
      run.lean += ((run.x - ox) / part / 4 - run.lean) * Math.min(1, part * 12);
    }
    shake = Math.max(0, shake - dt * 2);
    if (hush > 0 && (hush -= dt) <= 0) quiet();
    run.events.splice(0).forEach(on);
    K.engine(run.over ? 0 : run.slow > 0 ? 0.3 : 0.55 + Math.min(0.45, run.lap * 0.05));
    draw();
  }
  function on(e) {
    if (e.type === 'call') {
      var g = e.gate;
      say(line(g.says < 0 ? 'left' : 'right'), 'happy', 'call', 9, R.PROPS[g.prop]);
      arrow(g.says); K.sfx('call');
    } else if (e.type === 'gate') {
      arrow(0);
      var wrong = e.gate.mixed;
      say(line(e.ok ? (wrong ? 'clever' : 'told') : (wrong ? 'oops' : 'stubborn')), e.ok ? (wrong ? 'dry' : 'happy') : (wrong ? 'worried' : 'stern'),
        wrong ? 'bad' : 'good', 1.9, R.PROPS[e.gate.prop]);
      if (e.ok) K.sfx('good');
    } else if (e.type === 'crash') {
      shake = 1; K.sfx('crash'); K.burst(bits, run.carX, run.carY - 20, 26, '#f4efe4', 260, 6); hud(); run.crash = e.what; run.crashLap = e.ghost && e.ghost.lap;
      if (navigator.vibrate) navigator.vibrate(80);
      if (e.what === 'ghost') { toast('💥 You hit lap ' + e.ghost.lap + ' you!'); if (!run.call) say(line('ghost', e.ghost.lap), 'worried', '', 2.4); }
      else toast('💥 ' + e.gate.block);
    } else if (e.type === 'cookie') { K.sfx('pick'); K.burst(bits, run.carX, run.carY - 30, 9, '#d9a05b', 190, 3); hud(); }
    else if (e.type === 'heart') { K.sfx('lap'); toast('❤️ +1'); hud(); }
    else if (e.type === 'lap') {
      K.sfx('lap'); hud(); toast('Lap ' + e.lap + ' 👻×' + run.ghosts.length);
      if (e.lap === R.SECOND) say(line('fresh'), 'calm', '', 2.4); else say(line('lap'), 'calm', '', 1.8);
    } else if (e.type === 'over') over();
  }
  function over() {
    var laps = R.lapsDone(run), top = laps > best;
    if (window.Leaderboard && Leaderboard.season) Leaderboard.season({ score: laps });
    if (top) { best = laps; try { localStorage.setItem(SAVE, JSON.stringify({ best: best })); } catch (e) { /* private mode */ } }
    arrow(0); quiet(); steer.release(); hud();
    $('resTitle').textContent = laps ? 'Grandma wants to get out' : 'That was quick!';
    $('resLaps').textContent = laps;
    $('resBest').textContent = (laps === 1 ? 'lap' : 'laps') + (top ? ' · 🎉 New best!' : ' · best ' + best);
    $('resQuip').textContent = '“' + line(run.crash === 'ghost' ? 'ghost' : 'oops', run.crashLap) + '”';
    $('resSecret').textContent = 'She mixed up left and right with ' + run.bad.map(function (p) { return R.PROPS[p]; }).join(' and ');
    setTimeout(function () { $('result').classList.add('show'); document.body.classList.remove('driving'); if (window.Leaderboard) { Leaderboard.poll(); Leaderboard.compare($('resCompare'), 'best'); } if (window.Mailbox) Mailbox.finished(); }, 700);
    titleBest();
  }
  function titleBest() { $('titleBest').textContent = best ? 'Best: ' + best + (best === 1 ? ' lap' : ' laps') : ''; }

  $('playBtn').addEventListener('click', start);
  $('againBtn').addEventListener('click', start);
  $('backBtn').addEventListener('click', function () { run = null; K.engine(0); show('title'); });
  document.addEventListener('visibilitychange', function () { last = performance.now(); });
  K.muteButton($('muteBtn'));
  titleBest(); quiet();
  Toons.fill(document);

  // ---------- the title: Grandma out of the roof, and the ghosts of old laps coming the other way ----------
  var gran = new Image();
  gran.src = 'data:image/svg+xml,' + encodeURIComponent(G.face('happy').replace(/<svg/, '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"').replace(/(<svg[^>]*>)/, '$1<style>.ln{fill:none;stroke:#6b3a2c;stroke-width:2.6;stroke-linecap:round}.br{fill:none;stroke:#c3bdd0;stroke-width:3.4;stroke-linecap:round}.br.dark{stroke:#6e6780;stroke-width:4.5}.gm-eyes{fill:#3b2430}</style>'));
  K.living(function (c, w, h, view, t) {
    var s = t * 13, x = Math.sin(t * 0.7) * 0.42, lean = Math.cos(t * 0.7) * 0.05;
    var ghosts = [0, 1, 2].map(function (i) { return { s: s + 70 - ((t * 17 + i * 29) % 87), x: [-0.55, 0.5, 0.1][i] * (i === 2 ? Math.sin(t) : 1), draw: function (cc, px, py, u) { if (u < 6) return; cc.globalAlpha *= 0.85; K.car(cc, px, py, u * 0.42, { color: TINTS[i * 3], front: true, window: eyesOn }); } }; });
    K.road(c, { w: w, h: h, view: view / 0.95, s: s, x: x, curve: curve, height: function () { return 0; }, length: R.LEN, loop: true, sprites: ghosts, tree: tree, speed: 0.4, colors: COLORS, turn: Math.sin(t * 0.2) * 0.3,
      car: function (cc, px, py, u) { K.car(cc, px, py - Math.abs(Math.sin(t * 15)) * u * 0.012, u * 0.62, { color: '#e4573d', lean: lean, behind: function (d, wd) { if (gran.complete && gran.width) { d.save(); d.translate(0, -wd * 0.72); d.rotate(Math.sin(t * 2.2) * 0.07); d.drawImage(gran, -wd * 0.46, -wd * 0.78, wd * 0.92, wd * 0.92 * gran.height / gran.width); d.restore(); } } }); } });
  });

  // For tests: the run, and moving the clock by hand.
  window.__game = { run: function () { return run; }, advance: advance, steer: steer, pause: function () { cancelAnimationFrame(raf); } };
  // For squad battles (shared/battle.js): the score right now, null when no round is going on.
  window.RoundNow = function () { return run && !run.over ? R.lapsDone(run) : null; };
})();
