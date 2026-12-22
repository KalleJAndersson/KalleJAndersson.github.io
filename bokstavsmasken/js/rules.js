/* Reglerna för Bokstavsmasken, utan DOM. Testas med tests/rules.test.js. */
(function (root) {
  'use strict';
  var ROUNDS = 6;

  // kinds: vilka sorters uppdrag. grid: antal föremål. find: [minst, flest] rätta svar.
  // stegvis: bara banans bokstäver (level.letters) efterfrågas, och banorna blir svårare en i taget.
  // near: hur många av de andra som gärna får innehålla bokstaven, fast på fel plats.
  var DIFFS = [
    { id: 'latt', name: 'Lätt', icon: '🌱', grid: 4, find: [1, 1], near: 0, kinds: ['start'], stegvis: true },
    { id: 'lagom', name: 'Lagom', icon: '🌼', grid: 6, find: [1, 1], near: 1, kinds: ['start', 'end', 'has'], stegvis: true },
    { id: 'svar', name: 'Svår', icon: '🌳', grid: 9, find: [2, 3], near: 3, kinds: ['start', 'end', 'has'] },
    { id: 'klurig', name: 'Klurig', icon: '🦉', grid: 9, find: [1, 2], near: 5, kinds: ['start+has', 'end+has', 'start+end'] }
  ];

  // Svårigheten som den är på just den här banan.
  function stage(level, diffIndex) {
    var d = DIFFS[diffIndex];
    if (!d.stegvis) return d;
    return { grid: d.id === 'latt' && level.n >= 5 ? 6 : d.grid, find: d.find, near: d.near, letters: level.letters, nya: level.nya,
      kinds: d.id === 'lagom' && level.n < 3 ? ['start', 'end'] : d.kinds };
  }

  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(list, rand) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rand() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  function fits(word, cond) {
    if (cond.kind === 'start') return word[0] === cond.letter;
    if (cond.kind === 'end') return word[word.length - 1] === cond.letter;
    return word.indexOf(cond.letter) >= 0;
  }
  function fitsAll(word, conds) { return conds.every(function (c) { return fits(word, c); }); }

  // true = rätt, false = fel, null = beror på vad man kallar bilden (får inte vara med)
  function judge(item, conds) {
    var yes = item.names.filter(function (n) { return fitsAll(n, conds); }).length;
    return yes === item.names.length ? true : yes === 0 ? false : null;
  }

  // Alla uppdrag som går att ställa på en bana med en viss svårighet.
  function possible(level, diff) {
    var seen = {}, out = [];
    function add(conds) {
      var key = conds.map(function (c) { return c.kind + c.letter; }).join('+');
      if (seen[key]) return;
      if (diff.letters && conds.some(function (c) { return diff.letters.indexOf(c.letter) < 0; })) return;
      seen[key] = true;
      var right = [], wrong = [];
      level.items.forEach(function (it) {
        var j = judge(it, conds);
        if (j === true) right.push(it); else if (j === false) wrong.push(it);
      });
      if (right.length < diff.find[0]) return;
      if (wrong.length < diff.grid - diff.find[0]) return;
      out.push({ key: key, kind: conds.map(function (c) { return c.kind; }).join('+'), conds: conds, right: right, wrong: wrong });
    }
    level.items.forEach(function (it) {
      var w = it.names[0], first = w[0], last = w[w.length - 1];
      diff.kinds.forEach(function (kind) {
        if (kind === 'start') add([{ kind: 'start', letter: first }]);
        else if (kind === 'end') add([{ kind: 'end', letter: last }]);
        else if (kind === 'has') w.split('').forEach(function (l) { add([{ kind: 'has', letter: l }]); });
        else if (kind === 'start+end') add([{ kind: 'start', letter: first }, { kind: 'end', letter: last }]);
        else {
          var at = kind === 'start+has' ? { kind: 'start', letter: first } : { kind: 'end', letter: last };
          var rest = kind === 'start+has' ? w.slice(1) : w.slice(0, -1);
          rest.split('').forEach(function (l) { if (l !== at.letter) add([at, { kind: 'has', letter: l }]); });
        }
      });
    });
    return out;
  }

  // Banans nya bokstäver som faktiskt kan efterfrågas på den här svårigheten (visas på startskärmen).
  function fresh(level, diffIndex) {
    var d = stage(level, diffIndex);
    if (!d.nya) return [];
    var all = possible(level, d);
    return d.nya.split('').filter(function (l) { return all.some(function (t) { return t.conds[0].letter === l; }); });
  }

  function nearMiss(item, conds) {
    return conds.some(function (c) { return item.names[0].indexOf(c.letter) >= 0; });
  }

  function build(task, diff, rand, used) {
    // Föremål som redan varit rätt svar tas sist, så att banan känns ny hela vägen.
    var right = shuffle(task.right, rand).sort(function (a, b) { return (used[a.names[0]] || 0) - (used[b.names[0]] || 0); });
    var most = Math.min(diff.find[1], right.length);
    var least = Math.max(diff.find[0], diff.grid - task.wrong.length);
    var n = least + Math.floor(rand() * (most - least + 1));
    var wrong = shuffle(task.wrong, rand);
    var near = wrong.filter(function (it) { return nearMiss(it, task.conds); });
    var far = wrong.filter(function (it) { return !nearMiss(it, task.conds); });
    var need = diff.grid - n;
    var pick = near.slice(0, Math.min(diff.near, need));
    pick = pick.concat(far.slice(0, need - pick.length));
    if (pick.length < need) pick = pick.concat(near.filter(function (it) { return pick.indexOf(it) < 0; }).slice(0, need - pick.length));
    var answers = right.slice(0, n);
    return { conds: task.conds, kind: task.kind, answers: answers, items: shuffle(answers.concat(pick), rand) };
  }

  function newRun(level, diffIndex, seed) {
    var diff = stage(level, diffIndex), rand = rng(seed), all = possible(level, diff);
    var used = {}, letters = {}, rounds = [], lastKind = '';
    for (var i = 0; i < ROUNDS; i++) {
      // Sorten lottas först, annars skulle "innehåller" komma nästan jämt.
      var kinds = shuffle(diff.kinds, rand).sort(function (a, b) { return (a === lastKind) - (b === lastKind); });
      var best = null, bestCost = Infinity, boost = diff.nya && rand() < 0.5;
      kinds.forEach(function (kind, k) {
        shuffle(all.filter(function (t) { return t.kind === kind; }), rand).forEach(function (t) {
          var fresh = t.right.filter(function (it) { return !used[it.names[0]]; }).length;
          var cost = t.conds.reduce(function (s, c) { return s + (letters[c.letter] || 0) * 10; }, 0) +
            (fresh ? 0 : 6) + k * 5 -
            (boost && diff.nya.indexOf(t.conds[0].letter) >= 0 ? 4 : 0); // banans nya bokstäver får gärna komma med
          if (cost < bestCost) { best = t; bestCost = cost; }
        });
      });
      var round = build(best, diff, rand, used);
      round.conds.forEach(function (c) { letters[c.letter] = (letters[c.letter] || 0) + 1; });
      round.answers.forEach(function (it) { used[it.names[0]] = (used[it.names[0]] || 0) + 1; });
      lastKind = round.kind;
      rounds.push(round);
    }
    return { rounds: rounds, at: 0, found: [], misses: 0, roundMisses: 0, over: false };
  }

  // Svar: 'right' (fler kvar), 'done' (uppdraget klart), 'wrong' eller null (räknas inte).
  function tap(run, item) {
    if (run.over) return null;
    var r = run.rounds[run.at];
    if (run.found.indexOf(item) >= 0 || run.found.length === r.answers.length) return null;
    if (r.answers.indexOf(item) < 0) { run.misses++; run.roundMisses++; return 'wrong'; }
    run.found.push(item);
    return run.found.length === r.answers.length ? 'done' : 'right';
  }
  function next(run) {
    run.at++; run.found = []; run.roundMisses = 0;
    if (run.at >= run.rounds.length) run.over = true;
  }
  function stars(run) { return run.misses <= 1 ? 3 : run.misses <= 4 ? 2 : 1; }

  // ---------- texter ----------
  function say(conds) {
    var verb = { start: 'börjar på', end: 'slutar på', has: 'innehåller' };
    return conds.map(function (c) { return verb[c.kind] + ' ' + (c.kind === 'has' ? 'bokstaven ' : '') + c.letter.toUpperCase(); }).join(' och ');
  }
  function ask(round) {
    var n = round.answers.length;
    return (n === 1 ? 'Peka på en sak som ' : 'Hitta ' + (n === 2 ? 'två' : 'tre') + ' saker som ') + say(round.conds);
  }
  // Snäll ledtråd: säg vad den tryckta saken heter och hur den stavas på det ställe vi letar.
  function hint(item, round) {
    var w = item.names[0], c = round.conds.filter(function (x) { return !fits(w, x); })[0];
    var L = c.letter.toUpperCase(), W = w[0].toUpperCase() + w.slice(1);
    if (c.kind === 'start') return W + ' börjar på ' + w[0].toUpperCase() + '. Vi letar efter ' + L + '!';
    if (c.kind === 'end') return W + ' slutar på ' + w[w.length - 1].toUpperCase() + '. Vi letar efter ' + L + '!';
    return 'Det finns inget ' + L + ' i ' + w + '. Prova en annan!';
  }
  // Vilka bokstäver i ordet som ska lysa.
  function marks(word, conds) {
    return word.split('').map(function (l, i) {
      return conds.some(function (c) {
        if (l !== c.letter) return false;
        return c.kind === 'start' ? i === 0 : c.kind === 'end' ? i === word.length - 1 : true;
      });
    });
  }

  var api = { ROUNDS: ROUNDS, DIFFS: DIFFS, stage: stage, fresh: fresh, rng: rng, fits: fits, judge: judge, possible: possible, newRun: newRun,
    tap: tap, next: next, stars: stars, ask: ask, hint: hint, marks: marks };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Rules = api;
})(this);
