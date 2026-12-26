/* Fossiljakt: drawing, input and screens. Rules live in rules.js, sound in audio.js. */
(function () {
  'use strict';
  var FJ = window.FJ, SND = window.FJAudio;
  var W = 960, H = 600, FIELD_Y = 230, FIELD_H = H - FIELD_Y, ASPECT = FIELD_H / W;
  var PIT_X = 36, PIT_Y = 92, CELL = 4;

  /* ---------- text ---------- */
  var STR = {
    sv: {
      tagline: 'En mysig jakt på dinosauriefossil', start: 'Börja leta', book: 'Samlarbok', map: 'Karta', home: 'Startsidan',
      how: 'Svep metalldetektorn över marken. Ju varmare signal, desto närmare är fossilet. Gräv där det piper som mest, och skrapa och pensla sedan försiktigt fram fyndet.',
      whereTo: 'Vart vill du resa?', found: 'fossil hittade', left: 'Fossil kvar här: ', allFound: 'Alla fynd här är hittade!',
      exploreHint: 'Rör detektorn över marken. Klicka för att gräva där signalen är som starkast.',
      digHere: 'Gräv här', silent: 'Tyst...', cold: 'Kallt', cool: 'Svalt', warm: 'Ljummet', hot: 'Varmt!', burning: 'Hett! Gräv!',
      miss: ['Bara sand och småsten här.', 'Inget här. Signalen kommer från ett annat håll.', 'Hmm, bara en gammal kotte... nej, en sten.'],
      spade: 'Spade', spadeInfo: 'Snabb, men kan skada benet', scraper: 'Skrapa', scraperInfo: 'För jord och lera', brush: 'Pensel', brushInfo: 'Varsam, för sista lagret',
      uncovered: 'Frilagt', condition: 'Skick', leave: 'Lämna', digTitle: 'Utgrävning',
      tips: ['Börja med spaden för att ta bort det översta lagret.', 'Byt till skrapan när du ser att jorden blir mörkare.', 'Penseln skadar aldrig fossilet. Använd den nära benet.'],
      careful: 'Försiktigt! Spaden skadade fossilet.', carefulScrape: 'Akta, skrapan repar benet.',
      newFind: 'Nytt fynd i samlarboken!', better: 'Bättre skick än förra gången!', dupe: 'Du har hittat denna förut ({n} st)',
      keepLooking: 'Fortsätt leta', backToMap: 'Tillbaka till kartan', tripDone: 'Alla fossil på platsen är hittade!',
      bookTitle: 'Samlarboken', bookCount: '{a} av {b} fossil', close: 'Stäng', unknown: '???', unknownFact: 'Ett okänt fossil. Leta i {p} för att hitta det.',
      rarity: { common: 'Vanlig', uncommon: 'Ovanlig', special: 'Sällsynt', rare: 'Mycket sällsynt' },
      lang: 'English', allDone: 'Du har hittat alla 16 fossil. Grattis, mästerpaleontolog!'
    },
    en: {
      tagline: 'A cozy hunt for dinosaur fossils', start: 'Start exploring', book: 'Collection', map: 'Map', home: 'Title',
      how: 'Sweep the metal detector over the ground. The warmer the signal, the closer the fossil. Dig where it beeps the most, then scrape and brush the find free with care.',
      whereTo: 'Where do you want to go?', found: 'fossils found', left: 'Fossils left here: ', allFound: 'Everything here is found!',
      exploreHint: 'Move the detector over the ground. Click to dig where the signal is strongest.',
      digHere: 'Dig here', silent: 'Silent...', cold: 'Cold', cool: 'Cool', warm: 'Warm', hot: 'Hot!', burning: 'Burning! Dig!',
      miss: ['Just sand and pebbles here.', 'Nothing here. The signal comes from somewhere else.', 'Hmm, an old pine cone... no, a rock.'],
      spade: 'Spade', spadeInfo: 'Fast, but can harm the bone', scraper: 'Scraper', scraperInfo: 'For soil and clay', brush: 'Brush', brushInfo: 'Gentle, for the last layer',
      uncovered: 'Uncovered', condition: 'Condition', leave: 'Leave', digTitle: 'Excavation',
      tips: ['Start with the spade to clear the top layer.', 'Switch to the scraper when the soil turns darker.', 'The brush never harms the fossil. Use it near the bone.'],
      careful: 'Careful! The spade damaged the fossil.', carefulScrape: 'Watch out, the scraper scratches the bone.',
      newFind: 'New find for the collection!', better: 'Better condition than last time!', dupe: 'You have found this before ({n} total)',
      keepLooking: 'Keep looking', backToMap: 'Back to the map', tripDone: 'Every fossil here is found!',
      bookTitle: 'Collection book', bookCount: '{a} of {b} fossils', close: 'Close', unknown: '???', unknownFact: 'An unknown fossil. Search {p} to find it.',
      rarity: { common: 'Common', uncommon: 'Uncommon', special: 'Scarce', rare: 'Very rare' },
      lang: 'Svenska', allDone: 'You found all 16 fossils. Congratulations, master palaeontologist!'
    }
  };

  /* ---------- save ---------- */
  var SAVE_KEY = 'fossiljakt.save.v1';
  var save = { lang: 'sv', muted: false, col: {} };
  try { var raw = localStorage.getItem(SAVE_KEY); if (raw) save = Object.assign(save, JSON.parse(raw)); } catch (e) { /* storage blocked */ }
  function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ } }
  function t(k) { return STR[save.lang][k]; }
  function fmt(s, o) { return s.replace(/\{(\w+)\}/g, function (_, k) { return o[k]; }); }
  SND.setMuted(save.muted);

  /* ---------- dom ---------- */
  var $ = function (id) { return document.getElementById(id); };
  var stage = $('stage'), canvas = $('view'), ctx = canvas.getContext('2d');
  var scale = 1, pxr = 1;

  function resize() {
    // on a phone held sideways the stage gets wider than the 960 px playfield (see phone.js)
    var SW = window.PHONE ? PHONE.wideWidth(W, H) : W;
    stage.style.width = SW + 'px';
    scale = Math.min(window.innerWidth / SW, window.innerHeight / H);
    stage.style.transform = 'translate(-50%, -50%) scale(' + scale + ')';
    pxr = Math.min(2.5, Math.max(1, (window.devicePixelRatio || 1) * scale));
    canvas.width = Math.round(W * pxr); canvas.height = Math.round(H * pxr);
  }
  window.addEventListener('resize', resize);
  resize();

  function hexRgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  function mix(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
  function rgba(c, a) { return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + (a === undefined ? 1 : a) + ')'; }
  function biomeById(id) { for (var i = 0; i < FJ.BIOMES.length; i++) if (FJ.BIOMES[i].id === id) return FJ.BIOMES[i]; }
  function boneColors(fossil, biome) {
    return { bone: hexRgb(fossil.bone || biome.bone), detail: hexRgb(fossil.detail || biome.detail), glow: !!fossil.glow };
  }

  /* ---------- scenery painting ---------- */
  function gradient(g, x0, y0, x1, y1, stops) {
    var gr = g.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(function (s) { gr.addColorStop(s[0], s[1]); });
    return gr;
  }
  function blob(g, x, y, rx, ry, color) { g.fillStyle = color; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); }
  function cloud(g, x, y, s, a) {
    g.fillStyle = 'rgba(255,255,255,' + a + ')';
    [[0, 0, 40, 16], [-30, 6, 26, 12], [32, 5, 30, 13], [8, -10, 26, 14]].forEach(function (c) {
      g.beginPath(); g.ellipse(x + c[0] * s, y + c[1] * s, c[2] * s, c[3] * s, 0, 0, Math.PI * 2); g.fill();
    });
  }
  function ridge(g, y, amp, freq, phase, color, rough, R) {
    g.fillStyle = color; g.beginPath(); g.moveTo(0, H);
    for (var x = 0; x <= W; x += 8) {
      var yy = y + Math.sin(x * freq + phase) * amp + Math.sin(x * freq * 2.7 + phase * 1.3) * amp * 0.35 + (rough ? (R() - 0.5) * rough : 0);
      g.lineTo(x, yy);
    }
    g.lineTo(W, H); g.closePath(); g.fill();
  }

  function paintCoast(g, R) {
    g.fillStyle = gradient(g, 0, 0, 0, FIELD_Y, [[0, '#8fcbec'], [0.7, '#cfe8f0'], [1, '#fbe9c8']]); g.fillRect(0, 0, W, FIELD_Y);
    var sun = g.createRadialGradient(700, 70, 5, 700, 70, 120); sun.addColorStop(0, 'rgba(255,250,220,1)'); sun.addColorStop(0.2, 'rgba(255,240,190,.8)'); sun.addColorStop(1, 'rgba(255,240,190,0)');
    g.fillStyle = sun; g.fillRect(560, 0, 300, 200);
    cloud(g, 200, 60, 1.1, 0.85); cloud(g, 470, 40, 0.8, 0.7); cloud(g, 850, 90, 0.9, 0.6);
    g.fillStyle = gradient(g, 0, 140, 0, FIELD_Y, [[0, '#3f8db5'], [1, '#76c2d1']]); g.fillRect(0, 140, W, FIELD_Y - 140);
    // striped cliffs left and right
    function cliff(x0, x1, top, dir) {
      g.save(); g.beginPath(); g.moveTo(x0, FIELD_Y + 10);
      for (var x = x0; dir > 0 ? x <= x1 : x >= x1; x += 10 * dir) g.lineTo(x, top + Math.abs(x - x0) * 0.08 + (R() - 0.5) * 6 + (Math.abs(x - x0) > Math.abs(x1 - x0) * 0.75 ? (Math.abs(x - x0) - Math.abs(x1 - x0) * 0.75) * 1.6 : 0));
      g.lineTo(x1, FIELD_Y + 10); g.closePath(); g.clip();
      var cols = ['#d9c7a0', '#b9a98a', '#a4a9a8', '#cdb88d', '#8f9190', '#c7b38b'];
      for (var y = top - 30, k = 0; y < FIELD_Y + 10; k++) { var hh = 8 + R() * 16; g.fillStyle = cols[k % cols.length]; g.fillRect(Math.min(x0, x1) - 5, y, Math.abs(x1 - x0) + 10, hh); y += hh; }
      g.fillStyle = 'rgba(0,0,0,.12)'; for (var s = 0; s < 14; s++) { var sx = x0 + (x1 - x0) * R(); g.fillRect(sx, top, 2, FIELD_Y - top); }
      g.restore();
      g.fillStyle = '#7fa453'; g.beginPath(); g.moveTo(x0, top - 2);
      for (x = x0; dir > 0 ? x <= x1 * 0.8 + x0 * 0.2 : x >= x1 * 0.8 + x0 * 0.2; x += 10 * dir) g.lineTo(x, top + Math.abs(x - x0) * 0.08 - 4 + R() * 3);
      g.lineTo(x - 10 * dir, top + 10); g.lineTo(x0, top + 12); g.closePath(); g.fill();
    }
    cliff(-10, 330, 92, 1); cliff(970, 760, 110, -1);
    // beach
    g.fillStyle = gradient(g, 0, FIELD_Y, 0, H, [[0, '#e3d1a7'], [1, '#cdb487']]); g.fillRect(0, FIELD_Y, W, FIELD_H);
    for (var i = 0; i < 260; i++) {
      var x = R() * W, y = FIELD_Y + 12 + R() * FIELD_H, s = 1.5 + R() * 6 * (y - FIELD_Y) / FIELD_H;
      var c = 140 + R() * 80 | 0;
      blob(g, x, y, s, s * 0.7, 'rgb(' + c + ',' + (c - 5) + ',' + (c - 12) + ')');
      blob(g, x - s * 0.3, y - s * 0.3, s * 0.4, s * 0.25, 'rgba(255,255,255,.25)');
    }
    for (i = 0; i < 14; i++) { // shells
      x = 40 + R() * 880; y = FIELD_Y + 30 + R() * 320;
      g.fillStyle = ['#f3d9c9', '#f0e4d0', '#e9c3b0'][i % 3]; g.beginPath(); g.moveTo(x, y + 6); g.arc(x, y, 7, Math.PI, 0); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(150,100,80,.5)'; g.lineWidth = 1; for (var r = -2; r <= 2; r++) { g.beginPath(); g.moveTo(x, y + 6); g.lineTo(x + r * 3, y - 6); g.stroke(); }
    }
    g.strokeStyle = 'rgba(70,110,60,.55)'; g.lineWidth = 2.5; // seaweed at the tide line
    for (i = 0; i < 26; i++) { x = R() * W; y = FIELD_Y + 26 + R() * 18; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 10, y - 5, x + 22, y + 2); g.stroke(); }
  }

  function paintDesert(g, R) {
    g.fillStyle = gradient(g, 0, 0, 0, FIELD_Y, [[0, '#f29a5c'], [0.55, '#f9c98c'], [1, '#fde7bf']]); g.fillRect(0, 0, W, FIELD_Y);
    var sun = g.createRadialGradient(260, 150, 10, 260, 150, 160); sun.addColorStop(0, 'rgba(255,250,215,1)'); sun.addColorStop(0.18, 'rgba(255,235,180,.9)'); sun.addColorStop(1, 'rgba(255,220,160,0)');
    g.fillStyle = sun; g.fillRect(80, 0, 360, FIELD_Y);
    function mesa(x, w, h, col) {
      var b = FIELD_Y - 30; g.fillStyle = col; g.beginPath(); g.moveTo(x - 30, b); g.lineTo(x, b - h); g.lineTo(x + w, b - h); g.lineTo(x + w + 40, b); g.closePath(); g.fill();
      g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(x, b - h + 8, w, 4); g.fillRect(x - 6, b - h * 0.5, w + 14, 3);
    }
    mesa(430, 130, 95, '#d98a5f'); mesa(640, 90, 120, '#cd7652'); mesa(80, 60, 70, '#d98a5f');
    ridge(g, FIELD_Y - 30, 10, 0.006, 1, '#c96d4a', 0, R);
    ridge(g, FIELD_Y - 12, 14, 0.008, 3, '#e3a065', 0, R);
    g.fillStyle = gradient(g, 0, FIELD_Y, 0, H, [[0, '#f0c48a'], [1, '#e2a96c']]); g.fillRect(0, FIELD_Y, W, FIELD_H);
    g.strokeStyle = 'rgba(170,100,50,.22)'; g.lineWidth = 2; // wind ripples
    for (var i = 0; i < 60; i++) {
      var y = FIELD_Y + 10 + i * 6.3, ph = R() * 6;
      g.beginPath();
      for (var x = 0; x <= W; x += 12) { var yy = y + Math.sin(x * 0.02 + ph) * 5 + Math.sin(x * 0.05 + ph) * 2; x ? g.lineTo(x, yy) : g.moveTo(x, yy); }
      g.stroke();
    }
    for (i = 0; i < 40; i++) { var rx = R() * W, ry = FIELD_Y + 20 + R() * 340, s = 3 + R() * 8; blob(g, rx, ry, s, s * 0.6, '#b8684a'); blob(g, rx - s * 0.3, ry - s * 0.25, s * 0.45, s * 0.25, 'rgba(255,220,190,.35)'); }
    for (i = 0; i < 16; i++) { // dry shrubs
      x = R() * W; y = FIELD_Y + 30 + R() * 330; g.strokeStyle = '#7d6a3a'; g.lineWidth = 1.5;
      for (var k = 0; k < 9; k++) { var a = -Math.PI / 2 + (R() - 0.5) * 2.2, l = 8 + R() * 10; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
      blob(g, x, y + 1, 9, 3, 'rgba(120,60,30,.25)');
    }
  }

  function paintIce(g, R) {
    g.fillStyle = gradient(g, 0, 0, 0, FIELD_Y, [[0, '#1f2f5c'], [0.55, '#5f7fb4'], [0.85, '#c9b6d6'], [1, '#f2d5dc']]); g.fillRect(0, 0, W, FIELD_Y);
    for (var i = 0; i < 90; i++) { g.fillStyle = 'rgba(255,255,255,' + (0.3 + R() * 0.6) + ')'; g.fillRect(R() * W, R() * 110, 1.5, 1.5); }
    function peak(x, w, h, base) {
      g.fillStyle = '#e7eef7'; g.beginPath(); g.moveTo(x - w, base); g.lineTo(x, base - h); g.lineTo(x + w, base); g.closePath(); g.fill();
      g.fillStyle = '#a9bdd6'; g.beginPath(); g.moveTo(x, base - h); g.lineTo(x + w, base); g.lineTo(x + w * 0.2, base); g.closePath(); g.fill();
    }
    peak(160, 140, 110, FIELD_Y - 20); peak(380, 120, 80, FIELD_Y - 20); peak(640, 170, 130, FIELD_Y - 20); peak(860, 120, 90, FIELD_Y - 20);
    ridge(g, FIELD_Y - 16, 6, 0.01, 2, '#cddcec', 0, R);
    g.fillStyle = gradient(g, 0, FIELD_Y, 0, H, [[0, '#f4f8fc'], [1, '#e2ecf6']]); g.fillRect(0, FIELD_Y, W, FIELD_H);
    for (i = 0; i < 26; i++) { var x = R() * W, y = FIELD_Y + 20 + R() * 340, rx = 30 + R() * 90; blob(g, x, y, rx, rx * 0.16, 'rgba(160,190,225,.32)'); blob(g, x - 6, y - 4, rx * 0.9, rx * 0.1, 'rgba(255,255,255,.6)'); }
    g.strokeStyle = 'rgba(120,160,200,.45)'; g.lineWidth = 1.2; // cracks in blue ice
    for (i = 0; i < 10; i++) { x = R() * W; y = FIELD_Y + 40 + R() * 320; g.beginPath(); g.moveTo(x, y); for (var k = 0; k < 5; k++) { x += (R() - 0.3) * 30; y += (R() - 0.5) * 14; g.lineTo(x, y); } g.stroke(); }
    for (i = 0; i < 18; i++) { x = R() * W; y = FIELD_Y + 25 + R() * 340; var s = 4 + R() * 10; blob(g, x, y, s, s * 0.55, '#5d6272'); blob(g, x - 1, y - s * 0.45, s * 0.9, s * 0.25, '#ffffff'); }
  }

  function tree(g, x, base, h, col, R) {
    g.fillStyle = col; g.fillRect(x - h * 0.03, base - h, h * 0.06, h);
    for (var k = 0; k < 6; k++) blob(g, x + (R() - 0.5) * h * 0.5, base - h + (R() - 0.3) * h * 0.25, h * (0.15 + R() * 0.12), h * (0.1 + R() * 0.08), col);
  }
  function paintJungle(g, R) {
    g.fillStyle = gradient(g, 0, 0, 0, FIELD_Y, [[0, '#bfe0cf'], [1, '#e8f2df']]); g.fillRect(0, 0, W, FIELD_Y);
    var i;
    for (i = 0; i < 14; i++) tree(g, R() * W, FIELD_Y - 40, 150 + R() * 60, '#9cc3a6', R);
    g.fillStyle = 'rgba(235,245,232,.55)'; g.fillRect(0, 60, W, 120);
    for (i = 0; i < 12; i++) tree(g, R() * W, FIELD_Y - 40, 120 + R() * 50, '#6f9f74', R);
    g.fillStyle = 'rgba(235,245,232,.35)'; g.fillRect(0, 110, W, 80);
    for (i = 0; i < 9; i++) tree(g, R() * W, FIELD_Y - 36, 100 + R() * 40, '#3f7550', R);
    g.fillStyle = gradient(g, 0, FIELD_Y - 50, 0, FIELD_Y, [[0, '#5f9e93'], [1, '#7cb6a6']]); g.fillRect(0, FIELD_Y - 48, W, 50);
    g.fillStyle = '#3e6b3a'; for (i = 0; i < 40; i++) { var x = R() * W; g.beginPath(); g.moveTo(x - 10, FIELD_Y - 46); g.lineTo(x, FIELD_Y - 66 - R() * 20); g.lineTo(x + 10, FIELD_Y - 46); g.fill(); }
    g.fillStyle = gradient(g, 0, FIELD_Y, 0, H, [[0, '#8a6a45'], [0.25, '#6f7f3c'], [1, '#55652e']]); g.fillRect(0, FIELD_Y, W, FIELD_H);
    for (i = 0; i < 160; i++) { // fallen leaves
      x = R() * W; var y = FIELD_Y + 20 + R() * 350, s = 3 + R() * 5;
      g.save(); g.translate(x, y); g.rotate(R() * 6); blob(g, 0, 0, s, s * 0.45, ['#8a9a3a', '#a1873a', '#6d8a34', '#b2743a'][i % 4]); g.restore();
    }
    for (i = 0; i < 6; i++) { x = R() * W; y = FIELD_Y + 60 + R() * 280; blob(g, x, y, 40 + R() * 40, 10 + R() * 6, 'rgba(90,140,140,.55)'); blob(g, x - 8, y - 3, 22, 3, 'rgba(220,240,240,.4)'); }
    for (i = 0; i < 22; i++) { // ferns
      x = R() * W; y = FIELD_Y + 30 + R() * 350;
      for (var k = 0; k < 7; k++) {
        var a = -Math.PI / 2 + (k - 3) * 0.35, l = 18 + R() * 14;
        g.strokeStyle = '#2f5d2c'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.6, y + Math.sin(a) * l * 0.6 - 4, x + Math.cos(a) * l, y + Math.sin(a) * l + 3); g.stroke();
      }
    }
    for (i = 0; i < 14; i++) { x = R() * W; y = FIELD_Y + 30 + R() * 350; blob(g, x, y, 3, 3, '#f2a7c0'); blob(g, x, y, 1.2, 1.2, '#ffe28a'); }
  }

  var PAINTERS = { coast: paintCoast, desert: paintDesert, ice: paintIce, jungle: paintJungle };
  var bgCache = {};
  function background(id) {
    if (bgCache[id]) return bgCache[id];
    var c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2;
    var g = c.getContext('2d'); g.scale(2, 2);
    PAINTERS[id](g, FJ.rng(id.length * 977 + 13));
    bgCache[id] = c;
    return c;
  }

  // things that move: waves, aurora, drifting sand, fireflies
  function animate(g, id, time) {
    var i, x, y;
    if (id === 'coast') {
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.5;
      for (i = 0; i < 6; i++) {
        y = 150 + i * 13; g.beginPath();
        for (x = 0; x <= W; x += 10) { var yy = y + Math.sin(x * 0.03 + time * (0.6 + i * 0.1) + i) * 2; x ? g.lineTo(x, yy) : g.moveTo(x, yy); }
        g.stroke();
      }
      var surge = Math.sin(time * 0.5) * 6;
      g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.moveTo(0, FIELD_Y - 6);
      for (x = 0; x <= W; x += 10) g.lineTo(x, FIELD_Y + 4 + surge + Math.sin(x * 0.025 + time) * 3);
      g.lineTo(W, FIELD_Y - 6); g.closePath(); g.fill();
      g.fillStyle = 'rgba(118,194,209,.6)'; g.beginPath(); g.moveTo(0, FIELD_Y - 6);
      for (x = 0; x <= W; x += 10) g.lineTo(x, FIELD_Y + surge + Math.sin(x * 0.025 + time) * 3);
      g.lineTo(W, FIELD_Y - 6); g.closePath(); g.fill();
    } else if (id === 'ice') {
      g.save(); g.globalCompositeOperation = 'lighter';
      for (i = 0; i < 3; i++) {
        g.strokeStyle = i === 1 ? 'rgba(160,110,220,.13)' : 'rgba(90,240,170,.16)'; g.lineWidth = 26 - i * 6;
        g.beginPath();
        for (x = -20; x <= W + 20; x += 16) { y = 50 + i * 18 + Math.sin(x * 0.006 + time * 0.25 + i) * 22 + Math.sin(x * 0.017 - time * 0.4) * 8; x > -20 ? g.lineTo(x, y) : g.moveTo(x, y); }
        g.stroke();
      }
      g.restore();
      for (i = 0; i < 26; i++) {
        var tw = Math.sin(time * 3 + i * 7.1); if (tw < 0.6) continue;
        x = (i * 397) % W; y = FIELD_Y + 20 + (i * 211) % 340;
        g.fillStyle = 'rgba(255,255,255,' + (tw - 0.6) * 2.2 + ')'; g.fillRect(x - 3, y, 7, 1); g.fillRect(x, y - 3, 1, 7);
      }
    } else if (id === 'desert') {
      g.fillStyle = 'rgba(200,140,80,.5)';
      for (i = 0; i < 40; i++) { x = ((i * 173 + time * (40 + i % 5 * 15)) % (W + 40)) - 20; y = FIELD_Y + 10 + (i * 89) % 360 + Math.sin(time * 2 + i) * 3; g.fillRect(x, y, 2, 1.2); }
    } else if (id === 'jungle') {
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.2;
      for (i = 0; i < 8; i++) { x = (i * 131 + time * 25) % W; y = FIELD_Y - 30 + (i % 4) * 7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 24, y); g.stroke(); }
      for (i = 0; i < 14; i++) {
        x = (i * 271 + Math.sin(time * 0.3 + i) * 40) % W; y = FIELD_Y + 40 + (i * 157) % 300 + Math.sin(time * 0.8 + i * 2) * 14;
        var a = 0.35 + 0.35 * Math.sin(time * 2 + i);
        g.fillStyle = 'rgba(255,240,150,' + a + ')'; g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill();
      }
    }
  }

  /* ---------- fossil art ---------- */
  var artCache = {};
  function edgeDistance(mask, w, h) {
    var d = new Uint8Array(w * h), i, x, y;
    for (i = 0; i < mask.length; i++) d[i] = mask[i] ? 9 : 0;
    for (y = 1; y < h; y++) for (x = 1; x < w - 1; x++) { i = y * w + x; if (d[i]) d[i] = Math.min(d[i], d[i - 1] + 1, d[i - w] + 1, d[i - w - 1] + 1, d[i - w + 1] + 1); }
    for (y = h - 2; y >= 0; y--) for (x = w - 2; x > 0; x--) { i = y * w + x; if (d[i]) d[i] = Math.min(d[i], d[i + 1] + 1, d[i + w] + 1, d[i + w + 1] + 1, d[i + w - 1] + 1); }
    return d;
  }

  // shared bone shading so the dig and the book look the same
  function shadeBone(mask, edge, i, w, cols, noise) {
    var base = mask[i] === 2 ? cols.detail : cols.bone;
    var e = Math.min(edge[i], 5) / 5;
    var light = 0.74 + 0.26 * e;
    if (!mask[i - w - 1] || !mask[i - w]) light += 0.12;
    if (!mask[i + w + 1] || !mask[i + w]) light -= 0.16;
    light += (noise - 0.5) * 0.08;
    var c = [base[0] * light, base[1] * light, base[2] * light];
    if (cols.glow) c = mix(c, [255, 210, 120], 0.25 * e);
    return c;
  }

  function fossilArt(id, silhouette) {
    var key = id + (silhouette ? '-s' : '');
    if (artCache[key]) return artCache[key];
    var w = FJ.GRID_W, h = FJ.GRID_H, mask = FJ.rasterize(id, w, h), edge = edgeDistance(mask, w, h);
    var f = FJ.FOSSIL_BY_ID[id], cols = boneColors(f, biomeById(f.biome));
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var g = c.getContext('2d'), img = g.createImageData(w, h), R = FJ.rng(7);
    for (var i = 0; i < mask.length; i++) {
      if (!mask[i]) continue;
      var col = silhouette ? [120, 104, 84] : shadeBone(mask, edge, i, w, cols, R());
      img.data[i * 4] = col[0]; img.data[i * 4 + 1] = col[1]; img.data[i * 4 + 2] = col[2]; img.data[i * 4 + 3] = silhouette ? 150 : 255;
    }
    g.putImageData(img, 0, 0);
    artCache[key] = c;
    return c;
  }

  function drawArt(cv, id, silhouette, bg) {
    var g = cv.getContext('2d');
    g.clearRect(0, 0, cv.width, cv.height);
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, cv.width, cv.height); }
    g.imageSmoothingEnabled = false;
    g.drawImage(fossilArt(id, silhouette), 0, 0, cv.width, cv.height);
  }

  /* ---------- state ---------- */
  var mode = 'title', biome = null, trip = null, site = null, siteSpot = -1, siteCols = null, siteEdge = null;
  var tool = 'spade', pointer = { x: W / 2, y: H * 0.7, inside: false, down: false, type: 'mouse' };
  var particles = [], ripples = [], lastBeep = 0, sig = { strength: 0 }, smoothSig = 0;
  var gridCanvas = document.createElement('canvas'); gridCanvas.width = FJ.GRID_W; gridCanvas.height = FJ.GRID_H;
  var gridCtx = gridCanvas.getContext('2d'), gridImg = gridCtx.createImageData(FJ.GRID_W, FJ.GRID_H), gridDirty = true;
  var lastApply = null, holdTimer = 0, tipIndex = 0, warnedAt = 0, titleBiome = 0, titleSwap = 0;

  function show(id, on) { $(id).classList.toggle('hidden', !on); }

  function setMode(m) {
    mode = m;
    show('title', m === 'title'); show('map', m === 'map');
    show('exploreHud', m === 'explore'); show('digHud', m === 'dig');
    canvas.style.cursor = m === 'explore' || m === 'dig' ? 'none' : 'default';
    if (m === 'title' || m === 'map') SND.ambience(m === 'title' ? 'title' : null);
    if ((m === 'explore' || m === 'dig') && biome) SND.ambience(biome.id);
  }

  var toastTimer = 0;
  function toast(text, ms) {
    var el = $('toast'); el.textContent = text; show('toast', true);
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { show('toast', false); }, ms || 2200);
  }

  /* ---------- language ---------- */
  function applyLang() {
    document.documentElement.lang = save.lang;
    Array.prototype.forEach.call(document.querySelectorAll('[data-t]'), function (el) { el.textContent = t(el.getAttribute('data-t')); });
    $('langBtn').textContent = t('lang');
    if (mode === 'explore') updateExploreHud();
    if (mode === 'dig') updateDigHud();
    buildMap();
  }

  function updateMute() {
    Array.prototype.forEach.call(document.querySelectorAll('.muteBtn'), function (b) { b.classList.toggle('off', save.muted); });
  }

  /* ---------- map ---------- */
  function buildMap() {
    var wrap = $('places'); wrap.innerHTML = '';
    FJ.BIOMES.forEach(function (b) {
      var p = FJ.biomeProgress(save.col, b.id);
      var card = document.createElement('button'); card.className = 'place-card';
      var cv = document.createElement('canvas'); cv.width = 370; cv.height = 232;
      cv.getContext('2d').drawImage(background(b.id), 0, 0, W * 2, H * 2, 0, 0, 370, 232);
      card.appendChild(cv);
      var nm = document.createElement('b'); nm.textContent = b.name[save.lang]; card.appendChild(nm);
      var bl = document.createElement('p'); bl.textContent = b.blurb[save.lang]; card.appendChild(bl);
      var pr = document.createElement('span'); pr.className = 'prog'; pr.textContent = p.found + ' / ' + p.total + ' ' + t('found'); card.appendChild(pr);
      card.addEventListener('click', function () { SND.click(); startTrip(b.id); });
      wrap.appendChild(card);
    });
  }

  /* ---------- explore ---------- */
  function startTrip(id) {
    biome = biomeById(id);
    trip = FJ.planTrip(id, (Date.now() & 0x7fffffff) ^ (Math.random() * 1e9), save.col, ASPECT, 3);
    $('placeName').textContent = biome.name[save.lang];
    setMode('explore');
    updateExploreHud();
  }

  function updateExploreHud() {
    if (!trip) return;
    $('placeName').textContent = biome.name[save.lang];
    var left = FJ.remaining(trip);
    $('leftText').textContent = left ? t('left') + left : t('allFound');
  }

  var leds = [];
  (function () { for (var i = 0; i < 10; i++) { var el = document.createElement('i'); $('leds').appendChild(el); leds.push(el); } })();
  var LED_COLS = ['#4a8fd0', '#4fa6c9', '#59b9a6', '#76c07a', '#a6c95a', '#d6c44a', '#eaa43f', '#ef8236', '#ec5d30', '#e33b2e'];
  function updateMeter(s) {
    var n = Math.round(s * 10);
    for (var i = 0; i < 10; i++) leds[i].style.background = i < n ? LED_COLS[i] : '#3a342d';
    var word = s < 0.04 ? t('silent') : s < 0.25 ? t('cold') : s < 0.5 ? t('cool') : s < 0.72 ? t('warm') : s < 0.9 ? t('hot') : t('burning');
    $('meterText').textContent = word;
  }

  function fieldPos(x, y) { return { x: x / W, y: (y - FIELD_Y) / W }; }

  function digAt(x, y) {
    if (y < FIELD_Y + 4) return;
    var p = fieldPos(x, y), res = FJ.tryDig(trip, p.x, p.y);
    if (res.hit) {
      SND.hitSpot();
      burst(x, y, hexRgb(biome.layers[2]), 30, 'chunk');
      siteSpot = res.index;
      setTimeout(function () { startDig(res.fossil); }, 450);
    } else {
      SND.miss();
      burst(x, y, hexRgb(biome.layers[2]), 18, 'chunk');
      var msgs = t('miss'); toast(msgs[Math.floor(Math.random() * msgs.length)]);
    }
  }

  function drawExplore(time) {
    ctx.drawImage(background(biome.id), 0, 0, W, H);
    animate(ctx, biome.id, time);
    var dirt = hexRgb(biome.layers[1]);
    trip.misses.forEach(function (m) {
      var x = m.x * W, y = FIELD_Y + m.y * W;
      blob(ctx, x, y, 14, 6, rgba(dirt, 0.55)); blob(ctx, x + 3, y - 2, 6, 3, rgba(mix(dirt, [0, 0, 0], 0.3), 0.5));
    });
    trip.spots.forEach(function (s) {
      if (!s.found) return;
      var x = s.x * W, y = FIELD_Y + s.y * W;
      blob(ctx, x, y, 22, 9, rgba(mix(hexRgb(biome.deep), [0, 0, 0], 0.2), 0.8));
      blob(ctx, x, y + 2, 16, 5, rgba(hexRgb(biome.deep), 0.9));
      ctx.strokeStyle = '#6b4a2b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 18, y + 2); ctx.lineTo(x + 18, y - 26); ctx.stroke();
      ctx.fillStyle = '#e8573f'; ctx.beginPath(); ctx.moveTo(x + 18, y - 26); ctx.lineTo(x + 34, y - 21); ctx.lineTo(x + 18, y - 16); ctx.fill();
    });
    // ripples from each beep
    ripples = ripples.filter(function (r) { return time - r.t < 0.8; });
    ripples.forEach(function (r) {
      var k = (time - r.t) / 0.8;
      ctx.strokeStyle = 'rgba(255,' + (230 - r.s * 150 | 0) + ',' + (120 - r.s * 80 | 0) + ',' + (1 - k) * (0.3 + r.s * 0.5) + ')';
      ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(r.x, r.y, 20 + k * 50, (20 + k * 50) * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
    });
    if (pointer.inside && pointer.y > FIELD_Y) drawDetector(pointer.x, pointer.y, smoothSig, time);
  }

  function drawDetector(x, y, s, time) {
    blob(ctx, x, y + 4, 30, 11, 'rgba(0,0,0,.18)');
    var glow = ctx.createRadialGradient(x, y, 2, x, y, 40);
    glow.addColorStop(0, 'rgba(255,' + (220 - s * 160 | 0) + ',80,' + (0.1 + s * 0.45) + ')'); glow.addColorStop(1, 'rgba(255,200,80,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.ellipse(x, y, 40, 18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2d2a26'; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(x, y, 26, 11, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#f2b33d'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, y, 26, 11, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#3b3631'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x + 6, y - 8); ctx.lineTo(x + 46, y - 92); ctx.stroke();
    ctx.fillStyle = '#2d2a26'; ctx.fillRect(x + 34, y - 78, 20, 14);
    var led = s > 0.88 ? (Math.sin(time * 30) > 0 ? '#ff5a3c' : '#ffb03c') : s > 0.04 ? rgba(mix([80, 160, 220], [255, 90, 60], s)) : '#555';
    ctx.fillStyle = led; ctx.beginPath(); ctx.arc(x + 44, y - 71, 4, 0, 7); ctx.fill();
  }

  /* ---------- dig ---------- */
  function startDig(fossilId) {
    site = FJ.newSite(fossilId, (Math.random() * 1e9) | 0);
    var f = FJ.FOSSIL_BY_ID[fossilId];
    siteCols = boneColors(f, biome);
    siteEdge = edgeDistance(site.mask, site.W, site.H);
    gridDirty = true; particles = []; tipIndex = 0;
    $('digTitle').textContent = t('digTitle') + ' · ' + biome.name[save.lang];
    setTool('spade');
    setMode('dig');
    updateDigHud();
  }

  function setTool(id) {
    tool = id;
    Array.prototype.forEach.call(document.querySelectorAll('.tool'), function (b) { b.classList.toggle('active', b.getAttribute('data-tool') === id); });
  }

  function starText(n) { var s = ''; for (var i = 0; i < 3; i++) s += i < n ? '★' : '☆'; return s; }
  function updateDigHud() {
    if (!site) return;
    var p = FJ.progress(site);
    $('progFill').style.width = Math.min(100, p / FJ.DONE_AT * 100) + '%';
    $('condFill').style.width = site.condition + '%';
    $('condStars').textContent = starText(FJ.stars(site.condition));
    $('digTip').textContent = t('tips')[tipIndex];
  }

  function applyAt(gx, gy) {
    var res = FJ.applyTool(site, tool, gx, gy);
    gridDirty = true;
    var c = Math.max(0, Math.min(site.W * site.H - 1, Math.floor(gy) * site.W + Math.floor(gx)));
    var layer = res.layer[2] >= res.layer[1] && res.layer[2] >= res.layer[0] ? 2 : res.layer[1] >= res.layer[0] ? 1 : 0;
    if (res.removed < 0.01) layer = FJ.layerOf(site.depth[c]);
    SND.stroke(tool, layer, res.removed, res.rock, res.bone);
    var sx = PIT_X + gx * CELL, sy = PIT_Y + gy * CELL;
    if (res.removed > 0.05) {
      var col = hexRgb(biome.layers[layer]);
      var n = Math.min(tool === 'spade' ? 14 : 6, Math.ceil(res.removed * (tool === 'brush' ? 3 : 0.8)));
      burst(sx, sy, col, n, tool === 'brush' ? 'dust' : 'chunk');
      if (tool !== 'spade') burst(sx, sy, col, Math.ceil(n / 2), 'dust');
    }
    if (res.exposed > 0) {
      SND.reveal(FJ.progress(site));
      for (var i = 0; i < Math.min(4, res.exposed); i++) particles.push({ x: sx + (Math.random() - 0.5) * 20, y: sy + (Math.random() - 0.5) * 20, vx: 0, vy: -8, life: 0.7, max: 0.7, kind: 'spark', size: 3 });
    }
    // gentle tips as you go
    var p = FJ.progress(site);
    if (tipIndex === 0 && site.strokes > 25) tipIndex = 1;
    if (tipIndex === 1 && p > 0.04) tipIndex = 2;
    if (res.damage > 0.08) {
      var now = performance.now();
      $('condFill').classList.add('hurt'); setTimeout(function () { $('condFill').classList.remove('hurt'); }, 160);
      if (now - warnedAt > 2500) { toast(tool === 'spade' ? t('careful') : t('carefulScrape')); warnedAt = now; }
    }
    updateDigHud();
    if (FJ.isDone(site) && !site.done) completeDig();
  }

  function strokeTo(x, y) {
    var gx = (x - PIT_X) / CELL, gy = (y - PIT_Y) / CELL;
    if (!lastApply) { applyAt(gx, gy); lastApply = { x: gx, y: gy }; return; }
    var dx = gx - lastApply.x, dy = gy - lastApply.y, d = Math.hypot(dx, dy), step = Math.max(1, FJ.TOOLS[tool].r * 0.4);
    if (d < step) return;
    var n = Math.floor(d / step);
    for (var i = 1; i <= n && site && !site.done; i++) applyAt(lastApply.x + dx * i / n, lastApply.y + dy * i / n);
    lastApply = { x: gx, y: gy };
  }

  function inPit(x, y) { return x >= PIT_X - 10 && y >= PIT_Y - 10 && x <= PIT_X + FJ.GRID_W * CELL + 10 && y <= PIT_Y + FJ.GRID_H * CELL + 10; }

  function completeDig() {
    if (window.Mailbox) Mailbox.finished(); // the round is over
    FJ.finish(site); gridDirty = true;
    pointer.down = false; lastApply = null;
    SND.complete();
    var cx = PIT_X + site.W * CELL / 2, cy = PIT_Y + site.H * CELL / 2;
    for (var i = 0; i < 40; i++) {
      var a = Math.random() * 6.28, sp = 60 + Math.random() * 160;
      particles.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1.2, max: 1.2, kind: 'spark', size: 3 + Math.random() * 3 });
    }
    var stars = FJ.stars(site.condition), id = site.id;
    if (window.Leaderboard && Leaderboard.season) Leaderboard.season({ level: id, stars: stars });
    var res = FJ.addToCollection(save.col, id, stars);
    trip.spots[siteSpot].found = true;
    persist();
    setTimeout(function () { showFound(id, stars, res); }, 1300);
  }

  function showFound(id, stars, res) {
    var f = FJ.FOSSIL_BY_ID[id];
    drawArt($('foundArt'), id, false, '#efe2c4');
    var g = $('foundArt').getContext('2d');
    var vg = g.createRadialGradient(240, 165, 80, 240, 165, 300); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(120,80,40,.35)');
    g.fillStyle = vg; g.fillRect(0, 0, 480, 330);
    $('foundName').textContent = f.name[save.lang];
    $('foundStars').innerHTML = '★'.repeat(stars) + '<span class="dim">' + '★'.repeat(3 - stars) + '</span>';
    $('foundFact').textContent = f.fact[save.lang];
    $('foundBadge').textContent = res.isNew ? t('newFind') : res.better ? t('better') : fmt(t('dupe'), { n: save.col[id].count });
    var done = FJ.remaining(trip) === 0;
    $('foundBtn').textContent = done ? t('backToMap') : t('keepLooking');
    $('foundBtn').dataset.next = done ? 'map' : 'explore';
    show('found', true);
    if (res.isNew) SND.newEntry();
  }

  function renderGrid() {
    var s = site, Wg = s.W, d = s.depth, m = s.mask, data = gridImg.data;
    var L = biome.layers.map(hexRgb), deep = hexRgb(biome.deep), stone = [150, 146, 138];
    for (var y = 0; y < s.H; y++) {
      for (var x = 0; x < Wg; x++) {
        var i = y * Wg + x, h = d[i], n = s.noise[i], c;
        var tl = (x > 0 && y > 0) ? d[i - Wg - 1] : h, br = (x < Wg - 1 && y < s.H - 1) ? d[i + Wg + 1] : h;
        if (m[i] && h < 0.35) {
          var bone = shadeBone(m, siteEdge, i, Wg, siteCols, n);
          if (s.dmg[i] > 0.12) {
            bone = mix(bone, [70, 55, 40], Math.min(0.55, s.dmg[i] * 0.6));
            if (n < s.dmg[i] * 0.35) bone = mix(bone, [40, 30, 22], 0.7);
          }
          var cover = h / 0.35;
          c = cover > 0 ? mix(bone, mix(L[0], [255, 255, 255], 0.08 + n * 0.06), Math.min(1, cover * 1.15)) : bone;
        } else if (h <= 0.04) {
          var sh = Math.max(0, Math.min(0.45, (tl - h) * 0.35));
          c = mix(deep, [0, 0, 0], sh);
          c = mix(c, [255, 255, 255], (n - 0.5) * 0.1 + 0.02);
          if (m[i - Wg - 1] || m[i - 1] || m[i - Wg]) c = mix(c, [0, 0, 0], 0.25);
        } else {
          var lay = FJ.layerOf(h), frac = h - lay;
          c = L[lay];
          if (s.rock[i] && lay === 1) c = mix(stone, [255, 255, 255], n * 0.2);
          c = mix(c, frac > 0.5 ? [255, 255, 255] : [0, 0, 0], Math.abs(frac - 0.5) * 0.14);
          c = mix(c, n > 0.5 ? [255, 255, 255] : [0, 0, 0], Math.abs(n - 0.5) * 0.14);
          var lit = Math.max(-0.35, Math.min(0.3, (br - tl) * 0.45));
          c = lit > 0 ? mix(c, [255, 250, 235], lit) : mix(c, [0, 0, 0], -lit);
        }
        data[i * 4] = c[0]; data[i * 4 + 1] = c[1]; data[i * 4 + 2] = c[2]; data[i * 4 + 3] = 255;
      }
    }
    gridCtx.putImageData(gridImg, 0, 0);
    gridDirty = false;
  }

  function drawDig(time) {
    ctx.drawImage(background(biome.id), 0, FIELD_Y * 2, W * 2, FIELD_H * 2, 0, 0, W, H);
    ctx.fillStyle = 'rgba(30,20,10,.28)'; ctx.fillRect(0, 0, W, H);
    var gw = FJ.GRID_W * CELL, gh = FJ.GRID_H * CELL;
    // pit frame: wooden boards and string grid like a real dig
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(PIT_X - 10, PIT_Y - 6, gw + 24, gh + 22);
    ctx.fillStyle = '#8b6440'; ctx.fillRect(PIT_X - 14, PIT_Y - 14, gw + 28, gh + 28);
    ctx.fillStyle = '#a57a50'; ctx.fillRect(PIT_X - 14, PIT_Y - 14, gw + 28, 6); ctx.fillRect(PIT_X - 14, PIT_Y - 14, 6, gh + 28);
    if (gridDirty) renderGrid();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(gridCanvas, PIT_X, PIT_Y, gw, gh);
    ctx.imageSmoothingEnabled = true;
    var inner = ctx.createLinearGradient(0, PIT_Y, 0, PIT_Y + 18); inner.addColorStop(0, 'rgba(0,0,0,.35)'); inner.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = inner; ctx.fillRect(PIT_X, PIT_Y, gw, 18);
    ctx.strokeStyle = 'rgba(255,250,230,.22)'; ctx.lineWidth = 1;
    for (var gx = 1; gx < 4; gx++) { ctx.beginPath(); ctx.moveTo(PIT_X + gw * gx / 4, PIT_Y); ctx.lineTo(PIT_X + gw * gx / 4, PIT_Y + gh); ctx.stroke(); }
    for (var gy = 1; gy < 3; gy++) { ctx.beginPath(); ctx.moveTo(PIT_X, PIT_Y + gh * gy / 3); ctx.lineTo(PIT_X + gw, PIT_Y + gh * gy / 3); ctx.stroke(); }
    ctx.fillStyle = '#f2e6c8'; ctx.font = '11px sans-serif';
    'ABCD'.split('').forEach(function (l, k) { ctx.fillText(l, PIT_X + gw * (k + 0.5) / 4 - 3, PIT_Y - 3); });
    if (site.done) {
      var k = Math.min(1, (time % 2.4) / 1.2);
      var sx = PIT_X + k * gw * 1.4 - 120;
      ctx.save(); ctx.beginPath(); ctx.rect(PIT_X, PIT_Y, gw, gh); ctx.clip();
      var sg = ctx.createLinearGradient(sx, 0, sx + 120, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,250,220,.25)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sg; ctx.fillRect(sx, PIT_Y, 120, gh); ctx.restore();
    }
    if (pointer.inside && inPit(pointer.x, pointer.y) && !site.done) drawToolCursor(pointer.x, pointer.y);
  }

  function drawToolCursor(x, y) {
    var r = FJ.TOOLS[tool].r * CELL;
    ctx.strokeStyle = 'rgba(255,250,235,.8)'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.5 + (pointer.down ? 0.15 : 0));
    if (tool === 'spade') {
      ctx.fillStyle = '#6b4a2b'; ctx.fillRect(-2, -58, 5, 40);
      ctx.fillStyle = '#9aa3ad'; ctx.beginPath(); ctx.moveTo(-10, -20); ctx.lineTo(11, -20); ctx.lineTo(11, -6); ctx.quadraticCurveTo(0, 6, -10, -6); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#4d5560'; ctx.lineWidth = 1.5; ctx.stroke();
    } else if (tool === 'scraper') {
      ctx.fillStyle = '#8a5a32'; ctx.fillRect(-2.5, -44, 5, 26);
      ctx.fillStyle = '#c4ccd4'; ctx.beginPath(); ctx.moveTo(-9, -18); ctx.lineTo(9, -18); ctx.lineTo(0, 2); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#4d5560'; ctx.lineWidth = 1.5; ctx.stroke();
    } else {
      ctx.fillStyle = '#b5733d'; ctx.fillRect(-2.5, -46, 5, 26);
      ctx.fillStyle = '#b8b8b8'; ctx.fillRect(-5, -21, 10, 5);
      ctx.fillStyle = '#e7cf95'; ctx.beginPath(); ctx.moveTo(-5, -16); ctx.lineTo(5, -16); ctx.lineTo(7, 0); ctx.lineTo(-7, 0); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  /* ---------- particles ---------- */
  function burst(x, y, col, n, kind) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, sp = kind === 'dust' ? 10 + Math.random() * 30 : 40 + Math.random() * 120;
      var c = mix(col, Math.random() < 0.5 ? [255, 255, 255] : [0, 0, 0], Math.random() * 0.2);
      particles.push({ x: x + (Math.random() - 0.5) * 8, y: y + (Math.random() - 0.5) * 8, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (kind === 'dust' ? 20 : 90),
        life: kind === 'dust' ? 0.9 + Math.random() * 0.6 : 0.45 + Math.random() * 0.35, max: 1.4, kind: kind, col: c, size: kind === 'dust' ? 3 + Math.random() * 4 : 1.5 + Math.random() * 2.5 });
    }
    if (particles.length > 500) particles.splice(0, particles.length - 500);
  }

  function stepParticles(dt) {
    particles = particles.filter(function (p) {
      p.life -= dt;
      if (p.kind === 'chunk') p.vy += 420 * dt;
      else if (p.kind === 'dust') { p.vx *= 0.96; p.vy = p.vy * 0.96 - 6 * dt; p.size += dt * 5; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      return p.life > 0;
    });
  }
  function drawParticles() {
    particles.forEach(function (p) {
      if (p.kind === 'spark') {
        var a = Math.max(0, p.life / p.max);
        ctx.fillStyle = 'rgba(255,248,210,' + a + ')';
        ctx.fillRect(p.x - p.size, p.y - 0.75, p.size * 2, 1.5); ctx.fillRect(p.x - 0.75, p.y - p.size, 1.5, p.size * 2);
      } else if (p.kind === 'dust') {
        ctx.fillStyle = rgba(p.col, Math.max(0, p.life) * 0.35); ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 7); ctx.fill();
      } else {
        ctx.fillStyle = rgba(p.col, Math.min(1, p.life * 3)); ctx.fillRect(p.x, p.y, p.size, p.size);
      }
    });
  }

  /* ---------- book ---------- */
  function openBook() {
    SND.page();
    var grid = $('bookGrid'); grid.innerHTML = '';
    var total = 0;
    FJ.BIOMES.forEach(function (b) {
      var head = document.createElement('div'); head.className = 'bk-head'; head.textContent = b.name[save.lang]; grid.appendChild(head);
      FJ.FOSSILS.filter(function (f) { return f.biome === b.id; }).forEach(function (f) {
        var e = save.col[f.id], have = e && e.count > 0;
        if (have) total++;
        var card = document.createElement('div'); card.className = 'bk' + (have ? '' : ' unknown');
        var cv = document.createElement('canvas'); cv.width = 160; cv.height = 110; drawArt(cv, f.id, !have);
        card.appendChild(cv);
        var info = document.createElement('div');
        var nm = document.createElement('b'); nm.textContent = have ? f.name[save.lang] : t('unknown');
        var st = document.createElement('span'); st.textContent = have ? starText(e.best) : t('rarity')[f.rarity];
        info.appendChild(nm); info.appendChild(st); card.appendChild(info);
        card.addEventListener('click', function () {
          SND.click();
          var det = $('bookDetail'); show('bookDetail', true);
          det.textContent = have ? f.name[save.lang] + ' (' + t('rarity')[f.rarity].toLowerCase() + ', ×' + e.count + '): ' + f.fact[save.lang]
            : fmt(t('unknownFact'), { p: b.name[save.lang] });
        });
        grid.appendChild(card);
      });
    });
    $('bookCount').textContent = fmt(t('bookCount'), { a: total, b: FJ.FOSSILS.length }) + (total === FJ.FOSSILS.length ? ' · ' + t('allDone') : '');
    show('bookDetail', false);
    show('book', true);
  }

  /* ---------- input ---------- */
  function toStage(e) {
    var r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
  }
  canvas.addEventListener('pointerdown', function (e) {
    SND.unlock();
    var p = toStage(e); pointer.x = p.x; pointer.y = p.y; pointer.inside = true; pointer.type = e.pointerType;
    if (mode === 'explore') {
      if (e.pointerType === 'mouse') digAt(p.x, p.y);
    } else if (mode === 'dig' && site && !site.done && inPit(p.x, p.y)) {
      canvas.setPointerCapture(e.pointerId);
      pointer.down = true; lastApply = null; holdTimer = 0;
      if (tool === 'spade') SND.thunk();
      strokeTo(p.x, p.y);
    }
  });
  canvas.addEventListener('pointermove', function (e) {
    var p = toStage(e); pointer.x = p.x; pointer.y = p.y; pointer.inside = true; pointer.type = e.pointerType;
    if (mode === 'dig' && pointer.down && site && !site.done) { holdTimer = 0; strokeTo(p.x, p.y); }
  });
  function up() { pointer.down = false; lastApply = null; }
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') pointer.inside = false; });

  window.addEventListener('keydown', function (e) {
    if (e.key === '1') setTool('spade');
    else if (e.key === '2') setTool('scraper');
    else if (e.key === '3') setTool('brush');
    else if (e.key === 'm' || e.key === 'M') toggleMute();
    else if ((e.key === ' ' || e.key === 'Enter') && mode === 'explore' && !document.activeElement.matches('button')) { e.preventDefault(); digAt(pointer.x, pointer.y); }
    else if (e.key === 'Escape') { show('book', false); }
  });

  function toggleMute() { save.muted = !save.muted; SND.setMuted(save.muted); persist(); updateMute(); }

  Array.prototype.forEach.call(document.querySelectorAll('.tool'), function (b) {
    b.addEventListener('click', function () { SND.click(); setTool(b.getAttribute('data-tool')); });
  });
  Array.prototype.forEach.call(document.querySelectorAll('.muteBtn'), function (b) { b.addEventListener('click', function () { SND.unlock(); toggleMute(); }); });
  $('startBtn').addEventListener('click', function () { SND.unlock(); SND.click(); buildMap(); setMode('map'); });
  $('titleBookBtn').addEventListener('click', function () { SND.unlock(); openBook(); });
  $('mapBookBtn').addEventListener('click', openBook);
  $('bookBtn').addEventListener('click', openBook);
  $('mapHomeBtn').addEventListener('click', function () { SND.click(); setMode('title'); });
  $('bookClose').addEventListener('click', function () { SND.page(); show('book', false); });
  $('mapBtn').addEventListener('click', function () { SND.click(); buildMap(); setMode('map'); });
  $('digBtn').addEventListener('click', function () { SND.unlock(); digAt(pointer.x, pointer.y); });
  $('leaveBtn').addEventListener('click', function () { SND.click(); site = null; setMode('explore'); updateExploreHud(); });
  $('langBtn').addEventListener('click', function () { save.lang = save.lang === 'sv' ? 'en' : 'sv'; persist(); applyLang(); });
  $('foundBtn').addEventListener('click', function () {
    SND.click(); show('found', false); site = null;
    if ($('foundBtn').dataset.next === 'map') { toast(t('tripDone')); buildMap(); setMode('map'); }
    else { setMode('explore'); updateExploreHud(); }
  });

  /* ---------- loop ---------- */
  var lastT = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - lastT) / 1000), time = now / 1000; lastT = now;
    ctx.setTransform(pxr, 0, 0, pxr, 0, 0);
    stepParticles(dt);
    if (mode === 'title' || mode === 'map') {
      titleSwap += dt;
      if (titleSwap > 9) { titleSwap = 0; titleBiome = (titleBiome + 1) % FJ.BIOMES.length; }
      var id = FJ.BIOMES[titleBiome].id;
      ctx.drawImage(background(id), 0, 0, W, H);
      animate(ctx, id, time);
      var fade = titleSwap < 1 ? 1 - titleSwap : titleSwap > 8 ? titleSwap - 8 : 0;
      if (fade > 0) { ctx.fillStyle = 'rgba(20,15,10,' + fade + ')'; ctx.fillRect(0, 0, W, H); }
    } else if (mode === 'explore') {
      if (pointer.inside && pointer.y > FIELD_Y) {
        var fp = fieldPos(pointer.x, pointer.y); sig = FJ.signal(trip, fp.x, fp.y);
      } else sig = { strength: 0 };
      smoothSig += (sig.strength - smoothSig) * Math.min(1, dt * 10);
      updateMeter(smoothSig);
      var interval = 1.15 - smoothSig * 1.05;
      if (smoothSig > 0.04 && time - lastBeep > interval) {
        lastBeep = time; SND.beep(smoothSig);
        ripples.push({ x: pointer.x, y: pointer.y, t: time, s: smoothSig });
      }
      drawExplore(time);
    } else if (mode === 'dig' && site) {
      if (pointer.down && !site.done) {
        holdTimer += dt;
        if (holdTimer > 0.16) { holdTimer = 0; lastApply = null; strokeTo(pointer.x, pointer.y); }
      }
      drawDig(time);
    }
    drawParticles();
    requestAnimationFrame(frame);
  }

  applyLang(); updateMute(); setMode('title');
  requestAnimationFrame(frame);
  window.Fossiljakt = { state: function () { return { mode: mode, trip: trip, site: site, tool: tool }; }, startTrip: startTrip, startDig: startDig, applyAt: function (x, y) { applyAt(x, y); }, setTool: setTool };
})();
