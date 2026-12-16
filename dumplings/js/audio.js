/* Small synthesized sounds (no audio files, nothing to license or load). */
(function (root) {
  'use strict';
  var ctx = null, master = null, muted = false, spoon = null;
  try { muted = localStorage.getItem('pleat.muted') === '1'; } catch (e) { /* storage blocked */ }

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
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function noiseBuffer(c, dur) {
    var buf = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  function noise(dur, vol, type, freq, delay, attack) {
    var c = ensure();
    if (!c || muted) return;
    var t = c.currentTime + (delay || 0);
    var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = noiseBuffer(c, dur);
    f.type = type || 'lowpass'; f.frequency.value = freq || 1500;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.3, t + (attack || 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t);
  }

  root.SFX = {
    unlock: function () { var c = ensure(); if (c && c.state === 'suspended') c.resume(); },
    /* a soft wet squish that loops while the spoon is held */
    spoonStart: function () {
      var c = ensure();
      if (!c || muted || spoon) return;
      var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
      s.buffer = noiseBuffer(c, 1); s.loop = true;
      f.type = 'bandpass'; f.frequency.value = 500; f.Q.value = 3;
      lfo.frequency.value = 6; lg.gain.value = 250; lfo.connect(lg); lg.connect(f.frequency);
      g.gain.value = 0.0001; g.gain.exponentialRampToValueAtTime(0.25, c.currentTime + 0.05);
      s.connect(f); f.connect(g); g.connect(master);
      s.start(); lfo.start();
      spoon = { s: s, g: g, lfo: lfo };
    },
    spoonStop: function () {
      if (!spoon || !ctx) return;
      var sp = spoon; spoon = null;
      sp.g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.08);
      sp.s.stop(ctx.currentTime + 0.1); sp.lfo.stop(ctx.currentTime + 0.1);
      tone(320, 180, 0.12, 'sine', 0.18);
    },
    pinch: function () { tone(520 + Math.random() * 120, 260, 0.09, 'sine', 0.22); noise(0.05, 0.08, 'highpass', 2500); },
    undo: function () { tone(300, 420, 0.08, 'triangle', 0.12); },
    fold: function () { noise(0.25, 0.18, 'lowpass', 900, 0, 0.08); tone(200, 140, 0.2, 'sine', 0.15); },
    plop: function () { tone(260, 110, 0.16, 'sine', 0.28); },
    lid: function () { tone(180, 160, 0.08, 'triangle', 0.25); noise(0.06, 0.15, 'bandpass', 1200); },
    steam: function () { noise(1.6, 0.16, 'highpass', 3000, 0, 0.4); },
    good: function () { tone(660, 660, 0.12, 'triangle', 0.15); },
    perfect: function () { [784, 988, 1319].forEach(function (f, i) { tone(f, f, 0.18, 'triangle', 0.14, i * 0.06); }); },
    burst: function () { noise(0.3, 0.4, 'lowpass', 700); tone(220, 60, 0.25, 'sine', 0.3); },
    coin: function () { tone(988, 988, 0.05, 'square', 0.06); tone(1319, 1319, 0.12, 'square', 0.06, 0.05); },
    click: function () { tone(500, 400, 0.05, 'triangle', 0.12); },
    sad: function () { [440, 370, 294].forEach(function (f, i) { tone(f, f * 0.97, 0.3, 'triangle', 0.16, i * 0.18); }); },
    toggle: function () {
      muted = !muted;
      try { localStorage.setItem('pleat.muted', muted ? '1' : '0'); } catch (e) { /* ignore */ }
      if (ensure()) master.gain.value = muted ? 0 : 0.5;
      if (muted && spoon) { spoon.s.stop(); spoon.lfo.stop(); spoon = null; }
      return muted;
    },
    isMuted: function () { return muted; }
  };
})(this);
