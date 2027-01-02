/* Teacher Notes: one set of controls for every 3D diagram. Drag turns it, wheel / pinch zooms, right-drag or two fingers
   move it, and the chips above switch the floor grid and the three coordinate planes on and off. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var PLANES = [{ k: 'xy', c: '#2563eb', i: 0, j: 1 }, { k: 'yz', c: '#059669', i: 1, j: 2 }, { k: 'zx', c: '#ea580c', i: 2, j: 0 }];
  var active = null;
  function activate(svg) {
    if (active && active !== svg) active.classList.remove('cam-on');
    active = svg; if (svg) svg.classList.add('cam-on');
  }
  document.addEventListener('pointerdown', function (e) { if (active && !e.target.closest('.cam-wrap')) activate(null); }, true);

  function nice(L) { var step = L <= 8 ? 1 : L <= 16 ? 2 : L <= 40 ? 5 : Math.ceil(L / 8); return { step: step, L: Math.ceil(L / step) * step }; }

  /* grid and planes, drawn by the engine's own projection P into the group g */
  function planes(g, P, extent, flags) {
    var n = nice(extent), L = n.L, s = n.step;
    function pt(i, j, a, b) { var v = [0, 0, 0]; v[i] = a; v[j] = b; return P(v); }
    function line(p, q, c, w, o) { var e = document.createElementNS(NS, 'line'); e.setAttribute('x1', p[0]); e.setAttribute('y1', p[1]); e.setAttribute('x2', q[0]); e.setAttribute('y2', q[1]); e.setAttribute('stroke', c); e.setAttribute('stroke-width', w); e.setAttribute('stroke-opacity', o); g.appendChild(e); }
    PLANES.forEach(function (pl) {
      var on = flags[pl.k], floor = pl.k === 'xy' && flags.grid, t;
      if (!on && !floor) return;
      if (on) {
        var e = document.createElementNS(NS, 'polygon');
        e.setAttribute('points', [pt(pl.i, pl.j, -L, -L), pt(pl.i, pl.j, L, -L), pt(pl.i, pl.j, L, L), pt(pl.i, pl.j, -L, L)].map(function (p) { return p[0] + ',' + p[1]; }).join(' '));
        e.setAttribute('fill', pl.c); e.setAttribute('fill-opacity', 0.13); e.setAttribute('stroke', pl.c); e.setAttribute('stroke-width', 1.4); g.appendChild(e);
      }
      for (t = -L; t <= L; t += s) {
        var c = on ? pl.c : '#64748b', w = t === 0 ? 1.6 : 1, o = on ? 0.6 : 0.6;
        line(pt(pl.i, pl.j, t, -L), pt(pl.i, pl.j, t, L), c, w, o);
        line(pt(pl.i, pl.j, -L, t), pt(pl.i, pl.j, L, t), c, w, o);
      }
    });
    return L;
  }

  /* o = { get() -> [yaw, pitch] in degrees, set(yaw, pitch), redraw(), flags } */
  function attach(svg, o) {
    var wrap = document.createElement('div'); wrap.className = 'cam-wrap';
    var bar = document.createElement('div'); bar.className = 'cam-bar';
    svg.parentNode.insertBefore(wrap, svg); wrap.appendChild(bar); wrap.appendChild(svg);
    svg.setAttribute('data-cam', '1');
    var base = svg.getAttribute('viewBox').split(/\s+/).map(Number), vb = base.slice();
    function view() { svg.setAttribute('viewBox', vb.join(' ')); }
    function zoom(f, cx, cy) {
      var w = Math.min(base[2] * 2.5, Math.max(base[2] / 5, vb[2] * f)), h = w * base[3] / base[2];
      if (cx == null) { cx = vb[0] + vb[2] / 2; cy = vb[1] + vb[3] / 2; }
      vb = [cx - (cx - vb[0]) * w / vb[2], cy - (cy - vb[1]) * h / vb[3], w, h]; view();
    }
    function at(x, y) { var m = svg.getScreenCTM(); if (!m) return [0, 0]; var p = new DOMPoint(x, y).matrixTransform(m.inverse()); return [p.x, p.y]; }
    function button(text, name, fn, cls) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'cam-btn' + (cls ? ' ' + cls : ''); b.textContent = text; b.title = name; b.setAttribute('aria-label', name);
      b.addEventListener('click', fn); bar.appendChild(b); return b;
    }
    button('＋', 'Zoom in', function () { zoom(0.8); });
    button('－', 'Zoom out', function () { zoom(1.25); });
    button('⟲', 'First view', function () { vb = base.slice(); view(); o.set(o.home[0], o.home[1]); o.redraw(); });
    var chips = {};
    function paint() {
      Object.keys(chips).forEach(function (k) {
        var on = k === 'all' ? PLANES.every(function (p) { return o.flags[p.k]; }) : !!o.flags[k];
        chips[k].setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    chips.grid = button('Grid', 'Floor grid on or off', function () { o.flags.grid = !o.flags.grid; paint(); o.redraw(); }, 'chip');
    PLANES.forEach(function (p) {
      chips[p.k] = button(p.k.toUpperCase() + ' plane', p.k + ' plane on or off', function () { o.flags[p.k] = !o.flags[p.k]; paint(); o.redraw(); }, 'chip');
      chips[p.k].style.setProperty('--pc', p.c);
    });
    chips.all = button('All planes', 'All three planes on or off', function () {
      var on = !PLANES.every(function (p) { return o.flags[p.k]; });
      PLANES.forEach(function (p) { o.flags[p.k] = on; }); paint(); o.redraw();
    }, 'chip');
    paint();
    var hint = document.createElement('p'); hint.className = 'cam-hint';
    hint.textContent = 'Drag to turn · click the graph, then scroll (or pinch) to zoom · right-drag or two fingers to move';
    wrap.appendChild(hint);

    var down = {}, last = null;
    function fingers() { return Object.keys(down).map(function (k) { return down[k]; }); }
    function state() {
      var f = fingers();
      if (!f.length) { last = null; return; }
      if (f.length === 1) last = { x: f[0].x, y: f[0].y, r: o.get(), pan: f[0].pan };
      else last = { two: true, x: (f[0].x + f[1].x) / 2, y: (f[0].y + f[1].y) / 2, d: Math.hypot(f[0].x - f[1].x, f[0].y - f[1].y) };
    }
    svg.addEventListener('pointerdown', function (e) {
      activate(svg);
      down[e.pointerId] = { x: e.clientX, y: e.clientY, pan: e.button === 2 || e.button === 1 || e.shiftKey };
      try { svg.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
      state(); if (e.pointerType === 'mouse') e.preventDefault();
    });
    svg.addEventListener('pointermove', function (e) {
      var me = down[e.pointerId]; if (!me || !last) return;
      me.x = e.clientX; me.y = e.clientY;
      var f = fingers(), m = svg.getScreenCTM(); if (!m) return;
      if (last.two && f.length > 1) {
        var x = (f[0].x + f[1].x) / 2, y = (f[0].y + f[1].y) / 2, d = Math.hypot(f[0].x - f[1].x, f[0].y - f[1].y);
        vb[0] -= (x - last.x) / m.a; vb[1] -= (y - last.y) / m.d;
        var c = at(x, y); if (d > 5 && last.d > 5) zoom(last.d / d, c[0], c[1]); else view();
        last.x = x; last.y = y; last.d = d;
      } else if (last.pan) {
        vb[0] -= (e.clientX - last.x) / m.a; vb[1] -= (e.clientY - last.y) / m.d; view(); last.x = e.clientX; last.y = e.clientY;
      } else {
        var yaw = ((last.r[0] - (e.clientX - last.x) * 0.5 + 540) % 360) - 180;
        var pitch = Math.max(-85, Math.min(85, last.r[1] + (e.clientY - last.y) * 0.4));
        o.set(yaw, pitch); o.redraw();
      }
    });
    ['pointerup', 'pointercancel'].forEach(function (n) { svg.addEventListener(n, function (e) { delete down[e.pointerId]; state(); }); });
    svg.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    /* the wheel zooms only a graph that has been clicked (or with Ctrl), so that scrolling the page is never caught */
    svg.addEventListener('wheel', function (e) {
      if (active !== svg && !e.ctrlKey) return;
      e.preventDefault(); var c = at(e.clientX, e.clientY); zoom(e.deltaY > 0 ? 1.12 : 0.89, c[0], c[1]);
    }, { passive: false });
    svg.addEventListener('keydown', function (e) {
      var r = o.get(), k = e.key;
      if (k === 'ArrowLeft') r[0] += 8; else if (k === 'ArrowRight') r[0] -= 8; else if (k === 'ArrowUp') r[1] += 6; else if (k === 'ArrowDown') r[1] -= 6; else return;
      e.preventDefault(); o.set(r[0], Math.max(-85, Math.min(85, r[1]))); o.redraw();
    });
    svg.setAttribute('tabindex', '0');
  }
  window.WHACam = { attach: attach, planes: planes };
})();
