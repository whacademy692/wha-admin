/* boss-edit.js - shared by the admin and teacher Boss paper builders.
   1) Keeps question ids, step ids, step order and scenario text when a saved paper is edited.
   2) Locks the structure of board-pattern papers (loaded from SQL): wording and answers only.
   3) CSV import: fills the builder. Nothing is saved until the person presses Save. */
(function () {
  'use strict';
  var api = null, board = false;
  var NOTE = 'Board-pattern paper: you can change the title, wording, options, correct answers and steps. Questions, marks, class and chapter stay fixed.';
  var $ = function (s) { return document.querySelector(s); };

  /* ---- stored question <-> builder question ---- */
  // Stored steps may be shuffled; the builder's rule is "top to bottom = correct order".
  function orderSteps(q) {
    var steps = (q.steps || []).slice(), order = q.correctOrder || [];
    function rank(s) { var i = order.indexOf(s.sId); return s.distractor ? 2000 : (i < 0 ? 1000 : i); }
    return steps.map(function (s, i) { return [s, rank(s), i]; })
      .sort(function (x, y) { return x[1] - y[1] || x[2] - y[2]; })
      .map(function (x) { return { sId: x[0].sId, text: String(x[0].text || ''), distractor: !!x[0].distractor }; });
  }
  function fromStored(q, b) {
    b.qId = q.qId;
    if (typeof q.split === 'string') b.split = q.split;
    if (b.type === 'steps' && q.steps && q.steps.length) b.steps = orderSteps(q);
    return b;
  }
  function toPayload(q, out) {
    if (q.qId) out.qId = q.qId;
    if (typeof q.split === 'string') out.split = q.split.trim();
    if (q.type === 'steps') {
      var kept = (q.steps || []).filter(function (s) { return String(s.text).trim() !== ''; });
      out.steps.forEach(function (s, i) { if (kept[i] && kept[i].sId) s.sId = kept[i].sId; });
    }
    return out;
  }

  /* ---- board-paper lock ---- */
  var LOCKED = ['#ba-level', '#ba-class', '#ba-subject', '#ba-chapter'];
  function lock(on, total) {
    board = !!on;
    var form = $('#ba-form');
    if (!form) return;
    form.classList.toggle('is-board', board);
    LOCKED.forEach(function (s) { if ($(s)) $(s).disabled = board; });
    var note = $('#ba-board-note');
    if (note) {
      note.hidden = !board;
      note.textContent = NOTE + (total ? ' The paper is out of ' + total + ' marks; the count below the form adds both OR choices.' : '');
    }
    var box = $('#ba-csv');
    if (box) box.hidden = board;
  }
  // Called after every redraw of the question list.
  function afterRender(list, host) {
    if (!host) return;
    Array.prototype.forEach.call(host.querySelectorAll('.q-card'), function (card) {
      var q = list[Number(card.getAttribute('data-idx'))];
      if (!q) return;
      if (typeof q.split === 'string') {
        var wrap = document.createElement('label');
        wrap.className = 'ba-split';
        wrap.appendChild(document.createTextNode('Scenario or table shown above this question'));
        var area = document.createElement('textarea');
        area.className = 'input'; area.rows = 3; area.value = q.split;
        area.addEventListener('input', function () { q.split = area.value; });
        wrap.appendChild(area);
        card.insertBefore(wrap, card.querySelector('.q-text'));
      }
      if (board) {
        Array.prototype.forEach.call(card.querySelectorAll('[data-field="marks"],[data-field="grading-mode"],[data-field="ordered"],[data-field="perStep"],[data-field="penalty"],[data-field="maxLines"]'),
          function (el) { el.disabled = true; });
      }
    });
  }

  /* ---- CSV import ----
     CSV RULES: parseCsv and aiPrompt() both read RULES. Change them together so the prompt never goes out of date. */
  var RULES = {
    header: 'type,text,a,b,c,d,correct,marks',
    maxBytes: 512 * 1024, maxQuestions: 100, maxSteps: 14,
    marks: { mcq: 1, short: 4, long: 10, steps: 8 },
    length: { question: 2000, option: 500, step: 1000 }
  };
  var BLOCKED = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]|<\/?(script|iframe|frame|img|image|svg|math|object|embed|link|style|meta|base|form|input|button|textarea|video|audio|source)(?=[\s\/>]|$)|<a\s+[a-z-]+\s*=|<\/a>|<[a-z][^<>]*[\s\/]on[a-z]+\s*=|<!--|javascript\s*:|vbscript\s*:|data\s*:\s*text\/html|\\(href|url|includegraphics|html[A-Za-z]*|def|gdef|edef|xdef|let|newcommand|renewcommand|providecommand|csname)(?![A-Za-z])/i;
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
  function parseCsv(text) {
    var rows = csvRows(text);
    if (String(rows[0][0]).trim().toLowerCase() !== 'type') throw new Error('The first row must be: ' + RULES.header);
    var out = [], current = null, currentLine = 0;
    function fail(line, why) { throw new Error('Row ' + line + ': ' + why); }
    function close() {
      if (!current) return;
      if (current.steps.length) {
        if (!current.steps.some(function (s) { return !s.distractor; })) fail(currentLine, 'this question has wrong rows but no step row.');
        if (current.type !== 'steps') {
          current.type = 'steps';
          if (!current.ownMarks) current.marks = RULES.marks.steps;
          delete current.maxLines;
        }
        current.grading = { mode: 'auto' };
      } else if (current.type === 'steps') fail(currentLine, 'a steps question needs step rows under it.');
      else delete current.steps;
      delete current.ownMarks; current = null;
    }
    rows.slice(1).forEach(function (r, i) {
      var line = i + 2, v = r.map(function (x) { return String(x).replace(/\s+/g, ' ').trim(); });
      if (!v.join('')) return;
      var type = v[0].toLowerCase(), value = v[1] || '';
      if (v.some(function (x) { return BLOCKED.test(x); })) fail(line, 'has HTML, a link or a command that is not allowed.');
      v.forEach(function (x) {
        if (/\$\$|\\\(|\\\[/.test(x)) fail(line, 'use single $...$ for maths.');
        if ((x.replace(/\\\$/g, '').split('$').length - 1) % 2) fail(line, 'a $ sign is not closed.');
      });
      if (!value) fail(line, 'the text is empty.');
      if (type === 'step' || type === 'wrong') {
        if (!current || current.type === 'mcq') fail(line, 'a ' + type + ' row must come under a short, long or steps question.');
        if (value.length > RULES.length.step) fail(line, 'the step is too long.');
        if (current.steps.length >= RULES.maxSteps) fail(line, 'a question takes at most ' + RULES.maxSteps + ' step and wrong rows.');
        if (current.steps.some(function (s) { return s.text === value; })) fail(line, 'this step is written twice.');
        current.steps.push({ text: value, distractor: type === 'wrong' });
        return;
      }
      if (type !== 'mcq' && type !== 'short' && type !== 'long' && type !== 'steps') fail(line, 'type must be mcq, short, long, steps, step or wrong.');
      close();
      if (value.length > RULES.length.question) fail(line, 'the question is too long.');
      var marks = v[7] ? Number(v[7]) : RULES.marks[type];
      if (!(marks > 0 && marks <= 100)) fail(line, 'marks must be a number above 0.');
      var q = { type: type, text: value, marks: marks };
      if (type === 'mcq') {
        var right = 'ABCD'.indexOf((v[6] || '').toUpperCase());
        if ((v[6] || '').length !== 1 || right < 0) fail(line, 'the correct column must be A, B, C or D.');
        q.options = [v[2], v[3], v[4], v[5]];
        if (!q.options.every(Boolean)) fail(line, 'an MCQ needs four options.');
        if (q.options.some(function (o) { return o.length > RULES.length.option; })) fail(line, 'an option is too long.');
        q.correctIndex = right;
      }
      out.push(q);
      if (out.length > RULES.maxQuestions) fail(line, 'a paper takes at most ' + RULES.maxQuestions + ' questions.');
      if (type !== 'mcq') { q.steps = []; q.maxLines = type === 'long' ? 10 : 4; q.ownMarks = !!v[7]; current = q; currentLine = line; }
    });
    close();
    if (!out.length) throw new Error('No questions were found in the file.');
    return out;
  }
  var EXAMPLE = [
    RULES.header,
    'mcq,"$i^{2}$ is equal to",$1$,$-1$,$i$,$-i$,B,1',
    'short,"Find $|3+4i|$.",,,,,,3',
    'step,"$|3+4i|=\\sqrt{3^{2}+4^{2}}$"',
    'step,"$=\\sqrt{25}=5$"',
    'wrong,"$=3+4=7$"',
    'long,"Explain why $i^{4}=1$.",,,,,,6'
  ];
  function aiPrompt() {
    var m = RULES.marks, len = RULES.length;
    return [
      'Make one exam paper as a CSV file, using only the content I give you at the end.',
      'Reply with the CSV inside one code block and nothing else.',
      '',
      'FORMAT',
      '- First row exactly: ' + RULES.header,
      '- Comma separated, UTF-8. Put a cell in double quotes when it has a comma or a quote; write a quote inside it twice.',
      '- type is one of: mcq, short, long, steps, step, wrong.',
      '- mcq row: text = question, a b c d = four different options, correct = A, B, C or D.',
      '- short or long row with nothing under it: the student writes the answer.',
      '- short, long or steps row followed by step rows (correct steps, in order) and wrong rows (look-alike mistakes): the student arranges the steps and deletes the wrong ones. A steps row must have step rows.',
      '- marks column: marks of the question. Empty means mcq ' + m.mcq + ', short ' + m.short + ', long ' + m.long + ', steps ' + m.steps + '. Put it in the 8th column.',
      '',
      'LIMITS',
      '- At most ' + RULES.maxQuestions + ' questions, ' + RULES.maxSteps + ' step and wrong rows per question, no step written twice.',
      '- Longest cell: question ' + len.question + ', option ' + len.option + ', step ' + len.step + ' characters.',
      '- Each step must follow from the one before, so that only ONE order is correct.',
      '',
      'MATHS',
      '- Write all maths between single dollar signs. Never use $$, \\( or \\[.',
      '- Plain text and maths only: no HTML, links, images, \\href, \\url, \\def or \\newcommand.',
      '',
      'EXAMPLE ROWS'
    ].concat(EXAMPLE, ['', 'Before replying, solve every question again and check each correct letter and step.', '',
      'MY REQUIREMENTS (class, subject, chapter, number of each type, difficulty) AND CONTENT:', '']).join('\n');
  }

  function readFile(file) {
    if (!file) return;
    if (board) return api.toast('A board-pattern paper cannot take a CSV. Press "Cancel / new paper" first.', 'bad');
    if (!/\.csv$/i.test(file.name)) return api.toast('Choose a .csv file. In Excel use Save As: CSV UTF-8.', 'bad');
    if (file.size > RULES.maxBytes) return api.toast('The file is too big (limit 512 KB).', 'bad');
    var reader = new FileReader();
    reader.onload = function () {
      var list;
      try {
        var text;
        try { text = new TextDecoder('utf-8', { fatal: true }).decode(reader.result); }
        catch (x) { throw new Error('The file is not UTF-8 text. In Excel use Save As: CSV UTF-8.'); }
        list = parseCsv(text);
      } catch (x) { return api.toast(x.message, 'bad'); }
      if (api.count() && !window.confirm('Replace the ' + api.count() + ' question(s) in the form with ' + list.length + ' from the file?')) return;
      api.load(list);
      api.toast(list.length + ' questions imported. Check them, fill the title, then save.', 'ok');
    };
    reader.readAsArrayBuffer(file);
  }
  function copy(box) {
    function done() { api.toast('Prompt copied. Paste it into your AI tool and add your content.', 'ok'); }
    function manual() {
      box.focus(); box.select();
      try { if (document.execCommand('copy')) return done(); } catch (x) { /* fall through */ }
      api.toast('Select the text in the box and copy it.', 'bad');
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(box.value).then(done, manual);
    else manual();
  }
  function download() {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\uFEFF' + EXAMPLE.join('\r\n') + '\r\n'], { type: 'text/csv;charset=utf-8' }));
    a.download = 'boss-paper-template.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }

  // api: { toast(msg, kind), count(), load(storedQuestions) }
  function init(builderApi) {
    api = builderApi;
    var form = $('#ba-form');
    if (!form || $('#ba-csv')) return;
    var style = document.createElement('style');
    style.textContent = '#ba-form.is-board [data-act="rm-q"],#ba-form.is-board [data-act="add-opt"],#ba-form.is-board [data-act="rm-opt"],' +
      '#ba-form.is-board #ba-add-mcq,#ba-form.is-board #ba-add-short,#ba-form.is-board #ba-add-long,#ba-form.is-board #ba-add-steps{display:none!important}' +
      '.ba-split{display:block;margin:.4rem 0;font-size:.8125rem}.ba-split textarea{width:100%}' +
      '#ba-csv,#ba-board-note{border:1px solid var(--line);border-radius:10px;padding:.6rem .8rem;margin:0 0 .8rem}';
    document.head.appendChild(style);
    var note = document.createElement('div');
    note.id = 'ba-board-note'; note.hidden = true;
    note.textContent = NOTE;
    var box = document.createElement('div');
    box.id = 'ba-csv';
    box.innerHTML = '<details><summary><strong>Import questions from CSV</strong></summary>' +
      '<p class="muted">Copy the prompt into an AI tool, save its reply as a .csv file and choose it here. The questions fill this form; nothing is saved until you press Save.</p>' +
      '<textarea class="input" style="width:100%" rows="8" readonly></textarea>' +
      '<p><button type="button" class="btn btn--sm" data-csv="copy">Copy prompt</button> <button type="button" class="btn btn--quiet btn--sm" data-csv="template">Download template</button></p>' +
      '<input type="file" accept=".csv,text/csv" style="max-width:100%"></details>';
    var prompt = box.querySelector('textarea');
    prompt.value = aiPrompt();
    box.querySelector('[data-csv="copy"]').addEventListener('click', function () { copy(prompt); });
    box.querySelector('[data-csv="template"]').addEventListener('click', download);
    box.querySelector('input[type="file"]').addEventListener('change', function (ev) {
      readFile(ev.target.files[0]); ev.target.value = '';
    });
    form.insertBefore(note, form.firstElementChild);
    form.insertBefore(box, note.nextSibling);
  }

  window.WHABossEdit = { init: init, lock: lock, afterRender: afterRender, fromStored: fromStored, toPayload: toPayload, parseCsv: parseCsv, example: EXAMPLE };
})();
