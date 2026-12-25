/* The Alembic Works 2: browser UI. Rules live in rules.js. */
(function () {
  'use strict';
  var A = window.Alchemy;
  var store = window.AlchemyStorage;
  var $ = function (id) { return document.getElementById(id); };

  var s = A.deserialize(store.load());
  var slots = [];
  var lastTries = [];
  var tab = 'grimoire';
  var earnedLog = [];
  var pot = new window.Cauldron($('cauldron'));

  // ---- helpers ---------------------------------------------------------

  function fmt(n) {
    n = Math.floor(n);
    if (n < 1e4) return String(n);
    var u = ['', 'k', 'M', 'B', 'T'], i = 0;
    var x = n;
    while (x >= 1000 && i < u.length - 1) { x /= 1000; i++; }
    return (x < 100 ? x.toFixed(1) : Math.round(x)) + u[i];
  }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function chip(id) { var it = A.ITEM[id]; return '<span class="chip" style="--c:' + it.color + '">' + it.icon + ' ' + esc(it.name) + '</span>'; }
  function setHTML(el, html) { if (el._html !== html) { el.innerHTML = html; el._html = html; } }
  function save() { s.lastSeen = Date.now(); store.save(A.serialize(s)); }

  var toastTimer = null;
  function toast(text) {
    var t = $('toast');
    t.textContent = text;
    t.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.add('hidden'); }, 2200);
  }
  var modalDone = null;
  function modal(html, ok, onOk) {
    $('modal').classList.remove('intro');
    $('modal-body').innerHTML = html;
    $('modal-ok').textContent = ok || 'Back to the lab';
    modalDone = onOk || null;
    $('modal').classList.remove('hidden');
  }
  function closeModal() {
    $('modal').classList.add('hidden');
    var f = modalDone; modalDone = null;
    if (f) f();
  }
  function emit(type, data) { if (window.AlchemyGuide) window.AlchemyGuide.event(type, data); }

  // ---- cauldron --------------------------------------------------------

  function addToPot(id) {
    if (slots.length >= A.slots(s)) slots.shift();
    slots.push(id);
    renderSlots();
  }
  function clearPot() { slots = []; renderSlots(); }

  function renderSlots() {
    var n = A.slots(s), html = '';
    for (var i = 0; i < n; i++) {
      var id = slots[i];
      html += id
        ? '<button class="slot full" data-act="unslot" data-i="' + i + '" style="--c:' + A.ITEM[id].color + '" title="Take out">' +
          '<span class="slot-icon">' + A.ITEM[id].icon + '</span><span>' + esc(A.ITEM[id].name) + '</span></button>'
        : '<div class="slot empty">' + (i === 2 ? '3rd slot' : 'empty') + '</div>';
      if (i < n - 1) html += '<div class="plus">+</div>';
    }
    setHTML($('slots'), html);
    renderMiniPot(n);
    pot.setColors(slots.map(function (id) { return A.ITEM[id].color; }));
    var w = $('warning');
    if (s.upgrades.lens && A.alreadyFailed(s, slots)) {
      w.textContent = '🔎 Your lens remembers: this mix has already failed once.';
      w.classList.remove('hidden');
    } else if (slots.length >= 2 && A.recipeFor(slots) && s.known[A.recipeFor(slots)]) {
      w.textContent = 'Known recipe: makes ' + A.ITEM[A.recipeFor(slots)].name + '.';
      w.classList.remove('hidden');
    } else {
      w.classList.add('hidden');
    }
  }

  function doBrew() {
    var res = A.brew(s, slots);
    var msg = $('message');
    if (!res.ok) {
      msg.className = 'message bad';
      msg.textContent = {
        empty: 'Put at least two ingredients in first.',
        stock: 'You don\'t have enough of those. Gather or brew some more.',
        slots: 'The cauldron only has two slots. A triple alembic would help.',
        unknown: 'You don\'t know that ingredient yet.'
      }[res.reason] || 'Nothing happens.';
      return;
    }
    emit('brew', res);
    var mixLabel = slots.map(function (id) { return A.ITEM[id].icon; }).join(' + ');
    if (res.result) {
      var it = A.ITEM[res.result];
      pot.puff(it.color, res.discovered);
      if (res.discovered) {
        msg.className = 'message good';
        msg.innerHTML = '✨ Discovery! ' + chip(res.result) + ' is now in your grimoire, and an apprentice can learn it.';
        lastTries.unshift({ text: mixLabel + ' = ' + it.icon, good: true });
        if (res.result === 'stone_ph') setTimeout(showWin, 900);
        else toast('New recipe: ' + it.name);
      } else {
        msg.className = 'message';
        msg.innerHTML = 'You brewed one ' + chip(res.result) + '.';
      }
    } else {
      pot.fizzle();
      msg.className = 'message bad';
      msg.textContent = res.repeat
        ? 'The cauldron sputters. You already knew this one fails.'
        : 'The cauldron sputters and the mix turns to sludge. Not a recipe.';
      lastTries.unshift({ text: mixLabel + ' = 💩', good: false });
    }
    lastTries = lastTries.slice(0, 8);
    // keep the same mix in the pot so a known recipe can be brewed again fast,
    // but drop anything you ran out of
    slots = slots.filter(function (id) { return s.stock[id] >= 1; });
    renderSlots();
    render();
    save();
  }

  function showWin() {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    modal('<h2>🔴 The Great Work is done</h2>' +
      '<p>Mercury, sulfur and salt fuse into a deep red stone that is warm to the touch. ' +
      'Every alchemist before you chased this. You found it in ' + Math.round(s.wonAt / 60) + ' minutes of lab time, ' +
      'after ' + s.fails + ' failed brew' + (s.fails === 1 ? '' : 's') + '.</p>' +
      '<p>The lab keeps running. Teach an apprentice the Stone and see how rich you can get.</p>');
  }

  // ---- panels ----------------------------------------------------------

  function renderElements() {
    var html = '';
    A.BASE.forEach(function (b, i) {
      var it = A.ITEM[b], g = A.GATHERERS[b];
      html += '<div class="element" style="--c:' + it.color + '">' +
        '<button class="gather" data-act="gather" data-id="' + b + '" title="Gather ' + it.name + ' (' + (i + 1) + ')">' +
          '<span class="big-icon">' + it.icon + '</span><b>' + fmt(s.stock[b]) + '</b><small>' + it.name + '</small></button>' +
        '<div class="el-info"><small>' + g.icon + ' ' + s.gatherers[b] + ' ' + (s.gatherers[b] === 1 ? g.name : g.many || g.name + 's').toLowerCase() +
          ' · ' + A.gatherRate(s, b).toFixed(1) + '/s</small>' +
        '<button class="small buy" data-act="gatherer" data-id="' + b + '"' + (s.gold < A.gathererCost(s, b) ? ' disabled' : '') + '>+1 ' +
          g.name + ' ' + fmt(A.gathererCost(s, b)) + ' g</button></div></div>';
    });
    setHTML($('elements'), html);
  }

  function renderShelf() {
    var html = '';
    A.ITEMS.forEach(function (it) {
      if (!s.known[it.id]) return;
      var n = Math.floor(s.stock[it.id]);
      html += '<button class="tile' + (n < 1 ? ' out' : '') + '" data-act="slot" data-id="' + it.id + '" style="--c:' + it.color + '" title="' + esc(it.name) + ' (worth ' + fmt(A.value(s, it.id)) + ' g)">' +
        '<span class="tile-icon">' + it.icon + '</span><span class="tile-name">' + esc(it.name) + '</span><span class="tile-n">' + fmt(n) + '</span></button>';
    });
    setHTML($('shelf'), html);
  }

  function renderGrimoire() {
    var reach = A.reachable(s);
    var html = '<p class="hint">Riddles for recipes you have every ingredient for. A wrong guess still uses up the ingredients.</p>';
    if (!reach.length) html += '<p class="muted">No riddles right now.' + (!s.upgrades.alembic && A.discoveredCount(s) >= 28 ? ' The last pages mention a third slot… see Upgrades.' : '') + '</p>';
    reach.forEach(function (r) {
      var hinted = A.hintedIngredients(s, r.id);
      var canHint = hinted.length < r.from.length - 1;
      html += '<div class="riddle"><div class="riddle-text">“' + esc(r.riddle) + '”</div>' +
        '<div class="riddle-foot"><span class="muted">' + r.from.length + ' ingredients' +
        (hinted.length ? ' · one is ' + hinted.map(chip).join(', ') : '') + '</span>' +
        (canHint ? '<button class="small" data-act="hint" data-id="' + r.id + '"' + (s.gold < A.hintCost(s, r.id) ? ' disabled' : '') + '>Hint ' + fmt(A.hintCost(s, r.id)) + ' g</button>' : '') +
        '</div></div>';
    });
    var hidden = A.RECIPES.length - A.discoveredCount(s) - reach.length;
    if (hidden > 0) html += '<p class="muted">' + hidden + ' more page' + (hidden === 1 ? ' is' : 's are') + ' still blank. Discover more ingredients to read them.</p>';
    var known = A.RECIPES.filter(function (r) { return s.known[r.id]; });
    if (known.length) {
      html += '<h3>Known recipes</h3><div class="known">';
      known.forEach(function (r) {
        html += '<div class="known-row">' + r.from.map(function (f) { return A.ITEM[f].icon; }).join(' + ') + ' = ' + chip(r.id) + '</div>';
      });
      html += '</div>';
    }
    setHTML($('tab-grimoire'), html);
  }

  function renderWorkshop() {
    var idle = A.idleApprentices(s);
    var html = '<div class="row-between"><div><b>' + s.hired + '</b> apprentice' + (s.hired === 1 ? '' : 's') + ', <b>' + idle + '</b> idle' +
      '<div class="muted small-text">Each brews one batch every ' + A.brewSeconds(s).toFixed(1) + ' s, using ingredients from your shelf.</div></div>' +
      '<button data-act="hire"' + (s.gold < A.apprenticeCost(s) ? ' disabled' : '') + '>Hire ' + fmt(A.apprenticeCost(s)) + ' g</button></div>';
    var known = A.RECIPES.filter(function (r) { return s.known[r.id] && (!r.triple || s.upgrades.alembic); });
    if (!known.length) html += '<p class="muted">Discover a recipe first, then put apprentices on it.</p>';
    html += '<div class="list">';
    known.slice().reverse().forEach(function (r) {
      var n = s.apprentices[r.id] || 0;
      html += '<div class="wrow' + (n && s.stalled[r.id] ? ' stalled' : '') + '">' +
        '<div class="wname">' + chip(r.id) + '<small class="muted">' + r.from.map(function (f) { return A.ITEM[f].icon; }).join(' + ') +
        ' · ' + fmt(A.value(s, r.id)) + ' g' + (n && s.stalled[r.id] ? ' · <span class="bad-text">waiting for ingredients</span>' : '') + '</small></div>' +
        '<div class="stepper"><button class="small" data-act="unassign" data-id="' + r.id + '"' + (n ? '' : ' disabled') + '>−</button>' +
        '<b>' + n + '</b><button class="small" data-act="assign" data-id="' + r.id + '"' + (idle ? '' : ' disabled') + '>+</button></div></div>';
    });
    html += '</div>';
    setHTML($('tab-workshop'), html);
  }

  function renderMarket() {
    var html = '<p class="hint">Sell by hand, or tick Auto to sell everything of that kind as soon as it is made. ' +
      'Don\'t auto-sell what your apprentices need for the next step.</p><div class="list">';
    A.ITEMS.slice().reverse().forEach(function (it) {
      if (!s.known[it.id]) return;
      var n = Math.floor(s.stock[it.id]);
      html += '<div class="mrow"><div class="wname">' + chip(it.id) + '<small class="muted">' + fmt(A.value(s, it.id)) + ' g each · you have ' + fmt(n) + '</small></div>' +
        '<button class="small" data-act="sell" data-id="' + it.id + '"' + (n ? '' : ' disabled') + '>Sell all</button>' +
        '<label class="auto"><input type="checkbox" data-act="auto" data-id="' + it.id + '"' + (s.autoSell[it.id] ? ' checked' : '') + '> Auto</label></div>';
    });
    html += '</div>';
    setHTML($('tab-market'), html);
  }

  function renderUpgrades() {
    var html = '<div class="list">';
    A.UPGRADES.forEach(function (u) {
      var lvl = s.upgrades[u.id] || 0, maxed = A.upgradeMaxed(s, u.id), cost = A.upgradeCost(s, u.id);
      html += '<div class="urow' + (u.id === 'alembic' ? ' special' : '') + '"><div class="wname"><b>' + u.icon + ' ' + esc(u.name) + '</b>' +
        (u.max > 1 ? ' <small class="muted">' + lvl + '/' + u.max + '</small>' : '') +
        '<small class="muted">' + esc(u.text) + '</small></div>' +
        (maxed ? '<span class="muted">✓ Owned</span>'
          : '<button class="small" data-act="upgrade" data-id="' + u.id + '"' + (s.gold < cost ? ' disabled' : '') + '>' + fmt(cost) + ' g</button>') + '</div>';
    });
    html += '</div>';
    setHTML($('tab-upgrades'), html);
  }

  function renderTop() {
    $('gold').textContent = fmt(s.gold) + ' g';
    $('found').textContent = A.discoveredCount(s);
    $('total').textContent = A.RECIPES.length;
    var now = s.time, old = earnedLog.length ? earnedLog[0] : null;
    var rate = old && now - old.t > 0.5 ? (s.earned - old.e) / (now - old.t) : 0;
    $('income').textContent = fmt(rate) + ' g / s';
    var html = lastTries.map(function (t) { return '<span class="try' + (t.good ? ' good' : '') + '">' + t.text + '</span>'; }).join('');
    setHTML($('tries'), html);
  }

  function render() {
    renderTop();
    renderElements();
    renderShelf();
    if (tab === 'grimoire') renderGrimoire();
    if (tab === 'workshop') renderWorkshop();
    if (tab === 'market') renderMarket();
    if (tab === 'upgrades') renderUpgrades();
  }

  // ---- phone tabs: one section at a time on narrow screens ----------

  var narrow = window.matchMedia('(max-width: 1000px)');
  function showPane(p) {
    document.body.setAttribute('data-pane', p);
    Array.prototype.forEach.call(document.querySelectorAll('.ptab'), function (b) {
      b.classList.toggle('active', b.getAttribute('data-pane') === p);
    });
    if (narrow.matches) window.scrollTo(0, 0);
    emit('pane', p);
  }
  function renderMiniPot(n) {
    var icons = '';
    for (var i = 0; i < n; i++) icons += '<span class="mini-slot">' + (slots[i] ? A.ITEM[slots[i]].icon : '') + '</span>';
    setHTML($('mini-pot'), '<span class="mini-label">Pot</span>' + icons +
      '<button class="small" data-act="mini-brew"' + (slots.length < 2 ? ' disabled' : '') + '>🔥 Brew</button>' +
      '<button class="small ghost" data-act="mini-clear"' + (slots.length ? '' : ' disabled') + '>Empty</button>');
    $('pot-badge').textContent = slots.length ? slots.length + '/' + n : '';
  }

  // ---- input -----------------------------------------------------------

  function act(el) {
    var a = el.getAttribute('data-act'), id = el.getAttribute('data-id');
    if (el.disabled) return;
    switch (a) {
      case 'gather': A.gather(s, id); break;
      case 'gatherer': A.buyGatherer(s, id); break;
      case 'slot':
        if (s.stock[id] < 1) { toast('You are out of ' + A.ITEM[id].name + '.'); return; }
        addToPot(id); break;
      case 'mini-brew': showPane('lab'); doBrew(); break;
      case 'mini-clear': clearPot(); break;
      case 'unslot': slots.splice(+el.getAttribute('data-i'), 1); renderSlots(); break;
      case 'hint': if (A.buyHint(s, id)) toast('The margins reveal an ingredient.'); break;
      case 'hire': A.hireApprentice(s); break;
      case 'assign': A.assign(s, id, 1); break;
      case 'unassign': A.assign(s, id, -1); break;
      case 'sell': A.sell(s, id); break;
      case 'upgrade':
        if (A.buyUpgrade(s, id)) {
          toast(A.UPGRADE[id].name + '!');
          if (id === 'alembic') { renderSlots(); toast('A third slot! The grimoire has new pages.'); }
          if (id === 'lens') renderSlots();
        }
        break;
      default: return;
    }
    emit(a, id);
    render();
  }

  // Panels re-render several times a second, so act on pointerdown (before the
  // button can be replaced) and on keyboard "clicks" (detail === 0).
  document.addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return;
    var el = e.target.closest('button[data-act]');
    if (el) { e.preventDefault(); act(el); }
  });
  document.addEventListener('click', function (e) {
    if (e.detail !== 0) return;
    var el = e.target.closest('button[data-act]');
    if (el) act(el);
  });
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (el.getAttribute('data-act') === 'auto') { A.setAutoSell(s, el.getAttribute('data-id'), el.checked); render(); }
  });

  Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (b) {
    b.addEventListener('click', function () {
      tab = b.getAttribute('data-tab');
      Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (x) { x.classList.toggle('active', x === b); });
      ['grimoire', 'workshop', 'market', 'upgrades'].forEach(function (t) { $('tab-' + t).classList.toggle('hidden', t !== tab); });
      render();
      emit('tab', tab);
    });
  });

  Array.prototype.forEach.call(document.querySelectorAll('.ptab'), function (b) {
    b.addEventListener('click', function () { showPane(b.getAttribute('data-pane')); });
  });
  showPane('shelf');

  $('btn-brew').addEventListener('click', doBrew);
  $('btn-clear').addEventListener('click', clearPot);
  $('modal-ok').addEventListener('click', closeModal);
  $('btn-help').addEventListener('click', showHelp);
  $('btn-reset').addEventListener('click', function () {
    if (!window.confirm('Start over? Your lab, gold and grimoire will be wiped.')) return;
    store.clear();
    s = A.newState(); slots = []; lastTries = []; earnedLog = [];
    renderSlots(); render();
    showWelcome();
  });

  document.addEventListener('keydown', function (e) {
    if (e.target.tagName === 'INPUT') return;
    if (!$('modal').classList.contains('hidden')) {
      if (e.key === 'Enter' || e.key === 'Escape') closeModal();
      return;
    }
    if (e.key === 'Enter') { e.preventDefault(); doBrew(); }
    else if (e.key === 'Escape' || e.key === 'Backspace') { e.preventDefault(); clearPot(); }
    else if (e.key >= '1' && e.key <= '4') { A.gather(s, A.BASE[+e.key - 1]); emit('gather'); render(); }
  });

  // The whole game as a strip of pictures: what a new player sees first.
  var STRIP = '<div class="pic-strip" data-qs-keep>' +
    '<div class="pic-step"><span class="pic">🔥💧</span><b>Gather</b></div><i>➜</i>' +
    '<div class="pic-step"><span class="pic">⚗️</span><b>Mix two</b></div><i>➜</i>' +
    '<div class="pic-step"><span class="pic">✨</span><b>New recipe</b></div><i>➜</i>' +
    '<div class="pic-step"><span class="pic">🧑‍🔬</span><b>Helpers brew</b></div><i>➜</i>' +
    '<div class="pic-step goal"><span class="pic">🔴</span><b>The Stone</b></div></div>';

  function startGuide() { if (window.AlchemyGuide) window.AlchemyGuide.start(); }

  function showWelcome() {
    modal('<h2>⚗️ The Alembic Works 2</h2>' + STRIP +
      '<div class="pic-line" data-qs-keep>👆 Just follow the hand.</div>', '▶ Start brewing', startGuide);
    $('modal').classList.add('intro');  // the picture title (css/look.css, js/art.js)
  }

  function showHelp() {
    modal('<h2>⚗️ How to play</h2>' + STRIP +
      '<div class="pic-rows" data-qs-keep>' +
      '<div><span>🔥 + 💧 = ♨️</span>Two in the pot, brew. Right mix = new recipe.</div>' +
      '<div><span>🔥 + 🔥 = 💩</span>Wrong mix = sludge. The ingredients are gone.</div>' +
      '<div><span>📖 ❓</span>Riddles in the grimoire are clues.</div>' +
      '<div><span>🧑‍🔬 ➜ 💰</span>Hire helpers, put them on recipes, sell in the market.</div>' +
      '<div><span>🧪🧪🧪</span>The Stone needs 3 ingredients: buy the triple alembic.</div>' +
      '</div>' +
      '<button class="g-replay" data-qs-keep id="btn-replay">👆 Show me again (guided start)</button>' +
      '<p class="muted">Keys: 1-4 gather, Enter brew, Esc empty the pot. The lab keeps working for up to 8 hours while the game is closed.</p>');
    $('btn-replay').addEventListener('click', function () {
      modalDone = null; $('modal').classList.add('hidden');
      if (window.AlchemyGuide) window.AlchemyGuide.restart();
    });
  }

  // ---- loop ------------------------------------------------------------

  function offline() {
    if (!s.lastSeen) return;
    var away = (Date.now() - s.lastSeen) / 1000;
    if (away < 30) return;
    var r = A.catchUp(s, away);
    if (r.earned >= 1) {
      modal('<h2>Welcome back</h2><p>Your lab worked for ' + Math.round(r.seconds / 60) + ' minutes while you were away and earned <b>' + fmt(r.earned) + ' g</b>.</p>');
    }
  }

  var last = performance.now(), sinceRender = 0, sinceSave = 0;
  function frame(now) {
    var dt = Math.min(0.25, (now - last) / 1000);
    last = now;
    A.tick(s, dt);
    pot.step(dt); pot.draw();
    sinceRender += dt; sinceSave += dt;
    if (sinceRender > 0.2) {
      sinceRender = 0;
      earnedLog.push({ t: s.time, e: s.earned });
      while (earnedLog.length && s.time - earnedLog[0].t > 10) earnedLog.shift();
      render();
    }
    if (sinceSave > 5) { sinceSave = 0; save(); }
    requestAnimationFrame(frame);
  }

  window.addEventListener('beforeunload', save);
  document.addEventListener('visibilitychange', function () { if (document.hidden) save(); });

  var fresh = !s.lastSeen;
  offline();
  renderSlots();
  render();
  if (fresh) showWelcome();   // guide.js picks up a tour in progress by itself
  requestAnimationFrame(frame);

  // for testing in the console
  // also read by guide.js
  window.__alchemy = {
    state: function () { return s; },
    slots: function () { return slots.slice(); },
    pane: function () { return document.body.getAttribute('data-pane'); },
    tab: function () { return tab; },
    narrow: function () { return narrow.matches; }
  };
})();
