/* Sock Line sound effects, synthesized with Web Audio (no audio files to license or load). */
(function (root) {
  'use strict';
  var ctx = null, master = null, muted = false;
  try { muted = localStorage.getItem('sockline.muted') === '1'; } catch (e) { /* storage blocked */ }

  function ensure() {
    if (ctx) return ctx;
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    return ctx;
  }

  function tone(freq, freqEnd, dur, type, vol, delay) {
    var c = ensure();
    if (!c || muted) return;
    var t = c.currentTime + (delay || 0);
    var o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + dur);
    g.gain.setValueAtTime(vol || 0.3, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function noise(dur, vol, cutoff, delay) {
    var c = ensure();
    if (!c || muted) return;
    var t = c.currentTime + (delay || 0);
    var buf = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = buf; f.type = 'lowpass'; f.frequency.value = cutoff || 2000;
    g.gain.value = vol || 0.3;
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t);
  }

  function band(dur, vol, freq, q, delay) {
    var c = ensure();
    if (!c || muted) return;
    var t = c.currentTime + (delay || 0);
    var buf = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < d.length; i++) { var e = i / d.length; d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * e); }
    var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q || 1;
    g.gain.value = vol;
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t);
  }
  var NOTES = [523, 587, 659, 784, 880, 1047];

  root.SFX = {
    unlock: ensure,
    // soft cloth flutter when a sock unrolls
    flip: function () { band(0.14, 0.5, 1400 + Math.random() * 500, 0.8); },
    roll: function () { band(0.18, 0.3, 700, 0.8); },
    // wooden clothespin snapping shut, then a happy note that climbs with the streak
    peg: function (streak) {
      tone(2200, 1500, 0.025, 'square', 0.06); band(0.04, 0.6, 3000, 3, 0.02);
      var n = NOTES[Math.min(NOTES.length - 1, (streak || 1) - 1)];
      tone(n, n, 0.18, 'triangle', 0.18, 0.05); tone(n * 1.5, n * 1.5, 0.22, 'triangle', 0.1, 0.12);
    },
    miss: function () { tone(330, 260, 0.16, 'sine', 0.16); },
    slip: function () { tone(392, 300, 0.18, 'triangle', 0.16); tone(300, 220, 0.25, 'triangle', 0.16, 0.16); },
    gust: function () { band(1.0, 0.45, 500, 0.6); band(0.8, 0.25, 900, 0.7, 0.2); },
    rain: function () { noise(2.2, 0.35, 3000); band(2.0, 0.3, 5000, 0.5, 0.1); },
    woof: function () { tone(320, 170, 0.12, 'sawtooth', 0.12); tone(320, 170, 0.12, 'sawtooth', 0.12, 0.18); },
    meow: function () { tone(700, 1100, 0.12, 'triangle', 0.12); tone(1100, 600, 0.28, 'triangle', 0.12, 0.12); },
    caw: function () { tone(900, 600, 0.12, 'sawtooth', 0.08); tone(900, 600, 0.14, 'sawtooth', 0.08, 0.2); },
    thunder: function () { noise(1.4, 0.5, 300); band(1.0, 0.4, 120, 0.7, 0.05); },
    sun: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, f, 0.3, 'sine', 0.15, i * 0.08); }); },
    star: function (i) { var f = [784, 988, 1175][i] || 1175; tone(f, f, 0.3, 'triangle', 0.18); tone(f * 2, f * 2, 0.2, 'sine', 0.06, 0.03); },
    coin: function () { tone(988, 988, 0.06, 'square', 0.06); tone(1319, 1319, 0.15, 'square', 0.06, 0.06); },
    click: function () { tone(500, 400, 0.05, 'triangle', 0.15); },
    lost: function () { [659, 587, 523, 784].forEach(function (f, i) { tone(f, f, 0.22, 'triangle', 0.15, i * 0.13); }); },
    toggle: function () {
      muted = !muted;
      try { localStorage.setItem('sockline.muted', muted ? '1' : '0'); } catch (e) { /* ignore */ }
      if (ensure()) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    isMuted: function () { return muted; }
  };
})(this);
