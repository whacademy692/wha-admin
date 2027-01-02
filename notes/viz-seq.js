/* Teacher Notes: graphs of sequences and series. <div class="viz gseq" data-seq='{...}'>
   {t: title, v: [{n: view name, y: [values], x: [labels], h: [highlighted places], lim: number, limn: text}]}
   One view at a time (terms, running total ...), so that nothing is drawn over anything else. Zoom, drag and draw
   come from features.js, which puts its toolbar on every .viz-svg. CSP-safe, no libraries. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg', W = 440, Hh = 310, L = 58, R = 12, T = 22, B = 40;
  var PAL = [['#4f46e5', '#d97706'], ['#0f766e', '#be123c'], ['#0369a1', '#a21caf'], ['#4d7c0f', '#c2410c']];
  function E(n, a, p) { var e = document.createElementNS(NS, n), k; for (k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
  function H(t, cls, text) { var e = document.createElement(t); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function fmt(v) {
    if (Math.abs(v - Math.round(v)) < 1e-9) return Math.round(v).toLocaleString('en-US');
    var a = Math.abs(v), d = a >= 100 ? 1 : a >= 1 ? 3 : a >= 0.01 ? 4 : 6;
    return (+v.toFixed(d)).toLocaleString('en-US', { maximumFractionDigits: d });
  }
  function short(v) { var a = Math.abs(v); return a >= 1e6 ? +(v / 1e6).toFixed(2) + 'M' : a >= 1e4 ? +(v / 1e3).toFixed(1) + 'k' : fmt(v); }
  function nice(span) { var p = Math.pow(10, Math.floor(Math.log(span / 5) / Math.LN10)), m = span / 5 / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; }

  function say(w, x) { return w === 'Value' ? x : w === 'At k' ? 'At k = ' + x : w === 'Total' ? 'Total up to ' + x : w + ' ' + x; }

  function build(host) {
    var S;
    try { S = JSON.parse(host.getAttribute('data-seq')); } catch (e) { if (window.console) console.error('seq', e); return; }
    var view = 0, pal = 0, step = S.v[0].y.length, timer = 0;
    if (S.t) host.appendChild(H('div', 'viz-t', S.t));
    var tabs = H('div', 'viz-ctl seq-tabs'), svg = E('svg', { viewBox: '0 0 ' + W + ' ' + Hh, 'class': 'viz-svg viz-wide', role: 'img', 'aria-label': S.t || 'Graph' }, null);
    var cap = H('p', 'gs-cap'), ctl = H('div', 'viz-ctl');
    if (S.v.length > 1) host.appendChild(tabs);
    host.appendChild(svg); host.appendChild(cap); host.appendChild(ctl);

    function draw() {
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      var V = S.v[view], y = V.y, n = y.length, x = V.x || y.map(function (_, i) { return i + 1; });
      var all = y.concat(V.lim == null ? [] : [V.lim]), lo = Math.min(0, Math.min.apply(null, all)), hi = Math.max(0, Math.max.apply(null, all));
      if (hi === lo) hi = lo + 1;
      var d = nice(hi - lo), y0 = Math.floor(lo / d) * d, y1 = Math.ceil((hi + (hi - lo) * 0.08) / d) * d;
      function Y(v) { return T + (y1 - v) / (y1 - y0) * (Hh - T - B); }
      var slot = (W - L - R) / n, c = PAL[pal], k, v;
      for (k = 0; k <= Math.round((y1 - y0) / d); k++) {
        v = +(y0 + k * d).toPrecision(12);
        E('line', { x1: L, x2: W - R, y1: Y(v), y2: Y(v), stroke: Math.abs(v) < d / 2 ? '#475569' : '#cbd5e1', 'stroke-width': Math.abs(v) < d / 2 ? 1.5 : 1 }, svg);
        E('text', { x: L - 6, y: Y(v) + 4, 'font-size': 11, fill: '#475569', 'text-anchor': 'end' }, svg).textContent = short(v);
      }
      E('line', { x1: L, x2: L, y1: T, y2: Hh - B, stroke: '#475569', 'stroke-width': 1.5 }, svg);
      var every = Math.max(1, Math.ceil(22 / slot));
      for (k = 0; k < n; k += every) E('text', { x: L + slot * (k + 0.5), y: Hh - B + 16, 'font-size': 11, fill: '#334155', 'text-anchor': 'middle' }, svg).textContent = x[k];
      E('text', { x: (L + W - R) / 2, y: Hh - 6, 'font-size': 11, fill: '#64748b', 'text-anchor': 'middle' }, svg).textContent = V.xn || 'term number n';
      var widest = Math.max.apply(null, y.map(function (q) { return short(q).length; })) * 6.4 + 4, fits = widest <= slot, two = !fits && widest <= slot * 2;
      for (k = 0; k < step && k < n; k++) {
        var on = (V.h || []).indexOf(k) >= 0, col = on ? c[1] : c[0], cx = L + slot * (k + 0.5), w = Math.min(34, Math.max(2, slot * 0.62));
        var top = Math.min(Y(y[k]), Y(0)), hgt = Math.max(1.5, Math.abs(Y(y[k]) - Y(0)));
        E('rect', { x: cx - w / 2, y: top, width: w, height: hgt, rx: Math.min(3, w / 4), fill: col, 'fill-opacity': on ? 0.95 : 0.72 }, svg);
        if (fits || two || on || k === 0 || k === n - 1 || k === step - 1) {
          if (!fits && !two && !on && n > 12 && k !== 0 && k !== n - 1 && k !== step - 1) continue;
          if (!fits && !two && k !== n - 1 && (n - 1 - k) * slot < widest) continue;
          var lift = two && k % 2 ? 13 : 0;
          var ly = y[k] >= 0 ? Y(y[k]) - 5 - lift : Y(y[k]) + 13 + lift;
          var tx = E('text', { x: Math.max(L + widest / 2, Math.min(W - widest / 2, cx)), y: ly, 'font-size': 11, 'font-weight': 700, fill: col, 'text-anchor': 'middle', stroke: '#f8faff', 'stroke-width': 3.5, 'paint-order': 'stroke' }, svg);
          tx.textContent = short(y[k]);
        }
      }
      if (V.lim != null) E('line', { x1: L, x2: W - R, y1: Y(V.lim), y2: Y(V.lim), stroke: '#dc2626', 'stroke-width': 2, 'stroke-dasharray': '7 5' }, svg);
      var last = Math.max(0, Math.min(step, n) - 1);
      cap.textContent = (step ? say(V.word || V.n, x[last]) + ': ' + fmt(y[last]) : 'Press Next to build the graph.') +
        (V.lim == null ? '' : '   Red dashed line: ' + (V.limn || 'limit') + ' = ' + fmt(V.lim) + '.') + (V.note ? '   ' + V.note : '');
    }
    function stop() { if (timer) { clearInterval(timer); timer = 0; } }
    function btn(box, text, fn) { var b = H('button', 'viz-btn', text); b.type = 'button'; b.addEventListener('click', fn); box.appendChild(b); return b; }
    var tabb = S.v.map(function (V, i) {
      return btn(tabs, V.n, function () { stop(); view = i; step = S.v[i].y.length; mark(); draw(); });
    });
    function mark() { tabb.forEach(function (b, i) { b.classList.toggle('on', i === view); b.setAttribute('aria-pressed', i === view ? 'true' : 'false'); }); }
    function n() { return S.v[view].y.length; }
    btn(ctl, '▶ Animate', function () {
      stop(); step = 0; draw();
      var gap = Math.max(120, Math.min(700, 6000 / n()));
      timer = setInterval(function () { if (!svg.isConnected || step >= n()) { stop(); return; } step++; draw(); }, gap);
    });
    btn(ctl, '◀ Back', function () { stop(); step = Math.max(0, step - 1); draw(); });
    btn(ctl, 'Next ▶', function () { stop(); step = Math.min(n(), step + 1); draw(); });
    btn(ctl, '🎨 Colours', function () { pal = (pal + 1) % PAL.length; draw(); });
    mark(); draw();
  }
  function boot() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-seq]:not([data-sq])'), function (el) {
      if (el.closest('.qfig[hidden]')) return;
      el.setAttribute('data-sq', '1');
      try { build(el); } catch (e) { if (window.console) console.error('seq', e); }
    });
  }
  window.WHASeq = build;
  var earlier = window.WHAViz;
  window.WHAViz = function () { if (earlier) earlier(); boot(); };
})();
