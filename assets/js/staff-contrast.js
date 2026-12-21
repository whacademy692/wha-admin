/* W.H. Academy staff panels: contrast guard.
   Whatever theme is chosen (teacher or admin), text must stay readable. This script checks
   every visible piece of text against the colours really painted behind it, gradients
   included, and switches that text to white or near-black when it would be hard to read.
   It only changes the text colour. Nothing is sent anywhere and no data is touched. */
(function () {
  'use strict';
  var DARK = '#0b1220', LIGHT = '#ffffff';
  var MARK = 'data-wha-cg', SCRIM = 'data-wha-cg-scrim', SCRIM_BS = 'data-wha-cg-bs';
  var queued = 0, running = false, settle = 0;

  function parseColors(str) {
    /* rgb()/rgba() and the color(srgb r g b / a) form that browsers print for mixed colours */
    var out = [], re = /(rgba?|color)\(([^)]+)\)/g, m;
    while ((m = re.exec(str))) {
      var body = m[2], scale = 1, vals;
      if (m[1] === 'color') {
        if (!/^\s*srgb/.test(body)) continue;
        body = body.replace(/^\s*srgb\s*/, ''); scale = 255;
      }
      vals = body.split(/[ ,\/]+/).filter(Boolean).map(parseFloat);
      if (vals.length >= 3 && vals.every(function (v) { return !isNaN(v); })) {
        out.push([vals[0] * scale, vals[1] * scale, vals[2] * scale, vals.length > 3 ? vals[3] : 1]);
      }
    }
    return out;
  }
  function lin(v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  function lum(c) { return 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]); }
  function ratio(a, b) { var x = lum(a), y = lum(b); if (x < y) { var t = x; x = y; y = t; } return (x + 0.05) / (y + 0.05); }
  function blend(top, base) {
    var a = top[3];
    return [top[0] * a + base[0] * (1 - a), top[1] * a + base[1] * (1 - a), top[2] * a + base[2] * (1 - a), 1];
  }
  function dedupe(list) {
    var seen = {}, out = [];
    list.forEach(function (c) {
      var k = Math.round(c[0] / 6) + ',' + Math.round(c[1] / 6) + ',' + Math.round(c[2] / 6);
      if (!seen[k]) { seen[k] = 1; out.push(c); }
    });
    return out.slice(0, 24);
  }

  /* Every colour that can sit directly behind this element's text. */
  function backdrops(el, cache) {
    if (cache.has(el)) return cache.get(el);
    var layers = [], n = el, base = [255, 255, 255, 1];
    for (; n && n.nodeType === 1; n = n.parentElement) {
      var cs = getComputedStyle(n);
      var sc = n.getAttribute(SCRIM);
      if (sc) layers.push({ kind: 'solid', colors: [parseColors(sc)[0]] }); /* the scrim sits on top of this element's own background */
      var bc = parseColors(cs.backgroundColor)[0];
      var bi = cs.backgroundImage;
      var grads = bi && bi !== 'none' ? parseColors(bi) : [];
      if (grads.length) layers.push({ kind: 'grad', colors: grads });
      if (bc && bc[3] > 0) {
        if (bc[3] >= 0.98) { base = bc; break; }
        layers.push({ kind: 'solid', colors: [bc] });
      }
    }
    var set = [base];
    for (var i = layers.length - 1; i >= 0; i--) {
      var L = layers[i], next = [];
      for (var s = 0; s < set.length; s++) for (var k = 0; k < L.colors.length; k++) next.push(blend(L.colors[k], set[s]));
      set = dedupe(next);
    }
    cache.set(el, set);
    return set;
  }

  function worstRatio(fg, bgs) {
    var w = 99;
    for (var i = 0; i < bgs.length; i++) {
      var f = fg[3] < 1 ? blend(fg, bgs[i]) : fg;
      w = Math.min(w, ratio(f, bgs[i]));
    }
    return w;
  }
  function pick(bgs) {
    var d = [11, 18, 32, 1], l = [255, 255, 255, 1];
    return worstRatio(l, bgs) >= worstRatio(d, bgs) ? LIGHT : DARK;
  }

  function hasOwnText(el) {
    for (var c = el.firstChild; c; c = c.nextSibling) if (c.nodeType === 3 && c.nodeValue.trim()) return true;
    return false;
  }
  function shown(el) {
    for (var p = el; p && p.nodeType === 1; p = p.parentElement) {
      var cs = getComputedStyle(p);
      if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    }
    return true;
  }

  function gradientAncestor(el) {
    var area = innerWidth * innerHeight;
    for (var n = el; n && n.nodeType === 1 && n !== document.documentElement; n = n.parentElement) {
      if (n === document.body) return null;
      var bi = getComputedStyle(n).backgroundImage;
      if (bi && bi !== 'none' && /gradient/.test(bi)) {
        var r = n.getBoundingClientRect();
        if (r.width * r.height > area * 0.7) return null;
        return n.hasAttribute(SCRIM) ? null : n;
      }
    }
    return null;
  }
  /* A gradient that runs from light to dark has no single text colour that reads on all of it:
     lay a soft light or dark veil over it (above its background, below its text). */
  function applyScrim(G, cache) {
    var bgs = backdrops(G, cache), mean = 0;
    bgs.forEach(function (c) { mean += lum(c); });
    mean /= bgs.length || 1;
    var veil = mean > 0.35 ? [255, 255, 255] : [8, 12, 24];
    var text = mean > 0.35 ? [11, 18, 32, 1] : [255, 255, 255, 1];
    var alphas = [0.35, 0.5, 0.62, 0.74, 0.85, 0.93], a = alphas[alphas.length - 1];
    for (var i = 0; i < alphas.length; i++) {
      var blended = bgs.map(function (c) { return blend([veil[0], veil[1], veil[2], alphas[i]], c); });
      if (worstRatio(text, blended) >= 5) { a = alphas[i]; break; }
    }
    var col = 'rgba(' + veil[0] + ',' + veil[1] + ',' + veil[2] + ',' + a + ')';
    G.setAttribute(SCRIM_BS, G.style.boxShadow || '-');
    var prev = getComputedStyle(G).boxShadow;
    G.style.setProperty('box-shadow', 'inset 0 0 0 9999px ' + col + (prev && prev !== 'none' ? ', ' + prev : ''), 'important');
    G.setAttribute(SCRIM, col);
  }

  function reset() {
    document.querySelectorAll('[' + SCRIM + ']').forEach(function (el) {
      var bs = el.getAttribute(SCRIM_BS);
      el.style.removeProperty('box-shadow');
      if (bs && bs !== '-') el.style.boxShadow = bs;
      el.removeAttribute(SCRIM); el.removeAttribute(SCRIM_BS);
    });
    document.querySelectorAll('[' + MARK + ']').forEach(function (el) {
      el.style.removeProperty('color');
      el.style.removeProperty('fill');
      el.removeAttribute(MARK);
    });
  }

  /* Chart labels are SVG text: they take their colour from "fill", not "color". */
  function fixSvgText(el, cache) {
    if (el.hasAttribute(MARK) || !(el.textContent || '').trim()) return;
    var svg = el.ownerSVGElement;
    if (!svg || !svg.parentElement || !svg.getClientRects().length) return;
    var cs = getComputedStyle(el), fill = parseColors(cs.fill)[0];
    if (!fill || fill[3] === 0) return;
    var bgs = backdrops(svg.parentElement, cache);
    var fs = parseFloat(cs.fontSize) || 12;
    var need = (fs >= 24 ? 3 : 4.5) * 1.1;
    if (worstRatio(fill, bgs) >= need) return;
    el.style.setProperty('fill', pick(bgs), 'important');
    el.setAttribute(MARK, '1');
  }

  function run(full) {
    if (running) return;
    running = true;
    try {
      if (full) reset();
      var cache = new Map();
      var all = document.body.querySelectorAll('*');
      for (var i = 0; i < all.length; i++) {
        var el = all[i], tag = el.tagName.toUpperCase();
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'OPTION' || tag === 'SVG' || tag === 'IFRAME' || tag === 'CANVAS') continue;
        var isSvgText = tag === 'TEXT' || tag === 'TSPAN';
        var isField = tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA';
        if (!isField && !hasOwnText(el)) continue;
        if (isField && tag === 'INPUT' && /^(checkbox|radio|range|color|file|hidden|button|submit)$/i.test(el.type)) continue;
        if (el.hasAttribute(MARK)) continue;
        if (isSvgText) { fixSvgText(el, cache); continue; }
        if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') continue; // hidden somewhere above
        var cs = getComputedStyle(el);
        var fg = parseColors(cs.color)[0];
        if (!fg || fg[3] === 0) continue;
        var bgs = backdrops(isField ? el : el, cache);
        var fs = parseFloat(cs.fontSize) || 16, bold = parseInt(cs.fontWeight, 10) >= 700;
        var need = (fs >= 24 || (bold && fs >= 18.66)) ? 3 : 4.5;
        if (worstRatio(fg, bgs) >= need * 1.1) continue;
        var best = Math.max(worstRatio([255, 255, 255, 1], bgs), worstRatio([11, 18, 32, 1], bgs));
        if (best < need * 1.1) {
          var G = gradientAncestor(el);
          if (G) { applyScrim(G, cache); cache.clear(); bgs = backdrops(el, cache); }
        }
        var col = pick(bgs);
        el.style.setProperty('color', col, 'important');
        el.setAttribute(MARK, '1');
      }
    } finally { running = false; }
  }

  function queue(full) {
    var f = !!full;
    if (queued) { if (f) queued = 2; return; }
    queued = f ? 2 : 1;
    requestAnimationFrame(function () { var q = queued; queued = 0; run(q === 2); });
  }

  function boot() {
    run(true);
    var mo = new MutationObserver(function (list) {
      var full = false;
      for (var i = 0; i < list.length; i++) {
        var t = list[i].target;
        if (list[i].type === 'attributes' && (t === document.documentElement || t === document.body) && /data-|class/.test(list[i].attributeName || '')) full = true;
      }
      queue(full);
      /* once more when things have settled: backgrounds may still be fading when first measured */
      clearTimeout(settle);
      settle = setTimeout(function () { queue(true); }, 520);
    });
    mo.observe(document.documentElement, { attributes: true });
    mo.observe(document.body, { childList: true, subtree: true, characterData: false, attributes: true, attributeFilter: ['hidden', 'class', 'data-wha-teacher-theme', 'data-wha-admin-theme', 'aria-current', 'aria-hidden'] });
    window.addEventListener('resize', function () { queue(true); });
    document.addEventListener('click', function () { setTimeout(function () { queue(true); }, 120); }, true);
    window.WHAContrast = { run: function () { run(true); } };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
