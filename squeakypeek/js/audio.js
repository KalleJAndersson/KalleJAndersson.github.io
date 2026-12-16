/* Synthesized sounds (no audio files): squeaks, splashes, dings and a hello. */
(function (root) {
  'use strict';
  var ctx = null, master = null, muted = false, squeak = null;
  try { muted = localStorage.getItem('sp.muted') === '1'; } catch (e) { /* storage blocked */ }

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
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.3, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function noise(dur, freq, vol, delay) {
    var c = ensure();
    if (!c || muted) return;
    var t = c.currentTime + (delay || 0), n = Math.floor(c.sampleRate * dur);
    var buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    src.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.2;
    g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t);
  }

  // The squeegee squeak: one oscillator that runs while you swipe, pitch and
  // loudness follow your speed.
  function squeakStart() {
    var c = ensure();
    if (!c || muted || squeak) return;
    var o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
    o.type = 'sawtooth'; o.frequency.value = 900;
    f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 3;
    g.gain.value = 0;
    o.connect(f); f.connect(g); g.connect(master);
    o.start();
    squeak = { o: o, g: g, f: f };
  }
  function squeakSpeed(v) {
    if (!squeak) return;
    var t = ctx.currentTime, k = Math.min(1, v / 2.5);
    var wob = 1 + Math.sin(t * 60) * 0.06 + (Math.random() - 0.5) * 0.08;
    squeak.o.frequency.setTargetAtTime((700 + 900 * k) * wob, t, 0.02);
    squeak.f.frequency.setTargetAtTime(1400 + 1400 * k, t, 0.03);
    squeak.g.gain.setTargetAtTime(k > 0.05 ? 0.05 + 0.12 * k : 0, t, 0.03);
  }
  function squeakStop() {
    if (!squeak) return;
    var s = squeak, t = ctx.currentTime;
    s.g.gain.setTargetAtTime(0, t, 0.03);
    s.o.stop(t + 0.2);
    squeak = null;
  }

  root.SPAudio = {
    unlock: function () { var c = ensure(); if (c && c.state === 'suspended') c.resume(); },
    squeakStart: squeakStart, squeakSpeed: squeakSpeed, squeakStop: squeakStop,
    splash: function () { noise(0.25, 900, 0.25); },
    dry: function () { tone(500, 300, 0.12, 'triangle', 0.12); },
    right: function () { tone(660, 660, 0.12, 'triangle', 0.25); tone(880, 880, 0.12, 'triangle', 0.25, 0.1); tone(1320, 1320, 0.25, 'triangle', 0.22, 0.2); },
    wrong: function () { tone(330, 180, 0.35, 'square', 0.12); },
    hello: function () { tone(520, 700, 0.15, 'sine', 0.25); tone(700, 520, 0.22, 'sine', 0.25, 0.16); },
    coin: function () { tone(1200, 1800, 0.08, 'square', 0.08); },
    pop: function () { tone(400, 900, 0.08, 'sine', 0.2); },
    isMuted: function () { return muted; },
    toggle: function () {
      muted = !muted;
      if (muted) squeakStop();
      try { localStorage.setItem('sp.muted', muted ? '1' : '0'); } catch (e) { /* ignore */ }
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    }
  };
})(this);
