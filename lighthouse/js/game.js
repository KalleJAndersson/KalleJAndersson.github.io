/* Lamplight Point: drawing, input, screens and saving. The rules live in rules.js. */
(function () {
  'use strict';
  var LP = window.LP, AU = window.LPAudio;
  var W = LP.W, H = LP.H, L = LP.LIGHT;
  var SAVE_KEY = 'lamplight-point-v1';

  /* ---------- words ---------- */
  var STR = {
    en: {
      tag: 'Keep the lamp lit. Bring them home.', play: 'Start keeping watch', cont: 'Continue: night {n}', newGame: 'Start over',
      how: 'Ships are crossing a stormy sound full of rocks. Aim the lighthouse beam with the mouse: a ship in the light finds its bearings and its lookout sees the rocks around it. Ships left in the dark start to wander. Hold the mouse button or Space to focus the beam, right-click or F for the foghorn.',
      lang: 'Svenska', light: 'Light the lamp', oil: 'Lamp oil', horn: 'Foghorn', focusBtn: 'Focus', hornBtn: 'Foghorn',
      paused: 'Paused', resume: 'Resume', quit: 'To the title',
      keys: 'Mouse or A/D: turn the lens · Hold click or Space: focus · Right-click or F: foghorn · P: pause · M: sound',
      night: 'Night {n}', ships: 'Home {s} · Lost {w} · At sea {a} · Waiting {q}',
      shop: 'The keeper\'s workshop', coins: '{c} coins', buy: 'Buy · {c}', maxed: 'Done', retry: 'Try the night again', replay: 'Play the night again',
      next: 'Next night', winter: 'Into the winter storms',
      logPass: 'Dawn. {s} of {t} ships came home safely{r}. The harbour paid {c} coins{b}.',
      logFail: 'A hard night. Only {s} of {t} ships came home{r}. At least half must make it before the harbour master trusts the light again.',
      logRescue: ', and the lifeboat picked up {n} crew{p}', logBonus: ' (including a 6 coin bonus for a perfect night)',
      finale: 'The storm season is over. The village rings every bell in the harbour for its keeper. The winter storms are still out there, if you want to keep watch.',
      notesShips: '{n} ships expected tonight.', notesTwo: 'Two harbours now: each ship heads for its own (west or east).',
      notesFog: 'Fog banks drift in: they swallow the beam, and ships inside lose their way faster. Use the foghorn.',
      notesWind: 'Strong onshore wind: ships that lose their bearings drift towards the rocks and the shore.',
      notesFirst: 'Move the mouse to turn the lens. Ships in the beam see the rocks near them and steer around them.',
      notesEndless: 'The winter storms never end. How long can you keep the lamp lit?',
      tipAim: 'Move the mouse to turn the lens. A lit ship\'s lookout spots the rocks around it.',
      tipDanger: 'A red ! means a ship is heading for a rock it has not seen. Light it up, quick!',
      tipDark: 'Ships in the dark slowly lose their bearings (the ring around them). Sweep back to them.',
      tipRaft: 'Survivors! Hold the light on them so the lifeboat can find them.',
      tipFocus: 'Hold the mouse button (or Space) to focus: a narrow, longer beam that burns oil fast.',
      tipHorn: 'Right-click or F sounds the foghorn: every nearby ship steadies, even in fog.',
      // touch screens (used instead of the keys above on a phone, see t())
      notesFirstTouch: 'Drag your finger on the sea to turn the lens. Ships in the beam see the rocks near them and steer around them.',
      tipAimTouch: 'Drag your finger on the sea to turn the lens. A lit ship\'s lookout spots the rocks around it.',
      tipFocusTouch: 'Tap Focus for a narrow, longer beam that burns oil fast. Tap it again to widen the beam.',
      tipHornTouch: 'Tap Foghorn: every nearby ship steadies, even in fog.',
      tipEmpty: 'The oil is gone. The lamp only glows dimly now. A bigger tank helps next night.',
      home: 'Home! +{c}', rescued: 'Rescued +2', lost: '?', paid: 'coins'
    },
    sv: {
      tag: 'Håll lampan tänd. Få hem dem.', play: 'Börja hålla vakt', cont: 'Fortsätt: natt {n}', newGame: 'Börja om',
      how: 'Skepp korsar ett stormigt sund fullt av skär. Sikta fyrens stråle med musen: ett skepp i ljuset hittar rätt och utkiken ser skären runt omkring. Skepp i mörkret börjar irra. Håll in musknappen eller mellanslag för att fokusera strålen, högerklick eller F för mistluren.',
      lang: 'English', light: 'Tänd fyren', oil: 'Lampolja', horn: 'Mistlur', focusBtn: 'Fokus', hornBtn: 'Mistlur',
      paused: 'Paus', resume: 'Fortsätt', quit: 'Till start',
      keys: 'Mus eller A/D: vrid linsen · Håll klick eller mellanslag: fokus · Högerklick eller F: mistlur · P: paus · M: ljud',
      night: 'Natt {n}', ships: 'Hemma {s} · Förlist {w} · Till sjöss {a} · Väntar {q}',
      shop: 'Fyrvaktarens verkstad', coins: '{c} mynt', buy: 'Köp · {c}', maxed: 'Klar', retry: 'Försök natten igen', replay: 'Spela natten igen',
      next: 'Nästa natt', winter: 'Ut i vinterstormarna',
      logPass: 'Gryning. {s} av {t} skepp kom hem{r}. Hamnen betalade {c} mynt{b}.',
      logFail: 'En tung natt. Bara {s} av {t} skepp kom hem{r}. Minst hälften måste klara sig innan hamnkaptenen litar på fyren igen.',
      logRescue: ', och livbåten räddade {n} besättning{p}', logBonus: ' (varav 6 i bonus för en perfekt natt)',
      finale: 'Stormsäsongen är över. Byn ringer i alla hamnens klockor för sin fyrvaktare. Vinterstormarna väntar fortfarande där ute, om du vill fortsätta hålla vakt.',
      notesShips: '{n} skepp väntas i natt.', notesTwo: 'Nu finns två hamnar: varje skepp ska till sin (väster eller öster).',
      notesFog: 'Dimbankar driver in: de sväljer strålen, och skepp i dimman tappar kursen fortare. Använd mistluren.',
      notesWind: 'Hård pålandsvind: skepp som tappar kursen driver mot skären och stranden.',
      notesFirst: 'Rör musen för att vrida linsen. Skepp i strålen ser skären nära dem och styr runt.',
      notesEndless: 'Vinterstormarna tar aldrig slut. Hur länge kan du hålla lampan tänd?',
      tipAim: 'Rör musen för att vrida linsen. Utkiken på ett upplyst skepp ser skären runt det.',
      tipDanger: 'Ett rött ! betyder att ett skepp styr mot ett skär det inte sett. Lys på det, snabbt!',
      tipDark: 'Skepp i mörkret tappar sakta kursen (ringen runt dem). Svep tillbaka till dem.',
      tipRaft: 'Överlevande! Håll ljuset på dem så att livbåten hittar dem.',
      tipFocus: 'Håll in musknappen (eller mellanslag) för att fokusera: en smal, längre stråle som drar mycket olja.',
      tipHorn: 'Högerklick eller F blåser i mistluren: alla skepp i närheten lugnar sig, även i dimma.',
      notesFirstTouch: 'Dra med fingret över havet för att vrida linsen. Skepp i strålen ser skären nära dem och styr runt.',
      tipAimTouch: 'Dra med fingret över havet för att vrida linsen. Utkiken på ett upplyst skepp ser skären runt det.',
      tipFocusTouch: 'Tryck på Fokus för en smal, längre stråle som drar mycket olja. Tryck igen för bred stråle.',
      tipHornTouch: 'Tryck på Mistlur: alla skepp i närheten lugnar sig, även i dimma.',
      tipEmpty: 'Oljan är slut. Lampan lyser bara svagt nu. En större tank hjälper nästa natt.',
      home: 'Hemma! +{c}', rescued: 'Räddade +2', lost: '?', paid: 'mynt'
    }
  };

  var save = { lang: 'en', muted: false, night: 0, coins: 0, ups: {}, best: {}, tips: {} };
  try { var raw = localStorage.getItem(SAVE_KEY); if (raw) save = Object.assign(save, JSON.parse(raw)); } catch (e) { /* storage blocked */ }
  function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ } }
  function t(k, vars) {
    var s = STR[save.lang][k];
    var touch = (window.PHONE && PHONE.is) || document.body.classList.contains('touch');
    if (touch && STR[save.lang][k + 'Touch']) s = STR[save.lang][k + 'Touch'];
    if (vars) for (var v in vars) s = s.split('{' + v + '}').join(vars[v]);
    return s;
  }
  function $(id) { return document.getElementById(id); }

  /* ---------- stage ---------- */
  var stage = $('stage'), cv = $('view'), ctx = cv.getContext('2d');
  var dark = document.createElement('canvas'); dark.width = W; dark.height = H;
  var dctx = dark.getContext('2d');
  function fit() {
    // on a phone held sideways the stage gets wider than the 960 px sound (see phone.js)
    var SW = window.PHONE ? PHONE.wideWidth(W, H) : W;
    stage.style.width = SW + 'px';
    var s = Math.min(window.innerWidth / SW, window.innerHeight / H);
    stage.style.transform = 'translate(-50%, -50%) scale(' + s + ')';
  }
  window.addEventListener('resize', fit); fit();

  /* ---------- static scenery ---------- */
  var land = document.createElement('canvas'); land.width = W; land.height = H;
  (function paintLand() {
    var g = land.getContext('2d'), x;
    g.beginPath(); g.moveTo(0, H);
    for (x = 0; x <= W; x += 4) g.lineTo(x, LP.coastY(x));
    g.lineTo(W, H); g.closePath();
    var grad = g.createLinearGradient(0, 470, 0, H);
    grad.addColorStop(0, '#3b4a3a'); grad.addColorStop(1, '#1f2a22');
    g.fillStyle = grad; g.fill();
    // a rocky shoreline
    g.strokeStyle = '#6d6a5e'; g.lineWidth = 5; g.beginPath();
    for (x = 0; x <= W; x += 4) { var y = LP.coastY(x) + 2; if (x === 0) g.moveTo(x, y); else g.lineTo(x, y); }
    g.stroke();
    // little piers and houses at each harbour
    LP.HARBOURS.forEach(function (h, i) {
      var cy = LP.coastY(h.x);
      g.fillStyle = '#5b4632';
      g.fillRect(h.x - LP.COVE_HALF - 6, cy - 22, 10, 26);
      g.fillRect(h.x + LP.COVE_HALF - 4, cy - 22, 10, 26);
      for (var k = 0; k < 4; k++) {
        var side = k < 2 ? -1 : 1, hx = h.x + side * (LP.COVE_HALF + 22 + (k % 2) * 30), hy = LP.coastY(hx) + 18 + (k % 2) * 8;
        g.fillStyle = ['#6c4e3a', '#7c5c45', '#5d4a3f', '#6f5a4a'][(k + i) % 4];
        g.fillRect(hx - 11, hy - 8, 22, 16);
        g.fillStyle = '#8d3b2e';
        g.beginPath(); g.moveTo(hx - 14, hy - 8); g.lineTo(hx, hy - 19); g.lineTo(hx + 14, hy - 8); g.closePath(); g.fill();
      }
    });
  })();
  var windows = [];
  LP.HARBOURS.forEach(function (h) {
    for (var k = 0; k < 4; k++) {
      var side = k < 2 ? -1 : 1, hx = h.x + side * (LP.COVE_HALF + 22 + (k % 2) * 30), hy = LP.coastY(hx) + 18 + (k % 2) * 8;
      windows.push({ x: hx - 4, y: hy - 2, p: Math.random() * 6 });
    }
  });

  var waves = [];
  for (var i = 0; i < 140; i++) waves.push({ x: Math.random() * W, y: Math.random() * 560, l: 8 + Math.random() * 16, p: Math.random() * 6 });
  var rain = [];
  for (i = 0; i < 170; i++) rain.push({ x: Math.random() * W, y: Math.random() * H, s: 0.7 + Math.random() * 0.6 });

  /* ---------- game state ---------- */
  var mode = 'title', night = null, demo = null, nightIndex = 0;
  var input = { aim: null, turn: 0, focus: false, horn: false, mouseFocus: false, keyFocus: false, touchFocus: false };
  var mouse = { x: L.x, y: 200, seen: false };
  var floaters = [], parts = [], shake = 0, warnCooldown = 0, tipTimer = 0;

  function newDemo() {
    demo = LP.createNight(5, { lens: 1 }, (Math.random() * 1e9) | 0);
    demo.demoAim = -Math.PI / 2; demo.demoThink = 0;
    for (var k = 0; k < 40 * 30; k++) { LP.step(demo, 1 / 30, demoInput(demo, 1 / 30)); demo.events.length = 0; }
  }
  function demoInput(s, dt) {
    s.demoThink -= dt;
    if (s.demoThink <= 0) {
      s.demoThink = 0.6;
      var best = null, bs = -1;
      s.ships.forEach(function (sh) { var sc = (1 - sh.bearings) + (sh.danger ? 1 : 0); if (sh.y > 0 && sc > bs) { bs = sc; best = sh; } });
      s.rafts.forEach(function (r) { if (2 > bs) { bs = 2; best = r; } });
      if (best) s.demoAim = Math.atan2(best.y - L.y, best.x - L.x);
    }
    return { aim: s.demoAim };
  }

  // Daily storm: one seeded night with a fixed kit, the same for everyone.
  var dailyKey = null, dailySeed = 0, DAILY_UPS = { lens: 1, tank: 1, gears: 1 };
  function startDaily(seed, key) {
    dailyKey = key; dailySeed = seed;
    AU.unlock(); AU.sfx.click();
    startNight(2 + seed % 5);
  }
  function startNight(n) {
    nightIndex = n;
    night = dailyKey ? LP.createNight(n, DAILY_UPS, dailySeed) : LP.createNight(n, save.ups, ((Date.now() / 1000) | 0) + n * 101);
    floaters = []; parts = [];
    input.aim = null; input.turn = 0; input.horn = false;
    night.beam.a = mouse.seen ? clampAim(Math.atan2(mouse.y - L.y, mouse.x - L.x)) : -Math.PI / 2;
    AU.startAmbience();
    show('hud');
    mode = 'play';
    $('nightName').textContent = (dailyKey ? '📅 ' + DailyRun.date(dailyKey, save.lang) : t('night', { n: n + 1 })) + ' · ' + night.cfg.name[save.lang];
    if (n === 0) tip('tipAim');
  }
  function clampAim(a) { if (a > Math.PI / 2) a -= Math.PI * 2; return Math.max(-Math.PI - 0.25, Math.min(0.25, a)); }

  /* ---------- screens ---------- */
  var SCREENS = ['title', 'intro', 'hud', 'pause', 'log'];
  function show() {
    var on = Array.prototype.slice.call(arguments);
    SCREENS.forEach(function (id) { $(id).classList.toggle('hidden', on.indexOf(id) < 0); });
  }
  function applyLang() {
    document.documentElement.lang = save.lang;
    Array.prototype.forEach.call(document.querySelectorAll('[data-t]'), function (el) { el.textContent = t(el.getAttribute('data-t')); });
    $('langBtn').textContent = t('lang');
    $('playBtn').textContent = save.night > 0 ? t('cont', { n: save.night + 1 }) : t('play');
    $('newBtn').classList.toggle('hidden', save.night === 0);
    Array.prototype.forEach.call(document.querySelectorAll('.muteBtn'), function (b) { b.classList.toggle('off', save.muted); });
  }
  function toTitle() {
    mode = 'title'; night = null; AU.stopAmbience();
    applyLang(); show('title');
  }
  function openIntro(n) {
    nightIndex = n;
    var cfg = LP.nightConfig(n), notes = [];
    $('introNum').textContent = t('night', { n: n + 1 });
    $('introName').textContent = cfg.name[save.lang];
    if (n === 0) notes.push(t('notesFirst'));
    if (cfg.endless) notes.push(t('notesEndless'));
    notes.push(t('notesShips', { n: cfg.ships }));
    if (cfg.harbours.length > 1 && (n === 3 || cfg.endless)) notes.push(t('notesTwo'));
    if (cfg.fog > 0) notes.push(t('notesFog'));
    if (cfg.wind >= 19) notes.push(t('notesWind'));
    var ul = $('introNotes'); ul.innerHTML = '';
    notes.forEach(function (s) { var li = document.createElement('li'); li.textContent = s; ul.appendChild(li); });
    mode = 'intro';
    show('intro');
  }

  function stars(n) {
    var html = '';
    for (var k = 0; k < 3; k++) html += k < n ? '★' : '<span class="off">★</span>';
    return html;
  }
  function dailyLog() {
    var sc = LP.score(night);
    AU.stopAmbience();
    if (sc.passed) AU.sfx.dawn(); else AU.sfx.sad();
    $('logNum').textContent = '📅 Daily storm ' + DailyRun.date(dailyKey, save.lang);
    $('logTitle').textContent = night.cfg.name[save.lang];
    $('logStars').innerHTML = stars(sc.stars);
    $('logText').textContent = '⛵ ' + sc.saved + ' / ' + sc.total + (sc.rescued ? ' · 🛟 ' + sc.rescued : '');
    DailyRun.finish('lighthouse', dailyKey, Math.round(100 * (sc.saved + 0.5 * sc.rescued)), $('dailyBox'));
    $('shopWrap').classList.add('hidden');
    $('retryBtn').textContent = t('replay'); $('retryBtn').className = '';
    $('nextBtn').classList.remove('hidden'); $('nextBtn').textContent = '⌂';
    mode = 'log';
    show('log');
  }
  function openLog() {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    if (dailyKey) return dailyLog();
    $('dailyBox').innerHTML = ''; $('shopWrap').classList.remove('hidden');
    var sc = LP.score(night);
    var won = sc.passed;
    save.coins += sc.coins;
    save.best[nightIndex] = Math.max(save.best[nightIndex] || 0, sc.stars);
    if (won && save.night <= nightIndex) save.night = nightIndex + 1;
    persist();
    AU.stopAmbience();
    if (won) AU.sfx.dawn(); else AU.sfx.sad();
    $('logNum').textContent = t('night', { n: nightIndex + 1 });
    $('logTitle').textContent = night.cfg.name[save.lang];
    $('logStars').innerHTML = stars(sc.stars);
    var r = sc.rescued ? t('logRescue', { n: sc.rescued, p: '' }) : '';
    var txt = won ? t('logPass', { s: sc.saved, t: sc.total, r: r, c: sc.coins, b: sc.bonus ? t('logBonus') : '' })
                  : t('logFail', { s: sc.saved, t: sc.total, r: r });
    if (won && nightIndex === LP.NIGHTS.length - 1) txt += ' ' + t('finale');
    $('logText').textContent = txt;
    $('retryBtn').textContent = won ? t('replay') : t('retry');
    $('nextBtn').classList.toggle('hidden', !won);
    $('nextBtn').textContent = nightIndex === LP.NIGHTS.length - 1 ? t('winter') : t('next');
    $('retryBtn').className = won ? '' : 'big';
    renderShop();
    mode = 'log';
    show('log');
  }
  function renderShop() {
    $('coinText').textContent = t('coins', { c: save.coins });
    var box = $('shop'); box.innerHTML = '';
    LP.UPGRADES.forEach(function (u) {
      var lv = save.ups[u.id] || 0, cost = LP.upgradeCost(u.id, lv);
      var el = document.createElement('div'); el.className = 'item';
      var b = document.createElement('b'); b.textContent = u.name[save.lang]; el.appendChild(b);
      var pips = document.createElement('span'); pips.className = 'pips';
      pips.textContent = '●'.repeat(lv) + '○'.repeat(u.max - lv); el.appendChild(pips);
      var p = document.createElement('p'); p.textContent = u.info[save.lang]; el.appendChild(p);
      var btn = document.createElement('button');
      btn.textContent = cost === null ? t('maxed') : t('buy', { c: cost });
      btn.disabled = cost === null || cost > save.coins;
      btn.addEventListener('click', function () {
        if (cost === null || cost > save.coins) return;
        save.coins -= cost; save.ups[u.id] = lv + 1; persist();
        AU.sfx.coin(); renderShop();
      });
      el.appendChild(btn);
      box.appendChild(el);
    });
  }

  var tipShown = null;
  function tip(key) {
    if (save.tips[key]) return;
    save.tips[key] = true; persist();
    tipShown = key; tipTimer = 7;
    $('tip').textContent = t(key);
    $('tip').classList.remove('hidden');
  }

  /* ---------- input ---------- */
  function toCanvas(e) {
    var r = cv.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
  }
  function aimAt(p) {
    mouse.x = p.x; mouse.y = p.y; mouse.seen = true;
    input.aim = Math.atan2(p.y - L.y, p.x - L.x);
    input.turn = 0;
  }
  cv.addEventListener('mousemove', function (e) { aimAt(toCanvas(e)); });
  cv.addEventListener('mousedown', function (e) {
    AU.unlock();
    aimAt(toCanvas(e));
    if (e.button === 2) input.horn = true; else input.mouseFocus = true;
  });
  window.addEventListener('mouseup', function (e) { if (e.button !== 2) input.mouseFocus = false; });
  cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  cv.addEventListener('touchstart', function (e) {
    document.body.classList.add('touch'); AU.unlock();
    if (e.touches[0]) aimAt(toCanvas(e.touches[0]));
    e.preventDefault();
  }, { passive: false });
  cv.addEventListener('touchmove', function (e) { if (e.touches[0]) aimAt(toCanvas(e.touches[0])); e.preventDefault(); }, { passive: false });
  $('focusBtn').addEventListener('click', function () { input.touchFocus = !input.touchFocus; this.classList.toggle('on', input.touchFocus); });
  $('hornBtn').addEventListener('click', function () { input.horn = true; });

  var keys = {};
  window.addEventListener('keydown', function (e) {
    var k = e.key.toLowerCase();
    if (k === 'm') { toggleMute(); return; }
    if (mode === 'play' || mode === 'pause') {
      if (k === 'p' || k === 'escape') { togglePause(); e.preventDefault(); return; }
    }
    if (mode === 'intro' && (k === 'enter' || k === ' ')) { $('startNightBtn').click(); e.preventDefault(); return; }
    if (mode !== 'play') return;
    if (k === ' ') { input.keyFocus = true; e.preventDefault(); }
    if (k === 'f') input.horn = true;
    keys[k] = true;
  });
  window.addEventListener('keyup', function (e) {
    var k = e.key.toLowerCase();
    if (k === ' ') input.keyFocus = false;
    keys[k] = false;
  });

  function toggleMute() {
    save.muted = !save.muted; persist();
    AU.setMuted(save.muted); applyLang();
  }
  function togglePause() {
    if (mode === 'play') { mode = 'pause'; show('hud', 'pause'); }
    else if (mode === 'pause') { mode = 'play'; show('hud'); }
  }

  $('playBtn').addEventListener('click', function () { dailyKey = null; AU.unlock(); AU.sfx.click(); openIntro(save.night); });
  DailyRun.mount({ game: 'lighthouse', title: 'Lamplight Point', url: 'kallejandersson.github.io/lighthouse/',
    after: $('playBtn'), label: 'Daily storm', onPlay: startDaily });
  $('newBtn').addEventListener('click', function () {
    save.night = 0; save.coins = 0; save.ups = {}; save.best = {}; save.tips = {}; persist();
    dailyKey = null; AU.unlock(); openIntro(0);
  });
  $('langBtn').addEventListener('click', function () { save.lang = save.lang === 'en' ? 'sv' : 'en'; persist(); applyLang(); });
  Array.prototype.forEach.call(document.querySelectorAll('.muteBtn'), function (b) { b.addEventListener('click', toggleMute); });
  $('startNightBtn').addEventListener('click', function () { AU.unlock(); startNight(nightIndex); });
  $('pauseBtn').addEventListener('click', togglePause);
  $('resumeBtn').addEventListener('click', togglePause);
  $('quitBtn').addEventListener('click', toTitle);
  $('retryBtn').addEventListener('click', function () { if (dailyKey) startNight(nightIndex); else openIntro(nightIndex); });
  $('nextBtn').addEventListener('click', function () { if (dailyKey) { dailyKey = null; toTitle(); } else openIntro(nightIndex + 1); });

  /* ---------- events from the rules ---------- */
  function handleEvents(s, audible) {
    s.events.forEach(function (e) {
      if (!audible) return;
      switch (e.type) {
        case 'saved':
          AU.sfx.bell(); AU.sfx.coin();
          floaters.push({ x: e.x, y: e.y - 16, text: t('home', { c: e.toll }), color: '#ffe08a', t: 0 });
          break;
        case 'wreck':
          AU.sfx.crash(); shake = 0.35;
          for (var k = 0; k < 16; k++) parts.push({ x: e.x, y: e.y, vx: (Math.random() - 0.5) * 60, vy: (Math.random() - 0.5) * 60, t: 0, life: 1.5 + Math.random(), c: k % 3 ? '#7a5a3a' : '#e8e8f0', r: 1.5 + Math.random() * 2 });
          if (nightIndex < 3) tip('tipRaft');
          break;
        case 'rescued':
          AU.sfx.rescue();
          floaters.push({ x: e.x, y: e.y - 14, text: t('rescued'), color: '#a8f0c0', t: 0 });
          break;
        case 'raftLost': AU.sfx.sad(); break;
        case 'lost': AU.sfx.lost(); break;
        case 'flash': AU.sfx.thunder(0.4 + Math.random() * 1.2); break;
        case 'horn': AU.sfx.horn(); break;
        case 'empty': AU.sfx.empty(); tip('tipEmpty'); break;
      }
    });
    s.events.length = 0;
  }

  /* ---------- update ---------- */
  function update(dt) {
    if (mode === 'title' || mode === 'intro') {
      if (!demo || demo.done || demo.t > 240) newDemo();
      LP.step(demo, dt, demoInput(demo, dt)); demo.events.length = 0;
      return;
    }
    if (mode !== 'play') return;
    var turn = (keys.a || keys.arrowleft ? -1 : 0) + (keys.d || keys.arrowright ? 1 : 0);
    var inp = {
      aim: turn ? null : input.aim, turn: turn ? turn * 0.5 : 0,
      focus: input.mouseFocus || input.keyFocus || input.touchFocus, horn: input.horn
    };
    if (turn) input.aim = null;
    input.horn = false;
    LP.step(night, dt, inp);
    handleEvents(night, true);

    // tips that react to what happens
    if (nightIndex < 3) {
      if (night.ships.some(function (sh) { return sh.danger && sh.y > 0; })) tip('tipDanger');
      if (night.ships.some(function (sh) { return sh.bearings < 0.3; })) tip('tipDark');
    }
    if (nightIndex >= 1 && night.t > 6) tip('tipFocus');
    if ((night.cfg.fog > 0 || nightIndex >= 2) && night.t > 14) tip('tipHorn');
    if (tipTimer > 0) { tipTimer -= dt; if (tipTimer <= 0) $('tip').classList.add('hidden'); }

    // a soft warning bell when a ship heads for an unseen rock
    warnCooldown -= dt;
    if (warnCooldown <= 0 && night.ships.some(function (sh) { return sh.danger && sh.y > 0; })) { AU.sfx.warn(); warnCooldown = 3.5; }

    AU.setStorm(Math.min(1, night.cfg.wind / 26), Math.min(1, 0.4 + nightIndex * 0.08), night.wind.gust);

    // HUD
    $('oilFill').style.width = (night.beam.oil / night.oilMax * 100).toFixed(1) + '%';
    $('oilFill').classList.toggle('low', night.beam.oil < night.oilMax * 0.2);
    $('hornFill').style.width = ((1 - night.horn / night.hornCooldown) * 100).toFixed(1) + '%';
    $('shipsText').textContent = t('ships', { s: night.saved, w: night.wrecked, a: night.ships.length, q: night.spawnLeft });

    if (night.done) { night.doneT = (night.doneT || 0) + dt; if (night.doneT > 1.6) openLog(); }
  }

  /* ---------- drawing ---------- */
  var clock = 0;
  function drawSea(s) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0d1b33'); g.addColorStop(1, '#173353');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    var wx = s ? s.wind.x * s.wind.gust : 4, wy = s ? s.wind.y * s.wind.gust : 6;
    ctx.strokeStyle = 'rgba(150, 190, 230, 0.22)'; ctx.lineWidth = 1.5;
    ctx.beginPath();
    waves.forEach(function (w) {
      var x = (w.x + clock * wx * 0.6) % W, y = (w.y + clock * wy * 0.4) % 560;
      if (x < 0) x += W;
      var bob = Math.sin(clock * 1.6 + w.p) * 2;
      ctx.moveTo(x - w.l / 2, y + bob);
      ctx.quadraticCurveTo(x, y + bob - 4, x + w.l / 2, y + bob);
    });
    ctx.stroke();
  }
  function rockPath(r, scale) {
    ctx.beginPath();
    var n = r.shape.length;
    for (var k = 0; k <= n; k++) {
      var a = k / n * Math.PI * 2, rr = r.r * r.shape[k % n] * scale;
      var x = r.x + Math.cos(a) * rr, y = r.y + Math.sin(a) * rr * 0.85;
      if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }
  function drawRocks(s) {
    s.rocks.forEach(function (r, k) {
      var foam = 0.25 + 0.12 * Math.sin(clock * 2.2 + k);
      ctx.fillStyle = 'rgba(220, 235, 250, ' + foam + ')';
      rockPath(r, 1.35 + 0.05 * Math.sin(clock * 1.7 + k)); ctx.fill();
      ctx.fillStyle = '#3d3a37'; rockPath(r, 1); ctx.fill();
      ctx.fillStyle = '#5e5a52'; ctx.save(); ctx.translate(-2, -3); rockPath(r, 0.7); ctx.fill(); ctx.restore();
    });
  }
  function drawShipBody(sh) {
    var d = LP.SHIPS[sh.type], len = d.r * 3.3, wd = d.r * 1.2;
    ctx.save();
    ctx.translate(sh.x, sh.y); ctx.rotate(sh.heading);
    // wake
    ctx.strokeStyle = 'rgba(220, 235, 250, 0.22)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-len * 0.4, -wd * 0.6); ctx.lineTo(-len * 1.2, -wd * 1.3); ctx.moveTo(-len * 0.4, wd * 0.6); ctx.lineTo(-len * 1.2, wd * 1.3); ctx.stroke();
    ctx.fillStyle = sh.type === 'steamer' ? '#2c2f38' : '#6b4b2e';
    ctx.beginPath();
    ctx.moveTo(len / 2, 0);
    ctx.quadraticCurveTo(len * 0.15, -wd, -len / 2, -wd * 0.75);
    ctx.lineTo(-len / 2, wd * 0.75);
    ctx.quadraticCurveTo(len * 0.15, wd, len / 2, 0);
    ctx.fill();
    ctx.fillStyle = sh.type === 'steamer' ? '#8a8e96' : '#a98457';
    ctx.beginPath(); ctx.ellipse(-len * 0.05, 0, len * 0.32, wd * 0.5, 0, 0, Math.PI * 2); ctx.fill();
    if (sh.type === 'schooner') {
      ctx.strokeStyle = '#efe6cf'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(len * 0.18, -wd * 1.2); ctx.lineTo(len * 0.05, wd * 1.2); ctx.moveTo(-len * 0.2, -wd * 1.25); ctx.lineTo(-len * 0.32, wd * 1.25); ctx.stroke();
    } else if (sh.type === 'steamer') {
      ctx.fillStyle = '#b43a2c'; ctx.beginPath(); ctx.arc(-len * 0.05, 0, wd * 0.42, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#141414'; ctx.beginPath(); ctx.arc(-len * 0.05, 0, wd * 0.2, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.strokeStyle = '#efe6cf'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(len * 0.05, -wd * 1.0); ctx.lineTo(-len * 0.05, wd * 1.0); ctx.stroke();
    }
    ctx.restore();
  }
  function drawBeam(g, s, mode2) {
    var sh = LP.beamShape(s), a = s.beam.a;
    var grad = g.createRadialGradient(L.x, L.y, 8, L.x, L.y, sh.range);
    if (mode2 === 'cut') {
      grad.addColorStop(0, 'rgba(0,0,0,1)'); grad.addColorStop(0.7, 'rgba(0,0,0,0.85)'); grad.addColorStop(1, 'rgba(0,0,0,0)');
    } else {
      var p = sh.power;
      grad.addColorStop(0, 'rgba(255, 236, 170, ' + 0.35 * p + ')'); grad.addColorStop(0.6, 'rgba(255, 220, 140, ' + 0.12 * p + ')'); grad.addColorStop(1, 'rgba(255, 220, 140, 0)');
    }
    g.fillStyle = grad;
    g.beginPath(); g.moveTo(L.x, L.y);
    g.arc(L.x, L.y, sh.range, a - sh.half, a + sh.half);
    g.closePath(); g.fill();
    // soft edges
    g.globalAlpha = 0.5;
    g.beginPath(); g.moveTo(L.x, L.y); g.arc(L.x, L.y, sh.range * 0.95, a - sh.half * 1.4, a + sh.half * 1.4); g.closePath(); g.fill();
    g.globalAlpha = 1;
  }
  function drawDarkness(s) {
    dctx.globalCompositeOperation = 'source-over';
    dctx.clearRect(0, 0, W, H);
    dctx.fillStyle = 'rgba(2, 6, 18, 0.72)';
    dctx.fillRect(0, 0, W, H);
    dctx.globalCompositeOperation = 'destination-out';
    drawBeam(dctx, s, 'cut');
    var glow = dctx.createRadialGradient(L.x, L.y, 0, L.x, L.y, 90);
    glow.addColorStop(0, 'rgba(0,0,0,1)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
    dctx.fillStyle = glow; dctx.fillRect(L.x - 90, L.y - 90, 180, 180);
    // the ships' own lanterns
    s.ships.forEach(function (sh) {
      var gl = dctx.createRadialGradient(sh.x, sh.y, 0, sh.x, sh.y, 26);
      gl.addColorStop(0, 'rgba(0,0,0,0.55)'); gl.addColorStop(1, 'rgba(0,0,0,0)');
      dctx.fillStyle = gl; dctx.fillRect(sh.x - 26, sh.y - 26, 52, 52);
    });
    windows.forEach(function (wn) {
      var gl = dctx.createRadialGradient(wn.x, wn.y, 0, wn.x, wn.y, 30);
      gl.addColorStop(0, 'rgba(0,0,0,0.5)'); gl.addColorStop(1, 'rgba(0,0,0,0)');
      dctx.fillStyle = gl; dctx.fillRect(wn.x - 30, wn.y - 30, 60, 60);
    });
    if (s.flash > 0) { dctx.fillStyle = 'rgba(0,0,0,' + Math.min(1, s.flash * 1.6) + ')'; dctx.fillRect(0, 0, W, H); }
    ctx.drawImage(dark, 0, 0);
  }
  function drawFog(s) {
    s.fogs.forEach(function (f, k) {
      for (var j = 0; j < 3; j++) {
        var ox = Math.sin(clock * 0.3 + k + j * 2) * f.r * 0.25, oy = Math.cos(clock * 0.25 + j) * f.r * 0.15;
        var g = ctx.createRadialGradient(f.x + ox, f.y + oy, 0, f.x + ox, f.y + oy, f.r * (0.8 + j * 0.15));
        g.addColorStop(0, 'rgba(150, 162, 182, ' + 0.2 * f.density + ')'); g.addColorStop(1, 'rgba(150, 162, 182, 0)');
        ctx.fillStyle = g; ctx.fillRect(f.x - f.r * 1.6, f.y - f.r * 1.6, f.r * 3.2, f.r * 3.2);
      }
    });
  }
  function drawLighthouse(s) {
    var baseY = 586, topY = L.y + 10;
    ctx.fillStyle = '#4a4b45';
    ctx.beginPath(); ctx.ellipse(L.x, baseY, 34, 10, 0, 0, Math.PI * 2); ctx.fill();
    // striped tower
    for (var k = 0; k < 5; k++) {
      var y0 = baseY - (baseY - topY) * k / 5, y1 = baseY - (baseY - topY) * (k + 1) / 5;
      var w0 = 15 - k * 1.2, w1 = 15 - (k + 1) * 1.2;
      ctx.fillStyle = k % 2 ? '#e9e2d0' : '#b23a30';
      ctx.beginPath(); ctx.moveTo(L.x - w0, y0); ctx.lineTo(L.x - w1, y1); ctx.lineTo(L.x + w1, y1); ctx.lineTo(L.x + w0, y0); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#26272b'; ctx.fillRect(L.x - 12, topY - 2, 24, 4);
    var on = s && s.beam.oil > 0;
    ctx.fillStyle = on ? '#fff1b8' : '#8a7a50';
    ctx.fillRect(L.x - 8, L.y - 7, 16, 15);
    ctx.fillStyle = '#26272b';
    ctx.beginPath(); ctx.moveTo(L.x - 11, L.y - 7); ctx.lineTo(L.x, L.y - 17); ctx.lineTo(L.x + 11, L.y - 7); ctx.closePath(); ctx.fill();
    var gl = ctx.createRadialGradient(L.x, L.y, 0, L.x, L.y, on ? 46 : 20);
    gl.addColorStop(0, on ? 'rgba(255, 236, 170, 0.75)' : 'rgba(255, 200, 120, 0.3)'); gl.addColorStop(1, 'rgba(255, 236, 170, 0)');
    ctx.fillStyle = gl; ctx.fillRect(L.x - 50, L.y - 50, 100, 100);
  }
  function drawShipUI(s, ui) {
    s.ships.forEach(function (sh) {
      if (sh.y < -5) {   // still beyond the edge: a marker
        ctx.fillStyle = 'rgba(255, 220, 140, 0.7)';
        ctx.beginPath(); ctx.moveTo(sh.x, 4); ctx.lineTo(sh.x - 6, 14); ctx.lineTo(sh.x + 6, 14); ctx.fill();
        return;
      }
      // lantern
      var flick = 0.8 + 0.2 * Math.sin(clock * 9 + sh.id);
      ctx.fillStyle = 'rgba(255, 214, 120, ' + flick + ')';
      ctx.beginPath(); ctx.arc(sh.x, sh.y, 2.2, 0, Math.PI * 2); ctx.fill();
      if (!ui) return;
      // bearings ring
      var b = sh.bearings, col = b > 0.55 ? '#8fe08a' : b > 0.25 ? '#f2c14e' : '#ef5a46';
      var rr = sh.r + 9;
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath(); ctx.arc(sh.x, sh.y, rr, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = col;
      ctx.beginPath(); ctx.arc(sh.x, sh.y, rr, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * b); ctx.stroke();
      // where it is heading
      if (s.cfg.harbours.length > 1) {
        ctx.fillStyle = sh.harbour === 0 ? '#9fd0ff' : '#ffb38a';
        ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(sh.harbour === 0 ? 'W' : 'E', sh.x, sh.y + rr + 11);
      }
      if (sh.lost || sh.danger) {
        var pulse = 0.6 + 0.4 * Math.sin(clock * 10);
        ctx.font = 'bold 18px Georgia, serif'; ctx.textAlign = 'center';
        ctx.fillStyle = sh.danger ? 'rgba(255, 80, 60, ' + pulse + ')' : 'rgba(255, 230, 160, ' + pulse + ')';
        ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 3;
        var txt = sh.danger ? '!' : '?';
        ctx.strokeText(txt, sh.x, sh.y - rr - 4); ctx.fillText(txt, sh.x, sh.y - rr - 4);
      }
    });
    // survivors
    s.rafts.forEach(function (r) {
      ctx.fillStyle = '#e8792f'; ctx.fillRect(r.x - 5, r.y - 4, 10, 8);
      var pulse = 0.5 + 0.5 * Math.sin(clock * 8);
      ctx.fillStyle = 'rgba(255, 90, 50, ' + pulse + ')';
      ctx.beginPath(); ctx.arc(r.x, r.y - 8, 3, 0, Math.PI * 2); ctx.fill();
      if (!ui) return;
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(255,255,255,0.3)';
      ctx.beginPath(); ctx.arc(r.x, r.y, 15, 0, Math.PI * 2 * r.time / LP.T.raftTime); ctx.stroke();
      ctx.strokeStyle = '#a8f0c0';
      ctx.beginPath(); ctx.arc(r.x, r.y, 15, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * r.got / LP.T.raftNeed); ctx.stroke();
    });
  }
  function drawRain(s, dt) {
    var wx = s.wind.x * s.wind.gust, slant = wx * 0.06;
    ctx.strokeStyle = 'rgba(180, 200, 230, 0.28)'; ctx.lineWidth = 1;
    ctx.beginPath();
    rain.forEach(function (r) {
      r.y += 520 * r.s * dt; r.x += wx * 3 * dt;
      if (r.y > H) { r.y -= H; r.x = Math.random() * W; }
      if (r.x > W) r.x -= W; if (r.x < 0) r.x += W;
      ctx.moveTo(r.x, r.y); ctx.lineTo(r.x - slant * 14, r.y - 14);
    });
    ctx.stroke();
  }
  function drawEffects(dt) {
    parts = parts.filter(function (p) { p.t += dt; return p.t < p.life; });
    parts.forEach(function (p) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.97; p.vy *= 0.97;
      ctx.globalAlpha = 1 - p.t / p.life; ctx.fillStyle = p.c;
      ctx.fillRect(p.x, p.y, p.r, p.r);
    });
    ctx.globalAlpha = 1;
    floaters = floaters.filter(function (f) { f.t += dt; return f.t < 1.8; });
    ctx.font = 'bold 15px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center';
    floaters.forEach(function (f) {
      ctx.globalAlpha = 1 - f.t / 1.8;
      ctx.fillStyle = f.color; ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 3;
      ctx.strokeText(f.text, f.x, f.y - f.t * 22); ctx.fillText(f.text, f.x, f.y - f.t * 22);
    });
    ctx.globalAlpha = 1;
  }
  function drawWorld(s, dt, ui) {
    ctx.save();
    if (shake > 0) { shake -= dt; ctx.translate((Math.random() - 0.5) * 6 * shake, (Math.random() - 0.5) * 6 * shake); }
    drawSea(s);
    drawRocks(s);
    ctx.drawImage(land, 0, 0);
    drawDarkness(s);
    drawFog(s);
    // ships stay readable in the dark, and brighten in the beam
    s.ships.forEach(function (sh) { ctx.globalAlpha = 0.55 + 0.45 * Math.min(1, sh.light * 2); drawShipBody(sh); });
    ctx.globalAlpha = 1;
    // faint surf so the keeper can make out the reef in the dark
    s.rocks.forEach(function (r, k) {
      ctx.strokeStyle = 'rgba(200, 225, 255, ' + (0.12 + 0.08 * Math.sin(clock * 2.2 + k)) + ')';
      ctx.lineWidth = 1.5; rockPath(r, 1.3); ctx.stroke();
    });
    ctx.globalCompositeOperation = 'lighter';
    drawBeam(ctx, s, 'glow');
    ctx.globalCompositeOperation = 'source-over';
    windows.forEach(function (wn) {
      ctx.fillStyle = 'rgba(255, 200, 110, ' + (0.75 + 0.2 * Math.sin(clock * 2 + wn.p)) + ')';
      ctx.fillRect(wn.x, wn.y, 4, 4); ctx.fillRect(wn.x + 6, wn.y, 4, 4);
    });
    drawLighthouse(s);
    drawShipUI(s, ui);
    drawRain(s, dt);
    if (s.flash > 0) { ctx.fillStyle = 'rgba(225, 235, 255, ' + Math.min(0.55, s.flash) + ')'; ctx.fillRect(0, 0, W, H); }
    drawEffects(dt);
    ctx.restore();
    if (ui && mouse.seen) {
      ctx.strokeStyle = 'rgba(255, 236, 170, 0.7)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(mouse.x, mouse.y, 9, 0, Math.PI * 2); ctx.stroke();
    }
  }

  /* ---------- loop ---------- */
  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    clock += dt;
    update(mode === 'pause' ? 0 : dt);
    var s = (mode === 'title' || mode === 'intro') ? demo : night;
    if (s) drawWorld(s, mode === 'pause' ? 0 : dt, mode === 'play' || mode === 'pause');
    requestAnimationFrame(frame);
  }

  // test hook for automated checks: window.LPGame.state()
  window.LPGame = { state: function () { return { mode: mode, night: night, nightIndex: nightIndex, save: save }; },
                    start: function (n) { openIntro(n); startNight(n); }, finish: function () { if (night) { night.done = true; night.doneT = 2; } } };

  AU.setMuted(save.muted);
  applyLang();
  newDemo();
  show('title');
  requestAnimationFrame(frame);
})();
