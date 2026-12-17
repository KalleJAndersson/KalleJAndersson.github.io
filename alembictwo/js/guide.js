/* The Alembic Works 2: guided first minutes.
 *
 * A picture-first tour: a spotlight, a bouncing hand that points at the next
 * thing to tap, and a small card with big icons and a few words. Every step
 * waits for the player to actually do the thing, so it teaches by playing.
 * On phones it first points at the right bottom tab (Shelf / Cauldron / Lab
 * books), on any screen it first points at the right book tab (Grimoire,
 * Market, Workshop).
 *
 * ui.js reports what happens through AlchemyGuide.event(type, data) and gives
 * read access through window.__alchemy. Progress is kept in localStorage, so a
 * reload carries on where you were. "How to play" can replay it.
 */
(function () {
  'use strict';
  var KEY = 'alembicWorks2.guide.v1';
  var G = window.__alchemy;
  var A = window.Alchemy;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function load() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function store(v) { try { localStorage.setItem(KEY, v); } catch (e) { /* private mode */ } }

  // ---- the steps ---------------------------------------------------------

  var lastBrew = null;     // item id of the last good brew, for the "you made it" card
  function has(id) { return G.slots().indexOf(id) >= 0; }
  function sellable() {
    var b = document.querySelector('#tab-market [data-act="sell"]:not([disabled])');
    return b ? '#tab-market [data-act="sell"]:not([disabled])' : null;
  }

  var STEPS = [
    { id: 'gather', pane: 'shelf', target: '.gather[data-id="fire"]',
      pic: '👆 🔥', text: 'Tap to gather fire',
      done: function (e) { return e.type === 'gather'; } },

    { id: 'fill', pane: 'shelf',
      target: function () { return has('fire') ? '.tile[data-id="water"]' : '.tile[data-id="fire"]'; },
      pic: function () { return has('fire') ? '💧 ➜ ⚗️' : '🔥 ➜ ⚗️'; },
      text: function () { return has('fire') ? 'Now water in the pot' : 'Put fire in the pot'; },
      check: function () { return has('fire') && has('water'); } },

    { id: 'brew', pane: function () { return G.narrow() ? 'shelf' : 'lab'; },
      target: function () { return G.narrow() ? '[data-act="mini-brew"]' : '#btn-brew'; },
      pic: '🔥 + 💧 = ❓', text: 'Brew it!',
      done: function (e) { return e.type === 'brew' && e.data && e.data.result; },
      back: function () { return !(has('fire') && has('water')) ? 'fill' : null; } },

    { id: 'found', card: true,
      pic: function () { var it = A.ITEM[lastBrew || 'steam']; return '🔥 + 💧 = ' + it.icon; },
      text: function () { return '✨ You found ' + A.ITEM[lastBrew || 'steam'].name + '!'; },
      sub: 'Two things in the pot. Something new comes out.',
      button: 'Next ▶' },

    { id: 'riddles', pane: 'books', tab: 'grimoire', target: '#tab-grimoire .riddle',
      pic: '📖 ❓ ➜ ✨', text: 'Riddles are clues to new recipes',
      sub: 'Wrong guess? The pot turns to 💩 sludge. No big deal.',
      button: 'Got it ✓' },

    { id: 'sell', pane: 'books', tab: 'market', target: sellable,
      pic: '♨️ ➜ 💰', text: 'Sell for gold',
      done: function (e) { return e.type === 'sell'; },
      skipIf: function () { return G.state().gold >= 10; } },

    { id: 'save10', goal: 10,
      pic: '💰', text: 'Brew ♨️ and sell it again' },

    { id: 'brazier', pane: 'shelf', target: '[data-act="gatherer"][data-id="fire"]',
      pic: '🔥🔥 ⏱️', text: 'Buy a brazier: more fire by itself',
      done: function (e) { return e.type === 'gatherer'; },
      back: function () { return G.state().gold < A.gathererCost(G.state(), 'fire') ? 'save10' : null; } },

    { id: 'save40', goal: function () { return A.apprenticeCost(G.state()); },
      pic: '💰 ➜ 🧑‍🔬', text: 'Save up for a helper' },

    { id: 'hire', pane: 'books', tab: 'workshop', target: '[data-act="hire"]',
      pic: '🧑‍🔬', text: 'Hire a helper',
      done: function (e) { return e.type === 'hire'; },
      skipIf: function () { return A.idleApprentices(G.state()) > 0; },
      back: function () { return G.state().gold < A.apprenticeCost(G.state()) && !A.idleApprentices(G.state()) ? 'save40' : null; } },

    { id: 'assign', pane: 'books', tab: 'workshop', target: '[data-act="assign"]:not([disabled])',
      pic: '🧑‍🔬 ➜ ♨️', text: 'Give them a recipe',
      done: function (e) { return e.type === 'assign'; } },

    { id: 'end', card: true,
      pic: '🧑‍🔬⚗️ ➜ 💰💰',
      text: 'Now your lab brews by itself!',
      sub: '<span class="g-strip"><span>🔥💧🟫🌬️</span>➜<span>✨ new recipes</span>➜<span>🧑‍🔬 helpers</span>➜<span>🔴 Philosopher\'s Stone</span></span>',
      button: 'Play ▶' }
  ];
  var BY_ID = {};
  STEPS.forEach(function (st, i) { BY_ID[st.id] = i; });

  function val(v) { return typeof v === 'function' ? v() : v; }

  // ---- DOM ---------------------------------------------------------------

  var dim = document.createElement('div'); dim.className = 'g-dim hidden';
  var hand = document.createElement('div'); hand.className = 'g-hand hidden'; hand.setAttribute('aria-hidden', 'true');
  var bub = document.createElement('div'); bub.className = 'g-bubble hidden'; bub.setAttribute('role', 'status');
  document.body.appendChild(dim); document.body.appendChild(hand); document.body.appendChild(bub);

  var idx = -1;            // -1 = not running
  var lastTarget = null;   // element we scrolled to
  var bubHTML = '';

  function stepNow() { return idx >= 0 ? STEPS[idx] : null; }

  function go(i) {
    while (i < STEPS.length && STEPS[i].skipIf && STEPS[i].skipIf()) i++;
    if (i >= STEPS.length) { finish(); return; }
    idx = i; lastTarget = null;
    store(String(STEPS[i].id));
  }
  function next() { go(idx + 1); }
  function finish() { idx = -1; store('done'); hideAll(); }
  function hideAll() { dim.classList.add('hidden'); hand.classList.add('hidden'); bub.classList.add('hidden'); }

  bub.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.getAttribute('data-g') === 'next') next();
    if (b.getAttribute('data-g') === 'skip') finish();
  });

  // What the hand should point at right now: the right phone tab, then the
  // right book tab, then the step's own target.
  function route(st) {
    var pane = val(st.pane);
    if (pane && G.narrow() && G.pane() !== pane) {
      return { sel: '.ptab[data-pane="' + pane + '"]', pic: { shelf: '🌿', lab: '⚗️', books: '📖' }[pane] + ' 👆', text: 'Open this tab' };
    }
    if (st.tab && G.tab() !== st.tab) {
      return { sel: '.tab[data-tab="' + st.tab + '"]', pic: { grimoire: '📖', market: '💰', workshop: '🧑‍🔬' }[st.tab] + ' 👆', text: 'Open the ' + st.tab };
    }
    return { sel: val(st.target), pic: val(st.pic), text: val(st.text) };
  }

  function setBubble(html) { if (html !== bubHTML) { bub.innerHTML = html; bubHTML = html; } }
  function skipLink() { return '<button class="g-skip" data-g="skip">Skip guide ✕</button>'; }

  function place(st) {
    var modalOpen = !document.getElementById('modal').classList.contains('hidden');
    if (modalOpen || document.hidden) { hideAll(); return; }

    // centred picture card
    if (st.card) {
      dim.classList.remove('hidden'); dim.classList.add('full');
      hand.classList.add('hidden');
      bub.className = 'g-bubble g-card';
      setBubble('<div class="g-pic g-pic-big">' + val(st.pic) + '</div><div class="g-text">' + val(st.text) + '</div>' +
        (st.sub ? '<div class="g-sub">' + val(st.sub) + '</div>' : '') +
        '<button class="big g-next" data-g="next">' + st.button + '</button>');
      bub.style.left = ''; bub.style.top = '';
      return;
    }

    // gold goal: a small progress chip, no dimming, play freely
    if (st.goal) {
      dim.classList.add('hidden'); hand.classList.add('hidden');
      var goal = val(st.goal), gold = Math.floor(G.state().gold);
      var pct = Math.min(100, Math.round(gold / goal * 100));
      bub.className = 'g-bubble g-goal';
      setBubble('<div class="g-pic">' + val(st.pic) + ' <b>' + Math.min(gold, goal) + ' / ' + goal + ' g</b></div>' +
        '<div class="g-bar"><i style="width:' + pct + '%"></i></div>' +
        '<div class="g-text">' + val(st.text) + '</div>' +
        '<div class="g-sub">⚗️ Brew ➜ 💰 Market ➜ Sell</div>' + skipLink());
      var top = document.querySelector('.top').getBoundingClientRect().bottom;
      bub.style.top = Math.max(6, top + 6) + 'px';
      bub.style.left = '';
      return;
    }

    var r = route(st);
    var el = r.sel ? document.querySelector(r.sel) : null;
    if (!el || !el.getClientRects().length) {
      // target not on screen yet (e.g. nothing to sell this second): just the card
      dim.classList.add('hidden'); hand.classList.add('hidden');
      bub.className = 'g-bubble g-float';
      setBubble('<div class="g-pic">' + r.pic + '</div><div class="g-text">' + r.text + '</div>' +
        (st.button ? '<button class="big g-next" data-g="next">' + st.button + '</button>' : '') + skipLink());
      bub.style.left = ''; bub.style.top = '';
      return;
    }
    if (el !== lastTarget) {
      lastTarget = el;
      var rr = el.getBoundingClientRect();
      var bottomBar = G.narrow() ? 80 : 0;
      if (rr.top < 0 || rr.bottom > window.innerHeight - bottomBar) el.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
    }
    var b = el.getBoundingClientRect(), pad = 6;
    dim.classList.remove('hidden', 'full');
    dim.style.left = (b.left - pad) + 'px'; dim.style.top = (b.top - pad) + 'px';
    dim.style.width = (b.width + pad * 2) + 'px'; dim.style.height = (b.height + pad * 2) + 'px';

    var below = b.top + b.height / 2 < window.innerHeight * 0.55;
    var cx = Math.max(24, Math.min(window.innerWidth - 24, b.left + b.width / 2));
    hand.classList.remove('hidden');
    hand.textContent = below ? '👆' : '👇';
    hand.className = 'g-hand ' + (below ? 'up' : 'down');
    hand.style.left = (cx - 20) + 'px';
    hand.style.top = (below ? b.bottom + 2 : b.top - 46) + 'px';

    bub.className = 'g-bubble g-point';
    setBubble('<div class="g-pic">' + r.pic + '</div><div class="g-text">' + r.text + '</div>' +
      (st.sub && r.sel === val(st.target) ? '<div class="g-sub">' + st.sub + '</div>' : '') +
      (st.button && r.sel === val(st.target) ? '<button class="big g-next" data-g="next">' + st.button + '</button>' : '') +
      skipLink());
    var bw = bub.offsetWidth, bh = bub.offsetHeight;
    var left = Math.max(8, Math.min(window.innerWidth - bw - 8, cx - bw / 2));
    var top = below ? b.bottom + 50 : b.top - 50 - bh;
    top = Math.max(8, Math.min(window.innerHeight - bh - 8, top));
    bub.style.left = left + 'px'; bub.style.top = top + 'px';
  }

  function check() {
    var st = stepNow();
    if (!st) return;
    if (st.back) { var to = st.back(); if (to != null) { go(BY_ID[to]); return; } }
    if (st.check && st.check()) { next(); return; }
    if (st.goal && G.state().gold >= val(st.goal)) { next(); return; }
  }

  function frame() {
    var st = stepNow();
    if (st) { check(); st = stepNow(); if (st) place(st); }
    requestAnimationFrame(frame);
  }

  // ---- API used by ui.js -------------------------------------------------

  window.AlchemyGuide = {
    event: function (type, data) {
      if (type === 'brew' && data && data.result) lastBrew = data.result;
      var st = stepNow();
      if (st && st.done && st.done({ type: type, data: data })) next();
    },
    start: function () { lastBrew = null; go(0); },
    restart: function () { store(''); lastBrew = null; go(0); },
    running: function () { return idx >= 0; },
    // a new player gets the tour; someone who already played does not
    auto: function () {
      var saved = load();
      if (saved === 'done') return;
      if (saved && BY_ID[saved] != null) { go(BY_ID[saved]); return; }
      if (A.discoveredCount(G.state()) === 0) go(0);
    }
  };

  window.AlchemyGuide.auto();
  requestAnimationFrame(frame);
})();
