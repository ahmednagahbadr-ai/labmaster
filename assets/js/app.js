/* ================= LabMaster SPA ================= */

// data.js/tests define consts in global scope (classic scripts) — fallback names:
const TESTS_ALL = (typeof TESTS_A!=='undefined'? TESTS_A:[]).concat(
  typeof TESTS_B!=='undefined'? TESTS_B:[],
  typeof TESTS_C!=='undefined'? TESTS_C:[],
  typeof TESTS_D!=='undefined'? TESTS_D:[],
  typeof TESTS_E!=='undefined'? TESTS_E:[],
  typeof TESTS_F!=='undefined'? TESTS_F:[]);
const DEPT = Object.fromEntries((typeof DEPARTMENTS!=='undefined'?DEPARTMENTS:[]).map(d=>[d.key,d]));
const $app = document.getElementById('app');
const esc = s => String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---------- video facade -> in-site embed ---------- */
/* فيديوهات مستضافة داخل الموقع نفسه (بدون يوتيوب) — مرخصة من Wikimedia Commons */
const SELF_HOSTED={
 'LC9LABPts7M':{src:'assets/videos/venipuncture-hmsb.webm', poster:'assets/images/phlebotomy.webp', credit:'المصدر والترخيص: Wikimedia Commons — HMSB Venipuncture Skill Demonstration (Public Domain)', creditUrl:'https://commons.wikimedia.org/wiki/File:HMSB_Venipuncture_-_Skill_Demonstration.webm'},
 'OYPB0iiJI1M':{src:'assets/videos/venipuncture-bd.webm', poster:'assets/images/order-draw-hands.webp', credit:'المصدر والترخيص: Wikimedia Commons — BD Vacutainer venipuncture (CC BY-SA 4.0)', creditUrl:'https://commons.wikimedia.org/wiki/File:Video_of_venipuncture_(blood_draw_or_collection)_using_the_BD_Vacutainer_product..webm'}
};
function videoCard(v, title, sub){
  const vid = typeof v==='string'? v : v.id;
  const t = title || (typeof v==='object'? v.title:'');
  return `<div class="video-facade" data-vid="${vid}" data-title="${esc(t)}" role="button" tabindex="0" title="شغّل الفيديو داخل الموقع">
    <img loading="lazy" src="https://i.ytimg.com/vi/${vid}/hqdefault.jpg" alt="${esc(t)}" onerror="this.parentElement.style.background='#0b2a4a';this.remove()">
    <div class="play"><span>▶</span></div>
    <div class="vtitle">${esc(t)}${(sub||SELF_HOSTED[vid])?`<div style="font-weight:400;font-size:12.5px;opacity:.9">${esc(sub||'')}${SELF_HOSTED[vid]?' 🎬 داخل الموقع — بدون يوتيوب':''}</div>`:''}</div>
  </div>`;
}
let _modalOpener=null;
function openVideoModal(vid,title,opener){
  _modalOpener=opener||document.activeElement;
  const m=document.getElementById('videoModal');
  if(!m) return;
  const local=SELF_HOSTED[vid];
  const wrapEl=document.getElementById('videoModalWrap');
  if(local){
    wrapEl.innerHTML=`<video controls autoplay playsinline preload="${vid==='LC9LABPts7M'?'none':'metadata'}" poster="${local.poster}" style="width:100%;height:100%;display:block;background:#000"><source src="${local.src}" type="video/webm">متصفحك لا يدعم تشغيل الفيديو المدمج — جرّب متصفحًا أحدث.</video>`;
  }else{
    wrapEl.innerHTML=`<iframe src="https://www.youtube.com/embed/${vid}?autoplay=1&rel=0&modestbranding=1&playsinline=1" title="${esc(title||'Video')}" allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
  }
  document.getElementById('videoModalTitle').textContent=(title||'')+(local?' — تشغيل داخل الموقع':'');
  const fb=document.getElementById('videoModalFallback');
  if(fb){
    if(local){ fb.href=local.creditUrl; fb.textContent=local.credit+' ↗'; }
    else{ fb.href=`https://www.youtube.com/watch?v=${vid}`; fb.textContent='لو لم يعمل المشغل المدمج لأي سبب، افتح على يوتيوب ↗'; }
  }
  m.classList.add('open');
  m.setAttribute('aria-hidden','false');
  document.body.style.overflow='hidden';
  document.querySelector('.video-close')?.focus();
}
function closeVideoModal(){
  const m=document.getElementById('videoModal');
  if(!m) return;
  m.classList.remove('open');
  m.setAttribute('aria-hidden','true');
  document.getElementById('videoModalWrap').innerHTML='';
  document.body.style.overflow='';
  if(_modalOpener&&typeof _modalOpener.focus==='function') _modalOpener.focus();
  _modalOpener=null;
}
function bindVideos(scope=document){
  scope.querySelectorAll('.video-facade').forEach(el=>{
    const play=()=>openVideoModal(el.dataset.vid, el.dataset.title, el);
    el.addEventListener('click',play);
    el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();play();}});
  });
}
function testVideoSection(t){
  if(!t.video) return `<div class="block no-print"><h2>🎬 فيديو الشرح</h2><p>فيديو هذا التحليل قيد الربط ضمن مكتبة المرحلة الأولى — تصفح <a href="#videos">مكتبة الفيديوهات</a> حسب القسم، أو شاهد فيديو القسم الكامل في صفحة <a href="#phlebotomy">السحب والأنابيب</a>.</p></div>`;
  const v=(typeof VIDEOS!=='undefined'?VIDEOS:[]).find(x=>x.id===t.video);
  return `<div class="block no-print"><h2>🎬 فيديو عملي — شاهد داخل الموقع</h2><p style="color:var(--muted)">اضغط للتشغيل هنا مباشرة بدون فتح يوتيوب:</p>${videoCard(t.video, v? v.title : t.en+' — شرح عملي', v? v.channel:'')}</div>`;
}
const deptName=k=>(DEPT[k]?DEPT[k].ar:k);
const imgOrFallback=(src,alt,cls='')=>`<img class="${cls}" loading="lazy" src="${src}" alt="${esc(alt)}" onerror="this.style.display='none'">`;

/* ================= Live search: match as you type (C -> CBC…, CB -> CBC/CBP…) ================= */
function normSearch(s){
  return String(s??'').toLowerCase()
    .replace(/[ً-ٰٟ]/g,'')
    .replace(/[إأآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ي')
    .trim();
}
function testHay(t){return normSearch([t.ar,t.en,t.abbr,t.id,deptName(t.dept),t.tube,t.sample].join(' '));}
function searchTests(query,limit=9999){
  const q=normSearch(query);
  if(!q) return TESTS_ALL.slice(0,limit);
  const scored=[];
  for(const t of TESTS_ALL){
    if(!testHay(t).includes(q)) continue;
    const ab=normSearch(t.abbr), en=normSearch(t.en), ar=normSearch(t.ar);
    let score=9;
    if(ab.startsWith(q)) score=0;
    else if(ab.includes(q)) score=1;
    else if(en.startsWith(q)) score=2;
    else if(en.includes(q)) score=3;
    else if(ar.startsWith(q)) score=4;
    else if(ar.includes(q)) score=5;
    else if(normSearch(t.id).includes(q)) score=6;
    scored.push({t,score});
  }
  scored.sort((a,b)=>a.score-b.score);
  return scored.slice(0,limit).map(x=>x.t);
}
function highlightText(text,query){
  const str=String(text??''); const q=normSearch(query);
  if(!q) return esc(str);
  const idx=normSearch(str).indexOf(q);
  if(idx<0) return esc(str);
  const end=idx+q.length;
  return esc(str.slice(0,idx))+'<mark>'+esc(str.slice(idx,end))+'</mark>'+esc(str.slice(end));
}
function attachAutocomplete(inputId,boxId){
  const input=document.getElementById(inputId), box=document.getElementById(boxId);
  if(!input||!box) return;
  const render=()=>{
    const q=input.value.trim();
    if(!q){box.innerHTML='';box.classList.remove('show');return;}
    const res=searchTests(q,9);
    const total=searchTests(q).length;
    box.innerHTML=res.length
      ? res.map(t=>`<button type="button" class="suggest-item" data-test-id="${t.id}"><span class="suggest-ic">${t.icon||'🧪'}</span><span class="suggest-main"><strong>${highlightText(t.abbr,q)} · ${highlightText(t.ar,q)}</strong><small dir="auto">${highlightText(t.en,q)} — ${esc(deptName(t.dept))}</small></span><span class="suggest-arrow">←</span></button>`).join('')
        +`<button type="button" class="suggest-item suggest-all" data-all="1">عرض كل النتائج (${total}) لبحث «${esc(q)}» ←</button>`
      : `<div class="suggest-empty">لا توجد تحاليل مطابقة لـ «${esc(q)}» بعد — جرّب حروفًا أقل (C بدل CB)</div>`;
    box.classList.add('show');
    box.querySelectorAll('[data-test-id]').forEach(b=>b.addEventListener('mousedown',e=>{e.preventDefault();box.classList.remove('show');location.hash='#test/'+b.dataset.testId;}));
    const all=box.querySelector('[data-all]');
    if(all) all.addEventListener('mousedown',e=>{e.preventDefault();box.classList.remove('show');location.hash='#tests?q='+encodeURIComponent(q);});
  };
  input.addEventListener('input',render);
  input.addEventListener('focus',render);
  input.addEventListener('blur',()=>setTimeout(()=>box.classList.remove('show'),180));
  input.addEventListener('keydown',e=>{if(e.key==='Escape')box.classList.remove('show');});
}

/* ================= HOME ================= */
function renderHome(){
  const featured = TESTS_ALL.filter(t=>['cbc','lft','kft','lipid','beta-hcg','urine-culture'].includes(t.id));
  document.title='LabMaster | التحاليل الطبية من السحب للنتيجة';
  $app.innerHTML=`
  <section class="hero"><div class="container hero-grid">
    <div>
      <span class="kicker" style="background:#e63946;color:#fff">${TESTS_ALL.length} تحليلًا · ${DEPARTMENTS.length} أقسام · محلل نتائج ذكي</span>
      <h1>التحاليل الطبية… <span class="hl">من أول سحبة</span> لحد ما تفهم النتيجة</h1>
      <p>شرح عملي بالعربي مع المصطلح الإنجليزي: السحب والأنابيب، شغل المعمل خطوة بخطوة، شروط كل تحليل، قراءة النتيجة والـPattern، نوتس ذهبية وفيديو داخل الموقع لكل تحليل.</p>
      <div class="search-wrap hero-search-wrap">
        <form class="hero-search" id="heroSearch"><input id="heroQ" aria-label="بحث شامل في التحاليل" placeholder="ابحث وانت بتكتب… جرّب C ثم CB ثم CBC" autocomplete="off" spellcheck="false" autocorrect="off" autocapitalize="off" data-gramm="false"><button type="submit">ابحث</button></form>
        <div class="search-suggest" id="heroSuggest"></div>
      </div>
      <div class="hero-tags">${[['CBC','cbc'],['وظائف الكبد','lft'],['سكر صائم','fbs'],['β-hCG','beta-hcg'],['مزرعة بول','urine-culture'],['PSA','psa']].map(([x,id])=>`<a href="#test/${id}" title="افتح شرح ${x} مباشرة">${x} ←</a>`).join('')}</div>
      <p class="hero-inline-stats">${TESTS_ALL.length} تحليلًا كاملًا &nbsp;·&nbsp; ${DEPARTMENTS.length} أقسام معمل &nbsp;·&nbsp; ${CONDITIONS.length} شرط تحليل &nbsp;·&nbsp; ${(typeof VIDEOS!=='undefined'?VIDEOS.length:0)} فيديو مضمّن</p>
    </div>
    <figure class="hero-img" style="margin:0">${imgOrFallback('assets/images/hero-lab.webp','إيدين بجوانت تحمل رف أنابيب دم ملونة على جهاز التحليل الآلي')}<figcaption style="background:rgba(11,42,74,.82);color:#cfe8ec;font-size:12px;padding:7px 14px;text-align:center">تحميل أنابيب عينات الدم على جهاز التحليل الآلي — صورة حقيقية Wikimedia Commons</figcaption></figure>
  </div></section>

  <section class="section"><div class="container">
    <div class="section-head"><h2>من الصفر لحد الشغل: 5 مستويات</h2><p>الموقع مبني كما يحدث داخل المعمل بالترتيب، لا كمعلومات متفرقة.</p></div>
    <div class="road">
      ${[['الأساسيات والسلامة','Biosafety وPPE واستقبال العيان والسرية','#phlebotomy'],
         ['السحب والأنابيب','Order of Draw وأنواع الأنابيب ورفض العينات','#phlebotomy'],
         ['دورة العينة في المعمل','استلام ← فصل ← معايرة/QC ← تحليل ← نتيجة','#phlebotomy'],
         ['الأقسام والتحاليل','كيمياء، هيماتولوجي، ميكرو، هرمونات…','#tests'],
         ['قراءة النتيجة','Pattern وقيم حرجة وحالات عملية','#results']]
        .map((s,i)=>`<div class="road-step"><div class="num">${i+1}</div><h3>${s[0]}</h3><p>${s[1]}</p><p style="margin-top:8px"><a href="${s[2]}">ابدأ ←</a></p></div>`).join('')}
    </div>
  </div></section>

  <section class="section" style="background:#fff;padding-top:44px"><div class="container">
    <div class="section-head"><h2>أقسام المعمل الرئيسية</h2></div>
    <div class="grid grid-4">
      ${(typeof DEPARTMENTS!=='undefined'?DEPARTMENTS:[]).map(d=>{const n=TESTS_ALL.filter(t=>t.dept===d.key).length;return `
      <div class="card"><div class="dept-icon">${d.icon}</div><h3>${d.ar}</h3><p style="font-size:13px;color:var(--teal);font-weight:700">${d.en}</p><p>${d.desc}</p>
      <p style="margin-top:10px"><a href="#tests" data-dept-link="${d.key}">عرض ${n} تحاليل ←</a></p></div>`}).join('')}
    
    </div>
  </div></section>

  <section class="section"><div class="container">
    <div class="section-head"><h2>تحاليل لازم تتقنها</h2></div>
    <div class="grid grid-3">${featured.map(testCard).join('')}</div>
  </div></section>

  <section class="section" style="background:#fff"><div class="container two-col">
    <div class="card">
      <h3>🩸 ترتيب سحب الأنابيب — Order of Draw</h3>
      <p>الخطأ الأشهر للمبتدئ: سحب بنفسجي قبل سيترات يلوث التجلط بـEDTA. اتعلم الترتيب مرة واحدة:</p>
      <div class="img-frame" style="margin-top:14px"><img loading="lazy" src="assets/images/order-draw-hands.webp" alt="سحب الدم بأنابيب ملونة الأغطية بإيدين بجوانت" style="width:100%;height:185px;object-fit:cover;object-position:center 35%" onerror="this.style.display='none'"><p class="caption">أنابيب السحب الحقيقية — لون الغطاء يدل على المادة المضافة</p></div>
      <div class="order-steps" style="grid-template-columns:repeat(3,1fr);margin-top:10px">${ORDER_OF_DRAW.map(t=>`<div class="order-step" style="--cap:${t.hex};--cap-t:${['#9b6dd6','#27ae60','#c0392b','#333333'].includes(t.hex)?'#fff':'#0b2a4a'}"><span class="order-num">${t.n}</span><span><strong dir="ltr">${t.name}</strong><small>${t.ar}</small></span></div>`).join('')}</div>
      <p style="margin-top:10px"><a class="btn" href="#phlebotomy">دليل السحب الكامل</a></p>
    </div>
    <div class="card">
      <h3>📋 شروط التحاليل اللي بتسأل عنها كل يوم</h3>
      <p>صيام الدهون؟ 24 ساعة بول؟ امتناع السائل المنوي؟ كل الشروط من ملف Alfa 2026 في صفحة واحدة قابلة للبحث.</p>
      <ul style="margin:12px 0;padding-inline-start:20px;color:var(--muted)">
        <li>دهون الدم: صيام 10–12 ساعة</li><li>منحنى السكر: أكل عادي 3 أيام قبل الاختبار (لا تحميل كربوهيدرات) — جرعة 75 جم</li><li>مزرعة بول: منتصف البول ولا مضاد 48 ساعة</li><li>PSA: امتناع 3 أيام عن فحص/منظار بروستاتا</li>
      </ul>
      <a class="btn btn-ghost" href="#conditions">كل الشروط</a>
    </div>
  </div></section>

  <section class="section"><div class="container">
    <div class="section-head"><h2>فيديوهات عملية داخل الموقع</h2><p>اضغط تشغيل ويبدأ الفيديو هنا — لا حاجة لفتح يوتيوب.</p></div>
    <div class="grid grid-3">${(typeof VIDEOS!=='undefined'?VIDEOS.slice(0,3):[]).map(v=>videoCard(v)).join('')}</div>
    <p style="text-align:center;margin-top:20px"><a class="btn" href="#videos">مكتبة الفيديوهات الكاملة</a></p>
  </div></section>`;
  document.getElementById('heroSearch').addEventListener('submit',e=>{e.preventDefault();location.hash='#tests?q='+encodeURIComponent(document.getElementById('heroQ').value.trim());});
  document.querySelectorAll('[data-tag]').forEach(b=>b.addEventListener('click',()=>location.hash='#tests?q='+encodeURIComponent(b.dataset.tag)));
  document.querySelectorAll('[data-dept-link]').forEach(a=>a.addEventListener('click',()=>sessionStorage.setItem('labmaster_dept',a.dataset.deptLink)));
  attachAutocomplete('heroQ','heroSuggest');
  bindVideos();
}

/* ================= TEST CARD ================= */
function testCard(t){
  return `<article class="card test-card">
    <button type="button" class="fav-star ${isBookmarked(t.id)?'on':''}" data-fav="${t.id}" aria-label="أضف للمفضلة" title="المفضلة الخاصة بي">${isBookmarked(t.id)?'⭐':'☆'}</button>
    <div class="abbr">${esc(t.abbr)}</div>
    <h3 style="margin:2px 0">${esc(t.ar)}</h3>
    <p class="en" style="direction:ltr;text-align:right">${esc(t.en)}</p>
    <p style="margin:8px 0"><span class="chip chip-dept">${deptName(t.dept)}</span><span class="chip chip-tube"><span class="tube-dot" style="background:${t.tubeHex||'#999'}"></span>${esc(t.tube)}</span></p>
    <p style="font-size:13.5px">${esc((t.why&&t.why[0])||'')}</p>
    <p style="margin-top:10px"><a href="#test/${t.id}">الشرح الكامل: سحب ← نتيجة ← تفسير ←</a></p>
  </article>`;
}

/* ================= TESTS LIST ================= */
function parseQuery(){const h=location.hash;const i=h.indexOf('?');return i>=0?new URLSearchParams(h.slice(i+1)):new URLSearchParams();}
function renderTests(){
  const q0=parseQuery().get('q')||'';
  const dept0=sessionStorage.getItem('labmaster_dept')||'all'; sessionStorage.removeItem('labmaster_dept');
  document.title='كل التحاليل A-Z | LabMaster';
  $app.innerHTML=`<section class="section"><div class="container">
    <div class="section-head"><h2>كل التحاليل من السحب للنتيجة</h2><p>ابحث بالعربي أو الإنجليزي أو الاختصار (CBC، LFT، β-hCG…). كل تحليل: العينة والأنبوبة، السحب، طريقة المعمل، القيم الطبيعية، تفسير العالي والواطي والـPattern، نوتس، حالة وسؤال وفيديو.</p></div>
    <div class="toolbar">
      <div class="search-wrap" style="flex:1;min-width:230px"><input type="search" id="tq" aria-label="بحث في التحاليل" style="width:100%" placeholder="🔍 ابحث وانت بتكتب… C ← CB ← CBC" value="${esc(q0)}" autocomplete="off" spellcheck="false" autocorrect="off" autocapitalize="off" data-gramm="false"><div class="search-suggest" id="testsSuggest"></div></div>
      <div class="filter-btns" id="deptBtns">
        <button data-dept="all" class="${dept0==='all'?'on':''}">الكل</button>
        ${(typeof DEPARTMENTS!=='undefined'?DEPARTMENTS:[]).map(d=>`<button data-dept="${d.key}" class="${dept0===d.key?'on':''}">${d.ar}</button>`).join('')}
      </div>
      <span class="count-note" id="tcount"></span>
    </div>
    <div class="grid grid-3" id="tgrid"></div>
  </div></section>`;
  let dept=dept0;
  const draw=()=>{
    const q=document.getElementById('tq').value.trim();
    const list=searchTests(q).filter(t=>(dept==='all'||t.dept===dept));
    document.getElementById('tcount').textContent=list.length+' تحليل';
    document.getElementById('tgrid').innerHTML=list.length? list.map(testCard).join('') : `<div class="empty">لا نتائج مطابقة — جرّب كلمة أخرى أو اختر «الكل».</div>`;
  };
  document.getElementById('tq').addEventListener('input',draw);
  attachAutocomplete('tq','testsSuggest');
  document.querySelectorAll('#deptBtns button').forEach(b=>b.addEventListener('click',()=>{dept=b.dataset.dept;document.querySelectorAll('#deptBtns button').forEach(x=>x.classList.toggle('on',x===b));draw();}));
  draw();
}

/* ================= خطوات التحليل من الشروط لحد النتيجة ================= */
function buildTestSteps(t){
  const DI = (typeof DEVICE_INFO!=='undefined'?DEVICE_INFO:{});
  const DBD = (typeof DEVICE_BY_DEPT!=='undefined'?DEVICE_BY_DEPT:{});
  const DP = (typeof DEPT_PREP!=='undefined'?DEPT_PREP:{});
  const dev = DI[t.id] || DBD[t.dept] || DBD.chemistry;
  const prepTxt = DP[t.dept] || 'تُنقل العينة مسماة في الوقت والحرارة الصحيحة وتُرفض عند التكسير أو نقص الحجم.';
  const sterile = ['microbiology','urine'].includes(t.dept);
  const devWhy = String(dev.w||'').split(/[.!؟]/)[0];
  return [
    ['الشروط', `${t.prep} — وسجّل الوقت والأدوية على الطلب.`],
    ['الجمع', `${t.sample} · ${t.tube} · ${t.volume}${sterile?' — تعقيم ومنتصف التبول.':' — التزم بترتيب السحب واملأ الأنبوبة للعلامة.'}`],
    ['النقل والحفظ', prepTxt],
    ['الطريقة', String(t.method||'').slice(0,170)],
    ['الجهاز', `${dev.d} — ${devWhy}.`],
    ['ضبط الجودة', 'معايرة + كنترول طبيعي/مرضي قبل التشغيل؛ أي انحراف يوقف النتائج.'],
    ['التشغيل والقراءة', 'شغّل العينة واقرأ النتيجة مع تنبيهات الجهاز؛ أي علم يستدعي مراجعة يدوية.'],
    ['التقرير', 'قارن بقيم المريض السابقة، بلّغ الحرجة فورًا، ثم اعتمد التقرير.']
  ];
}

/* ================= أطلس الميكروسكوب: الوصف + الصورة الحقيقية + الاسم ================= */
function microAtlasBlock(t){
  const items=(typeof MICRO_ATLAS!=='undefined'?MICRO_ATLAS:[]).filter(m=>m.test===t.id);
  if(!items.length) return '';
  return `<div class="block"><h2>🔬 تحت المجهر — الوصف والصورة الحقيقية والاسم العلمي</h2>
    <p style="color:var(--muted)">ما تراه بعينك على شريحة الميكروسكوب في هذا التحليل: شكله وحجمه ولونه وترتيبه، صورته الحقيقية إن توفرت، واسمه العلمي الدقيق ومعناه الإكلينيكي:</p>
    <div class="grid grid-2">${items.map(m=>`<div class="card micro-card" style="padding:0;overflow:hidden">
      ${m.img?`<img loading="lazy" src="${m.img}" alt="${esc(m.ar)} تحت الميكروسكوب" style="width:100%;height:215px;object-fit:cover" onerror="this.remove()">`:''}
      <div style="padding:16px 18px">
        <h3 style="margin:0 0 2px">${esc(m.ar)}</h3>
        <p dir="ltr" style="text-align:right;color:var(--teal);font-weight:700;font-size:13px;margin:0 0 8px">${esc(m.en)}</p>
        <p><strong>شكله تحت الميكروسكوب:</strong> ${numWrap(m.look)}</p>
        <p><strong>اسمه ومعناه:</strong> ${numWrap(m.meaning)}</p>
        <p style="font-size:11.5px;color:var(--muted);margin-bottom:0">${m.img?('الصورة الحقيقية: '+esc(m.credit||'Wikimedia Commons')):'وصف مرجعي دقيق للتعرف المجهري — تُستكمل صورته الحقيقية تباعًا.'}</p>
      </div></div>`).join('')}</div></div>`;
}

/* عزل الأرقام والمقارنات داخل النص العربي حتى لا تنعكس بالاتجاه */
function numWrap(s){
  return esc(s).replace(/([≥≤]\s*\d[\d.,]*(\s*–\s*\d[\d.,]*)?|\d[\d.,]*\s*–\s*\d[\d.,]*)/g,'<span class="num">$&</span>');
}

/* ================= كتابة التقرير لكل تحليل ================= */
function buildReport(t){
  const RI = (typeof REPORT_INFO!=='undefined' ? REPORT_INFO[t.id] : null)
          || (typeof REPORT_TEMPLATES!=='undefined' ? REPORT_TEMPLATES[t.id] : null);
  const interp=s=>String(s).replaceAll('{abbr}',t.abbr).replaceAll('{ar}',t.ar).replaceAll('{sample}',t.sample);
  let lines;
  if(RI&&RI.example&&RI.example.length){
    lines=RI.example.map(r=>({name:r[0],val:r[1],unit:r[2],ref:r[3],flag:r[4]}));
  }else{
    lines=t.ref.slice(0,6).map(r=>({name:r[0],val:'________',unit:r[2],ref:r[1],flag:'H / L / —'}));
  }
  const C=(RI&&RI.comments)||{};
  const comments=[];
  if(C.high) comments.push({label:'تعليق ارتفاع',text:interp(C.high)});
  else if(!RI&&t.high&&t.high.length) comments.push({label:'تعليق ارتفاع',text:`${t.abbr} خارج المجال الأعلى — يُرجى الربط بالحالة السريرية وباقي نتائج البروفايل، والتعليق التفسيري النهائي للطبيب المعالج.`});
  if(C.low) comments.push({label:'تعليق انخفاض',text:interp(C.low)});
  else if(!RI&&t.low&&t.low.length) comments.push({label:'تعليق انخفاض',text:`${t.abbr} دون المجال المرجعي — يُرجى الربط بالحالة السريرية وباقي نتائج البروفايل، والتعليق التفسيري النهائي للطبيب المعالج.`});
  comments.push({label:'تبليغ قيمة حرجة',text:interp(C.critical||`قيمة حرجة (${t.abbr}): تم إبلاغ الطبيب المعالج هاتفيًا في الساعة ____ واستلمها د. ____ (سجّل الاسم والوقت في سجل التبليغ).`)});
  if(C.note) comments.push({label:'ملحوظة تقرير',text:interp(C.note)});
  if(C.reject) comments.push({label:'رفض عينة / إعادة سحب',text:interp(C.reject)});
  else if(t.pitfalls&&t.pitfalls.length) comments.push({label:'رفض عينة / إعادة سحب',text:`العينة مرفوضة: ${t.pitfalls[0]} — تم إبلاغ الحجز/الطبيب وأُعيد السحب.`});
  comments.push({label:'سطر الطريقة والعينة',text:`العينة: ${t.sample} — الطريقة: ${String(t.method||'').slice(0,140)}`});
  return {lines,comments};
}
function reportBlock(t){
  const rep=buildReport(t);
  const rows=rep.lines.map(r=>`<tr><td><strong>${esc(r.name)}</strong></td><td dir="ltr" style="text-align:right"><strong>${esc(r.val)}</strong> ${esc(r.unit)}</td><td dir="ltr" style="text-align:right">${esc(r.ref)}</td><td>${esc(r.flag)}</td></tr>`).join('');
  const hasExample=(typeof REPORT_INFO!=='undefined'&&REPORT_INFO[t.id]&&REPORT_INFO[t.id].example);
  return `<div class="block"><h2>📝 ازاي تكتبها في التقرير — Report Writing</h2>
    <p style="color:var(--muted)">نموذج سطور التقرير كما تُكتب على السيستم/ورقة النتيجة${hasExample?' — بقيم مثال توضيحية لشكل الكتابة فقط':''}. انسخ الصيغ الجاهزة وعدّل القيم والأوقات والأسماء قبل الاعتماد:</p>
    <div style="overflow-x:auto"><table class="tbl"><thead><tr><th>التحليل</th><th>النتيجة</th><th>المجال المرجعي (كما يُطبع)</th><th>العلم Flag</th></tr></thead><tbody>${rows}</tbody></table></div>
    <h3 style="color:var(--navy);margin:16px 0 8px">صيغ تعليقات جاهزة (Comments)</h3>
    ${rep.comments.map((c,i)=>`<div class="case-box" style="display:flex;gap:10px;align-items:flex-start"><div style="flex:1"><strong>${esc(c.label)}:</strong> <span dir="auto">${esc(c.text)}</span></div><button type="button" class="btn btn-ghost copy-btn no-print" data-copy="${esc(c.text)}" style="padding:6px 14px;font-size:13px">نسخ</button></div>`).join('')}
    <p style="color:var(--muted);font-size:13px;margin:0">التزام التقرير: اسم المريض والتحليل والوحدة والمجال المرجعي والعلم (H/L) ووقت استلام العينة ووقت التقرير. التعليقات التفسيرية توجّه الطبيب ولا تُكتب كتشخيص نهائي من المختبر.</p>
  </div>`;
}

/* ================= TEST DETAIL ================= */
function renderTestDetail(id){
  const t=TESTS_ALL.find(x=>x.id===id);
  if(!t){$app.innerHTML=`<div class="container section"><div class="empty">التحليل غير موجود. <a href="#tests">ارجع لكل التحاليل</a></div></div>`;return;}
  document.title=`${t.ar} (${t.abbr}) | LabMaster`;
  const refRows=t.ref.map(r=>`<tr><td><strong>${esc(r[0])}</strong></td><td><span class="num">${esc(r[1])}</span></td><td><span class="num">${esc(r[2])}</span></td></tr>`).join('');
  const list=a=>`<ul>${(a||[]).map(x=>`<li>${numWrap(x)}</li>`).join('')}</ul>`;
  const related=TESTS_ALL.filter(x=>x.dept===t.dept&&x.id!==t.id).slice(0,3);
  $app.innerHTML=`
  <section class="detail-hero"><div class="container">
    <div class="breadcrumb"><a href="#home">الرئيسية</a> ← <a href="#tests">التحاليل</a> ← ${deptName(t.dept)} ← ${esc(t.abbr)}</div>
    <h1>${esc(t.ar)} <span class="en">${esc(t.en)}</span></h1>
    <div style="color:#ffd84d;font-family:Cairo,sans-serif;font-size:20px">${esc(t.abbr)}</div>
    <div class="info-strip no-print">
      <div>القسم: <b>${deptName(t.dept)}</b></div>
      <div>العينة: <b>${esc(t.sample)}</b></div>
      <div>الأنبوبة: <b><span class="tube-dot" style="background:${t.tubeHex}"></span>${esc(t.tube)}</b></div>
      <div>التجهيز: <b>${esc(t.prep)}</b></div>
      <div>الحجم: <b>${esc(t.volume)}</b></div>
    </div>
    <div style="margin-top:16px" class="no-print">
      <button class="btn btn-ghost" id="bmBtn">${isBookmarked(t.id)?'⭐ محفوظ في المفضلة':'☆ احفظ في المفضلة'}</button>
      <a class="btn btn-ghost" href="#phlebotomy">قواعد السحب العامة</a>
    </div>
    <p class="edu-note">محتوى تعليمي لفنيي وطلبة المعامل — ليس تقريرًا طبيًا ولا يغني عن تقرير معملك والطبيب المعالج.</p>
    <p class="last-reviewed">آخر مراجعة: <span dir="ltr">${SITE_VERSION}</span></p>
  </div></section>

  <section class="section" style="padding-top:28px"><div class="container">
    <div class="block"><h2>١) يعني إيه وليه بيُطلب؟ Why</h2>${list(t.why)}</div>

    <div class="two-col">
      <div class="block" style="margin:0"><h2>٢) العينة والسحب Sample</h2>
        <dl class="kv">
          <dt>نوع العينة</dt><dd>${esc(t.sample)}</dd>
          <dt>الأنبوبة</dt><dd><span class="tube-dot" style="background:${t.tubeHex}"></span>${esc(t.tube)}</dd>
          <dt>التجهيز</dt><dd>${esc(t.prep)}</dd>
          <dt>الحجم</dt><dd>${esc(t.volume)}</dd>
        </dl>
        ${t.img?`<div class="img-frame" style="margin-top:12px">${imgOrFallback(t.img,t.ar)}<p class="caption">${esc(t.caption||'')}</p></div>`:''}
        <p style="color:var(--muted);margin-top:10px">راجع صفحة <a href="#phlebotomy">السحب والأنابيب</a> لخطوات السحب العامة والترتيب ورفض العينات إن كانت هذه العينة دمًا. ${t.dept==='urine'||t.dept==='microbiology'?'التركيز هنا على طريقة جمع العينة المعقمة من الشروط.':''}</p>
      </div>
      <div class="block" style="margin:0"><h2>٣) الشغل في المعمل Method</h2><p>${esc(t.method)}</p></div>
    </div>

    <div class="block" style="margin-top:18px"><h2>🧪 خطوات التحليل عمليًا — من الشروط لحد قراءة النتيجة</h2>
      <p style="color:var(--muted)">تجربة التحليل كاملة كما تحدث في المعمل خطوة بخطوة، مع اسم الجهاز ووظيفته في مرحلته:</p>
      <ol class="steps-list">${buildTestSteps(t).map(s=>`<li><strong>${esc(s[0])}:</strong> ${esc(s[1])}</li>`).join('')}</ol>
    </div>

    <div class="block" style="margin-top:18px"><h2>٤) قراءة النتيجة — القيم الطبيعية Reference</h2>
      <table class="tbl"><thead><tr><th>المؤشر</th><th>المجال الطبيعي (بالغين)</th><th>الوحدة</th></tr></thead><tbody>${refRows}</tbody></table>
      <p class="ref-note">القيم المرجعية هنا قيم عامة إرشادية وتختلف من معمل لآخر حسب الطريقة والجهاز والعمر والجنس والحمل — اعتمد دائمًا المجال المطبوع على تقرير معملك.</p>
      <div class="two-col" style="margin-top:14px">
        <div><h3 class="ref-hi">⬆ لو مرتفع High</h3>${list(t.high)}</div>
        <div><h3 class="ref-lo">⬇ لو منخفض Low</h3>${list(t.low)}</div>
      </div>
    </div>

    <div class="block"><h2>٥) تحليل النتيجة والـPattern — المشكلة المحتملة</h2><p>${numWrap(t.pattern)}</p>
    <p style="color:var(--muted);font-size:13.5px">التفسير هنا تعليمي لربط النتائج ببعضها وفهم الاحتمالات، وليس تشخيصًا نهائيًا — الطبيب المعالج يجمع الأعراض والفحص وباقي التحاليل.</p></div>

    ${microAtlasBlock(t)}

    ${reportBlock(t)}

    ${testVideoSection(t)}

    ${testNotesBlock(t)}

    <div class="notes-box"><h2>⭐ Golden Notes — أهم ما يُحفظ</h2>${list(t.notes)}</div>
    <div class="warn-box"><h2>⚠️ أخطاء شائعة وأسباب رفض العينة</h2>${list(t.pitfalls)}</div>

    <div class="block"><h2>🧩 حالة عملية Case</h2><div class="case-box"><strong>سيناريو:</strong> ${esc(t.case.s)}</div>
      <details><summary style="cursor:pointer;font-weight:800;color:var(--teal)">اظهر الإجابة والتحليل</summary><p style="margin-top:10px">${esc(t.case.a)}</p></details>
    </div>

    <div class="block no-print"><h2>✍️ اختبر نفسك</h2><p style="font-weight:700">${esc(t.quiz.q)}</p>
      <div id="quizOpts">${t.quiz.o.map((o,i)=>`<button class="quiz-opt" data-i="${i}">${esc(o)}</button>`).join('')}</div>
      <div class="quiz-feedback" id="quizFb"></div>
    </div>

    ${related.length?`<div class="section-head" style="margin-top:10px"><h2 style="font-size:26px">تحاليل مرتبطة من نفس القسم</h2></div><div class="grid grid-3">${related.map(testCard).join('')}</div>`:''}
  </div></section>`;
  const bm=document.getElementById('bmBtn');
  bm.addEventListener('click',()=>{if(toggleBookmark(t.id)) bm.textContent=isBookmarked(t.id)?'⭐ محفوظ في المفضلة':'☆ احفظ في المفضلة';});
  const tnf=document.getElementById('testNoteForm');
  if(tnf) tnf.addEventListener('submit',e=>{e.preventDefault();const ta=document.getElementById('testNoteText');if(addNote(ta.value,t.id)){editingNoteId=null;refreshNotesLists();ta.value='';}});
  document.querySelectorAll('#quizOpts .quiz-opt').forEach(b=>b.addEventListener('click',()=>{
    const i=+b.dataset.i, fb=document.getElementById('quizFb');
    document.querySelectorAll('#quizOpts .quiz-opt').forEach(x=>{x.disabled=true;x.classList.toggle('correct',+x.dataset.i===t.quiz.a);if(+x.dataset.i===i&&i!==t.quiz.a)x.classList.add('wrong');});
    fb.className='quiz-feedback show '+(i===t.quiz.a?'ok':'no');
    fb.innerHTML=`<strong>${i===t.quiz.a?'✅ إجابة صحيحة':'❌ ليست الإجابة الصحيحة'}:</strong> ${esc(t.quiz.ex)}`;
  }));
  bindVideos();
  document.querySelectorAll('.copy-btn').forEach(b=>b.addEventListener('click',async()=>{
    try{await navigator.clipboard.writeText(b.dataset.copy);const old=b.textContent;b.textContent='تم النسخ ✓';setTimeout(()=>b.textContent=old,1800);}catch(e){b.textContent='انسخ يدويًا';}
  }));
}
/* ===== حساب المستخدم بالإيميل: ملف لكل إيميل (مفضلته ونوتاته) محفوظ على الجهاز ===== */
const PROFILES_KEY='labmaster_profiles_v1', SESSION_KEY='labmaster_session_v1';
let editingNoteId=null;
function loadProfiles(){try{return JSON.parse(localStorage.getItem(PROFILES_KEY)||'{}')}catch(e){return{}}}
function saveProfiles(p){try{localStorage.setItem(PROFILES_KEY,JSON.stringify(p))}catch(e){}}
function sessionEmail(){try{return localStorage.getItem(SESSION_KEY)||''}catch(e){return''}}
function currentProfile(){const em=sessionEmail();if(!em)return null;const all=loadProfiles();return all[em]||null;}
function ensureProfile(email,name){
  const em=String(email||'').trim().toLowerCase(); const all=loadProfiles();
  if(!all[em]) all[em]={name:(name||'').trim(),email:em,createdAt:new Date().toISOString(),favorites:[],notes:[]};
  if(name&&String(name).trim()) all[em].name=String(name).trim();
  if(!all[em]._bmMigrated){
    try{const legacy=JSON.parse(localStorage.getItem('labmaster_bm')||'[]'); if(Array.isArray(legacy)&&legacy.length){all[em].favorites=[...new Set([...(all[em].favorites||[]),...legacy])]; localStorage.removeItem('labmaster_bm');}}catch(e){}
    all[em]._bmMigrated=true;
  }
  saveProfiles(all); return all[em];
}
function updateCurrent(mut){const em=sessionEmail();if(!em)return null;const all=loadProfiles();const pr=all[em];if(!pr)return null;mut(pr);all[em]=pr;saveProfiles(all);return pr;}
function validEmail(em){return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(em||'').trim());}
function loginWithEmail(email,name){ensureProfile(email,name);try{localStorage.setItem(SESSION_KEY,String(email).trim().toLowerCase())}catch(e){} updateAuthUI();}
function logout(){try{localStorage.removeItem(SESSION_KEY)}catch(e){} updateAuthUI();}
function updateAuthUI(){
  const btn=document.getElementById('authBtn'); if(!btn)return;
  const pr=currentProfile();
  if(pr){const label=pr.name||pr.email.split('@')[0]; btn.textContent='👤 '+(label.length>18?label.slice(0,18)+'…':label); btn.dataset.mode='hub'; btn.title=pr.email;}
  else{btn.textContent='دخول بالإيميل'; btn.dataset.mode='login'; btn.title='';}
}
function openAuthModal(){
  const m=document.getElementById('authModal'); if(!m)return;
  const pr=currentProfile();
  const lo=document.getElementById('authLogoutBtn'); if(lo) lo.hidden=!pr;
  const em=document.getElementById('authEmail'); if(pr&&em&&!em.value) em.value=pr.email;
  const nm=document.getElementById('authName'); if(pr&&nm&&!nm.value) nm.value=pr.name||'';
  const err=document.getElementById('authError'); if(err) err.hidden=true;
  m.classList.add('open'); m.setAttribute('aria-hidden','false'); document.body.style.overflow='hidden';
  setTimeout(()=>{const f=pr?document.getElementById('authName'):em; if(f)f.focus();},50);
  initGoogleButton();
}
function closeAuthModal(){
  const m=document.getElementById('authModal'); if(!m)return;
  m.classList.remove('open'); m.setAttribute('aria-hidden','true');
  if(!document.getElementById('videoModal')?.classList.contains('open')&&!document.getElementById('imgLightbox')?.classList.contains('open')) document.body.style.overflow='';
}
/* ===== المزامنة السحابية المشفرة (Gun network) + تحليلات المحلل المحفوظة ===== */
function profileAnalyses(){const pr=currentProfile();return pr&&Array.isArray(pr.analyses)?pr.analyses:[]}
function saveAnalysis(name,state,rows,plain){
  if(!currentProfile()){openAuthModal();return null;}
  const item={id:'a'+Date.now().toString(36)+Math.random().toString(36).slice(2,7),name:(String(name||'').trim()||('تحليل محفوظ — '+fmtDate(new Date().toISOString()))),createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),state:state||{},rows:rows||[],plain:plain||''};
  updateCurrent(pr=>{pr.analyses=[item,...(pr.analyses||[])]}); scheduleSync(); return item;
}
function deleteAnalysis(id){updateCurrent(pr=>{pr.analyses=(pr.analyses||[]).filter(a=>a.id!==id)}); scheduleSync();}
function analysisCardHTML(a){
  const st=a.state||{}; const who=(st.sex==='male'?'ذكر':st.sex==='female'?'أنثى':'غير محدد')+(st.age?(' · '+st.age+' '+(st.ageUnit==='month'?'شهر':'سنة')):'');
  return `<div class="analysis-item"><div><strong>${esc(a.name)}</strong><div class="note-date">${fmtDate(a.createdAt)} · ${esc(who)} · ${(a.rows||[]).length} نتيجة</div></div><div class="note-actions" style="margin-top:0"><button class="btn btn-small" type="button" data-analysis-open="${a.id}">فتح التحليل</button><button class="btn btn-ghost btn-small danger" type="button" data-analysis-del="${a.id}">حذف</button></div></div>`;
}
/* ===== المزامنة السحابية المشفرة: Firebase (Auth+Firestore) + تشفير WebCrypto داخل المتصفح =====
   البيانات تُشفّر برمز المستخدم محليًا قبل أي رفع، والسحابة لا ترى إلا نصًا مشفرًا.
   تحتاج ضبط window.LABMASTER_FIREBASE من مشروع Firebase مجاني (تعليمات الإعداد في بطاقة المزامنة بصفحة قائمتي). */
