/*
 * The Labyrinth of Daedalus: screens, input and the game loop.
 */
(function () {
  'use strict';

  var R = window.LabyrinthRules;
  var LV = window.LabyrinthLevels;
  var STORY = window.LabyrinthStory;
  var Store = window.LabyrinthStorage;
  var A = window.LabyrinthAudio;

  var LEVELS = LV.LEVELS.map(R.loadLevel);
  var state;
  var board, island;
  var screen = 'island';
  var play = null;            // the room being played
  var dailyCache = {};
  DayClock.watch(function () { return screen === 'room' && play && play.kind === 'daily' && !play.done; }, 'room-chapter');
  var lastSave = 0, lastTick = 0, lastShopKey = '', lineIdx = 0, lastLine = 0;

  var $ = function (id) { return document.getElementById(id); };

  // ---------- small helpers ----------

  function fmt(n) { return Math.floor(n).toLocaleString('en-US'); }
  function today() { return R.dayKey(new Date()); }
  function paras(lines) { return lines.map(function (l) { return '<p>' + l + '</p>'; }).join(''); }
  function buzz(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* ignore */ } }

  function toast(text, kind) {
    var d = document.createElement('div');
    d.className = 'toast ' + (kind || '');
    d.textContent = text;
    var box = $('toasts');
    box.appendChild(d);
    while (box.children.length > 3) box.removeChild(box.firstChild);
    setTimeout(function () { d.classList.add('out'); }, 3200);
    setTimeout(function () { d.remove(); }, 4000);
  }

  function modal(title, bodyHtml, buttons) {
    $('modal-title').textContent = title;
    $('modal-body').innerHTML = bodyHtml;
    var box = $('modal-buttons');
    box.innerHTML = '';
    buttons.forEach(function (b) {
      var el = document.createElement('button');
      el.textContent = b.label;
      el.className = 'btn ' + (b.cls || '');
      el.onclick = function () { A.init(); if (!b.keep) $('modal').classList.add('hidden'); if (b.fn) b.fn(el); };
      box.appendChild(el);
    });
    $('modal').classList.remove('hidden');
  }
  function modalOpen() { return !$('modal').classList.contains('hidden'); }

  function bumpChip(id) { var el = $(id).parentNode; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }

  function save() { state.lastSeen = Date.now(); Store.save(R.serialize(state)); lastSave = performance.now(); }

  // ---------- progress ----------

  function finished(id) { return !!state.best[id]; }
  function unlocked(k) { return k === 0 || finished(LEVELS[k - 1].id); }
  function nextStoryIndex() { for (var k = 0; k < LEVELS.length; k++) if (!finished(LEVELS[k].id)) return k; return -1; }
  function storyProgress() { var n = 0; LEVELS.forEach(function (l) { if (finished(l.id)) n++; }); return Math.min(1, n / 30); } // the island is complete with the 30 rooms of the story
  function chapterDone(ch) { return LEVELS.filter(function (l) { return l.ch === ch; }).every(function (l) { return finished(l.id); }); }
  function nightOpen() { return chapterDone(3); }

  function dailyLevel() {
    var key = today();
    if (!dailyCache[key]) dailyCache[key] = R.dailyLevel(key);
    return dailyCache[key];
  }

  // ---------- top bar ----------

  function renderTop() {
    $('v-olives').textContent = fmt(state.olives);
    $('v-stars').textContent = R.totalStars(state);
    $('v-spools').textContent = state.spools;
  }

  // ---------- island ----------

  function shopRow(icon, name, desc, cost, cls, fn) {
    var b = document.createElement('button');
    b.className = 'item ' + cls;
    b.innerHTML = '<span class="icon">' + icon + '</span><span><span class="name"></span><span class="desc"></span></span><span class="cost"></span>';
    b.querySelector('.name').textContent = name;
    b.querySelector('.desc').textContent = desc;
    b.querySelector('.cost').textContent = cost;
    if (fn) b.onclick = fn;
    return b;
  }

  function renderShop(force) {
    var key = state.olives + '|' + state.trees + '|' + JSON.stringify(state.built);
    if (!force && key === lastShopKey) return;
    lastShopKey = key;
    var box = $('shop');
    box.innerHTML = '';
    var tc = R.treeCost(state);
    if (state.trees < R.TREE_MAX) {
      box.appendChild(shopRow('🌳', 'Olive tree (' + state.trees + '/' + R.TREE_MAX + ')',
        'Grows olives while you are away. They collect in the basket.', '🫒 ' + fmt(tc),
        R.canPlantTree(state) ? '' : 'cant', function () {
          A.init();
          if (R.plantTree(state)) { A.build(); toast('A new olive tree on the hillside 🌳', 'gold'); after(); }
          else toast('Not enough olives yet. Open a room in the labyrinth!');
        }));
    } else {
      box.appendChild(shopRow('🌳', 'Olive grove', 'All twelve trees are planted.', 'Done', 'built'));
    }
    var shownLocked = 0;
    R.BUILDINGS.forEach(function (b) {
      if (state.built[b.id]) { box.appendChild(shopRow(b.icon, b.name, b.text, '✓ Built', 'built')); return; }
      if (b.finale && !finished('c5r6')) {
        if (shownLocked++ < 2) box.appendChild(shopRow('🔒', b.name, 'Reach the heart of the labyrinth first.', '🫒 ' + fmt(b.cost), 'locked'));
        return;
      }
      box.appendChild(shopRow(b.icon, b.name, b.text, '🫒 ' + fmt(b.cost), R.canBuild(state, b.id) ? '' : 'cant', function () {
        A.init();
        if (R.build(state, b.id)) {
          A.build(); buzz(20);
          toast(b.name + ' is built ' + b.icon, 'gold');
          if (b.finale) modal('Asterion\'s garden', paras(['Asterion walks out into the sun for the first time. He sits among the flowers and does not say anything for a long while.', 'Then he hums. It sounds like rain on a roof.', 'Thank you for playing. The room of the day and the night rooms are always open.']), [{ label: 'Stay a while' }]);
          after();
        } else toast('Not enough olives yet.');
      }));
    });
  }

  function renderIslandBits(now) {
    var n = Math.floor(state.grovePending || 0);
    $('btn-basket').classList.toggle('hidden', n < 1);
    $('basket-n').textContent = 'Collect ' + fmt(n) + ' 🫒';
    $('btn-boat').classList.toggle('hidden', !R.boatReady(state, now));
    $('btn-owl').classList.toggle('hidden', !R.owlHere(state, now));
    var rate = R.groveRate(state);
    $('rate-line').textContent = rate > 0 ? 'The grove grows ' + fmt(rate) + ' olives an hour (up to ' + R.OFFLINE_CAP_HOURS + ' hours while you are away).' : 'Plant olive trees to grow olives while you are away.';
    if (now - lastLine > 15000) { lastLine = now; $('island-line').textContent = STORY.islandLine(lineIdx++); }
    var islandDot = n >= 10 || R.boatReady(state, now) || R.owlHere(state, now);
    $('dot-island').classList.toggle('hidden', !islandDot || screen === 'island');
    $('dot-map').classList.toggle('hidden', !!state.daily.done[today()] || screen === 'map');
  }

  function collectBasket() {
    A.init();
    var n = R.collectBasket(state);
    if (n > 0) { A.coin(0); A.coin(2); toast('+' + fmt(n) + ' olives from the grove 🧺', 'gold'); after(); }
  }
  function unloadBoat() {
    A.init();
    var n = R.unloadBoat(state, Date.now());
    if (n > 0) { A.build(); toast('The boat brings ' + fmt(n) + ' olives ⛵', 'gold'); after(); }
  }
  function patOwl() {
    A.init();
    var n = R.patOwl(state, Date.now());
    if (n > 0) { A.owl(); toast('The owl hoots softly and leaves ' + fmt(n) + ' olives 🦉', 'gold'); after(); }
  }

  // ---------- map ----------

  function stars(n) { return '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n); }

  function renderMap() {
    var key = today(), done = state.daily.done[key];
    var streak = R.liveStreak(state, key);
    $('daily-card').classList.toggle('done', !!done);
    $('daily-streak').textContent = streak ? '🔥 ' + streak + ' day' + (streak > 1 ? 's' : '') : 'Start a streak';
    $('daily-sub').textContent = done
      ? 'Done for today ' + stars(done) + '. A new room opens at midnight.'
      : 'A new room every day for everyone. Olives, a streak bonus and a keepsake for the notebook.';

    var box = $('chapters'); box.innerHTML = '';
    var next = nextStoryIndex();
    LV.CHAPTERS.forEach(function (name, ci) {
      var wrap = document.createElement('div'); wrap.className = 'chapter';
      var got = 0;
      LEVELS.forEach(function (l) { if (l.ch === ci + 1 && state.best[l.id]) got += state.best[l.id].stars; });
      wrap.innerHTML = '<h3><span></span><small>' + got + ' / 18 ★</small></h3><div class="ch-sub"></div><div class="rooms"></div>';
      wrap.querySelector('h3 span').textContent = (ci + 1) + '. ' + name;
      wrap.querySelector('.ch-sub').textContent = STORY.CHAPTERS[ci].sub;
      var grid = wrap.querySelector('.rooms');
      LEVELS.forEach(function (l, k) {
        if (l.ch !== ci + 1) return;
        var b = document.createElement('button'), best = state.best[l.id];
        b.className = 'room-btn' + (unlocked(k) ? '' : ' locked') + (k === next ? ' next' : '') + (best && best.golden ? ' golden' : '');
        b.innerHTML = '<span class="rn"></span><span class="rt"></span><span class="rs"></span>';
        b.querySelector('.rn').textContent = 'Room ' + (k % 6 + 1) + (best && best.golden ? ' · 🧵' : '');
        b.querySelector('.rt').textContent = unlocked(k) ? l.name : '🔒';
        b.querySelector('.rs').textContent = best ? stars(best.stars) : (unlocked(k) ? '' : '');
        b.onclick = function () {
          A.init();
          if (!unlocked(k)) { toast('Open the room before it first.'); return; }
          startRoom({ kind: 'story', index: k, level: l });
        };
        grid.appendChild(b);
      });
      box.appendChild(wrap);
    });

    var nc = $('night-card');
    nc.classList.remove('hidden');
    $('night-sub').textContent = nightOpen()
      ? 'Endless rooms by moonlight. Night room ' + (state.night + 1) + ' is waiting. (' + state.night + ' opened)'
      : '🔒 Finish The Bronze Halls to open endless rooms by moonlight.';
  }

  // ---------- notebook ----------

  function renderNotebook() {
    var pages = $('pages'); pages.innerHTML = '';
    var intro = document.createElement('div'); intro.className = 'page';
    intro.innerHTML = '<h4>Home again</h4>' + paras(STORY.INTRO);
    pages.appendChild(intro);
    STORY.CHAPTERS.forEach(function (c, ci) {
      var open = LEVELS.some(function (l) { return l.ch === ci + 1 && finished(l.id); });
      var d = document.createElement('div'); d.className = 'page' + (open ? '' : ' locked');
      d.innerHTML = '<h4></h4>' + (open ? paras(c.page) : '<p>Open a room in this wing to read this page.</p>');
      d.querySelector('h4').textContent = LV.CHAPTERS[ci];
      pages.appendChild(d);
    });
    if (finished('c5r6')) {
      var e = document.createElement('div'); e.className = 'page';
      e.innerHTML = '<h4>The heart</h4>' + paras(STORY.ENDING);
      pages.appendChild(e);
    }
    var ks = $('keepsakes'); ks.innerHTML = '';
    STORY.KEEPSAKES.forEach(function (k, i) {
      var b = document.createElement('button');
      var have = i < state.keepsakes;
      b.className = 'keep' + (have ? '' : ' none');
      b.textContent = have ? k.icon : '?';
      b.onclick = function () { toast(have ? k.icon + ' ' + k.name + '. ' + k.text : 'Finish a room of the day to find a keepsake.'); };
      ks.appendChild(b);
    });
    var golden = 0;
    Object.keys(state.best).forEach(function (id) { if (state.best[id].golden) golden++; });
    var rows = [
      ['Rooms opened', state.stats.rooms], ['Stones slid', state.stats.moves],
      ['Stars', R.totalStars(state) + ' / ' + LV.LEVELS.length * 3], ['Golden threads 🧵', golden + ' / ' + LV.LEVELS.length],
      ['Best streak', state.daily.best + ' days'], ['Night rooms', state.night],
      ['Hints used', state.stats.hints], ['Olive trees', state.trees]
    ];
    $('tally').innerHTML = rows.map(function (r) { return '<div>' + r[0] + ' <b>' + r[1] + '</b></div>'; }).join('');
  }

  // ---------- screens ----------

  function show(name) {
    screen = name;
    ['island', 'map', 'notebook', 'room'].forEach(function (s) { $('screen-' + s).classList.toggle('hidden', s !== name); });
    $('tabbar').classList.toggle('hidden', name === 'room');
    document.querySelectorAll('.tab').forEach(function (t) { t.classList.toggle('active', t.dataset.screen === name); });
    if (name === 'island') { island.resize(); renderShop(true); }
    if (name === 'map') renderMap();
    if (name === 'notebook') renderNotebook();
    if (name === 'room') board.resize();
    window.scrollTo(0, 0);
  }

  function after() { renderTop(); renderShop(); if (screen === 'map') renderMap(); save(); }

  // ---------- playing a room ----------

  function startRoom(opts) {
    var level = opts.level;
    if (opts.kind === 'daily') level = dailyLevel();
    if (opts.kind === 'night') level = R.nightLevel(state.night);
    play = { kind: opts.kind, index: opts.index, level: level, cells: level.cells, history: [], moves: 0,
      litLamps: 0, heartSaid: false, done: false, solPos: 0 };
    if (opts.kind === 'story') LevelTime.start(level.id);
    board.setRoom(level, level.cells);
    $('room-chapter').textContent = opts.kind === 'story' ? LV.CHAPTERS[level.ch - 1] + ' · Room ' + (opts.index % 6 + 1)
      : opts.kind === 'daily' ? today() : 'Endless rooms by moonlight';
    $('room-name').textContent = level.name;
    $('r-par').textContent = level.par;
    $('btn-finish').classList.add('hidden');
    play.litLamps = board.flowInfo.lamps;
    renderRoomStats();
    show('room');
    board.resize();
    var tip = null;
    if (opts.kind === 'story') {
      var first = opts.index % 6 === 0 && !finished(level.id);
      if (first || (opts.index === 0)) tip = STORY.CHAPTERS[level.ch - 1].tip;
    }
    if (opts.kind === 'night' && level.needCake) tip = STORY.CHAPTERS[4].tip;
    showTip(tip);
  }

  function tipHeight(el) {
    var was = el.classList.contains('hidden');
    el.classList.remove('hidden');
    var h = el.offsetHeight + 6;
    el.classList.toggle('hidden', was);
    return h;
  }

  function showTip(text) {
    var el = $('room-tip');
    clearTimeout(showTip.timer);
    // The board keeps its place below the tip until the next room, so nothing jumps when the tip goes.
    el.parentNode.classList.toggle('has-tip', !!text);
    if (text) el.textContent = text;
    el.parentNode.style.setProperty('--tip', text ? tipHeight(el) + 'px' : '0px');
    board.resize();
    if (!text) { el.classList.add('hidden'); return; }
    el.textContent = text; el.classList.remove('hidden');
    showTip.timer = setTimeout(function () { el.classList.add('hidden'); }, 7000);
  }

  function renderRoomStats() {
    $('r-moves').textContent = play.moves;
    $('r-lamps').textContent = board.flowInfo.lamps + '/' + play.level.lamps.length;
    $('btn-undo').disabled = !play.history.length;
    $('btn-hint').querySelector('span').textContent = 'Hint (' + state.spools + ')';
  }

  function doMove(move) {
    if (!play || play.done) return;
    var next = R.applyMove(play.level, play.cells, move);
    if (!next) { A.bump(); return; }
    A.init();
    var count = R.slideDistance(play.level, play.cells, move >> 2, move & 3);
    play.history.push(play.cells);
    board.applyMove(play.cells, move, next);
    // keep track of whether the player is still on Daedalus' own route (instant hints)
    if (play.solPos >= 0 && play.level.solution[play.solPos] === move) play.solPos++;
    else play.solPos = -1;
    play.cells = next;
    play.moves++;
    state.stats.moves++;
    A.slide(count); buzz(8);
    afterBoardChange();
  }

  function afterBoardChange() {
    var f = board.flowInfo, lv = play.level;
    if (f.lamps > play.litLamps) setTimeout(function () { A.lamp(f.lamps); }, 160);
    play.litLamps = f.lamps;
    renderRoomStats();
    var solved = R.isSolved(lv, play.cells, f);
    var all = solved && f.lamps === lv.lamps.length;
    $('btn-finish').classList.toggle('hidden', !solved || all);
    if (all) { play.done = true; setTimeout(function () { A.heart(); board.celebrate(); }, 200); setTimeout(complete, 1500); }
    else if (solved && !play.heartSaid) {
      play.heartSaid = true;
      setTimeout(function () { A.heart(); }, 200);
      showTip('The thread reaches Asterion! Light every lamp for more stars, or tap Finish.');
    }
  }

  function undo() {
    if (!play || play.done || !play.history.length) return;
    A.init(); A.tap();
    play.cells = play.history.pop();
    play.moves = Math.max(0, play.moves - 1);
    play.solPos = -1;
    board.setCells(play.cells);
    afterBoardChange();
  }

  function restart() {
    if (!play || play.done) return;
    A.init(); A.tap();
    play.cells = play.level.cells; play.history = []; play.moves = 0; play.solPos = 0; play.heartSaid = false;
    board.setCells(play.cells);
    play.litLamps = board.flowInfo.lamps;
    afterBoardChange();
  }

  function hint() {
    if (!play || play.done) return;
    A.init();
    if (state.spools <= 0) {
      modal('Out of thread', '<p>Ariadne is spinning more. A new spool grows every ' + R.spoolHours(state) + ' hours.</p><p class="small">Or trade ' + R.HINT_PRICE + ' olives for a spool now.</p>',
        [{ label: 'Buy a spool (🫒 ' + R.HINT_PRICE + ')', fn: function () { if (R.buySpool(state)) { after(); renderRoomStats(); hint(); } else toast('Not enough olives.'); } }, { label: 'Not now', cls: 'soft' }]);
      return;
    }
    var move = -1;
    if (play.solPos >= 0 && play.solPos < play.level.solution.length) move = play.level.solution[play.solPos];
    if (move < 0) {
      showTip('Ariadne is following the corridors…');
      var res = R.solve(play.level, play.cells, { needLamps: true, cap: 250000 }) || R.solve(play.level, play.cells, { cap: 250000 });
      if (res && res.moves.length) move = res.moves[0];
    }
    if (move < 0) {
      showTip('Ariadne is lost in here too. Tap Restart and she can show you the way from the door.');
      return;
    }
    DayClock.add(30);
    R.useSpool(state); after(); renderRoomStats();
    A.hint();
    board.showHint(move);
    showTip(null);
  }

  function complete() {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    var lv = play.level, f = board.flowInfo, lampsLit = f.lamps === lv.lamps.length, res;
    var had = play.kind === 'story' && state.best[lv.id] ? state.best[lv.id].stars : 0;
    if (play.kind === 'story') res = R.finishRoom(state, lv, play.moves, lampsLit);
    else if (play.kind === 'daily') res = R.finishDaily(state, today(), lv, play.moves, lampsLit);
    else res = R.finishNight(state, lv, play.moves, lampsLit);
    play.done = true;
    A.finish(res.stars); if (res.golden) A.golden();
    after();

    var starHtml = '<div class="big-stars">' + [0, 1, 2].map(function (i) { return '<span class="' + (i < res.stars ? '' : 'off') + '">⭐</span>'; }).join('') + '</div>';
    var lines = [];
    lines.push('<p class="small" style="text-align:center">' + play.moves + ' moves · par ' + lv.par + ' · Daedalus did it in ' + lv.lampOpt + '</p>');
    if (res.golden) lines.push('<p style="text-align:center"><b>🧵 A golden thread!</b> You matched Daedalus\' own count.</p>');
    var time = play.kind === 'story' ? LevelTime.finish(res.stars, had) : '';
    if (time) lines.push('<p class="small" style="text-align:center">' + time + '</p>');
    lines.push('<p style="text-align:center"><i>' + STORY.roomLine(state.stats.rooms) + '</i></p>');
    if (res.olives) lines.push('<p class="reward">+' + fmt(res.olives) + ' 🫒</p>');
    else if (play.kind !== 'night') lines.push('<p class="small" style="text-align:center">' + (play.kind === 'daily' ? 'Today\'s olives are already in the basket.' : 'No new stars this time. Olives come with new stars.') + '</p>');
    if (play.kind === 'daily' && !res.repeat) {
      lines.push('<p style="text-align:center">🔥 Streak: <b>' + res.streak + ' day' + (res.streak > 1 ? 's' : '') + '</b></p>');
      if (res.keepsake >= 0) { var k = STORY.KEEPSAKES[res.keepsake]; lines.push('<p style="text-align:center">You found a keepsake: ' + k.icon + ' <b>' + k.name + '</b></p>'); }
    }
    if (play.kind === 'daily') { DayClock.finish(30 * (lv.lamps.length - f.lamps)); lines.push(DayClock.resultHtml('A hint or a dark lamp costs 30 s')); }
    if (!lampsLit) lines.push('<p class="small" style="text-align:center">Light every lamp next time for more stars.</p>');

    var buttons = [];
    var kind = play.kind, index = play.index;
    if (kind === 'story') {
      var nextK = index + 1;
      if (nextK < LEVELS.length) buttons.push({ label: 'Next room', fn: function () { startRoom({ kind: 'story', index: nextK, level: LEVELS[nextK] }); } });
      buttons.push({ label: 'Try again', cls: 'soft', fn: function () { startRoom({ kind: 'story', index: index, level: LEVELS[index] }); } });
    } else if (kind === 'night') {
      buttons.push({ label: 'Next night room', fn: function () { startRoom({ kind: 'night' }); } });
    }
    buttons.push({ label: 'To Crete', cls: 'soft', fn: function () { play = null; show('island'); } });

    var title = kind === 'daily' ? 'Room of the day' : lv.name;
    var chapterEnd = kind === 'story' && index % 6 === 5 && res.stars && !state.seenStory['ch' + lv.ch];
    setTimeout(function () {
      modal(title, starHtml + lines.join(''), buttons);
      if (chapterEnd) {
        state.seenStory['ch' + lv.ch] = true; save();
        if (lv.ch === 5) setTimeout(function () { modal('The heart of the labyrinth', paras(STORY.ENDING), [{ label: 'To Crete', fn: function () { play = null; show('island'); } }]); }, 50);
        else toast('A new page in Daedalus\' notebook 📜', 'gold');
      }
    }, 300);
  }

  // ---------- settings and story ----------

  function showIntro() {
    modal('The Labyrinth of Daedalus', paras(STORY.INTRO), [{ label: 'How to play', fn: showHow }]);
  }
  function showHow() {
    modal('How to play', paras(STORY.HOW), [{ label: 'To the labyrinth', fn: function () { show('map'); } }]);
  }

  function showSettings() {
    var body = '<div class="setting-row">Sound <button id="set-sound" class="toggle"></button></div>' +
      '<div class="setting-row">Music <button id="set-music" class="toggle"></button></div>' +
      '<p class="small">Olive trees grow for up to ' + R.OFFLINE_CAP_HOURS + ' hours while you are away. Thread spools grow back every ' + R.spoolHours(state) + ' hours (up to ' + R.spoolCap(state) + '). Your island is saved in this browser.</p>';
    modal('Settings', body, [{ label: 'How to play', cls: 'soft', fn: showHow }, { label: 'The legend', cls: 'soft', fn: showIntro },
      { label: 'Start over', cls: 'soft', fn: confirmReset }, { label: 'Close' }]);
    function paint() {
      $('set-sound').textContent = A.soundOn() ? 'On' : 'Off'; $('set-sound').classList.toggle('on', A.soundOn());
      $('set-music').textContent = A.musicOn() ? 'On' : 'Off'; $('set-music').classList.toggle('on', A.musicOn());
    }
    paint();
    $('set-sound').onclick = function () { A.init(); A.setSound(!A.soundOn()); state.soundOff = !A.soundOn(); paint(); save(); };
    $('set-music').onclick = function () { A.init(); A.setMusic(!A.musicOn()); state.musicOff = !A.musicOn(); paint(); save(); };
  }

  function confirmReset() {
    modal('Start over?', '<p>This clears your stars, olives and the whole island.</p>',
      [{ label: 'Keep my island', cls: 'soft' }, { label: 'Yes, start over', fn: function () { Store.clear(); state = R.newState(); save(); renderTop(); show('island'); showIntro(); } }]);
  }

  // ---------- loop ----------

  function frame(now) {
    var wall = Date.now();
    if (now - lastTick > 1000) {
      lastTick = now;
      var got = R.advance(state, wall);
      if (got.spools) { toast('Ariadne finished a new thread spool 🧶'); renderTop(); }
      R.owlTick(state, wall);
      renderIslandBits(now);
      if (screen === 'island') renderShop();
      if (now - lastSave > 10000) save();
    }
    var day = window.LabyrinthIsland.daylight(new Date());
    if (screen === 'island') island.draw(now, state, { progress: storyProgress(), owl: R.owlHere(state, wall), boatHome: R.boatReady(state, wall), asterion: finished('c5r6'), daylight: day });
    if (screen === 'room') board.draw(now);
    A.update(day < 0.4);
    requestAnimationFrame(frame);
  }

  function load() {
    var now = Date.now(), text = Store.load();
    state = text ? R.deserialize(text, now) : null;
    var fresh = !state;
    if (fresh) state = R.newState(now);
    var away = now - state.lastSeen;
    var got = R.advance(state, now);
    if (!fresh && away > 5 * 60000) {
      var bits = [];
      if (got.olives >= 1) bits.push(fmt(got.olives) + ' olives in the basket');
      if (got.spools) bits.push(got.spools + ' new thread spool' + (got.spools > 1 ? 's' : ''));
      if (!state.daily.done[today()]) bits.push('a new room of the day');
      if (bits.length) setTimeout(function () { toast('Welcome back! ' + bits.join(', ') + '.', 'gold'); }, 700);
    }
    if (state.soundOff) A.setSound(false);
    if (state.musicOff) A.setMusic(false);
    return fresh;
  }

  function init() {
    var fresh = load();
    board = new window.LabyrinthBoard($('board'), { onMove: doMove, onBump: function () { A.init(); A.bump(); buzz(15); }, onPet: function () { A.init(); A.heart(); buzz(10); } });
    island = new window.LabyrinthIsland($('island'));

    document.querySelectorAll('.tab').forEach(function (t) { t.onclick = function () { A.init(); A.tap(); show(t.dataset.screen); }; });
    $('btn-basket').onclick = collectBasket;
    $('btn-boat').onclick = unloadBoat;
    $('btn-owl').onclick = patOwl;
    $('island').addEventListener('click', function (e) {
      var r = this.getBoundingClientRect();
      if (R.owlHere(state, Date.now()) && island.hitOwl(e.clientX - r.left, e.clientY - r.top)) patOwl();
      else A.init();
    });
    $('daily-card').onclick = function () { A.init(); startRoom({ kind: 'daily' }); };
    $('night-card').onclick = function () { A.init(); if (nightOpen()) startRoom({ kind: 'night' }); else toast('Finish The Bronze Halls first.'); };
    $('btn-back').onclick = function () { A.init(); play = null; show('map'); };
    $('btn-undo').onclick = undo;
    $('btn-restart').onclick = restart;
    $('btn-hint').onclick = hint;
    $('btn-finish').onclick = function () { if (play && !play.done) { play.done = true; board.celebrate(); complete(); } };
    $('btn-settings').onclick = function () { A.init(); showSettings(); };
    document.addEventListener('keydown', function (e) {
      if (screen !== 'room' || !play || modalOpen()) return;
      var dirs = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 };
      if (e.key in dirs) { e.preventDefault(); var m = board.keyMove(dirs[e.key]); if (m >= 0) doMove(m); else A.bump(); }
      if (e.key === 'z' || e.key === 'Backspace') undo();
      if (e.key === 'r') restart();
      if (e.key === 'h') hint();
    });
    window.addEventListener('resize', function () { board.resize(); island.resize(); });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) save();
      else { R.advance(state, Date.now()); renderTop(); }
    });

    // for tests and the curious: window.LabyrinthDebug.play() etc.
    window.LabyrinthDebug = { board: board, state: function () { return state; }, play: function () { return play; }, doMove: doMove };

    renderTop();
    show('island');
    // a new player meets the picture first, then the first room; the story is under Settings, The legend
    $('btn-splash').onclick = function () { A.init(); A.tap(); $('splash').classList.add('hidden'); startRoom({ kind: 'story', index: 0, level: LEVELS[0] }); };
    if (fresh && !/[?&]daily/.test(location.search)) $('splash').classList.remove('hidden');
    requestAnimationFrame(frame);
  }

  init();
})();
