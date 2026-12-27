/* Fossil Hunt sound: everything is synthesized with Web Audio, so there are no
   sound files to license or load. Scraping and digging are built from short
   "grains" of filtered noise plus tiny pebble ticks, so each stroke sounds a
   little different and the sound follows the material you are working in. */
(function (root) {
  'use strict';
  var ctx = null, master = null, sfxBus = null, ambBus = null, verb = null, verbSend = null;
  var white = null, brown = null, muted = false, ambNodes = [], ambTimer = null, ambId = null;
  var lastGrain = 0, lastTink = 0, tinkStep = 0;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.004; comp.release.value = 0.2;
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.9;
    master.connect(comp); comp.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 1; sfxBus.connect(master);
    ambBus = ctx.createGain(); ambBus.gain.value = 0.55; ambBus.connect(master);
    // a soft generated room/hall for chimes
    verb = ctx.createConvolver();
    var len = Math.floor(ctx.sampleRate * 2.2), ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var ch = 0; ch < 2; ch++) {
      var d = ir.getChannelData(ch);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }
    verb.buffer = ir;
    verbSend = ctx.createGain(); verbSend.gain.value = 0.35;
    verbSend.connect(verb); verb.connect(master);
    // noise sources
    var n = ctx.sampleRate * 2;
    white = ctx.createBuffer(1, n, ctx.sampleRate);
    brown = ctx.createBuffer(1, n, ctx.sampleRate);
    var w = white.getChannelData(0), b = brown.getChannelData(0), last = 0;
    for (var k = 0; k < n; k++) {
      w[k] = Math.random() * 2 - 1;
      last = (last + 0.02 * w[k]) / 1.02; b[k] = last * 3.5;
    }
    return ctx;
  }

  function rand(a, b) { return a + Math.random() * (b - a); }

  // one grain of filtered noise
  function grain(opt) {
    var c = ensure(); if (!c || muted) return;
    var t = c.currentTime + (opt.delay || 0);
    var src = c.createBufferSource(); src.buffer = opt.brown ? brown : white;
    src.playbackRate.value = opt.rate || 1;
    var f = c.createBiquadFilter(); f.type = opt.type || 'bandpass';
    f.frequency.setValueAtTime(opt.freq, t);
    if (opt.freqEnd) f.frequency.exponentialRampToValueAtTime(opt.freqEnd, t + opt.dur);
    f.Q.value = opt.q || 1;
    var g = c.createGain(), a = opt.attack || 0.004;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(opt.vol, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + opt.dur);
    src.connect(f); f.connect(g); g.connect(opt.bus || sfxBus);
    if (opt.pan !== undefined && c.createStereoPanner) {
      var p = c.createStereoPanner(); p.pan.value = opt.pan; g.disconnect(); g.connect(p); p.connect(opt.bus || sfxBus);
    }
    src.start(t, Math.random() * 1.5, opt.dur + 0.05);
  }

  function tone(opt) {
    var c = ensure(); if (!c || muted) return;
    var t = c.currentTime + (opt.delay || 0);
    var o = c.createOscillator(), g = c.createGain();
    o.type = opt.type || 'sine';
    o.frequency.setValueAtTime(opt.freq, t);
    if (opt.freqEnd) o.frequency.exponentialRampToValueAtTime(opt.freqEnd, t + opt.dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(opt.vol, t + (opt.attack || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t + opt.dur);
    o.connect(g); g.connect(sfxBus);
    if (opt.verb) g.connect(verbSend);
    o.start(t); o.stop(t + opt.dur + 0.05);
  }

  // little stones and crumbs tumbling off the tool
  function pebbles(count, bright, spread) {
    for (var i = 0; i < count; i++) {
      grain({ type: 'bandpass', freq: rand(2500, 5500) * bright, q: rand(6, 14), dur: rand(0.012, 0.03),
        vol: rand(0.05, 0.16), delay: rand(0, spread || 0.08), pan: rand(-0.4, 0.4) });
    }
  }

  /* Tool stroke. layer: 0 fine, 1 middle, 2 top. amount: how much was removed (0..~30). */
  function stroke(tool, layer, amount, rockHit, boneHit) {
    var c = ensure(); if (!c || muted) return;
    var now = c.currentTime;
    var gap = tool === 'brush' ? 0.05 : tool === 'scraper' ? 0.045 : 0.07;
    if (now - lastGrain < gap) return;
    lastGrain = now;
    var amt = Math.min(1, amount / (tool === 'spade' ? 18 : tool === 'scraper' ? 5 : 1.2));
    var pan = rand(-0.25, 0.25);
    if (tool === 'spade') {
      // crunchy bite into soil: low body + gritty mid + tumbling crumbs
      var body = [500, 750, 1100][layer];
      grain({ type: 'lowpass', freq: body * rand(0.85, 1.2), q: 0.8, dur: rand(0.11, 0.16), vol: 0.28 + amt * 0.5, brown: true, rate: 0.6, pan: pan });
      grain({ type: 'bandpass', freq: [1300, 1900, 2600][layer] * rand(0.85, 1.15), q: 1.4, dur: rand(0.06, 0.1), vol: 0.12 + amt * 0.25, delay: 0.01, pan: pan });
      if (amount > 0.5) pebbles(2 + Math.floor(amt * 6), layer === 0 ? 1.1 : 0.85, 0.15);
    } else if (tool === 'scraper') {
      // rasping metal blade over packed earth: rough bandpass with a quick tremolo
      var f0 = [2600, 2000, 1500][layer] * rand(0.88, 1.12);
      var parts = 3 + Math.floor(rand(0, 3));
      for (var i = 0; i < parts; i++) {
        grain({ type: 'bandpass', freq: f0 * rand(0.9, 1.1), freqEnd: f0 * rand(0.75, 1.25), q: rand(1.5, 3), dur: rand(0.02, 0.035),
          vol: 0.07 + amt * 0.2, delay: i * rand(0.012, 0.02), pan: pan });
      }
      grain({ type: 'highpass', freq: 5000, q: 0.7, dur: 0.05, vol: 0.03 + amt * 0.05, pan: pan });
      if (amount > 0.3 && Math.random() < 0.55) pebbles(1 + Math.floor(amt * 3), 1, 0.08);
    } else {
      // soft bristles: airy "shhh" whose brightness follows what you sweep
      var hp = [3800, 3000, 2600][layer] + (boneHit ? 1200 : 0);
      grain({ type: 'bandpass', freq: hp * rand(0.9, 1.15), freqEnd: hp * rand(1.1, 1.4), q: 0.6, dur: rand(0.12, 0.18),
        vol: 0.06 + amt * 0.1 + (boneHit ? 0.03 : 0), attack: 0.035, pan: pan });
      if (amount > 0.2 && Math.random() < 0.3) pebbles(1, 1.3, 0.1);
    }
    if (rockHit > 0.5) clink(tool);
    if (boneHit > 0.5 && tool !== 'brush' && Math.random() < 0.6) knock(tool);
  }

  // blade hits a buried stone
  function clink(tool) {
    var base = tool === 'spade' ? 1500 : 2300;
    tone({ freq: base * rand(0.95, 1.05), dur: 0.12, vol: 0.09, type: 'triangle' });
    tone({ freq: base * 2.76 * rand(0.97, 1.03), dur: 0.07, vol: 0.05 });
    grain({ type: 'highpass', freq: 4000, dur: 0.02, vol: 0.12 });
  }

  // metal on bone: a dull, worrying knock
  function knock(tool) {
    tone({ freq: tool === 'spade' ? 180 : 320, freqEnd: tool === 'spade' ? 90 : 200, dur: 0.09, vol: 0.18, type: 'triangle' });
    grain({ type: 'bandpass', freq: 900, q: 2, dur: 0.05, vol: 0.15 });
  }

  // first push of the spade into the ground
  function thunk() {
    tone({ freq: 140, freqEnd: 55, dur: 0.16, vol: 0.35 });
    grain({ type: 'lowpass', freq: 900, dur: 0.12, vol: 0.3, brown: true, rate: 0.5 });
  }

  // bone peeking through: gentle rising pentatonic tinks
  var PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
  function reveal(progress) {
    var c = ensure(); if (!c || muted) return;
    if (c.currentTime - lastTink < 0.09) return;
    lastTink = c.currentTime;
    var idx = Math.min(PENTA.length - 1, Math.floor(progress * (PENTA.length - 2)) + (tinkStep++ % 2));
    var f = 523.25 * Math.pow(2, PENTA[idx] / 12);
    tone({ freq: f, dur: 0.5, vol: 0.06, type: 'sine', verb: true });
    tone({ freq: f * 2, dur: 0.2, vol: 0.015, type: 'sine', verb: true });
  }

  function complete() {
    var notes = [0, 4, 7, 12, 16, 19, 24];
    notes.forEach(function (n, i) {
      var f = 392 * Math.pow(2, n / 12);
      tone({ freq: f, dur: 1.4, vol: 0.09, type: 'triangle', delay: i * 0.09, verb: true });
      tone({ freq: f * 3, dur: 0.5, vol: 0.015, delay: i * 0.09, verb: true });
    });
    grain({ type: 'highpass', freq: 6000, dur: 0.8, vol: 0.04, delay: 0.3, attack: 0.2 });
  }

  function newEntry() {
    [0, 7, 12].forEach(function (n, i) { tone({ freq: 784 * Math.pow(2, n / 12), dur: 0.6, vol: 0.06, delay: 0.5 + i * 0.12, verb: true }); });
  }

  // detector beep: pitch and loudness rise as you get warmer
  function beep(strength) {
    var f = 420 + strength * 900;
    tone({ freq: f, dur: 0.07, vol: 0.04 + strength * 0.08, type: 'sine' });
    if (strength > 0.88) tone({ freq: f * 1.5, dur: 0.06, vol: 0.04, type: 'sine', delay: 0.07 });
  }

  function miss() {
    thunk();
    grain({ type: 'bandpass', freq: 1200, freqEnd: 500, q: 0.7, dur: 0.35, vol: 0.12, delay: 0.05, attack: 0.03 });
    pebbles(4, 0.8, 0.25);
  }

  function hitSpot() {
    thunk();
    [0, 5, 9].forEach(function (n, i) { tone({ freq: 660 * Math.pow(2, n / 12), dur: 0.35, vol: 0.07, delay: 0.1 + i * 0.08, verb: true }); });
  }

  function click() { tone({ freq: 900, freqEnd: 700, dur: 0.05, vol: 0.06, type: 'triangle' }); }
  function page() { grain({ type: 'bandpass', freq: 3000, freqEnd: 1800, q: 0.8, dur: 0.22, vol: 0.08, attack: 0.04 }); }

  /* ---------- ambience ---------- */
  function stopAmbience() {
    ambNodes.forEach(function (n) { try { n.stop(); } catch (e) { /* already stopped */ } });
    ambNodes = []; ambId = null;
    if (ambTimer) { clearInterval(ambTimer); ambTimer = null; }
  }

  function loopNoise(buf, type, freq, q, vol, lfoRate, lfoDepth, freqLfo) {
    var c = ctx, src = c.createBufferSource(); src.buffer = buf; src.loop = true;
    var f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    var g = c.createGain(); g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(ambBus);
    if (lfoRate) {
      var l = c.createOscillator(), lg = c.createGain(); l.frequency.value = lfoRate; lg.gain.value = lfoDepth;
      l.connect(lg); lg.connect(g.gain); l.start(); ambNodes.push(l);
    }
    if (freqLfo) {
      var l2 = c.createOscillator(), lg2 = c.createGain(); l2.frequency.value = freqLfo[0]; lg2.gain.value = freqLfo[1];
      l2.connect(lg2); lg2.connect(f.frequency); l2.start(); ambNodes.push(l2);
    }
    src.start(0, Math.random() * 1.5); ambNodes.push(src);
  }

  function bird() {
    var f = rand(2200, 3800), n = 2 + Math.floor(rand(0, 4));
    for (var i = 0; i < n; i++) tone({ freq: f, freqEnd: f * rand(1.2, 1.6), dur: 0.07, vol: 0.025, delay: i * 0.11 });
  }
  function gull() { var f = rand(1100, 1400); for (var i = 0; i < 3; i++) tone({ freq: f, freqEnd: f * 0.75, dur: 0.18, vol: 0.02, type: 'triangle', delay: i * 0.22 }); }
  function drop() { tone({ freq: rand(900, 1600), freqEnd: rand(400, 700), dur: 0.07, vol: 0.03, verb: true }); }
  function chime() { tone({ freq: 1760 * Math.pow(2, PENTA[Math.floor(rand(0, 7))] / 12), dur: 1.2, vol: 0.012, verb: true }); }

  function ambience(id) {
    var c = ensure(); if (!c) return;
    if (ambId === id) return;
    stopAmbience(); ambId = id;
    if (!id) return;
    if (id === 'coast') {
      loopNoise(brown, 'lowpass', 500, 0.5, 0.35, 0.09, 0.3);
      loopNoise(white, 'bandpass', 1400, 0.6, 0.03, 0.09, 0.03);
      ambTimer = setInterval(function () { if (!muted && Math.random() < 0.25) gull(); }, 2500);
    } else if (id === 'desert') {
      loopNoise(white, 'bandpass', 700, 1.2, 0.08, 0.05, 0.06, [0.07, 300]);
      ambTimer = setInterval(function () { if (!muted && Math.random() < 0.15) pebbles(3, 0.7, 0.6); }, 3000);
    } else if (id === 'ice') {
      loopNoise(white, 'bandpass', 900, 3, 0.05, 0.06, 0.04, [0.05, 500]);
      loopNoise(white, 'bandpass', 2400, 12, 0.025, 0.11, 0.02, [0.03, 600]);
      ambTimer = setInterval(function () { if (!muted && Math.random() < 0.35) chime(); }, 2200);
    } else if (id === 'jungle') {
      loopNoise(white, 'lowpass', 1500, 0.5, 0.05, 0.2, 0.02);
      loopNoise(white, 'bandpass', 5200, 8, 0.012, 7, 0.01);
      ambTimer = setInterval(function () {
        if (muted) return;
        if (Math.random() < 0.5) bird();
        if (Math.random() < 0.3) drop();
      }, 1400);
    } else if (id === 'title') {
      loopNoise(brown, 'lowpass', 400, 0.5, 0.2, 0.08, 0.15);
    }
  }

  function setMuted(m) {
    muted = !!m;
    if (master) master.gain.setTargetAtTime(muted ? 0 : 0.9, ctx.currentTime, 0.05);
  }

  root.FJAudio = {
    unlock: ensure, stroke: stroke, thunk: thunk, reveal: reveal, complete: complete, newEntry: newEntry,
    beep: beep, miss: miss, hitSpot: hitSpot, click: click, page: page, ambience: ambience,
    setMuted: setMuted, isMuted: function () { return muted; }
  };
})(this);
