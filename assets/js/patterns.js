/* ================= LabMaster Analyzer — محرك القواعد (C7) =================
   قواعد نقية على ctx فقط (بدون DOM). كل رقم بثوابت منسوبة لمصدر. */
const PATTERN_CONSTANTS = {
  // ADA 2025, diagnosis
  dmFbs:126, dmA1c:6.5, dmPp:200, preFbsLo:100, preFbsHi:125, preA1cLo:5.7, preA1cHi:6.4, prePpLo:140, prePpHi:199,
  // KDIGO 2024, CKD
  gfrG1:90, gfrG2:60, gfrG3a:45, gfrG3b:30, gfrG4:15,
  acrA2:30, acrA3:300,
  // WHO 2020, ferritin for iron deficiency
  ferDefAdult:15, ferDefInflamAdult:70, ferDefInflamChild:30,
  // iron overload pattern
  tsatHigh:45,
  // WHO 2021, semen 5th centile
  semenVol:1.4, semenTotal:39, semenConc:16, semenMotil:42, semenProg:30, semenForms:4,
  // liver
  rHepato:5, rCholestatic:2,        // CIOMS R factor bands (AASLD guidance)
  fib4Low:1.3, fib4High:2.67,       // AASLD practice guidance
  // acid-base
  agLo:8, agHi:12,
  // fluids — Runyon 1992 (SAAG), Light 1972 (criteria)
  saagPortal:1.1,
  lightsProteinRatio:0.5, lightsLdhRatio:0.6, lightsLdhFluidFraction:0.667,
  // CSF (adult reference, JAMA 2006)
  csfWbcHi:5, csfProteinHi:45, csfGlucoseLo:45, csfGlucoseRatioLo:0.6,
};

function anComputeValues(vals, st){
  const v = id => vals(id);
  const out = {};
  // eGFR: reported (from lab) preferred, else computed
  if(v('egfr')!=null) out.egfrReported = v('egfr');
  if(v('creatinine')!=null && st.ageYears!=null){
    const scr = v('creatinine');
    if(st.ageYears>=18){
      const kappa = st.sex==='female'?0.7:0.9;
      const alpha = st.sex==='female'?-0.241:-0.302;
      out.egfr = 142 * Math.pow(Math.min(scr/kappa,1),alpha) * Math.pow(Math.max(scr/kappa,1),-1.200) * Math.pow(0.9938,st.ageYears) * (st.sex==='female'?1.012:1);
      out.egfrEq = 'CKD-EPI 2021';
    }else if(st.ageYears>=1){
      if(st.heightCm){
        const age = st.ageYears, htM = st.heightCm/100;
        let k;
        if(age<12) k = (st.sex==='female'?36.1:39.0) * Math.pow(1.008, age-12);
        else k = (st.sex==='female'?36.1:39.0) * Math.pow(st.sex==='female'?1.023:1.045, age-12);
        out.egfr = k * (htM/scr);
        out.egfrEq = 'CKiD U25';
      }else{
        out.egfrNeedsHeight = true;
      }
    }
  }
  if(out.egfrReported!=null){ out.egfr = out.egfrReported; out.egfrEq = 'من المعمل'; }
  if(v('hba1c')!=null) out.eag = 28.7*v('hba1c')-46.7;
  if(v('chol')!=null && v('hdl')!=null) out.nonhdl = v('chol')-v('hdl');
  if(st.ageYears!=null && st.ageYears>=18 && v('ast')!=null && v('alt')!=null && v('platelet')) out.fib4 = (st.ageYears*v('ast'))/(v('platelet')*Math.sqrt(v('alt')));
  if(v('na')!=null && v('cl')!=null && v('hco3')!=null) out.ag = v('na')-(v('cl')+v('hco3'));
  if(v('ca')!=null && v('albumin')!=null) out.cacorr = v('ca')+0.8*(4.0-v('albumin'));
  const gluc = v('fbs')!=null?v('fbs'):v('pp2h');
  if(v('csfglucose')!=null && gluc) out.csfRatio = v('csfglucose')/gluc;
  if(v('albumin')!=null && v('fluidalbumin')!=null) out.saag = v('albumin')-v('fluidalbumin');
  if(v('iron')!=null && v('tibc')) out.tsat = v('iron')/v('tibc')*100;
  return out;
}

function buildCtx(flags, st){
  const byId = {};
  for(const f of flags){
    if(!byId[f.pid]) byId[f.pid]=[];
    byId[f.pid].push(f);
  }
  const last = id => { const a=byId[id]; return a&&a.length?a[a.length-1]:null; };
  const vals = id => { const f=last(id); return (f && typeof f.v==='number' && !f.suspect)?f.v:null; };
  const ctx = {
    st,
    constants: PATTERN_CONSTANTS,
    ageAssumed: st.ageYears==null,
    count: flags.length,
    v: vals,
    all(id){ return (byId[id]||[]).filter(f=>typeof f.v==='number'&&!f.suspect).map(f=>f.v); },
    q(id){ const f=last(id); return (f && typeof f.v==='string')?f.v:null; },
    st_(id){ const f=last(id); return f?f.status:null; },
    range(id){ const f=last(id); return f?f.range:null; },
    uln(id){ const r=last(id)?.range; return r&&r.hi!=null?r.hi:null; },
    has(id){ return !!last(id); },
    computed: null,
  };
  ctx.computed = anComputeValues(vals, st);
  return ctx;
}

