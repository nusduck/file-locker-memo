const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createApp } = require('../src/app');

function makeServer(options = {}) {
  const rootDir = path.resolve(__dirname, '..');
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'file-locker-memo-'));
  const { app, db } = createApp({
    rootDir,
    dataDir: path.join(tempDir, 'data'),
    uploadsDir: path.join(tempDir, 'data', 'uploads'),
    dbPath: path.join(tempDir, 'data', 'app.db'),
    appPassword: 'test-password',
    port: 0,
    ...options,
  });
  const server = app.listen(0);
  return { server, db, tempDir };
}

async function request(server, pathname, options = {}) {
  const address = server.address();
  const url = `http://127.0.0.1:${address.port}${pathname}`;
  return fetch(url, options);
}

test('auth flow and protected routes', async (t) => {
  const { server, db } = makeServer();
  t.after(() => {
    server.close();
    db.close();
  });

  let response = await request(server, '/api/notes');
  assert.equal(response.status, 401);

  response = await request(server, '/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: 'wrong' }),
  });
  assert.equal(response.status, 401);

  response = await request(server, '/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: 'test-password' }),
  });
  assert.equal(response.status, 200);
  const cookie = response.headers.get('set-cookie');
  assert.ok(cookie.includes('file_locker_session='));

  response = await request(server, '/api/notes', { headers: { Cookie: cookie } });
  assert.equal(response.status, 200);
});

test('note and snippet CRUD use normalized envelopes', async (t) => {
  const { server, db } = makeServer();
  t.after(() => {
    server.close();
    db.close();
  });

  const login = await request(server, '/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: 'test-password' }),
  });
  const cookie = login.headers.get('set-cookie');

  let response = await request(server, '/api/notes', {
    method: 'POST',
    headers: { Cookie: cookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Ship V2', content: 'notes content' }),
  });
  let payload = await response.json();
  assert.equal(response.status, 200);
  assert.equal(payload.data.title, 'Ship V2');
  assert.equal(payload.data.excerpt, 'notes content');

  response = await request(server, '/api/snippets', {
    method: 'POST',
    headers: { Cookie: cookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Deploy', content: 'npm start', language: 'BASH' }),
  });
  payload = await response.json();
  assert.equal(payload.data.language, 'bash');

  response = await request(server, '/api/search?q=Ship', { headers: { Cookie: cookie } });
  payload = await response.json();
  assert.equal(payload.data.notes.length, 1);

  response = await request(server, '/api/notes/bad-id', {
    method: 'DELETE',
    headers: { Cookie: cookie },
  });
  payload = await response.json();
  assert.equal(response.status, 404);
  assert.equal(payload.error.code, 'NOTE_NOT_FOUND');
});

test('serves app cleanly under a configured base path', async (t) => {
  const { server, db } = makeServer({ basePath: '/kits/' });
  t.after(() => {
    server.close();
    db.close();
  });

  const rootResponse = await request(server, '/', { redirect: 'manual' });
  assert.equal(rootResponse.status, 302);
  assert.equal(rootResponse.headers.get('location'), '/kits/');

  const indexResponse = await request(server, '/kits/');
  assert.equal(indexResponse.status, 200);
  const html = await indexResponse.text();
  assert.match(html, /window\.__APP_CONFIG__ = \{"basePath":"\/kits"\}/);
  assert.match(html, /href="\/kits\/static\/favicon\.svg"/);
  assert.match(html, /src="\/kits\/static\/app\.js"/);
  assert.match(html, /href="\/kits\/vendor\/highlight\/styles\/github-dark\.min\.css"/);
  assert.match(html, /src="\/kits\/vendor\/marked\/lib\/marked\.umd\.js"/);
  assert.match(html, /src="\/kits\/static\/vendor\/highlight\.mjs"/);

  const login = await request(server, '/kits/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: 'test-password' }),
  });
  assert.equal(login.status, 200);
  const cookie = login.headers.get('set-cookie');
  assert.match(cookie, /Path=\/kits/);

  const notes = await request(server, '/kits/api/notes', { headers: { Cookie: cookie } });
  assert.equal(notes.status, 200);

  const staticAsset = await request(server, '/kits/static/styles.css');
  assert.equal(staticAsset.status, 200);
});
