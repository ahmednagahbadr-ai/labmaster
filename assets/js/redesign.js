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
