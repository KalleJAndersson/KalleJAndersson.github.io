/*
 * Ferry Tales: words. The welcome story, what passengers say when a
 * crossing would go wrong, journal lines and small ferry chatter.
 */
(function (root) {
  'use strict';

  var E = root.FerryEngine || (typeof require !== 'undefined' && require('./engine.js'));

  var WELCOME = [
    'There is a river with no bridge, a little wooden ferry and a jetty on each bank.',
    'Everyone wants to get across: farmers with goats and cabbages, grandpas with twins, foxes going to market, hens with very shy chicks.',
    'The boat is small, and some passengers cannot be trusted alone together. Work out who goes first.',
    'Nobody is in a hurry. You can always row back.'
  ];

  var ABOUT = 'The wolf, the goat and the cabbage is one of the oldest puzzles in Europe. Alcuin of York wrote it down around the year 800, in a book of riddles "to sharpen the young". The foxes and hens are the "missionaries and cannibals" puzzle, and the shy chicks are the old "jealous husbands" riddle, both from the same family.';

  var VERBS = {
    'wolf>goat': 'chase', 'goat>cabbage': 'munch', 'fox>hen': 'chase', 'hen>corn': 'peck at',
    'fox>rabbit': 'chase', 'rabbit>carrot': 'nibble', 'dog>cat': 'chase', 'cat>mouse': 'pounce on',
    'mouse>cheese': 'nibble', 'bear>honey': 'eat', 'owl>mouse': 'swoop on', 'goat>carrot': 'munch',
    'bear>wolf': 'chase off', 'hedgehog>carrot': 'snuffle at', 'puppy>cat': 'chase'
  };

  function the(kind) {
    var n = E.KINDS[kind].name;
    return PROPER[kind] ? n : 'the ' + n.toLowerCase();
  }
  var PROPER = { dog: true, grandpa: true, granny: true };
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function bankName(side) { return side === 0 ? 'near bank' : 'far bank'; }
  function list(names, and) {
    if (names.length <= 1) return names.join('');
    return names.slice(0, -1).join(', ') + (and ? ' and ' : ' or ') + names[names.length - 1];
  }

  /* Who keeps the peace for an eats rule, in words. */
  function keepers(p, rule) {
    if (rule.unless) return list(rule.unless.filter(function (k) { return p.cast.indexOf(k) >= 0; }).map(the));
    var ks = [];
    p.cast.forEach(function (k) { if (E.KINDS[k].keeper && ks.indexOf(k) < 0) ks.push(k); });
    return list(ks.map(the));
  }

  /* One short sentence per rule, for the rule chips. */
  function ruleText(p, rule) {
    if (rule.t === 'eats') {
      var v = VERBS[rule.a + '>' + rule.b] || 'bother';
      var k = keepers(p, rule);
      return cap(the(rule.a)) + ' will ' + v + ' ' + the(rule.b) + (k ? ' unless ' + k + ' is there.' : '.');
    }
    if (rule.t === 'outnumber') return 'Foxes may never outnumber hens on a bank that has hens.';
    if (rule.t === 'lonely') return cap(the(rule.a)) + ' cries if left alone on a bank.';
    if (rule.t === 'shy') return 'A chick won’t stay with another mother unless its own mother is there.';
    return '';
  }

  function boatText(p) {
    var bits = [];
    bits.push('The boat holds ' + p.seats + '.');
    if (p.maxWeight) bits.push('It carries ' + p.maxWeight + ' weight' + (p.maxWeight > 1 ? 's' : '') + ' at most.');
    var rowers = [];
    p.cast.forEach(function (k, i) { if (p.rows[i] && rowers.indexOf(k) < 0) rowers.push(k); });
    bits.push(cap(list(rowers.map(function (k) { return countOf(p, k) > 1 ? theMany(k) : the(k); }), true)) + (rowers.length === 1 && countOf(p, rowers[0]) === 1 ? ' is the only one who can row.' : ' can row.'));
    return bits.join(' ');
  }
  var PLURAL = { fox: 'foxes', mother: 'mother hens', cabbage: 'cabbages', goat: 'goats' };
  function theMany(k) { return 'the ' + (PLURAL[k] || E.KINDS[k].name.toLowerCase() + 's'); }
  function countOf(p, k) { return p.cast.filter(function (c) { return c === k; }).length; }

  /* Why a crossing was refused, kindly. */
  function troubleText(p, reason, groupSize) {
    switch (reason.t) {
      case 'empty': return 'Tap someone on the bank to put them in the boat.';
      case 'rower': return 'Nobody in the boat can row. Look for the little oar badge.';
      case 'seats': return 'The boat only holds ' + p.seats + '.';
      case 'weight': return 'Too heavy! The boat takes ' + p.maxWeight + ' weights and this is ' + reason.weight + '.';
      case 'notHere': return 'They are on the other bank.';
      case 'eats': {
        var v = VERBS[reason.a + '>' + reason.b] || 'bother';
        return 'Wait! On the ' + bankName(reason.side) + ', ' + the(reason.a) + ' would ' + v + ' ' + the(reason.b) + '.';
      }
      case 'outnumber': return 'Wait! On the ' + bankName(reason.side) + ' the foxes would outnumber the hens.';
      case 'lonely': return 'Wait! ' + cap(the(reason.a)) + ' would be all alone on the ' + bankName(reason.side) + ' and cry.';
      case 'shy': return 'Wait! A chick would be with another mother on the ' + bankName(reason.side) + ' while its own mother is away.';
    }
    return 'Not like that.';
  }

  var JOURNAL = {
    farmer: 'Has carried that goat across more times than anyone can count. Hums while rowing.',
    wolf: 'Polite to people. Less polite to goats.',
    goat: 'Will eat a cabbage, a carrot, a hat, the boat rope. Lovely nature.',
    cabbage: 'Says nothing. Fears much.',
    dog: 'Rufus. A good boy with a strong stroke. Nobody misbehaves while he is watching.',
    cat: 'Rides in the bow and pretends it was her idea.',
    mouse: 'Small, quick and absolutely not to be left with the cheese.',
    cheese: 'A round of the good stuff from the far dairy.',
    fox: 'Charming, well dressed, counts hens very carefully.',
    hen: 'Safety in numbers. Never fewer of us than of them.',
    corn: 'A sack of golden corn. The hens have opinions.',
    rabbit: 'Hops in, hops out. Very interested in carrots.',
    carrot: 'Crunchy and very popular, which is the problem.',
    bear: 'Wakes up hungry, goes back to sleep in the boat.',
    honey: 'A pot of heather honey. Keep the lid on.',
    owl: 'Only travels at dusk. Watches the mice.',
    hedgehog: 'Prickly, sweet, snuffles carrots.',
    grandpa: 'Rowed this river as a boy. Weighs as much as both twins together.',
    granny: 'Brings a thermos and stories. Also weighs 2.',
    girl: 'One of the twins. The faster rower.',
    boy: 'The other twin. Insists he is the faster rower.',
    puppy: 'Cannot be left alone for one second. Has never once been told off.',
    mother: 'Has a ribbon that matches her chick’s. Very proper.',
    chick: 'Shy with strangers. Brave with its mum around.'
  };

  var CHATTER = [
    'The river is in no hurry today.',
    'A heron watches from the reeds.',
    'Somebody is baking on the far bank.',
    'You can always row back.',
    'A kingfisher, just there! Gone.',
    'The jetty creaks in a friendly way.',
    'Frogs are discussing something important.',
    'The boat smells of tar and apples.',
    'Small ripples, big thoughts.',
    'Take your time. The cabbage is not going anywhere.'
  ];

  var WIN_LINES = [
    'Everyone is across, and nobody was eaten.',
    'Safe and sound on the far bank.',
    'The passengers wave from the jetty.',
    'A neat crossing. The heron approves.',
    'Everyone made it. Someone puts the kettle on.'
  ];

  root.FerryStory = {
    WELCOME: WELCOME, ABOUT: ABOUT, JOURNAL: JOURNAL, CHATTER: CHATTER, WIN_LINES: WIN_LINES,
    ruleText: ruleText, boatText: boatText, troubleText: troubleText, the: the
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.FerryStory;
})(typeof window !== 'undefined' ? window : this);
