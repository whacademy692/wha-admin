/* W.H. Academy Teacher Notes viewer. One viewer for every chapter: data/<key>.json built from the site's own content.
   No student data, no network calls except these two local files. */
(function () {
  'use strict';
  var CHAPTERS = ['c11m-ch1'];
  var $ = function (id) { return document.getElementById(id); };
  var main = $('main-content'), side = $('side'), data = null, anims = null, cur = -1, chap = CHAPTERS[0], lastFocus = null;
  function get(k, d) { try { var v = localStorage.getItem('wha:tn:' + k); return v === null ? d : v; } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem('wha:tn:' + k, v); } catch (e) { /* private mode */ } }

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
        try { window.katex.render(s.slice(2, -2), el, { displayMode: block, throwOnError: false }); } catch (e) { el.textContent = s; }
        f.appendChild(el);
      });
      t.parentNode.replaceChild(f, t);
    });
  }

  function show(i, keep) {
    i = Math.max(0, Math.min(data.pages.length - 1, i));
    if (i === cur && !keep) { closeSide(); return; }
    cur = i;
    var p = data.pages[i];
    history.replaceState(null, '', '#' + p.id);
    window.dispatchEvent(new Event('hashchange'));          // the pen keeps separate ink for every lecture
    main.innerHTML = p.html;                                 // built by our own script from our own site files
    typeset(main);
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

  function openAnim(id, from) {
    var host = $('anim-host'), m = $('anim-modal');
    lastFocus = from; m.hidden = false; document.body.classList.add('anim-on'); host.textContent = 'Loading animation…'; $('anim-close').focus();
    var p = anims ? Promise.resolve(anims) : fetch('data/' + chap + '-anim.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
    p.then(function (all) {
      anims = all;
      if (m.hidden) return;
      host.textContent = '';
      window.__whaAnim = window.WHA_Anim.mountPlayer(host, all[id], {});
    }).catch(function (e) { host.textContent = 'Could not load the animation: ' + e.message; });
  }
  function closeAnim() {
    $('anim-modal').hidden = true; document.body.classList.remove('anim-on');
    try { if (window.__whaAnim && window.__whaAnim.destroy) window.__whaAnim.destroy(); } catch (e) { /* ignore */ }
    window.__whaAnim = null; $('anim-host').textContent = '';
    if (lastFocus) lastFocus.focus();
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
  $('anim-close').addEventListener('click', closeAnim);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('anim-modal').hidden) closeAnim(); });

  zoom(0);
  if (window.innerWidth >= 1100) document.body.classList.add('side-open');
  fetch('data/' + chap + '.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(function (j) {
    data = j;
    $('ttl').textContent = 'Class 11 Maths · Unit ' + j.chapter + ': ' + j.title;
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
