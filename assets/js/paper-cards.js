/* paper-cards.js - card navigation shared by Boss Papers (admin, teacher) and Week tests:
   Class -> Subject -> Chapter -> Level (Easy, Medium, Hard) -> papers. */
(function () {
  'use strict';
  var TIERS = ['Easy', 'Medium', 'Hard', 'Other'];
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  // Chapter number from the title, the chapter ref or the paper id. 0 = full book, 999 = not known.
  function chapter(p) {
    var t = String(p.title || '');
    if (/full[\s-]*(book|course)/i.test(t) || /-FULL\b/i.test(String(p.paperId || ''))) return 0;
    var m = t.match(/\bch(?:ap(?:ter)?)?\.?\s*(\d+)/i) || String(p.paperId || '').match(/-CH0*(\d+)/i)
      || String(p.chapterRef || '').match(/\bch(?:apter)?[-_ ]?0*(\d+)/i);
    if (m) return Number(m[1]);
    return (p.level === 'L2' || p.level === 'L3') ? 0 : 999;
  }
  function tier(p) {
    var m = String(p.title || '').match(/\b(easy|medium|hard)\b/i), id = String(p.paperId || '').match(/-(E|M|H)$/);
    if (m) return m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase();
    return id ? { E: 'Easy', M: 'Medium', H: 'Hard' }[id[1]] : 'Other';
  }
  // Chapter name as written in the paper title: "Ch 3 · Sets and Relations (Easy)" -> "Sets and Relations".
  function chapterName(p) {
    var t = String(p.title || '').replace(/\s*\((easy|medium|hard)\)\s*$/i, '');
    var m = t.match(/^\s*(?:ch(?:ap(?:ter)?)?\.?\s*\d+)\s*[·:\-–—]\s*(.+)$/i);
    return m && !/\bweek\s*\d/i.test(m[1]) ? m[1].replace(/^Week\s+\d+\s+test:\s*/i, '') : '';
  }
  function grid(cards) {
    return '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(min(170px,100%),1fr));gap:.75rem;margin-bottom:.75rem">' +
      cards.map(function (c) {
        return '<button type="button" class="panel" data-act="pc-card" data-key="' + esc(c.key) + '" style="text-align:left;cursor:pointer;margin:0;color:inherit;font:inherit;min-width:0">' +
          '<div class="pp-row__title"><strong>' + esc(c.title) + '</strong></div><div class="cell-sub muted">' + esc(c.sub) + '</div></button>';
      }).join('') + '</div>';
  }
  // Back buttons for every step already taken.
  function crumbs(names) {
    if (!names.length) return '';
    return '<p style="display:flex;flex-wrap:wrap;gap:.4rem;align-items:center">' +
      '<button type="button" class="btn btn--quiet btn--sm" data-act="pc-up" data-depth="0">← All classes</button>' +
      names.map(function (n, i) {
        return i === names.length - 1 ? '<strong>' + esc(n) + '</strong>'
          : '<button type="button" class="btn btn--quiet btn--sm" data-act="pc-up" data-depth="' + (i + 1) + '">' + esc(n) + '</button>';
      }).join(' ') + '</p>';
  }
  /* path = [class, subject, chapter, tier] (as far as the person has gone). Returns what to draw:
     { cards, names, list } where list holds the papers under the path, and cards is null on the last step. */
  function walk(papers, path, tiers) {
    var steps = [
      function (p) { return String(p.classLevel || 11); },
      function (p) { return p.subject || 'Whole class'; },
      function (p) { return String(chapter(p)); }
    ];
    if (tiers) steps.push(tier);
    function label(i, key) {
      if (i === 0) return 'Class ' + key;
      if (i === 2) return key === '0' ? 'Full book' : key === '999' ? 'Other papers' : 'Chapter ' + key;
      return i === 3 && key === 'Other' ? 'No level' : key;
    }
    var list = papers, names = [], depth = 0;
    for (; depth < path.length && depth < steps.length; depth++) {
      var next = list.filter(function (p) { return steps[depth](p) === path[depth]; });
      if (!next.length) { path.length = depth; break; }
      list = next; names.push(label(depth, path[depth]));
    }
    if (depth >= steps.length) return { cards: null, names: names, list: list };
    var groups = {};
    list.forEach(function (p) { var k = steps[depth](p); (groups[k] = groups[k] || []).push(p); });
    var keys = Object.keys(groups);
    // A chapter whose papers carry no level goes straight to the list.
    if (depth === 3 && keys.length === 1 && keys[0] === 'Other') return { cards: null, names: names, list: list };
    keys.sort(function (a, b) {
      if (depth === 3) return TIERS.indexOf(a) - TIERS.indexOf(b);
      if (depth === 2) return (Number(a) || 1000) - (Number(b) || 1000);
      return a.localeCompare(b, undefined, { numeric: true });
    });
    return { names: names, list: list, cards: keys.map(function (k) {
      var g = groups[k], live = g.filter(function (p) { return p.status === 'Active'; }).length;
      var name = depth === 2 && Number(k) > 0 && Number(k) < 999 ? g.map(chapterName).filter(Boolean)[0] : '';
      return { key: k, title: label(depth, k) + (name ? ' · ' + name : ''), sub: g.length + ' paper(s) · ' + live + ' active' };
    }) };
  }
  window.PaperCards = { walk: walk, grid: grid, crumbs: crumbs, chapter: chapter, tier: tier };
})();