let _syncBusy=false,_syncTimer=null,_fbToken=null;
function fbConfig(){try{return window.LABMASTER_FIREBASE||null}catch(e){return null}}
function syncPinCached(){try{return sessionStorage.getItem('labmaster_sync_pin')||''}catch(e){return''}}
function setSyncPinCache(pin){try{if(pin)sessionStorage.setItem('labmaster_sync_pin',pin);else sessionStorage.removeItem('labmaster_sync_pin');}catch(e){}}
function fmtDateTime(iso){try{return new Date(iso).toLocaleString('ar-EG',{dateStyle:'medium',timeStyle:'short'})}catch(e){return''}}
function syncStatusText(pr){
  if(!pr||!pr.syncEnabled) return 'غير مفعّلة — نوتاتك ومفضلتك وتحليلاتك محفوظة على الجهاز ده بس.';
  if(pr.lastSyncAt) return 'مفعّلة ✅ آخر مزامنة ناجحة: '+fmtDateTime(pr.lastSyncAt);
  return 'مفعّلة — لسه ما حصلش مزامنة ناجحة، جرّب «مزامنة الآن».';
}
function setSyncStatus(txt){const el=document.getElementById('syncStatus'); if(el) el.textContent=txt;}
function scheduleSync(){const pr=currentProfile(); if(!pr||!pr.syncEnabled||!syncPinCached()||!fbConfig())return; clearTimeout(_syncTimer); _syncTimer=setTimeout(()=>{pushSyncNow();},1500);}
async function sha256Hex(txt){const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(txt)); return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('');}
async function deriveAesKey(email,pin){
  const saltHex=await sha256Hex('labmaster-sync:'+email);
  const salt=new Uint8Array(saltHex.length/2); for(let i=0;i<salt.length;i++) salt[i]=parseInt(saltHex.substr(i*2,2),16);
  const km=await crypto.subtle.importKey('raw',new TextEncoder().encode(String(pin)),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt:salt,iterations:120000,hash:'SHA-256'},km,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
function bytesToB64(bytes){let s='';const CH=0x8000; for(let i=0;i<bytes.length;i+=CH){s+=String.fromCharCode.apply(null,bytes.subarray(i,i+CH));} return btoa(s);}
function b64ToBytes(b64){const bin=atob(b64); const out=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++)out[i]=bin.charCodeAt(i); return out;}
async function encryptPayload(payload,email,pin){
  const key=await deriveAesKey(email,pin);
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv:iv},key,new TextEncoder().encode(JSON.stringify(payload)));
  const all=new Uint8Array(12+ct.byteLength); all.set(iv,0); all.set(new Uint8Array(ct),12);
  return 'v1.'+bytesToB64(all);
}
async function decryptPayload(blob,email,pin){
  try{
    const key=await deriveAesKey(email,pin);
    const bytes=b64ToBytes(String(blob).replace(/^v1\./,''));
    const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.subarray(0,12)},key,bytes.subarray(12));
    const obj=JSON.parse(new TextDecoder().decode(pt));
    return (obj&&obj.verifier==='labmaster-sync-v1')?obj:null;
  }catch(e){return null;}
}
function mergeUserData(local,cloud){
  const mergeArr=(a,b)=>{const m={}; (a||[]).forEach(x=>{if(x&&x.id)m[x.id]=x;}); (b||[]).forEach(x=>{if(!x||!x.id)return; const cur=m[x.id]; if(!cur||String(x.updatedAt||'')>String(cur.updatedAt||''))m[x.id]=x;}); return Object.values(m).sort((x,y)=>String(y.updatedAt||y.createdAt||'').localeCompare(String(x.updatedAt||x.createdAt||'')));};
  const favUnion=[...new Set([...(local.favorites||[]),...((cloud&&cloud.favorites)||[])])];
  return {name:(local.name||(cloud&&cloud.name)||''),favorites:favUnion,notes:mergeArr(local.notes,cloud&&cloud.notes),analyses:mergeArr(local.analyses,cloud&&cloud.analyses)};
}
/* ---- Firebase REST (Auth + Firestore) ---- */
async function fbAuthCall(mode,email,password){
  const cfg=fbConfig();
  const r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:'+mode+'?key='+cfg.apiKey,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:email,password:password,returnSecureToken:true})});
  const j=await r.json().catch(()=>({}));
  return {ok:r.ok&&!!j.idToken,j:j,err:(j&&j.error&&j.error.message)||''};
}
async function fbSignIn(email,password,createIfNeeded){
  if(!fbConfig()) return {ok:false,msg:'no-config'};
  let res=await fbAuthCall(createIfNeeded?'signUp':'signInWithPassword',email,password);
  if(!res.ok&&createIfNeeded&&res.err==='EMAIL_EXISTS') res=await fbAuthCall('signInWithPassword',email,password);
  if(!res.ok) return {ok:false,msg:res.err||'auth-failed'};
  _fbToken={idToken:res.j.idToken,refreshToken:res.j.refreshToken,uid:res.j.localId,email:email};
  updateCurrent(p=>{p._fbUid=res.j.localId; p._fbRefresh=res.j.refreshToken;});
  return {ok:true,uid:res.j.localId};
}
async function fbAccessToken(){
  if(_fbToken&&_fbToken.idToken) return _fbToken.idToken;
  const pr=currentProfile(), cfg=fbConfig();
  if(!pr||!pr._fbRefresh||!cfg) return '';
  try{
    const r=await fetch('https://securetoken.googleapis.com/v1/token?key='+cfg.apiKey,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(pr._fbRefresh)});
    const j=await r.json().catch(()=>({}));
    if(j&&j.id_token){_fbToken={idToken:j.id_token,refreshToken:j.refresh_token||pr._fbRefresh,uid:pr._fbUid,email:pr.email}; return j.id_token;}
  }catch(e){}
  return '';
}
function fbDocUrl(cfg,uid){return 'https://firestore.googleapis.com/v1/projects/'+cfg.projectId+'/databases/(default)/documents/labmasterUsers/'+uid;}
async function fbDocFetch(method,uid,token,body){
  const cfg=fbConfig();
  const opts={method:method,headers:{'Authorization':'Bearer '+token,'Content-Type':'application/json'}};
  if(body) opts.body=JSON.stringify(body);
  const r=await fetch(fbDocUrl(cfg,uid),opts);
  const j=await r.json().catch(()=>({}));
  return {ok:r.ok,status:r.status,j:j};
}
async function pushSyncNow(){
  const pr=currentProfile(); if(!pr||!pr.syncEnabled) return {ok:false,msg:'off'};
  if(!fbConfig()){setSyncStatus('المزامنة السحابية غير مُعدّة بعد في الموقع — راجع خطوات الإعداد في بطاقة المزامنة'); return {ok:false,msg:'no-config'};}
  const pin=syncPinCached(); if(!pin) return {ok:false,msg:'need-pin'};
  if(_syncBusy) return {ok:true,msg:'busy'};
  _syncBusy=true; setSyncStatus('جارٍ تجهيز البيانات المشفرة ومزامنتها...');
  try{
    let tok=_fbToken&&_fbToken.idToken?_fbToken.idToken:'';
    if(!tok) tok=await fbAccessToken();
    if(!tok){const a=await fbSignIn(pr.email,pin,!pr._fbUid); if(!a.ok){setSyncStatus(a.msg==='INVALID_PASSWORD'||a.msg==='INVALID_LOGIN_CREDENTIALS'?'⚠️ رمز المزامنة غلط':'⚠️ تعذّر تسجيل الدخول السحابي'); return {ok:false,msg:a.msg};} tok=_fbToken.idToken;}
    const cur=currentProfile();
    const payload={v:1,verifier:'labmaster-sync-v1',updatedAt:new Date().toISOString(),name:cur.name||'',favorites:cur.favorites||[],notes:cur.notes||[],analyses:cur.analyses||[]};
    const blob=await encryptPayload(payload,cur.email,pin);
    const uid=(_fbToken&&_fbToken.uid)||cur._fbUid;
    const body={fields:{blob:{stringValue:blob},updatedAt:{stringValue:payload.updatedAt}}};
    let res=await fbDocFetch('PATCH',uid,tok,body);
    if(res.status===401){_fbToken=null; tok=await fbAccessToken(); if(tok) res=await fbDocFetch('PATCH',uid,tok,body);}
    if(!res.ok) throw new Error('firestore-'+res.status);
    updateCurrent(p=>{p.lastSyncAt=new Date().toISOString();});
    setSyncStatus(syncStatusText(currentProfile()));
    return {ok:true};
  }catch(e){ setSyncStatus('⚠️ تعذّرت المزامنة دلوقتي — بياناتك محفوظة محليًا وهتتزامن تلقائيًا لما ترجع الشبكة'); return {ok:false,msg:String(e)}; }
  finally{_syncBusy=false;}
}
async function pullSyncWithPin(pin){
  const email=sessionEmail(); if(!email) return {ok:false,msg:'no-session'};
  if(!fbConfig()) return {ok:false,msg:'no-config'};
  const a=(_fbToken&&_fbToken.email===email&&_fbToken.idToken)?{ok:true,uid:_fbToken.uid}:await fbSignIn(email,pin,false);
  if(!a.ok){
    if(a.msg==='EMAIL_NOT_FOUND') return {ok:true,empty:true};
    if(a.msg==='INVALID_PASSWORD'||a.msg==='INVALID_LOGIN_CREDENTIALS') return {ok:false,msg:'bad-pin'};
    return {ok:false,msg:a.msg};
  }
  let tok=await fbAccessToken();
  let res=await fbDocFetch('GET',a.uid,tok,null);
  if(res.status===401){_fbToken=null; tok=await fbAccessToken(); if(tok) res=await fbDocFetch('GET',a.uid,tok,null);}
  if(res.status===404){setSyncPinCache(pin); updateCurrent(p=>{p.syncEnabled=true; p.lastSyncAt=new Date().toISOString();}); return {ok:true,empty:true};}
  if(!res.ok) return {ok:false,msg:'net'};
  const blob=((((res.j||{}).fields||{}).blob)||{}).stringValue||'';
  if(!blob) return {ok:true,empty:true};
  const cloud=await decryptPayload(blob,email,pin);
  if(!cloud) return {ok:false,msg:'bad-pin'};
  const local=currentProfile()||ensureProfile(email,'');
  const merged=mergeUserData(local,cloud);
  updateCurrent(p=>{p.favorites=merged.favorites;p.notes=merged.notes;p.analyses=merged.analyses; if(merged.name&&!p.name)p.name=merged.name; p.syncEnabled=true; p.lastSyncAt=new Date().toISOString();});
  setSyncPinCache(pin);
  return {ok:true};
}
async function fbSignInWithGoogle(idToken){
  const cfg=fbConfig(); if(!cfg) return {ok:false,msg:'no-config'};
  try{
    const r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key='+cfg.apiKey,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({postBody:'id_token='+encodeURIComponent(idToken)+'&providerId=google.com&sdkType=web',requestUri:location.origin+location.pathname,returnIdpCredential:true,returnSecureToken:true})});
    const j=await r.json().catch(()=>({}));
    if(!j||!j.idToken) return {ok:false,msg:(j&&j.error&&j.error.message)||'google-failed'};
    _fbToken={idToken:j.idToken,refreshToken:j.refreshToken,uid:j.localId,email:j.email};
    return {ok:true,email:j.email,uid:j.localId,displayName:j.displayName||''};
  }catch(e){return {ok:false,msg:'net'};}
}
let _googleInitTries=0;
function initGoogleButton(){
  const wrap=document.getElementById('googleLoginWrap'); if(!wrap) return;
  let clientId=''; try{clientId=window.LABMASTER_GOOGLE_CLIENT_ID||''}catch(e){}
  if(!clientId) return;
  if(window.google&&google.accounts&&google.accounts.id){
    if(!wrap.dataset.ready){
      wrap.dataset.ready='1'; wrap.hidden=false; wrap.style.display='flex';
      const note=document.getElementById('googleLoginNote'); if(note) note.hidden=false;
      google.accounts.id.initialize({client_id:clientId,callback:handleGoogleCredential,auto_select:false});
      google.accounts.id.renderButton(wrap,{theme:'outline',size:'large',text:'signin_with',shape:'pill',width:280});
    }
    return;
  }
  if(_googleInitTries++<24) setTimeout(initGoogleButton,400);
}
async function handleGoogleCredential(resp){
  const err=document.getElementById('authError');
  const fail=m=>{if(err){err.textContent=m;err.hidden=false;}};
  fail('جارٍ تسجيل الدخول بجوجل...');
  const r=await fbSignInWithGoogle(resp&&resp.credential);
  if(!r.ok){fail('تعذّر الدخول بجوجل دلوقتي — جرّب تاني أو ادخل بالإيميل والرمز'); return;}
  loginWithEmail(r.email,r.displayName||'');
  updateCurrent(p=>{p._fbUid=r.uid; p.authProvider='google'; p.communityVerified=true; if(_fbToken&&_fbToken.refreshToken)p._fbRefresh=_fbToken.refreshToken;});
  const pin=(document.getElementById('authPin')?.value||'').trim();
  if(pin){
    const pr2=await pullSyncWithPin(pin);
    if(pr2.ok){closeAuthModal();router();return;}
    fail('دخلت بجوجل، لكن حصلت مشكلة في جلب بيانات المزامنة — تأكد من رمز المزامنة واضغط زرار جوجل تاني، أو ادخل بالإيميل والرمز.');
    return;
  }
  closeAuthModal(); router();
}
function syncCardHTML(pr){
  const cfg=fbConfig();
  let inner='';
  if(!cfg){
    inner=`<div class="note-form"><p><strong>المزامنة جاهزة في الكود ومحتاجة إعداد مجاني لمرة واحدة (حوالي ٥ دقايق) عشان تشتغل على أي جهاز:</strong></p><ol style="line-height:2;margin:6px 0;padding-inline-start:22px"><li>ادخل <span dir="ltr">console.firebase.google.com</span> واعمل مشروع مجاني جديد (أي اسم، من غير Google Analytics).</li><li>من إعدادات المشروع ← أضف تطبيق <strong>Web</strong>، وانسخ بيانات <span dir="ltr">firebaseConfig</span> اللي هتظهر.</li><li>فعّل <span dir="ltr">Authentication ← Sign-in method ← Email/Password</span>.</li><li>فعّل <span dir="ltr">Cloud Firestore Database</span>، ومن تبويب <span dir="ltr">Rules</span> حط القاعدة دي:</li></ol><pre dir="ltr" style="text-align:left;background:#0b2239;color:#bfe9ff;padding:12px;border-radius:10px;overflow:auto">match /labmasterUsers/{uid} {
  allow read, write: if request.auth != null
    && request.auth.uid == uid;
}</pre><p>وبعدها ابعتلي بيانات الـconfig هنا في المحادثة وأنا أركّبها في الموقع في دقايق — من اللحظة دي حسابك بالإيميل والرمز هيتزامن على أي جهاز تفتح منه. (بيانات config ليست سرية؛ الحماية الحقيقية في الـRules وفي تشفير بياناتك برمزك قبل الرفع.)</p><p class="note-date">لحد ما يتم الإعداد: نوتاتك ومفضلتك وتحليلاتك المحفوظة شغالة ومحفوظة على الجهاز ده بنفس طريقة الحساب المحلي.</p></div>`;
  }else if(pr.syncEnabled){
    inner=`<form id="syncPinNowForm" class="note-form"><label for="syncPinNow">رمز المزامنة</label><input id="syncPinNow" type="password" autocomplete="current-password" placeholder="اكتب رمزك هنا للمزامنة الآن"><div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn" type="submit">☁️ مزامنة الآن</button><button class="btn btn-ghost danger" type="button" id="syncDisableBtn">إيقاف المزامنة</button></div></form><p class="note-date" style="margin-top:10px">بياناتك بتتشفر برمزك على جهازك قبل ما تطلع للسحابة، فالنسخة السحابية لا تُقرأ من غير الرمز. لو نسيت الرمز مش هتقدر تسترجع النسخة السحابية القديمة، لكن بياناتك على أجهزتك الحالية سليمة وتقدر تفعل رمز جديد في أي وقت.</p>`;
  }else{
    inner=`<form id="syncEnableForm" class="note-form"><label for="syncPinNew">رمز المزامنة الجديد</label><input id="syncPinNew" type="password" autocomplete="new-password" placeholder="٦ حروف/أرقام على الأقل — ده كلمة سر حسابك السحابي"><label for="syncPinNew2" style="margin-top:10px">تأكيد الرمز</label><input id="syncPinNew2" type="password" autocomplete="new-password" placeholder="اكتبه تاني"><p class="auth-error" id="syncError" hidden></p><div style="margin-top:10px"><button class="btn" type="submit">☁️ تفعيل المزامنة السحابية</button></div></form><p class="note-date" style="margin-top:10px">الرمز هو كلمة سر حسابك السحابي ومفتاح تشفير بياناتك في نفس الوقت — هتحتاجه في الدخول على أي جهاز عشان بياناتك تتنزل عليه. من غيره محدش يقدر يقرا نسختك السحابية.</p>`;
  }
  return `<div class="block sync-card"><h2>☁️ المزامنة السحابية</h2><p id="syncStatus">${syncStatusText(pr)}</p>${inner}</div>`;
}
/* ===== المجتمع: عام للمسجلين + مجتمعات خاصة بالدعوة/المعرف ===== */
let _comm={uid:null,profile:null,main:null,current:'main',replyTo:null,editing:null,communities:[],messages:[]};
const OWNER_EMAIL='ahmednagahbadr@gmail.com';
function isSiteOwner(){const pr=currentProfile();return !!(pr&&String(pr.email||'').trim().toLowerCase()===OWNER_EMAIL);}
function isCommunityOwner(cid){if(!_comm.uid||!cid)return false;const c=cid==='main'?_comm.main:_comm.communities.find(x=>x._id===cid);return !!(c&&c.ownerUid===_comm.uid);}
function fbTs(iso){return {__lmts:iso||new Date().toISOString()};}
function fbValEnc(v){
  if(v&&typeof v==='object'&&v.__lmts) return {timestampValue:v.__lmts};
  if(v===null||v===undefined) return {nullValue:'NULL_VALUE'};
  if(typeof v==='string') return {stringValue:v};
  if(typeof v==='boolean') return {booleanValue:v};
  if(typeof v==='number') return Number.isInteger(v)?{integerValue:String(v)}:{doubleValue:v};
  if(Array.isArray(v)) return {arrayValue:{values:v.map(fbValEnc)}};
  return {mapValue:{fields:fbFieldsEnc(v)}};
}
function fbFieldsEnc(obj){const f={}; Object.keys(obj||{}).forEach(k=>{f[k]=fbValEnc(obj[k])}); return f;}
function fbUnwrapVal(v){
  if(!v||typeof v!=='object') return null;
  if('stringValue' in v) return v.stringValue;
  if('integerValue' in v) return parseInt(v.integerValue,10);
  if('doubleValue' in v) return v.doubleValue;
  if('booleanValue' in v) return v.booleanValue;
  if('nullValue' in v) return null;
  if('timestampValue' in v) return v.timestampValue;
  if(v.arrayValue) return (v.arrayValue.values||[]).map(fbUnwrapVal);
  if(v.mapValue) return fbUnwrapVal(v.mapValue);
  if(v.fields){const o={}; Object.keys(v.fields).forEach(k=>{o[k]=fbUnwrapVal(v.fields[k])}); return o;}
  return null;
}
function fbDecodeDoc(doc){ if(!doc||!doc.fields) return null; return fbUnwrapVal(doc); }
async function fbRest(method,path,body){
  const cfg=fbConfig(); if(!cfg) return {ok:false,status:0,j:null};
  let tok=await fbAccessToken(); if(!tok) return {ok:false,status:401,j:null};
  const url='https://firestore.googleapis.com/v1/projects/'+cfg.projectId+'/databases/(default)/documents/'+path;
  const doFetch=async(tt)=>{const opts={method:method,headers:{'Authorization':'Bearer '+tt,'Content-Type':'application/json'}}; if(body)opts.body=JSON.stringify(body); const r=await fetch(url,opts); const j=await r.json().catch(()=>({})); return {ok:r.ok,status:r.status,j:j};};
  let res=await doFetch(tok);
  if(res.status===401){_fbToken=null; tok=await fbAccessToken(); if(tok) res=await doFetch(tok);}
  return res;
}
function fbDocName(path){const cfg=fbConfig(); return 'projects/'+cfg.projectId+'/databases/(default)/documents/'+path;}
async function fbCommit(writes){
  const cfg=fbConfig(); if(!cfg) return {ok:false,status:0,j:null};
  const url='https://firestore.googleapis.com/v1/projects/'+cfg.projectId+'/databases/(default)/documents:commit';
  const doFetch=async(tt)=>{const r=await fetch(url,{method:'POST',headers:{'Authorization':'Bearer '+tt,'Content-Type':'application/json'},body:JSON.stringify({writes:writes})}); const j=await r.json().catch(()=>({})); return {ok:r.ok,status:r.status,j:j};};
  let tok=await fbAccessToken(); if(!tok) return {ok:false,status:401,j:null};
  let res=await doFetch(tok);
  if(res.status===401){_fbToken=null; tok=await fbAccessToken(); if(tok) res=await doFetch(tok);}
  return res;
}
async function fbPatchMask(path,fieldsObj){return fbCommit([{update:{name:fbDocName(path),fields:fbFieldsEnc(fieldsObj)},updateMask:{fieldPaths:Object.keys(fieldsObj)}}]);}
async function fbRunQueryAt(parentPath,sq){
  const cfg=fbConfig(); if(!cfg) return {ok:false,status:0,docs:[]};
  const url='https://firestore.googleapis.com/v1/projects/'+cfg.projectId+'/databases/(default)/documents'+(parentPath?'/'+parentPath:'')+':runQuery';
  const doFetch=async(tt)=>{const r=await fetch(url,{method:'POST',headers:{'Authorization':'Bearer '+tt,'Content-Type':'application/json'},body:JSON.stringify({structuredQuery:sq})}); const j=await r.json().catch(()=>[]); return {ok:r.ok,status:r.status,j:Array.isArray(j)?j:[]};};
  let tok=await fbAccessToken(); if(!tok) return {ok:false,status:401,docs:[]};
  let res=await doFetch(tok);
  if(res.status===401){_fbToken=null; tok=await fbAccessToken(); if(tok) res=await doFetch(tok);}
  const docs=res.j.filter(x=>x&&x.document).map(x=>{const d=x.document; const o=fbDecodeDoc(d); if(o) o._id=(d.name||'').split('/').pop(); return o;}).filter(Boolean);
  return {ok:res.ok,status:res.status,docs:docs,j:res.j};
}
async function fbRunQuery(collectionId,where,limit){
  const cfg=fbConfig(); if(!cfg) return [];
  const sq={from:[{collectionId:collectionId}]};
  if(where) sq.where=where;
  if(limit) sq.limit=limit;
  const url='https://firestore.googleapis.com/v1/projects/'+cfg.projectId+'/databases/(default)/documents:runQuery';
  const doQ=async(tt)=>{const r=await fetch(url,{method:'POST',headers:{'Authorization':'Bearer '+tt,'Content-Type':'application/json'},body:JSON.stringify({structuredQuery:sq})}); const j=await r.json().catch(()=>[]); return {status:r.status,j:Array.isArray(j)?j:[]};};
  let tok=await fbAccessToken(); if(!tok) return [];
  let res=await doQ(tok);
  if(res.status===401){_fbToken=null; tok=await fbAccessToken(); if(tok) res=await doQ(tok);}
  return res.j.map(x=>x.document).filter(Boolean).map(d=>{const o=fbDecodeDoc(d); if(o) o._id=(d.name||'').split('/').pop(); return o;}).filter(Boolean);
}
function fbWhereEq(f,v){return {fieldFilter:{field:{fieldPath:f},op:'EQUAL',value:fbValEnc(v)}};}
function fbWhereContains(f,v){return {fieldFilter:{field:{fieldPath:f},op:'ARRAY_CONTAINS',value:fbValEnc(v)}};}
function fbWhereAnd(list){return {compositeFilter:{op:'AND',filters:list}};}
function fbWhereRange(f,lo,hi){return fbWhereAnd([{fieldFilter:{field:{fieldPath:f},op:'GREATER_THAN_OR_EQUAL',value:fbValEnc(lo)}},{fieldFilter:{field:{fieldPath:f},op:'LESS_THAN_OR_EQUAL',value:fbValEnc(hi)}}]);}
async function ensureCommunityAuth(){
  const pr=currentProfile(); if(!pr||!pr._fbUid) return {ok:false,msg:'need-firebase'};
  let tok=(_fbToken&&_fbToken.idToken)?_fbToken.idToken:await fbAccessToken();
  if(!tok&&syncPinCached()){const a=await fbSignIn(pr.email,syncPinCached(),false); if(a.ok) tok=_fbToken.idToken;}
  if(!tok) return {ok:false,msg:'relogin'};
  return {ok:true,uid:pr._fbUid};
}
async function sendCommunityVerifyLink(){
  const pr=currentProfile(); const msg=document.getElementById('verifyMsg');
  const setMsg=t=>{if(msg)msg.textContent=t;};
  if(!pr||!fbConfig()){setMsg('ادخل الأول بحسابك عشان نبعتلك لينك التأكيد.');return;}
  setMsg('جارٍ إرسال لينك التأكيد...');
  try{
    const r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key='+fbConfig().apiKey,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({requestType:'EMAIL_SIGNIN',email:pr.email,continueUrl:{url:location.origin+location.pathname+'#community',handleCodeInApp:true}})});
    const j=await r.json().catch(()=>({}));
    if(j&&!j.error) setMsg('اتبعتلّك لينك التأكيد على '+pr.email+' — افتحه من إيميلك وهتدخل المجتمع على طول.');
    else setMsg('تعذّر إرسال اللينك دلوقتي — جرّب تاني أو ادخل بجوجل مباشرة.');
  }catch(e){setMsg('تعذّر إرسال اللينك دلوقتي — جرّب تاني أو ادخل بجوجل مباشرة.');}
}
async function handleEmailLinkReturn(){
  try{
    const qs=new URLSearchParams(location.search);
    const oob=qs.get('oobCode'); const mode=qs.get('mode');
    if(!oob||mode!=='signIn') return;
    const email=sessionEmail();
    try{history.replaceState(null,'',location.pathname+location.hash);}catch(e){}
    if(!email||!fbConfig()) return;
    const r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithEmailLink?key='+fbConfig().apiKey,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({oobCode:oob,email:email,returnSecureToken:true})});
    const j=await r.json().catch(()=>({}));
    if(j&&j.idToken){
      _fbToken={idToken:j.idToken,refreshToken:j.refreshToken,uid:j.localId,email:email};
      if(!currentProfile()) loginWithEmail(email,'');
      updateCurrent(p=>{p._fbUid=j.localId; p._fbRefresh=j.refreshToken; p.communityVerified=true; if(!p.authProvider)p.authProvider='email';});
      updateAuthUI();
    }
  }catch(e){}
}
async function ensurePublicProfile(uid){
  const g=await fbRest('GET','publicProfiles/'+uid);
  if(g.ok&&g.j&&g.j.fields){const o=fbDecodeDoc(g.j); _comm.profile=o; return o;}
  const pr=currentProfile();
  const shortId='LM-'+(await sha256Hex('labmaster-id:'+uid)).slice(0,6).toUpperCase();
  const data={displayName:(pr&&pr.name)||(pr?pr.email.split('@')[0]:'عضو'),shortId:shortId,anonymousDefault:false,communityIds:[],communityJoinedAt:{},createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};
  const c=await fbRest('PATCH','publicProfiles/'+uid,{fields:fbFieldsEnc(data)});
  _comm.profile=c.ok?data:null; return _comm.profile;
}
async function ensureMainCommunity(uid){
  const g=await fbRest('GET','communities/main');
  if(g.ok&&g.j&&g.j.fields) return fbDecodeDoc(g.j);
  const data={name:'المجتمع العام',ownerUid:uid,isPrivate:false,inviteCode:'',memberUids:[uid],messageIds:[],createdAt:new Date().toISOString()};
  const c=await fbRest('POST','communities?documentId=main',{fields:fbFieldsEnc(data)});
  if(c.ok) return data;
  const g2=await fbRest('GET','communities/main');
  return (g2.ok&&g2.j&&g2.j.fields)?fbDecodeDoc(g2.j):data;
}
/* ===== الإشراف على المجتمع (Spark: القواعد + العميل — مفيش Cloud Functions) ===== */
const MOD_MAX=1000;
const _seen={};
let _modConfig=null,_filterPrep=null,_adminReports=[],_adminUsers=[];
function commSince(cid){if(cid==='main')return (_comm.profile&&_comm.profile.createdAt)||'';return ((_comm.profile&&_comm.profile.communityJoinedAt&&_comm.profile.communityJoinedAt[cid])||(_comm.profile&&_comm.profile.createdAt)||'');}
function _filterPrepared(){if(_filterPrep)return _filterPrep;const w=(_modConfig&&_modConfig.words&&_modConfig.words.ar&&_modConfig.words.ar.length)?_modConfig.words:(window.LM_WORDS||{ar:[],latin:[],allow:[]});_filterPrep=window.LMFilter?LMFilter.prepare(w):{ar:[],latin:[],allow:[]};return _filterPrep;}
async function loadModConfig(){try{const g=await fbRest('GET','config/moderation');if(g.ok&&g.j&&g.j.fields)_modConfig=fbDecodeDoc(g.j);}catch(e){}_filterPrep=null;return _modConfig;}
function fmtRemaining(ms){if(ms<=0)return'';var m=Math.floor(ms/60000);if(m<1)return'أقل من دقيقة';var d=Math.floor(m/1440),h=Math.floor((m%1440)/60),mm=m%60;var parts=[];if(d)parts.push(d===1?'يوم':(d===2?'يومين':d+' أيام'));if(h)parts.push(h===1?'ساعة':(h===2?'ساعتين':h+' ساعات'));if(!d&&mm)parts.push(mm===1?'دقيقة':(mm===2?'دقيقتين':mm+' دقائق'));return parts.join(' و');}
function commError(msg){const el=document.getElementById(_comm.current==='main'?'replyLabelMain':'replyLabelPriv');if(el)el.textContent=msg;}
function disableComposers(dis){['commTextMain','commTextPriv'].forEach(id=>{const t=document.getElementById(id);if(t)t.disabled=dis;});document.querySelectorAll('#communityApp .btn-send-comm').forEach(b=>{b.disabled=dis;});}
function showBlockBanner(untilIso){const box=document.getElementById('commModBanner');if(!box)return;const ms=untilIso?Math.max(0,new Date(untilIso).getTime()-Date.now()):0;box.innerHTML=`<div class="comm-card comm-blocked" role="status"><h2>تم إيقاف النشر عن حسابك مؤقتًا</h2><p>استخدمت لفظًا غير مسموح في المجتمع. تقدر تقرا الرسائل عادي، لكن مش هتقدر تنشر أو ترد لحد ما المدة تخلص.</p><p class="comm-blocked-time">فاضل على رجوع النشر: <strong>${esc(fmtRemaining(ms))}</strong></p><p class="comm-note">لو ده حصل بالغلط، ابعت على <span dir="ltr">ahmednagahbadr@gmail.com</span> واكتب كود حسابك <span dir="ltr">${esc((_comm.profile&&_comm.profile.shortId)||'')}</span> وتاريخ الإيقاف.</p></div>`;disableComposers(true);}
function renderBannedGate(){const el=document.getElementById('communityApp');if(el)el.innerHTML=`<div class="block" style="text-align:center"><h2>حسابك محظور من المجتمع</h2><p>الحساب ده اتقفل نهائيًا من قسم المجتمع بسبب تكرار استخدام ألفاظ غير مسموحة. باقي الموقع — التحاليل والمحلل — شغال عادي.</p><p class="comm-note">لو ده حصل بالغلط، ابعت على <span dir="ltr">ahmednagahbadr@gmail.com</span> واكتب كود حسابك <span dir="ltr">${esc((_comm.profile&&_comm.profile.shortId)||'')}</span> وتاريخ الحظر.</p></div>`;}
function genToken(n){const ch='ABCDEFGHJKLMNPQRSTUVWXYZ23456789abcdefghjkmnpqrstuvwxyz';const a=new Uint8Array(n||32);crypto.getRandomValues(a);let s='';a.forEach(b=>{s+=ch[b%ch.length];});return s;}
async function ensureShortId(uid,sid){if(!sid)return;try{const g=await fbRest('GET','shortIds/'+sid);if(g.ok&&g.j&&g.j.fields)return;await fbRest('POST','shortIds?documentId='+sid,{fields:fbFieldsEnc({uid:uid})});}catch(e){}}
async function ensureCommunityUser(){const g=await fbRest('GET','communityUsers/'+_comm.uid);if(g.ok&&g.j&&g.j.fields){_comm.mod=fbDecodeDoc(g.j);return _comm.mod;}const pr=currentProfile();const now=new Date().toISOString();const data={email:String((pr&&pr.email)||'').toLowerCase(),displayName:String((_comm.profile&&_comm.profile.displayName)||'عضو').slice(0,40),strikes:0,banned:false,bannedAt:null,banReason:'',blockedUntil:null,lastOffenseAt:null,lastOffenseKind:'',hourCount:0,dayCount:0,hourWindowStart:null,dayWindowStart:null,lastPostAt:null,createdAt:fbTs(now),updatedAt:fbTs(now)};const c=await fbRest('PATCH','communityUsers/'+_comm.uid,{fields:fbFieldsEnc(data)});_comm.mod=c.ok?Object.assign({},data,{createdAt:now,updatedAt:now}):null;return _comm.mod;}
function tsWrite(path,paths){return {transform:{document:fbDocName(path),fieldTransforms:paths.map(p=>({fieldPath:p,setToServerValue:'REQUEST_TIME'}))}};}
async function applyStrike(wordHit,body,cid){const old=_comm.mod||{};const strikes=(old.strikes||0)+1;const permanent=strikes>=3;const days=strikes===1?3:7;const now=new Date();const nowIso=now.toISOString();const blockedIso=permanent?null:new Date(now.getTime()+days*86400000).toISOString();const fields={strikes:strikes,lastOffenseAt:fbTs(nowIso),lastOffenseKind:'word',updatedAt:fbTs(nowIso),banned:permanent,blockedUntil:permanent?null:fbTs(blockedIso),bannedAt:permanent?fbTs(nowIso):(old.bannedAt?fbTs(old.bannedAt):null),banReason:permanent?'repeat-profanity':(old.banReason||'')};const tr=['lastOffenseAt'];if(permanent)tr.push('bannedAt');const writes=[{update:{name:fbDocName('communityUsers/'+_comm.uid),fields:fbFieldsEnc(fields)},updateMask:{fieldPaths:Object.keys(fields)}}];writes.push(tsWrite('communityUsers/'+_comm.uid,tr));const logId='lg'+now.getTime().toString(36)+Math.random().toString(36).slice(2,8);writes.push({update:{name:fbDocName('moderationLog/'+logId),fields:fbFieldsEnc({uid:_comm.uid,email:String((currentProfile()||{}).email||'').toLowerCase(),kind:'word',word:String(wordHit).slice(0,80),text:String(body).slice(0,1000),cid:cid,strike:strikes,action:permanent?'ban':'block',createdAt:fbTs(nowIso)})}});writes.push(tsWrite('moderationLog/'+logId,['createdAt']));if(permanent){const em=String((currentProfile()||{}).email||'').toLowerCase();writes.push({update:{name:fbDocName('bans/'+em),fields:fbFieldsEnc({email:em,uid:_comm.uid,offenseCount:strikes,firstBannedAt:fbTs(nowIso),reason:'repeat-profanity'})}});writes.push(tsWrite('bans/'+em,['firstBannedAt']));}const res=await fbCommit(writes);_comm.mod=Object.assign({},old,fields,{lastOffenseAt:nowIso,bannedAt:permanent?nowIso:(old.bannedAt||null),blockedUntil:blockedIso});if(permanent)renderBannedGate();else showBlockBanner(blockedIso);return res;}
function computeRate(nowMs){const st=_comm.mod||{};const rateErr='استنى شوية قبل ما تنشر تاني — رسالة كل 20 ثانية، و10 في الساعة.';if(st.lastPostAt&&nowMs-new Date(st.lastPostAt).getTime()<20000)return{err:rateErr};const hActive=!!(st.hourWindowStart&&(nowMs-new Date(st.hourWindowStart).getTime()<3600000));const dActive=!!(st.dayWindowStart&&(nowMs-new Date(st.dayWindowStart).getTime()<86400000));const hc=hActive?(st.hourCount||0)+1:1;const dc=dActive?(st.dayCount||0)+1:1;if(hc>10||dc>30)return{err:rateErr};const nowIso=new Date(nowMs).toISOString();const fields={lastPostAt:fbTs(nowIso),hourCount:hc,dayCount:dc,hourWindowStart:fbTs(hActive?st.hourWindowStart:nowIso),dayWindowStart:fbTs(dActive?st.dayWindowStart:nowIso),updatedAt:fbTs(nowIso)};const tr=['lastPostAt'];if(!hActive)tr.push('hourWindowStart');if(!dActive)tr.push('dayWindowStart');return{fields:fields,transformPaths:tr};}
function startCommPolling(){stopCommPolling();window.__chatTimer=setInterval(()=>{if(document.hidden)return;if(!location.hash.startsWith('#community'))return;loadCommunityMessages(_comm.current);},120000);}
function stopCommPolling(){if(window.__chatTimer){clearInterval(window.__chatTimer);window.__chatTimer=null;}}
let _visBound=false;function bindVisibilityOnce(){if(_visBound)return;_visBound=true;document.addEventListener('visibilitychange',()=>{if(!document.hidden&&location.hash.startsWith('#community')&&_comm.uid)loadCommunityMessages(_comm.current,{full:true});});}
async function setCommunityInviteToken(c){const token=genToken(32);const data=Object.assign({},c);delete data._id;data.inviteToken=token;const r=await fbRest('PATCH','communities/'+c._id,{fields:fbFieldsEnc(data)});if(!r.ok)return null;c.inviteToken=token;const now=new Date();const ir=await fbRest('POST','invites?documentId='+token,{fields:fbFieldsEnc({createdBy:_comm.uid,cid:c._id,communityName:String(c.name||'').slice(0,80),createdAt:fbTs(now.toISOString()),expiresAt:fbTs(new Date(now.getTime()+7*86400000).toISOString()),maxUses:20,uses:0,usedBy:[]})});return ir.ok?token:null;}
async function reportMessage(mid){const msg=_comm.messages.find(m=>m._id===mid);if(!msg)return;if(!confirm('إرسال بلاغ عن الرسالة دي؟'))return;const choice=prompt('سبب البلاغ:\n1 لفظ غير لائق\n2 سبام\n3 مضايقة\n4 معلومة طبية خطرة','1');if(choice===null)return;const reasons={'1':'profanity','2':'spam','3':'harassment','4':'bad-medical-advice'};const reason=reasons[String(choice).trim()]||'other';const rid='r'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);const data={reporterUid:_comm.uid,status:'open',messageId:mid,cid:_comm.current,messageAuthorUid:msg.authorUid||'',reason:reason,note:'',createdAt:fbTs(new Date().toISOString())};const r=await fbRest('POST','reports?documentId='+rid,{fields:fbFieldsEnc(data)});commError(r.ok?'تم إرسال البلاغ — شكرًا.':'تعذّر إرسال البلاغ دلوقتي — جرّب تاني.');}
function commMsgHTML(m,isReply){
  const mine=m.authorUid===_comm.uid;
  const name=(m.authorName||'عضو')+(mine?' (أنت)':'');
  const initial=String(m.authorName||'ع').trim().charAt(0)||'ع';
  let actions='';
  if(!isReply) actions+=`<button class="btn-comm-act" type="button" data-reply="${m._id}">↩ رد</button>`;
  if(mine) actions+=`<button class="btn-comm-act" type="button" data-msg-edit="${m._id}">تعديل</button><button class="btn-comm-act danger" type="button" data-msg-del="${m._id}">حذف</button>`;
  else if(isSiteOwner()||isCommunityOwner(m.communityId||_comm.current)) actions+=`<button class="btn-comm-act danger" type="button" data-msg-del="${m._id}" title="حذف الرسالة">حذف</button>`;
  if(!mine&&m.status!=='removed') actions+=`<button class="btn-comm-act" type="button" data-msg-report="${m._id}">⚠ بلّغ</button>`;
  const editBox=_comm.editing===m._id?`<div style="margin-top:10px"><textarea class="note-edit" id="editMsgText" rows="3" maxlength="1000">${esc(m.body)}</textarea><div class="note-actions"><button class="btn btn-small" type="button" data-msg-save="${m._id}">حفظ التعديل</button><button class="btn btn-ghost btn-small" type="button" data-msg-cancel>إلغاء</button></div></div>`:'';
  return `<div class="chat-msg ${isReply?'reply':''} ${mine?'mine':''}" data-mid="${m._id}"><div class="avatar-sm" aria-hidden="true">${esc(initial)}</div><div class="chat-body">${isReply?'<div class="chat-reply-label">↩ رد على رسالة</div>':''}<div class="chat-head"><strong class="chat-name${mine?' mine':''}">${esc(name)}</strong><span class="chat-time">${fmtDateTime(m.createdAt)}</span></div><p class="chat-text">${m.status==='removed'?'<span class="chat-removed">الرسالة دي اتشالت من الإشراف.</span>':esc(m.body).replace(/\n/g,'<br>')}</p><div class="chat-actions">${actions}</div>${editBox}</div></div>`;
}
function commListHTML(msgs){
  if(!msgs.length) return '<div class="block empty">لسه مفيش رسائل هنا — اكتب أول رسالة أو سؤال تحت.</div>';
  const tops=msgs.filter(m=>!m.replyTo);
  const replies={}; msgs.filter(m=>m.replyTo).forEach(m=>{(replies[m.replyTo]=replies[m.replyTo]||[]).push(m);});
  let out='';
  tops.forEach(m=>{ out+=commMsgHTML(m,false); (replies[m._id]||[]).forEach(r=>{out+=commMsgHTML(r,true);}); });
  msgs.filter(m=>m.replyTo&&!tops.find(x=>x._id===m.replyTo)).forEach(m=>{out+=commMsgHTML(m,true);});
  return out;
}
function commBoxFor(cid){ return document.getElementById(cid==='main'?'commMessagesMain':'commMessagesPriv'); }
async function loadCommunityMessages(cid,opts){
  const box=commBoxFor(cid); if(!box) return;
  const full=!!(opts&&opts.full)||_comm.loadedCid!==cid;
  if(full){
    const g=await fbRest('GET','communities/'+cid);
    if(g.ok&&g.j&&g.j.fields){const comm=fbDecodeDoc(g.j); comm._id=cid; if(cid==='main')_comm.main=comm; else{const ix=_comm.communities.findIndex(x=>x._id===cid); if(ix>=0)_comm.communities[ix]=comm;}}
  }
  const since=commSince(cid);
  const last=full?null:_seen[cid];
  let lo=null;
  if(last) lo={op:'GREATER_THAN',val:last};
  else if(since) lo={op:'GREATER_THAN_OR_EQUAL',val:String(since)};
  const sq={from:[{collectionId:'messages'}],orderBy:[{field:{fieldPath:'createdAt'},direction:'DESCENDING'}],limit:full||!last?20:30};
  if(lo) sq.where={fieldFilter:{field:{fieldPath:'createdAt'},op:lo.op,value:{stringValue:lo.val}}};
  const res=await fbRunQueryAt('communities/'+cid,sq);
  if(full&&(!res.ok||!res.docs||!res.docs.length)&&!_comm.messages.length){box.innerHTML='<div class="block empty">تعذّر تحميل رسائل المجتمع دلوقتي — جرّب التحديث.</div>';return;}
  let fresh=(res.docs||[]).filter(m=>m&&m._id);
  fresh.reverse();
  if(since) fresh=fresh.filter(m=>String(m.createdAt||'')>=String(since));
  if(full||!last||_comm.loadedCid!==cid){_comm.messages=fresh;}
  else{const have={}; _comm.messages.forEach(m=>{have[m._id]=1;}); fresh.forEach(m=>{if(!have[m._id])_comm.messages.push(m);});}
  _comm.loadedCid=cid;
  if(_comm.messages.length)_seen[cid]=_comm.messages[_comm.messages.length-1].createdAt||_seen[cid]||'';
  box.innerHTML=commListHTML(_comm.messages);
  box.scrollTop=box.scrollHeight;
}
function updateReplyLabels(){
  const cur=_comm.messages.find(m=>m._id===_comm.replyTo);
  const txt=_comm.replyTo?('الرد على: '+String((cur&&cur.body)||'').slice(0,60)+(cur&&String(cur.body).length>60?'…':'')):'';
  ['main','priv'].forEach(k=>{
    const el=document.getElementById(k==='main'?'replyLabelMain':'replyLabelPriv');
    if(el) el.innerHTML=_comm.replyTo?('<span>'+esc(txt)+' <button class="btn btn-ghost btn-small" type="button" data-reply-cancel>إلغاء الرد</button></span>'):'';
  });
}
async function postCommunityMessage(cid){
  const suffix=cid==='main'?'Main':'Priv';
  const ta=document.getElementById('commText'+suffix);
  if(!ta||ta.disabled) return;
  const text=ta.value.trim(); if(!text) return;
  if(_comm.mod&&_comm.mod.banned){renderBannedGate();return;}
  if(_comm.mod&&_comm.mod.blockedUntil&&new Date(_comm.mod.blockedUntil).getTime()>Date.now()){showBlockBanner(_comm.mod.blockedUntil);commError('تم إيقاف النشر عن حسابك مؤقتًا.');return;}
  if(text.length>MOD_MAX){commError('الرسالة طويلة — الحد 1000 حرف.');return;}
  if(window.LMFilter&&LMFilter.hit(text,_filterPrepared())){
    commError('الرسالة فيها لفظ غير مسموح في المجتمع. عدّلها وجرّب تاني.');
    await applyStrike(LMFilter.hit(text,_filterPrepared()),text,cid);
    if(!(_comm.mod&&_comm.mod.banned)) commError('تم إيقاف النشر عن حسابك مؤقتًا.');
    return;
  }
  if(!_comm.mod){await ensureCommunityUser();}
  const rate=computeRate(Date.now());
  if(rate.err){commError(rate.err);return;}
  const comm=cid==='main'?_comm.main:_comm.communities.find(c=>c._id===cid);
  const mid='m'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
  const nowIso=new Date().toISOString();
  const data={communityId:cid,commPrivate:cid!=='main',memberUids:(comm&&comm.memberUids)||[_comm.uid],authorUid:_comm.uid,authorName:((_comm.profile&&_comm.profile.displayName)||'عضو'),anonymous:false,body:text,replyTo:_comm.replyTo||null,status:'visible',reportCount:0,createdAt:nowIso,updatedAt:nowIso};
  const btn=ta.form?ta.form.querySelector('button[type=submit]'):null;
  if(btn)btn.disabled=true;
  try{
    const writes=[
      {update:{name:fbDocName('communities/'+cid+'/messages/'+mid),fields:fbFieldsEnc(data)}},
      {update:{name:fbDocName('communityUsers/'+_comm.uid),fields:fbFieldsEnc(rate.fields)},updateMask:{fieldPaths:Object.keys(rate.fields)}},
      tsWrite('communityUsers/'+_comm.uid,rate.transformPaths)
    ];
    const res=await fbCommit(writes);
    if(res.ok){
      _comm.mod=Object.assign({},_comm.mod||{},{lastPostAt:nowIso,hourCount:rate.fields.hourCount,dayCount:rate.fields.dayCount,hourWindowStart:rate.fields.hourWindowStart.__lmts,dayWindowStart:rate.fields.dayWindowStart.__lmts,updatedAt:nowIso});
      ta.value=''; _comm.replyTo=null; updateReplyLabels(); updateCharCounts();
      await loadCommunityMessages(cid,{full:true});
    }else{
      commError('تعذّر النشر دلوقتي — جرّب تاني.');
    }
  }finally{ if(btn)btn.disabled=false; }
}
function updateCharCounts(){
  [['commTextMain','commCountMain'],['commTextPriv','commCountPriv']].forEach(pair=>{
    const t=document.getElementById(pair[0]),c=document.getElementById(pair[1]);
    if(c&&t)c.textContent=t.value.length+'/1000';
  });
}
function commCardHTML(c){
  const owner=c.ownerUid===_comm.uid;
  return `<div class="block comm-card"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><div><strong>${esc(c.name)}</strong><div class="note-date">${(c.memberUids||[]).length} عضو${owner?' · أنت المنشئ':''}</div></div><div class="note-actions" style="margin-top:0"><button class="btn btn-small" type="button" data-comm-open="${c._id}">فتح الشات</button><button class="btn btn-ghost btn-small" type="button" data-copy-invite="${c._id}">نسخ لينك الدعوة</button>${owner?`<button class="btn btn-ghost btn-small" type="button" data-regen-invite="${c._id}">لينك دعوة جديد</button><button class="btn btn-ghost btn-small danger" type="button" data-comm-del="${c._id}">حذف المجتمع</button>`:''}</div></div>${owner?`<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><input id="addInput-${c._id}" type="text" placeholder="ID العضو بالصيغة LM-XXXXXX" dir="ltr" aria-label="ID العضو" style="flex:1;min-width:210px;padding:10px 12px;border:1px solid var(--line);border-radius:10px;font:inherit"><button class="btn btn-ghost btn-small" type="button" data-add-search="${c._id}">إضافة بالـID</button></div><div id="addResults-${c._id}"></div>`:''}</div>`;
}
function renderCommunitiesList(){
  const box=document.getElementById('myCommunitiesList'); if(!box) return;
  const invites=(_comm.invites||[]).map(iv=>`<div class="comm-invite-card"><h3>✉ دعوة للانضمام إلى «${esc(iv.comm.name)}»</h3><p>منشئ المجتمع ضافك — اقبل الدعوة عشان تظهر في مجتمعاتك الخاصة وتقدر تشارك في الشات.</p><div class="note-actions"><button class="btn btn-small" type="button" data-accept-invite="${iv.communityId}">قبول والانضمام</button></div></div>`).join('');
  box.innerHTML=invites+(_comm.communities.length?_comm.communities.map(commCardHTML).join(''):'<div class="block empty">لسه ما عملتش مجتمع خاص — اعمل واحد من الفورم اللي فوق، أو انضم بلينك دعوة من صديق.</div>');
}
async function addCommunityToMyProfile(cid,joinedAtIso){
  if(!_comm.profile) return;
  const ids=_comm.profile.communityIds||[];
  const joinedMap=Object.assign({},_comm.profile.communityJoinedAt||{});
  if(!joinedMap[cid]) joinedMap[cid]=joinedAtIso||new Date().toISOString();
  if(ids.includes(cid)&&_comm.profile.communityJoinedAt&&_comm.profile.communityJoinedAt[cid]) return;
  const data=Object.assign({},_comm.profile,{communityIds:ids.includes(cid)?ids:[...ids,cid],communityJoinedAt:joinedMap,updatedAt:new Date().toISOString()});
  const r=await fbRest('PATCH','publicProfiles/'+_comm.uid,{fields:fbFieldsEnc(data)});
  if(r.ok) _comm.profile=data;
}
async function createPrivateCommunity(name){
  const nm=String(name||'').trim(); if(!nm) return;
  const jmsg=document.getElementById('commJoinMsg');
  if(nm.length<2||nm.length>40){if(jmsg)jmsg.textContent='اسم المجتمع من حرفين لـ40 حرف.';return;}
  if(window.LMFilter&&LMFilter.hit(nm,_filterPrepared())){if(jmsg)jmsg.textContent='الاسم فيه لفظ غير مسموح — اختار اسم تاني.';return;}
  if(_comm.mod&&_comm.mod.banned){renderBannedGate();return;}
  const cid='c'+Date.now().toString(36)+Array.from(crypto.getRandomValues(new Uint8Array(8))).map(b=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b%32]).join('');
  const data={name:nm,ownerUid:_comm.uid,isPrivate:true,memberUids:[_comm.uid],createdAt:new Date().toISOString()};
  const r=await fbRest('POST','communities?documentId='+cid,{fields:fbFieldsEnc(data)});
  if(!r.ok){if(jmsg)jmsg.textContent='تعذّر إنشاء المجتمع دلوقتي — جرّب تاني.';return;}
  data._id=cid; _comm.communities=[data,..._comm.communities];
  await setCommunityInviteToken(data);
  await addCommunityToMyProfile(cid,data.createdAt);
  renderCommunitiesList();
}
function switchCommTab(which){
  const mainP=document.getElementById('commMainPanel'), privP=document.getElementById('commPrivatePanel');
  if(mainP) mainP.hidden=which!=='main';
  if(privP) privP.hidden=which==='main';
  document.querySelectorAll('[data-comm-tab]').forEach(b=>b.classList.toggle('on',b.dataset.commTab===which));
  _comm.current=which==='main'?'main':_comm.current;
  if(which==='main') loadCommunityMessages('main');
}
function openPrivateChat(cid){
  const c=_comm.communities.find(x=>x._id===cid); if(!c) return;
  _comm.current=cid; _comm.replyTo=null; updateReplyLabels();
  const wrap=document.getElementById('privateChatWrap'); if(wrap) wrap.hidden=false;
  const privP=document.getElementById('commPrivatePanel'); if(privP) privP.hidden=false;
  const mainP=document.getElementById('commMainPanel'); if(mainP) mainP.hidden=true;
  document.querySelectorAll('[data-comm-tab]').forEach(b=>b.classList.toggle('on',b.dataset.commTab==='private'));
  const listWrap=document.getElementById('commListWrap'); if(listWrap) listWrap.hidden=true;
  const title=document.getElementById('privateChatTitle'); if(title) title.textContent='💬 '+c.name;
  loadCommunityMessages(cid);
  if(wrap) wrap.scrollIntoView({behavior:'smooth',block:'start'});
}
async function addMemberToCommunity(targetUid,cid){
  const c=_comm.communities.find(x=>x._id===cid); if(!c) return;
  if((c.memberUids||[]).includes(targetUid)) return;
  const data=Object.assign({},c); delete data._id; data.memberUids=[...(c.memberUids||[]),targetUid];
  const r=await fbRest('PATCH','communities/'+cid,{fields:fbFieldsEnc(data)});
  if(r.ok){c.memberUids=data.memberUids; renderCommunitiesList();}
  try{await fbRest('POST','communityInvites/'+targetUid+'/items?documentId='+cid,{fields:fbFieldsEnc({communityId:cid,fromUid:_comm.uid,createdAt:new Date().toISOString()})});}catch(e){}
}
async function deleteCommunity(cid){
  const c=_comm.communities.find(x=>x._id===cid); if(!c) return;
  try{
    const res=await fbRunQueryAt('communities/'+cid,{from:[{collectionId:'messages'}],limit:300});
    for(const m of (res.docs||[])){ await fbRest('DELETE','communities/'+cid+'/messages/'+m._id); }
  }catch(e){}
  await fbRest('DELETE','communities/'+cid);
  _comm.communities=_comm.communities.filter(x=>x._id!==cid);
  const wrap=document.getElementById('privateChatWrap'); if(wrap) wrap.hidden=true;
  const listWrap=document.getElementById('commListWrap'); if(listWrap) listWrap.hidden=false;
  if(_comm.current===cid) _comm.current='main';
  renderCommunitiesList();
}
async function searchMembers(cid){
  const inp=document.getElementById('addInput-'+cid); const box=document.getElementById('addResults-'+cid);
  if(!inp||!box) return;
  const q=inp.value.trim().toUpperCase(); if(!q){box.innerHTML='';return;}
  if(!/^LM-[A-Z0-9]{6}$/.test(q)){box.innerHTML='<p class="note-empty" style="margin-top:8px">اكتب الـID الكامل بالصيغة <span dir="ltr">LM-XXXXXX</span> — البحث بالاسم اتقفل لحماية خصوصية الأعضاء.</p>';return;}
  const lk=await fbRest('GET','shortIds/'+q);
  if(!lk.ok||!lk.j||!lk.j.fields){box.innerHTML='<p class="note-empty" style="margin-top:8px">مفيش عضو بالـID ده — تأكد من الصيغة <span dir="ltr">LM-XXXXXX</span>.</p>';return;}
  const uid=fbDecodeDoc(lk.j).uid;
  const c=_comm.communities.find(x=>x._id===cid);
  if(uid===_comm.uid||(c&&(c.memberUids||[]).includes(uid))){box.innerHTML='<p class="note-empty" style="margin-top:8px">العضو ده موجود أصلًا في المجتمع.</p>';return;}
  const gp=await fbRest('GET','publicProfiles/'+uid);
  const prof=(gp.ok&&gp.j&&gp.j.fields)?fbDecodeDoc(gp.j):{};
  box.innerHTML=`<div class="note-item" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-top:8px"><div><strong>${esc(prof.displayName||'عضو')}</strong> <span class="chip chip-general" dir="ltr">${esc(prof.shortId||q)}</span></div><button class="btn btn-small" type="button" data-add-member="${uid}" data-cid="${cid}">إضافة للمجتمع</button></div>`;
}
async function copyTextToClipboard(txt,btn){
  try{await navigator.clipboard.writeText(txt);}catch(e){const ta=document.createElement('textarea'); ta.value=txt; document.body.appendChild(ta); ta.select(); try{document.execCommand('copy');}catch(_){} ta.remove();}
  if(btn){const old=btn.textContent; btn.textContent='اتنسخ ✓'; setTimeout(()=>{btn.textContent=old;},1600);}
}
async function handleJoinLink(param){
  const msg=document.getElementById('commJoinMsg');
  const fail=t=>{if(msg)msg.textContent=t;};
  const EXPIRED='انتهت صلاحية لينك الدعوة — اطلب من صاحب المجتمع لينك جديد.';
  try{
    const token=String(param||'').trim();
    if(!token||token.includes('.')){fail(EXPIRED);return;}
    const gi=await fbRest('GET','invites/'+token);
    if(!gi.ok||!gi.j||!gi.j.fields){fail(EXPIRED);return;}
    const inv=fbDecodeDoc(gi.j); const cid=inv.cid;
    const gc=await fbRest('GET','communities/'+cid);
    if(!gc.ok||!gc.j||!gc.j.fields){fail(EXPIRED);return;}
    const comm=fbDecodeDoc(gc.j); comm._id=cid;
    const already=(comm.memberUids||[]).includes(_comm.uid);
    const expired=!inv.expiresAt||new Date(inv.expiresAt).getTime()<=Date.now()||(inv.uses||0)>=(inv.maxUses||20)||(inv.usedBy||[]).includes(_comm.uid);
    if(expired&&!already){fail(EXPIRED);return;}
    if(!already){
      const writes=[
        {update:{name:fbDocName('communities/'+cid),fields:fbFieldsEnc({memberUids:[...(comm.memberUids||[]),_comm.uid],lastJoin:{uid:_comm.uid,token:token}})},updateMask:{fieldPaths:['memberUids','lastJoin']}},
        {update:{name:fbDocName('invites/'+token),fields:fbFieldsEnc({uses:(inv.uses||0)+1,usedBy:[...(inv.usedBy||[]),_comm.uid]})},updateMask:{fieldPaths:['uses','usedBy']}}
      ];
      const res=await fbCommit(writes);
      if(!res.ok){fail(EXPIRED);return;}
      comm.memberUids=[...(comm.memberUids||[]),_comm.uid];
    }
    const ix=_comm.communities.findIndex(x=>x._id===cid);
    if(ix>=0)_comm.communities[ix]=comm; else _comm.communities=[comm,..._comm.communities];
    await addCommunityToMyProfile(cid);
    fail('✅ انضميت لمجتمع «'+comm.name+'»');
    renderCommunitiesList();
    try{history.replaceState(null,'','#community');}catch(e){}
    openPrivateChat(cid);
  }catch(e){}
}
function renderCommunityGate(kind){
  const el=document.getElementById('communityApp'); if(!el) return;
  let head='💬 المجتمع محتاج حساب موثّق', body='', actions='';
  if(kind==='need-gmail'){
    body='المجتمع هنا متاح فقط لمن دخل بحساب جيميل (Google)، أو أكّد ملكية إيميله. حسابك الحالي (إيميل ورمز مزامنة) لا يكفي وحده للمجتمع — إما ادخل بجوجل من نافذة الدخول، أو أكّد إيميلك: هنبعتلك لينك تأكيد على إيميلك، افتحه وهتدخل المجتمع مباشرة.';
    actions='<p><button class="btn" type="button" data-send-verify>✉ ابعتلي لينك التأكيد على إيميلي</button> <button class="btn btn-ghost" type="button" data-open-auth>الدخول بجوجل / بالإيميل</button></p><p id="verifyMsg" style="font-weight:800;color:var(--teal)"></p>';
  }else if(kind==='relogin'){
    body='جلستك السحابية انتهت على الجهاز ده — ادخل تاني بالإيميل والرمز أو بجوجل عشان تكمل في المجتمع.';
    actions='<p><button class="btn" type="button" data-open-auth>دخول / إنشاء حساب</button> <a class="btn btn-ghost" href="#myhub">فتح قائمتي</a></p>';
  }else{
    body='المجتمع لأي حد سجّل حساب على الموقع. فعّل حسابك السحابي مرة واحدة (من قائمتي ← تفعيل المزامنة برمز، أو الدخول بجوجل)، وبعدها هتقدر تنشر وتسأل وترد وتعمل مجتمعات خاصة.';
    actions='<p><button class="btn" type="button" data-open-auth>دخول / إنشاء حساب</button> <a class="btn btn-ghost" href="#myhub">فتح قائمتي</a></p>';
  }
  el.innerHTML=`<div class="block" style="text-align:center"><h2>${head}</h2><p>${body}</p>${actions}</div>`;
}
async function initCommunity(){
  const auth=await ensureCommunityAuth();
  if(!auth.ok){ renderCommunityGate(auth.msg==='relogin'?'relogin':auth.msg==='need-gmail'?'need-gmail':''); return false; }
  _comm.uid=auth.uid;
  _comm.profile=await ensurePublicProfile(auth.uid);
  if(!_comm.profile){ renderCommunityGate(true); return false; }
  await ensureShortId(auth.uid,_comm.profile.shortId);
  _comm.mod=await ensureCommunityUser();
  await loadModConfig();
  if(_comm.mod&&_comm.mod.banned){renderBannedGate();return false;}
  _comm.main=await ensureMainCommunity(auth.uid);
  _comm.communities=[]; _comm.invites=[];
  for(const cid of ((_comm.profile&&_comm.profile.communityIds)||[])){
    const g=await fbRest('GET','communities/'+cid);
    if(g.ok&&g.j&&g.j.fields){const cc=fbDecodeDoc(g.j); cc._id=cid; if(cc.isPrivate===true&&cid!=='main'&&(cc.memberUids||[]).includes(_comm.uid)) _comm.communities.push(cc);}
  }
  for(const cc of _comm.communities){ if(cc.ownerUid===_comm.uid&&!cc.inviteToken){ try{await setCommunityInviteToken(cc);}catch(e){} } }
  try{
    const inv=await fbRest('GET','communityInvites/'+_comm.uid+'/items?pageSize=50');
    const invDocs=(inv.ok&&inv.j&&inv.j.documents)?inv.j.documents:[];
    for(const d of invDocs){
      const o=fbDecodeDoc(d); const cid=(d.name||'').split('/').pop();
      if(!o||_comm.communities.find(x=>x._id===cid)) continue;
      const g=await fbRest('GET','communities/'+cid);
      if(g.ok&&g.j&&g.j.fields){const cc=fbDecodeDoc(g.j); cc._id=cid; if((cc.memberUids||[]).includes(_comm.uid)){_comm.communities.push(cc); _comm.invites.push({communityId:cid,comm:cc,fromUid:o.fromUid,createdAt:o.createdAt});}}
    }
  }catch(e){}
  const el=document.getElementById('communityApp'); if(!el) return false;
  const anonDef=!!_comm.profile.anonymousDefault;
  el.innerHTML=`
    <div class="comm-card profile-card">
      <div class="comm-avatar" aria-hidden="true">${esc(String(_comm.profile.displayName||'ع').trim().charAt(0).toUpperCase())}</div>
      <div class="comm-profile-info">
        <label for="commDisplayName" style="font-weight:800">اسمك في المجتمع</label>
        <input id="commDisplayName" type="text" value="${esc(_comm.profile.displayName||'')}" style="width:100%;padding:10px 12px;border:1px solid var(--line);border-radius:10px;font:inherit;margin-top:6px">
        <div class="comm-profile-action"><button class="btn btn-ghost btn-small" type="button" id="commSaveProfile">حفظ بياناتي</button><span class="chip chip-test" dir="ltr">ID: ${esc(_comm.profile.shortId||'')}</span><button class="btn btn-ghost btn-small" type="button" data-copy-comm="${esc(_comm.profile.shortId||'')}">نسخ الـID</button></div>
        <p class="comm-note">ابعت الـID ده لصحابك عشان يضيفوك في مجتمعاتهم الخاصة، أو ضيفهم بنفس الـID من مجتمعك. الرسائل بتتراجع آليًا، والرسائل المخالفة بتتحفظ للمراجعة.</p>
      </div>
    </div>
    <div id="commJoinMsg" style="font-weight:800;color:var(--green);margin-bottom:8px"></div>
    <div id="commModBanner"></div>
    ${isSiteOwner()?'<p style="margin:0 0 10px"><a class="btn btn-ghost btn-small" href="#community-admin">🛡 إدارة المجتمع والبلاغات — ليك إنت بس</a></p>':''}
    <div class="comm-tabs">
      <button class="btn on" type="button" data-comm-tab="main">💬 المجتمع العام</button>
      <button class="btn btn-ghost" type="button" data-comm-tab="private">🔒 مجتمعاتي الخاصة</button>
    </div>
    <div id="commMainPanel">
      <div class="comm-card"><h2>المجتمع العام</h2><p style="color:var(--comm-muted)">لكل الأعضاء المسجلين — اسأل سؤال، شارك معلومة مفيدة من شغلك، ورد على غيرك.</p>
        <div id="commMessagesMain" class="chat-box"><div class="block empty">جارٍ تحميل الرسائل...</div></div>
        <form id="commFormMain" class="note-form comm-form">
          <div id="replyLabelMain" class="reply-label"></div>
          <label for="commTextMain">رسالة جديدة للمجتمع</label>
          <textarea id="commTextMain" rows="3" maxlength="1000" placeholder="اكتب سؤالك أو معلومتك هنا... مثال: لو العينة hemolyzed والبوتاسيوم عالي، بتعملوا ايه في معملكم؟"></textarea><div class="comm-char-count" id="commCountMain">0/1000</div>
          <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn-send-comm" type="submit">نشر في المجتمع</button><button class="btn-refresh-comm" type="button" data-refresh-comm>⟳ تحديث الرسائل</button></div>
        </form>
      </div>
    </div>
    <div id="commPrivatePanel" hidden>
      <div id="commListWrap">
        <form id="commCreateForm" class="comm-create"><h2>🔒 إنشاء مجتمع خاص</h2><label for="commNewName">اسم المجتمع</label><input id="commNewName" type="text" placeholder="مثال: فريق مناوبة السبت" style="width:100%;padding:10px 12px;border:1px solid var(--line);border-radius:10px;font:inherit;margin-top:6px"><div style="margin-top:10px"><button class="btn" type="submit">＋ إنشاء المجتمع</button></div><p class="note-date" style="margin-top:8px">بعد الإنشاء انسخ «لينك الدعوة» وابعه للي عايزهم، أو ضيفهم بالـID الكامل <span dir="ltr">LM-XXXXXX</span>. محدش غير الأعضاء هيشوف رسائله.</p></form>
        <div id="myCommunitiesList"></div>
      </div>
      <div id="privateChatWrap" hidden>
        <div class="comm-card"><button class="btn btn-ghost btn-small comm-back" type="button" data-comm-back>→ كل مجتمعاتي</button>
          <h2 id="privateChatTitle" class="comm-private-title"></h2>
          <div id="commMessagesPriv" class="chat-box"><div class="block empty">جارٍ تحميل الرسائل...</div></div>
          <form id="commFormPriv" class="note-form comm-form">
            <div id="replyLabelPriv" class="reply-label"></div>
            <label for="commTextPriv">رسالة في المجتمع الخاص</label>
            <textarea id="commTextPriv" rows="3" maxlength="1000" placeholder="اكتب رسالتك لأعضاء المجتمع..."></textarea><div class="comm-char-count" id="commCountPriv">0/1000</div>
            <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn-send-comm" type="submit">نشر</button><button class="btn-refresh-comm" type="button" data-refresh-comm>⟳ تحديث</button></div>
          </form>
        </div>
      </div>
    </div>`;
  document.getElementById('commSaveProfile').addEventListener('click',async()=>{
    const nm=document.getElementById('commDisplayName').value.trim()||_comm.profile.displayName;
    const jmsg=document.getElementById('commJoinMsg');
    if(nm.length<2||nm.length>40){if(jmsg){jmsg.style.color='#b42318';jmsg.textContent='الاسم من حرفين لـ40 حرف.';}return;}
    if(window.LMFilter&&LMFilter.hit(nm,_filterPrepared())){if(jmsg){jmsg.style.color='#b42318';jmsg.textContent='الاسم فيه لفظ غير مسموح — اختار اسم تاني.';}return;}
    const data=Object.assign({},_comm.profile,{displayName:nm,anonymousDefault:false,updatedAt:new Date().toISOString()});
    const r=await fbRest('PATCH','publicProfiles/'+_comm.uid,{fields:fbFieldsEnc(data)});
    if(r.ok){
      _comm.profile=data;
      if(_comm.mod){const mf={displayName:nm,updatedAt:fbTs(new Date().toISOString())};const mr=await fbPatchMask('communityUsers/'+_comm.uid,mf);if(mr.ok)_comm.mod.displayName=nm;}
      if(jmsg){jmsg.style.color='var(--green)';jmsg.textContent='اتحفظ اسمك في المجتمع ✓';}
    }else if(jmsg){jmsg.style.color='#b42318';jmsg.textContent='تعذّر حفظ الاسم دلوقتي — جرّب تاني.';}
  });
  document.getElementById('commFormMain').addEventListener('submit',e=>{e.preventDefault();postCommunityMessage('main');});
  document.getElementById('commFormPriv').addEventListener('submit',e=>{e.preventDefault();postCommunityMessage(_comm.current);});
  document.getElementById('commCreateForm').addEventListener('submit',async e=>{e.preventDefault();await createPrivateCommunity(document.getElementById('commNewName').value);document.getElementById('commNewName').value='';});
  renderCommunitiesList();
  ['commTextMain','commTextPriv'].forEach(id=>{const t=document.getElementById(id);if(t)t.addEventListener('input',updateCharCounts);});
  updateCharCounts();
  if(_comm.mod&&_comm.mod.blockedUntil&&new Date(_comm.mod.blockedUntil).getTime()>Date.now()){showBlockBanner(_comm.mod.blockedUntil);}
  await loadCommunityMessages('main',{full:true});
  bindVisibilityOnce();
  startCommPolling();
  const joinParam=parseQuery().get('join');
  if(joinParam) await handleJoinLink(joinParam);
  return true;
}
async function renderCommunityAdmin(){
  document.title='إدارة المجتمع | LabMaster';
  if(!isSiteOwner()){renderHome();setActiveNav('');return;}
  const auth=await ensureCommunityAuth();
  if(!auth.ok){renderHome();setActiveNav('');return;}
  _comm.uid=auth.uid;
  $app.innerHTML=`<section class="section"><div class="container"><div class="section-head comm-header"><h2 class="comm-title">🛡 إدارة <span>المجتمع</span></h2><p class="comm-subtitle">البلاغات المفتوحة والمحظورون وقائمة الألفاظ الممنوعة</p></div><div id="adminApp"><div class="block empty">جارٍ التحميل...</div></div></div></section>`;
  setActiveNav('community');
  await loadAdminAll();
}
async function loadAdminAll(){
  const el=document.getElementById('adminApp'); if(!el)return;
  await loadModConfig();
  let reps=[];
  const rq=await fbRunQueryAt('',{from:[{collectionId:'reports'}],where:fbWhereEq('status','open'),orderBy:[{field:{fieldPath:'createdAt'},direction:'DESCENDING'}],limit:50});
  if(rq.ok)reps=rq.docs||[];
  else{const rq2=await fbRunQueryAt('',{from:[{collectionId:'reports'}],where:fbWhereEq('status','open'),limit:50});reps=rq2.docs||[];}
  for(const rep of reps){
    try{const gm=await fbRest('GET','communities/'+rep.cid+'/messages/'+rep.messageId); rep._msg=(gm.ok&&gm.j&&gm.j.fields)?fbDecodeDoc(gm.j):null;}catch(e){rep._msg=null;}
  }
  _adminReports=reps;
  const reportedBy={};
  for(const rep of reps){const au=rep.messageAuthorUid||'';if(!au)continue;if(!reportedBy[au])reportedBy[au]={uid:au,name:'',count:0,reasons:{},last:'',mod:null};const g=reportedBy[au];g.count++;g.reasons[rep.reason||'other']=1;if(rep._msg&&rep._msg.authorName)g.name=rep._msg.authorName;if(String(rep.createdAt||'')>String(g.last||''))g.last=rep.createdAt;}
  for(const au of Object.keys(reportedBy)){try{const gm2=await fbRest('GET','communityUsers/'+au);if(gm2.ok&&gm2.j&&gm2.j.fields)reportedBy[au].mod=fbDecodeDoc(gm2.j);}catch(e){}}
  const reportedList=Object.values(reportedBy).sort((a,b)=>b.count-a.count);
  const banned=await fbRunQuery('communityUsers',fbWhereEq('banned',true),50);
  const blocked=await fbRunQuery('communityUsers',{fieldFilter:{field:{fieldPath:'blockedUntil'},op:'GREATER_THAN',value:fbValEnc(fbTs(new Date().toISOString()))}},50);
  const byId={}; [...banned,...blocked].forEach(u=>{byId[u._id]=u;});
  _adminUsers=Object.values(byId);
  const words=(_modConfig&&_modConfig.words&&_modConfig.words.ar)?_modConfig.words:(window.LM_WORDS||{ar:[],latin:[],allow:[]});
  const repHTML=reps.length?reps.map(rep=>{
    const reasonNames={profanity:'لفظ غير لائق',spam:'سبام',harassment:'مضايقة','bad-medical-advice':'معلومة طبية خطرة',other:'أخرى'};
    return `<div class="block comm-card admin-row"><div><strong>${esc(rep._msg?rep._msg.authorName||'عضو':'؟')}</strong> <span class="note-date">${esc(fmtDateTime(rep._msg?rep._msg.createdAt:rep.createdAt))} · ${esc(reasonNames[rep.reason]||rep.reason||'')}</span></div><p class="chat-text">${rep._msg?esc(rep._msg.body):'<span class="chat-removed">الرسالة اتحذفت أصلًا أو مش متاحة</span>'}</p><div class="note-actions" style="margin-top:8px">${rep._msg?`<button class="btn btn-small danger" type="button" data-admin-rep-del="${rep._id}">حذف الرسالة</button>`:''}<button class="btn btn-ghost btn-small" type="button" data-admin-rep-close="${rep._id}">تجاهل البلاغ</button><button class="btn btn-ghost btn-small danger" type="button" data-admin-rep-ban="${rep._id}">حظر الكاتب</button></div></div>`;
  }).join(''):'<div class="block empty">مفيش بلاغات مفتوحة دلوقتي ✓</div>';
  const reportedHTML=reportedList.length?reportedList.map(g=>{
    const reasonNames={profanity:'لفظ غير لائق',spam:'سبام',harassment:'مضايقة','bad-medical-advice':'معلومة طبية خطرة',other:'أخرى'};
    const reasons=Object.keys(g.reasons).map(r=>reasonNames[r]||r).join('، ');
    const mod=g.mod||{};
    return `<div class="block comm-card admin-row"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><div><strong>${esc(g.name||mod.displayName||'عضو')}</strong><div class="note-date">${esc(mod.email||'')} · بلاغات مفتوحة: ${g.count} · ${esc(reasons)}${mod.banned?' · <strong>محظور حاليًا</strong>':''}${mod.blockedUntil&&new Date(mod.blockedUntil).getTime()>Date.now()?(' · موقوف لحد '+esc(fmtDateTime(mod.blockedUntil))):''}</div></div><div class="note-actions" style="margin-top:0">${mod.banned?`<button class="btn btn-small" type="button" data-admin-unblock="${g.uid}">فك الحظر</button>`:`<button class="btn btn-small danger" type="button" data-admin-user-ban="${g.uid}">حظر العضو نهائيًا</button>`}</div></div></div>`;
  }).join(''):'<div class="block empty">مفيش أعضاء مُبلَّغ عنهم دلوقتي.</div>';
  const userHTML=_adminUsers.length?_adminUsers.map(u=>`<div class="block comm-card admin-row"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><div><strong>${esc(u.displayName||'عضو')}</strong><div class="note-date" dir="ltr" style="text-align:right">${esc(u.email||'')} · strikes: ${u.strikes||0}${u.banned?' · محظور نهائيًا':''}${u.blockedUntil?(' · لحد '+esc(fmtDateTime(u.blockedUntil))):''}</div></div><div class="note-actions" style="margin-top:0"><button class="btn btn-small" type="button" data-admin-unblock="${u._id}">فك الحظر</button>${u.email?`<button class="btn btn-ghost btn-small" type="button" data-admin-unban="${esc(u.email)}">رفع الحظر عن الإيميل</button>`:''}</div></div></div>`).join(''):'<div class="block empty">مفيش حد محظور أو موقوف دلوقتي.</div>';
  const lines=a=>(a||[]).join('\n');
  el.innerHTML=`
    <div class="comm-card"><h2>👥 الأعضاء المُبلَّغ عنهم</h2><p class="comm-note">دول الناس اللي اتعمل لهم بلاغات مفتوحة — راجع رسائلهم تحت واقرر تحظرهم ولا لأ. القسم ده ظاهر لإيميلك بس.</p>${reportedHTML}</div>
    <div class="comm-card"><h2>🚩 البلاغات المفتوحة</h2>${repHTML}</div>
    <div class="comm-card"><h2>⛔ المحظورون والموقوفون</h2>${userHTML}</div>
    <form id="adminWordsForm" class="comm-card community-form-card">
      <h2>📝 قائمة الألفاظ الممنوعة</h2>
      <p class="comm-note">كل سطر كلمة. قائمة «المسموح» بتتشال من الرسالة قبل الفحص (مصطلحات طبية زي السائل المنوي). الحفظ بيسري فورًا من غير إعادة نشر.</p>
      <label style="font-weight:800" for="adminWordsAr">عربي</label><textarea id="adminWordsAr" rows="6" class="admin-words">${esc(lines(words.ar))}</textarea>
      <label style="font-weight:800" for="adminWordsLatin">لاتيني / فرانكو</label><textarea id="adminWordsLatin" rows="5" class="admin-words">${esc(lines(words.latin))}</textarea>
      <label style="font-weight:800" for="adminWordsAllow">مسموح (استثناءات)</label><textarea id="adminWordsAllow" rows="4" class="admin-words">${esc(lines(words.allow))}</textarea>
      <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn" type="submit">حفظ القائمة</button></div>
      <p id="adminWordsMsg" style="font-weight:800;color:var(--teal);margin-top:8px"></p>
      <div style="margin-top:14px;border-top:1px solid var(--comm-border);padding-top:12px">
        <label style="font-weight:800" for="adminTrialText">جرّب جملة</label>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px"><input id="adminTrialText" type="text" placeholder="اكتب جملة للتجربة..." style="flex:1;min-width:220px;padding:10px 12px;border:1px solid var(--line);border-radius:10px;font:inherit"><button class="btn btn-ghost" type="button" id="adminTrialBtn">جرّب</button><span id="adminTrialResult" style="font-weight:900;align-self:center"></span></div>
      </div>
    </form>
    <p class="comm-note" style="text-align:center">طلبات حذف بيانات الأعضاء: <span dir="ltr">publicProfiles</span> و<span dir="ltr">communityUsers</span> ورسائل العضو و<span dir="ltr">bans</span>.</p>`;
  const form=document.getElementById('adminWordsForm');
  if(form)form.addEventListener('submit',async e=>{
    e.preventDefault();
    const split=id=>{const t=document.getElementById(id);return t?t.value.split('\n').map(s=>s.trim()).filter(Boolean):[];};
    const words2={ar:split('adminWordsAr'),latin:split('adminWordsLatin'),allow:split('adminWordsAllow')};
    const fields={words:words2,updatedAt:fbTs(new Date().toISOString()),version:2};
    const r=await fbPatchMask('config/moderation',fields);
    const m=document.getElementById('adminWordsMsg');
    if(r.ok){_filterPrep=null;await loadModConfig();if(m)m.textContent='اتحفظت القائمة ✓ وهتتطبق على الرسائل الجديدة فورًا.';}
    else if(m)m.textContent='تعذّر الحفظ دلوقتي — جرّب تاني.';
  });
  const tb=document.getElementById('adminTrialBtn');
  if(tb)tb.addEventListener('click',()=>{
    const split=id=>{const t=document.getElementById(id);return t?t.value.split('\n').map(s=>s.trim()).filter(Boolean):[];};
    const txt=(document.getElementById('adminTrialText')||{}).value||'';
    const hit=window.LMFilter?LMFilter.hit(txt,LMFilter.prepare({ar:split('adminWordsAr'),latin:split('adminWordsLatin'),allow:split('adminWordsAllow')})):null;
    const out=document.getElementById('adminTrialResult');
    if(out){out.textContent=hit?'ممنوع':'مسموح';out.style.color=hit?'#b42318':'#008069';}
  });
}
async function adminCloseReport(rep,deleteMsg){
  if(!rep)return;
  if(deleteMsg){try{await fbRest('DELETE','communities/'+rep.cid+'/messages/'+rep.messageId);}catch(e){}}
  const fields={status:'closed',resolvedAt:fbTs(new Date().toISOString()),resolvedBy:_comm.uid};
  await fbPatchMask('reports/'+rep._id,fields);
  await loadAdminAll();
}
async function adminBanUser(uid){
  const g=await fbRest('GET','communityUsers/'+uid);
  if(!g.ok||!g.j||!g.j.fields)return;
  const mod=fbDecodeDoc(g.j); const nowIso=new Date().toISOString();
  const fields={banned:true,bannedAt:fbTs(nowIso),banReason:'admin',blockedUntil:null,updatedAt:fbTs(nowIso),strikes:(mod.strikes||0)};
  await fbPatchMask('communityUsers/'+uid,fields);
  const email=String(mod.email||'').toLowerCase();
  if(email){await fbRest('POST','bans?documentId='+encodeURIComponent(email),{fields:fbFieldsEnc({email:email,uid:uid,offenseCount:mod.strikes||0,firstBannedAt:fbTs(nowIso),reason:'admin'})});}
}
async function adminUnblock(uid){
  const fields={banned:false,bannedAt:null,banReason:'',blockedUntil:null,strikes:0,updatedAt:fbTs(new Date().toISOString())};
  await fbPatchMask('communityUsers/'+uid,fields);
}
async function adminUnbanEmail(email){
  const em=String(email||'').toLowerCase(); if(!em)return;
  try{await fbRest('DELETE','bans/'+encodeURIComponent(em));}catch(e){}
  const us=await fbRunQuery('communityUsers',fbWhereEq('email',em),5);
  for(const u of us){await adminUnblock(u._id);}
}
function renderCommunity(){
  document.title='المجتمع | LabMaster';
  _comm={uid:null,profile:null,main:null,current:'main',replyTo:null,editing:null,communities:[],messages:[],mod:null,loadedCid:null,invites:[]};
  const pr=currentProfile();
  $app.innerHTML=`<section class="section"><div class="container community-app"><div class="section-head comm-header"><h2 class="comm-title">💬 مجتمع <span>LabMaster</span></h2><p class="comm-subtitle">اسأل، شارك معلومة من شغلك، ورد على زملائك باسمك مباشرة. واعمل مجتمعك الخاص وادعُ فيه اللي تختاره.</p></div><div id="communityApp"><div class="block empty">جارٍ تجهيز المجتمع...</div></div></div></section>`;
  if(!pr){ renderCommunityGate(false); return; }
  initCommunity();
}
function bookmarks(){const pr=currentProfile();return pr&&Array.isArray(pr.favorites)?pr.favorites:[]}
function isBookmarked(id){return bookmarks().includes(id)}
function refreshFavStars(){
  document.querySelectorAll('[data-fav]').forEach(b=>{const on=isBookmarked(b.dataset.fav); b.classList.toggle('on',on); b.textContent=on?'⭐':'☆';});
  document.querySelectorAll('[data-count-fav]').forEach(s=>s.textContent=bookmarks().length);
}
function toggleBookmark(id){
  if(!currentProfile()){openAuthModal();return false;}
  updateCurrent(pr=>{pr.favorites=pr.favorites.includes(id)?pr.favorites.filter(x=>x!==id):[...pr.favorites,id];});
  scheduleSync(); refreshFavStars(); return true;
}
/* ===== نوتات المستخدم: عامة أو مربوطة بتحليل ===== */
function profileNotes(){const pr=currentProfile();return pr&&Array.isArray(pr.notes)?pr.notes:[]}
function testById(id){return (typeof TESTS_ALL!=='undefined'?TESTS_ALL:[]).find(x=>x.id===id)||null}
function fmtDate(iso){try{return new Date(iso).toLocaleDateString('ar-EG',{year:'numeric',month:'short',day:'numeric'})}catch(e){return''}}
function addNote(text,testId){
  if(!currentProfile()){openAuthModal();return null;}
  const txt=String(text||'').trim(); if(!txt) return null;
  const note={id:'n'+Date.now().toString(36)+Math.random().toString(36).slice(2,7),text:txt,testId:testId||null,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};
  updateCurrent(pr=>{pr.notes=[note,...(pr.notes||[])]}); scheduleSync(); return note;
}
function deleteNote(id){updateCurrent(pr=>{pr.notes=(pr.notes||[]).filter(n=>n.id!==id)}); scheduleSync();}
function updateNoteText(id,text){const txt=String(text||'').trim(); if(!txt)return; updateCurrent(pr=>{pr.notes=(pr.notes||[]).map(n=>n.id===id?Object.assign({},n,{text:txt,updatedAt:new Date().toISOString()}):n)}); scheduleSync();}
function noteItemHTML(n,editing){
  const tt=n.testId?testById(n.testId):null;
  if(editing===n.id){
    return `<div class="note-item editing" data-note="${n.id}"><textarea class="note-edit" rows="3" aria-label="تعديل النوتة">${esc(n.text)}</textarea><div class="note-actions"><button class="btn btn-small" type="button" data-note-save="${n.id}">حفظ</button><button class="btn btn-ghost btn-small" type="button" data-note-cancel>إلغاء</button></div></div>`;
  }
  return `<div class="note-item" data-note="${n.id}"><p class="note-text">${esc(n.text)}</p><div class="note-meta">${tt?`<a class="chip chip-test" href="#test/${tt.id}">🔬 ${esc(tt.ar)}</a>`:`<span class="chip chip-general">📝 نوتة عامة</span>`}<span class="note-date">${fmtDate(n.updatedAt||n.createdAt)}</span></div><div class="note-actions"><button class="btn btn-ghost btn-small" type="button" data-note-edit="${n.id}">تعديل</button><button class="btn btn-ghost btn-small danger" type="button" data-note-del="${n.id}">حذف</button></div></div>`;
}
function refreshNotesLists(){
  document.querySelectorAll('[data-notes-list]').forEach(box=>{
    const tid=box.dataset.test;
    const list=profileNotes().filter(n=>tid==='all'?true:n.testId===tid);
    box.innerHTML=list.length?list.map(n=>noteItemHTML(n,editingNoteId)).join(''):(tid==='all'?'<div class="block empty">لسه مفيش نوتات — اكتب أول نوتة من الفورم اللي فوق.</div>':'<p class="note-empty">لسه مفيش نوتات على التحليل دا — اكتب أول واحدة تحت.</p>');
  });
  document.querySelectorAll('[data-count-notes]').forEach(s=>s.textContent=profileNotes().length);
}
function testNotesBlock(tt){
  if(!currentProfile()) return `<div class="block my-notes"><h2>📝 نوتاتي على هذا التحليل</h2><p>ادخل بالإيميل واكتب نوتاتك الخاصة بالتحليل دا (تنبيهات من شغلك، حيل للسحب، أسئلة...) — هتلاقيها هنا كل مرة تفتح الصفحة، ومش هتظهر لأي حد تاني.</p><button class="btn" type="button" data-open-auth>دخول بالإيميل</button></div>`;
  const mine=profileNotes().filter(n=>n.testId===tt.id);
  return `<div class="block my-notes"><h2>📝 نوتاتي على هذا التحليل</h2><div data-notes-list data-test="${tt.id}">${mine.length?mine.map(n=>noteItemHTML(n,editingNoteId)).join(''):'<p class="note-empty">لسه مفيش نوتات على التحليل دا — اكتب أول واحدة تحت.</p>'}</div><form id="testNoteForm" class="note-form"><label for="testNoteText">نوتة جديدة على ${esc(tt.ar)}</label><textarea id="testNoteText" rows="3" placeholder="مثال: العينة المتأخرة هنا بتعمل مشاكل... أو أي ملاحظة من شغلك فاكرها"></textarea><div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn" type="submit">＋ أضف النوتة</button><a class="btn btn-ghost" href="#myhub">كل نوتاتي ومفضلتي</a></div></form></div>`;
}

