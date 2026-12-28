/* 🔗 A link that shows your trophy shelf to someone else (Kalle, 25 Dec 2026).
 *
 * Everything on the shelf is in the link itself, as it was when it was sent: trophies.html#shelf=1&n=<name>&...
 * Nothing is saved anywhere, and whoever opens it keeps their own trophies: trophies.html then reads from store()
 * below in place of the browser's saves, and writes nothing.
 *
 *   s = { name, day: '2026-12-25', points: { total, place, games, challenges, badges, cups, most: the highest total ever, left out when not known } or null,
 *         cups: [{ week, game, score }], titles: [{ category, points }], records: [{ folder, score, at, now }],
 *         pets: ['2026-12-21'], cats: { category: 1-3 }, badges: { folder ('vb' = the arcade): [id, ...] } }
 *   pack(s, book) gives the part after #, unpack(text, book) gives s back or null. Anyone can write such a link by
 *   hand, so unpack only lets through what can be on a shelf.
 *   book: { folder: { save, at, badges: [[id, ...], ...] } }, shared/badgebook.js, with the arcade's own under 'vb'.
 *   A game's badges are sent as one number, a bit for each in the order of the book: add new badges last.
 * The link to a player's room (cabin.html) is the same with the room's own part after it (shared/room.js).
 * No DOM here, so Node can test it. */
