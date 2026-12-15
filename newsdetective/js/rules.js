/* Headline Detective rules: leads, checks, accusations, scoring, ranks. No DOM. */
(function (root) {
  'use strict';
  var D = (typeof module !== 'undefined' && module.exports) ? require('./cases.js') : root.ND_DATA;

  var CHECK_IDS = ['source', 'author', 'photo', 'coverage', 'quote'];
  var PTS = { correct: 100, goodReason: 30, badReason: 20, leftLead: 15 };

  function editionOf(caseIdx) {
    for (var i = 0; i < D.EDITIONS.length; i++) if (D.EDITIONS[i].cases.indexOf(caseIdx) >= 0) return i;
    return -1;
  }

  function findStory(c, id) {
    for (var i = 0; i < c.stories.length; i++) if (c.stories[i].id === id) return c.stories[i];
    return null;
  }

  // [text, isRedFlag] for one check on one story
  function clue(story, check) {
    if (check === 'source') return D.OUTLETS[story.outlet].check;
    if (check === 'author') return D.AUTHORS[story.author].check;
    if (check === 'photo') return story.photo_;
    if (check === 'coverage') return story.coverage;
    if (check === 'quote') return story.quote;
    if (check === 'tone') return [story.tone ? 'Manipulative wording' : 'Plain wording', !!story.tone];
    return null;
  }

  function newCase(caseIdx) {
    var c = D.CASES[caseIdx];
    return { caseIdx: caseIdx, leads: c.leads, ran: {}, done: false, hints: D.EDITIONS[editionOf(caseIdx)].hints };
  }

  function hasRun(st, storyId, check) { return !!(st.ran[storyId] && st.ran[storyId][check]); }

  // spend a lead on a check. Returns the clue, or null if no leads left. Re-reading a run check is free.
  function runCheck(st, storyId, check) {
    var story = findStory(D.CASES[st.caseIdx], storyId);
    if (!story || CHECK_IDS.indexOf(check) < 0 || st.done) return null;
    if (!hasRun(st, storyId, check)) {
      if (st.leads <= 0) return null;
      st.leads--;
      (st.ran[storyId] = st.ran[storyId] || {})[check] = true;
    }
    return clue(story, check);
  }

  // reasons the player may cite against a story: checks they ran on it, plus wording (always visible)
  function availableReasons(st, storyId) {
    var out = [];
    CHECK_IDS.forEach(function (k) { if (hasRun(st, storyId, k)) out.push(k); });
    out.push('tone');
    return out;
  }

  function accuse(st, storyId, reasons) {
    var c = D.CASES[st.caseIdx], story = findStory(c, storyId);
    var fake = c.stories.filter(function (s) { return s.fake; })[0];
    var allowed = availableReasons(st, storyId);
    reasons = (reasons || []).filter(function (r, i, a) { return allowed.indexOf(r) >= 0 && a.indexOf(r) === i; });
    var res = { correct: story === fake, fakeId: fake.id, good: [], bad: [], points: 0, stars: 0, leadsLeft: st.leads };
    st.done = true;
    if (!res.correct) return res;
    reasons.forEach(function (r) { (clue(story, r)[1] ? res.good : res.bad).push(r); });
    res.points = PTS.correct + PTS.goodReason * res.good.length - PTS.badReason * res.bad.length + PTS.leftLead * st.leads;
    res.points = Math.max(PTS.correct / 2, res.points);
    res.stars = (res.good.length >= 2 && res.bad.length === 0) ? 3 : res.good.length >= 1 ? 2 : 1;
    return res;
  }

  // best possible result for a case (used by tests and to show "max")
  function maxPoints(caseIdx) {
    var c = D.CASES[caseIdx], fake = c.stories.filter(function (s) { return s.fake; })[0];
    var flagged = CHECK_IDS.filter(function (k) { return clue(fake, k)[1]; });
    // spend leads only on red-flag checks of the fake, as many as pay off (a good reason is worth more than a kept lead)
    var spend = Math.min(flagged.length, c.leads);
    var good = spend + (fake.tone ? 1 : 0);
    return PTS.correct + PTS.goodReason * good + PTS.leftLead * (c.leads - spend);
  }

  // ---------- progress ----------
  function emptySave() { return { best: {}, muted: false, seenTips: {} }; }
  function record(save, caseIdx, res) {
    var prev = save.best[caseIdx];
    if (!prev || res.stars > prev.stars || (res.stars === prev.stars && res.points > prev.points)) {
      save.best[caseIdx] = { stars: res.stars, points: res.points };
    }
  }
  function isUnlocked(save, caseIdx) { return caseIdx === 0 || !!save.best[caseIdx - 1]; }
  function totals(save) {
    var stars = 0, points = 0;
    Object.keys(save.best).forEach(function (k) { stars += save.best[k].stars; points += save.best[k].points; });
    return { stars: stars, points: points, maxStars: D.CASES.length * 3 };
  }
  var RANKS = [[0, 'Newsroom Intern'], [6, 'Cub Reporter'], [12, 'Fact Checker'], [18, 'Senior Sleuth'], [24, 'Chief Investigator'], [30, 'Legendary Truth Hound']];
  function rank(stars) { var r = RANKS[0][1]; RANKS.forEach(function (x) { if (stars >= x[0]) r = x[1]; }); return r; }

  var api = {
    D: D, CHECK_IDS: CHECK_IDS, PTS: PTS, editionOf: editionOf, findStory: findStory, clue: clue,
    newCase: newCase, hasRun: hasRun, runCheck: runCheck, availableReasons: availableReasons, accuse: accuse,
    maxPoints: maxPoints, emptySave: emptySave, record: record, isUnlocked: isUnlocked, totals: totals, rank: rank, RANKS: RANKS
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ND = api;
})(this);
