/* The Lamplighter of Königsberg: every sound is made here with Web Audio,
 * no files. River water lapping at the quays, soft footsteps in the snow, a
 * glassy bell for each lantern (rising as the walk goes on), a slow music
 * box waltz, cathedral bells, a purring cat. */
(function (root) {
  'use strict';

  var ctx = null, master, sfx, amb, music, verbIn;
  var whiteBuf, brownBuf;
  var soundOn = true, musicOn = true;
  var musicNext = 0, bar = 0, lapNext = 0;

  // G major pentatonic, warm and open
  var PENTA = [196.0, 220.0, 246.94, 293.66, 329.63, 392.0, 440.0, 493.88, 587.33, 659.25, 783.99, 880.0, 987.77, 1174.66];
  // a slow waltz: I vi IV V, a bar each
  var CHORDS = [[0, 2, 3], [1, 4, 6], [3, 5, 8], [2, 3, 7]];

  try {
    var saved = root.localStorage && root.localStorage.getItem('lamplighter.audio');
    if (saved) { var o = JSON.parse(saved); soundOn = o.sound !== false; musicOn = o.music !== false; }
  } catch (e) { /* ignore */ }

  function persist() {
    try { root.localStorage.setItem('lamplighter.audio', JSON.stringify({ sound: soundOn, music: musicOn })); } catch (e) { /* ignore */ }
  }

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18; comp.ratio.value = 3;
    master = ctx.createGain(); master.gain.value = soundOn ? 0.85 : 0;
    master.connect(comp); comp.connect(ctx.destination);

    var verb = ctx.createConvolver(); verb.buffer = impulse(3.2, 2.6);
    verbIn = ctx.createGain();
    var verbOut = ctx.createGain(); verbOut.gain.value = 0.45;
    verbIn.connect(verb); verb.connect(verbOut); verbOut.connect(master);

    sfx = ctx.createGain(); sfx.gain.value = 0.8; sfx.connect(master);
    var sfxSend = ctx.createGain(); sfxSend.gain.value = 0.35; sfx.connect(sfxSend); sfxSend.connect(verbIn);
    amb = ctx.createGain(); amb.gain.value = 0.7; amb.connect(master);
    music = ctx.createGain(); music.gain.value = musicOn ? 0.45 : 0; music.connect(master);
    var musicSend = ctx.createGain(); musicSend.gain.value = 0.7; music.connect(musicSend); musicSend.connect(verbIn);

    whiteBuf = noise(4, false); brownBuf = noise(4, true);
    startRiver();
    musicNext = ctx.currentTime + 1.5;
    lapNext = ctx.currentTime + 1;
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

  function loop(buf, rate) {
    var s = ctx.createBufferSource(); s.buffer = buf; s.loop = true;
    s.playbackRate.value = rate || 1;
    s.start(0, Math.random() * buf.duration);
    return s;
  }

  function chain(nodes) { for (var i = 0; i < nodes.length - 1; i++) nodes[i].connect(nodes[i + 1]); return nodes[nodes.length - 1]; }

  // A low, slow river under everything.
  function startRiver() {
    var g = ctx.createGain(); g.gain.value = 0.07;
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380;
    var lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
    var lfoG = ctx.createGain(); lfoG.gain.value = 0.03; lfo.connect(lfoG); lfoG.connect(g.gain); lfo.start();
    chain([loop(brownBuf, 0.8), lp, g, amb]);
  }

  // A single lap of water against a quay.
  function lap() {
    if (!ctx || !soundOn) return;
    var t = ctx.currentTime, dur = 0.5 + Math.random() * 0.5;
    var s = ctx.createBufferSource(); s.buffer = whiteBuf;
    var f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(500 + Math.random() * 300, t);
    f.frequency.exponentialRampToValueAtTime(220, t + dur);
    var g = ctx.createGain(); g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.03 + Math.random() * 0.02, t + dur * 0.3);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    var p = ctx.createStereoPanner(); p.pan.value = Math.random() * 1.4 - 0.7;
    chain([s, f, g, p, amb]);
    s.start(t, Math.random() * 3); s.stop(t + dur + 0.05);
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
    var out = g;
    if (opts.pan) { var p = ctx.createStereoPanner(); p.pan.value = opts.pan; g.connect(p); out = p; }
    o.connect(g); out.connect(opts.bus || sfx);
    o.start(t); o.stop(t + dur + 0.05);
  }

  function burst(opts) {
    if (!ctx || !soundOn) return;
    var t = ctx.currentTime + (opts.delay || 0), dur = opts.dur || 0.08;
    var s = ctx.createBufferSource(); s.buffer = whiteBuf;
    var f = ctx.createBiquadFilter(); f.type = opts.type || 'bandpass'; f.frequency.value = opts.freq || 1500; f.Q.value = opts.q || 0.8;
    var g = ctx.createGain(); g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(opts.vol || 0.1, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    chain([s, f, g, sfx]);
    s.start(t, Math.random() * 3); s.stop(t + dur + 0.02);
  }

  // Glassy bell: a few bright partials.
  function bell(freq, vol, dur, delay) {
    [[1, 1], [2.0, 0.35], [3.01, 0.18], [4.2, 0.06]].forEach(function (p) {
      tone(freq * p[0], { vol: vol * p[1], dur: dur / p[0] * 1.6, attack: 0.003, delay: delay || 0 });
    });
  }

  // Footsteps crunching in the snow while crossing.
  function steps(seconds) {
    if (!ctx || !soundOn) return;
    var n = Math.max(2, Math.round(seconds * 4));
    for (var i = 0; i < n; i++) {
      burst({ freq: 2200 + Math.random() * 1200, q: 0.7, dur: 0.07, vol: 0.035, delay: i * seconds / n, type: 'highpass' });
      burst({ freq: 500, q: 1, dur: 0.05, vol: 0.03, delay: i * seconds / n + 0.01 });
    }
  }

  // Lantern n of the walk lights: rising up the scale.
  function lantern(n) {
    var k = Math.min(PENTA.length - 1, 4 + n);
    bell(PENTA[k], 0.07, 2.2);
    tone(PENTA[k] / 2, { vol: 0.03, dur: 1.4, wave: 'triangle' });
    burst({ freq: 6000, q: 0.5, dur: 0.04, vol: 0.03 }); // the match
  }

  function tick() { tone(700, { dur: 0.06, vol: 0.06, wave: 'triangle', glide: 0.8 }); }
  function bump() { tone(150, { dur: 0.25, vol: 0.08, wave: 'sine', glide: 0.8 }); }
  function place() { tone(330, { dur: 0.15, vol: 0.08, wave: 'triangle' }); burst({ freq: 900, q: 2, dur: 0.06, vol: 0.06 }); }
  function stuck() { tone(PENTA[3], { dur: 1.2, vol: 0.05, wave: 'triangle' }); tone(PENTA[2], { dur: 1.6, vol: 0.05, wave: 'triangle', delay: 0.25 }); }
  function coin() { tone(1318, { dur: 0.2, vol: 0.04, wave: 'triangle' }); tone(1760, { dur: 0.35, vol: 0.035, wave: 'triangle', delay: 0.07 }); }

  function letter() {
    if (!ctx || !soundOn) return;
    for (var i = 0; i < 5; i++) burst({ freq: 3000 + Math.random() * 2000, q: 0.4, dur: 0.12, vol: 0.025, delay: i * 0.06 });
    bell(PENTA[8], 0.04, 1.5, 0.2);
  }

  function win() {
    [0, 2, 4, 5, 7, 9, 10].forEach(function (k, i) { bell(PENTA[k + 2], 0.06, 2.4, i * 0.11); });
    cathedral(0.9);
  }

  function cathedral(delay) {
    [98, 123.47, 146.83].forEach(function (f, i) {
      tone(f, { dur: 5, vol: 0.06, delay: (delay || 0) + i * 0.7, attack: 0.005 });
      tone(f * 2.76, { dur: 3, vol: 0.02, delay: (delay || 0) + i * 0.7, attack: 0.005 });
    });
  }

  function buy() { [0, 2, 4, 7].forEach(function (k, i) { tone(PENTA[k + 3], { dur: 1.2, vol: 0.05, wave: 'triangle', delay: i * 0.1 }); }); }

  function purr() {
    if (!ctx || !soundOn) return;
    var t = ctx.currentTime, len = 3;
    var g = ctx.createGain(); g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.12, t + 0.4);
    g.gain.setValueAtTime(0.12, t + len - 0.8);
    g.gain.linearRampToValueAtTime(0, t + len);
    var am = ctx.createGain(); am.gain.value = 0.5;
    var lfo = ctx.createOscillator(); lfo.frequency.value = 24;
    var lfoG = ctx.createGain(); lfoG.gain.value = 0.5; lfo.connect(lfoG); lfoG.connect(am.gain);
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260;
    var src = loop(brownBuf, 1.2);
    chain([src, lp, am, g, sfx]);
    lfo.start(t); lfo.stop(t + len + 0.1); src.stop(t + len + 0.1);
    tone(720, { dur: 0.35, vol: 0.04, wave: 'triangle', glide: 1.3, delay: 0.05 });
  }

  /* Called every frame: the music box waltz and the odd lap of water. */
  function update() {
    if (!ctx) return;
    var now = ctx.currentTime;
    if (now > lapNext) { lap(); lapNext = now + 1.5 + Math.random() * 3.5; }
    if (now > musicNext) {
      var beat = 0.62;
      if (musicOn && soundOn) {
        var ch = CHORDS[bar % CHORDS.length];
        tone(PENTA[ch[0]] / 2, { dur: beat * 3.2, vol: 0.05, bus: music, attack: 0.02, wave: 'triangle' });
        tone(PENTA[ch[1]], { dur: beat * 0.9, vol: 0.022, bus: music, delay: beat, wave: 'triangle' });
        tone(PENTA[ch[2]], { dur: beat * 0.9, vol: 0.022, bus: music, delay: beat * 2, wave: 'triangle' });
        // melody: music box tines, now and then
        var line = [ch[2] + 3, ch[1] + 3, ch[0] + 5];
        for (var i = 0; i < 3; i++) {
          if (Math.random() < 0.35) continue;
          var k = Math.min(PENTA.length - 1, line[i] + (Math.random() < 0.3 ? 1 : 0));
          bellMusic(PENTA[k], i * beat + (i === 2 ? beat * 0.5 * Math.random() : 0));
        }
      }
      bar++;
      musicNext = now + beat * 3;
    }
  }

  function bellMusic(f, delay) {
    tone(f, { dur: 2.2, vol: 0.04, delay: delay, attack: 0.002, bus: music });
    tone(f * 4.0, { dur: 0.5, vol: 0.006, delay: delay, attack: 0.002, bus: music });
  }

  function setSound(on) { soundOn = on; persist(); if (master) master.gain.setTargetAtTime(on ? 0.85 : 0, ctx.currentTime, 0.1); }
  function setMusic(on) { musicOn = on; persist(); if (music) music.gain.setTargetAtTime(on ? 0.45 : 0, ctx.currentTime, 0.3); }

  root.BridgesAudio = {
    init: init, update: update, steps: steps, lantern: lantern, tick: tick, bump: bump, place: place,
    stuck: stuck, coin: coin, letter: letter, win: win, cathedral: cathedral, buy: buy, purr: purr,
    setSound: setSound, setMusic: setMusic,
    soundOn: function () { return soundOn; }, musicOn: function () { return musicOn; }
  };
})(this);
