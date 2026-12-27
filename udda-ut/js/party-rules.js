/*
 * Odd Duck Out (förr Udda Ut) Party: regler för partyläget (en storskärm, alla röstar på mobilen).
 *
 * Ingen DOM här, så Node kan köra filen i testerna (tests/party.test.js).
 * Webbläsaren får en global `UP`.
 *
 * Spellägen:
 *  flock  🐑 Flocken    – röstar du som flest får du poäng (+ fartbonus).
 *  judge  👑 Domaren    – en spelare i taget bestämmer i hemlighet, resten gissar.
 *  agree  🤝 Enas!      – alla får varsin sak att försvara, sedan måste alla rösta lika.
 *  lone   🦄 Enstöring  – poäng om du är ENSAM om ditt val.
 *  clue   🔍 Ledtråden  – en ledtråd visas, hitta saken den handlar om.
 *  egg    🥚 Guldägget  – ett gömt guldägg under en av sakerna. Tur!
 *  mix    🎲 Mix        – ett slumpat läge varje omgång.
 */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.UP = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var MAX_PLAYERS = 12, MIN_PLAYERS = 2;
  var VOTE_SECS = 20, TALK_SECS = 40;
  var BASE = 600, SPEED = 400;       // flock/judge: 600 för rätt + upp till 400 för fart
  var LONE_ALONE = 1000, LONE_SMALL = 500;
  var JUDGE_PER = 250, JUDGE_MAX = 1000;
  var AGREE_ALL = 400, AGREE_KEEP = 300;
  var EGG = 800, EGG_ALONE = 1000;   // guldägget: hittar du det får du 800 (1000 om du är ensam)
  var BONUS = 200;                   // bästa motiveringen (värden delar ut)

  var MODES = {
    flock: { id: 'flock', icon: '🐑', name: 'The Flock', short: 'Vote like the majority', long: 'Pick the one you think MOST people pick. Fast answers give extra points.' },
    judge: { id: 'judge', icon: '👑', name: 'The Judge', short: 'Guess the judge\'s pick', long: 'One player at a time is the judge and decides in secret. Everyone else guesses what the judge picks.' },
    agree: { id: 'agree', icon: '🤝', name: 'Agree!', short: 'Defend your thing, then agree', long: 'Everyone gets a thing to defend. Talk, convince, then vote. You only score if EVERYONE picks the same.' },
    lone: { id: 'lone', icon: '🦄', name: 'Lone Unicorn', short: 'Be alone with your pick', long: 'You score if nobody else picks the same as you. Think differently!' },
    clue: { id: 'clue', icon: '🔍', name: 'The Clue', short: 'Which thing is the clue about?', long: 'A clue is shown. Find the thing it is about, as fast as you can!' },
    egg: { id: 'egg', icon: '🥚', name: 'The Golden Egg', short: 'Find the hidden egg', long: 'The duck has hidden a golden egg under one of the things. Guess where! Pure luck.' },
    mix: { id: 'mix', icon: '🎲', name: 'Mix', short: 'A random mode every time', long: 'Every round draws a new mode. Nobody knows what comes next!' }
  };
  // Lägen som Mix lottar mellan (aldrig samma två gånger i rad).
  var MIX_ORDER = ['flock', 'judge', 'lone', 'clue', 'egg'];   // 🤝 Enas! togs bort ur spelet (Kalles kommentar 20 dec); reglerna finns kvar
  // Färg + form per ruta, så även små barn kan svara med färg eller form.
  var TILES = [
    { color: '#ff6f61', shape: '★' },
    { color: '#8a5cf6', shape: '♥' },
    { color: '#f5a623', shape: '✿' },
    { color: '#20b486', shape: '◆' }
  ];
  var AVATARS = ['🦊', '🐸', '🐼', '🐙', '🦄', '🐝', '🐯', '🐧', '🦉', '🐢', '🐳', '🦖'];
  var CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

  function makeRng(seed) {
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

  function roomCode(rand) {
    rand = rand || Math.random;
    var c = '';
    for (var i = 0; i < 4; i++) c += CODE_LETTERS[Math.floor(rand() * CODE_LETTERS.length)];
    return c;
  }
  function cleanCode(s) { return String(s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); }
  function cleanName(s) { return String(s || '').replace(/[^0-9A-Za-zÀ-ÖØ-öø-ÿ ]/g, '').replace(/\s+/g, ' ').trim().slice(0, 12); }
  function cleanAvatar(a, i) { return AVATARS.indexOf(a) >= 0 ? a : AVATARS[(i || 0) % AVATARS.length]; }

  // Läget för en omgång. Mix lottar (med rand) men aldrig samma som förra.
  function modeFor(mode, round, rand, prev) {
    if (mode === 'mix') {
      if (!rand) return MIX_ORDER[round % MIX_ORDER.length];
      var pool = MIX_ORDER.filter(function (m) { return m !== prev; });
      return pool[Math.floor(rand() * pool.length)];
    }
    return MODES[mode] && mode !== 'mix' ? mode : 'flock';
  }

  /*
   * Bygger hela partyt i förväg: vilka set, i vilken ordning sakerna visas,
   * vilket läge varje omgång har och vem som är domare.
   */
  function plan(opts) {
    var rand = makeRng(opts.seed == null ? Date.now() : opts.seed);
    var deck = shuffle(opts.sets.map(function (_, i) { return i; }), rand);
    var n = Math.max(1, Math.min(opts.rounds || 10, deck.length));
    var pids = opts.pids.slice();
    var judges = shuffle(pids, rand), j = 0;
    var rounds = [];
    var prev = null;
    for (var r = 0; r < n; r++) {
      var mode = modeFor(opts.mode, r, rand, prev);
      prev = mode;
      rounds.push({
        set: deck[r],
        order: shuffle([0, 1, 2, 3], rand),
        mode: mode,
        judge: mode === 'judge' ? judges[(j++) % judges.length] : null,
        clue: mode === 'clue' ? Math.floor(rand() * 4) : null,   // platsen (i visad ordning) som ledtråden gäller
        egg: mode === 'egg' ? Math.floor(rand() * 4) : null      // platsen där guldägget ligger
      });
    }
    return rounds;
  }

  /*
   * Spela själv: 15 ledtrådar ur 15 olika lekar, med kortare och kortare tid.
   * Ledtrådar som passar på mer än en av de fyra sakerna är inte med (i ett party avgör gruppen).
   */
  var SOLO_ROUNDS = 15;
  var SOLO_SKIP = ['Food:Pizza', 'Space:Moon', 'Creepy-crawlies:Butterfly', 'The body:Ear', 'Get moving:Cycling', 'Water:Wave', 'Yellow and purple:Corn',
    'Summer:Sailing boat', 'Dinosaurs and such:T. rex', 'Baby animals:Chick', 'At the playground:Sandpit', 'Letters:L', 'Things with wheels:Scooter'];
  function soloPlan(sets, seed) {
    var rand = makeRng(seed);
    return plan({ sets: sets, rounds: SOLO_ROUNDS, mode: 'clue', pids: ['me'], seed: seed }).map(function (r, i) {
      var set = sets[r.set];
      var ok = [0, 1, 2, 3].filter(function (slot) { return SOLO_SKIP.indexOf(set.theme + ':' + set.items[r.order[slot]].n) < 0; });
      r.clue = ok[Math.floor(rand() * ok.length)];
      r.limit = 14 - Math.floor(i / 2);   // 14 sekunder i början, 7 på slutet
      return r;
    });
  }

  // Delar ut sakerna i Enas-läget: så jämnt som möjligt, i slumpad ordning.
  function assignOwners(pids, rand) {
    var owners = {};
    var slots = shuffle([0, 1, 2, 3], rand);
    shuffle(pids, rand).forEach(function (pid, i) { owners[pid] = slots[i % 4]; });
    return owners;
  }

  function tally(votes) {
    var c = [0, 0, 0, 0];
    Object.keys(votes).forEach(function (p) { var s = votes[p]; if (s >= 0 && s <= 3) c[s]++; });
    return c;
  }
  function leaders(counts) {
    var max = Math.max.apply(null, counts);
    if (max <= 0) return [];
    var out = [];
    counts.forEach(function (c, i) { if (c === max) out.push(i); });
    return out;
  }
  function speedPoints(secs, limit) {
    var f = Math.max(0, Math.min(1, 1 - (secs || 0) / (limit || VOTE_SECS)));
    return BASE + Math.round(SPEED * f / 10) * 10;
  }

  /*
   * Räknar ut en omgång.
   *  r = { mode, judge, votes: {pid: slot}, times: {pid: sekunder}, owners: {pid: slot}, players: [pid], limit }
   * Returnerar { counts, leaders, out, voters, points: {pid: n}, team, alone: [pid], match: [pid], judgePick }
   * `out` är sakens plats som åker ut (null vid oavgjort eller ingen röst).
   */
  function scoreRound(r) {
    var votes = r.votes || {}, times = r.times || {}, limit = r.limit || VOTE_SECS;
    var players = r.players || Object.keys(votes);
    var points = {}, match = [], alone = [];
    players.forEach(function (pid) { points[pid] = 0; });
    var voters = [[], [], [], []];
    Object.keys(votes).forEach(function (pid) {
      if (r.mode === 'judge' && pid === r.judge) return;   // domarens val visas för sig
      voters[votes[pid]].push(pid);
    });

    var res = { mode: r.mode, counts: null, leaders: [], out: null, voters: voters, points: points, team: false, alone: alone, match: match, judgePick: null };

    if (r.mode === 'judge') {
      var pick = votes[r.judge];
      res.judgePick = pick == null ? null : pick;
      var guesses = {};
      Object.keys(votes).forEach(function (pid) { if (pid !== r.judge) guesses[pid] = votes[pid]; });
      res.counts = tally(guesses);
      res.leaders = leaders(res.counts);
      res.out = res.judgePick;
      if (pick != null) {
        Object.keys(guesses).forEach(function (pid) {
          if (guesses[pid] === pick) { match.push(pid); points[pid] = speedPoints(times[pid], limit); }
        });
        // Domaren får poäng för varje som läste hen rätt, men inte om ALLA gjorde det (för lätt).
        var others = Object.keys(guesses).length;
        if (match.length && !(match.length === others && others > 1)) points[r.judge] = Math.min(JUDGE_MAX, JUDGE_PER * match.length);
        else if (match.length) points[r.judge] = JUDGE_PER;
      }
      return finish(res);
    }

    res.counts = tally(votes);
    res.leaders = leaders(res.counts);
    res.out = res.leaders.length === 1 ? res.leaders[0] : null;

    if (r.mode === 'clue' || r.mode === 'egg') {
      var spot = r.mode === 'clue' ? r.clue : r.egg;
      res.out = spot == null ? null : spot;
      res.spot = res.out;
      if (spot != null) voters[spot].forEach(function (pid) { match.push(pid); });
      match.forEach(function (pid) {
        points[pid] = r.mode === 'clue' ? speedPoints(times[pid], limit) : (match.length === 1 ? EGG_ALONE : EGG);
      });
      return finish(res);
    }

    if (r.mode === 'flock') {
      res.leaders.forEach(function (slot) {
        voters[slot].forEach(function (pid) { match.push(pid); points[pid] = speedPoints(times[pid], limit); });
      });
    } else if (r.mode === 'lone') {
      var total = Object.keys(votes).length;
      voters.forEach(function (list) { if (list.length === 1) alone.push(list[0]); });
      if (alone.length && total > 1) alone.forEach(function (pid) { points[pid] = LONE_ALONE; });
      else if (total > 1) {
        // Ingen var ensam: den minsta gruppen (om den är mindre än den största) får halva.
        var used = res.counts.filter(function (c) { return c > 0; });
        var min = Math.min.apply(null, used), max = Math.max.apply(null, used);
        if (min < max) voters.forEach(function (list) {
          if (list.length === min) list.forEach(function (pid) { match.push(pid); points[pid] = LONE_SMALL; });
        });
      }
    } else if (r.mode === 'agree') {
      var n = Object.keys(votes).length;
      res.team = n >= Math.max(2, players.length) && res.counts.some(function (c) { return c === n; });
      if (res.team) {
        players.forEach(function (pid) {
          points[pid] = AGREE_ALL;
          var own = (r.owners || {})[pid];
          if (own != null && own !== res.out) points[pid] += AGREE_KEEP;   // din sak klarade sig
        });
      }
    }
    return finish(res);
  }
  function finish(res) {
    res.match.sort(); res.alone.sort();
    return res;
  }

  // Diskussionsfråga efter omgången. names: {pid: namn}, items: [{n}] i visad ordning.
  function talkPrompt(res, names, items, rand) {
    rand = rand || Math.random;
    var pick = function (a) { return a[Math.floor(rand() * a.length)]; };
    var nm = function (pid) { return names[pid] || '?'; };
    var it = function (slot) { return items[slot] ? items[slot].n : '?'; };
    var votedAll = res.counts.reduce(function (s, c) { return s + c; }, 0);
    if (res.mode === 'judge') {
      if (res.judgePick == null) return 'The judge ran out of time! What would you have picked?';
      return 'The judge picked ' + it(res.judgePick) + '. Tell us why, judge!' +
        (res.match.length ? '' : ' Nobody guessed right this time.');
    }
    if (res.mode === 'clue') {
      if (res.spot == null) return 'Which thing do you think the clue was about?';
      return 'The clue was about ' + it(res.spot) + '. Can you make up a clue for one of the others?';
    }
    if (res.mode === 'egg') {
      if (res.spot == null) return 'Where do you think the egg was?';
      return res.match.length ? 'The egg was under ' + it(res.spot) + '! How did ' + res.match.map(nm).join(' and ') + ' know?'
        : 'The egg was under ' + it(res.spot) + ' and nobody found it! Which thing do you think has to go?';
    }
    if (res.mode === 'agree') {
      return res.team ? 'You agreed: ' + it(res.out) + ' has to go! Who convinced you?'
        : 'You did not agree. Who held on to their thing the longest?';
    }
    if (!votedAll) return 'Nobody voted in time! Which one do you think has to go?';
    if (res.mode === 'lone' && res.alone.length) {
      var p = pick(res.alone);
      return nm(p) + ' was alone with that pick. Explain what you were thinking!';
    }
    if (res.leaders.length > 1) return 'A tie between ' + res.leaders.map(it).join(' and ') + '! Which one should win?';
    var top = res.leaders[0];
    if (res.counts[top] === votedAll && votedAll > 1) return pick([
      'Everyone picked ' + it(top) + '! Can anyone find a reason why ANOTHER one has to go?',
      'All agreed: ' + it(top) + '. Say your reason together in three, two, one!'
    ]);
    var lonely = [];
    res.voters.forEach(function (list, slot) { if (list.length === 1 && slot !== top) lonely.push(list[0]); });
    if (lonely.length) { var q = pick(lonely); return nm(q) + ' picked something completely different. What were you thinking?'; }
    return 'Most people picked ' + it(top) + '. If you picked something else, what were you thinking?';
  }

  /*
   * Ställning och utmärkelser. players: [{pid, name, score, flock, alone, fast: [sek], judged}]
   */
  function standings(players) {
    var list = players.map(function (p, i) { return { pid: p.pid, name: p.name, avatar: p.avatar, score: p.score || 0, i: i }; })
      .sort(function (a, b) { return b.score - a.score || a.i - b.i; });
    function best(key, min) {
      var top = null;
      players.forEach(function (p) { if ((p[key] || 0) >= (min || 1) && (!top || p[key] > top[key])) top = p; });
      return top ? top.pid : null;
    }
    var fastest = null, fastAvg = Infinity;
    players.forEach(function (p) {
      var t = p.fast || [];
      if (t.length < 2) return;
      var avg = t.reduce(function (s, x) { return s + x; }, 0) / t.length;
      if (avg < fastAvg) { fastAvg = avg; fastest = p.pid; }
    });
    return {
      list: list,
      awards: {
        flock: best('flock', 2),     // 🐑 Flockdjuret: oftast med majoriteten
        lone: best('alone', 1),      // 🦄 Enstöringen: oftast ensam
        mind: best('read', 1),
        sleuth: best('clues', 1),    // 🔍 Detektiven: flest rätt på ledtrådar
        egg: best('eggs', 1),        // 🥚 Äggjägaren: hittade flest guldägg       // 🔮 Tankeläsaren: oftast rätt om domaren
        talk: best('bonus', 1),      // 🗣️ Bästa snacket: flest bonusstjärnor
        fast: fastest                // ⚡ Snabbast i genomsnitt
      }
    };
  }

  return {
    MAX_PLAYERS: MAX_PLAYERS, MIN_PLAYERS: MIN_PLAYERS, VOTE_SECS: VOTE_SECS, TALK_SECS: TALK_SECS,
    BASE: BASE, SPEED: SPEED, LONE_ALONE: LONE_ALONE, LONE_SMALL: LONE_SMALL, JUDGE_PER: JUDGE_PER, JUDGE_MAX: JUDGE_MAX,
    AGREE_ALL: AGREE_ALL, AGREE_KEEP: AGREE_KEEP, BONUS: BONUS, EGG: EGG, EGG_ALONE: EGG_ALONE,
    MODES: MODES, MIX_ORDER: MIX_ORDER, TILES: TILES, AVATARS: AVATARS,
    makeRng: makeRng, shuffle: shuffle, roomCode: roomCode, cleanCode: cleanCode, cleanName: cleanName, cleanAvatar: cleanAvatar,
    modeFor: modeFor, plan: plan, soloPlan: soloPlan, SOLO_ROUNDS: SOLO_ROUNDS, SOLO_SKIP: SOLO_SKIP, assignOwners: assignOwners, tally: tally, leaders: leaders, speedPoints: speedPoints,
    scoreRound: scoreRound, talkPrompt: talkPrompt, standings: standings
  };
});
