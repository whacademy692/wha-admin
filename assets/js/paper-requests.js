/* paper-requests.js - students asking for a paper that is not on the site yet.
   Admin: its own sidebar view. Teacher: a card above the tabs, only when something is waiting. */
(function () {
  'use strict';
  var admin = !!window.WHAAdminRecheckBridge;
  var B = window.WHAAdminRecheckBridge || window.WHATeacherRecheckBridge;
  if (!B) return;
  var who = admin ? 'admin' : 'teacher', host = null, badge = null;
  function e(v) { return B.esc(v == null ? '' : String(v)); }

  // one row per paper, with the students who asked for it
  function group(rows) {
    var map = {}, out = [];
    rows.forEach(function (r) {
      var k = [r.classLevel, r.subject, r.chapter, r.level].join('|');
      if (!map[k]) { map[k] = { r: r, names: [] }; out.push(map[k]); }
      map[k].names.push(r.fullName || r.studentId);
    });
    return out;
  }
  function row(g, done) {
    var r = g.r;
    return '<article class="panel" style="margin-bottom:.7rem;display:flex;flex-wrap:wrap;justify-content:space-between;gap:1rem;align-items:center">' +
      '<div style="min-width:0"><strong>Class ' + e(r.classLevel) + (r.subject ? ' · ' + e(r.subject) : '') + ' · ' + e(r.chapter) + ' (' + e(r.level) + ')</strong>' +
      '<div class="muted">Asked by ' + e(g.names.length) + ': ' + e(g.names.join(', ')) + '</div></div>' +
      (done ? '<span class="muted">Done</span>' : '<button type="button" class="btn btn--quiet btn--sm" data-pr-done="' + e(r.requestId) + '">Mark as added</button>') +
      '</article>';
  }
  function load() {
    B.authed(who + '/paperRequests/list', {}).then(function (d) {
      var pending = group(d.pending || []), done = group(d.done || []);
      if (badge) badge.textContent = pending.length ? ' (' + pending.length + ')' : '';
      var list = pending.length ? pending.map(function (g) { return row(g, false); }).join('') : '<p class="muted">No paper requests are waiting.</p>';
      if (admin) {
        host.querySelector('[data-pr-list]').innerHTML = list + (done.length ? '<h2 style="margin:1rem 0 .5rem">Recently done</h2>' + done.map(function (g) { return row(g, true); }).join('') : '');
      } else {
        host.hidden = !pending.length;
        host.innerHTML = pending.length ? '<h2 style="margin:0 0 .6rem;font-size:1.1rem">Paper requests from students (' + pending.length + ')</h2>' + list : '';
      }
    }).catch(function (x) {
      if (admin) { host.querySelector('[data-pr-list]').innerHTML = ''; B.fail(x, 'Could not load paper requests.'); }
    });
  }
  function click(ev) {
    var t = ev.target.closest && ev.target.closest('[data-pr-done],[data-pr-refresh]');
    if (!t) return;
    if (t.hasAttribute('data-pr-refresh')) return load();
    t.disabled = true;
    B.authed(who + '/paperRequests/done', { requestId: t.getAttribute('data-pr-done') })
      .then(load).catch(function (x) { t.disabled = false; B.fail(x, 'Could not update the request.'); });
  }

  if (admin) {
    var nav = document.querySelector('.side__nav'), main = document.querySelector('.main');
    if (!nav || !main) return;
    var btn = document.createElement('button');
    btn.className = 'side__item'; btn.type = 'button'; btn.dataset.view = 'paperrequests';
    btn.innerHTML = '<svg viewBox="0 0 24 24" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M6 3h8l4 4v14H6zM14 3v4h4M12 11v6M9 14h6"/></svg><span>Paper requests</span><span></span>';
    btn.dataset.whaStaffNav = 'Paper requests';
    badge = btn.lastChild;
    nav.insertBefore(btn, nav.querySelector('[data-view="grading"]'));
    host = document.createElement('section');
    host.dataset.panel = 'paperrequests'; host.hidden = true;
    host.innerHTML = '<header class="head"><div><h1 class="head__title">Paper requests</h1><p class="head__sub">Papers students asked for that are not on the site yet.</p></div>' +
      '<button type="button" class="btn btn--quiet btn--sm" data-pr-refresh>Refresh</button></header><div data-pr-list><p class="muted">Loading…</p></div>';
    main.appendChild(host);
    host.addEventListener('click', click);
    btn.addEventListener('click', function () {
      document.querySelectorAll('[data-panel]').forEach(function (p) { p.hidden = p !== host; });
      document.querySelectorAll('[data-view]').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
      load();
    });
  } else {
    var app = document.getElementById('t-app'), tabs = app && app.querySelector('.t-tabs');
    if (!tabs) return;
    host = document.createElement('section'); host.hidden = true; host.style.marginBottom = '1rem';
    tabs.parentNode.insertBefore(host, tabs);
    host.addEventListener('click', click);
    var seen = false;
    var check = function () { if (app.hidden) { seen = false; host.hidden = true; host.innerHTML = ''; } else if (!seen) { seen = true; load(); } };
    new MutationObserver(check).observe(app, { attributes: true, attributeFilter: ['hidden'] });
    check();
  }
})();
