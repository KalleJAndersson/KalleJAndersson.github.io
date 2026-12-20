/* Tiny synthesized sound effects (no audio files to load or license). */
(function (root) {
  'use strict';
  var ctx = null, master = null, muted = false;
  try { muted = localStorage.getItem('scoops.muted') === '1'; } catch (e) { /* storage blocked */ }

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
    for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2);
    var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = buf; f.type = 'lowpass'; f.frequency.value = cutoff || 2000;
    g.gain.value = vol || 0.3;
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t);
  }

  root.SFX = {
    unlock: ensure,
    isMuted: function () { return muted; },
    toggle: function () {
      muted = !muted;
      try { localStorage.setItem('scoops.muted', muted ? '1' : '0'); } catch (e) { /* ignore */ }
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    scoop: function () { noise(0.12, 0.25, 900); },
    // every flavor tub plays its own xylophone note, so kids hear which one they pressed
    note: function (i) { var f = [523, 587, 659, 784, 880, 1047][i % 6]; tone(f, f, 0.35, 'triangle', 0.22); tone(f * 2, f * 2, 0.12, 'sine', 0.08); },
    // a springy boing that climbs as the cone gets taller
    plop: function (h) { var f = 300 + 60 * (h || 0); tone(f, f * 1.9, 0.18, 'sine', 0.3); tone(f * 0.5, f * 0.45, 0.1, 'triangle', 0.15); noise(0.05, 0.12, 700); },
    // splat plus a sliding-whistle "uh-oh"
    splat: function () { noise(0.35, 0.45, 500); tone(900, 200, 0.55, 'sine', 0.18, 0.05); },
    pop: function () { tone(600, 1200, 0.06, 'sine', 0.2); },
    sparkle: function () { [1568, 2093, 2637, 3136].forEach(function (f, i) { tone(f, f, 0.12, 'sine', 0.08, i * 0.05); }); },
    cheer: function () { [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone(f, f, 0.18, 'square', 0.06, i * 0.06); }); noise(0.5, 0.12, 3000, 0.1); },
    drum: function () { for (var i = 0; i < 10; i++) noise(0.05, 0.12 + i * 0.015, 400, i * 0.06); tone(392, 392, 0.2, 'triangle', 0.2, 0.62); tone(784, 784, 0.5, 'triangle', 0.18, 0.72); },
    coin: function () { tone(988, 988, 0.08, 'square', 0.08); tone(1319, 1319, 0.18, 'square', 0.08, 0.07); },
    yay: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, f, 0.16, 'triangle', 0.18, i * 0.07); }); },
    hmm: function () { tone(300, 240, 0.25, 'triangle', 0.18); },
    huff: function () { tone(220, 120, 0.35, 'sawtooth', 0.08); },
    bell: function () { tone(1568, 1500, 0.6, 'sine', 0.2); tone(2093, 2000, 0.5, 'sine', 0.1, 0.02); }
  };
})(this);
