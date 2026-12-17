/*
 * Plank by Plank: The Ship of Theseus (prototype)
 *
 * Sail voyages, take damage, and replace your ship's parts in port one at a
 * time. Every original part carries a memory that is lost when you pry it out.
 * Someone is collecting what you throw away. At the end you must decide which
 * ship is the real Theseus.
 *
 * All art is placeholder geometry drawn at runtime.
 */

const W = 960;
const H = 540;
const FONT = 'Georgia, "Times New Roman", serif';
const MAX_VOYAGES = 12;

// Phones (see phone.js): slightly bigger text, "tap" instead of "click", and a Bail button.
const IS_PHONE = !!(window.PHONE && window.PHONE.is);
const FS = (n) => Math.round(n * (IS_PHONE ? 1.2 : 1)) + 'px';
const CLICK = IS_PHONE ? 'Tap' : 'Click';
const touchInput = { bail: false };
(function setupBailButton() {
  const b = document.getElementById('bailBtn');
  if (!b) return;
  const set = (on) => (e) => { e.preventDefault(); touchInput.bail = on; b.classList.toggle('down', on); };
  b.addEventListener('pointerdown', set(true));
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => b.addEventListener(t, set(false)));
  window.addEventListener('touchstart', () => document.body.classList.add('touch'), { once: true, passive: true });
})();

const PART_INFO = {
  plank: { name: 'Hull plank', cost: 8 },
  mast: { name: 'Mast', cost: 30 },
  sail: { name: 'Sail', cost: 20 },
  rudder: { name: 'Rudder', cost: 15 },
  figurehead: { name: 'Figurehead', cost: 25 },
};

const HULL_ROWS = [
  { y: -60, x0: -210, n: 8, w: 52.5 },
  { y: -34, x0: -190, n: 8, w: 47.5 },
  { y: -8, x0: -150, n: 6, w: 50 },
];
const PLANK_H = 26;

const PLANK_MEMORIES = [
  'The plank where the first captain carved her daughter\'s name.',
  'Scorched black where the galley fire was put out, the winter of the long calm.',
  'A row of tally marks, one for each storm survived. Forty-one.',
  'The plank the old bosun slept against for thirty years.',
  'Still smells faintly of the spice cargo from the southern run.',
  'A child\'s handprint, pressed into the tar on launch day.',
  'Patched once by a shipwright nobody remembers.',
  'Where the crew danced the night the war ended.',
  'Two sailors\' initials inside a heart. Only one came home.',
  'A musket ball still lodged in the grain.',
  'Worn smooth by a century of hands steadying themselves.',
  'The plank they hid the smuggled letters behind.',
  'Marked with the waterline of the great flood at Aster Quay.',
  'Cut from the same oak as the harbour\'s first pier.',
  'A compass rose scratched by a navigator who could not sleep.',
  'Where the ship\'s cat used to sit in the sun.',
  'Bears the old shipyard\'s mark: a hand holding a lamp.',
  'Split once and bound with copper. It has held ever since.',
  'The plank the cook nailed his lucky spoon to.',
  'Stained with wine from the captain\'s wedding.',
  'A map of an island nobody has found again.',
  'The keel-side plank that first touched the water.',
];
const PART_MEMORIES = {
  mast: 'The mast, stepped on a morning so foggy that no one saw it raised.',
  sail: 'Sewn by the whole town, each family adding one panel.',
  rudder: 'The rudder that brought them home blind through the Narrows.',
  figurehead: 'A woman looking forward, her face worn smooth by spray.',
};

const ENDINGS = [
  {
    label: 'This one. It sailed every voyage.',
    title: 'Continuity',
    text: 'You keep the ship that never stopped sailing. The harbourmaster writes THESEUS in the register beside your mooring. In the dry dock, the old planks are quietly broken up for firewood, and they burn the same as any other wood.',
  },
  {
    label: 'That one. It is made of the true planks.',
    title: 'Matter',
    text: 'You walk to the dry dock and lay your hand on the carved names, the scorch mark, the tally of storms. This is the Theseus. The ship you sailed here is renamed, and you are surprised by how much that hurts.',
  },
  {
    label: 'Both of them.',
    title: 'Two Ships',
    text: 'The register now lists two ships called Theseus. Sailors argue about it in every tavern on the coast. Both ships put to sea in spring, and from a distance no one can tell them apart.',
  },
  {
    label: 'Neither. The Theseus was the voyages.',
    title: 'The Voyages',
    text: 'You decide that the Theseus was never wood. It was the routes, the storms and the people who kept her afloat. You sign the logbook over to the next captain and walk inland, and you do not look back at either ship.',
  },
];

