// Plain (Imla'ei-style) text derived from the Uthmani script.
//
// The Uthmani source has no Imla'ei companion, so for most surahs this text is
// produced by rules: drop tashkeel and Quranic marks, turn the dagger alef into a
// written alef, rebuild hamza seats, and fix the common words whose standard
// spelling differs (الرحمن، هذا، ذلك، إله، أولئك، الصلاة…). It reads well but can
// differ from a printed Imla'ei edition in some words, which the UI says.
// The surahs in `checked` were written out by hand and are used as-is.

const checked: Record<number, string[]> = {
  1: ["بسم الله الرحمن الرحيم", "الحمد لله رب العالمين", "الرحمن الرحيم", "مالك يوم الدين", "إياك نعبد وإياك نستعين", "اهدنا الصراط المستقيم", "صراط الذين أنعمت عليهم غير المغضوب عليهم ولا الضالين"],
  103: ["والعصر", "إن الإنسان لفي خسر", "إلا الذين آمنوا وعملوا الصالحات وتواصوا بالحق وتواصوا بالصبر"],
  108: ["إنا أعطيناك الكوثر", "فصل لربك وانحر", "إن شانئك هو الأبتر"],
  112: ["قل هو الله أحد", "الله الصمد", "لم يلد ولم يولد", "ولم يكن له كفوا أحد"],
  113: ["قل أعوذ برب الفلق", "من شر ما خلق", "ومن شر غاسق إذا وقب", "ومن شر النفاثات في العقد", "ومن شر حاسد إذا حسد"],
  114: ["قل أعوذ برب الناس", "ملك الناس", "إله الناس", "من شر الوسواس الخناس", "الذي يوسوس في صدور الناس", "من الجنة والناس"],
};

export const isCheckedImlaei = (surah: number) => surah in checked;

// Whole-word or in-word fixes applied after the marks are gone.
const fixes: [RegExp, string][] = [
  [/الرحمان/g, "الرحمن"],
  [/(^|[\sوفبل])رحمان/g, "$1رحمن"],
  [/هاذ/g, "هذ"],
  [/هاؤلاء/g, "هؤلاء"],
  [/ذالك/g, "ذلك"],
  [/لاكن/g, "لكن"],
  [/[أا]ولائك/g, "أولئك"],
  [/[أا]ولاء/g, "أولاء"],
  [/إلاه/g, "إله"],
  [/(^|\s)(ي|ه)ا(?=[أإآ])/g, "$1$2ا "],
  [/رباا/g, "ربا"],
  [/(^|\s)([وفبل]?)اليل/g, "$1$2الليل"],
  [/(^|\s)([وف]?)الائي/g, "$1$2اللائي"],
  [/أا/g, "آ"],
  [/يا\s+أيها/g, "يا أيها"],
  [/الأقصا(?=\s|$)/g, "الأقصى"],
  [/أولوا(?=\s|$)/g, "أولو"],
  [/ءا/g, "آ"],
  [/اا/g, "ا"],
];

export const toImlaei = (uthmani: string) => {
  // The source draws some kashidas with a zero-width joiner (يَسۡ‍َٔلُونَ), so treat it as one.
  let s = uthmani.replace(/‌/g, "").replace(/‍/g, "ـ");
  // vocative يَٰ is a separate word in plain spelling: يَٰقَوۡمِ → يا قوم
  s = s.replace(/(^|\s)([وف]?)يَٰٓ?/g, "$1$2يا ");
  // alef-hamza with a madda: ٱلۡأٓخِرَة → الآخرة
  s = s.replace(/أ([ً-ْ]*)ٓ/g, "آ$1");
  // hamza drawn on a kashida (يسـَٔلون، يـُٔوده، شيـًٔا): seat it by its vowel
  s = s
    .replace(/ـَ?َٔ?/g, (m) => (m.includes("َ") ? "أ" : "ئ"))
    .replace(/ـ(ُ)ٔ|ـٔ(ُ)/g, "ؤ")
    .replace(/ـ([ً-ْ]*)ٔ/g, "ئ$1")
    .replace(/ـ/g, "");
  s = s.replace(/ٱ/g, "ا");
  // small high yeh is a real letter (إبراهيم، النبيين); small waw/yeh after a pronoun are not written
  s = s.replace(/ۧ/g, "ي").replace(/[ۥۦ]/g, "");
  // و + dagger alef: الصلوٰة → الصلاة
  s = s.replace(/وٰ/g, "ا");
  // ى + dagger alef mid-word becomes ا (ءاتىٰه → آتاه); at word end the ى stays (على، موسى)
  s = s.replace(/ىٰ(?=[ء-ي])/g, "ا").replace(/ىٰ/g, "ى");
  s = s.replace(/ٰ/g, "ا");
  // hamza written above or below a seat
  s = s.replace(/ا([ً-ْ]*)ٔ/g, "أ$1").replace(/ا([ً-ْ]*)ٕ/g, "إ$1");
  s = s.replace(/و([ً-ْ]*)ٔ/g, "ؤ$1").replace(/[يى]([ً-ْ]*)ٔ/g, "ئ$1");
  s = s.replace(/ٔ/g, "ئ").replace(/ٕ/g, "");
  // remaining tashkeel and Quranic annotation marks
  s = s.replace(/[ؐ-ًؚ-ٟۖ-ۭ࣓-ࣿ]/g, "");
  for (const [pattern, value] of fixes) s = s.replace(pattern, value);
  return s.replace(/\s+/g, " ").trim();
};

export const imlaeiAyahs = (surah: number, uthmani: string[]) => checked[surah] || uthmani.map(toImlaei);
