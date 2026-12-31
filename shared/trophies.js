/* 🏆 The trophy shelf (trophies.html): what the player has won in all games, in one place.
 *
 * - Weekly cups. "mb.cupwins" = [{ week, game, title, score }], written by shared/cup.js as soon as a
 *   game (or the shelf) hears that the player won. The mailbox also counts them (me.cups), so a win
 *   that was never seen here still gets its cup, only without the name of the game.
 * - World records (Kalle first called them "immortal" records): a first place on a game's world board. "mb.first.<folder>" = { at, score, title },
 *   written by shared/leaderboard.js. It stays when someone beats it. at is 0 when the day is not known.
 * - Badges: each game keeps its own in its save. shared/badgebook.js says which there are and where.
 * - Creatures of the week: shared/creatures.js. Titles (best in a category right now): shared/titles.js, nothing is saved.
 * - Category badges (the planner's own categories, so a new one gets its badges by itself): bronze for
 *   playing different games of it, silver and gold for doing well in them. Doing well = in the better half
 *   on the game's world board, first there once, or a badge won in the game. "mb.well" = [folder, ...] and
 *   "mb.cats" = { category: 1-3 } keep what was reached, also when others get better or games are added.
 * - Arcade badges (ARCADE below) are worked out from the saves and from what shared/arcadestats.js counts ("mb.stats").
 *   "mb.arcade" = [id, ...] keeps the ones that were won. "mb.hall" = 1: has opened an own arcade, which the mailbox tells the shelf.
 *
 * Everything is saved under "mb.", so it moves along with a progress code (shared/progress.js).
 * No DOM here, so Node can test it. read(key) returns the parsed save or null, keys is a list of all keys. */
