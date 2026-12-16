/* The Labyrinth of Daedalus: every sound is made here with Web Audio, no files.
 * A plucked lyre (Karplus-Strong, rendered once per note), stone scraping on
 * stone, crickets, a distant sea, and a slow music box in the Dorian mode. */
(function (root) {
  'use strict';

  var ctx = null, master, sfx, amb, music, verbIn;
  var noiseBuf, brownBuf;
  var soundOn = true, musicOn = true;
  var musicNext = 0, phrase = 0, cricketNext = 0;
  var pluckCache = {};

  // D Dorian: D E F G A B C, over two octaves
  var SCALE = [146.83, 164.81, 174.61, 196.0, 220.0, 246.94, 261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25, 587.33];
  var PHRASES = [[7, 9, 11, 10, 9], [4, 7, 8, 7], [9, 11, 12, 11, 9, 7], [5, 7, 9, 8, 6, 4], [11, 9, 7, 9]];

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 3;
    master = ctx.createGain(); master.gain.value = soundOn ? 0.9 : 0;
    master.connect(comp); comp.connect(ctx.destination);
    var verb = ctx.createConvolver(); verb.buffer = impulse(3.2, 2.6);
    verbIn = ctx.createGain();
    var verbOut = ctx.createGain(); verbOut.gain.value = 0.45;
    verbIn.connect(verb); verb.connect(verbOut); verbOut.connect(master);
    sfx = ctx.createGain(); sfx.gain.value = 0.85; sfx.connect(master);
    var sfxSend = ctx.createGain(); sfxSend.gain.value = 0.25; sfx.connect(sfxSend); sfxSend.connect(verbIn);
    amb = ctx.createGain(); amb.gain.value = 0.7; amb.connect(master);
    music = ctx.createGain(); music.gain.value = musicOn ? 0.55 : 0; music.connect(master);
    var mSend = ctx.createGain(); mSend.gain.value = 0.7; music.connect(mSend); mSend.connect(verbIn);
    noiseBuf = noise(3, false); brownBuf = noise(4, true);
    startSea();
    musicNext = ctx.currentTime + 1.5;
    cricketNext = ctx.currentTime + 2;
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
  function chain(nodes) { for (var i = 0; i < nodes.length - 1; i++) nodes[i].connect(nodes[i + 1]); return nodes[nodes.length - 1]; }

  function startSea() {
    var src = ctx.createBufferSource(); src.buffer = brownBuf; src.loop = true;
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500;
    var g = ctx.createGain(); g.gain.value = 0.06;
    var lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
    var lg = ctx.createGain(); lg.gain.value = 0.05; lfo.connect(lg); lg.connect(g.gain); lfo.start();
    chain([src, lp, g, amb]); src.start();
  }

  /* Karplus-Strong plucked string, rendered once per pitch and cached. */
  function pluckBuffer(freq) {
    var key = Math.round(freq * 10);
    if (pluckCache[key]) return pluckCache[key];
    var sr = ctx.sampleRate, len = Math.floor(sr * 2.4), buf = ctx.createBuffer(1, len, sr), d = buf.getChannelData(0);
    var period = Math.max(2, Math.round(sr / freq)), ring = new Float32Array(period);
    for (var i = 0; i < period; i++) ring[i] = Math.random() * 2 - 1;
    var idx = 0, prev = 0;
    for (i = 0; i < len; i++) {
      var cur = ring[idx];
      var next = 0.996 * 0.5 * (cur + prev);
      prev = cur; ring[idx] = next; d[i] = cur;
      idx = (idx + 1) % period;
    }
    pluckCache[key] = buf;
    return buf;
  }

  function pluck(freq, opts) {
    if (!ctx || !soundOn) return;
    opts = opts || {};
    var t = ctx.currentTime + (opts.delay || 0);
    var s = ctx.createBufferSource(); s.buffer = pluckBuffer(freq);
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = opts.bright || 2600;
    var g = ctx.createGain(); g.gain.value = opts.vol || 0.25;
    var out = g;
    if (opts.pan) { var p = ctx.createStereoPanner(); p.pan.value = opts.pan; g.connect(p); out = p; }
    chain([s, lp, g]); out.connect(opts.bus || sfx);
    s.start(t);
  }

  function tone(freq, opts) {
    if (!ctx || !soundOn) return;
    opts = opts || {};
    var t = ctx.currentTime + (opts.delay || 0), dur = opts.dur || 0.4;
    var o = ctx.createOscillator(); o.type = opts.wave || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (opts.glide) o.frequency.exponentialRampToValueAtTime(freq * opts.glide, t + dur);
    var g = ctx.createGain(); g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(opts.vol || 0.1, t + (opts.attack || 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(opts.bus || sfx);
    o.start(t); o.stop(t + dur + 0.05);
  }

  function noiseHit(opts) {
    if (!ctx || !soundOn) return;
    var t = ctx.currentTime + (opts.delay || 0), dur = opts.dur || 0.1;
    var s = ctx.createBufferSource(); s.buffer = noiseBuf;
    var f = ctx.createBiquadFilter(); f.type = opts.type || 'bandpass'; f.frequency.setValueAtTime(opts.freq || 900, t); f.Q.value = opts.q || 0.9;
    if (opts.sweep) f.frequency.exponentialRampToValueAtTime(opts.freq * opts.sweep, t + dur);
    var g = ctx.createGain(); g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(opts.vol || 0.1, t + (opts.attack || 0.01));
    g.gain.linearRampToValueAtTime(opts.vol * 0.7 || 0.07, t + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    chain([s, f, g, sfx]);
    s.start(t, Math.random() * 2); s.stop(t + dur + 0.05);
  }

  /* Stone sliding on stone: a gritty scrape, then a soft thunk when it lands. */
  function slide(count) {
    var dur = 0.16 + 0.03 * Math.min(3, (count || 1) - 1);
    noiseHit({ freq: 700 + Math.random() * 200, q: 1.4, dur: dur, vol: 0.16, attack: 0.02, sweep: 0.6 });
    noiseHit({ freq: 2400, q: 3, dur: dur * 0.8, vol: 0.035, attack: 0.02 });
    tone(95 + Math.random() * 10, { dur: 0.16, vol: 0.16, delay: dur - 0.03, glide: 0.7 });
    noiseHit({ freq: 300, q: 0.8, dur: 0.07, vol: 0.08, delay: dur - 0.03 });
  }
  function bump() { tone(80, { dur: 0.12, vol: 0.12, glide: 0.8 }); noiseHit({ freq: 400, dur: 0.06, vol: 0.05 }); }
  function lamp(k) { pluck(SCALE[9 + (k % 4)] * 2, { vol: 0.16, bright: 5000 }); tone(SCALE[11] * 4, { dur: 0.9, vol: 0.02, delay: 0.03 }); }
  function heart() {
    [7, 9, 11, 14].forEach(function (k, i) { pluck(SCALE[k], { vol: 0.24, delay: i * 0.11, pan: -0.4 + i * 0.25 }); });
    // Asterion's soft "mrrooo"
    tone(130, { dur: 0.9, vol: 0.06, wave: 'sawtooth', attack: 0.15, glide: 0.82, delay: 0.55 });
    tone(260, { dur: 0.8, vol: 0.025, attack: 0.15, glide: 0.85, delay: 0.55 });
  }
  function finish(stars) {
    var notes = [7, 9, 11, 12, 14].slice(0, 2 + stars);
    notes.forEach(function (k, i) { pluck(SCALE[k], { vol: 0.22, delay: i * 0.14 }); });
    pluck(SCALE[0], { vol: 0.2, delay: 0 }); pluck(SCALE[4], { vol: 0.15, delay: 0.02 });
  }
  function golden() { [11, 12, 14].forEach(function (k, i) { pluck(SCALE[k] * 2, { vol: 0.12, delay: 0.8 + i * 0.09, bright: 6000 }); }); }
  function build() { [0, 4, 7, 9, 11].forEach(function (k, i) { pluck(SCALE[k], { vol: 0.2, delay: i * 0.08 }); }); }
  function coin(k) { pluck(SCALE[10 + ((k || 0) % 4)] * 2, { vol: 0.12, bright: 4500 }); }
  function tap() { pluck(SCALE[7], { vol: 0.08, bright: 2000 }); }
  function owl() { tone(420, { dur: 0.35, vol: 0.05, glide: 0.85 }); tone(400, { dur: 0.5, vol: 0.05, glide: 0.85, delay: 0.45 }); }
  function hint() { [9, 11].forEach(function (k, i) { pluck(SCALE[k] * 2, { vol: 0.1, delay: i * 0.12, bright: 4000 }); }); }

  function cricket() {
    var t0 = Math.random() * 0.2, f = 4200 + Math.random() * 600, pan = Math.random() * 1.4 - 0.7;
    for (var i = 0; i < 3; i++) {
      var t = ctx.currentTime + t0 + i * 0.07;
      var o = ctx.createOscillator(); o.frequency.value = f;
      var g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.012, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      var p = ctx.createStereoPanner(); p.pan.value = pan;
      chain([o, g, p, amb]); o.start(t); o.stop(t + 0.06);
    }
  }

  /* Called every frame: schedules the lyre music and the crickets. */
  function update(night) {
    if (!ctx) return;
    var now = ctx.currentTime;
    if (now > cricketNext) {
      if (soundOn && night) cricket();
      cricketNext = now + 0.6 + Math.random() * (night ? 1.6 : 6);
    }
    if (now > musicNext) {
      if (musicOn && soundOn) {
        var ph = PHRASES[phrase % PHRASES.length];
        pluck(SCALE[phrase % 2 ? 3 : 0] / 2, { vol: 0.16, bus: music, bright: 1200 });
        ph.forEach(function (k, i) {
          if (Math.random() < 0.15) return;
          pluck(SCALE[k], { vol: 0.12, bus: music, delay: 0.5 + i * 0.55 + Math.random() * 0.05, bright: 2200 });
        });
        musicNext = now + 0.5 + ph.length * 0.55 + 2.4;
      } else musicNext = now + 2;
      phrase++;
    }
  }

  function setSound(on) { soundOn = on; if (master) master.gain.setTargetAtTime(on ? 0.9 : 0, ctx.currentTime, 0.1); }
  function setMusic(on) { musicOn = on; if (music) music.gain.setTargetAtTime(on ? 0.55 : 0, ctx.currentTime, 0.3); }

  root.LabyrinthAudio = {
    init: init, update: update, slide: slide, bump: bump, lamp: lamp, heart: heart, finish: finish, golden: golden,
    build: build, coin: coin, tap: tap, owl: owl, hint: hint,
    setSound: setSound, setMusic: setMusic,
    soundOn: function () { return soundOn; }, musicOn: function () { return musicOn; }
  };
})(this);
