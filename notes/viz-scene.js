/* Teacher Notes: question diagrams in 2D and 3D, drawn from data. <div class="viz gscene" data-scene='{...}'>
   3D scenes can be dragged round; scenes with steps can be played one step at a time.
   Every label looks for a free place, so that no label sits on a line. CSP-safe, no libraries. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg', W = 440, Hh = 340, RAD = Math.PI / 180;
  var C = { a: '#4f46e5', b: '#db2777', r: '#059669', c: '#d97706', x: '#dc2626', h: '#94a3b8', ink: '#0f172a' };
  var REDUCED = false;
  try { REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  function E(n, a, p) { var e = document.createElementNS(NS, n), k; for (k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
  function H(t, cls, text) { var e = document.createElement(t); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function mul(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
  function len(a) { return Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]); }
  function unit(a) { var l = len(a) || 1; return mul(a, 1 / l); }
  function p3(q) { return [q[0], q[1], q[2] || 0]; }

  /* does the segment p-q cross the box b = [x0, y0, x1, y1]? */
  function hits(p, q, b) {
    var t0 = 0, t1 = 1, d = [q[0] - p[0], q[1] - p[1]], i, lo, hi, a, c;
    for (i = 0; i < 2; i++) {
      lo = b[i]; hi = b[i + 2];
      if (Math.abs(d[i]) < 1e-9) { if (p[i] < lo || p[i] > hi) return false; continue; }
      a = (lo - p[i]) / d[i]; c = (hi - p[i]) / d[i]; if (a > c) { var s = a; a = c; c = s; }
      t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) return false;
    }
    return true;
  }
  function over(a, b) { return a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]; }

  function build(host) {
    var S;
    try { S = JSON.parse(host.getAttribute('data-scene')); } catch (e) { if (window.console) console.error('scene', e); return; }
    var three = S.d === 3, yaw = S.yaw == null ? 30 : S.yaw, pitch = S.pitch == null ? 22 : S.pitch;
    var caps = S.steps || [], last = caps.length, step = last, grow = 1, timer = 0, playing = false;
    var pts = [];
    S.it.forEach(function (o) {
      ['a', 'b', 'o'].forEach(function (k) { if (o[k]) { o[k] = p3(o[k]); pts.push(o[k]); } });
      if (o.q) { o.q = o.q.map(p3); pts = pts.concat(o.q); }
    });
    var lo = [0, 1, 2].map(function (i) { return Math.min.apply(null, pts.map(function (p) { return p[i]; })); });
    var hi = [0, 1, 2].map(function (i) { return Math.max.apply(null, pts.map(function (p) { return p[i]; })); });
    var flags = { grid: true }, ext = Math.max(2, Math.max.apply(null, pts.map(function (p) { return Math.max(Math.abs(p[0]), Math.abs(p[1]), Math.abs(p[2])); })));
    /* each 3D axis reaches just past the data on its side, and the picture is framed to hold the axis tips too */
    var tips = [0, 1, 2].map(function (i) { return S.ax || Math.max(hi[i], ext * 0.4) * 1.15; });
    var frame = three ? pts.concat([[0, 0, 0], [tips[0], 0, 0], [0, tips[1], 0], [0, 0, tips[2]]]) : pts;
    var flo = [0, 1, 2].map(function (i) { return Math.min.apply(null, frame.map(function (p) { return p[i]; })); });
    var fhi = [0, 1, 2].map(function (i) { return Math.max.apply(null, frame.map(function (p) { return p[i]; })); });
    var mid = mul(add(flo, fhi), 0.5);
    var R = Math.max.apply(null, frame.map(function (p) { return len(sub(p, mid)); })) || 1;

    if (S.t) host.appendChild(H('div', 'viz-t', S.t));
    var svg = E('svg', { viewBox: '0 0 ' + W + ' ' + Hh, 'class': 'viz-svg viz-wide', role: 'img', 'aria-label': S.t || 'Diagram' }, null);
    host.appendChild(svg);
    var cap = H('p', 'gs-cap'), ctl = H('div', 'viz-ctl');
    if (last) host.appendChild(cap);
    host.appendChild(ctl);

    function raw(p) {
      if (!three) return [p[0] - mid[0], p[1] - mid[1], 0];
      var q = sub(p, mid), t = yaw * RAD, e = pitch * RAD, f = q[0] * Math.cos(t) + q[1] * Math.sin(t);
      return [-q[0] * Math.sin(t) + q[1] * Math.cos(t), q[2] * Math.cos(e) - f * Math.sin(e), f * Math.cos(e) + q[2] * Math.sin(e)];
    }
    var k, ox = W / 2, oy = Hh / 2;
    if (three) k = (Hh / 2 - 34) / R;
    else {
      var w2 = (hi[0] - lo[0]) || 1, h2 = (hi[1] - lo[1]) || 1;
      k = Math.min((W - 110) / w2, (Hh - 76) / h2);
    }
    function P(p) { var r = raw(p); return [ox + r[0] * k, oy - r[1] * k]; }

    /* squared paper with numbers, drawn wider than the picture so that zooming out still shows it */
    function grid2(g, boxes) {
      var nice = [0.5, 1, 2, 5, 10, 20, 50, 100], d = nice[0], i = 0;
      while (d * k < 26 && i < nice.length - 1) d = nice[++i];
      var x0 = mid[0] - (ox + W / 2) / k, x1 = mid[0] + (W * 1.5 - ox) / k, y0 = mid[1] - (Hh * 1.5 - oy) / k, y1 = mid[1] + (oy + Hh / 2) / k, v, p;
      function ln(a, b, zero) { var p1 = P(a), p2 = P(b); E('line', { x1: p1[0], y1: p1[1], x2: p2[0], y2: p2[1], stroke: zero ? '#64748b' : '#cbd5e1', 'stroke-width': zero ? 1.4 : 1 }, g); }
      function num(q, t, dx, dy) {
        if (q[0] < 12 || q[0] > W - 12 || q[1] < 10 || q[1] > Hh - 14) return;
        var e = E('text', { x: q[0] + dx, y: q[1] + dy, 'font-size': 11, fill: '#64748b', 'text-anchor': dx < 0 ? 'end' : 'middle' }, g); e.textContent = t;
        boxes.push([q[0] + dx - (dx < 0 ? 16 : 8), q[1] + dy - 10, q[0] + dx + (dx < 0 ? 0 : 8), q[1] + dy + 2]);
      }
      for (v = Math.ceil(x0 / d) * d; v <= x1; v += d) { ln([v, y0, 0], [v, y1, 0], Math.abs(v) < d / 2); if (Math.abs(v) > d / 2) { p = P([v, 0, 0]); num([p[0], Math.max(0, Math.min(Hh - 18, p[1]))], v, 0, 13); } }
      for (v = Math.ceil(y0 / d) * d; v <= y1; v += d) { ln([x0, v, 0], [x1, v, 0], Math.abs(v) < d / 2); if (Math.abs(v) > d / 2) { p = P([0, v, 0]); num([Math.max(20, Math.min(W - 14, p[0])), p[1]], v, -5, 4); } }
    }

    function draw() {
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      var segs = [], boxes = [], want = [], gG = E('g', {}, svg), gF = E('g', {}, svg), gL = E('g', {}, svg), gT = E('g', {}, svg);
      function line(p, q, c, w, dash, g, solid) {
        var at = { x1: p[0], y1: p[1], x2: q[0], y2: q[1], stroke: c, 'stroke-width': w, 'stroke-linecap': 'round' };
        if (dash) at['stroke-dasharray'] = '6 5';
        E('line', at, g || gL);
        if (solid !== false) segs.push([p, q]);
      }
      function head(p, q, c) {
        var a = Math.atan2(q[1] - p[1], q[0] - p[0]), L = 12;
        if (Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]) < 5) return;
        E('polygon', { fill: c, points: [q[0], q[1], q[0] - L * Math.cos(a - 0.38), q[1] - L * Math.sin(a - 0.38), q[0] - L * Math.cos(a + 0.38), q[1] - L * Math.sin(a + 0.38)].join(' ') }, gL);
      }
      function label(anchor, dir, text, c) { if (text) want.push({ p: anchor, d: dir, s: String(text), c: c }); }
      if (three) window.WHACam.planes(gG, P, ext, flags);
      else grid2(gG, boxes);
      var axis = S.ax || (three ? ext * 1.12 : 0);
      if (axis) {
        var o = [0, 0, 0];
        ['x', 'y', 'z'].forEach(function (n, i) {
          if (i === 2 && !three) return;
          var e = [0, 0, 0];
          /* in 2D the arrow stops inside the picture, so that its name is always seen */
          e[i] = three ? tips[i] : Math.max(0.5, i ? mid[1] + (oy - 16) / k : mid[0] + (W - 20 - ox) / k);
          var p = P(o), q = P(e); line(p, q, C.h, 1.4); head(p, q, C.h); label(q, [q[0] - p[0], q[1] - p[1]], n, '#64748b');
        });
      }
      S.it.forEach(function (o) {
        var s = o.s || 0; if (s > step) return;
        var g = (s === step && last) ? grow : 1, c = C[o.c] || C.a, p, q;
        if (o.k === 'p') {
          E('polygon', { points: o.q.map(function (v) { return P(v).join(','); }).join(' '), fill: c, 'fill-opacity': (o.f || 0.14) * g, stroke: c, 'stroke-opacity': 0.5 * g, 'stroke-width': 1 }, gF);
          if (o.l) { var m = o.q.reduce(add, [0, 0, 0]); label(P(mul(m, 1 / o.q.length)), null, o.l, c); }
        } else if (o.k === 'v' || o.k === 's') {
          var end = g < 1 ? add(o.a, mul(sub(o.b, o.a), g)) : o.b; p = P(o.a); q = P(end);
          line(p, q, o.k === 's' && !o.c ? '#64748b' : c, o.k === 'v' ? 3.2 : 1.9, o.dash);
          if (o.k === 'v') head(p, q, c);
          if (g === 1) {
            var at = o.at == null ? 0.5 : o.at;
            label([p[0] + (q[0] - p[0]) * at, p[1] + (q[1] - p[1]) * at], [-(q[1] - p[1]), q[0] - p[0]], o.l, o.k === 's' && !o.c ? '#475569' : c);
          }
        } else if (o.k === 'mv') {                       // a body that travels from a to b while its step is shown
          p = P(add(o.a, mul(sub(o.b, o.a), g)));
          E('rect', { x: p[0] - 7, y: p[1] - 7, width: 14, height: 14, rx: 3, fill: '#f59e0b', stroke: '#92400e', 'stroke-width': 1.5 }, gL);
          boxes.push([p[0] - 8, p[1] - 8, p[0] + 8, p[1] + 8]);
          if (g === 1) label(p, [0, -1], o.l, '#92400e');
        } else if (o.k === 'pt') {
          p = P(o.a); E('circle', { cx: p[0], cy: p[1], r: 4.5, fill: C[o.c] || C.ink }, gL);
          boxes.push([p[0] - 5, p[1] - 5, p[0] + 5, p[1] + 5]);
          var out = sub(P(o.a), P(mid)); label(p, [out[0], out[1]], o.l, C[o.c] || C.ink);
        } else if (o.k === 'ang' || o.k === 'ra') {
          var u = unit(sub(o.a, o.o)), v = unit(sub(o.b, o.o)), rr = (o.r || (o.k === 'ra' ? 22 : 30)) / k;
          if (o.k === 'ra') {
            var s1 = add(o.o, mul(u, rr * 0.7)), s2 = add(o.o, mul(v, rr * 0.7)), cn = add(s1, mul(v, rr * 0.7));
            line(P(s1), P(cn), c, 1.8); line(P(cn), P(s2), c, 1.8);
          } else {
            var th = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1] + u[2] * v[2])));
            var n = unit(sub(v, mul(u, Math.cos(th)))), arc = [], i, N = 24, t;
            for (i = 0; i <= N; i++) { t = th * g * i / N; arc.push(P(add(o.o, add(mul(u, rr * Math.cos(t)), mul(n, rr * Math.sin(t)))))); }
            for (i = 0; i < N; i++) line(arc[i], arc[i + 1], c, 2.4);
            if (o.head) head(arc[N - 2], arc[N], c);
            var am = add(o.o, add(mul(u, rr * Math.cos(th / 2)), mul(n, rr * Math.sin(th / 2)))), ap = P(am), op = P(o.o);
            if (g === 1) label(ap, [ap[0] - op[0], ap[1] - op[1]], o.l, c);
          }
        }
      });
      want.forEach(function (L) {
        var t = E('text', { 'font-size': 15, 'font-weight': 700, fill: L.c || C.ink, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, gT);
        t.textContent = L.s;
        var w = 0; try { w = t.getComputedTextLength(); } catch (e) {}
        w = (w || L.s.length * 8) + 4;
        var h = 17, best = null, dist, j, a0 = L.d ? Math.atan2(L.d[1], L.d[0]) : -Math.PI / 2;
        for (dist = L.d ? 6 : 0; dist <= 64 && !(best && best.n === 0); dist += 6) {
          for (j = 0; j < 24; j++) {
            var a = a0 + (j % 2 ? -1 : 1) * Math.ceil(j / 2) * Math.PI / 12;
            var cx = L.p[0] + Math.cos(a) * (dist + Math.abs(Math.cos(a)) * w / 2), cy = L.p[1] + Math.sin(a) * (dist + Math.abs(Math.sin(a)) * h / 2);
            var b = [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], n = 0;
            if (b[0] < 2 || b[1] < 2 || b[2] > W - 2 || b[3] > Hh - 2) n += 20;
            segs.forEach(function (s) { if (hits(s[0], s[1], b)) n += 1; });
            boxes.forEach(function (x) { if (over(x, b)) n += 5; });
            if (!best || n < best.n) best = { n: n, x: cx, y: cy, b: b };
            if (n === 0) break;
          }
        }
        t.setAttribute('x', best.x); t.setAttribute('y', best.y); boxes.push(best.b);
        if (best.n) t.setAttribute('data-clash', best.n);
      });
    }

    function say() { if (last) cap.textContent = step ? 'Step ' + step + ' of ' + last + ': ' + caps[step - 1] : 'Press Next to build the picture.'; }
    function stop() { playing = false; if (timer) { cancelAnimationFrame(timer); timer = 0; } }
    function go(n, then) {
      if (timer) { cancelAnimationFrame(timer); timer = 0; }
      step = Math.max(0, Math.min(last, n)); say();
      if (REDUCED || !step) { grow = 1; draw(); if (then) setTimeout(then, 600); return; }
      var t0 = null;
      (function f(t) {
        if (!svg.isConnected) return;
        if (t === undefined) { timer = requestAnimationFrame(f); return; }
        if (t0 === null) t0 = t;
        grow = Math.min(1, (t - t0) / 800); draw();
        if (grow < 1) timer = requestAnimationFrame(f); else { timer = 0; if (then) timer = setTimeout(then, 900); }
      })();
    }
    function btn(text, fn) { var b = H('button', 'viz-btn', text); b.type = 'button'; b.addEventListener('click', fn); ctl.appendChild(b); return b; }
    if (last) {
      btn('▶ Animate', function () {
        playing = true; var n = 0;
        (function next() { if (!playing) return; n++; go(n, n < last ? next : null); })();
      });
      btn('◀ Back', function () { stop(); go(step - 1); });
      btn('Next ▶', function () { stop(); go(step + 1); });
    }
    var pals = [null, ['#0369a1', '#b91c1c', '#4d7c0f', '#7c3aed'], ['#0f766e', '#c2410c', '#1d4ed8', '#a21caf']], pal = 0, first = [C.a, C.b, C.r, C.c];
    btn('🎨 Colours', function () { pal = (pal + 1) % pals.length; draw(); });
    var paint = draw;
    draw = function () { var use = pals[pal] || first; C.a = use[0]; C.b = use[1]; C.r = use[2]; C.c = use[3]; paint(); C.a = first[0]; C.b = first[1]; C.r = first[2]; C.c = first[3]; };
    say(); draw();
    if (three) window.WHACam.attach(svg, { home: [yaw, pitch], flags: flags, get: function () { return [yaw, pitch]; }, set: function (y, p) { yaw = y; pitch = p; }, redraw: function () { draw(); } });
  }

  function boot() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-scene]:not([data-sc])'), function (el) {
      if (el.closest('.qfig[hidden]')) return;
      el.setAttribute('data-sc', '1');
      try { build(el); } catch (e) { if (window.console) console.error('scene', e); }
    });
  }
  window.WHAScene = build;                                     // the PDF draws closed graphs on its own copy of the page
  var earlier = window.WHAViz;
  window.WHAViz = function () { if (earlier) earlier(); boot(); };
})();
