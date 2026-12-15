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
    { id: 'canals',   name: 'Royal Canals',          icon: '🚣', mult: 2,   cost: 5e4,  growth: 2.15,   text: 'Water for the king\'s fields. Harvest ×2.' },
    { id: 'province', name: 'Annex a Province',      icon: '🏰', mult: 10,  cost: 1e9,  growth: 9,  text: 'More land, more rice. Harvest ×10.' },
    { id: 'fleet',    name: 'Overseas Rice Fleet',   icon: '⛵', mult: 100, cost: 1e13, growth: 70, text: 'Buy rice from distant shores. Harvest ×100.' }
  ];

  var COST_GROWTH = 1.15;
  var AUTO_CLAIM_SQUARE = 16;
  var START_GRANARY = 1e7;
  var START_HARVEST = 5e3;

  function newState(legacy) {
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
      finished: false
    };
    COURTIERS.concat(FIELDS, WORKS).forEach(function (it) { s.owned[it.id] = 0; });
    return s;
  }

  // ----- rates and costs -----

  function legacyMult(s) { return Math.pow(2, s.legacy); }

  // The king is more impressed the further the bargain goes.
  function aweMult(s) { return 1 + 0.08 * s.claimed; }

  function favorPerSecond(s) {
    var base = 0;
    COURTIERS.forEach(function (c) { base += c.rate * s.owned[c.id]; });
    return base * legacyMult(s) * aweMult(s);
  }

  function favorPerBow(s) {
    // A bow is always worth a couple of seconds of court work, so clicking stays useful.
    return Math.max(1, 0.15 * favorPerSecond(s));
  }

  function grainPerSecond(s) {
    var base = 0;
    FIELDS.forEach(function (f) { base += f.rate * s.owned[f.id]; });
    return base * legacyMult(s);
  }

  function harvestPerSecond(s) {
    var h = START_HARVEST;
    WORKS.forEach(function (w) { h *= Math.pow(w.mult, s.owned[w.id]); });
    return h;
  }

  function itemCost(item, owned) {
    var g = item.growth || COST_GROWTH;
    return Math.ceil(item.cost * Math.pow(g, owned));
  }

  // Grains on square n (1..64).
  function grainsOnSquare(n) { return Math.pow(2, n - 1); }

  // Favor the king needs before he will fill square n.
  function favorForSquare(n) {
    if (n <= 1) return 0;
    return Math.ceil(10 * Math.pow(1.62, n - 2));
  }

  function nextSquare(s) { return s.claimed + 1; }

  function canClaim(s) {
    if (s.claimed >= SQUARES) return { ok: false, why: 'done' };
    var n = nextSquare(s);
    if (s.favor < favorForSquare(n)) return { ok: false, why: 'favor' };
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
    s.favor -= favorForSquare(n);
    s.granary -= grains;
    s.grain += grains;
    s.totalGrainEarned += grains;
    s.claimed = n;
    if (n === SQUARES) s.finished = true;
    return { ok: true, square: n, grains: grains };
  }

  function findItem(id) {
    var all = COURTIERS.concat(FIELDS, WORKS);
    for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
    return null;
  }

  function buy(s, id) {
    var item = findItem(id);
    if (!item) return false;
    var cost = itemCost(item, s.owned[id]);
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

  function advance(s, seconds) {
    if (seconds <= 0) return;
    var g = grainPerSecond(s) * seconds;
    s.grain += g;
    s.totalGrainEarned += g;
    s.favor += favorPerSecond(s) * seconds;
    if (!s.finished) s.granary += harvestPerSecond(s) * seconds;
  }

  // ----- prestige -----

  function startDynasty(s) {
    var next = newState(s.legacy + 1);
    return next;
  }

  // ----- saving -----

  function serialize(s) {
    s.lastTick = Date.now();
    return JSON.stringify(s);
  }

  function deserialize(text) {
    var data = JSON.parse(text);
    if (!data || data.version !== SAVE_VERSION) return null;
    var s = newState(data.legacy);
    Object.keys(s).forEach(function (k) {
      if (k === 'owned' || k === 'flags') return;
      if (data[k] !== undefined) s[k] = data[k];
    });
    if (data.flags) {
      s.flags.works = !!data.flags.works;
      s.flags.autoClaim = !!data.flags.autoClaim;
      s.flags.seen = data.flags.seen || {};
    }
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
    COURTIERS: COURTIERS,
    FIELDS: FIELDS,
    WORKS: WORKS,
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
