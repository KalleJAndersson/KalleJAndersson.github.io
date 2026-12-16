/* The River Turtle: every sound is made here with Web Audio, no files.
 * Plucked-string notes (each stone has its own pentatonic note), a stone
 * click, river water and rain, a bell when a line adds up, and a slow
 * pentatonic music box. */
(function (root) {
  'use strict';

  var ctx = null, master, sfx, amb, music, verbIn, rainGain, riverGain;
  var whiteBuf, brownBuf;
  var soundOn = true, musicOn = true;
  var musicNext = 0, chordIdx = 0, dropNext = 0;

  // G major pentatonic, two octaves and a bit
  var PENTA = [196.0, 220.0, 246.94, 293.66, 329.63, 392.0, 440.0, 493.88, 587.33, 659.25, 783.99, 880.0, 987.77, 1174.66, 1318.51, 1567.98];
  var CHORDS = [[0, 2, 4], [1, 3, 5], [0, 3, 5], [2, 4, 6]];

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
    var sfxSend = ctx.createGain(); sfxSend.gain.value = 0.3; sfx.connect(sfxSend); sfxSend.connect(verbIn);
    amb = ctx.createGain(); amb.gain.value = 0.7; amb.connect(master);
    music = ctx.createGain(); music.gain.value = musicOn ? 0.45 : 0; music.connect(master);
    var musicSend = ctx.createGain(); musicSend.gain.value = 0.8; music.connect(musicSend); musicSend.connect(verbIn);

    whiteBuf = noise(4, false); brownBuf = noise(4, true);
    startWater();
    musicNext = ctx.currentTime + 2;
    dropNext = ctx.currentTime + 3;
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

  /* A slow river (brown noise, gently swelling) and a rain layer for the flood. */
  function startWater() {
    riverGain = ctx.createGain(); riverGain.gain.value = 0.09;
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520;
    var lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
    var lfoG = ctx.createGain(); lfoG.gain.value = 0.035; lfo.connect(lfoG); lfoG.connect(riverGain.gain); lfo.start();
    chain([loop(brownBuf, 1.1), lp, riverGain, amb]);
    rainGain = ctx.createGain(); rainGain.gain.value = 0;
    var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1800;
    var lp2 = ctx.createBiquadFilter(); lp2.type = 'lowpass'; lp2.frequency.value = 7000;
    chain([loop(whiteBuf, 0.9), hp, lp2, rainGain, amb]);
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
    chain([s, f, g, opts.bus || sfx]);
    s.start(t, Math.random() * 3); s.stop(t + dur + 0.02);
  }

  /* A plucked silk string: bright attack that mellows, with a soft second partial. */
  function pluck(freq, vol, delay, bus) {
    if (!ctx || !soundOn) return;
    var t = ctx.currentTime + (delay || 0);
    var o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = freq;
    var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 2;
    f.frequency.setValueAtTime(freq * 8, t); f.frequency.exponentialRampToValueAtTime(freq * 1.2, t + 0.5);
    var g = ctx.createGain(); g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol || 0.07, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
    chain([o, f, g, bus || sfx]);
    o.start(t); o.stop(t + 1.7);
    // a little pitch bend, like a pressed guzheng string
    o.frequency.setValueAtTime(freq * 1.01, t); o.frequency.exponentialRampToValueAtTime(freq, t + 0.12);
  }

  function bowl(freq, vol, dur) {
    if (!ctx || !soundOn) return;
    [[1, 1], [2.71, 0.4], [5.15, 0.18]].forEach(function (p, i) {
      tone(freq * p[0], { vol: vol * p[1], dur: dur / (1 + i * 0.6), attack: 0.004 });
      tone(freq * p[0] * 1.004, { vol: vol * p[1] * 0.5, dur: dur / (1 + i * 0.6), attack: 0.004 });
    });
  }

  /* Each stone value gets its own note: rank among the puzzle's stones. */
  function stone(rank) {
    if (!ctx || !soundOn) return;
    burst({ freq: 2600, q: 4, dur: 0.035, vol: 0.06 });
    tone(900 + Math.random() * 100, { dur: 0.05, vol: 0.05, wave: 'triangle', glide: 0.6 });
    pluck(PENTA[Math.max(0, Math.min(PENTA.length - 1, rank))], 0.05, 0.01);
  }
  function lift() { burst({ freq: 1800, q: 3, dur: 0.03, vol: 0.04 }); tone(700, { dur: 0.06, vol: 0.03, wave: 'triangle', glide: 1.3 }); }
  function line() { bowl(PENTA[10], 0.05, 2.2); }
  function wrong() { tone(150, { dur: 0.18, vol: 0.05, wave: 'triangle', glide: 0.8 }); }
  function solved() {
    [0, 2, 4, 5, 7, 9, 10].forEach(function (k, i) { pluck(PENTA[k + 2], 0.06, i * 0.11); });
    bowl(PENTA[5], 0.1, 5);
    burst({ freq: 600, q: 0.5, dur: 1.6, vol: 0.05, delay: 0.3, type: 'lowpass' });
  }
  function build() { [0, 2, 4, 7].forEach(function (k, i) { pluck(PENTA[k + 3], 0.06, i * 0.14); }); bowl(PENTA[3], 0.06, 3); }
  function tea() { [7, 9].forEach(function (k, i) { tone(PENTA[k], { dur: 0.5, vol: 0.05, wave: 'triangle', delay: i * 0.09 }); }); }
  function turtle() { tone(120, { dur: 0.5, vol: 0.06, glide: 0.8 }); burst({ freq: 400, q: 1, dur: 0.6, vol: 0.06, type: 'lowpass', delay: 0.05 }); pluck(PENTA[8], 0.04, 0.3); }
  function tap() { tone(1200, { dur: 0.04, vol: 0.025, wave: 'triangle' }); }

  function drop() {
    // a water drop: a quick upward chirp
    var f = 900 + Math.random() * 900;
    tone(f, { dur: 0.09, vol: 0.02 + Math.random() * 0.02, glide: 1.8, bus: amb, pan: Math.random() * 1.4 - 0.7 });
  }

  var rainLevel = 0;
  /* Called every frame. rain 0..1 follows the flood. */
  function update(rain) {
    if (!ctx) return;
    var now = ctx.currentTime;
    if (rain !== undefined && Math.abs(rain - rainLevel) > 0.01) {
      rainLevel = rain;
      rainGain.gain.setTargetAtTime(0.05 * rain, now, 1.5);
    }
    if (now > dropNext) { if (soundOn) drop(); dropNext = now + 1.5 + Math.random() * 5; }
    if (now > musicNext) {
      if (musicOn && soundOn) {
        var ch = CHORDS[chordIdx % CHORDS.length];
        tone(PENTA[ch[0]] / 2, { dur: 5, vol: 0.04, bus: music, attack: 0.5 });
        for (var i = 0; i < 4; i++) {
          if (Math.random() < 0.3) continue;
          var k = ch[Math.floor(Math.random() * 3)] + (Math.random() < 0.5 ? 5 : 3);
          pluck(PENTA[Math.min(k, PENTA.length - 1)], 0.03, i * 1.0 + Math.random() * 0.12, music);
        }
      }
      chordIdx++;
      musicNext = now + 4;
    }
  }

  function setSound(on) { soundOn = on; if (master) master.gain.setTargetAtTime(on ? 0.85 : 0, ctx.currentTime, 0.1); }
  function setMusic(on) { musicOn = on; if (music) music.gain.setTargetAtTime(on ? 0.45 : 0, ctx.currentTime, 0.3); }

  root.LoShuAudio = {
    init: init, update: update, stone: stone, lift: lift, line: line, wrong: wrong, solved: solved,
    build: build, tea: tea, turtle: turtle, tap: tap,
    setSound: setSound, setMusic: setMusic
  };
})(this);
