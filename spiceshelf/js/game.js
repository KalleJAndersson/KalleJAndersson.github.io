/* Spice Shelf: screen, input, saving. Rules live in rules.js (global SS). */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var KEY = 'spiceshelf.v1';
  var save = load();
  var today = SS.dateKey(new Date());

  // Current game: { mode, start, jars, history: [jars...], moves, undos, hints, label, done }
  var g = null, sel = -1, lastPour = null;

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
  }
  function store() {
    try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {}
  }
  save.level = save.level || 1;
  save.streak = save.streak || { count: 0, best: 0, last: '' };
  save.daily = save.daily || {};          // date -> { moves, undos, jars }
  save.mode = save.mode || 'daily';

  // ------------------------------------------------------------- sound
  var ac = null, muted = !!save.muted;
  function tone(freq, dur, type, vol, slide) {
    if (muted) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      var o = ac.createOscillator(), gn = ac.createGain(), t = ac.currentTime;
      o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
      gn.gain.setValueAtTime(vol || .12, t); gn.gain.exponentialRampToValueAtTime(.001, t + dur);
      o.connect(gn); gn.connect(ac.destination); o.start(t); o.stop(t + dur);
    } catch (e) {}
  }
  function pourSound(n) {
    // A little shake of grains: quick noisy ticks.
    for (var i = 0; i < 3 + n * 2; i++) setTimeout(function () { tone(1800 + Math.random() * 1400, .04, 'triangle', .04); }, i * 28);
  }
  function lidSound() { tone(520, .12, 'sine', .15); setTimeout(function () { tone(780, .18, 'sine', .12); }, 90); }
  function winSound() { [523, 659, 784, 1047].forEach(function (f, i) { setTimeout(function () { tone(f, .3, 'sine', .14); }, i * 120); }); }
  function buzz(ms) { if (navigator.vibrate) navigator.vibrate(ms); }

  // ------------------------------------------------------------- games
  function startDaily() {
    var d = save.daily[today];
    var jars = SS.daily(today);
    g = { mode: 'daily', start: jars, jars: jars, history: [], moves: 0, undos: 0, hints: 0,
          label: 'Daily jar · ' + niceDate(today), done: !!(d && d.solved) };
    if (d && d.solved) { g.jars = d.jars; g.moves = d.moves; g.undos = d.undos; }
    else if (d && d.jars) { g.jars = d.jars; g.moves = d.moves; g.undos = d.undos; g.history = d.history || []; }
    setMode('daily');
  }
  function startLevel() {
    var jars = SS.level(save.level);
    g = { mode: 'levels', start: jars, jars: jars, history: [], moves: 0, undos: 0, hints: 0,
          label: 'Pantry shelf ' + save.level + ' · ' + SS.levelSpec(save.level).spices + ' spices', done: false };
    setMode('levels');
  }
  function setMode(m) {
    save.mode = m; store();
    [].forEach.call(document.querySelectorAll('#modes button'), function (b) { b.classList.toggle('on', b.dataset.mode === m); });
    sel = -1; lastPour = null;
    render();
  }
  function niceDate(k) {
    var p = k.split('-').map(Number);
    return new Date(p[0], p[1] - 1, p[2]).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  }

  function remember() {
    if (g.mode !== 'daily' || g.done) return;
    save.daily[today] = { jars: g.jars, moves: g.moves, undos: g.undos, history: g.history.slice(-60) };
    store();
  }

  function tap(i) {
    if (g.done) { toast(g.mode === 'daily' ? 'Done for today! Try the Pantry.' : 'Tidy!'); return; }
    if (sel < 0) {
      if (!g.jars[i].length || SS.isDone(g.jars[i])) return;
      sel = i; tone(660, .06, 'sine', .06); render(); return;
    }
    if (sel === i) { sel = -1; render(); return; }
    var n = SS.pourAmount(g.jars, sel, i);
    if (!n) {
      // Tapping another pickable jar switches the selection.
      if (g.jars[i].length && !SS.isDone(g.jars[i])) { sel = i; tone(660, .06, 'sine', .06); render(); return; }
      tone(160, .12, 'square', .05); buzz(20); sel = -1; render(); return;
    }
    var before = SS.doneCount(g.jars);
    g.history.push(g.jars);
    g.jars = SS.pour(g.jars, sel, i);
    g.moves++;
    lastPour = { to: i, n: n };
    sel = -1;
    pourSound(n); buzz(8);
    if (SS.doneCount(g.jars) > before) setTimeout(lidSound, 180);
    remember();
    render();
    if (SS.isSolved(g.jars)) setTimeout(win, 450);
  }

  function undo() {
    if (!g.history.length || g.done) return;
    g.jars = g.history.pop(); g.undos++; sel = -1; lastPour = null;
    tone(300, .08, 'sine', .06); remember(); render();
  }
  function restart() {
    if (g.done) return;
    g.jars = g.start; g.history = []; g.moves = 0; sel = -1; lastPour = null;
    remember(); render();
  }
  function hint() {
    if (g.done) return;
    var path = SS.solve(g.jars, 60000);
    if (!path) { toast('Stuck! Try Undo or Restart.'); return; }
    g.hints++;
    DayClock.add(30);
    var m = path[0];
    sel = m[0]; render();
    var els = document.querySelectorAll('.jar');
    els[m[1]].classList.add('hint');
    toast('Pour this one over there');
  }

  DayClock.watch(function () { return g && g.mode === 'daily' && !g.done; }, 'moves', ['help', 'gran']);
  function win() {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    g.done = true;
    if (g.mode === 'daily') DayClock.finish();
    $('winTime').innerHTML = g.mode === 'daily' ? DayClock.resultHtml('A hint costs 30 s') : '';
    winSound(); buzz([20, 40, 20]);
    var shareBtn = $('shareBtn'), nextBtn = $('nextBtn');
    if (g.mode === 'daily') {
      save.streak = SS.bumpStreak(save.streak, today);
      save.daily[today] = { solved: true, jars: g.jars, moves: g.moves, undos: g.undos };
      $('winTitle').textContent = 'Daily jar tidied!';
      $('winText').textContent = save.streak.count > 1
        ? save.streak.count + ' days in a row. Come back tomorrow for a new shelf.'
        : 'Streak started! Come back tomorrow for a new shelf.';
      $('shareBox').textContent = SS.shareText(today, g.moves, g.undos, save.streak.count, g.jars);
      shareBtn.classList.remove('hidden'); nextBtn.textContent = 'Play the Pantry';
    } else {
      save.level++;
      $('winTitle').textContent = 'Shelf ' + (save.level - 1) + ' tidied!';
      $('winText').textContent = g.moves + ' pours' + (g.hints ? ', ' + g.hints + ' hint' + (g.hints > 1 ? 's' : '') : '') + '.';
      $('shareBox').textContent = '';
      shareBtn.classList.add('hidden'); nextBtn.textContent = 'Next shelf';
    }
    store(); render();
    $('winGran').textContent = ''; $('winGran').appendChild(Granny.card(Granny.say('spice', 'win'), Granny.look('win')));
    $('win').classList.remove('hidden');
  }

  function share() {
    var text = $('shareBox').textContent + '\n' + location.href.split('#')[0];
    if (navigator.share) { navigator.share({ text: text }).catch(function () {}); return; }
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { toast('Copied!'); }, function () { toast('Copy failed'); });
  }

  // ------------------------------------------------------------- drawing
  function render() {
    var shelf = $('shelf'), jars = g.jars, n = jars.length;
    var rows = n > 6 ? 2 : 1, per = Math.ceil(n / rows);
    var w = shelf.clientWidth - 16, h = shelf.clientHeight - 40;
    var gap = Math.max(6, Math.min(14, w / per * .18));
    var jw = Math.min(78, (w - gap * (per - 1)) / per - 2, (h / rows - (h < 340 ? 34 : 60)) / 2.5);
    jw = Math.max(26, Math.floor(jw));
    shelf.innerHTML = '';
    for (var r = 0; r < rows; r++) {
      var plank = document.createElement('div');
      plank.className = 'plank';
      plank.style.setProperty('--gap', gap + 'px');
      for (var i = r * per; i < Math.min(n, (r + 1) * per); i++) plank.appendChild(jarEl(jars[i], i, jw));
      shelf.appendChild(plank);
    }
    $('label').textContent = g.label;
    $('moves').textContent = g.moves + ' pour' + (g.moves === 1 ? '' : 's');
    $('undoBtn').disabled = g.done || !g.history.length;
    $('restartBtn').disabled = g.done || !g.history.length;
    $('hintBtn').disabled = g.done;
    var live = SS.liveStreak(save.streak, today);
    $('streakN').textContent = live;
    $('streak').classList.toggle('cold', !(save.daily[today] && save.daily[today].solved));
    $('dailyTick').textContent = save.daily[today] && save.daily[today].solved ? '✓' : '';
    $('levelN').textContent = save.level;
    lastPour = null;
  }

  function jarEl(jar, i, jw) {
    var el = document.createElement('div');
    el.className = 'jar' + (i === sel ? ' sel' : '') + (SS.isDone(jar) ? ' done' : '');
    el.style.setProperty('--jw', jw + 'px');
    jar.forEach(function (s, k) {
      var sc = document.createElement('div');
      sc.className = 'scoop' + (lastPour && lastPour.to === i && k >= jar.length - lastPour.n ? ' new' : '') + (k === jar.length - 1 ? ' top' : '') + (k && jar[k - 1] !== s ? ' edge' : '');
      sc.style.backgroundColor = SS.SPICES[s].color;
      sc.style.backgroundImage = Art.grain(s, SS.SPICES[s].color);
      sc.title = SS.SPICES[s].name;
      el.appendChild(sc);
    });
    var glass = document.createElement('div'); glass.className = 'glass'; el.appendChild(glass);
    if (SS.isDone(jar)) { var tag = document.createElement('div'); tag.className = 'tag'; tag.textContent = SS.SPICES[jar[0]].name; el.appendChild(tag); }
    el.addEventListener('pointerdown', function (e) { e.preventDefault(); tap(i); });
    return el;
  }

  var toastT = 0;
  function toast(msg) {
    var t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('show'); }, 1500);
  }

  // ------------------------------------------------------------- wiring
  $('undoBtn').onclick = undo;
  $('restartBtn').onclick = restart;
  $('hintBtn').onclick = hint;
  $('shareBtn').onclick = share;
  $('closeWin').onclick = function () { $('win').classList.add('hidden'); };
  $('nextBtn').onclick = function () { $('win').classList.add('hidden'); startLevel(); };
  $('helpOk').onclick = function () { $('help').classList.add('hidden'); save.seenHelp = 1; store(); };
  $('muteBtn').onclick = function () { muted = !muted; save.muted = muted; store(); this.classList.toggle('off', muted); };
  $('muteBtn').classList.toggle('off', muted);
  [].forEach.call(document.querySelectorAll('#modes button'), function (b) {
    b.onclick = function () { if (b.dataset.mode === 'daily') startDaily(); else startLevel(); };
  });
  window.addEventListener('resize', render);
  document.addEventListener('visibilitychange', function () {
    // New day while the tab was open: move the daily to the new date.
    var k = SS.dateKey(new Date());
    if (!document.hidden && k !== today) { today = k; if (g.mode === 'daily') startDaily(); else render(); }
  });

  // Grandma from Grandma's Quilt: it is her shelf. The player sets her temper on the first card, or later with the button
  // at the top (Kalle, 28 Dec 2026: "just like in her quilt game").
  function grandma() {
    var mood = Grandma.looks[Grandma.temper() - 1].pick;
    ['granBtn', 'helpGran'].forEach(function (id) { $(id).textContent = ''; $(id).appendChild(Granny.face(mood)); });
  }
  $('helpPick').appendChild(Granny.chooser(null, grandma));
  $('granBtn').onclick = function () {
    $('granBox').textContent = ''; $('granBox').appendChild(Granny.chooser(Granny.say('spice', 'hello'), grandma));
    $('gran').classList.remove('hidden');
  };
  $('granOk').onclick = function () { $('gran').classList.add('hidden'); };
  $('gran').onclick = function (e) { if (e.target === this) this.classList.add('hidden'); };
  grandma();

  if (!save.seenHelp) $('help').classList.remove('hidden');
  if (save.mode === 'levels') startLevel(); else startDaily();
})();
