# Oddah (عدة)

[العربية](README.ar.md) · English

A collection of private browser tools: images, PDF, JSON/CSV, hashing, QR codes, passwords, colors, invoices and more.

> Inspired by [jellykit.site](https://jellykit.site/) and [issam.si/en/toolkit](https://issam.si/en/toolkit).

## Client-side only

Oddah is a **100% client-side** project. There is no backend, no database and no uploads. Your files and text are processed in your browser and never leave your device. Because it builds to static files, it can be hosted on any static host (GitHub Pages, Netlify, Vercel, Cloudflare Pages, etc.).

## Features

- Bilingual interface: English and Arabic, with full RTL support
- Dark and light themes
- Search, categories and favorites (saved in `localStorage`)
- Installable PWA with offline support (service worker)
- Tools across 12 categories: Images, PDF, Data, Developer, Text, Design, Files, Utilities, Business, Social, Security, Media

## Tech stack

React 19, TypeScript, Vite, Oxlint, `pdf-lib`, `jszip`, `qrcode`.

## Getting started

```bash
npm install
npm run dev       # start the dev server
npm run build     # type-check and build to dist/
npm run preview   # preview the production build
npm run lint      # run Oxlint
```

## Hosting

Run `npm run build` and deploy the `dist/` folder to any static host. All paths are relative (`base: './'`), so it works from a domain root or a subpath such as GitHub Pages (`/oddah/`).

**GitHub Pages:** set Settings → Pages → Source to *GitHub Actions*. The workflow in `.github/workflows/deploy.yml` builds and deploys on every push to `main`.

When you ship changes, bump the `CACHE` name in `public/sw.js`. The service worker is cache-first, so users would otherwise keep stale assets.

## Contributing & support

See [CONTRIBUTING.md](CONTRIBUTING.md) to contribute and [SPONSOR.md](SPONSOR.md) to support the project (☕ [Buy me a coffee](https://buymeacoffee.com/AbdulrahmanAlmyman)).

## Credits

Inspired by [jellykit.site](https://jellykit.site/) and [issam.si/en/toolkit](https://issam.si/en/toolkit).
