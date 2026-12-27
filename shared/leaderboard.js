/* Leaderboard, shared by every phone game on the site.
 *
 * 🌍 Everyone (world board, since 18 Dec 2026): when the player beats
 * their best, the score goes to the planner's guest mailbox through
 * shared/mailbox.js, and the board shows the top 50 of everyone who plays.
 * Without mailbox.js on the page, or offline, only the friends board shows.
 * A new player gets a name ("The Sleepy Player", Mailbox.nameMe) with their first
 * score, so they are on the board after one game and can change the name later.
 *
 * 👥 Friends: no server. Each game's own save already holds a best score; this
 * file reads it (the READERS table below), keeps the player's best, and shows a
 * small 🏆 button that opens the board. "Share" makes a link that carries
 * every score this phone knows for the game; opening the link (or pasting it)
 * merges those scores in, so a group chat builds one board together.
 *
 * The picture behind "Share" and the "Can you beat me?" links (&vs=<name>) are in shared/winshare.js.
 *
 * A game whose score is not in its save calls Leaderboard.submit(game, score).
 * Games with a daily run also get a "Today" tab.
 *
 * Comparison (22 Dec 2026): Leaderboard.compare(box, 'best' | 'today') fills a box
 * with how the player did against everyone else ("Smarter than 78% of players").
 * It counts real players only (never the seeded guests), and says "3 of 5
 * players" instead of a percentage while there are fewer than PERCENT_FROM.
 *
 * The rules part has no DOM so Node can test it.
 * Save: localStorage "lb.<game>" (entries), "lb.name" (the player's name, shared by all games)
 * and "lb.sent.<game>" (the last score sent to the world board). A first place on the world board is kept
 * for good in "mb.first.<game>" ({ at, score, title }), for the trophy shelf (shared/trophies.js).
 *
 * Seasons (26 Dec 2026): the friends' leagues in the arcade start from zero every month, so a game also tells how
 * a round went when it was no new best. Call it where the save is updated, before the poll:
 *   Leaderboard.season({ score: 1200 })                  a game that goes by its best round
 *   Leaderboard.season({ level: 4, stars: 3, secs: 21 }) stars per level (secs may be left out)
 *   Leaderboard.season({ level: 4, points: 900 })        points per level, added up
 * Games whose score only ever grows need no call: `grow: true` in READERS counts what was added this month.
 * Save: "lb.month.<game>" = { m: '2026-12', best, stars: { level: [stars, secs] }, points: { level: points }, seen }. */
