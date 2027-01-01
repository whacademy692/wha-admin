/* W.H. Academy Teacher Notes viewer. One viewer for every chapter: data/<key>.json built from the site's own content.
   No student data, no network calls except these two local files. */
(function () {
  'use strict';
  var CHAPTERS = [{ n: 1, key: 'c11m-ch1', title: 'Complex Numbers' }, { n: 2, key: 'c11m-ch2', title: 'Matrices' }];
  var $ = function (id) { return document.getElementById(id); };
  var main = $('main-content'), side = $('side'), data = null, anims = null, cur = -1;
  /* the chapter is in the address (?c=2), so the pen's ink, which is keyed by address, never mixes between chapters */
  var asked = +new URLSearchParams(location.search).get('c'), chapter = CHAPTERS.filter(function (c) { return c.n === asked; })[0];
  function get(k, d) { try { var v = localStorage.getItem('wha:tn:' + k); return v === null ? d : v; } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem('wha:tn:' + k, v); } catch (e) { /* private mode */ } }
  if (!chapter) {                                     /* opened from the dashboard: go back to the chapter used last */
    var last = +get('chapter', 1);
    if (!location.search && !location.hash && last > 1 && CHAPTERS[last - 1]) { location.replace('?c=' + last); return; }
    chapter = CHAPTERS[0];
  }
  var chap = chapter.key;
  set('chapter', chapter.n);
  window.WHAChapter = chapter;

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
  function fitStep(el, max) {
    var L = window.WHAMath.layout(el.getAttribute('data-src'), el.getAttribute('data-title'));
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
    el.style.fontSize = scale < 1 ? Math.max(0.6, scale) + 'em' : '';
    probe.parentNode.removeChild(probe);
    el.textContent = '';
    if (out) out.forEach(function (s) { tex(el, s); }); else { el.textContent = el.getAttribute('data-src'); typeset(el); }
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
      Array.prototype.forEach.call(ol.querySelectorAll('.math[data-src]'), function (m) { fitStep(m, max); });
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
    if (window.WHAViz) window.WHAViz();
    Array.prototype.forEach.call(side.querySelectorAll('button'), function (b, k) { b.setAttribute('aria-current', k === i ? 'page' : 'false'); });
    $('prev').disabled = i === 0; $('next').disabled = i === data.pages.length - 1;
    set('page:' + chap, p.id);
    closeSide(); window.scrollTo(0, 0);
  }
  function closeSide() { if (window.innerWidth < 1100) document.body.classList.remove('side-open'); }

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
  $('menu').addEventListener('click', function () { document.body.classList.toggle('side-open'); });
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
  if (window.innerWidth >= 1100) document.body.classList.add('side-open');
  fetch('data/' + chap + '.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(function (j) {
    data = j;
    $('ttl').textContent = 'Class 11 Maths · Unit ' + j.chapter + ': ' + j.title;
    var units = document.createElement('div'); units.className = 'units';
    CHAPTERS.forEach(function (c) {
      var a = document.createElement('a'); a.href = 'index.html' + (c.n > 1 ? '?c=' + c.n : '');          /* Unit 1 keeps its old address */
      a.addEventListener('click', function () { set('chapter', c.n); });
      var s = document.createElement('small'); s.textContent = 'Unit ' + c.n; a.appendChild(s); a.appendChild(document.createTextNode(c.title));
      if (c.n === chapter.n) a.setAttribute('aria-current', 'true');
      units.appendChild(a);
    });
    side.appendChild(units);
    j.pages.forEach(function (p, i) {
      var b = document.createElement('button'); b.type = 'button';
      var s = document.createElement('small'); s.textContent = p.tag; b.appendChild(s); b.appendChild(document.createTextNode(p.title));
      b.addEventListener('click', function () { show(i); });
      side.appendChild(b);
    });
    var want = location.hash.slice(1) || get('page:' + chap, '');
    var at = j.pages.findIndex(function (p) { return p.id === want; });
    show(at < 0 ? 0 : at, true);
  }).catch(function (e) { main.textContent = 'Could not load the notes: ' + e.message; });
})();