/* ================= قائمتي: المفضلة + النوتات ================= */
function renderMyHub(){
  document.title='قائمتي ونوتاتي | LabMaster';
  const pr=currentProfile();
  if(!pr){
    $app.innerHTML=`<section class="section"><div class="container">
      <div class="section-head"><h2>👤 قائمتي الخاصة</h2><p>ادخل بالإيميل مرة واحدة على الجهاز دا، وبعدها كل حاجاتك هتظهر لك تلقائيًا كل مرة تفتح الموقع بنفس الإيميل.</p></div>
      <div class="grid grid-3" style="margin-bottom:18px">
        <div class="card"><h3>⭐ قائمة مفضلة</h3><p>علّم على التحاليل المهمة بالنسبة لك بنجمة ☆ وهتتجمع في قائمة واحدة خاصة بيك.</p></div>
        <div class="card"><h3>📝 نوتات على التحاليل</h3><p>اكتب ملاحظاتك على أي تحليل — هتظهر جوه صفحة التحليل نفسه كل مرة تفتحه.</p></div>
        <div class="card"><h3>📝 نوتات عامة</h3><p>ونوتات عامة لأي حاجة تانية عايز تفتكرها، وتقدر تربط أي نوتة بتحليل من القائمة.</p></div>
      </div>
      <div class="block" style="text-align:center"><h2>لسه ما دخلتش</h2><p>دخول سريع بالإيميل — من غير باسورد ولا خطوات.</p><button class="btn" type="button" data-open-auth>دخول بالإيميل</button></div>
    </div></section>`;
    return;
  }
  const favs=(pr.favorites||[]).map(testById).filter(Boolean);
  const notes=profileNotes();
  const analyses=profileAnalyses();
  const opts=(typeof TESTS_ALL!=='undefined'?TESTS_ALL:[]).map(x=>`<option value="${x.id}">${esc(x.ar)} (${esc(x.abbr)})</option>`).join('');
  $app.innerHTML=`<section class="section"><div class="container">
    <div class="section-head"><h2>👤 قائمتي الخاصة</h2><p>دي حاجاتك لوحدك يا ${esc(pr.name||'')} — المفضلة والنوتات المرتبطة بإيميلك على الجهاز دا.</p></div>
    <div class="block profile-card">
      <div class="avatar" aria-hidden="true">${esc((pr.name||pr.email||'?').trim().charAt(0).toUpperCase())}</div>
      <div><strong>${esc(pr.name||pr.email)}</strong><div dir="ltr" style="text-align:right">${esc(pr.email)}</div><div class="note-date">عضوية من ${fmtDate(pr.createdAt)} · <span data-count-fav>${favs.length}</span> في المفضلة · <span data-count-notes>${notes.length}</span> نوتة · <span data-count-analyses>${analyses.length}</span> تحليل محفوظ</div></div>
      <button class="btn btn-ghost" id="logoutBtn" type="button">تسجيل الخروج</button>
    </div>
    ${syncCardHTML(pr)}
    <div class="section-head" style="margin-top:6px"><h2 style="font-size:26px">⭐ تحاليلي المفضلة</h2></div>
    ${favs.length?`<div class="grid grid-3">${favs.map(testCard).join('')}</div>`:`<div class="block empty"><p>لسه مفيش تحاليل مفضلة — دوس ☆ على أي تحليل وهييجي هنا.</p><p><a class="btn" href="#tests">تصفح كل التحاليل</a></p></div>`}
    <div class="section-head" style="margin-top:26px"><h2 style="font-size:26px">📝 نوتاتي</h2><p>نوتة عامة أو مربوطة بتحليل معين — المربوطة هتظهر جوه صفحة التحليل نفسه.</p></div>
    <form id="hubNoteForm" class="block note-form">
      <label for="hubNoteText">نوتة جديدة</label>
      <textarea id="hubNoteText" rows="3" placeholder="اكتب ملاحظتك... مثال: راجع شروط سحب الـPT قبل المناوبة الجاية"></textarea>
      <label for="hubNoteTest" style="margin-top:10px">ربط بتحليل (اختياري)</label>
      <select id="hubNoteTest"><option value="">بدون ربط — نوتة عامة</option>${opts}</select>
      <div style="margin-top:10px"><button class="btn" type="submit">＋ أضف النوتة</button></div>
    </form>
    <div data-notes-list data-test="all">${notes.length?notes.map(n=>noteItemHTML(n,editingNoteId)).join(''):'<div class="block empty">لسه مفيش نوتات — اكتب أول نوتة من الفورم اللي فوق.</div>'}</div>
    <div class="section-head" style="margin-top:26px"><h2 style="font-size:26px">🧪 تحليلاتي المحفوظة</h2><p>تحاليل المحلل التحليلي اللي حفظتها بأسمائها — افتح أي واحد فيرجع بنتائجه وحالة المريض كما حفظته، أو احذفه. دي قائمة مستقلة، لا هي نوتات ولا مفضلة.</p></div>
    <div data-analyses-list>${analyses.length?analyses.map(analysisCardHTML).join(''):'<div class="block empty"><p>لسه ما حفظتش أي تحليل — من صفحة «قراءة النتائج» حلّل النتائج الأول، وبعدين احفظ التحليل باسمك من زرار الحفظ تحت التقرير.</p><p><a class="btn" href="#results">افتح المحلل التحليلي</a></p></div>'}</div>
  </div></section>`;
  document.getElementById('logoutBtn').addEventListener('click',()=>{logout();router();});
  const sef=document.getElementById('syncEnableForm');
  if(sef) sef.addEventListener('submit',async e=>{
    e.preventDefault();
    const p1=document.getElementById('syncPinNew').value, p2=document.getElementById('syncPinNew2').value, err=document.getElementById('syncError');
    const fail=m=>{err.textContent=m;err.hidden=false;};
    if(p1.length<6) return fail('الرمز لازم يكون ٦ حروف/أرقام على الأقل — ده كلمة سر الحساب السحابي');
    if(p1!==p2) return fail('الرمزان غير متطابقين');
    setSyncStatus('جارٍ تفعيل المزامنة وتشفير بياناتك...');
    updateCurrent(p=>{p.syncEnabled=true;}); setSyncPinCache(p1);
    const r=await pushSyncNow();
    if(!r.ok) return fail('تعذّر الاتصال بسيرفر المزامنة دلوقتي — بياناتك محفوظة محليًا، جرّب «مزامنة الآن» لما النت ترجع.');
    router();
  });
  const snf=document.getElementById('syncPinNowForm');
  if(snf) snf.addEventListener('submit',async e=>{
    e.preventDefault();
    const pin=document.getElementById('syncPinNow').value;
    if(pin.length<6){setSyncStatus('اكتب رمز المزامنة كامل (٦ حروف على الأقل)');return;}
    setSyncStatus('جارٍ جلب آخر نسخة سحابية...');
    const r=await pullSyncWithPin(pin);
    if(!r.ok){setSyncStatus(r.msg==='bad-pin'?'⚠️ رمز المزامنة غلط':'⚠️ تعذّر الاتصال بسيرفر المزامنة — بياناتك المحلية بأمان');return;}
    await pushSyncNow(); router();
  });
  const sdb=document.getElementById('syncDisableBtn');
  if(sdb) sdb.addEventListener('click',()=>{updateCurrent(p=>{p.syncEnabled=false;}); setSyncPinCache(''); router();});
  if(pr.syncEnabled&&syncPinCached()&&!window.__labSyncPulled){window.__labSyncPulled=true; pullSyncWithPin(syncPinCached()).then(r=>{if(r.ok)router();}).catch(()=>{});}
  document.getElementById('hubNoteForm').addEventListener('submit',e=>{
    e.preventDefault();
    const txt=document.getElementById('hubNoteText').value;
    const sel=document.getElementById('hubNoteTest').value;
    if(addNote(txt,sel||null)){document.getElementById('hubNoteText').value='';editingNoteId=null;refreshNotesLists();}
  });
}

