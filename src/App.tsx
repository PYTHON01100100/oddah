import { type ChangeEvent, useEffect, useMemo, useRef, useState } from "react";
import { PDFDocument } from "pdf-lib";
import JSZip from "jszip";
import QRCode from "qrcode";
import emojiSource from "emoji-datasource/emoji.json";
import { type AdhkarTime, adhkarFor } from "./adhkar";
import { searchKey } from "./quran/normalize";
import { ayahCounts, surahNames } from "./quran/surahs";
import { imlaeiAyahs } from "./quran/imlaei";
import "./App.css";

type Lang = "en" | "ar";
type Tool = {
  id: string;
  category: string;
  icon: string;
  name: string;
  ar: string;
  description: string;
  kind: string;
};
type EmojiSourceItem = {
  name: string;
  unified: string;
  short_name: string;
  short_names: string[];
  category: string;
  skin_variations?: Record<string, { unified: string }>;
};
type EmojiItem = {
  value: string;
  name: string;
  aliases: string;
  category: string;
};

const fromUnified = (unified: string) =>
  String.fromCodePoint(...unified.split("-").map((point) => parseInt(point, 16)));
const emojiItems: EmojiItem[] = (emojiSource as EmojiSourceItem[]).flatMap((item) => [
  {
    value: fromUnified(item.unified),
    name: item.name,
    aliases: [item.short_name, ...item.short_names].join(" "),
    category: item.category,
  },
  ...Object.values(item.skin_variations || {}).map((variation) => ({
    value: fromUnified(variation.unified),
    name: `${item.name} skin tone`,
    aliases: `${item.short_name} skin tone`,
    category: item.category,
  })),
]);
const emojiCategories = [...new Set(emojiItems.map((item) => item.category))];
const currencySymbols = [
  ["⃁", "Saudi riyal", "الريال السعودي الجديد", "SAR"],
  ["﷼", "Riyal sign", "رمز الريال", "SAR riyal"],
  ["$", "US dollar", "الدولار الأمريكي", "USD dollar"],
  ["€", "Euro", "اليورو", "EUR"],
  ["£", "Pound sterling", "الجنيه الإسترليني", "GBP"],
  ["¥", "Yen / yuan", "الين واليوان", "JPY CNY"],
  ["₹", "Indian rupee", "الروبية الهندية", "INR"],
  ["₩", "South Korean won", "الوون الكوري", "KRW"],
  ["₺", "Turkish lira", "الليرة التركية", "TRY"],
  ["₽", "Russian ruble", "الروبل الروسي", "RUB"],
  ["₣", "Franc", "الفرنك", "CHF"],
  ["₫", "Vietnamese dong", "الدونغ الفيتنامي", "VND"],
  ["₦", "Nigerian naira", "النايرا النيجيرية", "NGN"],
  ["₱", "Philippine peso", "البيزو الفلبيني", "PHP"],
  ["฿", "Thai baht", "البات التايلندي", "THB"],
  ["₿", "Bitcoin", "بتكوين", "BTC"],
] as const;
const categories = [
  ["arabic", "Arabic", "العربية", "ع"],
  ["islamic", "Islamic", "إسلامية", "☾"],
  ["saudi", "Saudi", "السعودية", "⌖"],
  ["images", "Images", "الصور", "🖼️"],
  ["pdf", "PDF", "ملفات PDF", "📄"],
  ["data", "Data", "البيانات", "▦"],
  ["developer", "Developer", "المطور", "⌘"],
  ["text", "Text", "النصوص", "✎"],
  ["design", "Design", "التصميم", "✦"],
  ["files", "Files", "الملفات", "◫"],
  ["utilities", "Utilities", "الأدوات", "⌁"],
  ["business", "Business", "الأعمال", "▣"],
  ["social", "Social", "التواصل", "◉"],
  ["security", "Security", "الأمان", "◈"],
  ["media", "Media", "الوسائط", "▶"],
] as const;
const regionalTools: Tool[] = [
  ["zakat", "islamic", "◌", "Zakat Calculator", "حاسبة الزكاة", "Estimate zakat for cash, gold, silver and trade assets.", "regional"],
  ["prayer-times", "islamic", "◷", "Prayer Times", "مواقيت الصلاة", "Calculate approximate prayer times for Saudi cities offline.", "regional"],
  ["ramadan", "islamic", "☾", "Ramadan Planner", "إمساكية رمضان", "Create a printable 30-day prayer timetable locally.", "regional"],
  ["qibla", "islamic", "⌁", "Qibla Direction", "اتجاه القبلة", "Find the Kaaba bearing from a city or coordinates.", "regional"],
  ["hijri-calendar", "islamic", "▦", "Hijri Calendar", "التقويم الهجري", "View the Umm al-Qura date supported by your browser.", "regional"],
  ["white-days", "islamic", "◐", "White Days", "مواعيد الأيام البيض", "Find the upcoming 13th, 14th and 15th Hijri days.", "regional"],
  ["khatmah", "islamic", "۝", "Khatmah Planner", "مخطط ختم القرآن", "Plan a Quran completion by days and prayers.", "regional"],
  ["tasbih", "islamic", "○", "Tasbih Counter", "عداد التسبيح", "A private counter saved only in this browser.", "regional"],
  ["qada", "islamic", "✓", "Qada Tracker", "متتبع قضاء الصلوات والصيام", "Track remaining prayers and fasting days locally.", "regional"],
  ["zakat-fitr", "islamic", "◉", "Zakat al-Fitr", "حاسبة زكاة الفطر", "Calculate the food amount for your household.", "regional"],
  ["kaffarah", "islamic", "◇", "Kaffarah & Fidya", "حاسبة الكفارة والفدية", "Estimate food quantities from your selected inputs.", "regional"],
  ["hijri-converter", "saudi", "⇄", "Hijri & Gregorian", "تحويل التاريخ الهجري والميلادي", "Convert using your browser’s Umm al-Qura calendar.", "regional"],
  ["zatca", "saudi", "▣", "ZATCA Invoice QR", "رمز QR للفاتورة الإلكترونية", "Create a local invoice QR payload and image.", "regional"],
  ["iban", "saudi", "✓", "Saudi IBAN Validator", "التحقق من رقم الآيبان", "Validate an IBAN checksum without sending it anywhere.", "regional"],
  ["eos", "saudi", "⚖", "End-of-Service Estimate", "حاسبة مكافأة نهاية الخدمة", "Estimate an award from salary, tenure and termination type.", "regional"],
  ["notice", "saudi", "◷", "Notice Period", "حاسبة مدة الإشعار", "Calculate a notice end date and salary equivalent.", "regional"],
  ["overtime", "saudi", "＋", "Overtime Pay", "حاسبة أجر العمل الإضافي", "Estimate overtime using an adjustable monthly-hours basis.", "regional"],
  ["leave", "saudi", "▤", "Annual Leave Balance", "حاسبة رصيد الإجازة السنوية", "Estimate accrued leave and its daily-value equivalent.", "regional"],
  ["gosi", "saudi", "٪", "GOSI Contributions", "حاسبة اشتراكات التأمينات", "Calculate shares using rates you can review and edit.", "regional"],
  ["vat", "saudi", "15", "VAT Calculator", "حاسبة ضريبة القيمة المضافة", "Add or extract Saudi VAT from an amount.", "regional"],
  ["national-address", "saudi", "⌂", "National Address Check", "التحقق من العنوان الوطني", "Check the basic Saudi short-address format locally.", "regional"],
  ["riyal-symbol", "saudi", "﷼", "Saudi Riyal Symbol", "رمز الريال السعودي الجديد", "Copy the Saudi riyal Unicode symbol and code point.", "regional"],
].map(([id, category, icon, name, ar, description, kind]) => ({ id, category, icon, name, ar, description, kind }));
const tools: Tool[] = [
  {
    id: "image",
    category: "images",
    icon: "🖼️",
    name: "Image Studio",
    ar: "استوديو الصور",
    description: "Resize, convert and download images locally.",
    kind: "image",
  },
  {
    id: "pdf-merge",
    category: "pdf",
    icon: "📚",
    name: "Merge PDF",
    ar: "دمج PDF",
    description: "Join PDF files directly in your browser.",
    kind: "pdf",
  },
  {
    id: "pdf-info",
    category: "pdf",
    icon: "🔎",
    name: "PDF Inspector",
    ar: "فاحص PDF",
    description: "Check page count and document metadata.",
    kind: "file",
  },
  {
    id: "json",
    category: "data",
    icon: "{ }",
    name: "JSON Studio",
    ar: "استوديو JSON",
    description: "Format, validate and minify JSON.",
    kind: "json",
  },
  {
    id: "csv",
    category: "data",
    icon: "▦",
    name: "CSV Cleaner",
    ar: "منظف CSV",
    description: "Clean duplicate rows and export CSV.",
    kind: "csv",
  },
  {
    id: "base64",
    category: "developer",
    icon: "⌘",
    name: "Base64 Encoder",
    ar: "ترميز Base64",
    description: "Encode or decode text without a server.",
    kind: "base64",
  },
  {
    id: "hash",
    category: "developer",
    icon: "#",
    name: "Hash Generator",
    ar: "مولد البصمة",
    description: "Create SHA-256 hashes using Web Crypto.",
    kind: "hash",
  },
  {
    id: "regex",
    category: "developer",
    icon: ".*",
    name: "Regex Tester",
    ar: "اختبار Regex",
    description: "Find URLs and email addresses in text.",
    kind: "regex",
  },
  {
    id: "uuid",
    category: "developer",
    icon: "◈",
    name: "UUID Generator",
    ar: "مولد UUID",
    description: "Generate secure UUID v4 identifiers.",
    kind: "uuid",
  },
  {
    id: "subnet",
    category: "developer",
    icon: "◫",
    name: "IP Subnet Calculator",
    ar: "حاسبة الشبكات الفرعية IP",
    description: "Calculate IPv4 and IPv6 network ranges, masks and usable host details locally.",
    kind: "subnet",
  },
  {
    id: "text",
    category: "text",
    icon: "✎",
    name: "Text Cleaner",
    ar: "منظف النص",
    description: "Trim, sort, deduplicate and count text.",
    kind: "text",
  },
  {
    id: "markdown",
    category: "text",
    icon: "M↓",
    name: "Markdown Preview",
    ar: "معاينة Markdown",
    description: "Write Markdown with a local live preview.",
    kind: "markdown",
  },
  {
    id: "emoji",
    category: "design",
    icon: "😀",
    name: "Emoji & Currency Picker",
    ar: "منتقي الإيموجي والعملات",
    description: "Search, collect and copy official Unicode emoji and currency symbols locally.",
    kind: "emoji",
  },
  {
    id: "arabic-normalizer",
    category: "arabic",
    icon: "ع",
    name: "Arabic Text Normalizer",
    ar: "منظّم النص العربي",
    description: "Remove diacritics and standardize Arabic letters locally.",
    kind: "arabic-normalizer",
  },
  {
    id: "arabic-numerals",
    category: "arabic",
    icon: "١٢٣",
    name: "Arabic Numerals",
    ar: "تحويل الأرقام العربية",
    description: "Convert Western digits to Arabic-Indic numerals.",
    kind: "arabic-numerals",
  },
  {
    id: "keyboard-fixer",
    category: "arabic",
    icon: "⌨",
    name: "Keyboard Layout Fixer",
    ar: "مصحّح لغة لوحة المفاتيح",
    description: "Recover Arabic text typed with an English keyboard layout.",
    kind: "keyboard-fixer",
  },
  {
    id: "color",
    category: "design",
    icon: "◐",
    name: "Color Contrast",
    ar: "تباين الألوان",
    description: "Check WCAG contrast and create CSS.",
    kind: "color",
  },
  {
    id: "gradient",
    category: "design",
    icon: "◒",
    name: "Gradient Maker",
    ar: "صانع التدرجات",
    description: "Create and copy CSS gradients.",
    kind: "gradient",
  },
  {
    id: "file",
    category: "files",
    icon: "◫",
    name: "File Inspector",
    ar: "فاحص الملفات",
    description: "Inspect size, type, dates and signatures.",
    kind: "file",
  },
  {
    id: "zip",
    category: "files",
    icon: "🗜",
    name: "ZIP Creator",
    ar: "صانع ZIP",
    description: "Bundle files into a browser-created ZIP.",
    kind: "zip",
  },
  {
    id: "calculator",
    category: "utilities",
    icon: "⌁",
    name: "Calculator",
    ar: "الحاسبة",
    description: "A clean, offline calculator.",
    kind: "calculator",
  },
  {
    id: "unit",
    category: "utilities",
    icon: "↔",
    name: "Unit Converter",
    ar: "محول الوحدات",
    description: "Convert common length units.",
    kind: "unit",
  },
  {
    id: "qr",
    category: "utilities",
    icon: "▦",
    name: "QR Generator",
    ar: "مولد QR",
    description: "Generate a downloadable QR image.",
    kind: "qr",
  },
  {
    id: "invoice",
    category: "business",
    icon: "▣",
    name: "Invoice Maker",
    ar: "صانع الفواتير",
    description: "Create a printable invoice locally.",
    kind: "invoice",
  },
  {
    id: "social",
    category: "social",
    icon: "◉",
    name: "Caption Counter",
    ar: "عداد المنشورات",
    description: "Format captions and track character limits.",
    kind: "social",
  },
  {
    id: "password",
    category: "security",
    icon: "◈",
    name: "Password Generator",
    ar: "مولد كلمات المرور",
    description: "Generate secure passwords on-device.",
    kind: "password",
  },
  {
    id: "audio",
    category: "media",
    icon: "▶",
    name: "Media Inspector",
    ar: "فاحص الوسائط",
    description: "Read local audio and video properties.",
    kind: "media",
  },
  {
    id: "saudi-gpa",
    category: "saudi",
    icon: "▤",
    name: "Saudi GPA Calculator",
    ar: "حاسبة المعدل الجامعي",
    description: "Calculate semester and cumulative GPA on 4.0 or 5.0 university scales.",
    kind: "gpa",
  },
  {
    id: "weighted-score",
    category: "saudi",
    icon: "٪",
    name: "Admission Weighted Score",
    ar: "حاسبة النسبة الموزونة",
    description: "Combine high-school GPA, Qudurat, Tahsili and STEP scores into a university admission weighted score.",
    kind: "weighted",
  },
  {
    id: "adhkar",
    category: "islamic",
    icon: "☀",
    name: "Morning & Evening Adhkar",
    ar: "أذكار الصباح والمساء",
    description: "Read the morning and evening adhkar from Hisn al-Muslim with a tap counter for each one.",
    kind: "adhkar",
  },
  {
    id: "quran-reader",
    category: "islamic",
    icon: "۝",
    name: "Quran Reader & Hifz",
    ar: "قارئ القرآن والحفظ",
    description: "Read the Quran in Uthmani or plain script, search and copy cited ayahs, keep a khatmah marker and practise hifz offline.",
    kind: "quran",
  },
  ...regionalTools,
];
const arabicDescriptions: Record<string, string> = {
  image: "غيّر حجم الصور وحوّل صيغها ونزّلها محليًا.",
  "pdf-merge": "ادمج ملفات PDF مباشرة داخل المتصفح في ملف واحد.",
  "pdf-info": "اعرض عدد الصفحات وبيانات المستند الوصفية.",
  json: "نسّق JSON وتحقق من صحته واضغطه.",
  csv: "نظّف صفوف CSV المكررة وصدّر النتيجة.",
  base64: "رمّز النص أو فك ترميزه دون استخدام خادم.",
  hash: "أنشئ بصمة SHA-256 باستخدام Web Crypto.",
  regex: "اعثر على الروابط وعناوين البريد الإلكتروني داخل النص.",
  uuid: "أنشئ معرّفات UUID v4 آمنة.",
  subnet: "احسب نطاقات IPv4 وIPv6 والأقنعة وتفاصيل العناوين القابلة للاستخدام محليًا.",
  text: "قصّ النص ورتّبه وأزل التكرار واحسبه.",
  markdown: "اكتب Markdown مع معاينة محلية مباشرة.",
  emoji: "ابحث واجمع وانسخ الإيموجي الرسمية ورموز العملات محليًا.",
  "arabic-normalizer": "أزل التشكيل ووحّد الحروف العربية محليًا.",
  "arabic-numerals": "حوّل الأرقام الغربية إلى أرقام عربية هندية.",
  "keyboard-fixer": "استرجع النص العربي المكتوب بلوحة مفاتيح إنجليزية.",
  color: "افحص تباين WCAG وأنشئ كود CSS.",
  gradient: "أنشئ تدرجات CSS وانسخ كودها.",
  file: "افحص حجم الملف ونوعه وتاريخه وتوقيعه.",
  zip: "اجمع الملفات في أرشيف ZIP يُنشأ داخل المتصفح.",
  calculator: "حاسبة نظيفة تعمل دون اتصال.",
  unit: "حوّل وحدات الطول الشائعة.",
  qr: "أنشئ صورة QR قابلة للتنزيل.",
  invoice: "أنشئ فاتورة قابلة للطباعة محليًا.",
  social: "نسّق المنشورات وتابع حدود الأحرف.",
  password: "ولّد كلمات مرور آمنة على جهازك.",
  audio: "اعرض خصائص ملفات الصوت والفيديو المحلية.",
  zakat: "احسب تقدير زكاة النقود والذهب والفضة وعروض التجارة.",
  "prayer-times": "احسب مواقيت الصلاة التقريبية لمدن سعودية دون اتصال.",
  ramadan: "أنشئ إمساكية محلية قابلة للطباعة لمدة 30 يومًا.",
  qibla: "اعرف اتجاه الكعبة من مدينة أو إحداثيات.",
  "hijri-calendar": "اعرض تاريخ أم القرى المتاح في متصفحك.",
  "white-days": "اعثر على مواعيد الأيام الهجرية 13 و14 و15 القادمة.",
  khatmah: "خطّط لختم القرآن بحسب الأيام والصلوات.",
  tasbih: "عداد تسبيح خاص يُحفظ في هذا المتصفح فقط.",
  qada: "تابع الصلوات وأيام الصيام المتبقية محليًا.",
  "zakat-fitr": "احسب كمية الطعام المطلوبة لزكاة الفطر لأهل بيتك.",
  kaffarah: "قدّر كميات الطعام للكفارة والفدية وفق مدخلاتك.",
  "hijri-converter": "حوّل التواريخ باستخدام تقويم أم القرى في متصفحك.",
  zatca: "أنشئ حمولة ورمز QR محليًا للفاتورة الإلكترونية.",
  iban: "تحقق من صيغة ورقم التحقق لآيبان سعودي دون إرساله.",
  eos: "قدّر مكافأة نهاية الخدمة من الراتب والمدة ونوع الانتهاء.",
  notice: "احسب تاريخ انتهاء مدة الإشعار وتعويضها التقديري.",
  overtime: "قدّر أجر العمل الإضافي باستخدام أساس ساعات قابل للتعديل.",
  leave: "قدّر رصيد الإجازة المستحق وقيمته اليومية.",
  gosi: "احسب حصة التأمينات بنسب يمكنك مراجعتها وتعديلها.",
  vat: "أضف ضريبة القيمة المضافة السعودية أو استخرجها من المبلغ.",
  "national-address": "تحقق محليًا من صيغة العنوان الوطني السعودي الأساسية.",
  "riyal-symbol": "انسخ رمز الريال السعودي ونقطة يونيكود الخاصة به.",
  "saudi-gpa": "احسب المعدل الفصلي والتراكمي على سُلّم جامعي من 4 أو 5 نقاط.",
  adhkar: "اقرأ أذكار الصباح والمساء من حصن المسلم مع عدّاد لكل ذكر.",
  "quran-reader": "اقرأ القرآن بالرسم العثماني أو الإملائي، وابحث وانسخ الآيات موثّقة، واحفظ موضع ختمتك وتدرّب على الحفظ دون اتصال.",
  "weighted-score": "اجمع نسبة الثانوية ودرجات القدرات والتحصيلي وستيب في النسبة الموزونة للقبول الجامعي.",
};
const toolDescription = (tool: Tool, lang: Lang) =>
  lang === "ar" ? (arabicDescriptions[tool.id] || tool.description) : tool.description;
