/* W.H. Academy \u2014 Matrices and Determinants: light interactive diagrams (self-contained, CSP-safe, no libraries). */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var REDUCED = false;
  try { REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var C = { z: '#4f46e5', w: '#db2777', r: '#059669', cj: '#dc2626', h: '#94a3b8', a: '#d97706', ink: '#0f172a' };

  function E(n, a, p) { var e = document.createElementNS(NS, n); if (a) for (var k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
  function H(t, a, kids) {
    var e = document.createElement(t); if (a) for (var k in a) { if (k === 'text') e.textContent = a[k]; else if (k === 'html') e.innerHTML = a[k]; else e.setAttribute(k, a[k]); }
    (kids || []).forEach(function (c) { e.appendChild(c); }); return e;
  }
  function mg(a, b) { var o = {}, k; for (k in a) o[k] = a[k]; for (k in (b || {})) o[k] = b[k]; return o; }
  function fmt(v, d) {
    d = d == null ? 2 : d; var m = Math.pow(10, d), r = Math.round(v * m) / m; if (r === 0) r = 0;
    return String(r).replace('-', '\u2212');
  }
  function cs(a, b, d) {          // a + bi
    var A = fmt(a, d), B = fmt(Math.abs(b), d);
    if (Math.abs(b) < 0.005) return A;
    var bi = (B === '1' ? '' : B) + 'i';
    if (Math.abs(a) < 0.005) return (b < 0 ? '\u2212' : '') + bi;
    return A + (b < 0 ? ' \u2212 ' : ' + ') + bi;
  }
  function pt(a, b) { return '(' + fmt(a) + ', ' + fmt(b) + ')'; }
  var DEG = 180 / Math.PI;
  function deg(r) { return fmt(r * DEG, 1) + '\u00B0'; }
  function mod(x, y) { return Math.sqrt(x * x + y * y); }
  function arg(x, y) { return Math.atan2(y, x); }

  /* ---------- plane ---------- */
  function Plane(host, o) {
    o = o || {};
    var W = o.w || 360, Hh = o.h || 360, x0 = o.x0 == null ? -5 : o.x0, x1 = o.x1 == null ? 5 : o.x1,
      y0 = o.y0 == null ? -5 : o.y0, y1 = o.y1 == null ? 5 : o.y1;
    var P = { W: W, H: Hh, snap: o.snap || 0, handles: [] };
    P.X = function (x) { return (x - x0) / (x1 - x0) * W; };
    P.Y = function (y) { return Hh - (y - y0) / (y1 - y0) * Hh; };
    P.ix = function (px) { return x0 + px / W * (x1 - x0); };
    P.iy = function (py) { return y0 + (Hh - py) / Hh * (y1 - y0); };
    var svg = E('svg', { viewBox: '0 0 ' + W + ' ' + Hh, 'class': 'viz-svg', role: 'img', 'aria-label': o.label || 'Interactive graph' }, host);
    P.svg = svg;
    var G = E('g', {}, svg), step = o.step || 1;
    function T(x, y, s, st) { var t = E('text', mg({ x: x, y: y, 'font-size': 10.5, fill: '#64748b', 'text-anchor': 'middle' }, st), G); t.textContent = s; }
    var x, i;
    if (o.polar) {
      var R = Math.max(Math.abs(x0), Math.abs(x1), Math.abs(y0), Math.abs(y1));
      for (i = 1; i <= R; i++) E('ellipse', { cx: P.X(0), cy: P.Y(0), rx: i / (x1 - x0) * W, ry: i / (y1 - y0) * Hh, fill: 'none', stroke: '#e2e8f0', 'stroke-width': 1 }, G);
      for (i = 0; i < 12; i++) { var an = i * Math.PI / 6; E('line', { x1: P.X(0), y1: P.Y(0), x2: P.X(R * 1.5 * Math.cos(an)), y2: P.Y(R * 1.5 * Math.sin(an)), stroke: '#e2e8f0', 'stroke-width': 1 }, G); }
    } else {
      for (x = Math.ceil(x0 / step) * step; x <= x1 + 1e-9; x += step) if (Math.abs(x) > 1e-9) E('line', { x1: P.X(x), y1: 0, x2: P.X(x), y2: Hh, stroke: '#e8edf5', 'stroke-width': 1 }, G);
      for (x = Math.ceil(y0 / step) * step; x <= y1 + 1e-9; x += step) if (Math.abs(x) > 1e-9) E('line', { x1: 0, y1: P.Y(x), x2: W, y2: P.Y(x), stroke: '#e8edf5', 'stroke-width': 1 }, G);
    }
    E('line', { x1: 0, y1: P.Y(0), x2: W, y2: P.Y(0), stroke: '#475569', 'stroke-width': 1.6 }, G);
    E('line', { x1: P.X(0), y1: 0, x2: P.X(0), y2: Hh, stroke: '#475569', 'stroke-width': 1.6 }, G);
    if (o.ticks !== false) {
      for (x = Math.ceil(x0); x <= x1; x += (o.tstep || 1)) if (x !== 0 && x < x1 - 0.45 && x > x0 + 0.45) T(P.X(x), P.Y(0) + 13, fmt(x, 0));
      for (x = Math.ceil(y0); x <= y1; x += (o.tstep || 1)) if (x !== 0 && x < y1 - 0.45 && x > y0 + 0.45) T(P.X(0) - 8, P.Y(x) + 4, fmt(x, 0), { 'text-anchor': 'end' });
    }
    T(W - 6, P.Y(0) - 7, o.lx || 'Re', { 'text-anchor': 'end', fill: '#334155', 'font-weight': 700, 'font-size': 12 });
    T(P.X(0) + 8, 13, o.ly || 'Im', { 'text-anchor': 'start', fill: '#334155', 'font-weight': 700, 'font-size': 12 });
    var D = E('g', {}, svg), Hl = E('g', {}, svg);
    P.clear = function () { while (D.firstChild) D.removeChild(D.firstChild); };
    P.line = function (ax, ay, bx, by, st) { return E('line', mg({ x1: P.X(ax), y1: P.Y(ay), x2: P.X(bx), y2: P.Y(by), stroke: C.z, 'stroke-width': 2.2, 'stroke-linecap': 'round' }, st), D); };
    P.arrow = function (ax, ay, bx, by, col, w, dash) {
      var X1 = P.X(ax), Y1 = P.Y(ay), X2 = P.X(bx), Y2 = P.Y(by), a = Math.atan2(Y2 - Y1, X2 - X1), L = 10;
      if (Math.abs(X2 - X1) + Math.abs(Y2 - Y1) < 2) return;
      E('line', { x1: X1, y1: Y1, x2: X2 - Math.cos(a) * L * 0.6, y2: Y2 - Math.sin(a) * L * 0.6, stroke: col, 'stroke-width': w || 2.6, 'stroke-linecap': 'round', 'stroke-dasharray': dash || '' }, D);
      E('polygon', { points: [X2, Y2, X2 - L * Math.cos(a - 0.4), Y2 - L * Math.sin(a - 0.4), X2 - L * Math.cos(a + 0.4), Y2 - L * Math.sin(a + 0.4)].join(' '), fill: col }, D);
    };
    P.dot = function (x, y, r, col) { return E('circle', { cx: P.X(x), cy: P.Y(y), r: r || 4, fill: col || C.z }, D); };
    P.circ = function (cx, cy, r, st) { return E('ellipse', mg({ cx: P.X(cx), cy: P.Y(cy), rx: Math.abs(r) / (x1 - x0) * W, ry: Math.abs(r) / (y1 - y0) * Hh, fill: 'none', stroke: C.h, 'stroke-width': 1.8, 'stroke-dasharray': '5 4' }, st), D); };
    P.txt = function (x, y, s, st, dx, dy) { var t = E('text', mg({ x: P.X(x) + (dx || 0), y: P.Y(y) + (dy || 0), 'font-size': 13, fill: C.ink, 'font-weight': 700, 'paint-order': 'stroke', stroke: '#f8faff', 'stroke-width': 3 }, st), D); t.textContent = s; return t; };
    P.poly = function (pts, st, closed) { return E(closed ? 'polygon' : 'polyline', mg({ points: pts.map(function (p) { return P.X(p[0]) + ',' + P.Y(p[1]); }).join(' '), fill: 'none', stroke: C.z, 'stroke-width': 2 }, st), D); };
    P.arc = function (cx, cy, r, a0, a1, st) {
      var n = Math.max(6, Math.ceil(Math.abs(a1 - a0) / 0.08)), pts = [], k;
      for (k = 0; k <= n; k++) { var t = a0 + (a1 - a0) * k / n; pts.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); }
      return P.poly(pts, mg({ stroke: C.a, 'stroke-width': 2.4 }, st));
    };
    P.handle = function (x, y, col, cb, opt) {
      opt = opt || {};
      var h = { x: x, y: y }, g = E('g', { 'class': 'viz-hd', tabindex: 0, role: 'slider', 'aria-label': opt.label || 'Drag to move' }, Hl);
      var hit = E('circle', { r: 26, fill: 'transparent' }, g);
      var c = E('circle', { r: opt.r || 11, fill: col, stroke: '#fff', 'stroke-width': 3 }, g);
      g.style.cursor = 'grab'; c.style.filter = 'drop-shadow(0 2px 3px rgba(15,23,42,.35))';
      h.el = c; h.g = g;
      function place() { c.setAttribute('cx', P.X(h.x)); c.setAttribute('cy', P.Y(h.y)); hit.setAttribute('cx', P.X(h.x)); hit.setAttribute('cy', P.Y(h.y)); }
      h.place = place;
      h.set = function (nx, ny) {
        if (P.snap) { nx = Math.round(nx / P.snap) * P.snap; ny = Math.round(ny / P.snap) * P.snap; }
        var m = opt.maxR, r = mod(nx, ny);
        if (m && r > m) { nx *= m / r; ny *= m / r; r = m; }
        if (opt.minR && r < opt.minR) { if (r < 1e-9) { nx = opt.minR; ny = 0; } else { nx *= opt.minR / r; ny *= opt.minR / r; } }
        nx = Math.max(x0 + 0.15, Math.min(x1 - 0.15, nx)); ny = Math.max(y0 + 0.15, Math.min(y1 - 0.15, ny));
        h.x = nx; h.y = ny; place();
      };
      function mv(ev) {
        var r = svg.getBoundingClientRect();
        h.set(P.ix((ev.clientX - r.left) / r.width * W), P.iy((ev.clientY - r.top) / r.height * Hh)); cb(h);
      }
      g.addEventListener('touchstart', function (e) { e.preventDefault(); }, { passive: false });
      g.addEventListener('pointerdown', function (e) { try { g.setPointerCapture(e.pointerId); } catch (er) {} g.style.cursor = 'grabbing'; e.preventDefault(); e.stopPropagation(); });
      g.addEventListener('pointermove', function (e) { var cap = false; try { cap = g.hasPointerCapture(e.pointerId); } catch (er) {} if (cap) mv(e); });
      g.addEventListener('pointerup', function () { g.style.cursor = 'grab'; });
      g.addEventListener('keydown', function (e) {
        var s = P.snap || 0.5, dx = 0, dy = 0;
        if (e.key === 'ArrowRight') dx = s; else if (e.key === 'ArrowLeft') dx = -s; else if (e.key === 'ArrowUp') dy = s; else if (e.key === 'ArrowDown') dy = -s; else return;
        e.preventDefault(); h.set(h.x + dx, h.y + dy); cb(h);
      });
      place(); P.handles.push(h);
      if (!P.primary) P.primary = { h: h, cb: cb };
      return h;
    };
    svg.addEventListener('pointerdown', function (e) {       // tap anywhere to move the main handle
      if (!P.primary || o.notap || e.pointerType === 'touch' || (e.target.closest && e.target.closest('.viz-hd'))) return;
      var p = P.primary, r = svg.getBoundingClientRect();
      p.h.set(P.ix((e.clientX - r.left) / r.width * W), P.iy((e.clientY - r.top) / r.height * Hh)); p.cb(p.h);
      try { p.h.g.setPointerCapture(e.pointerId); } catch (er) {}
    });
    return P;
  }

  /* ---------- UI helpers ---------- */
  function card(host, title, cap, icon) {
    host.className = 'viz'; host.innerHTML = '';
    host.appendChild(H('div', { 'class': 'viz-t', html: '<i class="fas ' + (icon || 'fa-hand-pointer') + '" aria-hidden="true"></i> ' + title }));
    if (cap) host.appendChild(H('p', { 'class': 'viz-cap', html: cap }));
    var body = H('div', { 'class': 'viz-body' }); host.appendChild(body);
    return body;
  }
  function out(host) { var o = H('div', { 'class': 'viz-out', 'aria-live': 'polite' }); host.appendChild(o); return o; }
  function ctl(host) { var c = H('div', { 'class': 'viz-ctl' }); host.appendChild(c); return c; }
  function btn(par, label, fn, cls) { var b = H('button', { type: 'button', 'class': 'viz-btn' + (cls ? ' ' + cls : ''), text: label }); b.addEventListener('click', fn); par.appendChild(b); return b; }
  function slider(par, label, min, max, step, val, fn) {
    var id = 'vz' + Math.random().toString(36).slice(2, 8), w = H('label', { 'class': 'viz-sl', 'for': id });
    var s = H('input', { type: 'range', id: id, min: min, max: max, step: step, value: val }), v = H('b', { text: '' });
    var lt = H('span', { html: label + ' = ' }); w.appendChild(lt); w.appendChild(v); w.appendChild(s); par.appendChild(w); s.lt = lt;
    function upd() { v.textContent = fmt(+s.value, 2); fn(+s.value); }
    s.addEventListener('input', upd); s.upd = upd; s.lab = v; return s;
  }
  function tryit(host, txt) { host.appendChild(H('div', { 'class': 'viz-try', html: '<b>Try this:</b> ' + txt })); }
  function side(body) { var d = H('div', { 'class': 'viz-side' }); body.appendChild(d); return d; }

  var ROWOP = [{"title": "Inverse of A = [1 2 1; 0 1 3; 3 7 7] by [A | I]", "left": "[A | I]", "k": 3, "steps": [{"label": "", "M": [["1", "2", "1", "1", "0", "0"], ["0", "1", "3", "0", "1", "0"], ["3", "7", "7", "0", "0", "1"]]}, {"label": "R3 → R3 − 3R1", "M": [["1", "2", "1", "1", "0", "0"], ["0", "1", "3", "0", "1", "0"], ["0", "1", "4", "-3", "0", "1"]]}, {"label": "R3 → R3 − R2", "M": [["1", "2", "1", "1", "0", "0"], ["0", "1", "3", "0", "1", "0"], ["0", "0", "1", "-3", "-1", "1"]]}, {"label": "R1 → R1 − 2R2", "M": [["1", "0", "-5", "1", "-2", "0"], ["0", "1", "3", "0", "1", "0"], ["0", "0", "1", "-3", "-1", "1"]]}, {"label": "R2 → R2 − 3R3", "M": [["1", "0", "-5", "1", "-2", "0"], ["0", "1", "0", "9", "4", "-3"], ["0", "0", "1", "-3", "-1", "1"]]}, {"label": "R1 → R1 + 5R3", "M": [["1", "0", "0", "-14", "-7", "5"], ["0", "1", "0", "9", "4", "-3"], ["0", "0", "1", "-3", "-1", "1"]]}], "hint": "Aim: turn the left block into the identity matrix.", "final": "The left block is now I, so the right block is <b>A⁻¹</b> = [−14 −7 5; 9 4 −3; −3 −1 1]."}, {"title": "Rank of [1 2 3; 2 4 6; 1 0 1]", "left": "A", "k": -1, "steps": [{"label": "", "M": [["1", "2", "3"], ["2", "4", "6"], ["1", "0", "1"]]}, {"label": "R2 → R2 − 2R1", "M": [["1", "2", "3"], ["0", "0", "0"], ["1", "0", "1"]]}, {"label": "R3 → R3 − R1", "M": [["1", "2", "3"], ["0", "0", "0"], ["0", "-2", "-2"]]}, {"label": "R2 ↔ R3", "M": [["1", "2", "3"], ["0", "-2", "-2"], ["0", "0", "0"]]}, {"label": "R2 → (−1/2) R2", "M": [["1", "2", "3"], ["0", "1", "1"], ["0", "0", "0"]]}], "hint": "Aim: make zeros below each leading entry (echelon form).", "final": "Count the non-zero rows: <b>rank = 2</b>. A zero row appeared, so the matrix is singular."}, {"title": "Gauss–Jordan: 2x + y + z = 7, x − y + 2z = 5, 3x + 2y − z = 4", "left": "[A | B]", "k": 3, "steps": [{"label": "", "M": [["2", "1", "1", "7"], ["1", "-1", "2", "5"], ["3", "2", "-1", "4"]]}, {"label": "R1 ↔ R2", "M": [["1", "-1", "2", "5"], ["2", "1", "1", "7"], ["3", "2", "-1", "4"]]}, {"label": "R2 → R2 − 2R1", "M": [["1", "-1", "2", "5"], ["0", "3", "-3", "-3"], ["3", "2", "-1", "4"]]}, {"label": "R3 → R3 − 3R1", "M": [["1", "-1", "2", "5"], ["0", "3", "-3", "-3"], ["0", "5", "-7", "-11"]]}, {"label": "R2 → (1/3) R2", "M": [["1", "-1", "2", "5"], ["0", "1", "-1", "-1"], ["0", "5", "-7", "-11"]]}, {"label": "R1 → R1 + R2", "M": [["1", "0", "1", "4"], ["0", "1", "-1", "-1"], ["0", "5", "-7", "-11"]]}, {"label": "R3 → R3 − 5R2", "M": [["1", "0", "1", "4"], ["0", "1", "-1", "-1"], ["0", "0", "-2", "-6"]]}, {"label": "R3 → (−1/2) R3", "M": [["1", "0", "1", "4"], ["0", "1", "-1", "-1"], ["0", "0", "1", "3"]]}, {"label": "R1 → R1 − R3", "M": [["1", "0", "0", "1"], ["0", "1", "-1", "-1"], ["0", "0", "1", "3"]]}, {"label": "R2 → R2 + R3", "M": [["1", "0", "0", "1"], ["0", "1", "0", "2"], ["0", "0", "1", "3"]]}], "hint": "Aim: reduced echelon form, so the answer can be read off.", "final": "The left block is I, so the right column is the solution: <b>x = 1, y = 2, z = 3</b>."}];
  /* ---------- small matrix-table helpers ---------- */
  function mtab(M, o) {
    o = o || {};
    var t = H('table', { 'class': 'mx' }), tb = H('tbody'), i, j;
    for (i = 0; i < M.length; i++) {
      var tr = H('tr');
      for (j = 0; j < M[i].length; j++) {
        var td = H('td', { text: String(M[i][j]).replace('-', '−') });
        if (o.div != null && j === o.div) td.className = 'mx-div';
        if (o.cell) o.cell(td, i, j);
        tr.appendChild(td);
      }
      tb.appendChild(tr);
    }
    t.appendChild(tb); return t;
  }
  function lbl(t) { return H('div', { 'class': 'mx-lab', text: t }); }
  function mdiv(label, M, o) { var d = H('div', { 'class': 'mx-box' }); if (label) d.appendChild(lbl(label)); d.appendChild(mtab(M, o)); return d; }
  function mul(A, B) {
    var r = [], i, j, k, s;
    for (i = 0; i < A.length; i++) { r.push([]); for (j = 0; j < B[0].length; j++) { s = 0; for (k = 0; k < B.length; k++) s += A[i][k] * B[k][j]; r[i].push(s); } }
    return r;
  }
  function rnd(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function randM(r, c) { var M = [], i, j; for (i = 0; i < r; i++) { M.push([]); for (j = 0; j < c; j++) M[i].push(rnd(-3, 4)); } return M; }

  var INIT = {};

  /* 1 - matrix multiplication: row times column */
  INIT.mmul = function (el) {
    var b = card(el, 'Multiplying matrices: row × column', 'Tap an entry of the product AB. The highlighted <b>row of A</b> and <b>column of B</b> are multiplied entry by entry and added to give that entry.', 'fa-xmark');
    var PRE = [
      { A: [[1, 2, 0], [3, -1, 4]], B: [[2, 1], [0, 3], [-1, 5]] },
      { A: [[1, 2], [3, 4]], B: [[0, 1], [1, 0]] },
      { A: [[2, -1, 3], [0, 4, 1], [1, 1, -2]], B: [[1, 0, 2], [3, 1, -1], [0, 2, 1]] }
    ];
    var st = { A: PRE[0].A, B: PRE[0].B, i: 0, j: 0 };
    var wrap = H('div', { 'class': 'mx-row' }); b.appendChild(wrap);
    var O = out(el), K = ctl(el), sel = H('select', { 'class': 'viz-sel', 'aria-label': 'Choose matrices' });
    ['A 2×3 times B 3×2 (book example)', 'A 2×2 times B 2×2', 'A 3×3 times B 3×3'].forEach(function (t, k) { sel.appendChild(H('option', { value: k, text: t })); });
    K.appendChild(sel);
    function draw() {
      var A = st.A, Bm = st.B, C2 = mul(A, Bm), i = st.i, j = st.j; wrap.innerHTML = '';
      wrap.appendChild(mdiv('A (' + A.length + '×' + A[0].length + ')', A, { cell: function (td, r) { if (r === i) td.className = 'hl-r'; } }));
      wrap.appendChild(H('span', { 'class': 'mx-op', text: '×' }));
      wrap.appendChild(mdiv('B (' + Bm.length + '×' + Bm[0].length + ')', Bm, { cell: function (td, r, c) { if (c === j) td.className = 'hl-c'; } }));
      wrap.appendChild(H('span', { 'class': 'mx-op', text: '=' }));
      var pd = H('div', { 'class': 'mx-box' }); pd.appendChild(lbl('AB (' + C2.length + '×' + C2[0].length + ') — tap an entry'));
      var t = H('table', { 'class': 'mx' }), tb = H('tbody'), r, c;
      for (r = 0; r < C2.length; r++) {
        var tr = H('tr');
        for (c = 0; c < C2[0].length; c++) {
          (function (r, c) {
            var td = H('td'), bt = H('button', { type: 'button', 'class': 'mx-btn' + (r === i && c === j ? ' on' : ''), text: String(C2[r][c]).replace('-', '−'), 'aria-label': 'Entry row ' + (r + 1) + ' column ' + (c + 1) });
            bt.addEventListener('click', function () { st.i = r; st.j = c; draw(); });
            td.appendChild(bt); tr.appendChild(td);
          })(r, c);
        }
        tb.appendChild(tr);
      }
      t.appendChild(tb); pd.appendChild(t); wrap.appendChild(pd);
      var parts = [], s = 0, k;
      for (k = 0; k < Bm.length; k++) { parts.push('(' + fmt(A[i][k], 0) + ')(' + fmt(Bm[k][j], 0) + ')'); s += A[i][k] * Bm[k][j]; }
      O.innerHTML = 'Entry (' + (i + 1) + ',' + (j + 1) + ') = row ' + (i + 1) + ' of A × column ' + (j + 1) + ' of B<br><b>' + parts.join(' + ') + ' = ' + fmt(s, 0) + '</b><br>Orders: (' + A.length + '×' + A[0].length + ')(' + Bm.length + '×' + Bm[0].length + ') → ' + C2.length + '×' + C2[0].length + ' (the inner numbers match, the outer numbers give the order).';
    }
    sel.addEventListener('change', function () { var p = PRE[+sel.value]; st.A = p.A; st.B = p.B; st.i = 0; st.j = 0; draw(); });
    btn(K, 'Random 2×3 × 3×2', function () { st.A = randM(2, 3); st.B = randM(3, 2); st.i = 0; st.j = 0; draw(); });
    draw();
    tryit(el, 'tap each entry of AB in turn and check the sum by hand. Then press Random and predict the order of AB before you look.');
  };

  /* 2 - determinant as signed area */
  INIT.detarea = function (el) {
    var b = card(el, 'The 2×2 determinant is a signed area', 'The two rows of the matrix are the arrows <b>u = (a, b)</b> (blue) and <b>v = (c, d)</b> (pink). The determinant ad − bc is the area of the parallelogram they make, negative if v turns clockwise from u.', 'fa-vector-square');
    var P = Plane(b, { label: 'Parallelogram made by two row vectors', snap: 1, x0: -8, x1: 8, y0: -8, y1: 8, lx: 'x', ly: 'y', notap: true }), O = out(el), K = ctl(el), hu, hv;
    function draw() {
      P.clear(); var a = hu.x, bb = hu.y, c = hv.x, d = hv.y, det = a * d - bb * c;
      P.poly([[0, 0], [a, bb], [a + c, bb + d], [c, d]], { fill: det === 0 ? 'rgba(220,38,38,.12)' : (det > 0 ? 'rgba(79,70,229,.14)' : 'rgba(219,39,119,.14)'), stroke: det === 0 ? C.cj : '#94a3b8', 'stroke-width': 1.6 }, true);
      P.arrow(0, 0, a, bb, C.z, 2.8); P.arrow(0, 0, c, d, C.w, 2.8);
      P.txt(a, bb, 'u', { fill: C.z, 'font-size': 14 }, 12, -10); P.txt(c, d, 'v', { fill: C.w, 'font-size': 14 }, 12, -10);
      var s = det === 0 ? '<br><b>Area 0:</b> u and v lie on one line, so the matrix is <b>singular</b> (no inverse).' : (det > 0 ? '<br>v is anticlockwise from u: <b>positive</b> determinant.' : '<br>v is clockwise from u: <b>negative</b> determinant (area ' + Math.abs(det) + ').');
      O.innerHTML = '|A| = (' + a + ')(' + d + ') − (' + bb + ')(' + c + ') = <b>' + fmt(det, 0) + '</b>' + s;
    }
    hu = P.handle(3, 1, C.z, draw, { label: 'arrow u' }); hv = P.handle(1, 3, C.w, draw, { label: 'arrow v' }); draw();
    btn(K, 'Make v parallel to u (singular)', function () { var k = Math.max(Math.abs(hu.x), Math.abs(hu.y)) * 2 <= 7 ? 2 : 1; hv.set(k * hu.x, k * hu.y); draw(); });
    btn(K, 'Swap u and v', function () { var x = hu.x, y = hu.y; hu.set(hv.x, hv.y); hv.set(x, y); draw(); });
    btn(K, 'Reset', function () { hu.set(3, 1); hv.set(1, 3); draw(); });
    tryit(el, 'drag v until it lies along u (or press the button): the area (and the determinant) becomes 0. Press “Swap u and v” and watch the sign flip — that is the rule “swapping two rows changes the sign”.');
  };

  /* 3 - row-operation stepper (all states pre-computed exactly) */
  INIT.rowop = function (el) {
    var b = card(el, 'Row operations, one step at a time', 'Press <b>Next step</b> to apply the next elementary row operation. Nothing is hidden: you see the operation and the new matrix every time.', 'fa-layer-group');
    var box = H('div', { 'class': 'mx-row' }); b.appendChild(box);
    var O = out(el), K = ctl(el), sel = H('select', { 'class': 'viz-sel', 'aria-label': 'Choose an example' }), cur = 0, step = 0;
    ROWOP.forEach(function (p, k) { sel.appendChild(H('option', { value: k, text: p.title })); });
    K.appendChild(sel);
    function draw() {
      var p = ROWOP[cur], s = p.steps[step]; box.innerHTML = '';
      box.appendChild(mdiv(p.left, s.M, { div: p.k }));
      O.innerHTML = '<b>Step ' + step + ' of ' + (p.steps.length - 1) + '</b>' + (step ? ': ' + s.label : ': the starting matrix') + '<br>' + (step === p.steps.length - 1 ? p.final : p.hint);
      back.disabled = step === 0; next.disabled = step === p.steps.length - 1;
    }
    var back = btn(K, '← Back', function () { if (step > 0) { step--; draw(); } });
    var next = btn(K, 'Next step →', function () { if (step < ROWOP[cur].steps.length - 1) { step++; draw(); } });
    btn(K, 'Reset', function () { step = 0; draw(); });
    sel.addEventListener('change', function () { cur = +sel.value; step = 0; draw(); });
    draw();
    tryit(el, 'finish the inverse example and then multiply A by the right-hand block yourself to check that you get I.');
  };

  /* 4 - two equations, two unknowns: lines, Cramer, ranks */
  INIT.cramer = function (el) {
    var b = card(el, 'Two equations, two unknowns: lines and Cramer’s rule', 'Each equation is a line. The solution is where the lines meet. Change the coefficients and watch the determinant, the lines and the rank test agree.', 'fa-equals');
    var P = Plane(b, { label: 'Two lines and their intersection', x0: -6, x1: 6, y0: -6, y1: 6, lx: 'x', ly: 'y', notap: true }), O = out(el), K = ctl(el), S = {};
    function sg(v) { return fmt(v, 0); }
    function line(a, bb, c, col) {
      if (a === 0 && bb === 0) return;
      if (bb !== 0) P.line(-7, (c + 7 * a) / bb, 7, (c - 7 * a) / bb, { stroke: col, 'stroke-width': 2.4 });
      else P.line(c / a, -7, c / a, 7, { stroke: col, 'stroke-width': 2.4 });
    }
    function rank(M) { // rank of a 2-row matrix with 2 or 3 columns
      var r1 = M[0], r2 = M[1], z1 = r1.every(function (x) { return x === 0; }), z2 = r2.every(function (x) { return x === 0; });
      if (z1 && z2) return 0; if (z1 || z2) return 1;
      var n = r1.length, i, j; for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) if (r1[i] * r2[j] - r1[j] * r2[i] !== 0) return 2;
      return 1;
    }
    function draw() {
      var a1 = S.a1.v, b1 = S.b1.v, c1 = S.c1.v, a2 = S.a2.v, b2 = S.b2.v, c2 = S.c2.v;
      P.clear(); line(a1, b1, c1, C.z); line(a2, b2, c2, C.w);
      var D = a1 * b2 - a2 * b1, rA = rank([[a1, b1], [a2, b2]]), rB = rank([[a1, b1, c1], [a2, b2, c2]]), h = '';
      h += 'System: ' + a1 + 'x + (' + b1 + ')y = ' + c1 + ' (blue) and ' + a2 + 'x + (' + b2 + ')y = ' + c2 + ' (pink)<br>|A| = ' + a1 + '(' + b2 + ') − (' + b1 + ')(' + a2 + ') = <b>' + D + '</b>';
      if (D !== 0) {
        var Dx = c1 * b2 - b1 * c2, Dy = a1 * c2 - c1 * a2, x = Dx / D, y = Dy / D;
        P.dot(x, y, 6, C.r); P.txt(x, y, '(' + fmt(x) + ', ' + fmt(y) + ')', { fill: '#065f46', 'font-size': 12 }, 10, -10);
        h += '<br>|A<sub>x</sub>| = ' + Dx + ', |A<sub>y</sub>| = ' + Dy + ' → <b>x = ' + fmt(x) + ', y = ' + fmt(y) + '</b><br>rank A = rank [A|B] = 2 = number of unknowns: <b>unique solution</b> (the lines cross at one point).';
      } else if (rA === rB) {
        h += '<br>rank A = rank [A|B] = ' + rA + ' < 2: <b>consistent with infinitely many solutions</b> (the two equations describe the same line' + (rA === 0 ? ', or both are 0 = 0' : '') + ').';
      } else {
        h += '<br>rank A = ' + rA + ' ≠ rank [A|B] = ' + rB + ': <b>inconsistent, no solution</b> (parallel lines never meet). Cramer’s rule and the inverse both fail because |A| = 0.';
      }
      O.innerHTML = h;
    }
    var defs = [['a1', 'a₁', 2], ['b1', 'b₁', 1], ['c1', 'c₁', 5], ['a2', 'a₂', 1], ['b2', 'b₂', -1], ['c2', 'c₂', 1]];
    var K1 = ctl(el), K2 = ctl(el);
    defs.forEach(function (d, k) { var s = slider(k < 3 ? K1 : K2, d[1], -5, 5, 1, d[2], function (v) { S[d[0]].v = v; draw(); }); s.v = d[2]; S[d[0]] = s; });
    defs.forEach(function (d) { S[d[0]].upd(); });
    btn(K, 'Parallel (no solution)', function () { setAll([2, 1, 5, 4, 2, 3]); });
    btn(K, 'Same line (infinitely many)', function () { setAll([1, 1, 2, 2, 2, 4]); });
    btn(K, 'Reset', function () { setAll([2, 1, 5, 1, -1, 1]); });
    function setAll(v) { defs.forEach(function (d, k) { S[d[0]].value = v[k]; S[d[0]].upd(); }); }
    tryit(el, 'press “Parallel”: the determinant becomes 0 and the ranks differ. Press “Same line”: the determinant is still 0 but the ranks agree.');
  };

  /* 5 - cipher */
  INIT.cipher = function (el) {
    var b = card(el, 'Secret messages with a key matrix', 'Letters become numbers (A = 1 … Z = 26, blank = 0). Blocks of the message are multiplied by the key to encode, and by the key’s inverse to decode.', 'fa-lock');
    var box = H('div', { 'class': 'cip' }); b.appendChild(box);
    var O = out(el), K = ctl(el), inp = H('input', { type: 'text', 'class': 'viz-in', maxlength: 8, value: 'HELP', 'aria-label': 'Message (letters A to Z, up to 8)' }), sel = H('select', { 'class': 'viz-sel', 'aria-label': 'Choose a key matrix' });
    var KEYS = [{ n: 'K = [2 1; 1 1], |K| = 1', K: [[2, 1], [1, 1]], I: [[1, -1], [-1, 2]] }, { n: 'K = [3 2; 1 1], |K| = 1', K: [[3, 2], [1, 1]], I: [[1, -2], [-1, 3]] }, { n: 'K = [1 2; 2 4], |K| = 0 (singular)', K: [[1, 2], [2, 4]], I: null }];
    KEYS.forEach(function (k, i) { sel.appendChild(H('option', { value: i, text: k.n })); });
    K.appendChild(H('label', { 'class': 'viz-sl', html: 'Message ' })); K.lastChild.appendChild(inp); K.appendChild(sel);
    function draw() {
      var msg = inp.value.toUpperCase().replace(/[^A-Z]/g, ''), key = KEYS[+sel.value]; box.innerHTML = '';
      if (!msg) { O.textContent = 'Type a message using the letters A to Z.'; return; }
      var nums = msg.split('').map(function (ch) { return ch.charCodeAt(0) - 64; }); if (nums.length % 2) nums.push(0);
      var blocks = [], i; for (i = 0; i < nums.length; i += 2) blocks.push([nums[i], nums[i + 1]]);
      var enc = mul(blocks, key.K);
      box.appendChild(mdiv('Message blocks M', blocks)); box.appendChild(H('span', { 'class': 'mx-op', text: '×' }));
      box.appendChild(mdiv('Key K', key.K)); box.appendChild(H('span', { 'class': 'mx-op', text: '=' })); box.appendChild(mdiv('Coded E', enc));
      var h = 'Letters → numbers: ' + nums.join(', ') + (msg.length % 2 ? ' (padded with 0)' : '') + '<br>Coded numbers: <b>' + enc.map(function (r) { return r.join(' '); }).join(' | ') + '</b>';
      if (key.I) {
        var dec = mul(enc, key.I), txt = dec.map(function (r) { return r.map(function (n) { return n === 0 ? '_' : String.fromCharCode(64 + n); }).join(''); }).join('');
        h += '<br>Decode with K⁻¹ = [' + key.I.map(function (r) { return r.join(' '); }).join('; ') + ']: E·K⁻¹ gives back <b>' + dec.map(function (r) { return r.join(' '); }).join(' | ') + '</b> = <b>' + txt.replace(/_/g, ' ') + '</b>';
      } else h += '<br><b>This key is singular, so there is no K⁻¹:</b> the receiver cannot decode, and different messages can give the same coded numbers. A cipher key must be invertible.';
      O.innerHTML = h;
    }
    inp.addEventListener('input', draw); sel.addEventListener('change', draw); draw();
    tryit(el, 'type your own name, then switch to the singular key and see why decoding becomes impossible.');
  };

  /* 6 - translation and other matrix transformations */
  INIT.transl = function (el) {
    var b = card(el, 'Moving and reflecting a shape with matrices', 'The corners of the triangle form the columns of a matrix. <b>Adding</b> a matrix translates the shape; <b>multiplying</b> by a 2×2 matrix reflects, stretches or turns it.', 'fa-up-down-left-right');
    var P = Plane(b, { label: 'Triangle and its image', x0: -8, x1: 8, y0: -8, y1: 8, lx: 'x', ly: 'y', notap: true }), O = out(el), K = ctl(el), K2 = ctl(el);
    var T0 = [[1, 4, 2], [1, 1, 3]], mode = 0, sh, sk;
    var MODES = ['Translate by (h, k)  —  add a matrix', 'Reflect in the x-axis  —  multiply by [1 0; 0 −1]', 'Reflect in the y-axis  —  multiply by [−1 0; 0 1]', 'Stretch by 2  —  multiply by [2 0; 0 2]', 'Turn 90° anticlockwise  —  multiply by [0 −1; 1 0]'];
    var sel = H('select', { 'class': 'viz-sel', 'aria-label': 'Choose the transformation' }); MODES.forEach(function (t, i) { sel.appendChild(H('option', { value: i, text: t })); }); K.appendChild(sel);
    function img() {
      var h = +sh.value, k = +sk.value;
      if (mode === 0) return [[T0[0][0] + h, T0[0][1] + h, T0[0][2] + h], [T0[1][0] + k, T0[1][1] + k, T0[1][2] + k]];
      var M = mode === 1 ? [[1, 0], [0, -1]] : mode === 2 ? [[-1, 0], [0, 1]] : mode === 3 ? [[2, 0], [0, 2]] : [[0, -1], [1, 0]];
      return mul(M, T0);
    }
    function draw() {
      sh.parentNode.style.display = sk.parentNode.style.display = mode === 0 ? '' : 'none';
      P.clear(); var I = img(), i, o = [], n = [];
      for (i = 0; i < 3; i++) { o.push([T0[0][i], T0[1][i]]); n.push([I[0][i], I[1][i]]); }
      P.poly(o, { fill: 'rgba(148,163,184,.25)', stroke: '#94a3b8', 'stroke-width': 2 }, true); P.poly(n, { fill: 'rgba(79,70,229,.18)', stroke: C.z, 'stroke-width': 2.6 }, true);
      ['A', 'B', 'C'].forEach(function (nm, q) { P.txt(o[q][0], o[q][1], nm, { fill: '#64748b', 'font-size': 12 }, -4, 16); P.txt(n[q][0], n[q][1], nm + '′', { fill: C.z, 'font-size': 13 }, 8, -8); });
      var h = 'Original corners A(1, 1), B(4, 1), C(2, 3) → image: ' + n.map(function (p, q) { return ['A', 'B', 'C'][q] + '′(' + fmt(p[0], 0) + ', ' + fmt(p[1], 0) + ')'; }).join(', ');
      if (mode === 0) h += '<br>Matrix form: [1 4 2; 1 1 3] + [' + sh.value + ' ' + sh.value + ' ' + sh.value + '; ' + sk.value + ' ' + sk.value + ' ' + sk.value + '] = [' + I[0].join(' ') + '; ' + I[1].join(' ') + ']';
      else h += '<br>The image matrix is (the 2×2 matrix) × [1 4 2; 1 1 3] = [' + I[0].join(' ') + '; ' + I[1].join(' ') + ']';
      O.innerHTML = h.replace(/-/g, '−');
    }
    sh = slider(K2, 'h (across)', -6, 6, 1, 3, draw); sk = slider(K2, 'k (up)', -6, 6, 1, 2, draw); sh.value = 3; sk.value = 2;
    sel.addEventListener('change', function () { mode = +sel.value; draw(); });
    sh.upd(); sk.upd();
    tryit(el, 'set h = 3 and k = 2 and check one corner by adding by hand. Then try the reflections: which coordinate changes sign?');
  };

  /* 7 - network and A squared */
  INIT.netw = function (el) {
    var b = card(el, 'Networks: who is linked to whom?', 'Tick a link to connect two people. The adjacency matrix A has 1 for a link. The matrix A² counts the <b>two-step routes</b> between people.', 'fa-circle-nodes');
    var nm = ['A', 'B', 'C', 'D'], pos = [[60, 60], [240, 60], [240, 240], [60, 240]], E0 = { '0-3': 1, '1-2': 1, '1-3': 1, '2-3': 1 }, ED = {};
    var wrap = H('div', { 'class': 'mx-row' }); b.appendChild(wrap);
    var svg = E('svg', { viewBox: '0 0 300 300', 'class': 'viz-svg', role: 'img', 'aria-label': 'Four people and their links', style: 'max-width:260px' }, wrap), G = E('g', {}, svg);
    var side = H('div', { 'class': 'mx-col' }); wrap.appendChild(side); var O = out(el), K = ctl(el), i, j;
    for (i = 0; i < 4; i++) for (j = i + 1; j < 4; j++) ED[i + '-' + j] = !!E0[i + '-' + j];
    function draw() {
      G.innerHTML = '';
      Object.keys(ED).forEach(function (k) { if (ED[k]) { var p = k.split('-'); E('line', { x1: pos[p[0]][0], y1: pos[p[0]][1], x2: pos[p[1]][0], y2: pos[p[1]][1], stroke: C.z, 'stroke-width': 3, 'stroke-linecap': 'round' }, G); } });
      for (i = 0; i < 4; i++) { E('circle', { cx: pos[i][0], cy: pos[i][1], r: 20, fill: '#fff', stroke: C.z, 'stroke-width': 2.5 }, G); var t = E('text', { x: pos[i][0], y: pos[i][1] + 5, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 800, fill: C.ink }, G); t.textContent = nm[i]; }
      var A = [], r, c; for (r = 0; r < 4; r++) { A.push([]); for (c = 0; c < 4; c++) A[r].push(r === c ? 0 : (ED[Math.min(r, c) + '-' + Math.max(r, c)] ? 1 : 0)); }
      var A2 = mul(A, A); side.innerHTML = ''; side.appendChild(mdiv('A (1 = linked)', A)); side.appendChild(mdiv('A² (two-step routes)', A2));
      var deg = A.map(function (rw, q) { return nm[q] + ' has ' + rw.reduce(function (s, v) { return s + v; }, 0); });
      O.innerHTML = 'Number of links (row sums): <b>' + deg.join(', ') + '</b><br>Read A²: entry (' + nm[1] + ',' + nm[2] + ') = <b>' + A2[1][2] + '</b> two-step route' + (A2[1][2] === 1 ? '' : 's') + ' from ' + nm[1] + ' to ' + nm[2] + '; the diagonal entry (' + nm[3] + ',' + nm[3] + ') = <b>' + A2[3][3] + '</b> equals the number of links of ' + nm[3] + '.';
    }
    var chk = H('div', { 'class': 'viz-ctl' }); K.appendChild(chk);
    Object.keys(ED).forEach(function (k) {
      var p = k.split('-'), lab = H('label', { 'class': 'viz-ck' }), cb = H('input', { type: 'checkbox' }); cb.checked = ED[k];
      cb.addEventListener('change', function () { ED[k] = cb.checked; draw(); });
      lab.appendChild(cb); lab.appendChild(document.createTextNode(' ' + nm[p[0]] + '–' + nm[p[1]])); chk.appendChild(lab);
    });
    draw();
    tryit(el, 'link only A–B and B–C, then read A²: A reaches C in exactly one two-step route (through B).');
  };

  function boot() {
    var els = document.querySelectorAll('[data-viz]:not([data-mat])');
    Array.prototype.forEach.call(els, function (el) {
      var k = el.getAttribute('data-viz'); if (!INIT[k]) return; el.setAttribute('data-mat', '1');
      if (INIT[k]) { try { INIT[k](el); } catch (e) { if (window.console) console.error('viz ' + k, e); } }
    });
  }
  var earlier = window.WHAViz;
  window.WHAViz = function () { if (earlier) earlier(); boot(); };
})();
