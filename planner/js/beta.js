// Beta test page for signed-in members: which 10 games go to a Google Play closed
// test, the day 1 / day 7 / day 14 questionnaire, and what input matters most.
// The plan (data/beta.json) and the game list live in the private repository, so
// they are only fetched with the member's own token.
(function () {
  'use strict';

  var GH = window.PlannerGitHub;
  var DEFAULTS = { owner: 'Peasant-s-Bargain', repo: 'vp', path: 'data/planner.json', branch: '' };
  var TABS = ['overview', 'games', 'questions', 'valuable', 'run'];
  var THUMBS = 'https://kallejandersson.github.io/planner/thumbs/';
  var TYPES = { choice: 'Pick one', multi: 'Pick any', scale: 'Scale', text: 'Free text', 'yesno+text': 'Yes/no + text', game: 'Pick a game' };
  var STAGE_ICONS = ['👋', '📅', '🏁'];

  function $(id) { return document.getElementById(id); }

  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (attrs[k] == null) return;
      if (k === 'text') n.textContent = attrs[k];
      else if (k === 'class') n.className = attrs[k];
      else n.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) {
      if (c == null) return;
      n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return n;
  }

  function list(items, cls, tag) {
    return el(tag || 'ul', { class: cls || null }, (items || []).map(function (x) { return el('li', { text: x }); }));
  }

  function safeUrl(u) { return /^https?:\/\//i.test(u || '') ? u : null; }

  function thumbFor(g) {
    if (safeUrl(g.thumbnail)) return g.thumbnail;
    var m = /^https:\/\/kallejandersson\.github\.io\/([A-Za-z0-9_-]+)\/?/i.exec(g.url || '');
    return m ? THUMBS + m[1] + '.jpg' : null;
  }

  function gameChip(g) {
    var url = safeUrl(g.url);
    return el(url ? 'a' : 'span', { class: 'gchip', href: url, target: url ? '_blank' : null, rel: url ? 'noopener' : null, text: g.title });
  }

  function loadConfig() {
    var cfg = {};
    try { cfg = JSON.parse(localStorage.getItem('planner.config') || '{}'); } catch (e) { cfg = {}; }
    if (/^kallejandersson$/i.test(cfg.owner || '') && (cfg.repo || DEFAULTS.repo) === 'vp') cfg.owner = DEFAULTS.owner;
    return {
      owner: cfg.owner || DEFAULTS.owner,
      repo: cfg.repo || DEFAULTS.repo,
      path: cfg.path || DEFAULTS.path,
      branch: cfg.branch || DEFAULTS.branch
    };
  }

  function gate(title, text, showLink) {
    $('gate-title').textContent = title;
    $('gate-text').textContent = text;
    $('gate-link').hidden = !showLink;
  }

  function summary(id, points) {
    var box = $(id);
    box.appendChild(el('b', { text: 'In short' }));
    box.appendChild(list(points));
  }

  function showTab(name) {
    if (TABS.indexOf(name) === -1) name = 'overview';
    TABS.forEach(function (t) {
      $('pane-' + t).hidden = t !== name;
      document.querySelector('[data-tab="' + t + '"]').setAttribute('aria-selected', t === name ? 'true' : 'false');
    });
    window.scrollTo(0, 0);
  }

  // ---- Overview -------------------------------------------------------------

  function renderOverview(b) {
    $('intro').textContent = b.intro || '';
    summary('sum-overview', (b.summary || {}).overview);
    (b.stages || []).forEach(function (s, i) {
      $('timeline').appendChild(el('a', { class: 'card tl-step', href: '#questions' }, [
        el('span', { class: 'big', text: STAGE_ICONS[i] || '📝' }),
        el('b', { text: s.title }),
        el('span', { class: 'small muted', text: s.questions.length + ' questions · about ' + s.minutes + ' min' })
      ]));
    });
    (b.playRules || []).forEach(function (r) {
      var url = safeUrl(r.url);
      $('play-rules').appendChild(el('div', { class: 'card mech-card' }, [
        el('h4', { text: r.title }),
        el('p', { class: 'small', text: r.text }),
        url ? el('p', { class: 'small' }, [el('a', { href: url, target: '_blank', rel: 'noopener', text: 'Google Play Console Help' })]) : null
      ]));
    });
    if (b.updated) $('updated').textContent = 'Last updated ' + b.updated + '.';
  }

  // ---- Games ----------------------------------------------------------------

  function renderGames(b, byId) {
    summary('sum-games', (b.summary || {}).games);
    (b.games || []).forEach(function (bg, i) {
      var g = byId[bg.id];
      if (!g) return;
      var src = thumbFor(g);
      var url = safeUrl(g.url);
      var img = src ? el('img', { src: src, alt: '', loading: 'lazy' }) : null;
      if (img) img.addEventListener('error', function () { img.remove(); });
      $('game-list').appendChild(el('div', { class: 'card beta-game' }, [
        img && url ? el('a', { href: url, target: '_blank', rel: 'noopener' }, [img]) : img,
        el('div', { class: 'body' }, [
          el('h4', null, [el('span', { class: 'num', text: String(i + 1) }), gameChip(g)]),
          el('div', { class: 'tags' }, (g.categories || []).map(function (c) { return el('span', { class: 'mchip', text: c }); })),
          el('p', { class: 'small', text: bg.why }),
          el('div', { class: 'small' }, [el('b', { text: 'Extra questions for this game' })]),
          list(bg.ask, 'ask')
        ])
      ]));
    });
    (b.later || []).forEach(function (l) {
      var g = byId[l.id];
      if (!g) return;
      $('later-list').appendChild(el('li', null, [gameChip(g), ' ', l.why]));
    });
  }

  // ---- Questions ------------------------------------------------------------

  function optionsFor(q, b, byId) {
    if (q.type === 'game') return (b.games || []).map(function (bg) { return byId[bg.id] ? byId[bg.id].title : bg.id; });
    if (q.type === 'yesno+text') return ['Yes', 'No'];
    return q.options || [];
  }

  // Plain text for pasting into Google Forms or an email.
  function stageText(s, b, byId) {
    var lines = [s.title, s.when, ''];
    s.questions.forEach(function (q, i) {
      lines.push((i + 1) + '. ' + q.text + '  [' + (TYPES[q.type] || q.type) + ']');
      var opts = optionsFor(q, b, byId);
      if (opts.length) lines.push('   ' + opts.join(' / '));
      if (q.type === 'yesno+text') lines.push('   If yes: tell us more (a screenshot helps).');
    });
    lines.push('', 'Per game (ask only about games the tester played):');
    (b.games || []).forEach(function (bg) {
      lines.push('- ' + (byId[bg.id] ? byId[bg.id].title : bg.id) + ': ' + bg.ask.join(' '));
    });
    return lines.join('\n');
  }

  function copy(text, note) {
    var done = function () { note.textContent = 'Copied ✓'; setTimeout(function () { note.textContent = ''; }, 2500); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
    } else { fallbackCopy(text); done(); }
  }

  function fallbackCopy(text) {
    var t = el('textarea'); t.value = text; document.body.appendChild(t); t.select();
    try { document.execCommand('copy'); } catch (e) { /* ignore */ }
    t.remove();
  }

  function renderQuestions(b, byId) {
    summary('sum-questions', (b.summary || {}).questions);
    (b.stages || []).forEach(function (s, i) {
      var note = el('span', { class: 'copied', 'aria-live': 'polite' });
      var btn = el('button', { type: 'button', class: 'btn', text: '📋 Copy as text' });
      btn.addEventListener('click', function () { copy(stageText(s, b, byId), note); });
      var qs = s.questions.map(function (q, n) {
        var opts = optionsFor(q, b, byId);
        return el('li', { class: 'card q' }, [
          el('div', null, [el('span', { class: 'qtext', text: (n + 1) + '. ' + q.text }), el('span', { class: 'qtype', text: TYPES[q.type] || q.type })]),
          opts.length ? el('div', { class: 'opts' }, opts.map(function (o) { return el('span', { class: 'opt', text: o }); })) : null,
          el('div', { class: 'why', text: q.why })
        ]);
      });
      $('stage-list').appendChild(el('section', { class: 'stage', id: 'stage-' + s.id }, [
        el('div', { class: 'stage-head' }, [
          el('h3', { text: (STAGE_ICONS[i] || '📝') + ' ' + s.title + ' · about ' + s.minutes + ' min' }),
          el('span', null, [note, ' ', btn])
        ]),
        el('p', { class: 'small muted when', text: s.when }),
        el('ol', { class: 'qs' }, qs)
      ]));
    });
    $('stage-list').appendChild(el('p', { class: 'small muted', text: 'Each form ends with the extra questions for the games the tester played. They are listed on the 📱 The 10 games tab and included when you copy.' }));
  }

  // ---- Most valuable + run it -----------------------------------------------

  function renderValuable(b) {
    var box = $('sum-valuable');
    box.appendChild(el('b', { text: 'Ranked, most valuable first' }));
    box.appendChild(list((b.summary || {}).valuable, null, 'ol'));
    (b.measure || []).forEach(function (m) {
      $('measure-list').appendChild(el('div', { class: 'card mech-card' }, [el('h4', { text: m.title }), el('p', { class: 'small', text: m.how })]));
    });
  }

  function renderRun(b) {
    (b.runIt || []).forEach(function (x) { $('run-list').appendChild(el('li', { text: x })); });
  }

  // ---- Start ----------------------------------------------------------------

  function start() {
    var token = localStorage.getItem('planner.token');
    if (!token) {
      gate('Members only', 'The beta test plan is for signed-in planner members. Sign in on the planner with your GitHub token, then come back.', true);
      return;
    }
    var cfg = loadConfig();
    var dir = cfg.path.indexOf('/') === -1 ? '' : cfg.path.replace(/\/[^/]*$/, '/');
    var opts = { token: token, owner: cfg.owner, repo: cfg.repo, branch: cfg.branch };
    var planner = new GH.GitHubFile(Object.assign({ path: cfg.path }, opts));
    var beta = new GH.GitHubFile(Object.assign({ path: dir + 'beta.json' }, opts));
    Promise.all([beta.load(), planner.load()]).then(function (res) {
      var b = res[0].data;
      if (!b) { gate('No beta plan yet', 'There is no beta.json next to the planner data in ' + cfg.owner + '/' + cfg.repo + '.', false); return; }
      var byId = {};
      ((res[1].data && res[1].data.games) || []).forEach(function (g) { if (g && g.id && g.title) byId[g.id] = g; });
      renderOverview(b);
      renderGames(b, byId);
      renderQuestions(b, byId);
      renderValuable(b);
      renderRun(b);
      $('gate').hidden = true;
      $('content').hidden = false;
      window.addEventListener('hashchange', function () { showTab(location.hash.slice(1)); });
      showTab(location.hash.slice(1));
    }, function (err) {
      if (err.status === 401 || err.status === 403 || err.status === 404) {
        gate('Members only', 'Your saved token can\'t read ' + cfg.owner + '/' + cfg.repo + '. Sign in again on the planner.', true);
      } else {
        gate('Could not load', err.message || 'GitHub did not answer. Try again in a minute.', false);
      }
    });
  }

  start();
})();
