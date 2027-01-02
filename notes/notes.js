/* W.H. Academy Teacher Notes viewer. One viewer for every chapter: data/<key>.json built from the site's own content.
   No student data, no network calls except these two local files. */
(function () {
  'use strict';
  var CHAPTERS = [
    { n: 1, key: 'c11m-ch1', title: 'Complex Numbers', about: 'Argand plane, polar form, equations', sign: 'z = x + iy' },
    { n: 2, key: 'c11m-ch2', title: 'Matrices and Determinants', about: 'Determinants, rank, inverse, linear systems', sign: '|A| ≠ 0' },
    { n: 3, key: 'c11m-ch3', title: 'Vectors', about: 'Dot and cross product, volume, applications', sign: 'a⃗ · b⃗' }];
  var $ = function (id) { return document.getElementById(id); };
  var main = $('main-content'), side = $('side'), data = null, anims = null, cur = -1;
  /* the chapter is in the address (?c=2), so the pen's ink, which is keyed by address, never mixes between chapters */
  var asked = +new URLSearchParams(location.search).get('c'), chapter = CHAPTERS.filter(function (c) { return c.n === asked; })[0];
  function get(k, d) { try { var v = localStorage.getItem('wha:tn:' + k); return v === null ? d : v; } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem('wha:tn:' + k, v); } catch (e) { /* private mode */ } }
  /* opened without a chapter (the dashboard tab): chapter cards first */
  var home = !location.search && !location.hash;
  if (!chapter) chapter = CHAPTERS[0];
  var chap = chapter.key;
  window.WHAChapter = chapter;

  /* Unit 1 keeps its old address (its pen writing is saved against it); the #page tells it apart from the cards */
  function hrefOf(c) { return c.n > 1 ? 'index.html?c=' + c.n : 'index.html#' + get('page:' + c.key, 'exam'); }
  function chapterLinks() {
    var list = $('chaplist');
    var all = document.createElement('a'); all.href = 'index.html'; all.className = 'all'; all.textContent = 'All chapters'; list.appendChild(all);
    if (home) all.setAttribute('aria-current', 'true');
    CHAPTERS.forEach(function (c) {
      var a = document.createElement('a'); a.href = hrefOf(c);
      var s = document.createElement('small'); s.textContent = 'Unit ' + c.n; a.appendChild(s); a.appendChild(document.createTextNode(c.title));
      if (!home && c.key === chap) a.setAttribute('aria-current', 'true');
      list.appendChild(a);
    });
  }
  function cards() {
    var last = +get('chapter', 0), box = document.createElement('section'); box.className = 'home';
    var h = document.createElement('h1'); h.textContent = 'Choose a chapter'; box.appendChild(h);
    var p = document.createElement('p'); p.textContent = 'Class 11 Maths · FBISE'; box.appendChild(p);
    var grid = document.createElement('div'); grid.className = 'chapgrid'; box.appendChild(grid);
    CHAPTERS.forEach(function (c) {
      var a = document.createElement('a'); a.className = 'chapcard c' + ((c.n - 1) % 6 + 1); a.href = hrefOf(c);
      [['small', 'Unit ' + c.n + (c.n === last ? ' · last opened' : '')], ['em', c.sign], ['b', c.title], ['span', c.about]].forEach(function (x) {
        var e = document.createElement(x[0]); e.textContent = x[1]; a.appendChild(e);
      });
      grid.appendChild(a);
    });
    main.textContent = ''; main.appendChild(box);
  }

  /* \( \) and \[ \] inside our own built content */
  function typeset(root) {
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), nodes = [], n;
    while ((n = w.nextNode())) if (/\\[(\[]/.test(n.nodeValue) && !n.parentNode.closest('.katex,script,style')) nodes.push(n);
    nodes.forEach(function (t) {
      var parts = t.nodeValue.split(/(\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\))/), f = document.createDocumentFragment();
      parts.forEach(function (s) {
        if (!s) return;
        var block = s.slice(0, 2) === '\\[', inline = s.slice(0, 2) === '\\(';
        if (!block && !inline) { f.appendChild(document.createTextNode(s)); return; }
        var el = document.createElement(block ? 'div' : 'span');
        if (block) el.className = 'kx';
        try { window.katex.render(window.WHAMath.sizeBrackets(s.slice(2, -2)), el, { displayMode: block, throwOnError: false }); } catch (e) { el.textContent = s; }
        f.appendChild(el);
      });
      t.parentNode.replaceChild(f, t);
    });
  }

  /* Solution steps: joined when there is room, short lines when there is not. */
  function tex(host, src) {
    var d = host.ownerDocument.createElement('div'); d.className = 'blk';
    try { window.katex.render(window.WHAMath.sizeBrackets(src), d, { displayMode: true, throwOnError: false }); } catch (e) { d.textContent = src; }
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
      window.katex.render(window.WHAMath.sizeBrackets(m), x, { throwOnError: false });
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
    Array.prototype.forEach.call(main.querySelectorAll('article'), function (art) {
      var ol = art.querySelector('.steps'); if (!ol) return;
      var max = ol.clientWidth - parseFloat(getComputedStyle(ol).paddingLeft) - 4;
      if (document.body.classList.contains('has-refs') && !document.body.classList.contains('notes-open')) max -= 276;
      Array.prototype.forEach.call(ol.querySelectorAll('.math[data-src]'), function (m) {
        var li = m.parentNode, side = document.body.classList.contains('has-refs') && !document.body.classList.contains('notes-open');
        var wide = side && !li.querySelector('.refs');       // no side box: the line may use the full width
        li.classList.toggle('wide', wide);
        if (fitStep(m, wide ? max + 276 : max) < 0.85 && side && !wide) { li.classList.add('wide'); fitStep(m, max + 276); }   // the side box moves below
      });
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

  main.addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t) return;
    if (t.hasAttribute('data-next')) stepQ(t.closest('article'), false);
    else if (t.hasAttribute('data-all')) stepQ(t.closest('article'), true);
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
  chapterLinks();
  if (home) {
    document.body.classList.add('athome'); chapList(true);
    sidebar(window.innerWidth >= 1100 && get('side', '1') === '1');
    $('ttl').textContent = 'Teacher Notes'; cards(); return;
  }
  set('chapter', chapter.n);
  sidebar(window.innerWidth >= 1100 && get('side', '1') === '1');
  $('ttl').textContent = 'Class 11 Maths · Unit ' + chapter.n + ': ' + chapter.title;
  fetch('data/' + chap + '.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(function (j) {
    data = j;
    $('ttl').textContent = 'Class 11 Maths · Unit ' + j.chapter + ': ' + j.title;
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
    setTimeout(function () { CHAPTERS.forEach(function (c) { if (c.key !== chap) fetch('data/' + c.key + '.json').catch(function () {}); }); }, 2500);
  }).catch(function (e) { main.textContent = 'Could not load the notes: ' + e.message; });
})();
