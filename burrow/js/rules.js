/* Burrow: game rules. No DOM, so Node tests and tools/sim.js can run them.
 * A run has three phases:
 *   prep  - 12 weeks, 3 action points a week: dig, build rooms, buy, recruit, train, drill, scout, work
 *   day   - 6 days of the disaster, one event a day plus social moments
 *   after - 16 seasons: give everyone a job, then events and social moments; later you go up top and rebuild
 * Every choice goes through choose(), which reads st.queue[0].
 */
(function (root) {
  'use strict';
  var D = (typeof module !== 'undefined' && module.exports) ? require('./data.js') : root.BWDATA;

  var COLS = 4, ROWS = 5, PREP_WEEKS = 12, DAYS = 6, SEASONS = 16, AP = 3, INCOME = 120;
  var MAX_SKILL = 2, LEARN_AT = 4;
  var CASH = 10; // prices are shown ×10 so they look like real money
  function cash(v) { return '$' + Math.round(v * CASH).toLocaleString('en-US'); }
  var SEASON_NAMES = ['Spring', 'Summer', 'Autumn', 'Winter'];

  // ---------- random ----------
  function rand(st) {
    var t = (st.rs = (st.rs + 0x6D2B79F5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function ri(st, n) { return Math.floor(rand(st) * n); }
  function pick(st, arr) { return arr[ri(st, arr.length)]; }
  function shuffle(st, arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = ri(st, i + 1), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function hash(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0) || 1;
  }

  // ---------- lookups ----------
  function site(st) { for (var i = 0; i < D.SITES.length; i++) if (D.SITES[i].id === st.site) return D.SITES[i]; return D.SITES[0]; }
  function disaster(st, id) {
    id = id || st.disaster;
    for (var i = 0; i < D.DISASTERS.length; i++) if (D.DISASTERS[i].id === id) return D.DISASTERS[i];
    return null;
  }
  function member(st, id) { for (var i = 0; i < st.crew.length; i++) if (st.crew[i].id === id) return st.crew[i]; return null; }
  function you(st) { return st.crew[0]; }
  function others(st) { return st.crew.slice(1); }

  // ---------- bunker ----------
  function cellOpen(st, i) { return st.cells[i].open; }
  function neighboursOf(i) {
    var r = Math.floor(i / COLS), c = i % COLS, out = [];
    if (r > 0) out.push(i - COLS);
    if (r < ROWS - 1) out.push(i + COLS);
    if (c > 0) out.push(i - 1);
    if (c < COLS - 1) out.push(i + 1);
    return out;
  }
  function canDig(st, i) {
    if (st.phase !== 'prep' || st.cells[i].open) return false;
    return neighboursOf(i).some(function (j) { return st.cells[j].open; });
  }
  function count(st, room, all) {
    var n = 0;
    st.cells.forEach(function (c) { if (c.room === room && (all || !c.broken)) n++; });
    return n;
  }
  function has(st, room) { return count(st, room) > 0; }
  function built(st, room) { return count(st, room, true) > 0; }
  function foodCap(st) { return 8 + 14 * count(st, 'pantry'); }
  function waterCap(st) { return 8 + 14 * count(st, 'tank'); }
  function beds(st) { return 3 + 3 * count(st, 'bunks'); }
  function powerOk(st) { return (has(st, 'gen') && st.fuel >= 1) || !!st.built.windmill; }
  function surfaceOpen(st) { return st.phase === 'after' && st.season >= disaster(st).surface; }
  function canGrowUp(st) { return st.phase === 'after' && st.season >= disaster(st).growUpFrom; }

  // ---------- people ----------
  function makePerson(st, o) {
    o = o || {};
    var age = o.age || 'adult';
    var used = st.crew.map(function (m) { return m.name; });
    var name = o.name;
    while (!name || used.indexOf(name) >= 0) name = pick(st, D.NAMES);
    var skill = o.skill !== undefined ? o.skill : (age === 'kid' ? null : (rand(st) < (age === 'teen' ? 0.4 : 0.85) ? pick(st, Object.keys(D.SKILLS)) : null));
    return {
      id: st.nextId++, name: name,
      face: o.face || pick(st, D.FACES[age === 'teen' ? 'adult' : age] || D.FACES.adult),
      age: age, skill: skill, lvl: skill ? (o.lvl || 1) : 0,
      trait: o.trait || pick(st, Object.keys(D.TRAITS)),
      fam: !!o.fam, health: 100, mood: o.mood || 70, job: 'rest', jobRun: 0, learn: 0, gift: o.gift || null
    };
  }
  function relKey(a, b) { return a < b ? a + '_' + b : b + '_' + a; }
  function rel(st, a, b) { return st.rel[relKey(a, b)] || 0; }
  function addRel(st, a, b, d) { if (a === b) return; var k = relKey(a, b); st.rel[k] = clamp(Math.round((st.rel[k] || 0) + d), -100, 100); }
  function compat(p, q) {
    if (p.trait === q.trait) return D.SAME[p.trait] !== undefined ? D.SAME[p.trait] : 1;
    for (var i = 0; i < D.CLASH.length; i++) {
      var c = D.CLASH[i];
      if ((c[0] === p.trait && c[1] === q.trait) || (c[1] === p.trait && c[0] === q.trait)) return c[2];
    }
    if (p.trait === 'cheerful' || q.trait === 'cheerful') return 1;
    return 0;
  }
  function addMember(st, p) {
    st.crew.forEach(function (q) {
      var base = p.fam && q.fam ? 40 : (q.id === 0 ? 10 : 0);
      st.rel[relKey(p.id, q.id)] = clamp(base + compat(p, q) * 6 + ri(st, 11) - 5, -100, 100);
    });
    st.crew.push(p);
    st.everJoined++;
    return p;
  }
  function removeMember(st, id, why) {
    var m = member(st, id);
    if (!m || id === 0) return null;
    st.crew = st.crew.filter(function (q) { return q.id !== id; });
    st.left.push({ name: m.name, face: m.face, why: why, fam: m.fam, age: m.age, look: m.look });
    return m;
  }
  function skillLvl(st, skill) {
    var best = 0;
    st.crew.forEach(function (m) { if (m.skill === skill && m.age !== 'kid') best = Math.max(best, m.lvl); });
    return best;
  }
  function trust(st, m) { return m.id === 0 ? 100 : rel(st, 0, m.id); }
  function harmony(st) {
    var sum = 0, n = 0;
    for (var i = 0; i < st.crew.length; i++) for (var j = i + 1; j < st.crew.length; j++) { sum += rel(st, st.crew[i].id, st.crew[j].id); n++; }
    return n ? Math.round(sum / n) : 0;
  }
  function avg(st, key) {
    if (!st.crew.length) return 0;
    return Math.round(st.crew.reduce(function (s, m) { return s + m[key]; }, 0) / st.crew.length);
  }

  // ---------- new run ----------
  // opts: { seed, daily, site, mode: 'family'|'strangers', you: {name, face, skill, trait}, bunker: {name, color} }
  function newRun(opts) {
    opts = opts || {};
    var st = {
      v: 1, seed: opts.seed >>> 0 || 1, rs: opts.seed >>> 0 || 1, daily: opts.daily || '',
      site: opts.site || 'forest', mode: opts.mode === 'family' ? 'family' : 'strangers',
      bunker: opts.bunker || { name: 'The Burrow', color: '#7a5c3e' },
      phase: 'prep', week: 1, day: 0, season: 0, ap: AP,
      money: 0, food: 4, water: 4, fuel: 0, meds: 0, parts: 0, seeds: 0,
      cells: [], crew: [], rel: {}, nextId: 0, everJoined: 0, left: [],
      queue: [], used: [], recent: [], log: [], candidates: [], rumours: [],
      possible: D.DISASTERS.map(function (d) { return d.id; }),
      drills: 0, kind: 0, comm: 0, pets: 0, piano: 0, grown: 0,
      built: {}, work: 0, target: null, sown: false, surfaced: false, report: null,
      dayEvents: [], over: false, end: null
    };
    var s = site(st);
    st.money = s.money + (st.mode === 'strangers' ? 350 : 0);
    st.seeds = s.seeds;
    for (var i = 0; i < COLS * ROWS; i++) st.cells.push({ open: false, room: null, broken: false });
    [0, 1, COLS, COLS + 1].forEach(function (i) { st.cells[i].open = true; });
    st.cells[0].room = 'hatch';

    // the disaster: same for everyone on a daily, otherwise likelier ones for this site
    if (opts.disaster) st.disaster = opts.disaster;
    else if (st.daily) st.disaster = D.DISASTERS[ri(st, D.DISASTERS.length)].id;
    else {
      var total = 0, w = D.DISASTERS.map(function (d) { var x = s.weights[d.id] || 1; total += x; return x; });
      var r = rand(st) * total;
      for (var k = 0; k < w.length; k++) { r -= w[k]; if (r <= 0) { st.disaster = D.DISASTERS[k].id; break; } }
      if (!st.disaster) st.disaster = D.DISASTERS[0].id;
    }

    var y = opts.you || {};
    addMember(st, makePerson(st, { name: y.name || 'You', face: y.face || '🧑', skill: y.skill || 'fixer', trait: y.trait || 'cheerful', fam: true, mood: 80 }));
    if (st.mode === 'family') {
      var skills = Object.keys(D.SKILLS).filter(function (k) { return k !== you(st).skill; });
      addMember(st, makePerson(st, { age: 'adult', skill: pick(st, skills), fam: true }));
      addMember(st, makePerson(st, { age: 'kid', skill: null, fam: true }));
      addMember(st, makePerson(st, { age: 'elder', skill: pick(st, ['teacher', 'cook', 'grower', 'peacemaker']), fam: true }));
      st.crew[1].role = 'Partner'; st.crew[2].role = 'Kid'; st.crew[3].role = 'Grandparent';
    }
    log(st, '🕳️ You start digging ' + st.bunker.name + ' at ' + s.name + '.');
    beginWeek(st);
    return st;
  }

  function log(st, text) { st.log.push({ p: st.phase, t: when(st), text: text }); if (st.log.length > 200) st.log.shift(); }
  function when(st) {
    if (st.phase === 'prep') return 'Week ' + st.week;
    if (st.phase === 'day') return 'Day ' + st.day;
    if (st.phase === 'after') return seasonName(st.season) + ' ' + yearOf(st.season);
    return 'The end';
  }
  function seasonName(s) { return SEASON_NAMES[(s - 1) % 4]; }
  function yearOf(s) { return 'year ' + (Math.floor((s - 1) / 4) + 1); }

  // ---------- prep phase ----------
  function makeCandidate(st) {
    var r = rand(st), age = r < 0.15 ? 'elder' : r < 0.3 ? 'teen' : 'adult';
    var gifts = [null, null, { food: 3 }, { water: 3 }, { money: 100 }, { parts: 2 }, { meds: 2 }, { seeds: 2 }, { fuel: 2 }];
    var p = makePerson(st, { age: age, gift: pick(st, gifts) });
    st.nextId--; // not hired yet: gets a real id on recruit
    p.id = -1;
    return p;
  }
  function beginWeek(st) {
    st.ap = AP;
    if (st.week > 1) st.money += INCOME + (st.site === 'city' ? 30 : 0);
    st.candidates = [makeCandidate(st), makeCandidate(st)];
    // a rumour: usually about the real disaster, sometimes a red herring
    var d = disaster(st), wrong = st.possible.filter(function (x) { return x !== st.disaster; });
    var src = rand(st) < 0.6 || !wrong.length ? d : disaster(st, pick(st, wrong));
    st.rumours.unshift({ week: st.week, text: pick(st, src.rumours), kind: 'rumour' });
    if (has(st, 'radio')) scoutOnce(st, '📻 Radio');
    // one social moment a week from week 2
    if (st.week >= 2) queueSocial(st);
    st.rumours = st.rumours.slice(0, 12);
  }
  function scoutOnce(st, who) {
    var wrong = st.possible.filter(function (x) { return x !== st.disaster; });
    if (!wrong.length) return null;
    var out = pick(st, wrong);
    st.possible = st.possible.filter(function (x) { return x !== out; });
    var d = disaster(st, out);
    st.rumours.unshift({ week: st.week, text: who + ': it will NOT be ' + d.icon + ' ' + d.name + '.', kind: 'fact' });
    return out;
  }

  function err(msg) { return { ok: false, msg: msg }; }
  function okr(msg) { return { ok: true, msg: msg }; }
  function busy(st) { return st.queue.length > 0 || st.over; }

  var ACTIONS = {
    dig: function (st, a) {
      var s = site(st);
      if (!canDig(st, a.cell)) return err('Dig next to an open room.');
      if (st.money < s.dig) return err('Not enough money.');
      st.money -= s.dig; st.cells[a.cell].open = true;
      return okr('⛏️ Dug a new space.');
    },
    build: function (st, a) {
      var r = D.ROOMS[a.room], c = st.cells[a.cell];
      if (!r) return err('No such room.');
      if (!c || !c.open || c.room) return err('Pick an empty dug space.');
      if (!r.multi && built(st, a.room)) return err('You already have one.');
      if (st.ap < 1) return err('No time left this week.');
      if (st.money < r.cost) return err('Not enough money.');
      st.money -= r.cost; st.ap--; c.room = a.room;
      return okr(r.icon + ' Built a ' + r.name.toLowerCase() + '.');
    },
    shop: function (st, a) {
      var it = D.SHOP.filter(function (x) { return x.id === a.item; })[0];
      if (!it) return err('No such item.');
      if (st.money < it.cost) return err('Not enough money.');
      if (it.give.food && st.food + it.give.food > foodCap(st)) return err('The pantry is full. Build another.');
      if (it.give.water && st.water + it.give.water > waterCap(st)) return err('The tanks are full. Build another.');
      st.money -= it.cost;
      Object.keys(it.give).forEach(function (k) { st[k] += it.give[k]; });
      return okr(it.icon + ' Bought ' + it.name.toLowerCase() + '.');
    },
    recruit: function (st, a) {
      var c = st.candidates[a.i];
      if (!c) return err('Nobody to recruit.');
      if (st.ap < 1) return err('No time left this week.');
      st.ap--;
      st.candidates.splice(a.i, 1);
      c.id = st.nextId++;
      addMember(st, c);
      if (c.gift) {
        Object.keys(c.gift).forEach(function (k) { st[k] += c.gift[k]; });
        st.food = Math.min(st.food, foodCap(st)); st.water = Math.min(st.water, waterCap(st));
      }
      log(st, c.face + ' ' + c.name + ' joins the crew.');
      return okr(c.face + ' ' + c.name + ' joins!');
    },
    train: function (st, a) {
      var m = member(st, a.id), cost = 60;
      if (!m) return err('Pick someone.');
      if (m.age === 'kid') return err('Kids learn later, in the bunker.');
      if (m.skill && m.lvl >= MAX_SKILL) return err(m.name + ' is already an expert.');
      if (st.ap < 1) return err('No time left this week.');
      if (st.money < cost) return err('Not enough money.');
      st.ap--; st.money -= cost;
      if (!m.skill) { m.skill = a.skill || 'cook'; m.lvl = 1; } else m.lvl++;
      m.mood = clamp(m.mood + 4, 0, 100);
      return okr('🎓 ' + m.name + ' is now a level ' + m.lvl + ' ' + D.SKILLS[m.skill].name.toLowerCase() + '.');
    },
    drill: function (st) {
      if (st.ap < 1) return err('No time left this week.');
      st.ap--; st.drills++;
      allRel(st, 5); allMood(st, 4);
      return okr('🚨 Drill done. Everyone is a bit closer and readier.');
    },
    scout: function (st) {
      if (st.ap < 1) return err('No time left this week.');
      st.ap--;
      var out = scoutOnce(st, '🔭 You');
      if (!out) return okr('🔭 You already know what is coming.');
      return okr('🔭 Ruled out ' + disaster(st, out).name + '.');
    },
    work: function (st) {
      if (st.ap < 1) return err('No time left this week.');
      st.ap--; st.money += 180;
      return okr('💼 Overtime: +' + cash(180) + '.');
    }
  };
  function act(st, name, a) {
    if (st.phase !== 'prep') return err('Only before the disaster.');
    if (busy(st)) return err('Answer the card first.');
    var f = ACTIONS[name];
    if (!f) return err('Unknown action.');
    return f(st, a || {});
  }
  function endWeek(st) {
    if (st.phase !== 'prep' || busy(st)) return err('Answer the card first.');
    st.week++;
    if (st.week > PREP_WEEKS) { startDisaster(st); return okr('The disaster strikes!'); }
    beginWeek(st);
    return okr('Week ' + st.week + '.');
  }

  function allRel(st, d) {
    for (var i = 0; i < st.crew.length; i++) for (var j = i + 1; j < st.crew.length; j++) addRel(st, st.crew[i].id, st.crew[j].id, d);
  }
  function allMood(st, d) { st.crew.forEach(function (m) { m.mood = clamp(m.mood + d, 0, 100); }); }
  function allHealth(st, d) { st.crew.forEach(function (m) { m.health = clamp(m.health + d, 0, 100); }); }

  // ---------- disaster phase ----------
  function startDisaster(st) {
    var d = disaster(st);
    st.phase = 'day'; st.day = 1; st.ap = 0; st.candidates = [];
    st.seer = st.possible.length === 1;
    log(st, d.icon + ' ' + d.name + '! ' + d.desc);
    if (d.fry && !has(st, 'shield') && built(st, 'radio')) breakRoom(st, 'radio');
    var picks = shuffle(st, d.days.map(function (_, i) { return i; })).slice(0, DAYS - 1);
    st.dayEvents = picks.slice(0, 2).concat(['N']).concat(picks.slice(2));
    st.queue.push({ kind: 'intro', icon: d.icon, title: d.name, text: d.desc });
    queueDay(st);
  }
  function queueDay(st) {
    var e = st.dayEvents[st.day - 1];
    if (e === 'N') {
      var n = ri(st, D.NEIGHBOURS.length);
      if (site(st).neighbours < 1 && rand(st) < 0.5) n = 2; // remote sites: the lost teen and dog
      st.queue.push(withPeople(st, { kind: 'day', src: 'N', i: n }));
    } else st.queue.push(withPeople(st, { kind: 'day', src: 'D', i: e }));
    if (st.day % 2 === 0) queueSocial(st);
  }
  function nextDay(st) {
    if (st.phase !== 'day' || busy(st)) return err('Answer the card first.');
    st.day++;
    if (st.day > DAYS) { startAfter(st); return okr('The worst is over.'); }
    queueDay(st);
    return okr('Day ' + st.day + '.');
  }

  // ---------- aftermath ----------
  function startAfter(st) {
    // a week of the disaster eats a season's worth of supplies
    var n = st.crew.length, lines = [];
    eat(st, n, n, lines);
    if (has(st, 'gen') && st.fuel > 0) st.fuel--;
    st.phase = 'after'; st.season = 1; st.day = 0;
    st.crew.forEach(function (m) { m.job = defaultJob(st, m); });
    log(st, '🌱 The disaster is over. Now you must live with what is left.');
    st.queue.push({ kind: 'intro', icon: '🌱', title: 'After the storm',
      text: 'You made it through. Now ' + SEASONS + ' seasons of living together. Give everyone a job each season.' + (lines.length ? ' ' + lines.join(' ') : '') });
  }
  function defaultJob(st, m) {
    if (m.age === 'kid') return 'learn';
    var map = { cook: 'cook', medic: 'heal', fixer: 'fix', grower: 'grow', teacher: 'teach', peacemaker: 'host' };
    return (m.skill && map[m.skill]) || 'rest';
  }
  function jobOk(st, m, job) {
    var j = D.JOBS[job];
    if (!j) return false;
    if (j.surface && !surfaceOpen(st)) return false;
    if (m.age === 'kid' && (job === 'fix' || job === 'forage' || job === 'build' || job === 'heal' || job === 'teach')) return false;
    return true;
  }
  function setJob(st, id, job) {
    var m = member(st, id);
    if (!m || !jobOk(st, m, job)) return err('That job is not possible.');
    if (m.job !== job) m.jobRun = 0;
    m.job = job;
    return okr(m.name + ': ' + D.JOBS[job].name);
  }
  function setTarget(st, id) {
    var p = D.PROJECTS.filter(function (x) { return x.id === id; })[0];
    if (!p || st.built[id]) return err('Pick another project.');
    if (st.target !== id) st.work = 0;
    st.target = id;
    return okr(p.icon + ' ' + p.name);
  }
  function skillMult(m, skill) { return m.skill === skill ? 1 + 0.75 * m.lvl : 1; }

  function eat(st, foodNeed, waterNeed, lines) {
    var fs = Math.max(0, foodNeed - st.food), ws = Math.max(0, waterNeed - st.water);
    st.food = Math.max(0, st.food - foodNeed); st.water = Math.max(0, st.water - waterNeed);
    if (fs > 0) {
      var f = fs / Math.max(1, foodNeed);
      allHealth(st, -Math.round(30 * f)); allMood(st, -Math.round(18 * f));
      lines.push('🍽️ Not enough food! (' + fs + ' short)'); st.hungry = (st.hungry || 0) + 1;
    }
    if (ws > 0) {
      var w = ws / Math.max(1, waterNeed);
      allHealth(st, -Math.round(40 * w)); allMood(st, -Math.round(15 * w));
      lines.push('🚱 Not enough water! (' + ws + ' short)');
    }
  }

  // Runs one season. Returns a report. Afterwards the season's events are in st.queue.
  function nextSeason(st) {
    if (st.phase !== 'after' || busy(st)) return err('Answer the card first.');
    var d = disaster(st), s = site(st), lines = [], n = st.crew.length, up = surfaceOpen(st);
    var jobs = {};
    st.crew.forEach(function (m) {
      if (!jobOk(st, m, m.job)) m.job = 'rest';
      m.sulk = m.mood < 25 && m.id !== 0;
      if (m.sulk) { lines.push('😤 ' + m.name + ' is too unhappy to work this season.'); return; }
      (jobs[m.job] = jobs[m.job] || []).push(m);
    });
    var J = function (k) { return jobs[k] || []; };
    var before = { food: st.food, water: st.water, fuel: st.fuel, parts: st.parts, meds: st.meds };

    // repairs first, so fixed rooms work this season
    var fixCap = 0, freeFix = 0;
    J('fix').forEach(function (m) { fixCap += (has(st, 'workshop') ? 2 : 1); if (m.skill === 'fixer') freeFix += m.lvl; });
    st.cells.forEach(function (c) {
      if (c.broken && fixCap > 0) {
        if (freeFix > 0) { freeFix--; } else if (st.parts > 0) { st.parts--; } else return;
        fixCap--; c.broken = false; lines.push('🔧 Repaired the ' + D.ROOMS[c.room].name.toLowerCase() + '.');
      }
    });

    // heat: cold disasters burn fuel while you are underground
    var cold = (up ? 0 : (d.cold || 0)) + s.cold;
    if (cold > 0) {
      var need = has(st, 'stove') ? cold - 1 : cold;
      if (need <= 0) lines.push('🔥 The wood stove keeps you warm.');
      else if (st.fuel >= need) { st.fuel -= need; lines.push('🔥 Heating used ' + need + ' fuel.'); }
      else { st.fuel = 0; allHealth(st, -8 * cold); allMood(st, -6); lines.push('🥶 Too little fuel to stay warm!'); }
    }

    // power
    var power = 0, gens = count(st, 'gen');
    for (var g = 0; g < gens; g++) if (st.fuel >= 1) { st.fuel--; power += 3; }
    if (st.built.windmill) power += 3;
    var spare = fixCap; // fixers with nothing to repair pedal the bike generator
    if (spare > 0 && has(st, 'workshop')) {
      power += Math.min(spare, J('fix').length);
      J('fix').forEach(function (m) { if (m.skill === 'fixer') st.parts += 1; });
    }
    var powered = {};
    ['tank', 'filter', 'garden'].forEach(function (r) {
      var c = count(st, r), on = 0;
      while (on < c && power > 0) { power--; on++; }
      powered[r] = on;
    });
    var needsPower = count(st, 'tank') + count(st, 'filter') + count(st, 'garden');
    if (needsPower && powered.tank + powered.filter + powered.garden === 0) { allMood(st, -4); lines.push('🕯️ No power this season.'); }

    // water in
    var waterIn = 3 * powered.tank + (up ? s.rain + 1 : 0) + (d.wet && !up ? 2 : 0) + (st.built.well ? 3 : 0);
    st.water += waterIn;

    // food in
    var grown = 0, slots = powered.garden;
    if (slots > 0 && !st.sown) { if (st.seeds > 0) { st.seeds--; st.sown = true; } else slots = 0; }
    J('grow').forEach(function (m) {
      var k = m.age === 'kid' ? 0.5 : 1;
      if (slots > 0) { slots--; grown += Math.round((2 + (m.skill === 'grower' ? 1.5 * m.lvl : 0)) * k); }
      else if (canGrowUp(st)) grown += Math.round((1 + (m.skill === 'grower' ? m.lvl : 0) + (st.built.fields ? 2 : 0) + (s.id === 'farm' ? 1 : 0)) * k);
    });
    if (J('grow').length && !grown) lines.push('🌱 Growers had nothing to grow in. Build a powered grow room' + (canGrowUp(st) ? '.' : ' or wait for the sun.'));
    st.food += grown; st.grown += grown;

    // foraging up top
    J('forage').forEach(function (m) {
      var b = st.built.bridge ? 1 : 0;
      var f = Math.max(0, s.forage.food + b + ri(st, 3) - 1), fu = Math.max(0, s.forage.fuel + ri(st, 2) - (d.cold ? 1 : 0) + b), pa = Math.max(0, s.forage.parts + ri(st, 2) - 1 + b);
      st.food += f; st.fuel += fu; st.parts += pa;
      if (rand(st) < 0.12) { m.health = clamp(m.health - 15, 0, 100); lines.push('🤕 ' + m.name + ' got hurt foraging.'); }
    });

    // cooking stretches food
    var save = 0;
    J('cook').forEach(function (m) { save += m.skill === 'cook' ? 1 + m.lvl : (m.age === 'kid' ? 0 : 1); });
    save = Math.min(save, Math.floor(n / 2));
    var foodNeed = Math.max(0, n - save), waterNeed = n + (d.hot && !up ? Math.ceil(n / 3) : 0);
    eat(st, foodNeed, waterNeed, lines);
    if (st.food > foodCap(st)) { lines.push('🥫 Pantry full: ' + (st.food - foodCap(st)) + ' food spoiled.'); st.food = foodCap(st); }
    if (st.water > waterCap(st)) st.water = waterCap(st);

    // trade at the market: swap 2 of the most plentiful for 2 of the scarcest
    if (st.built.market) {
      var keys = ['food', 'water', 'fuel', 'meds', 'parts', 'seeds'];
      keys.sort(function (a, b) { return st[a] - st[b]; });
      var lo = keys[0], hi = keys[keys.length - 1];
      if (st[hi] >= 4) { st[hi] -= 2; st[lo] += 2; lines.push('🧺 Market: swapped 2 ' + hi + ' for 2 ' + lo + '.'); }
    }

    // health
    var hazard = 0;
    if (!up) hazard += 2;
    if (!up && d.dust && !powered.filter) hazard += 6;
    if (!up && d.germs && !powered.filter && !has(st, 'infirmary')) hazard += 5;
    st.crew.forEach(function (m) { m.health = clamp(m.health - hazard - (m.age === 'elder' ? 2 : 0), 0, 100); });
    if (hazard >= 6) lines.push('😷 Bad air hurts everyone. An air filter would help.');
    J('heal').forEach(function (h) {
      var amt = Math.round((h.skill === 'medic' ? 10 + 6 * h.lvl : 6) * (has(st, 'infirmary') ? 2 : 1));
      st.crew.slice().sort(function (a, b) { return a.health - b.health; }).slice(0, 3).forEach(function (m) { m.health = clamp(m.health + amt, 0, 100); });
    });
    if (st.built.clinic) allHealth(st, 8);
    st.crew.slice().sort(function (a, b) { return a.health - b.health; }).forEach(function (m) {
      if (m.health < 40 && st.meds > 0) { st.meds--; m.health = clamp(m.health + 25, 0, 100); lines.push('💊 ' + m.name + ' needed medicine.'); }
    });
    J('rest').forEach(function (m) { m.health = clamp(m.health + 20, 0, 100); m.mood = clamp(m.mood + 8, 0, 100); });

    // mood
    var over = n - beds(st), kids = st.crew.filter(function (m) { return m.age === 'kid'; }).length;
    var cheer = st.crew.filter(function (m) { return m.trait === 'cheerful'; }).length;
    var grump = st.crew.filter(function (m) { return m.trait === 'grumpy'; }).length;
    st.crew.forEach(function (m) {
      var dm = up ? 2 : -3;
      if (over > 0) dm -= 4 * over * (m.trait === 'loner' ? 2 : 1);
      if (has(st, 'common')) dm += 2;
      if (has(st, 'nook') && m.trait === 'loner') dm += 4;
      if (has(st, 'library')) dm += 1;
      if (has(st, 'playroom') && kids) dm += m.age === 'kid' ? 6 : 1;
      dm += (cheer - (m.trait === 'cheerful' ? 1 : 0)) - 2 * (grump - (m.trait === 'grumpy' ? 1 : 0));
      dm += Math.min(2, st.pets) + st.piano;
      dm += Math.round(trust(st, m) / 40);
      // how you get on with the others matters most
      var sum = 0, cnt = 0;
      st.crew.forEach(function (q) { if (q !== m) { sum += rel(st, m.id, q.id); cnt++; } });
      if (cnt) dm += Math.round(sum / cnt / 12);
      if (m.skill && defaultJob(st, m) === m.job) dm += 1;
      m.jobRun++;
      if (m.jobRun >= 4 && m.job !== 'rest') dm -= 3;
      if (m.health < 30) dm -= 5;
      st.crew.forEach(function (q) { if (q !== m && rel(st, m.id, q.id) < -50) dm -= 4; }); // can't stand someone
      dm -= Math.round((m.mood - 55) * 0.15); // feelings drift back to so-so: people need care every season
      m.mood = clamp(m.mood + dm, 0, 100);
    });
    if (over > 0) lines.push('🛏️ ' + over + ' too many people for the beds. Crowded and cranky.');
    J('cook').forEach(function (m) { allMood(st, m.skill === 'cook' ? 4 : 2); });

    // hosting, teaching, learning
    // hosts mend the worst friendships
    var hostPow = 0;
    J('host').forEach(function (m) { hostPow += 6 + (m.skill === 'peacemaker' ? 4 * m.lvl : 0) + (m.trait === 'chatty' ? 3 : 0); });
    if (has(st, 'common')) hostPow = Math.round(hostPow * 1.5);
    if (hostPow) {
      pairsAll(st).sort(function (p, q) { return rel(st, p[0].id, p[1].id) - rel(st, q[0].id, q[1].id); }).slice(0, 3)
        .forEach(function (p) { addRel(st, p[0].id, p[1].id, hostPow); });
      allMood(st, 1);
    }
    var teach = 0;
    J('teach').forEach(function (m) { teach += m.skill === 'teacher' ? 1 + m.lvl : 1; allMood(st, 2); });
    var lm = (has(st, 'library') ? 2 : 1) * (st.built.school ? 2 : 1);
    J('learn').forEach(function (m) {
      m.learn += (1 + teach) * lm / 2;
      if (m.learn >= LEARN_AT) {
        m.learn = 0;
        if (!m.skill) { m.skill = scarceSkill(st); m.lvl = 1; lines.push('🧠 ' + m.name + ' learned to be a ' + D.SKILLS[m.skill].name.toLowerCase() + '!'); }
        else if (m.lvl < MAX_SKILL) { m.lvl++; lines.push('🧠 ' + m.name + ' is now an expert ' + D.SKILLS[m.skill].name.toLowerCase() + '!'); }
        if (m.age === 'kid' && st.season > 8) { m.age = 'teen'; }
      }
    });

    // relationships drift: traits pull, bunker life rubs, time cools strong feelings
    var stress = (over > 0 ? 1 : 0) + (st.hungry && lines.some(function (l) { return l.indexOf('Not enough') >= 0; }) ? 1 : 0) + (up ? 0 : 1);
    for (var i = 0; i < st.crew.length; i++) for (var j = i + 1; j < st.crew.length; j++) {
      var p = st.crew[i], q = st.crew[j], r0 = rel(st, p.id, q.id), dr = compat(p, q) * 3 + ri(st, 5) - 2 - Math.round(r0 * 0.08);
      if (over > 0) dr -= 2;
      if (has(st, 'common')) dr += 1;
      if (has(st, 'nook') && r0 < 0) dr += 2;
      if (p.mood < 30 || q.mood < 30) dr -= 3;
      addRel(st, p.id, q.id, dr);
    }
    var ps = pairsAll(st);
    for (var f = 0; f < stress + 1 && ps.length; f++) { var fp = pick(st, ps); addRel(st, fp[0].id, fp[1].id, -12); }
    // rebuilding up top
    var work = 0;
    J('build').forEach(function (m) { work += 1 + (m.skill === 'fixer' || m.skill === 'peacemaker' ? 1 : 0); });
    if (work) {
      if (!st.target) { var free = D.PROJECTS.filter(function (x) { return !st.built[x.id]; })[0]; if (free) st.target = free.id; }
      if (st.target) { st.work += work; tryFinishProject(st, lines); }
    }

    // people leave if things are very bad
    var gone = [];
    st.crew.slice(1).forEach(function (m) {
      if (m.health <= 0) gone.push([m.id, 'went to the rescue camp to get well']);
      else if (m.mood <= 10) gone.push([m.id, 'was too unhappy and left for the rescue camp']);
    });
    // only one person walks out a season; the others warn you first
    gone.slice(0, 1).forEach(function (x) { var m = removeMember(st, x[0], x[1]); if (m) lines.push('🎒 ' + m.name + ' ' + x[1] + '.'); });
    gone.slice(1).forEach(function (x) { var m = member(st, x[0]); if (m) { m.mood = Math.max(m.mood, 12); m.health = Math.max(m.health, 5); lines.push('⚠️ ' + m.name + ' is close to leaving!'); } });
    for (i = 0; i < st.crew.length; i++) for (j = i + 1; j < st.crew.length; j++) {
      if (rel(st, st.crew[i].id, st.crew[j].id) <= -75) {
        var a = st.crew[i], b = st.crew[j], lose = a.id === 0 ? b : b.id === 0 ? a : (a.mood < b.mood ? a : b);
        if (removeMember(st, lose.id, 'could not stand living with ' + (lose === a ? b : a).name)) {
          lines.push('💔 ' + lose.name + ' could not stand ' + (lose === a ? b : a).name + ' any more and left.');
        }
        i = st.crew.length; break;
      }
    }

    var report = { season: st.season, name: seasonName(st.season) + ', ' + yearOf(st.season), lines: lines, grown: grown,
      delta: {} };
    ['food', 'water', 'fuel', 'parts', 'meds'].forEach(function (k) { report.delta[k] = st[k] - before[k]; });
    st.report = report;
    log(st, '📅 ' + report.name + ': ' + (lines[0] || 'a quiet season.'));

    if (you(st).health <= 0) { finish(st, 'sick'); return okr('Game over.'); }

    // the season's events
    if (!st.surfaced && st.season + 1 >= d.surface && st.season + 1 <= SEASONS) {
      st.surfaced = true;
      st.queue.push({ kind: 'intro', icon: '🌤️', title: 'The hatch opens!', text: 'It is safe to go up top. Now you can forage and rebuild with the neighbours.' });
      allMood(st, 10);
    }
    st.season++;
    if (st.season > SEASONS) { finish(st, 'done'); return okr('The end.'); }
    queueSeasonEvent(st);
    queueSocial(st);
    if (st.season % 4 === 1 && st.season > 1) queueSocial(st); // a busy new year
    return okr(report.name);
  }
  function scarceSkill(st) {
    var c = {};
    Object.keys(D.SKILLS).forEach(function (k) { c[k] = 0; });
    st.crew.forEach(function (m) { if (m.skill) c[m.skill]++; });
    return Object.keys(c).sort(function (a, b) { return c[a] - c[b]; })[0];
  }
  function tryFinishProject(st, lines) {
    var p = D.PROJECTS.filter(function (x) { return x.id === st.target; })[0];
    if (!p || st.work < p.work) return;
    var miss = Object.keys(p.cost).filter(function (k) { return st[k] < p.cost[k]; });
    if (miss.length) { lines.push(p.icon + ' ' + p.name + ' is ready to build but needs ' + miss.map(function (k) { return p.cost[k] + ' ' + k; }).join(', ') + '.'); return; }
    Object.keys(p.cost).forEach(function (k) { st[k] -= p.cost[k]; });
    st.built[p.id] = true; st.work = 0; st.target = null; st.comm += 2;
    if (p.id === 'festival') { allMood(st, 20); allRel(st, 10); }
    lines.push('🎉 Finished: ' + p.icon + ' ' + p.name + '!');
    log(st, p.icon + ' The ' + p.name.toLowerCase() + ' is finished.');
  }

  // ---------- events and social moments ----------
  function persons(st, notYou) { return notYou ? others(st) : st.crew; }
  function pairsAll(st) {
    var out = [];
    for (var i = 0; i < st.crew.length; i++) for (var j = i + 1; j < st.crew.length; j++) out.push([st.crew[i], st.crew[j]]);
    return out;
  }
  function pairs(st) {
    var o = others(st), out = [];
    for (var i = 0; i < o.length; i++) for (var j = i + 1; j < o.length; j++) out.push([o[i], o[j]]);
    return out;
  }
  // Finds who a social moment is about. Returns {a, b} ids or null.
  function cast(st, t) {
    var o = others(st), ps = pairs(st), x;
    if (t.fam && st.mode !== 'family') return null;
    if (t.who === 'pair') {
      if (!ps.length) return null;
      if (t.pick.indexOf('trait:') === 0) {
        var tr = t.pick.slice(6).split('+');
        var hits = ps.map(function (p) { return p[0].trait === tr[0] && p[1].trait === tr[1] ? p : p[1].trait === tr[0] && p[0].trait === tr[1] ? [p[1], p[0]] : null; }).filter(Boolean);
        x = hits.length ? pick(st, hits) : null;
      } else if (t.pick === 'low') {
        x = ps.slice().sort(function (p, q) { return rel(st, p[0].id, p[1].id) - rel(st, q[0].id, q[1].id); })[0];
        if (rel(st, x[0].id, x[1].id) > 10) x = null;
      } else if (t.pick === 'high') {
        x = ps.slice().sort(function (p, q) { return rel(st, q[0].id, q[1].id) - rel(st, p[0].id, p[1].id); })[0];
        if (rel(st, x[0].id, x[1].id) < 35) x = null;
      } else if (t.pick === 'family') {
        var fp = ps.filter(function (p) { return p[0].fam && p[1].fam; });
        x = fp.length ? pick(st, fp) : null;
      } else x = pick(st, ps);
      if (!x) return null;
      if (rand(st) < 0.5 && t.pick.indexOf('trait:') !== 0) x = [x[1], x[0]];
      return { a: x[0].id, b: x[1].id };
    }
    if (!o.length) return null;
    var c = o;
    if (t.pick.indexOf('trait:') === 0) c = o.filter(function (m) { return m.trait === t.pick.slice(6); });
    else if (t.pick === 'low') { c = o.slice().sort(function (p, q) { return p.mood - q.mood; }).slice(0, 1); if (c[0].mood > 45) c = []; }
    else if (t.pick === 'lowtrust') { c = o.slice().sort(function (p, q) { return trust(st, p) - trust(st, q); }).slice(0, 1); if (trust(st, c[0]) > 25) c = []; }
    else if (t.pick === 'hightrust') c = o.filter(function (m) { return trust(st, m) > 45; });
    else if (t.pick === 'kid') c = o.filter(function (m) { return m.age === 'kid'; });
    else if (t.pick === 'elder') c = o.filter(function (m) { return m.age === 'elder'; });
    else if (t.pick === 'teen') c = o.filter(function (m) { return m.age === 'teen'; });
    else if (t.pick === 'stranger') c = o.filter(function (m) { return !m.fam; });
    if (!c.length) return null;
    return { a: pick(st, c).id };
  }
  function queueSocial(st) {
    var phase = st.phase, list = [];
    D.SOCIAL.forEach(function (t, i) {
      if (t.when.indexOf(phase) < 0 || st.recent.indexOf(t.id) >= 0) return;
      var who = cast(st, t);
      if (!who) return;
      var w = st.used.indexOf(t.id) >= 0 ? 1 : 3;
      if (t.pick === 'low' || t.pick.indexOf('trait:') === 0) w += 2; // problems come first
      list.push({ i: i, who: who, w: w });
    });
    if (!list.length) return false;
    var total = list.reduce(function (s, x) { return s + x.w; }, 0), r = rand(st) * total, ch = list[0];
    for (var k = 0; k < list.length; k++) { r -= list[k].w; if (r <= 0) { ch = list[k]; break; } }
    var t = D.SOCIAL[ch.i];
    st.used.push(t.id); st.recent.push(t.id);
    if (st.recent.length > 5) st.recent.shift();
    st.queue.push({ kind: 'social', src: 'S', i: ch.i, a: ch.who.a, b: ch.who.b, fam: pick(st, D.FAM_NAMES), old: pick(st, D.NAMES) });
    return true;
  }
  function queueSeasonEvent(st) {
    var d = disaster(st), up = surfaceOpen(st);
    var pool = [];
    d.after.forEach(function (e, i) { if (!up) pool.push({ src: 'A', i: i, w: 2 }); });
    D.SEASON_EVENTS.forEach(function (e, i) {
      if (e.up && !up) return;
      if (e.down && up) return;
      if (st.used.indexOf('E' + i) >= 0) return;
      pool.push({ src: 'E', i: i, w: 1 });
    });
    if (!pool.length || rand(st) < 0.15) return;
    var total = pool.reduce(function (s, x) { return s + x.w; }, 0), r = rand(st) * total, ch = pool[0];
    for (var k = 0; k < pool.length; k++) { r -= pool[k].w; if (r <= 0) { ch = pool[k]; break; } }
    if (ch.src === 'E') st.used.push('E' + ch.i);
    st.queue.push(withPeople(st, { kind: 'season', src: ch.src, i: ch.i }));
  }
  function withPeople(st, q) {
    var o = others(st);
    q.a = o.length ? pick(st, o).id : 0;
    q.fam = pick(st, D.FAM_NAMES); q.old = pick(st, D.NAMES);
    return q;
  }
  function eventOf(st, q) {
    if (!q) return null;
    if (q.kind === 'intro') return { icon: q.icon, title: q.title, text: q.text, opts: [['👍', 'OK', {}, {}, '']] };
    if (q.src === 'S') return D.SOCIAL[q.i];
    if (q.src === 'N') return D.NEIGHBOURS[q.i];
    if (q.src === 'D') return disaster(st).days[q.i];
    if (q.src === 'A') return disaster(st).after[q.i];
    if (q.src === 'E') return D.SEASON_EVENTS[q.i];
    return null;
  }
  function fill(st, text, q) {
    var a = q && q.a !== undefined ? member(st, q.a) : null, b = q && q.b !== undefined ? member(st, q.b) : null;
    var an = a ? a.name : (q && q.an) || 'Someone', bn = b ? b.name : (q && q.bn) || 'someone';
    return String(text || '')
      .replace(/\{a\}/g, an).replace(/\{b\}/g, bn)
      .replace(/\{you\}/g, you(st).name).replace(/\{fam\}/g, (q && q.fam) || 'Berg').replace(/\{old\}/g, (q && q.old) || 'Old Bo');
  }
  // Is an option possible? Returns {ok, why}
  function needOk(st, need, q) {
    need = need || {};
    if (need.room && !has(st, need.room)) return { ok: false, why: (built(st, need.room) ? 'Broken: ' : 'Needs ') + D.ROOMS[need.room].icon + ' ' + D.ROOMS[need.room].name };
    if (need.power && !powerOk(st)) return { ok: false, why: 'Needs ⚡ power' };
    if (need.skill && !skillLvl(st, need.skill)) return { ok: false, why: 'Needs a ' + D.SKILLS[need.skill].icon + ' ' + D.SKILLS[need.skill].name.toLowerCase() };
    if (need.kid && !st.crew.some(function (m) { return m.age === 'kid'; })) return { ok: false, why: 'Needs a kid' };
    if (need.pet && !st.pets) return { ok: false, why: 'Needs a pet' };
    if (need.money && st.money < need.money) return { ok: false, why: 'Needs ' + cash(need.money) };
    var keys = ['food', 'water', 'fuel', 'meds', 'parts', 'seeds'];
    for (var i = 0; i < keys.length; i++) if (need[keys[i]] && st[keys[i]] < need[keys[i]]) return { ok: false, why: 'Needs ' + need[keys[i]] + ' ' + keys[i] };
    return { ok: true, why: '' };
  }
  function talkChance(st) {
    var p = skillLvl(st, 'peacemaker');
    return clamp(0.4 + 0.2 * p + (you(st).skill === 'peacemaker' ? 0.05 : 0) + (has(st, 'common') ? 0.05 : 0), 0, 0.92);
  }
  function breakRoom(st, room) {
    var cand = st.cells.filter(function (c) { return c.room && c.room !== 'hatch' && !c.broken && (room === 'random' || c.room === room); });
    if (!cand.length) return null;
    var c = pick(st, cand); c.broken = true;
    return c.room;
  }
  // Applies an option's effects. Returns lines of what changed.
  function applyFx(st, fx, q, out) {
    fx = fx || {};
    out = out || [];
    var a = q && q.a !== undefined ? member(st, q.a) : null, b = q && q.b !== undefined ? member(st, q.b) : null;
    var soften = st.phase === 'day' ? 1 - Math.min(0.45, st.drills * 0.15) : 1;
    var hp = function (v) { return v < 0 ? Math.round(v * soften) : v; };
    if (fx.roll !== undefined) {
      var p = fx.roll === 'talk' ? talkChance(st) : fx.roll;
      var win = rand(st) < p;
      var br = win ? fx.win : fx.lose;
      out.push(win ? '🍀' : '🎲');
      applyFx(st, br, q, out);
      if (br && br.t) out.text = fill(st, br.t, q);
    }
    ['food', 'water', 'fuel', 'meds', 'parts', 'seeds'].forEach(function (k) {
      if (fx[k]) { st[k] = Math.max(0, st[k] + fx[k]); out.push((fx[k] > 0 ? '+' : '') + fx[k] + ' ' + k); }
    });
    if (st.phase !== 'prep') { st.food = Math.min(st.food, foodCap(st)); st.water = Math.min(st.water, waterCap(st)); }
    if (fx.money) { st.money = Math.max(0, st.money + fx.money); out.push((fx.money > 0 ? '+' : '-') + cash(Math.abs(fx.money))); }
    if (fx.health) { allHealth(st, hp(fx.health)); out.push('❤️ ' + (fx.health > 0 ? '+' : '') + hp(fx.health) + ' all'); }
    if (fx.mood) { allMood(st, fx.mood); out.push('🙂 ' + (fx.mood > 0 ? '+' : '') + fx.mood + ' all'); }
    if (fx.rel) { allRel(st, fx.rel); out.push('🤝 ' + (fx.rel > 0 ? '+' : '') + fx.rel + ' friendship'); }
    if (fx.trust) { others(st).forEach(function (m) { addRel(st, 0, m.id, fx.trust); }); out.push('🫡 ' + (fx.trust > 0 ? '+' : '') + fx.trust + ' trust'); }
    if (fx.kind) { st.kind += fx.kind; out.push('🤗 ' + (fx.kind > 0 ? '+' : '') + fx.kind + ' kindness'); }
    if (fx.comm) { st.comm += fx.comm; out.push('🏘️ +' + fx.comm + ' community'); }
    if (fx.pet) { st.pets += fx.pet; out.push('🐾 +1 pet'); }
    if (fx.roompiano) st.piano = 1;
    if (fx.decor) { st.decor = st.decor || []; if (st.decor.indexOf(fx.decor) < 0) { st.decor.push(fx.decor); out.push('🏠 New in the bunker'); } }
    if (fx.hy) { var y = you(st); y.health = clamp(y.health + fx.hy, 0, 100); out.push(y.name + ' ❤️ ' + fx.hy); }
    if (a) {
      if (fx.a) { a.mood = clamp(a.mood + fx.a, 0, 100); out.push(a.name + ' 🙂 ' + (fx.a > 0 ? '+' : '') + fx.a); }
      if (fx.ha) { a.health = clamp(a.health + hp(fx.ha), 0, 100); out.push(a.name + ' ❤️ ' + hp(fx.ha)); }
      if (fx.ta) { addRel(st, 0, a.id, fx.ta); out.push(a.name + ' 🫡 ' + (fx.ta > 0 ? '+' : '') + fx.ta); }
      if (fx.learnA) { a.learn += 2; out.push(a.name + ' 🧠 +2'); }
    }
    if (b) {
      if (fx.b) { b.mood = clamp(b.mood + fx.b, 0, 100); out.push(b.name + ' 🙂 ' + (fx.b > 0 ? '+' : '') + fx.b); }
      if (fx.tb) { addRel(st, 0, b.id, fx.tb); out.push(b.name + ' 🫡 ' + (fx.tb > 0 ? '+' : '') + fx.tb); }
    }
    if (a && b && fx.ab) { addRel(st, a.id, b.id, fx.ab); out.push(a.name + ' & ' + b.name + ' 🤝 ' + (fx.ab > 0 ? '+' : '') + fx.ab); }
    if (fx.hurt) {
      var o = others(st), h = o.length ? pick(st, o) : you(st), dmg = Math.round(fx.hurt * soften);
      h.health = clamp(h.health - dmg, 0, 100); out.push(h.name + ' ❤️ -' + dmg);
    }
    if (fx.brk) { var r = breakRoom(st, fx.brk); if (r) out.push('💥 ' + D.ROOMS[r].name + ' broken'); }
    if (fx.fix) { var c = st.cells.filter(function (x) { return x.room === fx.fix && x.broken; })[0]; if (c) c.broken = false; }
    if (fx.join) {
      for (var i = 0; i < fx.join; i++) {
        var age = fx.joinKind || (i === 1 && rand(st) < 0.5 ? 'kid' : 'adult');
        var p2 = addMember(st, makePerson(st, { age: age }));
        out.push(p2.face + ' ' + p2.name + ' joins');
      }
    }
    if (a && fx.leaveA) { removeMember(st, a.id, 'left for the rescue camp'); out.push('🎒 ' + a.name + ' left'); }
    return out;
  }
  // Answer the card on top of the queue. Returns {ok, text, fx:[lines]}
  function choose(st, k) {
    var q = st.queue[0], e = eventOf(st, q);
    if (!e) return err('Nothing to answer.');
    var o = e.opts[k];
    if (!o) return err('No such choice.');
    var chk = needOk(st, o[2], q);
    if (!chk.ok) return err(chk.why);
    st.queue.shift();
    if (q.a !== undefined && member(st, q.a)) q.an = member(st, q.a).name;
    if (q.b !== undefined && member(st, q.b)) q.bn = member(st, q.b).name;
    var need = o[2] || {};
    ['food', 'water', 'fuel', 'meds', 'parts', 'seeds', 'money'].forEach(function (key) {
      if (need[key]) st[key] -= need[key];
    });
    var lines = applyFx(st, o[3], q, []);
    var text = lines.text || fill(st, o[4], q);
    if (q.kind !== 'intro') log(st, (e.icon || '') + ' ' + fill(st, o[1], q) + ': ' + text);
    // the very unhappy may walk out after a bad card
    return { ok: true, text: text, fx: lines };
  }
  function current(st) {
    var q = st.queue[0], e = eventOf(st, q);
    if (!e) return null;
    return {
      kind: q.kind, icon: e.icon, title: q.title || '', text: fill(st, e.text, q),
      a: q.a !== undefined && q.kind === 'social' ? member(st, q.a) : null,
      b: q.b !== undefined ? member(st, q.b) : null,
      opts: e.opts.map(function (o) {
        var c = needOk(st, o[2], q), fx = o[3] || {};
        var chance = fx.roll === undefined ? null : Math.round((fx.roll === 'talk' ? talkChance(st) : fx.roll) * 100);
        return { icon: o[0], label: fill(st, o[1], q), ok: c.ok, why: c.why, need: o[2] || {}, chance: chance, talk: fx.roll === 'talk' };
      })
    };
  }

  // ---------- end and score ----------
  function score(st) {
    var crew = st.crew.length, h = avg(st, 'health'), m = avg(st, 'mood'), harm = harmony(st);
    var proj = Object.keys(st.built).length;
    var parts = {
      crew: crew * 100, health: h, mood: m * 2, harmony: harm * 3,
      community: st.comm * 20, kindness: st.kind * 25, projects: proj * 60, pets: Math.min(3, st.pets) * 20
    };
    var total = 0; Object.keys(parts).forEach(function (k) { total += parts[k]; });
    total = Math.max(0, Math.round(total));
    return { total: total, parts: parts, stars: total >= 1700 ? 3 : total >= 1100 ? 2 : total >= 600 ? 1 : 0 };
  }
  function title(st, sc) {
    if (st.end && st.end.why === 'sick') return 'Rescued in time';
    var p = sc.parts;
    var best = [['harmony', 'The Peaceful Burrow'], ['community', 'Heart of the Valley'], ['kindness', 'The Open Door'],
      ['crew', 'The Big Family'], ['projects', 'The Rebuilders'], ['mood', 'The Happy Hole']]
      .sort(function (x, y) { return (p[y[0]] || 0) - (p[x[0]] || 0); })[0];
    return best[1];
  }
  function finish(st, why) {
    st.over = true; st.phase = 'end'; st.queue = [];
    var sc = score(st);
    if (why === 'sick') { sc.total = Math.round(sc.total / 2); sc.stars = Math.min(sc.stars, 1); }
    st.end = { why: why, score: sc.total, stars: sc.stars, parts: sc.parts };
    st.end.title = title(st, sc);
    log(st, why === 'sick' ? '🚑 You got too ill and were taken to the rescue camp.' : '🏁 ' + st.end.title + '.');
    return st.end;
  }

  // ---------- profile: badges, streak, history ----------
  function newProfile() {
    return { badges: {}, runs: 0, best: 0, survived: {}, sites: {}, visit: { last: '', streak: 0, best: 0, graceAt: '' }, me: null };
  }
  function dayGap(a, b) {
    var pa = a.split('-').map(Number), pb = b.split('-').map(Number);
    return Math.round((Date.UTC(pb[0], pb[1] - 1, pb[2]) - Date.UTC(pa[0], pa[1] - 1, pa[2])) / 86400000);
  }
  function graceOk(last, graceAt, k) { return !!last && dayGap(last, k) === 2 && (!graceAt || dayGap(graceAt, k) >= 7); }
  // Called whenever the player does something on a day. Keeps the visit streak; one missed day a week is forgiven.
  function visit(pr, k) {
    var v = pr.visit;
    if (v.last === k) return v.streak;
    var g = v.last ? dayGap(v.last, k) : 99;
    if (g === 1) v.streak++;
    else if (graceOk(v.last, v.graceAt, k)) { v.streak++; v.graceAt = k; }
    else v.streak = 1;
    v.last = k; v.best = Math.max(v.best, v.streak);
    if (v.streak >= 3) pr.badges.streak3 = pr.badges.streak3 || k;
    return v.streak;
  }
  function visitShown(pr, k) {
    var v = pr.visit;
    if (!v.last) return 0;
    var g = dayGap(v.last, k);
    return g <= 1 || graceOk(v.last, v.graceAt, k) ? v.streak : 0;
  }
  // Gives out badges for a finished run. Returns the ids of new ones.
  function award(pr, st, k) {
    var got = [], sc = st.end, give = function (id) { if (!pr.badges[id]) { pr.badges[id] = k || true; got.push(id); } };
    pr.runs++; pr.best = Math.max(pr.best, sc.score);
    if (sc.why === 'done') { pr.survived[st.disaster] = true; pr.sites[st.site] = true; }
    give('first');
    if (sc.stars >= 3) give('stars3');
    if (st.crew.length >= 8) give('bighouse');
    if (harmony(st) > 40) give('peace');
    if (!st.left.length && sc.why === 'done') give('nobody');
    if (st.kind >= 8) give('kind');
    if (Object.keys(st.built).length >= 4) give('builder');
    if (Object.keys(pr.survived).length >= D.DISASTERS.length) give('all8');
    if (st.seer) give('seer');
    if (st.cells.every(function (c) { return c.open && c.room; })) give('architect');
    if (st.mode === 'family' && sc.why === 'done' && !st.left.some(function (x) { return x.fam; })) give('family');
    if (st.pets >= 2) give('pets');
    if (st.grown >= 40) give('green');
    if (Object.keys(pr.sites).length >= D.SITES.length) give('sites');
    return got;
  }
  function shareText(st, url) {
    var d = disaster(st), s = site(st), e = st.end;
    return '🕳️ Burrow' + (st.daily ? ' daily ' + st.daily : '') + '\n' + d.icon + ' ' + d.name + ' at ' + s.icon + ' ' + s.name + '\n' +
      '⭐'.repeat(e.stars) + ' ' + e.score + ' points · ' + e.title + '\n' +
      '👥 ' + st.crew.length + ' people · 🤝 ' + harmony(st) + ' harmony\n' + (url || '');
  }

  var api = {
    D: D, COLS: COLS, ROWS: ROWS, PREP_WEEKS: PREP_WEEKS, DAYS: DAYS, SEASONS: SEASONS, AP: AP,
    rand: rand, hash: hash, cash: cash, CASH: CASH, newRun: newRun, act: act, endWeek: endWeek, nextDay: nextDay, nextSeason: nextSeason,
    setJob: setJob, jobOk: jobOk, setTarget: setTarget, choose: choose, current: current, needOk: needOk,
    site: site, disaster: disaster, member: member, you: you, rel: rel, compat: compat, trust: trust, harmony: harmony, avg: avg,
    canDig: canDig, count: count, has: has, built: built, foodCap: foodCap, waterCap: waterCap, beds: beds, powerOk: powerOk,
    surfaceOpen: surfaceOpen, canGrowUp: canGrowUp, seasonName: seasonName, yearOf: yearOf, when: when, talkChance: talkChance,
    score: score, finish: finish, newProfile: newProfile, visit: visit, visitShown: visitShown, award: award, shareText: shareText,
    defaultJob: defaultJob, skillLvl: skillLvl, dayGap: dayGap, graceOk: graceOk, fill: fill
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BW = api;
})(this);
