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

  /* ---- CSV import: the file is read here as text only; it is never uploaded or run. It fills the form,
     the teacher checks it, and Save sends the same fields as typing (the server checks them again). ---- */
  var CSV_MAX = 200 * 1024;
  var BLOCKED = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]|<\/?(script|iframe|frame|img|image|svg|math|object|embed|link|style|meta|base|form|input|button|textarea|video|audio|source)(?=[\s\/>]|$)|<a\s+[a-z-]+\s*=|<\/a>|<[a-z][^<>]*[\s\/]on[a-z]+\s*=|<!--|javascript\s*:|vbscript\s*:|data\s*:\s*text\/html|\\(href|url|includegraphics|html[A-Za-z]*|def|gdef|edef|xdef|let|newcommand|renewcommand|providecommand|csname)(?![A-Za-z])|\[\[\s*(argand|plot)/i;
  function csvRows(text) {
    text = text.replace(/^\uFEFF/, '');
    var head = text.split('\n')[0], sep = head.split(';').length > head.split(',').length ? ';' : ',';
    var rows = [], row = [], cell = '', quoted = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (quoted) {
        if (c !== '"') cell += c;
        else if (text[i + 1] === '"') { cell += '"'; i++; }
        else quoted = false;
      } else if (c === '"' && !cell) quoted = true;
      else if (c === sep) { row.push(cell); cell = ''; }
      else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
      else if (c !== '\r') cell += c;
    }
    if (quoted) throw new Error('A quotation mark is not closed. Save the file again as CSV.');
    row.push(cell); rows.push(row);
    return rows;
  }
  // Rows: type, text, a, b, c, d, correct. type = mcq | short | long | step | wrong.
  function parseCsv(text) {
    var rows = csvRows(text);
    if (String(rows[0][0]).trim().toLowerCase() !== 'type') throw new Error('The first row must be: type,text,a,b,c,d,correct');
    var mcqs = [], shorts = [], longs = [], current = null;
    rows.slice(1).forEach(function (r, i) {
      var line = i + 2, v = r.map(function (x) { return String(x).replace(/\s+/g, ' ').trim(); });
      if (!v.join('')) return;
      var type = v[0].toLowerCase(), value = v[1] || '';
      function stop(why) { throw new Error('Row ' + line + ': ' + why); }
      if (v.some(function (x) { return BLOCKED.test(x); })) stop('has HTML, a link or a command that is not allowed. For less-than in maths write \\lt.');
      if (v.some(function (x) { return x.length > 1200; })) stop('a cell is too long.');
      if (!value) stop('the text is empty.');
      if (type === 'mcq') {
        var right = 'ABCD'.indexOf((v[6] || '').toUpperCase());
        if ((v[6] || '').length !== 1 || right < 0) stop('the correct column must be A, B, C or D.');
        var options = [v[2], v[3], v[4], v[5]];
        if (!options.every(Boolean)) stop('an MCQ needs four options.');
        mcqs.push({ text: value, options: options, correctIndex: right }); current = null;
      } else if (type === 'short' || type === 'long') {
        current = { text: value, correct: [], wrong: [] };
        (type === 'short' ? shorts : longs).push(current);
      } else if (type === 'step' || type === 'wrong') {
        if (!current) stop('a step must come after its short or long question.');
        current[type === 'step' ? 'correct' : 'wrong'].push(value);
        if (current.correct.length > 14 || current.wrong.length > 14) stop('too many steps for one question.');
      } else stop('type must be mcq, short, long, step or wrong.');
    });
    if (mcqs.length > 16 || shorts.length > 4 || longs.length > 1) throw new Error('A week test takes at most 16 MCQs, 4 short and 1 long question. The file has ' + mcqs.length + ', ' + shorts.length + ' and ' + longs.length + '.');
    if (!mcqs.length && !shorts.length && !longs.length) throw new Error('No questions were found in the file.');
    return { mcqs: mcqs, shorts: shorts, longs: longs };
  }
  function asQuestions(p) {
    var out = p.mcqs.map(function (m, i) { return { qId: 'a' + (i + 1), text: m.text, options: m.options, correctIndex: m.correctIndex }; });
    [['b', p.shorts], ['c', p.longs]].forEach(function (pair) {
      pair[1].forEach(function (s, i) {
        out.push({ qId: pair[0] + (i + 1), text: s.text, steps: s.correct.map(function (t) { return { text: t, distractor: false }; }).concat(s.wrong.map(function (t) { return { text: t, distractor: true }; })) });
      });
    });
    return out;
  }
  function importFile(file) {
    if (!file) return;
    if (!/\.csv$/i.test(file.name)) return B.toast('Choose a .csv file. In Excel use Save As: CSV UTF-8.', 'error');
    if (file.size > CSV_MAX) return B.toast('The file is too big for a week test (limit 200 KB).', 'error');
    var keep = { paperId: editing, chapter: q('[data-wt="chapter"]').value, week: q('[data-wt="week"]').value, title: q('[data-wt="title"]').value };
    var reader = new FileReader();
    reader.onload = function () {
      var parsed;
      try {
        var text;
        try { text = new TextDecoder('utf-8', { fatal: true }).decode(reader.result); }
        catch (x) { throw new Error('The file is not UTF-8 text. In Excel use Save As: CSV UTF-8.'); }
        parsed = parseCsv(text);
      } catch (x) { return B.toast(x.message, 'error'); }
      keep.questionsJson = asQuestions(parsed);
      form(keep, 0);
      dirty = true;
      B.toast('Imported ' + parsed.mcqs.length + ' MCQs, ' + parsed.shorts.length + ' short and ' + parsed.longs.length + ' long. Check them, then save.', 'success');
    };
    reader.readAsArrayBuffer(file);
  }
  function template() {
    var csv = 'type,text,a,b,c,d,correct\r\n' +
      'mcq,"$i^{2}$ is equal to",$1$,$-1$,$i$,$-i$,B\r\n' +
      'short,"Find $|3+4i|$."\r\nstep,"$|3+4i|=\\sqrt{3^{2}+4^{2}}$"\r\nstep,"$=\\sqrt{25}=5$"\r\nwrong,"$=3+4=7$"\r\n' +
      'long,"Write $\\frac{1}{1+i}$ in the form $a+ib$."\r\nstep,"$\\frac{1}{1+i}\\cdot\\frac{1-i}{1-i}$"\r\nstep,"$=\\frac{1-i}{1-i^{2}}$"\r\nstep,"$=\\frac{1-i}{2}$"\r\nstep,"$=\\frac{1}{2}-\\frac{1}{2}i$"\r\nwrong,"$=\\frac{1-i}{0}$"\r\n';
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'week-test-template.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }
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
      (attempts ? '' : '<div class="panel" style="margin-bottom:.8rem"><strong>Import from CSV</strong>' +
        '<p class="muted">Fills the form below from a file; nothing is saved until you press a save button. It replaces the questions now in the form.</p>' +
        '<input type="file" accept=".csv,text/csv" data-wt-file style="max-width:100%"> <button type="button" class="btn btn--quiet btn--sm" data-wt-template>Download template</button></div>') +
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
    var picker = q('[data-wt-file]');
    if (picker) picker.addEventListener('change', function () {
      var file = picker.files[0];
      if (!dirty || window.confirm('Replace the questions in the form with the file?')) importFile(file);
      picker.value = '';
    });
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
    if (t.hasAttribute('data-wt-template')) return template();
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
    host.addEventListener('input', function (ev) { if (ev.target.type !== 'file') dirty = true; });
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
