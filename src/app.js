require('dotenv').config();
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

function createApp(options = {}) {
  const rootDir = options.rootDir || path.resolve(__dirname, '..');
  const dataDir = options.dataDir || path.join(rootDir, 'data');
  const uploadsDir = options.uploadsDir || path.join(dataDir, 'uploads');
  const dbPath = options.dbPath || path.join(dataDir, 'app.db');
  const port = Number(options.port || process.env.PORT || 3000);
  const sessionCookie = options.sessionCookie || 'file_locker_session';
  const appPassword = options.appPassword || process.env.APP_PASSWORD || 'changeme';
  const nanoid = customAlphabet('1234567890abcdefghijklmnopqrstuvwxyz', 12);

  const db = initDb({ dbPath, uploadsDir });
  const auth = createAuth({ sessionCookie, appPassword, cookieSecure: false });
  const app = express();

  app.locals.db = db;
  app.locals.port = port;

  app.use(cookieParser());
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use('/static', express.static(path.join(rootDir, 'public')));
  app.use('/vendor/highlight', express.static(path.join(rootDir, 'node_modules', 'highlight.js')));
  app.use('/vendor/marked', express.static(path.join(rootDir, 'node_modules', 'marked')));

  app.get('/', (_req, res, next) => {
    const indexPath = path.resolve(rootDir, 'public', 'index.html');
    try {
      const html = require('fs').readFileSync(indexPath, 'utf8');
      return res.type('html').send(html);
    } catch (error) {
      return next(error);
    }
  });

  app.get('/api/auth/status', auth.status);
  app.post('/api/auth/login', auth.login);
  app.post('/api/auth/logout', auth.logout);

  app.use('/api/notes', createNotesRouter({ db, nanoid, requireAuth: auth.requireAuth }));
  app.use('/api/snippets', createSnippetsRouter({ db, nanoid, requireAuth: auth.requireAuth }));
  app.use('/api/files', createFilesRouter({ db, nanoid, requireAuth: auth.requireAuth, uploadsDir }));
  app.use('/api/search', createSearchRouter({ db, requireAuth: auth.requireAuth }));

  app.use((error, _req, res, _next) => {
    console.error(error);
    return sendError(res, 500, 'SERVER_ERROR', error.message || 'Something went wrong.');
  });

  return { app, db, port };
}

module.exports = {
  createApp,
};
