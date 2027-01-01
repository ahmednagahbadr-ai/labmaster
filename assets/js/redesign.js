/* LabMaster redesign motion layer: GSAP when available, graceful CSS/IO fallback. */
(function(){
  'use strict';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var app = document.getElementById('app');
  var bar = document.querySelector('.topbar');

  function onScroll(){ if(bar) bar.classList.toggle('lm-scrolled', window.scrollY > 24); }
  window.addEventListener('scroll', onScroll, {passive:true}); onScroll();

  var io = ('IntersectionObserver' in window && !reduced) ? new IntersectionObserver(function(entries){
    entries.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('lm-in'); io.unobserve(e.target); } });
  }, {threshold:.12, rootMargin:'0px 0px -6% 0px'}) : null;

  function reveal(scope){
    if(reduced || !scope) return;
    var els = scope.querySelectorAll('.section-head,.card,.road-step,.block,.toolbar,.comm-card,.video-facade,.dept-row');
    els.forEach(function(el,i){
      if(el.classList.contains('lm-reveal')) return;
      el.classList.add('lm-reveal');
      el.style.setProperty('--lm-delay', Math.min(i%6,5)*55 + 'ms');
      if(io) io.observe(el); else el.classList.add('lm-in');
    });
  }

  function heroIntro(){
    if(reduced || !window.gsap) return;
    var panel = document.querySelector('.hero-grid > div:first-child');
    var img = document.querySelector('.hero-img');
    if(!panel) return;
    var tl = window.gsap.timeline({defaults:{ease:'power3.out'}});
    tl.from(panel,{y:34,opacity:0,duration:.85})
      .from(panel.children,{y:18,opacity:0,duration:.55,stagger:.07},'-=.45');
    if(img) tl.from(img,{y:42,opacity:0,rotate:-3,duration:.9},'-=.65');
  }

  function tilt(scope){
    if(reduced || !window.matchMedia('(pointer:fine)').matches) return;
    scope.querySelectorAll('.card:not(.lm-tilt)').forEach(function(card){
      card.classList.add('lm-tilt');
      card.addEventListener('pointermove', function(ev){
        var r = card.getBoundingClientRect();
        var x = (ev.clientX-r.left)/r.width - .5, y = (ev.clientY-r.top)/r.height - .5;
        card.style.transform = 'perspective(900px) rotateX(' + (-y*3.2) + 'deg) rotateY(' + (x*3.2) + 'deg) translateY(-6px)';
      });
      card.addEventListener('pointerleave', function(){ card.style.transform=''; });
    });
  }

  function enhance(){ reveal(app); tilt(app); heroIntro(); }
  if(app){
    enhance();
    var pending=false;
    new MutationObserver(function(){
      if(pending) return; pending=true;
      requestAnimationFrame(function(){ pending=false; reveal(app); tilt(app); });
    }).observe(app,{childList:true});
    window.addEventListener('hashchange', function(){ setTimeout(heroIntro, 60); });
  }
})();