// ---------------------------------------------------------------- state ----

let state = null;

function rand(a, b) { return a + Math.random() * (b - a); }
function randInt(a, b) { return Math.floor(rand(a, b + 1)); }

function newGameState() {
  const parts = [];
  let m = 0;
  HULL_ROWS.forEach((r, ri) => {
    for (let c = 0; c < r.n; c++) {
      parts.push({
        id: `p${ri}-${c}`, type: 'plank', row: ri,
        x: r.x0 + c * r.w, y: r.y, w: r.w, h: PLANK_H,
        original: true, generation: 0, condition: randInt(45, 90),
        memory: PLANK_MEMORIES[m++ % PLANK_MEMORIES.length],
      });
    }
  });
  const extra = [
    { id: 'mast', type: 'mast', x: -7, y: -270, w: 14, h: 210 },
    { id: 'sail', type: 'sail', x: -95, y: -245, w: 190, h: 140 },
    { id: 'rudder', type: 'rudder', x: -238, y: -50, w: 24, h: 74 },
    { id: 'figurehead', type: 'figurehead', x: 212, y: -98, w: 34, h: 42 },
  ];
  extra.forEach((p) => parts.push({
    ...p, original: true, generation: 0,
    condition: p.type === 'figurehead' ? randInt(80, 95) : randInt(50, 85),
    memory: PART_MEMORIES[p.type],
  }));
  return {
    voyage: 0,
    gold: 80,
    parts,
    discarded: [],
    log: [`The Theseus is old, but she floats. ${CLICK} a part to inspect it.`],
    memoriesLost: 0,
    newMemories: 0,
  };
}

function partById(id) { return state.parts.find((p) => p.id === id); }
function isBroken(p) { return p.condition <= 0; }
function originalCount() { return state.parts.filter((p) => p.original).length; }
function originalPct() { return Math.round((originalCount() / state.parts.length) * 100); }
function brokenHull() { return state.parts.filter((p) => p.type === 'plank' && isBroken(p)).length; }
function sailWorks() { return !isBroken(partById('sail')) && !isBroken(partById('mast')); }

function replacePart(p) {
  const cost = PART_INFO[p.type].cost;
  if (state.gold < cost) return false;
  state.gold -= cost;
  if (p.original) {
    state.discarded.push({ ...p });
    state.memoriesLost++;
    state.log.unshift(`You pry out the old ${PART_INFO[p.type].name.toLowerCase()}. "${p.memory}" A woman with a cart takes it away.`);
  } else {
    state.log.unshift(`You replace a ${PART_INFO[p.type].name.toLowerCase()} that was itself a replacement.`);
  }
  p.original = false;
  p.generation += 1;
  p.condition = 100;
  p.memory = null;
  return true;
}

function damagePart(p, amount) {
  p.condition = Math.max(0, p.condition - amount);
  if (!p.original && !p.memory && p.condition > 0) {
    p.memory = `Took a rock on voyage ${state.voyage} and held.`;
    state.newMemories++;
  }
}

// --------------------------------------------------------------- colours ---

function lerpColor(a, b, t) {
  const ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255;
  const br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255;
  return (Math.round(ar + (br - ar) * t) << 16)
    | (Math.round(ag + (bg - ag) * t) << 8)
    | Math.round(ab + (bb - ab) * t);
}

function partColor(p) {
  let base;
  if (p.type === 'sail') base = p.original ? 0xd8c9a3 : 0xf6f3ea;
  else if (p.type === 'figurehead') base = p.original ? 0xb08d57 : 0xe2c48a;
  else base = p.original ? 0x7a4a26 : 0xd6ab72;
  const wear = 1 - p.condition / 100;
  return lerpColor(base, 0x2a1d12, wear * 0.65);
}