const copy = async (value: string) => navigator.clipboard.writeText(value);
const download = (value: unknown, file: string, type = "text/plain") => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([value as BlobPart], { type }));
  a.download = file;
  a.click();
  URL.revokeObjectURL(a.href);
};
const safeEval = (v: string) => {
  try {
    return Function(
      `"use strict";return (${v.replace(/[^0-9+*/().,%\- ]/g, "")})`,
    )();
  } catch {
    return "—";
  }
};
const ipv4ToNumber = (value: string) => {
  const parts = value.trim().split(".");
  if (parts.length !== 4 || parts.some((part) => !/^\d+$/.test(part))) return null;
  const octets = parts.map(Number);
  if (octets.some((octet) => octet < 0 || octet > 255)) return null;
  return octets.reduce((result, octet) => result * 256 + octet, 0);
};
const numberToIpv4 = (value: number) =>
  [24, 16, 8, 0].map((shift) => Math.floor(value / 2 ** shift) % 256).join(".");
const ipv4Mask = (prefix: number) =>
  prefix === 0 ? 0 : 2 ** 32 - 2 ** (32 - prefix);
const subnetClass = (first: number) =>
  first < 128 ? "A" : first < 192 ? "B" : first < 224 ? "C" : first < 240 ? "D" : "E";
const calculateIpv4Subnet = (address: string, prefix: number) => {
  const value = ipv4ToNumber(address);
  if (value === null || prefix < 0 || prefix > 32 || !Number.isInteger(prefix))
    return { ok: false as const, message: "Enter a valid IPv4 address and CIDR prefix." };
  const total = 2 ** (32 - prefix);
  const network = Math.floor(value / total) * total;
  const broadcast = network + total - 1;
  const usable = prefix <= 30 ? Math.max(0, total - 2) : prefix === 31 ? 2 : 1;
  return {
    ok: true as const,
    address: value,
    network,
    broadcast,
    mask: ipv4Mask(prefix),
    wildcard: 2 ** 32 - 1 - ipv4Mask(prefix),
    total,
    usable,
    firstHost: prefix === 32 ? network : prefix === 31 ? network : network + 1,
    lastHost: prefix === 32 ? network : prefix === 31 ? broadcast : broadcast - 1,
    className: subnetClass(Math.floor(value / 2 ** 24)),
  };
};
const parseIpv6 = (value: string) => {
  const input = value.trim().toLowerCase();
  if (!input || input.split("::").length > 2 || input.includes(".")) return null;
  const [left = "", right = ""] = input.split("::");
  const start = left ? left.split(":") : [];
  const end = right ? right.split(":") : [];
  if ([...start, ...end].some((part) => !/^[0-9a-f]{1,4}$/.test(part))) return null;
  if ((input.includes("::") && start.length + end.length >= 8) || (!input.includes("::") && start.length !== 8)) return null;
  const groups = input.includes("::")
    ? [...start, ...Array(8 - start.length - end.length).fill("0"), ...end]
    : start;
  return BigInt(`0x${groups.map((part) => part.padStart(4, "0")).join("")}`);
};
const formatIpv6 = (value: bigint) => {
  const groups = Array.from({ length: 8 }, (_, index) =>
    ((value >> BigInt((7 - index) * 16)) & 0xffffn).toString(16),
  );
  let bestStart = -1, bestLength = 0, runStart = -1;
  for (let index = 0; index <= groups.length; index += 1) {
    if (index < groups.length && groups[index] === "0") {
      if (runStart === -1) runStart = index;
    } else if (runStart !== -1) {
      if (index - runStart > bestLength) {
        bestStart = runStart;
        bestLength = index - runStart;
      }
      runStart = -1;
    }
  }
  if (bestLength < 2) return groups.join(":");
  const before = groups.slice(0, bestStart).join(":");
  const after = groups.slice(bestStart + bestLength).join(":");
  return before && after ? `${before}::${after}` : before ? `${before}::` : after ? `::${after}` : "::";
};
const calculateIpv6Subnet = (address: string, prefix: number) => {
  const value = parseIpv6(address);
  if (value === null || prefix < 0 || prefix > 128 || !Number.isInteger(prefix))
    return { ok: false as const, message: "Enter a valid IPv6 address and prefix." };
  const all = (1n << 128n) - 1n;
  const mask = prefix === 0 ? 0n : all ^ ((1n << BigInt(128 - prefix)) - 1n);
  const network = value & mask;
  return { ok: true as const, network, last: network | (all ^ mask), mask };
};

type RegionalField = {
  key: string;
  en: string;
  ar: string;
  type?: "number" | "text" | "date" | "select";
  initial: string;
  options?: Array<[string, string, string]>;
};
const localDateValue = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const today = () => localDateValue();
const regionalFields: Record<string, RegionalField[]> = {
  zakat: [
    { key: "cash", en: "Cash", ar: "النقد", type: "number", initial: "0" },
    { key: "gold", en: "Gold value", ar: "قيمة الذهب", type: "number", initial: "0" },
    { key: "silver", en: "Silver value", ar: "قيمة الفضة", type: "number", initial: "0" },
    { key: "trade", en: "Trade assets", ar: "عروض التجارة", type: "number", initial: "0" },
    { key: "goldPrice", en: "Gold / gram", ar: "سعر جرام الذهب", type: "number", initial: "300" },
  ],
  "prayer-times": [{ key: "city", en: "City", ar: "المدينة", type: "select", initial: "24.7136,46.6753", options: [["24.7136,46.6753", "Riyadh", "الرياض"], ["21.3891,39.8579", "Makkah", "مكة المكرمة"], ["24.5247,39.5692", "Madinah", "المدينة المنورة"], ["21.4858,39.1925", "Jeddah", "جدة"]] }, { key: "date", en: "Date", ar: "التاريخ", type: "date", initial: today() }],
  ramadan: [{ key: "city", en: "City", ar: "المدينة", type: "select", initial: "24.7136,46.6753", options: [["24.7136,46.6753", "Riyadh", "الرياض"], ["21.3891,39.8579", "Makkah", "مكة المكرمة"], ["24.5247,39.5692", "Madinah", "المدينة المنورة"], ["21.4858,39.1925", "Jeddah", "جدة"]] }, { key: "start", en: "First Ramadan day", ar: "أول يوم من رمضان", type: "date", initial: today() }],
  qibla: [{ key: "city", en: "City", ar: "المدينة", type: "select", initial: "24.7136,46.6753", options: [["24.7136,46.6753", "Riyadh", "الرياض"], ["21.3891,39.8579", "Makkah", "مكة المكرمة"], ["24.5247,39.5692", "Madinah", "المدينة المنورة"], ["25.2048,55.2708", "Dubai", "دبي"]] }],
  "hijri-calendar": [{ key: "date", en: "Gregorian date", ar: "التاريخ الميلادي", type: "date", initial: today() }],
  "white-days": [],
  khatmah: [{ key: "days", en: "Days available", ar: "عدد الأيام", type: "number", initial: "30" }],
  tasbih: [{ key: "target", en: "Target", ar: "الهدف", type: "number", initial: "33" }],
  qada: [{ key: "prayers", en: "Remaining prayers", ar: "الصلوات المتبقية", type: "number", initial: "0" }, { key: "fasting", en: "Remaining fasts", ar: "أيام الصيام المتبقية", type: "number", initial: "0" }],
  "zakat-fitr": [{ key: "people", en: "People", ar: "عدد الأشخاص", type: "number", initial: "1" }, { key: "kg", en: "Food kg / person", ar: "كيلوغرام للشخص", type: "number", initial: "3" }],
  kaffarah: [{ key: "cases", en: "Cases", ar: "عدد الحالات", type: "number", initial: "1" }, { key: "people", en: "People / case", ar: "المساكين لكل حالة", type: "number", initial: "10" }, { key: "kg", en: "Food kg / person", ar: "كيلوغرام للشخص", type: "number", initial: "1.5" }],
  "hijri-converter": [{ key: "date", en: "Gregorian date", ar: "التاريخ الميلادي", type: "date", initial: today() }, { key: "hijri", en: "Hijri target (YYYY-MM-DD)", ar: "التاريخ الهجري (سنة-شهر-يوم)", type: "text", initial: "" }],
  zatca: [{ key: "seller", en: "Seller name", ar: "اسم البائع", type: "text", initial: "Oddah Store" }, { key: "vatNo", en: "VAT number", ar: "الرقم الضريبي", type: "text", initial: "310000000000003" }, { key: "time", en: "Invoice time", ar: "وقت الفاتورة", type: "text", initial: new Date().toISOString().slice(0, 19) }, { key: "total", en: "Total incl. VAT", ar: "الإجمالي شامل الضريبة", type: "number", initial: "115" }, { key: "vat", en: "VAT amount", ar: "مبلغ الضريبة", type: "number", initial: "15" }],
  iban: [{ key: "iban", en: "IBAN", ar: "رقم الآيبان", type: "text", initial: "SA0380000000608010167519" }],
  eos: [{ key: "salary", en: "Last monthly wage", ar: "آخر راتب شهري", type: "number", initial: "10000" }, { key: "years", en: "Service years", ar: "سنوات الخدمة", type: "number", initial: "5" }, { key: "reason", en: "Termination type", ar: "نوع الانتهاء", type: "select", initial: "employer", options: [["employer", "Employer / contract end", "إنهاء من صاحب العمل أو العقد"], ["resignation", "Resignation", "استقالة"]] }],
  notice: [{ key: "salary", en: "Monthly wage", ar: "الراتب الشهري", type: "number", initial: "10000" }, { key: "party", en: "Who gives notice", ar: "الطرف المُشعِر", type: "select", initial: "employee", options: [["employee", "Employee", "الموظف"], ["employer", "Employer", "صاحب العمل"]] }, { key: "date", en: "Notice date", ar: "تاريخ الإشعار", type: "date", initial: today() }],
  overtime: [{ key: "salary", en: "Monthly wage", ar: "الراتب الشهري", type: "number", initial: "10000" }, { key: "hours", en: "Overtime hours", ar: "ساعات الإضافي", type: "number", initial: "10" }, { key: "basis", en: "Monthly hours basis", ar: "أساس الساعات الشهرية", type: "number", initial: "240" }],
  leave: [{ key: "salary", en: "Monthly wage", ar: "الراتب الشهري", type: "number", initial: "10000" }, { key: "months", en: "Service months", ar: "أشهر الخدمة", type: "number", initial: "12" }, { key: "used", en: "Days used", ar: "الأيام المستخدمة", type: "number", initial: "0" }],
  gosi: [{ key: "salary", en: "Contribution salary", ar: "أجر الاشتراك", type: "number", initial: "10000" }, { key: "employee", en: "Employee rate %", ar: "نسبة الموظف %", type: "number", initial: "9.75" }, { key: "employer", en: "Employer rate %", ar: "نسبة صاحب العمل %", type: "number", initial: "12.75" }],
  vat: [{ key: "amount", en: "Amount", ar: "المبلغ", type: "number", initial: "100" }, { key: "mode", en: "Calculation", ar: "طريقة الحساب", type: "select", initial: "add", options: [["add", "Add 15% VAT", "إضافة ضريبة 15%"], ["extract", "Extract 15% VAT", "استخراج ضريبة 15%"]] }],
  "national-address": [{ key: "short", en: "Short address", ar: "العنوان المختصر", type: "text", initial: "RRRD2929" }, { key: "building", en: "Building no.", ar: "رقم المبنى", type: "text", initial: "1234" }, { key: "additional", en: "Additional no.", ar: "الرقم الإضافي", type: "text", initial: "5678" }, { key: "postal", en: "Postal code", ar: "الرمز البريدي", type: "text", initial: "12345" }],
  "riyal-symbol": [],
};
const asDate = (value: string) => new Date(`${value || today()}T12:00:00`);
const degrees = (value: number) => (value * Math.PI) / 180;
const datePlus = (date: Date, days: number) => new Date(date.getTime() + days * 86400000);
const ummAlQura = (date: Date, lang: Lang) => new Intl.DateTimeFormat(lang === "ar" ? "ar-SA-u-ca-islamic-umalqura" : "en-u-ca-islamic-umalqura", { day: "numeric", month: "long", year: "numeric" }).format(date);
const ummAlQuraParts = (date: Date) => Object.fromEntries(new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { day: "numeric", month: "numeric", year: "numeric" }).formatToParts(date).filter((part) => part.type !== "literal").map((part) => [part.type, Number(part.value)])) as Record<string, number>;
const displayTime = (hours: number) => {
  const minutes = ((Math.round(hours * 60) % 1440) + 1440) % 1440;
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
};
const prayerSchedule = (date: Date, latitude: number, longitude: number) => {
  const start = new Date(date.getFullYear(), 0, 0);
  const day = Math.floor((date.getTime() - start.getTime()) / 86400000);
  const gamma = (2 * Math.PI * (day - 1)) / 365;
  const equation = 229.18 * (0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma) - 0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma));
  const declination = 0.006918 - 0.399912 * Math.cos(gamma) + 0.070257 * Math.sin(gamma) - 0.006758 * Math.cos(2 * gamma) + 0.000907 * Math.sin(2 * gamma) - 0.002697 * Math.cos(3 * gamma) + 0.00148 * Math.sin(3 * gamma);
  const noon = (720 - 4 * longitude - equation + 180) / 60;
  const hourAt = (altitude: number) => {
    const cosine = (Math.sin(degrees(altitude)) - Math.sin(degrees(latitude)) * Math.sin(declination)) / (Math.cos(degrees(latitude)) * Math.cos(declination));
    return Math.acos(Math.max(-1, Math.min(1, cosine))) * 180 / Math.PI / 15;
  };
  const sunrise = hourAt(-0.833), fajr = hourAt(-18);
  const asrAltitude = -Math.atan(1 / (1 + Math.tan(Math.abs(degrees(latitude) - declination)))) * 180 / Math.PI;
  return { fajr: displayTime(noon - fajr), sunrise: displayTime(noon - sunrise), dhuhr: displayTime(noon), asr: displayTime(noon + hourAt(asrAltitude)), maghrib: displayTime(noon + sunrise), isha: displayTime(noon + sunrise + 1.5) };
};

