/* Gossip on Pebble Lane rules. No DOM, so Node tests can run it.
   A case: four neighbours were each at a different place when something went missing.
   The culprit was at the scene and lies every time; everyone else tells the truth. */
(function (root) {
  'use strict';
  var START = Date.UTC(2026, 11, 17); // daily case #1
  var HUNCHES = 2;                     // accusations allowed

  var PEOPLE = ['mabel', 'otto', 'pip', 'rosa', 'wendell', 'juniper'];
  var PLACES = ['bakery', 'pond', 'library', 'allotments', 'bus stop'];
  var ITEMS = [
    ['the plum pie', 'bakery'], ['the brass bell', 'library'], ['the prize marrow', 'allotments'],
    ['the duck-feeding bread', 'pond'], ['the lost-property umbrella', 'bus stop'], ['the cherry tart', 'bakery'],
    ['the overdue atlas', 'library'], ['the giant sunflower', 'allotments'], ['the toy sailboat', 'pond'],
    ['the timetable poster', 'bus stop'], ['the wedding cake topper', 'bakery'], ['the poetry ledger', 'library'],
    ['the garden gnome', 'allotments'], ['the fishing net', 'pond'], ['the bench cushion', 'bus stop']
  ];

  function dayNumber(date) {
    var t = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
    return Math.max(1, Math.round((t - START) / 864e5) + 1);
  }

  // day 9 -> '25 Dec'
  function dateLabel(day) { var d = new Date(START + (day - 1) * 864e5); return d.getUTCDate() + ' ' + 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[d.getUTCMonth()]; }

  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function pick(list, rand) { return list[Math.floor(rand() * list.length)]; }
  function shuffle(list, rand) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rand() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  // Is statement s true in world w (person -> place)?
  function holds(s, w) { return s.t === 'at' ? w[s.p] === s.l : w[s.p] !== s.l; }

  // Every (culprit, world) pair that fits all the statements.
  function solutions(c) {
    var out = [], others = PLACES.filter(function (l) { return l !== c.scene; });
    c.people.forEach(function (culprit) {
      var rest = c.people.filter(function (p) { return p !== culprit; });
      (function place(i, w, used) {
        if (i === rest.length) {
          var ok = c.people.every(function (p) {
            return c.says[p].every(function (s) { return holds(s, w) === (p !== culprit); });
          });
          if (ok) out.push({ culprit: culprit, world: Object.assign({}, w) });
          return;
        }
        others.forEach(function (l) {
          if (used[l]) return;
          w[rest[i]] = l; used[l] = 1; place(i + 1, w, used); used[l] = 0;
        });
        delete w[rest[i]];
      })(0, (function () { var w = {}; w[culprit] = c.scene; return w; })(), {});
    });
    return out;
  }
  function suspects(c) {
    var s = {};
    solutions(c).forEach(function (x) { s[x.culprit] = 1; });
    return Object.keys(s);
  }

  // A fresh case from a seed. Retries until exactly one neighbour can be the culprit,
  // and that needs the "seen" clues too (where-claims alone never give it away).
  function makeCase(seed) {
    var rand = rng(seed);
    for (var tries = 0; tries < 500; tries++) {
      var item = pick(ITEMS, rand), scene = item[1];
      var people = shuffle(PEOPLE, rand).slice(0, 4);
      var culprit = pick(people, rand);
      var away = shuffle(PLACES.filter(function (l) { return l !== scene; }), rand);
      var world = {};
      people.forEach(function (p, i) { world[p] = p === culprit ? scene : away[i]; });
      var says = {};
      var stuck = false;
      people.forEach(function (p) {
        if (stuck) return;
        var lying = p === culprit;
        // where: an "I was at" claim, true or (for the culprit) a made-up alibi
        var where = { t: 'at', p: p, l: lying ? pick(PLACES.filter(function (l) { return l !== scene && l !== world[p]; }), rand) : world[p] };
        var other = pick(people.filter(function (q) { return q !== p; }), rand);
        var kind = rand() < 0.55 ? 'at' : 'not', l;
        var wantTrue = !lying;
        // never "I saw X at the scene": that would hand over the answer
        var fits = PLACES.filter(function (x) {
          return !(kind === 'at' && x === scene) && holds({ t: kind, p: other, l: x }, world) === wantTrue;
        });
        if (!fits.length) { stuck = true; return; }
        l = pick(fits, rand);
        says[p] = [where, { t: kind, p: other, l: l }];
      });
      if (stuck) continue;
      var c = { seed: seed, item: item[0], scene: scene, people: people, culprit: culprit, world: world, says: says };
      if (suspects(c).length !== 1) continue;
      var alibisOnly = { scene: scene, people: people, says: {} };
      people.forEach(function (p) { alibisOnly.says[p] = [says[p][0]]; });
      if (suspects(alibisOnly).length === 1) continue;
      return c;
    }
    throw new Error('no case for seed ' + seed);
  }

  function dailyCase(day) { return makeCase(day * 7919 + 101); }

  function newState(c, day) {
    return { seed: c.seed, day: day || 0, asked: {}, accused: [], done: false, won: false };
  }
  function ask(st, person, topic) {
    var k = person + ':' + topic, again = !!st.asked[k];
    st.asked[k] = (st.asked[k] || 0) + 1;
    return again;
  }
  function questions(st) { var n = 0; for (var k in st.asked) n += st.asked[k]; return n; }
  function clues(c, st) {
    var out = [];
    c.people.forEach(function (p) {
      if (st.asked[p + ':where']) out.push({ by: p, s: c.says[p][0] });
      if (st.asked[p + ':seen']) out.push({ by: p, s: c.says[p][1] });
    });
    return out;
  }
  function accuse(c, st, person) {
    if (st.done || st.accused.indexOf(person) >= 0) return { error: true };
    st.accused.push(person);
    if (person === c.culprit) { st.done = st.won = true; return { right: true }; }
    if (st.accused.length >= HUNCHES) st.done = true;
    return { right: false, lost: st.done };
  }

  function shareText(st, streak) {
    var head = 'Pebble Lane ' + dateLabel(st.day) + ' ' + (st.won ? '🕵️ solved' : '🫖 got away');
    var marks = st.accused.map(function (p, i) { return i === st.accused.length - 1 && st.won ? '✅' : '❌'; }).join('');
    var lines = [head, marks + ' 💬 ' + questions(st) + ' questions'];
    if (streak > 0) lines.push('🔥 ' + streak + (streak === 1 ? ' day' : ' days') + ' in a row');
    return lines.join('\n');
  }

  // Grace day: a streak survives one missed day, at most once a week.
  function graceOk(last, graceAt, day) { return !!last && day - last === 2 && (!graceAt || day - graceAt >= 7); }

  function newStats() { return { played: 0, won: 0, streak: 0, best: 0, lastDay: 0, lastWonDay: 0, free: 0 }; }
  function finish(stats, day, won) {
    if (stats.lastDay === day) return stats;
    stats.played++;
    stats.lastDay = day;
    if (won) {
      stats.won++;
      var grace = stats.streak > 0 && graceOk(stats.lastWonDay, stats.graceAt, day);
      if (grace) stats.graceAt = day;
      stats.streak = stats.lastWonDay === day - 1 || grace ? stats.streak + 1 : 1;
      stats.lastWonDay = day;
      stats.best = Math.max(stats.best, stats.streak);
    } else stats.streak = 0;
    return stats;
  }
  function currentStreak(stats, today) {
    return stats.lastWonDay >= today - 1 || graceOk(stats.lastWonDay, stats.graceAt, today) ? stats.streak : 0;
  }

  var api = { START: START, HUNCHES: HUNCHES, PEOPLE: PEOPLE, PLACES: PLACES, ITEMS: ITEMS, dayNumber: dayNumber, dateLabel: dateLabel,
    rng: rng, pick: pick, shuffle: shuffle, holds: holds, solutions: solutions, suspects: suspects, makeCase: makeCase,
    dailyCase: dailyCase, newState: newState, ask: ask, questions: questions, clues: clues, accuse: accuse,
    shareText: shareText, newStats: newStats, graceOk: graceOk, finish: finish, currentStreak: currentStreak };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PebbleRules = api;
})(this);
