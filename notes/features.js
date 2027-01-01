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
  function page() { return location.hash.slice(1) || 'exam'; }

  /* ---------- back to the dashboard the teacher came from ---------- */
  var teacher = false; try { teacher = !!sessionStorage.getItem('wha:teacher_token'); } catch (e) { /* ignore */ }
  $('back').href = teacher ? '../teacher.html' : '../index.html';

  /* ---------- themes ---------- */
  var THEMES = ['indigo', 'teal', 'plum', 'sand'];
  function theme(t) { if (THEMES.indexOf(t) < 0) t = 'indigo'; document.documentElement.setAttribute('data-theme', t); $('theme').value = t; set('theme', t); }
  $('theme').addEventListener('change', function () { theme(this.value); });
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
  function pdf(target, label) {
    var pen = window.WHAExPen;
    if (!pen || !pen.savePdf) return;
    pen.savePdf(target, label);
  }
  function withNotes(done) {                        /* the side notes travel at the end of the lecture PDF */
    var text = pad.value.trim(), drawn = strokes().length;
    if (!text && !drawn) { done(function () {}); return; }
    var card = el('div', 'card mynotes'); card.appendChild(el('h3', '', 'My side notes'));
    if (text) card.appendChild(el('div', 'mytext', text));
    if (drawn) {
      var c = document.createElement('canvas'); c.width = 900; c.height = 1200; paint(c, 900 / 360);
      var img = new Image(); img.src = c.toDataURL('image/png'); img.alt = 'Drawing'; card.appendChild(img);
      img.onload = function () { done(function () { card.remove(); }); };
    }
    main.appendChild(card);
    if (!drawn) done(function () { card.remove(); });
  }
  function lecturePdf() {
    var sets = Array.prototype.slice.call(main.querySelectorAll('details'));
    withNotes(function (clean) {
      pdf(null, document.querySelector('.hero h1') ? document.querySelector('.hero h1').textContent : 'Notes');
      var t = setInterval(function () { if (!window.WHAExPen.pdfBusy()) { clearInterval(t); clean(); } }, 400);
    });
    return sets;
  }
  function setup() {
    var hero = main.querySelector('.hero');
    bar.hidden = true;
    if (!hero) return;
    var tag = hero.querySelector('span'), h1 = hero.querySelector('h1');
    heroText = (tag ? tag.textContent.split('·')[0].trim() + ' · ' : '') + (h1 ? h1.textContent : '');
    var mark = el('img', 'wmark'); mark.src = '../assets/logo-mark.webp'; mark.alt = ''; hero.appendChild(mark);
    hero.appendChild(el('div', 'academy', 'W.H. Academy'));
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
      var b = btn('btn ghost setpdf', '⬇ PDF of this test (questions only)', function () {
        Array.prototype.forEach.call(set_.querySelectorAll('.sol'), function (s) { s.hidden = true; });
        Array.prototype.forEach.call(set_.querySelectorAll('.opt'), function (o) { o.classList.remove('ok', 'no'); });
        b.hidden = true;
        pdf(set_, set_.querySelector('summary').textContent);
        var t = setInterval(function () { if (!window.WHAExPen.pdfBusy()) { clearInterval(t); b.hidden = false; } }, 400);
      });
      set_.querySelector('summary').after(b);
    });
    Array.prototype.forEach.call(main.querySelectorAll('.viz-svg, .trio svg, .fig svg[viewBox]'), graphTools);
    loadNotes();
    stick();
  }

  /* ---------- graph tools: zoom, and a line through any two points ---------- */
  function graphTools(svg) {
    if (svg.__tools || svg.closest('.katex')) return;
    var base = svg.viewBox.baseVal; if (!base || !base.width) return;
    svg.__tools = true;
    var home = [base.x, base.y, base.width, base.height], vb = home.slice(), mode = false, first = null;
    var layer = document.createElementNS(NS, 'g'); svg.appendChild(layer);
    var tools = el('div', 'gtools');
    function zoom(f) {
      var w = Math.min(home[2] * 2, Math.max(home[2] / 6, vb[2] * f)), h = w * home[3] / home[2];
      vb = [vb[0] + (vb[2] - w) / 2, vb[1] + (vb[3] - h) / 2, w, h]; svg.setAttribute('viewBox', vb.join(' '));
    }
    function move(dx, dy) { vb[0] += dx * vb[2] / 6; vb[1] += dy * vb[3] / 6; svg.setAttribute('viewBox', vb.join(' ')); }
    function add(tag, at) { var n = document.createElementNS(NS, tag); for (var k in at) n.setAttribute(k, at[k]); layer.appendChild(n); return n; }
    var lineBtn = btn('gb', '╱ Line', function () { mode = !mode; first = null; lineBtn.setAttribute('aria-pressed', mode ? 'true' : 'false'); svg.classList.toggle('drawing', mode); });
    [btn('gb', '＋', function () { zoom(0.8); }), btn('gb', '－', function () { zoom(1.25); }),
      btn('gb', '←', function () { move(-1, 0); }), btn('gb', '→', function () { move(1, 0); }), btn('gb', '↑', function () { move(0, -1); }), btn('gb', '↓', function () { move(0, 1); }),
      btn('gb', 'Reset', function () { vb = home.slice(); svg.setAttribute('viewBox', vb.join(' ')); }), lineBtn,
      btn('gb', 'Clear lines', function () { layer.textContent = ''; first = null; })].forEach(function (b) { tools.appendChild(b); });
    tools.querySelectorAll('button')[0].setAttribute('aria-label', 'Zoom in'); tools.querySelectorAll('button')[1].setAttribute('aria-label', 'Zoom out');
    svg.parentNode.insertBefore(tools, svg);
    svg.addEventListener('pointerdown', function (e) {
      if (!mode) return;
      e.stopPropagation(); e.preventDefault();
      var m = svg.getScreenCTM(); if (!m) return;
      var p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()), r = vb[2] / 90;
      add('circle', { cx: p.x, cy: p.y, r: r, fill: '#c2410c' });
      if (!first) { first = p; return; }
      add('line', { x1: first.x, y1: first.y, x2: p.x, y2: p.y, stroke: '#c2410c', 'stroke-width': r * 0.7, 'stroke-linecap': 'round' });
      first = null;
    }, true);
  }

  /* ---------- side notes ---------- */
  var panel = $('notes'), pad = $('pad'), cv = $('draw'), drawOn = false, current = null, saved = [];
  function strokes() { return saved; }
  function paint(canvas, k) {
    var g = canvas.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); g.scale(k, k);
    g.strokeStyle = '#1d4ed8'; g.lineWidth = 2.4; g.lineCap = 'round'; g.lineJoin = 'round';
    saved.forEach(function (s) { g.beginPath(); g.moveTo(s[0], s[1]); for (var i = 0; i < s.length; i += 2) g.lineTo(s[i], s[i + 1]); g.stroke(); });
  }
  function redraw() {                               /* strokes are kept on a 360-wide sheet, so a resize only scales them */
    var w = cv.clientWidth, h = cv.clientHeight; if (!w) return;
    var d = window.devicePixelRatio || 1; cv.width = Math.round(w * d); cv.height = Math.round(h * d); paint(cv, d * w / 360);
  }
  function loadNotes() {
    var id = page();
    current = id; pad.value = get('note:' + id, '');
    try { saved = JSON.parse(get('ink:' + id, '[]')); } catch (e) { saved = []; }
    redraw();
  }
  pad.addEventListener('input', function () { set('note:' + current, pad.value); });
  function point(e) { var r = cv.getBoundingClientRect(), k = 360 / r.width; return [Math.round((e.clientX - r.left) * k), Math.round((e.clientY - r.top) * k)]; }
  var stroke = null;
  cv.addEventListener('pointerdown', function (e) { if (!drawOn) return; e.preventDefault(); cv.setPointerCapture(e.pointerId); stroke = point(e); saved.push(stroke); redraw(); });
  cv.addEventListener('pointermove', function (e) { if (!stroke) return; Array.prototype.push.apply(stroke, point(e)); redraw(); });
  function lift() { if (!stroke) return; stroke = null; set('ink:' + current, JSON.stringify(saved)); }
  cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
  function drawMode(on) { drawOn = on; panel.classList.toggle('draw', on); $('nt-draw').setAttribute('aria-pressed', on ? 'true' : 'false'); $('nt-draw').textContent = on ? '⌨ Type' : '✎ Draw'; redraw(); }
  $('nt-draw').addEventListener('click', function () { drawMode(!drawOn); });
  $('nt-undo').addEventListener('click', function () { saved.pop(); set('ink:' + current, JSON.stringify(saved)); redraw(); });
  $('nt-clear').addEventListener('click', function () {
    if (!window.confirm('Clear the side notes of this page?')) return;
    saved = []; pad.value = ''; set('ink:' + current, '[]'); set('note:' + current, ''); redraw();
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

  /* notes.js replaces the page; set it up again each time */
  new MutationObserver(function (list) {
    if (list.some(function (m) { return Array.prototype.some.call(m.addedNodes, function (n) { return n.classList && n.classList.contains('hero'); }); })) setup();
  }).observe(main, { childList: true });
  /* diagrams are drawn a moment after the page */
  setInterval(function () { Array.prototype.forEach.call(main.querySelectorAll('.viz-svg'), graphTools); }, 700);
  if (main.querySelector('.hero')) setup();
})();
