/* 🏆 The trophy shelf (trophies.html): what the player has won in all games, in one place.
 *
 * - Weekly cups. "mb.cupwins" = [{ week, game, title, score }], written by shared/cup.js as soon as a
 *   game (or the shelf) hears that the player won. The mailbox also counts them (me.cups), so a win
 *   that was never seen here still gets its cup, only without the name of the game.
 * - Immortal records: a first place on a game's world board. "mb.first.<folder>" = { at, score, title },
 *   written by shared/leaderboard.js. It stays when someone beats it. at is 0 when the day is not known.
 * - Badges: each game keeps its own in its save. shared/badgebook.js says which there are and where.
 * - Creatures of the week: shared/creatures.js.
 * - Arcade badges (ARCADE below) are worked out from what is saved anyway.
 *
 * Everything is saved under "mb.", so it moves along with a progress code (shared/progress.js).
 * No DOM here, so Node can test it. read(key) returns the parsed save or null, keys is a list of all keys. */
(function (root) {
  'use strict';

  var ARCADE = [
    { id: 'games5', icon: '🎮', name: 'Play 5 games', test: function (f) { return f.games >= 5; } },
    { id: 'games15', icon: '🕹️', name: 'Play 15 games', test: function (f) { return f.games >= 15; } },
    { id: 'games40', icon: '🚀', name: 'Play 40 games', test: function (f) { return f.games >= 40; } },
    { id: 'days3', icon: '🔥', name: 'A daily run 3 days in a row', test: function (f) { return f.streak >= 3; } },
    { id: 'days7', icon: '📅', name: 'A daily run 7 days in a row', test: function (f) { return f.streak >= 7; } },
    { id: 'days30', icon: '🌋', name: 'A daily run 30 days in a row', test: function (f) { return f.streak >= 30; } }
  ];

  function facts(read, keys) {
    var seen = {}, streak = 0;
    keys.forEach(function (k) {
      var m = /^mb\.(?:last|seen)\.(.+)$/.exec(k);
      if (m) seen[m[1]] = true;
      if (/^daily\./.test(k)) streak = Math.max(streak, Number((read(k) || {}).best) || 0);
    });
    return { games: Object.keys(seen).length, streak: streak };
  }

  // The ids won in one game. The save has them as a list, or as an object with the ids as keys.
  function wonIn(save, at) {
    var o = at.split('.').reduce(function (v, k) { return v && typeof v === 'object' ? v[k] : null; }, save);
    if (Array.isArray(o)) return o;
    return o && typeof o === 'object' ? Object.keys(o).filter(function (k) { return o[k]; }) : [];
  }

  // [{ folder, title, won, badges: [{ icon, name, how, won }] }], the arcade's own first,
  // then the games with most badges won.
  function badges(book, read, keys) {
    var f = facts(read, keys);
    var group = function (folder, title, list) {
      return { folder: folder, title: title, badges: list, won: list.filter(function (b) { return b.won; }).length };
    };
    var games = Object.keys(book).map(function (folder) {
      var g = book[folder], have = wonIn(read(g.save), g.at);
      return group(folder, g.title, g.badges.map(function (b) { return { icon: b[1], name: b[2], how: b[3], won: have.indexOf(b[0]) >= 0 }; }));
    }).sort(function (a, b) { return b.won - a.won || a.title.localeCompare(b.title); });
    return [group('', 'VB Arcade', ARCADE.map(function (b) { return { icon: b.icon, name: b.name, how: '', won: b.test(f) }; }))].concat(games);
  }

  // Newest first. count: how many the mailbox says; the ones not known here come last, without a game.
  function cups(read, count) {
    var list = read('mb.cupwins');
    list = (Array.isArray(list) ? list : []).slice().sort(function (a, b) { return a.week < b.week ? 1 : -1; });
    while (list.length < (count || 0)) list.push({ week: '', game: '', title: '', score: 0 });
    return list;
  }

  // Immortal records. held: folders where the player is number one right now, or null when that is not known.
  // Those come first, then the newest.
  function records(read, keys, held) {
    return keys.map(function (k) {
      var m = /^mb\.first\.(.+)$/.exec(k), r = m && read(k);
      return r ? { folder: m[1], title: r.title || m[1], score: Number(r.score) || 0, at: Number(r.at) || 0, now: !!held && held.indexOf(m[1]) >= 0 } : null;
    }).filter(Boolean).sort(function (a, b) { return b.now - a.now || b.at - a.at || a.title.localeCompare(b.title); });
  }

  // The planner ids of the games the player is first in, from the mailbox's GET /ranking. Its list has
  // names but no visitor ids, so the player's own line (me) must agree too. A newer mailbox tells the
  // places right away (me.boards). null: can't be told.
  function wins(ranking, name, cleanName) {
    var me = ranking && ranking.me;
    if (me && me.boards) return Object.keys(me.boards).filter(function (id) { return me.boards[id].place === 1; });
    if (!me || !Array.isArray(ranking.players)) return null;
    if (!me.games) return [];
    var same = ranking.players.filter(function (p) {
      return cleanName(p.name) === name && p.points === me.points && p.games === me.games && p.place === me.place;
    });
    return same.length === 1 && Array.isArray(same[0].won) ? same[0].won : null;
  }

  // First places from before the shelf was built, or taken while the game was closed (someone else's
  // score was removed): { key: record } to save. games: [{ folder, title }] that the player is first in.
  function missing(read, games) {
    var out = {};
    games.forEach(function (g) {
      if (!g.folder || read('mb.first.' + g.folder)) return;
      var sent = read('lb.sent.' + g.folder + '.finish') || read('lb.sent.' + g.folder) || {};
      out['mb.first.' + g.folder] = { at: 0, score: Number(sent.best) || 0, title: g.title };
    });
    return out;
  }

  // '2026-12-21' -> '21–27 Dec', '2026-12-28' -> '28 Dec–3 Jan'.
  function weekText(week) {
    var M = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' '), a = new Date(week + 'T12:00:00Z');
    if (isNaN(a)) return '';
    var b = new Date(a.getTime() + 6 * 864e5), end = b.getUTCDate() + ' ' + M[b.getUTCMonth()];
    return a.getUTCDate() + (a.getUTCMonth() === b.getUTCMonth() ? '' : ' ' + M[a.getUTCMonth()]) + '–' + end;
  }

  var api = { ARCADE: ARCADE, facts: facts, wonIn: wonIn, badges: badges, cups: cups, records: records, wins: wins, missing: missing, weekText: weekText };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Trophies = api;
})(this);
