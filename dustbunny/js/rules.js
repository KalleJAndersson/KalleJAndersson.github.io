/* Dust Bunny rules, no DOM. Sizes are radii in centimetres.
 * You are a ball of dust. Roll over smaller things and they stick to you, so you grow.
 * Every place has a cleaner that hunts you and sucks dust off you. Once you are bigger than
 * the cleaner it panics and flees, and eating it opens the next place and gives more time. */
(function (root) {
  'use strict';
  var START_R = 1.5, START_TIME = 60, BONUS_TIME = 25, CAP = 95;
  var BITE = 0.92;      // things up to this share of your own size stick to you
  var GROW = 0.22;      // how much of a thing's area you gain
  var SPEED = 6.4;      // your own radii per second
  // items: [name, size, how common, speed (0 = lies still)]
  var STAGES = [
    { name: 'Under the sofa', hunter: 'robot', hunterName: 'robot vacuum', size: 6.2, items: [
      ['crumb', 0.45, 5], ['pea', 0.55, 3], ['bead', 0.6, 3], ['button', 0.95, 4], ['die', 1, 2], ['coin', 1.2, 4], ['ladybird', 0.9, 2, 1.3], ['clip', 1.4, 3], ['brick', 1.7, 4],
      ['marble', 1.3, 2], ['key', 2.4, 3], ['candy', 1.9, 3], ['crayon', 3, 3], ['toycar', 3.2, 2, 5], ['spoon', 4.2, 3], ['card', 3.8, 3], ['mouse', 3.5, 1, 7], ['sock', 5.4, 4], ['remote', 6.6, 2]] },
    { name: 'The living room', hunter: 'cat', hunterName: 'cat', size: 27, items: [
      ['candy', 1.9, 2], ['key', 2.5, 2], ['brick', 2.2, 2], ['toycar', 3.6, 2, 9], ['mug', 4.6, 4], ['sock', 5.4, 3], ['ball', 6.5, 3], ['plate', 8, 3], ['book', 9, 4], ['slipper', 9, 4],
      ['teddy', 12, 4], ['plant', 13, 4], ['cushion', 17, 4], ['hedgehog', 9, 1, 16], ['guitar', 24, 2], ['stool', 19, 3], ['lamp', 22, 2], ['armchair', 34, 2]] },
    { name: 'The garden', hunter: 'mower', hunterName: 'lawnmower', size: 118, items: [
      ['ball', 9, 3], ['plate', 8, 1], ['flower', 10, 5], ['gnome', 14, 4], ['pot', 16, 4], ['hen', 15, 3, 34], ['can', 20, 3], ['hedgehog', 12, 2, 20], ['cushion', 20, 2], ['bush', 40, 5],
      ['barrow', 45, 3], ['grill', 38, 3], ['kennel', 55, 3], ['bike', 62, 3], ['pool', 88, 3], ['tree', 120, 3]] },
    { name: 'The town', hunter: 'sweeper', hunterName: 'street sweeper', size: 520, items: [
      ['gnome', 26, 1], ['bin', 38, 4], ['bush', 60, 4], ['bike', 66, 3], ['bench', 72, 4], ['hydrant', 30, 3], ['tree', 150, 5], ['car', 180, 5, 420], ['kiosk', 200, 3], ['van', 240, 3, 380],
      ['fountain', 260, 2], ['bus', 390, 3, 330], ['house', 470, 5], ['shop', 540, 3]] },
    { name: 'The whole country', hunter: 'ufo', hunterName: 'giant space vacuum', size: 2300, items: [
      ['tree', 190, 4], ['car', 200, 3, 600], ['bus', 400, 3, 600], ['house', 480, 5], ['shop', 560, 3], ['mill', 640, 3], ['church', 820, 3], ['ship', 950, 2, 700], ['castle', 1300, 3],
      ['hill', 1700, 3], ['stadium', 2100, 2], ['mountain', 3000, 3]] }
  ];

  function pick(list, rnd, weight) {
    var sum = 0, i; for (i = 0; i < list.length; i++) sum += weight(list[i]);
    var at = rnd() * sum; for (i = 0; i < list.length; i++) { at -= weight(list[i]); if (at < 0) return list[i]; }
    return list[list.length - 1];
  }
  // view: half the width and height that are on screen, in the player's own radii
  function newRun(opts) {
    opts = opts || {};
    var run = { x: 0, y: 0, r: START_R, vx: 0, vy: 0, stage: 0, time: START_TIME, t: 0, score: 0, combo: 0, comboT: 0, eaten: 0, safe: 0, items: [], hunter: null, over: false, won: false,
      biggest: START_R, events: [], rnd: opts.rnd || Math.random, view: opts.view || { w: 6.5, h: 13 } };
    fill(run, true); newHunter(run, 9);
    return run;
  }
  function newHunter(run, wait) {
    var s = STAGES[run.stage], a = run.rnd() * 6.28, d = far(run);
    run.hunter = { kind: s.hunter, r: s.size, x: run.x + Math.cos(a) * d, y: run.y + Math.sin(a) * d, dx: 0, dy: 0, a: a, mode: 'wait', t: wait, flee: false };
  }
  function far(run) { return Math.hypot(run.view.w, run.view.h) * run.r * 1.15 + STAGES[run.stage].size; }
  function spawn(run, inside) {
    var s = STAGES[run.stage], v = run.view, X = v.w * 1.55 * run.r, Y = v.h * 1.35 * run.r, x, y, tries = 0;
    // Mostly things you can eat now, some for soon, and a few that are in the way.
    var it = pick(s.items, run.rnd, function (i) { var k = i[1] / run.r; return k < 0.12 ? 0 : i[2] * (k < 0.22 ? 0.5 : k < BITE ? 2.4 : k < 1.6 ? 0.8 : k < 3 ? 0.3 : 0); });
    var r = it[1] * (0.88 + run.rnd() * 0.24);
    do {
      x = (run.rnd() * 2 - 1) * X; y = (run.rnd() * 2 - 1) * Y;
      if (++tries > 12) return;
    } while ((!inside && Math.abs(x) < v.w * run.r * 1.08 + r && Math.abs(y) < v.h * run.r * 1.08 + r) || (inside && Math.hypot(x, y) < run.r * 2.5 + r) || crowded(run, run.x + x, run.y + y, r));
    var a = run.rnd() * 6.28, sp = it[3] || 0;
    run.items.push({ kind: it[0], r: r, x: run.x + x, y: run.y + y, a: a, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, sp: sp, born: inside ? 1 : 0 });
  }
  function crowded(run, x, y, r) {
    return run.items.some(function (o) { var d = o.r + r; return (o.x - x) * (o.x - x) + (o.y - y) * (o.y - y) < d * d * 0.9; });
  }
  function target(run) { return Math.min(95, Math.round(run.view.w * run.view.h * 0.62)); }
  function fill(run, inside) { for (var i = 0, n = target(run) * 2; i < n && run.items.length < target(run); i++) spawn(run, inside); }

  function edible(run, r) { return r <= run.r * BITE; }
  function step(run, dt, ix, iy) {
    if (run.over) return;
    run.t += dt; run.time -= dt; run.safe = Math.max(0, run.safe - dt);
    if (run.comboT > 0 && (run.comboT -= dt) <= 0) run.combo = 0;
    if (run.time <= 0) { run.time = 0; run.over = true; run.events.push({ type: 'over' }); return; }
    // you
    var v = SPEED * run.r, ease = Math.min(1, dt * 9);
    run.vx += (ix * v - run.vx) * ease; run.vy += (iy * v - run.vy) * ease;
    run.x += run.vx * dt; run.y += run.vy * dt;
    // things
    var X = run.view.w * 1.75 * run.r, Y = run.view.h * 1.55 * run.r, keep = 0, items = run.items;
    for (var i = 0; i < items.length; i++) {
      var o = items[i];
      o.born = Math.min(1, o.born + dt * 3);
      var dx = o.x - run.x, dy = o.y - run.y, d = Math.hypot(dx, dy) || 0.001;
      if (o.sp) {
        if (edible(run, o.r) && d < run.r * 4) { o.vx += dx / d * o.sp * 4 * dt; o.vy += dy / d * o.sp * 4 * dt; var q = Math.hypot(o.vx, o.vy); if (q > o.sp) { o.vx *= o.sp / q; o.vy *= o.sp / q; } }
        o.x += o.vx * dt; o.y += o.vy * dt; o.a = Math.atan2(o.vy, o.vx);
      }
      if (Math.abs(dx) > X + o.r || Math.abs(dy) > Y + o.r || o.r < run.r * 0.07) continue;
      var touch = run.r + o.r * 0.72;
      if (d < touch) {
        if (edible(run, o.r)) { eat(run, o, dx / d, dy / d); continue; }
        run.x -= dx / d * (touch - d); run.y -= dy / d * (touch - d);        // too big: it stands in the way
      }
      items[keep++] = o;
    }
    items.length = keep;
    for (i = 0; i < 4 && items.length < target(run); i++) spawn(run, false);
    hunt(run, dt);
    run.biggest = Math.max(run.biggest, run.r);
  }
  function eat(run, o, dx, dy) {
    var k = o.r / run.r;
    run.r = Math.sqrt(run.r * run.r + o.r * o.r * GROW);
    run.combo = Math.min(20, run.combo + 1); run.comboT = 1.1; run.eaten++;
    var pts = Math.max(1, Math.round((4 + 30 * k) * (run.stage + 1) * mult(run)));
    run.score += pts;
    run.events.push({ type: 'eat', kind: o.kind, r: o.r, k: k, dx: dx, dy: dy, x: o.x, y: o.y, points: pts });
  }
  function mult(run) { return 1 + Math.floor(run.combo / 5); }

  // The cleaner: waits, comes for you, stops to aim, then rushes. It flees once you are bigger.
  function hunt(run, dt) {
    var h = run.hunter, dx = run.x - h.x, dy = run.y - h.y, d = Math.hypot(dx, dy) || 0.001, me = SPEED * run.r;
    var was = h.flee; h.flee = run.r * BITE >= h.r;
    if (h.flee && !was) { run.events.push({ type: 'flee', kind: h.kind }); h.mode = 'flee'; if (d > far(run)) { h.x = run.x - dx / d * far(run) * 0.8; h.y = run.y - dy / d * far(run) * 0.8; } }
    if (!h.flee && was) { h.mode = 'come'; h.t = 3; }
    h.t -= dt;
    // While it is much bigger than you it keeps to your pace, so a small bunny has a fair chance.
    var sp = 0, tx = dx / d, ty = dy / d;
    if (h.flee) { sp = me * 0.72; tx = -tx; ty = -ty; var w = Math.sin(run.t * 2.1) * 0.7, c = Math.cos(w), s = Math.sin(w), nx = tx * c - ty * s; ty = tx * s + ty * c; tx = nx; if (d > far(run)) sp = 0; }
    else if (h.mode === 'wait') { if (h.t <= 0) { h.mode = 'come'; h.t = 6; run.events.push({ type: 'hunter', kind: h.kind }); } }
    else if (h.mode === 'come') {
      sp = me * (0.6 + run.stage * 0.03);
      if (d > far(run) * 1.3) { h.x = run.x - dx / d * far(run); h.y = run.y - dy / d * far(run); }
      if (d < h.r + run.r * 5 && h.t < 4) { h.mode = 'aim'; h.t = 0.7; h.dx = dx / d; h.dy = dy / d; run.events.push({ type: 'aim' }); }
    } else if (h.mode === 'aim') { if (h.t > 0.25) { h.dx = tx; h.dy = ty; } if (h.t <= 0) { h.mode = 'rush'; h.t = 0.75; } }
    else if (h.mode === 'rush') { sp = me * (1.45 + run.stage * 0.06); tx = h.dx; ty = h.dy; if (h.t <= 0) { h.mode = 'rest'; h.t = 1.8; } }
    else if (h.mode === 'rest') { if (h.t <= 0) { h.mode = 'come'; h.t = 6; } }
    if (sp) {
      h.x += tx * sp * dt; h.y += ty * sp * dt;
      var turn = Math.atan2(ty, tx) - h.a; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); h.a += turn * Math.min(1, dt * 8);
    } else if (h.mode === 'aim') h.a = Math.atan2(h.dy, h.dx);
    if (d < h.r * 0.9 + run.r * 0.85) {
      if (h.flee) swallow(run);
      else if (!run.safe && h.mode !== 'wait') {
        var low = run.stage ? STAGES[run.stage - 1].size * 0.75 : START_R;
        run.r = Math.max(low, run.r * 0.8); run.safe = 2.2; run.combo = 0;
        run.vx = dx / d * me * 2.6; run.vy = dy / d * me * 2.6;
        h.mode = 'rest'; h.t = 2.6;
        run.events.push({ type: 'sucked' });
      }
    }
  }
  function swallow(run) {
    var h = run.hunter, pts = 250 * (run.stage + 1);
    run.r = Math.max(run.r, h.r) * 1.12; run.score += pts;
    run.events.push({ type: 'swallow', kind: h.kind, name: STAGES[run.stage].hunterName, r: h.r, x: h.x, y: h.y, points: pts, last: run.stage === STAGES.length - 1 });
    if (run.stage === STAGES.length - 1) {
      run.score += Math.ceil(run.time) * 50; run.won = run.over = true; run.events.push({ type: 'over' }); return;
    }
    run.stage++; run.time = Math.min(CAP, run.time + BONUS_TIME);
    newHunter(run, 7);
  }

  function size(r) { var d = r * 2; return d < 10 ? d.toFixed(1) + ' cm' : d < 100 ? Math.round(d) + ' cm' : d < 1000 ? (d / 100).toFixed(1) + ' m' : Math.round(d / 100) + ' m'; }

  // A simple player for the title screen and the tests: goes for the best thing nearby.
  function bot(run, skill) {
    var best = null, top = -1, h = run.hunter, hx = run.x - h.x, hy = run.y - h.y, hd = Math.hypot(hx, hy) || 1;
    if (h.flee) return [-hx / hd, -hy / hd];
    if (hd < h.r + run.r * 3.2 * (skill || 1) && h.mode !== 'wait' && h.mode !== 'rest') { var side = h.mode === 'rush' || h.mode === 'aim' ? 1 : 0.3; return norm(hx / hd - hy / hd * side, hy / hd + hx / hd * side); }
    run.items.forEach(function (o) {
      if (!edible(run, o.r)) return;
      var d = Math.hypot(o.x - run.x, o.y - run.y), v = o.r * o.r / (d + run.r);
      if (v > top) { top = v; best = o; }
    });
    return best ? norm(best.x - run.x, best.y - run.y) : [1, 0];
  }
  function norm(x, y) { var d = Math.hypot(x, y) || 1; return [x / d, y / d]; }

  var api = { STAGES: STAGES, START_R: START_R, BITE: BITE, newRun: newRun, step: step, mult: mult, edible: edible, size: size, bot: bot };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(this);
