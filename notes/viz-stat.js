/* Teacher Notes: statistics diagrams. <div class="viz stat" data-stat='{"kind":"pie"|"line"|"bar"|"pie3d"|"turn"|"compare", ...}'>
   Pie charts are built the classroom way (compass, red line, protractor); line graphs point by point. CSP-safe, no libraries. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg', RAD = Math.PI / 180;
  var PALS = [['#e11d75', '#f97316', '#eab308', '#16a34a', '#0891b2', '#7c3aed'],
    ['#2563eb', '#dc2626', '#059669', '#d97706', '#9333ea', '#0f766e'],
    ['#db2777', '#4f46e5', '#65a30d', '#ea580c', '#0284c7', '#a16207']];
  var REDUCED = false;
  try { REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  function E(n, a, p) { var e = document.createElementNS(NS, n), k; for (k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
  function H(t, cls, text, p) { var e = document.createElement(t); if (cls) e.className = cls; if (text != null) e.textContent = text; if (p) p.appendChild(e); return e; }
  /* on a phone the picture is drawn about half size, so the writing in it is made bigger */
  function big() { return window.innerWidth < 600 ? 1.3 : 1; }
  function T(p, x, y, s, size, fill, anchor, bold) { var t = E('text', { x: x, y: y, 'font-size': (size || 13) * big(), fill: fill || '#0f172a', 'text-anchor': anchor || 'middle', 'font-weight': bold === false ? 500 : 700 }, p); t.textContent = s; return t; }
  function L(p, x1, y1, x2, y2, c, w, dash) { var a = { x1: x1, y1: y1, x2: x2, y2: y2, stroke: c, 'stroke-width': w || 2, 'stroke-linecap': 'round' }; if (dash) a['stroke-dasharray'] = dash; return E('line', a, p); }
  function one(v) { return Math.round(v * 10) / 10; }
  function num(v) { return v >= 10000 ? v.toLocaleString('en-US') : String(v); }

  /* the shared frame: title, picture, caption, Animate / Back / Next / Colours */
  function player(host, S, vb, count, draw, caption) {
    var pal = 0, step = count, grow = 1, timer = 0, playing = false;
    if (S.t) H('div', 'viz-t', S.t, host);
    var svg = E('svg', { viewBox: vb, 'class': 'viz-svg viz-wide', role: 'img', 'aria-label': S.t || 'Diagram' }, host);
    var cap = count ? H('p', 'gs-cap', null, host) : null, ctl = H('div', 'viz-ctl', null, host);
    function paint() { while (svg.firstChild) svg.removeChild(svg.firstChild); draw(svg, step, grow, PALS[pal]); }
    function say() { if (cap) cap.textContent = step ? 'Step ' + step + ' of ' + count + ': ' + caption(step) : 'Press Next to build the picture.'; }
    function stop() { playing = false; if (timer) { cancelAnimationFrame(timer); clearTimeout(timer); timer = 0; } }
    function go(n, then) {
      if (timer) { cancelAnimationFrame(timer); clearTimeout(timer); timer = 0; }
      step = Math.max(0, Math.min(count, n)); say();
      if (REDUCED || !step) { grow = 1; paint(); if (then) timer = setTimeout(then, 900); return; }
      var t0 = null;
      (function f(t) {
        if (!svg.isConnected) return;
        if (t === undefined) { timer = requestAnimationFrame(f); return; }
        if (t0 === null) t0 = t;
        grow = Math.min(1, (t - t0) / 1100); paint();
        if (grow < 1) timer = requestAnimationFrame(f); else { timer = 0; if (then) timer = setTimeout(then, 1100); }
      })();
    }
    function btn(text, fn) { var b = H('button', 'viz-btn', text, ctl); b.type = 'button'; b.addEventListener('click', fn); return b; }
    if (count) {
      btn('▶ Animate', function () { stop(); playing = true; var n = 0; (function next() { if (!playing) return; n++; go(n, n < count ? next : null); })(); });
      btn('◀ Back', function () { stop(); go(step - 1); });
      btn('Next ▶', function () { stop(); go(step + 1); });
    }
    btn('🎨 Colours', function () { pal = (pal + 1) % PALS.length; paint(); });
    say(); paint();
    return { svg: svg, ctl: ctl, paint: paint, button: btn };
  }

  /* ---------- pie chart: circle, centre, red line, then measure and colour each sector ---------- */
  var CX = 260, CY = 185, R = 112;
  function at(a, r) { return [CX + (r || R) * Math.cos(a * RAD), CY - (r || R) * Math.sin(a * RAD)]; }   // anticlockwise from the right
  function wedge(p, from, sweep, fill, op) {
    if (sweep <= 0) return;
    if (sweep >= 359.99) { E('circle', { cx: CX, cy: CY, r: R, fill: fill, 'fill-opacity': op || 0.8 }, p); return; }
    var a = at(from), b = at(from + sweep);
    E('path', { d: 'M' + CX + ',' + CY + 'L' + a + 'A' + R + ',' + R + ' 0 ' + (sweep > 180 ? 1 : 0) + ' 0 ' + b + 'Z', fill: fill, 'fill-opacity': op || 0.8, stroke: '#1e293b', 'stroke-width': 1.5 }, p);
  }
  function protractor(p, base) {
    var g = E('g', { transform: 'rotate(' + (-base) + ' ' + CX + ' ' + CY + ')' }, p), r = 140, a, q, o;
    E('path', { d: 'M' + (CX - r) + ',' + CY + 'A' + r + ',' + r + ' 0 0 1 ' + (CX + r) + ',' + CY + 'Z', fill: '#7dd3fc', 'fill-opacity': 0.22, stroke: '#0369a1' }, g);
    for (a = 0; a <= 180; a += 10) { q = at(a, r - 9); o = at(a, r); L(g, q[0], q[1], o[0], o[1], '#0369a1', 1); if (a % 30 === 0) { q = at(a, r - 19); T(g, q[0], q[1] + 3, a, 9, '#075985'); } }
    L(g, CX, CY - 9, CX, CY + 9, '#0f172a', 1.5);
  }
  function labelSectors(g, items, ang, start, upto, cols) {
    var boxes = [];
    items.slice(0, upto).forEach(function (it, i) {
      var mid = start[i] + ang[i] / 2, right = Math.cos(mid * RAD) >= 0, p = at(mid), q = at(mid, R + 20), y = q[1];
      boxes.forEach(function (b) { if (b.r === right && Math.abs(b.y - y) < 34) y = b.y + (Math.sin(mid * RAD) > 0 ? -34 : 34); });
      boxes.push({ r: right, y: y });
      var x = right ? CX + R + 30 : CX - R - 30;
      E('polyline', { points: p.join(',') + ' ' + q[0] + ',' + y + ' ' + (right ? x - 4 : x + 4) + ',' + y, fill: 'none', stroke: cols[i % 6], 'stroke-width': 1.5 }, g);
      T(g, x, y - 2 - (big() - 1) * 8, it[0], 13, '#0f172a', right ? 'start' : 'end');
      T(g, x, y + 14, one(ang[i]) + '°', 13, '#334155', right ? 'start' : 'end');
    });
  }
  function angles(items) {
    var tot = items.reduce(function (s, a) { return s + a[1]; }, 0), ang = items.map(function (a) { return a[1] / tot * 360; });
    return { tot: tot, ang: ang, start: ang.map(function (x, i) { return ang.slice(0, i).reduce(function (s, y) { return s + y; }, 0); }) };
  }
  function pie(host, S) {
    var A = angles(S.items), m = S.items.length - 1, steps = [['circle'], ['centre'], ['ref']], i;
    for (i = 0; i < m; i++) steps.push(['measure', i], ['fill', i]);
    steps.push(['fill', m]);
    player(host, S, '0 0 520 370', steps.length, function (svg, step, grow, cols) {
      var g = E('g', {}, svg), top = E('g', {}, svg), now = steps[step - 1] || [], done = steps.slice(0, Math.max(0, step - 1)).filter(function (x) { return x[0] === 'fill'; }).length;
      if (!step) return;
      for (var j = 0; j < done; j++) wedge(g, A.start[j], A.ang[j], cols[j % 6]);
      var C = 2 * Math.PI * R, part = now[0] === 'circle' ? grow : 1;
      E('circle', { cx: CX, cy: CY, r: R, fill: 'none', stroke: '#1e293b', 'stroke-width': 2, 'stroke-dasharray': C * part + ' ' + C, transform: 'matrix(1 0 0 -1 0 ' + 2 * CY + ')' }, g);
      if (now[0] === 'circle') { var e = at(360 * grow); L(top, CX, CY, e[0], e[1], '#64748b', 2, '5 4'); E('circle', { cx: e[0], cy: e[1], r: 5, fill: '#0f172a' }, top); }
      if (step >= 3) { var r0 = at(0, now[0] === 'ref' ? R * grow : R); L(g, CX, CY, r0[0], r0[1], '#dc2626', 2.5); }
      if (now[0] === 'measure') {
        var k = now[1], s = A.start[k], sweep = A.ang[k] * grow, a = at(s), b = at(s + sweep);
        protractor(top, s); L(top, CX, CY, a[0], a[1], '#dc2626', 3); L(top, CX, CY, b[0], b[1], '#1d4ed8', 3); E('circle', { cx: b[0], cy: b[1], r: 4, fill: '#1d4ed8' }, top);
        var t = at(s + sweep / 2, R * 0.55); T(top, t[0], t[1], one(sweep) + '°', 18, '#1d4ed8');
      }
      if (now[0] === 'fill') wedge(g, A.start[now[1]], A.ang[now[1]] * grow, cols[now[1] % 6]);
      if (step >= 2) E('circle', { cx: CX, cy: CY, r: 4, fill: '#0f172a' }, top);
      if (step >= 2 && now[0] !== 'measure') T(top, CX - 11, CY + 16, 'O', 13);
      if (now[0] !== 'measure') labelSectors(top, S.items, A.ang, A.start, done + (now[0] === 'fill' && grow === 1 ? 1 : 0), cols);
    }, function (step) {
      var s = steps[step - 1], i = s[1], name = i == null ? '' : S.items[i][0], a = i == null ? 0 : one(A.ang[i]);
      if (s[0] === 'circle') return 'Open the compass and draw a circle.';
      if (s[0] === 'centre') return 'Mark the centre O.';
      if (s[0] === 'ref') return 'Draw the red starting line from O to the circle.';
      if (s[0] === 'measure') return name + ' = ' + a + '°. Put the protractor centre on O and its baseline on the last line. Count from 0' + (A.ang[i] > 180 ? ' up to 180°, mark it, then turn the protractor for the remaining ' + one(A.ang[i] - 180) + '°.' : ' and mark ' + a + '°.');
      return i === m ? 'The part left over is ' + name + ' (' + a + '°). Check: all angles add to 360°.' : 'Join O to the mark and colour ' + name + '. This new line is the next starting line.';
    });
  }

  /* ---------- the same pie as a turning 3D disc ---------- */
  function pie3d(host, S) {
    var A = angles(S.items), spin = 0, tilt = 55, thick = 26, run = 0;
    var P = player(host, S, '0 0 520 340', 0, function (svg, step, grow, cols) {
      var k = Math.cos(tilt * RAD), d = thick * Math.sin(tilt * RAD), cy = 165, r = 130;
      function pt(a, dy) { return [260 + r * Math.cos(a * RAD), cy - r * k * Math.sin(a * RAD) + (dy || 0)]; }
      S.items.forEach(function (it, i) {                                   /* front wall: only the part facing us */
        var from = A.start[i] + spin, to = from + A.ang[i], a, pts = [], low = [];
        for (a = from; a < to + 0.1; a += 2) { var x = Math.min(a, to); if (Math.sin(x * RAD) < 0) { pts.push(pt(x)); low.unshift(pt(x, d)); } else if (pts.length) flush(); }
        flush();
        function flush() { if (pts.length > 1) { var g = E('g', {}, svg); E('polygon', { points: pts.concat(low).join(' '), fill: cols[i % 6] }, g); E('polygon', { points: pts.concat(low).join(' '), fill: '#000', 'fill-opacity': 0.35 }, g); } pts = []; low = []; }
      });
      S.items.forEach(function (it, i) {
        var from = A.start[i] + spin, pts = [[260, cy]], a;
        for (a = 0; a < A.ang[i]; a += 2) pts.push(pt(from + a));
        pts.push(pt(from + A.ang[i]));
        E('polygon', { points: pts.join(' '), fill: cols[i % 6], stroke: '#fff', 'stroke-width': 1.5 }, svg);
      });
      S.items.forEach(function (it, i) {
        var mid = A.start[i] + spin + A.ang[i] / 2, q = [260 + (r + 34) * Math.cos(mid * RAD), cy - (r + 34) * k * Math.sin(mid * RAD) + (Math.sin(mid * RAD) < 0 ? d : 0)];
        T(svg, q[0], q[1] + 4, it[0], 13, '#0f172a', Math.cos(mid * RAD) > 0.25 ? 'start' : Math.cos(mid * RAD) < -0.25 ? 'end' : 'middle');
      });
    });
    var drag = null;
    P.svg.style.touchAction = 'pan-y'; P.svg.style.cursor = 'grab'; P.svg.setAttribute('data-cam', '1');
    P.svg.addEventListener('pointerdown', function (e) { drag = [e.clientX, e.clientY]; try { P.svg.setPointerCapture(e.pointerId); } catch (x) {} });
    P.svg.addEventListener('pointermove', function (e) { if (!drag) return; spin -= (e.clientX - drag[0]) * 0.6; tilt = Math.max(0, Math.min(72, tilt - (e.clientY - drag[1]) * 0.4)); drag = [e.clientX, e.clientY]; P.paint(); });
    ['pointerup', 'pointercancel'].forEach(function (n) { P.svg.addEventListener(n, function () { drag = null; }); });
    var b = P.button('▶ Turn', function () {
      if (run) { cancelAnimationFrame(run); run = 0; b.textContent = '▶ Turn'; return; }
      b.textContent = '⏸ Stop';
      (function f() { if (!P.svg.isConnected) { run = 0; return; } spin += 0.6; P.paint(); run = requestAnimationFrame(f); })();
    });
    H('p', 'cam-hint', 'Drag to turn and tilt the disc.', host);
  }

  /* ---------- line graph ---------- */
  function line(host, S) {
    var X = S.x, Y = S.y, lo = S.r[0], hi = S.r[1], dy = S.r[2], est = S.est || [], n = X.length;
    function px(i) { return 92 + i * (470 / (n - 1)); }
    function py(v) { return 300 - (v - lo) / (hi - lo) * 250; }
    player(host, S, '0 0 590 350', n + 1 + (est.length ? 1 : 0), function (svg, step, grow) {
      var v, i;
      for (v = lo; v <= hi + 1e-9; v += dy) { L(svg, 70, py(v), 575, py(v), '#cbd5e1', 1); T(svg, 63, py(v) + 4, num(one(v)), 11, '#475569', 'end', false); }
      for (i = 0; i < n; i++) { L(svg, px(i), 40, px(i), 300, '#e2e8f0', 1); T(svg, px(i), 318, X[i], 11, '#475569', 'middle', false); }
      if (!step) return;
      L(svg, 70, 40, 70, 308, '#0f172a', 2); L(svg, 70, 308, 575, 308, '#0f172a', 2);
      if (S.broken) E('polyline', { points: '70,308 70,306 64,304 76,300 70,298', fill: 'none', stroke: '#dc2626', 'stroke-width': 2 }, svg);
      T(svg, 12, 24, S.yl, 12, '#0f172a', 'start'); T(svg, 322, 343, S.xl, 12);
      for (i = 0; i < Math.min(step - 1, n); i++) {
        var q = i === step - 2 ? grow : 1, x = px(i), y = py(Y[i]);
        if (i === step - 2 && step <= n) { L(svg, x, 308, x, 308 + (y - 308) * Math.min(1, q * 2), '#6366f1', 1.5, '5 4'); L(svg, 70, y, 70 + (x - 70) * Math.max(0, q * 2 - 1), y, '#6366f1', 1.5, '5 4'); }
        if (i) { var c = Y[i] > Y[i - 1] ? '#16a34a' : Y[i] < Y[i - 1] ? '#dc2626' : '#475569'; L(svg, px(i - 1), py(Y[i - 1]), px(i - 1) + (x - px(i - 1)) * q, py(Y[i - 1]) + (y - py(Y[i - 1])) * q, c, 3); }
        if (q === 1 || !i) {
          E('circle', { cx: x, cy: y, r: 5, fill: '#1d4ed8' }, svg);
          var above = !(Y[i - 1] > Y[i] && (Y[i + 1] === undefined || Y[i + 1] > Y[i]));
          T(svg, x + (i === n - 1 ? -6 : 0), y + (above ? -10 : 19), num(Y[i]), 11);
        }
      }
      if (est.length && step === n + 2) est.forEach(function (e) {
        var x = px(e[0]), y = py(e[1]), g = grow;
        L(svg, x, 308, x, 308 + (y - 308) * Math.min(1, g * 2), '#d97706', 2.5, '6 4'); L(svg, x, y, x - (x - 70) * Math.max(0, g * 2 - 1), y, '#d97706', 2.5, '6 4');
        if (g === 1) { E('circle', { cx: x, cy: y, r: 5, fill: '#d97706' }, svg); T(svg, x + 4, y + 20, e[2], 12, '#b45309', 'start'); }
      });
    }, function (step) {
      if (step === 1) return 'Draw both axes with equal spacing and write their names.' + (S.broken ? ' The red zig-zag shows that the scale does not start at 0.' : '');
      if (step === n + 2) return 'Go up from the time to the line, then across to read the value.';
      var i = step - 2;
      return 'Plot (' + X[i] + ', ' + num(Y[i]) + ')' + (i ? ' and join it: ' + (Y[i] > Y[i - 1] ? 'increase.' : Y[i] < Y[i - 1] ? 'decrease.' : 'no change.') : '.');
    });
  }

  /* ---------- bar graph ---------- */
  function bar(host, S) {
    var items = S.items, n = items.length, hi = S.r[0], dy = S.r[1];
    function py(v) { return 290 - v / hi * 240; }
    player(host, S, '0 0 560 340', n, function (svg, step, grow, cols) {
      for (var v = 0; v <= hi; v += dy) { L(svg, 55, py(v), 545, py(v), '#cbd5e1', 1); T(svg, 48, py(v) + 4, v, 11, '#475569', 'end', false); }
      L(svg, 55, 40, 55, 290, '#0f172a'); L(svg, 55, 290, 545, 290, '#0f172a'); T(svg, 10, 24, S.yl, 12, '#0f172a', 'start'); T(svg, 300, 332, S.xl, 12);
      var w = 480 / n;
      items.forEach(function (it, i) {
        var x = 62 + i * w;
        T(svg, x + w * 0.4, 308, it[0], 12);
        if (i >= step) return;
        var h = (290 - py(it[1])) * (i === step - 1 ? grow : 1);
        E('rect', { x: x + w * 0.12, y: 290 - h, width: w * 0.56, height: h, rx: 3, fill: cols[i % 6] }, svg);
        if (i < step - 1 || grow === 1) T(svg, x + w * 0.4, 282 - h, it[1], 13);
      });
    }, function (step) { return items[step - 1][0] + ': ' + items[step - 1][1] + ' cars.'; });
  }

  /* ---------- value out of total as a turn about the centre ---------- */
  function turn(host, S) {
    var part = 25;
    var P = player(host, S, '0 0 520 370', 0, function (svg, step, grow, cols) {
      var a = part * 3.6;
      E('circle', { cx: CX, cy: CY, r: R, fill: '#f1f5f9', stroke: '#1e293b', 'stroke-width': 2 }, svg);
      wedge(svg, 0, a, cols[0]);
      var e = at(a); L(svg, CX, CY, CX + R, CY, '#dc2626', 2.5); L(svg, CX, CY, e[0], e[1], '#1d4ed8', 3); E('circle', { cx: CX, cy: CY, r: 4, fill: '#0f172a' }, svg);
      T(svg, CX, 40, part + ' out of 100', 18); T(svg, CX, 340, part + '/100 × 360° = ' + one(a) + '°', 18, '#1d4ed8');
    });
    var row = H('label', 'viz-range', null, null); H('span', '', 'Part of 100', row);
    var input = H('input', '', null, row); input.type = 'range'; input.min = 0; input.max = 100; input.value = part;
    input.addEventListener('input', function () { part = +input.value; P.paint(); });
    host.insertBefore(row, P.ctl);
    [['Half', 50], ['Quarter', 25], ['One fifth', 20], ['Whole', 100]].forEach(function (x) { P.button(x[0], function () { part = x[1]; input.value = part; P.paint(); }); });
  }

  /* ---------- one set of numbers drawn four ways ---------- */
  function compare(host, S) {
    var items = S.items, mode = 'Pictogram';
    var P = player(host, S, '0 0 520 370', 0, function (svg, step, grow, cols) {
      var max = Math.max.apply(null, items.map(function (x) { return x[1]; }));
      if (mode === 'Pictogram') {
        items.forEach(function (it, i) {
          var y = 45 + i * 56, full = Math.floor(it[1] / 25), j;
          T(svg, 130, y + 6, it[0], 14, '#0f172a', 'end');
          for (j = 0; j < full; j++) E('circle', { cx: 165 + j * 40, cy: y, r: 15, fill: cols[i % 6] }, svg);
          T(svg, 175 + full * 40, y + 5, it[1], 13, '#334155', 'start');
        });
        T(svg, 260, 352, 'Each circle = 25 students', 13);
      } else if (mode === 'Pie chart') {
        var A = angles(items);
        items.forEach(function (it, i) { wedge(svg, A.start[i], A.ang[i], cols[i % 6]); });
        labelSectors(svg, items, A.ang, A.start, items.length, cols);
      } else {
        var w = 440 / items.length;
        for (var v = 0; v <= max; v += 50) { var gy = 300 - v / max * 250; L(svg, 50, gy, 500, gy, '#cbd5e1', 1); T(svg, 43, gy + 4, v, 11, '#475569', 'end', false); }
        var prev = null;
        items.forEach(function (it, i) {
          var x = 55 + i * w + w / 2, y = 300 - it[1] / max * 250;
          T(svg, x, 318, it[0], 11);
          if (mode === 'Bar graph') E('rect', { x: x - w * 0.3, y: y, width: w * 0.6, height: 300 - y, fill: cols[i % 6] }, svg);
          else { if (prev) L(svg, prev[0], prev[1], x, y, '#1d4ed8', 3); E('circle', { cx: x, cy: y, r: 5, fill: '#1d4ed8' }, svg); prev = [x, y]; }
          T(svg, x, y - 8, it[1], 12);
        });
        if (mode === 'Line graph') T(svg, 270, 352, 'Not suitable: fruits are separate groups, not a change over time.', 13, '#b91c1c');
      }
    });
    ['Pictogram', 'Bar graph', 'Pie chart', 'Line graph'].forEach(function (m) {
      P.button(m, function () { mode = m; P.paint(); });
    });
  }

  var KIND = { pie: pie, pie3d: pie3d, line: line, bar: bar, turn: turn, compare: compare };
  function build(host) {
    var S;
    try { S = JSON.parse(host.getAttribute('data-stat')); KIND[S.kind](host, S); } catch (e) { if (window.console) console.error('stat', e); }
  }
  function boot() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-stat]:not([data-sc])'), function (el) {
      if (el.closest('.qfig[hidden]')) return;
      el.setAttribute('data-sc', '1'); build(el);
    });
  }
  window.WHAStat = build;                                      // the PDF draws closed graphs on its own copy of the page
  var earlier = window.WHAViz;
  window.WHAViz = function () { if (earlier) earlier(); boot(); };
})();
