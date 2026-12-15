/* Tiny synthesized sound effects (no audio files, so nothing to license or load). */
(function (root) {
  'use strict';
  var ctx = null, master = null, muted = false;
  try { muted = localStorage.getItem('cc.muted') === '1'; } catch (e) { /* storage blocked */ }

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

  root.SFX = {
    unlock: ensure,
    pluck: function () { tone(700 + Math.random() * 300, 1400, 0.07, 'sine', 0.18); },
    whoosh: function () { noise(0.35, 0.25, 900); },
    swish: function () { [660, 880, 1320].forEach(function (f, i) { tone(f, f * 1.01, 0.25, 'triangle', 0.2, i * 0.07); }); },
    plop: function () { tone(300, 120, 0.18, 'sine', 0.3); },
    splat: function () { noise(0.4, 0.5, 600); tone(160, 50, 0.3, 'square', 0.12); },
    coin: function () { tone(988, 988, 0.06, 'square', 0.08); tone(1319, 1319, 0.15, 'square', 0.08, 0.06); },
    click: function () { tone(500, 400, 0.05, 'triangle', 0.15); },
    lose: function () { [400, 300, 200].forEach(function (f, i) { tone(f, f * 0.95, 0.3, 'triangle', 0.2, i * 0.18); }); },
    toggle: function () {
      muted = !muted;
      try { localStorage.setItem('cc.muted', muted ? '1' : '0'); } catch (e) { /* ignore */ }
      if (ensure()) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    isMuted: function () { return muted; }
  };
})(this);
