/* Hedgelight rules: no DOM, so Node can test and simulate it.
   A hedgehog with a lantern keeps the night's gloom moths away until dawn. */
(function (root) {
  'use strict';

  var DT = 1 / 60;           // fixed step, so the same seed and input play the same
  var NIGHT = 180;           // seconds until dawn
  var BOSS_AT = 120;
  var SPAWN_R = 430;         // enemies appear on a ring this far from the hedgehog
  var MORNING = 6;           // endless: seconds of daylight and calm before the next night
  var CROWD = 260;           // endless: never more foes than this at once, so phones keep up
  var FAR = 720;             // stragglers further than this are moved back ahead

  var ENEMIES = {
    moth:   { hp: 12,  spd: 52, r: 10, xp: 1, dmg: 1 },
    wisp:   { hp: 6,   spd: 96, r: 7,  xp: 1, dmg: 1 },
    beetle: { hp: 60,  spd: 34, r: 16, xp: 4, dmg: 1 },
    boss:   { hp: 1400, spd: 44, r: 38, xp: 40, dmg: 2 }
  };

  // Weapons fire by themselves; passives tweak the hedgehog. Five levels each.
  var UPGRADES = {
    spark:  { kind: 'weapon', name: 'Lantern spark', icon: '✨', desc: ['Shoots the nearest moth', 'More damage', 'Two sparks', 'Sparks pass through one', 'Three sparks'] },
    glow:   { kind: 'weapon', name: 'Warm glow', icon: '🔆', desc: ['Burns moths that come close', 'Wider glow', 'Hotter glow', 'Wider glow', 'Hottest glow'] },
    flies:  { kind: 'weapon', name: 'Firefly friends', icon: '🪲', desc: ['Two fireflies circle you', 'Three fireflies', 'Brighter bites', 'Four fireflies', 'Five fireflies'] },
    ember:  { kind: 'weapon', name: 'Ember ring', icon: '🔥', desc: ['A ring of fire every few seconds', 'Wider ring', 'More often', 'Bigger burn', 'Huge ring'] },
    paws:   { kind: 'passive', name: 'Quick paws', icon: '🐾', desc: ['Move 12% faster'] },
    quills: { kind: 'passive', name: 'Thick quills', icon: '🦔', desc: ['+1 heart and heal 1'] },
    dew:    { kind: 'passive', name: 'Dew magnet', icon: '💧', desc: ['Pull dewdrops from further away'] },
    wick:   { kind: 'passive', name: 'Bright wick', icon: '🕯️', desc: ['Everything fires 8% sooner'] },
    coals:  { kind: 'passive', name: 'Hot coals', icon: '♨️', desc: ['15% more damage'] }
  };
  // Endless nights only, once fewer than three upgrades are left. These never run out.
  var EXTRAS = {
    flame: { icon: '🏮', name: 'Brighter flame', desc: '10% more damage' },
    snack: { icon: '🍓', name: 'Midnight snack', desc: 'Heal 2 hearts' },
    heart: { icon: '❤️', name: 'Big heart', desc: '+1 heart' }
  };
  var MAX_LEVEL = 5;

  function seedOf(str) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h || 1;
  }
  function rand(g) { // mulberry32, state kept in g.rng so a run is plain data
    var t = (g.rng = (g.rng + 0x6D2B79F5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function newRun(seed, endless) {
    return {
      endless: !!endless, nights: 0, bonus: 0, flame: 0, // nights = dawns reached in an endless run
      seed: seed, rng: seed >>> 0, t: 0, spawnT: 1, bossDone: false,
      p: { x: 0, y: 0, hp: 5, maxHp: 5, inv: 0, face: 1 },
      lv: { spark: 1 }, level: 1, xp: 0, xpNext: 5, offer: null, queued: 0,
      cd: { spark: 0.5, ember: 2 }, flyAngle: 0,
      foes: [], drops: [], shots: [], fx: [],
      kills: 0, dew: 0, over: false, won: false, nextId: 1
    };
  }

  function lvl(g, k) { return g.lv[k] || 0; }
  function dmgMul(g) { return (1 + 0.15 * lvl(g, 'coals')) * (1 + 0.1 * g.flame); }
  function cdMul(g) { return Math.pow(0.92, lvl(g, 'wick')); }
  function speed(g) { return 118 * (1 + 0.12 * lvl(g, 'paws')); }
  function magnet(g) { return 80 * (1 + 0.4 * lvl(g, 'dew')); }
  function glowR(g) { var l = lvl(g, 'glow'); return l ? 46 + 9 * l + (l >= 4 ? 8 : 0) : 0; }
  function glowDps(g) { var l = lvl(g, 'glow'); return l ? (10 + 7 * l) * dmgMul(g) : 0; }
  function flyCount(g) { var l = lvl(g, 'flies'); return l ? [0, 2, 3, 3, 4, 5][l] : 0; }
  function emberR(g) { var l = lvl(g, 'ember'); return 86 + 16 * l + (l >= 5 ? 30 : 0); }
  function xpFor(level) { return 3 + Math.round(level * 2 + level * level * 0.12); }

  // Endless: how far into the current night we are, and how strong the gloom has grown.
  function nightT(g) { return g.t - g.nights * NIGHT; }
  function waveT(g) { return g.nights ? 80 + nightT(g) * 0.6 + g.nights * 30 : g.t; } // each night starts calmer and ends fuller
  function toughness(g) { return g.nights ? (1 + g.t / 160) * Math.pow(1.6, (g.t - NIGHT) / NIGHT) : 1 + g.t / 160; }

  function spawn(g, type, ang) {
    var base = ENEMIES[type];
    if (ang === undefined) ang = rand(g) * Math.PI * 2;
    var hpMul = toughness(g);
    var f = { id: g.nextId++, type: type, x: g.p.x + Math.cos(ang) * SPAWN_R, y: g.p.y + Math.sin(ang) * SPAWN_R,
      hp: base.hp * (type === 'boss' ? (g.nights ? hpMul / 1.75 : 1) : hpMul), r: base.r, spd: base.spd * (1 + (g.nights ? 0.2 + (g.t - NIGHT) / 1500 : g.t / 900)), hit: 0, kx: 0, ky: 0 };
    f.max = f.hp;
    g.foes.push(f);
    return f;
  }

  function spawnWave(g) {
    if (g.endless && g.foes.length > CROWD) return;
    var t = waveT(g);
    var n = 1 + Math.floor(t / 70);
    for (var i = 0; i < n; i++) spawn(g, 'moth');
    if (t > 35 && rand(g) < 0.35) { // a little swarm of wisps from one side
      var a = rand(g) * Math.PI * 2;
      for (var j = 0; j < 3 + Math.floor(t / 60); j++) spawn(g, 'wisp', a + (rand(g) - 0.5) * 0.5);
    }
    if (t > 65 && rand(g) < 0.12 + t / 1500) spawn(g, 'beetle');
    if (t > 160 && rand(g) < 0.4) for (var k = 0; k < 2; k++) spawn(g, 'moth'); // the darkest hour
  }
  function spawnGap(t) { return Math.max(0.42, 1.1 - t * 0.004); }

  function hurtFoe(g, f, d) {
    if (f.hp <= 0) return;
    f.hp -= d; f.hit = 0.12;
    if (f.hp <= 0) {
      g.kills++;
      var base = ENEMIES[f.type];
      if (f.type === 'boss') { g.fx.push({ k: 'boss', x: f.x, y: f.y }); for (var i = 0; i < 12; i++) dropAt(g, f.x + (rand(g) - .5) * 80, f.y + (rand(g) - .5) * 80, 'dew', 4); dropAt(g, f.x, f.y, 'berry', 2); }
      else if (rand(g) < 0.012) dropAt(g, f.x, f.y, 'berry', 1);
      else dropAt(g, f.x, f.y, 'dew', base.xp);
      g.fx.push({ k: 'pop', x: f.x, y: f.y, type: f.type });
    }
  }
  function dropAt(g, x, y, kind, v) {
    if (g.drops.length > 260 && kind === 'dew') { g.drops[0].v += v; return; } // fold in, keep it cheap
    g.drops.push({ x: x, y: y, kind: kind, v: v, pull: false });
  }

  function nearest(g, x, y, skip) {
    var best = null, bd = 1e12;
    for (var i = 0; i < g.foes.length; i++) {
      var f = g.foes[i];
      if (f.hp <= 0 || (skip && skip[f.id])) continue;
      var d = (f.x - x) * (f.x - x) + (f.y - y) * (f.y - y);
      if (d < bd) { bd = d; best = f; }
    }
    return best;
  }

  function fireSpark(g) {
    var l = lvl(g, 'spark');
    var n = l >= 5 ? 3 : l >= 3 ? 2 : 1, skip = {};
    for (var i = 0; i < n; i++) {
      var f = nearest(g, g.p.x, g.p.y, skip);
      if (!f) break;
      skip[f.id] = 1;
      var dx = f.x - g.p.x, dy = f.y - g.p.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
      if (d > 380) break;
      g.shots.push({ x: g.p.x, y: g.p.y, vx: dx / d * 340, vy: dy / d * 340, life: 1.3,
        dmg: (12 + (l >= 2 ? 6 : 0) + (l >= 4 ? 4 : 0)) * dmgMul(g), pierce: l >= 4 ? 1 : 0, hitIds: {} });
    }
  }

  // input: {x, y} direction, length 0..1
  function step(g, input) {
    if (g.over || g.offer) return;
    var p = g.p;
    g.t += DT;
    if (g.endless) { if (nightT(g) >= NIGHT) morning(g); }
    else if (g.t >= NIGHT) { g.t = NIGHT; g.over = true; g.won = true; g.fx.push({ k: 'dawn' }); return; }

    // move
    var ix = input ? input.x : 0, iy = input ? input.y : 0, m = Math.sqrt(ix * ix + iy * iy);
    if (m > 1) { ix /= m; iy /= m; }
    p.x += ix * speed(g) * DT; p.y += iy * speed(g) * DT;
    if (Math.abs(ix) > 0.1) p.face = ix > 0 ? 1 : -1;
    if (p.inv > 0) p.inv -= DT;

    // spawn
    g.spawnT -= DT;
    if (g.spawnT <= 0) { spawnWave(g); g.spawnT += spawnGap(waveT(g)); }
    if (!g.bossDone && nightT(g) >= BOSS_AT) { g.bossDone = true; for (var b = 0; b < 1 + Math.floor(g.nights / 2); b++) spawn(g, 'boss'); g.fx.push({ k: 'bossIn' }); }

    // weapons
    g.cd.spark -= DT;
    if (g.cd.spark <= 0) { fireSpark(g); g.cd.spark = 0.7 * cdMul(g); }
    if (lvl(g, 'ember')) {
      g.cd.ember -= DT;
      if (g.cd.ember <= 0) {
        var er = emberR(g), ed = (18 + 9 * lvl(g, 'ember')) * dmgMul(g) * (lvl(g, 'ember') >= 4 ? 1.4 : 1);
        g.foes.forEach(function (f) {
          var dx = f.x - p.x, dy = f.y - p.y, d = Math.sqrt(dx * dx + dy * dy);
          if (d < er + f.r) { hurtFoe(g, f, ed); if (f.type !== 'boss') { f.kx += dx / (d || 1) * 220; f.ky += dy / (d || 1) * 220; } }
        });
        g.fx.push({ k: 'ember', x: p.x, y: p.y, r: er });
        g.cd.ember = (3.4 - (lvl(g, 'ember') >= 3 ? 0.8 : 0)) * cdMul(g);
      }
    }
    var gr = glowR(g), gd = glowDps(g) * DT;
    var fc = flyCount(g), fr = 64, fd = (7 + 4 * lvl(g, 'flies') + (lvl(g, 'flies') >= 3 ? 5 : 0)) * dmgMul(g);
    g.flyAngle += DT * 3.2 / Math.sqrt(cdMul(g));
    var flies = [];
    for (var q = 0; q < fc; q++) { var a = g.flyAngle + q * Math.PI * 2 / fc; flies.push([p.x + Math.cos(a) * fr, p.y + Math.sin(a) * fr]); }

    // shots
    for (var s = g.shots.length - 1; s >= 0; s--) {
      var sh = g.shots[s];
      sh.x += sh.vx * DT; sh.y += sh.vy * DT; sh.life -= DT;
      for (var i = 0; i < g.foes.length && sh.life > 0; i++) {
        var f = g.foes[i];
        if (f.hp <= 0 || sh.hitIds[f.id]) continue;
        if ((f.x - sh.x) * (f.x - sh.x) + (f.y - sh.y) * (f.y - sh.y) < (f.r + 4) * (f.r + 4)) {
          hurtFoe(g, f, sh.dmg); sh.hitIds[f.id] = 1;
          if (sh.pierce-- <= 0) sh.life = 0;
        }
      }
      if (sh.life <= 0) g.shots.splice(s, 1);
    }

    // foes: chase, take glow and firefly damage, hurt the hedgehog
    for (var j = 0; j < g.foes.length; j++) {
      var e = g.foes[j];
      if (e.hp <= 0) continue;
      var dx = p.x - e.x, dy = p.y - e.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
      if (d > FAR) { var na = Math.atan2(iy || rand(g) - .5, ix || rand(g) - .5) + (rand(g) - .5) * 1.4; e.x = p.x + Math.cos(na) * SPAWN_R; e.y = p.y + Math.sin(na) * SPAWN_R; continue; }
      e.x += (dx / d * e.spd + e.kx) * DT; e.y += (dy / d * e.spd + e.ky) * DT;
      e.kx *= 0.88; e.ky *= 0.88;
      if (e.hit > 0) e.hit -= DT;
      if (gr && d < gr + e.r) hurtFoe(g, e, gd);
      if (fc) {
        e.flyCd = (e.flyCd || 0) - DT;
        if (e.flyCd <= 0) for (var k = 0; k < fc; k++) {
          var fx = flies[k][0] - e.x, fy = flies[k][1] - e.y;
          if (fx * fx + fy * fy < (e.r + 7) * (e.r + 7)) { hurtFoe(g, e, fd); e.flyCd = 0.45; e.kx -= fx * 3; e.ky -= fy * 3; break; }
        }
      }
      if (e.hp > 0 && d < e.r + 11 && p.inv <= 0) {
        p.hp -= ENEMIES[e.type].dmg; p.inv = 1.1;
        g.fx.push({ k: 'ouch' });
        // nudge everything close away so a hit isn't followed by three more
        g.foes.forEach(function (o) { var ox = o.x - p.x, oy = o.y - p.y, od = Math.sqrt(ox * ox + oy * oy) || 1; if (od < 90 && o.type !== 'boss') { o.kx += ox / od * 260; o.ky += oy / od * 260; } });
        if (p.hp <= 0) { p.hp = 0; g.over = true; g.fx.push({ k: 'down' }); return; }
      }
    }
    // keep foes from stacking into one blob
    for (var a1 = 0; a1 < g.foes.length; a1 += 2) {
      var A = g.foes[a1], B = g.foes[(a1 + 7) % g.foes.length];
      if (!B || A === B) continue;
      var sx = A.x - B.x, sy = A.y - B.y, sd = Math.sqrt(sx * sx + sy * sy) || 1, min = A.r + B.r;
      if (sd < min) { var push = (min - sd) / 2 / sd; A.x += sx * push; A.y += sy * push; B.x -= sx * push; B.y -= sy * push; }
    }
    g.foes = g.foes.filter(function (f) { return f.hp > 0; });

    // drops
    var mg = magnet(g);
    for (var di = g.drops.length - 1; di >= 0; di--) {
      var dr = g.drops[di], ddx = p.x - dr.x, ddy = p.y - dr.y, dd = Math.sqrt(ddx * ddx + ddy * ddy) || 1;
      if (dd < mg) dr.pull = true;
      var pv = dr.pull ? 340 : 40; // dew drifts gently toward the lantern, then rushes in
      dr.x += ddx / dd * pv * DT; dr.y += ddy / dd * pv * DT;
      if (dd < 14) {
        g.drops.splice(di, 1);
        if (dr.kind === 'berry') { p.hp = Math.min(p.maxHp, p.hp + dr.v); g.fx.push({ k: 'berry' }); }
        else { g.dew += dr.v; g.xp += dr.v; g.fx.push({ k: 'dew' }); }
      }
    }
    while (g.xp >= g.xpNext) { g.xp -= g.xpNext; g.level++; g.xpNext = xpFor(g.level); g.queued++; }
    if (g.queued && !g.offer) openOffer(g);
  }

  // Endless: dawn burns the gloom away, heals a heart and pays the same bonus as winning a night. Then it gets dark again.
  function morning(g) {
    g.bonus += dawnBonus(g);
    g.nights++;
    g.p.hp = Math.min(g.p.maxHp, g.p.hp + 1);
    g.foes.forEach(function (f) { g.fx.push({ k: 'pop', x: f.x, y: f.y, type: f.type }); if (f.type !== 'boss') dropAt(g, f.x, f.y, 'dew', ENEMIES[f.type].xp); });
    g.foes = [];
    g.spawnT = MORNING; g.bossDone = false;
    g.fx.push({ k: 'morning' });
  }
  // A night that was won can go on as an endless one.
  function goOn(g) { g.over = g.won = false; g.endless = true; morning(g); }
  function dawnBonus(g) { return 1500 + g.p.hp * 200; }

  function canTake(g, k) { return lvl(g, k) < MAX_LEVEL; }
  function openOffer(g) {
    var pool = Object.keys(UPGRADES).filter(function (k) { return canTake(g, k); });
    var pick = [];
    while (pick.length < 3 && pool.length) pick.push(pool.splice(Math.floor(rand(g) * pool.length), 1)[0]);
    if (g.endless) ['flame', 'snack', 'heart'].forEach(function (k) { if (pick.length < 3) pick.push(k); });
    if (!pick.length) pick = ['snack'];
    g.offer = pick;
    g.queued--;
  }
  function offerText(g, k) {
    if (EXTRAS[k]) return { icon: EXTRAS[k].icon, name: EXTRAS[k].name, desc: EXTRAS[k].desc, level: 0 };
    var u = UPGRADES[k], l = lvl(g, k);
    return { icon: u.icon, name: u.name, desc: u.kind === 'weapon' ? u.desc[l] : u.desc[0], level: l + 1, isNew: l === 0 };
  }
  function choose(g, i) {
    if (!g.offer) return;
    var k = g.offer[i];
    if (k === 'snack') g.p.hp = Math.min(g.p.maxHp, g.p.hp + 2);
    else if (k === 'flame') g.flame++;
    else if (k === 'heart') { g.p.maxHp++; g.p.hp++; }
    else {
      g.lv[k] = lvl(g, k) + 1;
      if (k === 'quills') { g.p.maxHp++; g.p.hp = Math.min(g.p.maxHp, g.p.hp + 1); }
    }
    g.offer = null;
    if (g.queued) openOffer(g);
  }

  function score(g) { return g.kills * 10 + g.dew * 2 + Math.floor(g.t) * 5 + g.bonus + (g.won ? dawnBonus(g) : 0); }

  // ---- dates, daily night and streaks ----
  function dateKey(d) {
    function two(n) { return (n < 10 ? '0' : '') + n; }
    return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate());
  }
  function daysBetween(a, b) {
    var pa = a.split('-').map(Number), pb = b.split('-').map(Number);
    return Math.round((Date.UTC(pb[0], pb[1] - 1, pb[2]) - Date.UTC(pa[0], pa[1] - 1, pa[2])) / 86400000);
  }
  function dailySeed(key) { return seedOf('hedgelight-' + key); }
  // '2026-12-25' -> '25 Dec'
  function dateLabel(key) { var p = key.split('-'); return +p[2] + ' ' + 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[p[1] - 1]; }

  function newSave() {
    return { best: 0, runs: 0, dawns: 0, sound: true, daily: { last: '', streak: 0, bestStreak: 0, scores: {}, done: {} } };
  }
  // Grace day: a streak survives one missed day, at most once a week.
  function graceGap(a, b) {
    var pa = String(a).split('-').map(Number), pb = String(b).split('-').map(Number);
    return Math.round((Date.UTC(pb[0], pb[1] - 1, pb[2]) - Date.UTC(pa[0], pa[1] - 1, pa[2])) / 86400000);
  }
  function graceOk(last, graceAt, key) {
    return !!last && graceGap(last, key) === 2 && (!graceAt || graceGap(graceAt, key) >= 7);
  }

  // Reaching dawn on the daily night keeps the streak. Retries are free.
  function finishDaily(s, key, won, sc) {
    var d = s.daily;
    d.scores[key] = Math.max(d.scores[key] || 0, sc);
    if (!won || d.done[key]) return { streak: d.streak, newlyDone: false };
    var gap = d.last ? daysBetween(d.last, key) : 99;
    var grace = graceOk(d.last, d.graceAt, key);
    if (grace) d.graceAt = key;
    d.streak = gap === 1 || grace ? d.streak + 1 : 1;
    d.bestStreak = Math.max(d.bestStreak, d.streak);
    d.last = key; d.done[key] = true;
    return { streak: d.streak, newlyDone: true };
  }
  function streakAlive(s, key) {
    if (!s.daily.last) return false;
    var gap = daysBetween(s.daily.last, key);
    return gap === 0 || gap === 1 || graceOk(s.daily.last, s.daily.graceAt, key);
  }
  function shownStreak(s, key) { return streakAlive(s, key) ? s.daily.streak : 0; }

  function clock(t) { var s = Math.floor(t); return Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60); }
  function shareText(key, g, streak) {
    var build = Object.keys(g.lv).map(function (k) { return UPGRADES[k].icon + g.lv[k]; }).join(' ');
    var hearts = !g.won ? '' : g.p.hp > 8 ? '❤️×' + g.p.hp : '❤️'.repeat(g.p.hp);
    return 'Hedgelight ' + dateLabel(key) + '\n' +
      (g.won ? '🌅 Made it to dawn ' + hearts : '🌑 Lost the light at ' + clock(g.t)) + '\n' +
      '🦋 ' + g.kills + ' moths · ' + score(g) + ' pts' + (streak ? ' · 🔥' + streak : '') + '\n' +
      build + '\nkallejandersson.github.io/hedgelight/';
  }

  var api = {
    DT: DT, NIGHT: NIGHT, MORNING: MORNING, BOSS_AT: BOSS_AT, ENEMIES: ENEMIES, UPGRADES: UPGRADES, MAX_LEVEL: MAX_LEVEL,
    seedOf: seedOf, newRun: newRun, step: step, goOn: goOn, nightT: nightT, choose: choose, offerText: offerText, score: score,
    glowR: glowR, emberR: emberR, flyCount: flyCount, magnet: magnet, xpFor: xpFor, clock: clock,
    dateKey: dateKey, daysBetween: daysBetween, graceOk: graceOk, dailySeed: dailySeed, dateLabel: dateLabel,
    newSave: newSave, finishDaily: finishDaily, streakAlive: streakAlive, shownStreak: shownStreak, shareText: shareText
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HL = api;
})(this);
