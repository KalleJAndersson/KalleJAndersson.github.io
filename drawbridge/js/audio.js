/* Tiny Web Audio sounds: no files to load. */
(function (root) {
  'use strict';
  var ctx = null, on = true;
  try { on = localStorage.getItem('drawbridgeRush.sound') !== 'off'; } catch (e) { /* default on */ }

  function ac() {
    if (!ctx) { var C = root.AudioContext || root.webkitAudioContext; if (!C) return null; ctx = new C(); }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(f, dur, type, vol, at, slide) {
    var c = ac(); if (!c || !on) return;
    var t = c.currentTime + (at || 0), o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.15, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, at, hp) {
    var c = ac(); if (!c || !on) return;
    var t = c.currentTime + (at || 0), n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = hp || 900;
    s.buffer = buf; g.gain.value = vol || 0.2;
    s.connect(f); f.connect(g); g.connect(c.destination); s.start(t);
  }

  root.Sfx = {
    get on() { return on; },
    toggle: function () { on = !on; try { localStorage.setItem('drawbridgeRush.sound', on ? 'on' : 'off'); } catch (e) { /* ok */ } if (on) ac(); return on; },
    unlock: ac,
    tap: function () { tone(520, 0.06, 'square', 0.05); },
    gears: function () { noise(0.35, 0.08, 0, 300); tone(90, 0.3, 'sawtooth', 0.03, 0, 70); },
    clunk: function () { noise(0.12, 0.25, 0, 180); tone(110, 0.12, 'square', 0.08); },
    perfect: function () { noise(0.08, 0.2, 0, 220); tone(880, 0.12, 'triangle', 0.12, 0.03); tone(1320, 0.2, 'triangle', 0.1, 0.1); },
    wind: function () { noise(1.6, 0.16, 0, 420); noise(1.8, 0.12, 0.7, 640); },
    bell: function () { tone(1250, 0.25, 'triangle', 0.06); tone(1250, 0.25, 'triangle', 0.06, 0.28); },
    whistle: function () { tone(1500, 0.18, 'sine', 0.09); tone(1900, 0.35, 'sine', 0.08, 0.16); tone(1500, 0.18, 'sine', 0.06, 0.5); },
    rush: function () { for (var i = 0; i < 6; i++) tone(i % 2 ? 660 : 880, 0.12, 'square', 0.06, i * 0.13); },
    horn: function () { tone(150, 0.5, 'sawtooth', 0.05); tone(225, 0.5, 'sawtooth', 0.03); },
    cross: function (n) { tone(600 + Math.min(n, 20) * 30, 0.1, 'sine', 0.1); },
    grump: function () { tone(180, 0.35, 'sawtooth', 0.08, 0, 90); },
    nope: function () { tone(240, 0.12, 'square', 0.05); tone(200, 0.12, 'square', 0.05, 0.12); },
    win: function () { [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.25, 'triangle', 0.12, i * 0.12); }); },
    lose: function () { [392, 330, 262].forEach(function (f, i) { tone(f, 0.3, 'triangle', 0.1, i * 0.18); }); }
  };
})(this);
