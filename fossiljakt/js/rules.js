/* Fossiljakt: game rules with no DOM, so Node can test them.
   Run the tests with: node fossiljakt/tests/rules.test.js */
(function (root) {
  'use strict';

  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------- places ---------- */
  // layers: [fine matrix next to the fossil, middle layer, top layer]
  var BIOMES = [
    { id: 'coast',
      name: { sv: 'Klippkusten', en: 'The Cliff Coast' },
      blurb: { sv: 'Randiga klippor där vågorna sakta tvättar fram fossil ur leran.',
               en: 'Striped cliffs where the waves slowly wash fossils out of the clay.' },
      layers: ['#a9a395', '#7f8188', '#c9b48a'], deep: '#5a5853', bone: '#eadfc6', detail: '#8f7f62' },
    { id: 'desert',
      name: { sv: 'Röda öknen', en: 'The Red Desert' },
      blurb: { sv: 'Varma sanddyner och röda klippor där rovdinosaurier en gång jagade.',
               en: 'Warm dunes and red buttes where raptors once hunted.' },
      layers: ['#c07a4c', '#d6955e', '#efc185'], deep: '#7d4930', bone: '#f6ead2', detail: '#a37b55' },
    { id: 'ice',
      name: { sv: 'Isvidden', en: 'The Ice Fields' },
      blurb: { sv: 'Under snön på Antarktis ligger spår från en tid då kontinenten var grön.',
               en: 'Under the Antarctic snow lie traces from a time when the continent was green.' },
      layers: ['#8e929c', '#b9d0e4', '#f3f7fb'], deep: '#4f5466', bone: '#d8bf98', detail: '#7d6247' },
    { id: 'jungle',
      name: { sv: 'Regnskogsfloden', en: 'The Jungle River' },
      blurb: { sv: 'Flodens strandbankar i den dimmiga regnskogen döljer jättar.',
               en: 'The riverbanks of the misty rainforest hide giants.' },
      layers: ['#a06c45', '#7b5236', '#566f33'], deep: '#45301f', bone: '#efe0c4', detail: '#8e714f' }
  ];

  /* ---------- fossils ----------
     Shapes are built from primitives in a box x -1..1, y -0.7..0.7 (y points down).
     op '+' adds bone, '-' cuts a hole, '*' paints a darker detail on bone.
     kinds: 'c' tapered capsule x1 y1 x2 y2 r1 r2, 'e' ellipse x y rx ry rot, 'p' polygon [x,y,...] */
  function C(op, x1, y1, x2, y2, r1, r2) { return [op, 'c', x1, y1, x2, y2, r1, r2 === undefined ? r1 : r2]; }
  function E(op, x, y, rx, ry, rot) { return [op, 'e', x, y, rx, ry === undefined ? rx : ry, rot || 0]; }
  function P(op, pts) { return [op, 'p', pts]; }

  // a chain of bones (vertebrae) along a list of points
  function chain(pts, n, rx0, rx1, ry0, ry1, gap) {
    var out = [], i, t, seg, k, x, y, ang;
    var lens = [0], total = 0;
    for (i = 1; i < pts.length; i++) {
      total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      lens.push(total);
    }
    for (k = 0; k < n; k++) {
      t = (k + 0.5) / n * total;
      for (seg = 1; seg < pts.length - 1 && lens[seg] < t; seg++) { /* find segment */ }
      var a = pts[seg - 1], b = pts[seg], u = (t - lens[seg - 1]) / ((lens[seg] - lens[seg - 1]) || 1);
      x = a[0] + (b[0] - a[0]) * u; y = a[1] + (b[1] - a[1]) * u;
      ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      var f = n > 1 ? k / (n - 1) : 0;
      var rx = (rx0 + (rx1 - rx0) * f) * (gap || 0.82);
      out.push(E('+', x, y, rx, ry0 + (ry1 - ry0) * f, ang));
    }
    return out;
  }

  function ammonite() {
    var out = [], k = Math.log(1 / 0.55) / (Math.PI * 2), R = 0.5, th, r, x, y, px = null, py = null, pr = 0;
    for (th = 0; th < Math.PI * 2 * 3.3; th += 0.12) {
      r = R * Math.exp(-k * th);
      x = Math.cos(th) * r; y = Math.sin(th) * r;
      if (px !== null) out.push(C('+', px, py, x, y, pr * 0.2, r * 0.2));
      px = x; py = y; pr = r;
    }
    for (th = 0; th < Math.PI * 2 * 1.6; th += 0.33) { // ribs on the outer whorls
      r = R * Math.exp(-k * th);
      var c = Math.cos(th + 0.12), s = Math.sin(th + 0.12);
      out.push(C('*', c * r * 0.84, s * r * 0.84, c * r * 1.16, s * r * 1.16, 0.014));
    }
    return out;
  }

  function paddle() {
    var out = [C('+', -0.85, -0.05, -0.35, 0.0, 0.11, 0.17), E('+', -0.92, -0.06, 0.1, 0.12)];
    for (var i = 0; i < 5; i++) {
      var a = -0.36 + i * 0.18, x = -0.18, y = (i - 2) * 0.09, n = 7 - Math.abs(i - 2), len = 0.095;
      for (var j = 0; j < n; j++) {
        var r = 0.062 - j * 0.005;
        out.push(E('+', x, y, r, r * 0.7, a));
        x += Math.cos(a) * len; y += Math.sin(a) * len;
      }
    }
    out.push(E('+', -0.26, 0.0, 0.1, 0.24));
    return out;
  }

  function ichthySkull() {
    var out = [C('+', -0.95, 0.08, -0.15, 0.06, 0.035, 0.13), E('+', 0.22, 0.0, 0.45, 0.32),
      E('-', 0.24, -0.05, 0.17, 0.17)];
    for (var i = 0; i < 12; i++) { // sclerotic ring around the huge eye
      var a = i / 12 * Math.PI * 2;
      out.push(E('+', 0.24 + Math.cos(a) * 0.13, -0.05 + Math.sin(a) * 0.13, 0.045, 0.03, a + Math.PI / 2));
    }
    out.push(C('*', -0.9, 0.09, 0.5, 0.18, 0.012));
    for (var t = 0; t < 14; t++) out.push(E('*', -0.85 + t * 0.06, 0.12 - t * 0.002, 0.012, 0.02));
    out.push(E('-', 0.55, 0.05, 0.06, 0.09));
    return out;
  }

  function plesioNeck() {
    var out = chain([[-0.78, -0.5], [-0.55, -0.42], [-0.3, -0.2], [-0.05, 0.05], [0.3, 0.2], [0.9, 0.28]], 22,
      0.045, 0.085, 0.04, 0.075, 0.8);
    out.push(E('+', -0.88, -0.52, 0.13, 0.07, -0.2), E('-', -0.86, -0.54, 0.03, 0.025));
    for (var i = 0; i < 5; i++) {
      var x = 0.35 + i * 0.12;
      out.push(C('+', x, 0.26, x - 0.07, 0.62, 0.025, 0.018));
    }
    return out;
  }

  function eggs() {
    return [E('+', -0.42, 0.08, 0.3, 0.17, -0.5), E('+', 0.02, -0.12, 0.31, 0.17, 0.25), E('+', 0.42, 0.18, 0.29, 0.16, -0.15),
      C('*', -0.5, 0.05, -0.35, 0.12, 0.012), C('*', -0.35, 0.12, -0.3, 0.02, 0.012), C('*', 0.1, -0.15, 0.2, -0.05, 0.012),
      C('*', 0.38, 0.12, 0.5, 0.22, 0.012)];
  }

  function arc(cx, cy, R, a0, a1, r0, r1, n, op) {
    var out = [], px, py, pr;
    for (var i = 0; i <= n; i++) {
      var f = i / n, a = a0 + (a1 - a0) * f, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R, r = r0 + (r1 - r0) * f;
      if (i) out.push(C(op || '+', px, py, x, y, pr, r));
      px = x; py = y; pr = r;
    }
    return out;
  }

  function raptorClaw() {
    var out = arc(0.05, 0.55, 0.62, Math.PI * 1.02, Math.PI * 1.88, 0.2, 0.018, 18);
    out.push(E('+', -0.62, 0.5, 0.15, 0.17), C('+', -0.95, 0.52, -0.65, 0.5, 0.08, 0.1));
    out = out.concat(arc(0.05, 0.55, 0.62, Math.PI * 1.08, Math.PI * 1.7, 0.012, 0.01, 12, '*'));
    return out;
  }

  function protoSkull() {
    return [P('+', [-0.85, 0.12, -0.62, -0.18, -0.1, -0.32, 0.25, -0.05, 0.3, 0.3, -0.25, 0.45, -0.62, 0.3]),
      E('+', 0.35, -0.3, 0.45, 0.28, -0.55), E('-', 0.42, -0.36, 0.15, 0.09, -0.55), E('-', 0.6, -0.48, 0.07, 0.05, -0.55),
      E('-', -0.1, -0.08, 0.11, 0.1), E('-', -0.56, -0.04, 0.06, 0.04), E('-', 0.1, 0.12, 0.07, 0.1),
      C('*', -0.72, 0.24, 0.2, 0.26, 0.013), P('+', [-0.85, 0.12, -0.95, 0.24, -0.8, 0.22])];
  }

  function raptorSkeleton() {
    var out = [P('+', [-0.98, -0.42, -0.85, -0.52, -0.62, -0.5, -0.55, -0.38, -0.68, -0.33, -0.95, -0.36]),
      E('-', -0.65, -0.44, 0.04, 0.04), E('-', -0.8, -0.44, 0.06, 0.03)];
    out = out.concat(chain([[-0.56, -0.4], [-0.45, -0.3], [-0.4, -0.15], [-0.3, -0.08]], 5, 0.035, 0.045, 0.03, 0.035));
    out = out.concat(chain([[-0.3, -0.08], [0.18, -0.05]], 7, 0.04, 0.045, 0.035, 0.04));
    out = out.concat(chain([[0.2, -0.05], [0.55, -0.12], [0.98, -0.22]], 16, 0.04, 0.02, 0.032, 0.014));
    for (var i = 0; i < 6; i++) {
      var x = -0.24 + i * 0.07;
      out.push(C('+', x, -0.04, x - 0.06, 0.22 - i * 0.015, 0.018, 0.012));
    }
    out.push(E('+', 0.2, 0.02, 0.12, 0.07, 0.3),
      C('+', 0.18, 0.04, 0.05, 0.3, 0.05, 0.035), C('+', 0.05, 0.3, 0.14, 0.55, 0.035, 0.03),
      C('+', 0.14, 0.55, 0.3, 0.6, 0.025, 0.02), C('+', 0.14, 0.55, 0.06, 0.62, 0.02, 0.012),
      C('+', -0.3, -0.02, -0.38, 0.14, 0.025, 0.02), C('+', -0.38, 0.14, -0.3, 0.24, 0.02, 0.012));
    return out;
  }

  function leaf() {
    var out = [E('+', 0.05, -0.05, 0.78, 0.26, -0.22), C('+', -0.72, 0.17, -0.95, 0.3, 0.03, 0.025),
      C('*', -0.72, 0.15, 0.8, -0.22, 0.016)];
    for (var i = 0; i < 11; i++) {
      var t = -0.55 + i * 0.12, mx = t, my = 0.15 + (t + 0.72) * (-0.37 / 1.52);
      out.push(C('*', mx, my, mx + 0.12, my - 0.18, 0.008), C('*', mx, my, mx - 0.02, my + 0.2, 0.008));
    }
    return out;
  }

  function cryoTooth() {
    var out = [P('+', [-0.3, 0.55, 0.3, 0.55, 0.24, 0.05, 0.12, -0.35, -0.02, -0.66, -0.12, -0.3, -0.26, 0.15]),
      E('+', 0, 0.56, 0.3, 0.1)];
    out.push(C('*', -0.2, 0.15, -0.06, -0.45, 0.012), C('*', 0.18, 0.05, 0.06, -0.45, 0.012), C('*', -0.24, 0.48, 0.24, 0.48, 0.012));
    return out;
  }

  function femur() {
    return [C('+', -0.6, 0.02, 0.6, -0.03, 0.1, 0.11), E('+', -0.74, -0.08, 0.16, 0.13), E('+', -0.58, 0.12, 0.11, 0.09),
      E('+', 0.74, -0.13, 0.14, 0.11), E('+', 0.74, 0.09, 0.14, 0.12), E('+', -0.12, 0.11, 0.12, 0.06),
      C('*', 0.62, -0.01, 0.86, -0.01, 0.014)];
  }

  function cryoSkull() {
    var out = [P('+', [-0.88, 0.16, -0.76, -0.06, -0.3, -0.24, 0.2, -0.3, 0.62, -0.2, 0.78, 0.04, 0.62, 0.36, 0.1, 0.4, -0.5, 0.36, -0.84, 0.3]),
      E('-', -0.22, 0.03, 0.2, 0.12), E('-', 0.32, -0.08, 0.1, 0.13), E('-', 0.56, 0.1, 0.06, 0.1), E('-', -0.7, 0.06, 0.06, 0.04),
      P('+', [0.02, -0.26, -0.02, -0.62, 0.12, -0.68, 0.26, -0.62, 0.36, -0.26]),
      C('*', -0.84, 0.3, 0.5, 0.33, 0.013)];
    for (var i = 0; i < 4; i++) out.push(C('*', 0.06 + i * 0.08, -0.3, 0.04 + i * 0.08, -0.6, 0.012));
    for (var t = 0; t < 10; t++) {
      var x = -0.78 + t * 0.11;
      out.push(P('+', [x - 0.03, 0.34, x + 0.03, 0.34, x, 0.46]));
    }
    return out;
  }

  function amber() {
    return [E('+', -0.05, 0.0, 0.62, 0.45, 0.2), E('+', 0.3, 0.18, 0.36, 0.3),
      E('*', -0.12, 0.0, 0.06, 0.05), E('*', 0.0, 0.02, 0.1, 0.06, 0.1), E('*', -0.21, -0.01, 0.04, 0.04),
      E('*', 0.02, -0.12, 0.14, 0.05, -0.6), E('*', 0.04, 0.14, 0.14, 0.05, 0.6),
      C('*', -0.08, 0.04, -0.2, 0.16, 0.012), C('*', -0.02, 0.05, -0.05, 0.2, 0.012), C('*', 0.05, 0.05, 0.12, 0.2, 0.012),
      C('*', -0.24, -0.03, -0.34, -0.12, 0.01), C('*', -0.24, 0.01, -0.35, 0.04, 0.01)];
  }

  function spinoTooth() {
    var out = [C('+', -0.05, 0.5, 0.08, -0.62, 0.2, 0.03), E('+', -0.05, 0.55, 0.22, 0.1)];
    for (var i = -2; i <= 2; i++) out.push(C('*', -0.05 + i * 0.06, 0.45, 0.06 + i * 0.03, -0.35, 0.01));
    return out;
  }

  function sauropodVert() {
    return [E('+', 0, 0.36, 0.3, 0.26), P('+', [-0.24, 0.2, 0.24, 0.2, 0.16, -0.25, 0.22, -0.62, 0.08, -0.6, 0.0, -0.32, -0.08, -0.6, -0.22, -0.62, -0.16, -0.25]),
      C('+', -0.72, -0.08, -0.1, 0.02, 0.06, 0.1), C('+', 0.72, -0.08, 0.1, 0.02, 0.06, 0.1),
      E('-', 0, 0.12, 0.07, 0.07), E('-', -0.2, 0.36, 0.06, 0.1), E('-', 0.2, 0.36, 0.06, 0.1),
      E('*', 0, 0.38, 0.12, 0.1)];
  }

  function sailBack() {
    var out = [];
    for (var i = 0; i < 7; i++) {
      var x = -0.75 + i * 0.25, h = 0.62 + 0.42 * Math.sin((i + 0.5) / 7 * Math.PI) - 0.42;
      out.push(E('+', x, 0.5, 0.11, 0.08), C('+', x, 0.44, x + 0.06, 0.4 - h - 0.25, 0.05, 0.03));
      out.push(C('*', x - 0.02, 0.42, x + 0.04, 0.42 - h * 0.8 - 0.2, 0.01));
    }
    out.push(C('+', -0.85, 0.5, 0.85, 0.5, 0.04));
    return out;
  }

  var RARITY = { common: 50, uncommon: 30, special: 16, rare: 7 };

  var FOSSILS = [
    { id: 'ammonite', biome: 'coast', rarity: 'common', build: ammonite,
      name: { sv: 'Ammonit', en: 'Ammonite' },
      fact: { sv: 'Ammoniter var släkt med bläckfiskar och bar ett spiralskal. De levde i haven i hundratals miljoner år och dog ut samtidigt som dinosaurierna.',
              en: 'Ammonites were relatives of squid with a spiral shell. They lived in the seas for hundreds of millions of years and died out with the dinosaurs.' } },
    { id: 'paddle', biome: 'coast', rarity: 'uncommon', build: paddle,
      name: { sv: 'Plesiosauriefena', en: 'Plesiosaur paddle' },
      fact: { sv: 'Plesiosaurier var havsreptiler, inte dinosaurier. De rodde genom vattnet med fyra stora fenor.',
              en: 'Plesiosaurs were sea reptiles, not dinosaurs. They rowed through the water with four big paddles.' } },
    { id: 'ichthyo', biome: 'coast', rarity: 'special', build: ichthySkull,
      name: { sv: 'Iktyosaurieskalle', en: 'Ichthyosaur skull' },
      fact: { sv: 'Iktyosaurier liknade delfiner och hade jättestora ögon. Mary Anning hittade ett berömt skelett på Englands kust redan på 1810-talet.',
              en: 'Ichthyosaurs looked like dolphins and had huge eyes. Mary Anning found a famous skeleton on the English coast back in the 1810s.' } },
    { id: 'plesioneck', biome: 'coast', rarity: 'rare', build: plesioNeck,
      name: { sv: 'Plesiosauriens hals', en: 'Plesiosaur neck' },
      fact: { sv: 'Vissa plesiosaurier hade över 70 halskotor. Halsen kunde vara längre än resten av kroppen.',
              en: 'Some plesiosaurs had more than 70 neck bones. The neck could be longer than the rest of the body.' } },

    { id: 'eggs', biome: 'desert', rarity: 'common', build: eggs,
      name: { sv: 'Dinosaurieägg', en: 'Dinosaur eggs' },
      fact: { sv: 'Många dinosaurier lade ägg i bon, precis som fåglar. Vissa fossil visar föräldrar som ruvar på sina ägg.',
              en: 'Many dinosaurs laid eggs in nests, just like birds. Some fossils show parents sitting on their eggs.' } },
    { id: 'claw', biome: 'desert', rarity: 'uncommon', build: raptorClaw,
      name: { sv: 'Raptorklo', en: 'Raptor claw' },
      fact: { sv: 'Velociraptor hade en stor, krökt klo på andra tån. Den hölls upplyft när djuret sprang, så att den inte nöttes.',
              en: 'Velociraptor had a big curved claw on its second toe. It was held up while running so it would not wear down.' } },
    { id: 'proto', biome: 'desert', rarity: 'special', build: protoSkull,
      name: { sv: 'Protoceratopsskalle', en: 'Protoceratops skull' },
      fact: { sv: 'Protoceratops var ungefär lika stor som ett får. Den hade en nackskärm och en näbb som en papegoja.',
              en: 'Protoceratops was about the size of a sheep. It had a neck frill and a beak like a parrot.' } },
    { id: 'raptor', biome: 'desert', rarity: 'rare', build: raptorSkeleton,
      name: { sv: 'Velociraptorskelett', en: 'Velociraptor skeleton' },
      fact: { sv: 'Den riktiga Velociraptor var ungefär lika stor som en kalkon och hade fjädrar.',
              en: 'The real Velociraptor was about the size of a turkey and had feathers.' } },

    { id: 'leaf', biome: 'ice', rarity: 'common', build: leaf,
      name: { sv: 'Glossopterisblad', en: 'Glossopteris leaf' },
      fact: { sv: 'Ett fossilt blad från ett träd som växte på Antarktis långt innan isen kom, när kontinenten var täckt av skog.',
              en: 'A fossil leaf from a tree that grew in Antarctica long before the ice, when the continent was covered in forest.' } },
    { id: 'cryotooth', biome: 'ice', rarity: 'uncommon', build: cryoTooth,
      name: { sv: 'Kryolofosaurietand', en: 'Cryolophosaurus tooth' },
      fact: { sv: 'Kryolofosaurus var ett rovdjur. Tänderna hade små sågtaggar, ungefär som en brödkniv.',
              en: 'Cryolophosaurus was a predator. Its teeth had tiny serrations, a bit like a bread knife.' } },
    { id: 'femur', biome: 'ice', rarity: 'special', build: femur,
      name: { sv: 'Glacialisauruslårben', en: 'Glacialisaurus thigh bone' },
      fact: { sv: 'Glacialisaurus var en långhalsad växtätare som levde på Antarktis för ungefär 190 miljoner år sedan.',
              en: 'Glacialisaurus was a long-necked plant eater that lived in Antarctica about 190 million years ago.' } },
    { id: 'cryoskull', biome: 'ice', rarity: 'rare', build: cryoSkull,
      name: { sv: 'Kryolofosaurieskalle', en: 'Cryolophosaurus skull' },
      fact: { sv: 'Kryolofosaurus hade en kam över ögonen som liknar en frisyr. Den var den första dinosaurien från Antarktis som fick ett vetenskapligt namn.',
              en: 'Cryolophosaurus had a crest above its eyes that looks like a hairdo. It was the first dinosaur from Antarctica to get a scientific name.' } },

    { id: 'amber', biome: 'jungle', rarity: 'common', build: amber, bone: '#e8963a', detail: '#5a2a08', glow: true,
      name: { sv: 'Bärnsten med insekt', en: 'Amber with an insect' },
      fact: { sv: 'Bärnsten är kåda från urtida träd som har hårdnat. Ibland sitter små insekter inneslutna, bevarade i miljontals år.',
              en: 'Amber is hardened resin from ancient trees. Sometimes tiny insects are trapped inside, preserved for millions of years.' } },
    { id: 'spinotooth', biome: 'jungle', rarity: 'uncommon', build: spinoTooth,
      name: { sv: 'Spinosaurustand', en: 'Spinosaurus tooth' },
      fact: { sv: 'Spinosaurus hade raka, koniska tänder som var perfekta för att fånga hala fiskar.',
              en: 'Spinosaurus had straight, cone-shaped teeth, perfect for catching slippery fish.' } },
    { id: 'vertebra', biome: 'jungle', rarity: 'special', build: sauropodVert,
      name: { sv: 'Sauropodkota', en: 'Sauropod vertebra' },
      fact: { sv: 'Sauropoderna var de största landdjuren som någonsin funnits. Deras kotor hade luftfyllda hålrum som gjorde dem lättare.',
              en: 'Sauropods were the largest land animals ever. Their vertebrae had air-filled spaces that made them lighter.' } },
    { id: 'sail', biome: 'jungle', rarity: 'rare', build: sailBack,
      name: { sv: 'Spinosaurusens segel', en: 'Spinosaurus sail' },
      fact: { sv: 'Spinosaurus hade ett stort segel på ryggen, uppburet av taggar som kunde bli över en och en halv meter långa.',
              en: 'Spinosaurus had a big sail on its back, held up by spines that could be more than one and a half metres long.' } }
  ];

  var FOSSIL_BY_ID = {};
  FOSSILS.forEach(function (f) { FOSSIL_BY_ID[f.id] = f; });

  /* ---------- shape rasterizing ---------- */
  function insidePrim(p, x, y) {
    var k = p[1], dx, dy;
    if (k === 'e') {
      var c = Math.cos(-p[6]), s = Math.sin(-p[6]);
      dx = x - p[2]; dy = y - p[3];
      var u = dx * c - dy * s, v = dx * s + dy * c;
      return (u * u) / (p[4] * p[4]) + (v * v) / (p[5] * p[5]) <= 1;
    }
    if (k === 'c') {
      var ax = p[2], ay = p[3], bx = p[4], by = p[5];
      var vx = bx - ax, vy = by - ay, L2 = vx * vx + vy * vy;
      var t = L2 ? ((x - ax) * vx + (y - ay) * vy) / L2 : 0;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      dx = x - (ax + vx * t); dy = y - (ay + vy * t);
      var r = p[6] + (p[7] - p[6]) * t;
      return dx * dx + dy * dy <= r * r;
    }
    if (k === 'p') {
      var pts = p[2], n = pts.length / 2, inside = false;
      for (var i = 0, j = n - 1; i < n; j = i++) {
        var xi = pts[i * 2], yi = pts[i * 2 + 1], xj = pts[j * 2], yj = pts[j * 2 + 1];
        if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
      }
      return inside;
    }
    return false;
  }

  var primCache = {};
  function primsOf(id) {
    if (!primCache[id]) primCache[id] = FOSSIL_BY_ID[id].build();
    return primCache[id];
  }

  // returns Uint8Array W*H: 0 nothing, 1 bone, 2 bone detail
  function rasterize(id, W, H, scale) {
    var prims = primsOf(id), mask = new Uint8Array(W * H), S = scale || W * 0.44;
    for (var gy = 0; gy < H; gy++) {
      for (var gx = 0; gx < W; gx++) {
        var x = (gx + 0.5 - W / 2) / S, y = (gy + 0.5 - H / 2) / S, v = 0;
        for (var i = 0; i < prims.length; i++) {
          var p = prims[i];
          if (p[0] === '+') { if (!v && insidePrim(p, x, y)) v = 1; }
          else if (p[0] === '-') { if (v && insidePrim(p, x, y)) v = 0; }
          else if (v === 1 && insidePrim(p, x, y)) v = 2;
        }
        // holes cut later can be refilled by later bone, so do a second pass for '+' after '-'
        mask[gy * W + gx] = v;
      }
    }
    return mask;
  }

  /* ---------- the dig site ---------- */
  var GRID_W = 160, GRID_H = 110, MAX_DEPTH = 3;

  // power: depth removed per stroke for [fine, middle, top] layer. safe: cover a tool needs to not hurt bone.
  var TOOLS = {
    spade:   { r: 8.5, power: [0.1, 0.42, 0.58], safe: 0.75, dmg: 0.45 },
    scraper: { r: 4.5, power: [0.17, 0.17, 0.12], safe: 0.22, dmg: 0.07 },
    brush:   { r: 3.6, power: [0.2, 0.025, 0.015], safe: 0, dmg: 0 }
  };

  function layerOf(d) { return d > 2 ? 2 : d > 1 ? 1 : 0; }

  function newSite(fossilId, seed) {
    var R = rng(seed), W = GRID_W, H = GRID_H, N = W * H;
    var mask = rasterize(fossilId, W, H);
    var depth = new Float32Array(N), rock = new Uint8Array(N), dmg = new Float32Array(N), exposed = new Uint8Array(N);
    var noise = new Float32Array(N), fossilCells = 0, i;
    // smooth-ish undulating top surface
    var ph = [R() * 6, R() * 6, R() * 6, R() * 6];
    for (var y = 0; y < H; y++) {
      for (var x = 0; x < W; x++) {
        i = y * W + x;
        var und = Math.sin(x * 0.07 + ph[0]) * 0.12 + Math.sin(y * 0.09 + ph[1]) * 0.12 + Math.sin((x + y) * 0.13 + ph[2]) * 0.06;
        depth[i] = MAX_DEPTH + und;
        noise[i] = R();
        if (mask[i]) fossilCells++;
      }
    }
    // a few hard stones buried in the middle layers
    var stones = 9 + Math.floor(R() * 6);
    for (var s = 0; s < stones; s++) {
      var sx = R() * W, sy = R() * H, sr = 2 + R() * 3.5;
      for (var yy = Math.floor(sy - sr); yy <= sy + sr; yy++) {
        for (var xx = Math.floor(sx - sr); xx <= sx + sr; xx++) {
          if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
          if (Math.hypot(xx - sx, yy - sy) <= sr && !mask[yy * W + xx]) rock[yy * W + xx] = 1;
        }
      }
    }
    return { id: fossilId, W: W, H: H, mask: mask, depth: depth, rock: rock, dmg: dmg, exposed: exposed, noise: noise,
      fossilCells: fossilCells, exposedCount: 0, condition: 100, strokes: 0, done: false };
  }

  // Apply one stroke of a tool centred on grid cell (cx, cy).
  function applyTool(site, toolId, cx, cy) {
    var T = TOOLS[toolId], W = site.W, H = site.H, r = T.r;
    var res = { removed: 0, layer: [0, 0, 0], rock: 0, exposed: 0, damage: 0, bone: 0 };
    var x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(W - 1, Math.ceil(cx + r));
    var y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(H - 1, Math.ceil(cy + r));
    var dmgSum = 0;
    for (var y = y0; y <= y1; y++) {
      for (var x = x0; x <= x1; x++) {
        var dx = x + 0.5 - cx, dy = y + 0.5 - cy, d2 = (dx * dx + dy * dy) / (r * r);
        if (d2 > 1) continue;
        var f = 1 - d2, i = y * W + x, before = site.depth[i];
        if (site.mask[i] && before < T.safe && T.dmg > 0) {
          var hurt = T.dmg * f * (1 - before / T.safe);
          dmgSum += hurt;
          site.dmg[i] = Math.min(1, site.dmg[i] + hurt);
        }
        if (site.mask[i] && before <= 0.04) { res.bone += f; continue; }
        if (before <= 0) continue;
        var L = layerOf(before), amt = T.power[L] * f;
        if (site.rock[i] && L === 1) { amt *= 0.3; res.rock += f; }
        var after = Math.max(0, before - amt);
        site.depth[i] = after;
        res.removed += before - after;
        res.layer[L] += before - after;
        if (site.mask[i] && after <= 0.04 && !site.exposed[i]) {
          site.exposed[i] = 1; site.exposedCount++; res.exposed++;
        }
      }
    }
    if (dmgSum > 0) {
      var loss = dmgSum / site.fossilCells * 100;
      site.condition = Math.max(0, site.condition - loss);
      res.damage = loss;
    }
    site.strokes++;
    return res;
  }

  function progress(site) { return site.fossilCells ? site.exposedCount / site.fossilCells : 1; }
  var DONE_AT = 0.965;
  function isDone(site) { return progress(site) >= DONE_AT; }

  // clean off the last crumbs once the fossil is essentially free
  function finish(site) {
    for (var i = 0; i < site.mask.length; i++) {
      if (site.mask[i] && !site.exposed[i]) { site.exposed[i] = 1; site.exposedCount++; site.depth[i] = 0; }
    }
    site.done = true;
  }

  function stars(condition) { return condition >= 85 ? 3 : condition >= 55 ? 2 : 1; }

  /* ---------- the detector field ---------- */
  var SIGMA = 0.16, DIG_RADIUS = 0.05;

  function pickFossil(biomeId, R, owned, exclude) {
    var pool = FOSSILS.filter(function (f) { return f.biome === biomeId && exclude.indexOf(f.id) < 0; });
    var total = 0, weights = pool.map(function (f) {
      var w = RARITY[f.rarity] * (owned && owned[f.id] ? 1 : 1.6);
      total += w; return w;
    });
    var roll = R() * total;
    for (var i = 0; i < pool.length; i++) { roll -= weights[i]; if (roll <= 0) return pool[i].id; }
    return pool[pool.length - 1].id;
  }

  // aspect = field height / field width. Positions are in field units: x 0..1, y 0..aspect.
  function planTrip(biomeId, seed, owned, aspect, count) {
    var R = rng(seed), n = count || 3, spots = [], ids = [], tries = 0;
    while (spots.length < n && tries < 500) {
      tries++;
      var x = 0.08 + R() * 0.84, y = aspect * (0.15 + R() * 0.75), ok = true;
      for (var j = 0; j < spots.length; j++) if (Math.hypot(spots[j].x - x, spots[j].y - y) < 0.24) ok = false;
      if (!ok) continue;
      var id = pickFossil(biomeId, R, owned, ids);
      ids.push(id);
      spots.push({ x: x, y: y, fossil: id, found: false });
    }
    return { biome: biomeId, seed: seed, aspect: aspect, spots: spots, misses: [] };
  }

  function signal(trip, x, y) {
    var best = 0, bestIdx = -1, bestD = Infinity;
    trip.spots.forEach(function (s, i) {
      if (s.found) return;
      var d = Math.hypot(s.x - x, s.y - y), v = Math.exp(-(d / SIGMA) * (d / SIGMA));
      if (v > best) { best = v; bestIdx = i; bestD = d; }
    });
    return { strength: best, index: bestIdx, dist: bestD, onTarget: bestD <= DIG_RADIUS };
  }

  function tryDig(trip, x, y) {
    var s = signal(trip, x, y);
    if (s.onTarget) return { hit: true, index: s.index, fossil: trip.spots[s.index].fossil };
    trip.misses.push({ x: x, y: y });
    return { hit: false, strength: s.strength };
  }

  function remaining(trip) { return trip.spots.filter(function (s) { return !s.found; }).length; }

  /* ---------- collection ---------- */
  function addToCollection(col, fossilId, starCount) {
    var e = col[fossilId] || { count: 0, best: 0 };
    var isNew = e.count === 0, better = starCount > e.best;
    e.count++; e.best = Math.max(e.best, starCount);
    col[fossilId] = e;
    return { isNew: isNew, better: better && !isNew };
  }

  function biomeProgress(col, biomeId) {
    var all = FOSSILS.filter(function (f) { return f.biome === biomeId; });
    return { found: all.filter(function (f) { return col[f.id] && col[f.id].count > 0; }).length, total: all.length };
  }

  var api = {
    rng: rng, BIOMES: BIOMES, FOSSILS: FOSSILS, FOSSIL_BY_ID: FOSSIL_BY_ID, RARITY: RARITY,
    rasterize: rasterize, primsOf: primsOf, GRID_W: GRID_W, GRID_H: GRID_H, MAX_DEPTH: MAX_DEPTH, TOOLS: TOOLS,
    layerOf: layerOf, newSite: newSite, applyTool: applyTool, progress: progress, isDone: isDone, finish: finish,
    DONE_AT: DONE_AT, stars: stars, planTrip: planTrip, signal: signal, tryDig: tryDig, remaining: remaining,
    SIGMA: SIGMA, DIG_RADIUS: DIG_RADIUS, addToCollection: addToCollection, biomeProgress: biomeProgress
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.FJ = api;
})(this);
