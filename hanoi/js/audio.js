/* Sixty-Four Golden Discs: every sound is made here with Web Audio, no files.
 * Singing-bowl bells (lower for bigger discs), a soft wooden tock for each
 * move by hand, mountain wind, wind chimes, a purring cat and a slow
 * pentatonic music box. */
(function (root) {
  'use strict';

  var ctx = null, master, sfx, amb, music, verbIn;
  var whiteBuf, brownBuf;
  var soundOn = true, musicOn = true;
  var musicNext = 0, chordIdx = 0, chimeNext = 0;

  // D major pentatonic, soft and open
  var PENTA = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99, 880.0, 987.77];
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

    var verb = ctx.createConvolver(); verb.buffer = impulse(4.2, 2.4);
    verbIn = ctx.createGain();
    var verbOut = ctx.createGain(); verbOut.gain.value = 0.5;
    verbIn.connect(verb); verb.connect(verbOut); verbOut.connect(master);

    sfx = ctx.createGain(); sfx.gain.value = 0.8; sfx.connect(master);
    var sfxSend = ctx.createGain(); sfxSend.gain.value = 0.35; sfx.connect(sfxSend); sfxSend.connect(verbIn);
    amb = ctx.createGain(); amb.gain.value = 0.8; amb.connect(master);
    music = ctx.createGain(); music.gain.value = musicOn ? 0.5 : 0; music.connect(master);
    var musicSend = ctx.createGain(); musicSend.gain.value = 0.8; music.connect(musicSend); musicSend.connect(verbIn);

    whiteBuf = noise(4, false); brownBuf = noise(4, true);
    startWind();
    musicNext = ctx.currentTime + 2;
    chimeNext = ctx.currentTime + 6;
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

  function startWind() {
    var g = ctx.createGain(); g.gain.value = 0.05;
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 420; bp.Q.value = 0.6;
    var lfo = ctx.createOscillator(); lfo.frequency.value = 0.05;
    var lfoG = ctx.createGain(); lfoG.gain.value = 0.035; lfo.connect(lfoG); lfoG.connect(g.gain); lfo.start();
    var lfo2 = ctx.createOscillator(); lfo2.frequency.value = 0.031;
    var lfo2G = ctx.createGain(); lfo2G.gain.value = 180; lfo2.connect(lfo2G); lfo2G.connect(bp.frequency); lfo2.start();
    chain([loop(whiteBuf, 0.6), bp, g, amb]);
    var low = ctx.createGain(); low.gain.value = 0.06;
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 200;
    chain([loop(brownBuf, 0.7), lp, low, amb]);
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

  /* A singing bowl: inharmonic partials with long, slightly beating tails. */
  function bowl(freq, vol, dur, bus) {
    if (!ctx || !soundOn) return;
    var parts = [[1, 1], [2.71, 0.45], [5.15, 0.22], [8.2, 0.08]];
    parts.forEach(function (p, i) {
      tone(freq * p[0], { vol: vol * p[1], dur: dur / (1 + i * 0.6), attack: 0.004, bus: bus });
      tone(freq * p[0] * 1.004, { vol: vol * p[1] * 0.5, dur: dur / (1 + i * 0.6), attack: 0.004, bus: bus });
    });
  }

  /* Each disc that moves for the first time rings its own bell, lower for bigger discs. */
  function discBell(n) {
    var f = 880 * Math.pow(0.5, (n - 1) / 16); // 64 discs span four octaves down
    bowl(f, n === 64 ? 0.22 : 0.12, n >= 48 ? 7 : 4.5);
  }

  function tock() {
    if (!ctx || !soundOn) return;
    tone(520 + Math.random() * 60, { dur: 0.09, vol: 0.12, wave: 'triangle', glide: 0.7 });
    burst({ freq: 1800, q: 3, dur: 0.03, vol: 0.04 });
  }

  function buy() { tone(PENTA[5], { dur: 0.5, vol: 0.06, wave: 'triangle' }); tone(PENTA[7], { dur: 0.7, vol: 0.05, wave: 'triangle', delay: 0.08 }); }
  function build() { [0, 2, 4, 7].forEach(function (k, i) { tone(PENTA[k], { dur: 1.4, vol: 0.06, wave: 'triangle', delay: i * 0.12 }); }); }
  function pilgrim() { [6, 8].forEach(function (k, i) { tone(PENTA[k] * 2, { dur: 0.6, vol: 0.04, delay: i * 0.15 }); }); bowl(587, 0.06, 2.5); }

  function catPurr(seconds) {
    if (!ctx || !soundOn) return;
    var t = ctx.currentTime;
    var g = ctx.createGain(); g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.12, t + 0.6);
    g.gain.setValueAtTime(0.12, t + Math.max(1, Math.min(seconds, 6) - 1));
    g.gain.linearRampToValueAtTime(0, t + Math.min(seconds, 6));
    var am = ctx.createGain(); am.gain.value = 0.5;
    var lfo = ctx.createOscillator(); lfo.frequency.value = 24;
    var lfoG = ctx.createGain(); lfoG.gain.value = 0.5; lfo.connect(lfoG); lfoG.connect(am.gain);
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260;
    var src = loop(brownBuf, 1.2);
    chain([src, lp, am, g, sfx]);
    lfo.start(t); lfo.stop(t + 7); src.stop(t + 7);
    tone(700, { dur: 0.35, vol: 0.04, wave: 'triangle', glide: 1.3, delay: 0.05 }); // a little mrrp
  }

  function chime() {
    var n = 3 + Math.floor(Math.random() * 3);
    for (var i = 0; i < n; i++) {
      tone(PENTA[5 + Math.floor(Math.random() * 5)] * 2, { dur: 2.2, vol: 0.015 + Math.random() * 0.015, delay: i * (0.15 + Math.random() * 0.25), pan: Math.random() * 1.2 - 0.6, bus: amb });
    }
  }

  /* Called every frame. Schedules the music box and the odd wind chime. */
  function update() {
    if (!ctx) return;
    var now = ctx.currentTime;
    if (now > chimeNext) { if (soundOn) chime(); chimeNext = now + 12 + Math.random() * 20; }
    if (now > musicNext) {
      if (musicOn && soundOn) {
        var ch = CHORDS[chordIdx % CHORDS.length];
        tone(PENTA[ch[0]] / 2, { dur: 5, vol: 0.05, bus: music, attack: 0.4 });
        for (var i = 0; i < 4; i++) {
          if (Math.random() < 0.25) continue;
          var k = ch[Math.floor(Math.random() * 3)] + (Math.random() < 0.5 ? 3 : 0);
          tone(PENTA[Math.min(k, PENTA.length - 1)], { dur: 2.6, vol: 0.045, wave: 'triangle', delay: i * 0.9 + Math.random() * 0.1, bus: music });
        }
      }
      chordIdx++;
      musicNext = now + 3.6;
    }
  }

  function setSound(on) { soundOn = on; if (master) master.gain.setTargetAtTime(on ? 0.85 : 0, ctx.currentTime, 0.1); }
  function setMusic(on) { musicOn = on; if (music) music.gain.setTargetAtTime(on ? 0.5 : 0, ctx.currentTime, 0.3); }

  root.HanoiAudio = {
    init: init, update: update, discBell: discBell, tock: tock, buy: buy, build: build,
    pilgrim: pilgrim, catPurr: catPurr, bowl: bowl,
    setSound: setSound, setMusic: setMusic,
    soundOn: function () { return soundOn; }, musicOn: function () { return musicOn; }
  };
})(this);
