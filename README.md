# File Locker Memo

A local-first workspace for private notes, code snippets, and files.

## V2 highlights
- tab-based workspace with Notes, Snippets, and Files as first-class flows
- calmer product-style UI with stronger hierarchy, spacing, and metadata treatment
- global search across notes, snippets, and files
- better empty, loading, save, upload, error, and delete-confirmation states
- normalized API envelopes: success responses return `{ data, meta? }`
- modular Express backend with isolated auth, resource routes, validation, and DB bootstrap
- migration-safe SQLite schema update for file extensions and timestamp indexes
- lightweight automated API coverage for auth and core CRUD/search behavior

## Features
- shared-password auth gate
- notes CRUD with markdown preview
- snippets CRUD with syntax highlighting and one-click copy
- file upload, list, download, and delete
- SQLite metadata storage
- local disk file persistence in `data/uploads`
- responsive browser UI

## Run locally
1. Copy env file:
   - `cp .env.example .env`
2. Set a password in `.env`:
   - `APP_PASSWORD=your-password`
3. Optional: set a base path when serving behind a subpath:
   - `BASE_PATH=/kits`
4. Install deps:
   - `npm install`
5. Start the app:
   - `npm start`
6. Open:
   - root deployment: `http://localhost:3000`
   - subpath deployment: `http://localhost:3000/kits`

## Base path / subpath deployment
The app now supports running either at the domain root or under a subpath such as `/kits`.

Configuration:
- default/root mode: omit `BASE_PATH` or set it to an empty string
- subpath mode: set `BASE_PATH=/kits`

What the app handles automatically when `BASE_PATH` is set:
- HTML asset URLs (`/static/...`, `/vendor/...`)
- client-side API requests
- file download links
- auth cookie path scoping
- Express route mounting under the configured prefix

Example:
```env
APP_PASSWORD=replace-me
PORT=3000
BASE_PATH=/kits
```

## Test
- `npm test`
- includes a regression test that boots the app at `/kits` and verifies index rendering, static assets, auth, cookie path, and protected API access

## API shape
Protected resource endpoints now return:
- success: `{ data, meta? }`
- error: `{ error: { code, message, details? } }`

Main endpoints:
- `GET /api/auth/status`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET|POST|PUT|DELETE /api/notes`
- `GET|POST|PUT|DELETE /api/snippets`
- `GET|POST|DELETE /api/files`
- `GET /api/files/:id/download`
- `GET /api/search?q=...`

## Data
- SQLite DB: `data/app.db`
- Uploaded files: `data/uploads/`

## Upgrade notes
V2 uses additive schema changes only. Existing notes, snippets, and file rows remain compatible. On startup, the app ensures indexes exist and adds the optional `extension` column for files when missing.