// ------------------------------------------------------------- ship view ---

class ShipView {
  constructor(scene, x, y, scale, parts, opts = {}) {
    this.scene = scene;
    this.parts = parts;
    this.opts = opts;
    this.container = scene.add.container(x, y).setScale(scale);
    this.rects = {};
    this.selected = null;

    // decorative keel and rail
    const keel = scene.add.rectangle(-140, 18, 280, 10, 0x24170d).setOrigin(0);
    const rail = scene.add.rectangle(-214, -66, 428, 6, 0x3b2615).setOrigin(0);
    const yard = scene.add.rectangle(-105, -250, 210, 6, 0x3b2615).setOrigin(0);
    this.container.add([keel, rail]);

    parts.forEach((p) => {
      const r = scene.add.rectangle(p.x, p.y, p.w, p.h, 0xffffff).setOrigin(0);
      if (opts.interactive) {
        r.setInteractive({ useHandCursor: true });
        r.on('pointerdown', () => opts.onSelect && opts.onSelect(p));
        r.on('pointerover', () => opts.onHover && opts.onHover(p));
        r.on('pointerout', () => opts.onHover && opts.onHover(null));
      }
      this.rects[p.id] = r;
      this.container.add(r);
      if (p.type === 'mast') this.container.add(yard);
    });
    this.refresh();
  }

  refresh() {
    this.parts.forEach((p) => {
      const r = this.rects[p.id];
      if (!r) return;
      if (p.missing) {
        r.setFillStyle(0x000000, 0).setStrokeStyle(1, 0x6b5a48, 0.6);
        return;
      }
      if (isBroken(p)) {
        r.setFillStyle(0x140d08, 0.85).setStrokeStyle(2, 0xc0392b);
      } else {
        r.setFillStyle(partColor(p), 1).setStrokeStyle(2, 0x1e130a);
      }
      if (this.selected === p.id) r.setStrokeStyle(4, 0xffe066);
    });
  }

  select(id) { this.selected = id; this.refresh(); }
}

// ------------------------------------------------------------ ui helpers ---

function makeButton(scene, x, y, label, cb, opts = {}) {
  const t = scene.add.text(x, y, label, {
    fontFamily: FONT, fontSize: opts.size || FS(20), color: '#1b1209',
    backgroundColor: opts.bg || '#e8c37a', padding: { x: 14, y: 8 },
    align: 'center', wordWrap: opts.wrap ? { width: opts.wrap } : undefined,
  }).setOrigin(opts.originX ?? 0.5, 0.5).setInteractive({ useHandCursor: true });
  t.on('pointerover', () => t.setStyle({ backgroundColor: opts.hover || '#ffd98f' }));
  t.on('pointerout', () => t.setStyle({ backgroundColor: opts.bg || '#e8c37a' }));
  t.on('pointerdown', cb);
  return t;
}

function drawHarbourBackdrop(scene) {
  const g = scene.add.graphics();
  g.fillGradientStyle(0x2c3e57, 0x2c3e57, 0xc98b5a, 0xc98b5a, 1);
  g.fillRect(0, 0, W, 360);
  g.fillStyle(0x1b2a3a, 1);
  g.fillRect(0, 360, W, H - 360);
  // distant town
  g.fillStyle(0x223246, 1);
  for (let i = 0; i < 14; i++) {
    const bw = 30 + (i * 37) % 40;
    const bh = 30 + (i * 53) % 60;
    g.fillRect(i * 70 - 10, 360 - bh, bw, bh);
  }
  // pier
  g.fillStyle(0x3b2a1c, 1);
  g.fillRect(0, 400, W, 16);
  for (let i = 0; i < 16; i++) g.fillRect(i * 62 + 10, 416, 8, 70);
  return g;
}

// ---------------------------------------------------------------- scenes ---

