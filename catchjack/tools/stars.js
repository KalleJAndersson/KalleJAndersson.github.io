// Star lines per ride. Run after changing a ride: node catchjack/tools/stars.js
// A clean rider (the test bot at full skill) is checked on 10 seeds; 3 stars =
// catch Jack with 80% of the road that rider has left, 2 stars = 40%.
// Rewrites the stars: [two, three] of each ride in js/rules.js.
var fs = require('fs'), path = __dirname + '/../';
var src = fs.readFileSync(path + 'tests/rules.test.js', 'utf8');
var R = require(path + 'js/rules.js');
var at = src.indexOf('function ride');
var ride = new Function('R', 'return ' + src.slice(at, src.indexOf('\n}\n', at) + 2))(R);
var rs = fs.readFileSync(path + 'js/rules.js', 'utf8');
R.LEVELS.forEach(function (L, li) {
  L.stars = [0, 0];
  var m = 1;
  for (var s = 1; s <= 10; s++) { var r = ride(li, 1, s); m = Math.min(m, r.won ? 1 - r.z / r.track.len : 0); }
  var st = [Math.floor(m * 40) / 100, Math.floor(m * 80) / 100];
  var re = new RegExp("(name: '" + L.name + "'[^\\n]*?hill: [0-9]+)(, stars: \\[[^\\]]*\\])?( \\})");
  rs = rs.replace(re, '$1, stars: [' + st[0] + ', ' + st[1] + ']$3');
  console.log(li + 1, L.name, m.toFixed(2), st);
});
fs.writeFileSync(path + 'js/rules.js', rs);
