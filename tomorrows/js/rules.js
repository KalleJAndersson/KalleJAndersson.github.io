/* Many Tomorrows rules: plain data and pure functions, no DOM, so Node can test and sim them.
   EVERYTHING HERE IS MADE UP. The numbers are game balance, not forecasts. */
(function (root) {
  'use strict';

  var START_YEAR = 2027, DECADES = 8, WORLDS = 300;

  // The world parameters. good: +1 higher is better, -1 lower is better, 0 = neither (just different).
  var PARAMS = [
    { id: 'pop',       icon: '👥', name: 'People on Earth', good: 0,  start: 8.2 },
    { id: 'age',       icon: '🎂', name: 'Median age',       good: 0,  start: 31 },
    { id: 'bio',       icon: '🧬', name: 'Biohacking',       good: 0,  start: 5 },
    { id: 'purpose',   icon: '✨', name: 'Purpose in life',  good: 1,  start: 60 },
    { id: 'work',      icon: '🛠️', name: 'Meaningful work',  good: 1,  start: 70 },
    { id: 'poverty',   icon: '🥣', name: 'Living in poverty', good: -1, start: 9 },
    { id: 'faith',     icon: '🕊️', name: 'Religious',        good: 0,  start: 75 },
    { id: 'wildlife',  icon: '🦋', name: 'Wildlife',         good: 1,  start: 45 },
    { id: 'climate',   icon: '🌦️', name: 'Calm weather',     good: 1,  start: 55 },
    { id: 'learning',  icon: '🎓', name: 'Universities',     good: 1,  start: 50 },
    { id: 'utilities', icon: '💡', name: 'Power & water',    good: 1,  start: 75 },
    { id: 'borders',   icon: '🛂', name: 'Open borders',     good: 0,  start: 50 },
    { id: 'space',     icon: '🪐', name: 'Living in space',  good: 0,  start: 0 }
  ];
  var PARAM = {}; PARAMS.forEach(function (p) { PARAM[p.id] = p; });

  // Drift per decade when nothing special is decided.
  var BASE_DRIFT = { age: 1.0, bio: 3, purpose: -1, work: -4, poverty: 0, faith: -2, wildlife: -2, climate: -3, learning: 1, utilities: 1, borders: 1.5, space: 3 };
  var BASE_RISK = { rogue: 0.02, war: 0.04, plague: 0.04, boom: 0.10 };

  // Today's decisions about superintelligence (SI). fx = extra drift per decade, risk = extra chance per decade.
  var DECISIONS = [
    { id: 'pace', icon: '⏱️', q: 'How fast do we build SI?', info: 'Superintelligence: AI smarter than people at almost everything.', options: [
      { id: 'slow',   icon: '🐢', label: 'Slow and tested', fx: { bio: -2, work: 2, learning: 1, space: -1 }, risk: { rogue: -0.015, boom: -0.04 } },
      { id: 'steady', icon: '🚶', label: 'Steady',          fx: {}, risk: {} },
      { id: 'race',   icon: '🚀', label: 'Race ahead',      fx: { bio: 4, work: -5, learning: 3, space: 3, utilities: 2, poverty: 1 }, risk: { rogue: 0.06, boom: 0.08, war: 0.02 } }
    ] },
    { id: 'control', icon: '🎛️', q: 'Who is in charge of SI?', info: 'Rules decide who gets the power, and who checks it.', options: [
      { id: 'treaty',    icon: '🌍', label: 'A world treaty',  fx: { borders: 5, poverty: -1 }, risk: { war: -0.025, rogue: -0.01 } },
      { id: 'nations',   icon: '🏛️', label: 'Each country',    fx: { borders: -6 }, risk: { war: 0.04 } },
      { id: 'companies', icon: '🏢', label: 'A few companies', fx: { poverty: 2, work: -1, borders: 2 }, risk: { rogue: 0.03, boom: 0.03 } }
    ] },
    { id: 'jobs', icon: '🤖', q: 'Robots do the jobs. Then what?', info: 'When machines can do most work, how do people live?', options: [
      { id: 'ubi',     icon: '💰', label: 'Money for everyone', fx: { poverty: -4, purpose: -3, work: -2 }, risk: {} },
      { id: 'retrain', icon: '🎓', label: 'Teach new skills',   fx: { learning: 4, work: 3, purpose: 2, poverty: -1 }, risk: {} },
      { id: 'market',  icon: '🤷', label: 'Let it sort itself', fx: { poverty: 4, purpose: -2, work: -1 }, risk: { war: 0.02 } }
    ] },
    { id: 'planet', icon: '🌍', q: 'What should SI fix first?', info: 'SI can only do so much at once in the first years.', options: [
      { id: 'nature', icon: '🌳', label: 'Heal nature',   fx: { wildlife: 6, climate: 5, utilities: -1 }, risk: {} },
      { id: 'energy', icon: '⚡', label: 'Cheap energy',  fx: { utilities: 5, climate: 2, wildlife: -1, poverty: -1 }, risk: {} },
      { id: 'cities', icon: '🏙️', label: 'Bigger cities', fx: { utilities: 3, wildlife: -3, work: 2, climate: -1 }, risk: {} }
    ] },
    { id: 'humans', icon: '🧬', q: 'Can people upgrade their bodies?', info: 'Gene edits, brain chips, longer lives.', options: [
      { id: 'free',    icon: '🦾', label: 'Yes, anything goes', fx: { bio: 6, age: 2.5, purpose: -1, poverty: 1 }, risk: { plague: 0.02 } },
      { id: 'medical', icon: '🩺', label: 'Only to heal',       fx: { bio: 3, age: 1.2 }, risk: {} },
      { id: 'ban',     icon: '🚫', label: 'No, ban it',         fx: { bio: -4, age: -0.5 }, risk: {} }
    ] },
    { id: 'home', icon: '🏠', q: 'Where should people live?', info: 'A second home could keep humanity safe if Earth has a bad day.', options: [
      { id: 'space',  icon: '🚀', label: 'Homes in space', fx: { space: 7, utilities: -1, learning: 1 }, risk: {} },
      { id: 'smart',  icon: '🌆', label: 'Smart Earth',    fx: { utilities: 3, climate: 1, space: 1 }, risk: {} },
      { id: 'stay',   icon: '🏡', label: 'Like today',     fx: { wildlife: 1, space: -2 }, risk: {} }
    ] },
    { id: 'meaning', icon: '🧭', q: 'Where do people find meaning?', info: 'If SI can do everything, what makes life feel worth it?', options: [
      { id: 'faith', icon: '🕊️', label: 'Faith and tradition', fx: { faith: 5, purpose: 3, learning: -1 }, risk: {} },
      { id: 'arts',  icon: '🎨', label: 'Art and community',   fx: { purpose: 5, learning: 1, faith: -1 }, risk: {} },
      { id: 'si',    icon: '🤖', label: 'Let SI guide us',     fx: { purpose: -3, faith: -4, learning: 2 }, risk: { rogue: 0.01 } }
    ] }
  ];

  // Outcomes of one simulated world.
  var OUTCOMES = [
    { id: 'thrive', icon: '🌟', name: 'Thriving',         color: '#3fb67a', sq: '🟩' },
    { id: 'muddle', icon: '😐', name: 'Getting by',       color: '#e8c14a', sq: '🟨' },
    { id: 'ruin',   icon: '🏚️', name: 'Collapse',         color: '#e0703a', sq: '🟧' },
    { id: 'gone',   icon: '💀', name: 'Humans gone',      color: '#3a3346', sq: '⬛' }
  ];

  // Future postcards to collect. First match wins (checked in this order).
  var POSTCARDS = [
    { id: 'silence',  icon: '💀', name: 'The Quiet Earth',      text: 'Nobody is left. The birds have the planet.',            test: function (m, o) { return o.gone >= 0.18; } },
    { id: 'ruins',    icon: '🏚️', name: 'Life in the Ruins',    text: 'Small groups rebuild among broken cities.',             test: function (m, o) { return o.ruin + o.gone >= 0.25; } },
    { id: 'stars',    icon: '🚀', name: 'Star Settlers',        text: 'Millions live on Mars and in orbit. Earth is the old home.', test: function (m) { return m.space >= 75; } },
    { id: 'cyborg',   icon: '🦾', name: 'Cyborg Century',       text: 'Chips, new genes and 150-year lives are normal.',       test: function (m) { return m.bio >= 75; } },
    { id: 'garden',   icon: '🌳', name: 'Garden Earth',         text: 'Forests are back and the weather is calm again.',       test: function (m) { return m.wildlife >= 65 && m.climate >= 60; } },
    { id: 'gray',     icon: '🏜️', name: 'The Hot Gray',         text: 'Storms and heat every year. People live indoors.',      test: function (m) { return m.climate < 32; } },
    { id: 'walls',    icon: '🧱', name: 'Walled Worlds',        text: 'Every country for itself, behind tall walls.',         test: function (m) { return m.borders < 25; } },
    { id: 'elders',   icon: '👵', name: 'The Wise Old World',   text: 'Few babies, long lives, a calm and careful world.',     test: function (m) { return m.age >= 48; } },
    { id: 'lonely',   icon: '🛋️', name: 'Lonely Plenty',        text: 'Nobody is poor, but many wonder what they are for.',    test: function (m) { return m.poverty < 6 && m.purpose < 45; } },
    { id: 'renaiss',  icon: '🎨', name: 'Purpose Renaissance',  text: 'Art, craft and care fill the days. Life feels rich.',   test: function (m) { return m.purpose >= 72; } },
    { id: 'faith',    icon: '🕊️', name: 'Age of Faith',         text: 'Old traditions give comfort in a strange new world.',   test: function (m) { return m.faith >= 78; } },
    { id: 'open',     icon: '🌐', name: 'One Open Planet',      text: 'Borders are lines on old maps. Anyone can move.',       test: function (m) { return m.borders >= 78; } },
    { id: 'campus',   icon: '🎓', name: 'The Great Campus',     text: 'Everyone studies something, for fun, all their life.',  test: function (m) { return m.learning >= 85; } },
    { id: 'middle',   icon: '⚖️', name: 'The Middle Path',      text: 'Some things better, some worse. Humans muddle on.',      test: function () { return true; } }
  ];

  // Items for the shelter. Starting items, then one per postcard, then one per badge.
  var ITEMS = {
    bed: { icon: '🛏️', name: 'Bed' }, lamp: { icon: '💡', name: 'Lamp' }, plant: { icon: '🪴', name: 'Plant' },
    silence: { icon: '🕯️', name: 'Memorial candle' }, ruins: { icon: '🧰', name: 'Toolbox' }, stars: { icon: '🔭', name: 'Telescope' },
    cyborg: { icon: '🤖', name: 'Robot pal' }, garden: { icon: '🌻', name: 'Sunflower' }, gray: { icon: '🌀', name: 'Big fan' },
    walls: { icon: '🗺️', name: 'Old map' }, elders: { icon: '🪑', name: 'Rocking chair' }, lonely: { icon: '🛋️', name: 'Sofa' },
    renaiss: { icon: '🖼️', name: 'Painting' }, faith: { icon: '📿', name: 'Prayer beads' }, open: { icon: '🧳', name: 'Suitcase' },
    campus: { icon: '📚', name: 'Bookshelf' }, middle: { icon: '⚖️', name: 'Old scales' },
    b_first: { icon: '🌱', name: 'Seedling' }, b_many: { icon: '🪞', name: 'Mirror' }, b_bright: { icon: '🌈', name: 'Rainbow poster' },
    b_safe: { icon: '🛡️', name: 'Shield' }, b_wild: { icon: '🐈', name: 'Cat' }, b_star: { icon: '🛰️', name: 'Satellite model' },
    b_collect: { icon: '🗃️', name: 'Postcard box' }, b_week: { icon: '🔥', name: 'Fireplace' }, b_home: { icon: '🧸', name: 'Teddy bear' }
  };
  var START_ITEMS = ['bed', 'lamp', 'plant'];

  var BADGES = [
    { id: 'b_first',   icon: '🌱', name: 'First Future',   text: 'Finish your first future.' },
    { id: 'b_many',    icon: '🔀', name: 'Many Worlds',    text: 'Compare three timelines side by side.' },
    { id: 'b_bright',  icon: '🌈', name: 'Bright Future',  text: 'Humans thrive in 60% of the worlds.' },
    { id: 'b_safe',    icon: '🛡️', name: 'Safe Hands',     text: 'Humans survive in 99% of the worlds.' },
    { id: 'b_wild',    icon: '🦋', name: 'Wild Again',     text: 'Wildlife reaches 70.' },
    { id: 'b_star',    icon: '🪐', name: 'Starfolk',       text: 'Living in space reaches 70.' },
    { id: 'b_collect', icon: '🖼️', name: 'Collector',      text: 'Collect 6 future postcards.' },
    { id: 'b_week',    icon: '🔥', name: 'Week of Futures', text: 'A 7 day streak.' },
    { id: 'b_home',    icon: '🏠', name: 'Homemaker',      text: 'Fill every spot in your shelter.' }
  ];

  var SHELTERS = [
    { id: 'bunker', icon: '🕳️', name: 'Bunker' },
    { id: 'dome',   icon: '🫧', name: 'Glass dome' },
    { id: 'tree',   icon: '🌳', name: 'Tree house' },
    { id: 'pod',    icon: '🛸', name: 'Orbit pod' }
  ];
  var COLORS = ['#f2c6a0', '#b9d8f0', '#c8e6b8', '#e3c4ec', '#f4e3a1', '#4a5068'];
  var EMBLEMS = ['🦊', '🐢', '🦉', '🐋', '🌵', '⭐', '🍄', '🐝'];
  var SLOTS = 12;

  // Daily worlds: everyone gets the same start and goal on the same day.
  var STARTS = [
    { id: 'hot',     icon: '🔥', name: 'Hot start',      text: 'A heatwave decade is already here.', mods: { climate: -12 } },
    { id: 'old',     icon: '👴', name: 'Graying start',  text: 'Fewer babies, older people.',       mods: { age: 6 } },
    { id: 'divided', icon: '🧱', name: 'Divided start',  text: 'Countries do not trust each other.', mods: { borders: -20 }, risk: { war: 0.02 } },
    { id: 'poor',    icon: '🥣', name: 'Hard times',     text: 'A world recession hits.',          mods: { poverty: 12, work: -8 } },
    { id: 'tech',    icon: '⚡', name: 'Tech surprise',  text: 'SI arrives earlier than expected.', mods: { bio: 10 }, risk: { rogue: 0.02 } },
    { id: 'wild',    icon: '🐺', name: 'Wild start',     text: 'Rewilding has already begun.',      mods: { wildlife: 15 } },
    { id: 'crowded', icon: '👥', name: 'Crowded start',  text: 'A baby boom fills the cities.',     mods: { pop: 1.5, age: -3 } },
    { id: 'calm',    icon: '🕊️', name: 'Calm start',     text: 'Peace talks are going well.',       mods: { borders: 10 }, risk: { war: -0.02 } }
  ];
  var GOALS = [
    { p: 'wildlife', min: 50 }, { p: 'climate', min: 45 }, { p: 'purpose', min: 60 }, { p: 'work', min: 55 },
    { p: 'learning', min: 65 }, { p: 'utilities', min: 80 }, { p: 'poverty', max: 8 }, { p: 'space', min: 40 }
  ];

  // ---------- random ----------
  function seedOf(text) {
    var h = 2166136261;
    for (var i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function makeRng(seed) {
    var a = seed >>> 0;
    return function () {
      var t = (a = (a + 0x6D2B79F5) >>> 0);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function gauss(r) { return (r() + r() + r() - 1.5) * 1.41; } // close enough to a normal curve

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  // choices: { pace: 'race', control: 'treaty', ... }. Missing ones count as the middle option.
  function policy(choices, start) {
    var fx = {}, risk = {}, k;
    for (k in BASE_DRIFT) fx[k] = BASE_DRIFT[k];
    for (k in BASE_RISK) risk[k] = BASE_RISK[k];
    DECISIONS.forEach(function (d) {
      var o = optionOf(d, choices && choices[d.id]);
      for (var a in o.fx) fx[a] = (fx[a] || 0) + o.fx[a];
      for (var b in o.risk) risk[b] = (risk[b] || 0) + o.risk[b];
    });
    if (start && start.risk) for (k in start.risk) risk[k] += start.risk[k];
    for (k in risk) risk[k] = Math.max(0, risk[k]);
    return { fx: fx, risk: risk };
  }
  function optionOf(d, id) {
    for (var i = 0; i < d.options.length; i++) if (d.options[i].id === id) return d.options[i];
    return d.options[1];
  }

  function startWorld(start) {
    var w = {};
    PARAMS.forEach(function (p) { w[p.id] = p.start; });
    if (start) for (var k in start.mods) w[k] += start.mods[k];
    return w;
  }

  function quality(w) {
    return (w.purpose + w.work + (100 - w.poverty) + w.wildlife + w.climate + w.learning + w.utilities) / 7;
  }

  // Pushes get weaker near the ends of a 0..100 scale, so nothing maxes out too easily.
  function soft(id, v, delta) {
    if (id === 'age' || id === 'pop') return delta;
    if (delta > 0) return delta * clamp((100 - v) / 45, 0, 1);
    return delta * clamp(v / 45, 0, 1);
  }

  var BOOMS = [
    { icon: '⚛️', text: 'SI cracks fusion power. Energy gets cheap.', fx: { utilities: 15, climate: 5 } },
    { icon: '💊', text: 'SI finds cures for many old diseases.', fx: { bio: 8, age: 2, purpose: 3 } },
    { icon: '🍞', text: 'Robot farms end most hunger.', fx: { poverty: -8, utilities: 4 } },
    { icon: '🐋', text: 'A huge rewilding project brings animals back.', fx: { wildlife: 12, climate: 3 } },
    { icon: '🏫', text: 'Free SI tutors for every child on Earth.', fx: { learning: 8, purpose: 3 } }
  ];

  // Simulate one world. Returns the final values, its outcome and a short story.
  function simWorld(pol, start, r) {
    var w = startWorld(start), story = [], gone = false, offworld = false;
    for (var d = 0; d < DECADES; d++) {
      var year = START_YEAR + 3 + d * 10;
      // drift + noise
      for (var k in pol.fx) w[k] += soft(k, w[k], pol.fx[k]) + gauss(r) * (k === 'age' ? 0.6 : 2.2);
      // how parameters push on each other
      w.purpose += (w.work - 60) * 0.03 - (w.poverty - 10) * 0.04;
      w.wildlife += (w.climate - 50) * 0.05;
      w.poverty += (60 - w.utilities) * 0.04 + (50 - w.work) * 0.03;
      var growth = 0.06 - (w.age - 31) * 0.006 + (w.climate - 50) * 0.001 - w.poverty * 0.0006 + w.bio * 0.0003;
      w.pop *= 1 + growth + gauss(r) * 0.01;
      

      // events
      var rk = pol.risk;
      if (r() < rk.rogue) {
        if (r() < 0.22) {
          if (w.space >= 55 && r() < 0.7) { offworld = true; w.pop = 0.01; story.push([year, '🛸', 'An SI goes rogue. Only people living in space make it.']); }
          else { gone = true; story.push([year, '💀', 'An SI goes rogue and nobody can stop it.']); break; }
        } else {
          w.pop *= 0.65; w.utilities -= 25; w.work -= 15; w.purpose -= 10;
          story.push([year, '🤖', 'An SI goes rogue. Power grids fail before it is shut down.']);
        }
      }
      if (r() < rk.war + (w.borders < 30 ? 0.03 : 0) + (w.poverty > 30 ? 0.03 : 0)) {
        if (r() < 0.06) { w.pop *= 0.3; w.climate -= 30; w.wildlife -= 20; story.push([year, '☢️', 'A nuclear war. A long winter follows.']); }
        else { w.pop *= 0.88; w.poverty += 10; w.borders -= 10; w.wildlife -= 5; story.push([year, '⚔️', 'A big war breaks out over SI chips.']); }
      }
      if (r() < rk.plague) {
        var hit = w.bio > 60 ? 0.97 : 0.92;
        w.pop *= hit; w.age += 1; w.borders -= 5;
        story.push([year, '🦠', hit > 0.95 ? 'A new virus spreads, but biohacked immune systems slow it.' : 'A new virus spreads around the world.']);
      }
      var storm = w.climate < 35 ? 0.3 : w.climate < 50 ? 0.12 : 0.02;
      if (r() < storm) { w.pop *= 0.96; w.poverty += 5; w.wildlife -= 8; w.borders -= 5; story.push([year, '🌪️', 'Mega storms and floods hit the coasts.']); }
      if (r() < rk.boom + w.learning * 0.001) {
        var b = BOOMS[Math.floor(r() * BOOMS.length)];
        for (var f in b.fx) w[f] += b.fx[f];
        story.push([year, b.icon, b.text]);
      }
      PARAMS.forEach(function (p) { if (p.id !== 'pop') w[p.id] = clamp(w[p.id], p.id === 'age' ? 18 : 0, p.id === 'age' ? 70 : 100); });
      w.pop = clamp(w.pop, 0, 16);
    }
    if (gone) w.pop = 0;
    var q = quality(w), outcome;
    if (gone) outcome = 'gone';
    else if (w.pop < 2 || q < 32) outcome = 'ruin';
    else if (q >= 62) outcome = 'thrive';
    else outcome = 'muddle';
    if (!story.length) story.push([START_YEAR + 40, '🌤️', 'A quiet century. No big disasters, no miracles.']);
    return { w: w, outcome: outcome, story: story, offworld: offworld };
  }

  // Run many worlds for one set of choices. Same seed + same choices = same result.
  function simulate(choices, opts) {
    opts = opts || {};
    var n = opts.worlds || WORLDS, start = opts.start || null;
    var r = makeRng(opts.seed === undefined ? 1 : opts.seed);
    var pol = policy(choices, start), sums = {}, counts = { thrive: 0, muddle: 0, ruin: 0, gone: 0 }, alive = 0, sample = {};
    PARAMS.forEach(function (p) { sums[p.id] = 0; });
    for (var i = 0; i < n; i++) {
      var res = simWorld(pol, start, r);
      counts[res.outcome]++;
      if (!sample[res.outcome]) sample[res.outcome] = res;
      if (res.outcome === 'gone') continue;
      alive++;
      PARAMS.forEach(function (p) { sums[p.id] += res.w[p.id]; });
    }
    var mean = {};
    PARAMS.forEach(function (p) { mean[p.id] = alive ? sums[p.id] / alive : 0; });
    var odds = {};
    for (var c in counts) odds[c] = counts[c] / n;
    var top = OUTCOMES.slice().sort(function (a, b) { return counts[b.id] - counts[a.id]; })[0].id;
    return { mean: mean, odds: odds, worlds: n, top: top, story: sample[top].story, postcard: postcardFor(mean, odds) };
  }

  function postcardFor(mean, odds) {
    for (var i = 0; i < POSTCARDS.length; i++) if (POSTCARDS[i].test(mean, odds)) return POSTCARDS[i].id;
    return 'middle';
  }

  // ---------- dates and daily ----------
  function dateKey(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  // '2026-12-25' -> '25 Dec'
  function dateLabel(key) { var p = key.split('-'); return +p[2] + ' ' + 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[p[1] - 1]; }
  function dayIndex(key) { var p = key.split('-'); return Math.round(Date.UTC(+p[0], p[1] - 1, +p[2]) / 864e5); }
  function daily(key) {
    var r = makeRng(seedOf('tomorrows-' + key));
    var start = STARTS[Math.floor(r() * STARTS.length)];
    var goal = GOALS[Math.floor(r() * GOALS.length)];
    var thrive = [35, 40, 45, 50][Math.floor(r() * 4)];
    return { key: key, date: dateLabel(key), start: start, goal: goal, thrive: thrive, seed: seedOf('world-' + key) };
  }
  function goalMet(day, result) {
    var g = day.goal, v = result.mean[g.p];
    var paramOk = g.min !== undefined ? v >= g.min : v <= g.max;
    return { thrive: result.odds.thrive * 100 >= day.thrive, param: paramOk, all: result.odds.thrive * 100 >= day.thrive && paramOk };
  }

  // Streak with a grace day: miss one day and the streak survives, once per 7 days.
  function newStreak() { return { n: 0, best: 0, last: '', grace: 1, used: '' }; }
  function markDay(st, key) {
    if (st.last === key) return st;
    var gap = st.last ? dayIndex(key) - dayIndex(st.last) : 99;
    if (gap === 1) st.n++;
    else if (gap === 2 && st.grace > 0) { st.grace--; st.used = key; st.n++; }
    else st.n = 1;
    if (st.n % 7 === 0) st.grace = 1;
    st.best = Math.max(st.best, st.n);
    st.last = key;
    return st;
  }
  function streakAlive(st, key) {
    if (!st.last) return false;
    var gap = dayIndex(key) - dayIndex(st.last);
    return gap <= 1 || (gap === 2 && st.grace > 0);
  }

  // ---------- save ----------
  function newSave() {
    return {
      v: 1, agreed: false, shelter: null, items: START_ITEMS.slice(), postcards: {}, badges: {},
      streak: newStreak(), dailyDone: {}, timelines: [], runs: 0, sound: true
    };
  }
  function newShelter(type, color, emblem, code) {
    var slots = []; for (var i = 0; i < SLOTS; i++) slots.push(null);
    return { type: type, color: color, emblem: emblem, code: code, slots: slots };
  }
  function place(s, slot, item) {
    if (!s.shelter || slot < 0 || slot >= SLOTS) return false;
    if (item && s.items.indexOf(item) < 0) return false;
    if (item) { var at = s.shelter.slots.indexOf(item); if (at >= 0) s.shelter.slots[at] = null; }
    s.shelter.slots[slot] = item || null;
    return true;
  }

  // After a finished future: collect postcard, unlock items, check badges. Returns what is new.
  function record(s, result, extra) {
    extra = extra || {};
    var fresh = { postcard: null, badges: [], items: [] };
    s.runs++;
    if (!s.postcards[result.postcard]) { s.postcards[result.postcard] = 1; fresh.postcard = result.postcard; unlock(s, result.postcard, fresh); }
    else s.postcards[result.postcard]++;
    var m = result.mean, o = result.odds;
    give(s, 'b_first', true, fresh);
    give(s, 'b_bright', o.thrive >= 0.6, fresh);
    give(s, 'b_safe', o.gone <= 0.01, fresh);
    give(s, 'b_wild', m.wildlife >= 70, fresh);
    give(s, 'b_star', m.space >= 70, fresh);
    give(s, 'b_collect', Object.keys(s.postcards).length >= 6, fresh);
    give(s, 'b_week', s.streak.n >= 7, fresh);
    give(s, 'b_many', !!extra.compared3, fresh);
    return fresh;
  }
  function checkHome(s) {
    var fresh = { postcard: null, badges: [], items: [] };
    give(s, 'b_home', !!s.shelter && s.shelter.slots.every(function (x) { return !!x; }), fresh);
    return fresh;
  }
  function give(s, id, ok, fresh) {
    if (!ok || s.badges[id]) return;
    s.badges[id] = true; fresh.badges.push(id); unlock(s, id, fresh);
  }
  function unlock(s, id, fresh) {
    if (ITEMS[id] && s.items.indexOf(id) < 0) { s.items.push(id); fresh.items.push(id); }
  }

  // ---------- share ----------
  function bar(odds) {
    var cells = [], left = 10;
    OUTCOMES.forEach(function (o, i) {
      var k = i === OUTCOMES.length - 1 ? left : Math.round(odds[o.id] * 10);
      k = Math.min(k, left); left -= k;
      for (var j = 0; j < k; j++) cells.push(o.sq);
    });
    return cells.join('');
  }
  function shareText(result, day, streakN, url) {
    var pc = POSTCARDS.filter(function (p) { return p.id === result.postcard; })[0];
    var head = day ? 'Many Tomorrows ' + day.date + (streakN ? ' 🔥' + streakN : '') : 'Many Tomorrows';
    return head + '\n' + bar(result.odds) + ' ' + Math.round(result.odds.thrive * 100) + '% thrive\n' +
      pc.icon + ' ' + pc.name + '\n(made-up game, not a forecast)\n' + (url || '');
  }

  // ---------- display ----------
  function fmt(id, v) {
    if (id === 'pop') return v < 0.1 ? Math.round(v * 1000) + ' M' : v.toFixed(1) + ' bn';
    if (id === 'age') return Math.round(v) + ' yrs';
    if (id === 'space') { var n = v <= 0 ? 0 : Math.round(Math.pow(10, v / 12.5)); return n < 1000 ? n + ' ppl' : n < 1e6 ? Math.round(n / 1000) + 'k ppl' : Math.round(n / 1e6) + 'M ppl'; }
    if (id === 'poverty' || id === 'faith') return Math.round(v) + '%';
    return Math.round(v) + '';
  }
  // 0..4 mood for a parameter value (4 best), or -1 for neutral ones.
  function mood(id, v) {
    var p = PARAM[id]; if (!p.good) return -1;
    var x = p.good > 0 ? v : 100 - v * 2.5;
    return x >= 75 ? 4 : x >= 60 ? 3 : x >= 45 ? 2 : x >= 30 ? 1 : 0;
  }

  var TT = {
    START_YEAR: START_YEAR, DECADES: DECADES, WORLDS: WORLDS, PARAMS: PARAMS, PARAM: PARAM, DECISIONS: DECISIONS,
    OUTCOMES: OUTCOMES, POSTCARDS: POSTCARDS, ITEMS: ITEMS, START_ITEMS: START_ITEMS, BADGES: BADGES, SHELTERS: SHELTERS,
    COLORS: COLORS, EMBLEMS: EMBLEMS, SLOTS: SLOTS, STARTS: STARTS, GOALS: GOALS,
    seedOf: seedOf, makeRng: makeRng, policy: policy, quality: quality, simulate: simulate, postcardFor: postcardFor,
    dateKey: dateKey, dayIndex: dayIndex, daily: daily, goalMet: goalMet, newStreak: newStreak, markDay: markDay, streakAlive: streakAlive,
    newSave: newSave, newShelter: newShelter, place: place, record: record, checkHome: checkHome, bar: bar, shareText: shareText,
    fmt: fmt, mood: mood
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = TT;
  else root.TT = TT;
})(this);