(function (root) {
  'use strict';

  // ---------- rules (no DOM) ----------
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function dayKey(d) { d = d || new Date(); return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()); }
  // Names are at most 14 characters, except the ones new players are given: those stay
  // whole, and get their end back when the mailbox has cut them ("The Sleepy Pla").
  // Same rule as playerName in the planner's js/store.js.
  function cleanName(s) {
    s = String(s || '').replace(/[^0-9A-Za-zÀ-ÖØ-öø-ÿ ]/g, '').replace(/\s+/g, ' ').trim();
    var given = /^(The [A-Z][a-z]{1,7}) Player$/.exec(s);
    if (given) return s;
    s = s.slice(0, 14);
    var cut = s.length === 14 && /^(The [A-Z][a-z]{1,7}) (?:P|Pl|Pla|Play|Playe)$/.exec(s);
    return cut ? cut[1] + ' Player' : s.trim();
  }
  function num(v) { v = Math.floor(Number(v)); return v > 0 && v < 1e300 ? v : 0; }

  // An entry: { name, best, day, today }. "today" is the daily score on "day".
  function fresh() { return { entries: [] }; }
  function same(a, b) { return a.toLowerCase() === b.toLowerCase(); }

  // Merge entries into a list: one per name (case-insensitive), keeping the best
  // score ever and the best daily score of the newest day.
  function merge(list, incoming) {
    var by = {}, order = [];
    list.concat(incoming).forEach(function (e) {
      var name = cleanName(e && e.name);
      if (!name) return;
      var best = num(e.best), today = num(e.today);
      var day = /^\d{4}-\d{2}-\d{2}$/.test(e.day || '') ? e.day : '';
      if (!day) today = 0;
      var k = name.toLowerCase(), cur = by[k];
      if (!cur) { by[k] = { name: name, best: best, day: day, today: today }; order.push(k); return; }
      cur.best = Math.max(cur.best, best);
      if (day > cur.day) { cur.day = day; cur.today = today; }
      else if (day && day === cur.day) cur.today = Math.max(cur.today, today);
    });
    return order.map(function (k) { return by[k]; }).filter(function (e) { return e.best > 0 || e.today > 0; });
  }

  // The record to keep when the player is first on a world board (equal scores share the place), else null.
  // old: the one kept before; it keeps its date, and only a higher score replaces it.
  function firstPlace(b, old, now) {
    var list = (b && b.best) || [], mine = list[((b && b.you) || {}).best - 1];
    if (!mine || mine.score !== list[0].score || (old && old.score >= mine.score)) return null;
    return { at: old ? old.at : now, score: mine.score };
  }

  // Records the player's own score. Returns true when it beat their old best.
  function record(st, name, best, today, day) {
    name = cleanName(name);
    if (!name) return false;
    var mine = st.entries.filter(function (e) { return same(e.name, name); })[0];
    var before = mine ? mine.best : 0;
    st.entries = merge(st.entries, [{ name: name, best: best, day: day, today: today }]);
    return num(best) > before && before > 0;
  }

  // Renaming moves the player's own scores to the new name.
  function rename(st, from, to) {
    from = cleanName(from); to = cleanName(to);
    if (!from || !to || same(from, to)) return;
    st.entries.forEach(function (e) { if (same(e.name, from)) e.name = to; });
    st.entries = merge([], st.entries);
  }

  // Sorted board. mode 'best' or 'today' (today only counts entries from that day).
  function board(st, mode, day) {
    var list = st.entries.map(function (e) {
      return { name: e.name, score: mode === 'today' ? (e.day === day ? e.today : 0) : e.best };
    }).filter(function (e) { return e.score > 0; });
    return list.sort(function (a, b) { return b.score - a.score || (a.name < b.name ? -1 : 1); });
  }

  // Link fragment: lb=<game>&d=YYYY-MM-DD&s=Name.best.today~Name.best.today
  // Each entry's "today" belongs to that entry's own day; only entries from the
  // link's day keep it, older daily scores travel as 0.
  function encode(game, st, day) {
    var s = st.entries.slice().sort(function (a, b) { return b.best - a.best; }).slice(0, 40).map(function (e) {
      var name = encodeURIComponent(e.name).replace(/\./g, '%2E').replace(/~/g, '%7E');
      return name + '.' + e.best.toString(36) + '.' + (e.day === day ? e.today : 0).toString(36);
    }).join('~');
    return 'lb=' + encodeURIComponent(game) + '&d=' + day + '&s=' + s;
  }
  // Reads a fragment, a full link, or a whole pasted chat message.
  function decode(text) {
    text = String(text || '');
    var g = /[#&?]lb=([A-Za-z0-9_-]+)/.exec(text);
    var d = /[#&?]lb=[^#]*?&d=(\d{4}-\d{2}-\d{2})/.exec(text);
    var s = /[#&?]lb=[^#]*?&s=([^\s&#]*)/.exec(text);
    if (!g || !s) return null;
    var day = d ? d[1] : '';
    var entries = s[1].split('~').map(function (part) {
      var bits = part.split('.');
      if (bits.length !== 3) return null;
      var name;
      try { name = decodeURIComponent(bits[0]); } catch (e) { return null; }
      return { name: name, best: parseInt(bits[1], 36), today: parseInt(bits[2], 36), day: day };
    }).filter(Boolean);
    return { game: g[1], day: day, entries: merge([], entries) };
  }

  function short(n) {
    if (n < 1e4) return n.toLocaleString('en');
    var units = ['', 'k', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
    var i = Math.min(units.length - 1, Math.floor(Math.log10(n) / 3));
    if (i === units.length - 1 && n >= 1e36) return n.toExponential(2).replace('+', '');
    var v = n / Math.pow(10, i * 3);
    return (v < 100 ? v.toFixed(1).replace(/\.0$/, '') : Math.round(v)) + units[i];
  }

  // ---------- how each game's score is read from its own save ----------
  function J(key) { try { return JSON.parse(localStorage.getItem(key)) || null; } catch (e) { return null; } }
  function N(key) { try { return Number(localStorage.getItem(key)) || 0; } catch (e) { return 0; } }
  function sum(obj, f) { var t = 0; for (var k in obj || {}) if (Object.prototype.hasOwnProperty.call(obj, k)) t += Number(f ? f(obj[k]) : obj[k]) || 0; return t; }
  function count(obj) { return Object.keys(obj || {}).length; }
  function dailyRun(game) { return function (day) { var s = J('daily.' + game); return s && s.scores ? s.scores[day] || 0 : 0; }; }
  function own(key, path) { return function (day) { var s = J(key), d = s && s[path]; return d && d.scores ? d.scores[day] || 0 : 0; }; }
  function stars(key, field) { return function () { var s = J(key); return s ? sum(s[field || 'stars']) : 0; }; }

  // Race boards (incremental games): the score is the total play time it took to
  // finish the game; the shortest time wins. The board keeps the highest score, so
  // a time is stored as RACE_BASE - seconds and shown as hh:mm:ss. Only time with
  // the game open and on screen counts. A run is timed only if it was seen from
  // its start (progress at most `fresh`); a save already under way when this
  // came in gets a time on its next new run. Progress that drops = a new run.
  var RACE_BASE = 1e7;
  function raceSeconds(score) { return score > 0 ? RACE_BASE - score : 0; }
  function clock(sec) {
    sec = Math.max(0, Math.round(sec));
    var h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s = sec % 60;
    return two(h) + ':' + two(m) + ':' + two(s); // hh:mm:ss
  }
  // Advances the race for one game. st: { t, last, at, ok, done, best } (saved). Returns st.
  function raceStep(st, progress, done, fresh, nowMs, visible) {
    st = st && typeof st === 'object' ? st : {};
    progress = Number(progress) || 0;
    if (st.ok == null || progress < (st.last || 0)) { st.ok = progress <= fresh && !done; st.t = 0; st.done = false; }
    var dt = st.at != null ? Math.min(10, Math.max(0, (nowMs - st.at) / 1000)) : 0;
    if (visible && st.ok && !st.done) st.t = (st.t || 0) + dt;
    if (st.ok && !st.done && done) {
      st.done = true;
      st.best = st.best ? Math.min(st.best, st.t) : st.t;
    }
    st.last = progress; st.at = nowMs;
    return st;
  }
  // ---------- this month's score (Leaderboard.season, see the top) ----------
  function monthOf(st, m) {
    if (st && st.m === m) return st;
    return { m: m, best: 0, stars: {}, points: {}, seen: st ? st.seen : undefined };
  }
  function seasonRound(st, m, r) {
    st = monthOf(st, m);
    if (r.level == null) st.best = Math.max(st.best, num(r.score));
    else if (r.points != null) st.points[r.level] = Math.max(st.points[r.level] || 0, num(r.points));
    else {
      var old = st.stars[r.level] || [0, 0], n = Math.min(3, num(r.stars)), secs = r.secs > 0 ? r.secs : 0;
      if (n > old[0] || (n && n === old[0] && secs && (!old[1] || secs < old[1]))) st.stars[r.level] = [n, secs];
    }
    return st;
  }
  // A score that only grows: what was added since the month began. A save that was started again counts from 0.
  function seasonGrow(st, m, score) {
    st = monthOf(st, m);
    if (st.seen != null) st.best += score >= st.seen ? score - st.seen : score;
    st.seen = score;
    return st;
  }
  function seasonScore(st, m) {
    st = monthOf(st, m);
    return Math.max(st.best, sum(st.points), starScore(Object.keys(st.stars).map(function (k) { return { stars: st.stars[k][0], secs: st.stars[k][1] }; })));
  }
  function month() { return dayKey().slice(0, 7); }
  function keepSeason(game, change) {
    var key = 'lb.month.' + game, old, next;
    try { old = localStorage.getItem(key); next = JSON.stringify(change(J(key))); if (next !== old) localStorage.setItem(key, next); } catch (e) { /* private mode */ }
  }

  // o: { key: save key, progress(save), done(save), fresh }
  function race(game, o, unit) {
    return {
      race: true, unit: unit,
      best: function () {
        var key = 'lb.finish.' + game, st = J(key), save = J(o.key), p = 0, d = false;
        try { p = save ? o.progress(save) : 0; d = !!(save && o.done(save)); } catch (e) { p = 0; d = false; }
        var visible = typeof document === 'undefined' || !document.hidden;
        var was = st && st.done;
        st = raceStep(st, p, d, o.fresh, Date.now(), visible);
        if (st.ok && st.done && !was) keepSeason(game, function (s) { return seasonRound(s, month(), { score: RACE_BASE - Math.max(1, Math.round(st.t)) }); });
        try { localStorage.setItem(key, JSON.stringify(st)); } catch (e) { /* private mode */ }
        return st.best ? Math.max(1, RACE_BASE - Math.max(1, Math.round(st.best))) : 0;
      },
      fmtBest: function (score) { return '⏱ ' + clock(raceSeconds(score)); }
    };
  }
  var FINISH = ['total play time to finish', 'total speltid till mål'];

  // ---------- daily runs where time counts ----------
  // Games with points: more points win, and equal points go to the faster round.
  // The board only sorts numbers, so the score is points * 10000 + seconds left of 9999.
  // Puzzles with one answer (timed()): the fastest first solve wins, stored like a race.
  var TIE = 1e4;
  function withTime(points, secs) {
    points = num(points);
    return points ? points * TIE + (TIE - 1 - Math.min(TIE - 1, Math.max(0, Math.round(secs == null ? TIE : secs)))) : 0;
  }
  function splitTime(score) {
    var secs = TIE - 1 - score % TIE;
    return { points: Math.floor(score / TIE), secs: secs >= TIE - 1 ? null : secs };
  }
  function minSec(sec) { sec = Math.max(0, Math.round(sec)); return sec >= 3600 ? clock(sec) : Math.floor(sec / 60) + ':' + two(sec % 60); }
  function scored(r, points, secs, unit) {
    r.today = function (day) { return withTime(points(day), secs(day)); };
    r.points = points;
    r.todayKind = 'points'; r.todayOwn = true;
    r.todayUnit = unit || ['points today', 'poäng idag'];
    r.fmtToday = function (s) { var t = splitTime(s); return short(t.points) + (t.secs == null ? '' : ' · ⏱ ' + minSec(t.secs)); };
    return r;
  }
  // Shared daily run (shared/daily.js) that keeps { scores, times } per day.
  function daily(game, r) {
    return scored(r, dailyRun(game), function (day) { var s = J('daily.' + game); return s && s.times ? s.times[day] : null; });
  }
  // secs(day): seconds for that day's puzzle, 0 when it is not solved.
  function timed(r, secs) {
    r.today = function (day) { var t = secs(day); return t > 0 ? RACE_BASE - Math.min(RACE_BASE - 1, Math.max(1, Math.round(t))) : 0; };
    r.todayKind = 'time'; r.todayOwn = true;
    r.todayUnit = ['fastest today', 'snabbast idag'];
    r.fmtToday = function (s) { return '⏱ ' + minSec(raceSeconds(s)); };
    return r;
  }
  function clockOf(game) { return function (day) { var s = J('clock.' + game); return s && s.day === day && s.done ? s.secs : 0; }; }
  // Stars first, and equal stars go to the lowest total time (24 Dec 2026).
  // Stored as stars * STAR + tenths of a second left of STAR - 1. Older scores were plain
  // stars, so below STAR: any new score passes them, and a player's own is replaced the next
  // time they open the game.
  var STAR = 1e6, SLOWEST = 600; // seconds a level counts as when it has no time
  function starScore(rows) { // rows: [{ stars, secs }], one per level
    var stars = 0, tenths = 0;
    rows.forEach(function (r) {
      var n = Math.min(3, num(r.stars));
      if (!n) return;
      stars += n;
      tenths += Math.round(10 * (r.secs > 0 ? Math.min(SLOWEST, r.secs) : SLOWEST));
    });
    return stars ? stars * STAR + STAR - 1 - Math.min(STAR - 1, tenths) : 0;
  }
  function splitStars(score) {
    return score < STAR ? { stars: score, secs: null } : { stars: Math.floor(score / STAR), secs: (STAR - 1 - score % STAR) / 10 };
  }
  // The save of a level game with expert mode: `levels` ordinary levels and `extra` that only
  // experts get, 3 stars each. The stars in s.expert (harder copies of the ordinary levels, gone
  // since 24 Dec) do not count. The lists are arrays, or objects keyed by level from 0.
  function levelScore(s, levels, extra) {
    if (!s) return 0;
    var rows = [], add = function (stars, times, n) { for (var i = 0; i < n; i++) rows.push({ stars: (stars || {})[i], secs: (times || {})[i] }); };
    add(s.stars, s.times, levels);
    add(s.extra, s.extraTimes, extra);
    return starScore(rows);
  }
  // If a game gets more levels, change its numbers in READERS too.
  function brain(game, levels, extra) {
    return { brain: true, starTime: true, max: 3 * (levels + extra), unit: ['most stars, then the fastest total time', 'flest stjärnor, sedan snabbast totaltid'],
      best: function () { return levelScore(J(game + '.v1'), levels, extra); },
      fmtBest: function (score) { var t = splitStars(score); return t.stars + ' ⭐' + (t.secs == null ? '' : ' · ⏱ ' + minSec(t.secs)); } };
  }

  // Games with stars per level by id and best times from shared/leveltime.js (25 Dec 2026).
  // A time counts only if it was made with the stars the player has now.
  function starTimes(game, max, read) {
    var r = brain(game, 0, 0);
    r.brain = false; r.max = max;
    r.best = function () {
      var have = read() || {}, times = J(game + '.times') || {};
      return starScore(Object.keys(have).map(function (id) {
        var n = Math.min(3, num(have[id])), t = times[id];
        return { stars: n, secs: t && t.s === n ? t.t : 0 };
      }));
    };
    return r;
  }
  function leastWaiting(r) { r.waiting = true; r.unit = ['most stars, then the least waiting', 'flest stjärnor, sedan minst väntan']; return r; }
  function withToday(r, today) { r.today = today; return r; }
  function starsIn(key, field) { return function () { var s = J(key); return s && s[field || 'stars']; }; }

  // unit: [english, swedish]. best(): the score now (the board keeps the highest seen).
  var READERS = {
    'antbridge':       starTimes('antbridge', 48, starsIn('antbridge.v1')),
    'rice-chessboard':  race('rice-chessboard', { key: 'peasantsBargain.save.v1', fresh: 1, progress: function (s) { return s.claimed; }, done: function (s) { return s.finished || s.claimed >= 64; } }, FINISH),
    'cottoncandy':     daily('cottoncandy', { dailyIsBest: true, unit: ['points', 'poäng'], best: function () { return N('cc.best'); } }),
    'mazerunner':      { brain: true, unit: ['points', 'poäng'], best: function () { var s = J('mj.save'); return s ? s.best : 0; } },
    'find-dermot':     { unit: ['points', 'poäng'], best: function () { return N('findDermot.best'); } },
    // The two phone party games, played alone (25 Dec): the best run of 8 hunts, and of 15 clues
    'find-dermot-2':   { unit: ['points', 'poäng'], best: function () { var s = J('find-dermot-2.v1'); return s ? s.best : 0; } },
    'udda-ut':         { brain: true, unit: ['points', 'poäng'], best: function () { var s = J('udda-ut.v1'); return s ? s.best : 0; } },
    'sheepfarmer':      race('sheepfarmer', { key: 'fleeceToFortune.save.v1', fresh: 100, progress: function (s) { return s.earned; }, done: function (s) { return s.earned >= 1e11; } }, FINISH),
    'fossiljakt':      { unit: ['stars', 'stjärnor'], best: function () { var s = J('fossiljakt.save.v1'); return s ? sum(s.col, function (e) { return e.best; }) : 0; } },
    'recyclingsorter': daily('recyclingsorter', starTimes('recyclingsorter', 60, starsIn('recyclingsorter.v1'))),
    'rewilding':       { grow: true, unit: ['BP earned', 'BP intjänat'], best: function () { var s = J('rewild-save-v1'); return s ? s.earned : 0; } },
    'sandcastle':      { grow: true, unit: ['days', 'dagar'], best: function () { var s = J('beforeTheTide.v1'); return s ? s.bestDay : 0; } },
    'alembictwo':       race('alembictwo', { key: 'alembicWorks2.save.v1', fresh: 0, progress: function (s) { return count(s.known) - 4; }, done: function (s) { return s.won; } }, FINISH),
    'hanoi':            race('hanoi', { key: 'goldenDiscs.save.v1', fresh: 100, progress: function (s) { return s.moves; }, done: function (s) { return s.finished; } }, FINISH),
    'queensgarden':    timed(starTimes('queensgarden', 144, starsIn('queensGarden.save.v1', 'solved')), clockOf('queensgarden')),
    // The daily race: total time, 30 s added per hint (R.raceTotal in loshu/js/rules.js).
    'loshu':           timed({ brain: true, unit: ['stars', 'stjärnor'], best: function () { var s = J('riverTurtle.save.v1'); return s ? sum(s.stars) + 3 * (s.expert || 0) : 0; } },
                         function (day) { var s = J('riverTurtle.save.v1'), e = s && s.race && s.race[day]; return e && e.done ? ((e.ms || 0) + (e.hints || 0) * 30000) / 1000 : 0; }),
    // Brain games (22 Dec)
    'oddmachine':      brain('oddmachine', 30, 6),
    'marketscales':    brain('marketscales', 30, 6),
    'steppingstones':  brain('steppingstones', 30, 6),
    'nightbus':        brain('nightbus', 24, 6),
    'caferegulars':    brain('caferegulars', 24, 6),
    'quilt':           brain('quilt', 80, 6),
    'bridges':         timed(starTimes('bridges', 108, starsIn('lamplighter.save.v1')), clockOf('bridges')),
    'labyrinth':       timed(starTimes('labyrinth', 126, function () {
                         var s = J('daedalus.save.v1'), b = s && s.best || {}, o = {};
                         Object.keys(b).forEach(function (id) { o[id] = b[id] && b[id].stars; });
                         return o;
                       }), clockOf('labyrinth')),
    'ferrytales':      timed(starTimes('ferrytales', 108, starsIn('ferryTales.save.v1')), clockOf('ferrytales')),
    'scoops':          daily('scoops', { dailyIsBest: true, unit: ['points', 'poäng'], best: function () { return N('scoops.best'); } }),
    'poppost':         daily('poppost', { dailyIsBest: true, unit: ['points in a day', 'poäng på en dag'], best: function () { var s = J('pp.run'); return s ? s.best : 0; } }),
    'flapjacks':       daily('flapjacks', { dailyIsBest: true, unit: ['points', 'poäng'], best: function () { var s = J('fj.best'); return s ? s.score : 0; } }),
    'jamjar':          { unit: ['points', 'poäng'], best: function () { return N('jj.best'); } },
    'sockline':        { brain: true, unit: ['points', 'poäng'], best: function () { var s = J('sockline.save'); return s ? s.best : 0; } },
    // Daily window: today's board ranks fewest swipes (score = (10 - swipes) * 1000 + tenths of a second left),
    // so it is kept apart from the points board and shown as swipes.
    'squeakypeek':     { unit: ['points', 'poäng'], todayUnit: ['fewest swipes', 'minst antal drag'], todayOwn: true, best: function () { return N('sp.best'); }, today: dailyRun('squeakypeek'),
      fmtToday: function (s) { var used = 10 - Math.floor(s / 1000); return '🧽 ' + used + ' · ' + ((s % 1000) / 10).toFixed(1) + ' s'; } },
    'dumplings':       daily('dumplings', { dailyIsBest: true, unit: ['coins', 'mynt'], best: function () { var s = J('pleat.best'); return s ? s.total : 0; } }),
    'picnic':          scored({ dailyIsBest: true, unit: ['points', 'poäng'], best: function () { var s = J('picnicpack-v1'); return s ? s.best : 0; } }, own('picnicpack-v1', 'daily'),
                         function (day) { var s = J('picnicpack-v1'); return s && s.daily && s.daily.times ? s.daily.times[day] : null; }),
    'spiceshelf':      timed({ grow: true, unit: ['shelves sorted', 'hyllor sorterade'], best: function () { var s = J('spiceshelf.v1'); return s ? s.level - 1 : 0; } }, clockOf('spiceshelf')),
    'trickle':         { unit: ['stars', 'stjärnor'], best: function () { var s = J('trickle.v1'); return s ? sum(s.best) + (s.dew || 0) : 0; } },
    'loppis':          timed(brain('loppis', 30, 6), clockOf('loppis')),
    // Merge, tile match and kitchen (24 Dec): shared/levelkit.js saves the stars and times
    'boobreakfast':    daily('boobreakfast', brain('boobreakfast', 30, 6)),
    'handsfull':       daily('handsfull', brain('handsfull', 30, 6)),
    'gravytrain':      daily('gravytrain', brain('gravytrain', 30, 6)),
    'greaseglory':     daily('greaseglory', brain('greaseglory', 30, 6)),
    'lootbehold':      daily('lootbehold', brain('lootbehold', 30, 6)),
    'outtolaunch':     daily('outtolaunch', brain('outtolaunch', 30, 6)),
    // Sports (25 Dec), same frame
    'nothingbutnest':  daily('nothingbutnest', brain('nothingbutnest', 30, 6)),
    'gnomeadvantage':  daily('gnomeadvantage', brain('gnomeadvantage', 30, 6)),
    'airmoose':        daily('airmoose', brain('airmoose', 30, 6)),
    'croft':           { grow: true, unit: ['coins earned', 'mynt intjänat'], best: function () { var s = J('thimblecroft-v1'); return s && s.stats ? s.stats.coinsEarned : 0; } },
    'pebblelane':      timed({ grow: true, unit: ['cases solved', 'fall lösta'], best: function () { var s = J('pebblelane.v1'); return s && s.stats ? s.stats.won : 0; } }, clockOf('pebblelane')),
    'hedgelight':      { unit: ['points', 'poäng'], best: function () { var s = J('hedgelight-v1'); return s ? s.best : 0; }, today: own('hedgelight-v1', 'daily') },
    'burrow':          daily('burrow', { dailyIsBest: true, unit: ['points', 'poäng'], best: function () { var s = J('burrow-v1'); return s && s.profile ? s.profile.best : 0; } }),
    'drawbridge':      daily('drawbridge', leastWaiting(starTimes('drawbridge', 90, starsIn('drawbridgeRush.v1')))), // a shift always lasts as long, so its time is the waiting
    'oneplank':        withToday(starTimes('oneplank', 108, starsIn('oneplank.v1')), own('oneplank.v1', 'daily')),
    // Ice Road: stars on the lakes; the daily lake has its own points board (1000 per season + coins left x10)
    'iceroad':         daily('iceroad', starTimes('iceroad', 48, starsIn('iceroad.v1'))),
    // Eat and grow, and tower defence (23 Dec)
    'dustbunny':       { unit: ['points', 'poäng'], best: function () { var s = J('dustbunny.v1'); return s ? s.best : 0; } },
    'fishinafish':     { unit: ['points', 'poäng'], best: function () { var s = J('fishinafish.v1'); return s ? s.best : 0; } },
    'chillhill':       { unit: ['points', 'poäng'], best: function () { var s = J('chillhill.v1'); return s ? s.best : 0; } },
    'beatthegrumps':   { unit: ['points', 'poäng'], best: function () { var s = J('beatthegrumps.v1'); return s ? s.points : 0; } },
    // Stupid prototypes (19 Dec)
    'whoflops':        starTimes('whoflops', 180, starsIn('whoflops.v1')),
    'yeetteeth':       starTimes('yeetteeth', 96, starsIn('yeetteeth.v1')),
    // Racing games (23 Dec): laps survived, or points added up over the levels (racekit.js saves them)
    'backseatgrandma': { unit: ['laps', 'varv'], best: function () { var s = J('backseatgrandma.v1'); return s ? s.best : 0; } },
    'soupdelivery':    { unit: ['points', 'poäng'], best: function () { var s = J('soupdelivery.v1'); return s ? s.points : 0; } },
    'drawtheline':     { unit: ['points', 'poäng'], best: function () { var s = J('drawtheline.v1'); return s ? s.points : 0; } },
    // Sports and merge games (23 Dec): points added up over the levels (playkit.js saves them), or the best round
    'puttitthere':     { unit: ['points', 'poäng'], best: function () { var s = J('puttitthere.v1'); return s ? s.points : 0; } },
    'bellycurling':    { unit: ['points', 'poäng'], best: function () { var s = J('bellycurling.v1'); return s ? s.points : 0; } },
    'littlebigbang':   { unit: ['points', 'poäng'], best: function () { var s = J('littlebigbang.v1'); return s ? s.best : 0; } },
    'moomeetsquack':   { unit: ['points', 'poäng'], best: function () { var s = J('moomeetsquack.v1'); return s ? s.best : 0; } },
    // Two-player duels and card games (23 Dec): points against the computer added up over the levels, or the best round
    'knockitoff':      { unit: ['points', 'poäng'], best: function () { var s = J('knockitoff.v1'); return s ? s.points : 0; } },
    'sofasogood':      { unit: ['points', 'poäng'], best: function () { var s = J('sofasogood.v1'); return s ? s.points : 0; } },
    'goingup':         { unit: ['points', 'poäng'], best: function () { var s = J('goingup.v1'); return s ? s.points : 0; } },
    'royalflush':      { unit: ['points', 'poäng'], best: function () { var s = J('royalflush.v1'); return s ? s.best : 0; } },
    // Bomb maze party games (26 Dec, shared/mazekit): the best run alone against the computer players, no highest score
    'kernelpanic':     { unit: ['points', 'poäng'], best: function () { var s = J('kernelpanic.v1'); return s ? s.best : 0; } },
    'todyefor':        { unit: ['points', 'poäng'], best: function () { var s = J('todyefor.v1'); return s ? s.best : 0; } },
    // Endless highscore games (25 Dec, shared/endless.js): the best round, no highest score
    'hedgehogpinball': daily('hedgehogpinball', { unit: ['points', 'poäng'], best: function () { var s = J('hedgehogpinball.v1'); return s ? s.best : 0; } }),
    'slothinahurry':   daily('slothinahurry', { unit: ['points', 'poäng'], best: function () { var s = J('slothinahurry.v1'); return s ? s.best : 0; } }),
    'cattower':        daily('cattower', { unit: ['points', 'poäng'], best: function () { var s = J('cattower.v1'); return s ? s.best : 0; } }),
    // Word, bubble and dice games (25 Dec, shared/endless.js)
    'shorething':       daily('shorething', { unit: ['points', 'poäng'], best: function () { var s = J('shorething.v1'); return s ? s.best : 0; } }),
    'bubblesqueak':     daily('bubblesqueak', { unit: ['points', 'poäng'], best: function () { var s = J('bubblesqueak.v1'); return s ? s.best : 0; } }),
    'paradice':         daily('paradice', { unit: ['points', 'poäng'], best: function () { var s = J('paradice.v1'); return s ? s.best : 0; } }),
    'dayforknight':      daily('dayforknight', { unit: ['points', 'poäng'], best: function () { var s = J('dayforknight.v1'); return s ? s.best : 0; } }),
    'icetomeetyou':      daily('icetomeetyou', { unit: ['points', 'poäng'], best: function () { var s = J('icetomeetyou.v1'); return s ? s.best : 0; } }),
    'fauxpaws':          daily('fauxpaws', { unit: ['points', 'poäng'], best: function () { var s = J('fauxpaws.v1'); return s ? s.best : 0; } }),
    'doorsandsnores':    daily('doorsandsnores', { unit: ['points', 'poäng'], best: function () { var s = J('doorsandsnores.v1'); return s ? s.best : 0; } }),
    // Snake, Minesweeper and maze chase with a twist (26 Dec, shared/endless.js)
    'congatulations': daily('congatulations', { unit: ['points', 'poäng'], best: function () { var s = J('congatulations.v1'); return s ? s.best : 0; } }),
    'bearminimum': daily('bearminimum', { unit: ['points', 'poäng'], best: function () { var s = J('bearminimum.v1'); return s ? s.best : 0; } }),
    'crumbsafterdark': daily('crumbsafterdark', { unit: ['points', 'poäng'], best: function () { var s = J('crumbsafterdark.v1'); return s ? s.best : 0; } }),
    // Falling bags, crossing the road and space rocks with a twist (26 Dec, shared/endless.js)
    'bankholiday': daily('bankholiday', { unit: ['points', 'poäng'], best: function () { var s = J('bankholiday.v1'); return s ? s.best : 0; } }),
    'allinonebasket': daily('allinonebasket', { unit: ['points', 'poäng'], best: function () { var s = J('allinonebasket.v1'); return s ? s.best : 0; } }),
    'milkywash': daily('milkywash', { unit: ['points', 'poäng'], best: function () { var s = J('milkywash.v1'); return s ? s.best : 0; } }),
    'sneezerocket':    { unit: ['points', 'poäng'], best: function () { var s = J('sneezerocket.v1'); return s ? s.best : 0; } }
  };

  // The most stars there are in the other star games (a new level there: change it here too, tests/leaderboard.test.js checks).
  var MAX_STARS = { fossiljakt: 48, loshu: 432, trickle: 108 };
  // [stars won, stars there are], or null for a game without stars. For the "Stars left" filter.
  function starsOf(game) {
    var g = READERS[game], max = g && (g.max || MAX_STARS[game]), have;
    if (!max) return null;
    have = game === 'trickle' ? sum((J('trickle.v1') || {}).best) : g.best(); // its dewdrops are no stars
    return [Math.min(max, g.starTime ? splitStars(have).stars : num(have)), max];
  }
  // How the scores are shown: 'race', 'star' or a unit. The arcade does the same with it (scoreText in its js/store.js).
  function kindOf(game) { var g = READERS[game]; return !g ? '' : g.race ? 'race' : g.starTime ? 'star' : g.unit[0]; }

  // ---------- how good is that? ----------
  var PERCENT_FROM = 10;  // other players needed before a percentage says anything
  var SEEDED = ['puffinator', 'anthrax', 'vecnapal']; // made-up guests on the older boards
  var SHOWN = 50;         // rows the mailbox sends; a full list hides everyone below it

  // Everyone else's scores from a world board, highest first: { list: [{ name, score }], cut }.
  // cut: the board is full, so players below its last row are missing.
  function others(b, mode, name) {
    b = b || {};
    var rows = (mode === 'today' ? b.today && b.today.list : b.best) || [];
    var you = (b.you || {})[mode] || 0, me = cleanName(name).toLowerCase();
    var known = rows.filter(function (e, i) {
      var n = cleanName(e.name).toLowerCase();
      return i !== you - 1 && n !== me && SEEDED.indexOf(n) < 0;
    });
    var all = b.others && b.others[mode]; // newer mailbox: every score, no names
    if (!Array.isArray(all)) return { list: known, cut: rows.length >= SHOWN };
    return { cut: !!b.others.cut, list: all.map(function (s) {
      var hit = known.filter(function (e) { return e.score === s; })[0];
      return { name: hit ? cleanName(hit.name) : '', score: s };
    }) };
  }

  // Where `score` stands among the others.
  function standing(o, score) {
    var list = o.list.slice().sort(function (a, b) { return b.score - a.score; }), n = list.length;
    var ahead = list.filter(function (e) { return e.score > score; });
    var level = list.filter(function (e) { return e.score === score; }).length;
    var half = n ? list[Math.floor(n / 2)].score : 0; // reach this and at least half are level or behind
    return {
      n: n, ahead: ahead.length, level: level, behind: n - ahead.length - level, cut: o.cut,
      place: ahead.length + 1, next: ahead.length ? ahead[ahead.length - 1] : null,
      half: n >= 4 && score < half ? half : 0,
      percent: n >= PERCENT_FROM && !o.cut ? Math.floor(100 * (n - ahead.length - level) / n) : null
    };
  }
  // The top 10% (with fewer than 20 players that is first place).
  function topTenth(st) { return st.n > 0 && st.place <= Math.max(1, Math.floor((st.n + 1) / 10)); }

  // The words. o: { word: 'smart' | 'fast' | 'good', today, sv }.
  function verdict(st, o) {
    var sv = o.sv, day = o.today ? (sv ? ' idag' : ' today') : '';
    var than = { smart: ['Smarter than ', 'Smartare än '], fast: ['Faster than ', 'Snabbare än '], good: ['Better than ', 'Bättre än '] }[o.word][sv ? 1 : 0];
    var top = { smart: ['Smartest', 'Smartast'], fast: ['Fastest', 'Snabbast'], good: ['Best', 'Bäst'] }[o.word][sv ? 1 : 0];
    if (!st.n) return sv ? 'Först ut' + day + '! Du sätter ribban.' : 'First one here' + day + '! You set the mark.';
    if (st.cut) return sv ? 'Plats ' + st.place + ' i världen' + day : 'Number ' + st.place + ' in the world' + day;
    if (!st.ahead && !st.level) return top + (sv ? ' av ' + (st.n + 1) + ' spelare' : ' of ' + (st.n + 1) + ' players') + day;
    if (!st.ahead) return sv ? 'Delad förstaplats' + day + ' med ' + st.level + (st.level === 1 ? ' annan' : ' andra') : 'Shared first place' + day + ' with ' + st.level + (st.level === 1 ? ' other' : ' others');
    if (!st.behind) return (sv ? 'Plats ' + st.place + ' av ' + (st.n + 1) : 'Number ' + st.place + ' of ' + (st.n + 1)) + day;
    if (st.percent != null) return st.percent ? than + st.percent + (sv ? ' % av spelarna' : '% of players') + day
      : (sv ? 'Plats ' + st.place + ' av ' + (st.n + 1) : 'Number ' + st.place + ' of ' + (st.n + 1)) + day;
    return than + st.behind + (sv ? ' av ' + st.n + ' andra spelare' : ' of ' + st.n + ' other players') + day;
  }

  var api = {
    others: others, standing: standing, topTenth: topTenth, verdict: verdict, PERCENT_FROM: PERCENT_FROM,
    withTime: withTime, splitTime: splitTime, minSec: minSec, timed: timed,
    starScore: starScore, splitStars: splitStars, levelScore: levelScore,
    dayKey: dayKey, cleanName: cleanName, firstPlace: firstPlace, fresh: fresh, merge: merge, record: record, rename: rename,
    board: board, encode: encode, decode: decode, short: short, READERS: READERS, MAX_STARS: MAX_STARS, starsOf: starsOf, kindOf: kindOf,
    seasonRound: seasonRound, seasonGrow: seasonGrow, seasonScore: seasonScore, raceStep: raceStep, raceSeconds: raceSeconds, clock: clock, RACE_BASE: RACE_BASE
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  // ---------- browser ----------
  var doc = root.document;
  var GAME = (/\/([^\/]+)\/(index\.html)?$/.exec(root.location.pathname) || [])[1] || '';
  // A page can bring its own reader (root.LeaderboardReader), so that its name is in no list here. With secret: true
  // its first places and scores stay on its own page: no trophy, no picture and no link to share.
  if (GAME && root.LeaderboardReader && !READERS[GAME]) READERS[GAME] = root.LeaderboardReader;
  var R = READERS[GAME] || {};
  var pending = {}; // scores sent with submit() before the name is set
  var seen = null;  // scores at the last poll, to spot the end of a round

  function sv() { return /^sv/i.test(doc.documentElement.lang || ''); }
  function T(en, svText) { return sv() ? svText : en; }
  function unit() { return ((mode === 'today' && R.todayUnit) || R.unit || ['points', 'poäng'])[sv() ? 1 : 0]; }
  function fmt(score) {
    if (mode === 'today' && R.fmtToday) return R.fmtToday(score);
    if (mode !== 'today' && R.fmtBest) return R.fmtBest(score);
    return short(score);
  }
  // A race game's old friend board held points, not times: start it again.
  function load(game) {
    try { var s = JSON.parse(localStorage.getItem('lb.' + game)); if (s && s.entries && (!R.race || s.race === 2)) return s; } catch (e) { /* fresh */ }
    var f = fresh();
    if (R.race) f.race = 2; // 2 = finish times (1 held milestone times)
    return f;
  }
  function store(game, st) { try { localStorage.setItem('lb.' + game, JSON.stringify(st)); } catch (e) { /* private mode */ } }
  function getName() { try { return localStorage.getItem('lb.name') || ''; } catch (e) { return ''; } }
  function setName(n) { try { localStorage.setItem('lb.name', n); } catch (e) { /* private mode */ } }
  function title() {
    var t = (doc.title || GAME).split(/\s[·|–—-]\s/)[0].trim();
    return t || GAME;
  }
  function el(tag, cls, text) { var e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  // Reads the game's save and records the player's score. The first score gives a
  // new player a name.
  function poll() {
    if (!GAME) return;
    var best = 0, today = 0, day = dayKey();
    try { best = num(R.best ? R.best() : 0); } catch (e) { best = 0; }
    try { today = num(R.today ? R.today(day) : 0); } catch (e) { today = 0; }
    best = Math.max(best, pending.best || 0);
    if (pending.day === day) today = Math.max(today, pending.today || 0);
    if (today > 0 && root.Mailbox && root.Mailbox.dailyDone) root.Mailbox.dailyDone();
    try { if (R.dailyIsBest) best = Math.max(best, num(R.points(day))); } catch (e) { /* no daily */ }
    if (!R.todayOwn) best = Math.max(best, today);
    if (R.grow) keepSeason(GAME, function (st) { return seasonGrow(st, day.slice(0, 7), best); });
    var name = getName(), st = load(GAME);
    // Races have no score until they are finished: a minute of play counts as a game there.
    var raced = R.race && (J('lb.finish.' + GAME) || {}).t >= 60;
    if (!name && (best > 0 || today > 0 || raced) && root.Mailbox) name = root.Mailbox.nameMe();
    if (!name) {
      pending.best = best; pending.today = today; pending.day = day; refreshDot(best > 0);
      seen = { best: best, today: today, day: day };
      return;
    }
    // The name was changed in another game or in the planner: move this game's scores along.
    if (st.me && st.me !== name) rename(st, st.me, name);
    st.me = name;
    var before = st.entries.filter(function (e) { return same(e.name, name); })[0], from = before ? before.best : 0;
    var beat = record(st, name, best, today, day);
    if (beat) doc.dispatchEvent(new CustomEvent('vb-beat', { detail: { from: from, to: best } })); // for shared/arcadestats.js and shared/record.js
    store(GAME, st);
    refreshDot(false);
    // A score that went up means a round just ended: count it, and tell the world board.
    if (seen && (best > seen.best || (today > seen.today && day === seen.day)) && root.Mailbox) root.Mailbox.finished(true);
    seen = { best: best, today: today, day: day };
    checkVs(best);
    sendWorld(name, best, today, day, seasonScore(J('lb.month.' + GAME), day.slice(0, 7)));
    // The comparison after a round says it already, and the toast would cover its buttons.
    // With starTime nearly every round is a new best, and the next one is already on the clock.
    // shared/record.js cheers when the round is over, so this is only for scores that grow all the time.
    var shown = doc.querySelector('.lb-cmp');
    if (beat && !R.starTime && (R.grow || !root.PersonalRecord) && !(shown && shown.offsetParent)) toast(T('🏆 New best! Tap 🏆 to share it.', '🏆 Nytt rekord! Tryck på 🏆 och dela.'));
  }

  // How a round went, for this month's score (see the top).
  // The event is for shared/battle.js and shared/record.js: a round is over.
  function season(r) {
    if (GAME) doc.dispatchEvent(new CustomEvent('vb-round', { detail: r }));
    if (GAME) keepSeason(GAME, function (st) { return seasonRound(st, month(), r); });
  }

  // For games whose score is not in their save.
  function submit(game, score, isToday) {
    if (game !== GAME) return;
    score = num(score);
    pending.best = Math.max(pending.best || 0, score);
    if (root.Mailbox) root.Mailbox.finished(); // play count
    season({ score: score });
    if (isToday) { pending.day = dayKey(); pending.today = Math.max(pending.today || 0, score); }
    poll();
  }

  // ---------- look ----------
  var CSS = '' +
    '.lb-btn{position:fixed;z-index:9000;width:40px;height:40px;border-radius:50%;border:2px solid #fff;background:#ffcf4a;font-size:21px;line-height:1;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.35);padding:0;align-items:center;justify-content:center;opacity:.92}' +
    // Default look: a small tab on the screen edge, so it never sits on a game's own buttons.
    '.lb-btn.lb-edge{width:30px;height:44px;font-size:17px;border-radius:12px 0 0 12px;border-right:none;top:44%;right:0;padding-left:2px;text-align:center}' +
    '.lb-btn.lb-edge.lb-left{right:auto;left:0;border-radius:0 12px 12px 0;border-left:none;border-right:2px solid #fff;padding:0 2px 0 0}' +
    '.lb-btn .lb-dot{position:absolute;top:-2px;right:-2px;width:12px;height:12px;border-radius:50%;background:#e2483d;border:2px solid #fff;display:none}' +
    '.lb-btn.dot .lb-dot{display:block}' +
    '.lb-ov{position:fixed;inset:0;z-index:9100;background:rgba(15,15,25,.72);display:flex;align-items:center;justify-content:center;padding:12px;box-sizing:border-box;font:16px/1.35 system-ui,-apple-system,Segoe UI,sans-serif}' +
    '.lb-card{background:#fffdf7;color:#2b2622;border-radius:18px;width:100%;max-width:380px;max-height:92vh;overflow:auto;padding:16px;box-sizing:border-box;box-shadow:0 10px 40px rgba(0,0,0,.4)}' +
    '.lb-card h2{margin:0 34px 2px 0;font-size:20px}' +
    '.lb-sub{margin:0 0 10px;font-size:13px;opacity:.7}' +
    // Games style every <button> (and iPhones pad them), so undo that in here: it pushed the ✕ off its circle.
    '.lb-ov button{box-shadow:none;transform:none}' +
    '.lb-ov .lb-x{float:right;display:flex;align-items:center;justify-content:center;box-sizing:border-box;margin:0;padding:0;min-width:0;min-height:0;border:none;background:#eee5d8;border-radius:50%;width:32px;height:32px;font:18px/1 system-ui,sans-serif;letter-spacing:0;cursor:pointer;color:#2b2622}' +
    '.lb-tabs{display:flex;gap:6px;margin:6px 0 8px}' +
    '.lb-tabs button{flex:1;border:2px solid #e4d5bd;background:#fff;border-radius:999px;padding:6px;font:600 14px system-ui,sans-serif;cursor:pointer;color:#2b2622}' +
    '.lb-tabs button.on{background:#ffcf4a;border-color:#e0a81a}' +
    '.lb-tabs.lb-mode button{padding:4px;font-size:13px}' +
    '.lb-list{list-style:none;margin:0;padding:0}' +
    '.lb-list li{display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:10px;margin-bottom:4px;background:#f5efe4}' +
    '.lb-list li.me{background:#ffe9a8;font-weight:700}' +
    '.lb-list .lb-r{width:30px;text-align:center;font-size:18px}' +
    '.lb-list .lb-n{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.lb-list .lb-s{font-variant-numeric:tabular-nums;font-weight:700}' +
    '.lb-empty{text-align:center;padding:14px 6px;opacity:.75;font-size:14px}' +
    '.lb-wait{margin:0 0 8px;padding:8px 10px;border-radius:10px;background:#fff3cf;font-size:14px;overflow-wrap:anywhere}' +
    '.lb-row{display:flex;gap:6px;margin-top:10px}' +
    '.lb-row input{flex:1;min-width:0;font:600 16px system-ui,sans-serif;padding:8px 10px;border-radius:10px;border:2px solid #e4d5bd;background:#fff;color:#2b2622}' +
    '.lb-go{border:none;border-radius:12px;background:#2f9e6b;color:#fff;font:700 16px system-ui,sans-serif;padding:10px 14px;cursor:pointer}' +
    '.lb-go.wide{width:100%;margin-top:10px}' +
    '.lb-link{display:block;margin:10px auto 0;border:none;background:none;color:#6b5544;text-decoration:underline;font:13px system-ui,sans-serif;cursor:pointer}' +
    '.lb-paste{width:100%;box-sizing:border-box;margin-top:8px;min-height:60px;font:13px system-ui,sans-serif;border-radius:10px;border:2px solid #e4d5bd;padding:6px}' +
    '.lb-note{font-size:12px;opacity:.65;margin:10px 0 0;text-align:center}' +
    '.lb-cmp{box-sizing:border-box;width:100%;max-width:340px;margin:10px auto;padding:10px 12px;border-radius:14px;background:#fff3cf;color:#2b2622;font:14px/1.35 system-ui,-apple-system,Segoe UI,sans-serif;text-align:center}' +
    '.lb-cmp b{display:block;font-size:17px}' +
    '.lb-cmp span{display:block;margin-top:3px}' +
    '.lb-bar{position:relative;height:10px;margin:9px 4px 5px;border-radius:9px;background:linear-gradient(90deg,#e9b8a6 50%,#a9d8b0 50%)}' +
    '.lb-bar i{position:absolute;top:-4px;width:18px;height:18px;margin-left:-9px;border-radius:50%;background:#2b2622;border:3px solid #fff;box-sizing:border-box;box-shadow:0 1px 4px rgba(0,0,0,.4)}' +
    '.lb-cmp button{box-shadow:none!important;margin-top:6px;border:none;background:none;color:#7a4b00;text-decoration:underline;font:inherit;font-weight:700;cursor:pointer;min-height:32px;padding:0 8px}' +
    '.lb-toast{position:fixed;left:50%;bottom:70px;transform:translateX(-50%);z-index:9200;background:#2b2622;color:#fff;border-radius:999px;padding:8px 14px;font:600 14px system-ui,sans-serif;box-shadow:0 3px 12px rgba(0,0,0,.35);pointer-events:none;transition:opacity .5s;white-space:nowrap}';

  var btn = null, ov = null, mode = 'best', scope = 'world';
  function refreshDot(on) { if (btn) btn.classList.toggle('dot', !!on); }
  function toast(text) {
    var old = doc.querySelector('.lb-toast');
    if (old) old.remove();
    var t = el('div', 'lb-toast', text);
    doc.body.appendChild(t);
    setTimeout(function () { t.style.opacity = '0'; }, 2600);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 3200);
  }

  function shareLink() {
    var url = root.location.origin + root.location.pathname;
    return url + '#' + encode(GAME, load(GAME), dayKey());
  }
  // The player's best here, for the picture to share (shared/winshare.js): { score, text, title, link }, or null.
  // The link only carries the player and says who to beat.
  function mine() {
    if (!GAME || !READERS[GAME] || R.secret) return null;
    poll();
    var name = getName(), e = load(GAME).entries.filter(function (x) { return same(x.name, name); })[0];
    if (!e || !e.best) return null;
    return { score: e.best, text: showBest(GAME, e.best, sv()), title: title(),
      link: root.location.origin + root.location.pathname + '#' + encode(GAME, { entries: [e] }, dayKey()) + vs(name) };
  }
  function vs(name) { return '&vs=' + encodeURIComponent(name); }
  function vsKey() { return 'lb.vs.' + GAME; }
  // Has the player passed the friend whose link they opened? Tells winshare.js, which says so.
  function checkVs(best) {
    var v = J(vsKey());
    if (!v || v.won || !(best > v.best)) return;
    v.won = true;
    try { localStorage.setItem(vsKey(), JSON.stringify(v)); } catch (e) { return; }
    doc.dispatchEvent(new Event('vb-vs'));
  }
  function shareText() {
    var st = load(GAME), name = getName(), day = dayKey();
    var list = board(st, mode, day), me = -1;
    list.forEach(function (e, i) { if (name && e.name.toLowerCase() === name.toLowerCase()) me = i; });
    var head = '🏆 ' + title() + (mode === 'today' ? T(' · today', ' · idag') : '');
    var line = me >= 0
      ? T('I am #', 'Jag är #') + (me + 1) + T(' of ', ' av ') + list.length + ' · ' + fmt(list[me].score) + ((R.fmtToday && mode === 'today') || R.starTime ? '' : ' ' + unit())
      : '';
    return head + (line ? '\n' + line : '') + '\n' + T('Beat me and add your score:', 'Slå mig och lägg till din poäng:') + '\n' + shareLink();
  }
  function share(b) {
    if (mode === 'best' && root.WinShare) { var link = shareLink() + vs(getName()); if (mine()) { close(); root.WinShare.score(link); return; } }
    var text = shareText();
    var copied = function () { b.textContent = T('✓ Copied! Paste it in a chat', '✓ Kopierat! Klistra in i en chatt'); };
    if (navigator.share) navigator.share({ text: text }).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(text).then(copied, function () { root.prompt('Copy:', text); });
    else root.prompt('Copy:', text);
  }

  function importText(text) {
    var got = decode(text);
    if (!got || got.game !== GAME) return 0;
    var st = load(GAME), mine = getName();
    // Never let a link overwrite the player's own row.
    var others = got.entries.filter(function (e) { return !mine || e.name.toLowerCase() !== mine.toLowerCase(); });
    st.entries = merge(st.entries, others);
    store(GAME, st);
    return others.length;
  }

  // ---------- world board (through shared/mailbox.js) ----------
  var world = { data: null, at: 0, day: '', busy: false, failUntil: 0, sentAt: 0 };
  var SEND_EVERY = 60e3; // ms between world-board sends from one page
  function hasWorld() { return !!root.Mailbox; }
  // Race games keep their own record: the old one held milestone times.
  function sentKey() { return 'lb.sent.' + GAME + (R.race ? '.finish' : ''); }
  function getSent() { try { return JSON.parse(localStorage.getItem(sentKey())) || {}; } catch (e) { return {}; } }

  // A new answer from the world board. A first place goes on the trophy shelf.
  function takeWorld(b, day) {
    world.data = b; world.at = Date.now(); world.day = day;
    if (R.secret) return;
    var old = J('mb.first.' + GAME), first = firstPlace(b, old, Date.now());
    if (!first) return;
    first.title = title();
    try { localStorage.setItem('mb.first.' + GAME, JSON.stringify(first)); } catch (e) { return; }
    if (!old) toast(T('👑 Number one! Saved on your trophy shelf.', '👑 Etta! Sparat i din troféhylla.'));
  }

  // Sends the player's score when it beats what the world board already has from them.
  // season: this month's score.
  function sendWorld(name, best, today, day, season) {
    var M = root.Mailbox;
    if (!M || !M.live() || world.busy || Date.now() < world.failUntil) return;
    var sent = getSent();
    var better = best > (sent.best || 0) || (today > 0 && (sent.day !== day || today > (sent.today || 0))) ||
      season > (sent.month === day.slice(0, 7) ? sent.season || 0 : 0);
    if (!better && sent.name === name) return;
    if (!best && !today) return;
    // Idle games raise the score every few seconds. Sending each rise used up the
    // mailbox's limit per address, which then refused scores from every other game
    // on the same phone. So: at most one send a minute, plus one when the page is
    // hidden or closed (poll runs then), which carries the latest score.
    var hidden = !!(doc && doc.hidden);
    if (!hidden && Date.now() - world.sentAt < SEND_EVERY) return;
    world.sentAt = Date.now();
    world.busy = true;
    var now = JSON.stringify({ name: name, best: best, today: today, day: day, month: day.slice(0, 7), season: season });
    M.score(GAME, name, best, today, day, season).then(function (b) {
      try { localStorage.setItem(sentKey(), now); } catch (e) { /* private mode */ }
      takeWorld(b, day);
      if (ov && scope === 'world') open();
    }, function (err) {
      // Wait a minute before trying again (two if the mailbox said slow down).
      world.failUntil = Date.now() + (err && err.status === 429 ? 120e3 : 60e3);
      if (err && err.status === 400) {
        try { localStorage.setItem(sentKey(), now); } catch (e) { /* private mode */ }
      }
    }).then(function () { world.busy = false; });
  }

  // Fills `box` with the world board (cached for 20 seconds).
  function showWorld(box, day, name) {
    var draw = function (b) {
      box.innerHTML = '';
      var list = mode === 'today' ? (b.today && b.today.day === day ? b.today.list : []) : b.best;
      var you = (b.you || {})[mode === 'today' ? 'today' : 'best'] || 0;
      // The mailbox holds an unusual score back until a member of the arcade has looked at it.
      var waits = b.held && b.held[mode === 'today' ? 'today' : 'best'];
      if (waits) box.appendChild(el('p', 'lb-wait', T('⏳ Wow, ', '⏳ Wow, ') + fmt(waits) + T('! A score like that is checked by hand before it goes on the board.',
        '! Ett sådant resultat kollas för hand innan det hamnar på listan.')));
      box.appendChild(listEl(list || [], function (e, i) { return you ? i === you - 1 : !!name && cleanName(e.name).toLowerCase() === name.toLowerCase(); }));
      if (!list || !list.length) box.appendChild(el('p', 'lb-empty', mode === 'today'
        ? T('Nobody has a score today yet. Be the first!', 'Ingen har poäng idag än. Bli först!')
        : T('No scores yet. Be the first on the board!', 'Inga poäng än. Bli först på listan!')));
    };
    if (world.data && world.day === day && Date.now() - world.at < 20e3) { draw(world.data); return; }
    box.appendChild(el('p', 'lb-empty', T('Loading…', 'Laddar…')));
    root.Mailbox.board(GAME, day).then(function (b) {
      takeWorld(b, day);
      if (box.isConnected) draw(b);
    }, function () {
      box.innerHTML = '';
      box.appendChild(el('p', 'lb-empty', T('Could not reach the world board. Check your connection', 'Kunde inte nå världslistan. Kolla uppkopplingen') +
        (R.secret ? '.' : T(', or see 👥 Friends.', ', eller titta på 👥 Vänner.'))));
    });
  }

  // ---------- comparison after a round ----------
  function myScore(kind) {
    var day = dayKey(), v = 0;
    try { v = num(kind === 'today' ? (R.today ? R.today(day) : 0) : (R.best ? R.best() : 0)); } catch (e) { v = 0; }
    if (kind === 'today') return pending.day === day ? Math.max(v, pending.today || 0) : v;
    return Math.max(v, pending.best || 0);
  }
  // Resolves with the player's standing, or null when there is no score or no connection.
  function place(kind) {
    var day = dayKey(), score = myScore(kind);
    if (!score || !hasWorld()) return Promise.resolve(null);
    var got = world.data && world.day === day && Date.now() - world.at < 20e3 ? Promise.resolve(world.data)
      : root.Mailbox.board(GAME, day).then(function (b) { takeWorld(b, day); return b; });
    return got.then(function (b) {
      var st = standing(others(b, kind, getName()), score);
      st.score = score;
      return st;
    }, function () { return null; });
  }

  // What it takes to climb: the better half first, then the next player ahead.
  function nudge(st, kind) {
    if (st.cut || !st.next) return '';
    var who = cleanName(st.next.name) || T('the next player', 'nästa spelare');
    var timeGap = function (a, b) { return who + T(' was ', ' var ') + minSec(Math.max(1, a - b)) + T(' faster', ' snabbare'); };
    if (kind === 'today') {
      if (R.todayKind === 'time') return timeGap(raceSeconds(st.score), raceSeconds(st.next.score));
      if (R.todayKind !== 'points') return '';
      var me = splitTime(st.score), up = splitTime(st.next.score);
      if (me.points === up.points) return me.secs != null && up.secs != null ? timeGap(me.secs, up.secs) : '';
      return short(up.points - me.points) + T(' more points to catch ', ' poäng till för att nå ') + who;
    }
    if (R.race) return '';
    if (R.starTime) {
      var a = splitStars(st.score), b = splitStars(st.next.score), gap = b.stars - a.stars;
      if (!gap) return a.secs != null && b.secs != null ? timeGap(a.secs, b.secs) : '';
      return gap + (gap === 1 ? T(' more star', ' stjärna') : T(' more stars', ' stjärnor')) + T(' to catch ', ' till för att nå ') + who;
    }
    var u = R.unit[sv() ? 1 : 0];
    if (st.half) return short(st.half - st.score) + T(' more ', ' ') + u + T(' and you reach the ' + (R.brain ? 'smarter' : 'better') + ' half',
      ' till så är du i den ' + (R.brain ? 'smartare' : 'bättre') + ' halvan');
    return short(st.next.score - st.score) + T(' more ', ' ') + u + T(' to catch ', ' till för att nå ') + who;
  }

  // Fills `into` with the comparison. Calls then(standing or null) when it is done.
  function compare(into, kind, then) {
    kind = kind === 'today' ? 'today' : 'best';
    if (!into) return;
    var score = myScore(kind), old = into.querySelector('.lb-cmp');
    // Screens that redraw often may call this again and again.
    if (old && old.getAttribute('data-score') === String(score) && Date.now() - old.getAttribute('data-at') < 20e3) return;
    if (old) old.parentNode.removeChild(old);
    if (!score || !hasWorld()) { if (then) then(null); return; }
    poll();
    var box = el('div', 'lb-cmp', T('Comparing with other players…', 'Jämför med andra spelare…'));
    box.setAttribute('data-score', score); box.setAttribute('data-at', Date.now());
    into.appendChild(box);
    place(kind).then(function (st) {
      box.textContent = '';
      var time = kind === 'today' && R.fmtToday ? T('Today: ', 'Idag: ') + R.fmtToday(score) : '';
      if (!st) box.appendChild(el('span', '', (time ? time + '. ' : '') + T('Could not reach the other players right now.', 'Kunde inte nå de andra spelarna just nu.')));
      else {
        box.appendChild(el('b', '', verdict(st, { word: kind === 'today' && R.todayKind === 'time' ? 'fast' : R.brain ? 'smart' : 'good', today: kind === 'today', sv: sv() })));
        if (st.n > 1 && !st.cut) {
          var bar = el('div', 'lb-bar'), dot = el('i');
          dot.style.left = Math.round(100 * (st.behind + st.level / 2) / st.n) + '%';
          bar.appendChild(dot); box.appendChild(bar);
        }
        var up = nudge(st, kind);
        if (time) box.appendChild(el('span', '', time));
        if (up) box.appendChild(el('span', '', up));
        if (!getName()) {
          var join = el('button', '', T('Add your name so others are compared with you', 'Skriv ditt namn så jämförs andra med dig'));
          join.addEventListener('click', function () { mode = kind; open(); });
          box.appendChild(join);
        }
      }
      if (then) then(st);
    });
  }
  // For pop-ups built from an HTML string: put this in the text and the box fills itself.
  var slots = 0;
  function compareHtml(kind) {
    var id = 'lb-slot-' + (++slots), tries = 0;
    (function look() {
      var e = doc.getElementById(id);
      if (e) compare(e, kind); else if (tries++ < 60) setTimeout(look, 100);
    })();
    return '<div id="' + id + '"></div>';
  }

  function listEl(list, isMe) {
    var ol = el('ol', 'lb-list');
    list.slice(0, 50).forEach(function (e, i) {
      var li = el('li', isMe(e, i) ? 'me' : '');
      li.appendChild(el('span', 'lb-r', i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : String(i + 1)));
      var pet = e.pic && root.Mailbox && root.Mailbox.pet(e.pic, 28); // the player's picture
      if (pet) { pet.style.margin = '-4px 0'; li.appendChild(pet); }
      li.appendChild(el('span', 'lb-n', cleanName(e.name) + (e.cups ? ' 🏆' + (e.cups > 1 ? e.cups : '') : ''))); // weekly cups won
      li.appendChild(el('span', 'lb-s', fmt(e.score)));
      ol.appendChild(li);
    });
    return ol;
  }

  function close() { if (ov && ov.parentNode) ov.parentNode.removeChild(ov); ov = null; }
  function open() {
    close();
    world.sentAt = 0; // opening the board sends the latest score right away
    poll();
    var day = dayKey(), st = load(GAME), name = getName();
    ov = el('div', 'lb-ov');
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    var c = el('div', 'lb-card');
    ov.appendChild(c);
    var x = el('button', 'lb-x', '✕'); x.setAttribute('aria-label', T('Close', 'Stäng'));
    x.addEventListener('click', close);
    c.appendChild(x);
    c.appendChild(el('h2', '', '🏆 ' + title()));
    if (!hasWorld()) scope = 'friends'; else if (R.secret) scope = 'world';
    c.appendChild(el('p', 'lb-sub', (scope === 'world' ? T('Everyone who plays · ', 'Alla som spelar · ') : T('Friends leaderboard · ', 'Topplista med vänner · ')) + unit()));

    if (hasWorld() && !R.secret) {
      var scopes = el('div', 'lb-tabs');
      [['world', T('🌍 Everyone', '🌍 Alla')], ['friends', T('👥 Friends', '👥 Vänner')]].forEach(function (m) {
        var b = el('button', scope === m[0] ? 'on' : '', m[1]);
        b.addEventListener('click', function () { scope = m[0]; open(); });
        scopes.appendChild(b);
      });
      c.appendChild(scopes);
    }

    if (R.today) {
      var tabs = el('div', 'lb-tabs lb-mode');
      [['best', T('Best ever', 'Bästa någonsin')], ['today', T('📅 Today', '📅 Idag')]].forEach(function (m) {
        var b = el('button', mode === m[0] ? 'on' : '', m[1]);
        b.addEventListener('click', function () { mode = m[0]; open(); });
        tabs.appendChild(b);
      });
      c.appendChild(tabs);
    } else mode = 'best';

    if (scope === 'world') {
      var box = el('div', 'lb-world');
      c.appendChild(box);
      showWorld(box, day, name);
    } else {
      var list = board(st, mode, day);
      c.appendChild(listEl(list, function (e) { return !!name && e.name.toLowerCase() === name.toLowerCase(); }));
      if (!list.length) c.appendChild(el('p', 'lb-empty', mode === 'today'
        ? T('No scores today yet. Play today\'s run!', 'Inga poäng idag än. Spela dagens runda!')
        : T('No scores yet. Play a round, then share the board with friends.', 'Inga poäng än. Spela en runda och dela listan med vänner.')));
    }

    if (!name) {
      var row = el('div', 'lb-row');
      var inp = el('input'); inp.maxLength = 14; inp.placeholder = T('Your name', 'Ditt namn');
      var ok = el('button', 'lb-go', T('Join', 'Gå med'));
      var join = function () {
        var n = cleanName(inp.value);
        if (!n) { inp.focus(); return; }
        setName(n); pending = pending || {}; poll(); open();
      };
      ok.addEventListener('click', join);
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') join(); });
      row.appendChild(inp); row.appendChild(ok);
      c.appendChild(row);
      setTimeout(function () { inp.focus(); }, 50);
    } else {
      var sh = el('button', 'lb-go wide', T('📤 Share with friends', '📤 Dela med vänner'));
      sh.addEventListener('click', function () { share(sh); });
      if (!R.secret) c.appendChild(sh);
      var rn = el('button', 'lb-link', T('Playing as ', 'Du spelar som ') + name + T(' · change', ' · byt'));
      rn.addEventListener('click', function () {
        var n = cleanName(root.prompt(T('Your name', 'Ditt namn'), name) || '');
        if (!n) return;
        var s2 = load(GAME); rename(s2, name, n); s2.me = n; store(GAME, s2); setName(n); open();
      });
      c.appendChild(rn);
    }
    var pl = el('button', 'lb-link', T('Got a link from a friend? Paste it here', 'Fått en länk av en vän? Klistra in den här'));
    pl.addEventListener('click', function () {
      var ta = el('textarea', 'lb-paste'); ta.placeholder = T('Paste the message or link', 'Klistra in meddelandet eller länken');
      var go = el('button', 'lb-go wide', T('Add to my board', 'Lägg till i min lista'));
      go.addEventListener('click', function () {
        var n = importText(ta.value);
        if (n) open(); else go.textContent = T('That link is for another game', 'Länken hör till ett annat spel');
      });
      pl.parentNode.replaceChild(ta, pl); ta.parentNode.insertBefore(go, ta.nextSibling); ta.focus();
    });
    if (!R.secret) c.appendChild(pl);
    if (root.MoreGames && !R.secret) {
      var mg = el('button', 'lb-link', T('🎮 More games', '🎮 Fler spel'));
      mg.addEventListener('click', function () { close(); root.MoreGames.open(); });
      c.appendChild(mg);
    }
    c.appendChild(el('p', 'lb-note', scope === 'world'
      ? T('Your best score joins the world board by itself. Only your name, picture and score are shown.',
        'Ditt bästa resultat kommer med på världslistan av sig själv. Bara namn, bild och poäng visas.')
      : T('Friends scores stay on your phone. Share the link in a group chat: everyone who opens it is added.',
        'Vännernas poäng sparas på din telefon. Dela länken i en gruppchatt: alla som öppnar den läggs till.')));
    doc.body.appendChild(ov);
  }

  // Opening a shared link adds its scores and shows the board.
  function fromLink() {
    if (!/[#&]lb=/.test(root.location.hash)) return;
    // From a "Can you beat me?" picture: tell who to beat instead of opening the board.
    var who = /[#&]vs=([^&#]+)/.exec(root.location.hash), got = decode(root.location.hash), n;
    try { who = who ? cleanName(decodeURIComponent(who[1])) : ''; } catch (e) { who = ''; }
    n = importText(root.location.hash);
    var rival = who && got && got.game === GAME && !same(who, getName()) ? got.entries.filter(function (e) { return same(e.name, who) && e.best > 0; })[0] : null;
    history.replaceState(null, '', root.location.pathname + root.location.search);
    if (rival) {
      try { localStorage.setItem(vsKey(), JSON.stringify({ name: rival.name, best: rival.best })); } catch (e) { /* private mode */ }
      setTimeout(function () { doc.dispatchEvent(new Event('vb-vs')); }, 0);
    } else if (n && !who) setTimeout(open, 400);
  }

  function mount() {
    if (!GAME || !READERS[GAME] || btn) return;
    var style = el('style'); style.textContent = CSS; doc.head.appendChild(style);
    btn = el('button', 'lb-btn', '🏆');
    btn.setAttribute('aria-label', T('Leaderboard', 'Topplista'));
    btn.title = T('Leaderboard', 'Topplista');
    btn.appendChild(el('span', 'lb-dot'));
    // Where: <script data-lb="..."> with "edge" (default, a tab on the right edge),
    // "left-edge", or a corner like "top-left"; data-lb-x / data-lb-y nudge it.
    var me = doc.querySelector('script[src*="shared/leaderboard.js"]');
    var where = (me && me.getAttribute('data-lb')) || 'edge';
    var x = (me && me.getAttribute('data-lb-x')) || '10px', y = (me && me.getAttribute('data-lb-y')) || '';
    if (/edge/.test(where)) {
      btn.classList.add('lb-edge');
      if (/left/.test(where)) btn.classList.add('lb-left');
      if (y) btn.style.top = y;
    } else {
      var safe = function (side, v) { return 'calc(' + v + ' + env(safe-area-inset-' + side + ', 0px))'; };
      where.split('-').forEach(function (side) { btn.style[side] = safe(side, side === 'top' || side === 'bottom' ? (y || '10px') : x); });
    }
    btn.addEventListener('click', open);
    doc.body.appendChild(btn);
    if (/edge/.test(where)) keepClear();

    fromLink();
    root.addEventListener('hashchange', fromLink);
    poll();
    setInterval(poll, 5000);
    doc.addEventListener('visibilitychange', poll);
    root.addEventListener('pagehide', poll);
  }

  // Is there a button or a word of the game where a tab on the right (or left) edge would sit?
  function inTheWay(tab, top, height) {
    var w = tab.offsetWidth, left = tab.classList.contains('lb-left') ? 0 : root.innerWidth - w;
    for (var y = top - 2; y <= top + height + 2; y += (height + 4) / Math.ceil(height / 12)) {
      for (var x = left + 1; x < left + w; x += (w - 2) / 3) {
        var e = doc.elementsFromPoint(x, y).filter(function (n) { return n !== tab && !tab.contains(n); })[0];
        if (!e) continue;
        // A tile that fills the screen is a play field, not a button.
        var b = e.closest('button,a[href],input,select,summary,[role=button]');
        if (b && b.offsetHeight < root.innerHeight / 2) return true;
        for (var t = e.firstChild; t; t = t.nextSibling) {
          if (t.nodeType !== 3 || !t.nodeValue.trim()) continue;
          var range = doc.createRange(); range.selectNodeContents(t);
          var hit = [].some.call(range.getClientRects(), function (q) { return q.right > left && q.left < left + w && q.bottom > top && q.top < top + height; });
          if (hit) return true;
        }
      }
    }
    return false;
  }

  // On a narrow screen the tab can land on top of a button or a word of the game.
  // Then it slides up or down the edge to the nearest free spot, and back when it can.
  function keepClear() {
    var free = 0, down = false;
    function busy(top) { return inTheWay(btn, top, btn.offsetHeight); }
    function check() {
      if (doc.hidden || down || root.innerWidth > 1000 || !btn.offsetHeight || getComputedStyle(btn).position !== 'fixed' || doc.querySelector('.lb-ov,.mg-ov,.ws-ov')) return;
      var moved = btn.style.marginTop, now = btn.getBoundingClientRect().top, rest = now - (parseFloat(moved) || 0);
      if (moved && !busy(rest)) { if (++free > 1) { btn.style.marginTop = ''; free = 0; } return; }
      free = 0;
      if (!busy(now)) return;
      for (var d = 8; d < root.innerHeight * 0.4; d += 8) {
        for (var s = -1; s < 2; s += 2) {
          var top = rest + s * d;
          if (top > 56 && top + 60 < root.innerHeight && !busy(top)) { btn.style.marginTop = s * d + 'px'; return; }
        }
      }
    }
    doc.addEventListener('pointerdown', function () { down = true; }, true);
    ['pointerup', 'pointercancel'].forEach(function (n) { doc.addEventListener(n, function () { down = false; setTimeout(check, 350); }, true); });
    root.addEventListener('resize', function () { btn.style.marginTop = ''; setTimeout(check, 200); });
    setTimeout(check, 300);
    setInterval(check, 1200);
  }

  // How a best score of any game is written, for the trophy shelf.
  function showBest(game, score, inSwedish) {
    var g = READERS[game] || {};
    return !score ? '' : g.fmtBest ? g.fmtBest(score) : short(score) + ' ' + (g.unit ? g.unit[inSwedish ? 1 : 0] : inSwedish ? 'poäng' : 'points');
  }

  root.Leaderboard = { showBest: showBest, compare: compare, compareHtml: compareHtml, mine: mine, place: place, inTheWay: inTheWay, submit: submit, season: season, open: open, poll: poll, game: GAME, rules: api };
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', mount); else mount();
})(this);
