// Pure data logic for the planner. No DOM and no network, so Node can test it.
// Every change is an "op": a function that takes the latest data and returns
// new data. The app always applies ops to the freshest copy from GitHub before
// saving, so two friends editing at once don't overwrite each other.
(function (root) {
  'use strict';

  var SCHEMA_VERSION = 1;

  function empty() {
    return { version: SCHEMA_VERSION, categories: [], statuses: [], priorities: [], ranking: [], games: [] };
  }

  function clone(x) { return JSON.parse(JSON.stringify(x)); }

  function normalize(data) {
    var d = data && typeof data === 'object' ? clone(data) : empty();
    d.version = d.version || SCHEMA_VERSION;
    d.categories = Array.isArray(d.categories) ? d.categories : [];
    d.statuses = Array.isArray(d.statuses) ? d.statuses : [];
    d.priorities = Array.isArray(d.priorities) ? d.priorities : [];
    d.games = Array.isArray(d.games) ? d.games : [];
    // Games taken off the site: kept for members with why, so we learn from them (20 Dec 2026).
    d.removedGames = Array.isArray(d.removedGames) ? d.removedGames : [];
    // Games that players have to find themselves: only members see them here (27 Dec 2026).
    d.secretGames = Array.isArray(d.secretGames) ? d.secretGames : [];
    // Lists of games, for the rows on the page and the games' More games sheet: [{ id, label, icon, games: [ids] or category }].
    d.shelves = (Array.isArray(d.shelves) ? d.shelves : []).filter(function (s) { return s && s.id && (Array.isArray(s.games) || s.category); });
    d.games.forEach(function (g) {
      g.categories = Array.isArray(g.categories) ? g.categories : [];
      g.ratings = g.ratings && typeof g.ratings === 'object' ? g.ratings : {};
      g.comments = Array.isArray(g.comments) ? g.comments : [];
      g.comments.forEach(function (c) { c.status = cleanCommentStatus(c.status); });
      g.description = g.description || '';
      g.url = g.url || '';
      g.priority = g.priority || '';
      g.releaseDate = cleanDate(g.releaseDate);
      g.mobile = cleanMobile(g.mobile);
    });
    // The shared ranking lists every game id exactly once, best first.
    var ids = d.games.map(function (g) { return g.id; });
    var seen = {};
    d.ranking = (Array.isArray(d.ranking) ? d.ranking : []).filter(function (id) {
      if (seen[id] || ids.indexOf(id) === -1) return false;
      seen[id] = true;
      return true;
    });
    ids.forEach(function (id) { if (!seen[id]) d.ranking.push(id); });
    return d;
  }

  function slug(text) {
    return String(text).toLowerCase()
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'game';
  }

  function uniqueId(base, taken) {
    var id = base, n = 2;
    while (taken.indexOf(id) !== -1) { id = base + '-' + n; n++; }
    return id;
  }

  function findGame(d, id) {
    for (var i = 0; i < d.games.length; i++) if (d.games[i].id === id) return d.games[i];
    return null;
  }

  function cleanText(s, max) {
    return String(s == null ? '' : s).trim().slice(0, max || 2000);
  }

  // A release date is a plain calendar day, "YYYY-MM-DD", or '' when unknown.
  function cleanDate(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s == null ? '' : s).trim());
    if (!m) return '';
    var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3] ? m[0] : '';
  }

  // Every comment has a status: 'todo' (not implemented yet), 'done'
  // (implemented) or 'note' (nothing to implement, e.g. "here is what I changed").
  // Old comments without one count as 'todo'.
  var COMMENT_STATUSES = ['todo', 'done', 'note'];
  function cleanCommentStatus(s) { return COMMENT_STATUSES.indexOf(s) === -1 ? 'todo' : s; }

  function commentCounts(game) {
    var n = { todo: 0, done: 0, note: 0 };
    (game.comments || []).forEach(function (c) { n[cleanCommentStatus(c.status)]++; });
    return n;
  }
  function openComments(game) { return commentCounts(game).todo; }

  // Whether a game plays well on a phone: 'yes', 'no', or '' when nobody has checked.
  function cleanMobile(v) {
    if (v === true || v === 'yes') return 'yes';
    if (v === false || v === 'no') return 'no';
    return '';
  }

  // ---- Stats -------------------------------------------------------------

  function average(game) {
    var keys = Object.keys(game.ratings || {});
    if (!keys.length) return null;
    var sum = 0;
    keys.forEach(function (k) { sum += game.ratings[k].score; });
    return sum / keys.length;
  }

  // 1-based place in the shared ranking.
  function rankOf(d, id) { return d.ranking.indexOf(id) + 1; }

  function ratingCount(game) { return Object.keys(game.ratings || {}).length; }

  // ---- Guest posts ---------------------------------------------------------
  // Visitors without a token rate and comment through the guest mailbox
  // (worker/guest-mailbox.js), which stores them apart from the team's own:
  //   game.guestRatings  { <visitor id>: { name, score, at, hidden? } }
  //   game.guestComments [ { id, cid, name, text, at, hidden? } ]
  // They are in the mailbox's database (data/posts.json is a copy), and withPosts puts them in the games here.
  // Guest ratings never count in the team's average. Members can hide a post.

  function guestRatings(game, withHidden) {
    var r = game.guestRatings && typeof game.guestRatings === 'object' ? game.guestRatings : {};
    return Object.keys(r).map(function (cid) { return Object.assign({ cid: cid }, r[cid]); })
      .filter(function (x) { return withHidden || !x.hidden; });
  }

  function guestComments(game, withHidden) {
    return (Array.isArray(game.guestComments) ? game.guestComments : [])
      .filter(function (c) { return withHidden || !c.hidden; });
  }

  // Average of the visible guest ratings, or null.
  function guestAverage(game) {
    var list = guestRatings(game);
    if (!list.length) return null;
    return list.reduce(function (a, r) { return a + r.score; }, 0) / list.length;
  }

  function setHidden(x, hidden, who, now) {
    if (hidden) { x.hidden = true; x.hiddenBy = who; x.hiddenAt = now; }
    else { delete x.hidden; delete x.hiddenBy; delete x.hiddenAt; }
  }

  // Puts the guest posts in their games. posts: { games: { <id>: { ratings, comments } } }, as the mailbox has them, or null when
  // they have not arrived.
  function withPosts(d, posts) {
    var all = posts && posts.games;
    if (!all) return d;
    d.games.forEach(function (g) {
      var p = Object.prototype.hasOwnProperty.call(all, g.id) ? all[g.id] : {};
      g.guestRatings = p.ratings || {};
      g.guestComments = p.comments || [];
    });
    return d;
  }

  // kind: 'comment' (key = comment id) or 'rating' (key = visitor id).
  // It is saved with the guest posts (applyPosts), not in the planner.
  function hideGuestPost(id, kind, key, hidden, who, now) {
    var pick = function (ratings, comments) {
      var x = kind === 'rating' ? (ratings || {})[key] : (comments || []).filter(function (c) { return c.id === key; })[0];
      if (!x) throw new Error('That guest post is gone.');
      setHidden(x, hidden, who, now);
    };
    var change = op((hidden ? 'Hide' : 'Show') + ' guest ' + kind + ' on ' + id + ' (' + who + ')', function (d) {
      var g = findGame(d, id);
      if (!g) throw new Error('That game was removed by someone else.');
      pick(g.guestRatings, g.guestComments);
    });
    change.applyPosts = function (data) {
      var posts = JSON.parse(JSON.stringify(data || { games: {} })), g = (posts.games || {})[id] || {};
      pick(g.ratings, g.comments);
      return posts;
    };
    return change;
  }

  // ---- Ops ---------------------------------------------------------------
  // Each op builder returns { message, apply(data) -> data }.
  // apply throws an Error with a friendly message when the op can't be done.

  function op(message, fn) {
    return {
      message: message,
      apply: function (data) { var d = normalize(data); fn(d); return normalize(d); }
    };
  }

  function addGame(fields, who, now) {
    var title = cleanText(fields.title, 120);
    return op('Add game "' + title + '"', function (d) {
      if (!title) throw new Error('A game needs a title.');
      var id = uniqueId(slug(title), d.games.map(function (g) { return g.id; }));
      d.games.push({
        id: id,
        title: title,
        url: cleanText(fields.url, 500),
        releaseDate: 'releaseDate' in fields ? cleanDate(fields.releaseDate) : String(now || '').slice(0, 10),
        description: cleanText(fields.description, 2000),
        status: cleanText(fields.status, 60) || (d.statuses[0] || ''),
        priority: cleanText(fields.priority, 60),
        mobile: cleanMobile(fields.mobile),
        categories: (fields.categories || []).filter(function (c) { return d.categories.indexOf(c) !== -1; }),
        ratings: {},
        comments: [],
        addedBy: who,
        addedAt: now
      });
    });
  }

  function editGame(id, fields) {
    return op('Edit game ' + id, function (d) {
      var g = findGame(d, id);
      if (!g) throw new Error('That game was removed by someone else.');
      if ('title' in fields) {
        var t = cleanText(fields.title, 120);
        if (!t) throw new Error('A game needs a title.');
        g.title = t;
      }
      if ('url' in fields) g.url = cleanText(fields.url, 500);
      if ('thumbnail' in fields) {
        g.thumbnail = cleanText(fields.thumbnail, 500);
        if (!g.thumbnail) delete g.thumbnail;
      }
      if ('description' in fields) g.description = cleanText(fields.description, 2000);
      if ('releaseDate' in fields) g.releaseDate = cleanDate(fields.releaseDate);
      if ('status' in fields) g.status = cleanText(fields.status, 60);
      if ('priority' in fields) g.priority = cleanText(fields.priority, 60);
      if ('mobile' in fields) g.mobile = cleanMobile(fields.mobile);
    });
  }

  // Moves a game in the shared ranking so it sits just before beforeId
  // (or last when beforeId is null). Using a neighbour instead of a number
  // keeps the move sensible even if someone else reordered meanwhile.
  function moveGame(id, beforeId) {
    return op('Rank ' + id + (beforeId ? ' above ' + beforeId : ' last'), function (d) {
      if (!findGame(d, id)) throw new Error('That game was removed by someone else.');
      if (id === beforeId) return;
      d.ranking = d.ranking.filter(function (x) { return x !== id; });
      var i = beforeId ? d.ranking.indexOf(beforeId) : -1;
      if (i === -1) d.ranking.push(id); else d.ranking.splice(i, 0, id);
    });
  }

  // Moves a game to a 1-based place in the ranking.
  function moveTo(id, place) {
    return op('Rank ' + id + ' #' + place, function (d) {
      if (!findGame(d, id)) throw new Error('That game was removed by someone else.');
      var p = Math.max(1, Math.min(d.ranking.length, Math.round(Number(place)) || 1));
      d.ranking = d.ranking.filter(function (x) { return x !== id; });
      d.ranking.splice(p - 1, 0, id);
    });
  }

  // With a reason the game moves to removedGames (members see it greyed out, with why),
  // so later games can learn from it. Without one it is simply deleted.
  function removeGame(id, reason, now) {
    return op('Remove game ' + id, function (d) {
      var g = findGame(d, id);
      d.games = d.games.filter(function (x) { return x.id !== id; });
      if (g && reason) {
        var keep = {};
        ['id', 'title', 'url', 'categories', 'mobile', 'releaseDate', 'description', 'ratings', 'comments'].forEach(function (k) { if (g[k] !== undefined) keep[k] = g[k]; });
        keep.removedAt = String(now || new Date().toISOString()).slice(0, 10);
        keep.removedReason = String(reason).trim();
        d.removedGames = (d.removedGames || []).filter(function (x) { return x.id !== id; }).concat([keep]);
      }
    });
  }

  function rate(id, who, score, now) {
    return op((score ? 'Rate ' + id + ' ' + score + '/5' : 'Clear rating on ' + id) + ' (' + who + ')', function (d) {
      var g = findGame(d, id);
      if (!g) throw new Error('That game was removed by someone else.');
      if (!score) { delete g.ratings[who]; return; }
      var s = Math.round(Number(score));
      if (!(s >= 1 && s <= 5)) throw new Error('Ratings go from 1 to 5.');
      g.ratings[who] = { score: s, at: now };
    });
  }

  function setCategory(id, category, on) {
    return op((on ? 'Tag ' : 'Untag ') + id + ' "' + category + '"', function (d) {
      var g = findGame(d, id);
      if (!g) throw new Error('That game was removed by someone else.');
      var has = g.categories.indexOf(category) !== -1;
      if (on && !has) {
        if (d.categories.indexOf(category) === -1) throw new Error('That category no longer exists.');
        g.categories.push(category);
      }
      if (!on && has) g.categories = g.categories.filter(function (c) { return c !== category; });
    });
  }

  // opts: { status: 'todo' | 'done' | 'note', replyTo: commentId }
  function addComment(id, who, text, now, commentId, opts) {
    var body = cleanText(text, 2000);
    opts = opts || {};
    return op('Comment on ' + id + ' (' + who + ')', function (d) {
      var g = findGame(d, id);
      if (!g) throw new Error('That game was removed by someone else.');
      if (!body) throw new Error('The comment is empty.');
      var c = { id: commentId, author: who, text: body, at: now, status: cleanCommentStatus(opts.status) };
      if (opts.replyTo && g.comments.some(function (x) { return x.id === opts.replyTo; })) c.replyTo = opts.replyTo;
      g.comments.push(c);
    });
  }

  // Anyone can mark any comment as implemented, not implemented or just a note.
  function setCommentStatus(id, commentId, status, who, now) {
    var st = cleanCommentStatus(status);
    return op('Mark comment on ' + id + ' as ' + st + ' (' + who + ')', function (d) {
      var g = findGame(d, id);
      if (!g) throw new Error('That game was removed by someone else.');
      var c = g.comments.filter(function (c) { return c.id === commentId; })[0];
      if (!c) throw new Error('That comment was deleted by someone else.');
      if (c.status === st) return;
      c.status = st;
      c.statusBy = who;
      c.statusAt = now;
    });
  }

  function removeComment(id, commentId, who) {
    return op('Delete comment on ' + id + ' (' + who + ')', function (d) {
      var g = findGame(d, id);
      if (!g) return;
      var c = g.comments.filter(function (c) { return c.id === commentId; })[0];
      if (!c) return;
      if (c.author !== who) throw new Error('You can only delete your own comments.');
      g.comments = g.comments.filter(function (c) { return c.id !== commentId; });
    });
  }

  function addCategory(name) {
    var n = cleanText(name, 40);
    return op('Add category "' + n + '"', function (d) {
      if (!n) throw new Error('The category needs a name.');
      if (d.categories.indexOf(n) === -1) d.categories.push(n);
    });
  }

  function renameCategory(from, to) {
    var t = cleanText(to, 40);
    return op('Rename category "' + from + '" to "' + t + '"', function (d) {
      if (!t) throw new Error('The category needs a name.');
      var i = d.categories.indexOf(from);
      if (i === -1) throw new Error('That category no longer exists.');
      if (from === t) return;
      if (d.categories.indexOf(t) !== -1) throw new Error('A category called "' + t + '" already exists.');
      d.categories[i] = t;
      d.games.forEach(function (g) {
        g.categories = g.categories.map(function (c) { return c === from ? t : c; });
      });
    });
  }

  function removeCategory(name) {
    return op('Remove category "' + name + '"', function (d) {
      d.categories = d.categories.filter(function (c) { return c !== name; });
      d.games.forEach(function (g) {
        g.categories = g.categories.filter(function (c) { return c !== name; });
      });
    });
  }

  // ---- Querying ----------------------------------------------------------

  // filter: { text, category, status, priority, mobile, onlyUnratedBy, openComments }
  // sort: 'rank' | 'priority' | 'rating' | 'title' | 'comments' | 'open' | 'released' | 'newest'
  // The games of one shelf, in the shelf's order (or all games of its category). Removed games are skipped.
  function shelfGames(d, id) {
    var s = (d.shelves || []).filter(function (x) { return x.id === id; })[0];
    if (s && s.category) return d.games.filter(function (g) { return g.categories.indexOf(s.category) >= 0; });
    return s ? s.games.map(function (g) { return findGame(d, g); }).filter(Boolean) : [];
  }

  // The calendar day in Sweden, "2026-12-23": the first game and the points of the day change at midnight there for everyone.
  function swedishDay(date) {
    var p = {};
    new Intl.DateTimeFormat('en', { timeZone: 'Europe/Stockholm', year: 'numeric', month: '2-digit', day: '2-digit' })
      .formatToParts(date || new Date()).forEach(function (x) { p[x.type] = x.value; });
    return p.year + '-' + p.month + '-' + p.day;
  }

  // ---- Others are playing right now --------------------------------------------
  // Four games that other players opened or finished a round in last (Kalle, 26 Dec, instead of Today's suggestions).
  // plays.json keeps the two latest players per game, `last: [[tag, seconds]]`, so the player who asks can be left out.
  // Games that need several players, computer games and the games kept off the top lists are not shown.
  var OTHERS_SHOWN = 4, OTHERS_LIST = 16, NOW_MINUTES = 30;

  // Games that need several players: category Party, unless the party shelf lists them as
  // `solo` too. Games with a party mode beside the normal one don't have the category.
  function isParty(d, g) {
    var s = (d.shelves || []).filter(function (x) { return x.id === 'party'; })[0];
    return g.categories.indexOf('Party') >= 0 && ((s && s.solo) || []).indexOf(g.id) === -1;
  }

  function addDays(ymd, n) { return new Date(Date.parse(ymd) + n * 864e5).toISOString().slice(0, 10); }

  // A number that looks random but is the same everywhere for the same text (FNV-1a, mixed).
  function hash(text) {
    var h = 2166136261;
    for (var i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    return (h ^ (h >>> 13)) >>> 0;
  }

  // A visitor in plays.json: enough to know one's own plays again, not the visitor id itself.
  function playerTag(cid) { return (hash('plays ' + cid) % 1679616).toString(36); }
  // Links a player's counts in plays.json (players) to their scores. The mailbox does the same (kept in step by a test).
  function playerKey(cid) { return playerTag(cid) + '-' + hash('player ' + cid).toString(36); }

  // The games other players played last, newest first: [{ id, ago: minutes }]. The mailbox does the same (kept in step by a test).
  function othersPlaying(plays, gameIds, cid, nowMs) {
    var games = (plays && plays.games) || {}, me = playerTag(cid || '');
    return gameIds.map(function (id) {
      var at = ((games[id] && games[id].last) || []).filter(function (l) { return l[0] !== me; }).map(function (l) { return l[1]; });
      return { id: id, ago: at.length ? Math.max(0, Math.floor((nowMs / 1000 - Math.max.apply(null, at)) / 60)) : -1 };
    }).filter(function (g) { return g.ago >= 0; }).sort(function (a, b) { return a.ago - b.ago; }).slice(0, OTHERS_LIST);
  }

  // The games played on the latest days, for a mailbox that doesn't tell about others yet: newest day first, then most plays.
  function latelyPlayed(d, plays) {
    var all = (plays && plays.games) || {}, rows = d.games.map(function (g) {
      var days = (all[g.id] && all[g.id].days) || {}, day = Object.keys(days).filter(function (k) { return days[k][0] > 0; }).sort().pop();
      return { id: g.id, day: day || '', n: day ? days[day][0] : 0 };
    });
    return rows.filter(function (r) { return r.day; })
      .sort(function (a, b) { return a.day < b.day ? 1 : a.day > b.day ? -1 : b.n - a.n; })
      .slice(0, OTHERS_LIST).map(function (r) { return r.id; });
  }

  // The row: { games, live }. others: from othersPlaying, or empty. The rest is filled from d.lately (the public list,
  // tools/make-seed.js) or plays.json (members). live: somebody played every one of them in the last half hour.
  function othersRow(d, others, plays, skip) {
    var ago = {}, ids = (others || []).map(function (o) { ago[o.id] = o.ago; return o.id; });
    ids = ids.concat((d.lately || latelyPlayed(d, plays)).filter(function (id) { return ids.indexOf(id) < 0; }));
    var games = ids.map(function (id) { return findGame(d, id); }).filter(function (g) {
      return g && g !== skip && g.url && g.mobile !== 'no' && MOST_PLAYED_HIDDEN.indexOf(g.id) < 0 && !isParty(d, g);
    }).slice(0, OTHERS_SHOWN);
    return { games: games, live: games.length > 0 && games.every(function (g) { return ago[g.id] <= NOW_MINUTES; }) };
  }

  // The big game a brand-new player meets first: one of the best ranked that is quick to start, works alone and
  // on a phone, and is in English. Another one every day, the same for everyone.
  var FIRST_FROM = 8;
  function firstGame(d, day) {
    var off = shelfGames(d, 'kids').concat(shelfGames(d, 'swedish')), quick = shelfGames(d, 'quick');
    var can = d.ranking.map(function (id) { return findGame(d, id); }).filter(function (g) {
      return g && folderOf(g) && g.mobile === 'yes' && off.indexOf(g) < 0 && !isParty(d, g);
    });
    var best = can.filter(function (g) { return quick.indexOf(g) >= 0; });
    best = (best.length ? best : can).slice(0, FIRST_FROM);
    return best.length ? best[hash('first ' + day) % best.length] : null;
  }

  // Without internet: only the games this browser has saved. folders: ['quilt', ...]
  function onlySaved(d, folders) {
    return Object.assign({}, d, { games: d.games.filter(function (g) { return folders.indexOf(folderOf(g)) >= 0; }) });
  }

  // ---- Continue playing and today's challenges ----------------------------------
  // The games tell what was played when (js/player.js), by their folder on the site.

  function folderOf(g) {
    var m = /^https:\/\/kallejandersson\.github\.io\/([A-Za-z0-9_-]+)\/(?:index\.html)?$/.exec((g && g.url) || '');
    return m ? m[1] : '';
  }

  // The player's latest games, newest first. last: { folder: time in ms }.
  function recentGames(d, last, n) {
    var at = function (g) { return Number((last || {})[folderOf(g)]) || 0; };
    return d.games.filter(function (g) { return at(g) > 0; })
      .sort(function (a, b) { return at(b) - at(a); }).slice(0, n || 6);
  }

  // The games a player can put in their own arcade: all but those without a world board, which could never give points.
  // NEW GAME without a score (no READERS entry in the site's shared/leaderboard.js): add its id here.
  var NO_BOARD = ['squeaky-peek-party'];
  function hallGames(d) {
    return d.games.filter(function (g) { return folderOf(g) && NO_BOARD.indexOf(g.id) < 0; });
  }

  // Which games the player has played, and what is known about them: { id: { place, of, by, top, beat, best (from the world
  // board, place 0 without a score), last (ms), first (has been number one), stars, max, liked } }. last: { folder: time in ms },
  // boards: playerStanding's, more: { first: [folder], stars: { folder: [won, of how many] }, liked: { id: true } }.
  function playedGames(d, last, boards, more) {
    var out = {};
    more = more || {};
    d.games.forEach(function (g) {
      var b = (boards || {})[g.id];
      var f = folderOf(g), at = Number((last || {})[f]) || 0, s = (f && (more.stars || {})[f]) || [0, 0];
      if (at > 0 || b) out[g.id] = Object.assign({ place: 0, last: at, first: !!f && (more.first || []).indexOf(f) >= 0, stars: s[0], max: s[1], liked: !!(more.liked || {})[g.id] }, b);
    });
    return out;
  }

  // The day's six daily challenges, the same for everyone, picked anew every day from the hidden
  // shelf "daily". A game that was there stays away for at least three days (Kalle, 29 Dec 2026): every game has
  // its turn on one day in four, and the six are picked among those whose turn it is. So a new game on the
  // shelf never brings another one back too early. Finishing one gives a point in the Hall of Fame, so
  // worker/guest-mailbox.js has the same rule (kept in step by a test). Returns ids.
  var CHALLENGES = 6, TURNS = 4, TURNS_FROM = '2026-12-30';
  function dailySix(d, day) {
    return sixOf(shelfGames(d, 'daily').filter(function (g) { return folderOf(g) && g.mobile !== 'no'; })
      .map(function (g) { return g.id; }), day);
  }
  function sixOf(ids, day) {
    var order = {}, turn = Date.parse(day) / 864e5 % TURNS, away = [];
    if (day >= TURNS_FROM) {
      // The first days: what was there just before the turns began stays away too.
      for (var n = 1; n < TURNS; n++) if (addDays(day, -n) < TURNS_FROM) away = away.concat(sixOf(ids, addDays(day, -n)));
      ids = ids.filter(function (id) { return hash('turn ' + id) % TURNS === turn && away.indexOf(id) < 0; });
    }
    ids.forEach(function (id) { order[id] = hash('daily ' + day + ' ' + id); });
    return ids.slice().sort(function (a, b) { return order[a] - order[b]; }).slice(0, CHALLENGES);
  }

  // The row for one player: the day's six, with a tick on the finished ones. A streak game is not put there again the
  // next day (Kalle, 29 Dec 2026: no game two days in a row); its daily can still be played in the game itself.
  // days: { folder: ['2026-12-24', ...] } finished days. Returns [{ game, done }].
  function challenges(d, day, days) {
    var finished = function (g, k) { return ((days || {})[folderOf(g)] || []).indexOf(k) >= 0; };
    var six = dailySix(d, day).map(function (id) { return findGame(d, id); }), kept = [];
    // Until the turns begin, the row stays as the players have it today: streak games first.
    if (day < TURNS_FROM) {
      kept = shelfGames(d, 'daily').filter(function (g) { return folderOf(g) && (finished(g, addDays(day, -1)) || finished(g, addDays(day, -2))); });
      six = six.filter(function (g) { return kept.indexOf(g) < 0; });
      var room = Math.max(0, CHALLENGES - kept.length);
      six = six.filter(function (g, i) { return i < room || finished(g, day); });
    }
    return kept.concat(six).map(function (g) { return { game: g, done: finished(g, day) }; });
  }

  // The choices beside "Played": the arcade's menu and the Games popup on the trophy shelf (Kalle, 25 Dec 2026).
  // none: what to say when there are no such games.
  var AWAY = 14 * 864e5; // not played for a while: two weeks
  var PLAYED = [
    { key: 'yes', name: 'Played', none: 'No games played yet.' },
    { key: 'no', name: 'Not played', none: 'You have played every game!' },
    { key: 'first', name: '👑 You are #1', none: 'You are not number one in any game right now.' },
    { key: 'top5', name: '🏅 Top 5', none: 'You are not in the top 5 in any game yet.' },
    { key: 'almost', name: '🎯 Almost there', none: 'No game where you are one place from #1 or the top 5.' },
    { key: 'lost', name: '💔 Lost your crown', none: 'Nobody has taken a first place from you.' },
    { key: 'stars', name: '⭐ Stars left', none: 'No stars left to win in the games you have played.' },
    { key: 'long', name: '🕰️ Not for a while', none: 'Games you liked but have not played for two weeks show up here.' }
  ];
  // Is it such a game? mine: the game in playedGames' answer, or undefined. Liked: a score, a star, a first place or 4 stars given.
  function playedAs(what, mine, now) {
    if (!mine) return what === 'no';
    var p = mine.place;
    switch (what) {
      case 'yes': return true;
      case 'first': return p === 1;
      case 'top5': return p > 0 && p <= 5;
      case 'almost': return p === 2 || p === 6;
      case 'lost': return mine.first && p > 1;
      case 'stars': return mine.max > 0 && mine.stars < mine.max;
      case 'long': return mine.last > 0 && (now || Date.now()) - mine.last > AWAY && !!(p || mine.first || mine.stars || mine.liked);
    }
    return false;
  }
  // The line under such a game: what there is to do. show(score): the score as text, '' when that is not known.
  function playedWhy(what, mine, show, now) {
    if (!mine) return '';
    var beat = function (name, score, goal, without) {
      var text = score ? show(score) : '', who = playerName(name) || 'the one ahead';
      return text ? 'Beat ' + who + ' (' + text + ') to ' + goal : without(who);
    };
    if (what === 'almost') {
      var goal = mine.place === 2 ? 'be #1' : 'get into the top 5';
      return beat(mine.by, mine.beat, goal, function (who) { return 'Pass ' + who + ' to ' + goal; });
    }
    if (what === 'lost') return beat(mine.top, mine.best, 'take it back', function (who) { return who + ' is #1 now'; });
    if (what === 'stars') return mine.stars + ' of ' + mine.max + ' ⭐';
    if (what === 'long') return 'Last played ' + Math.floor(((now || Date.now()) - mine.last) / 6048e5) + ' weeks ago';
    return '';
  }

  // ---- Scores that wait for a member (scores.held, "Fair scores" in worker/guest-mailbox.js) ----
  // waiting: [{ key, c, n, game, at, parts }], newest first. turnedDown: the same for those a member said no to.
  function heldScores(scores) {
    var all = (scores && scores.held) || {}, out = { waiting: [], turnedDown: [] };
    Object.keys(all).forEach(function (k) { (all[k].no ? out.turnedDown : out.waiting).push(Object.assign({ key: k }, all[k])); });
    var newest = function (a, b) { return a.at < b.at ? 1 : a.at > b.at ? -1 : 0; };
    out.waiting.sort(newest); out.turnedDown.sort(newest);
    return out;
  }
  // No to every waiting score that can not be real, in one go. keys: those on the page the member looked at.
  function refuseHeld(scores, keys, by, now) {
    var d = JSON.parse(JSON.stringify(scores || {}));
    keys.forEach(function (k) { var h = (d.held || {})[k]; if (h && impossible(h)) h.no = { by: by || '', at: now }; });
    return d;
  }
  function impossible(h) { return !h.no && h.parts.every(function (p) { return p.hard; }); }
  // A member's yes or no. seen: the time ("at") on the card they looked at: a newer score under the same key waits for its own answer.
  // Yes puts the score on its boards, as applyScores in the mailbox would, and notes how far is fine from now on (okays).
  function decideHeld(scores, key, yes, seen, by, now) {
    var d = JSON.parse(JSON.stringify(scores || {})), h = d.held && Object.prototype.hasOwnProperty.call(d.held, key) ? d.held[key] : null;
    if (!h) throw new Error('Someone has already answered that one. Reload the page.');
    if (h.at !== seen) throw new Error('A newer score has come in from this player. Reload the page.');
    if (!yes) { h.no = { by: by || '', at: now }; return d; }
    var put = function (list, s, most) {
      var e = list.filter(function (x) { return x.c === h.c; })[0];
      if (!e) list.push(e = { c: h.c, n: h.n, s: 0, at: h.at });
      e.n = h.n;
      if (s > e.s) { e.s = s; e.at = h.at; }
      list.sort(function (a, b) { return b.s - a.s || (a.at < b.at ? -1 : a.at > b.at ? 1 : 0); });
      return list.slice(0, most || 2000); // boardSize and bestSize in the mailbox
    };
    var at = function (o, k, fresh) { return o[k] = o[k] || fresh; };
    h.parts.forEach(function (p) {
      if (p.on === 'awards') {
        var a = at(at(d, 'awards', {}), h.c, { n: 0, name: h.n, at: h.at, ids: [] });
        p.ids.forEach(function (id) {
          var m = /^cat:.+:([123])$/.exec(id);
          if (a.ids.indexOf(id) < 0) { a.ids.push(id); a.n += m ? Number(m[1]) : 1; }
        });
        return;
      }
      if (p.on === 'hill') {
        var w = at(at(at(d, 'hill', {}), 'by', {}), h.c, { n: 0, name: h.n, at: h.at, won: [0, 0, 0] });
        w.n += p.s; w.won[p.place - 1]++;
        return;
      }
      if (p.on === 'cup') {
        var cup = at(at(d, 'cups', {}), p.week, { game: h.game, list: [] });
        if (cup.game === h.game) cup.list = put(cup.list, p.s);
      } else if (p.on === 'season') {
        var month = at(at(at(d, 'months', {}), p.day.slice(0, 7), {}), h.game, {});
        month[h.c] = Math.max(month[h.c] || 0, p.s);
      } else {
        var g = at(at(d, 'games', {}), h.game, { best: [], days: {} });
        if (p.on === 'best') g.best = put(g.best || [], p.s, 5000);
        else { g.days = g.days || {}; g.days[p.day] = put(g.days[p.day] || [], p.s); }
      }
      if (p.why === 'jump') return;
      var ok = at(at(d, 'okays', {}), h.game, {}), k = (p.on === 'today' || p.on === 'cup' ? 'day-' : '') + p.why;
      ok[k] = ok[k] === undefined ? p.v : p.why === 'fast' ? Math.min(ok[k], p.v) : Math.max(ok[k], p.v);
    });
    delete d.held[key];
    return d;
  }
  // The score of one part and why it waits, in words. limit: data/limits.json for the game, best: the best real score on the board now.
  function heldWords(part, limit, best) {
    var l = limit || {}, n = function (v) { return Number(v).toLocaleString('en'); };
    if (part.on === 'hill') {
      return { where: 'King of the Hill', score: ['1st', '2nd', '3rd'][part.place - 1] + ' of ' + part.of + ' players, +' + part.s, why: {
        few: 'Only ' + part.v + ' real players were heard from. It takes four.', split: 'The phones do not agree about who came there.', alone: 'No other phone has confirmed it.',
        high: 'One of the scores in the match is not possible.', fast: 'The match was over too fast.', 'new': 'Too many of the players were new that day.' }[part.why] || '' };
    }
    var secs = function (v) { return v < 60 ? n(Math.round(v * 10) / 10) + ' seconds' : n(Math.round(v / 60)) + ' minutes'; };
    var star = l.stars && (part.s >= 1e6 || !l.top), day = part.on === 'today' || part.on === 'cup', timed = part.on === 'today' && l.day && l.day.secs;
    var score = part.on === 'awards' ? n(part.ids.length) + ' badges and medals' : timed ? secs(Math.max(0, 1e7 - part.s))
      : day && !(l.day && l.day.raw && part.on === 'today') ? n(Math.floor(part.s / 1e4)) + ' points' : scoreText(l.race ? 'race' : star ? 'star' : 'points', part.s);
    var why = part.why === 'stars' ? 'The game only has ' + n(l.stars) + ' stars.'
      : part.why === 'most' ? 'The game can give at most ' + n(l.most) + '.'
      : part.why === 'many' ? 'That many new ones in one day is unusual.'
      : part.why === 'jump' ? n(part.v) + ' stars, most of them at once.'
      : part.why === 'fast' ? (day || l.race ? 'Finished very fast.' : 'Only ' + n(part.v) + ' seconds per level on average.')
      : 'Far above everyone else' + (best && !day ? ' (the best so far is ' + n(best) + ')' : '') + '.';
    return { score: score, where: { best: 'Leaderboard', season: 'This month', today: 'Daily run ' + (part.day || ''), cup: 'Weekly cup', awards: 'Hall of Fame' }[part.on], why: why };
  }

  // A score as the games' own boards show it. kind: from the site's shared/leaderboard.js (rules.kindOf): 'race' (time to
  // finish), 'star' (stars, then time) or a unit such as 'points'. The site's tests compare the two.
  function scoreText(kind, score) {
    var two = function (n) { return (n < 10 ? '0' : '') + n; };
    var clock = function (s) { return two(Math.floor(s / 3600)) + ':' + two(Math.floor(s / 60) % 60) + ':' + two(s % 60); }, secs;
    if (!kind || !(score > 0)) return '';
    if (kind === 'race') return '⏱ ' + clock(Math.max(0, Math.round(1e7 - score)));
    if (kind === 'star') {
      if (score < 1e6) return score + ' ⭐';
      secs = Math.round((999999 - score % 1e6) / 10);
      return Math.floor(score / 1e6) + ' ⭐ · ⏱ ' + (secs >= 3600 ? clock(secs) : Math.floor(secs / 60) + ':' + two(secs % 60));
    }
    if (score < 1e4) return score.toLocaleString('en') + ' ' + kind;
    var units = ['', 'k', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'], i = Math.min(units.length - 1, Math.floor(Math.log10(score) / 3));
    if (i === units.length - 1 && score >= 1e36) return score.toExponential(2).replace('+', '') + ' ' + kind;
    var v = score / Math.pow(10, i * 3);
    return (v < 100 ? v.toFixed(1).replace(/\.0$/, '') : Math.round(v)) + units[i] + ' ' + kind;
  }

  // "Surprise me": a random game the player has not played, or any game when they have played them all.
  // o: { mine, phone: leave out the ones for a computer, not: id to leave out, random }.
  function surprise(d, o) {
    var can = d.games.filter(function (g) { return folderOf(g) && g.id !== o.not && !(o.phone && g.mobile === 'no'); });
    var fresh = can.filter(function (g) { return !(o.mine || {})[g.id]; });
    if (fresh.length) can = fresh;
    return can.length ? can[Math.floor((o.random || Math.random)() * can.length)] : null;
  }

  // filter.played: a key in PLAYED, with filter.mine from playedGames.
  // played: mostPlayed's list, for the 'played' sort. Games not shown on that list go last.
  function query(data, filter, sort, played) {
    var d = normalize(data);
    filter = filter || {};
    var text = (filter.text || '').toLowerCase();
    var list = d.games.filter(function (g) {
      if (filter.category && g.categories.indexOf(filter.category) === -1) return false;
      if (filter.status && g.status !== filter.status) return false;
      if (filter.priority && g.priority !== filter.priority) return false;
      if (filter.mobile && g.mobile !== filter.mobile) return false;
      if (filter.played && !playedAs(filter.played, (filter.mine || {})[g.id])) return false;
      if (filter.onlyUnratedBy && g.ratings[filter.onlyUnratedBy]) return false;
      if (filter.openComments && !openComments(g)) return false;
      if (text) {
        var hay = (g.title + ' ' + g.description + ' ' + g.categories.join(' ')).toLowerCase();
        if (hay.indexOf(text) === -1) return false;
      }
      return true;
    });
    var byTitle = function (a, b) { return a.title.localeCompare(b.title); };
    var byRank = function (a, b) { return d.ranking.indexOf(a.id) - d.ranking.indexOf(b.id); };
    var prio = function (g) { var i = d.priorities.indexOf(g.priority); return i === -1 ? 1e9 : i; };
    var place = {};
    mostPlayedShown(played).forEach(function (g, i) { place[g.id] = i + 1; });
    var cmp = {
      rank: byRank,
      played: function (a, b) { return (place[a.id] || 1e9) - (place[b.id] || 1e9) || byRank(a, b); },
      priority: function (a, b) { return prio(a) - prio(b) || byRank(a, b); },
      title: byTitle,
      comments: function (a, b) { return b.comments.length - a.comments.length || byTitle(a, b); },
      open: function (a, b) { return openComments(b) - openComments(a) || byRank(a, b); },
      released: function (a, b) {
        if (!a.releaseDate !== !b.releaseDate) return a.releaseDate ? -1 : 1;
        return b.releaseDate.localeCompare(a.releaseDate) || byTitle(a, b);
      },
      newest: function (a, b) { return String(b.addedAt || '').localeCompare(String(a.addedAt || '')) || byTitle(a, b); },
      rating: function (a, b) {
        var x = average(a), y = average(b);
        if (x === null && y === null) return byTitle(a, b);
        if (x === null) return 1;
        if (y === null) return -1;
        return y - x || ratingCount(b) - ratingCount(a) || byTitle(a, b);
      }
    }[sort || 'rank'] || byRank;
    return list.sort(cmp);
  }

  // A player's name as shown and saved: letters, digits and spaces, at most 14 characters.
  // The names new players are given ("The Sleepy Player") stay whole, and get their end back
  // when the mailbox has cut them. Same rule as cleanName in the site's shared/leaderboard.js.
  function playerName(s) {
    s = String(s || '').replace(/[^0-9A-Za-zÀ-ÖØ-öø-ÿ ]/g, '').replace(/\s+/g, ' ').trim();
    if (isGivenName(s)) return s;
    s = s.slice(0, 14);
    var cut = s.length === 14 && /^(The [A-Z][a-z]{1,7}) (?:P|Pl|Pla|Play|Playe)$/.exec(s);
    return cut ? cut[1] + ' Player' : s.trim();
  }
  // Names with a rude word, or a long number (a way to reach a child), are not for the boards (Kalle, 27 Dec 2026).
  // Same rule in worker/guest-mailbox.js (a test) and the site's shared/leaderboard.js.
  var RUDE_WHOLE = 'ass arse cock cum dick fag gay homo kkk nazi piss pussy rape sex slut tit tits wank wanker fitta hora kuk kuken knulla neger porr skit slampa bög bog cp idiot'.split(' ');
  var RUDE_PART = 'fuck shit bitch cunt nigg whore asshole bastard penis vagina porn hitler faggot retard jävl javl jävel knull fitta horunge kukhuvud neger'.split(' ');
  function isRude(name) {
    var plain = String(name || '').toLowerCase().replace(/0/g, 'o').replace(/[1!]/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's').replace(/7/g, 't');
    var words = plain.split(/[^a-zà-öø-ÿ]+/), whole = words.join('');
    return words.concat(whole).some(function (w) { return RUDE_WHOLE.indexOf(w) >= 0; }) || RUDE_PART.some(function (w) { return whole.indexOf(w) >= 0; }) ||
      String(name || '').replace(/[^0-9]/g, '').length > 5 || /www\.|\.(com|se|net|org|gg|me)\b/i.test(String(name || ''));
  }
  function isGivenName(s) { return /^The [A-Z][a-z]{1,7} Player$/.test(s || ''); }

  // Which boards still have an old name. saved: { 'lb.sent.<game folder>': '{ name, best, today, day }' },
  // written by the site's shared/leaderboard.js. Race games keep theirs under '<folder>.finish';
  // an entry of theirs without it is from an older kind of score and must not be sent again.
  var RACES = ['rice-chessboard', 'sheepfarmer', 'sandreckoner', 'windtrade', 'circus', 'snailderby', 'hanoi', 'alchemist', 'alembictwo'];
  function scoresToRename(saved, name) {
    return Object.keys(saved).sort().map(function (key) {
      var m = /^lb\.sent\.([A-Za-z0-9_-]+)(\.finish)?$/.exec(key), sent = null;
      try { sent = JSON.parse(saved[key]); } catch (e) { /* not ours */ }
      if (!m || !sent || typeof sent !== 'object' || sent.name === name || !(sent.best > 0 || sent.today > 0)) return null;
      if (!m[2] && RACES.indexOf(m[1]) >= 0) return null;
      return { key: key, game: m[1], sent: sent };
    }).filter(Boolean);
  }

  // ---- Players' world ranking ----------------------------------------------
  // What a place on a board gives. Up to 20 players the first gets as many points as there are players, after that 20 and 5 more for
  // each time the number doubles: 32 for 100, 48 for 1,000, 81 for 100,000. The last always gets 1 and the others are spread evenly
  // between (Kalle, 27 Dec 2026). place: 1 = first. Same rule in worker/guest-mailbox.js (a test) and the site's shared/trophies.js.
  function boardPoints(place, of) {
    if (of < 2) return 1;
    var first = of <= 20 ? of : 20 + 5 * Math.log(of / 20) / Math.LN2;
    return Math.round(1 + (first - 1) * (of - place) / (of - 1));
  }
  // The most points someone ever had in the ranking (scores.tops, kept by the mailbox). Points can go down, and whatever they opened stays
  // open (Kalle, 27 Dec 2026): so this is what everything that takes points is measured by. points: what they have now.
  function mostPoints(scores, cid, points) {
    var tops = (scores && scores.tops) || {};
    return Math.max(Object.prototype.hasOwnProperty.call(tops, cid) ? Number(tops[cid]) || 0 : 0, points || 0);
  }

  // scores: data/scores.json { games: { <id>: { best: [{ c, n, s, at, hidden? }] } }, hiddenPlayers: [cid] }.
  // In each game's best-ever board the last player gets 1 point and the first gets as many points as there
  // are players on it, up to 20, and slowly more after that (boardPoints). Equal scores share the better place.
  // Players are told apart by visitor id; the newest name they used is shown.
  // won: the games the player is first in, as many as wins.
  // On top comes a point for each finished challenge: scores.bonus { cid: { n, name } }, counted by
  // finishDaily in worker/guest-mailbox.js, also for a player who is on no board yet.
  // gameIds: only these games count (the games in the planner). Visitor ids are not returned.
  // cups: weekly cups won, left out when there are none.
  // Badges, medals and creatures (scores.awards { cid: { n, name } }), the first three of a weekly cup and podiums in King of the Hill (scores.hill.by) give points in the same way.
  // So do the pictures everyone uncovers together (scores.together.by) and the arcade cat (scores.cat.by, worker/cat.js).
  // So do squad battles (scores.squads.by) and trophies from the monthly list (scores.monthly).
  // planner: with it (as for titles) every player also gets what is on their card: best, kinds (cardFacts), titles: the categories they
  // hold the title of, and card: { style, badges } when they have made one.
  function playerRanking(scores, gameIds, week, planner) {
    var cups = trophies(scores, week), held = {};
    if (planner) titleHolders(scores, planner).forEach(function (t) { var c = t.list[0] && t.list[0].c; if (c) (held[c] = held[c] || []).push(t.category); });
    return rankPlayers(scores, gameIds, week).map(function (p) {
      var out = { name: p.name, points: p.points, games: p.games, wins: p.wins, podiums: p.podiums, won: p.won, place: p.place };
      if (cups[p.c]) out.cups = cups[p.c];
      if (scores && scores.pics && scores.pics[p.c]) out.pic = scores.pics[p.c]; // the creature that is their picture
      if (planner) {
        Object.assign(out, cardFacts(p.boards, planner));
        if (held[p.c]) out.titles = held[p.c];
        if (scores && scores.cards && scores.cards[p.c]) out.card = scores.cards[p.c];
      }
      return out;
    });
  }

  // What a player is good at, from their places (boards, as playerStanding gives them): { best: { id, place, of }, kinds: [category, ...] }.
  // best: the best place, and of equal ones the one with most players. kinds: at most two, best first. A place counts for how much of
  // the board is behind it, one good game says less than three, and a kind that few games have says more about a player than Puzzle or Cozy,
  // which half of the arcade is. Same rule in worker/guest-mailbox.js (a test).
  function cardFacts(boards, planner) {
    var ids = Object.keys(boards || {}).sort(), out = {}, by = {}, all = {}, order = (planner && planner.categories) || [], n = ((planner && planner.games) || []).length;
    var worth = function (c) { return by[c].sum / (by[c].n + 2) * Math.log(1 + n / all[c]); };
    ids.forEach(function (id) {
      var b = boards[id];
      if (!out.best || b.place < out.best.place || (b.place === out.best.place && b.of > out.best.of)) out.best = { id: id, place: b.place, of: b.of };
    });
    ((planner && planner.games) || []).forEach(function (g) {
      var b = boards && boards[g.id];
      (g.categories || []).forEach(function (c) {
        all[c] = (all[c] || 0) + 1;
        if (!b) return;
        var k = by[c] = by[c] || { sum: 0, n: 0 };
        k.sum += (b.of - b.place + 1) / b.of; k.n++;
      });
    });
    out.kinds = Object.keys(by).filter(function (c) { return NO_TITLE.indexOf(c) < 0; }).sort(function (a, b) {
      return worth(b) - worth(a) || order.indexOf(a) - order.indexOf(b);
    }).slice(0, 2);
    return out;
  }

  // ---- Weekly cup ----
  // One game a week, Monday to Sunday Swedish time. The mailbox picks it and keeps the board (scores.cups);
  // the page asks it (GET /ranking). Only what is needed to show it is here, same rules as in the mailbox.
  // The Monday a date belongs to.
  function cupWeek(date) {
    var day = swedishDay(date);
    return addDays(day, -((new Date(day + 'T12:00:00Z').getUTCDay() + 6) % 7));
  }
  // { visitor id: cups won }: the best player of every cup that is over.
  function trophies(scores, week) {
    var by = {};
    cupPodiums(scores, week).forEach(function (list) { if (list[0]) by[list[0].c] = (by[list[0].c] || 0) + 1; });
    return by;
  }
  // The first three of every cup that is over, and { visitor id: the points they got for it }.
  function cupPodiums(scores, week) {
    var cups = (scores && scores.cups) || {}, now = week || cupWeek();
    var banned = Array.isArray(scores && scores.hiddenPlayers) ? scores.hiddenPlayers : [];
    return Object.keys(cups).filter(function (w) { return w < now; }).map(function (w) {
      return (cups[w].list || []).filter(function (x) { return x && !x.hidden && banned.indexOf(x.c) < 0 && x.s > 0; }).slice(0, CUP_POINTS.length);
    });
  }
  function cupPoints(scores, week) {
    var by = {};
    cupPodiums(scores, week).forEach(function (list) { list.forEach(function (e, i) { by[e.c] = (by[e.c] || 0) + CUP_POINTS[i]; }); });
    return by;
  }
  // Trophies from the monthly list: { visitor id: { n: points, name } }, 1 for each of the first three of a finished month (Kalle,
  // 27 Dec 2026). scores.monthly { <YYYY-MM>: { of, list: [{ c, n, points, games }] } } is written by the mailbox. Same rule there (a test).
  function monthPoints(scores) {
    var by = {}, all = (scores && scores.monthly) || {}, banned = Array.isArray(scores && scores.hiddenPlayers) ? scores.hiddenPlayers : [];
    Object.keys(all).sort().forEach(function (m) {
      var shown = all[m].list.filter(function (p) { return banned.indexOf(p.c) < 0; });
      shown.forEach(function (p) {
        if (shown.filter(function (x) { return x.points > p.points; }).length < 3) by[p.c] = { n: (by[p.c] ? by[p.c].n : 0) + 1, name: p.n || '' };
      });
    });
    return by;
  }
  // The name a cup player plays under, for one who is on no board.
  function cupName(scores, cid) {
    var name = '';
    Object.keys(scores.cups || {}).forEach(function (w) { (scores.cups[w].list || []).forEach(function (e) { if (e && e.c === cid && !name) name = e.n; }); });
    return name;
  }
  // A cup score is points * 10000 + seconds left of 9999 (the site's shared/cup.js): "1,234 · 1:20".
  function cupScore(score) {
    var secs = 9999 - score % 1e4, two = function (n) { return (n < 10 ? '0' : '') + n; };
    return Math.floor(score / 1e4).toLocaleString('en') + (secs >= 9999 ? '' : ' · ' + Math.floor(secs / 60) + ':' + two(secs % 60));
  }

  // The same list with more about each player, for the members' Trends page:
  // challenges and awards (points from finished challenges, and from badges, cups and King of the Hill, already in points), lastBest (when their
  // newest best score was set, '' without one) and seeded (one of the made-up starting players).
  function playerStats(scores, gameIds) {
    return rankPlayers(scores, gameIds).map(function (p) { p.awards = p.from.badges + p.from.cups + p.from.hill + p.from.squads + p.from.monthly + p.from.pictures + p.from.peak + p.from.cat; p.key = playerKey(p.c); delete p.c; delete p.boards; delete p.from; return p; });
  }

  // One player's own line in that ranking, for the banner: { points, games, place, most }. most: the most points they ever had.
  // All 0 for someone who is not in it yet. Same rule in worker/guest-mailbox.js (a test keeps them in step).
  // boards: { game: { place, of, by, top, beat, best } }: the player's place in every game they are in, of how many, who is right
  // ahead and who is first, those two's scores (left out for whoever is first themselves) and their pictures (byPic, topPic). The page sees from it who passed the player.
  function playerStanding(scores, gameIds, cid, week) {
    var me = rankPlayers(scores, gameIds, week).filter(function (p) { return p.c === cid; })[0], cups = trophies(scores, week)[cid];
    var out = me ? { points: me.points, games: me.games, place: me.place, boards: me.boards } : { points: 0, games: 0, place: 0 };
    out.most = mostPoints(scores, cid, out.points);
    if (cups) out.cups = cups;
    return out;
  }

  // Where a player's points come from, and how many they collected today (Swedish time): { today, games, challenges, badges, cups, hill }.
  // Today = the total now minus the total when the day began, never below 0. The mailbox notes everybody's total with
  // the first score of a day (scores.dayStart). Same rule in worker/guest-mailbox.js (a test).
  function earned(scores, gameIds, cid, now) {
    var at = now || new Date(), me = rankPlayers(scores, gameIds, cupWeek(at)).filter(function (p) { return p.c === cid; })[0];
    if (!me) return { today: 0, games: 0, challenges: 0, badges: 0, cups: 0, hill: 0, squads: 0, monthly: 0, pictures: 0, peak: 0, cat: 0 };
    var day = swedishDay(at), start = {};
    if (scores.dayStart && scores.dayStart.day === day) start = scores.dayStart.points;
    // No score yet today: only a cup that ended last night is new.
    else rankPlayers(scores, gameIds, cupWeek(new Date(addDays(day, -1) + 'T12:00:00Z'))).forEach(function (p) { start[p.c] = p.points; });
    return Object.assign({ today: Math.max(0, me.points - (start[cid] || 0)) }, me.from);
  }

  // The title of every category: whoever has the most points on the boards of its games, counted as in the ranking above but
  // without challenge points. The made-up starting players (seed...) never hold one. Equal points: more first places, then more
  // podiums, then who got there first. No title for Party (Kalle, 25 Dec 2026) and Best on desktop. Same rule in worker/guest-mailbox.js (a test).
  // planner: { categories, games: [{ id, categories }] }. Returns [{ category, name, points, mine?, you: points }], name '' when nobody has it.
  var NO_TITLE = ['Party', 'Best on desktop'];
  function titles(scores, planner, cid) {
    return titleHolders(scores, planner).map(function (t) {
      var list = t.list, me = list.filter(function (p) { return p.c === cid; })[0], out = { category: t.category, name: list[0] ? list[0].name : '', points: list[0] ? list[0].points : 0, you: me ? me.points : 0 };
      if (me && me === list[0]) out.mine = true;
      return out;
    });
  }
  // [{ category, list }], the players of each category with the best first. With visitor ids.
  function titleHolders(scores, planner) {
    var games = (planner && planner.games) || [], boards = (scores && scores.games) || {};
    return ((planner && planner.categories) || []).filter(function (c) { return NO_TITLE.indexOf(c) < 0; }).map(function (category) {
      var ids = games.filter(function (g) { return (g.categories || []).indexOf(category) >= 0; }).map(function (g) { return g.id; });
      var last = Object.create(null); // when each player last got better at one of them
      ids.forEach(function (id) {
        ((boards[id] && boards[id].best) || []).forEach(function (e) { if (e && String(e.at || '') > (last[e.c] || '')) last[e.c] = String(e.at); });
      });
      var list = rankPlayers({ games: boards, hiddenPlayers: scores && scores.hiddenPlayers }, ids).filter(function (p) { return !/^seed/.test(p.c); }).sort(function (a, b) {
        var x = last[a.c] || '', y = last[b.c] || '';
        return b.points - a.points || b.wins - a.wins || b.podiums - a.podiums || (x < y ? -1 : x > y ? 1 : 0);
      });
      return { category: category, list: list };
    });
  }

  // Who passed the player since the last visit. was: { cid, places: { game: place }, lost: { game: { was, by } } }
  // as this returned it before, or null; boards: playerStanding's. A first visit, or another player on this
  // browser, only notes the places. A game stays in `lost` until the player is back at the old place,
  // or takes it off the list (then the next one to pass is told again). by: the new number one when
  // the first place was lost, else the player right ahead.
  function passed(was, cid, boards) {
    var out = { cid: cid, places: {}, lost: {} };
    if (!was || was.cid !== cid || !was.places) was = { places: {}, lost: {} };
    Object.keys(boards || {}).forEach(function (id) {
      var b = boards[id], before = (was.lost || {})[id], old = before ? before.was : was.places[id];
      out.places[id] = b.place;
      if (b.place > old) {
        out.lost[id] = { was: old, by: old === 1 ? b.top : b.by };
        var pic = old === 1 ? b.topPic : b.byPic;
        if (pic) out.lost[id].pic = pic;
      }
    });
    return out;
  }

  // The same line worked out from the public ranking, which has names but no visitor ids: for a
  // mailbox that does not send it. players: playerRanking's list or null, scored: this browser has
  // sent a best score. Returns null when it can't be told: not loaded, or not exactly one with the name.
  function standingByName(players, name, scored) {
    if (!scored) return { points: 0, games: 0, place: 0 };
    var same = (players || []).filter(function (p) { return playerName(p.name) === name; });
    return same.length === 1 ? { points: same[0].points, games: same[0].games, place: same[0].place } : null;
  }

  // from: where the points come from.
  var CUP_POINTS = [10, 5, 3]; // for the first three of a weekly cup (Kalle, 26 Dec 2026)
  function rankPlayers(scores, gameIds, week) {
    var games = (scores && scores.games) || {}, pics = (scores && scores.pics) || {};
    var banned = {};
    (Array.isArray(scores && scores.hiddenPlayers) ? scores.hiddenPlayers : []).forEach(function (c) { banned[c] = true; });
    var ids = Array.isArray(gameIds) ? gameIds : Object.keys(games);
    var by = {};
    ids.forEach(function (id) {
      var g = games[id];
      if (!g || !Array.isArray(g.best)) return;
      var seen = {};
      var list = g.best.filter(function (e) {
        if (!e || !e.c || e.hidden || banned[e.c] || !(e.s > 0) || seen[e.c]) return false;
        seen[e.c] = true;
        return true;
      }).map(function (e, i) { return { e: e, i: i }; })
        .sort(function (a, b) { return b.e.s - a.e.s || a.i - b.i; })
        .map(function (x) { return x.e; });
      var n = list.length, place = 0;
      list.forEach(function (e, i) {
        if (i === 0 || e.s !== list[i - 1].s) place = i;
        var p = by[e.c] = by[e.c] || { name: '', at: '', points: 0, games: 0, wins: 0, podiums: 0, won: [], boards: {} };
        if (!p.name || String(e.at || '') >= p.at) { p.name = String(e.n || ''); p.at = String(e.at || ''); }
        p.points += boardPoints(place + 1, n);
        p.games++;
        if (place === 0) { p.wins++; p.won.push(id); }
        p.boards[id] = place ? { place: place + 1, of: n, by: String(list[place - 1].n || ''), top: String(list[0].n || ''), beat: list[place - 1].s, best: list[0].s } : { place: 1, of: n };
        if (place && pics[list[place - 1].c]) p.boards[id].byPic = pics[list[place - 1].c];
        if (place && pics[list[0].c]) p.boards[id].topPic = pics[list[0].c];
        if (place < 3) p.podiums++;
      });
    });
    var bonus = (scores && scores.bonus) || {}, hidden = Object.assign({}, banned);
    Object.keys(games).forEach(function (id) { (games[id].best || []).forEach(function (e) { if (e && e.hidden) hidden[e.c] = true; }); });
    var awards = (scores && scores.awards) || {}, cups = cupPoints(scores, week), more = {};
    function add(c, what, n, name) {
      if (!(n > 0)) return;
      var m = more[c] = more[c] || { name: '', challenges: 0, badges: 0, cups: 0, hill: 0, squads: 0, monthly: 0, pictures: 0, peak: 0, cat: 0 };
      m[what] = n; m.name = m.name || String(name || '');
    }
    Object.keys(bonus).forEach(function (c) { add(c, 'challenges', bonus[c].n, bonus[c].name); });
    Object.keys(awards).forEach(function (c) { add(c, 'badges', awards[c].n, awards[c].name); });
    Object.keys(cups).forEach(function (c) { add(c, 'cups', cups[c], cupName(scores, c)); });
    var hills = (scores && scores.hill && scores.hill.by) || {};
    Object.keys(hills).forEach(function (c) { add(c, 'hill', hills[c].n, hills[c].name); });
    var battles = (scores && scores.squads && scores.squads.by) || {};
    Object.keys(battles).forEach(function (c) { add(c, 'squads', battles[c].n, battles[c].name); });
    var months = monthPoints(scores);
    Object.keys(months).forEach(function (c) { add(c, 'monthly', months[c].n, months[c].name); });
    var pictures = (scores && scores.together && scores.together.by) || {};
    Object.keys(pictures).forEach(function (c) { add(c, 'pictures', pictures[c].n, pictures[c].name); });
    var peaks = (scores && scores.peak && scores.peak.by) || {}; // Hold the hill
    Object.keys(peaks).forEach(function (c) { add(c, 'peak', peaks[c].n, peaks[c].name); });
    var naps = (scores && scores.cat && scores.cat.by) || {};
    Object.keys(naps).forEach(function (c) { add(c, 'cat', naps[c].n, naps[c].name); });
    Object.keys(more).forEach(function (c) {
      if (!by[c] && !hidden[c]) by[c] = { name: more[c].name, points: 0, games: 0, wins: 0, podiums: 0, won: [], boards: {} };
    });
    var out = Object.keys(by).map(function (c) {
      var p = by[c], m = more[c] || { challenges: 0, badges: 0, cups: 0, hill: 0, squads: 0, monthly: 0, pictures: 0, peak: 0, cat: 0 };
      return { c: c, name: p.name, points: p.points + m.challenges + m.badges + m.cups + m.hill + m.squads + m.monthly + m.pictures + m.peak + m.cat, from: { games: p.points, challenges: m.challenges, badges: m.badges, cups: m.cups, hill: m.hill, squads: m.squads, monthly: m.monthly, pictures: m.pictures, peak: m.peak, cat: m.cat }, games: p.games, wins: p.wins, podiums: p.podiums, won: p.won, boards: p.boards,
        challenges: m.challenges, lastBest: p.at || '', seeded: /^seed/.test(c) };
    }).sort(function (a, b) {
      return b.points - a.points || b.wins - a.wins || b.podiums - a.podiums || a.name.localeCompare(b.name);
    });
    // place: 1 = first; players with the same points share a place.
    out.forEach(function (p, i) { p.place = i && p.points === out[i - 1].points ? out[i - 1].place : i + 1; });
    return out;
  }

  // Player of the day (same rule in worker/guest-mailbox.js, kept in step by a test; explained there).
  // Returns { day, name, points, games }, without a name when nobody has scored today.
  function playerOfDay(scores, gameIds, day) {
    var games = (scores && scores.games) || {}, by = {};
    var banned = Array.isArray(scores && scores.hiddenPlayers) ? scores.hiddenPlayers : [];
    function isToday(at) { var t = Date.parse(at); return isFinite(t) && swedishDay(new Date(t)) === day; }
    gameIds.forEach(function (id) {
      var g = games[id] || {}, days = g.days || {}, won = {};
      [g.best].concat(Object.keys(days).map(function (k) { return days[k]; })).forEach(function (board) {
        var list = (Array.isArray(board) ? board : []).filter(function (e) { return e && e.c && !e.hidden && banned.indexOf(e.c) < 0 && e.s > 0; });
        list.forEach(function (e) {
          if (/^seed/.test(e.c) || !isToday(e.at)) return;
          var points = boardPoints(list.filter(function (x) { return x.s > e.s; }).length + 1, list.length);
          if (!won[e.c] || points > won[e.c].points) won[e.c] = { points: points, at: e.at, name: String(e.n || '') };
        });
      });
      Object.keys(won).forEach(function (c) {
        var w = won[c], p = by[c] = by[c] || { name: '', at: '', points: 0, games: 0 };
        p.points += w.points; p.games++;
        if (w.at >= p.at) { p.at = w.at; p.name = w.name; }
      });
    });
    var top = Object.keys(by).map(function (c) { return by[c]; }).sort(function (a, b) {
      return b.points - a.points || b.games - a.games || (a.at < b.at ? -1 : a.at > b.at ? 1 : 0);
    })[0];
    return top ? { day: day, name: top.name, points: top.points, games: top.games } : { day: day, name: '', points: 0, games: 0 };
  }

  // ---- Most played games ----------------------------------------------------
  // plays: data/plays.json { games: { <id>: { total: [played, finished, new players] } } }.
  // Every game starts at PLAYS_START plays (the three seeded players on each board),
  // then each "played" ping adds one. gameIds: the games in the planner, all listed.
  var PLAYS_START = 3;
  function mostPlayed(plays, gameIds) {
    var games = (plays && plays.games) || {};
    var ids = Array.isArray(gameIds) ? gameIds : Object.keys(games);
    var seen = {};
    var out = ids.filter(function (id) { if (seen[id]) return false; seen[id] = true; return true; }).map(function (id, i) {
      var t = games[id] && Array.isArray(games[id].total) ? games[id].total : [];
      var n = Number(t[0]);
      return { id: id, plays: PLAYS_START + (n > 0 ? Math.floor(n) : 0), i: i };
    }).sort(function (a, b) { return b.plays - a.plays || a.i - b.i; });
    out.forEach(function (g, i) { g.place = i && g.plays === out[i - 1].plays ? out[i - 1].place : i + 1; delete g.i; });
    return out;
  }

  // Games kept off the Most played list (Kalle, 23 Dec). Their plays still count in the
  // automatic ranking, so this only trims mostPlayed's list for showing and closes up the places.
  var MOST_PLAYED_HIDDEN = ['catch-jack', 'bokstavsmasken', 'tiokompisarna'];
  function mostPlayedShown(played) {
    var out = (Array.isArray(played) ? played : []).filter(function (g) {
      return MOST_PLAYED_HIDDEN.indexOf(g.id) === -1;
    }).map(function (g) { return { id: g.id, plays: g.plays }; });
    out.forEach(function (g, i) { g.place = i && g.plays === out[i - 1].plays ? out[i - 1].place : i + 1; });
    return out;
  }

  // ---- Automatic ranking -----------------------------------------------------
  // The shared ranking is set from ratings and plays (Kalle, 20 Dec), nobody moves games by hand.
  //   rating: every team rating and every visible guest rating counts once. The average is
  //           pulled towards 3 stars by RANK_PRIOR_VOTES imaginary votes, so one 5-star vote
  //           doesn't beat a game many people rated 4. Unrated games sit at 3 stars.
  //   plays:  from mostPlayed (every game starts at PLAYS_START), on a log scale where the
  //           least played game is 0 and the most played is 1.
  //   score = RANK_WEIGHTS.rating * rating (0..1) + RANK_WEIGHTS.plays * plays (0..1).
  // Ties go to more votes, then more plays, then the game added first.
  // played: [{ id, plays }] (mostPlayed's list) or null when the plays aren't known yet.
  var RANK_WEIGHTS = { rating: 0.6, plays: 0.4 };
  var RANK_PRIOR_VOTES = 2;
  var RANK_PRIOR_STARS = 3;

  function rankScores(data, played) {
    var d = normalize(data);
    var plays = {};
    (Array.isArray(played) ? played : []).forEach(function (p) { if (p && p.id) plays[p.id] = Number(p.plays) || 0; });
    var rows = d.games.map(function (g, i) {
      var scores = Object.keys(g.ratings).map(function (k) { return Number(g.ratings[k].score) || 0; })
        .concat(guestRatings(g).map(function (r) { return Number(r.score) || 0; }))
        .filter(function (x) { return x >= 1 && x <= 5; });
      var sum = scores.reduce(function (a, x) { return a + x; }, 0);
      var stars = (sum + RANK_PRIOR_STARS * RANK_PRIOR_VOTES) / (scores.length + RANK_PRIOR_VOTES);
      return {
        id: g.id, i: i, votes: scores.length, average: scores.length ? sum / scores.length : null,
        stars: stars, plays: Math.max(PLAYS_START, plays[g.id] || PLAYS_START)
      };
    });
    var lo = Math.log(PLAYS_START);
    var hi = Math.log(rows.reduce(function (m, r) { return Math.max(m, r.plays); }, PLAYS_START));
    rows.forEach(function (r) {
      r.ratingPart = (r.stars - 1) / 4;
      r.playsPart = hi > lo ? (Math.log(r.plays) - lo) / (hi - lo) : 0;
      r.score = RANK_WEIGHTS.rating * r.ratingPart + RANK_WEIGHTS.plays * r.playsPart;
    });
    rows.sort(function (a, b) {
      return b.score - a.score || b.votes - a.votes || b.plays - a.plays || a.i - b.i;
    });
    rows.forEach(function (r, i) { r.place = i + 1; delete r.i; });
    return rows;
  }

  // The data with its ranking set from ratings and plays (see rankScores).
  function autoRank(data, played) {
    var d = normalize(data);
    d.ranking = rankScores(d, played).map(function (r) { return r.id; });
    return d;
  }

  var api = {
    SCHEMA_VERSION: SCHEMA_VERSION,
    empty: empty, normalize: normalize, slug: slug, cleanDate: cleanDate, cleanMobile: cleanMobile, findGame: findGame,
    average: average, ratingCount: ratingCount, rankOf: rankOf, query: query, shelfGames: shelfGames, playerTag: playerTag, playerKey: playerKey, othersPlaying: othersPlaying, latelyPlayed: latelyPlayed, othersRow: othersRow, folderOf: folderOf, firstGame: firstGame, onlySaved: onlySaved, recentGames: recentGames, hallGames: hallGames, playedGames: playedGames, PLAYED: PLAYED, playedAs: playedAs, playedWhy: playedWhy, scoreText: scoreText, refuseHeld: refuseHeld, impossible: impossible, heldScores: heldScores, decideHeld: decideHeld, heldWords: heldWords, surprise: surprise, dailySix: dailySix, challenges: challenges, addDays: addDays, swedishDay: swedishDay,
    addGame: addGame, editGame: editGame, removeGame: removeGame, rate: rate,
    moveGame: moveGame, moveTo: moveTo,
    setCategory: setCategory, addComment: addComment, removeComment: removeComment,
    setCommentStatus: setCommentStatus, cleanCommentStatus: cleanCommentStatus,
    commentCounts: commentCounts, openComments: openComments,
    guestRatings: guestRatings, guestComments: guestComments, guestAverage: guestAverage, hideGuestPost: hideGuestPost, withPosts: withPosts,
    playerName: playerName, scoresToRename: scoresToRename, isGivenName: isGivenName, isRude: isRude, playerRanking: playerRanking, boardPoints: boardPoints, playerStats: playerStats, playerStanding: playerStanding, earned: earned, titles: titles, cardFacts: cardFacts, passed: passed, cupWeek: cupWeek, cupScore: cupScore, standingByName: standingByName, playerOfDay: playerOfDay, mostPlayed: mostPlayed, mostPlayedShown: mostPlayedShown, PLAYS_START: PLAYS_START,
    rankScores: rankScores, autoRank: autoRank, RANK_WEIGHTS: RANK_WEIGHTS,
    addCategory: addCategory, renameCategory: renameCategory, removeCategory: removeCategory
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PlannerStore = api;
})(this);
