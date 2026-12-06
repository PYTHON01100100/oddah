# Contributing to Oddah (عدة)

[العربية](#المساهمة-في-عدة) · English

Thanks for helping! Oddah is a **100% client-side** project: no backend, no uploads, no tracking. Contributions must keep it that way.

## Ground rules

- Everything runs in the browser. Don't add servers, analytics or network calls that send user data anywhere.
- Every user-facing string needs **English and Arabic**, and layouts must work in RTL.
- Keep the app working from a subpath (GitHub Pages): use relative paths, never `/something`.

## Setup

```bash
npm install
npm run dev     # dev server
npm run lint    # Oxlint
npm run build   # type-check + production build
```

Please run `npm run lint` and `npm run build` before opening a pull request.

## Adding a tool

The UI lives in `src/App.tsx`. To add a tool:

1. Add an entry to the `tools` array (`id`, `category`, `icon`, `name`, `ar`, `description`, `kind`).
2. Handle its `kind` in `ToolPanel`: the action handler, the `labels` map and the JSX branch for its UI.
3. If it needs a file input, add its `kind` to `needsFile`.

See [AGENDA.MD](AGENDA.MD) for planned tools you can pick up.

## Pull requests

1. Fork the repo and create a branch from `main`.
2. Keep changes focused; describe what and why.
3. If you change cached assets, bump the `CACHE` name in `public/sw.js`.

Ideas and bugs: open an issue.

---

<div dir="rtl">

## المساهمة في عدة

«عدة» مشروع **يعمل بالكامل على جهة العميل**: بلا خادم ولا رفع ملفات ولا تتبع. يجب أن تحافظ المساهمات على ذلك.

### قواعد أساسية

- كل شيء يعمل داخل المتصفح. لا تضف خوادم أو تحليلات أو طلبات شبكة ترسل بيانات المستخدم.
- كل نص ظاهر للمستخدم يجب أن يكون **بالعربية والإنجليزية**، وأن تعمل الواجهة بشكل سليم في RTL.
- يجب أن يعمل التطبيق من مسار فرعي (GitHub Pages): استخدم مسارات نسبية دائمًا.

### التجهيز

```bash
npm install
npm run dev     # خادم التطوير
npm run lint    # Oxlint
npm run build   # فحص الأنواع والبناء
```

شغّل `npm run lint` و`npm run build` قبل فتح Pull Request.

### إضافة أداة

الواجهة في `src/App.tsx`:

1. أضف عنصرًا إلى مصفوفة `tools`.
2. عالج الـ `kind` الخاص بها في `ToolPanel` (معالج الإجراء و`labels` وواجهة JSX).
3. إن احتاجت ملفًا، أضف الـ `kind` إلى `needsFile`.

راجع [AGENDA.MD](AGENDA.MD) للأدوات المخطط لها.

### طلبات الدمج

1. انسخ المستودع (Fork) وأنشئ فرعًا من `main`.
2. اجعل التغييرات مركزة واشرح ماذا ولماذا.
3. عند تغيير ملفات مخزنة مؤقتًا، غيّر اسم `CACHE` في `public/sw.js`.

للأفكار والأخطاء: افتح Issue.

</div>
