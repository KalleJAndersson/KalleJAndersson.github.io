/* ✈️ Play without internet. Loaded by shared/mailbox.js in every game, and by offline.html.
 *
 * A game that is opened keeps itself on the phone, so it works without a connection from then on. offline.html
 * keeps all of them at once. When a game changes, its copy is fetched again the next time it is opened.
 * sw.js in the site root answers with the copies when there is no network; it never decides what to keep.
 *
 * shared/offline.json lists the files of every game with a version (shared/tools/offline.js writes it).
 * What is kept: the cache CACHE, and localStorage "offline.saved" = { shared: version, games: { folder: version } }.
 * Scores made without internet are sent the next time that game is open with a connection (shared/leaderboard.js). */
(function (root) {
  'use strict';
  var CACHE = 'vb-games-1', LIST = '/shared/offline.json', KEY = 'offline.saved', AT_ONCE = 6;

  // ---------- rules (no DOM) ----------
  // What to fetch so that `folders` work. have: what is kept already. Returns [{ id: '' (shared) or folder, v, files }].
  function missing(list, have, folders) {
    var out = [];
    have = have || {};
    if (have.shared !== list.shared.v) out.push({ id: '', v: list.shared.v, files: list.shared.files, kb: list.shared.kb });
    folders.forEach(function (f) {
      var g = list.games[f];
      if (g && (have.games || {})[f] !== g.v) out.push({ id: f, v: g.v, files: g.files, kb: g.kb });
    });
    return out;
  }
  function size(jobs) { return jobs.reduce(function (n, j) { return n + j.kb; }, 0); }

  if (typeof module !== 'undefined' && module.exports) { module.exports = { missing: missing, size: size }; return; }

  // ---------- browser ----------
  var able = 'serviceWorker' in root.navigator && 'caches' in root && root.isSecureContext;
  function saved() {
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.games) return s; } catch (e) { /* none yet */ }
    return { shared: '', games: {} };
  }
  function note(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* private mode */ } }
  // The games that work without internet. The phone may have thrown the copies away, so ask the cache too.
  function folders() { var s = saved(); return s.shared ? Object.keys(s.games) : []; }
  function check() {
    if (!able) return Promise.resolve([]);
    return caches.has(CACHE).then(function (yes) {
      if (!yes && saved().shared) note({ shared: '', games: {} });
      return folders();
    });
  }

  // The list of games: the newest one, or the kept one without a connection.
  function list() {
    return fetch(LIST, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('No list'); return r.json(); });
  }
  function keptList() {
    return caches.open(CACHE).then(function (c) { return c.match(LIST); }).then(function (r) { return r ? r.json() : null; });
  }

  function fetchAll(cache, files, tick) {
    var left = files.slice(), next = function () {
      var f = left.shift();
      if (f === undefined) return null;
      // no-cache: ask whether the browser's own copy is still the newest one.
      return fetch('/' + f, { cache: 'no-cache' }).then(function (r) {
        if (!r.ok) throw new Error(f + ' answered ' + r.status);
        return cache.put('/' + f, r);
      }).then(function () { if (tick) tick(); return next(); });
    }, lines = [];
    for (var i = 0; i < AT_ONCE; i++) lines.push(next());
    return Promise.all(lines);
  }

  // Keeps these games (true: all in the arcade). progress(done, total) counts files. Resolves with the kept folders.
  // A game counts as kept only when all its files are in. Whatever was finished before an error stays.
  function keep(which, progress) {
    if (!able) return Promise.reject(new Error('This browser can not keep games.'));
    return Promise.all([list(), caches.open(CACHE), check()]).then(function (got) {
      var all = got[0], cache = got[1], have = saved();
      // Games taken off the arcade: forget them.
      Object.keys(have.games).forEach(function (f) { if (!all.games[f]) { delete have.games[f]; note(have); } });
      var jobs = missing(all, have, which === true ? Object.keys(all.games).filter(function (f) { return !all.games[f].unlisted; }) : which);
      var total = jobs.reduce(function (n, j) { return n + j.files.length; }, 0), done = 0;
      var tick = function () { done++; if (progress) progress(done, total); };
      return jobs.reduce(function (before, j) {
        return before.then(function () { return fetchAll(cache, j.files, tick); }).then(function () {
          have = saved(); // another tab may have kept a game meanwhile
          if (j.id) have.games[j.id] = j.v; else have.shared = j.v;
          note(have);
        });
      }, Promise.resolve()).then(function () {
        return cache.put(LIST, new Response(JSON.stringify(all), { headers: { 'Content-Type': 'application/json' } }));
      }).then(folders);
    });
  }

  root.Offline = { able: able, saved: saved, folders: folders, check: check, list: list, keptList: keptList, keep: keep, missing: missing, size: size };
  if (!able) return;

  // Real players only: the workflow that takes screenshots must not wait for downloads.
  if (root.navigator.webdriver && !root.OFFLINE_FORCE) return;
  if (!/^https:$/.test(root.location.protocol)) return;
  root.navigator.serviceWorker.register('/sw.js').catch(function () { /* the game works without it */ });
  var game = (/^\/([^\/]+)\/(index\.html|party\.html)?$/.exec(root.location.pathname) || [])[1];
  var thrifty = root.navigator.connection && root.navigator.connection.saveData;
  if (!game || thrifty) return;
  // When the game has loaded and is running, so its own files come first.
  var start = function () { setTimeout(function () { if (root.navigator.onLine !== false) keep([game]).catch(function () { /* next time */ }); }, 4000); };
  if (root.document.readyState === 'complete') start(); else root.addEventListener('load', start);
})(typeof window !== 'undefined' ? window : this);
