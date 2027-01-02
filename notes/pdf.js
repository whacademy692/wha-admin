/* Teacher Notes PDF. The chosen pages are laid out again on a hidden page of one fixed size (landscape),
   so every PDF page has the same width and the same letter size, and nothing on the screen moves.
   Nothing leaves the device and no library is needed. */
(function () {
  'use strict';
  var W = 1414, H = 1000, M = 28, HEAD = 46, FOOT = 16, GAP = 22, PANEL = 390;
  var ROOM = H - M - HEAD - FOOT, CW_NOTES = W - M - GAP - PANEL - M, CW_PLAIN = 1080, FS = 20, SCALE = 1.6;
  var FONT = 'Poppins, system-ui, "Segoe UI", Roboto, Arial, sans-serif', busy = false;

  /* ---------- styles and pictures travel inside each rendered block ---------- */
  var urlCache = {};
  function dataUrl(url) {
    urlCache[url] = urlCache[url] || fetch(url).then(function (r) { if (!r.ok) throw new Error('missing'); return r.blob(); }).then(function (blob) {
      return new Promise(function (res, rej) { var f = new FileReader(); f.onload = function () { res(f.result); }; f.onerror = rej; f.readAsDataURL(blob); });
    }).catch(function () { return ''; });
    return urlCache[url];
  }
  function inlineUrls(text, base) {
    var found = [];
    text.replace(/url\((["']?)([^"')]+)\1\)/g, function (m, q, u) { if (u.indexOf('data:') !== 0 && u.charAt(0) !== '#') found.push([m, u]); return m; });
    return Promise.all(found.map(function (f) {
      var abs = new URL(f[1], base).href;
      var skip = new URL(abs).origin !== location.origin || /\.(ttf|woff)(\?|$)/i.test(abs);
      return (skip ? Promise.resolve('') : dataUrl(abs)).then(function (d) { return [f[0], d]; });
    })).then(function (pairs) {
      pairs.forEach(function (p) { text = text.split(p[0]).join(p[1] ? 'url("' + p[1] + '")' : 'url("data:,")'); });
      return text;
    });
  }
  var cssp = null;
  function pageCss() {
    cssp = cssp || Promise.all(Array.prototype.map.call(document.styleSheets, function (sh) {
      var text = '';
      try { Array.prototype.forEach.call(sh.cssRules, function (r) { if (r.type !== 3) text += r.cssText + '\n'; }); } catch (e) { return ''; }
      return inlineUrls(text, sh.href || location.href);
    })).then(function (list) { return list.join('\n') + PRINT; });
    return cssp;
  }
  var PRINT = '\n*{animation:none!important;transition:none!important;caret-color:transparent;scrollbar-width:none!important}' +
    'html,html body{margin:0!important;padding:0!important;min-height:0!important;height:auto!important;overflow:hidden!important;background:transparent!important}' +
    'body main#main-content{margin:0!important;padding:0!important;max-width:none!important}' +
    '#pdfbox{display:flow-root;padding:2px 4px}#pdfbox .sheet{display:block!important}#pdfbox .sheetfoot{display:none!important}' +
    '#pdfbox .card,#pdfbox .ex-q{box-shadow:none;margin-bottom:12px}#pdfbox .ex-q,#pdfbox .card{padding-top:14px;padding-bottom:14px}#pdfbox article.ex-q[id^=sc]{padding-top:0}' +
    '#pdfbox table.squeeze td,#pdfbox table.squeeze th{padding-top:1px;padding-bottom:1px;line-height:1.35}' +
    '#pdfbox .hero{padding:18px 24px;margin-bottom:12px}#pdfbox .ex-head{margin:4px 0 10px}' +
    '#pdfbox .gfig svg,#pdfbox .lab svg,#pdfbox .terms svg,#pdfbox svg.figsvg,#pdfbox .viz-svg{max-width:430px!important;margin-left:auto;margin-right:auto}' +
    '#pdfbox .viz button:not(.mx-btn),#pdfbox .viz select,#pdfbox .viz input{display:none!important}' +   /* .mx-btn holds the entries of a product */
    '#pdfbox .viz label:has(input[type=checkbox]),#pdfbox .viz label:has(.viz-in),#pdfbox .viz-range,#pdfbox .cam-hint{display:none!important}' +
    /* a page that only just spills over: less space and smaller figures, never smaller letters */
    '#pdfbox.tight .card,#pdfbox.tight .ex-q,#pdfbox.tight .viz{margin:0 0 8px;padding-top:9px;padding-bottom:9px}#pdfbox.tight article.ex-q[id^=sc]{padding-top:0}#pdfbox.tight .hero{padding:12px 24px;margin-bottom:8px}' +
    '#pdfbox [data-fig]{display:none!important}' +
    '#pdfbox .qa-toggle,#pdfbox .qa-item summary::after{display:none!important}#pdfbox.tight .step{margin-bottom:5px}#pdfbox.tight .steps{margin-top:4px}#pdfbox.tight .qa-item{margin:4px 0}#pdfbox.tight .qa-item summary{padding:5px 12px}' +
    '#pdfbox.tight .gfig svg,#pdfbox.tight .lab svg,#pdfbox.tight .terms svg,#pdfbox.tight svg.figsvg,#pdfbox.tight .viz-svg{max-width:320px!important}';

  /* ---------- the hidden page ---------- */
  function makeFrame(css) {
    var f = document.createElement('iframe');
    f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1;
    f.style.cssText = 'position:fixed;left:-20000px;top:0;width:' + W + 'px;height:' + H + 'px;border:0;opacity:0;pointer-events:none';
    document.body.appendChild(f);
    var d = f.contentDocument;
    d.open(); d.write('<!DOCTYPE html><html><head></head><body></body></html>'); d.close();
    var base = d.createElement('base'); base.href = location.href.split('#')[0]; d.head.appendChild(base);
    var style = d.createElement('style'); style.textContent = css; d.head.appendChild(style);
    d.documentElement.setAttribute('data-theme', document.documentElement.getAttribute('data-theme') || 'indigo');
    d.documentElement.style.setProperty('--fs', FS + 'px');
    d.body.className = 'pdfing has-refs' + (document.body.classList.contains('lefty') ? ' lefty' : '');
    var main = d.createElement('main'); main.id = 'main-content'; d.body.appendChild(main);
    var box = d.createElement('div'); box.id = 'pdfbox'; main.appendChild(box);
    return { el: f, doc: d, box: box };
  }
  function settle(doc) {
    var imgs = Array.prototype.slice.call(doc.images);
    return Promise.all(imgs.map(function (i) { return i.complete ? null : new Promise(function (r) { i.onload = i.onerror = r; }); }))
      /* every font is loaded before anything is measured: "ready" alone can answer too early, then cuts land inside a line */
      .then(function () { return doc.fonts ? Promise.all(Array.from(doc.fonts).map(function (f) { return f.load().catch(function () {}); })).then(function () { return doc.fonts.ready; }) : null; })
      .then(function () { return new Promise(function (r) { setTimeout(r, 60); }); });
  }

  /* ---------- one page copied to the hidden page, the way the teacher asked for it ---------- */
  function prepare(frame, sheet, width, o) {
    var d = frame.doc, box = frame.box;
    box.textContent = ''; box.style.width = width + 'px';
    d.getElementById('main-content').style.width = width + 'px';
    box.className = '';
    var copy = d.importNode(sheet.el, true);
    copy.removeAttribute('hidden'); copy.classList.remove('on'); box.appendChild(copy);
    if (window.WHATypeset) window.WHATypeset(copy);
    var from = sheet.el.querySelectorAll('canvas'), to = copy.querySelectorAll('canvas');
    Array.prototype.forEach.call(from, function (c, i) {
      try { var img = d.createElement('img'); img.src = c.toDataURL(); img.className = c.className; img.style.width = c.offsetWidth + 'px'; img.style.maxWidth = '100%'; to[i].replaceWith(img); } catch (e) { /* skip */ }
    });
    function each(sel, fn) { Array.prototype.forEach.call(copy.querySelectorAll(sel), fn); }
    each('img', function (i) { i.removeAttribute('loading'); });
    if (o.view === 'open') {
      each('.anim-in', function (x) { x.remove(); });
      each('li.step[hidden],.sol[hidden]', function (x) { x.hidden = false; });
      each('details', function (x) { x.open = true; });
      each('.mfig', function (x) { x.remove(); });   /* 200 MCQ graphs would make the PDF enormous: lecture graphs only */
      each('.qfig[hidden]', function (x) {
        x.hidden = false;
        if (window.WHAScene) Array.prototype.forEach.call(x.querySelectorAll('[data-scene]'), function (el) { el.textContent = ''; window.WHAScene(el); });
        if (window.WHASeq) Array.prototype.forEach.call(x.querySelectorAll('[data-seq]'), function (el) { el.textContent = ''; window.WHASeq(el); });
        if (window.WHAStat) Array.prototype.forEach.call(x.querySelectorAll('[data-stat]'), function (el) { el.textContent = ''; window.WHAStat(el); });
      });
      each('.mcq', function (q) { var opts = q.querySelectorAll('.opt'), k = +q.getAttribute('data-key'); if (opts[k]) opts[k].classList.add('ok'); });
    } else if (o.view === 'questions') {
      each('.sol', function (x) { x.hidden = true; });
      each('.opt', function (x) { x.classList.remove('ok', 'no'); });
    }
    if (!o.ink) each('.mylines', function (x) { x.remove(); });
    each('.katex', function (k) { k.style.fontSize = ''; });
    return settle(d).then(function () {
      each('ol.steps', function (ol) {
        var cs = d.defaultView.getComputedStyle(ol), max = ol.clientWidth - parseFloat(cs.paddingLeft) - 4 - 276;
        Array.prototype.forEach.call(ol.querySelectorAll('li.step:not([hidden]) .math[data-src]'), function (m) {
          var li = m.closest('li.step'), wide = !li.querySelector('.refs');
          li.classList.toggle('wide', wide);
          var r = window.WHAFitStep(m, wide ? max + 276 : max);
          if (r < 0.85 && !wide) { li.classList.add('wide'); window.WHAFitStep(m, max + 276); }
        });
      });
      window.WHAFit(box);
      each('table', function (t) {
        var q = t.closest('.qa-item,.card'); if (!q) return;
        var h = t.getBoundingClientRect().bottom - q.getBoundingClientRect().top;
        if (h > ROOM && h < ROOM * 1.15) t.classList.add('squeeze');
      });
      return settle(d).then(function () {
        var h = box.getBoundingClientRect().height;
        var over = h % ROOM;                       /* only a little would spill onto the last page */
        if (h <= ROOM || over > ROOM * 0.3) return null;
        box.classList.add('tight'); return settle(d);
      });
    });
  }

  /* ---------- where a long page may be cut ---------- */
  var KEEP = '.card,article.q,li.step,.mcq,.mrow,.qa-item,figure,.gfig,.lab,.fig,.viz,.gwrap,.callout,.ladder,.trio,.fstep,.flag,.why,.refs,.hero,.cols,.anim-in,table,li,p,header,.math';
  var ATOM = 'svg,img,canvas,tr,button,.katex,.katex-display,summary';
  function spansOf(box) {
    var d = box.ownerDocument, top = box.getBoundingClientRect().top, atoms = [], keeps = [];
    function push(list, r, extra) { if (r.height > 1) list.push([r.top - top, r.bottom - top + (extra || 0)]); }
    Array.prototype.forEach.call(box.querySelectorAll(ATOM), function (e) {
      if (e.parentElement.closest('svg,.katex')) return;
      var r = e.getBoundingClientRect(); if (r.height <= ROOM) push(atoms, r);
    });
    var walk = d.createTreeWalker(box, NodeFilter.SHOW_TEXT), n, range = d.createRange();
    while ((n = walk.nextNode())) {
      if (!n.nodeValue.trim() || n.parentElement.closest('svg,.katex,script,style')) continue;
      range.selectNodeContents(n);
      Array.prototype.forEach.call(range.getClientRects(), function (r) { push(atoms, r); });
    }
    /* a heading takes the first lines under it along */
    Array.prototype.forEach.call(box.querySelectorAll('h2,h3,h4,h5,dt,.ex-head,.q header,.qtext'), function (h) { push(keeps, h.getBoundingClientRect(), 60); });
    Array.prototype.forEach.call(box.querySelectorAll(KEEP), function (e) { var r = e.getBoundingClientRect(); if (r.height <= ROOM) push(keeps, r); });
    /* a table that opens an answer goes with its question, and with at least its first row */
    Array.prototype.forEach.call(box.querySelectorAll('table'), function (t) {
      var q = t.closest('.qa-item,.card') || t, rows = t.rows, a = q.getBoundingClientRect(), b = (rows[1] || rows[0]);
      if (b) { var end = b.getBoundingClientRect().bottom; var all = t.getBoundingClientRect().bottom; if (all - a.top <= ROOM) keeps.push([a.top - top, all - top]); else if (end - a.top < ROOM * 0.5) keeps.push([a.top - top, end - top]); }
    });
    /* the closing "Answer" step never goes alone to a new page: the step before it goes with it */
    Array.prototype.forEach.call(box.querySelectorAll('ol, ul'), function (l) {
      var li = l.querySelectorAll(':scope > li.step'); if (li.length < 2) return;
      var prev = li[li.length - 2], maths = prev.querySelectorAll('.math'), from = maths.length ? maths[maths.length - 1] : prev;
      var a = from.getBoundingClientRect(), b = li[li.length - 1].getBoundingClientRect();
      if (b.bottom - a.top <= ROOM * 0.8) keeps.push([a.top - top, b.bottom - top]);
    });
    return { atoms: atoms, keeps: keeps };
  }

  /* second check, on the drawn picture itself: a cut must run through plain background (borders going down are fine),
     never through letters, a number or a line of a table. If it does, it moves up to the nearest clean place. */
  function cleanCut(img, x, y, w, floor) {
    var up = 160, band = 5, c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = up + band;
    var g = c.getContext('2d', { willReadFrequently: true }), y0 = Math.max(0, Math.floor(y) - up);
    g.drawImage(img, x, y0, c.width, c.height, 0, 0, c.width, c.height);
    var d = g.getImageData(0, 0, c.width, c.height).data, W4 = c.width * 4;
    function same(a, b) { for (var i = 0; i < W4; i += 4) if (Math.abs(d[a * W4 + i] - d[b * W4 + i]) + Math.abs(d[a * W4 + i + 1] - d[b * W4 + i + 1]) + Math.abs(d[a * W4 + i + 2] - d[b * W4 + i + 2]) > 24) return false; return true; }
    for (var k = Math.floor(y) - y0; k >= 2 && y0 + k > floor; k--) {
      if (same(k, k - 2) && same(k, k - 1) && same(k, k + 1) && same(k, k + 2)) return y0 + k;
    }
    return y;
  }
  function freeAt(y, spans) {                      /* the lowest place at or above y that cuts through nothing */
    for (var guard = 0; guard < 2000; guard++) {
      var low = y;
      for (var i = 0; i < spans.length; i++) if (spans[i][0] < low - 0.5 && spans[i][1] > low + 0.5) low = spans[i][0];
      if (low === y) return y;
      y = low - 1;
    }
    return y;
  }
  var FIT = 1.08;   /* a last piece only a little longer than a page is drawn slightly smaller instead of spilling a line or two */
  function cutsFor(total, spans) {
    var cuts = [0], from = 0, all = spans.atoms.concat(spans.keeps);
    var end = 0; spans.atoms.forEach(function (s) { end = Math.max(end, s[1]); });
    while (total - from > ROOM * FIT && end > from + ROOM && cuts.length < 60) {   /* empty padding never gets its own page */
      var lim = from + ROOM, y = freeAt(lim, all);
      if (y < from + ROOM * 0.15) y = freeAt(lim, spans.atoms);
      if (y <= from + 20) y = lim;
      cuts.push(y); from = y;
    }
    cuts.push(total);
    return cuts;
  }

  /* ---------- the hidden page drawn by the browser itself ---------- */
  function picture(frame, css, height) {
    var d = frame.doc, copy = d.documentElement.cloneNode(true);
    Array.prototype.forEach.call(copy.querySelectorAll('style,base,script'), function (x) { x.remove(); });
    var style = d.createElement('style'); style.textContent = css; copy.querySelector('head').appendChild(style);
    var waits = Array.prototype.map.call(copy.querySelectorAll('img'), function (img) {
      var src = img.getAttribute('src') || '';
      if (!src || src.indexOf('data:') === 0) return null;
      return dataUrl(new URL(src, location.href).href).then(function (u) { img.setAttribute('src', u || 'data:,'); });
    });
    return Promise.all(waits).then(function () {
      var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + height + '" style="font-size:16px"><foreignObject x="0" y="0" width="100%" height="100%">' +
        new XMLSerializer().serializeToString(copy).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '') + '</foreignObject></svg>';
      return new Promise(function (res, rej) {
        var img = new Image();
        img.onload = function () { (img.decode ? img.decode() : Promise.resolve()).catch(function () {}).then(function () { setTimeout(function () { res(img); }, 40); }); };
        img.onerror = function () { rej(new Error('a page could not be drawn')); };
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      });
    });
  }

  /* ---------- side notes: the same paper as on screen ---------- */
  function noteFont(r) { return (r.i ? 'italic ' : '') + (r.b ? '700 ' : '500 ') + '18px ' + FONT; }
  function notesPaper(sheet, o) {
    var nw = Math.max(300, Math.min(520, sheet.width)), s = PANEL / nw, lh = sheet.lineHeight;
    var g = document.createElement('canvas').getContext('2d');
    var runs = (sheet.runs || []).slice(); while (runs.length && !runs[runs.length - 1].some(function (r) { return r.t.trim(); })) runs.pop();
    var text = o.side && sheet.text ? window.WHARich.wrap(g, runs, nw - 30, noteFont) : [];
    var ink = o.ink ? sheet.strokes : [];
    var bottom = Math.max(text.length * lh + 14, window.WHAInk.bottom(ink, nw));
    var perPage = Math.floor((ROOM / s - 14) / lh) * lh;
    return { nw: nw, s: s, lh: lh, text: text, ink: ink, any: !!(text.length || ink.length), parts: Math.max(1, Math.ceil((bottom - 14) / perPage)), per: perPage };
  }
  function drawNotes(g, p, part, x, o) {
    g.fillStyle = '#ffffff'; g.fillRect(x - GAP / 2, HEAD, W - x + GAP / 2, H - HEAD);
    g.fillStyle = '#dbe1f1'; g.fillRect(x - GAP / 2, HEAD, 2, H - HEAD);
    g.save(); g.translate(x, HEAD + 4); g.scale(p.s, p.s);
    var top = p.lh >= 36 ? 8 : 14, from = part ? part * p.per + top : 0;   /* later pages start exactly on a line */
    g.beginPath(); g.rect(0, 0, p.nw, p.per + 14); g.clip();
    if (o.lines) {
      g.fillStyle = '#c7d2fe';
      var rule = p.lh >= 36 ? 28 : 23;
      for (var y = (part ? 0 : top) + rule; y < p.per + 14; y += p.lh) g.fillRect(0, y, p.nw, 1);
    }
    g.translate(0, -from);
    g.fillStyle = '#0f172a'; g.font = '500 18px ' + FONT; g.textBaseline = 'alphabetic';
    var base = top + p.lh / 2 + 6;
    window.WHARich.draw(g, p.text, 16, base, p.lh, noteFont, [3, 1.6]);
    window.WHAInk.paint(g, p.ink, p.nw);
    g.restore();
  }

  /* ---------- page heading ---------- */
  var logo = new Image(); logo.src = '../assets/logo-mark.webp';
  function clip(g, text, width) {
    if (g.measureText(text).width <= width) return text;
    while (text.length > 1 && g.measureText(text + '…').width > width) text = text.slice(0, -1);
    return text.trim() + '…';
  }
  function heading(g, title, right) {
    var y = HEAD / 2 + 2;
    g.textBaseline = 'middle'; g.textAlign = 'left';
    var lw = 0;
    if (logo.complete && logo.naturalWidth) { lw = 36; var lh = lw * logo.naturalHeight / logo.naturalWidth; g.drawImage(logo, M, y - lh / 2 - 1, lw, lh); lw += 8; }
    g.fillStyle = '#0f172a'; g.font = '800 18px Montserrat, ' + FONT;
    g.fillText('W.H. Academy', M + lw, y); var used = lw + g.measureText('W.H. Academy').width;
    g.font = '600 15px ' + FONT; g.textAlign = 'right'; g.fillStyle = '#334155';
    g.fillText(right, W - M, y); var rw = g.measureText(right).width;
    g.textAlign = 'left';
    var x = M + used + 26;
    g.fillText(clip(g, title, W - M - rw - 26 - x), x, y);
    g.fillStyle = '#4f46e5'; g.fillRect(M, HEAD - 6, W - M * 2, 2);
  }

  /* ---------- a minimal PDF: one JPEG per page ---------- */
  function bytes(str) { var u = new Uint8Array(str.length); for (var i = 0; i < str.length; i++) u[i] = str.charCodeAt(i) & 255; return u; }
  function pdfBlob(pages) {
    var parts = [], offs = [], len = 0, PW = 841.89, PH = Math.round(PW * H / W * 100) / 100;
    function add(x) { var u = typeof x === 'string' ? bytes(x) : x; parts.push(u); len += u.length; }
    function obj(n, head, stream) { offs[n] = len; add(n + ' 0 obj\n' + head); if (stream) { add('\nstream\n'); add(stream); add('\nendstream'); } add('\nendobj\n'); }
    add('%PDF-1.4\n');
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, '<< /Type /Pages /Count ' + pages.length + ' /Kids [' + pages.map(function (p, i) { return (3 + i * 3) + ' 0 R'; }).join(' ') + '] >>');
    pages.forEach(function (p, i) {
      var n = 3 + i * 3, draw = 'q ' + PW + ' 0 0 ' + PH + ' 0 0 cm /Im0 Do Q';
      obj(n, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + PW + ' ' + PH + '] /Resources << /XObject << /Im0 ' + (n + 2) + ' 0 R >> >> /Contents ' + (n + 1) + ' 0 R >>');
      obj(n + 1, '<< /Length ' + draw.length + ' >>', draw);
      obj(n + 2, '<< /Type /XObject /Subtype /Image /Width ' + p.w + ' /Height ' + p.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + p.jpg.length + ' >>', p.jpg);
    });
    var count = 3 + pages.length * 3, xref = len;
    add('xref\n0 ' + count + '\n0000000000 65535 f \n');
    for (var i = 1; i < count; i++) add(('000000000' + offs[i]).slice(-10) + ' 00000 n \n');
    add('trailer\n<< /Size ' + count + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
    return new Blob(parts, { type: 'application/pdf' });
  }
  function download(blob, name) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; a.style.display = 'none';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
  }

  /* ---------- build ---------- */
  /* o: sheets [{el, number, total, text, strokes, width, lineHeight}], view 'screen'|'open'|'questions', side, ink, lines, title, name, progress */
  function build(o) {
    var out = [], bg = getComputedStyle(document.body).backgroundColor, frame = null, full = null;
    if (!bg || /rgba\([^)]*,\s*0\)$/.test(bg) || bg === 'transparent') bg = '#f4f6ff';
    var fonts = document.fonts ? Promise.all(['500 18px Poppins', '700 18px Poppins', 'italic 500 18px Poppins', 'italic 700 18px Poppins', '600 15px Poppins', '800 18px Montserrat'].map(function (f) { return document.fonts.load(f); })) : null;
    function one(css, sheet) {
      var p = notesPaper(sheet, o), side = p.any, width = side ? CW_NOTES : CW_PLAIN;
      return prepare(frame, sheet, width, o).then(function () {
        var box = frame.box, br = box.getBoundingClientRect(), total = Math.ceil(br.height);
        var spans = spansOf(box), cuts = cutsFor(total, spans);
        var ink = o.ink && window.WHAExPen && window.WHAExPen.inkIn ? window.WHAExPen.inkIn(function (id) { return frame.doc.getElementById(id); }) : [];
        var left = br.left, top = br.top;
        return picture(frame, css, Math.max(H, total + 40)).then(function (img) {
          for (var q = 1; q < cuts.length - 1; q++) cuts[q] = cleanCut(img, Math.max(0, left), top + cuts[q], width, top + cuts[q - 1] + 40) - top;
          for (var q2 = cuts.length - 1; q2 > 0; q2--) while (cuts[q2] - cuts[q2 - 1] > ROOM * FIT) cuts.splice(q2, 0, cleanCut(img, Math.max(0, left), top + cuts[q2 - 1] + ROOM, width, top + cuts[q2 - 1] + 40) - top);
          /* a slice with nothing on it (only the bottom padding of a card) is not a page */
          for (var k = cuts.length - 2; k >= 0 && cuts.length > 2; k--) {
            if (!spans.atoms.some(function (s) { return s[1] > cuts[k] + 2 && s[0] < cuts[k + 1] - 2; })) cuts.splice(k + 1, 1);
          }
          var content = cuts.length - 1, count = Math.max(content, side ? p.parts : 0);
          for (var i = 0; i < count; i++) {
            var c = document.createElement('canvas'); c.width = Math.round(W * SCALE); c.height = Math.round(H * SCALE);
            var g = c.getContext('2d'); g.scale(SCALE, SCALE);
            g.fillStyle = bg; g.fillRect(0, 0, W, H);
            if (side) drawNotes(g, i < p.parts ? p : { s: p.s, nw: p.nw, lh: p.lh, per: p.per, text: [], ink: [] }, i < p.parts ? i : 0, W - M - PANEL, o);   /* notes are written once, never repeated */
            heading(g, o.title, 'Page ' + sheet.number + ' of ' + sheet.total + (i ? ' (continued)' : ''));
            if (i < content) {
              var from = cuts[i], len = cuts[i + 1] - from, x = side ? M : (W - width) / 2;
              var small = len > ROOM ? ROOM / len : 1;
              g.save(); g.translate(x + width * (1 - small) / 2, HEAD + 4); g.scale(small, small); g.beginPath(); g.rect(-4, 0, width + 8, len); g.clip();
              g.translate(-left, -top - from); g.drawImage(img, 0, 0);
              ink.forEach(function (it) { it.draw(g); });
              g.restore();
            }
            var jpg = atob(c.toDataURL('image/jpeg', 0.9).split(',')[1]);
            out.push({ w: c.width, h: c.height, jpg: bytes(jpg), sheet: sheet.number });
            c.width = c.height = 0;
          }
        });
      });
    }
    return Promise.all([pageCss(), fonts]).then(function (r) {
      var css = r[0];
      frame = makeFrame(css);
      return settle(frame.doc).then(function () {
        return o.sheets.reduce(function (chain, sheet, n) {
          return chain.then(function () { if (o.progress) o.progress(n, o.sheets.length); return one(css, sheet); });
        }, Promise.resolve());
      });
    }).then(function () { frame.el.remove(); download(pdfBlob(out), o.name); return out.length; },
      function (e) { if (frame) frame.el.remove(); throw e; });
  }

  /* ---------- the download window ---------- */
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function fileName(title, part) { return 'WHA ' + (title + (part ? ' ' + part : '')).replace(/[^\w.-]+/g, ' ').trim().slice(0, 90) + ' ' + today() + '.pdf'; }
  function lectureTitle() { var h = document.querySelector('#main-content .hero h1'); return h ? h.textContent : 'Notes'; }

  /** "1,3,5-8,12" -> {list:[1,3,5,6,7,8,12]} or {error:'...'} */
  function parsePages(text, total) {
    var t = String(text).replace(/[–—]/g, '-').replace(/\s*-\s*/g, '-').trim();
    if (!t) return { error: 'Type page numbers, for example 1,3,5-8, or tick the pages below.' };
    var seen = {}, bits = t.split(/[,\s]+/).filter(Boolean);
    for (var i = 0; i < bits.length; i++) {
      var m = /^(\d+)(?:-(\d+))?$/.exec(bits[i]);
      if (!m) return { error: '"' + bits[i] + '" is not a page number or a range. Use numbers like 4 or ranges like 2-6.' };
      var a = +m[1], b = m[2] === undefined ? a : +m[2];
      if (a < 1 || b < 1) return { error: 'Page numbers start at 1.' };
      if (a > total || b > total) return { error: 'There is no page ' + Math.max(a, b) + '. This lecture has ' + total + ' pages.' };
      if (a > b) return { error: 'The range ' + bits[i] + ' is backwards. Write ' + b + '-' + a + '.' };
      for (var k = a; k <= b; k++) seen[k] = 1;
    }
    return { list: Object.keys(seen).map(Number).sort(function (x, y) { return x - y; }) };
  }
  function compact(list) {
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var j = i; while (list[j + 1] === list[j] + 1) j++;
      out.push(j > i + 1 ? list[i] + '-' + list[j] : j === i + 1 ? list[i] + ',' + list[j] : String(list[i])); i = j;
    }
    return out.join(',');
  }
  function pageName(sheet) {
    var h = sheet.el.querySelector('.qno,.ex-head h2,h1,h2,h3');
    var q = sheet.el.querySelector('.qtext');
    var t = (h ? h.textContent : sheet.el.textContent).replace(/\s+/g, ' ').trim();
    if (q && h && h.classList.contains('qno')) { var c = q.cloneNode(true); Array.prototype.forEach.call(c.querySelectorAll('.katex-mathml'), function (x) { x.remove(); }); t += ': ' + c.textContent.replace(/\s+/g, ' ').trim(); }
    return t.slice(0, 60);
  }

  var dlg = null;
  function close() { if (dlg && !busy) { dlg.remove(); dlg = null; } }
  function radio(name, value, label, on) { var l = el('label', 'pd-row'), i = el('input'); i.type = 'radio'; i.name = name; i.value = value; i.checked = !!on; l.appendChild(i); l.appendChild(el('span', '', label)); return l; }
  function check(id, label, on) { var l = el('label', 'pd-row'), i = el('input'); i.type = 'checkbox'; i.id = id; i.checked = on; l.appendChild(i); l.appendChild(el('span', '', label)); return l; }
  function open() {
    if (dlg) return;
    var pages = window.WHASheets(), here = window.WHACurrentPage() + 1, total = pages.length;
    if (!total) return;
    dlg = el('div', 'pd-back');
    var box = el('div', 'pd'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Download PDF');
    var head = el('div', 'pd-head'); head.appendChild(el('h3', '', 'Download PDF'));
    var x = el('button', 'nb', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.addEventListener('click', close); head.appendChild(x); box.appendChild(head);
    var body = el('div', 'pd-body');
    var s1 = el('fieldset'); s1.appendChild(el('legend', '', 'Which pages'));
    s1.appendChild(radio('pd-scope', 'all', 'Whole lecture (' + total + ' pages)', true));
    s1.appendChild(radio('pd-scope', 'current', 'Current page only (page ' + here + ')'));
    s1.appendChild(radio('pd-scope', 'pick', 'Selected pages or ranges'));
    var input = el('input', 'pd-in'); input.type = 'text'; input.placeholder = 'e.g. 1,3,5-8,12'; input.setAttribute('aria-label', 'Page numbers');
    s1.appendChild(input);
    var list = el('div', 'pd-list');
    pages.forEach(function (p) { var row = check('', p.number + '. ' + pageName(p), false); row.firstChild.value = p.number; list.appendChild(row); });
    s1.appendChild(list); body.appendChild(s1);
    var s2 = el('fieldset'); s2.appendChild(el('legend', '', 'Solutions and boxes'));
    s2.appendChild(radio('pd-view', 'screen', 'As on screen now', true));
    s2.appendChild(radio('pd-view', 'open', 'All solutions and boxes open'));
    body.appendChild(s2);
    var s3 = el('fieldset'); s3.appendChild(el('legend', '', 'Include'));
    s3.appendChild(check('pd-side', 'Typed side notes', true));
    s3.appendChild(check('pd-ink', 'Drawings (side notes, pen and graph lines)', true));
    s3.appendChild(check('pd-lines', 'Ruled lines in the notes', window.WHAInk.linesOn()));
    body.appendChild(s3);
    box.appendChild(body);
    var msg = el('p', 'pd-msg'); msg.setAttribute('role', 'status'); box.appendChild(msg);
    var go = el('button', 'btn pd-go', '⬇ Download'); go.type = 'button'; box.appendChild(go);
    dlg.appendChild(box); document.body.appendChild(dlg);
    /* a press outside the box closes it */
    var outside = false;
    dlg.addEventListener('pointerdown', function (e) { outside = e.target === dlg; });
    dlg.addEventListener('click', function (e) { if (outside && e.target === dlg) close(); });

    function value(n) { return box.querySelector('input[name="' + n + '"]:checked').value; }
    function pickOn() { box.querySelector('input[value="pick"]').checked = true; }
    function ticks(nums) { Array.prototype.forEach.call(list.querySelectorAll('input'), function (i) { i.checked = nums.indexOf(+i.value) >= 0; }); }
    function say(text, bad) { msg.textContent = text; msg.classList.toggle('bad', !!bad); }
    input.addEventListener('input', function () {
      pickOn(); var r = parsePages(input.value, total);
      ticks(r.list || []); say(r.error || r.list.length + ' page(s) selected.', !!r.error);
    });
    list.addEventListener('change', function () {
      pickOn(); var nums = Array.prototype.filter.call(list.querySelectorAll('input'), function (i) { return i.checked; }).map(function (i) { return +i.value; });
      input.value = compact(nums); say(nums.length + ' page(s) selected.');
    });
    go.addEventListener('click', function () {
      if (busy) return;
      var scope = value('pd-scope'), nums;
      if (scope === 'all') nums = pages.map(function (p) { return p.number; });
      else if (scope === 'current') nums = [here];
      else { var r = parsePages(input.value, total); if (r.error) { say(r.error, true); input.focus(); return; } nums = r.list; }
      var chosen = pages.filter(function (p) { return nums.indexOf(p.number) >= 0; });
      run({
        sheets: chosen, view: value('pd-view'), side: box.querySelector('#pd-side').checked, ink: box.querySelector('#pd-ink').checked,
        lines: box.querySelector('#pd-lines').checked, title: lectureTitle(), name: fileName(lectureTitle(), scope === 'all' ? '' : 'p' + compact(nums))
      }, go, say);
    });
    go.focus();
  }
  function run(o, button, say) {
    busy = true; button.disabled = true;
    o.progress = function (i, n) { say('Making the PDF… ' + Math.round(i / n * 100) + '%'); };
    say('Making the PDF…');
    return build(o).then(function (n) { say('Saved to Downloads: ' + o.name + ' (' + n + (n === 1 ? ' page)' : ' pages)')); },
      function (e) { say('The PDF could not be made: ' + e.message, true); }).then(function () { busy = false; button.disabled = false; });
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });

  /* one scenario test as a question paper: no window, progress on its own button */
  function test(set, button) {
    if (busy) return;
    var sheets = window.WHASheets(set).map(function (p, i, all) { p.number = i + 1; p.total = all.length; p.text = ''; p.strokes = []; return p; });
    var title = set.querySelector('summary').textContent, label = button.textContent;
    run({ sheets: sheets, view: 'questions', side: false, ink: false, lines: false, title: title, name: fileName(title, 'questions') }, button,
      function (text) { button.textContent = text; clearTimeout(button._t); if (/^(Saved|The PDF)/.test(text)) button._t = setTimeout(function () { button.textContent = label; }, 5000); });
  }

  window.WHANotesPdf = { open: open, test: test, parsePages: parsePages, build: build };
})();
