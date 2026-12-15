/*
 * Balance bot. Run: node alchemist/tools/sim.js
 *
 * Plays the game with full recipe knowledge (but pays for one failed try per
 * discovery, like a player who mostly reads the riddles right), clicks a few
 * times a second, builds a production chain toward the most valuable recipe
 * it knows and buys whatever helps most. Prints when it reaches milestones.
 */
'use strict';
var R = require('../js/rules.js');

function chainNeeds(id, mult, out) {
  var it = R.ITEM[id];
  if (!it.from) { out.base[id] = (out.base[id] || 0) + mult; return out; }
  out.batches[id] = (out.batches[id] || 0) + mult;
  it.from.forEach(function (f) { chainNeeds(f, mult, out); });
  return out;
}

function bestTarget(s) {
  var best = null, bestScore = 0;
  R.RECIPES.forEach(function (r) {
    if (!s.known[r.id]) return;
    if (r.triple && !s.upgrades.alembic) return;
    var n = chainNeeds(r.id, 1, { base: {}, batches: {} });
    var steps = 0; for (var k in n.batches) steps += n.batches[k];
    var score = R.VALUE[r.id] / steps; // gold per apprentice-batch
    if (score > bestScore) { bestScore = score; best = r.id; }
  });
  return best;
}

function run(opts) {
  opts = opts || {};
  var clicksPerSec = opts.clicks == null ? 3 : opts.clicks;
  var s = R.newState();
  var milestones = {};
  var target = null;
  var log = [];
  var guessed = {};
  function mark(name) { if (milestones[name] == null) { milestones[name] = s.time; log.push([s.time, name]); } }

  for (var t = 0; t < (opts.maxSeconds || 4 * 3600); t++) {
    // clicking: top up the scarcest element
    for (var c = 0; c < clicksPerSec; c++) {
      var low = R.BASE.slice().sort(function (a, b) { return s.stock[a] - s.stock[b]; })[0];
      R.gather(s, low);
    }
    // discovering
    // hand-brew missing ingredients (up to a few brews per second, like a player would)
    var handBrews = 4;
    function ensure(id, n) {
      if (s.stock[id] >= n) return true;
      var it = R.ITEM[id];
      if (!it.from || handBrews <= 0) return false;
      for (var m = 0; m < Math.ceil(n - s.stock[id]) && handBrews > 0; m++) {
        var ok = it.from.every(function (f) { return ensure(f, 1 + it.from.filter(function (g) { return g === f; }).length); });
        if (!ok) return false;
        R.brew(s, it.from); handBrews--;
      }
      return s.stock[id] >= n;
    }
    R.reachable(s).forEach(function (r) {
      var counts = {}; r.from.forEach(function (f) { counts[f] = (counts[f] || 0) + 2; });
      for (var k in counts) if (!ensure(k, counts[k])) return;
      // one wrong guess first: the same ingredients with a base element swapped in
      var wrong = r.from.slice(); wrong[0] = r.from[0] === 'fire' ? 'air' : 'fire';
      if (!guessed[r.id] && !R.recipeFor(wrong) && s.stock[wrong[0]] >= 1) R.brew(s, wrong);
      guessed[r.id] = true;
      var res = R.brew(s, r.from);
      if (res.discovered) mark('discover ' + r.id);
    });

    // re-plan
    var tgt = bestTarget(s);
    if (tgt !== target) {
      target = tgt;
      for (var a in s.apprentices) R.assign(s, a, -s.apprentices[a]);
      for (var as in s.autoSell) R.setAutoSell(s, as, false);
      if (target) R.setAutoSell(s, target, true);
      if (target) {
        var pl = chainNeeds(target, 1, { base: {}, batches: {} });
        while (R.idleApprentices(s) > 0) {
          var w = null, wv = Infinity;
          for (var pid in pl.batches) { var rr = (s.apprentices[pid] || 0) / pl.batches[pid]; if (rr < wv) { wv = rr; w = pid; } }
          R.assign(s, w, 1);
        }
      }
    }
    var plan = target ? chainNeeds(target, 1, { base: {}, batches: {} }) : null;

    // spend
    for (var guard = 0; guard < 20; guard++) {
      var options = [];
      if (!R.upgradeMaxed(s, 'lens') && s.earned > 500) options.push({ c: R.upgradeCost(s, 'lens'), f: function () { R.buyUpgrade(s, 'lens'); } });
      if (!R.upgradeMaxed(s, 'alembic') && R.discoveredCount(s) >= 28) options.push({ c: R.upgradeCost(s, 'alembic'), f: function () { R.buyUpgrade(s, 'alembic'); } });
      ['hands', 'gather', 'stir', 'charm'].forEach(function (u) {
        if (!R.upgradeMaxed(s, u)) options.push({ c: R.upgradeCost(s, u) * (u === 'hands' ? 1 : 1.5), real: R.upgradeCost(s, u), f: function () { R.buyUpgrade(s, u); } });
      });
      if (plan) {
        // apprentices: fill the recipe whose ratio is lowest
        var worst = null, wr = Infinity;
        for (var id in plan.batches) {
          var ratio = (s.apprentices[id] || 0) / plan.batches[id];
          if (ratio < wr) { wr = ratio; worst = id; }
        }
        options.push({ c: R.apprenticeCost(s), f: function () { if (R.hireApprentice(s)) R.assign(s, worst, 1); } });
        // gatherers: enough base for the apprentices
        var per = 1 / R.brewSeconds(s);
        var appr = 0; for (var k in s.apprentices) appr += s.apprentices[k];
        var sets = appr / Object.keys(plan.batches).length;
        R.BASE.forEach(function (b) {
          var needRate = (plan.base[b] || 0) * sets * per;
          if (R.gatherRate(s, b) < needRate * 1.1 || s.gatherers[b] === 0) {
            options.push({ c: R.gathererCost(s, b), f: function () { R.buyGatherer(s, b); } });
          }
        });
      }
      options.sort(function (x, y) { return x.c - y.c; });
      var o = options[0];
      if (!o || s.gold < (o.real || o.c)) break;
      o.f();
    }

    // a player brews by hand early on: one manual brew of the best known step per second
    if (opts.manual !== false && plan) {
      var steps = Object.keys(plan.batches).sort(function (a, b) { return R.VALUE[b] - R.VALUE[a]; });
      for (var i = 0; i < steps.length; i++) {
        var fr = R.ITEM[steps[i]].from, cnt = {};
        fr.forEach(function (f) { cnt[f] = (cnt[f] || 0) + 1; });
        var ok = true; for (var q in cnt) if (s.stock[q] < cnt[q] + 1) ok = false;
        if (ok) { R.brew(s, fr); break; }
      }
    }
    // with no gold to spend, sell base elements beyond a small reserve
    if (s.hired === 0) R.BASE.forEach(function (b) { if (s.stock[b] > 12) R.sell(s, b, s.stock[b] - 12); });
    // sell leftovers that pile up
    if (t % 10 === 0) {
      R.ITEMS.forEach(function (it) {
        if (it.from && s.stock[it.id] > 30 && !(plan && plan.batches[it.id])) R.sell(s, it.id, s.stock[it.id] - 5);
      });
    }

    R.tick(s, 1);
    if (s.earned >= 1000) mark('1k earned');
    if (s.earned >= 15000) mark('15k earned');
    if (s.upgrades.alembic) mark('triple alembic');
    if (s.won) { mark('WIN'); break; }
  }
  return { s: s, milestones: milestones, log: log };
}

if (require.main === module) {
  [3, 0].forEach(function (clicks) {
    var r = run({ clicks: clicks });
    console.log('--- clicks/sec', clicks);
    r.log.forEach(function (l) { console.log((l[0] / 60).toFixed(1).padStart(6) + ' min  ' + l[1]); });
    console.log('final gold', Math.round(r.s.gold), 'earned', Math.round(r.s.earned), 'fails', r.s.fails,
      'apprentices', r.s.hired, 'gatherers', JSON.stringify(r.s.gatherers), 'upgrades', JSON.stringify(r.s.upgrades));
  });
}

module.exports = { run: run };
