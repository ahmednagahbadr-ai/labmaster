/* ================= LabMaster Analyzer — طبقة المجالات المرجعية (C5) =================
   كل قيمة لها مصدر مسمى في RANGE_SOURCES. ما لا مصدر له: unknown:true ولا يُعلَّم أبدًا. */
const RANGE_SOURCES = {
  who2024:      { short:'WHO 2024',    label:'WHO guideline on haemoglobin cutoffs to define anaemia (2024)',
                  url:'https://iris.who.int/bitstream/handle/10665/376196/9789240088542-eng.pdf' },
  caliperHeme:  { short:'CALIPER',     label:'CALIPER paediatric haematology reference intervals, CLSI EP28-A3c (Bohn 2023, Int J Lab Hematol)',
                  url:'https://onlinelibrary.wiley.com/doi/full/10.1111/ijlh.14068' },
  iowaCreat:    { short:'Iowa Labs',   label:'University of Iowa Health Care Pathology Handbook, creatinine age-specific reference ranges',
                  url:'https://www.healthcare.uiowa.edu/path_handbook/handbook/test530.html' },
  safety2010:   { short:'SAFETY 2010', label:'Schwimmer et al., SAFETY study, paediatric ALT upper limits (Gastroenterology 2010)',
                  url:'https://pubmed.ncbi.nlm.nih.gov/20064512/' },
  alpPediatric: { short:'ALP study',   label:'Serum ALP reference intervals in 873 healthy children 1–18 y (2022), replace with your analyzer\'s paediatric RI if available',
                  url:'https://pmc.ncbi.nlm.nih.gov/articles/PMC9659844/' },
  nhlbi2011:    { short:'NHLBI 2011',  label:'NHLBI Expert Panel, Integrated Guidelines for Cardiovascular Health in Children, Table 9-1',
                  url:'https://www.nhlbi.nih.gov/files/docs/guidelines/peds_guidelines_full.pdf' },
  ada2025:      { short:'ADA 2025',    label:'ADA Standards of Care in Diabetes 2025, Section 2, Diagnosis and Classification',
                  url:'https://diabetesjournals.org/care/article/48/Supplement_1/S27/157566/2-Diagnosis-and-Classification-of-Diabetes' },
  ata2017:      { short:'ATA 2017',    label:'ATA Guidelines, Thyroid Disease During Pregnancy and the Postpartum (2017)',
                  url:'https://journals.sagepub.com/doi/full/10.1089/thy.2016.0457' },
  kdigo2024:    { short:'KDIGO 2024',  label:'KDIGO 2024 Clinical Practice Guideline for CKD, GFR and albuminuria categories',
                  url:'https://kdigo.org/wp-content/uploads/2024/03/KDIGO-2024-CKD-Guideline.pdf' },
  who2020Fer:   { short:'WHO 2020',    label:'WHO guideline on use of ferritin concentrations to assess iron status (2020)',
                  url:'https://iris.who.int/bitstream/handle/10665/331505/9789240000124-eng.pdf' },
  ckdepi2021:   { short:'CKD-EPI 2021',label:'CKD-EPI 2021 creatinine equation (NIDDK)',
                  url:'https://www.niddk.nih.gov/research-funding/research-programs/kidney-clinical-research-epidemiology/laboratory/glomerular-filtration-rate-equations/adults' },
  ckidU25:      { short:'CKiD U25',    label:'CKiD U25 eGFR equations, ages 1–25 (NIDDK)',
                  url:'https://www.niddk.nih.gov/research-funding/research-programs/kidney-clinical-research-epidemiology/laboratory/glomerular-filtration-rate-equations/children-adolescents-young-adults' },
  whoSemen2021: { short:'WHO 2021',    label:'WHO laboratory manual for the examination and processing of human semen, 6th ed. (2021)',
                  url:'https://www.who.int/publications/i/item/9789240030787' },
  lab:          { short:'قيم عامة',    label:'قيم مرجعية عامة منشورة على الموقع — تختلف من معمل لآخر حسب الطريقة والجهاز، وتحتاج تأكيدًا من المعمل صاحب التقرير',
                  url:null }
};

const _PED_UNKNOWN = {ageMin:0, ageMax:18, unknown:true, src:'lab', note:'المجال المرجعي لهذا العمر يختلف عن البالغين — يحتاج مجال المعمل حسب العمر.'};
const _ALP_PED_NOTE = 'مجالات ALP عند الأطفال من دراسة منشورة (873 طفلًا 1–18 سنة) — تختلف بالجهاز، وتُقرأ مع مجال معملك.';

