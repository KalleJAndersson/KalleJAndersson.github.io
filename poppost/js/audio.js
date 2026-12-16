/*
 * Pop Post sounds, all synthesized with Web Audio (no files to load or license).
 * The audio clock is also the game clock, so the beat you hear and the
 * rings you see line up.
 */
(function (root) {
  'use strict';
  var ctx = null, master = null, noiseBuf = null, muted = false;
  try { muted = localStorage.getItem('pp.muted') === '1'; } catch (e) { /* storage blocked */ }

  // C major pentatonic over two octaves: the pops play a little tune.
  var SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0, 2093.0, 2349.32];
  // I - vi - IV - V, one chord per bar, as soft root notes.
  var CHORDS = [[130.81, 164.81, 196.0], [110.0, 130.81, 164.81], [87.31, 110.0, 130.81], [98.0, 123.47, 146.83]];

  function ensure() {
    if (ctx) return ctx;
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { ctx = new AC(); }
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.6;
    master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    var d = noiseBuf.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }

  function unlock() {
    var c = ensure();
    if (c && c.state === 'suspended') c.resume();
    return c;
  }

  /** Seconds on the audio clock, or the page clock when there is no audio. */
  function now() {
    return ctx ? ctx.currentTime : performance.now() / 1000;
  }

  /** How late sound reaches the ears, so visuals and judging can match it. */
  function latency() {
    if (!ctx) return 0;
    return (ctx.outputLatency || 0) + (ctx.baseLatency || 0);
  }

  function env(g, t, a, peak, dur) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }

  function tone(freq, freqEnd, dur, type, vol, at) {
    if (!ctx) return;
    var t = at || ctx.currentTime;
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (freqEnd !== freq) o.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + dur);
    env(g, t, 0.004, vol, dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.05);
  }

  function noise(dur, vol, filterType, freq, q, at) {
    if (!ctx) return;
    var t = at || ctx.currentTime;
    var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf;
    s.playbackRate.value = 0.8 + Math.random() * 0.4;
    f.type = filterType; f.frequency.value = freq; f.Q.value = q || 1;
    env(g, t, 0.002, vol, dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t, Math.random() * 0.3); s.stop(t + dur + 0.05);
  }

  var A = {
    unlock: unlock, now: now, latency: latency,
    isMuted: function () { return muted; },
    toggleMute: function () {
      muted = !muted;
      try { localStorage.setItem('pp.muted', muted ? '1' : '0'); } catch (e) { /* ignore */ }
      if (master) master.gain.value = muted ? 0 : 0.6;
      return muted;
    },

    /** The belt bump on every beat: a soft cardboard thump. */
    bump: function (at, accent) {
      if (!ctx) return;
      tone(accent ? 140 : 110, 48, 0.16, 'sine', accent ? 0.55 : 0.4, at);
      noise(0.05, 0.08, 'lowpass', 900, 1, at);
    },
    /** A little shaker on the off-beat. */
    shaker: function (at) { noise(0.04, 0.05, 'highpass', 6000, 1, at); },
    /** Count-in tick. */
    tick: function (at, high) { tone(high ? 1760 : 1320, high ? 1760 : 1320, 0.05, 'triangle', 0.18, at); },
    /** One bar of soft chord pad (bar counts from 0). */
    pad: function (at, bar, barLen) {
      if (!ctx) return;
      var ch = CHORDS[bar % CHORDS.length];
      ch.forEach(function (f) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'triangle'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, at);
        g.gain.linearRampToValueAtTime(0.05, at + 0.08);
        g.gain.exponentialRampToValueAtTime(0.0001, at + barLen * 0.95);
        o.connect(g); g.connect(master);
        o.start(at); o.stop(at + barLen);
      });
    },

    /** The pop! A sharp click of air plus a pitched blip for the tune. */
    pop: function (cell, grade, golden) {
      if (!ctx) return;
      noise(0.035, 0.5, 'bandpass', 2600 + Math.random() * 1200, 1.2);
      noise(0.08, 0.15, 'highpass', 4000, 1);
      var f = SCALE[cell % SCALE.length];
      tone(f, f * 0.98, grade === 'perfect' ? 0.22 : 0.12, 'sine', grade === 'perfect' ? 0.22 : 0.12);
      if (golden) { tone(f * 2, f * 2, 0.3, 'triangle', 0.12, ctx.currentTime + 0.06); }
    },
    /** A loose pop for the break room sheet. */
    freePop: function () {
      if (!ctx) return;
      noise(0.03, 0.45, 'bandpass', 2200 + Math.random() * 2000, 1.4);
      tone(400 + Math.random() * 300, 200, 0.05, 'sine', 0.1);
    },
    /** Pressing a bubble that is not ready: a soft rubbery squeak. */
    squish: function () { tone(320, 260, 0.07, 'sine', 0.1); },
    /** A miss: the item inside clinks. */
    crack: function (broken) {
      if (!ctx) return;
      noise(0.12, 0.25, 'highpass', 3000, 2);
      tone(broken ? 1900 : 2400, broken ? 600 : 1800, broken ? 0.35 : 0.12, 'triangle', 0.18);
      if (broken) { noise(0.4, 0.3, 'bandpass', 5000, 3, ctx.currentTime + 0.05); }
    },
    /** Rubber stamp thunk on a delivered parcel. */
    stamp: function (good) {
      if (!ctx) return;
      tone(90, 50, 0.15, 'sine', 0.5);
      noise(0.06, 0.2, 'lowpass', 600, 1);
      if (good) {
        var t = ctx.currentTime + 0.12;
        tone(784, 784, 0.12, 'triangle', 0.15, t);
        tone(1047, 1047, 0.2, 'triangle', 0.15, t + 0.1);
      }
    },
    fanfare: function () {
      if (!ctx) return;
      var t = ctx.currentTime;
      [523, 659, 784, 1047].forEach(function (f, i) { tone(f, f, 0.25, 'triangle', 0.18, t + i * 0.11); });
    },
    coin: function () { tone(1320, 1320, 0.08, 'square', 0.08); tone(1760, 1760, 0.15, 'square', 0.08, (ctx ? ctx.currentTime : 0) + 0.07); }
  };

  root.PPAudio = A;
})(this);
