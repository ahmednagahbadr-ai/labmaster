/* LabMaster moderation — seed word list (UMD).
   The live list lives in Firestore config/moderation.words and is editable from the admin screen.
   This file is the seed/fallback used until that document exists. */
(function (root, factory) {
  var mod = factory();
  if (typeof module === 'object' && module.exports) module.exports = mod;
  else root.LM_WORDS = mod;
})(typeof self !== 'undefined' ? self : this, function () {
  return {
    version: 1,
    ar: [
      "كسمك", "كسم", "كس", "كسك", "كسها", "كس امك", "كسمكم",
      "شرموط", "شرموطة", "شراميط", "شرموطك",
      "عرص", "عرصة", "عراص", "معرص", "معرصة",
      "خول", "خولات", "خولجية",
      "نيك", "نياك", "منيك", "منيكة", "متناك", "متناكة", "منيوك",
      "زب", "زبي", "زبر", "زبك", "كير", "كيرك", "أير", "أيرك",
      "طيز", "طيزك", "طياز", "طيزها",
      "لبوة", "لبوى", "لبوات",
      "قحبة", "قحاب", "قحبتك",
      "عاهر", "عاهرة", "عاهرات", "زانية", "زاني", "بغاء", "دعارة",
      "قواد", "قوادة", "ديوث", "ديوثة", "مأبون", "لوطي", "لواط",
      "خرا", "خرية", "زق", "زقة",
      "ابن الحرام", "ابن الكلب", "ابن الشرموطة", "يا ابن الحرام",
      "يلعن أبوك", "يلعن دينك", "على عرضك"
    ],
    latin: [
      "fuck", "fucking", "fucker", "motherfucker", "shit", "bullshit",
      "bitch", "bastard", "asshole", "dick", "cock", "pussy", "whore", "slut",
      "nigger", "nigga", "retard",
      "ksmk", "kosmk", "kosomk", "kosomak", "kosom", "kossom",
      "sharmoot", "sharmouta", "sharmota",
      "3ars", "aars", "ars", "khawal", "khowal", "khawwal",
      "labwa", "labwah", "metnayek", "matnak", "metnak", "nayek", "neek",
      "teez", "teezak", "tezy", "zeby", "zobry", "zobr",
      "manyouk", "manyouka", "dayouth", "deyouth",
      "qahba", "kahba", "gahba", "3ahra", "aahra"
    ],
    allow: [
      "سائل منوي", "السائل المنوي", "منوي", "منوية", "حيوانات منوية",
      "قذف", "قذف مبكر", "احتلام",
      "مهبل", "مهبلية", "المهبل", "إفرازات مهبلية",
      "شرج", "شرجي", "الشرج", "مستقيم",
      "حلمة", "حلمات", "قضيب", "ذكر", "أنثى", "خصية", "خصيتين",
      "جماع", "إيلاج", "عذرية", "غشاء البكارة", "بكارية", "ختان",
      "حيض", "طمث", "محيض", "دورة شهرية", "نزيف مهبلي",
      "إجهاض", "عقم", "ضعف جنسي", "اعتداء جنسي", "تحرش",
      "كلب", "عضة كلب", "دودة الكلب", "كلاب"
    ]
  };
});
