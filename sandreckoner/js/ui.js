/*
 * The Sand Reckoner: page and input code.
 */
(function () {
  'use strict';

  var R = window.SandRules;
  var STORY = window.SandStory;
  var Store = window.SandStorage;
  var Audio = window.SandAudio;
  var Scene = window.SandScene;

  var PREFS_KEY = 'sandReckoner.prefs.v1';
  var LOG_LIMIT = 60;

  var state;
  var tab = 'helpers';
  var buyMult = '1';
  var panelSig = '';
  var lastSave = 0;
  var prefs = { numbers: 'modern', sound: true };

  var $ = function (id) { return document.getElementById(id); };

  // ---------- numbers ----------

  // Short-scale names. 10^63 is exactly one vigintillion, which is a nice end.
  var NAMES = ['', 'thousand', 'million', 'billion', 'trillion', 'quadrillion', 'quintillion', 'sextillion',
    'septillion', 'octillion', 'nonillion', 'decillion', 'undecillion', 'duodecillion', 'tredecillion',
    'quattuordecillion', 'quindecillion', 'sexdecillion', 'septendecillion', 'octodecillion',
    'novemdecillion', 'vigintillion', 'unvigintillion'];

  var SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' };
  function sup(n) { return String(n).split('').map(function (c) { return SUP[c] || c; }).join(''); }

  function modern(n) {
    if (n < 10 && n % 1 !== 0) return n.toFixed(1);
    if (n < 1e6) return Math.floor(n).toLocaleString('en-US');
    var tier = Math.floor(Math.log10(n) / 3 + 1e-9);
    if (tier >= NAMES.length) return sci(n);
    var scaled = n / Math.pow(10, tier * 3);
    var digits = scaled < 10 ? 2 : scaled < 100 ? 1 : 0;
    return scaled.toFixed(digits) + ' ' + NAMES[tier];
  }

  function sci(n) {
    if (n < 1e4) return n < 10 && n % 1 !== 0 ? n.toFixed(1) : Math.floor(n).toLocaleString('en-US');
    var e = Math.floor(Math.log10(n) + 1e-9);
    var m = n / Math.pow(10, e);
    return m.toFixed(2) + ' × 10' + sup(e);
  }

  function fmt(n) {
    if (!isFinite(n)) return '∞';
    if (n < 0) return '-' + fmt(-n);
    if (prefs.numbers === 'greek') return R.greek(n);
    if (prefs.numbers === 'sci') return sci(n);
    return modern(n);
  }

  // The other way of writing it, shown in small print under big numbers.
  function alt(n) {
    if (n < 1e4) return '';
    return prefs.numbers === 'greek' ? sci(n) : R.greek(n);
  }

  function duration(sec) {
    if (!isFinite(sec)) return 'a long while';
    if (sec < 60) return Math.max(1, Math.ceil(sec)) + ' s';
    if (sec < 3600) return Math.round(sec / 60) + ' min';
    return (sec / 3600).toFixed(1) + ' h';
  }

  // ---------- prefs ----------

  function loadPrefs() {
    try {
      var p = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
      if (p.numbers) prefs.numbers = p.numbers;
      if (typeof p.sound === 'boolean') prefs.sound = p.sound;
    } catch (e) { /* keep defaults */ }
  }
  function savePrefs() {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch (e) { /* ignore */ }
  }

  // ---------- log, toast, moments ----------

  function addLog(text) {
    state.log.unshift({ t: Date.now(), text: text });
    if (state.log.length > LOG_LIMIT) state.log.length = LOG_LIMIT;
  }

  var toastTimer = null;
  function toast(html) {
    var t = $('toast');
    t.innerHTML = html;
    t.classList.remove('hidden');
    t.classList.remove('pop'); void t.offsetWidth; t.classList.add('pop');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.add('hidden'); }, 6000);
  }

  var momentIndex = Math.floor(Math.random() * 100);
  function moment() {
    var m = $('moment');
    m.textContent = STORY.MOMENTS[momentIndex++ % STORY.MOMENTS.length];
    m.classList.remove('show'); void m.offsetWidth; m.classList.add('show');
  }

  // ---------- modal ----------

  function modal(title, bodyHtml, buttons) {
    $('modal-title').textContent = title;
    $('modal-body').innerHTML = bodyHtml;
    var box = $('modal-buttons');
    box.innerHTML = '';
    (buttons || [{ label: 'Lovely' }]).forEach(function (b) {
      var el = document.createElement('button');
      el.textContent = b.label;
      if (b.primary) el.className = 'primary';
      el.onclick = function () { $('modal').classList.add('hidden'); if (b.fn) b.fn(); };
      box.appendChild(el);
    });
    $('modal').classList.remove('hidden');
  }

  function letterHtml(text) {
    return '<div class="letter"><p>' + text + '</p><p class="sign">Archimedes of Syracuse</p></div>';
  }

  // ---------- events from the rules ----------

  function handleEvents() {
    if (!state.events.length) return;
    state.events.forEach(function (e) {
      if (e.type === 'sphere') {
        var sp = R.SPHERES[e.index];
        Audio.fanfare(6);
        Scene.burst(600, 440, sp.name + '!', true);
        if (!sp.grains || sp.grains < R.GOAL) {
          toast('<strong>' + sp.name + ' is full.</strong> ' + 'Your helpers now count in ' + sp.unit +
            ' (×' + fmt(sp.mult) + '). <em>A letter for King Gelon is ready.</em>');
        }
        addLog('Filled ' + sp.place + '.');
        if (state.spheres < R.SPHERES.length) setTimeout(askRiddle, 4500);
        state.seen.lettersUnread = (state.seen.lettersUnread || 0) + 1;
      } else if (e.type === 'order') {
        Audio.fanfare(4);
        toast('<strong>The ' + R.ordinal(e.order) + ' order has a name.</strong> ' + STORY.ORDER_LINES[e.order]);
        addLog('Named the ' + R.ordinal(e.order) + ' order of numbers.');
      } else if (e.type === 'finish') {
        setTimeout(showEnding, 900);
      }
    });
    state.events.length = 0;
    panelSig = '';
  }

  function showEnding() {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    var mins = Math.round(state.finishedAt / 60);
    modal('The universe is counted',
      letterHtml(STORY.LETTERS[STORY.LETTERS.length - 1]) +
      '<p class="muted">You counted 10' + sup(63) + ' grains in about ' + mins + ' minutes of play, with ' +
      fmt(state.scoops) + ' scoops and ' + fmt(state.ponders) + ' long thinks.</p>' +
      '<p>Start a new edition of the book: everything begins again, but all counting and thinking is ×' + R.EDITION_MULT +
      ' faster for every edition you have written.</p>',
      [{ label: 'Stay on the beach' }, { label: 'Write a new edition', primary: true, fn: newEdition }]);
  }

  function newEdition() {
    var next = R.newEdition(state);
    if (!next) return;
    state = next;
    addLog('Began edition ' + (state.edition + 1) + ' of The Sand Reckoner.');
    panelSig = '';
    save(true);
    render();
  }

  // ---------- actions ----------

  // ---------- hooks: rhythm, beach finds, riddles ----------

  // Scooping in a steady beat (quicker than every 0.8 s) builds rhythm, up to ×3.
  var rhythm = 0, lastScoop = 0;
  function rhythmMult() { return 1 + 0.2 * Math.min(10, rhythm); }

  var findTimer = 45 + Math.random() * 30, findLeft = 0, findNow = null;
  function spawnFind() {
    findNow = R.pickFind();
    var el = $('find');
    el.textContent = findNow.icon;
    el.title = findNow.name;
    el.style.left = (12 + Math.random() * 70) + '%';
    el.style.top = (62 + Math.random() * 22) + '%';
    el.classList.remove('hidden');
    findLeft = 12;
  }
  function takeFind() {
    if (!findNow) return;
    Audio.unlock();
    var f = findNow, got = R.claimFind(state, f.id);
    findNow = null; $('find').classList.add('hidden');
    Audio.fanfare(3);
    var bits = got.grains ? '+' + fmt(got.grains) + ' grains' : got.insight ? '💡 +' + fmt(got.insight) : f.text;
    Scene.burst(480, 380, f.icon + ' ' + bits, true);
    toast('<strong>' + f.icon + ' ' + f.name + '!</strong> ' + f.text);
    addLog(f.icon + ' ' + f.name + ' on the beach.');
    handleEvents();
    render();
  }

  var riddleClock = 0, riddleQueued = false;
  function askRiddle() {
    if (!$('modal').classList.contains('hidden')) { riddleQueued = true; return; }
    riddleQueued = false; riddleClock = 0;
    var i = R.nextRiddle(state), rd = R.RIDDLES[i], st = state.riddles.streak;
    modal('Archimedes asks', '<p class="riddle-q">' + rd.q + '</p>' +
      '<p class="explain">Right answers earn insight' + (st ? ', and your streak of ' + st + ' makes it more' : '') + '.</p>',
      rd.a.map(function (txt, c) {
        return { label: txt, fn: function () {
          var res = R.answerRiddle(state, i, c);
          if (res.right) Audio.fanfare(4);
          setTimeout(function () {
            modal(res.right ? 'Quite right!' : 'Not quite', '<p>' + (res.right ? '💡 +' + fmt(res.insight) + ' insight.' + (state.riddles.streak > 1 ? ' Streak: ' + state.riddles.streak + ' 🔥' : '') + '</p>' : '<p>The answer is <b>' + rd.a[rd.right] + '</b>.</p>') +
              '<p class="explain">' + rd.why + '</p>', [{ label: 'Back to the sand', primary: true }]);
          }, 50);
          render();
        } };
      }));
  }

  function renderLadder() {
    var box = $('ladder'), n = R.SPHERES.length, prog = sphereProgress();
    if (box.children.length !== n) {
      box.innerHTML = '';
      R.SPHERES.forEach(function (sp, i) {
        var d = document.createElement('span');
        d.className = 'rung';
        d.title = sp.name;
        var size = 8 + i * 2.2;
        d.style.width = d.style.height = size + 'px';
        box.appendChild(d);
      });
    }
    for (var i = 0; i < n; i++) {
      var c = box.children[i];
      c.classList.toggle('full', i < state.spheres);
      c.classList.toggle('now', i === state.spheres);
      if (i === state.spheres) c.style.background = 'conic-gradient(var(--gold) ' + (prog * 360).toFixed(0) + 'deg, rgba(255,255,255,.6) 0)';
      else c.style.background = '';
    }
  }

  function doScoop(x, y) {
    Audio.unlock();
    var t = performance.now();
    if (t - lastScoop < 800) rhythm = Math.min(10, rhythm + 1); else rhythm = Math.max(0, rhythm - 3);
    lastScoop = t;
    var got = R.scoop(state, rhythmMult());
    Audio.scoop();
    if (x === undefined) { x = 560 + Math.random() * 80; y = 430; }
    Scene.burst(x, y, got > 0 ? '+' + fmt(got) : 'full!', false);
    handleEvents();
    render();
  }

  function doPonder() {
    Audio.unlock();
    var got = R.ponder(state);
    Audio.ponder();
    Scene.burst(300, 410, '💡 +' + fmt(got), false);
    render();
  }

  function buyCount(id) {
    if (buyMult === 'max') return Math.max(1, R.maxAffordable(state, id));
    return Number(buyMult);
  }

  function doBuy(id) {
    var n = buyCount(id);
    if (R.buy(state, id, n)) {
      Audio.buy();
      var item = R.findItem(id);
      if (state.owned[id] === n) addLog('Hired the first ' + item.name.toLowerCase() + '.');
      panelSig = '';
      render();
    }
  }

  function doDiscover(id) {
    if (R.discover(state, id)) {
      var d = R.findDiscovery(id);
      Audio.fanfare(3);
      toast('<strong>' + d.icon + ' ' + d.name + '</strong> ' + d.text);
      addLog('Discovered: ' + d.name + '.');
      panelSig = '';
      render();
    }
  }

  function doNameOrder() {
    Audio.unlock();
    if (R.nameOrder(state)) { handleEvents(); render(); }
  }

  // ---------- rendering ----------

  function sphereProgress() {
    var sp = R.nextSphere(state);
    if (!sp) return 1;
    var prev = state.spheres > 0 ? R.SPHERES[state.spheres - 1].grains : 1;
    var c = Math.max(1, state.counted);
    return Math.max(0, Math.min(1, (Math.log10(c) - Math.log10(prev)) / (Math.log10(sp.grains) - Math.log10(prev))));
  }

  function renderStats() {
    var gps = R.grainsPerSecond(state);
    var ips = R.insightPerSecond(state);
    $('v-grains').textContent = fmt(state.grains);
    $('v-grains-sub').textContent = (state.finished ? 'the universe is counted' : R.atCap(state) ? 'counting paused' : '+' + fmt(gps) + ' per second') +
      (alt(state.grains) ? ' · ' + alt(state.grains) : '');
    $('v-insight').textContent = fmt(state.insight);
    $('v-insight-sub').textContent = '+' + fmt(ips) + ' per second';
    $('scoop-amt').textContent = '+' + fmt(R.grainsPerScoop(state) * rhythmMult());
    $('rhythm').textContent = rhythm >= 2 ? '🥁 ×' + rhythmMult().toFixed(1) : '';
    var b = state.boosts, chip = $('boost-chip');
    var txt = (b.crab > 0 ? '🦀 helpers ×5 · ' + Math.ceil(b.crab) + 's ' : '') + (b.eureka > 0 ? '⚡ Eureka ×3 · ' + Math.ceil(b.eureka) + 's' : '');
    chip.textContent = txt; chip.classList.toggle('hidden', !txt);
    renderLadder();
    $('ponder-amt').textContent = '+' + fmt(R.insightPerPonder(state));

    var cap = R.cap(state);
    $('v-cap').textContent = 'A myriad myriad of the ' + R.ordinal(state.orders) + ' order (10' + sup(8 * state.orders) + ')';
    var capFrac = Math.max(0, Math.min(1, Math.log10(Math.max(1, state.counted)) / Math.log10(cap)));
    $('cap-bar').style.width = (capFrac * 100).toFixed(1) + '%';

    var capped = R.atCap(state) && !state.finished;
    $('cap-banner').classList.toggle('hidden', !capped);
    if (capped) {
      var need = R.nextOrderCost(state);
      $('cap-text').textContent = 'Name the ' + R.ordinal(state.orders + 1) + ' order for ' + fmt(need) + ' insight' +
        (state.insight < need ? ' (ponder a while).' : '.');
      $('btn-cap-name').disabled = !R.canNameOrder(state);
    }

    var sp = R.nextSphere(state);
    var prog = sphereProgress();
    $('sphere-bar').style.width = (prog * 100).toFixed(1) + '%';
    if (sp) {
      $('sphere-name').textContent = sp.name + ': ' + sp.place;
      $('sphere-step').textContent = (state.spheres + 1) + ' / ' + R.SPHERES.length;
      $('sphere-count').textContent = fmt(state.counted) + ' of ' + fmt(sp.grains) + ' grains';
      var eta = gps > 0 ? (sp.grains - state.counted) / gps : Infinity;
      $('sphere-eta').textContent = capped ? 'needs a bigger number' : gps > 0 ? 'about ' + duration(eta) + ' at this pace' : 'scoop to begin';
    } else {
      $('sphere-name').textContent = 'The whole universe is counted';
      $('sphere-step').textContent = '';
      $('sphere-count').textContent = 'Fewer than 10' + sup(63) + ' grains. Archimedes was right.';
      $('sphere-eta').innerHTML = '<button id="btn-edition" class="small">Write a new edition</button>';
      $('btn-edition').onclick = showEnding;
    }

    $('edition').classList.toggle('hidden', state.edition === 0);
    $('edition').textContent = 'Edition ' + (state.edition + 1) + ' · ×' + fmt(Math.pow(R.EDITION_MULT, state.edition));

    // Badges.
    var discReady = R.DISCOVERIES.some(function (d) { return R.canDiscover(state, d.id); });
    $('badge-disc').classList.toggle('hidden', !discReady);
    $('badge-orders').classList.toggle('hidden', !R.canNameOrder(state));
    $('badge-letters').classList.toggle('hidden', !(state.seen.lettersUnread > 0));

    Scene.setView({
      spheres: state.spheres,
      progress: prog,
      owned: state.owned,
      current: sp ? sp.name : 'The universe'
    });
  }

  function shopRow(item, kind) {
    var owned = state.owned[item.id];
    var n = buyCount(item.id);
    var cost = R.bulkCost(item, owned, n);
    var can = state.grains >= cost;
    var rate = kind === 'helpers'
      ? item.rate * R.unitMult(state) * R.discMult(state, 'helpers') * Math.pow(R.EDITION_MULT, state.edition)
      : item.rate * (1 + state.spheres) * R.discMult(state, 'insight') * Math.pow(R.EDITION_MULT, state.edition);
    return '<div class="row' + (can ? ' can' : '') + '">' +
      '<div class="icon">' + item.icon + '</div>' +
      '<div class="info"><div class="name">' + item.name + ' <span class="owned">' + (owned ? '×' + owned : '') + '</span></div>' +
      '<div class="desc">' + item.text + '</div>' +
      '<div class="rate">each: +' + fmt(rate) + (kind === 'helpers' ? ' grains' : ' insight') + '/s</div></div>' +
      '<button class="buy" data-buy="' + item.id + '"' + (can ? '' : ' disabled') + '>' +
      (n > 1 ? 'Buy ' + n + '<br>' : 'Buy<br>') + '<small>' + fmt(cost) + ' grains</small></button></div>';
  }

  function lockedRow(item) {
    return '<div class="row locked"><div class="icon">❔</div><div class="info"><div class="name">Someone new</div>' +
      '<div class="desc">Arrives once you fill ' + R.SPHERES[item.need - 1].place + '.</div></div></div>';
  }

  function listShop(items, kind) {
    var html = '';
    var shownLocked = false;
    items.forEach(function (it) {
      if (R.isUnlocked(state, it)) html += shopRow(it, kind);
      else if (!shownLocked) { html += lockedRow(it); shownLocked = true; }
    });
    return html;
  }

  function listDiscoveries() {
    var html = '';
    var shownLocked = false;
    R.DISCOVERIES.forEach(function (d) {
      if (state.found[d.id]) {
        html += '<div class="row found"><div class="icon">' + d.icon + '</div><div class="info"><div class="name">' + d.name +
          ' ✓</div><div class="desc">' + d.text + '</div></div></div>';
      } else if (state.spheres >= d.need) {
        var can = state.insight >= d.cost;
        html += '<div class="row' + (can ? ' can' : '') + '"><div class="icon">' + d.icon + '</div><div class="info"><div class="name">' + d.name +
          '</div><div class="desc">' + d.text + '</div></div><button class="buy" data-disc="' + d.id + '"' + (can ? '' : ' disabled') +
          '>Discover<br><small>' + fmt(d.cost) + ' insight</small></button></div>';
      } else if (!shownLocked) {
        shownLocked = true;
        html += '<div class="row locked"><div class="icon">❔</div><div class="info"><div class="name">An idea not yet had</div>' +
          '<div class="desc">Fill ' + R.SPHERES[d.need - 1].place + ' to think of it.</div></div></div>';
      }
    });
    return html;
  }

  function listOrders() {
    var html = '<p class="explain">Greek numbers stopped at the <em>myriad</em> (10,000). Archimedes called a myriad myriad ' +
      '(10' + sup(8) + ') one unit of the <em>second order</em>, a myriad myriad of those one unit of the third, and so on. ' +
      'Your helpers cannot count past the biggest number you have a name for.</p>';
    for (var n = 1; n <= R.MAX_ORDER; n++) {
      var from = Math.pow(10, 8 * (n - 1)), to = Math.pow(10, 8 * n);
      var cls = n <= state.orders ? 'known' : n === state.orders + 1 ? 'next' : 'later';
      html += '<div class="order ' + cls + '"><div class="ord-n">' + n + '</div><div class="info"><div class="name">The ' + R.ordinal(n) +
        ' order</div><div class="desc">numbers up to 10' + sup(8 * n) + (n === 1 ? ' (a myriad myriad)' : '') + '</div></div>';
      if (cls === 'known') html += '<div class="ok">named</div>';
      else if (cls === 'next') {
        var cost = R.nextOrderCost(state);
        html += '<button class="buy" data-order="1"' + (R.canNameOrder(state) ? '' : ' disabled') + '>Name it<br><small>' + fmt(cost) + ' insight</small></button>';
      }
      html += '</div>';
      void from; void to;
    }
    return html;
  }

  function listLetters() {
    state.seen.lettersUnread = 0;
    var html = '';
    for (var i = Math.min(state.spheres, STORY.LETTERS.length) - 1; i >= 0; i--) {
      html += '<details class="letter-item"' + (i === state.spheres - 1 ? ' open' : '') + '><summary>✉ ' + R.SPHERES[i].name + '</summary>' +
        letterHtml(STORY.LETTERS[i]) + '</details>';
    }
    html += '<details class="letter-item"' + (state.spheres === 0 ? ' open' : '') + '><summary>✉ ' + STORY.INTRO.title + '</summary>' +
      letterHtml(STORY.INTRO.text) + '</details>';
    if (state.log.length) {
      html += '<h3>On the beach</h3><ul class="log">' + state.log.slice(0, 20).map(function (e) { return '<li>' + e.text + '</li>'; }).join('') + '</ul>';
    }
    return html;
  }

  function panelSignature() {
    // Re-render the shop when something visible could have changed.
    var parts = [tab, buyMult, state.spheres, state.orders, prefs.numbers, Object.keys(state.found).length];
    if (tab === 'helpers' || tab === 'thinkers') {
      (tab === 'helpers' ? R.HELPERS : R.THINKERS).forEach(function (it) {
        parts.push(state.owned[it.id], state.grains >= R.bulkCost(it, state.owned[it.id], buyCount(it.id)) ? 1 : 0);
        if (buyMult === 'max') parts.push(R.maxAffordable(state, it.id));
      });
    } else if (tab === 'discoveries') {
      R.DISCOVERIES.forEach(function (d) { parts.push(R.canDiscover(state, d.id) ? 1 : 0); });
    } else if (tab === 'orders') {
      parts.push(R.canNameOrder(state) ? 1 : 0);
    } else if (tab === 'letters') {
      parts.push(state.log.length);
    }
    return parts.join('|');
  }

  function renderPanel() {
    var sig = panelSignature();
    if (sig === panelSig) return;
    panelSig = sig;
    var html;
    if (tab === 'helpers') html = listShop(R.HELPERS, 'helpers');
    else if (tab === 'thinkers') html = '<p class="explain">Insight names bigger numbers and buys discoveries. Thinking gets deeper with every sphere you fill.</p>' + listShop(R.THINKERS, 'thinkers');
    else if (tab === 'discoveries') html = listDiscoveries();
    else if (tab === 'orders') html = listOrders();
    else html = listLetters();
    $('panel').innerHTML = html;
    $('buy-mult').classList.toggle('hidden', !(tab === 'helpers' || tab === 'thinkers'));
  }

  function render() {
    renderStats();
    renderPanel();
  }

  // ---------- saving ----------

  function save(force) {
    var now = Date.now();
    if (!force && now - lastSave < 5000) return;
    lastSave = now;
    Store.save(R.serialize(state));
  }

  function load() {
    var text = Store.load();
    var s = text ? R.deserialize(text) : null;
    if (!s) {
      state = R.newState();
      addLog('Arrived on the beach with a stick and a question.');
      setTimeout(function () {
        modal(STORY.INTRO.title, letterHtml(STORY.INTRO.text) +
          '<p class="muted">Click the beach to scoop and count sand. Hire helpers, think deep thoughts, and give names to bigger and bigger numbers.</p>',
          [{ label: 'Go down to the beach', primary: true, fn: function () { Audio.unlock(); } }]);
      }, 300);
      return;
    }
    state = s;
    var before = state.counted, beforeIns = state.insight, beforeSp = state.spheres;
    var away = R.catchUp(state, Date.now());
    if (away > 60) {
      var got = state.counted - before;
      var msg = '<p>You were away for ' + duration(away) + '. The helpers kept counting while you rested.</p>' +
        '<p>⏳ +' + fmt(got) + ' grains<br>💡 +' + fmt(state.insight - beforeIns) + ' insight</p>';
      if (state.spheres > beforeSp) msg += '<p>They even filled ' + (state.spheres - beforeSp) + ' new sphere' + (state.spheres - beforeSp > 1 ? 's' : '') + '. Letters are waiting.</p>';
      if (R.atCap(state)) msg += '<p class="muted">They stopped when they ran out of names for numbers.</p>';
      state.events = state.events.filter(function (e) { return e.type === 'finish'; });
      setTimeout(function () { modal('Welcome back', msg, [{ label: 'Back to counting', primary: true, fn: function () { Audio.unlock(); } }]); }, 300);
    }
  }

  // ---------- menu ----------

  function openMenu() {
    modal('Menu',
      '<p><strong>The real Sand Reckoner.</strong> Late in his life Archimedes wrote a short book to Gelon of Syracuse. ' +
      'People said the sand was numberless. He showed that even a universe the size Aristarchus imagined, packed with sand, ' +
      'holds fewer than 10' + sup(63) + ' grains, and invented the "orders" of numbers to say so. ' +
      'The poppy seed, the finger-breadth and the hundredfold steps of the spheres are his.</p>' +
      '<p class="muted">Edition ' + (state.edition + 1) + ' · ' + fmt(state.scoops) + ' scoops · ' + fmt(state.ponders) + ' thinks · ' +
      duration(state.playSeconds) + ' played. The game saves in this browser and keeps counting for up to 8 hours while you are away.</p>',
      [{ label: 'Close', primary: true }, { label: 'Start over', fn: confirmReset }]);
  }

  function confirmReset() {
    modal('Start over?', '<p>This wipes the whole beach, every edition included. There is no undo.</p>',
      [{ label: 'Keep my sand', primary: true }, { label: 'Wipe it', fn: function () {
        Store.clear();
        state = R.newState();
        addLog('Arrived on the beach with a stick and a question.');
        panelSig = '';
        render();
      } }]);
  }

  // ---------- input ----------

  function bind() {
    var canvas = $('scene');
    canvas.addEventListener('pointerdown', function (ev) {
      var p = Scene.toCanvas(ev);
      doScoop(p.x, p.y);
    });
    $('btn-scoop').onclick = function () { doScoop(); };
    $('find').onclick = takeFind;
    $('btn-ponder').onclick = doPonder;
    $('btn-cap-name').onclick = doNameOrder;
    $('btn-menu').onclick = openMenu;

    $('btn-sound').onclick = function () {
      prefs.sound = !prefs.sound;
      Audio.setEnabled(prefs.sound);
      if (prefs.sound) Audio.unlock();
      savePrefs();
      $('btn-sound').textContent = prefs.sound ? '🔊' : '🔇';
    };
    var modes = ['modern', 'greek', 'sci'];
    var modeName = { modern: 'modern', greek: 'Archimedes', sci: '10ⁿ' };
    $('btn-numbers').onclick = function () {
      prefs.numbers = modes[(modes.indexOf(prefs.numbers) + 1) % modes.length];
      savePrefs();
      $('btn-numbers').textContent = 'Numbers: ' + modeName[prefs.numbers];
      panelSig = '';
      render();
    };
    $('btn-numbers').textContent = 'Numbers: ' + modeName[prefs.numbers];
    $('btn-sound').textContent = prefs.sound ? '🔊' : '🔇';

    document.querySelectorAll('.tab').forEach(function (b) {
      b.onclick = function () {
        document.querySelectorAll('.tab').forEach(function (x) { x.classList.remove('active'); });
        b.classList.add('active');
        tab = b.getAttribute('data-tab');
        panelSig = '';
        render();
      };
    });
    document.querySelectorAll('.mult').forEach(function (b) {
      b.onclick = function () {
        document.querySelectorAll('.mult').forEach(function (x) { x.classList.remove('active'); });
        b.classList.add('active');
        buyMult = b.getAttribute('data-mult');
        panelSig = '';
        render();
      };
    });
    $('panel').addEventListener('click', function (ev) {
      var b = ev.target.closest('button');
      if (!b || b.disabled) return;
      if (b.dataset.buy) doBuy(b.dataset.buy);
      else if (b.dataset.disc) doDiscover(b.dataset.disc);
      else if (b.dataset.order) doNameOrder();
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.target.tagName === 'INPUT') return;
      if (ev.key === ' ' || ev.key === 'Enter') {
        if (!$('modal').classList.contains('hidden')) return;
        ev.preventDefault();
        doScoop();
      } else if (ev.key === 'p' || ev.key === 'P') doPonder();
    });
    window.addEventListener('beforeunload', function () { save(true); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) save(true); });
  }

  // ---------- main loop ----------

  var lastTick = performance.now();
  var momentClock = 0;
  function tick() {
    var now = performance.now();
    var dt = Math.min(1, (now - lastTick) / 1000);
    lastTick = now;
    R.advance(state, dt);
    handleEvents();
    momentClock += dt;
    if (momentClock > 40) { momentClock = 0; moment(); }
    // a find every minute or so; it washes away after 12 s
    if (findNow) { findLeft -= dt; if (findLeft <= 0) { findNow = null; $('find').classList.add('hidden'); } }
    else if (!state.finished && state.scoops > 5) { findTimer -= dt; if (findTimer <= 0) { findTimer = 50 + Math.random() * 50; spawnFind(); } }
    // a riddle every four minutes of play (from the first sphere on)
    if (state.spheres > 0 && !state.finished) { riddleClock += dt; if (riddleClock > 240 || (riddleQueued && $('modal').classList.contains('hidden'))) askRiddle(); }
    if (rhythm > 0 && performance.now() - lastScoop > 1500) rhythm = 0;
    render();
    save(false);
  }

  function start() {
    loadPrefs();
    Audio.setEnabled(prefs.sound);
    Scene.init($('scene'));
    load();
    bind();
    render();
    setTimeout(moment, 8000);
    setInterval(tick, 100);
  }

  // Exposed for testing in the browser console.
  window.SandGame = {
    get state() { return state; },
    set state(s) { state = s; panelSig = ''; render(); },
    askRiddle: function () { askRiddle(); },
    spawnFind: function () { spawnFind(); }
  };

  start();
})();
