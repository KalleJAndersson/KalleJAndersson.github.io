/* Smart: what clever players want to know after a round (22 Dec 2026).
 *
 * One call when a round ends:
 *   Smart.result(box, {
 *     level: 7,                 rarity: "Only 4% of players solved this" (needs shared/mailbox.js)
 *     won: true,
 *     perfect: { you: 7, best: 5, unit: 'hops' },   lower is better; higher: true turns it round
 *     fact: true                "Actually…" from FACTS below
 *   });
 * It also shows Leaderboard.compare and opens expert mode.
 *
 *   Smart.expert(button, { min: 10, rule: 'One heart', on: fn(isOn) })   the title's 🎓 button
 *       Without score it opens for the top 10%. With score: fn it opens at `min` of that score,
 *       however good the others are. Level games always use score: see _template/README.md, "Expert mode".
 *   Smart.bet(box)              "I'm sure" switch; .settle(right) after each answer
 *
 * Save: localStorage "smart.<game>" { tried, solved, expert, points, sure, fact }.
 * The rules part has no DOM so Node can test it. */
(function (root) {
  'use strict';
  var PERCENT_FROM = 10; // players who tried a level before a percentage says anything

  // How rare a solve is. n: { tried, solved } for everyone, this player included.
  function rarity(n, won) {
    var tried = n.tried, solved = Math.min(n.solved, n.tried);
    if (!(tried > 0)) return '';
    if (tried === 1) return won ? '🏅 You are the first to solve this one' : '';
    if (won && solved === 1) return '🏅 First solve! ' + (tried - 1) + (tried === 2 ? ' other player has' : ' others have') + ' tried';
    if (tried < PERCENT_FROM) return '🔎 ' + solved + ' of ' + tried + ' players have solved this';
    var p = Math.round(100 * solved / tried);
    if (solved && p < 1) return '🏅 Fewer than 1% of players have solved this';
    return (p < 25 ? '🏅 Only ' : '🔎 ') + p + '% of players have solved this';
  }
  function perfect(p) {
    var gap = p.higher ? p.best - p.you : p.you - p.best;
    if (!(p.best >= 0) || !(p.you >= 0)) return '';
    var n = function (v) { return v.toLocaleString('en') + ' ' + (v === 1 && p.one ? p.one : p.unit); };
    return gap <= 0 ? '💎 Perfect: ' + n(p.you) + '. Nobody can do better' + (p.note ? ' ' + p.note : '')
      : '🎯 You: ' + n(p.you) + '. Best possible: ' + p.best.toLocaleString('en') + (p.note ? ' ' + p.note : '');
  }
  // One answer: sure and right pays double, sure and wrong costs, unsure is safe.
  function payout(sure, right) { return right ? (sure ? 2 : 1) : (sure ? -2 : 0); }
  function settle(st, sure, right) {
    var pay = payout(sure, right);
    st.points = Math.max(0, (st.points || 0) + pay);
    st.sure = st.sure || [0, 0]; // [right, all] when sure
    if (sure) { st.sure[1]++; if (right) st.sure[0]++; }
    return pay;
  }

  var FACTS = {
    oddmachine: [
      'In a famous test from 1960, people were shown 2, 4, 6 and had to find the rule. Most only tried numbers that fitted their own guess. The rule was just “going up”.',
      'Looking only for proof that you are right has a name: confirmation bias. Trying to prove yourself wrong is often quicker.',
      'In 1843 Ada Lovelace published step-by-step instructions for a computing machine that was never finished.',
      'A machine that always gives the same answer to the same question is what mathematicians call a function.',
      'The word “algorithm” comes from al-Khwarizmi, a scholar in Baghdad 1,200 years ago.',
      'Julius Caesar is said to have written secret letters by moving every letter three steps in the alphabet.'
    ],
    marketscales: [
      'With weights of 1, 3, 9 and 27 kilos you can weigh every whole kilo from 1 to 40, if you may use both pans.',
      'Nine coins look the same but one is lighter. Two weighings are enough to find it.',
      'Twelve coins, one is fake, and you don’t know if it is heavier or lighter. Three weighings are enough.',
      'The equals sign is from 1557. Robert Recorde chose two parallel lines because no two things could be more equal.',
      '“Algebra” comes from the Arabic al-jabr, which means putting broken parts back together.',
      'To a botanist, bananas and watermelons are berries. Strawberries are not.'
    ],
    steppingstones: [
      'Add the odd numbers from 1 and you always land on a square: 1 + 3 = 4, 1 + 3 + 5 = 9, 1 + 3 + 5 + 7 = 16.',
      'The story goes that Gauss, as a schoolboy, added 1 to 100 in moments: 50 pairs that each make 101, so 5,050.',
      'If you could fold a sheet of paper 42 times, it would reach past the Moon.',
      'A number can be divided by 3 only if its digits add up to something that can be divided by 3.',
      'With 23 people in a room, the chance that two share a birthday is just over half.',
      'Think of a number, double it, add 10, halve it, take away your number. You always get 5.'
    ],
    nightbus: [
      'You remember the first and the last things in a row best. The middle is where they slip away.',
      'In 1956 a psychologist wrote that we can hold about seven things in mind. Later studies say it is closer to four.',
      'London taxi drivers were found to have a larger rear hippocampus, a part of the brain used for finding the way.',
      'A young chimpanzee called Ayumu beat university students at remembering where numbers had flashed on a screen.',
      'Speakers in ancient Rome learned speeches by placing each part in a room of a house they imagined walking through.',
      'Sleeping after you have learned something helps you to remember it.'
    ],
    loshu: [
      'There is only one 3 × 3 magic square with the numbers 1 to 9. All the others are the same one turned or mirrored.',
      'With the numbers 1 to 16 there are exactly 880 magic squares, not counting turned and mirrored ones.',
      'For 5 × 5 the count is 275,305,224. A computer counted them in 1973.',
      'Albrecht Dürer hid the year 1514 in the bottom row of the magic square in his picture Melencolia I.',
      'A 2 × 2 magic square with four different numbers is impossible.',
      'In every 3 × 3 magic square the middle number is exactly a third of the sum.'
    ]
  };

  var rules = { rarity: rarity, perfect: perfect, payout: payout, settle: settle, FACTS: FACTS, PERCENT_FROM: PERCENT_FROM };
  if (typeof module !== 'undefined' && module.exports) { module.exports = rules; return; }

  // ---------- browser ----------
  var doc = root.document;
  var GAME = (/\/([^\/]+)\/(index\.html)?$/.exec(root.location.pathname) || [])[1] || 'game';
  var KEY = 'smart.' + GAME, st = null, gate = null;
  try { st = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* fresh */ }
  if (!st || typeof st !== 'object') st = {};
  st.tried = st.tried || {}; st.solved = st.solved || {};
  function store() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* private mode */ } }
  function el(tag, cls, text) { var e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  var css = el('style');
  css.textContent = '.sm{width:100%;max-width:340px;margin:0 auto;font:14px/1.35 system-ui,-apple-system,Segoe UI,sans-serif;text-align:center}' +
    '.sm>p{margin:6px 0 0!important;font-size:14px!important}.sm>p:empty{display:none}' +
    '.sm .sm-fact{padding:8px 10px;border-radius:12px;background:rgba(127,127,127,.16);text-align:left}' +
    '.sm .sm-open{padding:8px 10px;border-radius:12px;background:#4b2e83;color:#fff;font-weight:700}' +
    '.sm-expert{margin:6px 0;min-height:44px;padding:8px 16px;border:2px solid currentColor;border-radius:999px;background:none;color:inherit;font:700 15px/1.2 system-ui,sans-serif;cursor:pointer;flex:none}' +
    '.sm-expert.on{background:#4b2e83;border-color:#4b2e83;color:#fff}.sm-expert.locked{opacity:.75;border-style:dashed}' +
    '.sm-rule{margin:0!important;font:600 14px/1.3 system-ui,sans-serif!important;text-align:center}.sm-rule:empty{display:none}' +
    '.sm-bet{display:flex;justify-content:center;align-items:center;gap:10px;min-height:44px;font:700 15px/1.2 system-ui,sans-serif}' +
    '.sm-bet button{min-height:44px;padding:6px 16px;border:2px solid currentColor;border-radius:999px;background:none;color:inherit;font:inherit;cursor:pointer}' +
    '.sm-bet button[aria-pressed=true]{background:#4b2e83;border-color:#4b2e83;color:#fff}';
  doc.head.appendChild(css);

  // Sends the first try and the first solve, and shows how many others did it.
  function level(line, id, won) {
    var M = root.Mailbox;
    if (!M || !M.solve) return;
    var newTry = !st.tried[id], newSolve = won && !st.solved[id];
    M.solve(GAME, id, newTry, newSolve).then(function (n) {
      st.tried[id] = 1; if (won) st.solved[id] = 1;
      store();
      // The answer can be a moment old, so count this player in.
      line.textContent = rarity({ tried: Math.max(n.tried, 1), solved: Math.max(n.solved, won ? 1 : 0) }, won);
    }, function () { /* offline: the try is sent with the next one */ });
  }

  var bets = null; // points won this round
  function result(box, o) {
    if (!box) return;
    box.textContent = '';
    var sm = el('div', 'sm'), line = function (cls, text) { var p = el('p', cls, text); sm.appendChild(p); return p; };
    box.appendChild(sm);
    if (o.won && o.perfect) line('', perfect(o.perfect));
    if (bets && bets.n) {
      var s = st.sure || [0, 0];
      line('', '💡 ' + (bets.pay < 0 ? '−' + -bets.pay : bets.pay ? '+' + bets.pay : 'No') + ' insight, ' + st.points + ' in all' +
        (s[1] ? '. Right ' + s[0] + ' of ' + s[1] + (s[1] === 1 ? ' time' : ' times') + ' you were sure' : ''));
    }
    bets = null;
    if (o.level != null) level(line(''), o.level, !!o.won);
    var opened = line('sm-open');
    if (gate && gate.score && check()) opened.textContent = '🎓 ' + gate.min + ' ' + gate.unit + '! Expert mode is open' + (gate.extra ? ', with ' + gate.extra + ' extra levels!' : '!');
    var cmp = el('div'); sm.appendChild(cmp);
    if (root.Leaderboard && root.Leaderboard.compare) root.Leaderboard.compare(cmp, 'best', function (s) {
      if (check(s)) opened.textContent = '🎓 You are in the top 10%. Expert mode is open!';
    });
    var facts = o.won && o.fact && FACTS[GAME];
    if (facts) {
      st.fact = ((st.fact == null ? -1 : st.fact) + 1) % facts.length;
      store();
      line('sm-fact', '🤓 Actually… ' + facts[st.fact]);
    }
  }
  // Same thing for pop-ups built from an HTML string.
  var slots = 0;
  function resultHtml(o) {
    var id = 'sm-slot-' + (++slots), tries = 0;
    (function look() {
      var e = doc.getElementById(id);
      if (e) result(e, o); else if (tries++ < 60) setTimeout(look, 100);
    })();
    return '<div id="' + id + '"></div>';
  }

  // ---------- expert mode ----------
  // Opens for good the first time the player is in the top 10% with at least gate.min points.
  // Returns true when it opened just now.
  // With gate.score the player's own score decides, however good the others are.
  function check(s) {
    if (gate && gate.score) {
      var fresh = isOpen() && st.byScore !== gate.min; // a new limit is announced again
      if (fresh) { st.expert = true; st.byScore = gate.min; store(); }
      draw(s);
      return fresh;
    }
    if (!gate || st.expert || !s) { draw(s); return false; }
    if (!(s.score >= gate.min && root.Leaderboard.rules.topTenth(s))) { draw(s); return false; }
    st.expert = true; store(); draw(s);
    return true;
  }
  function isOpen() { return gate && gate.score ? gate.score() >= gate.min : !!st.expert; }
  var on = false, lastPlace = null;
  function draw(s) {
    if (!gate) return;
    if (s) lastPlace = s;
    var b = gate.button;
    b.className = 'sm-expert' + (isOpen() ? on ? ' on' : '' : ' locked');
    b.textContent = !isOpen() ? '🔒 Expert mode' + (gate.score ? ' · ' + gate.score() + ' of ' + gate.min + ' ⭐' : '') : gate.label ? gate.label : on ? '🎓 Expert mode is on' : '🎓 Expert mode';
    if (!gate.label) b.setAttribute('aria-pressed', on);
    // What makes it harder, under the button.
    if (b.parentNode && gate.rule) {
      if (gate.note.parentNode !== b.parentNode) b.parentNode.insertBefore(gate.note, b.nextSibling);
      gate.note.textContent = isOpen() && (on || gate.label) ? gate.rule : '';
    }
  }
  function why() {
    var need = gate.min + ' ' + gate.unit;
    if (gate.score) return (gate.min - gate.score()) + ' more ' + gate.unit + ' to go' + (gate.extra ? ' (+' + gate.extra + ' extra levels)' : '');
    if (!lastPlace) return 'Opens when you are in the top 10%';
    if (!lastPlace.n || lastPlace.score < gate.min) return 'Opens for the top 10% with at least ' + need;
    return 'For the top 10%. You are number ' + lastPlace.place + ' of ' + (lastPlace.n + 1) + ', you need number ' + Math.max(1, Math.floor((lastPlace.n + 1) / 10));
  }
  // o: { min, unit, rule (one line), label (a fixed text: the button acts instead of switching), on: fn(isOn) }
  function expert(button, o) {
    if (root.BattleMode && root.BattleMode.on) { button.hidden = true; button.style.display = 'none'; return; } // the same rules for both squads
    gate = { button: button, min: o.min, unit: o.unit || 'stars', label: o.label, rule: o.rule, score: o.score, extra: o.extra, on: o.on, note: el('div', 'sm-rule') };
    gate.note.setAttribute('data-qs-keep', ''); // js/quickstart.js must not fold it away
    button.addEventListener('click', function () {
      if (!isOpen()) { button.textContent = '🔒 ' + why(); setTimeout(function () { draw(); }, 4000); return; }
      if (!o.label) on = !on;
      draw(); o.on(on);
    });
    draw();
    if (gate.score) { check(); return; }
    // The other shared scripts load after the games: ask for the place once they are there.
    root.addEventListener('load', function () {
      if (!st.expert && root.Leaderboard && root.Leaderboard.place) root.Leaderboard.place('best').then(check);
    });
  }

  // ---------- "How sure are you?" ----------
  function bet(box) {
    var sure = false, row = el('div', 'sm-bet'), b = el('button', '', '😎 I’m sure (×2)'), sum = el('span');
    b.type = 'button';
    b.title = 'Right: 2 insight instead of 1. Wrong: you lose 2.';
    function paint() { b.setAttribute('aria-pressed', sure); sum.textContent = '💡 ' + (st.points || 0); }
    b.addEventListener('click', function () { sure = !sure; paint(); });
    row.appendChild(sum); row.appendChild(b); box.appendChild(row);
    paint();
    return {
      start: function () { bets = { n: 0, pay: 0 }; sure = false; paint(); },
      settle: function (right) {
        var before = st.points || 0, was = sure;
        settle(st, sure, right);
        bets = bets || { n: 0, pay: 0 };
        bets.n++; bets.pay += st.points - before;
        sure = false; store(); paint();
        return { sure: was, pay: st.points - before };
      }
    };
  }

  root.Smart = { result: result, resultHtml: resultHtml, expert: expert, bet: bet, isExpert: function () { return !!st.expert && on; }, rules: rules };
})(this);
