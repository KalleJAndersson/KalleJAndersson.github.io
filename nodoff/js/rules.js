/* Nod Off: rules with no DOM (node nodoff/tests/rules.test.js).
 *
 * You are asleep on the bus. Your head slowly droops toward the stranger next
 * to you (p goes from 0 = upright to 1 = on their shoulder). Tap to jerk awake.
 * The later you leave it, the more points the nod is worth, but if your head
 * lands, it's over. Tap too early (p < TWITCH) and you just twitch: three
 * twitches and the stranger moves seats. Bumps in the road jolt your head
 * closer, with a warning sign first. Every few nods the bus reaches a stop
 * and someone new (and stranger) sits down.
 */
(function (root) {
  'use strict';

  var TWITCH = 0.3, CLOSE = 0.85, STRIKES = 3, NODS_PER_STOP = 6;
  var BUMP = 0.22, WARN = 0.9;
  var STRANGERS = [
    { face: '🧔', name: 'Gary' }, { face: '👵', name: 'a nice granny' }, { face: '🤖', name: 'a robot' },
    { face: '🧛', name: 'a vampire' }, { face: '🐻', name: 'a bear' }, { face: '🌵', name: 'a cactus' },
    { face: '🤡', name: 'a clown' }, { face: '👮', name: 'a police officer' }, { face: '🦖', name: 'a dinosaur' },
    { face: '🎅', name: 'Santa' }, { face: '🧟', name: 'a zombie' }, { face: '👽', name: 'an alien' }
  ];

  function rng(seed) {
    var a = seed >>> 0 || 1;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function newRun(seed) {
    var r = { rand: rng(seed), t: 0, p: 0, score: 0, nods: 0, combo: 0, strikes: 0, stop: 1, stranger: 0,
      sleepy: 1, awake: 0.6, nextBump: 0, over: false, reason: '', last: null, bumps: 0, closest: 0 };
    r.stranger = Math.floor(r.rand() * STRANGERS.length);
    r.nextBump = 5 + r.rand() * 4;
    newNod(r);
    return r;
  }
  // Each nod sags at its own pace, so it's about watching, not rhythm.
  function newNod(r) { r.sleepy = 0.75 + r.rand() * 0.6; }
  function rate(r) { return Math.min(1.8, 0.45 + r.nods * 0.015) * r.sleepy; }

  function bumpWarning(r) { return !r.over && r.nextBump - r.t <= WARN; }

  function tick(r, dt) {
    if (r.over) return r;
    r.t += dt;
    if (r.awake > 0) r.awake = Math.max(0, r.awake - dt);
    else r.p += rate(r) * (0.25 + r.p * 1.3) * dt;
    if (r.t >= r.nextBump) {
      r.p += BUMP; r.bumps++;
      r.nextBump = r.t + 3.5 + r.rand() * 5 - Math.min(2, r.nods * 0.03);
    }
    if (r.p >= 1) { r.p = 1; r.over = true; r.reason = 'landed'; }
    return r;
  }

  // Tap: jerk awake. Returns what happened, for the game to show.
  function tap(r) {
    if (r.over) return null;
    var p = r.p, res;
    if (p < TWITCH) {
      r.strikes++; r.combo = 0;
      res = { kind: 'twitch', pts: 0 };
      if (r.strikes >= STRIKES) { r.over = true; r.reason = 'moved'; }
    } else {
      r.combo++; r.nods++;
      var pts = Math.round(100 * p * p);
      var close = p >= CLOSE;
      if (close) pts *= 2;
      pts = Math.round(pts * (1 + Math.min(r.combo, 10) / 10));
      r.score += pts; r.closest = Math.max(r.closest, p);
      res = { kind: close ? 'close' : 'nod', pts: pts };
      if (r.nods % NODS_PER_STOP === 0) {
        r.stop++; r.strikes = Math.max(0, r.strikes - 1);
        var next; do { next = Math.floor(r.rand() * STRANGERS.length); } while (next === r.stranger);
        r.stranger = next; res.newStop = true;
      }
    }
    r.p = 0; r.awake = 0.35 + r.rand() * 0.5;
    newNod(r);
    r.last = res;
    return res;
  }

  function freshSave() { return { best: 0, bestStop: 1, plays: 0 }; }
  function finishRun(save, r) {
    save.plays++;
    var isBest = r.score > save.best;
    save.best = Math.max(save.best, r.score);
    save.bestStop = Math.max(save.bestStop, r.stop);
    return isBest;
  }

  var api = { TWITCH: TWITCH, CLOSE: CLOSE, STRIKES: STRIKES, NODS_PER_STOP: NODS_PER_STOP, BUMP: BUMP, WARN: WARN,
    STRANGERS: STRANGERS, rng: rng, newRun: newRun, tick: tick, tap: tap, rate: rate, bumpWarning: bumpWarning,
    freshSave: freshSave, finishRun: finishRun };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Rules = api;
})(this);
