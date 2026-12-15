/* Meridian: all sounds are made with Web Audio, no files. */
(function (root) {
  'use strict';
  var ctx = null, master = null, muted = false, sea = null;
  try { muted = localStorage.getItem('meridian.muted') === '1'; } catch (e) {}

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.6; master.connect(ctx.destination);
  }

  function noiseBuffer(sec) {
    var b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate), d = b.getChannelData(0), last = 0;
    for (var i = 0; i < d.length; i++) { last = last * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = last * 6; }
    return b;
  }

  function tone(freq, start, dur, vol, type, glide) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, start);
    if (glide) o.frequency.exponentialRampToValueAtTime(glide, start + dur);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(vol, start + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g); g.connect(master); o.start(start); o.stop(start + dur + 0.05);
  }

  function noise(start, dur, vol, freq, q) {
    var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuffer(dur + 0.1); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q || 0.8;
    g.gain.setValueAtTime(0.0001, start); g.gain.exponentialRampToValueAtTime(vol, start + dur * 0.2);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(start); s.stop(start + dur + 0.1);
  }

  var api = {
    init: init,
    get muted() { return muted; },
    toggle: function () {
      muted = !muted;
      try { localStorage.setItem('meridian.muted', muted ? '1' : '0'); } catch (e) {}
      if (master) master.gain.value = muted ? 0 : 0.6;
      return muted;
    },
    startSea: function () {
      if (!ctx || sea) return;
      var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
      s.buffer = noiseBuffer(4); s.loop = true; f.type = 'lowpass'; f.frequency.value = 380; g.gain.value = 0.18;
      lfo.frequency.value = 0.12; lg.gain.value = 0.08; lfo.connect(lg); lg.connect(g.gain);
      s.connect(f); f.connect(g); g.connect(master); s.start(); lfo.start();
      sea = { s: s, lfo: lfo };
    },
    stopSea: function () { if (sea) { sea.s.stop(); sea.lfo.stop(); sea = null; } },
    bell: function () { if (!ctx) return; var t = ctx.currentTime; for (var i = 0; i < 3; i++) { tone(1320, t + i * 0.22, 0.6, 0.15, 'triangle'); tone(1980, t + i * 0.22, 0.3, 0.05); } },
    knock: function () { if (!ctx) return; var t = ctx.currentTime; for (var i = 0; i < 3; i++) noise(t + i * 0.12, 0.08, 0.35, 900, 2); },
    door: function () { if (!ctx) return; var t = ctx.currentTime; noise(t, 0.6, 0.25, 300, 1.5); tone(70, t + 0.5, 0.35, 0.4, 'square', 45); },
    pump: function () { if (!ctx) return; var t = ctx.currentTime; for (var i = 0; i < 4; i++) tone(90, t + i * 0.18, 0.12, 0.12, 'sawtooth', 70); },
    creak: function () { if (!ctx) return; var t = ctx.currentTime; tone(55 + Math.random() * 30, t, 1.6, 0.12, 'sawtooth', 38); noise(t, 1.4, 0.06, 160, 3); },
    lower: function () { if (!ctx) return; var t = ctx.currentTime; for (var i = 0; i < 10; i++) noise(t + i * 0.09, 0.06, 0.12, 2200, 4); },
    splash: function () { if (!ctx) return; var t = ctx.currentTime; noise(t, 0.9, 0.4, 700, 0.6); },
    horn: function () { if (!ctx) return; var t = ctx.currentTime; tone(110, t, 2.4, 0.22, 'sawtooth'); tone(138, t, 2.4, 0.12, 'sawtooth'); },
    power: function () { if (!ctx) return; var t = ctx.currentTime; tone(240, t, 1.4, 0.2, 'sawtooth', 30); },
    full: function () { if (!ctx) return; var t = ctx.currentTime; tone(660, t, 0.15, 0.1); tone(880, t + 0.12, 0.2, 0.1); }
  };
  root.SFX = api;
})(this);
