/* The Queen's Garden: every sound is made here with Web Audio, no files.
 * Water bloops for fountains, pebble clicks, a soft splash when two fountains
 * see each other, harp runs when a bed blooms, birds by day, crickets by
 * night, a trickling fountain and a slow music box. */
(function (root) {
  'use strict';

  var ctx = null, master, sfx, amb, music, verbIn;
  var whiteBuf, brownBuf;
  var soundOn = true, musicOn = true;
  var musicNext = 0, step = 0, birdNext = 0, trickle = null;

  // G major pentatonic
  var PENTA = [196.0, 220.0, 246.94, 293.66, 329.63, 392.0, 440.0, 493.88, 587.33, 659.25, 783.99, 880.0];
  var TUNE = [5, 7, 8, 7, 5, 4, 5, 3, 4, 5, 7, 9, 8, 7, 5, 4];

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18; comp.ratio.value = 3;
    master = ctx.createGain(); master.gain.value = soundOn ? 0.8 : 0;
    master.connect(comp); comp.connect(ctx.destination);

    var verb = ctx.createConvolver(); verb.buffer = impulse(2.6, 2.8);
    verbIn = ctx.createGain();
    var verbOut = ctx.createGain(); verbOut.gain.value = 0.45;
    verbIn.connect(verb); verb.connect(verbOut); verbOut.connect(master);

    sfx = ctx.createGain(); sfx.gain.value = 0.85; sfx.connect(master);
    var send = ctx.createGain(); send.gain.value = 0.3; sfx.connect(send); send.connect(verbIn);
    amb = ctx.createGain(); amb.gain.value = 0.7; amb.connect(master);
    music = ctx.createGain(); music.gain.value = musicOn ? 0.4 : 0; music.connect(master);
    var msend = ctx.createGain(); msend.gain.value = 0.9; music.connect(msend); msend.connect(verbIn);

    whiteBuf = noise(3, false); brownBuf = noise(4, true);
    startAmbience();
    musicNext = ctx.currentTime + 1.5;
    birdNext = ctx.currentTime + 3;
  }

  function impulse(sec, decay) {
    var len = Math.floor(sec * ctx.sampleRate), buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var c = 0; c < 2; c++) {
      var d = buf.getChannelData(c);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }

  function noise(sec, brown) {
    var len = Math.floor(sec * ctx.sampleRate), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0), last = 0;
    for (var i = 0; i < len; i++) {
      var w = Math.random() * 2 - 1;
      if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
    }
    return buf;
  }

  function startAmbience() {
    // a fountain trickling somewhere behind the hedge
    var src = ctx.createBufferSource(); src.buffer = whiteBuf; src.loop = true;
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 0.7;
    var g = ctx.createGain(); g.gain.value = 0.025;
    var lfo = ctx.createOscillator(); lfo.frequency.value = 0.13;
    var lg = ctx.createGain(); lg.gain.value = 0.01; lfo.connect(lg); lg.connect(g.gain); lfo.start();
    src.connect(bp); bp.connect(g); g.connect(amb); src.start();
    trickle = g;
    // a breeze
    var b = ctx.createBufferSource(); b.buffer = brownBuf; b.loop = true;
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500;
    var bg = ctx.createGain(); bg.gain.value = 0.05;
    b.connect(lp); lp.connect(bg); bg.connect(amb); b.start();
  }

  function env(g, t, a, peak, d) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }

  function tone(freq, t, dur, peak, type, dest) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    env(g, t, 0.006, peak, dur);
    o.connect(g); g.connect(dest || sfx);
    o.start(t); o.stop(t + dur + 0.05);
    return o;
  }

  function burst(t, dur, freq, q, peak, dest) {
    var s = ctx.createBufferSource(); s.buffer = whiteBuf;
    var f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    var g = ctx.createGain(); env(g, t, 0.01, peak, dur);
    s.connect(f); f.connect(g); g.connect(dest || sfx);
    s.start(t, Math.random() * 2); s.stop(t + dur + 0.05);
    return f;
  }

  function ok() { return ctx && soundOn; }

  // A fountain goes in: a round water bloop with a little drip on top.
  function place(row) {
    if (!ok()) return;
    var t = ctx.currentTime;
    var base = 520 + (row || 0) * 18;
    var o = tone(base, t, 0.18, 0.28, 'sine');
    o.frequency.exponentialRampToValueAtTime(base * 1.9, t + 0.09);
    tone(base * 3.02, t + 0.05, 0.12, 0.05, 'sine');
    burst(t, 0.22, 2400, 3, 0.08);
  }

  function remove() {
    if (!ok()) return;
    var t = ctx.currentTime;
    var o = tone(700, t, 0.14, 0.16, 'sine');
    o.frequency.exponentialRampToValueAtTime(340, t + 0.12);
  }

  function pebble() {
    if (!ok()) return;
    var t = ctx.currentTime;
    tone(1900 + Math.random() * 300, t, 0.035, 0.06, 'triangle');
    burst(t, 0.03, 3500, 2, 0.05);
  }

  // Two fountains in each other's spray: a soft splash and a low pluck.
  function splash() {
    if (!ok()) return;
    var t = ctx.currentTime;
    var f = burst(t, 0.45, 900, 0.8, 0.16);
    f.frequency.exponentialRampToValueAtTime(300, t + 0.4);
    tone(146.8, t, 0.4, 0.12, 'triangle');
  }

  function bloom(n) {
    if (!ok()) return;
    var t = ctx.currentTime;
    var notes = [3, 5, 6, 7, 8, 10, 11];
    for (var i = 0; i < notes.length; i++) {
      tone(PENTA[notes[i]], t + i * 0.09, 1.4, 0.13, 'triangle');
      tone(PENTA[notes[i]] * 2, t + i * 0.09, 0.6, 0.03, 'sine');
    }
    var f = burst(t + 0.2, 1.8, 1200, 0.5, 0.12);
    f.frequency.linearRampToValueAtTime(2600, t + 1.4);
    void n;
  }

  function seed() {
    if (!ok()) return;
    var t = ctx.currentTime;
    tone(1318.5, t, 0.3, 0.07); tone(1975.5, t + 0.07, 0.4, 0.05);
  }

  function buy() {
    if (!ok()) return;
    var t = ctx.currentTime;
    [0, 2, 4, 7].forEach(function (k, i) { tone(PENTA[k + 3], t + i * 0.06, 1.6, 0.1, 'sine'); });
  }

  function chirp(t, dest, scale) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    var f0 = (2800 + Math.random() * 1500) * (scale || 1);
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f0 * (0.7 + Math.random() * 0.8), t + 0.07);
    env(g, t, 0.005, 0.05, 0.08);
    o.connect(g); g.connect(dest || amb); o.start(t); o.stop(t + 0.12);
  }

  function robin() {
    if (!ok()) return;
    var t = ctx.currentTime;
    for (var i = 0; i < 5; i++) chirp(t + i * 0.11, sfx, 0.9);
  }

  // Called every frame with the hour of the day (0-24).
  function update(hour) {
    if (!ctx) return;
    var t = ctx.currentTime;
    var night = hour < 6 || hour >= 21;
    if (soundOn && t > birdNext) {
      if (night) {
        // crickets
        for (var i = 0; i < 6; i++) tone(4200 + Math.random() * 60, t + i * 0.05, 0.03, 0.012, 'sine', amb);
        birdNext = t + 0.8 + Math.random() * 1.6;
      } else {
        var n = 2 + Math.floor(Math.random() * 4);
        for (var j = 0; j < n; j++) chirp(t + j * (0.09 + Math.random() * 0.05));
        birdNext = t + 4 + Math.random() * 9;
      }
    }
    if (musicOn && t > musicNext - 0.1) {
      var at = Math.max(t, musicNext);
      var k = TUNE[step % TUNE.length];
      tone(PENTA[k], at, 1.6, 0.09, 'sine', music);
      tone(PENTA[k] * 2, at, 0.5, 0.025, 'sine', music);
      if (step % 4 === 0) tone(PENTA[[0, 3, 1, 2][(step / 4) % 4]] / 2, at, 3, 0.07, 'triangle', music);
      step++;
      musicNext = at + (step % 8 === 0 ? 1.4 : 0.7);
    }
  }

  function setSound(on) {
    soundOn = on;
    if (master) master.gain.setTargetAtTime(on ? 0.8 : 0, ctx.currentTime, 0.05);
  }

  function setMusic(on) {
    musicOn = on;
    if (music) music.gain.setTargetAtTime(on ? 0.4 : 0, ctx.currentTime, 0.1);
  }

  function setTrickle(level) {
    if (trickle) trickle.gain.setTargetAtTime(0.02 + 0.03 * level, ctx.currentTime, 0.5);
  }

  root.QueensAudio = {
    init: init, place: place, remove: remove, pebble: pebble, splash: splash,
    bloom: bloom, seed: seed, buy: buy, robin: robin, update: update,
    setSound: setSound, setMusic: setMusic, setTrickle: setTrickle
  };
})(this);