class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }
  create() {
    const g = this.make.graphics({ x: 0, y: 0, add: false });
    // wave tile
    g.lineStyle(2, 0x5f8fb5, 0.5);
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.arc(16 + i * 32, 20, 10, Math.PI, 0, false);
      g.strokePath();
    }
    g.generateTexture('wave', 128, 40);
    g.clear();
    // rock
    g.fillStyle(0x6d6d73, 1).fillCircle(32, 32, 30);
    g.fillStyle(0x8b8b92, 1).fillCircle(24, 24, 14);
    g.lineStyle(3, 0xe6f2ff, 0.8).strokeCircle(32, 32, 30);
    g.generateTexture('rock', 64, 64);
    g.clear();
    // barrel
    g.fillStyle(0x8a5a2b, 1).fillRoundedRect(0, 0, 26, 34, 6);
    g.fillStyle(0x3b2a1c, 1).fillRect(0, 7, 26, 4).fillRect(0, 23, 26, 4);
    g.generateTexture('barrel', 26, 34);
    g.destroy();
    this.scene.start('Title');
  }
}

class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }
  create() {
    drawHarbourBackdrop(this);
    const demo = newGameState();
    new ShipView(this, W / 2, 385, 0.7, demo.parts);
    this.add.rectangle(W / 2, 92, W, 150, 0x0d1621, 0.75);
    this.add.text(W / 2, 52, 'PLANK BY PLANK', {
      fontFamily: FONT, fontSize: FS(48), color: '#f3e2b8',
    }).setOrigin(0.5);
    this.add.text(W / 2, 100, 'The Ship of Theseus', {
      fontFamily: FONT, fontSize: FS(24), color: '#e8c37a', fontStyle: 'italic',
    }).setOrigin(0.5);
    this.add.text(W / 2, 140, 'If every part of a ship is replaced, is it still the same ship?', {
      fontFamily: FONT, fontSize: FS(17), color: '#cbd5e1',
    }).setOrigin(0.5);
    makeButton(this, W / 2, 470, 'Take command', () => {
      state = newGameState();
      this.scene.start('Port');
    });
    this.add.text(W / 2, 515, IS_PHONE ? 'Prototype · placeholder art · hold a finger above or below the ship to steer, hold Bail to bail' : 'Prototype · placeholder art · W/S or arrows to steer, SPACE to bail', {
      fontFamily: FONT, fontSize: FS(14), color: '#94a3b8',
    }).setOrigin(0.5);
  }
}

class PortScene extends Phaser.Scene {
  constructor() { super('Port'); }

  create() {
    drawHarbourBackdrop(this);
    this.selected = null;
    this.ship = new ShipView(this, 300, 395, 0.95, state.parts, {
      interactive: true,
      onSelect: (p) => this.select(p),
      onHover: (p) => this.showInfo(p || this.selected),
    });

    // side panel
    this.add.rectangle(615, 10, 335, 520, 0x0d1621, 0.88).setOrigin(0);
    this.header = this.add.text(635, 24, '', { fontFamily: FONT, fontSize: '18px', color: '#f3e2b8', lineSpacing: 6 });
    this.info = this.add.text(635, 140, '', {
      fontFamily: FONT, fontSize: IS_PHONE ? '18px' : '16px', color: '#e2e8f0', wordWrap: { width: 295 }, lineSpacing: 4,
    });
    this.replaceBtn = makeButton(this, 782, 330, 'Replace', () => this.replaceSelected());
    this.replaceAllBtn = makeButton(this, 782, 378, 'Replace all broken', () => this.replaceAllBroken(), { size: FS(16) });
    makeButton(this, 782, 480, 'Set sail', () => this.setSail(), { bg: '#7fb3d5', hover: '#a9d3f0' });

    // log
    this.add.rectangle(10, 10, 595, 92, 0x0d1621, 0.8).setOrigin(0);
    this.logText = this.add.text(22, 18, '', {
      fontFamily: FONT, fontSize: FS(15), color: '#e2e8f0', wordWrap: { width: 572 }, lineSpacing: 3,
    });

    // scavenger pile
    this.pile = this.add.graphics();
    this.pileText = this.add.text(22, 510, '', { fontFamily: FONT, fontSize: FS(14), color: '#cbd5e1', fontStyle: 'italic' });

    this.input.keyboard.on('keydown-R', () => this.replaceSelected());
    this.refreshUI();
  }

