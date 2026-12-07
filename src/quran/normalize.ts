// Search key for Arabic text, applied to both the query and the ayahs so Uthmani and
// plain spelling meet in the middle:
// - drop tashkeel, Quranic marks and zero-width joiners
// - و + dagger alef is an alef sound (الصلوٰة / الصلاة), so drop both
// - drop every alef form and hamza seat (Uthmani often omits or moves them)
// - fold ى/ي and ة/ه, and ignore spaces (يَٰٓأَيُّهَا is one word, "يا أيها" is two)
export const searchKey = (value: string) =>
  value
    .replace(/وٰ/g, "")
    .replace(/‌|‍/g, "")
    .replace(/[ؐ-ًؚ-ٰٟۖ-ۭ࣓-ࣿ]/g, "")
    .replace(/[ٱأإآاءئؤ]/g, "")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[ـ\s]/g, "");
