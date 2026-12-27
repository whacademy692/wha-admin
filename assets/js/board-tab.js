/* W.H. Academy Whiteboard tab host (teacher + admin panels).
   The board itself lives in /board/ (same address as the panels). Boards are saved
   only in this browser; nothing here sends anything to the server. */
(function () {
  'use strict';
  var SRC = { whiteboard: 'board/' };
  var SOLUTIONS = 'https://whacademypk.com/games/exercise-solutions.html';
  /* The pen lives on the real page (nothing is framed). Each opening gets a signed pass from the server;
     the page keeps it for that tab only and asks the server before it shows the pen. */
  function openWithPen(note) {
    var tab = window.open('', '_blank');
    if (!tab) { note.textContent = 'Your browser blocked the new tab. Allow pop-ups for this panel and press again.'; return; }
    tab.opener = null;
    note.textContent = 'Opening…';
    Promise.resolve().then(function () { return window.WHAPenPass(); }).then(function (d) {
      if (!d || !d.pass) throw new Error('The server did not give a pen pass.');
      tab.location.replace(SOLUTIONS + '#penpass=' + d.pass);
      note.textContent = '';
    }).catch(function (e) {
      tab.close();
      note.textContent = 'Could not open the pen: ' + ((e && e.message) || 'please sign in again.');
    });
  }

  var css = document.createElement('style');
  css.textContent =
    '.wb-host{position:relative}' +
    '.wb-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 8px}' +
    '.wb-title{margin:0;font-size:22px;color:inherit}' +
    '.wb-links{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px}' +
    '.wb-frame{display:block;width:100%;height:calc(100vh - 118px);min-height:640px;border:2px solid #cbd5e1;border-radius:12px;background:#fff}' +
    '.wb-open{font-size:18px;font-weight:700;color:inherit;text-decoration:underline;text-underline-offset:3px}' +
    '.wb-launch{max-width:760px;margin:8px 0 0;padding:22px 24px;border:2px solid rgba(100,116,139,.4);border-radius:16px}' +
    '.wb-launch p{margin:0 0 12px;font-size:19px;line-height:1.55;color:inherit}' +
    '.wb-launch ul{margin:0 0 16px;padding-left:24px;font-size:19px;line-height:1.6;color:inherit}' +
    '.wb-go{display:inline-block;border:0;cursor:pointer;font-family:inherit;padding:14px 26px;border-radius:12px;background:#4f46e5;color:#fff;font-size:20px;font-weight:800;text-decoration:none}' +
    '.wb-go:hover{background:#4338ca}' +
    'body.wha-board-open .t-attn{display:none}';
  document.head.appendChild(css);

  /* The Exercise tab: the real student page (same look as students see), no frame. The teacher pen sits on top of it. */
  function buildLauncher(host) {
    var box = document.createElement('div');
    box.className = 'wb-launch';
    function p(text) { var e = document.createElement('p'); e.textContent = text; return e; }
    box.appendChild(p('This is the same Exercise Solutions page your students use, with a Pen button added just for you. It opens in a new tab.'));
    var ul = document.createElement('ul');
    [
      'Pen, highlighter, eraser, shapes and text. Drag the toolbar anywhere on the screen.',
      'Select any writing, shape or text to move it. Click one side of a shape to give only that side its own colour or thickness.',
      'Your writing stays saved in this browser after you close the tab, until you press Clear everything.',
      'Sign in there with the Max-plan account made for you, so every solution of your subject opens.',
      'The pen works only in the tab this button opens, for 12 hours. Students never get it.'
    ].forEach(function (t) { var li = document.createElement('li'); li.textContent = t; ul.appendChild(li); });
    box.appendChild(ul);
    var go = document.createElement('button');
    go.type = 'button';
    go.className = 'wb-go';
    go.textContent = 'Open Exercise Solutions with pen';
    var note = p('');
    note.setAttribute('role', 'status');
    go.addEventListener('click', function () { openWithPen(note); });
    box.appendChild(go);
    box.appendChild(note);
    host.appendChild(box);
  }

  function build(host) {
    var kind = host.getAttribute('data-board-host');
    if (kind === 'exercise') { buildLauncher(host); return; }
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
    link(src, 'Open in its own tab');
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
      if (!h.querySelector('iframe,.wb-launch')) build(h);
    }
    /* A board panel is on screen: give it the room the "Needs Attention" card used. */
    document.body.classList.toggle('wha-board-open', open);
  }

  window.WHABoard = { sync: sync };
})();
