/* Hedgelight: screens, drawing, one-thumb controls and sound. Rules live in rules.js. */
(function () {
  'use strict';
  var KEY = 'hedgelight-v1';
  var $ = function (id) { return document.getElementById(id); };
  var cv = $('cv'), ctx = cv.getContext('2d');
  var save = load(), g = null, mode = 'daily', dayKey = HL.dateKey(new Date());
  var W = 0, H = 0, DPR = 1, S = 1, last = 0, acc = 0, running = false;
  var RUN_KEY = 'hedgelight.run'; // an endless run that was left halfway
  var waiting = false;       // the night stands still until the first touch or key
  var stick = null, keys = {}, effects = [], shake = 0, bannerT = 0, dewTick = 0;

  function load() {
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.daily) return s; } catch (e) { /* fresh start */ }
    return HL.newSave();
  }
  function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* private mode */ } }

  function short(k, v) { return typeof v === 'number' ? Math.round(v * 100) / 100 : v; } // two decimals: a third of the size
  function keepRun() {
    if (!g || g.over || !g.endless) return;
    try { localStorage.setItem(RUN_KEY, JSON.stringify(g, short)); } catch (e) { /* full or private */ }
  }
  function dropRun() { try { localStorage.removeItem(RUN_KEY); } catch (e) { /* ignore */ } }
  function keptRun() {
    try { var r = JSON.parse(localStorage.getItem(RUN_KEY)); return r && r.endless && r.p && r.foes ? r : null; } catch (e) { return null; }
  }

  // ---------- sound (tiny Web Audio blips) ----------
  var ac = null;
  function tone(f, dur, type, vol, slide) {
    if (!save.sound) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      var o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime;
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
      v.gain.setValueAtTime(vol || 0.08, t); v.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(v); v.connect(ac.destination); o.start(t); o.stop(t + dur);
    } catch (e) { /* no audio */ }
  }
  function buzz(ms) { if (navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { /* ignore */ } }

  // ---------- layout ----------
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    S = Math.min(W, H) / 310; // about 310 world units across the short side
  }
  window.addEventListener('resize', resize);
  resize();

  // ---------- input: a floating thumb stick, plus keys on desktop ----------
  function pt(e) { return { x: e.clientX, y: e.clientY }; }
  cv.addEventListener('pointerdown', function (e) {
    if (!g || g.over || g.offer) return;
    waiting = false;
    var p = pt(e); stick = { id: e.pointerId, ox: p.x, oy: p.y, x: p.x, y: p.y };
    if (ac && ac.state === 'suspended') ac.resume();
  });
  window.addEventListener('pointermove', function (e) {
    if (!stick || e.pointerId !== stick.id) return;
    var p = pt(e), R = 46, dx = p.x - stick.ox, dy = p.y - stick.oy, d = Math.sqrt(dx * dx + dy * dy);
    if (d > R * 1.6) { stick.ox = p.x - dx / d * R * 1.6; stick.oy = p.y - dy / d * R * 1.6; } // the stick follows a long drag
    stick.x = p.x; stick.y = p.y;
  });
  function lift(e) { if (stick && e.pointerId === stick.id) stick = null; }
  window.addEventListener('pointerup', lift);
  window.addEventListener('pointercancel', lift);
  window.addEventListener('keydown', function (e) { keys[e.key.toLowerCase()] = true; });
  window.addEventListener('keyup', function (e) { keys[e.key.toLowerCase()] = false; });
  function input() {
    var x = (keys.arrowright || keys.d ? 1 : 0) - (keys.arrowleft || keys.a ? 1 : 0);
    var y = (keys.arrowdown || keys.s ? 1 : 0) - (keys.arrowup || keys.w ? 1 : 0);
    if (x || y) return { x: x, y: y };
    if (!stick) return null;
    var dx = stick.x - stick.ox, dy = stick.y - stick.oy, d = Math.sqrt(dx * dx + dy * dy);
    if (d < 6) return null;
    var m = Math.min(1, d / 46);
    return { x: dx / d * m, y: dy / d * m };
  }

  // ---------- screens ----------
  function show(id, on) { $(id).classList.toggle('hidden', !on); }
  function home() {
    keepRun();
    running = false; g = null; stick = null;
    dayKey = HL.dateKey(new Date());
    show('home', true); show('hud', false); show('pick', false); show('endCard', false); show('banner', false);
    var best = save.daily.scores[dayKey];
    $('dailySub').textContent = 'Night ' + HL.dateLabel(dayKey) + (save.daily.done[dayKey] ? ' · reached dawn ✓' : '') + (best ? ' · best ' + best : '');
    var st = HL.shownStreak(save, dayKey);
    $('streakLine').textContent = st ? '🔥 ' + st + ' night' + (st > 1 ? 's' : '') + ' in a row' + (save.daily.done[dayKey] ? '' : ' · keep it going!') : 'Reach dawn to start a streak';
    var kept = keptRun();
    show('goOnBtn', !!kept);
    if (kept) $('goOnSub').textContent = place(kept) + ' · ' + HL.score(kept) + ' pts';
    $('freeSub').textContent = save.best ? 'Best ' + save.best : 'How long can you last?';
    cv.style.visibility = 'hidden';                     // the wood from art.js shows
  }
  function place(r) { return 'Night ' + (r.nights + 1) + ' · ' + HL.clock(r.t); }
  function start(m) {
    if (m === 'free') { // a run left halfway still counts when a new one takes its place
      var old = keptRun();
      if (old) { if (window.Leaderboard && Leaderboard.season) Leaderboard.season({ score: HL.score(old) }); save.best = Math.max(save.best, HL.score(old)); save.runs++; store(); dropRun(); }
    }
    mode = m;
    dayKey = HL.dateKey(new Date());
    play(m === 'daily' ? HL.newRun(HL.dailySeed(dayKey)) : HL.newRun((Math.random() * 4294967295) >>> 0, true),
      m === 'daily' ? 'Night ' + HL.dateLabel(dayKey) + ' · slide to walk' : 'Slide to walk');
  }
  // Continue a run that was left halfway.
  function resume() {
    var r = keptRun();
    if (!r) return home();
    mode = 'free'; dropRun();
    play(r, place(r) + ' · slide to walk');
  }
  // The daily night is won and counted; this goes on from there as an endless run.
  function goOn() {
    HL.goOn(g); g.fx.length = 0; mode = 'free'; // that dawn is already counted
    play(g, 'Night ' + (g.nights + 1) + ' · slide to walk');
  }
  function play(run, words) {
    g = run; waiting = true;
    effects = []; shake = 0; stick = null;
    cv.style.visibility = '';
    show('home', false); show('endCard', false); show('pick', false); show('hud', true);
    banner(words);
    running = true; last = performance.now(); acc = 0;
    hud();
    requestAnimationFrame(frame);
  }
  function banner(txt) { $('banner').textContent = txt; show('banner', true); bannerT = 2.2; }

  function hud() {
    $('clock').textContent = g.endless ? place(g) : HL.clock(g.t) + ' / ' + HL.clock(HL.NIGHT);
    $('nightFill').style.width = (100 * HL.nightT(g) / HL.NIGHT) + '%';
    $('xpFill').style.width = (100 * g.xp / g.xpNext) + '%';
    var h = '';
    if (g.p.maxHp > 5) h = '❤️ ' + g.p.hp + '/' + g.p.maxHp;
    else for (var i = 0; i < g.p.maxHp; i++) h += i < g.p.hp ? '❤️' : '🖤';
    $('hearts').textContent = h;
  }

  function openPick() {
    $('pickLv').textContent = g.level;
    var box = $('choices'); box.innerHTML = '';
    g.offer.forEach(function (k, i) {
      var o = HL.offerText(g, k), b = document.createElement('button');
      b.className = 'choice';
      b.innerHTML = '<span class="ic"></span><span><b></b><small></small></span>';
      b.querySelector('.ic').appendChild(Art.icon(o.icon));
      b.querySelector('b').textContent = o.name;
      if (o.isNew) { var n = document.createElement('span'); n.className = 'new'; n.textContent = 'NEW'; b.querySelector('b').appendChild(n); }
      else if (o.level) b.querySelector('b').textContent += ' ' + o.level;
      b.querySelector('small').textContent = o.desc;
      b.addEventListener('click', function () {
        HL.choose(g, i); tone(660, .12, 'triangle', .07, 990);
        if (g.offer) openPick(); else { show('pick', false); last = performance.now(); }
      });
      box.appendChild(b);
    });
    show('pick', true); stick = null;
  }

  function finish() {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    running = false; stick = null;
    var sc = HL.score(g), txt = '', streak = 0;
    save.runs++;
    if (g.won) save.dawns++;
    if (mode === 'daily') {
      var r = HL.finishDaily(save, dayKey, g.won, sc);
      streak = HL.shownStreak(save, dayKey);
      txt = g.won ? (r.newlyDone ? '🔥 Streak: ' + streak + (streak > 1 ? ' nights' : ' night') + '. Same time tomorrow?' : 'Already reached dawn today. Best ' + save.daily.scores[dayKey] + '.')
        : 'The gloom got you at ' + HL.clock(g.t) + '. Retries are free, the night is the same.';
      $('shareBox').textContent = HL.shareText(dayKey, g, streak);
      show('shareBox', true); show('shareBtn', true);
    } else {
      if (window.Leaderboard && Leaderboard.season) Leaderboard.season({ score: sc });
      var nb = sc > save.best; save.best = Math.max(save.best, sc);
      dropRun();
      txt = (nb ? 'New best! ' : 'Best ' + save.best + '. ') + 'You lasted ' + HL.clock(g.t) + (g.nights ? ' and saw ' + g.nights + (g.nights > 1 ? ' dawns' : ' dawn') : '') + '. ' + g.kills + ' moths, level ' + g.level + '.';
      show('shareBox', false); show('shareBtn', false);
    }
    store();
    show('onBtn', mode === 'daily' && g.won);
    $('endTitle').textContent = g.won ? '🌅 Dawn!' : '🌑 The lantern went out';
    $('endScore').textContent = sc + ' pts';
    $('endText').textContent = txt;
    $('endCompare').textContent = '';
    if (mode === 'daily' && window.Leaderboard) Leaderboard.compare($('endCompare'), 'today');
    setTimeout(function () { show('endCard', true); }, g.won ? 900 : 600);
  }

  $('dailyBtn').addEventListener('click', function () { start('daily'); });
  $('freeBtn').addEventListener('click', function () { start('free'); });
  $('goOnBtn').addEventListener('click', resume);
  $('onBtn').addEventListener('click', goOn);
  $('againBtn').addEventListener('click', function () { start(mode); });
  $('endHomeBtn').addEventListener('click', home);
  $('homeBtn').addEventListener('click', home);
  $('soundBtn').addEventListener('click', function () { save.sound = !save.sound; store(); $('soundBtn').classList.toggle('off', !save.sound); });
  $('soundBtn').classList.toggle('off', !save.sound);
  $('shareBtn').addEventListener('click', function () {
    var t = $('shareBox').textContent;
    if (navigator.share) navigator.share({ text: t }).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { $('shareBtn').textContent = 'Copied!'; });
  });
  document.addEventListener('visibilitychange', function () { 
    last = performance.now();
    if (document.hidden) { stick = null; keepRun(); if (running) waiting = true; }
    else if (running && g && g.endless && !g.over) dropRun(); // still here, so the kept copy is not needed
  });
  window.addEventListener('pagehide', keepRun);

  // ---------- loop ----------
  function frame(now) {
    if (!running) return;
    var dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (!g.offer && !document.hidden) {
      var inp = input();
      if (inp) waiting = false;
      acc = waiting ? 0 : acc + dt;
      while (acc >= HL.DT && !g.over && !g.offer) { HL.step(g, inp); acc -= HL.DT; }
      if (g.offer) acc = 0;
    }
    handleFx();
    for (var i = effects.length - 1; i >= 0; i--) { effects[i].t += dt; if (effects[i].t > effects[i].life) effects.splice(i, 1); }
    shake = Math.max(0, shake - dt * 30);
    if (!waiting && bannerT > 0 && (bannerT -= dt) <= 0) show('banner', false);
    draw();
    hud();
    if (g.offer && $('pick').classList.contains('hidden')) { tone(523, .1, 'triangle', .07); tone(784, .25, 'triangle', .06); openPick(); }
    if (g.over) { draw(); finish(); return; }
    requestAnimationFrame(frame);
  }
  function handleFx() {
    g.fx.forEach(function (f) {
      if (f.k === 'pop') { effects.push({ k: 'pop', x: f.x, y: f.y, t: 0, life: .35, type: f.type }); if (Math.random() < .3) tone(300 + Math.random() * 200, .05, 'square', .02); }
      else if (f.k === 'ember') { effects.push({ k: 'ember', x: f.x, y: f.y, r: f.r, t: 0, life: .4 }); tone(140, .25, 'sawtooth', .05, 60); }
      else if (f.k === 'dew') { if (performance.now() - dewTick > 60) { dewTick = performance.now(); tone(1200 + Math.random() * 300, .05, 'sine', .03); } }
      else if (f.k === 'berry') { tone(880, .2, 'triangle', .07, 1320); banner('🍓 +1 heart'); }
      else if (f.k === 'ouch') { shake = 8; buzz(60); tone(110, .2, 'square', .08, 70); }
      else if (f.k === 'bossIn') { banner('🦋 The Great Gloom Moth is here!'); tone(90, .8, 'sawtooth', .07, 55); buzz([40, 60, 40]); }
      else if (f.k === 'boss') { effects.push({ k: 'ember', x: f.x, y: f.y, r: 140, t: 0, life: .7 }); banner('The big moth is gone!'); tone(392, .5, 'triangle', .08, 784); }
      else if (f.k === 'morning') { save.dawns++; store(); banner('🌅 Dawn! Night ' + (g.nights + 1) + ' is coming'); buzz(40); tone(523, .8, 'sine', .07); tone(659, .9, 'sine', .06); tone(784, 1, 'sine', .06); }
      else if (f.k === 'dawn') { tone(523, .8, 'sine', .07); tone(659, .9, 'sine', .06); tone(784, 1, 'sine', .06); }
      else if (f.k === 'down') { tone(220, .9, 'sawtooth', .06, 55); buzz(200); }
    });
    g.fx.length = 0;
  }

  // ---------- drawing ----------
  function draw() {
    var dawn = Math.max(0, (HL.nightT(g) - (HL.NIGHT - 40)) / 40); // the sky warms over the last 40 s
    if (g.nights) dawn = Math.max(dawn, 1 - HL.nightT(g) / HL.MORNING); // endless: and it gets dark again after dawn
    var rock = VBSettings.calm() ? 0 : shake, sx = (Math.random() - .5) * rock, sy = (Math.random() - .5) * rock;
    var cx = W / 2 - g.p.x * S + sx, cy = H / 2 - g.p.y * S + sy;
    ctx.setTransform(DPR * S, 0, 0, DPR * S, DPR * cx, DPR * cy);

    // the meadow is fixed to the world, so walking feels like walking
    Art.field(ctx, g.p.x, g.p.y, W / S / 2 + 20, H / S / 2 + 20, dawn);

    var p = g.p, gr = HL.glowR(g);
    if (gr) { var gg = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, gr); gg.addColorStop(0, 'rgba(255,190,90,.38)'); gg.addColorStop(1, 'rgba(255,150,60,0)'); ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(p.x, p.y, gr, 0, 7); ctx.fill(); }

    g.drops.forEach(function (d) {
      if (d.kind === 'berry') Art.berry(ctx, d.x, d.y); else Art.dew(ctx, d.x, d.y, d.v > 3, g.t);
    });

    g.foes.forEach(function (f) {
      Art.foe(ctx, f, g.t);
      if (f.type === 'boss') { Scenery.box(ctx, f.x - 42, f.y - f.r * 1.5 - 12, 84, 10, 5, 'rgba(20,16,56,.75)'); Scenery.box(ctx, f.x - 40, f.y - f.r * 1.5 - 10, 80 * Math.max(0.05, f.hp / f.max), 6, 3, '#ff5a6e'); }
    });

    effects.forEach(function (e) {
      var k = e.t / e.life;
      if (e.k === 'pop') { ctx.fillStyle = 'rgba(230,220,255,' + (1 - k) * .7 + ')'; for (var i = 0; i < 5; i++) { var a = i * 1.26 + e.x; ctx.beginPath(); ctx.arc(e.x + Math.cos(a) * 14 * k, e.y + Math.sin(a) * 14 * k, 2.5 * (1 - k), 0, 7); ctx.fill(); } }
      else if (e.k === 'ember') { ctx.strokeStyle = 'rgba(255,130,50,' + (1 - k) + ')'; ctx.lineWidth = 10 * (1 - k) + 2; ctx.beginPath(); ctx.arc(e.x, e.y, e.r * (.3 + .7 * k), 0, 7); ctx.stroke(); }
    });

    g.shots.forEach(function (s) { Art.spark(ctx, s.x, s.y, Math.atan2(s.vy, s.vx)); });
    if (!(p.inv > 0 && Math.floor(p.inv * 12) % 2)) Art.hog(ctx, p.x, p.y, p.face, !!input(), g.t); // blinks while safe
    var fc = HL.flyCount(g);
    for (var q = 0; q < fc; q++) { var a = g.flyAngle + q * Math.PI * 2 / fc; Art.fly(ctx, p.x + Math.cos(a) * 64, p.y + Math.sin(a) * 64, g.t); }

    // the night: dark everywhere except the lantern's pool of light
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    var night = 1 - dawn, lx = W / 2 + sx + p.face * 25 * S, ly = H / 2 + sy - 9 * S;
    var warm = ctx.createRadialGradient(lx, ly, 0, lx, ly, 130 * S);
    warm.addColorStop(0, 'rgba(255,205,110,' + .34 * night + ')'); warm.addColorStop(1, 'rgba(255,170,70,0)');
    ctx.fillStyle = warm; ctx.fillRect(0, 0, W, H);
    var dk = ctx.createRadialGradient(lx, ly, 50 * S, lx, ly, 260 * S);
    dk.addColorStop(0, 'rgba(12,10,56,0)'); dk.addColorStop(1, 'rgba(12,10,56,' + (.66 * night) + ')');
    ctx.fillStyle = dk; ctx.fillRect(0, 0, W, H);
    if (dawn > 0) { ctx.fillStyle = 'rgba(255,170,120,' + dawn * .22 + ')'; ctx.fillRect(0, 0, W, H); }
    if (p.hp === 1 && Math.sin(g.t * 8) > 0) { ctx.strokeStyle = 'rgba(232,67,90,.45)'; ctx.lineWidth = 10; ctx.strokeRect(0, 0, W, H); }

    if (stick && !g.offer) { // the thumb stick
      ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(stick.ox, stick.oy, 46, 0, 7); ctx.stroke();
      var dx = stick.x - stick.ox, dy = stick.y - stick.oy, d = Math.sqrt(dx * dx + dy * dy), m = Math.min(d, 46) / (d || 1);
      ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.beginPath(); ctx.arc(stick.ox + dx * m, stick.oy + dy * m, 20, 0, 7); ctx.fill();
    }
  }

  if (/[?&]debug/.test(location.search)) window.HLdebug = function () { return g; };
  home();
  // For squad battles (shared/battle.js): the score right now, null when no round is going on.
  window.RoundNow = function () { return g && running && mode === 'free' ? HL.score(g) : null; };
})();
