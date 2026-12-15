/* Gridkeeper sounds: all synthesized with Web Audio, no files. */
(function (root) {
  'use strict';
  var ctx = null, master = null, muted = false, hum = null;
  try { muted = localStorage.getItem('gridkeeper.mute') === '1'; } catch (e) {}

  function ensure() {
    if (ctx) return ctx;
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ctx.destination);
    return ctx;
  }
  function tone(freq, dur, type, vol, delay, slideTo) {
    if (!ensure() || muted) return;
    var t = ctx.currentTime + (delay || 0), o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, vol, freq, delay) {
    if (!ensure() || muted) return;
    var t = ctx.currentTime + (delay || 0), n = Math.floor(ctx.sampleRate * dur), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq || 1800; f.Q.value = 0.8; g.gain.value = vol || 0.3;
    s.connect(f); f.connect(g); g.connect(master); s.start(t);
  }

  var S = {
    place: function (type) {
      if (type === 'solar') { tone(880, 0.08, 'triangle', 0.15); tone(1320, 0.1, 'triangle', 0.1, 0.05); }
      else if (type === 'wind') { noise(0.25, 0.25, 900); tone(220, 0.15, 'triangle', 0.12); }
      else { tone(330, 0.07, 'square', 0.07); tone(495, 0.12, 'square', 0.07, 0.06); }
    },
    remove: function () { tone(400, 0.12, 'triangle', 0.12, 0, 180); },
    deny: function () { tone(150, 0.15, 'sawtooth', 0.08); },
    hour: function (status) {
      if (status === 'blackout') { tone(90, 0.35, 'sawtooth', 0.18, 0, 45); noise(0.2, 0.2, 300); }
      else if (status === 'overload') { noise(0.18, 0.35, 4200); tone(1900, 0.08, 'square', 0.05); }
      else tone(520 + Math.random() * 40, 0.04, 'sine', 0.04);
    },
    startHum: function () {
      if (!ensure() || muted || hum) return;
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.value = 50; g.gain.value = 0.0001;
      g.gain.exponentialRampToValueAtTime(0.025, ctx.currentTime + 0.4);
      var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 260;
      o.connect(f); f.connect(g); g.connect(master); o.start();
      hum = { o: o, g: g };
    },
    stopHum: function () {
      if (!hum) return;
      var h = hum; hum = null;
      h.g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.3);
      h.o.stop(ctx.currentTime + 0.35);
    },
    win: function (stars) {
      var notes = [523, 659, 784, 1047];
      for (var i = 0; i < 2 + stars; i++) tone(notes[Math.min(i, 3)], 0.5, 'triangle', 0.14, i * 0.12);
    },
    lose: function () { tone(330, 0.3, 'triangle', 0.12); tone(247, 0.5, 'triangle', 0.12, 0.25); },
    toggle: function () {
      muted = !muted;
      try { localStorage.setItem('gridkeeper.mute', muted ? '1' : '0'); } catch (e) {}
      if (ensure()) master.gain.value = muted ? 0 : 0.5;
      if (muted) S.stopHum();
      return muted;
    },
    isMuted: function () { return muted; },
    unlock: function () { if (ensure() && ctx.state === 'suspended') ctx.resume(); }
  };
  root.SFX = S;
})(this);