(function (root) {
  'use strict';

  // The arcade's own badges. n(f): how far the player is (facts() below), goal: how far to go. unit is only for the text.
  var ARCADE = [
    ['min30', '⏱️', 'Play for 30 minutes', function (f) { return f.mins; }, 30, 'minutes'],
    ['hours5', '⌛', 'Play for 5 hours', function (f) { return f.mins / 60; }, 5, 'hours'],
    ['hours24', '🕰️', 'Play for 24 hours in all', function (f) { return f.mins / 60; }, 24, 'hours'],
    ['hourday', '☕', 'Play for 1 hour in one day', function (f) { return f.dayMins; }, 60, 'minutes'],
    ['games5', '🎮', 'Play 5 games', function (f) { return f.games; }, 5],
    ['games15', '🕹️', 'Play 15 games', function (f) { return f.games; }, 15],
    ['games40', '🚀', 'Play 40 games', function (f) { return f.games; }, 40],
    ['kinds', '🌈', 'Play a game in every category', function (f) { return f.tried; }, function (f) { return f.kinds; }],
    ['day3', '🎲', 'Play 3 different games in one day', function (f) { return f.dayGames; }, 3],
    ['day10', '🎪', 'Play 10 different games in one day', function (f) { return f.dayGames; }, 10],
    ['day20', '🌪️', 'Play 20 different games in one day', function (f) { return f.dayGames; }, 20],
    ['beat3', '💪', 'Beat your own best score in 3 games in one day', function (f) { return f.dayBeat; }, 3],
    ['beat7', '☄️', 'Beat your own best score in 7 games in one day', function (f) { return f.dayBeat; }, 7],
    ['daily3', '🎯', 'Finish 3 daily challenges in one day', function (f) { return f.dayDaily; }, 3],
    ['daily6', '🌟', 'Finish 6 daily challenges in one day', function (f) { return f.dayDaily; }, 6],
    ['days3', '🔥', 'A daily run 3 days in a row', function (f) { return f.streak; }, 3],
    ['days7', '📅', 'A daily run 7 days in a row', function (f) { return f.streak; }, 7],
    ['days30', '🌋', 'A daily run 30 days in a row', function (f) { return f.streak; }, 30],
    ['first1', '👑', 'Be number one in the world in a game', function (f) { return f.firsts; }, 1],
    ['first5', '🌍', 'Be number one in the world in 5 games', function (f) { return f.firsts; }, 5],
    ['firstday', '🦸', 'Become number one in the world in 2 games in one day', function (f) { return f.dayFirsts; }, 2],
    ['cup1', '🏆', 'Win a weekly cup', function (f) { return f.cups; }, 1],
    ['pet1', '🐣', 'Win a creature of the week', function (f) { return f.pets; }, 1],
    ['pet5', '🐾', 'Win 5 creatures of the week', function (f) { return f.pets; }, 5],
    ['visit7', '🏡', 'Play on 7 different days', function (f) { return f.days; }, 7],
    ['visit30', '🗓️', 'Play on 30 different days', function (f) { return f.days; }, 30],
    ['fav7', '❤️', 'Play the same game on 7 different days', function (f) { return f.fav; }, 7],
    ['back', '🪃', 'Come back to a game after a week', function (f) { return f.back; }, 1],
    ['early', '🐓', 'Play before 7 in the morning', function (f) { return f.early; }, 1],
    ['xmas', '🎄', 'Play on Christmas Eve or Christmas Day', function (f) { return f.xmas; }, 1],
    ['hall', '🏟️', 'Open your own arcade', function (f) { return f.hall; }, 1],
    // King of the Hill (Kalle, 26 Dec 2026), counted in "mb.hill" by shared/hill.js. They can be won against the computer too.
    ['hillplay', '⛰️', 'Play a game of King of the Hill', function (f) { return f.hill.games; }, 1],
    ['hillpod', '🥉', 'Stand on the podium in King of the Hill', function (f) { return f.hillPods; }, 1],
    ['hillwin', '🥇', 'Become King of the Hill', function (f) { return f.hill.first; }, 1],
    ['hillwin5', '🏰', 'Become King of the Hill 5 times', function (f) { return f.hill.first; }, 5],
    ['hillwin25', '🐲', 'Become King of the Hill 25 times', function (f) { return f.hill.first; }, 25],
    ['hillten', '🗻', 'Become King of the Hill with 10 players', function (f) { return f.hill.ten; }, 1],
    ['hillhard', '🤖', 'Become King of the Hill against 3 hard computer players', function (f) { return f.hill.hard; }, 1],
    ['hillclose', '😅', 'Be the last one to stay in 10 rounds of King of the Hill', function (f) { return f.hill.close; }, 10],
    ['hillreal', '🤝', 'Stand on the podium in King of the Hill with 4 real players', function (f) { return f.hill.real; }, 1]
  ].map(function (b) { return { id: b[0], icon: b[1], name: b[2], n: b[3], goal: b[4], unit: b[5] || '' }; });

  // more: { cups: weekly cups won, tried: categories played, kinds: of how many }, what the saves here do not tell.
  function facts(read, keys, more) {
    var seen = {}, streak = 0, firsts = 0, firstDays = {}, s = read('mb.stats') || {}, top = s.top || {}, fav = s.fav || {}, pets = read('mb.pets');
    var hill = Object.assign({ games: 0, first: 0, second: 0, third: 0, ten: 0, hard: 0, close: 0, real: 0 }, read('mb.hill'));
    keys.forEach(function (k) {
      var m = /^mb\.(?:last|seen)\.(.+)$/.exec(k), at;
      if (m) seen[m[1]] = true;
      if (/^daily\./.test(k)) streak = Math.max(streak, Number((read(k) || {}).best) || 0);
      if (/^mb\.first\./.test(k)) {
        firsts++;
        at = Number((read(k) || {}).at) || 0; // 0: not known
        if (at) { at = new Date(at).toDateString(); firstDays[at] = (firstDays[at] || 0) + 1; }
      }
    });
    return Object.assign({ cups: 0, tried: 0, kinds: 0 }, more, {
      games: Object.keys(seen).length, streak: streak, firsts: firsts, pets: Array.isArray(pets) ? pets.length : 0, battles: (read('mb.battlewins') || []).length,
      dayFirsts: Object.keys(firstDays).reduce(function (n, d) { return Math.max(n, firstDays[d]); }, 0),
      mins: Math.floor((s.secs || 0) / 60), dayMins: Math.floor((top.secs || 0) / 60), dayGames: top.games || 0, dayBeat: top.beat || 0, dayDaily: top.daily || 0,
      days: s.days || 0, fav: Object.keys(fav).reduce(function (n, g) { return Math.max(n, fav[g]); }, 0),
      back: s.back ? 1 : 0, early: s.early ? 1 : 0, xmas: s.xmas ? 1 : 0, hall: read('mb.hall') ? 1 : 0,
      hill: hill, hillPods: hill.first + hill.second + hill.third
    });
  }
  // The arcade's badges as [{ id, icon, name, how, won }]. "mb.arcade" = [id, ...] are the ones won before: they stay,
  // also when a new category comes or a cup is not known here.
  function arcade(read, keys, more) {
    var f = facts(read, keys, more), kept = read('mb.arcade');
    kept = Array.isArray(kept) ? kept : [];
    return ARCADE.map(function (b) {
      var goal = typeof b.goal === 'function' ? b.goal(f) : b.goal, n = b.n(f), won = kept.indexOf(b.id) >= 0 || (goal > 0 && n >= goal);
      return { id: b.id, icon: b.icon, name: b.name, how: won || goal < 2 ? '' : Math.floor(n) + ' / ' + goal + (b.unit ? ' ' + b.unit : ''), won: won };
    });
  }
  // How many categories the player has played a game in. games: the arcade's list.
  function tried(games, folderOf, keys) {
    var all = {}, have = {};
    (games || []).forEach(function (g) {
      var f = folderOf(g);
      if (f) (g.categories || []).forEach(function (c) {
        if (NOT_A_KIND.indexOf(c) >= 0) return;
        all[c] = 1;
        if (keys.indexOf('mb.last.' + f) >= 0 || keys.indexOf('mb.seen.' + f) >= 0) have[c] = 1;
      });
    });
    return { tried: Object.keys(have).length, kinds: Object.keys(all).length };
  }

  // The ids won in one game. The save has them as a list, or as an object with the ids as keys.
  function wonIn(save, at) {
    var o = at.split('.').reduce(function (v, k) { return v && typeof v === 'object' ? v[k] : null; }, save);
    if (Array.isArray(o)) return o;
    return o && typeof o === 'object' ? Object.keys(o).filter(function (k) { return o[k]; }) : [];
  }

  // [{ folder, title, won, badges: [{ icon, name, how, won }] }], the arcade's own first,
  // then the games with most badges won. A game that is hidden (secret: the name of a save, see shared/tools/badgebook.js) is only
  // there for a player who has that save, so not on a shelf or in a cabin seen through a link either.
  function badges(book, read, keys, more) {
    var group = function (folder, title, list) {
      return { folder: folder, title: title, badges: list, won: list.filter(function (b) { return b.won; }).length };
    };
    var games = Object.keys(book).filter(function (f) { return !book[f].secret || !!read(book[f].secret); }).map(function (folder) {
      var g = book[folder], have = wonIn(read(g.save), g.at);
      return group(folder, g.title, g.badges.map(function (b) { return { id: b[0], icon: b[1], name: b[2], how: b[3], won: have.indexOf(b[0]) >= 0 }; }));
    }).sort(function (a, b) { return b.won - a.won || a.title.localeCompare(b.title); });
    return [group('', 'Granny’s Arcade', arcade(read, keys, more))].concat(games);
  }

  // Everything won that gives points in the Hall of Fame, as the mailbox writes it: '<game folder>:<badge>', 'vb:<badge>'
  // (the arcade's own), 'cat:<category>:<1-3>' (bronze, silver, gold), 'pet:<Monday>'.
  function awards(book, read, keys) {
    var out = [], cats = read('mb.cats') || {}, pets = read('mb.pets');
    badges(book, read, keys).forEach(function (g) {
      g.badges.forEach(function (b) { if (b.won) out.push((g.folder || 'vb') + ':' + b.id); });
    });
    Object.keys(cats).forEach(function (c) { for (var i = 1; i <= Math.min(3, cats[c]); i++) out.push('cat:' + c + ':' + i); });
    (Array.isArray(pets) ? pets : []).forEach(function (w) { out.push('pet:' + w); });
    return out;
  }

  // What a place on a world board gives: the last 1, the first as many as there are players, up to 20, and 5 more for each time the
  // number doubles after that (Kalle, 27 Dec 2026). Same rule as boardPoints in the arcade's js/store.js.
  function boardPoints(place, of) {
    if (of < 2) return 1;
    var first = of <= 20 ? of : 20 + 5 * Math.log(of / 20) / Math.LN2;
    return Math.round(1 + (first - 1) * (of - place) / (of - 1));
  }

  // Every game of the arcade for the player: [{ title, url, folder, played, points, place, of }], most points first, then as in
  // the arcade's list. boards: { folder: { place, of } }. The points add up to "Games" in the Hall of Fame.
  function games(list, folderOf, boards, keys) {
    return (list || []).map(function (g, i) {
      var f = folderOf(g), b = (f && boards[f]) || null;
      return { title: g.title, url: g.url, folder: f, place: b ? b.place : 0, of: b ? b.of : 0, points: b ? boardPoints(b.place, b.of) : 0, i: i,
        id: g.id, played: !!b || (!!f && (keys.indexOf('mb.last.' + f) >= 0 || keys.indexOf('mb.seen.' + f) >= 0)) };
    }).sort(function (a, b) { return b.points - a.points || a.i - b.i; });
  }

  // The folders the player has done well in. have: the ones from before, boards: { folder: { place, of } },
  // groups: from badges() above.
  function well(have, boards, keys, groups) {
    var out = {};
    (Array.isArray(have) ? have : []).forEach(function (f) { out[f] = 1; });
    Object.keys(boards || {}).forEach(function (f) { var b = boards[f]; if (b.place === 1 || b.place * 2 <= b.of + 1) out[f] = 1; });
    keys.forEach(function (k) { var m = /^mb\.first\.(.+)$/.exec(k); if (m) out[m[1]] = 1; });
    groups.forEach(function (g) { if (g.folder && g.won) out[g.folder] = 1; });
    return Object.keys(out).sort();
  }

  // o: { games, order: the arcade's list and its categories, folderOf(game), can(folder): it has a board or badges,
  //      well: from above, read, keys }.
  // Bronze: play a quarter of the games that work on a phone. Silver: do well in a quarter, gold: in half.
  // Never counted from more than MOST games. Returns [{ name, level: 0-3, goals: [n, n, n], now: [n, n, n] }].
  var MOST = 15, NOT_A_KIND = ['Best on desktop', 'Party']; // where to play is no kind of game, and Party has no prizes (Kalle, 25 Dec 2026)
  function categories(o) {
    var seen = {}, by = {}, kept = o.read('mb.cats') || {}, order = o.order || [];
    o.keys.forEach(function (k) { var m = /^mb\.(?:last|seen)\.(.+)$/.exec(k); if (m) seen[m[1]] = true; });
    (o.games || []).forEach(function (g) {
      var f = o.folderOf(g);
      if (!f) return; // a page of its own (party.html) does not tell when it is played
      (g.categories || []).forEach(function (c) {
        if (NOT_A_KIND.indexOf(c) >= 0) return;
        var x = by[c] = by[c] || { all: {}, can: {}, played: {}, well: {} };
        if (g.mobile !== 'no') { x.all[f] = 1; if (o.can(f)) x.can[f] = 1; }
        if (seen[f] || o.well.indexOf(f) >= 0) x.played[f] = 1;
        if (o.well.indexOf(f) >= 0) x.well[f] = 1;
      });
    });
    var size = function (x) { return Object.keys(x).length; };
    // Fewer than three games can't give three different medals.
    return Object.keys(by).filter(function (c) { return size(by[c].can) >= 3; }).map(function (c) {
      var x = by[c], all = Math.min(MOST, size(x.all)), can = Math.min(MOST, size(x.can)), level = 0;
      var goals = [Math.ceil(all / 4), Math.ceil(can / 4), Math.ceil(can / 2)], now = [size(x.played), size(x.well), size(x.well)];
      while (level < 3 && now[level] >= goals[level]) level++;
      return { name: c, level: Math.max(Number(kept[c]) || 0, level), goals: goals, now: now };
    }).sort(function (a, b) { return (order.indexOf(a.name) + 1 || 1e3) - (order.indexOf(b.name) + 1 || 1e3); });
  }

  // Newest first. count: how many the mailbox says; the ones not known here come last, without a game.
  function cups(read, count) {
    var list = read('mb.cupwins');
    list = (Array.isArray(list) ? list : []).slice().sort(function (a, b) { return a.week < b.week ? 1 : -1; });
    while (list.length < (count || 0)) list.push({ week: '', game: '', title: '', score: 0 });
    return list;
  }

  // World records. held: folders where the player is number one right now, or null when that is not known.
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

  var api = { ARCADE: ARCADE, facts: facts, tried: tried, boardPoints: boardPoints, games: games, wonIn: wonIn, badges: badges, awards: awards, well: well, categories: categories, cups: cups, records: records, wins: wins, missing: missing, weekText: weekText };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Trophies = api;
})(this);
