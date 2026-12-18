/* Gravity Swap: every sound is made with Web Audio, so there are no sound files to ship. */
(function (root) {
  'use strict';
  var ctx = null, master = null, muted = false, noiseBuf = null, lastCreak = 0;
  try { muted = localStorage.getItem('gravityswap.muted') === '1'; } catch (e) { /* private mode */ }

  function unlock() {
    if (!ctx) {
      var AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = muted ? 0 : 0.6; master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
  }
  function ok() { return ctx && !muted; }

  function tone(freq, dur, type, vol, when, slideTo) {
    if (!ok()) return;
    var t = ctx.currentTime + (when || 0), o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, freq, q, vol, when, type) {
    if (!ok()) return;
    var t = ctx.currentTime + (when || 0), s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; s.playbackRate.value = 0.7 + Math.random() * 0.6;
    f.type = type || 'bandpass'; f.frequency.value = freq; f.Q.value = q || 1;
    g.gain.setValueAtTime(vol || 0.3, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }

  var SND = {
    unlock: unlock,
    isMuted: function () { return muted; },
    toggle: function () {
      muted = !muted;
      try { localStorage.setItem('gravityswap.muted', muted ? '1' : '0'); } catch (e) { /* ignore */ }
      if (master) master.gain.value = muted ? 0 : 0.6;
      return muted;
    },
    // a woody tick when a beam is placed; pitch follows the material
    place: function (mat) {
      var f = mat === 'rope' ? 1500 : mat === 'rod' ? 1100 : 650;
      tone(f, 0.07, 'triangle', 0.18); noise(0.05, f * 2, 3, 0.12);
      if (mat === 'rope') tone(2000, 0.2, 'sine', 0.05, 0.02, 2600);
    },
    erase: function () { noise(0.12, 900, 1, 0.2, 0, 'lowpass'); tone(300, 0.1, 'triangle', 0.1, 0, 180); },
    bad: function () { tone(220, 0.12, 'square', 0.06); tone(180, 0.14, 'square', 0.06, 0.08); },
    go: function () { [523, 659, 784].forEach(function (f, i) { tone(f, 0.18, 'triangle', 0.14, i * 0.07); }); },
    creak: function (amount) {
      if (!ok() || ctx.currentTime - lastCreak < 0.35) return;
      lastCreak = ctx.currentTime;
      var f = 90 + Math.random() * 70;
      tone(f, 0.35, 'sawtooth', 0.025 + 0.04 * amount, 0, f * 0.8);
      noise(0.3, 400 + Math.random() * 300, 8, 0.05 * amount);
    },
    snap: function () { noise(0.18, 2500, 0.8, 0.5); noise(0.08, 6000, 1, 0.3); tone(140, 0.2, 'triangle', 0.15, 0, 60); },
    home: function (n) { var p = [0, 2, 4, 7, 9, 12, 14, 16]; tone(660 * Math.pow(2, p[n % p.length] / 12), 0.12, 'sine', 0.08); },
    wheee: function () { tone(900, 0.6, 'sine', 0.05, 0, 400); },
    // a little "baa": a wobbly nasal tone
    baa: function (low) {
      if (!ok()) return;
      var t = ctx.currentTime, o = ctx.createOscillator(), l = ctx.createOscillator(), lg = ctx.createGain(), g = ctx.createGain(), f = ctx.createBiquadFilter();
      var base = low ? 210 : 330 + Math.random() * 60;
      o.type = 'sawtooth'; o.frequency.setValueAtTime(base, t); o.frequency.linearRampToValueAtTime(base * 0.92, t + 0.35);
      l.frequency.value = 22; lg.gain.value = base * 0.04; l.connect(lg); lg.connect(o.frequency);
      f.type = 'bandpass'; f.frequency.value = 1200; f.Q.value = 2;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.07, t + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
      o.connect(f); f.connect(g); g.connect(master); o.start(t); l.start(t); o.stop(t + 0.45); l.stop(t + 0.45);
    },
    // the swap: a rising whoosh and a bell
    swap: function () { noise(0.9, 500, 0.7, 0.25, 0, 'lowpass'); tone(220, 0.9, 'sine', 0.12, 0, 880); tone(1320, 0.5, 'triangle', 0.06, 0.5); },
    win: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.35, 'triangle', 0.16, i * 0.11); }); tone(1319, 0.6, 'sine', 0.08, 0.45); },
    lose: function () { [392, 370, 349, 262].forEach(function (f, i) { tone(f, 0.3, 'triangle', 0.13, i * 0.18); }); }
  };
  root.SND = SND;
})(this);
