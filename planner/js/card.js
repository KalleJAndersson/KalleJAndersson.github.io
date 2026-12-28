// The player card (Kalle, 26 Dec 2026): what opens when someone in the Hall of Fame is tapped. Here: the backgrounds, the
// line that says what kind of player it is, and what a badge is called. The window itself: openCard() in js/app.js.
//
// What is on a card: name, picture, points, titles, best game and first places (all of it is in the ranking already), and up
// to three badges that the player has picked to show. Badges nobody picked are never sent to others,
// except the latest ones to friends in the same arcade, who can give a high five for them (js/fives.js).
// The mailbox keeps { style, badges } (POST /me) and says what a player is good at: cardFacts in js/store.js.
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PlayerCard = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // The mailbox takes only these (CARD_STYLES in worker/guest-mailbox.js, a test compares). Drawn in css/mine.css.
  // points: how many Hall of Fame points it takes (Kalle, 27 Dec 2026). Those have a drawing in js/cardart.js too.
  var STYLES = [
    { id: 'night', name: 'City night' }, { id: 'candy', name: 'Candy' }, { id: 'ocean', name: 'Ocean' }, { id: 'forest', name: 'Forest' },
    { id: 'sunset', name: 'Sunset' }, { id: 'stars', name: 'Stars' }, { id: 'pixel', name: 'Pixels' }, { id: 'gold', name: 'Gold' },
    { id: 'aurora', name: 'Northern lights', points: 300 }, { id: 'sakura', name: 'Cherry blossom', points: 600 }, { id: 'volcano', name: 'Volcano', points: 1000 },
    { id: 'castle', name: 'Sky castle', points: 1600 }, { id: 'phoenix', name: 'Phoenix', points: 2500 }
  ];
  // The one a player has on their card stays, also when points are lost.
  function open(id, points, had) { var x = STYLES.filter(function (s) { return s.id === id; })[0]; return !!x && (!x.points || points >= x.points || had === id); }
  var BADGES = 3;

  // What a player is like: the first half from the category they are best in, the second half from the next one.
  // "Puzzle brain who never burns the toast". Always kind, whatever the scores are. A NEW CATEGORY: a line here and in js/titles.js.
  var SAY = {
    'Idle / incremental': [['Patient pile-builder', 'Champion of waiting'], ['who earns points while asleep', 'who lets the machines do the work']],
    'Puzzle': [['Puzzle brain', 'Professional untangler'], ['who solves things before breakfast', 'who never leaves a piece behind']],
    'Simulation': [['Tiny-town tycoon', 'Boss of small businesses'], ['who runs a shop on the side', 'who always turns a profit']],
    'Skill / action': [['Lightning thumbs', 'Reflex machine'], ['who never blinks', 'with very quick fingers']],
    'Cozy': [['Blanket-fort legend', 'Calm soul with cocoa'], ['with a soft spot for slippers', 'who brings the cocoa']],
    'Strategy': [['Quiet mastermind', 'Planner of clever plans'], ['who is three moves ahead', 'who has a plan B for plan B']],
    'Stupid': [['Proud goofball', 'Expert in nonsense'], ['with a very silly side', 'who laughs at every bad joke']],
    'Sports': [['Sofa athlete', 'Natural-born scorer'], ['who never skips the warm-up', 'who plays to the final whistle']],
    'Racing': [['Speed demon', 'Pedal-to-the-metal racer'], ['who brakes for nobody', 'who is always in a hurry']],
    'Words': [['Walking dictionary', 'Letter juggler'], ['who always gets the last word', 'who reads the cereal box twice']],
    'Maths': [['Human calculator', 'Number whisperer'], ['who counts sheep in sevens', 'who does sums for fun']],
    'Memory': [['Elephant brain', 'Rememberer of everything'], ['who never forgets a thing', 'who knows where your keys are']],
    'Cards & dice': [['Card table legend', 'Friend of lucky dice'], ['with an ace up the sleeve', 'who rolls sixes on demand']],
    'Merge & match': [['Tidy-up wizard', 'Collector of matching socks'], ['who puts everything in pairs', 'who spots a match a mile away']],
    'Cooking': [['Kitchen whirlwind', 'Five-star pan-flipper'], ['who never burns the toast', 'who seasons to perfection']],
    'Building': [['Bridge-and-tower wizard', 'Master of nuts and bolts'], ['who never reads the manual', 'who builds things that mostly stand']],
    'Search & find': [['Eagle eye', 'Finder of lost things'], ['who spots everything', 'who notices the tiny details']],
    'Endless': [['High-score hunter', 'Marathon player'], ['who always plays one more round', 'who never knows when to stop']]
  };
  var NEW = ['New in the arcade and full of promise', 'Just warming up the buttons', 'Mystery player with big plans'];
  // The same player always gets the same line, and two puzzlers seldom the same.
  function pick(list, text) {
    for (var i = 0, h = 7; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0;
    return list[((h ^ (h >>> 13)) >>> 0) % list.length];
  }
  // kinds: the categories the player is best in, best first (cardFacts).
  function tagline(kinds, name) {
    var k = (kinds || []).filter(function (c) { return SAY[c]; });
    if (!k.length) return pick(NEW, name);
    return pick(SAY[k[0]][0], name + k[0]) + ' ' + pick(SAY[k[1] || k[0]][1], k[0] + name);
  }

  // What an award (POST /awards) is called: { icon, name, from } or { pet: <Monday>, name }, null when it is not known any more.
  // book: BadgeBook, arcade: Trophies.ARCADE, both from the games' address.
  var MEDAL = { 1: ['🥉', 'Bronze'], 2: ['🥈', 'Silver'], 3: ['🥇', 'Gold'] };
  function badge(id, book, arcade, petName) {
    var cat = /^cat:(.+):([123])$/.exec(id), at = id.indexOf(':'), where = id.slice(0, at), what = id.slice(at + 1), b;
    if (cat) return { icon: MEDAL[cat[2]][0], name: MEDAL[cat[2]][1] + ' in ' + cat[1], from: 'Medal' };
    if (where === 'pet') return { pet: what, name: petName(what), from: 'Creature of the week' };
    if (where === 'vb') { b = (arcade || []).filter(function (x) { return x.id === what; })[0]; return b ? { icon: b.icon, name: b.name, from: 'VB Arcade' } : null; }
    var g = Object.prototype.hasOwnProperty.call(book || {}, where) ? book[where] : null;
    if (g && g.secret) return null; // a game that players find themselves: a card must not give it away
    b = g && g.badges.filter(function (x) { return x[0] === what; })[0];
    return b ? { icon: b[1], name: b[2], from: g.title } : null;
  }
  // The ones to pick from, newest first. Of a category's medals only the best.
  function toPick(won) {
    return won.filter(function (id) {
      var m = /^(cat:.+:)([12])$/.exec(id);
      return !m || !won.some(function (x) { return x.indexOf(m[1]) === 0 && x.slice(m[1].length) > m[2]; });
    }).reverse();
  }

  return { STYLES: STYLES, open: open, BADGES: BADGES, SAY: SAY, tagline: tagline, badge: badge, toPick: toPick };
});
