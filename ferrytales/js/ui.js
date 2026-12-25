/*
 * Ferry Tales: page, touch and animation code.
 */
(function () {
  'use strict';

  var E = window.FerryEngine, LV = window.FerryLevels, R = window.FerryRules;
  var STORY = window.FerryStory, Store = window.FerryStorage, A = window.FerryAudio, SC = window.FerryScene;

  var $ = function (id) { return document.getElementById(id); };
  var save;
  var page = 'river';
  var play = null;       // the puzzle being played
  var layout = null;
  var tokenEls = [];
  var bubbleTimer = 0, lastAction = 0, lastChatter = 0;
  var RIBBONS = ['#e0574a', '#3d8fd1', '#3aa35b', '#9b59b6', '#e59a1f'];
  var ROW_MS = 1200;

  // ---------- helpers ----------

  function persist() { Store.save(JSON.stringify(save)); }
  function today() { return R.dayKey(new Date()); }
  function hourNow() { var d = new Date(); return d.getHours() + d.getMinutes() / 60; }
  function monthSeason() { var m = new Date().getMonth(); return m <= 1 || m === 11 ? 'winter' : m <= 4 ? 'spring' : m <= 7 ? 'summer' : 'autumn'; }
  function emoji(k) { return Animals.svg(E.KINDS[k].e); }   // drawn, the same on every phone (shared/animals.js)
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }
  function starsHtml(n) { var s = ''; for (var i = 0; i < 3; i++) s += i < n ? '★' : '<span class="off">★</span>'; return s; }
  function chapterOf(id) { for (var i = 0; i < LV.CHAPTERS.length; i++) if (LV.CHAPTERS[i].id === id) return LV.CHAPTERS[i]; return null; }

  function toast(text, cls) {
    var el = document.createElement('div');
    el.className = 'toast' + (cls ? ' ' + cls : '');
    el.textContent = text;
    $('toasts').appendChild(el);
    setTimeout(function () { el.classList.add('out'); }, 2600);
    setTimeout(function () { el.remove(); }, 3500);
  }

  function bump(id) { var el = $(id); el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }

  function modal(title, html, buttons) {
    $('modal-title').textContent = title;
    $('modal-body').innerHTML = html;
    var box = $('modal-buttons');
    box.innerHTML = '';
    (buttons || [{ text: 'OK' }]).forEach(function (b) {
      var el = document.createElement('button');
      el.className = 'btn' + (b.ghost ? ' ghost' : '');
      el.textContent = b.text;
      el.onclick = function () { A.tap(); closeModal(); if (b.fn) b.fn(); };
      box.appendChild(el);
    });
    $('modal').classList.remove('hidden');
  }
  function closeModal() { $('modal').classList.add('hidden'); }

  // ---------- top bar ----------

  function renderTop() {
    $('v-stars').textContent = '⭐ ' + R.totalStars(save);
    $('v-gifts').textContent = '🧺 ' + save.gifts;
    $('btn-sound').textContent = save.sound ? '🔔' : '🔕';
    $('btn-music').textContent = save.music ? '🎵 Music on' : '🎵 Music off';
    var waiting = 0, now = Date.now();
    R.VILLAGE.forEach(function (b) { waiting += R.waiting(save, b.id, now); });
    $('village-dot').classList.toggle('hidden', !waiting && !R.VILLAGE.some(function (b) { return R.canBuild(save, b.id); }));
  }

  // ---------- river page ----------

  function renderRiver() {
    renderDaily();
    var box = $('chapters');
    box.innerHTML = '';
    var next = R.nextLevel(save);
    var total = R.totalStars(save);
    LV.CHAPTERS.forEach(function (c) {
      var open = R.chapterOpen(save, c.id);
      var sec = document.createElement('div');
      sec.className = 'chapter' + (open ? '' : ' locked');
      var lv = LV.LEVELS.filter(function (l) { return l.chapter === c.id; });
      var got = lv.reduce(function (a, l) { return a + (save.stars[l.id] || 0); }, 0);
      sec.innerHTML = '<div class="chapter-head"><span class="icon">' + c.icon + '</span><h2>' + c.name + '</h2><span class="sub">' + esc(c.title) + ' · ' + got + '/' + lv.length * 3 + ' ★</span></div>' +
        (open ? '<p class="chapter-text">' + esc(c.text) + '</p>' : '<p class="lock-note">🔒 Opens at ' + c.needStars + ' ★ (you have ' + total + ')</p>');
      var grid = document.createElement('div');
      grid.className = 'levels';
      lv.forEach(function (l, i) {
        var b = document.createElement('button');
        var canPlay = R.levelOpen(save, l.id);
        b.className = 'level' + (next && next.id === l.id ? ' next' : '');
        b.disabled = !canPlay;
        b.innerHTML = '<span class="num">' + (i + 1) + '</span><span class="who">' + uniq(l.cast).map(emoji).join('') + '</span>' +
          '<span class="lname">' + esc(l.name) + '</span><span class="stars">' + starsHtml(save.stars[l.id] || 0) + '</span>';
        b.onclick = function () { A.tap(); openPuzzle(l, { season: c.id }); };
        grid.appendChild(b);
      });
      sec.appendChild(grid);
      box.appendChild(sec);
    });
    var line = next ? 'Next on the jetty: ' + next.name : (total >= LV.LEVELS.length * 3 ? 'Every crossing perfect. The river is proud of you.' : 'Every crossing done. Can you make them all perfect?');
    $('river-line').textContent = line;
  }

  function renderDaily() {
    var key = today();
    var def = R.dailyPuzzle(key);
    var done = save.daily.last === key;
    var stars = save.daily.stars[key] || 0;
    var streak = R.currentStreak(save, key);
    var box = $('daily');
    box.innerHTML = '<span class="label">Today’s crossing</span>' +
      '<span class="name">' + esc(def.name) + '</span>' +
      '<span class="cast">' + uniq(def.cast).map(emoji).join('') + '</span>' +
      '<span class="meta">' + (done ? 'Done ' + starsHtml(stars) + ' · ' : 'New puzzle every day · ') +
      (streak ? '🕯️ ' + streak + ' day' + (streak > 1 ? 's' : '') + ' in a row' : 'start a streak') + '</span>';
    var b = document.createElement('button');
    b.className = 'btn' + (done ? ' done' : '');
    b.setAttribute('data-daily', ''); // glows when the arcade's "Today's challenges" leads here (shared/mailbox.js)
    b.textContent = done ? (stars < 3 ? 'Again' : 'Replay') : 'Play';
    b.onclick = function () { A.tap(); openPuzzle(def, { season: monthSeason(), daily: key }); };
    box.appendChild(b);
  }

  // ---------- village page ----------

  function renderVillage() {
    var now = Date.now();
    var waiting = 0;
    R.VILLAGE.forEach(function (b) { waiting += R.waiting(save, b.id, now); });
    var c = $('collect');
    c.classList.toggle('hidden', !waiting);
    if (waiting) {
      c.innerHTML = '<span>Gifts are waiting in the village: <b>🧺 ' + waiting + '</b></span>';
      var btn = document.createElement('button');
      btn.className = 'btn'; btn.textContent = 'Collect';
      btn.onclick = collect;
      c.appendChild(btn);
    }
    var box = $('buildings');
    box.innerHTML = '';
    R.VILLAGE.forEach(function (b) {
      var row = document.createElement('div');
      var built = !!save.built[b.id];
      row.className = 'item' + (built ? ' built' : '');
      var meta = '';
      if (built && b.every) {
        var w = R.waiting(save, b.id, now);
        meta = '<span class="meta">' + (w ? w + ' waiting' : 'Next gift soon') + ' · holds up to ' + b.cap + '</span>';
      }
      row.innerHTML = '<span class="icon">' + b.icon + '</span><span><span class="name">' + esc(b.name) + '</span><span class="desc">' + esc(b.text) + '</span>' + meta + '</span>';
      if (built) {
        var tag = document.createElement('span'); tag.className = 'tag'; tag.textContent = 'Built ✓'; row.appendChild(tag);
      } else {
        var bb = document.createElement('button');
        bb.textContent = '🧺 ' + b.cost;
        bb.disabled = !R.canBuild(save, b.id);
        bb.onclick = function () { buildIt(b.id); };
        row.appendChild(bb);
      }
      box.appendChild(row);
    });
    $('village-line').textContent = R.builtCount(save) + ' of ' + R.VILLAGE.length + ' built' + (R.builtCount(save) ? '. The river is getting cosier.' : '. Earn gifts by ferrying passengers.');
  }

  function collect() {
    var got = R.collectAll(save, Date.now());
    var n = got.reduce(function (a, g) { return a + g.n; }, 0);
    if (!n) return;
    A.gift();
    toast(got.map(function (g) { return R.building(g.id).icon + ' +' + g.n; }).join('  ') + '  ·  🧺 ' + n + ' collected', 'gold');
    persist(); bump('v-gifts');
    renderTop(); renderVillage();
  }

  function buildIt(id) {
    if (!R.build(save, id, Date.now())) return;
    var b = R.building(id);
    A.build();
    toast(b.icon + ' ' + b.name + ' built!', 'gold');
    persist();
    renderTop(); renderVillage();
    if (id === 'bridge') setTimeout(function () { modal('The Stone Bridge', '<p>' + esc(b.text) + '</p><p class="small">Thank you for ferrying everyone across. The daily crossing keeps coming, and the river is always there.</p>'); }, 600);
  }

  // ---------- journal page ----------

  function renderJournal() {
    var met = Object.keys(save.met).length, all = Object.keys(E.KINDS).length;
    $('stats').innerHTML = [
      [R.totalStars(save) + '/' + LV.LEVELS.length * 3, 'stars'],
      [save.daily.bestStreak, 'best streak'],
      [save.giftsEver, 'gifts earned'],
      [met + '/' + all, 'passengers met']
    ].map(function (s) { return '<div class="stat"><b>' + s[0] + '</b><span>' + s[1] + '</span></div>'; }).join('');
    $('passengers').innerHTML = Object.keys(E.KINDS).map(function (k) {
      if (!save.met[k]) return '<div class="pcard unmet"><span class="pe">❔</span><b>Not met yet</b>Someone is waiting on another bank.</div>';
      return '<div class="pcard"><span class="pe">' + emoji(k) + '</span><b>' + esc(E.KINDS[k].name) + '</b>' + esc(STORY.JOURNAL[k] || '') + '</div>';
    }).join('');
    $('about').textContent = STORY.ABOUT;
  }

  function showPage(p) {
    page = p;
    ['river', 'village', 'journal'].forEach(function (id) { $('page-' + id).classList.toggle('hidden', id !== p); });
    document.querySelectorAll('.nav').forEach(function (b) { b.classList.toggle('active', b.dataset.page === p); });
    if (p === 'river') renderRiver();
    if (p === 'village') renderVillage();
    if (p === 'journal') renderJournal();
    window.scrollTo(0, 0);
  }

  // ---------- puzzle ----------

  function openPuzzle(def, opts) {
    var p = E.prepare(def);
    play = {
      def: def, p: p, state: E.startState(p), history: [], aboard: [], usedHint: false,
      busy: false, season: opts.season, daily: opts.daily || null, hint: 0, done: false
    };
    if (!play.daily) LevelTime.start(def.id);
    $('play').classList.remove('hidden');
    $('play-name').textContent = def.name;
    buildTokens();
    renderRules();
    layoutStage();
    placeAll(false);
    updateCount();
    lastAction = performance.now();
    // the very first crossing starts at once, with its one line of help over the river
    if (def.id === 's1' && !save.stars.s1) { bubble(def.intro, ''); clearTimeout(bubbleTimer); } else showIntro(true);
  }

  DayClock.watch(function () { return play && play.daily && !play.done; }, 'play-count', ['modal']);
  function closePuzzle() {
    play = null;
    $('play').classList.add('hidden');
    hideBubble();
    renderTop();
    showPage(page);
  }

  function ruleLines() {
    var p = play.p;
    return [STORY.boatText(p)].concat(p.rules.map(function (r) { return STORY.ruleText(p, r); }));
  }

  function showIntro(first) {
    var def = play.def, chap = chapterOf(def.chapter);
    var head = def.daily ? 'Today’s crossing · par ' + def.par : (chap ? chap.icon + ' ' + chap.name + ' · par ' + def.par : '');
    var intro = def.intro || 'Everyone wants to get to the far bank.';
    modal(def.name,
      '<p class="small">' + esc(head) + '</p><div class="modal-cast">' + play.p.cast.map(emoji).join('') + '</div>' +
      (first ? '<p>' + esc(intro) + '</p>' : '') +
      '<ul class="rules">' + ruleLines().map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul>' +
      (first ? '' : '<p class="small">Tap passengers to put them in the boat or take them out. Everyone goes to the far bank (the top). Fewest crossings for ★★★.</p>'),
      [{ text: first ? 'Let’s row' : 'Back to the river' }]);
  }

  function renderRules() {
    var p = play.p, box = $('rules-strip');
    var rowers = uniq(p.cast.filter(function (k, i) { return p.rows[i]; }));
    var chips = ['<span class="rchip boatchip">⛵ ' + p.seats + (p.maxWeight ? ' · ⚖️ ' + p.maxWeight : '') + ' · 🛶 ' + rowers.map(emoji).join('') + '</span>'];
    p.rules.forEach(function (r, i) {
      var t;
      if (r.t === 'eats') {
        var guards = r.unless || uniq(p.cast.filter(function (k) { return E.KINDS[k].keeper; }));
        guards = guards.filter(function (k) { return p.cast.indexOf(k) >= 0; });
        t = emoji(r.a) + '→' + emoji(r.b) + (guards.length ? ' <small>unless ' + guards.map(emoji).join('') + '</small>' : '');
      } else if (r.t === 'outnumber') t = '🦊 never more than 🐔';
      else if (r.t === 'lonely') t = emoji(r.a) + ' needs company';
      else if (r.t === 'shy') t = '🐤 shy of other 🐔';
      chips.push('<span class="rchip" data-rule="' + i + '">' + t + '</span>');
    });
    box.innerHTML = chips.join('');
  }

  function buildTokens() {
    var box = $('tokens');
    box.innerHTML = '';
    tokenEls = [];
    var p = play.p;
    var allRow = p.rows.every(Boolean);
    var shyRule = p.rules.some(function (r) { return r.t === 'shy'; });
    p.cast.forEach(function (k, i) {
      var b = document.createElement('button');
      b.className = 'token';
      b.setAttribute('aria-label', E.KINDS[k].name);
      var badges = '';
      if (p.rows[i] && !allRow) badges += '<span class="badge oar" title="Can row">🛶</span>';
      if (p.maxWeight) badges += '<span class="badge wt" title="Weight">' + p.weight[i] + '</span>';
      b.innerHTML = '<div class="face" style="--d:' + (-(i * 0.37) % 3).toFixed(2) + 's">' + emoji(k) + '</div>' + badges;
      if (shyRule && (k === 'mother' || k === 'chick')) b.querySelector('.face').style.borderColor = RIBBONS[E.pairOf(p, i) % RIBBONS.length];
      b.addEventListener('click', function () { tapToken(i); });
      box.appendChild(b);
      tokenEls.push(b);
    });
    $('boat').classList.toggle('has-sail', !!save.built.sail);
  }

  /* Works out sizes and every slot from the stage size. */
  function layoutStage() {
    var st = $('stage'), W = st.clientWidth, H = st.clientHeight, p = play.p, n = p.n;
    var cols = n <= 4 ? n : n <= 6 ? 3 : n <= 8 ? 4 : 5;
    var rows = Math.ceil(n / cols);
    var bankH = H * SC.FAR;
    var T = Math.min(66, 0.72 * W / (cols * 1.18), (bankH * 0.86) / (rows * 1.16), 0.6 * W / (p.seats * 1.04 + 0.5));
    T = Math.max(34, Math.floor(T));
    var slots = { 0: [], 1: [] };
    var dx = T * 1.18, dy = T * 1.16;
    for (var i = 0; i < n; i++) {
      var r = Math.floor(i / cols), c = i % cols;
      var inRow = Math.min(cols, n - r * cols);
      var x = W / 2 + (c - (inRow - 1) / 2) * dx;
      var nearTop = H * SC.NEAR + bankH / 2 - ((rows - 1) * dy) / 2;
      var farTop = bankH / 2 - ((rows - 1) * dy) / 2;
      slots[0].push([x, nearTop + r * dy + T * 0.08]);
      slots[1].push([x, farTop + r * dy - T * 0.08]);
    }
    var boatW = p.seats * T * 1.04 + T * 0.5, boatH = T * 1.32;
    layout = {
      W: W, H: H, T: T, slots: slots, boatW: boatW, boatH: boatH,
      dockY: { 0: H * SC.NEAR - boatH / 2 - 4, 1: H * SC.FAR + boatH / 2 + 4 }
    };
    var boat = $('boat');
    boat.style.width = boatW + 'px'; boat.style.height = boatH + 'px';
    tokenEls.forEach(function (el) { el.style.width = T + 'px'; el.style.height = T + 'px'; el.style.setProperty('--t', T + 'px'); });
  }

  function seatPos(k) {
    var x = layout.W / 2 - layout.boatW / 2 + layout.T * 0.25 + (k + 0.5) * layout.T * 1.04;
    return [x, layout.dockY[play.state.boat]];
  }

  function setPos(el, xy) {
    el.style.transform = 'translate(' + (xy[0] - layout.T / 2).toFixed(1) + 'px,' + (xy[1] - layout.T / 2).toFixed(1) + 'px)';
  }

  /* Puts every token and the boat where the state says. */
  function placeAll(animate) {
    var s = play.state;
    var boat = $('boat');
    boat.style.transition = animate ? '' : 'none';
    boat.style.transform = 'translate(' + (layout.W / 2 - layout.boatW / 2) + 'px,' + (layout.dockY[s.boat] - layout.boatH / 2) + 'px)';
    play.p.cast.forEach(function (k, i) {
      var el = tokenEls[i];
      el.style.transition = animate ? '' : 'none';
      var seat = play.aboard.indexOf(i);
      el.classList.toggle('aboard', seat >= 0);
      if (seat >= 0) setPos(el, seatPos(seat));
      else setPos(el, layout.slots[(s.mask >> i) & 1][i]);
    });
    if (!animate) requestAnimationFrame(function () {
      boat.style.transition = '';
      tokenEls.forEach(function (el) { el.style.transition = ''; });
    });
    updateRowButton();
  }

  function updateCount() {
    var n = play.history.length;
    $('play-count').textContent = n + ' crossing' + (n === 1 ? '' : 's') + ' · par ' + play.def.par + (play.usedHint ? ' · 💡' : '');
    $('btn-undo').disabled = !n || play.busy;
    $('btn-restart').disabled = !n || play.busy;
  }

  function updateRowButton() {
    var b = $('btn-row');
    b.disabled = play.busy;
    var rower = play.aboard.some(function (i) { return play.p.rows[i]; });
    b.classList.toggle('ready', rower && !play.busy);
    b.textContent = play.state.boat === 0 ? 'Row across ⛵' : 'Row back ⛵';
  }

  function tapToken(i) {
    if (!play || play.busy || play.done) return;
    A.init();
    lastAction = performance.now();
    clearMarks();
    var s = play.state, p = play.p;
    var k = play.aboard.indexOf(i);
    if (k >= 0) {
      play.aboard.splice(k, 1);
      A.unboard();
    } else {
      if (((s.mask >> i) & 1) !== s.boat) {
        A.refuse();
        bubble(E.KINDS[p.cast[i]].name + ' is on the other bank. The boat is ' + (s.boat ? 'up at the far' : 'down at the near') + ' bank.', 'warn');
        return;
      }
      if (play.aboard.length >= p.seats) {
        A.refuse(); shakeBoat();
        bubble('The boat only holds ' + p.seats + '. Tap someone in the boat to let them off.', 'warn');
        return;
      }
      play.aboard.push(i);
      A.board(p.weight[i]);
    }
    hideBubble();
    placeAll(true);
  }

  function groupMask() { return play.aboard.reduce(function (m, i) { return m | (1 << i); }, 0); }

  function row() {
    if (!play || play.busy || play.done) return;
    A.init();
    lastAction = performance.now();
    clearMarks();
    var p = play.p, g = groupMask();
    var r = E.cross(p, play.state, g);
    if (!r.ok) {
      A.refuse();
      if (r.reason.side !== undefined) { showTrouble(r.reason, r.state.mask); A.grumble(); }
      else shakeBoat();
      bubble(STORY.troubleText(p, r.reason), 'warn');
      return;
    }
    hideBubble();
    play.history.push({ state: play.state, aboard: play.aboard.slice() });
    play.state = r.state;
    play.busy = true;
    updateCount();
    // move boat and passengers together
    var boat = $('boat');
    boat.classList.add('rowing');
    play.aboard.forEach(function (i) { tokenEls[i].classList.add('moving'); });
    A.row(ROW_MS / 1000);
    placeAll(true);
    setTimeout(function () { land(g); }, ROW_MS + 30);
  }

  function land(g) {
    var p = play.p;
    $('boat').classList.remove('rowing');
    tokenEls.forEach(function (el) { el.classList.remove('moving'); });
    var won = E.isGoal(p, play.state);
    // everyone steps off, except a lone rower who waits in the boat for the next trip
    var rowers = play.aboard.filter(function (i) { return p.rows[i]; });
    play.aboard = !won && rowers.length === 1 && play.aboard.length >= 1 ? rowers : [];
    play.busy = false;
    A.bell(play.state.boat ? 1046.5 : 880);
    placeAll(true);
    updateCount();
    if (won) finish();
  }

  function undo() {
    if (!play || play.busy || !play.history.length) return;
    A.init(); A.tap();
    clearMarks(); hideBubble();
    var h = play.history.pop();
    play.state = h.state;
    play.aboard = h.aboard;
    $('boat').classList.add('rowing');
    play.aboard.forEach(function (i) { tokenEls[i].classList.add('moving'); });
    A.row(0.8);
    placeAll(true);
    play.busy = true; updateCount();
    setTimeout(function () { play.busy = false; $('boat').classList.remove('rowing'); tokenEls.forEach(function (el) { el.classList.remove('moving'); }); updateCount(); updateRowButton(); }, ROW_MS);
  }

  function restart() {
    if (!play || play.busy) return;
    A.init(); A.tap();
    clearMarks(); hideBubble();
    play.state = E.startState(play.p);
    play.history = []; play.aboard = [];
    placeAll(true); updateCount();
    bubble('Back to the start. The river does not mind.', 'soft');
  }

  function hint() {
    if (!play || play.busy || play.done) return;
    A.init();
    clearMarks();
    var path = E.solve(play.p, play.state);
    if (!path || !path.length) return;
    var g = path[0];
    play.usedHint = true;
    DayClock.add(30);
    updateCount();
    A.hint();
    var names = [];
    var same = g === groupMask();
    play.p.cast.forEach(function (k, i) {
      if (g & (1 << i)) { tokenEls[i].classList.add('hint'); names.push(E.KINDS[k].e); }
    });
    if (same) $('btn-row').classList.add('hint');
    bubble((same ? 'Just right. Row! ' : 'Try sending ') + names.join(' + ') + (same ? '' : ' next.') + ' (' + path.length + ' crossing' + (path.length > 1 ? 's' : '') + ' to go from here.)', 'soft');
  }

  function clearMarks() {
    tokenEls.forEach(function (el) {
      el.classList.remove('hint', 'eyeing', 'scared', 'cheer');
      var t = el.querySelector('.think'); if (t) t.remove();
    });
    $('btn-row').classList.remove('hint');
  }

  function think(i, text) {
    var t = document.createElement('span');
    t.className = 'think'; t.textContent = text; if (text.indexOf('💭') === 0) t.innerHTML = '💭' + Animals.svg(text.slice(2));
    tokenEls[i].appendChild(t);
  }

  /* Shows who would get into trouble on which bank. */
  function showTrouble(reason, mask) {
    var p = play.p, side = reason.side;
    var here = E.onBank(p, mask, side);
    if (reason.t === 'eats' || reason.t === 'outnumber') {
      var firstA = true;
      here.forEach(function (i) {
        if (p.cast[i] === reason.a) { tokenEls[i].classList.add('eyeing'); if (firstA) think(i, '💭' + E.KINDS[reason.b].e); firstA = false; }
        if (p.cast[i] === reason.b) tokenEls[i].classList.add('scared');
      });
    } else if (reason.t === 'lonely') {
      here.forEach(function (i) { tokenEls[i].classList.add('scared'); think(i, '😢'); });
    } else if (reason.t === 'shy') {
      tokenEls[reason.who].classList.add('scared'); think(reason.who, '🥺');
      tokenEls[reason.stranger].classList.add('eyeing');
    }
    var chip = document.querySelector('.rchip[data-rule="' + reason.rule + '"]');
    if (chip) { chip.classList.remove('flash'); void chip.offsetWidth; chip.classList.add('flash'); chip.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); }
    setTimeout(function () { if (play) tokenEls.forEach(function (el) { el.classList.remove('eyeing', 'scared'); var t = el.querySelector('.think'); if (t) t.remove(); }); }, 2200);
  }

  function shakeBoat() { var b = $('boat'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }

  function bubble(text, cls) {
    var b = $('bubble');
    b.className = 'bubble' + (cls ? ' ' + cls : '');
    b.textContent = text;
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(hideBubble, cls === 'soft' ? 4200 : 3200);
  }
  function hideBubble() { $('bubble').classList.add('hidden'); }

  function confetti() {
    var bits = { spring: ['🌸', '🌼'], summer: ['🌼', '✨'], autumn: ['🍂', '🍁'], winter: ['❄️', '✨'], night: ['🌙', '✨'], flood: ['💧', '✨'] }[play.season] || ['✨'];
    for (var i = 0; i < 26; i++) {
      var c = document.createElement('span');
      c.className = 'confetti';
      c.textContent = bits[i % bits.length];
      c.style.left = Math.random() * 100 + 'vw';
      c.style.animationDuration = (2.2 + Math.random() * 2) + 's';
      c.style.animationDelay = Math.random() * 0.8 + 's';
      c.style.fontSize = (14 + Math.random() * 14) + 'px';
      document.body.appendChild(c);
      setTimeout(function (el) { el.remove(); }.bind(null, c), 5200);
    }
  }

  function finish() {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    play.done = true;
    var n = play.history.length, def = play.def;
    if (play.daily) DayClock.finish(10 * Math.max(0, n - def.par));
    tokenEls.forEach(function (el, i) { setTimeout(function () { el.classList.add('cheer'); }, i * 70); });
    confetti();
    A.win();
    var res, wasDaily = !!play.daily;
    var time = wasDaily ? '' : LevelTime.finish(E.starsFor(def.par, n, play.usedHint), save.stars[def.id]);
    if (wasDaily) res = R.recordDaily(save, play.daily, n, play.usedHint);
    else res = R.recordWin(save, def.id, n, play.usedHint);
    persist();
    var line = STORY.WIN_LINES[Math.floor(Math.random() * STORY.WIN_LINES.length)];
    var detail = n + ' crossing' + (n === 1 ? '' : 's') + ' · par ' + def.par +
      (res.stars < 3 ? (n <= def.par && play.usedHint ? ' · a hint was used' : n > def.par ? ' · ' + (n - def.par) + ' over par' : '') : ' · perfect!');
    var giftLine = res.gifts ? '+' + res.gifts + ' 🧺 gifts' : (wasDaily ? 'Already rewarded today' : 'No new stars this time');
    if (wasDaily && res.first) giftLine += ' · 🕯️ ' + res.streak + ' day' + (res.streak > 1 ? 's' : '') + ' in a row';
    var next = wasDaily ? null : R.nextLevel(save, def.id) || R.nextLevel(save);
    setTimeout(function () {
      var buttons = [];
      if (next) buttons.push({ text: 'Next: ' + next.name, fn: function () { var c = chapterOf(next.chapter); openPuzzle(next, { season: c.id }); } });
      buttons.push({ text: 'Play again', ghost: true, fn: function () { openPuzzle(def, { season: play.season, daily: play.daily }); } });
      buttons.push({ text: 'River', ghost: true, fn: closePuzzle });
      modal(wasDaily ? 'Today’s crossing done' : 'Everyone is across!',
        '<div class="big-stars"><span>★</span><span>★</span><span>★</span></div>' +
        '<p class="result-line">' + esc(line) + '</p><p class="result-line small">' + esc(detail) + '</p>' +
        (time ? '<p class="result-line small">' + time + '</p>' : '') +
        '<p class="result-gifts">' + esc(giftLine) + '</p>' +
        (res.stars < 3 ? '<p class="small" style="text-align:center">Three stars: reach the far bank in ' + def.par + ' crossing' + (def.par === 1 ? '' : 's') + ' without a hint.</p>' : '') +
        (wasDaily ? DayClock.resultHtml('A hint costs 30 s, a crossing over par 10 s') : ''),
        buttons);
      var spans = document.querySelectorAll('.big-stars span');
      for (var s = 0; s < res.stars; s++) setTimeout(function (k) { spans[k].classList.add('on'); A.star(k); }.bind(null, s), 300 + s * 350);
      if (res.gifts) { bump('v-gifts'); }
      renderTop();
      var opened = LV.CHAPTERS.filter(function (c) { return c.needStars > 0 && R.totalStars(save) >= c.needStars && !save['opened_' + c.id]; });
      opened.forEach(function (c) { save['opened_' + c.id] = true; toast(c.icon + ' ' + c.name + ' is open: ' + c.title, 'gold'); });
      if (opened.length) persist();
    }, 1100);
  }

  // ---------- animation loop ----------

  var bannerBoat = ['🐐', '🥬', '🐺', '🐔', '🐤', '🐶'];

  function fit(canvas) {
    var r = canvas.getBoundingClientRect();
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, W: r.width, H: r.height };
  }

  function drawBanner(canvas, t, season) {
    var f = fit(canvas);
    if (!f.W) return;
    SC.draw(f.ctx, f.W, f.H, { season: season, hour: hourNow(), built: save.built, t: t });
    // a little ferry going back and forth
    var cycle = 14, ph = (t % cycle) / cycle;
    var trip = Math.floor(t / cycle) % bannerBoat.length;
    var y0 = f.H * SC.NEAR - 14, y1 = f.H * SC.FAR + 14, y;
    if (ph < 0.15) y = y0; else if (ph < 0.5) y = y0 + (y1 - y0) * ease((ph - 0.15) / 0.35);
    else if (ph < 0.65) y = y1; else y = y1 + (y0 - y1) * ease((ph - 0.65) / 0.35);
    var ctx = f.ctx, x = f.W / 2;
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(x + 3, y + 4, 30, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#a87445'; ctx.beginPath(); ctx.ellipse(x, y, 30, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#6e4526'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.drawImage(Animals.img('🧑‍🌾'), x - 25, y - 18, 25, 27.5);
    if (ph < 0.5) ctx.drawImage(Animals.img(bannerBoat[trip]), x + 1, y - 17, 23, 25.3);
  }
  function ease(x) { return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }

  var lastNightCheck = 0;
  function frame(now) {
    var t = now / 1000;
    if (play) {
      var f = fit($('stage-canvas'));
      if (f.W) SC.draw(f.ctx, f.W, f.H, { season: play.season, hour: hourNow(), built: save.built, t: t });
      if (!play.busy && !play.done && now - lastAction > 40000 && now - lastChatter > 60000 && $('bubble').classList.contains('hidden') && $('modal').classList.contains('hidden')) {
        lastChatter = now;
        bubble(STORY.CHATTER[Math.floor(Math.random() * STORY.CHATTER.length)], 'soft');
      }
    } else if (page === 'river') drawBanner($('banner-river'), t, monthSeason());
    else if (page === 'village') drawBanner($('banner-village'), t, monthSeason());
    if (now - lastNightCheck > 5000) { lastNightCheck = now; A.setNight(SC.nightness(hourNow())); }
    A.update();
    requestAnimationFrame(frame);
  }

  // ---------- start ----------

  function welcome() {
    modal('Ferry Tales', STORY.WELCOME.map(function (l) { return '<p>' + esc(l) + '</p>'; }).join(''),
      [{ text: 'Take the oars', fn: function () { A.init(); save.seenIntro = true; persist(); } }]);
  }

  function init() {
    save = R.load(Store.load());
    A.setSound(save.sound); A.setMusic(save.music);

    document.querySelectorAll('.nav').forEach(function (b) { b.onclick = function () { A.init(); A.tap(); showPage(b.dataset.page); }; });
    $('btn-sound').onclick = function () { A.init(); save.sound = !save.sound; A.setSound(save.sound); persist(); renderTop(); };
    $('btn-music').onclick = function () { A.init(); save.music = !save.music; A.setMusic(save.music); persist(); renderTop(); };
    $('btn-welcome').onclick = welcome;
    $('btn-reset').onclick = function () {
      modal('Start over?', '<p>This clears every star, gift and building. The river will forget you were here.</p>', [
        { text: 'Keep my village', ghost: true },
        { text: 'Start over', fn: function () { Store.clear(); save = R.newSave(); persist(); renderTop(); showPage('river'); } }
      ]);
    };
    $('btn-splash').onclick = function () { A.init(); A.tap(); $('splash').classList.add('hidden'); openPuzzle(LV.LEVELS[0], { season: 'spring' }); };
    $('btn-back').onclick = function () { A.tap(); closePuzzle(); };
    $('btn-rules').onclick = function () { A.tap(); showIntro(false); };
    $('rules-strip').onclick = function () { A.tap(); showIntro(false); };
    $('btn-row').onclick = row;
    $('btn-undo').onclick = undo;
    $('btn-restart').onclick = restart;
    $('btn-hint').onclick = hint;
    document.addEventListener('pointerdown', function () { A.init(); }, { once: true });
    document.addEventListener('keydown', function (e) {
      if (!play) return;
      if (e.key === ' ' || e.key === 'Enter') { if ($('modal').classList.contains('hidden')) { e.preventDefault(); row(); } }
      else if (e.key === 'z' || e.key === 'Backspace') undo();
      else if (/^[1-9]$/.test(e.key) && $('modal').classList.contains('hidden')) { var ix = Number(e.key) - 1; if (ix < play.p.n) tapToken(ix); }
    });
    window.addEventListener('resize', function () { if (play) { layoutStage(); placeAll(false); } });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { renderTop(); if (page === 'village') renderVillage(); if (page === 'river') renderDaily(); } });

    renderTop();
    showPage('river');
    if (!save.seenIntro) {
      save.seenIntro = true; persist();
      // a new player meets the picture first; the way to today's challenge leads past it
      if (!/[?&]daily/.test(location.search)) $('splash').classList.remove('hidden');
    }
    else {
      var w = 0; R.VILLAGE.forEach(function (b) { w += R.waiting(save, b.id, Date.now()); });
      if (w) setTimeout(function () { toast('While you were away: 🧺 ' + w + ' waiting in the Village', 'gold'); }, 600);
    }
    requestAnimationFrame(frame);
  }

  init();
})();
