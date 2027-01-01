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