  select(p) {
    this.selected = p;
    this.ship.select(p ? p.id : null);
    this.showInfo(p);
    this.refreshUI();
  }

  showInfo(p) {
    if (!p) {
      this.info.setText(`${CLICK} a part of the ship to inspect it.\n\nDark parts are old and worn. Parts outlined in red are broken: broken planks leak, a broken rudder steers badly, and a broken sail or mast makes voyages longer.`);
      return;
    }
    const info = PART_INFO[p.type];
    const lines = [
      info.name.toUpperCase(),
      p.original ? 'Original part' : `Replacement (generation ${p.generation})`,
      `Condition: ${isBroken(p) ? 'BROKEN' : p.condition + '%'}`,
      `Replace for ${info.cost} gold`,
      '',
      p.memory ? `"${p.memory}"` : 'New wood. No stories yet.',
    ];
    this.info.setText(lines.join('\n'));
  }

  refreshUI() {
    const pct = originalPct();
    this.header.setText([
      `Port of Aster Quay · after voyage ${state.voyage} of ${MAX_VOYAGES}`,
      `Gold: ${state.gold}`,
      `Original: ${pct}%  (${originalCount()} of ${state.parts.length} parts)`,
      `Broken: ${state.parts.filter(isBroken).length}`,
    ].join('\n'));
    this.logText.setText(state.log.slice(0, 3).join('\n'));
    const canReplace = this.selected && state.gold >= PART_INFO[this.selected.type].cost;
    this.replaceBtn.setAlpha(canReplace ? 1 : 0.4);
    this.replaceAllBtn.setAlpha(state.parts.some(isBroken) ? 1 : 0.4);
    this.showInfo(this.selected);
    this.ship.refresh();
    this.drawPile();
  }

  drawPile() {
    const n = state.discarded.length;
    this.pile.clear();
    for (let i = 0; i < n; i++) {
      this.pile.fillStyle(lerpColor(0x7a4a26, 0x2a1d12, (i % 5) * 0.08), 1);
      this.pile.fillRect(470 + (i % 3) * 4 - (i % 2) * 6, 486 - i * 5, 120, 6);
    }
    let hint = '';
    if (n >= 18) hint = 'Something ship-shaped stands in the old dry dock.';
    else if (n >= 10) hint = 'She has been seen at the old dry dock, fitting your planks together.';
    else if (n >= 3) hint = 'A woman with a cart keeps collecting your discarded parts.';
    this.pileText.setText(hint);
  }

  replaceSelected() {
    if (!this.selected) return;
    if (!replacePart(this.selected)) {
      state.log.unshift('Not enough gold for that.');
    }
    this.refreshUI();
  }

  replaceAllBroken() {
    const broken = state.parts.filter(isBroken);
    let done = 0;
    broken.forEach((p) => { if (replacePart(p)) done++; });
    if (done < broken.length) state.log.unshift(`You could only afford ${done} of ${broken.length} replacements.`);
    this.refreshUI();
  }

  setSail() {
    this.scene.start('Voyage');
  }
}

class VoyageScene extends Phaser.Scene {
  constructor() { super('Voyage'); }

