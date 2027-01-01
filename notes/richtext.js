/* Typed text with colour, bold, italic and underline, shared by the side notes, the pen's text box and the PDF.
   Text is kept as lines of runs: [[{t, b, i, u, c}]]. Nothing leaves this browser. */
(function () {
  'use strict';
  var ua = navigator.userAgent || '';
  var mac = /Mac/.test(ua) && !/iPhone|iPad|Mobile/.test(ua);
  /* key names are shown only on a computer with a mouse (Windows, Mac, Linux), never on a phone or tablet */
  var isPC = !/Android|iPhone|iPad|iPod|Mobile/i.test(ua) && (!window.matchMedia || window.matchMedia('(hover: hover) and (pointer: fine)').matches);
  var CMD = { b: 'bold', i: 'italic', u: 'underline' };
  function key(k) { return mac ? '⌘' + k.toUpperCase() : 'Ctrl+' + k.toUpperCase(); }

  function hex(c) {
    if (!c) return '';
    var m = /^rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(c);
    if (m) return '#' + [1, 2, 3].map(function (i) { return ('0' + (+m[i]).toString(16)).slice(-2); }).join('');
    return /^#[0-9a-f]{3,8}$/i.test(c) ? c.toLowerCase() : '';
  }
  function styleOf(el, s) {
    var o = { b: s.b, i: s.i, u: s.u, c: s.c }, tag = el.nodeName, st = el.style || {};
    if (tag === 'B' || tag === 'STRONG') o.b = 1;
    if (tag === 'I' || tag === 'EM') o.i = 1;
    if (tag === 'U') o.u = 1;
    if (st.fontWeight) o.b = /^(bold|bolder|[6-9]00)$/.test(st.fontWeight) ? 1 : 0;
    if (st.fontStyle) o.i = st.fontStyle === 'italic' ? 1 : 0;
    var deco = (st.textDecorationLine || '') + ' ' + (st.textDecoration || '');
    if (/underline/.test(deco)) o.u = 1; else if (/\bnone\b/.test(deco)) o.u = 0;
    var c = hex(st.color) || (tag === 'FONT' ? hex(el.getAttribute('color')) : '');
    if (c) o.c = c;
    return o;
  }
  function same(a, b) { return a.b === b.b && a.i === b.i && a.u === b.u && a.c === b.c; }

  /** the typed content of an editable box as lines of runs */
  function parse(root, base) {
    var lines = [[]], BLOCK = /^(DIV|P|LI|UL|OL|H\d)$/;
    function push(t, s) {
      var line = lines[lines.length - 1], last = line[line.length - 1];
      if (!t) return;
      if (last && same(last, s)) last.t += t; else line.push({ t: t, b: s.b, i: s.i, u: s.u, c: s.c });
    }
    function walk(node, s) {
      for (var n = node.firstChild; n; n = n.nextSibling) {
        if (n.nodeType === 3) {
          n.nodeValue.replace(/\u200b/g, '').split('\n').forEach(function (part, i) { if (i) lines.push([]); push(part, s); });
        } else if (n.nodeName === 'BR') {
          if (n.nextSibling) lines.push([]);                       /* a final <br> only holds the caret */
        } else if (n.nodeType === 1) {
          var block = BLOCK.test(n.nodeName);
          if (block && (lines.length > 1 || lines[0].length || n.previousSibling)) lines.push([]);
          walk(n, styleOf(n, s));
          if (block && n.nextSibling && !BLOCK.test(n.nextSibling.nodeName)) lines.push([]);
        }
      }
    }
    walk(root, base);
    /* a newline that only keeps the caret visible at the very end is not a line of the note */
    while (lines.length > 1 && !lines[lines.length - 1].length) lines.pop();
    return lines;
  }
  function plain(lines) { return lines.map(function (l) { return l.map(function (r) { return r.t; }).join(''); }).join('\n'); }
  function fromPlain(text, base) { return String(text || '').split('\n').map(function (t) { return t ? [{ t: t, b: base.b, i: base.i, u: base.u, c: base.c }] : []; }); }
  function isPlain(lines, base) { return lines.every(function (l) { return l.every(function (r) { return same(r, base); }); }); }

  /** fills an editable box from saved runs; only text and four styles are ever written */
  function fill(el, lines, base) {
    el.textContent = '';
    lines.forEach(function (line, n) {
      if (n) el.appendChild(document.createTextNode('\n'));
      line.forEach(function (r) {
        var t = document.createTextNode(String(r.t));
        if (same(r, base)) { el.appendChild(t); return; }
        var s = document.createElement('span');
        if (r.b !== base.b) s.style.fontWeight = r.b ? '700' : '400';
        if (r.i !== base.i) s.style.fontStyle = r.i ? 'italic' : 'normal';
        if (r.u) s.style.textDecoration = 'underline';
        if (r.c !== base.c && hex(r.c)) s.style.color = r.c;
        s.appendChild(t); el.appendChild(s);
      });
    });
    if (lines.length > 1 && !lines[lines.length - 1].length) el.appendChild(document.createElement('br'));
  }

  /* B, I, U and colour act on the selected words; with no selection they apply to what is typed next (as in Word) */
  function exec(cmd, val) {
    try { document.execCommand('styleWithCSS', false, true); } catch (e) { /* older engines */ }
    document.execCommand(cmd, false, val === undefined ? null : val);
  }
  function command(el, k, val) {
    if (document.activeElement !== el) el.focus();
    if (CMD[k]) exec(CMD[k]); else if (k === 'c') exec('foreColor', val);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }
  function states() {
    var o = {};
    Object.keys(CMD).forEach(function (k) { try { o[k] = document.queryCommandState(CMD[k]); } catch (e) { o[k] = false; } });
    return o;
  }
  function lineBreak(el) { if (!document.execCommand('insertLineBreak')) exec('insertText', '\n'); el.dispatchEvent(new Event('input', { bubbles: true })); }

  /** keys and pasting that every editor shares; returns true when the key was used */
  function keys(e, el) {
    var k = String(e.key).toLowerCase();
    if ((e.ctrlKey || e.metaKey) && !e.altKey && CMD[k]) { e.preventDefault(); command(el, k); return true; }
    return false;
  }
  function plainPaste(el) {
    el.addEventListener('paste', function (e) {
      e.preventDefault();
      var t = (e.clipboardData || window.clipboardData).getData('text/plain').replace(/\r\n?/g, '\n');
      t.split('\n').forEach(function (part, i) { if (i) lineBreak(el); if (part) exec('insertText', part); });
    });
    el.addEventListener('drop', function (e) { e.preventDefault(); });
  }

  /** lines wrapped to a width, for drawing on a canvas. font(run) gives the canvas font of a run. */
  function wrap(g, lines, width, font) {
    var out = [];
    lines.forEach(function (line) {
      var row = { segs: [], w: 0 };
      function add(t, r) {
        var last = row.segs[row.segs.length - 1];
        g.font = font(r);
        if (last && last.r === r) { last.t += t; var w = g.measureText(last.t).width; row.w += w - last.w; last.w = w; }
        else { var s = { t: t, r: r, w: g.measureText(t).width }; row.segs.push(s); row.w += s.w; }
      }
      function next() { out.push(row); row = { segs: [], w: 0 }; }
      line.forEach(function (r) {
        r.t.split(/(\s+)/).forEach(function (word) {
          if (!word) return;
          g.font = font(r);
          if (!width || row.w + g.measureText(word).width <= width) { add(word, r); return; }
          if (row.segs.some(function (s) { return s.t.trim(); })) next();
          if (!word.trim()) return;
          Array.from(word).forEach(function (ch) { g.font = font(r); if (row.w && row.w + g.measureText(ch).width > width) next(); add(ch, r); });
        });
      });
      out.push(row);
    });
    return out;
  }
  /** draws wrapped rows; (x, y) is the left of the first baseline or top, as set by g.textBaseline */
  function draw(g, rows, x, y, step, font, underline) {
    rows.forEach(function (row, n) {
      var at = x;
      row.segs.forEach(function (s) {
        g.font = font(s.r); g.fillStyle = s.r.c; g.fillText(s.t, at, y + n * step);
        if (s.r.u) g.fillRect(at, y + n * step + underline[0], s.w, underline[1]);
        at += s.w;
      });
    });
  }

  window.WHARich = { isPC: isPC, key: key, parse: parse, plain: plain, fromPlain: fromPlain, isPlain: isPlain, fill: fill, command: command, states: states, keys: keys, lineBreak: lineBreak, plainPaste: plainPaste, wrap: wrap, draw: draw, hex: hex };
})();
