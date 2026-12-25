/* Sorted! recycling sorter: rules and game state with no DOM, so Node can test them.
   Run the tests with: node recyclingsorter/tests/rules.test.js */
(function (root) {
  'use strict';

  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------- bins ---------- */
  var BINS = {
    paper:      { name: { en: 'Paper', sv: 'Papper' },               color: '#3f7fc4' },
    plastic:    { name: { en: 'Plastic', sv: 'Plast' },              color: '#e8a21f' },
    glass:      { name: { en: 'Glass', sv: 'Glas' },                 color: '#3aa36b' },
    glassClear: { name: { en: 'Clear glass', sv: 'Ofärgat glas' },   color: '#8fd3c4' },
    glassColor: { name: { en: 'Coloured glass', sv: 'Färgat glas' }, color: '#2f7d4f' },
    metal:      { name: { en: 'Metal', sv: 'Metall' },               color: '#8a96a3' },
    food:       { name: { en: 'Food waste', sv: 'Matavfall' },       color: '#7a5a2e' },
    deposit:    { name: { en: 'Deposit', sv: 'Pant' },               color: '#d6463f' },
    hazard:     { name: { en: 'Hazardous', sv: 'Farligt avfall' },   color: '#b02a7a' },
    textile:    { name: { en: 'Textiles', sv: 'Textil' },            color: '#7d58c2' },
    rest:       { name: { en: 'Residual', sv: 'Restavfall' },        color: '#4a4a4a' }
  };
  var BIN_ORDER = ['paper', 'plastic', 'glass', 'glassClear', 'glassColor', 'metal', 'food', 'deposit', 'hazard', 'textile', 'rest'];
  var PACKAGING = { paper: 1, plastic: 1, glass: 1, glassClear: 1, glassColor: 1, metal: 1, deposit: 1 };

  /* ---------- items ----------
     mat: what it is made of. unlock: first level it can show up on.
     flags: greasy, dirty (needs a rinse once rinsing is a rule), deposit (has a deposit mark),
     clear (clear glass), notPack (made of glass but not packaging), parts (can be taken apart). */
  var ITEMS = {
    newspaper:  { mat: 'paper',   unlock: 1, w: 3, name: { en: 'Newspaper', sv: 'Tidning' } },
    box:        { mat: 'paper',   unlock: 1, w: 3, name: { en: 'Cardboard box', sv: 'Kartong' } },
    pizzabox:   { mat: 'paper',   unlock: 1, w: 2, greasy: true, name: { en: 'Greasy pizza box', sv: 'Flottig pizzakartong' } },
    milk:       { mat: 'paper',   unlock: 1, w: 2, dirty: true, name: { en: 'Milk carton', sv: 'Mjölkpaket' } },
    juice:      { mat: 'paper',   unlock: 1, w: 2, parts: ['carton', 'cap'], name: { en: 'Juice carton with cap', sv: 'Juicepaket med kork' } },
    shampoo:    { mat: 'plastic', unlock: 1, w: 3, name: { en: 'Shampoo bottle', sv: 'Schampoflaska' } },
    pet:        { mat: 'plastic', unlock: 1, w: 3, deposit: true, name: { en: 'Soda bottle (deposit)', sv: 'PET-flaska (pant)' } },
    bag:        { mat: 'plastic', unlock: 1, w: 2, name: { en: 'Plastic bag', sv: 'Plastpåse' } },
    yogurt:     { mat: 'plastic', unlock: 1, w: 2, dirty: true, name: { en: 'Yogurt cup', sv: 'Yoghurtbägare' } },
    toothbrush: { mat: 'rest',    unlock: 1, w: 2, name: { en: 'Toothbrush', sv: 'Tandborste' } },
    diaper:     { mat: 'rest',    unlock: 1, w: 2, name: { en: 'Nappy', sv: 'Blöja' } },
    mug:        { mat: 'rest',    unlock: 1, w: 1, name: { en: 'Broken mug', sv: 'Trasig mugg' } },

    jar:        { mat: 'glass',   unlock: 2, w: 3, clear: true, parts: ['jarglass', 'lid'], name: { en: 'Jam jar with lid', sv: 'Syltburk med lock' } },
    wine:       { mat: 'glass',   unlock: 2, w: 3, name: { en: 'Wine bottle', sv: 'Vinflaska' } },
    clearbottle:{ mat: 'glass',   unlock: 2, w: 2, clear: true, name: { en: 'Clear glass bottle', sv: 'Ofärgad glasflaska' } },
    drinkglass: { mat: 'glass',   unlock: 2, w: 1, notPack: true, clear: true, name: { en: 'Drinking glass', sv: 'Dricksglas' } },
    can:        { mat: 'metal',   unlock: 2, w: 3, deposit: true, name: { en: 'Drink can (deposit)', sv: 'Burk (pant)' } },
    tincan:     { mat: 'metal',   unlock: 2, w: 2, dirty: true, name: { en: 'Tin can', sv: 'Konservburk' } },
    foil:       { mat: 'metal',   unlock: 2, w: 1, name: { en: 'Foil tray', sv: 'Aluminiumform' } },

    apple:      { mat: 'food',    unlock: 3, w: 3, name: { en: 'Apple core', sv: 'Äppelskrutt' } },
    banana:     { mat: 'food',    unlock: 3, w: 3, name: { en: 'Banana peel', sv: 'Bananskal' } },
    teabag:     { mat: 'food',    unlock: 3, w: 2, name: { en: 'Tea bag', sv: 'Tepåse' } },
    tshirt:     { mat: 'textile', unlock: 3, w: 2, name: { en: 'Worn-out T-shirt', sv: 'Utsliten t-shirt' } },

    fries:      { mat: 'paper',   unlock: 4, w: 2, greasy: true, name: { en: 'Greasy fries bag', sv: 'Flottig pommespåse' } },
    ketchup:    { mat: 'plastic', unlock: 5, w: 2, dirty: true, name: { en: 'Ketchup bottle', sv: 'Ketchupflaska' } },
    battery:    { mat: 'hazard',  unlock: 7, w: 3, name: { en: 'Battery', sv: 'Batteri' } },
    phone:      { mat: 'hazard',  unlock: 7, w: 2, name: { en: 'Old phone', sv: 'Gammal mobil' } },
    bulb:       { mat: 'hazard',  unlock: 7, w: 2, name: { en: 'LED bulb', sv: 'LED-lampa' } },
    toy:        { mat: 'rest',    unlock: 8, w: 3, parts: ['toybody', 'battery'], name: { en: 'Toy with battery', sv: 'Leksak med batteri' } },
    sock:       { mat: 'textile', unlock: 9, w: 2, name: { en: 'Odd sock', sv: 'Udda strumpa' } },
    jeans:      { mat: 'textile', unlock: 9, w: 2, name: { en: 'Torn jeans', sv: 'Trasiga jeans' } },

    // only made by taking something apart
    carton:     { mat: 'paper',   unlock: 99, w: 0, name: { en: 'Carton', sv: 'Paket' } },
    cap:        { mat: 'plastic', unlock: 99, w: 0, name: { en: 'Plastic cap', sv: 'Plastkork' } },
    jarglass:   { mat: 'glass',   unlock: 99, w: 0, clear: true, name: { en: 'Glass jar', sv: 'Glasburk' } },
    lid:        { mat: 'metal',   unlock: 99, w: 0, name: { en: 'Metal lid', sv: 'Metallock' } },
    toybody:    { mat: 'rest',    unlock: 99, w: 0, name: { en: 'Plastic toy', sv: 'Plastleksak' } }
  };

  /* ---------- city rules (one new per level, they stack) ---------- */
  var RULES = [
    { id: 'basic', level: 1,
      title: { en: 'Recycling starts', sv: 'Återvinningen startar' },
      text: { en: 'Paper and cardboard go in Paper, plastic packaging in Plastic. Everything else is Residual.',
              sv: 'Papper och kartong i Papper, plastförpackningar i Plast. Allt annat är Restavfall.' } },
    { id: 'glassMetal', level: 2,
      title: { en: 'Glass and metal bins', sv: 'Glas- och metallkärl' },
      text: { en: 'Glass and metal packaging get their own bins. A drinking glass is not packaging: Residual.',
              sv: 'Glas- och metallförpackningar får egna kärl. Ett dricksglas är inte en förpackning: Restavfall.' } },
    { id: 'food', level: 3,
      title: { en: 'Food waste is mandatory', sv: 'Matavfall är obligatoriskt' },
      text: { en: 'Food scraps go in Food waste to become biogas, not in Residual.',
              sv: 'Matrester ska i Matavfall och blir biogas, inte i Restavfall.' } },
    { id: 'grease', level: 4,
      title: { en: 'No greasy paper', sv: 'Inget flottigt papper' },
      text: { en: 'Greasy paper ruins a whole batch. Greasy pizza boxes and fries bags now go in Residual.',
              sv: 'Flottigt papper förstör en hel balk. Flottiga pizzakartonger och pommespåsar är nu Restavfall.' } },
    { id: 'rinse', level: 5,
      title: { en: 'Rinse first', sv: 'Skölj först' },
      text: { en: 'Dirty packaging must be rinsed before it goes in its bin. Press R or the tap button.',
              sv: 'Smutsiga förpackningar ska sköljas innan de sorteras. Tryck R eller kranknappen.' } },
    { id: 'deposit', level: 6,
      title: { en: 'Deposit return', sv: 'Pant' },
      text: { en: 'Bottles and cans with a deposit mark go in Deposit, and pay you a coin each.',
              sv: 'Flaskor och burkar med pantmärke ska i Pant, och ger ett mynt var.' } },
    { id: 'hazard', level: 7,
      title: { en: 'Hazardous waste', sv: 'Farligt avfall' },
      text: { en: 'Batteries, electronics and bulbs go in Hazardous. Never in Residual.',
              sv: 'Batterier, elektronik och lampor ska i Farligt avfall. Aldrig i Restavfall.' } },
    { id: 'dismantle', level: 8,
      title: { en: 'Take it apart', sv: 'Plocka isär' },
      text: { en: 'Things made of several materials must be taken apart first. Press X or the scissors button.',
              sv: 'Saker av flera material ska plockas isär först. Tryck X eller saxknappen.' } },
    { id: 'textile', level: 9,
      title: { en: 'Textile collection', sv: 'Textilinsamling' },
      text: { en: 'Worn-out clothes go in Textiles, even with holes. Textiles are no longer Residual.',
              sv: 'Utslitna kläder ska i Textil, även med hål. Textil är inte längre Restavfall.' } },
    { id: 'glassSplit', level: 10,
      title: { en: 'Clear or coloured', sv: 'Ofärgat eller färgat' },
      text: { en: 'Glass is split: clear glass in Clear glass, tinted glass in Coloured glass.',
              sv: 'Glaset delas upp: ofärgat i Ofärgat glas, färgat i Färgat glas.' } },
    { id: 'strict', level: 11,
      title: { en: 'Zero tolerance', sv: 'Nolltolerans' },
      text: { en: 'Inspectors are watching. Every mistake counts double.',
              sv: 'Inspektörerna tittar. Varje miss räknas dubbelt.' } }
  ];

  /* ---------- busy days (shifts 12-20, 25 Dec 2026) ----------
     No new rule: all eleven rules apply, and a lot of one kind of item comes along (more: the rule that touches it). */
  var DAYS = [
    { id: 'dishes', level: 12, more: 'rinse', title: { en: 'Dishwashing day', sv: 'Diskdagen' },
      text: { en: 'Everybody emptied the fridge. Lots of dirty packaging: rinse, rinse, rinse.', sv: 'Alla har rensat kylen. Massor av smutsiga förpackningar: skölj, skölj, skölj.' } },
    { id: 'concert', level: 13, more: 'deposit', title: { en: 'After the concert', sv: 'Efter konserten' },
      text: { en: 'The park is full of bottles and cans. Good for the deposit jar.', sv: 'Parken är full av flaskor och burkar. Bra för pantkassan.' } },
    { id: 'attic', level: 14, more: 'textile', title: { en: 'Attic clear-out', sv: 'Vindsröjning' },
      text: { en: 'Forty years of socks and jeans, and the odd surprise in between.', sv: 'Fyrtio år av strumpor och jeans, och en och annan överraskning.' } },
    { id: 'pizza', level: 15, more: 'grease', title: { en: 'Pizza Friday', sv: 'Pizzafredag' },
      text: { en: 'Greasy boxes everywhere. Clean paper still goes in Paper, so look twice.', sv: 'Flottiga kartonger överallt. Rent papper ska fortfarande i Papper, så titta en gång till.' } },
    { id: 'gadgets', level: 16, more: 'hazard', title: { en: 'New phone day', sv: 'Nya mobilens dag' },
      text: { en: 'Everybody bought a new one, so all the old ones land here.', sv: 'Alla har köpt nytt, så allt det gamla hamnar här.' } },
    { id: 'toys', level: 17, more: 'dismantle', title: { en: 'Toy recall', sv: 'Leksaksåterkallelse' },
      text: { en: 'Take it apart first. Then each part goes in its own bin.', sv: 'Plocka isär först. Sedan ska varje del i sitt eget kärl.' } },
    { id: 'market', level: 18, more: 'food', title: { en: 'Market day', sv: 'Torgdag' },
      text: { en: 'Peels, cores and tea bags, and a belt in a hurry.', sv: 'Skal, skrutt och tepåsar, och ett band som har bråttom.' } },
    { id: 'party', level: 19, more: 'glassSplit', title: { en: 'The morning after', sv: 'Dagen efter' },
      text: { en: 'Clear glass, coloured glass and a drinking glass or two. Mind the difference.', sv: 'Ofärgat glas, färgat glas och ett och annat dricksglas. Se upp med skillnaden.' } },
    { id: 'grand', level: 20, more: 'dismantle', title: { en: 'The grand inspection', sv: 'Den stora inspektionen' },
      text: { en: 'The longest and fastest shift of all, and the whole city council is watching.', sv: 'Det längsta och snabbaste skiftet av alla, och hela kommunstyrelsen tittar på.' } }
  ];

  /* ---------- levels ---------- */
  // speed: belt lengths per second. gap: seconds between new items. quota: items to sort. maxDirt: contamination limit.
  var LEVELS = [
    // 20 Dec (Kalle: "already level 5 gets very hard fast"): calmer from shift 5 on, extra slack on the
    // shifts that add a new action (5 rinse, 8 take apart), and every shift warms up (see warm()).
    { quota: 12, speed: 0.060, gap: 2.4, maxDirt: 6 },
    { quota: 14, speed: 0.062, gap: 2.3, maxDirt: 6 },
    { quota: 15, speed: 0.064, gap: 2.3, maxDirt: 6 },
    { quota: 16, speed: 0.066, gap: 2.2, maxDirt: 6 },
    { quota: 16, speed: 0.054, gap: 2.7, maxDirt: 8 },
    { quota: 18, speed: 0.060, gap: 2.4, maxDirt: 7 },
    { quota: 18, speed: 0.062, gap: 2.4, maxDirt: 7 },
    { quota: 18, speed: 0.056, gap: 2.6, maxDirt: 8 },
    { quota: 20, speed: 0.064, gap: 2.3, maxDirt: 7 },
    { quota: 20, speed: 0.066, gap: 2.2, maxDirt: 7 },
    { quota: 24, speed: 0.070, gap: 2.1, maxDirt: 8 },
    { quota: 24, speed: 0.070, gap: 2.1, maxDirt: 8 },
    { quota: 26, speed: 0.074, gap: 2.0, maxDirt: 8 },
    { quota: 28, speed: 0.076, gap: 1.95, maxDirt: 8 },
    { quota: 30, speed: 0.078, gap: 1.9, maxDirt: 8 },
    { quota: 30, speed: 0.080, gap: 1.85, maxDirt: 8 },
    { quota: 28, speed: 0.074, gap: 2.0, maxDirt: 8 },
    { quota: 34, speed: 0.084, gap: 1.75, maxDirt: 8 },
    { quota: 36, speed: 0.086, gap: 1.7, maxDirt: 8 },
    { quota: 40, speed: 0.088, gap: 1.7, maxDirt: 8 }
  ];
  var ENDLESS = LEVELS.length + 1; // level number of the endless shift

  function levelConf(n) {
    if (n >= ENDLESS) return { quota: Infinity, speed: 0.08, gap: 1.8, maxDirt: 8, endless: true };
    return LEVELS[n - 1];
  }

  function rulesFor(n) {
    var r = {};
    RULES.forEach(function (rule) { if (rule.level <= n) r[rule.id] = true; });
    return r;
  }
  // What is new on a shift: a city rule, or on the later shifts a busy day.
  function newRule(n) {
    if (n > RULES.length) return DAYS[n - RULES.length - 1] || null;
    for (var i = 0; i < RULES.length; i++) if (RULES[i].level === n) return RULES[i];
    return null;
  }

  function binsFor(rules) {
    return BIN_ORDER.filter(function (b) {
      if (b === 'glass') return rules.glassMetal && !rules.glassSplit;
      if (b === 'glassClear' || b === 'glassColor') return !!rules.glassSplit;
      if (b === 'metal') return !!rules.glassMetal;
      if (b === 'food') return !!rules.food;
      if (b === 'deposit') return !!rules.deposit;
      if (b === 'hazard') return !!rules.hazard;
      if (b === 'textile') return !!rules.textile;
      return true;
    });
  }

  function poolFor(n) {
    return Object.keys(ITEMS).filter(function (k) { return ITEMS[k].unlock <= n; });
  }

  // The bin an item belongs in under these rules (ignoring prep steps).
  function binFor(type, rules) {
    var it = ITEMS[type];
    switch (it.mat) {
      case 'paper': return (it.greasy && rules.grease) ? 'rest' : 'paper';
      case 'plastic': return (it.deposit && rules.deposit) ? 'deposit' : 'plastic';
      case 'glass':
        if (!rules.glassMetal || it.notPack) return 'rest';
        if (rules.glassSplit) return it.clear ? 'glassClear' : 'glassColor';
        return 'glass';
      case 'metal':
        if (!rules.glassMetal) return 'rest';
        return (it.deposit && rules.deposit) ? 'deposit' : 'metal';
      case 'food': return rules.food ? 'food' : 'rest';
      case 'textile': return rules.textile ? 'textile' : 'rest';
      case 'hazard': return rules.hazard ? 'hazard' : 'rest';
      default: return 'rest';
    }
  }

  // What still has to happen before the item can be sorted: 'dismantle', 'rinse' or null.
  function prepNeeded(item, rules) {
    var it = ITEMS[item.type];
    if (it.parts && rules.dismantle) return 'dismantle';
    if (it.dirty && rules.rinse && !item.rinsed && PACKAGING[binFor(item.type, rules)]) return 'rinse';
    return null;
  }

  // Judge one sort. reason explains a mistake so the game can teach the rule.
  function judge(item, bin, rules) {
    var it = ITEMS[item.type];
    var right = binFor(item.type, rules);
    var prep = prepNeeded(item, rules);
    if (prep) return { ok: false, reason: prep, right: right };
    if (bin === right) return { ok: true, right: right };
    var reason = 'wrongBin';
    if (it.greasy && rules.grease && bin === 'paper') reason = 'greasy';
    else if (it.notPack && rules.glassMetal && PACKAGING[bin]) reason = 'notPack';
    else if (it.deposit && rules.deposit && bin !== 'deposit') reason = 'deposit';
    else if (it.mat === 'hazard' && bin === 'rest') reason = 'hazardRest';
    else if (it.mat === 'textile' && rules.textile && bin === 'rest') reason = 'textile';
    else if (it.mat === 'food' && rules.food && bin === 'rest') reason = 'food';
    else if (rules.glassSplit && (bin === 'glassClear' || bin === 'glassColor') && it.mat === 'glass') reason = 'glassColour';
    return { ok: false, reason: reason, right: right };
  }

  /* ---------- a shift on the belt ---------- */
  var PART_GAP = 0.07; // belt distance between parts after taking something apart

  function createShift(n, seed) {
    var conf = levelConf(n), rules = rulesFor(n);
    var pool = poolFor(Math.min(n, ENDLESS)), weights = pool.map(function (k) { return ITEMS[k].w; });
    return {
      level: n, conf: conf, rules: rules, bins: binsFor(rules), pool: pool, weights: weights,
      rand: rng(seed == null ? (Date.now() & 0xffffffff) : seed),
      items: [], uid: 0, time: 0, spawnIn: 0.3,
      sorted: 0, correct: 0, wrong: 0, missed: 0, dirt: 0, score: 0, coins: 0,
      combo: 0, bestCombo: 0, over: false, won: false, events: []
    };
  }

  function pick(s) {
    // the new rule's items show up a bit more often on its own level, so the player meets it
    var total = 0, i, ws = s.weights.slice();
    var nr = newRule(s.level);
    for (i = 0; i < ws.length; i++) {
      var t = s.pool[i];
      if (nr && touchedBy(t, nr.more || nr.id)) ws[i] *= nr.more ? 3 : 2;
      total += ws[i];
    }
    var r = s.rand() * total;
    for (i = 0; i < ws.length; i++) { r -= ws[i]; if (r <= 0) return s.pool[i]; }
    return s.pool[s.pool.length - 1];
  }

  function touchedBy(type, ruleId) {
    var it = ITEMS[type];
    switch (ruleId) {
      case 'glassMetal': return it.mat === 'glass' || it.mat === 'metal';
      case 'food': return it.mat === 'food';
      case 'grease': return !!it.greasy;
      case 'rinse': return !!it.dirty;
      case 'deposit': return !!it.deposit;
      case 'hazard': return it.mat === 'hazard';
      case 'dismantle': return !!it.parts;
      case 'textile': return it.mat === 'textile';
      case 'glassSplit': return it.mat === 'glass';
      default: return false;
    }
  }

  // warm-up: a shift starts at 75% speed and reaches full speed halfway through the quota
  function warm(s) {
    if (s.conf.endless) return 1;
    return 0.75 + 0.25 * Math.min(1, (s.sorted + s.missed) / (s.conf.quota * 0.5));
  }
  function speedOf(s) {
    if (!s.conf.endless) return s.conf.speed * warm(s);
    return s.conf.speed * (1 + Math.min(1.2, s.sorted / 60));
  }
  function gapOf(s) {
    if (!s.conf.endless) return s.conf.gap / warm(s);
    return s.conf.gap / (1 + Math.min(1.2, s.sorted / 60));
  }

  function spawn(s, type, x) {
    var item = { uid: ++s.uid, type: type, x: x == null ? 0 : x, rinsed: false };
    s.items.push(item);
    return item;
  }

  function dirtFor(s) { return s.rules.strict ? 2 : 1; }

  function addDirt(s, n) {
    s.dirt += n;
    if (s.dirt >= s.conf.maxDirt) { s.over = true; s.won = false; s.events.push({ type: 'fail' }); }
  }

  function step(s, dt) {
    if (s.over) return;
    s.time += dt;
    var v = speedOf(s) * dt;
    for (var i = s.items.length - 1; i >= 0; i--) {
      var it = s.items[i];
      it.x += v;
      if (it.x >= 1) {
        s.items.splice(i, 1);
        s.missed++; s.combo = 0;
        s.events.push({ type: 'missed', item: it, right: binFor(it.type, s.rules) });
        addDirt(s, dirtFor(s));
        if (s.over) return;
      }
    }
    s.spawnIn -= dt;
    if (s.spawnIn <= 0 && s.sorted + s.missed + s.items.length < s.conf.quota) {
      // keep a little space so items don't stack on the belt
      var first = s.items.reduce(function (m, it) { return Math.min(m, it.x); }, 1);
      if (first > 0.06) { spawn(s, pick(s)); s.spawnIn = gapOf(s); }
    }
    checkDone(s);
  }

  function checkDone(s) {
    if (!s.over && s.sorted + s.missed >= s.conf.quota && s.items.length === 0) {
      s.over = true; s.won = true; s.events.push({ type: 'win' });
    }
  }

  function find(s, uid) {
    for (var i = 0; i < s.items.length; i++) if (s.items[i].uid === uid) return i;
    return -1;
  }

  // The item closest to the end of the belt: the one keyboard players act on.
  function front(s) {
    var best = null;
    s.items.forEach(function (it) { if (!best || it.x > best.x) best = it; });
    return best;
  }

  function multiplier(combo) { return 1 + Math.floor(combo / 5) * 0.5; }

  function sort(s, uid, bin) {
    if (s.over) return null;
    var i = find(s, uid);
    if (i < 0 || s.bins.indexOf(bin) < 0) return null;
    var item = s.items[i];
    var res = judge(item, bin, s.rules);
    s.items.splice(i, 1);
    s.sorted++;
    if (res.ok) {
      s.correct++; s.combo++; s.bestCombo = Math.max(s.bestCombo, s.combo);
      res.points = Math.round(10 * multiplier(s.combo));
      s.score += res.points;
      if (bin === 'deposit') { s.coins++; res.coin = true; }
    } else {
      s.wrong++; s.combo = 0; res.points = -5; s.score = Math.max(0, s.score - 5);
      addDirt(s, dirtFor(s));
    }
    res.item = item; res.bin = bin;
    s.events.push({ type: res.ok ? 'right' : 'wrong', res: res });
    checkDone(s);
    return res;
  }

  function rinse(s, uid) {
    var i = find(s, uid);
    if (s.over || i < 0) return null;
    var item = s.items[i], it = ITEMS[item.type];
    if (!it.dirty || item.rinsed) return { ok: false, reason: 'clean' };
    item.rinsed = true;
    return { ok: true };
  }

  // Taking apart swaps an item for its parts, but keeps the count of items the shift needs.
  function dismantle(s, uid) {
    var i = find(s, uid);
    if (s.over || i < 0) return null;
    var item = s.items[i], it = ITEMS[item.type];
    if (!it.parts) return { ok: false, reason: 'single' };
    s.items.splice(i, 1);
    var made = it.parts.map(function (p, k) { return spawn(s, p, Math.max(0, item.x - k * PART_GAP)); });
    // each part is sorted on its own, so the quota grows by the extra parts
    s.conf = Object.assign({}, s.conf, { quota: s.conf.quota + made.length - 1 });
    return { ok: true, parts: made };
  }

  function accuracy(s) { return s.sorted + s.missed ? s.correct / (s.sorted + s.missed) : 0; }
  function stars(s) {
    if (!s.won) return 0;
    var a = accuracy(s);
    return a >= 0.999 ? 3 : a >= 0.85 ? 2 : 1;
  }

  var api = {
    rng: rng, speedOf: speedOf, BINS: BINS, BIN_ORDER: BIN_ORDER, ITEMS: ITEMS, RULES: RULES, DAYS: DAYS, LEVELS: LEVELS, ENDLESS: ENDLESS,
    levelConf: levelConf, rulesFor: rulesFor, newRule: newRule, binsFor: binsFor, poolFor: poolFor,
    binFor: binFor, prepNeeded: prepNeeded, judge: judge, touchedBy: touchedBy,
    createShift: createShift, step: step, sort: sort, rinse: rinse, dismantle: dismantle,
    front: front, multiplier: multiplier, accuracy: accuracy, stars: stars, spawn: spawn
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.RS = api;
})(this);
