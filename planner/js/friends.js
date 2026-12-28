// "Play with friends" on the arcade page: your own arcade and its league, squad battles, King of the Hill and duels, one widget with
// four buttons (#own in index.html), and the invitation to a friend's arcade (#hall=<code>).
// Also the welcome for somebody new who came with a friend's link to the arcade (#friend=<code>, made in the cabin on the games' site).
//
// js/app.js starts it with what it needs from the page (what is in `app` below) and asks it to draw. It keeps what the mailbox
// says about the player in the page's own `state`: halls, hallBadges, hallFrom, squads, squadsOpen, squadFrom and duels.
window.PlayWithFriends = function (app) {
  'use strict';

  var S = window.PlannerStore, P = window.PlannerPlayer, A = window.ArcadeArrange;
  var state = app.state, $ = app.$, el = app.el, pic = app.pic, petEl = app.petEl, startCard = app.startCard,
    gamePicker = app.gamePicker, armable = app.armable, toast = app.toast, scrollToEl = app.scrollToEl,
    plural = app.plural, safeUrl = app.safeUrl, lsGet = app.lsGet, lsSet = app.lsSet, view = app.view,
    guestApi = app.guestApi, guestPost = app.guestPost, mostOf = app.mostOf, reached = app.reached,
    renderPlayingAs = app.renderPlayingAs, sendPlayerName = app.sendPlayerName, ARCADE = app.ARCADE,
    LS_PLAYER = app.LS_PLAYER, MEDALS = app.MEDALS, STEP = app.STEP;

  // ---- Your own arcade (Kalle, 26 Dec 2026) ----
  // A player picks up to ten games and invites friends with a link; only those games count in their league. The mailbox keeps
  // it all and counts the points (worker/guest-mailbox.js), from each month's scores: a new season every month.
  // Save: "planner.hall.on" = the code of the one that shows, "planner.hall.cid" = the id the player joined with: the games
  // can give this page another id later (js/player.js), and the mailbox is then told that it is the same player.
  // "planner.hall.seen" = how many badges from closed arcades the player has been told about.
  var LS_HALL_ON = 'planner.hall.on', LS_HALL_CID = 'planner.hall.cid', LS_HALL_SEEN = 'planner.hall.seen', HALL_MIN = 3, HALL_MAX = 10;
  var INVITE = ARCADE + '#hall=';
  var hallsAt = 0, hallMoving = false;

  // r: the mailbox's answer, with halls and hallBadges.
  function takeHalls(r) {
    var list = r.halls;
    if (r.hallFrom !== undefined) state.hallFrom = r.hallFrom; // see missing()
    if (!Array.isArray(list)) return; // an older mailbox, or it could not read them: keep what is known
    var was = lsGet(LS_HALL_CID), cid = lsGet('mb.cid');
    if (was && cid && was !== cid && !hallMoving) {
      hallMoving = true;
      hallPost({ do: 'me', was: was }).catch(function () { /* next time */ }).then(function () { hallMoving = false; });
    }
    // Another server of the mailbox may not know the newest change yet.
    if (state.halls && Date.now() - hallsAt < 40000) return;
    state.halls = list; state.hallBadges = Array.isArray(r.hallBadges) ? r.hallBadges : null;
  }

  function hallPost(body) {
    var cid = lsGet('mb.cid');
    return guestPost('/hall', Object.assign({ cid: cid, name: S.playerName(lsGet(LS_PLAYER)) }, body)).then(function (r) {
      state.halls = r.halls; hallsAt = Date.now();
      if (r.hallBadges) state.hallBadges = r.hallBadges;
      if (body.do === 'close') lsSet(LS_HALL_SEEN, String(r.hallBadges.length)); // no news to whoever closed it
      lsSet(LS_HALL_CID, cid);
      if (r.code && r.halls.some(function (h) { return h.code === r.code; })) lsSet(LS_HALL_ON, r.code);
      renderHalls(view());
      return r;
    });
  }

  function hallGame(d, h, id) {
    var g = S.findGame(d, id), b = h.boards[id] || {};
    if (!g || !safeUrl(g.url)) return null;
    var card = startCard(g), top = S.playerName(b.top);
    card.appendChild(el('span', { class: 'myhall-top' + (b.mine === 1 ? ' me' : ''), title: top ? top + ' is first' : 'Nobody has a score yet', text: b.mine === 1 ? '👑 You' : top ? '👑 ' + top : '👑 ?' }));
    return card;
  }

  // A friend closed an arcade the player was in: told until it is put away.
  // An arcade that was closed since the player last looked.
  function hallNews() { var all = state.hallBadges || []; return all.length > (Number(lsGet(LS_HALL_SEEN)) || 0) ? all[all.length - 1] : null; }
  function renderHallNews() {
    var root = $('hall-news'), all = state.hallBadges || [], b = hallNews();
    root.textContent = '';
    if (!b) return;
    root.appendChild(el('span', {}, ['🎖️ ', el('b', { text: b.title }), ' has closed. Its badge is on your ', el('a', { class: 'shelf-link', href: P.GAMES + '/trophies.html', target: '_blank', rel: 'noopener', text: 'trophy shelf' }), '.']));
    root.appendChild(el('button', { type: 'button', class: 'rival-x', 'aria-label': 'Hide', title: 'Hide', text: '✕', onclick: function () { lsSet(LS_HALL_SEEN, String(all.length)); renderHallNews(); renderOwn(); } }));
  }

  // A player in the league: the name leads to their room, as it is right now (an older mailbox tells about no rooms).
  function leagueName(h, p) {
    var name = S.playerName(p.you ? lsGet(LS_PLAYER) : p.name);
    if (!p.room) return el('span', { class: 'myhall-name' }, [petEl(p.pic), name]);
    // The own room is opened as from the banner; shelf-link takes the player along (js/player.js).
    return el('a', { class: 'myhall-name' + (p.you ? ' shelf-link' : ''), href: P.GAMES + '/cabin.html' + (p.you ? '' : '#visit=' + h.code + '.' + p.room), target: '_blank', rel: 'noopener',
      title: p.you ? 'Your cabin' : 'Visit the cabin of ' + name, 'aria-label': p.you ? name + ', your cabin' : 'Visit the cabin of ' + name }, [petEl(p.pic), '🏡 ', el('span', { text: name })]);
  }

  function seasonName(m) { return new Date(m + '-15T12:00:00').toLocaleDateString('en', { month: 'long' }); }
  // Your arcade, squad battles and King of the Hill in one place (Kalle, 26 Dec 2026: "one unified widget to not overload the startpage").
  // It is a row of buttons until one is tapped, and the one that was open last is open next time. A dot: something waits there.
  var LS_OWN = 'planner.own.open';
  // When it is the player's turn in a duel that part is open by itself, until they tap a button here.
  var tapped = false;
  function openNow() { return !tapped && myTurn() ? 'duels' : lsGet(LS_OWN); }
  function openOwn(id) { tapped = true; lsSet(LS_OWN, id); if (id) A.show('own'); renderOwn(); }
  // Can this part be shown? list: from the mailbox, an older mailbox sends none. New players see it once they have played a game.
  function ownReady(list) { return !!list && (list.length > 0 || reached(STEP.own)); }
  function renderOwn() {
    var bar = $('own-tabs'), open = openNow(), q = topSquad(), had = bar.contains(document.activeElement) && document.activeElement.getAttribute('aria-controls');
    var parts = [
      ['myhall', '🕹️', 'Your arcade', ownReady(state.halls), hallNews() ? 'something new' : ''],
      ['squads', '⚔️', 'Squad battles', ownReady(state.squads), q && q.phase !== 'sent' ? squadNews(q) : '', true],
      ['hill', '👑', 'King of the Hill', ownReady([]), '', true], // true: gives leaderboard points (Kalle, 26 Dec 2026: make it clear)
      ['duels', '🤺', 'Duels', ownReady(state.duels), duelNews()]
    ].filter(function (p) { return p[3]; });
    $('own').hidden = !parts.length;
    ['myhall', 'squads', 'hill', 'duels'].forEach(function (id) { $(id).hidden = id !== open || !parts.some(function (p) { return p[0] === id; }); });
    $('hall-news').hidden = $('myhall').hidden || !hallNews();
    bar.textContent = '';
    parts.forEach(function (p) {
      var on = p[0] === open;
      bar.appendChild(el('button', { type: 'button', class: 'own-tab own-' + p[0] + (p[4] ? ' fresh' : ''), 'aria-expanded': String(on), 'aria-controls': p[0], 'aria-label': p[2] + (p[5] ? ', win leaderboard points' : '') + (p[4] ? ': ' + p[4] : ''), onclick: function () { openOwn(on ? '' : p[0]); } },
        [el('span', { 'aria-hidden': 'true', text: p[1] }), p[2], p[5] ? el('small', { class: 'prize', text: '🏆 Points' }) : null]));
    });
    if (had) { var again = bar.querySelector('[aria-controls="' + had + '"]'); if (again) again.focus(); }
    var hill = $('hill');
    if (!hill.firstChild) {
      hill.appendChild(el('span', { class: 'myhall-pic', 'aria-hidden': 'true', text: '👑' }));
      hill.appendChild(el('p', {}, [el('b', { text: 'King of the Hill' }), el('span', { text: 'One player goes out every round. Be the last one left! With friends or against the computer.' }), el('small', { class: 'prize', text: '🏆 3, 2 and 1 leaderboard points with 4 real players' })]));
      hill.appendChild(el('a', { class: 'btn primary shelf-link', href: P.GAMES + '/hill.html', target: '_blank', rel: 'noopener', text: 'Play' }));
    }
  }

  // Squad battles (Kalle, 26 Dec 2026): squads.html on the games' site does it all, this only tells what is going on.
  // r.squads: a line per squad from the mailbox (squadLines there); an older mailbox sends none, and then nothing shows.
  // r.squadsOpen: how many squads look for a battle right now, against anyone.
  function takeSquads(r) { if (Array.isArray(r.squads)) { state.squads = r.squads; state.squadsOpen = r.squadsOpen || 0; state.squadFrom = r.squadFrom || 0; } }
  // Creating a squad takes 50 points on the total leaderboard and an own arcade 10 (Kalle, 26 Dec 2026). from: how many it takes, 0 with an
  // older mailbox. Returns how many are missing. Joining a friend's takes none.
  function missing(from) { return state.me && typeof state.me.points === 'number' ? Math.max(0, (from || 0) - mostOf(state.me)) : 0; }
  function meterEl(from, short) {
    return el('span', { class: 'meter' }, [
      el('i', { 'aria-hidden': 'true' }, [el('i', { style: 'width:' + 100 * (from - short) / from + '%' })]),
      el('b', { text: from - short + ' of ' + from + ' points' })
    ]);
  }
  function squadNews(q) {
    var now = Date.now(), min = Math.ceil((q.end - now) / 60000), vs = q.vs ? ' against ' + q.vs : '';
    if (q.start && q.end > now) return q.start > now ? 'The battle' + vs + ' starts now!' : 'Battle' + vs + ': ' + min + ' min left!';
    if (q.phase === 'tie') return 'A tie' + vs + '! One surprise game decides it.';
    if (q.asked) return q.asked + ' wants a rematch!';
    if (q.phase === 'lobby') return 'Get ready for the battle' + vs + '.';
    return q.phase === 'sent' ? 'Waiting for someone to accept.' : '';
  }
  function squadDares() { var n = state.squadsOpen; return n ? n + (n === 1 ? ' squad is' : ' squads are') + ' looking for a battle!' : ''; }
  // The squad where the most is going on.
  function topSquad() { return (state.squads || []).slice().sort(function (a, b) { return !!squadNews(b) - !!squadNews(a) || (b.end || 0) - (a.end || 0); })[0]; }
  function renderSquads() {
    var root = $('squads'), q = topSquad();
    if (!ownReady(state.squads)) return;
    var news = q ? squadNews(q) : '', short = q ? 0 : missing(state.squadFrom);
    root.classList.toggle('on', !!news);
    root.textContent = '';
    root.appendChild(q ? el('span', { class: 'sqb f' + (q.frame || 0), 'aria-hidden': 'true', text: q.badge }) : el('span', { class: 'myhall-pic', 'aria-hidden': 'true', text: '⚔️' }));
    root.appendChild(el('p', {}, [el('b', { text: q ? q.name : 'Squad battles' }), el('span', { text: news || (short ? 'Collect ' + state.squadFrom + ' points to create a squad, or join a friend’s.' : '') || !(q && q.short) && squadDares() || (q && q.short ? 'Your squad lead needs ' + plural(q.short, 'more point', 'more points') + ' for a battle.' : q ? 'Challenge another squad!' : 'Challenge another squad with your friends.') }), short ? meterEl(state.squadFrom, short) : q && q.short && !news ? meterEl(state.squadFrom, q.short) : news ? null : el('small', { class: 'prize', text: '🏆 Win up to 20 leaderboard points' })]));
    root.appendChild(el('a', { class: 'btn primary shelf-link', href: P.GAMES + '/squads.html', target: '_blank', rel: 'noopener', text: q ? 'Your squad' : short ? 'Have a look' : 'Start a squad' }));
  }

  // Duels (Kalle, 28 Dec 2026): duel.html on the games' site does it all, this only tells when it is the player's turn.
  // r.duels: a line per duel that goes on or has just ended (duelLines in worker/duels.js); an older mailbox sends none, and then nothing shows.
  function takeDuels(r) { if (Array.isArray(r.duels)) state.duels = r.duels; }
  function duelsWaiting() { return (state.duels || []).filter(function (x) { return x.turn === 'you' || x.over; }); }
  function myTurn() { return duelsWaiting().some(function (x) { return x.turn === 'you'; }); }
  // "Tell me when it's my turn": a notification on the phone (js/push.js).
  var push = null, pushSay = '', pushAsked = false;
  function pushRow() {
    if (!guestApi() || !window.VBPush || !(state.duels || []).length) return null;
    if (!push) push = window.VBPush({ api: guestApi(), cid: function () { return lsGet('mb.cid'); }, sw: 'sw.js' });
    if (!pushAsked) { pushAsked = true; push.state().then(renderDuels, function () { /* an older mailbox, or no internet: no button */ push.gone = true; renderDuels(); }); }
    var s = push.now();
    if (push.gone || s.can === 'no') return null;
    if (s.can === 'home') return el('small', { class: 'duel-tell', text: '🔔 Want to know when it’s your turn? Add the arcade to your Home Screen and open it from there.' });
    if (s.can === 'blocked') return el('small', { class: 'duel-tell', text: '🔕 Notifications are blocked in your browser’s settings.' });
    return el('button', { type: 'button', class: 'btn duel-tell', 'aria-pressed': String(s.on), text: pushSay || (s.on ? '🔔 I’m told when it’s my turn' : '🔔 Tell me when it’s my turn'), onclick: function () {
      if (pushSay) return;
      var was = s.on, done = was ? push.off() : push.on();
      pushSay = 'One moment…'; renderDuels();
      done.then(function (n) { pushSay = ''; renderDuels(); if (n.on !== was) toast(n.on ? 'You get a notification when it’s your turn.' : 'No more notifications.'); },
        function (e) { pushSay = ''; renderDuels(); toast(e.name === 'AbortError' || e.name === 'NotAllowedError' ? 'This browser can’t get notifications.' : 'That didn’t work. Try again in a moment.', true); });
    } });
  }
  // From a notification (sw.js): the page with ?duel= in the address, or a message when it was open already.
  function fromNotice() {
    if (!/^\?duel=[0-9A-Z]*$/.test(location.search)) return;
    history.replaceState(history.state, '', location.pathname + location.hash);
    pushOpened = true;
  }
  var pushOpened = false;
  fromNotice();
  function duelNews() {
    var all = duelsWaiting(), x = all[0], foe = x && (x.foe ? S.playerName(x.foe) : 'your friend');
    if (!x) return '';
    if (all.length > 1) return all.length + ' duels are waiting for you!';
    return x.turn ? 'Your turn against ' + foe + '!' : x.over === 'won' ? 'You won against ' + foe + '!' : 'Your duel against ' + foe + ' is over.';
  }
  function renderDuels() {
    var root = $('duels'), all = state.duels || [], waiting = duelsWaiting(), news = duelNews();
    if (!ownReady(state.duels)) return;
    root.classList.toggle('on', !!news);
    root.textContent = '';
    root.appendChild(el('span', { class: 'myhall-pic', 'aria-hidden': 'true', text: '🤺' }));
    root.appendChild(el('p', {}, [el('b', { text: 'Duels' }), el('span', { text: news || (all.length ? 'Waiting for ' + (all.length > 1 ? all.length + ' friends' : all[0].foe ? S.playerName(all[0].foe) : 'your friend') + ' to play.' : 'Play a round and send it to a friend, who gets exactly the same board.') })]));
    root.appendChild(el('a', { class: 'btn primary shelf-link', href: P.GAMES + '/duel.html' + (waiting.length === 1 ? '?duel=' + waiting[0].code : ''), target: '_blank', rel: 'noopener', text: waiting.length === 1 && waiting[0].turn ? 'Play' : waiting.length ? 'See' : all.length ? 'Your duels' : 'Start a duel' }));
    var tell = pushRow();
    if (tell) root.appendChild(tell);
    // The dot on the arcade's icon, on phones that have one.
    if (navigator.clearAppBadge && !waiting.length) navigator.clearAppBadge().catch(function () { /* not allowed */ });
    if (pushOpened && waiting.length) { pushOpened = false; setTimeout(function () { tapped = false; renderOwn(); if (!$('own').hidden) scrollToEl($('own')); }, 0); }
  }

  function renderHalls(d) {
    renderHallNews();
    renderSquads();
    renderDuels();
    renderOwn();
    var root = $('myhall'), list = state.halls;
    if (!ownReady(list)) return;
    var h = list.filter(function (x) { return x.code === lsGet(LS_HALL_ON); })[0] || list[0];
    var key = JSON.stringify([h, list.map(function (x) { return [x.code, x.title]; }), d.games.length, !!state.hallBadges, state.hallFrom, missing(state.hallFrom)]);
    if (root.getAttribute('data-halls') === key) return;
    root.setAttribute('data-halls', key);
    root.textContent = '';
    var open = function () { openHallForm(null); }, short = missing(state.hallFrom);
    if (!h) {
      root.className = 'myhall none';
      root.appendChild(el('span', { class: 'myhall-pic', 'aria-hidden': 'true', text: '🕹️' }));
      root.appendChild(el('p', {}, [el('b', { text: 'Build your own arcade' }), el('span', { text: short ? 'Collect ' + state.hallFrom + ' points to pick your own games, or join a friend’s arcade.' : 'Pick ' + HALL_MAX + ' games and start a league with your friends.' }), short ? meterEl(state.hallFrom, short) : null]));
      if (!short) root.appendChild(el('button', { type: 'button', class: 'btn primary', text: 'Build it', onclick: open }));
      return;
    }
    root.className = 'myhall';
    if (list.length > 1) {
      root.appendChild(el('div', { class: 'myhall-tabs', role: 'group', 'aria-label': 'Your arcades' }, list.map(function (x) {
        return el('button', { type: 'button', class: 'cat-chip', 'aria-pressed': String(x === h), text: x.title, onclick: function () { lsSet(LS_HALL_ON, x.code); renderHalls(view()); } });
      })));
    }
    root.appendChild(el('div', { class: 'myhall-head' }, [
      el('h2', { text: '🕹️ ' + h.title }),
      el('button', { type: 'button', class: 'btn primary', text: 'Invite friends', onclick: function () { inviteFriends(h); } }),
      h.mine ? el('button', { type: 'button', class: 'btn', text: 'Change games', onclick: function () { openHallForm(h); } }) : null
    ]));
    var leave = el('button', { type: 'button', class: 'btn' });
    // Its owner closes it for everyone, the others leave.
    var close = h.mine && state.hallBadges;
    armable(leave, close ? 'Close arcade' : 'Leave', close ? 'Close it for everyone?' : 'Really leave?', function () {
      hallPost({ do: close ? 'close' : 'leave', code: h.code }).then(function () {
        toast(close ? '🎖️ ' + h.title + ' is closed. Everyone got a badge!' : 'You left ' + h.title);
      }, function (e) { toast(e.message, true); });
    });
    root.appendChild(el('div', { class: 'myhall-body' }, [
      el('div', { class: 'start-row' }, h.games.map(function (id) { return hallGame(d, h, id); })),
      el('div', { class: 'myhall-league' }, [
        h.season ? el('h3', { text: seasonName(h.season) + ' league' }) : null, // an older mailbox has no seasons
        h.last ? el('p', { class: 'myhall-won' + (h.last.you ? ' me' : ''), text: '👑 ' + (h.last.you && h.last.names.length === 1 ? 'You' : h.last.names.map(S.playerName).join(' and ')) + ' won ' + seasonName(h.last.season) + '!' }) : null,
        el('ol', {}, h.players.map(function (p) {
          return el('li', { class: p.you ? 'me' : '' }, [
            el('span', { class: 'myhall-place', text: !p.points ? '–' : MEDALS[p.place - 1] || '#' + p.place }),
            leagueName(h, p),
            p.crowns ? el('span', { class: 'myhall-crowns', title: plural(p.crowns, 'season', 'seasons') + ' won', text: '👑' + (p.crowns > 1 ? ' ' + p.crowns : '') }) : null,
            el('span', { class: 'myhall-games', title: 'Games with a score', text: p.games + '/' + h.games.length }),
            el('b', { text: plural(p.points, 'pt', 'pts') })
          ]);
        })),
        el('div', { class: 'myhall-foot' }, [short ? null : el('button', { type: 'button', class: 'btn', text: 'Build another', onclick: open }), leave])
      ])
    ]));
  }

  function inviteFriends(h) {
    var link = INVITE + h.code, text = 'Join my arcade "' + h.title + '" and beat my scores!';
    var copy = function () {
      return navigator.clipboard.writeText(link).then(function () { toast('Link copied. Send it to your friends!'); });
    };
    Promise.resolve().then(function () {
      return navigator.share && matchMedia('(pointer: coarse)').matches ? navigator.share({ title: h.title, text: text, url: link }) : copy();
    }).catch(function (e) {
      if (e && e.name === 'AbortError') return; // closed the share menu
      return Promise.resolve().then(copy).catch(function () { window.prompt('Send this link to your friends:', link); });
    });
  }

  // The name the friends see. Empty for a player who still has the name they were given.
  function hallNameField() {
    var now = S.playerName(lsGet(LS_PLAYER)), box = el('input', { maxlength: 14, placeholder: now, autocomplete: 'nickname' });
    box.value = S.isGivenName(now) ? '' : now;
    return { el: el('label', {}, ['Your name', box]), save: function () {
      var next = S.playerName(box.value);
      if (next && next !== S.playerName(lsGet(LS_PLAYER)) && P.rename(next)) { renderPlayingAs(); sendPlayerName(); }
    } };
  }

  // Sends it with the button held, and shows what went wrong under it.
  function hallSubmit(btn, error, body, done) {
    if (btn.disabled) return;
    btn.disabled = true; error.hidden = true;
    hallPost(body).then(function (r) { $('dlg-hall').close(); done(r); openOwn('myhall'); scrollToEl($('own')); },
      function (e) { error.textContent = e.message; error.hidden = false; }).then(function () { btn.disabled = false; });
  }

  // h: the arcade to change, or null for a new one.
  function openHallForm(h) {
    var d = view(), root = $('hall-dlg-body'), name = h ? null : hallNameField();
    var title = el('input', { maxlength: 24, placeholder: 'My arcade' }), error = el('p', { class: 'error', role: 'alert', hidden: true });
    title.value = h ? h.title : '';
    var save = el('button', { type: 'submit', class: 'btn primary', text: h ? 'Save' : 'Open my arcade' });
    var picker = gamePicker(d, S.hallGames(d), h ? h.games : [], HALL_MIN, HALL_MAX, save), picked = picker.picked;
    $('hall-dlg-title').textContent = h ? 'Change your arcade' : 'Build your own arcade';
    root.textContent = '';
    root.appendChild(el('form', { class: 'stack', onsubmit: function (e) {
      e.preventDefault();
      if (document.activeElement === picker.find || picked.length < HALL_MIN) return; // Enter in the search
      if (name) name.save();
      hallSubmit(save, error, { do: h ? 'edit' : 'create', code: h ? h.code : undefined, title: title.value, games: picked }, function (r) {
        if (!h) toast(r.point ? '🏅 New badge: Open your own arcade. +1 point!' : 'Your arcade is open!');
      });
    } }, [
      el('div', { class: 'grid2' }, [el('label', {}, ['Name of the arcade', title]), name && name.el]),
      picker.find,
      picker.tiles,
      el('div', { class: 'pick-foot' }, [picker.count, error, save])
    ]));
    $('dlg-hall').showModal();
    root.scrollTop = 0;
  }

  // Opened from a friend's link (#hall=<code>). Used up when it is read, so a reloaded page doesn't ask again.
  var invited = '', guest = '';
  function inviteFromHash() {
    var m = /^#(hall|friend)=([0-9A-Za-z]{8})$/.exec(location.hash);
    if (!m) return;
    if (m[1] === 'hall') invited = m[2].toUpperCase(); else guest = m[2].toUpperCase();
    history.replaceState(null, '', location.pathname + location.search);
  }
  // Inviting friends (Kalle, 28 Dec 2026): the mailbox knows if this player is new (worker/invites.js). Nobody else is told anything.
  function welcomeFriend() {
    var code = guest;
    if (!code || !guestApi()) return;
    guest = '';
    guestPost('/invites', { do: 'accept', code: code, cid: lsGet('mb.cid'), name: S.playerName(lsGet(LS_PLAYER)) }).then(function (r) {
      if (!r.welcome || $('dlg-hall').open) return;
      var root = $('hall-dlg-body'), who = S.playerName(r.welcome.name), go = el('button', { type: 'button', class: 'btn primary', text: 'Let’s play!', onclick: function () { $('dlg-hall').close(); } });
      $('hall-dlg-title').textContent = 'Welcome to VB Arcade!';
      root.textContent = '';
      root.appendChild(el('div', { class: 'stack' }, [
        el('div', { class: 'welcome-gift' }, [el('img', { src: 'icons/welcome-basket.svg', alt: '', width: 150, height: 148 })]),
        el('p', { class: 'invite-say' }, [who ? el('b', { text: who }) : 'A friend', ' invited you. Finish a round on ' + r.welcome.need + ' different days, and you both get something for your cabins. This basket is yours!']),
        el('div', { class: 'pick-foot' }, [go])
      ]));
      $('dlg-hall').showModal();
      go.focus();
    }).catch(function () { /* the arcade is open to everyone anyway */ });
  }
  function openInvite() {
    welcomeFriend();
    var code = invited, api = guestApi();
    if (!code || !api) return;
    invited = '';
    fetch(api + '/hall?code=' + code + '&cid=' + encodeURIComponent(lsGet('mb.cid')), { cache: 'no-store' }).then(function (r) {
      return r.json().then(function (j) { if (!r.ok) throw new Error(r.status === 404 ? 'That arcade is gone.' : j.error); return j.hall; });
    }).then(function (h) {
      if (h.joined) { lsSet(LS_HALL_ON, h.code); renderHalls(view()); openOwn('myhall'); if (!$('myhall').hidden) scrollToEl($('own')); return; }
      var d = view(), root = $('hall-dlg-body'), name = hallNameField(), error = el('p', { class: 'error', role: 'alert', hidden: true });
      var join = el('button', { type: 'submit', class: 'btn primary', text: 'Join' });
      $('hall-dlg-title').textContent = '🕹️ ' + h.title;
      root.textContent = '';
      root.appendChild(el('form', { class: 'stack', onsubmit: function (e) {
        e.preventDefault();
        name.save();
        hallSubmit(join, error, { do: 'join', code: h.code }, function () { toast('Welcome to ' + h.title + '!'); });
      } }, [
        el('p', { class: 'invite-say' }, [el('b', { text: S.playerName(h.owner) }), ' invites you to a league in ' + plural(h.games.length, 'game', 'games') + '.']),
        el('div', { class: 'picks' }, h.games.map(function (id) { return S.findGame(d, id); }).filter(Boolean).map(function (g) { return el('div', { class: 'pick' }, [pic(g), el('span', { text: g.title })]); })),
        el('div', { class: 'pick-foot' }, [name.el, error, join])
      ]));
      if ($('dlg-hall').open) $('dlg-hall').close();
      $('dlg-hall').showModal();
      join.focus();
    }).catch(function (e) { toast(e instanceof TypeError ? 'Could not open the invitation. Check your connection.' : e.message, true); });
  }

  return {
    takeHalls: takeHalls, takeSquads: takeSquads, takeDuels: takeDuels, duelsWaiting: duelsWaiting, noticed: function () { pushOpened = true; }, hallPost: hallPost, render: renderHalls,
    topSquad: topSquad, squadNews: squadNews, inviteFromHash: inviteFromHash, openInvite: openInvite
  };
};
