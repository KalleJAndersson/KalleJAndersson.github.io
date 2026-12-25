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
    flock: { id: 'flock', icon: '🐑', name: 'Flocken', short: 'Rösta som de flesta', long: 'Välj den du tror att FLEST väljer. Snabba svar ger extra poäng.' },
    judge: { id: 'judge', icon: '👑', name: 'Domaren', short: 'Gissa domarens val', long: 'En i taget är domare och bestämmer i hemlighet. Alla andra gissar vad domaren väljer.' },
    agree: { id: 'agree', icon: '🤝', name: 'Enas!', short: 'Försvara din sak, enas sen', long: 'Alla får varsin sak att försvara. Prata, övertyga, och rösta sedan. Bara om ALLA väljer samma blir det poäng.' },
    lone: { id: 'lone', icon: '🦄', name: 'Enstöring', short: 'Var ensam om ditt val', long: 'Poäng om ingen annan väljer samma som du. Tänk annorlunda!' },
    clue: { id: 'clue', icon: '🔍', name: 'Ledtråden', short: 'Vilken sak gäller ledtråden?', long: 'En ledtråd visas. Hitta saken den handlar om, så fort du kan!' },
    egg: { id: 'egg', icon: '🥚', name: 'Guldägget', short: 'Hitta det gömda ägget', long: 'Ankan har gömt ett guldägg under en av sakerna. Gissa var! Ren tur.' },
    mix: { id: 'mix', icon: '🎲', name: 'Mix', short: 'Slumpat läge varje gång', long: 'Varje omgång lottas ett nytt läge. Ingen vet vad som kommer!' }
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
  var SOLO_SKIP = ['Mat:Pizza', 'Rymden:Månen', 'Småkryp:Fjäril', 'Kroppen:Öra', 'Röra på sig:Cykla', 'Vatten:Våg', 'Gult och lila:Majs',
    'Sommar:Segelbåt', 'Dinosaurier och sånt:T-rex', 'Djurungar:Kyckling', 'På lekplatsen:Sandlåda', 'Bokstäver:L', 'Ord som rimmar:Ljus', 'Saker med hjul:Sparkcykel'];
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
      if (res.judgePick == null) return 'Domaren hann inte välja! Vad hade du valt?';
      return 'Domaren valde ' + it(res.judgePick) + '. Berätta varför, domare!' +
        (res.match.length ? '' : ' Ingen gissade rätt den här gången.');
    }
    if (res.mode === 'clue') {
      if (res.spot == null) return 'Vilken sak tror du ledtråden gällde?';
      return 'Ledtråden gällde ' + it(res.spot) + '. Kan ni hitta en ledtråd för någon av de andra?';
    }
    if (res.mode === 'egg') {
      if (res.spot == null) return 'Var tror ni ägget låg?';
      return res.match.length ? 'Ägget låg under ' + it(res.spot) + '! Hur visste ' + res.match.map(nm).join(' och ') + '?'
        : 'Ägget låg under ' + it(res.spot) + ' och ingen hittade det! Vilken sak ska bort, tycker ni?';
    }
    if (res.mode === 'agree') {
      return res.team ? 'Ni blev överens: ' + it(res.out) + ' ska bort! Vem övertygade er?'
        : 'Ni blev inte överens. Vem höll fast vid sin sak längst?';
    }
    if (!votedAll) return 'Ingen hann rösta! Vilken tycker ni ska bort?';
    if (res.mode === 'lone' && res.alone.length) {
      var p = pick(res.alone);
      return nm(p) + ' var ensam om sitt val. Förklara hur du tänkte!';
    }
    if (res.leaders.length > 1) return 'Oavgjort mellan ' + res.leaders.map(it).join(' och ') + '! Vilken borde vinna?';
    var top = res.leaders[0];
    if (res.counts[top] === votedAll && votedAll > 1) return pick([
      'Alla valde ' + it(top) + '! Kan någon hitta ett skäl för att en ANNAN ska bort?',
      'Helt enigt: ' + it(top) + '. Säg skälet samtidigt på tre, två, ett!'
    ]);
    var lonely = [];
    res.voters.forEach(function (list, slot) { if (list.length === 1 && slot !== top) lonely.push(list[0]); });
    if (lonely.length) { var q = pick(lonely); return nm(q) + ' valde något helt annat. Hur tänkte du?'; }
    return 'Flest valde ' + it(top) + '. Hur tänkte ni som valde något annat?';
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
