// "Pick a rival" (Kalle, 26 Dec 2026): a player picks up to five others to chase, and sees how far ahead they are and which
// games would close the gap fastest. A part of the page that is off until it is switched on in "Arrange my arcade".
// Here: the rules. What is drawn: renderChase() in js/app.js.
//
// Everything comes from the ranking the page has anyway, so the mailbox knows nothing about it and nobody is told that they
// are chased. The ranking has names but no visitor ids: a rival is kept by name, and a rival with a new name has to be picked again.
// Who is hidden from the ranking can't be found in it, so they can't be chased either.
// Saved on this phone only, as "planner.chase" [{ name, points: what they had when last seen }].
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Chase = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var MOST = 5, GAMES = 3;

  function clean(list) {
    return (Array.isArray(list) ? list : []).filter(function (r) { return r && typeof r.name === 'string' && r.name; })
      .slice(0, MOST).map(function (r) { return { name: r.name, points: Number(r.points) || 0 }; });
  }

  // The line of the ranking that belongs to each saved rival, or null for one who is not in it any more. Two players can have
  // the same name: then it is the one whose points are closest to what the rival had, and never the same one twice.
  // nameOf: how a name is shown (PlannerStore.playerName).
  function find(saved, players, nameOf) {
    var taken = [];
    return saved.map(function (r) {
      var best = null;
      (players || []).forEach(function (p) {
        if (taken.indexOf(p) >= 0 || nameOf(p.name) !== r.name) return;
        if (!best || Math.abs(p.points - r.points) < Math.abs(best.points - r.points)) best = p;
      });
      if (best) taken.push(best);
      return best;
    });
  }

  // The games that close the gap to a rival fastest: [{ id, points, by, score, fresh }], the most points first.
  // points: how much closer the player gets by taking first place there, and when they pass the rival on the way, the rival
  // also moves down a place. worth: what a place gives (PlannerStore.boardPoints). On a big board a step can be worth nothing. by, score: who is first, and with what.
  // fresh: a game the player has no score in, where the rival is first. How many play it is not known, so the points are the
  // least it can be: a board of the rival alone gives the player 2 and leaves the rival with 1, as before.
  // rival: a line of the ranking, boards: the player's own places (me.boards), or undefined when the mailbox doesn't tell them.
  function games(rival, boards, ids, nameOf, worth) {
    var name = nameOf(rival.name), won = rival.won || [];
    if (!boards) return [];
    return ids.map(function (id, i) {
      var b = boards[id], first = won.indexOf(id) >= 0;
      if (!b) return first ? { id: id, points: 2, by: name, score: 0, fresh: true, theirs: true, place: 1e9, i: i } : null;
      if (!(b.place > 1)) return null;
      var theirs = first || nameOf(b.by) === name, at = first ? 1 : b.place - 1; // where the rival is
      return { id: id, points: worth(1, b.of) - worth(b.place, b.of) + (theirs ? worth(at, b.of) - worth(at + 1, b.of) : 0), by: first ? name : nameOf(b.top), score: b.best || 0, fresh: false, theirs: theirs, place: b.place, i: i };
    }).filter(function (g) { return g && g.points > 0; }).sort(function (a, b) {
      return b.points - a.points || b.theirs - a.theirs || a.place - b.place || a.i - b.i;
    }).slice(0, GAMES).map(function (g) { return { id: g.id, points: g.points, by: g.by, score: g.score, fresh: g.fresh }; });
  }

  // The order they show in: the nearest one ahead first, then the ones already passed, then the ones who are gone.
  // rows: [{ gap: points ahead, or null when gone }].
  function sort(rows) {
    var group = function (r) { return r.gap === null ? 2 : r.gap > 0 ? 0 : 1; };
    return rows.slice().sort(function (a, b) { return group(a) - group(b) || Math.abs(a.gap) - Math.abs(b.gap); });
  }

  return { MOST: MOST, GAMES: GAMES, clean: clean, find: find, games: games, sort: sort };
});
