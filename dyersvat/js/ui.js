/* The Dyer's Vat: the page. Rules live in rules.js (window.Dye). */
(function () {
  'use strict';
  var D = window.Dye;
  var KEY = 'dyersVat.save.v1';
  var s = D.load(localStorage.getItem(KEY) || '') || D.newState();
  var $ = function (id) { return document.getElementById(id); };
  var bolt = null; // { rgb, t, rag } the cloth lifting out of the vat
  var earnLog = [];

  function rgb(c) { return 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')'; }
  function fmt(n) {
    n = Math.floor(n);
    if (n < 10000) return String(n);
    if (n < 1e6) return (n / 1000).toFixed(n < 1e5 ? 1 : 0) + 'k';
    return (n / 1e6).toFixed(2) + 'M';
  }
  function chip(id) { return '<span class="chip" style="background:' + rgb(D.ITEM[id].rgb) + '">' + D.ITEM[id].name + '</span>'; }
  function save() { s.last = Date.now(); localStorage.setItem(KEY, D.save(s)); }

  var toastTimer;
  function toast(html) {
    var t = $('toast'); t.innerHTML = html; t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.hidden = true; }, 2600);
  }
  function modal(html) { $('modal-body').innerHTML = html; $('modal').hidden = false; }
  $('modal-close').onclick = function () { $('modal').hidden = true; };

  // Keyed rows: built once, then only their text and state change, so taps never land on a replaced button.
  function keyed(box, key, make) {
    var el = box.querySelector('[data-k="' + key + '"]');
    if (!el) { el = make(); el.setAttribute('data-k', key); box.appendChild(el); }
    return el;
  }
  function div(cls, html) { var d = document.createElement('div'); d.className = cls; d.innerHTML = html; return d; }

  /* ---------- tabs ---------- */
  document.querySelectorAll('.tabs button').forEach(function (b) {
    b.onclick = function () { document.body.setAttribute('data-pane', b.dataset.tab); paint(); window.scrollTo(0, 0); };
  });

  /* ---------- vat pane ---------- */
  function paintVat() {
    var size = D.vatSize(s);
    var html = '';
    for (var i = 0; i < size; i++) {
      var id = s.vat[i];
      html += id ? '<div class="slot filled" data-i="' + i + '" style="background:' + rgb(D.ITEM[id].rgb) + '">' + D.ITEM[id].name + '</div>'
                 : '<div class="slot"></div>';
    }
    if ($('slots').innerHTML !== html) $('slots').innerHTML = html;
    $('warn').hidden = !(s.upgrades.lens && D.wasTried(s));
    $('btn-dye').disabled = s.vat.length < 2;
    var counts = {};
    s.vat.forEach(function (x) { counts[x] = (counts[x] || 0) + 1; });
    $('vat-label').textContent = s.vat.length
      ? Object.keys(counts).map(function (x) { return counts[x] + ' ' + D.ITEM[x].name; }).join(' + ')
      : 'Pour two or more dyes, then dye a bolt.';

    D.BASE.forEach(function (id) {
      var it = D.ITEM[id];
      var el = keyed($('base'), id, function () {
        var d = div('jar', '<div class="sw" style="background:' + rgb(it.rgb) + '"></div><div class="nm">' + it.name +
          '</div><div class="ct"></div><button class="pick">Pick</button>');
        d.onclick = function (e) {
          if (e.target.classList.contains('pick')) { D.gather(s, id); paint(); return; }
          pour(id);
        };
        return d;
      });
      el.querySelector('.ct').textContent = fmt(s.stock[id]);
      el.title = it.note;
      el.querySelector('.pick').textContent = '+' + D.tapAmount(s);
      el.classList.toggle('zero', s.stock[id] < 1);
    });
    D.RECIPES.forEach(function (r) {
      if (!s.known[r.id]) return;
      var el = keyed($('shelf'), r.id, function () {
        var d = div('jar', '<div class="sw" style="background:' + rgb(r.rgb) + '"></div><div class="nm">' + r.name + '</div><div class="ct"></div>');
        d.onclick = function () { pour(r.id); };
        return d;
      });
      el.querySelector('.ct').textContent = fmt(s.stock[r.id]) + ' bolts';
      el.classList.toggle('zero', s.stock[r.id] < 1);
    });
    if (!D.knownList(s).length) $('shelf').innerHTML = '<p class="muted">Nothing yet. Your first shade will wait here.</p>';
    else { var p = $('shelf').querySelector('p'); if (p) p.remove(); }
  }

  function pour(id) {
    var out = D.pour(s, id);
    if (!out.ok) toast(out.why === 'full' ? 'The vat is full.' : 'You have no ' + D.ITEM[id].name + ' left.');
    paint();
  }
  $('slots').onclick = function (e) {
    var i = e.target.getAttribute('data-i');
    if (i !== null) { D.unpour(s, +i); paint(); }
  };
  $('btn-empty').onclick = function () { D.emptyVat(s); paint(); };
  $('btn-dye').onclick = function () {
    if (s.upgrades.lens && D.wasTried(s) && !confirmAgain()) return;
    var out = D.dye(s);
    if (!out.ok) return;
    if (out.rag) {
      bolt = { rgb: [110, 95, 80], t: 0, rag: true };
      toast('A muddy rag. That mix is not in any pattern book.');
    } else {
      bolt = { rgb: D.ITEM[out.item].rgb, t: 0 };
      if (out.fresh) {
        toast('New shade: ' + chip(out.item) + ' worth ' + D.sellPrice(s, out.item) + ' g a bolt');
        if (D.ITEM[out.item].goal) winScreen();
      } else toast('One bolt of ' + chip(out.item));
    }
    save(); paint();
  };
  var warned = false;
  function confirmAgain() {
    if (warned) { warned = false; return true; }
    warned = true; toast('That mix made a rag before. Tap Dye again to try anyway.');
    return false;
  }

  /* ---------- dye house pane ---------- */
  function paintHouse() {
    var t = s.trend ? 'The market wants <b>' + D.ITEM[s.trend].name + '</b>: it sells for ×' + D.TREND_MULT +
      ' for ' + Math.ceil(s.trendLeft / 60) + ' more min.' : '';
    if ($('trend').innerHTML !== t) $('trend').innerHTML = t;

    var known = D.knownList(s);
    var T = D.dyerTime(s);
    s.dyers.forEach(function (d, i) {
      var el = keyed($('dyers'), 'd' + i, function () {
        var row = div('line', '<span class="sw"></span><div class="grow"><div class="lbl"></div><div class="bar"><i></i></div></div><select></select>');
        row.querySelector('select').onchange = function (e) { D.assignDyer(s, i, e.target.value); save(); paint(); };
        return row;
      });
      var sel = el.querySelector('select');
      if (sel.options.length !== known.length + 1) {
        sel.innerHTML = '<option value="">Idle</option>' + known.map(function (id) {
          return '<option value="' + id + '">' + D.ITEM[id].name + '</option>';
        }).join('');
      }
      if (document.activeElement !== sel) sel.value = d.recipe || '';
      var r = d.recipe && D.ITEM[d.recipe];
      el.querySelector('.sw').style.background = r ? rgb(r.rgb) : '#ddd';
      el.querySelector('.lbl').innerHTML = 'Dyer ' + (i + 1) + ': ' + (!r ? '<span class="muted">idle</span>'
        : d.waiting ? '<span class="muted">waiting for ' + r.from.map(function (f) { return D.ITEM[f].name; }).join(', ') + '</span>'
        : 'dyeing ' + r.name);
      el.querySelector('.bar i').style.width = (r ? Math.min(100, d.t / T * 100) : 0) + '%';
    });
    if (!s.dyers.length) $('dyers').innerHTML = '<p class="muted">Dyers mix a shade you know from your shelf every ' + T.toFixed(1) + ' s.</p>';
    else { var p = $('dyers').querySelector('p'); if (p) p.remove(); }
    $('btn-hire').textContent = 'Hire a dyer (' + fmt(D.dyerCost(s)) + ' g)';
    $('btn-hire').disabled = s.gold < D.dyerCost(s);

    D.FIELDS.forEach(function (f) {
      var el = keyed($('fields'), f.id, function () {
        var row = div('line', '<span class="sw" style="background:' + rgb(D.ITEM[f.id].rgb) + '"></span><div class="grow"><b>' + f.name +
          '</b><div class="muted lbl"></div></div><button></button>');
        row.querySelector('button').onclick = function () { D.buyField(s, f.id); save(); paint(); };
        return row;
      });
      el.querySelector('.lbl').textContent = 'Level ' + s.fields[f.id] + ' · ' + (s.fields[f.id] * D.fieldRate(s) * 60).toFixed(0) + ' ' + D.ITEM[f.id].name + ' / min';
      var b = el.querySelector('button'); b.textContent = fmt(D.fieldCost(s, f.id)) + ' g'; b.disabled = s.gold < D.fieldCost(s, f.id);
    });

    known.forEach(function (id) {
      var el = keyed($('market'), id, function () {
        var row = div('line', '<span class="sw" style="background:' + rgb(D.ITEM[id].rgb) + '"></span><div class="grow"><b>' + D.ITEM[id].name +
          '</b><div class="muted lbl"></div></div><label class="muted"><input type="checkbox"> Auto</label><button>Sell all</button>');
        row.querySelector('input').onchange = function (e) { s.auto[id] = e.target.checked; save(); };
        row.querySelector('button').onclick = function () { var g = D.sell(s, id, Math.floor(s.stock[id])); if (g) earnLog.push([Date.now(), g]); save(); paint(); };
        return row;
      });
      el.querySelector('.lbl').textContent = fmt(s.stock[id]) + ' bolts · ' + D.sellPrice(s, id) + ' g each' + (s.trend === id ? ' ★' : '');
      el.querySelector('input').checked = !!s.auto[id];
      el.querySelector('button').disabled = s.stock[id] < 1;
    });
    if (!known.length) $('market').innerHTML = '<p class="muted">Find a shade in the vat to sell it here.</p>';
    else { var q = $('market').querySelector('p'); if (q) q.remove(); }

    D.UPGRADES.forEach(function (u) {
      var el = keyed($('upgrades'), u.id, function () {
        var row = div('line', '<div class="grow"><b>' + u.name + '</b> <span class="muted lv"></span><div class="muted">' + u.desc + '</div></div><button></button>');
        row.querySelector('button').onclick = function () { D.buyUpgrade(s, u.id); save(); paint(); };
        return row;
      });
      var c = D.upgradeCost(s, u.id);
      el.querySelector('.lv').textContent = u.costs.length > 1 ? s.upgrades[u.id] + '/' + u.costs.length : (s.upgrades[u.id] ? 'owned' : '');
      var b = el.querySelector('button');
      b.textContent = c === null ? 'Done' : fmt(c) + ' g';
      b.disabled = c === null || s.gold < c;
    });
  }

  /* ---------- pattern book ---------- */
  var bookSig = '';
  function paintBook() {
    var reach = D.reachable(s).map(function (r) { return r.id; });
    var badge = $('book-badge');
    badge.hidden = !reach.length; badge.textContent = reach.length;
    var sig = JSON.stringify([s.known, s.hints, reach, s.upgrades.lens, s.upgrades.bigvat, Math.floor(s.gold / 5)]);
    if (sig === bookSig) return;
    bookSig = sig;
    $('book').innerHTML = D.RECIPES.map(function (r) {
      if (s.known[r.id]) {
        return '<div class="page"><div class="head"><span class="sw" style="width:26px;height:26px;border-radius:6px;background:' + rgb(r.rgb) +
          '"></span><b>' + r.name + '</b><span class="muted">' + D.sellPrice(s, r.id) + ' g</span></div><div>' + r.from.map(chip).join('') + '</div></div>';
      }
      if (reach.indexOf(r.id) >= 0) {
        var hinted = D.hintedParts(s, r.id);
        var canHint = hinted.length < r.from.length - 1;
        return '<div class="page"><div class="head"><b>' + r.from.length + ' parts</b>' + (r.goal ? ' 👑' : '') + '</div><div class="riddle">“' + r.riddle +
          '”</div>' + (hinted.length ? '<div class="muted">Contains ' + hinted.map(chip).join('') + '</div>' : '') +
          (canHint ? '<button class="small" data-hint="' + r.id + '"' + (s.gold < D.hintCost(s, r.id) ? ' disabled' : '') + '>Hint: ' + D.hintCost(s, r.id) + ' g</button>' : '') + '</div>';
      }
      var why = r.from.length > D.vatSize(s) ? 'Needs the great vat.' : 'Find its dyes first.';
      return '<div class="page locked"><b>' + (r.goal ? '👑 ' : '') + '???</b> <span class="muted">' + r.from.length + ' parts. ' + why + '</span></div>';
    }).join('');
  }
  $('book').onclick = function (e) {
    var id = e.target.getAttribute('data-hint');
    if (id && D.buyHint(s, id)) { save(); paint(); }
  };

  /* ---------- header ---------- */
  function paintTop() {
    $('gold').textContent = fmt(s.gold) + ' g';
    $('found').textContent = D.knownList(s).length;
    $('total').textContent = D.RECIPES.length;
    var now = Date.now();
    earnLog = earnLog.filter(function (e) { return now - e[0] < 60000; });
    $('income').textContent = fmt(earnLog.reduce(function (a, e) { return a + e[1]; }, 0)) + ' g / min';
    document.querySelectorAll('.tabs button').forEach(function (b) {
      b.classList.toggle('on', b.dataset.tab === document.body.getAttribute('data-pane'));
    });
  }

  function paint() { paintTop(); paintVat(); paintHouse(); paintBook(); }

  /* ---------- vat canvas ---------- */
  var cv = $('vat'), cx = cv.getContext('2d');
  var bubbles = [];
  function draw(ts) {
    var W = cv.width, H = cv.height, t = ts / 1000;
    cx.clearRect(0, 0, W, H);
    var mix = D.mixRgb(s.vat);
    var liquid = mix || [120, 150, 170];
    var level = 0.25 + 0.6 * (s.vat.length / D.vatSize(s));
    // tub
    var x0 = 60, x1 = W - 60, top = 60, bot = H - 14;
    cx.fillStyle = '#6b4a2f';
    cx.beginPath(); cx.moveTo(x0 - 10, top); cx.lineTo(x1 + 10, top); cx.lineTo(x1 - 10, bot); cx.lineTo(x0 + 10, bot); cx.closePath(); cx.fill();
    for (var k = 0; k < 7; k++) {
      cx.strokeStyle = '#5a3d26'; cx.lineWidth = 2;
      cx.beginPath(); cx.moveTo(x0 - 10 + (x1 - x0 + 20) * k / 6, top); cx.lineTo(x0 + 10 + (x1 - x0 - 20) * k / 6, bot); cx.stroke();
    }
    cx.fillStyle = '#9a9a9a';
    [0.35, 0.75].forEach(function (f) { var y = top + (bot - top) * f; cx.fillRect(x0 - 10 + 20 * f, y - 4, (x1 - x0) + 20 - 40 * f, 7); });
    // liquid surface (an ellipse that rises with each pour)
    var sy = top + 8 + (1 - level) * 30;
    cx.fillStyle = rgb(liquid);
    cx.beginPath(); cx.ellipse(W / 2, sy, (x1 - x0) / 2 + 4, 16, 0, 0, Math.PI * 2); cx.fill();
    cx.strokeStyle = 'rgba(255,255,255,.35)'; cx.lineWidth = 2;
    for (var r = 0; r < 3; r++) {
      var ph = (t * 0.6 + r / 3) % 1;
      cx.beginPath(); cx.ellipse(W / 2 + Math.sin(t + r) * 20, sy, 20 + ph * 80, 4 + ph * 10, 0, 0, Math.PI * 2);
      cx.globalAlpha = 1 - ph; cx.stroke(); cx.globalAlpha = 1;
    }
    if (mix && Math.random() < 0.08) bubbles.push({ x: W / 2 + (Math.random() - 0.5) * 160, y: sy, r: 2 + Math.random() * 4, life: 1 });
    bubbles = bubbles.filter(function (b) { b.y -= 0.6; b.life -= 0.02; return b.life > 0; });
    bubbles.forEach(function (b) {
      cx.globalAlpha = b.life * 0.7; cx.strokeStyle = '#fff'; cx.beginPath(); cx.arc(b.x, b.y, b.r, 0, Math.PI * 2); cx.stroke();
    });
    cx.globalAlpha = 1;
    // rim
    cx.strokeStyle = '#4a321f'; cx.lineWidth = 6;
    cx.beginPath(); cx.ellipse(W / 2, top, (x1 - x0) / 2 + 12, 20, 0, Math.PI, Math.PI * 2); cx.stroke();
    // the dyed bolt lifting out
    if (bolt) {
      bolt.t += 1 / 60;
      var p = Math.min(1, bolt.t / 0.8);
      var by = sy - 10 - p * 50;
      cx.globalAlpha = bolt.t > 2 ? Math.max(0, 1 - (bolt.t - 2)) : 1;
      cx.fillStyle = rgb(bolt.rgb);
      cx.beginPath();
      cx.moveTo(W / 2 - 60, by - 30);
      for (var q = 0; q <= 12; q++) cx.lineTo(W / 2 - 60 + q * 10, by - 30 + Math.sin(q + t * 3) * 3);
      for (q = 12; q >= 0; q--) cx.lineTo(W / 2 - 60 + q * 10, by + 20 + Math.sin(q + t * 3) * 3 + (bolt.rag ? (q % 3) * 4 : 0));
      cx.closePath(); cx.fill();
      cx.fillStyle = '#7a5a3a'; cx.fillRect(W / 2 - 70, by - 36, 140, 6);
      cx.globalAlpha = 1;
      if (bolt.t > 3) bolt = null;
    }
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);

  /* ---------- loop, help, reset ---------- */
  var lastTick = Date.now();
  setInterval(function () {
    var now = Date.now();
    var dt = Math.min(5, (now - lastTick) / 1000);
    lastTick = now;
    var before = s.gold;
    D.tick(s, dt);
    if (s.gold > before) earnLog.push([now, s.gold - before]);
    paint();
  }, 250);
  setInterval(save, 5000);
  window.addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', function () { if (document.hidden) save(); });

  function help() {
    modal('<h2>The Dyer\'s Vat</h2><p>Pour dyes into the vat and dye a bolt of wool. The right mix teaches you a named shade; a wrong one makes a muddy rag and the dye is gone.</p>' +
      '<p><b>Proportions matter.</b> One madder and one weld is Orange. Two madder and one weld is something else.</p>' +
      '<p>The <b>pattern book</b> gives a riddle for every shade whose dyes you know. The vat\'s colour shows you how your mix looks.</p>' +
      '<p>In the <b>dye house</b>, buy fields so dye grows by itself, hire dyers to mix shades you know, and sell bolts. Watch for the colour the market wants.</p>' +
      '<p>Your goal: <b>the King\'s Banner</b>, which needs the great vat.</p>');
  }
  $('btn-help').onclick = help;
  $('btn-reset').onclick = function () {
    if (window.confirm('Start over? Your dye house and pattern book will be wiped.')) {
      localStorage.removeItem(KEY); s = D.newState();
      ['base', 'shelf', 'dyers', 'fields', 'market', 'upgrades'].forEach(function (id) { $(id).innerHTML = ''; });
      bookSig = ''; paint();
    }
  };
  function winScreen() {
    modal('<h2>👑 The King\'s Banner</h2><p>The banner flies over the castle in colours no other dyer could match. You found ' +
      D.knownList(s).length + ' shades in ' + s.stats.tries + ' tries.</p><p>The dye house keeps running if you want to keep going.</p>');
  }

  var away = D.catchUp(s, Date.now());
  paint();
  if (!s.stats.tries && !localStorage.getItem(KEY)) help();
  else if (away.seconds > 60 && away.gold > 0) toast('While you were away: +' + fmt(away.gold) + ' g');
})();
