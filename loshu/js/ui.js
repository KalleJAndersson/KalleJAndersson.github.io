/*
 * The River Turtle: page and input code.
 */
(function () {
  'use strict';

  var R = window.LoShuRules;
  var LEVELS = window.LoShuLevels;
  var STORY = window.LoShuStory;
  var BOARD = window.LoShuBoard;
  var Store = window.LoShuStorage;
  var A = window.LoShuAudio;

  var state, scene;
  var tab = 'shells';
  var play = null;   // { puzzle, board, kind: 'level' | 'race' | 'challenge' | 'wander', id, okLines, ms, t0 }
  var pick = null;   // { from: 'tray', v } or { from: 'cell', c }
  var lastFrame = 0, lastSave = 0, lastUi = 0, bubbleTimer = 0;
  var raceCache = {}, challengeCache = {};
  var calMonth = null; // first day of the month shown in the race calendar

  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function now() { return Date.now(); }
  function todayKey() { return R.dayKey(new Date()); }
  function fmt(n) { return Math.floor(n).toLocaleString('en-US'); }
  function pickOne(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function buzz(ms) { if (navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { /* ignore */ } }
  function duration(ms) {
    var m = Math.ceil(ms / 60000);
    if (m < 60) return m + ' min';
    var h = Math.floor(m / 60); return h + ' h ' + (m % 60) + ' min';
  }

  // ---------- saving ----------

  function save() {
    if (play && play.kind !== 'wander' && play.kind !== 'expert') state.boards[play.id] = snapshot(play.board);
    state.lastSeen = now();
    Store.save(JSON.stringify(state));
    lastSave = now();
  }
  function snapshot(b) { return { cells: b.cells, moves: b.moves, hints: b.hints, hinted: b.hinted }; }

  // ---------- small UI bits ----------

  function toast(text) {
    var t = el('div', 'toast', text);
    $('toasts').appendChild(t);
    setTimeout(function () { t.remove(); }, 2600);
  }

  function say(text, ms) {
    var b = $('bubble');
    b.textContent = text; b.classList.remove('hidden');
    b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(function () { b.classList.add('hidden'); }, ms || 4200);
  }

  function modal(title, bodyHtml, buttons) {
    $('modal-title').textContent = title;
    $('modal-body').innerHTML = bodyHtml;
    var box = $('modal-buttons'); box.innerHTML = '';
    (buttons || [{ text: 'OK' }]).forEach(function (b) {
      var btn = el('button', b.main === false ? 'soft' : 'main', b.text);
      btn.onclick = function () { A.tap(); closeModal(); if (b.fn) b.fn(); };
      box.appendChild(btn);
    });
    $('modal').classList.remove('hidden');
  }
  function closeModal() { $('modal').classList.add('hidden'); }

  // ---------- progress helpers ----------

  function solvedIn(ch) { return LEVELS.filter(function (l) { return l.ch === ch && state.stars[l.id]; }).length; }
  function challengeDone(ch) { return !!(state.challenges && state.challenges[R.CHALLENGES[ch].id]); }
  function challengeOpen(ch) { return chapterOpen(ch) && solvedIn(ch) >= 6; }
  /* A chapter opens when the challenge before it is beaten (older saves keep chapters they already played). */
  function chapterOpen(ch) { return ch === 0 || challengeDone(ch - 1) || solvedIn(ch) > 0; }
  function levelOpen(i) {
    var l = LEVELS[i];
    if (!chapterOpen(l.ch)) return false;
    var inCh = LEVELS.filter(function (x) { return x.ch === l.ch; });
    var k = inCh.indexOf(l);
    return k <= solvedIn(l.ch) + 1; // you may skip one that is giving you trouble
  }
  function nextLevelIndex() {
    for (var i = 0; i < LEVELS.length; i++) if (!state.stars[LEVELS[i].id] && levelOpen(i)) return i;
    return -1;
  }
  function buildableCount() { return R.PLACES.filter(function (p) { return R.canBuild(state, p); }).length; }

  // ---------- header, scene, basket ----------

  function renderTop() {
    $('v-tea').textContent = fmt(state.tea);
    $('v-lotus').textContent = fmt(R.lotusEarned(state));
    $('v-streak').textContent = R.liveStreak(state, todayKey());
    var cap = R.basketCap(state, now()), b = state.basket;
    $('v-basket').textContent = fmt(b);
    $('v-rate').textContent = 'Pickers fill ' + R.teaPerHour(state, now()) + ' an hour' + (R.hasPerk(state, 'tea', now()) ? ' 🔥' : '') + ' · holds ' + fmt(cap);
    var basket = $('btn-basket');
    basket.classList.toggle('full', b >= cap * 0.5);
    basket.classList.toggle('empty', b < 1);
    var fl = R.floodLevel(state, LEVELS.filter(function (l) { return l.ch < R.VALLEY_CHAPTERS; }).length);
    $('flood-label').textContent = fl > 0 ? 'Flood ' + Math.round(fl * 100) + '%' : 'The river is calm';
    $('dot-village').classList.toggle('hidden', !buildableCount());
    $('dot-daily').classList.toggle('hidden', !!(state.race && state.race[todayKey()] && state.race[todayKey()].done));
    scene.flood = fl;
    scene.built = state.built;
    scene.turtleReady = R.turtleReady(state, now());
  }

  function collectBasket() {
    A.init();
    var got = R.collect(state);
    if (got < 1) { say('The basket is empty. The pickers are still out on the hill.'); return; }
    A.tea(); buzz(10);
    toast('+' + got + ' 🍵 tea');
    save(); renderTop(); renderTab();
  }

  function tapScene(e) {
    A.init();
    if (scene.hit(e.clientX, e.clientY) !== 'turtle') return;
    A.turtle();
    if (R.petTurtle(state, now())) {
      say(pickOne(STORY.TURTLE_GIFT), 4800);
      toast('+1 ✦ turtle hint (' + state.hintTokens + ' held)');
      buzz([10, 40, 10]);
      save(); renderTop();
    } else {
      var wait = R.giftMs(state, now()) - (now() - state.lastTurtle);
      var extra = state.hintTokens >= R.maxTokens(state, now()) ? '' : ' (next gift in ' + duration(wait) + ')';
      say('"' + pickOne(STORY.TURTLE) + '"' + extra, 5200);
    }
  }

  // ---------- tabs ----------

  function setTab(t) {
    tab = t;
    document.querySelectorAll('.nav').forEach(function (b) { b.classList.toggle('active', b.dataset.tab === t); });
    ['shells', 'village', 'daily', 'legend'].forEach(function (k) { $('tab-' + k).classList.toggle('hidden', k !== t); });
    renderTab();
  }

  function renderTab() {
    if (tab === 'shells') renderShells();
    else if (tab === 'village') renderVillage();
    else if (tab === 'daily') renderDaily();
    else renderLegend();
  }

  function renderShells() {
    var page = $('tab-shells'); page.innerHTML = '';
    var next = nextLevelIndex();
    if (solvedIn(0) >= 1) page.appendChild(streakCard(true));
    R.CHAPTERS.forEach(function (ch, ci) {
      var open = chapterOpen(ci);
      if (ci === R.VALLEY_CHAPTERS) {
        page.appendChild(el('div', 'part-head', '<b>⛰ Part two · The Upper River</b><small>' +
          (open ? 'Bigger shells: five by five, twenty-five stones.' : 'Beat the temple challenge to follow the turtle upstream.') + '</small>'));
      }
      var card = el('div', 'card' + (open ? '' : ' locked'));
      var stars = LEVELS.filter(function (l) { return l.ch === ci; }).reduce(function (s, l) { return s + (state.stars[l.id] || 0); }, 0);
      card.appendChild(el('div', 'chapter-head', '<h3>' + ch.name + '</h3><span class="count">★ ' + stars + ' / 24</span>'));
      card.appendChild(el('p', 'sub', open ? ch.place : 'Beat the challenge of the chapter before to open it.'));
      var grid = el('div', 'shells');
      LEVELS.forEach(function (l, i) {
        if (l.ch !== ci) return;
        var s = state.stars[l.id] || 0, can = levelOpen(i);
        var b = el('button', 'shell-btn' + (s ? ' solved' : '') + (can ? '' : ' locked') + (i === next ? ' next' : ''),
          (can ? l.id.split('-')[1] : '🔒') + '<span class="st">' + (s ? '★★★'.slice(0, s) + '☆☆☆'.slice(s) : '') + '</span>');
        b.setAttribute('aria-label', ch.name + ' shell ' + l.id.split('-')[1] + (s ? ', ' + s + ' stars' : ''));
        b.disabled = !can;
        b.onclick = function () { A.init(); A.tap(); openLevel(i); };
        grid.appendChild(b);
      });
      card.appendChild(grid);
      if (open) {
        var C = STORY.CHALLENGES[ci], done = challengeDone(ci), can = challengeOpen(ci);
        var cb = el('button', 'challenge-btn' + (done ? ' done' : '') + (can ? '' : ' locked'),
          '<b>' + (done ? '✓ ' : can ? '⚔️ ' : '🔒 ') + 'Challenge: ' + C.title + '</b><small>' +
          (can ? C.rule : 'Solve 6 shells here to meet ' + C.who.replace(/^\S+\s/, '')) + '</small>');
        cb.disabled = !can;
        cb.onclick = function () { A.init(); A.tap(); openChallenge(ci); };
        card.appendChild(cb);
      }
      page.appendChild(card);
    });
    var w = el('div', 'card');
    w.appendChild(el('h3', null, 'Wandering shells'));
    var wOpen = solvedIn(0) >= 6;
    w.appendChild(el('p', 'sub', wOpen ? 'Endless new shells from the river, for tea. Pick a size.' : 'Solve 6 shells at the Flooded Bank first.'));
    var row = el('div', 'wander');
    [[3, 'Small shell'], [4, 'Big shell'], [5, 'Temple shell'], [5, 'Grand shell 5×5']].forEach(function (o, k) {
      var b = el('button', 'soft', o[1]);
      b.disabled = !wOpen || (k === 1 && !chapterOpen(2)) || (k === 2 && !chapterOpen(4)) || (k === 3 && !chapterOpen(R.VALLEY_CHAPTERS));
      b.onclick = function () { A.init(); openWander(k); };
      row.appendChild(b);
    });
    w.appendChild(row);
    page.appendChild(w);
    if (window.Smart) page.appendChild(expertCard());
  }

  // Expert shells (22 Dec, open for the top 10%): shells from chapter three on, with a hidden
  // sum, no hints and a limit on the moves. state.expert = how many are solved.
  var EXPERT_FROM = 16, expertBtn = null;
  function expertCard() {
    var card = el('div', 'card'), n = state.expert || 0, all = LEVELS.length - EXPERT_FROM;
    card.appendChild(el('h3', null, '🎓 Expert shells'));
    card.appendChild(el('p', 'sub', 'The sum is hidden, the turtle is silent and your moves are counted. ' + n + ' of ' + all + ' solved.'));
    if (!expertBtn) {
      expertBtn = el('button');
      Smart.expert(expertBtn, { min: 30, label: '🎓 Next expert shell', on: function () { A.init(); openExpert(); } });
    }
    card.appendChild(expertBtn);
    return card;
  }
  function openExpert() {
    var n = state.expert || 0, i = EXPERT_FROM + n;
    if (i >= LEVELS.length) { toast('You have solved every expert shell.'); return; }
    startPlay({ puzzle: Object.assign({}, LEVELS[i], { hideTarget: true }), kind: 'expert', id: 'expert', name: '🎓 Expert shell ' + (n + 1) });
  }
  function expertFail() {
    play.done = true; A.wrong(); buzz([60, 40, 60]);
    modal('Too many moves', '<p>An expert balances this shell in ' + R.parMoves(play.puzzle) + ' moves or fewer.</p>' +
      (window.Smart ? Smart.resultHtml({ level: 'x' + ((state.expert || 0) + 1), won: false }) : ''), [
      { text: 'Back', main: false, fn: closePlay },
      { text: 'Try again', fn: openExpert }
    ]);
  }

  function renderVillage() {
    var page = $('tab-village'); page.innerHTML = '';
    var lotus = R.lotusEarned(state);
    var head = el('div', 'card');
    head.innerHTML = '<h3>The valley</h3><p class="sub">Every star you earn grows a lotus 🪷. Lotuses open new places, tea pays for them, and every place sends more pickers to the tea hills.</p>' +
      '<p>🪷 <b>' + lotus + '</b> lotus blossoms · 🍵 <b>' + fmt(state.tea) + '</b> tea · <b>' + R.teaPerHour(state) + '</b> tea an hour</p>';
    page.appendChild(head);
    R.PLACES.forEach(function (p) {
      var built = !!state.built[p.id];
      var card = el('div', 'card place' + (built ? ' built' : ''));
      card.appendChild(el('div', 'pico', p.icon));
      var body = el('div', 'pbody');
      body.appendChild(el('h3', null, p.name));
      body.appendChild(el('p', null, p.text));
      if (built) body.appendChild(el('p', 'done', 'Restored ✓ · +' + p.perHour + ' 🍵 an hour'));
      else body.appendChild(el('div', 'cost', (lotus >= p.lotus ? '🪷 ' + p.lotus + ' ✓' : '🪷 needs ' + p.lotus) + ' · 🍵 ' + p.tea + ' · +' + p.perHour + '/h'));
      card.appendChild(body);
      if (!built) {
        var b = el('button', 'main', 'Restore');
        b.disabled = !R.canBuild(state, p);
        b.onclick = function () {
          A.init();
          if (R.build(state, p.id)) {
            A.build(); buzz([10, 30, 10]);
            say(p.name + ' is back. ' + p.text, 5000);
            window.scrollTo({ top: 0, behavior: 'smooth' });
            save(); renderTop(); renderVillage();
          }
        };
        card.appendChild(b);
      }
      page.appendChild(card);
    });
  }

  // ---------- the daily streak card ----------

  /* The streak card: flame, the last seven days, and the perk ladder. compact = the strip on the Shells page. */
  function streakCard(compact) {
    var key = todayKey(), streak = R.liveStreak(state, key), t = now();
    var raceDone = !!(state.race && state.race[key] && state.race[key].done);
    var card = el('div', 'card streak-card' + (compact ? ' compact' : '') + (streak ? ' lit' : ''));
    var week = R.streakWeek(state, key).map(function (d) {
      var wd = new Date(d.key + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'narrow' });
      var ico = d.state === 'done' ? '🔥' : d.state === 'saved' ? '🛟' : d.state === 'today' ? '·' : '';
      return '<span class="sday ' + d.state + '"><i>' + ico + '</i><small>' + wd + '</small></span>';
    }).join('');
    var next = R.nextPerk(state, t);
    var nextTxt = next ? (next.days - streak) + ' more day' + (next.days - streak === 1 ? '' : 's') + ' to ' + next.icon + ' ' + next.name : 'Every perk is yours. Keep the fire going!';
    var head = '<div class="streak-head"><span class="flame">🔥</span><span class="snum">' + streak + '</span>' +
      '<span class="stext"><b>day streak</b><small>' + (raceDone ? '✓ Today\'s race is done' : streak ? 'Race today to keep it' : 'Finish today\'s race to start one') + '</small></span></div>';
    card.innerHTML = head + '<div class="sweek">' + week + '</div><p class="snext">' + nextTxt + '</p>';
    var active = R.activePerks(state, t);
    if (compact) {
      var chips = active.length ? active.map(function (p) { return '<span class="pchip on">' + p.icon + ' ' + p.name + '</span>'; }).join('') : '<span class="pchip">No perks yet</span>';
      card.appendChild(el('div', 'pchips', chips));
      var row = el('div', 'streak-btns');
      if (!raceDone) {
        var go = el('button', 'main', '🏁 Today\'s race');
        go.onclick = function () { A.init(); A.tap(); openRace(); };
        row.appendChild(go);
      }
      var more = el('button', 'soft', 'All perks');
      more.onclick = function () { A.tap(); showPerks(); };
      row.appendChild(more);
      card.appendChild(row);
      return card;
    }
    card.appendChild(el('div', 'perks', perkLadder(streak)));
    card.appendChild(el('p', 'sub', '🛟 ' + saverText(key) + '<br>Best streak: ' + (state.bestStreak || 0) + ' days'));
    return card;
  }

  function perkLadder(streak) {
    return R.STREAK_PERKS.map(function (p) {
      var on = streak >= p.days;
      return '<div class="perk' + (on ? ' on' : '') + '"><span class="pdays">' + (on ? '✓' : '🔥' + p.days) + '</span><span class="pico2">' + p.icon +
        '</span><span class="ptxt"><b>' + p.name + '</b><small>' + p.text + '</small></span></div>';
    }).join('');
  }

  function saverText(key) {
    var back = R.saverReadyOn(state);
    if (!back || R.daysBetween(key, back) <= 0) return 'Streak saver ready: miss one day and your streak survives (once a week).';
    return 'Streak saver used. Ready again ' + niceDay(back, { weekday: 'long' }) + '.';
  }

  function showPerks() {
    var streak = R.liveStreak(state, todayKey());
    modal('🔥 Streak perks', '<p>' + STORY.STREAK.how + '</p><div class="perks">' + perkLadder(streak) + '</div><p class="sub">🛟 ' + saverText(todayKey()) + '</p>', [
      { text: 'Close', main: false },
      { text: '🏁 Race', fn: function () { setTab('daily'); } }
    ]);
  }

  function raceFor(key, i) {
    var id = key + ':' + i;
    if (!raceCache[id]) raceCache[id] = R.racePuzzle(key, i);
    return raceCache[id];
  }
  function niceDay(key, opts) {
    return new Date(key + 'T12:00:00').toLocaleDateString('en-GB', opts || { weekday: 'long', day: 'numeric', month: 'long' });
  }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function boardHtml(list, mine) {
    if (!list.length) return '<p class="sub">Nobody on this board yet.</p>';
    return '<ol class="lb">' + list.slice(0, 100).map(function (e, i) {
      var me = mine && e.name.toLowerCase() === mine.toLowerCase();
      return '<li class="' + (me ? 'me' : '') + '"><span class="rk">' + (i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1) + '</span><span class="nm">' + esc(e.name) +
        '</span><span class="tm">' + R.formatTime(R.raceTotal(e)) + (e.hints ? '<small> (' + e.hints + '✦)</small>' : '') + '</span></li>';
    }).join('') + '</ol>';
  }

  function renderDaily() {
    var page = $('tab-daily'); page.innerHTML = '';
    var key = todayKey(), run = state.race && state.race[key];

    // today's race
    var card = el('div', 'card');
    var dots = '';
    for (var i = 0; i < R.RACE_SIZE; i++) {
      var on = run && (run.done || i < run.shell);
      dots += '<i class="rdot' + (on ? ' on' : '') + (run && !run.done && i === run.shell ? ' cur' : '') + '">' + (on ? '✓' : i + 1) + '</i>';
    }
    card.innerHTML = '<h3>🏁 Today\'s race</h3><p class="sub">' + niceDay(key) + ' · 5 shells, the same for everybody</p>' +
      '<div class="race-dots">' + dots + '</div>' +
      '<p class="sub">The clock runs only while a race shell is open. Hints are free, but each one adds 30 seconds. Finish all five and your name goes on today\'s board, for ever.</p>';
    var row = el('div', 'modal-buttons');
    if (run && run.done) {
      var mid = new Date(); mid.setHours(24, 0, 0, 0);
      row.appendChild(el('p', 'sub', '<b>Your time: ' + R.formatTime(R.raceTotal(run)) + '</b>' + (run.hints ? ' (incl. ' + run.hints + ' hint' + (run.hints > 1 ? 's' : '') + ')' : '') +
        ' · new race in ' + duration(mid - Date.now())));
    } else {
      var b = el('button', 'main', run && (run.shell || run.cur) ? 'Go on · shell ' + (run.shell + 1) + ' of 5 · ' + R.formatTime(run.ms + (run.cur || 0)) : 'Start today\'s race');
      b.onclick = function () { A.init(); A.tap(); openRace(); };
      b.setAttribute('data-daily', ''); // glows when the arcade's "Today's challenges" leads here (shared/mailbox.js)
      row.appendChild(b);
    }
    card.appendChild(row);
    page.appendChild(card);
    page.appendChild(streakCard(false));

    // today's board
    var lb = el('div', 'card');
    lb.innerHTML = '<h3>🏆 Today\'s board</h3><div class="lb-wrap"><p class="sub">Loading…</p></div>';
    var share = el('button', 'soft', BOARD.online ? 'Share today\'s board' : 'Send the board to a friend');
    share.onclick = function () { shareBoard(key); };
    lb.appendChild(share);
    if (!BOARD.online) lb.appendChild(el('p', 'sub', 'The board shows you and friends who send you their link. Open a friend\'s link and their times join yours.'));
    page.appendChild(lb);
    BOARD.fetchDay(key).then(function (list) { var w = lb.querySelector('.lb-wrap'); if (w) w.innerHTML = boardHtml(list, state.name); });

    // calendar
    page.appendChild(renderCalendar());
  }

  function renderCalendar() {
    var today = todayKey();
    if (!calMonth) { var t = new Date(); calMonth = new Date(t.getFullYear(), t.getMonth(), 1); }
    var y = calMonth.getFullYear(), m = calMonth.getMonth();
    var first = R.dayKey(new Date(y, m, 1)), last = R.dayKey(new Date(y, m + 1, 0));
    var card = el('div', 'card');
    var head = el('div', 'cal-head');
    var prev = el('button', 'icon-btn small', '‹'), next = el('button', 'icon-btn small', '›');
    prev.onclick = function () { calMonth = new Date(y, m - 1, 1); renderTab(); };
    next.onclick = function () { calMonth = new Date(y, m + 1, 1); renderTab(); };
    next.disabled = last >= today;
    head.appendChild(prev);
    head.appendChild(el('h3', null, '📅 ' + calMonth.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })));
    head.appendChild(next);
    card.appendChild(head);
    card.appendChild(el('p', 'sub', 'Every day keeps its own board. Tap a day to see who raced. 👑 = you are on that board for ever.'));
    var grid = el('div', 'cal');
    ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].forEach(function (d) { grid.appendChild(el('span', 'cal-wd', d)); });
    var lead = (new Date(y, m, 1).getDay() + 6) % 7;
    for (var i = 0; i < lead; i++) grid.appendChild(el('span', 'cal-pad'));
    var cells = {};
    for (var d = 1; d <= new Date(y, m + 1, 0).getDate(); d++) {
      (function (k, d) {
        var mine = state.race && state.race[k] && state.race[k].done;
        var b = el('button', 'cal-day' + (k === today ? ' today' : '') + (mine ? ' mine' : '') + (k > today ? ' future' : ''),
          '<b>' + d + '</b><small>' + (mine ? '👑' : '') + '</small>');
        b.disabled = k > today;
        b.onclick = function () { A.tap(); showDayBoard(k); };
        cells[k] = b;
        grid.appendChild(b);
      })(R.dayKey(new Date(y, m, d)), d);
    }
    card.appendChild(grid);
    BOARD.counts(first, last).then(function (c) {
      Object.keys(c).forEach(function (k) {
        if (cells[k] && c[k]) cells[k].querySelector('small').innerHTML = (state.race && state.race[k] && state.race[k].done ? '👑' : '') + '<em>' + c[k] + '</em>';
      });
    });
    var immortal = Object.keys(state.race || {}).filter(function (k) { return state.race[k].done; }).length;
    card.appendChild(el('p', 'sub center', '👑 You are immortal on <b>' + immortal + '</b> day' + (immortal === 1 ? '' : 's') + '.'));
    return card;
  }

  function showDayBoard(key) {
    modal('🏆 ' + niceDay(key), '<div id="day-board"><p class="sub">Loading…</p></div>', [{ text: 'Close' }]);
    BOARD.fetchDay(key).then(function (list) {
      var w = $('day-board'); if (w) w.innerHTML = boardHtml(list, state.name);
    });
  }

  function shareBoard(key) {
    var link = BOARD.online ? location.origin + location.pathname : BOARD.shareLink(key), M = window.Mailbox;
    if (M && M.shorten) M.shorten(link, function (short) { sendBoard(key, short); }); else sendBoard(key, link);
  }
  function sendBoard(key, url) {
    var run = state.race && state.race[key];
    var text = 'The River Turtle race ' + key + (run && run.done ? ': I did it in ' + R.formatTime(R.raceTotal(run)) + '. Beat me!' : '');
    if (navigator.share) { navigator.share({ title: 'The River Turtle', text: text, url: url }).catch(function () {}); return; }
    var done = function () { toast('Link copied. Paste it to a friend.'); };
    if (navigator.clipboard) navigator.clipboard.writeText(text + ' ' + url).then(done, function () { prompt('Copy this link', url); });
    else prompt('Copy this link', url);
  }

  function askName(then) {
    modal('Your name on the board', '<p>Your time goes on today\'s board and stays there for ever. What should it say?</p>' +
      '<input id="name-in" class="name-in" maxlength="16" autocomplete="nickname" placeholder="Name" value="' + esc(state.name || '') + '">', [
      { text: 'Put me on the board', fn: function () {
        var n = R.cleanName($('name-in').value);
        if (!n) { askName(then); return; }
        state.name = n; save(); then();
      } }
    ]);
    setTimeout(function () { var i = $('name-in'); if (i) i.focus(); }, 50);
  }

  function renderLegend() {
    var page = $('tab-legend'); page.innerHTML = '';
    var c1 = el('div', 'card', '<h3>The legend of the Lo Shu</h3>' + STORY.LEGEND.map(function (p) { return '<p>' + p + '</p>'; }).join(''));
    var c2 = el('div', 'card', '<h3>How to play</h3>' + STORY.HOW_TO.map(function (p) { return '<p>' + p + '</p>'; }).join('') +
      '<p>Tap the turtle in the river now and then. Every four hours it has a small gift for you.</p>');
    var c3 = el('div', 'card', '<h3>Settings</h3>');
    [['sound', 'Sound'], ['music', 'Music']].forEach(function (o) {
      var row = el('div', 'toggle-row', '<span>' + o[1] + '</span>');
      var b = el('button', 'soft', state.settings[o[0]] ? 'On' : 'Off');
      if (o[0] === 'sound') b.setAttribute('data-sound', ''); // shared/settings.js
      b.onclick = function () {
        state.settings[o[0]] = !state.settings[o[0]];
        applySettings(); save(); renderLegend();
      };
      row.appendChild(b); c3.appendChild(row);
    });
    var row = el('div', 'toggle-row', '<span>Start over</span>');
    var reset = el('button', 'soft', 'Reset');
    reset.onclick = function () {
      modal('Start over?', '<p>All stars, tea, places and your streak will be gone.</p>', [
        { text: 'Keep playing', main: false },
        { text: 'Start over', fn: function () { Store.clear(); state = R.newState(now()); state.seenIntro = true; save(); renderAll(); } }
      ]);
    };
    row.appendChild(reset); c3.appendChild(row);
    page.appendChild(c1); page.appendChild(c2); page.appendChild(c3);
  }

  function applySettings() { A.setSound(state.settings.sound); A.setMusic(state.settings.music); }

  function renderAll() { renderTop(); renderTab(); }

  // ---------- opening puzzles ----------

  function restoreBoard(puzzle, id) {
    var b = R.newBoard(puzzle), s = state.boards[id];
    if (s && s.cells && s.cells.length === b.cells.length) {
      b.cells = s.cells.slice(); b.moves = s.moves || 0; b.hints = s.hints || 0; b.hinted = s.hinted || {};
    }
    return b;
  }

  function openLevel(i) {
    var l = LEVELS[i];
    var first = !state.seenChapters || !state.seenChapters[l.ch];
    startPlay({ puzzle: l, kind: 'level', id: l.id, index: i, name: R.CHAPTERS[l.ch].name + ' · ' + l.id.split('-')[1] });
    if (first) {
      state.seenChapters = state.seenChapters || {};
      state.seenChapters[l.ch] = true;
      modal(R.CHAPTERS[l.ch].name, '<p>' + STORY.CHAPTER_INTRO[l.ch] + '</p>', [{ text: 'Let\'s begin' }]);
      save();
    }
  }

  function openRace() {
    var key = todayKey(), run = R.raceRun(state, key);
    if (run.done) { setTab('daily'); return; }
    var p = raceFor(key, run.shell);
    startPlay({ puzzle: p, kind: 'race', id: p.id, key: key, shell: run.shell, ms: run.cur || 0, name: '🏁 Race · shell ' + (run.shell + 1) + ' of ' + R.RACE_SIZE });
  }

  function openChallenge(i) {
    var C = STORY.CHALLENGES[i];
    modal('⚔️ ' + C.title, '<p class="who">' + C.who + '</p><p>"' + C.ask + '"</p><p class="rule">' + C.rule + '</p>', [
      { text: 'Not now', main: false },
      { text: 'Accept', fn: function () {
        if (!challengeCache[i]) challengeCache[i] = R.challengePuzzle(i);
        startPlay({ puzzle: challengeCache[i], kind: 'challenge', idx: i, id: R.CHALLENGES[i].id, name: '⚔️ ' + C.title, ms: 0 });
      } }
    ]);
  }

  /* Add the time since the last tick to the shell's clock. */
  function flushClock() {
    if (!play || play.t0 == null) return;
    var t = now(); play.ms += t - play.t0; play.t0 = t;
  }
  function timed() { return play && (play.kind === 'race' || play.kind === 'challenge'); }
  function renderClock() {
    if (!timed()) return;
    flushClock();
    var c = $('play-clock'); if (!c) return;
    if (play.kind === 'challenge') {
      var r = R.CHALLENGES[play.idx].rule;
      c.textContent = r.timeSec ? '⏱ ' + R.formatTime(Math.max(0, r.timeSec * 1000 - play.ms)) + ' left' : '⏱ ' + R.formatTime(play.ms);
      c.classList.toggle('hurry', !!r.timeSec && r.timeSec * 1000 - play.ms < 20000);
      if (!play.done && R.challengeBroken(play.idx, play.puzzle, play.board, play.ms) === 'time') challengeFail('time');
    } else {
      var run = state.race[play.key];
      c.textContent = '⏱ ' + R.formatTime(run.ms + play.ms + (run.hints + play.board.hints) * R.RACE_HINT_MS);
    }
  }
  function challengeFail(why) {
    play.done = true; A.wrong(); buzz([60, 40, 60]);
    var i = play.idx;
    modal('Not this time', '<p>' + STORY.CHALLENGE_FAIL[why] + '</p>', [
      { text: 'Back', main: false, fn: closePlay },
      { text: 'Try again', fn: function () { startPlay({ puzzle: play.puzzle, kind: 'challenge', idx: i, id: play.id, name: play.name, ms: 0 }); } }
    ]);
  }

  function openWander(size) {
    var kinds = [
      { n: 3, nums: R.range(1 + Math.floor(Math.random() * 5), 1 + Math.floor(Math.random() * 3), 9), clues: ['gt'], keep: 1 },
      { n: 4, nums: R.range(1, 1, 16), clues: Math.random() < 0.5 ? ['parity'] : [], keep: 4, extra: 1 },
      { n: 4, nums: R.range(Math.floor(Math.random() * 4), 1, 16), clues: ['gt', 'parity'], keep: 4, hideTarget: Math.random() < 0.5 },
      { n: 5, nums: R.range(1, 1, 25), clues: Math.random() < 0.5 ? ['gt'] : ['parity'], keep: 6, extra: 1 }
    ];
    var spec = kinds[size];
    spec.seed = Math.floor(Math.random() * 4294967296);
    var p = R.makePuzzle(spec);
    p.id = 'wander';
    startPlay({ puzzle: p, kind: 'wander', id: 'wander', name: ['Small', 'Big', 'Temple', 'Grand'][size] + ' wandering shell' });
  }

  function startPlay(opts) {
    play = opts;
    play.board = opts.kind === 'wander' || opts.kind === 'challenge' || opts.kind === 'expert' ? R.newBoard(opts.puzzle) : restoreBoard(opts.puzzle, opts.id);
    play.ms = opts.ms || 0;
    play.t0 = timed() ? now() : null;
    play.done = R.isSolved(opts.puzzle, play.board);
    play.okLines = R.lineStatus(opts.puzzle, play.board).map(function (s) { return s.ok; });
    pick = null;
    $('play').classList.remove('hidden');
    $('play').scrollTop = 0;
    document.body.style.overflow = 'hidden';
    $('play-name').textContent = opts.name;
    var p = opts.puzzle;
    $('play-target').innerHTML = (p.hideTarget ? 'Every line adds up to <b>?</b>' : 'Every line adds up to <b>' + R.magicSum(p) + '</b>') +
      (timed() ? ' <span id="play-clock" class="clock"></span>' : '');
    var tip = opts.kind === 'challenge' ? STORY.CHALLENGES[opts.idx].rule : opts.kind === 'expert' ? 'No hints, and at most ' + R.parMoves(p) + ' moves.' : tipFor(p, opts);
    $('play-tip').textContent = tip || '';
    $('play-tip').classList.toggle('hidden', !tip);
    renderBoard();
  }

  function tipFor(p, opts) {
    if (opts.kind === 'level' && opts.index === 0) return 'Tap a stone in the tray, then tap an empty cell. Or drag it there.';
    if (opts.kind === 'level' && opts.index === 1) return 'Tip: five always sits in the middle of the small shell, and stones opposite each other across it add up to ten.';
    if (p.hideTarget) return STORY.TIPS.hidden;
    if (opts.kind === 'level') {
      var inCh = LEVELS.filter(function (x) { return x.ch === p.ch; }).indexOf(p);
      if (inCh > 1) return '';
      if (p.ch === 1) return STORY.TIPS.gt;
      if (p.ch === 2) return STORY.TIPS.four;
      if (p.ch === 3) return STORY.TIPS.parity;
      if (p.ch === 4) return STORY.TIPS.gt + ' ' + STORY.TIPS.parity;
      if (p.ch === 5) return STORY.TIPS.five;
      if (p.ch === 6) return STORY.TIPS.gt;
      if (p.ch === 7) return STORY.TIPS.parity;
      if (p.ch === 9) return STORY.TIPS.gt + ' ' + STORY.TIPS.parity;
    }
    return '';
  }

  function closePlay() {
    if (play && play.kind === 'race' && !play.done) {
      flushClock();
      state.race[play.key].cur = play.ms;
    }
    save();
    play = null; pick = null;
    $('play').classList.add('hidden');
    document.body.style.overflow = '';
    renderAll();
  }

  // ---------- the board ----------

  var geo = null;

  /* Stone size in the tray, so all the stones fit in two rows. */
  function trayStone() {
    var n = play.puzzle.n;
    return n === 3 ? { w: 52, h: 48, fs: 1.2 } : n === 4 ? { w: 40, h: 38, fs: 0.98 } : { w: 36, h: 34, fs: 0.9 };
  }

  function layout() {
    var p = play.puzzle, n = p.n;
    var avail = Math.min(window.innerWidth - 20, 480);
    var ts = trayStone(), gapT = 6;
    var perRow = Math.max(1, Math.floor((avail - 20 + gapT) / (ts.w + gapT)));
    var trayH = Math.ceil(p.nums.length / perRow) * (ts.h + gapT) + 20;
    var tip = $('play-tip');
    var used = document.querySelector('.play-top').offsetHeight + (tip.classList.contains('hidden') ? 0 : tip.offsetHeight + 8) +
      trayH + 14 + 52 + 14 + 10 + 22;
    var maxH = window.innerHeight - used;
    var S = Math.max(200, Math.min(avail, maxH / 0.98));
    var gut = Math.round(S * 0.09), pad = Math.round(S * 0.025);
    var cell = (S - 2 * gut - 2 * pad) / n;
    geo = { n: n, S: S, gut: gut, pad: pad, cell: cell, H: gut + pad * 2 + cell * n + gut * 0.9, trayH: trayH };
    return geo;
  }
  function cellPos(i) {
    var r = Math.floor(i / geo.n), c = i % geo.n;
    return { x: geo.gut + geo.pad + c * geo.cell, y: geo.pad + r * geo.cell };
  }

  function renderBoard() {
    var p = play.puzzle, b = play.board, n = p.n;
    layout();
    var board = $('board');
    board.innerHTML = '';
    board.style.width = geo.S + 'px'; board.style.height = geo.H + 'px';
    board.classList.toggle('solved', !!play.done);
    var bg = el('div', 'shell-bg');
    bg.style.left = geo.gut + 'px'; bg.style.top = '0px';
    bg.style.width = (geo.cell * n + geo.pad * 2) + 'px'; bg.style.height = (geo.cell * n + geo.pad * 2) + 'px';
    board.appendChild(bg);
    var gap = geo.cell * 0.06, fs = Math.round(geo.cell * (n === 3 ? 0.36 : 0.34));
    var broken = R.brokenClues(p, b);
    for (var i = 0; i < n * n; i++) {
      var pos = cellPos(i);
      var given = R.isGiven(p, i), hinted = b.hinted[i];
      var cEl = el('button', 'cell' + (given ? ' given' : '') + (hinted ? ' hinted' : ''));
      cEl.dataset.cell = i;
      cEl.style.left = (pos.x + gap) + 'px'; cEl.style.top = (pos.y + gap) + 'px';
      cEl.style.width = cEl.style.height = (geo.cell - 2 * gap) + 'px';
      if (pick && pick.from === 'cell' && pick.c === i) cEl.classList.add('picked');
      if (pick && pick.from === 'tray' && b.cells[i] == null) cEl.classList.add('target');
      var v = b.cells[i];
      if (v != null) {
        var st = el('div', 'stone', String(v));
        st.style.fontSize = (String(v).length > 1 ? fs * 0.9 : fs) + 'px';
        cEl.appendChild(st);
        cEl.setAttribute('aria-label', 'Cell ' + (i + 1) + ': ' + v + (given ? ', placed by the turtle' : ''));
      } else cEl.setAttribute('aria-label', 'Cell ' + (i + 1) + ': empty');
      var par = p.parity && p.parity[i];
      if (par) cEl.appendChild(el('i', 'pdot ' + par + (broken.parity[i] ? ' broken' : '')));
      board.appendChild(cEl);
    }
    (p.gt || []).forEach(function (pair, k) {
      var a = cellPos(pair[0]), c = cellPos(pair[1]);
      var horiz = Math.abs(pair[0] - pair[1]) === 1;
      var size = geo.cell * 0.28;
      var rp = el('div', 'ripple' + (broken.gt[k] ? ' broken' : ''));
      var cx = (a.x + c.x) / 2 + geo.cell / 2, cy = (a.y + c.y) / 2 + geo.cell / 2;
      rp.style.left = (cx - size / 2) + 'px'; rp.style.top = (cy - size / 2) + 'px';
      rp.style.width = rp.style.height = size + 'px';
      // chevron points at the smaller stone
      var dir = horiz ? (pair[1] > pair[0] ? 0 : 180) : (pair[1] > pair[0] ? 90 : 270);
      rp.innerHTML = '<svg viewBox="-10 -10 20 20"><circle r="9.5" fill="rgba(40,70,90,0.75)"/><path d="M-3,-6 L4,0 L-3,6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" transform="rotate(' + dir + ')"/></svg>';
      board.appendChild(rp);
    });
    // line sums
    var status = R.lineStatus(p, b), hide = p.hideTarget;
    function sumEl(s, x, y, w, h, prefix) {
      var e = el('div', 'sum' + (s.ok ? ' ok' : (s.over && s.full) ? ' over' : ''), (prefix ? '<span class="dg">' + prefix + '</span>' : '') + (s.sum || '·'));
      e.style.left = x + 'px'; e.style.top = y + 'px'; e.style.width = w + 'px'; e.style.height = h + 'px';
      if (hide && s.full) { e.className = 'sum' + (allSame(status) ? ' ok' : ''); }
      board.appendChild(e);
    }
    var shellR = geo.gut + geo.pad * 2 + geo.cell * n, shellB = geo.pad * 2 + geo.cell * n;
    for (var r = 0; r < n; r++) sumEl(status[r], shellR, geo.pad + r * geo.cell, geo.gut, geo.cell);
    for (var c2 = 0; c2 < n; c2++) sumEl(status[n + c2], geo.gut + geo.pad + c2 * geo.cell, shellB, geo.cell, geo.gut * 0.9);
    sumEl(status[2 * n], shellR, shellB, geo.gut, geo.gut * 0.9, '↘');
    sumEl(status[2 * n + 1], 0, shellB, geo.gut, geo.gut * 0.9, '↙');

    renderTray();
    var par = R.parMoves(p);
    $('play-moves').innerHTML = b.moves + ' moves<br><span style="opacity:.75">' + (b.moves <= par ? '★ ≤ ' + par : 'par ' + par) + '</span>';
    var tokens = state.hintTokens;
    $('hint-label').textContent = play.kind === 'race' ? 'Hint · +30 s' : tokens ? 'Hint · ' + tokens + ' ✦' : 'Hint · ' + R.HINT_TEA + ' 🍵';
    var noHints = play.kind === 'expert' || (play.kind === 'challenge' && R.CHALLENGES[play.idx].rule.noHints);
    $('btn-undo').disabled = !b.history.length || play.done;
    $('btn-clear').disabled = play.done;
    $('btn-hint').disabled = play.done || noHints;
    renderClock();
  }

  function allSame(status) {
    if (!status.every(function (s) { return s.full; })) return false;
    return status.every(function (s) { return s.sum === status[0].sum; });
  }

  function renderTray() {
    var tray = $('tray'); tray.innerHTML = '';
    tray.style.minHeight = geo.trayH + 'px';
    var ts = trayStone();
    var left = R.trayOf(play.puzzle, play.board);
    if (!left.length) {
      tray.appendChild(el('div', 'empty-note', play.done ? 'The shell glows. The river is listening.' : 'All stones are placed. Do the lines add up?'));
      return;
    }
    var fs = (left.some(function (v) { return v >= 10; }) ? ts.fs * 0.9 : ts.fs) + 'rem';
    left.forEach(function (v) {
      var s = el('button', 'stone' + (pick && pick.from === 'tray' && pick.v === v ? ' picked' : ''), String(v));
      s.dataset.tray = v;
      s.style.fontSize = fs; s.style.width = ts.w + 'px'; s.style.height = ts.h + 'px';
      s.setAttribute('aria-label', 'Stone ' + v);
      tray.appendChild(s);
    });
  }

  function rankOf(v) { return play.puzzle.nums.slice().sort(function (a, b) { return a - b; }).indexOf(v); }

  // ---------- input: tap and drag ----------

  var drag = null;

  function targetAt(x, y) {
    var e = document.elementFromPoint(x, y);
    while (e && e !== document.body) {
      if (e.dataset && e.dataset.cell != null) return { cell: +e.dataset.cell };
      if (e.id === 'tray') return { tray: true };
      e = e.parentElement;
    }
    return null;
  }

  function onDown(e) {
    if (!play || play.done) return;
    var t = e.target.closest('[data-cell],[data-tray]');
    if (!t) return;
    A.init();
    var src = t.dataset.tray != null ? { from: 'tray', v: +t.dataset.tray } : { from: 'cell', c: +t.dataset.cell };
    if (src.from === 'cell' && play.board.cells[src.c] == null) src = { from: 'empty', c: src.c };
    drag = { src: src, x: e.clientX, y: e.clientY, moved: false, ghost: null, id: e.pointerId };
  }

  function onMove(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && dx * dx + dy * dy > 64) {
      var v = drag.src.from === 'tray' ? drag.src.v : drag.src.from === 'cell' ? play.board.cells[drag.src.c] : null;
      var src = drag.src;
      if (v == null || (src.from === 'cell' && (R.isGiven(play.puzzle, src.c) || play.board.hinted[src.c]))) { drag = null; return; }
      drag.moved = true;
      drag.ghost = el('div', 'stone ghost', String(v));
      document.body.appendChild(drag.ghost);
      pick = drag.src.from === 'tray' ? { from: 'tray', v: v } : { from: 'cell', c: src.c };
      renderBoard();
    }
    if (drag.moved) {
      drag.ghost.style.left = e.clientX + 'px'; drag.ghost.style.top = e.clientY + 'px';
      e.preventDefault();
    }
  }

  function onUp(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag; drag = null;
    if (d.ghost) d.ghost.remove();
    if (d.moved) {
      var tgt = targetAt(e.clientX, e.clientY);
      if (tgt && tgt.cell != null) dropOn(tgt.cell);
      else if (tgt && tgt.tray && pick.from === 'cell') liftCell(pick.c);
      pick = null; renderBoard();
      return;
    }
    // a tap
    if (d.src.from === 'tray') tapTray(d.src.v);
    else tapCell(d.src.c);
  }

  function tapTray(v) {
    if (pick && pick.from === 'cell') { // put the tray stone where the picked stone is
      var c = pick.c; pick = null;
      if (R.place(play.puzzle, play.board, c, v)) afterChange(c, v);
      return;
    }
    pick = (pick && pick.from === 'tray' && pick.v === v) ? null : { from: 'tray', v: v };
    A.lift();
    renderBoard();
  }

  function tapCell(c) {
    var p = play.puzzle, b = play.board;
    if (R.isGiven(p, c) || b.hinted[c]) { shake(c); return; }
    if (pick && pick.from === 'tray') { dropOn(c); pick = null; renderBoard(); return; }
    if (pick && pick.from === 'cell') {
      if (pick.c === c) { liftCell(c); pick = null; renderBoard(); return; }
      dropOn(c); pick = null; renderBoard(); return;
    }
    if (b.cells[c] != null) { pick = { from: 'cell', c: c }; A.lift(); renderBoard(); return; }
    // empty cell with nothing picked: if only one stone is left, place it
    var left = R.trayOf(p, b);
    if (left.length === 1) { if (R.place(p, b, c, left[0])) afterChange(c, left[0]); return; }
    shakeTray();
  }

  function dropOn(c) {
    var p = play.puzzle, b = play.board;
    if (R.isGiven(p, c) || b.hinted[c]) { shake(c); return; }
    if (pick.from === 'tray') {
      if (R.place(p, b, c, pick.v)) afterChange(c, pick.v);
    } else if (pick.from === 'cell' && pick.c !== c) {
      var v = b.cells[pick.c];
      if (R.swap(p, b, pick.c, c)) afterChange(c, v);
    }
  }

  function liftCell(c) {
    var v = R.lift(play.puzzle, play.board, c);
    if (v != null) { A.lift(); afterChange(-1, null); }
  }

  function shake(c) {
    var e = document.querySelector('[data-cell="' + c + '"]');
    if (e) { e.classList.remove('shake'); void e.offsetWidth; e.classList.add('shake'); }
    A.wrong();
  }
  function shakeTray() {
    var t = $('tray'); t.classList.remove('shake'); void t.offsetWidth; t.classList.add('shake');
  }

  function afterChange(cell, v) {
    var p = play.puzzle, b = play.board;
    if (v != null) { A.stone(rankOf(v)); buzz(8); }
    var st = R.lineStatus(p, b);
    var newly = false;
    st.forEach(function (s, i) { if (s.ok && !play.okLines[i]) newly = true; });
    play.okLines = st.map(function (s) { return s.ok; });
    if (newly && !p.hideTarget) setTimeout(function () { A.line(); }, 120);
    if (R.isSolved(p, b)) { solved(); return; }
    if (play.kind === 'challenge' && R.challengeBroken(play.idx, p, b, 0) === 'moves') { renderBoard(); challengeFail('moves'); return; }
    if (play.kind === 'expert' && b.moves >= R.parMoves(p)) { renderBoard(); expertFail(); return; }
    if (!R.trayOf(p, b).length) toast('Not quite. Find a line that does not add up and swap a stone.');
    renderBoard();
    if (now() - lastSave > 2000) save();
  }

  // ---------- hints, undo, clear ----------

  function useHint() {
    if (!play || play.done) return;
    A.init();
    if (play.kind === 'race') {
      modal('Ask the turtle?', '<p>In the race hints are free, but each one adds <b>30 seconds</b> to your time.</p>', [
        { text: 'Not yet', main: false },
        { text: 'Use a hint', fn: function () { giveHint(); } }
      ]);
      return;
    }
    var cost = state.hintTokens > 0 ? '1 turtle gift ✦' : R.HINT_TEA + ' tea 🍵';
    if (state.hintTokens <= 0 && state.tea < R.HINT_TEA) {
      modal('No hints in your pocket', '<p>A hint costs ' + R.HINT_TEA + ' tea, and you have ' + fmt(state.tea) + '. Collect the tea basket, or tap the turtle in the river: every four hours it has a gift.</p>');
      return;
    }
    modal('Ask the turtle?', '<p>The turtle sets one stone right for good. It costs ' + cost + ', and this shell can then give at most two stars.</p>', [
      { text: 'Not yet', main: false },
      {
        text: 'Use a hint', fn: function () {
          if (!R.payHint(state)) return;
          giveHint();
        }
      }
    ]);
  }

  function giveHint() {
    var c = R.hint(play.puzzle, play.board);
    if (c >= 0) {
      A.stone(rankOf(play.puzzle.solution[c])); A.turtle();
      pick = null;
      afterChange(c, null);
      var e = document.querySelector('[data-cell="' + c + '"]');
      if (e) e.classList.add('shake');
    }
    save(); renderTop();
  }

  // ---------- solved ----------

  function solved() {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    var p = play.puzzle, b = play.board;
    play.done = true; pick = null;
    renderBoard();
    A.solved(); buzz([20, 60, 20, 60, 40]);
    scene.splash = 1;
    var stars = R.starsFor(p, b);
    var html = '<div class="stars">' + '★★★'.split('').map(function (s, i) { return i < stars ? s : '<span class="off">★</span>'; }).join('') + '</div>';
    var why = [];
    why.push(b.hints ? 'hint used' : 'no hints ★');
    why.push(b.moves <= R.parMoves(p) ? b.moves + ' moves ★' : b.moves + ' moves (★ at ' + R.parMoves(p) + ')');
    var reward = '', buttons = [], smart = null;
    var buildBefore = buildableCount();
    if (play.kind === 'level') {
      var res = R.recordSolve(state, play.id, stars, now());
      if (window.Leaderboard && Leaderboard.season) Leaderboard.season({ level: play.id, stars: stars });
      delete state.boards[play.id];
      reward = (res.newStars + res.bonusLotus ? '+' + (res.newStars + res.bonusLotus) + ' 🪷' + (res.bonusLotus ? ' (🔥 +1)' : '') + ' · ' : '') + '+' + res.tea + ' 🍵' + (R.hasPerk(state, 'gold', now()) ? ' ✨' : '');
      var ni = nextLevelIndex();
      buttons.push({ text: 'Back to the valley', main: false, fn: closePlay });
      smart = { level: play.id, fact: true };
      if (ni >= 0) buttons.push({ text: 'Next shell', fn: function () { save(); openLevel(ni); } });
    } else if (play.kind === 'race') {
      flushClock(); play.t0 = null;
      var rr = R.raceSolved(state, play.key, play.ms, b.hints);
      state.race[play.key].cur = 0;
      delete state.boards[play.id];
      why = [];
      if (!rr.finished) {
        reward = 'Shell ' + rr.run.shell + ' of ' + R.RACE_SIZE + ' · ⏱ ' + R.formatTime(R.raceTotal(rr.run));
        buttons.push({ text: 'Pause', main: false, fn: closePlay });
        buttons.push({ text: 'Next shell', fn: function () { save(); openRace(); } });
      } else {
        var d = rr.daily || {};
        reward = '🏁 ' + R.formatTime(R.raceTotal(rr.run)) + (d.already === false ? ' · +' + d.lotus + ' 🪷 · +' + d.tea + ' 🍵 · 🔥 ' + d.streak : '');
        if (d.already === false) {
          html += '<div class="streak-pop"><span class="flame">🔥</span><b>' + d.streak + ' day streak</b>' +
            (d.grace ? '<small>🛟 Your streak saver kept it alive.</small>' : '') +
            (d.hint ? '<small>✦ Morning hint: +1 hint</small>' : '') +
            (d.newPerk ? '<small class="newperk">New perk! ' + d.newPerk.icon + ' ' + d.newPerk.name + ': ' + d.newPerk.text + '</small>' : '') + '</div>';
        }
        var key = play.key;
        buttons.push({ text: 'See the board', fn: function () {
          var post = function () {
            BOARD.submit(key, { name: state.name, ms: rr.run.ms, hints: rr.run.hints }).then(function (ok) {
              if (!ok) toast('Could not reach the online board. Your time is saved here.');
              closePlay(); setTab('daily');
            });
          };
          if (state.name) post(); else askName(post);
        } });
      }
    } else if (play.kind === 'challenge') {
      flushClock(); play.t0 = null;
      var ci = play.idx, cr = R.recordChallenge(state, ci), C = STORY.CHALLENGES[ci];
      why = ['⏱ ' + R.formatTime(play.ms), b.moves + ' moves'];
      reward = (cr.lotus ? '+' + cr.lotus + ' 🪷 · ' : '') + '+' + cr.tea + ' 🍵';
      html = '<p class="who">' + C.who + '</p><p style="font-style:italic">' + C.done + '</p>';
      if (cr.first && ci + 1 < R.CHAPTERS.length) html += '<p class="why">🔓 ' + R.CHAPTERS[ci + 1].name + ' is open.</p>';
      if (cr.first && ci + 1 === R.CHAPTERS.length) html += '<p class="why">🐢 The story is done. The daily race and wandering shells go on for ever.</p>';
      buttons.push({ text: 'Back to the valley', fn: closePlay });
    } else if (play.kind === 'expert') {
      state.expert = (state.expert || 0) + 1;
      state.tea += 25;
      reward = '🎓 ' + state.expert + ' solved · +25 🍵';
      why = [b.moves + ' of ' + R.parMoves(p) + ' moves'];
      smart = { level: 'x' + state.expert, fact: true };
      buttons.push({ text: 'Back', main: false, fn: closePlay });
      buttons.push({ text: 'Next expert shell', fn: openExpert });
    } else {
      var tea = 6 + 4 * stars;
      state.tea += tea;
      reward = '+' + tea + ' 🍵';
      buttons.push({ text: 'Back', main: false, fn: closePlay });
      buttons.push({ text: 'Another one', fn: function () { openWander(p.n === 3 ? 0 : p.n === 5 ? 3 : p.hideTarget || (p.gt && p.gt.length) ? 2 : 1); } });
    }
    html += '<p class="reward">' + reward + '</p><p class="why">' + why.join(' · ') + '</p>';
    html += '<p style="text-align:center;font-style:italic">' + pickOne(STORY.SOLVED) + (p.hideTarget ? ' Every line made ' + R.magicSum(p) + '.' : '') + '</p>';
    if (buildableCount() > buildBefore || (buildableCount() && play.kind !== 'wander')) html += '<p class="why">🏮 Something in the village can be restored.</p>';
    if (smart && window.Smart) {
      smart.won = true;
      if (!b.hints) smart.perfect = { you: b.moves, best: R.emptyCount(p), unit: 'moves' };
      html += Smart.resultHtml(smart);
    }
    if (play.kind === 'race' && buttons.length === 1 && window.Leaderboard) html += Leaderboard.compareHtml('today');
    save(); renderTop();
    var title = play.kind === 'challenge' ? '⚔️ Challenge beaten!' : play.kind === 'race' ? (buttons.length === 1 ? '🏁 Race finished!' : 'Shell balanced') : 'The shell is balanced';
    setTimeout(function () { modal(title, html, buttons); }, 900);
  }

  // ---------- welcome back ----------

  function welcome() {
    if (!state.seenIntro) {
      state.seenIntro = true;
      save();
      // a new player meets the picture first (the story is under Legend); links to a race or a friend's board lead past it
      if (!/[?&]daily/.test(location.search) && location.hash.length < 2) $('splash').classList.remove('hidden');
      return;
    }
    var away = now() - (state.lastSeen || now());
    if (away > 20 * 60000 && state.basket >= 1) {
      var lines = '<p>You were away for ' + duration(away) + '. The tea pickers filled the basket with <b>' + fmt(state.basket) + '</b> tea.</p>';
      if (!state.daily[todayKey()]) lines += '<p>🏁 Today\'s race is waiting' + (R.liveStreak(state, todayKey()) ? ', and your 🔥 ' + state.streak + '-day streak with it' + (R.activePerks(state, now()).length ? ' (' + R.activePerks(state, now()).map(function (p) { return p.icon; }).join(' ') + ' perks)' : '') + '.' : '.') + '</p>';
      if (R.turtleReady(state, now())) lines += '<p>✦ The turtle has a gift for you. Tap it in the river.</p>';
      modal('Welcome back', lines, [{ text: 'Collect the tea', fn: collectBasket }]);
    }
  }

  // ---------- loop ----------

  function frame(ts) {
    var dt = lastFrame ? Math.min(0.1, (ts - lastFrame) / 1000) : 0;
    lastFrame = ts;
    if (!play) scene.draw(dt); else scene.t += dt;
    A.update(scene.flood > 0.3 ? (scene.flood - 0.3) / 0.7 : 0);
    if (now() - lastUi > 1000) {
      lastUi = now();
      if (play && !play.done) renderClock();
      R.tick(state, now());
      if (!play) renderTop();
    }
    if (now() - lastSave > 15000) save();
    requestAnimationFrame(frame);
  }

  // ---------- start ----------

  function init() {
    state = R.loadState(Store.load(), now());
    R.tick(state, now());
    scene = new window.LoShuScene($('scene'));
    applySettings();
    var q = new URLSearchParams(location.search);
    if (q.has('hour')) scene.hourOverride = +q.get('hour');

    document.querySelectorAll('.nav').forEach(function (b) { b.onclick = function () { A.init(); A.tap(); setTab(b.dataset.tab); }; });
    $('btn-basket').onclick = collectBasket;
    $('chip-streak').onclick = function () { A.init(); A.tap(); showPerks(); };
    $('scene').addEventListener('click', tapScene);
    $('btn-splash').onclick = function () {
      A.init(); A.tap(); $('splash').classList.add('hidden');
      state.seenChapters = state.seenChapters || {}; state.seenChapters[0] = true;   // straight to the first shell, no card in between
      openLevel(0);
    };
    $('btn-back').onclick = function () { A.tap(); closePlay(); };
    $('btn-undo').onclick = function () { if (play && R.undo(play.board)) { pick = null; A.lift(); afterChange(-1, null); } };
    $('btn-clear').onclick = function () {
      if (!play) return;
      R.clearBoard(play.puzzle, play.board); pick = null; A.lift(); afterChange(-1, null);
    };
    $('btn-hint').onclick = useHint;
    $('tray').addEventListener('click', function (e) {
      if (e.target === $('tray') && pick && pick.from === 'cell') { liftCell(pick.c); pick = null; renderBoard(); }
    });
    var playEl = $('play');
    playEl.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', function () { if (drag && drag.ghost) drag.ghost.remove(); drag = null; });
    window.addEventListener('resize', function () { scene.resize(); if (play) renderBoard(); });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { if (timed()) { flushClock(); play.t0 = null; if (play.kind === 'race') state.race[play.key].cur = play.ms; } save(); }
      else { if (timed() && !play.done) play.t0 = now(); R.tick(state, now()); renderAll(); }
    });
    window.addEventListener('pagehide', save);
    document.addEventListener('keydown', function (e) {
      if (!play) return;
      if (e.key === 'Escape') closePlay();
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') $('btn-undo').click();
    });

    var shared = BOARD.mergeFromHash(location.hash);
    renderAll();
    welcome();
    if (shared && state.seenIntro) { history.replaceState(null, '', location.pathname + location.search); setTab('daily'); showDayBoard(shared); }
    requestAnimationFrame(frame);

    // test hook: ?play=<level id> opens a level directly
    if (q.has('play')) {
      var idx = LEVELS.map(function (l) { return l.id; }).indexOf(q.get('play'));
      if (idx >= 0) { $('splash').classList.add('hidden'); closeModal(); openLevel(idx); closeModal(); }
    }
  }

  init();
})();
