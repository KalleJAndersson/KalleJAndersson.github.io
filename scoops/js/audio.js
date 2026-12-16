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
    plop: function (h) { tone(260 + 40 * (h || 0), 140, 0.14, 'sine', 0.35); noise(0.06, 0.15, 600); },
    splat: function () { noise(0.35, 0.45, 500); tone(180, 60, 0.3, 'triangle', 0.2); },
    coin: function () { tone(988, 988, 0.08, 'square', 0.08); tone(1319, 1319, 0.18, 'square', 0.08, 0.07); },
    yay: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, f, 0.16, 'triangle', 0.18, i * 0.07); }); },
    hmm: function () { tone(300, 240, 0.25, 'triangle', 0.18); },
    huff: function () { tone(220, 120, 0.35, 'sawtooth', 0.08); },
    bell: function () { tone(1568, 1500, 0.6, 'sine', 0.2); tone(2093, 2000, 0.5, 'sine', 0.1, 0.02); }
  };
})(this);