  create() {
    document.body.classList.add('voyage');
    this.events.once('shutdown', () => { document.body.classList.remove('voyage'); touchInput.bail = false; });
    state.voyage += 1;
    this.elapsed = 0;
    this.duration = (28 + state.voyage) * (sailWorks() ? 1 : 1.4);
    this.water = 0;
    this.barrels = 0;
    this.hits = 0;
    this.invuln = 0;
    this.spawnTimer = 0.8;
    this.barrelTimer = 2;

    this.add.rectangle(0, 0, W, 140, 0x9cc3e0).setOrigin(0);
    this.add.rectangle(0, 140, W, H - 140, 0x1f4e79).setOrigin(0);
    this.waves = this.add.tileSprite(0, 140, W, H - 140, 'wave').setOrigin(0);

    this.shipY = 340;
    this.ship = new ShipView(this, 170, this.shipY, 0.32, state.parts);
    this.obstacles = [];

    // HUD
    this.add.rectangle(0, 0, W, 44, 0x0d1621, 0.85).setOrigin(0);
    this.hud = this.add.text(14, 12, '', { fontFamily: FONT, fontSize: FS(17), color: '#f3e2b8' });
    this.add.rectangle(560, 14, 380, 16, 0x223246).setOrigin(0);
    this.progressBar = this.add.rectangle(560, 14, 0, 16, 0xe8c37a).setOrigin(0);
    this.add.rectangle(14, 60, 22, 200, 0x223246).setOrigin(0).setStrokeStyle(1, 0x94a3b8);
    this.waterBar = this.add.rectangle(14, 260, 22, 0, 0x4aa3df).setOrigin(0, 1);
    this.add.text(12, 266, 'water', { fontFamily: FONT, fontSize: FS(12), color: '#cbd5e1' });
    this.hint = this.add.text(W / 2, H - 24, '', { fontFamily: FONT, fontSize: FS(16), color: '#ffe066' }).setOrigin(0.5);

    this.keys = this.input.keyboard.addKeys('W,S,UP,DOWN,SPACE');
    this.pointerSteer = false;
    this.input.on('pointerdown', () => { this.pointerSteer = true; });
    this.input.on('pointerup', () => { this.pointerSteer = false; });

    const notes = [];
    if (brokenHull() > 0) notes.push(`${brokenHull()} broken plank(s): she is leaking`);
    if (!sailWorks()) notes.push('torn rigging: a slow voyage');
    if (isBroken(partById('rudder'))) notes.push('broken rudder: sluggish steering');
    const msg = `Voyage ${state.voyage}` + (notes.length ? ` · ${notes.join(' · ')}` : '');
    const banner = this.add.text(W / 2, 110, msg, {
      fontFamily: FONT, fontSize: FS(22), color: '#0d1621', backgroundColor: '#f3e2b8', padding: { x: 12, y: 6 },
    }).setOrigin(0.5);
    this.tweens.add({ targets: banner, alpha: 0, delay: 2200, duration: 800 });
  }

  update(_, dtMs) {
    const dt = Math.min(dtMs, 50) / 1000;
    this.elapsed += dt;

    // steering
    const bailing = this.keys.SPACE.isDown || touchInput.bail;
    let steer = 250 * (isBroken(partById('rudder')) ? 0.35 : 1) * (bailing ? 0.45 : 1);
    let dir = 0;
    if (this.keys.W.isDown || this.keys.UP.isDown) dir -= 1;
    if (this.keys.S.isDown || this.keys.DOWN.isDown) dir += 1;
    if (this.pointerSteer) {
      const dy = this.input.activePointer.worldY - this.shipY;
      if (Math.abs(dy) > 6) dir = Math.sign(dy);
    }
    this.shipY = Phaser.Math.Clamp(this.shipY + dir * steer * dt, 200, 505);
    this.ship.container.y = this.shipY + Math.sin(this.elapsed * 3) * 3;
    this.ship.container.rotation = Math.sin(this.elapsed * 2.2) * 0.02;

    // water
    const leak = brokenHull() * 3.5;
    this.water += leak * dt;
    if (bailing) this.water -= 25 * dt;
    this.water = Phaser.Math.Clamp(this.water, 0, 100);
    if (this.water >= 100) { this.scene.start('Sunk'); return; }

    // world scroll
    const speed = 230 + state.voyage * 14;
    this.waves.tilePositionX += speed * dt * 0.6;

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.elapsed < this.duration - 2) {
      this.spawnTimer = Math.max(0.45, 1.15 - state.voyage * 0.055) * rand(0.7, 1.3);
      const r = rand(0.45, 0.85);
      this.obstacles.push({ kind: 'rock', r: 30 * r, sprite: this.add.image(W + 40, rand(200, 505), 'rock').setScale(r) });
    }
    this.barrelTimer -= dt;
    if (this.barrelTimer <= 0 && this.elapsed < this.duration - 2) {
      this.barrelTimer = rand(2.5, 4.5);
      this.obstacles.push({ kind: 'barrel', r: 16, sprite: this.add.image(W + 40, rand(200, 505), 'barrel') });
    }

