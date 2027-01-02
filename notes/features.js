/* Teacher tools around the notes: sticky lecture bar, jump buttons, reference cards, side notes,
   themes, graph tools, PDF buttons. Runs after notes.js; everything stays in this browser. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var NS = 'http://www.w3.org/2000/svg';
  var body = document.body, main = $('main-content');
  function get(k, d) { try { var v = localStorage.getItem('wha:tn:' + k); return v === null ? d : v; } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem('wha:tn:' + k, v); } catch (e) { /* storage full or private */ } }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }
  function btn(cls, text, fn) { var b = el('button', cls, text); b.type = 'button'; if (fn) b.addEventListener('click', fn); return b; }
  /* Chapter 1 keeps its old keys, so notes saved before the switcher are still found; other chapters are prefixed. */
  function page() { return (window.WHAChapter && window.WHAChapter.n > 1 ? window.WHAChapter.key + '/' : '') + (location.hash.slice(1) || 'exam'); }

  /* ---------- back to the dashboard the teacher came from ---------- */
  var teacher = false; try { teacher = !!sessionStorage.getItem('wha:teacher_token'); } catch (e) { /* ignore */ }
  $('back').href = teacher ? '../teacher.html' : '../index.html';

  /* ---------- themes ---------- */
  var THEMES = ['indigo', 'teal', 'plum', 'sand'];
  function theme(t) { if (THEMES.indexOf(t) < 0) t = 'indigo'; document.documentElement.setAttribute('data-theme', t); $('theme').title = 'Theme: ' + t + ' (press to change)'; set('theme', t); }
  $('theme').addEventListener('click', function () { theme(THEMES[(THEMES.indexOf(get('theme', 'indigo')) + 1) % THEMES.length]); });
  theme(get('theme', 'indigo'));

  /* ---------- sticky slim bar ---------- */
  var bar = $('stick'), heroText = '';
  function stick() {
    var h = main.querySelector('.hero');
    var on = !!h && h.getBoundingClientRect().bottom < 66;
    if (on) bar.textContent = heroText;
    bar.hidden = !on;
  }
  window.addEventListener('scroll', stick, { passive: true });

  /* ---------- per page set-up ---------- */
  function jumpTo(node) {
    var y = node.getBoundingClientRect().top + window.scrollY - 112;
    window.scrollTo(0, y);
  }
  function jumps(hero) {
    var list = [], seen = {};
    function add(label, node) { if (node && !seen[label]) { seen[label] = 1; list.push([label, node]); } }
    add('Terms', main.querySelector('.terms'));
    add('Theory', main.querySelector('article.theory') || main.querySelector('.need'));
    add('Tips', main.querySelector('.tricks'));
    add('Common mistakes', main.querySelector('.mistakes'));
    Array.prototype.forEach.call(main.querySelectorAll('.ex-head h2'), function (h) { add(h.textContent.split(':')[0], h); });
    add('Ask the class', main.querySelector('.check'));
    if (list.length < 2) return;
    var nav = el('nav', 'jumps'); nav.setAttribute('aria-label', 'On this page');
    list.forEach(function (x) { nav.appendChild(btn('jump' + (/^Ex|^Review/.test(x[0]) ? ' ex' : x[0] === 'Tips' ? ' tip' : ''), x[0], function () { jumpTo(x[1]); })); });
    hero.after(nav);
  }
  function lecturePdf() { window.WHANotesPdf.open(); }
  $('dlpdf').addEventListener('click', lecturePdf);

  /* ---------- pages: the same lecture cut into numbered pages (also the PDF pages) ---------- */
  var pages = [], cur = 0;
  function weight(n) { return (n.textContent || '').length + 500 * n.querySelectorAll('svg:not(.katex svg),.viz,img').length + 60 * n.querySelectorAll('.qa-item').length; }
  function splitTheory(art) {
    var kids = Array.prototype.slice.call(art.children), groups = [[]], w = 0;
    kids.forEach(function (k) {
      var kw = weight(k), head = /^H[23]$/.test(k.tagName);
      var prev = groups[groups.length - 1], last = prev[prev.length - 1];
      if (prev.length && !(last && /^H[23]$/.test(last.tagName)) && ((head && w > 500) || w + kw > 1300)) { groups.push([]); w = 0; }
      groups[groups.length - 1].push(k); w += kw;
    });
    var at = art;
    groups.slice(1).forEach(function (g) {
      var c = art.cloneNode(false); c.removeAttribute('id'); g.forEach(function (k) { c.appendChild(k); }); at.after(c); at = c;
    });
  }
  function keyOf(nodes) {
    for (var i = 0; i < nodes.length; i++) { var n = nodes[i]; if (n.id) return n.id; }
    var c = nodes[0].cloneNode(true);                  /* class questions were renumbered: the key keeps the old numbers */
    Array.prototype.forEach.call(c.querySelectorAll('span[data-n]'), function (s) { var t = s.firstChild; if (t && t.nodeType === 3) t.nodeValue = t.nodeValue.replace(/^\d+\./, s.getAttribute('data-n') + '.'); });
    return (c.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40);
  }
  function makeSheet(parent, nodes) {
    var d = el('div', 'sheet'); parent.insertBefore(d, nodes[0]); nodes.forEach(function (n) { d.appendChild(n); });
    d.setAttribute('data-key', keyOf(nodes));
    d.id = 'sh-' + d.getAttribute('data-key').replace(/[^A-Za-z0-9_-]+/g, '-');
    return d;
  }
  function paginate() {
    Array.prototype.forEach.call(main.querySelectorAll(':scope > article.theory'), splitTheory);
    var group = [], w = 0, intro = true;
    function flush() { if (group.length) { makeSheet(main, group); group = []; w = 0; } }
    Array.prototype.slice.call(main.children).forEach(function (k) {
      if (k.matches('details.set')) {
        flush(); k.open = true;
        Array.prototype.slice.call(k.querySelectorAll(':scope > article')).forEach(function (a) { makeSheet(k, [a]); });
        return;
      }
      var solo = k.matches('article.q, article.theory, .card.terms, .card.check');
      var starts = k.matches('article, .ex-head, .card.terms, .card.need, .card.mistakes, .card.tricks');
      if (intro && (starts || solo)) { flush(); intro = false; }
      if (k.matches('.ex-head')) { flush(); group.push(k); return; }
      if (solo) {
        if (group.length && !(group.length === 1 && group[0].matches('.ex-head'))) flush();
        group.push(k); flush(); return;
      }
      if (!intro && group.length && w + weight(k) > 1100) flush();
      group.push(k); w += weight(k);
    });
    flush();
    pages = Array.prototype.slice.call(main.querySelectorAll('.sheet'));
    pages.forEach(function (p, i) { p.appendChild(el('div', 'sheetfoot', 'Page ' + (i + 1) + ' of ' + pages.length)); });
    cur = 0; mode(get('paged', '') === '1');
  }
  var pager2 = $('pnav');
  function show(i) {
    if (!pages.length) return;
    cur = Math.max(0, Math.min(pages.length - 1, i));
    pages.forEach(function (p, k) { p.classList.toggle('on', k === cur); });
    var d = pages[cur].closest('details'); if (d) d.open = true;
    $('pnum').textContent = 'Page ' + (cur + 1) + ' / ' + pages.length;
    loadNotes(); window.dispatchEvent(new Event('resize'));
  }
  function mode(on) {
    body.classList.toggle('paged', on); $('pagemode').setAttribute('aria-pressed', on ? 'true' : 'false'); set('paged', on ? '1' : '');
    pager2.hidden = !on;
    if (on) { window.scrollTo(0, 0); show(cur); } else { pages.forEach(function (p) { p.classList.remove('on'); }); if (pages[cur]) loadNotes(); window.dispatchEvent(new Event('resize')); }
  }
  function inView() {                               /* continuous scroll: the page the teacher is looking at */
    if (body.classList.contains('paged') || !pages.length) return;
    var best = 0;
    pages.forEach(function (p, i) { var r = p.getBoundingClientRect(); if (r.height && r.top < window.innerHeight * 0.45) best = i; });
    if (best !== cur) { cur = best; loadNotes(); }
  }
  window.addEventListener('scroll', inView, { passive: true });
  $('pagemode').addEventListener('click', function () { mode(!body.classList.contains('paged')); });
  $('pprev').addEventListener('click', function () { window.scrollTo(0, 0); show(cur - 1); });
  $('pnext').addEventListener('click', function () { window.scrollTo(0, 0); show(cur + 1); });
  document.addEventListener('keydown', function (e) {
    if (!body.classList.contains('paged') || (e.target.closest && e.target.closest('input,textarea,select,[contenteditable="true"]'))) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); window.scrollTo(0, 0); show(cur + 1); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); window.scrollTo(0, 0); show(cur - 1); }
  });
  /* for the PDF: every page of the lecture (or of one test) with the side notes written on it */
  window.WHACurrentPage = function () { return cur; };
  window.WHASheets = function (within) {
    var lec = page();
    return pages.filter(function (p) { return !within || within.contains(p); }).map(function (p) {
      var id = lec + '|' + p.getAttribute('data-key'), ink = [];
      try { ink = JSON.parse(get('ink:' + id, '[]')); } catch (e) { ink = []; }
      return { el: p, number: pages.indexOf(p) + 1, total: pages.length, text: get('note:' + id, '').replace(/\s+$/, ''), runs: noteRuns(id), strokes: ink, width: +get('nw', 360), lineHeight: linesOn() ? 36 : 28.8 };
    });
  };
  /* a working line that is still wider than its box gets smaller letters: never a sideways scroll bar */
  /* nothing may scroll sideways: a maths line, table or option that is too wide is made smaller until it fits */
  function fit(box, min) {
    box.style.fontSize = '';
    if (!box.clientWidth || box.scrollWidth <= box.clientWidth + 1) return;
    var size = 1;
    for (var n = 0; n < 7 && size > min && box.scrollWidth > box.clientWidth + 1; n++) {
      size = Math.max(min, size * Math.max(0.75, box.clientWidth / box.scrollWidth) * 0.98);
      box.style.fontSize = size + 'em';
    }
  }
  function fitWide(within) {
    var root = within && within.nodeType === 1 ? within : main, view = root.ownerDocument.defaultView;
    Array.prototype.forEach.call(root.querySelectorAll('.kx, .tw, .table-wrap, .opt'), function (k) {
      if (!k.closest('li.step')) fit(k, 0.55);
    });
    /* a long formula inside a sentence or a table cell */
    Array.prototype.forEach.call(root.querySelectorAll('.katex'), function (k) {
      if (k.closest('li.step, .kx, .opt')) return;
      var holder = k.parentElement; while (holder && holder !== root && view.getComputedStyle(holder).display === 'inline') holder = holder.parentElement;
      k.style.fontSize = '';
      if (!holder || !holder.clientWidth) return;
      var room = holder.clientWidth - 8, need = k.getBoundingClientRect().width, html = k.querySelector('.katex-html');
      if (html) need = Math.max(need, Array.prototype.reduce.call(html.querySelectorAll(':scope > .base'), function (t, b) { return t + b.getBoundingClientRect().width; }, 0));
      if (need > room && room > 0) k.style.fontSize = Math.max(0.45, room / need) * 1.21 * 0.98 + 'em';
    });
  }
  window.WHAFit = fitWide;
  window.addEventListener('resize', function () { setTimeout(fitWide, 60); });   /* the event argument is not a root: fitWide ignores it */
  /* refit only the card that was touched: refitting a whole 200-question page made every click slow */
  function refit(target, wait) {
    var card = target && target.closest && main.contains(target) ? target.closest('.mcq, article, details.set') : null;
    setTimeout(function () { fitWide(card && card.isConnected ? card : null); }, wait);
  }
  document.addEventListener('toggle', function (e) { refit(e.target, 30); }, true);
  document.addEventListener('click', function (e) { refit(e.target, 80); });

  function setup() {
    var hero = main.querySelector('.hero');
    bar.hidden = true;
    if (!hero) return;
    var tag = hero.querySelector('span'), h1 = hero.querySelector('h1');
    heroText = (tag ? tag.textContent.split('·')[0].trim() + ' · ' : '') + (h1 ? h1.textContent : '');
    var dl = btn('jump pdf', '⬇ Download PDF', lecturePdf);
    hero.appendChild(dl);
    jumps(hero);
    /* "why" lines become reference cards beside the working */
    Array.prototype.forEach.call(main.querySelectorAll('li.step'), function (li) {
      var why = li.querySelectorAll(':scope > .why'); if (!why.length) return;
      var box = el('aside', 'refs');
      Array.prototype.forEach.call(why, function (w) { box.appendChild(w); });
      li.appendChild(box);
    });
    /* each scenario test gets its own question paper PDF */
    Array.prototype.forEach.call(main.querySelectorAll('details.set'), function (set_) {
      var b = btn('btn ghost setpdf', '⬇ PDF of this test (questions only)', function () { window.WHANotesPdf.test(set_, b); });
      set_.querySelector('summary').after(b);
    });
    Array.prototype.forEach.call(main.querySelectorAll('.viz-svg, svg[data-graph]'), graphTools);
    paginate();
    loadNotes();
    setTimeout(fitWide, 50);
    stick();
  }

  /* ---------- graph tools: zoom, move, and lines drawn by press, drag and release ---------- */
  var lastGraph = null;
  function graphTools(svg) {
    if (svg.__tools || svg.closest('.katex') || svg.hasAttribute('data-cam')) return;
    var base = svg.viewBox.baseVal; if (!base || !base.width) return;
    svg.__tools = true;
    var home = [base.x, base.y, base.width, base.height], vb = home.slice(), mode = false, start = null, live = null, lines = [];
    var layer = document.createElementNS(NS, 'g'); layer.setAttribute('class', 'mylines'); svg.appendChild(layer);
    var wrap = el('div', 'gwrap'), tools = el('div', 'gtools');
    svg.parentNode.insertBefore(wrap, svg); wrap.appendChild(tools); wrap.appendChild(svg);
    function view() { svg.setAttribute('viewBox', vb.join(' ')); }
    function zoom(f) {
      var w = Math.min(home[2] * 2, Math.max(home[2] / 6, vb[2] * f)), h = w * home[3] / home[2];
      vb = [vb[0] + (vb[2] - w) / 2, vb[1] + (vb[3] - h) / 2, w, h]; view();
    }
    function move(dx, dy) { vb[0] += dx * vb[2] / 6; vb[1] += dy * vb[3] / 6; view(); }
    function add(tag, at) { var n = document.createElementNS(NS, tag); for (var k in at) n.setAttribute(k, at[k]); layer.appendChild(n); return n; }
    function undo() { var g = lines.pop(); if (g) g.remove(); }
    function tool(label, name, fn) { var b = btn('gb', label, fn); b.title = name; b.setAttribute('aria-label', name); tools.appendChild(b); return b; }
    var lineBtn = tool('╱', 'Draw a line: press, drag and release', function () { mode = !mode; lineBtn.setAttribute('aria-pressed', mode ? 'true' : 'false'); svg.classList.toggle('drawing', mode); lastGraph = api; });
    tool('↶', 'Undo the last line (Ctrl+Z)', undo);
    tool('＋', 'Zoom in', function () { zoom(0.8); }); tool('－', 'Zoom out', function () { zoom(1.25); });
    tool('←', 'Move left', function () { move(-1, 0); }); tool('→', 'Move right', function () { move(1, 0); });
    tool('↑', 'Move up', function () { move(0, -1); }); tool('↓', 'Move down', function () { move(0, 1); });
    tool('⟲', 'Start again: remove my lines and show the first view', function () { while (lines.length) undo(); vb = home.slice(); view(); });
    var api = { undo: undo };
    function at(e) {                                  /* the pointer in graph units, held inside the graph */
      var m = svg.getScreenCTM(), r = svg.getBoundingClientRect();
      var x = Math.max(r.left, Math.min(r.right, e.clientX)), y = Math.max(r.top, Math.min(r.bottom, e.clientY));
      return new DOMPoint(x, y).matrixTransform(m.inverse());
    }
    wrap.addEventListener('pointerdown', function (e) {
      if (!mode || !svg.contains(e.target)) return;
      e.stopPropagation(); e.preventDefault(); lastGraph = api;
      try { wrap.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ }
      start = at(e); var r = vb[2] / 110;
      live = add('g', {});
      var seg = document.createElementNS(NS, 'line'), a = document.createElementNS(NS, 'circle'), b = document.createElementNS(NS, 'circle');
      [[seg, { x1: start.x, y1: start.y, x2: start.x, y2: start.y, stroke: '#c2410c', 'stroke-width': r * 0.8, 'stroke-linecap': 'round' }], [a, { cx: start.x, cy: start.y, r: r, fill: '#c2410c' }], [b, { cx: start.x, cy: start.y, r: r, fill: '#c2410c' }]].forEach(function (x) {
        for (var k in x[1]) x[0].setAttribute(k, x[1][k]); live.appendChild(x[0]);
      });
    }, true);
    wrap.addEventListener('pointermove', function (e) {
      if (!live) return;
      var p = at(e); live.firstChild.setAttribute('x2', p.x); live.firstChild.setAttribute('y2', p.y);
      live.lastChild.setAttribute('cx', p.x); live.lastChild.setAttribute('cy', p.y);
    });
    function end(e) {
      if (!live) return;
      var p = at(e);
      if (Math.abs(p.x - start.x) + Math.abs(p.y - start.y) < vb[2] / 60) live.remove(); else lines.push(live);
      live = null;
    }
    wrap.addEventListener('pointerup', end); wrap.addEventListener('pointercancel', end);
  }
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && lastGraph && !(e.target.closest && e.target.closest('input,textarea,[contenteditable="true"]'))) { e.preventDefault(); e.stopImmediatePropagation(); lastGraph.undo(); }
  }, true);

  /* ---------- side notes ---------- */
  var panel = $('notes'), pad = $('pad'), cv = $('draw'), drawOn = false, current = null, saved = [];
  var Rich = window.WHARich, BASE = { b: 0, i: 0, u: 0, c: '#0f172a' };
  /* "note:" stays plain text as before; "noteh:" adds colour and bold/italic/underline on top of the same words */
  function noteRuns(id) {
    var text = get('note:' + id, '');
    try { var r = JSON.parse(get('noteh:' + id, '')); if (r && Rich.plain(r) === text) return r; } catch (e) { /* older note: plain */ }
    return Rich.fromPlain(text, BASE);
  }
  function saveNote() {
    var runs = Rich.parse(pad, BASE), text = Rich.plain(runs);
    set('note:' + current, text); set('noteh:' + current, Rich.isPlain(runs, BASE) ? '' : JSON.stringify(runs));
    pad.classList.toggle('empty', !text);
  }
  function showNote(id) { Rich.fill(pad, noteRuns(id), BASE); pad.classList.toggle('empty', !get('note:' + id, '')); }
  /* A stroke is either the old form [x,y,x,y...] (blue, drawn on a 360-wide sheet, kept exactly as it was)
     or {p:[x,y,...], c:colour, w:width} in screen pixels, so that writing stays on the ruled lines. */
  var INKS = [['#1d4ed8', 'Blue'], ['#111827', 'Black'], ['#dc2626', 'Red'], ['#15803d', 'Green'], ['#7c3aed', 'Purple'], ['#ea580c', 'Orange']];
  var SIZES = [[1.6, 'Thin'], [2.6, 'Medium'], [5, 'Thick']];
  function reach(list) { var x = 0; list.forEach(function (s) { if (s.p) for (var i = 0; i < s.p.length; i += 2) x = Math.max(x, s.p[i] + 4); }); return x; }
  function shrink(list, width) { var x = reach(list); return x > width ? width / x : 1; }
  function inkBottom(list, width) {
    var f = shrink(list, width), h = 0;
    list.forEach(function (s) { var p = s.p || s, k = s.p ? f : width / 360; for (var i = 1; i < p.length; i += 2) h = Math.max(h, p[i] * k + 4); });
    return h;
  }
  function paintInk(g, list, width) {
    var f = shrink(list, width);
    list.forEach(function (s) {
      var p = s.p || s, k = s.p ? f : width / 360;
      g.save(); g.scale(k, k); g.strokeStyle = s.c || '#1d4ed8'; g.lineWidth = s.w || 2.4; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(p[0], p[1]); for (var i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); g.restore();
    });
  }
  function linesOn() { return get('lines', '') === '1'; }
  window.WHAInk = { paint: paintInk, bottom: inkBottom, linesOn: linesOn };
  function redraw() {
    var w = cv.clientWidth, h = cv.clientHeight; if (!w) return;
    var d = window.devicePixelRatio || 1; cv.width = Math.round(w * d); cv.height = Math.round(h * d);
    var g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); paintInk(g, saved, w);
  }
  function inkColor() { var c = get('inkc', ''); return INKS.some(function (x) { return x[0] === c; }) ? c : INKS[0][0]; }
  function inkSize() { var w = +get('inkw', 0); return SIZES.some(function (x) { return x[0] === w; }) ? w : SIZES[1][0]; }
  var penbar = el('div', 'nt-pen');
  function marks() {
    Array.prototype.forEach.call(penbar.querySelectorAll('[data-ink]'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-ink') === inkColor() ? 'true' : 'false'); });
    Array.prototype.forEach.call(penbar.querySelectorAll('[data-size]'), function (b) { b.setAttribute('aria-pressed', +b.getAttribute('data-size') === inkSize() ? 'true' : 'false'); });
    var on = linesOn(); panel.classList.toggle('lined', on); lineBtn2.setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  INKS.forEach(function (x) {
    var b = btn('sw', '', function () { set('inkc', x[0]); marks(); if (!drawOn) drawMode(true); });
    b.setAttribute('data-ink', x[0]); b.style.background = x[0]; b.title = x[1] + ' pen'; b.setAttribute('aria-label', x[1] + ' pen'); penbar.appendChild(b);
  });
  SIZES.forEach(function (x) {
    var b = btn('nb sz', '', function () { set('inkw', x[0]); marks(); if (!drawOn) drawMode(true); });
    b.setAttribute('data-size', x[0]); b.title = x[1] + ' pen'; b.setAttribute('aria-label', x[1] + ' pen');
    var dot = el('i'); dot.style.width = dot.style.height = Math.round(x[0] * 2.4) + 'px'; b.appendChild(dot); penbar.appendChild(b);
  });
  var lineBtn2 = btn('nb', '☰ Lines', function () { set('lines', linesOn() ? '' : '1'); marks(); redraw(); });
  lineBtn2.title = 'Ruled lines on or off'; penbar.appendChild(lineBtn2);
  penbar.insertBefore(el('span', 'nt-lbl', 'Pen'), penbar.firstChild);
  panel.querySelector('.nt-bar').after(penbar);
  function loadNotes() {
    var lec = page(), p = pages[cur], id = lec + '|' + (p ? p.getAttribute('data-key') : '');
    if (!p || !p.isConnected) return;
    if (cur === 0) {                                  /* notes written before pages existed move to page 1 */
      ['note:', 'noteh:', 'ink:'].forEach(function (k) { var old = get(k + lec, ''); if (old && old !== '[]' && !get(k + id, '')) { set(k + id, old); set(k + lec, ''); } });
    }
    current = id; showNote(id);
    try { saved = JSON.parse(get('ink:' + id, '[]')); } catch (e) { saved = []; }
    $('nt-title').textContent = 'Notes · page ' + (cur + 1);
    redraw();
  }
  pad.addEventListener('input', saveNote);
  Rich.plainPaste(pad);
  pad.addEventListener('keydown', function (e) {
    e.stopPropagation();
    if (Rich.keys(e, pad)) { textMarks(); return; }
    if (e.key === 'Enter') { e.preventDefault(); Rich.lineBreak(pad); }
  });
  /* click-and-type like Word: double click any empty place (or one click at the start of an empty line) and type there */
  function typeAt(x, y) {
    var end = document.createElement('span'); end.textContent = '\u200b'; pad.appendChild(end);
    var last = end.getBoundingClientRect(), lh = parseFloat(getComputedStyle(pad).lineHeight) || 28.8;
    end.remove();
    var down = Math.round((y - (last.top + last.height / 2)) / lh);
    var left = pad.getBoundingClientRect().left + parseFloat(getComputedStyle(pad).paddingLeft);
    var from = down > 0 ? left : last.left, g = document.createElement('canvas').getContext('2d');
    g.font = getComputedStyle(pad).font;
    var gap = Math.max(0, Math.floor((x - from - 4) / g.measureText('\u00a0').width));
    if (down < 0 || (down === 0 && gap < 2)) return false;
    var tail = pad.lastChild; if (tail && tail.nodeName === 'BR') tail.remove();
    var t = document.createTextNode(new Array(Math.max(0, down) + 1).join('\n') + new Array(gap + 1).join('\u00a0'));
    pad.appendChild(t); pad.appendChild(document.createElement('br'));
    pad.focus();
    var r = document.createRange(); r.setStart(t, t.length); r.collapse(true);
    var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
    saveNote(); return true;
  }
  pad.addEventListener('dblclick', function (e) { if (typeAt(e.clientX, e.clientY)) e.preventDefault(); });
  pad.addEventListener('click', function (e) {
    var left = pad.getBoundingClientRect().left + parseFloat(getComputedStyle(pad).paddingLeft);
    if (e.detail === 1 && e.clientX < left + 36 && window.getSelection().isCollapsed) {
      var box = pad.getBoundingClientRect();
      var r = document.createRange(); r.selectNodeContents(pad); var used = r.getClientRects(), low = box.top;
      Array.prototype.forEach.call(used, function (q) { low = Math.max(low, q.bottom); });
      if (e.clientY > low + 2) typeAt(left, e.clientY);
    }
  });
  /* the text row: colour, B, I, U on the selected words, or on what is typed next */
  var textbar = el('div', 'nt-pen nt-text');
  textbar.appendChild(el('span', 'nt-lbl', 'Text'));
  [['b', 'B', 'Bold'], ['i', 'I', 'Italic'], ['u', 'U', 'Underline']].forEach(function (x) {
    var b = btn('nb fmt fmt-' + x[0], x[1], function () { if (drawOn) drawMode(false); Rich.command(pad, x[0]); textMarks(); });
    b.setAttribute('data-fmt', x[0]); b.setAttribute('aria-label', x[2]); b.title = x[2] + (Rich.isPC ? ' (' + Rich.key(x[0]) + ')' : '');
    if (Rich.isPC) b.appendChild(el('kbd', '', Rich.key(x[0])));
    textbar.appendChild(b);
  });
  [['#0f172a', 'Black']].concat(INKS.filter(function (x) { return x[1] !== 'Black'; })).forEach(function (x) {
    var b = btn('sw tc', '', function () { if (drawOn) drawMode(false); Rich.command(pad, 'c', x[0]); });
    b.style.background = x[0]; b.title = x[1] + ' text'; b.setAttribute('aria-label', x[1] + ' text'); textbar.appendChild(b);
  });
  textbar.addEventListener('mousedown', function (e) { e.preventDefault(); });   /* the selected words stay selected */
  function textMarks() {
    var on = Rich.states();
    Array.prototype.forEach.call(textbar.querySelectorAll('[data-fmt]'), function (b) { b.setAttribute('aria-pressed', document.activeElement === pad && on[b.getAttribute('data-fmt')] ? 'true' : 'false'); });
  }
  document.addEventListener('selectionchange', function () { if (document.activeElement === pad) textMarks(); });
  penbar.before(textbar);
  function point(e) { var r = cv.getBoundingClientRect(); return [Math.round((e.clientX - r.left) * 10) / 10, Math.round((e.clientY - r.top) * 10) / 10]; }
  var stroke = null;
  cv.addEventListener('pointerdown', function (e) { if (!drawOn) return; e.preventDefault(); cv.setPointerCapture(e.pointerId);
    var pt = point(e), f = shrink(saved, cv.clientWidth); stroke = { p: [pt[0] / f, pt[1] / f], c: inkColor(), w: inkSize() }; saved.push(stroke); redraw();
  });
  cv.addEventListener('pointermove', function (e) {
    if (!stroke) return;
    var pt = point(e), f = shrink(saved, cv.clientWidth);
    stroke.p.push(pt[0] / f, pt[1] / f); redraw();
  });
  function lift() { if (!stroke) return; stroke = null; set('ink:' + current, JSON.stringify(saved)); }
  cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
  function drawMode(on) { drawOn = on; panel.classList.toggle('draw', on); $('nt-draw').setAttribute('aria-pressed', on ? 'true' : 'false'); $('nt-draw').textContent = on ? '⌨ Type' : '✎ Draw'; redraw(); }
  $('nt-draw').addEventListener('click', function () { drawMode(!drawOn); });
  $('nt-undo').addEventListener('click', function () { saved.pop(); set('ink:' + current, JSON.stringify(saved)); redraw(); });
  $('nt-clear').addEventListener('click', function () {
    if (!window.confirm('Clear the side notes of this page?')) return;
    saved = []; set('ink:' + current, '[]'); set('note:' + current, ''); set('noteh:' + current, ''); showNote(current); redraw();
  });
  function notes(open) {
    body.classList.toggle('notes-open', open); panel.hidden = !open; $('sidenotes').setAttribute('aria-pressed', open ? 'true' : 'false');
    if (open) redraw();
    window.dispatchEvent(new Event('resize'));
  }
  $('sidenotes').addEventListener('click', function () { notes(panel.hidden); });
  $('nt-close').addEventListener('click', function () { notes(false); });
  function width(px) {
    px = Math.max(240, Math.min(Math.round(window.innerWidth * 0.7), px));
    document.documentElement.style.setProperty('--nw', px + 'px'); set('nw', px); redraw();
  }
  var grip = $('grip'), dragging = false;
  grip.addEventListener('pointerdown', function (e) { dragging = true; grip.setPointerCapture(e.pointerId); e.preventDefault(); });
  grip.addEventListener('pointermove', function (e) { if (dragging) width(window.innerWidth - e.clientX); });
  grip.addEventListener('pointerup', function () { dragging = false; window.dispatchEvent(new Event('resize')); });
  grip.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') width(panel.offsetWidth + 30); else if (e.key === 'ArrowRight') width(panel.offsetWidth - 30); else return;
    e.preventDefault(); window.dispatchEvent(new Event('resize'));
  });
  width(+get('nw', 360));
  marks();

  /* notes.js replaces the page; set it up again each time */
  new MutationObserver(function (list) {
    if (list.some(function (m) { return Array.prototype.some.call(m.addedNodes, function (n) { return n.classList && n.classList.contains('hero'); }); })) setup();
  }).observe(main, { childList: true });
  /* diagrams are drawn a moment after the page */
  setInterval(function () { Array.prototype.forEach.call(main.querySelectorAll('.viz-svg, svg[data-graph]'), graphTools); }, 700);
  if (main.querySelector('.hero')) setup();
})();

/* side notes need room: on a narrow screen the lecture list steps aside so that steps stay on one line */
document.getElementById('sidenotes').addEventListener('click', function () {
  if (window.innerWidth < 1500) document.body.classList.remove('side-open');
  setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 60);
}, true);
