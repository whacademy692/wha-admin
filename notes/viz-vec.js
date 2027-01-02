/* W.H. Academy - Vectors in Space: light interactive diagrams (self-contained, CSP-safe, no libraries). */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var REDUCED = false;
  try { REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var C = { a: '#4f46e5', b: '#db2777', r: '#059669', c: '#d97706', x: '#dc2626', y: '#16a34a', z: '#2563eb', h: '#94a3b8', ink: '#0f172a', soft: '#cbd5e1' };
  var IH = 'î', JH = 'ĵ', KH = 'k̂', MN = '−', DEG = 180 / Math.PI;

  function E(n, a, p) { var e = document.createElementNS(NS, n); if (a) for (var k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
  function H(t, a, kids) {
    var e = document.createElement(t);
    if (a) for (var k in a) { if (k === 'text') e.textContent = a[k]; else if (k === 'html') e.innerHTML = a[k]; else e.setAttribute(k, a[k]); }
    (kids || []).forEach(function (c) { e.appendChild(c); }); return e;
  }
  function fmt(v, d) {
    d = d == null ? 2 : d; var m = Math.pow(10, d), r = Math.round(v * m) / m; if (r === 0) r = 0;
    return String(r).replace('-', MN);
  }
  function sgn(v, d) { return (v < 0 ? MN : '+') + fmt(Math.abs(v), d); }
  function vs(v, d) {                    // vector as  3i - 2j + k
    var u = [IH, JH, KH], out = '', i, x, ab, co;
    for (i = 0; i < 3; i++) {
      x = v[i]; if (Math.abs(x) < 0.0005) continue;
      ab = fmt(Math.abs(x), d); co = (ab === '1' ? '' : ab);
      out += out === '' ? (x < 0 ? MN : '') + co + u[i] : (x < 0 ? ' ' + MN + ' ' : ' + ') + co + u[i];
    }
    return out === '' ? '0' : out;
  }
  function tup(v, d) { return '(' + v.map(function (x) { return fmt(x, d); }).join(', ') + ')'; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function nrm(a) { return Math.sqrt(dot(a, a)); }
  function sub(a, b) { return a.map(function (x, i) { return x - b[i]; }); }
  function add(a, b) { return a.map(function (x, i) { return x + b[i]; }); }
  function mul(k, a) { return a.map(function (x) { return k * x; }); }
  function deg(r) { return fmt(r * DEG, 1) + '°'; }

  /* ---------- shell: title, caption, body, controls, output ---------- */
  function shell(el) {
    var t = el.getAttribute('data-title') || '', cap = el.getAttribute('data-cap') || '', tr = el.getAttribute('data-try') || '';
    el.classList.add('viz'); el.innerHTML = '';
    el.appendChild(H('div', { 'class': 'viz-t' }, [H('i', { 'class': 'fas fa-hand-pointer', 'aria-hidden': 'true' }), document.createTextNode(' ' + t)]));
    if (cap) el.appendChild(H('p', { 'class': 'viz-cap', text: cap }));
    var body = H('div', { 'class': 'viz-body' }); el.appendChild(body);
    var out = H('div', { 'class': 'viz-out', 'aria-live': 'polite' }); el.appendChild(out);
    if (tr) el.appendChild(H('div', { 'class': 'viz-try', text: 'Try it: ' + tr }));
    return { el: el, body: body, out: out };
  }
  function bar(u) { var b = H('div', { 'class': 'viz-ctl' }); u.el.insertBefore(b, u.out); return b; }
  function slider(parent, label, min, max, step, val, cb, ff) {
    var lab = H('label', { 'class': 'viz-sl' }); lab.appendChild(document.createTextNode(label + ' '));
    var vb = H('b'); var inp = H('input', { type: 'range', min: min, max: max, step: step, value: val, 'aria-label': label });
    function upd() { vb.textContent = (ff || fmt)(+inp.value); }
    inp.addEventListener('input', function () { upd(); cb(+inp.value); });
    lab.appendChild(vb); lab.appendChild(inp); parent.appendChild(lab); upd();
    return { inp: inp, get: function () { return +inp.value; }, set: function (v) { inp.value = v; upd(); } };
  }
  function button(parent, label, cb, on) {
    var b = H('button', { type: 'button', 'class': 'viz-btn' + (on ? ' on' : ''), text: label }); b.addEventListener('click', function () { cb(b); }); parent.appendChild(b); return b;
  }
  function group(parent, labels, cb, first) {
    var bs = [];
    labels.forEach(function (l, i) {
      var b = button(parent, l, function () { bs.forEach(function (x) { x.classList.remove('on'); }); b.classList.add('on'); cb(i); }, i === (first || 0)); bs.push(b);
    });
    return bs;
  }
  function select(parent, labels, cb) {
    var s = H('select', { 'class': 'viz-sel', 'aria-label': 'choose an example' });
    labels.forEach(function (l, i) { s.appendChild(H('option', { value: i, text: l })); });
    s.addEventListener('change', function () { cb(+s.value); }); parent.appendChild(s); return s;
  }

  /* ---------- 2D plane ---------- */
  function Plane(host, o) {
    var W = o.w || 360, Hh = o.h || 360, x0 = o.x0, x1 = o.x1, y0 = o.y0, y1 = o.y1, snap = o.snap == null ? 1 : o.snap;
    var svg = E('svg', { viewBox: '0 0 ' + W + ' ' + Hh, 'class': 'viz-svg' + (o.wide ? ' viz-wide' : ''), role: 'img', 'aria-label': o.label || 'diagram' }, null);
    host.appendChild(svg);
    var P = { svg: svg, W: W, H: Hh };
    P.X = function (x) { return (x - x0) / (x1 - x0) * W; };
    P.Y = function (y) { return Hh - (y - y0) / (y1 - y0) * Hh; };
    var gg = E('g', {}, svg), g = E('g', {}, svg), hg = E('g', {}, svg), i;
    for (i = Math.ceil(x0); i <= x1; i++) E('line', { x1: P.X(i), y1: 0, x2: P.X(i), y2: Hh, stroke: i === 0 ? '#64748b' : '#e2e8f0', 'stroke-width': i === 0 ? 1.6 : 1 }, gg);
    for (i = Math.ceil(y0); i <= y1; i++) E('line', { x1: 0, y1: P.Y(i), x2: W, y2: P.Y(i), stroke: i === 0 ? '#64748b' : '#e2e8f0', 'stroke-width': i === 0 ? 1.6 : 1 }, gg);
    if (!o.nolabels) {
      var step = (x1 - x0) > 14 ? 2 : 1;
      for (i = Math.ceil(x0); i <= x1; i += 1) if (i !== 0 && i % step === 0) { var t = E('text', { x: P.X(i), y: P.Y(0) + 13, 'text-anchor': 'middle', 'font-size': 10, fill: '#64748b' }, gg); t.textContent = fmt(i, 0); }
      for (i = Math.ceil(y0); i <= y1; i += 1) if (i !== 0 && i % step === 0) { var t2 = E('text', { x: P.X(0) - 4, y: P.Y(i) + 3, 'text-anchor': 'end', 'font-size': 10, fill: '#64748b' }, gg); t2.textContent = fmt(i, 0); }
    }
    P.clear = function () { while (g.firstChild) g.removeChild(g.firstChild); };
    P.line = function (ax, ay, bx, by, col, w, dash) { return E('line', { x1: P.X(ax), y1: P.Y(ay), x2: P.X(bx), y2: P.Y(by), stroke: col, 'stroke-width': w || 2, 'stroke-dasharray': dash || '', 'stroke-linecap': 'round' }, g); };
    P.arrow = function (ax, ay, bx, by, col, w, dash) {
      var px = P.X(ax), py = P.Y(ay), qx = P.X(bx), qy = P.Y(by), dx = qx - px, dy = qy - py, L = Math.sqrt(dx * dx + dy * dy);
      if (L < 3) { E('circle', { cx: qx, cy: qy, r: 2.5, fill: col }, g); return; }
      var ux = dx / L, uy = dy / L, hs = 10, ex = qx - ux * hs * 0.6, ey = qy - uy * hs * 0.6;
      E('line', { x1: px, y1: py, x2: ex, y2: ey, stroke: col, 'stroke-width': w || 2.4, 'stroke-dasharray': dash || '', 'stroke-linecap': 'round' }, g);
      E('polygon', { points: qx + ',' + qy + ' ' + (qx - ux * hs + uy * hs * 0.45) + ',' + (qy - uy * hs - ux * hs * 0.45) + ' ' + (qx - ux * hs - uy * hs * 0.45) + ',' + (qy - uy * hs + ux * hs * 0.45), fill: col }, g);
    };
    P.dot = function (x, y, col, r) { E('circle', { cx: P.X(x), cy: P.Y(y), r: r || 4, fill: col }, g); };
    P.text = function (x, y, s, col, dx, dy, anc, size) {
      var t = E('text', { x: P.X(x) + (dx || 0), y: P.Y(y) + (dy || 0), fill: col || C.ink, 'font-size': size || 13, 'font-weight': 700, 'text-anchor': anc || 'middle' }, g); t.textContent = s; return t;
    };
    P.poly = function (pts, fill, op, stroke) {
      E('polygon', { points: pts.map(function (p) { return P.X(p[0]) + ',' + P.Y(p[1]); }).join(' '), fill: fill, 'fill-opacity': op == null ? 0.18 : op, stroke: stroke || 'none', 'stroke-width': 1.2 }, g);
    };
    P.arc = function (cx, cy, r, a1, a2, col) {
      var d = a2 - a1; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      var pts = [], n = 24, k; for (k = 0; k <= n; k++) { var a = a1 + d * k / n; pts.push(P.X(cx + r * Math.cos(a)) + ',' + P.Y(cy + r * Math.sin(a))); }
      E('polyline', { points: pts.join(' '), fill: 'none', stroke: col, 'stroke-width': 1.8 }, g);
    };
    P.pt = function (ev) {
      var q = svg.createSVGPoint(); q.x = ev.clientX; q.y = ev.clientY; var m = svg.getScreenCTM(); if (!m) return [0, 0];
      var r = q.matrixTransform(m.inverse()); return [x0 + r.x / W * (x1 - x0), y1 - r.y / Hh * (y1 - y0)];
    };
    P.handle = function (h) {                 // h: {pos:[x,y], col, name, onmove}
      var gr = E('g', { 'class': 'viz-hd', tabindex: 0, role: 'slider', 'aria-label': 'drag point ' + (h.name || '') + '; arrow keys move it', style: 'cursor:grab;touch-action:none' }, hg);
      var halo = E('circle', { r: 17, fill: 'transparent' }, gr), ring = E('circle', { r: 8, fill: h.col, stroke: '#fff', 'stroke-width': 2.2 }, gr);
      var dragging = false;
      function place() { gr.setAttribute('transform', 'translate(' + P.X(h.pos[0]) + ',' + P.Y(h.pos[1]) + ')'); }
      function setp(x, y) {
        x = Math.max(x0 + 0.01, Math.min(x1 - 0.01, x)); y = Math.max(y0 + 0.01, Math.min(y1 - 0.01, y));
        if (snap) { x = Math.round(x / snap) * snap; y = Math.round(y / snap) * snap; }
        h.pos[0] = x; h.pos[1] = y; place(); if (h.onmove) h.onmove();
      }
      gr.addEventListener('pointerdown', function (ev) { dragging = true; try { gr.setPointerCapture(ev.pointerId); } catch (e) {} ev.preventDefault(); gr.focus(); });
      gr.addEventListener('pointermove', function (ev) { if (!dragging) return; var p = P.pt(ev); setp(p[0], p[1]); });
      gr.addEventListener('pointerup', function () { dragging = false; });
      gr.addEventListener('pointercancel', function () { dragging = false; });
      gr.addEventListener('keydown', function (ev) {
        var s = snap || 0.5, k = ev.key, dx = 0, dy = 0;
        if (k === 'ArrowLeft') dx = -s; else if (k === 'ArrowRight') dx = s; else if (k === 'ArrowUp') dy = s; else if (k === 'ArrowDown') dy = -s; else return;
        ev.preventDefault(); setp(h.pos[0] + dx, h.pos[1] + dy);
      });
      place(); h.place = place; h.set = setp; return h;
    };
    return P;
  }

  /* ---------- 3D isometric space ---------- */
  function Space(host, o) {
    var W = o.w || 440, Hh = o.h || 400, s = o.s || 30, ox = o.ox || 0, oy = o.oy || 0;
    var S = { az: (o.az == null ? 250 : o.az) * Math.PI / 180, el: (o.el == null ? 22 : o.el) * Math.PI / 180, s: s };
    var svg = E('svg', { viewBox: '0 0 ' + W + ' ' + Hh, 'class': 'viz-svg', style: 'max-width:' + W + 'px', role: 'img', 'aria-label': o.label || '3D diagram' }, null);
    S.flags = { grid: true };
    host.appendChild(svg);
    var g = E('g', {}, svg);
    S.svg = svg;
    S.p = function (v) {
      var ca = Math.cos(S.az), sa = Math.sin(S.az), ce = Math.cos(S.el), se = Math.sin(S.el);
      var x1 = v[0] * ca - v[1] * sa, y1 = v[0] * sa + v[1] * ca, up = v[2] * ce + y1 * se;
      return [W / 2 + ox + S.s * x1, Hh / 2 + oy - S.s * up, y1 * ce - v[2] * se];
    };
    S.clear = function () { while (g.firstChild) g.removeChild(g.firstChild); };
    S.line = function (a, b, col, w, dash) { var p = S.p(a), q = S.p(b); E('line', { x1: p[0], y1: p[1], x2: q[0], y2: q[1], stroke: col, 'stroke-width': w || 1.6, 'stroke-dasharray': dash || '', 'stroke-linecap': 'round' }, g); };
    S.arrow = function (a, b, col, w, dash) {
      var p = S.p(a), q = S.p(b), dx = q[0] - p[0], dy = q[1] - p[1], L = Math.sqrt(dx * dx + dy * dy);
      if (L < 3) { E('circle', { cx: q[0], cy: q[1], r: 2.5, fill: col }, g); return; }
      var ux = dx / L, uy = dy / L, hs = 10;
      E('line', { x1: p[0], y1: p[1], x2: q[0] - ux * hs * 0.6, y2: q[1] - uy * hs * 0.6, stroke: col, 'stroke-width': w || 2.6, 'stroke-dasharray': dash || '', 'stroke-linecap': 'round' }, g);
      E('polygon', { points: q[0] + ',' + q[1] + ' ' + (q[0] - ux * hs + uy * hs * 0.45) + ',' + (q[1] - uy * hs - ux * hs * 0.45) + ' ' + (q[0] - ux * hs - uy * hs * 0.45) + ',' + (q[1] - uy * hs + ux * hs * 0.45), fill: col }, g);
    };
    S.dot = function (a, col, r) { var p = S.p(a); E('circle', { cx: p[0], cy: p[1], r: r || 4.5, fill: col, stroke: '#fff', 'stroke-width': 1.5 }, g); };
    S.text = function (a, str, col, dx, dy, anc, size) { var p = S.p(a), t = E('text', { x: p[0] + (dx || 0), y: p[1] + (dy || 0), fill: col || C.ink, 'font-size': size || 13, 'font-weight': 700, 'text-anchor': anc || 'middle' }, g); t.textContent = str; };
    S.poly = function (pts, fill, op, stroke) {
      E('polygon', { points: pts.map(function (v) { var p = S.p(v); return p[0] + ',' + p[1]; }).join(' '), fill: fill, 'fill-opacity': op == null ? 0.2 : op, stroke: stroke || 'none', 'stroke-width': 1, 'stroke-linejoin': 'round' }, g);
    };
    S.axes = function (L, grid) {
      var i;
      window.WHACam.planes(g, S.p, grid || L, S.flags);
      S.line([-L, 0, 0], [0, 0, 0], C.x, 1.2, '4 4'); S.line([0, -L, 0], [0, 0, 0], C.y, 1.2, '4 4'); S.line([0, 0, -L], [0, 0, 0], C.z, 1.2, '4 4');
      S.arrow([0, 0, 0], [L, 0, 0], C.x, 1.8); S.arrow([0, 0, 0], [0, L, 0], C.y, 1.8); S.arrow([0, 0, 0], [0, 0, L], C.z, 1.8);
      S.text([L + 0.5, 0, 0], 'x', C.x, 0, 5); S.text([0, L + 0.5, 0], 'y', C.y, 0, 5); S.text([0, 0, L + 0.6], 'z', C.z, 0, 4);
      S.text([0, 0, 0], 'O', C.ink, -9, 14, 'middle', 12);
    };
    S.box = function (v, col) {            // dashed cuboid from the origin to v, and the x-y-z path
      var x = v[0], y = v[1], z = v[2];
      var cs = [[0, 0, 0], [x, 0, 0], [x, y, 0], [0, y, 0], [0, 0, z], [x, 0, z], [x, y, z], [0, y, z]];
      [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(function (e) { S.line(cs[e[0]], cs[e[1]], '#cbd5e1', 1.1, '3 3'); });
      S.line([0, 0, 0], [x, 0, 0], C.x, 2.4); S.line([x, 0, 0], [x, y, 0], C.y, 2.4); S.line([x, y, 0], [x, y, z], C.z, 2.4);
    };
    S.rotControls = function (u, redraw) {
      var deg0 = [S.az * DEG, S.el * DEG];
      window.WHACam.attach(svg, { home: deg0, flags: S.flags, get: function () { return [S.az * DEG, S.el * DEG]; }, set: function (y, p) { S.az = y / DEG; S.el = p / DEG; }, redraw: redraw });
    };
    return S;
  }

  var INIT = {};

  /* 1. Head - Tail ------------------------------------------------------ */
  INIT.headtail = function (el) {
    var u = shell(el), P = Plane(u.body, { x0: -6, x1: 6, y0: -6, y1: 6, label: 'Points A and B in the plane and the vector AB' });
    var A = { pos: [-3, -2], col: C.a, name: 'A' }, B = { pos: [4, 3], col: C.b, name: 'B' };
    function draw() {
      P.clear(); var a = A.pos, b = B.pos;
      P.arrow(0, 0, a[0], a[1], C.h, 1.6, '4 3'); P.arrow(0, 0, b[0], b[1], C.h, 1.6, '4 3');
      P.arrow(a[0], a[1], b[0], b[1], C.r, 3.2);
      P.dot(0, 0, C.ink, 3.5);
      P.text(a[0], a[1], 'A', C.a, -12, 16); P.text(b[0], b[1], 'B', C.b, 12, -10);
      var d = [b[0] - a[0], b[1] - a[1]];
      u.out.innerHTML = 'a = OA = ' + tup(a, 0) + ' &nbsp; b = OB = ' + tup(b, 0) + '<br>' +
        '<b>AB = b ' + MN + ' a</b> (Head ' + MN + ' Tail) = (' + fmt(b[0], 0) + ' ' + MN + ' (' + fmt(a[0], 0) + '), ' + fmt(b[1], 0) + ' ' + MN + ' (' + fmt(a[1], 0) + ')) = <b>' + tup(d, 0) + ' = ' + vs([d[0], d[1], 0], 0) + '</b><br>' +
        '|AB| = √(' + fmt(d[0] * d[0], 0) + ' + ' + fmt(d[1] * d[1], 0) + ') = <b>' + fmt(Math.sqrt(d[0] * d[0] + d[1] * d[1])) + '</b> &nbsp; BA = ' + MN + 'AB = ' + tup([-d[0], -d[1]], 0);
    }
    A.onmove = B.onmove = draw; P.handle(A); P.handle(B); draw();
  };

  /* 2. Addition laws ----------------------------------------------------- */
  INIT.addlaw = function (el) {
    var u = shell(el), P = Plane(u.body, { x0: -6, x1: 8, y0: -3, y1: 9, w: 392, h: 336, label: 'Triangle and parallelogram law of vector addition' });
    var A = { pos: [4, 1], col: C.a, name: 'tip of a' }, B = { pos: [1, 4], col: C.b, name: 'tip of b' }, mode = 0, showSub = false;
    var K = bar(u);
    group(K, ['Triangle law (head to tail)', 'Parallelogram law'], function (i) { mode = i; draw(); });
    var lab = H('label', { 'class': 'viz-ck' }), ck = H('input', { type: 'checkbox' }); lab.appendChild(ck); lab.appendChild(document.createTextNode(' show a − b')); K.appendChild(lab);
    ck.addEventListener('change', function () { showSub = ck.checked; draw(); });
    function draw() {
      P.clear(); var a = A.pos, b = B.pos, s = [a[0] + b[0], a[1] + b[1]];
      if (mode === 0) { P.arrow(a[0], a[1], s[0], s[1], C.b, 2, '5 4'); }
      else { P.arrow(a[0], a[1], s[0], s[1], C.b, 1.6, '5 4'); P.arrow(b[0], b[1], s[0], s[1], C.a, 1.6, '5 4'); P.poly([[0, 0], a, s, b], C.c, 0.12); }
      P.arrow(0, 0, a[0], a[1], C.a, 3); P.arrow(0, 0, b[0], b[1], C.b, 3); P.arrow(0, 0, s[0], s[1], C.r, 3.4);
      if (showSub) P.arrow(b[0], b[1], a[0], a[1], C.c, 2.6);
      P.text(a[0] / 2, a[1] / 2, 'a', C.a, 6, 16); P.text(b[0] / 2, b[1] / 2, 'b', C.b, -10, -4); P.text(s[0] / 2, s[1] / 2, 'a+b', C.r, 16, 4);
      if (showSub) P.text((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 'a−b', C.c, 14, 14);
      u.out.innerHTML = 'a = ' + tup(a, 0) + ', b = ' + tup(b, 0) + '<br><b>a + b = ' + tup(s, 0) + '</b> (add the matching components)' +
        (showSub ? '<br><b>a ' + MN + ' b = ' + tup([a[0] - b[0], a[1] - b[1]], 0) + '</b> (the arrow from the tip of b to the tip of a)' : '') +
        '<br>b + a gives the same point, so addition is <b>commutative</b>.';
    }
    A.onmove = B.onmove = draw; P.handle(A); P.handle(B); draw();
  };

  /* 3. Section formula --------------------------------------------------- */
  INIT.section = function (el) {
    var u = shell(el), P = Plane(u.body, { x0: -8, x1: 8, y0: -6, y1: 6, w: 400, h: 300, label: 'Point dividing a line segment in the ratio m to n' });
    var A = { pos: [-4, -2], col: C.a, name: 'A' }, B = { pos: [5, 3], col: C.b, name: 'B' }, m = 2, n = 3, ext = false;
    var K = bar(u);
    group(K, ['Internal division', 'External division'], function (i) { ext = i === 1; draw(); });
    var sm = slider(K, 'm', 1, 6, 1, 2, function (v) { m = v; draw(); }, function (v) { return fmt(v, 0); });
    var sn = slider(K, 'n', 1, 6, 1, 3, function (v) { n = v; draw(); }, function (v) { return fmt(v, 0); });
    function draw() {
      P.clear(); var a = A.pos, b = B.pos;
      P.line(a[0], a[1], b[0], b[1], C.h, 2);
      if (ext) P.line(a[0] - (b[0] - a[0]) * 2, a[1] - (b[1] - a[1]) * 2, b[0] + (b[0] - a[0]) * 2, b[1] + (b[1] - a[1]) * 2, C.soft, 1.4, '5 4');
      var ok = !(ext && m === n), p = null;
      if (ok) p = ext ? [(m * b[0] - n * a[0]) / (m - n), (m * b[1] - n * a[1]) / (m - n)] : [(n * a[0] + m * b[0]) / (m + n), (n * a[1] + m * b[1]) / (m + n)];
      P.text(a[0], a[1], 'A', C.a, -10, 16); P.text(b[0], b[1], 'B', C.b, 10, -10);
      var msg;
      if (!ok) msg = 'When m = n the external point does not exist (it would be at infinity). Change m or n.';
      else {
        P.dot(p[0], p[1], C.r, 6); P.text(p[0], p[1], 'P', C.r, 0, -12);
        var ap = Math.hypot(p[0] - a[0], p[1] - a[1]), pb = Math.hypot(b[0] - p[0], b[1] - p[1]);
        msg = ext ? '<b>P = (m·b ' + MN + ' n·a) / (m ' + MN + ' n)</b> = (' + m + '·' + tup(b, 0) + ' ' + MN + ' ' + n + '·' + tup(a, 0) + ') / ' + fmt(m - n, 0) + ' = <b>' + tup(p, 2) + '</b>'
          : '<b>P = (n·a + m·b) / (m + n)</b> = (' + n + '·' + tup(a, 0) + ' + ' + m + '·' + tup(b, 0) + ') / ' + (m + n) + ' = <b>' + tup(p, 2) + '</b>';
        msg += '<br>Check: AP = ' + fmt(ap) + ', PB = ' + fmt(pb) + ', AP : PB = ' + fmt(ap / pb) + ' = m : n = ' + m + ' : ' + n + ' (' + fmt(m / n) + ')';
      }
      u.out.innerHTML = 'A = ' + tup(a, 0) + ', B = ' + tup(b, 0) + ', AP : PB = ' + m + ' : ' + n + (ext ? ' externally' : ' internally') + '<br>' + msg;
    }
    A.onmove = B.onmove = draw; P.handle(A); P.handle(B); draw();
  };

  /* 4. Octants ----------------------------------------------------------- */
  var OCT = { '+++': 'I', '-++': 'II', '--+': 'III', '+-+': 'IV', '++-': 'V', '-+-': 'VI', '---': 'VII', '+--': 'VIII' };
  INIT.octants = function (el) {
    var u = shell(el), S = Space(u.body, { s: 27, oy: 8, label: 'A point in three-dimensional space' });
    var v = [3, 2, 2];
    function draw() {
      S.clear(); S.axes(6, 6); S.box(v);
      S.arrow([0, 0, 0], v, C.a, 2.6); S.dot(v, C.a, 5.5); S.text(v, 'P' + tup(v, 0), C.a, 8, -10, 'start', 12);
      var sg = v.map(function (q) { return q > 0 ? '+' : q < 0 ? '-' : '0'; }), z = sg.filter(function (c) { return c === '0'; }).length, where;
      if (z === 0) where = 'in octant <b>' + OCT[sg.join('')] + '</b> (signs ' + sg.map(function (c) { return c === '+' ? '+' : MN; }).join(', ') + ')';
      else if (z === 1) where = 'in the <b>' + (v[2] === 0 ? 'xy' : v[0] === 0 ? 'yz' : 'zx') + '-plane</b> (one coordinate is 0)';
      else if (z === 2) where = 'on the <b>' + (v[0] !== 0 ? 'x' : v[1] !== 0 ? 'y' : 'z') + '-axis</b> (two coordinates are 0)';
      else where = 'at the <b>origin</b>';
      u.out.innerHTML = 'P = ' + tup(v, 0) + ' &nbsp; OP = ' + vs(v, 0) + '<br>P lies ' + where + '.';
    }
    S.rotControls(u, draw);
    var K = bar(u);
    ['x', 'y', 'z'].forEach(function (nm, i) { slider(K, nm, -5, 5, 1, v[i], function (q) { v[i] = q; draw(); }, function (q) { return fmt(q, 0); }); });
    draw();
  };

  /* 4b. All eight octants, each in its own colour ------------------------- */
  INIT.octants8 = function (el) {
    var u = shell(el), S = Space(u.body, { s: 34, h: 440, oy: 4, az: 235, el: 24, label: 'The eight octants of three-dimensional space' });
    var LIST = [['I', 1, 1, 1, '#dc2626'], ['II', -1, 1, 1, '#ea580c'], ['III', -1, -1, 1, '#ca8a04'], ['IV', 1, -1, 1, '#16a34a'],
      ['V', 1, 1, -1, '#0891b2'], ['VI', -1, 1, -1, '#2563eb'], ['VII', -1, -1, -1, '#7c3aed'], ['VIII', 1, -1, -1, '#db2777']];
    var pick = -1, timer = 0, chips = [], h = 3;
    function draw() {
      S.clear(); S.axes(4.2, 4);
      LIST.map(function (o, i) {
        var c = [o[1] * h / 2, o[2] * h / 2, o[3] * h / 2];
        return { o: o, i: i, c: c, z: S.p(c)[2] };
      }).sort(function (a, b) { return b.z - a.z; }).forEach(function (q) {
        var o = q.o, on = pick < 0 || pick === q.i, x = o[1] * h, y = o[2] * h, z = o[3] * h;
        var v = [[0, 0, 0], [x, 0, 0], [x, y, 0], [0, y, 0], [0, 0, z], [x, 0, z], [x, y, z], [0, y, z]];
        [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]].forEach(function (f) {
          S.poly(f.map(function (k) { return v[k]; }), o[4], on ? (pick < 0 ? 0.07 : 0.16) : 0.012, on ? o[4] : 'none');
        });
        if (on) S.text(q.c, o[0] + ' (' + [o[1], o[2], o[3]].map(function (k) { return k > 0 ? '+' : MN; }).join(',') + ')', o[4], 0, 5, 'middle', 14);
      });
      u.out.innerHTML = pick < 0 ? 'The three coordinate planes cut space into <b>8 octants</b>. I to IV are above the xy-plane (z positive), V to VIII are below it.'
        : 'Octant <b>' + LIST[pick][0] + '</b>: x is ' + (LIST[pick][1] > 0 ? 'positive' : 'negative') + ', y is ' + (LIST[pick][2] > 0 ? 'positive' : 'negative') + ', z is ' + (LIST[pick][3] > 0 ? 'positive' : 'negative') + '. Example point: ' + tup([2 * LIST[pick][1], 2 * LIST[pick][2], 2 * LIST[pick][3]], 0) + '.';
    }
    function choose(i) { pick = i; chips.forEach(function (b, k) { b.classList.toggle('on', k - 1 === i); }); draw(); }
    function stop() { if (timer) clearInterval(timer); timer = 0; }
    var K = bar(u);
    chips.push(button(K, 'All 8', function () { stop(); choose(-1); }, true));
    LIST.forEach(function (o, i) { var b = button(K, o[0], function () { stop(); choose(i); }); b.style.setProperty('--oc', o[4]); b.className += ' oct'; chips.push(b); });
    button(K, '▶ Animate', function () {
      stop(); var i = 0; choose(0);
      timer = setInterval(function () { if (!S.svg.isConnected) return stop(); i++; if (i > 7) { stop(); choose(-1); } else choose(i); }, 1400);
    });
    S.rotControls(u, draw);
    draw();
  };

  /* a slider that plays itself from one end to the other, to show how the result changes */
  function sweep(K, s, from, to, step) {
    var timer = 0, b = button(K, '▶ Animate', function () {
      if (timer) { clearInterval(timer); timer = 0; b.textContent = '▶ Animate'; return; }
      var v = from; s.set(v); s.inp.dispatchEvent(new Event('input')); b.textContent = '❚❚ Pause';
      timer = setInterval(function () {
        v += step;
        if (!s.inp.isConnected || v > to) { clearInterval(timer); timer = 0; b.textContent = '▶ Animate'; return; }
        s.set(v); s.inp.dispatchEvent(new Event('input'));
      }, 260);
    });
  }

  /* 5. Magnitude in space ------------------------------------------------- */
  INIT.magnitude3d = function (el) {
    var u = shell(el), S = Space(u.body, { s: 26, oy: 8, label: 'Magnitude of a vector in space by two right triangles' });
    var v = [2, 3, 6];
    function draw() {
      S.clear(); S.axes(7, 0);
      var q = [v[0], v[1], 0];
      S.poly([[0, 0, 0], q, v], C.c, 0.15);
      S.line([0, 0, 0], [v[0], 0, 0], '#cbd5e1', 1, '3 3'); S.line([v[0], 0, 0], q, '#cbd5e1', 1, '3 3'); S.line(q, v, C.z, 2, '5 3');
      S.line([0, 0, 0], q, C.c, 2.4, '5 3');
      S.arrow([0, 0, 0], v, C.a, 3); S.dot(v, C.a, 5.5);
      var oq = Math.hypot(v[0], v[1]), r = nrm(v);
      S.text(v, 'P', C.a, 10, -8, 'start'); S.text(q, 'Q', C.c, 10, 10, 'start');
      u.out.innerHTML = 'r = ' + vs(v, 0) + '<br>Step 1 (floor triangle): OQ = √(x² + y²) = √(' + fmt(v[0] * v[0], 0) + ' + ' + fmt(v[1] * v[1], 0) + ') = ' + fmt(oq) + '<br>' +
        'Step 2 (upright triangle): OP = √(OQ² + z²) = √(x² + y² + z²) = √' + fmt(dot(v, v), 0) + ' = <b>' + fmt(r) + '</b>' +
        (r > 0 ? '<br>Unit vector r̂ = r / |r| = ' + tup(v.map(function (x) { return x / r; }), 3) : '');
    }
    S.rotControls(u, draw);
    var K = bar(u);
    ['x', 'y', 'z'].forEach(function (nm, i) { slider(K, nm, -6, 6, 1, v[i], function (q) { v[i] = q; draw(); }, function (q) { return fmt(q, 0); }); });
    draw();
  };

  /* 6. Dot product and shadow --------------------------------------------- */
  INIT.dotshadow = function (el) {
    var u = shell(el), P = Plane(u.body, { x0: -2, x1: 8, y0: -2, y1: 8, w: 360, h: 360, label: 'Dot product, angle and projection of one vector on another' });
    var A = { pos: [5, 1], col: C.a, name: 'tip of a' }, B = { pos: [2, 5], col: C.b, name: 'tip of b' };
    function draw() {
      P.clear(); var a = A.pos, b = B.pos, la = Math.hypot(a[0], a[1]), lb = Math.hypot(b[0], b[1]), d = a[0] * b[0] + a[1] * b[1];
      if (la > 0) {
        var k = d / (la * la), f = [k * a[0], k * a[1]];
        P.line(-2 * a[0] / la, -2 * a[1] / la, 8 * a[0] / la, 8 * a[1] / la, C.soft, 1, '4 4');
        P.line(b[0], b[1], f[0], f[1], C.c, 1.6, '4 3'); P.arrow(0, 0, f[0], f[1], C.r, 5);
      }
      P.arrow(0, 0, a[0], a[1], C.a, 2.8); P.arrow(0, 0, b[0], b[1], C.b, 2.8);
      if (la > 0 && lb > 0) { var c = Math.max(-1, Math.min(1, d / (la * lb))); P.arc(0, 0, 0.9, Math.atan2(a[1], a[0]), Math.atan2(b[1], b[0]), C.ink); }
      P.text(a[0], a[1], 'a', C.a, 12, 4); P.text(b[0], b[1], 'b', C.b, -4, -12);
      var th = (la > 0 && lb > 0) ? Math.acos(Math.max(-1, Math.min(1, d / (la * lb)))) : 0;
      var kind = d > 0 ? 'positive → acute angle' : d < 0 ? 'negative → obtuse angle' : 'zero → <b>perpendicular</b>';
      u.out.innerHTML = 'a = ' + tup(a, 0) + ', b = ' + tup(b, 0) + '<br><b>a·b = a₁b₁ + a₂b₂ = ' + fmt(a[0] * b[0], 0) + ' + ' + fmt(a[1] * b[1], 0) + ' = ' + fmt(d, 0) + '</b> (' + kind + ')<br>' +
        '|a| = ' + fmt(la) + ', |b| = ' + fmt(lb) + ', angle θ = ' + (la > 0 && lb > 0 ? deg(th) : 'undefined') + '; check |a||b|cosθ = ' + fmt(la * lb * Math.cos(th)) + '<br>' +
        'Projection of b on a (green) = a·b / |a| = ' + (la > 0 ? fmt(d / la) : 'undefined');
    }
    A.onmove = B.onmove = draw; P.handle(A); var hb = P.handle(B); draw();
    var K = bar(u), timer = 0;
    var pb = button(K, '▶ Animate: turn b round a', function () {
      if (timer) { clearInterval(timer); timer = 0; return; }
      var r = Math.hypot(B.pos[0], B.pos[1]) || 5, t = Math.atan2(A.pos[1], A.pos[0]), n = 0;
      timer = setInterval(function () {
        if (!pb.isConnected || n > 36) { clearInterval(timer); timer = 0; return; }
        var q = t + n * 5 / DEG; B.pos = [Math.round(r * Math.cos(q) * 100) / 100, Math.round(r * Math.sin(q) * 100) / 100]; n++;
        if (hb) hb.place(); draw();
      }, 160);
    });
  };

  /* 7. Direction cosines ---------------------------------------------------- */
  INIT.dircos = function (el) {
    var u = shell(el), S = Space(u.body, { s: 26, oy: 8, label: 'Direction cosines of a vector' });
    var v = [2, 3, 6];
    function draw() {
      S.clear(); S.axes(7, 0); S.box(v);
      var r = nrm(v); S.arrow([0, 0, 0], v, C.a, 3); S.dot(v, C.a, 5.5); S.text(v, 'r', C.a, 10, -8, 'start');
      if (r < 1e-9) { u.out.textContent = 'Choose a non-zero vector.'; return; }
      var l = v[0] / r, m = v[1] / r, n = v[2] / r;
      u.out.innerHTML = '|r| = √' + fmt(dot(v, v), 0) + ' = ' + fmt(r) + '<br>' +
        '<b>l</b> = cosα = x/|r| = ' + fmt(l, 3) + ' (α = ' + deg(Math.acos(l)) + ') &nbsp; <b>m</b> = cosβ = ' + fmt(m, 3) + ' (β = ' + deg(Math.acos(m)) + ') &nbsp; <b>n</b> = cosγ = ' + fmt(n, 3) + ' (γ = ' + deg(Math.acos(n)) + ')<br>' +
        'l² + m² + n² = ' + fmt(l * l + m * m + n * n, 3) + ' = 1 always. The direction cosines (l, m, n) are the components of the unit vector r̂.';
    }
    S.rotControls(u, draw);
    var K = bar(u);
    ['x', 'y', 'z'].forEach(function (nm, i) { slider(K, nm, -6, 6, 1, v[i], function (q) { v[i] = q; draw(); }, function (q) { return fmt(q, 0); }); });
    draw();
  };

  /* 8. Work done ----------------------------------------------------------- */
  INIT.work = function (el) {
    var u = shell(el), P = Plane(u.body, { x0: 0, x1: 16, y0: -2, y1: 8, w: 480, h: 300, wide: true, nolabels: true, label: 'Work done by a force at an angle to the motion' });
    var Fm = 30, th = 30, d = 10;
    function draw() {
      P.clear(); var t = th / DEG, f = Fm / 10, fx = f * Math.cos(t), fy = f * Math.sin(t), x0 = 1.5, sx = d * 0.9;
      P.poly([[0, -2], [16, -2], [16, 0], [0, 0]], C.h, 0.12);
      P.arrow(x0, -0.6, x0 + sx, -0.6, C.c, 2.8); P.text(x0 + sx / 2, -0.6, 'displacement ' + fmt(d, 0) + ' m', C.c, 0, 18, 'middle', 12);
      P.poly([[x0 + sx - 1.4, 0], [x0 + sx + 0.6, 0], [x0 + sx + 0.6, 1.1], [x0 + sx - 1.4, 1.1]], C.a, 0.25, C.a);
      var bx = x0 + sx - 0.4, by = 0.55;
      P.arrow(bx, by, bx + fx, by + fy, C.b, 3.2); P.text(bx + fx / 2, by + fy / 2, 'F', C.b, -10, -8);
      P.arrow(bx, by, bx + fx, by, C.r, 2.2, '4 3'); P.line(bx + fx, by, bx + fx, by + fy, C.h, 1.2, '3 3');
      P.text(bx + fx / 2, by, 'F cosθ', C.r, 0, 16, 'middle', 11); P.arc(bx, by, 1.1, 0, t, C.ink);
      var w = Fm * d * Math.cos(t);
      u.out.innerHTML = 'F = ' + fmt(Fm, 0) + ' N, θ = ' + fmt(th, 0) + '°, distance = ' + fmt(d, 0) + ' m<br><b>W = F·S = |F||S|cosθ = ' + fmt(Fm, 0) + ' × ' + fmt(d, 0) + ' × ' + fmt(Math.cos(t), 3) + ' = ' + fmt(w) + ' J</b>' +
        '<br>Only the horizontal part F cosθ = ' + fmt(Fm * Math.cos(t)) + ' N (green) does work; the upward part does none.';
    }
    var K = bar(u);
    slider(K, 'force (N)', 5, 60, 5, Fm, function (v) { Fm = v; draw(); }, function (v) { return fmt(v, 0); });
    var sw = slider(K, 'angle θ', 0, 90, 5, th, function (v) { th = v; draw(); }, function (v) { return fmt(v, 0) + '°'; });
    sweep(K, sw, 0, 90, 5);
    slider(K, 'distance (m)', 1, 14, 1, d, function (v) { d = v; draw(); }, function (v) { return fmt(v, 0); });
    draw();
  };

  /* 9. Right-hand rule ------------------------------------------------------- */
  INIT.rhr = function (el) {
    var u = shell(el), S = Space(u.body, { s: 30, oy: 20, label: 'Cross product and the right-hand rule' });
    var th = 60, mb = 3, swap = false;
    function draw() {
      S.clear(); S.axes(5, 0);
      var t = th / DEG, a = [2, 0, 0], b = [mb * Math.cos(t), mb * Math.sin(t), 0], ab = a[0] * b[1];
      var first = swap ? b : a, second = swap ? a : b, res = swap ? -ab : ab;
      S.poly([[0, 0, 0], a, add(a, b), b], C.c, 0.22, C.c);
      S.arrow([0, 0, 0], a, C.a, 3); S.arrow([0, 0, 0], b, C.b, 3);
      S.text(a, 'a', C.a, 10, 14); S.text(b, 'b', C.b, 10, -8);
      if (Math.abs(res) > 0.02) { var tip = [0, 0, Math.max(-6, Math.min(6, res)) * 0.5]; S.arrow([0, 0, 0], tip, C.r, 3.6); S.text(tip, swap ? 'b×a' : 'a×b', C.r, 14, swap ? 14 : -6, 'start'); }
      u.out.innerHTML = '|a| = 2, |b| = ' + fmt(mb, 0) + ', θ = ' + fmt(th, 0) + '°<br><b>|a×b| = |a||b|sinθ = ' + fmt(2 * mb * Math.sin(t)) + '</b> = area of the shaded parallelogram<br>' +
        (swap ? 'b×a' : 'a×b') + ' points ' + (res > 0.001 ? '<b>up (+z)</b>' : res < -0.001 ? '<b>down (' + MN + 'z)</b>' : '<b>nowhere: the vectors are parallel, so the cross product is 0</b>') +
        '. Right-hand rule: curl the fingers of your right hand from ' + (swap ? 'b to a' : 'a to b') + '; the thumb gives the direction.';
    }
    S.rotControls(u, draw);
    var K = bar(u);
    var sr = slider(K, 'angle θ', 0, 180, 5, th, function (v) { th = v; draw(); }, function (v) { return fmt(v, 0) + '°'; });
    sweep(K, sr, 0, 180, 5);
    slider(K, '|b|', 1, 4, 1, mb, function (v) { mb = v; draw(); }, function (v) { return fmt(v, 0); });
    var bsw = button(K, 'swap order (b×a)', function () { swap = !swap; bsw.classList.toggle('on', swap); draw(); });
    draw();
  };

  /* 10. Cross product by determinant ----------------------------------------- */
  INIT.crossdet = function (el) {
    var u = shell(el), S = Space(u.body, { s: 24, oy: 8, label: 'Cross product of two chosen vectors' });
    var PRE = [[[2, 1, -1], [1, -3, 7]], [[3, -6, 2], [2, -3, 4]], [[4, -2, 3], [1, 1, -3]], [[1, 0, -2], [3, 2, 0]], [[1, 2, 0], [2, 4, 0]]], cur = 0;
    function draw() {
      S.clear(); var a = PRE[cur][0], b = PRE[cur][1], c = cross(a, b), mx = Math.max(nrm(a), nrm(b), nrm(c)), sc = mx > 7 ? 7 / mx : 1;
      S.s = 168 / Math.max(6, mx * sc); S.axes(Math.ceil(Math.max(6, mx * sc)), 0);
      S.poly([[0, 0, 0], a, add(a, b), b], C.c, 0.22, C.c); S.arrow([0, 0, 0], a, C.a, 3); S.arrow([0, 0, 0], b, C.b, 3);
      if (nrm(c) > 1e-9) { S.arrow([0, 0, 0], mul(sc, c), C.r, 3.6); S.text(mul(sc, c), 'a×b' + (sc < 1 ? ' (drawn smaller)' : ''), C.r, 8, -8, 'start', 12); }
      S.text(a, 'a', C.a, 10, 12); S.text(b, 'b', C.b, 10, -8);
      var A = a, B = b;
      u.out.innerHTML = 'a = ' + vs(a, 0) + ', b = ' + vs(b, 0) + '<br>' +
        '<b>a×b</b> = ' + IH + '(' + A[1] + '·' + B[2] + ' ' + MN + ' ' + A[2] + '·' + B[1] + ') ' + MN + ' ' + JH + '(' + A[0] + '·' + B[2] + ' ' + MN + ' ' + A[2] + '·' + B[0] + ') + ' + KH + '(' + A[0] + '·' + B[1] + ' ' + MN + ' ' + A[1] + '·' + B[0] + ') = <b>' + vs(c, 0) + '</b><br>' +
        'Checks: (a×b)·a = ' + fmt(dot(c, a), 0) + ' and (a×b)·b = ' + fmt(dot(c, b), 0) + ' (both 0, so a×b is perpendicular to both)<br>' +
        'Area of the parallelogram = |a×b| = ' + fmt(nrm(c)) + (nrm(c) < 1e-9 ? ' (zero: a and b are parallel)' : ' &nbsp; sinθ = ' + fmt(nrm(c) / (nrm(a) * nrm(b)), 3));
    }
    S.rotControls(u, draw);
    var K = bar(u);
    select(K, PRE.map(function (p, i) { return 'Example ' + (i + 1) + ': a = ' + tup(p[0], 0) + ', b = ' + tup(p[1], 0); }), function (i) { cur = i; draw(); });
    draw();
  };

  /* 11. Area of a triangle ---------------------------------------------------- */
  INIT.triarea = function (el) {
    var u = shell(el), P = Plane(u.body, { x0: -6, x1: 6, y0: -6, y1: 6, label: 'Area of a triangle from the cross product' });
    var A = { pos: [-3, -2], col: C.a, name: 'A' }, B = { pos: [4, -1], col: C.b, name: 'B' }, Cc = { pos: [1, 4], col: C.r, name: 'C' };
    function draw() {
      P.clear(); var a = A.pos, b = B.pos, c = Cc.pos, ab = [b[0] - a[0], b[1] - a[1]], ac = [c[0] - a[0], c[1] - a[1]], z = ab[0] * ac[1] - ab[1] * ac[0];
      P.poly([a, b, [b[0] + ac[0], b[1] + ac[1]], c], C.c, 0.10); P.poly([a, b, c], C.r, 0.28, C.r);
      P.arrow(a[0], a[1], b[0], b[1], C.a, 2.6); P.arrow(a[0], a[1], c[0], c[1], C.b, 2.6);
      P.text(a[0], a[1], 'A', C.a, -10, 16); P.text(b[0], b[1], 'B', C.b, 10, 16); P.text(c[0], c[1], 'C', C.r, 8, -10);
      u.out.innerHTML = 'AB = ' + tup(ab, 0) + ', AC = ' + tup(ac, 0) + '<br>AB × AC = (0, 0, ' + fmt(ab[0], 0) + '·' + fmt(ac[1], 0) + ' ' + MN + ' ' + fmt(ab[1], 0) + '·' + fmt(ac[0], 0) + ') = (0, 0, ' + fmt(z, 0) + ')<br>' +
        '<b>Area of triangle ABC = ½|AB × AC| = ½·' + fmt(Math.abs(z), 0) + ' = ' + fmt(Math.abs(z) / 2) + '</b> &nbsp; (parallelogram = ' + fmt(Math.abs(z), 0) + ')' +
        (z === 0 ? '<br>The three points lie on one line.' : (z > 0 ? '<br>A → B → C runs anticlockwise (cross product points up).' : '<br>A → B → C runs clockwise (cross product points down).'));
    }
    A.onmove = B.onmove = Cc.onmove = draw; P.handle(A); P.handle(B); P.handle(Cc); draw();
  };

  /* 12. Moment of a force ------------------------------------------------------ */
  INIT.moment = function (el) {
    var u = shell(el), P = Plane(u.body, { x0: -1, x1: 8, y0: -4, y1: 4, w: 432, h: 384, wide: true, nolabels: true, label: 'Moment of a force about a hinge' });
    var r = 3, th = 90, Fm = 4;
    function draw() {
      P.clear(); var t = th / DEG, fx = Fm * 0.5 * Math.cos(t), fy = Fm * 0.5 * Math.sin(t);
      P.poly([[0, -0.15], [6, -0.15], [6, 0.15], [0, 0.15]], C.c, 0.35, C.c); P.dot(0, 0, C.ink, 6); P.text(0, 0, 'hinge O', C.ink, 0, 22, 'middle', 12);
      P.arrow(0, 0, r, 0, C.a, 2.6); P.text(r / 2, 0, 'r', C.a, 0, -12);
      P.arrow(r, 0, r + fx, fy, C.b, 3.4); P.text(r + fx, fy, 'F', C.b, 12, -4);
      P.line(r + fx, fy, r + fx, 0, C.h, 1.2, '3 3'); P.line(r, 0, r + fx, 0, C.h, 1.2, '3 3'); P.arc(r, 0, 0.9, 0, t, C.ink);
      var Mz = r * Fm * Math.sin(t);
      u.out.innerHTML = 'r = ' + fmt(r, 1) + ' m, F = ' + fmt(Fm, 0) + ' N, θ = ' + fmt(th, 0) + '°<br><b>M = r × F, |M| = r F sinθ = ' + fmt(r, 1) + ' × ' + fmt(Fm, 0) + ' × ' + fmt(Math.sin(t), 3) + ' = ' + fmt(Math.abs(Mz)) + ' N·m</b><br>' +
        (Math.abs(Mz) < 0.01 ? 'The force pushes along the door, so there is no turning effect.' : (Mz > 0 ? 'Direction: +z (out of the page), the door turns anticlockwise.' : 'Direction: ' + MN + 'z (into the page), the door turns clockwise.')) + ' The turning effect is greatest at 90°.';
    }
    var K = bar(u);
    slider(K, 'distance r (m)', 0.5, 6, 0.5, r, function (v) { r = v; draw(); }, function (v) { return fmt(v, 1); });
    var sq = slider(K, 'angle θ', 0, 180, 5, th, function (v) { th = v; draw(); }, function (v) { return fmt(v, 0) + '°'; });
    sweep(K, sq, 0, 180, 5);
    slider(K, 'force (N)', 1, 10, 1, Fm, function (v) { Fm = v; draw(); }, function (v) { return fmt(v, 0); });
    draw();
  };

  /* 13. Triple product: parallelepiped ------------------------------------------- */
  INIT.triple3d = function (el) {
    var u = shell(el), S = Space(u.body, { s: 28, oy: 12, label: 'Parallelepiped and scalar triple product' });
    var PRE = [[[3, 0, 0], [0, 3, 0]], [[2, 1, 0], [-1, 2, 0]], [[3, 0, 0], [1, 2, 0]]], cur = 0, c = [0, 0, 3];
    function draw() {
      S.clear(); var a = PRE[cur][0], b = PRE[cur][1], d = dot(a, cross(b, c)), vtx = {};
      S.axes(5, 0);
      var o = [0, 0, 0], ab = add(a, b), ac = add(a, c), bc = add(b, c), abc = add(ab, c);
      var col = Math.abs(d) < 1e-9 ? C.b : C.a;
      [[o, a, ab, b], [c, ac, abc, bc], [o, a, ac, c], [b, ab, abc, bc], [o, b, bc, c], [a, ab, abc, ac]].forEach(function (f) { S.poly(f, col, 0.10); });
      [[o, a], [o, b], [o, c], [a, ab], [a, ac], [b, ab], [b, bc], [c, ac], [c, bc], [ab, abc], [ac, abc], [bc, abc]].forEach(function (e) { S.line(e[0], e[1], '#94a3b8', 1.2); });
      S.arrow(o, a, C.a, 3); S.arrow(o, b, C.b, 3); S.arrow(o, c, C.r, 3);
      S.text(a, 'a', C.a, 10, 12); S.text(b, 'b', C.b, 10, -6); S.text(c, 'c', C.r, 10, -6);
      u.out.innerHTML = 'a = ' + tup(a, 0) + ', b = ' + tup(b, 0) + ', c = ' + tup(c, 1) + '<br>' +
        '<b>[a b c] = a·(b×c) = ' + fmt(d) + '</b> (the 3×3 determinant)<br>' +
        'Volume of the parallelepiped = |[a b c]| = <b>' + fmt(Math.abs(d)) + '</b> &nbsp; Volume of the tetrahedron = ⅙|[a b c]| = <b>' + fmt(Math.abs(d) / 6) + '</b><br>' +
        (Math.abs(d) < 1e-9 ? '<b>The value is 0: the three vectors lie in one plane (coplanar) and the solid is flat.</b>' : 'The three vectors are not coplanar. ' + (d > 0 ? 'They form a right-handed set.' : 'They form a left-handed set (the sign is negative).'));
    }
    S.rotControls(u, draw);
    var K = bar(u);
    select(K, PRE.map(function (p, i) { return 'a = ' + tup(p[0], 0) + ', b = ' + tup(p[1], 0); }), function (i) { cur = i; draw(); });
    var K2 = bar(u);
    ['c₁', 'c₂', 'c₃'].forEach(function (nm, i) { slider(K2, nm, -3, 3, 0.5, c[i], function (q) { c[i] = q; draw(); }, function (q) { return fmt(q, 1); }); });
    draw();
  };

  /* 14. Plane and wind --------------------------------------------------------------- */
  INIT.windplane = function (el) {
    var u = shell(el), P = Plane(u.body, { x0: -2, x1: 8, y0: -3, y1: 5, w: 400, h: 320, nolabels: true, label: 'Velocity of an airplane in a wind as a vector sum' });
    var sp = 400, ha = 40, ws = 80, wa = 300;
    function draw() {
      P.clear(); var ta = ha / DEG, tw = wa / DEG, a = [sp / 100 * Math.cos(ta), sp / 100 * Math.sin(ta)], w = [ws / 100 * Math.cos(tw), ws / 100 * Math.sin(tw)], g = [a[0] + w[0], a[1] + w[1]];
      P.arrow(0, 0, a[0], a[1], C.a, 3); P.arrow(a[0], a[1], g[0], g[1], C.c, 3); P.arrow(0, 0, g[0], g[1], C.r, 3.6);
      P.text(a[0] / 2, a[1] / 2, 'air velocity', C.a, -8, -8, 'end', 11); P.text(a[0] + w[0] / 2, a[1] + w[1] / 2, 'wind', C.c, 12, -2, 'start', 11); P.text(g[0] / 2, g[1] / 2, 'ground', C.r, 22, 14, 'start', 11);
      var gs = Math.hypot(g[0], g[1]) * 100, ang = Math.atan2(g[1], g[0]) * DEG; if (ang < 0) ang += 360;
      u.out.innerHTML = 'Air velocity = ' + fmt(sp, 0) + ' km/h at ' + fmt(ha, 0) + '°, wind = ' + fmt(ws, 0) + ' km/h at ' + fmt(wa, 0) + '° (angles measured anticlockwise from the +x direction)<br>' +
        'Ground velocity = air + wind = (' + fmt(a[0] * 100, 1) + ' + ' + fmt(w[0] * 100, 1) + ', ' + fmt(a[1] * 100, 1) + ' + ' + fmt(w[1] * 100, 1) + ') = ' + tup([g[0] * 100, g[1] * 100], 1) + '<br>' +
        '<b>Ground speed = ' + fmt(gs, 1) + ' km/h at ' + fmt(ang, 1) + '°</b>';
    }
    var K = bar(u);
    slider(K, 'air speed', 200, 500, 50, sp, function (v) { sp = v; draw(); }, function (v) { return fmt(v, 0); });
    slider(K, 'heading', 0, 355, 5, ha, function (v) { ha = v; draw(); }, function (v) { return fmt(v, 0) + '°'; });
    var K2 = bar(u);
    slider(K2, 'wind speed', 0, 120, 10, ws, function (v) { ws = v; draw(); }, function (v) { return fmt(v, 0); });
    slider(K2, 'wind direction', 0, 355, 5, wa, function (v) { wa = v; draw(); }, function (v) { return fmt(v, 0) + '°'; });
    draw();
  };

  /* Teacher Notes pages are drawn after load, so this file boots through window.WHAViz like viz.js and viz-mat.js. */
  function boot() {
    var els = document.querySelectorAll('[data-viz]:not([data-vec])');
    Array.prototype.forEach.call(els, function (el) {
      var k = el.getAttribute('data-viz'); if (!INIT[k]) return; el.setAttribute('data-vec', '1');
      try { INIT[k](el); } catch (e) { if (window.console) console.error('viz ' + k, e); }
    });
  }
  var earlier = window.WHAViz;
  window.WHAViz = function () { if (earlier) earlier(); boot(); };
})();
