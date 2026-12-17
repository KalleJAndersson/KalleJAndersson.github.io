/* Synthesized sound effects (no audio files, so nothing to license or load). */
(function (root) {
  'use strict';
  var ctx = null, master = null, muted = false;
  try { muted = localStorage.getItem('mj.muted') === '1'; } catch (e) { /* storage blocked */ }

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
    g.gain.setValueAtTime(vol || 0.3, t);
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
    click: function () { tone(520, 420, 0.05, 'triangle', 0.15); },
    undo: function () { tone(300, 220, 0.07, 'triangle', 0.12); },
    tick: function () { tone(1200, 1200, 0.03, 'square', 0.04); },
    step: function () { noise(0.06, 0.18, 400 + Math.random() * 200); },
    turn: function () { noise(0.18, 0.12, 1400, 0, 'bandpass'); },
    jump: function () { tone(260, 620, 0.22, 'sine', 0.2); },
    duck: function () { tone(500, 200, 0.2, 'sine', 0.18); },
    climb: function () { [0, 0.12, 0.24].forEach(function (d) { noise(0.08, 0.2, 700, d); }); },
    blade: function () { noise(0.4, 0.2, 3000, 0, 'highpass'); tone(900, 700, 0.4, 'sine', 0.05); },
    hide: function () { tone(700, 180, 0.35, 'sawtooth', 0.08); },
    scare: function () {
      noise(1.1, 0.9, 2600);
      tone(1400, 380, 0.9, 'sawtooth', 0.32);
      tone(1460, 400, 0.9, 'square', 0.18);
      tone(70, 40, 1.0, 'sawtooth', 0.4);
    },
    creep: function () { tone(110, 104, 0.8, 'sawtooth', 0.06); tone(117, 111, 0.8, 'sawtooth', 0.06); },
    baton: function () { tone(880, 1320, 0.12, 'triangle', 0.18); tone(1320, 1760, 0.14, 'triangle', 0.16, 0.12); },
    win: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, f, 0.22, 'triangle', 0.2, i * 0.1); }); },
    toggle: function () {
      muted = !muted;
      try { localStorage.setItem('mj.muted', muted ? '1' : '0'); } catch (e) { /* ignore */ }
      if (ensure()) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    isMuted: function () { return muted; }
  };
})(this);
