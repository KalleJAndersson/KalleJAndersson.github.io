/* 🏅 Hall of Fame points for badges, medals and creatures (values chosen by Kalle, 25 Dec 2026): 1 for a badge, a bronze
 * medal or a creature, 2 for silver, 3 for gold. The first three of a weekly cup get 10, 5 and 3 (26 Dec); the
 * mailbox counts those by itself.
 *
 * Trophies.awards() (shared/trophies.js) lists what is won in all games, also in this one a moment ago. What the mailbox has
 * not heard about is sent (POST /awards). It keeps one list per player and never gives points twice, also not from another
 * phone. Loaded by shared/mailbox.js in every game and by trophies.html, so a new game needs nothing.
 *
 * What was won before this was built gives points too, but does not count as collected today: it is noted as `old` the first
 * time this runs, before anything is played. An older mailbox refuses, and then it is all sent later.
 * Save: "mb.awarded" = { sent: [id, ...], old: [id, ...] } */
(function (root) {
  'use strict';
  var MOST = 80; // in one go

  // What to send next: { ids, old } or null. have: everything won, s: "mb.awarded".
  function next(have, s) {
    var left = have.filter(function (id) { return s.sent.indexOf(id) < 0; }), old = left.filter(function (id) { return s.old.indexOf(id) >= 0; });
    var ids = (old.length ? old : left).slice(0, MOST);
    return ids.length ? { ids: ids, old: old.length > 0 } : null;
  }
  // Two tabs may have saved in between, so what is there is kept.
  function mark(s, ids) { return { sent: s.sent.concat(ids.filter(function (id) { return s.sent.indexOf(id) < 0; })), old: s.old.filter(function (id) { return ids.indexOf(id) < 0; }) }; }

  var api = { next: next, mark: mark };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.Awards = api;

  var M = root.Mailbox, doc = root.document, KEY = 'mb.awarded', src = doc.currentScript && doc.currentScript.src;
  if (!M) return;
  function read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function write(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* private mode */ } }
  function saved() { var s = read(KEY); return s && Array.isArray(s.sent) && Array.isArray(s.old) ? s : null; }
  function won() {
    var keys = [];
    try { for (var i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i)); } catch (e) { /* private mode */ }
    return root.Trophies.awards(root.BadgeBook, read, keys);
  }

  var busy = false, waitTo = 0, stop = false;
  // then(me): the player's points after something was sent.
  function sync(then) {
    if (busy || stop || !root.Trophies || !root.BadgeBook || Date.now() < waitTo) return;
    var have = won(), s = saved();
    if (!s) write(s = { sent: [], old: have });
    var n = next(have, s);
    if (!n || !M.live()) return;
    busy = true;
    M.awards(n.ids, n.old).then(function (r) {
      busy = false;
      write(mark(saved() || s, n.ids));
      if (r.points > 0 && !n.old) M.showPoint(r.points, '🏅');
      if (then) then(r.me);
      sync(then);
    }, function (err) {
      busy = false;
      if (err && err.status >= 400 && err.status < 500 && err.status !== 429) stop = true; // an older mailbox: not again on this page
      waitTo = Date.now() + 60e3;
    });
  }
  api.sync = sync;

  if (!M.game) return; // the shelf calls sync itself
  // The list of badges, and then a look now and then while someone plays.
  function add(file, then) {
    var s = doc.createElement('script');
    s.src = src.replace(/awards\.js.*$/, file); s.async = true; s.onload = then;
    doc.head.appendChild(s);
  }
  function ready() { if (root.Trophies && root.BadgeBook) { sync(); setInterval(function () { if (!doc.hidden) sync(); }, 5000); } }
  if (src) { add('badgebook.js', ready); add('trophies.js', ready); }
})(typeof self !== 'undefined' ? self : this);
