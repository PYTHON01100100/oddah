// Search key for Arabic text: drops tashkeel and Quranic marks, then folds letter
// variants so Uthmani and plain spelling match (العٰلمين / العالمين, ٱلرحمٰن / الرحمن).
// Alef forms are removed entirely because Uthmani often omits a written alef.
export const searchKey = (value: string) =>
  value
    .replace(/[ؐ-ًؚ-ٰٟۖ-ۭ࣓-ࣿ]/g, "")
    .replace(/[ٱأإآا]/g, "")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/ء/g, "")
    .replace(/ـ/g, "")
    .replace(/\s+/g, " ")
    .trim();
