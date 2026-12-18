/* Ice Road sounds: all made with Web Audio, no files. */
(function () {
  'use strict';
  var ctx = null, muted = false;
  try { muted = localStorage.getItem('iceroad.mute') === '1'; } catch (e) { /* ignore */ }
  function ac() {
    if (muted) return null;
    if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, vol, slide) {
    var c = ac(); if (!c) return;
    var o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(vol || 0.15, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, freq, q) {
    var c = ac(); if (!c) return;
    var n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
    var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq || 1200; f.Q.value = q || 0.8; g.gain.value = vol || 0.3;
    s.connect(f); f.connect(g); g.connect(c.destination); s.start();
  }
  window.SFX = {
    place: function () { tone(520, 0.08, 'triangle', 0.12); },
    erase: function () { tone(300, 0.1, 'triangle', 0.1, 180); },
    nope: function () { tone(160, 0.12, 'square', 0.06); },
    crack: function () { noise(0.25, 0.5, 2600, 2); tone(90, 0.2, 'sawtooth', 0.08, 50); },
    snap: function () { noise(0.15, 0.6, 1800, 1.5); tone(220, 0.12, 'square', 0.08, 80); },
    melt: function () { tone(880, 0.3, 'sine', 0.06, 440); },
    splash: function () { noise(0.7, 0.5, 600, 0.5); },
    pass: function () { tone(660, 0.12, 'triangle', 0.12); setTimeout(function () { tone(990, 0.18, 'triangle', 0.12); }, 110); },
    win: function () { [523, 659, 784, 1047].forEach(function (f, i) { setTimeout(function () { tone(f, 0.22, 'triangle', 0.13); }, i * 120); }); },
    rumble: function () { tone(60, 0.25, 'sawtooth', 0.04); },
    toggle: function () {
      muted = !muted;
      try { localStorage.setItem('iceroad.mute', muted ? '1' : '0'); } catch (e) { /* ignore */ }
      return muted;
    },
    muted: function () { return muted; }
  };
})();
