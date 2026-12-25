/* Sorted!: the browser side. Game rules live in rules.js (RS), art in art.js, sounds in audio.js. */
(function () {
  'use strict';

  var STR = {
    en: {
      tag: 'The city keeps changing the rules. Keep up.',
      how: 'Trash rolls along the belt. Drag it into the right bin, or click a bin (keys 1–0) to sort the highlighted item. ' +
        'Every shift brings a new, stricter city rule, and what was right yesterday can be wrong today. Too much contamination and the shift fails.',
      lang: 'Svenska', newRule: 'New city rule', busyDay: 'All rules, busy day', start: 'Start shift', score: 'Score', sorted: 'Sorted', combo: 'Combo', coins: 'Deposit',
      contamination: 'Contamination', rulebook: 'City rules', landfill: 'Landfill', rinse: 'Rinse', apart: 'Take apart',
      paused: 'Paused', resume: 'Resume', menu: 'Menu', retry: 'Try again', next: 'Next shift', again: 'Play again',
      shift: 'Shift', endless: 'Endless shift', endlessSub: 'All rules, faster and faster', locked: 'Locked',
      passed: 'Shift complete!', failed: 'Shift failed', endlessOver: 'Shift over',
      stCorrect: 'Sorted right', stWrong: 'Wrong bin', stMissed: 'Fell into landfill', stAcc: 'Accuracy', stCombo: 'Best combo', stCoins: 'Deposit coins', stScore: 'Score', stBest: 'Best',
      tipFail: 'Most mistakes: ', tipWin3: 'Perfect sorting. The inspectors are impressed.', tipWin: 'Sort everything right for three stars.',
      allRules: 'All city rules apply. How long can you keep up?',
      then: 'then', was: 'was',
      r_wrongBin: '{item} goes in {bin}.',
      r_greasy: 'Greasy paper is Residual now: {item} goes in {bin}.',
      r_rinse: 'Rinse the {item} first! (R)',
      r_dismantle: 'Take the {item} apart first! (X)',
      r_notPack: 'A drinking glass is not packaging: {bin}.',
      r_deposit: 'It has a deposit mark: {bin}.',
      r_hazardRest: 'Never put a {item} in Residual: {bin}.',
      r_textile: 'Textiles are collected now: {bin}.',
      r_food: 'Food scraps go in {bin}.',
      r_glassColour: '{item}: {bin}.',
      r_missed: 'The {item} fell into landfill! It belongs in {bin}.',
      r_clean: 'Already clean.', r_single: 'Nothing to take apart.',
      good: ['Nice!', 'Sorted!', 'Clean!', 'Spot on!']
    },
    sv: {
      tag: 'Kommunen ändrar reglerna hela tiden. Häng med.',
      how: 'Skräpet åker längs bandet. Dra det till rätt kärl, eller klicka på ett kärl (tangent 1–0) för att sortera det markerade. ' +
        'Varje skift kommer en ny, strängare regel, och det som var rätt i går kan vara fel i dag. För mycket felsorterat så misslyckas skiftet.',
      lang: 'English', newRule: 'Ny regel från kommunen', busyDay: 'Alla regler, full fart', start: 'Starta skiftet', score: 'Poäng', sorted: 'Sorterat', combo: 'Kombo', coins: 'Pant',
      contamination: 'Felsorterat', rulebook: 'Kommunens regler', landfill: 'Deponi', rinse: 'Skölj', apart: 'Plocka isär',
      paused: 'Paus', resume: 'Fortsätt', menu: 'Meny', retry: 'Försök igen', next: 'Nästa skift', again: 'Spela igen',
      shift: 'Skift', endless: 'Oändligt skift', endlessSub: 'Alla regler, allt snabbare', locked: 'Låst',
      passed: 'Skiftet klart!', failed: 'Skiftet misslyckades', endlessOver: 'Skiftet är slut',
      stCorrect: 'Rätt sorterat', stWrong: 'Fel kärl', stMissed: 'Hamnade på deponi', stAcc: 'Träffsäkerhet', stCombo: 'Bästa kombo', stCoins: 'Pantmynt', stScore: 'Poäng', stBest: 'Bästa',
      tipFail: 'Flest missar: ', tipWin3: 'Perfekt sortering. Inspektörerna är imponerade.', tipWin: 'Sortera allt rätt för tre stjärnor.',
      allRules: 'Alla kommunens regler gäller. Hur länge hänger du med?',
      then: 'sedan', was: 'förut',
      r_wrongBin: '{item} ska i {bin}.',
      r_greasy: 'Flottigt papper är Restavfall nu: {item} ska i {bin}.',
      r_rinse: 'Skölj {item} först! (R)',
      r_dismantle: 'Plocka isär {item} först! (X)',
      r_notPack: 'Ett dricksglas är ingen förpackning: {bin}.',
      r_deposit: 'Den har pantmärke: {bin}.',
      r_hazardRest: 'Aldrig {item} i Restavfall: {bin}.',
      r_textile: 'Textil samlas in nu: {bin}.',
      r_food: 'Matrester ska i {bin}.',
      r_glassColour: '{item}: {bin}.',
      r_missed: '{item} hamnade på deponi! Den skulle i {bin}.',
      r_clean: 'Redan ren.', r_single: 'Inget att plocka isär.',
      good: ['Snyggt!', 'Sorterat!', 'Rent!', 'Klockrent!']
    }
  };

  var SAVE_KEY = 'recyclingsorter.v1';
  var save = { lang: 'en', muted: false, stars: {}, best: 0 };
  try { var raw = localStorage.getItem(SAVE_KEY); if (raw) save = Object.assign(save, JSON.parse(raw)); } catch (e) { /* storage blocked */ }
  function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ } }
  function t(k) { return STR[save.lang][k]; }
  function $(id) { return document.getElementById(id); }
  function itemName(type) { return RS.ITEMS[type].name[save.lang]; }
  function binName(b) { return RS.BINS[b].name[save.lang]; }
  function fill(tpl, item, bin) { return tpl.replace('{item}', item ? itemName(item) : '').replace('{bin}', bin ? binName(bin) : ''); }

  /* ---------- fit the stage to the window ----------
     Desktop: a 960x600 stage scaled to fit. Phone held upright: a 400 px wide stage as tall as the
     screen, with the belt running down the left side and the bins on the right (see style.css). */
  var scale = 1, PHONE_W = 400;
  function vert() { return document.documentElement.classList.contains('portrait'); }
  function fit() {
    if (window.PHONE) PHONE.update();
    var st = $('stage'), w = window.innerWidth, h = window.innerHeight;
    if (vert()) {
      scale = w / PHONE_W;
      st.style.width = PHONE_W + 'px'; st.style.height = Math.round(h / scale) + 'px';
    } else {
      scale = Math.min(w / 960, h / 600);
      st.style.width = ''; st.style.height = '';
    }
    st.style.transform = 'translate(-50%, -50%) scale(' + scale + ')';
    if (S && !$('play').classList.contains('hidden')) render();
  }
  window.addEventListener('resize', fit);

  /* ---------- screens ---------- */
  var SCREENS = ['title', 'ruleCard', 'play', 'result'];
  function show(id) { SCREENS.forEach(function (s) { $(s).classList.toggle('hidden', s !== id); }); }

  function unlockedUpTo() {
    var n = 1;
    while (save.stars[n]) n++;
    return n;
  }
  var unlockAll = /[?&]all\b/.test(location.search);

  // 20 Dec: picture title, four happy bins catching items that hop off a mini belt
  (function titleArt() {
    var box = $('titleArt'); if (!box) return;
    var pairs = [['paper', 'newspaper'], ['plastic', 'shampoo'], ['glass', 'jar'], ['metal', 'can']];
    box.innerHTML = pairs.map(function (p, i) {
      var bin = RS.BINS[p[0]], item = RSArt.SVG[p[1]] ? p[1] : 'newspaper';
      return '<span class="tb" style="--d:' + (i * 0.6) + 's">' + (bin ? RSArt.binSvg(bin.color) : '') +
        '<span class="hop">' + RSArt.itemSvg(item, false) + '</span></span>';
    }).join('');
  })();

  function buildLevels() {
    var box = $('levels'); box.innerHTML = '';
    var top = unlockedUpTo();
    for (var n = 1; n <= RS.ENDLESS; n++) {
      var b = document.createElement('button'), endless = n === RS.ENDLESS, open = unlockAll || n <= top;
      b.className = 'lvl' + (endless ? ' endless' : '');
      b.disabled = !open;
      var st = save.stars[n] || 0;
      var icon = endless ? '' : (examplesFor(n)[0] || null);
      b.innerHTML = '<span class="lvl-ic">' + (icon ? icon.querySelector('svg').outerHTML : '') + '</span><b>' + (endless ? '∞' : n) + '</b><small>' +
        (endless ? t('endlessSub') : RS.newRule(n).title[save.lang]) + '</small><span class="st">' +
        (endless ? (save.best ? t('stBest') + ' ' + save.best : '') : '★★★'.slice(0, st) + '<span style="opacity:.25">' + '★★★'.slice(st) + '</span>') + '</span>';
      b.addEventListener('click', openLevel.bind(null, n));
      box.appendChild(b);
    }
  }

  function applyLang() {
    document.documentElement.lang = save.lang;
    Array.prototype.forEach.call(document.querySelectorAll('[data-t]'), function (el) { el.textContent = t(el.getAttribute('data-t')); });
    $('langBtn').textContent = t('lang');
    buildLevels();
  }
  $('langBtn').addEventListener('click', function () { save.lang = save.lang === 'en' ? 'sv' : 'en'; persist(); applyLang(); });

  function applyMute() {
    SFX.setMuted(save.muted);
    Array.prototype.forEach.call(document.querySelectorAll('.muteBtn'), function (b) { b.classList.toggle('off', save.muted); });
  }
  function toggleMute() { save.muted = !save.muted; persist(); applyMute(); }
  Array.prototype.forEach.call(document.querySelectorAll('.muteBtn'), function (b) { b.addEventListener('click', toggleMute); });

  /* ---------- rule card ---------- */
  var pending = 1;
  function openLevel(n) {
    SFX.unlock();
    pending = n;
    var endless = n === RS.ENDLESS, rule = RS.newRule(n);
    $('rcLevel').textContent = endless ? t('endless') : t('shift') + ' ' + n;
    document.querySelector('#ruleCard [data-t]').textContent = t(rule && rule.more ? 'busyDay' : 'newRule');
    $('rcTitle').textContent = endless ? t('endless') : rule.title[save.lang];
    $('rcText').textContent = endless ? t('allRules') : rule.text[save.lang];
    var ex = $('rcExamples'); ex.innerHTML = '';
    if (!endless) examplesFor(n).forEach(function (e) { ex.appendChild(e); });
    show('ruleCard');
    SFX.rule();
  }

  function examplesFor(n) {
    var rule = RS.newRule(n), now = RS.rulesFor(n), before = RS.rulesFor(n - 1);
    var types = n === 1 ? ['newspaper', 'shampoo', 'toothbrush'] :
      RS.poolFor(n).filter(function (k) { return RS.touchedBy(k, rule.more || rule.id); });
    if (rule.id === 'strict') types = [];
    return types.slice(0, 4).map(function (k) {
      var d = document.createElement('div'), it = RS.ITEMS[k];
      var item = { type: k, rinsed: false }, prep = RS.prepNeeded(item, now), to = RS.binFor(k, now), was = RS.binFor(k, before);
      var html = RSArt.itemSvg(k, it.dirty && now.rinse) + '<span>' + itemName(k) + '</span>';
      if (n > 1 && was !== to && RS.binsFor(before).indexOf(was) >= 0 && it.unlock < n) html += '<span class="was">' + t('was') + ' ' + binName(was) + '</span>';
      if (prep) html += '<span>' + t(prep === 'rinse' ? 'rinse' : 'apart') + ', ' + t('then') + '</span>';
      if (prep === 'dismantle') {
        html += '<span>' + it.parts.map(function (p) {
          return '<span class="to" style="background:' + RS.BINS[RS.binFor(p, now)].color + '">' + binName(RS.binFor(p, now)) + '</span>';
        }).join(' ') + '</span>';
      } else {
        html += '<span class="to" style="background:' + RS.BINS[to].color + '">' + binName(to) + '</span>';
      }
      d.className = 'ex'; d.innerHTML = html;
      return d;
    });
  }
  $('rcGo').addEventListener('click', function () { startShift(pending); });

  /* ---------- the shift ---------- */
  var S = null, sel = null, els = {}, paused = false, finishing = false, last = 0, toastTimer = 0, mistakes = {};
  var BELT_PAD = 44, CHUTE = 70;
  fit();

  // Daily conveyor: the endless shift with a seed for the day, the same for everyone.
  var dailyKey = null;
  function again(n) { startShift(n, dailyKey && DailyRun.seed('recyclingsorter', dailyKey), dailyKey); }
  function startShift(n, seed, key) {
    dailyKey = key || null;
    S = RS.createShift(n, dailyKey ? seed : undefined);
    LevelTime.start(n);
    sel = null; els = {}; paused = false; finishing = false; mistakes = {};
    $('items').innerHTML = '';
    $('pause').classList.add('hidden');
    $('hLevel').textContent = dailyKey ? '📅 ' + DailyRun.date(dailyKey, save.lang) : n === RS.ENDLESS ? t('endless') : t('shift') + ' ' + n;
    $('coinStat').classList.toggle('hidden', !S.rules.deposit);
    $('rinseBtn').classList.toggle('hidden', !S.rules.rinse);
    $('cutBtn').classList.toggle('hidden', !S.rules.dismantle);
    buildRulebook(n); buildBins(n);
    show('play');
    last = performance.now();
    hud();
  }

  function buildRulebook(n) {
    var ol = $('rules'); ol.innerHTML = '';
    ol.setAttribute('reversed', ''); // newest rule on top, so it is never scrolled out of sight
    RS.RULES.slice().reverse().forEach(function (r) {
      if (r.level > n) return;
      var li = document.createElement('li');
      li.className = r.level === n ? 'new' : '';
      li.innerHTML = '<b></b><span></span>';
      li.firstChild.textContent = r.title[save.lang];
      li.lastChild.textContent = r.text[save.lang];
      ol.appendChild(li);
    });
  }

  function buildBins(n) {
    var box = $('bins'); box.innerHTML = '';
    var prev = n > 1 ? RS.binsFor(RS.rulesFor(n - 1)) : [];
    S.bins.forEach(function (b, i) {
      var el = document.createElement('button');
      el.className = 'bin'; el.setAttribute('data-bin', b);
      el.innerHTML = (n > 1 && n < RS.ENDLESS && prev.indexOf(b) < 0 ? '<span class="fresh">NEW</span>' : '') +
        RSArt.binSvg(RS.BINS[b].color) + '<b>' + binName(b) + '</b><kbd>' + ((i + 1) % 10) + '</kbd>';
      el.addEventListener('click', function () { sortSel(b); });
      box.appendChild(el);
    });
    // upright phone: 2 columns of bins, 3 once there are many
    var cols = S.bins.length > 6 ? 3 : 2;
    $('play').style.setProperty('--bin-cols', cols);
    $('play').style.setProperty('--bin-rows', Math.ceil(S.bins.length / cols));
  }

  function beltW() { return (vert() ? $('belt').clientHeight : $('belt').clientWidth) - CHUTE - BELT_PAD; }
  function xToPx(x) { return BELT_PAD + Math.min(1, x) * beltW(); }

  function current() {
    if (sel != null) for (var i = 0; i < S.items.length; i++) if (S.items[i].uid === sel) return S.items[i];
    sel = null;
    return RS.front(S);
  }

  function makeEl(item) {
    var el = document.createElement('div'), it = RS.ITEMS[item.type];
    el.className = 'item pop';
    el.innerHTML = RSArt.itemSvg(item.type, it.dirty && !item.rinsed) + '<span class="nm"></span>';
    el.lastChild.textContent = itemName(item.type);
    el.addEventListener('pointerdown', function (ev) { startDrag(ev, item.uid, el); });
    $('items').appendChild(el);
    els[item.uid] = el;
    return el;
  }

  // the belt runs left to right on desktop and top to bottom on an upright phone
  function place(el, px) {
    if (vert()) { el.style.top = px + 'px'; el.style.left = ''; }
    else { el.style.left = px + 'px'; el.style.top = ''; }
  }

  function render() {
    var cur = current(), seen = {};
    S.items.forEach(function (item) {
      var el = els[item.uid] || makeEl(item);
      seen[item.uid] = 1;
      if (!el.classList.contains('drag')) place(el, xToPx(item.x));
      el.classList.toggle('sel', cur === item);
      el.classList.toggle('late', item.x > 0.78);
    });
    Object.keys(els).forEach(function (uid) { if (!seen[uid]) { els[uid].remove(); delete els[uid]; } });
    $('play').style.setProperty('--belt-s', (0.62 / Math.max(0.01, RS.speedOf(S) / 0.06)).toFixed(2) + 's');
    $('play').classList.toggle('combo', S.combo >= 5);
    $('play').classList.toggle('paused-belt', paused || S.over);
    var act = $('actions');
    act.style.visibility = cur && (S.rules.rinse || S.rules.dismantle) ? 'visible' : 'hidden';
    if (cur) place(act, xToPx(cur.x));
    var bins = document.querySelectorAll('.bin');
    Array.prototype.forEach.call(bins, function (b) { b.classList.toggle('hot', drag && drag.over === b); });
  }

  function hud() {
    $('hScore').textContent = S.score;
    $('hSorted').textContent = S.conf.endless ? S.sorted : Math.min(S.sorted + S.missed, S.conf.quota) + ' / ' + S.conf.quota;
    $('hCombo').textContent = 'x' + RS.multiplier(S.combo) + (S.combo ? ' (' + S.combo + ')' : '');
    $('hCoins').textContent = S.coins;
    $('hDirt').style.width = Math.min(100, 100 * S.dirt / S.conf.maxDirt) + '%';
  }

  function toast(msg, kind) {
    var el = $('toast');
    el.innerHTML = '<span></span>'; el.firstChild.textContent = msg;
    el.className = 'show ' + (kind || '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.className = ''; }, kind === 'bad' ? 2600 : 900);
  }

  function flashBin(bin, ok) {
    var el = document.querySelector('.bin[data-bin="' + bin + '"]');
    if (!el) return;
    el.classList.remove('ok', 'no'); void el.offsetWidth; el.classList.add(ok ? 'ok' : 'no');
    if (ok === 'coin') {
      var c = document.createElement('span'); c.className = 'coin'; c.textContent = '🪙';
      var r = el.getBoundingClientRect(), sr = $('stage').getBoundingClientRect();
      c.style.left = (r.left - sr.left) / scale + r.width / scale / 2 - 11 + 'px';
      c.style.top = (r.top - sr.top) / scale + 'px';
      $('stage').appendChild(c);
      setTimeout(function () { c.remove(); }, 900);
    }
  }

  function sortItem(uid, bin) {
    var res = RS.sort(S, uid, bin);
    if (!res) return;
    if (res.ok) {
      burst(bin, res.points);
      SFX.right(S.combo);
      if (res.coin) SFX.coin();
      flashBin(bin, res.coin ? 'coin' : true);
      if (S.combo && S.combo % 5 === 0) toast(t('combo') + ' x' + RS.multiplier(S.combo) + '!', 'good');
      else if (Math.random() < 0.2) toast(t('good')[Math.floor(Math.random() * 4)], 'good');
    } else {
      SFX.wrong();
      flashBin(bin, false);
      mistakes[res.reason] = (mistakes[res.reason] || 0) + 1;
      toast(fill(t('r_' + res.reason), res.item.type, res.right), 'bad');
    }
    if (sel === uid) sel = null;
    hud();
  }

  // 20 Dec: confetti and a "+points" floater over the bin on a right sort
  var CONF = ['#ff5d73', '#ffc23d', '#4cc96f', '#3fa7f5', '#b06cf0'];
  function burst(bin, pts) {
    var el = document.querySelector('.bin[data-bin="' + bin + '"]');
    if (!el) return;
    var r = el.getBoundingClientRect(), sr = $('stage').getBoundingClientRect();
    var cx = (r.left - sr.left + r.width / 2) / scale, cy = (r.top - sr.top + r.height * 0.3) / scale;
    for (var i = 0; i < 12; i++) {
      var c = document.createElement('i'); c.className = 'confetti';
      var a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, d = 40 + Math.random() * 50;
      c.style.left = cx + 'px'; c.style.top = cy + 'px'; c.style.background = CONF[i % CONF.length];
      c.style.setProperty('--dx', Math.cos(a) * d + 'px'); c.style.setProperty('--dy', Math.sin(a) * d + 'px');
      c.style.setProperty('--rot', (Math.random() * 720 - 360) + 'deg');
      $('stage').appendChild(c);
      setTimeout(c.remove.bind(c), 800);
    }
    if (pts) {
      var f = document.createElement('b'); f.className = 'plus'; f.textContent = '+' + pts;
      f.style.left = cx + 'px'; f.style.top = cy + 'px';
      $('stage').appendChild(f);
      setTimeout(f.remove.bind(f), 900);
    }
  }

  function sortSel(bin) {
    if (!S || S.over || paused) return;
    var cur = current();
    if (cur) sortItem(cur.uid, bin);
  }

  function rinseSel() {
    var cur = current(); if (!cur || paused) return;
    var res = RS.rinse(S, cur.uid);
    if (!res) return;
    if (!res.ok) { toast(t('r_clean')); return; }
    SFX.rinse();
    var el = els[cur.uid];
    if (el) {
      var d = el.querySelector('.dirt'); if (d) d.remove();
      el.classList.remove('wash'); void el.offsetWidth; el.classList.add('wash');
    }
  }

  function cutSel() {
    var cur = current(); if (!cur || paused) return;
    var res = RS.dismantle(S, cur.uid);
    if (!res) return;
    if (!res.ok) { toast(t('r_single')); return; }
    SFX.cut();
    sel = res.parts[0].uid;
    hud();
  }
  $('rinseBtn').addEventListener('click', rinseSel);
  $('cutBtn').addEventListener('click', cutSel);

  function moveSel(dir) {
    var cur = current(); if (!cur) return;
    var sorted = S.items.slice().sort(function (a, b) { return b.x - a.x; }); // front first
    var i = sorted.indexOf(cur) + dir;
    if (i >= 0 && i < sorted.length) { sel = sorted[i].uid; SFX.select(); }
  }

  /* ---------- dragging ---------- */
  var drag = null;
  function startDrag(ev, uid, el) {
    if (!S || S.over || paused) return;
    ev.preventDefault();
    SFX.unlock();
    sel = uid;
    drag = { uid: uid, el: el, x0: ev.clientX, y0: ev.clientY, moved: false, over: null };
    el.setPointerCapture && el.setPointerCapture(ev.pointerId);
  }
  function binAt(x, y) {
    var bins = document.querySelectorAll('.bin');
    for (var i = 0; i < bins.length; i++) {
      var r = bins[i].getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top - 20 && y <= r.bottom) return bins[i];
    }
    return null;
  }
  window.addEventListener('pointermove', function (ev) {
    if (!drag) return;
    var dx = (ev.clientX - drag.x0) / scale, dy = (ev.clientY - drag.y0) / scale;
    if (!drag.moved && Math.abs(dx) + Math.abs(dy) > 6) { drag.moved = true; drag.el.classList.add('drag'); }
    if (drag.moved) {
      drag.el.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
      drag.over = binAt(ev.clientX, ev.clientY);
    }
  });
  window.addEventListener('pointerup', function (ev) {
    if (!drag) return;
    var d = drag; drag = null;
    d.el.classList.remove('drag'); d.el.style.transform = '';
    if (!d.moved) { SFX.select(); return; } // a click just selects
    var b = binAt(ev.clientX, ev.clientY);
    if (b && find(d.uid)) sortItem(d.uid, b.getAttribute('data-bin'));
  });
  function find(uid) { for (var i = 0; i < S.items.length; i++) if (S.items[i].uid === uid) return S.items[i]; return null; }

  /* ---------- keys ---------- */
  window.addEventListener('keydown', function (ev) {
    var k = ev.key;
    if (k === 'm' || k === 'M') { toggleMute(); return; }
    if ($('play').classList.contains('hidden')) {
      if (k === 'Enter' && !$('ruleCard').classList.contains('hidden')) startShift(pending);
      return;
    }
    if (k === 'Escape' || k === 'p' || k === 'P') { setPaused(!paused); return; }
    if (paused || !S || S.over) return;
    if (/^[0-9]$/.test(k)) {
      var i = k === '0' ? 9 : +k - 1;
      if (S.bins[i]) sortSel(S.bins[i]);
    } else if (k === 'r' || k === 'R') rinseSel();
    else if (k === 'x' || k === 'X') cutSel();
    else if (k === 'ArrowLeft') moveSel(1);
    else if (k === 'ArrowRight') moveSel(-1);
  });

  function setPaused(p) {
    if (!S || S.over) return;
    paused = p;
    LevelTime[p ? 'pause' : 'go']();
    $('pause').classList.toggle('hidden', !p);
    last = performance.now();
  }
  $('pauseBtn').addEventListener('click', function () { setPaused(true); });
  $('resumeBtn').addEventListener('click', function () { setPaused(false); });
  $('quitBtn').addEventListener('click', function () { paused = false; S = null; applyLang(); show('title'); });
  document.addEventListener('visibilitychange', function () { if (document.hidden && S && !S.over) setPaused(true); });

  /* ---------- loop ---------- */
  function frame(now) {
    requestAnimationFrame(frame);
    if (!S || $('play').classList.contains('hidden')) return;
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!paused && !S.over) {
      RS.step(S, dt);
      S.events.splice(0).forEach(function (e) {
        if (e.type === 'missed') {
          SFX.missed(); mistakes.missed = (mistakes.missed || 0) + 1;
          toast(fill(t('r_missed'), e.item.type, e.right), 'bad'); hud();
        }
      });
    }
    if (S.over && !finishing) { finishing = true; setTimeout(finish, 700); }
    render();
  }
  requestAnimationFrame(frame);

  /* ---------- result ---------- */
  function finish() {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    var s = S, n = s.level, endless = !!s.conf.endless;
    var st = RS.stars(s);
    var time = s.won && !endless ? LevelTime.finish(st, save.stars[n]) : '';
    if (s.won) { SFX.win(); save.stars[n] = Math.max(save.stars[n] || 0, st); }
    else SFX.fail();
    if (endless) save.best = Math.max(save.best || 0, s.score);
    persist();
    $('resTitle').textContent = endless ? t('endlessOver') : s.won ? t('passed') : t('failed');
    $('resStars').innerHTML = endless ? '' : '★★★'.slice(0, st) + '<span class="off">' + '★★★'.slice(st) + '</span>';
    var rows = [[t('stCorrect'), s.correct], [t('stWrong'), s.wrong], [t('stMissed'), s.missed],
      [t('stAcc'), Math.round(100 * RS.accuracy(s)) + '%'], [t('stCombo'), s.bestCombo]];
    if (s.rules.deposit) rows.push([t('stCoins'), s.coins]);
    rows.push([t('stScore'), s.score]);
    if (endless) rows.push([t('stBest'), save.best]);
    $('resStats').innerHTML = '';
    rows.forEach(function (r) {
      var tr = document.createElement('tr');
      tr.innerHTML = '<td></td><td></td>'; tr.firstChild.textContent = r[0]; tr.lastChild.textContent = r[1];
      $('resStats').appendChild(tr);
    });
    var worst = Object.keys(mistakes).sort(function (a, b) { return mistakes[b] - mistakes[a]; })[0];
    var tip = s.won ? (st === 3 ? t('tipWin3') : t('tipWin')) : '';
    if (!s.won && worst) tip = t('tipFail') + reasonLabel(worst);
    $('resTip').textContent = tip;
    if (time) $('resTip').appendChild(document.createElement('div')).textContent = time;
    $('dailyBox').innerHTML = '';
    if (dailyKey) DailyRun.finish('recyclingsorter', dailyKey, s.score, $('dailyBox'));
    var next = $('resNext');
    if (s.won && n < RS.ENDLESS) { next.textContent = t('next'); next.onclick = function () { openLevel(n + 1); }; next.classList.remove('hidden'); }
    else if (endless) { next.textContent = t('again'); next.onclick = function () { again(n); }; next.classList.remove('hidden'); }
    else next.classList.add('hidden');
    show('result');
  }
  function reasonLabel(r) {
    var map = { rinse: 'rinse', dismantle: 'apart', missed: 'landfill' };
    if (map[r]) return t(map[r]);
    var rule = { greasy: 'grease', notPack: 'glassMetal', deposit: 'deposit', hazardRest: 'hazard', textile: 'textile', food: 'food', glassColour: 'glassSplit' }[r];
    for (var i = 0; i < RS.RULES.length; i++) if (RS.RULES[i].id === rule) return RS.RULES[i].title[save.lang];
    return t('stWrong');
  }
  $('resRetry').addEventListener('click', function () { again(S.level); });
  DailyRun.mount({ game: 'recyclingsorter', title: 'Sorted!', url: 'kallejandersson.github.io/recyclingsorter/',
    after: $('levels'), btnClass: 'big', label: 'Daily conveyor', onPlay: function (seed, key) { SFX.unlock(); startShift(RS.ENDLESS, seed, key); } });
  $('resMenu').addEventListener('click', function () { applyLang(); show('title'); });

  /* ---------- go ---------- */
  applyLang(); applyMute(); show('title');
  window.__sorted = { state: function () { return S; }, start: startShift, open: openLevel }; // for tests and debugging
})();
