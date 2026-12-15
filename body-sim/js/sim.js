/*
 * BIOSTACK simulation core.
 *
 * Everything in here is a GAME MODEL. The numbers are invented and tuned for
 * fun, not taken from physiology. Do not use them for real decisions.
 *
 * Pure logic, no DOM: runs in the browser (window.BodySim) and in Node
 * (module.exports) so it can be tested headlessly.
 */
(function (root) {
  'use strict';

  // ---------- helpers ----------
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function approach(cur, target, rate) { return cur + (target - cur) * rate; }

  // Small seeded RNG so saves replay the same way.
  function nextRandom(state) {
    var t = (state.rngSeed = (state.rngSeed + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  var DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  // ---------- definitions ----------
  // dose 1.0 = "daily target" in game units. Stores run 0..160.
  var NUTRIENTS = [
    { id: 'vitD', name: 'Vitamin D', short: 'D', rate: 0.05, toxic: 125, color: '#ffd166' },
    { id: 'mag', name: 'Magnesium', short: 'Mg', rate: 0.15, toxic: 140, color: '#9be564' },
    { id: 'iron', name: 'Iron', short: 'Fe', rate: 0.04, toxic: 115, color: '#e4572e' },
    { id: 'zinc', name: 'Zinc', short: 'Zn', rate: 0.10, toxic: 115, color: '#a0a4b8' },
    { id: 'b12', name: 'Vitamin B12', short: 'B12', rate: 0.03, toxic: 150, color: '#f78fb3' },
    { id: 'vitC', name: 'Vitamin C', short: 'C', rate: 0.30, toxic: 145, color: '#ffa94d' },
    { id: 'omega3', name: 'Omega-3', short: 'Ω3', rate: 0.07, toxic: 145, color: '#4dabf7' }
  ];

  var TRAINING = {
    rest: { name: 'Rest', load: 0, glyco: 0, kcal: 0, stim: 0, sens: 0 },
    strength: { name: 'Strength', load: 30, glyco: 25, kcal: 300, stim: 1.0, sens: 6 },
    cardio: { name: 'Cardio', load: 20, glyco: 35, kcal: 450, stim: 0.1, sens: 10 },
    hiit: { name: 'HIIT', load: 36, glyco: 40, kcal: 400, stim: 0.4, sens: 12 }
  };
  var TRAINING_ORDER = ['rest', 'strength', 'cardio', 'hiit'];

  var MODULES = [
    { id: 'labPanel', name: 'Lab Panel', cost: 30,
      desc: 'Shows exact hormone and nutrient readings instead of rough labels.' },
    { id: 'sleepGuard', name: 'Sleep Guard', cost: 50,
      desc: 'When sleep debt passes 3 h, caps caffeine at 100 and adds 30 min of sleep (max 9 h).' },
    { id: 'deloadDaemon', name: 'Deload Daemon', cost: 60,
      desc: 'If fatigue is above 70 at the start of a training day, swaps the session to Rest.' },
    { id: 'microDispenser', name: 'Micro Dispenser', cost: 70,
      desc: 'Nudges every nutrient dose each day to keep its store in the optimal band.' },
    { id: 'caloGovernor', name: 'Calorie Governor', cost: 90,
      desc: 'Sets carbs each day so the energy balance lands on your chosen target.' }
  ];

  var SCENARIOS = [
    { id: 'recomp', name: 'Recomp Rookie', days: 45,
      brief: 'Gain 1.5 kg of lean mass in 45 days and finish leaner (lower body fat %) than you started.',
      start: { weight: 80, fatPct: 20 } },
    { id: 'cut', name: 'Shred Contract', days: 60,
      brief: 'Reach 14% body fat by day 60 while losing no more than 0.5 kg of lean mass.',
      start: { weight: 84, fatPct: 21 } },
    { id: 'flu', name: 'Flu Season', days: 40, sickMult: 2.2,
      brief: 'Bugs are everywhere. Survive 40 days with 4 or fewer sick days and a BioScore of 70+ on the last day.',
      start: { weight: 76, fatPct: 17 } },
    { id: 'sandbox', name: 'Sandbox', days: 0,
      brief: 'No contract, no deadline. Tinker with the machine.',
      start: { weight: 80, fatPct: 18 } }
  ];

  // Random daily events. apply() modifies today's context.
  var EVENTS = [
    { id: 'deadline', w: 3, text: 'Late-night deadline. Lost 2 h of sleep and stress is up.',
      apply: function (c) { c.sleepDelta -= 2; c.stress += 12; } },
    { id: 'cake', w: 3, text: 'Office birthday cake. +900 kcal you did not plan for.',
      apply: function (c) { c.extraCarbs += 120; c.extraFat += 40; } },
    { id: 'dinner', w: 2, text: 'Big family dinner. +1200 kcal.',
      apply: function (c) { c.extraCarbs += 110; c.extraFat += 60; c.extraProtein += 40; } },
    { id: 'heat', w: 2, text: 'Heatwave. Sleep is worse and training drains more glycogen.',
      apply: function (c) { c.sleepDelta -= 1; c.glycoDrain += 10; } },
    { id: 'goodsleep', w: 2, text: 'Blackout curtains arrived. Slept like a rock (+1 h).',
      apply: function (c) { c.sleepDelta += 1; } },
    { id: 'bug', w: 3, text: 'A bug is going around the office. Immune system is being tested.',
      apply: function (c) { c.sickRisk *= 2.5; } },
    { id: 'gloom', w: 2, text: 'Grey, sunless day. Vitamin D drains faster.',
      apply: function (c) { c.vitDDrain += 4; } },
    { id: 'pr', w: 1, text: 'Great gym mood today. Training stimulus +30%.',
      apply: function (c) { c.stimBonus += 0.3; } }
  ];

  // ---------- state ----------
  function defaultProtocol() {
    var doses = {};
    NUTRIENTS.forEach(function (n) { doses[n.id] = 0.6; });
    return {
      protein: 130, carbs: 290, fat: 80,
      doses: doses,
      sleep: 7.5, caffeine: 200,
      plan: ['strength', 'cardio', 'rest', 'strength', 'hiit', 'cardio', 'rest'],
      volume: 1.0,
      balanceTarget: -300
    };
  }

  function createState(scenarioId, seed) {
    var sc = getScenario(scenarioId);
    var fat = sc.start.weight * sc.start.fatPct / 100;
    var stores = {};
    NUTRIENTS.forEach(function (n) { stores[n.id] = 55; });
    var s = {
      version: 1,
      scenario: sc.id,
      day: 0,
      rngSeed: (seed == null ? (Date.now() & 0x7fffffff) : seed) | 0,
      body: { lean: sc.start.weight - fat, fat: fat, glycogen: 60 },
      stores: stores,
      hormones: { testosterone: 62, cortisol: 40, thyroid: 50, insulinSens: 62 },
      fatigue: 20, sleepDebt: 1, inflammation: 25, immune: 65,
      stim: 0, deficitStreak: 0,
      energy: 60, mood: 60, bioScore: 60,
      sickDays: 0, injuryDays: 0, totalSickDays: 0, sickEpisodes: 0,
      credits: 20,
      modules: {},
      protocol: defaultProtocol(),
      start: { lean: sc.start.weight - fat, fatPct: sc.start.fatPct },
      history: [],
      log: [],
      outcome: null,
      lastReport: null
    };
    s.lastReport = estimateDay(s);
    return s;
  }

  function getScenario(id) {
    for (var i = 0; i < SCENARIOS.length; i++) if (SCENARIOS[i].id === id) return SCENARIOS[i];
    return SCENARIOS[SCENARIOS.length - 1];
  }

  // ---------- derived helpers ----------
  function weight(s) { return s.body.lean + s.body.fat; }
  function fatPct(s) { return 100 * s.body.fat / weight(s); }
  function suff(s, id) { return clamp((s.stores[id] - 20) / 45, 0, 1); }
  function excess(s, id) {
    var n = NUTRIENTS.filter(function (x) { return x.id === id; })[0];
    return Math.max(0, (s.stores[id] - n.toxic) / 35);
  }
  function kcalOf(p, c, f) { return 4 * p + 4 * c + 9 * f; }

  function nutrientStatus(s, id) {
    var n = NUTRIENTS.filter(function (x) { return x.id === id; })[0];
    var v = s.stores[id];
    if (v < 35) return 'Deficient';
    if (v < 55) return 'Low';
    if (v <= 100) return 'Optimal';
    if (v <= n.toxic) return 'High';
    return 'Excess';
  }

  function todaysTraining(s) {
    if (s.sickDays > 0 || s.injuryDays > 0) return 'rest';
    return s.protocol.plan[s.day % 7];
  }

  function bmr(s) { return 370 + 21.6 * s.body.lean; }

  // Total daily energy expenditure for a given training type and protein/carb/fat intake.
  function tdee(s, type, p, c, f) {
    var t = TRAINING[type];
    var metab = 0.9 + 0.2 * (s.hormones.thyroid / 100);
    var neat = 1.2 * (0.88 + 0.24 * s.energy / 100);
    var tef = 0.25 * 4 * p + 0.07 * 4 * c + 0.02 * 9 * f;
    return bmr(s) * metab * neat + t.kcal * s.protocol.volume + tef;
  }

  // Preview of today used by the UI before the day is simulated.
  function estimateDay(s) {
    var p = s.protocol;
    var type = todaysTraining(s);
    var carbs = p.carbs;
    if (s.modules.caloGovernor) carbs = governorCarbs(s, type);
    var kcalIn = kcalOf(p.protein, carbs, p.fat);
    var out = tdee(s, type, p.protein, carbs, p.fat);
    return { type: type, kcalIn: kcalIn, tdee: out, balance: kcalIn - out, carbs: carbs,
      muscleFlow: 0, fatFlow: (kcalIn - out) / 7700, glycoIn: carbs * 0.15 };
  }

  function governorCarbs(s, type) {
    var p = s.protocol;
    // Solve kcalIn - tdee = target for carbs (tdee depends weakly on carbs through TEF).
    var base = tdee(s, type, p.protein, 0, p.fat);
    var need = p.balanceTarget + base - 4 * p.protein - 9 * p.fat;
    return clamp(Math.round(need / (4 - 0.28)), 30, 600);
  }

  // ---------- the daily tick ----------
  function step(s) {
    if (s.outcome && s.outcome.final && s.scenario !== 'sandbox' && !s.outcome.continued) return null;
    var p = s.protocol;
    var sc = getScenario(s.scenario);
    var notes = [];
    var ctx = { sleepDelta: 0, stress: 0, extraCarbs: 0, extraFat: 0, extraProtein: 0,
      glycoDrain: 0, sickRisk: 0.04 * (sc.sickMult || 1), vitDDrain: 0, stimBonus: 0 };

    // --- automation modules (run before the day) ---
    if (s.modules.microDispenser) {
      NUTRIENTS.forEach(function (n) {
        var v = s.stores[n.id];
        if (v < 62) p.doses[n.id] = clamp(Math.round((p.doses[n.id] + 0.2) * 10) / 10, 0, 3);
        else if (v > 95) p.doses[n.id] = clamp(Math.round((p.doses[n.id] - 0.2) * 10) / 10, 0, 3);
      });
    }
    var sleepH = p.sleep, caffeine = p.caffeine;
    if (s.modules.sleepGuard && s.sleepDebt > 3) {
      caffeine = Math.min(caffeine, 100);
      sleepH = Math.min(9, sleepH + 0.5);
      notes.push('Sleep Guard: sleep debt high, caffeine capped and bedtime moved earlier.');
    }
    var type = todaysTraining(s);
    if (s.modules.deloadDaemon && type !== 'rest' && s.fatigue > 70) {
      notes.push('Deload Daemon: fatigue ' + Math.round(s.fatigue) + ', swapped ' + TRAINING[type].name + ' for Rest.');
      type = 'rest';
    }
    var carbs = p.carbs;
    if (s.modules.caloGovernor) carbs = governorCarbs(s, type);

    // --- random event ---
    var event = null;
    if (nextRandom(s) < 0.16) {
      var total = 0; EVENTS.forEach(function (e) { total += e.w; });
      var r = nextRandom(s) * total;
      for (var i = 0; i < EVENTS.length; i++) { r -= EVENTS[i].w; if (r <= 0) { event = EVENTS[i]; break; } }
      if (event) event.apply(ctx);
    }

    var protein = p.protein + ctx.extraProtein;
    carbs += ctx.extraCarbs;
    var fat = p.fat + ctx.extraFat;
    var t = TRAINING[type];
    var vol = p.volume;
    var W = weight(s);

    // --- micronutrients ---
    NUTRIENTS.forEach(function (n) {
      var target = 22 + 48 * p.doses[n.id];
      s.stores[n.id] = clamp(approach(s.stores[n.id], target, n.rate), 0, 160);
    });
    if (ctx.vitDDrain) s.stores.vitD = Math.max(0, s.stores.vitD - ctx.vitDDrain);

    // --- sleep ---
    var quality = clamp(1 - Math.max(0, caffeine - 200) / 700, 0.4, 1) * (0.78 + 0.22 * suff(s, 'mag'))
      * (1 - excess(s, 'mag') * 0.1);
    var effSleep = Math.max(2, sleepH + ctx.sleepDelta) * quality;
    s.sleepDebt = clamp(s.sleepDebt + (7 - effSleep) * 0.6, 0, 15);
    var sleepF = clamp(effSleep / 7.2, 0.35, 1.1);

    // --- energy balance ---
    var kcalIn = kcalOf(protein, carbs, fat);
    var out = tdee(s, type, protein, carbs, fat);
    var balance = kcalIn - out;
    s.deficitStreak = balance < -350 ? s.deficitStreak + 1 : Math.max(0, s.deficitStreak - 2);

    // --- glycogen ---
    s.body.glycogen = clamp(s.body.glycogen + carbs * 0.15 - 12 - (t.glyco * vol + (type !== 'rest' ? ctx.glycoDrain : 0)), 0, 100);
    var perf = (0.4 + 0.6 * Math.min(s.body.glycogen / 55, 1)) * (1 - s.fatigue / 160);

    // --- fatigue & recovery ---
    var proteinF = clamp(protein / (1.8 * W), 0, 1.15);
    var load = t.load * vol * (1.15 - 0.15 * suff(s, 'mag'));
    var recovery = 21 * sleepF * (0.6 + 0.4 * Math.min(proteinF, 1)) * (1 - s.hormones.cortisol / 260);
    s.fatigue = clamp(s.fatigue + load - recovery, 0, 100);

    // --- muscle ---
    s.stim = s.stim * 0.45 + t.stim * vol * perf * (1 + ctx.stimBonus);
    var H = s.hormones;
    var hormoneF = clamp(0.45 + H.testosterone / 100 - H.cortisol / 220, 0.2, 1.4);
    var energyF = balance > 0 ? 1 + Math.min(balance, 500) / 1000 : Math.max(0.2, 1 + balance / 1800);
    var capF = clamp((s.start.lean + 11 - s.body.lean) / 9, 0, 1);
    var gain = 0.05 * s.stim * Math.min(proteinF, 1) * sleepF * hormoneF * energyF * capF;
    var loss = s.body.lean * 0.00022 * clamp(1 - s.stim, 0, 1);
    if (balance < 0) loss += s.body.lean * 0.0004 * clamp(1 - proteinF, 0, 1) * (-balance / 500);
    if (H.cortisol > 65) loss += s.body.lean * 0.00003 * (H.cortisol - 65);
    s.body.lean = s.body.lean + gain - loss;

    // --- fat ---
    var fatDelta = (balance - gain * 1500 + loss * 900) / 7700;
    s.body.fat = Math.max(0.03 * weight(s), s.body.fat + fatDelta);
    var fp = fatPct(s);

    // --- hormones (drift toward targets) ---
    var fatPerKg = fat / W;
    var tTarget = 50 + 15 * suff(s, 'zinc') + 12 * suff(s, 'vitD') + 6 * sleepF
      - Math.max(0, fp - 20) * 1.3 - Math.max(0, 0.8 - fatPerKg) * 30
      - s.sleepDebt * 2.2 - Math.max(0, H.cortisol - 50) * 0.4
      - (balance < -700 ? 8 : 0) - excess(s, 'zinc') * 10;
    var cTarget = 28 + s.sleepDebt * 4 + Math.max(0, s.fatigue - 50) * 0.6
      + Math.max(0, -balance - 300) * 0.018 + Math.max(0, caffeine - 250) * 0.05 + ctx.stress
      - 10 * suff(s, 'omega3') - 5 * suff(s, 'vitC') + excess(s, 'vitD') * 6
      + (s.sickDays > 0 ? 12 : 0);
    var thTarget = 44 + 8 * suff(s, 'iron') + 6 * suff(s, 'zinc') - Math.min(25, s.deficitStreak * 1.2)
      + (balance > 200 ? 4 : 0);
    var isTarget = 58 + t.sens * vol + 12 * suff(s, 'mag') - Math.max(0, fp - 18) * 1.5
      - s.sleepDebt * 2.5 - Math.max(0, balance - 300) * 0.02;
    H.testosterone = clamp(approach(H.testosterone, tTarget, 0.18), 0, 100);
    H.cortisol = clamp(approach(H.cortisol, cTarget, 0.3), 0, 100);
    H.thyroid = clamp(approach(H.thyroid, thTarget, 0.1), 0, 100);
    H.insulinSens = clamp(approach(H.insulinSens, isTarget, 0.15), 0, 100);

    // --- inflammation & immune ---
    var infTarget = 18 + load * 0.5 + Math.max(0, s.fatigue - 60) * 0.5 + Math.max(0, fp - 20) * 1.5
      - 14 * suff(s, 'omega3') - 5 * suff(s, 'vitC') + excess(s, 'iron') * 15 + s.sleepDebt * 1.5
      + (s.injuryDays > 0 ? 15 : 0);
    s.inflammation = clamp(approach(s.inflammation, infTarget, 0.35), 0, 100);
    var immTarget = 38 + 14 * suff(s, 'vitC') + 14 * suff(s, 'vitD') + 14 * suff(s, 'zinc')
      + 6 * sleepF - s.sleepDebt * 3 - Math.max(0, s.fatigue - 65) * 0.8 - s.inflammation * 0.2
      - excess(s, 'iron') * 8;
    s.immune = clamp(approach(s.immune, immTarget, 0.25), 0, 100);

    // --- sickness & injury ---
    if (s.sickDays > 0) {
      s.sickDays--;
      if (s.sickDays === 0) notes.push('Recovered from the bug.');
    } else if (nextRandom(s) < ctx.sickRisk * (1 - s.immune / 100) * 1.6) {
      s.sickDays = 3 + Math.floor(nextRandom(s) * 3);
      s.sickEpisodes++;
      notes.push('Got sick! Forced rest for ' + s.sickDays + ' days.');
    }
    if (s.sickDays > 0) s.totalSickDays++;
    if (s.injuryDays > 0) {
      s.injuryDays--;
      if (s.injuryDays === 0) notes.push('Injury healed. Training is back on.');
    } else if (type !== 'rest' && s.fatigue > 80 && nextRandom(s) < (s.fatigue - 80) / 60) {
      s.injuryDays = 5 + Math.floor(nextRandom(s) * 4);
      notes.push('Tweaked something under heavy fatigue. No training for ' + s.injuryDays + ' days.');
    }

    // --- felt state ---
    var caffBoost = Math.min(caffeine, 300) / 300 * 10;
    s.energy = clamp(28 + 22 * Math.min(s.body.glycogen / 55, 1) + 12 * suff(s, 'iron') + 8 * suff(s, 'b12')
      + 18 * Math.min(sleepF, 1) - s.fatigue * 0.25 - s.sleepDebt * 2 + caffBoost
      + (H.thyroid - 50) * 0.3 - (s.sickDays > 0 ? 25 : 0) - s.inflammation * 0.08, 0, 100);
    s.mood = clamp(32 + 14 * suff(s, 'vitD') + 14 * suff(s, 'omega3') + s.energy * 0.3
      - (H.cortisol - 40) * 0.4 - s.sleepDebt * 2 - (s.sickDays > 0 ? 15 : 0)
      + (H.testosterone - 60) * 0.1, 0, 100);

    var leanRatio = s.body.lean / s.start.lean;
    var compScore = clamp(50 + (leanRatio - 1) * 800 - Math.max(0, fp - 15) * 3 - Math.max(0, 8 - fp) * 6, 0, 100);
    var hormoneScore = (H.testosterone + (100 - H.cortisol) + H.insulinSens) / 3;
    s.bioScore = Math.round(clamp(
      s.energy * 0.18 + s.mood * 0.15 + (100 - s.fatigue) * 0.14 + hormoneScore * 0.16
      + s.immune * 0.1 + (100 - s.inflammation) * 0.1 + compScore * 0.17, 0, 100));

    var earned = Math.max(1, Math.round(s.bioScore / 12));
    s.credits += earned;

    var dayName = DAYS[s.day % 7];
    s.day++;

    var report = { day: s.day, dayName: dayName, type: type, kcalIn: kcalIn, tdee: out, balance: balance,
      carbs: carbs, gain: gain, loss: loss, fatDelta: fatDelta, effSleep: effSleep,
      perf: perf, earned: earned, event: event ? event.text : null, notes: notes,
      muscleFlow: gain, fatFlow: fatDelta, glycoIn: carbs * 0.15 };
    s.lastReport = report;

    s.history.push({ day: s.day, weight: weight(s), lean: s.body.lean, fatPct: fp, bio: s.bioScore,
      t: H.testosterone, c: H.cortisol, energy: s.energy, mood: s.mood, fatigue: s.fatigue,
      balance: balance });
    if (s.history.length > 400) s.history.shift();

    if (event) pushLog(s, 'event', event.text);
    notes.forEach(function (n) { pushLog(s, 'note', n); });

    checkOutcome(s);
    return report;
  }

  function pushLog(s, kind, text) {
    s.log.unshift({ day: s.day, kind: kind, text: text });
    if (s.log.length > 80) s.log.pop();
  }

  // ---------- contracts ----------
  function progress(s) {
    var sc = getScenario(s.scenario);
    var leanGain = s.body.lean - s.start.lean;
    var fp = fatPct(s);
    switch (sc.id) {
      case 'recomp':
        return [
          { label: 'Lean mass gained', value: leanGain.toFixed(2) + ' / 1.50 kg', ok: leanGain >= 1.5 },
          { label: 'Body fat below start', value: fp.toFixed(1) + '% vs ' + s.start.fatPct.toFixed(1) + '%', ok: fp < s.start.fatPct }
        ];
      case 'cut':
        return [
          { label: 'Body fat', value: fp.toFixed(1) + '% / 14.0%', ok: fp <= 14 },
          { label: 'Lean mass kept', value: (leanGain >= 0 ? '+' : '') + leanGain.toFixed(2) + ' kg (min -0.50)', ok: leanGain >= -0.5 }
        ];
      case 'flu':
        return [
          { label: 'Sick days', value: s.totalSickDays + ' / max 4', ok: s.totalSickDays <= 4 },
          { label: 'BioScore', value: s.bioScore + ' / 70', ok: s.bioScore >= 70 }
        ];
      default:
        return [];
    }
  }

  function checkOutcome(s) {
    var sc = getScenario(s.scenario);
    if (!sc.days || (s.outcome && s.outcome.final)) return;
    var items = progress(s);
    var allOk = items.every(function (i) { return i.ok; });
    // Fail early on hard limits.
    if (sc.id === 'flu' && s.totalSickDays > 4) {
      s.outcome = { final: true, win: false, text: 'Too many sick days. The bug won this round.' };
    } else if (sc.id === 'cut' && s.body.lean - s.start.lean < -0.5) {
      s.outcome = { final: true, win: false, text: 'You lost too much lean mass. The cut ate your muscle.' };
    } else if (s.day >= sc.days) {
      s.outcome = allOk
        ? { final: true, win: true, text: 'Contract complete! Your machine hit every target.' }
        : { final: true, win: false, text: 'Deadline reached, targets missed.' };
    }
    if (s.outcome) pushLog(s, s.outcome.win ? 'win' : 'lose', s.outcome.text);
  }

  function buyModule(s, id) {
    var m = MODULES.filter(function (x) { return x.id === id; })[0];
    if (!m || s.modules[id] || s.credits < m.cost) return false;
    s.credits -= m.cost;
    s.modules[id] = true;
    pushLog(s, 'note', 'Installed module: ' + m.name + '.');
    return true;
  }

  var api = {
    DAYS: DAYS, NUTRIENTS: NUTRIENTS, TRAINING: TRAINING, TRAINING_ORDER: TRAINING_ORDER,
    MODULES: MODULES, SCENARIOS: SCENARIOS,
    createState: createState, step: step, estimateDay: estimateDay, progress: progress,
    buyModule: buyModule, getScenario: getScenario, nutrientStatus: nutrientStatus,
    weight: weight, fatPct: fatPct, kcalOf: kcalOf, todaysTraining: todaysTraining, clamp: clamp
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BodySim = api;
})(this);
