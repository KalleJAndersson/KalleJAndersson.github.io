/* Thimble Croft: screen, taps, panels, sound and saving. Rules live in rules.js. */
(function () {
  'use strict';
  var TC = window.TC, KEY = 'thimblecroft-v1';
  var $ = function (id) { return document.getElementById(id); };
  var s = load();
  // Spots around the cottage for decorations: [left %, top px].
  var SPOTS = [[8, 52], [22, 56], [32, 18], [66, 54], [78, 56], [63, 4], [4, 14], [16, 16]];

  function load() {
    try { var o = JSON.parse(localStorage.getItem(KEY)); if (o && o.v === 1) return o; } catch (e) { /* fresh */ }
    return TC.newSave((Math.random() * 4294967296) >>> 0);
  }
  function store() { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* private mode */ } }
  function today() { return TC.dateKey(new Date()); }

  // ---------- sound ----------
  var ac = null;
  function tone(f, dur, type, vol, delay) {
    if (!s.sound) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      var t = ac.currentTime + (delay || 0), o = ac.createOscillator(), v = ac.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
      v.gain.setValueAtTime(vol || 0.12, t); v.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(v); v.connect(ac.destination); o.start(t); o.stop(t + dur);
    } catch (e) { /* no audio */ }
  }
  var SND = {
    dig: function () { tone(110, 0.12, 'triangle', 0.2); tone(90, 0.1, 'triangle', 0.15, 0.06); },
    plant: function () { tone(440, 0.08, 'sine', 0.12); },
    water: function () { for (var i = 0; i < 4; i++) tone(900 + i * 140, 0.06, 'sine', 0.05, i * 0.04); },
    boo: function () { tone(520, 0.1, 'square', 0.05); tone(300, 0.2, 'square', 0.05, 0.1); },
    munch: function () { for (var i = 0; i < 3; i++) tone(190 - i * 15, 0.06, 'triangle', 0.16, i * 0.11); },
    pick: function () { tone(660, 0.1, 'triangle', 0.14); tone(990, 0.14, 'triangle', 0.1, 0.07); },
    coin: function () { tone(988, 0.08, 'square', 0.05); tone(1319, 0.18, 'square', 0.05, 0.08); },
    no: function () { tone(150, 0.12, 'square', 0.04); },
    night: function () { [523, 440, 392, 330].forEach(function (f, i) { tone(f, 0.4, 'sine', 0.08, i * 0.18); }); }
  };
  function buzz(ms) { if (navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { /* none */ } }

  var toastT = 0;
  function toast(msg) {
    var t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('show'); }, 1600);
  }
  function floatAt(el, text) {
    var f = document.createElement('div'), r = el.getBoundingClientRect(), w = $('gardenWrap').getBoundingClientRect();
    f.className = 'float'; f.textContent = text;
    f.style.left = (r.left - w.left + r.width / 2 - 14) + 'px'; f.style.top = (r.top - w.top) + 'px';
    $('gardenWrap').appendChild(f); setTimeout(function () { f.remove(); }, 900);
  }

  // ---------- drawing ----------
  function tileIcon(t) {
    if (t.t !== 'crop') return '';
    var c = TC.CROPS[t.c];
    if (TC.ripe(t)) return c.icon;
    var need = t.grown ? c.regrow : c.grow;
    return t.age === 0 ? '🌱' : t.age < need - 1 || need < 3 ? '🌿' : '🪴';
  }
  function drawGarden() {
    var g = $('garden');
    g.style.gridTemplateColumns = 'repeat(' + s.size + ', minmax(0, 1fr))';
    if (g.children.length !== s.tiles.length) {
      g.innerHTML = '';
      s.tiles.forEach(function (_, i) {
        var d = document.createElement('button'); d.className = 'tile';
        d.addEventListener('click', function () { onTap(i, d); });
        g.appendChild(d);
      });
    }
    var risk = {};
    (s.guests || []).forEach(function (v, k) { var at = TC.target(s, v); if (at >= 0 && s.guard.indexOf(k) < 0) risk[at] = 1; });
    s.tiles.forEach(function (t, i) {
      var d = g.children[i], ripe = t.t === 'crop' && TC.ripe(t);
      d.className = 'tile ' + t.t + (t.wet && !ripe ? ' wet' : '') + (ripe ? ' ripe' : '') + (t.t === 'crop' && !ripe && t.age === 0 ? ' small' : '') +
        (t.t === 'crop' && !ripe && !t.wet ? ' dry' : '') + (t.grown && !ripe ? ' bush' : '');
      if (t.big !== undefined) d.className += ' big b' + t.big;
      if (risk[i]) d.className += ' risk';
      var ic = t.big ? '' : tileIcon(t); if (d.dataset.ic !== ic) { d.dataset.ic = ic; d.innerHTML = CroftArt.pic(ic); }
    });
  }
  // Tonight's visitors wait at the edge of their lane. Tap one to put the scarecrow there.
  function spotOf(v, k) { // middle of tile k of a visitor's lane; k = -0.62 is the edge of the garden
    var g = $('garden'), a = g.children[0], n = g.children[1], step = n.offsetLeft - a.offsetLeft, half = a.offsetWidth / 2;
    var along = a.offsetLeft + half + step * k, across = a.offsetLeft + half + step * v.lane;
    var x = v.side === 'row' ? along : across, y = (v.side === 'row' ? across : along) - a.offsetLeft + a.offsetTop;
    return { x: x, y: y, half: half };
  }
  function drawGuests() {
    var box = $('guests'); box.innerHTML = '';
    (s.guests || []).forEach(function (v, i) {
      var p = spotOf(v, -0.5), on = s.guard.indexOf(i) >= 0, b = document.createElement('button');
      b.className = 'guest ' + v.side + (on ? ' on' : '');
      b.setAttribute('aria-label', 'Tonight: a ' + TC.GUESTS[v.who].name + '. ' + (on ? 'The scarecrow is here.' : 'Tap to put the scarecrow here.'));
      b.style.left = p.x + 'px'; b.style.top = p.y + 'px';
      b.innerHTML = CroftArt.pic(on ? '🧑‍🌾' : v.who) + (on ? '<i>' + CroftArt.pic(v.who) + '</i>' : '');
      b.onclick = function () {
        if (TC.guard(s, i)) { SND.plant(); buzz(15); } else SND.no();
        s.seenGuard = true; store(); draw();
      };
      box.appendChild(b);
    });
  }
  window.addEventListener('resize', function () { drawGuests(); });

  // The night as a little picture: everyone walks in, eats or runs away.
  function nightShow(visits, then) {
    if (!visits.length) { then(); return; }
    var wrap = $('gardenWrap'), night = document.createElement('div'); night.className = 'night'; wrap.appendChild(night);
    $('guests').innerHTML = '';
    visits.forEach(function (v, i) {
      var way = TC.lane(s, v), end = v.scared ? 0 : v.at >= 0 ? way.indexOf(v.at) : s.size, a = spotOf(v, -1), z = spotOf(v, end), e = document.createElement('div');
      e.className = 'walker'; e.innerHTML = CroftArt.pic(v.who); night.appendChild(e);
      e.style.left = a.x + 'px'; e.style.top = a.y + 'px';
      if (v.scared) { var w = document.createElement('div'), q = spotOf(v, 0); w.className = 'walker still'; w.innerHTML = CroftArt.pic('🧑‍🌾'); w.style.left = q.x + 'px'; w.style.top = q.y + 'px'; night.appendChild(w); }
      setTimeout(function () { e.style.left = (v.scared ? (a.x + z.x) / 2 : z.x) + 'px'; e.style.top = (v.scared ? (a.y + z.y) / 2 : z.y) + 'px'; }, 350);
      setTimeout(function () {
        if (v.scared) { SND.boo(); e.classList.add('flee'); e.style.left = a.x + 'px'; e.style.top = a.y + 'px'; }
        else if (v.at >= 0) { SND.munch(); e.classList.add('eat'); $('garden').children[v.at].innerHTML = ''; $('garden').children[v.at].dataset.ic = ''; }
        else e.classList.add('gone');
      }, 1500 + i * 120);
    });
    setTimeout(function () { night.remove(); then(); }, 2500 + visits.length * 120);
  }
  function visitNews(v) {
    var who = CroftArt.pic(v.who) + ' The ' + TC.GUESTS[v.who].name;
    if (v.scared) return who + ' met the scarecrow, ran off and dropped ' + TC.FRIGHT + ' coins.';
    if (v.at < 0) return who + ' found nothing it liked.';
    return who + ' ate ' + (v.crop === 'corn' ? 'some ' : 'a ') + TC.CROPS[v.crop].name.toLowerCase() + '.';
  }

  function drawYard(fresh) {
    var box = $('spots'); box.innerHTML = '';
    Object.keys(TC.DECOR).forEach(function (id) {
      var dec = TC.DECOR[id], p = SPOTS[dec.spot], el = document.createElement('div');
      el.className = 'spot' + (s.decor[id] ? '' : ' empty') + (fresh === id ? ' new' : '');
      el.style.left = p[0] + '%'; el.style.top = (s.decor[id] ? p[1] - 8 : p[1] + 20) + 'px';
      if (s.decor[id]) el.innerHTML = CroftArt.pic(dec.icon);
      box.appendChild(el);
    });
    $('cozyTxt').textContent = '🏡 cozy ' + TC.cozy(s);
  }
  function drawSeeds() {
    var box = $('seeds'); box.innerHTML = '';
    TC.CROP_IDS.forEach(function (id) {
      var c = TC.CROPS[id], b = document.createElement('button');
      b.className = 'seed' + (s.seedSel === id ? ' on' : '') + (s.coins < c.seed ? ' poor' : '');
      b.style.setProperty('--band', BAND[id] || '#8fc66a');
      b.innerHTML = '<b>' + CroftArt.pic(c.icon) + '</b>' + c.seed + '🪙 · ' + c.grow + 'd' + (c.regrow ? '<i>♻ regrows</i>' : '');
      b.addEventListener('click', function () { s.seedSel = id; store(); drawSeeds(); hint(); });
      box.appendChild(b);
    });
  }
  var BAND = { carrot: '#f39a3c', lettuce: '#8fc66a', strawberry: '#e5534b', sunflower: '#f6c44f', corn: '#e9cf5a', pumpkin: '#e07a2e' };
  function basketCount() { var n = 0; for (var id in s.basket) n += s.basket[id]; return n; }
  function drawHud() {
    var w = s.weather === 'rain' ? '🌧️' : '☀️';
    $('dayPill').textContent = w + ' Day ' + s.day + (s.decor.weathervane ? '  ·  🐓 ' + (s.tomorrow === 'rain' ? '🌧️' : '☀️') : '');
    $('coinPill').textContent = '🪙 ' + s.coins;
    var max = TC.maxEnergy(s);
    $('energyFill').style.width = Math.min(100, s.energy / max * 100) + '%';
    $('energyTxt').textContent = s.energy + '/' + max;
    $('basketN').textContent = basketCount();
    $('soundBtn').classList.toggle('off', !s.sound);
    document.body.classList.toggle('rain', s.weather === 'rain');
    var k = today();
    $('letterDot').classList.toggle('on', !s.daily.done[k]);
    $('orderDot').classList.toggle('on', s.orders.some(function (o) { return TC.canFill(s, o.want); }));
  }
  function hint() {
    var ripe = s.tiles.filter(TC.ripe).length, dry = s.tiles.filter(function (t) { return t.t === 'crop' && !t.wet && !TC.ripe(t); }).length;
    var open = (s.guests || []).filter(function (v, k) { return s.guard.indexOf(k) < 0; }), worry = open.filter(function (v) { return TC.target(s, v) >= 0; });
    var msg = open.length && !s.guard.length && (!s.seenGuard || !(ripe || dry) && worry.length) ? 'A ' + TC.GUESTS[(worry[0] || open[0]).who].name + ' comes tonight. Tap it to put the scarecrow there.' : ripe ? 'Tap the bobbing crops to pick them.' : dry ? dry + ' thirsty plant' + (dry > 1 ? 's' : '') + (s.upg.can ? '. Tap one: the copper can waters them all.' : '. Tap to water.') :
      s.energy < 1 ? 'You\'re worn out. Sleep to grow your garden.' :
      'Tap grass to dig, soil to plant ' + TC.CROPS[s.seedSel].name.toLowerCase() + '.';
    $('hint').textContent = msg;
  }
  function draw() { drawHud(); drawGarden(); drawGuests(); drawSeeds(); hint(); }

  // ---------- garden taps ----------
  function onTap(i, el) {
    var r = TC.tap(s, i);
    if (!r.ok) { SND.no(); toast(r.why); return; }
    var crop = r.crop, before = r.act === 'water' && r.all ? wetMap() : null;
    if (r.act === 'dig') { SND.dig(); buzz(15); }
    if (r.act === 'plant') { SND.plant(); floatAt(el, '-' + TC.CROPS[s.seedSel].seed + '🪙'); }
    if (r.act === 'water') { SND.water(); if (!r.all) floatAt(el, '💧'); }
    if (r.act === 'pick') {
      SND.pick(); buzz(20); floatAt(el, '+' + (r.n || 1) + ' ' + TC.CROPS[crop].icon);
      if (r.giant) { SND.coin(); toast('A giant ' + TC.CROPS[crop].name.toLowerCase() + '! It counts as ' + r.n + '.'); }
      if (r.regrow && !s.seenRegrow) { s.seenRegrow = true; toast('The ' + TC.CROPS[crop].name.toLowerCase() + ' plant stays and fruits again in ' + r.regrow + ' days.'); }
    }
    store(); draw();
    if (before) { // copper can: a splash on every plant it watered
      Array.prototype.forEach.call($('garden').children, function (d, i) { if (before[i]) floatAt(d, '💧'); });
      if (r.all > 1) toast('🪣 Watered ' + r.all + ' plants');
    }
    emit(r.act);
  }

  function wetMap() { // which tiles the copper can is about to water (read after the tap, so: now wet, drawn dry)
    return Array.prototype.map.call($('garden').children, function (d, i) { return d.classList.contains('dry') && s.tiles[i].wet; });
  }

  // ---------- guide hook (js/guide.js listens) ----------
  function emit(type) { if (window.CroftGuide) window.CroftGuide.event(type); }

  // ---------- title ----------
  var onTitle = true;
  function showTitle() {
    onTitle = true; closeSheet();
    var fresh = s.day === 1 && s.stats.picked === 0;
    $('playBtn').textContent = fresh ? '▶ Play' : '▶ Day ' + s.day;
    var bits = [];
    if (!fresh) bits.push('🪙 ' + s.coins, '🏡 cozy ' + TC.cozy(s));
    var st = TC.shownStreak(s, today());
    if (st) bits.push('🔥 ' + st);
    if (!fresh && !s.daily.done[today()]) bits.push('✉️ a letter is waiting');
    $('titleNote').textContent = bits.join('  ·  ');
    $('title').classList.remove('gone');
  }
  function play() { onTitle = false; $('title').classList.add('gone'); draw(); drawYard(); emit('start'); }

  // ---------- panels ----------
  function sheet(title, html) {
    $('sheetTitle').textContent = title; $('sheetBody').innerHTML = html; $('sheet').classList.remove('hidden');
  }
  function closeSheet() { $('sheet').classList.add('hidden'); }
  function wantText(want) {
    return Object.keys(want).map(function (id) {
      var have = Math.min(s.basket[id] || 0, want[id]);
      return want[id] + ' ' + CroftArt.pic(TC.CROPS[id].icon) + ' <small style="display:inline">(' + have + '/' + want[id] + ')</small>';
    }).join(' + ');
  }

  function showLetter() {
    var k = today(), L = TC.dailyLetter(k), f = TC.FOLK[L.who], done = s.daily.done[k], st = TC.shownStreak(s, k);
    var html = '<div class="letter">Dear neighbour,<br>' + L.text + ' ' +
      Object.keys(L.want).map(function (id) { return L.want[id] + ' ' + TC.CROPS[id].name.toLowerCase() + (L.want[id] > 1 && id !== 'corn' ? 's' : '') + ' ' + CroftArt.pic(TC.CROPS[id].icon); }).join(' and ') +
      '?<br>With love, ' + f.name + ' ' + f.icon + '</div>';
    html += '<p>Basket: ' + wantText(L.want) + '</p>';
    html += '<p class="streak">🔥 ' + st + ' day streak' + (s.daily.best > 1 ? ' · best ' + s.daily.best : '') + '</p>';
    if (done) {
      html += '<p>✓ Sent today. A new letter arrives tomorrow.</p><pre class="share" id="shareTxt">' + TC.shareText(s, k) + '</pre><button class="btn" id="shareBtn">Share</button>';
    } else {
      html += '<p><small>Everyone gets the same letter today. Send it before midnight to keep your streak. Reward ' + L.reward + '🪙 + ' + Math.min(st + 1, 7) * 5 + '🪙 streak bonus.</small></p>' +
        '<button class="btn" id="sendBtn"' + (TC.canFill(s, L.want) ? '' : ' disabled') + '>Send the basket</button>';
    }
    sheet('✉️ Today\'s letter ' + L.date, html);
    if ($('sendBtn')) $('sendBtn').onclick = function () {
      var r = TC.sendLetter(s, k);
      if (!r.ok) return toast(r.why);
      SND.coin(); store(); draw(); showLetter(); toast('+' + r.coins + '🪙 · 🔥 ' + r.streak);
    };
    if ($('shareBtn')) $('shareBtn').onclick = function () {
      var txt = TC.shareText(s, k);
      if (navigator.share) navigator.share({ text: txt }).catch(function () {});
      else if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { toast('Copied!'); });
    };
  }

  function showOrders() {
    var html = s.orders.map(function (o, i) {
      var f = TC.FOLK[o.who], ok = TC.canFill(s, o.want);
      return '<div class="row"><span class="who">' + f.icon + '</span><span class="txt"><b>' + f.name + '</b> ' + f.job + ' ' + '❤️'.repeat(Math.min(s.hearts[o.who] || 0, 5)) +
        '<small>' + wantText(o.want) + (o.left ? ' · ⏳ ' + o.left + ' day' + (o.left > 1 ? 's' : '') : '') + '</small></span><button class="btn" data-i="' + i + '"' + (ok ? '' : ' disabled') + '>' + o.pay + '🪙</button></div>';
    }).join('') || '<p>No requests right now. New ones arrive overnight.</p>';
    html += '<p><small>Requests pay much more than the stall. Every 3 hearts with a neighbour adds 1 coziness.</small></p>';
    sheet('📮 Requests', html);
    Array.prototype.forEach.call(document.querySelectorAll('#sheetBody .btn'), function (b) {
      b.onclick = function () {
        var r = TC.deliver(s, +b.dataset.i);
        if (r.ok) { SND.coin(); toast('+' + r.pay + '🪙 · ' + TC.FOLK[r.who].name + ' ❤️'); store(); draw(); showOrders(); }
      };
    });
  }

  function showBasket() {
    var ids = Object.keys(s.basket).filter(function (id) { return s.basket[id] > 0; }), total = 0;
    var html = ids.map(function (id) {
      total += TC.CROPS[id].sell * s.basket[id];
      return '<div class="row"><span class="who">' + CroftArt.pic(TC.CROPS[id].icon) + '</span><span class="txt"><b>' + s.basket[id] + ' × ' + TC.CROPS[id].name + '</b><small>' + TC.CROPS[id].sell + '🪙 each at the stall</small></span></div>';
    }).join('') || '<p>Your basket is empty. Pick ripe crops to fill it.</p>';
    if (total) html += '<button class="btn" id="sellBtn">Sell everything at the stall for ' + total + '🪙</button><p><small>Tip: keep some for requests and the daily letter.</small></p>';
    html += '<h3>Your croft</h3><p><small>' + s.stats.picked + ' picked · ' + s.stats.delivered + ' requests filled · ' + s.stats.coinsEarned + '🪙 earned</small></p>';
    sheet('🧺 Basket', html);
    if ($('sellBtn')) $('sellBtn').onclick = function () { var got = TC.sellAll(s); SND.coin(); toast('+' + got + '🪙'); store(); draw(); showBasket(); };
  }

  function showShop() {
    function rows(list, owned) {
      return Object.keys(list).map(function (id) {
        var it = list[id], have = owned[id];
        return '<div class="row"><span class="who">' + it.icon + '</span><span class="txt"><b>' + it.name + '</b><small>' +
          (it.cozy ? '+' + it.cozy + ' cozy. ' : '') + (it.note || '') + '</small></span>' +
          (have ? '<span>✓</span>' : '<button class="btn" data-id="' + id + '"' + (s.coins >= it.cost ? '' : ' disabled') + '>' + it.cost + '🪙</button>') + '</div>';
      }).join('');
    }
    var cz = TC.cozy(s);
    var html = '<p><small>Cozy ' + cz + ': every 4 cozy gives +1 energy each morning (' + TC.maxEnergy(s) + ' now).</small></p>' +
      '<h3>Decorate the cottage</h3>' + rows(TC.DECOR, s.decor) + '<h3>Tools and land</h3>' + rows(TC.UPGRADES, s.upg);
    sheet('🛒 Shop · ' + s.coins + '🪙', html);
    Array.prototype.forEach.call(document.querySelectorAll('#sheetBody .btn'), function (b) {
      b.onclick = function () {
        var id = b.dataset.id, r = TC.buy(s, id);
        if (!r.ok) return toast(r.why);
        SND.coin(); store(); draw(); drawYard(id); showShop();
      };
    });
  }

  function goSleep() {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    closeSheet();
    var r = TC.sleep(s);
    SND.night(); store();
    asleep = true;
    nightShow(r.visits, function () { asleep = false; draw(); drawYard(); goodMorning(r); });
  }
  var asleep = false;
  function goodMorning(r) {
    var ripe = s.tiles.filter(TC.ripe).length;
    $('mornTitle').textContent = (s.weather === 'rain' ? '🌧️' : '🌅') + ' Day ' + s.day;
    $('mornText').innerHTML = '<p>' + r.grew + ' plant' + (r.grew === 1 ? '' : 's') + ' grew overnight' + (ripe ? ', ' + ripe + ' ready to pick.' : '.') + '</p>' +
      r.giants.map(function (id) { return '<p>' + CroftArt.pic(TC.CROPS[id].icon) + ' Four ripe crops grew together into a giant ' + TC.CROPS[id].name.toLowerCase() + '!</p>'; }).join('') +
      r.visits.map(function (v) { return '<p>' + visitNews(v) + '</p>'; }).join('') +
      (s.guests.length ? '<p class="tonight">Tonight: ' + s.guests.map(function (v) { return CroftArt.pic(v.who); }).join(' ') + '</p>' : '') +
      r.news.map(function (n) { return '<p>' + n + '</p>'; }).join('') +
      (!s.daily.done[today()] ? '<p>✉️ Today\'s letter is still waiting.</p>' : '');
    $('morning').classList.remove('hidden');
    emit('sleep');
  }

  // ---------- wiring ----------
  $('lettersBtn').onclick = showLetter;
  $('ordersBtn').onclick = showOrders;
  $('basketBtn').onclick = showBasket;
  $('shopBtn').onclick = showShop;
  $('sleepBtn').onclick = function () {
    if (asleep) return;
    var dry = s.tiles.filter(function (t) { return t.t === 'crop' && !t.wet && !TC.ripe(t); }).length;
    if (dry && s.energy > 0 && !confirmDry) { confirmDry = true; toast(dry + ' plants are thirsty. Tap Sleep again to sleep anyway.'); setTimeout(function () { confirmDry = false; }, 2500); return; }
    confirmDry = false; goSleep();
  };
  var confirmDry = false;
  $('sheetClose').onclick = closeSheet;
  $('sheet').addEventListener('click', function (e) { if (e.target.id === 'sheet') closeSheet(); });
  $('mornBtn').onclick = function () { $('morning').classList.add('hidden'); emit('morning'); };
  $('soundBtn').onclick = function () { s.sound = !s.sound; store(); drawHud(); };
  $('homeBtn').onclick = showTitle;
  $('playBtn').onclick = function () {
    play();
    if (!s.daily.done[today()] && s.stats.picked > 0) setTimeout(function () { toast('✉️ A letter came today!'); }, 600);
  };

  draw(); drawYard(); showTitle();
  window.addEventListener('load', function () { drawGuests(); });

  // What js/guide.js needs to know about the game.
  window.__game = {
    onTitle: function () { return onTitle; },
    isNew: function () { return s.day === 1 && s.stats.picked === 0; },
    panelOpen: function () { return !$('sheet').classList.contains('hidden') || !$('morning').classList.contains('hidden'); }
  };
})();
