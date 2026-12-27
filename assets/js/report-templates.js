/* ================= LabMaster — قوالب تقارير باقي التحاليل (C9) =================
   REPORT_INFO (steps.js) طبقة التجاوز الأولى. هذه القوالب تغطي الباقي بـ7 أنماط + مدخلات مخصصة. */
const REPORT_ARCHETYPES = {
 serum_chem:{ high:'{abbr} أعلى من المجال المرجعي — يُرجى الربط بالحالة السريرية وباقي نتائج البروفايل، والتعليق التفسيري النهائي للطبيب المعالج.',
   low:'{abbr} أدنى من المجال المرجعي — يُرجى الربط بالحالة السريرية، وتكرار القياس قبل اعتماد القيمة إن كانت قريبة من الحد.',
   critical:'قيمة حرجة ({abbr}): تم إبلاغ الطبيب المعالج هاتفيًا في الساعة ____ واستلمها د. ____ (سجّل الاسم والوقت في سجل التبليغ).',
   note:'العينة: {sample}. الطريقة: ____. المجال المرجعي المطبق: ____ (حسب العمر/الجنس/الجهاز).',
   reject:'العينة مرفوضة: ____ — أُعيد السحب بعد إبلاغ الحجز.' },
 hormone:{ high:'{abbr} مرتفع — تفسير الهرمون لا يكتمل برقم واحد: يُربط بالهرمون المحفِّز المقابل (TSH مع FT4، ACTH مع الكورتيزول، FSH/LH مع الإستراديول أو التستوستيرون) وبوقت السحب من اليوم.',
   low:'{abbr} منخفض — يُربط بالهرمون المحفِّز وبالأعراض، مع تسجيل وقت السحب وآخر جرعة دواء في التقرير.',
   critical:'قيمة حرجة ({abbr}): تم إبلاغ الطبيب المعالج هاتفيًا في الساعة ____ واستلمها د. ____.',
   note:'وقت السحب: ____ . آخر جرعة دواء/علاج هرموني: ____ . يوم الدورة (للسيدات): ____ .',
   reject:'العينة مرفوضة: ____ — أُعيد السحب في التوقيت الصحيح.' },
 serology_qual:{ high:'إيجابي لـ{abbr} — النتيجة تحتاج تأكيدًا بطريقة ثانية (____) قبل أي تفسير تشخيصي، ويُبلَّغ الطبيب مع سرية تامة.',
   low:'سلبي لـ{abbr} — السلبي لا ينفي الإصابة في نافذة العدوى المبكرة؛ تُعاد بعد ____ أسابيع عند استمرار الشك.',
   critical:'نتيجة إيجابية حرجة ({abbr}) أُبلغت الطبيب المعالج هاتفيًا في الساعة ____ واستلمها د. ____ مع مراعاة السرية.',
   note:'الطريقة: ____ . العينة: {sample} . حُفظت السرية: نعم. النتيجة الإيجابية تحتاج تأكيدًا مختبريًا وربطًا سريريًا.',
   reject:'العينة مرفوضة: ____ (كمية/تلوث/تخزين) — أُعيد السحب.' },
 culture:{ high:'نمو {abbr}: الميكروب المعزول ____ (Gram: ____) والحساسية مرفقة. النتيجة الأولية أُبلغت هاتفيًا في الساعة ____.',
   low:'لا نمو بعد ____ ساعة حضانة — لا ينفي العدوى إن كان المريض على مضاد حيوي؛ يُفسَّر مع موضع العينة.',
   critical:'عزل ممرض حرج/مقاوم ({abbr}) — أُبلغ الطبيب والمسؤول عن مكافحة العدوى في الساعة ____.',
   note:'العينة: {sample} . وقت الاستقبال: ____ . الحضانة: ____ ساعة. اختيار المضاد بيد الطبيب حسب الموقع والجرعة.',
   reject:'نمو مختلط/فلورا ملوثة أو عينة غير مناسبة للمزرعة — أُعيدت عينة نظيفة ولم يُعزل ممرض دال.' },
 microscopy:{ high:'وُجد ____ بالفحص المجهري المباشر ({abbr}) — يُرجى الربط بالأعراض وتكرار الفحص على عينة ثانية قبل أي قرار.',
   low:'لم يُوجد ____ بالفحص المجهري — عينة واحدة سلبية لا تنفي وجود الطفيل/الخلية الشاذة؛ تُكرر ____ مرات.',
   critical:'صورة مجهرية حرجة ({abbr}) أُبلغت الطبيب المعالج في الساعة ____ واستلمها د. ____.',
   note:'العينة: {sample} . الفحص خلال ____ دقيقة/ساعة من السحب. صبغة: ____ .',
   reject:'العينة غير كافية أو غير مطابقة (____) — أُعيد أخذ عينة.' },
 molecular:{ high:'{abbr} أعلى من الحد المرجعي — القرار العلاجي يعتمد على القيمة المطلقة والاتجاه عبر الزمن والتحاليل المرافقة (إنزيمات الكبد/CD4)، ويقرره الطبيب المعالج.',
   low:'{abbr} غير قابل للكشف أو أدنى من حد الكشف — حد الكشف لهذا الاختبار ____ IU/ml، والسلبي لا ينفي وجود حمل فيروسي تحت الحد.',
   critical:'حمل فيروسي مرتفع ({abbr}) أُبلغ الطبيب المعالج في الساعة ____ واستلمها د. ____ مع سرية تامة.',
   note:'الطريقة: Real-time PCR. حد الكشف: ____ . العينة: {sample} . تم فصل البلازما خلال ____ ساعة.',
   reject:'العينة مرفوضة: ____ (أنبوبة EDTA غير مناسبة/تخزين/تلوث) — أُعيد السحب.' },
 panel:{ high:'في الباقة ({abbr}) قيم خارج المجال — يُرجى قراءتها كمجموعة واحدة وليس كل بند منفصلًا، والتعليق النهائي للطبيب المعالج.',
   low:'في الباقة ({abbr}) قيم أدنى من المجال — راجع البنود معًا قبل أي تفسير.',
   critical:'قيمة حرجة داخل الباقة ({abbr}): أُبلغ الطبيب المعالج في الساعة ____ واستلمها د. ____.',
   note:'الباقة تشمل ____ مفردة. كل مفردة تُسحب حسب نوع عينتها ووقتها. النتائج غير المطلوبة أو الملغاة مذكورة في التقرير الكامل.',
   reject:'مفردة من الباقة مرفوضة: ____ — أُعيدت وحدها دون إعادة الباقة كاملة.' }
};
const REPORT_ARCHETYPE = {
  serum_chem:[ 'esr','crp','electrolytes','mg-phosphate','uric-acid','ck-ldh','ammonia',
    'apolipoproteins','homocysteine','trace-elements','tdm','spep','toxicology-levels',
    'serum-osmolality','calcium-vitd','iron-b12','ckmb-amylase','protein-c-s','aptt',
    'ppbs-ogtt','platelet-aggregation','bone-turnover','chromogranin','fecal-calprotectin',
    'asot','thyroid-antibodies','sickling-osmotic' ],
  hormone:[ 'fertility-hormones','testosterone','cortisol','estradiol','progesterone',
    'amh-inhibin','dhea-s','insulin-cpeptide','pth','calcitonin-thyroglobulin','acth',
    'aldosterone-renin','growth-hormone','trab','oh-progesterone','shbg-free-androgen',
    'urine-catecholamines' ],
  serology_qual:[ 'hiv','syphilis','widal','brucella','ebv-panel','mmr-varicella','hla-b27',
    'dengue','hav-markers','hcv-markers','hepb','antiphospholipid','autoimmune-hepatitis',
    'ana-profile','rf-ccp','celiac-ttg','complement','ige-allergy','psa','afp','cea',
    'ca19-9','ca125','ca15-3','rota-bilharzia-std','quantiferon','malaria-rapid',
    'respiratory-ag','stool-parasite-ag','urine-pregnancy','urine-drugs','pinworm-tape' ],
  culture:[ 'stool-culture','sputum-culture','wound-gram','throat-culture','semen-culture',
    'prostatic-secretion','fungal-koh','vaginal-hvs' ],
  microscopy:[ 'malaria','blood-film','bone-marrow','fnac','stool-occult','helicobacter' ],
  molecular:[ 'hbv-dna','hcv-rna','hiv-viral-cd4','dna-fragmentation','thrombophilia-genetic','hpv-dna' ],
  panel:[ 'premarital-package','pregnancy-package','abortion-thrombophilia','osteoporosis-panel',
    'serous-fluids','synovial','creatinine-clearance','hb-electrophoresis','crossmatch',
    'ihc-waxblock','urine-acr' ]
};
/* مدخلات مخصصة (§A8.4): example بنفس أسماء صفوف ref + تعليق محدد إلزامي في note */
const REPORT_BESPOKE = {
 'blood-film':{archetype:'microscopy', example:[['RBC morphology','Sickle cells seen','—','Normal morphology','H'],['WBC differential','Neutrophils 62% · Lymphocytes 28%','%','—','—'],['Platelets','Adequate, no clumps','×10³/µL','150 – 400','—'],['Schistocytes','Absent','—','Absent','—'],['Blasts','Absent','—','Absent','—']], comments:{note:'صورة الشريحة تُوصف ولا تُشخَّص: يُذكر وجود/غياب Schistocytes وBlasts وPoikilocytosis مع نسبة تقريبية، والقرار للطبيب مع باقي صورة الدم.'}},
 'reticulocyte':{archetype:'serum_chem', example:[['Reticulocytes','2.8','%','0.5 – 1.5','H'],['Absolute reticulocytes','118','×10³/µL','25 – 75','H'],['IRF','0.42','—','—','—']], comments:{note:'الشبكيات تُقرأ مع الهيموجلوبين: ارتفاعها يعني رد نخاع (فقد دم/تكسير) وانخفاضها مع أنيميا يعني فشل إنتاج — والتصحيح بالهيماتوكريت مطلوب عند الأنيميا الشديدة.'}},
 'hb-electrophoresis':{archetype:'panel', example:[['Hb A','60','%','≈ 95 – 98 (طبيعي)','L'],['Hb A2','5.4','%','2.2 – 3.2','H'],['Hb F','1.0','%','< 1 (بالغ)','—'],['Hb S/C/E','S present','—','Absent','H']], comments:{note:'النتيجة تُفسَّر مع MCV/MCH والفريتين: ارتفاع HbA2 يوجّه للثلاسيميا الصغرى، ولا يُشخَّص حامل الثلاسيميا من الهيموجلوبين وحده.'}},
 'g6pd':{archetype:'serum_chem', example:[['G6PD activity','8.2','U/g Hb','4.6 – 13.5','—'],['Qualitative','Normal','—','Normal','—']], comments:{note:'النقص يُقرأ بعد استقرار الحالة وبعد ____ أسابيع من نوبة التكسير، لأن القيمة ترتفع كذبًا أثناء النوبة وبعد نقل الدم.'}},
 'coombs':{archetype:'serology_qual', example:[['Direct Coombs (DAT)','Positive (2+)','—','Negative','H'],['Indirect Coombs (IAT)','Negative','—','Negative','—']], comments:{note:'DAT إيجابي يعني أجسامًا/متممًا على سطح الكريات — يُربط بالهيموغلوبين والشبكيات وLDH والبيليروبين لتحديد التكسير المناعي.'}},
 'd-dimer':{archetype:'serum_chem', example:[['D-Dimer','1,240','ng/mL FEU','< 500','H'],['Cut-off for age','____ (حسب العمر × 0.01 فوق 50)','ng/mL FEU','—','—']], comments:{note:'الدي-دايمر له قيمة استبعاد عالية وليست تأكيدية: ارتفاعه يحدث مع العدوى والحمل والجراحة والسرطان، والحد التشخيصي للاستبعاد يتعدل بالعمر (العمر × 0.01 mg/L FEU فوق 50 سنة) حسب بروتوكول المعمل.'}},
 'fibrinogen':{archetype:'serum_chem', example:[['Fibrinogen','92','mg/dl','200 – 450','L']], comments:{note:'فيبرينوجين منخفض مع صفائح منخفضة وPT مطوّل = نمط استهلاكي (DIC) يحتاج تأكيدًا عاجلًا وإبلاغًا فوريًا.'}},
 'lactate':{archetype:'serum_chem', example:[['Lactate','4.6','mmol/L','0.5 – 2.2','H']], comments:{note:'اللاكتيك يُقرأ مع الحالة الدورانية: ارتفاعه مع حماض يعني نقص تروية/إنتان حتى يثبت العكس، ويُعاد بعد ____ ساعة بعد الإنعاش.'}},
 'nt-probnp':{archetype:'serum_chem', example:[['NT-proBNP','1,850','pg/ml','< 300 (حاد)','H'],['Age-adjusted cut-off','____ pg/ml (حسب العمر)','pg/ml','—','—']], comments:{note:'الحد التشخيصي لـNT-proBNP يتغير بالعمر (أعلى فوق 75 سنة) ويقل في السمنة ويرتفع في القصور الكلوي والرجفان الأذيني — يُقرأ مع ذلك كله.'}},
 'procalcitonin':{archetype:'serum_chem', example:[['Procalcitonin','3.8','ng/ml','< 0.05 – 0.1','H']], comments:{note:'البروكالسيتونين يدعم التشخيص ولا يحسمه: يرتفع في الإنتان البكتيري وفي القصور الكلوي، ولا يرتفع في معظم العدوى الفيروسية.'}},
 'helicobacter':{archetype:'microscopy', example:[['H. pylori Stool Ag','Positive','—','Negative','H']], comments:{note:'اختبار المستضد بالبراز أو التنفس يحدد وجود العدوى النشطة؛ الأمصال IgG لا تفرّق بين عدوى حالية وسابقة ولا تُستخدم لمتابعة الاستجابة.'}},
 'stool-occult':{archetype:'microscopy', example:[['FIT / FOBT','Positive','—','Negative','H']], comments:{note:'إيجابي: دم خفي بالبراز — يُعاد الاختبار ويُوجَّه المريض لتنظير قولون؛ الدواء المضاد للالتهاب والأسبيرين يرفع الإيجابية الكاذبة.'}},
 'urine-acr':{archetype:'panel', example:[['ACR','86','mg/g','< 30','H'],['Albumin (urine)','9.4','mg/L','—','—'],['Creatinine (urine)','110','mg/dl','—','—']], comments:{note:'ACR يُصنَّف KDIGO: A1 أقل من 30، A2 من 30 إلى 300، A3 أكثر من 300 — ويُثبت بتكرار صباحي (2 من 3) بعد استبعاد العدوى والمجهود.'}},
 'creatinine-clearance':{archetype:'panel', example:[['Serum Creatinine','1.1','mg/dl','0.7 – 1.3','—'],['Urine Creatinine','68','mg/dl','—','—'],['24h Volume','1,850','ml','—','—'],['CrCl','___','ml/min/1.73','___','—']], comments:{note:'الاستخلاص يُحسب من تجميع ____ ساعة كامل، ويُصحح لمساحة الجسم عند الأطفال؛ تجميع ناقص = قيمة منخفضة كاذبة.'}},
 'serous-fluids':{archetype:'panel', example:[['Appearance','Straw colored, clear','—','Clear','—'],['WBC','420','cells/µL','< 1000','—'],['Neutrophils','8','%','—','—'],['Protein (fluid)','2.1','g/dl','—','—'],['LDH (fluid)','180','U/L','—','—'],['Glucose (fluid)','98','mg/dl','—','—'],['SAAG','1.4','g/dl','< 1.1 غير بوابي','H']], comments:{note:'التمييز بين الرشح والنضحة لا يُبنى على البروتين وحده: SAAG ≥1.1 g/dL يعني بوابة، ومعايير Light\'s تحدد النضحة في الجنبة.'}},
 'synovial':{archetype:'panel', example:[['Appearance','Clear, viscous','—','Clear','—'],['WBC','650','cells/µL','< 200','H'],['Neutrophils','22','%','—','—'],['Crystals','MSU crystals seen','—','None','H'],['Gram / Culture','Pending','—','No growth','—']], comments:{note:'سائل المفصل: عدّ الخلايا هو المفتاح (التهابي >2000، إنتاني >50000) مع الكريستالات والصيغة — سحب بلا مزرعة يُفقد أهم نتيجة.'}},
 'crossmatch':{archetype:'panel', example:[['ABO/Rh (patient)','O Rh D positive','—','—','—'],['ABO/Rh (donor unit)','O Rh D positive','—','—','—'],['Crossmatch','Compatible','—','Compatible','—'],['Antibody screen','Negative','—','Negative','—']], comments:{note:'التوافق يُقرأ مع فصيلة المريض والمتبرع وفحص الأجسام المضادة؛ النتيجة تُعتمد بعد التحقق المزدوج من هوية العينة والمريض.'}},
 'premarital-package':{archetype:'panel', example:[['Blood Group','A Rh D positive','—','—','—'],['CBC','Within reference','—','—','—'],['HBsAg','Non-reactive','—','Non-reactive','—'],['Anti-HCV','Non-reactive','—','Non-reactive','—'],['HIV 4th gen','Non-reactive','—','Non-reactive','—']], comments:{note:'الباقة تُقرأ كملف واحد للطرفين: كل نتيجة إيجابية تحتاج تأكيدًا ومشورة قبل الزواج، والسرية بين الطرفين مسؤولية الطبيب لا التقرير.'}},
 'pregnancy-package':{archetype:'panel', example:[['CBC (Hb)','11.4','g/dl','≥11 (حمل)','—'],['Blood Group + Rh','O Rh D positive','—','—','—'],['FBS','88','mg/dl','70 – 99','—'],['TSH','1.9','mIU/L','حسب الثلث','—'],['Urine','Protein negative','—','Negative','—']], comments:{note:'في الحمل تُقرأ كل قيمة بمجال الحمل: Hb بحد WHO للثلث، TSH بمجال الثلث، والكرياتينين أقل من غير الحامل — ولا تُقارن بمجالات غير الحامل.'}},
 'abortion-thrombophilia':{archetype:'panel', example:[['Lupus anticoagulant','Positive','—','Negative','H'],['Anticardiolipin IgG','42','GPL','< 20','H'],['Anti-β2GPI IgG','58','U/ml','< 20','H'],['Protein C activity','92','%','70 – 140','—'],['Protein S free','68','%','55 – 123','—'],['Antithrombin','98','%','80 – 120','—']], comments:{note:'تكرار السقط يحتاج نتائج متكررة: أجسام مضادات الفوسفوليبيد تُعاد بعد 12 أسبوعًا لتأكيد متلازمة APS، وفحوص التجلط لا تُؤخذ أثناء الحمل أو على مضاد التخثر.'}},
 'hiv':{archetype:'serology_qual', example:[['HIV 1/2 Ag/Ab (4th gen)','Reactive','—','Non-reactive','H'],['Confirmation','Pending (differentiation + NAT)','—','—','—']], comments:{note:'الفحص المبدئي الإيجابي يحتاج تأكيدًا بطريقة مختلفة؛ النتيجة تُبلَّغ بسرية تامة للطبيب المعالج فقط، ولا تُكتب في تقرير يُسلَّم للمريض مباشرة.'}},
 'torch':{archetype:'serology_qual', example:[['Toxoplasma IgG','Positive','—','—','—'],['Toxoplasma IgM','Negative','—','Negative','—'],['Rubella IgG','Positive','—','—','—'],['CMV IgG/IgM','IgG pos / IgM neg','—','—','—']], comments:{note:'IgG إيجابي يعني مناعة سابقة وليس عدوى حالية، وIgM إيجابي يحتاج تأكيدًا (Avidity) — لا تُقرأ الباقة كإيجابية/سلبية واحدة.'}}
};

const REPORT_TEMPLATES = {};
for(const [arch, ids] of Object.entries(REPORT_ARCHETYPE)){
  for(const id of ids){
    if(!REPORT_TEMPLATES[id]) REPORT_TEMPLATES[id] = {archetype:arch, comments:REPORT_ARCHETYPES[arch]};
  }
}
for(const [id, b] of Object.entries(REPORT_BESPOKE)){
  const baseArch = b.archetype || REPORT_TEMPLATES[id]?.archetype;
  const baseComments = baseArch ? REPORT_ARCHETYPES[baseArch] : {};
  REPORT_TEMPLATES[id] = {example:b.example, archetype:baseArch, comments:{...baseComments, ...(b.comments||{})}};
}
