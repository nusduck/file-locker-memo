# Subpath readiness report — 2026-03-11

## Status
Ready at the application layer for deployment under `/kits`, with root-path mode still supported by default.

## What changed
- Added configurable base-path support in `src/app.js` via `BASE_PATH` (or `createApp({ basePath })`).
- Normalized the configured prefix so values like `/kits/` resolve cleanly to `/kits`.
- Mounted the entire app (index, static assets, vendor assets, auth routes, API routes) under the configured base path instead of assuming `/`.
- Added a root redirect to the configured base path when base-path mode is enabled.
- Injected runtime app config into `index.html` so the browser knows the active base path.
- Updated `public/app.js` so client-side fetches and file download links are generated through base-path-aware helpers.
- Scoped the auth cookie path to the configured base path so `/kits` deployments do not rely on root-scoped cookies.
- Updated README and deployment docs to document base-path configuration and usage.

## How base path is configured
Use environment variable `BASE_PATH`:

```env
APP_PASSWORD=replace-me
PORT=3000
BASE_PATH=/kits
```

Behavior:
- `BASE_PATH=` or omitted → app runs at `/`
- `BASE_PATH=/kits` → app runs at `/kits`
- trailing slash is tolerated and normalized (`/kits/` becomes `/kits`)

## What was tested
Automated test coverage was updated in `test/api.test.js`.

Verified:
- root-path mode still works for auth + protected APIs
- base-path mode redirects `/` → `/kits/`
- `/kits/` serves HTML successfully
- rendered HTML points static/vendor assets to `/kits/...`
- auth works at `/kits/api/auth/login`
- auth cookie is scoped with `Path=/kits`
- protected APIs work at `/kits/api/...`
- static asset delivery works at `/kits/static/...`

Command used:

```bash
npm test
```

## Readiness verdict
Yes — app-side `/kits` readiness is achieved.

Remaining deployment work is infra-side only (reverse proxy configuration, TLS, public hardening), not application-path handling.
