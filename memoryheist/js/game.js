/*
 * Memory Heist: browser front end (drawing, input, screens).
 * The rules live in rules.js (global MH) and the vaults in levels.js.
 */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var canvas = $('view'), g = canvas.getContext('2d');
  var W = 960, H = 640, TOP = 62;

  var LEVELS = window.MH_LEVELS.map(function (d, i) { return MH.parseLevel(d, i); });
  var PARS = LEVELS.map(function (lv) { return MH.par(lv); });

  // ------------------------------------------------------------ progress

  var save = { unlocked: 1, best: {} };
  try { var s = JSON.parse(localStorage.getItem('mh.progress') || 'null'); if (s && s.best) save = s; } catch (e) { /* fresh */ }
  function store() { try { localStorage.setItem('mh.progress', JSON.stringify(save)); } catch (e) { /* ignore */ } }

  // ------------------------------------------------------------ state

  var mode = 'menu';          // menu | brief | play | result
  var lv = null, world = null, li = 0;
  var catches = 0, flashesUsed = 0;
  var acc = 0, last = 0;
  var ripples = [];           // {x, y, r, life, color}
  var marks = [];             // {x, y, text, until}
  var shake = 0, flashFx = 0, darkFx = 0;
  var held = {}, queued = -1, runToggle = false;

  // ------------------------------------------------------------ layout

  function fit() {
    // on a phone held sideways the stage gets wider than the 960 px vault, so the arrow pad
    // and buttons sit beside it instead of on top of it (see phone.js and style.css)
    var SW = window.PHONE ? PHONE.wideWidth(W, H) : W;
    var st = $('stage'), sc = Math.min(window.innerWidth / SW, window.innerHeight / H);
    st.style.width = SW + 'px';
    st.style.transform = 'translate(-50%, -50%) scale(' + sc + ')';
    st.style.transformOrigin = '50% 50%';
  }
  window.addEventListener('resize', fit); fit();
  if ('ontouchstart' in window || (window.matchMedia && matchMedia('(pointer: coarse)').matches)) document.body.classList.add('touch');

  function geom() {
    var ts = Math.floor(Math.min((W - 40) / lv.w, (H - TOP - 16) / lv.h));
    return { ts: ts, ox: Math.floor((W - ts * lv.w) / 2), oy: TOP + Math.floor((H - TOP - 8 - ts * lv.h) / 2) };
  }

  // ------------------------------------------------------------ screens

  function show(id) { ['menu', 'brief', 'result'].forEach(function (p) { $(p).classList.toggle('hidden', p !== id); }); }

  function buildMenu() {
    var box = $('vaults'); box.innerHTML = '';
    LEVELS.forEach(function (l, i) {
      var b = document.createElement('button'), best = save.best[i], locked = i >= save.unlocked;
      b.className = 'vault' + (locked ? ' locked' : '');
      b.disabled = locked;
      var stars = best ? best.stars : 0;
      b.innerHTML = '<span class="n">Vault ' + (i + 1) + '</span><span>' + (locked ? '🔒 ' : '') + l.name + '</span>' +
        '<span class="st">' + '★★★'.slice(0, stars) + '<span style="color:#39435a">' + '★★★'.slice(stars) + '</span></span>' +
        '<span class="best">' + (best ? 'Best ' + best.score : (locked ? 'Locked' : 'Not cracked yet')) + '</span>';
      b.onclick = function () { SFX.unlock(); SFX.click(); openBrief(i); };
      box.appendChild(b);
    });
  }

  function toMenu() {
    mode = 'menu'; lv = null; world = null;
    $('hud').classList.add('hidden');
    buildMenu(); show('menu');
  }

  // Daily vault: one vault picked by the date, with one second less of light.
  var dailyKey = null;
  function openBrief(i, key) {
    dailyKey = typeof key === 'string' ? key : null;
    li = i; world = null; catches = 0; flashesUsed = 0;
    lv = dailyKey ? Object.assign({}, LEVELS[i], { peek: Math.max(2, LEVELS[i].peek - 1) }) : LEVELS[i];
    mode = 'brief';
    $('bNum').textContent = dailyKey ? '📅 Daily vault #' + DailyRun.number(dailyKey) : 'Vault ' + (i + 1) + ' of ' + LEVELS.length;
    $('bName').textContent = lv.name;
    $('bTip').textContent = lv.tip;
    $('bPeek').textContent = lv.peek;
    $('hud').classList.add('hidden');
    show('brief');
  }

  function startPeek() {
    SFX.unlock();
    world = MH.newWorld(lv);
    ripples = []; marks = []; held = {}; queued = -1; acc = 0;
    mode = 'play';
    show(null);
    $('hud').classList.remove('hidden');
    $('hVault').textContent = (li + 1) + '. ' + lv.name;
    updateHud();
  }

  function finish() {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    mode = 'result';
    var r = $('result');
    var table = $('rTable'), stars = $('rStars');
    table.innerHTML = '';
    $('dailyBox').innerHTML = '';
    if (world.caught) {
      $('rTitle').textContent = world.caught.kind === 'decoy' ? 'Wrong pedestal!' : 'Spotted!';
      $('rText').textContent = {
        guard: 'A guard saw you. The lights are on so you can see what went wrong.',
        laser: 'You walked into a laser beam.',
        camera: 'A camera caught you on tape.',
        decoy: 'That pedestal was a pressure plate. The real loot was the glowing one.'
      }[world.caught.kind] + ' Retrying costs 250 points.';
      stars.innerHTML = '';
      $('rNext').classList.add('hidden');
      $('rAgain').textContent = 'Retry (Enter)';
      $('rAgain').classList.add('go', 'big');
    } else {
      var secs = world.t * MH.TICK;
      var sc = MH.score({ seconds: secs, gems: world.gemCount, gemTotal: lv.gems.length, flashesUsed: flashesUsed, catches: catches, par: PARS[li] });
      $('rTitle').textContent = 'Clean getaway!';
      $('rText').textContent = lv.name + ' cracked in ' + secs.toFixed(1) + ' s (par ' + PARS[li] + ' s).';
      stars.innerHTML = '★★★'.slice(0, sc.stars) + '<span class="off">' + '★★★'.slice(sc.stars) + '</span>';
      var rows = [['Loot', 1000], ['Gems ' + world.gemCount + '/' + lv.gems.length, 150 * world.gemCount], ['Time bonus', sc.timeBonus]];
      if (flashesUsed) rows.push(['Flashbulbs × ' + flashesUsed, -200 * flashesUsed]);
      if (catches) rows.push(['Times spotted × ' + catches, -250 * catches]);
      rows.forEach(function (rw) { table.insertAdjacentHTML('beforeend', '<tr><td>' + rw[0] + '</td><td>' + (rw[1] > 0 ? '+' : '') + rw[1] + '</td></tr>'); });
      table.insertAdjacentHTML('beforeend', '<tr class="total"><td>Score</td><td>' + sc.total + '</td></tr>');
      if (dailyKey) DailyRun.finish('memoryheist', dailyKey, sc.total, $('dailyBox'));
      var prev = save.best[li];
      if (!dailyKey && (!prev || sc.total > prev.score || sc.stars > prev.stars)) save.best[li] = { score: Math.max(sc.total, prev ? prev.score : 0), stars: Math.max(sc.stars, prev ? prev.stars : 0) };
      if (!dailyKey) save.unlocked = Math.max(save.unlocked, Math.min(LEVELS.length, li + 2));
      store();
      var last = !!dailyKey || li === LEVELS.length - 1;
      $('rNext').classList.remove('hidden');
      $('rNext').innerHTML = last ? 'All vaults <small>(Enter)</small>' : 'Next vault <small>(Enter)</small>';
      $('rAgain').textContent = 'Play again';
      $('rAgain').classList.remove('go', 'big');
    }
    show('result');
  }

  $('goBtn').onclick = function () { SFX.click(); startPeek(); };
  $('backBtn').onclick = function () { SFX.click(); toMenu(); };
  $('rMenu').onclick = function () { SFX.click(); toMenu(); };
  $('menuBtn').onclick = function () { SFX.click(); toMenu(); };
  $('rAgain').onclick = function () { SFX.click(); retry(); };
  $('rNext').onclick = function () { SFX.click(); next(); };
  $('muteBtn').onclick = function () { $('muteBtn').textContent = SFX.toggleMute() ? '✕' : '♪'; };
  $('muteBtn').textContent = SFX.isMuted() ? '✕' : '♪';

  function retry() {
    if (world && world.caught) { catches++; startPeek(); }
    else openBrief(li, dailyKey);
  }
  function next() { if (dailyKey || li >= LEVELS.length - 1) toMenu(); else openBrief(li + 1); }
  DailyRun.mount({ game: 'memoryheist', title: 'Memory Heist', url: 'kallejandersson.github.io/memoryheist/',
    after: $('vaults'), btnClass: 'big go', label: 'Daily vault', onPlay: function (seed, key) {
      SFX.unlock(); SFX.click(); openBrief(seed % LEVELS.length, key);
    } });

  // ------------------------------------------------------------ input

  var KEYDIR = { ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1, ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3 };
  window.addEventListener('keydown', function (e) {
    SFX.unlock();
    if (e.code === 'KeyM') { $('muteBtn').click(); return; }
    if (mode === 'brief') {
      if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); startPeek(); }
      if (e.code === 'Escape') toMenu();
      return;
    }
    if (mode === 'result') {
      if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); if (world && world.caught) retry(); else next(); }
      if (e.code === 'Escape') toMenu();
      return;
    }
    if (mode === 'menu') {
      if (e.code === 'Enter') openBrief(Math.min(save.unlocked, LEVELS.length) - 1);
      return;
    }
    if (mode !== 'play') return;
    if (e.code === 'Escape') { toMenu(); return; }
    if (e.code === 'KeyF' || e.code === 'Space') { e.preventDefault(); doFlash(); return; }
    if (e.code in KEYDIR) {
      e.preventDefault();
      if (!e.repeat) queued = KEYDIR[e.code];
      held[KEYDIR[e.code]] = true;
    }
  });
  window.addEventListener('keyup', function (e) { if (e.code in KEYDIR) held[KEYDIR[e.code]] = false; });
  window.addEventListener('blur', function () { held = {}; });

  document.querySelectorAll('.pad').forEach(function (b) {
    var d = +b.getAttribute('data-dir');
    b.addEventListener('pointerdown', function (e) { e.preventDefault(); SFX.unlock(); queued = d; held[d] = true; });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { b.addEventListener(ev, function () { held[d] = false; }); });
  });
  $('runBtn').addEventListener('pointerdown', function (e) { e.preventDefault(); runToggle = !runToggle; $('runBtn').classList.toggle('on', runToggle); });
  $('flashBtn').addEventListener('pointerdown', function (e) { e.preventDefault(); doFlash(); });

  var shiftDown = false;
  window.addEventListener('keydown', function (e) { if (e.key === 'Shift') shiftDown = true; });
  window.addEventListener('keyup', function (e) { if (e.key === 'Shift') shiftDown = false; });

  function doFlash() {
    if (mode !== 'play' || !world) return;
    if (MH.useFlash(world)) { flashesUsed++; flashFx = 1; SFX.flash(); updateHud(); }
  }

  function wantDir() {
    if (queued >= 0) return queued;
    for (var d = 0; d < 4; d++) if (held[d]) return d;
    return -1;
  }

  // ------------------------------------------------------------ simulation

  function step() {
    if (!world || world.caught || world.escaped) return;
    var p = world.player;
    if (world.t >= 0 && p.moveLeft === 0) {
      var d = wantDir();
      if (d >= 0) { MH.tryMove(lv, world, d, shiftDown || runToggle); if (queued === d) queued = -1; }
    }
    var wasDark = !MH.lightsOn(world);
    var before = world.t;
    MH.tick(lv, world);
    if (before === -1 && world.t === 0) { SFX.lightsOut(); darkFx = 1; }
    else if (world.t < 0 && world.t > -30 && world.t % 10 === 0) SFX.tickTock();
    handleEvents(wasDark);
  }

  function handleEvents() {
    var p = world.player;
    world.events.forEach(function (ev) {
      if (ev.type === 'step') SFX.step();
      if (ev.type === 'run') { SFX.run(); ripples.push({ x: ev.x, y: ev.y, r: 0.2, max: MH.HEAR, life: 1, color: '255,140,100' }); }
      if (ev.type === 'guardStep' && world.t > 0) {
        var dx = ev.x - p.x, dy = ev.y - p.y, dist = Math.sqrt(dx * dx + dy * dy);
        if (dist <= 4.5) {
          SFX.guardStep(dist, dx / 5);
          ripples.push({ x: ev.x, y: ev.y, r: 0.1, max: 0.7, life: 1, color: '170,200,255' });
        }
      }
      if (ev.type === 'heard') { SFX.heard((ev.x - p.x) / 5); marks.push({ index: ev.index, until: world.t + 25 }); }
      if (ev.type === 'loot') { SFX.loot(); }
      if (ev.type === 'gem') { SFX.gem(); }
      if (ev.type === 'caught') { SFX.alarm(); shake = 1; setTimeout(finish, 1300); }
      if (ev.type === 'escaped') { SFX.escaped(); setTimeout(finish, 700); }
    });
    world.events.length = 0;
    updateHud();
  }

  function updateHud() {
    if (!world) return;
    $('hTime').textContent = Math.max(0, world.t * MH.TICK).toFixed(1);
    $('hLoot').textContent = world.hasLoot ? '💰' : '–';
    $('hGems').textContent = world.gemCount + '/' + lv.gems.length;
    $('hFlash').textContent = '●●●'.slice(0, world.flashes) + '○○○'.slice(0, MH.FLASHES - world.flashes);
    var st = $('status');
    if (world.t < 0) { st.textContent = 'LIGHTS OUT IN ' + (-world.t * MH.TICK).toFixed(1); st.style.color = '#ffe48a'; }
    else if (world.caught) { st.textContent = 'ALARM!'; st.style.color = '#ff5a4a'; }
    else if (world.escaped) { st.textContent = 'ESCAPED'; st.style.color = '#7dff8a'; }
    else if (world.t < world.flashUntil) { st.textContent = 'FLASH'; st.style.color = '#fff'; }
    else { st.textContent = world.hasLoot ? 'Back to the exit!' : 'Find the loot'; st.style.color = '#8fa3c7'; }
  }

  // ------------------------------------------------------------ drawing

  function tileC(G, x, y) { return [G.ox + (x + 0.5) * G.ts, G.oy + (y + 0.5) * G.ts]; }

  function drawBoard(G, lit) {
    for (var y = 0; y < lv.h; y++) for (var x = 0; x < lv.w; x++) {
      var px = G.ox + x * G.ts, py = G.oy + y * G.ts;
      if (lv.grid[y][x]) {
        g.fillStyle = lit ? '#77809a' : '#222a3f';
        g.fillRect(px, py, G.ts, G.ts);
        g.fillStyle = lit ? '#939cb5' : '#2c354d';
        g.fillRect(px, py, G.ts, G.ts * 0.18);
      } else {
        g.fillStyle = lit ? ((x + y) % 2 ? '#1f2431' : '#232938') : ((x + y) % 2 ? '#0a0d15' : '#0c1018');
        g.fillRect(px, py, G.ts, G.ts);
      }
    }
    // exit mat
    var s = tileC(G, lv.start.x, lv.start.y);
    g.fillStyle = lit ? 'rgba(80,220,120,.55)' : 'rgba(60,200,100,.35)';
    g.fillRect(s[0] - G.ts * 0.42, s[1] - G.ts * 0.42, G.ts * 0.84, G.ts * 0.84);
    g.fillStyle = lit ? '#d8ffe0' : '#5bbf78';
    g.font = 'bold ' + Math.round(G.ts * 0.26) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('EXIT', s[0], s[1]);
  }

  function drawPedestals(G, lit, now) {
    lv.pedestals.forEach(function (pd) {
      var c = tileC(G, pd.x, pd.y), r = G.ts * 0.32;
      g.fillStyle = lit ? '#8c93a6' : '#2a3245';
      g.fillRect(c[0] - r, c[1] - r * 0.6, r * 2, r * 1.6);
      g.fillStyle = lit ? '#b8bfd0' : '#364056';
      g.fillRect(c[0] - r * 1.15, c[1] - r * 0.8, r * 2.3, r * 0.4);
      if (pd.real && lit && !(world && world.hasLoot)) {
        // the loot: a gold idol
        var pulse = 0.6 + 0.4 * Math.sin(now / 150);
        g.fillStyle = 'rgba(255,210,80,' + (0.25 * pulse) + ')';
        g.beginPath(); g.arc(c[0], c[1] - r, r * 1.5, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#ffcf3d';
        g.beginPath(); g.moveTo(c[0], c[1] - r * 2); g.lineTo(c[0] + r * 0.7, c[1] - r * 0.9); g.lineTo(c[0] - r * 0.7, c[1] - r * 0.9); g.closePath(); g.fill();
        g.fillStyle = '#fff3b0'; g.fillRect(c[0] - r * 0.12, c[1] - r * 1.7, r * 0.24, r * 0.5);
      }
    });
  }

  function drawGems(G, lit, now) {
    lv.gems.forEach(function (gm, i) {
      if (world && world.gems[i]) return;
      var c = tileC(G, gm.x, gm.y), r = G.ts * 0.17;
      var tw = lit ? 1 : 0.25 + 0.25 * Math.max(0, Math.sin(now / 300 + i * 2));
      g.fillStyle = 'rgba(90,230,255,' + tw + ')';
      g.beginPath(); g.moveTo(c[0], c[1] - r); g.lineTo(c[0] + r, c[1]); g.lineTo(c[0], c[1] + r); g.lineTo(c[0] - r, c[1]); g.closePath(); g.fill();
    });
  }

  function laserEnds(G, l) {
    var a = l.from, b = l.to, horiz = a[1] === b[1] && (a[0] !== b[0] || MH.isWall(lv, a[0], a[1] - 1));
    // a single-tile beam runs across the corridor
    if (a[0] === b[0] && a[1] === b[1]) horiz = MH.isWall(lv, a[0], a[1] - 1) && MH.isWall(lv, a[0], a[1] + 1);
    var p0 = tileC(G, a[0], a[1]), p1 = tileC(G, b[0], b[1]);
    if (horiz) { p0[0] -= G.ts * 0.5; p1[0] += G.ts * 0.5; } else { p0[1] -= G.ts * 0.5; p1[1] += G.ts * 0.5; }
    return [p0, p1];
  }

  function drawLasers(G, lit, t, now) {
    lv.lasers.forEach(function (l) {
      var e = laserEnds(G, l), on = MH.laserOn(l, t);
      if (lit) {
        if (on) {
          g.strokeStyle = 'rgba(255,40,40,.35)'; g.lineWidth = G.ts * 0.3;
          g.beginPath(); g.moveTo(e[0][0], e[0][1]); g.lineTo(e[1][0], e[1][1]); g.stroke();
          g.strokeStyle = '#ff4040'; g.lineWidth = 3 + Math.sin(now / 40);
          g.beginPath(); g.moveTo(e[0][0], e[0][1]); g.lineTo(e[1][0], e[1][1]); g.stroke();
        } else {
          g.setLineDash([4, 6]); g.strokeStyle = 'rgba(255,90,90,.35)'; g.lineWidth = 1.5;
          g.beginPath(); g.moveTo(e[0][0], e[0][1]); g.lineTo(e[1][0], e[1][1]); g.stroke();
          g.setLineDash([]);
        }
      }
      // emitters are bolted to the walls and stay visible in the dark
      g.fillStyle = lit ? '#c0c6d6' : '#3b4458';
      [e[0], e[1]].forEach(function (p) { g.fillRect(p[0] - 4, p[1] - 4, 8, 8); });
    });
  }

  function drawCameras(G, lit, t, now) {
    lv.cameras.forEach(function (c) {
      var p = tileC(G, c.x, c.y), ang = MH.cameraAngle(c, t) * Math.PI / 180;
      if (lit) {
        // spotted tiles
        g.fillStyle = 'rgba(255,60,60,.14)';
        for (var y = 0; y < lv.h; y++) for (var x = 0; x < lv.w; x++) {
          if (!lv.grid[y][x] && MH.cameraSees(lv, c, MH.cameraAngle(c, t), x, y)) g.fillRect(G.ox + x * G.ts + 1, G.oy + y * G.ts + 1, G.ts - 2, G.ts - 2);
        }
        var half = c.half * Math.PI / 180;
        g.fillStyle = 'rgba(255,80,80,.12)';
        g.beginPath(); g.moveTo(p[0], p[1]); g.arc(p[0], p[1], c.range * G.ts, ang - half, ang + half); g.closePath(); g.fill();
      }
      g.save(); g.translate(p[0], p[1]); g.rotate(ang);
      g.fillStyle = lit ? '#d6dbe6' : '#2c3447';
      g.fillRect(-G.ts * 0.15, -G.ts * 0.16, G.ts * 0.45, G.ts * 0.32);
      g.restore();
      var blink = Math.floor(now / 500) % 2 === 0;
      g.fillStyle = blink ? '#ff3030' : (lit ? '#7a1010' : '#2a0b0b');
      g.beginPath(); g.arc(p[0], p[1], G.ts * 0.07, 0, Math.PI * 2); g.fill();
    });
  }

  function drawGuardRoutes(G) {
    g.setLineDash([3, 6]); g.strokeStyle = 'rgba(140,180,255,.45)'; g.lineWidth = 2;
    lv.guards.forEach(function (gd) {
      g.beginPath();
      gd.route.forEach(function (r, i) { var c = tileC(G, r.x, r.y); if (i) g.lineTo(c[0], c[1]); else g.moveTo(c[0], c[1]); });
      if (gd.mode === 'loop') g.closePath();
      g.stroke();
    });
    g.setLineDash([]);
  }

  function drawGuards(G, lit, frac) {
    var gs = MH.guardStates(lv, world.t, world);
    gs.forEach(function (st, i) {
      var gd = lv.guards[i], ws = world.guards[i];
      // slide between tiles for the first two ticks after a step
      var k = Math.floor((ws.pc + gd.offset) / gd.tpt), n = gd.route.length;
      var prev = gd.route[((k - 1) % n + n) % n];
      var into = (((ws.pc + gd.offset) % gd.tpt) + gd.tpt) % gd.tpt;
      var f = (st.alert || world.caught) ? 1 : Math.min(1, (into + frac) / 2);
      var a = tileC(G, prev.x, prev.y), b = tileC(G, st.x, st.y);
      var cx = a[0] + (b[0] - a[0]) * f, cy = a[1] + (b[1] - a[1]) * f;
      if (lit) {
        g.fillStyle = st.alert ? 'rgba(255,120,60,.22)' : 'rgba(255,225,110,.3)';
        for (var y = 0; y < lv.h; y++) for (var x = 0; x < lv.w; x++) {
          if (!lv.grid[y][x] && (x !== st.x || y !== st.y) && MH.guardSees(lv, st.x, st.y, st.dir, gd.range, x, y)) g.fillRect(G.ox + x * G.ts + 1, G.oy + y * G.ts + 1, G.ts - 2, G.ts - 2);
        }
        var r = G.ts * 0.33;
        g.fillStyle = '#3c6fd6'; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#1b2d57'; g.lineWidth = 2; g.stroke();
        // cap brim shows facing
        var dx = MH.DX[st.dir], dy = MH.DY[st.dir];
        g.fillStyle = '#1b2d57';
        g.beginPath(); g.arc(cx + dx * r * 0.55, cy + dy * r * 0.55, r * 0.45, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#ffd45a';
        g.beginPath(); g.arc(cx - dy * r * 0.2 + dx * r * 0.2, cy + dx * r * 0.2 + dy * r * 0.2, r * 0.12, 0, Math.PI * 2); g.fill();
      }
      var m = marks.filter(function (mk) { return mk.index === i && mk.until > world.t; })[0];
      if (m) {
        g.fillStyle = '#ff8a3a'; g.font = 'bold ' + Math.round(G.ts * 0.6) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('!', cx, cy - G.ts * 0.6);
      }
    });
  }

  function drawPlayer(G, frac) {
    var p = world.player;
    var f = p.moveLen ? 1 - Math.max(0, p.moveLeft - frac) / p.moveLen : 1;
    if (p.moveLeft === 0) f = 1;
    var a = tileC(G, p.fromX, p.fromY), b = tileC(G, p.x, p.y);
    var cx = a[0] + (b[0] - a[0]) * f, cy = a[1] + (b[1] - a[1]) * f, r = G.ts * 0.3;
    if (!MH.lightsOn(world)) {
      var grad = g.createRadialGradient(cx, cy, 0, cx, cy, G.ts * 1.3);
      grad.addColorStop(0, 'rgba(120,140,190,.16)'); grad.addColorStop(1, 'rgba(120,140,190,0)');
      g.fillStyle = grad; g.beginPath(); g.arc(cx, cy, G.ts * 1.3, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = '#16181f'; g.strokeStyle = '#9aa6c2'; g.lineWidth = 2;
    g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill(); g.stroke();
    // mask with eyes looking where you go
    var dx = MH.DX[p.dir], dy = MH.DY[p.dir];
    g.fillStyle = '#e8ecf5';
    [-1, 1].forEach(function (s) {
      g.beginPath(); g.arc(cx + dx * r * 0.35 - dy * s * r * 0.32, cy + dy * r * 0.35 + dx * s * r * 0.32, r * 0.15, 0, Math.PI * 2); g.fill();
    });
    if (world.hasLoot) {
      g.fillStyle = '#ffcf3d';
      g.beginPath(); g.arc(cx - dx * r * 0.9, cy - dy * r * 0.9, r * 0.42, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#6b4a07'; g.font = 'bold ' + Math.round(r * 0.6) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('$', cx - dx * r * 0.9, cy - dy * r * 0.9 + 1);
    }
  }

  function drawCulprit(G) {
    var c = world.caught, p = tileC(G, world.player.x, world.player.y), from = null;
    if (c.kind === 'guard') { var st = MH.guardStates(lv, world.t, world)[c.index]; from = tileC(G, st.x, st.y); }
    if (c.kind === 'camera') { var cam = lv.cameras[c.index]; from = tileC(G, cam.x, cam.y); }
    var pulse = 0.5 + 0.5 * Math.sin(performance.now() / 90);
    g.strokeStyle = 'rgba(255,60,60,' + (0.5 + 0.5 * pulse) + ')'; g.lineWidth = 4;
    g.beginPath(); g.arc(p[0], p[1], G.ts * 0.55, 0, Math.PI * 2); g.stroke();
    if (from) { g.setLineDash([8, 6]); g.beginPath(); g.moveTo(from[0], from[1]); g.lineTo(p[0], p[1]); g.stroke(); g.setLineDash([]); }
  }

  function drawRipples(G, dt) {
    ripples = ripples.filter(function (rp) { return rp.life > 0; });
    ripples.forEach(function (rp) {
      rp.life -= dt * 1.6; rp.r += (rp.max - rp.r) * Math.min(1, dt * 6);
      var c = tileC(G, rp.x, rp.y);
      g.strokeStyle = 'rgba(' + rp.color + ',' + Math.max(0, rp.life * 0.7) + ')'; g.lineWidth = 2;
      g.beginPath(); g.arc(c[0], c[1], rp.r * G.ts, 0, Math.PI * 2); g.stroke();
    });
  }

  function drawMenuBackdrop(now) {
    // a slowly sweeping searchlight over a grid, behind the title
    g.fillStyle = '#070910'; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(80,100,150,.12)'; g.lineWidth = 1;
    for (var x = 0; x < W; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (var y = 0; y < H; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  }

  function render(now, dt, frac) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (!lv || !world) { drawMenuBackdrop(now); return; }
    var G = geom();
    var lit = MH.lightsOn(world);
    var sx = shake > 0 ? (Math.random() - 0.5) * 10 * shake : 0, sy = shake > 0 ? (Math.random() - 0.5) * 10 * shake : 0;
    g.fillStyle = '#04050a'; g.fillRect(0, 0, W, H);
    g.setTransform(1, 0, 0, 1, sx, sy);
    drawBoard(G, lit);
    var t = world.t;
    if (lit) {
      if (world.t < 0) drawGuardRoutes(G);
    }
    drawCameras(G, lit, t, now);
    drawLasers(G, lit, t, now);
    drawPedestals(G, lit, now);
    drawGems(G, lit, now);
    drawGuards(G, lit, frac);
    drawRipples(G, dt);
    drawPlayer(G, frac);
    if (world.caught) drawCulprit(G);
    g.setTransform(1, 0, 0, 1, 0, 0);
    // peek countdown bar
    if (world.t < 0) {
      var total = lv.peek / MH.TICK, left = (-world.t - frac) / total;
      g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(0, H - 8, W, 8);
      g.fillStyle = '#ffe48a'; g.fillRect(0, H - 8, W * Math.max(0, left), 8);
    }
    if (flashFx > 0) { g.fillStyle = 'rgba(255,255,255,' + flashFx * 0.6 + ')'; g.fillRect(0, 0, W, H); }
    if (darkFx > 0) { g.fillStyle = 'rgba(0,0,0,' + darkFx * 0.8 + ')'; g.fillRect(0, 0, W, H); }
    if (world.caught) { g.fillStyle = 'rgba(255,0,0,' + (0.08 + 0.06 * Math.sin(now / 120)) + ')'; g.fillRect(0, 0, W, H); }
  }

  // ------------------------------------------------------------ main loop

  function frame(now) {
    var dt = Math.min(0.1, (now - (last || now)) / 1000); last = now;
    if (mode === 'play' && world && !world.caught && !world.escaped) {
      acc += dt;
      while (acc >= MH.TICK) { acc -= MH.TICK; step(); }
    }
    shake = Math.max(0, shake - dt * 1.5);
    flashFx = Math.max(0, flashFx - dt * 3);
    darkFx = Math.max(0, darkFx - dt * 2);
    var frac = (world && !world.caught && !world.escaped) ? acc / MH.TICK : 0;
    render(now, dt, frac);
    requestAnimationFrame(frame);
  }

  // test hook (used by the headless smoke test)
  window.__mh = { get world() { return world; }, get level() { return lv; }, get mode() { return mode; }, step: step };

  toMenu();
  requestAnimationFrame(frame);
})();
