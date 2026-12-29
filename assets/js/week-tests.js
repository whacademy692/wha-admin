/* week-tests.js - make week test papers (30 marks, 40 minutes: 16 MCQs, 4 short, 1 long).
   Admin: its own sidebar view. Teacher: a button above the tabs (Class 9 and Class 11 Mathematics teachers). */
(function () {
  'use strict';
  var admin = !!window.WHAAdminRecheckBridge;
  var B = window.WHAAdminRecheckBridge || window.WHATeacherRecheckBridge;
  if (!B) return;
  var who = admin ? 'admin' : 'teacher', host = null, weeks = {}, editing = '', dirty = false, current = [], batch = null;
  var classes = {}, cls = '', path = [], all_ = []; // classes this person may manage, the chosen one, every paper from the server
  function e(v) { return B.esc(v == null ? '' : String(v)); }
  function call(op, params) { return B.authed(who + '/weekTests/' + op, params || {}); }
  function q(sel) { return host.querySelector(sel); }
  function all(sel) { return Array.prototype.slice.call(host.querySelectorAll(sel)); }

  function field(label, html) { return '<label style="display:block;margin:.4rem 0"><span class="muted" style="display:block">' + label + '</span>' + html + '</label>'; }
  function area(attr, value, rows) { return '<textarea class="input" style="width:100%" rows="' + (rows || 2) + '" ' + attr + '>' + e(value) + '</textarea>'; }

  /* ---- CSV import: the file is read here as text only; it is never uploaded or run. It fills the form,
     the teacher checks it, and Save sends the same fields as typing (the server checks them again). ---- */
  /* CSV RULES: the parser and the AI prompt both read this object. If you change a rule here or in
     parseCsv, check aiPrompt() in the same edit so the prompt teachers copy never goes out of date. */
  var RULES = {
    maxBytes: 1024 * 1024, maxPapers: 40,
    counts: { mcq: 16, short: 4, long: 1 },
    minSteps: { short: 2, long: 4 }, maxLines: 14,
    length: { title: 160, question: 1200, option: 400, step: 600 }
  };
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
  // Rows: type, text, a, b, c, d, correct. type = paper | mcq | short | long | step | wrong.
  // A paper row (title, a = chapter, b = week) starts a new paper.
  function parseCsv(text) {
    var rows = csvRows(text);
    if (String(rows[0][0]).trim().toLowerCase() !== 'type') throw new Error('The first row must be: type,text,a,b,c,d,correct');
    var papers = [], paper = null, current = null;
    rows.slice(1).forEach(function (r, i) {
      var line = i + 2, v = r.map(function (x) { return String(x).replace(/\s+/g, ' ').trim(); });
      if (!v.join('')) return;
      var type = v[0].toLowerCase(), value = v[1] || '';
      function stop(why) { throw new Error('Row ' + line + ': ' + why); }
      function limit(x, n) { if (x.length > n) stop('a cell is longer than ' + n + ' characters.'); }
      if (v.some(function (x) { return BLOCKED.test(x); })) stop('has HTML, a link or a command that is not allowed.');
      v.forEach(function (x) {
        if (/\$\$|\\\(|\\\[/.test(x)) stop('use single $...$ for maths, not $$, \\( or \\[.');
        if ((x.replace(/\\\$/g, '').split('$').length - 1) % 2) stop('a $ sign is not closed.');
      });
      if (type === 'paper') {
        limit(value, RULES.length.title);
        if (!/^\d+$/.test(v[2] || '') || !/^\d+$/.test(v[3] || '')) stop('a paper row needs the chapter number in column a and the week number in column b.');
        if (papers.length >= RULES.maxPapers) stop('a file takes at most ' + RULES.maxPapers + ' papers.');
        paper = { title: value, chapter: Number(v[2]), week: Number(v[3]), mcqs: [], shorts: [], longs: [] };
        papers.push(paper); current = null; return;
      }
      if (!value) stop('the text is empty.');
      if (!paper) { paper = { title: '', chapter: 0, week: 0, mcqs: [], shorts: [], longs: [] }; papers.push(paper); }
      if (type === 'mcq') {
        var right = 'ABCD'.indexOf((v[6] || '').toUpperCase());
        if ((v[6] || '').length !== 1 || right < 0) stop('the correct column must be A, B, C or D.');
        var options = [v[2], v[3], v[4], v[5]];
        if (!options.every(Boolean)) stop('an MCQ needs four options.');
        limit(value, RULES.length.question); options.forEach(function (o) { limit(o, RULES.length.option); });
        if (paper.mcqs.length >= RULES.counts.mcq) stop('this paper has more than ' + RULES.counts.mcq + ' MCQs.');
        paper.mcqs.push({ text: value, options: options, correctIndex: right }); current = null;
      } else if (type === 'short' || type === 'long') {
        limit(value, RULES.length.question);
        var list = type === 'short' ? paper.shorts : paper.longs;
        if (list.length >= RULES.counts[type]) stop('this paper has more than ' + RULES.counts[type] + ' ' + type + ' question(s).');
        current = { text: value, correct: [], wrong: [] };
        list.push(current);
      } else if (type === 'step' || type === 'wrong') {
        if (!current) stop('a step must come after its short or long question.');
        limit(value, RULES.length.step);
        var target = current[type === 'step' ? 'correct' : 'wrong'];
        if (target.length >= RULES.maxLines) stop('a question takes at most ' + RULES.maxLines + ' ' + type + ' rows.');
        target.push(value);
      } else stop('type must be paper, mcq, short, long, step or wrong.');
    });
    if (!papers.some(function (p) { return p.mcqs.length || p.shorts.length || p.longs.length; })) throw new Error('No questions were found in the file.');
    return papers;
  }
  // What a paper still needs before it can be published (a draft can be saved without it).
  function gaps(p) {
    var out = [];
    if (p.mcqs.length !== RULES.counts.mcq) out.push(p.mcqs.length + '/' + RULES.counts.mcq + ' MCQs');
    [['short', p.shorts], ['long', p.longs]].forEach(function (pair) {
      var kind = pair[0];
      if (pair[1].length !== RULES.counts[kind]) out.push(pair[1].length + '/' + RULES.counts[kind] + ' ' + kind);
      pair[1].forEach(function (x, i) {
        var every = x.correct.concat(x.wrong);
        if (x.correct.length < RULES.minSteps[kind] || !x.wrong.length) out.push(kind + ' ' + (i + 1) + ' needs more steps');
        else if (every.some(function (t, n) { return every.indexOf(t) !== n; })) out.push(kind + ' ' + (i + 1) + ' repeats a step');
      });
    });
    return out;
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
  function readCsv(file, done) {
    if (!file) return;
    if (!/\.csv$/i.test(file.name)) return B.toast('Choose a .csv file. In Excel use Save As: CSV UTF-8.', 'error');
    if (file.size > RULES.maxBytes) return B.toast('The file is too big (limit 1 MB).', 'error');
    var reader = new FileReader();
    reader.onload = function () {
      var papers;
      try {
        var text;
        try { text = new TextDecoder('utf-8', { fatal: true }).decode(reader.result); }
        catch (x) { throw new Error('The file is not UTF-8 text. In Excel use Save As: CSV UTF-8.'); }
        papers = parseCsv(text);
      } catch (x) { return B.toast(x.message, 'error'); }
      done(papers);
    };
    reader.readAsArrayBuffer(file);
  }
  function fits(p) { return !!weeks[p.chapter] && p.week >= 1 && p.week <= weeks[p.chapter]; }
  // Import inside the form: exactly one paper, shown for checking before it is saved.
  function importOne(file) {
    var keep = { paperId: editing, classLevel: cls, chapter: q('[data-wt="chapter"]').value, week: q('[data-wt="week"]').value, title: q('[data-wt="title"]').value };
    readCsv(file, function (papers) {
      if (papers.length > 1) return B.toast('This file has ' + papers.length + ' papers. Import it from the week tests list.', 'error');
      var p = papers[0];
      if (p.chapter) {
        if (!fits(p)) return B.toast('The file names Chapter ' + p.chapter + ' Week ' + p.week + ', which does not exist.', 'error');
        keep.chapter = p.chapter; keep.week = p.week; keep.title = p.title || keep.title;
      }
      keep.questionsJson = asQuestions(p);
      form(keep, 0);
      dirty = true;
      B.toast('Imported ' + p.mcqs.length + ' MCQs, ' + p.shorts.length + ' short and ' + p.longs.length + ' long. Check them, then save.', 'success');
    });
  }
  // Import on the list: many papers, all checked first, then saved as drafts only.
  function importMany(file) {
    readCsv(file, function (papers) {
      var seen = {};
      for (var i = 0; i < papers.length; i++) {
        var p = papers[i], key = p.chapter + '-' + p.week;
        if (!p.chapter) return B.toast('Start every paper with a paper row (title, chapter, week).', 'error');
        if (!fits(p)) return B.toast('Paper ' + (i + 1) + ': Chapter ' + p.chapter + ' Week ' + p.week + ' does not exist.', 'error');
        if (seen[key]) return B.toast('Chapter ' + p.chapter + ' Week ' + p.week + ' is in the file twice.', 'error');
        seen[key] = true;
      }
      batch = papers; dirty = true;
      q('[data-wt-body]').innerHTML = '<p><button type="button" class="btn btn--quiet btn--sm" data-wt-back>← All week tests</button></p>' +
        '<h3>' + papers.length + ' paper(s) in the file</h3><p class="muted">Nothing is saved yet. They are saved as drafts; open each one, check the answers, then publish.</p>' +
        papers.map(function (p, i) {
          var missing = gaps(p), exists = current.some(function (x) { return Number(x.chapter) === p.chapter && Number(x.week) === p.week && x.status !== 'Archived'; });
          return '<article class="panel" style="margin-bottom:.6rem"><strong>' + e(p.title || 'Chapter ' + p.chapter + ' · Week ' + p.week + ' test') + '</strong>' +
            '<div class="muted">Chapter ' + p.chapter + ' · Week ' + p.week + ' · ' + (missing.length ? 'Incomplete: ' + e(missing.join(', ')) : 'Complete') + '</div>' +
            (exists ? '<div><strong>A test for this week already exists. This adds another one.</strong></div>' : '') +
            '<div class="muted" data-wt-status="' + i + '"></div></article>';
        }).join('') +
        '<p><button type="button" class="btn" data-wt-bulksave>Save all as drafts</button></p>';
    });
  }
  function saveBatch(button) {
    var papers = batch, saved = 0, failed = 0, body = q('[data-wt-body]');
    if (!papers) return;
    batch = null; button.disabled = true;
    var back = q('[data-wt-back]'); back.disabled = true;
    papers.reduce(function (chain, p, i) {
      return chain.then(function () {
        var status = body.querySelector('[data-wt-status="' + i + '"]');
        if (!status) return;
        status.textContent = 'Saving…';
        return call('save', { paper: { paperId: '', publish: false, classLevel: cls, chapter: p.chapter, week: p.week, title: p.title, mcqs: p.mcqs, shorts: p.shorts, longs: p.longs } })
          .then(function () { saved++; status.textContent = 'Saved as draft.'; })
          .catch(function (x) { failed++; status.textContent = 'Not saved: ' + ((x && x.message) || 'please try again.'); });
      });
    }, Promise.resolve()).then(function () {
      dirty = false; back.disabled = false; button.remove();
      B.toast(saved + ' draft(s) saved' + (failed ? ', ' + failed + ' not saved' : '') + '.', failed ? 'error' : 'success');
    });
  }
  function aiPrompt() {
    var c = RULES.counts, m = RULES.minSteps, len = RULES.length;
    var perChapter = Object.keys(weeks).map(function (k) { return 'Chapter ' + k + ': ' + weeks[k]; }).join(', ');
    return [
      'Make week test papers for FBISE Class ' + cls + ' Mathematics as one CSV file, using only the content I give you at the end.',
      'Reply with the CSV inside one code block and nothing else.',
      '',
      'FORMAT',
      '- First row exactly: type,text,a,b,c,d,correct',
      '- Comma separated, UTF-8. Put a cell in double quotes when it has a comma or a quote; write a quote inside it twice.',
      '- type is one of: paper, mcq, short, long, step, wrong.',
      '- paper row: starts a paper. text = title, a = chapter number, b = week number.',
      '- mcq row: text = question, a b c d = four different options, correct = A, B, C or D.',
      '- short or long row: text = the question only. Its solution follows in step rows (correct steps, in order) and wrong rows (look-alike mistakes the student must delete).',
      '',
      'EACH PAPER (30 marks, 40 minutes)',
      '- ' + c.mcq + ' mcq rows (1 mark each). Spread the correct letter over A, B, C and D.',
      '- ' + c.short + ' short questions (2 marks each): at least ' + m.short + ' step rows and at least 1 wrong row each.',
      '- ' + c.long + ' long question (6 marks): at least ' + m.long + ' step rows and at least 1 wrong row.',
      '- At most ' + RULES.maxLines + ' step rows and ' + RULES.maxLines + ' wrong rows per question, and no step written twice.',
      '- Each step must follow from the one before, so that only ONE order of the steps is correct.',
      '',
      'LIMITS',
      '- At most ' + RULES.maxPapers + ' papers and 1 MB per file. One paper per chapter and week.',
      '- Weeks in each chapter: ' + perChapter + '.',
      '- Longest cell: title ' + len.title + ', question ' + len.question + ', option ' + len.option + ', step ' + len.step + ' characters.',
      '',
      'MATHS',
      '- Write all maths between single dollar signs, for example $x^{2}+1$. Never use $$, \\( or \\[.',
      '- Use \\dfrac for large fractions.',
      '- Plain text and maths only: no HTML, links, images, figures, [[...]] tags, \\href, \\url, \\def or \\newcommand.',
      '',
      'EXAMPLE ROWS',
      'type,text,a,b,c,d,correct',
      'paper,Chapter 1 Week 1 test,1,1',
      'mcq,"$i^{2}$ is equal to",$1$,$-1$,$i$,$-i$,B',
      'short,"Find $|3+4i|$."',
      'step,"$|3+4i|=\\sqrt{3^{2}+4^{2}}$"',
      'step,"$=\\sqrt{25}=5$"',
      'wrong,"$=3+4=7$"',
      '',
      'Before replying, solve every question again and check each correct letter and step.',
      '',
      'CONTENT (chapter, week and topics):',
      ''
    ].join('\n');
  }
  function copyPrompt() {
    var box = q('[data-wt-prompt]');
    function done() { B.toast('Prompt copied. Paste it into your AI tool and add your content.', 'success'); }
    function manual() {
      box.focus(); box.select();
      try { if (document.execCommand('copy')) return done(); } catch (x) { /* fall through */ }
      B.toast('Select the text in the box and copy it.', 'error');
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(box.value).then(done, manual);
    else manual();
  }
  function template() {
    var text = aiPrompt(), rows = text.slice(text.indexOf('EXAMPLE ROWS\n') + 13, text.indexOf('\n\nBefore replying'));
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\uFEFF' + rows.replace(/\n/g, '\r\n') + '\r\n'], { type: 'text/csv;charset=utf-8' }));
    a.download = 'week-test-template.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }
  // Maths preview under each box, drawn by the same renderer the student screen uses (it escapes the text).
  function preview(field) {
    var box = field.wtPreview;
    if (!box) {
      box = field.wtPreview = document.createElement('div');
      box.style.cssText = 'flex-basis:100%;overflow-wrap:anywhere;overflow-x:auto;padding:.15rem .25rem';
      field.insertAdjacentElement('afterend', box);
      if (field.hasAttribute('data-o')) field.parentNode.style.flexWrap = 'wrap';
    }
    var lines = field.value.split('\n').filter(function (x) { return x.trim(); });
    box.innerHTML = window.MathText && /[$\\^_]/.test(field.value) ? lines.map(function (x) { return '<div>' + window.MathText.toHtml(x) + '</div>'; }).join('') : '';
  }

  function list() {
    editing = ''; dirty = false; batch = null;
    q('[data-wt-body]').innerHTML = '<p class="muted">Loading…</p>';
    call('list').then(function (d) {
      classes = d.classes || { '11': d.weeks || {} }; // a server before v12.48 sends weeks only
      all_ = d.papers || [];
      draw();
    }).catch(function (x) { q('[data-wt-body]').innerHTML = ''; B.fail(x, 'Could not load week tests.'); });
  }
  // Cards: class, subject, chapter; then that chapter's weekly tests.
  function draw() {
    var C = window.PaperCards;
    function live(g) { return g.filter(function (p) { return p.status === 'Active'; }).length; }
    function sum(g) { return g.length + ' test(s) · ' + live(g) + ' active'; }
    function ofClass(c) { return all_.filter(function (p) { return String(p.classLevel || 11) === c; }); }
    if (path[0] && !classes[path[0]]) path.length = 0;
    if (path[0]) cls = path[0];
    if (!classes[cls]) cls = Object.keys(classes)[0];
    weeks = classes[cls] || {};
    current = ofClass(cls);
    heading();
    if (!path.length) {
      q('[data-wt-body]').innerHTML = C.grid(Object.keys(classes).map(function (c) {
        return { key: c, title: 'Class ' + c, sub: sum(ofClass(c)) };
      }));
      return;
    }
    var chap = path.length === 3 ? Number(path[2]) : 0;
    var body = C.crumbs(['Class ' + cls, 'Mathematics', 'Chapter ' + path[2]].slice(0, path.length));
    if (path.length === 1) body += C.grid([{ key: 'Mathematics', title: 'Mathematics', sub: sum(current) }]);
    if (path.length === 2) {
      // Every chapter gets a card, also one with no test yet, so missing weeks are easy to see.
      body += C.grid(Object.keys(weeks).map(function (c) {
        var mine = current.filter(function (p) { return Number(p.chapter) === Number(c) && p.status !== 'Archived'; });
        var made = {}; mine.forEach(function (p) { made[p.week] = 1; });
        return { key: c, title: 'Chapter ' + c, sub: weeks[c] + ' week(s) · ' + Object.keys(made).length + ' made · ' + live(mine) + ' active' };
      }));
    }
    var shown = chap ? current.filter(function (p) { return Number(p.chapter) === chap; }) : current;
    var drafts = shown.filter(function (p) { return p.status === 'Draft'; });
    if (chap) {
      var missing = [];
      for (var w = 1; w <= (weeks[chap] || 0); w++) {
        if (!shown.some(function (p) { return Number(p.week) === w && p.status !== 'Archived'; })) missing.push('Week ' + w);
      }
      if (missing.length) body += '<p><strong>No test yet: ' + e(missing.join(', ')) + '.</strong></p>';
      if (drafts.length) body += '<p><button type="button" class="btn btn--quiet btn--sm" data-wt-pickall>Select all drafts</button> ' +
        '<button type="button" class="btn btn--sm" data-wt-publishsel>Publish selected</button> <span class="muted" data-wt-progress></span></p>';
      body += shown.slice().sort(function (a, b) { return a.week - b.week; }).map(function (p) {
        return '<article class="panel" style="margin-bottom:.6rem;display:flex;flex-wrap:wrap;gap:.6rem;justify-content:space-between;align-items:center">' +
          '<label style="display:flex;gap:.6rem;align-items:center;min-width:0">' +
          (p.status === 'Draft' ? '<input type="checkbox" data-wt-pick value="' + e(p.paperId) + '">' : '') +
          '<span style="min-width:0"><strong>' + e(p.title) + '</strong><span class="muted" style="display:block">Week ' + e(p.week) +
          (Number(p.week) > (weeks[chap] || 0) ? ' (this chapter no longer has this week)' : '') + ' · ' + e(p.status) + '</span></span></label><div>' +
          (p.status !== 'Archived' ? '<button type="button" class="btn btn--quiet btn--sm" data-wt-open="' + e(p.paperId) + '">Open</button> ' +
            '<button type="button" class="btn btn--quiet btn--sm" data-wt-archive="' + e(p.paperId) + '">Archive</button>' : '') +
          '</div></article>';
      }).join('');
    } else if (drafts.length && path.length > 1) {
      body += '<p><button type="button" class="btn btn--quiet btn--sm" data-wt-publishall>Publish all drafts of Class ' + e(cls) + ' (' + drafts.length + ')</button> <span class="muted" data-wt-progress></span></p>';
    }
    q('[data-wt-body]').innerHTML = body + '<details class="panel" style="margin-bottom:.6rem"><summary><strong>Make a CSV with an AI tool</strong></summary>' +
        '<p class="muted">Copy this prompt into your AI tool, add your chapter content at the end, and save the reply as a .csv file.</p>' +
        '<textarea class="input" style="width:100%" rows="10" readonly data-wt-prompt>' + e(aiPrompt()) + '</textarea>' +
        '<p><button type="button" class="btn btn--sm" data-wt-copy>Copy prompt</button> <button type="button" class="btn btn--quiet btn--sm" data-wt-template>Download template</button></p></details>' +
        '<div class="panel" style="margin-bottom:.6rem"><strong>Import papers from CSV</strong><p class="muted">One file can hold many papers. You see them first; they are saved as drafts.</p>' +
        '<input type="file" accept=".csv,text/csv" data-wt-bulk style="max-width:100%"></div>' +
        '<p><button type="button" class="btn btn--sm" data-wt-new>New week test</button></p>';
  }

  function heading() {
    var el = host.querySelector('[data-wt-sub]');
    if (el) el.textContent = 'Class ' + cls + ' Mathematics. 30 marks, 40 minutes, auto-checked.';
  }
  // A stored paper in the shape the save call takes.
  function asInput(paper) {
    var qs = paper.questionsJson || [];
    function steps(section) {
      return qs.filter(function (x) { return x.section === section; }).map(function (x) {
        return { text: x.text, correct: (x.steps || []).filter(function (s) { return !s.distractor; }).map(function (s) { return s.text; }),
          wrong: (x.steps || []).filter(function (s) { return s.distractor; }).map(function (s) { return s.text; }) };
      });
    }
    return { paperId: paper.paperId, publish: true, classLevel: paper.classLevel, chapter: paper.chapter, week: paper.week, title: paper.title,
      mcqs: qs.filter(function (x) { return x.section === 'A'; }).map(function (x) { return { text: x.text, options: x.options, correctIndex: x.correctIndex }; }),
      shorts: steps('B'), longs: steps('C') };
  }
  function publishSelected(button, given) {
    var ids = given || all('[data-wt-pick]:checked').map(function (x) { return x.value; });
    if (!ids.length) return B.toast('Tick the drafts first.', 'error');
    if (!window.confirm('Publish ' + ids.length + ' test(s) to students?')) return;
    var done = 0, failed = [], note = q('[data-wt-progress]');
    button.disabled = true;
    ids.reduce(function (chain, id) {
      return chain.then(function () {
        note.textContent = 'Publishing ' + (done + failed.length + 1) + ' of ' + ids.length + '…';
        return call('get', { paperId: id }).then(function (d) { return call('save', { paper: asInput(d.paper) }); })
          .then(function () { done++; })
          .catch(function (x) { failed.push((x && x.message) || 'please try again.'); });
      });
    }, Promise.resolve()).then(function () {
      B.toast(done + ' published' + (failed.length ? ', ' + failed.length + ' not published: ' + failed[0] : '') + '.', failed.length ? 'error' : 'success');
      list();
    });
  }

  function form(paper, attempts) {
    if (paper && paper.classLevel) { cls = String(paper.classLevel); weeks = classes[cls] || weeks; heading(); }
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
      '<p><strong>Class ' + e(cls) + ' Mathematics</strong></p>' +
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
    else if (path.length === 3) chapter.value = path[2];
    fill();
    if (paper) week.value = String(paper.week);
    chapter.addEventListener('change', fill);
    all('[data-t],[data-o],[data-good],[data-bad]').forEach(preview);
    var picker = q('[data-wt-file]');
    if (picker) picker.addEventListener('change', function () {
      var file = picker.files[0];
      if (!dirty || window.confirm('Replace the questions in the form with the file?')) importOne(file);
      picker.value = '';
    });
  }

  function collect(publish) {
    function split(v) { return v.split('\n').map(function (x) { return x.trim(); }).filter(Boolean); }
    function stepQ(box) { return { text: box.querySelector('[data-t]').value, correct: split(box.querySelector('[data-good]').value), wrong: split(box.querySelector('[data-bad]').value) }; }
    return {
      paperId: editing, publish: publish, classLevel: cls, chapter: q('[data-wt="chapter"]').value, week: q('[data-wt="week"]').value, title: q('[data-wt="title"]').value,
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
    if (t.getAttribute('data-act') === 'pc-card') { path.push(t.getAttribute('data-key')); return draw(); }
    if (t.getAttribute('data-act') === 'pc-up') { path.length = Number(t.getAttribute('data-depth')); return draw(); }
    if (t.hasAttribute('data-wt-publishall')) return publishSelected(t, current.filter(function (p) { return p.status === 'Draft'; }).map(function (p) { return p.paperId; }));
    if (t.hasAttribute('data-wt-new')) return form(null, 0);
    if (t.hasAttribute('data-wt-pickall')) return all('[data-wt-pick]').forEach(function (x) { x.checked = true; });
    if (t.hasAttribute('data-wt-publishsel')) return publishSelected(t);
    if (t.hasAttribute('data-wt-template')) return template();
    if (t.hasAttribute('data-wt-copy')) return copyPrompt();
    if (t.hasAttribute('data-wt-bulksave')) return saveBatch(t);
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
    host.innerHTML = '<header class="head"><div><h1 class="head__title">Week tests</h1><p class="head__sub" data-wt-sub>30 marks, 40 minutes, auto-checked.</p></div></header><div data-wt-body></div>';
    host.addEventListener('click', click);
    host.addEventListener('input', function (ev) {
      if (ev.target.type !== 'file' && !ev.target.matches('[data-wt-pick]')) dirty = true;
      if (ev.target.matches('[data-t],[data-o],[data-good],[data-bad]')) preview(ev.target);
    });
    host.addEventListener('change', function (ev) {
      if (!ev.target.matches('[data-wt-bulk]')) return;
      var file = ev.target.files[0];
      ev.target.value = '';
      importMany(file);
    });
    return host;
  }

  if (admin) {
    var nav = document.querySelector('.side__nav'), main = document.querySelector('.main');
    if (!nav || !main) return;
    var btn = document.createElement('button');
    btn.className = 'side__item'; btn.type = 'button'; btn.dataset.view = 'weektests';
    btn.innerHTML = '<svg viewBox="0 0 24 24" stroke-width="2" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M5 5h14v15H5zM5 10h14M9 3v4M15 3v4M9 15l2 2 4-4"/></svg><span>Week tests</span>';
    btn.dataset.whaStaffNav = 'Week tests';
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
      call('list').then(function () { open.hidden = false; }).catch(function () { /* not a Class 9 or 11 Maths teacher */ });
    };
    new MutationObserver(check).observe(app, { attributes: true, attributeFilter: ['hidden'] });
    check();
  }
})();
