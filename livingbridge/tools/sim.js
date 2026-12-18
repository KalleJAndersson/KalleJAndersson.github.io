// Balance check: node tools/sim.js. Plays every level and 40 dailies with the bot.
var LB = require('../js/rules.js'), Bot = require('../js/bot.js');
LB.LEVELS.forEach(function (def, i) {
  var lv = LB.parse(def), out = [];
  [{}, { sturdy: 1 }, { dew: 1 }, { dew: 1, sturdy: 1 }].forEach(function (o) {
    var r = Bot.play(lv, o);
    out.push((r.ok ? 'day ' + r.day + ' ' + r.stars + '★ r' + r.rings : 'FAIL') );
    var u = Bot.play(lv, Object.assign({ noLimit: 1 }, o));
    out[out.length - 1] += ' (free: ' + (u.ok ? u.day : '-') + ')';
  });
  console.log(String(i + 1).padStart(2), def.name.padEnd(16), 'w' + LB.weight(lv), 'D' + def.days, '|', out.join(' | '));
});
var fails = 0, days = [];
for (var s = 1; s <= 40; s++) {
  var lv = LB.dailyLevel(s * 7919, function (l) { return Bot.best(l, true); });
  var r = Bot.best(lv);
  if (!r) fails++; else days.push(lv.days);
}
console.log('dailies failed:', fails, 'deadlines:', days.join(' '));
