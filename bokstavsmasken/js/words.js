/* De tio banorna och deras föremål (ingen DOM).
 *
 * Varje föremål: 'bild namn|annat namn|...'. Det första namnet är det som visas
 * och läses upp. De andra är namn som ett barn också kan säga om bilden. Ett
 * föremål är bara med i ett uppdrag om ALLA dess namn ger samma svar, så att
 * bilden aldrig blir orättvis (se rules.js). Lägg hellre till ett namn för mycket.
 *
 * Använd bara emojis från 2019 eller äldre, annars syns de inte på gamla telefoner.
 */
(function (root) {
  'use strict';
  // Bokstäverna kommer i tre steg (Kalles val). Varje bana hör till ett steg och frågar
  // efter det stegets bokstäver och alla tidigare. Steg 3 är resten av alfabetet.
  var STEPS = ['solarmive', 'tåndköpjh', 'bcfgquwxyzä'];
  var RAW = [
    { id: 'djungel', name: 'Djungeln', icon: '🦁', steg: 1, scene: 'hills', c: ['#ffe9a8', '#c9f2c7', '#4fb477', '#2f8f62'], items:
      ['🦁 lejon', '🐯 tiger', '🐘 elefant', '🦒 giraff', '🐒 apa', '🦓 zebra', '🐊 krokodil|alligator', '🐍 orm', '🦜 papegoja|fågel', '🐼 panda|björn|pandabjörn', '🐫 kamel', '🦘 känguru', '🦛 flodhäst', '🦏 noshörning', '🐢 sköldpadda', '🦎 ödla', '🌋 vulkan', '🐜 myra'] },
    { id: 'skog', name: 'Skogen', icon: '🦊', steg: 1, scene: 'forest', c: ['#d8f3dc', '#fdf0c9', '#74b06a', '#4e8c52'], items:
      ['🦊 räv', '🐻 björn', '🐿️ ekorre', '🦉 uggla|fågel', '🦔 igelkott', '🍄 svamp|flugsvamp', '🐺 varg', '🌲 gran|träd', '🦌 hjort|rådjur|ren', '🕷️ spindel', '🐜 myra', '🐌 snigel|snäcka', '🦋 fjäril', '🐝 bi|geting|humla', '🐞 nyckelpiga', '🍁 löv|lönnlöv|blad', '🐸 groda|padda', '⛺ tält'] },
    { id: 'picknick', name: 'Picknicken', icon: '🧺', steg: 1, scene: 'picnic', c: ['#ffe3ec', '#fff6d6', '#b7e08a', '#8ccc66'], items:
      ['🍎 äpple', '🍌 banan', '🍐 päron', '🍓 jordgubbe', '🍇 vindruvor|druvor', '🍉 melon|vattenmelon', '🍋 citron', '🍒 körsbär', '🥕 morot', '🍞 bröd|limpa|brödlimpa', '🧀 ost', '🥒 gurka', '🍅 tomat', '🍪 kaka|småkaka|kex', '🍯 honung|honungsburk|burk', '🍍 ananas', '🥛 mjölk|mjölkglas|glas', '🥑 avokado', '🧅 lök', '🥗 sallad', '🧇 våffla'] },
    { id: 'saga', name: 'Sagohimlen', icon: '🌙', steg: 2, scene: 'night', c: ['#3d3a7c', '#8f6cc4', '#5b4b9a', '#46397f'], items:
      ['🌙 måne', '☀️ sol', '⭐ stjärna', '🌈 regnbåge', '🚀 raket|rymdraket', '🦄 enhörning', '🐉 drake', '👻 spöke', '👑 krona|kungakrona', '🧙 trollkarl', '🏰 slott|borg', '☁️ moln', '👽 utomjording|rymdvarelse', '⚡ blixt', '💎 diamant|ädelsten', '🎩 hatt|trollkarlshatt', '🦉 uggla|fågel', '🌍 jorden|jordklot|jordglob'] },
    { id: 'vinter', name: 'Vintern', icon: '⛄', steg: 2, scene: 'snow', c: ['#b9d9f7', '#e9f4ff', '#ffffff', '#dcecfb'], items:
      ['🧤 vantar|handskar|vante', '🧣 halsduk|scarf', '⛄ snögubbe', '❄️ snöflinga|snö', '🎿 skidor|skida', '⛸️ skridsko|skridskor', '🎩 hatt', '👗 klänning', '👖 byxor|jeans', '🧥 kappa|jacka|rock', '👟 sko|gymnastiksko|skor', '👓 glasögon', '🎄 julgran|gran', '👢 stövel|känga|sko', '☂️ paraply', '🐧 pingvin|fågel', '🎁 paket|present|julklapp', '🧦 strumpor|strumpa|sockor', '🦊 räv', '🌙 måne', '🐺 varg'] },
    { id: 'hav', name: 'Havet', icon: '🐙', steg: 2, scene: 'sea', c: ['#8fe3ee', '#4bb8dc', '#ffe0a3', '#f6c878'], items:
      ['🐙 bläckfisk', '🐳 val|blåval', '🦈 haj', '🐬 delfin', '🦀 krabba', '🐟 fisk', '🐧 pingvin', '⛵ segelbåt|båt', '⚓ ankare', '🦞 hummer', '🐚 snäcka|snäckskal', '🦐 räka', '🦢 svan|fågel', '🦦 utter', '🐢 sköldpadda', '🌴 palm|palmträd|träd'] },
    { id: 'hemma', name: 'Hemma', icon: '🛋️', steg: 2, scene: 'room', c: ['#d9efff', '#bfe0fa', '#c99b74', '#b5865f'], items:
      ['🛏️ säng', '🪑 stol', '🛋️ soffa', '🔑 nyckel', '🕯️ ljus|stearinljus', '🚪 dörr', '📺 teve|tv', '🛁 badkar|bad', '☎️ telefon', '🥄 sked', '⏰ väckarklocka|klocka', '🧹 kvast|sopkvast', '🧦 strumpor|strumpa|sockor', '💡 lampa|glödlampa', '🧺 korg', '✂️ sax'] },
    { id: 'lek', name: 'Leksaksrummet', icon: '🧸', steg: 3, scene: 'room', c: ['#ffd9e8', '#ffc4db', '#e7b27c', '#d99c62'], items:
      ['🧸 nalle|björn|teddybjörn|nallebjörn', '⚽ fotboll|boll', '🪁 drake', '🎈 ballong', '🤖 robot', '🧩 pusselbit|pussel', '🎲 tärning', '🥁 trumma', '🎸 gitarr', '🚂 tåg|lok|ånglok', '🚀 raket|rymdraket', '👑 krona|kungakrona', '🎁 paket|present|julklapp', '🎺 trumpet', '📕 bok', '🎻 fiol|violin', '🪀 jojo', '✂️ sax'] },
    { id: 'stan', name: 'Stan', icon: '🚌', steg: 3, scene: 'city', c: ['#cfe8ff', '#ffe9d1', '#8d93a8', '#767c92'], items:
      ['🚗 bil', '🚌 buss', '🚲 cykel', '🚁 helikopter', '✈️ flygplan|plan', '🚑 ambulans', '🚒 brandbil', '🚕 taxi|bil', '🏠 hus', '🚦 trafikljus', '🏰 slott|borg', '⛲ fontän', '🚢 båt|fartyg|skepp', '🚂 tåg|lok|ånglok', '🌳 träd', '🍦 glass|mjukglass', '🍕 pizza'] },
    { id: 'gard', name: 'Bondgården', icon: '🚜', steg: 3, scene: 'hills', c: ['#bfe9ff', '#fff3c4', '#9bd66a', '#6fba4d'], items:
      ['🐄 ko|kossa', '🐖 gris', '🐑 får', '🐎 häst', '🐈 katt', '🐕 hund', '🐓 tupp|höna', '🚜 traktor', '🦆 anka|and|fågel', '🐐 get', '🐭 mus', '🥚 ägg', '🐇 kanin', '🐥 kyckling', '🌻 solros|blomma', '🌽 majs|majskolv', '🍎 äpple', '🍒 körsbär'] }
  ];
  var LEVELS = RAW.map(function (l, n) {
    return { n: n, steg: l.steg, letters: STEPS.slice(0, l.steg).join(''), nya: l.steg > 1 ? STEPS[l.steg - 1] : '', id: l.id, name: l.name, icon: l.icon, scene: l.scene, c: l.c, items: l.items.map(function (s) {
      var i = s.indexOf(' ');
      return { pic: s.slice(0, i), names: s.slice(i + 1).split('|') };
    }) };
  });
  LEVELS.STEPS = STEPS;
  if (typeof module !== 'undefined' && module.exports) module.exports = LEVELS;
  else root.Words = LEVELS;
})(this);