    // move + collide (hull box in world space)
    this.invuln = Math.max(0, this.invuln - dt);
    const hx0 = 170 - 76, hx1 = 170 + 79, hy0 = this.shipY - 22, hy1 = this.shipY + 12;
    this.obstacles = this.obstacles.filter((o) => {
      o.sprite.x -= speed * dt;
      const cx = Phaser.Math.Clamp(o.sprite.x, hx0, hx1);
      const cy = Phaser.Math.Clamp(o.sprite.y, hy0, hy1);
      const hit = (o.sprite.x - cx) ** 2 + (o.sprite.y - cy) ** 2 < o.r * o.r;
      if (hit) {
        if (o.kind === 'barrel') {
          this.barrels++;
          o.sprite.destroy();
          return false;
        }
        if (this.invuln <= 0) {
          this.onRockHit(o.sprite.x);
          o.sprite.destroy();
          return false;
        }
      }
      if (o.sprite.x < -60) { o.sprite.destroy(); return false; }
      return true;
    });

    // HUD
    const p = Math.min(1, this.elapsed / this.duration);
    this.progressBar.width = 380 * p;
    this.waterBar.height = 2 * this.water;
    this.hud.setText(`Voyage ${state.voyage}   Rocks hit: ${this.hits}   Cargo barrels: ${this.barrels}`);
    this.hint.setText(this.water > 0 || leak > 0 ? (IS_PHONE ? 'Hold Bail to bail water' : 'Hold SPACE to bail water') : '');
    this.ship.container.alpha = this.invuln > 0 ? (Math.floor(this.elapsed * 12) % 2 ? 0.5 : 1) : 1;

    if (this.elapsed >= this.duration) this.arrive();
  }

  onRockHit(rockX) {
    this.hits++;
    this.invuln = 0.8;
    this.cameras.main.shake(180, 0.008);
    // pick the plank nearest the impact, weighted towards the waterline rows
    const localX = (rockX - 170) / 0.32;
    const planks = state.parts.filter((p) => p.type === 'plank');
    const row = Math.random() < 0.6 ? 2 : (Math.random() < 0.7 ? 1 : 0);
    const inRow = planks.filter((p) => p.row === row);
    inRow.sort((a, b) => Math.abs(a.x + a.w / 2 - localX) - Math.abs(b.x + b.w / 2 - localX));
    const main = inRow[0];
    damagePart(main, randInt(28, 42));
    const neighbours = planks.filter((p) => p !== main && Math.abs(p.x - main.x) < 60 && Math.abs(p.row - main.row) <= 1);
    if (neighbours.length) damagePart(Phaser.Utils.Array.GetRandom(neighbours), randInt(8, 18));
    if (Math.random() < 0.15) damagePart(partById(Math.random() < 0.5 ? 'rudder' : 'figurehead'), randInt(15, 30));
    this.ship.refresh();
  }

  arrive() {
    // time and salt wear everything down
    state.parts.forEach((p) => {
      let wear = randInt(3, 8);
      if (p.original) wear += randInt(0, 3);
      if (p.type === 'sail') wear += randInt(2, 5);
      if (p.type === 'figurehead') wear = randInt(1, 3);
      p.condition = Math.max(0, p.condition - wear);
    });
    const earned = 36 + state.voyage * 2 + this.barrels * 6;
    state.gold += earned;
    state.log.unshift(`Voyage ${state.voyage} complete. ${this.hits} rock(s) struck, ${this.barrels} barrel(s) salvaged. You earn ${earned} gold. Salt and time have worn every part.`);
    if (window.Leaderboard) window.Leaderboard.submit('theseus', state.voyage);
    if (originalCount() === 0 || state.voyage >= MAX_VOYAGES) this.scene.start('Ending');
    else this.scene.start('Port');
  }
}

