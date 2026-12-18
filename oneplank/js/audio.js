/* Tiny Web Audio sounds: knock, creak, crash, splash, cheer. No files. */
(function (root) {
  'use strict';
  var ctx = null, on = true;
  try { on = localStorage.getItem('oneplank.sound') !== 'off'; } catch (e) { /* ok */ }
  function ac() {
    if (!ctx) { var A = root.AudioContext || root.webkitAudioContext; if (!A) return null; ctx = new A(); }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(f, t0, dur, type, vol, f2) {
    var c = ac(); if (!c || !on) return;
    var o = c.createOscillator(), g = c.createGain(), t = c.currentTime + t0;
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(vol || 0.2, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(t0, dur, vol, freq) {
    var c = ac(); if (!c || !on) return;
    var n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime + t0;
    s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq || 800; g.gain.value = vol || 0.3;
    s.connect(f); f.connect(g); g.connect(c.destination); s.start(t);
  }
  var S = {
    knock: function () { tone(180, 0, 0.09, 'triangle', 0.35, 90); noise(0, 0.05, 0.25, 1400); },
    pick: function () { tone(420, 0, 0.06, 'sine', 0.12, 620); },
    turn: function () { tone(300, 0, 0.08, 'sawtooth', 0.06, 520); noise(0, 0.08, 0.1, 2500); },
    nope: function () { tone(160, 0, 0.12, 'square', 0.06); },
    step: function () { noise(0, 0.04, 0.12, 600 + Math.random() * 300); },
    crash: function () { noise(0, 0.5, 0.5, 300); tone(120, 0, 0.4, 'triangle', 0.3, 40); },
    splash: function () { noise(0, 0.6, 0.45, 1800); tone(500, 0.05, 0.3, 'sine', 0.1, 150); },
    cheer: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, i * 0.09, 0.25, 'triangle', 0.18); }); },
    star: function (i) { tone(880 + i * 220, 0, 0.18, 'sine', 0.15); },
    plop: function () { tone(700, 0, 0.1, 'sine', 0.12, 300); }
  };
  root.Sfx = {
    play: function (n, a) { try { if (S[n]) S[n](a); } catch (e) { /* audio can fail quietly */ } },
    on: function () { return on; },
    toggle: function () { on = !on; try { localStorage.setItem('oneplank.sound', on ? 'on' : 'off'); } catch (e) { /* ok */ } return on; }
  };
})(this);
