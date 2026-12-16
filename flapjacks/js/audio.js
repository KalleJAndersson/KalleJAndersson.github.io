/* Tiny synthesized sound effects (no audio files, so nothing to license or load). */
(function (root) {
  'use strict';
  var ctx = null, master = null, muted = false;
  try { muted = localStorage.getItem('fj.muted') === '1'; } catch (e) { /* storage blocked */ }

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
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
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.3, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function noise(dur, vol, cutoff, delay, type) {
    var c = ensure();
    if (!c || muted) return;
    var t = c.currentTime + (delay || 0);
    var buf = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = buf; f.type = type || 'lowpass'; f.frequency.value = cutoff || 2000;
    g.gain.value = vol || 0.3;
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t);
  }

  root.SFX = {
    unlock: ensure,
    flip: function () { noise(0.18, 0.18, 1800, 0, 'bandpass'); tone(320, 620, 0.16, 'sine', 0.12); },
    plop: function () { tone(220, 90, 0.16, 'sine', 0.35); noise(0.08, 0.15, 500); },
    perfect: function (n) {
      var base = 660 * Math.pow(1.122, Math.min(n || 1, 6) - 1);
      tone(base, base, 0.12, 'triangle', 0.2); tone(base * 1.5, base * 1.5, 0.2, 'triangle', 0.16, 0.08);
    },
    miss: function () { tone(500, 140, 0.45, 'sine', 0.2); },
    topple: function () { for (var i = 0; i < 4; i++) tone(200 - i * 30, 70, 0.2, 'sine', 0.3, i * 0.09); noise(0.5, 0.25, 400); },
    served: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, f, 0.22, 'triangle', 0.18, i * 0.1); }); },
    short: function () { [392, 330, 262].forEach(function (f, i) { tone(f, f * 0.97, 0.3, 'triangle', 0.18, i * 0.16); }); },
    coin: function () { tone(988, 988, 0.06, 'square', 0.07); tone(1319, 1319, 0.14, 'square', 0.07, 0.06); },
    click: function () { tone(520, 420, 0.05, 'triangle', 0.15); },
    power: function () { [440, 660, 880].forEach(function (f, i) { tone(f, f * 1.02, 0.15, 'sine', 0.15, i * 0.05); }); },
    thunder: function () { noise(1.4, 0.35, 180); },
    toggle: function () {
      muted = !muted;
      try { localStorage.setItem('fj.muted', muted ? '1' : '0'); } catch (e) { /* ignore */ }
      if (ensure()) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    isMuted: function () { return muted; }
  };
})(this);
