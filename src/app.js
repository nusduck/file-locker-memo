require('dotenv').config();
const fs = require('fs');
const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const { customAlphabet } = require('nanoid');
const { initDb } = require('./db');
const { createAuth } = require('./middleware/auth');
const { createNotesRouter } = require('./routes/notes');
const { createSnippetsRouter } = require('./routes/snippets');
const { createFilesRouter } = require('./routes/files');
const { createSearchRouter } = require('./routes/search');
const { sendError } = require('./utils/http');

function normalizeBasePath(value) {
  const raw = String(value || '').trim();
  if (!raw || raw === '/') return '';
  const withLeadingSlash = raw.startsWith('/') ? raw : `/${raw}`;
  return withLeadingSlash.replace(/\/+$/, '');
}

function prefixPath(basePath, pathname = '') {
  const normalizedPath = pathname.startsWith('/') ? pathname : `/${pathname}`;
  return basePath ? `${basePath}${normalizedPath}` : normalizedPath;
}

function renderIndexHtml({ rootDir, basePath }) {
  const indexPath = path.resolve(rootDir, 'public', 'index.html');
  const html = fs.readFileSync(indexPath, 'utf8');
  const configScript = `<script>window.__APP_CONFIG__ = ${JSON.stringify({ basePath })};</script>`;
  return html
    .replaceAll('href="/static/', `href="${prefixPath(basePath, '/static/')}`)
    .replaceAll('src="/static/', `src="${prefixPath(basePath, '/static/')}`)
    .replaceAll('href="/vendor/', `href="${prefixPath(basePath, '/vendor/')}`)
    .replaceAll('src="/vendor/', `src="${prefixPath(basePath, '/vendor/')}`)
    .replace('</head>', `  ${configScript}\n  </head>`);
}

function createApp(options = {}) {
  const rootDir = options.rootDir || path.resolve(__dirname, '..');
  const dataDir = options.dataDir || path.join(rootDir, 'data');
  const uploadsDir = options.uploadsDir || path.join(dataDir, 'uploads');
  const dbPath = options.dbPath || path.join(dataDir, 'app.db');
  const port = Number(options.port || process.env.PORT || 3000);
  const sessionCookie = options.sessionCookie || 'file_locker_session';
  const appPassword = options.appPassword || process.env.APP_PASSWORD || 'changeme';
  const basePath = normalizeBasePath(options.basePath ?? process.env.BASE_PATH ?? '');
  const nanoid = customAlphabet('1234567890abcdefghijklmnopqrstuvwxyz', 12);

  const db = initDb({ dbPath, uploadsDir });
  const auth = createAuth({
    sessionCookie,
    appPassword,
    cookieSecure: false,
    cookiePath: basePath || '/',
  });
  const app = express();
  const router = express.Router();

  app.locals.db = db;
  app.locals.port = port;
  app.locals.basePath = basePath;

  app.use(cookieParser());
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  router.use('/static', express.static(path.join(rootDir, 'public')));
  router.use('/vendor/highlight', express.static(path.join(rootDir, 'node_modules', 'highlight.js')));
  router.use('/vendor/marked', express.static(path.join(rootDir, 'node_modules', 'marked')));

  router.get('/', (_req, res, next) => {
    try {
      return res.type('html').send(renderIndexHtml({ rootDir, basePath }));
    } catch (error) {
      return next(error);
    }
  });

  router.get('/api/auth/status', auth.status);
  router.post('/api/auth/login', auth.login);
  router.post('/api/auth/logout', auth.logout);

  router.use('/api/notes', createNotesRouter({ db, nanoid, requireAuth: auth.requireAuth }));
  router.use('/api/snippets', createSnippetsRouter({ db, nanoid, requireAuth: auth.requireAuth }));
  router.use('/api/files', createFilesRouter({ db, nanoid, requireAuth: auth.requireAuth, uploadsDir }));
  router.use('/api/search', createSearchRouter({ db, requireAuth: auth.requireAuth }));

  app.use(basePath || '/', router);

  if (basePath) {
    app.get('/', (_req, res) => res.redirect(prefixPath(basePath, '/')));
  }

  app.use((error, _req, res, _next) => {
    console.error(error);
    return sendError(res, 500, 'SERVER_ERROR', error.message || 'Something went wrong.');
  });

  return { app, db, port, basePath, prefixPath: (pathname) => prefixPath(basePath, pathname) };
}

module.exports = {
  createApp,
  normalizeBasePath,
  prefixPath,
};
