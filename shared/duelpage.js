/* ⚔️ duel.html: the page around the duels between friends. What a duel is, and which games: shared/duel.js. The rules and the saving are in the
 * mailbox (vp worker/duels.js): every answer from it is a whole duel as this player may see it, and this page only shows it.
 *
 * duel.html#duel=<code> opens one duel: the invitation for a friend, or the player's own. The arcade page uses ?duel=<code>, because it says
 * who is playing after the # (vp js/player.js). */
(function (root) {
  'use strict';
  var D = root.Duel, M = root.Mailbox, L = root.Leaderboard, doc = root.document;
  var KEY = 'mb.duel', LINK = root.location.origin + root.location.pathname, ALIVE = 5000;
  function $(id) { return doc.getElementById(id); }
  function el(tag, cls, inside, more) {
    var e = doc.createElement(tag);
    if (cls) e.className = cls;
    [].concat(inside == null ? [] : inside).forEach(function (x) { if (x) e.appendChild(typeof x === 'object' ? x : doc.createTextNode(x)); });
    Object.keys(more || {}).forEach(function (k) { if (typeof more[k] === 'function') e.addEventListener(k, more[k]); else e.setAttribute(k, more[k]); });
    return e;
  }
  function btn(text, cls, click) { return el('button', 'btn ' + (cls || ''), text, { type: 'button', click: click }); }
  function read(k) { try { return JSON.parse(root.localStorage.getItem(k)); } catch (e) { return null; } }
  function write(k, v) { try { if (v === null) root.localStorage.removeItem(k); else root.localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
  function clean(n) { return L.rules.cleanName(String(n || '')) || 'A player'; }
  function title(f) { return (D.game(f) || [])[1] || 'A new game'; }
  function thumb(f) { var i = el('img', 'thumb', null, { alt: '' }); i.addEventListener('error', function () { i.style.visibility = 'hidden'; }); if (f) i.src = 'planner/thumbs/small/' + f + '.webp'; return i; }
  var toastTimer = 0;
  function toast(t) { $('toast').textContent = t; $('toast').hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(function () { $('toast').hidden = true; }, 4000); }
  function twice(b, sure, f) { var armed = false; b.addEventListener('click', function () { if (armed) { f(); return; } armed = true; var t = b.textContent; b.textContent = sure; setTimeout(function () { armed = false; if (b.isConnected) b.textContent = t; }, 3500); }); return b; }
  function words(e) { return e instanceof TypeError || !e.status ? 'Could not reach the arcade. Check your connection.' : e.status === 404 && !/gone/.test(e.message) ? 'Duels open soon.' : e.message; }

  // ---------- the duels ----------
  var list = null, open = '', invite = null, problem = '', news = null; // open: the code of the one that shows; news: the round just played, { code, n }
  function find(code) { return (list || []).filter(function (d) { return d.code === code; })[0] || null; }
  function keep(d) { list = [d].concat((list || []).filter(function (x) { return x.code !== d.code; })); return d; }
  function hash(code) { root.history.replaceState(null, '', root.location.pathname + (code ? '#duel=' + code : '')); }
  function fromLink() { var m = /^#duel=([0-9A-Za-z]{8})$/.exec(root.location.hash) || /^\?duel=([0-9A-Za-z]{8})$/.exec(root.location.search); return m ? m[1].toUpperCase() : ''; }
  function show(code) { open = code; invite = null; hash(code); draw(); root.scrollTo(0, 0); var d = find(code); if (d && d.fresh) M.duel({ do: 'seen', code: code }).then(keep1, function () { /* next time */ }); }
  function keep1(r) { return keep(r.duel); }

  var asking = false;
  function ask() {
    if (asking || running()) return Promise.resolve();
    asking = true;
    var code = open || (invite && invite.code) || fromLink();
    return M.duels().then(function (r) {
      list = r.duels; problem = '';
      if (!code || find(code)) return null;
      return M.duel(code).then(function (x) { invite = x.duel; }, function (e) { if (e.status !== 404) throw e; invite = null; toast('That duel is gone.'); });
    }).then(function () { asking = false; if (running()) return; if (code && find(code)) { if (open === code) draw(); else show(code); } else { open = ''; hash(invite ? code : ''); draw(); } }, function (e) { asking = false; problem = words(e); if (!running()) draw(); });
  }
  // A button that asks the mailbox for something.
  function act(b, o, then) { b.disabled = true; return M.duel(o).then(function (r) { then(keep(r.duel)); }, function (e) { b.disabled = false; toast(words(e)); if (e.status === 409) ask(); }); }

  // ---------- a round that was played ----------
  // The score is written down all the time, so a round that was left halfway counts as it was. Another tab may still be playing it.
  var sending = false;
  function waits() { return read(KEY); }
  function flush() {
    var p = waits();
    if (!p || sending || running() || (!p.done && Date.now() - p.at < ALIVE)) return Promise.resolve();
    sending = true;
    return M.duel({ do: 'score', code: p.code, n: p.n, score: p.score }).then(function (r) {
      sending = false; write(KEY, null); news = { code: p.code, n: p.n };
      keep(r.duel); if (!running()) show(p.code);
    }, function (e) {
      sending = false;
      if (e && e.status >= 400 && e.status < 500 && e.status !== 429) { write(KEY, null); toast(words(e)); ask(); } else if (!running()) { problem = words(e); draw(); }
    });
  }

  // ---------- playing ----------
  var round = null, frame = null, clock = 0;
  function running() { return !!round; }
  function cover(inside) { var c = $('cover'); c.textContent = ''; c.hidden = !inside; if (inside) c.appendChild(el('div', '', inside)); }
  function leave() { clearInterval(clock); $('toast').hidden = true; if (frame) { frame.remove(); frame = null; } round = null; $('play').hidden = true; $('head').hidden = $('main').hidden = false; $('bell').hidden = true; }
  function play(d) {
    var n = d.boards.length - 1, b = d.boards[n], f = b.folder, w = D.watch();
    if (!D.game(f)) { toast('This game is new. Reload the page to play it.'); return; }
    var me = round = { code: d.code, n: n, watch: w, on: false };
    sure = 0;
    $('head').hidden = $('main').hidden = true; $('play').hidden = false; $('clock').textContent = '';
    frame = el('iframe', '', null, { title: title(f), allow: 'autoplay; vibrate' });
    var src = f + '/?hill=' + d.code + 'n' + n, my = frame;
    my.addEventListener('load', function () {
      try { if (my.contentWindow.location.pathname.indexOf('/' + f + '/') < 0) { my.src = src; return; } } catch (e) { my.src = src; return; }
      my.contentWindow.document.addEventListener('vb-round', function (e) { w.round(Number(e.detail && e.detail.score)); });
    });
    my.src = src; $('box').insertBefore(my, $('cover'));
    var go = btn('Start', 'go big', function () { me.on = true; go.disabled = true; go.textContent = 'Loading…'; press(me, my, f, d.seed); });
    cover([thumb(f), el('h2', '', title(f)), el('p', 'say', (b.ready ? clean(d.foe) + ' has played this board. Their score is a secret until you are done.' : 'Your friend gets exactly the same board.')), el('p', 'say', 'One try, three minutes at most.'), go]);
    go.focus();
  }
  // The board is set, and the game's own start button is pressed.
  function press(me, my, f, seed) {
    var tries = 0;
    (function again() {
      if (round !== me) return;
      var w = my.contentWindow, b = null;
      try { b = w.document.readyState === 'complete' && w.location.pathname !== 'blank' && w.document.querySelector(D.button(f)); } catch (e) { /* still loading */ }
      if (!b) { if (tries++ < 150) setTimeout(again, 150); else { leave(); toast('The game did not start. Try again.'); draw(); } return; }
      w.BOARD_SEED = seed; b.click(); cover(null);
      try { my.focus(); w.focus(); } catch (e) { /* fine */ }
      var last = root.performance.now();
      clock = setInterval(function () {
        var t = root.performance.now(), dt = Math.min(1, (t - last) / 1000), now = null;
        last = t;
        if (doc.hidden) return; // the games stand still as well
        // The film before a first round (showme.js) is not the round.
        try { now = w.RoundNow && !(w.ShowMe && w.ShowMe.on) ? w.RoundNow() : null; } catch (e) { /* gone */ }
        beat(me, dt, now);
      }, 200);
    })();
  }
  function beat(me, dt, now) {
    var w = me.watch, s;
    w.tick(dt, now);
    if (!w.begun) return;
    s = Math.ceil(w.left);
    $('clock').textContent = Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + s % 60; $('clock').classList.toggle('hurry', s <= 10);
    $('bell').hidden = s > 5 || s < 1; $('bell').textContent = s;
    if (w.result !== null) finish(me); else write(KEY, { code: me.code, n: me.n, score: w.score, at: Date.now() });
  }
  function finish(me) {
    var s = me.watch.result === null ? me.watch.score : me.watch.result;
    write(KEY, { code: me.code, n: me.n, score: s, at: Date.now(), done: 1 });
    leave(); open = me.code; draw(); flush();
  }
  var sure = 0;
  $('quit').addEventListener('click', function () {
    if (!round) return;
    if (!round.watch.begun) { leave(); draw(); return; }
    if (Date.now() - sure < 3500) { finish(round); return; }
    sure = Date.now(); toast('Tap ✕ again to stop. The score you have counts.');
  });

  // ---------- what the player sees ----------
  function share(d) {
    var b = d.boards[d.boards.length - 1], link = LINK + '#duel=' + d.code;
    var text = d.foe ? 'Your turn in our duel!' : 'I challenge you to a duel in ' + title(b.folder) + '. You get exactly the same board as I did!';
    var copy = function () { return root.navigator.clipboard.writeText(text + '\n' + link).then(function () { toast('Link copied. Send it to your friend!'); }); };
    Promise.resolve().then(function () { return root.navigator.share && root.matchMedia('(pointer: coarse)').matches ? root.navigator.share({ title: 'Duel', text: text, url: link }) : copy(); })
      .catch(function (e) { if (e && e.name === 'AbortError') return; return Promise.resolve().then(copy).catch(function () { root.prompt('Send this link:', link); }); });
  }
  // The name the friend sees, only asked for when the player still has the one they were given.
  function nameField() {
    var n = clean(M.nameMe());
    if (!M.isGiven(n)) return { el: null, save: function () { return true; } };
    var i = el('input', '', null, { maxlength: 14, placeholder: n, autocomplete: 'nickname' });
    return { el: el('label', '', ['Your name', i]), save: function () {
      var v = L.rules.cleanName(i.value);
      if (v && L.rules.isRude(i.value)) { toast('Pick a friendlier name.'); i.focus(); return false; }
      if (v) try { root.localStorage.setItem('lb.name', v); } catch (e) { /* private mode */ }
      return true;
    } };
  }
  function window1(head, inside) {
    var d = $('dlg'); d.textContent = '';
    d.appendChild(el('div', 'dlg-head', [el('h2', '', head, { id: 'dlgTitle' }), el('button', 'round', '✕', { type: 'button', 'aria-label': 'Close', click: function () { d.close(); } })]));
    d.appendChild(el('div', 'in', inside)); d.showModal();
  }
  // go(folder, button)
  function tiles(go, used) {
    return el('div', 'tiles', D.GAMES.filter(function (g) { return used.indexOf(g[0]) < 0; }).sort(function (a, b) { return a[1].localeCompare(b[1]); })
      .map(function (g) { return el('button', 'tile', [thumb(g[0]), g[1]], { type: 'button', click: function () { go(g[0], this); } }); }));
  }
  function begin(d) { $('dlg').close(); open = d.code; news = null; hash(d.code); draw(); play(d); }
  function pickNext(d) { window1('Pick the next game', tiles(function (f, b) { act(b, { do: 'pick', code: d.code, game: f }, begin); }, d.boards.map(function (x) { return x.folder; }))); }
  // Friends from earlier duels, each with the latest one. Someone with a duel going can't get another.
  function friends() {
    var seen = {}, busy = {}, out = [];
    (list || []).forEach(function (d) { if (d.foe && d.turn) busy[d.foe] = 1; });
    (list || []).forEach(function (d) { if (d.foe && !d.turn && !busy[d.foe] && !seen[d.foe]) { seen[d.foe] = 1; out.push(d); } });
    return out.slice(0, 8);
  }
  function newDuel(again) {
    var name = nameField(), all = friends(), whom = again ? again.code : '';
    var chips = [{ code: '', foe: '' }].concat(all).map(function (d) { return el('button', 'btn', d.code ? clean(d.foe) : 'Send a link', { type: 'button', 'aria-pressed': String(d.code === whom), click: function () { whom = d.code; chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c === this)); }, this); } }); });
    window1(again ? 'Rematch against ' + clean(again.foe) : 'New duel', [name.el, !again && all.length ? el('div', 'whom', chips, { role: 'group', 'aria-label': 'Against whom?' }) : null,
      el('h3', '', 'Pick the first game'), tiles(function (f, b) { if (name.save()) act(b, { do: 'create', game: f, again: whom || undefined }, begin); }, [])]);
  }

  function pips(n, of) { var p = el('div', 'pips', null, { 'aria-hidden': 'true' }), i; for (i = 0; i < of; i++) p.appendChild(el('i', i < n ? 'on' : '')); return p; }
  function stand(d) {
    return el('div', 'stand', [el('b', '', 'You'), el('span', 'sum', d.won[0] + '–' + d.won[1]), el('b', '', d.foe ? clean(d.foe) : 'Your friend'), pips(d.won[0], d.first), el('span'), pips(d.won[1], d.first)]);
  }
  function boards(d) {
    return el('ul', 'boards', d.boards.slice().reverse().map(function (b) {
      var done = b.us !== null && b.them !== null, side = function (s, top) { return s !== null ? D.points(s) : top; };
      return el('li', '', [thumb(b.folder), el('b', '', title(b.folder)), el('div', 'two', [
        el('span', done && b.us > b.them ? 'top' : '', 'You'), el('span', done && b.us > b.them ? 'top' : '', side(b.us, '–')),
        el('span', done && b.them > b.us ? 'top' : '', d.foe ? clean(d.foe) : 'Friend'), el('span', done && b.them > b.us ? 'top' : '', side(b.them, b.ready ? 'Secret' : '–'))])]);
    }));
  }
  // "Tell me when it's my turn": a notification on the phone (vp js/push.js, a copy in planner/js/). Only for who has a duel going.
  var push = root.VBPush && root.VBPush({ api: M.url, cid: M.cid, sw: '/sw.js' }), pushOk = false, pushBusy = false;
  function tellRow() {
    if (!push || !(list || []).some(function (d) { return d.turn; })) return null;
    var s = push.now();
    if (s.can === 'home') return el('p', 'muted', '🔔 Want to know when it’s your turn? Add the arcade to your Home Screen and open the duels from there.');
    if (!pushOk || s.can === 'no') return null;
    if (s.can === 'blocked') return el('p', 'muted', '🔕 Notifications are blocked in your browser’s settings.');
    return btn(pushBusy ? 'One moment…' : s.on ? '🔔 I’m told when it’s my turn' : '🔔 Tell me when it’s my turn', 'tell', function () {
      if (pushBusy) return;
      var was = s.on, done = was ? push.off() : push.on();
      pushBusy = true; draw();
      done.then(function (n) { pushBusy = false; draw(); if (n.on !== was) toast(n.on ? 'You get a notification when it’s your turn.' : 'No more notifications.'); },
        function (e) { pushBusy = false; draw(); toast(e.name === 'AbortError' || e.name === 'NotAllowedError' ? 'This browser can’t get notifications.' : 'That didn’t work. Try again in a moment.'); });
    });
  }
  if (push) push.state().then(function () { pushOk = true; draw(); }, function () { /* an older mailbox, or no internet: no button */ });

  function outcome(d) { return d.over === 'won' ? '🏆 You won the duel!' : d.over === 'lost' ? clean(d.foe) + ' won the duel' : d.over === 'draw' ? '🤝 A draw!' : d.over === 'late' ? 'The duel ran out of time' : d.youLeft ? 'You left the duel' : clean(d.foe) + ' left the duel'; }
  function days(d) { var n = Math.ceil((d.until - Date.now()) / 864e5); return n > 7 ? '' : n > 1 ? n + ' days left' : 'Last day!'; }

  function duelView(d) {
    var box = [], p = waits(), last = d.boards[d.boards.length - 1], b = news && news.code === d.code ? d.boards[news.n] : null, foe = clean(d.foe);
    var back = btn('All duels', '', function () { open = ''; news = null; hash(''); draw(); root.scrollTo(0, 0); ask(); });
    if (p && p.code === d.code) box.push(el('p', 'say', problem ? 'Your score: ' + D.points(p.score) + '. It is sent as soon as you are online.' : 'Counting your round…', { role: 'status' }));
    else {
      if (b && b.us !== null) box.push(el('div', 'won', [el('h2', '', b.them === null ? 'Your score: ' + D.points(b.us) : b.us > b.them ? '🎉 You take this board!' : b.us < b.them ? foe + ' takes this board' : 'Exactly the same score!'), b.them === null ? null : el('p', 'say', D.points(b.us) + ' to ' + D.points(b.them))]));
      if (d.over) box.push(el('div', 'won', el('h2', '', outcome(d))));
      box.push(stand(d));
      if (d.tally[0] + d.tally[1]) box.push(el('p', 'muted', 'Earlier duels: ' + d.tally[0] + '–' + d.tally[1]));
      if (d.over) { if (d.foe && friends().some(function (x) { return x.code === d.code; })) box.push(btn('Rematch', 'main big', function () { newDuel(d); })); }
      else if (d.pick) box.push(el('p', 'say', 'Your turn! Pick a game and play first.'), btn('Pick the next game', 'main big', function () { pickNext(d); }));
      else if (d.turn === 'you') box.push(el('p', 'say', last.ready ? foe + ' has played ' + title(last.folder) + '. Same board, your turn!' : 'You play ' + title(last.folder) + ' first.'), btn('Play', 'go big', function () { play(d); }));
      else if (!d.foe) box.push(el('p', 'say', 'Now send it to a friend. They get exactly the same board.'), btn('Send to a friend', 'main big', function () { share(d); }));
      else box.push(el('p', 'say', 'Waiting for ' + foe + ' to play.'), btn('Send a reminder', '', function () { share(d); }));
      if (d.turn === 'foe') box.push(tellRow());
      if (!d.over && days(d)) box.push(el('p', 'muted', days(d)));
    }
    var foot = [back];
    if (!d.over) { var x = btn('Leave the duel'); twice(x, 'Really leave?', function () { act(x, { do: 'leave', code: d.code }, function () { if (!d.foe) list = list.filter(function (y) { return y.code !== d.code; }); open = ''; news = null; hash(''); draw(); }); }); foot.push(x); }
    return [el('section', 'panel stack', box), el('section', 'panel', boards(d)), el('section', 'btns', foot)];
  }
  function row(d) {
    var last = d.boards[d.boards.length - 1], p = waits();
    var say = p && p.code === d.code ? 'Counting your round…' : d.over ? outcome(d) : d.pick ? 'Pick the next game' : d.turn === 'you' ? 'Play ' + title(last.folder) : d.foe ? title(last.folder) : 'Send ' + title(last.folder) + ' to a friend';
    return el('li', '', el('button', 'duel' + (d.turn === 'you' || d.fresh ? ' mine' : ''), [thumb(last.folder), el('span', '', [el('b', '', d.foe ? clean(d.foe) : 'Waiting for a friend'), el('small', '', say)]), el('strong', '', d.won[0] + '–' + d.won[1])], { type: 'button', click: function () { news = null; show(d.code); } }));
  }
  function part(name, all) { return all.length ? el('section', 'panel', [el('h3', '', name), el('ul', 'duels', all.map(row))]) : null; }
  function home() {
    var mine = list.filter(function (d) { return d.turn === 'you' || d.fresh; }), theirs = list.filter(function (d) { return d.turn === 'foe'; }), done = list.filter(function (d) { return d.over && !d.fresh; }).slice(0, 10);
    return [part('Your turn', mine), el('section', 'panel stack', [list.length ? null : el('p', 'say', 'Play a round and send it to a friend, who gets exactly the same board. Then it is their turn to send one back. First to three boards wins.'), btn('New duel', 'go big', function () { newDuel(); })]), part('Waiting for your friend', theirs), tellRow(), part('Finished', done)];
  }
  function inviteView(d) {
    var f = d.boards.length ? d.boards[0].folder : '', by = clean(d.by), name = nameField();
    if (d.taken || d.over || !f) return [el('section', 'panel stack', [el('p', 'say', d.taken ? 'Somebody else has already taken this duel.' : d.over ? 'This duel is over.' : by + ' has not played yet. Try again in a moment.'), btn('To the duels', 'main big', function () { invite = null; hash(''); draw(); })])];
    var ok = btn('Accept the duel', 'go big', function () { if (name.save()) act(ok, { do: 'join', code: d.code }, function (x) { invite = null; begin(x); }); });
    return [el('section', 'panel stack', [el('h2', '', by + ' challenges you!'), el('div', 'pick', [thumb(f), el('span', '', title(f))]), el('p', 'say', 'You get exactly the same board as ' + by + ' did. The best score takes it, and first to three boards wins.'), name.el, ok])];
  }
  function draw() {
    if (running()) return;
    var box = $('main'), d = open && find(open), typed = doc.activeElement && doc.activeElement.tagName === 'INPUT' && box.contains(doc.activeElement);
    if (typed && !problem) return; // somebody is writing their name
    var parts = !list && !waits() ? [el('p', 'panel say', problem || 'Loading…', { role: 'status' }), problem ? btn('Try again', 'main', function () { problem = ''; draw(); ask(); }) : null]
      : invite ? inviteView(invite) : d ? duelView(d) : list ? home() : [el('p', 'panel say', problem || 'Counting your round…', { role: 'status' })];
    box.textContent = '';
    parts.forEach(function (x) { if (x) box.appendChild(x); });
  }

  // A friend may play while this page is open.
  function look() { if (doc.hidden || running() || $('dlg').open) return; flush().then(ask); }
  setInterval(function () { if (list && !list.some(function (d) { return d.turn === 'foe'; }) && !waits()) return; look(); }, 20000);
  setInterval(function () { if (waits() && !doc.hidden) flush(); }, 5000);
  doc.addEventListener('visibilitychange', look);
  root.addEventListener('online', look);
  root.addEventListener('pageshow', function (e) { if (e.persisted) root.location.reload(); });
  root.addEventListener('hashchange', function () { var c = fromLink(); if (c && c !== open && !running()) { open = ''; invite = null; ask(); } });
  draw(); flush().then(ask);
  root.__duel = { round: function () { return round; }, list: function () { return list; } };
})(window);
