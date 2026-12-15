/* Cargo Knots: tiny Web Audio sound set (no files). */
(function (root) {
  'use strict';
  var ctx = null, muted = false;
  try { muted = localStorage.getItem('cargoknots.mute') === '1'; } catch (e) {}
  function ac() {
    if (!ctx) { var C = root.AudioContext || root.webkitAudioContext; if (!C) return null; ctx = new C(); }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, vol, when, slideTo) {
    var c = ac(); if (!c || muted) return;
    var t = c.currentTime + (when || 0), o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.15, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  var SFX = {
    click: function () { tone(660, 0.06, 'triangle', 0.08); },
    undo: function () { tone(440, 0.07, 'triangle', 0.07); },
    bad: function () { tone(180, 0.12, 'square', 0.05); },
    horn: function () { tone(98, 0.9, 'sawtooth', 0.07); tone(147, 0.9, 'sawtooth', 0.04); },
    deliver: function () { tone(784, 0.12, 'sine', 0.1); tone(1046, 0.18, 'sine', 0.1, 0.08); },
    news: function () { for (var i = 0; i < 3; i++) { tone(880, 0.12, 'square', 0.06, i * 0.18); tone(660, 0.12, 'square', 0.06, i * 0.18 + 0.09); } },
    win: function () { [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.25, 'triangle', 0.1, i * 0.11); }); },
    lose: function () { tone(330, 0.5, 'sawtooth', 0.06, 0, 160); }
  };
  root.CKAudio = {
    play: function (name) { if (SFX[name]) SFX[name](); },
    toggle: function () { muted = !muted; try { localStorage.setItem('cargoknots.mute', muted ? '1' : '0'); } catch (e) {} return muted; },
    isMuted: function () { return muted; }
  };
})(this);