const ANALYTES = [
 {id:'hb', kind:'num', label:'الهيموجلوبين Hb', unit:'g/dl', group:'صورة الدم CBC', testId:'cbc', decimals:1, crit:{lo:7,hi:null},
  partitions:[
   {ageMin:0,ageMax:1,lo:9.7,hi:13.6,src:'caliperHeme'},
   {ageMin:1,ageMax:4,lo:10.6,hi:13.5,src:'caliperHeme'},
   {ageMin:4,ageMax:14,lo:11.7,hi:14.0,src:'caliperHeme'},
   {ageMin:14,ageMax:19,sex:'female',lo:11.8,hi:14.8,src:'caliperHeme'},
   {ageMin:14,ageMax:19,sex:'male',lo:13.2,hi:16.7,src:'caliperHeme'},
   {ageMin:19,sex:'male',lo:13.0,hi:17.0,src:'who2024',srcHi:'lab'},
   {ageMin:19,sex:'female',pregnancy:false,lo:12.0,hi:15.5,src:'who2024',srcHi:'lab'},
   {ageMin:15,sex:'female',pregnancy:true,trimester:1,lo:11.0,hi:15.5,src:'who2024',srcHi:'lab'},
   {ageMin:15,sex:'female',pregnancy:true,trimester:2,lo:10.5,hi:15.5,src:'who2024',srcHi:'lab'},
   {ageMin:15,sex:'female',pregnancy:true,trimester:3,lo:11.0,hi:15.5,src:'who2024',srcHi:'lab'}
  ]},
 {id:'hct', kind:'num', label:'الهيماتوكريت HCT', unit:'%', group:'صورة الدم CBC', testId:'cbc', decimals:0,
  partitions:[
   {ageMin:0,ageMax:1,lo:29,hi:40,src:'caliperHeme'},
   {ageMin:1,ageMax:4,lo:33,hi:40,src:'caliperHeme'},
   {ageMin:4,ageMax:14,lo:35,hi:43,src:'caliperHeme'},
   {ageMin:14,ageMax:19,sex:'female',lo:36,hi:46,src:'caliperHeme'},
   {ageMin:14,ageMax:19,sex:'male',lo:40,hi:50,src:'caliperHeme'},
   {ageMin:19,sex:'female',lo:36,hi:46,src:'lab'},
   {ageMin:19,sex:'male',lo:40,hi:50,src:'lab'}
  ]},
 {id:'wbc', kind:'num', label:'كرات الدم البيضاء WBC', unit:'×10³/µL', group:'صورة الدم CBC', testId:'cbc', decimals:2, crit:{lo:1,hi:30},
  partitions:[
   {ageMin:0,ageMax:3,lo:5.6,hi:12.2,src:'caliperHeme'},
   {ageMin:3,ageMax:5,lo:5.0,hi:10.1,src:'caliperHeme'},
   {ageMin:5,ageMax:19,lo:4.0,hi:9.2,src:'caliperHeme'},
   {ageMin:19,lo:4.0,hi:11.0,src:'lab'}
  ]},
 {id:'platelet', kind:'num', label:'الصفائح Platelets', unit:'×10³/µL', group:'صورة الدم CBC', testId:'cbc', decimals:0, crit:{lo:50,hi:null},
  partitions:[
   {ageMin:0,ageMax:1,lo:225,hi:620,src:'caliperHeme'},
   {ageMin:1,ageMax:12,lo:222,hi:444,src:'caliperHeme'},
   {ageMin:12,ageMax:19,lo:190,hi:388,src:'caliperHeme'},
   {ageMin:19,lo:150,hi:400,src:'lab'}
  ]},
 {id:'mcv', kind:'num', label:'متوسط حجم الكرية MCV', unit:'fL', group:'صورة الدم CBC', testId:'cbc', decimals:1,
  partitions:[
   {ageMin:0,ageMax:1,lo:72.3,hi:98.9,src:'caliperHeme'},
   {ageMin:1,ageMax:4,lo:74.8,hi:87.1,src:'caliperHeme'},
   {ageMin:4,ageMax:14,sex:'female',lo:80.4,hi:91.9,src:'caliperHeme'},
   {ageMin:4,ageMax:14,sex:'male',lo:79.2,hi:91.4,src:'caliperHeme'},
   {ageMin:14,ageMax:19,lo:81.1,hi:95.6,src:'caliperHeme'},
   {ageMin:19,lo:80,hi:100,src:'lab'}
  ]},
 {id:'mch', kind:'num', label:'MCH', unit:'pg', group:'صورة الدم CBC', testId:'cbc', decimals:1,
  partitions:[
   {ageMin:0,ageMax:1,lo:23.9,hi:33.4,src:'caliperHeme'},
   {ageMin:1,ageMax:4,lo:24.3,hi:28.8,src:'caliperHeme'},
   {ageMin:4,ageMax:12,lo:26.1,hi:30.4,src:'caliperHeme'},
   {ageMin:12,ageMax:19,lo:25.7,hi:31.7,src:'caliperHeme'},
   {ageMin:19,lo:27,hi:33,src:'lab'}
  ]},
 {id:'neut', kind:'num', label:'Neutrophils %', unit:'%', group:'صورة الدم CBC', testId:'cbc', decimals:0,
  partitions:[
   {ageMin:0,ageMax:1,lo:10.3,hi:49.0,src:'caliperHeme'},
   {ageMin:1,ageMax:9,lo:20.5,hi:67.7,src:'caliperHeme'},
   {ageMin:9,ageMax:19,lo:37.5,hi:72.8,src:'caliperHeme'},
   {ageMin:19,lo:40,hi:70,src:'lab'}
  ]},
 {id:'lymph', kind:'num', label:'Lymphocytes %', unit:'%', group:'صورة الدم CBC', testId:'cbc', decimals:0,
  partitions:[
   {ageMin:0,ageMax:1,lo:23.4,hi:79.8,src:'caliperHeme'},
   {ageMin:1,ageMax:5,lo:24.4,hi:74.8,src:'caliperHeme'},
   {ageMin:5,ageMax:15,lo:20.6,hi:55.9,src:'caliperHeme'},
   {ageMin:15,ageMax:19,lo:18.3,hi:50.9,src:'caliperHeme'},
   {ageMin:19,lo:20,hi:45,src:'lab'}
  ]},
 {id:'eos', kind:'num', label:'Eosinophils %', unit:'%', group:'صورة الدم CBC', testId:'cbc', decimals:0,
  partitions:[
   {ageMin:0,ageMax:15,lo:0.7,hi:9.3,src:'caliperHeme'},
   {ageMin:15,ageMax:19,lo:0.3,hi:6.0,src:'caliperHeme'},
   {ageMin:19,lo:1,hi:6,src:'lab'}
  ]},
 {id:'retic', kind:'num', label:'الشبكيات Reticulocytes', unit:'%', group:'صورة الدم CBC', testId:'reticulocyte', decimals:2,
  partitions:[
   {ageMin:0,ageMax:1,lo:0.84,hi:4.14,src:'caliperHeme'},
   {ageMin:1,ageMax:19,lo:0.82,hi:2.44,src:'caliperHeme'},
   {ageMin:19,lo:0.5,hi:1.5,src:'lab'}
  ]},
 {id:'esr', kind:'num', label:'سرعة الترسيب ESR', unit:'mm/hr', group:'الالتهاب', testId:'esr', decimals:0,
  partitions:[{..._PED_UNKNOWN},{ageMin:19,sex:'male',lo:0,hi:15,src:'lab'},{ageMin:19,sex:'female',lo:0,hi:20,src:'lab'}]},
 {id:'crp', kind:'num', label:'CRP', unit:'mg/L', group:'الالتهاب', testId:'crp', decimals:1,
  partitions:[{..._PED_UNKNOWN},{ageMin:19,lo:0,hi:10,src:'lab'}]},
 {id:'alt', kind:'num', label:'ALT', unit:'U/L', group:'وظائف الكبد', testId:'lft', decimals:0,
  partitions:[
   {ageMin:0,ageMax:19,sex:'male',lo:0,hi:25.8,src:'safety2010'},
   {ageMin:0,ageMax:19,sex:'female',lo:0,hi:22.1,src:'safety2010'},
   {ageMin:19,lo:0,hi:40,src:'lab'}
  ]},
 {id:'ast', kind:'num', label:'AST', unit:'U/L', group:'وظائف الكبد', testId:'lft', decimals:0,
  partitions:[{..._PED_UNKNOWN},{ageMin:19,lo:0,hi:40,src:'lab'}]},
 {id:'alp', kind:'num', label:'ALP', unit:'U/L', group:'وظائف الكبد', testId:'lft', decimals:0,
  partitions:[
   {ageMin:1,ageMax:4,lo:253,hi:770,src:'alpPediatric',note:_ALP_PED_NOTE},
   {ageMin:4,ageMax:9,lo:273,hi:871,src:'alpPediatric',note:_ALP_PED_NOTE},
   {ageMin:9,ageMax:14,lo:215,hi:894,src:'alpPediatric',note:_ALP_PED_NOTE},
   {ageMin:14,ageMax:18,lo:229,hi:739,src:'alpPediatric',note:_ALP_PED_NOTE},
   {ageMin:18,lo:40,hi:130,src:'lab'}
  ]},
 {id:'ggt', kind:'num', label:'GGT', unit:'U/L', group:'وظائف الكبد', testId:'lft', decimals:0,
  partitions:[{..._PED_UNKNOWN},{ageMin:19,lo:9,hi:50,src:'lab'}]},
 {id:'bilit', kind:'num', label:'بيليروبين كلي', unit:'mg/dl', group:'وظائف الكبد', testId:'lft', decimals:2,
  partitions:[{..._PED_UNKNOWN},{ageMin:19,lo:0.2,hi:1.2,src:'lab'}]},
 {id:'bilid', kind:'num', label:'بيليروبين مباشر', unit:'mg/dl', group:'وظائف الكبد', testId:'lft', decimals:2,
  partitions:[{..._PED_UNKNOWN},{ageMin:19,lo:0,hi:0.3,src:'lab'}]},
 {id:'albumin', kind:'num', label:'الألبومين', unit:'g/dl', group:'وظائف الكبد', testId:'lft', decimals:1,
  partitions:[{..._PED_UNKNOWN},{ageMin:19,lo:3.5,hi:5,src:'lab'},
   {ageMin:15,sex:'female',pregnancy:true,unknown:true,src:'lab',note:'مجال ألبومين الحمل يحتاج تأكيد المعمل — يُفسَّر بحذر مع الحمل والالتهاب.'}]},
 {id:'inr', kind:'num', label:'INR', unit:'—', group:'التجلط', testId:'pt-inr', decimals:2, crit:{lo:null,hi:5},
  partitions:[{..._PED_UNKNOWN},{ageMin:19,lo:0.9,hi:1.1,src:'lab'}]},
 {id:'aptt', kind:'num', label:'aPTT', unit:'sec', group:'التجلط', testId:'aptt', decimals:0,
  partitions:[{..._PED_UNKNOWN},{ageMin:19,lo:25,hi:35,src:'lab'}]},
 {id:'fibrinogen', kind:'num', label:'فيبرينوجين', unit:'mg/dl', group:'التجلط', testId:'fibrinogen', decimals:0, crit:{lo:100,hi:null},
  partitions:[{..._PED_UNKNOWN},{ageMin:19,lo:200,hi:450,src:'lab'},
   {ageMin:15,sex:'female',pregnancy:true,unknown:true,src:'lab',note:'الفيبرينوجين يرتفع طبيعيًا في الحمل — يحتاج مجال المعمل الخاص بالحمل.'}]},
 {id:'creatinine', kind:'num', label:'الكرياتينين', unit:'mg/dl', group:'وظائف الكلى', testId:'kft', decimals:2,
  partitions:[
   {ageMin:0.041,ageMax:2,lo:0.20,hi:0.40,src:'iowaCreat'},
   {ageMin:2,ageMax:4,lo:0.30,hi:0.50,src:'iowaCreat'},
   {ageMin:4,ageMax:12,lo:0.40,hi:0.70,src:'iowaCreat'},
   {ageMin:12,ageMax:16,lo:0.50,hi:0.90,src:'iowaCreat'},
   {ageMin:16,ageMax:19,sex:'female',lo:0.51,hi:0.95,src:'iowaCreat'},
   {ageMin:16,ageMax:19,sex:'male',lo:0.67,hi:1.17,src:'iowaCreat'},
   {ageMin:19,sex:'female',lo:0.6,hi:1.1,src:'lab'},
   {ageMin:19,sex:'male',lo:0.7,hi:1.3,src:'lab'},
   {ageMin:15,sex:'female',pregnancy:true,unknown:true,src:'lab',note:'الكرياتينين ينخفض طبيعيًا في الحمل (زيادة معدل الفلترة) — مجال الحمل يحتاج تأكيد المعمل، ولا تُفسَّر القيمة بمجال غير الحامل.'}
  ]},
 {id:'urea', kind:'num', label:'اليوريا Urea', unit:'mg/dl', group:'وظائف الكلى', testId:'kft', decimals:0,
  partitions:[{..._PED_UNKNOWN},{ageMin:19,lo:15,hi:40,src:'lab'}]},
 {id:'egfr', kind:'num', label:'eGFR (من المعمل)', unit:'ml/min', group:'وظائف الكلى', testId:'kft', decimals:0, crit:{lo:15,hi:null},
  partitions:[{..._PED_UNKNOWN},{ageMin:19,lo:90,hi:null,src:'lab'}]},
 {id:'na', kind:'num', label:'الصوديوم Na', unit:'mmol/L', group:'الأملاح', testId:'electrolytes', decimals:0, crit:{lo:120,hi:160},
  partitions:[{..._PED_UNKNOWN},{ageMin:19,lo:135,hi:145,src:'lab'}]},
 {id:'k', kind:'num', label:'البوتاسيوم K', unit:'mmol/L', group:'الأملاح', testId:'electrolytes', decimals:1, crit:{lo:2.8,hi:6},
  partitions:[{..._PED_UNKNOWN},{ageMin:19,lo:3.5,hi:5.1,src:'lab'}]},
 {id:'cl', kind:'num', label:'الكلوريد Cl', unit:'mmol/L', group:'الأملاح', testId:'electrolytes', decimals:0,
  partitions:[{..._PED_UNKNOWN},{ageMin:19,lo:98,hi:107,src:'lab'}]},
 {id:'hco3', kind:'num', label:'البيكربونات HCO₃', unit:'mmol/L', group:'الأملاح', testId:'electrolytes', decimals:0,
  partitions:[{..._PED_UNKNOWN},{ageMin:19,lo:22,hi:29,src:'lab'},
   {ageMin:15,sex:'female',pregnancy:true,unknown:true,src:'lab',note:'مجال البيكربونات في الحمل يحتاج تأكيد المعمل.'}]},
 {id:'ca', kind:'num', label:'كالسيوم كلي', unit:'mg/dl', group:'الأملاح والعظام', testId:'calcium-vitd', decimals:1, crit:{lo:6,hi:13},
  partitions:[{..._PED_UNKNOWN},{ageMin:19,lo:8.5,hi:10.5,src:'lab'},
   {ageMin:15,sex:'female',pregnancy:true,unknown:true,src:'lab',note:'مجال الكالسيوم في الحمل يحتاج تأكيد المعمل مع تصحيح الألبومين.'}]},
 {id:'mg', kind:'num', label:'المغنيسيوم', unit:'mg/dl', group:'الأملاح والعظام', testId:'mg-phosphate', decimals:1,
  partitions:[{..._PED_UNKNOWN},{ageMin:19,lo:1.7,hi:2.2,src:'lab'}]},
 {id:'phos', kind:'num', label:'الفوسفات', unit:'mg/dl', group:'الأملاح والعظام', testId:'mg-phosphate', decimals:1,
  partitions:[{..._PED_UNKNOWN},{ageMin:19,lo:2.5,hi:4.5,src:'lab'}]},
 {id:'vitd', kind:'num', label:'فيتامين D (25-OH)', unit:'ng/ml', group:'الأملاح والعظام', testId:'calcium-vitd', decimals:0,
  partitions:[{..._PED_UNKNOWN},{ageMin:19,lo:30,hi:null,src:'lab'}]},
 {id:'pth', kind:'num', label:'PTH', unit:'pg/ml', group:'الأملاح والعظام', testId:'pth', decimals:0,
  partitions:[{..._PED_UNKNOWN},{ageMin:19,lo:15,hi:65,src:'lab'}]},
 {id:'fbs', kind:'num', label:'سكر صائم FBS', unit:'mg/dl', group:'السكر', testId:'fbs', decimals:0, crit:{lo:54,hi:450},
  partitions:[{ageMin:0,lo:70,hi:99,src:'ada2025'}]},
 {id:'pp2h', kind:'num', label:'سكر بعد الأكل بساعتين', unit:'mg/dl', group:'السكر', testId:'ppbs-ogtt', decimals:0,
  partitions:[{ageMin:0,lo:70,hi:140,src:'ada2025'}]},
 {id:'hba1c', kind:'num', label:'التراكمي HbA1c', unit:'%', group:'السكر', testId:'hba1c', decimals:1,
  partitions:[{ageMin:0,lo:null,hi:5.7,src:'ada2025'}],
  note:'HbA1c لا يُستخدم لتشخيص السكري في الحمل، ويتأثر بفقر الدم ونقل الدم وأمراض الهيموغلوبين والكلى — القرار للطبيب.'},
 {id:'chol', kind:'num', label:'كوليسترول كلي', unit:'mg/dl', group:'الدهون', testId:'lipid', decimals:0,
  partitions:[
   {ageMin:2,ageMax:19,lo:null,hi:170,warnHi:200,src:'nhlbi2011'},
   {ageMin:19,lo:0,hi:200,src:'lab'}
  ]},
 {id:'ldl', kind:'num', label:'LDL', unit:'mg/dl', group:'الدهون', testId:'lipid', decimals:0,
  partitions:[
   {ageMin:2,ageMax:19,lo:null,hi:110,warnHi:130,src:'nhlbi2011'},
   {ageMin:19,lo:0,hi:100,src:'lab'}
  ]},
 {id:'nonhdl', kind:'num', label:'Non-HDL (محسوب)', unit:'mg/dl', group:'الدهون', testId:'lipid', decimals:0,
  partitions:[
   {ageMin:2,ageMax:19,lo:null,hi:120,warnHi:145,src:'nhlbi2011'},
   {ageMin:19,lo:null,hi:130,src:'lab'}
  ]},
 {id:'hdl', kind:'num', label:'HDL', unit:'mg/dl', group:'الدهون', testId:'lipid', decimals:0,
  partitions:[
   {ageMin:2,ageMax:19,lo:45,hi:null,src:'nhlbi2011'},
   {ageMin:19,sex:'male',lo:40,hi:null,src:'lab'},
   {ageMin:19,sex:'female',lo:50,hi:null,src:'lab'}
  ]},
 {id:'tg', kind:'num', label:'الدهون الثلاثية TG', unit:'mg/dl', group:'الدهون', testId:'lipid', decimals:0, crit:{lo:null,hi:500},
  partitions:[
   {ageMin:2,ageMax:10,lo:null,hi:75,warnHi:100,src:'nhlbi2011'},
   {ageMin:10,ageMax:19,lo:null,hi:90,warnHi:130,src:'nhlbi2011'},
   {ageMin:19,lo:null,hi:150,src:'lab'},
   {ageMin:15,sex:'female',pregnancy:true,unknown:true,src:'lab',note:'الدهون الثلاثية ترتفع طبيعيًا في الحمل — تحتاج مجال المعمل الخاص بالحمل.'}
  ]},
 {id:'tsh', kind:'num', label:'TSH', unit:'mIU/L', group:'الغدة الدرقية', testId:'thyroid', decimals:2,
  partitions:[
   {ageMin:15,sex:'female',pregnancy:true,trimester:1,lo:0.1,hi:4.0,src:'ata2017'},
   {ageMin:15,sex:'female',pregnancy:true,trimester:2,unknown:true,src:'lab',note:'مجال TSH في الثلث الثاني والثالث تحدده ATA 2017 بمجال المعمل الخاص بالحمل — المجال هنا غير مُقيَّم لحد ما تجيب مجال الثلث من معملك، ومجال غير الحامل لا يُستخدم. ولو المعمل ماعندهوش مجال خاص، المرجع العام المقبول حد أعلى ~4.0 mIU/L ويُكتب كمعلومة فقط.'},
   {ageMin:15,sex:'female',pregnancy:true,trimester:3,unknown:true,src:'lab',note:'مجال TSH في الثلث الثاني والثالث تحدده ATA 2017 بمجال المعمل الخاص بالحمل — المجال هنا غير مُقيَّم لحد ما تجيب مجال الثلث من معملك، ومجال غير الحامل لا يُستخدم. ولو المعمل ماعندهوش مجال خاص، المرجع العام المقبول حد أعلى ~4.0 mIU/L ويُكتب كمعلومة فقط.'},
   {ageMin:19,lo:0.4,hi:4.5,src:'lab'},
   {ageMin:0,ageMax:19,unknown:true,src:'lab',note:'TSH في الأطفال يحتاج مجالًا حسب العمر والجهاز.'}
  ]},
 {id:'ft4', kind:'num', label:'FT4', unit:'ng/dl', group:'الغدة الدرقية', testId:'thyroid', decimals:2,
  partitions:[{..._PED_UNKNOWN},{ageMin:19,lo:0.9,hi:1.7,src:'lab'},
   {ageMin:15,sex:'female',pregnancy:true,unknown:true,src:'lab',note:'FT4 في الحمل يختلف بالطريقة والثلث — يحتاج مجال المعمل الخاص بالحمل.'}]},
 {id:'ft3', kind:'num', label:'FT3', unit:'pg/ml', group:'الغدة الدرقية', testId:'thyroid', decimals:1,
  partitions:[{..._PED_UNKNOWN},{ageMin:19,lo:2.3,hi:4.2,src:'lab'}]},
 {id:'antitpo', kind:'num', label:'Anti-TPO', unit:'IU/ml', group:'الغدة الدرقية', testId:'thyroid-antibodies', decimals:0,
  partitions:[{ageMin:19,lo:0,hi:34,src:'lab'}]},
 {id:'iron', kind:'num', label:'الحديد Serum Iron', unit:'µg/dl', group:'الحديد والفيتامينات', testId:'iron-b12', decimals:0,
  partitions:[{..._PED_UNKNOWN},{ageMin:19,lo:60,hi:170,src:'lab'}]},
 {id:'ferritin', kind:'num', label:'فيريتين Ferritin', unit:'ng/ml', group:'الحديد والفيتامينات', testId:'iron-b12', decimals:0,
  partitions:[{..._PED_UNKNOWN},{ageMin:19,sex:'male',lo:20,hi:250,src:'lab'},{ageMin:19,sex:'female',lo:10,hi:120,src:'lab'}]},
 {id:'tibc', kind:'num', label:'TIBC', unit:'µg/dl', group:'الحديد والفيتامينات', testId:'iron-b12', decimals:0,
  partitions:[{..._PED_UNKNOWN},{ageMin:19,lo:250,hi:400,src:'lab'}]},
 {id:'b12', kind:'num', label:'فيتامين B12', unit:'pg/ml', group:'الحديد والفيتامينات', testId:'iron-b12', decimals:0,
  partitions:[{..._PED_UNKNOWN},{ageMin:19,lo:200,hi:900,src:'lab'}]},
 {id:'folate', kind:'num', label:'الفولات Folate', unit:'ng/ml', group:'الحديد والفيتامينات', testId:'iron-b12', decimals:1,
  partitions:[{..._PED_UNKNOWN},{ageMin:19,lo:5,hi:null,src:'lab'}]},
 {id:'psa', kind:'num', label:'PSA (ذكور)', unit:'ng/ml', group:'أورام', testId:'psa', decimals:1,
  partitions:[{ageMin:0,ageMax:18,unknown:true,src:'lab',note:'PSA لا يُقيَّم قبل 18 سنة.'},{ageMin:19,lo:null,hi:4.0,src:'lab'}]},
 {id:'afp', kind:'num', label:'AFP', unit:'ng/ml', group:'أورام', testId:'afp', decimals:1,
  partitions:[{..._PED_UNKNOWN},{ageMin:19,lo:0,hi:10,src:'lab'}]},
 {id:'troponin', kind:'num', label:'التروبونين (حسب الطريقة)', unit:'ng/L', group:'القلب', testId:'troponin', decimals:0, crit:{lo:null,hi:100},
  partitions:[{..._PED_UNKNOWN},{ageMin:19,lo:0,hi:14,src:'lab'}],
  note:'حد التروبونين يختلف بالطريقة والجهاز — استخدم حد المعمل (99th percentile).'},
 {id:'acr', kind:'num', label:'ACR بالبول', unit:'mg/g', group:'البول', testId:'urine-acr', decimals:0,
  partitions:[{ageMin:0,lo:null,hi:30,src:'kdigo2024'}]},
 {id:'ldh', kind:'num', label:'LDH', unit:'U/L', group:'إنزيمات أخرى', testId:'ck-ldh', decimals:0,
  partitions:[{..._PED_UNKNOWN},{ageMin:19,lo:140,hi:280,src:'lab'}]},
 {id:'csfwbc', kind:'num', label:'كرات الدم البيضاء بالسائل النخاعي', unit:'cells/µL', group:'السائل النخاعي', testId:'csf', decimals:0, crit:{lo:null,hi:500},
  partitions:[{ageMin:19,lo:0,hi:5,src:'lab'}]},
 {id:'csfneut', kind:'num', label:'نسبة العدلات بالسائل النخاعي', unit:'%', group:'السائل النخاعي', testId:'csf', decimals:0,
  partitions:[{ageMin:19,lo:0,hi:6,src:'lab'}]},
 {id:'csfprotein', kind:'num', label:'بروتين السائل النخاعي', unit:'mg/dl', group:'السائل النخاعي', testId:'csf', decimals:0,
  partitions:[{ageMin:19,lo:15,hi:45,src:'lab'}]},
 {id:'csfglucose', kind:'num', label:'جلوكوز السائل النخاعي', unit:'mg/dl', group:'السائل النخاعي', testId:'csf', decimals:0,
  partitions:[{ageMin:19,lo:50,hi:80,src:'lab'}]},
 {id:'fluidalbumin', kind:'num', label:'ألبومين سائل الاستسقاء', unit:'g/dl', group:'سوائل الجسم', testId:'serous-fluids', decimals:1,
  partitions:[{unknown:true,src:'lab',note:'يُفسَّر بمقارنة ألبومين الدم في نفس اليوم (SAAG) وليس بمجال مستقل.'}]},
 {id:'fluidprotein', kind:'num', label:'بروتين السائل', unit:'g/dl', group:'سوائل الجسم', testId:'serous-fluids', decimals:1,
  partitions:[{unknown:true,src:'lab',note:'يُفسَّر بنسبته لبروتين الدم (Light) وليس بمجال مستقل.'}]},
 {id:'fluidldh', kind:'num', label:'LDH السائل', unit:'U/L', group:'سوائل الجسم', testId:'serous-fluids', decimals:0,
  partitions:[{unknown:true,src:'lab',note:'يُفسَّر بنسبته لـLDH الدم وثلثي حد الدم الأعلى (Light) وليس بمجال مستقل.'}]},
 {id:'semenvol', kind:'num', label:'حجم السائل المنوي', unit:'mL', group:'الخصوبة', testId:'semen', decimals:1,
  partitions:[{ageMin:19,lo:1.4,hi:null,src:'whoSemen2021'}]},
 {id:'semenconc', kind:'num', label:'التركيز', unit:'×10⁶/mL', group:'الخصوبة', testId:'semen', decimals:0,
  partitions:[{ageMin:19,lo:16,hi:null,src:'whoSemen2021'}]},
 {id:'sementotal', kind:'num', label:'العدد الكلي', unit:'×10⁶', group:'الخصوبة', testId:'semen', decimals:0,
  partitions:[{ageMin:19,lo:39,hi:null,src:'whoSemen2021'}]},
 {id:'semenprog', kind:'num', label:'الحركة التقدمية', unit:'%', group:'الخصوبة', testId:'semen', decimals:0,
  partitions:[{ageMin:19,lo:30,hi:null,src:'whoSemen2021'}]},
 {id:'semenmotil', kind:'num', label:'الحركة الكلية', unit:'%', group:'الخصوبة', testId:'semen', decimals:0,
  partitions:[{ageMin:19,lo:42,hi:null,src:'whoSemen2021'}]},
 {id:'semenforms', kind:'num', label:'الأشكال الطبيعية', unit:'%', group:'الخصوبة', testId:'semen', decimals:0,
  partitions:[{ageMin:19,lo:4,hi:null,src:'whoSemen2021'}]},
 {id:'hbsag', kind:'qual', label:'HBsAg', unit:'—', group:'فيروسات الكبد', testId:'hepb', options:[{v:'neg',ar:'سلبي'},{v:'pos',ar:'إيجابي'}]},
 {id:'antihbc', kind:'qual', label:'Anti-HBc (total)', unit:'—', group:'فيروسات الكبد', testId:'hepb', options:[{v:'neg',ar:'سلبي'},{v:'pos',ar:'إيجابي'}]},
 {id:'antihbs', kind:'qual', label:'Anti-HBs', unit:'—', group:'فيروسات الكبد', testId:'hepb', options:[{v:'neg',ar:'سلبي'},{v:'pos',ar:'إيجابي'}]}
];

