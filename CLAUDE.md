# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

"Oddah" (عدة) — a bilingual (English/Arabic, RTL-aware) PWA of private, client-side browser tools (image, PDF, JSON/CSV, hashing, QR, etc.). Everything runs locally in the browser; there is no backend. The package is named `jellykit-rea`. README.md is just the stock Vite template text.

## Commands

- `npm run dev` — Vite dev server
- `npm run build` — `tsc -b && vite build` (output in `dist/`)
- `npm run lint` — Oxlint (config in `.oxlintrc.json`)
- `npm run preview` — serve the built `dist/`

There is no test framework configured.

## Architecture

The whole UI lives in [src/App.tsx](src/App.tsx) (~840 lines), in three parts:

1. **Registry** — the `categories` tuple and `tools: Tool[]` array at the top. Each tool has `id`, `category`, `name`/`ar` (English/Arabic names), `description`, and a `kind`.
2. **`App`** — the shell: language (`en`/`ar`, sets `dir` on the root), dark mode, search, category filter, and favorites. Favorites persist in `localStorage` under `oddah-favs`. Bilingual strings are inline via `t(en, ar)` helpers rather than an i18n library.
3. **`ToolPanel`** — a single component that renders every tool. Behavior is dispatched on `tool.kind` in three places that must stay in sync: the action handler (`if (tool.kind === "...")` chain, around L558–622), the `labels` map for the run-button text, and the JSX branches that pick each tool's UI (L652+). `needsFile` lists the kinds that show a file input. To add a tool: add a registry entry, then handle its `kind` in all of those places.

Heavy lifting uses browser APIs and three libraries: `pdf-lib` (PDF merge), `jszip` (zip), `qrcode` (QR; typed in [src/qrcode.d.ts](src/qrcode.d.ts)). The `download()` helper creates a Blob link; hashing uses `crypto.subtle`.

## PWA

[public/sw.js](public/sw.js) is a hand-written cache-first service worker (cache name `oddah-v2`), registered in [src/main.tsx](src/main.tsx) on `load`. Because it is cache-first, bump the `CACHE` name when shipping changes or users will keep stale assets. All paths are relative (`base: './'` in `vite.config.ts`; the SW registers via `import.meta.env.BASE_URL`), so it works on GitHub Pages subpaths. `.github/workflows/deploy.yml` builds and deploys to Pages on push to `main`.

## Notes

- `dist/` is committed-looking build output present in the tree; don't edit it by hand.
- TypeScript is v7 (`typescript ~7.0.2`) with Vite 8; config is split into `tsconfig.app.json` / `tsconfig.node.json`.
- `safeEval` (calculator) uses `Function` after stripping non-math characters; keep that whitelist if modifying it.