/* ================= PHLEBOTOMY ================= */
const DRAW_STEPS=[
 'استقبال العيان والتحقق من الهوية (اسمين/معرّفان) ومطابقة الطلب مع الأوردر والتحقق من شروط كل تحليل (صيام..).',
 'تجهيز كل الأنابيب والإبر والقطن والكحول والتورنيكيته قبل لمس العيان — لا تترك العيان وتذهب لجلب مستلزم.',
 'اغسل يديك وارتدِ القفازات (ولو العيان قريبك — القفاز دائمًا مع أي دم).',
 'اختر الوريد: Median Cubital أولًا ثم Cephalic ثم Basilic. تجنب دراع فيه محاليل وريدية أو جرح أو حرق.',
 'التورنيكيته: 5–10 سم فوق موقع السحب، وشدّها أقل من دقيقة — لا تُطِلها أبدًا (تغيّر البوتاسيوم والألبومين والكالسيوم).',
 'طهِّر بقطنة كحول 70% بحركة دائرية من الداخل للخارج واتركها تجف تمامًا (لا تنفخ عليها ولا تلمس الموقع بعدها).',
 'أدخل الإبرة بزاوية 15–30° والشطبة لأعلى، ادفع الأنابيب بالترتيب الرسمي (انظر Order of Draw بالأسفل)، واملأ كل أنبوبة لعلامتها.',
 'فك التورنيكيته فور بدء تدفق الدم (أو قبل سحب آخر أنبوبة) — لا تنتظر حتى النهاية.',
 'اسحب الإبرة، اضغط بقطنة نظيفة على الموقع 2–3 دقائق (أطول لمرضى سيولة)، وارفع الدراع. لا تثنِ الدراع أثناء الضغط (يسبب ورمًا دمويًا).',
 'اقلب كل أنبوبة فورًا عدد المرات المطلوب لمادتها (سيترات 3–4، أنابيب السيرم 5–6، هيبارين وEDTA وفلورايد 8–10) وسمِّ العينات بجانب العيان لا بعد تركه.',
 'تخلص من الإبرة في صندوق الأمان فورًا دون إعادة غطائها (لا Recap) واغسل يديك.',
 'افصل/انقل العينات في الوقت والحرارة الصحيحة، وسجل أي ملاحظة (سحب صعب، عصر دراع، نافورة، دوخة) على السيستم.',
];
function renderPhlebotomy(){
  document.title='السحب والأنابيب Phlebotomy | LabMaster';
  const doneKey='labmaster_drawcheck';
  let done=new Set(JSON.parse(localStorage.getItem(doneKey)||'[]'));
  $app.innerHTML=`
  <section class="detail-hero"><div class="container">
    <div class="breadcrumb"><a href="#home">الرئيسية</a> ← السحب والأنابيب</div>
    <h1>🩸 السحب الوريدي والأنابيب <span class="en">Phlebotomy Masterclass</span></h1>
    <p style="color:#cfe8ec;max-width:800px">أهم مهارة في المعمل كله: أغلب أخطاء النتائج (حتى 70% منها) تحدث قبل التحليل — في السحب والنقل والتخزين. اتقن هذه الصفحة وستتجنب معظمها.</p>
  </div></section>
  <section class="section" style="padding-top:28px"><div class="container">

    <div class="two-col">
      <div class="img-frame"><img loading="lazy" src="assets/images/tubes-butterfly.webp" alt="طقم سحب دم Vacutainer بإبرة فراشة وحامل أنبوبة" style="width:100%;height:100%;object-fit:cover;object-position:center 45%;min-height:260px" onerror="this.style.display='none'"><p class="caption">طقم سحب الدم Vacutainer: إبرة فراشة (Butterfly) + حامل + أنبوبة — صورة حقيقية Wikimedia Commons</p></div>
      <div class="block" style="margin:0"><h2>🎬 شاهد السحب الصحيح داخل الموقع</h2>
        ${videoCard('LC9LABPts7M','Phlebotomy: Venipuncture Procedure','Medical Lab Lady Gill')}
        <div style="margin-top:14px">${videoCard('OYPB0iiJI1M','Order of Draw — ترتيب الأنابيب (نسخة محلية: سحب فعلي بأنابيب متعددة)','Wikimedia Commons')}</div>
      </div>
    </div>

    <div class="block" style="margin-top:18px"><h2>🧭 ترتيب السحب الرسمي Order of Draw</h2>
      <p style="color:var(--muted)">السبب الحقيقي: (١) مزرعة الدم أولًا لأنها لازم تفضل معقمة، وأغطية باقي الأنابيب غير معقمة. (٢) أنبوبة السيترات قبل أنابيب السيرم لأن منشّطات التجلط الموجودة في أنابيب السيرم تلوّث اختبارات التجلط وتطوّل PT/aPTT كذبًا. (٣) EDTA قبل أنبوبة الفلورايد لأن أي أثر EDTA يرفع البوتاسيوم ويخفض الكالسيوم في عينة الجلوكوز. أي انتقال لمادة أنبوبة للأنبوبة اللي بعدها عبر الإبرة يغيّر النتيجة.</p>
      <div class="img-frame" style="max-width:920px;margin:16px auto 4px">
        <img loading="lazy" src="assets/images/order-draw-hands.webp" alt="إيدين بجوانت تمسكان أنابيب سحب دم أثناء السحب" style="width:100%;height:380px;object-fit:cover;object-position:center 38%" onerror="this.style.display='none'">
        <p class="caption">سحب فعلي بأنابيب Vacutainer ملونة الأغطية — لاحظ اختلاف ألوان الأغطية حسب الأنبوبة (صورة حقيقية: Blood donation test tubes — Wikimedia Commons)</p>
      </div>
      <div class="order-steps">${(typeof ORDER_OF_DRAW!=='undefined'?ORDER_OF_DRAW:[]).map(t=>`<div class="order-step" style="--cap:${t.hex};--cap-t:${['#9b6dd6','#27ae60','#c0392b','#333333'].includes(t.hex)?'#fff':'#0b2a4a'}"><span class="order-num">${t.n}</span><span><strong dir="ltr">${t.name}</strong><small>${t.ar}</small></span></div>`).join('')}</div>
      <div class="warn-box" style="margin:16px 0 0"><h2>قاعدة العقل</h2><p style="margin:0">لو سحبت سرنجة وملأت الأنابيب منها: املأ مزرعة الدم ثم <strong>السيترات</strong>؟ لا — الترتيب نفسه مع السرنجة: سيترات ← سيرم ← هيبارين ← EDTA ← رمادي، وتجنب الحقن العنيف الذي يكسر الكريات. ولو عندك أنبوبة EDTA واحدة لـCBC وسيترات لـPT: اجعل السيترات أولًا دائمًا.</p></div>
    </div>

    <div class="block"><h2>🦴 تشريح الأوردة وأماكن السحب — بالغين وأطفال</h2>
      <div class="two-col">
        <div class="img-frame"><img loading="lazy" src="assets/images/anatomy-adult.webp" alt="أوردة مرفق اليد الحقيقية: الرأسي والمرفقي الأوسط والبازيليكي بالأسهم" style="width:100%;height:255px;object-fit:cover" onerror="this.remove()"><p class="caption">أوردة مرفق اليد الحقيقية بالأسهم: Cephalic وMedian Cubital وBasilic — عبر Pinterest</p>
          <div style="padding:14px 18px"><strong>البالغون — ترتيب الاختيار:</strong><ul>
            <li><b>Median Cubital (المرفقي الأوسط):</b> الاختيار الأول — وريد كبير ثابت وبعيد نسبيًا عن الشريان والعصب.</li>
            <li><b>Cephalic (الرأسي):</b> جهة الإبهام في الساعد وظهر اليد.</li>
            <li><b>Basilic (البازيليكي):</b> جهة الخنصر — أعمق وقريب من الشريان العضدي والعصب الأوسط، يُستخدم بحذر.</li>
            <li><b>أوردة ظهر اليد:</b> بديل عند صعوبة مرفق اليد، غالبًا بإبرة فراشة صغيرة.</li>
            <li>تجنّب: ذراع المحاليل الوريدية، ذراع ناسور الغسيل الكلوي، الجلد المحروق أو الملتهب، والقدم إلا بأمر طبيب (حذر مع السكري وأمراض الأوعية).</li>
          </ul></div></div>
        <div class="img-frame"><img loading="lazy" src="assets/images/anatomy-infant.webp" alt="سحب دم من كعب رضيع على كارت ترشيح" style="width:100%;height:255px;object-fit:cover" onerror="this.remove()"><p class="caption">سحب كعب الرضيع (Heel Prick) على كارت الترشيح — Wikimedia Commons (Phenylketonuria testing)</p>
          <div style="padding:14px 18px"><strong>الأطفال والرضع:</strong><ul>
            <li><b>الكعب:</b> للرضع (خاصة أقل من سنة) — السطح الأخمصي الجانبي، مع تدفئة الكعب 3–5 دقائق ومسح أول قطرة دم.</li>
            <li><b>إصبع الوسطى/الحلقة:</b> للأطفال الأكبر — من جانب الإصبع لا من الطرف.</li>
            <li><b>عمق الوخز محدود بعمر الكعب</b> ولا عصر قوي للكعب (يُخفّف العينة بالسائل النسيجي ويكسّر الكريات فيبطل العدّ والهيموجلوبين).</li>
          </ul></div></div>
      </div>
    </div>

    <div class="block"><h2>🧪 دليل الأنابيب الكامل Tube Guide</h2>
      <div class="toolbar" style="box-shadow:none;margin-bottom:12px"><input type="search" id="tubeq" aria-label="بحث في دليل الأنابيب" placeholder="ابحث بلون/تحليل… بنفسجي، PT، سكر"><span class="count-note" id="tubecount"></span></div>
      <div class="two-col" style="margin-bottom:14px">
        <div class="img-frame"><img loading="lazy" src="assets/images/blood-tubes-basket.webp" alt="أنابيب سحب دم بنفسجية EDTA وذهبية في سلة معمل" style="width:100%;height:230px;object-fit:cover;object-position:center 60%" onerror="this.style.display='none'"><p class="caption">أنابيب حقيقية: بنفسجي EDTA (CBC) وذهبي/أصفر (سيرم) — Wikimedia Commons</p></div>
        <div class="img-frame"><img loading="lazy" src="assets/images/phlebotomy-students.webp" alt="طلبة سحب يتدربون على أذرع تدريب" style="width:100%;height:230px;object-fit:cover;object-position:center 35%" onerror="this.style.display='none'"><p class="caption">التدريب العملي على السحب قبل لمس مريض حقيقي</p></div>
      </div>
      <div style="overflow-x:auto"><table class="tbl"><thead><tr><th>اللون</th><th>المادة المضافة Additive</th><th>تُستخدم لـ</th><th>ملحوظة الملء والفصل</th><th>أمثلة</th></tr></thead><tbody id="tubebody"></tbody></table></div>
    </div>

    <div class="block"><h2>✅ خطوات السحب خطوة بخطوة — Checklist تفاعلي</h2>
      <p style="color:var(--muted)">ضع علامة على كل خطوة أثناء التدريب. تقدمك محفوظ في متصفحك.</p>
      <div class="progress-bar" style="margin-bottom:14px"><div class="progress-fill" id="drawProgress"></div></div>
      <div id="drawSteps">${DRAW_STEPS.map((s,i)=>`<label class="check-item ${done.has(i)?'done':''}"><input type="checkbox" data-i="${i}" ${done.has(i)?'checked':''}><span><strong>${i+1}.</strong> ${esc(s)}</span></label>`).join('')}</div>
      <button class="btn btn-ghost no-print" id="resetDraw">إعادة تعيين</button>
    </div>

    <div class="two-col">
      <div class="block" style="margin:0"><h2>🏭 من السحب للنتيجة: دورة العينة</h2>
        <ol class="steps-list">
          <li><strong>الاستلام والمطابقة:</strong> الاسم والهوية والطلب والأنبوبة والحالة (متكسر؟ متجلط؟ قليل؟) — رفض ما لا يصلح قبل أن يصلح تحليله مضللًا.</li>
          <li><strong>الفصل:</strong> اترك جلطة السيرم 30 دقيقة، ثم طرد مركزي (عادة 1500–2000g لـ10 دقائق حسب البروتوكول) لفصل السيرم/البلازما دون هز.</li>
          <li><strong>المعايرة وQC:</strong> كاشفات ومعايرات داخلية يومية وكنترولات قبل تشغيل العينات.</li>
          <li><strong>التحليل:</strong> حسب القسم (عدّ آلي للـCBC، إنزيمي للكيمياء، مناعي للهرمونات، مزرعة للميكرو).</li>
          <li><strong>مراجعة النتيجة:</strong> مقارنة بنتائج قديمة (Delta/value history) وتنبيه القيم الحرجة في دقائق على السيستم.</li>
          <li><strong>التقرير والتسليم والاحتفاظ:</strong> إصدار التقرير وإرساله وتخزين بقايا العينة حسب سياستها (ثلاجة/تجميد) لإعادة عند اللزوم.</li>
        </ol>
        <div class="img-frame" style="margin-top:14px">${imgOrFallback('assets/images/centrifuge.webp','جهاز طرد مركزي لفرز عينات الدم')}<p class="caption">الطرد المركزي — فصل السيرم عن الجلطة قبل التحليل</p></div>
        <div style="margin-top:12px">${videoCard('7vLEtK5cB8Y','Serum Extraction from Whole Blood — استخلاص السيرم من الدم','Clinical Lab Science Videos')}</div>
      </div>
      <div>
        <div class="warn-box" style="margin:0 0 18px"><h2>🚫 العينة تُرفض Rejection — لا تحلّلها أبدًا</h2>
          <ul>
            <li>غير مُسماة أو بيانات ناقصة/غير مطابقة للطلب (خطر Wrong Blood in Tube قاتل خاصة للتوافق الدموي).</li>
            <li>متجلطة في أنبوب EDTA/هيبارين/سيترات، أو ناقصة بشدة عن علامة السيترات.</li>
            <li>متكسرة (Hemolysis) بشدة للتحاليل الحساسة (بوتاسيوم/AST/لاكتات...) أو مصل معكر شديد الدهنية للتحاليل البصرية.</li>
            <li>متأخرة عن حدود الثبات (وقت/حرارة) أو بحجم غير كافٍ (QNS) أو في حاوية خاطئة/ملوثة.</li>
            <li>عينة بول/براز/بصاق في حاوية غير مناسبة، أو مزرعة في حاوية غير معقمة.</li>
          </ul>
          <p style="margin:0"><strong>التصرف:</strong> لا «تصلحها» بالتحليل — بلّغ، وثّق السبب على السيستم، وأعد السحب مع شرح للعيان بلطف. العينة المرفوضة الموثقة أشرف من نتيجة خاطئة موقعة.</p>
        </div>
        <div class="block" style="margin:0"><h2>🩸 مضاعفات السحب وتعلم الإسعافات</h2>
          <ul>
            <li><strong>نزيف (Bleeding):</strong> اضغط مباشرة على الجرح وارفع الجزء المصاب أعلى من القلب، واطلب مساعدة طبية لو لم يقف.</li>
            <li><strong>رعاف (Bleeding per nose):</strong> اجلس العيان منحنيًا للأمام قليلًا، اضغط على فتحتي الأنف معًا 10 دقائق وتنفس من الفم — لا تجعله يرجع رأسه للخلف (الدم يدخل الحلق).</li>
            <li><strong>إغماء مبهمي (Vagal attack):</strong> رقد العيان فورًا وارفع قدميه، فك الملابس الضيقة، هوّئ المكان، وراقب التنفس والنبض حتى الإفاقة.</li>
            <li><strong>وخز شرياني بالخطأ (Arterial puncture):</strong> اضغط بقوة 5–10 دقائق على الموقع، ولو استمر الورم أو تغيّر لون اليد أبلغ الطبيب فورًا.</li>
            <li><strong>تهيّج عصبي (Nerve irritation):</strong> تنميل أو وخز أو ألم كهربي أسفل موقع الوخز يستدعي سحب الإبرة فورًا وإبلاغ الطبيب وتسجيله على السيستم.</li>
            <li><strong>تشنجات (Convulsions):</strong> احمِ المصاب من السقوط والأذى حوله، لا تضع شيئًا في فمه أبدًا، وحركه فقط لو كان في خطر مباشر، واطلب إسعافًا لو طالت النوبة.</li>
          </ul>
          <div style="margin-top:12px">${videoCard('hQS6eowRaX0','Preventing Hemolysis in the Blood Samples You Draw','Center for Phlebotomy Education')}</div>
        </div>
      </div>
    </div>
  </div></section>`;
  const tubebody=document.getElementById('tubebody');
  const drawTubes=()=>{
    const q=(document.getElementById('tubeq').value||'').toLowerCase();
    const list=(typeof TUBES!=='undefined'?TUBES:[]).filter(t=>!q||(t.color+' '+t.en+' '+t.usedFor+' '+t.examples+' '+t.additive).toLowerCase().includes(q));
    document.getElementById('tubecount').textContent=list.length+' أنبوبة';
    tubebody.innerHTML=list.map(t=>`<tr><td><span class="tube-dot" style="background:${t.hex};width:18px;height:18px"></span><strong>${esc(t.color)}</strong><br><small dir="ltr">${esc(t.en)}</small></td><td>${esc(t.additive)}</td><td>${esc(t.usedFor)}</td><td>${esc(t.fill||'—')}</td><td dir="ltr" style="text-align:right">${esc(t.examples)}</td></tr>`).join('');
  };
  document.getElementById('tubeq').addEventListener('input',drawTubes); drawTubes();
  const prog=document.getElementById('drawProgress');
  const upd=()=>{prog.style.width=(done.size/DRAW_STEPS.length*100)+'%';};
  document.querySelectorAll('#drawSteps input').forEach(c=>c.addEventListener('change',()=>{
    const i=+c.dataset.i;
    c.checked?done.add(i):done.delete(i);
    c.closest('.check-item').classList.toggle('done',c.checked);
    localStorage.setItem(doneKey,JSON.stringify([...done])); upd();
  }));
  document.getElementById('resetDraw').addEventListener('click',()=>{done=new Set();localStorage.setItem(doneKey,'[]');document.querySelectorAll('#drawSteps input').forEach(c=>{c.checked=false;c.closest('.check-item').classList.remove('done')});upd();});
  upd();
  bindVideos();
}

