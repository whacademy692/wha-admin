/* W.H. Academy — Sequences and Series: interactive diagrams (self-contained, CSP-safe, no libraries). */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var REDUCED = false;
  try { REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var C = { ap: '#4f46e5', gp: '#059669', hp: '#db2777', sum: '#d97706', ink: '#0f172a', mut: '#64748b', grid: '#e2e8f0', red: '#dc2626', sky: '#0ea5e9', soft: '#eef2ff' };
  var INIT = {};

  function E(n, a, p) { var e = document.createElementNS(NS, n); if (a) for (var k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
  function H(t, a, kids) {
    var e = document.createElement(t);
    if (a) for (var k in a) { if (k === 'text') e.textContent = a[k]; else if (k === 'html') e.innerHTML = a[k]; else e.setAttribute(k, a[k]); }
    (kids || []).forEach(function (c) { e.appendChild(c); }); return e;
  }
  function mg(a, b) { var o = {}, k; for (k in a) o[k] = a[k]; for (k in (b || {})) o[k] = b[k]; return o; }
  function fmt(v, d) {
    d = d == null ? 2 : d; var m = Math.pow(10, d), r = Math.round(v * m) / m; if (r === 0) r = 0;
    var s = String(r); if (Math.abs(r) >= 1e9) s = r.toExponential(2);
    return s.replace('-', '−');
  }
  function big(v) { // thousands separators for integers
    var r = Math.round(v), s = Math.abs(r).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (r < 0 ? '−' : '') + s;
  }
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a; }
  function frac(n, d) { // reduced fraction string
    if (d < 0) { n = -n; d = -d; } var g = gcd(n, d) || 1; n /= g; d /= g;
    return d === 1 ? String(n).replace('-', '−') : String(n).replace('-', '−') + '/' + d;
  }
  function kx(s, disp) { try { if (window.katex) return window.katex.renderToString(s, { throwOnError: false, displayMode: !!disp }); } catch (e) {} return s; }

  /* ---------- widget shell and controls ---------- */
  function shell(el, title, icon, cap) {
    el.className = 'viz'; el.innerHTML = '';
    el.appendChild(H('div', { 'class': 'viz-t', html: '<i class="fas fa-' + icon + '" aria-hidden="true"></i> ' + title }));
    el.appendChild(H('p', { 'class': 'viz-cap', html: cap }));
    var body = H('div', { 'class': 'viz-body' }); el.appendChild(body); return body;
  }
  function mksvg(host, w, h, label, wide) {
    return E('svg', { viewBox: '0 0 ' + w + ' ' + h, 'class': 'viz-svg' + (wide ? ' viz-wide' : ''), role: 'img', 'aria-label': label }, host);
  }
  function ctl(el) { var d = H('div', { 'class': 'viz-ctl' }); el.appendChild(d); return d; }
  function out(el) { var d = H('div', { 'class': 'viz-out', 'aria-live': 'polite' }); el.appendChild(d); return d; }
  function tryit(el, txt) { el.appendChild(H('div', { 'class': 'viz-try', html: '<b>Try this:</b> ' + txt })); }
  function btn(parent, label, cb) {
    var b = H('button', { 'class': 'viz-btn', type: 'button', text: label });
    b.addEventListener('click', function () { cb(b); }); parent.appendChild(b); return b;
  }
  function slider(parent, label, min, max, step, val, cb, dec) {
    dec = dec == null ? (step < 1 ? (step < 0.1 ? 2 : 1) : 0) : dec;
    var lab = H('label', { 'class': 'viz-sl' }), v = H('b', { text: fmt(val, dec) });
    var inp = H('input', { type: 'range', min: min, max: max, step: step, value: val, 'aria-label': label.replace(/<[^>]+>/g, '') });
    lab.appendChild(H('span', { html: label })); lab.appendChild(inp); lab.appendChild(v);
    function upd() { v.textContent = fmt(+inp.value, dec); }
    inp.addEventListener('input', function () { upd(); cb(+inp.value); });
    inp.upd = upd; inp.set = function (x) { inp.value = x; upd(); };
    inp.num = function () { return +inp.value; };
    parent.appendChild(lab); return inp;
  }
  function select(parent, opts, cb, label) {
    var s = H('select', { 'class': 'viz-sel', 'aria-label': label || 'Choose' });
    opts.forEach(function (o, i) { s.appendChild(H('option', { value: o[0], text: o[1] })); });
    s.addEventListener('change', function () { cb(s.value); }); parent.appendChild(s); return s;
  }
  function tabs(parent, items, cb, first) {
    var bs = [];
    items.forEach(function (it, i) {
      var b = btn(parent, it[1], function () { bs.forEach(function (x) { x.classList.remove('on'); }); b.classList.add('on'); cb(it[0]); });
      bs.push(b);
    });
    var f = first == null ? 0 : first; bs[f].classList.add('on'); return bs;
  }
  function text(svg, x, y, s, st) {
    var t = E('text', mg({ x: x, y: y, 'font-size': 11, fill: C.mut, 'text-anchor': 'middle' }, st), svg); t.textContent = s; return t;
  }
  function clear(g) { while (g.firstChild) g.removeChild(g.firstChild); }
  function arrow(g, x1, y1, x2, y2, col, w, dash) {
    var a = Math.atan2(y2 - y1, x2 - x1), L = 7;
    if (Math.abs(x2 - x1) + Math.abs(y2 - y1) < 3) return;
    E('line', { x1: x1, y1: y1, x2: x2 - Math.cos(a) * L * 0.6, y2: y2 - Math.sin(a) * L * 0.6, stroke: col, 'stroke-width': w || 2, 'stroke-linecap': 'round', 'stroke-dasharray': dash || '' }, g);
    E('polygon', { points: [x2, y2, x2 - L * Math.cos(a - 0.45), y2 - L * Math.sin(a - 0.45), x2 - L * Math.cos(a + 0.45), y2 - L * Math.sin(a + 0.45)].join(' '), fill: col }, g);
  }
  /* axes helper: returns mapping functions for a plot box */
  function plot(svg, box, xmin, xmax, ymin, ymax, o) {
    o = o || {};
    var P = { l: box[0], t: box[1], w: box[2], h: box[3] };
    P.X = function (x) { return P.l + (x - xmin) / (xmax - xmin) * P.w; };
    P.Y = function (y) { return P.t + P.h - (y - ymin) / (ymax - ymin) * P.h; };
    P.g = E('g', {}, svg);
    E('rect', { x: P.l, y: P.t, width: P.w, height: P.h, fill: '#fff', stroke: '#e2e8f0' }, P.g);
    if (o.xt) o.xt.forEach(function (x) { E('line', { x1: P.X(x), y1: P.t, x2: P.X(x), y2: P.t + P.h, stroke: '#f1f5f9' }, P.g); text(P.g, P.X(x), P.t + P.h + 13, o.xl ? o.xl(x) : String(x), { 'font-size': 10 }); });
    if (o.yt) o.yt.forEach(function (y) { E('line', { x1: P.l, y1: P.Y(y), x2: P.l + P.w, y2: P.Y(y), stroke: '#f1f5f9' }, P.g); text(P.g, P.l - 5, P.Y(y) + 3.5, o.yl ? o.yl(y) : fmt(y, 1), { 'font-size': 10, 'text-anchor': 'end' }); });
    if (ymin < 0 && ymax > 0) E('line', { x1: P.l, y1: P.Y(0), x2: P.l + P.w, y2: P.Y(0), stroke: '#475569', 'stroke-width': 1.3 }, P.g);
    P.d = E('g', {}, svg);
    return P;
  }
  function nice(max) { // nice axis ticks for 0..max
    if (max <= 0) return [0, 1];
    var p = Math.pow(10, Math.floor(Math.log(max) / Math.LN10)), m = max / p, s = m <= 1.2 ? 0.2 : m <= 2.5 ? 0.5 : m <= 5 ? 1 : 2;
    var step = s * p, t = [], v = 0; while (v <= max + step * 0.01 && t.length < 8) { t.push(v); v += step; } return t;
  }
  function range(lo, hi) { var a = [], i; for (i = lo; i <= hi; i++) a.push(i); return a; }
  function sum(a) { var s = 0; a.forEach(function (x) { s += x; }); return s; }

  /* ================= W1  SEQUENCE GALLERY ================= */
  INIT.zoo = function (el) {
    var body = shell(el, 'Sequence Gallery: how each kind of sequence looks', 'chart-line',
      'A sequence is a list. Pick a type, move the sliders. The <b>boxes</b> show the rule that builds each term from the one before; the <b>dots</b> show the shape on a graph (position <i>n</i> across, value up).');
    var K0 = ctl(el), K1 = ctl(el), type = 'ap', s1, s2, O;
    var svg = mksvg(body, 640, 370, 'Sequence boxes and graph', true), G = E('g', {}, svg);
    O = out(el);
    var DEF = {
      ap: { l1: 'first term a', a1: [-10, 12, 1, 2], l2: 'common difference d', a2: [-5, 6, 1, 3] },
      gp: { l1: 'first term a', a1: [1, 8, 1, 2], l2: 'common ratio r', a2: [-2, 2, 0.1, 2] },
      hp: { l1: 'first AP term p', a1: [1, 6, 1, 1], l2: 'AP difference d', a2: [0.5, 3, 0.5, 1] },
      sq: { l1: 'multiplier c', a1: [1, 4, 1, 1], l2: 'shift s', a2: [-5, 5, 1, 0] }
    };
    function terms(n) {
      var a = s1.num(), b = s2.num(), t = [], i;
      for (i = 1; i <= n; i++) {
        if (type === 'ap') t.push(a + (i - 1) * b);
        else if (type === 'gp') t.push(a * Math.pow(b, i - 1));
        else if (type === 'hp') t.push(1 / (a + (i - 1) * b));
        else t.push(a * i * i + b);
      }
      return t;
    }
    function f(x) { var a = s1.num(), b = s2.num(); return type === 'ap' ? a + (x - 1) * b : type === 'gp' ? a * Math.pow(b, x - 1) : type === 'hp' ? 1 / (a + (x - 1) * b) : a * x * x + b; }
    function draw() {
      clear(G);
      var N = 8, t = terms(N), a = s1.num(), b = s2.num(), col = type === 'ap' ? C.ap : type === 'gp' ? C.gp : type === 'hp' ? C.hp : C.sky, i;
      var bw = 66, gap = 10, x0 = 21, cxs = [];
      for (i = 0; i < N; i++) {
        var x = x0 + i * (bw + gap); cxs.push(x + bw / 2);
        E('rect', { x: x, y: 8, width: bw, height: 40, rx: 9, fill: '#fff', stroke: col, 'stroke-width': 2 }, G);
        text(G, x + 8, 17, 'a' + (i + 1), { 'font-size': 9, 'text-anchor': 'start', fill: col, 'font-weight': 700 });
        text(G, x + bw / 2, 38, fmt(t[i], type === 'hp' || type === 'gp' ? 3 : 0), { 'font-size': 14, fill: C.ink, 'font-weight': 800 });
      }
      var rule = type === 'ap' ? '+' + fmt(b, 1) : type === 'gp' ? '×' + fmt(b, 1) : type === 'hp' ? '1/a +' + fmt(b, 1) : '';
      if (type === 'ap' && b < 0) rule = fmt(b, 1);
      for (i = 0; i < N - 1 && type !== 'sq'; i++) {
        var m = (cxs[i] + cxs[i + 1]) / 2;
        E('path', { d: 'M' + cxs[i] + ',50 Q' + m + ',76 ' + cxs[i + 1] + ',50', fill: 'none', stroke: col, 'stroke-width': 1.6, 'stroke-dasharray': '3 3' }, G);
        text(G, m, 72, rule, { 'font-size': type === 'hp' ? 9 : 11, fill: col, 'font-weight': 700 });
      }
      if (type === 'sq') text(G, 320, 72, 'no constant jump or ratio: the differences themselves keep changing (' + fmt(t[1] - t[0], 0) + ', ' + fmt(t[2] - t[1], 0) + ', ' + fmt(t[3] - t[2], 0) + ', …)', { fill: C.mut, 'font-size': 11 });
      /* graph */
      var lo = Math.min(0, Math.min.apply(null, t)), hi = Math.max(0, Math.max.apply(null, t)); if (hi - lo < 1e-9) hi = lo + 1;
      var pad = (hi - lo) * 0.08; if (lo < 0) lo -= pad; hi += pad;
      var tk = []; var stp = (hi - lo) / 4, p10 = Math.pow(10, Math.floor(Math.log(stp) / Math.LN10)), nm = stp / p10, sn = nm <= 1.5 ? 1 : nm <= 3 ? 2 : nm <= 7 ? 5 : 10; stp = sn * p10;
      for (var v = Math.ceil(lo / stp) * stp; v <= hi + 1e-9; v += stp) tk.push(+v.toFixed(6));
      var P = plot(G, [62, 112, 560, 218], 0.5, 8.5, lo, hi, { xt: range(1, 8), yt: tk, yl: function (y) { return fmt(y, 2); } });
      text(G, P.l + P.w / 2, P.t + P.h + 28, 'position  n', { 'font-size': 11, fill: C.mut });
      /* trend guide */
      var pts = [], x;
      if (!(type === 'gp' && b < 0)) { for (x = 1; x <= 8.001; x += 0.1) pts.push(P.X(x) + ',' + P.Y(f(x))); E('polyline', { points: pts.join(' '), fill: 'none', stroke: col, 'stroke-width': 1.6, opacity: 0.35 }, P.d); }
      else E('polyline', { points: t.map(function (v, k) { return P.X(k + 1) + ',' + P.Y(v); }).join(' '), fill: 'none', stroke: col, 'stroke-width': 1.2, 'stroke-dasharray': '4 3', opacity: 0.5 }, P.d);
      for (i = 0; i < N; i++) {
        E('line', { x1: P.X(i + 1), y1: P.Y(0), x2: P.X(i + 1), y2: P.Y(t[i]), stroke: col, 'stroke-width': 2, opacity: 0.55 }, P.d);
        E('circle', { cx: P.X(i + 1), cy: P.Y(t[i]), r: 6, fill: col, stroke: '#fff', 'stroke-width': 2 }, P.d);
      }
      var shape = type === 'ap' ? 'a straight line (equal steps up or down)' : type === 'gp' ? (b > 1 ? 'a curve that bends upward faster and faster' : b > 0 && b < 1 ? 'a curve that flattens towards 0' : b < 0 ? 'dots jumping above and below the axis' : 'all zeros after the first term') : type === 'hp' ? 'a curve that falls steeply then flattens (reciprocals of a straight line)' : 'a parabola-like bend (a general rule)';
      text(G, P.l + 8, P.t + 16, 'Shape: ' + shape, { 'text-anchor': 'start', fill: col, 'font-weight': 700, 'font-size': 11 });
      var next = terms(10).slice(8).map(function (v) { return fmt(v, type === 'ap' || type === 'sq' ? 0 : 3); }).join(', ');
      var nth = type === 'ap' ? 'a<sub>n</sub> = a + (n − 1)d' : type === 'gp' ? 'a<sub>n</sub> = a·r<sup>n−1</sup>' : type === 'hp' ? 'a<sub>n</sub> = 1 / [p + (n − 1)d]' : 'a<sub>n</sub> = c·n² + s';
      var why = type === 'ap' ? 'Same number <b>added</b> each time → <b>A.P.</b>' : type === 'gp' ? 'Same number <b>multiplied</b> each time → <b>G.P.</b>' : type === 'hp' ? 'The <b>reciprocals</b> 1/a<sub>n</sub> form an A.P. → <b>H.P.</b>' : 'Neither a common difference nor a common ratio: just a rule.';
      O.innerHTML = why + ' &nbsp; Formula: ' + nth + ' &nbsp; Next two terms: <b>' + next + '</b>';
    }
    function build(tp) {
      type = tp; clear(K1); var d = DEF[tp];
      s1 = slider(K1, d.l1, d.a1[0], d.a1[1], d.a1[2], d.a1[3], draw); s2 = slider(K1, d.l2, d.a2[0], d.a2[1], d.a2[2], d.a2[3], function (v) { if (tp === 'gp' && Math.abs(v) < 0.05) { s2.set(0.1); } draw(); });
      draw();
    }
    tabs(K0, [['ap', 'A.P.  (add)'], ['gp', 'G.P.  (multiply)'], ['hp', 'H.P.  (reciprocal)'], ['sq', 'General rule  n²']], build, 0);
    build('ap');
    tryit(el, 'in <b>G.P.</b> drag r below 0: the dots start jumping above and below the axis (alternating signs). Drag r between 0 and 1: the terms shrink towards 0. In <b>H.P.</b> notice the curve is the “upside-down” of the A.P. line.');
  };

  /* ================= W2  SEQUENCE -> SERIES ================= */
  INIT.ser = function (el) {
    var body = shell(el, 'Sequence → Series: add the terms one by one', 'layer-group',
      'A <b>sequence</b> is the list of terms (commas). A <b>series</b> is those terms <b>added</b> (plus signs). The top picture shows the terms, the middle tape lays them end to end, and the bottom bars show the running total S<sub>n</sub> after each addition.');
    var K0 = ctl(el), K1 = ctl(el), type = 'ap', s1, s2, sn, O, timer = null, NMAX = 15;
    var svg = mksvg(body, 640, 452, 'Terms, tape and running totals', true), G = E('g', {}, svg);
    O = out(el);
    var DEF = {
      ap: { l1: 'first term a', a1: [1, 10, 1, 3], l2: 'difference d', a2: [-3, 6, 1, 2], n: 12 },
      gp: { l1: 'first term a', a1: [1, 8, 1, 4], l2: 'ratio r', a2: [-1.5, 1.5, 0.1, 0.5], n: 15 },
      hp: { l1: 'first AP term p', a1: [1, 5, 1, 1], l2: 'AP difference d', a2: [1, 3, 1, 1], n: 15 },
      sq: { l1: 'multiplier c', a1: [1, 3, 1, 1], l2: 'shift s', a2: [0, 4, 1, 0], n: 15 }
    };
    function term(i) { var a = s1.num(), b = s2.num(); return type === 'ap' ? a + (i - 1) * b : type === 'gp' ? a * Math.pow(b, i - 1) : type === 'hp' ? 1 / (a + (i - 1) * b) : a * i * i + b; }
    function draw() {
      clear(G);
      var n = sn.num(), t = [], S = [], i, run = 0, col = type === 'ap' ? C.ap : type === 'gp' ? C.gp : type === 'hp' ? C.hp : C.sky;
      for (i = 1; i <= NMAX; i++) { t.push(term(i)); run += t[i - 1]; S.push(run); }
      var tl = Math.min(0, Math.min.apply(null, t)), th = Math.max(1e-6, Math.max.apply(null, t));
      /* panel 1: terms */
      var P1 = plot(G, [52, 22, 568, 96], 0.4, NMAX + 0.6, tl, th * 1.1, { xt: range(1, NMAX), yt: [], });
      text(G, 52, 14, 'THE SEQUENCE  (terms)', { 'text-anchor': 'start', 'font-weight': 800, fill: col, 'font-size': 11 });
      for (i = 1; i <= NMAX; i++) {
        var on = i <= n, bw = P1.w / (NMAX + 0.2) * 0.6;
        var y0 = P1.Y(0), y1 = P1.Y(t[i - 1]);
        E('rect', { x: P1.X(i) - bw / 2, y: Math.min(y0, y1), width: bw, height: Math.max(1, Math.abs(y1 - y0)), fill: on ? col : '#cbd5e1', opacity: on ? 0.85 : 0.45, rx: 2 }, P1.d);
      }
      /* panel 2: tape */
      var smax = Math.max.apply(null, S.concat([0])), smin = Math.min.apply(null, S.concat([0]));
      var tapeL = 52, tapeW = 568, ty = 174, th2 = 34;
      text(G, 52, 158, 'THE SERIES TAPE  (terms laid end to end = total length Sₙ)', { 'text-anchor': 'start', 'font-weight': 800, fill: C.sum, 'font-size': 11 });
      var ssl = S.slice(0, n), tmx = Math.max.apply(null, ssl.concat([0])), tmn = Math.min.apply(null, ssl.concat([0])), scale = tapeW * 0.97 / Math.max(1e-9, tmx - tmn), xo = tapeL - tmn * scale, xx = xo;
      E('rect', { x: tapeL, y: ty, width: tapeW, height: th2, rx: 6, fill: '#f8fafc', stroke: '#e2e8f0' }, G);
      for (i = 1; i <= n; i++) {
        var w = t[i - 1] * scale, xa = Math.min(xx, xx + w), wa = Math.abs(w);
        E('rect', { x: xa, y: ty + 3, width: Math.max(wa, 0.6), height: th2 - 6, rx: 3, fill: i % 2 ? col : C.sum, opacity: 0.9, stroke: '#fff', 'stroke-width': 1 }, G);
        if (wa > 22) text(G, xa + wa / 2, ty + 22, fmt(t[i - 1], t[i - 1] % 1 ? 2 : 0), { fill: '#fff', 'font-weight': 700, 'font-size': 10 });
        xx += w;
      }
      E('line', { x1: xo, y1: ty - 4, x2: xo, y2: ty + th2 + 4, stroke: '#475569', 'stroke-width': 1.3 }, G);
      var xe = xo + S[n - 1] * scale;
      E('path', { d: 'M' + xo + ',' + (ty + th2 + 8) + ' L' + xo + ',' + (ty + th2 + 14) + ' L' + xe + ',' + (ty + th2 + 14) + ' L' + xe + ',' + (ty + th2 + 8), fill: 'none', stroke: C.sum, 'stroke-width': 2 }, G);
      text(G, (xo + xe) / 2, ty + th2 + 32, 'S' + n + ' = ' + fmt(S[n - 1], 3), { fill: C.sum, 'font-weight': 800, 'font-size': 13 });
      /* panel 3: running totals */
      var P3 = plot(G, [52, 300, 568, 112], 0.4, NMAX + 0.6, Math.min(0, smin * 1.05), Math.max(1e-6, smax * 1.1), { xt: range(1, NMAX), yt: nice(smax * 1.1), yl: function (y) { return fmt(y, y % 1 ? 1 : 0); } });
      text(G, 52, 286, 'RUNNING TOTAL  Sₙ  (after adding n terms)', { 'text-anchor': 'start', 'font-weight': 800, fill: C.sum, 'font-size': 11 });
      text(G, P3.l + P3.w / 2, P3.t + P3.h + 28, 'number of terms added, n', { fill: C.mut });
      for (i = 1; i <= NMAX; i++) {
        var on2 = i <= n, bw2 = P3.w / (NMAX + 0.2) * 0.6, a0 = P3.Y(0), a1 = P3.Y(S[i - 1]);
        E('rect', { x: P3.X(i) - bw2 / 2, y: Math.min(a0, a1), width: bw2, height: Math.max(1, Math.abs(a1 - a0)), fill: i === n ? C.red : (on2 ? C.sum : '#cbd5e1'), opacity: on2 ? 0.9 : 0.4, rx: 2 }, P3.d);
      }
      if (type === 'gp' && Math.abs(s2.num()) < 1) {
        var L = s1.num() / (1 - s2.num());
        E('line', { x1: P3.l, y1: P3.Y(L), x2: P3.l + P3.w, y2: P3.Y(L), stroke: C.red, 'stroke-width': 1.6, 'stroke-dasharray': '6 4' }, P3.d);
        text(P3.d, P3.l + P3.w - 4, P3.Y(L) - 5, 'limit  S∞ = a/(1−r) = ' + fmt(L, 3), { 'text-anchor': 'end', fill: C.red, 'font-weight': 800, 'font-size': 11 });
      }
      var shown = t.slice(0, Math.min(n, 8)).map(function (v) { return fmt(v, 3); }), more = n > 8 ? ' + … + ' + fmt(t[n - 1], 3) : '';
      var story = type === 'ap' ? 'Totals climb in a <b>curve (quadratic in n)</b>: each new term is bigger than the last.' :
        type === 'gp' ? (Math.abs(s2.num()) < 1 ? 'The totals <b>level off</b>: the new terms are too small to matter. This is the infinite G.S. idea.' : 'The totals <b>run away</b>: no sum to infinity when |r| ≥ 1.') :
          type === 'hp' ? 'Even though each term shrinks, the total keeps <b>growing without limit</b> (very slowly). A divergent series.' : 'A general series: no short formula without the sigma tools (Σk, Σk²).';
      O.innerHTML = '<b>Sequence:</b> ' + t.slice(0, Math.min(n, 8)).map(function (v) { return fmt(v, 3); }).join(', ') + (n > 8 ? ', …' : '') + '<br><b>Series:</b> ' + shown.join(' + ') + more + ' = <b>' + fmt(S[n - 1], 4) + '</b><br>' + story;
    }
    function build(tp) {
      type = tp; if (timer) { clearInterval(timer); timer = null; } clear(K1); var d = DEF[tp];
      s1 = slider(K1, d.l1, d.a1[0], d.a1[1], d.a1[2], d.a1[3], draw); s2 = slider(K1, d.l2, d.a2[0], d.a2[1], d.a2[2], d.a2[3], function (v) { if (tp === 'gp' && Math.abs(v) < 0.05) s2.set(0.1); draw(); });
      sn = slider(K1, 'terms added n', 1, NMAX, 1, d.n > 8 ? 5 : 5, draw);
      var pb = btn(K1, 'Play: add one by one', function () {
        if (timer) { clearInterval(timer); timer = null; pb.textContent = 'Play: add one by one'; return; }
        sn.set(1); draw(); pb.textContent = 'Pause';
        timer = setInterval(function () { if (sn.num() >= NMAX) { clearInterval(timer); timer = null; pb.textContent = 'Play: add one by one'; return; } sn.set(sn.num() + 1); draw(); }, REDUCED ? 100 : 650);
      });
      draw();
    }
    tabs(K0, [['ap', 'A.P. series'], ['gp', 'G.P. series'], ['hp', 'H.P. series'], ['sq', 'General Σ(c·k²+s)']], build, 0);
    build('ap');
    tryit(el, 'press <b>Add one by one</b> on each tab. A.P.: the red bar rises faster and faster. G.P. with r = 0.5: it levels off at the dashed line. H.P.: it never stops, though the terms shrink.');
  };

  /* ================= W3  A.P. STAIRCASE ================= */
  INIT.apbuild = function (el) {
    var body = shell(el, 'A.P. Builder: a staircase with equal steps', 'stairs',
      'Each bar is a term. Going from one bar to the next you always climb (or drop) the <b>same step d</b>. To reach the <i>n</i>th term from the first you take <b>n − 1</b> steps, which is exactly why a<sub>n</sub> = a + (n − 1)d.');
    var K = ctl(el), a, d, n, O, svg = mksvg(body, 640, 330, 'Arithmetic progression bars', true), G = E('g', {}, svg);
    O = out(el);
    function draw() {
      clear(G);
      var A = a.num(), D = d.num(), N = n.num(), t = [], i;
      for (i = 1; i <= N; i++) t.push(A + (i - 1) * D);
      var lo = Math.min(0, Math.min.apply(null, t)), hi = Math.max(1, Math.max.apply(null, t)), pad = (hi - lo) * 0.12;
      var P = plot(G, [50, 20, 570, 262], 0.4, 15.6, lo - (lo < 0 ? pad : 0), hi + pad, { xt: range(1, 15), yt: nice(hi + pad).concat(lo < 0 ? nice(-lo).map(function (v) { return -v; }) : []), yl: function (y) { return fmt(y, 0); } });
      text(G, P.l + P.w / 2, P.t + P.h + 30, 'position n', { fill: C.mut });
      var bw = P.w / 15.2 * 0.62, base = P.Y(0);
      for (i = 1; i <= N; i++) {
        var yv = P.Y(t[i - 1]);
        E('rect', { x: P.X(i) - bw / 2, y: Math.min(yv, base), width: bw, height: Math.max(1, Math.abs(base - yv)), fill: i === N ? C.red : C.ap, opacity: i === N ? 0.95 : 0.8, rx: 3 }, P.d);
      }
      for (i = 1; i < N && i <= 11; i++) {
        var y1 = P.Y(t[i - 1]), y2 = P.Y(t[i]), xa = P.X(i) + bw / 2, xb = P.X(i + 1) - bw / 2;
        E('line', { x1: xa, y1: y1, x2: xb, y2: y1, stroke: C.sum, 'stroke-width': 2, 'stroke-dasharray': '3 2' }, P.d);
        E('line', { x1: xb, y1: y1, x2: xb, y2: y2, stroke: C.sum, 'stroke-width': 3 }, P.d);
        if (D !== 0 && Math.abs(y2 - y1) > 12) text(P.d, xb - 4, (y1 + y2) / 2 + 4, (D > 0 ? '+' : '\u2212') + Math.abs(D), { fill: '#fff', 'font-weight': 800, 'font-size': 11, 'text-anchor': 'end', stroke: C.sum, 'stroke-width': 3, 'paint-order': 'stroke' });
      }
      E('polyline', { points: t.map(function (v, k) { return P.X(k + 1) + ',' + P.Y(v); }).join(' '), fill: 'none', stroke: C.ap, 'stroke-width': 1.5, opacity: 0.55 }, P.d);
      text(P.d, P.X(N), P.Y(t[N - 1]) - 8, 'a' + N + ' = ' + fmt(t[N - 1], 0), { fill: C.red, 'font-weight': 800, 'font-size': 12 });
      O.innerHTML = 'a<sub>' + N + '</sub> = a + (n − 1)d = ' + fmt(A, 0) + ' + (' + N + ' − 1)(' + fmt(D, 0) + ') = ' + fmt(A, 0) + ' + ' + (N - 1) + ' × ' + fmt(D, 0) + ' = <b>' + fmt(t[N - 1], 0) + '</b>. &nbsp; The bar tops lie on a <b>straight line</b> with slope d = ' + fmt(D, 0) + '.' + (D === 0 ? ' (d = 0: every term is the same, a constant sequence is still an A.P.)' : D < 0 ? ' (d is negative, so the staircase goes down.)' : '');
    }
    a = slider(K, 'first term a', -10, 20, 1, 3, draw); d = slider(K, 'common difference d', -6, 8, 1, 2, draw); n = slider(K, 'term number n', 1, 15, 1, 8, draw);
    draw();
    tryit(el, 'set d = 0 (a flat staircase), then a negative d (a staircase going down). Watch the orange step size stay the same between every pair of bars.');
  };

  /* ================= W4  INSERTING MEANS (A.P., G.P., H.P.) ================= */
  INIT.means3 = function (el) {
    var body = shell(el, 'Inserting n means between two numbers: three rules, three spacings', 'ruler-horizontal',
      'Put the <b>same two end numbers</b> A and B on a line and insert m numbers in between by each rule. <b>A.P.</b> means are spaced evenly. <b>G.P.</b> means are spaced by a constant ratio (they crowd towards the smaller end). <b>H.P.</b> means crowd even more.');
    var K = ctl(el), A, B, M, O, svg = mksvg(body, 640, 270, 'Means inserted by three rules', true), G = E('g', {}, svg);
    O = out(el);
    function draw() {
      clear(G);
      var a = A.num(), b = B.num(), m = M.num(), i;
      if (b <= a) { b = a + 1; }
      var rows = [], dA = (b - a) / (m + 1), r = Math.pow(b / a, 1 / (m + 1)), dH = (1 / b - 1 / a) / (m + 1);
      var ap = [], gp = [], hp = [];
      for (i = 0; i <= m + 1; i++) { ap.push(a + i * dA); gp.push(a * Math.pow(r, i)); hp.push(1 / (1 / a + i * dH)); }
      var L = 50, W = 540, X = function (v) { return L + (v - a) / (b - a) * W; };
      var defs = [['A.P. means', ap, C.ap, 'equal gaps  d = ' + fmt(dA, 3)], ['G.P. means', gp, C.gp, 'equal ratio  r = ' + fmt(r, 3)], ['H.P. means', hp, C.hp, 'reciprocals have equal gaps  = ' + fmt(dH, 4)]];
      defs.forEach(function (df, k) {
        var y = 70 + k * 78;
        text(G, 20, y - 28, df[0] + ':  ' + df[3], { 'text-anchor': 'start', fill: df[2], 'font-weight': 800, 'font-size': 12 });
        E('line', { x1: L, y1: y, x2: L + W, y2: y, stroke: '#cbd5e1', 'stroke-width': 3, 'stroke-linecap': 'round' }, G);
        df[1].forEach(function (v, j) {
          var end = j === 0 || j === m + 1;
          E('circle', { cx: X(v), cy: y, r: end ? 7 : 6, fill: end ? C.ink : df[2], stroke: '#fff', 'stroke-width': 2 }, G);
          var side = (j % 2 === 0) ? -12 : 22;
          if (!df.last) df.last = { up: -99, dn: -99 };
          var key = side < 0 ? 'up' : 'dn', px = X(v);
          if (end || px - df.last[key] > 30) { text(G, px, y + side, fmt(v, 2), { fill: end ? C.ink : df[2], 'font-weight': 700, 'font-size': 10.5 }); df.last[key] = px; }
        });
      });
      O.innerHTML = 'Between <b>' + fmt(a, 0) + '</b> and <b>' + fmt(b, 0) + '</b> with ' + m + ' mean' + (m > 1 ? 's' : '') + ': &nbsp; d = (B − A)/(m + 1) = <b>' + fmt(dA, 3) + '</b>; &nbsp; r = (B/A)<sup>1/(m+1)</sup> = <b>' + fmt(r, 3) + '</b>. ' + (m === 1 ? ' With m = 1 the single means are <b>A.M. = ' + fmt(ap[1], 3) + '</b>, <b>G.M. = ' + fmt(gp[1], 3) + '</b>, <b>H.M. = ' + fmt(hp[1], 3) + '</b>: always A.M. ≥ G.M. ≥ H.M.' : 'Set m = 1 to see the three famous means A.M., G.M., H.M.');
    }
    A = slider(K, 'end A', 1, 20, 1, 2, function () { if (B.num() <= A.num()) B.set(A.num() + 1); draw(); }); B = slider(K, 'end B', 2, 100, 1, 32, function () { if (B.num() <= A.num()) A.set(B.num() - 1); draw(); }); M = slider(K, 'means inserted m', 1, 8, 1, 4, draw);
    draw();
    tryit(el, 'make B much larger than A (for example 2 and 100). The G.P. and H.P. means bunch up near A, while the A.P. means stay evenly spread.');
  };

  /* ================= W5  GAUSS PAIRING ================= */
  INIT.gauss = function (el) {
    var body = shell(el, 'Gauss’ trick: why Sₙ = n/2 · (a₁ + aₙ)', 'table-cells-large',
      'Write the A.P. forwards (blue) and backwards (pink). Every pair of stacked bars has the <b>same total height</b> a₁ + aₙ, so the two copies make a perfect rectangle with n columns. One copy is <b>half</b> of that rectangle.');
    var K0 = ctl(el), K = ctl(el), a, d, n, mode = 1, O, svg = mksvg(body, 640, 320, 'Gauss pairing of an arithmetic series', true), G = E('g', {}, svg);
    O = out(el);
    function draw() {
      clear(G);
      var A = a.num(), D = d.num(), N = n.num(), t = [], i;
      for (i = 1; i <= N; i++) t.push(A + (i - 1) * D);
      var tot = A + t[N - 1], cw = 560 / N, bw = cw * 0.8, L = 40;
      var Hh = mode === 3 ? 250 : 125, scale = Hh / tot;
      if (mode === 1) {
        for (i = 0; i < N; i++) { E('rect', { x: L + i * cw + (cw - bw) / 2, y: 280 - t[i] * scale * 1.6, width: bw, height: t[i] * scale * 1.6, fill: C.ap, opacity: 0.85, rx: 2 }, G); }
        text(G, 320, 18, 'The terms a₁, a₂, …, aₙ as bars', { fill: C.ap, 'font-weight': 800, 'font-size': 12 });
      } else if (mode === 2) {
        for (i = 0; i < N; i++) {
          E('rect', { x: L + i * cw + (cw - bw) / 2, y: 140 - t[i] * scale, width: bw, height: t[i] * scale, fill: C.ap, opacity: 0.85, rx: 2 }, G);
          E('rect', { x: L + i * cw + (cw - bw) / 2, y: 175, width: bw, height: t[N - 1 - i] * scale, fill: C.hp, opacity: 0.85, rx: 2 }, G);
        }
        text(G, 320, 18, 'Forwards (blue)  and  backwards (pink)', { fill: C.ink, 'font-weight': 800, 'font-size': 12 });
        text(G, 320, 304, 'aₙ, aₙ₋₁, …, a₁  → same bars in reverse order', { fill: C.hp });
      } else {
        for (i = 0; i < N; i++) {
          var h1 = t[i] * scale, h2 = t[N - 1 - i] * scale, x = L + i * cw + (cw - bw) / 2;
          E('rect', { x: x, y: 280 - h1, width: bw, height: h1, fill: C.ap, opacity: 0.85 }, G);
          E('rect', { x: x, y: 280 - h1 - h2, width: bw, height: h2, fill: C.hp, opacity: 0.85 }, G);
        }
        E('rect', { x: L, y: 280 - Hh, width: N * cw, height: Hh, fill: 'none', stroke: C.ink, 'stroke-width': 2, 'stroke-dasharray': '6 4' }, G);
        text(G, 320, 18, 'Stacked: every column is exactly ' + fmt(tot, 0) + ' tall → a rectangle  ' + N + ' × ' + fmt(tot, 0), { fill: C.ink, 'font-weight': 800, 'font-size': 12 });
        E('line', { x1: L - 8, y1: 280, x2: L - 8, y2: 280 - Hh, stroke: C.sum, 'stroke-width': 2 }, G);
        text(G, L - 12, 280 - Hh / 2, 'a₁ + aₙ = ' + fmt(tot, 0), { fill: C.sum, 'font-weight': 800, 'text-anchor': 'end' });
      }
      var S = N * tot / 2;
      O.innerHTML = mode < 3 ? 'The terms: ' + t.slice(0, 8).join(', ') + (N > 8 ? ', …, ' + t[N - 1] : '') + '. Add the reversed copy next.' :
        'Two copies = <b>' + N + ' × ' + fmt(tot, 0) + ' = ' + fmt(N * tot, 0) + '</b>, so one copy is half: <b>S<sub>' + N + '</sub> = ' + N + '/2 × ' + fmt(tot, 0) + ' = ' + fmt(S, 0) + '</b>. &nbsp; Check by adding: ' + fmt(sum(t), 0) + '.';
    }
    tabs(K0, [[1, '1  The terms'], [2, '2  Add a reversed copy'], [3, '3  Stack them']], function (m) { mode = m; draw(); }, 0);
    a = slider(K, 'first term a', 1, 10, 1, 2, draw); d = slider(K, 'difference d', 1, 5, 1, 3, draw); n = slider(K, 'number of terms n', 2, 14, 1, 8, draw);
    draw();
    tryit(el, 'go to tab 3 and change n. The rectangle always has height a₁ + aₙ, so Sₙ is always <b>half</b> of n times that height. For odd n the middle term is the average, so Sₙ = n × (middle term).');
  };

  /* ================= W6  G.P. BARS ================= */
  INIT.gpbuild = function (el) {
    var body = shell(el, 'G.P. Builder: multiply by the same ratio every time', 'arrow-trend-up',
      'Each bar is the previous bar <b>times r</b>. If r > 1 the bars <b>explode</b>; if 0 < r < 1 they <b>shrink towards 0</b>; if r is negative they <b>flip above and below the axis</b>. Tick “log scale”: a G.P. becomes a straight line (its logarithms form an A.P.).');
    var K = ctl(el), a, r, n, ck, O, svg = mksvg(body, 640, 330, 'Geometric progression bars', true), G = E('g', {}, svg);
    O = out(el);
    function draw() {
      clear(G);
      var A = a.num(), R = r.num(), N = n.num(), t = [], i, lg = ck.checked && R > 0;
      for (i = 1; i <= N; i++) t.push(A * Math.pow(R, i - 1));
      var hi = Math.max(1e-9, Math.max.apply(null, t)), lo = Math.min(0, Math.min.apply(null, t));
      var P, vy;
      if (lg) {
        var lv = t.map(function (v) { return Math.log(v) / Math.LN10; }), lmin = Math.min.apply(null, lv), lmax = Math.max.apply(null, lv); if (lmax - lmin < 0.3) { lmax += 0.2; lmin -= 0.2; }
        P = plot(G, [58, 20, 562, 260], 0.4, 12.6, lmin - 0.2, lmax + 0.2, { xt: range(1, 12), yt: [], });
        vy = function (v) { return P.Y(Math.log(v) / Math.LN10); };
        for (var e = Math.ceil(lmin - 0.2); e <= Math.floor(lmax + 0.2); e++) { E('line', { x1: P.l, y1: P.Y(e), x2: P.l + P.w, y2: P.Y(e), stroke: '#f1f5f9' }, P.g); text(P.g, P.l - 5, P.Y(e) + 3.5, '10^' + e, { 'text-anchor': 'end', 'font-size': 10 }); }
        var pts = t.map(function (v, k) { return P.X(k + 1) + ',' + vy(v); }).join(' ');
        E('polyline', { points: pts, fill: 'none', stroke: C.gp, 'stroke-width': 2.4 }, P.d);
        t.forEach(function (v, k) { E('circle', { cx: P.X(k + 1), cy: vy(v), r: 5.5, fill: k === N - 1 ? C.red : C.gp, stroke: '#fff', 'stroke-width': 2 }, P.d); });
        text(G, P.l + P.w - 4, P.t + 16, 'log scale: a straight line', { 'text-anchor': 'end', fill: C.gp, 'font-weight': 800 });
      } else {
        P = plot(G, [58, 20, 562, 260], 0.4, 12.6, lo * 1.15, hi * 1.15, { xt: range(1, 12), yt: nice(hi * 1.15).concat(lo < 0 ? nice(-lo * 1.15).map(function (v) { return -v; }) : []), yl: function (y) { return Math.abs(y) >= 1000 ? big(y) : fmt(y, y % 1 ? 1 : 0); } });
        var b0 = P.Y(0), bw = P.w / 12.2 * 0.62;
        t.forEach(function (v, k) {
          var y = P.Y(v);
          E('rect', { x: P.X(k + 1) - bw / 2, y: Math.min(y, b0), width: bw, height: Math.max(1, Math.abs(b0 - y)), fill: k === N - 1 ? C.red : C.gp, opacity: k === N - 1 ? 0.95 : 0.8, rx: 3 }, P.d);
        });
      }
      text(G, P.l + P.w / 2, P.t + P.h + 30, 'position n', { fill: C.mut });
      var kind = R > 1 ? 'r > 1: growth, the terms blow up' : R === 1 ? 'r = 1: constant sequence' : R > 0 ? '0 < r < 1: decay, terms head to 0' : R > -1 ? '−1 < r < 0: alternating signs and shrinking' : R === -1 ? 'r = −1: terms flip between a and −a' : 'r < −1: alternating signs and growing';
      O.innerHTML = 'a<sub>' + N + '</sub> = a·r<sup>n−1</sup> = ' + fmt(A, 0) + ' × (' + fmt(R, 1) + ')<sup>' + (N - 1) + '</sup> = <b>' + (Math.abs(t[N - 1]) >= 1e6 ? fmt(t[N - 1], 0) : fmt(t[N - 1], 4)) + '</b>. &nbsp; <b>' + kind + '</b>.';
    }
    a = slider(K, 'first term a', 1, 8, 1, 2, draw); r = slider(K, 'common ratio r', -2, 3, 0.1, 1.5, function (v) { if (Math.abs(v) < 0.05) r.set(0.1); draw(); }); n = slider(K, 'term number n', 1, 12, 1, 8, draw);
    var lab = H('label', { 'class': 'viz-ck' }); ck = H('input', { type: 'checkbox' }); lab.appendChild(ck); lab.appendChild(document.createTextNode(' log scale (r > 0)')); K.appendChild(lab); ck.addEventListener('change', draw);
    draw();
    tryit(el, 'slide r through 1.5 → 0.5 → −0.5 → −1.5. Then tick <b>log scale</b> with r = 2: the explosion turns into a straight line.');
  };

  /* ================= W7  INFINITE G.S. ================= */
  INIT.inf = function (el) {
    var body = shell(el, 'Infinite G.S.: when does adding forever give a finite answer?', 'infinity',
      'Add the terms of a G.P. one at a time. If |r| < 1 each new piece is smaller, the running total creeps up to the limit <b>a / (1 − r)</b> and the leftover gap shrinks to nothing. If |r| ≥ 1 the pieces never get small enough: there is no sum to infinity.');
    var K0 = ctl(el), K = ctl(el), a, r, n, mode = 'line', O, svg = mksvg(body, 640, 330, 'Partial sums approaching a limit', true), G = E('g', {}, svg);
    O = out(el);
    function draw() {
      clear(G);
      var A = a.num(), R = r.num(), N = n.num(), i, S = [], run = 0, t = [];
      for (i = 1; i <= 24; i++) { var v = A * Math.pow(R, i - 1); t.push(v); run += v; S.push(run); }
      var conv = Math.abs(R) < 1, Lm = conv ? A / (1 - R) : null;
      if (mode === 'square') {
        var s = 250, x0 = 195, y0 = 40, cx = x0, cy = y0, w = s, h = s, col = ['#4f46e5', '#0ea5e9', '#059669', '#d97706', '#db2777', '#7c3aed', '#14b8a6', '#f59e0b'];
        E('rect', { x: x0, y: y0, width: s, height: s, fill: '#f8fafc', stroke: C.ink, 'stroke-width': 2 }, G);
        for (i = 1; i <= N && i <= 10; i++) {
          var rw, rh, rx, ry;
          if (i % 2) { rw = w / 2; rh = h; rx = cx; ry = cy; cx += rw; w -= rw; } else { rw = w; rh = h / 2; rx = cx; ry = cy; cy += rh; h -= rh; }
          E('rect', { x: rx, y: ry, width: rw, height: rh, fill: col[(i - 1) % 8], opacity: 0.85, stroke: '#fff', 'stroke-width': 1.5 }, G);
          if (rw > 22 && rh > 16) text(G, rx + rw / 2, ry + rh / 2 + 4, '1/' + Math.pow(2, i), { fill: '#fff', 'font-weight': 800, 'font-size': Math.min(14, rw / 3.5) });
        }
        text(G, 320, 28, 'Zeno’s square: ½ + ¼ + ⅛ + … fills the whole unit square', { fill: C.ink, 'font-weight': 800, 'font-size': 12 });
        var fill = 1 - Math.pow(0.5, Math.min(N, 10));
        O.innerHTML = 'After ' + N + ' pieces the filled area is <b>' + frac(Math.pow(2, Math.min(N, 10)) - 1, Math.pow(2, Math.min(N, 10))) + ' = ' + fmt(fill, 5) + '</b>; the unfilled gap is only 1/2<sup>' + N + '</sup>. The limit is a/(1 − r) = (1/2)/(1 − 1/2) = <b>1</b>.';
        return;
      }
      /* line view */
      var smax = conv ? Math.max(Lm, Math.max.apply(null, S.slice(0, N))) : Math.max.apply(null, S.slice(0, N).concat([1])), smin = Math.min(0, Math.min.apply(null, S.slice(0, N)));
      var sc = 560 / (smax - smin) * 0.97, x0 = 40 - smin * sc, xx = x0;
      text(G, 40, 16, 'Pieces laid end to end on a number line', { 'text-anchor': 'start', fill: C.mut, 'font-weight': 700 });
      E('rect', { x: 40, y: 26, width: 560, height: 32, rx: 6, fill: '#f8fafc', stroke: '#e2e8f0' }, G);
      for (i = 1; i <= N; i++) {
        var w2 = t[i - 1] * sc, xa = Math.min(xx, xx + w2);
        E('rect', { x: xa, y: 29, width: Math.max(Math.abs(w2), 0.7), height: 26, fill: i % 2 ? C.gp : C.sum, opacity: 0.88, stroke: '#fff', 'stroke-width': 0.8 }, G);
        xx += w2;
      }
      if (conv) { var xl = x0 + Lm * sc; E('line', { x1: xl, y1: 20, x2: xl, y2: 66, stroke: C.red, 'stroke-width': 2.2, 'stroke-dasharray': '5 3' }, G); text(G, xl, 78, 'limit ' + fmt(Lm, 3), { fill: C.red, 'font-weight': 800 }); }
      var P = plot(G, [58, 112, 562, 170], 0.4, 24.6, Math.min(0, smin), (conv ? Math.max(Lm, Math.max.apply(null, S)) : Math.max.apply(null, S.concat([1]))) * 1.1, { xt: [1, 4, 8, 12, 16, 20, 24], yt: [], });
      text(G, P.l + P.w / 2, P.t + P.h + 28, 'number of terms added, n', { fill: C.mut });
      S.forEach(function (v, k) { if (k < 24) E('circle', { cx: P.X(k + 1), cy: P.Y(v), r: k + 1 === N ? 6 : 3.6, fill: k + 1 === N ? C.red : (k + 1 < N ? C.sum : '#cbd5e1'), stroke: '#fff', 'stroke-width': 1 }, P.d); });
      if (conv) { E('line', { x1: P.l, y1: P.Y(Lm), x2: P.l + P.w, y2: P.Y(Lm), stroke: C.red, 'stroke-width': 1.6, 'stroke-dasharray': '6 4' }, P.d); text(P.d, P.l + P.w - 3, P.Y(Lm) - 5, 'S∞ = a/(1−r) = ' + fmt(Lm, 3), { 'text-anchor': 'end', fill: C.red, 'font-weight': 800 }); }
      O.innerHTML = conv ? 'S<sub>' + N + '</sub> = <b>' + fmt(S[N - 1], 5) + '</b>, limit S<sub>∞</sub> = a/(1 − r) = ' + fmt(A, 0) + '/(1 − ' + fmt(R, 2) + ') = <b>' + fmt(Lm, 5) + '</b>. Gap left = ' + fmt(Lm - S[N - 1], 5) + ' (it shrinks by the factor r each time).' : '|r| = ' + fmt(Math.abs(R), 2) + ' ≥ 1: S<sub>' + N + '</sub> = ' + fmt(S[N - 1], 2) + ' and the totals ' + (R <= -1 ? 'keep swinging' : 'keep growing') + '. <b>No sum to infinity</b> (the series diverges).';
    }
    tabs(K0, [['line', 'Number line + running total'], ['square', 'Zeno’s square (r = ½)']], function (m) { mode = m; K.style.display = m === 'square' ? 'none' : ''; if (m === 'square') { n.set(Math.min(n.num(), 10)); } draw(); }, 0);
    a = slider(K, 'first term a', 1, 8, 1, 4, draw); r = slider(K, 'common ratio r', -1.5, 1.5, 0.05, 0.5, function (v) { draw(); }, 2); n = slider(K, 'terms added n', 1, 24, 1, 6, draw);
    var sqn = btn(K0, 'Next piece', function () { if (mode !== 'square') { n.set(Math.min(24, n.num() + 1)); } else { n.set(n.num() >= 10 ? 1 : n.num() + 1); } draw(); });
    draw();
    tryit(el, 'try r = 0.9 (slow, but it still settles), then r = 1.1 or −1.2 (no limit). In the square view press <b>next piece</b>: ½, ¼, ⅛, … eventually fill the whole square.');
  };

  /* ================= W8  H.P. = reciprocals of an A.P. ================= */
  INIT.hpview = function (el) {
    var body = shell(el, 'H.P.: take the reciprocal of an A.P.', 'wave-square',
      'A sequence is a <b>harmonic progression</b> when the <b>reciprocals</b> of its terms form an A.P. Top: the A.P. of reciprocals (a straight line). Bottom: the H.P. itself, each dot is 1 ÷ the dot above it. (The name comes from music: strings of length 1, ½, ⅓, ¼, … sound the harmonics.)');
    var K = ctl(el), p, d, n, O, svg = mksvg(body, 640, 392, 'A.P. of reciprocals and the H.P.', true), G = E('g', {}, svg);
    O = out(el);
    function draw() {
      clear(G);
      var P0 = p.num(), D = d.num(), N = n.num(), i, ap = [], hp = [];
      for (i = 1; i <= 10; i++) { ap.push(P0 + (i - 1) * D); hp.push(1 / ap[i - 1]); }
      var Pa = plot(G, [58, 22, 562, 124], 0.4, 10.6, 0, ap[9] * 1.12, { xt: range(1, 10), yt: nice(ap[9] * 1.12), yl: function (y) { return fmt(y, 1); } });
      text(G, 58, 14, 'A.P. of the reciprocals  (straight line)', { 'text-anchor': 'start', fill: C.ap, 'font-weight': 800, 'font-size': 11 });
      var Ph = plot(G, [58, 208, 562, 136], 0.4, 10.6, 0, hp[0] * 1.12, { xt: range(1, 10), yt: nice(hp[0] * 1.12), yl: function (y) { return fmt(y, 2); } });
      text(G, 58, 198, 'H.P.  (the reciprocals again: a curve)', { 'text-anchor': 'start', fill: C.hp, 'font-weight': 800, 'font-size': 11 });
      text(G, Ph.l + Ph.w / 2, Ph.t + Ph.h + 30, 'position n', { fill: C.mut });
      var pa = [], ph = [];
      for (i = 1; i <= 10; i++) {
        var on = i <= N;
        E('line', { x1: Pa.X(i), y1: Pa.Y(ap[i - 1]), x2: Ph.X(i), y2: Ph.Y(hp[i - 1]), stroke: on ? '#f59e0b' : '#e2e8f0', 'stroke-width': 1.2, 'stroke-dasharray': '3 3' }, G);
        E('line', { x1: Pa.X(i), y1: Pa.Y(0), x2: Pa.X(i), y2: Pa.Y(ap[i - 1]), stroke: C.ap, 'stroke-width': 2, opacity: on ? 0.5 : 0.15 }, Pa.d);
        E('circle', { cx: Pa.X(i), cy: Pa.Y(ap[i - 1]), r: 5.5, fill: on ? C.ap : '#cbd5e1', stroke: '#fff', 'stroke-width': 2 }, Pa.d);
        E('line', { x1: Ph.X(i), y1: Ph.Y(0), x2: Ph.X(i), y2: Ph.Y(hp[i - 1]), stroke: C.hp, 'stroke-width': 2, opacity: on ? 0.5 : 0.15 }, Ph.d);
        E('circle', { cx: Ph.X(i), cy: Ph.Y(hp[i - 1]), r: 5.5, fill: on ? C.hp : '#cbd5e1', stroke: '#fff', 'stroke-width': 2 }, Ph.d);
      }
      var list = []; for (i = 0; i < Math.min(N, 6); i++) list.push('1/' + fmt(ap[i], 1));
      O.innerHTML = 'Reciprocals (A.P.): ' + ap.slice(0, Math.min(N, 6)).map(function (v) { return fmt(v, 1); }).join(', ') + (N > 6 ? ', …' : '') + ' &nbsp; with common difference <b>' + fmt(D, 1) + '</b>.<br>H.P.: <b>' + list.join(', ') + (N > 6 ? ', …' : '') + '</b> &nbsp; → a<sub>' + N + '</sub> = 1 / [' + fmt(P0, 1) + ' + (' + N + ' − 1)(' + fmt(D, 1) + ')] = <b>' + fmt(hp[N - 1], 4) + '</b>.';
    }
    p = slider(K, 'first reciprocal p', 1, 6, 1, 1, draw); d = slider(K, 'difference of reciprocals d', 0.5, 3, 0.5, 1, draw, 1); n = slider(K, 'highlight n terms', 1, 10, 1, 6, draw);
    draw();
    tryit(el, 'To work with an H.P. never touch the H.P. directly: <b>flip every term</b>, solve the A.P. problem, then flip the answer back. The dashed lines show the flip.');
  };

  /* ================= W9  A.M., G.M., H.M. GEOMETRY ================= */
  INIT.agh = function (el) {
    var body = shell(el, 'A.M., G.M., H.M. in one picture', 'compass-drafting',
      'Cut a line into pieces a and b and draw a semicircle on it. The <b>radius</b> is the A.M.; the <b>height</b> above the cut is the G.M.; and the <b>top piece R–F</b> of the radius is the H.M. (F is the foot of the perpendicular from P). You can see A.M. ≥ G.M. ≥ H.M. and also A·H = G².');
    var K = ctl(el), a, b, O, svg = mksvg(body, 640, 340, 'Semicircle showing arithmetic, geometric and harmonic means', true), G = E('g', {}, svg);
    O = out(el);
    function draw() {
      clear(G);
      var A = a.num(), B = b.num(), Am = (A + B) / 2, Gm = Math.sqrt(A * B), Hm = 2 * A * B / (A + B);
      var s = 520 / (A + B), x0 = 60, y0 = 290, Px = x0 + A * s, Ox = x0 + Am * s, Rx = Px, Ry = y0 - Gm * s;
      E('path', { d: 'M' + x0 + ',' + y0 + ' A' + (Am * s) + ',' + (Am * s) + ' 0 0 1 ' + (x0 + (A + B) * s) + ',' + y0, fill: '#f8fafc', stroke: '#94a3b8', 'stroke-width': 2 }, G);
      E('line', { x1: x0, y1: y0, x2: x0 + (A + B) * s, y2: y0, stroke: '#475569', 'stroke-width': 2.5 }, G);
      E('line', { x1: x0, y1: y0 + 16, x2: Px, y2: y0 + 16, stroke: C.ap, 'stroke-width': 3 }, G); text(G, (x0 + Px) / 2, y0 + 32, 'a = ' + fmt(A, 0), { fill: C.ap, 'font-weight': 800 });
      E('line', { x1: Px, y1: y0 + 16, x2: x0 + (A + B) * s, y2: y0 + 16, stroke: C.sky, 'stroke-width': 3 }, G); text(G, (Px + x0 + (A + B) * s) / 2, y0 + 32, 'b = ' + fmt(B, 0), { fill: C.sky, 'font-weight': 800 });
      /* foot of perpendicular from P to OR */
      var vx = Rx - Ox, vy = Ry - y0, L2 = vx * vx + vy * vy, tt = ((Px - Ox) * vx + (y0 - y0) * vy) / L2, Fx = Ox + tt * vx, Fy = y0 + tt * vy;
      E('line', { x1: Ox, y1: y0, x2: Rx, y2: Ry, stroke: C.sum, 'stroke-width': 3.2, 'stroke-linecap': 'round' }, G);
      E('line', { x1: Px, y1: y0, x2: Rx, y2: Ry, stroke: C.gp, 'stroke-width': 3.2, 'stroke-linecap': 'round' }, G);
      E('line', { x1: Px, y1: y0, x2: Fx, y2: Fy, stroke: '#94a3b8', 'stroke-width': 1.5, 'stroke-dasharray': '4 3' }, G);
      E('line', { x1: Rx, y1: Ry, x2: Fx, y2: Fy, stroke: C.hp, 'stroke-width': 5, 'stroke-linecap': 'round' }, G);
      [[Ox, y0, 'O'], [Px, y0, 'P'], [Rx, Ry, 'R'], [Fx, Fy, 'F']].forEach(function (q) { E('circle', { cx: q[0], cy: q[1], r: 4.5, fill: C.ink }, G); text(G, q[0] + (q[2] === 'R' ? -10 : q[2] === 'F' ? 11 : 0), q[1] + (q[2] === 'O' || q[2] === 'P' ? -9 : q[2] === 'R' ? -3 : 3), q[2], { fill: C.ink, 'font-weight': 800, 'font-size': 12 }); });
      text(G, Ox + (Rx - Ox) / 2 + (Rx < Ox ? 52 : -52), y0 + (Ry - y0) / 2 - 18, 'A.M. = ' + fmt(Am, 2), { fill: C.sum, 'font-weight': 800, 'font-size': 13 });
      text(G, Rx - 44 + (Rx < Ox ? 0 : 0), (Ry + y0) / 2 + 16, 'G.M. = ' + fmt(Gm, 2), { fill: C.gp, 'font-weight': 800, 'font-size': 13 });
      text(G, Fx + (Rx < Ox ? -54 : 54), Fy - 14, 'H.M. = ' + fmt(Hm, 2), { fill: C.hp, 'font-weight': 800, 'font-size': 13 });
      O.innerHTML = 'A.M. = (a + b)/2 = <b>' + fmt(Am, 3) + '</b> &nbsp; G.M. = √(ab) = <b>' + fmt(Gm, 3) + '</b> &nbsp; H.M. = 2ab/(a + b) = <b>' + fmt(Hm, 3) + '</b>.<br>Check: A.M. × H.M. = ' + fmt(Am * Hm, 3) + ' = (G.M.)² = ' + fmt(Gm * Gm, 3) + '. &nbsp;' + (A === B ? 'When a = b all three means are equal.' : 'A.M. > G.M. > H.M. whenever a ≠ b.');
    }
    a = slider(K, 'piece a', 1, 20, 1, 4, draw); b = slider(K, 'piece b', 1, 20, 1, 12, draw);
    draw();
    tryit(el, 'set a = b: the point P slides to the centre O and the three lengths become equal. Pull a and b apart: the pink H.M. shrinks fastest.');
  };

  /* ================= W10  RECURRING DECIMAL MACHINE ================= */
  INIT.recur = function (el) {
    var body = shell(el, 'Recurring decimal machine: a G.S. in disguise', 'repeat',
      'A repeating decimal such as 0.333… is the sum of an infinite G.P.: 0.3 + 0.03 + 0.003 + … with first term a and ratio r = 1/10<sup>k</sup> (k = length of the repeating block). Then it equals <b>a / (1 − r)</b>, a fraction.');
    var K = ctl(el), O = out(el), wh, nr, rp, fx, svg = mksvg(body, 640, 170, 'Partial sums of a recurring decimal', true), G = E('g', {}, svg);
    function clean(s) { return (s || '').replace(/[^0-9]/g, '').slice(0, 6); }
    function draw() {
      clear(G);
      var w = clean(wh.value) || '0', p = clean(nr.value), q = clean(rp.value);
      if (!q || /^0+$/.test(q)) { O.innerHTML = 'Type at least one repeating digit that is not 0.'; return; }
      var u = p.length, v = q.length;
      /* value = w + (pq - p)/(10^u (10^v - 1)) using BigInt-free exact integers (digits <= 12) */
      var pq = parseInt(p + q, 10), pp = p ? parseInt(p, 10) : 0, den = Math.pow(10, u) * (Math.pow(10, v) - 1), numr = pq - pp;
      var wn = parseInt(w, 10); var tn = numr + wn * den, td = den, g = gcd(tn, td); tn /= g; td /= g;
      var first = parseInt(q, 10) / Math.pow(10, u + v), rr = Math.pow(10, -v);
      /* decimal line */
      var dec = w + '.' + p + '<u>' + q + '</u>' + '<u>' + q + '</u>' + '…';
      var parts = [], run = (p ? pp / Math.pow(10, u) : 0) + wn, S = []; if (p) parts.push(fmt(pp / Math.pow(10, u), 6));
      var tt = first;
      for (var i = 0; i < 6; i++) { run += tt; S.push(run); tt *= rr; }
      var val = tn / td, lo = Math.min(S[0], val) - Math.abs(val - S[0]) * 0.15, hi = Math.max(val, S[S.length - 1]) + Math.abs(val - S[0]) * 0.15 + 1e-9;
      var X = function (x) { return 40 + (x - lo) / (hi - lo) * 560; };
      E('line', { x1: 40, y1: 95, x2: 600, y2: 95, stroke: '#cbd5e1', 'stroke-width': 3, 'stroke-linecap': 'round' }, G);
      S.forEach(function (sv, k) { E('circle', { cx: X(sv), cy: 95, r: 5, fill: C.sum, stroke: '#fff', 'stroke-width': 1.6 }, G); if (k < 3) text(G, X(sv), 78 - (k % 2) * 16, fmt(sv, 6), { fill: C.sum, 'font-size': 10, 'font-weight': 700 }); });
      E('line', { x1: X(val), y1: 60, x2: X(val), y2: 125, stroke: C.red, 'stroke-width': 2.4, 'stroke-dasharray': '5 3' }, G);
      text(G, X(val), 142, 'exact value ' + frac(tn, td), { fill: C.red, 'font-weight': 800, 'font-size': 12 });
      text(G, 40, 24, 'Partial sums (orange dots) close in on the exact fraction (red line)', { 'text-anchor': 'start', fill: C.mut, 'font-weight': 700 });
      O.innerHTML = '<b>' + dec + '</b><br>' + (p ? 'Non-repeating part: ' + fmt(pp / Math.pow(10, u), 6) + '. ' : '') + 'Repeating part is a G.S. with first term a = ' + fmt(first, 8) + ' and r = 1/10<sup>' + v + '</sup> = ' + fmt(rr, 6) + '. <br>Sum = a/(1 − r) = ' + fmt(first, 8) + ' / ' + fmt(1 - rr, 6) + (p ? ' (then add the non-repeating part)' : '') + '. &nbsp; Whole number = <b>' + (td === 1 ? tn : tn + '/' + td) + '</b> &nbsp; (decimal check: ' + fmt(val, 8) + ').';
    }
    function inp(lbl, id, v, w) { var lab = H('label', { 'class': 'viz-sl' }); lab.appendChild(H('span', { text: lbl })); var i = H('input', { type: 'text', value: v, inputmode: 'numeric', maxlength: 6, style: 'width:' + w + 'px;padding:6px 8px;border:1.5px solid #c7d2fe;border-radius:8px;font:700 .9rem monospace', 'aria-label': lbl }); i.addEventListener('input', draw); lab.appendChild(i); K.appendChild(lab); return i; }
    wh = inp('whole part', 'w', '0', 54); nr = inp('digits before the repeat', 'n', '', 80); rp = inp('repeating digits', 'r', '3', 80);
    var pre = [['0.333…', '0', '', '3'], ['0.7272…', '0', '', '72'], ['0.1666…', '0', '1', '6'], ['2.444…', '2', '', '4'], ['0.123123…', '0', '', '123']];
    pre.forEach(function (x) { btn(K, x[0].replace('‫', ''), function () { wh.value = x[1]; nr.value = x[2]; rp.value = x[3]; draw(); }); });
    draw();
    tryit(el, 'tap <b>0.1666…</b>: the 1 does not repeat, so it is added separately and only the 6 forms the G.S. (answer 1/6). Tap <b>0.123123…</b>: block length 3, so r = 1/1000 and the answer is 123/999 = 41/333.');
  };

  /* ================= W11  SIGMA READER ================= */
  INIT.sigma = function (el) {
    var body = shell(el, 'Sigma reader: Σ is a loop that adds', 'sigma',
      'Σ (sigma) means “add up”. The letters under and over it tell you where the loop <b>starts</b> and <b>stops</b>. Choose a rule, slide the limits and watch the terms appear one by one with the running total.');
    var K = ctl(el), lo, hi, ex = 0, O = out(el), svg = mksvg(body, 640, 250, 'Sigma notation terms and running total', true), G = E('g', {}, svg);
    var EXS = [
      { l: 'k', f: function (k) { return k; }, tex: 'k', cf: function (n) { return n * (n + 1) / 2; }, cn: 'n(n+1)/2' },
      { l: 'k²', f: function (k) { return k * k; }, tex: 'k^2', cf: function (n) { return n * (n + 1) * (2 * n + 1) / 6; }, cn: 'n(n+1)(2n+1)/6' },
      { l: 'k³', f: function (k) { return k * k * k; }, tex: 'k^3', cf: function (n) { var s = n * (n + 1) / 2; return s * s; }, cn: '[n(n+1)/2]²' },
      { l: '2k + 1', f: function (k) { return 2 * k + 1; }, tex: '2k+1' },
      { l: '(−1)ᵏ·k', f: function (k) { return (k % 2 ? -1 : 1) * k; }, tex: '(-1)^k k' },
      { l: '3·2ᵏ⁻¹', f: function (k) { return 3 * Math.pow(2, k - 1); }, tex: '3\\cdot 2^{k-1}' },
      { l: '1/[k(k+1)]', f: function (k) { return 1 / (k * (k + 1)); }, tex: '\\dfrac{1}{k(k+1)}' }
    ];
    function draw() {
      clear(G);
      var m = lo.num(), n = hi.num(); if (n < m) { n = m; }
      var e = EXS[ex], i, t = [], S = [], run = 0;
      for (i = m; i <= n; i++) { t.push(e.f(i)); run += e.f(i); S.push(run); }
      /* big sigma */
      text(G, 60, 70, 'Σ', { 'font-size': 64, fill: C.ap, 'font-weight': 700 });
      text(G, 60, 22, String(n), { 'font-size': 16, fill: C.red, 'font-weight': 800 });
      text(G, 60, 100, 'k = ' + m, { 'font-size': 14, fill: C.gp, 'font-weight': 800 });
      text(G, 100, 62, e.l, { 'text-anchor': 'start', 'font-size': 22, fill: C.ink, 'font-weight': 700 });
      /* chips */
      var cnt = t.length, show = Math.min(cnt, 10), cw = 46, ox = 150;
      for (i = 0; i < show; i++) {
        var x = ox + i * (cw + 4);
        E('rect', { x: x, y: 20, width: cw, height: 44, rx: 7, fill: '#fff', stroke: C.ap, 'stroke-width': 1.6 }, G);
        text(G, x + cw / 2, 36, 'k=' + (m + i), { fill: C.mut, 'font-size': 9.5 });
        text(G, x + cw / 2, 56, fmt(t[i], 2), { fill: C.ink, 'font-weight': 800, 'font-size': 13 });
      }
      if (cnt > show) text(G, ox + show * (cw + 4) + 10, 48, '… (' + (cnt - show) + ' more)', { 'text-anchor': 'start', fill: C.mut });
      /* running totals */
      var mx = Math.max.apply(null, S.concat([1])), mn = Math.min(0, Math.min.apply(null, S)), bx = 150, bwid = Math.min(40, 470 / Math.max(cnt, 1)), base = 215, hh = 90;
      var sc = hh / Math.max(mx - mn, 1e-9), z = base - (-mn) * sc;
      text(G, 150, 112, 'running total after each k', { 'text-anchor': 'start', fill: C.sum, 'font-weight': 700, 'font-size': 10.5 });
      E('line', { x1: 140, y1: z, x2: 620, y2: z, stroke: '#94a3b8' }, G);
      S.slice(0, 12).forEach(function (v, k) {
        var xx = bx + k * (bwid + 4), yy = z - v * sc;
        E('rect', { x: xx, y: Math.min(yy, z), width: bwid, height: Math.max(1, Math.abs(yy - z)), fill: k === Math.min(cnt, 12) - 1 ? C.red : C.sum, opacity: 0.85, rx: 2 }, G);
        if (bwid > 24) text(G, xx + bwid / 2, Math.min(yy, z) - 3, fmt(v, 2), { 'font-size': 9.5, fill: C.ink });
      });
      var total = S[S.length - 1], note = '';
      if (e.cf && m === 1) note = ' &nbsp; Formula check: ' + e.cn + ' = <b>' + fmt(e.cf(n), 2) + '</b>.';
      else if (e.cf) note = ' &nbsp; (the standard formula Σ from k = 1 gives ' + fmt(e.cf(n), 2) + '; subtract the first ' + (m - 1) + ' term(s) = ' + fmt(e.cf(m - 1), 2) + ' to get ' + fmt(e.cf(n) - e.cf(m - 1), 2) + ')';
      if (ex === 6 && m === 1) note = ' &nbsp; Telescoping gives 1 − 1/(n+1) = <b>' + fmt(1 - 1 / (n + 1), 5) + '</b>.';
      if (ex === 5 && m === 1) note = ' &nbsp; G.S. formula 3(2<sup>n</sup> − 1) = <b>' + fmt(3 * (Math.pow(2, n) - 1), 0) + '</b>.';
      O.innerHTML = 'Σ<sub>k=' + m + '</sub><sup>' + n + '</sup> ' + e.l + ' = ' + t.slice(0, 5).map(function (v) { return fmt(v, 2); }).join(' + ') + (cnt > 5 ? ' + … + ' + fmt(t[cnt - 1], 2) : '') + ' = <b>' + fmt(total, 3) + '</b> &nbsp; (' + cnt + ' term' + (cnt > 1 ? 's' : '') + ').' + note;
    }
    select(K, EXS.map(function (e, i) { return [i, 'rule: ' + e.l]; }), function (v) { ex = +v; draw(); }, 'Choose the rule inside the sum');
    lo = slider(K, 'start k =', 1, 6, 1, 1, function () { if (hi.num() < lo.num()) hi.set(lo.num()); draw(); }); hi = slider(K, 'stop k =', 1, 12, 1, 5, function () { if (hi.num() < lo.num()) lo.set(hi.num()); draw(); });
    draw();
    tryit(el, 'choose <b>k²</b> with start 1 and stop 4: 1 + 4 + 9 + 16 = 30 = 4·5·9/6. Now move the start to 3: you add only k = 3 and 4, and the standard formula must be <b>subtracted</b> for k = 1, 2.');
  };

  /* ---------- tiny exact fractions ---------- */
  function Fr(n, d) { if (d === undefined) d = 1; if (d < 0) { n = -n; d = -d; } var g = gcd(n, d) || 1; return { n: n / g, d: d / g }; }
  function fadd(a, b) { return Fr(a.n * b.d + b.n * a.d, a.d * b.d); }
  function fsub(a, b) { return Fr(a.n * b.d - b.n * a.d, a.d * b.d); }
  function fmul(a, b) { return Fr(a.n * b.n, a.d * b.d); }
  function fdiv(a, b) { return Fr(a.n * b.d, a.d * b.n); }
  function feq(a, b) { return a.n === b.n && a.d === b.d; }
  function fs(a) { return a.d === 1 ? String(a.n).replace('-', '−') : String(a.n).replace('-', '−') + '/' + a.d; }

  /* ================= W12  TELESCOPING ================= */
  INIT.tele = function (el) {
    var body = shell(el, 'Telescoping: most terms cancel in pairs', 'scissors',
      'Split each term by partial fractions. Then the <b>second half of one term cancels the first half of the next</b>, like a folding telescope, and only the first and last pieces survive.');
    var K0 = ctl(el), K = ctl(el), n, kind = 1, cancelled = false, O = out(el), box = H('div', { style: 'width:100%;overflow-x:auto' }); body.appendChild(box);
    function draw() {
      var N = n.num(), j = kind === 1 ? 1 : 2, i, html = '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:stretch;justify-content:center">';
      for (i = 1; i <= N; i++) {
        var up = '1/' + i, dn = '1/' + (i + j);
        var upGone = cancelled && i > j, dnGone = cancelled && i + j <= N;
        function chip(s, sign, gone, col) { return '<div style="padding:5px 4px;border-radius:8px;border:1.5px solid ' + (gone ? '#e2e8f0' : col) + ';background:' + (gone ? '#f1f5f9' : '#fff') + ';color:' + (gone ? '#94a3b8' : col) + ';' + (gone ? 'text-decoration:line-through;' : '') + 'font-weight:800;font-size:.84rem;margin:2px 0">' + sign + s + '</div>'; }
        html += '<div style="flex:1 0 66px;text-align:center"><div style="font-size:.7rem;color:#64748b">k = ' + i + '</div>' + chip(up, '+', upGone, C.ap) + chip(dn, '−', dnGone, C.hp) + '</div>';
      }
      html += '</div>';
      box.innerHTML = html;
      var ans, ex;
      if (kind === 1) { ans = Fr(N, N + 1); ex = '1 − 1/(n+1) = 1 − 1/' + (N + 1); }
      else { var s = fsub(fadd(Fr(1), Fr(1, 2)), fadd(Fr(1, N + 1), Fr(1, N + 2))); ans = fmul(Fr(1, 2), s); ex = '½[1 + ½ − 1/(n+1) − 1/(n+2)]'; }
      var direct = Fr(0); for (i = 1; i <= N; i++) direct = fadd(direct, kind === 1 ? Fr(1, i * (i + 1)) : Fr(1, i * (i + 2)));
      O.innerHTML = (kind === 1 ? '1/[k(k+1)] = 1/k − 1/(k+1).' : '1/[k(k+2)] = ½(1/k − 1/(k+2)) (each pair is two steps apart, so <b>two</b> terms survive at each end).') + ' &nbsp; ' + (cancelled ? 'After cancelling: S<sub>' + N + '</sub> = ' + ex + ' = <b>' + fs(ans) + '</b>.' : 'Press <b>Cancel</b> to see which pieces vanish.') + ' &nbsp; Direct addition gives <b>' + fs(direct) + '</b>' + (feq(direct, ans) ? ' ✓' : ' (!)') + (kind === 2 ? '. (Each column above shows 1/k − 1/(k+2); multiply the total by ½.)' : '.');
    }
    tabs(K0, [[1, 'Σ 1/[k(k+1)]'], [2, 'Σ 1/[k(k+2)]']], function (k) { kind = k; cancelled = false; cb.textContent = 'Cancel the pairs'; draw(); }, 0);
    n = slider(K, 'terms n', 2, 8, 1, 5, function () { draw(); });
    var cb = btn(K, 'Cancel the pairs', function () { cancelled = !cancelled; cb.textContent = cancelled ? 'Show all pieces' : 'Cancel the pairs'; cb.classList.toggle('on', cancelled); draw(); });
    draw();
    tryit(el, 'press <b>Cancel the pairs</b>. In the first sum only the very first + piece and the very last − piece remain. In the second, two pieces survive at each end.');
  };

  /* ================= W13  A.G.S. STEPPER ================= */
  INIT.agstep = function (el) {
    var body = shell(el, 'A.G.S.: multiply by r and subtract', 'table-list',
      'An <b>arithmetico-geometric series</b> multiplies an A.P. and a G.P. term by term. The trick: write S, then r·S shifted one place to the right, and <b>subtract</b>. The A.P. part collapses into a plain G.P.');
    var K = ctl(el), a, d, rr, n, step = 0, O = out(el), box = H('div', { style: 'width:100%;overflow-x:auto' }); body.appendChild(box);
    var RS = [[2, 1], [3, 1], [1, 2], [1, 3], [-2, 1]];
    function draw() {
      var A = a.num(), D = d.num(), N = n.num(), R = Fr(RS[rr.num()][0], RS[rr.num()][1]), i, S = [], rS = [], dif = [];
      for (i = 0; i < N; i++) { var apv = A + i * D, gpv = Fr(1); for (var k = 0; k < i; k++) gpv = fmul(gpv, R); S.push(fmul(Fr(apv), gpv)); }
      var td = 'padding:4px 8px;border:1px solid #e2e8f0;text-align:center;font-variant-numeric:tabular-nums;font-size:.82rem;white-space:nowrap';
      var h = '<table style="border-collapse:collapse;margin:0 auto"><tbody>';
      h += '<tr><td style="' + td + ';font-weight:800;background:#eef2ff">S</td>' + S.map(function (v, i) { return '<td style="' + td + '">' + (i ? '+ ' : '') + '<b>' + fs(v) + '</b></td>'; }).join('') + '<td style="' + td + '"></td></tr>';
      if (step >= 1) {
        h += '<tr><td style="' + td + ';font-weight:800;background:#fdf2f8">r·S</td><td style="' + td + '"></td>' + S.map(function (v, i) { return '<td style="' + td + ';color:#be185d">' + (i ? '+ ' : '') + '<b>' + fs(fmul(R, v)) + '</b></td>'; }).join('') + '</tr>';
      }
      if (step >= 2) {
        var cells = [], first = S[0]; cells.push('<b>' + fs(first) + '</b>');
        for (i = 1; i < N; i++) cells.push(fs(fsub(S[i], fmul(R, S[i - 1]))));
        h += '<tr><td style="' + td + ';font-weight:800;background:#ecfdf5">S − rS</td>' + cells.map(function (c, i) { return '<td style="' + td + ';color:#047857">' + (i ? '+ ' : '') + c + '</td>'; }).join('') + '<td style="' + td + ';color:#b91c1c">' + '− ' + fs(fmul(R, S[N - 1])) + '</td></tr>';
      }
      h += '</tbody></table>';
      box.innerHTML = h;
      var total = Fr(0); S.forEach(function (v) { total = fadd(total, v); });
      var msg;
      if (step === 0) msg = 'S = ' + S.slice(0, 4).map(fs).join(' + ') + (N > 4 ? ' + …' : '') + '. Each term = (A.P. term) × (G.P. term). Press <b>Next step</b>.';
      else if (step === 1) msg = 'Multiply every term by r = <b>' + fs(R) + '</b> and shift one column to the right, so r·(k-th term) sits under the (k+1)-th term.';
      else if (step === 2) msg = 'Subtract column by column: the A.P. parts leave a <b>constant difference</b> ' + D + '·r<sup>k</sup>, a plain G.P.! Only the first term and the “leftover” last piece are special.';
      else {
        var one = fsub(Fr(1), R);
        msg = '(1 − r)S = a + d(r + r² + … + r<sup>n−1</sup>) − [a + (n−1)d]r<sup>n</sup>. &nbsp; Solving gives S<sub>' + N + '</sub> = <b>' + fs(total) + '</b> (the same as adding the terms directly: ' + fs(total) + '). &nbsp; If |r| < 1 and n → ∞: S<sub>∞</sub> = a/(1−r) + dr/(1−r)²' + (Math.abs(R.n / R.d) < 1 ? ' = <b>' + fs(fadd(fdiv(Fr(A), one), fdiv(fmul(Fr(D), R), fmul(one, one)))) + '</b>' : ' (needs |r| < 1)') + '.';
      }
      O.innerHTML = msg;
    }
    a = slider(K, 'first A.P. term a', 1, 5, 1, 1, draw); d = slider(K, 'A.P. difference d', 1, 4, 1, 1, draw); rr = slider(K, 'ratio choice', 0, 4, 1, 0, draw, 0);
    var rlab = H('span', { 'class': 'viz-sl', text: ' (r = 2, 3, 1/2, 1/3, −2)' }); K.appendChild(rlab);
    n = slider(K, 'terms n', 3, 6, 1, 4, draw);
    var nb = btn(K, 'Next step', function () { step = (step + 1) % 4; nb.textContent = step === 3 ? 'Start again' : 'Next step'; draw(); });
    draw();
    tryit(el, 'press <b>Next step</b> three times. The third row shows why the method works: the differences of an A.P. are all the same number, so the row becomes a plain G.P.');
  };

  /* ================= W14  BOUNCING BALL ================= */
  INIT.bounce = function (el) {
    var body = shell(el, 'Bouncing ball: a G.S. you can see', 'basketball',
      'A ball is dropped from height h and rebounds to a fraction e of the previous height each time. The <b>downward</b> and <b>upward</b> journeys are G.P.s, so the total distance is a G.S. (all up-and-down trips after the first drop are counted twice).');
    var K = ctl(el), h, e, n, O = out(el), svg = mksvg(body, 640, 300, 'Bouncing ball path', true), G = E('g', {}, svg), timer = null;
    function draw() {
      clear(G);
      var H0 = h.num(), q = e.num(), N = n.num(), i, base = 266, sc = 200 / H0, x = 50;
      E('line', { x1: 20, y1: base, x2: 620, y2: base, stroke: '#475569', 'stroke-width': 3 }, G);
      E('line', { x1: x, y1: base - H0 * sc, x2: x, y2: base, stroke: C.ap, 'stroke-width': 2.4 }, G);
      E('circle', { cx: x, cy: base - H0 * sc, r: 7, fill: C.red }, G); text(G, x + 8, base - H0 * sc - 8, 'h = ' + fmt(H0, 0), { 'text-anchor': 'start', fill: C.red, 'font-weight': 800 });
      var dist = H0, hk = H0, lastx = x, pts = [];
      for (i = 1; i <= N; i++) {
        hk = hk * q; var w = 52 * Math.sqrt(hk / H0) + 6, x1 = lastx + w * 2, cy = base - hk * sc * 2;
        E('path', { d: 'M' + lastx + ',' + base + ' Q' + (lastx + w) + ',' + cy + ' ' + x1 + ',' + base, fill: 'none', stroke: i === N ? C.red : C.ap, 'stroke-width': 2.2 }, G);
        if (i <= 6) text(G, lastx + w, base - hk * sc - 6, fmt(hk, 2), { fill: C.mut, 'font-size': 10 });
        dist += 2 * hk; lastx = x1;
      }
      var Lm = H0 * (1 + q) / (1 - q);
      var BW = 560, frac = Math.min(1, dist / Lm);
      E('rect', { x: 40, y: 12, width: BW, height: 14, rx: 7, fill: '#e2e8f0' }, G); E('rect', { x: 40, y: 12, width: BW * frac, height: 14, rx: 7, fill: C.sum }, G);
      text(G, 40 + BW / 2, 23, 'distance so far ' + fmt(dist, 2) + '  of the limit ' + fmt(Lm, 2), { fill: '#1e1b4b', 'font-weight': 800, 'font-size': 10 });
      O.innerHTML = 'Total distance after <b>' + N + '</b> rebounds = h + 2h·e(1 − e<sup>' + N + '</sup>)/(1 − e) = <b>' + fmt(dist, 3) + '</b>. &nbsp; Forever (limit): <b>h(1 + e)/(1 − e) = ' + fmt(H0, 0) + '×' + fmt(1 + q, 2) + '/' + fmt(1 - q, 2) + ' = ' + fmt(Lm, 3) + '</b>.';
    }
    h = slider(K, 'drop height h', 4, 20, 1, 10, draw); e = slider(K, 'rebound fraction e', 0.3, 0.9, 0.05, 0.6, draw, 2); n = slider(K, 'rebounds counted', 1, 10, 1, 4, draw);
    var pb = btn(K, 'Play', function () {
      if (timer) { clearInterval(timer); timer = null; pb.textContent = 'Play'; return; }
      n.set(1); draw(); pb.textContent = 'Pause';
      timer = setInterval(function () { if (n.num() >= 10) { clearInterval(timer); timer = null; pb.textContent = 'Play'; return; } n.set(n.num() + 1); draw(); }, REDUCED ? 120 : 700);
    });
    draw();
    tryit(el, 'press Play: each bounce is a smaller hump. The orange bar fills up but never passes the limit h(1 + e)/(1 − e). Raise e to 0.9: the ball takes longer to settle and travels farther in total.');
  };

  /* ================= W15  REAL-LIFE: SAVINGS, VIRUS, INTEREST ================= */
  INIT.appl = function (el) {
    var body = shell(el, 'Where you meet A.P. and G.P. in real life', 'coins',
      '<b>Equal additions</b> (saving the same extra amount each month) behave like an <b>A.P.</b>. <b>Equal percentage growth</b> (a virus doubling, compound interest) behaves like a <b>G.P.</b>. Compare them on the same picture.');
    var K0 = ctl(el), K = ctl(el), mode = 'sav', O = out(el), svg = mksvg(body, 640, 320, 'Applications of A.P. and G.P.', true), G = E('g', {}, svg), s1, s2, s3;
    function draw() {
      clear(G);
      var N = s3.num(), A = s1.num(), B = s2.num(), i, t = [], S = [], run = 0, P, hi, msg;
      if (mode === 'sav') {
        for (i = 1; i <= N; i++) { t.push(A + (i - 1) * B); run += t[i - 1]; S.push(run); }
        hi = S[N - 1] * 1.1; P = plot(G, [64, 20, 556, 240], 0.4, 24.6, 0, hi, { xt: [1, 6, 12, 18, 24], yt: nice(hi), yl: function (y) { return big(y); } });
        for (i = 1; i <= N; i++) { var bw = P.w / 24.2 * 0.62; E('rect', { x: P.X(i) - bw / 2, y: P.Y(S[i - 1]), width: bw, height: P.Y(0) - P.Y(S[i - 1]), fill: C.sum, opacity: 0.85, rx: 2 }, P.d); E('rect', { x: P.X(i) - bw / 2, y: P.Y(t[i - 1]), width: bw, height: P.Y(0) - P.Y(t[i - 1]), fill: C.ap, opacity: 0.9, rx: 2 }, P.d); }
        text(G, P.l + P.w / 2, P.t + P.h + 28, 'month', { fill: C.mut });
        text(G, P.l + 8, P.t + 14, 'blue = saved that month (A.P.), orange = total saved so far (Sₙ)', { 'text-anchor': 'start', fill: C.mut, 'font-weight': 700 });
        msg = 'Month 1 you save Rs ' + big(A) + ' and each month Rs ' + big(B) + ' more. Month ' + N + ': a<sub>' + N + '</sub> = ' + big(A) + ' + ' + (N - 1) + '×' + big(B) + ' = <b>Rs ' + big(t[N - 1]) + '</b>. Total after ' + N + ' months: S = ' + N + '/2 [2(' + big(A) + ') + ' + (N - 1) + '(' + big(B) + ')] = <b>Rs ' + big(S[N - 1]) + '</b>.';
      } else if (mode === 'vir') {
        var R = B; N = Math.min(N, 12);
        for (i = 1; i <= N; i++) { t.push(A * Math.pow(R, i - 1)); run += t[i - 1]; S.push(run); }
        hi = t[N - 1] * 1.1; P = plot(G, [64, 20, 556, 240], 0.4, 12.6, 0, hi, { xt: range(1, 12), yt: nice(hi), yl: function (y) { return big(y); } });
        for (i = 1; i <= N; i++) { var bw2 = P.w / 12.2 * 0.62; E('rect', { x: P.X(i) - bw2 / 2, y: P.Y(t[i - 1]), width: bw2, height: P.Y(0) - P.Y(t[i - 1]), fill: C.hp, opacity: i === N ? 1 : 0.8, rx: 2 }, P.d); }
        text(G, P.l + P.w / 2, P.t + P.h + 28, 'day', { fill: C.mut });
        text(G, P.l + 8, P.t + 14, 'new infections each day (a G.P. with ratio r)', { 'text-anchor': 'start', fill: C.mut, 'font-weight': 700 });
        msg = 'Day 1: ' + big(A) + ' infected; every day the number is multiplied by ' + fmt(R, 1) + '. Day ' + N + ': a<sub>' + N + '</sub> = ' + big(A) + '×' + fmt(R, 1) + '<sup>' + (N - 1) + '</sup> = <b>' + big(t[N - 1]) + '</b>. Total in ' + N + ' days: S = a(r<sup>n</sup> − 1)/(r − 1) = <b>' + big(S[N - 1]) + '</b>.';
      } else {
        var Pr = A * 1000, rate = B / 100, years = N, sim = [], com = [];
        for (i = 0; i <= years; i++) { sim.push(Pr * (1 + rate * i)); com.push(Pr * Math.pow(1 + rate, i)); }
        hi = Math.max(sim[years], com[years]) * 1.08; P = plot(G, [64, 20, 556, 240], -0.4, 24.4, 0, hi, { xt: [0, 4, 8, 12, 16, 20, 24], yt: nice(hi), yl: function (y) { return big(y); } });
        E('polyline', { points: sim.map(function (v, k) { return P.X(k) + ',' + P.Y(v); }).join(' '), fill: 'none', stroke: C.ap, 'stroke-width': 3 }, P.d);
        E('polyline', { points: com.map(function (v, k) { return P.X(k) + ',' + P.Y(v); }).join(' '), fill: 'none', stroke: C.gp, 'stroke-width': 3 }, P.d);
        sim.forEach(function (v, k) { E('circle', { cx: P.X(k), cy: P.Y(v), r: 3.5, fill: C.ap }, P.d); }); com.forEach(function (v, k) { E('circle', { cx: P.X(k), cy: P.Y(v), r: 3.5, fill: C.gp }, P.d); });
        text(G, P.l + 8, P.t + 14, 'blue: simple interest (A.P.)   green: compound interest (G.P.)', { 'text-anchor': 'start', fill: C.mut, 'font-weight': 700 });
        text(G, P.l + P.w / 2, P.t + P.h + 28, 'years', { fill: C.mut });
        msg = 'Rs ' + big(Pr) + ' at ' + fmt(B, 0) + '% for ' + years + ' years. Simple interest: <b>Rs ' + big(sim[years]) + '</b> (add the same interest every year, an A.P.). Compound interest: A = P(1 + r)<sup>n</sup> = <b>Rs ' + big(com[years]) + '</b> (multiply by ' + fmt(1 + rate, 2) + ' each year, a G.P.). Extra from compounding: Rs ' + big(com[years] - sim[years]) + '.';
      }
      O.innerHTML = msg;
    }
    function build(m) {
      mode = m; clear(K);
      if (m === 'sav') { s1 = slider(K, 'month 1 saving (Rs)', 500, 5000, 100, 2000, draw); s2 = slider(K, 'extra each month (Rs)', 100, 1000, 50, 300, draw); s3 = slider(K, 'months n', 1, 24, 1, 12, draw); }
      else if (m === 'vir') { s1 = slider(K, 'day-1 infected', 1, 10, 1, 2, draw); s2 = slider(K, 'daily ratio r', 1.5, 3, 0.5, 2, draw, 1); s3 = slider(K, 'days n', 1, 12, 1, 8, draw); }
      else { s1 = slider(K, 'principal (thousand Rs)', 10, 100, 10, 50, draw); s2 = slider(K, 'rate % per year', 5, 20, 1, 10, draw); s3 = slider(K, 'years', 1, 24, 1, 15, draw); }
      draw();
    }
    tabs(K0, [['sav', 'Savings (A.P.)'], ['vir', 'Virus spread (G.P.)'], ['int', 'Simple vs compound']], build, 0);
    build('sav');
    tryit(el, 'on the last tab increase the years: the blue A.P. line stays straight but the green G.P. curve bends away from it. That gap is the power of a constant ratio.');
  };

  /* ================= W16  PATTERN DETECTIVE ================= */
  INIT.detect = function (el) {
    var body = shell(el, 'Pattern detective: A.P., G.P., H.P. or none?', 'magnifying-glass',
      'Test a sequence in <b>three steps</b>: (1) subtract neighbours, (2) divide neighbours, (3) flip each term and subtract. The first test that gives <b>one repeated number</b> names the sequence.');
    var K = ctl(el), box = H('div', { style: 'width:100%' }), O = out(el), cur, shown = { d: false, r: false, h: false }, answered = false, seed = (Date.now() % 100000) + 1;
    body.appendChild(box);
    function rnd() { seed = (seed * 16807 + 11) % 2147483647; return seed / 2147483647; }
    function pick(a) { return a[Math.floor(rnd() * a.length)]; }
    function gen() {
      var kind = pick(['ap', 'gp', 'hp', 'none', 'ap', 'gp', 'hp']), t = [], i;
      if (kind === 'ap') { var a = Math.floor(rnd() * 12) - 3, d = pick([-4, -3, -2, 2, 3, 4, 5, 7]); for (i = 0; i < 6; i++) t.push(Fr(a + i * d)); }
      else if (kind === 'gp') { var a1 = pick([1, 2, 3, 5]), r = pick([2, 3, -2, -3]); var v = Fr(a1); for (i = 0; i < 6; i++) { t.push(v); v = fmul(v, Fr(r)); } if (rnd() < 0.3) { t = []; v = Fr(pick([16, 32, 81, 64])); var rf = pick([[1, 2], [1, 3]]); for (i = 0; i < 6; i++) { t.push(v); v = fmul(v, Fr(rf[0], rf[1])); } } }
      else if (kind === 'hp') { var p = pick([1, 2, 3, 4, 5]), dd = pick([1, 2, 3, 4]); for (i = 0; i < 6; i++) t.push(Fr(1, p + i * dd)); }
      else { var sets = [[1, 4, 9, 16, 25, 36], [1, 1, 2, 3, 5, 8], [2, 6, 12, 20, 30, 42], [1, 3, 6, 10, 15, 21], [1, 2, 4, 7, 11, 16]]; t = pick(sets).map(function (x) { return Fr(x); }); }
      return { kind: kind, t: t };
    }
    function diffs(t) { var r = [], i; for (i = 1; i < t.length; i++) r.push(fsub(t[i], t[i - 1])); return r; }
    function ratios(t) { var r = [], i; for (i = 1; i < t.length; i++) { if (t[i - 1].n === 0) return null; r.push(fdiv(t[i], t[i - 1])); } return r; }
    function recips(t) { var r = [], i; for (i = 0; i < t.length; i++) { if (t[i].n === 0) return null; r.push(fdiv(Fr(1), t[i])); } return r; }
    function same(a) { var i; if (!a) return false; for (i = 1; i < a.length; i++) if (!feq(a[i], a[0])) return false; return true; }
    function row(label, arr, ok, col) {
      return '<div style="margin:8px 0"><span style="font-size:.78rem;font-weight:800;color:' + col + '">' + label + '</span><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:3px">' + arr.map(function (v) { return '<span style="min-width:44px;text-align:center;padding:5px 8px;border-radius:8px;background:' + (ok ? '#dcfce7' : '#fee2e2') + ';border:1.5px solid ' + (ok ? '#16a34a' : '#f87171') + ';font-weight:800;font-size:.9rem">' + fs(v) + '</span>'; }).join('') + '</div><div style="font-size:.78rem;margin-top:2px;color:' + (ok ? '#166534' : '#991b1b') + '">' + (ok ? 'all the same → this is the pattern' : 'not all the same') + '</div></div>';
    }
    function draw() {
      var t = cur.t, h = '<div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin:6px 0 4px">' + t.map(function (v) { return '<span style="min-width:56px;text-align:center;padding:10px 10px;border-radius:12px;background:#fff;border:2px solid #4f46e5;font-weight:800;font-size:1.05rem;color:#1e1b4b">' + fs(v) + '</span>'; }).join('') + '<span style="align-self:center;font-weight:800;color:#64748b">…</span></div>';
      if (shown.d) { var d = diffs(t); h += row('Step 1: differences  aₙ₊₁ − aₙ', d, same(d), C.ap); }
      if (shown.r) { var r = ratios(t); h += r ? row('Step 2: ratios  aₙ₊₁ ÷ aₙ', r, same(r), C.gp) : '<div style="color:#991b1b">A term is 0: ratios not defined.</div>'; }
      if (shown.h) { var rc = recips(t); if (rc) { var dd = diffs(rc); h += row('Step 3: differences of the reciprocals', dd, same(dd), C.hp); } }
      box.innerHTML = h;
    }
    function newq() { cur = gen(); shown = { d: false, r: false, h: false }; answered = false; O.innerHTML = 'What is it? Use the three test buttons, then choose your answer.'; draw(); }
    btn(K, '1  differences', function () { shown.d = true; draw(); }); btn(K, '2  ratios', function () { shown.r = true; draw(); }); btn(K, '3  reciprocals', function () { shown.h = true; draw(); });
    var K2 = ctl(el);
    [['ap', 'A.P.'], ['gp', 'G.P.'], ['hp', 'H.P.'], ['none', 'None of these']].forEach(function (x) {
      btn(K2, x[1], function () {
        if (answered) return; answered = true; shown = { d: true, r: true, h: true }; draw();
        var ok = cur.kind === x[0], names = { ap: 'an A.P. (constant difference)', gp: 'a G.P. (constant ratio)', hp: 'an H.P. (reciprocals form an A.P.)', none: 'none of the three' };
        O.innerHTML = (ok ? '<b style="color:#166534">Correct!</b> ' : '<b style="color:#991b1b">Not quite.</b> ') + 'It is ' + names[cur.kind] + '.';
      });
    });
    btn(K2, 'New puzzle', newq);
    newq();
    tryit(el, 'a G.P. fails test 1 but passes test 2; an H.P. fails tests 1 and 2 but passes test 3. If all three fail, it is just a general sequence (for example the squares 1, 4, 9, 16 …).');
  };

  /* in the notes the page is swapped without a reload: build what is new, once */
  function boot() {
    var els = document.querySelectorAll('#main-content [data-viz], #pdfbox [data-viz]');
    Array.prototype.forEach.call(els, function (el) {
      var k = el.getAttribute('data-viz');
      if (INIT[k] && !el.querySelector('.viz-body')) { try { INIT[k](el); } catch (e) { if (window.console) console.error('viz ' + k, e); } }
    });
  }
  var earlier = window.WHAViz;
  window.WHAViz = function () { if (earlier) earlier(); boot(); };
})();
