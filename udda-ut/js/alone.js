/* Odd Duck Out: spela själv. 15 ledtrådar, en sak är rätt varje gång. Rätt och snabbt ger poäng
 * (samma som Ledtråden i partyt), och summan är poängen på topplistan. Reglerna finns i party-rules.js. */
(function (root) {
  'use strict';
  var UP = root.UP, U = root.PartyUI, $ = U.$, esc = U.esc, SETS = root.UU_SETS;
  var KEY = 'udda-ut.v1';
  var box = null, plan = [], at = 0, score = 0, right = 0, startAt = 0, clock = null, open = false;

  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function store(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* privat läge */ } }
  function items() { var r = plan[at], set = SETS[r.set]; return r.order.map(function (i) { return set.items[i]; }); }
  function secs() { return (Date.now() - startAt) / 1000; }

  function begin() {
    plan = UP.soloPlan(SETS, (Math.random() * 1e9) | 0);
    at = 0; score = 0; right = 0;
    ask();
  }
  function head(extra) {
    return '<div class="phead"><b>' + (at + 1) + ' / ' + plan.length + '</b><span class="pts">' + score + ' pts</span>' + extra + '</div>';
  }
  function draw(tiles, foot, extra) {
    box.className = 'party phone alone m-clue';
    box.innerHTML = head(extra) + '<div class="theme">' + esc(SETS[plan[at].set].theme) + '</div>' +
      '<div class="clue">🔍 “' + esc(items()[plan[at].clue].why) + '”</div>' +
      '<div class="ptiles vote">' + tiles + '</div><div class="alone-foot">' + foot + '</div>';
  }
  function ask() {
    draw(items().map(function (it, i) { return U.tile(it, i, { button: true }); }).join(''), '', '<span id="a-clock" class="clock"></span>');
    window.scrollTo(0, 0);
    startAt = Date.now(); open = true;
    clearInterval(clock); clock = setInterval(tick, 100); tick();
  }
  function tick() {
    var left = plan[at].limit - secs(), c = $('a-clock');
    if (c) { c.textContent = '⏱ ' + Math.max(0, Math.ceil(left)); c.classList.toggle('hurry', left <= 3); }
    if (left <= 0) answer(null);
  }
  function answer(slot) {
    if (!open) return;
    open = false; clearInterval(clock);
    var r = plan[at], hit = slot === r.clue, pts = hit ? UP.speedPoints(secs(), r.limit) : 0;
    score += pts; if (hit) right++;
    U.sound[hit ? 'good' : 'bad']();
    if (navigator.vibrate) navigator.vibrate(hit ? 30 : [40, 40, 40]);
    draw(items().map(function (it, i) { return U.tile(it, i, { cls: i === r.clue ? 'out' : i === slot ? 'miss' : 'dim' }); }).join(''),
      '<button class="pstart" id="a-next">' + (at + 1 < plan.length ? 'Next ▶' : '🏆 See the result') + '</button>',
      '<span class="' + (hit ? 'gain' : 'lost') + '">' + (hit ? '+' + pts : slot == null ? '⏰ +0' : '✗ +0') + '</span>');
  }
  function end() {
    var s = load(), old = s.best || 0;
    if (root.Leaderboard && root.Leaderboard.season) root.Leaderboard.season({ score: score });
    s.best = Math.max(old, score); s.runs = (s.runs || 0) + 1;
    store(s);
    box.className = 'party phone alone alone-end';
    box.innerHTML = '<div class="pmsg"><div class="big-ic">🦆</div><h2>' + right + ' of ' + plan.length + ' right</h2>' +
      '<div class="gain big">' + score + '</div><p>' + (score > old ? '⭐ New record!' : 'Your record: ' + s.best) + '</p>' +
      '<div id="a-compare"></div><button class="pstart" id="a-again">Play again</button><a class="back" href="./">← Menu</a></div>';
    U.sound.fanfare();
    if (root.Leaderboard) { root.Leaderboard.poll(); root.Leaderboard.compare($('a-compare'), 'best'); }
    if (root.Mailbox) root.Mailbox.finished();
  }

  function start() {
    // För lagstriderna (shared/battle.js): poängen just nu
    root.RoundNow = function () { return at < plan.length ? score : null; };
    box = $('party');
    box.classList.remove('hidden');
    document.body.classList.add('party-on');
    box.onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.slot != null) answer(+b.dataset.slot);
      else if (b.id === 'a-next') { at++; if (at < plan.length) ask(); else end(); }
      else if (b.id === 'a-again') begin();
    };
    // Tangentbord: 1 till 4 svarar, Enter går vidare.
    document.addEventListener('keydown', function (e) {
      if (open && e.key >= '1' && e.key <= '4') answer(+e.key - 1);
    });
    begin();
    window.__alone = { round: function () { return plan[at]; }, score: function () { return score; } };
  }

  root.Alone = { start: start };
})(typeof self !== 'undefined' ? self : this);