function App() {
  // Arabic is the default; a visitor's own choice is remembered on this device.
  const [lang, setLang] = useState<Lang>(() => {
    try {
      return localStorage.getItem("oddah-lang") === "en" ? "en" : "ar";
    } catch {
      return "ar";
    }
  });
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    try {
      localStorage.setItem("oddah-lang", lang);
    } catch { /* storage unavailable */ }
  }, [lang]);
  const [dark, setDark] = useState(true);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [active, setActive] = useState<Tool | null>(null);
  const [favorites, setFavorites] = useState<string[]>(() =>
    JSON.parse(localStorage.getItem("oddah-favs") || "[]"),
  );
  const t = (en: string, ar: string) => (lang === "ar" ? ar : en);
  useEffect(
    () => localStorage.setItem("oddah-favs", JSON.stringify(favorites)),
    [favorites],
  );
  const shown = useMemo(
    () =>
      tools.filter(
        (x) =>
          (category === "all" || x.category === category) &&
          `${x.name} ${x.ar} ${x.description} ${arabicDescriptions[x.id] || ""}`
            .toLowerCase()
            .includes(query.toLowerCase()),
      ),
    [category, query],
  );
  const choose = (tool: Tool) => {
    setActive(tool);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const chooseCategory = (id: string) => {
    // Category navigation always returns to the tool directory.  Without this,
    // the open tool panel masks the filtered results behind it.
    setActive(null);
    setCategory(id);
    window.requestAnimationFrame(() =>
      document
        .getElementById("tool-results")
        ?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  };
  const toggle = (id: string) =>
    setFavorites((x) =>
      x.includes(id) ? x.filter((v) => v !== id) : [...x, id],
    );
  return (
    <main
      className={dark ? "app dark" : "app"}
      dir={lang === "ar" ? "rtl" : "ltr"}
    >
      <header>
        <button
          className="brand"
          onClick={() => {
            setActive(null);
            setCategory("all");
          }}
        >
          <span>ع</span>
          {t("Oddah", "عدة")}
        </button>
        <div className="header-actions">
          <button onClick={() => setLang(lang === "en" ? "ar" : "en")}>
            {lang === "en" ? "العربية" : "English"}
          </button>
          <button onClick={() => setDark(!dark)} aria-label="theme">
            {dark ? "☀" : "☾"}
          </button>
        </div>
      </header>
      <section className="hero">
        <div>
          <p className="eyebrow">
            {t("LOCAL-FIRST TOOLBOX", "صندوق أدوات محلي")}
          </p>
          <h1>
            {t("Useful tools.\nZero uploads.", "أدوات مفيدة.\nبدون رفع ملفات.")}
          </h1>
          <p className="lede">
            {t(
              "A private workspace for everyday files, code, words and ideas. Built to work right in your browser.",
              "مساحة عمل خاصة للملفات والرموز والنصوص والأفكار. تعمل داخل متصفحك.",
            )}
          </p>
          <div className="trust">
            <span>● {t("Browser processing", "معالجة في المتصفح")}</span>
            <span>
              ◌ {t("Works offline after load", "يعمل دون اتصال بعد التحميل")}
            </span>
          </div>
        </div>
        <div className="hero-orb">
          <span>✦</span>
          <i />
          <b />
        </div>
      </section>
      <section className="searchbar">
        <span>⌕</span>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("Search tools...", "ابحث عن أداة...")}
        />
        <kbd>Ctrl K</kbd>
      </section>
      <nav className="categories">
        <button
          className={category === "all" ? "selected" : ""}
          onClick={() => chooseCategory("all")}
        >
          {t("All tools", "كل الأدوات")}
        </button>
        {categories.map(([id, en, ar, icon]) => (
          <button
            className={category === id ? "selected" : ""}
            key={id}
            onClick={() => chooseCategory(id)}
          >
            <span>{icon}</span>
            {t(en, ar)}
          </button>
        ))}
      </nav>
      {active ? (
        <ToolPanel tool={active} lang={lang} close={() => setActive(null)} />
      ) : (
        <>
          <section className="section-top" id="tool-results">
            <div>
              <p className="eyebrow">
                {category === "all"
                  ? t("PRIVATE BY DESIGN", "الخصوصية أولاً")
                  : t("CATEGORY", "الفئة")}
              </p>
              <h2>
                {category === "all"
                  ? t("Start with a tool", "ابدأ بأداة")
                  : t(
                      categories.find((x) => x[0] === category)?.[1] || "",
                      categories.find((x) => x[0] === category)?.[2] || "",
                    )}
              </h2>
            </div>
            <p>
              {shown.length} {t("browser tools", "أداة متصفح")}
            </p>
          </section>
          <section className="tool-grid">
            {shown.map((tool) => (
              <article
                className="tool-card"
                key={tool.id}
                onClick={() => choose(tool)}
              >
                <div className="tool-icon">{tool.icon}</div>
                <button
                  className="favorite"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggle(tool.id);
                  }}
                >
                  {favorites.includes(tool.id) ? "★" : "☆"}
                </button>
                <p className="tool-category">
                  {t(
                    categories.find((c) => c[0] === tool.category)?.[1] || "",
                    categories.find((c) => c[0] === tool.category)?.[2] || "",
                  )}
                </p>
                <h3>{t(tool.name, tool.ar)}</h3>
                <p>{toolDescription(tool, lang)}</p>
                <span className="open">{t("Open tool", "فتح الأداة")} →</span>
              </article>
            ))}
          </section>
          {shown.length === 0 && (
            <section className="empty">
              <span>⌕</span>
              <h2>{t("No tools found", "لم يتم العثور على أدوات")}</h2>
            </section>
          )}
        </>
      )}
      <section className="support" aria-label={t("Support Oddah", "دعم عدة")}>
        <div>
          <p className="eyebrow">{t("SUPPORT THE PROJECT", "ادعم المشروع")}</p>
          <h2>{t("Help keep Oddah free", "ساعد في إبقاء عدة مجانياً")}</h2>
          <p>
            {t(
              "Your support helps maintain private, browser-first tools for everyone.",
              "دعمك يساعد على تطوير أدوات خاصة تعمل داخل المتصفح للجميع.",
            )}
          </p>
        </div>
        <div className="support-links">
          <a
            href="https://buymeacoffee.com/AbdulrahmanAlmyman"
            target="_blank"
            rel="noreferrer"
          >
            ☕ {t("Buy me a coffee", "اشترِ لي قهوة")}
          </a>
          <a
            href="https://github.com/PYTHON01100100"
            target="_blank"
            rel="noreferrer"
          >
            ♥ {t("GitHub Sponsor", "راعِ المشروع على GitHub")}
          </a>
          <a
            href="https://www.linkedin.com/in/abdulrahmanalmyman/"
            target="_blank"
            rel="noreferrer"
          >
            in LinkedIn
          </a>
          <a
            href="https://www.abdulrahmanalmyman.dev/"
            target="_blank"
            rel="noreferrer"
          >
            ↗ {t("Personal website", "الموقع الشخصي")}
          </a>
        </div>
      </section>
      <footer>
        <strong>{t("Oddah", "عدة")}</strong>
        <span>
          {t(
            "Original browser tools • English & Arabic",
            "أدوات متصفح أصلية • الإنجليزية والعربية",
          )}
        </span>
        <span>2026 ©</span>
      </footer>
    </main>
  );
}

