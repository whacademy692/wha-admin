/* Teacher Notes: the readout under a diagram is written as plain text by the diagram; this sets its maths with KaTeX.
   Runs of symbols are turned into TeX, English words stay as they are. If KaTeX cannot read a run, it stays as text. */
(function () {
  'use strict';
  var MATHWORD = /^(sin|cos|tan|cot|sec|Re|Im|AB|AC|AD|BC|BA|BD|CD|OA|OB|OC|OP|OQ|AP|PB|PQ|Fx|ABC|km|cm|xy|yz|zx|ab|bc|ca|abc)$/;
  var MARK = /[=×·+−√²³₁₂₃θαβγ→⇒½⅙π°≈≠≤≥%|^]|\/|\u0302|\u0304|[îĵû]/;
  var SYM = { '−': '-', '·': '\\cdot ', '×': '\\times ', '÷': '\\div ', 'θ': '\\theta ', 'α': '\\alpha ', 'β': '\\beta ', 'γ': '\\gamma ', 'π': '\\pi ', 'λ': '\\lambda ',
    'Δ': '\\Delta ', '→': '\\to ', '⇒': '\\Rightarrow ', '½': '\\tfrac{1}{2}', '⅙': '\\tfrac{1}{6}', '°': '^{\\circ}', '≈': '\\approx ', '≠': '\\ne ', '≤': '\\le ', '≥': '\\ge ',
    '²': '^{2}', '³': '^{3}', '₁': '_{1}', '₂': '_{2}', '₃': '_{3}', 'î': '\\hat{\\imath}', 'ĵ': '\\hat{\\jmath}', 'û': '\\hat{u}', '%': '\\%', '✔': '\\checkmark ', 'ᵗ': '^{t}' };
  function tex(s) {
    s = s.replace(/k\u0302/g, '\u0001k ').replace(/r\u0302/g, '\u0001r ').replace(/(\w)\u0304/g, '\\bar{$1}').replace(/(\w)\u20d7/g, '\\vec{$1}');
    s = s.replace(/km\/h/g, '\\text{ km/h}').replace(/(\d)\s*N·m\b/g, '$1\\,\\text{N·m}').replace(/(\d)\s*(N|J|m)\b(?![\w^=(])/g, '$1\\,\\text{$2}');
    var i;
    while ((i = s.indexOf('√')) >= 0) {
      var rest = s.slice(i + 1), m;
      if (rest[0] === '(') {
        var d = 0, j = 0; for (; j < rest.length; j++) { if (rest[j] === '(') d++; else if (rest[j] === ')' && !--d) break; }
        if (j === rest.length) return null;
        s = s.slice(0, i) + '\\sqrt{' + rest.slice(1, j) + '}' + rest.slice(j + 1);
      } else if ((m = /^\d+(\.\d+)?|^[A-Za-z]/.exec(rest))) s = s.slice(0, i) + '\\sqrt{' + m[0] + '}' + rest.slice(m[0].length);
      else return null;
    }
    s = s.replace(/\u0001([kr]) /g, '\\hat{$1}').replace(/\b(sin|cos|tan|cot|sec)\^?⁻¹/g, '\\$1^{-1}').replace(/\b(sin|cos|tan|cot|sec)(?![a-z])/g, '\\$1 ');
    return s.replace(/[−·×÷θαβγπλΔ→⇒½⅙°≈≠≤≥²³₁₂₃îĵ%✔ᵗû]/g, function (c) { return SYM[c]; });
  }
  function balanced(s) { var d = 0; for (var i = 0; i < s.length; i++) { if (s[i] === '(') d++; else if (s[i] === ')' && --d < 0) return false; } return !d; }
  function parts(text) {
    var tok = text.match(/[A-Za-z]{2,}|[\s\S]/g) || [], out = [], run = '';
    function flush() {
      var lead = /^[\s,.;:]*/.exec(run)[0], body = run.slice(lead.length), tail = /[\s,.;:]*$/.exec(body)[0];
      body = body.slice(0, body.length - tail.length);
      /* a bracket that belongs to the sentence stays outside */
      while (body && !balanced(body)) {
        if (body[0] === '(') { lead += '('; body = body.slice(1); }
        else if (/\($/.test(body)) { tail = '(' + tail; body = body.slice(0, -1).replace(/\s+$/, function (w) { tail = w + tail; return ''; }); }
        else if (/\)$/.test(body)) { tail = ')' + tail; body = body.slice(0, -1); }
        else if (body[0] === ')') { lead += ')'; body = body.slice(1); }
        else break;
      }
      if (lead) out.push({ t: lead });
      if (body) out.push(MARK.test(body) && balanced(body) ? { m: body } : { t: body });
      if (tail) out.push({ t: tail });
      run = '';
    }
    tok.forEach(function (t) {
      if (/^[A-Za-z]{2,}$/.test(t) && !MATHWORD.test(t)) { flush(); out.push({ t: t }); } else run += t;
    });
    flush();
    return out;
  }
  function set(box) {
    var w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT), nodes = [], n;
    while ((n = w.nextNode())) if (!n.parentNode.closest('.katex,sup,sub')) nodes.push(n);
    nodes.forEach(function (node) {
      var list = parts(node.nodeValue);
      if (!list.some(function (p) { return p.m; })) return;
      var f = document.createDocumentFragment();
      list.forEach(function (p) {
        if (!p.m) { f.appendChild(document.createTextNode(p.t)); return; }
        var src = tex(p.m), e = document.createElement('span');
        try { if (src === null) throw 0; window.katex.render(src, e, { throwOnError: true, strict: false }); } catch (x) { e.textContent = p.m; }
        f.appendChild(e);
      });
      node.parentNode.replaceChild(f, node);
    });
  }
  function watch(box) {
    if (box.__say) return;
    var o = new MutationObserver(function () { o.disconnect(); set(box); go(); });
    function go() { o.observe(box, { childList: true, characterData: true, subtree: true }); }
    box.__say = o; set(box); go();
  }
  var earlier = window.WHAViz;
  window.WHAViz = function () { if (earlier) earlier(); Array.prototype.forEach.call(document.querySelectorAll('#main-content .viz-out'), watch); };
})();
