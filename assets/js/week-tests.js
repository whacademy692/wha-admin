/* week-tests.js - make week test papers (30 marks, 40 minutes: 16 MCQs, 4 short, 1 long).
   Admin: its own sidebar view. Teacher: a button above the tabs (Class 11 Mathematics teachers). */
(function () {
  'use strict';
  var admin = !!window.WHAAdminRecheckBridge;
  var B = window.WHAAdminRecheckBridge || window.WHATeacherRecheckBridge;
  if (!B) return;
  var who = admin ? 'admin' : 'teacher', host = null, weeks = {}, editing = '', dirty = false;
  function e(v) { return B.esc(v == null ? '' : String(v)); }
  function call(op, params) { return B.authed(who + '/weekTests/' + op, params || {}); }
  function q(sel) { return host.querySelector(sel); }
  function all(sel) { return Array.prototype.slice.call(host.querySelectorAll(sel)); }

  function field(label, html) { return '<label style="display:block;margin:.4rem 0"><span class="muted" style="display:block">' + label + '</span>' + html + '</label>'; }
  function area(attr, value, rows) { return '<textarea class="input" style="width:100%" rows="' + (rows || 2) + '" ' + attr + '>' + e(value) + '</textarea>'; }

  function list() {
    editing = ''; dirty = false;
    q('[data-wt-body]').innerHTML = '<p class="muted">Loading…</p>';
    call('list').then(function (d) {
      weeks = d.weeks || {};
      var rows = (d.papers || []).map(function (p) {
        return '<article class="panel" style="margin-bottom:.6rem;display:flex;flex-wrap:wrap;gap:.6rem;justify-content:space-between;align-items:center">' +
          '<div style="min-width:0"><strong>' + e(p.title) + '</strong><div class="muted">Chapter ' + e(p.chapter) + ' · Week ' + e(p.week) + ' · ' + e(p.status) + '</div></div><div>' +
          (p.status !== 'Archived' ? '<button type="button" class="btn btn--quiet btn--sm" data-wt-open="' + e(p.paperId) + '">Open</button> ' +
            '<button type="button" class="btn btn--quiet btn--sm" data-wt-archive="' + e(p.paperId) + '">Archive</button>' : '') +
          '</div></article>';
      }).join('');
      q('[data-wt-body]').innerHTML = '<p><button type="button" class="btn btn--sm" data-wt-new>New week test</button></p>' + (rows || '<p class="muted">No week tests yet.</p>');
    }).catch(function (x) { q('[data-wt-body]').innerHTML = ''; B.fail(x, 'Could not load week tests.'); });
  }

  function form(paper, attempts) {
    editing = paper ? paper.paperId : ''; dirty = false;
    var qs = (paper && paper.questionsJson) || [];
    function find(id) { return qs.filter(function (x) { return x.qId === id; })[0] || {}; }
    function lines(item, wrong) { return (item.steps || []).filter(function (s) { return !!s.distractor === wrong; }).map(function (s) { return s.text; }).join('\n'); }
    var out = '<p><button type="button" class="btn btn--quiet btn--sm" data-wt-back>← All week tests</button></p>' +
      (attempts ? '<p><strong>Students have taken this test, so it cannot be changed. Archive it and make a new one.</strong></p>' : '') +
      '<p class="muted">Write maths between dollar signs, for example $\\frac{1}{2}$. You can save a draft and finish later.</p>' +
      field('Chapter', '<select class="input" data-wt="chapter">' + Object.keys(weeks).map(function (c) { return '<option value="' + c + '">Chapter ' + c + '</option>'; }).join('') + '</select>') +
      field('Week', '<select class="input" data-wt="week"></select>') +
      field('Title (optional)', '<input class="input" style="width:100%" data-wt="title" maxlength="160" value="' + e(paper ? paper.title : '') + '">') +
      '<h3>Section A: 16 MCQs, 1 mark each</h3>';
    for (var i = 1; i <= 16; i++) {
      var m = find('a' + i), opts = m.options || [];
      out += '<div class="panel" style="margin-bottom:.6rem" data-wt-mcq>' + field('MCQ ' + i, area('data-t', m.text)) +
        [0, 1, 2, 3].map(function (k) {
          return '<div style="display:flex;gap:.5rem;align-items:center;margin:.25rem 0"><input type="radio" name="wt-c' + i + '" value="' + k + '"' + (m.correctIndex === k ? ' checked' : '') +
            ' aria-label="MCQ ' + i + ' option ' + 'ABCD'[k] + ' is correct"><b>' + 'ABCD'[k] + '</b><input class="input" style="flex:1;min-width:0" data-o aria-label="Option ' + 'ABCD'[k] + '" value="' + e(opts[k]) + '"></div>';
        }).join('') + '</div>';
    }
    function steps(kind, id, label) {
      var s = find(id);
      return '<div class="panel" style="margin-bottom:.6rem" data-wt-' + kind + '>' + field(label, area('data-t', s.text)) +
        field('Correct steps, one per line, in order', area('data-good', lines(s, false), 5)) +
        field('Wrong steps, one per line (students must delete these)', area('data-bad', lines(s, true), 3)) + '</div>';
    }
    out += '<h3>Section B: 4 short questions, 2 marks each</h3>';
    for (var j = 1; j <= 4; j++) out += steps('short', 'b' + j, 'Short question ' + j);
    out += '<h3>Section C: 1 long question, 6 marks</h3>' + steps('long', 'c1', 'Long question');
    if (!attempts) out += '<p><button type="button" class="btn btn--quiet" data-wt-save="0">Save draft</button> <button type="button" class="btn" data-wt-save="1">Publish to students</button></p>';
    q('[data-wt-body]').innerHTML = out;
    var chapter = q('[data-wt="chapter"]'), week = q('[data-wt="week"]');
    function fill() {
      var n = weeks[chapter.value] || 1, html = '';
      for (var w = 1; w <= n; w++) html += '<option value="' + w + '">Week ' + w + '</option>';
      week.innerHTML = html;
    }
    if (paper) chapter.value = String(paper.chapter);
    fill();
    if (paper) week.value = String(paper.week);
    chapter.addEventListener('change', fill);
  }

  function collect(publish) {
    function split(v) { return v.split('\n').map(function (x) { return x.trim(); }).filter(Boolean); }
    function stepQ(box) { return { text: box.querySelector('[data-t]').value, correct: split(box.querySelector('[data-good]').value), wrong: split(box.querySelector('[data-bad]').value) }; }
    return {
      paperId: editing, publish: publish, chapter: q('[data-wt="chapter"]').value, week: q('[data-wt="week"]').value, title: q('[data-wt="title"]').value,
      mcqs: all('[data-wt-mcq]').map(function (box) {
        var on = box.querySelector('input[type="radio"]:checked');
        return { text: box.querySelector('[data-t]').value, options: Array.prototype.map.call(box.querySelectorAll('[data-o]'), function (x) { return x.value; }), correctIndex: on ? Number(on.value) : -1 };
      }),
      shorts: all('[data-wt-short]').map(stepQ), longs: all('[data-wt-long]').map(stepQ)
    };
  }

  function click(ev) {
    var t = ev.target.closest && ev.target.closest('button');
    if (!t) return;
    if (t.hasAttribute('data-wt-new')) return form(null, 0);
    if (t.hasAttribute('data-wt-back')) { if (!dirty || window.confirm('Leave without saving?')) list(); return; }
    if (t.hasAttribute('data-wt-open')) {
      return call('get', { paperId: t.getAttribute('data-wt-open') }).then(function (d) { form(d.paper, d.attempts); }).catch(function (x) { B.fail(x, 'Could not open the test.'); });
    }
    if (t.hasAttribute('data-wt-archive')) {
      if (!window.confirm('Archive this test? Students will no longer see it.')) return;
      return call('archive', { paperId: t.getAttribute('data-wt-archive') }).then(list).catch(function (x) { B.fail(x, 'Could not archive the test.'); });
    }
    if (t.hasAttribute('data-wt-save')) {
      var publish = t.getAttribute('data-wt-save') === '1';
      if (publish && !window.confirm('Publish this test to students?')) return;
      t.disabled = true;
      call('save', { paper: collect(publish) }).then(function () {
        B.toast(publish ? 'Week test published.' : 'Draft saved.', 'success'); list();
      }).catch(function (x) { t.disabled = false; B.fail(x, 'Could not save the test.'); });
    }
  }

  function build() {
    host = document.createElement('section');
    host.hidden = true;
    host.innerHTML = '<header class="head"><div><h1 class="head__title">Week tests</h1><p class="head__sub">Class 11 Mathematics. 30 marks, 40 minutes, auto-checked.</p></div></header><div data-wt-body></div>';
    host.addEventListener('click', click);
    host.addEventListener('input', function () { dirty = true; });
    return host;
  }

  if (admin) {
    var nav = document.querySelector('.side__nav'), main = document.querySelector('.main');
    if (!nav || !main) return;
    var btn = document.createElement('button');
    btn.className = 'side__item'; btn.type = 'button'; btn.dataset.view = 'weektests';
    btn.innerHTML = '<span>Week tests</span>';
    nav.insertBefore(btn, nav.querySelector('[data-view="grading"]'));
    build().dataset.panel = 'weektests';
    main.appendChild(host);
    btn.addEventListener('click', function () {
      document.querySelectorAll('[data-panel]').forEach(function (p) { p.hidden = p !== host; });
      document.querySelectorAll('[data-view]').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
      if (!dirty) list();
    });
  } else {
    var app = document.getElementById('t-app'), tabs = app && app.querySelector('.t-tabs');
    if (!tabs) return;
    var open = document.createElement('button');
    open.type = 'button'; open.className = 'btn btn--quiet btn--sm'; open.textContent = 'Week tests'; open.hidden = true; open.style.marginBottom = '.8rem';
    tabs.parentNode.insertBefore(open, tabs);
    tabs.parentNode.insertBefore(build(), tabs);
    open.addEventListener('click', function () { host.hidden = !host.hidden; if (!host.hidden && !dirty) list(); });
    var seen = false;
    var check = function () {
      if (app.hidden) { seen = false; dirty = false; open.hidden = true; host.hidden = true; host.querySelector('[data-wt-body]').innerHTML = ''; return; }
      if (seen) return;
      seen = true;
      call('list').then(function () { open.hidden = false; }).catch(function () { /* not a Class 11 Maths teacher */ });
    };
    new MutationObserver(check).observe(app, { attributes: true, attributeFilter: ['hidden'] });
    check();
  }
})();
