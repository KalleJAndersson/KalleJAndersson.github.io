/*
 * Fleece to Fortune: game rules and state.
 *
 * No DOM code here, so the same rules run in the browser, in a desktop
 * wrapper (Electron / NW.js for Steam) and in Node for tests and balance sims.
 */
(function (root) {
  'use strict';

  var SAVE_VERSION = 1;
  var OFFLINE_CAP_SECONDS = 8 * 60 * 60;
  var WORKER_GROWTH = 1.15;
  var WIN_EARNINGS = 1e11;
  var IPO_MIN_EARNINGS = 1e8;

  // The production chain. `input` units of the previous good make one unit.
  var GOODS = [
    { id: 'wool',    name: 'Wool',    icon: '🧶', price: 1, input: 0, from: null,     verb: 'Shear' },
    { id: 'yarn',    name: 'Yarn',    icon: '🪢', price: 4,   input: 2, from: 'wool',   verb: 'Spin' },
    { id: 'fabric',  name: 'Fabric',  icon: '🧵', price: 20,  input: 3, from: 'yarn',   verb: 'Weave' },
    { id: 'clothes', name: 'Clothes', icon: '👕', price: 80,  input: 2, from: 'fabric', verb: 'Sew' }
  ];

  // Sheep grow wool on their back (fleece) until it is shorn.
  var WOOL_GROWTH = 1;      // wool per sheep per second
  var FLEECE_CAP = 8;       // wool a sheep can carry before it stops growing
  var START_PASTURE = 5;

  // Land: each purchase adds room for more sheep.
  var LAND = [
    { id: 'meadow',  name: 'Fence a meadow',     icon: '🌱', room: 5,    cost: 60,  growth: 1.45, text: 'A bit more grass behind the shed.' },
    { id: 'farm',    name: 'Buy the neighbour\'s farm', icon: '🏡', room: 40, cost: 6e3, growth: 1.55, text: 'Old Ingrid is retiring.' },
    { id: 'ranch',   name: 'Highland ranch',     icon: '⛰️', room: 400,  cost: 6e5, growth: 1.65, text: 'Hills full of hardy sheep.' },
    { id: 'station', name: 'Sheep station abroad', icon: '🌏', room: 5000, cost: 6e7, growth: 1.75, text: 'More sheep than people.' }
  ];

  // Hired help. Each works on one stage of the chain while you are away.
  var WORKERS = [
    { id: 'farmhand',  stage: 'wool',    name: 'Farmhand',          icon: '🧑‍🌾', rate: 2,    cost: 40,    text: 'Shears sheep so you don\'t have to.' },
    { id: 'crew',      stage: 'wool',    name: 'Shearing crew',     icon: '✂️', rate: 40,   cost: 5e3,   text: 'Travelling pros. Fast hands.' },
    { id: 'shed',      stage: 'wool',    name: 'Shearing shed',     icon: '🏚️', rate: 800,  cost: 5e5,   text: 'Sheep in one end, wool out the other.' },
    { id: 'broker',    stage: 'import',  name: 'Wool broker',       icon: '🚢', rate: 100,  cost: 1e5,   needs: 'license', text: 'Buys wool from other farms for you.' },
    { id: 'spinner',   stage: 'yarn',    name: 'Spinner',           icon: '🧓', rate: 1,    cost: 250,   needs: 'wheel',   text: 'Grandma\'s cousin. Spins all day.' },
    { id: 'spinmill',  stage: 'yarn',    name: 'Spinning mill',     icon: '🏭', rate: 40,   cost: 5e4,   needs: 'wheel',   text: 'A hundred spindles by the river.' },
    { id: 'weaver',    stage: 'fabric',  name: 'Weaver',            icon: '🧑‍🏭', rate: 0.5,  cost: 1e3, needs: 'loom',    text: 'Clack clack clack.' },
    { id: 'textile',   stage: 'fabric',  name: 'Textile mill',      icon: '🏢', rate: 20,   cost: 3e5,   needs: 'loom',    text: 'Rows of looms, two shifts.' },
    { id: 'tailor',    stage: 'clothes', name: 'Tailor',            icon: '🪡', rate: 0.25, cost: 2.5e3,   needs: 'sewing',  text: 'Measures twice, cuts once.' },
    { id: 'factory',   stage: 'clothes', name: 'Garment factory',   icon: '🏗️', rate: 10,   cost: 2e6,   needs: 'sewing',  text: 'Your name on the gate.' },
    { id: 'megaplant', stage: 'clothes', name: 'Mega factory',      icon: '🌐', rate: 300,  cost: 2e8,   needs: 'sewing',  text: 'Visible from space. Almost.' }
  ];

  // One-time purchases. `effects` are read by the multiplier helpers below.
  var UPGRADES = [
    { id: 'stall',     name: 'Market stall',        icon: '⛺', cost: 30,    text: 'Unlocks auto-sell for each good.' },
    { id: 'shears',    name: 'Sharp shears',        icon: '✂️', cost: 25,    effects: { click: 2 }, text: 'Shear twice as much per click.' },
    { id: 'wheel',     name: 'Spinning wheel',      icon: '🎡', cost: 120,   text: 'Spin wool into yarn. Hire spinners.' },
    { id: 'dog',       name: 'Sheepdog',            icon: '🐕', cost: 300,   effects: { wool: 2 }, text: 'Rounds up the flock. Shearing ×2.' },
    { id: 'clippers',  name: 'Electric clippers',   icon: '🔌', cost: 900,   effects: { click: 5, wool: 2 }, text: 'Click ×5, shearing ×2.' },
    { id: 'loom',      name: 'Hand loom',           icon: '🪟', cost: 1200,  text: 'Weave yarn into fabric. Hire weavers.' },
    { id: 'merino',    name: 'Merino rams',         icon: '🐏', cost: 2500,  effects: { growth: 2 }, text: 'Sheep grow wool twice as fast.' },
    { id: 'breeding',  name: 'Lambing pens',        icon: '🐑', cost: 4000,  text: 'Your flock grows by itself while there is room.' },
    { id: 'sewing',    name: 'Sewing machine',      icon: '🧷', cost: 9000,  text: 'Sew fabric into clothes. Hire tailors.' },
    { id: 'jenny',     name: 'Spinning jenny',      icon: '⚙️', cost: 2e4,   effects: { yarn: 3 }, text: 'Spinning ×3.' },
    { id: 'dyeworks',  name: 'Dye works',           icon: '🎨', cost: 5e4,   effects: { pfabric: 1.5 }, text: 'Colored fabric sells for ×1.5.' },
    { id: 'label',     name: 'Your own label',      icon: '🏷️', cost: 1e5,   effects: { pclothes: 2 }, text: 'Clothes sell for ×2.' },
    { id: 'license',   name: 'Import license',      icon: '📜', cost: 1.5e5, text: 'Hire wool brokers to buy wool abroad.' },
    { id: 'powerloom', name: 'Power loom',          icon: '🔩', cost: 2e5,   effects: { fabric: 3 }, text: 'Weaving ×3.' },
    { id: 'boutique',  name: 'Boutique downtown',   icon: '🛍️', cost: 2e6,   effects: { pclothes: 2 }, text: 'Clothes sell for ×2.' },
    { id: 'assembly',  name: 'Assembly line',       icon: '🔧', cost: 5e6,   effects: { clothes: 3 }, text: 'Sewing ×3.' },
    { id: 'shears2',   name: 'Robot shearers',      icon: '🤖', cost: 2e7,   effects: { wool: 4, growth: 2 }, text: 'Shearing ×4, wool growth ×2.' },
    { id: 'online',    name: 'Online store',        icon: '🛒', cost: 5e7,   effects: { pall: 2 }, text: 'Everything sells for ×2.' },
    { id: 'celebrity', name: 'Celebrity designer',  icon: '🌟', cost: 3e8,   effects: { pclothes: 2 }, text: 'A famous name on the tag. Clothes ×2.' },
    { id: 'automation',name: 'Lights-out factories',icon: '💡', cost: 1e9,   effects: { workers: 3 }, text: 'Every worker ×3.' },
    { id: 'ads',       name: 'Global ad campaign',  icon: '📣', cost: 5e9,   effects: { pclothes: 3 }, text: 'Clothes sell for ×3.' }
  ];

  var TITLES = [
    { at: 0,    name: 'Poor shepherd' },
    { at: 100,  name: 'Smallholder' },
    { at: 2e3,  name: 'Wool trader' },
    { at: 5e4,  name: 'Master weaver' },
    { at: 1e6,  name: 'Mill owner' },
    { at: 5e7,  name: 'Fashion house founder' },
    { at: 1e9,  name: 'Clothing tycoon' },
    { at: 1e11, name: 'Global fashion empire' }
  ];

  var TREND_DURATION = 45;
  var TREND_MULT = 2;

  function byId(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function newState(shares) {
    var s = {
      version: SAVE_VERSION,
      money: 0,
      earned: 0,          // this run
      lifetime: 0,        // all runs
      sheep: 1,
      fleece: FLEECE_CAP, // the first sheep starts woolly
      lambs: 0,
      goods: { wool: 0, yarn: 0, fabric: 0, clothes: 0 },
      land: {},
      workers: {},
      upgrades: {},
      autosell: { wool: false, yarn: false, fabric: false, clothes: false },
      shares: shares || 0,
      trend: null,        // { good, left }
      trendWait: 120,
      seed: 12345,
      time: 0,
      savedAt: 0,         // wall clock ms, for offline progress
      clicks: 0,
      won: false,
      runs: 1
    };
    LAND.forEach(function (l) { s.land[l.id] = 0; });
    WORKERS.forEach(function (w) { s.workers[w.id] = 0; });
    return s;
  }

  function rand(s) {
    s.seed = (s.seed * 1103515245 + 12345) % 2147483648;
    return s.seed / 2147483648;
  }

  // ---- Multipliers -------------------------------------------------------

  function effectMult(s, key) {
    var m = 1;
    UPGRADES.forEach(function (u) {
      if (s.upgrades[u.id] && u.effects && u.effects[key]) m *= u.effects[key];
    });
    return m;
  }

  function shareBonus(s) { return 1 + 0.05 * s.shares; }

  function price(s, good) {
    var g = byId(GOODS, good);
    var p = g.price * effectMult(s, 'p' + good) * effectMult(s, 'pall') * shareBonus(s);
    if (s.trend && s.trend.good === good) p *= TREND_MULT;
    return p;
  }

  function pastureCap(s) {
    var cap = START_PASTURE;
    LAND.forEach(function (l) { cap += l.room * (s.land[l.id] || 0); });
    return cap;
  }

  function fleeceCap(s) { return s.sheep * FLEECE_CAP * effectMult(s, 'growth'); }
  function growthRate(s) { return s.sheep * WOOL_GROWTH * effectMult(s, 'growth'); }

  function stageRate(s, stage) {
    var r = 0;
    WORKERS.forEach(function (w) {
      if (w.stage === stage) r += w.rate * (s.workers[w.id] || 0);
    });
    var m = effectMult(s, 'workers');
    if (stage !== 'import') m *= effectMult(s, stage);
    return r * m;
  }

  function clickShear(s) { return effectMult(s, 'click'); }

  function importPrice(s) { return price(s, 'wool') * 1.3; }

  function stageUnlocked(s, good) {
    if (good === 'wool') return true;
    if (good === 'yarn') return !!s.upgrades.wheel;
    if (good === 'fabric') return !!s.upgrades.loom;
    if (good === 'clothes') return !!s.upgrades.sewing;
    return false;
  }

  // ---- Costs -------------------------------------------------------------

  function sheepCost(n) { return Math.round(10 + 2 * n + 0.005 * n * n); }

  function sheepCostFor(s, count) {
    var total = 0;
    for (var i = 0; i < count; i++) total += sheepCost(s.sheep + i);
    return total;
  }

  function landCost(s, id) {
    var l = byId(LAND, id);
    return Math.round(l.cost * Math.pow(l.growth, s.land[id] || 0));
  }

  function workerCost(s, id) {
    var w = byId(WORKERS, id);
    return Math.round(w.cost * Math.pow(WORKER_GROWTH, s.workers[id] || 0));
  }

  // ---- Actions -----------------------------------------------------------

  function earn(s, amount) {
    s.money += amount;
    s.earned += amount;
    s.lifetime += amount;
  }

  function shear(s) {
    var amt = Math.min(s.fleece, clickShear(s));
    s.fleece -= amt;
    s.goods.wool += amt;
    s.clicks++;
    return amt;
  }

  // Manual processing: one batch per click.
  function craft(s, good) {
    var g = byId(GOODS, good);
    if (!g.from || !stageUnlocked(s, good)) return 0;
    if (s.goods[g.from] < g.input) return 0;
    s.goods[g.from] -= g.input;
    s.goods[good] += 1;
    s.clicks++;
    return 1;
  }

  function sell(s, good) {
    var qty = s.goods[good];
    if (qty <= 0) return 0;
    var money = qty * price(s, good);
    s.goods[good] = 0;
    earn(s, money);
    return money;
  }

  function buySheep(s, count) {
    var room = pastureCap(s) - s.sheep;
    if (count === 'max') {
      count = 0;
      var spend = 0;
      while (count < room) {
        var c = sheepCost(s.sheep + count);
        if (spend + c > s.money) break;
        spend += c;
        count++;
      }
    }
    count = Math.min(count, room);
    if (count <= 0) return 0;
    var cost = sheepCostFor(s, count);
    if (cost > s.money) return 0;
    s.money -= cost;
    s.sheep += count;
    return count;
  }

  function buyLand(s, id) {
    var cost = landCost(s, id);
    if (s.money < cost) return false;
    s.money -= cost;
    s.land[id]++;
    return true;
  }

  function workerAvailable(s, id) {
    var w = byId(WORKERS, id);
    return !w.needs || !!s.upgrades[w.needs];
  }

  function hire(s, id) {
    if (!workerAvailable(s, id)) return false;
    var cost = workerCost(s, id);
    if (s.money < cost) return false;
    s.money -= cost;
    s.workers[id]++;
    return true;
  }

  function buyUpgrade(s, id) {
    var u = byId(UPGRADES, id);
    if (!u || s.upgrades[id] || s.money < u.cost) return false;
    s.money -= u.cost;
    s.upgrades[id] = true;
    return true;
  }

  function setAutosell(s, good, on) {
    if (!s.upgrades.stall) return false;
    s.autosell[good] = !!on;
    return true;
  }

  function title(s) {
    var t = TITLES[0];
    TITLES.forEach(function (x) { if (s.earned >= x.at) t = x; });
    return t.name;
  }

  function nextTitle(s) {
    for (var i = 0; i < TITLES.length; i++) if (TITLES[i].at > s.earned) return TITLES[i];
    return null;
  }

  // Going public resets the run. Shares give +5% to every sale price.
  function ipoShares(s) {
    if (s.earned < IPO_MIN_EARNINGS) return 0;
    return Math.floor(10 * Math.sqrt(s.earned / IPO_MIN_EARNINGS));
  }

  function goPublic(s) {
    var gained = ipoShares(s);
    if (gained <= 0) return null;
    var n = newState(s.shares + gained);
    n.lifetime = s.lifetime;
    n.runs = s.runs + 1;
    n.won = s.won;
    n.seed = s.seed;
    return n;
  }

  // ---- Simulation --------------------------------------------------------

  // Advance by dt seconds. Returns events for the UI (trend start/end, win).
  function tick(s, dt) {
    var events = [];
    s.time += dt;

    // Wool grows on the sheep.
    s.fleece = Math.min(fleeceCap(s), s.fleece + growthRate(s) * dt);

    // Lambs are born while there is pasture room.
    if (s.upgrades.breeding && s.sheep < pastureCap(s)) {
      s.lambs += s.sheep * 0.01 * dt;
      if (s.lambs >= 1) {
        var born = Math.min(Math.floor(s.lambs), pastureCap(s) - s.sheep);
        s.sheep += born;
        s.lambs -= Math.floor(s.lambs);
      }
    }

    // Workers shear.
    var shorn = Math.min(s.fleece, stageRate(s, 'wool') * dt);
    s.fleece -= shorn;
    s.goods.wool += shorn;

    // Brokers buy wool if you can afford it.
    var want = stageRate(s, 'import') * dt;
    if (want > 0) {
      var ip = importPrice(s);
      var can = Math.min(want, s.money / ip);
      if (can > 0) {
        s.money -= can * ip;
        s.goods.wool += can;
      }
    }

    // Processing, in chain order.
    for (var i = 1; i < GOODS.length; i++) {
      var g = GOODS[i];
      if (!stageUnlocked(s, g.id)) continue;
      var made = Math.min(stageRate(s, g.id) * dt, s.goods[g.from] / g.input);
      if (made > 0) {
        s.goods[g.from] -= made * g.input;
        s.goods[g.id] += made;
      }
    }

    // Auto-sell whatever is left over.
    if (s.upgrades.stall) {
      GOODS.forEach(function (g) { if (s.autosell[g.id]) sell(s, g.id); });
    }

    // Fashion trends: one good sells for double for a while.
    if (s.trend) {
      s.trend.left -= dt;
      if (s.trend.left <= 0) { events.push({ type: 'trendEnd', good: s.trend.good }); s.trend = null; }
    } else if (s.earned >= 200) {
      s.trendWait -= dt;
      if (s.trendWait <= 0) {
        var open = GOODS.filter(function (x) { return stageUnlocked(s, x.id); });
        var pick = open[Math.floor(rand(s) * open.length)];
        s.trend = { good: pick.id, left: TREND_DURATION };
        s.trendWait = 90 + rand(s) * 120;
        events.push({ type: 'trendStart', good: pick.id });
      }
    }

    if (!s.won && s.earned >= WIN_EARNINGS) {
      s.won = true;
      events.push({ type: 'win' });
    }
    return events;
  }

  // Income per second if everything produced were sold right now.
  function incomeRate(s) {
    var wool = Math.min(stageRate(s, 'wool'), growthRate(s)) + stageRate(s, 'import');
    var flow = { wool: wool };
    var income = -stageRate(s, 'import') * importPrice(s);
    for (var i = 1; i < GOODS.length; i++) {
      var g = GOODS[i];
      var made = stageUnlocked(s, g.id) ? Math.min(stageRate(s, g.id), flow[g.from] / g.input) : 0;
      flow[g.from] -= made * g.input;
      flow[g.id] = made;
    }
    GOODS.forEach(function (g) { income += flow[g.id] * price(s, g.id); });
    return income;
  }

  // Catch up after the game was closed. Steps in chunks to stay quick.
  function offline(s, seconds) {
    seconds = Math.max(0, Math.min(seconds, OFFLINE_CAP_SECONDS));
    var before = s.earned;
    var step = 1;
    var left = seconds;
    while (left > 0) {
      var d = Math.min(step, left);
      tick(s, d);
      left -= d;
    }
    return { seconds: seconds, earned: s.earned - before };
  }

  function serialize(s) { return JSON.stringify(s); }

  function deserialize(text) {
    try {
      var data = JSON.parse(text);
      if (!data || data.version !== SAVE_VERSION) return null;
      var s = newState(data.shares);
      Object.keys(s).forEach(function (k) {
        if (data[k] === undefined) return;
        if (s[k] && typeof s[k] === 'object' && !Array.isArray(s[k]) && k !== 'trend') {
          Object.keys(data[k]).forEach(function (kk) { s[k][kk] = data[k][kk]; });
        } else {
          s[k] = data[k];
        }
      });
      return s;
    } catch (e) {
      return null;
    }
  }

  var api = {
    GOODS: GOODS, LAND: LAND, WORKERS: WORKERS, UPGRADES: UPGRADES, TITLES: TITLES,
    WIN_EARNINGS: WIN_EARNINGS, IPO_MIN_EARNINGS: IPO_MIN_EARNINGS,
    OFFLINE_CAP_SECONDS: OFFLINE_CAP_SECONDS, FLEECE_CAP: FLEECE_CAP,
    byId: byId, newState: newState, price: price, pastureCap: pastureCap,
    fleeceCap: fleeceCap, growthRate: growthRate, stageRate: stageRate,
    clickShear: clickShear, importPrice: importPrice, stageUnlocked: stageUnlocked,
    sheepCost: sheepCost, sheepCostFor: sheepCostFor, landCost: landCost, workerCost: workerCost,
    workerAvailable: workerAvailable,
    shear: shear, craft: craft, sell: sell, buySheep: buySheep, buyLand: buyLand,
    hire: hire, buyUpgrade: buyUpgrade, setAutosell: setAutosell,
    title: title, nextTitle: nextTitle, ipoShares: ipoShares, goPublic: goPublic,
    tick: tick, incomeRate: incomeRate, offline: offline,
    serialize: serialize, deserialize: deserialize
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SheepRules = api;
})(this);