/* ================= CONDITIONS ================= */
function renderConditions(){
  document.title='شروط التحاليل 2026 | LabMaster';
  $app.innerHTML=`<section class="section"><div class="container">
    <div class="section-head"><h2>شروط واحتياطات التحاليل الطبية</h2><p>الصيام والامتناع والتوقيتات والتجميعات — الشروط التي تغيّر النتيجة لو أُهملت. ابحث باسم التحليل.</p></div>
    <div class="toolbar"><input type="search" id="cq" aria-label="بحث في شروط التحاليل" placeholder="🔍 ابحث: صيام، بول، سائل منوي، PSA…"><span class="count-note" id="ccount"></span></div>
    <div class="grid grid-2" id="cgrid"></div>
  </div></section>`;
  const draw=()=>{
    const q=document.getElementById('cq').value.trim().toLowerCase();
    const list=(typeof CONDITIONS!=='undefined'?CONDITIONS:[]).filter(c=>!q||(c.test+' '+c.rule+' '+c.detail).toLowerCase().includes(q));
    document.getElementById('ccount').textContent=list.length+' شرط';
    document.getElementById('cgrid').innerHTML=list.length?list.map(c=>`<div class="card"><h3>${esc(c.test)}</h3><p><span class="chip chip-tube">${esc(c.rule)}</span></p><p style="margin-top:8px">${esc(c.detail)}</p></div>`).join(''):`<div class="empty">لا شروط مطابقة.</div>`;
  };
  document.getElementById('cq').addEventListener('input',draw); draw();
}

