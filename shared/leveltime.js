/* Best time per level, for games with stars where many players can get them all.
   Equal stars on the leaderboard then go to the lowest total time (starTimes in leaderboard.js).

     LevelTime.start(id)           the level begins from nothing
     LevelTime.start(id, true)     the player goes on with a board saved earlier: the clock goes on too
     LevelTime.pause() / .go()     while something plays by itself, such as ants crossing a bridge
     LevelTime.add(secs)           more time on the clock
     LevelTime.finish(stars, had)  the level is won. had: the most stars before this win.
                                   Returns a line for the result card, such as "⏱ 0:42 · new best!"

   Only time with the game on screen counts. Saved as '<folder>.times' = { id: { s: stars, t: seconds } }
   and, for boards that are saved half done, '<folder>.clock' = { id: seconds so far }. */
(function (root) {
  'use strict';
  var SLOWEST = 600; // seconds, the same as a level without a time in leaderboard.js

  // What a win does to the saved record. More stars always replace it, equal stars only when faster.
  function better(old, had, stars, secs) {
    var top = Math.max(had || 0, old ? old.s : 0);
    if (stars < top) return false;
    return !old || old.s < stars || secs < old.t;
  }
  function round(secs) { return Math.min(SLOWEST, Math.max(0.1, Math.round(secs * 10) / 10)); }
  function clock(secs) {
    if (secs < 10) return secs.toFixed(1) + ' s';
    var s = Math.round(secs);
    return Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + s % 60;
  }

  // won(id, stars, secs): told about every win, also one that is no new best.
  function create(folder, store, now, won) {
    var cur = null; // { id, secs, from: when the clock last started, or null while it stands still }
    function read(k) { try { return JSON.parse(store.getItem(folder + '.' + k)) || {}; } catch (e) { return {}; } }
    function write(k, v) { try { store.setItem(folder + '.' + k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
    function stop() { if (cur && cur.from !== null) { cur.secs += (now() - cur.from) / 1000; cur.from = null; } }
    function keep() {
      if (!cur) return;
      var c = read('clock'); c[cur.id] = Math.round(Math.min(SLOWEST, api.secs()) * 10) / 10; write('clock', c);
    }
    var api = {
      start: function (id, resume) {
        keep();
        var c = read('clock');
        // a board from before the clock existed counts as the slowest time: it may be nearly done
        cur = { id: String(id), secs: resume ? (c[id] >= 0 ? c[id] : SLOWEST) : 0, from: now(), away: false };
        keep();
      },
      secs: function () { return cur ? cur.secs + (cur.from === null ? 0 : (now() - cur.from) / 1000) : 0; },
      pause: function () { stop(); if (cur) cur.paused = true; },
      go: function () { if (cur) { cur.paused = false; if (cur.from === null && !cur.away) cur.from = now(); } },
      add: function (secs) { if (cur) cur.secs += secs; }, // for example when Undo brings a cleared board back
      // the game went off or came back on the screen
      shown: function (on) {
        if (!cur) return;
        cur.away = !on;
        if (!on) { stop(); keep(); } else if (!cur.paused && cur.from === null) cur.from = now();
      },
      finish: function (stars, had) {
        if (!cur || !stars) return '';
        stop(); keep();
        if (won) won(cur.id, stars, Math.min(SLOWEST, cur.secs));
        if (cur.secs >= SLOWEST) return ''; // the same as no time at all
        var secs = round(cur.secs), all = read('times'), old = all[cur.id], line = '⏱ ' + clock(secs);
        if (stars < Math.max(had || 0, old ? old.s : 0)) return line;
        if (!better(old, had, stars, secs)) return line + ' · best ' + clock(old.t);
        all[cur.id] = { s: stars, t: secs }; write('times', all);
        return line + (old && old.s === stars ? ' · new best!' : '');
      }
    };
    return api;
  }

  if (typeof module !== 'undefined' && module.exports) { module.exports = { create: create, better: better, clock: clock, SLOWEST: SLOWEST }; return; }
  var folder = root.location.pathname.split('/').filter(function (p) { return p && !/\.html$/.test(p); }).pop();
  var none = { getItem: function () { return null; }, setItem: function () {} }, store = none;
  try { store = root.localStorage || none; } catch (e) { /* blocked */ }
  root.LevelTime = create(folder, store, function () { return performance.now(); }, function (id, stars, secs) {
    if (root.Leaderboard && root.Leaderboard.season) root.Leaderboard.season({ level: id, stars: stars, secs: round(secs) });
  });
  document.addEventListener('visibilitychange', function () { root.LevelTime.shown(!document.hidden); });
  root.addEventListener('pagehide', function () { root.LevelTime.shown(false); });
  root.addEventListener('pageshow', function () { root.LevelTime.shown(!document.hidden); });
})(typeof window !== 'undefined' ? window : this);
