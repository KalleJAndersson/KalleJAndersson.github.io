/*
 * The Peasant's Bargain: page and input code.
 */
(function () {
  'use strict';

  var G = window.RiceGame;
  var STORY = window.RiceStory;
  var Store = window.RiceStorage;

  var GRAIN_GRAMS = 0.025;               // one grain of rice weighs about 25 mg
  var WORLD_HARVEST_TONNES = 5.2e8;      // roughly the world's yearly rice harvest
  var LOG_LIMIT = 80;

  var state;
  var tab = 'court';
  var buyMult = '1';
  var shopSignature = '';
  var lastSave = 0;
  var freshStart = false;

  var $ = function (id) { return document.getElementById(id); };
  // tells the guided start (js/guide.js) what the player just did
  function emit(type, data) { if (window.PeasantGuide) window.PeasantGuide.event(type, data); }

  // ---------- number formatting ----------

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

  function weight(grains) {
    var g = grains * GRAIN_GRAMS;
    if (g < 1) return 'a pinch';
    if (g < 1000) return Math.round(g) + ' g';
    if (g < 1e6) return (g / 1000).toFixed(g < 1e4 ? 1 : 0) + ' kg';
    return fmt(g / 1e6) + ' tonnes';
  }

  // ---------- chronicle ----------

  function addLog(text) {
    state.log.unshift({ t: Date.now(), text: text });
    if (state.log.length > LOG_LIMIT) state.log.length = LOG_LIMIT;
    renderLog();
  }

  function renderLog() {
    var ol = $('log');
    ol.innerHTML = '';
    state.log.forEach(function (entry) {
      var li = document.createElement('li');
      li.textContent = entry.text;
      ol.appendChild(li);
    });
  }

  function say(text) {
    var b = $('king-line');
    b.textContent = text;
    b.classList.remove('pop');
    void b.offsetWidth; // restart the animation
    b.classList.add('pop');
  }

  // ---------- board ----------

  var cells = [];

  function buildBoard() {
    var board = $('board');
    board.innerHTML = '';
    cells = [];
    // Rank 8 at the top, rank 1 at the bottom; square 1 is bottom left.
    for (var rank = 7; rank >= 0; rank--) {
      for (var file = 0; file < 8; file++) {
        var n = rank * 8 + file + 1;
        var cell = document.createElement('div');
        cell.className = 'cell ' + ((rank + file) % 2 === 0 ? 'dark' : 'light');
        var pile = document.createElement('div');
        pile.className = 'pile';
        var size = 14 + 76 * ((n - 1) / 63);
        pile.style.width = size + '%';
        pile.style.height = size + '%';
        var label = document.createElement('span');
        label.className = 'num';
        label.textContent = n;
        cell.appendChild(pile);
        cell.appendChild(label);
        cell.title = 'Square ' + n + ': ' + fmt(G.grainsOnSquare(n)) + ' grains (' + weight(G.grainsOnSquare(n)) + '), ' +
          STORY.sizeText(G.grainsOnSquare(n));
        board.appendChild(cell);
        cells[n] = cell;
      }
    }
  }

  function renderBoard() {
    var next = G.nextSquare(state);
    for (var n = 1; n <= G.SQUARES; n++) {
      var c = cells[n];
      var claimed = n <= state.claimed;
      c.classList.toggle('claimed', claimed);
      c.classList.toggle('next', n === next && !state.finished);
    }
  }

  // ---------- shop ----------

  function currentList() {
    if (tab === 'fields') return G.FIELDS;
    if (tab === 'kingdom') return G.WORKS;
    return G.COURTIERS;
  }

  var HINTS = {
    court: 'Courtiers earn royal favor every second. The king fills a square only when he is in a good enough mood.',
    fields: 'Your own paddies. They grow a little rice every second, even when the king is sulking.',
    kingdom: 'The king can only pay what is in his granary. Make his realm richer, so he can keep paying you.',
    patrons: 'Court requests. Grant the ones you like: each raises your standing with that patron for a lasting bonus. Turn down the rest.'
  };

  function revealedItems() {
    var list = currentList();
    return list.filter(function (it, i) { return G.isRevealed(state, it, i, list); });
  }

  // How many of an item the current buy setting would buy, and the total cost.
  function bulk(item) {
    var want = buyMult === 'max' ? Infinity : Number(buyMult);
    var owned = state.owned[item.id];
    var count = 0, total = 0;
    while (count < want) {
      var c = G.itemCost(item, owned + count, state);
      if (total + c > state.grain) {
        if (count === 0) total = c;
        break;
      }
      total += c;
      count++;
      if (count > 1000) break;
    }
    if (buyMult !== 'max' && count < want) {
      // Show the full price of the batch, even if it cannot be afforded yet.
      total = 0;
      for (var k = 0; k < want; k++) total += G.itemCost(item, owned + k, state);
      count = want;
      return { count: count, cost: total, ok: false };
    }
    return { count: Math.max(count, 1), cost: total, ok: count > 0 };
  }

  // ---------- patrons (choices instead of one straight line) ----------

  function buildPatrons() {
    var shop = $('shop');
    shop.innerHTML = '';
    var reqs = state.requests;
    if (!reqs.length) shop.insertAdjacentHTML('beforeend', '<p class="tab-hint">No requests right now. Another one comes along soon.</p>');
    reqs.forEach(function (r, i) {
      var p = G.findPatron(r.patron), lvl = state.patrons[p.id] || 0;
      var row = document.createElement('div');
      row.className = 'item request';
      row.innerHTML = '<span class="icon">' + p.icon + '</span>' +
        '<span class="info"><span class="name">' + p.name + ' asks</span>' +
        '<span class="desc">' + r.ask + '</span>' +
        '<span class="rate">Standing ' + lvl + ' → ' + (lvl + 1) + ': ' + p.text + '</span></span>' +
        '<span class="req-buttons"><button class="grant">' + (r.res === 'grain' ? '🍚 ' : '👑 ') + fmt(r.cost) + '</button>' +
        '<button class="no small" title="Turn it down">✕</button></span>';
      row.querySelector('.grant').addEventListener('click', function () { grant(i); });
      row.querySelector('.no').addEventListener('click', function () { G.dismissRequest(state, i); shopSignature = ''; render(); });
      shop.appendChild(row);
    });
    var st = document.createElement('div');
    st.className = 'patron-row';
    st.innerHTML = G.PATRONS.map(function (p) {
      var l = state.patrons[p.id] || 0, pips = '';
      for (var k = 0; k < G.PATRON_MAX; k++) pips += k < l ? '●' : '○';
      return '<span class="patron" title="' + p.name + ': ' + p.text + ' per standing">' + p.icon + '<small>' + pips + '</small></span>';
    }).join('');
    shop.appendChild(st);
    $('tab-hint').textContent = HINTS.patrons;
  }

  function grant(i) {
    var r = state.requests[i];
    var lvl = G.grantRequest(state, i);
    if (!lvl) { say('You cannot pay for that yet.'); return; }
    var p = G.findPatron(r.patron);
    addLog(p.icon + ' You granted ' + p.name.replace('The ', 'the ') + ': ' + r.ask.toLowerCase() + '. Standing ' + lvl + ' (' + p.text + ').');
    if (lvl >= G.PATRON_MAX) say(p.name + ' will speak for you at every feast. A clever peasant has friends.');
    emit('patron', { id: p.id });
    shopSignature = '';
    render();
  }

  function buildShop() {
    if (tab === 'patrons') { buildPatrons(); return; }
    var shop = $('shop');
    shop.innerHTML = '';
    revealedItems().forEach(function (item) {
      var row = document.createElement('button');
      row.className = 'item';
      row.dataset.id = item.id;
      row.innerHTML =
        '<span class="icon">' + item.icon + '</span>' +
        '<span class="info"><span class="name">' + item.name + ' <span class="owned"></span></span>' +
        '<span class="desc">' + item.text + '</span>' +
        '<span class="rate"></span></span>' +
        '<span class="cost"></span>';
      row.addEventListener('click', function () { buyItem(item); });
      shop.appendChild(row);
    });
    $('tab-hint').textContent = HINTS[tab];
  }

  function renderShop() {
    if (tab === 'patrons') {
      var psig = 'p:' + JSON.stringify(state.requests) + JSON.stringify(state.patrons);
      if (psig !== shopSignature) { shopSignature = psig; buildShop(); }
      var btns = $('shop').querySelectorAll('.grant');
      state.requests.forEach(function (r, i) { if (btns[i]) btns[i].disabled = state[r.res] < r.cost; });
      return;
    }
    var sig = tab + ':' + revealedItems().map(function (i) { return i.id; }).join(',');
    if (sig !== shopSignature) { shopSignature = sig; buildShop(); }
    var rows = $('shop').children;
    for (var i = 0; i < rows.length; i++) {
      var row = rows[i];
      var item = G.findItem(row.dataset.id);
      var b = bulk(item);
      row.querySelector('.owned').textContent = state.owned[item.id] ? '×' + state.owned[item.id] : '';
      var rate;
      if (item.mult) rate = 'Royal harvest ×' + item.mult;
      else if (tab === 'court') rate = '+' + fmt(item.rate) + ' favor/s each';
      else rate = '+' + fmt(item.rate) + ' rice/s each';
      row.querySelector('.rate').textContent = rate;
      row.querySelector('.cost').textContent = (b.count > 1 ? '×' + b.count + ' ' : '') + '🍚 ' + fmt(b.cost);
      row.classList.toggle('cant', !b.ok);
    }
  }

  function buyItem(item) {
    var b = bulk(item);
    if (!b.ok) return;
    var bought = 0;
    for (var i = 0; i < b.count; i++) {
      if (!G.buy(state, item.id)) break;
      bought++;
    }
    if (bought) emit('buy', { id: item.id });
    if (bought && item.mult && !state.flags.seen[item.id]) {
      state.flags.seen[item.id] = true;
      var ev = STORY.EVENTS[item.id];
      if (ev) addLog(ev);
    }
    render();
  }

  // ---------- actions ----------

  function onBow(e) {
    var f = G.bow(state);
    if (state.bows === 1) addLog(STORY.EVENTS.firstBow);
    floatText('+' + fmt(f) + ' 👑', e);
    render();
    emit('bow');
  }

  function floatText(text, e) {
    var btn = $('btn-bow');
    var span = document.createElement('span');
    span.className = 'float';
    span.textContent = text;
    var r = btn.getBoundingClientRect();
    var x = e && e.clientX ? e.clientX - r.left : r.width / 2;
    span.style.left = x + 'px';
    btn.appendChild(span);
    setTimeout(function () { span.remove(); }, 900);
  }

  function onClaim() {
    if (state.offer) { showOffer(); return; }
    var res = G.claim(state);
    if (res.ok) afterClaims([res.square]);
    render();
    if (res.ok) emit('claim', { square: res.square });
  }

  function afterClaims(squares) {
    squares.forEach(function (n) {
      var line = STORY.SQUARE_LINES[n];
      if (line && line.king) say(line.king);
      if (line && line.log) addLog(line.log);
      var g = G.grainsOnSquare(n);
      if (STORY.sizeIndex(g) > STORY.sizeIndex(g / 2)) {
        addLog('Square ' + n + ' alone holds ' + STORY.sizeText(g) + '.');
      }
      if (STORY.homeFor(n) !== STORY.homeFor(n - 1)) {
        addLog('Your home grows: ' + STORY.homeFor(n).name.charAt(0).toLowerCase() + STORY.homeFor(n).name.slice(1) + '.');
      }
      var cell = cells[n];
      cell.classList.remove('flash');
      void cell.offsetWidth;
      cell.classList.add('flash');
    });
    if (state.finished) showEnding();
  }

  // ---------- main render ----------

  function render() {
    var fps = G.favorPerSecond(state);
    var gps = G.grainPerSecond(state);
    var hps = G.harvestPerSecond(state);

    $('v-grain').textContent = fmt(state.grain);
    $('v-grain-sub').textContent = weight(state.grain) + (gps ? ' · +' + fmt(gps) + '/s' : '');
    $('v-favor').textContent = fmt(state.favor);
    $('v-favor-sub').textContent = fps ? '+' + fmt(fps) + '/s' : 'Bow to earn favor';
    $('v-granary').textContent = fmt(state.granary);
    $('v-granary-sub').textContent = weight(state.granary) + ' · harvest +' + fmt(hps) + '/s';

    var btn = $('btn-claim');
    var info = $('claim-info');
    var shown = state.finished ? state.claimed : G.nextSquare(state);
    var sg = G.grainsOnSquare(shown);
    $('square-size').textContent = 'Square ' + shown + ': ' + weight(sg) + ', ' + STORY.sizeText(sg) + '.';
    if (state.finished) {
      btn.textContent = state.mercy ? 'You took the crown' : 'The board is full';
      btn.disabled = true;
      info.innerHTML = '';
    } else if (state.offer) {
      btn.textContent = 'The king has an offer for you';
      btn.disabled = false;
      info.innerHTML = '<span>The king will not pay another square until you answer.</span>';
      if ($('modal').classList.contains('hidden')) showOffer();
    } else {
      var n = G.nextSquare(state);
      var grains = G.grainsOnSquare(n);
      var favorNeed = G.favorForSquare(n, state);
      var c = G.canClaim(state);
      btn.textContent = 'Claim square ' + n + ': ' + fmt(grains) + (grains === 1 ? ' grain' : ' grains');
      btn.disabled = !c.ok;
      var favorOk = state.favor >= favorNeed;
      var granOk = state.granary >= grains;
      info.innerHTML =
        '<span class="' + (favorOk ? 'ok' : 'no') + '">👑 ' + fmt(favorNeed) + ' favor</span>' +
        '<span class="' + (granOk ? 'ok' : 'no') + '">🏛️ granary must hold ' + fmt(grains) + ' (' + weight(grains) + ')</span>';
      if (c.why === 'granary' && !state.flags.works) {
        state.flags.works = true;
        addLog(STORY.EVENTS.granaryEmpty);
        say('The granary is... empty? Treasurer! TREASURER!');
      }
    }

    $('tab-kingdom').classList.toggle('hidden', !state.flags.works);
    var pOpen = G.patronsOpen(state);
    $('tab-patrons').classList.toggle('hidden', !pOpen);
    var affordable = state.requests.filter(function (r) { return state[r.res] >= r.cost; }).length;
    $('req-count').textContent = pOpen && affordable ? affordable : '';
    if (pOpen && !state.flags.seen.patrons) {
      state.flags.seen.patrons = true;
      addLog('🎭 Word of your bargain spreads through the palace. The Queen, the Merchant, the Astronomer, the General and the Jester all want something from you. See the Patrons tab.');
    }
    var autoOk = G.autoClaimUnlocked(state);
    $('auto-wrap').classList.toggle('hidden', !autoOk);
    $('auto-claim').checked = !!state.flags.autoClaim;

    var leg = $('legacy');
    leg.classList.toggle('hidden', state.legacy === 0);
    var king = G.findKing(state.king);
    leg.textContent = 'Dynasty ' + (state.legacy + 1) + ' · ' + king.name + ' · everything ×' + Math.pow(2, state.legacy) +
      (state.heirlooms.length ? ' · ' + state.heirlooms.map(function (id) { return G.findHeirloom(id).icon; }).join('') : '');
    leg.title = state.heirlooms.map(function (id) { var h = G.findHeirloom(id); return h.name + ': ' + h.text; }).join('\n');
    var kp = document.querySelector('.portrait.king');
    if (king.icon === '🤴') RiceArt.head(kp, '🤴'); else { kp.textContent = king.icon; kp.dataset.who = ''; }
    RiceArt.head(document.querySelector('.portrait.peasant'), 'farmer');
    kp.title = king.name + '. ' + king.text;

    var home = STORY.homeFor(state.claimed);
    $('home').innerHTML = '<span class="home-icon">' + home.icon + '</span> ' + home.name;
    renderBoard();
    renderShop();
  }

  // ---------- modal ----------

  function modal(title, bodyHtml, buttons) {
    $('modal-title').textContent = title;
    $('modal-body').innerHTML = bodyHtml;
    var wrap = $('modal-buttons');
    wrap.innerHTML = '';
    buttons.forEach(function (b) {
      var el = document.createElement('button');
      el.textContent = b.label;
      if (b.primary) el.className = 'primary';
      el.addEventListener('click', function () {
        closeModal();
        if (b.action) b.action();
      });
      wrap.appendChild(el);
    });
    $('modal').classList.remove('hidden');
  }

  function closeModal() { $('modal').classList.add('hidden'); }

  // The whole game as a strip of pictures: what a new player sees first.
  var STRIP = '<div class="pic-strip" data-qs-keep>' +
    '<div class="pic-step"><span class="pic">🙇</span><b>Bow</b></div><i>➜</i>' +
    '<div class="pic-step"><span class="pic">👑</span><b>Favor</b></div><i>➜</i>' +
    '<div class="pic-step"><span class="pic">♟️</span><b>Claim</b></div><i>➜</i>' +
    '<div class="pic-step"><span class="pic">🍚</span><b>Rice ×2</b></div><i>➜</i>' +
    '<div class="pic-step goal"><span class="pic">🤴</span><b>Square 64</b></div></div>';

  // A new player meets the picture first, then the hand shows the way (js/guide.js).
  function showWelcome() {
    $('splash').classList.remove('hidden');
    $('btn-splash').onclick = function () { $('splash').classList.add('hidden'); };
  }

  function showMenu() {
    modal('Menu', STRIP +
      '<div class="pic-rows" data-qs-keep>' +
      '<div><span>🙇 ➜ 👑</span>Bow to the king for favor.</div>' +
      '<div><span>👑 ➜ ♟️</span>Enough favor? Claim the next square.</div>' +
      '<div><span>🍚 ×2</span>Every square holds twice the rice.</div>' +
      '<div><span>🗣️ 🌾</span>Buy courtiers (favor) and fields (rice).</div>' +
      '<div><span>🏛️</span>Later: build up the kingdom so it can pay.</div>' +
      '</div>' +
      '<button class="g-replay" data-qs-keep id="btn-replay">👆 Show me again (guided start)</button>' +
      '<p>The game saves by itself every few seconds, and keeps going for up to 8 hours while you are away.</p>',
      [
        { label: 'Save now', action: function () { save(); addLog('Game saved.'); } },
        { label: 'Start over', action: confirmReset },
        { label: 'Back to the game', primary: true }
      ]);
    $('btn-replay').addEventListener('click', function () {
      closeModal();
      if (window.PeasantGuide) window.PeasantGuide.restart();
    });
  }

  function confirmReset() {
    modal('Start over?', '<p>This deletes your save, including your dynasty. It cannot be undone.</p>', [
      { label: 'Yes, delete everything', action: function () {
        Store.clear();
        state = G.newState(0);
        addLog(STORY.EVENTS.welcome);
        say('A chess match? Against a rice farmer? Very well.');
        save();
        render();
        if (window.PeasantGuide) window.PeasantGuide.restart();
      } },
      { label: 'Cancel', primary: true }
    ]);
  }

  // ---------- the king's offers ----------

  function showOffer() {
    var o = G.findOffer(state.offer);
    if (!o) return;
    say(o.king);
    var body = '<p class="offer-king">“' + o.king + '”</p><ul class="offer-choices">' +
      o.choices.map(function (c) { return '<li><b>' + c.label + ':</b> ' + c.text + '</li>'; }).join('') +
      '</ul><p class="offer-note">You cannot change your mind later.</p>';
    modal('Square ' + o.square + ': ' + o.title, body, o.choices.map(function (c, i) {
      return { label: c.label, primary: i === 1, action: function () { answer(i); } };
    }));
  }

  function answer(i) {
    var res = G.answerOffer(state, i);
    if (!res.ok) return;
    var line = res.offer.title + ': you chose "' + res.choice.label + '".';
    if (res.won === true) { line += ' You won the rematch! Favor ×3.'; say('Checkmate? AGAIN? Who taught you this game?'); }
    else if (res.won === false) { line += ' The king won. Your favor and half your rice are gone.'; say('Checkmate! Ha! Now we are even, peasant.'); }
    addLog(line);
    save();
    render();
    if (state.finished) showEnding();
  }

  function showEnding() {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    if (state.mercy) {
      modal('The merciful peasant',
        '<p>You stop at square ' + state.claimed + ' and take the crown. The king cries with relief, ' +
        'and the people sing about the peasant who could have taken everything, and did not.</p>' +
        '<p>Found a new dynasty to play again with everything doubled.</p>',
        [
          { label: 'Admire the board' },
          { label: 'Found a new dynasty', primary: true, action: newDynasty }
        ]);
      return;
    }
    var total = 18446744073709551615; // 2^64 - 1
    var tonnes = total * GRAIN_GRAMS / 1e6;
    var years = Math.round(tonnes / WORLD_HARVEST_TONNES);
    var minutes = Math.round((Date.now() - state.startedAt) / 60000);
    modal('The king is out of rice',
      '<p>All sixty-four squares are full: <b>18,446,744,073,709,551,615</b> grains of rice.</p>' +
      '<p>That is about <b>' + fmt(tonnes) + ' tonnes</b>, or roughly <b>' + years.toLocaleString('en-US') +
      ' years</b> of the whole world\'s rice harvest today.</p>' +
      '<p>The king keeps his word and hands you the crown. It took you ' + minutes + ' minutes.</p>' +
      '<p>Found a new dynasty to play again with everything doubled.</p>',
      [
        { label: 'Admire the board' },
        { label: 'Found a new dynasty', primary: true, action: newDynasty }
      ]);
  }

  // Founding a dynasty: pick an heirloom to keep, then pick the next king.
  function newDynasty() {
    var hs = G.heirloomChoices(state);
    if (!hs.length) { pickKing(null); return; }
    modal('Choose an heirloom',
      '<p>Your heirs keep one family treasure from this reign, forever. Pick one:</p><ul class="offer-choices">' +
      hs.map(function (h) { return '<li>' + h.icon + ' <b>' + h.name + ':</b> ' + h.text + '</li>'; }).join('') + '</ul>',
      hs.map(function (h) { return { label: h.icon + ' ' + h.name, action: function () { pickKing(h.id); } }; }));
  }

  function pickKing(heirloom) {
    var ks = G.kingChoices(state);
    modal('Who is the next king?',
      '<p>A new king sits on the throne. Which king will your heir challenge to chess?</p><ul class="offer-choices">' +
      ks.map(function (k) { return '<li>' + k.icon + ' <b>' + k.name + ':</b> ' + k.text + '</li>'; }).join('') + '</ul>',
      ks.map(function (k) { return { label: k.icon + ' ' + k.name, action: function () { foundDynasty(heirloom, k.id); } }; }));
  }

  function foundDynasty(heirloom, king) {
    var log = state.log;
    state = G.startDynasty(state, heirloom, king);
    state.log = log;
    addLog(STORY.EVENTS.newDynasty);
    var k = G.findKing(state.king);
    addLog(k.name + ' takes the throne. ' + k.text + (heirloom ? ' Your family keeps ' + G.findHeirloom(heirloom).name + '.' : ''));
    say('You again? Fine. One grain. What could go wrong?');
    save();
    render();
  }

  // ---------- saving and time ----------

  function save() {
    Store.save(G.serialize(state));
    lastSave = Date.now();
  }

  function load() {
    var text = Store.load();
    var loaded = null;
    if (text) {
      try { loaded = G.deserialize(text); } catch (e) { loaded = null; }
    }
    if (!loaded) {
      state = G.newState(0);
      addLog(STORY.EVENTS.welcome);
      say('A chess match? Against a rice farmer? Very well.');
      freshStart = true;
      return;
    }
    state = loaded;
    say(lastKingLine());
    var before = snapshot();
    reportAway(G.catchUp(state, Date.now()), before);
  }

  function lastKingLine() {
    for (var n = state.claimed; n >= 1; n--) {
      var line = STORY.SQUARE_LINES[n];
      if (line && line.king) return line.king;
    }
    return 'A chess match? Against a rice farmer? Very well.';
  }

  function snapshot() {
    return { grain: state.grain, favor: state.favor, claimed: state.claimed };
  }

  // Applies a long gap (closed tab, sleeping laptop) and tells the player what happened.
  function reportAway(seconds, before) {
    if (seconds < 30) return;
    var mins = Math.round(seconds / 60);
    var parts = [];
    if (state.grain > before.grain) parts.push('+' + fmt(state.grain - before.grain) + ' rice');
    if (state.favor > before.favor) parts.push('+' + fmt(state.favor - before.favor) + ' favor');
    if (state.claimed > before.claimed) parts.push((state.claimed - before.claimed) + ' squares paid');
    addLog(STORY.EVENTS.awayPrefix + ' (' + (mins < 1 ? 'under a minute' : mins + ' min') + '): ' +
      (parts.length ? parts.join(', ') : 'nothing much happened') + '.');
  }

  // ---------- visitors ----------

  var nextVisitorAt = Date.now() + 30000 + Math.random() * 30000;
  var visitorEl = null;

  function spawnVisitor() {
    var v = G.pickVisitor();
    var el = document.createElement('button');
    el.className = 'visitor';
    el.textContent = v.icon;
    el.title = v.name;
    el.setAttribute('aria-label', v.name + ': click it!');
    el.style.left = (10 + Math.random() * 70) + '%';
    el.style.top = (10 + Math.random() * 70) + '%';
    el.addEventListener('click', function () {
      var out = G.catchVisitor(state, v.id);
      var gain = out.favor ? ' (+' + fmt(out.favor) + ' favor)' : out.grain ? ' (+' + fmt(out.grain) + ' rice)' : '';
      addLog('A ' + v.name + ' ' + v.text + gain + '.');
      toast(v.icon + ' ' + v.name + gain);
      removeVisitor();
      render();
    });
    $('board-wrap').appendChild(el);
    visitorEl = el;
    setTimeout(function () { if (visitorEl === el) removeVisitor(); }, 13000);
  }

  function removeVisitor() {
    if (visitorEl) visitorEl.remove();
    visitorEl = null;
  }

  function renderBoosts() {
    var parts = [];
    if (state.boosts.favor > 0) parts.push('🎉 Favor ×7 · ' + Math.ceil(state.boosts.favor) + 's');
    if (state.boosts.harvest > 0) parts.push('🌧️ Harvest ×10 · ' + Math.ceil(state.boosts.harvest) + 's');
    if (state.boosts.bow > 0) parts.push('🃏 Bows ×20 · ' + Math.ceil(state.boosts.bow) + 's');
    $('boosts').textContent = parts.join('   ');
  }

  // ---------- achievements ----------

  var toastTimer = null;
  function toast(text) {
    var t = $('toast');
    t.textContent = text;
    t.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.add('hidden'); }, 3500);
  }

  function checkAchievements() {
    G.checkAchievements(state).forEach(function (a) {
      addLog('Achievement: ' + a.icon + ' ' + a.name + ' (' + a.text + ') Favor +2%.');
      toast('🏆 ' + a.name);
    });
    $('btn-trophies').textContent = '🏆 ' + Object.keys(state.achievements).length;
  }

  function showTrophies() {
    var n = Object.keys(state.achievements).length;
    modal('Achievements (' + n + ' of ' + G.ACHIEVEMENTS.length + ')',
      '<p>Each achievement adds 2% favor, and your family keeps them in every dynasty. Right now: favor ×' +
      G.achieveMult(state).toFixed(2) + '.</p><ul class="trophies">' +
      G.ACHIEVEMENTS.map(function (a) {
        var got = !!state.achievements[a.id];
        return '<li class="' + (got ? 'got' : 'not') + '">' + (got ? a.icon : '❔') + ' <b>' + a.name + '</b> ' + a.text + '</li>';
      }).join('') + '</ul>',
      [{ label: 'Back to the game', primary: true }]);
  }

  function tick() {
    var now = Date.now();
    if (!document.hidden && !visitorEl && now > nextVisitorAt) {
      spawnVisitor();
      nextVisitorAt = now + 60000 + Math.random() * 90000;
    }
    var dt = (now - state.lastTick) / 1000;
    if (dt > 10) {
      var before = snapshot();
      var claimedBefore = state.claimed;
      reportAway(G.catchUp(state, now), before);
      if (state.claimed > claimedBefore) afterClaimsQuiet(claimedBefore);
    } else {
      G.advance(state, dt);
      state.lastTick = now;
      var got = G.autoClaim(state);
      if (got.length) afterClaims(got);
    }
    render();
    renderBoosts();
    checkAchievements();
    if (now - lastSave > 10000) save();
  }

  function afterClaimsQuiet(from) {
    var list = [];
    for (var n = from + 1; n <= state.claimed; n++) list.push(n);
    afterClaims(list);
  }

  // ---------- wiring ----------

  function wire() {
    $('btn-bow').addEventListener('click', onBow);
    $('btn-claim').addEventListener('click', onClaim);
    $('btn-menu').addEventListener('click', showMenu);
    $('btn-trophies').addEventListener('click', showTrophies);
    $('auto-claim').addEventListener('change', function (e) {
      state.flags.autoClaim = e.target.checked;
    });
    document.querySelectorAll('.tab').forEach(function (t) {
      t.addEventListener('click', function () {
        tab = t.dataset.tab;
        emit('tab', { tab: tab });
        document.querySelectorAll('.tab').forEach(function (o) { o.classList.toggle('active', o === t); });
        render();
      });
    });
    document.querySelectorAll('.mult').forEach(function (m) {
      m.addEventListener('click', function () {
        buyMult = m.dataset.mult;
        document.querySelectorAll('.mult').forEach(function (o) { o.classList.toggle('active', o === m); });
        render();
      });
    });
    document.addEventListener('keydown', function (e) {
      if (e.repeat || !$('modal').classList.contains('hidden') || !$('splash').classList.contains('hidden')) return;
      if (e.key === ' ' || e.key === 'b') { e.preventDefault(); onBow(); }
      if (e.key === 'c' || e.key === 'Enter') { e.preventDefault(); onClaim(); }
    });
    document.addEventListener('visibilitychange', function () { if (document.hidden) save(); });
    window.addEventListener('beforeunload', save);
  }

  buildBoard();
  load();
  wire();
  renderLog();
  render();
  setInterval(tick, 100);
  if (freshStart) showWelcome();   // js/guide.js starts the hand after it

  // Handy for testing in the browser console; also read by js/guide.js.
  window.peasantsBargain = { get state() { return state; }, get tab() { return tab; }, save: save, render: render };
})();
