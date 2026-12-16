/* Bread & Circuses: the page. Wires the rules to the buttons, the scene and the sounds. */
(function () {
  'use strict';

  var R = window.Rules, F = R.FACTIONS;
  var SAVE_KEY = 'bread-circuses-v1';
  var s = null;
  var stakeFrac = 0.1;
  var lastUi = 0, lastSave = 0, lastFrame = 0;
  var resultTimer = null;
  var dirtyLists = true;

  function $(id) { return document.getElementById(id); }
  function fmt(n) { return R.fmt(n); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }

  // ----- save -----

  function save() {
    if (!s) return;
    try {
      var d = JSON.parse(R.serialize(s));
      d.savedAt = Date.now();
      d.ui = { stakeFrac: stakeFrac, sound: Sfx.isOn() };
      localStorage.setItem(SAVE_KEY, JSON.stringify(d));
    } catch (e) { /* private mode */ }
  }

  function load() {
    var text = null;
    try { text = localStorage.getItem(SAVE_KEY); } catch (e) { return null; }
    if (!text) return null;
    var st = R.deserialize(text);
    if (!st) return null;
    var extra = {};
    try { extra = JSON.parse(text); } catch (e) { /* ignore */ }
    if (extra.ui) {
      if (extra.ui.stakeFrac) stakeFrac = extra.ui.stakeFrac;
      if (extra.ui.sound === false) Sfx.setOn(false);
    }
    return { state: st, savedAt: extra.savedAt || Date.now() };
  }

  // ----- modals -----

  function modal(html, buttons, wide) {
    var card = $('modal-card');
    card.className = 'modal-card' + (wide ? ' wide' : '');
    card.innerHTML = html;
    var row = el('div', 'modal-buttons');
    (buttons || [{ text: 'Back to the races', fn: null }]).forEach(function (b) {
      var btn = el('button', 'big' + (b.cls ? ' ' + b.cls : ''), b.text);
      btn.onclick = function () { Sfx.unlock(); closeModal(); if (b.fn) b.fn(); };
      row.appendChild(btn);
    });
    card.appendChild(row);
    $('modal').classList.remove('hidden');
  }
  function closeModal() { $('modal').classList.add('hidden'); }

  var BLURBS = [
    'Tough, scrappy and loud. Their fans throw the best onions.',
    'Old, proud and a little out of breath. Long odds, big dreams.',
    'The people’s favourite. Emperors loved them too.',
    'Old money and marble villas. The Greens’ great rivals.'
  ];

  function choosePatron() {
    var html = '<h2>Pick your faction</h2><p>You will back one faction and run its stable. You can always bet on the others.</p><div class="patron-grid">';
    F.forEach(function (f, i) {
      html += '<button class="patron" data-i="' + i + '" style="--fc:' + f.color + ';--fd:' + f.dark + '">' +
        '<span class="pname">' + f.name + '</span><span class="platin">' + f.latin + '</span><span class="pblurb">' + BLURBS[i] + '</span></button>';
    });
    html += '</div>';
    var card = $('modal-card');
    card.className = 'modal-card wide';
    card.innerHTML = html;
    $('modal').classList.remove('hidden');
    Array.prototype.forEach.call(card.querySelectorAll('.patron'), function (b) {
      b.onclick = function () {
        Sfx.unlock();
        s = R.newState(Number(b.dataset.i));
        Scene.setPatron(s.patron);
        closeModal();
        dirtyLists = true;
        save();
        modal(Story.HELP, [{ text: 'To the races!' }], true);
      };
    });
  }

  // ----- the race cycle -----

  function handle(events) {
    events.forEach(function (e) {
      if (e.type === 'start') {
        Scene.startRace(e.order, s.patron, s.race.seed, R.RACE_SECONDS * 1000, 0);
        Sfx.trumpet();
        setTimeout(function () { Sfx.hoovesStart(); }, 500);
        hideResult();
      } else if (e.type === 'finish') {
        Sfx.hoovesStop();
        Scene.endRace();
        showResult(e);
        dirtyLists = true;
      }
    });
  }

  function showResult(e) {
    var w = F[e.winner];
    var html = '<div class="res-head" style="--fc:' + w.color + ';--fd:' + w.dark + '">The ' + w.name + ' win race ' + R.roman(e.raceNo) + '!</div>';
    var line = '';
    if (e.stake > 0) {
      if (e.payout > 0) {
        html += '<div class="res-win">Your slip pays HS ' + fmt(e.payout) + (e.streak > 1 ? ' · streak ×' + e.streak : '') + (s.ride && s.bet ? ' <span class="muted">(riding on)</span>' : '') + '</div>';
        line = Story.winLine(e.raceNo);
        Sfx.roar(true); Sfx.coins(6);
        Scene.cheer(e.winner);
      } else {
        html += '<div class="res-lose">You lost HS ' + fmt(e.stake) + ' on the ' + F[e.betOn].name + '.</div>';
        line = Story.loseLine(e.raceNo);
        Sfx.roar(false); Sfx.groan();
      }
    } else {
      Sfx.roar(e.winner === s.patron);
    }
    if (e.prize > 0) {
      html += '<div class="res-prize">Your stable takes the purse: HS ' + fmt(e.prize) + '</div>';
      if (!e.payout) Scene.cheer(e.winner);
    }
    if (e.dole) html += '<div class="res-prize">Broke? The grain dole hands you HS ' + R.DOLE + ' and a loaf.</div>';
    if (line) html += '<div class="res-line">' + line + '</div>';
    var box = $('result');
    box.innerHTML = html;
    box.classList.remove('hidden');
    clearTimeout(resultTimer);
    resultTimer = setTimeout(hideResult, (R.BET_SECONDS - 2.5) * 1000);
  }
  function hideResult() { $('result').classList.add('hidden'); }

  // ----- betting -----

  function stakeAmount() {
    var avail = s.coins + (s.bet && !s.bet.streak ? s.bet.amount : 0);
    return Math.floor(avail * stakeFrac);
  }

  function betOn(f) {
    Sfx.unlock();
    if (!R.canBet(s)) return;
    if (s.bet && s.bet.streak > 0) { R.placeBet(s, f); Sfx.click(); render(true); return; }
    var amt = stakeAmount();
    if (amt < 1) return;
    if (R.placeBet(s, f, amt)) { Sfx.coins(2); render(true); }
  }

  // ----- rendering -----

  function renderFactions() {
    var box = $('factions');
    var o = R.odds(s), pub = R.publicChances(s), known = R.knownChances(s);
    var tip = s.race && s.race.tip;
    if (box.children.length !== 4) {
      box.innerHTML = '';
      F.forEach(function (f, i) {
        var b = el('button', 'fcard');
        b.style.setProperty('--fc', f.color); b.style.setProperty('--fd', f.dark);
        b.onclick = function () { betOn(i); };
        box.appendChild(b);
      });
    }
    F.forEach(function (f, i) {
      var b = box.children[i];
      var mine = i === s.patron;
      var v = known[i] * o[i];
      var badges = '';
      if (mine) badges += '<span class="tag you">your stable</span>';
      if (tip && s.race.tipHeard && tip.faction === i) badges += '<span class="tag gossip">' + (tip.kind === 'lame' ? 'lame horse!' : 'secret horse!') + '</span>';
      if (v > 1.0001 && (mine || (s.race.tipHeard))) badges += '<span class="tag good">good odds ×' + v.toFixed(2) + '</span>';
      var chance = mine || (tip && s.race.tipHeard && tip.faction === i)
        ? '<span class="chance">bookies ' + Math.round(pub[i] * 100) + '% · you know ' + Math.round(known[i] * 100) + '%</span>'
        : '<span class="chance">bookies ' + Math.round(pub[i] * 100) + '%</span>';
      b.innerHTML = '<span class="fname">' + f.name + '</span><span class="odds">' + o[i].toFixed(2) + '×</span>' + chance + '<span class="badges">' + badges + '</span>';
      b.classList.toggle('mine', mine);
      b.classList.toggle('picked', !!(s.bet && s.bet.faction === i));
      b.disabled = !R.canBet(s);
    });
    // A nudge when nothing is worth betting on.
    var best = 0;
    F.forEach(function (f, i) { if (i === s.patron || (tip && s.race.tipHeard && tip.faction === i)) best = Math.max(best, known[i] * o[i]); });
    var hint = $('hint');
    if (R.canBet(s) && best <= 1 && !s.bet) {
      hint.textContent = tip && !s.race.tipHeard ? 'Felix has gossip. Listen before you bet.'
        : 'No edge this race: the bookmakers know your stable. Buy an upgrade to open a window of good odds, or wait for Felix.';
      hint.classList.remove('hidden');
    } else hint.classList.add('hidden');
  }

  function renderSlip() {
    var slip = $('slip'), cancel = $('btn-cancel');
    if (s.bet) {
      var o = R.canBet(s) ? R.odds(s)[s.bet.faction] : s.race.odds[s.bet.faction];
      var txt = (s.bet.streak ? '<b>Riding ×' + s.bet.streak + ':</b> ' : 'Your slip: ') + 'HS ' + fmt(s.bet.amount) + ' on the <b>' + F[s.bet.faction].name + '</b> at ' + o.toFixed(2) + '× → pays HS ' + fmt(Math.floor(s.bet.amount * o));
      slip.innerHTML = txt;
      cancel.textContent = s.bet.streak ? 'Bank it' : 'Take back';
      cancel.classList.toggle('hidden', !R.canBet(s));
    } else {
      slip.innerHTML = R.canBet(s) ? 'No bet yet. Tap a faction to bet <b>HS ' + fmt(stakeAmount()) + '</b>.' : 'No bet on this race.';
      cancel.classList.add('hidden');
    }
    $('v-stake').textContent = 'HS ' + fmt(stakeAmount());
    Array.prototype.forEach.call(document.querySelectorAll('.chip'), function (c) {
      c.classList.toggle('active', Number(c.dataset.frac) === stakeFrac);
    });
  }

  function renderRaceLine() {
    var line = 'Race ' + R.roman(s.raceNo) + ' · ';
    if (s.phase === 'betting') line += 'betting closes in ' + Math.ceil(s.phaseLeft) + ' s';
    else {
      var lap = Math.min(7, 1 + Math.floor((R.RACE_SECONDS - s.phaseLeft) / R.RACE_SECONDS * 7.6));
      line += 'lap ' + R.roman(lap) + ' of VII';
    }
    $('race-line').textContent = line;
  }

  function renderFelix() {
    var tip = s.race && s.race.tip;
    var b = $('felix');
    if (!tip || s.phase !== 'betting') { b.classList.add('hidden'); return; }
    b.classList.remove('hidden');
    b.classList.toggle('heard', s.race.tipHeard);
    $('felix-text').textContent = s.race.tipHeard ? '“' + Story.tipLine(tip, F[tip.faction].name) + '”' : 'Felix the tout is waving at you… tap to listen.';
  }

  function row(icon, name, sub, owned, costText, can, fn, extraCls) {
    var r = el('div', 'item' + (extraCls ? ' ' + extraCls : ''));
    r.innerHTML = '<span class="icon">' + icon + '</span><span class="info"><span class="iname">' + name + (owned ? ' <span class="owned">' + owned + '</span>' : '') + '</span><span class="isub">' + sub + '</span></span>';
    var b = el('button', 'buy', costText);
    b.disabled = !can;
    b.onclick = function () { Sfx.unlock(); if (fn()) { Sfx.buy(); dirtyLists = true; render(true); } };
    r.appendChild(b);
    return r;
  }

  function renderLists() {
    // Stable
    var L = R.patronLevel(s);
    var gap = L - s.form;
    var rivals = R.rivalsOf(s.patron).map(function (f) { return F[f].name + ' ' + s.rivals[f].toFixed(1); }).join(', ');
    $('form-note').innerHTML = 'Your stable: level <b>' + L + '</b>. The bookmakers think <b>' + s.form.toFixed(1) + '</b>' +
      (gap > 0.3 ? ' <span class="edge">(they are ' + gap.toFixed(1) + ' behind: bet!)</span>' : ' (they have caught up)') +
      '.<br>Rivals: ' + rivals + '.';
    var sl = $('stable-list'); sl.innerHTML = '';
    R.STABLE.forEach(function (u) {
      var c = R.stableCost(s, u.id);
      sl.appendChild(row(u.icon, u.name, '+' + u.levels + ' level' + (u.levels > 1 ? 's' : '') + '. ' + u.text, s.stable[u.id] || '', 'HS ' + fmt(c), s.coins >= c, function () { return R.buyStable(s, u.id); }));
    });
    var xl = $('extras-list'); xl.innerHTML = '';
    R.EXTRAS.forEach(function (u) {
      var maxed = R.extraMaxed(s, u.id);
      var c = R.extraCost(s, u.id);
      var owned = u.max ? (s.extras[u.id] ? s.extras[u.id] + '/' + u.max : '') : (s.extras[u.id] ? '✓' : '');
      xl.appendChild(row(u.icon, u.name, u.text, owned, maxed ? 'Done' : 'HS ' + fmt(c), !maxed && s.coins >= c, function () { return R.buyExtra(s, u.id); }, maxed ? 'done' : ''));
    });
    $('scribe-box').classList.toggle('hidden', !s.extras.scribe);
    $('auto-on').checked = s.auto.on;
    $('auto-frac').value = String(s.auto.frac);

    // City
    var cl = $('city-list'); cl.innerHTML = '';
    var shown = 0;
    R.CITY.forEach(function (c, i) {
      var cost = R.cityCost(s, c.id);
      if (i > 0 && s.city[R.CITY[i - 1].id] === 0 && s.city[c.id] === 0 && cost > s.coins * 4) { return; }
      shown++;
      var rate = R.cityRateOf(s, c.id);
      cl.appendChild(row(c.icon, c.name, c.text + (rate ? ' Earns HS ' + fmt(rate) + '/s.' : ''), s.city[c.id] || '', 'HS ' + fmt(cost), s.coins >= cost, function () { return R.buyCity(s, c.id); }));
    });

    // Honours
    var hl = $('honors-list'); hl.innerHTML = '';
    R.TITLES.forEach(function (t, i) {
      var have = i <= s.title, next = i === s.title + 1;
      var c = R.titleCost(s, i);
      var sub = t.text + (i > 0 ? ' Prize ×' + t.prize + ', bookmaker margin ' + Math.round(t.margin * 100) + '%.' : '');
      if (t.id === 'emperor') sub = t.text + ' You win.';
      hl.appendChild(row(i === 4 ? '👑' : ['🧑‍🌾', '🐴', '📜', '⚖️'][i], t.name, sub, have ? '✓' : '', have ? 'Done' : 'HS ' + fmt(c), next && s.coins >= c, function () {
        var ok = R.buyTitle(s);
        if (ok && s.won) setTimeout(showWin, 300);
        return ok;
      }, have ? 'done' : (next ? '' : 'locked')));
    });
    var tot = Math.max(0, s.fromBets) + s.fromPrizes + s.fromCity;
    $('tally').innerHTML = '<h3 class="sub">Your record</h3>' +
      '<p>Dynasty ' + R.roman(s.dynasty + 1) + ' · Race ' + R.roman(s.raceNo) + ' · your faction won ' + s.wins + ' · best streak ×' + s.bestStreak + '</p>' +
      '<p>Profit from bets: HS ' + fmt(s.fromBets) + '<br>Purses won: HS ' + fmt(s.fromPrizes) + '<br>From the city: HS ' + fmt(s.fromCity) + '</p>' +
      (tot > 0 ? '<p class="muted">Betting brought in ' + Math.round(100 * Math.max(0, s.fromBets) / tot) + '% of everything.</p>' : '') +
      '<p><button id="btn-reset" class="small">Start over</button></p>';
    $('btn-reset').onclick = function () {
      modal('<h2>Start over?</h2><p>Your stable, shops and titles will be gone.</p>', [
        { text: 'Yes, start over', cls: 'danger', fn: function () { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* */ } s = null; choosePatron(); } },
        { text: 'Keep playing' }
      ]);
    };
    dirtyLists = false;
  }

  // Cheap refresh of buy buttons without rebuilding the lists.
  function refreshAffordable() {
    Array.prototype.forEach.call(document.querySelectorAll('.item button.buy'), function (b) {
      var txt = b.textContent;
      if (txt.indexOf('HS ') !== 0) return;
      // Re-render if an item just became affordable or unaffordable.
      var cost = parseCost(txt.slice(3));
      var can = s.coins >= cost && !b.parentNode.classList.contains('locked');
      if (b.disabled === can) dirtyLists = true;
    });
  }
  var WORDS = { thousand: 1e3, million: 1e6, billion: 1e9, trillion: 1e12, quadrillion: 1e15, quintillion: 1e18,
    sextillion: 1e21, septillion: 1e24, octillion: 1e27, nonillion: 1e30, decillion: 1e33 };
  function parseCost(t) {
    var parts = t.split(' ');
    var v = Number(parts[0].replace(/,/g, ''));
    if (parts[1] && WORDS[parts[1]]) v *= WORDS[parts[1]];
    return v;
  }

  function renderHistory() {
    var h = $('history');
    h.innerHTML = '<span class="lbl">Last winners</span>' + s.history.map(function (w) {
      return '<span class="dot" style="background:' + F[w].color + ';border-color:' + F[w].dark + '" title="' + F[w].name + '"></span>';
    }).join('');
  }

  function render(force) {
    if (!s) return;
    $('v-coins').textContent = fmt(s.coins);
    var inc = R.incomePerSecond(s);
    $('v-income').textContent = inc > 0 ? '+HS ' + fmt(inc) + '/s from the city' : '';
    $('v-title').textContent = R.TITLES[s.title].name + (s.dynasty ? ' · Dynasty ' + R.roman(s.dynasty + 1) : '');
    $('ride').checked = s.ride;
    renderRaceLine();
    renderFactions();
    renderSlip();
    renderFelix();
    renderHistory();
    refreshAffordable();
    if (dirtyLists || force) renderLists();
  }

  // ----- win -----

  function showWin() {
    var n = s.dynasty;
    modal('<h2>Ave, Imperator!</h2><p>The Praetorian Guard counts your sesterces, 25,000 for every guardsman, and hands you the Empire. ' +
      'The first thing you do is build a bigger Circus.</p><p>Race ' + R.roman(s.raceNo) + '. Best streak ×' + s.bestStreak + '. ' +
      'Betting brought in HS ' + fmt(s.fromBets) + '.</p><p>Found a new dynasty: everything costs and pays 100 times more. Your scribe, your practice track and Felix come with you, so it goes faster.</p>', [
      { text: 'Found Dynasty ' + R.roman(n + 2), fn: function () { s = R.newDynasty(s); dirtyLists = true; save(); render(true); } },
      { text: 'Keep watching the races' }
    ], true);
  }

  // ----- loop -----

  function loop(now) {
    var dt = lastFrame ? Math.min(1, (now - lastFrame) / 1000) : 0;
    lastFrame = now;
    if (s && $('modal').classList.contains('hidden')) {
      handle(R.tick(s, dt));
      if (now - lastUi > 200) { lastUi = now; render(false); }
      if (now - lastSave > 5000) { lastSave = now; save(); }
    }
    requestAnimationFrame(loop);
  }

  // ----- wiring -----

  function wire() {
    Array.prototype.forEach.call(document.querySelectorAll('.chip'), function (c) {
      c.onclick = function () { stakeFrac = Number(c.dataset.frac); Sfx.click(); render(true); };
    });
    $('btn-cancel').onclick = function () { if (R.cancelBet(s)) { Sfx.coins(2); render(true); } };
    $('ride').onchange = function (e) { s.ride = e.target.checked; };
    $('felix').onclick = function () { Sfx.unlock(); if (R.hearTip(s)) { Sfx.click(); render(true); } };
    $('auto-on').onchange = function (e) { s.auto.on = e.target.checked; };
    $('auto-frac').onchange = function (e) { s.auto.frac = Number(e.target.value); };
    $('btn-help').onclick = function () { modal(Story.HELP, null, true); };
    $('btn-sound').onclick = function () {
      Sfx.unlock(); Sfx.setOn(!Sfx.isOn());
      $('btn-sound').textContent = Sfx.isOn() ? '🔊' : '🔈';
    };
    Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (t) {
      t.onclick = function () {
        Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (x) { x.classList.toggle('active', x === t); });
        ['stable', 'city', 'honors'].forEach(function (id) { $('tab-' + id).classList.toggle('hidden', id !== t.dataset.tab); });
        dirtyLists = true; render(true);
      };
    });
    document.addEventListener('keydown', function (e) {
      if (!s || !$('modal').classList.contains('hidden')) return;
      if (e.key >= '1' && e.key <= '4') betOn(Number(e.key) - 1);
    });
    document.addEventListener('pointerdown', function () { Sfx.unlock(); }, { once: true });
    document.addEventListener('visibilitychange', function () { if (document.hidden) save(); });
    window.addEventListener('pagehide', save);
  }

  function start() {
    wire();
    var loaded = load();
    Scene.init($('scene'), F, loaded ? loaded.state.patron : 2);
    $('btn-sound').textContent = Sfx.isOn() ? '🔊' : '🔈';
    if (loaded) {
      s = loaded.state;
      var away = (Date.now() - loaded.savedAt) / 1000;
      if (away > 60) {
        var r = R.catchUp(s, away);
        if (r.races > 0 || r.gained > 0) {
          modal('<h2>Welcome back</h2><p>While you were away, ' + r.races + ' races were run' +
            (s.extras.scribe ? ' and your scribe won ' + r.betsWon + ' bets' : '') + '.</p><p>Your purse changed by <b>HS ' + fmt(r.gained) + '</b>.</p>' +
            (r.seconds >= R.OFFLINE_CAP_SECONDS ? '<p class="muted">(Only the first 8 hours count.)</p>' : ''));
        }
      }
      if (s.phase === 'racing' && s.race.order) {
        Scene.startRace(s.race.order, s.patron, s.race.seed, R.RACE_SECONDS * 1000, (R.RACE_SECONDS - s.phaseLeft) * 1000);
      }
      render(true);
    } else {
      choosePatron();
    }
    requestAnimationFrame(loop);
  }

  start();
})();
