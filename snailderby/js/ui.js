/*
 * Page rendering and input for The Mossbrook Snail Derby.
 */
(function () {
  'use strict';
  var R = window.SnailRules, Sound = window.SnailSound, Scene = window.SnailScene, Store = window.SnailStorage;

  var state = null;
  var tab = 'shop';
  var pairPick = [];        // snail ids picked for breeding
  var lastFrame = 0, lastPaint = 0, lastSave = 0;
  var cardKey = '', panelKey = '';
  var log = [];             // recent race lines for the notebook

  function $(id) { return document.getElementById(id); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // ----- numbers -----

  var NAMES = ['million', 'billion', 'trillion', 'quadrillion', 'quintillion', 'sextillion', 'septillion', 'octillion', 'nonillion', 'decillion'];
  function fmt(n) {
    if (!isFinite(n)) return '∞';
    if (n < 0) return '-' + fmt(-n);
    if (n < 10 && n % 1 !== 0) return n.toFixed(1);
    if (n < 1e6) return Math.floor(n).toLocaleString('en-US');
    var k = Math.floor(Math.log10(n) / 3) - 2;
    if (k >= NAMES.length) return n.toExponential(2);
    var v = n / Math.pow(1000, k + 2);
    return (v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : v.toFixed(0)) + ' ' + NAMES[k];
  }
  function fmtRate(n) { return n < 10 ? n.toFixed(2) : fmt(n); }
  function fmtOdds(o) { return '×' + (o < 10 ? o.toFixed(1) : o.toFixed(0)); }

  // ----- save -----

  function save() {
    state.savedAt = Date.now();
    Store.save(R.serialize(state));
    Store.save(JSON.stringify({ sound: Sound.isOn() }), 'snailDerby.prefs');
  }

  function load() {
    var text = Store.load(), s = null;
    if (text) { try { s = R.deserialize(text); } catch (e) { s = null; } }
    var fresh = !s;
    if (!s) s = R.newState();
    state = s;
    try {
      var prefs = JSON.parse(Store.load('snailDerby.prefs') || '{}');
      if (prefs.sound === false) Sound.setOn(false);
    } catch (e) { /* ignore */ }
    if (fresh) {
      showModal('Welcome to Mossbrook', '<p>Every few seconds the village snails race down five mossy lanes, and the frog bookie takes bets in garden seeds.</p>' +
        '<p>The frog sets the odds from each snail\'s <b>speed</b> alone and keeps a little for himself, so betting blind loses seeds over time. ' +
        'But snails have favourite weather and good and bad days. Learn those, and you can beat the frog.</p>' +
        '<p>Your own snail, <b>Pebble</b> 🎀, races too and wins purses when it places. Breed faster snails, buy licenses for bigger meets, and one day win <b>the Moonlight Derby</b>.</p>' +
        '<p class="muted">Pretend seeds only. No real money, nothing to buy.</p>', [{ text: 'Let\'s race!', primary: true }]);
    } else if (s.savedAt) {
      var away = (Date.now() - s.savedAt) / 1000;
      if (away > 60) {
        var got = R.offline(s, away);
        if (got >= 1) showModal('Welcome back', '<p>While you were away your stable ran practice heats and earned <b>🌱 ' + fmt(got) + '</b> seeds.</p>', [{ text: 'Lovely', primary: true }]);
      }
    }
  }

  // ----- toasts and modal -----

  function toast(text, kind) {
    var el = document.createElement('div');
    el.className = 'toast ' + (kind || '');
    el.innerHTML = text;
    $('toasts').appendChild(el);
    setTimeout(function () { el.classList.add('out'); }, 2600);
    setTimeout(function () { el.remove(); }, 3200);
  }

  function showModal(title, body, buttons) {
    $('modal-title').textContent = title;
    $('modal-body').innerHTML = body;
    var box = $('modal-buttons');
    box.innerHTML = '';
    (buttons || [{ text: 'OK', primary: true }]).forEach(function (b) {
      var el = document.createElement('button');
      el.textContent = b.text;
      if (b.primary) el.className = 'primary';
      el.onclick = function () { $('modal').classList.add('hidden'); if (b.action) b.action(); };
      box.appendChild(el);
    });
    $('modal').classList.remove('hidden');
  }

  // ----- events from the rules -----

  function handle(events) {
    events.forEach(function (e) {
      var race = state.race;
      if (e.type === 'start') { Sound.bell(); cardKey = ''; }
      else if (e.type === 'finish') {
        var res = e.result, w = race.runners[res.winner];
        var line = '#' + race.no + ' ' + R.TRACK_INFO[race.track].icon + ' ' + esc(w.name) + (w.own ? ' 🎀' : '') + ' won at ' + fmtOdds(w.odds);
        if (res.bet) {
          if (res.bet.won) {
            toast('🎉 ' + esc(w.name) + ' wins! You get <b>🌱 ' + fmt(res.bet.pay) + '</b>', 'good');
            Sound.win(res.bet.pay >= res.bet.stake * 5);
            line += '. Your bet paid ' + fmt(res.bet.pay);
            banner('🎉 +' + fmt(res.bet.pay));
          } else {
            toast(esc(w.name) + ' wins. Your snail was slower today' + (res.bet.pay ? ' (Grandma gives back ' + fmt(res.bet.pay) + ')' : '') + '.');
            Sound.lose();
            line += '. Your bet lost';
          }
        } else banner(esc(w.name) + ' wins!');
        if (res.purse) {
          toast('🎀 Your snail came ' + ['first', 'second', 'third'][res.ownPlace - 1] + '! Purse <b>🌱 ' + fmt(res.purse) + '</b>', 'good');
          Sound.purse();
          line += '. Purse ' + fmt(res.purse);
        }
        log.unshift(line);
        if (log.length > 30) log.pop();
        cardKey = ''; panelKey = '';
      } else if (e.type === 'hatch') {
        toast('🐣 An egg hatched: <b>' + esc(e.snail.name) + '</b>, speed ' + fmt(e.snail.genes), 'good');
        Sound.hatch(); panelKey = '';
      } else if (e.type === 'allowance') {
        toast('🧺 The neighbours chipped in ' + fmt(e.amount) + ' seeds. Seeds never run out in Mossbrook.');
      } else if (e.type === 'paddock') { cardKey = ''; panelKey = ''; banner(''); }
      else if (e.type === 'derby') {
        Sound.fanfare();
        setTimeout(function () {
          showModal('🌕 Moonlight Derby champion!', '<p>Under a full moon and a thousand fireflies, <b>' + esc(R.championSnail(state) ? R.championSnail(state).name : 'your snail') + '</b> crossed the line first.</p>' +
            '<p>The whole of Mossbrook is singing. The frog bookie tips his hat.</p>' +
            '<p>You can keep racing as long as you like. When you are ready, hold a <b>Festival of Shells</b> (in the Notebook) to start a new season with golden shells that make every win bigger.</p>',
            [{ text: 'Hooray!', primary: true }]);
        }, 900);
      }
    });
  }

  var bannerTimer = null;
  function banner(text) {
    var el = $('banner');
    if (!text) { el.classList.add('hidden'); return; }
    el.innerHTML = text;
    el.classList.remove('hidden');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(function () { el.classList.add('hidden'); }, 2400);
  }

  // ----- the race card -----

  function renderCard() {
    var race = state.race;
    var key = race.no + race.phase + (state.bet ? state.bet.runner + ':' + state.bet.stake : '-') + Object.keys(state.owned).filter(function (k) { return state.owned[k]; }).join() + state.streak;
    if (key === cardKey) return;
    cardKey = key;
    var tip = R.knows(state, 'tip') ? R.bestValue(state) : null;
    var html = '';
    race.runners.forEach(function (r, i) {
      var cls = 'runner';
      if (state.bet && state.bet.runner === i) cls += ' picked';
      if (race.order && race.phase !== 'paddock' && race.phase === 'done' && race.order[0] === i) cls += ' winner';
      if (r.own) cls += ' own';
      var likes = (r.own || R.knows(state, 'pref')) ? R.TRACK_INFO[r.pref].icon : '<span class="q" title="Buy the Form Book to see">?</span>';
      var mood = (r.own || R.knows(state, 'mood')) ? R.moodInfo(r.mood).icon : '<span class="q" title="Hire the Snail Whisperer to see">?</span>';
      var match = (r.own || R.knows(state, 'pref')) && r.pref === race.track ? ' match' : '';
      html += '<button class="' + cls + '" data-i="' + i + '" role="listitem"' + (race.phase !== 'paddock' ? ' disabled' : '') + '>' +
        '<span class="lane">' + (i + 1) + '</span>' +
        '<span class="shell" style="--h:' + r.hue + '"></span>' +
        '<span class="who"><span class="name">' + esc(r.name) + (r.own ? ' <span class="badge">yours</span>' : '') + (tip && tip.index === i && tip.value > 1 ? ' <span class="star" title="The old tortoise likes this bet">⭐</span>' : '') + '</span>' +
        '<span class="facts">speed ' + fmt(r.speed) + ' · <span class="likes' + match + '">likes ' + likes + '</span> · ' + mood + '</span></span>' +
        '<span class="odds">' + fmtOdds(r.odds) + '</span>' +
        '</button>';
    });
    $('card').innerHTML = html;
  }

  function renderRaceBar() {
    var race = state.race, t = R.TIERS[race.tier], tr = R.TRACK_INFO[race.track];
    var when = race.phase === 'paddock' ? 'Bell in ' + Math.ceil(race.t) + ' s' : race.phase === 'racing' ? 'They\'re off!' : 'Next race soon';
    $('race-info').innerHTML = '<b>' + t.icon + ' ' + t.name + '</b> · race ' + race.no + ' · ' + tr.icon + ' ' + tr.name + ' track<br><span class="when">' + when + '</span>';
    $('btn-bell').disabled = race.phase !== 'paddock';
  }

  function renderStake() {
    var cap = R.betCap(state), amount = R.stakeFor(state, state.stakeFrac);
    document.querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('active', Number(c.dataset.frac) === state.stakeFrac); });
    $('stake-info').innerHTML = 'Tap a snail to bet <b>🌱 ' + fmt(amount) + '</b>' + (amount >= cap ? ' <span class="muted">(the frog takes at most ' + fmt(cap) + ' here)</span>' : '');
    var b = state.bet, race = state.race;
    if (b) {
      var r = race.runners[b.runner];
      var pays = Math.floor(b.stake * r.odds * R.payoutMult(state) * R.streakMult(state));
      $('bet-info').innerHTML = 'Your bet: <b>🌱 ' + fmt(b.stake) + '</b> on ' + esc(r.name) + '. Pays <b>' + fmt(pays) + '</b> if it wins.' +
        (race.phase === 'paddock' ? ' <button id="btn-cancel" class="link">Take it back</button>' : '');
      var c = $('btn-cancel');
      if (c) c.onclick = function () { R.cancelBet(state); cardKey = ''; Sound.chip(); };
    } else {
      $('bet-info').innerHTML = state.streak > 0 ? '🔥 ' + state.streak + ' wins in a row: next win pays ×' + R.streakMult(state).toFixed(1) + ' more.' : '<span class="muted">No bet on this race.</span>';
    }
    $('toad-row').classList.toggle('hidden', !state.owned.toad);
    $('toad').checked = !!state.autoBet;
  }

  function renderTop() {
    $('v-seeds').textContent = fmt(state.seeds);
    var inc = R.incomePerSecond(state);
    var bits = ['+' + fmtRate(inc) + ' a second from your stable'];
    if (state.shells) bits.push('🐚 ' + state.shells + ' golden shells');
    if (state.season > 1) bits.push('season ' + state.season);
    $('v-sub').textContent = bits.join(' · ');
    $('btn-sound').textContent = Sound.isOn() ? '🔔' : '🔕';
  }

  // ----- side panels -----

  function renderPanels() {
    var key = tab + '|' + Math.floor(state.seeds).toString().length + '|' + Object.keys(state.owned).filter(function (k) { return state.owned[k]; }).length +
      '|' + state.stable.length + state.eggs.map(function (e) { return e.races; }).join() + '|' + state.unlocked + state.tier + state.champion + pairPick.join() + '|' + state.stats.races;
    if (key === panelKey && tab !== 'shop' && tab !== 'stable' && tab !== 'meets') return;
    panelKey = key;
    if (tab === 'shop') renderShop();
    else if (tab === 'stable') renderStable();
    else if (tab === 'meets') renderMeets();
    else renderNotebook();
  }

  function renderShop() {
    var el = $('panel-shop');
    var list = R.UPGRADES.filter(function (u) { return !state.owned[u.id]; });
    var shown = list.slice(0, 5);
    var html = '<p class="hint">Upgrades for your stable and your notebook.</p>';
    shown.forEach(function (u) {
      var can = R.canBuy(state, u.id);
      html += '<div class="item"><span class="item-icon">' + u.icon + '</span><span class="item-text"><b>' + u.name + '</b><br><span class="muted">' + u.text + '</span></span>' +
        '<button class="buy" data-up="' + u.id + '"' + (can ? '' : ' disabled') + '>🌱 ' + fmt(u.cost) + '</button></div>';
    });
    if (list.length > shown.length) html += '<p class="muted small">' + (list.length - shown.length) + ' more to discover…</p>';
    var owned = R.UPGRADES.filter(function (u) { return state.owned[u.id]; });
    if (owned.length) html += '<p class="owned">' + owned.map(function (u) { return '<span title="' + esc(u.name + ': ' + u.text) + '">' + u.icon + '</span>'; }).join(' ') + '</p>';
    if (el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; }
  }

  function renderStable() {
    var el = $('panel-stable');
    var best = R.TIERS[state.unlocked];
    var html = '<p class="hint">' + state.stable.length + ' snail' + (state.stable.length === 1 ? '' : 's') + ' and ' + state.eggs.length + ' egg' + (state.eggs.length === 1 ? '' : 's') + ' in ' + R.slots(state) + ' hutches. Rivals at ' + best.name + ' run about speed ' + fmt(best.rival) + '.</p>';
    var sorted = state.stable.slice().sort(function (a, b) { return b.genes - a.genes; });
    sorted.forEach(function (sn) {
      var racing = state.champion === sn.id, picked = pairPick.indexOf(sn.id) >= 0;
      html += '<div class="snail' + (racing ? ' racing' : '') + (picked ? ' picked' : '') + '">' +
        '<span class="shell" style="--h:' + sn.hue + '"></span>' +
        '<span class="item-text"><b>' + esc(sn.name) + '</b> <span class="muted small">gen ' + sn.gen + '</span><br>' +
        '<span class="muted">speed ' + fmt(sn.genes) + ' · likes ' + R.TRACK_INFO[sn.pref].icon + ' · +' + fmtRate(R.snailIncome(state, sn)) + '/s</span></span>' +
        '<span class="snail-buttons">' +
        (racing ? '<button class="small on" data-race="none">🎀 Racing</button>' : '<button class="small" data-race="' + sn.id + '">Race it</button>') +
        (state.owned.burrow ? '<button class="small' + (picked ? ' on' : '') + '" data-pair="' + sn.id + '">💞</button>' : '') +
        (state.stable.length > 1 ? '<button class="small ghost" data-free="' + sn.id + '" title="Let it go back to the garden">🍃</button>' : '') +
        '</span></div>';
    });
    state.eggs.forEach(function (e) {
      html += '<div class="snail egg"><span class="egg-icon">🥚</span><span class="item-text"><b>' + (e.wild ? 'Wild egg' : 'Egg of ' + esc(e.parents.join(' × '))) + '</b><br><span class="muted">hatches after ' + e.races + ' more race' + (e.races === 1 ? '' : 's') + '</span></span></div>';
    });
    html += '<div class="stable-actions">';
    if (state.owned.burrow) {
      var a = R.findSnail(state, pairPick[0]), b = R.findSnail(state, pairPick[1]);
      var canPair = a && b && R.canBreed(state, a, b);
      html += '<button id="btn-breed"' + (canPair ? '' : ' disabled') + '>💞 Pair the two picked (🌱 ' + fmt(R.breedCost(state)) + ')</button>';
    }
    html += '<button id="btn-egg"' + (R.freeSlots(state) > 0 && state.seeds >= R.marketCost(state) ? '' : ' disabled') + '>🥚 Buy a wild egg, about speed ' + fmt(R.marketGenes(state)) + ' (🌱 ' + fmt(R.marketCost(state)) + ')</button>';
    html += '</div>';
    if (state.owned.burrow) html += '<p class="muted small">Pick two snails with 💞, then pair them. An egg is usually a little faster than its parents, but never faster than the bloodlines around your best meet allow (speed ' + fmt(R.bloodline(state)) + ' now).</p>';
    if (R.freeSlots(state) <= 0) html += '<p class="muted small">All hutches are full. Let a slow snail go back to the garden 🍃 or buy another hutch.</p>';
    if (el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; }
    var bb = $('btn-breed');
    if (bb) bb.onclick = function () { if (R.breed(state, pairPick[0], pairPick[1])) { pairPick = []; Sound.buy(); toast('🥚 An egg is warming in the hutch.'); panelKey = ''; } };
    $('btn-egg').onclick = function () { if (R.buyEgg(state)) { Sound.buy(); toast('🥚 You bring home a wild egg.'); panelKey = ''; } };
  }

  function renderMeets() {
    var el = $('panel-meets');
    var html = '<p class="hint">Bigger meets: faster rivals, bigger bets and purses.</p>';
    R.TIERS.forEach(function (t, i) {
      var status;
      if (i <= state.unlocked) status = state.tier === i ? '<button class="small on" disabled>Racing here</button>' : '<button class="small" data-tier="' + i + '">Race here</button>';
      else if (i === state.unlocked + 1) status = '<button class="small" data-license="1"' + (R.canLicense(state) ? '' : ' disabled') + '>License 🌱 ' + fmt(t.license) + '</button>';
      else status = '<span class="muted small">🔒</span>';
      html += '<div class="item' + (i > state.unlocked + 1 ? ' locked' : '') + '"><span class="item-icon">' + t.icon + '</span><span class="item-text"><b>' + t.name + '</b><br>' +
        '<span class="muted">rivals ~' + fmt(t.rival) + ' · bets up to ' + fmt(t.cap) + ' · purse ' + fmt(t.purse) + '</span></span>' + status + '</div>';
    });
    if (el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; }
  }

  function renderNotebook() {
    var el = $('panel-notebook'), st = state.stats;
    var ret = st.staked ? Math.round(100 * st.returned / st.staked) : 0;
    var html = '<div class="stats"><div><b>' + st.races + '</b><span>races</span></div><div><b>' + st.wins + '/' + st.bets + '</b><span>bets won</span></div>' +
      '<div><b>' + (st.staked ? ret + '%' : '–') + '</b><span>of stakes back</span></div><div><b>' + fmt(st.purses) + '</b><span>purses</span></div></div>';
    html += '<details class="how"><summary>How the odds work</summary><p>The frog sets odds from <b>speed</b> only, as if every snail were average, and pays about 15% less than fair. Bet blind and you get back about 85 seeds for every 100 over time.</p>' +
      '<p>But a snail on its favourite track is about 30% stronger, and a perky one 25% stronger (a grumpy one 20% weaker; on its least favourite track 25% weaker). The frog ignores both. That is your edge. The ⭐ marks the bet with the best value by what you know, not always the likeliest winner.</p></details>';
    var shells = R.shellsFor(state.earned);
    html += '<h3>🐚 Festival of Shells</h3>';
    if (R.canFestival(state)) {
      html += '<p>Hold a festival to start a new season. You keep one snail and gain <b>' + shells + ' golden shells</b> (every shell: +5% to wins, purses and stable). Everything else starts over.</p><button id="btn-festival">🎉 Hold the festival</button>';
    } else {
      html += '<p class="muted">Win 1 trillion seeds in a season to hold a festival. This season: ' + fmt(state.earned) + '.</p>';
    }
    html += '<h3>Recent races</h3><ol class="log">' + (log.length ? log.map(function (l) { return '<li>' + l + '</li>'; }).join('') : '<li class="muted">No races yet.</li>') + '</ol>';
    html += '<p class="small"><button id="btn-reset" class="link">Start over from scratch</button></p>';
    el.innerHTML = html;
    var fb = $('btn-festival');
    if (fb) fb.onclick = function () {
      var champ = R.championSnail(state) || state.stable[0];
      showModal('Festival of Shells', '<p>The village gathers for a festival of lanterns and seed cake. You will keep <b>' + esc(champ.name) + '</b> and gain <b>' + shells + ' 🐚</b>.</p><p>Seeds, meets, upgrades, eggs and your other snails start over, and after all that seed cake ' + esc(champ.name) + ' will be a bit out of practice (speed ' + fmt(Math.max(9, Math.sqrt(champ.genes))) + ').</p>',
        [{ text: 'Not yet' }, { text: 'Celebrate', primary: true, action: function () { state = R.festival(state, champ.id); pairPick = []; log = []; cardKey = panelKey = ''; save(); Sound.fanfare(); } }]);
    };
    $('btn-reset').onclick = function () {
      showModal('Start over?', '<p>This wipes your seeds, snails, shells and everything else.</p>', [{ text: 'Keep playing', primary: true }, { text: 'Wipe it', action: function () { Store.clear(); state = R.newState(); log = []; cardKey = panelKey = ''; save(); } }]);
    };
  }

  // ----- input -----

  function bind() {
    $('card').addEventListener('click', function (ev) {
      var btn = ev.target.closest('.runner');
      if (!btn || btn.disabled) return;
      Sound.unlock();
      var i = Number(btn.dataset.i);
      if (state.bet && state.bet.runner === i) { R.cancelBet(state); Sound.chip(); cardKey = ''; return; }
      if (R.placeBet(state, i, R.stakeFor(state, state.stakeFrac))) { Sound.bet(); cardKey = ''; }
      else toast('No seeds to bet right now.');
    });
    document.querySelectorAll('.chip').forEach(function (c) {
      c.onclick = function () {
        Sound.unlock(); Sound.chip();
        state.stakeFrac = Number(c.dataset.frac);
        // move an open bet to the new stake
        if (state.bet && state.race.phase === 'paddock') { var i = state.bet.runner; R.cancelBet(state); R.placeBet(state, i, R.stakeFor(state, state.stakeFrac)); }
        cardKey = '';
      };
    });
    $('btn-bell').onclick = function () { Sound.unlock(); handle(R.ringBell(state)); };
    $('toad').onchange = function () { state.autoBet = $('toad').checked; };
    $('btn-sound').onclick = function () { Sound.setOn(!Sound.isOn()); if (Sound.isOn()) Sound.chip(); save(); };
    document.querySelectorAll('.tab').forEach(function (t) {
      t.onclick = function () {
        tab = t.dataset.tab;
        document.querySelectorAll('.tab').forEach(function (x) { x.classList.toggle('active', x === t); });
        ['shop', 'stable', 'meets', 'notebook'].forEach(function (p) { $('panel-' + p).classList.toggle('hidden', p !== tab); });
        panelKey = '';
      };
    });
    document.querySelector('.side-col').addEventListener('click', function (ev) {
      var b = ev.target.closest('button');
      if (!b || b.disabled) return;
      Sound.unlock();
      if (b.dataset.up) { if (R.buy(state, b.dataset.up)) { Sound.buy(); var u = R.findUpgrade(b.dataset.up); toast(u.icon + ' ' + u.name + '!', 'good'); cardKey = ''; } }
      else if (b.dataset.race) { R.setChampion(state, b.dataset.race === 'none' ? null : Number(b.dataset.race)); Sound.chip(); toast(b.dataset.race === 'none' ? 'Your snails rest. Only the betting for now.' : 'Racing from the next race.'); }
      else if (b.dataset.pair) {
        var id = Number(b.dataset.pair), k = pairPick.indexOf(id);
        if (k >= 0) pairPick.splice(k, 1); else { pairPick.push(id); if (pairPick.length > 2) pairPick.shift(); }
        Sound.chip();
      } else if (b.dataset.free) {
        var sn = R.findSnail(state, Number(b.dataset.free));
        if (sn) showModal('Let ' + sn.name + ' go?', '<p>' + esc(sn.name) + ' will slide happily back into the garden, freeing a hutch.</p>', [{ text: 'Keep', primary: true }, { text: 'Let it go 🍃', action: function () { R.release(state, sn.id); pairPick = []; panelKey = ''; } }]);
      } else if (b.dataset.tier) { R.setTier(state, Number(b.dataset.tier)); cardKey = ''; toast('Off to ' + R.TIERS[state.tier].name + '!'); }
      else if (b.dataset.license) {
        if (R.license(state)) { Sound.fanfare(); R.setTier(state, state.unlocked); cardKey = ''; toast(R.TIERS[state.unlocked].icon + ' Welcome to ' + R.TIERS[state.unlocked].name + '!', 'good'); }
      }
      panelKey = '';
    });
    document.addEventListener('keydown', function (ev) {
      if (!$('modal').classList.contains('hidden')) return;
      if (ev.key >= '1' && ev.key <= '5') { var btn = document.querySelector('.runner[data-i="' + (Number(ev.key) - 1) + '"]'); if (btn) btn.click(); }
      else if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); $('btn-bell').click(); }
    });
    document.addEventListener('visibilitychange', function () { if (document.hidden) save(); });
    window.addEventListener('pagehide', save);
  }

  // ----- loop -----

  function frame(now) {
    var dt = lastFrame ? (now - lastFrame) / 1000 : 0;
    lastFrame = now;
    if (dt > 5) { R.offline(state, dt); dt = 0; }   // the tab slept: the stable kept earning
    if (dt > 0) handle(R.tick(state, Math.min(dt, 1)));
    Scene.draw(state, now / 1000);
    if (now - lastPaint > 100) {
      lastPaint = now;
      renderTop(); renderRaceBar(); renderCard(); renderStake(); renderPanels();
    }
    if (now - lastSave > 5000) { lastSave = now; save(); }
    requestAnimationFrame(frame);
  }

  load();
  Scene.init($('scene'));
  bind();
  window.snailState = function () { return state; };   // handy for the console and screenshots
  requestAnimationFrame(frame);
})();
