/**
 * W.H. Academy — Staff Shell
 * 2026-09-16
 *
 * Frontend-only shell:
 * - Teacher: no sidebar on sign-in; fixed sidebar after login
 * - Admin: styles existing sidebar, then loads Admin Overview + Theme module
 * - Existing handlers remain authoritative
 */
(function () {
  'use strict';
  const TEACHER_NAV = ['Boss Papers', 'Grading', 'Rechecking', 'Exercise', 'Whiteboard', 'Teacher Notes'];
  const ADMIN_NAV = ['Students','Overview','Boss Papers','Grading','Teachers','Devices','Insights','Rechecking','Analytics','Exercise','Whiteboard'];
  const STYLE_ID = 'wha-staff-shell-style';
  function norm(v) { return String(v || '').replace(/\s+/g,' ').trim(); }
  function clickables() { return Array.from(document.querySelectorAll('button,a,[role="tab"],[role="button"]')); }
  function byText(label) {
    const t = label.toLowerCase();
    return clickables().find(el => !el.closest('.wha-teacher-sidebar') && norm(el.textContent || el.value).toLowerCase() === t) || null;
  }
  function visible(el) {
    if (!el) return false;
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0;
  }
  function teacherLoginVisible() {
    const signIn = clickables().find(el => /^sign\s*in$/i.test(norm(el.textContent || el.value)) && visible(el));
    if (!signIn) return false;
    return Array.from(document.querySelectorAll('input')).some(el => {
      const hay = [el.type,el.name,el.id,el.placeholder,el.autocomplete,el.getAttribute('aria-label')].join(' ').toLowerCase();
      return /(email|pin|password)/.test(hay) && visible(el);
    });
  }
  function adminLoginVisible() {
    const signIn = clickables().find(el => /^sign\s*in$/i.test(norm(el.textContent || el.value)) && visible(el));
    if (!signIn) return false;
    const inputs = Array.from(document.querySelectorAll('input')).filter(visible);
    const hasEmail = inputs.some(el => {
      const hay = [el.type,el.name,el.id,el.placeholder,el.autocomplete,el.getAttribute('aria-label')].join(' ').toLowerCase();
      return /(email|username)/.test(hay);
    });
    const hasPassword = inputs.some(el => {
      const hay = [el.type,el.name,el.id,el.placeholder,el.autocomplete,el.getAttribute('aria-label')].join(' ').toLowerCase();
      return /(password|admin password)/.test(hay);
    });
    return hasEmail && hasPassword;
  }
  function commonAncestor(elements) {
    if (!elements.length) return null;
    let n = elements[0];
    while (n && n !== document.body) {
      if (elements.every(el => n.contains(el))) return n;
      n = n.parentElement;
    }
    return null;
  }
  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent = `
      :root{--wha-staff-sidebar-w:248px}
      .wha-staff-sidebar{box-sizing:border-box!important;width:248px!important;height:100vh!important;position:fixed!important;inset:0 auto 0 0!important;z-index:999!important;display:flex!important;flex-direction:column!important;overflow-y:auto!important;padding:22px 14px 18px!important;color:#fff!important;background:radial-gradient(circle at 90% 3%,rgba(255,255,255,.2),transparent 28%),linear-gradient(165deg,#312e81,#4338ca 55%,#7c3aed 120%)!important;border-right:1px solid rgba(255,255,255,.16)!important;box-shadow:18px 0 42px rgba(49,46,129,.18)!important}
      .wha-staff-brand{display:grid;grid-template-columns:46px 1fr;gap:11px;align-items:center;padding:10px;margin-bottom:16px;border:1px solid rgba(255,255,255,.16);border-radius:16px;background:rgba(255,255,255,.09)}
      .wha-staff-brand__mark{width:46px;height:46px;display:grid;place-items:center;border-radius:50%;overflow:hidden;font:900 15px/1 system-ui;background:rgba(255,255,255,.15);border:1px solid rgba(255,255,255,.2)}
      .wha-staff-brand__title{font:800 15px/1.15 system-ui}.wha-staff-brand__role{display:block;margin-top:4px;font:700 10px/1.2 system-ui;letter-spacing:.12em;text-transform:uppercase;color:rgba(255,255,255,.66)}
      .wha-staff-sidebar__nav{display:flex;flex-direction:column;gap:7px}
      .wha-staff-nav-item,.wha-admin-sidebar [data-wha-staff-nav]{width:100%!important;min-height:46px!important;display:flex!important;align-items:center!important;gap:11px!important;padding:10px 12px!important;border:1px solid transparent!important;border-radius:12px!important;color:rgba(255,255,255,.9)!important;background:transparent!important;font:700 14px/1.25 system-ui!important;text-decoration:none!important;cursor:pointer!important}
      .wha-staff-nav-item:hover,.wha-admin-sidebar [data-wha-staff-nav]:hover{background:rgba(255,255,255,.13)!important;border-color:rgba(255,255,255,.16)!important}
      .wha-staff-nav-item.is-active,.wha-admin-sidebar [data-wha-active="true"]{background:linear-gradient(135deg,rgba(255,255,255,.27),rgba(255,255,255,.12))!important;border-color:rgba(255,255,255,.28)!important;box-shadow:inset 4px 0 0 #fbbf24!important}
      .wha-staff-nav-icon{width:22px;flex:0 0 22px;text-align:center}.wha-staff-sidebar__footer{margin-top:auto;padding-top:13px;border-top:1px solid rgba(255,255,255,.14)}
      body.wha-teacher-shell{padding-left:248px!important;background:#f7f8ff!important}
      body.wha-teacher-shell .wha-teacher-original-tabs{display:none!important}
      @media(min-width:900px){
        html body .wha-staff-sidebar.wha-staff-sidebar.wha-staff-sidebar{overflow:hidden!important}
        html body .wha-staff-sidebar.wha-staff-sidebar.wha-staff-sidebar>*{flex:0 0 auto}
        html body .wha-staff-sidebar.wha-staff-sidebar.wha-staff-sidebar>.side__nav,html body .wha-staff-sidebar.wha-staff-sidebar.wha-staff-sidebar>.wha-staff-sidebar__nav{flex:1 1 0!important;min-height:0;flex-wrap:nowrap;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.3) transparent;margin:0 -6px;padding:0 6px 8px}
        html body .wha-staff-sidebar.wha-staff-sidebar.wha-staff-sidebar>.side__nav>*,html body .wha-staff-sidebar.wha-staff-sidebar.wha-staff-sidebar>.wha-staff-sidebar__nav>*{flex-shrink:0}
        html body .wha-staff-sidebar.wha-staff-sidebar.wha-staff-sidebar>.wha-admin-theme-footer{margin-top:0;border-top:1px solid rgba(255,255,255,.28)}
        html body .wha-staff-sidebar.wha-staff-sidebar.wha-staff-sidebar>.side__foot{margin-top:8px}
        html body .wha-staff-sidebar.wha-staff-sidebar.wha-staff-sidebar>.wha-staff-sidebar__footer{margin-top:0;border-top:1px solid rgba(255,255,255,.28);padding-top:10px}
      }
      .wha-menu-btn,.wha-menu-backdrop{display:none}
      @media(max-width:899px){
        html body.wha-teacher-shell{padding-left:0!important;padding-top:60px!important}
        html body.wha-admin-shell{padding-left:0!important}
        html body.wha-admin-shell .main{padding-top:66px!important}
        html body.wha-admin-shell .wha-menu-btn,html body.wha-teacher-shell .wha-menu-btn{display:grid;place-items:center;position:fixed;top:12px;left:12px;z-index:997;width:44px;height:44px;padding:0;border:0;border-radius:12px;background:#4338ca;color:#fff;box-shadow:0 8px 20px rgba(49,46,129,.3);cursor:pointer}
        html body.wha-menu-open .wha-menu-backdrop{display:block;position:fixed;inset:0;z-index:998;background:rgba(10,8,35,.55)}
        html body.wha-menu-open{overflow:hidden!important}
        html body .wha-staff-sidebar.wha-staff-sidebar.wha-staff-sidebar{position:fixed!important;inset:0 auto 0 0!important;width:min(280px,84vw)!important;height:100vh!important;height:100dvh!important;margin:0!important;padding:16px 14px!important;border-radius:0!important;display:flex!important;flex-direction:column!important;flex-wrap:nowrap!important;align-items:stretch!important;gap:8px!important;overflow:hidden!important;transform:translateX(-105%);visibility:hidden;transition:transform .2s ease,visibility .2s;z-index:999!important}
        html body.wha-menu-open .wha-staff-sidebar.wha-staff-sidebar.wha-staff-sidebar{transform:none;visibility:visible}
        html body .wha-staff-sidebar.wha-staff-sidebar.wha-staff-sidebar>*{flex:0 0 auto}
        html body .wha-staff-sidebar.wha-staff-sidebar.wha-staff-sidebar>.side__brand{display:grid!important}
        html body .wha-staff-sidebar.wha-staff-sidebar.wha-staff-sidebar>.side__nav,html body .wha-staff-sidebar.wha-staff-sidebar.wha-staff-sidebar>.wha-staff-sidebar__nav{display:flex!important;flex-direction:column!important;flex:1 1 0!important;flex-wrap:nowrap!important;min-height:0;overflow-y:auto!important;overscroll-behavior:contain;gap:5px}
        html body .wha-staff-sidebar.wha-staff-sidebar.wha-staff-sidebar>.side__nav>*,html body .wha-staff-sidebar.wha-staff-sidebar.wha-staff-sidebar>.wha-staff-sidebar__nav>*{width:100%!important;flex-shrink:0;white-space:normal!important}
        html body .wha-staff-sidebar.wha-staff-sidebar.wha-staff-sidebar>.wha-admin-theme-footer,html body .wha-staff-sidebar.wha-staff-sidebar.wha-staff-sidebar>.wha-staff-sidebar__footer{margin:0;border-top:1px solid rgba(255,255,255,.28);padding-top:10px}
        html body .wha-staff-sidebar.wha-staff-sidebar.wha-staff-sidebar>.side__foot{display:flex!important;flex-direction:column!important;align-items:stretch!important;margin:0!important}
        html body .wha-staff-sidebar.wha-staff-sidebar.wha-staff-sidebar .side__who{display:block!important}
      }
    `;
    document.head.appendChild(s);
  }
  function brand(role) {
    const x = document.createElement('div');
    x.className = 'wha-staff-brand';
    x.innerHTML = '<div class="wha-staff-brand__mark"><img src="assets/logo-mark.webp" width="46" height="46" alt="" style="width:100%;height:100%;object-fit:contain;border-radius:50%;background:#fff;display:block"></div><div><div class="wha-staff-brand__title">W.H. Academy</div><span class="wha-staff-brand__role">'+role+'</span></div>';
    return x;
  }
  function navButton(label, icon) {
    const b = document.createElement('button');
    b.type='button'; b.className='wha-staff-nav-item';
    b.innerHTML='<span class="wha-staff-nav-icon" aria-hidden="true">'+icon+'</span><span>'+label+'</span>';
    return b;
  }

  function ensureStaffExperienceCss() {
    if (document.querySelector('link[data-wha-staff-experience]')) return;
    const css=document.createElement('link');
    css.rel='stylesheet';
    css.href='assets/css/staff-experience.css';
    css.dataset.whaStaffExperience='true';
    document.head.appendChild(css);
  }
  function ensureTeacherEnhancements() {
    if (!document.querySelector('link[data-wha-teacher-themes]')) {
      const css=document.createElement('link');
      css.rel='stylesheet';
      css.href='assets/css/teacher-themes.css';
      css.dataset.whaTeacherThemes='true';
      document.head.appendChild(css);
    }
    if (!document.querySelector('script[data-wha-teacher-theme]')) {
      const js=document.createElement('script');
      js.src='assets/js/teacher-theme.js';
      js.defer=true;
      js.dataset.whaTeacherTheme='true';
      document.body.appendChild(js);
    }
    ensureStaffExperienceCss();
  }
  function removeTeacherSidebar() {
    document.querySelector('.wha-teacher-sidebar')?.remove();
    document.body.classList.remove('wha-teacher-shell');
  }

  function teacherNavComplete() {
    const have = document.querySelectorAll('.wha-teacher-sidebar [data-wha-teacher-nav]').length;
    const want = TEACHER_NAV.filter(l => byText(l)).length;
    return want <= have;
  }

  function setupTeacher() {
    if (teacherLoginVisible()) { removeTeacherSidebar(); return false; }
    if (document.querySelector('.wha-teacher-sidebar')) {
      if (teacherNavComplete()) { ensureTeacherEnhancements(); return true; }
      removeTeacherSidebar(); /* a tab appeared later (Rechecking): build the menu again with it */
    }
    const originals = TEACHER_NAV.map(byText).filter(Boolean);
    if (originals.length < 2) return false;
    const root = commonAncestor(originals);
    if (root) root.classList.add('wha-teacher-original-tabs');
    const aside = document.createElement('aside');
    aside.className='wha-staff-sidebar wha-teacher-sidebar';
    aside.appendChild(brand('Teacher workspace'));
    const nav = document.createElement('nav'); nav.className='wha-staff-sidebar__nav';
    const icons={'Boss Papers':'◇','Grading':'✓','Rechecking':'↪','Exercise':'✎','Whiteboard':'▭','Teacher Notes':'▤'};
    const teacherButtons={};
    let teacherActiveLabel='';
    function visibleTeacherSection(){
      const headings=Array.from(document.querySelectorAll('h1,h2,h3,[data-panel-title]'))
        .filter(el=>visible(el))
        .map(el=>norm(el.textContent))
        .filter(Boolean);

      for(const label of TEACHER_NAV){
        if(headings.some(text=>text===label || text.startsWith(label+' '))) return label;
      }
      return '';
    }

    function syncTeacherActive(preferred){
      if(preferred) teacherActiveLabel=preferred;
      const visibleLabel=visibleTeacherSection();
      if(visibleLabel) teacherActiveLabel=visibleLabel;
      if(!teacherActiveLabel) teacherActiveLabel='Boss Papers';
      Object.entries(teacherButtons).forEach(([label,btn])=>{
        const active=(label===teacherActiveLabel);
        btn.classList.toggle('is-active',active);
        btn.dataset.whaTeacherActive=active?'true':'false';
        if(active) btn.setAttribute('aria-current','page');
        else btn.removeAttribute('aria-current');
      });
    }

    TEACHER_NAV.forEach(label=>{
      const orig=byText(label);
      if(!orig)return;
      const b=navButton(label,icons[label]);
      teacherButtons[label]=b;
      b.dataset.whaTeacherNav=label;

      b.addEventListener('click',()=>{
        teacherActiveLabel=label;
        syncTeacherActive(label);
        const tabKey=orig.getAttribute&&orig.getAttribute('data-tab');
        /* open the panel directly; fall back to clicking the original tab button */
        if(window.WHATeacherTabs&&tabKey){window.WHATeacherTabs.switchTab(tabKey);if(tabKey==='rechecking')orig.click();}
        else orig.click();

        requestAnimationFrame(()=>syncTeacherActive(label));
        setTimeout(()=>syncTeacherActive(label),100);
      });

      orig.addEventListener('click',()=>{
        teacherActiveLabel=label;
        setTimeout(()=>syncTeacherActive(label),0);
      });
      nav.appendChild(b);
    });

    aside.appendChild(nav);
    syncTeacherActive();
    const teacherContentObserver=new MutationObserver(()=>{
      const visibleLabel=visibleTeacherSection();
      if(visibleLabel && visibleLabel!==teacherActiveLabel){
        teacherActiveLabel=visibleLabel;
        syncTeacherActive();
      }
    });
    teacherContentObserver.observe(document.body,{
      childList:true,
      subtree:true,
      attributes:true,
      attributeFilter:['hidden','class','style','aria-hidden']
    });
    const signout = clickables().find(el=>/^sign\s*out$/i.test(norm(el.textContent||el.value)));
    if(signout){
      const f=document.createElement('div'); f.className='wha-staff-sidebar__footer';
      const b=navButton('Sign out','↗'); b.addEventListener('click',()=>signout.click()); f.appendChild(b); aside.appendChild(f);
    }

    document.body.insertBefore(aside,document.body.firstChild);
    document.body.classList.add('wha-teacher-shell');
    ensureTeacherEnhancements();
    return true;
  }
  function adminRoot() {
    const found = ADMIN_NAV.map(byText).filter(Boolean);
    // Use the real sidebar element: on a phone it is full width, so measuring picked only the menu list.
    const aside = document.querySelector('#console aside.side');
    if (aside && found.filter(el => aside.contains(el)).length >= 5) return {root:aside,matches:found.filter(el => aside.contains(el))};
    const matches = found.filter(visible);
    if (matches.length < 5) return null;
    let root = commonAncestor(matches);
    if (!root) return null;
    let n=root;
    while(n && n!==document.body){
      const r=n.getBoundingClientRect();
      if(r.width>150 && r.width<360 && matches.filter(el=>n.contains(el)).length>=5) root=n;
      n=n.parentElement;
    }
    return {root,matches};
  }
  function ensureAdminEnhancements() {
    if (adminLoginVisible()) return;
    if (!document.querySelector('link[data-wha-admin-themes]')) {
      const css=document.createElement('link'); css.rel='stylesheet'; css.href='assets/css/admin-themes.css'; css.dataset.whaAdminThemes='true'; document.head.appendChild(css);
    }
    if (!document.querySelector('script[data-wha-admin-overview-theme]')) {
      const js=document.createElement('script'); js.src='assets/js/admin-overview-theme.js'; js.defer=true; js.dataset.whaAdminOverviewTheme='true'; document.body.appendChild(js);
    }
    ensureStaffExperienceCss();
  }
  function setupAdmin() {
    if (adminLoginVisible()) return false;

    const existing=document.querySelector('.wha-admin-sidebar');
    if (existing) { ensureAdminEnhancements(); return true; }
    const found=adminRoot(); if(!found)return false;
    found.root.classList.add('wha-staff-sidebar','wha-admin-sidebar');
    found.matches.forEach(el=>{
      el.dataset.whaStaffNav=norm(el.textContent||el.value);
      el.addEventListener('click',()=>{
        found.matches.forEach(x=>delete x.dataset.whaActive);
        el.dataset.whaActive='true';
      });
      if(/\b(active|selected|is-active)\b/i.test(el.className||'')||el.getAttribute('aria-current')==='page') el.dataset.whaActive='true';
    });
    document.body.classList.add('wha-admin-shell');
    found.root.addEventListener('click',e=>{
      const item=e.target.closest('button[data-view]'); if(!item)return;
      found.root.querySelectorAll('[data-wha-active]').forEach(x=>delete x.dataset.whaActive);
      item.dataset.whaActive='true';
    });
    ensureAdminEnhancements();
    return true;
  }
  function setupMobileMenu() {
    if (document.querySelector('.wha-menu-btn')) return;
    const btn=document.createElement('button');
    btn.type='button'; btn.className='wha-menu-btn'; btn.setAttribute('aria-label','Open menu'); btn.setAttribute('aria-expanded','false');
    btn.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>';
    const back=document.createElement('div'); back.className='wha-menu-backdrop';
    const set=open=>{document.body.classList.toggle('wha-menu-open',open);btn.setAttribute('aria-expanded',String(open));};
    btn.addEventListener('click',()=>set(true));
    back.addEventListener('click',()=>set(false));
    document.addEventListener('keydown',e=>{if(e.key==='Escape')set(false);});
    document.addEventListener('click',e=>{
      if(e.target.closest('.wha-staff-sidebar .side__nav button, .wha-staff-sidebar .side__nav a, .wha-staff-sidebar__nav button, .wha-staff-sidebar__nav a, .wha-staff-sidebar .side__foot button, [data-admin-theme-button], [data-teacher-theme-button]'))set(false);
    },true);
    matchMedia('(min-width:900px)').addEventListener('change',e=>{if(e.matches)set(false);});
    document.body.append(btn,back);
  }
  function boot() {
    injectStyles();
    setupMobileMenu();
    const teacher=/teacher\.html$/i.test(location.pathname);
    if(teacher){
      const refresh=()=>teacherLoginVisible()?removeTeacherSidebar():setupTeacher();
      refresh();
      const o=new MutationObserver(()=>requestAnimationFrame(refresh));
      o.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','class','style','aria-hidden']});
    } else {
      let adminQueued=false;
      const refreshAdmin=()=>{
        if(adminQueued)return;
        adminQueued=true;
        requestAnimationFrame(()=>{
          adminQueued=false;

          // Critical auth gate: do not initialize Admin themes/shell while the
          // visible sign-in form is on screen, even if hidden dashboard markup
          // already exists in the DOM.
          if(adminLoginVisible()){
            document.body.classList.remove('wha-admin-shell','wha-admin-overview-open');
            return;
          }
          setupAdmin();
        });
      };

      refreshAdmin();

      const adminObserver=new MutationObserver(refreshAdmin);
      adminObserver.observe(document.body,{
        childList:true,
        subtree:true,
        attributes:true,
        attributeFilter:['hidden','class','style','aria-hidden']
      });
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true}); else boot();
})();

/* W.H. Academy — Staff Notification Center loader — integrated */
(function whaLoadStaffNotifications() {
  'use strict';

  function load() {
    if (!document.querySelector('link[data-wha-staff-notifications]')) {
      const css = document.createElement('link');
      css.rel = 'stylesheet';
      css.href = 'assets/css/staff-notifications.css?v=20261227';
      css.dataset.whaStaffNotifications = '1';
      document.head.appendChild(css);
    }

    if (!document.querySelector('script[data-wha-staff-notifications]')) {
      const js = document.createElement('script');
      js.src = 'assets/js/staff-notifications.js?v=20261227';
      js.defer = true;
      js.dataset.whaStaffNotifications = '1';
      document.body.appendChild(js);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', load, { once: true });
  } else {
    load();
  }
})();
