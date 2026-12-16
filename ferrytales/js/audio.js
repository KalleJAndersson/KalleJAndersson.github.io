/* Ferry Tales: every sound is made here with Web Audio, no files.
 * Lapping water, reeds in the wind, birds by day and crickets by night,
 * wooden knocks when someone boards, oar strokes, a jetty bell on landing
 * and a slow music box in F major pentatonic. */
(function (root) {
  'use strict';

  var ctx = null, master, sfx, amb, music, verbIn, birdBus, nightBus;
  var whiteBuf, brownBuf;
  var soundOn = true, musicOn = true;
  var musicNext = 0, barIdx = 0, birdNext = 0, cricketNext = 0;
  var night = 0; // 0 day .. 1 night, set by the page

  // F major pentatonic
  var PENTA = [174.61, 196.0, 220.0, 261.63, 293.66, 349.23, 392.0, 440.0, 523.25, 587.33, 698.46, 783.99];
  var BARS = [[0, 2, 4], [3, 5, 7], [1, 3, 6], [0, 4, 7], [2, 4, 7], [3, 6, 8]];

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18; comp.ratio.value = 3;
    master = ctx.createGain(); master.gain.value = soundOn ? 0.85 : 0;
    master.connect(comp); comp.connect(ctx.destination);

    var verb = ctx.createConvolver(); verb.buffer = impulse(2.8, 2.6);
    verbIn = ctx.createGain();
    var verbOut = ctx.createGain(); verbOut.gain.value = 0.45;
    verbIn.connect(verb); verb.connect(verbOut); verbOut.connect(master);

    sfx = ctx.createGain(); sfx.gain.value = 0.8; sfx.connect(master);
    var sfxSend = ctx.createGain(); sfxSend.gain.value = 0.25; sfx.connect(sfxSend); sfxSend.connect(verbIn);
    amb = ctx.createGain(); amb.gain.value = 0.8; amb.connect(master);
    birdBus = ctx.createGain(); birdBus.gain.value = 1; birdBus.connect(amb);
    var birdSend = ctx.createGain(); birdSend.gain.value = 0.5; birdBus.connect(birdSend); birdSend.connect(verbIn);
    nightBus = ctx.createGain(); nightBus.gain.value = 0; nightBus.connect(amb);
    music = ctx.createGain(); music.gain.value = musicOn ? 0.45 : 0; music.connect(master);
    var musicSend = ctx.createGain(); musicSend.gain.value = 0.7; music.connect(musicSend); musicSend.connect(verbIn);

    whiteBuf = noise(4, false); brownBuf = noise(4, true);
    startWater();
    musicNext = ctx.currentTime + 1.5;
    birdNext = ctx.currentTime + 3;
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

  function loop(buf, rate) {
    var s = ctx.createBufferSource(); s.buffer = buf; s.loop = true;
    s.playbackRate.value = rate || 1;
    s.start(0, Math.random() * buf.duration);
    return s;
  }

  function chain(nodes) { for (var i = 0; i < nodes.length - 1; i++) nodes[i].connect(nodes[i + 1]); return nodes[nodes.length - 1]; }

  /* Soft lapping: two filtered noise beds whose loudness swells slowly, like small waves on a jetty. */
  function startWater() {
    [[0.11, 380, 0.09], [0.17, 900, 0.05]].forEach(function (c, i) {
      var g = ctx.createGain(); g.gain.value = c[2];
      var lfo = ctx.createOscillator(); lfo.frequency.value = c[0];
      var lfoG = ctx.createGain(); lfoG.gain.value = c[2] * 0.8; lfo.connect(lfoG); lfoG.connect(g.gain); lfo.start();
      var f = ctx.createBiquadFilter(); f.type = i ? 'bandpass' : 'lowpass'; f.frequency.value = c[1]; f.Q.value = 0.7;
      chain([loop(i ? whiteBuf : brownBuf, 0.8), f, g, amb]);
    });
    // reeds in the wind
    var wg = ctx.createGain(); wg.gain.value = 0.02;
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 0.5;
    var wl = ctx.createOscillator(); wl.frequency.value = 0.04;
    var wlG = ctx.createGain(); wlG.gain.value = 0.018; wl.connect(wlG); wlG.connect(wg.gain); wl.start();
    chain([loop(whiteBuf, 1), bp, wg, amb]);
  }

  function tone(freq, opts) {
    if (!ctx || !soundOn) return;
    opts = opts || {};
    var t = ctx.currentTime + (opts.delay || 0), dur = opts.dur || 0.4;
    var o = ctx.createOscillator(); o.type = opts.wave || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (opts.glide) o.frequency.exponentialRampToValueAtTime(freq * opts.glide, t + (opts.glideTime || dur));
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
    var s = ctx.createBufferSource(); s.buffer = opts.brown ? brownBuf : whiteBuf;
    var f = ctx.createBiquadFilter(); f.type = opts.type || 'bandpass'; f.frequency.value = opts.freq || 1500; f.Q.value = opts.q || 0.8;
    if (opts.sweep) f.frequency.exponentialRampToValueAtTime(opts.sweep, t + dur);
    var g = ctx.createGain(); g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(opts.vol || 0.1, t + (opts.attack || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    chain([s, f, g, opts.bus || sfx]);
    s.start(t, Math.random() * 3); s.stop(t + dur + 0.02);
  }

  /* A hollow wooden knock: someone steps into the boat. Heavier passengers knock lower. */
  function board(weight) {
    var f = weight > 1 ? 150 : 210 + Math.random() * 30;
    tone(f, { dur: 0.16, vol: 0.22, wave: 'sine', glide: 0.6 });
    tone(f * 2.4, { dur: 0.06, vol: 0.05, wave: 'triangle' });
    burst({ freq: 900, q: 2, dur: 0.04, vol: 0.05 });
    burst({ freq: 400, q: 1, dur: 0.18, vol: 0.03, brown: true, delay: 0.05, type: 'lowpass' }); // the boat rocks
  }

  function unboard() {
    tone(260, { dur: 0.12, vol: 0.12, glide: 0.8 });
    burst({ freq: 1200, q: 2, dur: 0.03, vol: 0.03 });
  }

  /* Oar strokes across the river: a pull (swish) and a drip, n times over `sec` seconds. */
  function row(sec) {
    if (!ctx || !soundOn) return;
    var n = Math.max(2, Math.round(sec / 0.55));
    for (var i = 0; i < n; i++) {
      var d = i * (sec / n);
      burst({ freq: 700, sweep: 260, q: 0.9, dur: 0.38, vol: 0.12, attack: 0.08, delay: d });
      tone(900 + Math.random() * 300, { dur: 0.05, vol: 0.02, delay: d + 0.36, glide: 1.4 });
      tone(120, { dur: 0.08, vol: 0.05, delay: d, wave: 'triangle' }); // oarlock
    }
  }

  /* A small brass bell on the jetty. */
  function bell(pitch) {
    var f = pitch || 1046.5;
    [[1, 1], [2.76, 0.35], [5.4, 0.12]].forEach(function (p) {
      tone(f * p[0], { vol: 0.07 * p[1], dur: 1.8, attack: 0.003 });
      tone(f * p[0] * 1.003, { vol: 0.035 * p[1], dur: 1.8, attack: 0.003 });
    });
  }

  /* "Hmm, better not": two soft low notes falling. */
  function refuse() {
    tone(PENTA[4], { dur: 0.3, vol: 0.08, wave: 'triangle' });
    tone(PENTA[2], { dur: 0.5, vol: 0.08, wave: 'triangle', delay: 0.18 });
  }

  /* The predator's little growl or bleat, kept gentle. */
  function grumble() {
    if (!ctx || !soundOn) return;
    burst({ freq: 260, q: 3, dur: 0.35, vol: 0.05, brown: true });
    tone(110, { dur: 0.3, vol: 0.05, wave: 'sawtooth', glide: 0.9, delay: 0.02 });
  }

  function hint() { tone(PENTA[8], { dur: 0.9, vol: 0.05 }); tone(PENTA[10], { dur: 1.1, vol: 0.04, delay: 0.12 }); }

  function win() {
    [0, 2, 4, 5, 7, 9].forEach(function (k, i) { tone(PENTA[k] * 2, { dur: 1.2, vol: 0.06, wave: 'triangle', delay: i * 0.09 }); });
    tone(PENTA[0], { dur: 2.5, vol: 0.06, attack: 0.05 });
  }

  function star(i) { bell(880 * [1, 1.122, 1.335][i] * 1.2); }

  function gift() { [5, 7, 9].forEach(function (k, i) { tone(PENTA[k] * 2, { dur: 0.5, vol: 0.05, wave: 'triangle', delay: i * 0.07 }); }); }
  function buildSound() {
    [0, 2, 4, 7].forEach(function (k, i) { tone(PENTA[k], { dur: 1.4, vol: 0.07, wave: 'triangle', delay: i * 0.12 }); });
    for (var i = 0; i < 4; i++) tone(180 + i * 15, { dur: 0.1, vol: 0.12, delay: 0.5 + i * 0.16, glide: 0.6 }); // hammer
  }
  function tap() { tone(PENTA[7] * 2, { dur: 0.12, vol: 0.03, wave: 'triangle' }); }

  function bird() {
    // a little two- or three-note song with glides
    var base = 2200 + Math.random() * 1400, pan = Math.random() * 1.6 - 0.8, n = 2 + Math.floor(Math.random() * 3);
    for (var i = 0; i < n; i++) {
      tone(base * (1 + (Math.random() - 0.5) * 0.3), { dur: 0.12, vol: 0.02, glide: 1.3 + Math.random() * 0.3, delay: i * 0.14, pan: pan, bus: birdBus });
    }
  }

  function crickets() {
    var pan = Math.random() * 1.6 - 0.8;
    for (var i = 0; i < 6; i++) tone(4300 + Math.random() * 200, { dur: 0.03, vol: 0.012, delay: i * 0.05, pan: pan, bus: nightBus, wave: 'triangle' });
  }

  /* Called every frame. Schedules music, birds and crickets. */
  function update() {
    if (!ctx) return;
    var now = ctx.currentTime;
    if (now > birdNext) { if (soundOn && night < 0.6) bird(); birdNext = now + 4 + Math.random() * 9; }
    if (now > cricketNext) { if (soundOn && night > 0.4) crickets(); cricketNext = now + 0.7 + Math.random() * 1.4; }
    if (now > musicNext) {
      if (musicOn && soundOn) {
        var bar = BARS[barIdx % BARS.length], beat = 0.95;
        tone(PENTA[bar[0]] / 2, { dur: beat * 3.2, vol: 0.05, bus: music, attack: 0.3 });
        // a lilting three-beat bar
        for (var i = 0; i < 3; i++) {
          if (i > 0 && Math.random() < 0.3) continue;
          var k = bar[Math.floor(Math.random() * 3)] + (Math.random() < 0.5 ? 3 : 0);
          tone(PENTA[Math.min(k, PENTA.length - 1)] * 2, { dur: 2.2, vol: 0.035, wave: 'triangle', delay: i * beat + Math.random() * 0.04, bus: music });
        }
      }
      barIdx++;
      musicNext = now + 2.85;
    }
  }

  function setNight(v) {
    night = v;
    if (nightBus) nightBus.gain.setTargetAtTime(v, ctx.currentTime, 2);
    if (birdBus) birdBus.gain.setTargetAtTime(1 - v, ctx.currentTime, 2);
  }
  function setSound(on) { soundOn = on; if (master) master.gain.setTargetAtTime(on ? 0.85 : 0, ctx.currentTime, 0.1); }
  function setMusic(on) { musicOn = on; if (music) music.gain.setTargetAtTime(on ? 0.45 : 0, ctx.currentTime, 0.3); }

  root.FerryAudio = {
    init: init, update: update, board: board, unboard: unboard, row: row, bell: bell, refuse: refuse,
    grumble: grumble, hint: hint, win: win, star: star, gift: gift, build: buildSound, tap: tap,
    setNight: setNight, setSound: setSound, setMusic: setMusic
  };
})(this);
