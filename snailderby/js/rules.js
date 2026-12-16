/*
 * The Mossbrook Snail Derby: game rules and state.
 *
 * A cozy betting incremental. Snails race every few seconds; you bet pretend
 * garden seeds on them. The frog bookie sets the odds from each snail's speed
 * alone and keeps a cut, so betting blind slowly loses. Your notebook (track
 * preferences, moods, the old tortoise's tips) is your edge. Breed and train
 * your own snails, enter them for purses, and climb from the village puddle to
 * the Moonlight Derby where the stakes are in the quadrillions.
 *
 * Pretend seeds only: no real money, nothing to buy.
 *
 * No DOM code here, so the same rules run in the browser, in a desktop
 * wrapper (Electron / NW.js for Steam) and in Node for tests and balance sims.
 */
(function (root) {
  'use strict';

  var SAVE_VERSION = 1;
  var OFFLINE_CAP_SECONDS = 8 * 60 * 60;
  var FIELD = 5;              // snails per race
  var K = 3;                  // how strongly strength decides the winner
  var OVERROUND = 1.18;       // the frog's cut: odds pay about 15% less than fair
  var PADDOCK = 10;           // seconds to bet before the bell
  var RACE = 7;               // seconds the race takes on screen
  var DONE = 2.5;             // seconds the result stays up
  var HATCH_RACES = 3;
  var STREAK_STEP = 0.1;      // +10% per win in a row
  var STREAK_MAX = 5;
  var PLACE_PURSE = [1, 0.4, 0.15];

  var TRACKS = ['dry', 'damp', 'wet'];
  var TRACK_INFO = {
    dry:  { icon: '☀️', name: 'Dry' },
    damp: { icon: '⛅', name: 'Damp' },
    wet:  { icon: '🌧️', name: 'Wet' }
  };
  var MOODS = [
    { id: 'grumpy', icon: '😒', name: 'Grumpy', mult: 0.8,  weight: 1 },
    { id: 'fine',   icon: '🙂', name: 'Fine',   mult: 1,    weight: 2 },
    { id: 'perky',  icon: '😄', name: 'Perky',  mult: 1.25, weight: 1 }
  ];

  // Race meets. rival = typical rival speed, cap = biggest bet the frog takes,
  // purse = prize for a win by your own snail, license = seeds to join.
  var TIERS = [
    { id: 'puddle',  name: 'Puddle Dash',          icon: '💧', rival: 10 },
    { id: 'path',    name: 'Garden Path Stakes',    icon: '🪴' },
    { id: 'cabbage', name: 'Cabbage Patch Cup',     icon: '🥬' },
    { id: 'fair',    name: 'Mossbrook Fair',        icon: '🎪' },
    { id: 'dewdrop', name: 'County Dewdrop Derby',  icon: '🌼' },
    { id: 'river',   name: 'Riverbank Royal',       icon: '🏞️' },
    { id: 'harvest', name: 'Harvest Moon Classic',  icon: '🎃' },
    { id: 'moon',    name: 'The Moonlight Derby',   icon: '🌕' }
  ];
  TIERS.forEach(function (t, i) {
    t.rival = 10 * Math.pow(2.2, i);
    t.cap = i === 0 ? 250 : 100 * Math.pow(80, i);
    t.purse = 0.5 * t.cap;
    t.license = i === 0 ? 0 : 0.1 * t.cap;
    t.bloodline = 1.15 * t.rival;   // the fastest your snails can be bred while this is your best meet
    t.night = i >= 6;
  });

  // One-off upgrades. kind decides what they do.
  var UPGRADES = [
    { id: 'formbook',  name: 'Form Book',            icon: '📖', cost: 30,     kind: 'pref',       text: 'Notes on every snail. Shows which track each one likes.' },
    { id: 'lettuce',   name: 'Lettuce Patch',        icon: '🥬', cost: 120,    kind: 'income', mult: 2, text: 'Crunchy breakfasts. Your stable earns ×2.' },
    { id: 'hutch2',    name: 'Second Hutch',         icon: '🏠', cost: 250,    kind: 'slot',       text: 'Room for one more snail or egg.' },
    { id: 'whisperer', name: 'Snail Whisperer',      icon: '👂', cost: 900,    kind: 'mood',       text: 'Your cousin can tell how each snail feels today.' },
    { id: 'burrow',    name: 'Breeding Burrow',      icon: '🪺', cost: 2500,   kind: 'breed',      text: 'Pair two of your snails. The egg is often a bit faster than both.' },
    { id: 'clover',    name: 'Four-Leaf Clover',     icon: '🍀', cost: 6000,   kind: 'payout', mult: 1.25, text: 'Winning bets pay ×1.25.' },
    { id: 'bell',      name: 'Quick Bell',           icon: '🔔', cost: 15000,  kind: 'paddock', value: 7, text: 'Shorter wait between races (7 s to bet).' },
    { id: 'tortoise',  name: 'Old Tortoise',         icon: '🐢', cost: 4e4,    kind: 'tip',        text: 'Has watched every race since 1952. Puts a ⭐ on the best value bet.' },
    { id: 'hutch3',    name: 'Third Hutch',          icon: '🏡', cost: 1.2e5,  kind: 'slot',       text: 'Room for one more snail or egg.' },
    { id: 'jar',       name: "Grandma's Jar",        icon: '🫙', cost: 3e5,    kind: 'consolation', value: 0.25, text: 'Grandma gives back a quarter of every losing bet.' },
    { id: 'cucumber',  name: 'Cucumber Slices',      icon: '🥒', cost: 1e6,    kind: 'income', mult: 3, text: 'Cool and juicy. Your stable earns ×3.' },
    { id: 'moss',      name: 'Warm Moss',            icon: '🌿', cost: 4e6,    kind: 'hatch', value: 2, text: 'Eggs hatch after 2 races instead of 3.' },
    { id: 'toad',      name: 'Tipster Toad',         icon: '🐸', cost: 1.5e7,  kind: 'auto',       text: 'Bets for you on the best value snail when you look away.' },
    { id: 'tonic',     name: 'Dewdrop Tonic',        icon: '💧', cost: 2e8,    kind: 'income', mult: 3, text: 'Collected at dawn. Your stable earns ×3.' },
    { id: 'acorn',     name: 'Lucky Acorn',          icon: '🌰', cost: 1e9,    kind: 'payout', mult: 1.5, text: 'Winning bets pay ×1.5.' },
    { id: 'hutch4',    name: 'Garden Shed',          icon: '🛖', cost: 5e9,    kind: 'slot',       text: 'Room for one more snail or egg.' },
    { id: 'mole',      name: 'Matchmaker Mole',      icon: '🦔', cost: 3e10,   kind: 'autobreed',  text: 'Pairs your two fastest snails whenever a hutch is free.' },
    { id: 'berries',   name: 'Wild Strawberries',    icon: '🍓', cost: 2e11,   kind: 'income', mult: 4, text: 'Sweet and red. Your stable earns ×4.' },
    { id: 'lanterns',  name: 'Firefly Lanterns',     icon: '🏮', cost: 2e12,   kind: 'paddock', value: 4, text: 'Races start sooner (4 s to bet).' },
    { id: 'ladybird',  name: 'Ladybird Charm',       icon: '🐞', cost: 3e13,   kind: 'payout', mult: 2, text: 'Winning bets pay ×2.' },
    { id: 'hutch5',    name: 'Glass Terrarium',      icon: '🫧', cost: 2e14,   kind: 'slot',       text: 'Room for one more snail or egg.' },
    { id: 'roses',     name: 'Rose Petal Bed',       icon: '🌹', cost: 3e15,   kind: 'income', mult: 5, text: 'Sleep like royalty. Your stable earns ×5.' }
  ];

  var START_SLOTS = 2;

  var ADJ = ['Little', 'Mossy', 'Gentle', 'Sleepy', 'Brave', 'Dewy', 'Rusty', 'Lucky', 'Humble', 'Velvet', 'Tiny', 'Grand', 'Muddy', 'Polite', 'Shiny', 'Wobbly', 'Patient', 'Curly'];
  var NOUN = ['Comet', 'Thunder', 'Rocket', 'Biscuit', 'Pebble', 'Clover', 'Lightning', 'Turnip', 'Whirlwind', 'Pudding', 'Bramble', 'Tornado', 'Meteor', 'Dumpling', 'Zephyr', 'Teacup', 'Blizzard', 'Muffin'];

  // ----- seeded random, kept in the state so saves replay the same -----

  function rand(s) {
    var t = (s.seed = (s.seed + 0x6D2B79F5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function pick(s, list) { return list[Math.floor(rand(s) * list.length)]; }
  function pickMood(s) {
    var r = rand(s) * 4;
    return r < 1 ? 'grumpy' : r < 3 ? 'fine' : 'perky';
  }

  function findUpgrade(id) {
    for (var i = 0; i < UPGRADES.length; i++) if (UPGRADES[i].id === id) return UPGRADES[i];
    return null;
  }
  function moodInfo(id) {
    for (var i = 0; i < MOODS.length; i++) if (MOODS[i].id === id) return MOODS[i];
    return MOODS[1];
  }

  function makeSnail(s, genes, extra) {
    var sn = {
      id: s.nextId++,
      name: pick(s, ADJ) + ' ' + pick(s, NOUN),
      genes: genes,
      pref: pick(s, TRACKS),
      hue: Math.floor(rand(s) * 360),
      pattern: Math.floor(rand(s) * 3),
      gen: 1
    };
    if (extra) Object.keys(extra).forEach(function (k) { sn[k] = extra[k]; });
    return sn;
  }

  function newState(seed, carry) {
    var s = {
      version: SAVE_VERSION,
      seed: (seed === undefined ? Date.now() : seed) | 0,
      seeds: 50,
      earned: 0,            // seeds won this season (bets + purses + stable)
      lifetime: 0,
      shells: 0,            // golden shells from festivals
      season: 1,
      tier: 0,              // the meet you are racing at
      unlocked: 0,          // the highest meet you have a license for
      owned: {},
      stable: [],
      eggs: [],
      nextId: 1,
      champion: null,       // id of your snail that races, or null
      race: null,
      bet: null,            // { runner: index, stake: seeds }
      stakeFrac: 0.25,
      autoBet: true,
      streak: 0,
      stats: { races: 0, bets: 0, wins: 0, staked: 0, returned: 0, purses: 0 },
      won: false,           // your own snail won the Moonlight Derby
      time: 0
    };
    UPGRADES.forEach(function (u) { s.owned[u.id] = false; });
    if (carry) {
      s.shells = carry.shells; s.season = carry.season; s.lifetime = carry.lifetime;
      s.won = false;
    }
    var first = makeSnail(s, carry && carry.keep ? carry.keep.genes : 9, carry && carry.keep ? { name: carry.keep.name, pref: carry.keep.pref, hue: carry.keep.hue, pattern: carry.keep.pattern, gen: carry.keep.gen } : { name: 'Pebble', hue: 28, pattern: 0 });
    s.stable.push(first);
    s.champion = first.id;
    newRace(s);
    return s;
  }

  // ----- multipliers -----

  function incomeMult(s) {
    var m = shellMult(s);
    UPGRADES.forEach(function (u) { if (u.kind === 'income' && s.owned[u.id]) m *= u.mult; });
    return m;
  }
  function shellMult(s) { return 1 + 0.05 * s.shells; }
  function payoutMult(s) {
    var m = shellMult(s);
    UPGRADES.forEach(function (u) { if (u.kind === 'payout' && s.owned[u.id]) m *= u.mult; });
    return m;
  }
  function streakMult(s) { return 1 + STREAK_STEP * Math.min(s.streak, STREAK_MAX); }
  function consolation(s) { return s.owned.jar ? findUpgrade('jar').value : 0; }
  function paddockSeconds(s) {
    var p = PADDOCK;
    UPGRADES.forEach(function (u) { if (u.kind === 'paddock' && s.owned[u.id]) p = Math.min(p, u.value); });
    return p;
  }
  function hatchRaces(s) { return s.owned.moss ? findUpgrade('moss').value : HATCH_RACES; }
  function slots(s) {
    var n = START_SLOTS;
    UPGRADES.forEach(function (u) { if (u.kind === 'slot' && s.owned[u.id]) n++; });
    return n;
  }
  function freeSlots(s) { return slots(s) - s.stable.length - s.eggs.length; }
  function speedOf(s, sn) { return sn.genes; }
  function knows(s, what) {
    if (what === 'pref') return !!s.owned.formbook;
    if (what === 'mood') return !!s.owned.whisperer;
    if (what === 'tip') return !!s.owned.tortoise;
    return false;
  }

  // Seeds a second from your stable: every snail runs practice heats at your
  // best meet. A snail as fast as the rivals there earns 0.05% of the purse a
  // second; slower ones much less.
  function snailIncome(s, sn) {
    var t = TIERS[s.unlocked];
    var r = Math.min(speedOf(s, sn) / t.rival, 2);
    return t.purse * 0.0005 * r * r * r * incomeMult(s);
  }
  function incomePerSecond(s) {
    var total = 0;
    s.stable.forEach(function (sn) { total += snailIncome(s, sn); });
    return total;
  }

  // ----- the race -----

  function prefMult(pref, track) {
    if (pref === track) return 1.3;
    if (pref === 'damp' || track === 'damp') return 1;
    return 0.75;
  }
  function strength(r, track) { return r.speed * prefMult(r.pref, track) * moodInfo(r.mood).mult; }

  // Plackett-Luce: the chance to win is strength^K over the sum.
  function winChances(weights) {
    var sum = 0, out = [];
    weights.forEach(function (w) { sum += Math.pow(w, K); });
    weights.forEach(function (w) { out.push(Math.pow(w, K) / sum); });
    return out;
  }

  function roundOdds(o) {
    if (o < 1.2) return 1.2;
    if (o < 10) return Math.floor(o * 10) / 10;
    if (o < 50) return Math.floor(o);
    return 50;
  }

  function newRace(s) {
    var t = TIERS[s.tier];
    var runners = [];
    var champ = championSnail(s);
    for (var i = 0; i < FIELD; i++) {
      runners.push({
        name: pick(s, ADJ) + ' ' + pick(s, NOUN),
        speed: t.rival * (0.7 + 0.6 * rand(s)),
        pref: pick(s, TRACKS),
        mood: pickMood(s),
        hue: Math.floor(rand(s) * 360),
        pattern: Math.floor(rand(s) * 3),
        own: false
      });
    }
    if (champ) {
      var lane = Math.floor(rand(s) * FIELD);
      runners[lane] = {
        name: champ.name, speed: speedOf(s, champ), pref: champ.pref, mood: pickMood(s),
        hue: champ.hue, pattern: champ.pattern, own: true, snailId: champ.id
      };
    }
    var track = pick(s, TRACKS);
    var trueP = winChances(runners.map(function (r) { return strength(r, track); }));
    var bookP = winChances(runners.map(function (r) { return r.speed; }));
    runners.forEach(function (r, i) {
      r.p = trueP[i];
      r.odds = roundOdds(1 / (bookP[i] * OVERROUND));
    });
    s.race = {
      no: s.stats.races + 1,
      tier: s.tier,
      track: track,
      runners: runners,
      phase: 'paddock',
      t: paddockSeconds(s),
      dur: RACE,
      order: null
    };
    s.bet = null;
  }

  // Each runner's chance to win as far as you can tell. Things you cannot see
  // count as average.
  function knownChances(s) {
    var race = s.race;
    return winChances(race.runners.map(function (r) {
      var w = r.speed;
      if (r.own || knows(s, 'pref')) w *= prefMult(r.pref, race.track);
      else w *= 0.983;  // average of 1.3 / 1 / 0.75 over the three tracks
      if (r.own || knows(s, 'mood')) w *= moodInfo(r.mood).mult;
      else w *= 1.0125; // average mood
      return w;
    }));
  }
  // Expected return of one seed on each runner, by what you know.
  function knownValue(s) {
    var p = knownChances(s), pm = payoutMult(s) * streakMult(s), c = consolation(s);
    return s.race.runners.map(function (r, i) { return p[i] * r.odds * pm + (1 - p[i]) * c; });
  }
  function bestValue(s) {
    var v = knownValue(s), best = 0;
    for (var i = 1; i < v.length; i++) if (v[i] > v[best]) best = i;
    return { index: best, value: v[best] };
  }

  function betCap(s) { return TIERS[s.race ? s.race.tier : s.tier].cap; }
  function stakeFor(s, frac) {
    return Math.max(0, Math.min(betCap(s), Math.floor(s.seeds * frac)));
  }

  function placeBet(s, index, stake) {
    if (!s.race || s.race.phase !== 'paddock') return false;
    if (index < 0 || index >= s.race.runners.length) return false;
    if (s.bet) { s.seeds += s.bet.stake; s.bet = null; }  // change your mind
    stake = Math.floor(Math.min(stake, betCap(s), s.seeds));
    if (stake < 1) return false;
    s.seeds -= stake;
    s.bet = { runner: index, stake: stake };
    return true;
  }
  function cancelBet(s) {
    if (!s.bet || !s.race || s.race.phase !== 'paddock') return false;
    s.seeds += s.bet.stake;
    s.bet = null;
    return true;
  }

  function autoBet(s) {
    if (!s.owned.toad || !s.autoBet || s.bet) return false;
    var b = bestValue(s);
    if (b.value <= 1) return false;
    return placeBet(s, b.index, stakeFor(s, s.stakeFrac));
  }

  function startRace(s) {
    var race = s.race;
    var weights = race.runners.map(function (r) { return Math.pow(strength(r, race.track), K); });
    var left = weights.map(function (w, i) { return i; }), order = [];
    while (left.length) {
      var sum = 0;
      left.forEach(function (i) { sum += weights[i]; });
      var x = rand(s) * sum, j = 0;
      for (; j < left.length - 1; j++) { x -= weights[left[j]]; if (x < 0) break; }
      order.push(left[j]);
      left.splice(j, 1);
    }
    race.order = order;
    race.wobble = race.runners.map(function () { return rand(s) * 6.28; });
    race.phase = 'racing';
    race.t = race.dur;
  }

  function gain(s, amount) {
    s.seeds += amount;
    s.earned += amount;
    s.lifetime += amount;
  }

  function finishRace(s, events) {
    var race = s.race, t = TIERS[race.tier];
    s.stats.races++;
    var winner = race.order[0];
    var result = { winner: winner, bet: null, purse: 0 };
    if (s.bet) {
      var b = s.bet;
      s.stats.bets++;
      s.stats.staked += b.stake;
      if (b.runner === winner) {
        var pay = Math.floor(b.stake * race.runners[winner].odds * payoutMult(s) * streakMult(s));
        gain(s, pay - b.stake);
        s.seeds += b.stake;
        s.stats.wins++;
        s.stats.returned += pay;
        s.streak++;
        result.bet = { won: true, stake: b.stake, pay: pay };
      } else {
        var back = Math.floor(b.stake * consolation(s));
        s.seeds += back;
        s.stats.returned += back;
        s.streak = 0;
        result.bet = { won: false, stake: b.stake, pay: back };
      }
      s.bet = null;
    }
    for (var place = 0; place < PLACE_PURSE.length; place++) {
      var r = race.runners[race.order[place]];
      if (r.own) {
        var purse = Math.floor(t.purse * PLACE_PURSE[place] * shellMult(s));
        gain(s, purse);
        s.stats.purses += purse;
        result.purse = purse;
        result.ownPlace = place + 1;
        if (place === 0 && race.tier === TIERS.length - 1 && !s.won) {
          s.won = true;
          events.push({ type: 'derby' });
        }
      }
    }
    race.result = result;
    race.phase = 'done';
    race.t = DONE;
    events.push({ type: 'finish', result: result });
  }

  // ----- stable -----

  function championSnail(s) {
    for (var i = 0; i < s.stable.length; i++) if (s.stable[i].id === s.champion) return s.stable[i];
    return null;
  }
  function findSnail(s, id) {
    for (var i = 0; i < s.stable.length; i++) if (s.stable[i].id === id) return s.stable[i];
    return null;
  }
  function setChampion(s, id) {
    if (id !== null && !findSnail(s, id)) return false;
    s.champion = id;
    return true;
  }
  function release(s, id) {
    if (s.stable.length <= 1) return false;
    var i = s.stable.indexOf(findSnail(s, id));
    if (i < 0) return false;
    s.stable.splice(i, 1);
    if (s.champion === id) s.champion = null;
    return true;
  }

  function breedCost(s, a, b) {
    return Math.floor(TIERS[s.unlocked].cap * 0.05);
  }
  function canBreed(s, a, b) {
    return !!(s.owned.burrow && a && b && a !== b && freeSlots(s) > 0 && s.seeds >= breedCost(s, a, b));
  }
  function breed(s, idA, idB) {
    var a = findSnail(s, idA), b = findSnail(s, idB);
    if (!canBreed(s, a, b)) return false;
    s.seeds -= breedCost(s, a, b);
    var genes = Math.min(bloodline(s), Math.sqrt(a.genes * b.genes) * (0.97 + 0.3 * rand(s)));
    var pref = rand(s) < 0.1 ? pick(s, TRACKS) : (rand(s) < 0.5 ? a.pref : b.pref);
    var hue = Math.round((a.hue + b.hue) / 2 + (rand(s) - 0.5) * 60 + 360) % 360;
    s.eggs.push({ genes: genes, pref: pref, hue: hue, pattern: rand(s) < 0.5 ? a.pattern : b.pattern,
                  gen: Math.max(a.gen, b.gen) + 1, races: hatchRaces(s), parents: [a.name, b.name] });
    return true;
  }

  // Breeding can't beat the bloodlines around your best meet: a new license
  // brings faster snails to pair with.
  function bloodline(s) { return TIERS[s.unlocked].bloodline; }

  // A wild egg from the market, a bit slower than a middling rival at your best meet.
  function marketGenes(s) { return TIERS[s.unlocked].rival * 0.75; }
  function marketCost(s) { return Math.floor(TIERS[s.unlocked].cap * 0.15); }
  function buyEgg(s) {
    if (freeSlots(s) <= 0 || s.seeds < marketCost(s)) return false;
    s.seeds -= marketCost(s);
    s.eggs.push({ genes: marketGenes(s) * (0.85 + 0.3 * rand(s)), pref: pick(s, TRACKS), hue: Math.floor(rand(s) * 360),
                  pattern: Math.floor(rand(s) * 3), gen: 1, races: hatchRaces(s), wild: true });
    return true;
  }

  function hatchEggs(s, events) {
    for (var i = s.eggs.length - 1; i >= 0; i--) {
      var e = s.eggs[i];
      e.races--;
      if (e.races <= 0) {
        s.eggs.splice(i, 1);
        var sn = makeSnail(s, e.genes, { pref: e.pref, hue: e.hue, pattern: e.pattern, gen: e.gen });
        s.stable.push(sn);
        events.push({ type: 'hatch', snail: sn });
        var champ = championSnail(s);
        if (!champ || speedOf(s, sn) > speedOf(s, champ)) s.champion = sn.id;
      }
    }
  }

  function fastestTwo(s) {
    var list = s.stable.slice().sort(function (x, y) { return y.genes - x.genes; });
    return list.length >= 2 ? [list[0], list[1]] : null;
  }

  // Keeps the hutches flowing: if full, let the slowest snail go, then pair
  // the two fastest.
  function autoBreed(s) {
    if (!s.owned.mole || !s.owned.burrow) return false;
    var pair = fastestTwo(s);
    if (!pair) return false;
    if (freeSlots(s) <= 0 && s.eggs.length === 0 && s.stable.length >= 3) {
      var slow = s.stable.slice().sort(function (x, y) { return x.genes - y.genes; })[0];
      if (slow.id !== s.champion) release(s, slow.id);
    }
    return breed(s, pair[0].id, pair[1].id);
  }

  // ----- shop and meets -----

  function canBuy(s, id) {
    var u = findUpgrade(id);
    return !!(u && !s.owned[id] && s.seeds >= u.cost);
  }
  function buy(s, id) {
    if (!canBuy(s, id)) return false;
    s.seeds -= findUpgrade(id).cost;
    s.owned[id] = true;
    return true;
  }
  function canLicense(s) {
    var n = s.unlocked + 1;
    return n < TIERS.length && s.seeds >= TIERS[n].license;
  }
  function license(s) {
    if (!canLicense(s)) return false;
    s.unlocked++;
    s.seeds -= TIERS[s.unlocked].license;
    return true;
  }
  // Moving meets takes effect from the next race.
  function setTier(s, i) {
    if (i < 0 || i > s.unlocked) return false;
    s.tier = i;
    if (s.race && s.race.phase === 'paddock' && !s.bet) newRace(s);
    return true;
  }

  // ----- festival (prestige) -----

  function shellsFor(earned) { return Math.floor(Math.cbrt(earned / 1e12)); }
  function canFestival(s) { return shellsFor(s.earned) >= 1; }
  function festival(s, keepId) {
    if (!canFestival(s)) return null;
    var keep = findSnail(s, keepId) || championSnail(s) || s.stable[0];
    var next = newState(s.seed, {
      shells: s.shells + shellsFor(s.earned), season: s.season + 1, lifetime: s.lifetime,
      // the snail you keep is out of practice after the festival
      keep: { name: keep.name, genes: Math.max(9, Math.sqrt(keep.genes)), pref: keep.pref, hue: keep.hue, pattern: keep.pattern, gen: keep.gen }
    });
    next.stakeFrac = s.stakeFrac;
    next.autoBet = s.autoBet;
    return next;
  }

  // ----- time -----

  // Pretend seeds never run out: if you are nearly broke when a race opens,
  // the neighbours chip in so you can keep playing.
  function allowance(s) { return Math.max(10, Math.floor(TIERS[s.tier].cap * 0.02)); }

  function tick(s, dt) {
    var events = [];
    s.time += dt;
    var inc = incomePerSecond(s) * dt;
    if (inc > 0) gain(s, inc);
    var left = dt;
    var guard = 0;
    while (left > 0 && guard++ < 1000) {
      var step = Math.min(left, s.race.t);
      s.race.t -= step;
      left -= step;
      if (s.race.t > 1e-9) break;
      advancePhase(s, events);
    }
    return events;
  }

  function advancePhase(s, events) {
    var race = s.race;
    if (race.phase === 'paddock') { startRace(s); events.push({ type: 'start' }); }
    else if (race.phase === 'racing') finishRace(s, events);
    else {
      hatchEggs(s, events);
      autoBreed(s);
      newRace(s);
      if (s.seeds < allowance(s)) {
        events.push({ type: 'allowance', amount: allowance(s) - s.seeds });
        s.seeds = allowance(s);
      }
      autoBet(s);
      events.push({ type: 'paddock' });
    }
  }

  // Ring the bell now instead of waiting out the paddock.
  function ringBell(s) {
    if (!s.race || s.race.phase !== 'paddock') return [];
    s.race.t = 0;
    var events = [];
    advancePhase(s, events);
    return events;
  }

  // While away only the stable earns (no bets are placed for you).
  function offline(s, seconds) {
    seconds = Math.max(0, Math.min(seconds, OFFLINE_CAP_SECONDS));
    var amount = incomePerSecond(s) * seconds;
    gain(s, amount);
    return amount;
  }

  // ----- saves -----

  function serialize(s) { return JSON.stringify(s); }
  function deserialize(text) {
    var data = JSON.parse(text);
    if (!data || data.version !== SAVE_VERSION) return null;
    var s = newState(data.seed);
    Object.keys(s).forEach(function (k) { if (data[k] !== undefined) s[k] = data[k]; });
    UPGRADES.forEach(function (u) { if (typeof s.owned[u.id] !== 'boolean') s.owned[u.id] = false; });
    if (!s.race || !s.race.runners) newRace(s);
    return s;
  }

  var api = {
    SAVE_VERSION: SAVE_VERSION, FIELD: FIELD, K: K, OVERROUND: OVERROUND, TIERS: TIERS, UPGRADES: UPGRADES,
    TRACKS: TRACKS, TRACK_INFO: TRACK_INFO, MOODS: MOODS, OFFLINE_CAP_SECONDS: OFFLINE_CAP_SECONDS,
    STREAK_MAX: STREAK_MAX, PLACE_PURSE: PLACE_PURSE,
    rand: rand, newState: newState, findUpgrade: findUpgrade, moodInfo: moodInfo,
    incomeMult: incomeMult, bloodline: bloodline, payoutMult: payoutMult, streakMult: streakMult, shellMult: shellMult, consolation: consolation,
    paddockSeconds: paddockSeconds, slots: slots, freeSlots: freeSlots, speedOf: speedOf, knows: knows,
    snailIncome: snailIncome, incomePerSecond: incomePerSecond, prefMult: prefMult, strength: strength,
    winChances: winChances, roundOdds: roundOdds, newRace: newRace, knownChances: knownChances,
    knownValue: knownValue, bestValue: bestValue, betCap: betCap, stakeFor: stakeFor, placeBet: placeBet,
    cancelBet: cancelBet, autoBet: autoBet, startRace: startRace, championSnail: championSnail, findSnail: findSnail,
    setChampion: setChampion, release: release, breedCost: breedCost, canBreed: canBreed, breed: breed,
    marketGenes: marketGenes, marketCost: marketCost, buyEgg: buyEgg, fastestTwo: fastestTwo, autoBreed: autoBreed,
    canBuy: canBuy, buy: buy, canLicense: canLicense, license: license, setTier: setTier,
    shellsFor: shellsFor, canFestival: canFestival, festival: festival, allowance: allowance,
    tick: tick, ringBell: ringBell, offline: offline, serialize: serialize, deserialize: deserialize
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SnailRules = api;
})(this);
