/* W.H. Academy Whiteboard tab host (teacher + admin panels).
   The board itself lives in /board/ (same address as the panels). Boards are saved
   only in this browser; nothing here sends anything to the server. */
(function () {
  'use strict';
  var SRC = { whiteboard: 'board/', exercise: 'board/?mode=exercise' };
  var SOLUTIONS = 'https://whacademypk.com/games/exercise-solutions.html';

  var css = document.createElement('style');
  css.textContent =
    '.wb-host{position:relative}' +
    '.wb-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 8px}' +
    '.wb-title{margin:0;font-size:22px;color:inherit}' +
    '.wb-links{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px}' +
    '.wb-frame{display:block;width:100%;height:calc(100vh - 118px);min-height:640px;border:2px solid #cbd5e1;border-radius:12px;background:#fff}' +
    '.wb-open{font-size:18px;font-weight:700;color:inherit;text-decoration:underline;text-underline-offset:3px}' +
    'body.wha-board-open .t-attn{display:none}';
  document.head.appendChild(css);

  function build(host) {
    var kind = host.getAttribute('data-board-host');
    var src = SRC[kind];
    if (!src) return;
    var links = document.createElement('div');
    links.className = 'wb-links';
    function link(href, text) {
      var a = document.createElement('a');
      a.className = 'wb-open';
      a.href = href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = text;
      links.appendChild(a);
    }
    link(src, kind === 'exercise' ? 'Open the pen board in its own tab' : 'Open in its own tab');
    /* the real solutions page of the main site (a page on our own site only) */
    if (kind === 'exercise') link(SOLUTIONS, 'Open the solutions page in a new tab');
    var f = document.createElement('iframe');
    f.className = 'wb-frame';
    f.title = kind === 'exercise' ? 'Exercise tab with pen' : 'Whiteboard';
    f.setAttribute('allow', 'fullscreen');
    f.setAttribute('referrerpolicy', 'no-referrer');
    f.src = src;
    var bar = host.querySelector('.wb-bar') || host;
    bar.appendChild(links);
    host.appendChild(f);
  }

  /* Call after a panel is shown: the board loads the first time its tab is opened. */
  function sync() {
    var hosts = document.querySelectorAll('[data-board-host]');
    var open = false;
    for (var i = 0; i < hosts.length; i++) {
      var h = hosts[i];
      var sec = h.closest('[data-panel]');
      if (!sec || sec.hidden) continue;
      open = true;
      if (!h.querySelector('iframe')) build(h);
    }
    /* A board panel is on screen: give it the room the "Needs Attention" card used. */
    document.body.classList.toggle('wha-board-open', open);
  }

  window.WHABoard = { sync: sync };
})();
