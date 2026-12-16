/*
 * The Wind Trade: page and input code.
 */
(function () {
  'use strict';

  var R = window.WindTrade;
  var STORY = window.WindStory;
  var Store = window.WindStorage;
  var Audio = window.WindAudio;
  var Scene = window.WindScene;

  var LOG_LIMIT = 80;
  var STAKES = [0, 0.1, 0.25, 0.5, 1];

  var state;
  var tab = 'college';
  var buyMult = '1';
  var sig = {};
  var lastSave = 0, lastShop = 0, chatterAt = 0;
  var $ = function (id) { return document.getElementById(id); };

  // ---------- numbers ----------

  var NAMES = ['', 'thousand', 'million', 'billion', 'trillion', 'quadrillion', 'quintillion', 'sextillion', 'septillion', 'octillion', 'nonillion', 'decillion'];

  function fmt(n) {
    if (!isFinite(n)) return '∞';
    if (n < 0) return '-' + fmt(-n);
    if (n < 10 && n % 1 !== 0) return n.toFixed(1);
    if (n < 1e6) return Math.floor(n).toLocaleString('en-US');
    var tier = Math.floor(Math.log10(n) / 3);
    if (tier >= NAMES.length) return n.toExponential(2);
    var scaled = n / Math.pow(10, tier * 3);
    return scaled.toFixed(scaled < 10 ? 2 : scaled < 100 ? 1 : 0) + ' ' + NAMES[tier];
  }
  function money(n) { return 'ƒ' + fmt(n); }
  function pct(x) { return (x * 100).toFixed(x < 0.1 ? 1 : 0) + '%'; }

  // ---------- log, toasts, bubble ----------

  function addLog(text) {
    state.log = state.log || [];
    state.log.unshift(text);
    if (state.log.length > LOG_LIMIT) state.log.length = LOG_LIMIT;
    renderLog();
  }

  function renderLog() {
    var ol = $('log');
    ol.innerHTML = '';
    (state.log || []).forEach(function (t) { var li = document.createElement('li'); li.textContent = t; ol.appendChild(li); });
  }

  function toast(text) {
    var d = document.createElement('div');
    d.className = 'toast'; d.textContent = text;
    $('toasts').appendChild(d);
    setTimeout(function () { d.classList.add('out'); }, 2600);
    setTimeout(function () { d.remove(); }, 3200);
  }

  var bubbleTimer = 0;
  function say(text) {
    var b = $('bubble');
    b.textContent = text;
    b.classList.remove('hidden');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(function () { b.classList.add('hidden'); }, 5200);
  }

  function chatter() {
    var lvl = Math.min(4, Math.floor(Math.min(1, state.mania) / 0.2));
    var lines = STORY.chatter[lvl];
    say('🍺 ' + lines[Math.floor(Math.random() * lines.length)]);
  }

  // ---------- modal ----------

  function modal(title, html, buttons) {
    $('modal-title').textContent = title;
    $('modal-body').innerHTML = html;
    var box = $('modal-buttons');
    box.innerHTML = '';
    buttons.forEach(function (b) {
      var el = document.createElement('button');
      el.textContent = b.text;
      el.className = b.primary ? 'big' : 'small';
      el.onclick = function () { closeModal(); if (b.fn) b.fn(); };
      box.appendChild(el);
    });
    $('modal').classList.remove('hidden');
  }
  function closeModal() { $('modal').classList.add('hidden'); }
  function paras(list) { return list.map(function (p) { return '<p>' + p + '</p>'; }).join(''); }

  function showIntro() {
    modal('The Wind Trade', paras(STORY.intro) + '<p class="small-print">Pretend guilders only. There is no real money in this game.</p>',
      [{ text: 'Take a seat', primary: true, fn: function () { Audio.unlock(); Audio.bell(); } }]);
  }

  function showSeasonOver() {
    var crash = state.over === 'crash';
    var html = paras(crash ? STORY.crash : STORY.retire);
    html += '<div class="summary">';
    html += '<div>Best this season <b>' + money(state.seasonPeak) + '</b></div>';
    html += '<div>Left with <b>' + money(R.worth(state)) + '</b></div>';
    html += '<div>Heirloom bulbs <b>+' + state.overHeirlooms + '</b>' + (crash ? ' <span class="muted">(half rotted in the cellar)</span>' : '') + '</div>';
    html += '</div>';
    html += '<p>Plant them in the <b>Hortus</b> for help next season. The town forgets, and a new fever begins.</p>';
    modal(crash ? 'The bubble has burst' : 'You retired in time', html, [
      { text: 'Visit the Hortus', fn: function () { setTab('hortus'); } },
      { text: 'Begin season ' + (state.season + 1), primary: true, fn: newSeason }
    ]);
  }

  function showWin() {
    Audio.fanfare();
    modal(STORY.winTitle, paras(STORY.ending) +
      '<div class="summary"><div>Seasons <b>' + state.season + '</b></div><div>Crashes survived <b>' + state.crashes + '</b></div><div>Time played <b>' + Math.round(state.time / 60) + ' min</b></div></div>' +
      '<p>You can keep playing as long as you like.</p>',
      [{ text: 'Back to the garden', primary: true }]);
  }

  function newSeason() {
    R.nextSeason(state);
    addLog('Season ' + state.season + ' begins. A new winter, a new fever.');
    sig = {};
    save();
    renderAll();
  }

  // ---------- tabs ----------

  function setTab(t) {
    tab = t;
    document.querySelectorAll('.tab').forEach(function (b) { b.classList.toggle('active', b.dataset.tab === t); });
    ['college', 'garden', 'shop', 'hortus', 'log'].forEach(function (p) { $('panel-' + p).classList.toggle('hidden', p !== t); });
    sig = {};
    renderShops(true);
  }

  // ---------- rendering ----------

  function renderStats() {
    $('season').textContent = 'Season ' + state.season;
    $('v-purse').textContent = money(state.purse);
    $('v-bank').textContent = state.upgrades.bank ? money(state.bank) : '–';
    $('v-rate').textContent = money(R.gardenRate(state)) + '/s';
    $('v-fever').textContent = state.over === 'crash' ? 'Broken' : R.feverWord(state.mania);
    $('bar-fever').style.width = Math.min(100, state.mania * 100) + '%';
    var odds = R.crashChance(state);
    var c = $('v-crash');
    if (state.upgrades.whisper && !state.over) {
      c.textContent = odds > 0 ? '💥 ' + pct(odds) + ' chance it breaks at the next bell' : 'The market feels solid';
      c.classList.toggle('danger', odds > 0.04);
    } else if (!state.over && state.mania > 0.5) {
      c.textContent = 'People are nervous…';
    } else c.textContent = '';
    $('bar-bell').style.width = (state.over ? 0 : (1 - state.bellTimer / R.BELL_SECONDS) * 100) + '%';
    $('bell-info').textContent = state.over ? 'Market closed' : '🔔 bell in ' + Math.ceil(state.bellTimer) + ' s';
    $('btn-tap').textContent = '🌷 Sell a bloom  +' + money(R.tapValue(state));
    $('btn-tap').disabled = !!state.over;
    var manual = !state.upgrades.broker && !state.over && state.open.length === 0 && state.orders.slice(0, R.seats(state)).some(function (o) { return o.stake > 0; });
    $('btn-place').classList.toggle('hidden', !manual);
    var h = R.heirloomsFor(R.worth(state));
    var rb = $('btn-retire');
    rb.classList.toggle('hidden', !!state.over || h <= 0);
    rb.textContent = '🏡 Retire  +' + h + ' 🧅';
    $('v-heir').textContent = state.heirlooms + (state.heirloomsTotal ? '  (garden +' + Math.round(state.heirloomsTotal * 10) + '%)' : '');
    $('bank-box').classList.toggle('hidden', !state.upgrades.bank);
    var vane = $('vane');
    if (state.hint && !state.over) {
      vane.classList.remove('hidden');
      vane.innerHTML = '🐓 The weathervane says <b>' + R.byId(R.VARIETIES, state.hint.variety).name + '</b> will <b>' + state.hint.dir + '</b> at the next bell.';
    } else vane.classList.add('hidden');
    $('shop-dot').classList.toggle('hidden', !R.UPGRADES.some(function (u) { return R.canBuyUpgrade(state, u.id); }));
    $('hortus-dot').classList.toggle('hidden', !R.PERKS.some(function (p) { return R.canBuyPerk(state, p.id); }));
  }

  function renderLegend() {
    var html = '';
    R.VARIETIES.forEach(function (v) {
      var p = state.prices[v.id], h = state.history[v.id], prev = h.length > 1 ? h[h.length - 2] : p;
      var ch = p / prev - 1;
      html += '<span class="chip" title="' + v.text + '"><i style="background:' + v.color + '"></i>' + v.name +
        ' <b>' + money(p) + '</b> <span class="' + (ch >= 0 ? 'up' : 'down') + '">' + (ch >= 0 ? '▲' : '▼') + pct(Math.abs(ch)) + '</span></span>';
    });
    $('legend').innerHTML = html;
  }

  function renderOrders(force) {
    var n = R.seats(state);
    var levs = R.leverageChoices(state);
    var s = JSON.stringify([n, levs, state.orders.slice(0, n), state.open.length, state.lastResults, state.over]);
    if (!force && s === sig.orders) return;
    sig.orders = s;
    var html = '';
    for (var i = 0; i < n; i++) {
      var o = state.orders[i];
      html += '<div class="order" data-seat="' + i + '">';
      html += '<div class="order-head"><b>Seat ' + (i + 1) + '</b>';
      var open = state.open.filter(function (w) { return w.seat === i; })[0];
      if (open) html += '<span class="muted">' + money(open.stake) + ' on ' + R.byId(R.VARIETIES, open.variety).name + ' to ' + open.dir + (open.lev > 1 ? ' ×' + open.lev : '') + '</span>';
      html += '</div>';
      html += '<div class="row chips">';
      R.VARIETIES.forEach(function (v) {
        html += '<button class="chipbtn' + (o.variety === v.id ? ' on' : '') + '" data-k="variety" data-v="' + v.id + '" title="' + v.text + '"><i style="background:' + v.color + '"></i>' + v.name.split(' ')[0] + '</button>';
      });
      html += '</div><div class="row chips">';
      html += '<button class="chipbtn rise' + (o.dir === 'rise' ? ' on' : '') + '" data-k="dir" data-v="rise">▲ Rise</button>';
      html += '<button class="chipbtn fall' + (o.dir === 'fall' ? ' on' : '') + '" data-k="dir" data-v="fall">▼ Fall</button>';
      html += '<span class="sep"></span>';
      levs.forEach(function (l) { html += '<button class="chipbtn' + (o.lev === l ? ' on' : '') + '" data-k="lev" data-v="' + l + '">' + l + '×</button>'; });
      html += '</div><div class="row chips"><span class="muted">Stake</span>';
      STAKES.forEach(function (st) { html += '<button class="chipbtn' + (Math.abs(o.stake - st) < 1e-9 ? ' on' : '') + '" data-k="stake" data-v="' + st + '">' + (st ? pct(st) : 'Off') + '</button>'; });
      html += '</div>';
      var last = state.lastResults.filter(function (r) { return r.seat === i; })[0];
      if (last) {
        var gain = last.back - last.stake;
        html += '<div class="last ' + (gain >= 0 ? 'up' : 'down') + '">Last bell: ' + (gain >= 0 ? '+' : '−') + money(Math.abs(gain)) + ' (' + (gain >= 0 ? '+' : '−') + pct(Math.abs(gain) / Math.max(last.stake, 1e-9)) + ')</div>';
      }
      html += '</div>';
    }
    if (!state.upgrades.broker) html += '<p class="hint">Without a broker you must press <b>Place my wagers</b> before each bell. Hire one in the Shop.</p>';
    $('orders').innerHTML = html;
  }

  function shopItem(opts) {
    return '<button class="item' + (opts.can ? '' : ' cant') + (opts.done ? ' done' : '') + '" data-act="' + opts.act + '" data-id="' + opts.id + '">' +
      '<span class="icon">' + opts.icon + '</span>' +
      '<span class="body"><span class="name">' + opts.name + (opts.count !== undefined ? ' <span class="count">' + opts.count + '</span>' : '') + '</span>' +
      '<span class="text">' + opts.text + '</span></span>' +
      '<span class="price">' + opts.price + '</span></button>';
  }

  function renderShops(force) {
    var html, s;
    if (tab === 'garden') {
      html = '';
      R.GARDEN.forEach(function (g, i) {
        if (!R.isRevealed(state, i)) return;
        var n = buyMult === 'max' ? Math.max(1, R.maxAffordable(state, g.id)) : Number(buyMult);
        var cost = R.partCost(state, g.id, n);
        var each = g.rate * R.gardenPartMult(state, g.id) * R.heirloomMult(state) * R.priceIndex(state);
        html += shopItem({ act: 'part', id: g.id, icon: g.icon, name: g.name, count: state.garden[g.id], can: cost <= state.purse && !state.over,
          text: g.text + ' <i>' + money(each) + '/s each.</i>', price: (n > 1 ? n + '× ' : '') + money(cost) });
      });
      s = html;
      if (force || s !== sig.garden) { sig.garden = s; $('shop-garden').innerHTML = html; }
    } else if (tab === 'shop') {
      html = '';
      var shown = 0;
      R.UPGRADES.forEach(function (u) {
        if (state.upgrades[u.id]) return;
        if (shown >= 6) return;
        shown++;
        html += shopItem({ act: 'up', id: u.id, icon: u.icon, name: u.name, text: u.text, can: R.canBuyUpgrade(state, u.id), price: money(u.cost) });
      });
      var owned = R.UPGRADES.filter(function (u) { return state.upgrades[u.id]; });
      if (owned.length) html += '<p class="hint">Owned this season: ' + owned.map(function (u) { return u.icon + ' ' + u.name; }).join(', ') + '</p>';
      if (force || html !== sig.shop) { sig.shop = html; $('shop-upgrades').innerHTML = html; }
    } else if (tab === 'hortus') {
      html = '';
      R.PERKS.forEach(function (p) {
        html += shopItem({ act: 'perk', id: p.id, icon: p.icon, name: p.name, text: p.text, can: R.canBuyPerk(state, p.id), done: !!state.perks[p.id], price: state.perks[p.id] ? '✓' : p.cost + ' 🧅' });
      });
      if (force || html !== sig.hortus) { sig.hortus = html; $('shop-perks').innerHTML = html; }
    } else if (tab === 'college') {
      renderOrders(force);
    }
  }

  function renderAll() {
    renderStats();
    renderLegend();
    renderShops(true);
    renderLog();
    Scene.chart($('chart'), state);
  }

  // ---------- bells ----------

  function onBell(ev) {
    Scene.ring();
    Audio.bell();
    var total = 0;
    ev.results.forEach(function (r) {
      var gain = r.back - r.stake;
      total += gain;
      Scene.floater((gain >= 0 ? '+' : '−') + money(Math.abs(gain)), gain >= 0 ? '#ffe27a' : '#ffb3a6', 90 + Math.random() * 60, 150);
    });
    if (ev.results.length) {
      if (total >= 0) Audio.coins(3 + Math.floor(Math.log10(1 + total) / 2)); else Audio.thump();
    }
    if (ev.crashed) {
      Audio.crash();
      Scene.crash();
      addLog('Season ' + state.season + ': the market broke. Paper guilders lost two thirds of their worth. ' + state.overHeirlooms + ' heirloom bulbs saved.');
      save();
      setTimeout(showSeasonOver, 1800);
    } else {
      var w = R.feverWord(state.mania), prevW = R.feverWord(state.mania - 1 / 80);
      if (w !== prevW) { toast('The fever rises: ' + w); addLog('The fever rises: ' + w + '.'); }
    }
    renderLegend();
    renderOrders(true);
  }

  // ---------- input ----------

  function bind() {
    $('btn-tap').onclick = function (e) {
      Audio.unlock();
      var g = R.tap(state);
      if (!g) return;
      Audio.pluck();
      Scene.floater('+' + money(g), '#fff', undefined, 300, 18);
    };
    $('btn-place').onclick = function () {
      var n = R.placeOrders(state);
      if (n) { Audio.buy(); renderOrders(true); }
    };
    $('btn-retire').onclick = function () {
      var h = R.heirloomsFor(R.worth(state));
      modal('Retire to the countryside?', '<p>You leave the college with <b>' + money(R.worth(state)) + '</b> and plant <b>' + h + ' heirloom bulbs</b> in the Hortus. Open wagers are called off and your stakes returned.</p><p>If you stay, prices keep climbing. But the market can break at any bell, and then half your heirlooms rot.</p>',
        [{ text: 'Stay a while' }, { text: 'Retire', primary: true, fn: function () {
          R.retire(state);
          Audio.fanfare();
          addLog('Season ' + state.season + ': retired with ' + money(R.worth(state)) + ' and ' + state.overHeirlooms + ' heirloom bulbs.');
          save();
          showSeasonOver();
        } }]);
    };
    document.querySelectorAll('.tab').forEach(function (b) { b.onclick = function () { setTab(b.dataset.tab); }; });
    document.querySelectorAll('.mult').forEach(function (b) {
      b.onclick = function () {
        buyMult = b.dataset.mult;
        document.querySelectorAll('.mult').forEach(function (x) { x.classList.toggle('active', x === b); });
        renderShops(true);
      };
    });
    $('orders').onclick = function (e) {
      var btn = e.target.closest('.chipbtn');
      if (!btn) return;
      var seat = Number(btn.closest('.order').dataset.seat);
      var k = btn.dataset.k, v = btn.dataset.v;
      var patch = {};
      patch[k] = (k === 'lev' || k === 'stake') ? Number(v) : v;
      R.setOrder(state, seat, patch);
      renderOrders(true);
    };
    document.querySelector('.side-col').addEventListener('click', function (e) {
      var item = e.target.closest('.item');
      if (!item) return;
      var id = item.dataset.id, act = item.dataset.act, ok = false;
      if (act === 'part') {
        var n = buyMult === 'max' ? 'max' : Number(buyMult);
        ok = R.buyPart(state, id, n) > 0;
        if (ok && state.garden[id] === 1) addLog('New in the garden: ' + R.byId(R.GARDEN, id).name + '.');
      } else if (act === 'up') {
        ok = R.buyUpgrade(state, id);
        if (ok) { toast(R.byId(R.UPGRADES, id).icon + ' ' + R.byId(R.UPGRADES, id).name); addLog('Bought ' + R.byId(R.UPGRADES, id).name + '.'); }
      } else if (act === 'perk') {
        ok = R.buyPerk(state, id);
        if (ok) {
          addLog('Planted in the Hortus: ' + R.byId(R.PERKS, id).name + '.');
          if (id === 'black') { save(); showWin(); }
        }
      }
      if (ok) { Audio.buy(); renderShops(true); renderStats(); }
    });
    document.querySelectorAll('[data-dep]').forEach(function (b) {
      b.onclick = function () { if (R.deposit(state, Number(b.dataset.dep))) { Audio.coins(2); toast('Deposited at the Wisselbank'); } };
    });
    $('btn-withdraw').onclick = function () { if (R.withdraw(state, 1)) Audio.coins(2); };
    $('btn-sound').onclick = function () {
      Audio.setOn(!Audio.isOn());
      $('btn-sound').textContent = Audio.isOn() ? '🔔 On' : '🔕 Off';
    };
    $('btn-story').onclick = showIntro;
    $('btn-reset').onclick = function () {
      modal('Start over?', '<p>This wipes every season, heirloom and perk.</p>', [
        { text: 'Keep playing', primary: true },
        { text: 'Wipe and start over', fn: function () { Store.clear(); state = R.newState(); state.log = []; sig = {}; renderAll(); showIntro(); } }
      ]);
    };
    $('scene').onclick = function () { $('btn-tap').click(); };
    document.addEventListener('keydown', function (e) {
      if (e.code === 'Space' && e.target === document.body) { e.preventDefault(); $('btn-tap').click(); }
    });
    document.addEventListener('visibilitychange', function () { if (document.hidden) save(); });
    window.addEventListener('beforeunload', save);
  }

  // ---------- loop and saving ----------

  function save() {
    state.savedAt = Date.now();
    Store.save(R.serialize(state));
  }

  var last = 0;
  function frame(now) {
    var dt = last ? Math.min(0.25, (now - last) / 1000) : 0;
    last = now;
    var events = R.advance(state, dt);
    events.forEach(onBell);
    renderStats();
    if (now - lastShop > 300) { lastShop = now; renderShops(false); }
    Scene.draw($('scene'), state, dt, now / 1000);
    Scene.chart($('chart'), state);
    if (now - chatterAt > 22000 && !state.over) { chatterAt = now; chatter(); }
    if (now - lastSave > 10000) { lastSave = now; save(); }
    requestAnimationFrame(frame);
  }

  function start() {
    var text = Store.load();
    state = text ? R.deserialize(text) : null;
    var fresh = !state;
    if (fresh) { state = R.newState(); state.log = []; }
    bind();
    renderAll();
    if (fresh) showIntro();
    else {
      var away = (Date.now() - (state.savedAt || Date.now())) / 1000;
      var g = R.offline(state, away);
      if (state.over) showSeasonOver();
      else if (g > 0 && away > 60) {
        modal('Welcome back', '<p>The tavern was shut while you were away, but your garden kept growing.</p><div class="summary"><div>Earned <b>' + money(g) + '</b></div></div>', [{ text: 'Back to the college', primary: true }]);
      }
    }
    requestAnimationFrame(frame);
  }

  start();
})();
