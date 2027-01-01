/* Layout rules for maths in the Teacher Notes (the site data is not changed, only how it is shown):
   brackets grow with their content; an equation stays on one line with its number; a chain stays stacked;
   if a joined line does not fit the screen it falls back to the original short lines. */
(function (root) {
  'use strict';

  /* ---------- brackets ---------- */
  var TALL = /\\(frac|dfrac|tfrac|cfrac|binom|sum|int|prod)\b|\\begin\{/;
  var SIZES = [null, ['', ''], ['\\bigl', '\\bigr'], ['\\Bigl', '\\Bigr'], ['\\biggl', '\\biggr']];

  function sizeBrackets(tex) {
    if (/\\(left|right)\./.test(tex)) return tex;          // one-sided pairs split over lines: leave as written
    var s = String(tex).replace(/\\(left|right|bigl|bigr|Bigl|Bigr|biggl|biggr|Biggl|Biggr|big|Big|bigg|Bigg)(?![a-zA-Z])\s*(?=[()\[\]]|\\[{}])/g, '\u0001$1\u0002');
    var tok = [], re = /\u0001([a-zA-Z]+)\u0002|\\text[a-z]{0,2}\{[^{}]*\}|\\\\|\\\{|\\\}|\\[a-zA-Z]+|\\.|[\s\S]/g, m, pre = '';
    while ((m = re.exec(s))) {
      if (m[1]) { pre = '\\' + m[1]; continue; }
      tok.push({ v: m[0], pre: pre }); pre = '';
    }
    var open = { '(': ')', '[': ']', '\\{': '\\}' }, close = { ')': '(', ']': '[', '\\}': '\\{' }, stack = [], pairs = [];
    tok.forEach(function (t, i) {
      if (open[t.v]) stack.push(i);
      else if (close[t.v]) {
        for (var k = stack.length - 1; k >= 0; k--) {
          if (tok[stack[k]].v === close[t.v]) { pairs.push([stack[k], i]); stack.length = k; break; }
        }
      }
    });
    pairs.sort(function (a, b) { return (a[1] - a[0]) - (b[1] - b[0]); });
    var done = [];
    pairs.forEach(function (p) {
      var inner = '';
      for (var i = p[0] + 1; i < p[1]; i++) inner += tok[i].pre + tok[i].v;
      var tall = TALL.test(inner), level = 1;
      done.forEach(function (q) { if (q.a > p[0] && q.b < p[1]) level = Math.max(level, q.level + 1); });
      done.push({ a: p[0], b: p[1], level: level });
      var o, c;
      if (tall && level === 1) { o = '\\left'; c = '\\right'; }
      else if (tall) { o = level > 2 ? '\\Biggl' : '\\biggl'; c = level > 2 ? '\\Biggr' : '\\biggr'; }
      else { var z = SIZES[Math.min(level, 4)]; o = z[0]; c = z[1]; }
      tok[p[0]].pre = o; tok[p[1]].pre = c; tok[p[0]].sized = tok[p[1]].sized = true;
    });
    return tok.map(function (t) {
      return t.pre + t.v;
    }).join('');
  }

  /* ---------- solution lines ---------- */
  function protect(s) {
    var keep = [];
    s = s.replace(/\\begin\{(array|cases|matrix|pmatrix|bmatrix|vmatrix)\}[\s\S]*?\\end\{\1\}/g, function (a) { keep.push(a); return '\u0003' + (keep.length - 1) + '\u0004'; });
    return { s: s, back: function (x) { return x.replace(/\u0003(\d+)\u0004/g, function (a, i) { return keep[+i]; }); } };
  }

  function lines(x) {
    var m = /^\s*\\\[\s*\\begin\{aligned\}([\s\S]*)\\end\{aligned\}\s*\\\]\s*$/.exec(x);
    if (!m) return null;
    var p = protect(m[1]);
    return p.s.split(/\\\\(?:\[\d+pt\])?/).map(function (l) { return p.back(l.replace(/^\s*&/, '').trim()); }).filter(Boolean);
  }

  /* index of the first "=" that is not inside brackets or braces */
  function eqAt(s) {
    var d = 0, re = /\\left|\\right|\\\{|\\\}|\\\\|\\[a-zA-Z]+|\\.|[\s\S]/g, m;
    while ((m = re.exec(s))) {
      var v = m[0];
      if (v === '{' || v === '(' || v === '[' || v === '\\{') d++;
      else if (v === '}' || v === ')' || v === ']' || v === '\\}') d--;
      else if (v === '=' && d === 0) return m.index;
    }
    return -1;
  }

  var TAG = /^\\[cl]?dots\s*\(\d+\)\s*$/;
  var REL = /^(\{\}\s*=|\\q?quad\s*(\{\})?\s*=|=)/;
  var WRAP = /^\\q?quad(?![a-zA-Z])(?!\s*(\\vdots|\\cdots\s*\(\d))/;
  var ODD = /\\(Rightarrow|Leftrightarrow|le|ge|leq|geq|neq|ne|approx|text\{(From|Put|Add|Multiply|Real|Imaginary|Conjugate))(?![a-zA-Z])|[<>]/;

  function groups(ls) {
    var out = [], g = null;
    ls.forEach(function (l) {
      if (TAG.test(l.replace(/^\\q?quad\s*/, '')) && g) { g.tag = l.replace(/^\\q?quad\s*/, ''); g.orig.push(l); g = null; return; }
      if (REL.test(l) && !ODD.test(l)) {
        if (!g) { g = { head: '', rels: [], tag: '', orig: [] }; out.push(g); }
        g.rels.push(l.replace(REL, '').trim()); g.orig.push(l); return;
      }
      if (WRAP.test(l) && g) {
        var more = l.replace(WRAP, '').replace(/^\s*\{\}/, '').trim();
        if (g.rels.length) g.rels[g.rels.length - 1] += ' ' + more; else g.head += ' ' + more;
        g.orig.push(l); return;
      }
      g = { head: l, rels: [], tag: '', orig: [l] };
      var t = /\s*\\q?quad\s*(\\[cl]?dots\s*\(\d+\)|\\text\{\([ivx\d]+\)\})\s*$|\s*\\\s+(\\[cl]?dots\s*\(\d+\))\s*$/.exec(l);
      if (t) { g.head = l.slice(0, t.index); g.tag = t[1] || t[2]; }
      out.push(g);
    });
    out.forEach(function (q) {                       // a number written at the end of the last "=" line
      if (q.tag || !q.rels.length) return;
      var last = q.rels[q.rels.length - 1];
      var t = /\s*(?:\\q?quad|\\ )\s*(\\[cl]?dots\s*\(\d+\))\s*$/.exec(last);
      if (t) { q.rels[q.rels.length - 1] = last.slice(0, t.index); q.tag = t[1]; }
    });
    return out;
  }

  function lone(h) { return h.length < 26 && (!/.[+\-]/.test(h.replace(/\([^()]*\)|\{[^{}]*\}/g, '')) || /^\|.*\|$/.test(h)); }

  /* one group as aligned rows; "chain" means the expression stays on top and each "=" goes below it */
  function rows(g) {
    if (ODD.test(g.head) || /\\begin\{|^\\text\{[^}]*:\}$/.test(g.head)) return { chain: true, rows: ['&' + g.head].concat(g.rels.map(function (r) { return '&{}=' + r; })), tag: g.tag };
    var at = eqAt(g.head), lhs = g.head, rs = g.rels.slice(), had = at >= 0;
    if (had) { lhs = g.head.slice(0, at).trim(); rs.unshift(g.head.slice(at + 1).trim()); }
    if (rs.length && (had || rs.length === 1 || lone(lhs) || !lhs)) {
      return { chain: false, rows: rs.map(function (r, i) { return (i ? '' : lhs) + '&=' + r; }), tag: g.tag };
    }
    return { chain: true, rows: ['&' + lhs].concat(rs.map(function (r) { return '&{}=' + r; })), tag: g.tag };
  }

  function aligned(rs, tags) {
    var any = tags.some(Boolean);
    return '\\begin{aligned}' + rs.map(function (r, i) {
      if (r.indexOf('&') !== 0 && r.indexOf('&=') < 0) r = '&' + r;
      return r + (any && tags[i] ? ' &&\\qquad ' + tags[i] : '');
    }).join('\\\\[6pt]') + '\\end{aligned}';
  }

  /* returns { merged: [tex, ...], original: [tex per block] } */
  function layout(x, title) {
    var ls = lines(x);
    if (!ls) return null;
    var gs = groups(ls), rs = gs.map(rows);
    var orig = gs.map(function (g) { return '\\begin{aligned}&' + g.orig.join('\\\\[6pt]&') + '\\end{aligned}'; });

    /* two equations added or subtracted: one under the other, a rule, then the result */
    if (/^(Subtract|Add)\b/.test(title || '') && rs.length === 3 && rs.every(function (r) { return !r.chain && r.rows.length === 1; }) && /^[+\-]/.test(rs[1].rows[0])) {
      var cells = rs.map(function (r) { return r.rows[0].replace('&=', ' &= ') + (r.tag ? ' &&\\quad ' + r.tag : ''); });
      var eq = cells.map(function (c) { return c.replace(/&=/g, '& ='); });
      return { merged: ['\\def\\arraystretch{1.5}\\begin{array}{rl}' + eq[0] + '\\\\[4pt]' + eq[1] + '\\\\[4pt]\\hline\\rule{0pt}{3ex}' + eq[2] + '\\end{array}'], original: orig, whole: true };
    }

    var tagRows = function (r) { return r.rows.map(function (q, i) { return i === r.rows.length - 1 ? r.tag : ''; }); };
    var single = rs.length > 1 && rs.every(function (r) { return !r.chain; });
    var merged = single
      ? [aligned([].concat.apply([], rs.map(function (r) { return r.rows; })), [].concat.apply([], rs.map(tagRows)))]
      : rs.map(function (r) { return aligned(r.rows, tagRows(r)); });
    return { merged: merged, original: orig, single: single, parts: rs.map(function (r) { return aligned(r.rows, tagRows(r)); }) };
  }

  var api = { sizeBrackets: sizeBrackets, layout: layout };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.WHAMath = api;
})(typeof window !== 'undefined' ? window : this);