(function (root) {
  'use strict';
  var FOLDER = /^[A-Za-z0-9_-]{1,60}$/, DAY = /^\d{4}-\d\d-\d\d$/;

  function esc(t) { return encodeURIComponent(t).replace(/[.~!'()*]/g, function (c) { return '%' + c.charCodeAt(0).toString(16).toUpperCase(); }); }
  function un(t) { try { return decodeURIComponent(t); } catch (e) { return ''; } }
  function num(v) { v = Math.floor(Number(v)); return v > 0 && v < 1e300 ? v : 0; }
  function n36(v) { return num(v).toString(36); }
  function from36(t) { return /^[0-9a-z]{1,200}$/.test(t || '') ? num(parseInt(t, 36)) : 0; }
  function monday(w) { return DAY.test(w) && !isNaN(Date.parse(w)) && new Date(w + 'T12:00:00Z').getUTCDay() === 1; }

  function pack(s, book) {
    var out = ['shelf=1', 'n=' + esc(s.name || ''), 'd=' + s.day], p = s.points;
    var list = function (key, rows) { if (rows.length) out.push(key + '=' + rows.map(function (r) { return r.join('.'); }).join('~')); };
    if (p) list('p', [[p.total, p.place, p.games, p.challenges, p.badges, p.cups].map(num)]);
    if (p && p.most) out.push('h=' + num(p.most));
    list('c', s.cups.map(function (c) { return [c.week, c.game, n36(c.score)]; }));
    list('t', s.titles.map(function (t) { return [esc(t.category), num(t.points)]; }));
    list('r', s.records.map(function (r) { return [r.folder, n36(r.score), n36(r.at / 864e5), r.now ? 1 : 0]; }));
    list('w', s.pets.map(function (w) { return [w]; }));
    list('k', Object.keys(s.cats).map(function (c) { return [esc(c), num(s.cats[c])]; }));
    list('b', Object.keys(s.badges).filter(function (f) { return book[f] && s.badges[f].length; }).map(function (f) {
      return [f, n36(book[f].badges.reduce(function (n, b, i) { return n + (s.badges[f].indexOf(b[0]) >= 0 ? Math.pow(2, i) : 0); }, 0))];
    }));
    return out.join('&');
  }

  function unpack(text, book) {
    var q = {};
    String(text || '').replace(/^.*#/, '').split('&').forEach(function (part) { var i = part.indexOf('='); if (i > 0) q[part.slice(0, i)] = part.slice(i + 1); });
    if (q.shelf !== '1' || !DAY.test(q.d || '') || isNaN(Date.parse(q.d))) return null;
    var rows = function (key) { return (q[key] || '').split('~').filter(Boolean).slice(0, 500).map(function (r) { return r.split('.'); }); };
    var p = (rows('p')[0] || []).map(num), s = { name: un(q.n || '').slice(0, 24), day: q.d, points: p.length === 6 ? { total: p[0], place: p[1], games: p[2], challenges: p[3], badges: p[4], cups: p[5] } : null, cats: {}, badges: {} };
    if (s.points && num(q.h)) s.points.most = num(q.h);
    s.cups = rows('c').filter(function (r) { return (!r[0] || monday(r[0])) && (!r[1] || FOLDER.test(r[1])); }).map(function (r) { return { week: r[0], game: r[1] || '', score: from36(r[2]) }; });
    s.titles = rows('t').map(function (r) { return { category: un(r[0]).slice(0, 40), points: num(r[1]) }; }).filter(function (t) { return t.category; });
    s.records = rows('r').filter(function (r) { return FOLDER.test(r[0]); }).map(function (r) { return { folder: r[0], score: from36(r[1]), at: from36(r[2]) * 864e5, now: r[3] === '1' }; });
    s.pets = rows('w').map(function (r) { return r[0]; }).filter(function (w, i, a) { return monday(w) && a.indexOf(w) === i; });
    rows('k').forEach(function (r) { var c = un(r[0]).slice(0, 40), n = Math.min(3, num(r[1])); if (c && n && c !== '__proto__') s.cats[c] = n; });
    rows('b').forEach(function (r) {
      var g = Object.prototype.hasOwnProperty.call(book, r[0]) && book[r[0]], mask = from36(r[1]);
      if (g) s.badges[r[0]] = g.badges.filter(function (b, i) { return Math.floor(mask / Math.pow(2, i)) % 2 === 1; }).map(function (b) { return b[0]; });
    });
    return s;
  }

  // What to pack, from the player's own saves. T: shared/trophies.js, o: { name, day, book: shared/badgebook.js,
  // me: the player's points from the mailbox or null, titles: from the mailbox, count: weekly cups won, held: folders first in now }
  function gather(T, read, keys, o) {
    var e = o.me && o.me.earned, badges = {};
    T.badges(o.book, read, keys, {}).forEach(function (g) { if (g.won) badges[g.folder || 'vb'] = g.badges.filter(function (b) { return b.won; }).map(function (b) { return b.id; }); });
    return {
      name: o.name, day: o.day, points: e ? Object.assign({ total: o.me.points, place: o.me.place, games: e.games, challenges: e.challenges, badges: e.badges, cups: e.cups }, o.me.most ? { most: o.me.most } : {}) : null,
      cups: T.cups(read, o.count), records: T.records(read, keys, o.held), titles: o.titles.filter(function (t) { return t.mine; }),
      pets: (read('mb.pets') || []).slice().sort(), cats: read('mb.cats') || {}, badges: badges
    };
  }

  // The same as the saves the shelf reads in a browser: { key: value }. title(folder): the game's name.
  function store(s, book, title) {
    var out = { 'mb.pets': s.pets, 'mb.cats': s.cats, 'mb.arcade': s.badges.vb || [], 'mb.cupwins': s.cups.map(function (c) { return { week: c.week, game: c.game, score: c.score, title: c.game ? title(c.game) : '' }; }) };
    s.records.forEach(function (r) { out['mb.first.' + r.folder] = { at: r.at, score: r.score, title: title(r.folder) }; });
    Object.keys(s.badges).forEach(function (f) {
      if (f === 'vb') return;
      var path = book[f].at.split('.'), o = out[book[f].save] = out[book[f].save] || {};
      path.slice(0, -1).forEach(function (k) { o = o[k] = o[k] || {}; });
      o[path[path.length - 1]] = s.badges[f];
    });
    return out;
  }

  var api = { pack: pack, unpack: unpack, gather: gather, store: store };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ShelfLink = api;
})(this);
