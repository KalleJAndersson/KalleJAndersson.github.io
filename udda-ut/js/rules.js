/*
 * Udda Ut: spelregler.
 *
 * Ingen DOM i den här filen, så Node kan köra den i testerna
 * (tests/rules.test.js). Webbläsaren läser den som vanlig <script>
 * och får en global `UU`.
 *
 * Grundidé: fyra saker visas, alla väljer vilken som ska bort, och det
 * "rätta" svaret är det som flest valde. De som röstade med majoriteten
 * får 1 poäng. Efter varje omgång diskuterar man, och gruppen kan ge
 * 1 bonuspoäng till den bästa motiveringen.
 */
(function (root) {
  'use strict';

  var MIN_PLAYERS = 2, MAX_PLAYERS = 12;

  // Liten seedbar slump (mulberry32) så tester och omspel blir förutsägbara.
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffle(arr, rand) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rand() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function cleanNames(names) {
    var seen = {}, out = [];
    names.forEach(function (n) {
      n = String(n || '').trim().slice(0, 16);
      var key = n.toLowerCase();
      if (n && !seen[key]) { seen[key] = true; out.push(n); }
    });
    return out.slice(0, MAX_PLAYERS);
  }

  /*
   * mode 'pass'  = enheten skickas runt och alla röstar i hemlighet.
   * mode 'hands' = alla pekar samtidigt och spelledaren räknar in rösterna.
   *                Ingen vet vem som röstade på vad, så bara bonuspoäng delas ut.
   */
  function newGame(opts) {
    var names = cleanNames(opts.names || []);
    var mode = opts.mode === 'hands' ? 'hands' : 'pass';
    if (mode === 'pass' && names.length < MIN_PLAYERS) throw new Error('At least ' + MIN_PLAYERS + ' players');
    var rand = rng(opts.seed == null ? Date.now() : opts.seed);
    var deck = shuffle(opts.sets.map(function (_, i) { return i; }), rand);
    var rounds = Math.max(1, Math.min(opts.rounds || 10, deck.length));
    return {
      mode: mode,
      players: names.map(function (n) { return { name: n, score: 0, bonus: 0 }; }),
      deck: deck.slice(0, rounds),
      // Varje sets saker visas i blandad ordning, så ingen kommer ihåg "den till höger".
      orders: deck.slice(0, rounds).map(function () { return shuffle([0, 1, 2, 3], rand); }),
      round: 0,
      votes: {},        // spelarindex -> plats 0..3 (mode 'pass')
      counts: [0, 0, 0, 0],
      result: null,
      history: []
    };
  }

  function currentSet(g, sets) {
    var set = sets[g.deck[g.round]];
    var order = g.orders[g.round];
    return { theme: set.theme, items: order.map(function (i) { return set.items[i]; }) };
  }

  function isOver(g) { return g.round >= g.deck.length; }

  function castVote(g, player, slot) {
    if (slot < 0 || slot > 3) throw new Error('Invalid choice');
    g.votes[player] = slot;
  }

  function setCount(g, slot, n) { g.counts[slot] = Math.max(0, Math.min(99, n | 0)); }

  function tally(votes) {
    var c = [0, 0, 0, 0];
    Object.keys(votes).forEach(function (p) { c[votes[p]]++; });
    return c;
  }

  // Platser med flest röster. Tomt om ingen röstat.
  function leaders(counts) {
    var max = Math.max.apply(null, counts);
    if (max <= 0) return [];
    var out = [];
    counts.forEach(function (c, i) { if (c === max) out.push(i); });
    return out;
  }

  /*
   * Avslutar röstningen: räknar, avgör vilken som ska bort och delar ut
   * poäng. Vid oavgjort får alla som röstade på någon av ledarna poäng,
   * och diskussionen får avgöra (man kan också rösta om).
   */
  function reveal(g) {
    var counts = g.mode === 'pass' ? tally(g.votes) : g.counts.slice();
    var lead = leaders(counts);
    var voters = [[], [], [], []];
    Object.keys(g.votes).forEach(function (p) { voters[g.votes[p]].push(+p); });
    var scored = [];
    if (g.mode === 'pass') {
      lead.forEach(function (slot) { voters[slot].forEach(function (p) { scored.push(p); }); });
      scored.sort(function (a, b) { return a - b; });
      scored.forEach(function (p) { g.players[p].score++; });
    }
    var total = counts.reduce(function (s, c) { return s + c; }, 0);
    g.result = { counts: counts, leaders: lead, voters: voters, scored: scored, total: total, bonus: null };
    return g.result;
  }

  // Tar tillbaka poängen från reveal() och nollställer rösterna (vid omröstning).
  function revote(g) {
    if (g.result) g.result.scored.forEach(function (p) { g.players[p].score--; });
    g.result = null;
    g.votes = {};
    g.counts = [0, 0, 0, 0];
  }

  function giveBonus(g, player) {
    var r = g.result;
    if (!r) return;
    if (r.bonus != null) { g.players[r.bonus].score--; g.players[r.bonus].bonus--; }
    if (player == null || player === r.bonus) { r.bonus = null; return; }
    r.bonus = player;
    g.players[player].score++;
    g.players[player].bonus++;
  }

  function nextRound(g) {
    g.history.push({ set: g.deck[g.round], order: g.orders[g.round], result: g.result });
    g.round++;
    g.votes = {};
    g.counts = [0, 0, 0, 0];
    g.result = null;
  }

  /*
   * Väljer en diskussionsfråga utifrån hur rösterna föll. Returnerar
   * { kind, text } där text kan innehålla namn och saker.
   */
  function discussion(g, set, rand) {
    var r = g.result;
    rand = rand || Math.random;
    var pick = function (a) { return a[Math.floor(rand() * a.length)]; };
    var name = function (i) { return set.items[i].n; };
    var who = function (list) {
      var n = list.map(function (p) { return g.players[p].name; });
      return n.length <= 1 ? (n[0] || '') : n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1];
    };
    if (!r || r.total === 0) return { kind: 'none', text: 'Nobody voted. Talk about which one you think has to go!' };

    if (r.leaders.length > 1) {
      return { kind: 'tie', text: 'A tie between ' + r.leaders.map(name).join(' and ') +
        '! Try to convince each other, and vote again if you like.' };
    }
    var top = r.leaders[0];
    if (r.counts[top] === r.total && r.total > 1) {
      return { kind: 'unanimous', text: pick([
        'Everyone picked ' + name(top) + '! Can anyone find a good reason why ANOTHER one has to go?',
        'All agreed: ' + name(top) + '. But why? Say your reason together in three, two, one!',
        'Everyone thought the same. Who can find the silliest reason for one of the others?'
      ]) };
    }
    if (g.mode === 'pass') {
      // Den som var ensam om sitt val får förklara först.
      var lonely = [];
      r.voters.forEach(function (list, slot) { if (list.length === 1 && slot !== top) lonely.push(list[0]); });
      if (lonely.length) {
        var p = pick(lonely);
        return { kind: 'lonely', player: p, text: g.players[p].name + ' was the only one to pick ' +
          name(g.votes[p]) + '. Tell us why! Can you change anyone\'s mind?' };
      }
      var minority = [];
      r.voters.forEach(function (list, slot) { if (slot !== top) minority = minority.concat(list); });
      if (minority.length) {
        return { kind: 'minority', text: who(minority) + ' did not pick ' + name(top) +
          '. What did you see that the others missed?' };
      }
    }
    return { kind: 'majority', text: pick([
      'Most people picked ' + name(top) + '. If you picked something else, what were you thinking?',
      name(top) + ' has to go, most people say. Is there an even better reason than the first one you hear?'
    ]) };
  }

  function standings(g) {
    return g.players
      .map(function (p, i) { return { i: i, name: p.name, score: p.score, bonus: p.bonus }; })
      .sort(function (a, b) { return b.score - a.score || b.bonus - a.bonus || a.i - b.i; });
  }

  var UU = {
    MIN_PLAYERS: MIN_PLAYERS, MAX_PLAYERS: MAX_PLAYERS,
    rng: rng, shuffle: shuffle, cleanNames: cleanNames, newGame: newGame, currentSet: currentSet,
    isOver: isOver, castVote: castVote, setCount: setCount, tally: tally, leaders: leaders,
    reveal: reveal, revote: revote, giveBonus: giveBonus, nextRound: nextRound,
    discussion: discussion, standings: standings
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = UU;
  else root.UU = UU;
})(this);
