// UI for the planner. Data logic is in store.js, GitHub calls in github.js.
(function () {
  'use strict';

  var S = window.PlannerStore;
  var GH = window.PlannerGitHub;
  var P = window.PlannerPlayer;
  var C = window.Creatures;
  var N = window.Titles;
  var V = window.VBSettings;
  var A = window.ArcadeArrange;
  var K = window.PlayerCard;
  var H = window.Chase;

  var DEFAULTS = { owner: 'Peasant-s-Bargain', repo: 'vp', path: 'data/planner.json', branch: '' };
  var LS_TOKEN = 'planner.token';
  var LS_CFG = 'planner.config';
  var LS_FILTER = 'planner.filter';
  var LS_GUEST = 'planner.guest';
  var LS_HALL = 'planner.hall';     // last Hall of Fame seen { players, games }, shown at once on the next visit   // { cid, name, ratings: { gameId: score } } for guest posts
  var REFRESH_MS = 60000;
  // Starting games, used until the data file exists in the repository.
  // Optional: if the file is not there, the planner simply starts empty.
  // Where people play. On that site it is this page's own address, elsewhere (the internal copy) the full one.
  var PLAYERS = 'https://peasant-s-bargain.github.io';
  var ARCADE = location.origin === PLAYERS ? new URL('./', location.href).href : PLAYERS + '/arcade/';
  // The public game list is generated from vp/data/planner.json and published with the arcade.
  var SEED_URL = ARCADE + 'data/seed.json';

  var state = {
    file: null,          // GitHubFile
    user: null,          // { login, avatar_url }
    remote: S.empty(),   // newest data known to be on GitHub
    pending: [],         // ops shown locally but not yet committed
    saving: false,
    openGameId: null,
    posts: null,         // members: the guest posts as the mailbox keeps them, { games: { id: { ratings, comments } } }
    guestPosts: null,    // { games: { id: { average, count, comments } } } from the guest mailbox
    ranking: null,       // players' world ranking [{ place, name, points, games, wins, podiums }]
    today: null,         // player of the day { day, name, points, games }; null: an older mailbox doesn't say
    me: null,         // this player's own line in the ranking { cid, points, games, place }, null until known
    together: null,   // the week's picture that everyone uncovers together, as the mailbox tells it, null: none
    cup: null,        // the weekly cup as the mailbox tells it (GET /ranking), null: none or an older mailbox
    halls: null,      // the player's own arcades as the mailbox tells them (GET /ranking), null: an older mailbox without them
    hallBadges: null, // badges from closed arcades [{ title, from, to }], null: an older mailbox that can't close them
    saves: false,     // the mailbox can keep a player's progress for a new phone
    challengePoints: false, // the mailbox gives a point for a finished challenge (an older one doesn't)
    hallStatus: 'loading', // 'loading' until the first fresh ranking, then 'ready', 'failed' or 'off' (no ranking to ask for)
    plays: null,         // members: plays.json itself, for the row with what others play
    others: null,        // what other players played last [{ id, ago: minutes }], null until the mailbox has answered
    played: null,        // most played games [{ id, plays, place }], every game starts at 3
    hallTab: '',         // which half of the Hall of Fame shows when it is one at a time: 'players' or 'games', '' until one is picked: see hallTab()
    monthly: null,       // the list that starts over every month (GET /ranking), null: an older mailbox
    records: null,       // own bests beaten this week as the mailbox tells them (GET /ranking), null: an older mailbox
    boardTab: 'hall',    // which part of the board shows: 'hall', 'cup', 'titles' or 'records'
    filter: { text: '', category: '', status: '', priority: '', played: '', sort: 'rank', unrated: false, open: false }
  };

  // ---- Helpers -------------------------------------------------------------

  function $(id) { return document.getElementById(id); }

  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'text') n.textContent = v;
      else if (k === 'class') n.className = v;
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? '' : v);
    });
    (children || []).forEach(function (c) {
      if (c == null || c === false) return;
      n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return n;
  }

  // Screenshot of the game. Games on kallejandersson.github.io get one
  // automatically (planner/thumbs/<folder>.jpg); a game can also set its own
  // "thumbnail" URL in the data.
  var THUMBS = 'https://kallejandersson.github.io/planner/thumbs/';
  function thumbFor(g) {
    if (safeUrl(g.thumbnail)) return g.thumbnail;
    var m = /^https:\/\/kallejandersson\.github\.io\/([A-Za-z0-9_-]+)\/?/i.exec(g.url || '');
    return m ? THUMBS + m[1] + '.jpg' : null;
  }

  // The heart that makes a game a favourite (kept in js/settings.js). Every heart of the same game follows.
  var HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.500C5 15.500 2.500 12 2.500 8.300 2.500 5.500 4.700 3.500 7.200 3.500c2 0 3.700 1.100 4.800 3 1.100-1.900 2.800-3 4.800-3 2.500 0 4.700 2 4.700 4.800 0 3.700-2.500 7.200-9.500 12.200z"/></svg>';
  function heart(g) {
    var b = el('button', { type: 'button', class: 'heart', 'data-heart': g.id, 'data-title': g.title, onclick: function (e) {
      e.stopPropagation();
      if (V.toggleFav(g.id)) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
      paintHearts();
      renderFavs(view());
    }, onkeydown: function (e) { e.stopPropagation(); } });
    b.innerHTML = HEART; // our own drawing
    paintHearts([b]);
    return b;
  }
  function paintHearts(list) {
    var ids = V.favs().ids;
    Array.prototype.forEach.call(list || document.querySelectorAll('.heart'), function (b) {
      var on = ids.indexOf(b.getAttribute('data-heart')) >= 0;
      b.setAttribute('aria-pressed', String(on));
      b.title = on ? 'Remove from favourites' : 'Add to favourites';
      b.setAttribute('aria-label', b.title + ': ' + b.getAttribute('data-title'));
    });
  }
  // The row at the top. On a phone it scrolls sideways.
  function renderFavs(d) {
    d = here(d);
    var list = V.favs().ids.map(function (id) { return S.findGame(d, id); }).filter(function (g) { return g && safeUrl(g.url); });
    $('favs').hidden = !list.length;
    fillRow($('favs-row'), list.map(function (g) { return g.id + ' ' + g.title; }).join('\n'), function () { return list.map(function (g) { return startCard(g); }); });
  }

  // ---- The player's own rows of games (js/arrange.js) ----
  function renderRows(d) {
    d = here(d);
    var rows = A.rows();
    [].forEach.call(document.querySelectorAll('.own-row'), function (x) { if (!rows.some(function (r) { return 'row-' + r.id === x.id; })) x.remove(); });
    rows.forEach(function (r) {
      var id = 'row-' + r.id, root = $(id), list = r.games.map(function (g) { return S.findGame(d, g); }).filter(function (g) { return g && safeUrl(g.url); });
      if (!root) {
        root = el('section', { class: 'start own-row', id: id, 'aria-labelledby': id + '-title' }, [el('div', { class: 'row-head' }, [
          el('h2', { id: id + '-title' }), el('button', { type: 'button', class: 'row-pen', title: 'Change this row', onclick: function () {
            openRowForm(A.rows().filter(function (x) { return x.id === r.id; })[0]);
          } })]), el('div', { class: 'start-row' })]);
        root.querySelector('.row-pen').innerHTML = A.PEN;
        $('planner').appendChild(root); // layout() puts it in its place
      }
      $(id + '-title').textContent = r.icon + ' ' + r.name;
      root.querySelector('.row-pen').setAttribute('aria-label', 'Change ' + r.name);
      root.hidden = !list.length;
      fillRow(root.querySelector('.start-row'), list.map(function (g) { return g.id + ' ' + g.title; }).join('\n'), function () { return list.map(function (g) { return startCard(g); }); });
    });
  }

  // row: the one to change, or null for a new one.
  function openRowForm(row) {
    var d = view(), root = $('row-body'), icon = row ? row.icon : A.ICONS[0];
    var title = el('input', { maxlength: A.ROW.name, placeholder: 'On the bus', required: true, autocomplete: 'off' });
    title.value = row ? row.name : '';
    var save = el('button', { type: 'submit', class: 'btn primary', text: 'Save' });
    var picker = gamePicker(d, d.games.filter(function (g) { return safeUrl(g.url); }), row ? row.games : [], 1, A.ROW.games, save);
    var icons = el('div', { class: 'row-icons', role: 'group', 'aria-label': 'Picture' }, A.ICONS.map(function (x) {
      return el('button', { type: 'button', text: x, 'aria-pressed': String(x === icon), onclick: function () {
        icon = x;
        [].forEach.call(icons.children, function (b) { b.setAttribute('aria-pressed', String(b.textContent === x)); });
      } });
    }));
    $('row-title').textContent = row ? 'Change your row' : 'New row of games';
    root.textContent = '';
    root.appendChild(el('form', { class: 'stack', onsubmit: function (e) {
      e.preventDefault();
      if (document.activeElement === picker.find || !picker.picked.length) return; // Enter in the search
      A.saveRow({ icon: icon, name: title.value, games: picker.picked }, row && row.id);
      $('dlg-row').close();
      if (!row) toast('"' + title.value.trim() + '" is in your arcade now');
    } }, [
      el('label', {}, ['Name of the row', title]), icons, picker.find, picker.tiles,
      el('div', { class: 'pick-foot' }, [picker.count, row ? armable(el('button', { type: 'button', class: 'btn row-delete' }), 'Delete row', 'Really delete?', function () { A.saveRow(null, row.id); $('dlg-row').close(); }) : null, save])
    ]));
    $('dlg-row').showModal();
    root.scrollTop = 0;
  }

  // Tiles of games to pick from: the picked ones first, then the ones played last. picked changes as they are tapped,
  // and save can only be pressed with enough of them.
  function gamePicker(d, games, had, least, most, save) {
    var picked = had.filter(function (id) { return S.findGame(d, id); }), order = {};
    S.recentGames(d, played().last, 500).forEach(function (g, i) { order[g.id] = i; });
    var at = function (g) { return picked.indexOf(g.id) >= 0 ? -1 : g.id in order ? order[g.id] : 1000; };
    games = games.map(function (g, i) { return { g: g, at: at(g), i: i }; }).sort(function (a, b) { return a.at - b.at || a.i - b.i; }).map(function (x) { return x.g; });
    var find = el('input', { type: 'search', placeholder: 'Search games', 'aria-label': 'Search games' }), count = el('b', { class: 'pick-count', role: 'status' });
    var tell = function () { count.textContent = picked.length + ' / ' + most; count.classList.toggle('full', picked.length === most); save.disabled = picked.length < least; };
    var tiles = games.map(function (g) {
      var b = el('button', { type: 'button', class: 'pick', 'aria-pressed': String(picked.indexOf(g.id) >= 0), onclick: function () {
        var i = picked.indexOf(g.id);
        if (i >= 0) picked.splice(i, 1);
        else if (picked.length < most) picked.push(g.id);
        else { count.classList.remove('bump'); void count.offsetWidth; count.classList.add('bump'); return; }
        b.setAttribute('aria-pressed', String(i < 0));
        tell();
      } }, [pic(g, { loading: 'lazy' }), el('span', { text: g.title })]);
      return b;
    });
    find.addEventListener('input', function () {
      var t = find.value.trim().toLowerCase();
      games.forEach(function (g, i) { tiles[i].hidden = g.title.toLowerCase().indexOf(t) < 0; });
    });
    tell();
    return { picked: picked, find: find, count: count, tiles: el('div', { class: 'picks' }, tiles) };
  }

  // Our own play mark (.play-ic in arcade.css): phones draw the ▶ character as an emoji. disc = white on a green disc.
  function playIc(disc) { return el('i', { class: 'play-ic' + (disc ? ' disc' : ''), 'aria-hidden': 'true' }); }

  // The picture on a card. Cards take the small one (planner/thumbs/small/), a third of the size, so a row is there
  // quickly on a phone; the big one is used where it shows large, or when there is no small one yet.
  // A picture that fails is tried again, as a phone loses its connection now and then. Until it is in, the card
  // shows a light blue box (.pic).
  var BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', RETRY = [1500, 5000, 15000];
  function pic(g, attrs, big) {
    var full = thumbFor(g);
    if (!full) return null;
    var small = !big && full.indexOf(THUMBS) === 0 ? THUMBS + 'small/' + full.slice(THUMBS.length).replace(/\.jpg$/, '.webp') : null;
    var tries = 0, img = el('img', Object.assign({ alt: '' }, attrs));
    img.classList.add('pic');
    img.addEventListener('error', function () {
      if (small && img.src === small) { small = null; img.src = full; return; }
      if (img.src !== full) return;
      img.src = BLANK; // no broken picture mark while it waits
      img.classList.add('failed');
      if (tries < RETRY.length) setTimeout(again, RETRY[tries++]);
    });
    function again() {
      if (!img.classList.contains('failed')) return;
      img.classList.remove('failed');
      img.src = full;
    }
    img.retryPic = again;
    img.src = small || full;
    return img;
  }
  function retryPics() {
    Array.prototype.forEach.call(document.querySelectorAll('img.pic.failed'), function (i) { i.retryPic(); });
  }

  function thumbEl(g, href, big) {
    var img = pic(g, { alt: 'Screenshot of ' + g.title, loading: 'lazy', class: 'thumb' + (big ? ' big' : '') }, big);
    if (!img) return null;
    if (!href) return img;
    return el('a', {
      href: href, target: '_blank', rel: 'noopener', class: 'thumb-link', title: 'Play ' + g.title,
      onclick: function (e) { e.stopPropagation(); }, onkeydown: function (e) { e.stopPropagation(); }
    }, [img]);
  }

  function safeUrl(u) { return /^https?:\/\//i.test(u || '') ? u : null; }

  function nowIso() { return new Date().toISOString(); }

  function newId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  function when(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) + ' ' +
      d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  }

  // "2026-12-15" -> "15 Dec 2026", read as a calendar day so time zones can't shift it.
  function day(ymd) {
    if (!ymd) return '';
    var p = ymd.split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function todayYmd() {
    var t = new Date();
    return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
  }

  var toastTimer = null;
  function toast(msg, isErr) {
    var t = $('toast');
    t.textContent = msg;
    t.className = 'toast' + (isErr ? ' err' : '');
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, isErr ? 6000 : 2200);
  }

  // ---- Guest mailbox -------------------------------------------------------
  // Visitors without a token rate and comment through a small Cloudflare Worker
  // (worker/guest-mailbox.js) that saves for them. Its address is "guestApi"
  // in planner.json (and so in the public seed). Without it, guests only browse.

  function guestApi() {
    var u = (state.remote && state.remote.guestApi) || '';
    return /^https:\/\/[^\s]+$/.test(u) ? u.replace(/\/+$/, '') : '';
  }

  function guestMe() {
    var me = {};
    try { me = JSON.parse(localStorage.getItem(LS_GUEST) || '{}') || {}; } catch (e) { me = {}; }
    if (!/^[A-Za-z0-9_-]{8,40}$/.test(me.cid || '')) me.cid = 'v' + newId() + Math.random().toString(36).slice(2, 8);
    me.name = typeof me.name === 'string' ? me.name : '';
    me.ratings = me.ratings && typeof me.ratings === 'object' ? me.ratings : {};
    return me;
  }

  function saveGuestMe(me) {
    try { localStorage.setItem(LS_GUEST, JSON.stringify(me)); } catch (e) { /* private mode */ }
  }

  function loadGuestPosts() {
    var api = guestApi();
    if (!state.guest || !api) return Promise.resolve();
    return fetch(api + '/posts', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (p) { if (p && p.games) { state.guestPosts = p; render(); } }, function () { /* offline: keep what we had */ });
  }

  function guestPost(path, body) {
    var api = guestApi();
    return fetch(api + path, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body) })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (!r.ok) throw new Error(j.error || 'The guest mailbox answered ' + r.status + '.');
          if (j.games) state.guestPosts = { games: j.games };
          return j;
        });
      }, function () { throw new Error('Could not reach the guest mailbox. Check your connection.'); });
  }

  function guestInfo(id) {
    return (state.guestPosts && state.guestPosts.games && state.guestPosts.games[id]) || { average: null, count: 0, comments: [] };
  }

  // Small "Guests ★ 4.2 (3) · 💬 2" line for a card.
  function guestLine(avg, count, comments) {
    if (avg === null && !comments) return null;
    return el('div', { class: 'guest-line', title: 'Ratings and comments from visitors without a sign-in' }, [
      'Guests ', el('span', { class: 'star', text: '★ ' }), avg === null ? '–' : avg.toFixed(1),
      count ? ' (' + count + ')' : '', comments ? ' · ' + comments + ' 💬' : ''
    ]);
  }

  // The ranking is set automatically from ratings and plays (S.autoRank), so it is
  // worked out here every time rather than saved.
  // Guests don't see the team's ratings, so they keep the order in the public seed,
  // which tools/make-seed.js works out the same way from all ratings and plays.
  function view() {
    var d = state.pending.reduce(function (d, op) {
      try { return op.apply(d); } catch (e) { return d; }
    }, S.withPosts(S.normalize(state.remote), state.posts));
    return state.guest ? d : S.autoRank(d, state.played);
  }

  // Two clicks to confirm destructive buttons, without browser pop-ups.
  function armable(btn, label, armedLabel, action) {
    var timer = null;
    btn.textContent = label;
    btn.addEventListener('click', function () {
      if (btn.classList.contains('armed')) { clearTimeout(timer); action(); return; }
      btn.classList.add('armed');
      btn.textContent = armedLabel;
      timer = setTimeout(function () { btn.classList.remove('armed'); btn.textContent = label; }, 3000);
    });
    return btn;
  }

  // ---- Saving --------------------------------------------------------------

  function run(op) {
    if (state.guest) return;
    try { op.apply(view()); } catch (e) { toast(e.message, true); return; }
    state.pending.push(op);
    render(true);
    pump();
  }

  function pump() {
    if (state.saving || !state.pending.length) return;
    state.saving = true;
    setSavingIndicator();
    var op = state.pending[0];
    // Guest posts are kept by the mailbox, everything else in the planner's own file.
    var saved = op.applyPosts
      ? statsFile('posts').commitOp({ message: op.message, apply: op.applyPosts }, function (d) { return d; }).then(function (res) { state.posts = res.data; })
      : state.file.commitOp(op, S.normalize).then(function (res) { state.remote = res.data; });
    saved.then(function () {
      state.pending.shift();
      $('notice').hidden = true;
    }, function (err) {
      state.pending.shift();
      toast(saveErrorText(err), true);
    }).then(function () {
      state.saving = false;
      setSavingIndicator();
      render();
      if (state.pending.length) pump();
      else toast('Saved to GitHub');
    });
  }

  function saveErrorText(err) {
    if (err.status === 401) return 'Your token was refused. Sign out and sign in with a new one.';
    if (err.status === 403 || err.status === 404) return 'Not saved: your token can read but not write to the repository.';
    return 'Not saved: ' + err.message;
  }

  function setSavingIndicator() {
    $('btn-refresh').textContent = state.saving ? 'Saving…' : 'Refresh';
    $('btn-refresh').disabled = state.saving;
  }

  function loadSeed() {
    if (state.seed !== undefined) return Promise.resolve(state.seed);
    return fetch(SEED_URL, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; })
      .then(function (seed) { state.seed = seed; return seed; });
  }

  // Scores, plays and guest posts, for members: from the mailbox, or its copy in the repository.
  function statsFile(name) {
    var f = state.file, dir = f.path.indexOf('/') === -1 ? '' : f.path.replace(/\/[^/]*$/, '/');
    return new GH.StatsFile(guestApi(), name, new GH.GitHubFile({ token: f.token, owner: f.owner, repo: f.repo, branch: f.branch, path: dir + name + '.json' }));
  }
  function loadMemberPosts() {
    var file = state.file;
    statsFile('posts').load().then(function (res) {
      // Not when signed out meanwhile, or while something is on its way that this does not have yet.
      if (state.file !== file || state.saving || state.pending.length || !res.data) return;
      state.posts = res.data;
      render(true);
    }, function () { /* keep what we had */ });
  }

  function refresh(quiet) {
    if (state.saving || state.pending.length) return Promise.resolve();
    return state.file.load().then(function (res) {
      if (res.data) return res;
      return loadSeed().then(function (seed) { return { data: null, seed: seed }; });
    }).then(function (res) {
      state.file.seed = res.seed || null;
      state.remote = S.normalize(res.data || res.seed);
      $('notice').hidden = !!res.data;
      $('notice').textContent = res.data ? '' :
        'The planner file ' + state.file.path + ' does not exist yet in ' + state.file.owner + '/' + state.file.repo +
        '. It will be created the first time anyone saves' + (res.seed ? ', starting with the games shown here.' : '.');
      render();
      if (!quiet) toast('Up to date');
      loadRanking(); // not returned: nothing waits for the Hall of Fame
      loadMemberPosts();
    }, function (err) {
      if (!quiet) toast('Could not load: ' + err.message, true);
    });
  }

  // For members: how many scores wait for a yes or no, on the button to the page where they are.
  function showHeld(n) {
    var b = $('btn-trends');
    if (!b) return;
    b.textContent = '📈 Trends' + (n ? ' (' + n + ')' : '');
    b.href = 'trends.html' + (n ? '#check' : '');
    if (n) b.title = n + (n === 1 ? ' score waits' : ' scores wait') + ' for your yes or no';
  }

  // ---- Players' world ranking (Hall of Fame) ---------------------------------
  // Every game's world board (data/scores.json) gives points: last place gets 1, first place the most (boardPoints in js/store.js).
  // Members count it from scores.json with their token; guests ask the mailbox.
  function loadRanking(tries) {
    tries = tries || 0;
    if (!tries) { renderPlayingAs(); sendPlayerName(); }
    // Show the last ranking seen at once, so the widget is there while the fresh one loads.
    if (!state.ranking && !state.played) {
      try {
        var saved = JSON.parse(localStorage.getItem(LS_HALL) || 'null');
        if (saved && Array.isArray(saved.players)) {
          state.ranking = saved.players;
          state.played = Array.isArray(saved.games) ? saved.games : null;
          state.today = saved.today || null;
          state.challengePoints = !!saved.challengePoints;
          state.me = saved.me || null;
          state.cup = saved.cup || null; state.together = saved.together || null; state.titles = saved.titles || null; state.saves = !!saved.saves;
          state.halls = saved.halls || null; state.hallBadges = saved.hallBadges || null;
          renderHall();
        }
      } catch (e) { /* ignore */ }
    }
    var p, cid = lsGet('mb.cid');
    var mine = function (m) { return m && typeof m.points === 'number' ? { cid: cid, points: m.points, most: m.most, games: m.games, place: m.place, cups: m.cups, boards: m.boards, earned: m.earned } : null; };
    var ids = function () { return view().games.map(function (g) { return g.id; }); };
    if (state.file) {
      var stats = function (name) { return statsFile(name).load(); };
      // Whether challenges give points is up to the mailbox, so ask it. Once a point is saved the answer is known anyway.
      // It also tells about the weekly cup.
      // It never holds up the Hall of Fame for more than a few seconds.
      var answer = !guestApi() ? null : fetch(guestApi() + '/ranking?cid=' + encodeURIComponent(cid), { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { return j || {}; }, function () { return {}; });
      // The player's own arcades come only from the mailbox, so they are taken however late it answers.
      if (answer) answer.then(function (j) { if (j.together !== undefined) { state.together = j.together; renderTogether(view()); } if (j.records || j.monthly) { state.records = j.records || null; state.monthly = j.monthly || null; renderRecords(view()); renderMonth(); renderBoard(); } takeHalls(j); takeSquads(j); takePrefs(j); renderHalls(view()); layout(); });
      var asked = !answer ? {} : Promise.race([
        answer,
        new Promise(function (done) { setTimeout(done, 4000, {}); })
      ]);
      p = Promise.all([stats('scores'), stats('plays').catch(function () { return { data: null }; }), asked]).then(function (res) {
        state.plays = res[1].data || {};
        showHeld(S.heldScores(res[0].data).waiting.length);
        return { players: S.playerRanking(res[0].data, ids(), undefined, view()), games: S.mostPlayed(res[1].data, ids()), today: S.playerOfDay(res[0].data, ids(), S.swedishDay()), me: mine(Object.assign(S.playerStanding(res[0].data, ids(), cid), { earned: S.earned(res[0].data, ids(), cid) })), others: S.othersPlaying(res[1].data, ids(), cid, Date.now()), challengePoints: !!res[2].challengePoints || !!(res[0].data && res[0].data.bonus), cup: res[2].cup || null, titles: S.titles(res[0].data, view(), cid), saves: !!res[2].saves, halls: res[2].halls, squads: res[2].squads, squadsOpen: res[2].squadsOpen, squadFrom: res[2].squadFrom, hallFrom: res[2].hallFrom, hallBadges: res[2].hallBadges };
      });
    } else if (state.guest && guestApi()) {
      p = fetch(guestApi() + '/ranking?cid=' + encodeURIComponent(cid), { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          if (!j || !Array.isArray(j.players)) return null;
          takePrefs(j);
          // An older mailbox sends no games: count every game from 3 so the list still shows.
          return { players: j.players, games: Array.isArray(j.games) ? j.games : S.mostPlayed(null, ids()), today: j.today || null, me: mine(j.me), others: Array.isArray(j.others) ? j.others : [], challengePoints: !!j.challengePoints, cup: j.cup || null, titles: j.titles || null, saves: !!j.saves, halls: j.halls, squads: j.squads, squadsOpen: j.squadsOpen, squadFrom: j.squadFrom, hallFrom: j.hallFrom, hallBadges: j.hallBadges, records: j.records, monthly: j.monthly, together: j.together || null };
        });
    } else {
      p = Promise.resolve(null);
    }
    var retry = function () {
      // No answer: the row with what others play shows what the page knows by itself meanwhile.
      if (!state.others) { state.others = []; renderStart(view()); }
      // A busy mailbox or a dropped request must not leave the widget missing: try again soon.
      if (tries >= RANKING_RETRIES.length) {
        if (state.hallStatus === 'loading') { state.hallStatus = 'failed'; renderHall(); }
        return false;
      }
      return new Promise(function (done) { setTimeout(done, RANKING_RETRIES[tries]); })
        .then(function () { return loadRanking(tries + 1); });
    };
    return p.then(function (r) {
      if (!r) {
        if (state.file || (state.guest && guestApi())) return retry();
        state.hallStatus = 'off';
        state.others = [];
        renderStart(view());
        renderHall();
        return false;
      }
      var playsChanged = JSON.stringify(r.games) !== JSON.stringify(state.played);
      state.ranking = r.players; state.played = r.games; state.today = r.today; state.me = r.me; state.others = r.others; state.challengePoints = r.challengePoints;
      state.cup = r.cup; state.titles = r.titles; state.saves = r.saves;
      if (r.together !== undefined) state.together = r.together;
      if (r.records) state.records = r.records;
      if (r.monthly) state.monthly = r.monthly;
      takeHalls(r);
      takeSquads(r);
      notePassed(r.me);
      state.hallStatus = 'ready';
      try { localStorage.setItem(LS_HALL, JSON.stringify({ players: r.players, games: r.games, today: r.today, me: r.me, challengePoints: r.challengePoints, cup: r.cup, together: state.together, titles: r.titles, saves: r.saves, halls: state.halls, hallBadges: state.hallBadges })); } catch (e) { /* private mode */ }
      // Plays move the automatic game ranking too (render() does not draw the Hall of Fame).
      if (playsChanged) render(); else renderStart(view());
      renderHall();
      return true;
    }, retry);
  }
  // ---- "You are playing as ..." -----------------------------------------------
  // Every visitor has a name from the start (js/player.js, which also shares it with the
  // games). It is shown in the pink banner, where it can be changed.
  // "lb.sent.<game>" is the last score each game sent.
  var LS_PLAYER = 'lb.name';

  function lsGet(key) { try { return localStorage.getItem(key) || ''; } catch (e) { return ''; } }

  // The most points the player ever had (an older mailbox doesn't tell): what they opened stays open when points go down.
  function mostOf(me) { return Math.max(me.most || 0, me.points || 0); }

  // The player's own points and games, as the Hall of Fame counts them: its list only shows the top.
  // Returns { points, games } or null while they are not known.
  function myStanding(name) {
    if (!state.file && !guestApi()) return null;
    if (state.me && state.me.cid === lsGet('mb.cid')) return state.me;
    var sent = lsAll('lb.sent.');
    var scored = Object.keys(sent).some(function (k) {
      try { return JSON.parse(sent[k]).best > 0; } catch (e) { return false; }
    });
    return S.standingByName(state.ranking, name, scored);
  }

  function renderPlayingAs() {
    var root = $('playing-as');
    var name = S.playerName(lsGet(LS_PLAYER));
    renderNameRow();
    window.ArcadeSign.name(name);
    $('btn-my-card').hidden = !howFar();
    root.textContent = '';
    root.hidden = !name;
    if (!name) return;
    var me = howFar() ? myStanding(name) : null;
    root.appendChild(el('p', {}, [
      // "Playing as" on a phone
      el('span', { class: 'my-name' }, [el('span', { class: 'you-are', text: 'You are playing as ' }), el('span', { class: 'as', text: 'Playing as ' }), el('span', { class: 'my-tag' }, [el('b', { text: name }), me ? cupsEl(me.cups) : null])]),
      me ? el('span', { class: 'my-points', text: plural(me.points, 'pt', 'pts') + (me.earned ? ' · +' + me.earned.today + ' today' : '') }) : null
    ]));
    // On the games' address, where the badges are saved. js/player.js takes the player along.
    if (!howFar()) return;
    var to = function (page, icon, long, short) {
      return el('a', { class: 'btn shelf-link', href: P.GAMES + page, target: '_blank', rel: 'noopener', 'aria-label': long }, [icon + ' ', el('span', { class: 'shelf-long', text: long }), el('span', { class: 'shelf-short', text: short })]);
    };
    root.appendChild(el('span', { class: 'my-pages' + (state.greets ? ' greeted' : '') }, [to('/cabin.html', '🏡', 'Your cabin', 'Cabin'), to('/trophies.html', '🏆', 'Trophy shelf', 'Shelf')]));
  }

  // In the settings window: the name, and a field in its place while it is changed (edit).
  function renderNameRow(edit) {
    var root = $('set-name');
    // Redraws from other tabs or a refresh must not throw away what is being typed.
    if (edit === undefined && root.querySelector('form') && $('dlg-settings').open) return;
    var name = S.playerName(lsGet(LS_PLAYER));
    root.textContent = '';
    root.hidden = !name;
    if (!name) return;
    if (!edit) {
      var row = el('button', { type: 'button', class: 'set go', onclick: function () { renderNameRow(true); } }, [
        el('span', { class: 'set-ic', 'aria-hidden': 'true', text: '👤' }), el('span', {}, [el('b', { text: 'Change name' }), el('small', { text: name })])
      ]);
      root.appendChild(row);
      if (edit === false) row.focus();
      return;
    }
    var box = el('input', { id: 'player-name', maxlength: 14, 'aria-label': 'Your player name', placeholder: 'Your name', autocomplete: 'nickname' });
    box.value = S.isGivenName(name) ? '' : name;
    root.appendChild(el('form', { class: 'set name-form', onsubmit: function (e) {
      e.preventDefault();
      var next = S.playerName(box.value);
      if (!next) { box.focus(); return; }
      if (S.isRude(box.value)) { toast('Pick a friendlier name.', true); box.focus(); return; }
      changePlayerName(name, next);
    } }, [
      box,
      el('button', { type: 'submit', class: 'btn primary', text: 'Save' }),
      el('button', { type: 'button', class: 'btn', text: 'Cancel', onclick: function () { renderNameRow(false); } })
    ]));
    box.focus();
  }

  // ---- Settings that others notice: visits, challenges and the picture ----------
  // The mailbox keeps them (POST /me), so they are the same in the games and on another phone. An older mailbox
  // sends none, and then they do not show. LS_PREFS: { cid, visits, squads, pic, at: when they were changed here }.
  var LS_PREFS = 'planner.prefs', picking = false;
  function savePrefs(p, at) {
    state.prefs = { visits: p.visits, squads: p.squads, pic: p.pic, card: p.card };
    lsSet(LS_PREFS, JSON.stringify(Object.assign({ cid: lsGet('mb.cid'), at: at }, state.prefs)));
  }
  function takePrefs(j) {
    // New greetings in the guest book of the player's room: a red dot on the way there.
    if (j.greets !== undefined && j.greets !== state.greets) {
      state.greets = j.greets;
      document.querySelectorAll('.my-pages').forEach(function (e) { e.classList.toggle('greeted', !!j.greets); });
    }
    if (!j.prefs) return;
    var cid = lsGet('mb.cid'), had = null;
    try { had = JSON.parse(lsGet(LS_PREFS)); } catch (e) { /* none yet */ }
    state.pets = (j.me && j.me.pets) || [];
    state.won = (j.me && j.me.won) || [];
    // Another server of the mailbox may not know the newest change yet.
    if (had && had.cid === cid && Date.now() - had.at < 90e3) j = { prefs: had };
    // The player turned out to be known in the games under another id: a no stays a no.
    var no = {};
    ['visits', 'squads'].forEach(function (k) { if (had && had.cid !== cid && had[k] === false && j.prefs[k]) no[k] = false; });
    if (Object.keys(no).length) {
      state.prefs = j.prefs;
      if (!state.prefBusy) setPref(no); // when that fails, LS_PREFS still has the old id and the next ranking tries again
      return;
    }
    savePrefs(j.prefs, had && had.cid === cid ? had.at : 0);
    renderPrefs();
  }
  function setPref(change) {
    var before = state.prefs;
    state.prefs = Object.assign({}, before, change);
    $('pref-error').hidden = true;
    state.prefBusy = true;
    renderPrefs();
    return guestPost('/me', Object.assign({ cid: lsGet('mb.cid') }, change)).then(function (r) {
      savePrefs(r.prefs, Date.now());
      if ('pic' in change) loadRanking();
    }, function (e) {
      state.prefs = before;
      $('pref-error').textContent = 'Not saved. ' + e.message;
      $('pref-error').hidden = false;
      $('pref-error').scrollIntoView({ block: 'nearest' });
    }).then(function () { state.prefBusy = false; renderPrefs(); });
  }
  function renderPrefs() {
    var p = state.prefs, root = $('set-pic');
    $('set-prefs').hidden = root.hidden = !p;
    if (!p) return;
    [].forEach.call(document.querySelectorAll('[data-pref]'), function (b) { b.setAttribute('aria-checked', String(p[b.getAttribute('data-pref')])); });
    // Your picture: one of the creatures of the week that live on the trophy shelf.
    var pets = state.pets || [], at = document.activeElement, focus = root.contains(at) ? at.getAttribute('data-pic') : null;
    root.textContent = '';
    if (!pets.length) {
      root.appendChild(el('div', { class: 'set' }, [el('span', { class: 'set-ic', 'aria-hidden': 'true', text: '🐾' }),
        el('span', {}, [el('b', { text: 'Your picture' }), el('small', { text: 'Finish ' + C.NEED + ' challenges in a week to win a creature' })])]));
      return;
    }
    root.appendChild(el('button', { type: 'button', class: 'set go', 'data-pic': 'open', 'aria-expanded': String(picking), onclick: function () { picking = !picking; renderPrefs(); } }, [
      el('span', { class: 'set-ic', 'aria-hidden': 'true' }, [petEl(p.pic) || '🐾']),
      el('span', {}, [el('b', { text: 'Your picture' }), el('small', { text: p.pic ? C.name(p.pic) : 'Shown beside your name' })])
    ]));
    if (picking) {
      root.appendChild(el('div', { class: 'pet-grid', role: 'group', 'aria-label': 'Your picture' }, [''].concat(pets.slice().reverse()).map(function (w) {
        return el('button', { type: 'button', 'data-pic': w || 'none', 'aria-pressed': String(p.pic === w), onclick: function () { if (p.pic !== w && !state.prefBusy) setPref({ pic: w }); } }, [petEl(w), w ? C.name(w) : 'None']);
      })));
    }
    var back = focus && root.querySelector('[data-pic="' + focus + '"]');
    if (back) back.focus();
  }

  function changePlayerName(from, to) {
    if (from === to) { renderNameRow(false); return; }
    if (!P.rename(to)) { $('dlg-settings').close(); toast('This browser does not let the page save your name.', true); return; }
    renderNameRow(false);
    renderPlayingAs();
    // Show it in the ranking at once, unless two players share the old name.
    var same = (state.ranking || []).filter(function (p) { return S.playerName(p.name) === from; });
    if (same.length === 1) { same[0].name = to; renderHall(); }
    toast('You are now ' + to);
    sendPlayerName();
    if (state.halls && state.halls.length) hallPost({ do: 'me' }).catch(function () { /* the boards tell the name too */ });
  }

  // Tells the world boards about a new name: each game's last score is sent again with it.
  // What does not get through (offline, or the mailbox says slow down) goes on a later visit.
  var sendingName = false;
  function sendPlayerName() {
    var api = guestApi(), cid = lsGet('mb.cid');
    if (sendingName || !api || !cid) return Promise.resolve();
    sendingName = true;
    var step = function () {
      var name = S.playerName(lsGet(LS_PLAYER));
      var next = name && S.scoresToRename(lsAll('lb.sent.'), name)[0];
      if (!next) return null;
      return fetch(api + '/score', {
        method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: JSON.stringify({ game: next.game, cid: cid, name: name, best: next.sent.best, today: next.sent.today, day: next.sent.day })
      }).then(function (res) {
        // 400 and 404: the mailbox will never take this one, so don't ask again.
        if (!res.ok && res.status !== 400 && res.status !== 404) return null;
        next.sent.name = name;
        localStorage.setItem(next.key, JSON.stringify(next.sent));
        return step();
      });
    };
    return Promise.resolve().then(step).catch(function () { /* next visit */ }).then(function () { sendingName = false; });
  }

  // Everything in localStorage whose key starts with prefix: { key: text }.
  function lsAll(prefix) {
    var out = {};
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k.indexOf(prefix) === 0) out[k] = localStorage.getItem(k);
      }
    } catch (e) { /* private mode */ }
    return out;
  }

  var RANKING_RETRIES = [700, 1500, 3000, 15000, 45000];

  // The games never wait for the Hall of Fame: it shows a spinner until its ranking arrives.
  function showPlanner() {
    $('planner').classList.remove('loading');
    $('planner').hidden = false;
    renderHall(); // sizes need the page on screen
  }

  function hallSpinner() { return el('span', { class: 'spinner', 'aria-hidden': 'true' }); }

  // The Hall of Fame before there is anything to list: a spinner, or a way to try again.
  function renderHallWait(root) {
    root.className = 'hall';
    root.appendChild(el('div', { class: 'hall-head' }, [el('h2', { text: '🏆 Hall of Fame' })]));
    root.appendChild(el('div', { class: 'hall-wait', role: 'status' }, state.hallStatus === 'failed' ? [
      'Could not load the ranking.',
      el('button', { type: 'button', class: 'btn', text: 'Try again', onclick: function () {
        state.hallStatus = 'loading';
        renderHall();
        loadRanking();
      } })
    ] : [hallSpinner(), ' Loading the ranking…']));
  }

  // The top 10 on every screen: the widget keeps its size, so the lists scroll inside it (Kalle, 27 Dec 2026).
  var HALL_TOP = 10;
  var hallAt = { players: 0, games: 0 }; // how far the two lists are scrolled: it is redrawn when a ranking or a new width comes in
  function hallSmall() { return !!(window.matchMedia && window.matchMedia('(max-width: 560px)').matches); }
  var MEDALS = ['🥇', '🥈', '🥉'];

  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

  // Someone who has not played yet meets the most played games first, on every screen (Kalle, 26 Dec 2026).
  // The players are one press away, and first again once a game is played.
  function firstTime() { return howFar() < STEP.own; }
  function hallTab() { return state.hallTab || (firstTime() ? 'games' : 'players'); }

  // Narrow screens show players or most played, one at a time (keep in step with css/retro.css).
  function hallTabs() { return !!(window.matchMedia && window.matchMedia('(max-width: 1000px)').matches); }

  function renderHall() {
    renderPlayingAs(); // the player's own points come with the ranking
    var mine = howFar() ? myStanding(S.playerName(lsGet(LS_PLAYER))) : null;
    if (mine) window.ArcadeLook.points(mostOf(mine), state.hallStatus === 'ready'); // looks are earned with them
    renderBoard(); // first, as the sizes need it on screen
    var was = state.hallEmpty;
    drawHall();
    if (was !== state.hallEmpty) renderBoard();
  }

  function drawHall() {
    var root = $('hall');
    var list = state.ranking || [];
    var d = view();
    var titles = {};
    d.games.forEach(function (g) { titles[g.id] = g.title; });
    var played = S.mostPlayedShown(state.played).filter(function (g) { return titles[g.id]; });
    // Where the lists are now, also when the browser has not told about the last scroll yet.
    ['players', 'games'].forEach(function (key) { var l = root.querySelector('.hall-' + key); if (l && l.offsetHeight) hallAt[key] = l.scrollTop; });
    root.textContent = '';
    var none = !list.length && !played.length;
    state.hallEmpty = none && (state.hallStatus === 'ready' || state.hallStatus === 'off');
    if (state.hallEmpty) return;
    if (none) { renderHallWait(root); return; }
    var nGames = d.games.length;
    var top = list.slice(0, 3);
    // Podium order: 2nd, 1st, 3rd.
    var podium = [top[1], top[0], top[2]].filter(Boolean).map(function (p) {
      var i = list.indexOf(p);
      return el('div', { class: 'step step-' + (i + 1) + (p.won ? ' has-wins' : ''), 'data-player': String(i) }, [
        el('div', { class: 'who-medal', text: MEDALS[i] }),
        cupName(p),
        el('div', { class: 'hall-points' }, [el('b', { text: String(p.points) }), ' pts']),
        el('div', { class: 'hall-sub', text: plural(p.wins, 'win', 'wins') + ' · ' + plural(p.games, 'game', 'games') }),
        el('div', { class: 'block', text: String(p.place) })
      ]);
    });
    var rest = list.slice(3, HALL_TOP), me = myRow(list), below = me && list.slice(0, HALL_TOP).indexOf(me) < 0;
    var best = list.length ? list[0].points || 1 : 1;
    var phone = hallTabs(), one = phone || (firstTime() && played.length > 0 && list.length > 0);
    var tab = !one ? '' : played.length ? hallTab() : 'players';
    var tabBtn = function (key, label) {
      return el('button', { type: 'button', class: 'hall-tab' + (tab === key ? ' on' : ''), 'aria-pressed': String(tab === key), text: label,
        onclick: function () { state.hallTab = key; renderHall(); } });
    };
    var dayStar = playerOfDayEl();
    var look = 'hall' + (phone ? '' : ' hall-wide') + (tab ? ' hall-one' : '');
    root.className = look + (tab ? ' hall-tab-' + tab : '');
    root.appendChild(el('div', { class: 'hall-head' }, [
      el('h2', { text: '🏆 Hall of Fame' }),
      // The last ranking seen is shown while the fresh one loads.
      state.hallStatus === 'loading' ? hallSpinner() : null,
      el('p', { class: 'hall-rule', text: 'Every game counts.' }),
      el('div', { class: 'hall-tabs', role: 'group', 'aria-label': 'Show' }, [tabBtn('players', 'Players'), tabBtn('games', 'Most played')])
    ]));
    // How long a bar is. On a computer it lies behind the whole line (--part).
    var part = function (n, most) { return Math.max(4, Math.round(100 * n / most)) + '%'; };
    // Most played: as high as the players beside it (or, on a phone, as the players' tab), the rest a scroll away.
    var bestPlays = played.length ? played[0].plays : 1;
    var gameRows = played.slice(0, HALL_TOP).map(function (g) {
      return el('li', { style: '--part:' + part(g.plays, bestPlays) }, [
        el('span', { class: 'hall-place', text: '#' + g.place }),
        el('button', { type: 'button', class: 'hall-game', text: titles[g.id], title: titles[g.id], onclick: function () { openGame(g.id); } }),
        el('span', { class: 'hall-bar' }, [el('i', { style: 'width:' + part(g.plays, bestPlays) })]),
        el('span', { class: 'hall-plays' }, [el('b', { text: String(g.plays) }), playIc()])
      ]);
    });
    var gamesList = el('ol', { class: 'hall-list hall-games', 'aria-label': 'Most played games' }, gameRows);
    var gamesCol = played.length ? el('div', { class: 'hall-col hall-col-games' }, [
      el('h3', { class: 'hall-col-title', text: '🎮 Most played', title: 'Times started. Every game starts at ' + S.PLAYS_START + '.' }),
      gamesList
    ]) : null;
    var playerRow = function (p) {
      var at = list.indexOf(p), sub = p.wins === undefined ? '' : plural(p.wins, 'win', 'wins') + ' · ';
      var attrs = { class: [p.won ? 'has-wins' : '', p === me ? 'me' : ''].join(' ').trim(), style: '--part:' + part(p.points, best) };
      if (at >= 0) attrs['data-player'] = String(at);
      return el('li', attrs, [
        el('span', { class: 'hall-place', text: '#' + p.place }),
        at >= 0 ? cupName(p) : el('b', { class: 'hall-name', text: p.name }),
        el('span', { class: 'hall-bar' }, [el('i', { style: 'width:' + part(p.points, best) })]),
        el('span', { class: 'hall-points' }, [el('b', { text: String(p.points) }), ' pts']),
        el('span', { class: 'hall-sub', text: sub + plural(p.games, 'game', 'games') })
      ]);
    };
    var playersList = el('ol', { class: 'hall-list hall-players', start: '4' }, rest.map(playerRow));
    var body = el('div', { class: 'hall-body' }, [
      list.length ? el('div', { class: 'podium' }, podium) : null,
      rest.length ? el('div', { class: 'hall-col hall-col-players' }, [
        playersList,
        below && phone ? el('ol', { class: 'hall-list hall-players hall-mine', 'aria-label': 'Your place' }, [playerRow(me)]) : null
      ]) : null,
      gamesCol
    ]);
    root.appendChild(body);
    // No room in the head of a narrow screen: there it takes the place of the counts.
    // Its tab for most played has the sort button there instead.
    var foot = [phone && dayStar ? (tab === 'games' && gamesCol ? null : dayStar) : el('span', { class: 'muted small', text: plural(list.length, 'player', 'players') + ' · ' + plural(nGames, 'game', 'games') + ' in the arcade' }), phone ? null : dayStar];
    if (gamesCol && tab !== 'players') {
      foot.push(el('button', { type: 'button', class: 'btn', text: 'Sort games on most played', onclick: sortByPlays }));
    }
    root.appendChild(el('div', { class: 'hall-foot' }, foot));
    // Measured with the players on screen, also when the other tab is open.
    if (tab) root.className = look + ' hall-tab-players';
    if (!phone) fitWide(root, body, list, me, rest.length ? playersList : null, playerRow);
    else if (rest.length) fitPlayers(body, playersList);
    if (gamesCol) fitGames(root, body, gamesCol, gamesList, tab, look);
    if (tab) root.className = look + ' hall-tab-' + tab;
    hallScroll(playersList, 'players');
    hallScroll(gamesList, 'games');
  }

  // The player's own line in the ranking, null while they are not in it. The list has no visitor ids, so it is
  // found by place, points and games, and by name when others have the same. Someone far below the players that
  // the mailbox sends gets a line made of what it tells about them.
  function myRow(list) {
    var name = S.playerName(lsGet(LS_PLAYER)), me = howFar() ? myStanding(name) : null;
    if (!me || !me.place) return null;
    var same = list.filter(function (p) { return p.place === me.place && p.points === me.points && p.games === me.games; });
    if (same.length > 1) same = same.filter(function (p) { return S.playerName(p.name) === name; });
    if (same.length) return same[0];
    return name && me.place > HALL_TOP ? { place: me.place, name: name, points: me.points, games: me.games } : null;
  }

  // ---- Where a player is number one ----
  // Opens beside a player in the Hall of Fame on hover with a mouse. A tap opens their card instead, which has the same list.
  // It lives outside the Hall of Fame, which is redrawn every time the ranking loads.
  // An older mailbox sends no "won" list; then nothing opens.
  var wins = { el: null, name: '', timer: null };

  function hallNameEl(p) {
    var name = S.playerName(p.name);
    return el('button', { type: 'button', class: 'hall-name', text: name, title: name, 'aria-haspopup': 'dialog', 'aria-label': name + ', player card' });
  }

  // 🏆 beside the name of someone who has won weekly cups, with the number when it is more than one.
  function cupsEl(n) {
    return n ? el('span', { class: 'cups', title: plural(n, 'weekly cup', 'weekly cups') + ' won', role: 'img', 'aria-label': plural(n, 'weekly cup', 'weekly cups') + ' won', text: '🏆' + (n > 1 ? n : '') }) : null;
  }
  // The picture a player has chosen, a creature of the week by its Monday. Nothing without one.
  function petEl(week) {
    if (!/^\d{4}-\d\d-\d\d$/.test(week || '')) return null;
    var s = el('span', { class: 'pet-pic', 'aria-hidden': 'true' });
    s.innerHTML = C.draw(week); // our own drawing, nothing from outside in it
    return s;
  }
  function cupName(p) {
    var name = p.cups ? el('div', { class: 'hall-cup-name' }, [hallNameEl(p), cupsEl(p.cups)]) : hallNameEl(p), pet = petEl(p.pic);
    return pet ? el('div', { class: 'hall-with-pic' }, [pet, name]) : name;
  }

  // ---- The player card (js/card.js) ----
  // The names and pictures of the badges are on the games' address, and only asked for when a card needs them.
  var bookAsked = null;
  function badgeBook() {
    if (!bookAsked) bookAsked = Promise.all(['badgebook.js', 'trophies.js'].map(function (f) {
      return new Promise(function (done, fail) { document.head.appendChild(el('script', { src: P.GAMES + '/shared/' + f, onload: done, onerror: fail })); });
    })).catch(function () { bookAsked = null; }); // no connection: asked again with the next card
    return bookAsked;
  }
  function badgeOf(id) { return K.badge(id, window.BadgeBook, window.Trophies && window.Trophies.ARCADE, C.name); }
  function badgeEl(b) { return el('span', { class: 'badge-ic', 'aria-hidden': 'true' }, [b.pet ? petEl(b.pet) : b.icon]); }

  // The player's own card, also when they are not on the list.
  function myCard() {
    var name = S.playerName(lsGet(LS_PLAYER)), me = myStanding(name) || {}, p = state.prefs || {}, boards = me.boards || {};
    var out = { name: name, points: me.points || 0, most: mostOf(me), place: me.points ? me.place : 0, cups: me.cups, pic: p.pic, card: p.card,
      titles: (state.titles || []).filter(function (t) { return t.mine; }).map(function (t) { return t.category; }), won: Object.keys(boards).filter(function (id) { return boards[id].place === 1; }) };
    return Object.assign(out, S.cardFacts(boards, view()));
  }
  // Is this line of the ranking the player's own? It has no visitor ids, so everything it says has to fit.
  function isMe(p) {
    var me = state.me;
    return !!me && S.playerName(p.name) === S.playerName(lsGet(LS_PLAYER)) && p.points === me.points && p.games === me.games && p.place === me.place;
  }

  // p: a line of the ranking, or myCard(). line: the same line of the ranking, for the button to chase them. With an older mailbox it only says where the player is first.
  function openCard(p, mine) {
    var line = p;
    if (!mine && isMe(p)) { mine = true; p = myCard(); }
    if (!mine && !p.kinds) {
      var first = {};
      (p.won || []).forEach(function (id) { first[id] = { place: 1, of: 1 }; });
      p = Object.assign({}, p, S.cardFacts(first, view()));
    }
    drawCard(p, mine, line);
    if (!$('dlg-card').open) $('dlg-card').showModal();
    $('dlg-card').scrollTop = 0;
  }
  function drawCard(p, mine, line) {
    var root = $('card-body');
    root.textContent = '';
    root.appendChild(cardEl(p));
    if (mine && state.prefs && state.prefs.card !== undefined) root.appendChild(el('button', { type: 'button', class: 'btn primary card-make', text: '🎨 Design your card', onclick: function () { designCard(p); } }));
    var chase = !mine && line && chaseButton(line);
    if (chase) root.appendChild(chase);
    var games = view().games.filter(function (g) { return (p.won || []).indexOf(g.id) >= 0; }).sort(function (a, b) { return a.title.localeCompare(b.title); });
    if (games.length) root.appendChild(el('details', { class: 'card-wins' }, [
      el('summary', { text: '👑 Number one in ' + plural(games.length, 'game', 'games') }),
      el('ul', {}, games.map(function (g) { return el('li', {}, [safeUrl(g.url) ? el('a', { class: 'win-game', href: g.url, target: '_blank', rel: 'noopener' }, [playIc(), g.title]) : g.title]); }))
    ]));
  }
  // Anything with a card's background on it.
  function backed(tag, attrs, style, kids) {
    var art = window.CardArt.svg(style), box = el(tag, attrs, kids);
    box.classList.add('c-' + style);
    if (art) { box.classList.add('drawn'); box.insertAdjacentHTML('afterbegin', art); }
    return box;
  }

  function cardEl(p) {
    var name = S.playerName(p.name), card = p.card || { style: 'night', badges: [] }, best = p.best && S.findGame(view(), p.best.id);
    // The title that goes with the line under it comes first.
    var kinds = p.kinds || [], titles = kinds.concat(p.titles || []).filter(function (c, i, all) { return (p.titles || []).indexOf(c) >= 0 && all.indexOf(c) === i; });
    var badges = el('div', { class: 'card-badges' }), fill = function () {
      badges.textContent = '';
      card.badges.map(badgeOf).filter(Boolean).forEach(function (b) {
        badges.appendChild(el('div', { class: 'card-badge', title: b.name + ' · ' + b.from }, [badgeEl(b), el('b', { text: b.name })]));
      });
    };
    fill();
    if (card.badges.some(function (id) { return !badgeOf(id); })) badgeBook().then(fill);
    return backed('div', { class: 'pcard' }, card.style, [
      el('div', { class: 'card-face' }, [petEl(p.pic) || el('span', { class: 'card-letter', 'aria-hidden': 'true', text: name.replace(/^The /, '').charAt(0).toUpperCase() })]),
      el('h2', { class: 'card-name' }, [name, cupsEl(p.cups)]),
      titles.length ? el('p', { class: 'card-title', title: titles.map(N.name).join('\n') }, [N.icon(titles[0]) + ' ' + N.name(titles[0]),
        titles.length > 1 ? el('span', { text: ' +' + (titles.length - 1), 'aria-label': 'and ' + plural(titles.length - 1, 'more title', 'more titles') }) : null]) : null,
      el('p', { class: 'card-line', text: K.tagline(p.kinds, name) }),
      card.badges.length ? badges : null,
      best && safeUrl(best.url) ? el('a', { class: 'card-best start-card', href: best.url, target: '_blank', rel: 'noopener', title: 'Play ' + best.title }, [
        pic(best), el('span', {}, [el('small', { text: 'Best game' }), el('b', { text: best.title })]), el('span', { class: 'card-place', text: '#' + p.best.place })
      ]) : null,
      p.place ? el('p', { class: 'card-points' }, ['#' + p.place + ' in the Hall of Fame', el('b', { text: plural(p.points, 'pt', 'pts') })]) : null
    ]);
  }

  // Everything is tried on the card first and saved in one go.
  function designCard(p) {
    var root = $('card-body'), had = p.card || { style: 'night', badges: [] }, now = { style: had.style, badges: had.badges.slice(), pic: p.pic || '' };
    var pets = (state.pets || []).slice().reverse(), show = el('div', {}), error = el('p', { class: 'error', role: 'alert', hidden: true });
    var paint = function () {
      show.textContent = '';
      show.appendChild(cardEl(Object.assign({}, p, { pic: now.pic, card: now })));
      [].forEach.call(root.querySelectorAll('[data-pick]'), function (b) {
        var x = b.getAttribute('data-pick');
        b.setAttribute('aria-pressed', String(x === 's-' + now.style || x === 'p-' + now.pic || now.badges.indexOf(x.slice(2)) >= 0 && x[0] === 'b'));
      });
      count.textContent = now.badges.length + ' / ' + K.BADGES;
      // One that is not earned yet can be tried on, not saved.
      var ok = K.open(now.style, p.most || 0, had.style), it = K.STYLES.filter(function (x) { return x.id === now.style; })[0];
      save.disabled = !ok;
      save.textContent = ok ? 'Save' : '🔒 ' + (p.most || 0) + ' / ' + it.points + ' points';
    };
    var count = el('span', { class: 'pick-count', role: 'status' });
    var button = function (key, cls, kids, on, label) { return el('button', { type: 'button', class: cls, 'data-pick': key, title: label, 'aria-label': label, onclick: function () { on(); paint(); } }, kids); };
    var badges = el('div', { class: 'badge-grid', role: 'group', 'aria-label': 'Badges' }), list = K.toPick(state.won || []);
    var fill = function () {
      badges.textContent = '';
      list.forEach(function (id) {
        var b = badgeOf(id);
        if (b) badges.appendChild(button('b-' + id, 'badge-pick', [badgeEl(b), el('b', { text: b.name })], function () {
          var i = now.badges.indexOf(id);
          if (i >= 0) now.badges.splice(i, 1); else if (now.badges.length < K.BADGES) now.badges.push(id);
          else { count.classList.remove('bump'); void count.offsetWidth; count.classList.add('bump'); }
        }, b.name + ', ' + b.from));
      });
      paint();
    };
    var save = el('button', { type: 'button', class: 'btn primary', text: 'Save', onclick: function () {
      save.disabled = true; error.hidden = true;
      guestPost('/me', { cid: lsGet('mb.cid'), pic: now.pic, card: { style: now.style, badges: now.badges } }).then(function (r) {
        savePrefs(r.prefs, Date.now());
        renderPrefs();
        loadRanking();
        drawCard(Object.assign({}, p, { pic: r.prefs.pic, card: r.prefs.card }), true);
        $('dlg-card').scrollTop = 0;
      }, function (e) { error.textContent = 'Not saved. ' + e.message; error.hidden = false; save.disabled = false; });
    } });
    root.textContent = '';
    [show,
      el('h3', { text: 'Background' }),
      el('div', { class: 'card-styles', role: 'group', 'aria-label': 'Background' }, K.STYLES.map(function (x) {
        var ok = K.open(x.id, p.most || 0, had.style), label = x.name + (ok ? '' : ', ' + x.points + ' points');
        return backed('button', { type: 'button', class: 'card-style pcard' + (ok ? '' : ' locked'), 'data-pick': 's-' + x.id, title: label, 'aria-label': label, onclick: function () { now.style = x.id; paint(); } }, x.id,
          ok ? [] : [el('span', { class: 'card-cost', text: '🔒 ' + x.points })]);
      })),
      el('h3', { text: 'Your picture' }),
      pets.length ? el('div', { class: 'pet-grid' }, [''].concat(pets).map(function (w) { return button('p-' + w, '', [petEl(w), w ? C.name(w) : 'None'], function () { now.pic = w; }, w ? C.name(w) : 'None'); }))
        : el('p', { text: 'Finish ' + C.NEED + ' challenges in a week to win a creature' }),
      el('h3', {}, ['Badges ', count]),
      list.length ? badges : el('p', { text: 'Win badges in the games to show them here' }),
      el('div', { class: 'pick-foot' }, [error, el('button', { type: 'button', class: 'btn', text: 'Cancel', onclick: function () { drawCard(p, true); } }), save])
    ].forEach(function (x) { root.appendChild(x); });
    fill();
    badgeBook().then(fill);
    $('dlg-card').scrollTop = 0;
  }

  function closeWins() {
    clearTimeout(wins.timer);
    if (wins.el) wins.el.remove();
    wins.el = null;
  }

  function openWins(row) {
    var p = (state.ranking || [])[Number(row.getAttribute('data-player'))];
    if (!p || !p.won) { closeWins(); return; }
    closeWins();
    var name = S.playerName(p.name), games = view().games.filter(function (g) { return p.won.indexOf(g.id) >= 0; })
      .sort(function (a, b) { return a.title.localeCompare(b.title); });
    wins.name = p.name;
    wins.el = el('div', { class: 'hall-wins' + (games.length > 5 ? ' many' : ''), role: 'dialog', 'aria-label': 'Where ' + name + ' is number one' }, [
      el('p', { class: 'hall-wins-head' }, [games.length ? '👑 ' : '', el('b', { text: name }),
        games.length ? ' is number one in ' + plural(games.length, 'game', 'games') : ' is not number one in any game yet']),
      games.length ? el('ul', {}, games.map(function (g) {
        var url = safeUrl(g.url);
        return el('li', {}, [url ? el('a', { class: 'win-game', href: url, target: '_blank', rel: 'noopener' }, [playIc(), g.title]) : el('span', { text: g.title })]);
      })) : null,
      games.length ? el('p', { class: 'hall-wins-hint', text: 'Pick a game and take the top spot!' }) : null
    ]);
    document.body.appendChild(wins.el);
    // Under the player, or above when there is more room there; a long list scrolls inside the window.
    var r = row.getBoundingClientRect(), box = wins.el, ul = box.querySelector('ul');
    var bar = document.querySelector('.topbar').getBoundingClientRect().bottom, end = window.innerHeight;
    var below = end - r.bottom - 12, above = r.top - bar - 12;
    var under = below >= box.offsetHeight || below >= above;
    if (ul) ul.style.maxHeight = Math.max(130, Math.min(330, (under ? below : above) - (box.offsetHeight - ul.offsetHeight))) + 'px';
    var w = box.offsetWidth, h = box.offsetHeight, top = under ? r.bottom + 4 : r.top - h - 4;
    top = Math.max(bar + 4, Math.min(end - h - 6, top));
    box.style.left = window.scrollX + Math.max(8, Math.min(document.documentElement.clientWidth - w - 8, r.left + Math.min(r.width, 260) / 2 - w / 2)) + 'px';
    box.style.top = window.scrollY + top + 'px';
  }

  function bindWins() {
    var near = function (e, sel) { return e.target.closest ? e.target.closest(sel) : null; };
    document.addEventListener('pointerover', function (e) {
      if (e.pointerType !== 'mouse') return;
      clearTimeout(wins.timer);
      if (near(e, '.hall-wins')) return;
      var row = near(e, '#hall .has-wins');
      if (row) {
        var p = (state.ranking || [])[Number(row.getAttribute('data-player'))];
        if (wins.el && p && p.name === wins.name) return;
        wins.timer = setTimeout(function () { if (row.isConnected) openWins(row); }, 120);
      } else if (wins.el) wins.timer = setTimeout(closeWins, 250);
    });
    document.addEventListener('click', function (e) {
      if (near(e, '.hall-wins')) return;
      var row = near(e, '#hall [data-player]'), p = row && (state.ranking || [])[Number(row.getAttribute('data-player'))];
      closeWins();
      if (p) openCard(p);
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeWins(); });
    window.addEventListener('resize', closeWins);
  }

  // In the top right corner of the Hall of Fame (narrow screens: at the bottom).
  function playerOfDayEl() {
    var t = state.today;
    if (!t) return null;
    var name = t.day === S.swedishDay() ? S.playerName(t.name) : ''; // a saved one may be from yesterday
    return el('p', { class: 'hall-day', title: 'Points for new best scores and games of the day since midnight, Swedish time.' }, [
      el('span', { class: 'hall-day-label', text: '🌟 Player of the day' }),
      el('b', { text: name || 'Could be you!' }),
      name ? el('span', { class: 'hall-day-sub', text: plural(t.points, 'pt', 'pts') + ' in ' + plural(t.games, 'game', 'games') }) : null
    ]);
  }

  var hallResize = null;
  window.addEventListener('resize', function () {
    clearTimeout(hallResize);
    hallResize = setTimeout(function () { if (!$('hall').hidden) renderHall(); }, 200);
  });

  // The Hall of Fame keeps its size: the players take the height of the podium beside them, at least seven rows.
  // Under the podium on a phone four. The player's own line is part of it.
  function fitPlayers(body, list) {
    var row = list.children[0].offsetHeight + 3, podium = body.children[0], col = list.parentNode;
    if (!podium.offsetHeight) return; // not on screen
    var beside = col.offsetTop < podium.offsetTop + podium.offsetHeight - 20;
    var room = hallSmall() ? 4 * row : Math.max(7 * row - 3, beside ? podium.offsetHeight - 10 : 0);
    list.style.maxHeight = Math.floor(room - (col.offsetHeight - list.offsetHeight)) + 'px';
  }

  // On a computer (Kalle, 27 Dec 2026: no wide empty areas) the box is as high as when the bars had their own column and the head a
  // row: that height goes to the podium and to as many players as there is room for, in two columns when they fit.
  // The last place is the player's own, unless they are among the others. Never fewer than the top 10.
  function fitWide(root, body, list, me, players, playerRow) {
    var podium = body.children[0], em = parseFloat(getComputedStyle(root).fontSize);
    if (!list.length || !podium.offsetHeight) return; // not on screen
    var row = players ? players.children[0].offsetHeight + 3 : 0, high = Math.max(podium.offsetHeight, 7 * row + 7);
    var room = high + (root.querySelector('.hall-head').offsetHeight ? 0 : Math.round(1.9 * em));
    body.style.height = room + 'px';
    podium.style.setProperty('--grow', room - podium.offsetHeight + 'px');
    if (!players) return;
    var wide = players.offsetWidth / em, rows = Math.floor((room - 7) / row), cols = wide >= 32 && list.length - 3 > rows ? 2 : 1;
    var n = Math.max(cols * rows, HALL_TOP - 2), shown = list.slice(3, 3 + n);
    if (me && list.slice(0, 3).concat(shown).indexOf(me) < 0) shown = shown.slice(0, n - 1).concat(me);
    players.textContent = '';
    shown.forEach(function (p) { players.appendChild(playerRow(p)); });
    players.classList.toggle('two', cols === 2);
    players.classList.toggle('counts', wide / cols >= 23);
    if (cols === 2) players.style.gridTemplateRows = 'repeat(' + rows + ', minmax(' + (row - 3) + 'px, 1fr))';
    players.style[shown.length < rows ? 'maxHeight' : 'height'] = room - 10 + 'px'; // a full list fills it to the pixel
  }

  // The most played list gets no taller than the players beside it (one at a time: than the players' tab).
  function fitGames(root, body, gamesCol, gamesList, tab, look) {
    var room = 0;
    if (body.style.height) { // on a computer: fitWide() has decided
      root.className = look + (tab ? ' hall-tab-games' : '');
      gamesList.style.maxHeight = parseFloat(body.style.height) - 10 - (gamesList.offsetTop - gamesCol.offsetTop) + 'px';
      return;
    }
    if (tab) {
      root.className = look + ' hall-tab-players';
      room = body.offsetHeight;
      root.className = look + ' hall-tab-' + tab;
      if (!room) return;
      body.style.minHeight = room + 'px';
      room -= 8;
    } else {
      Array.prototype.forEach.call(body.children, function (c) { if (c !== gamesCol) room = Math.max(room, c.offsetHeight); });
      if (!room || gamesCol.offsetTop > body.children[0].offsetTop + body.children[0].offsetHeight - 20) return; // wrapped under: nothing to sit beside
    }
    gamesList.style.maxHeight = Math.max(80, room - (gamesCol.offsetHeight - gamesList.offsetHeight)) + 'px';
  }

  // Puts a list back where it was and fades its last row while there is more below.
  function hallScroll(list, key) {
    var more = function () { list.classList.toggle('more', list.scrollTop + list.clientHeight < list.scrollHeight - 4); };
    list.scrollTop = hallAt[key];
    more();
    list.addEventListener('scroll', function () {
      if (!list.isConnected || !list.offsetHeight) return;
      hallAt[key] = list.scrollTop;
      closeWins();
      more();
    }, { passive: true });
  }

  // ---- Rendering -----------------------------------------------------------

  // force: the user just acted, so redraw even if they are in a text field.
  function render(force) {
    var d = view();
    renderFilters(d);
    renderStart(d);
    renderGrid(d);
    if (state.openGameId && $('dlg-game').open) {
      var a = document.activeElement;
      var typing = a && $('game-body').contains(a) && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA');
      if (typing && !force) state.gameDirty = true; else renderGame(d);
    }
    if ($('dlg-cats').open) renderCats(d);
  }

  function fillSelect(sel, first, values, current) {
    sel.textContent = '';
    sel.appendChild(el('option', { value: '', text: first }));
    values.forEach(function (v) { sel.appendChild(el('option', { value: v, text: v })); });
    sel.value = values.indexOf(current) !== -1 ? current : '';
  }

  // Sort orders guests don't get (Kalle, 23 Dec). The options are taken out,
  // not hidden: iPhones list hidden ones too.
  var MEMBER_SORTS = ['priority', 'comments', 'open', 'released'], allSorts = null;
  function renderSorts() {
    var sel = $('f-sort');
    allSorts = allSorts || Array.prototype.slice.call(sel.options);
    var want = allSorts.filter(function (o) { return !state.guest || MEMBER_SORTS.indexOf(o.value) === -1; });
    if (sel.options.length !== want.length) {
      sel.textContent = '';
      want.forEach(function (o) { sel.appendChild(o); });
    }
    if (!want.some(function (o) { return o.value === state.filter.sort; })) state.filter.sort = 'rank';
    sel.value = state.filter.sort;
  }

  function renderFilters(d) {
    renderSorts();
    $('f-played').value = state.filter.played = $('f-played').value === state.filter.played ? state.filter.played : '';
    fillSelect($('f-category'), 'All categories', d.categories, state.filter.category);
    fillSelect($('f-status'), 'Any status', d.statuses, state.filter.status);
    fillSelect($('f-priority'), 'Any priority', d.priorities, state.filter.priority);
    state.filter.priority = $('f-priority').value;
    state.filter.category = $('f-category').value;
    state.filter.status = $('f-status').value;
  }

  var MOBILE_TEXT = { yes: '📱 Mobile friendly', no: '🖥️ Desktop only' };
  var MOBILE_TIP = { yes: 'Plays well on a phone', no: 'Best on a computer: small on a phone, or needs a keyboard' };
  function mobileChip(g) {
    return g.mobile ? el('span', { class: 'mobile mobile-' + g.mobile, title: MOBILE_TIP[g.mobile], text: MOBILE_TEXT[g.mobile] }) : null;
  }

  function mobileSelect(value, onchange) {
    var sel = el('select', { onchange: onchange ? function () { onchange(sel.value); } : null });
    sel.appendChild(el('option', { value: '', text: 'Not checked' }));
    sel.appendChild(el('option', { value: 'yes', text: MOBILE_TEXT.yes }));
    sel.appendChild(el('option', { value: 'no', text: MOBILE_TEXT.no }));
    sel.value = value || '';
    return sel;
  }

  function starsText(avg) {
    return avg === null ? 'No ratings' : avg.toFixed(1);
  }

  // Comment status: 'todo' = not implemented yet, 'done' = implemented, 'note' = nothing to do.
  var COMMENT_STATUS = {
    todo: { icon: '🟠', label: 'Not implemented' },
    done: { icon: '✅', label: 'Implemented' },
    note: { icon: '💬', label: 'Just a note' }
  };

  function commentSummary(cc) {
    return cc.todo + ' not implemented · ' + cc.done + ' implemented · ' + cc.note + ' notes';
  }

  // Big, coloured line on each card so open comments stand out in the overview.
  function commentFlag(cc) {
    if (cc.todo) {
      return el('div', { class: 'cflag cflag-todo', title: commentSummary(cc) },
        ['🟠 ' + cc.todo + ' comment' + (cc.todo === 1 ? '' : 's') + ' not implemented',
          cc.done ? el('span', { class: 'cflag-done-n', text: ' · ✅ ' + cc.done }) : null]);
    }
    if (cc.done) {
      return el('div', { class: 'cflag cflag-done', title: commentSummary(cc),
        text: '✅ All comments implemented (' + cc.done + ')' });
    }
    return null;
  }

  function commentStatusSelect(value, onchange) {
    var sel = el('select', { class: 'cstatus cstatus-' + value, 'aria-label': 'Comment status',
      onchange: function () { onchange(sel.value); } });
    Object.keys(COMMENT_STATUS).forEach(function (k) {
      sel.appendChild(el('option', { value: k, text: COMMENT_STATUS[k].icon + ' ' + COMMENT_STATUS[k].label }));
    });
    sel.value = value;
    return sel;
  }

  // Comments in time order, with replies (such as "here is what I changed")
  // right under the comment they answer.
  function threadComments(list) {
    var ids = {};
    list.forEach(function (c) { ids[c.id] = true; });
    var out = [];
    list.forEach(function (c) {
      if (c.replyTo && ids[c.replyTo]) return;
      out.push(c);
      list.forEach(function (r) { if (r.replyTo === c.id) out.push(r); });
    });
    return out;
  }

  function startCard(g, opts) {
    opts = opts || {};
    var url = safeUrl(g.url);
    return el('a', { class: 'start-card' + (opts.done ? ' done' : ''), href: opts.daily ? url + '?daily' : url, target: '_blank', rel: 'noopener',
      title: (opts.done ? 'Done today: ' : 'Play ') + g.title }, [
      pic(g, { fetchpriority: 'high' }),
      el('span', { class: 'start-name' }, [playIc(true), g.title]),
      opts.done ? el('span', { class: 'start-done', role: 'img', 'aria-label': opts.point ? 'Done today, 1 point' : 'Done today', text: opts.point ? '✓ +1' : '✓' })
        : opts.point ? el('span', { class: 'start-point', role: 'img', 'aria-label': '1 point for finishing it', text: '+1' }) : null
    ]);
  }

  // Draws a row only when something in it changed, so a refresh doesn't move it back to its start.
  function fillRow(row, key, cards) {
    if (row.getAttribute('data-games') === key) return;
    row.setAttribute('data-games', key);
    row.textContent = '';
    cards().forEach(function (c) { row.appendChild(c); });
  }

  // ---- What shows, a bit at a time (Kalle, 25 Dec 2026) ----
  // A new player meets one big game, a few more, the most played ones and all games. The rest comes as they play:
  // after 1 game what they played, today's challenges and the Hall of Fame with its players first; after 3 the weekly cup and
  // the creature of the week; after 5 who is best in every category. Members see everything.
  var STEP = { own: 1, cup: 3, titles: 5 };
  function howFar() { return state.file ? Infinity : Object.keys(played().last).length; }

  // A player who has arranged the page has seen the list of its parts, so nothing in it waits for more games.
  function reached(n) { return !!A.saved() || howFar() >= n; }

  // Puts the parts in the player's order (js/arrange.js). On a computer the rows that follow the big game sit beside it,
  // and "Surprise me" right after it sits under it.
  var BESIDE = { again: 0, daily: 1, creature: 0, start: 1 }; // 1: a row with big cards, only one of those fits beside the game
  function layout() {
    var q = topSquad(), urgent = q && q.phase !== 'sent' && squadNews(q) && !$('own').hidden ? ['own'] : [];
    // The player's own rows are not made before the games are in.
    var parts = A.parts(A.rows()).filter(function (p) { return $(p.id); });
    var show = A.plan(A.saved(), { fresh: howFar() < STEP.own, urgent: urgent, rows: A.rows() }).filter($);
    parts.forEach(function (p) { $(p.id).classList.toggle('put-away', show.indexOf(p.id) < 0); });
    var now = $('now'), main = [$('offbar')], side = [], col = [$('hero')], big = 0, near = false;
    show.forEach(function (id) {
      var x = $(id);
      if (id === 'hero') { near = !x.hidden; main.push(now); return; }
      if (near && !x.hidden) {
        if (id === 'surprise' && !side.length) { col.push(x); return; }
        var size = x.classList.contains('own-row') ? 1 : BESIDE[id];
        if (size >= 0 && big + size < 2) { big += size; side.push(x); return; }
        near = false;
      }
      main.push(x);
    });
    // Moved only when out of place, so rows keep where they were scrolled to.
    var put = function (box, list) {
      list.forEach(function (x, i) { var next = i ? list[i - 1].nextElementSibling : box.firstElementChild; if (next !== x) box.insertBefore(x, next); });
    };
    put($('planner'), main); put(now.firstElementChild, col); put($('side'), side);
    // What is put away waits at the end of the page.
    parts.forEach(function (p) { if (p.id !== 'hero' && show.indexOf(p.id) < 0) $('planner').appendChild($(p.id)); });
    if (main.indexOf(now) < 0) $('planner').appendChild(now);
    now.hidden = $('hero').hidden || show.indexOf('hero') < 0;
    now.classList.toggle('alone', !side.length);
  }

  // The big game at the top: the one played last, or a good first one.
  function renderHero(d, last) {
    var root = $('hero'), g = last || S.firstGame(d, S.swedishDay()) || d.games[0];
    root.hidden = !g;
    var key = g ? g.id + (last ? '+' : '') : '';
    if (root.getAttribute('data-hero') === key) return g;
    root.setAttribute('data-hero', key);
    root.textContent = '';
    if (!g) return null;
    root.appendChild(el('a', { class: 'hero-card play', href: safeUrl(g.url), target: '_blank', rel: 'noopener', 'aria-label': 'Play ' + g.title }, [
      pic(g, { fetchpriority: 'high' }, true),
      el('span', { class: 'hero-foot' }, [el('b', { class: 'hero-name', text: g.title }), el('span', { class: 'hero-go' }, [playIc(), last ? 'Keep playing' : 'Play'])])
    ]));
    root.appendChild(heart(g));
    return g;
  }

  // "Surprise me": the link always leads to a game already picked at random, and to another one after a press.
  var surpriseId = '';
  function renderSurprise(d, hero, again) {
    var a = $('surprise'), my = myGames(d), g = again ? null : S.findGame(d, surpriseId);
    if (!g || my[g.id] || g === hero) g = S.surprise(d, { mine: my, phone: matchMedia('(pointer: coarse) and (max-width: 900px)').matches, not: hero ? hero.id : '' });
    a.hidden = !g;
    surpriseId = g ? g.id : '';
    if (g) a.href = safeUrl(g.url);
    a.onclick = function () { setTimeout(function () { renderSurprise(here(view()), hero, true); }, 50); };
  }

  // The player's own rows: the games played last, and today's daily challenges with a ✓ on
  // the finished ones. What was played comes from the games themselves, see js/player.js.
  var CONTINUE = 6; // the first of them is the big one
  function played() { return P.history(Object.assign(lsAll('lb.sent.'), lsAll('mb.last.'), lsAll('mb.daily.'))); }
  function renderMine(d, known) {
    var mine = played();
    var again = S.recentGames(d, mine.last, CONTINUE).filter(function (g) { return safeUrl(g.url); });
    var hero = renderHero(d, again[0]), more = again.slice(1);
    $('again').hidden = !more.length;
    renderKeep(again.length > 0);
    fillRow($('again-row'), more.map(function (g) { return g.id; }).join(' '), function () { return more.map(function (g) { return startCard(g); }); });
    if (!known) return hero;
    var today = !reached(STEP.own) ? [] : S.challenges(d, todayYmd(), mine.days);
    $('daily').hidden = !today.length;
    $('creature').hidden = !reached(STEP.cup);
    renderCreature();
    var point = state.challengePoints;
    $('daily-point').hidden = !point;
    fillRow($('daily-row'), (point ? 'points ' : '') + today.map(function (c) { return c.game.id + (c.done ? '+' : ''); }).join(' '), function () {
      return today.map(function (c) { return startCard(c.game, { daily: true, done: c.done, point: point }); });
    });
    return hero;
  }

  // ---- The board: Hall of Fame, weekly cup, monthly list, titles and personal records in one place, one at a time ----
  // [part, picture, name, the rest of the name, which narrow phones leave out]
  // A dot marks a tab that is new to the player. Kept in LS_TABS until it is opened.
  var LS_TABS = 'planner.tabs';
  var BOARDS = [['hall', '🏆', 'Hall of Fame'], ['cup', '🥇', 'Weekly', 'cup'], ['month', '🌟', 'Monthly', 'list'], ['titles', '👑', 'Titles'], ['records', '📈', 'Records']];
  function renderBoard() {
    var far = howFar(), has = {
      hall: !state.hallEmpty,
      cup: far >= STEP.cup && !!$('cup').firstChild,
      month: far >= STEP.cup && !!$('month').firstChild,
      titles: far >= STEP.titles && !!$('titles').firstChild,
      records: far >= STEP.cup && !!$('records').firstChild
    };
    var tabs = BOARDS.filter(function (b) { return has[b[0]]; });
    $('board').hidden = !tabs.length;
    if (!tabs.length) return;
    var on = has[state.boardTab] ? state.boardTab : tabs[0][0], opened = lsGet(LS_TABS).split(' ');
    BOARDS.forEach(function (b) { $(b[0]).hidden = b[0] !== on; });
    $('board').classList.toggle('tabbed', tabs.length > 1);
    var bar = $('board-tabs'), focus = bar.contains(document.activeElement);
    bar.hidden = tabs.length < 2;
    bar.textContent = '';
    tabs.forEach(function (b) {
      var fresh = b[0] !== on && b[0] !== 'hall' && opened.indexOf(b[0]) < 0;
      var t = el('button', { type: 'button', role: 'tab', class: 'board-tab' + (fresh ? ' fresh' : ''), id: 'tab-' + b[0], 'aria-selected': String(b[0] === on), 'aria-controls': b[0],
        onclick: function () {
          state.boardTab = b[0];
          if (opened.indexOf(b[0]) < 0) try { localStorage.setItem(LS_TABS, opened.concat(b[0]).join(' ').trim()); } catch (e) { /* private mode */ }
          closeWins();
          renderBoard();
          if (b[0] === 'hall') renderHall(); // its sizes need it on screen
        } }, [el('span', { 'aria-hidden': 'true', text: b[1] }), ' ' + b[2], b[3] ? el('span', { class: 'tab-more', text: ' ' + b[3] }) : null]);
      bar.appendChild(t);
      if (focus && b[0] === on) t.focus();
    });
  }

  // On a computer the first three stand side by side in the cup and the records. A place nobody has yet keeps its spot, with only
  // its medal (css/retro.css, .cup-row).
  function podiumRow(rows) {
    var out = rows.slice();
    for (var i = rows.length; i < 3; i++) out.push(el('li', { class: 'free', 'aria-hidden': 'true' }, [el('span', { class: 'cup-place', text: MEDALS[i] })]));
    return el('ol', { class: 'cup-list cup-row' }, out);
  }

  // Before the games are in: as many empty places as there will be cards, so nothing jumps.
  function holdContinue() {
    var n = Math.min(CONTINUE, Object.keys(played().last).length);
    $('again').hidden = n < 2;
    for (var i = 1; i < n; i++) $('again-row').appendChild(el('span', { class: 'start-card' }));
    $('daily').hidden = !reached(STEP.own);
    for (i = 0; i < 6; i++) $('daily-row').appendChild(el('span', { class: 'start-card' }));
    layout();
  }

  // The weekly cup. Empty (so without a tab) without a mailbox that has one, when the
  // answer is from last week, or when its game is no longer in the arcade.
  function renderCup(d) {
    var c = state.cup, g = c && c.week === S.cupWeek() ? S.findGame(d, c.game) : null, root = $('cup');
    if (!g || !safeUrl(g.url)) { root.textContent = ''; root.removeAttribute('data-cup'); return; }
    var key = JSON.stringify([c, g.title, S.swedishDay()]);
    if (root.getAttribute('data-cup') === key) return;
    root.setAttribute('data-cup', key);
    var left = Math.round((Date.parse(S.addDays(c.week, 6)) - Date.parse(S.swedishDay())) / 864e5);
    var row = function (place, name, score, cups, me, pet) {
      return el('li', { class: me ? 'me' : '' }, [el('span', { class: 'cup-place', text: MEDALS[place - 1] || '#' + place }),
        el('span', { class: 'cup-name' }, [petEl(pet), S.playerName(name), cups ? ' ' : null, cupsEl(cups)]), el('span', { class: 'cup-score', text: S.cupScore(score) })]);
    };
    var you = c.you, rows = c.list.slice(0, 3).map(function (p, i) { return row(i + 1, p.name, p.score, p.cups, you && you.place === i + 1, p.pic); });
    if (you && you.place > 3) rows.push(row(you.place, S.playerName(lsGet(LS_PLAYER)), you.score, state.me && state.me.cups, true, state.prefs && state.prefs.pic));
    root.textContent = '';
    root.appendChild(el('div', { class: 'cup-head' }, [el('h2', { text: '🏆 Weekly cup' })]));
    root.appendChild(el('div', { class: 'cup-body' }, [
      pic(g, { class: 'cup-pic' }),
      el('div', { class: 'cup-game' }, [
        el('div', { class: 'cup-title' }, [
          el('b', { text: g.title }),
          el('span', { class: 'cup-ends', text: left > 1 ? left + ' days left' : left === 1 ? 'Ends tomorrow' : 'Last day!' })
        ]),
        el('a', { class: 'btn primary play', href: safeUrl(g.url) + '?cup', target: '_blank', rel: 'noopener' }, [playIc(), 'Play the cup'])
      ]),
      rows.length ? podiumRow(rows) : el('p', { class: 'cup-empty', text: 'Nobody has played yet. Take the lead!' })
    ]));
    if (c.last) root.appendChild(el('p', { class: 'cup-last' }, ['Last winner: ', el('b', { text: S.playerName(c.last.name) }), ' 🏆', c.last.title ? ' in ' + c.last.title : '']));
  }

  // The monthly list (Kalle, 27 Dec 2026): like the Hall of Fame, but everyone starts from zero on the 1st, and the first three get
  // a trophy. The mailbox counts it. Empty (so without a tab) without a mailbox that has it, or when the answer is from last month.
  function monthName(m, how) { return new Date(m + '-15T12:00:00Z').toLocaleDateString('en-GB', { month: how || 'long', timeZone: 'UTC' }); }
  // A star on a foot with the month on it, in gold, silver or bronze. The trophy shelf has the same (trophies.html on the games' site).
  function monthTrophy(place, month) {
    var c = [['#ffd54a', '#fff3b0', '#c98d14'], ['#cfd4e2', '#ffffff', '#8389a0'], ['#d9935c', '#ffd9b8', '#93562a']][place - 1], box = el('span', { class: 'month-trophy', 'aria-hidden': 'true' });
    box.innerHTML = '<svg viewBox="0 0 92 106"><path d="M46 5 57 30 84 33 64 51 70 78 46 64 22 78 28 51 8 33 35 30z" fill="' + c[0] + '" stroke="' + c[2] + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M46 14 54 35 46 58 28 68 33 49 19 37 38 35z" fill="' + c[1] + '" opacity=".6"/><path d="M41 66h10v14H41z" fill="' + c[2] + '"/>' +
      '<rect x="18" y="79" width="56" height="24" rx="5" fill="#4a2a63"/><text x="46" y="96" text-anchor="middle" font-family="Verdana, sans-serif" font-weight="bold" font-size="14" fill="' + c[1] + '">' + monthName(month, 'short').slice(0, 3).toUpperCase() + '</text></svg>';
    return box;
  }
  function renderMonth() {
    var m = state.monthly, root = $('month'), today = S.swedishDay();
    if (!m || m.month !== today.slice(0, 7) || !Array.isArray(m.top)) { root.textContent = ''; root.removeAttribute('data-month'); return; }
    var key = JSON.stringify([m, today, lsGet(LS_PLAYER)]);
    if (root.getAttribute('data-month') === key) return;
    root.setAttribute('data-month', key);
    var left = new Date(Date.UTC(+today.slice(0, 4), +today.slice(5, 7), 0)).getUTCDate() - +today.slice(8);
    var row = function (p, name, me) {
      return el('li', { class: me ? 'me' : '' }, [el('span', { class: 'cup-place', text: MEDALS[p.place - 1] || '#' + p.place }), el('span', { class: 'cup-name' }, [petEl(p.pic), S.playerName(name)]), el('span', { class: 'cup-score', text: plural(p.points, 'point', 'points') })]);
    };
    var list = m.top.length ? el('ol', { class: 'cup-list month-list', tabindex: '0', 'aria-label': 'Best players in ' + monthName(m.month) }, m.top.map(function (p) { return row(p, p.name, p.me); })) : el('p', { class: 'cup-empty', text: 'Nobody has played yet this month. Take the lead!' });
    // Someone outside the list has their own line under it.
    var mine = m.you && !m.top.some(function (p) { return p.me; }) ? el('ol', { class: 'cup-list month-mine' }, [row({ place: m.you.place, points: m.you.points, pic: state.prefs && state.prefs.pic }, lsGet(LS_PLAYER), true)]) : null;
    // The trophies: who won them last month, or what there is to win. Players with equal points share a place.
    var from = m.last ? m.last.month : m.warmup ? S.addDays(m.month + '-28', 7).slice(0, 7) : m.month;
    root.textContent = '';
    root.appendChild(el('div', { class: 'rec-head' }, [el('h2', { text: monthName(m.month) }), el('span', { class: 'cup-ends', text: left > 1 ? left + ' days left' : left === 1 ? 'Ends tomorrow' : 'Last day!' })]));
    root.appendChild(el('p', { class: 'rec-how', text: m.warmup ? 'A warm-up. ' + monthName(from) + ' starts from zero.' : 'Everyone started from zero on the 1st.' }));
    root.appendChild(el('div', { class: 'month-body' }, [
      el('div', { class: 'month-col' }, [list, mine]),
      el('div', { class: 'month-prizes' }, [el('h3', { text: m.last ? 'Winners in ' + monthName(from) : 'Trophies in ' + monthName(from) }), el('ul', {}, (m.last ? m.last.top : [1, 2, 3].map(function (n) { return { place: n }; })).map(function (p) {
        return el('li', {}, [monthTrophy(p.place, from), el('b', { text: m.last ? S.playerName(p.name) : ['1st', '2nd', '3rd'][p.place - 1] })]);
      }))])
    ]));
  }

  // Personal records (Kalle, 27 Dec 2026): who beat their own best in the most games this week, and the player's own. A game
  // counts once a week. Empty (so without a tab) until somebody has one this week or the week before.
  function renderRecords(d) {
    var r = state.records, root = $('records'), kinds = lsJson('planner.kinds', {}), OWN = 6;
    if (!r || r.week !== S.cupWeek() || !(r.top.length || r.last)) { root.textContent = ''; root.removeAttribute('data-records'); return; }
    var mine = r.mine.map(function (m) { return { g: S.findGame(d, m.id), from: m.from, to: m.to }; }).filter(function (m) { return m.g && safeUrl(m.g.url); });
    var key = JSON.stringify([r, mine.map(function (m) { return m.g.title; }), kinds, S.swedishDay()]);
    if (root.getAttribute('data-records') === key) return;
    root.setAttribute('data-records', key);
    var left = Math.round((Date.parse(S.addDays(r.week, 6)) - Date.parse(S.swedishDay())) / 864e5), games = function (n) { return n + (n === 1 ? ' game' : ' games'); };
    var row = function (p, name, me, pet) {
      return el('li', { class: me ? 'me' : '' }, [el('span', { class: 'cup-place', text: MEDALS[p.place - 1] || '#' + p.place }), el('span', { class: 'cup-name' }, [petEl(pet), S.playerName(name)]), el('span', { class: 'cup-score', text: games(p.n) })]);
    };
    var rows = r.top.map(function (p) { return row(p, p.name, p.me, p.pic); });
    if (r.you && !r.top.some(function (p) { return p.me; })) rows.push(row(r.you, lsGet(LS_PLAYER), true, state.prefs && state.prefs.pic));
    root.textContent = '';
    root.appendChild(el('div', { class: 'rec-head' }, [el('h2', { text: 'Most improved this week' }), el('span', { class: 'cup-ends', text: left > 1 ? left + ' days left' : left === 1 ? 'Ends tomorrow' : 'Last day!' })]));
    root.appendChild(el('p', { class: 'rec-how', text: 'Beat your own best in as many games as you can.' }));
    root.appendChild(el('div', { class: 'rec-body' }, [
      rows.length ? podiumRow(rows) : el('p', { class: 'cup-empty', text: 'No records yet this week. Set the first one!' }),
      mine.length ? el('div', { class: 'rec-mine' }, [el('h3', { text: 'Your records' }), el('ul', {}, mine.slice(0, OWN).map(function (m) {
        // How the game counts is known once it has been opened from here on this phone (js/player.js).
        var kind = kinds[S.folderOf(m.g)], short = function (n) { return S.scoreText(kind, n).replace(kind === 'race' || kind === 'star' ? '' : ' ' + kind, ''); };
        return el('li', {}, [pic(m.g), el('a', { href: safeUrl(m.g.url), target: '_blank', rel: 'noopener' }, [el('b', { text: m.g.title }), kind ? el('span', {}, [short(m.from) + ' → ', el('strong', { text: short(m.to) })]) : null])]);
      })), mine.length > OWN ? el('p', { class: 'rec-more', text: 'and ' + (mine.length - OWN) + ' more' }) : null]) : null
    ]));
    if (r.last) root.appendChild(el('p', { class: 'cup-last' }, ['Last week: ', el('b', { text: r.last.names.map(S.playerName).join(', ') }), ' 🏅 ' + games(r.last.n)]));
  }

  // Everyone together (Kalle, 26 Dec 2026): each week a covered picture, and every finished round in any game uncovers a piece.
  // A completed one hangs here the week after. Drawings and cover: js/posters.js, counting: the mailbox.
  var LS_PIECES = 'planner.pieces', piecesFrom = null; // { week, n }: what the player saw last time, so the new pieces go away before their eyes
  function renderTogether(d) {
    var t = state.together, root = $('together'), Q = window.Posters;
    root.hidden = !t || t.week !== S.cupWeek() || !Q.has(t.pic) || !reached(STEP.own);
    if (root.hidden) return;
    var games = t.games.map(function (id) { return S.findGame(d, id); }).filter(function (g) { return g && safeUrl(g.url); });
    var key = JSON.stringify([t, games.length, S.swedishDay()]);
    if (root.getAttribute('data-key') === key) return;
    root.setAttribute('data-key', key);
    if (!piecesFrom || piecesFrom.week !== t.week) { try { piecesFrom = JSON.parse(lsGet(LS_PIECES)); } catch (e) { /* none yet */ } }
    var was = piecesFrom && piecesFrom.week === t.week ? Math.min(piecesFrom.n, t.n) : 0;
    piecesFrom = { week: t.week, n: t.n };
    try { localStorage.setItem(LS_PIECES, JSON.stringify(piecesFrom)); } catch (e) { /* private mode */ }
    var grid = Q.grid(t.goal), left = Math.round((Date.parse(S.addDays(t.week, 6)) - Date.parse(S.swedishDay())) / 864e5);
    // The covered squares in two colours, as one path each.
    var cover = function (list, cls) {
      return [0, 1].map(function (odd) {
        return '<path class="' + cls + ' c' + odd + '" d="' + list.filter(function (i) { return (i % grid.cols + Math.floor(i / grid.cols)) % 2 === odd; })
          .map(function (i) { return 'M' + i % grid.cols + ' ' + Math.floor(i / grid.cols) + 'h1v1h-1z'; }).join('') + '"/>';
      }).join('');
    };
    var picture = el('div', { class: 'tog-pic', role: 'img', 'aria-label': t.done ? Q.NAMES[t.pic] : 'A picture with ' + t.n + ' of ' + t.goal + ' pieces uncovered' });
    // Our own drawings only.
    picture.innerHTML = Q.draw(t.pic) + '<svg class="tog-cover" viewBox="0 0 ' + grid.cols + ' ' + grid.rows + '" preserveAspectRatio="none" aria-hidden="true">' +
      cover(Q.covered(t.goal, was, t.week).slice(0, t.n - was), 'gone') + cover(Q.covered(t.goal, t.n, t.week), '') + '</svg>';
    var bar = el('div', { class: 'tog-bar', 'aria-hidden': 'true' }, [el('span', {})]);
    bar.firstChild.style.width = 100 * t.n / t.goal + '%';
    var prize = t.points ? plural(t.points, 'point', 'points') : ''; // an older mailbox gives none
    root.textContent = '';
    root.appendChild(picture);
    root.appendChild(el('div', { class: 'tog-side' }, [
      el('div', { class: 'tog-head' }, [el('h2', { id: 'together-title', text: t.done ? '🎉 ' + Q.NAMES[t.pic] : '🖼️ Uncover it together' }),
        el('span', { class: 'tog-ends', text: left > 1 ? left + ' days left' : left === 1 ? 'Ends tomorrow' : 'Last day!' })]),
      el('p', { class: 'tog-say', text: t.done ? 'We did it! ' + (t.mine ? (t.mine >= t.from ? 'You got ' + prize + ', and the poster is in your cabin.' : 'The poster is in your cabin.' + (prize ? ' Reach ' + t.from + ' pieces and you get ' + prize + ' too.' : ''))
        : 'Finish a round and you get the poster too.' + (prize ? ' ' + t.from + ' pieces also give ' + prize + '.' : '')) : 'A secret picture hides under the tiles. Everyone in the arcade uncovers it together, before Sunday is over.' }),
      // What to do and why (Kalle, 28 Dec 2026: tell a little more about what is happening and why to take part).
      t.done ? null : el('ul', { class: 'tog-how' }, [
        ['🎮', 'Finish a round in any game to uncover a piece. The games below give 3.'],
        ['🎁', 'If we uncover it all, everyone who helped gets the picture as a poster for their cabin.' + (prize ? ' Uncover at least ' + t.from + ' pieces yourself and you get ' + prize + ' too.' : '')],
        ['⏳', 'If any tiles are left when Sunday ends, nobody gets anything.']
      ].map(function (l) { return el('li', {}, [el('span', { 'aria-hidden': 'true', text: l[0] }), el('span', { text: l[1] })]); })),
      bar,
      el('p', { class: 'tog-count' }, [el('b', { text: t.n + ' / ' + t.goal }), el('span', { text: 'You: ' + t.mine })]),
      t.done ? el('a', { class: 'btn primary shelf-link tog-room', href: P.GAMES + '/cabin.html', target: '_blank', rel: 'noopener', text: 'Your cabin' })
        : el('div', { class: 'tog-games' }, games.map(function (g) {
          return el('a', { class: 'tog-game', href: safeUrl(g.url), target: '_blank', rel: 'noopener', 'aria-label': 'Play ' + g.title + ': three pieces for a round' }, [pic(g, {}), el('i', { text: '×3' }), el('span', { text: g.title })]);
        }))
    ]));
    if (t.last && t.last.done && Q.has(t.last.pic)) {
      var frame = el('div', { class: 'tog-frame', role: 'img', 'aria-label': Q.NAMES[t.last.pic] });
      frame.innerHTML = Q.draw(t.last.pic);
      root.appendChild(el('figure', { class: 'tog-last' }, [frame, el('figcaption', { text: 'Last week, by all of us' })]));
    }
  }

  // Who has the best scores in each category (S.titles), the player's own titles first, then the taken ones.
  // A tap shows the games of that category. Hidden until the mailbox tells.
  function renderTitles(d) {
    var root = $('titles'), rank = function (t) { return t.mine ? 0 : t.name ? 1 : 2; };
    var list = (Array.isArray(state.titles) ? state.titles : []).filter(function (t) { return d.categories.indexOf(t.category) >= 0; })
      .map(function (t, i) { return { t: t, i: i }; }).sort(function (a, b) { return rank(a.t) - rank(b.t) || a.i - b.i; }).map(function (x) { return x.t; });
    var key = JSON.stringify(list);
    if (root.getAttribute('data-titles') === key) return;
    root.setAttribute('data-titles', key);
    root.textContent = '';
    if (!list.length) return;
    root.appendChild(el('ul', { class: 'titles-row' }, list.map(function (t) {
      return el('li', {}, [el('button', { type: 'button', class: t.mine ? 'mine' : '', title: 'Show the games in ' + t.category, onclick: function () {
        pickCategory(t.category);
        scrollToEl($('all-title'));
      } }, [
        el('span', { class: 'title-icon', text: N.icon(t.category) }),
        el('b', { text: N.name(t.category) }),
        el('span', { class: 'title-who', text: t.name ? S.playerName(t.name) : 'Nobody yet' }),
        el('small', { text: !t.name ? 'Be the first!' : t.points + (t.points === 1 ? ' point' : ' points') })
      ])]);
    })));
  }

  // "Someone beat your score", under the Hall of Fame. Which places the player had is kept in LS_PLACES
  // (S.passed). Hidden until the mailbox tells the places (me.boards).
  var LS_PLACES = 'planner.places', RIVALS = 3;
  function readPlaces() { try { return JSON.parse(lsGet(LS_PLACES)); } catch (e) { return null; } }
  function savePlaces(p) { try { localStorage.setItem(LS_PLACES, JSON.stringify(p)); } catch (e) { /* private mode */ } }
  function notePassed(me) {
    if (!me || !me.boards) return;
    savePlaces(S.passed(readPlaces(), me.cid, me.boards));
    // First places are remembered, for the ones that are lost later.
    var had = lsJson('planner.first', []), now = view().games.filter(function (g) { return S.folderOf(g) && (me.boards[g.id] || {}).place === 1; }).map(S.folderOf)
      .filter(function (f) { return had.indexOf(f) < 0; });
    if (now.length) try { localStorage.setItem('planner.first', JSON.stringify(had.concat(now).sort())); } catch (e) { /* private mode */ }
  }
  function renderRivals(d) {
    var root = $('rivals'), kept = readPlaces(), mine = S.playerName(lsGet(LS_PLAYER)), lost = (kept && kept.cid === lsGet('mb.cid') && kept.lost) || {};
    // Lost first places first. The player's own other phone is no rival.
    var list = Object.keys(lost).map(function (id) { return { g: S.findGame(d, id), was: lost[id].was, by: S.playerName(lost[id].by), pic: lost[id].pic }; })
      .filter(function (x) { return x.g && safeUrl(x.g.url) && x.by && x.by !== mine; })
      .sort(function (a, b) { return a.was - b.was || a.g.title.localeCompare(b.g.title); }).slice(0, RIVALS);
    root.hidden = !list.length;
    var key = JSON.stringify(list.map(function (x) { return [x.g.id, x.g.title, x.was, x.by, x.pic]; }));
    if (root.getAttribute('data-rivals') === key) return;
    root.setAttribute('data-rivals', key);
    root.textContent = '';
    root.appendChild(el('h2', { id: 'rivals-title', text: '⚔️ Someone beat your score!' }));
    root.appendChild(el('ul', {}, list.map(function (x) {
      return el('li', {}, [
        pic(x.g),
        el('p', {}, [petEl(x.pic), el('b', { text: x.by }), x.was === 1 ? ' took your first place in ' : ' passed you in ', el('b', { text: x.g.title })]),
        el('a', { class: 'btn primary play', href: safeUrl(x.g.url), target: '_blank', rel: 'noopener' }, [playIc(), 'Take it back']),
        el('button', { type: 'button', class: 'rival-x', 'aria-label': 'Hide ' + x.g.title, title: 'Hide', text: '✕', onclick: function () {
          var p = readPlaces();
          if (p && p.lost) { delete p.lost[x.g.id]; savePlaces(p); }
          renderRivals(d);
        } })
      ]);
    })));
  }

  // ---- Pick a rival (Kalle, 26 Dec 2026): the players this one chases, js/chase.js has the rules ----
  var LS_CHASE = 'planner.chase', chaseOpen = null; // the rival whose games show, null: the nearest one
  function chased() { return H.clean(lsJson(LS_CHASE, [])); }
  function saveChased(list) { lsSet(LS_CHASE, JSON.stringify(list)); renderChase(view()); layout(); }
  function chaseMe() { return myStanding(S.playerName(lsGet(LS_PLAYER))); }
  // Whom the player chases: [{ i: place in what is saved, name, p: line of the ranking or null, gap }].
  // all, me: the ranking that is on screen, when a fresh one may have come since.
  function chaseRows(all, me) {
    var saved = chased(), lines = H.find(saved, all || state.ranking, S.playerName);
    me = me || chaseMe();
    return saved.map(function (r, i) { return { i: i, name: r.name, p: lines[i], gap: lines[i] ? lines[i].points - me.points : null }; });
  }
  function dropRival(i) { saveChased(chased().filter(function (r, k) { return k !== i; })); }
  function addRival(p) { saveChased(chased().concat({ name: S.playerName(p.name), points: p.points })); }
  // Who can be picked: everyone ahead. The player's own other phone is no rival.
  function canChase(p, me) { return p.points > me.points && S.playerName(p.name) !== S.playerName(lsGet(LS_PLAYER)); }

  // On a player's card. Only for those who have switched "Pick a rival" on.
  function chaseButton(p, all) {
    all = all || state.ranking;
    var me = chaseMe(), row = me && A.shows('chase') && chaseRows(all, me).filter(function (r) { return r.p === p; })[0];
    if (!me || !A.shows('chase') || (!row && (!canChase(p, me) || chased().length >= H.MOST))) return null;
    var b = el('button', { type: 'button', class: 'btn card-make' + (row ? '' : ' primary'), text: row ? 'Stop chasing' : '🎯 Chase', onclick: function () {
      if (row) dropRival(row.i); else addRival(p);
      var next = chaseButton(p, all);
      if (next) { b.replaceWith(next); next.focus(); } else b.remove();
    } });
    return b;
  }

  function faceEl(p) { return petEl(p.pic) || el('span', { class: 'chase-letter', 'aria-hidden': 'true', text: S.playerName(p.name).replace(/^The /, '').charAt(0).toUpperCase() }); }
  function gapText(gap) { return gap > 0 ? plural(gap, 'pt', 'pts') + ' ahead of you' : gap < 0 ? 'You are ' + plural(-gap, 'pt', 'pts') + ' ahead!' : 'You are level!'; }
  function renderChase(d) {
    var root = $('chase'), me = A.shows('chase') && Array.isArray(state.ranking) ? chaseMe() : null;
    root.hidden = !me;
    if (!me) return;
    // Their points as last seen, to know them by if someone else has the same name.
    var rows = chaseRows(), saved = JSON.stringify(rows.map(function (r, i) { return { name: r.name, points: r.p ? r.p.points : chased()[i].points }; }));
    if (rows.length && saved !== lsGet(LS_CHASE)) lsSet(LS_CHASE, saved);
    rows = H.sort(rows);
    var ids = d.games.filter(function (g) { return safeUrl(g.url); }).map(function (g) { return g.id; }), kinds = lsJson('planner.kinds', {});
    var open = rows.filter(function (r) { return r.gap > 0 && r.name === chaseOpen; })[0] || (chaseOpen === null && rows[0] && rows[0].gap > 0 ? rows[0] : null);
    rows.forEach(function (r) { r.games = r === open ? H.games(r.p, me.boards, ids, S.playerName, S.boardPoints) : []; });
    var key = JSON.stringify([me.points, rows.map(function (r) { return [r.i, r.name, r.gap, r.p && [r.p.pic, r.p.place, r.p.points], r === open, r.games]; }), kinds]);
    if (root.getAttribute('data-chase') === key) return;
    root.setAttribute('data-chase', key);
    var had = root.contains(document.activeElement) ? document.activeElement.getAttribute('data-focus') : null;
    root.textContent = '';
    root.appendChild(el('div', { class: 'chase-head' }, [
      el('h2', { id: 'chase-title', text: rows.length > 1 ? '🎯 Your rivals' : rows.length ? '🎯 Your rival' : '🎯 Pick a rival' }),
      rows.length < H.MOST ? el('button', { type: 'button', class: 'btn' + (rows.length ? '' : ' primary'), 'data-focus': 'add', text: rows.length ? '+ Add' : 'Pick a rival', 'aria-label': rows.length ? 'Add a rival' : null, onclick: openChase }) : null
    ]));
    if (rows.length) root.appendChild(el('ul', { class: 'chase-list' }, rows.map(function (r) {
      var x = el('button', { type: 'button', class: 'rival-x', 'aria-label': 'Stop chasing ' + (r.p ? r.name : 'this player'), title: 'Stop chasing', text: '✕', onclick: function () { dropRival(r.i); } });
      // Who is gone may have been hidden from the ranking, so the name is not said.
      if (!r.p) return el('li', { class: 'gone' }, [el('div', { class: 'chase-who' }, [el('p', { text: 'This rival is not on the leaderboard any more' }), x])]);
      var on = r === open, share = r.gap > 0 ? Math.max(4, Math.round(100 * me.points / r.p.points)) : 100;
      return el('li', { class: r.gap > 0 ? '' : 'passed' }, [
        el('div', { class: 'chase-who' }, [
          faceEl(r.p),
          el('div', { class: 'chase-text' }, [
            el('button', { type: 'button', class: 'chase-name', 'aria-haspopup': 'dialog', 'aria-label': r.name + ', player card', text: r.name, onclick: function () { openCard(r.p); } }),
            el('span', { class: 'chase-gap', text: gapText(r.gap) })
          ]),
          x
        ]),
        el('div', { class: 'chase-road', role: 'img', 'aria-label': 'You have ' + me.points + ' points, ' + r.name + ' has ' + r.p.points }, [
          el('span', { class: 'chase-bar' }, [el('i', { style: 'width:' + share + '%' })]),
          el('span', { class: 'chase-ends' }, [el('span', { text: 'You ' + me.points }), el('span', { text: '#' + r.p.place + ' · ' + r.p.points })])
        ]),
        r.gap > 0 && me.boards ? el('button', { type: 'button', class: 'chase-more', 'aria-expanded': String(on), 'data-focus': 'more-' + r.i, onclick: function () { chaseOpen = on ? '' : r.name; renderChase(d); } }, ['Fastest ways to catch up', el('i', { 'aria-hidden': 'true' })]) : null,
        on && me.boards ? (r.games.length ? el('ul', { class: 'chase-games' }, r.games.map(function (g) {
          var game = S.findGame(d, g.id), score = S.scoreText(kinds[S.folderOf(game)], g.score);
          return el('li', {}, [el('a', { class: 'play', href: safeUrl(game.url), target: '_blank', rel: 'noopener', 'aria-label': 'Play ' + game.title }, [
            pic(game),
            el('span', { class: 'chase-game' }, [el('b', { text: game.title }), el('small', { text: 'Take #1 from ' + g.by + (score ? ' (' + score + ')' : '') })]),
            el('span', { class: 'chase-win' }, [el('b', { text: g.points + (g.fresh ? '+' : '') }), el('small', { text: 'pts closer' })]),
            playIc()
          ])]);
        })) : el('p', { class: 'chase-none', text: 'Play more games to find ways to catch up' })) : null
      ]);
    })));
    var f = had && root.querySelector('[data-focus="' + had + '"]');
    if (f) f.focus();
  }

  // The window to pick them in: everyone ahead, the nearest first, and the ones already picked.
  function openChase() {
    var root = $('chase-body'), me = chaseMe(), full = $('chase-count');
    if (!me) return;
    var all = state.ranking || [], before = chaseRows(all, me), list = all.filter(function (p) { return canChase(p, me) || before.some(function (r) { return r.p === p; }); }).reverse();
    var find = el('input', { type: 'search', placeholder: 'Search players', 'aria-label': 'Search players', hidden: list.length < 9 });
    var paint = function () {
      var rows = chaseRows(all, me);
      full.textContent = rows.length + ' / ' + H.MOST;
      full.classList.toggle('full', rows.length >= H.MOST);
      buttons.forEach(function (b, i) { b.setAttribute('aria-pressed', String(rows.some(function (r) { return r.p === list[i]; }))); });
    };
    var buttons = list.map(function (p) {
      return el('button', { type: 'button', class: 'chase-pick', 'aria-pressed': 'false', onclick: function () {
        var row = chaseRows(all, me).filter(function (r) { return r.p === p; })[0];
        if (row) dropRival(row.i);
        else if (chased().length < H.MOST) addRival(p);
        else { full.classList.remove('bump'); void full.offsetWidth; full.classList.add('bump'); }
        paint();
      } }, [el('span', { class: 'chase-place', text: '#' + p.place }), faceEl(p), el('span', { class: 'chase-text' }, [el('b', { text: S.playerName(p.name) }), el('small', { text: gapText(p.points - me.points) })]), el('i', { 'aria-hidden': 'true' })]);
    });
    find.addEventListener('input', function () {
      var t = find.value.trim().toLowerCase();
      buttons.forEach(function (b, i) { b.hidden = S.playerName(list[i].name).toLowerCase().indexOf(t) < 0; });
    });
    root.textContent = '';
    root.appendChild(find);
    root.appendChild(list.length ? el('div', { class: 'chase-picks' }, buttons) : el('p', { text: 'Nobody is ahead of you!' }));
    paint();
    $('dlg-chase').showModal();
    $('dlg-chase').scrollTop = 0;
  }

  // ---- Your own arcade (Kalle, 26 Dec 2026) ----
  // A player picks up to ten games and invites friends with a link; only those games count in their league. The mailbox keeps
  // it all and counts the points (worker/guest-mailbox.js), from each month's scores: a new season every month.
  // Save: "planner.hall.on" = the code of the one that shows, "planner.hall.cid" = the id the player joined with: the games
  // can give this page another id later (js/player.js), and the mailbox is then told that it is the same player.
  // "planner.hall.seen" = how many badges from closed arcades the player has been told about.
  var LS_HALL_ON = 'planner.hall.on', LS_HALL_CID = 'planner.hall.cid', LS_HALL_SEEN = 'planner.hall.seen', HALL_MIN = 3, HALL_MAX = 10;
  var INVITE = ARCADE + '#hall=';
  var hallsAt = 0, hallMoving = false;
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } }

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
  // It is a row of three buttons until one is tapped, and the one that was open last is open next time. A dot: something waits there.
  var LS_OWN = 'planner.own.open';
  function openOwn(id) { lsSet(LS_OWN, id); if (id) A.show('own'); renderOwn(); }
  // Can this part be shown? list: from the mailbox, an older mailbox sends none. New players see it once they have played a game.
  function ownReady(list) { return !!list && (list.length > 0 || reached(STEP.own)); }
  function renderOwn() {
    var bar = $('own-tabs'), open = lsGet(LS_OWN), q = topSquad(), had = bar.contains(document.activeElement) && document.activeElement.getAttribute('aria-controls');
    var parts = [
      ['myhall', '🕹️', 'Your arcade', ownReady(state.halls), hallNews() ? 'something new' : ''],
      ['squads', '⚔️', 'Squad battles', ownReady(state.squads), q && q.phase !== 'sent' ? squadNews(q) : '', true],
      ['hill', '👑', 'King of the Hill', ownReady([]), '', true] // true: gives leaderboard points (Kalle, 26 Dec 2026: make it clear)
    ].filter(function (p) { return p[3]; });
    $('own').hidden = !parts.length;
    ['myhall', 'squads', 'hill'].forEach(function (id) { $(id).hidden = id !== open || !parts.some(function (p) { return p[0] === id; }); });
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

  function renderHalls(d) {
    renderHallNews();
    renderSquads();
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
  var invited = '';
  function inviteFromHash() {
    var m = /^#hall=([0-9A-Za-z]{8})$/.exec(location.hash);
    if (!m) return;
    invited = m[1].toUpperCase();
    history.replaceState(null, '', location.pathname + location.search);
  }
  function openInvite() {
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

  // The creature of the week, over today's challenges: a shadow until enough dailies are finished.
  function renderCreature() {
    var week = C.weekOf(todayYmd()), log = null, marks = {}, all = lsAll('mb.daily.');
    try { log = JSON.parse(lsGet('mb.week')); } catch (e) { /* none */ }
    Object.keys(all).forEach(function (k) { marks[k.slice(9)] = all[k]; });
    var n = Math.min(C.NEED, C.done(week, log, marks).length), won = n >= C.NEED, root = $('creature'), key = week + ' ' + n;
    if (root.getAttribute('data-creature') === key) return;
    root.setAttribute('data-creature', key);
    root.textContent = '';
    var pic = el('span', { class: 'creature-pic' }), pips = [];
    pic.innerHTML = C.draw(week, !won); // our own drawing, nothing from outside in it
    for (var i = 0; i < C.NEED; i++) pips.push(el('i', { class: i < n ? 'on' : '' }));
    root.appendChild(pic);
    root.appendChild(el('div', {}, [
      el('p', {}, won ? [el('b', { text: C.name(week) }), ' lives on your ', el('a', { class: 'shelf-link', href: P.GAMES + '/trophies.html', target: '_blank', rel: 'noopener', text: 'trophy shelf' }), ' now!']
        : ['Finish ' + C.NEED + ' challenges this week and get ', el('b', { text: C.name(week) }), '. Only this week!']),
      el('span', { class: 'creature-pips', role: 'img', 'aria-label': n + ' of ' + C.NEED + ' challenges finished' }, pips)
    ]));
  }

  // The way to a new phone: progress.html on the games' address, where the saves are.
  function renderKeep(any) {
    $('keep-link').hidden = !state.saves;
    $('keep-text').textContent = any ? 'New unit? Take your progress along' : 'Played on another unit? Bring it back to this unit';
  }

  // ---- Without internet ----
  // The games keep themselves on the phone (shared/offline.js on their address) and tell which ones through
  // js/player.js. Without a connection the page shows only those.
  var LS_SAVED = 'planner.saved';
  function savedGames() { try { var a = JSON.parse(lsGet(LS_SAVED)); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function here(d) { return navigator.onLine === false ? S.onlySaved(d, savedGames()) : d; }
  function renderOffline(d) {
    var off = navigator.onLine === false, n = off ? here(d).games.length : 0;
    document.body.classList.toggle('no-net', off);
    $('offbar').hidden = !off;
    $('offbar').textContent = !off ? '' : n ? '✈️ No internet. ' + (n === 1 ? 'This game works' : 'These ' + n + ' games work') + ' anyway!'
      : '✈️ No internet, and no games saved yet.';
  }

  // Everything above the games. What others play comes with the ranking.
  function renderStart(d) {
    renderOffline(d);
    renderFavs(d);
    renderRows(d);
    paintHearts();
    renderRivals(d);
    renderChase(d);
    renderHalls(d);
    renderCup(d);
    renderMonth();
    renderRecords(d);
    renderTogether(d);
    renderTitles(d);
    renderBoard();
    d = here(d);
    var known = !!(state.guest || state.plays); // members: wait for the plays
    var hero = renderMine(d, known), fresh = howFar() < STEP.own;
    renderSurprise(d, hero);
    if (known && state.others) {
      var row = S.othersRow(d, state.others, state.plays, fresh ? hero : null);
      $('start').hidden = !row.games.length;
      $('start-title').textContent = row.live ? '👀 Others are playing right now' : '👀 Others just played';
      fillRow($('start-row'), row.games.map(function (g) { return g.id + ' ' + g.title + ' ' + g.url; }).join('\n'),
        function () { return row.games.map(function (g) { return startCard(g); }); });
    }
    layout(); // last, when it is known what there is to show
    renderPlayed(d);
  }

  // The categories as buttons, for players; the menu does the same for members (and keeps the choice).
  var CHIP_ICONS = { 'Party': '🎉', 'Best on desktop': '🖥️' };
  function renderCatChips(d) {
    var root = $('cat-chips'), have = d.categories.filter(function (c) { return d.games.some(function (g) { return g.categories.indexOf(c) >= 0; }); });
    var key = have.join('|');
    if (root.getAttribute('data-cats') !== key) {
      root.setAttribute('data-cats', key);
      root.textContent = '';
      [''].concat(have).forEach(function (c) {
        root.appendChild(el('button', { type: 'button', class: 'cat-chip', 'data-cat': c, onclick: function () { pickCategory(c); } },
          [el('span', { 'aria-hidden': 'true', text: c ? CHIP_ICONS[c] || N.icon(c) : '🎮' }), ' ' + (c || 'All')]));
      });
    }
    Array.prototype.forEach.call(root.children, function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-cat') === state.filter.category)); });
  }
  function pickCategory(c) {
    $('f-category').value = c;
    $('f-category').dispatchEvent(new Event('change'));
    var on = $('cat-chips').querySelector('[aria-pressed=true]');
    if (on) $('cat-chips').scrollTo({ left: on.offsetLeft - 12, behavior: 'smooth' });
  }

  function clearFilters() {
    ['f-text', 'f-category', 'f-status', 'f-priority', 'f-played'].forEach(function (f) { $(f).value = ''; });
    $('f-unrated').checked = $('f-open').checked = false;
    ['text', 'category', 'status', 'priority', 'played'].forEach(function (k) { state.filter[k] = ''; });
    state.filter.unrated = state.filter.open = false;
  }

  function scrollToEl(target) {
    var bar = document.querySelector('.topbar'), stuck = bar && /sticky|fixed/.test(getComputedStyle(bar).position);
    window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - (stuck ? bar.offsetHeight : 0) - 8, behavior: 'smooth' });
  }

  // The button in the Hall of Fame: all games, most played first, and down to them.
  function sortByPlays() {
    clearFilters();
    state.filter.sort = $('f-sort').value = 'played';
    var d = view();
    renderStart(d);
    renderGrid(d);
    scrollToEl($('grid'));
  }

  // A game as players see it: the picture plays, the rest opens the page about the game.
  function playerCard(g, place, why) {
    var play = safeUrl(g.url), gi = guestInfo(g.id);
    var open = function () { openGame(g.id); };
    return el('article', { class: 'tile' }, [
      el(play ? 'a' : 'div', { class: 'tile-pic play', href: play, target: '_blank', rel: 'noopener', 'aria-label': 'Play ' + g.title }, [
        pic(g, { loading: 'lazy' }),
        place ? el('span', { class: 'rank', text: '#' + place }) : null,
        g.mobile === 'no' ? el('span', { class: 'tile-desk', title: MOBILE_TIP.no, text: '🖥️' }) : null,
        play ? el('span', { class: 'tile-go', 'aria-hidden': 'true' }, [playIc()]) : null
      ]),
      heart(g),
      el('button', { type: 'button', class: 'tile-text', onclick: open, 'aria-label': 'About ' + g.title }, [
        el('b', { text: g.title }),
        why ? el('span', { class: 'tile-why', text: why }) : null,
        gi.average === null ? null : el('span', { class: 'tile-stars', text: '★ ' + gi.average.toFixed(1) }),
        g.description ? el('span', { class: 'desc', text: g.description }) : null
      ])
    ]);
  }

  // The games the player has played and their place in them, for the filter. The list is drawn again when they change.
  function lsJson(k, none) { try { return JSON.parse(lsGet(k)) || none; } catch (e) { return none; } }
  function myGames(d) {
    var first = lsJson('planner.first', []).concat(Object.keys(lsAll('mb.first.')).map(function (k) { return k.slice(9); })), liked = {};
    if (state.user && !state.guest) d.games.forEach(function (g) { var r = (g.ratings || {})[state.user.login]; if (r && r.score >= 4) liked[g.id] = true; });
    return S.playedGames(d, played().last, state.me && state.me.boards, { first: first, stars: lsJson('planner.stars', {}), liked: liked });
  }
  // What there is to do in a game, for the filters that have more to say. my: from myGames.
  function whyText(g, my) {
    var kind = lsJson('planner.kinds', {})[S.folderOf(g)];
    return S.playedWhy(state.filter.played, my[g.id], function (s) { return S.scoreText(kind, s); });
  }
  function renderPlayed(d) {
    if (state.filter.played && JSON.stringify(myGames(here(d))) !== $('grid').getAttribute('data-mine')) renderGrid(d);
  }

  function renderGrid(d) {
    renderCatChips(d);
    d = here(d);
    var f = state.filter, my = myGames(d);
    $('grid').setAttribute('data-mine', JSON.stringify(my));
    var games = state.guest
      ? S.query(d, { text: f.text, category: f.category, played: f.played, mine: my }, f.sort === 'rating' ? 'rank' : f.sort, state.played)
      : S.query(d, {
        text: f.text, category: f.category, status: f.status, priority: f.priority, played: f.played, mine: my,
        onlyUnratedBy: f.unrated ? state.user.login : null, openComments: f.open
      }, f.sort, state.played);
    var guest = state.guest;
    // Sorted on most played, the cards carry the same places as that list.
    // The public list has no team ratings: guests sort on the stars their cards show, unrated last.
    if (guest && f.sort === 'rating') {
      var stars = {};
      games.forEach(function (g, i) { var gi = guestInfo(g.id); stars[g.id] = { avg: gi.average || 0, n: gi.count || 0, i: i }; });
      games.sort(function (a, b) { var x = stars[a.id], y = stars[b.id]; return y.avg - x.avg || y.n - x.n || x.i - y.i; });
    }
    var byPlays = f.sort === 'played', place = {};
    if (byPlays) S.mostPlayedShown(state.played).forEach(function (g) { place[g.id] = g.place; });
    var grid = $('grid');
    grid.textContent = '';
    games.forEach(function (g, i) {
      if (guest) { grid.appendChild(playerCard(g, byPlays ? place[g.id] : S.rankOf(d, g.id), whyText(g, my))); return; }
      var avg = S.average(g);
      var mine = g.ratings[state.user.login];
      var play = safeUrl(g.url);
      var cc = S.commentCounts(g);
      grid.appendChild(el('div', {
        class: 'card game-card' + (cc.todo ? ' has-todo' : ''), tabindex: '0', role: 'button', 'aria-label': 'Open ' + g.title,
        onclick: function () { openGame(g.id); },
        onkeydown: function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) { e.preventDefault(); openGame(g.id); } }
      }, [
        thumbEl(g, play),
        heart(g),
        el('div', { class: 'meta' }, [
          el('div', { class: 'title-row' }, [
            !byPlays ? el('span', { class: 'rank', title: 'Place in the ranking, set from ratings and plays', text: '#' + S.rankOf(d, g.id) })
              : place[g.id] ? el('span', { class: 'rank', title: 'Place on most played', text: '#' + place[g.id] }) : null,
            el('h3', { text: g.title })
          ])
        ]),
        el('div', { class: 'chips' }, [
          g.priority ? el('span', { class: 'prio prio-' + d.priorities.indexOf(g.priority), text: g.priority }) : null,
          g.status ? el('span', { class: 'status', text: g.status }) : null,
          mobileChip(g),
          g.releaseDate ? el('span', { class: 'released', title: 'Release date', text: 'Released ' + day(g.releaseDate) }) : null
        ]),
        commentFlag(cc),
        whyText(g, my) ? el('div', { class: 'tile-why', text: whyText(g, my) }) : null,
        g.description ? el('div', { class: 'desc', text: g.description }) : null,
        g.categories.length ? el('div', { class: 'chips' },
          g.categories.map(function (c) { return el('span', { class: 'chip', text: c }); })) : null,
        guestLine(S.guestAverage(g), S.guestRatings(g).length, S.guestComments(g).length),
        el('div', { class: 'meta' }, [
          el('span', { class: 'avg' }, [el('span', { class: 'star', text: '★ ' }), starsText(avg),
            avg === null ? null : el('span', { class: 'muted', text: ' (' + S.ratingCount(g) + ')' })]),
          el('span', { text: (mine ? 'You: ' + mine.score + '★ · ' : 'Not rated by you · ') +
            g.comments.length + ' 💬', title: commentSummary(cc) })
        ]),
        play ? el('a', {
          class: 'btn primary play', href: play, target: '_blank', rel: 'noopener',
          title: 'Open ' + g.title + ' in a new tab',
          onclick: function (e) { e.stopPropagation(); },
          onkeydown: function (e) { e.stopPropagation(); }
        }, [playIc(), 'Play']) : null
      ]));
    });
    $('empty').hidden = games.length > 0;
    $('empty').textContent = f.played && !f.text && !f.category ? S.PLAYED.filter(function (p) { return p.key === f.played; })[0].none : 'No games match.';
    renderSecret(d);
    renderRemoved(d);
  }

  // Secret games: under the list, members only. Players have to find them themselves (27 Dec 2026).
  function renderSecret(d) {
    var box = $('secret');
    if (!box) return;
    box.textContent = '';
    var list = state.guest ? [] : d.secretGames || [];
    box.hidden = !list.length;
    if (!list.length) return;
    box.appendChild(el('h2', { class: 'removed-head', text: 'Secret games (' + list.length + ')' }));
    box.appendChild(el('p', { class: 'muted removed-intro', text: 'Players have to find these themselves. Only members see this.' }));
    box.appendChild(el('div', { class: 'grid removed-grid' }, list.map(function (g) {
      return el('details', { class: 'card game-card' }, [
        el('summary', null, [
          el('h3', { text: g.title }),
          el('div', { class: 'chips' }, [g.releaseDate ? el('span', { class: 'released', text: 'Released ' + day(g.releaseDate) }) : null])
        ]),
        el('div', { class: 'desc', text: g.description || '' }),
        g.lookIn ? el('a', { href: g.lookIn, target: '_blank', rel: 'noopener', text: 'Look inside without the points' }) : null
      ]);
    })));
  }

  // Removed games: greyed out under the list, members only, with why they went (20 Dec 2026).
  function renderRemoved(d) {
    var box = $('removed');
    if (!box) return;
    box.textContent = '';
    var list = state.guest ? [] : (d.removedGames || []).slice().sort(function (a, b) { return (b.removedAt || '').localeCompare(a.removedAt || ''); });
    box.hidden = !list.length;
    if (!list.length) return;
    box.appendChild(el('h2', { class: 'removed-head', text: 'Removed games (' + list.length + ')' }));
    box.appendChild(el('p', { class: 'muted removed-intro', text: 'Taken off the site. Kept here with the reason, so new games can learn from them. Only members see this.' }));
    box.appendChild(el('div', { class: 'grid removed-grid' }, list.map(function (g) {
      var scores = Object.keys(g.ratings || {}).map(function (k) { return g.ratings[k].score; }).filter(Boolean);
      var avg = scores.length ? scores.reduce(function (a, b) { return a + b; }, 0) / scores.length : null;
      return el('details', { class: 'card game-card removed-card' }, [
        el('summary', null, [
          el('h3', { text: g.title }),
          el('div', { class: 'chips' }, [
            el('span', { class: 'status', text: 'Removed ' + day(g.removedAt) }),
            avg === null ? null : el('span', { class: 'chip', text: '★ ' + starsText(avg) }),
            g.releaseDate ? el('span', { class: 'released', text: 'Released ' + day(g.releaseDate) }) : null
          ]),
          el('div', { class: 'removed-why' }, [el('b', { text: 'Why: ' }), document.createTextNode(g.removedReason || '')]),
          g.lesson ? el('div', { class: 'removed-lesson' }, [el('b', { text: 'Lesson: ' }), document.createTextNode(g.lesson)]) : null
        ]),
        g.description ? el('div', { class: 'desc', text: g.description }) : null,
        (g.categories || []).length ? el('div', { class: 'chips' }, g.categories.map(function (c) { return el('span', { class: 'chip', text: c }); })) : null,
        (g.comments || []).length ? el('ul', { class: 'comments' }, g.comments.map(function (c) {
          return el('li', null, [el('div', { class: 'cmeta', text: c.author + (c.at ? ' · ' + when(c.at) : '') }), el('div', { text: c.text })]);
        })) : null
      ]);
    })));
  }

  function openGame(id) {
    state.openGameId = id;
    renderGame(view());
    if (!$('dlg-game').open) $('dlg-game').showModal();
  }

  // The game dialog's close button. It sits first in the dialog and sticks to
  // the top right corner, so it stays in view on a phone while scrolling.
  function closeX() {
    return el('button', { class: 'btn dlg-x', type: 'button', text: '✕', 'aria-label': 'Close', title: 'Close', onclick: closeGame });
  }

  // The top of a game's card: the picture, then name, facts, Play and the heart.
  // On a wide screen the picture sits beside the rest.
  function gameTop(g, play, facts) {
    return el('div', { class: 'game-top' }, [
      thumbEl(g, play, true),
      el('div', { class: 'game-lead' }, [
        el('h2', { text: g.title }),
        el('div', { class: 'game-facts' }, facts.concat(g.releaseDate ? el('span', { text: 'Released ' + day(g.releaseDate) }) : null)),
        el('div', { class: 'game-act' }, [
          play ? el('a', { class: 'btn primary play', href: play, target: '_blank', rel: 'noopener' }, [playIc(), 'Play']) : null,
          heart(g)
        ])
      ])
    ]);
  }

  function renderGame(d) {
    state.gameDirty = false;
    var g = S.findGame(d, state.openGameId);
    var body = $('game-body');
    // Keep a half-written comment if the dialog redraws.
    var draft = body.querySelector('#comment-text');
    var draftText = draft ? draft.value : '';
    var hadFocus = draft && document.activeElement === draft;
    if (body.querySelector('.editing')) return; // don't wipe the edit form
    body.textContent = '';
    if (!g) {
      body.appendChild(el('div', { class: 'stack' }, [
        el('p', { text: 'This game was removed.' }),
        el('div', { class: 'row end' }, [el('button', { class: 'btn', type: 'button', text: 'Close', onclick: closeGame })])
      ]));
      return;
    }
    if (state.guest) { renderGuestGame(g, body, draftText, hadFocus); return; }
    var me = state.user.login;
    var mine = g.ratings[me] ? g.ratings[me].score : 0;
    var play = safeUrl(g.url);

    var stars = el('div', { class: 'stars', role: 'group', 'aria-label': 'Your rating' });
    [1, 2, 3, 4, 5].forEach(function (n) {
      stars.appendChild(el('button', {
        type: 'button', class: n <= mine ? 'on' : '', title: n + ' of 5', text: '★',
        'aria-label': n + ' of 5',
        onclick: function () { run(S.rate(g.id, me, n === mine ? 0 : n, nowIso())); }
      }));
    });

    var others = Object.keys(g.ratings).sort();
    var avg = S.average(g);

    var statusSel = el('select', { onchange: function () { run(S.editGame(g.id, { status: statusSel.value })); } });
    statusSel.appendChild(el('option', { value: '', text: 'No status' }));
    d.statuses.forEach(function (s) { statusSel.appendChild(el('option', { value: s, text: s })); });
    statusSel.value = g.status || '';

    var prioSel = el('select', { onchange: function () { run(S.editGame(g.id, { priority: prioSel.value })); } });
    prioSel.appendChild(el('option', { value: '', text: 'No priority' }));
    d.priorities.forEach(function (p) { prioSel.appendChild(el('option', { value: p, text: p })); });
    prioSel.value = g.priority || '';

    var rs = S.rankScores(d, state.played).filter(function (r) { return r.id === g.id; })[0];
    var rankRow = el('div', { class: 'stack', style: 'gap:4px' }, [
      el('div', { class: 'row' }, [el('span', { class: 'rank', text: '#' + rs.place }),
        el('span', { class: 'muted', text: 'of ' + d.ranking.length + ', set automatically' })]),
      el('span', { class: 'muted small', text:
        (rs.votes ? rs.average.toFixed(1) + '★ from ' + rs.votes + (rs.votes === 1 ? ' vote' : ' votes') : 'No votes yet (counts as 3★)') +
        ' · ' + rs.plays + ' plays' + (state.played ? '' : ' (loading)') +
        ' · score ' + Math.round(rs.score * 100) + '/100 (' + Math.round(S.RANK_WEIGHTS.rating * 100) + '% rating, ' +
        Math.round(S.RANK_WEIGHTS.plays * 100) + '% plays)' })
    ]);

    var newStatus = el('select', { 'aria-label': 'Comment type', style: 'width:auto' }, [
      el('option', { value: 'todo', text: '🟠 Something to do' }),
      el('option', { value: 'note', text: '💬 Just a note' })
    ]);
    var cc = S.commentCounts(g);
    var commentBox = el('textarea', { id: 'comment-text', rows: 3, maxlength: 2000, placeholder: 'Write a comment…' });
    commentBox.value = draftText;
    var commentForm = el('form', {
      class: 'stack', onsubmit: function (e) {
        e.preventDefault();
        var text = commentBox.value;
        if (!text.trim()) return;
        commentBox.value = '';
        run(S.addComment(g.id, me, text, nowIso(), newId(), { status: newStatus.value }));
      }
    }, [commentBox, el('div', { class: 'row end' }, [
      el('label', { class: 'check muted small' }, ['Type', newStatus]),
      el('button', { class: 'btn primary', type: 'submit', text: 'Post comment' })])]);

    body.appendChild(closeX());
    body.appendChild(el('div', {}, [
      gameTop(g, play, [g.addedBy ? el('span', { text: 'Added by ' + g.addedBy }) : null]),
      g.description ? el('p', { class: 'game-text', text: g.description }) : null,

      el('div', { class: 'section' }, [
        el('h3', { text: 'Rating' }),
        el('div', { class: 'row', style: 'justify-content:space-between;flex-wrap:wrap' }, [
          el('div', { class: 'row' }, [stars, mine ? el('span', { class: 'muted small', text: 'Click your star again to clear' }) : el('span', { class: 'muted small', text: 'Your rating' })]),
          el('span', { class: 'avg' }, [el('span', { class: 'star', text: '★ ' }), avg === null ? 'No ratings yet' : avg.toFixed(1) + ' average from ' + others.length])
        ]),
        others.length ? el('ul', { class: 'ratings-list' }, others.map(function (who) {
          return el('li', { text: who + ': ' + g.ratings[who].score + '★' });
        })) : null
      ]),

      el('div', { class: 'section' }, [
        el('h3', { text: 'Ranking and priority' }),
        el('div', { class: 'row', style: 'flex-wrap:wrap;gap:16px' }, [
          rankRow,
          el('label', { style: 'max-width:200px' }, ['Priority', prioSel])
        ])
      ]),

      el('div', { class: 'section' }, [
        el('h3', { text: 'Categories, status and phone' }),
        el('div', { class: 'chips' }, d.categories.map(function (c) {
          var on = g.categories.indexOf(c) !== -1;
          return el('button', {
            type: 'button', class: 'chip' + (on ? ' on' : ''), text: c, 'aria-pressed': on ? 'true' : 'false',
            onclick: function () { run(S.setCategory(g.id, c, !on)); }
          });
        }).concat(d.categories.length ? [] : [el('span', { class: 'muted small', text: 'No categories yet. Add some under Categories.' })])),
        el('div', { class: 'row', style: 'margin-top:10px;flex-wrap:wrap;gap:16px' }, [
          el('label', { style: 'max-width:220px' }, ['Status', statusSel]),
          el('label', { style: 'max-width:220px' }, ['On a phone', mobileSelect(g.mobile, function (v) { run(S.editGame(g.id, { mobile: v })); })])
        ])
      ]),

      el('div', { class: 'section' }, [
        el('div', { class: 'row', style: 'justify-content:space-between;flex-wrap:wrap;margin-bottom:8px' }, [
          el('h3', { text: 'Comments (' + g.comments.length + ')', style: 'margin:0' }),
          g.comments.length ? el('div', { class: 'chips' }, [
            el('span', { class: 'ccount ccount-todo' + (cc.todo ? '' : ' zero'), text: '🟠 ' + cc.todo + ' not implemented' }),
            el('span', { class: 'ccount ccount-done' + (cc.done ? '' : ' zero'), text: '✅ ' + cc.done + ' implemented' })
          ]) : null
        ]),
        g.comments.length ? el('ul', { class: 'comments' }, threadComments(g.comments).map(function (c) {
          var parent = c.replyTo ? g.comments.filter(function (p) { return p.id === c.replyTo; })[0] : null;
          return el('li', { class: 'comment st-' + c.status + (parent ? ' reply' : '') }, [
            el('div', { class: 'by' }, [
              el('span', { text: (parent ? '↳ ' : '') + c.author + ' · ' + when(c.at) }),
              el('span', { class: 'row', style: 'gap:10px' }, [
                c.author === me ? armable(el('button', { type: 'button', class: 'linkbtn' }), 'Delete', 'Sure?',
                  function () { run(S.removeComment(g.id, c.id, me)); }) : null,
                commentStatusSelect(c.status, function (v) { run(S.setCommentStatus(g.id, c.id, v, me, nowIso())); })
              ])
            ]),
            el('p', { text: c.text }),
            c.statusBy && c.status !== 'note' ? el('div', { class: 'cmeta', text: COMMENT_STATUS[c.status].label + ' · marked by ' + c.statusBy + (c.statusAt ? ' · ' + when(c.statusAt) : '') }) : null
          ]);
        })) : null,
        commentForm
      ]),

      memberGuestSection(g, me),

      (function () {
        var why = el('input', { type: 'text', placeholder: 'Why remove it? (kept under Removed games)', 'aria-label': 'Why remove it', style: 'flex:1;min-width:180px' });
        return el('div', { class: 'section row', style: 'justify-content:space-between;flex-wrap:wrap;gap:8px' }, [
          el('button', { class: 'btn', type: 'button', text: 'Edit title, link, date and text', onclick: function () { renderEdit(g); } }),
          why,
          armable(el('button', { class: 'btn danger', type: 'button' }), 'Remove game', 'Click again to remove',
            function () { closeGame(); run(S.removeGame(g.id, why.value.trim() || 'Removed by ' + me + '.', nowIso())); })
        ]);
      })()
    ]));
    if (hadFocus) { var box = body.querySelector('#comment-text'); box.focus(); }
  }

  // Members see guest posts apart from their own and can hide spam.
  function memberGuestSection(g, me) {
    var ratings = S.guestRatings(g, true);
    var comments = S.guestComments(g, true);
    if (!ratings.length && !comments.length) return null;
    var avg = S.guestAverage(g);
    var hideBtn = function (kind, key, x) {
      return el('button', { type: 'button', class: 'linkbtn', text: x.hidden ? 'Show' : 'Hide',
        title: x.hidden ? 'Show this to everyone again' : 'Hide this from guests and from the guest average',
        onclick: function () { run(S.hideGuestPost(g.id, kind, key, !x.hidden, me, nowIso())); } });
    };
    var hiddenNote = function (x) { return x.hidden ? el('div', { class: 'cmeta', text: 'Hidden by ' + x.hiddenBy + (x.hiddenAt ? ' · ' + when(x.hiddenAt) : '') }) : null; };
    return el('div', { class: 'section guest-section' }, [
      el('h3', { text: 'From guests' }),
      el('p', { class: 'muted small', text: 'Visitors without a sign-in. Their ratings don\'t count in the team average. Hide anything that is spam or rude.' }),
      el('div', { class: 'avg' }, [el('span', { class: 'star', text: '★ ' }),
        avg === null ? 'No guest ratings' : avg.toFixed(1) + ' guest average from ' + S.guestRatings(g).length]),
      ratings.length ? el('ul', { class: 'ratings-list' }, ratings.map(function (r) {
        return el('li', { class: r.hidden ? 'hidden-post' : '' }, [r.name + ': ' + r.score + '★ ', hideBtn('rating', r.cid, r)]);
      })) : null,
      comments.length ? el('ul', { class: 'comments' }, comments.map(function (c) {
        return el('li', { class: 'comment guest-comment' + (c.hidden ? ' hidden-post' : '') }, [
          el('div', { class: 'by' }, [el('span', { text: c.name + ' (guest) · ' + when(c.at) }), hideBtn('comment', c.id, c)]),
          el('p', { text: c.text }),
          hiddenNote(c)
        ]);
      })) : null
    ]);
  }

  // Game view for guests: picture, play, description, categories, and (when
  // the guest mailbox is set up) a guest rating and comments.
  function renderGuestGame(g, body, draftText, hadFocus) {
    var play = safeUrl(g.url), info = guestInfo(g.id);
    // Playable on a phone is what players expect, so only the exceptions are told.
    var tags = g.categories.concat(g.status && g.status !== 'Playable' ? g.status : [], g.mobile === 'no' ? 'Desktop only' : []);
    body.appendChild(closeX());
    body.appendChild(el('div', {}, [
      gameTop(g, play, [
        info.average === null ? null : el('span', { class: 'avg' }, [el('span', { class: 'star', text: '★ ' }),
          info.average.toFixed(1) + ' from ' + info.count + ' guest' + (info.count === 1 ? '' : 's')])
      ]),
      g.description ? el('p', { class: 'game-text', text: g.description }) : null,
      tags.length ? el('div', { class: 'chips' }, tags.map(function (c) { return el('span', { class: 'chip', text: c }); })) : null,
      guestApi() ? guestRateAndComment(g, draftText) : null
    ]));
    if (hadFocus) { var box = body.querySelector('#comment-text'); if (box) box.focus(); }
  }

  function guestRateAndComment(g, draftText) {
    var me = guestMe();
    var info = guestInfo(g.id);
    var mine = me.ratings[g.id] || 0;
    var busy = false;
    // Bots fill in every field; people never see this one.
    var trap = el('input', { name: 'website', tabindex: '-1', autocomplete: 'off', 'aria-hidden': 'true', class: 'trap' });
    var send = function (path, body, done) {
      if (busy) return;
      busy = true;
      var m = guestMe();
      m.name = S.playerName(lsGet(LS_PLAYER)) || m.name; // every player has a name (js/player.js)
      saveGuestMe(m);
      guestPost(path, Object.assign({ game: g.id, cid: m.cid, name: m.name, website: trap.value }, body)).then(function () {
        done(m);
        render(true);
      }, function (err) { toast(err.message, true); }).then(function () { busy = false; });
    };
    var stars = el('div', { class: 'stars', role: 'group', 'aria-label': 'Your rating' });
    [1, 2, 3, 4, 5].forEach(function (n) {
      stars.appendChild(el('button', {
        type: 'button', class: n <= mine ? 'on' : '', title: n + ' of 5', text: '★', 'aria-label': n + ' of 5',
        onclick: function () {
          var score = n === mine ? 0 : n;
          send('/rate', { score: score }, function (m) {
            if (score) m.ratings[g.id] = score; else delete m.ratings[g.id];
            saveGuestMe(m);
            toast(score ? 'Thanks for rating!' : 'Rating cleared');
          });
        }
      }));
    });
    var box = el('textarea', { id: 'comment-text', rows: 3, maxlength: 500, placeholder: 'What did you think? (max 500 characters)' });
    box.value = draftText || '';
    var form = el('form', { class: 'stack', onsubmit: function (e) {
      e.preventDefault();
      var text = box.value.trim();
      if (!text) return;
      send('/comment', { text: text }, function () { box.value = ''; toast('Comment posted'); });
    } }, [box, trap, el('div', { class: 'row end' }, [el('button', { class: 'btn primary', type: 'submit', text: 'Post comment' })])]);
    return el('div', { class: 'section guest-section' }, [
      el('h3', { text: 'Rate and comment' }),
      el('div', { class: 'rate-row' }, [stars, el('span', { class: 'muted small', text: mine ? 'Your rating (tap again to clear)' : 'Your rating' })]),
      info.comments.length ? el('ul', { class: 'comments' }, info.comments.map(function (c) {
        return el('li', { class: 'comment guest-comment' }, [
          el('div', { class: 'by' }, [el('span', { text: c.name + ' · ' + when(c.at) })]),
          el('p', { text: c.text })
        ]);
      })) : null,
      form,
      el('p', { class: 'muted small', text: 'Everyone can read what you post here. Be kind; the team can hide posts.' })
    ]);
  }

  function renderEdit(g) {
    var body = $('game-body');
    body.textContent = '';
    var title = el('input', { required: true, maxlength: 120 }); title.value = g.title;
    var url = el('input', { type: 'url', placeholder: 'https://' }); url.value = g.url;
    var desc = el('textarea', { rows: 4, maxlength: 2000 }); desc.value = g.description;
    var thumb = el('input', { type: 'url', placeholder: 'Leave empty to use the automatic screenshot' }); thumb.value = g.thumbnail || '';
    var released = el('input', { type: 'date' }); released.value = g.releaseDate || '';
    body.appendChild(el('form', {
      class: 'stack editing', onsubmit: function (e) {
        e.preventDefault();
        body.textContent = '';
        run(S.editGame(g.id, { title: title.value, url: url.value, description: desc.value, thumbnail: thumb.value, releaseDate: released.value }));
        renderGame(view());
      }
    }, [
      el('h2', { text: 'Edit game' }),
      el('label', {}, ['Title', title]),
      el('label', {}, ['Link to play', url]),
      el('label', {}, ['Description', desc]),
      el('label', {}, ['Release date', released]),
      el('label', {}, ['Picture URL (optional)', thumb]),
      el('div', { class: 'row end' }, [
        el('button', { class: 'btn ghost', type: 'button', text: 'Cancel', onclick: function () { body.textContent = ''; renderGame(view()); } }),
        el('button', { class: 'btn primary', type: 'submit', text: 'Save' })
      ])
    ]));
    title.focus();
  }

  function closeGame() {
    state.openGameId = null;
    $('game-body').textContent = '';
    if ($('dlg-game').open) $('dlg-game').close();
  }

  function renderCats(d) {
    var list = $('cat-list');
    list.textContent = '';
    d.categories.forEach(function (c) {
      var count = d.games.filter(function (g) { return g.categories.indexOf(c) !== -1; }).length;
      var input = el('input', { maxlength: 40, 'aria-label': 'Category name' });
      input.value = c;
      list.appendChild(el('li', {}, [
        input,
        el('span', { class: 'count', text: count + (count === 1 ? ' game' : ' games') }),
        el('button', {
          class: 'btn', type: 'button', text: 'Rename',
          onclick: function () { if (input.value.trim() !== c) run(S.renameCategory(c, input.value)); }
        }),
        armable(el('button', { class: 'btn danger', type: 'button' }), 'Delete', 'Sure?',
          function () { run(S.removeCategory(c)); })
      ]));
    });
    if (!d.categories.length) list.appendChild(el('li', { class: 'muted', text: 'No categories yet.' }));
  }

  function openAdd() {
    var d = view();
    var form = $('add-form');
    form.reset();
    form.releaseDate.value = todayYmd();
    fillSelect($('add-priority'), 'No priority', d.priorities, '');
    $('add-mobile').value = '';
    fillSelect($('add-status'), 'No status', d.statuses, d.statuses.indexOf('Idea') !== -1 ? 'Idea' : '');
    var cats = $('add-cats');
    cats.textContent = '';
    d.categories.forEach(function (c) {
      var b = el('button', { type: 'button', class: 'chip', text: c, 'data-cat': c,
        onclick: function () { b.classList.toggle('on'); } });
      cats.appendChild(b);
    });
    $('dlg-add').showModal();
  }

  // ---- Sign-in -------------------------------------------------------------

  function loadConfig() {
    var cfg = {};
    try { cfg = JSON.parse(localStorage.getItem(LS_CFG) || '{}'); } catch (e) { cfg = {}; }
    // The data repo moved from KalleJAndersson/vp to the organization.
    if (/^kallejandersson$/i.test(cfg.owner || '') && (cfg.repo || DEFAULTS.repo) === 'vp') cfg.owner = DEFAULTS.owner;
    return {
      owner: cfg.owner || DEFAULTS.owner,
      repo: cfg.repo || DEFAULTS.repo,
      path: cfg.path || DEFAULTS.path,
      branch: cfg.branch || DEFAULTS.branch
    };
  }

  // Guests see the public game list (SEED_URL, made from planner.json) without
  // signing in. They can open and play every game but not rate, rank or comment.
  // The ratings and comments stay in the private repository.
  function startGuest() {
    return loadSeed().then(function (seed) {
      if (!seed) { showNoGames(); return; }
      var d = S.normalize(seed);
      d.games.forEach(function (g) { g.ratings = {}; g.comments = []; g.priority = ''; delete g.guestRatings; delete g.guestComments; });
      state.guest = true;
      state.file = null;
      state.user = { login: '' };
      state.pending = [];
      state.remote = d;
      document.body.classList.add('guest');
      $('topbar-actions').hidden = true;
      $('notice').hidden = true;
      state.ranking = null; state.played = null;
      state.hallStatus = 'loading';
      render();
      showPlanner();
      loadGuestPosts();
      loadRanking();
      openInvite();
    });
  }

  // The team's sign-in dialog. Players never see a button for it: Ctrl+Shift+G opens it,
  // and on a phone an address ending in #signin.
  function showSignin(cfg, errorText) {
    closeGame();
    $('signin-target').textContent = cfg.owner + '/' + cfg.repo + ' → ' + cfg.path;
    $('cfg-owner').value = cfg.owner;
    $('cfg-repo').value = cfg.repo;
    $('cfg-path').value = cfg.path;
    $('cfg-branch').value = cfg.branch;
    $('signin-error').hidden = !errorText;
    $('signin-error').textContent = errorText || '';
    if (!$('dlg-signin').open) $('dlg-signin').showModal();
    $('token').focus();
  }

  function askSignin() {
    if (state.file) { toast('You are already signed in as ' + state.user.login); return; }
    if (!$('dlg-signin').open) showSignin(loadConfig());
  }

  // #signin is used up when it is read, so a copied or reloaded address doesn't ask again.
  function signinFromHash() {
    if (location.hash !== '#signin') return false;
    history.replaceState(null, '', location.pathname + location.search);
    return true;
  }

  function showNoGames() {
    var box = $('booting');
    box.textContent = '';
    box.appendChild(el('p', {}, ['The games could not be loaded. ',
      el('button', { type: 'button', class: 'btn', text: 'Try again', onclick: function () { location.reload(); } })]));
  }

  function start(token, cfg) {
    var file = new GH.GitHubFile({ token: token, owner: cfg.owner, repo: cfg.repo, path: cfg.path, branch: cfg.branch });
    return file.whoami().then(function (user) {
      return file.request('GET', '/repos/' + encodeURIComponent(cfg.owner) + '/' + encodeURIComponent(cfg.repo)).then(function (repo) {
        if (repo.permissions && !repo.permissions.push) {
          throw new Error('You can see ' + cfg.owner + '/' + cfg.repo + ' but not write to it. Ask Kalle for write access.');
        }
        state.file = file;
        state.guest = false;
        document.body.classList.remove('guest');
        state.user = { login: user.login, avatar_url: user.avatar_url };
        localStorage.setItem(LS_TOKEN, token);
        localStorage.setItem(LS_CFG, JSON.stringify(cfg));
        if ($('dlg-signin').open) $('dlg-signin').close();
        $('topbar-actions').hidden = false;
        var who = $('who');
        who.textContent = '';
        if (user.avatar_url) who.appendChild(el('img', { src: user.avatar_url + '&s=48', alt: '' }));
        who.appendChild(document.createTextNode(user.login));
        return refresh(true).then(showPlanner).then(openInvite);
      }, function (err) {
        if (err.status === 404) throw new Error('Can\'t find ' + cfg.owner + '/' + cfg.repo + '. Check that you accepted the organization invite and that the token\'s resource owner is ' + cfg.owner + ' with access to the ' + cfg.repo + ' repository.');
        throw err;
      });
    }, function (err) {
      if (err.status === 401) throw new Error('GitHub did not accept that token.');
      throw err;
    });
  }

  function signOut() {
    localStorage.removeItem(LS_TOKEN);
    state.file = null;
    state.posts = null;
    state.user = null;
    state.remote = S.empty();
    state.pending = [];
    closeGame();
    startGuest();
  }

  // ---- Wiring --------------------------------------------------------------

  function bind() {
    $('signin-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var cfg = {
        owner: $('cfg-owner').value.trim() || DEFAULTS.owner,
        repo: $('cfg-repo').value.trim() || DEFAULTS.repo,
        path: $('cfg-path').value.trim().replace(/^\/+/, '') || DEFAULTS.path,
        branch: $('cfg-branch').value.trim()
      };
      var btn = e.target.querySelector('button[type=submit]');
      btn.disabled = true;
      btn.textContent = 'Checking…';
      start($('token').value.trim(), cfg).then(function () {
        $('token').value = '';
      }, function (err) {
        showSignin(cfg, err.message);
      }).then(function () { btn.disabled = false; btn.textContent = 'Sign in'; });
    });

    bindWins();
    $('btn-signout').addEventListener('click', signOut);
    // Browsers use Ctrl+Shift+G for "find previous", but let a page take it.
    document.addEventListener('keydown', function (e) {
      if (!e.ctrlKey || !e.shiftKey || e.altKey || e.metaKey || (e.code !== 'KeyG' && (e.key || '').toLowerCase() !== 'g')) return;
      e.preventDefault();
      askSignin();
    });
    window.addEventListener('hashchange', function () { if (signinFromHash()) askSignin(); inviteFromHash(); if (state.user) openInvite(); });
    $('btn-refresh').addEventListener('click', function () { refresh(false); });
    $('btn-add').addEventListener('click', openAdd);
    $('btn-categories').addEventListener('click', function () { renderCats(view()); $('dlg-cats').showModal(); });

    $('add-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target;
      var cats = Array.prototype.map.call($('add-cats').querySelectorAll('.chip.on'), function (b) { return b.getAttribute('data-cat'); });
      run(S.addGame({
        title: f.title.value, url: f.url.value, description: f.description.value,
        releaseDate: f.releaseDate.value, status: f.status.value, priority: f.priority.value, mobile: f.mobile.value, categories: cats
      }, state.user.login, nowIso()));
      $('dlg-add').close();
    });

    $('cat-add').addEventListener('submit', function (e) {
      e.preventDefault();
      run(S.addCategory($('cat-new').value));
      $('cat-new').value = '';
    });

    Array.prototype.forEach.call(document.querySelectorAll('[data-close]'), function (b) {
      b.addEventListener('click', function () { b.closest('dialog').close(); });
    });
    $('game-body').addEventListener('focusout', function () {
      setTimeout(function () {
        if (!state.gameDirty || !$('dlg-game').open) return;
        var a = document.activeElement;
        if (a && $('game-body').contains(a) && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA')) return;
        state.gameDirty = false;
        renderGame(view());
      }, 0);
    });
    $('dlg-game').addEventListener('close', function () { state.openGameId = null; $('game-body').textContent = ''; });

    function onFilter() {
      state.filter.text = $('f-text').value;
      state.filter.category = $('f-category').value;
      state.filter.status = $('f-status').value;
      state.filter.priority = $('f-priority').value;
      state.filter.played = $('f-played').value;
      state.filter.sort = $('f-sort').value;
      state.filter.unrated = $('f-unrated').checked;
      state.filter.open = $('f-open').checked;
      try { localStorage.setItem(LS_FILTER, JSON.stringify(state.filter)); } catch (e) { /* ignore */ }
      if (state.user) renderGrid(view());
    }
    S.PLAYED.forEach(function (p) { $('f-played').appendChild(el('option', { value: p.key, text: p.name })); });
    ['f-text', 'f-category', 'f-status', 'f-priority', 'f-played', 'f-sort', 'f-unrated', 'f-open'].forEach(function (id) {
      $(id).addEventListener(id === 'f-text' ? 'input' : 'change', onFilter);
    });
    try {
      var saved = JSON.parse(localStorage.getItem(LS_FILTER) || 'null');
      if (saved) {
        state.filter = Object.assign(state.filter, saved);
        $('f-text').value = state.filter.text || '';
        $('f-sort').value = state.filter.sort || 'rank';
        $('f-played').value = state.filter.played || '';
        $('f-unrated').checked = !!state.filter.unrated;
        $('f-open').checked = !!state.filter.open;
      }
    } catch (e) { /* ignore */ }

    // Pick up friends' changes now and then, and when coming back to the tab.
    setInterval(function () {
      if (document.hidden) return;
      if (state.file) refresh(true); else if (state.guest) { loadGuestPosts(); loadRanking(); renderStart(view()); }
    }, REFRESH_MS);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) return;
      retryPics();
      if (state.file) refresh(true); else if (state.guest) { loadGuestPosts(); loadRanking(); renderStart(view()); }
    });
    window.addEventListener('beforeunload', function (e) {
      if (state.pending.length) { e.preventDefault(); e.returnValue = ''; }
    });
  }

  bind();
  inviteFromHash();
  P.start();
  P.connect(function () { renderPlayingAs(); sendPlayerName(); if (state.user) renderStart(view()); });
  holdContinue();
  renderPlayingAs();
  $('dlg-settings').addEventListener('close', function () { renderNameRow(); picking = false; $('pref-error').hidden = true; renderPrefs(); });
  $('set-prefs').addEventListener('click', function (e) {
    var b = e.target.closest('[data-pref]'), change = {};
    if (!b || state.prefBusy) return;
    change[b.getAttribute('data-pref')] = b.getAttribute('aria-checked') !== 'true';
    setPref(change);
  });
  A.onEdit(openRowForm);
  $('btn-my-card').addEventListener('click', function () { openCard(myCard(), true); });
  $('dlg-card').addEventListener('click', function (e) { if (e.target === this) this.close(); });
  A.onChange(function () { if (state.user) { renderStart(view()); renderHall(); } });
  // A game played in another tab.
  ['online', 'offline'].forEach(function (ev) { window.addEventListener(ev, function () { if (state.user) render(); }); });
  window.addEventListener('online', retryPics);
  // Keeps the arcade itself on the phone (sw.js), on the players' address only.
  if ('serviceWorker' in navigator && location.origin !== P.GAMES && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () { /* works without it */ });
  window.addEventListener('storage', function (e) { 
    if (e.key === LS_PLAYER) renderPlayingAs();
    if (e.key === 'mb.favs' && state.user) { renderFavs(view()); paintHearts(); }
    if (/^mb\.(last|daily)\./.test(e.key || '') && state.user) renderStart(view());
  });
  var token = localStorage.getItem(LS_TOKEN);
  var cfg = loadConfig();
  if (token) {
    signinFromHash();
    // A refused token still gives the games, with the dialog on top saying what is wrong.
    start(token, cfg).catch(function (err) {
      return startGuest().then(function () { showSignin(cfg, err.message); });
    });
  } else {
    startGuest();
    if (signinFromHash()) askSignin();
  }
})();
