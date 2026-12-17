/* Balance bot: plays whole runs with a sensible strategy and reports the spread.
 * Run: node burrow/tools/sim.js [runs] */
'use strict';
var BW = require('../js/rules.js');
var D = BW.D;

var BUILD = ['gen', 'pantry', 'tank', 'garden', 'bunks', 'common', 'gen', 'pantry', 'tank', 'filter', 'workshop', 'garden',
  'infirmary', 'bunks', 'nook', 'radio', 'library', 'pantry', 'stove', 'braces', 'shield', 'pump', 'cooler', 'playroom'];

function bestOpt(st, strat) {
  var c = BW.current(st);
  if (strat && strat.careless) { var ok = c.opts.map(function (o, i) { return o.ok ? i : -1; }).filter(function (i) { return i >= 0; }); return ok[BW.hash(String(st.rs)) % ok.length]; }
  // prefer the first possible option (options are written best-first), but avoid ones that cost a lot of supplies
  for (var i = 0; i < c.opts.length; i++) if (c.opts[i].ok) return i;
  return 0;
}
function answerAll(st, stats, strat) {
  var guard = 0;
  while (st.queue.length && guard++ < 20) {
    var k = bestOpt(st, strat), r = BW.choose(st, k);
    stats.decisions++;
    if (!r.ok) { // should never happen: the last option is always free
      throw new Error('stuck on card: ' + JSON.stringify(BW.current(st)));
    }
  }
}
function emptyCell(st) {
  for (var i = 0; i < st.cells.length; i++) if (st.cells[i].open && !st.cells[i].room) return i;
  return -1;
}
function digCell(st) {
  for (var i = 0; i < st.cells.length; i++) if (BW.canDig(st, i)) return i;
  return -1;
}
function prepWeek(st, stats, strat) {
  answerAll(st, stats, strat);
  var tries = 0;
  while (st.ap > 0 && tries++ < 10) {
    // recruit useful people until the crew is big enough
    if (st.crew.length < strat.crew && st.candidates.length) {
      var ci = st.candidates.findIndex(function (c) { return c.skill; });
      if (ci >= 0) { BW.act(st, 'recruit', { i: ci }); stats.decisions++; continue; }
    }
    var next = BUILD.filter(function (r) {
      if (!D.ROOMS[r].multi && BW.built(st, r)) return false;
      return true;
    });
    var want = null;
    for (var j = 0; j < BUILD.length; j++) {
      var r = BUILD[j], have = BW.count(st, r, true), wanted = BUILD.slice(0, j + 1).filter(function (x) { return x === r; }).length;
      if (have < wanted) { want = r; break; }
    }
    if (want && st.money >= D.ROOMS[want].cost + Math.max(60, (st.week - 4) * 120)) {
      var cell = emptyCell(st);
      if (cell < 0) { var dc = digCell(st); if (dc >= 0 && st.money >= BW.site(st).dig + D.ROOMS[want].cost) { BW.act(st, 'dig', { cell: dc }); cell = dc; } }
      if (cell >= 0) { var res = BW.act(st, 'build', { cell: cell, room: want }); stats.decisions++; if (res.ok) continue; }
    }
    if (st.week % 3 === 0 && strat.scout) { BW.act(st, 'scout'); stats.decisions++; continue; }
    if (st.week >= 9 && st.drills < 2) { BW.act(st, 'drill'); stats.decisions++; continue; }
    var t = st.crew.find(function (m) { return m.skill && m.lvl < 2 && m.age !== 'kid'; });
    if (t && st.money > 400) { BW.act(st, 'train', { id: t.id }); stats.decisions++; continue; }
    BW.act(st, 'work'); stats.decisions++;
  }
  // shopping with what is left, last weeks mostly
  var order = st.week >= 8 ? ['seeds', 'fuel', 'food', 'water', 'meds', 'parts'] : ['seeds', 'fuel'];
  var goal = { fuel: 18, seeds: 3, meds: 4, parts: 5 };
  var guard = 0, bought = true;
  while (bought && guard++ < 40) {
    bought = false;
    for (var k = 0; k < order.length; k++) {
      var id = order[k];
      if (goal[id] !== undefined && st[id] >= goal[id]) continue;
      if (st.money < (12 - st.week) * 40 && st.week < 12) break;
      if (BW.act(st, 'shop', { item: id }).ok) { bought = true; stats.decisions++; }
    }
  }
  BW.endWeek(st);
}
function seasonJobs(st, strat) {
  // a sensible plan: fill the grow rooms, cooks cook, sick people rest, keep one fixer if something is broken,
  // up top: grow outside, forage when food is low, the rest rebuild
  var up = BW.surfaceOpen(st), slots = BW.count(st, 'garden'), outside = BW.canGrowUp(st);
  var broken = st.cells.some(function (c) { return c.broken; });
  var people = st.crew.slice().sort(function (a, b) { return (b.skill === 'grower') - (a.skill === 'grower'); });
  var growers = 0, fixers = 0, cooks = 0, hosts = 0, healers = 0, foragers = 0;
  var low = st.food < st.crew.length * 2;
  people.forEach(function (m) {
    var j;
    if (m.age === 'kid') j = (growers < slots || outside) ? 'grow' : 'learn';
    else if (m.health < 45) j = 'rest';
    else if ((m.skill === 'grower' || growers < slots || (outside && growers < 3)) && (growers < slots || outside)) j = 'grow';
    else if (m.skill === 'fixer' && (broken || BW.has(st, 'workshop')) && fixers < 1) j = 'fix';
    else if (m.skill === 'cook' && cooks < 2) j = 'cook';
    else if (m.skill === 'medic' && healers < 1) j = 'heal';
    else if (m.skill === 'peacemaker' && hosts < 1) j = 'host';
    else if (up && (low || foragers < 1)) j = 'forage';
    else if (up && strat.build) j = 'build';
    else if (broken && fixers < 1) j = 'fix';
    else if (cooks < 2) j = 'cook';
    else j = 'host';
    if (j === 'grow') growers++; if (j === 'fix') fixers++; if (j === 'cook') cooks++; if (j === 'host') hosts++; if (j === 'heal') healers++; if (j === 'forage') foragers++;
    if (!BW.jobOk(st, m, j)) j = 'rest';
    BW.setJob(st, m.id, j);
  });
  if (up && !st.target) { var p = D.PROJECTS.filter(function (x) { return !st.built[x.id]; })[0]; if (p) BW.setTarget(st, p.id); }
}
function play(seed, strat) {
  strat = strat || { crew: 6, scout: true, build: true };
  var sites = D.SITES.map(function (s) { return s.id; });
  var st = BW.newRun({ seed: seed, site: strat.site || sites[seed % sites.length], mode: strat.mode || (seed % 2 ? 'family' : 'strangers'),
    you: { name: 'Bot', skill: strat.skill || 'peacemaker', trait: 'cheerful' } });
  var stats = { decisions: 0, hungry: 0 };
  while (st.phase === 'prep') prepWeek(st, stats, strat);
  while (st.phase === 'day') { answerAll(st, stats, strat); BW.nextDay(st); }
  answerAll(st, stats, strat);
  while (st.phase === 'after') {
    seasonJobs(st, strat); stats.decisions += 2;
    BW.nextSeason(st);
    (stats.tl = stats.tl || []).push([st.season, st.crew.length, st.food + '/' + BW.foodCap(st), st.water + '/' + BW.waterCap(st), 'fu' + st.fuel, 'h' + BW.avg(st, 'health'), 'm' + BW.avg(st, 'mood'), 'hm' + BW.harmony(st), st.report && st.report.lines.join(' ')].join(' '));
    answerAll(st, stats, strat);
  }
  return { st: st, end: st.end, stats: stats };
}
function report(runs, strat) {
  runs = runs || 200;
  var out = { runs: runs, stars: [0, 0, 0, 0], sick: 0, scores: [], crew: 0, left: 0, hungry: 0, decisions: 0, byDisaster: {}, projects: 0, grown: 0 };
  for (var s = 1; s <= runs; s++) {
    var r = play(s, strat);
    out.stars[r.end.stars]++; out.scores.push(r.end.score);
    if (r.end.why === 'sick') out.sick++;
    out.crew += r.st.crew.length; out.left += r.st.left.length; out.hungry += r.st.hungry || 0; out.decisions += r.stats.decisions;
    out.projects += Object.keys(r.st.built).length; out.grown += r.st.grown;
    var d = out.byDisaster[r.st.disaster] = out.byDisaster[r.st.disaster] || { n: 0, score: 0 };
    d.n++; d.score += r.end.score;
  }
  out.scores.sort(function (a, b) { return a - b; });
  var avg = function (x) { return Math.round(x / runs * 10) / 10; };
  Object.keys(out.byDisaster).forEach(function (k) { var d = out.byDisaster[k]; d.score = Math.round(d.score / d.n); });
  return { runs: runs, stars: out.stars, sick: out.sick, min: out.scores[0], median: out.scores[runs >> 1], max: out.scores[runs - 1],
    avgCrew: avg(out.crew), avgLeft: avg(out.left), hungrySeasons: avg(out.hungry), decisions: avg(out.decisions),
    projects: avg(out.projects), grown: avg(out.grown), byDisaster: out.byDisaster };
}
if (require.main === module) {
  var n = +process.argv[2] || 200;
  var good = report(n), careless = report(n, { crew: 6, scout: true, build: true, careless: true });
  console.log(JSON.stringify({ good: good, careless: { stars: careless.stars, median: careless.median, avgLeft: careless.avgLeft, sick: careless.sick } }, null, 1));
}
module.exports = { play: play, report: report, prepWeek: prepWeek, answerAll: answerAll, seasonJobs: seasonJobs };
