/* Bread & Circuses: words. Felix's gossip, race calls and the help text. */
(function (root) {
  'use strict';

  var TIPS = {
    lame: [
      'Psst. The {f} lead horse threw a shoe this morning. Limping, it is.',
      'The {f} charioteer was in my tavern until dawn. He can barely stand.',
      'Saw the {f} grooms arguing. Someone fed the horses wet barley.',
      'The {f} axle squeaks. A friend of a friend greased it with honey.'
    ],
    secret: [
      'The {f} bought a new horse at night. Nobody has seen it run. I have.',
      'The {f} charioteer has a new trick at the turning post. Watch.',
      'A cartload of Numidian oats went to the {f} stables. Very quiet.',
      'The {f} have been training in the dark outside the walls. Fast. Very fast.'
    ]
  };

  var WIN_LINES = [
    'The crowd roars. Someone throws a cushion.',
    'Seven laps, seven dolphins down. What a finish!',
    'They cut the last turn so close the post shook.',
    'A whole section of the stands is singing your name. Well, your horses’ names.'
  ];
  var LOSE_LINES = [
    'Dust, noise and nothing for you this time.',
    'So close at the turning post. Next race.',
    'The bookmaker smiles and pockets your coins.',
    'A pigeon lands on your empty purse. Rude.'
  ];

  var HELP = [
    '<h2>Bread &amp; Circuses</h2>',
    '<p>Rome, the Circus Maximus. Four factions race chariots seven laps around the spina: <b>Reds</b>, <b>Whites</b>, <b>Greens</b> and <b>Blues</b>. You back one of them and run its stable. Everything is play money (sesterces, written HS).</p>',
    '<h3>Your edge</h3>',
    '<p>You know how good your own horses really are. The bookmakers only learn it race by race. Right after you buy a stable upgrade, they still offer the old, long odds, so a bet on your faction is worth more than it costs. The faction card says <b>Good odds</b> when that is true.</p>',
    '<p>Without an edge every bet loses a little on average (the bookmaker keeps a margin). Rival stables copy your methods over time, so keep upgrading.</p>',
    '<h3>Felix the tout</h3>',
    '<p>Sometimes Felix waves at you with gossip from the stables: a lame horse, a secret new one. The bookmakers do not know. A rival with a secret new horse can be the best bet of all.</p>',
    '<h3>How much to bet</h3>',
    '<p>Pick a stake (10%, 25%, 50% or All of your purse) and tap a faction. Betting it all is exciting and usually ruinous. Small bets on good odds, many times, win in the end. <b>Let it ride</b> keeps a win on the slip for the next race, so a streak multiplies. Tap <b>Bank</b> to take it home.</p>',
    '<h3>Climbing</h3>',
    '<p>Bread stalls and shops earn a little every second, even while you are away (up to 8 hours). Hire the <b>Betting Scribe</b> to bet for you when the odds are good. Climb from Plebeian to Equestrian (400,000 HS, the real Roman census for a knight), Senator (one million) and Consul. At the top, the Praetorian Guard auctions the Empire, as it did in AD 193: 25,000 sesterces a guardsman. Then found a new dynasty, where everything is 100 times bigger.</p>'
  ].join('');

  function pick(list, n) { return list[((n % list.length) + list.length) % list.length]; }

  root.Story = {
    tipLine: function (tip, factionName) {
      return pick(TIPS[tip.kind], tip.line).replace('{f}', factionName);
    },
    winLine: function (n) { return pick(WIN_LINES, n); },
    loseLine: function (n) { return pick(LOSE_LINES, n); },
    HELP: HELP
  };
})(this);
