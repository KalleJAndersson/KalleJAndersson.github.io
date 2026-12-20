/* Odd Duck Out Party: en spelares mobil. Går med i rummet, visar fyra stora
 * färgknappar när det är dags att rösta och visar poängen efteråt. */
(function (root) {
  'use strict';
  var UP = root.UP, U = root.PartyUI, $ = U.$, esc = U.esc;

  var box = null, net = null, me = null, st = null, endAt = 0, clockT = null, lastKey = '';

  function pidOf() {
    var k = 'uddaut.pid', v = '';
    try { v = sessionStorage.getItem(k); } catch (e) { /* privat läge */ }
    if (!v) { v = Math.random().toString(36).slice(2, 12); try { sessionStorage.setItem(k, v); } catch (e) { /* privat läge */ } }
    return v;
  }
  function saved(key, def) { try { return localStorage.getItem(key) || def; } catch (e) { return def; } }
  function store(key, v) { try { localStorage.setItem(key, v); } catch (e) { /* privat läge */ } }

  function screen(html, cls) {
    box.className = 'party phone ' + (cls || '');
    box.innerHTML = html;
    box.onclick = null;
  }
  function msg(icon, title, text, extra) {
    screen('<div class="pmsg"><div class="big-ic">' + icon + '</div><h2>' + esc(title) + '</h2>' +
      (text ? '<p>' + esc(text) + '</p>' : '') + (extra || '') + '</div>');
  }

  // ---------- gå med ----------
  function showJoin(code, err) {
    var avatar = saved('uddaut.avatar', UP.AVATARS[Math.floor(Math.random() * UP.AVATARS.length)]);
    screen('<div class="pjoin"><a class="back" href="./">← Meny</a><h1 class="logo small">' + U.LOGO + '</h1>' +
      '<label class="lbl" for="p-code">Rumskod</label>' +
      '<input id="p-code" class="codein" maxlength="4" autocomplete="off" autocapitalize="characters" placeholder="ABCD" value="' + esc(code || saved('uddaut.code', '')) + '">' +
      '<label class="lbl" for="p-name">Ditt namn</label>' +
      '<input id="p-name" class="namein" maxlength="12" autocomplete="nickname" placeholder="Namn" value="' + esc(saved('uddaut.name', '')) + '">' +
      '<div class="lbl">Välj ett djur</div><div class="avs">' + UP.AVATARS.map(function (a) {
        return '<button class="avpick' + (a === avatar ? ' on' : '') + '" data-av="' + a + '" aria-label="Djur ' + a + '">' + a + '</button>';
      }).join('') + '</div>' +
      '<button class="pstart" id="p-go">Gå med ▶</button><p class="err">' + esc(err || '') + '</p></div>');
    box.onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.av) {
        avatar = b.dataset.av;
        Array.prototype.forEach.call(box.querySelectorAll('.avpick'), function (o) { o.classList.toggle('on', o === b); });
      } else if (b.id === 'p-go') {
        U.sound.unlock();
        var c = UP.cleanCode($('p-code').value), n = UP.cleanName($('p-name').value);
        if (c.length !== 4) { box.querySelector('.err').textContent = 'Rumskoden har 4 bokstäver.'; return; }
        if (!n) { box.querySelector('.err').textContent = 'Skriv ditt namn.'; return; }
        store('uddaut.code', c); store('uddaut.name', n); store('uddaut.avatar', avatar);
        connect(c, n, avatar);
      }
    };
    if (code && saved('uddaut.name', '')) $('p-go').focus();
  }

  function connect(code, name, avatar) {
    msg('📡', 'Går med i ' + code + '…', 'Ett ögonblick.');
    if (net) net.close();
    var opened = false;
    net = root.Net.join(code, {
      open: function () { opened = true; net.send({ t: 'hello', pid: pidOf(), name: name, avatar: avatar }); },
      message: onMessage,
      closed: function () {
        msg('🔌', 'Tappade kontakten', 'Tryck för att gå med igen.', '<button class="pstart" id="p-rejoin">Gå med igen</button>');
        box.onclick = function (e) { if (e.target.id === 'p-rejoin') connect(code, name, avatar); };
      },
      error: function (type) {
        if (type === 'peer-unavailable') showJoin(code, 'Hittar inget rum ' + code + '. Kolla storskärmen.');
        else if (!opened) showJoin(code, 'Kunde inte ansluta (' + type + '). Kolla internet och försök igen.');
      }
    });
  }

  function onMessage(m) {
    if (m.t === 'welcome') { me = m.pid; U.sound.join(); return; }
    if (m.t === 'full') { showJoin('', 'Rummet är fullt (' + UP.MAX_PLAYERS + ' spelare).'); return; }
    if (m.t === 'state') { st = m; endAt = Date.now() + (m.left || 0) * 1000; render(); }
  }
  function player(pid) { for (var i = 0; i < st.players.length; i++) if (st.players[i].pid === pid) return st.players[i]; return null; }
  function rank() {
    var sorted = st.players.slice().sort(function (a, b) { return b.score - a.score; });
    for (var i = 0; i < sorted.length; i++) if (sorted[i].pid === me) return i + 1;
    return 0;
  }
  function header() {
    var p = player(me);
    return '<div class="phead">' + (p ? U.avatar(p) + '<b>' + esc(p.name) + '</b>' : '') +
      '<span class="pts">' + (p ? p.score : 0) + ' p</span><span id="p-clock" class="clock"></span></div>';
  }

  // ---------- följ värden ----------
  function render() {
    var key = st.phase + ':' + st.round + ':' + st.voted.length;
    var mine = player(me);
    if (st.phase === 'lobby') {
      msg('🎉', 'Du är med!', 'Titta på storskärmen. Spelet startar snart.',
        '<div class="pchips">' + st.players.map(function (p) { return '<span class="pchip">' + U.avatar(p) + esc(p.name) + '</span>'; }).join('') + '</div>');
      return;
    }
    if (st.phase === 'intro') {
      var m = UP.MODES[st.mode];
      var j = st.judge && player(st.judge);
      msg(m.icon, m.name, m.long, st.mode === 'judge' && j ? '<p class="judge">👑 ' + (st.judge === me ? 'DU är domare!' : 'Domare: ' + esc(j.name)) + '</p>' : '');
      box.classList.add('m-' + st.mode);
      return;
    }
    if (st.phase === 'talk') {
      var own = st.owners[me];
      if (own == null) { msg('🗣️', 'Prata!', 'Lyssna på de andra och bestäm er tillsammans.'); return; }
      screen(header() + '<div class="theme">' + esc(st.theme) + '</div>' +
        '<h2 class="ask">Din sak – försvara den!</h2>' +
        '<div class="ptiles one">' + U.tile(st.items[own], own) + '</div>' +
        '<p class="hint">Säg varför <b>' + esc(st.items[own].n) + '</b> INTE ska bort. Sen måste alla rösta lika.</p>', 'm-agree');
      startClock();
      return;
    }
    if (st.phase === 'vote') {
      if (st.voted.indexOf(me) >= 0) {
        if (lastKey.indexOf('vote:' + st.round + ':') === 0 && box.querySelector('.locked')) { lastKey = key; return; }
        var myPick = myVote;
        screen(header() + '<div class="locked"><div class="big-ic">🔒</div><h2>Låst!</h2>' +
          (myPick != null && st.items[myPick] ? '<div class="ptiles one">' + U.tile(st.items[myPick], myPick) + '</div>' : '') +
          '<p>Väntar på de andra…</p></div>', 'm-' + st.mode);
        lastKey = key; startClock();
        return;
      }
      if (lastKey.indexOf('vote:' + st.round + ':') === 0 && box.querySelector('.ptiles.vote')) { lastKey = key; return; }
      var ask = {
        flock: 'Vilken väljer FLEST?',
        judge: st.judge === me ? '👑 Du är domare! Vilken ska bort?' : 'Vad väljer ' + esc((player(st.judge) || {}).name || 'domaren') + '?',
        lone: 'Välj något som INGEN annan väljer!',
        agree: 'Rösta! Alla måste välja samma.',
        clue: 'Vilken sak gäller ledtråden?',
        egg: '🦆 Var ligger guldägget?'
      }[st.mode];
      screen(header() + '<div class="theme">' + esc(st.theme) + '</div><h2 class="ask">' + ask + '</h2>' +
        (st.mode === 'clue' && st.clue ? '<div class="clue">🔍 ”' + esc(st.clue) + '”</div>' : '') +
        '<div class="ptiles vote">' + st.items.map(function (it, i) { return U.tile(it, i, { button: true }); }).join('') + '</div>', 'm-' + st.mode);
      box.onclick = function (e) {
        var b = e.target.closest('button[data-slot]'); if (!b) return;
        myVote = +b.dataset.slot;
        net.send({ t: 'vote', slot: myVote });
        U.sound.lock();
        if (navigator.vibrate) navigator.vibrate(30);
      };
      lastKey = key; startClock();
      return;
    }
    lastKey = key;
    stopClock();
    if (st.phase === 'reveal') {
      var r = st.result, pts = r.points[me] || 0, icon, title, text = '';
      if (st.mode === 'agree') { icon = r.team ? '🤝' : '😬'; title = r.team ? 'Ni blev överens!' : 'Inte överens…'; }
      else if (st.mode === 'judge' && st.judge === me) { icon = '👑'; title = pts ? r.match.length + ' läste dig rätt!' : 'Ingen läste dig'; }
      else if (pts && st.mode === 'egg') { icon = '🥚'; title = 'Du hittade guldägget!'; }
      else if (pts) { icon = '✅'; title = 'Snyggt!'; }
      else if (myVote == null) { icon = '⏰'; title = 'Hann inte svara'; }
      else { icon = '❌'; title = { flock: 'Inte som flest', judge: 'Domaren valde annat', lone: 'Någon valde samma', clue: 'Fel sak', egg: 'Inget ägg där' }[st.mode] || 'Ingen poäng'; }
      if (st.mode === 'judge' && r.judgePick != null && st.judge !== me) text = 'Domaren valde ' + st.items[r.judgePick].n + '.';
      if ((st.mode === 'clue' || st.mode === 'egg') && r.spot != null) text = (st.mode === 'clue' ? 'Ledtråden gällde ' : 'Ägget låg under ') + st.items[r.spot].n + '.';
      if (st.mode === 'flock' && r.out != null) text = 'Flest valde ' + st.items[r.out].n + '.';
      if (pts) U.sound.good(); else U.sound.bad();
      msg(icon, title, text, '<div class="gain big">+' + pts + '</div><p class="small">' + (mine ? mine.score : 0) + ' poäng · plats ' + rank() + ' av ' + st.players.length + '</p>' +
        '<p class="small">Titta på storskärmen och prata om det! 💬</p>');
      myVote = null;
      return;
    }
    if (st.phase === 'end') {
      var idx = -1;
      st.final.list.forEach(function (p, i) { if (p.pid === me) idx = i; });
      var A = st.final.awards, aw = '';
      if (A.flock === me) aw += '<div class="award">🐑 Flockdjuret</div>';
      if (A.lone === me) aw += '<div class="award">🦄 Enstöringen</div>';
      if (A.mind === me) aw += '<div class="award">🔮 Tankeläsaren</div>';
      if (A.sleuth === me) aw += '<div class="award">🔍 Detektiven</div>';
      if (A.egg === me) aw += '<div class="award">🥚 Äggjägaren</div>';
      if (A.talk === me) aw += '<div class="award">🗣️ Bästa snacket</div>';
      if (A.fast === me) aw += '<div class="award">⚡ Snabbast</div>';
      var row = st.final.list[idx];
      msg(['🥇', '🥈', '🥉'][idx] || '🎈', idx >= 0 ? 'Plats ' + (idx + 1) + '!' : 'Slut!', row ? row.score + ' poäng' : '', aw);
    }
  }
  var myVote = null;

  function startClock() {
    stopClock();
    var paint = function () {
      var el = $('p-clock'); if (!el) return;
      var s = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      el.textContent = '⏱ ' + s;
      el.classList.toggle('hurry', s <= 5);
    };
    paint(); clockT = setInterval(paint, 250);
  }
  function stopClock() { clearInterval(clockT); clockT = null; }

  function start(code) {
    box = $('party');
    box.classList.remove('hidden');
    document.body.classList.add('party-on');
    showJoin(code);
  }

  root.Phone = { start: start };
})(typeof self !== 'undefined' ? self : this);
