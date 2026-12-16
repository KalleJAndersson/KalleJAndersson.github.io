/*
 * The Wind Trade: game rules and state.
 *
 * Haarlem, the winter of 1636. In the back rooms of taverns ("colleges"),
 * people trade promises of tulip bulbs that are still asleep in the ground.
 * The Dutch called it the windhandel, the wind trade. Prices climb every
 * week until, one February morning, nobody turns up to buy.
 *
 * You grow a garden, and every time the auction bell rings you can wager
 * paper guilders on where a bulb's price goes next. The fever rises, the
 * wagers pay more and more, and the bubble will burst. Bank your winnings
 * and retire in time, or sell the wind short and ride the crash.
 *
 * All money is pretend guilders. No DOM code here, so the same rules run in
 * the browser, in a desktop wrapper and in Node for tests and balance sims.
 */
(function (root) {
  'use strict';

  var SAVE_VERSION = 1;
  var BELL_SECONDS = 8;
  var OFFLINE_CAP_SECONDS = 8 * 60 * 60;
  var COST_GROWTH = 1.15;
  var HISTORY = 48;             // bells of price history kept for the chart
  var START_PURSE = 20;

  // Tulip varieties traded at the college. drift = how hard the fever pushes
  // the price, vol = how wildly it swings each bell. Starting prices are
  // close to the real ones from the winter of 1636 (guilders per bulb).
  var VARIETIES = [
    { id: 'gouda',   name: 'Gouda',                 price: 20,   drift: 0.5,  vol: 0.035, color: '#d9473a', text: 'A cheerful red. Every garden in Holland has some.' },
    { id: 'switser', name: 'Switsers',              price: 60,   drift: 0.8,  vol: 0.05,  color: '#e8b52f', text: 'Yellow with red flames. Sold by the pound.' },
    { id: 'admiral', name: 'Admiral van der Eijck', price: 220,  drift: 1.0,  vol: 0.07,  color: '#c25b9e', text: 'Purple and white. A fine bulb for a fine coat.' },
    { id: 'viceroy', name: 'Viceroy',               price: 700,  drift: 1.25, vol: 0.095, color: '#7a5bc2', text: 'One bulb once traded for a cartload of grain, cheese and a bed.' },
    { id: 'semper',  name: 'Semper Augustus',       price: 1800, drift: 1.6,  vol: 0.13,  color: '#b8263a', text: 'Red flames on white. The most famous bulb in the world.' }
  ];

  // Fever (mania) climbs each bell. It pushes prices up, and past a point
  // every bell carries a chance that the market breaks.
  var MANIA_PER_BELL = 1 / 80;
  var MANIA_MAX = 1.25;
  var DRIFT_BASE = 0.01;
  var DRIFT_MANIA = 0.06;
  var CRASH_START = 0.55;       // fever where crash risk begins
  var CRASH_PEAK = 0.4;         // chance per bell when fever reaches 1
  var CRASH_KEEP = 0.35;        // share of paper guilders left when buyers default
  var WINE_MONEY = 0.01;        // the college's fee on every wager (wijnkoopsgeld)
  var BANK_FEE = 0.02;          // fee to deposit at the Wisselbank

  var FEVER_WORDS = [
    { at: 0,    word: 'Calm' },
    { at: 0.25, word: 'Warm' },
    { at: 0.45, word: 'Feverish' },
    { at: 0.65, word: 'Mania' },
    { at: 0.85, word: 'Delirium' }
  ];

  // The garden: earns guilders every second, priced by the Gouda market.
  var GARDEN = [
    { id: 'window',   name: 'Window box',        icon: '🪟', rate: 0.5,   cost: 12,     text: 'Three bulbs on the sill, facing the canal.' },
    { id: 'kitchen',  name: 'Kitchen garden',    icon: '🥬', rate: 4,     cost: 150,    text: 'Tulips between the cabbages. Nobody minds.' },
    { id: 'walled',   name: 'Walled garden',     icon: '🧱', rate: 30,    cost: 2000,   text: 'Warm brick walls keep the frost off.' },
    { id: 'nursery',  name: 'Haarlem nursery',   icon: '🏡', rate: 250,   cost: 3e4,    text: 'Rows of beds behind a gabled house.' },
    { id: 'dunes',    name: 'Dune fields',       icon: '🏜️', rate: 2000,  cost: 5e5,    text: 'Sandy soil by the sea. Bulbs love it.' },
    { id: 'polder',   name: 'Polder estate',     icon: '🌾', rate: 1.8e4, cost: 9e6,    text: 'Land pumped dry by windmills, now all in bloom.' },
    { id: 'lisse',    name: 'Fields of Lisse',   icon: '🌷', rate: 1.6e5, cost: 2e8,    text: 'Stripes of colour as far as the eye can see.' },
    { id: 'company',  name: 'Bulb company',      icon: '⛵', rate: 1.5e6, cost: 5e9,    text: 'Ships bulbs to Paris, London and the Baltic.' }
  ];
  var CROWD_STEPS = [10, 25, 50, 100, 150, 200, 300, 400, 500];

  // One-time purchases each season, in guilders.
  // kind: broker (auto-places wagers), lev (unlocks leverage), seat (more
  // wagers per bell), bank (Wisselbank deposits), whisper (shows crash odds),
  // garden (multiplies listed garden parts, or all of them).
  var UPGRADES = [
    { id: 'broker',   name: 'Hire a broker',       icon: '🎩', cost: 150,   kind: 'broker', text: 'Places your standing orders every bell, even while you look away.' },
    { id: 'notes2',   name: 'Promissory notes',    icon: '📜', cost: 400,   kind: 'lev', lev: 2, text: 'Wager on credit. Leverage up to 2×.' },
    { id: 'dung',     name: 'Dairy dung',          icon: '🐄', cost: 600,   kind: 'garden', ids: ['window', 'kitchen'], mult: 2, text: 'Window boxes and kitchen gardens ×2.' },
    { id: 'bank',     name: 'Wisselbank account',  icon: '🏛️', cost: 1000,  kind: 'bank', text: 'Amsterdam\'s bank keeps coin safe from any crash. 2% fee to deposit.' },
    { id: 'whisper',  name: 'Tavern whispers',     icon: '🍺', cost: 3000,  kind: 'whisper', text: 'The innkeeper hears everything. Shows the chance the market breaks this bell.' },
    { id: 'notes3',   name: 'Wind contracts',      icon: '🌬️', cost: 6000,  kind: 'lev', lev: 3, text: 'Sell bulbs you have not dug up yet. Leverage up to 3×.' },
    { id: 'seat2',    name: 'Second seat',         icon: '🪑', cost: 2e4,   kind: 'seat', text: 'A second standing order every bell.' },
    { id: 'sand',     name: 'Dune sand',           icon: '⏳', cost: 4e4,   kind: 'garden', ids: ['walled', 'nursery', 'dunes'], mult: 2, text: 'Walled gardens, nurseries and dune fields ×2.' },
    { id: 'notes5',   name: 'Notary\'s seal',      icon: '🖋️', cost: 8e4,   kind: 'lev', lev: 5, text: 'Very official. Leverage up to 5×.' },
    { id: 'seat3',    name: 'Third seat',          icon: '🪑', cost: 6e5,   kind: 'seat', text: 'A third standing order every bell.' },
    { id: 'catalog',  name: 'Painted catalogue',   icon: '🖼️', cost: 1.5e6, kind: 'garden', all: true, mult: 2, text: 'Watercolours of every bulb you sell. Whole garden ×2.' },
    { id: 'notes10',  name: 'Velvet ledger',       icon: '📕', cost: 3e6,   kind: 'lev', lev: 10, text: 'Bound in velvet, signed in gold. Leverage up to 10×.' },
    { id: 'breaking', name: 'Tulip breaking',      icon: '🔥', cost: 5e7,   kind: 'garden', all: true, mult: 3, text: 'Flamed petals, prized above all. Whole garden ×3.' },
    { id: 'polders2', name: 'New windmills',       icon: '🌀', cost: 4e8,   kind: 'garden', ids: ['polder', 'lisse', 'company'], mult: 3, text: 'Polders, Lisse fields and the company ×3.' }
  ];

  // The Hortus: heirloom bulbs buy lasting help across seasons.
  var PERKS = [
    { id: 'friends',   name: 'Old friends',      icon: '🤝', cost: 2,   text: 'Start every season with a broker and a Wisselbank account.' },
    { id: 'purse',     name: 'Family purse',     icon: '👛', cost: 3,   text: 'Start every season with ƒ1,000.' },
    { id: 'pamphlets', name: 'Pamphleteers',     icon: '📰', cost: 5,   text: 'Rumours fly. The fever rises 50% faster.' },
    { id: 'memory',    name: 'Long memory',      icon: '🗝️', cost: 6,   text: 'Start every season with leverage up to 3× and a second seat.' },
    { id: 'cool',      name: 'Cool head',        icon: '🧊', cost: 10,  text: 'The market holds longer. Crash risk starts later.' },
    { id: 'vane',      name: 'Weathervane',      icon: '🐓', cost: 15,  text: 'Each bell, one bulb\'s next move is whispered to you.' },
    { id: 'seat4',     name: 'Guild chair',      icon: '🪑', cost: 20,  text: 'A fourth standing order every bell.' },
    { id: 'quill',     name: 'Golden quill',     icon: '🪶', cost: 30,  text: 'Leverage up to 25×. Use with care.' },
    { id: 'black',     name: 'The Black Tulip',  icon: '🖤', cost: 250, text: 'The bulb everyone said could not be grown. Grow it, and end the story.' }
  ];
  var HEIRLOOM_GARDEN = 0.1;    // garden +10% per heirloom ever earned

  // ---------- random numbers (seeded, so sims and tests repeat) ----------

  function rand(s) {
    var t = (s.rng = (s.rng + 0x6D2B79F5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function normal(s) {
    var u = Math.max(rand(s), 1e-12), v = rand(s);
    var z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    return Math.max(-3, Math.min(3, z));
  }

  // ---------- state ----------

  function freshSeason(s) {
    s.purse = START_PURSE + (s.perks.purse ? 1000 : 0);
    s.bank = 0;
    s.mania = 0;
    s.bells = 0;
    s.bellTimer = BELL_SECONDS;
    s.seasonTime = 0;
    s.seasonEarned = 0;
    s.seasonPeak = 0;
    s.over = null;           // null, 'crash' or 'retired'
    s.overHeirlooms = 0;
    s.prices = {};
    s.history = {};
    VARIETIES.forEach(function (v) { s.prices[v.id] = v.price; s.history[v.id] = [v.price]; });
    s.garden = {};
    GARDEN.forEach(function (g) { s.garden[g.id] = 0; });
    s.upgrades = {};
    if (s.perks.friends) { s.upgrades.broker = true; s.upgrades.bank = true; }
    if (s.perks.memory) { s.upgrades.notes2 = true; s.upgrades.notes3 = true; s.upgrades.seat2 = true; }
    s.orders = [];
    for (var i = 0; i < 4; i++) s.orders.push({ variety: 'gouda', dir: 'rise', lev: 1, stake: 0 });
    s.open = [];             // wagers waiting for the next bell
    s.lastResults = [];      // settled wagers from the last bell
    s.hint = null;           // weathervane whisper for the next bell
    rollHint(s);
  }

  function newState(seed) {
    var s = {
      v: SAVE_VERSION,
      rng: (seed === undefined ? Date.now() : seed) | 0,
      season: 1,
      heirlooms: 0,          // to spend in the Hortus
      heirloomsTotal: 0,     // ever earned, drives the garden bonus
      perks: {},
      won: false,
      time: 0,               // total seconds played
      lifetimeEarned: 0,
      bestWorth: 0,
      crashes: 0,
      retirements: 0,
      taps: 0
    };
    freshSeason(s);
    return s;
  }

  // ---------- garden ----------

  function crowdMult(n) {
    var m = 1;
    for (var i = 0; i < CROWD_STEPS.length; i++) if (n >= CROWD_STEPS[i]) m *= 2;
    return m;
  }

  function gardenPartMult(s, id) {
    var m = crowdMult(s.garden[id]);
    UPGRADES.forEach(function (u) {
      if (u.kind !== 'garden' || !s.upgrades[u.id]) return;
      if (u.all || u.ids.indexOf(id) >= 0) m *= u.mult;
    });
    return m;
  }

  // Garden produce sells at the Gouda price: as the fever lifts prices,
  // the garden earns more too.
  function priceIndex(s) { return s.prices.gouda / VARIETIES[0].price; }

  function heirloomMult(s) { return 1 + HEIRLOOM_GARDEN * s.heirloomsTotal; }

  function gardenRate(s) {
    var r = 0;
    GARDEN.forEach(function (g) { r += s.garden[g.id] * g.rate * gardenPartMult(s, g.id); });
    return r * heirloomMult(s) * priceIndex(s);
  }

  function partCost(s, id, n) {
    var g = byId(GARDEN, id);
    var owned = s.garden[id], total = 0;
    for (var i = 0; i < n; i++) total += g.cost * Math.pow(COST_GROWTH, owned + i);
    return total;
  }

  function maxAffordable(s, id) {
    var g = byId(GARDEN, id), owned = s.garden[id], n = 0, total = 0;
    while (n < 1000) {
      var c = g.cost * Math.pow(COST_GROWTH, owned + n);
      if (total + c > s.purse) break;
      total += c; n++;
    }
    return n;
  }

  function isRevealed(s, index) {
    if (index === 0) return true;
    var prev = GARDEN[index - 1];
    return s.garden[prev.id] > 0 || s.purse >= GARDEN[index].cost * 0.5;
  }

  function buyPart(s, id, n) {
    if (s.over) return 0;
    if (n === 'max') n = maxAffordable(s, id);
    n = n || 1;
    var cost = partCost(s, id, n);
    if (n < 1 || cost > s.purse) return 0;
    s.purse -= cost;
    s.garden[id] += n;
    return n;
  }

  // Selling a bloom at the market by hand.
  function tapValue(s) { return (1 + 0.05 * gardenRate(s) / priceIndex(s)) * priceIndex(s); }

  function tap(s) {
    if (s.over) return 0;
    var g = tapValue(s);
    earn(s, g);
    s.taps++;
    return g;
  }

  function earn(s, g) {
    s.purse += g;
    if (g > 0) { s.seasonEarned += g; s.lifetimeEarned += g; }
  }

  // ---------- upgrades ----------

  function canBuyUpgrade(s, id) {
    var u = byId(UPGRADES, id);
    return !s.over && !s.upgrades[id] && s.purse >= u.cost;
  }

  function buyUpgrade(s, id) {
    if (!canBuyUpgrade(s, id)) return false;
    s.purse -= byId(UPGRADES, id).cost;
    s.upgrades[id] = true;
    return true;
  }

  function leverageChoices(s) {
    var out = [1];
    UPGRADES.forEach(function (u) { if (u.kind === 'lev' && s.upgrades[u.id]) out.push(u.lev); });
    if (s.perks.quill) out.push(25);
    return out;
  }

  function maxLeverage(s) { var c = leverageChoices(s); return c[c.length - 1]; }

  function seats(s) {
    return 1 + (s.upgrades.seat2 ? 1 : 0) + (s.upgrades.seat3 ? 1 : 0) + (s.perks.seat4 ? 1 : 0);
  }

  // ---------- the market ----------

  function feverWord(m) {
    var w = FEVER_WORDS[0].word;
    FEVER_WORDS.forEach(function (f) { if (m >= f.at) w = f.word; });
    return w;
  }

  function crashStart(s) { return CRASH_START + (s.perks.cool ? 0.1 : 0); }

  // Chance that the market breaks at the next bell.
  function crashChance(s) {
    var start = crashStart(s);
    if (s.mania < start) return 0;
    var x = (s.mania - start) / (1 - start);
    return Math.min(0.9, CRASH_PEAK * x * x);
  }

  function maniaPerBell(s) { return MANIA_PER_BELL * (s.perks.pamphlets ? 1.5 : 1); }

  // Expected log-move of a variety at the current fever.
  function driftOf(s, v) { return v.drift * (DRIFT_BASE + DRIFT_MANIA * s.mania); }

  // Payout of a settled wager: rise wagers win when the price climbs, fall
  // wagers ("selling the wind") win when it drops. Leverage multiplies the
  // move, and a wager can lose its whole stake but never more.
  function payout(stake, dir, lev, ratio) {
    var move = ratio - 1;
    var k = dir === 'fall' ? 1 - lev * move : 1 + lev * move;
    return stake * Math.max(0, k);
  }

  function setOrder(s, i, patch) {
    var o = s.orders[i];
    if (!o) return;
    if (patch.variety && byId(VARIETIES, patch.variety)) o.variety = patch.variety;
    if (patch.dir === 'rise' || patch.dir === 'fall') o.dir = patch.dir;
    if (patch.lev !== undefined) {
      var ok = leverageChoices(s);
      o.lev = ok.indexOf(patch.lev) >= 0 ? patch.lev : 1;
    }
    if (patch.stake !== undefined) o.stake = Math.max(0, Math.min(1, patch.stake));
  }

  // Place the standing orders as wagers for the next bell. Each order's stake
  // is a share of the purse as it was before any of them were placed.
  function placeOrders(s) {
    if (s.over) return 0;
    var placed = 0, base = s.purse;
    var n = seats(s);
    var total = 0;
    for (var i = 0; i < n; i++) total += s.orders[i].stake;
    var scale = total > 1 ? 1 / total : 1;
    for (i = 0; i < n; i++) {
      if (s.open.some(function (w) { return w.seat === i; })) continue;
      var o = s.orders[i];
      var lev = Math.min(o.lev, maxLeverage(s));
      var stake = base * o.stake * scale;
      if (stake < 0.01 || stake > s.purse) continue;
      var fee = stake * WINE_MONEY;
      s.purse -= stake;
      s.open.push({ seat: i, variety: o.variety, dir: o.dir, lev: lev, stake: stake - fee, price: s.prices[o.variety] });
      placed++;
    }
    return placed;
  }

  function settle(s) {
    var results = [];
    s.open.forEach(function (w) {
      var ratio = s.prices[w.variety] / w.price;
      var back = payout(w.stake, w.dir, w.lev, ratio);
      s.purse += back;
      if (back > w.stake) { s.seasonEarned += back - w.stake; s.lifetimeEarned += back - w.stake; }
      results.push({ seat: w.seat, variety: w.variety, dir: w.dir, lev: w.lev, stake: w.stake, back: back, ratio: ratio });
    });
    s.open = [];
    s.lastResults = results;
    return results;
  }

  function rollHint(s) {
    // Pre-roll the next bell's shocks so the weathervane can tell the truth.
    s.next = {};
    VARIETIES.forEach(function (v) { s.next[v.id] = normal(s); });
    s.nextCrash = rand(s);
    s.hint = null;
    if (s.perks.vane) {
      var v = VARIETIES[Math.floor(rand(s) * VARIETIES.length)];
      var r = driftOf(s, v) + v.vol * s.next[v.id];
      s.hint = { variety: v.id, dir: r >= 0 ? 'rise' : 'fall' };
    }
  }

  // One ring of the auction bell.
  function ringBell(s) {
    if (s.over) return { crashed: false, results: [] };
    var event = { crashed: false, results: [] };
    var p = crashChance(s);
    if (s.nextCrash < p) {
      // Nobody turns up to buy. Prices collapse; paper promises go unpaid.
      VARIETIES.forEach(function (v, i) {
        s.prices[v.id] *= 0.14 - 0.022 * i;   // Gouda keeps 14%, Semper Augustus 5%
        pushHistory(s, v.id);
      });
      s.purse *= CRASH_KEEP;
      event.results = settle(s);
      event.crashed = true;
      endSeason(s, 'crash');
      return event;
    }
    VARIETIES.forEach(function (v) {
      var r = driftOf(s, v) + v.vol * s.next[v.id];
      s.prices[v.id] *= Math.exp(r);
      pushHistory(s, v.id);
    });
    event.results = settle(s);
    s.bells++;
    s.mania = Math.min(MANIA_MAX, s.mania + maniaPerBell(s));
    rollHint(s);
    if (s.upgrades.broker) placeOrders(s);
    trackPeak(s);
    return event;
  }

  function pushHistory(s, id) {
    var h = s.history[id];
    h.push(s.prices[id]);
    if (h.length > HISTORY) h.shift();
  }

  // ---------- the bank, worth and seasons ----------

  function deposit(s, share) {
    if (s.over || !s.upgrades.bank) return 0;
    var amount = s.purse * Math.max(0, Math.min(1, share));
    if (amount <= 0) return 0;
    s.purse -= amount;
    s.bank += amount * (1 - BANK_FEE);
    trackPeak(s);
    return amount;
  }

  function withdraw(s, share) {
    if (s.over) return 0;
    var amount = s.bank * Math.max(0, Math.min(1, share));
    s.bank -= amount;
    s.purse += amount;
    return amount;
  }

  function openStake(s) { return s.open.reduce(function (a, w) { return a + w.stake; }, 0); }

  // What you would leave the season with: purse, bank and open stakes.
  function worth(s) { return s.purse + s.bank + openStake(s); }

  function trackPeak(s) {
    var w = worth(s);
    if (w > s.seasonPeak) s.seasonPeak = w;
    if (w > s.bestWorth) s.bestWorth = w;
  }

  // Heirloom bulbs for leaving a season with this much.
  function heirloomsFor(w) {
    var d = Math.log10(Math.max(1, w)) - 3;
    if (d <= 0) return 0;
    return Math.floor(d * d / 2);
  }

  function canRetire(s) { return !s.over && heirloomsFor(worth(s)) > 0; }

  function retire(s) {
    if (s.over) return false;
    // Open wagers are called off and the stakes returned.
    s.open.forEach(function (w) { s.purse += w.stake; });
    s.open = [];
    endSeason(s, 'retired');
    return true;
  }

  function endSeason(s, how) {
    s.over = how;
    var h = heirloomsFor(worth(s));
    // Caught in the crash, half the heirloom bulbs rot in the cellar.
    if (how === 'crash') h = Math.floor(h / 2);
    s.overHeirlooms = h;
    s.heirlooms += h;
    s.heirloomsTotal += h;
    if (how === 'crash') s.crashes++; else s.retirements++;
  }

  function nextSeason(s) {
    if (!s.over) return false;
    s.season++;
    freshSeason(s);
    return true;
  }

  function canBuyPerk(s, id) {
    var p = byId(PERKS, id);
    return !!p && !s.perks[id] && s.heirlooms >= p.cost;
  }

  function buyPerk(s, id) {
    if (!canBuyPerk(s, id)) return false;
    s.heirlooms -= byId(PERKS, id).cost;
    s.perks[id] = true;
    if (id === 'black') s.won = true;
    // Perks that grant season items take effect at once too.
    if (!s.over) {
      if (id === 'friends') { s.upgrades.broker = true; s.upgrades.bank = true; }
      if (id === 'memory') { s.upgrades.notes2 = true; s.upgrades.notes3 = true; s.upgrades.seat2 = true; }
    }
    return true;
  }

  // ---------- time ----------

  // Advance the clock. Returns the bells that rang, for the UI to animate.
  function advance(s, dt) {
    var events = [];
    s.time += dt;
    if (s.over) return events;
    while (dt > 0 && !s.over) {
      var step = Math.min(dt, s.bellTimer);
      earn(s, gardenRate(s) * step);
      s.seasonTime += step;
      s.bellTimer -= step;
      dt -= step;
      if (s.bellTimer <= 1e-9) {
        s.bellTimer = BELL_SECONDS;
        events.push(ringBell(s));
      }
    }
    trackPeak(s);
    return events;
  }

  // While you are away the tavern is shut: no bells ring, the fever waits,
  // but the garden keeps growing (up to eight hours).
  function offline(s, seconds) {
    if (s.over) return 0;
    var t = Math.max(0, Math.min(seconds, OFFLINE_CAP_SECONDS));
    var g = gardenRate(s) * t;
    earn(s, g);
    trackPeak(s);
    return g;
  }

  // ---------- saving ----------

  function serialize(s) { return JSON.stringify(s); }

  function deserialize(text) {
    try {
      var d = JSON.parse(text);
      if (!d || d.v !== SAVE_VERSION) return null;
      var s = newState(d.rng);
      Object.keys(d).forEach(function (k) { s[k] = d[k]; });
      GARDEN.forEach(function (g) { if (typeof s.garden[g.id] !== 'number') s.garden[g.id] = 0; });
      VARIETIES.forEach(function (v) {
        if (!(s.prices[v.id] > 0)) s.prices[v.id] = v.price;
        if (!Array.isArray(s.history[v.id])) s.history[v.id] = [s.prices[v.id]];
      });
      while (s.orders.length < 4) s.orders.push({ variety: 'gouda', dir: 'rise', lev: 1, stake: 0 });
      if (!s.next) rollHint(s);
      return s;
    } catch (e) {
      return null;
    }
  }

  function byId(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  var api = {
    SAVE_VERSION: SAVE_VERSION, BELL_SECONDS: BELL_SECONDS, OFFLINE_CAP_SECONDS: OFFLINE_CAP_SECONDS,
    VARIETIES: VARIETIES, GARDEN: GARDEN, UPGRADES: UPGRADES, PERKS: PERKS, CROWD_STEPS: CROWD_STEPS,
    WINE_MONEY: WINE_MONEY, BANK_FEE: BANK_FEE, CRASH_KEEP: CRASH_KEEP, HISTORY: HISTORY,
    newState: newState, byId: byId,
    gardenRate: gardenRate, gardenPartMult: gardenPartMult, partCost: partCost, maxAffordable: maxAffordable,
    isRevealed: isRevealed, buyPart: buyPart, tap: tap, tapValue: tapValue, priceIndex: priceIndex,
    heirloomMult: heirloomMult, crowdMult: crowdMult,
    canBuyUpgrade: canBuyUpgrade, buyUpgrade: buyUpgrade, leverageChoices: leverageChoices,
    maxLeverage: maxLeverage, seats: seats,
    feverWord: feverWord, crashChance: crashChance, driftOf: driftOf, payout: payout,
    setOrder: setOrder, placeOrders: placeOrders, ringBell: ringBell, openStake: openStake,
    deposit: deposit, withdraw: withdraw, worth: worth, heirloomsFor: heirloomsFor,
    canRetire: canRetire, retire: retire, nextSeason: nextSeason, canBuyPerk: canBuyPerk, buyPerk: buyPerk,
    advance: advance, offline: offline, serialize: serialize, deserialize: deserialize
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.WindTrade = api;
})(this);
