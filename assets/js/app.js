/* ================= LabMaster SPA ================= */
const ALL_TESTS = [...(window.TESTS_A||[]), ...(window.TESTS_B||[])];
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
 'LC9LABPts7M':{src:'assets/videos/venipuncture-hmsb.webm', poster:'assets/images/phlebotomy.jpg', credit:'المصدر والترخيص: Wikimedia Commons — HMSB Venipuncture Skill Demonstration (Public Domain)', creditUrl:'https://commons.wikimedia.org/wiki/File:HMSB_Venipuncture_-_Skill_Demonstration.webm'},
 'OYPB0iiJI1M':{src:'assets/videos/venipuncture-bd.webm', poster:'assets/images/order-draw-hands.jpg', credit:'المصدر والترخيص: Wikimedia Commons — BD Vacutainer venipuncture (CC BY-SA 4.0)', creditUrl:'https://commons.wikimedia.org/wiki/File:Video_of_venipuncture_(blood_draw_or_collection)_using_the_BD_Vacutainer_product..webm'}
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
function openVideoModal(vid,title){
  const m=document.getElementById('videoModal');
  if(!m) return;
  const local=SELF_HOSTED[vid];
  const wrapEl=document.getElementById('videoModalWrap');
  if(local){
    wrapEl.innerHTML=`<video controls autoplay playsinline preload="metadata" poster="${local.poster}" style="width:100%;height:100%;display:block;background:#000"><source src="${local.src}" type="video/webm">متصفحك لا يدعم تشغيل الفيديو المدمج — جرّب متصفحًا أحدث.</video>`;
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
}
function bindVideos(scope=document){
  scope.querySelectorAll('.video-facade').forEach(el=>{
    const play=()=>openVideoModal(el.dataset.vid, el.dataset.title);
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
        <form class="hero-search" id="heroSearch"><input id="heroQ" placeholder="ابحث وانت بتكتب… جرّب C ثم CB ثم CBC" autocomplete="off" spellcheck="false" autocorrect="off" autocapitalize="off" data-gramm="false"><button type="submit">ابحث</button></form>
        <div class="search-suggest" id="heroSuggest"></div>
      </div>
      <div class="hero-tags">${[['CBC','cbc'],['وظائف الكبد','lft'],['سكر صائم','fbs'],['β-hCG','beta-hcg'],['مزرعة بول','urine-culture'],['PSA','psa']].map(([x,id])=>`<a href="#test/${id}" title="افتح شرح ${x} مباشرة">${x} ←</a>`).join('')}</div>
      <div class="hero-stats">
        <div><b>${TESTS_ALL.length}</b><span>تحليلًا كاملًا</span></div>
        <div><b>${DEPARTMENTS.length}</b><span>أقسام معمل</span></div>
        <div><b>${CONDITIONS.length}</b><span>شرط تحليل</span></div>
        <div><b>${(typeof VIDEOS!=='undefined'?VIDEOS.length:0)}</b><span>فيديو مضمّن</span></div>
      </div>
    </div>
    <figure class="hero-img" style="margin:0">${imgOrFallback('assets/images/hero-lab.jpg','إيدين بجوانت تحمل رف أنابيب دم ملونة على جهاز التحليل الآلي')}<figcaption style="background:rgba(11,42,74,.82);color:#cfe8ec;font-size:12px;padding:7px 14px;text-align:center">تحميل أنابيب عينات الدم على جهاز التحليل الآلي — صورة حقيقية Wikimedia Commons</figcaption></figure>
  </div></section>

  <section class="section"><div class="container">
    <div class="section-head"><span class="kicker">مسار التعلّم</span><h2>من الصفر لحد الشغل: 5 مستويات</h2><p>الموقع مبني كما يحدث داخل المعمل بالترتيب، لا كمعلومات متفرقة.</p></div>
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
    <div class="section-head"><span class="kicker">الأقسام</span><h2>أقسام المعمل الرئيسية</h2></div>
    <div class="grid grid-4">
      ${(typeof DEPARTMENTS!=='undefined'?DEPARTMENTS:[]).map(d=>{const n=TESTS_ALL.filter(t=>t.dept===d.key).length;return `
      <div class="card"><div class="dept-icon">${d.icon}</div><h3>${d.ar}</h3><p style="font-size:13px;color:var(--teal);font-weight:700">${d.en}</p><p>${d.desc}</p>
      <p style="margin-top:10px"><a href="#tests" data-dept-link="${d.key}">عرض ${n} تحاليل ←</a></p></div>`}).join('')}
    </div>
  </div></section>

  <section class="section"><div class="container">
    <div class="section-head"><span class="kicker">الأكثر طلبًا</span><h2>تحاليل لازم تتقنها</h2></div>
    <div class="grid grid-3">${featured.map(testCard).join('')}</div>
  </div></section>

  <section class="section" style="background:#fff"><div class="container two-col">
    <div class="card">
      <h3>🩸 ترتيب سحب الأنابيب — Order of Draw</h3>
      <p>الخطأ الأشهر للمبتدئ: سحب بنفسجي قبل سيترات يلوث التجلط بـEDTA. اتعلم الترتيب مرة واحدة:</p>
      <div class="img-frame" style="margin-top:14px"><img loading="lazy" src="assets/images/order-draw-hands.jpg" alt="سحب الدم بأنابيب ملونة الأغطية بإيدين بجوانت" style="width:100%;height:185px;object-fit:cover;object-position:center 35%" onerror="this.style.display='none'"><p class="caption">أنابيب السحب الحقيقية — لون الغطاء يدل على المادة المضافة</p></div>
      <div class="order-steps" style="grid-template-columns:repeat(3,1fr);margin-top:10px">${ORDER_OF_DRAW.map(t=>`<div class="order-step" style="--cap:${t.hex};--cap-t:${['#9b6dd6','#27ae60','#c0392b','#333333'].includes(t.hex)?'#fff':'#0b2a4a'}"><span class="order-num">${t.n}</span><span><strong dir="ltr">${t.name}</strong><small>${t.ar}</small></span></div>`).join('')}</div>
      <p style="margin-top:10px"><a class="btn" href="#phlebotomy">دليل السحب الكامل</a></p>
    </div>
    <div class="card">
      <h3>📋 شروط التحاليل اللي بتسأل عنها كل يوم</h3>
      <p>صيام الدهون؟ 24 ساعة بول؟ امتناع السائل المنوي؟ كل الشروط من ملف Alfa 2026 في صفحة واحدة قابلة للبحث.</p>
      <ul style="margin:12px 0;padding-inline-start:20px;color:var(--muted)">
        <li>دهون الدم: صيام 10–12 ساعة</li><li>منحنى السكر: 150 جم كربوهيدرات × 3 أيام</li><li>مزرعة بول: منتصف البول ولا مضاد 48 ساعة</li><li>PSA: امتناع 3 أيام عن فحص/منظار بروستاتا</li>
      </ul>
      <a class="btn btn-ghost" href="#conditions">كل الشروط</a>
    </div>
  </div></section>

  <section class="section"><div class="container">
    <div class="section-head"><span class="kicker">شاهد واتعلم</span><h2>فيديوهات عملية داخل الموقع</h2><p>اضغط تشغيل ويبدأ الفيديو هنا — لا حاجة لفتح يوتيوب.</p></div>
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
    <div style="font-size:26px">${t.icon||'🧪'}</div>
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
    <div class="section-head"><span class="kicker">قاعدة التحاليل</span><h2>كل التحاليل من السحب للنتيجة</h2><p>ابحث بالعربي أو الإنجليزي أو الاختصار (CBC، LFT، β-hCG…). كل تحليل: العينة والأنبوبة، السحب، طريقة المعمل، القيم الطبيعية، تفسير العالي والواطي والـPattern، نوتس، حالة وسؤال وفيديو.</p></div>
    <div class="toolbar">
      <div class="search-wrap" style="flex:1;min-width:230px"><input type="search" id="tq" style="width:100%" placeholder="🔍 ابحث وانت بتكتب… C ← CB ← CBC" value="${esc(q0)}" autocomplete="off" spellcheck="false" autocorrect="off" autocapitalize="off" data-gramm="false"><div class="search-suggest" id="testsSuggest"></div></div>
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
  const prepTxt = DP[t.dept] || 'تُنقل العينة مسماة ومطابقة للطلب في الوقت والحرارة الصحيحة، وتُرفض عند التكسير الشديد أو نقص الحجم أو الجلطة أو التأخير عن حدود الثبات.';
  const sterile = ['microbiology','urine'].includes(t.dept);
  return [
    ['الشروط والتحضير قبل السحب', `${t.prep}. وسجّل على الطلب بيانات المريض ووقت آخر أكل/جرعة/دورة وأي أدوية مؤثرة — نصف دقة النتيجة يبدأ من هنا.`],
    ['جمع العيّنة', `${t.sample} في ${t.tube} بحجم ${t.volume}. ${sterile?'الجمع المعقم (ومنتصف التبول في البول) يمنع التلوث الذي يبطل المزرعة ويغيّر العدّ.':'اتبع ترتيب السحب (Order of Draw)، املأ كل أنبوبة لعلامتها، واقلّبها فورًا العدد المناسب لمادتها.'}`],
    ['النقل والاستلام والحفظ', prepTxt],
    ['الطريقة في المعمل', t.method],
    ['الجهاز — اسمه ووظيفته', `${dev.d}. لماذا هذا الجهاز؟ ${dev.w}`],
    ['المعايرة وضبط الجودة QC', 'قبل تشغيل أي عينة: قياس فارغ (Blank) ثم معايرة (Calibration) بمعايرات معلومة التركيز، ثم كنترولات داخلية (طبيعي/مرضي) يجب أن تقع في مجالها. أي انحراف يوقف التشغيل حتى يُصلح السبب — لا تُبلَّغ أي نتيجة بلا QC سليم.'],
    ['التشغيل وقراءة النتيجة الخام', 'تُشغَّل العينة على الجهاز وتُقرأ النتيجة الأولية مع تنبيهات الجهاز (Flags). أي علم انحراف يستدعي مراجعة يدوية: شريحة دم في CBC، إعادة تخفيف في المناعة، أو فحص مجهرى في السوائل والمزارع — قبل اعتماد الرقم.'],
    ['الحساب والمراجعة والتقرير', 'تُراجع النتيجة مقارنة بالمجال المرجعي وبقيم المريض السابقة (Delta Check)، وتُبلَّغ القيم الحرجة للطبيب فورًا (مع تسجيل المستلِم والوقت)، ثم يُعتمد التقرير. وتُحفظ بقية العينة مدة سياسة المعمل لإعادة التحليل عند الحاجة.']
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
  const RI=(typeof REPORT_INFO!=='undefined'?REPORT_INFO:{})[t.id];
  let lines;
  if(RI&&RI.example&&RI.example.length){
    lines=RI.example.map(r=>({name:r[0],val:r[1],unit:r[2],ref:r[3],flag:r[4]}));
  }else{
    lines=t.ref.slice(0,6).map(r=>({name:r[0],val:'________',unit:r[2],ref:r[1],flag:'H / L / —'}));
  }
  const C=(RI&&RI.comments)||{};
  const comments=[];
  if(C.high) comments.push({label:'تعليق ارتفاع',text:C.high});
  else if(!RI&&t.high&&t.high.length) comments.push({label:'تعليق ارتفاع',text:`${t.abbr} خارج المجال الأعلى — يُرجى الربط بالحالة السريرية وباقي نتائج البروفايل، والتعليق التفسيري النهائي للطبيب المعالج.`});
  if(C.low) comments.push({label:'تعليق انخفاض',text:C.low});
  else if(!RI&&t.low&&t.low.length) comments.push({label:'تعليق انخفاض',text:`${t.abbr} دون المجال المرجعي — يُرجى الربط بالحالة السريرية وباقي نتائج البروفايل، والتعليق التفسيري النهائي للطبيب المعالج.`});
  comments.push({label:'تبليغ قيمة حرجة',text:C.critical||`قيمة حرجة (${t.abbr}): تم إبلاغ الطبيب المعالج هاتفيًا في الساعة ____ واستلمها د. ____ (سجّل الاسم والوقت في سجل التبليغ).`});
  if(C.note) comments.push({label:'ملحوظة تقرير',text:C.note});
  if(C.reject) comments.push({label:'رفض عينة / إعادة سحب',text:C.reject});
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
    <div style="font-size:34px">${t.icon||'🧪'}</div>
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
      <button class="btn" onclick="window.print()">🖨️ اطبع نوتس التحليل</button>
      <button class="btn btn-ghost" id="bmBtn">${isBookmarked(t.id)?'⭐ محفوظ في المفضلة':'☆ احفظ في المفضلة'}</button>
      <a class="btn btn-ghost" href="#phlebotomy">قواعد السحب العامة</a>
    </div>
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
  bm.addEventListener('click',()=>{toggleBookmark(t.id);bm.textContent=isBookmarked(t.id)?'⭐ محفوظ في المفضلة':'☆ احفظ في المفضلة';});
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
function bookmarks(){try{return JSON.parse(localStorage.getItem('labmaster_bm')||'[]')}catch(e){return[]}}
function isBookmarked(id){return bookmarks().includes(id)}
function toggleBookmark(id){let b=bookmarks();b=b.includes(id)?b.filter(x=>x!==id):[...b,id];localStorage.setItem('labmaster_bm',JSON.stringify(b));}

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
      <div class="img-frame"><img loading="lazy" src="assets/images/tubes-butterfly.jpg" alt="طقم سحب دم Vacutainer بإبرة فراشة وحامل أنبوبة" style="width:100%;height:100%;object-fit:cover;object-position:center 45%;min-height:260px" onerror="this.style.display='none'"><p class="caption">طقم سحب الدم Vacutainer: إبرة فراشة (Butterfly) + حامل + أنبوبة — صورة حقيقية Wikimedia Commons</p></div>
      <div class="block" style="margin:0"><h2>🎬 شاهد السحب الصحيح داخل الموقع</h2>
        ${videoCard('LC9LABPts7M','Phlebotomy: Venipuncture Procedure','Medical Lab Lady Gill')}
        <div style="margin-top:14px">${videoCard('OYPB0iiJI1M','Order of Draw — ترتيب الأنابيب','RegisteredNurseRN')}</div>
      </div>
    </div>

    <div class="block" style="margin-top:18px"><h2>🧭 ترتيب السحب الرسمي Order of Draw</h2>
      <p style="color:var(--muted)">السبب الحقيقي: (١) مزرعة الدم أولًا لأنها لازم تفضل معقمة، وأغطية باقي الأنابيب غير معقمة. (٢) أنبوبة السيترات قبل أنابيب السيرم لأن منشّطات التجلط الموجودة في أنابيب السيرم تلوّث اختبارات التجلط وتطوّل PT/aPTT كذبًا. (٣) EDTA قبل أنبوبة الفلورايد لأن أي أثر EDTA يرفع البوتاسيوم ويخفض الكالسيوم في عينة الجلوكوز. أي انتقال لمادة أنبوبة للأنبوبة اللي بعدها عبر الإبرة يغيّر النتيجة.</p>
      <div class="img-frame" style="max-width:920px;margin:16px auto 4px">
        <img loading="lazy" src="assets/images/order-draw-hands.jpg" alt="إيدين بجوانت تمسكان أنابيب سحب دم أثناء السحب" style="width:100%;height:380px;object-fit:cover;object-position:center 38%" onerror="this.style.display='none'">
        <p class="caption">سحب فعلي بأنابيب Vacutainer ملونة الأغطية — لاحظ اختلاف ألوان الأغطية حسب الأنبوبة (صورة حقيقية: Blood donation test tubes — Wikimedia Commons)</p>
      </div>
      <div class="order-steps">${(typeof ORDER_OF_DRAW!=='undefined'?ORDER_OF_DRAW:[]).map(t=>`<div class="order-step" style="--cap:${t.hex};--cap-t:${['#9b6dd6','#27ae60','#c0392b','#333333'].includes(t.hex)?'#fff':'#0b2a4a'}"><span class="order-num">${t.n}</span><span><strong dir="ltr">${t.name}</strong><small>${t.ar}</small></span></div>`).join('')}</div>
      <div class="warn-box" style="margin:16px 0 0"><h2>قاعدة العقل</h2><p style="margin:0">لو سحبت سرنجة وملأت الأنابيب منها: املأ مزرعة الدم ثم <strong>السيترات</strong>؟ لا — الترتيب نفسه مع السرنجة: سيترات ← سيرم ← هيبارين ← EDTA ← رمادي، وتجنب الحقن العنيف الذي يكسر الكريات. ولو عندك أنبوبة EDTA واحدة لـCBC وسيترات لـPT: اجعل السيترات أولًا دائمًا.</p></div>
    </div>

    <div class="block"><h2>🧪 دليل الأنابيب الكامل Tube Guide</h2>
      <div class="toolbar" style="box-shadow:none;margin-bottom:12px"><input type="search" id="tubeq" placeholder="ابحث بلون/تحليل… بنفسجي، PT، سكر"><span class="count-note" id="tubecount"></span></div>
      <div class="two-col" style="margin-bottom:14px">
        <div class="img-frame"><img loading="lazy" src="assets/images/blood-tubes-basket.jpg" alt="أنابيب سحب دم بنفسجية EDTA وذهبية في سلة معمل" style="width:100%;height:230px;object-fit:cover;object-position:center 60%" onerror="this.style.display='none'"><p class="caption">أنابيب حقيقية: بنفسجي EDTA (CBC) وذهبي/أصفر (سيرم) — Wikimedia Commons</p></div>
        <div class="img-frame"><img loading="lazy" src="assets/images/phlebotomy-students.jpg" alt="طلبة سحب يتدربون على أذرع تدريب" style="width:100%;height:230px;object-fit:cover;object-position:center 35%" onerror="this.style.display='none'"><p class="caption">التدريب العملي على السحب قبل لمس مريض حقيقي</p></div>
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
          <li><strong>التقرير والتسليم والاحتفاظ:</strong> طباعة/إرسال وتخزين بقايا العينة حسب سياستها (ثلاجة/تجميد) لإعادة عند اللزوم.</li>
        </ol>
        <div class="img-frame" style="margin-top:14px">${imgOrFallback('assets/images/centrifuge.jpg','جهاز طرد مركزي لفرز عينات الدم')}<p class="caption">الطرد المركزي — فصل السيرم عن الجلطة قبل التحليل</p></div>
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
            <li><strong>صدمة كهربائية:</strong> افصل مصدر الكهرباء أولًا ولا تلمس المصاب قبل إبعاد الخطر، ثم قيّم التنفس والنبض واطلب إسعافًا.</li>
            <li><strong>كسر (Fracture):</strong> ثبّت الطرف المصاب كما هو دون تحريكه واطلب تقييمًا؛ لا تعيد العظمة لمكانها.</li>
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
    <div class="section-head"><span class="kicker">من ملف Alfa 2026</span><h2>شروط واحتياطات التحاليل الطبية</h2><p>الصيام والامتناع والتوقيتات والتجميعات — الشروط التي تغيّر النتيجة لو أُهملت. ابحث باسم التحليل.</p></div>
    <div class="toolbar"><input type="search" id="cq" placeholder="🔍 ابحث: صيام، بول، سائل منوي، PSA…"><span class="count-note" id="ccount"></span></div>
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
  const letters=['الكل',...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')];
  $app.innerHTML=`<section class="section"><div class="container">
    <div class="section-head"><span class="kicker">Diagnostic Abbreviations</span><h2>قاموس اختصارات التحاليل</h2><p>أهم الاختصارات التي ستقابلها في الروشتات والتقارير والسيستم — من ملف الاختصارات المرفق مع إثراء بالشائع في الشغل.</p></div>
    <div class="az-index" id="azIdx">${letters.map((L,i)=>`<button data-L="${L}" class="${i===0?'on':''}">${L}</button>`).join('')}</div>
    <div class="toolbar"><input type="search" id="aq" placeholder="🔍 ابحث: CBC، كلى، درقية…"><span class="count-note" id="acount"></span></div>
    <div style="overflow-x:auto;background:#fff;border:1px solid var(--line);border-radius:var(--radius);box-shadow:var(--shadow)"><table class="tbl"><thead><tr><th>الاختصار</th><th>المعنى بالعربي</th><th>English</th></tr></thead><tbody id="abody"></tbody></table></div>
  </div></section>`;
  let L='الكل';
  const draw=()=>{
    const q=document.getElementById('aq').value.trim().toLowerCase();
    const list=abbrs.filter(a=>{
      const hay=(a[0]+' '+a[1]+' '+a[2]).toLowerCase();
      return (L==='الكل'||a[0].toUpperCase().startsWith(L)) && (!q||hay.includes(q));
    });
    document.getElementById('acount').textContent=list.length+' اختصار';
    document.getElementById('abody').innerHTML=list.length?list.map(a=>`<tr><td><strong dir="ltr" style="color:var(--teal)">${esc(a[0])}</strong></td><td>${esc(a[1])}</td><td dir="ltr" style="text-align:right">${esc(a[2])}</td></tr>`).join(''):`<tr><td colspan="3" class="empty">لا نتائج.</td></tr>`;
  };
  document.querySelectorAll('#azIdx button').forEach(b=>b.addEventListener('click',()=>{L=b.dataset.L;document.querySelectorAll('#azIdx button').forEach(x=>x.classList.toggle('on',x===b));draw();}));
  document.getElementById('aq').addEventListener('input',draw); draw();
}

/* ================= VIDEOS PAGE ================= */
function renderVideos(){
  document.title='مكتبة الفيديوهات | LabMaster';
  const vids=(typeof VIDEOS!=='undefined'?VIDEOS:[]);
  const groups=typeof VIDEO_GROUPS!=='undefined'?VIDEO_GROUPS:{};
  $app.innerHTML=`<section class="section"><div class="container">
    <div class="section-head"><span class="kicker">تعلّم بالمشاهدة</span><h2>مكتبة الفيديوهات التعليمية</h2><p>فيديوهات مضمّنة تعمل داخل الموقع مباشرة (اضغط صورة الفيديو للتشغيل هنا). ليست شرطًا أن تكون بالعربية — المهم أنها موثوقة وتصف الخطوات صح.</p></div>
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
const ANALYZER_PARAMS=[
 {id:'hb', label:'الهيموجلوبين Hb', unit:'g/dl', group:'صورة الدم CBC', testId:'cbc', m:[13,17], f:[12,15.5], pregF:[11,15.5], critLo:7},
 {id:'wbc', label:'كرات الدم البيضاء WBC', unit:'×10³/µL', group:'صورة الدم CBC', testId:'cbc', lo:4, hi:11, critHi:30, critLo:1},
 {id:'platelet', label:'الصفائح Platelets', unit:'×10³/µL', group:'صورة الدم CBC', testId:'cbc', lo:150, hi:400, critLo:50},
 {id:'mcv', label:'متوسط حجم الكرية MCV', unit:'fL', group:'صورة الدم CBC', testId:'cbc', lo:80, hi:100},
 {id:'neut', label:'Neutrophils %', unit:'%', group:'صورة الدم CBC', testId:'cbc', lo:40, hi:70},
 {id:'lymph', label:'Lymphocytes %', unit:'%', group:'صورة الدم CBC', testId:'cbc', lo:20, hi:45},
 {id:'eos', label:'Eosinophils %', unit:'%', group:'صورة الدم CBC', testId:'cbc', lo:1, hi:6},
 {id:'retic', label:'الشبكيات Reticulocytes', unit:'%', group:'صورة الدم CBC', testId:'reticulocyte', lo:0.5, hi:1.5},
 {id:'esr', label:'سرعة الترسيب ESR', unit:'mm/hr', group:'الالتهاب', testId:'esr', m:[0,15], f:[0,20]},
 {id:'crp', label:'CRP', unit:'mg/L', group:'الالتهاب', testId:'crp', lo:0, hi:10},
 {id:'alt', label:'ALT', unit:'U/L', group:'وظائف الكبد', testId:'lft', lo:0, hi:40},
 {id:'ast', label:'AST', unit:'U/L', group:'وظائف الكبد', testId:'lft', lo:0, hi:40},
 {id:'alp', label:'ALP', unit:'U/L', group:'وظائف الكبد', testId:'lft', lo:40, hi:130},
 {id:'ggt', label:'GGT', unit:'U/L', group:'وظائف الكبد', testId:'lft', lo:9, hi:50},
 {id:'bilit', label:'بيليروبين كلي', unit:'mg/dl', group:'وظائف الكبد', testId:'lft', lo:0.2, hi:1.2},
 {id:'bilid', label:'بيليروبين مباشر', unit:'mg/dl', group:'وظائف الكبد', testId:'lft', lo:0, hi:0.3},
 {id:'albumin', label:'الألبومين', unit:'g/dl', group:'وظائف الكبد', testId:'lft', lo:3.5, hi:5},
 {id:'inr', label:'INR', unit:'—', group:'التجلط', testId:'pt-inr', lo:0.9, hi:1.1, critHi:5},
 {id:'aptt', label:'aPTT', unit:'sec', group:'التجلط', testId:'aptt', lo:25, hi:35},
 {id:'fibrinogen', label:'فيبرينوجين', unit:'mg/dl', group:'التجلط', testId:'fibrinogen', lo:200, hi:450, critLo:100},
 {id:'creatinine', label:'الكرياتينين', unit:'mg/dl', group:'وظائف الكلى', testId:'kft', m:[0.7,1.3], f:[0.6,1.1]},
 {id:'urea', label:'اليوريا Urea', unit:'mg/dl', group:'وظائف الكلى', testId:'kft', lo:15, hi:40},
 {id:'egfr', label:'eGFR (محسوب)', unit:'ml/min', group:'وظائف الكلى', testId:'kft', lo:90, hi:999, critLo:15},
 {id:'na', label:'الصوديوم Na', unit:'mmol/L', group:'الأملاح', testId:'electrolytes', lo:135, hi:145, critLo:120, critHi:160},
 {id:'k', label:'البوتاسيوم K', unit:'mmol/L', group:'الأملاح', testId:'electrolytes', lo:3.5, hi:5.1, critLo:2.8, critHi:6},
 {id:'ca', label:'كالسيوم كلي', unit:'mg/dl', group:'الأملاح والعظام', testId:'calcium-vitd', lo:8.5, hi:10.5, critLo:6, critHi:13},
 {id:'mg', label:'المغنيسيوم', unit:'mg/dl', group:'الأملاح والعظام', testId:'mg-phosphate', lo:1.7, hi:2.2},
 {id:'phos', label:'الفوسفات', unit:'mg/dl', group:'الأملاح والعظام', testId:'mg-phosphate', lo:2.5, hi:4.5},
 {id:'vitd', label:'فيتامين D (25-OH)', unit:'ng/ml', group:'الأملاح والعظام', testId:'calcium-vitd', lo:30, hi:999},
 {id:'pth', label:'PTH', unit:'pg/ml', group:'الأملاح والعظام', testId:'pth', lo:15, hi:65},
 {id:'fbs', label:'سكر صائم FBS', unit:'mg/dl', group:'السكر', testId:'fbs', lo:70, hi:99, critLo:54, critHi:450},
 {id:'pp2h', label:'سكر بعد الأكل بساعتين', unit:'mg/dl', group:'السكر', testId:'ppbs-ogtt', lo:70, hi:140},
 {id:'hba1c', label:'التراكمي HbA1c', unit:'%', group:'السكر', testId:'hba1c', lo:0, hi:5.7},
 {id:'chol', label:'كوليسترول كلي', unit:'mg/dl', group:'الدهون', testId:'lipid', lo:0, hi:200},
 {id:'ldl', label:'LDL', unit:'mg/dl', group:'الدهون', testId:'lipid', lo:0, hi:100},
 {id:'hdl', label:'HDL', unit:'mg/dl', group:'الدهون', testId:'lipid', m:[40,999], f:[50,999]},
 {id:'tg', label:'الدهون الثلاثية TG', unit:'mg/dl', group:'الدهون', testId:'lipid', lo:0, hi:150, critHi:500},
 {id:'tsh', label:'TSH', unit:'mIU/L', group:'الغدة الدرقية', testId:'thyroid', lo:0.4, hi:4.5, pregF:[0.1,3]},
 {id:'ft4', label:'FT4', unit:'ng/dl', group:'الغدة الدرقية', testId:'thyroid', lo:0.9, hi:1.7},
 {id:'ft3', label:'FT3', unit:'pg/ml', group:'الغدة الدرقية', testId:'thyroid', lo:2.3, hi:4.2},
 {id:'antitpo', label:'Anti-TPO', unit:'IU/ml', group:'الغدة الدرقية', testId:'thyroid-antibodies', lo:0, hi:34},
 {id:'iron', label:'الحديد Serum Iron', unit:'µg/dl', group:'الحديد والفيتامينات', testId:'iron-b12', lo:60, hi:170},
 {id:'ferritin', label:'فيريتين Ferritin', unit:'ng/ml', group:'الحديد والفيتامينات', testId:'iron-b12', m:[20,250], f:[10,120]},
 {id:'tibc', label:'TIBC', unit:'µg/dl', group:'الحديد والفيتامينات', testId:'iron-b12', lo:250, hi:400},
 {id:'b12', label:'فيتامين B12', unit:'pg/ml', group:'الحديد والفيتامينات', testId:'iron-b12', lo:200, hi:900},
 {id:'folate', label:'الفولات Folate', unit:'ng/ml', group:'الحديد والفيتامينات', testId:'iron-b12', lo:5, hi:999},
 {id:'psa', label:'PSA (ذكور)', unit:'ng/ml', group:'أورام', testId:'psa', lo:0, hi:4},
 {id:'afp', label:'AFP', unit:'ng/ml', group:'أورام', testId:'afp', lo:0, hi:10},
 {id:'troponin', label:'التروبونين (حسب الطريقة)', unit:'ng/L', group:'القلب', testId:'troponin', lo:0, hi:14, critHi:100},
 {id:'acr', label:'ACR بالبول', unit:'mg/g', group:'البول', testId:'urine-acr', lo:0, hi:30},
 {id:'ldh', label:'LDH', unit:'U/L', group:'إنزيمات أخرى', testId:'ck-ldh', lo:140, hi:280},
];
const AN_BY_ID=Object.fromEntries(ANALYZER_PARAMS.map(p=>[p.id,p]));
function anRange(p,sex,preg){
  if(preg && p.pregF) return p.pregF;
  if(sex==='female') return p.f||[p.lo,p.hi];
  if(sex==='male') return p.m||[p.lo,p.hi];
  return p.m||p.f||[p.lo,p.hi];
}
function anStatus(p,v,sex,preg){
  const [lo,hi]=anRange(p,sex,preg);
  if(p.critLo!==undefined && v<=p.critLo) return 'crit';
  if(p.critHi!==undefined && v>=p.critHi) return 'crit';
  if(v<lo) return 'low';
  if(v>hi) return 'high';
  return 'normal';
}
function renderResults(){
  document.title='قراءة النتائج والـPatterns | LabMaster';
  $app.innerHTML=`<section class="section"><div class="container">
    <div class="section-head"><span class="kicker">المرحلة 4 من المسار</span><h2>ازاي تقرأ النتيجة؟ Patterns أولًا</h2><p>التحليل الواحد لا يُقرأ منعزلًا: الأنماط (Patterns) هي لغة المعمل. اقرأ الأنماط الأشهر، ثم أدخل نتائجك المتعددة في محلّل النتائج بالأسفل واضغط «حلّل».</p></div>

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
          <select id="anSex"><option value="male">ذكر</option><option value="female">أنثى</option></select>
        </label>
        <label>العمر (سنة)
          <input type="number" id="anAge" min="1" max="120" value="30">
        </label>
        <label class="an-check"><input type="checkbox" id="anPreg"> حامل</label>
      </div>
      <div class="preset-btns" id="anPresets">
        <span style="font-weight:800;color:var(--navy);align-self:center">بروفايلات جاهزة:</span>
        <button type="button" data-preset="cbc">صورة دم</button>
        <button type="button" data-preset="liver">كبد</button>
        <button type="button" data-preset="kidney">كلى وأملاح</button>
        <button type="button" data-preset="diabeteslipid">سكر ودهون</button>
        <button type="button" data-preset="thyroid">غدة درقية</button>
      </div>
      <div id="anRows"></div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:6px">
        <button type="button" class="btn btn-ghost" id="anAdd">+ أضف نتيجة تحليل</button>
        <button type="button" class="btn" id="anGo" style="font-size:18px;padding:12px 38px">🔍 حلّل</button>
        <button type="button" class="btn btn-ghost" id="anClear">مسح الكل</button>
      </div>
    </div>

    <div class="block" id="analysisReport" style="display:none">
      <h2>📋 تقرير التحليل التعليمي</h2>
      <div id="anOut"></div>
      <div class="no-print" style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px">
        <button type="button" class="btn" onclick="window.print()">🖨️ طباعة التقرير</button>
        <button type="button" class="btn btn-ghost" id="anCopy">📋 نسخ التقرير نصيًا</button>
        <span id="anCopyMsg" style="align-self:center;color:var(--green);font-weight:800"></span>
      </div>
      <p style="color:var(--muted);font-size:13px;margin-top:12px">⚠️ هذا التقرير تعليمي منظم لربط النتائج ببعضها وفهم الأنماط المحتملة، وليس تشخيصًا طبيًا. القيم الحرجة أو الأعراض الخطيرة تستدعي تقييمًا طبيًا فوريًا، والمجالات تختلف حسب طريقة المعمل.</p>
    </div>

    <div class="warn-box"><h2>🚨 قيم حرجة Critical Values — بلّغ فورًا</h2>
      <p>أمثلة (سياسة معملك تحكم): بوتاسيوم <span class="num">≥6.0</span> أو <span class="num">≤2.8</span> · صوديوم <span class="num">≤120</span> أو <span class="num">≥160</span> · جلوكوز <span class="num">≤54</span> أو <span class="num">≥450–500</span> · تنبيه سكر <span class="num">&lt;70</span> · كالسيوم <span class="num">≤6</span> أو <span class="num">≥13</span> · Hb <span class="num">≤7</span> · صفائح <span class="num">≤50 ألف</span> مع نزيف · INR (وارفارين) <span class="num">≥5</span> · تروبونين صاعد حاد · غازات/لاكتات حرجة. الصفتان الذهبيتان: <strong>تحقّق من سلامة العينة أولًا بسرعة، ثم بلّغ الطبيب المسؤول وسجّل من استلم البلاغ ووقته.</strong></p>
    </div>
  </div></section>`;
  /* ===== Analyzer wiring ===== */
  const anGroups=[...new Set(ANALYZER_PARAMS.map(p=>p.group))];
  const anOptions=sel=>anGroups.map(g=>`<optgroup label="${esc(g)}">${ANALYZER_PARAMS.filter(p=>p.group===g).map(p=>`<option value="${p.id}" ${p.id===sel?'selected':''}>${esc(p.label)} (${esc(p.unit)})</option>`).join('')}</optgroup>`).join('');
  const anRowsEl=document.getElementById('anRows');
  function anAddRow(pid='hb',val=''){
    const row=document.createElement('div');row.className='an-row';
    row.innerHTML=`<select class="an-param">${anOptions(pid)}</select>
      <input type="number" step="any" class="an-val" placeholder="القيمة" value="${val}">
      <span class="an-unit"></span>
      <button type="button" class="an-remove" title="احذف">✕</button>`;
    const sel=row.querySelector('.an-param'), inp=row.querySelector('.an-val'), unit=row.querySelector('.an-unit');
    const upd=()=>{unit.textContent=AN_BY_ID[sel.value]?.unit||'';};
    sel.addEventListener('change',upd); upd();
    row.querySelector('.an-remove').addEventListener('click',()=>{row.remove(); if(!anRowsEl.children.length) anAddRow();});
    anRowsEl.appendChild(row);
    inp.focus(); inp.select?.();
  }
  anAddRow('hb'); anAddRow('wbc'); anAddRow('platelet');
  document.getElementById('anAdd').addEventListener('click',()=>anAddRow());
  document.getElementById('anClear').addEventListener('click',()=>{anRowsEl.innerHTML='';anAddRow();document.getElementById('analysisReport').style.display='none';document.getElementById('anOut').innerHTML='';});
  const PRESETS={cbc:['hb','wbc','platelet','mcv','neut','lymph'],liver:['alt','ast','alp','ggt','bilit','bilid','albumin'],kidney:['creatinine','urea','egfr','na','k','ca'],diabeteslipid:['fbs','hba1c','chol','ldl','hdl','tg'],thyroid:['tsh','ft4','ft3','antitpo']};
  document.querySelectorAll('#anPresets [data-preset]').forEach(b=>b.addEventListener('click',()=>{anRowsEl.innerHTML='';(PRESETS[b.dataset.preset]||[]).forEach(id=>anAddRow(id));}));
  document.getElementById('anSex').addEventListener('change',e=>{document.getElementById('anPreg').checked=e.target.value!=='female'?false:document.getElementById('anPreg').checked;});

  function runAnalysis(){
    const sex=document.getElementById('anSex').value;
    const age=parseFloat(document.getElementById('anAge').value)||null;
    const preg=sex==='female'&&document.getElementById('anPreg').checked;
    const entries=[];
    anRowsEl.querySelectorAll('.an-row').forEach(r=>{
      const pid=r.querySelector('.an-param').value;
      const v=parseFloat(r.querySelector('.an-val').value);
      if(!isNaN(v)) entries.push({pid,v,p:AN_BY_ID[pid]});
    });
    const out=document.getElementById('anOut'), report=document.getElementById('analysisReport');
    if(!entries.length){report.style.display='block';out.innerHTML='<div class="finding finding-warn"><h3>⚠️ لا توجد قيم مدخلة</h3><p>أدخل قيمة واحدة على الأقل ثم اضغط «حلّل».</p></div>';report.scrollIntoView({behavior:'smooth'});return;}
    const flags=entries.map(e=>({...e,status:anStatus(e.p,e.v,sex,preg),range:anRange(e.p,sex,preg)}));
    const M={}; flags.forEach(f=>{M[f.pid]=f;}); // last value wins for pattern rules; troponin exceptions below
    const val=id=>M[id]?.v, st=id=>M[id]?.status;
    const hi=id=>st(id)==='high'||st(id)==='crit', lo=id=>st(id)==='low', norm=id=>st(id)==='normal';
    const findings=[], suggestions=new Set();
    const F=(level,title,body,pts)=>findings.push({level,title,body,pts:pts||[]});
    const crits=flags.filter(f=>f.status==='crit');
    if(crits.length) F('crit','🚨 قيم حرجة تحتاج تقييمًا طبيًا فوريًا', 'وُجدت قيم في النطاق الحرج حسب سياسات المعامل الشائعة. تحقق أولًا من سلامة العينة (خاصة البوتاسيوم من التكسير) ثم تواصل مع الطبيب فورًا ولا تنتظر.', crits.map(f=>`${f.p.label} = ${f.v} ${f.p.unit} (المجال ${f.range[0]}–${f.range[1]})`));
    /* Diabetes */
    const dmCrit=[]; if(M.fbs&&val('fbs')>=126)dmCrit.push('صائم ≥126'); if(M.hba1c&&val('hba1c')>=6.5)dmCrit.push('تراكمي ≥6.5%'); if(M.pp2h&&val('pp2h')>=200)dmCrit.push('بعد الأكل ≥200');
    const preDm=[]; if(M.fbs&&val('fbs')>=100&&val('fbs')<=125)preDm.push('صائم 100–125'); if(M.hba1c&&val('hba1c')>=5.7&&val('hba1c')<6.5)preDm.push('تراكمي 5.7–6.4%'); if(M.pp2h&&val('pp2h')>=140&&val('pp2h')<200)preDm.push('بعد الأكل 140–199');
    if(dmCrit.length>=2) F('alert','🩸 سكر في المجال التشخيصي عبر أكثر من مؤشر',`استوفى ${dmCrit.length} معايير (${dmCrit.join('، ')}) — نمط متوافق بقوة مع داء السكري. التأكيد الطبي والبدء بالخطة العلاجية وفحص الكلى والعين والقدم أساسيات.`,['متوسط السكر التقديري من التراكمي = '+(M.hba1c?Math.round(28.7*val('hba1c')-46.7):'غير متاح من مدخلاتك')]);
    else if(dmCrit.length===1) F('alert','🩸 مؤشر سكري واحد في المجال التشخيصي',`المؤشر المحقق: ${dmCrit.join('، ')}. تشخيص السكري يحتاج عادة تأكيدًا بمؤشر ثانٍ في يوم مختلف (أو أعراض كلاسيكية مع جلوكوز عشوائي ≥200) — أعد القياس بتجهيز صحيح وراجع طبيبك.`);
    else if(preDm.length) F('warn','🍬 ما قبل السكري (Prediabetes)',`المؤشرات الحدّية: ${preDm.join('، ')}. هذه نافذة ذهبية للوقاية بنمط الحياة ومتابعة دورية كل 3–6 شهور، وعلاج بالميتفورمين لمن يقرره الطبيب حسب عوامل الخطر.`);
    if(M.fbs&&M.hba1c&&((val('fbs')>=126)!==(val('hba1c')>=6.5))&&(val('fbs')>=100||val('hba1c')>=5.7)) F('info','🔀 تعارض جزئي بين الصائم والتراكمي',`الصائم ${val('fbs')} mg/dl بينما التراكمي ${val('hba1c')}% — قد يكون الصائم غير صحيح التجهيز/توترًا حادًا، أو التراكمي متأثرًا بأنيميا/نزيف/نقل دم. أعد الصائم بجوع حقيقي 8–12 ساعة وقارن الاتجاه لا قيمة واحدة.`);
    if(dmCrit.length||preDm.length){ if(!M.acr) suggestions.add('Urine ACR (ألبومين/كرياتينين بالبول) لفحص الكلى السكري المبكر إن لم يُطلب بعد'); if(!M.egfr&&!M.creatinine) suggestions.add('كرياتينين وeGFR لمتابعة وظيفة الكلى مع السكر'); }
    /* Liver */
    const cell=hi('alt')||hi('ast'), chol=hi('alp')||hi('ggt')||hi('bilit');
    if(cell&&chol) F('warn','🫁 نمط كبدي مختلط (خلوي + ركودي)',`إنزيمات كبدية مرتفعة على محوري الاستقلاب والركود معًا (ALT/AST وALP/GGT/بيليروبين). النمط المختلط يحتاج تقييم كبد وتصويرًا وأدوية مراجعة وفيروسات بأمر الطبيب.`);
    else if(cell) F('warn','🫁 نمط كبدي خلوي (Hepatocellular)',`ALT/AST هما المرتفعان أساسًا مقابل ALP/GGT — وجهة بحثية: دهون كبد، فيروسات، كحول، أدوية/أعشاب سامة للكبد. ALT أكثر نوعية للكبد من AST.`, M.ast&&M.alt&&val('ast')>2*val('alt')?['AST أعلى من ALT بأكثر من الضعف — راجع الكحول وضرر عضلات/تكسير دم كاحتمالات مرافقة']:[]);
    else if(chol) F('warn','🫁 نمط كبدي ركودي صفراوي (Cholestatic)',`ALP/GGT والبيليروبين في المقدمة — وجهة بحثية: انسداد قناة/حصوة، دواء، أو مرض صفراوي ذاتي. GGT المرتفع مع ALP يؤكد المصدر الكبدي-الصفراوي لا العظمي.`);
    if(M.bilit&&M.bilid&&hi('bilit')){
      const frac=val('bilit')?val('bilid')/val('bilit'):0;
      if(frac>=0.5) F('info','🟡 بيليروبين مباشر غالب (مباشر/كلي ≥50%)','نمط انسدادي/ركودي داخل أو خارج الكبد أكثر منه تكسير دم. تصوير قنوات صفراوية بيد الطبيب عند استمراره.');
      else if(frac<0.3) F('info','🟡 بيليروبين غير مباشر غالب (مباشر/كلي <30%)','وجهة بحثية: تكسير دم (مع فقر دم وLDH وشبكيات) أو معالجة كبدية غير مكتملة/متلازمات وراثية حميدة. قارنه بالهيموجلوبين والشريحة.');
    }
    if(lo('albumin')&&(hi('bilit')||hi('alt')||hi('ast'))) F('alert','🫁 علامات ضعف تصنيع كبدي محتملة',`ألبومين منخفض مع اضطراب كبدي آخر — الألبومين المنخفض وحده قد يكون كلوى/تغذية/التهابًا، لكن اجتماعه مع بيليروبين وإنزيمات شاذة يوجّه لتقييم وظيفة تصنيع الكبد (مع INR وبروثرومبين) بسرعة بيد طبيب كبد.`);
    if(cell||chol){ if(!M.inr) suggestions.add('PT/INR مع وظائف الكبد لتقييم قدرة التصنيع الكبدي'); if(!M.alt&&!M.ast) suggestions.add('ALT/AST لتحديد نمط الكبد إن لم تُقم بهما'); }
    /* Kidney */
    const creatHi=hi('creatinine'), egfrLow=M.egfr&&(val('egfr')<60);
    if(creatHi||egfrLow){
      const lv=M.egfr?('eGFR='+val('egfr')):(M.egfr===undefined?'أدخل eGFR لتصنيف المرحلة بدقة':'');
      F('alert','🫘 قصور/تراجع وظيفة كلوية محتمل',`كرياتينين/eGFR خارج المجال (${lv||'كرياتينين مرتفع'}). الفرق الحاد (أيام) عن المزمن (يبقى <60 لأكثر من 3 شهور) يغيّر الأولوية: الصاعد السريع يحتاج تقييمًا عاجلًا للجفاف والانسداد والأدوية السامة، والمستقر المنخفض يحتاج تصنيف مرحلة ومتابعة كلى وضغط وسكر.`, M.urea&&M.creatinine&&val('urea')/Math.max(val('creatinine'),0.01)>20?['اليوريا مرتفعة نسبيًا أكثر من الكرياتينين — نمط محتمل للجفاف/ما قبل كلوي أو بروتين عالٍ/نزيف هضمي، أكّده بالحالة السريرية']:[]);
    }
    if(M.acr&&(val('acr')>=30)) F(hi('acr')||val('acr')>300?'alert':'warn','🫘 تسرب ألبومين بالبول (ACR مرتفع)',`ACR = ${val('acr')} mg/g ${val('acr')>300?'(الماكروألبومينوريا — ضرر كلوي واضح)':'(الميكروألبومينوريا — اعتلال مبكر قابل للإبطاء بضبط الضغط والسكر)'}${creatHi||egfrLow?' مع تراجع وظيفة كلوية — الصورة كلوية متقدمة أكثر.':'. تأكد بتكرار صباحي (2 من 3) بعد استبعاد عدوى البول والمجهود الشديد.'}`);
    if((creatHi||egfrLow||hi('acr'))&&!M.na) suggestions.add('صوديوم وبوتاسيوم وكالسيوم وفوسفات مع الكلى (مضاعفات الأملاح)');
    if((creatHi||egfrLow)&&!M.acr&&!M.egfr) suggestions.add('eGFR محسوب + تحليل بول وACR لتصنيف وتشخيص سبب التراجع الكلوي');
    /* Anemia */
    if(lo('hb')){
      const mc = M.mcv?(lo('mcv')?'صغيرة الكريات (MCV منخفض)':hi('mcv')?'ضخمة الكريات (MCV مرتفع)':'طبيعية الكريات (MCV طبيعي)'):'بدون MCV لا يمكن تصنيف حجم الكريات';
      const pts=[`الهيموجلوبين ${val('hb')} g/dl — تصنيف الحجم: ${mc}`];
      if(lo('ferritin')||(hi('tibc')&&lo('iron'))) pts.push('نمط نقص حديد: فيريتين منخفض/شبكة ربط عالية — مصدر فقد دم خفي (خاصة هضمي عند الرجال وكبار السن) يُبحث عنه طبيًا');
      else if(M.ferritin&&norm('ferritin')&&M.tibc&&!hi('tibc')) pts.push('فيريتين طبيعي مع TIBC غير مرتفع — فكّر في أنيميا مرض مزمن/التهاب أكثر من نقص حديد صِرف');
      if(lo('b12')) pts.push('فيتامين B12 منخفض — خطر ضرر عصبي لا ينتظر تصحيح الأنيميا؛ عالجه بيد الطبيب ولا تكتفِ بالفولات');
      if(lo('folate')&&!lo('b12')) pts.push('فولات منخفضة — حمل/كحول/سوء تغذية وأدوية أسباب محتملة');
      if(hi('retic')) pts.push('شبكيات مرتفعة: النخاع يرد بقوة — وجهة فقد دم/تكسير (قارن بالبيليروبين غير المباشر وLDH)');
      if(lo('retic')&&M.retic) pts.push('شبكيات منخفضة رغم الأنيميا: المشكلة في إنتاج النخاع/الركيزة لا في الفقد وحده');
      if(M.retic) {} else suggestions.add('Reticulocytes لمعرفة هل النخاع منتج أم فاشل');
      if(!(M.iron||M.ferritin)) suggestions.add('دراسات حديد (Ferritin/Iron/TIBC) وB12 وفولات لتصنيف الأنيميا');
      F(val('hb')<=7?'crit':'warn','🩸 أنيميا (هيموجلوبين منخفض)', pts.join(' — '), pts);
    } else if(hi('hb')) F('info','🩸 هيموجلوبين مرتفع','جفاف مؤقت، إقامة مرتفعات/تدخين، أو كثرة حمر. أعد بجوع/ترطيب طبيعي وراجع السياق السريري قبل أي تشخيص نخاعي.');
    /* Infection / WBC */
    if(hi('wbc')||hi('crp')){
      if(hi('wbc')&&hi('neut')) F('info','🦠 نمط متوافق مع عدوى بكتيرية أكثر منه فيروسية',`كرات بيضاء مرتفعة مع غلبة العدلات${M.crp&&hi('crp')?' وCRP مرتفع ('+val('crp')+' mg/L)':''} — قارن بمزرعة/مصدر العدوى ولا تعتمد على الرقم وحده لاختيار مضاد.`);
      else if(hi('wbc')&&hi('lymph')) F('info','🦠 نمط لمفاوي (فيروسي محتمل)',`ارتفاع كرات الدم البيضاء بغلبة الليمفوسايتات قد يوجّه لفيروس/أحادي نوى — CRP المنخفض نسبيًا يقوي الاحتمال.`);
      else if(M.crp&&hi('crp')) F('info','🔥 التهاب/عدوى بمؤشر CRP مرتفع',`CRP = ${val('crp')} mg/L — مؤشر التهاب حاد الطور لا يحدد المسبب وحده؛ ارتفاعه الشديد مع WBC يرفع احتمال البكتيري ويحتاج مصدرًا ومزرعة عند الحاجة.`);
      if(hi('eos')) F('info','🤧 إيوزينوفيليا (كرات حمضية مرتفعة)','حساسية/ربو أو طفيليات أنسجة محتملة — قارن بالتاريخ والبراز والحساسية.');
    }
    /* Thyroid */
    if(M.tsh&&(M.ft4||M.ft3)){
      const tHi=hi('tsh'), tLo=lo('tsh'), fHigh=hi('ft4')||hi('ft3'), fLow=lo('ft4');
      if(tHi&&fLow) F('alert','🦋 خمول درقية أولي صريح',`TSH مرتفع مع FT4 منخفض — الغدة نفسها كسولة. احتياج علاج ليفوثيروكسين ومتابعة TSH بعد 6 أسابيع من أي تعديل بيد الغدد.`);
      else if(tLo&&fHigh) F('alert','🦋 فرط درقية أولي صريح',`TSH مقموع مع هرمونات حرة مرتفعة — أسباب محتملة جريفز/عقدة سامة/درقيت. TRAb يميز جريفز عند الاشتباه${preg?', والحمل بمستويات عالية يحتاج تقييمًا نسائيًا-غدديًا سريعًا':''}.`);
      else if(tHi&&norm('ft4')) F('warn','🦋 خمول درقية تحت إكلينيكي',`TSH مرتفع وFT4 طبيعي — متابعة دورية، وعلاج يُنظر فيه بالأعراض والحمل وAnti-TPO الموجب.`);
      else if(tLo&&norm('ft4')) F('warn','🦋 فرط درقية تحت إكلينيكي',`TSH منخفض وهرمونات حرة طبيعية — متابعة وإعادة، وراجع أدوية الدرقية الزائدة والبيوتين المتداخل.`);
      if(preg&&hi('tsh')) F('alert','🤰 TSH مرتفع أثناء الحمل',`مجال الحمل للثلث الأول أضيق (~0.1–2.5) — ارتفاعه يحتاج تقييم غدد/نسا سريعًا لأن نقص الدرق الأمومي يؤثر على نمو دماغ الجنين.`);
    } else if(M.tsh) F('info','🦋 TSH وحيدًا بلا FT4',`TSH = ${val('tsh')} mIU/L — للتفسير الكامل أضف FT4 (والبيوتين/ليفوثيروكسين نفسه قبل السحب يشوّهان الصورة).`);
    if(M.antitpo&&hi('antitpo')) F('info','🛡️ أجسام مضادة للغدة الدرقية موجبة (Anti-TPO)',`توجّه لمناعة درقية ذاتية (هاشيموتو غالبًا) وقد تسبق الخمول بسنوات — تعني المتابعة لا العلاج بالرقم وحده، وتُتابع بحذر في الحمل.`);
    /* Lipids */
    if(M.ldl&&hi('ldl')) F(val('ldl')>=190?'alert':'warn','🫀 كوليسترول ضار مرتفع (LDL)',`LDL = ${val('ldl')} mg/dl${val('ldl')>=190?' — ارتفاع شديد يستحق تقييم ستاتين مكثف وحذق عائلي وراثي (FH محتمل)':''}. الخطر الكلي يقرره الطبيب بجملة عوامل (ضغط/تدخين/سكر/عمر) لا بـLDL وحده.`);
    if(M.tg&&hi('tg')) F(val('tg')>=500?'crit':'warn','🫀 دهون ثلاثية مرتفعة',`TG = ${val('tg')} mg/dl${val('tg')>=500?' — نطاق يهدد بالتهاب بنكرياس حاد، ضبط سكر وكحول ودهون عاجل بيد الطبيب':''}. أعد صائمًا 10–12 ساعة قبل الحكم النهائي.`);
    if(M.chol&&M.hdl){ const non=val('chol')-val('hdl'); if(non>=160) F('warn','🫀 Non-HDL مرتفع',`Non-HDL (= الكلي − HDL) = ${Math.round(non)} mg/dl — مؤشر خطر شامل أدق من الكلي وحده عند ارتفاع الدهون الثلاثية.`);
    }
    if(M.hdl&&lo('hdl')) F('info','🫀 HDL منخفض (واقية قليلة)',`HDL = ${val('hdl')} mg/dl — تدخين وخمول وسمنة مركزية أسباب شائعة؛ الرياضة والإقلاع عن التدخين أهم علاج له لا دواء مباشر غالبًا.`);
    /* Electrolytes / bone */
    if(M.k&&hi('k')&&!crits.some(c=>c.pid==='k')) F('warn','⚡ بوتاسيوم مرتفع',`K = ${val('k')} mmol/L — أولًا استبعد التكسير الوهمي في العينة (عصر دراع/تورنيكيته طويلة) بإعادة سحب نظيفة، ثم راجع الكلى والأدوية بأمر الطبيب. البوتاسيوم الصاعد مع ECG شاذ حالة طارئة.`);
    if(M.k&&lo('k')) F('warn','⚡ بوتاسيوم منخفض',`K = ${val('k')} mmol/L — قيء/إسهال/مدرات أسباب شائعة؛ نقص المغنيسيوم المرافق يمنع تصحيح البوتاسيوم حتى يُعوَّض (Mg=`+(M.mg?val('mg'):'غير مقاس — أضِفه')+`).`);
    if(M.na&&(lo('na')||hi('na'))) F(lo('na')&&val('na')<=125?'alert':'warn','⚖️ اضطراب صوديوم',`Na = ${val('na')} mmol/L — ${lo('na')?'قد يكون حقيقيًا مخففًا بالماء (مدرات/SIADH/قصور درقي/كظري) أو كاذبًا بجلوكوز/دهون عالية ساحبة للماء — قارن بجلوز الدم والأوزمولالية':'جفاف وفقد ماء نسبيًا غالبًا — صلّح السبب لا الملح وحده'}. التصحيح السريع خطير دماغيًا ويكون طبيًا مراقبًا.`);
    if(M.ca&&(hi('ca')||lo('ca'))){
      if(hi('ca')&&hi('pth')) F('alert','🦴 كالسيوم مرتفع مع PTH مرتفع','نمط فرط جار درقية أولي — لا تعطِ كالسيوم/فيتامين د إضافيًا قبل تقييم غدد (حصوات وعظام وكلى أهداف التقييم).');
      else if(lo('ca')&&M.vitd&&lo('vitd')&&hi('pth')) F('warn','🦴 نقص كالسيوم ثانوي لنقص فيتامين د','كالسيوم منخفض + فيتامين د منخفض + PTH تعويضي مرتفع — علاج نقص D والكالسيوم بيد الطبيب مع متابعة النمط لا الكالسيوم وحده.');
      else if(lo('ca')&&M.albumin&&lo('albumin')) F('info','🦴 كالسيوم كلي منخفض مع ألبومين منخفض','قد يكون كاذبًا: نصف الكالسيوم مربوط بالألبومين. الكالسيوم الأيوني (أو المصحح = Ca + 0.8×(4−Albumin)) هو الحكم قبل العلاج.');
      else if(hi('ca')) F('warn','🦴 كالسيوم مرتفع',`Ca = ${val('ca')} mg/dl — صحّح بالألبومين ثم قارن بـPTH وVit D والكرياتينين والأدوية (كاكسيوم/ثيازيد).`);
    }
    if(M.ferritin&&hi('ferritin')&&M.iron&&M.tibc&&val('tibc')>0){
      const sat=val('iron')/val('tibc')*100;
      if(sat>=45) F('alert','🧲 نمط فرط حديد/تحميل حديدي محتمل',`فيريتين مرتفع مع تشبع ترانسفيرين محسوب ≈ ${Math.round(sat)}% (حديد/TIBC) — التهاب وحده يرفع الفيريتين بلا هذا التشبع. تقييم حمل حديد وكبد بيد طبيب قبل أي تبرع/علاج.`);
      else F('info','🧲 فيريتين مرتفع بلا تشبع حديدي مرتفع','أقرب لكونه بروتين التهاب حاد الطور من تحميل حديد — فسّره مع CRP والكبد بدل إفراغ دم تجريبي.');
    }
    if(M.b12&&lo('b12')) F(lo('hb')?'alert':'warn','💊 نقص فيتامين B12',`B12 = ${val('b12')} pg/ml — الخطر ليس الأنيميا فقط بل الضرر العصبي (تنميل وتوازن) الذي قد يصير غير قابل للعكس إن تأخر. لا تعالجه بالفولات وحده أبدًا — سبب النقص (معدة/أمعاء/حمية/دواء) يُبحث عنه.`);
    /* Coagulation */
    if((M.inr||M.aptt)&&(hi('inr')||hi('aptt')||lo('platelet'))){
      let patt='';
      if(hi('inr')&&!hi('aptt')) patt='نمط المسار الخارجي غالبًا (وارفارين/نقص فيتامين K/عامل VII)';
      else if(hi('aptt')&&!hi('inr')) patt='نمط المسار الداخلي غالبًا (هيبارين/هيموفيليا/نقص عوامل داخلية)';
      else if(hi('inr')&&hi('aptt')) patt='كلا المسارين مطوّلان — مشترك/كبد/استهلاك DIC محتمل';
      if(lo('platelet')&&hi('inr')&&lo('fibrinogen')) F('crit','🩸 نمط DIC محتمل (استهلاكي نزفي)',`صفيحات منخفضة + PT/INR مطوّل + فيبرينوجين منخفض — صورة استهلاك عوامل وصفائح. هذه حالة طوارئ مستشفى: أعد التأكيد بسيترات كاملة غير متجلطة وابلغ الطبيب فورًا.`);
      else F('warn','🩸 اضطراب تجلط/نزف محتمل',patt+'. راجع أدوية السيولة والهيبارين والحمل والكبد، ووثّق أي نزف قبل أي إجراء جراحي.');
    }
    /* Cardiac */
    if(M.troponin){
      const trops=flags.filter(f=>f.pid==='troponin').map(f=>f.v);
      if(trops.length>=2){
        const a=trops[0], b=trops[trops.length-1];
        if(b>a*1.2&&b>a+10) F('alert','❤️ تروبونين صاعد (نمط حاد)',`من ${a} إلى ${b} ng/L عبر العينات — الصعود الساقط هو تعريف إصابة عضلة قلب حادة حتى يثبت العكس (احتشاء/التهاب عضلة/إجهاد شديد). ECG وألم الصدر والطوارئ تحسم. أضف عينة ثالثة عند الشك.`);
        else if(a>b*1.2) F('info','❤️ تروبونين هابط','اتجاه هابط بعد ذروة — إصابة سابقة قائمة بمرحلة تعافٍ مخبرية؛ القرار السريري للقلب حسب الألم والـECG والاتجاه الكامل.');
        else F('info','❤️ تروبونين مستقر نسبيًا','لا تغيّر حاد واضح بين العينتين — الارتفاع الثابت المنخفض قد يكون مزمنًا (كلى/قلب) والطبيعي المتكرر مطمئن أكثر. النمط السريري أولى.');
      } else if(hi('troponin')) F('alert','❤️ تروبونين مرتفع بعينة واحدة',`قيمة ${val('troponin')} ng/L فوق حد الـ99th — بعينة واحدة لا يمكن تمييز الحاد من المزمن: أعد بعد 1–3 ساعات (أضف نفس المؤشر مرة ثانية أعلاه) مع ECG وتقييم قلب عاجل عند ألم صدر.`);
      else F('good','❤️ تروبونين ضمن المجال',`عينة واحدة طبيعية مبكرًا (أول ساعة ألم) لا تستبعد احتشاء القلب وحده — التسلسل والـECG هما الأمان.`);
    }
    /* PSA / AFP / ACR specifics already kidney; PSA */
    if(M.psa&&sex==='male'&&hi('psa')) F(val('psa')>=10?'alert':'warn','🎗️ PSA مرتفع (رجال)',`PSA = ${val('psa')} ng/ml — تضخم حميد والتهاب وتدخلات بروستاتا حديثة ترفعه أيضًا. المنطقة 4–10 رمادية: الحرّ % والمتابعة الزمنية والفحص يقررون مسار المسالك قبل أي خزعة، والرقم الثابت عبر سنوات أطمئن من الصاعد السريع.`);
    if(M.afp&&hi('afp')&&!preg) F('warn','🎗️ AFP مرتفع',`AFP = ${val('afp')} ng/ml — مع كبد متليف/فيروسي الصعود المتسلسل إنذار سرطان كبد يحتاج أشعة فورية، ومع الحمل الطبيعي (غير مدخل هنا) أو التهاب كبد حاد قد يرتفع مؤقتًا.`);
    if(M.bilit&&hi('bilit')&&lo('hb')&&hi('ldh')) suggestions.add('تقييم تكسير دم: Reticulocytes وLDH وهابتوجلوبين وشريحة دم (إن لم تُقم بعد)');
    if(!findings.length&&flags.every(f=>f.status==='normal')) F('good','✅ لا أنماط شاذة في النتائج المدخلة',`كل المؤشرات (${flags.length}) ضمن مجالات البالغين المرجعية لجنسك${preg?' وحملك':''} ولا نمط متقاطع مقلق ظهر من المدخلات. هذا لا يعني «صحة كاملة» — الأعراض والفحص وباقي التحاليل غير المدخلة جزء من الحكم الطبي.`);
    if(entries.length<3) F('info','🧩 تحليل محدود بالمدخلات الحالية',`أدخلت ${entries.length} نتيجة فقط — أضف بقية البروفايل (صورة دم/كبد/كلى/سكر حسب سياقك) وسيتحسن دقة الأنماط كثيرًا. البروفايلات الجاهزة أعلاه تختصر الإدخال.`);
    /* suggestions from missing key tests per abnormal system */
    const sevOrder={crit:0,alert:1,warn:2,info:3,good:4};
    findings.sort((a,b)=>sevOrder[a.level]-sevOrder[b.level]);
    const counts={crit:flags.filter(f=>f.status==='crit').length,high:flags.filter(f=>f.status==='high').length,low:flags.filter(f=>f.status==='low').length,normal:flags.filter(f=>f.status==='normal').length};
    document.getElementById('analysisReport').style.display='block';
    let plain=`تقرير تحليل تعليمي — LabMaster\nالجنس: ${sex==='male'?'ذكر':'أنثى'}${preg?' (حامل)':''} | العمر: ${age||'غير مدخل'}\n`;
    const flagRows=flags.map(f=>{
      const [l,h]=f.range;
      const chip=f.status==='crit'?'<span class="flag-chip flag-crit">🚨 حرج</span>':f.status==='high'?'<span class="flag-chip flag-high">⬆ مرتفع</span>':f.status==='low'?'<span class="flag-chip flag-low">⬇ منخفض</span>':'<span class="flag-chip flag-normal">✓ طبيعي</span>';
      const t=TESTS_ALL.find(x=>x.id===f.p.testId);
      plain+=`${f.p.label}: ${f.v} ${f.p.unit} [${l}–${h}] — ${f.status}\n`;
      return `<tr><td><strong>${esc(f.p.label)}</strong><br><small style="color:var(--muted)">${esc(f.p.group)}</small></td><td><strong>${f.v}</strong> ${esc(f.p.unit)}</td><td dir="ltr" style="text-align:right">${l} – ${h}</td><td>${chip}</td><td>${t?`<a href="#test/${t.id}">شرح التحليل ←</a>`:''}</td></tr>`;
    }).join('');
    findings.forEach(f=>{plain+=`\n[${f.level.toUpperCase()}] ${f.title}\n${f.body}\n`;});
    if(suggestions.size){plain+='\nتحاليل مقترح إكمالها:\n'+[...suggestions].map(s=>'- '+s).join('\n');}
    out.innerHTML=`
      ${counts.crit?`<div class="finding finding-crit"><h3>🚨 تنبيه: ${counts.crit} قيمة حرجة</h3><p>تأكد من سلامة العينة بسرعة ثم تواصل طبيًا فورًا — لا تنتظر إعادة مجدولة.</p></div>`:''}
      <div class="report-summary">
        <span class="flag-chip flag-normal">✓ طبيعي: ${counts.normal}</span>
        <span class="flag-chip flag-high">⬆ مرتفع: ${counts.high}</span>
        <span class="flag-chip flag-low">⬇ منخفض: ${counts.low}</span>
        ${counts.crit?`<span class="flag-chip flag-crit">🚨 حرج: ${counts.crit}</span>`:''}
        <span class="flag-chip flag-normal">إجمالي النتائج: ${flags.length}</span>
        <span style="color:var(--muted)">(${sex==='male'?'ذكر':'أنثى'}${preg?' · حامل':''}${age?' · '+age+' سنة':''})</span>
      </div>
      <div style="overflow-x:auto"><table class="tbl"><thead><tr><th>المؤشر</th><th>النتيجة</th><th>المجال المرجعي</th><th>الحالة</th><th>مرجع التحليل</th></tr></thead><tbody>${flagRows}</tbody></table></div>
      <h3 style="color:var(--navy);font-family:Cairo,sans-serif;margin:18px 0 10px">الأنماط المستنتجة عبر نتائجك معًا</h3>
      ${findings.map(f=>`<div class="finding finding-${f.level}"><h3>${esc(f.title)}</h3><p>${esc(f.body)}</p>${f.pts&&f.pts.length?`<ul>${f.pts.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}</div>`).join('')}
      ${suggestions.size?`<div class="finding finding-info"><h3>🧪 تحاليل مقترح إكمالها لإحكام الصورة</h3><ul>${[...suggestions].map(s=>`<li>${esc(s)}</li>`).join('')}</ul><p style="margin-top:6px;font-size:13px">الاقتراحات تعليمية لتوجيه سؤالك للطبيب، لا طلبات طبية تلقائية.</p></div>`:''}`;
    out.dataset.plain=plain;
    report.scrollIntoView({behavior:'smooth'});
  }
  document.getElementById('anGo').addEventListener('click',runAnalysis);
  document.getElementById('anCopy').addEventListener('click',async()=>{
    const txt=document.getElementById('anOut').dataset.plain||'';
    const msg=document.getElementById('anCopyMsg');
    try{await navigator.clipboard.writeText(txt);msg.textContent='✅ نُسخ التقرير';}catch(e){msg.textContent='تعذّر النسخ التلقائي — انسخ من التقرير يدويًا';}
    setTimeout(()=>msg.textContent='',3500);
  });
}

/* ================= ROUTER ================= */
function setActiveNav(key){document.querySelectorAll('[data-nav]').forEach(a=>a.classList.toggle('active',a.dataset.nav===key));}
function router(){
  const h=location.hash.replace(/^#/,'')||'home';
  const [page,arg]=h.split('/');
  document.getElementById('mainNav').classList.remove('open');
  window.scrollTo({top:0});
  if(page==='home'||page===''){renderHome();setActiveNav('home');}
  else if(page==='phlebotomy'){renderPhlebotomy();setActiveNav('phlebotomy');}
  else if(page==='tests'){renderTests();setActiveNav('tests');}
  else if(page==='test'&&arg){renderTestDetail(arg);setActiveNav('tests');}
  else if(page==='conditions'){renderConditions();setActiveNav('conditions');}
  else if(page==='abbreviations'){renderAbbreviations();setActiveNav('abbreviations');}
  else if(page==='videos'){renderVideos();setActiveNav('videos');}
  else if(page==='results'){renderResults();setActiveNav('results');}
  else{renderHome();setActiveNav('home');}
}
document.getElementById('menuBtn').addEventListener('click',()=>document.getElementById('mainNav').classList.toggle('open'));
attachAutocomplete('headQ','headSuggest');
document.getElementById('headSearchForm')?.addEventListener('submit',e=>{
  e.preventDefault();
  const q=document.getElementById('headQ').value.trim();
  if(q) location.hash='#tests?q='+encodeURIComponent(q);
});
document.querySelectorAll('[data-close-video]').forEach(el=>el.addEventListener('click',closeVideoModal));
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeVideoModal();});
window.addEventListener('hashchange',router);
router();
