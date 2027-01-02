/* W.H. Academy Teacher Notes viewer. One viewer for every chapter: data/<key>.json built from the site's own content.
   No student data. The data files are encrypted: the backend gives a chapter's key only to an admin or to that class's teacher (notes/open). */
(function () {
  'use strict';
  /* KaTeX has no shapes for these typed characters; write them as commands */
  var UNI = { '½': '\\tfrac{1}{2}', '⅙': '\\tfrac{1}{6}', 'î': '\\hat{\\imath}', 'ĵ': '\\hat{\\jmath}', 'û': '\\hat{u}' };
  function plain(s) { return s.replace(/[½⅙îĵû]/g, function (c) { return UNI[c]; }); }
  var MATHS = 'Mathematics';
  var BOOKS = [
    { cls: 6, sub: MATHS, chapters: [
      { n: 9, key: 'c6m-ch9', title: 'Statistical Data Handling', about: 'Pie charts, line graphs, choosing a diagram', sign: '360°' }] },
    { cls: 11, sub: MATHS, chapters: [
      { n: 1, key: 'c11m-ch1', title: 'Complex Numbers', about: 'Argand plane, polar form, equations', sign: 'z = x + iy' },
      { n: 2, key: 'c11m-ch2', title: 'Matrices and Determinants', about: 'Determinants, rank, inverse, linear systems', sign: '|A| ≠ 0' },
      { n: 3, key: 'c11m-ch3', title: 'Vectors', about: 'Dot and cross product, volume, applications', sign: 'a⃗ · b⃗' },
      { n: 4, key: 'c11m-ch4', title: 'Sequences and Series', about: 'A.P., G.P., H.P., sigma, leasing', sign: 'Σ' }] }];
  BOOKS.forEach(function (b) { b.chapters.forEach(function (c) { c.book = b; }); });
  var ALL = BOOKS.reduce(function (list, b) { return list.concat(b.chapters); }, []);
  var $ = function (id) { return document.getElementById(id); };
  var main = $('main-content'), side = $('side'), data = null, anims = null, cur = -1;
  /* the chapter is in the address (?c=2 for Class 11, ?k=c6m-ch9 for others), so the pen's ink, which is keyed by address, never mixes */
  var params = new URLSearchParams(location.search);
  var chapter = ALL.filter(function (c) { return params.get('k') ? c.key === params.get('k') : c.book.cls === 11 && c.n === +params.get('c'); })[0];
  function get(k, d) { try { var v = localStorage.getItem('wha:tn:' + k); return v === null ? d : v; } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem('wha:tn:' + k, v); } catch (e) { /* private mode */ } }
  /* opened without a chapter (the dashboard tab): class, subject and chapter cards first. A #page alone is the old Unit 1 address. */
  var home = !chapter && !location.hash;
  if (!chapter) chapter = ALL.filter(function (c) { return c.key === 'c11m-ch1'; })[0];
  var chap = chapter.key;
  window.WHAChapter = chapter;

  /* ---- who is reading: the dashboard leaves a 12-hour pass; the backend turns it into this person's chapter keys ---- */
  var API = 'https://api.whacademypk.com', API_KEY = 'Jdb-iJByoQ-WA0UwlQrorQOH77buDQjepPH0y2SsDyo';   /* the dashboards' public key */
  var access = { keys: {}, classes: [], subjects: [] };
  function stored(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function keep(k, v) { try { if (v) localStorage.setItem(k, JSON.stringify(v)); else localStorage.removeItem(k); } catch (e) { /* private mode */ } }
  function signInError(text) { var e = new Error(text || 'Please sign in, then open Teacher Notes from your dashboard.'); e.signIn = true; return e; }
  function askKeys(pass) {
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ operation: 'notes/open', apiKey: API_KEY, pass: pass, chapters: ALL.map(function (c) { return c.key; }) }) })
      .then(function (r) { return r.json(); }).then(function (j) {
        if (!j.success) { var e = new Error((j.error && j.error.message) || 'The notes could not be opened.'); e.signIn = !!(j.error && /AUTH/.test(j.error.code)); throw e; }
        keep('wha:notes_open', { pass: pass, data: j.data });
        return j.data;
      });
  }
  /* the answer is remembered for this pass, so a new tab opens without waiting */
  function open() {
    var p = stored('wha:notes_pass');
    if (!p || !p.pass || !(p.until > Date.now())) { keep('wha:notes_open', null); return Promise.reject(signInError()); }
    var c = stored('wha:notes_open');
    var got = c && c.pass === p.pass && c.data ? Promise.resolve(c.data) : askKeys(p.pass);
    return got.then(function (d) { access = d; return p.pass; });
  }
  function bytes(b64) { var s = atob(b64), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
  function unseal(j, key) {
    return crypto.subtle.importKey('raw', bytes(access.keys[key]), 'AES-GCM', false, ['decrypt'])
      .then(function (k) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(j.iv) }, k, bytes(j.data)); })
      .then(function (plainZip) { return new Response(new Blob([plainZip]).stream().pipeThrough(new DecompressionStream('gzip'))).json(); });
  }
  function fetchSealed(key) { return fetch('data/' + key + '.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }); }
  function loadChapter(key, pass) {
    if (!access.keys[key]) return Promise.reject(signInError('This chapter is not in your classes.'));
    return fetchSealed(key).then(function (j) {
      /* a remembered key can be old (the notes were locked again): ask once more before giving up */
      return unseal(j, key).catch(function () { keep('wha:notes_open', null); return askKeys(pass).then(function (d) { access = d; return unseal(j, key); }); });
    });
  }
  function refuse(e) {
    main.textContent = '';
    var box = document.createElement('section'); box.className = 'home';
    function add(tag, text, to) { var el = document.createElement(tag); el.textContent = text; (to || box).appendChild(el); return el; }
    add('h1', e.signIn ? 'Teacher Notes are locked' : 'Could not load the notes');
    add('p', e.message);
    var row = add('p', '');
    add('a', 'Teacher dashboard', row).href = '../teacher.html';
    row.appendChild(document.createTextNode('  ·  '));
    add('a', 'Admin dashboard', row).href = '../index.html';
    main.appendChild(box);
  }
  function profile() { return access; }
  function allowed(book) { return book ? book.chapters.filter(function (c) { return !!access.keys[c.key]; }) : []; }
  function uniq(list) { return list.filter(function (x, i) { return list.indexOf(x) === i; }); }
  function classes() {
    var mine = (profile().classes || []).map(function (c) { return parseInt(String(c).replace(/\D+/g, ''), 10); }).filter(function (c) { return c >= 1 && c <= 12; });
    return uniq(mine.length ? mine : BOOKS.map(function (b) { return b.cls; })).sort(function (a, b) { return a - b; });
  }
  function subjects(cls) {
    var mine = uniq((profile().subjects || []).map(function (x) { x = String(x).trim(); return /^math/i.test(x) ? MATHS : x; }).filter(Boolean));
    return mine.length ? mine : uniq(BOOKS.filter(function (b) { return b.cls === cls; }).map(function (b) { return b.sub; }).concat(MATHS));
  }
  /* the class and subject the cards are for: taken from the address, or chosen by itself when there is only one */
  function chosen() {
    var cl = classes(), cls = +params.get('cls') || (cl.length === 1 ? cl[0] : 0);
    var su = cls ? subjects(cls) : [], sub = params.get('sub') || (su.length === 1 ? su[0] : '');
    return { classes: cl, cls: cls, subjects: su, sub: sub };
  }
  function bookOf(cls, sub) { return BOOKS.filter(function (b) { return b.cls === cls && b.sub === sub; })[0]; }
  function cardsHref(cls, sub) { return 'index.html?cls=' + cls + (sub ? '&sub=' + encodeURIComponent(sub) : ''); }

  /* Unit 1 of Class 11 keeps its old address (its pen writing is saved against it); the #page tells it apart from the cards */
  function hrefOf(c) {
    if (c.book.cls !== 11) return 'index.html?k=' + c.key;
    return c.n > 1 ? 'index.html?c=' + c.n : 'index.html#' + get('page:' + c.key, 'exam');
  }
  function link(list, href, small, text, current) {
    var a = document.createElement('a'); a.href = href;
    if (small) { var s = document.createElement('small'); s.textContent = small; a.appendChild(s); }
    else a.className = 'all';
    a.appendChild(document.createTextNode(text));
    if (current) a.setAttribute('aria-current', 'true');
    list.appendChild(a);
  }
  function chapterLinks() {
    var list = $('chaplist'), at = home ? chosen() : { cls: chapter.book.cls, sub: chapter.book.sub }, book = bookOf(at.cls, at.sub);
    if (classes().length > 1) link(list, 'index.html', '', 'All classes', home && !at.cls);
    if (!at.cls) return;
    link(list, cardsHref(at.cls, at.sub), '', 'All chapters', home && !!at.sub);
    allowed(book).forEach(function (c) { link(list, hrefOf(c), 'Unit ' + c.n, c.title, !home && c.key === chap); });
  }
  function cards() {
    var at = chosen(), last = get('last', ''), box = document.createElement('section'); box.className = 'home';
    function add(tag, text, to) { var e = document.createElement(tag); e.textContent = text; (to || box).appendChild(e); return e; }
    add('h1', !at.cls ? 'Choose a class' : !at.sub ? 'Choose a subject' : 'Choose a chapter');
    add('p', !at.cls ? 'Your classes' : 'Class ' + at.cls + (at.sub ? ' · ' + at.sub : '') + ' · FBISE');
    var grid = document.createElement('div'); grid.className = 'chapgrid'; box.appendChild(grid);
    function card(i, href, parts) {
      var a = document.createElement(href ? 'a' : 'div'); a.className = 'chapcard c' + (i % 6 + 1); if (href) a.href = href;
      [['small', parts[0]], ['em', parts[1]], ['b', parts[2]], ['span', parts[3]]].forEach(function (x) { add(x[0], x[1], a); });
      grid.appendChild(a);
    }
    function count(cls, sub) { return allowed(bookOf(cls, sub)).length; }
    function ready(n) { return n ? n + (n === 1 ? ' chapter ready' : ' chapters ready') : 'Notes coming soon'; }
    if (!at.cls) at.classes.forEach(function (c, i) {
      var n = subjects(c).reduce(function (t, s) { return t + count(c, s); }, 0);
      card(i, cardsHref(c), [c >= 9 ? 'Secondary' : c >= 6 ? 'Middle section' : 'Primary', String(c), 'Class ' + c, ready(n)]);
    });
    else if (!at.sub) at.subjects.forEach(function (s, i) {
      var n = count(at.cls, s);
      card(i, n ? cardsHref(at.cls, s) : '', ['Class ' + at.cls, s.charAt(0), s, ready(n)]);
    });
    else if (!count(at.cls, at.sub)) add('p', 'Notes for this class and subject are coming soon.');
    else allowed(bookOf(at.cls, at.sub)).forEach(function (c, i) {
      card(at.cls === 11 ? c.n - 1 : i, hrefOf(c), ['Unit ' + c.n + (c.key === last ? ' · last opened' : ''), c.sign, c.title, c.about]);
    });
    main.textContent = ''; main.appendChild(box);
  }

  /* \( \) and \[ \] inside our own built content */
  function typeset(root, later_) {
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), nodes = [], n;
    while ((n = w.nextNode())) if (/\\[(\[]/.test(n.nodeValue) && !n.parentNode.closest('.katex,script,style') && !(root === main && n.parentNode.closest('details.set:not([open])'))) nodes.push(n);
    /* a long page shows at once: the top is set now, the rest a little at a time. Other roots (PDF copies) are set in one go. */
    if ((root === main || later_) && nodes.length > 40) {
      var left = nodes.slice(40); nodes = nodes.slice(0, 40);
      (function more() { setTimeout(function () { var part = left.splice(0, 60).filter(function (t) { return t.isConnected; }); part.forEach(setOne); if (left.length) more(); }, 40); })();
    }
    nodes.forEach(setOne);
    function setOne(t) {
      if (!t.parentNode) return;
      var parts = t.nodeValue.split(/(\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\))/), f = document.createDocumentFragment();
      parts.forEach(function (s) {
        if (!s) return;
        var block = s.slice(0, 2) === '\\[', inline = s.slice(0, 2) === '\\(';
        if (!block && !inline) { f.appendChild(document.createTextNode(s)); return; }
        var el = document.createElement(block ? 'div' : 'span');
        if (block) el.className = 'kx';
        try { window.katex.render(plain(window.WHAMath.sizeBrackets(s.slice(2, -2))), el, { displayMode: block, throwOnError: false }); } catch (e) { el.textContent = s; }
        f.appendChild(el);
      });
      t.parentNode.replaceChild(f, t);
    }
  }

  window.WHATypeset = typeset;
  main.addEventListener('toggle', function (e) { if (e.target.matches('details.set') && e.target.open) typeset(e.target, true); }, true);

  /* Solution steps: joined when there is room, short lines when there is not. */
  function tex(host, src) {
    var d = host.ownerDocument.createElement('div'); d.className = 'blk';
    try { window.katex.render(plain(window.WHAMath.sizeBrackets(src)), d, { displayMode: true, throwOnError: false }); } catch (e) { d.textContent = src; }
    host.appendChild(d); return d;
  }
  function wide(d, max) { var k = d.querySelector('.katex-html'); return k && k.getBoundingClientRect().width > max + 1; }
  /* One line for every matrix entry; the two-line form from the data is used only when the screen is too narrow for that. */
  function fitStep(el, max) {
    el.classList.remove('prose');
    var src = el.getAttribute('data-src'), one = window.WHAMath.columns(src);
    var best = attempt(el, one, max);
    var split = false;
    if (best.scale < 0.72 && one !== src) { var two = attempt(el, window.WHAMath.tidy(src), max); if (two.scale > best.scale) { best = two; split = true; } }
    if (best.scale < 0.75 && prose(el, src, max)) return 0;
    el.style.fontSize = best.scale < 1 ? Math.max(0.48, best.scale) + 'em' : '';
    el.classList.toggle('over', best.scale < 0.48);          /* still too wide: this one line can be swiped */
    el.textContent = '';
    if (best.out) best.out.forEach(function (s) { tex(el, s); }); else { el.textContent = src; typeset(el); }
    return split ? 0 : best.scale;
  }
  /* A step that is too wide and has English words in it (narrow screens): the words are written as ordinary text,
     which wraps, and each equation gets its own line, instead of one wide block that has to be swiped. */
  function rows(body) {                                /* cut at \\ but never inside a matrix or a { } group */
    var out = [], env = 0, br = 0, from = 0, re = /\\begin\{|\\end\{|\\\\(\[\d+pt\])?|\\[{}]|\\[a-zA-Z]+|\\.|[{}]/g, m;
    while ((m = re.exec(body))) {
      var t = m[0];
      if (t === '\\begin{') { env++; br++; } else if (t === '\\end{') { env--; br++; }
      else if (t === '{') br++; else if (t === '}') br--;
      else if (t.slice(0, 2) === '\\\\' && !env && !br) { out.push(body.slice(from, m.index)); from = re.lastIndex; }
    }
    out.push(body.slice(from));
    return out.map(function (r) { return r.replace(/^\s*&/, '').replace(/&=/g, '=').trim(); }).filter(Boolean);
  }
  function pieces(row) {                               /* [{t: words} | {m: maths}] */
    var out = [], depth = 0, from = 0, i;
    for (i = 0; i < row.length; i++) {
      if (depth === 0 && row.slice(i, i + 6) === '\\text{') {
        var j = i + 6, d = 1;
        for (; j < row.length && d; j++) d += row[j] === '{' ? 1 : row[j] === '}' ? -1 : 0;
        out.push({ m: row.slice(from, i) }, { t: row.slice(i + 6, j - 1) }); i = j - 1; from = j;
      } else if (row[i] === '\\' && /[{}\\]/.test(row[i + 1] || '')) i++;
      else if (row[i] === '{') depth++; else if (row[i] === '}') depth--;
    }
    out.push({ m: row.slice(from) });
    out.forEach(function (p) { if (p.m !== undefined) p.m = p.m.replace(/^(\s|~|\{\}(?!=)|\\qquad|\\quad)+|(\s|~|\\qquad|\\quad)+$/g, ''); });
    return out.filter(function (p) { return p.t !== undefined ? p.t : p.m; });
  }
  function prose(el, src, max) {
    var body = /^\\\[\\begin\{aligned\}([\s\S]*)\\end\{aligned\}\\\]$/.exec(src.trim());
    if (!body) return false;
    var list = rows(body[1]).map(pieces), words = 0;
    list.forEach(function (ps) { ps.forEach(function (p) { if (p.t !== undefined) words += (p.t.match(/[A-Za-z]{2,}/g) || []).length; }); });
    if (words < 3) return false;
    el.textContent = ''; el.style.fontSize = ''; el.classList.remove('over'); el.classList.add('prose');
    var line = null;
    function add(node) { if (!line) { line = document.createElement('div'); el.appendChild(line); } line.appendChild(node); }
    function maths(m, into) {
      var x = document.createElement('span');
      window.katex.render(plain(window.WHAMath.sizeBrackets(m)), x, { throwOnError: false });
      into(x); return x;
    }
    list.forEach(function (ps) {
      /* a list "matrix, matrix, matrix" is cut at the commas so that it can wrap */
      ps = ps.reduce(function (all, p) {
        if (p.t !== undefined || p.m.indexOf('=') >= 0) return all.concat(p);
        p.m.split(/,\s*(?:\\quad|\\ )\s*(?=\\begin|\\textcolor|\()/).forEach(function (m, i) { if (i) all.push({ t: ', ' }); all.push({ m: m }); });
        return all;
      }, []);
      var own = ps.length === 1 && ps[0].m !== undefined && (/\\begin\{/.test(ps[0].m) || (ps[0].m.length > 24 && ps[0].m.indexOf('=') >= 0));
      if (own) {                                       /* a full equation: its own line, made smaller if it must */
        line = null;
        var x = maths('\\displaystyle ' + ps[0].m, add); line = null;
        /* measured in a visible probe: the step itself is usually still hidden */
        var probe = document.createElement('div'); probe.className = 'math probe'; el.parentNode.parentNode.parentNode.appendChild(probe);
        var w = 0;
        Array.prototype.forEach.call(tex(probe, ps[0].m).querySelectorAll('.katex-html>.base'), function (b) { w += b.getBoundingClientRect().width; });
        probe.parentNode.removeChild(probe);
        if (w > max - 6) x.style.fontSize = Math.max(0.4, (max - 14) / w) + 'em';
        return;
      }
      ps.forEach(function (p) {
        if (p.t !== undefined) add(document.createTextNode(p.t.replace(/~/g, ' ')));
        else { add(document.createTextNode(' ')); maths(p.m, add); add(document.createTextNode(' ')); }
      });
      add(document.createTextNode(' '));
    });
    return true;
  }
  function attempt(el, src, max) {
    var L = window.WHAMath.layout(src, el.getAttribute('data-title'));
    var probe = el.ownerDocument.createElement('div'); probe.className = 'math probe'; el.parentNode.parentNode.parentNode.appendChild(probe);
    var out = [], scale = 1;
    function ratio(src) {                              /* how much wider than the box this line is (1 = fits) */
      var d = tex(probe, src), w = 0;
      Array.prototype.forEach.call(d.querySelectorAll('.katex-html'), function (k) {
        var sum = 0;                                  /* pieces are added up: a long line may have wrapped in the probe */
        Array.prototype.forEach.call(k.querySelectorAll('.base'), function (b) { sum += b.getBoundingClientRect().width; });
        w = Math.max(w, sum);
      });
      probe.removeChild(d); return w / Math.max(1, max - 6);
    }
    function ok(src) { var x = ratio(src); if (x <= 1.4) { if (x > 1) scale = Math.min(scale, 0.98 / x); return true; } return false; }
    /* a line "left = right" that does not fit is broken once, before the "=", instead of at every sign */
    function line(m, fallback) {
      if (ok(m)) return m;
      if (m.indexOf('\\\\') < 0 && m.split('&=').length === 2) {
        var two = m.replace('\\begin{aligned}', '\\begin{aligned}&').replace('&=', '\\\\[6pt]&=');
        if (ok(two)) return two;
      }
      return fallback;
    }
    if (!L) out = null;
    else if (L.whole) out = ok(L.merged[0]) ? L.merged : L.original;
    else if (L.single && ok(L.merged[0])) out = L.merged;
    else (L.single ? L.parts : L.merged).forEach(function (m, i) { out.push(line(m, L.original[i])); });
    if (out) out.forEach(function (q) { var x = ratio(q); if (x > 1) scale = Math.min(scale, 0.98 / x); });
    probe.parentNode.removeChild(probe);
    return { out: out, scale: scale };
  }
  window.WHAFitStep = fitStep;
  var fitted = 0;
  function fitAll(force) {
    document.body.classList.toggle('has-refs', main.clientWidth >= 860);
    var w = main.clientWidth + ':' + document.body.classList.contains('notes-open') + ':' + document.documentElement.style.getPropertyValue('--fs');
    if (!force && w === fitted) return;
    fitted = w;
    /* only the steps that can be seen are measured: measuring the hidden ones made a lecture take seconds to open */
    Array.prototype.forEach.call(main.querySelectorAll('li.step .math[data-src]'), function (m) { m.removeAttribute('data-fit'); });
    Array.prototype.forEach.call(main.querySelectorAll('article'), fitArt);
  }
  function fitArt(art) {
    var ol = art.querySelector('.steps'); if (!ol) return;
    var list = ol.querySelectorAll('li.step:not([hidden]) .math[data-src]:not([data-fit])'); if (!list.length) return;
    var max = ol.clientWidth - parseFloat(getComputedStyle(ol).paddingLeft) - 4;
    if (max <= 0) return;
    if (document.body.classList.contains('has-refs') && !document.body.classList.contains('notes-open')) max -= 276;
    Array.prototype.forEach.call(list, function (m) {
      var li = m.parentNode, side = document.body.classList.contains('has-refs') && !document.body.classList.contains('notes-open');
      var wide = side && !li.querySelector('.refs');       // no side box: the line may use the full width
      li.classList.toggle('wide', wide);
      if (fitStep(m, wide ? max + 276 : max) < 0.85 && side && !wide) { li.classList.add('wide'); fitStep(m, max + 276); }   // the side box moves below
      m.setAttribute('data-fit', '1');
    });
  }
  var refit = 0;
  function later() { clearTimeout(refit); refit = setTimeout(fitAll, 150); }

  function show(i, keep) {
    i = Math.max(0, Math.min(data.pages.length - 1, i));
    if (i === cur && !keep) { closeSide(); return; }
    cur = i;
    closeAnim();
    var p = data.pages[i];
    history.replaceState(null, '', '#' + p.id);
    window.dispatchEvent(new Event('hashchange'));          // the pen keeps separate ink for every lecture
    main.innerHTML = p.html;                                 // built by our own script from our own site files
    Array.prototype.forEach.call(main.querySelectorAll('li.step .math'), function (m) {
      m.setAttribute('data-src', m.textContent); m.setAttribute('data-title', m.parentNode.querySelector('h4').textContent); m.textContent = '';
    });
    typeset(main);
    fitAll(true);
    if (window.WHAViz) { window.WHAViz(); typeset(main); }   // diagram captions have maths too
    Array.prototype.forEach.call($('pgs').querySelectorAll('button'), function (b, k) { b.setAttribute('aria-current', k === i ? 'page' : 'false'); });
    $('prev').disabled = i === 0; $('next').disabled = i === data.pages.length - 1;
    set('page:' + chap, p.id);
    closeSide(); window.scrollTo(0, 0);
  }
  function closeSide() { if (window.innerWidth < 1100) sidebar(false); }

  function stepQ(art, all) {
    var hidden = art.querySelectorAll('li.step[hidden]'), list = art.querySelectorAll('li.step'), b = art.querySelector('[data-next]'), a = art.querySelector('[data-all]');
    if (all && !hidden.length) { Array.prototype.forEach.call(list, function (x) { x.hidden = true; }); }
    else if (all) { Array.prototype.forEach.call(hidden, function (x) { x.hidden = false; }); }
    else if (hidden.length) { hidden[0].hidden = false; }
    fitArt(art);
    var left = art.querySelectorAll('li.step[hidden]').length;
    b.disabled = !left;
    b.textContent = left === list.length ? 'Show first step' : left ? 'Next step (' + (list.length - left) + '/' + list.length + ')' : 'All steps shown';
    a.textContent = left ? 'Full solution' : 'Hide solution';
  }

  /* the animation opens inside its own question, which grows to hold it */
  function closeAnim() {
    var box = document.querySelector('.anim-in');
    try { if (window.__whaAnim && window.__whaAnim.destroy) window.__whaAnim.destroy(); } catch (e) { /* ignore */ }
    window.__whaAnim = null;
    if (box) { var b = box.parentNode.querySelector('[data-anim]'); if (b) b.textContent = '▶ Animation'; box.remove(); }
  }
  function openAnim(id, from) {
    var art = from.closest('article'), again = art.querySelector('.anim-in');
    closeAnim();
    if (again) return;
    var box = document.createElement('div'); box.className = 'anim-in'; box.textContent = 'Loading animation…';
    art.querySelector('.acts').after(box); from.textContent = '✕ Close animation';
    var p = anims ? Promise.resolve(anims) : fetch('data/' + chap + '-anim.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
    p.then(function (all) {
      anims = all;
      if (!box.isConnected) return;
      box.textContent = '';
      window.__whaAnim = window.WHA_Anim.mountPlayer(box, all[id], {});
    }).catch(function (e) { box.textContent = 'Could not load the animation: ' + e.message; });
  }

  /* the question's own diagram: built the first time it is opened, and it can be closed to read the solution */
  function showFig(b) {
    var host = b.closest('.mcq') || b.closest('article');   /* each MCQ has its own graph */
    var box = host.querySelector(host.classList.contains('mcq') ? '.qfig' : ':scope > .qfig'); if (!box) return;
    var open = box.hidden; box.hidden = !open; b.setAttribute('aria-expanded', open ? 'true' : 'false');
    b.textContent = open ? '▼ Animation' : '▶ Animation';   /* same width open or closed, so nothing above the ink moves */
    if (open && window.WHAViz) { window.WHAViz(); typeset(box); window.dispatchEvent(new CustomEvent('wha:fig')); }
    if (open) box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  main.addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t) return;
    if (t.hasAttribute('data-next')) stepQ(t.closest('article'), false);
    else if (t.hasAttribute('data-all')) stepQ(t.closest('article'), true);
    else if (t.hasAttribute('data-fig')) showFig(t);
    else if (t.hasAttribute('data-anim')) openAnim(t.getAttribute('data-anim'), t);
    else if (t.classList.contains('opt')) {
      var q = t.closest('.mcq'), key = +q.getAttribute('data-key');
      Array.prototype.forEach.call(q.querySelectorAll('.opt'), function (o, i) {
        o.classList.toggle('ok', i === key); o.classList.toggle('no', o === t && i !== key);
      });
      q.querySelector('.sol').hidden = false;
    }
  });
  function zoom(d) {
    var z = Math.max(16, Math.min(34, +get('size', window.innerWidth < 700 ? 18 : 20) + d));
    set('size', z); document.documentElement.style.setProperty('--fs', z + 'px'); window.dispatchEvent(new Event('resize'));
  }
  $('smaller').addEventListener('click', function () { zoom(-2); });
  $('bigger').addEventListener('click', function () { zoom(2); });
  $('full').addEventListener('click', function () {
    var d = document.documentElement;
    if (document.fullscreenElement) document.exitFullscreen(); else if (d.requestFullscreen) d.requestFullscreen();
  });
  /* the sidebar: the same button, inside it, hides and brings it back */
  function sidebar(open) { document.body.classList.toggle('side-open', open); $('collapse').setAttribute('aria-expanded', open ? 'true' : 'false'); }
  function chapList(open) { $('chaplist').hidden = !open; $('chaps').setAttribute('aria-expanded', open ? 'true' : 'false'); }
  function toggle() {
    var open = !document.body.classList.contains('side-open');
    sidebar(open); if (window.innerWidth >= 1100) set('side', open ? '1' : '0');
    window.dispatchEvent(new Event('resize'));
  }
  $('menu').addEventListener('click', toggle);
  $('collapse').addEventListener('click', toggle);
  $('chaps').addEventListener('click', function () {
    var was = !$('chaplist').hidden && document.body.classList.contains('side-open');
    if (!document.body.classList.contains('side-open')) sidebar(true);
    chapList(!was);
  });
  $('prev').addEventListener('click', function () { show(cur - 1); });
  $('next').addEventListener('click', function () { show(cur + 1); });

  function lefty(on) {
    document.body.classList.toggle('lefty', on); $('align').setAttribute('aria-pressed', on ? 'true' : 'false'); set('left', on ? '1' : '');
  }
  $('align').addEventListener('click', function () { lefty(!document.body.classList.contains('lefty')); });
  lefty(get('left', '') === '1');
  if (window.ResizeObserver) new ResizeObserver(later).observe(main); else window.addEventListener('resize', later);
  window.addEventListener('resize', later);
  if (document.fonts) document.fonts.ready.then(function () { if (data) fitAll(true); });

  zoom(0);
  if (home) {
    document.body.classList.add('athome'); chapList(true);
    sidebar(window.innerWidth >= 1100 && get('side', '1') === '1');
    $('ttl').textContent = 'Teacher Notes';
    open().then(function () { chapterLinks(); cards(); }).catch(refuse); return;
  }
  sidebar(window.innerWidth >= 1100 && get('side', '1') === '1');
  var where = 'Class ' + chapter.book.cls + ' Maths · Unit ';
  $('ttl').textContent = where + chapter.n + ': ' + chapter.title;
  open().then(function (pass) { chapterLinks(); return loadChapter(chap, pass); }).then(function (j) {
    data = j; set('last', chapter.key);
    $('ttl').textContent = where + j.chapter + ': ' + j.title;
    j.pages.forEach(function (p, i) {
      var b = document.createElement('button'); b.type = 'button';
      var s = document.createElement('small'); s.textContent = p.tag; b.appendChild(s); b.appendChild(document.createTextNode(p.title));
      b.addEventListener('click', function () { show(i); });
      $('pgs').appendChild(b);
    });
    var want = location.hash.slice(1) || get('page:' + chap, '');
    var at = j.pages.findIndex(function (p) { return p.id === want; });
    show(at < 0 ? 0 : at, true);
    /* the other chapters are fetched quietly now, so switching to one later is immediate */
    setTimeout(function () { allowed(chapter.book).forEach(function (c) { if (c.key !== chap) fetchSealed(c.key).catch(function () {}); }); }, 2500);
  }).catch(refuse);
})();
