# Uddah (عُدّة) Project Roadmap - AGENDA.md

An all-in-one digital toolkit that runs entirely inside the user's browser (Client-Side) to ensure maximum privacy and speed, without uploading any files or data to external servers.

---

## Core Principles
- **Zero-Server Privacy:** All operations and calculations run locally on the user's device.
- **Offline-First:** Full PWA support to work offline after the initial load.
- **Tailored for Arabic Users:** Native RTL support designed to solve daily local and technical challenges.

---

## 1. Islamic & Daily Utilities (Local Device Sensors Only)
- [ ] **Holy Quran Reader:** Fast, local Quran browsing with instant search and bookmarking saved directly in the browser (`LocalStorage`).
- [ ] **Morning/Evening Adhkar & Supplications:** Interactive Tasbih counter alongside authentic Adhkar and Duas working completely offline.
- [ ] **Qibla Direction Finder (Local Compass):** Accurate Qibla angle calculation using local GPS coordinates and the mobile compass (`DeviceOrientation API`) without transmitting location data anywhere.

---

## 2. Arabic Text & Language Tools
- [ ] **Diacritics Remover & Cleaner (Tashkeel):** Strip or clean Arabic vowel marks (Harakat) from text with a single click.
- [ ] **Arabic Text Fixer (Reversed/Disconnected Letters):** Convert broken, reversed, or disconnected Arabic text (common in legacy design software and games) into proper, copyable text.
- [ ] **Arabic Text Normalizer:** Unify Arabic characters (أ/إ/آ ➔ ا, ى ➔ ي, ة ➔ ه) to clean text datasets for programming and AI models.
- [ ] **Numeral Converter (Eastern Arabic ⇄ Western Arabic):** Batch replace digits (`123` ⇄ `١٢٣`) across long texts and tables.

---

## 3. Developer & Data Tools
- [ ] **Bidirectional Text Fixer (RTL/LTR):** Inject hidden Unicode Bidi control characters to properly align mixed Arabic/English text (such as tweets and Markdown files) and prevent broken punctuation/brackets.
- [ ] **Arabic JSON/CSV Formatter:** Fix character encoding issues (`UTF-8 BOM`) so Arabic spreadsheets open cleanly in Excel without garbled symbols.
- [ ] **Arabic Mock Data Generator:** Generate realistic dummy Arabic names, phone numbers, addresses, and ID/CR numbers for software testing.

---

## 4. Document & Business Tools
- [ ] **Simplified Tax Invoice Generator (with QR):** Generate local PDF invoices containing an encoded QR code (`TLV Base64`) compliant with e-invoicing standards (e.g., ZATCA) without uploading client data.
- [ ] **Date Converter (Hijri ⇄ Gregorian) & Age Calculator:** Accurate date conversion and duration/age calculation in both calendars.
- [ ] **Official ID & Platform Image Resizer:** Ready-made templates to crop and compress personal photos and documents to match exact dimensions and file size (`KB`) limits required by government portals.
- [ ] **Sensitive Data Redactor (Blur/Mask):** Locally redact ID numbers, IBANs, or addresses from images and PDFs before sharing them on messaging apps.
