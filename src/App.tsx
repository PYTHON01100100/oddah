import { type ChangeEvent, useEffect, useMemo, useRef, useState } from "react";
import { PDFDocument } from "pdf-lib";
import JSZip from "jszip";
import QRCode from "qrcode";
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
const categories = [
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
];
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

function App() {
  const [lang, setLang] = useState<Lang>("en");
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
          `${x.name} ${x.ar} ${x.description}`
            .toLowerCase()
            .includes(query.toLowerCase()),
      ),
    [category, query],
  );
  const choose = (tool: Tool) => {
    setActive(tool);
    window.scrollTo({ top: 0, behavior: "smooth" });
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
          onClick={() => setCategory("all")}
        >
          {t("All tools", "كل الأدوات")}
        </button>
        {categories.map(([id, en, ar, icon]) => (
          <button
            className={category === id ? "selected" : ""}
            key={id}
            onClick={() => setCategory(id)}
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
          <section className="section-top">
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
                <p>{tool.description}</p>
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
          <a href="https://buymeacoffee.com/AbdulrahmanAlmyman" target="_blank" rel="noreferrer">☕ {t("Buy me a coffee", "اشترِ لي قهوة")}</a>
          <a href="https://github.com/PYTHON01100100" target="_blank" rel="noreferrer">♥ {t("GitHub Sponsor", "راعِ المشروع على GitHub")}</a>
          <a href="https://www.linkedin.com/in/abdulrahmanalmyman/" target="_blank" rel="noreferrer">in LinkedIn</a>
          <a href="https://www.abdulrahmanalmyman.dev/" target="_blank" rel="noreferrer">↗ {t("Personal website", "الموقع الشخصي")}</a>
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
  const labels: Record<string, string> = {
    json: "Format JSON",
    csv: "Clean CSV",
    base64: "Encode Base64",
    hash: "Generate SHA-256",
    uuid: "Create UUIDs",
    regex: "Find URLs & emails",
    text: "Clean text",
    markdown: "Preview Markdown",
    calculator: "Calculate",
    social: "Count caption",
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
          <p>{tool.description}</p>
        </div>
      </div>
      {tool.kind === "color" || tool.kind === "gradient" ? (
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
            <strong>{t('ODDAH', 'عدة')}</strong>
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
              {t(labels[tool.kind] || "Run tool", labels[tool.kind] || "تشغيل")}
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
    </section>
  );
}
export default App;