const PATTERN_RULES = [
 {id:'critical', priority:1, level:'crit', needs:['*'], run(ctx){
   const critFlags = (ctx._flags||[]).filter(f=>f.status==='crit');
   if(!critFlags.length) return null;
   return {title:'🚨 قيم حرجة تحتاج تأكيدًا وإبلاغًا فوريًا',
     body:'وُجدت قيم في النطاق الحرج. تحقق أولًا من سلامة العينة (خاصة البوتاسيوم إن كان مرتفعًا بلا سبب ظاهر)، ثم أبلغ الطبيب المسؤول وسجّل من استلم البلاغ ووقته. لا تنتظر إعادة مجدولة.',
     points:critFlags.map(f=>`${f.p.label} = ${f.v} ${f.p.unit} (المجال ${anRangeText(f.range)})`)};
 }},
 {id:'dm_diagnostic', priority:10, level:'alert', needs:['fbs','hba1c','pp2h'], run(ctx){
   const C=ctx.constants, crit=[];
   if(ctx.v('fbs')!=null&&ctx.v('fbs')>=C.dmFbs)crit.push('صائم ≥126');
   if(ctx.v('hba1c')!=null&&ctx.v('hba1c')>=C.dmA1c)crit.push('تراكمي ≥6.5%');
   if(ctx.v('pp2h')!=null&&ctx.v('pp2h')>=C.dmPp)crit.push('بعد الأكل ≥200');
   if(crit.length>=2) return {title:'🩸 سكر في المجال التشخيصي عبر أكثر من مؤشر', body:`استوفى ${crit.length} معايير (${crit.join('، ')}) — نمط متوافق بقوة مع داء السكري. التأكيد الطبي وفحص الكلى (ACR/eGFR) والعين والقدم خطوات تالية يقررها الطبيب.`, points:ctx.computed.eag!=null?[`متوسط السكر التقديري eAG ≈ ${Math.round(ctx.computed.eag)} mg/dl`]:[]};
   if(crit.length===1) return {title:'🩸 مؤشر سكري واحد في المجال التشخيصي', body:`المؤشر المحقق: ${crit.join('، ')}. التشخيص يحتاج عادة تأكيدًا بمؤشر ثانٍ في يوم مختلف (أو أعراض كلاسيكية مع جلوكوز عشوائي ≥200) — أعد القياس بتجهيز صحيح وراجع طبيبك.`};
   return null;
 }},
 {id:'dm_prediabetes', priority:11, level:'warn', needs:['fbs','hba1c','pp2h'], run(ctx){
   const C=ctx.constants;
   if((ctx.v('fbs')!=null&&ctx.v('fbs')>=C.dmFbs)||(ctx.v('hba1c')!=null&&ctx.v('hba1c')>=C.dmA1c)||(ctx.v('pp2h')!=null&&ctx.v('pp2h')>=C.dmPp)) return null;
   const pre=[];
   if(ctx.v('fbs')!=null&&ctx.v('fbs')>=C.preFbsLo&&ctx.v('fbs')<=C.preFbsHi)pre.push('صائم 100–125');
   if(ctx.v('hba1c')!=null&&ctx.v('hba1c')>=C.preA1cLo&&ctx.v('hba1c')<=C.preA1cHi)pre.push('تراكمي 5.7–6.4%');
   if(ctx.v('pp2h')!=null&&ctx.v('pp2h')>=C.prePpLo&&ctx.v('pp2h')<=C.prePpHi)pre.push('بعد الأكل 140–199');
   if(!pre.length) return null;
   return {title:'🍬 ما قبل السكري (Prediabetes)', body:`المؤشرات الحدّية: ${pre.join('، ')}. هذه نافذة للوقاية بتعديل نمط الحياة والمتابعة كل 3–6 شهور، وأي دواء يقرره الطبيب حسب عوامل الخطر.`};
 }},
 {id:'dm_discordant', priority:12, level:'info', needs:['fbs','hba1c'], run(ctx){
   const C=ctx.constants;
   if(ctx.v('fbs')==null||ctx.v('hba1c')==null) return null;
   const a=ctx.v('fbs')>=C.dmFbs, b=ctx.v('hba1c')>=C.dmA1c;
   if(a===b) return null;
   if(ctx.v('fbs')<100&&ctx.v('hba1c')<5.7) return null;
   return {title:'🔀 تعارض جزئي بين الصائم والتراكمي', body:`الصائم ${ctx.v('fbs')} mg/dl بينما التراكمي ${ctx.v('hba1c')}% — قد يكون الصائم غير صحيح التجهيز أو توترًا حادًا، أو التراكمي متأثرًا بأنيميا/نقل دم/هيموغلوبينوباثي. أعد الصائم بجوع حقيقي 8–12 ساعة.`};
 }},
 {id:'a1c_unreliable', priority:13, level:'info', needs:['hba1c'], run(ctx){
   const reasons=[];
   if(ctx.st.pregnant) reasons.push('الحمل (HbA1c ليس اختبار تشخيص للسكري في الحمل)');
   if(ctx.st_('hb')==='low') reasons.push('فقر دم (Hb منخفض)');
   if(ctx.st_('creatinine')==='high') reasons.push('تراجع وظيفة الكلى');
   if(ctx.st_('bilit')==='high') reasons.push('ارتفاع البيليروبين/تكسير دم');
   if(!reasons.length) return null;
   return {title:'📊 عوامل قد تُشوّه التراكمي HbA1c', body:`قد يكون التراكمي غير معبّر بدقة لوجود: ${reasons.join('، ')}. يُفسَّر مع جلوكوز الصائم/بعد الأكل والسياق السريري.`};
 }},
 {id:'liver_rfactor', priority:20, level:'warn', needs:['alt','alp'], run(ctx){
   const alt=ctx.v('alt'), alp=ctx.v('alp');
   if(alt==null||alp==null) return null;
   const ua=ctx.uln('alt'), up=ctx.uln('alp');
   if(!ua||!up) return null;
   const altHigh=ctx.st_('alt')==='high'||ctx.st_('alt')==='crit';
   const alpHigh=ctx.st_('alp')==='high'||ctx.st_('alp')==='crit';
   if(!altHigh&&!alpHigh) return null;
   const R=(alt/ua)/(alp/up);
   let name,workup;
   if(R>=ctx.constants.rHepato){ name='نمط خلوي (Hepatocellular) غالبًا — R='+R.toFixed(1); workup='الوجهة الأولى: دهون كبد وفيروسات وأدوية/أعشاب وكحول.'; }
   else if(R<=ctx.constants.rCholestatic){ name='نمط ركودي صفراوي (Cholestatic) غالبًا — R='+R.toFixed(1); workup='الوجهة الأولى: انسداد قناة/حصوة ودواء ومرض صفراوي ذاتي، مع تصوير قنوات عند الحاجة.'; }
   else { name='نمط كبدي مختلط — R='+R.toFixed(1); workup='يُقيَّم المحوران معًا مع التصوير والأدوية والفيروسات.'; }
   const pts=[];
   if(name.startsWith('نمط خلوي')&&ctx.v('ast')!=null&&ctx.v('alt')&&ctx.v('ast')>2*ctx.v('alt')) pts.push('AST أعلى من ALT بأكثر من الضعف — راجع الكحول وضرر العضلات/تكسير الدم كاحتمالات مرافقة.');
   return {title:'🫁 نمط الكبد بـR Factor', body:`${name}. ${workup} القرار الأخير للطبيب مع التصوير والتحاليل المكملة.`, points:pts};
 }},
 {id:'liver_bilirubin', priority:21, level:'info', needs:['bilit','bilid'], run(ctx){
   const tot=ctx.v('bilit'), dir=ctx.v('bilid');
   if(tot==null||dir==null) return null;
   if(!(ctx.st_('bilit')==='high'||ctx.st_('bilit')==='crit')) return null;
   const frac=tot?dir/tot:0;
   if(frac>=0.5) return {title:'🟡 بيليروبين مباشر غالب', body:`المباشر يشكّل ${Math.round(frac*100)}% من الكلي — نمط ركودي/انسدادي غالبًا (داخل الكبد أو خارجه)، ويحتاج تقييم قنوات صفراوية بيد الطبيب.`};
   if(frac<0.3) return {title:'🟡 بيليروبين غير مباشر غالب', body:`المباشر يشكّل ${Math.round(frac*100)}% فقط من الكلي — وجّه لتكسير دم (مع فقر دم وLDH) أو معالجة كبدية غير مكتملة/متلازمات وراثية حميدة.`};
   return {title:'🟡 بيليروبين مختلط', body:`المباشر يشكّل ${Math.round(frac*100)}% من الكلي — صورة مختلطة تحتاج تقييم كبد وقنوات صفراوية معًا.`};
 }},
 {id:'liver_synthetic', priority:22, level:'alert', needs:['albumin','bilit','alt','ast','inr'], run(ctx){
   if(ctx.st_('albumin')!=='low') return null;
   if(!(ctx.st_('bilit')==='high'||ctx.st_('bilit')==='crit'||ctx.st_('alt')==='high'||ctx.st_('ast')==='high')) return null;
   return {title:'🫁 علامات ضعف تصنيع كبدي محتملة', body:'ألبومين منخفض مع اضطراب كبدي آخر — الألبومين المنخفض وحده قد يكون كلوى/تغذية/التهابًا، لكن اجتماعه مع بيليروبين وإنزيمات شاذة يستدعي تقييم وظيفة تصنيع الكبد بسرعة.', next:ctx.has('inr')?[]:['PT/INR']};
 }},
 {id:'fib4', priority:23, level:'warn', needs:['ast','alt','platelet'], run(ctx){
   const f=ctx.computed.fib4;
   if(f==null||ctx.st.ageYears==null||ctx.st.ageYears<18) return null;
   const C=ctx.constants;
   if(f>C.fib4High) return {title:'🫁 FIB-4 مرتفع (خطر تليف متقدم أعلى)', body:`مؤشر FIB-4 = ${f.toFixed(2)} (أعلى من 2.67) — يشير لاحتمال أعلى لتليف متقدم ويحتاج تقييم كبد (فيبروسكان/تصوير وتحاليل أسباب) بيد طبيب الكبد. المؤشر لا يشخّص بذاته.`};
   if(f>=C.fib4Low) return {title:'🫁 FIB-4 في النطاق المتوسط', body:`مؤشر FIB-4 = ${f.toFixed(2)} (بين 1.3 و2.67) — منطقة وسطى تحتاج متابعة وتقييم أسباب الكبد الدهني/الفيروسي بيد الطبيب.`};
   return {title:'🫁 FIB-4 منخفض الخطر', body:`مؤشر FIB-4 = ${f.toFixed(2)} (أقل من 1.3) — احتمال تليف متقدم منخفض مخبريًا بهذا المؤشر وحده، مع بقاء أهمية متابعة أسباب الكبد.`};
 }},
 {id:'kidney_cga', priority:30, level:'alert', needs:['creatinine','acr'], run(ctx){
   const egfr=ctx.computed.egfr, acr=ctx.v('acr');
   const creatHigh=ctx.st_('creatinine')==='high'||ctx.st_('creatinine')==='crit';
   if(egfr==null&&acr==null&&!creatHigh) return null;
   if(egfr==null&&ctx.computed.egfrNeedsHeight) return {title:'🫘 يحتاج الطول لحساب eGFR تحت 18 سنة', body:'eGFR عند الأطفال يُحسب بمعادلة CKiD U25 وتحتاج الطول (سم) — أضف الطول في الأعلى لإظهاره، ولا تُستخدم معادلة البالغين للطفل.', points:[]};
   const gStage = egfr==null?null:(egfr>=90?'G1':egfr>=60?'G2':egfr>=45?'G3a':egfr>=30?'G3b':egfr>=15?'G4':'G5');
   const aStage = acr==null?null:(acr<30?'A1':acr<=300?'A2':'A3');
   const parts=[];
   if(gStage) parts.push(`مرحلة GFR: ${gStage} (eGFR ≈ ${Math.round(egfr)})`);
   if(aStage) parts.push(`مرحلة الألبومين: ${aStage} (ACR = ${acr} mg/g)`);
   const chronic = (egfr!=null&&egfr<60)||(acr!=null&&acr>=30);
   const pts=[];
   if(creatHigh&&egfr!=null&&egfr>=60&&ctx.st.ageYears!=null&&ctx.st.ageYears<40) pts.push('كرياتينين مرتفع مع eGFR طبيعي عند شاب بالغ العضلات: eGFR أقل دقة عند الكرياتينين الطبيعي — يُقيَّم مع العضلات والدواء وبول.');
   if(ctx.computed.egfrNeedsHeight) pts.push('يحتاج الطول لحسابه تحت 18 سنة.');
   if(!chronic&&!creatHigh) return null;
   return {title:'🫘 مؤشرات كلوية (تصنيف CGA)', body:`${parts.join('، ')}${parts.length?' — ':''}${chronic?'مؤشرات مرض كلوي مزمن إن ثبتت بالتكرار ≥3 شهور (KDIGO).':'تراجع وظيفي يحتاج تقييمًا سريريًا للسبب (جفاف/دواء/انسداد) ومتابعة قصيرة الأجل.'}`, points:pts, next:[...(acr==null?['ACR بالبول']:[]), ...(ctx.v('egfr')==null&&!ctx.has('egfr')?['eGFR محسوب من الكرياتينين والعمر']:[])]};
 }},
 {id:'kidney_prerenal', priority:31, level:'info', needs:['urea','creatinine'], run(ctx){
   const u=ctx.v('urea'), c=ctx.v('creatinine');
   if(u==null||c==null||!(ctx.st_('creatinine')==='high'||ctx.st_('creatinine')==='crit')) return null;
   if(u/c<=20) return null;
   return {title:'🫘 نمط ما قبل كلوي محتمل', body:`نسبة اليوريا/الكرياتينين = ${(u/c).toFixed(1)} (أعلى من 20) مع كرياتينين مرتفع — قد يوجّه لجفاف/نقص تروية كلوي أو حمل بروتيني عالٍ/نزيف هضمي. التأكيد بحالة السوائل والفحص والإدرار بيد الطبيب.`};
 }},
 {id:'anemia_mcv', priority:40, level:'warn', needs:['hb'], run(ctx){
   if(!(ctx.st_('hb')==='low'||ctx.st_('hb')==='crit')) return null;
   const hbL=ctx.v('hb');
   const pts=[`الهيموجلوبين ${hbL} g/dl`];
   if(ctx.st_('mcv')==='low') pts.push('MCV منخفض: صغيرة الكريات (Microcytic)');
   else if(ctx.st_('mcv')==='high') pts.push('MCV مرتفع: ضخمة الكريات (Macrocytic)');
   else if(ctx.st_('mcv')==='normal') pts.push('MCV طبيعي: طبيعية الكريات (Normocytic)');
   else pts.push('بدون MCV لا يمكن تصنيف حجم الكريات');
   const C=ctx.constants;
   const fer=ctx.v('ferritin');
   const inflam = ctx.st_('crp')==='high';
   let ferDef=false;
   if(fer!=null){
     const thr = inflam ? (ctx.st.ageYears!=null&&ctx.st.ageYears<18?C.ferDefInflamChild:C.ferDefInflamAdult) : C.ferDefAdult;
     if(fer<thr) ferDef=true;
   }
   if(ferDef||(ctx.st_('tibc')==='high'&&ctx.st_('iron')==='low')) pts.push('نمط نقص حديد (فيريتين منخفض/شبكة ربط مرتفعة) — مصدر فقد دم خفي يُبحث عنه طبيًا خاصة بغير الشابات');
   else if(fer!=null&&ctx.st_('tibc')!=='high') pts.push('فيريتين غير منخفض مع TIBC غير مرتفع — فكّر في أنيميا المرض المزمن/الالتهاب أكثر من نقص حديد صِرف');
   if(ctx.st_('retic')==='high') pts.push('شبكيات مرتفعة: النخاع يرد (فقد دم أو تكسير) — قارن بالبيليروبين غير المباشر وLDH والشريحة');
   else if(ctx.st_('retic')==='low') pts.push('شبكيات منخفضة رغم الأنيميا: المشكلة في إنتاج النخاع/الركيزة');
   if(ctx.st_('b12')==='low') pts.push('B12 منخفض: ركّز على الخطر العصبي ولا تعالجه بالفولات وحده');
   if(ctx.st_('folate')==='low'&&ctx.st_('b12')!=='low') pts.push('فولات منخفضة: حمل/كحول/سوء تغذية/دواء أسباب محتملة');
   const next=[];
   if(!ctx.has('retic')) next.push('Reticulocytes');
   if(!ctx.has('ferritin')&&!ctx.has('iron')) next.push('دراسات حديد وB12 وفولات');
   return {id:'anemia_mcv', level:hbL<=7?'crit':'warn', title:'🩸 أنيميا (هيموجلوبين منخفض)', body:pts.join(' — ')+'. التصنيف النهائي وسببه بيد الطبيب مع الشريحة وبقية التحاليل.', points:pts, next};
 }},
 {id:'iron_overload', priority:41, level:'alert', needs:['ferritin','iron','tibc'], run(ctx){
   if(!(ctx.st_('ferritin')==='high')) return null;
   const tsat=ctx.computed.tsat;
   if(tsat!=null&&tsat>=ctx.constants.tsatHigh) return {title:'🧲 نمط تحميل حديد محتمل', body:`فيريتين مرتفع مع تشبع ترانسفيرين ≈ ${Math.round(tsat)}% (حديد/TIBC) — التهاب وحده لا يرفع التشبع هكذا عادة. يحتاج تقييم هيماتولوجي/كبد وفحص ترسب حديد، ولا يُكتفى بالتبرع العلاجي قبل التقييم.`};
   return {title:'🧲 فيريتين مرتفع بلا تشبع حديدي مرتفع', body:`فيريتين مرتفع مع TSAT ≈ ${tsat!=null?Math.round(tsat)+'%':'غير محسوب'} — أقرب لبروتين حاد الطور (التهاب) من تحميل حديد. يُفسَّر مع CRP والكبد ولا يُشخَّص فرط حديد بالفيريتين وحده.`};
 }},
 {id:'b12_folate', priority:42, level:'warn', needs:['b12','folate','hb'], run(ctx){
   const b12low=ctx.st_('b12')==='low', folLow=ctx.st_('folate')==='low';
   if(!b12low&&!folLow) return null;
   const pts=[];
   if(b12low) pts.push('الخطر ليس الأنيميا فقط بل الضرر العصبي (تنميل وتوازن) الذي قد يصير غير قابل للعكس إن تأخر — عالجه بيد الطبيب وابحث عن سببه (معدة/أمعاء/دواء/حمية)');
   if(folLow&&!b12low) pts.push('فولات منخفضة دون B12 منخفض: حمل/كحول/سوء تغذية أسباب محتملة');
   if(b12low&&folLow) pts.push('لا تعالج بالفولات وحده أبدًا عند نقص B12 المرافق');
   return {id:'b12_folate', level:b12low?'alert':'warn', title:'💊 نقص فيتامينات الأنيميا', body:pts.join('؛ ')+'.'};
 }},
 {id:'wbc_pattern', priority:50, level:'info', needs:['wbc','neut','lymph','crp'], run(ctx){
   const pts=[];
   if(ctx.st_('wbc')==='high'&&ctx.st_('neut')==='high') pts.push('كرات بيضاء مرتفعة مع غلبة عدلات — يوجّه لعدوى بكتيرية أكثر منه فيروسية، مع مطابقة المصدر والمزرعة');
   if(ctx.st_('wbc')==='high'&&ctx.st_('lymph')==='high') pts.push('كرات بيضاء مرتفعة بغلبة ليمفوسايتات — يوجّه لفيروس/أحادي نوى محتمل');
   if(ctx.st_('crp')==='high'&&ctx.st_('wbc')!=='high') pts.push('CRP مرتفع وحده — مؤشر التهاب حاد الطور غير نوعي للمسبب');
   if(ctx.st_('eos')==='high') pts.push('إيوزينوفيليا — حساسية/ربو أو طفيليات أنسجة محتملة');
   if(!pts.length) return null;
   return {title:'🦠 نمط كرات الدم البيضاء والالتهاب', body:pts.join('؛ ')+'. القرار للمضاد أو التكملة بيد الطبيب مع المصدر والزرع عند الحاجة.'};
 }},
 {id:'thyroid', priority:60, level:'warn', needs:['tsh','ft4','ft3'], run(ctx){
   const tsh=ctx.st_('tsh'), f4=ctx.st_('ft4'), f3=ctx.st_('ft3');
   if(ctx.st.pregnant&&(ctx.st.trimester===2||ctx.st.trimester===3)&&ctx.v('tsh')!=null){
     const note=(ctx.range('tsh')&&ctx.range('tsh').note)||'مجال TSH في الحمل يحدده مجال المعمل الخاص بالحمل.';
     return {title:'🤰 TSH في الحمل — الثلث الثاني/الثالث غير مُقيَّم هنا', body:`${note} لا تُستخدم مجالات غير الحامل، والمراجعة مع طبيب الغدد/النسا حسب مجالات معملك.`};
   }
   if(tsh==='high'&&(f4==='low')) return {id:'thyroid',level:'alert',title:'🦋 خمول درقية أولي صريح',body:'TSH مرتفع مع FT4 منخفض — الغدة نفسها كسولة. يحتاج علاج ليفوثيروكسين ومتابعة TSH بعد 6 أسابيع من أي تعديل بيد الغدد.'};
   if(tsh==='low'&&(f4==='high'||f3==='high'||ctx.st_('ft4')==='crit'||ctx.st_('ft3')==='crit')) return {id:'thyroid',level:'alert',title:'🦋 فرط درقية أولي صريح',body:'TSH مقموع مع هرمونات حرة مرتفعة — أسباب محتملة جريفز/عقدة سامة/التهاب درقي. TRAb يميز جريفز عند الاشتباه ويقرره الطبيب.'};
   if(tsh==='high'&&f4==='normal') return {title:'🦋 خمول درقية تحت إكلينيكي', body:'TSH مرتفع وFT4 طبيعي — متابعة دورية، والعلاج يُنظر فيه بالأعراض والحمل وAnti-TPO الموجب بيد الطبيب.'};
   if(tsh==='low'&&f4==='normal') return {title:'🦋 فرط درقية تحت إكلينيكي', body:'TSH منخفض وFT4 طبيعي — متابعة وإعادة، مع مراجعة جرعة ليفوثيروكسين زائدة وتداخل البيوتين.'};
   if((tsh==='high'||tsh==='low')&&ctx.v('tsh')!=null&&ctx.v('ft4')==null&&ctx.v('ft3')==null) return {title:'🦋 TSH شاذ بلا هرمونات حرة مدخلة', body:`TSH = ${ctx.v('tsh')} mIU/L — أضف FT4 (وفي الحمل مجال الثلث) لإحكام النمط، وسجّل آخر جرعة ليفوثيروكسين ووقت السحب.`};
   if(ctx.st.pregnant&&tsh==='high') return {id:'thyroid',level:'alert',title:'🤰 TSH مرتفع في الحمل',body:'TSH فوق مجال الثلث المستخدم هنا — يحتاج مراجعة غدد/نسا سريعة لأن نقص الدرق الأمومي يؤثر على نمو دماغ الجنين.'};
   const pts=[];
   if(ctx.st_('antitpo')==='high') pts.push('Anti-TPO موجب يوجّه لمناعة درقية ذاتية (هاشيموتو غالبًا) وقد يسبق الخمول بسنوات — يعني متابعة لا علاجًا بالرقم وحده');
   if(!pts.length) return null;
   return {title:'🛡️ أجسام مضادة للغدة الدرقية موجبة', body:pts.join('؛ ')+'.'};
 }},
 {id:'lipids', priority:70, level:'warn', needs:['ldl','nonhdl','tg','hdl','chol'], run(ctx){
   const pts=[]; let lvl='warn';
   if(ctx.v('ldl')!=null&&ctx.v('ldl')>=190){ pts.push(`LDL شديد الارتفاع (${ctx.v('ldl')} mg/dl) — يستحق علاجًا مكثفًا وتقييم فرط كوليسترول عائلي (FH) بيد الطبيب`); lvl='alert'; }
   else if(ctx.st_('ldl')==='high') pts.push(`LDL مرتفع (${ctx.v('ldl')} mg/dl)`);
   else if(ctx.st_('ldl')==='normal'&&ctx.has('ldl')) { const r=ctx.range('ldl'); if(r&&r.warnHi!=null&&ctx.v('ldl')>r.hi) pts.push(`LDL في النطاق الحدّي (${ctx.v('ldl')} mg/dl)`); }
   const nh = ctx.computed.nonhdl!=null?ctx.computed.nonhdl:ctx.v('nonhdl');
   if(nh!=null){
     const r=ctx.range('nonhdl');
     if(r&&r.hi!=null&&nh>r.hi) pts.push(`Non-HDL مرتفع (${Math.round(nh)} mg/dl) — مؤشر خطر شامل أدق من الكلي وحده خاصة مع دهون ثلاثية عالية`);
   }
   if(ctx.v('tg')!=null&&ctx.v('tg')>=500){ pts.push(`دهون ثلاثية شديدة الارتفاع (${ctx.v('tg')} mg/dl) — خطر التهاب بنكرياس حاد، ضبط عاجل للسكر والكحول والدهون بيد الطبيب`); lvl='alert'; }
   else if(ctx.st_('tg')==='high') pts.push(`دهون ثلاثية مرتفعة (${ctx.v('tg')} mg/dl) — أعد صائمًا 10–12 ساعة قبل الحكم النهائي`);
   if(ctx.st_('hdl')==='low') pts.push(`HDL منخفض (${ctx.v('hdl')} mg/dl) — تدخين وخمول وسمنة مركزية أسباب شائعة، والرياضة والإقلاع أهم علاج له`);
   if(!pts.length) return null;
   return {id:'lipids', level:lvl, title:'🫀 اضطراب دهون الدم', body:pts.join('؛ ')+'. الخطر الكلي يقرره الطبيب بجملة عوامل (ضغط/تدخين/سكر/عمر).'};
 }},
 {id:'electrolytes', priority:80, level:'warn', needs:['k','na','ca','mg','albumin','cl','hco3'], run(ctx){
   const pts=[]; let lvl='warn';
   const has=(s)=>ctx.st_(s)==='high'||ctx.st_(s)==='crit';
   if(has('k')){ pts.push(`بوتاسيوم مرتفع (${ctx.v('k')} mmol/L) — استبعد التكسير الوهمي في العينة بإعادة سحب نظيفة، وراجع الكلى والأدوية؛ بوتاسيوم صاعد مع تغيّر ECG طارئ`); if(ctx.st_('k')==='crit')lvl='crit'; }
   if(ctx.st_('k')==='low'){ pts.push(`بوتاسيوم منخفض (${ctx.v('k')} mmol/L) — قيء/إسهال/مدرات أسباب شائعة، ونقص المغنيسيوم المرافق يمنع تصحيحه حتى يُعوَّض`); if(ctx.v('mg')!=null) pts.push(`المغنيسيوم الحالي ${ctx.v('mg')} mg/dl`); }
   if(ctx.st_('na')==='low'||ctx.st_('na')==='crit'){ pts.push(`صوديوم منخفض (${ctx.v('na')} mmol/L) — فرّق الحقيقي المخفف عن الكاذب (جلوكوز/دهون عالية ساحبة للماء)؛ التصحيح السريع خطير ويكون طبيًا مراقبًا`); if(ctx.v('na')<=125)lvl=lvl==='crit'?'crit':'alert'; }
   if(has('na')) pts.push(`صوديوم مرتفع (${ctx.v('na')} mmol/L) — جفاف وفقد ماء نسبيًا غالبًا، يُصلح السبب لا الملح وحده`);
   if(ctx.computed.cacorr!=null&&(has('ca')||ctx.st_('ca')==='low')) pts.push(`كالسيوم مصحح بالألبومين ≈ ${ctx.computed.cacorr.toFixed(1)} mg/dl (المقاس ${ctx.v('ca')})`);
   if(has('ca')&&ctx.st_('pth')==='high') pts.push('كالسيوم مرتفع مع PTH مرتفع — نمط فرط جار درقية أولي؛ لا كالسيوم/فيتامين د إضافي قبل تقييم الغدد');
   else if(ctx.st_('ca')==='low'&&ctx.st_('vitd')==='low'&&ctx.st_('pth')==='high') pts.push('كالسيوم منخفض + فيتامين د منخفض + PTH تعويضي مرتفع — نمط ثانوي لنقص فيتامين د');
   else if(has('ca')) pts.push(`كالسيوم مرتفع (${ctx.v('ca')} mg/dl) — قارنه بـPTH وVit D والكرياتينين والأدوية قبل أي تفسير`);
   else if(ctx.st_('ca')==='low'&&ctx.st_('albumin')!=='low') pts.push(`كالسيوم منخفض (${ctx.v('ca')} mg/dl) — صحّح بالألبومين أو قِس الأيوني قبل العلاج`);
   if(ctx.computed.ag!=null){
     const ag=ctx.computed.ag;
     if(ag<ctx.constants.agLo||ag>ctx.constants.agHi) pts.push(`فجوة الأنيون AG = ${Math.round(ag)} mmol/L (خارج 8–12) — مع حماض أيضي وجّه للاكتات/كيتونات/قصور كلى أو ألبومين منخفض مخفّض للفجوة`);
   }
   if(!pts.length) return null;
   return {id:'electrolytes', level:lvl, title:'⚡ نمط الأملاح والكالسيوم', body:pts.join('؛ ')+'.'};
 }},
 {id:'coagulation', priority:90, level:'warn', needs:['inr','aptt','platelet','fibrinogen'], run(ctx){
   const inrH=ctx.st_('inr')==='high'||ctx.st_('inr')==='crit';
   const apttH=ctx.st_('aptt')==='high'||ctx.st_('aptt')==='crit';
   const pltL=ctx.st_('platelet')==='low'||ctx.st_('platelet')==='crit';
   const fibL=ctx.st_('fibrinogen')==='low'||ctx.st_('fibrinogen')==='crit';
   if(!inrH&&!apttH&&!pltL&&!fibL) return null;
   if(pltL&&inrH&&fibL) return {id:'coagulation',level:'crit',title:'🩸 نمط DIC محتمل (استهلاكي نزفي)',body:'صفيحات منخفضة + INR مطوّل + فيبرينوجين منخفض — صورة استهلاك عوامل وصفائح. حالة طوارئ مستشفى: تأكد بسيترات كاملة غير متجلطة وابلغ فورًا.'};
   let patt='';
   if(inrH&&!apttH) patt='نمط المسار الخارجي غالبًا (وارفارين/نقص فيتامين K/عامل VII)';
   else if(apttH&&!inrH) patt='نمط المسار الداخلي غالبًا (هيبارين/هيموفيليا/نقص عوامل داخلية)';
   else if(inrH&&apttH) patt='كلا المسارين مطوّلان — مشترك/كبد/استهلاك DIC محتمل';
   else if(pltL) patt='نقص صفيحات مع تجلط طبيعي — راجع الشريحة لاستبعاد تجمع كاذب في EDTA';
   else patt='فيبرينوجين شاذ وحيدًا';
   return {title:'🩸 اضطراب تجلط/نزف محتمل', body:`${patt}. راجع أدوية السيولة والهيبارين والحمل والكبد، ووثّق أي نزف قبل أي إجراء جراحي.`};
 }},
 {id:'troponin_trend', priority:95, level:'info', needs:['troponin'], run(ctx){
   const vals=ctx.all('troponin');
   if(!vals.length) return null;
   const high = ctx.st_('troponin')==='high'||ctx.st_('troponin')==='crit';
   if(vals.length>=2){
     const a=vals[0], b=vals[vals.length-1];
     if(b>a*1.2&&b>a+10) return {id:'troponin_trend',level:'alert',title:'❤️ تروبونين صاعد (نمط حاد)',body:`من ${a} إلى ${b} ng/L عبر العينات — الصعود والهبوط هو تعريف إصابة عضلة قلب حادة حتى يثبت العكس (احتشاء/التهاب عضلة/إجهاد شديد). ECG وألم الصدر والطوارئ تحسم.`};
     if(a>b*1.2) return {title:'❤️ تروبونين هابط',body:`من ${a} إلى ${b} ng/L — اتجاه هابط بعد ذروة: إصابة سابقة قائمة بمرحلة هبوط مخبري. القرار السريري للقلب حسب الألم والـECG والاتجاه الكامل.`};
     return {title:'❤️ تروبونين مستقر نسبيًا',body:`بين ${a} و${b} ng/L بلا تغيّر حاد واضح — الارتفاع الثابت المنخفض قد يكون مزمنًا (كلى/قلب) والطبيعي المتكرر مطمئن أكثر. النمط السريري أولى.`};
   }
   if(high) return {id:'troponin_trend',level:'alert',title:'❤️ تروبونين مرتفع بعينة واحدة',body:`قيمة ${vals[0]} ng/L فوق حد الـ99th — بعينة واحدة لا يُميَّز الحاد من المزمن: أعد بعد 1–3 ساعات (أضف المؤشر مرة ثانية) مع ECG وتقييم قلب عاجل عند ألم صدر.`};
   return {title:'❤️ تروبونين ضمن المجال',body:'عينة واحدة طبيعية مبكرًا (أول ساعة ألم) لا تستبعد احتشاء القلب وحده — التسلسل والـECG هما الأمان.'};
 }},
 {id:'psa', priority:100, level:'warn', needs:['psa'], run(ctx){
   if(ctx.st.sex!=='male'||ctx.v('psa')==null) return null;
   const v=ctx.v('psa');
   if(v<4) return null;
   if(v>=10) return {id:'psa',level:'alert',title:'🎗️ PSA مرتفع بوضوح (رجال)',body:`PSA = ${v} ng/ml (أعلى من 10) — يحتاج تقييم مسالك عاجلًا نسبيًا (فحص شرجي/رنين/خزعة يقررها الطبيب). التضخم الحميد والالتهاب أسباب أيضًا لكن القيمة تستحق الاستقصاء.`};
   return {title:'🎗️ PSA في المنطقة الرمادية (رجال)',body:`PSA = ${v} ng/ml (بين 4 و10) — تضخم حميد والتهاب وتدخلات بروستاتا حديثة ترفعه أيضًا. نسبة الحرّ % والمتابعة الزمنية والفحص يقررون المسار، ولا خزعة من الرقم وحده.`};
 }},
 {id:'afp', priority:101, level:'warn', needs:['afp'], run(ctx){
   if(ctx.st_('afp')!=='high'&&ctx.st_('afp')!=='crit') return null;
   const liverAbn = ctx.st_('alt')==='high'||ctx.st_('ast')==='high'||ctx.st_('bilit')==='high';
   return {title:'🎗️ AFP مرتفع', body:liverAbn
     ? `AFP = ${ctx.v('afp')} ng/ml مع اضطراب كبدي مرافق — صعوده المتسلسل مع تليف/فيروس يستدعي أشعة كبد عاجلة لاستبعاد سرطان خلايا كبد بيد الطبيب.`
     : `AFP = ${ctx.v('afp')} ng/ml دون اضطراب كبدي مرافق بالمدخلات — أعد القياس وفسّره مع حالة الحمل (غير مدخلة هنا) وأشعة الكبد عند الحاجة.`};
 }},
 {id:'csf_pattern', priority:110, level:'alert', needs:['csfwbc'], run(ctx){
   const wbc=ctx.v('csfwbc'); if(wbc==null||wbc<=5) return null;
   const neut=ctx.v('csfneut'), prot=ctx.v('csfprotein'), ratio=ctx.computed.csfRatio;
   const C=ctx.constants;
   const bacterial = (neut!=null&&neut>=80)&&(prot==null||prot>C.csfProteinHi);
   const lowGluc = ratio!=null ? ratio<C.csfGlucoseRatioLo : (ctx.v('csfglucose')!=null&&ctx.v('csfglucose')<C.csfGlucoseLo);
   if(bacterial||lowGluc&&(neut!=null&&neut>=80)) return {title:'🧠 نمط سائل نخاعي بكتيري محتمل',body:`CSF WBC = ${wbc} cells/µL${neut!=null?' مع عدلات '+neut+'%':''} وبروتين ${prot!=null?prot+' mg/dl':'مرتفع'}${ratio!=null?' ونسبة جلوكوز CSF/دم ≈ '+ratio.toFixed(2):''} — نمط متوافق مع التهاب سحايا بكتيري حتى يثبت العكس. هذا نمط مخبري فقط والمريض يحتاج تقييمًا سريريًا فوريًا ومضادًا بيد الطبيب.`};
   if(prot!=null&&prot>100&&lowGluc) return {title:'🧠 نمط سائل نخاعي مزمن محتمل (درني/فطري)',body:`CSF WBC = ${wbc} وبروتين عالٍ جدًا (${prot} mg/dl) مع جلوكوز منخفض — يوجّه لالتهاب سحايا مزمن (درني/فطري) أكثر من الحاد البكتيري. يحتاج زرعًا واختبارات متخصصة وتقييم عدوى فوري.`};
   return {title:'🧠 سائل نخاعي التهابي',body:`CSF WBC = ${wbc} cells/µL${neut!=null?' (عدلات '+neut+'%)':''} وبروتين ${prot!=null?prot+' mg/dl':'غير مدخل'} — التهاب سحايا محتمل بنمط غير محسوم من المدخلات وحدها. المزرعة والـPCR والحالة السريرية تحسم، والتقييم الفوري واجب عند الاشتباه.`};
 }},
 {id:'saag', priority:111, level:'info', needs:['albumin','fluidalbumin'], run(ctx){
   const s=ctx.computed.saag; if(s==null) return null;
   if(s>=ctx.constants.saagPortal) return {title:'🫗 استسقاء بوابي (SAAG ≥1.1)',body:`SAAG = ${s.toFixed(1)} g/dL (ألبومين الدم − ألبومين الاستسقاء) — ضغط بابي مرتفع غالبًا (كبد/قلب). يُقرأ مع بروتين السائل وعدّ خلاياه: عدلات ≥250 تعني SBP حتى لو الزرع سلبي.`};
   return {title:'🫗 استسقاء غير بوابي (SAAG <1.1)',body:`SAAG = ${s.toFixed(1)} g/dL — غير بوابي غالبًا (صفاقي: ورم/درن/التهاب). يُقرأ مع بروتين السائل وLDH والسيتولوجي.`};
 }},
 {id:'lights', priority:112, level:'info', needs:['fluidprotein','albumin','fluidldh','ldh'], run(ctx){
   const fp=ctx.v('fluidprotein'), alb=ctx.v('albumin'), fldh=ctx.v('fluidldh'), sldh=ctx.v('ldh');
   if(fp==null||alb==null||fldh==null||sldh==null) return null;
   const C=ctx.constants;
   const exudate = (fp/alb>C.lightsProteinRatio)||(fldh/sldh>C.lightsLdhRatio)||(fldh>C.lightsLdhFluidFraction*sldh);
   return {title:exudate?'🫗 نضحة (Exudate) بمعايير Light':'🫗 رشح (Transudate) بمعايير Light',
     body:exudate?'أحد معايير Light مستوفى (بروتين أو LDH) — أسباب محتملة: عدوى/ورم/التهاب جنبة. يُقرأ مع السيتولوجي والمزرعة والأشعة.':'لا معيار من معايير Light مستوفى — رشح غالبًا (فشل قلب/نقص ضغط أسموزي). تنبيه: Light قد يصنّف قصور قلب المعالج بالمدرات نضحة كاذبة.',
     points:[`بروتين سائل/دم = ${(fp/alb).toFixed(2)} · LDH سائل/دم = ${(fldh/sldh).toFixed(2)}`]};
 }},
 {id:'semen_who', priority:120, level:'warn', needs:['semenvol','semenconc','sementotal','semenprog','semenmotil','semenforms'], run(ctx){
   const C=ctx.constants, below=[];
   const chk=(id,lim,name)=>{ if(ctx.v(id)!=null&&ctx.v(id)<lim) below.push(`${name} (${ctx.v(id)}) دون حد WHO 2021 الأدنى (${lim})`); };
   chk('semenvol',C.semenVol,'الحجم'); chk('semenconc',C.semenConc,'التركيز'); chk('sementotal',C.semenTotal,'العدد الكلي');
   chk('semenmotil',C.semenMotil,'الحركة الكلية'); chk('semenprog',C.semenProg,'الحركة التقدمية'); chk('semenforms',C.semenForms,'الأشكال الطبيعية');
   if(!below.length) return null;
   return {title:'🌱 حدود السائل المنوي (WHO 2021) منخفضة ببعض المؤشرات', body:`${below.join('؛ ')}. عينة واحدة لا تكفي للحكم: تُعاد بعد 2–4 أسابيع مع تسجيل فترة الامتناع، والقرار لطبيب الذكورة/الخصوبة.`};
 }},
 {id:'hbv_matrix', priority:130, level:'info', needs:['hbsag','antihbc','antihbs'], run(ctx){
   const s=ctx.q('hbsag'), c=ctx.q('antihbc'), ab=ctx.q('antihbs');
   if(s==null&&c==null&&ab==null) return null;
   if(s==='pos') return {title:'🦠 HBsAg موجب — عدوى فيروس ب محتملة',body:'HBsAg موجب يعني عدوى (حاد vs مزمن يحتاج IgM anti-HBc والزمن وHBV DNA). يحتاج حسم مخبري وتقييم كبد وإحالة — والسرية واجبة.'};
   if(s==='neg'&&c==='pos'&&ab==='pos') return {title:'🦠 نمط عدوى سابقة متعافية',body:'HBsAg سالب مع Anti-HBc وAnti-HBs موجبين = عدوى سابقة وتعافٍ مع مناعة غالبًا. يُقرأ مع HBV DNA عند الشك أو قبل مثبطات المناعة.'};
   if(s==='neg'&&c==='pos'&&ab==='neg') return {title:'🦠 نمط Anti-HBc وحيد (Isolated core)',body:'HBsAg سالب وAnti-HBc موجب وAnti-HBs سالب — قد يكون نافذة عدوى أو عدوى خفية أو كاذبًا. يحتاج HBV DNA وتكرارًا قبل أي حسم.'};
   if(s==='neg'&&c==='neg'&&ab==='pos') return {title:'💉 نمط لقاح فيروس ب',body:'Anti-HBs موجب وحده مع Anti-HBc سالب = مناعة لقاحية غالبًا (اللقاح يحمل HBsAg فقط فلا يكوّن Anti-HBc).'};
   if(s==='neg'&&c==='neg'&&ab==='neg') return {title:'🦠 لا مناعة ضد فيروس ب',body:'الثلاثة سلبية = غير محصّن غالبًا — التطعيم يُقترح بيد الطبيب خاصة للمخالطين والعاملين الصحيين.'};
   return {title:'🦠 نمط دلالات فيروس ب غير مكتمل المدخلات',body:'أدخل HBsAg وAnti-HBc وAnti-HBs معًا لحسم النمط (حاد/مزمن/مطعّم/سابق).'};
 }},
 {id:'pregnancy_panel', priority:140, level:'info', needs:['hb','tsh','creatinine','tg','alp'], run(ctx){
   if(!ctx.st.pregnant) return null;
   const pts=[];
   if(ctx.v('hb')!=null) pts.push(`Hb يُقرأ بحد الثلث (WHO: الأول <11.0 والثاني <10.5 والثالث <11.0) وكانت القيمة ${ctx.v('hb')} g/dl`);
   if(ctx.v('tsh')!=null) pts.push(`TSH يُقرأ بمجال الثلث الحالي${ctx.st.trimester?' ('+ctx.st.trimester+')':''} لا بمجال غير الحامل`);
   if(ctx.v('creatinine')!=null) pts.push(`الكرياتينين ينخفض طبيعيًا في الحمل — قيمته ${ctx.v('creatinine')} mg/dl تُقرأ بمجال حمل المعمل`);
   if(ctx.v('alp')!=null) pts.push('ALP يرتفع طبيعيًا (مشيمي) — لا يُفسَّر بارتفاعه وحده كصفراوي إلا مع GGT والبيليروبين');
   if(ctx.v('tg')!=null) pts.push('الدهون الثلاثية ترتفع طبيعيًا في الحمل');
   if(!pts.length) return null;
   return {title:'🤰 ملحوظات الحمل على النتائج المدخلة', body:'لا تُطبَّق مجالات غير الحامل: '+pts.join('؛ ')+'.'};
 }},
 {id:'growth_alp', priority:141, level:'info', needs:['alp'], run(ctx){
   const age=ctx.st.ageYears;
   if(age==null||age<4||age>=18) return null;
   if(!(ctx.st_('alp')==='high'||ctx.st_('alp')==='crit')) return null;
   const uln=ctx.uln('alp'), v=ctx.v('alp');
   const liverOk = ctx.st_('bilit')!=='high'&&ctx.st_('alt')!=='high'&&ctx.st_('ast')!=='high';
   if(liverOk){
     if(uln&&v>2*uln) return {id:'growth_alp',level:'warn',title:'🦴 ALP مرتفع بشدة في طفل',body:`ALP = ${v} U/L (أكثر من ضعف حد عمره ≈ ${uln}) رغم كبد طبيعي بالمدخلات — يستحق تقييم عظام/كبد بيد الطبيب ولا يُكتفى بتفسير النمو.`};
     return {title:'🦴 ALP مرتفع متوقع بنمو الطفل',body:`ALP = ${v} U/L ضمن ارتفاع النمو/البلوغ الطبيعي لهذا العمر مع بيليروبين وإنزيمات كبد طبيعية بالمدخلات — لا يُسمَّى مرض عظم أو كبد من ALP وحده.`};
   }
   return null;
 }},
 {id:'missing_tests', priority:150, level:'info', needs:['*'], run(ctx){
   const pts=[];
   const anyHigh=(...ids)=>ids.some(id=>ctx.st_(id)==='high'||ctx.st_(id)==='crit');
   const anyLow=(...ids)=>ids.some(id=>ctx.st_(id)==='low'||ctx.st_('hb')==='low'&&id==='hb');
   if(ctx.st_('hb')==='low'||ctx.st_('hb')==='crit'){
     if(!ctx.has('retic')) pts.push('أنيميا: أضف Reticulocytes لمعرفة هل النخاع منتج أم فاشل');
     if(!ctx.has('ferritin')&&!ctx.has('iron')) pts.push('أنيميا: أضف دراسات حديد (Ferritin/Iron/TIBC) وB12 وفولات إن لم تُقم');
   }
   if(anyHigh('alt','ast','alp','bilit')){
     if(!ctx.has('inr')) pts.push('كبد: أضف PT/INR لتقييم وظيفة التصنيع');
   }
   if(anyHigh('creatinine')||(ctx.computed.egfr!=null&&ctx.computed.egfr<60)){
     if(!ctx.has('acr')) pts.push('كلى: أضف ACR بالبول وتحليل بول كامل');
   }
   if((ctx.v('fbs')!=null&&ctx.v('fbs')>=100)||(ctx.v('hba1c')!=null&&ctx.v('hba1c')>=5.7)){
     if(!ctx.has('acr')) pts.push('سكر حدّي/مرتفع: أضف ACR وكرياتينين لمتابعة الكلى السكرية');
     if(!ctx.has('creatinine')) pts.push('سكر: أضف كرياتينين/eGFR');
   }
   if(ctx.v('tsh')!=null&&(ctx.st_('tsh')==='high'||ctx.st_('tsh')==='low')&&!ctx.has('ft4')) pts.push('درقية شاذة بـTSH وحده: أضف FT4 لإحكام النمط');
   if(anyHigh('ldl','chol','tg')&&ctx.computed.nonhdl==null&&!ctx.has('nonhdl')) pts.push('دهون: Non-HDL يُحسب من الكلي وHDL المدخلين معًا');
   if(!pts.length) return null;
   return {id:'missing_tests', level:'info', title:'🧪 ما ينقص لإحكام الصورة', body:'تحاليل تكميلية مقترحة تعليميًا (لا طلبات تلقائية):', points:pts};
 }},
 {id:'no_findings', priority:160, level:'good', needs:['*'], run(ctx){
   if(ctx.count<3) return null;
   const allNormal=(ctx._flags||[]).every(f=>f.status==='normal');
   if(!allNormal) return null;
   return {title:'✅ لا أنماط شاذة في النتائج المدخلة', body:'كل المؤشرات المدخلة داخل المجال المرجعي لهذا العمر والجنس، ولا نمط متقاطع مقلق ظهر منها. هذا لا يعني صحة كاملة — الأعراض والفحص والتحاليل غير المدخلة جزء من الحكم الطبي.'};
 }},
 {id:'limited_input', priority:161, level:'info', needs:['*'], run(ctx){
   if(ctx.count>=3) return null;
   return {title:'🧩 تحليل محدود بالمدخلات الحالية', body:`أُدخلت ${ctx.count} نتيجة فقط — الأنماط المتقاطعة تحتاج بروفايل أوسع (صورة دم/كبد/كلى/سكر حسب سياقك). البروفايلات الجاهزة أعلاه تختصر الإدخال.`};
 }},
 {id:'age_assumed', priority:162, level:'warn', needs:['*'], run(ctx){
   if(!ctx.ageAssumed) return null;
   return {title:'📅 العمر غير مدخل', body:'المجالات المعروضة هي مجالات البالغين. الهيموجلوبين والكرياتينين وALP وWBC تتغير بالعمر بشكل يغيّر التقييم تمامًا في الأطفال والمراهقين — أدخل العمر (بالسنوات أو الأشهر) لإعادة الحساب.'};
 }},
];

function runPatternRules(ctx){
  const levelOrder = {crit:0, alert:1, warn:2, info:3, good:4};
  let out = [];
  for(const rule of PATTERN_RULES){
    if(rule.needs && rule.needs[0]!=='*' && !rule.needs.some(id=>ctx.has(id))) continue;
    let r = null;
    try{ r = rule.run(ctx); }catch(e){ console.error('pattern rule failed', rule.id, e); }
    if(!r || !r.body) continue;
    out.push({id:rule.id, priority:rule.priority, level:r.level||rule.level, title:r.title, body:r.body, points:r.points||[], next:r.next||[]});
  }
  // dedupe by id (first wins)
  const seen = new Set(); out = out.filter(f=>{ if(seen.has(f.id)) return false; seen.add(f.id); return true; });
  out.sort((a,b)=>(levelOrder[a.level]-levelOrder[b.level]) || (a.priority-b.priority));
  if(out.length>12){
    out = out.slice(0,12);
    out.push({id:'cap_note', priority:999, level:'info', title:'ملاحظات إضافية', body:'عُرضت أهم 12 نتيجة؛ هناك ملاحظات إضافية أقل أهمية لم تُعرض.', points:[], next:[]});
  }
  return out;
}
