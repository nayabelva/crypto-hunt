/* CRYPTO HUNT — shared leaderboard (Supabase REST API, no external library) */
(function () {
  'use strict';

  var TABLE = 'crypto_hunt_scores';
  var LIMIT = 1000;
  var SELECT_FIELDS = 'submission_id,player_name,total_score,max_score,total_time_seconds,total_attempts,total_hints,rank,completed_at';

  function config() {
    var c = window.CRYPTO_HUNT_SUPABASE || {};
    var url = String(c.url || '').trim().replace(/\/$/, '');
    var key = String(c.anonKey || '').trim();
    if (!url || !key || url.indexOf('PASTE_') !== -1 || key.indexOf('PASTE_') !== -1) return null;
    return { url: url, key: key };
  }

  function headers(c, extra) {
    var h = {
      'apikey': c.key,
      'Authorization': 'Bearer ' + c.key,
      'Content-Type': 'application/json'
    };
    Object.keys(extra || {}).forEach(function (k) { h[k] = extra[k]; });
    return h;
  }

  function setStatus(message, isError) {
    var el = document.getElementById('leaderboardStatus');
    if (!el) return;
    el.textContent = message;
    el.style.color = isError ? '#ff8fa3' : '';
  }

  function formatTime(seconds) {
    var n = Math.max(0, Number(seconds) || 0);
    var m = Math.floor(n / 60);
    var s = Math.floor(n % 60);
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  function renderRows(rows) {
    var tbody = document.getElementById('leaderboardRows');
    if (!tbody) return;
    tbody.replaceChildren();

    if (!rows || !rows.length) {
      var empty = document.createElement('tr');
      var cell = document.createElement('td');
      cell.colSpan = 6;
      cell.className = 'leaderboard-empty';
      cell.textContent = 'No scores yet. Be the first agent to complete the mission!';
      empty.appendChild(cell);
      tbody.appendChild(empty);
      return;
    }

    rows.forEach(function (item, index) {
      var tr = document.createElement('tr');
      var values = [
        { text: '#' + (index + 1), cls: 'leader-rank' },
        { text: item.player_name || 'AGENT', cls: 'leader-player' },
        { text: String(Number(item.total_score) || 0) + ' / ' + String(Number(item.max_score) || 300), cls: 'leader-score' },
        { text: formatTime(item.total_time_seconds), cls: '' },
        { text: String(Number(item.total_attempts) || 0), cls: '' },
        { text: String(Number(item.total_hints) || 0), cls: '' }
      ];
      values.forEach(function (v) {
        var td = document.createElement('td');
        td.textContent = v.text;
        if (v.cls) td.className = v.cls;
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
  }

  function load() {
    var c = config();
    if (!c) {
      setStatus('Shared leaderboard is not connected yet. Add your Supabase URL and anon key in supabase-config.js.', true);
      renderRows([]);
      return Promise.resolve(false);
    }

    setStatus('Loading scores from all players…');
    var url = c.url + '/rest/v1/' + TABLE + '?select=' + encodeURIComponent(SELECT_FIELDS) +
      '&order=total_score.desc,total_time_seconds.asc,total_attempts.asc,completed_at.asc&limit=' + LIMIT;

    return fetch(url, { method: 'GET', headers: headers(c) })
      .then(function (response) {
        if (!response.ok) return response.text().then(function (body) { throw new Error(body || ('HTTP ' + response.status)); });
        return response.json();
      })
      .then(function (rows) {
        renderRows(rows);
        setStatus('Showing ' + rows.length + ' submitted game results (maximum 1,000 rows per load).');
        return true;
      })
      .catch(function (error) {
        console.error('[leaderboard] Could not load shared scores:', error);
        setStatus('Could not load shared scores. Check your Supabase URL, key, table, and RLS policies.', true);
        return false;
      });
  }

  function publish(data) {
    var c = config();
    if (!c) {
      setStatus('Shared leaderboard is not connected yet. Add your Supabase URL and anon key in supabase-config.js.', true);
      return Promise.resolve(false);
    }

    var submissionId = String(data.submissionId || '').trim();
    if (!submissionId) {
      setStatus('This result has no submission ID, so it cannot be saved to the shared leaderboard.', true);
      return Promise.resolve(false);
    }

    var flag = 'cryptoHuntSubmitted_' + submissionId;
    try {
      if (localStorage.getItem(flag) === 'yes') return Promise.resolve(true);
    } catch (e) { /* storage may be unavailable; continue with database upsert */ }

    var payload = {
      submission_id: submissionId,
      player_name: String(data.playerName || 'AGENT').trim().slice(0, 32),
      total_score: Math.max(0, Math.min(300, Number(data.totalScore) || 0)),
      max_score: Math.max(0, Number(data.maxScore) || 300),
      total_time_seconds: Math.max(0, Number(data.totalTimeSeconds) || 0),
      total_attempts: Math.max(0, Number(data.totalAttempts) || 0),
      total_hints: Math.max(0, Number(data.totalHints) || 0),
      rank: String(data.rank || 'AGENT').slice(0, 24),
      completed_at: data.completedAt || new Date().toISOString()
    };

    setStatus('Saving your score to the shared leaderboard…');
    return fetch(c.url + '/rest/v1/' + TABLE + '?on_conflict=submission_id', {
      method: 'POST',
      headers: headers(c, { 'Prefer': 'resolution=ignore-duplicates,return=minimal' }),
      body: JSON.stringify(payload)
    })
      .then(function (response) {
        if (!response.ok) return response.text().then(function (body) { throw new Error(body || ('HTTP ' + response.status)); });
        try { localStorage.setItem(flag, 'yes'); } catch (e) { /* ignore */ }
        return true;
      })
      .catch(function (error) {
        console.error('[leaderboard] Could not save score:', error);
        setStatus('Your result is saved on this device, but not yet on the shared leaderboard. Check the database setup and reload this page.', true);
        return false;
      });
  }

  function publishAndLoad(data) {
    publish(data).then(function () { load(); });
  }

  window.CryptoHuntLeaderboard = { load: load, publish: publish, publishAndLoad: publishAndLoad };
})();
