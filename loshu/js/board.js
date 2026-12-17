/*
 * The River Turtle: daily race leaderboards.
 * Online (Supabase REST) when js/board-config.js has a url and key,
 * otherwise kept on this device and shared as links. Rows are never
 * changed or deleted: once you are on a day's board, you stay there.
 */
(function (root) {
  'use strict';
  var R = root.LoShuRules;
  var cfg = root.LoShuBoardConfig || {};
  var online = !!(cfg.url && cfg.key);
  var KEY = 'riverTurtle.boards.v1';

  function loadLocal() {
    try { return JSON.parse(root.localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
  }
  function saveLocal(all) {
    try { root.localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) { /* ignore */ }
  }
  function addLocal(day, entries) {
    var all = loadLocal();
    all[day] = R.mergeBoard(all[day], entries);
    saveLocal(all);
    return all[day];
  }

  function api(path, opts) {
    opts = opts || {};
    var headers = { apikey: cfg.key, Authorization: 'Bearer ' + cfg.key, 'Content-Type': 'application/json' };
    if (opts.prefer) headers.Prefer = opts.prefer;
    return fetch(cfg.url.replace(/\/$/, '') + '/rest/v1/' + path, { method: opts.method || 'GET', headers: headers, body: opts.body })
      .then(function (r) { if (!r.ok) throw new Error('board ' + r.status); return opts.method === 'POST' ? null : r.json(); });
  }
  function fromRow(r) { return { name: r.name, ms: r.ms, hints: r.hints, at: r.created_at }; }

  /* The board for one day, best first. */
  function fetchDay(day) {
    var local = loadLocal()[day] || [];
    if (!online) return Promise.resolve(R.sortBoard(local));
    return api('turtle_race?select=name,ms,hints,created_at&day=eq.' + day + '&order=total.asc&limit=200')
      .then(function (rows) { return R.mergeBoard(rows.map(fromRow), local); })
      .catch(function () { return R.sortBoard(local); });
  }

  /* How many players are on each day's board in a date range: { 'YYYY-MM-DD': n }. */
  function counts(from, to) {
    var all = loadLocal(), out = {};
    Object.keys(all).forEach(function (d) { if (d >= from && d <= to) out[d] = all[d].length; });
    if (!online) return Promise.resolve(out);
    return api('turtle_race?select=day&day=gte.' + from + '&day=lte.' + to + '&limit=20000')
      .then(function (rows) {
        var on = {};
        rows.forEach(function (r) { on[r.day] = (on[r.day] || 0) + 1; });
        Object.keys(on).forEach(function (d) { out[d] = Math.max(out[d] || 0, on[d]); });
        return out;
      })
      .catch(function () { return out; });
  }

  /* Put a finished run on the day's board. */
  function submit(day, entry) {
    var e = { name: R.cleanName(entry.name), ms: Math.round(entry.ms), hints: entry.hints | 0, at: new Date().toISOString() };
    addLocal(day, [e]);
    if (!online) return Promise.resolve(true);
    return api('turtle_race', { method: 'POST', prefer: 'return=minimal',
      body: JSON.stringify({ day: day, name: e.name, ms: e.ms, hints: e.hints, total: R.raceTotal(e) }) })
      .then(function () { return true; }).catch(function () { return false; });
  }

  /* A link that carries the day's board, for sending to friends. */
  function shareLink(day) {
    var rows = (loadLocal()[day] || []).slice(0, 30).map(function (e) { return e.name + '~' + e.ms + '~' + (e.hints || 0); });
    return location.origin + location.pathname + '#race=' + day + '&r=' + encodeURIComponent(rows.join('|'));
  }

  /* Opened a friend's link? Merge it in. Returns the day or null. */
  function mergeFromHash(hash) {
    var m = /race=(\d{4}-\d{2}-\d{2})&r=([^&]*)/.exec(hash || '');
    if (!m) return null;
    var rows = decodeURIComponent(m[2]).split('|').map(function (t) {
      var p = t.split('~');
      return { name: R.cleanName(p[0]), ms: +p[1] || 0, hints: +p[2] || 0, at: '' };
    }).filter(function (e) { return e.name && e.ms > 0; });
    addLocal(m[1], rows);
    return m[1];
  }

  root.LoShuBoard = { online: online, fetchDay: fetchDay, counts: counts, submit: submit, shareLink: shareLink, mergeFromHash: mergeFromHash };
})(this);