/* v2: scroll progress, back-to-top, page transition, glass light, search shortcut */
(function(){
  'use strict';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var app = document.getElementById('app');

  var progress = document.createElement('div');
  progress.className = 'lm-progress'; progress.setAttribute('aria-hidden','true');
  document.body.appendChild(progress);

  var topBtn = document.createElement('button');
  topBtn.className = 'lm-top'; topBtn.type = 'button';
  topBtn.textContent = '↑'; topBtn.setAttribute('aria-label','العودة إلى أعلى الصفحة');
  topBtn.addEventListener('click', function(){
    window.scrollTo({top:0, behavior: reduced ? 'auto' : 'smooth'});
  });
  document.body.appendChild(topBtn);

  function onScroll(){
    var max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.transform = 'scaleX(' + (max > 0 ? Math.min(window.scrollY/max,1) : 0) + ')';
    topBtn.classList.toggle('show', window.scrollY > 700);
  }
  window.addEventListener('scroll', onScroll, {passive:true});
  window.addEventListener('resize', onScroll, {passive:true});
  onScroll();

  window.addEventListener('hashchange', function(){
    if(reduced || !app) return;
    app.classList.remove('lm-page-in');
    void app.offsetWidth;
    app.classList.add('lm-page-in');
    setTimeout(onScroll, 80);
  });

  function glow(scope){
    if(reduced || !window.matchMedia('(pointer:fine)').matches) return;
    scope.querySelectorAll('.card:not([data-lm-glow]),.hero-grid > div:first-child:not([data-lm-glow])').forEach(function(el){
      el.dataset.lmGlow = '1';
      el.addEventListener('pointermove', function(ev){
        var r = el.getBoundingClientRect();
        el.style.setProperty('--lm-mx', ((ev.clientX-r.left)/r.width*100) + '%');
        el.style.setProperty('--lm-my', ((ev.clientY-r.top)/r.height*100) + '%');
      });
    });
  }
  if(app){
    glow(app);
    var pending = false;
    new MutationObserver(function(){
      if(pending) return; pending = true;
      requestAnimationFrame(function(){ pending = false; glow(app); onScroll(); });
    }).observe(app,{childList:true});
  }

  document.addEventListener('keydown', function(ev){
    var tag = (document.activeElement && document.activeElement.tagName) || '';
    if(ev.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(tag)){
      var input = document.getElementById('headQ');
      if(input && input.offsetParent !== null){ ev.preventDefault(); input.focus(); }
    }
    if(ev.key === 'Escape' && document.activeElement && document.activeElement.id === 'headQ'){
      document.activeElement.blur();
    }
  });
})();

/* v2.1: real SVG search icon replaces the emoji in placeholders */
(function(){
  function clean(scope){
    scope.querySelectorAll('input[type="search"][placeholder]').forEach(function(i){
      i.placeholder = i.placeholder.replace(/^🔍\s*/,'');
    });
  }
  clean(document);
  var app=document.getElementById('app');
  if(app) new MutationObserver(function(){clean(app);}).observe(app,{childList:true});
})();

