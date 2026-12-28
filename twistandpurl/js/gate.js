/* The way in. Only a player who has met Grandma upstairs in the cabin (Granny.met, shared/granny.js) gets the game; anyone
 * else sees a ball of wool and the way to the cabin, and none of the game is loaded. It is in no list on the site, so there is no
 * game.json. #peek=<word> lets the maker look without having met her: nothing is sent then. */
(function (root) {
  'use strict';
  var doc = root.document, word = (/#peek=([a-z-]+)/.exec(root.location.hash) || [])[1] || '', h = 5381, i;
  for (i = 0; i < word.length; i++) h = (h * 33 ^ word.charCodeAt(i)) >>> 0;
  var met = !!(root.Granny && root.Granny.met()), peek = !met && h === 2952106672;
  if (!met && !peek) { doc.getElementById('shut').hidden = false; if (root.Granny) doc.getElementById('ball').innerHTML = '<svg viewBox="0 0 64 50" aria-hidden="true">' + root.Granny.wool() + '</svg>'; return; }
  doc.documentElement.classList.add('in'); doc.title = 'Twist & Purl'; doc.querySelector('#title h1').innerHTML = 'Twist<br>&amp; Purl';
  // Most stars, then the fastest. secret: no first place on the trophy shelf, no picture or link to share.
  root.LeaderboardReader = { brain: true, starTime: true, max: 126, secret: true, unit: ['most stars, then the fastest total time', 'flest stjärnor, sedan snabbast totaltid'],
    best: function () { try { return root.Leaderboard.levelScore(JSON.parse(root.localStorage.getItem('twistandpurl.v1')), 36, 6); } catch (e) { return 0; } },
    fmtBest: function (score) { var t = root.Leaderboard.splitStars(score); return t.stars + ' ⭐' + (t.secs == null ? '' : ' · ⏱ ' + root.Leaderboard.minSec(t.secs)); } };
  var list = ['js/phone.js', '../shared/playkit.js', '../shared/artkit.js', '../shared/smart.js', '../shared/levelkit.js', 'js/rules.js', 'js/levels.js', 'js/lines.js', 'js/draw.js', 'js/knit.js'];
  if (!peek) list.push('../shared/leaderboard.js', '../shared/mailbox.js');
  list.forEach(function (src) { var s = doc.createElement('script'); s.src = src; s.async = false; doc.body.appendChild(s); });
})(window);
