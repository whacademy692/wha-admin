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
    var tok = [], re = /\u0001([a-zA-Z]+)\u0002|\\text[a-z]{0,2}\{[^{}]*\}|\\\\(?:\s*\[-?[\d.]+(?:pt|em|ex|mu)\])?|\\\{|\\\}|\\[a-zA-Z]+|\\.|[\s\S]/g, m, pre = '';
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
      // a matrix or other block inside can be any height: only a stretching pair covers it
      // \left ... \right cannot run across a line break, so a bracket that does keeps a fixed size
      var flat = inner, was; do { was = flat; flat = flat.replace(/\\begin\{(\w+\*?)\}(?:(?!\\begin\{)[\s\S])*?\\end\{\1\}/g, ' '); } while (flat !== was);
      var split = /\\\\|&/.test(flat);
      if (tall && !split && (level === 1 || inner.indexOf('\\begin{') >= 0)) { o = '\\left'; c = '\\right'; }
      else if (tall) { o = level > 2 || (split && inner.indexOf('\\begin{') >= 0) ? '\\Biggl' : '\\biggl'; c = o === '\\Biggl' ? '\\Biggr' : '\\biggr'; }
      else { var z = SIZES[Math.min(level, 4)]; o = z[0]; c = z[1]; }
      tok[p[0]].pre = o; tok[p[1]].pre = c; tok[p[0]].sized = tok[p[1]].sized = true;
    });
    return tok.map(function (t) {
      return t.pre + t.v;
    }).join('');
  }

  /* ---------- matrices ----------
     The data breaks a long entry into two lines (to fit a phone), so the columns look mixed up.
     Here every entry is one line again, and matrices with long entries get more room between columns. */
  function columns(tex) {
    return String(tex).replace(/\\begin\{([vbp]?matrix)\}((?:(?!\\begin\{[vbp]?matrix\})[\s\S])*?)\\end\{\1\}/g, function (all, env, body) {
      var wide = false;
      body = body.replace(/\\!/g, '');
      var inner1 = /\\begin\{gathered\}((?:(?!\\begin\{gathered\})[\s\S])*?)\\end\{gathered\}/g, before;
      do {                                             /* innermost first: a split entry can sit inside a split entry */
        before = body;
        body = body.replace(inner1, function (a, inner) { wide = true; return inner.replace(/\\\\(\[\d+pt\])?/g, ' ').trim(); });
      } while (body !== before);
      var rows = body.split(/\\\\(?:\[\d+pt\])?/);
      if (!wide) wide = rows.some(function (r) { return r.split('&').some(function (c) { return /[a-z0-9)}]\s*[+\-]\s*[a-z0-9(\\]/i.test(c); }) && r.indexOf('&') >= 0; });
      if (wide) body = rows.map(function (r) { return r.split('&').join('&\\;\\;\\;'); }).join('\\\\[7pt]');
      return '\\begin{' + env + '}' + body + '\\end{' + env + '}';
    });
  }

  /* the two-line form, without the empty third line some entries end with, and with clear gaps between columns */
  function tidy(tex) {
    return String(tex).replace(/\\\\\{\}\s*\\end\{gathered\}/g, '\\end{gathered}')
      .replace(/\\end\{gathered\}\s*&(\\!)*/g, '\\end{gathered}&\\;\\;\\;');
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

  /* ---------- reasons ----------
     The data writes the reason of a step ("by R2 - R1", "Take a from C1") on its own line above the "=" line.
     It must never become the left-hand side: it is shown in grey at the right of the line it explains.
     When the step heading already says the same operation, it is not written twice. */
  var WHY = /^\\text\{\s*(by|By|Apply|Take|Taking|Here|Since|Using|Interchange|Multiply|Multiplying|Subtract|Add|and\b|all of)/;

  function ops(s) {                                   /* row/column operations, in one plain spelling */
    s = String(s).replace(/[₀-₉]/g, function (c) { return String(c.charCodeAt(0) - 0x2080); })
      .replace(/−/g, '-').replace(/\\[dt]?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, '$1/$2')
      .replace(/\\to\s*[RC]_?\{?\d\}?(\^\{?(\\prime|')\}?|['′])?/g, '|')
      .replace(/\\(left|right|bigl|bigr|Bigl|Bigr|,|;|!|quad|qquad)/g, '').replace(/\\text\{([^{}]*)\}/g, ' $1 ')
      .replace(/[_{}()\\\[\]\s]/g, '').replace(/^(by|Apply)/i, '');
    return s.split(/\||,|and/).map(function (p) { return p.replace(/^(by|Apply)/i, ''); }).filter(Boolean);
  }
  function said(title, why) {
    if (!/^\\text\{\s*(by|By|Apply)\b/.test(why)) return false;
    var t = String(title || '').replace(/[₀-₉]/g, function (c) { return String(c.charCodeAt(0) - 0x2080); })
      .replace(/−/g, '-').replace(/\\[dt]?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, '$1/$2').replace(/[_{}()\\\s]/g, '').replace(/left|right/g, '');
    var o = ops(why);
    return o.length > 0 && o.every(function (p) { return /[RC]\d/.test(p) && t.indexOf(p) >= 0; });
  }
  /* two operations written one after the other get a comma between them */
  function apart(s) { return s.replace(/(\\to\s*[RC]_\{?\d\}?\^\{\\prime\})\s*(?=[RC]_|\\[dt]?frac|-?\d)/g, '$1,\\quad '); }

  function split(ls, title) {                          /* -> lines without reasons, each remembering its reason */
    var out = [], why = [];
    ls.forEach(function (l) {
      var plain = protect(l).s;
      var more = why.length && !REL.test(l) && !/\\begin|\\sim|\\underset/.test(l) && eqAt(plain) < 0 && !TAG.test(l);
      if (more || (WHY.test(l) && !/\\begin|\\textcolor/.test(l) && (eqAt(plain) < 0 || /^\\text\{\s*Here/.test(l)))) { why.push(l); return; }
      var w = why.join('\\ ').trim(); why = [];
      if (w && said(title, w)) w = '';
      out.push({ s: l, why: w ? apart(w) : '' });
    });
    if (why.length) out.push({ s: why.join('\\ '), why: '', own: true });
    return out;
  }
  function note(w) { return w ? '\\textcolor{#5b6b80}{\\small\\left[' + w + '\\right]}' : ''; }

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

  function groups(items) {
    var out = [], g = null;
    items.forEach(function (it) {
      var l = it.s, w = it.why;
      if (TAG.test(l.replace(/^\\q?quad\s*/, '')) && g) { g.tag = l.replace(/^\\q?quad\s*/, ''); g.orig.push(l); g = null; return; }
      if (REL.test(l) && !ODD.test(l)) {
        if (!g) { g = { head: '', rels: [], tag: '', orig: [], whys: [], hw: '' }; out.push(g); }
        g.rels.push(l.replace(REL, '').trim()); g.whys[g.rels.length - 1] = w; if (w) g.orig.push(w); g.orig.push(l); return;
      }
      if (WRAP.test(l) && g) {
        var more = l.replace(WRAP, '').replace(/^\s*\{\}/, '').trim();
        if (g.rels.length) g.rels[g.rels.length - 1] += ' ' + more; else g.head += ' ' + more;
        if (w) g.orig.push(w); g.orig.push(l); return;
      }
      g = { head: l, rels: [], tag: '', orig: w ? [w, l] : [l], whys: [], hw: w };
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
    var whys = g.whys.slice(), hw = g.hw;
    function done(chain, list, first) {           /* first: the reasons of each produced line */
      return { chain: chain, rows: list, whys: first, tag: g.tag };
    }
    if (ODD.test(g.head) || /\\begin\{|^\\text\{[^}]*:\}$/.test(g.head)) return done(true, ['&' + g.head].concat(g.rels.map(function (r) { return '&{}=' + r; })), [hw].concat(g.rels.map(function (r, i) { return whys[i]; })));
    var at = eqAt(g.head), lhs = g.head, rs = g.rels.slice(), had = at >= 0;
    if (had) { lhs = g.head.slice(0, at).trim(); rs.unshift(g.head.slice(at + 1).trim()); whys.unshift(hw); }
    else if (hw && !lhs) whys[0] = whys[0] || hw;
    if (rs.length && (had || rs.length === 1 || lone(lhs) || !lhs)) {
      var ws = rs.map(function (r, i) { return whys[i] || ''; });
      if (!had && hw && lhs) ws[0] = [hw, ws[0]].filter(Boolean).join(',\\ ');
      return done(false, rs.map(function (r, i) { return (i ? '' : lhs) + '&=' + r; }), ws);
    }
    return done(true, ['&' + lhs].concat(rs.map(function (r) { return '&{}=' + r; })), [had ? '' : hw].concat(rs.map(function (r, i) { return whys[i] || ''; })));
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
    var add = /^(Subtract|Add)\b/.test(title || '');
    var gs = groups(add ? ls.map(function (l) { return { s: l, why: '' }; }) : split(ls, title)), rs = gs.map(rows);
    var orig = gs.map(function (g) { return '\\begin{aligned}&' + g.orig.map(function (l) { return WHY.test(l) ? '\\textcolor{#5b6b80}{' + apart(l) + '}' : l; }).join('\\\\[6pt]&') + '\\end{aligned}'; });

    /* two equations added or subtracted: one under the other, a rule, then the result */
    if (/^(Subtract|Add)\b/.test(title || '') && rs.length === 3 && rs.every(function (r) { return !r.chain && r.rows.length === 1; }) && /^[+\-]/.test(rs[1].rows[0])) {
      var cells = rs.map(function (r) { return r.rows[0].replace('&=', ' &= ') + (r.tag ? ' &&\\quad ' + r.tag : ''); });
      var eq = cells.map(function (c) { return c.replace(/&=/g, '& ='); });
      return { merged: ['\\def\\arraystretch{1.5}\\begin{array}{rl}' + eq[0] + '\\\\[4pt]' + eq[1] + '\\\\[4pt]\\hline\\rule{0pt}{3ex}' + eq[2] + '\\end{array}'], original: orig, whole: true };
    }

    var tagRows = function (r) { return r.rows.map(function (q, i) { return [note(r.whys[i]), i === r.rows.length - 1 ? r.tag : ''].filter(Boolean).join('\\quad '); }); };
    var single = rs.length > 1 && rs.every(function (r) { return !r.chain; });
    var merged = single
      ? [aligned([].concat.apply([], rs.map(function (r) { return r.rows; })), [].concat.apply([], rs.map(tagRows)))]
      : rs.map(function (r) { return aligned(r.rows, tagRows(r)); });
    return { merged: merged, original: orig, single: single, parts: rs.map(function (r) { return aligned(r.rows, tagRows(r)); }) };
  }

  var api = { sizeBrackets: sizeBrackets, layout: layout, columns: columns, tidy: tidy };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.WHAMath = api;
})(typeof window !== 'undefined' ? window : this);
