/*
 * All sound is made with Web Audio, no sound files.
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

  function tone(freq, start, dur, type, vol, glide) {
    var c = ensure(); if (!c) return;
    var t = c.currentTime + start;
    var o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (glide) o.frequency.exponentialRampToValueAtTime(glide, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.05);
  }

  function noise(start, dur, freq, vol) {
    var c = ensure(); if (!c) return;
    var t = c.currentTime + start;
    var len = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, len, c.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    src.buffer = buf;
    f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
    g.gain.value = vol || 0.15;
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t);
  }

  var Sound = {
    setOn: function (v) { on = v; if (!v && ctx) ctx.suspend(); },
    isOn: function () { return on; },
    unlock: function () { ensure(); },
    // a little brass hand bell
    bell: function () {
      [0, 0.18].forEach(function (s) {
        tone(1318, s, 0.9, 'sine', 0.16);
        tone(1318 * 2.76, s, 0.4, 'sine', 0.05);
        tone(1318 * 5.4, s, 0.2, 'sine', 0.02);
      });
    },
    bet: function () { tone(660, 0, 0.08, 'triangle', 0.15); tone(990, 0.06, 0.12, 'triangle', 0.12); },
    chip: function () { tone(1200, 0, 0.05, 'square', 0.04); },
    win: function (big) {
      var notes = [523, 659, 784, 1047];
      notes.forEach(function (n, i) { tone(n, i * 0.09, 0.35, 'triangle', 0.16); });
      noise(0.05, big ? 1.4 : 0.8, 1800, big ? 0.12 : 0.07); // the crowd of beetles cheers
      if (big) [1319, 1568, 2093].forEach(function (n, i) { tone(n, 0.45 + i * 0.1, 0.5, 'sine', 0.1); });
    },
    lose: function () { tone(392, 0, 0.25, 'sine', 0.12); tone(330, 0.2, 0.4, 'sine', 0.1); },
    purse: function () { [784, 988, 1175].forEach(function (n, i) { tone(n, i * 0.07, 0.25, 'sine', 0.12); }); },
    hatch: function () { noise(0, 0.08, 3000, 0.15); tone(880, 0.08, 0.15, 'sine', 0.12, 1400); },
    buy: function () { tone(587, 0, 0.12, 'triangle', 0.14); tone(880, 0.08, 0.2, 'triangle', 0.14); },
    fanfare: function () {
      [523, 659, 784, 1047, 784, 1047, 1319].forEach(function (n, i) { tone(n, i * 0.14, 0.5, 'triangle', 0.15); });
      noise(0.2, 2.5, 1500, 0.1);
    }
  };

  root.SnailSound = Sound;
})(this);
