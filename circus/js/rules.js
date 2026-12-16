/*
 * Bread & Circuses: game rules and state.
 *
 * Rome, the Circus Maximus. Four racing factions (Reds, Whites, Greens,
 * Blues) run seven laps around the spina. You back one faction and run its
 * stable. You know how good your own horses really are; the bookmakers only
 * learn it race by race. That gap is your edge, and betting on it is the
 * engine of the game. Bread stalls and taverns keep a little money coming in
 * between races. Climb the cursus honorum and, at the top, buy the Empire at
 * auction, as Didius Julianus did in AD 193.
 *
 * Play money only (sesterces). No real money anywhere.
 *
 * No DOM code here, so the same rules run in the browser and in Node for
 * tests and balance sims.
 */
(function (root) {
  'use strict';

  var SAVE_VERSION = 1;
  var OFFLINE_CAP_SECONDS = 8 * 60 * 60;

  var BET_SECONDS = 8;      // betting window before each race
  var RACE_SECONDS = 9;     // seven laps, sped up
  var LAPS = 7;

  var STR_BASE = 1.4;       // strength = STR_BASE ^ level
  var LEARN_RATE = 0.15;    // how fast the bookmakers learn your true form, per race
  var RIVAL_RATE = 0.06;   // how fast rival stables copy your methods, per race
  var START_COINS = 50;
  var DOLE = 10;            // grain dole when you are broke
  var MIN_ODDS = 1.05;

  var FACTIONS = [
    { id: 'red',   name: 'Reds',   latin: 'Russata', color: '#c4473a', dark: '#7d2a22' },
    { id: 'white', name: 'Whites', latin: 'Albata',  color: '#efe8d8', dark: '#9c9382' },
    { id: 'green', name: 'Greens', latin: 'Prasina', color: '#3f8f4e', dark: '#24552d' },
    { id: 'blue',  name: 'Blues',  latin: 'Veneta',  color: '#3b66b5', dark: '#223e70' }
  ];

  // Where each rival stable sits compared with yours, once it has caught up.
  // The first rival in this list is always a little ahead of you.
  var RIVAL_OFFSETS = [1.5, 0.5, -0.5];
  var RIVAL_START = [2, 1, 0];

  // Stable upgrades raise your faction's true level. The bookmakers only find
  // out slowly, so each purchase opens a window of generous odds.
  var STABLE = [
    { id: 'hay',      name: 'Better Hay',            icon: '🌾', levels: 1, cost: 12,    growth: 1.45, text: 'Sweet meadow hay from the Sabine hills.' },
    { id: 'horses',   name: 'Horses from Hispania',  icon: '🐎', levels: 2, cost: 160,   growth: 1.5,  text: 'Fast, sure-footed and very expensive.' },
    { id: 'driver',   name: 'Charioteer Training',   icon: '🏇', levels: 3, cost: 2.4e3, growth: 1.55, text: 'Hugging the turning posts without touching them.' },
    { id: 'chariot',  name: 'Lighter Chariot',       icon: '🛞', levels: 4, cost: 4e4,   growth: 1.6,  text: 'Wicker and ash wood, barely there at all.' },
    { id: 'stallion', name: 'African Stallions',     icon: '🦓', levels: 6, cost: 9e5,   growth: 1.65, text: 'From the great stud farms of Numidia.' },
    { id: 'diocles',  name: 'Lessons from Diocles',  icon: '🏆', levels: 9, cost: 3e7,   growth: 1.7,  text: 'The greatest charioteer of all, retired and bored.' }
  ];

  // One-off helpers.
  var EXTRAS = [
    { id: 'scribe',  name: 'Betting Scribe',   icon: '📜', cost: 250,   text: 'Places a bet for you every race, even while you are away. Bets on your own faction when the odds are good.' },
    { id: 'track',   name: 'Secret Practice Track', icon: '🌙', cost: 1.5e3, max: 4, growth: 6, text: 'Train at night outside the city. The bookmakers learn your form 25% slower.' },
    { id: 'felix',   name: 'Treat Felix to Wine', icon: '🍷', cost: 6e3, text: 'Felix the tout hears twice as much gossip from the stables.' }
  ];

  // Idle income. Owning 25, 50, 100, 200 of one kind doubles it each time.
  var CITY = [
    { id: 'bread',   name: 'Bread Stall',    icon: '🥖', rate: 0.5,   cost: 15,    text: 'Warm loaves for the crowd in the stands.' },
    { id: 'tavern',  name: 'Wine Tavern',    icon: '🍇', rate: 2.5,   cost: 180,   text: 'Thirsty fans, before and after.' },
    { id: 'garum',   name: 'Garum Shop',     icon: '🐟', rate: 22,    cost: 2.5e3, text: 'Fish sauce. Smells awful. Sells wonderfully.' },
    { id: 'insula',  name: 'Insula',         icon: '🏘️', rate: 200,   cost: 4e4,   text: 'Six floors of tenants paying rent.' },
    { id: 'baths',   name: 'Bathhouse',      icon: '♨️', rate: 2e3,   cost: 7e5,   text: 'Hot, warm and cold pools, and endless gossip.' },
    { id: 'ship',    name: 'Grain Ship',     icon: '⛵', rate: 2e4,   cost: 1.2e7, text: 'Wheat from Egypt for the bread of Rome.' },
    { id: 'quarry',  name: 'Marble Quarry',  icon: '🏛️', rate: 2.2e5, cost: 2.4e8, text: 'Every emperor needs a new forum.' }
  ];
  var CITY_GROWTH = 1.15;
  var CITY_STEPS = [25, 50, 100, 200];

  // The cursus honorum. The first two costs are the real Roman census
  // requirements for the equestrian and senatorial orders. The last step is
  // the auction of AD 193: 25,000 sesterces for every guardsman.
  var TITLES = [
    { id: 'pleb',     name: 'Plebeian',    cost: 0,     prize: 1,   margin: 0.15, text: 'A face in the crowd with a few coins.' },
    { id: 'eques',    name: 'Equestrian',  cost: 4e5,   prize: 6,   margin: 0.13, text: 'The census of a knight: 400,000 sesterces. A cushion in the good seats.' },
    { id: 'senator',  name: 'Senator',     cost: 1e6,   prize: 30,  margin: 0.11, text: 'The census of a senator: one million. The bookmakers bow a little.' },
    { id: 'consul',   name: 'Consul',      cost: 2.5e7, prize: 200, margin: 0.09, text: 'You give the signal to start the races. A white cloth, dropped.' },
    { id: 'emperor',  name: 'Emperor',     cost: 2.5e8, prize: 200, margin: 0.09, text: 'The Praetorian Guard is auctioning the Empire: 25,000 sesterces a guardsman.' }
  ];

  // Each new dynasty: the Guard wants 100 times more and everything costs 100
  // times more. Shops and prizes pay 160 times more, and the scribe, the
  // practice track and Felix stay with you, so later dynasties go faster.
  var DYNASTY_COST = 100;
  var DYNASTY_PAY = 100;
  var DYNASTY_BONUS = 1.6;

  var PRIZE_BASE = 12;      // purse when your faction wins, times the title's prize

  var TIP_CHANCE = 0.3;
  var TIP_CHANCE_FELIX = 0.6;

  // ----- small seeded random, kept in the state so saves replay the same -----

  function rand(s) {
    // mulberry32
    var t = (s.seed = (s.seed + 0x6D2B79F5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function byId(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function rivalsOf(patron) {
    var out = [];
    for (var i = 0; i < FACTIONS.length; i++) if (i !== patron) out.push(i);
    return out;
  }

  function newState(patron, seed, dynasty) {
    var s = {
      version: SAVE_VERSION,
      patron: patron === undefined ? 2 : patron,
      seed: (seed === undefined ? (Date.now() & 0x7fffffff) : seed) | 0,
      dynasty: dynasty || 0,
      coins: START_COINS * Math.pow(DYNASTY_COST, dynasty || 0),
      earned: 0,            // lifetime, this dynasty
      fromBets: 0,          // profit from bets (for the tally)
      fromPrizes: 0,
      fromCity: 0,
      title: 0,
      stable: {},
      extras: {},
      city: {},
      rivals: [0, 0, 0, 0], // true levels of every faction except yours
      form: 0,              // what the bookmakers believe your level is
      phase: 'betting',
      phaseLeft: BET_SECONDS,
      raceNo: 1,
      race: null,
      bet: null,            // { faction, amount, streak }
      ride: false,          // let winnings ride on the next race
      auto: { on: true, frac: 0.1 },
      bestStreak: 0,
      wins: 0,              // races your faction won
      history: [],          // last winners
      won: false,
      time: 0
    };
    STABLE.forEach(function (u) { s.stable[u.id] = 0; });
    EXTRAS.forEach(function (u) { s.extras[u.id] = 0; });
    CITY.forEach(function (c) { s.city[c.id] = 0; });
    rivalsOf(s.patron).forEach(function (f, k) { s.rivals[f] = RIVAL_START[k]; });
    setupRace(s);
    return s;
  }

  // ----- levels, chances and odds -----

  function patronLevel(s) {
    var L = 0;
    STABLE.forEach(function (u) { L += u.levels * s.stable[u.id]; });
    return L;
  }

  function levelsWith(s, patronLvl, tipKnown) {
    var lv = s.rivals.slice();
    lv[s.patron] = patronLvl;
    var tip = s.race && s.race.tip;
    if (tip && tipKnown) lv[tip.faction] += tip.delta;
    return lv;
  }

  function chancesFor(levels) {
    var w = levels.map(function (l) { return Math.pow(STR_BASE, l); });
    var sum = w.reduce(function (a, b) { return a + b; }, 0);
    return w.map(function (x) { return x / sum; });
  }

  // The truth, used to draw the winner.
  function trueChances(s) { return chancesFor(levelsWith(s, patronLevel(s), true)); }
  // What the bookmakers believe: your old form, no gossip.
  function publicChances(s) { return chancesFor(levelsWith(s, s.form, false)); }
  // What you know: your own stable, plus gossip once you have heard it.
  function knownChances(s) { return chancesFor(levelsWith(s, patronLevel(s), !!(s.race && s.race.tipHeard))); }

  function margin(s) { return TITLES[s.title].margin; }

  function odds(s) {
    var m = margin(s);
    return publicChances(s).map(function (q) {
      return Math.max(MIN_ODDS, Math.floor((1 - m) / q * 20) / 20);
    });
  }

  // Expected return per sesterce, from what you know.
  function valueOf(s, f) { return knownChances(s)[f] * odds(s)[f]; }

  function learnRate(s) { return LEARN_RATE * Math.pow(0.75, s.extras.track); }

  function payMult(s) { return Math.pow(DYNASTY_PAY * DYNASTY_BONUS, s.dynasty); }

  function prize(s) {
    return PRIZE_BASE * TITLES[s.title].prize * payMult(s);
  }

  // ----- costs -----

  function stableCost(s, id) {
    var u = byId(STABLE, id);
    return u.cost * Math.pow(u.growth, s.stable[id]) * Math.pow(DYNASTY_COST, s.dynasty);
  }
  function extraCost(s, id) {
    var u = byId(EXTRAS, id);
    return u.cost * Math.pow(u.growth || 1, s.extras[id]);
  }
  function extraMaxed(s, id) {
    var u = byId(EXTRAS, id);
    return s.extras[id] >= (u.max || 1);
  }
  function cityCost(s, id) {
    var c = byId(CITY, id);
    return c.cost * Math.pow(CITY_GROWTH, s.city[id]) * payMult(s);
  }
  function titleCost(s, i) {
    return TITLES[i].cost * Math.pow(DYNASTY_COST, s.dynasty);
  }

  function cityMult(n) {
    var m = 1;
    CITY_STEPS.forEach(function (k) { if (n >= k) m *= 2; });
    return m;
  }
  function cityRateOf(s, id) {
    var c = byId(CITY, id);
    return c.rate * s.city[id] * cityMult(s.city[id]) * payMult(s);
  }
  function incomePerSecond(s) {
    var t = 0;
    CITY.forEach(function (c) { t += cityRateOf(s, c.id); });
    return t;
  }

  // ----- buying -----

  function spend(s, cost) {
    if (s.coins < cost) return false;
    s.coins -= cost;
    return true;
  }
  function buyStable(s, id) {
    if (!spend(s, stableCost(s, id))) return false;
    s.stable[id]++;
    return true;
  }
  function buyExtra(s, id) {
    if (extraMaxed(s, id)) return false;
    if (!spend(s, extraCost(s, id))) return false;
    s.extras[id]++;
    return true;
  }
  function buyCity(s, id) {
    if (!spend(s, cityCost(s, id))) return false;
    s.city[id]++;
    return true;
  }
  function buyTitle(s) {
    var next = s.title + 1;
    if (next >= TITLES.length) return false;
    if (!spend(s, titleCost(s, next))) return false;
    s.title = next;
    if (next === TITLES.length - 1) s.won = true;
    return true;
  }

  // A new dynasty: start over as a plebeian, with everything paying more.
  function newDynasty(s) {
    if (!s.won) return null;
    var n = newState(s.patron, s.seed, s.dynasty + 1);
    n.bestStreak = s.bestStreak;
    n.extras = JSON.parse(JSON.stringify(s.extras)); // the scribe, the track and Felix come along
    n.ride = s.ride;
    n.auto = { on: s.auto.on, frac: s.auto.frac };
    return n;
  }

  // ----- betting -----

  function canBet(s) { return s.phase === 'betting'; }

  // Put `amount` on faction f. Replaces any earlier bet this race (its stake
  // goes back to your purse first). A riding streak keeps its stake.
  function placeBet(s, f, amount) {
    if (!canBet(s)) return false;
    if (f < 0 || f >= FACTIONS.length) return false;
    if (s.bet && s.bet.streak > 0 && amount === undefined) {
      s.bet.faction = f;
      return true;
    }
    var back = s.bet ? s.bet.amount : 0;
    amount = Math.floor(amount);
    if (!(amount >= 1) || amount > s.coins + back) return false;
    s.coins += back - amount;
    s.bet = { faction: f, amount: amount, streak: 0 };
    return true;
  }

  // Take the stake back (or bank a riding streak).
  function cancelBet(s) {
    if (!s.bet || !canBet(s)) return false;
    s.coins += s.bet.amount;
    s.bet = null;
    return true;
  }

  // ----- the race cycle -----

  function setupRace(s) {
    var tip = null;
    var chance = s.extras.felix ? TIP_CHANCE_FELIX : TIP_CHANCE;
    if (rand(s) < chance) {
      var rivals = rivalsOf(s.patron);
      var f = rivals[Math.floor(rand(s) * rivals.length)];
      var lame = rand(s) < 0.6;
      tip = { faction: f, delta: lame ? -4 : 3, kind: lame ? 'lame' : 'secret', line: Math.floor(rand(s) * 4) };
    }
    s.race = { no: s.raceNo, tip: tip, tipHeard: false, winner: -1, order: null };
  }

  function hearTip(s) {
    if (!s.race || !s.race.tip || s.race.tipHeard) return false;
    s.race.tipHeard = true;
    return true;
  }

  // The scribe bets for you when the odds on your own faction are good.
  function autoBet(s) {
    if (!s.extras.scribe || !s.auto.on || s.bet) return false;
    if (valueOf(s, s.patron) <= 1) return false;
    var amount = Math.floor(s.coins * s.auto.frac);
    if (amount < 1) return false;
    return placeBet(s, s.patron, amount);
  }

  function startRace(s, events) {
    var p = trueChances(s);
    var r = rand(s), acc = 0, winner = p.length - 1;
    for (var i = 0; i < p.length; i++) { acc += p[i]; if (r < acc) { winner = i; break; } }
    // Places behind the winner, drawn by strength too, for the animation.
    var order = [winner], left = [];
    for (i = 0; i < p.length; i++) if (i !== winner) left.push(i);
    while (left.length) {
      var sum = 0; left.forEach(function (f) { sum += p[f]; });
      var x = rand(s) * sum, k = 0;
      for (; k < left.length - 1; k++) { x -= p[left[k]]; if (x < 0) break; }
      order.push(left.splice(k, 1)[0]);
    }
    s.race.winner = winner;
    s.race.order = order;
    s.race.odds = odds(s);
    s.race.seed = Math.floor(rand(s) * 1e9);
    events.push({ type: 'start', winner: winner, order: order });
  }

  function gain(s, amount, kind) {
    s.coins += amount;
    s.earned += amount;
    if (kind === 'bet') s.fromBets += amount;
    else if (kind === 'prize') s.fromPrizes += amount;
    else if (kind === 'city') s.fromCity += amount;
  }

  function finishRace(s, events) {
    var w = s.race.winner;
    var result = { type: 'finish', winner: w, raceNo: s.raceNo, payout: 0, stake: 0, prize: 0, streak: 0, dole: false };
    if (s.bet) {
      var b = s.bet;
      result.stake = b.amount;
      result.betOn = b.faction;
      s.bet = null;
      if (b.faction === w) {
        var payout = Math.floor(b.amount * s.race.odds[w]);
        result.payout = payout;
        result.streak = b.streak + 1;
        s.bestStreak = Math.max(s.bestStreak, result.streak);
        s.fromBets += payout - b.amount;
        s.earned += payout - b.amount;
        if (s.ride) {
          s.bet = { faction: b.faction, amount: payout, streak: b.streak + 1 };
        } else {
          s.coins += payout;
        }
      } else {
        s.fromBets -= b.amount;
      }
    }
    if (w === s.patron) {
      var pz = prize(s);
      result.prize = pz;
      gain(s, pz, 'prize');
      s.wins++;
    }
    // The bookmakers learn a little more about your stable; rivals train.
    var L = patronLevel(s);
    s.form += (L - s.form) * learnRate(s);
    if (Math.abs(L - s.form) < 0.01) s.form = L;
    rivalsOf(s.patron).forEach(function (f, k) {
      var target = L + RIVAL_OFFSETS[k];
      if (target > s.rivals[f]) s.rivals[f] += (target - s.rivals[f]) * RIVAL_RATE;
    });
    s.history.unshift(w);
    if (s.history.length > 12) s.history.length = 12;
    if (s.coins < 1 && !s.bet && incomePerSecond(s) === 0) {
      s.coins += DOLE;
      result.dole = true;
    }
    s.raceNo++;
    events.push(result);
    setupRace(s);
  }

  // Advance the game clock by dt seconds. Returns the events that happened.
  function tick(s, dt) {
    var events = [];
    var inc = incomePerSecond(s);
    if (inc > 0) gain(s, inc * dt, 'city');
    s.time += dt;
    while (dt > 0) {
      var step = Math.min(dt, s.phaseLeft);
      s.phaseLeft -= step;
      dt -= step;
      if (s.phaseLeft > 1e-9) break;
      if (s.phase === 'betting') {
        autoBet(s);
        startRace(s, events);
        s.phase = 'racing';
        s.phaseLeft = RACE_SECONDS;
      } else {
        finishRace(s, events);
        s.phase = 'betting';
        s.phaseLeft = BET_SECONDS;
      }
    }
    return events;
  }

  // Time away: the stalls keep selling and the scribe keeps betting.
  function catchUp(s, seconds) {
    seconds = Math.max(0, Math.min(seconds, OFFLINE_CAP_SECONDS));
    var before = s.coins, races = 0, wins = 0;
    var t = seconds;
    while (t > 0) {
      var step = Math.min(t, 60);
      tick(s, step).forEach(function (e) {
        if (e.type === 'finish') { races++; if (e.payout > 0) wins++; }
      });
      t -= step;
    }
    return { seconds: seconds, gained: s.coins - before, races: races, betsWon: wins };
  }

  // ----- save / load -----

  function serialize(s) { return JSON.stringify(s); }

  function deserialize(text) {
    var d;
    try { d = JSON.parse(text); } catch (e) { return null; }
    if (!d || d.version !== SAVE_VERSION || typeof d.coins !== 'number' || !isFinite(d.coins)) return null;
    var s = newState(d.patron, d.seed, d.dynasty);
    Object.keys(s).forEach(function (k) {
      if (d[k] === undefined) return;
      if (k === 'stable' || k === 'extras' || k === 'city') {
        Object.keys(s[k]).forEach(function (id) {
          var v = Number(d[k][id]);
          if (isFinite(v) && v >= 0) s[k][id] = Math.floor(v);
        });
      } else {
        s[k] = d[k];
      }
    });
    if (!s.race) setupRace(s);
    return s;
  }

  // ----- number words -----

  var NAMES = ['', 'thousand', 'million', 'billion', 'trillion', 'quadrillion', 'quintillion',
    'sextillion', 'septillion', 'octillion', 'nonillion', 'decillion'];

  function fmt(n) {
    if (!isFinite(n)) return '∞';
    var neg = n < 0; n = Math.abs(n);
    var out;
    if (n < 1e6) out = Math.floor(n).toLocaleString('en-US');
    else {
      var e = Math.floor(Math.log10(n) / 3);
      if (e >= NAMES.length) out = n.toExponential(2);
      else {
        var v = n / Math.pow(1000, e);
        out = (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)) + ' ' + NAMES[e];
      }
    }
    return (neg ? '−' : '') + out;
  }

  var ROMAN = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'],
    [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  function roman(n) {
    if (n < 1 || n > 3999) return String(n);
    var out = '';
    ROMAN.forEach(function (r) { while (n >= r[0]) { out += r[1]; n -= r[0]; } });
    return out;
  }

  var api = {
    SAVE_VERSION: SAVE_VERSION, OFFLINE_CAP_SECONDS: OFFLINE_CAP_SECONDS,
    BET_SECONDS: BET_SECONDS, RACE_SECONDS: RACE_SECONDS, LAPS: LAPS,
    FACTIONS: FACTIONS, STABLE: STABLE, EXTRAS: EXTRAS, CITY: CITY, TITLES: TITLES,
    CITY_STEPS: CITY_STEPS, STR_BASE: STR_BASE, MIN_ODDS: MIN_ODDS, DOLE: DOLE,
    rand: rand, newState: newState, rivalsOf: rivalsOf,
    patronLevel: patronLevel, trueChances: trueChances, publicChances: publicChances,
    knownChances: knownChances, chancesFor: chancesFor, odds: odds, valueOf: valueOf, margin: margin,
    learnRate: learnRate, prize: prize, payMult: payMult,
    stableCost: stableCost, extraCost: extraCost, extraMaxed: extraMaxed, cityCost: cityCost,
    titleCost: titleCost, cityMult: cityMult, cityRateOf: cityRateOf, incomePerSecond: incomePerSecond,
    buyStable: buyStable, buyExtra: buyExtra, buyCity: buyCity, buyTitle: buyTitle, newDynasty: newDynasty,
    canBet: canBet, placeBet: placeBet, cancelBet: cancelBet, hearTip: hearTip, autoBet: autoBet,
    tick: tick, catchUp: catchUp, serialize: serialize, deserialize: deserialize,
    fmt: fmt, roman: roman
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Rules = api;
})(this);