const ANALYTE_BY_ID = Object.fromEntries(ANALYTES.map(a=>[a.id,a]));

/* التحقق: كل partition له مصدر إلزامي */
for(const a of ANALYTES){
  if(a.kind==='num'){
    for(const p of (a.partitions||[])){
      if(!p.src) console.error('Analyzer partition without src:', a.id, p);
    }
  }
}

function anResolve(analyteId, st){
  const a = ANALYTE_BY_ID[analyteId];
  if(!a || a.kind!=='num') return null;
  let best = null;
  for(const p of a.partitions){
    if(p.sex && p.sex !== st.sex) continue;
    if(p.pregnancy !== undefined && !!p.pregnancy !== !!st.pregnant) continue;
    if(p.trimester && p.trimester !== st.trimester) continue;
    if(st.ageYears === null || st.ageYears === undefined){
      if(p.ageMin !== undefined || p.ageMax !== undefined) continue;
    }else{
      if(p.ageMin !== undefined && st.ageYears <  p.ageMin) continue;
      if(p.ageMax !== undefined && st.ageYears >= p.ageMax) continue;
    }
    const score = (p.ageMin!==undefined||p.ageMax!==undefined?8:0)
                + (p.sex?4:0) + (p.pregnancy!==undefined?2:0) + (p.trimester?1:0);
    if(!best || score > best.score) best = {...p, score};
  }
  if(!best) return null;
  return best;
}

function anStatus(analyte, value, range){
  if(!range || range.unknown) return 'unrated';
  const critLo = (range.critLo!==undefined?range.critLo:(analyte.crit?analyte.crit.lo:null));
  const critHi = (range.critHi!==undefined?range.critHi:(analyte.crit?analyte.crit.hi:null));
  if(critLo != null && value <= critLo) return 'crit';
  if(critHi != null && value >= critHi) return 'crit';
  if(range.lo != null && value <  range.lo) return 'low';
  if(range.hi != null && value >  range.hi) return 'high';
  return 'normal';
}
function anIsBorderline(analyte, value, range){
  if(!range || range.unknown || range.warnHi==null) return false;
  return value > range.hi && value <= range.warnHi;
}
function anRangeText(range){
  if(!range) return 'غير محدد';
  if(range.unknown) return '— يحتاج تأكيد المجال';
  const lo = range.lo!=null?range.lo:'—';
  const hi = range.hi!=null?range.hi:'—';
  return `${lo} – ${hi}`;
}
function anSourceShort(range){
  if(!range) return '—';
  if(range.srcHi==='lab') return RANGE_SOURCES.lab.short;
  const s = RANGE_SOURCES[range.src];
  return s ? s.short : (range.src||'—');
}
