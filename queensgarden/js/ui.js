/* The Queen's Garden: screens, input and the game loop. */
(function (root) {
  'use strict';

  var R = root.QueensRules;
  var S = root.QueensStory;
  var A = root.QueensAudio;
  var CHAPTERS = root.QueensLevels;
  var doc = root.document;

  function $(id) { return doc.getElementById(id); }
  function el(tag, cls, html) { var e = doc.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }

  // ----- puzzles -----

  var PUZZLES = {};
  var ORDER = [];
  CHAPTERS.forEach(function (ch, ci) {
    ch.levels.forEach(function (def, li) {
      var p = R.makePuzzle(def);
      p.chapter = ci; p.index = li;
      PUZZLES[def.id] = p;
      ORDER.push(def.id);
    });
  });

  // ----- state -----

  var state = R.deserialize(root.QueensStorage.load()) || R.newState();
  var welcome = R.welcomeBack(state, Date.now());
  var screen = 'garden';
  var play = null;     // the bed being played
  DayClock.watch(function () { return screen === 'play' && play && play.kind === 'daily' && !play.done; }, 'top-sub');
  var garden = new root.QueensGarden.Garden($('garden'));
  var board = new root.QueensBoard.Board($('board'), {
    onTap: onTap, onLong: onLong, onDragStart: onDragStart, onDrag: onDrag
  });
  var legend = new root.QueensLegend.Legend({ el: $('legend'), onPlay: function () { A.init(); playNext(); } });
  var titleOn = true;
  var guideHook = null;   // set by js/guide.js
  function guideEvent(type, data) { if (guideHook) guideHook(type, data); }
  var lineTimer = 0, lineIdx = Math.floor(Math.random() * S.CHATTER.length);

  function save() { state.lastSeen = Date.now(); root.QueensStorage.save(R.serialize(state)); }

  function haptic(pattern) {
    if (state.settings.haptics && root.navigator && root.navigator.vibrate) {
      try { root.navigator.vibrate(pattern); } catch (e) { /* ignore */ }
    }
  }

  function toast(text) {
    var t = el('div', 'toast', text);
    $('toasts').appendChild(t);
    setTimeout(function () { t.remove(); }, 2700);
  }

  function bumpSeeds() {
    $('v-seeds').textContent = state.seeds;
    var s = $('v-seeds').parentNode;
    s.classList.remove('bump'); void s.offsetWidth; s.classList.add('bump');
  }

  // ----- progress rules -----

  function chapterSolved(ci) {
    return CHAPTERS[ci].levels.filter(function (l) { return state.solved[l.id]; }).length;
  }
  function chapterOpen(ci) { return ci === 0 || chapterSolved(ci - 1) >= 4; }
  function levelOpen(id) {
    var p = PUZZLES[id];
    if (!chapterOpen(p.chapter)) return false;
    return p.index === 0 || !!state.solved[CHAPTERS[p.chapter].levels[p.index - 1].id] || !!state.solved[id];
  }
  function nextLevel() {
    for (var i = 0; i < ORDER.length; i++) if (!state.solved[ORDER[i]] && levelOpen(ORDER[i])) return ORDER[i];
    return null;
  }
  function dailyOpen() { return chapterOpen(1); }
  function bookOpen() { return !!state.solved['court-7']; }
  function todayKey() { return R.dateKey(new Date()); }

  // ----- screens -----

  function show(name) {
    screen = name;
    if (name !== 'play') LevelTime.pause(); // a board can be left and gone on with later
    hideTitle();
    ['garden', 'puzzles', 'book', 'legend', 'play'].forEach(function (s) { $('screen-' + s).classList.toggle('hidden', s !== name); });
    doc.querySelectorAll('.nav-btn').forEach(function (b) { b.classList.toggle('active', b.dataset.screen === name); });
    $('nav').classList.toggle('hidden', name === 'play');
    $('btn-back').classList.toggle('hidden', name !== 'play');
    $('btn-home').classList.toggle('hidden', name === 'play');
    if (name !== 'play') {
      $('top-title').textContent = "The Queen's Garden";
      $('top-sub').textContent = name === 'book' ? 'Every way to fill the Queen’s own lawn' : name === 'puzzles' ? 'Three gardens, one rule: stay dry' : name === 'legend' ? 'The true story, from 1848 to today' : 'Fountains that never splash each other';
    }
    if (name === 'legend') legend.resize();
    if (name === 'garden') renderGarden();
    if (name === 'puzzles') renderPuzzles();
    if (name === 'book') renderBook();
    root.scrollTo(0, 0);
    if (name === 'garden') garden.resize();
  }

  function renderGarden() {
    $('v-seeds').textContent = state.seeds;
    var next = nextLevel();
    var btn = $('btn-continue');
    if (next) {
      var p = PUZZLES[next];
      btn.innerHTML = (Object.keys(state.solved).length ? 'Continue' : 'Start planting') + '<small>' + CHAPTERS[p.chapter].name + ' · ' + p.name + '</small>';
    } else {
      btn.innerHTML = 'Every bed is planted<small>Try the daily bed or the Book of 92</small>';
    }
    var tk = todayKey();
    var dsub = $('daily-sub');
    $('btn-daily').disabled = !dailyOpen();
    if (!dailyOpen()) dsub.textContent = 'Opens with the Rose Beds';
    else if (state.daily.done[tk]) dsub.textContent = '✓ Done · 🔥 ' + state.daily.streak + ' day' + (state.daily.streak === 1 ? '' : 's');
    else if (R.streakAlive(state, tk)) dsub.textContent = '🔥 Keep your ' + state.daily.streak + '-day streak';
    else dsub.textContent = 'New today · +' + R.dailyReward(1) + ' 🌱';
    $('btn-book').disabled = !bookOpen();
    $('book-sub').textContent = bookOpen() ? state.found.length + ' of 92 drawn' : 'Opens at the Queen’s lawn';
    renderHoney();
    renderShop();
    var built = R.ITEMS.filter(function (it) { return state.owned[it.id]; }).length;
    $('built').textContent = '🏗️ ' + built + ' / ' + R.ITEMS.length;
  }

  function renderHoney() {
    var n = Math.floor(state.honey);
    $('btn-honey').classList.toggle('hidden', !state.owned.beehive || n < 1);
    $('v-honey').textContent = n;
  }

  function renderShop() {
    var shop = $('shop');
    shop.innerHTML = '';
    var nextItem = null;
    R.ITEMS.forEach(function (it) {
      var owned = !!state.owned[it.id];
      var row = el('div', 'item' + (owned ? ' owned' : ''));
      row.appendChild(el('div', 'ic', it.icon));
      var tx = el('div', 'tx');
      tx.appendChild(el('b', '', it.name));
      tx.appendChild(el('small', '', it.text));
      row.appendChild(tx);
      var b = el('button', '', owned ? '✓ In the garden' : it.cost + ' 🌱');
      if (!owned) {
        b.disabled = !R.canBuy(state, it.id);
        if (it.id === 'cat' && !state.owned.bench) { b.disabled = true; b.textContent = 'Needs a bench'; }
        b.addEventListener('click', function (e) { e.stopPropagation(); buyItem(it.id); });
        if (!nextItem) nextItem = it;
      }
      row.appendChild(b);
      if (!owned) row.addEventListener('click', function () {
        if (garden.isBuilding()) return;
        garden.preview(it.id);
        say('📍 The ' + it.name.toLowerCase() + ' would go just there.');
        root.scrollTo({ top: 0, behavior: 'smooth' });
      });
      shop.appendChild(row);
    });
    var hint = $('shop-next');
    if (nextItem) {
      var need = nextItem.cost - state.seeds;
      hint.textContent = need > 0 ? 'Next up: ' + nextItem.name + ', ' + need + ' more seed' + (need === 1 ? '' : 's') + '. Every bloom earns seeds.' : 'You can afford the ' + nextItem.name.toLowerCase() + '!';
    } else hint.textContent = 'The garden is complete. Her Majesty has never been happier.';
  }

  function buyItem(id) {
    A.init();
    if (!R.buy(state, id)) return;
    A.buy();
    haptic(30);
    var it = R.findItem(id);
    save();
    renderGarden();
    root.scrollTo({ top: 0, behavior: 'smooth' });
    garden.build(id);
    say('🔨 Building the ' + it.name.toLowerCase() + '…');
    setTimeout(function () {
      A.bloom(6); haptic([20, 40, 60]);
      toast(it.icon + ' ' + it.name + ' is built!');
      say(gardenerLineFor(id));
    }, 1150);
  }

  function gardenerLineFor(id) {
    var lines = {
      bench: 'A bench! I might sit down for once.',
      cat: 'The cat found the bench before I did.',
      arch: 'The roses will climb right over by June.',
      lanterns: 'Lovely when the evening comes in.',
      birdbath: 'The robin will be round more often now.',
      beehive: 'Leave them be and they’ll bring you seeds while you’re away.',
      hedgehog: 'Come back after dark. You’ll see.',
      swans: 'Mind the swans. They know they’re royal.',
      peacock: 'Eleven years I’ve been clipping that bird.',
      gazebo: 'Tea in the gazebo at four.',
      sundial: 'It’s only right when the sun is out. Like me.',
      orangery: 'Smell that? Oranges in winter.',
      maze: 'Small enough that nobody gets lost. Mostly.',
      grand: 'Eight jets and not one splashes another. Her Majesty wept.'
    };
    return lines[id] || S.CHATTER[0];
  }

  function say(line) {
    $('gardener-line').textContent = line;
    lineTimer = 14;
  }

  function renderPuzzles() {
    var wrap = $('chapters');
    wrap.innerHTML = '';
    CHAPTERS.forEach(function (ch, ci) {
      var open = chapterOpen(ci);
      var card = el('div', 'chapter' + (open ? '' : ' locked'));
      var solved = chapterSolved(ci);
      card.appendChild(el('h3', '', ch.name + ' <small style="color:#8a8a70;font-weight:normal">' + solved + '/' + ch.levels.length + '</small>'));
      card.appendChild(el('p', '', open ? ch.blurb : '🔒 Solve 4 beds in ' + CHAPTERS[ci - 1].name + ' to open.'));
      var grid = el('div', 'levels');
      var next = nextLevel();
      ch.levels.forEach(function (def, li) {
        var stars = state.solved[def.id] || 0;
        var b = el('button', 'lv' + (stars ? ' done' : '') + (def.id === next ? ' next' : ''));
        b.innerHTML = (li + 1) + '<small>' + (stars ? '★★★'.slice(0, stars) : (state.boards[def.id] ? '…' : '')) + '</small>';
        b.disabled = !levelOpen(def.id);
        b.title = def.name;
        b.addEventListener('click', function () { startLevel(def.id); });
        grid.appendChild(b);
      });
      card.appendChild(grid);
      wrap.appendChild(card);
    });
  }

  function renderBook() {
    $('book-intro').textContent = S.BOOK + ' You have drawn ' + state.found.length + ' of 92.';
    var all = R.allEight();
    var wrap = $('book-pages');
    wrap.innerHTML = '';
    all.families.forEach(function (fam, i) {
      var have = fam.members.filter(function (k) { return state.found.indexOf(k) >= 0; }).length;
      var page = el('div', 'page' + (have === fam.members.length ? ' complete' : ''));
      page.appendChild(el('h4', '', 'Page ' + (i + 1) + (have === fam.members.length ? ' ✿' : '') + ' <span>' + have + ' / ' + fam.members.length + '</span>'));
      var minis = el('div', 'minis');
      fam.members.forEach(function (k) {
        var cv = el('canvas');
        minis.appendChild(cv);
        root.requestAnimationFrame(function () { root.QueensBoard.miniBoard(cv, k, state.found.indexOf(k) >= 0); });
      });
      page.appendChild(minis);
      wrap.appendChild(page);
    });
  }

  // ----- playing a bed -----

  function playNext() {
    var nx = nextLevel();
    if (nx) startLevel(nx); else if (dailyOpen()) startDaily(); else show('book');
  }

  // ----- the start screen -----

  var hero = new root.QueensBoard.Board($('hero'), {
    onTap: function () { A.init(); playNext(); }, onLong: function () {}, onDragStart: function () {}, onDrag: function () {}
  });
  var HERO_ANSWER = [0, 2, 4, 1, 3];   // a 5x5 answer, row -> column
  var heroP = R.makePuzzle({ mode: 'classic', n: 5 });
  var heroT = 0, heroStep = -1;
  // what the little demo does, second by second
  var HERO_FILM = [
    [0.6, [0]], [1.3, [0, 7]], [2.0, [0, 7, 12]], [2.9, [0, 7]], [3.4, [0, 7, 14]],
    [4.1, [0, 7, 14, 16]], [4.8, [0, 7, 14, 16, 23]]
  ];
  void HERO_ANSWER;
  function heroFrame(dt) {
    heroT += dt;
    if (heroT > 8.6) { heroT = 0; heroStep = -1; hero.setPuzzle(heroP); hero.setView(heroView([])); }
    var step = -1;
    for (var i = 0; i < HERO_FILM.length; i++) if (heroT >= HERO_FILM[i][0]) step = i;
    if (step !== heroStep) {
      heroStep = step;
      var f = step >= 0 ? HERO_FILM[step][1] : [];
      hero.setView(heroView(f));
      if (step === HERO_FILM.length - 1) hero.bloom();
    }
    hero.draw(dt);
  }
  function heroView(f) {
    return { fountains: f, marks: [], wet: R.wetCells(heroP, f), conflicts: R.conflicts(heroP, f).filter(function (c) { return c[0] !== c[1]; }), hint: -1, dots: true };
  }

  function showTitle() {
    titleOn = true;
    screen = 'title';
    $('screen-title').classList.remove('hidden');
    doc.body.classList.add('on-title');
    var next = nextLevel();
    var started = Object.keys(state.solved).length > 0;
    $('btn-start').innerHTML = (started ? '▶ Continue' : '▶ Play') + (next ? '<small>' + PUZZLES[next].name + '</small>' : '<small>Daily bed</small>');
    var tk = todayKey();
    var d = $('t-daily');
    d.disabled = !dailyOpen();
    d.classList.toggle('lit', dailyOpen() && !state.daily.done[tk]);
    d.innerHTML = '<span>🌼</span>' + (dailyOpen() && state.daily.streak ? '🔥 ' + state.daily.streak : 'Daily');
    $('t-book').disabled = !bookOpen();
    $('t-book').innerHTML = '<span>📖</span>' + (bookOpen() ? state.found.length + ' / 92' : 'Book');
    hero.setPuzzle(heroP);
    hero.setView(heroView([]));
    heroT = 0; heroStep = -1;
    root.scrollTo(0, 0);
  }
  function hideTitle() {
    if (!titleOn) return;
    titleOn = false;
    $('screen-title').classList.add('hidden');
    doc.body.classList.remove('on-title');
  }

  function startLevel(id) {
    var p = PUZZLES[id];
    var saved = state.boards[id];
    LevelTime.start(id, !!saved);
    openPlay({ kind: 'level', id: id, p: p, title: p.name, sub: CHAPTERS[p.chapter].name + ' · ' + (p.index + 1) + ' of ' + CHAPTERS[p.chapter].levels.length, saved: saved });
    var intro = S.CHAPTER_INTRO[CHAPTERS[p.chapter].id];
    if (p.chapter === 0) state.seenChapters[0] = true;   // the picture guide teaches the first garden
    if (p.index === 0 && !state.solved[id] && !state.seenChapters[p.chapter]) {
      
      state.seenChapters[p.chapter] = true;
      save();
      modal(CHAPTERS[p.chapter].name, '<p>' + intro + '</p>', [{ text: 'Let’s plant', primary: true }]);
    }
  }

  function startDaily() {
    if (!dailyOpen()) return;
    var key = todayKey();
    var p = R.dailyPuzzle(key);
    openPlay({ kind: 'daily', id: p.id, key: key, p: p, title: 'Daily bed', sub: key + (state.daily.done[key] ? ' · done ✓' : ''), saved: state.boards[p.id] });
  }

  function startBook() {
    var p = R.makePuzzle({ mode: 'classic', n: 8 });
    p.id = 'book';
    openPlay({ kind: 'book', id: 'book', p: p, title: 'The Queen’s own lawn', sub: 'Book of 92 · ' + state.found.length + ' drawn', saved: null });
  }

  function openPlay(cfg) {
    play = cfg;
    play.fountains = cfg.saved ? cfg.saved.f.slice() : cfg.p.givens.slice();
    play.marks = cfg.saved ? cfg.saved.m.slice() : [];
    play.hints = cfg.saved ? cfg.saved.h || 0 : 0;
    play.history = [];
    play.tool = 'fountain';
    play.done = false;
    play.drag = false;
    show('play');
    guideEvent('open', { id: cfg.id });
    $('top-title').textContent = cfg.title;
    $('top-sub').textContent = cfg.sub;
    $('rule').textContent = ruleText(cfg.p);
    $('chk-dots').checked = state.settings.dots;
    setTool('fountain');
    board.setPuzzle(cfg.p);
    $('say').textContent = cfg.kind === 'book' ? 'Find an answer that isn’t in the book yet.' : '';
    refresh(false);
  }

  function ruleText(p) {
    if (p.mode === 'classic') return 'Place ' + p.k + ' fountains. Each splashes its whole row, column and both diagonals. None may stand in another’s spray.' + (p.givens.length ? ' The mossy old fountains stay where they are.' : '');
    if (p.mode === 'beds') return 'One fountain in every row, every column and every flower bed. No two fountains may touch, not even at a corner.';
    return 'Place ' + p.k + ' fountains. Spray runs along rows, columns and diagonals but stops at a hedge.' + (p.givens.length ? ' The mossy old fountains stay.' : '');
  }

  function snapshot() { play.history.push({ f: play.fountains.slice(), m: play.marks.slice() }); if (play.history.length > 200) play.history.shift(); }

  function onTap(cell) {
    if (!play || play.done) return;
    A.init();
    var p = play.p;
    if (R.isHedge(p, cell)) { say2('That’s a hedge. Fountains go on the lawn.'); return; }
    if (p.givens.indexOf(cell) >= 0) { say2('That old fountain has been there for two hundred years. It stays.'); return; }
    var fi = play.fountains.indexOf(cell), mi = play.marks.indexOf(cell);
    snapshot();
    if (fi >= 0) { play.fountains.splice(fi, 1); A.remove(); haptic(6); }
    else if (mi >= 0) { play.marks.splice(mi, 1); A.pebble(); }
    else if (play.tool === 'pebble') { play.marks.push(cell); A.pebble(); haptic(4); }
    else {
      play.fountains.push(cell);
      var bad = R.conflicts(p, play.fountains).some(function (pr) { return pr[0] === cell || pr[1] === cell; });
      if (bad) { A.splash(); haptic([20, 40, 20]); } else { A.place(Math.floor(cell / p.n)); haptic(10); }
      guideEvent('place', { cell: cell, bad: bad });
    }
    play.hintCell = -1;
    refresh(true);
  }

  function onLong(cell) {
    if (!play || play.done) return;
    var p = play.p;
    if (R.isHedge(p, cell) || play.fountains.indexOf(cell) >= 0) return;
    snapshot();
    var mi = play.marks.indexOf(cell);
    if (mi >= 0) play.marks.splice(mi, 1); else play.marks.push(cell);
    A.pebble(); haptic(12);
    refresh(true);
  }

  function onDragStart() { if (play && !play.done) snapshot(); }

  function onDrag(cell, mode) {
    if (!play || play.done) return;
    var p = play.p;
    if (R.isHedge(p, cell) || play.fountains.indexOf(cell) >= 0) return;
    var mi = play.marks.indexOf(cell);
    if (mode === 'mark' && mi < 0) { play.marks.push(cell); A.pebble(); haptic(3); }
    if (mode === 'erase' && mi >= 0) { play.marks.splice(mi, 1); A.pebble(); }
    refresh(true);
  }

  function say2(text) { $('say').textContent = text; }

  function refresh(store) {
    var p = play.p;
    var conf = R.conflicts(p, play.fountains);
    board.setView({
      fountains: play.fountains,
      marks: play.marks,
      wet: R.wetCells(p, play.fountains),
      conflicts: conf.filter(function (c) { return c[0] !== c[1]; }),
      hint: play.hintCell === undefined ? -1 : play.hintCell,
      dots: state.settings.dots
    });
    var cnt = $('count');
    cnt.textContent = '⛲ ' + play.fountains.length + ' / ' + p.k;
    cnt.classList.toggle('full', play.fountains.length === p.k && !conf.length);
    if (conf.length && store) say2('Splash! Two fountains can reach each other.');
    else if (store && $('say').textContent.indexOf('Splash') === 0) say2('');
    if (store && play.kind !== 'book') {
      state.boards[play.id] = { f: play.fountains.slice(), m: play.marks.slice(), h: play.hints };
      save();
    }
    if (R.isSolved(p, play.fountains)) solved();
  }

  function setTool(t) {
    if (play) play.tool = t;
    $('tool-icon').textContent = t === 'fountain' ? '⛲' : '🪨';
    $('tool-label').textContent = t === 'fountain' ? 'Tap: fountain' : 'Tap: pebble';
    $('btn-tool').classList.toggle('pebble', t === 'pebble');
  }

  function undo() {
    if (!play || play.done || !play.history.length) return;
    var h = play.history.pop();
    play.fountains = h.f; play.marks = h.m;
    A.pebble();
    play.hintCell = -1;
    refresh(true);
  }

  function clearBoard() {
    if (!play || play.done) return;
    snapshot();
    play.fountains = play.p.givens.slice();
    play.marks = [];
    play.hintCell = -1;
    A.remove();
    refresh(true);
  }

  function giveHint() {
    if (!play || play.done) return;
    A.init();
    var p = play.p;
    var h;
    if (play.kind === 'book') {
      // In the book, steer toward an answer that isn't drawn yet.
      h = bookHint();
    } else h = R.hint(p, play.fountains);
    if (h.kind === 'done') return;
    if (play.kind !== 'book') play.hints++;
    DayClock.add(30);
    play.hintCell = h.cell;
    say2(S.HINTS[h.why] + (play.kind === 'level' ? ' (' + R.starsFor(play.hints) + '★ now)' : ''));
    A.seed();
    if (h.kind === 'place') {
      snapshot();
      var mi = play.marks.indexOf(h.cell);
      if (mi >= 0) play.marks.splice(mi, 1);
      play.fountains.push(h.cell);
      A.place(Math.floor(h.cell / p.n));
    }
    refresh(true);
  }

  function bookHint() {
    var p = play.p;
    var mine = play.fountains;
    var bad = R.conflicts(p, mine);
    if (bad.length) return { kind: 'remove', cell: mine[mine.length - 1], why: 'splash' };
    var all = R.allEight().keys.filter(function (k) { return state.found.indexOf(k) < 0; });
    if (!all.length) all = R.allEight().keys;
    var fits = all.filter(function (k) { var cells = R.keyCells(k); return mine.every(function (c) { return cells.indexOf(c) >= 0; }); });
    if (!fits.length) return { kind: 'remove', cell: mine[mine.length - 1], why: 'stuck' };
    var cells = R.keyCells(fits[Math.floor(Math.random() * fits.length)]);
    var missing = cells.filter(function (c) { return mine.indexOf(c) < 0; });
    return { kind: 'place', cell: missing[0], why: 'reveal' };
  }

  function solved() {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    play.done = true;
    guideEvent('solved', { id: play.id });
    board.bloom();
    A.bloom(play.p.n);
    haptic([30, 60, 30, 60, 80]);
    var line = S.SOLVED[Math.floor(Math.random() * S.SOLVED.length)];
    say2(line);
    var p = play.p, body = '', buttons = [];
    if (play.kind === 'level') {
      var time = LevelTime.finish(R.starsFor(play.hints), state.solved[play.id]);
      var res = R.solveLevel(state, play.id, play.hints);
      var extra = '';
      // The Queen's own lawn also goes in the book.
      if (play.id === 'court-7') extra = '<p class="legend-note">📜 You just solved Max Bezzel’s puzzle from 1848! Franz Nauck found 92 answers. Yours is the first drawing in your Book of 92.</p>' + bookNote(R.recordAnswer(state, play.fountains));
      body = starsHtml(res.stars) + (time ? '<p style="text-align:center"><small>' + time + '</small></p>' : '') + (res.seeds ? '<p class="reward">+' + res.seeds + ' 🌱 seeds</p>' : '<p class="reward">Already bloomed</p>') + '<p style="text-align:center"><i>' + line + '</i></p>' + extra;
      var nx = nextLevel();
      if (nx) buttons.push({ text: 'Next bed ›', primary: true, fn: function () { startLevel(nx); } });
      buttons.push({ text: 'Back to the garden', primary: !nx, fn: function () { show('garden'); } });
      if (res.stars < 3) buttons.push({ text: 'Try for ★★★', fn: function () { replay(); } });
    } else if (play.kind === 'daily') {
      var d = R.solveDaily(state, play.key);
      body = d.again ? '<p style="text-align:center">You already planted today’s bed. Come back tomorrow for a new one.</p>' :
        '<p class="reward">+' + d.seeds + ' 🌱 seeds</p><p style="text-align:center">🔥 ' + d.streak + '-day streak' + (d.streak > 1 ? '!' : '') + '<br><small>A new bed grows overnight. Tomorrow is worth ' + R.dailyReward(d.streak + 1) + ' seeds.</small></p>';
      DayClock.finish();
      body += DayClock.resultHtml('A hint costs 30 s');
      buttons.push({ text: 'Back to the garden', primary: true, fn: function () { show('garden'); } });
    } else {
      body = bookNote(R.recordAnswer(state, play.fountains));
      buttons.push({ text: 'Plant another', primary: true, fn: function () { startBook(); } });
      buttons.push({ text: 'Open the book', fn: function () { show('book'); } });
    }
    save();
    bumpSeeds();
    setTimeout(function () { modal(play.kind === 'book' ? 'A drawing for the book' : 'The bed blooms!', body, buttons); }, 1300);
    void p;
  }

  function replay() {
    var id = play.id;
    delete state.boards[id];
    startLevel(id);
  }

  function bookNote(r) {
    if (!r.fresh) return '<p style="text-align:center">This answer is already in the book (' + state.found.length + ' of 92). Try a different one!</p>';
    var s = '<p class="reward">New answer! +' + r.seeds + ' 🌱</p><p style="text-align:center">' + state.found.length + ' of 92 in the Book.';
    if (r.familyDone) s += '<br><b>A whole page complete ✿</b> (+5 🌱)';
    return s + '</p>';
  }

  function starsHtml(n) {
    var s = '<div class="stars">';
    for (var i = 1; i <= 3; i++) s += '<span class="' + (i <= n ? '' : 'off') + '">⭐</span>';
    return s + '</div>';
  }

  // ----- modal -----

  function modal(title, body, buttons) {
    $('modal-title').textContent = title;
    $('modal-body').innerHTML = body;
    var bw = $('modal-buttons');
    bw.innerHTML = '';
    (buttons || [{ text: 'OK', primary: true }]).forEach(function (b) {
      var btn = el('button', b.primary ? 'primary' : '', b.text);
      btn.addEventListener('click', function () { closeModal(); if (b.fn) b.fn(); });
      bw.appendChild(btn);
    });
    $('modal').classList.remove('hidden');
  }
  function closeModal() { $('modal').classList.add('hidden'); }


  function showSettings() {
    var st = state.settings;
    var body = '<div class="settings">' +
      '<label>Sound <input type="checkbox" id="set-sound"' + (st.sound ? ' checked' : '') + '></label>' +
      '<label>Music box <input type="checkbox" id="set-music"' + (st.music ? ' checked' : '') + '></label>' +
      '<label>Show the spray on the board <input type="checkbox" id="set-dots"' + (st.dots ? ' checked' : '') + '></label>' +
      '<label>Vibrate on tap <input type="checkbox" id="set-haptics"' + (st.haptics ? ' checked' : '') + '></label>' +
      '</div><p style="font-size:0.85rem;color:#7a7a62">Your garden is saved on this device. Seeds so far: ' + state.seedsEver + '. Best daily streak: ' + state.daily.best + '.</p>';
    modal('Settings', body, [
      { text: 'Done', primary: true, fn: function () {} },
      { text: 'Start a new garden', fn: function () {
        modal('Start over?', '<p>This digs up the whole garden: seeds, beds and the book.</p>', [
          { text: 'Keep my garden', primary: true },
          { text: 'Dig it all up', fn: function () { root.QueensStorage.clear(); state = R.newState(); save(); show('garden'); } }
        ]);
      } }
    ]);
    ['sound', 'music', 'dots', 'haptics'].forEach(function (k) {
      $('set-' + k).addEventListener('change', function (e) {
        st[k] = e.target.checked;
        if (k === 'sound') A.setSound(st.sound);
        if (k === 'music') A.setMusic(st.music);
        $('chk-dots').checked = st.dots;
        save();
      });
    });
  }

  // ----- wiring -----

  doc.querySelectorAll('.nav-btn').forEach(function (b) {
    b.addEventListener('click', function () { A.init(); show(b.dataset.screen); });
  });
  $('btn-back').addEventListener('click', function () {
    if (!play) return show('garden');
    show(play.kind === 'book' ? 'book' : play.kind === 'daily' ? 'garden' : 'puzzles');
  });
  $('btn-continue').addEventListener('click', function () { A.init(); playNext(); });
  $('btn-start').addEventListener('click', function () { A.init(); playNext(); });
  $('t-garden').addEventListener('click', function () { A.init(); show('garden'); });
  $('t-legend').addEventListener('click', function () { A.init(); show('legend'); });
  $('t-daily').addEventListener('click', function () { A.init(); startDaily(); });
  $('t-book').addEventListener('click', function () { A.init(); show('book'); });
  $('btn-home').addEventListener('click', function () { showTitle(); });
  $('btn-daily').addEventListener('click', function () { A.init(); startDaily(); });
  $('btn-book').addEventListener('click', function () { A.init(); show('book'); });
  $('btn-book-play').addEventListener('click', function () { A.init(); startBook(); });
  $('btn-undo').addEventListener('click', undo);
  $('btn-clear').addEventListener('click', clearBoard);
  $('btn-hint').addEventListener('click', giveHint);
  $('btn-tool').addEventListener('click', function () { setTool(play && play.tool === 'fountain' ? 'pebble' : 'fountain'); });
  $('chk-dots').addEventListener('change', function (e) { state.settings.dots = e.target.checked; save(); if (play) refresh(false); });
  $('btn-guide').addEventListener('click', function () { if (root.QueensGuide) { root.QueensGuide.restart(); startLevel(ORDER[0]); } });
  $('btn-settings').addEventListener('click', showSettings);
  $('gardener').addEventListener('click', function () { lineIdx = (lineIdx + 1) % S.CHATTER.length; say(S.CHATTER[lineIdx]); });
  $('btn-honey').addEventListener('click', function () {
    A.init();
    var n = R.collectHoney(state);
    if (!n) return;
    A.seed(); haptic(20);
    toast('🍯 The bees brought ' + n + ' seed' + (n === 1 ? '' : 's'));
    save(); bumpSeeds(); renderGarden();
  });
  $('garden').addEventListener('pointerdown', function (e) {
    A.init();
    var rect = e.target.getBoundingClientRect();
    if (garden.hitRobin(e.clientX - rect.left, e.clientY - rect.top) && R.greetRobin(state)) {
      A.robin(); A.seed(); haptic(15);
      toast('🐦 The robin left you a seed');
      save(); bumpSeeds(); renderShop();
    }
  });
  root.addEventListener('resize', function () { garden.resize(); board.resize(); hero.resize(); legend.resize(); });
  doc.addEventListener('visibilitychange', function () {
    if (doc.hidden) { save(); return; }
    var w = R.welcomeBack(state, Date.now());
    if (w.dew) toast('☀️ Morning dew: +' + w.dew + ' 🌱');
    save();
    if (screen === 'garden') renderGarden();
  });

  // ----- loop -----

  var last = 0, saveTimer = 0;
  function frame(ts) {
    var dt = last ? Math.min(0.1, (ts - last) / 1000) : 0.016;
    last = ts;
    var now = new Date();
    var hour = now.getHours() + now.getMinutes() / 60;
    if (screen === 'garden') {
      R.tick(state, dt);
      garden.draw(state, dt, hour, R.robinHere(state));
      lineTimer -= dt;
      if (lineTimer <= 0) { lineIdx = (lineIdx + 1) % S.CHATTER.length; say(S.CHATTER[lineIdx]); }
      if (state.owned.beehive && Math.floor(state.honey) >= 1 && $('btn-honey').classList.contains('hidden')) renderHoney();
    }
    if (screen === 'play') board.draw(dt);
    if (screen === 'title') heroFrame(dt);
    if (screen === 'legend') legend.draw(dt);
    A.update(hour);
    saveTimer += dt;
    if (saveTimer > 15) { saveTimer = 0; save(); }
    root.requestAnimationFrame(frame);
  }

  // ----- start -----

  A.setSound(state.settings.sound);
  A.setMusic(state.settings.music);
  garden.shown = Object.keys(state.solved).length + Object.keys(state.daily.done).length;
  show('garden');
  say(state.seenIntro ? S.CHATTER[lineIdx] : S.INTRO[0]);
  showTitle();
  (function welcomeToasts() {
    var msgs = [];
    if (welcome.dew) msgs.push('☀️ Morning dew: +' + welcome.dew + ' 🌱');
    if (state.owned.beehive && state.honey >= 1) msgs.push('🍯 Honey is waiting in the garden');
    var tk = todayKey();
    if (dailyOpen() && !state.daily.done[tk] && welcome.hours > 1) msgs.push(R.streakAlive(state, tk) ? '🔥 Today’s bed keeps your streak' : '🌼 A new daily bed has grown');
    msgs.forEach(function (m, i) { setTimeout(function () { toast(m); }, 600 + i * 900); });
  })();
  state.seenIntro = true;
  save();
  root.requestAnimationFrame(frame);

  // what js/guide.js needs to see
  root.__qg = {
    screen: function () { return screen; },
    play: function () { return play; },
    modalOpen: function () { return !$('modal').classList.contains('hidden'); },
    hint: function () { return play ? R.hint(play.p, play.fountains) : null; },
    spot: function (cell) {
      if (!play || cell < 0) return null;
      var n = play.p.n, size = $('board').clientWidth, pad = Math.round(size * 0.035), cs = (size - pad * 2) / n;
      var sp = $('cell-spot');
      sp.style.left = (pad + (cell % n) * cs) + 'px'; sp.style.top = (pad + Math.floor(cell / n) * cs) + 'px';
      sp.style.width = cs + 'px'; sp.style.height = cs + 'px';
      return '#cell-spot';
    },
    onEvent: function (fn) { guideHook = fn; },
    isNew: function () { return !Object.keys(state.solved).length; }
  };
})(this);
