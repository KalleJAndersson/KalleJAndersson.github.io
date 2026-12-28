/* 🛋️ Keeps the player's room up to date for the friends in their league, who visit it from the arcade's league list.
 *
 * shared/mailbox.js loads this in every game and cabin.html loads it too, so a new game needs nothing. When something in
 * the room has changed (a badge, a creature, a new sofa) the room goes to the mailbox (POST /room) as the same text as in
 * a link to a friend. The mailbox keeps it only for players who are in a league, and adds places and titles itself, so
 * those are left out here. Nothing is sent before the player has opened their room once ("mb.room").
 * Save: "mb.roomsent" = { cid, text }, what the mailbox has. */
(function (root) {
  'use strict';
  var EVERY = 45e3, FIRST = 12e3, AT_HOME = 10e3; // AT_HOME: how often at most from the room itself, where things change fast

  // The day is in every link, but a new day is no news.
  function same(text) { return text.replace(/&d=[^&]*/, ''); }
  // o: { T: shared/trophies.js, K: shelflink.js, R: room.js, book, read, keys, name, day }
  function text(o) {
    var room = o.R.clean(o.read('mb.room')), s = o.K.gather(o.T, o.read, o.keys, { name: o.name, day: o.day, book: o.book, me: null, titles: [], count: 0, held: null });
    var book = Object.assign({ vb: { badges: o.T.ARCADE.map(function (b) { return [b.id]; }) } }, o.book);
    return o.K.pack(s, book) + '&' + o.R.pack(room, (room.games || room.auto).map(function (f) { return { folder: f, place: 0 }; }), s.badges);
  }
  // Is there anything new to send? sent: "mb.roomsent"
  function news(t, sent, cid) { return !sent || sent.cid !== cid || same(String(sent.text)) !== same(t); }

  var api = { text: text, news: news };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.RoomSend = api;

  var M = root.Mailbox, doc = root.document, src = doc.currentScript && doc.currentScript.src, busy = false, stop = false, waitTo = 0, later = 0;
  function read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function check() {
    if (busy || stop || !M || !M.live() || !read('mb.room')) return;
    if (Date.now() < waitTo) { clearTimeout(later); later = setTimeout(check, waitTo - Date.now() + 50); return; }
    if (!root.Room || !root.ShelfLink) { need(); return; }
    if (!root.Trophies || !root.BadgeBook) return; // shared/awards.js is fetching them
    var keys = [], d = new Date(), two = function (n) { return (n < 10 ? '0' : '') + n; }, cid = M.cid();
    try { for (var i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i)); } catch (e) { return; }
    var t = text({ T: root.Trophies, K: root.ShelfLink, R: root.Room, book: root.BadgeBook, read: read, keys: keys, name: M.nameMe(), day: d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()) });
    if (!news(t, read('mb.roomsent'), cid)) return;
    busy = true;
    M.room(t).then(function (r) {
      busy = false; waitTo = Date.now() + (M.game ? EVERY : AT_HOME);
      if (!r.kept) { stop = true; return; } // in no league: asked again in the next game
      try { localStorage.setItem('mb.roomsent', JSON.stringify({ cid: cid, text: t })); } catch (e) { /* private mode */ }
    }, function (err) {
      busy = false; waitTo = Date.now() + (M.game ? 3 * EVERY : EVERY);
      if (err && err.status >= 400 && err.status < 500 && err.status !== 429) stop = true; // an older mailbox: not again on this page
    });
  }
  api.check = check;
  var asked = false;
  function need() {
    if (asked || !src) return;
    asked = true;
    ['shelflink.js', 'garden.js', 'loft.js', 'trophywall.js', 'presents.js', 'invites.js', 'room.js'].forEach(function (f) { var s = doc.createElement('script'); s.src = src.replace(/roomsend\.js.*$/, f); s.async = false; s.onload = check; doc.head.appendChild(s); });
  }
  if (!M || !M.game) return; // cabin.html calls check itself
  setTimeout(check, FIRST);
  setInterval(function () { if (!doc.hidden) check(); }, EVERY);
})(typeof self !== 'undefined' ? self : this);
