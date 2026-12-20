/*
 * The Peasant's Bargain: game rules and state.
 *
 * This file has no DOM code, so the same rules run in the browser, in a
 * desktop wrapper (Electron / NW.js for Steam) and in Node for balance tests.
 */
(function (root) {
  'use strict';

  var SQUARES = 64;
  var SAVE_VERSION = 1;
  var OFFLINE_CAP_SECONDS = 8 * 60 * 60;

  // Favor makers: people at court who soften the king. Paid for in grain.
  var COURTIERS = [
    { id: 'flatterer',  name: 'Village Flatterer',  icon: '🗣️', rate: 0.5,   cost: 12,    text: 'Praises the king\'s beard. Loudly.' },
    { id: 'storyteller',name: 'Storyteller',        icon: '📜', rate: 4,     cost: 150,   text: 'Tells tales where the king always wins.' },
    { id: 'tutor',      name: 'Chess Tutor',        icon: '♟️', rate: 32,    cost: 2.5e3, text: 'Lets the king win. Most of the time.' },
    { id: 'poet',       name: 'Court Poet',         icon: '🪶', rate: 280,   cost: 5e4,   text: 'Rhymes "majesty" with "generosity".' },
    { id: 'astrologer', name: 'Royal Astrologer',   icon: '🔭', rate: 2600,  cost: 1.2e6, text: 'The stars favor honoring bargains.' },
    { id: 'vizier',     name: 'Bribed Vizier',      icon: '🧔', rate: 2.6e4, cost: 4e7,   text: 'Whispers "a king keeps his word".' },
    { id: 'confidant',  name: 'Queen\'s Confidant', icon: '👸', rate: 2.8e5, cost: 2e9,   text: 'The queen thinks the deal is charming.' },
    { id: 'prophet',    name: 'Wandering Prophet',  icon: '🧙', rate: 3.2e6, cost: 1.2e11,text: 'Foretells ruin for oath-breakers.' },
    { id: 'chronicler', name: 'Royal Chronicler',   icon: '📖', rate: 4e7,   cost: 1e13,  text: 'Writes the king\'s legacy. In ink.' },
    { id: 'emissary',   name: 'Foreign Emissary',   icon: '🐘', rate: 5e8,   cost: 1e15,  text: 'Whole empires are watching, sire.' }
  ];

  // Grain makers: the peasant's own fields. Small, steady income.
  var FIELDS = [
    { id: 'paddy',   name: 'Muddy Paddy',      icon: '🌾', rate: 1,     cost: 20,    text: 'A patch of mud and hope.' },
    { id: 'terrace', name: 'Hillside Terrace', icon: '⛰️', rate: 14,    cost: 600,   text: 'Steps of rice up the mountain.' },
    { id: 'wheel',   name: 'Water Wheel',      icon: '🎡', rate: 180,   cost: 2e4,   text: 'The river does the work.' },
    { id: 'delta',   name: 'River Delta Farm', icon: '🏞️', rate: 2500,  cost: 7e5,   text: 'Fields as far as you can see.' },
    { id: 'guild',   name: 'Farmers\' Guild',  icon: '🤝', rate: 4e4,   cost: 3e7,   text: 'Every farmer owes you a favor.' }
  ];

  // Kingdom works: the king cannot pay what he does not have, so the peasant
  // makes the realm richer. Each multiplies the royal harvest.
  var WORKS = [
    { id: 'canals',   name: 'Royal Canals',          icon: '🚣', mult: 2,   cost: 5e3,  growth: 2.15,   text: 'Water for the king\'s fields. Harvest ×2.' },
    { id: 'silos',    name: 'Rat-Proof Silos',       icon: '🐈', mult: 3,   cost: 5e4,  growth: 3.5,    text: 'Fewer grains lost to rats. Harvest ×3.' },
    { id: 'market',   name: 'Rice Market',           icon: '⚖️', mult: 5,   cost: 2e7,  growth: 6,  text: 'Farmers sell their rice to the crown. Harvest ×5.' },
    { id: 'province', name: 'Annex a Province',      icon: '🏰', mult: 10,  cost: 1e9,  growth: 9,  text: 'More land, more rice. Harvest ×10.' },
    { id: 'mint',     name: 'Royal Mint',            icon: '🪙', mult: 20,  cost: 1e11, growth: 18, text: 'Coins buy rice from every neighbour. Harvest ×20.' },
    { id: 'fleet',    name: 'Overseas Rice Fleet',   icon: '⛵', mult: 100, cost: 1e13, growth: 70, text: 'Buy rice from distant shores. Harvest ×100.' },
    { id: 'caravan',  name: 'Silk Road Caravans',    icon: '🐫', mult: 1000,cost: 1e16, growth: 600,text: 'Rice from the far side of the world. Harvest ×1000.' }
  ];

  // The king's counter-offers. Each appears once per run, right after its
  // square is claimed. Every choice has an upside, so the player has to pick.
  // Effects: favor / grain / harvest multiply those rates for the rest of the
  // run, favorCost multiplies the favor each square needs, giveGrain is a
  // one-off gift of grains, gamble is the coin toss and endNow ends the run.
  var OFFERS = [
    { square: 10, id: 'sack', title: 'A sack to go away',
      king: 'Peasant, take a whole sack of rice now, and stop pestering me.',
      choices: [
        { label: 'Take the sack', text: '3,000 grains right now. The court thinks you are greedy: squares need 10% more favor.', fx: { giveGrain: 3000, favorCost: 1.1 } },
        { label: 'Politely refuse', text: 'The court admires your patience. Favor ×1.1.', fx: { favor: 1.1 } }
      ] },
    { square: 20, id: 'lord', title: 'Kneel, and be a lord',
      king: 'Kneel. I shall make you Lord of the Paddies. Lords do not ask for rice.',
      choices: [
        { label: 'Become a lord', text: 'Your fields grow rice ×3. Lords are expected to give back: favor ×0.9.', fx: { grain: 3, favor: 0.9 } },
        { label: 'Stay a peasant', text: 'The people cheer for you. Favor ×1.2.', fx: { favor: 1.2 } }
      ] },
    { square: 28, id: 'tax', title: 'The rice tax',
      king: 'Let me tax your fields. My granary fills, and you get paid sooner. Everyone wins.',
      choices: [
        { label: 'Accept the tax', text: 'Your fields grow half as much rice. The royal harvest ×4.', fx: { grain: 0.5, harvest: 4 } },
        { label: 'Keep your fields', text: 'Your fields stay yours. Your rice ×1.5, because you work harder out of spite.', fx: { grain: 1.5 } }
      ] },
    { square: 36, id: 'princess', title: 'The princess',
      king: 'Marry my daughter. Then the rice stays in the family, and so does the shame.',
      choices: [
        { label: 'Marry the princess', text: 'Royal family: favor ×3. But the in-laws watch closely: squares need 30% more favor.', fx: { favor: 3, favorCost: 1.3 } },
        { label: 'Stay single', text: 'The princess is relieved. She pays for a new canal: harvest ×2.', fx: { harvest: 2 } }
      ] },
    { square: 44, id: 'rematch', title: 'A rematch',
      king: 'One more game of chess. If I win, I keep your favor. If you win... name your prize.',
      choices: [
        { label: 'Play the rematch', text: 'A coin toss. Win: favor ×3 for good. Lose: all your favor and half your rice are gone.', fx: { gamble: true } },
        { label: 'Decline', text: 'Nothing changes. A bargain is a bargain.', fx: {} }
      ] },
    { square: 52, id: 'province', title: 'Half my kingdom',
      king: 'Take a province of your own. Its harvest is yours. Just stop with the squares for a while.',
      choices: [
        { label: 'Take the province', text: 'Your fields grow rice ×10, but squares need 50% more favor.', fx: { grain: 10, favorCost: 1.5 } },
        { label: 'A bargain is a bargain', text: 'The whole world respects your resolve. Favor ×1.3.', fx: { favor: 1.3 } }
      ] },
    { square: 60, id: 'crown', title: 'Take the crown now',
      king: 'Enough. Take my crown TODAY, and forgive me the last four squares.',
      choices: [
        { label: 'Take the crown', text: 'The bargain ends here, with mercy. You can found a new dynasty right away.', fx: { endNow: true } },
        { label: 'Every last grain', text: 'Four more squares. The biggest four. The king weeps. Favor ×1.2.', fx: { favor: 1.2 } }
      ] }
  ];

  // Heirlooms: one is chosen each time a new dynasty is founded, and kept for
  // every dynasty after. mods multiply the same numbers as the king's offers.
  var HEIRLOOMS = [
    { id: 'seeds',    icon: '🌱', name: 'Grandmother\'s Seeds',  text: 'Your fields grow rice ×3.',           mods: { grain: 3 } },
    { id: 'chessset', icon: '♞', name: 'The Winning Chess Set', text: 'Every bow is worth ×3 favor.',         mods: { bow: 3 } },
    { id: 'letter',   icon: '✉️', name: 'The Old King\'s Letter', text: 'Squares need 25% less favor.',       mods: { favorCost: 0.75 } },
    { id: 'map',      icon: '🗺️', name: 'Map of the Canals',     text: 'The royal harvest ×3.',               mods: { harvest: 3 } },
    { id: 'robe',     icon: '🥻', name: 'The Courtier\'s Robe',  text: 'Courtiers cost 25% less.',            mods: { courtCost: 0.75 } },
    { id: 'purse',    icon: '👛', name: 'The Family Purse',      text: 'Each run starts with 5,000 grains.', mods: {}, startGrain: 5000 }
  ];

  // Each new dynasty faces a new king with his own rules.
  var KINGS = [
    { id: 'laughing', icon: '🤴', name: 'The Laughing King', text: 'The classic bargain. No surprises.', mods: {} },
    { id: 'miser',    icon: '🤑', name: 'The Miser King',    text: 'His granary starts almost empty, but Kingdom works cost half.', mods: { workCost: 0.5 }, granary: 1e5 },
    { id: 'vain',     icon: '🪞', name: 'The Vain King',     text: 'Bows are worth ×5 favor, but courtiers earn half as much.', mods: { bow: 5, favor: 0.5 } },
    { id: 'scholar',  icon: '🧮', name: 'The Scholar King',  text: 'He does the sums: squares need ×2 favor, but each square impresses him twice as much.', mods: { favorCost: 2, awe: 2 } },
    { id: 'boy',      icon: '👦', name: 'The Boy King',      text: 'Easy to please: squares need half the favor, but his harvest is a quarter as big.', mods: { favorCost: 0.5, harvest: 0.25 } }
  ];

  // Visitors: they walk across the board now and then; click one before it
  // leaves for a short boost. Boost lengths are in seconds.
  var VISITORS = [
    { id: 'messenger', icon: '🏇', name: 'Royal Messenger', weight: 3, text: 'brings a sealed note of praise from the king' },
    { id: 'cart',      icon: '🛒', name: 'Runaway Rice Cart', weight: 3, text: 'spills rice at your door' },
    { id: 'festival',  icon: '🎉', name: 'Harvest Festival',  weight: 2, text: 'puts the whole court in a good mood: favor ×7 for 30 seconds' },
    { id: 'monsoon',   icon: '🌧️', name: 'Kind Monsoon',      weight: 2, text: 'soaks the royal fields: harvest ×10 for 30 seconds' },
    { id: 'jester',    icon: '🃏', name: 'Court Jester',      weight: 1, text: 'makes the king laugh so hard that bows are worth ×20 for 15 seconds' }
  ];

  // Achievements are kept across dynasties. Each one adds 2% to favor.
  var ACHIEVEMENTS = [
    { id: 'row1',     icon: '🍚', name: 'One Bowl Short',      text: 'Fill the first row.',                 test: function (s) { return s.claimed >= 8; } },
    { id: 'row2',     icon: '🧺', name: 'A Sack of Trouble',   text: 'Fill two rows.',                      test: function (s) { return s.claimed >= 16; } },
    { id: 'row3',     icon: '🏚️', name: 'Echoing Granary',     text: 'Fill three rows.',                    test: function (s) { return s.claimed >= 24; } },
    { id: 'half',     icon: '♟️', name: 'Half the Board',      text: 'Fill 32 squares.',                    test: function (s) { return s.claimed >= 32; } },
    { id: 'row6',     icon: '🏛️', name: 'Painted Doors',       text: 'Fill six rows.',                      test: function (s) { return s.claimed >= 48; } },
    { id: 'full',     icon: '👑', name: 'Every Last Grain',    text: 'Fill all 64 squares.',                test: function (s) { return s.claimed >= 64; } },
    { id: 'bow100',   icon: '🙇', name: 'Stiff Back',          text: 'Bow 100 times.',                      test: function (s) { return s.bows >= 100; } },
    { id: 'bow1000',  icon: '🧎', name: 'Professional Bower',  text: 'Bow 1,000 times.',                    test: function (s) { return s.bows >= 1000; } },
    { id: 'visit1',   icon: '🏇', name: 'You Have Mail',       text: 'Catch a visitor.',                    test: function (s) { return s.visitors >= 1; } },
    { id: 'visit10',  icon: '🛒', name: 'Quick Hands',         text: 'Catch 10 visitors.',                  test: function (s) { return s.visitors >= 10; } },
    { id: 'visit50',  icon: '🎉', name: 'Friend of the Road',  text: 'Catch 50 visitors.',                  test: function (s) { return s.visitors >= 50; } },
    { id: 'court50',  icon: '🪶', name: 'Crowded Court',       text: 'Have 50 courtiers at once.',          test: function (s) { return COURTIERS.reduce(function (a, c) { return a + s.owned[c.id]; }, 0) >= 50; } },
    { id: 'fields50', icon: '🌾', name: 'Paddy Baron',         text: 'Own 50 fields at once.',              test: function (s) { return FIELDS.reduce(function (a, f) { return a + s.owned[f.id]; }, 0) >= 50; } },
    { id: 'works',    icon: '🐫', name: 'Realm Builder',       text: 'Pay for Silk Road Caravans.',         test: function (s) { return s.owned.caravan > 0; } },
    { id: 'refuse',   icon: '🙅', name: 'A Bargain Is a Bargain', text: 'Refuse the king\'s sack of rice.', test: function (s) { return s.offersSeen.sack === 1; } },
    { id: 'rematch',  icon: '♞', name: 'Checkmate, Again',     text: 'Win the rematch.',                    test: function (s) { return !!s.flags.wonRematch; } },
    { id: 'mercy',    icon: '🕊️', name: 'Merciful',            text: 'Take the crown early.',               test: function (s) { return !!s.mercy; } },
    { id: 'patron',   icon: '🎭', name: 'Patron\'s Darling',   text: 'Reach full standing with a patron.',  test: function (s) { return PATRONS.some(function (p) { return (s.patrons || {})[p.id] >= PATRON_MAX; }); } },
    { id: 'dynasty',  icon: '🏯', name: 'Founder',             text: 'Found a new dynasty.',                test: function (s) { return s.legacy >= 1; } },
    { id: 'dynasty3', icon: '📜', name: 'Old Family',          text: 'Reach the fourth dynasty.',           test: function (s) { return s.legacy >= 3; } }
  ];

  // Patrons (20 Dec, Kalle: "a bit too linear"). From square 4 three court requests are open at a
  // time. Each costs rice or favor (so it competes with fields and with the next square) and raises
  // your standing with one patron; every standing level is a lasting bonus for this dynasty. Which
  // patrons you back is your build: favor, rice, cheaper squares, bigger harvests or mighty bows.
  var PATRONS = [
    { id: 'queen',      icon: '👸', name: 'The Queen',      mod: 'favor',     per: 1.15, text: '+15% favor',
      asks: ['A rice cake for the princess\'s birthday', 'Silk cushions for the throne room', 'A garden party for the court ladies'] },
    { id: 'merchant',   icon: '🧑‍💼', name: 'The Merchant',   mod: 'grain',     per: 1.2,  text: '+20% rice',
      asks: ['A loan for a new spice ship', 'Rice for the river market', 'A bribe for the toll keeper'] },
    { id: 'astronomer', icon: '🔭', name: 'The Astronomer', mod: 'favorCost', per: 0.93, text: 'squares need 7% less favor',
      asks: ['A new lens for the tower', 'Candles for counting stars', 'Ink to map the comet'] },
    { id: 'general',    icon: '🛡️', name: 'The General',    mod: 'harvest',   per: 1.25, text: '+25% royal harvest',
      asks: ['Rations for the border fort', 'New boots for the guard', 'Rice for the war elephants'] },
    { id: 'jester',     icon: '🤹', name: 'The Jester',     mod: 'bow',       per: 1.4,  text: 'bows +40%',
      asks: ['A bell for his hat', 'A pie to throw at the treasurer', 'A pet monkey (do not ask)'] }
  ];
  var PATRON_MAX = 5, PATRON_SQUARE = 4, REQUEST_EVERY = 75, REQUEST_SLOTS = 3;

  var COST_GROWTH = 1.15;
  var AUTO_CLAIM_SQUARE = 16;
  var START_GRANARY = 1e7;
  var START_HARVEST = 5e3;

  function findIn(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function baseMods() {
    return { favor: 1, grain: 1, harvest: 1, favorCost: 1, bow: 1, awe: 1, workCost: 1, courtCost: 1 };
  }

  // legacy = dynasties founded so far; heirlooms = ids kept; king = id.
  function newState(legacy, heirlooms, king) {
    var s = {
      version: SAVE_VERSION,
      grain: 0,
      favor: 0,
      granary: START_GRANARY,
      claimed: 0,
      legacy: legacy || 0,
      bows: 0,
      totalGrainEarned: 0,
      owned: {},
      flags: { works: false, autoClaim: false, seen: {} },
      log: [],
      startedAt: Date.now(),
      lastTick: Date.now(),
      finished: false,
      mercy: false,
      mods: baseMods(),
      boosts: { favor: 0, harvest: 0, bow: 0 },
      visitors: 0,
      achievements: {},
      heirlooms: (heirlooms || []).slice(),
      king: king || 'laughing',
      offer: null,
      offersSeen: {},
      patrons: {},
      requests: [],
      reqClock: 0
    };
    var k = findIn(KINGS, s.king) || KINGS[0];
    var sources = [k].concat(s.heirlooms.map(function (id) { return findIn(HEIRLOOMS, id); }).filter(Boolean));
    sources.forEach(function (src) {
      Object.keys(src.mods).forEach(function (m) { s.mods[m] *= src.mods[m]; });
      if (src.startGrain) s.grain += src.startGrain;
    });
    if (k.granary) s.granary = k.granary;
    COURTIERS.concat(FIELDS, WORKS).forEach(function (it) { s.owned[it.id] = 0; });
    return s;
  }

  // ----- rates and costs -----

  function legacyMult(s) { return Math.pow(2, s.legacy); }

  // The king is more impressed the further the bargain goes. In the last row
  // the whole world is watching, so every square adds a lot more awe.
  function aweMult(s) {
    return (1 + 0.08 * s.mods.awe * s.claimed) * Math.pow(1.3, Math.max(0, s.claimed - 56));
  }

  function favorPerSecond(s) {
    var base = 0;
    COURTIERS.forEach(function (c) { base += c.rate * s.owned[c.id]; });
    return base * legacyMult(s) * aweMult(s) * s.mods.favor * achieveMult(s) * (s.boosts.favor > 0 ? 7 : 1);
  }

  function favorPerBow(s) {
    // A bow is always worth a couple of seconds of court work, so clicking stays useful.
    return Math.max(1, 0.15 * favorPerSecond(s)) * s.mods.bow * (s.boosts.bow > 0 ? 20 : 1);
  }

  function grainPerSecond(s) {
    var base = 0;
    FIELDS.forEach(function (f) { base += f.rate * s.owned[f.id]; });
    return base * legacyMult(s) * s.mods.grain;
  }

  function harvestPerSecond(s) {
    var h = START_HARVEST;
    WORKS.forEach(function (w) { h *= Math.pow(w.mult, s.owned[w.id]); });
    return h * s.mods.harvest * (s.boosts.harvest > 0 ? 10 : 1);
  }

  // Pass the state to include discounts from kings and heirlooms.
  function itemCost(item, owned, s) {
    var g = item.growth || COST_GROWTH;
    var mult = 1;
    if (s && item.mult) mult = s.mods.workCost;
    else if (s && findIn(COURTIERS, item.id)) mult = s.mods.courtCost;
    return Math.ceil(item.cost * mult * Math.pow(g, owned));
  }

  // Grains on square n (1..64).
  function grainsOnSquare(n) { return Math.pow(2, n - 1); }

  // Favor the king needs before he will fill square n.
  // Pass the state to include the king's offers that raise or lower the price.
  function favorForSquare(n, s) {
    if (n <= 1) return 0;
    var mult = s ? s.mods.favorCost : 1;
    return Math.ceil(10 * Math.pow(1.65, n - 2) * mult);
  }

  function nextSquare(s) { return s.claimed + 1; }

  function canClaim(s) {
    if (s.claimed >= SQUARES || s.finished) return { ok: false, why: 'done' };
    if (s.offer) return { ok: false, why: 'offer' };
    var n = nextSquare(s);
    if (s.favor < favorForSquare(n, s)) return { ok: false, why: 'favor' };
    if (s.granary < grainsOnSquare(n)) return { ok: false, why: 'granary' };
    return { ok: true };
  }

  // ----- actions -----

  function bow(s) {
    var f = favorPerBow(s);
    s.favor += f;
    s.bows += 1;
    return f;
  }

  function claim(s) {
    var c = canClaim(s);
    if (!c.ok) return c;
    var n = nextSquare(s);
    var grains = grainsOnSquare(n);
    s.favor -= favorForSquare(n, s);
    s.granary -= grains;
    s.grain += grains;
    s.totalGrainEarned += grains;
    s.claimed = n;
    if (n === SQUARES) s.finished = true;
    var o = offerFor(n);
    if (o && !s.offersSeen[o.id] && !s.finished) s.offer = o.id;
    return { ok: true, square: n, grains: grains };
  }

  // ----- the king's offers -----

  function offerFor(square) {
    for (var i = 0; i < OFFERS.length; i++) if (OFFERS[i].square === square) return OFFERS[i];
    return null;
  }

  function findOffer(id) {
    for (var i = 0; i < OFFERS.length; i++) if (OFFERS[i].id === id) return OFFERS[i];
    return null;
  }

  // Answers the open offer with choice 0 or 1. rng is for tests (default Math.random).
  // Returns { ok, offer, choice, won } where won is set for the rematch.
  function answerOffer(s, index, rng) {
    var o = findOffer(s.offer);
    if (!o || !o.choices[index]) return { ok: false };
    var fx = o.choices[index].fx;
    var res = { ok: true, offer: o, choice: o.choices[index] };
    ['favor', 'grain', 'harvest', 'favorCost'].forEach(function (k) {
      if (fx[k]) s.mods[k] *= fx[k];
    });
    if (fx.giveGrain) { s.grain += fx.giveGrain; s.totalGrainEarned += fx.giveGrain; }
    if (fx.gamble) {
      res.won = (rng || Math.random)() < 0.5;
      if (res.won) { s.mods.favor *= 3; s.flags.wonRematch = true; }
      else { s.favor = 0; s.grain /= 2; }
    }
    if (fx.endNow) { s.finished = true; s.mercy = true; }
    s.offersSeen[o.id] = index;
    s.offer = null;
    return res;
  }

  function findItem(id) {
    var all = COURTIERS.concat(FIELDS, WORKS);
    for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
    return null;
  }

  function buy(s, id) {
    var item = findItem(id);
    if (!item) return false;
    var cost = itemCost(item, s.owned[id], s);
    if (s.grain < cost) return false;
    s.grain -= cost;
    s.owned[id] += 1;
    if (item.mult) {
      // New land and trade also bring a one-off delivery to the granary.
      s.granary += harvestPerSecond(s) * 30;
    }
    return true;
  }

  // An item shows in the shop once the player is close to affording it.
  function isRevealed(s, item, index, list) {
    if (s.owned[item.id] > 0) return true;
    if (index === 0) return true;
    var prev = list[index - 1];
    return s.owned[prev.id] > 0 || s.grain >= item.cost * 0.5;
  }

  // ----- time -----

  function autoClaimUnlocked(s) { return s.claimed >= AUTO_CLAIM_SQUARE || s.legacy > 0; }

  // Claims every square that can be paid right now. Returns the squares claimed.
  function autoClaim(s) {
    var got = [];
    if (!s.flags.autoClaim || !autoClaimUnlocked(s)) return got;
    while (canClaim(s).ok) got.push(claim(s).square);
    return got;
  }

  // ----- patrons -----

  function findPatron(id) { return findIn(PATRONS, id); }
  function patronsOpen(s) { return s.claimed >= PATRON_SQUARE || s.legacy > 0; }

  /** A new request from a patron who is not maxed and not already asking. */
  function newRequest(s, rand) {
    rand = rand || Math.random;
    var asking = s.requests.map(function (r) { return r.patron; });
    var free = PATRONS.filter(function (p) { return (s.patrons[p.id] || 0) < PATRON_MAX && asking.indexOf(p.id) < 0; });
    if (!free.length) return null;
    var p = free[Math.floor(rand() * free.length)];
    var level = s.patrons[p.id] || 0;
    var res = rand() < 0.5 ? 'grain' : 'favor';
    // about a minute (more for higher standing) of what you make now
    var secs = 60 * (1 + 0.6 * level);
    var rate = res === 'grain' ? grainPerSecond(s) : favorPerSecond(s);
    var cost = Math.ceil(Math.max(res === 'grain' ? 150 : 40, rate * secs) * (1 + 0.5 * level));
    var r = { patron: p.id, res: res, cost: cost, ask: p.asks[Math.floor(rand() * p.asks.length)] };
    s.requests.push(r);
    return r;
  }

  function tickRequests(s, seconds, rand) {
    if (!patronsOpen(s) || s.finished) return;
    if (!s.requests.length && !s.reqClock) { while (s.requests.length < REQUEST_SLOTS && newRequest(s, rand)) { /* fill */ } return; }
    if (s.requests.length >= REQUEST_SLOTS) { s.reqClock = 0; return; }
    s.reqClock += seconds;
    while (s.reqClock >= REQUEST_EVERY && s.requests.length < REQUEST_SLOTS) {
      s.reqClock -= REQUEST_EVERY;
      if (!newRequest(s, rand)) break;
    }
  }

  /** Grant request i. Returns the patron's new standing, or 0 if it can't be paid. */
  function grantRequest(s, i) {
    var r = s.requests[i];
    if (!r || s[r.res] < r.cost) return 0;
    var p = findPatron(r.patron);
    s[r.res] -= r.cost;
    s.patrons[p.id] = (s.patrons[p.id] || 0) + 1;
    s.mods[p.mod] *= p.per;
    s.requests.splice(i, 1);
    s.reqClock = Math.max(s.reqClock, 1);
    return s.patrons[p.id];
  }

  /** Turn a request down: it goes away and a new one comes sooner. */
  function dismissRequest(s, i) {
    if (!s.requests[i]) return false;
    s.requests.splice(i, 1);
    s.reqClock = Math.max(s.reqClock, REQUEST_EVERY / 2);
    return true;
  }

  function advance(s, seconds) {
    if (seconds <= 0) return;
    // A boost that runs out part way through: play the boosted part first.
    var left = Math.min.apply(null, ['favor', 'harvest', 'bow'].map(function (k) {
      return s.boosts[k] > 0 ? s.boosts[k] : Infinity;
    }));
    if (left < seconds) { advance(s, left); advance(s, seconds - left); return; }
    tickRequests(s, seconds);
    var g = grainPerSecond(s) * seconds;
    s.grain += g;
    s.totalGrainEarned += g;
    s.favor += favorPerSecond(s) * seconds;
    if (!s.finished) s.granary += harvestPerSecond(s) * seconds;
    ['favor', 'harvest', 'bow'].forEach(function (k) { s.boosts[k] = Math.max(0, s.boosts[k] - seconds); });
  }

  // ----- prestige -----

  // ----- visitors and achievements -----

  function achieveMult(s) { return 1 + 0.02 * Object.keys(s.achievements).length; }

  // Picks a visitor at random by weight. rng is for tests.
  function pickVisitor(rng) {
    var total = VISITORS.reduce(function (a, v) { return a + v.weight; }, 0);
    var r = (rng || Math.random)() * total;
    for (var i = 0; i < VISITORS.length; i++) { r -= VISITORS[i].weight; if (r < 0) return VISITORS[i]; }
    return VISITORS[0];
  }

  // Clicking a visitor. Returns { favor, grain } that were handed out at once.
  function catchVisitor(s, id) {
    var out = { favor: 0, grain: 0 };
    s.visitors += 1;
    if (id === 'messenger') {
      // About a minute of court work.
      out.favor = Math.max(20, favorPerSecond(s) * 60);
      s.favor += out.favor;
    } else if (id === 'cart') {
      // A minute of fields, or a tenth of your rice, whichever is more.
      out.grain = Math.max(50, grainPerSecond(s) * 60, s.grain * 0.1);
      s.grain += out.grain;
      s.totalGrainEarned += out.grain;
    } else if (id === 'festival') s.boosts.favor = 30;
    else if (id === 'monsoon') s.boosts.harvest = 30;
    else if (id === 'jester') s.boosts.bow = 15;
    return out;
  }

  // Marks newly earned achievements and returns them.
  function checkAchievements(s) {
    var got = [];
    ACHIEVEMENTS.forEach(function (a) {
      if (!s.achievements[a.id] && a.test(s)) { s.achievements[a.id] = true; got.push(a); }
    });
    return got;
  }

  // heirloom: id of the new heirloom to keep; king: id of the next king.
  function startDynasty(s, heirloom, king) {
    var kept = (s.heirlooms || []).slice();
    if (heirloom && findIn(HEIRLOOMS, heirloom) && kept.indexOf(heirloom) < 0) kept.push(heirloom);
    var next = newState(s.legacy + 1, kept, king && findIn(KINGS, king) ? king : 'laughing');
    next.achievements = s.achievements;
    return next;
  }

  // Heirlooms not yet in the family.
  function heirloomChoices(s) {
    return HEIRLOOMS.filter(function (h) { return (s.heirlooms || []).indexOf(h.id) < 0; });
  }

  // The next king is never the same as the current one.
  function kingChoices(s) {
    return KINGS.filter(function (k) { return k.id !== s.king; });
  }

  // ----- saving -----

  function serialize(s) {
    s.lastTick = Date.now();
    return JSON.stringify(s);
  }

  function deserialize(text) {
    var data = JSON.parse(text);
    if (!data || data.version !== SAVE_VERSION) return null;
    var s = newState(data.legacy, data.heirlooms, data.king);
    Object.keys(s).forEach(function (k) {
      if (k === 'boosts' && data.boosts) {
        ['favor', 'harvest', 'bow'].forEach(function (b) { if (typeof data.boosts[b] === 'number') s.boosts[b] = data.boosts[b]; });
        return;
      }
      if (k === 'owned' || k === 'flags' || k === 'mods' || k === 'heirlooms' || k === 'king') return;
      if (data[k] !== undefined) s[k] = data[k];
    });
    if (data.flags) {
      s.flags.works = !!data.flags.works;
      s.flags.autoClaim = !!data.flags.autoClaim;
      s.flags.seen = data.flags.seen || {};
      s.flags.wonRematch = !!data.flags.wonRematch;
    }
    if (data.mods) Object.keys(s.mods).forEach(function (k) {
      if (typeof data.mods[k] === 'number') s.mods[k] = data.mods[k];
    });
    Object.keys(s.owned).forEach(function (id) {
      if (data.owned && typeof data.owned[id] === 'number') s.owned[id] = data.owned[id];
    });
    return s;
  }

  // Applies time that passed while the game was closed. Returns seconds applied.
  function catchUp(s, now) {
    var elapsed = Math.max(0, ((now || Date.now()) - s.lastTick) / 1000);
    var applied = Math.min(elapsed, OFFLINE_CAP_SECONDS);
    // Step in slices so auto-claim can happen part way through.
    var steps = 200;
    for (var i = 0; i < steps; i++) {
      advance(s, applied / steps);
      autoClaim(s);
    }
    s.lastTick = now || Date.now();
    return applied;
  }

  var api = {
    SQUARES: SQUARES,
    PATRONS: PATRONS,
    PATRON_MAX: PATRON_MAX,
    findPatron: findPatron,
    patronsOpen: patronsOpen,
    newRequest: newRequest,
    tickRequests: tickRequests,
    grantRequest: grantRequest,
    dismissRequest: dismissRequest,
    COURTIERS: COURTIERS,
    FIELDS: FIELDS,
    WORKS: WORKS,
    OFFERS: OFFERS,
    VISITORS: VISITORS,
    ACHIEVEMENTS: ACHIEVEMENTS,
    pickVisitor: pickVisitor,
    catchVisitor: catchVisitor,
    checkAchievements: checkAchievements,
    achieveMult: achieveMult,
    HEIRLOOMS: HEIRLOOMS,
    KINGS: KINGS,
    findKing: function (id) { return findIn(KINGS, id); },
    findHeirloom: function (id) { return findIn(HEIRLOOMS, id); },
    heirloomChoices: heirloomChoices,
    kingChoices: kingChoices,
    findOffer: findOffer,
    answerOffer: answerOffer,
    newState: newState,
    favorPerSecond: favorPerSecond,
    favorPerBow: favorPerBow,
    grainPerSecond: grainPerSecond,
    harvestPerSecond: harvestPerSecond,
    itemCost: itemCost,
    grainsOnSquare: grainsOnSquare,
    favorForSquare: favorForSquare,
    nextSquare: nextSquare,
    canClaim: canClaim,
    bow: bow,
    claim: claim,
    buy: buy,
    findItem: findItem,
    isRevealed: isRevealed,
    advance: advance,
    autoClaimUnlocked: autoClaimUnlocked,
    autoClaim: autoClaim,
    startDynasty: startDynasty,
    serialize: serialize,
    deserialize: deserialize,
    catchUp: catchUp
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.RiceGame = api;
})(this);
