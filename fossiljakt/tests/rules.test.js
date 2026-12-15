/* Run: node fossiljakt/tests/rules.test.js  (no dependencies) */
'use strict';
var assert = require('assert');
var FJ = require('../js/rules.js');
var passed = 0;
function test(name, fn) { fn(); passed++; console.log('ok -', name); }

// a player who sweeps a tool over the whole pit, row by row, until a condition holds
function sweep(site, tool, until, maxPasses) {
  var step = Math.max(1, FJ.TOOLS[tool].r * 0.6), strokes = 0;
  for (var pass = 0; pass < (maxPasses || 40); pass++) {
    for (var y = 0; y < site.H; y += step) {
      for (var x = 0; x < site.W; x += step) {
        if (site.done || until(site, x, y)) continue;
        FJ.applyTool(site, tool, x, y); strokes++;
        if (FJ.isDone(site)) { FJ.finish(site); return strokes; }
      }
    }
  }
  return strokes;
}
function nearBone(site, x, y, r) {
  for (var yy = Math.max(0, Math.floor(y - r)); yy <= Math.min(site.H - 1, y + r); yy++)
    for (var xx = Math.max(0, Math.floor(x - r)); xx <= Math.min(site.W - 1, x + r); xx++)
      if (site.mask[yy * site.W + xx] && !site.exposed[yy * site.W + xx]) return true;
  return false;
}
function coverAt(site, x, y) { return site.depth[Math.min(site.H - 1, Math.floor(y)) * site.W + Math.min(site.W - 1, Math.floor(x))]; }
// careful: stop the spade well above the bone, scrape down to the fine layer, brush the rest
function carefulDig(site) {
  var n = 0;
  n += sweep(site, 'spade', function (s, x, y) { return coverAt(s, x, y) < 1.9; }, 6);
  n += sweep(site, 'scraper', function (s, x, y) { return coverAt(s, x, y) < 0.35 || !nearBone(s, x, y, 7); }, 10);
  n += sweep(site, 'brush', function (s, x, y) { return !nearBone(s, x, y, 3); }, 30);
  return n;
}

test('every fossil has a visible shape that fits inside the pit', function () {
  FJ.FOSSILS.forEach(function (f) {
    var m = FJ.rasterize(f.id, FJ.GRID_W, FJ.GRID_H), n = 0, edge = 0;
    for (var y = 0; y < FJ.GRID_H; y++) for (var x = 0; x < FJ.GRID_W; x++) {
      if (!m[y * FJ.GRID_W + x]) continue;
      n++;
      if (x < 2 || y < 2 || x > FJ.GRID_W - 3 || y > FJ.GRID_H - 3) edge++;
    }
    assert(n > 400, f.id + ' too small: ' + n);
    assert.strictEqual(edge, 0, f.id + ' touches the pit edge');
  });
});

test('four places with four fossils each, all with Swedish and English text', function () {
  assert.strictEqual(FJ.BIOMES.length, 4);
  FJ.BIOMES.forEach(function (b) {
    var fs = FJ.FOSSILS.filter(function (f) { return f.biome === b.id; });
    assert.strictEqual(fs.length, 4, b.id);
    fs.forEach(function (f) { assert(f.name.sv && f.name.en && f.fact.sv && f.fact.en, f.id); });
  });
});

test('same seed gives the same dig site', function () {
  var a = FJ.newSite('ammonite', 5), b = FJ.newSite('ammonite', 5);
  assert.deepStrictEqual(Array.from(a.depth.slice(0, 500)), Array.from(b.depth.slice(0, 500)));
  assert.deepStrictEqual(Array.from(a.rock), Array.from(b.rock));
});

test('a careful dig frees every fossil with three stars', function () {
  FJ.FOSSILS.forEach(function (f, k) {
    var site = FJ.newSite(f.id, 100 + k), strokes = carefulDig(site);
    assert(site.done, f.id + ' not finished, progress ' + FJ.progress(site).toFixed(2));
    assert.strictEqual(FJ.stars(site.condition), 3, f.id + ' condition ' + site.condition.toFixed(1));
    assert(strokes > 150 && strokes < 4000, f.id + ' took ' + strokes + ' strokes');
    console.log('   ' + f.id + ': ' + strokes + ' strokes, condition ' + site.condition.toFixed(0));
  });
});

test('using only the spade gets there fast but breaks the fossil', function () {
  var site = FJ.newSite('femur', 3);
  sweep(site, 'spade', function () { return false; }, 30);
  assert(site.done, 'spade alone should still uncover it');
  assert.strictEqual(FJ.stars(site.condition), 1, 'condition ' + site.condition.toFixed(1));
});

test('the brush never damages bone', function () {
  var site = FJ.newSite('eggs', 9);
  for (var i = 0; i < site.depth.length; i++) site.depth[i] = 0.1;
  sweep(site, 'brush', function () { return false; }, 5);
  assert.strictEqual(site.condition, 100);
});

test('trip spots are spread out and the signal peaks on them', function () {
  for (var seed = 1; seed < 40; seed++) {
    var trip = FJ.planTrip('coast', seed, {}, 0.385, 3);
    assert.strictEqual(trip.spots.length, 3);
    trip.spots.forEach(function (s, i) {
      var sig = FJ.signal(trip, s.x, s.y);
      assert(sig.onTarget && sig.strength > 0.99 && sig.index === i);
      trip.spots.forEach(function (o, j) { if (i !== j) assert(Math.hypot(o.x - s.x, o.y - s.y) >= 0.24); });
    });
  }
});

test('digging off target misses, on target hits, found spots go quiet', function () {
  var trip = FJ.planTrip('ice', 77, {}, 0.385, 3), s = trip.spots[0];
  assert.strictEqual(FJ.tryDig(trip, s.x + 0.12, s.y).hit, false);
  var hit = FJ.tryDig(trip, s.x + 0.02, s.y);
  assert(hit.hit && hit.fossil === s.fossil);
  s.found = true;
  assert(FJ.signal(trip, s.x, s.y).index !== 0);
  assert.strictEqual(FJ.remaining(trip), 2);
});

test('a trip never hides the same fossil twice and favours ones you lack', function () {
  var owned = { ammonite: { count: 3, best: 3 } }, ammo = 0;
  for (var seed = 1; seed < 400; seed++) {
    var ids = FJ.planTrip('coast', seed, owned, 0.385, 3).spots.map(function (s) { return s.fossil; });
    assert.strictEqual(new Set(ids).size, ids.length);
    if (ids.indexOf('ammonite') >= 0) ammo++;
  }
  assert(ammo < 400, 'owned common fossil appears less than always');
});

test('collection counts finds and keeps the best stars', function () {
  var col = {};
  assert(FJ.addToCollection(col, 'leaf', 2).isNew);
  var r = FJ.addToCollection(col, 'leaf', 3);
  assert(!r.isNew && r.better);
  FJ.addToCollection(col, 'leaf', 1);
  assert.deepStrictEqual(col.leaf, { count: 3, best: 3 });
  assert.deepStrictEqual(FJ.biomeProgress(col, 'ice'), { found: 1, total: 4 });
});

console.log(passed + ' tests passed');