/* ================= ABBREVIATIONS ================= */
function renderAbbreviations(){
  document.title='قاموس الاختصارات | LabMaster';
  const abbrs=(typeof ABBREVIATIONS!=='undefined'?ABBREVIATIONS:[]);
  $app.innerHTML=`<section class="section"><div class="container">
    <div class="section-head"><h2>قاموس اختصارات التحاليل</h2><p>أهم الاختصارات التي ستقابلها في الروشتات والتقارير والسيستم — من ملف الاختصارات المرفق مع إثراء بالشائع في الشغل.</p></div>
    <div class="toolbar"><input type="search" id="aq" aria-label="بحث في الاختصارات" placeholder="🔍 ابحث: CBC، كلى، درقية…"><span class="count-note" id="acount"></span></div>
    <div style="overflow-x:auto;background:#fff;border:1px solid var(--line);border-radius:var(--radius);box-shadow:var(--shadow)"><table class="tbl"><thead><tr><th>الاختصار</th><th>المعنى بالعربي</th><th>English</th></tr></thead><tbody id="abody"></tbody></table></div>
  </div></section>`;
  const draw=()=>{
    const q=document.getElementById('aq').value.trim().toLowerCase();
    const list=abbrs.filter(a=>{
      const hay=(a[0]+' '+a[1]+' '+a[2]).toLowerCase();
      return (!q||hay.includes(q));
    });
    document.getElementById('acount').textContent=list.length+' اختصار';
    document.getElementById('abody').innerHTML=list.length?list.map(a=>`<tr><td><strong dir="ltr" style="color:var(--teal)">${esc(a[0])}</strong></td><td>${esc(a[1])}</td><td dir="ltr" style="text-align:right">${esc(a[2])}</td></tr>`).join(''):`<tr><td colspan="3" class="empty">لا نتائج.</td></tr>`;
  };
  document.getElementById('aq').addEventListener('input',draw); draw();
}

