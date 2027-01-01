/* Interactive diagrams of the Teacher Notes: every figure has sliders the teacher can move while teaching.
   A figure is <div data-fig="name">; the drawing is redrawn into one <g>, so lines drawn on top stay. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg', PI = Math.PI;
  var BLUE = '#4f46e5', RED = '#c2410c', GREEN = '#059669', INK = '#0f172a', GRID = '#b8c4d9';
  function f(x, d) { var s = (+x).toFixed(d === undefined ? 2 : d); if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, ''); return s === '-0' ? '0' : s; }
  function sg(x) { return (x < 0 ? ' − ' : ' + ') + f(Math.abs(x)); }
  function line(x1, y1, x2, y2, c, w, dash) { return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + c + '" stroke-width="' + (w || 2) + '" stroke-linecap="round"' + (dash ? ' stroke-dasharray="6 5"' : '') + '/>'; }
  function text(x, y, s, c, size, anchor) { return '<text x="' + x + '" y="' + y + '" fill="' + (c || INK) + '" font-size="' + (size || 14) + '" font-weight="700" text-anchor="' + (anchor || 'start') + '" paint-order="stroke" stroke="#f8faff" stroke-width="4">' + s + '</text>'; }
  function dot(x, y, c, r) { return '<circle cx="' + x + '" cy="' + y + '" r="' + (r || 6) + '" fill="' + c + '"/>'; }
  function arrow(x1, y1, x2, y2, c, w) {
    if (Math.abs(x2 - x1) + Math.abs(y2 - y1) < 3) return '';
    var a = Math.atan2(y2 - y1, x2 - x1), L = 11;
    return line(x1, y1, x2 - Math.cos(a) * 7, y2 - Math.sin(a) * 7, c, w || 3) + '<polygon fill="' + c + '" points="' + [x2, y2, x2 - L * Math.cos(a - .4), y2 - L * Math.sin(a - .4), x2 - L * Math.cos(a + .4), y2 - L * Math.sin(a + .4)].join(' ') + '"/>';
  }
  function path(fn, x0, x1, X, Y, c) {
    var pts = [], i, x;
    for (i = 0; i <= 200; i++) { x = x0 + (x1 - x0) * i / 200; pts.push(X(x).toFixed(1) + ',' + Y(fn(x)).toFixed(1)); }
    return '<polyline fill="none" stroke="' + c + '" stroke-width="3" points="' + pts.join(' ') + '"/>';
  }
  /* a square grid with axes; u = pixels per unit, (ox, oy) = the origin */
  function axes(w, h, ox, oy, u, lx, ly, step) {
    var s = '', k; step = step || 1;
    for (k = step; ox + k * u < w || ox - k * u > 0; k += step) {
      [k, -k].forEach(function (v) { var x = ox + v * u; if (x > 0 && x < w) s += line(x, 0, x, h, GRID, 1) + text(x, oy + 16, f(v), '#475569', 11, 'middle'); });
    }
    for (k = step; oy - k * u > 0 || oy + k * u < h; k += step) {
      [k, -k].forEach(function (v) { var y = oy - v * u; if (y > 0 && y < h) s += line(0, y, w, y, GRID, 1) + text(ox - 6, y + 4, f(v), '#475569', 11, 'end'); });
    }
    return s + line(0, oy, w, oy, '#334155', 1.8) + line(ox, 0, ox, h, '#334155', 1.8) + text(w - 6, oy - 8, lx || 'x', INK, 13, 'end') + text(ox + 8, 14, ly || 'y', INK, 13);
  }

  var F = {
    circuit: { w: 460, h: 230, c: [['V', 'voltage V (volts)', 1, 24, 1, 12], ['R', 'resistance R (ohms)', 1, 12, 1, 4]],
      draw: function (v, t) {
        var I = v.V / v.R, s = '<g fill="none" stroke="' + INK + '" stroke-width="3"><path d="M80 75V40H190M300 40H380V180H80V135"/><circle cx="80" cy="105" r="30"/><path d="M190 40l9 -14 18 28 18 -28 18 28 18 -28 18 28 11 -14"/></g>';
        s += text(80, 110, f(v.V, 0) + ' V', BLUE, 15, 'middle') + text(245, 80, 'R = ' + f(v.R, 0) + ' Ω', INK, 15, 'middle');
        var loop = [[80, 180], [380, 180], [380, 40], [300, 40]], d = (t * I * 40) % 66, k;
        for (k = 0; k < 8; k++) { var x = 80 + ((k * 66 + d) % 530), px = x <= 380 ? x : 380, py = x <= 380 ? 180 : 180 - (x - 380); if (x > 520) { px = 380 - (x - 520); py = 40; } s += dot(px, py, RED, 5); }
        return [s, 'I = V ÷ R = ' + f(v.V, 0) + ' ÷ ' + f(v.R, 0) + ' = ' + f(I) + ' A. The moving dots are the current.'];
      }, live: true },
    dcac: { w: 460, h: 200, graph: true, c: [['V', 'size of voltage', 1, 5, .5, 3], ['f', 'AC frequency (Hz)', .5, 4, .5, 1]],
      draw: function (v) {
        var X = function (x) { return 40 + x * 200; }, Y = function (y) { return 100 - y * 16; };
        var s = line(40, 100, 450, 100, '#334155') + line(40, 10, 40, 190, '#334155') + text(446, 92, 't (s)', INK, 12, 'end') + text(46, 18, 'voltage', INK, 12);
        s += line(X(0), Y(v.V), X(2), Y(v.V), GREEN, 3) + path(function (x) { return v.V * Math.cos(2 * PI * v.f * x); }, 0, 2, X, Y, BLUE);
        s += text(452, Y(v.V) - 6, 'DC', GREEN, 13, 'end') + text(452, 170, 'AC', BLUE, 13, 'end') + text(X(1), 196, '1', '#475569', 11, 'middle') + text(X(2), 196, '2', '#475569', 11, 'middle');
        return [s, 'DC stays at ' + f(v.V) + ' V. AC swings between +' + f(v.V) + ' V and −' + f(v.V) + ' V, ' + f(v.f) + (v.f === 1 ? ' time' : ' times') + ' every second.'];
      } },
    wave: { w: 470, h: 250, graph: true, c: [['A', 'amplitude A', 1, 4, .5, 3], ['T', 'period T (seconds)', 1, 4, .5, 2]],
      draw: function (v) {
        var X = function (x) { return 110 + x * 44; }, Y = function (y) { return 135 - y * 22; };
        var s = line(110, 135, 462, 135, '#334155') + line(110, 30, 110, 240, '#334155') + text(466, 128, 't', INK, 13, 'end'), k;
        for (k = 1; k <= 8; k++) s += line(X(k), 131, X(k), 139, '#334155') + text(X(k), 154, k, '#475569', 11, 'middle');
        s += path(function (x) { return v.A * Math.cos(2 * PI * x / v.T); }, 0, 8, X, Y, BLUE);
        /* the two measurements are kept clear of the curve: one left of the axis, one above the crests */
        s += arrow(92, 135, 92, Y(v.A), RED) + line(92, Y(v.A), 110, Y(v.A), RED, 1.5, true) + text(84, (135 + Y(v.A)) / 2, 'amplitude', RED, 13, 'end') + text(84, (135 + Y(v.A)) / 2 + 17, f(v.A), RED, 13, 'end');
        s += arrow(X(v.T / 2), 24, X(0), 24, GREEN) + arrow(X(v.T / 2), 24, X(v.T), 24, GREEN) + line(X(v.T), 24, X(v.T), Y(v.A), GREEN, 1.5, true) + text(X(v.T / 2), 16, 'period T = ' + f(v.T) + ' s', GREEN, 13, 'middle');
        return [s, 'f = 1 ÷ T = ' + f(1 / v.T) + ' Hz,   ω = 2πf = ' + f(2 * PI / v.T) + ' rad/s'];
      } },
    phase: { w: 460, h: 220, graph: true, c: [['p', 'phase difference (degrees)', -180, 180, 15, 60]],
      draw: function (v) {
        var X = function (x) { return 20 + x * 35; }, Y = function (y) { return 110 - y * 60; }, r = v.p * PI / 180;
        var s = line(20, 110, 450, 110, '#334155') + path(function (x) { return Math.cos(x); }, 0, 12, X, Y, BLUE) + path(function (x) { return Math.cos(x - r); }, 0, 12, X, Y, RED);
        s += text(24, 24, 'cos t', BLUE) + text(450, 24, 'cos (t − ' + f(v.p, 0) + '°)', RED, 14, 'end');
        return [s, v.p > 0 ? 'The orange wave reaches its peak ' + f(v.p, 0) + '° later: it lags.' : v.p < 0 ? 'The orange wave reaches its peak ' + f(-v.p, 0) + '° earlier: it leads.' : 'The waves are in step (same phase).'];
      } },
    phasor: { w: 470, h: 250, graph: true, c: [['A', 'length A', 1, 4, .5, 3], ['d', 'angle θ (degrees)', 0, 360, 5, 45]], play: 'd',
      draw: function (v) {
        var r = v.d * PI / 180, u = 24, ox = 115, oy = 125, x = ox + v.A * u * Math.cos(r), y = oy - v.A * u * Math.sin(r);
        var s = line(10, oy, 225, oy, '#334155') + line(ox, 20, ox, 230, '#334155') + '<circle cx="' + ox + '" cy="' + oy + '" r="' + v.A * u + '" fill="none" stroke="' + GRID + '" stroke-width="2"/>';
        s += arrow(ox, oy, x, y, BLUE) + line(x, y, x, oy, RED, 2, true) + line(ox, oy, x, oy, RED, 5) + text(ox + 6, 30, 'Im', INK, 12) + text(222, oy - 6, 'Re', INK, 12, 'end');
        var X = function (d) { return 260 + d * 200 / 360; }, Y = function (q) { return oy - q * u; };
        s += line(260, oy, 466, oy, '#334155') + line(260, 20, 260, 230, '#334155') + path(function (d) { return v.A * Math.cos(d * PI / 180); }, 0, 360, X, Y, RED) + dot(X(v.d), Y(v.A * Math.cos(r)), RED) + text(466, oy + 18, '360°', '#475569', 11, 'end') + text(266, 30, 'A cos θ', RED, 13);
        return [s, 'Arrow: A e^(iθ). Its real part (orange) = ' + f(v.A) + ' × cos ' + f(v.d, 0) + '° = ' + f(v.A * Math.cos(r))];
      } },
    impedance: { w: 460, h: 320, graph: true, c: [['R', 'resistance R', 1, 8, .5, 4], ['X', 'reactance X', -5, 5, .5, 3]],
      draw: function (v) {
        var u = 30, ox = 60, oy = 170, x = ox + v.R * u, y = oy - v.X * u, z = Math.sqrt(v.R * v.R + v.X * v.X), a = Math.atan2(v.X, v.R) * 180 / PI;
        var s = axes(460, 320, ox, oy, u, 'Re', 'Im') + line(ox, oy, x, oy, GREEN, 5) + line(x, oy, x, y, RED, 5) + arrow(ox, oy, x, y, BLUE, 5);
        s += text((ox + x) / 2, oy + (v.X >= 0 ? 34 : -12), 'R = ' + f(v.R), GREEN, 14, 'middle') + text(x + 10, (oy + y) / 2, 'X = ' + f(v.X), RED) + text((ox + x) / 2 - 8, (oy + y) / 2 - 10, '|Z|', BLUE, 15, 'end');
        return [s, 'Z = ' + f(v.R) + sg(v.X) + 'i Ω,   |Z| = ' + f(z) + ' Ω,   angle = ' + f(a, 1) + '°'];
      } },
    square: { w: 460, h: 290, c: [['b', 'middle coefficient b in x² + bx', 2, 10, 2, 6]],
      draw: function (v) {
        var h = v.b / 2, X = 150, w = h * 24, x0 = 40, y0 = 30, s = '';
        var box = function (x, y, a, b, fill, edge, dash) { return '<rect x="' + x + '" y="' + y + '" width="' + a + '" height="' + b + '" fill="' + fill + '" stroke="' + edge + '" stroke-width="2"' + (dash ? ' stroke-dasharray="6 4"' : '') + '/>'; };
        s += box(x0, y0, X, X, '#c7d2fe', BLUE) + box(x0 + X, y0, w, X, '#bbf7d0', GREEN) + box(x0, y0 + X, X, w, '#bbf7d0', GREEN) + box(x0 + X, y0 + X, w, w, '#fed7aa', RED, true);
        s += text(x0 + X / 2, y0 + X / 2 + 8, 'x²', INK, 24, 'middle') + text(x0 + X + w / 2, y0 + X / 2, f(h) + 'x', INK, 14, 'middle') + text(x0 + X / 2, y0 + X + w / 2 + 5, f(h) + 'x', INK, 14, 'middle') + text(x0 + X + w / 2, y0 + X + w / 2 + 5, f(h * h), RED, 14, 'middle');
        s += text(x0 + X / 2, 20, 'x', INK, 14, 'middle') + text(x0 + X + w / 2, 20, f(h), INK, 14, 'middle');
        return [s, 'x² + ' + f(v.b) + 'x is short of a square. Add the orange corner (' + f(v.b) + ' ÷ 2)² = ' + f(h * h) + ':   x² + ' + f(v.b) + 'x + ' + f(h * h) + ' = (x + ' + f(h) + ')²'];
      } },
    para: { w: 480, h: 280, graph: true, c: [['b', 'b in x² + bx + c', -6, 6, 1, -4], ['c', 'c', -5, 13, 1, 3]],
      draw: function (v) {
        var X = function (x) { return 110 + x * 22; }, Y = function (y) { return 190 - y * 9; }, h = -v.b / 2, k = v.c - v.b * v.b / 4, s = '', i;
        for (i = -4; i <= 4; i++) s += line(X(i), 10, X(i), 260, GRID, 1) + (i ? text(X(i), 204, i, '#475569', 11, 'middle') : '');
        s += line(10, 190, 215, 190, '#334155') + line(110, 10, 110, 260, '#334155');
        var inner = path(function (x) { return x * x + v.b * x + v.c; }, -4.5, 4.5, X, Y, BLUE) + dot(X(h), Y(k), GREEN, 5);
        s += '<svg x="10" y="10" width="205" height="250" viewBox="10 10 205 250">' + inner + '</svg>';
        var U = 28, ox = 355, oy = 140; s += line(240, oy, 472, oy, '#334155') + line(ox, 20, ox, 260, '#334155') + text(470, oy - 6, 'Re', INK, 12, 'end') + text(ox + 6, 30, 'Im', INK, 12);
        var say;
        if (k <= 0) { var d = Math.sqrt(-k), r1 = h - d, r2 = h + d; s += dot(X(r1), Y(0), RED) + dot(X(r2), Y(0), RED) + dot(ox + r1 * U, oy, RED) + dot(ox + r2 * U, oy, RED); say = 'Real roots: ' + f(r1) + ' and ' + f(r2); }
        else { var q = Math.sqrt(k); s += dot(ox + h * U, oy - q * U, RED) + dot(ox + h * U, oy + q * U, RED) + line(ox + h * U, oy - q * U, ox + h * U, oy + q * U, GRID, 2, true) + text(ox + h * U + 10, oy - q * U + 4, f(h) + ' + ' + f(q) + 'i', RED, 13) + text(ox + h * U + 10, oy + q * U + 4, f(h) + ' − ' + f(q) + 'i', RED, 13); say = 'The curve never meets the x-axis. Complex roots: ' + f(h) + ' ± ' + f(q) + 'i'; }
        return [s, '(x' + sg(-h) + ')²' + sg(k) + ' = 0.   ' + say];
      } },
    locus: { w: 420, h: 360, graph: true, c: [['a', 'centre: real part a', -3, 3, .5, 1], ['b', 'centre: imaginary part b', -3, 3, .5, 2], ['r', 'radius r', .5, 4, .5, 2]],
      draw: function (v) {
        var u = 30, ox = 210, oy = 180, x = ox + v.a * u, y = oy - v.b * u;
        var s = axes(420, 360, ox, oy, u, 'Re', 'Im') + '<circle cx="' + x + '" cy="' + y + '" r="' + v.r * u + '" fill="rgba(79,70,229,.12)" stroke="' + BLUE + '" stroke-width="4"/>' + dot(x, y, BLUE) + arrow(x, y, x + v.r * u, y, RED);
        return [s, '|z − (' + f(v.a) + sg(v.b) + 'i)| = ' + f(v.r) + '  is a circle with centre (' + f(v.a) + ', ' + f(v.b) + ') and radius ' + f(v.r)];
      } },
    bisector: { w: 420, h: 360, graph: true, c: [['a', 'first point a', -5, 5, 1, -2], ['b', 'second point b', -5, 5, 1, 2]],
      draw: function (v) {
        var u = 30, ox = 210, oy = 180, m = (v.a + v.b) / 2, s = axes(420, 360, ox, oy, u, 'Re', 'Im');
        s += dot(ox + v.a * u, oy, RED) + dot(ox + v.b * u, oy, GREEN);
        if (v.a === v.b) return [s, 'Both points are the same, so every z fits.'];
        s += line(ox + m * u, 0, ox + m * u, 360, BLUE, 4) + dot(ox + m * u, oy - 4 * u, INK, 4) + line(ox + m * u, oy - 4 * u, ox + v.a * u, oy, RED, 2, true) + line(ox + m * u, oy - 4 * u, ox + v.b * u, oy, GREEN, 2, true);
        return [s, '|z − (' + f(v.a) + ')| = |z − (' + f(v.b) + ')|  is the line x = ' + f(m) + ': every point on it is equally far from both.'];
      } },
    quadrant: { w: 420, h: 360, graph: true, c: [['x', 'x (real part)', -5, 5, .5, -3], ['y', 'y (imaginary part)', -5, 5, .5, 3]],
      draw: function (v) {
        var u = 30, ox = 210, oy = 180, px = ox + v.x * u, py = oy - v.y * u, th = Math.atan2(v.y, v.x), al = v.x ? Math.atan(Math.abs(v.y / v.x)) : PI / 2;
        var s = axes(420, 360, ox, oy, u, 'Re', 'Im') + arrow(ox, oy, px, py, BLUE, 4) + dot(px, py, BLUE) + line(px, py, px, oy, RED, 2, true);
        if (v.x || v.y) s += '<path d="M' + (ox + 38) + ' ' + oy + 'A38 38 0 0 ' + (th >= 0 ? 0 : 1) + ' ' + (ox + 38 * Math.cos(th)) + ' ' + (oy - 38 * Math.sin(th)) + '" fill="none" stroke="' + RED + '" stroke-width="3"/>';
        var q = !v.x || !v.y ? 'on an axis: read θ directly' : v.x > 0 ? (v.y > 0 ? 'Quadrant I: θ = α' : 'Quadrant IV: θ = −α') : (v.y > 0 ? 'Quadrant II: θ = π − α' : 'Quadrant III: θ = α − π');
        return [s, 'z = ' + f(v.x) + sg(v.y) + 'i.  α = ' + f(al * 180 / PI, 1) + '°.  ' + q + ' = ' + f(th * 180 / PI, 1) + '°,   r = ' + f(Math.sqrt(v.x * v.x + v.y * v.y))];
      }, drag: function (p) { return { x: Math.round((p.x - 210) / 15) / 2, y: Math.round((180 - p.y) / 15) / 2 }; } },
    aclab: { w: 480, h: 300, graph: true, c: [['V', 'voltage size |V|', 1, 120, 1, 10], ['p', 'voltage angle (degrees)', -180, 180, 1, 0], ['R', 'Z: real part R', -20, 20, .1, 5], ['X', 'Z: imaginary part X', -20, 20, .1, 0], ['d', 'time: angle ωt (degrees)', 0, 720, 5, 0]], play: 'd',
      draw: function (v) {
        var z = Math.sqrt(v.R * v.R + v.X * v.X); if (z < .05) return ['', 'Z = 0: the current is not defined.'];
        var I = v.V / z, pz = Math.atan2(v.X, v.R), pv = v.p * PI / 180, pi = Math.atan2(Math.sin(pv - pz), Math.cos(pv - pz)), ox = 100, oy = 150, t = v.d * PI / 180;
        var tip = function (ph, len) { return [ox + len * Math.cos(ph + t), oy - len * Math.sin(ph + t)]; }, a = tip(pv, 85), b = tip(pi, 55);
        var s = line(5, oy, 196, oy, '#334155') + line(ox, 50, ox, 250, '#334155') + arrow(ox, oy, a[0], a[1], BLUE, 4) + arrow(ox, oy, b[0], b[1], RED, 4) + text(a[0] + 4, a[1], 'V', BLUE) + text(b[0] + 4, b[1] + 14, 'I', RED);
        var X = function (d) { return 230 + d * 240 / 720; }, Y = function (h) { return oy - h; };
        s += line(230, oy, 475, oy, '#334155') + line(230, 45, 230, 255, '#334155') + path(function (d) { return 85 * Math.cos(d * PI / 180 + pv); }, 0, 720, X, Y, BLUE) + path(function (d) { return 55 * Math.cos(d * PI / 180 + pi); }, 0, 720, X, Y, RED);
        s += line(X(v.d), 45, X(v.d), 255, GREEN, 2, true) + dot(X(v.d), Y(85 * Math.cos(t + pv)), BLUE) + dot(X(v.d), Y(55 * Math.cos(t + pi)), RED) + text(240, 30, 'v(t)', BLUE) + text(290, 30, 'i(t)', RED) + text(475, 275, 'ωt', INK, 12, 'end') + text(475, 292, 'heights are drawn to fit; numbers below', '#475569', 11, 'end');
        var lag = pz * 180 / PI;
        return [s, 'Z = ' + f(v.R) + sg(v.X) + 'i Ω, |Z| = ' + f(z) + '.   I = V ÷ Z: size ' + f(I, 3) + ' A at ' + f(pi * 180 / PI, 1) + '°.   ' + (Math.abs(lag) < .5 ? 'Current and voltage are in step.' : lag > 0 ? 'Current lags by ' + f(lag, 1) + '°.' : 'Current leads by ' + f(-lag, 1) + '°.')];
      } },
    /* ---- Chapter 2: the words needed before the applications ---- */
    cipherflow: { w: 460, h: 190, c: [['a', 'first letter (A = 1 ... Z = 26)', 1, 26, 1, 8], ['b', 'second letter', 1, 26, 1, 9]],
      draw: function (v) {
        var L = function (n) { return String.fromCharCode(64 + n); }, e1 = 2 * v.a + v.b, e2 = v.a + v.b;
        var box = function (x, y, w, head, body, c) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="62" rx="10" fill="#fff" stroke="' + c + '" stroke-width="2.5"/>' + text(x + w / 2, y + 23, head, c, 13, 'middle') + text(x + w / 2, y + 48, body, INK, 17, 'middle'); };
        var s = box(10, 20, 110, 'plain text', L(v.a) + L(v.b) + ' = [' + v.a + '  ' + v.b + ']', BLUE) + arrow(124, 51, 166, 51, INK) + text(145, 38, '× K', INK, 13, 'middle');
        s += box(170, 20, 120, 'coded text', '[' + e1 + '  ' + e2 + ']', RED) + arrow(294, 51, 336, 51, INK) + text(315, 38, '× K⁻¹', INK, 13, 'middle');
        s += box(340, 20, 110, 'plain again', L(v.a) + L(v.b), GREEN);
        s += text(230, 125, 'K = [ 2 1 ; 1 1 ]     K⁻¹ = [ 1 −1 ; −1 2 ]', INK, 14, 'middle') + text(230, 152, '(rows are separated by a semicolon)', '#475569', 12, 'middle');
        return [s, '[' + v.a + '  ' + v.b + '] K = [' + e1 + '  ' + e2 + '], and multiplying by K⁻¹ brings the letters back.'];
      } },
    shift: { w: 420, h: 320, graph: true, c: [['h', 'move right (h)', -4, 5, 1, 3], ['k', 'move up (k)', -2, 4, 1, 2]],
      drag: function (p) { return { h: Math.round((p.x - 190) / 30), k: Math.round((230 - p.y) / 30) - 1 }; },
      draw: function (v) {
        var u = 30, ox = 190, oy = 230, P = [[-3, 0], [-1, 0], [-2, 2]];
        var poly = function (dx, dy, c, dash) { return '<polygon fill="' + (dash ? 'none' : 'rgba(5,150,105,.18)') + '" stroke="' + c + '" stroke-width="3"' + (dash ? ' stroke-dasharray="6 5"' : '') + ' points="' + P.map(function (q) { return (ox + (q[0] + dx) * u) + ',' + (oy - (q[1] + dy) * u); }).join(' ') + '"/>'; };
        var s = axes(420, 320, ox, oy, u) + poly(0, 0, BLUE, true) + poly(v.h, v.k, GREEN) + arrow(ox - 2 * u, oy - 2 * u, ox + (v.h - 2) * u, oy - (v.k + 2) * u, RED);
        return [s, 'Every point moves the same way: (x, y) → (x' + sg(v.h) + ', y' + sg(v.k) + '). Dashed = before, shaded = after.'];
      } },
    network: { w: 460, h: 230, c: [['ab', 'link A to B (0 or 1)', 0, 1, 1, 1], ['ac', 'link A to C', 0, 1, 1, 1], ['bc', 'link B to C', 0, 1, 1, 0], ['cd', 'link C to D', 0, 1, 1, 1]],
      draw: function (v) {
        var N = { A: [45, 50], B: [185, 50], C: [115, 130], D: [115, 205] }, E = [['A', 'B', v.ab], ['A', 'C', v.ac], ['B', 'C', v.bc], ['C', 'D', v.cd]], names = ['A', 'B', 'C', 'D'], s = '';
        var linked = function (a, b) { return E.some(function (e) { return e[2] && ((e[0] === a && e[1] === b) || (e[0] === b && e[1] === a)); }) ? 1 : 0; };
        E.forEach(function (e) { if (e[2]) s += line(N[e[0]][0], N[e[0]][1], N[e[1]][0], N[e[1]][1], BLUE, 3); });
        names.forEach(function (n) { s += '<circle cx="' + N[n][0] + '" cy="' + N[n][1] + '" r="17" fill="#fff" stroke="' + INK + '" stroke-width="2.5"/>' + text(N[n][0], N[n][1] + 5, n, INK, 15, 'middle'); });
        var rows = [];
        names.forEach(function (a, i) {
          var sum = 0; s += text(280 + i * 38, 40, a, BLUE, 15, 'middle') + text(244, 75 + i * 36, a, BLUE, 15, 'middle');
          names.forEach(function (b, j) { var x = a === b ? 0 : linked(a, b); sum += x; s += text(280 + i * 0 + j * 38, 75 + i * 36, x, x ? RED : '#64748b', 16, 'middle'); });
          rows.push(a + ': ' + sum);
        });
        s += '<path fill="none" stroke="' + INK + '" stroke-width="2" d="M266 52H260V192H266M408 52H414V192H408"/>';
        return [s, 'Row sums give the number of links of each person. ' + rows.join(',  ') + '.'];
      } },
    seismic: { w: 460, h: 250, c: [['q', 'strength of the shaking', 1, 5, 1, 2]],
      draw: function (v) {
        var base = [[1, 4, -3, 1], [0, 2, -2, 1], [0, 1, -1, 0]], s = '';
        base.forEach(function (r, i) {
          var y = 45 + i * 75, pts = ['80,' + y];
          r.forEach(function (n, j) { pts.push((108 + j * 45) + ',' + (y - n * v.q * 1.5)); });
          pts.push('270,' + y);
          s += text(10, y + 5, 'Station ' + (i + 1), INK, 13) + '<polyline fill="none" stroke="' + [BLUE, GREEN, RED][i] + '" stroke-width="2.5" points="' + pts.join(' ') + '"/>';
          r.forEach(function (n, j) { s += text(325 + j * 36, y + 5, n * v.q, INK, 15, 'middle'); });
        });
        s += '<path fill="none" stroke="' + INK + '" stroke-width="2" d="M308 25H302V215H308M449 25H455V215H449"/>' + text(379, 238, 'times 1 to 4 →', '#475569', 12, 'middle');
        return [s, 'Each row of the matrix is one station, each column one moment. A stronger quake multiplies every reading: a scalar multiple of the matrix.'];
      } }
  };

  function el(tag, cls, t) { var n = document.createElement(tag); if (cls) n.className = cls; if (t !== undefined) n.textContent = t; return n; }
  function build(host) {
    var def = F[host.getAttribute('data-fig')]; if (!def || host.__fig) return; host.__fig = 1;
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + def.w + ' ' + def.h); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Interactive diagram');
    svg.setAttribute('font-family', 'Poppins,system-ui,sans-serif'); svg.setAttribute('class', 'figsvg'); if (def.graph) svg.setAttribute('data-graph', '');
    var plot = document.createElementNS(NS, 'g'); svg.appendChild(plot);
    var out = el('div', 'figout'), ctr = el('div', 'figctr'), v = {}, inputs = {}, clock = 0, timer = 0;
    function render() { var r = def.draw(v, clock); plot.innerHTML = r[0]; out.textContent = r[1]; }
    var given = (host.getAttribute('data-start') || '').split(',').reduce(function (o, kv) { var p = kv.split('='); if (p.length === 2) o[p[0]] = +p[1]; return o; }, {});
    def.c.forEach(function (c) {
      var key = c[0], lab = el('label', 'figrow'), name = el('span', '', c[1]), val = el('b'), inp = document.createElement('input');
      inp.type = 'range'; inp.min = c[2]; inp.max = c[3]; inp.step = given[key] === undefined ? c[4] : 'any'; inp.value = given[key] === undefined ? c[5] : given[key];
      v[key] = +inp.value; val.textContent = f(v[key], 1);
      inp.addEventListener('input', function () { v[key] = +inp.value; val.textContent = f(v[key], 1); render(); });
      inputs[key] = { i: inp, b: val, first: +inp.value };
      lab.appendChild(name); lab.appendChild(val); lab.appendChild(inp); ctr.appendChild(lab);
    });
    function set(key, x) { v[key] = x; inputs[key].i.value = x; inputs[key].b.textContent = f(x, 1); }
    function button(t, fn) { var b = el('button', 'gb', t); b.type = 'button'; b.addEventListener('click', fn); ctr.appendChild(b); return b; }
    if (def.play || def.live) {
      var pb = button('▶ Play', function () {
        if (timer) { clearInterval(timer); timer = 0; pb.textContent = '▶ Play'; return; }
        pb.textContent = '⏸ Pause';
        timer = setInterval(function () {
          if (!svg.isConnected) { clearInterval(timer); timer = 0; return; }
          clock += .05;
          if (def.play) { var i = inputs[def.play].i, next = v[def.play] + 5; set(def.play, next > +i.max ? +i.min : next); }
          render();
        }, 60);
      });
    }
    button('Starting values', function () { Object.keys(inputs).forEach(function (k) { set(k, inputs[k].first); }); render(); });
    if (def.drag) {
      var held = false;
      var go = function (e) {
        if (!held || svg.classList.contains('drawing')) return;
        var p = def.drag(new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()));
        Object.keys(p).forEach(function (k) { var i = inputs[k].i; set(k, Math.max(+i.min, Math.min(+i.max, p[k]))); }); render();
      };
      svg.addEventListener('pointerdown', function (e) { held = true; try { svg.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ } go(e); });
      svg.addEventListener('pointermove', go);
      svg.addEventListener('pointerup', function () { held = false; });
      svg.style.cursor = 'pointer';
    }
    host.appendChild(svg); host.appendChild(out); host.appendChild(ctr); render();
  }

  /* questions about circuits whose site animation is only a list of steps get a working diagram instead */
  var LABS = { 'e14-q8i': 'V=111.803399,p=116.565051,R=2.5,X=-17.5', 'e14-q8ii': 'V=100.498756,p=5.710593,R=-10.547945,X=-5.205479', 'e14-q9': 'V=3,p=0,R=0.3,X=0', 'e14-q10': 'V=4,p=0,R=5,X=0' };
  function labs(main) {
    Array.prototype.forEach.call(main.querySelectorAll('article.q:not([data-lab])'), function (a) {
      var key = (a.id || '').split('-c1-')[1]; if (!LABS[key]) return;
      a.setAttribute('data-lab', '1');
      var old = a.querySelector('[data-anim]'); if (old) old.remove();
      var b = el('button', 'btn ghost', '▶ Animation'); b.type = 'button'; a.querySelector('.acts').appendChild(b);
      b.addEventListener('click', function () {
        var box = a.querySelector('.lab');
        if (box) { box.remove(); b.textContent = '▶ Animation'; return; }
        box = el('div', 'lab'); var host = el('div'); host.setAttribute('data-fig', 'aclab'); host.setAttribute('data-start', LABS[key]); box.appendChild(host);
        a.querySelector('.acts').after(box); b.textContent = '✕ Close animation'; build(host);
      });
    });
  }

  var main = document.getElementById('main-content');
  function boot() { Array.prototype.forEach.call(main.querySelectorAll('[data-fig]'), build); labs(main); }
  new MutationObserver(boot).observe(main, { childList: true });
  boot();
})();