class SunkScene extends Phaser.Scene {
  constructor() { super('Sunk'); }
  create() {
    this.add.rectangle(0, 0, W, H, 0x0b1f33).setOrigin(0);
    this.add.text(W / 2, 150, 'The Theseus has sunk.', { fontFamily: FONT, fontSize: FS(40), color: '#f3e2b8' }).setOrigin(0.5);
    this.add.text(W / 2, 250, [
      `She went down on voyage ${state.voyage}, ${originalPct()}% original.`,
      `${state.memoriesLost} old memories had already been pried out and carted away.`,
      'Whatever she was, she is the sea\'s now.',
    ].join('\n'), { fontFamily: FONT, fontSize: FS(20), color: '#cbd5e1', align: 'center', lineSpacing: 8 }).setOrigin(0.5);
    makeButton(this, W / 2, 400, 'Try again', () => this.scene.start('Title'));
  }
}

class EndingScene extends Phaser.Scene {
  constructor() { super('Ending'); }
  create() {
    drawHarbourBackdrop(this);
    // the ship rebuilt from discarded originals; missing slots are gaps
    const rebuilt = state.parts.map((p) => {
      const d = state.discarded.find((x) => x.id === p.id);
      return d ? { ...d, condition: 60, original: true } : { ...p, missing: true };
    });
    new ShipView(this, 250, 360, 0.55, state.parts);
    new ShipView(this, 710, 360, 0.55, rebuilt);
    const lbl = { fontFamily: FONT, fontSize: FS(16), color: '#f3e2b8', align: 'center' };
    this.add.text(250, 395, `Your ship\n${originalPct()}% original · sailed ${state.voyage} voyages`, lbl).setOrigin(0.5, 0);
    this.add.text(710, 395, `The dry dock ship\nrebuilt from ${state.discarded.length} of your discarded parts`, lbl).setOrigin(0.5, 0);

    this.add.rectangle(0, 0, W, 120, 0x0d1621, 0.85).setOrigin(0);
    this.add.text(W / 2, 22, 'The harbourmaster opens the register.', { fontFamily: FONT, fontSize: FS(22), color: '#f3e2b8' }).setOrigin(0.5, 0);
    this.add.text(W / 2, 58, '"Two ships stand in my harbour and both answer to the name Theseus.\nWhich one is she?"', {
      fontFamily: FONT, fontSize: FS(17), color: '#cbd5e1', align: 'center', fontStyle: 'italic',
    }).setOrigin(0.5, 0);

    this.choiceButtons = ENDINGS.map((e, i) => makeButton(
      this, i < 2 ? 250 + i * 460 : 250 + (i - 2) * 460, i < 2 ? 465 : 512, e.label,
      () => this.choose(e), { size: FS(15) },
    ));
  }

  choose(e) {
    this.choiceButtons.forEach((b) => b.destroy());
    this.add.rectangle(0, 0, W, H, 0x0d1621, 0.92).setOrigin(0);
    this.add.text(W / 2, 110, e.title, { fontFamily: FONT, fontSize: FS(40), color: '#e8c37a' }).setOrigin(0.5);
    this.add.text(W / 2, 220, e.text, {
      fontFamily: FONT, fontSize: FS(19), color: '#e2e8f0', align: 'center', wordWrap: { width: 720 }, lineSpacing: 6,
    }).setOrigin(0.5);
    this.add.text(W / 2, 340, [
      `Voyages sailed: ${state.voyage}`,
      `Original parts remaining: ${originalCount()} of ${state.parts.length}`,
      `Old memories carted away: ${state.memoriesLost}`,
      `New memories made: ${state.newMemories}`,
    ].join('\n'), { fontFamily: FONT, fontSize: FS(16), color: '#94a3b8', align: 'center', lineSpacing: 4 }).setOrigin(0.5);
    makeButton(this, W / 2, 470, 'Play again', () => this.scene.start('Title'));
  }
}

// ------------------------------------------------------------------ boot ---

window.game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: W,
  height: H,
  backgroundColor: '#0d1621',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [BootScene, TitleScene, PortScene, VoyageScene, SunkScene, EndingScene],
});
