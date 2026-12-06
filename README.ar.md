<div dir="rtl">

# عدة (Oddah)

العربية · [English](README.md)

مجموعة أدوات خاصة تعمل داخل المتصفح: الصور، ملفات PDF، JSON/CSV، التجزئة (Hash)، رموز QR، كلمات المرور، الألوان، الفواتير وغيرها.

> مستوحى من [jellykit.site](https://jellykit.site/) و[issam.si/en/toolkit](https://issam.si/en/toolkit).

## يعمل بالكامل على جهة العميل

مشروع «عدة» **يعمل 100% على جهة العميل (Client-side)**. لا يوجد خادم خلفي ولا قاعدة بيانات ولا رفع للملفات. تتم معالجة ملفاتك ونصوصك داخل المتصفح ولا تغادر جهازك أبدًا. وبما أن المشروع يُبنى إلى ملفات ثابتة، يمكن استضافته على أي استضافة ثابتة (GitHub Pages، Netlify، Vercel، Cloudflare Pages وغيرها).

## المميزات

- واجهة ثنائية اللغة: العربية والإنجليزية مع دعم كامل للاتجاه من اليمين إلى اليسار (RTL)
- وضع داكن وفاتح
- بحث وتصنيفات ومفضلة (تُحفظ في `localStorage`)
- تطبيق ويب تقدمي (PWA) قابل للتثبيت ويعمل بدون إنترنت (Service Worker)
- أدوات ضمن 12 تصنيفًا: الصور، PDF، البيانات، المطور، النصوص، التصميم، الملفات، الأدوات، الأعمال، التواصل، الأمان، الوسائط

## التقنيات المستخدمة

React 19 وTypeScript وVite وOxlint ومكتبات `pdf-lib` و`jszip` و`qrcode`.

## البدء

```bash
npm install
npm run dev       # تشغيل خادم التطوير
npm run build     # فحص الأنواع والبناء إلى مجلد dist/
npm run preview   # معاينة نسخة الإنتاج
npm run lint      # تشغيل Oxlint
```

## الاستضافة

نفّذ `npm run build` ثم ارفع مجلد `dist/` إلى أي استضافة ثابتة. جميع المسارات نسبية (`base: './'`)، لذا يعمل التطبيق من جذر النطاق أو من مسار فرعي مثل GitHub Pages (`/oddah/`).

**GitHub Pages:** من Settings ← Pages اجعل Source هو *GitHub Actions*. ملف `.github/workflows/deploy.yml` يبني المشروع وينشره عند كل push إلى `main`.

عند نشر أي تغييرات، غيّر اسم `CACHE` في `public/sw.js`. فالـ Service Worker يعتمد التخزين المؤقت أولًا، وبدون ذلك سيبقى المستخدمون على ملفات قديمة.

## المساهمة والدعم

راجع [CONTRIBUTING.md](CONTRIBUTING.md) للمساهمة و[SPONSOR.md](SPONSOR.md) لدعم المشروع (☕ [اشترِ لي قهوة](https://buymeacoffee.com/AbdulrahmanAlmyman)).

## شكر وتقدير

مستوحى من [jellykit.site](https://jellykit.site/) و[issam.si/en/toolkit](https://issam.si/en/toolkit).

</div>
