/* ================= LabMaster Analyzer — تقرير المريض (C8) =================
   العرض فقط: يبني نموذج التقرير من ctx + flags + findings، بلا منطق إكلينيكي. */
function anFormatAge(ageYears){
  if(ageYears==null) return 'غير مدخل';
  if(ageYears<1) return `${Math.max(Math.round(ageYears*12),1)} أشهر`;
  if(ageYears===1) return 'سنة واحدة';
  if(ageYears===2) return 'سنتان';
  if(ageYears<11) return `${Math.round(ageYears)} سنوات`;
  return `${Math.round(ageYears)} سنة`;
}
function anPregLabel(st){
  if(st.sex==='male') return '—';
  if(!st.pregnant) return 'غير حامل';
  const t = st.trimester===1?'الأول':st.trimester===2?'الثاني':st.trimester===3?'الثالث':null;
  return t?`حامل — الثلث ${t}`:'حامل';
}
function buildReportModel(ctx, flags, findings){
  const st = ctx.st;
  const counts = {normal:0, high:0, low:0, crit:0, unrated:0};
  const rows = flags.map(f=>{
    let status = f.status;
    const borderline = status==='high' && typeof anIsBorderline==='function' && anIsBorderline(f.p, f.v, f.range);
    if(status==='normal') counts.normal++;
    else if(status==='high') counts.high++;
    else if(status==='low') counts.low++;
    else if(status==='crit') counts.crit++;
    else counts.unrated++;
    const rangeText = ctx._neonate ? 'مجال حديثي الولادة — حسب المعمل' : anRangeText(f.range);
    return {pid:f.pid, label:f.p.label, value:f.v, unit:f.p.unit, rangeText, status, borderline, source:anSourceShort(f.range), testId:f.p.testId, suspect:f.suspect||null, note:(f.range&&f.range.note)||f.p.note||''};
  });
  // computed rows
  const computed = [];
  const comp = ctx.computed || {};
  const srcShort = k => (typeof RANGE_SOURCES!=='undefined'&&RANGE_SOURCES[k])?RANGE_SOURCES[k].short:k;
  if(comp.egfrNeedsHeight){
    computed.push({id:'egfr', label:'معدل الفلترة التقديري eGFR', text:'يحتاج الطول لحسابه تحت 18 سنة', formula:'CKiD U25', ref:'G1 ≥90 · G2 60–89 · G3a 45–59 · G3b 30–44 · G4 15–29 · G5 <15', source:srcShort('ckidU25')});
  }else if(comp.egfr!=null){
    const eq = comp.egfrEq||'';
    const src = eq==='CKiD U25'?'ckidU25':eq==='من المعمل'?'lab':'ckdepi2021';
    computed.push({id:'egfr', label:'معدل الفلترة التقديري eGFR', text:`${Math.round(comp.egfr*10)/10} ml/min/1.73`, formula:eq, ref:'G1 ≥90 · G2 60–89 · G3a 45–59 · G3b 30–44 · G4 15–29 · G5 <15', source:srcShort(src)});
  }
  if(comp.eag!=null) computed.push({id:'eag', label:'متوسط السكر التقديري eAG', text:`${Math.round(comp.eag)} mg/dl`, formula:'28.7 × HbA1c − 46.7', ref:'—', source:srcShort('ada2025')});
  if(comp.nonhdl!=null){ const r=anResolve('nonhdl',st); computed.push({id:'nonhdl', label:'Non-HDL', text:`${Math.round(comp.nonhdl)} mg/dl`, formula:'chol − hdl', ref:'انظر مجال Non-HDL بالجدول', source:anSourceShort(r)}); }
  if(comp.fib4!=null) computed.push({id:'fib4', label:'مؤشر FIB-4', text:comp.fib4.toFixed(2), formula:'(العمر × AST) ÷ (الصفائح × √ALT)', ref:'<1.3 خطر منخفض · 1.3–2.67 متوسط · >2.67 مرتفع', source:srcShort('lab')});
  if(comp.ag!=null) computed.push({id:'ag', label:'فجوة الأنيون Anion gap', text:`${Math.round(comp.ag)} mmol/L`, formula:'Na − (Cl + HCO₃)', ref:'8–12 mmol/L', source:srcShort('lab')});
  if(comp.cacorr!=null) computed.push({id:'cacorr', label:'الكالسيوم المصحح', text:`${comp.cacorr.toFixed(1)} mg/dl`, formula:'Ca + 0.8 × (4.0 − Albumin)', ref:'يطابق مجال الكالسيوم', source:srcShort('lab')});
  if(comp.csfRatio!=null) computed.push({id:'csfratio', label:'نسبة جلوكوز السائل النخاعي/الدم', text:comp.csfRatio.toFixed(2), formula:'csfGlucose ÷ glucose', ref:'≈0.6 (الحد الأدنى الطبيعي)', source:srcShort('lab')});
  if(comp.saag!=null) computed.push({id:'saag', label:'فرق ألبومين الدم/الاستسقاء SAAG', text:`${comp.saag.toFixed(1)} g/dL`, formula:'albumin − fluidAlbumin', ref:'≥1.1 بوابي · <1.1 غير بوابي', source:srcShort('lab')});
  if(comp.tsat!=null) computed.push({id:'tsat', label:'تشبع الترانسفيرين', text:`${Math.round(comp.tsat)} %`, formula:'iron ÷ tibc × 100', ref:'20–50 %', source:srcShort('lab')});
  // missing tests (aggregated from findings next + missing_tests rule points)
  const missing = [];
  const addMissing = s => { if(s && !missing.includes(s)) missing.push(s); };
  findings.forEach(f=>{ (f.next||[]).forEach(addMissing); if(f.id==='missing_tests') (f.points||[]).forEach(addMissing); });
  // method lines
  const usedSrc = [...new Set(rows.map(r=>r.source).concat(computed.map(c=>c.source)))];
  const methodLines = [];
  methodLines.push(`المجالات المرجعية المستخدمة: ${usedSrc.join('، ')}.`);
  const numericTotal = ANALYTES.filter(a=>a.kind==='num').length;
  const enteredIds = new Set(flags.map(f=>f.pid));
  const missingCount = numericTotal - enteredIds.size;
  if(missingCount>0) methodLines.push(`الأنماط تُستنتج من القيم المدخلة فقط، و${missingCount} مؤشرًا لم يُدخل — غيابها يحدّ من دقة الاستنتاج.`);
  methodLines.push('لم تُراعَ الأدوية الحالية، ولا الأعراض، ولا التاريخ المرضي، ولا الحمل السابق، ولا طريقة كل جهاز في معملك.');
  const anyLab = flags.some(f=>f.range&&(f.range.src==='lab'||f.range.srcHi==='lab')) || computed.some(c=>c.source===RANGE_SOURCES.lab.short);
  if(anyLab) methodLines.push('المجالات المعلَّمة «قيم عامة» هي قيم مرجعية منشورة عامة، وتختلف من معمل لآخر حسب الطريقة والجهاز — المجال المعتمد هو اللي على تقرير معملك.');
  if(ctx.ageAssumed) methodLines.push('لم يُدخل العمر، فاستُخدمت مجالات البالغين — أدخل العمر لتصحيح التقييم.');
  if(flags.length<3) methodLines.push(`عدد النتائج المدخلة قليل (${flags.length}) — الأنماط المتقاطعة تحتاج بروفايل أوسع.`);
  // executive summary
  let summary = '';
  if(counts.normal===flags.length && flags.length>0){
    summary = `أُدخلت ${flags.length} نتيجة وكلها داخل المجال المرجعي لهذا العمر والجنس.`;
  }else{
    const clauses = [];
    if(counts.normal) clauses.push(`${counts.normal} منها داخل المجال المرجعي`);
    if(counts.high) clauses.push(`${counts.high} مرتفعة`);
    if(counts.low) clauses.push(`${counts.low} منخفضة`);
    if(counts.crit) clauses.push(`${counts.crit} في النطاق الحرج`);
    if(counts.unrated) clauses.push(`${counts.unrated} لم تُقيَّم لعدم توفر مجال مرجعي معتمد لهذا العمر أو لهذا التحليل`);
    summary = `أُدخلت ${flags.length} نتيجة؛ ${clauses.join('، ')}.`;
  }
  const patternFindings = findings.filter(f=>!['critical','age_assumed','limited_input','missing_tests','cap_note','no_findings'].includes(f.id));
  const top = patternFindings[0] || findings.find(f=>f.level==='crit'||f.level==='alert');
  if(top){
    const cleanTitle = String(top.title||'').replace(/^[^A-Za-z0-9؀-ۿ]+/u,'').trim();
    let firstSent = String(top.body||'');
    const dot = firstSent.indexOf('. ');
    if(dot>10) firstSent = firstSent.slice(0,dot+1);
    summary += ` أبرز ما تشير إليه النتائج: ${cleanTitle} — ${firstSent}`;
  }
  if(patternFindings.length>=2) summary += ' هذه الأنماط متسقة مع بعضها وتشير إلى صورة واحدة.';
  else if(patternFindings.length===1 && counts.normal>0) summary += ' القيمة الشاذة الوحيدة قد تكون معزولة أو غير نوعية، ويحددها التكرار والسياق السريري.';
  if(counts.crit>0) summary += ' الخطوة الأولى: تأكيد سلامة العينة ثم إبلاغ الطبيب فورًا — لا تنتظر إعادة مجدولة.';
  else if(findings.some(f=>f.level==='alert')) summary += ' الخطوة التالية: عرض هذه النتائج على الطبيب مع الأعراض والأدوية الحالية.';
  else if(flags.length && counts.normal<flags.length) summary += ' الخطوة التالية: متابعة النتائج الناقصة المذكورة أدناه قبل تكرار التحليل.';
  else if(flags.length) summary += ' لا حاجة لإجراء عاجل، والأعراض وحدها تستدعي رأيًا طبيًا حتى مع نتائج طبيعية.';
  return {
    date: new Date().toISOString().slice(0,10),
    sexLabel: st.sex==='male'?'ذكر':'أنثى',
    ageText: anFormatAge(st.ageYears),
    pregLabel: anPregLabel(st),
    counts, total: flags.length,
    summary, rows, findings, computed, missing, methodLines, neonate: !!ctx._neonate
  };
}
function anFlagChip(row){
  if(row.status==='crit') return '<span class="flag-chip flag-crit">🚨 حرج</span>';
  if(row.status==='high') return row.borderline?'<span class="flag-chip flag-high">⬆ حدّي</span>':'<span class="flag-chip flag-high">⬆ مرتفع</span>';
  if(row.status==='low') return '<span class="flag-chip flag-low">⬇ منخفض</span>';
  if(row.status==='unrated') return '<span class="flag-chip flag-unrated">— يحتاج تأكيد المجال</span>';
  return '<span class="flag-chip flag-normal">✓ طبيعي</span>';
}
function renderReportHTML(model){
  const critCount = model.counts.crit;
  const head = `<div class="rep-head">
    <div class="rep-brand"><strong>LabMaster</strong><span>التحاليل الطبية من السحب للنتيجة</span></div>
    <div class="rep-title">تقرير تحليل تعليمي</div>
    <div class="rep-meta">
      <span>التاريخ: <b dir="ltr">${model.date}</b></span>
      <span>الجنس: <b>${model.sexLabel}</b></span>
      <span>العمر: <b>${model.ageText}</b></span>
      <span>الحمل: <b>${model.pregLabel}</b></span>
    </div>
    <div class="rep-strip">هذا التقرير تعليمي لربط النتائج ببعضها وفهم الأنماط المحتملة، وليس تشخيصًا طبيًا ولا بديلًا عن تقرير المعمل والطبيب المعالج.</div>
  </div>`;
  const summary = `<h3 class="rep-h">ملخص تنفيذي</h3><p class="rep-summary-text">${model.summary}</p>
    <div class="report-summary">
      <span class="flag-chip flag-normal">✓ طبيعي: ${model.counts.normal}</span>
      <span class="flag-chip flag-high">⬆ مرتفع: ${model.counts.high}</span>
      <span class="flag-chip flag-low">⬇ منخفض: ${model.counts.low}</span>
      ${model.counts.crit?`<span class="flag-chip flag-crit">🚨 حرج: ${model.counts.crit}</span>`:''}
      ${model.counts.unrated?`<span class="flag-chip flag-unrated">— غير مُقيَّم: ${model.counts.unrated}</span>`:''}
      <span class="flag-chip flag-normal">إجمالي النتائج: ${model.total}</span>
    </div>`;
  const critBox = critCount?`<div class="finding finding-crit"><h3>🚨 ${critCount} قيمة حرجة — تحتاج تقييمًا طبيًا فوريًا</h3><p>وُجدت قيم في النطاق الحرج. تحقق أولًا من سلامة العينة (خاصة البوتاسيوم إن كان مرتفعًا بلا سبب ظاهر)، ثم أبلغ الطبيب المسؤول وسجّل من استلم البلاغ ووقته. لا تنتظر موعدًا مجدولًا.</p></div>`:'';
  const rows = model.rows.map(r=>{
    const t = TESTS_ALL.find(x=>x.id===r.testId);
    const suspect = r.suspect==='unit'?'<br><small style="color:#b3261e;font-weight:800">راجع الوحدة: القيمة تبدو بوحدة أخرى</small>':r.suspect==='implausible'?'<br><small style="color:#b3261e;font-weight:800">راجع القيمة: تبدو غير منطقية</small>':'';
    const note = r.note?`<br><small style="color:var(--muted)">${esc(r.note)}</small>`:'';
    return `<tr><td><strong>${esc(r.label)}</strong>${suspect}</td><td><strong>${esc(r.value)}</strong> ${esc(r.unit)}</td><td dir="ltr" style="text-align:right">${esc(r.rangeText)}</td><td>${anFlagChip(r)}</td><td>${esc(r.source)}${note}</td><td>${t?`<a href="#test/${t.id}">شرح التحليل ←</a>`:''}</td></tr>`;
  }).join('');
  const table = `<h3 class="rep-h">جدول النتائج</h3><div style="overflow-x:auto"><table class="tbl"><thead><tr><th>المؤشر</th><th>النتيجة</th><th>المجال المرجعي</th><th>الحالة</th><th>المصدر</th><th>مرجع التحليل</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  const finds = model.findings.length?`<h3 class="rep-h">الأنماط والاستنتاجات</h3>${model.findings.map(f=>`<div class="finding finding-${f.level}"><h3>${esc(f.title)}</h3><p>${esc(f.body)}</p>${f.points&&f.points.length?`<ul>${f.points.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}${f.next&&f.next.length?`<p style="margin-top:6px"><strong>ما ينقص:</strong> ${esc(f.next.join('، '))}</p>`:''}</div>`).join('')}`:'';
  const comp = model.computed.length?`<h3 class="rep-h">القيم المحسوبة</h3><div style="overflow-x:auto"><table class="tbl"><thead><tr><th>القيمة</th><th>النتيجة</th><th>المعادلة</th><th>المرجع/التصنيف</th><th>المصدر</th></tr></thead><tbody>${model.computed.map(c=>`<tr><td><strong>${esc(c.label)}</strong></td><td dir="ltr" style="text-align:right">${esc(c.text)}</td><td dir="ltr" style="text-align:right">${esc(c.formula)}</td><td>${esc(c.ref)}</td><td>${esc(c.source)}</td></tr>`).join('')}</tbody></table></div>`:'';
  const miss = model.missing.length?`<h3 class="rep-h">ما ينقص لإحكام الصورة</h3><div class="finding finding-info"><ul>${model.missing.map(m=>`<li>${esc(m)}</li>`).join('')}</ul></div>`:'';
  const method = `<h3 class="rep-h">المنهج والحدود</h3><ul class="rep-method">${model.methodLines.map(l=>`<li>${esc(l)}</li>`).join('')}</ul>`;
  const disc = `<h3 class="rep-h">إخلاء المسؤولية</h3><p class="rep-fine">هذا التقرير أُنتج آليًا من مدخلات يدوية على موقع تعليمي، ولم يُراجع من طبيب أو مختبر. المجالات المرجعية مأخوذة من مصادر منشورة ومذكورة بجانب كل قيمة، وقد تختلف عن مجالات معملك. التحليل الواحد لا يشخّص، والتشخيص مسؤولية الطبيب المعالج بعد الفحص السريري. لا تُستخدم هذه الصفحة لاتخاذ قرار علاجي أو دوائي.</p><p class="rep-sign">راجع النتائج: ____________________    التوقيع: ____________________    التاريخ: ____________</p>`;
  return head + summary + critBox + table + finds + comp + miss + method + disc;
}
function renderReportText(model){
  const lvlAr = {crit:'حرج', alert:'تنبيه', warn:'تحذير', info:'معلومة', good:'جيد'};
  const stAr = r => r.status==='crit'?'حرج':r.status==='high'?(r.borderline?'حدّي':'مرتفع'):r.status==='low'?'منخفض':r.status==='unrated'?'غير مُقيَّم':'طبيعي';
  let out = `LabMaster — تقرير تحليل تعليمي\nالتاريخ: ${model.date} | الجنس: ${model.sexLabel} | العمر: ${model.ageText} | الحمل: ${model.pregLabel}\n\nملخص تنفيذي\n${model.summary}\n\nجدول النتائج\n`;
  model.rows.forEach(r=>{ out += `${r.label} | ${r.value} ${r.unit} | ${r.rangeText} | ${stAr(r)} | ${r.source}\n`; });
  out += `\nالأنماط والاستنتاجات\n`;
  model.findings.forEach(f=>{ out += `[${lvlAr[f.level]||f.level}] ${f.title}\n${f.body}\n`; (f.points||[]).forEach(p=>{ out += `- ${p}\n`; }); if(f.next&&f.next.length) out += `ما ينقص: ${f.next.join('، ')}\n`; out += '\n'; });
  if(model.computed.length){ out += `القيم المحسوبة\n`; model.computed.forEach(c=>{ out += `${c.label}: ${c.text} (${c.source})\n`; }); out += '\n'; }
  if(model.missing.length){ out += `ما ينقص لإحكام الصورة\n`; model.missing.forEach(m=>{ out += `- ${m}\n`; }); out += '\n'; }
  out += `المنهج والحدود\n${model.methodLines.join('\n')}\n\nإخلاء المسؤولية\nهذا التقرير أُنتج آليًا من مدخلات يدوية على موقع تعليمي، ولم يُراجع من طبيب أو مختبر. المجالات المرجعية مأخوذة من مصادر منشورة ومذكورة بجانب كل قيمة، وقد تختلف عن مجالات معملك. التحليل الواحد لا يشخّص، والتشخيص مسؤولية الطبيب المعالج بعد الفحص السريري. لا تُستخدم هذه الصفحة لاتخاذ قرار علاجي أو دوائي.`;
  return out;
}
