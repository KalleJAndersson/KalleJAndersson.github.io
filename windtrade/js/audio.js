/*
 * All sound, synthesized with Web Audio (no sound files): the auction bell,
 * coins for a winning bell, a soft thump for a losing one, a pluck for each
 * bloom sold and a long low fall when the market breaks.
 */
(function (root) {
  'use strict';

  var ctx = null, master = null, on = true;

  function ensure() {
    if (!on) return null;
    if (!ctx) {
      var AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, start, dur, type, gain, endFreq) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, start);
    if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, start + dur);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(gain, start + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g); g.connect(master);
    o.start(start); o.stop(start + dur + 0.05);
  }

  var Audio = {
    setOn: function (v) { on = v; if (!v && ctx) ctx.suspend(); if (v && ctx) ctx.resume(); },
    isOn: function () { return on; },
    unlock: function () { ensure(); },

    // A small brass hand bell: a few inharmonic partials.
    bell: function () {
      if (!ensure()) return;
      var t = ctx.currentTime;
      [1, 2.4, 3.9, 5.4].forEach(function (p, i) { tone(660 * p, t, 1.4 / (i + 1), 'sine', 0.12 / (i + 1)); });
    },

    pluck: function () {
      if (!ensure()) return;
      var t = ctx.currentTime, f = 520 + Math.random() * 180;
      tone(f, t, 0.18, 'triangle', 0.08);
      tone(f * 1.5, t + 0.02, 0.12, 'sine', 0.04);
    },

    coins: function (n) {
      if (!ensure()) return;
      var t = ctx.currentTime;
      for (var i = 0; i < Math.min(6, n || 3); i++) {
        var s = t + i * 0.06 + Math.random() * 0.02;
        tone(2200 + Math.random() * 900, s, 0.09, 'square', 0.025);
        tone(3400 + Math.random() * 600, s + 0.01, 0.07, 'sine', 0.03);
      }
    },

    thump: function () {
      if (!ensure()) return;
      tone(140, ctx.currentTime, 0.25, 'sine', 0.18, 70);
    },

    buy: function () {
      if (!ensure()) return;
      var t = ctx.currentTime;
      tone(392, t, 0.12, 'triangle', 0.07);
      tone(523, t + 0.07, 0.16, 'triangle', 0.07);
    },

    crash: function () {
      if (!ensure()) return;
      var t = ctx.currentTime;
      tone(330, t, 2.2, 'sawtooth', 0.06, 55);
      tone(220, t + 0.1, 2.4, 'sine', 0.12, 40);
      [0, 0.5, 1.1].forEach(function (d) { tone(660, t + d, 1.2, 'sine', 0.05); });
    },

    fanfare: function () {
      if (!ensure()) return;
      var t = ctx.currentTime;
      [523, 659, 784, 1047].forEach(function (f, i) { tone(f, t + i * 0.14, 0.6, 'triangle', 0.08); });
    }
  };

  root.WindAudio = Audio;
})(this);
