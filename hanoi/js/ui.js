/*
 * Sixty-Four Golden Discs: page and input code.
 */
(function () {
  'use strict';

  var R = window.HanoiRules;
  var STORY = window.HanoiStory;
  var Store = window.HanoiStorage;
  var A = window.HanoiAudio;

  var LOG_LIMIT = 80;
  var state;
  var scene;
  var buyMult = '1';
  var tab = 'helpers';
  var shopKey = '';
  var lastSave = 0, lastShop = 0, lastChatter = 0, lastFrame = 0;
  var endingShown = false;

  var $ = function (id) { return document.getElementById(id); };
  // tells the guided start (js/guide.js) what the player just did
  function emit(type, data) { if (window.HanoiGuide) window.HanoiGuide.event(type, data); }

  // ---------- formatting ----------

  var NAMES = ['', 'thousand', 'million', 'billion', 'trillion', 'quadrillion', 'quintillion', 'sextillion', 'septillion'];

  function fmt(n) {
    if (!isFinite(n)) return '∞';
    if (n < 0) return '-' + fmt(-n);
    if (n < 10 && n % 1 !== 0) return n.toFixed(1);
    if (n < 1e6) return Math.floor(n).toLocaleString('en-US');
    var tier = Math.floor(Math.log10(n) / 3);
    if (tier >= NAMES.length) return n.toExponential(2);
    var scaled = n / Math.pow(10, tier * 3);
    var digits = scaled < 10 ? 2 : scaled < 100 ? 1 : 0;
    return scaled.toFixed(digits) + ' ' + NAMES[tier];
  }

  function duration(sec) {
    if (!isFinite(sec)) return 'forever';
    if (sec < 1) return 'a moment';
    if (sec < 60) return Math.ceil(sec) + ' s';
    if (sec < 3600) return Math.round(sec / 60) + ' min';
    if (sec < 86400) { var h = Math.floor(sec / 3600); return h + ' h ' + Math.round((sec - h * 3600) / 60) + ' min'; }
    if (sec < 86400 * 365) return Math.round(sec / 86400) + ' days';
    return fmt(sec / (86400 * 365.25)) + ' years';
  }

  // ---------- chronicle and messages ----------

  function addLog(text) {
    state.log.unshift({ t: Date.now(), text: text });
    if (state.log.length > LOG_LIMIT) state.log.length = LOG_LIMIT;
    renderLog();
  }

  function renderLog() {
    var ol = $('log');
    ol.innerHTML = '';
    state.log.forEach(function (e) {
      var li = document.createElement('li');
      li.textContent = e.text;
      ol.appendChild(li);
    });
  }

  function toast(text, kind) {
    var d = document.createElement('div');
    d.className = 'toast ' + (kind || '');
    d.textContent = text;
    var box = $('toasts');
    box.appendChild(d);
    while (box.children.length > 3) box.removeChild(box.firstChild);
    setTimeout(function () { d.classList.add('out'); }, 4200);
    setTimeout(function () { d.remove(); }, 5000);
  }

  function say(text) {
    var b = $('bubble');
    b.textContent = text;
    b.classList.remove('hidden', 'pop');
    void b.offsetWidth;
    b.classList.add('pop');
    clearTimeout(say.timer);
    say.timer = setTimeout(function () { b.classList.add('hidden'); }, 6000);
  }

  function modal(title, bodyHtml, buttons) {
    $('modal').classList.remove('intro'); $('modal-title').className = '';
    $('modal-title').textContent = title;
    $('modal-body').innerHTML = bodyHtml;
    var box = $('modal-buttons');
    box.innerHTML = '';
    buttons.forEach(function (b) {
      var el = document.createElement('button');
      el.textContent = b.label;
      el.className = b.cls || 'big';
      el.onclick = function () { A.init(); $('modal').classList.add('hidden'); $('modal').classList.remove('intro'); if (b.fn) b.fn(); };
      box.appendChild(el);
    });
    $('modal').classList.remove('hidden');
  }

  function paras(lines) { return lines.map(function (l) { return '<p>' + l + '</p>'; }).join(''); }

  // ---------- events from the rules ----------

  function onDiscs(list) {
    if (!list || !list.length) return;
    var last = list[list.length - 1];
    list.forEach(function (n) { addLog(STORY.discLine(n)); });
    if (list.length > 2) toast(list.length + ' discs moved for the first time. +' + list.length + ' golden leaves.', 'gold');
    else list.forEach(function (n) { toast('Disc ' + n + ' moves! +1 golden leaf 🍂', 'gold'); });
    A.discBell(last);
    if (last >= 8) scene.celebrate();
    if (last % 8 === 0 || last >= 60) say(STORY.discLine(last));
  }

  function moveByHand() {
    A.init();
    if (state.finished) { showEnding(); return; }
    var r = R.tap(state);
    A.tock();
    onDiscs(r.discs);
    emit('move');
  }

  function petCat() {
    A.init();
    if (R.petCat(state)) {
      var secs = Math.round(state.catUntil - state.time);
      A.catPurr(secs);
      toast('The cat purrs. Everyone works twice as fast for ' + secs + ' s. 🐈', 'warm');
      emit('cat');
    }
  }

  function greetPilgrim() {
    A.init();
    var r = R.greetPilgrim(state);
    if (!r) return;
    A.pilgrim();
    var text = 'A pilgrim leaves an offering: ' + fmt(r.moves) + ' moves.' + (r.leaf ? ' And a golden leaf from home! 🍂' : '');
    toast(text, 'warm');
    addLog(text);
    onDiscs(r.discs);
  }

  // ---------- shop ----------

  function helperRow(h, i) {
    var owned = state.owned[h.id];
    var b = buyMult === 'max' ? R.bulkCost(state, h.id, 'max') : R.bulkCost(state, h.id, Number(buyMult));
    if (buyMult === 'max' && b.count === 0) b = { count: 1, cost: R.helperCost(state, h.id) };
    var can = b.cost <= state.merit && b.count > 0;
    var each = R.helperRate(state, h.id) / Math.max(1, owned);
    var next = R.nextCrowdStep(owned);
    var row = document.createElement('button');
    row.className = 'item' + (can ? '' : ' cant');
    row.dataset.id = h.id;
    row.disabled = !can;
    row.innerHTML =
      '<span class="icon">' + h.icon + '</span>' +
      '<span class="body"><span class="name">' + h.name + ' <span class="owned">' + owned + '</span></span>' +
      '<span class="desc">' + h.text + '</span>' +
      '<span class="meta">' + (owned ? fmt(R.helperRate(state, h.id)) + ' moves/s in all · ' : fmt(h.rate * R.globalMult(state)) + ' moves/s each · ') +
      (next ? 'twice as fast at ' + next : 'full crowd') + '</span></span>' +
      '<span class="cost">' + (b.count > 1 ? '×' + b.count + '<br>' : '') + '🪷 ' + fmt(b.cost) + '</span>';
    row.onclick = function () {
      A.init();
      var got = R.buyHelper(state, h.id, buyMult === 'max' ? 'max' : Number(buyMult));
      if (got) {
        A.buy();
        if (state.owned[h.id] === got) addLog('The first ' + h.name + ' joins the temple. ' + h.text);
        var crowd = R.CROWD_STEPS.filter(function (c) { return c > state.owned[h.id] - got && c <= state.owned[h.id]; });
        if (crowd.length) toast(h.name + 's work twice as fast together now!', 'gold');
        emit('buy', { id: h.id });
      }
      renderShop(true);
    };
    void each;
    return row;
  }

  function groundRow(g) {
    var built = state.built[g.id];
    var can = R.canBuild(state, g.id);
    var row = document.createElement('button');
    row.className = 'item' + (built ? ' built' : can ? '' : ' cant');
    row.dataset.id = g.id;
    row.disabled = built || !can;
    row.innerHTML =
      '<span class="icon">' + g.icon + '</span>' +
      '<span class="body"><span class="name">' + g.name + '</span><span class="desc">' + g.text + '</span></span>' +
      '<span class="cost">' + (built ? 'Built' : '🍂 ' + g.leaves) + '</span>';
    row.onclick = function () {
      A.init();
      if (R.build(state, g.id)) { A.build(); addLog('Built the ' + g.name + '. ' + g.text); toast(g.icon + ' ' + g.name + ' built', 'gold'); emit('build', { id: g.id }); }
      renderShop(true);
    };
    return row;
  }

  function renderShop(force) {
    // Rebuild only when something a player can see has changed.
    var key = tab + '|' + buyMult + '|' + JSON.stringify(state.owned) + JSON.stringify(state.built) + '|' + state.leaves + '|' +
      R.HELPERS.map(function (h, i) { return (R.isRevealed(state, i) ? 1 : 0) + (R.bulkCost(state, h.id, buyMult === 'max' ? 'max' : Number(buyMult)).cost <= state.merit ? 'y' : 'n'); }).join('') +
      '|' + Math.floor(Math.log10(R.movesPerSecond(state) + 1) * 4);
    if (!force && key === shopKey) return;
    shopKey = key;
    var hs = $('shop-helpers'); hs.innerHTML = '';
    var hidden = 0;
    R.HELPERS.forEach(function (h, i) {
      if (R.isRevealed(state, i)) hs.appendChild(helperRow(h, i)); else hidden++;
    });
    if (hidden) { var p = document.createElement('p'); p.className = 'hint'; p.textContent = hidden + ' more helpers will hear about the tower in time.'; hs.appendChild(p); }
    var gs = $('shop-grounds'); gs.innerHTML = '';
    R.GROUNDS.forEach(function (g) { gs.appendChild(groundRow(g)); });
    var any = R.GROUNDS.some(function (g) { return R.canBuild(state, g.id); });
    $('grounds-dot').classList.toggle('hidden', !any || tab === 'grounds');
  }

  // ---------- stats ----------

  function renderStats() {
    var rate = R.movesPerSecond(state);
    $('v-merit').textContent = fmt(state.merit);
    $('v-rate').textContent = fmt(rate) + (R.catActive(state) ? ' 🐈' : '');
    $('v-leaves').textContent = state.leaves;
    $('v-moves').textContent = (state.finished ? R.TOTAL_MOVES_TEXT : fmt(state.moves)) + ' moves';
    $('bar-discs').style.width = (state.disc / 64 * 100).toFixed(2) + '%';
    var info;
    if (state.finished) info = 'All 64 discs rest on the last needle. The tower is complete.';
    else if (state.disc === 0) info = 'No disc has moved yet. Press “Move a disc” to begin.';
    else if (state.disc === 64) info = '<b>All 64</b> discs have moved. The great base disc is home; the rest are following it, one more time.';
    else {
      var next = state.disc + 1;
      var need = R.firstMoveOf(next) - state.moves;
      info = '<b>' + state.disc + ' of 64</b> discs have moved. Disc ' + next + ' moves after ' + fmt(R.firstMoveOf(next)) + ' moves' +
        (rate > 0 ? ' (in about ' + duration(need / rate) + ')' : '') + '.';
    }
    $('disc-info').innerHTML = info;
    $('pace-info').textContent = state.finished
      ? 'Finished after ' + duration(state.finishedAfter) + ' of temple time.'
      : (rate > 0
        ? 'At today’s pace the tower is done in ' + duration(R.secondsLeft(state)) + '. At one move a second, it would take 585 billion years.'
        : 'At one move a second, the whole tower would take 585 billion years.');
    $('btn-move').textContent = state.finished ? 'Begin a new world' : 'Move a disc' + (R.movesPerTap(state) > 1 ? ' (+' + fmt(R.movesPerTap(state)) + ')' : '');
    $('btn-cat').classList.toggle('hidden', !(state.owned.novice && R.catReady(state)));
    $('btn-pilgrim').classList.toggle('hidden', !R.pilgrimHere(state));
    var k = $('kalpa');
    if (state.kalpa > 0) { k.textContent = 'World ' + (state.kalpa + 1) + ' · everything ×' + R.kalpaMult(state); k.classList.remove('hidden'); }
  }

  // ---------- ending ----------

  function showEnding() {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    if (!endingShown) {
      A.bowl(146.8, 0.3, 9);
      scene.celebrate();
      addLog('The tower is complete after ' + R.TOTAL_MOVES_TEXT + ' moves.');
    }
    endingShown = true;
    modal('The last disc settles',
      paras(STORY.ENDING) + '<p class="small">You finished in ' + duration(state.finishedAfter) + ' of temple time. A new world starts with every helper working twice as fast.</p>',
      [{ label: 'Begin a new world', fn: newWorld }, { label: 'Stay a while', cls: 'small' }]);
  }

  function newWorld() {
    state = R.newKalpa(state);
    endingShown = false;
    addLog('A new world begins. The discs are back on the first needle, and the tea is still warm.');
    renderLog();
    save();
    renderShop(true);
  }

  // ---------- saving ----------

  function save() { Store.save(R.serialize(state)); lastSave = performance.now(); }

  function load() {
    var text = Store.load();
    var s = text ? R.deserialize(text) : null;
    if (!s) return null;
    return s;
  }

  // ---------- main loop ----------

  function frame(now) {
    var dt = Math.min(0.5, Math.max(0, (now - (lastFrame || now)) / 1000));
    lastFrame = now;
    if (dt > 0) {
      var fresh = R.advance(state, dt);
      onDiscs(fresh);
      state.lastTick = Date.now();
    }
    scene.draw(state, now, dt);
    renderStats();
    if (now - lastShop > 250) { renderShop(false); lastShop = now; }
    if (now - lastSave > 10000) save();
    if (state.owned.novice && now - lastChatter > 45000) {
      lastChatter = now;
      if (lastFrame > 20000) say(STORY.CHATTER[Math.floor(Math.random() * STORY.CHATTER.length)]);
    }
    if (state.finished && !endingShown) showEnding();
    A.update();
    requestAnimationFrame(frame);
  }

  function setTab(t) {
    tab = t;
    document.querySelectorAll('.tab').forEach(function (b) { b.classList.toggle('active', b.dataset.tab === t); });
    ['helpers', 'grounds', 'chronicle'].forEach(function (p) { $('panel-' + p).classList.toggle('hidden', p !== t); });
    renderShop(true);
    emit('tab', { tab: t });
  }

  // The whole game as a strip of pictures: what a new player sees first.
  var STRIP = '<div class="pic-strip" data-qs-keep>' +
    '<div class="pic-step"><span class="pic">👆</span><b>Move</b></div><i>➜</i>' +
    '<div class="pic-step"><span class="pic">🪷</span><b>Merit</b></div><i>➜</i>' +
    '<div class="pic-step"><span class="pic">🧒🧘</span><b>Helpers</b></div><i>➜</i>' +
    '<div class="pic-step"><span class="pic">🍂</span><b>Leaves</b></div><i>➜</i>' +
    '<div class="pic-step goal"><span class="pic">🟡</span><b>64 discs</b></div></div>';

  function showWelcome() {
    modal('🛕 Sixty-Four Golden Discs', STRIP +
      '<div class="pic-line" data-qs-keep>👆 Just follow the hand.</div>',
      [{ label: '▶ Start' }]);
    $('modal-title').innerHTML = 'Sixty-Four <em>Golden Discs</em>';
    $('modal-title').className = 'ck';
    $('modal').classList.add('intro');  // the picture title (css/look.css, js/art.js)
  }

  function showLegend(first) {
    modal('The legend of the golden discs',
      STRIP +
      '<div class="pic-rows" data-qs-keep>' +
      '<div><span>👆 ➜ 🪷</span>Tap the temple to move discs. Every move earns merit.</div>' +
      '<div><span>🪷 ➜ 🧒</span>Spend merit on helpers. They move discs for you.</div>' +
      '<div><span>🟡 ➜ 🍂</span>A disc that moves for the first time drops a golden leaf.</div>' +
      '<div><span>🍂 ➜ 🍵</span>Spend leaves on the temple grounds.</div>' +
      '<div><span>🐈 🚶</span>Pet the cat, greet pilgrims: bonuses.</div>' +
      '</div>' +
      '<button class="g-replay" data-qs-keep id="btn-replay">👆 Show me again (guided start)</button>' +
      paras(STORY.LEGEND) + '<p class="small">' + STORY.ABOUT + '</p>' +
      '<p class="small">Move discs by hand, hire helpers with the merit each move earns, and spend the golden leaf every new disc drops on the temple grounds. Pet the cat when it wakes up. Pilgrims bring gifts.</p>',
      [{ label: first ? 'Begin' : 'Back to the temple' }].concat(first ? [] : [{ label: 'Start over', cls: 'small', fn: confirmReset }]));
    $('btn-replay').onclick = function () {
      $('modal').classList.add('hidden');
      if (window.HanoiGuide) window.HanoiGuide.restart();
    };
  }

  function confirmReset() {
    modal('Start over?', '<p>This clears your tower, your helpers and every world you have finished.</p>',
      [{ label: 'Keep my temple', cls: 'big' }, { label: 'Yes, start over', cls: 'small', fn: function () { Store.clear(); state = R.newState(); endingShown = false; renderLog(); save(); renderShop(true); if (window.HanoiGuide) window.HanoiGuide.restart(); } }]);
  }

  function init() {
    scene = window.HanoiScene.create($('scene'));
    state = load();
    var fresh = !state;
    if (fresh) {
      state = R.newState();
      addLog('The first needle holds all sixty-four discs. The monks put the kettle on.');
    } else {
      var back = R.catchUp(state, Date.now());
      if (back.seconds > 60) {
        var text = 'While you were away (' + duration(back.seconds) + '), the temple kept working' + (back.discs ? ' and ' + back.discs + ' new disc' + (back.discs > 1 ? 's' : '') + ' moved.' : '.');
        addLog(text);
        setTimeout(function () { toast(text, 'warm'); }, 600);
      }
    }
    renderLog();

    $('btn-move').onclick = moveByHand;
    $('btn-cat').onclick = petCat;
    $('btn-pilgrim').onclick = greetPilgrim;
    $('scene').addEventListener('click', function (e) {
      var what = scene.hit(e.clientX, e.clientY);
      if (what === 'cat') petCat();
      else if (what === 'pilgrim') greetPilgrim();
      else moveByHand();
    });
    document.addEventListener('keydown', function (e) {
      if (e.target.tagName === 'INPUT') return;
      if (e.code === 'Space' || e.key === ' ') { e.preventDefault(); if (!$('modal').classList.contains('hidden')) return; moveByHand(); }
    });
    document.querySelectorAll('.tab').forEach(function (b) { b.onclick = function () { setTab(b.dataset.tab); }; });
    document.querySelectorAll('.mult').forEach(function (b) {
      b.onclick = function () {
        buyMult = b.dataset.mult;
        document.querySelectorAll('.mult').forEach(function (x) { x.classList.toggle('active', x === b); });
        renderShop(true);
      };
    });
    $('btn-menu').onclick = function () { showLegend(false); };
    $('btn-sound').onclick = function () { A.init(); A.setSound(!A.soundOn()); this.textContent = (A.soundOn() ? '🔔 On' : '🔕 Off'); };
    $('btn-music').onclick = function () { A.init(); A.setMusic(!A.musicOn()); this.textContent = (A.musicOn() ? '🎵 On' : '🎵 Off'); };
    window.addEventListener('pagehide', save);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) save();
      else { var b = R.catchUp(state, Date.now()); onDiscs([]); void b; lastFrame = 0; }
    });

    renderShop(true);
    if (fresh) showWelcome();   // js/guide.js starts the hand after it
    if (state.finished) endingShown = true;
    requestAnimationFrame(frame);
  }

  init();

  // read by js/guide.js
  window.__hanoi = { state: function () { return state; }, tab: function () { return tab; }, fresh: function () { return state.moves === 0 && state.kalpa === 0; } };
})();
