/* node afterhours/tools/pack.js
 * Makes js/packs.js: the pictures of the arcade's own games, copied from their draw.js / art.js, so the tiny
 * games look like the real ones. Run it again when one of those games has got a new look.
 * Each game gets a window of its own, so that their Draw, Rules and ready-made pictures do not mix. */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
// name in PACKS: [folder, files before the drawings, the file with the drawings, what it is called there]
const LIST = {
  sloth: ['slothinahurry', []], bubble: ['bubblesqueak', []], tower: ['cattower', ['rules']], knight: ['dayforknight', []],
  doors: ['doorsandsnores', []], paws: ['fauxpaws', []], pinball: ['hedgehogpinball', ['rules']], ice: ['icetomeetyou', []],
  shore: ['shorething', ['rules']], dice: ['paradice', ['rules']], bang: ['littlebigbang', ['rules']], moo: ['moomeetsquack', ['rules']],
  knock: ['knockitoff', ['rules']], moose: ['airmoose', []], nest: ['nothingbutnest', ['rules']], gnome: ['gnomeadvantage', ['rules']],
  curling: ['bellycurling', ['rules']], putt: ['puttitthere', ['holes', 'rules']], wash: ['milkywash', []], conga: ['congatulations', ['rules']],
  bear: ['bearminimum', []], crumbs: ['crumbsafterdark', ['rules']], bank: ['bankholiday', ['rules']], basket: ['allinonebasket', []],
  dust: ['dustbunny', [], 'art', 'Art'], fish: ['fishinafish', [], 'art', 'Art'], grumps: ['beatthegrumps', ['rules'], 'art', 'Art'], chill: ['chillhill', ['rules'], 'art', 'Art'],
  dermot: ['find-dermot', ['rules'], 'draw', 'DermotDraw']
};
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8').trim().replace(/typeof self !== 'undefined' \? self : this/g, 'window');
let out = '/* Made by afterhours/tools/pack.js from the drawings of the other games: change them there, not here. */\n(function (root) {\n\'use strict\';\nvar MAKE = {\n';
out += '_art: function (window) {\n' + read('shared/artkit.js') + '\n},\n_animals: function (window) {\n' + read('shared/animals.js') + '\n},\n_shapes: function (window) {\n' + read('shared/shapes.js') + '\n}';
for (const [name, [dir, first, file = 'draw', as = 'Draw']] of Object.entries(LIST)) {
  out += ',\n' + name + ': function (window) {\n' + first.concat(file).map(f => read(`${dir}/js/${f}.js`).replace(/\}\)\(this\);$/, '})(window);')).join('\n') + '\nreturn window.' + as + ';\n}';
}
out += `
};
// A window for one game: its ready-made pictures get names of their own.
function own(name) {
  var w = Object.create(null), K = Object.create(root.PlayKit), AK = root.ActionKit && Object.create(root.ActionKit);
  K.pic = function (key, a, b, c, d) { return root.PlayKit.pic(name + '/' + key, a, b, c, d); };
  if (AK) AK.sprite = function (key, a, b, c) { return root.ActionKit.sprite(name + '/' + key, a, b, c); };
  w.document = root.document; w.PlayKit = K; w.ActionKit = AK; w.location = root.location; w.matchMedia = null;
  ['devicePixelRatio', 'innerWidth', 'innerHeight'].forEach(function (k) { Object.defineProperty(w, k, { get: function () { return root[k]; } }); });
  MAKE._art(w); if (name !== 'dust' && name !== 'fish' && name !== 'grumps' && name !== 'chill') { MAKE._animals(w); MAKE._shapes(w); }
  return w;
}
var P = {};
Object.keys(MAKE).forEach(function (name) {
  if (name[0] === '_') return;
  var made = null, w = null;
  Object.defineProperty(P, name, { enumerable: true, get: function () { if (!made) { w = own(name); made = MAKE[name](w); made.rules = w.Rules || w.DermotRules; made.shapes = w.Shapes; } return made; } });
});
root.Packs = P;
})(window);
`;
fs.writeFileSync(path.join(__dirname, '..', 'js', 'packs.js'), out);
console.log('packs.js', Math.round(out.length / 1024) + ' kB', Object.keys(LIST).length + ' games');
