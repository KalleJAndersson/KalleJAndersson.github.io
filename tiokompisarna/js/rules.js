/* Reglerna för Tiokompisarna, utan DOM. Testas med tests/rules.test.js. */
(function (root) {
  'use strict';
  // Ett hus per tal. fest: bara hitta par, med alla tiokompisar på en gång till slut.
  // random: varje uppdrag har sitt eget tal, i slumpad ordning.
  var NUMBERS = [5, 6, 7, 8, 9, 10];
  var LEVELS = NUMBERS.slice(0, -1).map(function (n) { return { id: 'hus' + n, n: n, name: 'Hus ' + n }; });
  LEVELS.push({ id: 'hus10', n: 10, name: 'Tiohuset' }, { id: 'fest10', n: 10, name: 'Tiofesten', fest: true },
    { id: 'slump', n: 10, name: 'Slumphuset', random: true });
  LEVELS.forEach(function (l, i) { l.at = i; });

  // options: antal svar att välja på. dots: prickar att räkna. windows: fönstren visar hur många som är hemma.
  // pairs: antal par i parrundan. three: rundor där tre kompisar ska bli talet.
  var DIFFS = [
    { id: 'latt', name: 'Lätt', icon: '🌱', options: 3, dots: true, windows: true, pairs: 2, three: false },
    { id: 'lagom', name: 'Lagom', icon: '🌼', options: 4, dots: false, windows: true, pairs: 3, three: false },
    { id: 'klurig', name: 'Klurig', icon: '🦉', options: 5, dots: false, windows: false, pairs: 4, three: true }
  ];
  var KINDS = ['friend', 'hide', 'friend', 'hide', 'friend', 'pairs'];

  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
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
  function sum(list) { return list.reduce(function (x, y) { return x + y; }, 0); }

  // Alla kompispar för ett tal, störst först: 10 ger 9-1, 8-2, 7-3, 6-4, 5-5.
  function pairs(n) {
    var out = [];
    for (var b = 1; b <= n / 2; b++) out.push([n - b, b]);
    return out;
  }
  // count par, där alla olika par kommer med innan något upprepas.
  function deal(n, count, rand) {
    var out = [], flip = rand() < 0.5;
    while (out.length < count) {
      var bag = shuffle(pairs(n), rand), last = out[out.length - 1];
      if (last && bag.length > 1 && bag[0][0] === Math.max(last[0], last[1])) bag.push(bag.shift());
      bag.forEach(function (p) { out.push(flip ? [p[1], p[0]] : p); flip = !flip; });
    }
    return out.slice(0, count);
  }
  function options(answer, n, count, rand) {
    var top = Math.max(3, n - 1), rest = [];
    for (var v = 1; v <= top; v++) if (v !== answer) rest.push(v);
    // Ett steg fel är det bästa felet: då går det att räkna sig rätt från ledtråden.
    var near = shuffle(rest.filter(function (x) { return Math.abs(x - answer) === 1; }), rand).slice(0, 1);
    rest = shuffle(rest.filter(function (x) { return near.indexOf(x) < 0; }), rand);
    return [answer].concat(near, rest).slice(0, Math.min(count, top)).sort(function (a, b) { return a - b; });
  }

  function pairRound(n, count, rand) {
    var cards = [];
    deal(n, count, rand).forEach(function (p) { cards = cards.concat(p); });
    return { kind: 'pairs', n: n, cards: shuffle(cards, rand), gone: [], need: count };
  }
  function newRun(level, di, seed) {
    var rand = rng(seed), d = DIFFS[di], n = level.n, rounds;
    if (level.fest) rounds = [3, 4, 5].map(function (c) { return pairRound(n, c, rand); });
    else {
      var dealt = deal(n, KINDS.length - 1, rand), mix = shuffle(NUMBERS, rand);
      rounds = KINDS.map(function (kind, i) {
        if (level.random) { n = mix[i]; dealt[i] = deal(n, 1, rand)[0]; }
        if (kind === 'pairs') return pairRound(n, d.pairs, rand);
        var a = dealt[i][0], b = dealt[i][1], given = [a];
        if (d.three && kind === 'friend' && i > 0) {
          if (a < 2) { given = [b]; b = a; a = given[0]; }
          var one = 1 + Math.floor(rand() * (a - 1));
          given = [one, a - one];
        }
        return { kind: kind, n: n, given: given, answer: b, options: options(b, n, d.options, rand) };
      });
    }
    return { level: level, diff: di, rounds: rounds, at: 0, misses: 0, roundMisses: 0, solved: false, over: false };
  }

  function miss(run) { run.misses++; run.roundMisses++; return 'wrong'; }
  // Svar i friend och hide: 'done', 'wrong' eller null när rundan redan är klar.
  function answer(run, value) {
    var r = run.rounds[run.at];
    if (run.solved || r.kind === 'pairs') return null;
    if (value !== r.answer) return miss(run);
    run.solved = true;
    return 'done';
  }
  // Två kort i parrundan, som platser i cards.
  function match(run, i, j) {
    var r = run.rounds[run.at];
    if (run.solved || r.kind !== 'pairs' || i === j || r.gone.indexOf(i) >= 0 || r.gone.indexOf(j) >= 0) return null;
    if (r.cards[i] + r.cards[j] !== r.n) return miss(run);
    r.gone.push(i, j);
    if (r.gone.length < r.cards.length) return 'right';
    run.solved = true;
    return 'done';
  }
  function next(run) {
    if (!run.solved) return;
    run.at++; run.roundMisses = 0; run.solved = false;
    if (run.at >= run.rounds.length) run.over = true;
  }
  function stars(run) { return run.misses <= 1 ? 3 : run.misses <= 4 ? 2 : 1; }

  // ---------- texter ----------
  function list(nums) { return nums.length < 3 ? nums.join(' och ') : nums.slice(0, -1).join(', ') + ' och ' + nums[nums.length - 1]; }
  // OBS: skriv aldrig ihop talet med "kompis" för 6 och 7, det blir fel ord på svenska.
  function ask(r) {
    if (r.kind === 'pairs') return r.n === 10 ? 'Hitta tiokompisarna! Två som blir 10 ihop.' : 'Hitta två som blir ' + r.n + ' ihop!';
    if (r.kind === 'hide') return 'Vi är ' + r.n + '. Du ser ' + r.given[0] + '. Hur många gömmer sig?';
    if (r.given.length > 1) return list(r.given) + ' vill bli ' + r.n + '. Vem fattas?';
    return r.n === 10 ? 'Vem är tiokompis med ' + r.given[0] + '?' : 'Vem är kompis med ' + r.given[0] + '? Ihop blir de ' + r.n + '.';
  }
  // Första felet visar vad det blev. Från andra felet visas hur man räknar vidare.
  function hint(nums, n, again) {
    var s = sum(nums), base = sum(nums.slice(0, -1)), up = [];
    if (again) {
      for (var v = base + 1; v <= n; v++) up.push(v);
      return 'Räkna vidare från ' + base + ': ' + up.join(', ') + '. Hur många steg?';
    }
    var d = Math.abs(n - s);
    return list(nums) + ' blir ' + s + '. ' + (s < n ? 'Det fattas ' + d + '.' : 'Det är ' + d + ' för mycket.');
  }

  var api = { LEVELS: LEVELS, DIFFS: DIFFS, pairs: pairs, newRun: newRun, answer: answer, match: match, next: next, stars: stars, ask: ask, hint: hint, sum: sum };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(this);