/* ================= VIDEOS PAGE ================= */
function renderVideos(){
  document.title='مكتبة الفيديوهات | LabMaster';
  const vids=(typeof VIDEOS!=='undefined'?VIDEOS:[]);
  const groups=typeof VIDEO_GROUPS!=='undefined'?VIDEO_GROUPS:{};
  $app.innerHTML=`<section class="section"><div class="container">
    <div class="section-head"><h2>مكتبة الفيديوهات التعليمية</h2><p>فيديوهات مضمّنة تعمل داخل الموقع مباشرة (اضغط صورة الفيديو للتشغيل هنا). ليست شرطًا أن تكون بالعربية — المهم أنها موثوقة وتصف الخطوات صح.</p></div>
    <div class="filter-btns" id="vBtns" style="justify-content:center;margin-bottom:22px">
      <button data-g="all" class="on">الكل</button>
      ${Object.entries(groups).map(([k,v])=>`<button data-g="${k}">${v}</button>`).join('')}
    </div>
    <div class="grid grid-3" id="vgrid"></div>
  </div></section>`;
  let g='all';
  const draw=()=>{
    const list=vids.filter(v=>g==='all'||v.group===g);
    document.getElementById('vgrid').innerHTML=list.length?list.map(v=>`<div><div class="card" style="padding:14px">${videoCard(v)}<h3 style="margin-top:12px;font-size:16px">${esc(v.title)}</h3><p style="font-size:13px;color:var(--teal);font-weight:700">${esc(v.channel)} · ${esc(groups[v.group]||v.group)}</p><p style="font-size:14px">${esc(v.ar||'')}</p></div></div>`).join(''):`<div class="empty">فيديوهات هذا القسم تُربط في التحديث القادم — شاهد فيديوهات الأقسام الأخرى الآن.</div>`;
    bindVideos(document.getElementById('vgrid'));
  };
  document.querySelectorAll('#vBtns button').forEach(b=>b.addEventListener('click',()=>{g=b.dataset.g;document.querySelectorAll('#vBtns button').forEach(x=>x.classList.toggle('on',x===b));draw();}));
  draw();
}

/* ================= RESULTS / INTERPRETER ================= */
/* ===== Multi-test analyzer: parameters (adult refs; sex/pregnancy adjusted) ===== */
function renderResults(){
  document.title='قراءة النتائج والـPatterns | LabMaster';
  $app.innerHTML=`<section class="section"><div class="container">
    <div class="section-head"><h2>ازاي تقرأ النتيجة؟ Patterns أولًا</h2><p>التحليل الواحد لا يُقرأ منعزلًا: الأنماط (Patterns) هي لغة المعمل. اقرأ الأنماط الأشهر، ثم أدخل نتائجك المتعددة في محلّل النتائج بالأسفل واضغط «حلّل».</p></div>

    <div class="grid grid-2">
      <div class="block" style="margin:0"><h2>🩸 أنيميا: صنّف بـMCV</h2><div class="pattern-grid">
        <div><strong>MCV منخفض + حديد منخفض</strong><br>نقص حديد (الأشهر) — ابحث عن نزيف خفي</div>
        <div><strong>MCV منخفض + حديد طبيعي</strong><br>ثلاسيميا صغرى أو مرض مزمن</div>
        <div><strong>MCV مرتفع + B12 منخفض</strong><br>B12/فولات — انتبه للأعصاب</div>
        <div><strong>MCV طبيعي + تكسير</strong><br>Retics عالية وLDH — انحلالي؟</div>
      </div></div>
      <div class="block" style="margin:0"><h2>🫁 كبد: ثلاثة أنماط LFT</h2><div class="pattern-grid">
        <div><strong>خلوي:</strong> ALT/AST ↑↑↑ وALP طبيعي</div>
        <div><strong>ركودي:</strong> ALP/GGT/Bilirubin ↑↑↑</div>
        <div><strong>مختلط:</strong> الاثنان مرتفعان</div>
        <div><strong>Direct عالٍ</strong>= انسداد · <strong>Indirect</strong>= تكسير</div>
      </div></div>
      <div class="block" style="margin:0"><h2>🦋 درقية: TSH هو البوصلة</h2><div class="pattern-grid">
        <div><strong>TSH↑ FT4↓</strong> خمول أولي</div>
        <div><strong>TSH↓ FT4↑</strong> فرط أولي</div>
        <div><strong>TSH↑ FT4 طبيعي</strong> خمول تحت إكلينيكي</div>
        <div><strong>TSH↓ FT4 طبيعي</strong> فرط تحت إكلينيكي</div>
      </div></div>
      <div class="block" style="margin:0"><h2>🩸 تجلط: مصفوفة PT × aPTT</h2><div class="pattern-grid">
        <div><strong>PT↑ فقط</strong> مسار خارجي (وارفارين/VK)</div>
        <div><strong>aPTT↑ فقط</strong> مسار داخلي (هيبارين/هيموفيليا)</div>
        <div><strong>كلاهما↑</strong> مشترك/كبد/DIC</div>
        <div><strong>كلاهما طبيعي</strong> لا ينفي نزف صفيحي</div>
      </div></div>
    </div>

    <div class="block" style="margin-top:18px"><h2>🍬 معايير السكر باختصار (ADA)</h2>
      <table class="tbl"><thead><tr><th>الاختبار</th><th>طبيعي</th><th>ما قبل السكر</th><th>سكر (تشخيص)</th></tr></thead>
      <tbody>
        <tr><td>FBS صائم</td><td>70–99</td><td>100–125</td><td>≥126</td></tr>
        <tr><td>HbA1c</td><td>&lt;5.7%</td><td>5.7–6.4%</td><td>≥6.5%</td></tr>
        <tr><td>2hr PP / OGTT ساعتين</td><td>&lt;140</td><td>140–199</td><td>≥200</td></tr>
      </tbody></table>
      <p style="color:var(--muted);font-size:13.5px">التشخيص يحتاج تأكيدًا بيوم مختلف (أو أعراض كلاسيكية + رقم عشوائي ≥200) — لا من رقم حدّي واحد.</p>
    </div>

    <div class="block no-print"><h2>🎛️ محلّل النتائج المتعددة — أضف تحاليلك وحلّل الشخص ككل</h2>
      <p style="color:var(--muted)">أضف نتائج أكثر من تحليل (صف لكل نتيجة — تقدر تضيف نفس المؤشر مرتين متتاليتين مثل التروبونين لقياس الاتجاه)،
      ثم اضغط <strong>«حلّل»</strong> فيحلّل المحلّل الأنماط عبر النتائج معًا: كبد وكلى وسكر وأنيميا وغدة درقية وتجلط وقلب، مع تنبيهات حرجة وتعارضات واقتراحات بتحاليل تكميلية.
      المجالات تتعدل حسب الجنس والحمل. هذا تحليل تعليمي منظم ولا يغني عن تقرير المعمل وتشخيص الطبيب المعالج.</p>
      <div class="an-meta">
        <label>الجنس
          <select id="anSex">
            <option value="">— اختر الجنس —</option>
            <option value="male">ذكر</option>
            <option value="female">أنثى</option>
          </select>
        </label>
        <label>العمر
          <span class="an-age-wrap">
            <input type="number" id="anAge" min="0" max="120" step="1" placeholder="30">
            <select id="anAgeUnit">
              <option value="year">سنة</option>
              <option value="month">شهر</option>
            </select>
          </span>
        </label>
        <label class="an-check" id="anPregWrap" hidden>
          <input type="checkbox" id="anPreg"> حامل
        </label>
        <label id="anTriWrap" hidden>الثلث
          <select id="anTrimester">
            <option value="1">الأول</option>
            <option value="2">الثاني</option>
            <option value="3">الثالث</option>
          </select>
        </label>
        <label id="anHtWrap" hidden>الطول (سم)
          <input type="number" id="anHeight" min="40" max="220" step="1" placeholder="—">
        </label>
      </div>
      <div class="preset-btns" id="anPresets">
        <span style="font-weight:800;color:var(--navy);align-self:center">بروفايلات جاهزة:</span>
        <button type="button" data-preset="cbc">صورة دم</button>
        <button type="button" data-preset="liver">كبد</button>
        <button type="button" data-preset="kidney">كلى وأملاح</button>
        <button type="button" data-preset="diabeteslipid">سكر ودهون</button>
        <button type="button" data-preset="thyroid">غدة درقية</button>
        <button type="button" data-preset="iron">الحديد والفيتامينات</button>
        <button type="button" data-preset="anemia">أنيميا كاملة</button>
        <button type="button" data-preset="pregnancy">متابعة حمل</button>
        <button type="button" data-preset="cardiac">قلب ودهون</button>
        <button type="button" data-preset="bone">عظام وهشاشة</button>
        <button type="button" data-preset="infection">عدوى والتهاب</button>
        <button type="button" data-preset="coagulation">تجلط ونزف</button>
        <button type="button" data-preset="electrolytes">أملاح شاملة</button>
        <button type="button" data-preset="liverAdv">كبد متقدم / FIB-4</button>
        <button type="button" data-preset="diabetesFull">سكر كامل</button>
      </div>
      <div id="anRows"></div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:6px">
        <button type="button" class="btn btn-ghost" id="anAdd">+ أضف نتيجة تحليل</button>
        <button type="button" class="btn" id="anGo" style="font-size:18px;padding:12px 38px">🔍 حلّل</button>
        <button type="button" class="btn btn-ghost" id="anClear">مسح الكل</button>
      </div>
      <p style="color:var(--muted);font-size:13.5px;margin-top:10px">هذا التقرير تعليمي لربط النتائج ببعضها وفهم الأنماط المحتملة، وليس تشخيصًا طبيًا ولا بديلًا عن تقرير المعمل والطبيب المعالج.</p>
      <p style="color:var(--muted);font-size:13.5px;margin-top:4px">كل الأرقام اللي بتكتبها بتتحسب جوه متصفحك، وتُحفظ محليًا على جهازك — ولا تطلع للسحابة إلا مشفرة لو فعّلت المزامنة السحابية من «قائمتي».</p>
    </div>

    <div class="block" id="analysisReport" style="display:none">
      <h2>📋 تقرير التحليل التعليمي</h2>
      <div id="anOut" aria-live="polite"></div>
      <div class="no-print" style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px">
        <button type="button" class="btn btn-ghost" id="anCopy">📋 نسخ التقرير نصيًا</button>
        <span id="anCopyMsg" style="align-self:center;color:var(--green);font-weight:800"></span>
      </div>
      <form id="anSaveForm" class="no-print" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:12px">
        <input id="anSaveName" type="text" placeholder="اسم التحليل المحفوظ (مثال: حالة ابن اختي - متابعة سكر)" aria-label="اسم التحليل المحفوظ" style="flex:1;min-width:220px;padding:10px 12px;border:1px solid var(--line);border-radius:10px;font:inherit">
        <button class="btn" type="submit">💾 حفظ في تحليلاتي</button>
        <span id="anSaveMsg" style="font-weight:800;color:var(--green)"></span>
      </form>
      <p class="no-print" style="color:var(--muted);font-size:13px;margin-top:6px">الحفظ بيكون باسم التحليل في قسم «تحليلاتي المحفوظة» بصفحة «قائمتي» — من غير حساب هيتطلب دخول بالإيميل الأول.</p>
      <p style="color:var(--muted);font-size:13px;margin-top:12px">⚠️ هذا التقرير تعليمي منظم لربط النتائج ببعضها وفهم الأنماط المحتملة، وليس تشخيصًا طبيًا. القيم الحرجة أو الأعراض الخطيرة تستدعي تقييمًا طبيًا فوريًا، والمجالات تختلف حسب طريقة المعمل.</p>
    </div>

    <div class="warn-box"><h2>🚨 قيم حرجة Critical Values — بلّغ فورًا</h2>
      <p>أمثلة (سياسة معملك تحكم): بوتاسيوم <span class="num">≥6.0</span> أو <span class="num">≤2.8</span> · صوديوم <span class="num">≤120</span> أو <span class="num">≥160</span> · جلوكوز <span class="num">≤54</span> أو <span class="num">≥450–500</span> · تنبيه سكر <span class="num">&lt;70</span> · كالسيوم <span class="num">≤6</span> أو <span class="num">≥13</span> · Hb <span class="num">≤7</span> · صفائح <span class="num">≤50 ألف</span> مع نزيف · INR (وارفارين) <span class="num">≥5</span> · تروبونين صاعد حاد · غازات/لاكتات حرجة. الصفتان الذهبيتان: <strong>تحقّق من سلامة العينة أولًا بسرعة، ثم بلّغ الطبيب المسؤول وسجّل من استلم البلاغ ووقته.</strong></p>
    </div>
  </div></section>`;
  /* ===== Analyzer wiring ===== */
  const anGroups=[...new Set(ANALYTES.map(p=>p.group))];
  const anOptions=sel=>anGroups.map(g=>`<optgroup label="${esc(g)}">${ANALYTES.filter(p=>p.group===g).map(p=>`<option value="${p.id}" ${p.id===sel?'selected':''}>${esc(p.label)} (${esc(p.unit)})</option>`).join('')}</optgroup>`).join('');
  const anRowsEl=document.getElementById('anRows');
  function anAddRow(pid='hb',val=''){
    const row=document.createElement('div');row.className='an-row';
    row.innerHTML=`<select class="an-param">${anOptions(pid)}</select><span class="an-unit"></span><button type="button" class="an-remove" title="احذف">✕</button>`;
    const sel=row.querySelector('.an-param'), unit=row.querySelector('.an-unit');
    let valEl=null;
    const upd=()=>{unit.textContent=ANALYTE_BY_ID[sel.value]?.unit||'';};
    function buildVal(){
      const a=ANALYTE_BY_ID[sel.value];
      if(valEl) valEl.remove();
      if(a.kind==='qual'){
        valEl=document.createElement('select'); valEl.className='an-val';
        valEl.innerHTML=a.options.map(o=>`<option value="${o.v}">${o.ar}</option>`).join('');
      }else{
        valEl=document.createElement('input'); valEl.type='number'; valEl.step='any'; valEl.className='an-val'; valEl.placeholder='القيمة';
      }
      unit.before(valEl);
      upd();
      return valEl;
    }
    sel.addEventListener('change',()=>{buildVal();});
    buildVal();
    if(val && ANALYTE_BY_ID[pid].kind!=='qual') valEl.value=val;
    row.querySelector('.an-remove').addEventListener('click',()=>{row.remove(); if(!anRowsEl.children.length) anAddRow();});
    anRowsEl.appendChild(row);
    valEl.focus(); valEl.select?.();
  }
  anAddRow('hb'); anAddRow('wbc'); anAddRow('platelet');
  document.getElementById('anAdd').addEventListener('click',()=>anAddRow());
  document.getElementById('anClear').addEventListener('click',()=>{anRowsEl.innerHTML='';anAddRow();document.getElementById('analysisReport').style.display='none';document.getElementById('anOut').innerHTML='';});
  const PRESETS = {
    cbc:['hb','wbc','platelet','mcv','neut','lymph'],
    liver:['alt','ast','alp','ggt','bilit','bilid','albumin'],
    kidney:['creatinine','urea','na','k','cl','hco3','ca','acr'],
    diabeteslipid:['fbs','hba1c','chol','ldl','hdl','tg'],
    thyroid:['tsh','ft4','ft3','antitpo'],
    iron:['hb','mcv','ferritin','iron','tibc','b12','folate','retic'],
    anemia:['hb','mcv','retic','ferritin','iron','tibc','b12','folate','bilit','ldh'],
    pregnancy:['hb','platelet','tsh','ft4','creatinine','tg','albumin','acr'],
    cardiac:['troponin','ldl','hdl','tg','chol','crp','fbs','hba1c'],
    bone:['ca','vitd','pth','mg','phos','alp','albumin','creatinine'],
    infection:['wbc','neut','lymph','eos','crp','esr','hb','platelet'],
    coagulation:['inr','aptt','platelet','fibrinogen','hb'],
    electrolytes:['na','k','cl','hco3','ca','mg','creatinine','urea'],
    liverAdv:['alt','ast','alp','ggt','bilit','bilid','albumin','inr','platelet'],
    diabetesFull:['fbs','pp2h','hba1c','creatinine','acr','chol','ldl','hdl','tg']
  };
  document.querySelectorAll('#anPresets [data-preset]').forEach(b=>b.addEventListener('click',()=>{anRowsEl.innerHTML='';(PRESETS[b.dataset.preset]||[]).forEach(id=>anAddRow(id));}));
  ['anSex','anAge','anAgeUnit','anPreg','anTrimester','anHeight'].forEach(id=>{
    document.getElementById(id).addEventListener('change',()=>anSyncInputs(true));
    document.getElementById(id).addEventListener('input',()=>anSyncInputs(true));
  });
  anSyncInputs(false);
  try{const pend=JSON.parse(sessionStorage.getItem('labmaster_pending_analysis')||'null'); if(pend&&pend.state&&Array.isArray(pend.rows)){sessionStorage.removeItem('labmaster_pending_analysis');
    document.getElementById('anSex').value=pend.state.sex||''; document.getElementById('anAge').value=pend.state.age||''; document.getElementById('anAgeUnit').value=pend.state.ageUnit||'year'; document.getElementById('anPreg').checked=!!pend.state.pregnant; document.getElementById('anTrimester').value=pend.state.trimester||'1'; document.getElementById('anHeight').value=pend.state.height||'';
    anSyncInputs(false); anRowsEl.innerHTML=''; pend.rows.forEach(rw=>anAddRow(rw.pid));
    anRowsEl.querySelectorAll('.an-row').forEach((r,i)=>{const rr=pend.rows[i]; if(rr) r.querySelector('.an-val').value=rr.v;});
    anSyncInputs(false); runAnalysis();
  }}catch(e){}

  function anCollectState(){
    const sex=document.getElementById('anSex').value||null;
    const ageRaw=parseFloat(document.getElementById('anAge').value);
    const ageYears=isNaN(ageRaw)?null:(document.getElementById('anAgeUnit').value==='month'?ageRaw/12:ageRaw);
    const pregnant=(sex==='female'&&document.getElementById('anPreg').checked);
    return {
      sex,
      ageYears,
      pregnant,
      trimester: pregnant?parseInt(document.getElementById('anTrimester').value,10):null,
      heightCm: (parseFloat(document.getElementById('anHeight').value)||null)
    };
  }
  function anSyncInputs(rerun){
    const sex=document.getElementById('anSex').value;
    const pregWrap=document.getElementById('anPregWrap');
    const triWrap=document.getElementById('anTriWrap');
    const htWrap=document.getElementById('anHtWrap');
    pregWrap.hidden = sex!=='female';
    if(sex!=='female'){
      document.getElementById('anPreg').checked=false;
      document.getElementById('anTrimester').value='1';
    }
    triWrap.hidden = !(sex==='female'&&document.getElementById('anPreg').checked);
    const stNow=anCollectState();
    htWrap.hidden = !(stNow.ageYears!==null && stNow.ageYears<18);
    if(rerun && document.getElementById('analysisReport').style.display!=='none' && document.getElementById('anOut').innerHTML) runAnalysis();
  }

  function runAnalysis(){
    const _state=anCollectState();
    const sex=_state.sex;
    const age=_state.ageYears;
    const preg=_state.pregnant;
    const entries=[];
    anRowsEl.querySelectorAll('.an-row').forEach(r=>{
      const pid=r.querySelector('.an-param').value;
      const v=parseFloat(r.querySelector('.an-val').value);
      if(!isNaN(v)) entries.push({pid,v,p:ANALYTE_BY_ID[pid],row:r});
    });
    const out=document.getElementById('anOut'), report=document.getElementById('analysisReport');
    if(!sex){report.style.display='block';out.innerHTML='<div class="finding finding-warn"><h3>⚠️ اختر الجنس أولًا</h3><p>اختر الجنس أولًا — المجالات المرجعية تختلف بين الرجال والسيدات.</p></div>';report.scrollIntoView({behavior:'smooth'});return;}
    if(!entries.length){report.style.display='block';out.innerHTML='<div class="finding finding-warn"><h3>⚠️ لا توجد قيم مدخلة</h3><p>أدخل قيمة واحدة على الأقل ثم اضغط «حلّل».</p></div>';report.scrollIntoView({behavior:'smooth'});return;}
    const _st=_state;
    const _neonate=(_st.ageYears!==null && _st.ageYears < 1/12);
    const _unitGuardIds=['creatinine','fbs','pp2h','ca','bilit','bilid'];
    const flags=entries.map(e=>{
      const range=anResolve(e.pid,_st);
      let status=anStatus(e.p,e.v,range);
      let suspect=null;
      if(range && !range.unknown && range.hi!=null && e.v>=range.hi*10){
        status='unrated';
        suspect=_unitGuardIds.includes(e.pid)?'unit':'implausible';
      }
      if(_neonate) status='unrated';
      return {...e,status,range,suspect};
    });
    flags.forEach(f=>{
      if(f.row){ f.row.dataset.status=f.status; f.row.style.borderInlineStart='4px solid '+(f.status==='crit'?'#b3261e':f.status==='high'?'#e67e22':f.status==='low'?'#1b5fb4':f.status==='unrated'?'#9aa7b1':'#1e9e62'); f.row.style.borderRadius='8px'; }
    });
    const M={}; flags.forEach(f=>{M[f.pid]=f;}); // last value wins for pattern rules; troponin exceptions below
    const val=id=>M[id]?.v, st=id=>M[id]?.status;
    const hi=id=>st(id)==='high'||st(id)==='crit', lo=id=>st(id)==='low', norm=id=>st(id)==='normal';
    const findings=[], suggestions=new Set();
    const F=(level,title,body,pts)=>findings.push({level,title,body,pts:pts||[]});
    if(_neonate) F('info','🍼 عمر أقل من شهر — المحلل لا يفسّر هذه الفئة','مجالات حديثي الولادة تتغير بالساعة (الصفراء والهيموجلوبين والصفائح) ولا تصلح لها مجالات البالغين. اعرض النتائج على طبيب الأطفال مع عمر الساعة ووقت السحب.');
    if(!_neonate){
      const _ctx=buildCtx(flags,_st);
      _ctx._flags=flags;
      const _engineOut=runPatternRules(_ctx);
      _engineOut.forEach(f=>findings.push(f));
    }
    const sevOrder={crit:0,alert:1,warn:2,info:3,good:4};
    findings.sort((a,b)=>sevOrder[a.level]-sevOrder[b.level]);
    const _ctxR=buildCtx(flags,_st);
    _ctxR._flags=flags;
    _ctxR._neonate=_neonate;
    const _model=buildReportModel(_ctxR, flags, findings);
    document.getElementById('analysisReport').style.display='block';
    out.innerHTML=renderReportHTML(_model);
    out.dataset.plain=renderReportText(_model);
    report.scrollIntoView({behavior:'smooth'});
  }
  document.getElementById('anGo').addEventListener('click',runAnalysis);
  document.getElementById('anCopy').addEventListener('click',async()=>{
    const txt=document.getElementById('anOut').dataset.plain||'';
    const msg=document.getElementById('anCopyMsg');
    try{await navigator.clipboard.writeText(txt);msg.textContent='✅ نُسخ التقرير';}catch(e){msg.textContent='تعذّر النسخ التلقائي — انسخ من التقرير يدويًا';}
    setTimeout(()=>msg.textContent='',3500);
  });
  document.getElementById('anSaveForm')?.addEventListener('submit',e=>{
    e.preventDefault();
    const msg=document.getElementById('anSaveMsg');
    if(!currentProfile()){openAuthModal(); msg.textContent='ادخل بالإيميل الأول عشان تحفظ التحليل'; return;}
    const rows=[]; anRowsEl.querySelectorAll('.an-row').forEach(r=>{const pid=r.querySelector('.an-param').value; const v=parseFloat(r.querySelector('.an-val').value); if(!isNaN(v)) rows.push({pid:pid,v:v});});
    if(!rows.length){msg.textContent='لا توجد نتائج لحفظها';return;}
    const state={sex:document.getElementById('anSex').value,age:document.getElementById('anAge').value,ageUnit:document.getElementById('anAgeUnit').value,pregnant:document.getElementById('anPreg').checked,trimester:document.getElementById('anTrimester').value,height:document.getElementById('anHeight').value};
    const saved=saveAnalysis(document.getElementById('anSaveName').value,state,rows,document.getElementById('anOut').dataset.plain||'');
    if(saved){msg.textContent='✅ اتحفظ في «تحليلاتي المحفوظة» بصفحة قائمتي'; document.getElementById('anSaveName').value=''; setTimeout(()=>msg.textContent='',4500);}
  });
}


