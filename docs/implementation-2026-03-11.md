# Implementation — 2026-03-11

## Scope
Focused UI/UX and front-end reliability fixes for the four reported issues in `file-locker-memo`.

## What changed

### 1) Notes/snippets list card time overlap / redundancy
- Reworked note and snippet list cards in `public/app.js` to use a compact metadata layout.
- Kept the relative time as the top-level quick-scan signal.
- Moved absolute timestamp into a lower-priority stacked metadata row.
- Added stacked card/title metadata styles in `public/styles.css` to prevent crowding, especially on narrow widths.

### 2) Stop previewing long content in list cards
- Removed body excerpt rendering from both notes and snippets list cards.
- Replaced it with concise structural metadata:
  - notes: absolute updated timestamp + line count / empty state
  - snippets: absolute updated timestamp + line count / empty state
- This keeps the list scannable without dumping content previews into the left rail.

### 3) Fix broken snippet highlighting (`hljs` root cause)
- Removed the runtime dependence on CDN-hosted highlight assets in `public/index.html`.
- Added local static vendor assets under `public/vendor/`:
  - `public/vendor/highlight/...`
  - `public/vendor/marked/...`
- Added `public/vendor/highlight.mjs`, which imports Highlight.js ESM modules locally, registers common languages, exposes `window.hljs`, and emits `hljs-ready`.
- Updated `renderSnippetPreview()` in `public/app.js` to:
  - use `window.hljs` explicitly
  - fail safely to plain text if the highlighter is not ready yet
  - re-render automatically when `hljs-ready` fires
- Result: highlighting no longer depends on external CDN availability, and the `Can't find variable: hljs` failure mode is removed.

### 4) Make pending upload state much more obvious
- Added explicit pending-upload UI state in `public/app.js`:
  - upload button disables until files are selected
  - upload button label changes to `Upload N file(s)`
  - file status text announces selected files as waiting to upload
  - save-state pill switches to `Pending upload`
- Reworked the selected-file panel into a prominent pending state summary:
  - count of files ready
  - visible `Pending upload` badge
  - one pill per selected filename
- Added `dropzone--pending` and related styling in `public/styles.css` to visually highlight that files are staged but not yet uploaded.

## Files changed
- `public/index.html`
- `public/app.js`
- `public/styles.css`
- `public/vendor/highlight.mjs`
- `public/vendor/highlight/es/core.js`
- `public/vendor/highlight/es/languages/*.js`
- `public/vendor/highlight/styles/github-dark.min.css`
- `public/vendor/marked/lib/marked.umd.js`
- `src/app.js`

## Notes
- `src/app.js` still includes `/vendor/*` static routes from the initial attempt, but the final working implementation serves the browser assets from `public/vendor/` via the existing `/static` route.
- No long-running app service was left running after validation.
