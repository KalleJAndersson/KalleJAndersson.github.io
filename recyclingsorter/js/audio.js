/* Sorted!: all sounds are synthesised with Web Audio, so there are no sound files. */
(function (root) {
  'use strict';
  var ctx = null, master = null, muted = false;

  function ac() {
    if (!ctx) {
      var AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, start, dur, type, vol, slideTo) {
    var c = ac(); if (!c || muted) return;
    var t = c.currentTime + start, o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.3, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
  }

  function noise(start, dur, freq, q, vol) {
    var c = ac(); if (!c || muted) return;
    var len = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime + start;
    src.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q || 1; g.gain.value = vol || 0.4;
    src.connect(f); f.connect(g); g.connect(master); src.start(t);
  }

  var SFX = {
    unlock: function () { ac(); },
    right: function (combo) {
      var base = 520 * Math.pow(1.06, Math.min(12, combo || 0));
      tone(base, 0, 0.09, 'triangle', 0.25); tone(base * 1.5, 0.06, 0.12, 'triangle', 0.22);
      noise(0, 0.12, 300, 0.8, 0.35); // thunk into the bin
    },
    wrong: function () { tone(180, 0, 0.25, 'sawtooth', 0.18, 110); noise(0, 0.15, 200, 0.7, 0.3); },
    coin: function () { tone(1320, 0.05, 0.1, 'square', 0.12); tone(1760, 0.12, 0.25, 'square', 0.1); },
    rinse: function () { noise(0, 0.45, 2400, 0.6, 0.35); noise(0.05, 0.35, 900, 1.2, 0.2); },
    cut: function () { noise(0, 0.05, 4000, 2, 0.5); noise(0.09, 0.05, 3500, 2, 0.5); },
    missed: function () { tone(400, 0, 0.4, 'sine', 0.2, 120); },
    select: function () { tone(880, 0, 0.04, 'sine', 0.08); },
    win: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, i * 0.11, 0.3, 'triangle', 0.25); }); },
    fail: function () { [392, 330, 262].forEach(function (f, i) { tone(f, i * 0.16, 0.35, 'sawtooth', 0.12); }); },
    rule: function () { tone(660, 0, 0.15, 'square', 0.12); tone(660, 0.2, 0.15, 'square', 0.12); tone(880, 0.4, 0.3, 'square', 0.12); },
    setMuted: function (m) { muted = m; },
    isMuted: function () { return muted; }
  };
  root.SFX = SFX;
})(this);
