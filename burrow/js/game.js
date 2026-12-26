/* Burrow: screens and taps. All rules live in rules.js (BW). */
(function () {
  'use strict';
  var D = window.BWDATA, SAVE = 'burrow-v1';
  var data = load(), st = data.run, setup = null, step = 0, lastBuilt = -1;

  // ---------- helpers ----------
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function on(e, f) { e.addEventListener('click', function (ev) { blip(); f(ev); }); return e; }
  function load() {
    try { var d = JSON.parse(localStorage.getItem(SAVE)); if (d && d.profile) return d; } catch (e) { /* fresh */ }
    return { profile: BW.newProfile(), run: null, sound: true };
  }
  function persist() { data.run = st; try { localStorage.setItem(SAVE, JSON.stringify(data)); } catch (e) { /* private mode */ } }
  function today() { return window.DailyRun ? DailyRun.key() : new Date().toISOString().slice(0, 10); }
  function touch() { BW.visit(data.profile, today()); }
  function show(id) {
    ['title', 'create', 'game', 'end'].forEach(function (s) { $(s).classList.toggle('hidden', s !== id); });
    window.scrollTo(0, 0);
  }
  var toastT;
  function toast(msg, bad) {
    var t = $('toast'); t.textContent = msg; t.className = 'show' + (bad ? ' bad' : '');
    clearTimeout(toastT); toastT = setTimeout(function () { t.className = ''; }, 2200);
  }
  var ac;
  function blip(f, d) {
    if (!data.sound) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      var o = ac.createOscillator(), g = ac.createGain();
      o.frequency.value = f || 520; o.type = 'triangle';
      g.gain.setValueAtTime(0.06, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + (d || 0.08));
      o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + (d || 0.08));
    } catch (e) { /* no audio */ }
  }
  function buzz() { if (navigator.vibrate) navigator.vibrate(12); }
  function pic(m, size) { return window.Look ? Look.svg(m, size) : ''; }
  function moodFace(m) { return m.health < 35 ? '🤒' : m.mood > 70 ? '😊' : m.mood > 45 ? '🙂' : m.mood > 25 ? '😐' : '😟'; }
  function ageName(m) { return m.role || { kid: 'Kid', teen: 'Teen', adult: 'Adult', elder: 'Elder' }[m.age]; }
  function skillTxt(m) { return m.skill ? D.SKILLS[m.skill].icon + ' ' + D.SKILLS[m.skill].name + (m.lvl > 1 ? ' ★' : '') : '— no skill yet'; }
  function relWord(v) { return v >= 60 ? 'Best friends' : v >= 30 ? 'Friends' : v >= 5 ? 'Friendly' : v > -20 ? 'So-so' : v > -50 ? 'Tense' : 'Can\'t stand' ; }
  function relIcon(v) { return v >= 60 ? '💞' : v >= 30 ? '😊' : v >= 5 ? '🙂' : v > -20 ? '😐' : v > -50 ? '😒' : '💢'; }

  // ---------- title ----------
  function renderTitle() {
    show('title');
    var c = $('contBtn');
    if (st && !st.over) {
      var s = BW.site(st);
      c.textContent = '▶ Continue: ' + st.bunker.name + ' · ' + BW.when(st) + ' ' + s.icon;
      c.classList.remove('hidden');
      $('newBtn').textContent = 'New bunker';
      $('newBtn').className = 'ghost';
      c.className = 'big';
    } else {
      c.classList.add('hidden');
      $('newBtn').className = 'big';
    }
    var k = BW.visitShown(data.profile, today());
    $('streakPill').textContent = k ? '🔥 ' + k + (k === 1 ? ' day' : ' days') : '';
  }
  on($('newBtn'), function () {
    if (st && !st.over && !$('newBtn').dataset.sure) { $('newBtn').dataset.sure = 1; $('newBtn').textContent = 'Tap again: start over?'; return; }
    delete $('newBtn').dataset.sure;
    startCreate({ seed: (Math.random() * 4294967295) >>> 0 });
  });
  on($('contBtn'), function () { touch(); persist(); renderGame(); });
  on($('badgeBtn'), function () { badgeSheet(); });

  // ---------- create ----------
  var COLORS = ['#b9ae95', '#9aa58a', '#8f9ea8', '#b29a86', '#a8a39a', '#c2b280', '#7d8b7a', '#a6927a'];
  var BNAMES = ['Shelter One', 'The Cellar', 'Ridge Shelter', 'Station North', 'Hollow Farm', 'Site Bravo', 'The Root Cellar', 'Fallback', 'Oak Hill Shelter', 'The Warren'];
  function startCreate(o) {
    var last = data.profile.me || {};
    setup = { seed: o.seed, daily: o.daily || '', look: last.look || { skin: Look.SKIN[1], hair: Look.HAIR[1], style: 'short', shirt: Look.SHIRT[0], beard: false }, face: '🧑', name: last.name || pickName(), skill: last.skill || null, trait: last.trait || null,
      mode: null, site: null, bname: BNAMES[o.seed % BNAMES.length], color: COLORS[o.seed % COLORS.length] };
    step = 0; renderCreate(); show('create');
  }
  function pickName() { return D.NAMES[Math.floor(Math.random() * D.NAMES.length)]; }
  var STEPS = [
    { q: 'Who are you?', ok: function () { return setup.name.trim(); }, draw: function (b) {
      var me = { name: setup.name, age: 'adult', look: setup.look };
      b.appendChild(el('div', 'preview hero', pic(me, 120)));
      var nb = el('div', 'namebox'), inp = el('input'); inp.maxLength = 14; inp.value = setup.name; inp.setAttribute('aria-label', 'Your name');
      inp.addEventListener('input', function () { setup.name = inp.value; $('createNext').disabled = !setup.name.trim(); });
      var dice = el('button', 'icon', '🎲'); on(dice, function () { setup.name = pickName(); renderCreate(); });
      nb.appendChild(inp); nb.appendChild(dice); b.appendChild(nb);
      function row(label, list, key, swatch) {
        b.appendChild(el('div', 'sect', label));
        var r = el('div', 'swatches');
        list.forEach(function (v) {
          var t = el('button', 'swatch' + (setup.look[key] === v ? ' on' : ''));
          if (swatch) t.style.background = v;
          else { var L2 = {}; for (var k in setup.look) L2[k] = setup.look[k]; L2.style = v; t.className += ' styl'; t.innerHTML = pic({ name: 'x', age: 'adult', look: L2 }, 40); }
          t.setAttribute('aria-label', label);
          on(t, function () { setup.look[key] = v; renderCreate(); });
          r.appendChild(t);
        });
        b.appendChild(r);
      }
      row('Skin', Look.SKIN, 'skin', true);
      row('Hair', Look.HAIR.concat(['#b9b5ae']), 'hair', true);
      row('Hair style', Look.STYLES, 'style', false);
      row('Clothes', Look.SHIRT, 'shirt', true);
      var bd = el('button', 'ghost', setup.look.beard ? 'Beard: yes' : 'Beard: no');
      on(bd, function () { setup.look.beard = !setup.look.beard; renderCreate(); });
      b.appendChild(bd);
    } },
    { q: 'What are you good at?', ok: function () { return setup.skill; }, draw: function (b) {
      var g = el('div', 'tiles three');
      Object.keys(D.SKILLS).forEach(function (k) { var s = D.SKILLS[k]; var t = el('button', 'tile' + (setup.skill === k ? ' on' : ''), '<span>' + s.icon + '</span>' + s.name + '<small>' + s.desc + '</small>'); on(t, function () { setup.skill = k; renderCreate(); }); g.appendChild(t); });
      b.appendChild(g);
    } },
    { q: 'What are you like?', ok: function () { return setup.trait; }, draw: function (b) {
      var g = el('div', 'tiles five');
      Object.keys(D.TRAITS).forEach(function (k) { var s = D.TRAITS[k]; var t = el('button', 'tile face' + (setup.trait === k ? ' on' : ''), '<span>' + s.icon + '</span><small>' + s.name + '</small>'); on(t, function () { setup.trait = k; renderCreate(); }); g.appendChild(t); });
      b.appendChild(g);
      b.appendChild(el('p', 'hint', setup.trait ? D.TRAITS[setup.trait].desc : 'Your crew will love or clash with this.'));
    } },
    { q: 'Who comes with you?', ok: function () { return setup.mode; }, draw: function (b) {
      var g = el('div', 'tiles');
      [['family', '👨‍👩‍👧', 'My family', 'Partner, kid and grandparent. Close, but family squabbles.'],
       ['strangers', '🧑‍🤝‍🧑', 'Strangers', 'Start alone with more money. Pick who joins you.']].forEach(function (x) {
        var t = el('button', 'tile' + (setup.mode === x[0] ? ' on' : ''), '<span>' + x[1] + '</span>' + x[2] + '<small>' + x[3] + '</small>');
        on(t, function () { setup.mode = x[0]; renderCreate(); }); g.appendChild(t);
      });
      b.appendChild(g);
      b.appendChild(el('p', 'hint', 'Either way, more people can join you later.'));
    } },
    { q: 'Where will you dig?', ok: function () { return setup.site; }, draw: function (b) {
      var g = el('div', 'tiles');
      D.SITES.forEach(function (s) {
        var t = el('button', 'tile' + (setup.site === s.id ? ' on' : ''), '<span>' + s.icon + '</span>' + s.name + '<small>' + s.desc + '<br>Budget ' + BW.cash(s.money) + ' · digging ' + BW.cash(s.dig) + ' a room</small>');
        on(t, function () { setup.site = s.id; renderCreate(); }); g.appendChild(t);
      });
      b.appendChild(g);
      b.appendChild(el('p', 'hint', 'Each place has its own dangers. Nobody knows what is coming.'));
    } },
    { q: 'Name your bunker', ok: function () { return setup.bname.trim(); }, draw: function (b) {
      var nb = el('div', 'namebox'), inp = el('input'); inp.maxLength = 18; inp.value = setup.bname; inp.setAttribute('aria-label', 'Bunker name');
      inp.addEventListener('input', function () { setup.bname = inp.value; $('createNext').disabled = !setup.bname.trim(); });
      var dice = el('button', 'icon', '🎲'); on(dice, function () { setup.bname = BNAMES[Math.floor(Math.random() * BNAMES.length)]; renderCreate(); });
      nb.appendChild(inp); nb.appendChild(dice); b.appendChild(nb);
      b.appendChild(el('p', 'hint', 'Wall colour'));
      var sw = el('div', 'swatches');
      COLORS.forEach(function (c) { var s = el('button', 'swatch' + (setup.color === c ? ' on' : '')); s.style.background = c; s.setAttribute('aria-label', 'Colour'); on(s, function () { setup.color = c; renderCreate(); }); sw.appendChild(s); });
      b.appendChild(sw);
      var site = D.SITES.filter(function (s) { return s.id === setup.site; })[0];
      var fam = setup.mode === 'family' ? '+ family of 3' : '';
      b.appendChild(el('div', 'preview', site.icon + ' ' + pic({ name: setup.name, age: 'adult', look: setup.look }, 44) + ' ' + fam));
      b.appendChild(el('p', 'hint', 'It starts as an empty hole. Make it yours.'));
    } }
  ];
  function renderCreate() {
    var s = STEPS[step];
    $('createQ').textContent = s.q;
    $('dailyTag').textContent = setup.daily ? '📅 Daily' : '';
    var dots = $('steps'); dots.innerHTML = '';
    STEPS.forEach(function (_, i) { dots.appendChild(el('i', i <= step ? 'on' : '')); });
    var b = $('createBody'); b.innerHTML = ''; s.draw(b);
    $('createNext').textContent = step === STEPS.length - 1 ? '⛏️ Start digging!' : 'Next ›';
    $('createNext').disabled = !s.ok();
  }
  on($('createNext'), function () {
    if (!STEPS[step].ok()) return;
    if (step < STEPS.length - 1) { step++; renderCreate(); return; }
    data.profile.me = { look: setup.look, name: setup.name.trim(), skill: setup.skill, trait: setup.trait };
    st = BW.newRun({ seed: setup.daily ? DailyRun.seed('burrow', setup.daily) : setup.seed, daily: setup.daily, site: setup.site, mode: setup.mode,
      you: { name: setup.name.trim(), face: setup.face, skill: setup.skill, trait: setup.trait }, bunker: { name: setup.bname.trim(), color: setup.color } });
    st.crew[0].look = setup.look; st.start = today();
    touch(); persist(); renderGame();
    toast('Tap ⛏️ to dig, + to build a room.');
  });
  on($('createBack'), function () { if (step > 0) { step--; renderCreate(); } else renderTitle(); });

  // ---------- game ----------
  function renderGame() {
    if (!st) return renderTitle();
    if (st.over) return renderEnd();
    show('game');
    renderHud(); renderRes(); renderBunker(); renderCrew(); renderDock();
    if (st.queue.length && $('card').classList.contains('hidden')) openCard();
  }
  // ---------- calendar ----------
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function dateOf(days) {
    var d = new Date((st.start || today()) + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + days);
    return d.getUTCDate() + ' ' + MON[d.getUTCMonth()] + ' ' + d.getUTCFullYear();
  }
  function nowDate() {
    if (st.phase === 'prep') return dateOf((st.week - 1) * 7);
    if (st.phase === 'day') return dateOf(BW.PREP_WEEKS * 7 + st.day - 1);
    return dateOf(BW.PREP_WEEKS * 7 + BW.DAYS + (st.season - 1) * 91);
  }
  function months(units) { var n = st.crew.length || 1, m = units * 3 / n; return m >= 1 ? m.toFixed(1) + ' mo' : Math.round(m * 30) + ' d'; }
  function phaseText() {
    if (st.phase === 'prep') return 'PREP WK ' + st.week + '/' + BW.PREP_WEEKS + ' · ' + nowDate();
    if (st.phase === 'day') return 'DAY ' + st.day + '/' + BW.DAYS + ' · ' + nowDate();
    return (BW.surfaceOpen(st) ? 'SURFACE ' : 'SEALED ') + st.season + '/' + BW.SEASONS + ' · ' + BW.seasonName(st.season);
  }
  function renderHud() {
    $('phasePill').textContent = phaseText();
    $('moneyPill').textContent = st.phase === 'prep' ? '💰 ' + BW.cash(st.money) : '🫡 ' + avgTrust() + ' · 🤝 ' + BW.harmony(st);
    var ap = $('apDots'); ap.innerHTML = '';
    if (st.phase === 'prep') { ap.className = 'pill'; ap.textContent = '⏱'.repeat(st.ap) + '·'.repeat(BW.AP - st.ap); ap.title = 'Time left this week'; }
    else { ap.className = ''; }
  }
  function avgTrust() {
    var o = st.crew.slice(1); if (!o.length) return 100;
    return Math.round(o.reduce(function (s, m) { return s + BW.trust(st, m); }, 0) / o.length);
  }
  function powerInfo() {
    var need = BW.count(st, 'tank') + BW.count(st, 'filter') + BW.count(st, 'garden');
    var make = 3 * BW.count(st, 'gen') + (st.built.windmill ? 3 : 0);
    return { need: need, make: make };
  }
  function renderRes() {
    var n = st.crew.length, after = st.phase !== 'prep', p = powerInfo(), r = $('res');
    r.innerHTML = '';
    var cells = [
      ['🥫', st.food + '<small>' + months(st.food) + '</small>', 'Food: ' + st.food + ' of ' + BW.foodCap(st) + ' units, about ' + months(st.food) + ' for ' + n, after && st.food < n * 2],
      ['💧', st.water + '<small>' + months(st.water) + '</small>', 'Water: ' + st.water + ' of ' + BW.waterCap(st) + ' units, about ' + months(st.water) + ' for ' + n, after && st.water < n * 2],
      ['⛽', st.fuel, 'Fuel', after && st.fuel < BW.count(st, 'gen')],
      ['⚡', p.make + '<small>/' + p.need + '</small>', 'Power made / needed', p.need > p.make],
      ['💊', st.meds, 'Medicine', false],
      ['🔩', st.parts, 'Spare parts', false],
      ['🌱', st.seeds, 'Seeds', BW.count(st, 'garden') > 0 && !st.seeds && !st.sown],
      ['🛏️', n + '<small>/' + BW.beds(st) + '</small>', 'People / beds', n > BW.beds(st)]
    ];
    cells.forEach(function (c) { var d = el('div', 'r' + (c[3] ? ' low' : ''), '<span>' + c[0] + '</span>' + c[1]); d.title = c[2]; r.appendChild(d); });
  }
  var ROOM_OF_JOB = { grow: 'garden', cook: 'pantry', fix: 'workshop', heal: 'infirmary', teach: 'library', learn: 'library', host: 'common', rest: 'bunks', forage: 'hatch', build: 'hatch' };
  function renderBunker() {
    var b = $('bunker'); b.innerHTML = '';
    var sky = el('div', 'surface'), d = BW.disaster(st);
    if (st.phase === 'prep') { sky.className += ' prep'; sky.innerHTML = '<span>🌳</span><span>🏡</span><span>' + BW.site(st).icon + '</span><span>🌳</span>'; }
    else if (st.phase === 'day') { sky.className += ' day'; sky.innerHTML = '<div class="weather">' + d.icon.repeat(5) + '</div><span>🌳</span><span>🏚️</span><span>🌳</span>'; }
    else if (!BW.surfaceOpen(st)) { sky.className += ' down'; sky.innerHTML = '<div class="weather">' + d.icon + ' ' + d.icon + '</div><span>🪨</span><span>🏚️</span><span>🪨</span>'; }
    else {
      sky.className += ' up';
      var made = D.PROJECTS.filter(function (x) { return st.built[x.id]; }).map(function (x) { return x.icon; });
      sky.innerHTML = '<span>' + (BW.canGrowUp(st) ? '🌱' : '🪨') + '</span>' + (made.length ? made.map(function (i) { return '<span>' + i + '</span>'; }).join('') : '<span>🏚️</span><span>⛺</span>') + '<span>☀️</span>';
    }
    b.appendChild(sky);
    var g = el('div', 'earth');
    g.style.setProperty('--wall', st.bunker.color);
    var where = {};
    if (st.phase === 'after') st.crew.forEach(function (m) {
      var room = ROOM_OF_JOB[m.job], idx = -1;
      st.cells.forEach(function (c, i) { if (idx < 0 && c.room === room) idx = i; });
      if (idx < 0) st.cells.forEach(function (c, i) { if (idx < 0 && c.room === (m.job === 'host' || m.job === 'teach' ? 'common' : 'bunks')) idx = i; });
      if (idx < 0) idx = 0;
      (where[idx] = where[idx] || []).push('<i title="' + esc(m.name) + '"></i>');
    });
    var budget = (BW.count(st, 'gen') && st.fuel > 0 ? 3 * BW.count(st, 'gen') : 0) + (st.built.windmill ? 3 : 0);
    st.cells.forEach(function (c, i) {
      var cell = el('button', 'cell');
      if (!c.open) {
        if (BW.canDig(st, i)) { cell.className += ' dig'; cell.innerHTML = '⛏️<small>DIG ' + BW.cash(BW.site(st).dig) + '</small>'; on(cell, function () { doAct('dig', { cell: i }); }); }
        else { cell.className += ' rock'; cell.innerHTML = '·'; cell.disabled = true; }
      } else if (!c.room) {
        cell.className += ' open empty';
        on(cell, function () { if (st.phase === 'prep') buildSheet(i); else toast('No more building now. Use what you have!'); });
      } else if (c.room === 'hatch') {
        cell.className += ' hatch'; cell.innerHTML = '🪜<small>Hatch</small>';
        on(cell, function () { roomSheet(i); });
      } else {
        var r = D.ROOMS[c.room];
        cell.className += ' open' + (c.broken ? ' broken' : '') + (i === lastBuilt ? ' new' : '');
        if (r.power && !c.broken) { if (budget > 0) budget--; else cell.className += ' off'; }
        cell.innerHTML = r.icon + '<small>' + r.name + '</small>';
        on(cell, function () { roomSheet(i); });
      }
      if (where[i]) cell.appendChild(el('div', 'who', where[i].join('')));
      g.appendChild(cell);
    });
    lastBuilt = -1;
    b.appendChild(g);
  }
  function renderCrew() {
    var c = $('crew'); c.innerHTML = '';
    st.crew.forEach(function (m) {
      var warn = m.mood < 25 || m.health < 35 || (m.id && BW.trust(st, m) < -30);
      var d = el('button', 'mate' + (warn ? ' warn' : ''));
      d.innerHTML = '<div class="mood">' + moodFace(m) + '</div><div class="f">' + pic(m, 40) + '</div><div class="n">' + esc(m.name) + '</div>' +
        '<div class="bars"><div class="bar h"><i style="width:' + m.health + '%"></i></div><div class="bar m"><i style="width:' + m.mood + '%"></i></div></div>';
      on(d, function () { personSheet(m.id); });
      c.appendChild(d);
    });
  }
  function renderDock() {
    var d = $('dock'); d.innerHTML = '';
    if (st.phase === 'prep') {
      var r = st.rumours[0];
      if (r) {
        var rb = el('div', 'rumour' + (r.kind === 'fact' ? ' fact' : ''), '<b>' + (r.kind === 'fact' ? '✅' : '🗞️') + '</b><span>' + esc(r.text) + '</span>');
        var cb = el('button', '', '🔍 Clues'); on(cb, cluesSheet); rb.appendChild(cb); d.appendChild(rb);
      }
      var acts = el('div', 'acts');
      [['build', '🏗️', 'Build'], ['shop', '🛒', 'Shop'], ['recruit', '🙋', 'Recruit'], ['train', '🎓', 'Train'],
       ['drill', '🚨', 'Drill'], ['scout', '🔭', 'Scout'], ['work', '💼', 'Work'], ['walk', '🚶', 'Walk in']].forEach(function (a) {
        var b = el('button', '', '<span>' + a[1] + '</span>' + a[2]);
        if (a[0] === 'recruit' && st.candidates.length) b.appendChild(el('i', 'dot', String(st.candidates.length)));
        if (['build', 'recruit', 'train', 'drill', 'scout', 'work'].indexOf(a[0]) >= 0 && st.ap < 1) b.disabled = true;
        on(b, function () { dockAct(a[0]); });
        acts.appendChild(b);
      });
      d.appendChild(acts);
      var nx = el('button', 'big', st.week === BW.PREP_WEEKS ? '🌪️ Face the disaster' : 'Next week ▶');
      if (st.ap > 0 && st.week < BW.PREP_WEEKS) nx.textContent = 'Next week ▶ (' + st.ap + ' ⏱ left)';
      on(nx, function () {
        if (st.week === BW.PREP_WEEKS && !nx.dataset.sure) { nx.dataset.sure = 1; nx.textContent = 'Ready? Tap again!'; return; }
        BW.endWeek(st); touch(); persist(); blip(330, 0.2); renderGame();
      });
      d.appendChild(nx);
    } else if (st.phase === 'day') {
      var dz = BW.disaster(st);
      d.appendChild(el('div', 'rumour', '<b>' + dz.icon + '</b><span><b style="font-size:15px">' + dz.name + '</b><br>' + dz.desc + '</span>'));
      if (dz.facts) d.appendChild(el('div', 'fieldnote', '<b>FIELD NOTE</b>' + esc(dz.facts[(st.day - 1) % dz.facts.length])));
      var wk = el('button', 'ghost wide', '🚶 Walk inside'); on(wk, openWalk); d.appendChild(wk);
      var nd = el('button', 'big', st.day === BW.DAYS ? '🌱 The storm passes ▶' : 'Next day ▶');
      on(nd, function () { BW.nextDay(st); touch(); persist(); blip(300, 0.2); renderGame(); });
      d.appendChild(nd);
    } else {
      var up = BW.surfaceOpen(st);
      if (up) {
        var p = D.PROJECTS.filter(function (x) { return x.id === st.target; })[0];
        var gl = el('button', 'goal');
        gl.innerHTML = p ? '<b>' + p.icon + '</b><span>' + p.name + '</span><div class="prog"><i style="width:' + Math.min(100, st.work / p.work * 100) + '%"></i></div><small>' + st.work + '/' + p.work + '</small>'
          : '<b>🏗️</b><span>Pick a project to rebuild with the neighbours ›</span>';
        on(gl, projectSheet); d.appendChild(gl);
      }
      var jl = el('div', 'jobs');
      st.crew.forEach(function (m) {
        var j = D.JOBS[m.job] || D.JOBS.rest, row = el('div', 'job' + (m.mood < 25 && m.id ? ' sulk' : ''));
        var star = m.skill && BW.defaultJob(st, m) === m.job ? ' ⭐' : '';
        row.innerHTML = '<span class="f">' + pic(m, 34) + '</span><div class="nm">' + esc(m.name) + ' ' + moodFace(m) + '<small>' + skillTxt(m) + ' · ' + D.TRAITS[m.trait].icon + ' ' + D.TRAITS[m.trait].name + '</small></div>';
        var jb = el('button', '', j.icon + ' ' + j.name + star);
        on(jb, function () { jobSheet(m.id); });
        row.appendChild(jb);
        jl.appendChild(row);
      });
      d.appendChild(jl);
      var acts2 = el('div', 'acts');
      [['walk', '🚶', 'Walk in'], ['people', '🤝', 'Friends'], ['auto', '🪄', 'Auto jobs'], ['clues', '📋', 'Story']].forEach(function (a) {
        var b = el('button', '', '<span>' + a[1] + '</span>' + a[2]); on(b, function () { dockAct(a[0]); }); acts2.appendChild(b);
      });
      d.appendChild(acts2);
      var ns = el('button', 'big', 'Next season ▶');
      on(ns, function () {
        BW.nextSeason(st); touch(); persist(); blip(300, 0.25);
        if (st.over) { renderEnd(); return; }
        renderGame(); reportCard();
      });
      d.appendChild(ns);
    }
  }
  function doAct(name, a) {
    var r = BW.act(st, name, a);
    toast(r.msg, !r.ok);
    if (r.ok) { touch(); persist(); buzz(); if (name === 'dig') blip(180, 0.15); }
    renderGame();
    return r;
  }
  function dockAct(k) {
    if (k === 'build') {
      var free = -1; st.cells.forEach(function (c, i) { if (free < 0 && c.open && !c.room) free = i; });
      if (free < 0) { toast('Dig a new space first: tap a ⛏️', true); return; }
      buildSheet(free);
    } else if (k === 'shop') shopSheet();
    else if (k === 'recruit') recruitSheet();
    else if (k === 'train') trainSheet();
    else if (k === 'drill' || k === 'scout' || k === 'work') doAct(k);
    else if (k === 'menu') menuSheet();
    else if (k === 'clues') storySheet();
    else if (k === 'walk') openWalk();
    else if (k === 'people') friendsSheet();
    else if (k === 'auto') { autoJobs(); persist(); renderGame(); toast('🪄 Everyone got a job that fits.'); }
  }

  // ---------- walk inside ----------
  function openWalk() {
    $('walk').classList.remove('hidden');
    $('walkTitle').textContent = st.bunker.name + ' · ' + nowDate();
    BunkerWalk.open(st, { canvas: $('walkCanvas'), caption: $('walkCaption'), map: $('walkMap'), rooms: D.ROOMS,
      foodCap: BW.foodCap(st), waterCap: BW.waterCap(st), beds: BW.beds(st), wall: st.bunker.color, up: BW.surfaceOpen(st) });
  }
  function closeWalk() { BunkerWalk.close(); $('walk').classList.add('hidden'); }
  on($('walkClose'), closeWalk);
  [['walkL', -1], ['walkR', 1]].forEach(function (p) {
    var b = $(p[0]);
    b.addEventListener('pointerdown', function (e) { e.preventDefault(); BunkerWalk.hold(p[1], true); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (t) { b.addEventListener(t, function () { BunkerWalk.hold(p[1], false); }); });
  });

  // ---------- sheets ----------
  function sheet(title, fill) {
    $('sheetTitle').textContent = title;
    var b = $('sheetBody'); b.innerHTML = ''; fill(b);
    $('sheet').classList.remove('hidden');
  }
  function closeSheet() { $('sheet').classList.add('hidden'); }
  on($('sheetClose'), closeSheet);
  $('sheet').addEventListener('click', function (e) { if (e.target === $('sheet')) closeSheet(); });
  function item(icon, name, sub, right, cb, disabled) {
    var b = el('button', 'item', '<span>' + icon + '</span><div>' + name + '<small>' + sub + '</small></div>' + (right ? '<b>' + right + '</b>' : ''));
    if (disabled) b.disabled = true;
    if (cb) on(b, cb);
    return b;
  }

  function buildSheet(cell) {
    sheet('Build a room (1 ⏱)', function (b) {
      b.appendChild(el('p', 'hint', '💰 ' + BW.cash(st.money) + ' · ⏱ ' + st.ap + ' left this week'));
      var l = el('div', 'list');
      D.ROOM_ORDER.forEach(function (id) {
        var r = D.ROOMS[id], have = BW.count(st, id, true);
        var no = (!r.multi && have) || st.money < r.cost || st.ap < 1;
        l.appendChild(item(r.icon, r.name + (have ? ' <small style="display:inline">· have ' + have + '</small>' : ''), r.desc + (r.power ? ' Needs ⚡1.' : ''), BW.cash(r.cost), function () {
          var res = BW.act(st, 'build', { cell: cell, room: id });
          toast(res.msg, !res.ok);
          if (res.ok) { lastBuilt = cell; touch(); persist(); blip(660, 0.12); closeSheet(); renderGame(); }
        }, no));
      });
      b.appendChild(l);
    });
  }
  function shopSheet() {
    sheet('Shop', function (b) {
      var top = el('p', 'hint', ''); b.appendChild(top);
      var l = el('div', 'list'); b.appendChild(l);
      function draw() {
        top.innerHTML = '💰 ' + BW.cash(st.money) + ' · 🥫 ' + st.food + '/' + BW.foodCap(st) + ' · 💧 ' + st.water + '/' + BW.waterCap(st) + '<br>Shopping takes no time.';
        l.innerHTML = '';
        D.SHOP.forEach(function (it) {
          var k = Object.keys(it.give)[0];
          l.appendChild(item(it.icon, it.name, (it.unit || '+' + it.give[k] + ' ' + k) + ' · have ' + st[k] + ' ' + k, BW.cash(it.cost), function () {
            var res = BW.act(st, 'shop', { item: it.id });
            toast(res.msg, !res.ok);
            if (res.ok) { touch(); persist(); blip(780, 0.06); renderRes(); renderHud(); draw(); }
          }, st.money < it.cost));
        });
      }
      draw();
    });
  }
  function candidateCard(c) {
    var friends = [], clash = [];
    st.crew.forEach(function (m) { var v = BW.compat(c, m); if (v > 0) friends.push(esc(m.name)); if (v < 0) clash.push(esc(m.name)); });
    var gift = c.gift ? Object.keys(c.gift).map(function (k) { return k === 'money' ? BW.cash(c.gift[k]) : c.gift[k] + ' ' + k; }).join(', ') : '';
    return '<b>' + esc(c.name) + '</b> · ' + ageName(c) + '<small>' + skillTxt(c) + ' · ' + D.TRAITS[c.trait].icon + ' ' + D.TRAITS[c.trait].name +
      (gift ? '<br>🎁 Brings ' + gift : '') + (friends.length ? '<br>🙂 Gets on with ' + friends.join(', ') : '') + (clash.length ? '<br>💢 Clashes with ' + clash.join(', ') : '') + '</small>';
  }
  function recruitSheet() {
    sheet('Who joins you? (1 ⏱)', function (b) {
      b.appendChild(el('p', 'hint', 'New faces every week. More hands, more mouths, more feelings. 🛏️ ' + st.crew.length + '/' + BW.beds(st) + ' beds'));
      var l = el('div', 'list');
      if (!st.candidates.length) l.appendChild(el('p', 'hint', 'Nobody else this week.'));
      st.candidates.forEach(function (c, i) {
        var bt = el('button', 'item', '<span>' + pic(c, 40) + '</span><div>' + candidateCard(c) + '</div><b>Join</b>');
        if (st.ap < 1) bt.disabled = true;
        on(bt, function () { var r = BW.act(st, 'recruit', { i: i }); toast(r.msg, !r.ok); if (r.ok) { touch(); persist(); closeSheet(); renderGame(); } });
        l.appendChild(bt);
      });
      b.appendChild(l);
    });
  }
  function trainSheet() {
    sheet('Train someone (' + BW.cash(60) + ', 1 ⏱)', function (b) {
      b.appendChild(el('p', 'hint', 'A trained person does twice the work. Experts get a ★.'));
      var l = el('div', 'list');
      st.crew.forEach(function (m) {
        if (m.age === 'kid') return;
        if (m.skill) {
          l.appendChild(item(pic(m, 36), esc(m.name), skillTxt(m), m.lvl >= 2 ? '★' : 'Train', function () {
            var r = BW.act(st, 'train', { id: m.id }); toast(r.msg, !r.ok); if (r.ok) { touch(); persist(); closeSheet(); renderGame(); }
          }, m.lvl >= 2 || st.ap < 1 || st.money < 60));
        } else {
          var box = el('div', 'item', '<span>' + pic(m, 36) + '</span><div>' + esc(m.name) + '<small>Pick a skill to learn</small></div>');
          l.appendChild(box);
          var g = el('div', 'grid3');
          Object.keys(D.SKILLS).forEach(function (k) {
            var c = el('button', 'chip', '<span>' + D.SKILLS[k].icon + '</span>' + D.SKILLS[k].name);
            if (st.ap < 1 || st.money < 60) c.disabled = true;
            on(c, function () { var r = BW.act(st, 'train', { id: m.id, skill: k }); toast(r.msg, !r.ok); if (r.ok) { touch(); persist(); closeSheet(); renderGame(); } });
            g.appendChild(c);
          });
          l.appendChild(g);
        }
      });
      b.appendChild(l);
    });
  }
  function cluesSheet() {
    sheet('What is coming?', function (b) {
      b.appendChild(el('p', 'hint', '🔭 Scout or build a 📻 radio to rule disasters out. Rumours can be wrong!'));
      var g = el('div', 'clues');
      D.DISASTERS.forEach(function (d) { g.appendChild(el('div', st.possible.indexOf(d.id) < 0 ? 'out' : '', '<span>' + d.icon + '</span>' + d.name)); });
      b.appendChild(g);
      b.appendChild(el('div', 'sect', 'News and clues'));
      var s = el('div', 'story');
      st.rumours.forEach(function (r) { s.appendChild(el('div', '', '<em>W' + r.week + '</em>' + (r.kind === 'fact' ? '✅ ' : '🗞️ ') + esc(r.text))); });
      b.appendChild(s);
    });
  }
  function roomSheet(i) {
    var c = st.cells[i];
    if (c.room === 'hatch') {
      sheet('🪜 The hatch', function (b) {
        b.appendChild(el('p', 'hint', st.phase === 'after' && BW.surfaceOpen(st) ? 'Open! Foragers and builders go up here.' :
          st.phase === 'prep' ? 'Your way in. Tap ⛏️ next to an open room to dig more space.' : 'Shut tight. It is not safe up top yet.'));
      });
      return;
    }
    var r = D.ROOMS[c.room];
    sheet(r.icon + ' ' + r.name, function (b) {
      b.appendChild(el('p', 'hint', r.desc));
      if (c.broken) b.appendChild(el('p', 'hint', '💥 Broken! Give someone the 🔧 Fix job. Repairs use 🔩 parts unless a fixer does it.'));
      if (r.power) b.appendChild(el('p', 'hint', '⚡ Needs power from a generator with fuel.'));
      var who = st.phase === 'after' ? st.crew.filter(function (m) { return ROOM_OF_JOB[m.job] === c.room; }) : [];
      if (who.length) b.appendChild(el('p', 'hint', 'Working here: ' + who.map(function (m) { return esc(m.name); }).join(', ')));
    });
  }
  function personSheet(id) {
    var m = BW.member(st, id); if (!m) return;
    sheet(m.name, function (b) {
      var p = el('div', 'person');
      p.innerHTML = '<div class="f">' + pic(m, 88) + '</div>' + '<div class="tags"><span>' + ageName(m) + (m.id === 0 ? ' · You' : '') + '</span><span>' + skillTxt(m) + '</span><span>' +
        D.TRAITS[m.trait].icon + ' ' + D.TRAITS[m.trait].name + '</span></div><p class="hint">' + D.TRAITS[m.trait].desc + '</p>';
      b.appendChild(p);
      var bars = el('div', '');
      bars.innerHTML = '<div class="relrow"><span class="f">❤️</span><span class="nm">Health ' + m.health + '</span><div class="bar h" style="flex:1;height:10px"><i style="width:' + m.health + '%"></i></div></div>' +
        '<div class="relrow"><span class="f">' + moodFace(m) + '</span><span class="nm">Mood ' + m.mood + '</span><div class="bar m" style="flex:1;height:10px"><i style="width:' + m.mood + '%"></i></div></div>';
      b.appendChild(bars);
      if (m.learn > 0) b.appendChild(el('p', 'hint', '🧠 Learning: ' + Math.round(m.learn / 4 * 100) + '%'));
      b.appendChild(el('div', 'sect', m.id === 0 ? 'How the crew sees you' : 'Feelings about the others'));
      st.crew.filter(function (q) { return q.id !== m.id; }).sort(function (a, c) { return BW.rel(st, m.id, c.id) - BW.rel(st, m.id, a.id); }).forEach(function (q) {
        b.appendChild(relRow(q, BW.rel(st, m.id, q.id), q.id === 0 ? ' (trust)' : ''));
      });
      if (st.phase === 'after' && m.id !== undefined) {
        var jb = el('button', 'big', 'Job: ' + D.JOBS[m.job].icon + ' ' + D.JOBS[m.job].name + ' ›');
        jb.style.marginTop = '10px'; jb.style.width = '100%';
        on(jb, function () { jobSheet(m.id); }); b.appendChild(jb);
      }
    });
  }
  function relRow(q, v, extra) {
    var r = el('div', 'relrow');
    var w = Math.abs(v) / 2;
    r.innerHTML = '<span class="f">' + pic(q, 26) + '</span><span class="nm">' + esc(q.name) + (extra || '') + '</span><div class="relbar"><i class="' + (v >= 0 ? 'pos' : 'neg') + '" style="width:' + w + '%"></i></div><span>' + relIcon(v) + '</span>';
    r.title = relWord(v) + ' (' + v + ')';
    return r;
  }
  function friendsSheet() {
    sheet('🤝 Who gets on with whom', function (b) {
      b.appendChild(el('p', 'hint', 'Harmony ' + BW.harmony(st) + '. Hosts (🕊️ job) mend the worst friendships. A 🛋️ common room and 🎧 nook help.'));
      var ps = [];
      for (var i = 0; i < st.crew.length; i++) for (var j = i + 1; j < st.crew.length; j++) ps.push([st.crew[i], st.crew[j], BW.rel(st, st.crew[i].id, st.crew[j].id)]);
      ps.sort(function (a, c) { return a[2] - c[2]; });
      b.appendChild(el('div', 'sect', 'Trouble first'));
      ps.forEach(function (p) {
        var r = el('div', 'relrow');
        var w = Math.abs(p[2]) / 2;
        r.innerHTML = '<span class="f">' + pic(p[0], 24) + pic(p[1], 24) + '</span><span class="nm">' + esc(p[0].name) + ' & ' + esc(p[1].name) + '</span><div class="relbar"><i class="' + (p[2] >= 0 ? 'pos' : 'neg') + '" style="width:' + w + '%"></i></div><span>' + relIcon(p[2]) + '</span>';
        b.appendChild(r);
      });
    });
  }
  function jobSheet(id) {
    var m = BW.member(st, id); if (!m) return;
    sheet(m.name + ': job this season', function (b) {
      b.appendChild(el('p', 'hint', skillTxt(m) + ' · ⭐ = their skill. ' + (m.jobRun >= 3 && m.job !== 'rest' ? 'Getting bored of the same job!' : '')));
      var g = el('div', 'list');
      D.JOB_ORDER.forEach(function (k) {
        var j = D.JOBS[k], ok = BW.jobOk(st, m, k), star = m.skill && BW.defaultJob(st, m) === k ? ' ⭐' : '';
        var why = !ok ? (j.surface ? 'Only when it is safe up top.' : 'Not for kids.') : j.desc;
        var it = item(j.icon, j.name + star, why, m.job === k ? '✓' : '', function () {
          BW.setJob(st, m.id, k); persist(); closeSheet(); renderGame();
        }, !ok);
        if (m.job === k) it.classList.add('on');
        g.appendChild(it);
      });
      b.appendChild(g);
    });
  }
  function autoJobs() {
    var slots = BW.count(st, 'garden'), growers = 0, up = BW.surfaceOpen(st), outside = BW.canGrowUp(st), hosts = 0;
    var broken = st.cells.some(function (c) { return c.broken; }), fixers = 0;
    st.crew.slice().sort(function (a, b) { return (b.skill === 'grower') - (a.skill === 'grower'); }).forEach(function (m) {
      var j = BW.defaultJob(st, m);
      if (m.health < 40 && m.age !== 'kid') j = 'rest';
      else if (j === 'grow' && growers >= slots && !outside) j = 'cook';
      else if (j === 'rest' || (j === 'fix' && !broken && fixers >= 1 && !BW.has(st, 'workshop'))) {
        if (growers < slots || (outside && growers < 3)) j = 'grow';
        else if (up) j = st.food < st.crew.length * 2 ? 'forage' : 'build';
        else if (broken && fixers < 1) j = 'fix';
        else j = hosts < 1 ? 'host' : 'cook';
      }
      if (j === 'grow') growers++; if (j === 'fix') fixers++; if (j === 'host') hosts++;
      if (!BW.jobOk(st, m, j)) j = m.age === 'kid' ? 'learn' : 'rest';
      BW.setJob(st, m.id, j);
    });
    if (up && !st.target) { var p = D.PROJECTS.filter(function (x) { return !st.built[x.id]; })[0]; if (p) BW.setTarget(st, p.id); }
  }
  function projectSheet() {
    sheet('🏗️ Rebuild with the neighbours', function (b) {
      b.appendChild(el('p', 'hint', 'People on the 🏗️ Rebuild job add work. When the bar is full and you have the materials, it is built.'));
      var l = el('div', 'list');
      D.PROJECTS.forEach(function (p) {
        var cost = Object.keys(p.cost).map(function (k) { return p.cost[k] + ' ' + k; }).join(', ');
        var it = item(p.icon, p.name + (st.built[p.id] ? ' ✅' : ''), p.desc + '<br>Work ' + p.work + ' · ' + cost, st.target === p.id ? '✓' : '', function () {
          var r = BW.setTarget(st, p.id); toast(r.msg, !r.ok); persist(); closeSheet(); renderGame();
        }, !!st.built[p.id]);
        if (st.target === p.id) it.classList.add('on');
        l.appendChild(it);
      });
      b.appendChild(l);
    });
  }
  function storySheet() {
    sheet('📋 Your story so far', function (b) {
      var d = BW.disaster(st);
      if (st.phase !== 'prep') b.appendChild(el('p', 'hint', d.icon + ' ' + d.name + ' · ' + BW.site(st).icon + ' ' + BW.site(st).name));
      if (st.left.length) b.appendChild(el('p', 'hint', '🎒 Left: ' + st.left.map(function (x) { return esc(x.name); }).join(', ')));
      var s = el('div', 'story');
      st.log.slice().reverse().forEach(function (l) { s.appendChild(el('div', '', '<em>' + esc(l.t) + '</em>' + esc(l.text))); });
      b.appendChild(s);
    });
  }
  function menuSheet() {
    sheet('☰ Menu', function (b) {
      var l = el('div', 'list');
      l.appendChild(item('📋', 'Story so far', 'Everything that happened', '', storySheet));
      if (st.phase === 'prep') l.appendChild(item('🔍', 'Clues', 'What disaster is coming?', '', cluesSheet));
      l.appendChild(item('🤝', 'Friendships', 'Who gets on with whom', '', friendsSheet));
      l.appendChild(item('📖', 'How to play', 'The short version', '', helpSheet));
      l.appendChild(item('🏅', 'Badges', 'Kept between runs', '', badgeSheet));
      var snd = item(data.sound ? '🔊' : '🔇', 'Sound', data.sound ? 'On' : 'Off', '', function () { data.sound = !data.sound; persist(); menuSheet(); });
      snd.setAttribute('data-sound', ''); // shared/settings.js
      l.appendChild(snd);
      l.appendChild(item('🏠', 'Title screen', 'Your bunker is saved', '', function () { closeSheet(); renderTitle(); }));
      var gu = item('🏳️', 'Give up this run', 'Ends the run and counts your score now', '', function () {
        if (!gu.dataset.sure) { gu.dataset.sure = 1; gu.querySelector('small').textContent = 'Tap again to end the run'; return; }
        closeSheet(); BW.finish(st, 'quit'); persist(); renderEnd();
      });
      l.appendChild(gu);
      b.appendChild(l);
    });
  }
  function helpSheet() {
    sheet('📖 How to play', function (b) {
      var s = el('div', 'list');
      [['🧰', 'Prep (12 weeks)', 'Each week you have 3 ⏱. Dig ⛏️, build rooms, recruit, train, drill, scout. Shopping is free.'],
       ['🌪️', 'Disaster (6 days)', 'One crisis a day. Rooms, skills and supplies unlock better choices.'],
       ['🌱', 'Living on (16 seasons)', 'Give everyone a job. Food, water, power and health all matter.'],
       ['🤝', 'People', 'Feelings matter most. Settle fights, host game nights, keep trust. Unhappy people stop working and leave.'],
       ['🌤️', 'Up top', 'When it is safe, forage and rebuild the valley with the neighbours.']].forEach(function (x) { s.appendChild(item(x[0], x[1], x[2], '', null)); });
      b.appendChild(s);
    });
  }
  function badgeSheet() {
    sheet('🏅 Badges', function (b) {
      var pr = data.profile;
      b.appendChild(el('p', 'hint', pr.runs + ' runs · best ' + pr.best + ' · 🔥 best streak ' + pr.visit.best));
      var g = el('div', 'grid3');
      D.BADGES.forEach(function (x) {
        var c = el('div', 'chip' + (pr.badges[x.id] ? '' : ' locked'), '<span>' + x.icon + '</span>' + x.name + '<br><small style="font-weight:500">' + x.desc + '</small>');
        g.appendChild(c);
      });
      b.appendChild(g);
      b.appendChild(el('div', 'sect', 'Disasters survived'));
      var c2 = el('div', 'clues');
      D.DISASTERS.forEach(function (d) { c2.appendChild(el('div', pr.survived[d.id] ? '' : 'out', '<span>' + d.icon + '</span>' + d.name)); });
      b.appendChild(c2);
    });
  }

  // ---------- cards ----------
  var TAGS = { social: '👥 Your people', day: '🌪️ Disaster', season: '📅 This season', intro: '' };
  function openCard() {
    var c = BW.current(st);
    if (!c) { closeCard(); return; }
    var box = $('cardBox'); box.innerHTML = '';
    $('card').classList.remove('hidden');
    blip(c.kind === 'social' ? 440 : 260, 0.15);
    var tag = c.kind === 'day' ? BW.disaster(st).icon + ' Day ' + st.day : TAGS[c.kind];
    if (tag) box.appendChild(el('div', 'tag', tag));
    if (c.a && c.b) {
      var v = BW.rel(st, c.a.id, c.b.id);
      box.appendChild(el('div', 'duo', personBit(c.a) + '<div class="relm"><b>' + relIcon(v) + '</b>' + relWord(v) + '</div>' + personBit(c.b)));
    } else if (c.a) {
      box.appendChild(el('div', 'duo', personBit(c.a) + '<div class="relm"><b>' + c.icon + '</b>' + moodFace(c.a) + ' mood ' + c.a.mood + '</div>'));
    } else box.appendChild(el('div', 'ic', c.icon));
    if (c.title) box.appendChild(el('h3', '', esc(c.title)));
    box.appendChild(el('p', 't', esc(c.text)));
    var os = el('div', 'opts');
    c.opts.forEach(function (o, k) {
      var needs = needText(o.need), sub = [];
      if (needs.has) sub.push('Needs ' + needs.has);
      if (needs.uses) sub.push('Uses ' + needs.uses);
      if (o.chance !== null) sub.push((o.talk ? '🕊️ ' : '🎲 ') + o.chance + '% chance');
      var b = el('button', 'opt', '<span>' + o.icon + '</span><div>' + esc(o.label) + (o.ok ? (sub.length ? '<small>' + sub.join(' · ') + '</small>' : '') : '<small>🔒 ' + esc(o.why) + '</small>') + '</div>');
      b.disabled = !o.ok;
      on(b, function () { answer(k); });
      os.appendChild(b);
    });
    box.appendChild(os);
    box.scrollTop = 0;
  }
  function personBit(m) { return '<div class="p"><span>' + pic(m, 64) + '</span>' + esc(m.name) + '<small>' + D.TRAITS[m.trait].icon + ' ' + D.TRAITS[m.trait].name + '</small></div>'; }
  function needText(n) {
    var has = [], uses = [];
    if (n.room) has.push(D.ROOMS[n.room].icon + ' ' + D.ROOMS[n.room].name.toLowerCase());
    if (n.power) has.push('⚡');
    if (n.skill) has.push(D.SKILLS[n.skill].icon + ' ' + D.SKILLS[n.skill].name.toLowerCase());
    var icons = { food: '🥫', water: '💧', fuel: '⛽', meds: '💊', parts: '🔩', seeds: '🌱' };
    Object.keys(icons).forEach(function (k) { if (n[k]) uses.push(n[k] + icons[k]); });
    if (n.money) uses.push(BW.cash(n.money));
    return { has: has.join(' '), uses: uses.join(' ') };
  }
  function answer(k) {
    var c = BW.current(st), r = BW.choose(st, k);
    if (!r.ok) { toast(r.msg, true); return; }
    touch(); persist(); buzz();
    if (c.kind === 'intro') { next(); return; }
    var box = $('cardBox'); box.innerHTML = '';
    box.appendChild(el('div', 'ic', c.opts[k].icon));
    box.appendChild(el('p', 't', esc(r.text)));
    var fx = el('div', 'fx');
    r.fx.filter(function (x) { return x !== '🍀' && x !== '🎲'; }).forEach(function (x) { fx.appendChild(el('span', '', esc(x))); });
    if (r.fx.indexOf('🍀') >= 0) fx.insertBefore(el('span', '', '🍀 Lucky!'), fx.firstChild);
    box.appendChild(fx);
    var ok = el('button', 'big', st.queue.length ? 'Next ›' : 'OK');
    on(ok, next);
    box.appendChild(ok);
    renderRes(); renderCrew(); renderHud();
  }
  function next() {
    if (st.queue.length) openCard();
    else { closeCard(); renderGame(); }
  }
  function closeCard() { $('card').classList.add('hidden'); }
  function reportCard() {
    var rp = st.report; if (!rp) return;
    var box = $('cardBox'); box.innerHTML = '';
    $('card').classList.remove('hidden');
    box.appendChild(el('div', 'tag', '📅 Season report'));
    box.appendChild(el('h3', '', rp.name));
    var dl = el('div', 'deltas');
    [['food', '🥫'], ['water', '💧'], ['fuel', '⛽'], ['parts', '🔩'], ['meds', '💊']].forEach(function (x) {
      var v = rp.delta[x[0]];
      dl.appendChild(el('div', v > 0 ? 'up' : v < 0 ? 'down' : '', '<span>' + x[1] + '</span>' + (v > 0 ? '+' : '') + v));
    });
    box.appendChild(dl);
    var ls = el('div', 'lines');
    (rp.lines.length ? rp.lines : ['😌 A quiet season.']).forEach(function (l) { ls.appendChild(el('div', '', esc(l))); });
    box.appendChild(ls);
    var ok = el('button', 'big', st.queue.length ? 'See what happens ›' : 'OK');
    on(ok, function () { if (st.queue.length) openCard(); else { closeCard(); renderGame(); } });
    box.appendChild(ok);
    st.report = null; persist();
  }

  // ---------- end ----------
  function renderEnd() {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    closeCard(); closeSheet();
    show('end');
    var e = st.end, b = $('endBody'); b.innerHTML = '';
    if (!st.awarded) {
      if (window.Leaderboard && Leaderboard.season) Leaderboard.season({ score: st.end.score });
      st.awarded = BW.award(data.profile, st, today());
      persist();
    }
    var d = BW.disaster(st), s = BW.site(st);
    var top = el('div', 'endtop');
    top.innerHTML = '<div class="stars">' + ('⭐'.repeat(e.stars) || '🕳️') + '</div><div class="score">' + e.score + '</div><h2>' + esc(e.title) + '</h2>' +
      '<p class="hint">' + d.icon + ' ' + d.name + ' · ' + s.icon + ' ' + s.name + ' · ' + esc(st.bunker.name) + '</p>';
    b.appendChild(top);
    if (e.why === 'sick') b.appendChild(el('p', 'hint', '🚑 You got too ill and were taken to the rescue camp. Your crew carries on without you.'));
    b.appendChild(el('div', 'crewline', st.crew.map(function (m) { return '<span title="' + esc(m.name) + '">' + pic(m, 44) + '</span>'; }).join('')));
    if (st.left.length) b.appendChild(el('p', 'hint', '🎒 ' + st.left.map(function (x) { return esc(x.name); }).join(', ') + ' left along the way.'));
    var names = { crew: '👥 People', health: '❤️ Health', mood: '🙂 Mood', harmony: '🤝 Harmony', community: '🏘️ Community', kindness: '🤗 Kindness', projects: '🏗️ Projects', pets: '🐾 Pets' };
    var p = el('div', 'parts');
    Object.keys(e.parts).forEach(function (k) { p.appendChild(el('div', '', '<span>' + names[k] + '</span><b>' + e.parts[k] + '</b>')); });
    b.appendChild(p);
    if (st.awarded && st.awarded.length) {
      b.appendChild(el('div', 'sect', 'New badges'));
      var nb = el('div', 'newbadges');
      st.awarded.forEach(function (id) { var x = D.BADGES.filter(function (y) { return y.id === id; })[0]; nb.appendChild(el('div', '', '<span>' + x.icon + '</span>' + x.name)); });
      b.appendChild(nb);
    }
    var share = el('button', 'ghost', '📤 Share your story');
    on(share, function () {
      var text = BW.shareText(st, location.href.split('#')[0]);
      if (navigator.share) navigator.share({ text: text }).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { toast('Copied!'); });
    });
    b.appendChild(share);
    if (st.daily && window.DailyRun) DailyRun.finish('burrow', st.daily, e.score, b);
    b.appendChild(el('div', 'sect', 'Your story'));
    var sto = el('div', 'story');
    st.log.forEach(function (l) { sto.appendChild(el('div', '', '<em>' + esc(l.t) + '</em>' + esc(l.text))); });
    b.appendChild(sto);
    var again = el('button', 'big', '⛏️ Dig a new bunker');
    again.style.marginTop = '10px';
    on(again, function () { st = null; persist(); startCreate({ seed: (Math.random() * 4294967295) >>> 0 }); });
    b.appendChild(again);
    var home = el('button', 'ghost', '🏠 Title');
    on(home, function () { st = null; persist(); renderTitle(); });
    b.appendChild(home);
  }

  // ---------- start ----------
  if (window.DailyRun) {
    DailyRun.mount({ game: 'burrow', title: 'Burrow', url: location.href.split('#')[0], after: $('contBtn'), label: 'Daily bunker', btnClass: 'ghost',
      onPlay: function (seed, key) {
        if (st && !st.over && st.daily === key) { renderGame(); return; }
        startCreate({ seed: seed, daily: key });
      } });
  }
  if (st && st.over) { st = null; persist(); }
  renderTitle();
})();
