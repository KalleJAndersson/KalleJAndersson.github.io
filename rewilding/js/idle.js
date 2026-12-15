/* Rewild: the idle layer, with no DOM so Node can test and simulate it.
   Every rewilded reserve keeps growing biodiversity points (BP) while you play or are away.
   BP buys new land (later levels), upgrades, hints and wild expeditions (endless levels). */
(function (root) {
  'use strict';
  var R = typeof module !== 'undefined' && module.exports ? require('./rules.js') : root.RewildRules;

  // BP per second for each living species, by its place in the food web
  var VALUE = { plant: 0.02, insect: 0.05, fish: 0.05, bird: 0.12, grazer: 0.15, predator: 0.3 };
  var STAR_BONUS = [0, 1, 1.25, 1.5];          // index = stars
  var OFFLINE_CAP = 8 * 3600;                   // seconds
  var LAND = { cascade: 150, forest: 500, valley: 1500, packs: 4000 };   // levels that need land bought first

  var UPGRADES = {
    rangers:    { name: 'Volunteer rangers', desc: '+20% BP from every reserve, per level.',
                  cost: function (n) { return Math.round(25 * Math.pow(1.85, n)); }, max: 40 },
    seedbank:   { name: 'Seed bank', desc: 'Unlocks hints in puzzles (paid in BP).',
                  cost: function () { return 40; }, max: 1 },
    corridors:  { name: 'Wildlife corridors', desc: '+10% BP for every reserve you have, as animals move between them.',
                  cost: function () { return 900; }, max: 1 },
    expeditions:{ name: 'Wild expeditions', desc: 'Unlocks endless Wild lands: new random puzzles that become reserves.',
                  cost: function () { return 3000; }, max: 1 },
    science:    { name: 'Citizen science', desc: 'Volunteers log sightings while you are away: offline BP at 100% instead of 50%.',
                  cost: function () { return 12000; }, max: 1 }
  };

  function newState(now) {
    return { bp: 0, earned: 0, reserves: {}, wild: [], land: {}, upgrades: {}, wildSeed: 1, last: now || 0 };
  }

  // species counts on a finished board
  function census(species) {
    var c = {};
    species.forEach(function (s) { if (s) c[s] = (c[s] || 0) + 1; });
    return c;
  }

  function baseRate(counts, stars) {
    var r = 0;
    for (var s in counts) r += VALUE[R.SPECIES[s].kind] * counts[s];
    return r * STAR_BONUS[stars || 1];
  }

  function reserveCount(st) { return Object.keys(st.reserves).length + st.wild.length; }

  function multiplier(st) {
    var m = 1 + 0.2 * (st.upgrades.rangers || 0);
    if (st.upgrades.corridors) m *= 1 + 0.1 * reserveCount(st);
    return m;
  }

  function income(st) {
    var r = 0, k;
    for (k in st.reserves) r += baseRate(st.reserves[k].counts, st.reserves[k].stars);
    for (k = 0; k < st.wild.length; k++) r += baseRate(st.wild[k].counts, st.wild[k].stars);
    return r * multiplier(st);
  }

  function earn(st, amount) { st.bp += amount; st.earned += amount; }

  function tick(st, dt) { if (dt > 0) earn(st, income(st) * dt); }

  // time away: capped, and at half rate until Citizen science is bought
  function catchUp(st, now) {
    var away = Math.max(0, Math.min(OFFLINE_CAP, (now - st.last) / 1000));
    st.last = now;
    var gained = income(st) * away * (st.upgrades.science ? 1 : 0.5);
    earn(st, gained);
    return { seconds: away, gained: gained };
  }

  /* A level is solved: it becomes (or improves) a reserve. Returns the new rate and BP bonus. */
  function restore(st, levelId, species, stars) {
    var counts = census(species), old = st.reserves[levelId];
    var first = !old;
    if (!old || stars > old.stars) st.reserves[levelId] = { counts: counts, stars: stars };
    // a one-off grant for a first restoration: half a minute of this reserve's output, at least 5
    var bonus = first ? Math.max(5, Math.round(baseRate(counts, stars) * 30)) : 0;
    earn(st, bonus);
    return { first: first, bonus: bonus, rate: baseRate(counts, stars) };
  }

  function restoreWild(st, species, stars) {
    var counts = census(species);
    st.wild.push({ counts: counts, stars: stars });
    var bonus = Math.max(10, Math.round(baseRate(counts, stars) * 30));
    earn(st, bonus);
    return { bonus: bonus, rate: baseRate(counts, stars) };
  }

  /* ---------- level access ---------- */
  // levels open in order; some also need their land bought
  function levelState(st, levels, i) {
    var lv = levels[i];
    if (st.reserves[lv.id]) return 'restored';
    if (i > 0 && !st.reserves[levels[i - 1].id]) return 'locked';
    if (LAND[lv.id] && !st.land[lv.id]) return 'buy';
    return 'open';
  }

  function landCost(id) { return LAND[id] || 0; }

  function buyLand(st, id) {
    var c = LAND[id];
    if (!c || st.land[id]) return { ok: false, why: 'Nothing to buy.' };
    if (st.bp < c) return { ok: false, why: 'Not enough biodiversity points yet.' };
    st.bp -= c;
    st.land[id] = true;
    return { ok: true };
  }

  /* ---------- upgrades ---------- */
  function upgradeCost(st, id) {
    var u = UPGRADES[id], n = st.upgrades[id] || 0;
    return n >= u.max ? null : u.cost(n);
  }

  function buy(st, id) {
    var c = upgradeCost(st, id);
    if (c === null) return { ok: false, why: 'Already bought.' };
    if (st.bp < c) return { ok: false, why: 'Not enough biodiversity points yet.' };
    st.bp -= c;
    st.upgrades[id] = (st.upgrades[id] || 0) + 1;
    return { ok: true };
  }

  // hints get pricier within one attempt at a level
  function hintCost(used) { return Math.round(10 * Math.pow(1.6, used)); }

  function spend(st, amount) {
    if (st.bp < amount) return false;
    st.bp -= amount;
    return true;
  }

  // each wild expedition buys new land, and land gets dearer
  function expeditionCost(st) { return Math.round(400 * Math.pow(1.6, st.wild.length)); }

  /* Wild lands get bigger and richer the more of them you have rewilded. */
  function wildRecipe(st) {
    var n = st.wild.length;
    var pool = ['flower', 'oak', 'reeds', 'bee', 'bee', 'beetle', 'beetle', 'fish', 'fish', 'songbird', 'heron', 'deer', 'wolf'];
    if (n >= 3) pool = pool.concat(['deer', 'wolf', 'songbird', 'heron']);
    var W = n < 2 ? 5 : 6, H = 5;
    return { id: 'wild-' + st.wildSeed, W: W, H: H, rock: 0.12, pool: pool, seed: st.wildSeed * 104729,
             noGive: ['wolf'], minKinds: n < 2 ? 6 : 8, maxGivens: W * H >= 30 ? 8 : 6, maxPlantShare: 0.5 };
  }

  var api = {
    VALUE: VALUE, STAR_BONUS: STAR_BONUS, UPGRADES: UPGRADES, LAND: LAND, OFFLINE_CAP: OFFLINE_CAP,
    newState: newState, census: census, baseRate: baseRate, multiplier: multiplier, income: income,
    tick: tick, catchUp: catchUp, restore: restore, restoreWild: restoreWild, reserveCount: reserveCount,
    levelState: levelState, landCost: landCost, buyLand: buyLand, upgradeCost: upgradeCost, buy: buy,
    hintCost: hintCost, expeditionCost: expeditionCost, spend: spend, wildRecipe: wildRecipe
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.RewildIdle = api;
})(this);
