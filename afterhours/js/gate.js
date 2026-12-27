/* The way in. Only a player whose door is open (shared/secretdoor.js) gets the game; anyone else sees a closed door and
 * a way back, and none of the game is loaded. #peek=<word> lets the maker look without points: nothing counts then. */
(function (root) {
  'use strict';
  var doc = root.document, html = doc.documentElement, word = (/#peek=([a-z-]+)/.exec(root.location.hash) || [])[1] || '', h = 5381, i;
  for (i = 0; i < word.length; i++) h = (h * 33 ^ word.charCodeAt(i)) >>> 0;
  var inside = !!(root.SecretDoor && root.SecretDoor.allowed()), peek = !inside && h === 898579872;
  if (!inside && !peek) { doc.getElementById('shut').hidden = false; if (root.SecretDoor) doc.getElementById('leaf').innerHTML = root.SecretDoor.leaf(0); return; }
  root.AfterHours = { peek: peek }; html.classList.add('in'); doc.title = 'After Hours'; doc.querySelector('#title h1').innerHTML = 'After<br>Hours';
  // How the leaderboard finds the best night. secret: no first place on the trophy shelf, no picture to share.
  root.LeaderboardReader = { unit: ['points', 'poäng'], secret: true, best: function () { try { return JSON.parse(root.localStorage.getItem('afterhours.v1')).best; } catch (e) { return 0; } } };
  var list = ['js/phone.js', '../shared/playkit.js', '../shared/actionkit.js', '../shared/scenery.js', '../shared/toons.js', '../shared/artkit.js', '../shared/animals.js', '../shared/shapes.js', '../shared/endless.js',
    'js/packs.js', 'js/micro.js', 'js/night.js', 'js/paint.js', 'js/music.js', 'js/arcade.js'];
  if (!peek) list.push('../shared/leaderboard.js', '../shared/mailbox.js');
  list.forEach(function (src) { var s = doc.createElement('script'); s.src = src; s.async = false; doc.body.appendChild(s); });
})(window);
