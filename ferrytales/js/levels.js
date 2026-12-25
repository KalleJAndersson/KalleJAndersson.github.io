/*
 * Ferry Tales: the hand-made puzzles, six chapters of six.
 * `par` is the fewest crossings; tests/rules.test.js checks it against the solver.
 */
(function (root) {
  'use strict';

  function eats(a, b, unless) { var r = { t: 'eats', a: a, b: b }; if (unless) r.unless = unless; return r; }
  function outnumber(a, b) { return { t: 'outnumber', a: a, b: b }; }
  function lonely(a) { return { t: 'lonely', a: a }; }
  var SHY = { t: 'shy', a: 'mother', b: 'chick' };
  var MOTHERS = ['mother', 'chick'];
  function times(kind, n) { var a = []; for (var i = 0; i < n; i++) a.push(kind); return a; }

  var CHAPTERS = [
    { id: 'spring', name: 'Spring', title: 'The Old Riddle', icon: '🌸', needStars: 0,
      text: 'The ice is gone and the river is busy again. The farmer has things to carry, and some of them would like to eat each other.' },
    { id: 'summer', name: 'Summer', title: 'Who Rows?', icon: '☀️', needStars: 12,
      text: 'Long light evenings. The farmer is at the fair, so Rufus the dog has the oars, and Grandpa brings the twins.' },
    { id: 'autumn', name: 'Autumn', title: 'Foxes & Hens', icon: '🍂', needStars: 26,
      text: 'Apple season. The foxes and hens of the far wood want to visit the market. Everyone rows, and everyone counts.' },
    { id: 'winter', name: 'Winter', title: 'Mothers & Chicks', icon: '❄️', needStars: 40,
      text: 'Snow on the reeds and lanterns on the jetty. The hen families are going to the winter fair, and the chicks are very shy.' },
    { id: 'night', name: 'Night', title: 'The Night Ferry', icon: '🌙', needStars: 52,
      text: 'The lanterns stay lit until morning. Longer queues, smaller boats, and everybody is a little sleepy.' },
    { id: 'flood', name: 'Flood', title: 'The Great Flood', icon: '🌊', needStars: 66,
      text: 'The river has never been this high. The whole valley has to cross, and nobody packed light.' }
  ];

  var LEVELS = [
    // ---------- spring ----------
    { id: 's1', chapter: 'spring', name: 'First Light', par: 1,
      cast: ['farmer', 'goat'], rules: [],
      intro: 'Tap the farmer and the goat to put them in the boat, then tap Row. Only the farmer can row.' },
    { id: 's2', chapter: 'spring', name: 'Goat & Cabbage', par: 3,
      cast: ['farmer', 'goat', 'cabbage'], rules: [eats('goat', 'cabbage')],
      intro: 'The boat holds the farmer and one more. Left alone, the goat will eat the cabbage.' },
    { id: 's3', chapter: 'spring', name: 'The Old Riddle', par: 7,
      cast: ['farmer', 'wolf', 'goat', 'cabbage'], rules: [eats('wolf', 'goat'), eats('goat', 'cabbage')],
      intro: 'A monk called Alcuin wrote this riddle down about 1,200 years ago. A wolf, a goat and a cabbage, and a boat for one of them at a time.' },
    { id: 's4', chapter: 'spring', name: 'Twice the Cabbage', par: 7, seats: 3,
      cast: ['farmer', 'wolf', 'goat', 'goat', 'cabbage', 'cabbage'], rules: [eats('wolf', 'goat'), eats('goat', 'cabbage')],
      intro: 'A bigger boat this time, with room for the farmer and two more. There is also twice as much to carry.' },
    { id: 's5', chapter: 'spring', name: 'Market Day', par: 7, seats: 3,
      cast: ['farmer', 'fox', 'hen', 'corn', 'rabbit', 'carrot'],
      rules: [eats('fox', 'hen'), eats('hen', 'corn'), eats('fox', 'rabbit'), eats('rabbit', 'carrot')],
      intro: 'The fox likes hens and rabbits. The hen likes corn. The rabbit likes carrots. Nobody likes waiting.' },
    { id: 's6', chapter: 'spring', name: 'Honey Bear', par: 7, seats: 3,
      cast: ['farmer', 'bear', 'wolf', 'goat', 'cabbage', 'honey'],
      rules: [eats('bear', 'honey'), eats('bear', 'wolf'), eats('wolf', 'goat'), eats('goat', 'cabbage')],
      intro: 'A sleepy bear wants a ride too. Bears chase wolves and steal honey.' },

    // ---------- summer ----------
    { id: 'u1', chapter: 'summer', name: 'Rufus Takes the Oars', par: 7,
      cast: ['dog', 'fox', 'hen', 'corn'], rowers: ['dog'],
      rules: [eats('fox', 'hen', ['dog']), eats('hen', 'corn', ['dog'])],
      intro: 'The farmer is at the fair. Rufus the dog rows now, and nobody misbehaves while Rufus is watching.' },
    { id: 'u2', chapter: 'summer', name: 'Rufus and the Rabbit', par: 7, seats: 3,
      cast: ['dog', 'fox', 'hen', 'corn', 'rabbit', 'carrot'], rowers: ['dog'],
      rules: [eats('fox', 'hen', ['dog']), eats('hen', 'corn', ['dog']), eats('fox', 'rabbit', ['dog']), eats('rabbit', 'carrot', ['dog'])],
      intro: 'Rufus has a bigger boat and a longer list. Keep the fox away from anyone fluffy.' },
    { id: 'u3', chapter: 'summer', name: 'Grandpa and the Twins', par: 9, maxWeight: 2,
      cast: ['grandpa', 'granny', 'girl', 'boy'],
      rules: [],
      intro: 'The little boat carries 2 weights. Grown-ups weigh 2 and children weigh 1, and everyone can row. Alcuin wrote this one down too.' },
    { id: 'u4', chapter: 'summer', name: 'The Puppy', par: 7, maxWeight: 2,
      cast: ['grandpa', 'girl', 'boy', 'puppy'], rules: [lonely('puppy')],
      intro: 'The puppy cries if it is left alone on a bank. Puppies weigh 1 and cannot row.' },
    { id: 'u5', chapter: 'summer', name: 'Puppy & Cat', par: 9, maxWeight: 2,
      cast: ['grandpa', 'girl', 'boy', 'puppy', 'cat'],
      rules: [lonely('puppy'), eats('puppy', 'cat', ['grandpa', 'girl', 'boy'])],
      intro: 'The puppy still cries when alone, and it chases the cat unless someone is there to say no.' },
    { id: 'u6', chapter: 'summer', name: 'Picnic Basket', par: 9, maxWeight: 3,
      cast: ['grandpa', 'girl', 'boy', 'wolf', 'goat', 'cabbage'],
      rules: [eats('wolf', 'goat'), eats('goat', 'cabbage')],
      intro: 'The boat takes 3 weights. Grandpa keeps the peace, but the children do not. The wolf weighs 2.' },

    // ---------- autumn ----------
    { id: 'a1', chapter: 'autumn', name: 'Two and Two', par: 5,
      cast: times('fox', 2).concat(times('hen', 2)), rowers: ['fox', 'hen'],
      rules: [outnumber('fox', 'hen')],
      intro: 'Foxes behave as long as hens are not outnumbered. A bank with any hens may never have more foxes than hens.' },
    { id: 'a2', chapter: 'autumn', name: 'Only Hens Row', par: 5,
      cast: times('fox', 2).concat(times('hen', 2)), rowers: ['hen'],
      rules: [outnumber('fox', 'hen')],
      intro: 'The foxes lost the oars in a bet. Only hens can row today.' },
    { id: 'a3', chapter: 'autumn', name: 'Corn for the Road', par: 5, seats: 3,
      cast: ['farmer'].concat(times('fox', 2), times('hen', 2), ['corn']), rowers: ['farmer', 'fox', 'hen'],
      rules: [outnumber('fox', 'hen'), eats('hen', 'corn')],
      intro: 'The farmer joins with a sack of corn. The hens will eat it unless the farmer is there.' },
    { id: 'a4', chapter: 'autumn', name: 'Three and Three', par: 11,
      cast: times('fox', 3).concat(times('hen', 3)), rowers: ['fox', 'hen'],
      rules: [outnumber('fox', 'hen')],
      intro: 'The famous one. Three foxes, three hens, a boat for two. Take your time.' },
    { id: 'a5', chapter: 'autumn', name: 'Four and Four', par: 9, seats: 3,
      cast: times('fox', 4).concat(times('hen', 4)), rowers: ['fox', 'hen'],
      rules: [outnumber('fox', 'hen')],
      intro: 'Four of each. With two it would never work, so the boat now holds three.' },
    { id: 'a6', chapter: 'autumn', name: 'Five and Five', par: 11, seats: 3,
      cast: times('fox', 5).concat(times('hen', 5)), rowers: ['fox', 'hen'],
      rules: [outnumber('fox', 'hen')],
      intro: 'The whole wood is going to the market. Five foxes, five hens, a boat for three.' },

    // ---------- winter ----------
    { id: 'w1', chapter: 'winter', name: 'Two Little Chicks', par: 5,
      cast: times('mother', 2).concat(times('chick', 2)), rowers: MOTHERS, rules: [SHY],
      intro: 'Each chick has a matching ribbon with its mother. A chick will not stay with another mother unless its own mother is there too. Everyone can row.' },
    { id: 'w2', chapter: 'winter', name: 'The Farmer’s Errand', par: 7,
      cast: ['farmer'].concat(times('mother', 2), times('chick', 2)), rowers: ['farmer'], rules: [SHY],
      intro: 'The ice is thin, so only the farmer rows today, one hen or chick at a time.' },
    { id: 'w3', chapter: 'winter', name: 'Three Families', par: 11,
      cast: times('mother', 3).concat(times('chick', 3)), rowers: MOTHERS, rules: [SHY],
      intro: 'Three families and a boat for two. Shy chicks, patient mothers.' },
    { id: 'w4', chapter: 'winter', name: 'Snowy Picnic', par: 9, maxWeight: 3,
      cast: ['grandpa', 'girl', 'boy', 'puppy', 'goat', 'cabbage'],
      rules: [lonely('puppy'), eats('goat', 'cabbage')],
      intro: 'Grandpa and the twins are back with the puppy and a goat. The boat takes 3 weights.' },
    { id: 'w5', chapter: 'winter', name: 'Four Families', par: 9, seats: 3,
      cast: times('mother', 4).concat(times('chick', 4)), rowers: MOTHERS, rules: [SHY],
      intro: 'Four families, a boat for three.' },
    { id: 'w6', chapter: 'winter', name: 'The Winter Fair', par: 11, seats: 3,
      cast: times('mother', 5).concat(times('chick', 5)), rowers: MOTHERS, rules: [SHY],
      intro: 'Every hen in the valley is going to the fair. Five families, one boat, and the lanterns are lit.' },

    // ---------- night (longer ones, added 25 Dec 2026) ----------
    { id: 'n1', chapter: 'night', name: 'Last Boat Home', par: 11,
      cast: ['farmer', 'puppy', 'cat', 'mouse', 'corn', 'hedgehog'],
      rules: [eats('cat', 'mouse'), eats('puppy', 'cat'), lonely('puppy')],
      intro: 'One seat beside the farmer. The puppy cries when it is alone, and it cannot leave the cat in peace.' },
    { id: 'n2', chapter: 'night', name: 'Three and Four', par: 11,
      cast: times('fox', 3).concat(times('hen', 4)), rowers: ['fox', 'hen'],
      rules: [outnumber('fox', 'hen')],
      intro: 'One hen extra, but still a boat for two.' },
    { id: 'n3', chapter: 'night', name: 'Rufus Works Late', par: 13,
      cast: ['dog', 'fox', 'rabbit', 'carrot', 'bear', 'mouse', 'corn'], rowers: ['dog'],
      rules: [eats('fox', 'rabbit', ['dog']), eats('rabbit', 'carrot', ['dog'])],
      intro: 'Rufus has the oars again, and a queue all the way up the path.' },
    { id: 'n4', chapter: 'night', name: 'Midnight Cheese', par: 13,
      cast: ['granny', 'girl', 'boy', 'cat', 'mouse', 'cheese', 'fox', 'cabbage'],
      rules: [eats('cat', 'mouse'), eats('mouse', 'cheese')],
      intro: 'Everyone in the family can row, but only Granny can keep the cat off the mouse and the mouse off the cheese.' },
    { id: 'n5', chapter: 'night', name: 'The Owl Queue', par: 15,
      cast: ['farmer', 'wolf', 'goat', 'cabbage', 'puppy', 'rabbit', 'hen', 'owl'],
      rules: [eats('wolf', 'goat'), eats('goat', 'cabbage'), lonely('puppy')],
      intro: 'The old riddle again, with a puppy and three friends who only want to get home.' },
    { id: 'n6', chapter: 'night', name: 'Four and Five', par: 15,
      cast: times('fox', 4).concat(times('hen', 5)), rowers: ['fox', 'hen'],
      rules: [outnumber('fox', 'hen')],
      intro: 'Four foxes, five hens, a boat for two. A long night on the river.' },

    // ---------- flood ----------
    { id: 'f1', chapter: 'flood', name: 'Higher Ground', par: 11, seats: 3, maxWeight: 3,
      cast: ['grandpa', 'girl', 'boy', 'bear', 'wolf', 'goat', 'cabbage', 'carrot', 'puppy'],
      rules: [eats('bear', 'wolf'), eats('wolf', 'goat'), eats('goat', 'cabbage'), eats('goat', 'carrot'), lonely('puppy')],
      intro: 'The boat takes 3 weights. Bears, wolves and grown-ups weigh 2, everyone else weighs 1.' },
    { id: 'f2', chapter: 'flood', name: 'Two at the Oars', par: 15,
      cast: ['farmer', 'grandpa', 'bear', 'honey', 'wolf', 'goat', 'cabbage', 'cat', 'mouse'],
      rules: [eats('bear', 'honey'), eats('bear', 'wolf'), eats('wolf', 'goat'), eats('goat', 'cabbage'), eats('cat', 'mouse')],
      intro: 'The farmer and Grandpa share the work. Both can row, and both keep the peace.' },
    { id: 'f3', chapter: 'flood', name: 'The Pantry', par: 15,
      cast: ['farmer', 'girl', 'fox', 'hen', 'corn', 'rabbit', 'carrot', 'hedgehog', 'cheese'],
      rules: [eats('fox', 'hen'), eats('hen', 'corn'), eats('fox', 'rabbit'), eats('rabbit', 'carrot'), eats('hedgehog', 'carrot')],
      intro: 'The girl can row, but only the farmer can stop a snack.' },
    { id: 'f4', chapter: 'flood', name: 'Hens at the Helm', par: 17,
      cast: times('fox', 4).concat(times('hen', 6)), rowers: ['hen'],
      rules: [outnumber('fox', 'hen')],
      intro: 'Four foxes, six hens, a boat for two, and only the hens can row.' },
    { id: 'f5', chapter: 'flood', name: 'Everything Afloat', par: 17,
      cast: ['grandpa', 'girl', 'boy', 'fox', 'hen', 'rabbit', 'goat', 'cabbage', 'mouse', 'honey'],
      rules: [eats('fox', 'hen'), eats('fox', 'rabbit'), eats('goat', 'cabbage')],
      intro: 'Ten passengers and a boat for two. Nobody gets a second trip for free.' },
    { id: 'f6', chapter: 'flood', name: 'The Last Crossing', par: 19, maxWeight: 2,
      cast: ['grandpa', 'granny', 'girl', 'boy', 'fox', 'rabbit', 'carrot', 'puppy', 'cat'],
      rules: [eats('fox', 'rabbit'), eats('rabbit', 'carrot'), eats('puppy', 'cat'), lonely('puppy')],
      intro: 'The little boat carries 2 weights, and a grown-up weighs 2. Take a deep breath.' }
  ];

  root.FerryLevels = { CHAPTERS: CHAPTERS, LEVELS: LEVELS, eats: eats, outnumber: outnumber, lonely: lonely, SHY: SHY, times: times };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.FerryLevels;
})(typeof window !== 'undefined' ? window : this);
