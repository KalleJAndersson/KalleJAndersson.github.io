/* Living Bridge: tiny Web Audio sounds, no files. */
(function () {
  'use strict';
  var ctx = null, muted = false;
  function ac() {
    if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(f, t0, dur, type, vol, slide) {
    var c = ac(); if (!c || muted) return;
    var o = c.createOscillator(), g = c.createGain(), t = c.currentTime + (t0 || 0);
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.15, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(t0, dur, freq, vol) {
    var c = ac(); if (!c || muted) return;
    var n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime + (t0 || 0);
    s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq || 2000; g.gain.value = vol || 0.3;
    s.connect(f); f.connect(g); g.connect(c.destination); s.start(t);
  }
  window.SFX = {
    setMuted: function (m) { muted = m; },
    grow: function () { tone(330, 0, 0.18, 'triangle', 0.12, 440); tone(495, 0.06, 0.16, 'sine', 0.06); },
    snip: function () { noise(0, 0.06, 4200, 0.35); noise(0.07, 0.05, 3000, 0.25); },
    steer: function () { tone(660, 0, 0.08, 'sine', 0.08); },
    dew: function () { tone(900, 0, 0.18, 'sine', 0.14, 1500); tone(1400, 0.08, 0.2, 'sine', 0.08); },
    shoot: function () { tone(520, 0, 0.1, 'square', 0.03, 700); },
    anchor: function () { tone(196, 0, 0.3, 'triangle', 0.18); tone(294, 0.08, 0.3, 'triangle', 0.12); },
    step: function () { tone(240 + Math.random() * 40, 0, 0.07, 'triangle', 0.06); },
    win: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, i * 0.11, 0.3, 'triangle', 0.13); }); },
    splash: function () { tone(300, 0, 0.3, 'sine', 0.12, 90); noise(0.25, 0.5, 900, 0.4); },
    creak: function () { tone(110, 0, 0.35, 'sawtooth', 0.05, 80); }
  };
})();
