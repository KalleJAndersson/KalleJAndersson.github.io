/* Gridkeeper: grid balancing rules with no DOM, so Node can test and solve levels.
   Run the tests with: node gridbalancer/tests/rules.test.js */
(function (root) {
  'use strict';

  /* ---------- terrain and pieces ---------- */
  // solar / wind: output multiplier on that tile (0 = not allowed). battery: allowed. extra: added build cost.
  var TERRAIN = {
    '.': { id: 'field',  name: 'Field',  solar: 1.0, wind: 0.8, battery: true,  extra: 0 },
    '^': { id: 'hill',   name: 'Hill',   solar: 0.8, wind: 1.3, battery: true,  extra: 0 },
    'c': { id: 'coast',  name: 'Coast',  solar: 0.9, wind: 1.5, battery: false, extra: 0 },
    '~': { id: 'sea',    name: 'Sea',    solar: 0,   wind: 1.8, battery: false, extra: 2 },
    'C': { id: 'city',   name: 'City',   solar: 0.6, wind: 0,   battery: true,  extra: 0 },
    'T': { id: 'forest', name: 'Forest', solar: 0,   wind: 0,   battery: false, extra: 0 },
    '#': { id: 'rock',   name: 'Rocks',  solar: 0,   wind: 0,   battery: false, extra: 0 }
  };

  var PIECES = {
    solar:   { name: 'Solar farm',   cost: 2, mw: 1 },
    wind:    { name: 'Wind turbine', cost: 3, mw: 1.5 },
    battery: { name: 'Battery',      cost: 3, mwh: 4, rate: 2 }
  };

  var WAKE_LOSS = 0.25;   // each neighbouring turbine steals this share of the wind
  var STORM = 1;          // wind above this: turbines shut down to protect themselves
  var EPS = 0.05;         // rounding slack so 0.0001 MW short is not a blackout

  /* ---------- helpers for level data ---------- */
  function terrainAt(level, x, y) {
    if (y < 0 || y >= level.map.length || x < 0 || x >= level.map[0].length) return null;
    return TERRAIN[level.map[y][x]] || null;
  }
  function key(x, y) { return x + ',' + y; }

  function canPlace(level, x, y, type) {
    var t = terrainAt(level, x, y);
    if (!t) return false;
    if (level.allowed && level.allowed.indexOf(type) < 0) return false;
    if (type === 'battery') return t.battery;
    return t[type] > 0;
  }
  function pieceCost(level, x, y, type) {
    var t = terrainAt(level, x, y);
    return PIECES[type].cost + (t ? t.extra : 0);
  }

  // placement: { "x,y": "solar" | "wind" | "battery" }
  function totalCost(level, placement) {
    var c = 0;
    for (var k in placement) {
      if (isFixed(level, k)) continue;
      var p = k.split(',');
      c += pieceCost(level, +p[0], +p[1], placement[k]);
    }
    return c;
  }
  function isFixed(level, k) { return !!(level.fixed && level.fixed[k]); }

  function newPlacement(level) {
    var pl = {};
    if (level.fixed) for (var k in level.fixed) pl[k] = level.fixed[k];
    return pl;
  }

  // try to put a piece down. returns { ok, reason }
  function place(level, placement, x, y, type) {
    var k = key(x, y);
    if (isFixed(level, k)) return { ok: false, reason: 'That one was already here.' };
    if (!canPlace(level, x, y, type)) return { ok: false, reason: 'Can\'t build a ' + PIECES[type].name.toLowerCase() + ' on ' + terrainAt(level, x, y).name.toLowerCase() + '.' };
    var old = placement[k];
    var c = totalCost(level, placement) - (old ? pieceCost(level, x, y, old) : 0) + pieceCost(level, x, y, type);
    if (c > level.budget) return { ok: false, reason: 'Over budget.' };
    placement[k] = type;
    return { ok: true };
  }
  function remove(level, placement, x, y) {
    var k = key(x, y);
    if (!placement[k] || isFixed(level, k)) return false;
    delete placement[k];
    return true;
  }

  // wind multiplier for a turbine after wake losses from orthogonal neighbours
  function wakeFactor(placement, x, y) {
    var n = 0;
    if (placement[key(x + 1, y)] === 'wind') n++;
    if (placement[key(x - 1, y)] === 'wind') n++;
    if (placement[key(x, y + 1)] === 'wind') n++;
    if (placement[key(x, y - 1)] === 'wind') n++;
    return Math.max(0, 1 - WAKE_LOSS * n);
  }

  // installed "per unit of weather" output, split by kind
  function capacities(level, placement) {
    var solar = 0, wind = 0, batteries = 0;
    for (var k in placement) {
      var p = k.split(','), x = +p[0], y = +p[1], t = terrainAt(level, x, y), type = placement[k];
      if (type === 'solar') solar += PIECES.solar.mw * t.solar;
      else if (type === 'wind') wind += PIECES.wind.mw * t.wind * wakeFactor(placement, x, y);
      else if (type === 'battery') batteries++;
    }
    return { solar: solar, wind: wind, batteries: batteries,
      store: batteries * PIECES.battery.mwh, rate: batteries * PIECES.battery.rate };
  }

  function windOutput(w) { return w > STORM ? 0 : w; }

  /* ---------- the day ---------- */
  // Simulate every hour. Batteries soak up surplus and cover shortfalls.
  // Shortfall left over = blackout. Surplus beyond what the line can export = overload.
  function simulate(level, placement) {
    var cap = capacities(level, placement);
    var hours = level.demand.length;
    var stored = cap.store * (level.startCharge || 0);
    var out = [], blackouts = 0, overloads = 0, unmet = 0, excess = 0;
    for (var h = 0; h < hours; h++) {
      var solar = cap.solar * level.sun[h];
      var wind = cap.wind * windOutput(level.wind[h]);
      var base = level.base ? level.base[h] : 0;
      var supply = solar + wind + base;
      var demand = level.demand[h];
      var net = supply - demand, flow = 0, status = 'ok', short = 0, over = 0;
      if (net < 0) {
        flow = -Math.min(-net, cap.rate, stored);
        stored += flow;
        short = -net + flow;
        if (short > EPS) { status = 'blackout'; blackouts++; unmet += short; }
      } else {
        flow = Math.min(net, cap.rate, cap.store - stored);
        stored += flow;
        over = net - flow - level.exportCap;
        if (over > EPS) { status = 'overload'; overloads++; excess += over; } else over = 0;
      }
      out.push({ hour: h, solar: solar, wind: wind, base: base, supply: supply, demand: demand,
        flow: flow, stored: stored, store: cap.store, short: Math.max(0, short), over: over, status: status,
        storm: level.wind[h] > STORM });
    }
    return { hours: out, blackouts: blackouts, overloads: overloads, unmet: unmet, excess: excess,
      stable: blackouts === 0 && overloads === 0, cost: totalCost(level, placement), cap: cap };
  }

  function stars(level, result) {
    if (!result.stable) return 0;
    if (result.cost <= level.par[1]) return 3;
    if (result.cost <= level.par[0]) return 2;
    return 1;
  }

  /* ---------- weather builders ---------- */
  function range(n, f) { var a = []; for (var i = 0; i < n; i++) a.push(f(i)); return a; }
  // clear-sky sun from sunrise to sunset, peak 1 at noon-ish, times cloud cover
  function sunCurve(rise, set, peak, clouds) {
    return range(24, function (h) {
      var t = (h + 0.5 - rise) / (set - rise);
      var v = t <= 0 || t >= 1 ? 0 : Math.sin(Math.PI * t) * peak;
      return round2(v * (clouds ? clouds[h] : 1));
    });
  }
  function round2(v) { return Math.round(v * 100) / 100; }
  // a typical town: low at night, morning bump, evening peak
  function town(night, day, evening) {
    return range(24, function (h) {
      if (h < 6) return night;
      if (h < 9) return round2(night + (day - night) * (h - 5) / 3);
      if (h < 17) return day;
      if (h < 21) return evening;
      if (h < 23) return round2((evening + night) / 2);
      return night;
    });
  }
  function fill(n, v) { return range(n, function () { return v; }); }
  function concat() { return [].concat.apply([], arguments); }

  /* ---------- levels ---------- */
  // map rows: . field  ^ hill  c coast  ~ sea  C city  T forest  # rocks
  var LEVELS = [
    { id: 'sunrise', name: 'Sunny Tuesday',
      intro: 'The old hydro dam covers the night. When the shops open, demand jumps. Add solar farms so the daytime never goes dark.',
      tip: 'Fields give full sun. Rooftops in the city give a bit less.',
      map: ['T..TT', '..C..', '.CCC.', '..C.T', 'T...T'],
      allowed: ['solar'],
      sun: sunCurve(5, 20, 1),
      wind: fill(24, 0.1),
      base: fill(24, 3),
      demand: concat(fill(10, 3), [4, 5, 5.5, 5.5, 5, 4], fill(8, 3)),
      exportCap: 99, startCharge: 0, budget: 12, par: [8, 6] },

    { id: 'breeze', name: 'Grey and Breezy',
      intro: 'Thick clouds all day, but the wind is steady. Turbines on the hills catch the most of it.',
      tip: 'Hills boost wind. Turbines next to each other steal each other\'s wind (wake loss).',
      map: ['^^.^^', '^.C.^', '.CCC.', '^.C.^', '^^.^^'],
      allowed: ['solar', 'wind'],
      sun: sunCurve(7, 17, 0.25),
      wind: fill(24, 0.6),
      base: fill(24, 2),
      demand: town(4, 6, 6),
      exportCap: 99, startCharge: 0, budget: 18, par: [14, 12] },

    { id: 'coastline', name: 'The Coastline',
      intro: 'Only a thin strip of coast and sea gets the strong sea breeze. Space your turbines out.',
      tip: 'Each turbine touching another loses 25% of its wind. Sea tiles cost 2 extra to build.',
      map: ['~~~~~~', 'cccccc', '.T..T.', 'TCCC.T', '.TCC.T'],
      allowed: ['solar', 'wind'],
      sun: sunCurve(7, 17, 0.2),
      wind: fill(24, 0.7),
      base: fill(24, 0),
      demand: town(6, 8, 9),
      exportCap: 99, startCharge: 0, budget: 30, par: [25, 22] },

    { id: 'nightshift', name: 'After Sunset',
      intro: 'The dam is under repair. Everyone comes home at sunset and switches everything on. Store the sunshine for the evening.',
      tip: 'Batteries charge from surplus and give it back when supply falls short. Each holds 4 MWh and moves up to 2 MW per hour.',
      map: ['..T..', '.CCC.', '.CC..', '..T..', '.....'],
      allowed: ['solar', 'battery'],
      sun: sunCurve(5, 20, 1),
      wind: fill(24, 0.05),
      base: concat(fill(18, 3), fill(6, 1)),
      demand: concat(fill(6, 3), fill(11, 4), [6, 7, 7, 6, 5, 4, 3]),
      exportCap: 99, startCharge: 0, budget: 42, par: [34, 30] },

    { id: 'toomuch', name: 'Too Much Sun',
      intro: 'A clear summer day and a weak power line to the next town. Too much power at noon overloads it. Too little at night is a blackout.',
      tip: 'Surplus that the batteries can\'t take goes out on the line. Past its limit, it trips.',
      map: ['.....', '..C..', '.CCC.', '^.C.^', '^^.^^'],
      allowed: ['solar', 'wind', 'battery'],
      sun: sunCurve(4, 21, 1),
      wind: concat(fill(6, 0.5), fill(12, 0.15), fill(6, 0.5)),
      base: fill(24, 0),
      demand: town(3, 5, 6),
      exportCap: 3, startCharge: 0.5, budget: 40, par: [32, 28] },

    { id: 'flaute', name: 'Dark Doldrums',
      intro: 'A storm-free windy morning, then the wind dies and fog rolls in for the rest of the day. Bank the morning wind.',
      tip: 'Look at the forecast strip: plan for the worst hours, not the average.',
      map: ['~~~~~', 'cc.cc', '^.C.^', '.CCC.', '^...^'],
      allowed: ['solar', 'wind', 'battery'],
      sun: sunCurve(8, 16, 0.3),
      wind: concat(fill(9, 0.85), [0.5, 0.3], fill(13, 0.05)),
      base: fill(24, 1),
      demand: town(3, 4, 5),
      exportCap: 6, startCharge: 0, budget: 58, par: [48, 42] },

    { id: 'heatwave', name: 'Heatwave',
      intro: 'Every air conditioner in town is running. Demand peaks in the hot afternoon, and the air is still.',
      tip: 'Solar lines up with the heat. The question is how much to keep for the warm night.',
      map: ['..^..', '.CCC.', 'TCCCT', '.CCC.', '..^..'],
      allowed: ['solar', 'wind', 'battery'],
      sun: sunCurve(5, 21, 1),
      wind: fill(24, 0.2),
      base: fill(24, 2),
      demand: concat(fill(6, 4), [5, 5, 6, 7, 8, 9, 10, 10, 11, 11, 10, 9, 8, 7, 6, 5, 5, 4]),
      exportCap: 4, startCharge: 0.5, budget: 50, par: [41, 36] },

    { id: 'storm', name: 'Storm Front',
      intro: 'A gale arrives at noon. Turbines shut down when the wind gets too strong, right when you need them.',
      tip: 'Storm hours (marked with lightning) give zero wind power. Fill the batteries before the storm.',
      map: ['~~~~~~', 'c~cc~c', '.^..^.', '.CCCC.', '^.CC.^'],
      allowed: ['solar', 'wind', 'battery'],
      sun: sunCurve(7, 17, 0.5, concat(fill(11, 1), fill(13, 0.3))),
      wind: concat([0.4, 0.4, 0.5, 0.5, 0.6, 0.6, 0.7, 0.7, 0.8, 0.9, 0.9, 1.3, 1.4, 1.4, 1.3, 1.2], [0.9, 0.8, 0.7, 0.6, 0.5, 0.5, 0.4, 0.4]),
      base: fill(24, 1),
      demand: town(4, 6, 7),
      exportCap: 6, startCharge: 0, budget: 50, par: [41, 36] },

    { id: 'winter', name: 'Midwinter',
      intro: 'The sun barely clears the horizon. Long, cold night, with the wind blowing on and off.',
      tip: 'Sometimes a few extra turbines beat a pile of batteries. Sometimes not.',
      map: ['^^^^^^', '^.CC.^', '.CCCC.', '^.CC.^', 'cc~~cc'],
      allowed: ['solar', 'wind', 'battery'],
      sun: sunCurve(10, 15, 0.4),
      wind: [0.7, 0.7, 0.6, 0.4, 0.2, 0.1, 0.1, 0.2, 0.4, 0.6, 0.8, 0.8, 0.7, 0.5, 0.3, 0.2, 0.2, 0.3, 0.5, 0.7, 0.8, 0.8, 0.7, 0.7],
      base: fill(24, 1),
      demand: town(5, 7, 8),
      exportCap: 5, startCharge: 0.5, budget: 44, par: [35, 30] },

    { id: 'twodays', name: 'The Long Forecast',
      intro: 'Two days ahead: a bright calm day, then a grey windy one. One grid has to survive both.',
      tip: 'The batteries carry their charge from day one into day two.',
      map: ['~~~~~~', 'c.cc.c', '..^^..', '.CCCC.', '..CC..', '^....^'],
      allowed: ['solar', 'wind', 'battery'],
      sun: concat(sunCurve(5, 21, 1), sunCurve(7, 17, 0.25)),
      wind: concat(fill(24, 0.1), [0.2, 0.3, 0.4, 0.5], fill(16, 0.7), [0.5, 0.4, 0.3, 0.2]),
      base: fill(48, 1),
      demand: concat(town(4, 6, 8), town(4, 6, 8)),
      exportCap: 5, startCharge: 0.5, budget: 66, par: [55, 48] }
  ];

  var api = {
    TERRAIN: TERRAIN, PIECES: PIECES, LEVELS: LEVELS, WAKE_LOSS: WAKE_LOSS, STORM: STORM,
    terrainAt: terrainAt, key: key, canPlace: canPlace, pieceCost: pieceCost, totalCost: totalCost,
    newPlacement: newPlacement, place: place, remove: remove, isFixed: isFixed,
    wakeFactor: wakeFactor, capacities: capacities, simulate: simulate, stars: stars, windOutput: windOutput
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.GK = api;
})(this);
