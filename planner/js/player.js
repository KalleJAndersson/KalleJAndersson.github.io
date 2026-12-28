// Who is playing: the player's name and id on this address, shared with the games on another one.
//
// People play from https://peasant-s-bargain.github.io/arcade/ but the games are on
// https://kallejandersson.github.io, and a browser keeps the two addresses' storage apart. So:
//   - a new visitor gets a name ("The Sleepy Player") and an id here, right away;
//   - a ▶ Play link takes them along as #vp.<id>.<renamed>.<name> (added only on the click, so a
//     copied link never carries them). The game keeps them if it does not know the player;
//   - after the name come the settings (js/settings.js), for the sound and calm mode to be right from the start;
//   - games open in the same tab (Kalle, 28 Dec 2026: no pile of tabs after a game night), so the way back brings
//     the news: every link from there to here ends in #vb=<who the player is, which scores were sent, ...>. A player
//     the games already know keeps that name and id, here too. With the browser's own back button there is no such
//     link; then this page asks for it by going through back.html on the games' address, which leads straight back.
//   - a game that was opened in a tab of its own from an older copy of this page still tells it with postMessage.
// The games' half is in shared/mailbox.js on the site. Saved under the same names as there:
// "lb.name", "mb.cid", "lb.sent.<game>", "mb.last.<game>" (when it was last played, ms) and
// "mb.daily.<game>" (days its daily was finished, newest first), "mb.week" (the week's finished dailies, for the
// creature of the week, js/creatures.js), "mb.care" (how the creatures are doing); "lb.renamed" = a name changed here that the games
// have not confirmed yet. On the games' own address (the internal copy) the storage is shared
// and nothing needs handing over.
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory(require('./store.js'));
  else root.PlannerPlayer = factory(root.PlannerStore);
})(typeof self !== 'undefined' ? self : this, function (S) {
  'use strict';

  var GAMES = 'https://kallejandersson.github.io';
  var CID = /^[A-Za-z0-9_-]{8,40}$/;

  // The same words as in the site's shared/mailbox.js (a test there compares them).
  var WORDS = ('Sleepy Brave Sneaky Fluffy Mighty Wobbly Jolly Sparkly Curious Dizzy Cosmic Bouncy Clever Cheeky Daring ' +
    'Dreamy Eager Fancy Fearless Fuzzy Gentle Giggly Glowing Golden Goofy Groovy Happy Heroic Hungry Icy Jazzy Jumpy ' +
    'Kind Lively Lucky Magic Merry Minty Misty Musical Mystic Nimble Noble Odd Peppy Perky Playful Plucky ' +
    'Polite Proud Puzzled Quick Quiet Quirky Rapid Rosy Royal Rusty Salty Secret Shiny Shy Silent Silly Singing ' +
    'Sly Smiling Snappy Snowy Speedy Spicy Splendid Stellar Stormy Sunny Super Swift Tidy Tiny Toasty Tricky Turbo ' +
    'Twirly Unlikely Upbeat Velvet Whistly Wild Wise Witty Wonky Zany Zen Zesty Zippy Dancing Electric ' +
    'Friendly Humble Jubilant Laughing Peckish Radiant Bubbly Breezy Chilly Crafty Crispy Dapper Dashing').split(' ');
  function randomName() { return 'The ' + WORDS[Math.floor(Math.random() * WORDS.length)] + ' Player'; }

  // The end of a link back from the games ("#vb=..."): { type: 'vb-player', ... }, or null.
  function unpack(hash) {
    var m = /^#vb=([A-Za-z0-9_-]+)$/.exec(hash || ''), o;
    if (!m) return null;
    try {
      o = JSON.parse(decodeURIComponent(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')).replace(/[^]/g, function (c) { return '%' + ('0' + c.charCodeAt(0).toString(16)).slice(-2); })));
    } catch (e) { return null; }
    return o && typeof o === 'object' && o.type === 'vb-player' ? o : null;
  }

  // The favourites at the end of a link to the games, after the name: ".f<time>-<id>~<id>". The games keep them for progress.html.
  function favTail(f) {
    return f && f.at ? '.f' + f.at.toString(36) + '-' + f.ids.filter(function (id) { return /^[a-z0-9-]{1,60}$/.test(id); }).join('~') : '';
  }

  // Two hex digits per letter (names stop at ÿ), so a game that reads its own # links sees nothing in it.
  function tag(p) {
    var hex = p.name.split('').map(function (c) { return ('0' + c.charCodeAt(0).toString(16)).slice(-2); }).join('');
    return '#vp.' + p.cid + '.' + (p.renamed ? 1 : 0) + '.' + hex;
  }

  // What a game's message changes here. me: { cid, name, renamed, sent: { key: text } }, msg from the game.
  // Returns { cid, name, renamed, sent: { only what is new }, tell: name the game should take over, or '' }.
  function merge(me, msg) {
    var name = S.playerName(msg.name), out = { cid: CID.test(msg.cid || '') ? msg.cid : me.cid, name: me.name, renamed: me.renamed, sent: {}, tell: '' };
    if (me.renamed && name !== me.name) out.tell = me.name;
    else { out.renamed = false; out.name = name || me.name; }
    Object.keys(msg.sent && typeof msg.sent === 'object' ? msg.sent : {}).slice(0, 300).forEach(function (key) {
      var e, old = null;
      if (!/^lb\.sent\.[A-Za-z0-9_-]{1,60}(\.finish)?$/.test(key)) return;
      try { e = JSON.parse(msg.sent[key]); } catch (err) { return; }
      if (!e || typeof e !== 'object') return;
      try { old = JSON.parse(me.sent[key]); } catch (err) { /* new here */ }
      e = { name: String(e.name || ''), best: Number(e.best) || 0, today: Number(e.today) || 0, day: String(e.day || '') };
      // This score already went out from here under the current name; the game's copy is older.
      if (old && old.name === out.name && old.best === e.best && old.today === e.today && old.day === e.day) return;
      out.sent[key] = JSON.stringify(e);
    });
    return out;
  }

  // When games were played and dailies finished, from a game's message: { key to save: text }.
  // have: what is saved here ({ key: text }); only what is newer comes back.
  function marks(have, msg) {
    var out = {}, soon = Date.now() + 864e5;
    var each = function (o, f) {
      Object.keys(o && typeof o === 'object' ? o : {}).slice(0, 300).forEach(function (k) { if (/^[A-Za-z0-9_-]{1,60}$/.test(k)) f(k, o[k]); });
    };
    each(msg.last, function (k, v) {
      if (typeof v === 'number' && v > (Number(have['mb.last.' + k]) || 0) && v < soon) out['mb.last.' + k] = String(v);
    });
    each(msg.daily, function (k, v) {
      if (/^\d{4}-\d\d-\d\d(,\d{4}-\d\d-\d\d)?$/.test(v) && v > (have['mb.daily.' + k] || '')) out['mb.daily.' + k] = v;
    });
    // The finished dailies of the week, for the creature: the games know them all.
    var w = msg.week, text = w && /^\d{4}-\d\d-\d\d$/.test(w.week) && Array.isArray(w.done) &&
      JSON.stringify({ week: w.week, done: w.done.filter(function (x) { return /^\d{4}-\d\d-\d\d [A-Za-z0-9_-]{1,60}$/.test(x); }).slice(0, 300) });
    if (text && text !== have['mb.week']) out['mb.week'] = text;
    // How the creatures are doing (js/creatures.js), for the greeting (js/greet.js).
    var DAY = /^\d{4}-\d\d-\d\d$/, care = {};
    if (msg.care && typeof msg.care === 'object') {
      each(msg.care, function (k, c) {
        if (DAY.test(k) && c && typeof c === 'object') care[k] = { n: Math.max(0, Math.floor(Number(c.n)) || 0), fed: DAY.test(c.fed) ? c.fed : '', hat: /^[a-z]{1,12}$/.test(c.hat) ? c.hat : '' };
      });
      if (JSON.stringify(care) !== have['mb.care']) out['mb.care'] = JSON.stringify(care);
    }
    // For the filters on the games: where the player has been number one, the stars won, and how each game counts its scores.
    var keep = function (key, v) { v = JSON.stringify(v); if (v !== have[key]) out[key] = v; };
    if (Array.isArray(msg.first)) {
      var old = [];
      try { old = JSON.parse(have['planner.first']) || []; } catch (err) { /* none yet */ }
      keep('planner.first', msg.first.filter(function (f) { return /^[A-Za-z0-9_-]{1,60}$/.test(f); }).concat(old).filter(function (f, i, a) { return a.indexOf(f) === i; }).sort().slice(0, 300));
    }
    if (msg.stars && typeof msg.stars === 'object') {
      var stars = {}, kinds = {};
      each(msg.stars, function (k, v) { if (Array.isArray(v) && v[0] >= 0 && v[1] > 0) stars[k] = [Number(v[0]), Number(v[1])]; });
      each(msg.kinds, function (k, v) { if (typeof v === 'string') kinds[k] = v.slice(0, 40); });
      keep('planner.stars', stars); keep('planner.kinds', kinds);
    }
    return out;
  }

  // What this browser knows, for the rows under the Hall of Fame: { last: { folder: ms }, days: { folder: [day] } }.
  // all: { key: text }. Scores sent before the games kept these marks tell the day at least.
  function history(all) {
    var last = {}, days = {};
    Object.keys(all).forEach(function (k) {
      var m = /^(lb\.sent|mb\.last|mb\.daily)\.([A-Za-z0-9_-]+)(\.finish)?$/.exec(k), e;
      if (!m) return;
      var f = m[2];
      if (m[1] === 'mb.last') last[f] = Math.max(last[f] || 0, Number(all[k]) || 0);
      else if (m[1] === 'mb.daily') days[f] = (days[f] || []).concat(all[k].split(','));
      else {
        try { e = JSON.parse(all[k]) || {}; } catch (err) { return; }
        if (!/^\d{4}-\d\d-\d\d$/.test(e.day || '')) return;
        last[f] = Math.max(last[f] || 0, Date.parse(e.day) || 0);
        if (e.today > 0) days[f] = (days[f] || []).concat(e.day);
      }
    });
    return { last: last, days: days };
  }

  var api = { unpack: unpack, favTail: favTail, marks: marks, history: history, WORDS: WORDS, GAMES: GAMES, tag: tag, merge: merge, randomName: randomName };
  if (typeof window === 'undefined') return api;

  // ---- Browser ----------------------------------------------------------------
  var away = location.origin !== GAMES, V = window.VBSettings;

  function get(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function set(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); return true; } catch (e) { return false; } }

  api.name = function () { return S.playerName(get('lb.name')); };
  api.cid = function () { return get('mb.cid'); };

  // Back from progress.html on the games' address, where a player from another phone was put in:
  // its link ends like the ▶ Play links do. Only trusted when the visitor really comes from there.
  function welcome() {
    var m = /^#vp\.([A-Za-z0-9_-]{8,40})\.0\.((?:[0-9a-f]{2}){1,20})$/.exec(location.hash || '');
    if (!m) return;
    window.history.replaceState(window.history.state, '', location.pathname + location.search);
    if (!away || String(document.referrer).indexOf(GAMES + '/') !== 0) return;
    var name = S.playerName(m[2].replace(/../g, function (h) { return String.fromCharCode(parseInt(h, 16)); }));
    set('mb.cid', m[1]);
    if (name) { set('lb.name', name); set('lb.renamed', ''); }
  }

  // ---- Out to a game and back, in the same tab ----
  var OUT = 'vb.out'; // sessionStorage: how far down the page was when the player left for a game
  function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { /* private mode */ } return null; }

  function comeBack() {
    if (!away || window.VB_LEAVING) return;
    // "?back" is for sw.js: it answers from what is kept on the way back.
    if (location.search === '?back') window.history.replaceState(window.history.state, '', location.pathname + location.hash);
    var out = ss(OUT), back = /^#vb=/.test(location.hash), m;
    if (back) {
      m = unpack(location.hash);
      window.history.replaceState(window.history.state, '', location.pathname + location.search);
      if (m && String(document.referrer).indexOf(GAMES + '/') === 0) take(m, null);
    }
    ss(OUT, null);
    if (out > 0) scrollBack(Number(out));
  }
  // The browser's back button: the news is on the games' address. back.html there comes straight back with it. Only once
  // for each time out. Not without internet, and not in the app on an iPhone, which would open a window for it.
  function fetchNews() {
    // index.html does the same for a page that is loaded again; this is for one that the browser kept.
    if (window.navigator.onLine === false || window.navigator.standalone || ss('vb.asked')) { ss('vb.asked', null); return false; }
    ss('vb.asked', '1');
    location.replace(GAMES + '/back.html');
    return true;
  }
  // To where the player was, when the page has grown that long. A touch or a turn of the wheel ends it.
  function scrollBack(y) {
    var until = Date.now() + 4000, stop = function () { until = 0; };
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
    ['pointerdown', 'wheel', 'touchstart', 'keydown'].forEach(function (ev) { window.addEventListener(ev, stop, { once: true, passive: true }); });
    (function go() {
      if (Date.now() > until) return;
      if (document.documentElement.scrollHeight - window.innerHeight >= y && Math.abs(window.scrollY - y) > 2) window.scrollTo(0, y);
      setTimeout(go, 100);
    })();
  }

  // First visit: a name and an id. A guest who has rated games keeps the id they had.
  api.start = function () {
    welcome();
    comeBack();
    if (!CID.test(get('mb.cid'))) {
      var g = {};
      try { g = JSON.parse(get('planner.guest')) || {}; } catch (e) { /* none */ }
      set('mb.cid', CID.test(g.cid || '') ? g.cid : 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10));
    }
    if (!api.name()) set('lb.name', randomName());
  };

  api.rename = function (to) {
    if (!set('lb.name', to)) return false;
    if (away) set('lb.renamed', '1');
    return true;
  };

  // Hands the player to the games and listens for what they say. changed(): the name or scores moved.
  api.connect = function (changed) {
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || a.origin !== GAMES) return;
      a.target = '_self'; // never a new tab, wherever the link is. Who asks for one (Ctrl, the middle button) still gets it.
      if (!away) return;
      if (!(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)) { ss(OUT, String(Math.round(window.scrollY))); ss('vb.asked', null); }
      var folder = S.folderOf({ url: a.origin + a.pathname });
      if (folder) { set('mb.last.' + folder, String(Date.now())); setTimeout(changed, 0); }
      if (a.hash || !api.name() || !CID.test(api.cid())) return;
      var href = a.getAttribute('href');
      a.href = href + tag({ cid: api.cid(), name: api.name(), renamed: !!get('lb.renamed') }) + (V ? favTail(V.favs()) + V.tail(V.get()) : '');
      setTimeout(function () { a.setAttribute('href', href); }, 0);
    }, true);
    if (!away) return;
    // Back to a page that the browser kept as it was.
    window.addEventListener('pageshow', function (e) { if (e.persisted && ss(OUT) !== null && !fetchNews()) ss(OUT, null); });
    window.addEventListener('message', function (e) {
      var m = e.data;
      if (e.origin !== GAMES || !m || m.type !== 'vb-player') return;
      take(m, e.source);
      changed();
    });
  };

  // What the games say about the player. from: the window to answer, or null when it came with a link.
  function take(m, from) {
    var sent = {};
    Object.keys(m.sent || {}).forEach(function (k) { sent[k] = get(k); });
    var r = merge({ cid: api.cid(), name: api.name(), renamed: !!get('lb.renamed'), sent: sent }, m);
    set('mb.cid', r.cid); set('lb.name', r.name); set('lb.renamed', r.renamed ? '1' : '');
    Object.keys(r.sent).forEach(function (k) { set(k, r.sent[k]); });
    var have = { 'mb.week': get('mb.week'), 'mb.care': get('mb.care'), 'planner.first': get('planner.first'), 'planner.stars': get('planner.stars'), 'planner.kinds': get('planner.kinds') };
    Object.keys(m.last || {}).forEach(function (k) { have['mb.last.' + k] = get('mb.last.' + k); });
    Object.keys(m.daily || {}).forEach(function (k) { have['mb.daily.' + k] = get('mb.daily.' + k); });
    var news = marks(have, m);
    Object.keys(news).forEach(function (k) { set(k, news[k]); });
    // Which games this phone can play without internet (shared/offline.js).
    if (Array.isArray(m.saved)) set('planner.saved', JSON.stringify(m.saved.filter(function (f) { return /^[A-Za-z0-9_-]{1,60}$/.test(f); }).slice(0, 300)));
    // Settings and favourites (js/settings.js): the newest wins, on both sides.
    if (V) {
      if (m.favs) V.takeFavs(m.favs);
      if (m.settings) V.take(m.settings);
      if (from && (V.get().at > ((m.settings || {}).at || 0) || V.favs().at > ((m.favs || {}).at || 0))) from.postMessage({ type: 'vb-settings', settings: V.get(), favs: V.favs() }, GAMES);
    }
    if (r.tell && from) from.postMessage({ type: 'vb-rename', name: r.tell }, GAMES);
  }
  return api;
});
