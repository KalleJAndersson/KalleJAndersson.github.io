/*
 * Fleece to Fortune: page wiring. Builds the lists once, then refreshes
 * numbers and button states a few times a second.
 */
(function (root) {
  'use strict';

  var R = root.SheepRules;
  var Store = root.SheepStorage;
  var doc = root.document;
  var SAVE_EVERY = 10;
  var SUFFIX = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];

  function fmt(n, whole) {
    if (!isFinite(n)) return '∞';
    var neg = n < 0;
    n = Math.abs(n);
    var out;
    if (n < 1000) {
      out = whole || n >= 100 || n === Math.floor(n) ? String(Math.floor(n)) : n.toFixed(n < 10 ? 2 : 1);
    } else {
      var i = Math.min(SUFFIX.length - 1, Math.floor(Math.log10(n) / 3));
      var v = n / Math.pow(1000, i);
      out = (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)) + SUFFIX[i];
    }
    return (neg ? '-' : '') + out;
  }
  function money(n) { return '$' + fmt(n); }

  function $(id) { return doc.getElementById(id); }
  function el(tag, cls, html) {
    var e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  // ---- State -------------------------------------------------------------

  var state = null;
  var saveTimer = 0;

  function load() {
    var text = Store.load();
    var s = text ? R.deserialize(text) : null;
    if (!s) return R.newState();
    if (s.savedAt) {
      var away = (Date.now() - s.savedAt) / 1000;
      if (away > 30) {
        var r = R.offline(s, away);
        if (r.earned > 0) {
          root.setTimeout(function () {
            showPanel('<h2>Welcome back!</h2><p>You were away for ' + duration(away) +
              (away > r.seconds ? ' (workers only keep going for 8 hours)' : '') +
              '.</p><p>Your farm earned <b>' + money(r.earned) + '</b> while you were gone.</p>' +
              '<button class="big" data-close>Back to work</button>');
          }, 50);
        }
      }
    }
    return s;
  }

  function save() {
    state.savedAt = Date.now();
    Store.save(R.serialize(state));
    saveTimer = 0;
  }

  function duration(sec) {
    if (sec < 60) return Math.round(sec) + ' seconds';
    if (sec < 3600) return Math.round(sec / 60) + ' minutes';
    var h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60);
    return h + ' h ' + m + ' min';
  }

  // ---- News log ----------------------------------------------------------

  function news(text) {
    var log = $('log');
    var li = el('li', null, text);
    log.insertBefore(li, log.firstChild);
    while (log.children.length > 8) log.removeChild(log.lastChild);
  }

  // ---- Building the lists ------------------------------------------------

  var refs = { land: {}, goods: {}, workers: {}, upgrades: {} };

  function buildLand() {
    var box = $('land');
    R.LAND.forEach(function (l) {
      var row = el('div', 'item');
      row.innerHTML = '<span class="icon">' + l.icon + '</span>' +
        '<div class="text"><b>' + l.name + '</b> <span class="count"></span><br>' +
        '<small>+' + fmt(l.room) + ' room. ' + l.text + '</small></div>';
      var btn = el('button', 'buy');
      btn.addEventListener('click', function () {
        if (R.buyLand(state, l.id)) news(l.icon + ' ' + l.name + ': room for ' + fmt(l.room) + ' more sheep.');
        refresh();
      });
      row.appendChild(btn);
      box.appendChild(row);
      refs.land[l.id] = { row: row, btn: btn, count: row.querySelector('.count') };
    });
  }

  function workerRow(w) {
    var row = el('div', 'item worker');
    row.innerHTML = '<span class="icon">' + w.icon + '</span>' +
      '<div class="text"><b>' + w.name + '</b> <span class="count"></span><br><small class="rate"></small></div>';
    var btn = el('button', 'buy');
    btn.addEventListener('click', function () {
      var first = !state.workers[w.id];
      if (R.hire(state, w.id) && first) news(w.icon + ' You hired your first ' + w.name.toLowerCase() + '. ' + w.text);
      refresh();
    });
    row.appendChild(btn);
    refs.workers[w.id] = { row: row, btn: btn, count: row.querySelector('.count'), rate: row.querySelector('.rate') };
    return row;
  }

  function buildGoods() {
    var box = $('goods');
    R.GOODS.forEach(function (g) {
      var card = el('div', 'good');
      card.innerHTML =
        '<div class="good-head"><span class="icon big-icon">' + g.icon + '</span>' +
        '<div class="text"><b>' + g.name + '</b> <span class="stock"></span><br>' +
        '<small class="price"></small></div></div>' +
        '<div class="locked muted hidden"></div>' +
        '<div class="actions"></div><div class="workers"></div>';
      var actions = card.querySelector('.actions');
      var make = null;
      if (g.from) {
        make = el('button', 'act', g.verb + ' <small>(' + g.input + ' ' + R.byId(R.GOODS, g.from).name.toLowerCase() + ')</small>');
        make.addEventListener('click', function (e) {
          if (R.craft(state, g.id)) pop(e, '+1 ' + g.icon);
          refresh();
        });
        actions.appendChild(make);
      }
      var sell = el('button', 'act sell', 'Sell all');
      sell.addEventListener('click', function (e) {
        var got = R.sell(state, g.id);
        if (got > 0) pop(e, '+' + money(got));
        refresh();
      });
      actions.appendChild(sell);
      var auto = el('label', 'auto');
      auto.innerHTML = '<input type="checkbox"> Auto-sell';
      var box2 = auto.querySelector('input');
      box2.addEventListener('change', function () { R.setAutosell(state, g.id, box2.checked); });
      actions.appendChild(auto);

      var wbox = card.querySelector('.workers');
      R.WORKERS.forEach(function (w) {
        if (w.stage === g.id || (g.id === 'wool' && w.stage === 'import')) wbox.appendChild(workerRow(w));
      });
      box.appendChild(card);
      refs.goods[g.id] = {
        card: card, stock: card.querySelector('.stock'), price: card.querySelector('.price'),
        make: make, sell: sell, auto: auto, autoBox: box2, locked: card.querySelector('.locked')
      };
    });
  }

  function buildUpgrades() {
    var box = $('upgrades');
    R.UPGRADES.forEach(function (u) {
      var row = el('div', 'item upgrade');
      row.innerHTML = '<span class="icon">' + u.icon + '</span>' +
        '<div class="text"><b>' + u.name + '</b><br><small>' + u.text + '</small></div>';
      var btn = el('button', 'buy', money(u.cost));
      btn.addEventListener('click', function () {
        if (R.buyUpgrade(state, u.id)) news(u.icon + ' Bought ' + u.name + '.');
        refresh();
      });
      row.appendChild(btn);
      box.appendChild(row);
      refs.upgrades[u.id] = { row: row, btn: btn };
    });
  }

  // ---- Refresh -----------------------------------------------------------

  function setBuy(btn, label, cost) {
    var html = label + '<br><small>' + money(cost) + '</small>';
    // Only touch the DOM on change, so a click is never lost mid-refresh.
    if (btn._html !== html) { btn.innerHTML = html; btn._html = html; }
    btn.disabled = state.money < cost;
  }

  function show(node, on) { node.classList.toggle('hidden', !on); }

  function refresh() {
    var s = state;
    $('money').textContent = money(s.money);
    $('income').textContent = money(R.incomeRate(s)) + ' / s';
    $('title').textContent = R.title(s);
    var next = R.nextTitle(s);
    var prev = 0;
    R.TITLES.forEach(function (t) { if (s.earned >= t.at) prev = t.at; });
    $('next-title').textContent = next ? '  next: ' + next.name + ' at ' + money(next.at) + ' earned' : '  you made it!';
    var frac = next ? (Math.log10(1 + s.earned) - Math.log10(1 + prev)) / (Math.log10(1 + next.at) - Math.log10(1 + prev)) : 1;
    $('rank-fill').style.width = Math.max(0, Math.min(100, frac * 100)) + '%';
    show($('shares'), s.shares > 0);
    $('shares').textContent = '📈 ' + s.shares + ' shares (+' + s.shares * 5 + '% prices)';

    // Trend banner.
    var tr = $('trend');
    show(tr, !!s.trend);
    if (s.trend) {
      var tg = R.byId(R.GOODS, s.trend.good);
      tr.textContent = '🔥 ' + tg.name + ' is in fashion! Sells for double for ' + Math.ceil(s.trend.left) + ' more seconds.';
    }

    // Farm.
    var cap = R.pastureCap(s);
    $('sheep').textContent = fmt(s.sheep, true);
    $('cap').textContent = fmt(cap, true);
    $('fleece').textContent = fmt(s.fleece) + ' / ' + fmt(R.fleeceCap(s));
    $('shear-amt').textContent = '(+' + fmt(R.clickShear(s)) + ')';
    var room = cap - s.sheep;
    [['1', 1], ['10', 10]].forEach(function (p) {
      var n = Math.min(p[1], room);
      var btn = doc.querySelector('[data-sheep="' + p[0] + '"]');
      var cost = R.sheepCostFor(s, Math.max(1, n));
      $('sheep-cost-' + p[0]).textContent = room <= 0 ? 'pasture full' : money(cost) + (n < p[1] ? ' (' + n + ')' : '');
      btn.disabled = room <= 0 || s.money < cost;
    });
    var maxBtn = doc.querySelector('[data-sheep="max"]');
    var maxN = 0, maxCost = 0;
    while (maxN < room && maxN < 100000) {
      var c = R.sheepCost(s.sheep + maxN);
      if (maxCost + c > s.money) break;
      maxCost += c; maxN++;
    }
    $('sheep-cost-max').textContent = room <= 0 ? 'pasture full' : maxN ? maxN + ' for ' + money(maxCost) : 'save up';
    maxBtn.disabled = maxN === 0;

    R.LAND.forEach(function (l, i) {
      var r = refs.land[l.id];
      var visible = i === 0 || s.land[R.LAND[i - 1].id] > 0 || s.earned >= l.cost / 4;
      show(r.row, visible);
      r.count.textContent = s.land[l.id] ? '×' + s.land[l.id] : '';
      setBuy(r.btn, 'Buy', R.landCost(s, l.id));
    });

    // Production chain.
    R.GOODS.forEach(function (g, i) {
      var r = refs.goods[g.id];
      var open = R.stageUnlocked(s, g.id);
      var prevOpen = i === 0 || R.stageUnlocked(s, R.GOODS[i - 1].id);
      show(r.card, open || prevOpen);
      r.card.classList.toggle('dim', !open);
      show(r.locked, !open);
      show(r.card.querySelector('.actions'), open);
      if (!open) {
        var need = { yarn: 'wheel', fabric: 'loom', clothes: 'sewing' }[g.id];
        r.locked.textContent = 'Buy the ' + R.byId(R.UPGRADES, need).name.toLowerCase() + ' to make ' + g.name.toLowerCase() + '.';
      }
      r.stock.textContent = fmt(s.goods[g.id]);
      var rate = g.id === 'wool' ? Math.min(R.stageRate(s, 'wool'), R.growthRate(s)) + R.stageRate(s, 'import') : R.stageRate(s, g.id);
      r.price.textContent = money(R.price(s, g.id)) + ' each' + (rate > 0 ? ' · workers make up to ' + fmt(rate) + '/s' : '');
      r.card.classList.toggle('hot', !!(s.trend && s.trend.good === g.id));
      if (r.make) r.make.disabled = s.goods[g.from] < g.input;
      r.sell.disabled = s.goods[g.id] <= 0;
      show(r.auto, !!s.upgrades.stall);
      r.autoBox.checked = !!s.autosell[g.id];
    });

    R.WORKERS.forEach(function (w) {
      var r = refs.workers[w.id];
      var avail = R.workerAvailable(s, w.id);
      var tierIdx = R.WORKERS.filter(function (x) { return x.stage === w.stage; }).indexOf(w);
      var visible = avail && (tierIdx === 0 || s.workers[w.id] > 0 || s.earned >= w.cost / 5);
      show(r.row, visible);
      r.count.textContent = s.workers[w.id] ? '×' + s.workers[w.id] : '';
      var unit = w.stage === 'import' || w.stage === 'wool' ? 'wool' : R.byId(R.GOODS, w.stage).name.toLowerCase();
      var each = R.stageRate(Object.assign({}, s, { workers: oneOf(w.id) }), w.stage);
      r.rate.textContent = (w.stage === 'import' ? 'Buys ' : 'Makes ') + fmt(each) + ' ' + unit + '/s each. ' + w.text;
      setBuy(r.btn, 'Hire', R.workerCost(s, w.id));
    });

    // Upgrades: show the next few you have not bought.
    var shown = 0;
    R.UPGRADES.slice().sort(function (a, b) { return a.cost - b.cost; }).forEach(function (u) {
      var r = refs.upgrades[u.id];
      var visible = !s.upgrades[u.id] && shown < 5;
      if (visible) shown++;
      show(r.row, visible);
      r.btn.disabled = s.money < u.cost;
    });
    var owned = R.UPGRADES.filter(function (u) { return s.upgrades[u.id]; });
    $('owned-upgrades').innerHTML = owned.length ? 'Owned: ' + owned.map(function (u) {
      return '<span title="' + u.name + ': ' + u.text + '">' + u.icon + '</span>';
    }).join(' ') : '';

    var shares = R.ipoShares(s);
    show($('ipo'), s.earned >= R.IPO_MIN_EARNINGS * 0.5);
    $('ipo-shares').textContent = shares;
    $('btn-ipo').disabled = shares <= 0;
  }

  function oneOf(id) {
    var w = {};
    R.WORKERS.forEach(function (x) { w[x.id] = x.id === id ? 1 : 0; });
    return w;
  }

  // ---- Effects -----------------------------------------------------------

  function pop(e, text) {
    var p = el('div', 'pop', text);
    var x = e && e.clientX ? e.clientX : root.innerWidth / 2;
    var y = e && e.clientY ? e.clientY : root.innerHeight / 2;
    p.style.left = x + 'px';
    p.style.top = (y - 10) + 'px';
    doc.body.appendChild(p);
    root.setTimeout(function () { p.remove(); }, 900);
  }

  // ---- Panels (menu, win, IPO) -------------------------------------------

  function showPanel(html) {
    $('panel').innerHTML = html;
    show($('overlay'), true);
  }
  function hidePanel() { show($('overlay'), false); }

  function menu() {
    showPanel(
      '<h2>Menu</h2>' +
      '<p class="muted">Run ' + state.runs + ' · played ' + duration(state.time) + ' · ' + fmt(state.clicks, true) + ' clicks · lifetime earnings ' + money(state.lifetime) + '</p>' +
      '<h3>How to play</h3>' +
      '<ul><li>Shear your sheep and sell the wool.</li>' +
      '<li>Buy more sheep and land. Hire farmhands so the shearing happens while you are away.</li>' +
      '<li>Turn wool into yarn, yarn into fabric and fabric into clothes. Each step is worth more.</li>' +
      '<li>Hired workers keep working when the game is closed, for up to 8 hours.</li>' +
      '<li>When a good is in fashion it sells for double. Hold on to stock and sell then!</li>' +
      '<li>Earn ' + money(R.WIN_EARNINGS) + ' to build a global fashion empire. Going public resets your farm for shares that boost all prices.</li></ul>' +
      '<div class="menu-buttons">' +
      '<button id="m-save">Save now</button>' +
      '<button id="m-export">Export save</button>' +
      '<button id="m-import">Import save</button>' +
      '<button id="m-reset" class="danger">Start over</button>' +
      '</div><div id="m-extra"></div>' +
      '<button class="big" data-close>Close</button>'
    );
    $('m-save').onclick = function () { save(); $('m-extra').innerHTML = '<p>Saved.</p>'; };
    $('m-export').onclick = function () {
      save();
      $('m-extra').innerHTML = '<p>Copy this text somewhere safe:</p><textarea readonly rows="4">' + btoa(R.serialize(state)) + '</textarea>';
      $('m-extra').querySelector('textarea').select();
    };
    $('m-import').onclick = function () {
      $('m-extra').innerHTML = '<p>Paste a save:</p><textarea id="m-text" rows="4"></textarea><button id="m-load">Load it</button>';
      $('m-load').onclick = function () {
        var s = null;
        try { s = R.deserialize(atob($('m-text').value.trim())); } catch (e) { s = null; }
        if (!s) { $('m-extra').insertAdjacentHTML('beforeend', '<p class="bad">That save did not work.</p>'); return; }
        state = s; save(); hidePanel(); news('📂 Save loaded.'); refresh();
      };
    };
    $('m-reset').onclick = function () {
      $('m-extra').innerHTML = '<p>Wipe everything, shares included, and start with one sheep?</p><button id="m-wipe" class="danger">Yes, start over</button>';
      $('m-wipe').onclick = function () {
        Store.clear(); state = R.newState(); save(); hidePanel(); $('log').innerHTML = '';
        news('🐑 A new start. One sheep, no money, big dreams.'); refresh();
      };
    };
  }

  function ipo() {
    var shares = R.ipoShares(state);
    showPanel('<h2>📈 Go public?</h2><p>You sell the whole company. You start again with one sheep and no money, but keep <b>' +
      (state.shares + shares) + ' shares</b>, so everything sells for <b>+' + (state.shares + shares) * 5 + '%</b>.</p>' +
      '<button id="ipo-yes" class="big gold">Ring the bell</button> <button data-close>Not yet</button>');
    $('ipo-yes').onclick = function () {
      var n = R.goPublic(state);
      if (!n) return;
      state = n; save(); hidePanel(); $('log').innerHTML = '';
      news('🔔 Your company went public! Back to one sheep, but with ' + state.shares + ' shares.');
      refresh();
    };
  }

  function win() {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    showPanel('<h2>👑 Global fashion empire!</h2><p>From one scruffy sheep to ' + money(state.earned) +
      ' in sales. People all over the world wear your clothes.</p><p>Keep playing, or go public to start over faster with shares.</p>' +
      '<button class="big gold" data-close>Keep going</button>');
  }

  // ---- Input -------------------------------------------------------------

  function doShear(e, fromCanvas) {
    var rect, sx;
    if (fromCanvas && e) {
      rect = pastureCanvas.getBoundingClientRect();
      sx = pasture.W / rect.width;
      if (pasture.onHouse((e.clientX - rect.left) * sx, (e.clientY - rect.top) * sx)) { $('btn-house').click(); return; }
    }
    var got = R.shear(state);
    if (rect) {
      pasture.puff((e.clientX - rect.left) * sx, (e.clientY - rect.top) * sx, got > 0 ? '+' + fmt(got) + ' 🧶' : 'bald!');
    } else {
      pasture.puff(null, null, got > 0 ? '+' + fmt(got) + ' 🧶' : 'bald!');
    }
    refresh();
  }

  var pastureCanvas, pasture;

  function bind() {
    pastureCanvas = $('pasture');
    pasture = root.SheepPasture.create(pastureCanvas);
    pastureCanvas.addEventListener('click', function (e) { doShear(e, true); });
    $('btn-shear').addEventListener('click', function (e) { doShear(e, false); });
    Array.prototype.forEach.call(doc.querySelectorAll('[data-sheep]'), function (b) {
      b.addEventListener('click', function () {
        var n = b.getAttribute('data-sheep');
        var got = R.buySheep(state, n === 'max' ? 'max' : Number(n));
        if (got > 0) pasture.puff(null, null, '+' + got + ' 🐑');
        refresh();
      });
    });
    $('btn-menu').addEventListener('click', menu);
    $('btn-ipo').addEventListener('click', ipo);
    $('overlay').addEventListener('click', function (e) {
      if (e.target.id === 'overlay' || e.target.hasAttribute('data-close')) hidePanel();
    });
    doc.addEventListener('keydown', function (e) {
      if (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT') return;
      if (e.code === 'Space') { e.preventDefault(); doShear(null, false); }
      if (e.key === 'Escape') hidePanel();
    });
    doc.addEventListener('visibilitychange', function () {
      if (doc.hidden) save();
    });
    root.addEventListener('beforeunload', save);
  }

  // ---- Main loop ---------------------------------------------------------

  var last = 0, refreshAcc = 0;

  function frame(now) {
    var dt = last ? Math.min(1, (now - last) / 1000) : 0;
    // A long gap (tab in background) is caught up like offline time.
    if (last && (now - last) / 1000 > 5) R.offline(state, (now - last) / 1000);
    last = now;
    var events = R.tick(state, dt);
    events.forEach(function (ev) {
      var g = ev.good && R.byId(R.GOODS, ev.good);
      if (ev.type === 'trendStart') news('🔥 ' + g.name + ' is suddenly in fashion. Prices doubled!');
      if (ev.type === 'trendEnd') news('📉 The ' + g.name.toLowerCase() + ' craze is over.');
      if (ev.type === 'win') win();
    });
    refreshAcc += dt;
    if (refreshAcc > 0.15) { refreshAcc = 0; refresh(); }
    saveTimer += dt;
    if (saveTimer > SAVE_EVERY) save();
    pasture.draw(state, dt, now / 1000);
    titleWatch();
    root.requestAnimationFrame(frame);
  }

  var lastTitle = null;
  function titleWatch() {
    var t = R.title(state);
    if (lastTitle && t !== lastTitle) news('🎉 You are now a <b>' + t + '</b>!');
    lastTitle = t;
  }

  function start() {
    state = load();
    buildLand();
    buildGoods();
    buildUpgrades();
    bind();
    root.Farmhouse.mount($('btn-house'));
    if (state.time === 0) news('🐑 You have one sheep and empty pockets. Time to shear!');
    refresh();
    root.requestAnimationFrame(frame);
  }

  root.SheepUI = { fmt: fmt, money: money, state: function () { return state; }, start: start };
  start();
})(this);
