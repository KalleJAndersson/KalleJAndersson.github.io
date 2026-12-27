// Talks to the GitHub REST API: reads and commits the planner JSON file.
// The token belongs to whoever is signed in and lives only in their browser.
(function (root) {
  'use strict';

  var API = 'https://api.github.com';

  function toBase64(text) {
    var bytes = new TextEncoder().encode(text);
    var bin = '';
    for (var i = 0; i < bytes.length; i += 0x8000) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    }
    return btoa(bin);
  }

  function fromBase64(b64) {
    var bin = atob(String(b64).replace(/\s/g, ''));
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function GitHubFile(opts) {
    this.token = opts.token;
    this.owner = opts.owner;
    this.repo = opts.repo;
    this.path = opts.path;
    this.branch = opts.branch || '';
  }

  GitHubFile.prototype.request = function (method, url, body) {
    var headers = {
      'Accept': 'application/vnd.github+json',
      'Authorization': 'Bearer ' + this.token,
      'X-GitHub-Api-Version': '2022-11-28'
    };
    if (body) headers['Content-Type'] = 'application/json';
    return fetch(API + url, {
      method: method,
      headers: headers,
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store'
    }).then(function (res) {
      return res.text().then(function (txt) {
        var json = null;
        try { json = txt ? JSON.parse(txt) : null; } catch (e) { /* not JSON */ }
        if (!res.ok) {
          var err = new Error((json && json.message) || ('GitHub answered ' + res.status));
          err.status = res.status;
          throw err;
        }
        return json;
      });
    });
  };

  GitHubFile.prototype.whoami = function () {
    return this.request('GET', '/user');
  };

  GitHubFile.prototype.contentsUrl = function () {
    return '/repos/' + encodeURIComponent(this.owner) + '/' + encodeURIComponent(this.repo) +
      '/contents/' + this.path.split('/').map(encodeURIComponent).join('/');
  };

  // Resolves { data, sha }. data is null when the file does not exist yet.
  GitHubFile.prototype.load = function () {
    var url = this.contentsUrl() + (this.branch ? '?ref=' + encodeURIComponent(this.branch) : '');
    return this.request('GET', url).then(function (json) {
      return { data: JSON.parse(fromBase64(json.content)), sha: json.sha };
    }, function (err) {
      if (err.status === 404) return { data: null, sha: null };
      throw err;
    });
  };

  GitHubFile.prototype.save = function (data, sha, message) {
    var body = {
      message: message,
      content: toBase64(JSON.stringify(data, null, 2) + '\n')
    };
    if (sha) body.sha = sha;
    if (this.branch) body.branch = this.branch;
    return this.request('PUT', this.contentsUrl(), body).then(function (json) {
      return { sha: json.content.sha, commitUrl: json.commit && json.commit.html_url };
    });
  };

  // Loads the newest file, applies the op, commits. If someone else saved in
  // between (GitHub says the sha is stale), it reloads and tries again.
  GitHubFile.prototype.commitOp = function (op, normalize, tries) {
    var self = this;
    tries = tries || 4;
    return self.load().then(function (cur) {
      // A brand-new planner starts from the seed list (if the page has one).
      var next = op.apply(cur.data || self.seed || null);
      return self.save(next, cur.sha, op.message).then(function (res) {
        return { data: normalize(next), sha: res.sha, commitUrl: res.commitUrl };
      }, function (err) {
        var stale = err.status === 409 || (err.status === 422 && /sha/i.test(err.message));
        if (stale && tries > 1) return self.commitOp(op, normalize, tries - 1);
        throw err;
      });
    });
  };

  // Scores and plays: they are in the guest mailbox's database (worker/store.js in vp), which lets members in with the same
  // token. Used like a GitHubFile. backup: the GitHubFile with the copy there, up to an hour old, for when the mailbox does
  // not answer. What was read from it can't be saved, as the mailbox would refuse its version.
  function StatsFile(mailbox, name, backup) {
    this.url = String(mailbox || '').replace(/\/+$/, '') + '/stats?file=' + name;
    this.mailbox = mailbox;
    this.backup = backup;
  }
  StatsFile.prototype.request = function (method, body) {
    var headers = { 'Authorization': 'Bearer ' + this.backup.token };
    if (body) headers['Content-Type'] = 'application/json';
    return fetch(this.url, { method: method, headers: headers, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (json) {
        if (res.ok) return json;
        var err = new Error(json.error || ('The mailbox answered ' + res.status));
        err.status = res.status;
        throw err;
      });
    });
  };
  StatsFile.prototype.load = function () {
    var backup = this.backup;
    if (!this.mailbox) return backup.load();
    return this.request('GET').catch(function () { return backup.load(); });
  };
  StatsFile.prototype.save = function (data, sha, message) {
    return this.request('PUT', { data: data, sha: sha, message: message });
  };
  StatsFile.prototype.commitOp = GitHubFile.prototype.commitOp;

  var api = { GitHubFile: GitHubFile, StatsFile: StatsFile, toBase64: toBase64, fromBase64: fromBase64 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PlannerGitHub = api;
})(this);
