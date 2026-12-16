/*
 * The Sand Reckoner: all sound is made live with Web Audio, no files.
 * Soft waves in the background, a sandy "shhh" for scoops and a small lyre
 * pluck for purchases and milestones.
 */
(function (root) {
  'use strict';

  var ctx = null, master = null, waveGain = null, enabled = true, started = false;
  var noiseBuf = null;
  // A pentatonic scale feels calm whatever order the notes come in.
  var SCALE = [261.6, 293.7, 329.6, 392.0, 440.0, 523.3, 587.3, 659.3, 784.0, 880.0];

  function makeNoise(c) {
    var len = c.sampleRate * 4;
    var buf = c.createBuffer(1, len, c.sampleRate);
    var d = buf.getChannelData(0);
    var last = 0;
    for (var i = 0; i < len; i++) {
      // Brown-ish noise: smoother and softer than white noise.
      var w = Math.random() * 2 - 1;
      last = (last + 0.02 * w) / 1.02;
      d[i] = last * 3.5;
    }
    return buf;
  }

  function ensure() {
    if (ctx) return ctx;
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = enabled ? 0.8 : 0;
    master.connect(ctx.destination);
    noiseBuf = makeNoise(ctx);
    return ctx;
  }

  // The sea: looping noise through a low-pass filter whose cutoff and volume
  // swell slowly, like waves coming in and pulling back.
  function startWaves() {
    if (started || !ensure()) return;
    started = true;
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    var lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 500;
    waveGain = ctx.createGain();
    waveGain.gain.value = 0.05;
    src.connect(lp); lp.connect(waveGain); waveGain.connect(master);
    src.start();

    var lfo = ctx.createOscillator();
    lfo.frequency.value = 0.09;            // one swell about every 11 seconds
    var lfoAmp = ctx.createGain();
    lfoAmp.gain.value = 0.04;
    lfo.connect(lfoAmp); lfoAmp.connect(waveGain.gain);
    var lfo2Amp = ctx.createGain();
    lfo2Amp.gain.value = 350;
    lfo.connect(lfo2Amp); lfo2Amp.connect(lp.frequency);
    lfo.start();
  }

  function shh(strength) {
    if (!enabled || !ensure()) return;
    var t = ctx.currentTime;
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    var bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2500 + Math.random() * 1500;
    bp.Q.value = 0.8;
    var g = ctx.createGain();
    var v = 0.12 * (strength || 1);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    src.connect(bp); bp.connect(g); g.connect(master);
    src.start(t, Math.random() * 3, 0.3);
  }

  function pluck(freq, when, vol) {
    if (!enabled || !ensure()) return;
    var t = ctx.currentTime + (when || 0);
    var o = ctx.createOscillator();
    var o2 = ctx.createOscillator();
    o.type = 'triangle';
    o2.type = 'sine';
    o.frequency.value = freq;
    o2.frequency.value = freq * 2;
    var g = ctx.createGain();
    var v = vol || 0.08;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 1.2);
    var g2 = ctx.createGain();
    g2.gain.value = 0.3;
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(master);
    o.start(t); o2.start(t);
    o.stop(t + 1.3); o2.stop(t + 1.3);
  }

  function note(i, when, vol) { pluck(SCALE[((i % SCALE.length) + SCALE.length) % SCALE.length], when, vol); }

  root.SandAudio = {
    unlock: function () {
      if (!ensure()) return;
      if (ctx.state === 'suspended') ctx.resume();
      startWaves();
    },
    setEnabled: function (on) {
      enabled = !!on;
      if (master) master.gain.setTargetAtTime(enabled ? 0.8 : 0, ctx.currentTime, 0.1);
    },
    isEnabled: function () { return enabled; },
    scoop: function () { shh(1); },
    buy: function () { note(3 + Math.floor(Math.random() * 4), 0, 0.06); },
    ponder: function () { note(5 + Math.floor(Math.random() * 3), 0, 0.04); },
    // A rising arpeggio for a filled sphere or a new order.
    fanfare: function (steps) {
      var seq = [0, 2, 4, 5, 7, 9];
      for (var i = 0; i < (steps || 6); i++) note(seq[i % seq.length], i * 0.13, 0.08);
    }
  };
})(this);
