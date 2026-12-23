/* Hedgelight: screens, drawing, one-thumb controls and sound. Rules live in rules.js. */
(function () {
  'use strict';
  var KEY = 'hedgelight-v1';
  var $ = function (id) { return document.getElementById(id); };
  var cv = $('cv'), ctx = cv.getContext('2d');
  var save = load(), g = null, mode = 'daily', dayKey = HL.dateKey(new Date());
  var W = 0, H = 0, DPR = 1, S = 1, last = 0, acc = 0, running = false;
  var stick = null, keys = {}, effects = [], shake = 0, bannerT = 0, dewTick = 0;

  function load() {
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.daily) return s; } catch (e) { /* fresh start */ }
    return HL.newSave();
  }
  function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* private mode */ } }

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
    running = false; g = null; stick = null;
    dayKey = HL.dateKey(new Date());
    show('home', true); show('hud', false); show('pick', false); show('endCard', false); show('banner', false);
    var best = save.daily.scores[dayKey];
    $('dailySub').textContent = 'Night #' + HL.dailyNumber(dayKey) + (save.daily.done[dayKey] ? ' · reached dawn ✓' : '') + (best ? ' · best ' + best : '');
    var st = HL.shownStreak(save, dayKey);
    $('streakLine').textContent = st ? '🔥 ' + st + ' night' + (st > 1 ? 's' : '') + ' in a row' + (save.daily.done[dayKey] ? '' : ' · keep it going!') : 'Reach dawn to start a streak';
    $('freeSub').textContent = 'A fresh random night.' + (save.best ? ' Best ' + save.best + '.' : '');
    drawIdle();
  }
  function start(m) {
    mode = m;
    dayKey = HL.dateKey(new Date());
    g = HL.newRun(m === 'daily' ? HL.dailySeed(dayKey) : (Math.random() * 4294967295) >>> 0);
    effects = []; shake = 0; stick = null;
    show('home', false); show('endCard', false); show('pick', false); show('hud', true);
    banner(m === 'daily' ? 'Night #' + HL.dailyNumber(dayKey) + ' · slide to walk' : 'Slide to walk');
    running = true; last = performance.now(); acc = 0;
    hud();
    requestAnimationFrame(frame);
  }
  function banner(txt) { $('banner').textContent = txt; show('banner', true); bannerT = 2.2; }

  function hud() {
    $('clock').textContent = HL.clock(g.t) + ' / ' + HL.clock(HL.NIGHT);
    $('nightFill').style.width = (100 * g.t / HL.NIGHT) + '%';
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
      b.querySelector('.ic').textContent = o.icon;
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
      var nb = sc > save.best; save.best = Math.max(save.best, sc);
      txt = (nb ? 'New best! ' : 'Best ' + save.best + '. ') + g.kills + ' moths, level ' + g.level + '.';
      show('shareBox', false); show('shareBtn', false);
    }
    store();
    $('endTitle').textContent = g.won ? '🌅 Dawn!' : '🌑 The lantern went out';
    $('endScore').textContent = sc + ' pts';
    $('endText').textContent = txt;
    $('endCompare').textContent = '';
    if (mode === 'daily' && window.Leaderboard) Leaderboard.compare($('endCompare'), 'today');
    setTimeout(function () { show('endCard', true); }, g.won ? 900 : 600);
  }

  $('dailyBtn').addEventListener('click', function () { start('daily'); });
  $('freeBtn').addEventListener('click', function () { start('free'); });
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
  document.addEventListener('visibilitychange', function () { if (document.hidden) stick = null; last = performance.now(); });

  // ---------- loop ----------
  function frame(now) {
    if (!running) return;
    var dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (!g.offer && !document.hidden) {
      acc += dt;
      var inp = input();
      while (acc >= HL.DT && !g.over && !g.offer) { HL.step(g, inp); acc -= HL.DT; }
      if (g.offer) acc = 0;
    }
    handleFx();
    for (var i = effects.length - 1; i >= 0; i--) { effects[i].t += dt; if (effects[i].t > effects[i].life) effects.splice(i, 1); }
    shake = Math.max(0, shake - dt * 30);
    if (bannerT > 0 && (bannerT -= dt) <= 0) show('banner', false);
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
      else if (f.k === 'dawn') { tone(523, .8, 'sine', .07); tone(659, .9, 'sine', .06); tone(784, 1, 'sine', .06); }
      else if (f.k === 'down') { tone(220, .9, 'sawtooth', .06, 55); buzz(200); }
    });
    g.fx.length = 0;
  }

  // ---------- drawing ----------
  function hash(x, y) { var h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function mix(a, b, t) { return a.map(function (v, i) { return Math.round(v + (b[i] - v) * t); }); }
  function rgb(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (a === undefined ? 1 : a) + ')'; }

  function drawIdle() { // a calm backdrop behind the home screen
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.fillStyle = '#1b2a2a'; ctx.fillRect(0, 0, W, H);
  }

  function draw() {
    var dawn = Math.max(0, (g.t - (HL.NIGHT - 40)) / 40); // the sky warms over the last 40 s
    var ground = mix([27, 42, 40], [96, 128, 84], dawn);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.fillStyle = rgb(ground); ctx.fillRect(0, 0, W, H);
    var sx = (Math.random() - .5) * shake, sy = (Math.random() - .5) * shake;
    var cx = W / 2 - g.p.x * S + sx, cy = H / 2 - g.p.y * S + sy;
    ctx.setTransform(DPR * S, 0, 0, DPR * S, DPR * cx, DPR * cy);

    // grass tufts and flowers, fixed to the world so walking feels like walking
    var vw = W / S / 2 + 60, vh = H / S / 2 + 60, C = 70;
    for (var gx = Math.floor((g.p.x - vw) / C); gx <= Math.floor((g.p.x + vw) / C); gx++) {
      for (var gy = Math.floor((g.p.y - vh) / C); gy <= Math.floor((g.p.y + vh) / C); gy++) {
        var r = hash(gx, gy), x = gx * C + r * C, y = gy * C + hash(gy, gx) * C;
        if (r < .55) { ctx.strokeStyle = rgb(mix([52, 78, 66], [140, 170, 110], dawn)); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.lineTo(x - 6, y - 8); ctx.moveTo(x, y); ctx.lineTo(x, y - 10); ctx.moveTo(x + 4, y); ctx.lineTo(x + 7, y - 7); ctx.stroke(); }
        else if (r < .62) { ctx.fillStyle = r < .585 ? '#e9d8ff' : '#ffe6a3'; for (var k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(x + Math.cos(k * 1.26) * 3, y + Math.sin(k * 1.26) * 3, 2.2, 0, 7); ctx.fill(); } ctx.fillStyle = '#f2b84b'; ctx.beginPath(); ctx.arc(x, y, 1.8, 0, 7); ctx.fill(); }
        else if (r < .66) { ctx.fillStyle = rgb(mix([40, 58, 52], [120, 120, 100], dawn)); ctx.beginPath(); ctx.ellipse(x, y, 9, 6, 0, 0, 7); ctx.fill(); }
      }
    }

    var p = g.p, gr = HL.glowR(g);
    if (gr) { var gg = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, gr); gg.addColorStop(0, 'rgba(255,190,90,.38)'); gg.addColorStop(1, 'rgba(255,150,60,0)'); ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(p.x, p.y, gr, 0, 7); ctx.fill(); }

    g.drops.forEach(function (d) {
      if (d.kind === 'berry') { ctx.fillStyle = '#e8435a'; ctx.beginPath(); ctx.arc(d.x, d.y, 5.5, 0, 7); ctx.fill(); ctx.fillStyle = '#6fbf5a'; ctx.fillRect(d.x - 1, d.y - 8, 2, 4); return; }
      var s = d.v > 3 ? 1.5 : 1;
      ctx.fillStyle = '#9fe9ff'; ctx.beginPath(); ctx.moveTo(d.x, d.y - 6 * s); ctx.quadraticCurveTo(d.x + 4.5 * s, d.y, d.x, d.y + 3.5 * s); ctx.quadraticCurveTo(d.x - 4.5 * s, d.y, d.x, d.y - 6 * s); ctx.fill();
    });

    var tt = g.t;
    g.foes.forEach(function (f) { drawFoe(f, tt); });

    effects.forEach(function (e) {
      var k = e.t / e.life;
      if (e.k === 'pop') { ctx.fillStyle = 'rgba(230,220,255,' + (1 - k) * .7 + ')'; for (var i = 0; i < 5; i++) { var a = i * 1.26 + e.x; ctx.beginPath(); ctx.arc(e.x + Math.cos(a) * 14 * k, e.y + Math.sin(a) * 14 * k, 2.5 * (1 - k), 0, 7); ctx.fill(); } }
      else if (e.k === 'ember') { ctx.strokeStyle = 'rgba(255,130,50,' + (1 - k) + ')'; ctx.lineWidth = 10 * (1 - k) + 2; ctx.beginPath(); ctx.arc(e.x, e.y, e.r * (.3 + .7 * k), 0, 7); ctx.stroke(); }
    });

    g.shots.forEach(function (s) {
      ctx.strokeStyle = 'rgba(255,220,120,.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * .03, s.y - s.vy * .03); ctx.stroke();
      ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(s.x, s.y, 3.2, 0, 7); ctx.fill();
    });

    drawHedgehog(p);

    var fc = HL.flyCount(g);
    for (var q = 0; q < fc; q++) {
      var a = g.flyAngle + q * Math.PI * 2 / fc, fx = p.x + Math.cos(a) * 64, fy = p.y + Math.sin(a) * 64;
      var fl = ctx.createRadialGradient(fx, fy, 0, fx, fy, 12); fl.addColorStop(0, 'rgba(220,255,120,.8)'); fl.addColorStop(1, 'rgba(220,255,120,0)');
      ctx.fillStyle = fl; ctx.beginPath(); ctx.arc(fx, fy, 12, 0, 7); ctx.fill();
      ctx.fillStyle = '#f4ffb0'; ctx.beginPath(); ctx.arc(fx, fy, 3, 0, 7); ctx.fill();
    }

    // the night: dark everywhere except the lantern's pool of light
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    var night = 1 - dawn, lx = W / 2 + sx + p.face * 14 * S, ly = H / 2 + sy - 14 * S;
    var dk = ctx.createRadialGradient(lx, ly, 50 * S, lx, ly, 260 * S);
    dk.addColorStop(0, 'rgba(8,10,30,0)'); dk.addColorStop(1, 'rgba(8,10,30,' + (.72 * night) + ')');
    ctx.fillStyle = dk; ctx.fillRect(0, 0, W, H);
    if (dawn > 0) { ctx.fillStyle = 'rgba(255,170,120,' + dawn * .22 + ')'; ctx.fillRect(0, 0, W, H); }
    if (p.hp === 1 && Math.sin(g.t * 8) > 0) { ctx.strokeStyle = 'rgba(232,67,90,.45)'; ctx.lineWidth = 10; ctx.strokeRect(0, 0, W, H); }

    if (stick && !g.offer) { // the thumb stick
      ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(stick.ox, stick.oy, 46, 0, 7); ctx.stroke();
      var dx = stick.x - stick.ox, dy = stick.y - stick.oy, d = Math.sqrt(dx * dx + dy * dy), m = Math.min(d, 46) / (d || 1);
      ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.beginPath(); ctx.arc(stick.ox + dx * m, stick.oy + dy * m, 20, 0, 7); ctx.fill();
    }
  }

  function drawFoe(f, t) {
    var flash = f.hit > 0;
    if (f.type === 'moth' || f.type === 'boss') {
      var big = f.type === 'boss', R = f.r, flap = .55 + .45 * Math.abs(Math.sin(t * (big ? 5 : 14) + f.id));
      ctx.fillStyle = flash ? '#fff' : big ? '#5b4a7a' : '#8b80a8';
      ctx.beginPath(); ctx.ellipse(f.x - R * .55, f.y, R * .75, R * .95 * flap, -.4, 0, 7); ctx.ellipse(f.x + R * .55, f.y, R * .75, R * .95 * flap, .4, 0, 7); ctx.fill();
      if (big) { ctx.fillStyle = '#e8c86a'; ctx.beginPath(); ctx.arc(f.x - R * .6, f.y - R * .1, R * .22, 0, 7); ctx.arc(f.x + R * .6, f.y - R * .1, R * .22, 0, 7); ctx.fill(); ctx.fillStyle = '#2a1d3a'; ctx.beginPath(); ctx.arc(f.x - R * .6, f.y - R * .1, R * .1, 0, 7); ctx.arc(f.x + R * .6, f.y - R * .1, R * .1, 0, 7); ctx.fill(); }
      ctx.fillStyle = flash ? '#fff' : '#3a3150'; ctx.beginPath(); ctx.ellipse(f.x, f.y, R * .22, R * .7, 0, 0, 7); ctx.fill();
      if (big) { ctx.fillStyle = '#0008'; ctx.fillRect(f.x - 40, f.y - R - 14, 80, 6); ctx.fillStyle = '#e8435a'; ctx.fillRect(f.x - 40, f.y - R - 14, 80 * Math.max(0, f.hp / f.max), 6); }
    } else if (f.type === 'wisp') {
      var wg = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 2); wg.addColorStop(0, flash ? '#fff' : 'rgba(150,200,255,.9)'); wg.addColorStop(1, 'rgba(120,160,255,0)');
      ctx.fillStyle = wg; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * 2, 0, 7); ctx.fill();
    } else {
      ctx.fillStyle = flash ? '#fff' : '#26332b'; ctx.beginPath(); ctx.ellipse(f.x, f.y, f.r, f.r * .8, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#111a15'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(f.x, f.y - f.r * .8); ctx.lineTo(f.x, f.y + f.r * .8); ctx.stroke();
      ctx.fillStyle = 'rgba(160,220,190,.35)'; ctx.beginPath(); ctx.ellipse(f.x - f.r * .4, f.y - f.r * .3, f.r * .3, f.r * .18, -.5, 0, 7); ctx.fill();
    }
  }

  function drawHedgehog(p) {
    if (p.inv > 0 && Math.floor(p.inv * 12) % 2) return; // blink while safe
    var x = p.x, y = p.y, d = p.face, bob = Math.sin(g.t * 10) * (input() ? 1.2 : .3);
    ctx.save(); ctx.translate(x, y + bob); ctx.scale(d, 1);
    ctx.fillStyle = '#0004'; ctx.beginPath(); ctx.ellipse(0, 11, 14, 4, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#5a3d27'; // spines
    ctx.beginPath(); ctx.moveTo(-15, 6);
    for (var i = 0; i <= 8; i++) { var a = Math.PI + i * Math.PI / 8 * .95, rr = i % 2 ? 13 : 18; ctx.lineTo(Math.cos(a) * rr - 2, Math.sin(a) * rr + 4); }
    ctx.lineTo(10, 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d9b48a'; ctx.beginPath(); ctx.ellipse(7, 3, 8, 6.5, .2, 0, 7); ctx.fill(); // face
    ctx.fillStyle = '#2a1a10'; ctx.beginPath(); ctx.arc(14.5, 4.5, 1.8, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(8, 1, 1.3, 0, 7); ctx.fill();
    ctx.strokeStyle = '#6b4a2e'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(10, 6); ctx.lineTo(16, -12); ctx.stroke(); // lantern pole
    var lg = ctx.createRadialGradient(16, -10, 1, 16, -10, 18); lg.addColorStop(0, 'rgba(255,230,150,.95)'); lg.addColorStop(1, 'rgba(255,190,80,0)');
    ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(16, -10, 18, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffe9a8'; ctx.fillRect(13, -14, 6, 7); ctx.fillStyle = '#6b4a2e'; ctx.fillRect(12.5, -15, 7, 1.5);
    ctx.restore();
  }

  if (/[?&]debug/.test(location.search)) window.HLdebug = function () { return g; };
  home();
})();