function ToolPanel({
  tool,
  lang,
  close,
}: {
  tool: Tool;
  lang: Lang;
  close: () => void;
}) {
  const ar = lang === "ar",
    t = (en: string, a: string) => (ar ? a : en);
  const [text, setText] = useState(
    "Hello from Oddah\nHello from Oddah\nPaste your text here.",
  );
  const [output, setOutput] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState("");
  const [colorA, setColorA] = useState("#7c5cff"),
    [colorB, setColorB] = useState("#37e0b5");
  const [amount, setAmount] = useState("1"),
    [from, setFrom] = useState("km"),
    [to, setTo] = useState("mi");
  const fileInput = useRef<HTMLInputElement>(null);
  const loadFile = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    const r = new FileReader();
    r.onload = () => setText(String(r.result || ""));
    if (f.type.startsWith("text") || /json|csv/.test(f.name)) r.readAsText(f);
  };
  const image = async () => {
    if (!file) return;
    const img = new Image();
    img.src = URL.createObjectURL(file);
    await img.decode();
    const ratio = Math.min(1, 1200 / img.width),
      c = document.createElement("canvas");
    c.width = Math.round(img.width * ratio);
    c.height = Math.round(img.height * ratio);
    c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
    c.toBlob(
      (b) =>
        b &&
        download(b, `${file.name.replace(/\.[^.]+$/, "")}.webp`, "image/webp"),
      "image/webp",
      0.85,
    );
  };
  const mergePdf = async () => {
    const files = fileInput.current?.files;
    if (!files?.length) return;
    const merged = await PDFDocument.create();
    for (const f of Array.from(files)) {
      const source = await PDFDocument.load(await f.arrayBuffer());
      const pages = await merged.copyPages(source, source.getPageIndices());
      pages.forEach((p) => merged.addPage(p));
    }
    download(await merged.save(), "oddah-merged.pdf", "application/pdf");
  };
  const makeZip = async () => {
    const files = fileInput.current?.files;
    if (!files?.length) return;
    const zip = new JSZip();
    for (const f of Array.from(files)) zip.file(f.name, f);
    download(
      await zip.generateAsync({ type: "blob" }),
      "oddah-files.zip",
      "application/zip",
    );
  };
  const hash = async () => {
    const data = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(text),
    );
    setOutput(
      [...new Uint8Array(data)]
        .map((x) => x.toString(16).padStart(2, "0"))
        .join(""),
    );
  };
  const contrast = () => {
    const rgb = (h: string) =>
      [1, 3, 5]
        .map((n) => parseInt(h.slice(n, n + 2), 16) / 255)
        .map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4))
        .reduce((a, x, i) => a + x * [0.2126, 0.7152, 0.0722][i], 0);
    const [a, b] = [rgb(colorA), rgb(colorB)].sort((x, y) => y - x);
    setOutput(
      `${((a + 0.05) / (b + 0.05)).toFixed(2)}:1 — ${(a + 0.05) / (b + 0.05) >= 4.5 ? "WCAG AA ✓" : "Try higher contrast"}`,
    );
  };
  const convert = () => {
    const n = Number(amount),
      f: Record<string, number> = { km: 1000, mi: 1609.344, m: 1, ft: 0.3048 };
    setOutput(
      `${amount} ${from} = ${((n * f[from]) / f[to]).toFixed(4)} ${to}`,
    );
  };
  const generatePassword = () => {
    const chars =
      "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";
    const v = Array.from(
      crypto.getRandomValues(new Uint32Array(20)),
      (x) => chars[x % chars.length],
    ).join("");
    setPassword(v);
    setOutput(`${t("Estimated entropy", "القوة التقديرية")}: 125 bits`);
  };
  const qr = async () => {
    const data = await QRCode.toDataURL(text || "https://oddah.local", {
      color: { dark: "#161522", light: "#ffffff" },
      margin: 2,
    });
    const a = document.createElement("a");
    a.href = data;
    a.download = "oddah-qr.png";
    a.click();
    setOutput(t("QR code downloaded.", "تم تنزيل رمز QR."));
  };
  const run = async () => {
    if (tool.kind === "json") {
      try {
        setOutput(JSON.stringify(JSON.parse(text), null, 2));
      } catch (e) {
        setOutput(
          `${t("Invalid JSON:", "JSON غير صالح:")} ${(e as Error).message}`,
        );
      }
    }
    if (tool.kind === "csv")
      setOutput(
        [
          ...new Set(
            text
              .split(/\r?\n/)
              .map((x) => x.trim())
              .filter(Boolean),
          ),
        ].join("\n"),
      );
    if (tool.kind === "base64")
      setOutput(btoa(unescape(encodeURIComponent(text))));
    if (tool.kind === "hash") await hash();
    if (tool.kind === "uuid")
      setOutput(
        Array.from({ length: 5 }, () => crypto.randomUUID()).join("\n"),
      );
    if (tool.kind === "regex")
      setOutput(
        Array.from(text.matchAll(/\b\w+@\w+[.]\w+|https?:\/\/[^\s]+/g))
          .map((x) => `${x[0]} @ ${x.index}`)
          .join("\n") ||
          t(
            "No URLs or email addresses found.",
            "لم يتم العثور على روابط أو بريد.",
          ),
      );
    if (tool.kind === "text")
      setOutput(
        [
          ...new Set(
            text
              .split(/\r?\n/)
              .map((x) => x.trim())
              .filter(Boolean),
          ),
        ]
          .sort((a, b) => a.localeCompare(b))
          .join("\n"),
      );
    if (tool.kind === "arabic-normalizer")
      setOutput(
        text
          .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
          .replace(/ـ/g, "")
          .replace(/[أإآ]/g, "ا")
          .replace(/ى/g, "ي")
          .replace(/ة/g, "ه"),
      );
    if (tool.kind === "arabic-numerals")
      setOutput(text.replace(/[0-9]/g, (digit) => "٠١٢٣٤٥٦٧٨٩"[Number(digit)]));
    if (tool.kind === "keyboard-fixer") {
      const english = "qwertyuiop[]asdfghjkl;'zxcvbnm,./";
      const arabic = "ضصثقفغعهخحجدشسيبلاتنمكطئءؤرلاىةوزظ";
      setOutput(
        [...text]
          .map((character) => {
            const index = english.indexOf(character.toLowerCase());
            return index === -1 ? character : arabic[index] || character;
          })
          .join(""),
      );
    }
    if (tool.kind === "markdown")
      setOutput(
        text
          .replace(/^### (.*)$/gm, "<h3>$1</h3>")
          .replace(/^## (.*)$/gm, "<h2>$1</h2>")
          .replace(/^# (.*)$/gm, "<h1>$1</h1>")
          .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
          .replace(/\n/g, "<br>"),
      );
    if (tool.kind === "calculator") setOutput(String(safeEval(text)));
    if (tool.kind === "social")
      setOutput(
        `${text.length} / 280 ${t("characters for X", "حرف لمنصة X")}\n${text.trim().split(/\s+/).filter(Boolean).length} ${t("words", "كلمة")}`,
      );
    if (tool.kind === "invoice") window.print();
  };
  const labels: Record<string, [string, string]> = {
    json: ["Format JSON", "تنسيق JSON"],
    csv: ["Clean CSV", "تنظيف CSV"],
    base64: ["Encode Base64", "ترميز Base64"],
    hash: ["Generate SHA-256", "إنشاء SHA-256"],
    uuid: ["Create UUIDs", "إنشاء UUID"],
    regex: ["Find URLs & emails", "استخراج الروابط والبريد"],
    text: ["Clean text", "تنظيف النص"],
    markdown: ["Preview Markdown", "معاينة Markdown"],
    calculator: ["Calculate", "احسب"],
    social: ["Count caption", "عدّ المنشور"],
    "arabic-normalizer": ["Normalize Arabic", "تنظيم النص العربي"],
    "arabic-numerals": ["Convert numerals", "تحويل الأرقام"],
    "keyboard-fixer": ["Fix keyboard text", "تصحيح النص المكتوب"],
  };
  const needsFile = ["image", "pdf", "file", "zip", "media"].includes(
    tool.kind,
  );
  return (
    <section className="workspace">
      <button className="back" onClick={close}>
        ← {t("All tools", "كل الأدوات")}
      </button>
      <div className="workspace-head">
        <div className="tool-icon large">{tool.icon}</div>
        <div>
          <p className="eyebrow">{t("LOCAL TOOL", "أداة محلية")}</p>
          <h2>{t(tool.name, tool.ar)}</h2>
          <p>{toolDescription(tool, lang)}</p>
        </div>
      </div>
      {tool.kind === "gpa" ? (
        <GpaCalculator lang={lang} />
      ) : tool.kind === "weighted" ? (
        <WeightedScoreCalculator lang={lang} />
      ) : tool.kind === "quran" ? (
        <QuranReader lang={lang} />
      ) : tool.kind === "adhkar" ? (
        <AdhkarTool lang={lang} />
      ) : tool.kind === "subnet" ? (
        <SubnetCalculator lang={lang} />
      ) : tool.kind === "emoji" ? (
        <EmojiTool lang={lang} />
      ) : tool.kind === "regional" ? (
        tool.id === "hijri-converter" ? (
          <HijriConverterTool lang={lang} />
        ) : (
          <RegionalTool key={tool.id} tool={tool} lang={lang} />
        )
      ) : tool.kind === "color" || tool.kind === "gradient" ? (
        <div className="design-tool">
          <div
            className="swatch"
            style={{
              background:
                tool.kind === "gradient"
                  ? `linear-gradient(135deg, ${colorA}, ${colorB})`
                  : colorA,
            }}
          />
          <div className="color-row">
            <label>
              {t("Color A", "اللون أ")}
              <input
                type="color"
                value={colorA}
                onChange={(e) => setColorA(e.target.value)}
              />
            </label>
            <label>
              {t("Color B", "اللون ب")}
              <input
                type="color"
                value={colorB}
                onChange={(e) => setColorB(e.target.value)}
              />
            </label>
          </div>
          <button
            className="primary"
            onClick={() =>
              tool.kind === "color"
                ? contrast()
                : setOutput(
                    `background: linear-gradient(135deg, ${colorA}, ${colorB});`,
                  )
            }
          >
            {tool.kind === "color"
              ? t("Check contrast", "فحص التباين")
              : t("Create CSS", "إنشاء CSS")}
          </button>
        </div>
      ) : tool.kind === "unit" ? (
        <div className="unit-tool">
          <input
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            type="number"
          />
          <select value={from} onChange={(e) => setFrom(e.target.value)}>
            {["km", "mi", "m", "ft"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <span>→</span>
          <select value={to} onChange={(e) => setTo(e.target.value)}>
            {["km", "mi", "m", "ft"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <button className="primary" onClick={convert}>
            {t("Convert", "تحويل")}
          </button>
        </div>
      ) : tool.kind === "password" ? (
        <div className="password-tool">
          <div className="password-value">
            {password ||
              t("Create a new secure password", "أنشئ كلمة مرور آمنة")}
          </div>
          <button className="primary" onClick={generatePassword}>
            {t("Generate password", "إنشاء كلمة مرور")}
          </button>
        </div>
      ) : tool.kind === "qr" ? (
        <div className="editor">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="https://..."
          />
          <button className="primary" onClick={qr}>
            {t("Download QR PNG", "تنزيل QR PNG")}
          </button>
        </div>
      ) : tool.kind === "invoice" ? (
        <div className="invoice">
          <div>
            <strong>{t("ODDAH", "عدة")}</strong>
            <h3>{t("INVOICE", "فاتورة")}</h3>
            <p>
              {t(
                "Prepared locally. Add your details then print to PDF.",
                "تم إنشاؤها محلياً. أضف بياناتك ثم اطبعها كـ PDF.",
              )}
            </p>
          </div>
          <input defaultValue={t("Design consultation", "استشارة تصميم")} />
          <div className="total">$480.00</div>
          <button className="primary" onClick={run}>
            {t("Print invoice", "طباعة الفاتورة")}
          </button>
        </div>
      ) : needsFile ? (
        <div className="drop">
          <input
            ref={fileInput}
            type="file"
            multiple={tool.kind === "pdf" || tool.kind === "zip"}
            onChange={loadFile}
          />
          <p>
            {file
              ? file.name
              : t("Choose files from this device", "اختر ملفات من جهازك")}
          </p>
          <small>
            {t(
              "Files never leave this browser.",
              "الملفات لا تغادر هذا المتصفح.",
            )}
          </small>
          {tool.kind === "image" && (
            <button className="primary" onClick={image}>
              {t("Convert to WebP", "تحويل إلى WebP")}
            </button>
          )}
          {tool.kind === "pdf" && (
            <button className="primary" onClick={mergePdf}>
              {t("Merge selected PDFs", "دمج ملفات PDF المحددة")}
            </button>
          )}
          {tool.kind === "zip" && (
            <button className="primary" onClick={makeZip}>
              {t("Create ZIP", "إنشاء ZIP")}
            </button>
          )}
          {["file", "media"].includes(tool.kind) && file && (
            <pre className="output">{`${t("Name", "الاسم")}: ${file.name}\n${t("Type", "النوع")}: ${file.type || "unknown"}\n${t("Size", "الحجم")}: ${(file.size / 1024).toFixed(1)} KB\n${t("Last modified", "آخر تعديل")}: ${new Date(file.lastModified).toLocaleString()}`}</pre>
          )}
        </div>
      ) : (
        <div className="editor">
          <textarea value={text} onChange={(e) => setText(e.target.value)} />
          <div className="editor-actions">
            <button className="primary" onClick={run}>
              {t(
                labels[tool.kind]?.[0] || "Run tool",
                labels[tool.kind]?.[1] || "تشغيل",
              )}
            </button>
            <button onClick={() => copy(output)}>
              {t("Copy output", "نسخ الناتج")}
            </button>
            <button onClick={() => download(output, `oddah-${tool.id}.txt`)}>
              {t("Download", "تنزيل")}
            </button>
          </div>
        </div>
      )}
      {output && (
        <section className="result">
          <div>
            <span>{t("Result", "النتيجة")}</span>
            <button onClick={() => copy(output)}>{t("Copy", "نسخ")}</button>
          </div>
          {tool.kind === "markdown" ? (
            <div
              className="preview"
              dangerouslySetInnerHTML={{ __html: output }}
            />
          ) : (
            <pre className="output">{output}</pre>
          )}
        </section>
      )}
      {tool.kind === "password" && password && (
        <section className="result">
          <div>
            <span>{t("New password", "كلمة المرور الجديدة")}</span>
            <button onClick={() => copy(password)}>{t("Copy", "نسخ")}</button>
          </div>
          <pre className="output">{password}</pre>
        </section>
      )}
      <ToolGuide tool={tool} lang={lang} />
    </section>
  );
}

function ToolGuide({ tool, lang }: { tool: Tool; lang: Lang }) {
  const ar = lang === "ar";
  const t = (en: string, arabic: string) => (ar ? arabic : en);
  const fileTool = ["image", "pdf", "file", "zip", "media"].includes(tool.kind);
  const calculator = tool.kind === "regional" || ["calculator", "unit", "color", "gradient", "emoji", "subnet", "gpa", "weighted"].includes(tool.kind);
  const instantTool = tool.id === "hijri-converter";
  const weighted = tool.kind === "weighted";
  const reader = tool.kind === "adhkar";
  const quranReader = tool.kind === "quran";
  const liveCalculator = tool.kind === "gpa" || weighted;
  return (
    <section className="tool-guide">
      <article>
        <p className="eyebrow">{t("WHAT IT DOES", "ما الذي تفعله الأداة؟")}</p>
        <h3>{t("What it does", "ما الذي تفعله الأداة؟")}</h3>
        <p>{toolDescription(tool, lang)}</p>
      </article>
      <article>
        <p className="eyebrow">{t("HOW TO USE IT", "طريقة الاستخدام")}</p>
        <h3>{t("How to use it", "طريقة الاستخدام")}</h3>
        <ol>
          <li>{quranReader ? t("Choose a surah from the index, or search the ayahs with or without tashkeel.", "اختر سورة من الفهرس، أو ابحث في الآيات بالتشكيل أو بدونه.") : reader ? t("Choose Morning or Evening; the list switches to that time's adhkar.", "اختر الصباح أو المساء لتظهر أذكار ذلك الوقت.") : fileTool ? t("Choose the file or files from your device.", "اختر الملف أو الملفات من جهازك.") : calculator ? t("Enter or adjust the values shown above.", "أدخل القيم الظاهرة أعلاه أو عدّلها.") : t("Enter the text or data you want to process.", "أدخل النص أو البيانات التي تريد معالجتها.")}</li>
          <li>{quranReader ? t("Copy an ayah or a range with its citation, tap an ayah number to set your stop marker, or turn on hifz mode.", "انسخ آية أو عدة آيات مع التوثيق، واضغط رقم الآية لوضع علامة التوقف، أو فعّل وضع الحفظ.") : instantTool ? t("The result updates immediately in both directions.", "تتحدّث النتيجة فورًا في الاتجاهين.") : reader ? t("Tap a dhikr's counter each time you say it; it is marked done when the count is complete.", "اضغط على عدّاد الذكر في كل مرة تقوله، ويُعلَّم كمكتمل عند انتهاء العدد.") : weighted ? t("Pick your university's weights, or type custom weights that add up to 100%.", "اختر أوزان جامعتك، أو أدخل أوزانًا مخصصة مجموعها 100%.") : liveCalculator ? t("The term and cumulative results update as you change courses.", "تتحدّث نتائج الفصل والتراكمي عند تعديل المقررات.") : t("Select the action button to process it locally.", "اختر زر التنفيذ لمعالجة البيانات محليًا.")}</li>
          <li>{quranReader ? t("Your stop marker and reader preferences stay in this browser.", "تبقى علامة التوقف وتفضيلات القارئ في هذا المتصفح.") : reader ? t("Use Copy to share a dhikr's text, and Reset to start again.", "استخدم زر النسخ لمشاركة نص الذكر، وزر البدء من جديد لإعادة العدّ.") : weighted ? t("Review the weighted score and the formula shown below.", "راجع النسبة الموزونة والمعادلة الظاهرة بالأسفل.") : liveCalculator ? t("Review the GPA, points and classification shown below.", "راجع المعدل والنقاط والتقدير الظاهرين بالأسفل.") : t("Copy or download the result when you are ready.", "انسخ النتيجة أو نزّلها عند الانتهاء.")}</li>
        </ol>
      </article>
      <article>
        <p className="eyebrow">{t("QUESTIONS", "أسئلة")}</p>
        <h3>{t("Questions", "أسئلة")}</h3>
        <details open>
          <summary>{t("Does my data leave the browser?", "هل تغادر بياناتي المتصفح؟")}</summary>
          <p>{t("No. Oddah processes this tool's data locally in your browser whenever possible.", "لا. تعالج عدة بيانات هذه الأداة محليًا داخل متصفحك كلما أمكن.")}</p>
        </details>
        <details>
          <summary>{t("Do I need an account?", "هل أحتاج إلى حساب؟")}</summary>
          <p>{t("No account is needed to use this tool.", "لا تحتاج إلى حساب لاستخدام هذه الأداة.")}</p>
        </details>
      </article>
    </section>
  );
}

type GpaCourse = { id: number; name: string; hours: string; grade: string };
const gradeLetters = ["A+", "A", "B+", "B", "C+", "C", "D+", "D", "F"];
const gradePoints = (scale: "4" | "5") =>
  scale === "5"
    ? { "A+": 5, A: 4.75, "B+": 4.5, B: 4, "C+": 3.5, C: 3, "D+": 2.5, D: 2, F: 0 }
    : { "A+": 4, A: 3.75, "B+": 3.5, B: 3, "C+": 2.5, C: 2, "D+": 1.5, D: 1, F: 0 };

function GpaCalculator({ lang }: { lang: Lang }) {
  const ar = lang === "ar";
  const t = (en: string, arabic: string) => (ar ? arabic : en);
  const [scale, setScale] = useState<"4" | "5">("5");
  const [previousHours, setPreviousHours] = useState("0");
  const [previousMode, setPreviousMode] = useState<"gpa" | "points">("gpa");
  const [previousValue, setPreviousValue] = useState("0");
  const [courses, setCourses] = useState<GpaCourse[]>([
    { id: 1, name: "", hours: "3", grade: "A+" },
    { id: 2, name: "", hours: "3", grade: "A" },
    { id: 3, name: "", hours: "2", grade: "B+" },
    { id: 4, name: "", hours: "3", grade: "B" },
  ]);
  const points = gradePoints(scale);
  const activeCourses = courses.filter((course) => Number(course.hours) > 0);
  const termHours = activeCourses.reduce((total, course) => total + Number(course.hours), 0);
  const termPoints = activeCourses.reduce((total, course) => total + Number(course.hours) * points[course.grade as keyof typeof points], 0);
  const termGpa = termHours ? termPoints / termHours : 0;
  const oldHours = Math.max(0, Number(previousHours) || 0);
  const oldValue = Math.max(0, Number(previousValue) || 0);
  const oldPoints = previousMode === "gpa" ? oldHours * Math.min(oldValue, Number(scale)) : oldValue;
  const cumulativeHours = oldHours + termHours;
  const cumulativePoints = oldPoints + termPoints;
  const cumulativeGpa = cumulativeHours ? cumulativePoints / cumulativeHours : 0;
  const classification = (value: number) => {
    const ratio = value / Number(scale);
    if (ratio >= .95) return t("High distinction", "ممتاز مرتفع");
    if (ratio >= .85) return t("Distinction", "ممتاز");
    if (ratio >= .75) return t("Very good", "جيد جداً");
    if (ratio >= .65) return t("Good", "جيد");
    if (ratio >= .5) return t("Pass", "مقبول");
    return t("Needs improvement", "بحاجة إلى تحسين");
  };
  const updateCourse = (id: number, field: keyof Omit<GpaCourse, "id">, value: string) =>
    setCourses((items) => items.map((course) => course.id === id ? { ...course, [field]: value } : course));
  return (
    <div className="gpa-tool">
      <section className="gpa-setup">
        <div>
          <p className="eyebrow">{t("UNIVERSITY SCALE", "سُلّم الجامعة")}</p>
          <h3>{t("Choose your GPA scale", "اختر سُلّم المعدل")}</h3>
        </div>
        <div className="gpa-scale" role="group" aria-label={t("GPA scale", "سُلّم المعدل")}>
          <button className={scale === "5" ? "selected" : ""} onClick={() => setScale("5")}>{t("5.0 scale", "سُلّم 5.0")}</button>
          <button className={scale === "4" ? "selected" : ""} onClick={() => setScale("4")}>{t("4.0 scale", "سُلّم 4.0")}</button>
        </div>
        <p className="gpa-hint">{scale === "5" ? t("Suitable for universities that use a five-point scale, including KSU-style grading.", "مناسب للجامعات التي تستخدم سُلّمًا من خمس نقاط، مثل نظام جامعة الملك سعود.") : t("Suitable for universities that use a four-point GPA scale.", "مناسب للجامعات التي تستخدم سُلّمًا من أربع نقاط.")}</p>
      </section>

      <section className="gpa-previous">
        <div className="gpa-section-title">
          <div><p className="eyebrow">{t("PREVIOUS RECORD", "السجل السابق")}</p><h3>{t("Cumulative starting point", "نقطة البداية التراكمية")}</h3></div>
          <span>{t("Optional", "اختياري")}</span>
        </div>
        <div className="gpa-previous-fields">
          <label>{t("Previous completed hours", "الساعات السابقة")}
            <input type="number" min="0" value={previousHours} onChange={(event) => setPreviousHours(event.target.value)} />
          </label>
          <div className="gpa-mode">
            <button className={previousMode === "gpa" ? "selected" : ""} onClick={() => setPreviousMode("gpa")}>{t("Previous GPA", "المعدل السابق")}</button>
            <button className={previousMode === "points" ? "selected" : ""} onClick={() => setPreviousMode("points")}>{t("Quality points", "النقاط السابقة")}</button>
          </div>
          <label>{previousMode === "gpa" ? t("Previous cumulative GPA", "المعدل التراكمي السابق") : t("Previous quality points", "النقاط التراكمية السابقة")}
            <input type="number" min="0" step="0.01" max={previousMode === "gpa" ? scale : undefined} value={previousValue} onChange={(event) => setPreviousValue(event.target.value)} />
          </label>
        </div>
      </section>

      <section className="gpa-courses">
        <div className="gpa-section-title">
          <div><p className="eyebrow">{t("THIS TERM", "الفصل الحالي")}</p><h3>{t("Courses and grades", "المقررات والتقديرات")}</h3></div>
          <button className="gpa-add" onClick={() => setCourses((items) => [...items, { id: Date.now(), name: "", hours: "3", grade: "A+" }])}>+ {t("Add course", "إضافة مقرر")}</button>
        </div>
        <div className="gpa-course-head"><span>{t("Course", "المقرر")}</span><span>{t("Hours", "الساعات")}</span><span>{t("Grade", "التقدير")}</span><span aria-hidden="true" /></div>
        <div className="gpa-course-list">
          {courses.map((course, index) => (
            <div className="gpa-course" key={course.id}>
              <input aria-label={`${t("Course", "المقرر")} ${index + 1}`} value={course.name} placeholder={t(`Course ${index + 1}`, `المقرر ${index + 1}`)} onChange={(event) => updateCourse(course.id, "name", event.target.value)} />
              <select aria-label={`${t("Hours", "الساعات")} ${index + 1}`} value={course.hours} onChange={(event) => updateCourse(course.id, "hours", event.target.value)}>{Array.from({ length: 8 }, (_, value) => <option key={value + 1} value={value + 1}>{value + 1}</option>)}</select>
              <select aria-label={`${t("Grade", "التقدير")} ${index + 1}`} value={course.grade} onChange={(event) => updateCourse(course.id, "grade", event.target.value)}>{gradeLetters.map((grade) => <option key={grade} value={grade}>{grade} — {points[grade as keyof typeof points].toFixed(2)}</option>)}</select>
              <button className="gpa-remove" aria-label={t(`Remove course ${index + 1}`, `حذف المقرر ${index + 1}`)} disabled={courses.length === 1} onClick={() => setCourses((items) => items.filter((item) => item.id !== course.id))}>×</button>
            </div>
          ))}
        </div>
      </section>

      <section className="gpa-summary" aria-live="polite">
        <GpaResult title={t("Semester GPA", "المعدل الفصلي")} points={termPoints} hours={termHours} gpa={termGpa} classification={classification(termGpa)} lang={lang} />
        <GpaResult title={t("Cumulative GPA", "المعدل التراكمي")} points={cumulativePoints} hours={cumulativeHours} gpa={cumulativeGpa} classification={classification(cumulativeGpa)} lang={lang} />
      </section>
    </div>
  );
}

function GpaResult({ title, points, hours, gpa, classification, lang }: { title: string; points: number; hours: number; gpa: number; classification: string; lang: Lang }) {
  const t = (en: string, arabic: string) => lang === "ar" ? arabic : en;
  const format = (value: number) => value.toLocaleString(lang === "ar" ? "ar-SA" : "en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return <article>
    <p className="eyebrow">{title}</p>
    <strong>{format(gpa)}</strong>
    <span>{t("GPA", "المعدل")}</span>
    <dl><div><dt>{t("Points", "النقاط")}</dt><dd>{format(points)}</dd></div><div><dt>{t("Hours", "الساعات")}</dt><dd>{format(hours)}</dd></div><div><dt>{t("Classification", "التقدير")}</dt><dd>{classification}</dd></div></dl>
  </article>;
}

type WeightKey = "highSchool" | "qudurat" | "tahsili" | "step";
const weightKeys: WeightKey[] = ["highSchool", "qudurat", "tahsili", "step"];
const weightLabels: Record<WeightKey, [string, string, string, string]> = {
  highSchool: ["High school GPA", "نسبة الثانوية", "HS", "ثانوي"],
  qudurat: ["Qudurat (GAT)", "القدرات", "GAT", "قدرات"],
  tahsili: ["Tahsili (SAAT)", "التحصيلي", "SAAT", "تحصيلي"],
  step: ["STEP (English)", "اختبار ستيب", "STEP", "ستيب"],
};
// Weight presets seen on public calculators (KFU admission page and mzksa.com).
// Universities change these every cycle, so they are starting points, not rules.
const weightPresets: { id: string; en: string; ar: string; weights: Record<WeightKey, number> }[] = [
  { id: "30-30-40", en: "Scientific & health tracks", ar: "المسارات العلمية والصحية", weights: { highSchool: 30, qudurat: 30, tahsili: 40, step: 0 } },
  { id: "50-20-30", en: "High school weighted", ar: "ترجيح الثانوية", weights: { highSchool: 50, qudurat: 20, tahsili: 30, step: 0 } },
  { id: "60-40", en: "Humanities (no Tahsili)", ar: "المسارات الإنسانية (بدون تحصيلي)", weights: { highSchool: 60, qudurat: 40, tahsili: 0, step: 0 } },
  { id: "50-50", en: "High school + Qudurat", ar: "الثانوية + القدرات", weights: { highSchool: 50, qudurat: 50, tahsili: 0, step: 0 } },
  { id: "0-50-50", en: "Qudurat + Tahsili", ar: "القدرات + التحصيلي", weights: { highSchool: 0, qudurat: 50, tahsili: 50, step: 0 } },
];

function WeightedScoreCalculator({ lang }: { lang: Lang }) {
  const ar = lang === "ar";
  const t = (en: string, arabic: string) => (ar ? arabic : en);
  const format = (value: number) => value.toLocaleString(ar ? "ar-SA" : "en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const [weights, setWeights] = useState<Record<WeightKey, string>>({ highSchool: "30", qudurat: "30", tahsili: "40", step: "0" });
  const [scores, setScores] = useState<Record<WeightKey, string>>({ highSchool: "", qudurat: "", tahsili: "", step: "" });
  const num = (value: string) => {
    const parsed = Number(value.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace("٫", "."));
    return Number.isFinite(parsed) ? parsed : NaN;
  };
  const [included, setIncluded] = useState<Record<WeightKey, boolean>>({ highSchool: true, qudurat: true, tahsili: true, step: false });
  const weightOf = (key: WeightKey) => included[key] ? Math.min(100, Math.max(0, num(weights[key]) || 0)) : 0;
  const active = weightKeys.filter((key) => weightOf(key) > 0);
  const totalWeight = weightKeys.reduce((sum, key) => sum + weightOf(key), 0);
  const activePreset = weightPresets.find((preset) => weightKeys.every((key) => preset.weights[key] === weightOf(key)))?.id || "custom";
  const scoreError = (key: WeightKey) => {
    if (scores[key].trim() === "") return "";
    const value = num(scores[key]);
    return Number.isNaN(value) || value < 0 || value > 100 ? t("Enter a value from 0 to 100", "أدخل قيمة من 0 إلى 100") : "";
  };
  const missing = active.filter((key) => scores[key].trim() === "");
  const invalid = active.some((key) => scoreError(key));
  const weightsOk = Math.abs(totalWeight - 100) < 1e-6;
  const ready = weightsOk && !missing.length && !invalid && active.length > 0;
  const contribution = (key: WeightKey) => (num(scores[key]) || 0) * weightOf(key) / 100;
  const result = ready ? Math.round(active.reduce((sum, key) => sum + contribution(key), 0) * 100) / 100 : 0;
  const formula = active.map((key) => `(${t(weightLabels[key][2], weightLabels[key][3])} × ${weightOf(key)}%)`).join(" + ");
  const applyPreset = (preset: (typeof weightPresets)[number]) => {
    setWeights(Object.fromEntries(weightKeys.map((key) => [key, String(preset.weights[key])])) as Record<WeightKey, string>);
    setIncluded(Object.fromEntries(weightKeys.map((key) => [key, preset.weights[key] > 0])) as Record<WeightKey, boolean>);
  };
  return (
    <div className="gpa-tool weighted-tool">
      <section className="gpa-setup">
        <div>
          <p className="eyebrow">{t("ADMISSION FORMULA", "معادلة القبول")}</p>
          <h3>{t("Choose the weights", "اختر الأوزان")}</h3>
        </div>
        <div className="gpa-scale weighted-presets" role="group" aria-label={t("Weight presets", "أوزان جاهزة")}>
          {weightPresets.map((preset) => (
            <button key={preset.id} className={activePreset === preset.id ? "selected" : ""} onClick={() => applyPreset(preset)}>
              <strong>{weightKeys.filter((key) => preset.weights[key] > 0).map((key) => preset.weights[key]).join(" / ")}</strong>
              <small>{t(preset.en, preset.ar)}</small>
            </button>
          ))}
        </div>
        <p className="gpa-hint">{t("Each university and major publishes its own weights and they can change every admission cycle. Check the official admission guide, then adjust the weights below if needed.", "لكل جامعة وتخصص أوزان معلنة قد تتغير في كل دورة قبول. راجع دليل القبول الرسمي ثم عدّل الأوزان بالأسفل عند الحاجة.")}</p>
      </section>

      <section className="gpa-previous">
        <div className="gpa-section-title">
          <div><p className="eyebrow">{t("YOUR SCORES", "درجاتك")}</p><h3>{t("Weights and scores", "الأوزان والدرجات")}</h3></div>
          <span className={weightsOk ? "weighted-total ok" : "weighted-total bad"}>{t("Total weight", "مجموع الأوزان")}: {totalWeight}%</span>
        </div>
        <p className="gpa-hint weighted-include-hint">{t("Tick only the parts your university counts. Some universities use Qudurat and Tahsili only.", "حدّد فقط المكوّنات التي تحتسبها جامعتك. بعض الجامعات تعتمد القدرات والتحصيلي فقط.")}</p>
        <div className="weighted-head"><span>{t("Counted?", "محتسب؟")}</span><span>{t("Weight %", "الوزن %")}</span><span>{t("Your score (0–100)", "درجتك (0–100)")}</span></div>
        <div className="weighted-rows">
          {weightKeys.map((key) => {
            const off = weightOf(key) === 0;
            const error = off ? "" : scoreError(key);
            return (
              <div className={off ? "weighted-row off" : "weighted-row"} key={key}>
                <label className="weighted-include">
                  <input type="checkbox" checked={included[key]} onChange={(event) => setIncluded((items) => ({ ...items, [key]: event.target.checked }))} />
                  <span>{t(weightLabels[key][0], weightLabels[key][1])}</span>
                </label>
                <input type="number" min="0" max="100" step="1" inputMode="numeric" disabled={!included[key]} aria-label={`${t(weightLabels[key][0], weightLabels[key][1])} — ${t("weight", "الوزن")}`} value={included[key] ? weights[key] : ""} placeholder={included[key] ? "0" : "—"} onChange={(event) => setWeights((items) => ({ ...items, [key]: event.target.value }))} />
                <input type="text" inputMode="decimal" placeholder={off ? t("Not counted", "غير محتسب") : "0–100"} disabled={off} aria-invalid={Boolean(error)} aria-label={`${t(weightLabels[key][0], weightLabels[key][1])} — ${t("score", "الدرجة")}`} value={off ? "" : scores[key]} onChange={(event) => setScores((items) => ({ ...items, [key]: event.target.value }))} />
                {error && <small className="weighted-error">{error}</small>}
              </div>
            );
          })}
        </div>
      </section>

      <section className="gpa-summary weighted-summary" aria-live="polite">
        <article>
          <p className="eyebrow">{t("WEIGHTED SCORE", "النسبة الموزونة")}</p>
          <strong>{ready ? `${format(result)}%` : "—"}</strong>
          <p className="weighted-status">
            {!weightsOk
              ? t(`Weights must add up to exactly 100% (now ${totalWeight}%).`, `يجب أن يكون مجموع الأوزان 100% بالضبط (الآن ${totalWeight}%).`)
              : invalid
                ? t("Fix the highlighted scores.", "صحّح الدرجات المحددة.")
                : missing.length
                  ? t(`Enter: ${missing.map((key) => weightLabels[key][0]).join(", ")}.`, `أدخل: ${missing.map((key) => weightLabels[key][1]).join("، ")}.`)
                  : t("Calculated locally on your device.", "تم الحساب محليًا على جهازك.")}
          </p>
        </article>
        <article>
          <p className="eyebrow">{t("FORMULA", "المعادلة")}</p>
          <p className="weighted-formula" dir="auto">{formula || "—"}</p>
          <dl>
            {active.map((key) => (
              <div key={key}><dt>{t(weightLabels[key][0], weightLabels[key][1])}</dt><dd>{ready ? format(contribution(key)) : "—"}</dd></div>
            ))}
          </dl>
        </article>
      </section>
    </div>
  );
}

type QuranView = { type: "surah"; id: number } | { type: "adhkar"; time: AdhkarTime } | { type: "dua"; id: number };
type QuranBookmark = { surahId: number; ayah: number; at: number };
type QuranPrefs = { script: "uthmani" | "imlaei"; font: number; masked: boolean; hints: boolean };
const quranFontSizes = [24, 28, 32, 38];
const ayahsBefore = ayahCounts.reduce<number[]>((list, _, index) => [...list, index === 0 ? 0 : list[index - 1] + ayahCounts[index - 1]], []);
const totalAyahs = ayahCounts.reduce((sum, count) => sum + count, 0);
const plainName = (id: number) => surahNames[id - 1].replace(/[ً-ٰٟ]/g, "");
const arabicDigits = (value: number) => value.toLocaleString("ar-SA", { useGrouping: false });
type DuaBlock = [kind: "text" | "note" | "count" | "aside", text: string];
type DuaItem = { title?: string; parts: DuaBlock[][] };
type DuaCategory = { id: number; name: string; items: DuaItem[] };
type QuranData = { uthmani: string[][]; duas: DuaCategory[] };
// Categories 1 and 2 open the sourced morning/evening adhkar tool; 3–10 come from duas.json.
const adhkarCategories: { id: number; ar: string; en: string; time?: AdhkarTime }[] = [
  { id: 1, ar: "أذكار الصباح", en: "Morning adhkar", time: "morning" },
  { id: 2, ar: "أذكار المساء", en: "Evening adhkar", time: "evening" },
  { id: 3, ar: "أذكار النوم", en: "Before sleep" },
  { id: 4, ar: "أذكار عظيمة", en: "Great adhkar" },
  { id: 5, ar: "أذكار الاستيقاظ", en: "On waking" },
  { id: 6, ar: "أذكار الوضوء", en: "Wudu" },
  { id: 7, ar: "أذكار الصلاة", en: "In prayer" },
  { id: 8, ar: "أذكار بعد الصلاة", en: "After prayer" },
  { id: 9, ar: "أذكار المسجد", en: "The mosque" },
  { id: 10, ar: "دعاء ختم القرآن", en: "Completing the Quran" },
];
// "ثلاث مرات." → 3, "أربعة و ثلاثون مرة" → 34; 0 when the phrase has no plain count.
const duaCount = (phrase: string) =>
  /مائة/.test(phrase) ? 100 : /أربعة و ثلاثون/.test(phrase) ? 34 : /ثلاثة و ثلاثون/.test(phrase) ? 33 : /عشر/.test(phrase) ? 10 : /سبع/.test(phrase) ? 7 : /أربع/.test(phrase) ? 4 : /ثلاث/.test(phrase) ? 3 : /مرة واحدة/.test(phrase) ? 1 : 0;
let quranDataPromise: Promise<QuranData> | null = null;
// The Quran text never changes once loaded, so plain-spelling conversions are cached per surah.
const imlaeiCache = new Map<number, string[]>();
const loadQuranData = () =>
  (quranDataPromise ||= Promise.all([import("./quran/quran.json"), import("./quran/duas.json")]).then(([quran, duas]) => ({
    uthmani: quran.default as string[][],
    duas: duas.default as unknown as DuaCategory[],
  })));
// Stop and recitation marks, shown with their Unicode characters.
const waqfSigns: [string, string][] = [
  ["ۘ", "وقف لازم: يلزم الوقف هنا."],
  ["ۙ", "نهي عن الوقف: لا يُوقف هنا."],
  ["ۖ", "الوصل أولى مع جواز الوقف."],
  ["ۗ", "الوقف أولى مع جواز الوصل."],
  ["ۚ", "وقف جائز: يجوز الوقف والوصل."],
  ["ۛ ۛ", "تعانق الوقف: يُوقف على أحد الموضعين لا كليهما."],
  ["ـ۟", "حرف زائد لا يُنطق به وصلًا ولا وقفًا."],
  ["ـ۠", "حرف زائد يُنطق به وقفًا ويسقط عند الوصل."],
  ["ـۡ", "سكون الحرف ووجوب النطق به."],
  ["ـۢ", "الإقلاب: يُقلب النون الساكنة أو التنوين ميمًا."],
  ["ـًـٌـٍ", "تنوين متراكب: إظهار التنوين."],
  ["ـࣰـࣱـࣲ", "تنوين متتابع: الإدغام أو الإخفاء."],
  ["ـۥ ـۦ", "حرف صغير متروك في الرسم يجب النطق به."],
  ["ـۜ", "سين فوق الصاد: تُنطق سينًا (وإن كانت تحتها فالصاد أشهر)."],
  ["ـٓ", "مدّ زائد لازم."],
  ["۩", "موضع سجود التلاوة."],
  ["۞", "بداية الأجزاء والأحزاب وأنصافها وأرباعها."],
  ["۝", "نهاية الآية ورقمها."],
];
const timestamp = () => Date.now();
const readJson = <T,>(key: string, fallback: T): T => {
  try {
    const value = localStorage.getItem(key);
    return value ? { ...fallback, ...JSON.parse(value) } : fallback;
  } catch {
    return fallback;
  }
};
const writeJson = (key: string, value: unknown) => {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch { /* storage unavailable */ }
};

function QuranReader({ lang }: { lang: Lang }) {
  const ar = lang === "ar";
  const t = (en: string, arabic: string) => (ar ? arabic : en);
  const num = (value: number) => (ar ? arabicDigits(value) : String(value));
  const [bookmark, setBookmark] = useState<QuranBookmark | null>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("oddah-quran-bookmark") || "null");
      return saved && saved.ayah >= 1 && saved.ayah <= (ayahCounts[saved.surahId - 1] || 0) ? saved : null;
    } catch {
      return null;
    }
  });
  const [view, setView] = useState<QuranView>({ type: "surah", id: bookmark?.surahId || 1 });
  const [prefs, setPrefs] = useState<QuranPrefs>(() => readJson("oddah-quran-prefs", { script: "uthmani", font: 1, masked: false, hints: false }));
  const [indexQuery, setIndexQuery] = useState("");
  const [search, setSearch] = useState("");
  const [peek, setPeek] = useState<Record<string, boolean>>({});
  const [maskFrom, setMaskFrom] = useState(1);
  const [maskTo, setMaskTo] = useState(0);
  const [rangeFrom, setRangeFrom] = useState(1);
  const [rangeTo, setRangeTo] = useState(1);
  const [panel, setPanel] = useState<"" | "surahs" | "adhkar" | "waqf" | "khatmah">("");
  const [targetDays, setTargetDays] = useState(30);
  const [toast, setToast] = useState("");
  const toastTimer = useRef(0);
  const [data, setData] = useState<QuranData | null>(null);
  const [loadError, setLoadError] = useState(false);
  useEffect(() => {
    let live = true;
    loadQuranData().then((value) => live && setData(value), () => live && setLoadError(true));
    return () => { live = false; };
  }, []);
  const quranText = (id: number, script: QuranPrefs["script"]) => {
    const source = data?.uthmani[id - 1] || [];
    if (script === "uthmani" || !source.length) return source;
    if (!imlaeiCache.has(id)) imlaeiCache.set(id, imlaeiAyahs(id, source));
    return imlaeiCache.get(id)!;
  };
  const quranIndex = useMemo(
    () => (data ? data.uthmani.flatMap((ayahs, s) => ayahs.map((text, a) => ({ id: s + 1, ayah: a + 1, key: searchKey(text) }))) : []),
    [data],
  );
  useEffect(() => writeJson("oddah-quran-prefs", prefs), [prefs]);
  useEffect(() => writeJson("oddah-quran-bookmark", bookmark), [bookmark]);

  const surahId = view.type === "surah" ? view.id : 0;
  const ayahs = surahId ? quranText(surahId, prefs.script) : [];
  const lastMasked = maskTo > 0 ? Math.min(maskTo, ayahs.length) : ayahs.length;
  const query = searchKey(search);
  const results = query.length > 1 ? quranIndex.filter((item) => item.key.includes(query)) : [];
  const filteredIndex = surahNames
    .map((name, index) => ({ id: index + 1, name }))
    .filter((item) => !indexQuery.trim() || String(item.id) === indexQuery.trim() || searchKey(item.name).includes(searchKey(indexQuery)));
  const prevSurah = surahId > 1 ? surahId - 1 : 0;
  const nextSurah = surahId && surahId < 114 ? surahId + 1 : 0;
  const read = bookmark ? ayahsBefore[bookmark.surahId - 1] + bookmark.ayah : 0;
  const remaining = totalAyahs - read;

  const showToast = (message: string) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 1800);
  };
  const cite = (id: number, from: number, to = from) => `[${plainName(id)}: ${from === to ? from : `${from}-${to}`}]`;
  const copyText = async (text: string) => {
    try {
      await copy(text);
      showToast(t("Copied", "تم النسخ"));
    } catch {
      showToast(t("Copy was blocked by the browser", "منع المتصفح النسخ"));
    }
  };
  const copyAyah = (id: number, ayah: number) => copyText(`﴿${quranText(id, prefs.script)[ayah - 1]}﴾ ${cite(id, ayah)}`);
  const copyRange = () => {
    const from = Math.max(1, Math.min(rangeFrom, rangeTo));
    const to = Math.min(ayahs.length, Math.max(rangeFrom, rangeTo));
    const body = ayahs.slice(from - 1, to).map((text, index) => `${text} (${arabicDigits(from + index)})`).join(" ");
    copyText(`﴿${body}﴾ ${cite(surahId, from, to)}`);
  };
  const openSurah = (id: number, ayah?: number) => {
    if (!id || id > 114) return;
    setView({ type: "surah", id });
    setPanel("");
    setPeek({});
    setMaskFrom(1);
    setMaskTo(0);
    setRangeFrom(1);
    setRangeTo(Math.min(3, ayahCounts[id - 1]));
    window.setTimeout(() => {
      const target = ayah ? document.getElementById(`ayah-${id}-${ayah}`) : document.querySelector(".quran-reader");
      target?.scrollIntoView({ behavior: "smooth", block: ayah ? "center" : "start" });
    }, 0);
  };
  const setStop = (ayah: number) => {
    setBookmark({ surahId, ayah, at: timestamp() });
    showToast(t(`Stop marker set at ${plainName(surahId)} ${ayah}`, `وُضعت علامة التوقف عند ${plainName(surahId)} ${arabicDigits(ayah)}`));
  };
  const isMasked = (ayah: number) => prefs.masked && ayah >= maskFrom && ayah <= lastMasked && !peek[`${surahId}:${ayah}`];

  return (
    <div className="quran-tool">
      <section className="quran-toolbar">
        <label className="quran-search">
          <span aria-hidden="true">⌕</span>
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t("Search verses (with or without tashkeel)…", "ابحث في الآيات (بالتشكيل أو بدونه)…")} aria-label={t("Search verses", "البحث في الآيات")} />
          {search && <button onClick={() => setSearch("")} aria-label={t("Clear search", "مسح البحث")}>×</button>}
        </label>
        <div className="quran-switch" role="group" aria-label={t("Script", "نمط الرسم")}>
          <button className={prefs.script === "uthmani" ? "selected" : ""} onClick={() => setPrefs((p) => ({ ...p, script: "uthmani" }))}>{t("Uthmani", "العثماني")}</button>
          <button className={prefs.script === "imlaei" ? "selected" : ""} onClick={() => setPrefs((p) => ({ ...p, script: "imlaei" }))}>{t("Imla'ei", "الإملائي")}</button>
        </div>
        <button className={prefs.masked ? "quran-toggle active" : "quran-toggle"} onClick={() => { setPrefs((p) => ({ ...p, masked: !p.masked })); setPeek({}); }}>◌ {t("Hifz mode", "وضع الحفظ")}</button>
        <div className="quran-font" role="group" aria-label={t("Text size", "حجم الخط")}>
          <button onClick={() => setPrefs((p) => ({ ...p, font: Math.max(0, p.font - 1) }))} disabled={prefs.font === 0} aria-label={t("Smaller text", "تصغير الخط")}>A−</button>
          <button onClick={() => setPrefs((p) => ({ ...p, font: Math.min(quranFontSizes.length - 1, p.font + 1) }))} disabled={prefs.font === quranFontSizes.length - 1} aria-label={t("Larger text", "تكبير الخط")}>A+</button>
        </div>
        {bookmark && (
          <button className="quran-resume" onClick={() => openSurah(bookmark.surahId, bookmark.ayah)}>
            ↩ {t("Continue reading", "متابعة القراءة")} <small lang="ar">{plainName(bookmark.surahId)} {arabicDigits(bookmark.ayah)}</small>
          </button>
        )}
      </section>

      {query.length > 1 && (
        <section className="quran-search-results" aria-live="polite">
          <p>{results.length ? t(`${results.length} matching ayahs`, `${arabicDigits(results.length)} آية مطابقة`) : t("No matching ayahs.", "لا توجد آيات مطابقة.")}</p>
          {results.slice(0, 50).map((item) => (
            <div className="quran-result" key={`${item.id}:${item.ayah}`}>
              <button onClick={() => { setSearch(""); openSurah(item.id, item.ayah); }} lang="ar" dir="rtl">
                <b>{plainName(item.id)} {arabicDigits(item.ayah)}</b>
                <span>{quranText(item.id, prefs.script)[item.ayah - 1]}</span>
              </button>
              <button className="quran-mini" onClick={() => copyAyah(item.id, item.ayah)}>⧉ {t("Copy", "نسخ")}</button>
            </div>
          ))}
        </section>
      )}

      <div className="quran-mobile-tabs">
        <button className={panel === "surahs" ? "selected" : ""} onClick={() => setPanel(panel === "surahs" ? "" : "surahs")}>☰ {t("Surahs", "السور")}</button>
        <button className={panel === "adhkar" ? "selected" : ""} onClick={() => setPanel(panel === "adhkar" ? "" : "adhkar")}>✦ {t("Adhkar", "الأذكار")}</button>
      </div>

      <div className="quran-layout">
        <aside className={panel === "surahs" ? "quran-index open" : "quran-index"} aria-label={t("Surahs", "السور")}>
          <h4>{t("Surahs", "السور")}</h4>
          <input value={indexQuery} onChange={(event) => setIndexQuery(event.target.value)} placeholder={t("Find a surah…", "ابحث عن سورة…")} aria-label={t("Find a surah", "ابحث عن سورة")} />
          <div className="quran-index-list">
            {filteredIndex.map((item) => (
              <button key={item.id} className={item.id === surahId ? "active" : ""} onClick={() => openSurah(item.id)}>
                <span>{num(item.id)}</span>
                <b lang="ar">{item.name}</b>
                <small>{num(ayahCounts[item.id - 1])}</small>
              </button>
            ))}
          </div>
        </aside>

        <section className="quran-reader">
          {view.type === "adhkar" ? (
            <AdhkarTool key={view.time} lang={lang} initialTime={view.time} />
          ) : view.type === "dua" ? (
            data ? <DuaList key={view.id} category={data.duas[view.id - 1]} lang={lang} font={quranFontSizes[prefs.font] - 4} onCopy={copyText} /> : <p className="quran-loading">{t("Loading…", "جارٍ التحميل…")}</p>
          ) : !data ? (
            <p className="quran-loading">{loadError ? t("Could not load the Quran text. Check your connection and reopen the tool.", "تعذّر تحميل نص القرآن. تحقّق من الاتصال ثم أعد فتح الأداة.") : t("Loading the Quran text…", "جارٍ تحميل نص القرآن…")}</p>
          ) : (
            <>
              <header className="quran-head">
                <span className="quran-head-num">{num(surahId)}</span>
                <h3 lang="ar">سورة {surahNames[surahId - 1]}</h3>
                <span className="quran-head-count">{t(`${ayahs.length} ayahs`, `${arabicDigits(ayahs.length)} آيات`)}</span>
              </header>
              {surahId !== 1 && surahId !== 9 && <p className="quran-basmala" lang="ar" dir="rtl" style={{ fontSize: quranFontSizes[prefs.font] }}>بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ</p>}

              {prefs.masked && (
                <div className="quran-hifz-bar">
                  <span>{t("Hide ayahs", "إخفاء الآيات")}</span>
                  <label>{t("from", "من")} <input type="number" min={1} max={ayahs.length} value={maskFrom} onChange={(event) => setMaskFrom(Math.max(1, Number(event.target.value) || 1))} /></label>
                  <label>{t("to", "إلى")} <input type="number" min={1} max={ayahs.length} value={lastMasked} onChange={(event) => setMaskTo(Math.max(1, Number(event.target.value) || 1))} /></label>
                  <button className={prefs.hints ? "quran-mini active" : "quran-mini"} onClick={() => setPrefs((p) => ({ ...p, hints: !p.hints }))}>{t("First-word hint", "تلميح أول كلمة")}</button>
                  <small>{t("Tap a hidden ayah to check it; tap again to hide.", "اضغط على الآية المخفية للتحقق منها، واضغط مرة أخرى لإخفائها.")}</small>
                </div>
              )}

              <ol className="quran-verses" lang="ar" dir="rtl">
                {ayahs.map((text, index) => {
                  const ayah = index + 1;
                  const key = `${surahId}:${ayah}`;
                  const hidden = isMasked(ayah);
                  const stopped = bookmark?.surahId === surahId && bookmark.ayah === ayah;
                  const canPeek = prefs.masked && ayah >= maskFrom && ayah <= lastMasked;
                  return (
                    <li id={`ayah-${surahId}-${ayah}`} key={key} className={stopped ? "quran-ayah stopped" : "quran-ayah"}>
                      <button className="quran-medallion" onClick={() => setStop(ayah)} title={t("Set stop marker here", "ضع علامة التوقف هنا")} aria-label={t(`Ayah ${ayah}, set stop marker`, `الآية ${ayah}، ضع علامة التوقف`)}>{arabicDigits(ayah)}</button>
                      <div
                        className={hidden ? "quran-text masked" : "quran-text"}
                        style={{ fontSize: quranFontSizes[prefs.font] }}
                        role={canPeek ? "button" : undefined}
                        tabIndex={canPeek ? 0 : undefined}
                        onClick={() => canPeek && setPeek((state) => ({ ...state, [key]: !state[key] }))}
                        onKeyDown={(event) => canPeek && (event.key === "Enter" || event.key === " ") && setPeek((state) => ({ ...state, [key]: !state[key] }))}
                      >
                        {hidden && prefs.hints ? <><span>{text.split(" ")[0]}</span> <span className="quran-blur">{text.split(" ").slice(1).join(" ")}</span></> : hidden ? <span className="quran-blur">{text}</span> : text}
                        {stopped && <span className="quran-ribbon">{t("Stopped here", "توقفت هنا")}</span>}
                      </div>
                      <div className="quran-ayah-actions">
                        <button className="quran-mini" onClick={() => copyAyah(surahId, ayah)}>⧉ {t("Copy", "نسخ")}</button>
                        <button className="quran-mini" onClick={() => setStop(ayah)}>⚑ {stopped ? t("Marked", "العلامة هنا") : t("Stop here", "توقفت هنا")}</button>
                      </div>
                    </li>
                  );
                })}
              </ol>

              <div className="quran-range">
                <span>{t("Copy a range", "نسخ عدة آيات")}</span>
                <label>{t("from", "من")} <input type="number" min={1} max={ayahs.length} value={rangeFrom} onChange={(event) => setRangeFrom(Number(event.target.value) || 1)} /></label>
                <label>{t("to", "إلى")} <input type="number" min={1} max={ayahs.length} value={rangeTo} onChange={(event) => setRangeTo(Number(event.target.value) || 1)} /></label>
                <button className="quran-mini" onClick={copyRange}>⧉ {t("Copy ayahs", "نسخ الآيات")}</button>
              </div>
            </>
          )}

          {panel === "waqf" && (
            <div className="quran-sheet">
              <h4>{t("Stop and recitation marks", "علامات الوقف والضبط")}</h4>
              <dl className="quran-waqf">
                {waqfSigns.map(([sign, meaning]) => <div key={meaning}><dt lang="ar">{sign}</dt><dd lang="ar" dir="rtl">{meaning}</dd></div>)}
              </dl>
            </div>
          )}
          {panel === "khatmah" && (
            <div className="quran-sheet">
              <h4>{t("Khatmah progress", "تقدّم الختمة")}</h4>
              {bookmark ? (
                <>
                  <p>{t(`Stopped at ${plainName(bookmark.surahId)}, ayah ${bookmark.ayah}.`, `توقفت عند سورة ${plainName(bookmark.surahId)}، الآية ${arabicDigits(bookmark.ayah)}.`)}</p>
                  <div className="quran-progress"><i style={{ width: `${(read / totalAyahs) * 100}%` }} /></div>
                  <p>{t(`${((read / totalAyahs) * 100).toFixed(1)}% read · ${remaining.toLocaleString()} ayahs left`, `قرأت ${arabicDigits(Number(((read / totalAyahs) * 100).toFixed(1)))}٪ · بقي ${arabicDigits(remaining)} آية`)}</p>
                  <label className="quran-target">{t("Finish in", "أختم خلال")} <input type="number" min={1} max={365} value={targetDays} onChange={(event) => setTargetDays(Math.max(1, Number(event.target.value) || 1))} /> {t("days", "يومًا")}</label>
                  <p><b>{t(`Read about ${Math.ceil(remaining / targetDays)} ayahs a day.`, `اقرأ نحو ${arabicDigits(Math.ceil(remaining / targetDays))} آية يوميًا.`)}</b></p>
                  <button className="quran-mini" onClick={() => setBookmark(null)}>{t("Clear stop marker", "حذف علامة التوقف")}</button>
                </>
              ) : (
                <p>{t("Tap an ayah's number to set your stop marker.", "اضغط على رقم أي آية لوضع علامة التوقف.")}</p>
              )}
            </div>
          )}

          <nav className="quran-bottom">
            <button onClick={() => openSurah(prevSurah)} disabled={!prevSurah} aria-label={t("Previous surah", "السورة السابقة")}>→ {prevSurah ? plainName(prevSurah) : ""}</button>
            <button className={panel === "waqf" ? "selected" : ""} onClick={() => setPanel(panel === "waqf" ? "" : "waqf")}>{t("Stop marks", "علامات الوقف")}</button>
            <button className={panel === "khatmah" ? "selected" : ""} onClick={() => setPanel(panel === "khatmah" ? "" : "khatmah")}>{t("Khatmah", "الختمة")}</button>
            <button onClick={() => openSurah(nextSurah)} disabled={!nextSurah} aria-label={t("Next surah", "السورة التالية")}>{nextSurah ? plainName(nextSurah) : ""} ←</button>
          </nav>
        </section>

        <aside className={panel === "adhkar" ? "quran-adhkar open" : "quran-adhkar"} aria-label={t("Adhkar and duas", "أدعية وأذكار")}>
          <h4>{t("Adhkar & duas", "أدعية وأذكار")}</h4>
          {adhkarCategories.map((item, index) => (
            <button key={item.id} className={(view.type === "adhkar" && view.time === item.time) || (view.type === "dua" && view.id === item.id) ? "active" : ""} onClick={() => { setView(item.time ? { type: "adhkar", time: item.time } : { type: "dua", id: item.id }); setPanel(""); }}>
              <span>{num(index + 1)}</span>
              <b>{t(item.en, item.ar)}</b>
            </button>
          ))}
        </aside>
      </div>

      <p className="quran-source">{t(
        "Uthmani (Hafs) text and the adhkar collections from harmash.com; morning and evening adhkar from Hisn al-Muslim. The plain (Imla'ei) text is generated from the Uthmani script and may differ from printed editions in a few words.",
        "النص بالرسم العثماني (رواية حفص) والأذكار من موقع هرمش، وأذكار الصباح والمساء من حصن المسلم. النص الإملائي مولَّد من الرسم العثماني وقد يختلف في كلمات قليلة عن المطبوع.",
      )}</p>
      {toast && <div className="quran-toast" role="status">{toast}</div>}
    </div>
  );
}

function DuaList({ category, lang, font, onCopy }: { category: DuaCategory; lang: Lang; font: number; onCopy: (text: string) => void }) {
  const t = (en: string, arabic: string) => (lang === "ar" ? arabic : en);
  const [done, setDone] = useState<Record<string, number>>({});
  const parts = category.items.flatMap((item) => item.parts);
  const counted = parts.filter((part) => part.some(([kind, text]) => kind === "count" && duaCount(text) > 0));
  const finished = category.items.reduce((sum, item, i) => sum + item.parts.filter((part, j) => {
    const target = duaCount(part.find(([kind]) => kind === "count")?.[1] || "");
    return target > 0 && (done[`${i}:${j}`] || 0) >= target;
  }).length, 0);
  return (
    <div className="dua-list">
      <header className="quran-head">
        <h3 lang="ar">{category.name}</h3>
        <span className="quran-head-count">{t(`${category.items.length} items`, `${category.items.length.toLocaleString("ar-SA")} ذكرًا`)}</span>
      </header>
      {counted.length > 0 && (
        <div className="adhkar-progress">
          <span>{t(`${finished} of ${counted.length} done`, `أُنجز ${finished.toLocaleString("ar-SA")} من ${counted.length.toLocaleString("ar-SA")}`)}</span>
          <div className="adhkar-bar"><i style={{ width: `${(finished / counted.length) * 100}%` }} /></div>
        </div>
      )}
      <ol className="adhkar-list">
        {category.items.map((item, i) => (
          <li key={i} className="adhkar-card dua-card">
            {item.title && <h4 className="dua-title" lang="ar" dir="rtl">{item.title}</h4>}
            {item.parts.map((part, j) => {
              const key = `${i}:${j}`;
              const target = duaCount(part.find(([kind]) => kind === "count")?.[1] || "");
              const count = done[key] || 0;
              const complete = target > 0 && count >= target;
              const text = part.filter(([kind]) => kind === "text").map(([, value]) => value).join("\n");
              return (
                <div key={key} className={complete ? "dua-part done" : "dua-part"} lang="ar" dir="rtl">
                  {part.map(([kind, value], k) =>
                    kind === "text" ? <p key={k} className="adhkar-text" style={{ fontSize: font }}>{value}</p>
                    : kind === "count" ? <span key={k} className="adhkar-times">{value}</span>
                    : kind === "aside" ? <p key={k} className="adhkar-virtue">{value}</p>
                    : <span key={k} className="dua-note">{value}</span>,
                  )}
                  <div className="adhkar-card-foot">
                    {target > 0 ? (
                      <button className="adhkar-counter" onClick={() => setDone((state) => ({ ...state, [key]: Math.min(target, (state[key] || 0) + 1) }))} disabled={complete}>
                        {complete ? `✓ ${t("Done", "تم")}` : <><strong>{lang === "ar" ? (target - count).toLocaleString("ar-SA") : target - count}</strong><small>{t("left", "متبقٍ")}</small></>}
                      </button>
                    ) : <span />}
                    {text && <div className="adhkar-actions"><button onClick={() => onCopy(text)}>⧉ {t("Copy", "نسخ")}</button></div>}
                  </div>
                </div>
              );
            })}
          </li>
        ))}
      </ol>
    </div>
  );
}

const arabicTimes = (count: number) =>
  count === 1 ? "مرة واحدة" : count === 2 ? "مرتان" : count <= 10 ? `${count.toLocaleString("ar-SA")} مرات` : `${count.toLocaleString("ar-SA")} مرة`;
const adhkarFontSizes = [22, 26, 30, 34];

function AdhkarTool({ lang, initialTime }: { lang: Lang; initialTime?: AdhkarTime }) {
  const ar = lang === "ar";
  const t = (en: string, arabic: string) => (ar ? arabic : en);
  const [time, setTime] = useState<AdhkarTime>(() => {
    if (initialTime) return initialTime;
    const hour = new Date().getHours();
    return hour >= 4 && hour < 15 ? "morning" : "evening";
  });
  const [done, setDone] = useState<Record<string, number>>({});
  const [fontIndex, setFontIndex] = useState(1);
  const [copied, setCopied] = useState("");
  const items = adhkarFor(time);
  const key = (id: string) => `${time}:${id}`;
  const countOf = (id: string) => done[key(id)] || 0;
  const finished = items.filter((item) => countOf(item.id) >= item.count).length;
  const tap = (id: string, count: number) =>
    setDone((state) => ({ ...state, [key(id)]: Math.min(count, (state[key(id)] || 0) + 1) }));
  const reset = () => setDone((state) => Object.fromEntries(Object.entries(state).filter(([k]) => !k.startsWith(`${time}:`))));
  const shareText = (item: (typeof items)[number]) =>
    `${item.text}${item.count > 1 ? ` (${arabicTimes(item.count)})` : ""}`;
  const copyItem = async (item: (typeof items)[number]) => {
    try {
      await copy(shareText(item));
      setCopied(item.id);
      window.setTimeout(() => setCopied((current) => current === item.id ? "" : current), 1600);
    } catch { /* clipboard blocked */ }
  };
  const shareItem = async (item: (typeof items)[number]) => {
    if (navigator.share) {
      try { await navigator.share({ text: shareText(item) }); } catch { /* cancelled */ }
    } else copyItem(item);
  };
  return (
    <div className="adhkar-tool">
      <section className="adhkar-top">
        <div className="adhkar-switch" role="tablist" aria-label={t("Time of day", "وقت الأذكار")}>
          <button role="tab" aria-selected={time === "morning"} className={time === "morning" ? "selected" : ""} onClick={() => setTime("morning")}>☀ {t("Morning", "الصباح")}</button>
          <button role="tab" aria-selected={time === "evening"} className={time === "evening" ? "selected" : ""} onClick={() => setTime("evening")}>☾ {t("Evening", "المساء")}</button>
        </div>
        <div className="adhkar-tools">
          <button onClick={() => setFontIndex((i) => Math.max(0, i - 1))} disabled={fontIndex === 0} aria-label={t("Smaller text", "تصغير الخط")}>A−</button>
          <button onClick={() => setFontIndex((i) => Math.min(adhkarFontSizes.length - 1, i + 1))} disabled={fontIndex === adhkarFontSizes.length - 1} aria-label={t("Larger text", "تكبير الخط")}>A+</button>
          <button onClick={reset}>↺ {t("Reset", "البدء من جديد")}</button>
        </div>
        <div className="adhkar-progress" aria-live="polite">
          <span>{time === "morning" ? t("Morning adhkar", "أذكار الصباح") : t("Evening adhkar", "أذكار المساء")} — {t(`${finished} of ${items.length} done`, `أُنجز ${finished.toLocaleString("ar-SA")} من ${items.length.toLocaleString("ar-SA")}`)}</span>
          <div className="adhkar-bar"><i style={{ width: `${(finished / items.length) * 100}%` }} /></div>
        </div>
        {!ar && <p className="adhkar-note">Adhkar are shown in their original Arabic. English translations will be added later.</p>}
        <p className="adhkar-source">{t("Source: Hisn al-Muslim (Fortress of the Muslim).", "المصدر: حصن المسلم من أذكار الكتاب والسنة.")}</p>
      </section>

      <ol className="adhkar-list">
        {items.map((item, index) => {
          const count = countOf(item.id);
          const complete = count >= item.count;
          return (
            <li key={key(item.id)} className={complete ? "adhkar-card done" : "adhkar-card"}>
              <div className="adhkar-card-head">
                <span className="adhkar-index">{ar ? (index + 1).toLocaleString("ar-SA") : index + 1}</span>
                {item.title && <h4 lang="ar" dir="rtl">{item.title}</h4>}
                <span className="adhkar-times" lang="ar" dir="rtl">{arabicTimes(item.count)}{item.note ? ` — ${item.note}` : ""}</span>
              </div>
              <p className="adhkar-text" lang="ar" dir="rtl" style={{ fontSize: adhkarFontSizes[fontIndex] }}>{item.text}</p>
              {item.virtue && <p className="adhkar-virtue" lang="ar" dir="rtl"><b>في الحديث:</b> {item.virtue}</p>}
              <div className="adhkar-card-foot">
                <button className="adhkar-counter" onClick={() => tap(item.id, item.count)} disabled={complete} aria-label={t(`Count, ${item.count - count} left`, `عدّ، متبقٍ ${item.count - count}`)}>
                  {complete ? `✓ ${t("Done", "تم")}` : <><strong>{ar ? (item.count - count).toLocaleString("ar-SA") : item.count - count}</strong><small>{t("left", "متبقٍ")}</small></>}
                </button>
                <div className="adhkar-actions">
                  <button onClick={() => copyItem(item)}>{copied === item.id ? `✓ ${t("Copied", "تم النسخ")}` : `⧉ ${t("Copy", "نسخ")}`}</button>
                  <button onClick={() => shareItem(item)}>↗ {t("Share", "مشاركة")}</button>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      {finished === items.length && <p className="adhkar-complete" aria-live="polite">{t("All done. May Allah accept from you.", "أتممت الأذكار، تقبّل الله منك.")}</p>}
    </div>
  );
}

function SubnetCalculator({ lang }: { lang: Lang }) {
  const ar = lang === "ar";
  const t = (en: string, arabic: string) => (ar ? arabic : en);
  const [ipv4, setIpv4] = useState("192.168.1.42");
  const [prefix4, setPrefix4] = useState("24");
  const [ipv6, setIpv6] = useState("2001:db8:85a3::8a2e:370:7334");
  const [prefix6, setPrefix6] = useState("64");
  const [ipv4Result, setIpv4Result] = useState(() => calculateIpv4Subnet("192.168.1.42", 24));
  const [ipv6Result, setIpv6Result] = useState(() => calculateIpv6Subnet("2001:db8:85a3::8a2e:370:7334", 64));
  const runIpv4 = () => setIpv4Result(calculateIpv4Subnet(ipv4, Number(prefix4)));
  const runIpv6 = () => setIpv6Result(calculateIpv6Subnet(ipv6, Number(prefix6)));
  const number = (value: number) => new Intl.NumberFormat(ar ? "ar-SA" : "en-US").format(value);
  const details = (items: Array<[string, string, string]>) => (
    <dl className="subnet-results">
      {items.map(([key, english, arabic]) => (
        <div key={key}>
          <dt>{t(english, arabic)}</dt>
          <dd>{key}</dd>
        </div>
      ))}
    </dl>
  );
  return (
    <div className="subnet-tool">
      <section className="subnet-card">
        <div className="subnet-heading">
          <div>
            <p className="eyebrow">IPv4</p>
            <h3>{t("IPv4 subnet", "الشبكة الفرعية IPv4")}</h3>
          </div>
          <span>{t("CIDR", "ترميز CIDR")}</span>
        </div>
        <div className="subnet-inputs">
          <label>
            {t("IP address", "عنوان IP")}
            <input value={ipv4} onChange={(event) => setIpv4(event.target.value)} inputMode="decimal" placeholder="192.168.1.42" />
          </label>
          <label>
            {t("Prefix length", "طول البادئة")}
            <select value={prefix4} onChange={(event) => setPrefix4(event.target.value)}>
              {Array.from({ length: 33 }, (_, value) => <option key={value} value={value}>/{value} — {numberToIpv4(ipv4Mask(value))}</option>)}
            </select>
          </label>
          <button className="primary" onClick={runIpv4}>{t("Calculate IPv4", "احسب IPv4")}</button>
        </div>
        <div className="subnet-output" aria-live="polite">
          {ipv4Result.ok ? details([
            [`${numberToIpv4(ipv4Result.network)}/${prefix4}`, "Network", "عنوان الشبكة"],
            [numberToIpv4(ipv4Result.mask), "Subnet mask", "قناع الشبكة"],
            [numberToIpv4(ipv4Result.wildcard), "Wildcard mask", "القناع المعكوس"],
            [numberToIpv4(ipv4Result.broadcast), "Broadcast address", "عنوان البث"],
            [`${numberToIpv4(ipv4Result.firstHost)} – ${numberToIpv4(ipv4Result.lastHost)}`, "Usable range", "نطاق العناوين القابلة للاستخدام"],
            [number(ipv4Result.usable), "Usable addresses", "العناوين القابلة للاستخدام"],
            [`${t("Class", "الفئة")} ${ipv4Result.className}`, "IP class", "فئة العنوان"],
          ]) : <p className="subnet-error">{t(ipv4Result.message, "أدخل عنوان IPv4 وبادئة CIDR صالحين.")}</p>}
        </div>
      </section>

      <section className="subnet-card">
        <div className="subnet-heading">
          <div>
            <p className="eyebrow">IPv6</p>
            <h3>{t("IPv6 subnet", "الشبكة الفرعية IPv6")}</h3>
          </div>
          <span>{t("128-bit", "128 بت")}</span>
        </div>
        <div className="subnet-inputs">
          <label>
            {t("IPv6 address", "عنوان IPv6")}
            <input value={ipv6} onChange={(event) => setIpv6(event.target.value)} placeholder="2001:db8::1" />
          </label>
          <label>
            {t("Prefix length", "طول البادئة")}
            <select value={prefix6} onChange={(event) => setPrefix6(event.target.value)}>
              {Array.from({ length: 129 }, (_, value) => <option key={value} value={value}>/{value}</option>)}
            </select>
          </label>
          <button className="primary" onClick={runIpv6}>{t("Calculate IPv6", "احسب IPv6")}</button>
        </div>
        <div className="subnet-output" aria-live="polite">
          {ipv6Result.ok ? details([
            [`${formatIpv6(ipv6Result.network)}/${prefix6}`, "Network prefix", "بادئة الشبكة"],
            [formatIpv6(ipv6Result.last), "Last address", "آخر عنوان في النطاق"],
            [formatIpv6(ipv6Result.mask), "Subnet mask", "قناع الشبكة"],
            [`2^${128 - Number(prefix6)}`, "Addresses in subnet", "عدد العناوين في الشبكة"],
          ]) : <p className="subnet-error">{t(ipv6Result.message, "أدخل عنوان IPv6 وبادئة صالحين.")}</p>}
        </div>
      </section>
      <p className="subnet-note">{t("All calculations run locally. IPv4 /31 and /32 are treated as point-to-point and host-route prefixes.", "تُجرى كل الحسابات محليًا. تُعامل بادئتا IPv4 ‏/31 و/32 كبادئات ربط نقطي ومسار مضيف.")}</p>
    </div>
  );
}

function EmojiTool({ lang }: { lang: Lang }) {
  const ar = lang === "ar";
  const t = (en: string, arabic: string) => (ar ? arabic : en);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [collection, setCollection] = useState<string[]>([]);
  const [copied, setCopied] = useState("");
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const matches = (value: string) => value.toLocaleLowerCase().includes(normalizedQuery);
  const shownCurrencies = currencySymbols.filter(([, english, arabic, keywords]) =>
    !normalizedQuery || matches(`${english} ${arabic} ${keywords}`),
  );
  const shownEmoji = emojiItems.filter((item) =>
    (category === "all" || (category !== "currency" && item.category === category)) &&
    (!normalizedQuery || matches(`${item.name} ${item.aliases}`)),
  );
  const add = (value: string) => {
    setCollection((items) => [...items, value]);
    copy(value);
    setCopied(value);
  };
  const copyCollection = () => {
    const value = collection.join("");
    if (!value) return;
    copy(value);
    setCopied(value);
  };
  const categoryLabel = (value: string) => {
    const labels: Record<string, [string, string]> = {
      all: ["All emoji", "كل الإيموجي"],
      currency: ["Currencies", "العملات"],
      "Smileys & Emotion": ["Smileys", "الوجوه والمشاعر"],
      "People & Body": ["People", "الأشخاص والجسم"],
      "Animals & Nature": ["Nature", "الطبيعة"],
      "Food & Drink": ["Food", "الطعام والشراب"],
      "Travel & Places": ["Travel", "السفر والأماكن"],
      Activities: ["Activities", "الأنشطة"],
      Objects: ["Objects", "الأشياء"],
      Symbols: ["Symbols", "الرموز"],
      Flags: ["Flags", "الأعلام"],
      Components: ["Components", "المكوّنات"],
    };
    return t(...(labels[value] || [value, value]));
  };
  return (
    <div className="emoji-tool">
      <div className="emoji-toolbar">
        <label className="emoji-search">
          <span>⌕</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("Search emoji, names or currency…", "ابحث عن إيموجي أو اسم أو عملة…")}
          />
        </label>
        <p>{emojiItems.length.toLocaleString()} {t("official Unicode emoji", "إيموجي Unicode رسمي")}</p>
      </div>

      <div className="emoji-tabs" aria-label={t("Emoji categories", "تصنيفات الإيموجي")}>
        {["all", "currency", ...emojiCategories].map((item) => (
          <button
            key={item}
            className={category === item ? "selected" : ""}
            onClick={() => setCategory(item)}
          >
            {categoryLabel(item)}
          </button>
        ))}
      </div>

      {category !== "all" && category !== "currency" ? null : (
        <section className="currency-section">
          <div className="emoji-section-head">
            <div>
              <p className="eyebrow">{t("CURRENCY SYMBOLS", "رموز العملات")}</p>
              <h3>{t("Riyal and global currencies", "الريال والعملات العالمية")}</h3>
            </div>
            <span>{shownCurrencies.length}</span>
          </div>
          <div className="currency-grid">
            {shownCurrencies.map(([symbol, english, arabic, code]) => (
              <button key={`${symbol}-${code}`} onClick={() => add(symbol)} title={`${english} — ${arabic}`}>
                <strong>{symbol}</strong>
                <span>{ar ? arabic : english}</span>
                <small>{code}</small>
              </button>
            ))}
          </div>
        </section>
      )}

      {category !== "currency" && (
        <section className="emoji-results">
          <div className="emoji-section-head">
            <div>
              <p className="eyebrow">{t("UNICODE EMOJI", "إيموجي Unicode")}</p>
              <h3>{category === "all" ? t("All official emoji", "كل الإيموجي الرسمي") : categoryLabel(category)}</h3>
            </div>
            <span>{shownEmoji.length.toLocaleString()}</span>
          </div>
          <div className="emoji-grid">
            {shownEmoji.map((item) => (
              <button key={`${item.value}-${item.name}`} onClick={() => add(item.value)} title={`${item.name} — :${item.aliases.split(" ")[0]}:`}>
                {item.value}
              </button>
            ))}
          </div>
          {!shownEmoji.length && <p className="emoji-empty">{t("No emoji match this search.", "لا توجد إيموجي مطابقة للبحث.")}</p>}
        </section>
      )}

      <section className="emoji-collection" aria-live="polite">
        <div>
          <p className="eyebrow">{t("YOUR COLLECTION", "مجموعتك")}</p>
          <strong>{collection.join("") || t("Choose emoji or a currency symbol above", "اختر إيموجي أو رمز عملة من الأعلى")}</strong>
          {copied && <span>{t("Copied", "تم النسخ")}</span>}
        </div>
        <div>
          <button onClick={copyCollection} disabled={!collection.length}>{t("Copy all", "نسخ الكل")}</button>
          <button onClick={() => setCollection([])} disabled={!collection.length}>{t("Clear", "مسح")}</button>
        </div>
      </section>
    </div>
  );
}

function HijriConverterTool({ lang }: { lang: Lang }) {
  const ar = lang === "ar";
  const t = (en: string, arabic: string) => (ar ? arabic : en);
  const [gregorian, setGregorian] = useState(today);
  const [hijri, setHijri] = useState(() => ummAlQuraParts(asDate(today())));
  const months = [
    ["Muharram", "محرم"], ["Safar", "صفر"], ["Rabi al-Awwal", "ربيع الأول"], ["Rabi al-Thani", "ربيع الآخر"],
    ["Jumada al-Awwal", "جمادى الأولى"], ["Jumada al-Thani", "جمادى الآخرة"], ["Rajab", "رجب"], ["Sha'ban", "شعبان"],
    ["Ramadan", "رمضان"], ["Shawwal", "شوال"], ["Dhu al-Qidah", "ذو القعدة"], ["Dhu al-Hijjah", "ذو الحجة"],
  ];
  const gregorianDate = asDate(gregorian);
  const hijriDate = (() => {
    const start = new Date(hijri.year + 576, 0, 1);
    for (let index = 0; index < 1500; index += 1) {
      const candidate = datePlus(start, index), parts = ummAlQuraParts(candidate);
      if (parts.year === hijri.year && parts.month === hijri.month && parts.day === hijri.day) return candidate;
    }
    return null;
  })();
  const gregorianLabel = gregorianDate.toLocaleDateString(ar ? "ar-SA-u-ca-gregory" : "en-GB", { dateStyle: "full" });
  const hijriLabel = ummAlQura(gregorianDate, lang);
  const hijriInputLabel = hijriDate?.toLocaleDateString(ar ? "ar-SA-u-ca-gregory" : "en-GB", { dateStyle: "full" });
  const updateHijri = (key: "day" | "month" | "year", value: string) =>
    setHijri((current) => ({ ...current, [key]: Math.max(key === "year" ? 1300 : 1, Number(value) || current[key]) }));
  const useToday = () => {
    setGregorian(today());
    setHijri(ummAlQuraParts(asDate(today())));
  };
  return (
    <section className="converter-tool">
      <div className="converter-panels">
        <article className="converter-card">
          <p className="eyebrow">{t("GREGORIAN TO HIJRI", "من الميلادي إلى الهجري")}</p>
          <h3>{t("Gregorian date", "التاريخ الميلادي")}</h3>
          <div className="converter-input-row">
            <input type="date" value={gregorian} onChange={(event) => setGregorian(event.target.value)} />
            <button onClick={useToday}>{t("Today", "تاريخ اليوم")}</button>
          </div>
          <div className="converter-result">
            <strong>{hijriLabel}</strong>
            <span>{ummAlQuraParts(gregorianDate).year}/{String(ummAlQuraParts(gregorianDate).month).padStart(2, "0")}/{String(ummAlQuraParts(gregorianDate).day).padStart(2, "0")}</span>
            <button onClick={() => copy(hijriLabel)}>{t("Copy", "نسخ")}</button>
          </div>
        </article>
        <article className="converter-card">
          <p className="eyebrow">{t("HIJRI TO GREGORIAN", "من الهجري إلى الميلادي")}</p>
          <h3>{t("Hijri date", "التاريخ الهجري")}</h3>
          <div className="hijri-fields">
            <label>{t("Day", "اليوم")}<input type="number" min="1" max="30" value={hijri.day} onChange={(event) => updateHijri("day", event.target.value)} /></label>
            <label>{t("Month", "الشهر")}<select value={hijri.month} onChange={(event) => updateHijri("month", event.target.value)}>{months.map(([en, arabic], index) => <option key={en} value={index + 1}>{index + 1} — {t(en, arabic)}</option>)}</select></label>
            <label>{t("Year (AH)", "السنة هـ")}<input type="number" min="1300" max="1600" value={hijri.year} onChange={(event) => updateHijri("year", event.target.value)} /></label>
          </div>
          <div className="converter-result">
            <strong>{hijriInputLabel || t("Date is outside this browser calendar range", "التاريخ خارج نطاق تقويم المتصفح")}</strong>
            {hijriDate && <><span>{localDateValue(hijriDate)}</span><button onClick={() => copy(hijriInputLabel || "")}>{t("Copy", "نسخ")}</button></>}
          </div>
        </article>
      </div>
      <p className="converter-note">{t(`Selected Gregorian date: ${gregorianLabel}. Uses the Umm al-Qura calendar available in your browser.`, `التاريخ الميلادي المختار: ${gregorianLabel}. تعتمد النتائج على تقويم أم القرى المتاح في متصفحك.`)}</p>
    </section>
  );
}

function RegionalTool({ tool, lang }: { tool: Tool; lang: Lang }) {
  const ar = lang === "ar";
  const t = (en: string, arabic: string) => (ar ? arabic : en);
  const fields = regionalFields[tool.id] || [];
  const initialValues = () =>
    Object.fromEntries(fields.map((field) => [field.key, field.initial]));
  const [form, setForm] = useState<Record<string, string>>(() => {
    const saved = tool.id === "qada" ? localStorage.getItem("oddah-qada") : null;
    try {
      return saved ? { ...initialValues(), ...JSON.parse(saved) } : initialValues();
    } catch {
      return initialValues();
    }
  });
  const [result, setResult] = useState("");
  const [qrImage, setQrImage] = useState("");
  const [tasbih, setTasbih] = useState(() =>
    Number(localStorage.getItem("oddah-tasbih") || "0"),
  );

  useEffect(() => {
    localStorage.setItem("oddah-tasbih", String(tasbih));
  }, [tasbih]);
  useEffect(() => {
    if (tool.id === "qada") localStorage.setItem("oddah-qada", JSON.stringify(form));
  }, [form, tool.id]);

  const setValue = (key: string, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));
  const n = (key: string, fallback = 0) => Number(form[key]) || fallback;
  const city = () => form.city.split(",").map(Number) as [number, number];
  const cityName = () => {
    const field = fields.find((item) => item.key === "city");
    const option = field?.options?.find((item) => item[0] === form.city);
    return option?.[ar ? 2 : 1] || form.city;
  };
  const setLocalResult = (value: string) => {
    setQrImage("");
    setResult(value);
  };

  const run = async () => {
    if (tool.id === "zakat") {
      const total = n("cash") + n("gold") + n("silver") + n("trade");
      const nisab = n("goldPrice", 300) * 85;
      setLocalResult(`${t("Total eligible assets", "إجمالي الأموال الخاضعة")}: ${total.toLocaleString()}\n${t("Gold nisab estimate", "تقدير نصاب الذهب")}: ${nisab.toLocaleString()}\n${t("Estimated zakat", "الزكاة التقديرية")}: ${total >= nisab ? (total * 0.025).toLocaleString() : "0"}`);
    }
    if (tool.id === "prayer-times") {
      const [lat, lng] = city();
      const times = prayerSchedule(asDate(form.date), lat, lng);
      setLocalResult(`${cityName()} — ${asDate(form.date).toLocaleDateString()}\n${t("Fajr", "الفجر")}: ${times.fajr}\n${t("Sunrise", "الشروق")}: ${times.sunrise}\n${t("Dhuhr", "الظهر")}: ${times.dhuhr}\n${t("Asr", "العصر")}: ${times.asr}\n${t("Maghrib", "المغرب")}: ${times.maghrib}\n${t("Isha", "العشاء")}: ${times.isha}\n\n${t("Offline solar estimate — confirm with your local authority.", "تقدير شمسي محلي — يرجى التأكيد مع الجهة المحلية.")}`);
    }
    if (tool.id === "ramadan") {
      const [lat, lng] = city();
      const start = asDate(form.start);
      const rows = Array.from({ length: 30 }, (_, index) => {
        const day = datePlus(start, index), times = prayerSchedule(day, lat, lng);
        return `${String(index + 1).padStart(2, "0")}  ${day.toLocaleDateString()}  ${times.fajr} — ${times.maghrib}`;
      });
      setLocalResult(`${t("30-day Ramadan planner", "إمساكية رمضان لـ 30 يومًا")} — ${cityName()}\n${t("Day", "اليوم")}  ${t("Date", "التاريخ")}  ${t("Fajr", "الفجر")} — ${t("Maghrib", "المغرب")}\n${rows.join("\n")}`);
    }
    if (tool.id === "qibla") {
      const [lat, lng] = city(), kaabaLat = degrees(21.4225), kaabaLng = degrees(39.8262);
      const bearing = (Math.atan2(Math.sin(kaabaLng - degrees(lng)) * Math.cos(kaabaLat), Math.cos(degrees(lat)) * Math.sin(kaabaLat) - Math.sin(degrees(lat)) * Math.cos(kaabaLat) * Math.cos(kaabaLng - degrees(lng))) * 180 / Math.PI + 360) % 360;
      setLocalResult(`${cityName()} → ${t("Qibla bearing", "اتجاه القبلة")}: ${bearing.toFixed(1)}° ${t("from true north", "من الشمال الحقيقي")}`);
    }
    if (tool.id === "hijri-calendar") {
      const date = asDate(form.date);
      setLocalResult(`${t("Gregorian", "الميلادي")}: ${date.toLocaleDateString(ar ? "ar-SA" : "en-GB")}\n${t("Umm al-Qura", "أم القرى")}: ${ummAlQura(date, lang)}`);
    }
    if (tool.id === "white-days") {
      const dates: Date[] = [];
      for (let index = 0; index < 500 && dates.length < 3; index += 1) {
        const date = datePlus(new Date(), index);
        if (ummAlQuraParts(date).day === 13) dates.push(date);
      }
      setLocalResult(dates.map((date) => `${date.toLocaleDateString(ar ? "ar-SA" : "en-GB")} — ${ummAlQura(date, lang)}\n  ${t("13th", "اليوم 13")}: ${date.toLocaleDateString()}\n  ${t("14th", "اليوم 14")}: ${datePlus(date, 1).toLocaleDateString()}\n  ${t("15th", "اليوم 15")}: ${datePlus(date, 2).toLocaleDateString()}`).join("\n\n"));
    }
    if (tool.id === "khatmah") {
      const days = Math.max(1, n("days", 30)), pages = 604 / days;
      setLocalResult(`${t("Daily plan", "الخطة اليومية")}: ${pages.toFixed(1)} ${t("pages", "صفحة")}\n${t("After each of five prayers", "بعد كل صلاة من الصلوات الخمس")}: ${(pages / 5).toFixed(1)} ${t("pages", "صفحة")}\n${t("Juz per day", "الأجزاء يوميًا")}: ${(30 / days).toFixed(2)}`);
    }
    if (tool.id === "qada") {
      setLocalResult(`${t("Remaining prayers", "الصلوات المتبقية")}: ${n("prayers")}\n${t("Remaining fasts", "أيام الصيام المتبقية")}: ${n("fasting")}\n\n${t("Saved only in this browser.", "محفوظ محليًا في هذا المتصفح فقط.")}`);
    }
    if (tool.id === "zakat-fitr") {
      setLocalResult(`${t("Household", "عدد الأفراد")}: ${n("people")}\n${t("Food quantity", "كمية الطعام")}: ${(n("people") * n("kg", 3)).toFixed(2)} kg\n\n${t("Check the locally announced amount and method before giving.", "تحقق من المقدار والطريقة المعلنة محليًا قبل الإخراج.")}`);
    }
    if (tool.id === "kaffarah") {
      const people = n("cases") * n("people", 10), food = people * n("kg", 1.5);
      setLocalResult(`${t("People to feed", "عدد المساكين")}: ${people}\n${t("Food quantity", "كمية الطعام")}: ${food.toFixed(2)} kg\n\n${t("This is a planning estimate, not a religious ruling.", "هذا تقدير للتخطيط وليس فتوى.")}`);
    }
    if (tool.id === "hijri-converter") {
      const gregorian = asDate(form.date);
      let found = "";
      const target = form.hijri.split(/[-/]/).map(Number);
      if (target.length === 3 && target.every(Number.isFinite)) {
        for (let index = -1200; index <= 1200; index += 1) {
          const candidate = datePlus(new Date(), index), parts = ummAlQuraParts(candidate);
          if (parts.year === target[0] && parts.month === target[1] && parts.day === target[2]) { found = candidate.toLocaleDateString(ar ? "ar-SA" : "en-GB"); break; }
        }
      }
      setLocalResult(`${t("Gregorian → Hijri", "ميلادي ← هجري")}: ${gregorian.toLocaleDateString()} → ${ummAlQura(gregorian, lang)}${form.hijri ? `\n${t("Hijri → Gregorian", "هجري ← ميلادي")}: ${found || t("Not found in local search range", "لم يتم العثور عليه ضمن النطاق المحلي")}` : ""}`);
    }
    if (tool.id === "zatca") {
      const encoder = new TextEncoder();
      const entries = [[1, form.seller], [2, form.vatNo], [3, form.time], [4, form.total], [5, form.vat]] as Array<[number, string]>;
      const bytes = entries.flatMap(([tag, value]) => [tag, encoder.encode(value).length, ...encoder.encode(value)]);
      const payload = btoa(String.fromCharCode(...bytes));
      setQrImage(await QRCode.toDataURL(payload, { margin: 2, width: 360, color: { dark: "#161522", light: "#ffffff" } }));
      setResult(`${t("ZATCA TLV payload", "حمولة ZATCA بصيغة TLV")}:\n${payload}`);
    }
    if (tool.id === "iban") {
      const iban = form.iban.replace(/\s/g, "").toUpperCase();
      const rearranged = iban.slice(4) + iban.slice(0, 4);
      let remainder = 0;
      for (const character of rearranged) for (const digit of (/[A-Z]/.test(character) ? String(character.charCodeAt(0) - 55) : character)) remainder = (remainder * 10 + Number(digit)) % 97;
      setLocalResult(`${t("Format", "الصيغة")}: ${/^SA\d{22}$/.test(iban) ? "SA + 22 digits ✓" : t("Invalid Saudi IBAN length", "طول الآيبان السعودي غير صالح")}\n${t("Checksum", "رقم التحقق")}: ${remainder === 1 ? t("Valid ✓", "صالح ✓") : t("Invalid", "غير صالح")}\n\n${t("No banking information is sent.", "لا يتم إرسال أي معلومات بنكية.")}`);
    }
    if (tool.id === "eos") {
      const years = n("years"), base = n("salary") * (Math.min(years, 5) * 0.5 + Math.max(years - 5, 0));
      const factor = form.reason === "resignation" ? years < 2 ? 0 : years <= 5 ? 1 / 3 : years < 10 ? 2 / 3 : 1 : 1;
      setLocalResult(`${t("Base award", "المكافأة الأساسية")}: ${base.toLocaleString()}\n${t("Applied factor", "المعامل المطبق")}: ${(factor * 100).toFixed(1)}%\n${t("Estimated award", "المكافأة التقديرية")}: ${(base * factor).toLocaleString()}\n\n${t("Estimate only; review the current contract and Saudi Labor Law.", "تقدير فقط؛ راجع العقد الحالي ونظام العمل السعودي.")}`);
    }
    if (tool.id === "notice") {
      const days = form.party === "employer" ? 60 : 30, date = datePlus(asDate(form.date), days);
      setLocalResult(`${t("Required notice", "مدة الإشعار")}: ${days} ${t("days", "يومًا")}\n${t("Estimated end date", "تاريخ الانتهاء التقديري")}: ${date.toLocaleDateString(ar ? "ar-SA" : "en-GB")}\n${t("Salary equivalent", "تعويض مدة الإشعار")}: ${(n("salary") / 30 * days).toLocaleString()}`);
    }
    if (tool.id === "overtime") {
      const hourly = n("salary") / Math.max(1, n("basis", 240));
      setLocalResult(`${t("Hourly basis", "أجر الساعة الأساسي")}: ${hourly.toFixed(2)}\n${t("Overtime rate (1.5×)", "سعر الإضافي (1.5×)")}: ${(hourly * 1.5).toFixed(2)}\n${t("Estimated overtime", "أجر الإضافي التقديري")}: ${(hourly * 1.5 * n("hours")).toFixed(2)}`);
    }
    if (tool.id === "leave") {
      const years = n("months") / 12, annual = years >= 5 ? 30 : 21, accrued = annual * (n("months") % 12 || 12) / 12;
      const balance = Math.max(0, accrued - n("used"));
      setLocalResult(`${t("Accrued leave", "الإجازة المستحقة")}: ${accrued.toFixed(1)} ${t("days", "يومًا")}\n${t("Remaining balance", "الرصيد المتبقي")}: ${balance.toFixed(1)} ${t("days", "يومًا")}\n${t("Estimated cash value", "القيمة النقدية التقديرية")}: ${(n("salary") / 30 * balance).toFixed(2)}`);
    }
    if (tool.id === "gosi") {
      setLocalResult(`${t("Employee share", "حصة الموظف")}: ${(n("salary") * n("employee") / 100).toFixed(2)}\n${t("Employer share", "حصة صاحب العمل")}: ${(n("salary") * n("employer") / 100).toFixed(2)}\n\n${t("Rates are editable—confirm the rate that applies to your case.", "النسب قابلة للتعديل—تحقق من النسبة المطبقة على حالتك.")}`);
    }
    if (tool.id === "vat") {
      const amount = n("amount"), vat = form.mode === "extract" ? amount * 15 / 115 : amount * 0.15, total = form.mode === "extract" ? amount : amount + vat;
      setLocalResult(`${t("Net amount", "المبلغ قبل الضريبة")}: ${(total - vat).toFixed(2)}\n${t("VAT (15%)", "الضريبة (15%)")}: ${vat.toFixed(2)}\n${t("Total", "الإجمالي")}: ${total.toFixed(2)}`);
    }
    if (tool.id === "national-address") {
      const checks = [[t("Short address", "العنوان المختصر"), /^[A-Z]{4}\d{4}$/.test(form.short.toUpperCase())], [t("Building", "رقم المبنى"), /^\d{4}$/.test(form.building)], [t("Additional", "الرقم الإضافي"), /^\d{4}$/.test(form.additional)], [t("Postal code", "الرمز البريدي"), /^\d{5}$/.test(form.postal)]];
      setLocalResult(checks.map(([label, valid]) => `${label}: ${valid ? "✓" : "—"}`).join("\n"));
    }
    if (tool.id === "riyal-symbol") setLocalResult(`${t("Saudi riyal sign", "رمز الريال السعودي")}: \u20c1\nUnicode: U+20C1\nHTML: &#x20C1;\nCSS: "\\20C1"`);
  };

  if (tool.id === "tasbih") {
    const target = n("target", 33);
    return <section className="regional-tool"><div className="regional-grid">{fields.map((field) => <label key={field.key}>{t(field.en, field.ar)}<input type="number" value={form[field.key] || ""} onChange={(event) => setValue(field.key, event.target.value)} /></label>)}</div><div className="tasbih"><strong>{tasbih}</strong><span>{t("of", "من")} {target}</span><div><button className="primary" onClick={() => setTasbih((value) => value + 1)}>{t("Count", "سبّح")}</button><button onClick={() => setTasbih(0)}>{t("Reset", "إعادة")}</button></div><small>{t("Stored only in this browser.", "محفوظ في هذا المتصفح فقط.")}</small></div></section>;
  }

  return <section className="regional-tool">
    {fields.length > 0 && <div className="regional-grid">{fields.map((field) => <label key={field.key}>{t(field.en, field.ar)}{field.type === "select" ? <select value={form[field.key] || ""} onChange={(event) => setValue(field.key, event.target.value)}>{field.options?.map(([value, en, arabic]) => <option key={value} value={value}>{t(en, arabic)}</option>)}</select> : <input type={field.type || "text"} value={form[field.key] || ""} onChange={(event) => setValue(field.key, event.target.value)} />}</label>)}</div>}
    <div className="regional-actions"><button className="primary" onClick={() => void run()}>{tool.id === "qada" ? t("Save tracker", "حفظ المتتبع") : t("Calculate locally", "احسب محليًا")}</button>{tool.id === "riyal-symbol" && <button onClick={() => navigator.clipboard.writeText("\u20c1")}>{t("Copy symbol", "نسخ الرمز")}</button>}{qrImage && <a className="download-qr" href={qrImage} download="oddah-zatca-qr.png">{t("Download QR", "تنزيل رمز QR")}</a>}</div>
    {result && <section className="result"><div><span>{t("Result", "النتيجة")}</span><button onClick={() => copy(result)}>{t("Copy", "نسخ")}</button></div><pre className="output">{result}</pre>{qrImage && <img className="regional-qr" src={qrImage} alt={t("Generated invoice QR", "رمز فاتورة مولّد")} />}</section>}
  </section>;
}
export default App;