/* ================= صفحة المصادر (C12) ================= */
function renderSources(){
  document.title='المصادر والمراجع | LabMaster';
  const srcs=[
    ['CLSI GP41 — Order of Blood Draw Tubes and Additives','https://clsi.org/resources/insights-blog/order-of-blood-draw-tubes-and-additives/','ترتيب سحب الأنابيب وعدد مرات التقليب ومنع تلوث اختبارات التجلط.'],
    ['BD Vacutainer Tube Guide (CLSI GP41-A7)','https://laboratories.newcastle-hospitals.nhs.uk/wp-content/uploads/2025/05/BD_order_of_draw.pdf','ألوان الأنابيب وإضافاتها وعدد مرات التقليب لكل أنبوبة.'],
    ['WHO 2013 — Hyperglycaemia first detected in pregnancy','https://iris.who.int/bitstream/handle/10665/85975/WHO_NMH_MND_13.2_eng.pdf','جرعة جلوكوز 75 جم وقيم تشخيص سكري الحمل (صائم/ساعة/ساعتين).'],
    ['WHO Laboratory Manual for Semen Examination (6th ed., 2021)','https://www.who.int/publications/i/item/9789240030787','الحدود المرجعية الدنيا لتحليل السائل المنوي (الحجم والتركيز والحركة والأشكال والفيتاليتي).'],
    ['ADA Standards of Care in Diabetes','https://diabetesjournals.org/care/article/48/Supplement_1/S27/157566/2-Diagnosis-and-Classification-of-Diabetes','عتبات تشخيص السكري وما قبل السكري بالصائم والتراكمي وبعد الأكل.'],
    ['CDC — Blood Lead Reference Value Update (2021/2024)','https://www.cdc.gov/lead-prevention/php/news-features/updates-blood-lead-reference-value.html','قيمة رصاص الدم المرجعية للأطفال 3.5 µg/dL والمعادن الثقيلة.'],
    ['CALIPER Paediatric Reference Intervals (CLSI EP28)','https://onlinelibrary.wiley.com/doi/full/10.1111/ijlh.14068','مجالات صورة الدم للأطفال والمراهقين حسب العمر والجنس في محلل النتائج.'],
    ['WHO 2024 — Haemoglobin Cutoffs to Define Anaemia','https://iris.who.int/bitstream/handle/10665/376196/9789240088542-eng.pdf','حدود الأنيميا الدنيا حسب العمر والجنس والحمل.'],
    ['ATA 2017 — Thyroid Disease in Pregnancy','https://journals.sagepub.com/doi/full/10.1089/thy.2016.0457','مجال TSH الحمل حسب الثلث وقاعدة حد المعمل.'],
    ['KDIGO 2024 CKD Guideline','https://kdigo.org/wp-content/uploads/2024/03/KDIGO-2024-CKD-Guideline.pdf','تصنيف GFR وألبومين البول A1–A3.'],
    ['WHO 2020 — Ferritin Concentrations to Assess Iron Status','https://iris.who.int/bitstream/handle/10665/331505/9789240000124-eng.pdf','حدود نقص الحديد بالفيريتين مع مراعاة الالتهاب.'],
    ['NIDDK — GFR Equations (CKD-EPI 2021 / CKiD U25)','https://www.niddk.nih.gov/research-funding/research-programs/kidney-clinical-research-epidemiology/laboratory/glomerular-filtration-rate-equations/adults','حساب eGFR للبالغين والأطفال (يحتاج الطول تحت 18).']
  ];
  $app.innerHTML=`<section class="section"><div class="container">
    <div class="section-head"><h2>المصادر والمراجع</h2><p>كل رقم وكل قاعدة على الموقع مأخوذة من مصدر منشور مذكور هنا، وما بلا مصدر صريح يُعلَّم «قيم عامة» ويحتاج تأكيد معملك. إصدار المحتوى الحالي: <span dir="ltr">${SITE_VERSION}</span>.</p></div>
    <div class="block"><ul>${srcs.map(s=>`<li><a href="${s[1]}" target="_blank" rel="noopener">${esc(s[0])}</a> — ${esc(s[2])}</li>`).join('')}</ul></div>
    <div class="block"><h2>ازاي تقرأ المجالات المرجعية على الموقع؟</h2><p>صفحات التحاليل تعرض مجالات عامة إرشادية تختلف من معمل لآخر حسب الطريقة والجهاز والعمر والجنس والحمل — المجال المعتمد دائمًا هو المطبوع على تقرير معملك. محلل النتائج يذكر مصدر كل مجال بجانب القيمة، وما لا مصدر معتمدًا له يظهر «غير مُقيَّم» بدل علم خاطئ.</p></div>
  </div></section>`;
}

/* فتح الصور بالحجم الكامل للمقارنة مع العينة الحقيقية */
let _lbOpener=null;
function openLightbox(src,alt,cap,opener){
  const lb=document.getElementById('imgLightbox'); if(!lb) return;
  _lbOpener=opener||null;
  const im=document.getElementById('imgLightboxImg');
  im.src=src; im.alt=alt||'';
  document.getElementById('imgLightboxCaption').textContent=cap||alt||'';
  lb.classList.add('open'); lb.setAttribute('aria-hidden','false');
  document.body.style.overflow='hidden';
  document.querySelector('.img-lightbox .video-close')?.focus();
}
function closeLightbox(){
  const lb=document.getElementById('imgLightbox'); if(!lb) return;
  lb.classList.remove('open'); lb.setAttribute('aria-hidden','true');
  document.getElementById('imgLightboxImg').removeAttribute('src');
  document.body.style.overflow='';
  if(_lbOpener&&_lbOpener.focus) _lbOpener.focus();
  _lbOpener=null;
}
document.addEventListener('click',e=>{
  const img=e.target.closest('.micro-card img, .img-frame img, .hero-img img');
  if(img){
    e.preventDefault();
    const card=img.closest('.micro-card, .img-frame, .hero-img, figure');
    const capEl=card?card.querySelector('.caption, figcaption'):null;
    openLightbox(img.currentSrc||img.src, img.alt, capEl?capEl.innerText.trim():'', img);
  }
});

/* ظهور تدريجي عند التمرير — Genjutsu entrance tokens */
function bindReveals(){
  const els=document.querySelectorAll('#app .card, #app .block, #app .dept-row, #app .road-step, #app .hero-img');
  if(!els.length) return;
  if(!('IntersectionObserver' in window)){els.forEach(e=>e.classList.add('in'));return;}
  const io=new IntersectionObserver(entries=>{
    entries.forEach(en=>{ if(en.isIntersecting){ en.target.classList.add('in'); io.unobserve(en.target); } });
  },{threshold:.08,rootMargin:'0px 0px -30px 0px'});
  els.forEach((el,i)=>{ el.classList.add('rv'); el.style.transitionDelay=((i%6)*70)+'ms'; io.observe(el); });
}

/* ================= ROUTER ================= */
function setActiveNav(key){document.querySelectorAll('[data-nav]').forEach(a=>{const on=a.dataset.nav===key;a.classList.toggle('active',on);if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});}
let _gaFirstRoute=true;
function trackRouteView(){try{if(!window.gtag)return;if(_gaFirstRoute){_gaFirstRoute=false;return;}gtag('event','page_view',{page_location:location.href,page_title:document.title});}catch(e){}}
function router(){
  if(window.__chatTimer){clearInterval(window.__chatTimer);window.__chatTimer=null;}
  const h=location.hash.replace(/^#/,'')||'home';
  const [rawPage,arg]=h.split('/');
  const page=rawPage.split('?')[0];
  document.getElementById('mainNav').classList.remove('open');
  document.getElementById('menuBtn')?.setAttribute('aria-expanded','false');
  window.scrollTo({top:0});
  if(page==='home'||page===''){renderHome();setActiveNav('home');}
  else if(page==='phlebotomy'){renderPhlebotomy();setActiveNav('phlebotomy');}
  else if(page==='tests'){renderTests();setActiveNav('tests');}
  else if(page==='test'&&arg){renderTestDetail(arg);setActiveNav('tests');}
  else if(page==='conditions'){renderConditions();setActiveNav('conditions');}
  else if(page==='abbreviations'){renderAbbreviations();setActiveNav('abbreviations');}
  else if(page==='videos'){renderVideos();setActiveNav('videos');}
  else if(page==='results'){renderResults();setActiveNav('results');}
  else if(page==='myhub'){renderMyHub();setActiveNav('myhub');}
  else if(page==='community'){renderCommunity();setActiveNav('community');}
  else if(page==='community-admin'){renderCommunityAdmin();}
  else if(page==='sources'){renderSources();setActiveNav('');}
  else{renderHome();setActiveNav('home');}
  const _h=document.querySelector('#app h1, #app h2');
  if(_h){_h.setAttribute('tabindex','-1');_h.focus({preventScroll:true});}
  trackRouteView();
  bindReveals();
}
document.getElementById('menuBtn').addEventListener('click',()=>{const navEl=document.getElementById('mainNav');const open=navEl.classList.toggle('open');document.getElementById('menuBtn').setAttribute('aria-expanded',String(open));});
attachAutocomplete('headQ','headSuggest');
document.getElementById('headSearchForm')?.addEventListener('submit',e=>{
  e.preventDefault();
  const q=document.getElementById('headQ').value.trim();
  if(q) location.hash='#tests?q='+encodeURIComponent(q);
});
document.getElementById('navSearchForm')?.addEventListener('submit',e=>{
  e.preventDefault();
  const q=document.getElementById('navQ').value.trim();
  if(q) location.hash='#tests?q='+encodeURIComponent(q);
});
document.querySelectorAll('[data-close-video]').forEach(el=>el.addEventListener('click',closeVideoModal));
document.querySelectorAll('[data-close-lightbox]').forEach(el=>el.addEventListener('click',closeLightbox));
document.querySelectorAll('[data-close-auth]').forEach(el=>el.addEventListener('click',closeAuthModal));
document.getElementById('authBtn')?.addEventListener('click',()=>{const b=document.getElementById('authBtn'); if(b.dataset.mode==='hub'){location.hash='#myhub';}else openAuthModal();});
document.getElementById('authLogoutBtn')?.addEventListener('click',()=>{logout();closeAuthModal();router();});
document.getElementById('authForm')?.addEventListener('submit',async e=>{
  e.preventDefault();
  const em=document.getElementById('authEmail').value.trim();
  const err=document.getElementById('authError');
  if(!validEmail(em)){err.textContent='اكتب إيميل صحيح (مثال: name@mail.com)'; err.hidden=false; return;}
  loginWithEmail(em,document.getElementById('authName').value.trim());
  const pin=(document.getElementById('authPin')?.value||'').trim();
  if(pin){
    err.textContent='جارٍ جلب نسختك السحابية...'; err.hidden=false;
    const r=await pullSyncWithPin(pin).catch(()=>({ok:false,msg:'net'}));
    if(!r.ok&&r.msg==='no-config'){closeAuthModal();router();return;}
    if(!r.ok){err.textContent=(r.msg==='bad-pin')?'رمز المزامنة غلط — دخلت محليًا على الجهاز ده من غير مزامنة. جرّب الرمز الصح أو سيبه فاضي وفعّل المزامنة من «قائمتي».':'تعذّر الاتصال بسيرفر المزامنة دلوقتي — دخلت محليًا وبياناتك بأمان على الجهاز.'; err.hidden=false; return;}
  }
  closeAuthModal(); router();
});
document.addEventListener('click',async e=>{
  const fav=e.target.closest('[data-fav]');
  if(fav){e.preventDefault(); toggleBookmark(fav.dataset.fav); return;}
  if(e.target.closest('[data-open-auth]')){openAuthModal(); return;}
  if(e.target.closest('[data-send-verify]')){sendCommunityVerifyLink(); return;}
  const ctab=e.target.closest('[data-comm-tab]'); if(ctab){switchCommTab(ctab.dataset.commTab); return;}
  const crep=e.target.closest('[data-reply]'); if(crep){_comm.replyTo=crep.dataset.reply; updateReplyLabels(); const ta=document.getElementById(_comm.current==='main'?'commTextMain':'commTextPriv'); if(ta){ta.focus(); ta.scrollIntoView({block:'center'});} return;}
  if(e.target.closest('[data-reply-cancel]')){_comm.replyTo=null; updateReplyLabels(); return;}
  const cmdel=e.target.closest('[data-msg-del]'); if(cmdel){ if(confirm('حذف الرسالة دي؟')){await fbRest('DELETE','communities/'+_comm.current+'/messages/'+cmdel.dataset.msgDel); await loadCommunityMessages(_comm.current,{full:true});} return;}
  const crepMsg=e.target.closest('[data-msg-report]'); if(crepMsg){reportMessage(crepMsg.dataset.msgReport); return;}
  const cmed=e.target.closest('[data-msg-edit]'); if(cmed){_comm.editing=cmed.dataset.msgEdit; await loadCommunityMessages(_comm.current); const tt=document.getElementById('editMsgText'); if(tt){tt.focus(); tt.setSelectionRange(tt.value.length,tt.value.length);} return;}
  const cmsv=e.target.closest('[data-msg-save]'); if(cmsv){const id=cmsv.dataset.msgSave; const tt=document.getElementById('editMsgText'); const cur=_comm.messages.find(m=>m._id===id); if(tt&&cur&&(tt.value.trim())){const nt=tt.value.trim(); if(nt.length>1000){commError('الرسالة طويلة — الحد 1000 حرف.');return;} if(window.LMFilter&&LMFilter.hit(nt,_filterPrepared())){commError('الرسالة فيها لفظ غير مسموح في المجتمع. عدّلها وجرّب تاني.');return;} const data=Object.assign({},cur); delete data._id; data.body=nt; data.updatedAt=new Date().toISOString(); const rr=await fbPatchMask('communities/'+_comm.current+'/messages/'+id,{body:nt,updatedAt:data.updatedAt}); if(!rr.ok){commError('تعذّر حفظ التعديل دلوقتي — جرّب تاني.');return;}} _comm.editing=null; await loadCommunityMessages(_comm.current,{full:true}); return;}
  if(e.target.closest('[data-msg-cancel]')){_comm.editing=null; loadCommunityMessages(_comm.current); return;}
  if(e.target.closest('[data-refresh-comm]')){loadCommunityMessages(_comm.current,{full:true}); return;}
  const copen=e.target.closest('[data-comm-open]'); if(copen){openPrivateChat(copen.dataset.commOpen); return;}
  if(e.target.closest('[data-comm-back]')){const w=document.getElementById('privateChatWrap'); if(w)w.hidden=true; const lw=document.getElementById('commListWrap'); if(lw)lw.hidden=false; _comm.current='main'; return;}
  const cinv=e.target.closest('[data-copy-invite]'); if(cinv){const c=_comm.communities.find(x=>x._id===cinv.dataset.copyInvite); if(c&&c.inviteToken) copyTextToClipboard(location.origin+location.pathname+'#community?join='+c.inviteToken,cinv); else {const mm=document.getElementById('commJoinMsg'); if(mm)mm.textContent='لينك الدعوة لسه بيجهز — حدّث الصفحة أو دوس «لينك دعوة جديد».';} return;}
  const cregen=e.target.closest('[data-regen-invite]'); if(cregen){const c=_comm.communities.find(x=>x._id===cregen.dataset.regenInvite); if(c&&isCommunityOwner(c._id)){const tk=await setCommunityInviteToken(c); const mm=document.getElementById('commJoinMsg'); if(mm)mm.textContent=tk?'اتعمل لينك دعوة جديد صالح 7 أيام (20 استخدام) — دوس «نسخ لينك الدعوة».':'تعذّر عمل لينك جديد دلوقتي — جرّب تاني.'; renderCommunitiesList();} return;}
  const admDel=e.target.closest('[data-admin-rep-del]'); if(admDel){const rep=_adminReports.find(r=>r._id===admDel.dataset.adminRepDel); if(rep&&confirm('حذف الرسالة المُبلَّغ عنها؟')) await adminCloseReport(rep,true); return;}
  const admClose=e.target.closest('[data-admin-rep-close]'); if(admClose){const rep=_adminReports.find(r=>r._id===admClose.dataset.adminRepClose); if(rep) await adminCloseReport(rep,false); return;}
  const admBan=e.target.closest('[data-admin-rep-ban]'); if(admBan){const rep=_adminReports.find(r=>r._id===admBan.dataset.adminRepBan); if(rep&&confirm('حظر كاتب الرسالة نهائيًا من المجتمع؟')){await adminBanUser(rep.messageAuthorUid); await adminCloseReport(rep,false);} return;}
  const admUBan=e.target.closest('[data-admin-user-ban]'); if(admUBan){ if(confirm('حظر العضو ده نهائيًا من المجتمع؟')){await adminBanUser(admUBan.dataset.adminUserBan); await loadAdminAll();} return;}
  const admUnblock=e.target.closest('[data-admin-unblock]'); if(admUnblock){await adminUnblock(admUnblock.dataset.adminUnblock); await loadAdminAll(); return;}
  const admUnban=e.target.closest('[data-admin-unban]'); if(admUnban){await adminUnbanEmail(admUnban.dataset.adminUnban); await loadAdminAll(); return;}
  const ccpy=e.target.closest('[data-copy-comm]'); if(ccpy){copyTextToClipboard(ccpy.dataset.copyComm,ccpy); return;}
  const accInv=e.target.closest('[data-accept-invite]'); if(accInv){const cid=accInv.dataset.acceptInvite; await addCommunityToMyProfile(cid,((_comm.invites||[]).find(x=>x.communityId===cid)||{}).createdAt); try{await fbRest('DELETE','communityInvites/'+_comm.uid+'/items/'+cid);}catch(err){} _comm.invites=(_comm.invites||[]).filter(x=>x.communityId!==cid); renderCommunitiesList(); openPrivateChat(cid); return;}
  const caddm=e.target.closest('[data-add-member]'); if(caddm){await addMemberToCommunity(caddm.dataset.addMember,caddm.dataset.cid); return;}
  const caddf=e.target.closest('[data-add-search]'); if(caddf){searchMembers(caddf.dataset.addSearch); return;}
  const cdel2=e.target.closest('[data-comm-del]'); if(cdel2){ if(confirm('حذف المجتمع وكل رسائله نهائيًا؟')) await deleteCommunity(cdel2.dataset.commDel); return;}
  const aOpen=e.target.closest('[data-analysis-open]');
  if(aOpen){const item=profileAnalyses().find(a=>a.id===aOpen.dataset.analysisOpen); if(item){try{sessionStorage.setItem('labmaster_pending_analysis',JSON.stringify(item));}catch(err){} location.hash='#results';} return;}
  const aDel=e.target.closest('[data-analysis-del]');
  if(aDel){ if(confirm('حذف التحليل المحفوظ ده نهائيًا؟')){deleteAnalysis(aDel.dataset.analysisDel); router();} return;}
  const del=e.target.closest('[data-note-del]');
  if(del){ if(confirm('حذف النوتة دي نهائيًا؟')){deleteNote(del.dataset.noteDel); editingNoteId=null; refreshNotesLists();} return;}
  const ed=e.target.closest('[data-note-edit]');
  if(ed){editingNoteId=ed.dataset.noteEdit; refreshNotesLists(); const box=document.querySelector('[data-note="'+editingNoteId+'"] textarea'); if(box){box.focus(); box.setSelectionRange(box.value.length,box.value.length);} return;}
  const sv=e.target.closest('[data-note-save]');
  if(sv){const id=sv.dataset.noteSave; const box=document.querySelector('[data-note="'+id+'"]'); const ta=box?box.querySelector('textarea'):null; if(ta) updateNoteText(id,ta.value); editingNoteId=null; refreshNotesLists(); return;}
  if(e.target.closest('[data-note-cancel]')){editingNoteId=null; refreshNotesLists();}
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){closeVideoModal();closeLightbox();closeAuthModal();}
  if(e.key==='Tab'&&document.getElementById('videoModal')?.classList.contains('open')){
    const f=[document.querySelector('.video-close'),document.getElementById('videoModalFallback'),document.querySelector('#videoModalWrap iframe'),document.querySelector('#videoModalWrap video')].filter(Boolean);
    if(f.length){const first=f[0],last=f[f.length-1]; if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();} else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}
  }
});
window.addEventListener('hashchange',router);
updateAuthUI();
handleEmailLinkReturn().finally(()=>router());
