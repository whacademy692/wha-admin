
/* W.H. Academy \u2014 Complex Numbers: light interactive diagrams (self-contained, CSP-safe, no libraries). */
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
      for (i = 1; i <= R; i++) E('ellipse', { cx: P.X(0), cy: P.Y(0), rx: i / (x1 - x0) * W, ry: i / (y1 - y0) * Hh, fill: 'none', stroke: '#b8c4d9', 'stroke-width': 1 }, G);
      for (i = 0; i < 12; i++) { var an = i * Math.PI / 6; E('line', { x1: P.X(0), y1: P.Y(0), x2: P.X(R * 1.5 * Math.cos(an)), y2: P.Y(R * 1.5 * Math.sin(an)), stroke: '#b8c4d9', 'stroke-width': 1 }, G); }
    } else {
      for (x = Math.ceil(x0 / step) * step; x <= x1 + 1e-9; x += step) if (Math.abs(x) > 1e-9) E('line', { x1: P.X(x), y1: 0, x2: P.X(x), y2: Hh, stroke: '#b8c4d9', 'stroke-width': 1 }, G);
      for (x = Math.ceil(y0 / step) * step; x <= y1 + 1e-9; x += step) if (Math.abs(x) > 1e-9) E('line', { x1: 0, y1: P.Y(x), x2: W, y2: P.Y(x), stroke: '#b8c4d9', 'stroke-width': 1 }, G);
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

  var INIT = {};

  /* 1 \u2014 Argand plane explorer */
  INIT.argand = function (el) {
    var b = card(el, 'Drag z on the Argand plane', 'Every complex number x + iy is the point (x, y). The real part runs along the horizontal axis, the imaginary part along the vertical axis.', 'fa-hand-pointer');
    var P = Plane(b, { label: 'Argand plane with a draggable complex number', snap: 0.5, x0: -5, x1: 5, y0: -5, y1: 5 }), O = out(el), K = ctl(el);
    var h;
    function draw() {
      P.clear(); var x = h.x, y = h.y;
      P.line(x, 0, x, y, { stroke: C.w, 'stroke-dasharray': '5 4', 'stroke-width': 1.8 });
      P.line(0, y, x, y, { stroke: C.r, 'stroke-dasharray': '5 4', 'stroke-width': 1.8 });
      P.arrow(0, 0, x, y, C.z, 2.8);
      P.dot(x, 0, 4.5, C.w); P.dot(0, y, 4.5, C.r);
      P.txt(x, 0, 'x = ' + fmt(x), { fill: C.w }, 0, y >= 0 ? 20 : -10);
      P.txt(0, y, 'y = ' + fmt(y), { fill: C.r }, 8, -7);
      P.txt(x, y, 'z', { fill: C.z, 'font-size': 15 }, 14, -12);
      O.innerHTML = '<b>z = ' + cs(x, y) + '</b> &nbsp;=&nbsp; (' + fmt(x) + ', ' + fmt(y) + ') &nbsp;\u00B7&nbsp; Re(z) = <b>' + fmt(x) + '</b> &nbsp;\u00B7&nbsp; Im(z) = <b>' + fmt(y) + '</b>' +
        (Math.abs(y) < 0.005 ? '<br>Imaginary part is 0, so z is a <b>real</b> number (it sits on the real axis).' : (Math.abs(x) < 0.005 ? '<br>Real part is 0, so z is <b>purely imaginary</b> (it sits on the imaginary axis).' : '<br>Two complex numbers are equal only when <b>both</b> the real parts and the imaginary parts match.'));
    }
    h = P.handle(3, 2, C.z, draw, { label: 'z' }); draw();
    btn(K, 'Make z real', function () { h.set(h.x, 0); draw(); });
    btn(K, 'Make z purely imaginary', function () { h.set(0, h.y || 2); draw(); });
    btn(K, 'Reset', function () { h.set(3, 2); draw(); });
    tryit(el, 'drag z into each quadrant and watch the signs of x and y change; then place it on an axis.');
  };

  /* 2 \u2014 powers of i: quarter turns */
  INIT.iturn = function (el) {
    var b = card(el, 'Multiplying by i is a quarter-turn', 'Start at 1 and press \u201C\u00D7 i\u201D. Each multiplication by i turns the point 90\u00B0 anticlockwise, so the powers of i repeat every 4 steps.', 'fa-rotate');
    var P = Plane(b, { label: 'Unit circle showing powers of i', x0: -2, x1: 2, y0: -2, y1: 2, w: 320, h: 320, ticks: false, notap: true }), O = out(el), K = ctl(el);
    var n = 0, ang = 0, busy = false;
    var names = ['1', 'i', '\u22121', '\u2212i'];
    function draw() {
      P.clear();
      P.circ(0, 0, 1, { stroke: '#cbd5e1' });
      [[1, 0, '1', 16, 4], [0, 1, 'i', 12, -10], [-1, 0, '\u22121', -16, 4], [0, -1, '\u2212i', 12, 18]].forEach(function (p) { P.dot(p[0], p[1], 3.5, '#94a3b8'); var t = P.txt(p[0], p[1], p[2], { fill: '#94a3b8', 'font-size': 12, 'text-anchor': p[3] < 0 ? 'end' : 'start' }, p[3], p[4]); });
      var x = Math.cos(ang), y = Math.sin(ang);
      P.arc(0, 0, 0.35, 0, ang, { stroke: C.a });
      P.arrow(0, 0, x, y, C.z, 3);
      P.dot(x, y, 6, C.z);
      var k = ((n % 4) + 4) % 4;
      var lb = P.txt(1.38 * x, 1.38 * y, 'i', { fill: C.z, 'font-size': 16, 'text-anchor': 'middle' }, 0, 5);
      var ts = E('tspan', { dy: -6, 'font-size': 11 }); ts.textContent = String(n); lb.appendChild(ts);
      O.innerHTML = '<b>i<sup>' + n + '</sup> = ' + names[k] + '</b> &nbsp;\u00B7&nbsp; turned ' + (n * 90) + '\u00B0 in total &nbsp;\u00B7&nbsp; ' + n + ' = 4(' + Math.floor(n / 4) + ') + ' + k + ', so i<sup>' + n + '</sup> = i<sup>' + k + '</sup>.';
    }
    function go(dir) {
      if (busy) return; var from = ang, to = ang + dir * Math.PI / 2; n += dir; if (n < 0) { n = 0; to = from; return; }
      if (REDUCED) { ang = to; draw(); return; }
      busy = true; var t0 = null;
      function f(t) { if (t0 == null) t0 = t; var u = Math.min(1, (t - t0) / 380); u = u * u * (3 - 2 * u); ang = from + (to - from) * u; draw(); if (u < 1) requestAnimationFrame(f); else busy = false; }
      requestAnimationFrame(f);
    }
    draw();
    btn(K, '\u00D7 i  (turn 90\u00B0)', function () { go(1); });
    btn(K, '\u00F7 i  (turn back)', function () { go(-1); });
    btn(K, 'Reset to 1', function () { if (busy) return; n = 0; ang = 0; draw(); });
    tryit(el, 'press \u00D7 i five times. Where is i\u2075? It lands where i\u00B9 was, because i\u2074 = 1 completes a full turn.');
  };

  /* 3 \u2014 addition / subtraction parallelogram */
  INIT.addsub = function (el) {
    var b = card(el, 'Adding and subtracting complex numbers', 'Drag z\u2081 and z\u2082. Addition adds the real parts and the imaginary parts separately; it completes a parallelogram. Subtraction z\u2081 \u2212 z\u2082 is z\u2081 + (\u2212z\u2082).', 'fa-plus-minus');
    var P = Plane(b, { label: 'Parallelogram for adding two complex numbers', x0: -6, x1: 6, y0: -6, y1: 6, snap: 0.5, tstep: 2 }), O = out(el), K = ctl(el);
    var mode = 'add', h1, h2;
    function draw() {
      P.clear(); var a = h1.x, bb = h1.y, c = h2.x, d = h2.y;
      if (mode === 'add') {
        var sx = a + c, sy = bb + d;
        P.line(a, bb, sx, sy, { stroke: C.w, 'stroke-dasharray': '5 4', 'stroke-width': 1.8 }); P.line(c, d, sx, sy, { stroke: C.z, 'stroke-dasharray': '5 4', 'stroke-width': 1.8 });
        P.arrow(0, 0, a, bb, C.z, 2.6); P.arrow(0, 0, c, d, C.w, 2.6); P.arrow(0, 0, sx, sy, C.r, 3.2);
        P.dot(sx, sy, 5, C.r); P.txt(sx, sy, 'z\u2081 + z\u2082', { fill: C.r }, 10, -10);
        O.innerHTML = '(' + cs(a, bb) + ') + (' + cs(c, d) + ') = (' + fmt(a) + ' + ' + fmt(c) + ') + (' + fmt(bb) + ' + ' + fmt(d) + ')i = <b>' + cs(sx, sy) + '</b>';
      } else {
        var dx = a - c, dy = bb - d;
        P.arrow(0, 0, -c, -d, C.w, 1.8, '6 4'); P.line(a, bb, dx, dy, { stroke: C.w, 'stroke-dasharray': '5 4', 'stroke-width': 1.8 }); P.line(-c, -d, dx, dy, { stroke: C.z, 'stroke-dasharray': '5 4', 'stroke-width': 1.8 });
        P.arrow(0, 0, a, bb, C.z, 2.6); P.arrow(0, 0, c, d, C.w, 2.6); P.arrow(0, 0, dx, dy, C.r, 3.2);
        P.dot(dx, dy, 5, C.r); P.txt(dx, dy, 'z\u2081 \u2212 z\u2082', { fill: C.r }, 10, -10); P.txt(-c, -d, '\u2212z\u2082', { fill: C.w }, 8, 16);
        O.innerHTML = '(' + cs(a, bb) + ') \u2212 (' + cs(c, d) + ') = (' + fmt(a) + ' \u2212 ' + fmt(c) + ') + (' + fmt(bb) + ' \u2212 ' + fmt(d) + ')i = <b>' + cs(dx, dy) + '</b>';
      }
      P.txt(a, bb, 'z\u2081', { fill: C.z, 'font-size': 14 }, 12, -10); P.txt(c, d, 'z\u2082', { fill: C.w, 'font-size': 14 }, 12, -10);
    }
    h1 = P.handle(3, 1, C.z, draw, { label: 'z1' }); h2 = P.handle(1, 3, C.w, draw, { label: 'z2' }); draw();
    var s1 = btn(K, 'Add  z\u2081 + z\u2082', function () { mode = 'add'; s1.classList.add('on'); s2.classList.remove('on'); draw(); }, 'on');
    var s2 = btn(K, 'Subtract  z\u2081 \u2212 z\u2082', function () { mode = 'sub'; s2.classList.add('on'); s1.classList.remove('on'); draw(); });
    tryit(el, 'make z\u2082 = \u2212z\u2081 and see the sum collapse to 0. Switch to subtraction and make z\u2081 = z\u2082.');
  };

  /* 4 \u2014 conjugate mirror */
  INIT.conj = function (el) {
    var b = card(el, 'The conjugate is a mirror image', 'z\u0304 is the reflection of z in the real axis: the real part stays, the imaginary part changes sign. Drag z and watch z + z\u0304, z \u2212 z\u0304 and z\u00B7z\u0304.', 'fa-clone');
    var P = Plane(b, { label: 'A complex number and its conjugate', snap: 0.5 }), O = out(el), h;
    function draw() {
      P.clear(); var x = h.x, y = h.y;
      P.line(x, y, x, -y, { stroke: C.h, 'stroke-dasharray': '5 4', 'stroke-width': 1.8 });
      P.arrow(0, 0, x, y, C.z, 2.8); P.arrow(0, 0, x, -y, C.cj, 2.8);
      P.dot(x, 0, 4, C.a);
      P.txt(x, y, 'z', { fill: C.z, 'font-size': 15 }, 12, y >= 0 ? -10 : 18); P.txt(x, -y, 'z\u0304', { fill: C.cj, 'font-size': 15 }, 12, y >= 0 ? 18 : -10);
      var r2 = x * x + y * y;
      O.innerHTML = 'z = <b>' + cs(x, y) + '</b> &nbsp; z\u0304 = <b>' + cs(x, -y) + '</b><br>z + z\u0304 = 2x = <b>' + fmt(2 * x) + '</b> (always real) &nbsp;\u00B7&nbsp; z \u2212 z\u0304 = 2iy = <b>' + cs(0, 2 * y) + '</b> (purely imaginary)<br>z\u00B7z\u0304 = x\u00B2 + y\u00B2 = <b>' + fmt(r2) + '</b> = |z|\u00B2 (always real, never negative)';
    }
    h = P.handle(3, 2, C.z, draw, { label: 'z' }); draw();
    tryit(el, 'put z on the real axis. Then z\u0304 = z. Put it on the imaginary axis: z\u0304 = \u2212z.');
  };

  /* 5 \u2014 modulus */
  INIT.mod = function (el) {
    var b = card(el, 'Modulus = distance from the origin', '|z| = \u221A(x\u00B2 + y\u00B2) is just the Pythagorean theorem on the right triangle with legs x and y. Every point on the dashed circle has the same modulus.', 'fa-ruler-combined');
    var P = Plane(b, { label: 'Right triangle showing the modulus', snap: 0.5 }), O = out(el), h;
    function draw() {
      P.clear(); var x = h.x, y = h.y, r = mod(x, y);
      P.circ(0, 0, r);
      P.line(0, 0, x, 0, { stroke: C.w, 'stroke-width': 3 }); P.line(x, 0, x, y, { stroke: C.r, 'stroke-width': 3 });
      P.arrow(0, 0, x, y, C.z, 3);
      P.txt(x / 2, 0, '|x| = ' + fmt(Math.abs(x)), { fill: C.w, 'font-size': 12 }, 0, y >= 0 ? 20 : -9);
      P.txt(x, y / 2, '|y| = ' + fmt(Math.abs(y)), { fill: C.r, 'font-size': 12 }, x >= 0 ? 8 : -8, 4).setAttribute('text-anchor', x >= 0 ? 'start' : 'end');
      P.txt(x / 2, y / 2, '|z|', { fill: C.z, 'font-size': 15 }, -16, -8);
      O.innerHTML = '|z| = \u221A(' + fmt(x) + '\u00B2 + ' + fmt(y) + '\u00B2) = \u221A(' + fmt(x * x) + ' + ' + fmt(y * y) + ') = \u221A' + fmt(x * x + y * y) + ' = <b>' + fmt(r, 3) + '</b>';
    }
    h = P.handle(3, 4, C.z, draw, { label: 'z' }); draw();
    tryit(el, 'drag z to (3, 4), (6, 8) is out of range so try (\u22123, 4) and (4, 3): all have |z| = 5 and sit on one circle.');
  };

  /* 6 \u2014 quadratic roots */
  function quad(el, simple) {
    var b = card(el, simple ? 'Why we needed i: x\u00B2 + c = 0' : 'Roots of z\u00B2 + bz + c = 0: real or a conjugate pair',
      simple ? 'The graph y = x\u00B2 + c meets the x-axis where x\u00B2 + c = 0. Slide c below zero and it crosses (real roots \u00B1\u221A(\u2212c)). For c > 0 it never touches the axis, but complex numbers still give roots: \u00B1i\u221Ac.'
        : 'Real roots are where the parabola meets the x-axis. When it misses the axis, the two roots are complex conjugates and appear as mirror images on the Argand plane.', 'fa-chart-line');
    var G = Plane(b, { label: 'Graph of a quadratic', x0: -6, x1: 6, y0: -4, y1: 10, w: 330, h: 330, step: 1, tstep: 2, lx: 'x', ly: 'y', notap: true });
    var A = Plane(b, { label: 'Roots on the Argand plane', x0: -6, x1: 6, y0: -6, y1: 6, w: 330, h: 330, step: 1, tstep: 2, notap: true });
    var O = out(el), K = ctl(el), bs, cs_;
    function draw() {
      var bb = simple ? 0 : +bs.value, c = +cs_.value, D = bb * bb - 4 * c, i, pts = [];
      G.clear(); A.clear();
      for (i = -6; i <= 6.001; i += 0.1) pts.push([i, i * i + bb * i + c]);
      G.poly(pts.filter(function (p) { return p[1] >= -4.2 && p[1] <= 10.2; }), { stroke: C.z, 'stroke-width': 2.6 });
      G.txt(-5.8, 9.2, 'y = ' + (simple ? 'x\u00B2' + (c === 0 ? '' : (c > 0 ? ' + ' : ' \u2212 ') + fmt(Math.abs(c))) : 'x\u00B2' + (bb === 0 ? '' : (bb > 0 ? ' + ' : ' \u2212 ') + (Math.abs(bb) === 1 ? '' : fmt(Math.abs(bb))) + 'x') + (c === 0 ? '' : (c > 0 ? ' + ' : ' \u2212 ') + fmt(Math.abs(c)))), { fill: C.z, 'font-size': 12.5 });
      var line;
      if (D >= 0) {
        var r1 = (-bb + Math.sqrt(D)) / 2, r2 = (-bb - Math.sqrt(D)) / 2;
        G.dot(r1, 0, 6, C.r); G.dot(r2, 0, 6, C.r); A.dot(r1, 0, 6, C.r); A.dot(r2, 0, 6, C.r);
        A.txt(r1, 0, fmt(r1), { fill: C.r, 'font-size': 12 }, 0, -10); if (D > 0) A.txt(r2, 0, fmt(r2), { fill: C.r, 'font-size': 12 }, 0, -10);
        line = 'Discriminant b\u00B2 \u2212 4c = ' + fmt(D) + ' \u2265 0: the parabola <b>meets</b> the x-axis, real root' + (D > 0 ? 's <b>' + fmt(r1) + '</b> and <b>' + fmt(r2) + '</b>.' : ' <b>' + fmt(r1) + '</b> (repeated).');
      } else {
        var re = -bb / 2, im = Math.sqrt(-D) / 2;
        A.line(re, im, re, -im, { stroke: C.h, 'stroke-dasharray': '5 4', 'stroke-width': 1.8 });
        A.arrow(0, 0, re, im, C.z, 2.4); A.arrow(0, 0, re, -im, C.cj, 2.4);
        A.dot(re, im, 6, C.z); A.dot(re, -im, 6, C.cj);
        A.txt(re, im, cs(re, im), { fill: C.z, 'font-size': 12 }, 10, -8); A.txt(re, -im, cs(re, -im), { fill: C.cj, 'font-size': 12 }, 10, 16);
        line = 'Discriminant b\u00B2 \u2212 4c = ' + fmt(D) + ' &lt; 0: the parabola <b>misses</b> the x-axis. The roots are the conjugate pair <b>' + cs(re, im) + '</b> and <b>' + cs(re, -im) + '</b>.';
      }
      O.innerHTML = line;
    }
    if (!simple) bs = slider(K, 'b', -4, 4, 1, 0, draw);
    cs_ = slider(K, 'c', simple ? -4 : -3, simple ? 4 : 8, 1, simple ? 1 : 5, draw);
    if (!simple) bs.upd(); else cs_.upd();
    if (!simple) cs_.upd();
    tryit(el, simple ? 'set c = \u22121 (x\u00B2 \u2212 1 = 0, roots \u00B11) then c = 1 (x\u00B2 + 1 = 0, roots \u00B1i).' : 'set b = \u22122, c = 5. The roots are 1 \u00B1 2i, a conjugate pair, exactly as in the textbook.');
  }
  INIT.quad0 = function (el) { quad(el, true); };
  INIT.quad = function (el) { quad(el, false); };

  /* 7 \u2014 polar coordinates */
  INIT.polar = function (el) {
    var b = card(el, 'Polar coordinates (r, \u03B8) and (x, y)', 'A point can be fixed by its distance r from the origin and the angle \u03B8 from the positive x-axis, measured anticlockwise. The two descriptions are linked by x = r cos \u03B8 and y = r sin \u03B8.', 'fa-bullseye');
    var P = Plane(b, { label: 'Polar grid with a draggable point', x0: -5, x1: 5, y0: -5, y1: 5, polar: true, snap: 0.5 }), O = out(el), h;
    function draw() {
      P.clear(); var x = h.x, y = h.y, r = mod(x, y), t = arg(x, y), tt = t < 0 ? t + 2 * Math.PI : t;
      P.line(0, 0, x, 0, { stroke: C.w, 'stroke-dasharray': '5 4', 'stroke-width': 1.8 }); P.line(x, 0, x, y, { stroke: C.r, 'stroke-dasharray': '5 4', 'stroke-width': 1.8 });
      if (r > 0.3) P.arc(0, 0, Math.min(0.9, r * 0.5), 0, tt, { stroke: C.a });
      P.arrow(0, 0, x, y, C.z, 3); P.dot(x, y, 5, C.z);
      P.txt(x, y, 'P(' + fmt(x) + ', ' + fmt(y) + ')', { fill: C.z, 'font-size': 12 }, 10, y >= 0 ? -10 : 18);
      P.txt(x / 2, y / 2, 'r', { fill: C.z, 'font-size': 14 }, -10, -6);
      O.innerHTML = 'r = \u221A(x\u00B2 + y\u00B2) = <b>' + fmt(r, 3) + '</b> &nbsp;\u00B7&nbsp; \u03B8 = <b>' + deg(tt) + '</b> (' + fmt(tt / Math.PI, 3) + '\u03C0 rad) measured anticlockwise<br>Check: r cos \u03B8 = ' + fmt(r * Math.cos(tt), 2) + ' = x, &nbsp; r sin \u03B8 = ' + fmt(r * Math.sin(tt), 2) + ' = y';
    }
    h = P.handle(3, 2, C.z, draw, { label: 'P' }); draw();
    tryit(el, 'drag P around the circle r = 3 and watch \u03B8 grow from 0\u00B0 to 360\u00B0 while r stays 3.');
  };

  /* 8 \u2014 principal argument & quadrants */
  INIT.arg = function (el) {
    var b = card(el, 'Argument and principal argument', 'The principal argument Arg z lies in (\u2212\u03C0, \u03C0]. First find the acute reference angle \u03B1 = tan\u207B\u00B9|y/x|, then let the quadrant of z decide the sign: I: \u03B1, II: \u03C0 \u2212 \u03B1, III: \u03B1 \u2212 \u03C0, IV: \u2212\u03B1.', 'fa-compass');
    var P = Plane(b, { label: 'Quadrants and principal argument', snap: 0.5 }), O = out(el), h;
    function draw() {
      P.clear(); var x = h.x, y = h.y, r = mod(x, y);
      if (r < 0.01) { O.textContent = 'z = 0 has no argument. Move z away from the origin.'; return; }
      var t = arg(x, y), al = Math.atan(Math.abs(y / (x === 0 ? 1e-9 : x))); if (x === 0) al = Math.PI / 2;
      if (y === 0) al = 0;
      var q = (x > 0 && y >= 0) ? 'I' : (x <= 0 && y > 0) ? 'II' : (x < 0 && y <= 0) ? 'III' : 'IV';
      if (y === 0 && x > 0) q = 'on the positive real axis'; if (y === 0 && x < 0) q = 'on the negative real axis'; if (x === 0 && y > 0) q = 'on the positive imaginary axis'; if (x === 0 && y < 0) q = 'on the negative imaginary axis';
      P.arc(0, 0, 0.9, 0, t, { stroke: C.a, 'stroke-width': 3 });
      P.arrow(0, 0, x, y, C.z, 3); P.dot(x, y, 5, C.z);
      var ex = x < 0 ? -1 : 1; P.line(x, y, x, 0, { stroke: C.h, 'stroke-dasharray': '4 4', 'stroke-width': 1.5 });
      P.txt(0.9 * Math.cos(t / 2), 0.9 * Math.sin(t / 2), '\u03B8', { fill: C.a, 'font-size': 14 }, 8 * Math.cos(t / 2), -8 * Math.sin(t / 2));
      var form = { 'I': '\u03B1', 'II': '\u03C0 \u2212 \u03B1', 'III': '\u03B1 \u2212 \u03C0', 'IV': '\u2212\u03B1' }[q] || '';
      O.innerHTML = 'z = ' + cs(x, y) + ' lies ' + (form ? 'in quadrant <b>' + q + '</b>' : '<b>' + q + '</b>') + '.' + (form ? '<br>\u03B1 = tan\u207B\u00B9|' + fmt(y) + '/' + fmt(x) + '| = ' + deg(al) + ' &nbsp;\u21D2&nbsp; Arg z = ' + form + ' = <b>' + deg(t) + '</b> (' + fmt(t / Math.PI, 3) + '\u03C0 rad)' : '<br>Arg z = <b>' + deg(t) + '</b> (' + fmt(t / Math.PI, 3) + '\u03C0 rad)') +
        '<br>z = r(cos \u03B8 + i sin \u03B8) = ' + fmt(r, 3) + '(cos ' + deg(t) + ' + i sin ' + deg(t) + ')';
    }
    h = P.handle(-2, 2, C.z, draw, { label: 'z' }); draw();
    tryit(el, 'drag z to (\u22122, 0): the argument is \u03C0 (not 0). Drag it just below the axis to (\u22122, \u22120.5) and Arg z jumps to about \u2212166\u00B0, which is the same direction written as a negative angle.');
  };

  /* 9 \u2014 multiply / divide in polar form */
  INIT.mul = function (el) {
    var b = card(el, 'Multiplication = multiply moduli, add arguments', 'Drag z\u2081 and z\u2082. The product has modulus r\u2081r\u2082 and argument \u03B8\u2081 + \u03B8\u2082: it is z\u2081 stretched by |z\u2082| and rotated through \u03B8\u2082. For division the moduli divide and the arguments subtract.', 'fa-arrows-rotate');
    var P = Plane(b, { label: 'Product of two complex numbers in polar form', x0: -7, x1: 7, y0: -7, y1: 7, tstep: 2, step: 1 }), O = out(el), K = ctl(el), mode = 'mul', h1, h2;
    function draw() {
      P.clear(); var a = h1.x, bb = h1.y, c = h2.x, d = h2.y, r1 = mod(a, bb), r2 = mod(c, d), t1 = arg(a, bb), t2 = arg(c, d), px, py, lbl;
      P.circ(0, 0, 1, { stroke: '#cbd5e1' });
      if (mode === 'mul') { px = a * c - bb * d; py = a * d + bb * c; lbl = 'z\u2081z\u2082'; }
      else { var den = c * c + d * d; px = (a * c + bb * d) / den; py = (bb * c - a * d) / den; lbl = 'z\u2081/z\u2082'; }
      var tr = mode === 'mul' ? t1 + t2 : t1 - t2;
      if (r1 > 0.4) P.arc(0, 0, 0.8, 0, t1, { stroke: C.z, 'stroke-width': 2 });
      if (r2 > 0.4) P.arc(0, 0, 1.1, 0, t2, { stroke: C.w, 'stroke-width': 2 });
      P.arc(0, 0, 1.4, 0, tr, { stroke: C.r, 'stroke-width': 2.4 });
      P.arrow(0, 0, a, bb, C.z, 2.4); P.arrow(0, 0, c, d, C.w, 2.4); P.arrow(0, 0, px, py, C.r, 3.2);
      P.dot(px, py, 5, C.r);
      P.txt(a, bb, 'z\u2081', { fill: C.z, 'font-size': 14 }, 12, -8); P.txt(c, d, 'z\u2082', { fill: C.w, 'font-size': 14 }, 12, -8); P.txt(px, py, lbl, { fill: C.r, 'font-size': 14 }, 12, -8);
      var rr = mode === 'mul' ? r1 * r2 : r1 / r2;
      var nm = function (t) { t = ((t + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; if (Math.abs(t + Math.PI) < 1e-9) t = Math.PI; return t; };
      O.innerHTML = '|z\u2081| = ' + fmt(r1, 2) + ', |z\u2082| = ' + fmt(r2, 2) + ' &nbsp;\u00B7&nbsp; \u03B8\u2081 = ' + deg(t1) + ', \u03B8\u2082 = ' + deg(t2) + '<br>' +
        (mode === 'mul' ? 'Modulus: r\u2081 \u00D7 r\u2082 = <b>' + fmt(rr, 3) + '</b> &nbsp;\u00B7&nbsp; Argument: \u03B8\u2081 + \u03B8\u2082 = <b>' + deg(tr) + '</b>' : 'Modulus: r\u2081 \u00F7 r\u2082 = <b>' + fmt(rr, 3) + '</b> &nbsp;\u00B7&nbsp; Argument: \u03B8\u2081 \u2212 \u03B8\u2082 = <b>' + deg(tr) + '</b>') +
        '<br>' + lbl + ' = <b>' + cs(px, py, 3) + '</b> &nbsp;(its principal argument is ' + deg(nm(tr)) + ' when the sum/difference goes outside (\u2212180\u00B0, 180\u00B0])';
    }
    h1 = P.handle(2, 1, C.z, draw, { label: 'z1', maxR: 2.6 }); h2 = P.handle(1, 1.5, C.w, draw, { label: 'z2', maxR: 2.6, minR: 0.6 }); draw();
    var m1 = btn(K, 'Multiply', function () { mode = 'mul'; m1.classList.add('on'); m2.classList.remove('on'); draw(); }, 'on');
    var m2 = btn(K, 'Divide', function () { mode = 'div'; m2.classList.add('on'); m1.classList.remove('on'); draw(); });
    tryit(el, 'set z\u2082 = 1 + i (|z\u2082| = 1.41, \u03B8\u2082 = 45\u00B0): z\u2081 is stretched by 1.41 and turned through 45\u00B0. Set z\u2082 = i: a pure quarter-turn.');
  };

  /* 10 \u2014 loci */
  INIT.locus = function (el) {
    var b = card(el, 'Loci: where can z be?', 'Pick a condition. Drag the centre points a and b, change the number, then drag the green point z until the condition holds: it traces the curve.', 'fa-draw-polygon');
    var P = Plane(b, { label: 'Locus of a complex number', x0: -6, x1: 6, y0: -6, y1: 6, snap: 0.5, tstep: 2, notap: true }), O = out(el), K = ctl(el);
    var sel = H('select', { 'class': 'viz-sel', 'aria-label': 'Choose a locus' });
    [['circle', '|z \u2212 a| = r  (circle)'], ['bis', '|z \u2212 a| = |z \u2212 b|  (perpendicular bisector)'], ['ell', '|z \u2212 a| + |z \u2212 b| = k  (ellipse)'], ['ray', 'arg(z \u2212 a) = \u03B8\u2080  (ray from a)']].forEach(function (o) { sel.appendChild(H('option', { value: o[0], text: o[1] })); });
    K.appendChild(sel);
    var ha, hb, hz, par = 3, sl;
    function ray() { return +sl.value; }
    function draw() {
      P.clear(); var kind = sel.value, ax = ha.x, ay = ha.y, bx = hb.x, by = hb.y, zx = hz.x, zy = hz.y, v = +sl.value, ok = false, i, txt = '';
      var da = mod(zx - ax, zy - ay), db = mod(zx - bx, zy - by);
      if (kind === 'circle') {
        P.circ(ax, ay, v, { stroke: C.z, 'stroke-dasharray': '', 'stroke-width': 2.6 }); ok = Math.abs(da - v) < 0.12;
        txt = '|z \u2212 a| = ' + fmt(da, 2) + ' &nbsp;vs&nbsp; r = ' + fmt(v, 2) + '. All points at distance r from a form a <b>circle</b> with centre a = ' + cs(ax, ay) + '.';
      } else if (kind === 'bis') {
        var dd = mod(bx - ax, by - ay);
        if (dd > 0.01) {
          var mx = (ax + bx) / 2, my = (ay + by) / 2, ux = -(by - ay) / dd, uy = (bx - ax) / dd;
          P.line(mx - 14 * ux, my - 14 * uy, mx + 14 * ux, my + 14 * uy, { stroke: C.z, 'stroke-width': 2.6 }); P.line(ax, ay, bx, by, { stroke: C.h, 'stroke-dasharray': '4 4', 'stroke-width': 1.4 });
        }
        ok = Math.abs(da - db) < 0.12;
        txt = '|z \u2212 a| = ' + fmt(da, 2) + ', |z \u2212 b| = ' + fmt(db, 2) + '. Points equally far from a and b lie on the <b>perpendicular bisector</b> of the segment ab.';
      } else if (kind === 'ell') {
        var c2 = mod(bx - ax, by - ay) / 2, A = v / 2;
        if (A > c2 + 0.02) {
          var Bm = Math.sqrt(A * A - c2 * c2), th = Math.atan2(by - ay, bx - ax), mx2 = (ax + bx) / 2, my2 = (ay + by) / 2, pts = [];
          for (i = 0; i <= 120; i++) { var t = i / 120 * 2 * Math.PI, ex = A * Math.cos(t), ey = Bm * Math.sin(t); pts.push([mx2 + ex * Math.cos(th) - ey * Math.sin(th), my2 + ex * Math.sin(th) + ey * Math.cos(th)]); }
          P.poly(pts, { stroke: C.z, 'stroke-width': 2.6 }, true);
          txt = '|z \u2212 a| + |z \u2212 b| = ' + fmt(da + db, 2) + ' &nbsp;vs&nbsp; k = ' + fmt(v, 2) + '. a and b are the <b>foci</b> of the ellipse.';
        } else txt = 'k = ' + fmt(v, 2) + ' is not larger than the distance between a and b (' + fmt(2 * c2, 2) + '), so no ellipse exists. Increase k or bring a and b closer.';
        ok = Math.abs(da + db - v) < 0.2 && A > c2 + 0.02;
      } else {
        var thr = v * Math.PI / 180, far = 20;
        P.line(ax, ay, ax + far * Math.cos(thr), ay + far * Math.sin(thr), { stroke: C.z, 'stroke-width': 2.6 });
        var ta = Math.atan2(zy - ay, zx - ax); ok = mod(zx - ax, zy - ay) > 0.3 && Math.abs(Math.atan2(Math.sin(ta - thr), Math.cos(ta - thr))) < 0.06;
        P.arc(ax, ay, 1, 0, thr, { stroke: C.a, 'stroke-width': 2.2 });
        txt = 'arg(z \u2212 a) = ' + deg(ta) + ' &nbsp;vs&nbsp; \u03B8\u2080 = ' + deg(thr) + '. The points form a <b>ray</b> (half-line) starting at a, not including a itself.';
      }
      P.txt(ax, ay, 'a', { fill: C.w, 'font-size': 14 }, 12, -8); if (kind === 'bis' || kind === 'ell') P.txt(bx, by, 'b', { fill: C.a, 'font-size': 14 }, 12, -8);
      P.dot(zx, zy, 0.1, 'none'); P.txt(zx, zy, 'z', { fill: C.r, 'font-size': 14 }, 12, 16);
      hb.g.style.display = (kind === 'bis' || kind === 'ell') ? '' : 'none';
      hz.el.setAttribute('fill', ok ? '#059669' : '#94a3b8');
      O.innerHTML = txt + '<br>' + (ok ? '<b style="color:#059669">\u2714 z satisfies the condition.</b>' : '<span style="color:#64748b">Move z until the two numbers match.</span>');
    }
    function cfg() {
      var kind = sel.value;
      if (kind === 'circle') { sl.min = 0.5; sl.max = 5; sl.step = 0.5; sl.value = 2; sl.lt.textContent = 'r = '; }
      if (kind === 'ell') { sl.min = 1; sl.max = 11; sl.step = 0.5; sl.value = 7; sl.lt.textContent = 'k = '; }
      if (kind === 'ray') { sl.min = 0; sl.max = 330; sl.step = 15; sl.value = 45; sl.lt.textContent = '\u03B8\u2080 (degrees) = '; }
      if (kind === 'bis') { sl.min = 0; sl.max = 1; sl.step = 1; sl.value = 0; }
      sl.lab.parentNode.style.display = kind === 'bis' ? 'none' : '';
      sl.lab.textContent = fmt(+sl.value, 2); draw();
    }
    ha = P.handle(-1, 0, C.w, draw, { label: 'a' }); hb = P.handle(3, 1, C.a, draw, { label: 'b' }); hz = P.handle(1, 2, '#94a3b8', draw, { label: 'z', r: 10 });
    sl = slider(K, 'r', 0.5, 5, 0.5, 2, draw);
    sel.addEventListener('change', cfg); cfg();
    tryit(el, 'choose the ellipse, set k = 7 and drag z along the curve: the sum of the two distances stays 7.');
  };

  /* 11 \u2014 phasor / SHM / adding waves */
  INIT.phasor = function (el) {
    var b = card(el, 'A rotating arrow draws the wave (SHM and AC)', 'x = x<sub>max</sub> e<sup>i\u03C9t</sup> is an arrow of length x<sub>max</sub> turning at rate \u03C9. Its shadow on the real axis, x<sub>max</sub> cos(\u03C9t), is simple harmonic motion. Add a second wave and the arrows simply add as complex numbers.', 'fa-wave-square');
    var W = 560, Hh = 270, svg = E('svg', { viewBox: '0 0 ' + W + ' ' + Hh, 'class': 'viz-svg viz-wide', role: 'img', 'aria-label': 'Rotating phasor and its cosine wave' }, b);
    svg.style.maxWidth = '620px';
    var cx0 = 120, cy0 = 135, S = 38, gx0 = 262, gx1 = 540, tmax = 4 * Math.PI, gs = (gx1 - gx0) / tmax, gS = 38;
    var D = E('g', {}, svg);
    var O = out(el), K = ctl(el), K2 = ctl(el);
    var t = 0, play = false, raf = null, last = null, two = false;
    var A1, P1, A2, P2, tl, ck;
    function L(x1, y1, x2, y2, st) { return E('line', mg({ x1: x1, y1: y1, x2: x2, y2: y2, stroke: '#475569', 'stroke-width': 1.4 }, st), D); }
    function Tx(x, y, s, st) { var e = E('text', mg({ x: x, y: y, 'font-size': 12, fill: C.ink, 'font-weight': 700 }, st), D); e.textContent = s; return e; }
    function ar(x1, y1, x2, y2, col, w) {
      var a = Math.atan2(y2 - y1, x2 - x1);
      E('line', { x1: x1, y1: y1, x2: x2 - Math.cos(a) * 6, y2: y2 - Math.sin(a) * 6, stroke: col, 'stroke-width': w || 2.6, 'stroke-linecap': 'round' }, D);
      E('polygon', { points: [x2, y2, x2 - 10 * Math.cos(a - 0.4), y2 - 10 * Math.sin(a - 0.4), x2 - 10 * Math.cos(a + 0.4), y2 - 10 * Math.sin(a + 0.4)].join(' '), fill: col }, D);
    }
    function draw() {
      while (D.firstChild) D.removeChild(D.firstChild);
      var a1 = +A1.value, p1 = +P1.value * Math.PI / 180, a2 = two ? +A2.value : 0, p2 = +P2.value * Math.PI / 180;
      var z1x = a1 * Math.cos(t + p1), z1y = a1 * Math.sin(t + p1), z2x = a2 * Math.cos(t + p2), z2y = a2 * Math.sin(t + p2), sx = z1x + z2x, sy = z1y + z2y;
      // Argand plane (left), turned 90 degrees so that Re points UP (classic SHM picture)
      function sx_(re, im) { return cx0 - im * S; } function sy_(re, im) { return cy0 - re * S; }
      E('circle', { cx: cx0, cy: cy0, r: Math.max(a1, 0.01) * S, fill: 'none', stroke: '#cbd5e1', 'stroke-dasharray': '4 4' }, D);
      L(cx0 - 110, cy0, cx0 + 110, cy0); L(cx0, cy0 - 110, cx0, cy0 + 110);
      Tx(cx0 - 108, cy0 - 6, 'Im', { 'font-size': 11, fill: '#334155' }); Tx(cx0 + 5, cy0 - 100, 'Re', { 'font-size': 11, fill: '#334155' });
      ar(cx0, cy0, sx_(z1x, z1y), sy_(z1x, z1y), C.z, 2.8);
      if (two) { E('circle', { cx: cx0, cy: cy0, r: a2 * S, fill: 'none', stroke: '#fbcfe8', 'stroke-dasharray': '4 4' }, D); ar(sx_(z1x, z1y), sy_(z1x, z1y), sx_(sx, sy), sy_(sx, sy), C.w, 2.4); ar(cx0, cy0, sx_(sx, sy), sy_(sx, sy), C.r, 3.2); }
      var tipx = sx_(two ? sx : z1x, two ? sy : z1y), tipy = sy_(two ? sx : z1x, two ? sy : z1y);
      E('line', { x1: tipx, y1: tipy, x2: cx0, y2: tipy, stroke: C.a, 'stroke-width': 1.6, 'stroke-dasharray': '4 3' }, D);
      E('circle', { cx: cx0, cy: tipy, r: 4, fill: C.a }, D);
      // graph (right): x vs t \u2014 horizontal axis is time, vertical = x value; use the horizontal shadow value as height
      var gy0 = cy0; L(gx0, gy0, gx1, gy0); L(gx0, gy0 - 110, gx0, gy0 + 110);
      Tx(gx1 - 16, gy0 - 6, 't', { 'font-size': 11, fill: '#334155' }); Tx(gx0 + 6, gy0 - 100, 'x', { 'font-size': 11, fill: '#334155' });
      function wave(amp, ph, col, w, dash) {
        var pts = [], k; for (k = 0; k <= 200; k++) { var tt = tmax * k / 200; pts.push((gx0 + tt * gs).toFixed(1) + ',' + (gy0 - amp * Math.cos(tt + ph) * gS).toFixed(1)); }
        E('polyline', { points: pts.join(' '), fill: 'none', stroke: col, 'stroke-width': w, 'stroke-dasharray': dash || '' }, D);
      }
      var tw = t % tmax;
      if (two) { wave(a1, p1, C.z, 1.8, '5 3'); wave(a2, p2, C.w, 1.8, '5 3'); var R = mod(a1 * Math.cos(p1) + a2 * Math.cos(p2), a1 * Math.sin(p1) + a2 * Math.sin(p2)), ph = Math.atan2(a1 * Math.sin(p1) + a2 * Math.sin(p2), a1 * Math.cos(p1) + a2 * Math.cos(p2)); wave(R, ph, C.r, 3); }
      else wave(a1, p1, C.z, 3);
      var xv = two ? sx : z1x, px = gx0 + tw * gs, py = gy0 - xv * gS;
      E('line', { x1: cx0, y1: tipy, x2: px, y2: py, stroke: C.a, 'stroke-width': 1.2, 'stroke-dasharray': '2 3' }, D);
      E('line', { x1: px, y1: gy0, x2: px, y2: py, stroke: C.a, 'stroke-width': 1.6, 'stroke-dasharray': '4 3' }, D);
      E('circle', { cx: px, cy: py, r: 5, fill: C.a }, D);
      Tx(cx0 - 100, 22, 'Argand plane, turned so Re points up', { 'font-size': 11, fill: '#64748b' }); Tx(gx0 + 4, 22, two ? 'Waves: first (blue), second (pink), sum (green)' : 'Wave: the real part of the arrow', { 'font-size': 11, fill: '#64748b' });
      var info = 'x = ' + fmt(a1, 2) + ' cos(t' + (p1 ? ' + ' + fmt(+P1.value, 0) + '\u00B0' : '') + ') = <b>' + fmt(z1x, 2) + '</b>';
      if (two) {
        var Rm = mod(a1 * Math.cos(p1) + a2 * Math.cos(p2), a1 * Math.sin(p1) + a2 * Math.sin(p2)), Ph = Math.atan2(a1 * Math.sin(p1) + a2 * Math.sin(p2), a1 * Math.cos(p1) + a2 * Math.cos(p2));
        info = 'First: ' + fmt(a1, 2) + '\u2220' + fmt(+P1.value, 0) + '\u00B0 &nbsp;+&nbsp; Second: ' + fmt(a2, 2) + '\u2220' + fmt(+P2.value, 0) + '\u00B0 &nbsp;=&nbsp; <b>' + fmt(Rm, 3) + ' cos(t + ' + fmt(Ph * DEG, 1) + '\u00B0)</b>. Adding the two arrows (complex numbers) gives the amplitude and phase of the sum wave. Now: sum = <b>' + fmt(sx, 2) + '</b>.';
      }
      O.innerHTML = info;
    }
    function frame(ts) { if (!play) return; if (last == null) last = ts; var dt = (ts - last) / 1000; last = ts; t += dt * 1.1; tl.value = (t % tmax).toFixed(2); tl.lab.textContent = fmt(t % tmax, 2); draw(); raf = requestAnimationFrame(frame); }
    A1 = slider(K, 'amplitude x<sub>max</sub>', 1, 3, 0.5, 2, draw); P1 = slider(K, 'phase \u03C6 (degrees)', 0, 345, 15, 0, draw);
    var pb = btn(K, 'Play / Pause', function () { play = !play; pb.classList.toggle('on', play); if (play) { last = null; raf = requestAnimationFrame(frame); } }, '');
    tl = slider(K2, 'time t', 0, tmax, 0.05, 0, function (v) { t = v; draw(); });
    var lab = H('label', { 'class': 'viz-ck' }); ck = H('input', { type: 'checkbox' }); lab.appendChild(ck); lab.appendChild(document.createTextNode(' add a second wave')); K2.appendChild(lab);
    var K3 = ctl(el); K3.style.display = 'none';
    A2 = slider(K3, 'second amplitude', 0.5, 3, 0.5, 1.5, draw); P2 = slider(K3, 'second phase (degrees)', 0, 345, 15, 120, draw);
    ck.addEventListener('change', function () { two = ck.checked; K3.style.display = two ? '' : 'none'; draw(); });
    A1.upd(); P1.upd(); A2.upd(); P2.upd(); tl.upd();
    if (!REDUCED) { play = true; pb.classList.add('on'); raf = requestAnimationFrame(frame); }
    tryit(el, 'press Pause and drag the time slider. Tick \u201Cadd a second wave\u201D: the green arrow is the complex-number sum, and its shadow is the green wave.');
  };

  function boot() {
    var els = document.querySelectorAll('[data-viz]:not([data-done])');
    Array.prototype.forEach.call(els, function (el) {
      var k = el.getAttribute('data-viz'); el.setAttribute('data-done', '1');
      if (INIT[k]) { try { INIT[k](el); } catch (e) { if (window.console) console.error('viz ' + k, e); } }
    });
  }
  window.WHAViz = boot;
})();