/* v3: interior development — progressive enhancements per section */
(function(){
  'use strict';
  var app = document.getElementById('app');
  if(!app) return;
  function route(){ return (location.hash.replace(/^#/,'')||'home').split('?')[0].split('/')[0]; }
  function el(tag, cls, html){ var e=document.createElement(tag); if(cls)e.className=cls; if(html!=null)e.innerHTML=html; return e; }

  function detailToc(){
    if(route()!=='test' || app.querySelector('.lm-toc')) return;
    var hero = app.querySelector('.detail-hero');
    var heads = app.querySelectorAll('.block > h2, .notes-box > h2, .warn-box > h2');
    if(!hero || heads.length<3) return;
    var toc = el('nav','lm-toc'); toc.setAttribute('aria-label','فهرس أقسام التحليل');
    heads.forEach(function(h,i){
      if(!h.id) h.id = 'lm-sec-' + i;
      var a = el('a','',h.textContent.replace(/^[^\u0600-\u06FFA-Za-z0-9]+/,'').trim());
      a.href = '#' + h.id;
      a.addEventListener('click', function(ev){ ev.preventDefault(); h.scrollIntoView({behavior:'smooth',block:'start'}); });
      toc.appendChild(a);
    });
    var section = app.querySelector('.section .container');
    if(section) section.insertBefore(toc, section.firstChild);
  }

  function conditionsCats(){
    if(route()!=='conditions') return;
    app.querySelectorAll('#cgrid .card:not(.lm-cond)').forEach(function(card){
      card.classList.add('lm-cond');
      var t = card.textContent;
      var cat = /صيام|امتناع|أكل|شرب/.test(t) ? ['fasting','صيام وامتناع']
        : /بول|سائل|عينة|تجميع|24 ساعة/.test(t) ? ['sample','جمع عينة']
        : /صباح|توقيت|أيام|دورة|قبل|بعد/.test(t) ? ['timing','توقيت'] : ['general','شرط عام'];
      card.dataset.cat = cat[0];
      card.appendChild(el('span','lm-cat',cat[1]));
    });
  }

  function abbrCopy(){
    if(route()!=='abbreviations') return;
    var table = app.querySelector('table.tbl');
    if(table && table.parentElement && !table.parentElement.classList.contains('lm-abbr-wrap')){
      table.parentElement.classList.add('lm-abbr-wrap');
      table.parentElement.removeAttribute('style');
    }
    app.querySelectorAll('#abody tr:not([data-lm-copy])').forEach(function(row){
      row.dataset.lmCopy = '1';
      var first = row.querySelector('td');
      if(!first || row.querySelector('.empty')) return;
      var abbr = first.textContent.trim();
      var btn = el('button','lm-copy-abbr','نسخ'); btn.type='button';
      btn.setAttribute('aria-label','نسخ الاختصار ' + abbr);
      btn.addEventListener('click', function(){
        var done = function(){ btn.textContent='تم ✓'; setTimeout(function(){btn.textContent='نسخ';},1600); };
        if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(abbr).then(done, done);
        else done();
      });
      first.appendChild(document.createTextNode(' ')); first.appendChild(btn);
    });
  }

  function videosSearch(){
    if(route()!=='videos') return;
    var grid = document.getElementById('vgrid');
    var btns = document.getElementById('vBtns');
    if(!grid || !btns || app.querySelector('.lm-vtools')) return;
    var tools = el('div','lm-vtools');
    var input = el('input','lm-vsearch'); input.type='search';
    input.placeholder = 'ابحث في الفيديوهات… سحب، CBC، ميكروسكوب';
    input.setAttribute('aria-label','بحث في مكتبة الفيديوهات');
    var count = el('span','count-note','');
    tools.appendChild(input); tools.appendChild(count);
    btns.insertAdjacentElement('afterend', tools);
    function apply(){
      var q = input.value.trim().toLowerCase(), shown = 0;
      grid.querySelectorAll(':scope > div').forEach(function(item){
        var hit = !q || item.textContent.toLowerCase().indexOf(q) !== -1;
        item.style.display = hit ? '' : 'none';
        if(hit) shown++;
      });
      count.textContent = shown + ' فيديو';
      var empty = grid.querySelector('.lm-vempty');
      if(!shown && !empty) grid.appendChild(el('div','empty lm-vempty','لا فيديوهات مطابقة لبحثك في هذا التصنيف — جرّب كلمة أخرى أو اختر «الكل».'));
      if(shown && empty) empty.remove();
    }
    input.addEventListener('input', apply);
    btns.addEventListener('click', function(){ setTimeout(apply, 30); });
    apply();
  }

  function findingsSummary(){
    if(route()!=='results') return;
    var out = document.getElementById('anOut');
    if(!out || out.querySelector('.lm-find-summary')) return;
    var items = out.querySelectorAll('.finding');
    if(!items.length) return;
    var crit=0, warn=0, good=0;
    items.forEach(function(f){
      if(f.classList.contains('finding-crit')||f.classList.contains('finding-alert')) crit++;
      else if(f.classList.contains('finding-warn')) warn++;
      else if(f.classList.contains('finding-good')) good++;
    });
    var bar = el('div','lm-find-summary',
      '<span>كل النتائج: ' + items.length + '</span>' +
      (crit?'<span>تنبيهات مهمة: ' + crit + '</span>':'') +
      (warn?'<span>ملاحظات: ' + warn + '</span>':'') +
      (good?'<span>مطمئنة: ' + good + '</span>':''));
    out.insertBefore(bar, out.firstChild);
  }

  function notesSearch(){
    if(route()!=='myhub') return;
    var list = app.querySelector('[data-notes-list]');
    if(!list || app.querySelector('.lm-note-search')) return;
    var input = el('input','lm-note-search'); input.type='search';
    input.placeholder = 'ابحث في نوتاتي…';
    input.setAttribute('aria-label','بحث في النوتات');
    list.insertAdjacentElement('beforebegin', input);
    input.addEventListener('input', function(){
      var q = input.value.trim().toLowerCase();
      list.querySelectorAll('.note-item').forEach(function(n){
        n.style.display = (!q || n.textContent.toLowerCase().indexOf(q) !== -1) ? '' : 'none';
      });
    });
  }

  function enhance(){ detailToc(); conditionsCats(); abbrCopy(); videosSearch(); findingsSummary(); notesSearch(); }
  enhance();
  var pending=false;
  new MutationObserver(function(){
    if(pending) return; pending=true;
    requestAnimationFrame(function(){ pending=false; enhance(); });
  }).observe(app,{childList:true,subtree:true});
  window.addEventListener('hashchange', function(){ setTimeout(enhance, 80); });
})();

/* v5: floating community chat — reuses the existing #communityApp node/logic. */
(function(){
  'use strict';
  var app = document.getElementById('app');
  if(!app || document.querySelector('.lm-chat-launcher')) return;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mobileMq = window.matchMedia('(max-width: 700px)');
  var host = null, hostMode = null, originParent = null, originNext = null, placeholder = null;
  var currentCid = 'main', refreshTimer = null, lastFocus = null, initializing = false;

  function route(){ return (location.hash.replace(/^#/,'')||'home').split('?')[0].split('/')[0]; }
  function make(tag, cls, html){ var e=document.createElement(tag); if(cls)e.className=cls; if(html!=null)e.innerHTML=html; return e; }
  function icon(paths){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>'; }

  var launcher = make('button','lm-chat-launcher',
    '<span class="lm-chat-launcher-icon">' + icon('<path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5c-1.5 0-3-.4-4.2-1.1L3 20l1.1-5.3A8.5 8.5 0 1 1 21 11.5Z"/><path d="M8.5 10.5h.01M12.5 10.5h.01M16.5 10.5h.01"/>') + '</span>' +
    '<span>المجتمع</span><span class="lm-chat-live" aria-hidden="true"></span>');
  launcher.type='button';
  launcher.setAttribute('aria-label','فتح شات مجتمع LabMaster');
  launcher.setAttribute('aria-expanded','false');
  launcher.setAttribute('aria-controls','lmChatPanel');

  var panel = make('section','lm-chat-panel');
  panel.id='lmChatPanel';
  panel.setAttribute('role','dialog');
  panel.setAttribute('aria-labelledby','lmChatTitle');
  panel.setAttribute('aria-hidden','true');
  panel.innerHTML =
    '<header class="lm-chat-head">' +
      '<div class="lm-chat-brand"><span class="lm-chat-avatar" aria-hidden="true">💬</span>' +
      '<span class="lm-chat-heading"><strong id="lmChatTitle">مجتمع LabMaster</strong>' +
      '<small class="lm-chat-status" role="status">اسأل وشارك ورد على زملائك</small></span></div>' +
      '<div class="lm-chat-tools">' +
        '<button type="button" class="lm-chat-tool" data-lm-chat-refresh aria-label="تحديث الشات" title="تحديث">' + icon('<path d="M21 12a9 9 0 1 1-2.6-6.3"/><path d="M21 3v6h-6"/>') + '</button>' +
        '<button type="button" class="lm-chat-tool" data-lm-chat-full aria-label="فتح صفحة المجتمع كاملة" title="صفحة المجتمع">' + icon('<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"/>') + '</button>' +
        '<button type="button" class="lm-chat-tool" data-lm-chat-min aria-label="تصغير الشات" title="تصغير">' + icon('<path d="M5 12h14"/>') + '</button>' +
        '<button type="button" class="lm-chat-tool" data-lm-chat-close aria-label="إغلاق الشات" title="إغلاق">' + icon('<path d="M18 6 6 18M6 6l12 12"/>') + '</button>' +
      '</div>' +
    '</header>' +
    '<div class="lm-chat-body"></div>';
  var panelBody = panel.querySelector('.lm-chat-body');
  var statusEl = panel.querySelector('.lm-chat-status');
  document.body.appendChild(launcher);
  document.body.appendChild(panel);

  function setStatus(text){ if(statusEl) statusEl.textContent = text; }
  function syncAria(){
    var open = panel.classList.contains('open');
    launcher.setAttribute('aria-expanded', String(open && !panel.classList.contains('minimized')));
    panel.setAttribute('aria-hidden', String(!open));
    panel.setAttribute('aria-modal', String(open && mobileMq.matches));
    document.body.classList.toggle('lm-chat-lock', open && mobileMq.matches && !panel.classList.contains('minimized'));
  }
  function scrollChats(){
    panel.querySelectorAll('.chat-box').forEach(function(box){ box.scrollTop = box.scrollHeight; });
  }
  function updateStatus(){
    if(!host){ setStatus('اسأل وشارك ورد على زملائك'); return; }
    if(host.querySelector('#commMessagesMain, #commMessagesPriv')){
      setStatus(currentCid==='main' ? 'المجتمع العام • رسائل الأعضاء' : 'مجتمع خاص • رسائل الأعضاء');
    }else if(/جارٍ|تحميل|تجهيز/.test(host.textContent)){
      setStatus('جارٍ تجهيز المجتمع…');
    }else{
      setStatus('سجّل دخولك للمشاركة');
    }
  }

  function loadingHost(){
    var h = make('div','lm-chat-host');
    h.id='communityApp';
    h.innerHTML = '<div class="lm-chat-skeleton" role="status" aria-label="جارٍ تجهيز المجتمع">' +
      '<span></span><span></span><span></span><p>جارٍ تجهيز المجتمع…</p></div>';
    return h;
  }

  async function initCreatedHost(){
    if(initializing || !host) return;
    initializing = true; updateStatus();
    try{
      if(typeof window.currentProfile === 'function' && !window.currentProfile()){
        if(typeof window.renderCommunityGate === 'function') window.renderCommunityGate(false);
      }else if(typeof window.initCommunity === 'function'){
        await window.initCommunity();
        currentCid='main';
        if(typeof window.switchCommTab === 'function' && host.querySelector('[data-comm-tab="main"]')){
          window.switchCommTab('main');
        }
      }else{
        host.innerHTML='<div class="block empty">تعذّر تجهيز الشات هنا — افتح صفحة المجتمع.</div>';
      }
    }catch(err){
      if(host) host.innerHTML='<div class="block empty">تعذّر تجهيز الشات دلوقتي — جرّب التحديث أو افتح صفحة المجتمع.</div>';
    }finally{
      initializing=false; updateStatus(); enhanceChat(host); scrollChats();
    }
  }

  function ensureHost(){
    if(host && panelBody.contains(host)) return host;
    var pageHost = route()==='community' ? app.querySelector('#communityApp') : null;
    if(pageHost){
      host = pageHost; hostMode='page';
      originParent = host.parentNode; originNext = host.nextSibling;
      placeholder = make('div','lm-chat-origin',
        '<strong>الشات مفتوح في اللوحة العائمة</strong><span>تقدر تكمل قراءة المجتمع هنا، أو ترجّع الشات لمكانه.</span>' +
        '<button type="button" class="btn btn-ghost btn-small" data-lm-chat-return>إرجاع الشات هنا</button>');
      originParent.insertBefore(placeholder, host);
      panelBody.appendChild(host);
    }else{
      host = loadingHost(); hostMode='created';
      panelBody.appendChild(host);
      initCreatedHost();
    }
    host.classList.add('lm-chat-host');
    updateStatus(); enhanceChat(host);
    return host;
  }

  function returnHost(){
    if(hostMode==='page' && host && originParent && document.contains(originParent)){
      originParent.insertBefore(host, placeholder || originNext);
      host.classList.remove('lm-chat-host');
      if(placeholder) placeholder.remove();
      host=null; hostMode=null; originParent=null; originNext=null; placeholder=null;
      return true;
    }
    if(placeholder && !document.contains(placeholder)) placeholder=null;
    return false;
  }

  function startRefresh(){
    stopRefresh();
    refreshTimer = setInterval(function(){
      if(document.hidden || !panel.classList.contains('open') || panel.classList.contains('minimized')) return;
      if(host && host.querySelector('.chat-box') && typeof window.loadCommunityMessages==='function'){
        try{ window.loadCommunityMessages(currentCid); }catch(e){}
      }
    }, 120000);
  }
  function stopRefresh(){ if(refreshTimer){ clearInterval(refreshTimer); refreshTimer=null; } }

  function openPanel(){
    lastFocus = document.activeElement;
    ensureHost();
    panel.classList.add('open'); panel.classList.remove('minimized');
    launcher.classList.add('is-hidden'); syncAria(); updateStatus(); enhanceChat(host);
    requestAnimationFrame(function(){
      scrollChats();
      var target = panel.querySelector('#commTextMain:not([disabled]), #commTextPriv:not([disabled]), [data-lm-chat-close]');
      if(target && !mobileMq.matches) target.focus({preventScroll:true});
      else {
        var close = panel.querySelector('[data-lm-chat-close]');
        if(close) close.focus({preventScroll:true});
      }
    });
    startRefresh();
  }
  function closePanel(restoreFocus){
    panel.classList.remove('open','minimized');
    launcher.classList.remove('is-hidden');
    returnHost(); syncAria(); stopRefresh();
    if(restoreFocus !== false){
      var target = (lastFocus && document.contains(lastFocus)) ? lastFocus : launcher;
      if(target && target.focus) target.focus({preventScroll:true});
    }
  }
  function minimizePanel(){
    panel.classList.add('minimized'); syncAria(); stopRefresh();
    var head = panel.querySelector('.lm-chat-head');
    if(head){ head.tabIndex=-1; head.focus({preventScroll:true}); }
  }
  function expandPanel(){
    panel.classList.remove('minimized'); syncAria(); startRefresh();
    requestAnimationFrame(scrollChats);
  }

  launcher.addEventListener('click', openPanel);
  panel.addEventListener('click', function(ev){
    if(ev.target.closest('[data-lm-chat-close]')){ closePanel(); return; }
    if(ev.target.closest('[data-lm-chat-min]')){
      if(panel.classList.contains('minimized')) expandPanel(); else minimizePanel();
      return;
    }
    if(ev.target.closest('[data-lm-chat-full]')){
      var wasPageHost = hostMode==='page';
      closePanel(false);
      if(!wasPageHost && host){ host.remove(); host=null; hostMode=null; }
      if(route()!=='community') location.hash='#community';
      else {
        var title=app.querySelector('.comm-title'); if(title) title.scrollIntoView({behavior:reduced?'auto':'smooth'});
      }
      return;
    }
    if(ev.target.closest('[data-lm-chat-refresh]')){
      if(host && host.querySelector('.chat-box') && typeof window.loadCommunityMessages==='function'){
        setStatus('جارٍ تحديث الرسائل…');
        Promise.resolve(window.loadCommunityMessages(currentCid,{full:true})).finally(function(){ updateStatus(); scrollChats(); });
      }else if(hostMode==='created' && host){
        host.remove(); host=null; hostMode=null; ensureHost();
      }
      return;
    }
    if(panel.classList.contains('minimized') && ev.target.closest('.lm-chat-head') && !ev.target.closest('button')){
      expandPanel();
    }
  });
  document.addEventListener('click', function(ev){
    if(ev.target.closest('[data-lm-chat-return]')){ closePanel(false); return; }
    var commLink = ev.target.closest('a[href="#community"]');
    if(commLink && host && panelBody.contains(host) && route()!=='community'){
      ev.preventDefault(); openPanel(); return;
    }
    var tab = ev.target.closest('[data-comm-tab]');
    if(tab && tab.dataset.commTab==='main') currentCid='main';
    var open = ev.target.closest('[data-comm-open]');
    if(open) currentCid=open.dataset.commOpen;
    if(ev.target.closest('[data-comm-back]')) currentCid='main';
    if(ev.target.closest('[data-open-auth]') && panel.classList.contains('open') && mobileMq.matches){
      panel.classList.add('minimized'); syncAria();
    }
  }, true);
  document.addEventListener('keydown', function(ev){
    if(ev.key==='Escape' && panel.classList.contains('open')){
      if(document.getElementById('authModal')?.classList.contains('open')) return;
      closePanel(); return;
    }
    if(ev.key==='Tab' && panel.classList.contains('open') && mobileMq.matches && !panel.classList.contains('minimized')){
      var focusables = Array.from(panel.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),textarea:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])'))
        .filter(function(e){ return e.offsetParent !== null; });
      if(!focusables.length) return;
      var first=focusables[0], last=focusables[focusables.length-1];
      if(ev.shiftKey && document.activeElement===first){ ev.preventDefault(); last.focus(); }
      else if(!ev.shiftKey && document.activeElement===last){ ev.preventDefault(); first.focus(); }
    }
    var ta = ev.target;
    if(ta && (ta.id==='commTextMain' || ta.id==='commTextPriv') && ev.key==='Enter' && !ev.shiftKey && !ev.isComposing){
      ev.preventDefault();
      if(ta.form) ta.form.requestSubmit();
    }
  });
  document.addEventListener('input', function(ev){
    var ta=ev.target;
    if(!ta || (ta.id!=='commTextMain' && ta.id!=='commTextPriv')) return;
    ta.style.height='auto';
    ta.style.height=Math.max(44,Math.min(ta.scrollHeight,118))+'px';
    var count=document.getElementById(ta.id==='commTextMain'?'commCountMain':'commCountPriv');
    if(count) count.classList.toggle('lm-count-warn', ta.value.length>=900);
  });
  window.addEventListener('hashchange', function(){
    setTimeout(function(){
      if(route()==='community'){
        var pageHost=app.querySelector('#communityApp');
        if(host && panelBody.contains(host) && pageHost && pageHost!==host){
          host.remove(); host=null; hostMode=null;
          panel.classList.remove('open','minimized'); launcher.classList.remove('is-hidden');
          if(placeholder) placeholder.remove(); placeholder=null; originParent=null; originNext=null;
          syncAria(); stopRefresh();
        }
      }
      updateStatus();
    }, 0);
  });
  document.addEventListener('visibilitychange', function(){
    if(!document.hidden && panel.classList.contains('open') && host && host.querySelector('.chat-box') && typeof window.loadCommunityMessages==='function'){
      try{ window.loadCommunityMessages(currentCid); }catch(e){}
    }
  });
  if(mobileMq.addEventListener) mobileMq.addEventListener('change', syncAria);

  function dateLabel(text){
    var clean=String(text||'').trim();
    var parts=clean.split(/،|,/);
    return parts.length>1 ? parts.slice(0,-1).join('،').trim() : clean;
  }
  function enhanceChat(scope){
    if(!scope) return;
    scope.querySelectorAll('.chat-box').forEach(function(box){
      var msgs=Array.from(box.querySelectorAll(':scope > .chat-msg'));
      var signature=msgs.length+'|'+(msgs[0]?.dataset.mid||'')+'|'+(msgs[msgs.length-1]?.dataset.mid||'');
      if(box.dataset.lmSignature!==signature){
        box.dataset.lmSignature=signature;
        box.querySelectorAll(':scope > .lm-chat-day').forEach(function(n){n.remove();});
        var lastDay='';
        msgs.forEach(function(msg){
          var time=msg.querySelector('.chat-time');
          var day=time ? dateLabel(time.textContent) : '';
          if(day && day!==lastDay){
            var sep=make('div','lm-chat-day','<span></span>');
            sep.querySelector('span').textContent=day;
            box.insertBefore(sep,msg);
            lastDay=day;
          }
          var name=(msg.querySelector('.chat-name')?.textContent||'').replace(/\s*\(أنت\)\s*$/,'').trim();
          var avatar=msg.querySelector('.avatar-sm');
          if(avatar && name && !avatar.dataset.lmHue){
            var hash=0; for(var i=0;i<name.length;i++) hash=((hash<<5)-hash+name.charCodeAt(i))|0;
            avatar.dataset.lmHue='1';
            avatar.style.background='linear-gradient(145deg,hsl('+(Math.abs(hash)%360)+' 62% 42%),hsl('+((Math.abs(hash)+42)%360)+' 68% 34%))';
          }
        });
        if(panel.classList.contains('open')) requestAnimationFrame(function(){ box.scrollTop=box.scrollHeight; });
      }
      box.classList.toggle('lm-chat-loading', /جارٍ تحميل|جارٍ تجهيز/.test(box.textContent));
    });
    scope.querySelectorAll('.comm-form textarea').forEach(function(ta){
      if(!ta.dataset.lmHint){
        ta.dataset.lmHint='1';
        var hint=make('span','lm-composer-hint','Enter للإرسال • Shift + Enter لسطر جديد');
        ta.insertAdjacentElement('afterend',hint);
      }
      /* WhatsApp-style compact composer, without touching send/Firebase logic. */
      ta.rows=1;
      ta.placeholder='اكتب رسالة…';
      ta.title='Enter للإرسال • Shift + Enter لسطر جديد';
      if(!ta.value && ta.style.height!=='44px') ta.style.height='44px';
      var form=ta.form;
      if(form && !form.dataset.lmWhatsappComposer){
        form.dataset.lmWhatsappComposer='1';
        form.classList.add('lm-whatsapp-composer');
        var send=form.querySelector('.btn-send-comm');
        if(send){
          var sendLabel=(send.textContent||'إرسال الرسالة').trim();
          send.setAttribute('aria-label',sendLabel);
          send.title=sendLabel;
          send.innerHTML=icon('<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4Z"/>');
        }
        var refresh=form.querySelector('.btn-refresh-comm');
        if(refresh){
          var refreshLabel=(refresh.textContent||'تحديث الرسائل').replace(/[⟳↻]/g,'').trim()||'تحديث الرسائل';
          refresh.setAttribute('aria-label',refreshLabel);
          refresh.title=refreshLabel;
          refresh.innerHTML=icon('<path d="M21 12a9 9 0 1 1-2.6-6.3"/><path d="M21 3v6h-6"/>');
        }
      }
    });
    updateStatus();
  }

  function enhanceCommunityPage(){
    if(route()!=='community') return;
    var head=app.querySelector('.comm-header');
    if(head && !head.querySelector('.lm-community-actions')){
      var actions=make('div','lm-community-actions',
        '<button type="button" class="btn btn-small" data-lm-open-floating>فتح الشات العائم</button>' +
        '<span>الشات يفضل معاك في الجنب وانت بتتصفح الموقع</span>');
      head.appendChild(actions);
      actions.querySelector('button').addEventListener('click',openPanel);
    }
    enhanceChat(app);
  }
  enhanceCommunityPage();
  var pending=false;
  new MutationObserver(function(){
    if(pending) return; pending=true;
    requestAnimationFrame(function(){
      pending=false; enhanceCommunityPage();
      if(host) enhanceChat(host);
    });
  }).observe(app,{childList:true,subtree:true});
  new MutationObserver(function(){ if(host) enhanceChat(host); })
    .observe(panelBody,{childList:true,subtree:true});
  syncAria();
})();

/* v7: keep the active department chip visible inside the scrollable filter row.
   Whole-card click is pure CSS (stretched link); the favourite star sits above it. */
(function(){
  'use strict';
  document.addEventListener('click', function(ev){
    var btn = ev.target.closest && ev.target.closest('#deptBtns button, #vBtns button');
    if(btn) btn.scrollIntoView({behavior:'smooth', block:'nearest', inline:'center'});
  });
})();
