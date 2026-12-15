/* Synthesized sound effects (no audio files, so nothing to license or load). */
(function (root) {
  'use strict';
  var ctx = null, master = null, muted = false;
  try { muted = localStorage.getItem('mh.muted') === '1'; } catch (e) { /* storage blocked */ }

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

  function out(pan) {
    if (!pan || !ctx.createStereoPanner) return master;
    var p = ctx.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan));
    p.connect(master);
    return p;
  }

  function tone(freq, freqEnd, dur, type, vol, delay, pan) {
    var c = ensure();
    if (!c || muted) return;
    var t = c.currentTime + (delay || 0);
    var o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + dur);
    g.gain.setValueAtTime(vol || 0.3, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(out(pan));
    o.start(t); o.stop(t + dur + 0.02);
  }

  function noise(dur, vol, cutoff, delay, type, pan) {
    var c = ensure();
    if (!c || muted) return;
    var t = c.currentTime + (delay || 0);
    var buf = c.createBuffer(1, Math.max(1, Math.floor(c.sampleRate * dur)), c.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = buf; f.type = type || 'lowpass'; f.frequency.value = cutoff || 2000;
    g.gain.value = vol || 0.3;
    s.connect(f); f.connect(g); g.connect(out(pan));
    s.start(t);
  }

  root.SFX = {
    unlock: ensure,
    click: function () { tone(520, 420, 0.05, 'triangle', 0.15); },
    step: function () { noise(0.04, 0.08, 500 + Math.random() * 200); },
    run: function () { noise(0.07, 0.22, 900 + Math.random() * 300); },
    // a guard's footstep: louder the closer it is, panned left/right
    guardStep: function (dist, pan) {
      var v = Math.max(0, 0.32 - dist * 0.06);
      if (v > 0.01) noise(0.09, v, 260, 0, 'lowpass', pan);
    },
    lightsOut: function () { tone(140, 40, 0.5, 'square', 0.18); noise(0.25, 0.25, 600); },
    flash: function () { tone(2400, 900, 0.25, 'sine', 0.12); noise(0.3, 0.15, 5000, 0, 'highpass'); },
    heard: function (pan) { tone(300, 520, 0.18, 'triangle', 0.16, 0, pan); },
    loot: function () { [0, 0.08, 0.16].forEach(function (d, i) { tone(660 * (1 + i * 0.25), 880 * (1 + i * 0.25), 0.15, 'triangle', 0.16, d); }); },
    gem: function () { tone(1320, 1760, 0.12, 'sine', 0.14); },
    escaped: function () { [0, 0.12, 0.24, 0.4].forEach(function (d, i) { tone([523, 659, 784, 1046][i], [523, 659, 784, 1046][i], 0.3, 'triangle', 0.15, d); }); },
    alarm: function () {
      for (var i = 0; i < 4; i++) { tone(880, 660, 0.22, 'square', 0.12, i * 0.25); }
      noise(0.3, 0.2, 3000);
    },
    tickTock: function () { tone(1500, 1500, 0.03, 'square', 0.04); },
    isMuted: function () { return muted; },
    toggleMute: function () {
      muted = !muted;
      try { localStorage.setItem('mh.muted', muted ? '1' : '0'); } catch (e) { /* ignore */ }
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    }
  };
})(window);
