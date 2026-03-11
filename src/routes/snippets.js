const express = require('express');
const { sendData, sendError } = require('../utils/http');
const { now, makeExcerpt } = require('../utils/format');
const { validateSnippetInput } = require('../utils/validation');

function shapeSnippet(snippet) {
  return {
    ...snippet,
    language: snippet.language || null,
    excerpt: makeExcerpt(snippet.content),
  };
}

function createSnippetsRouter({ db, nanoid, requireAuth }) {
  const router = express.Router();
  router.use(requireAuth);

  router.get('/', (req, res) => {
    const q = String(req.query.q || '').trim();
    const like = `%${q}%`;
    const rows = q
      ? db.prepare("SELECT * FROM snippets WHERE title LIKE ? OR content LIKE ? OR COALESCE(language, '') LIKE ? ORDER BY updatedAt DESC").all(like, like, like)
      : db.prepare('SELECT * FROM snippets ORDER BY updatedAt DESC').all();
    return sendData(res, rows.map(shapeSnippet), { total: rows.length, query: q || null });
  });

  router.post('/', (req, res) => {
    const validation = validateSnippetInput(req.body);
    if (!validation.ok) return sendError(res, 400, 'VALIDATION_ERROR', validation.message);
    const timestamp = now();
    const snippet = { id: nanoid(), ...validation.value, createdAt: timestamp, updatedAt: timestamp };
    db.prepare('INSERT INTO snippets (id, title, content, language, createdAt, updatedAt) VALUES (@id, @title, @content, @language, @createdAt, @updatedAt)').run(snippet);
    return sendData(res, shapeSnippet(snippet));
  });

  router.put('/:id', (req, res) => {
    const validation = validateSnippetInput(req.body);
    if (!validation.ok) return sendError(res, 400, 'VALIDATION_ERROR', validation.message);
    const updatedAt = now();
    const result = db.prepare('UPDATE snippets SET title = ?, content = ?, language = ?, updatedAt = ? WHERE id = ?').run(validation.value.title, validation.value.content, validation.value.language, updatedAt, req.params.id);
    if (!result.changes) return sendError(res, 404, 'SNIPPET_NOT_FOUND', 'That snippet no longer exists.');
    const snippet = db.prepare('SELECT * FROM snippets WHERE id = ?').get(req.params.id);
    return sendData(res, shapeSnippet(snippet));
  });

  router.delete('/:id', (req, res) => {
    const result = db.prepare('DELETE FROM snippets WHERE id = ?').run(req.params.id);
    if (!result.changes) return sendError(res, 404, 'SNIPPET_NOT_FOUND', 'That snippet no longer exists.');
    return sendData(res, { id: req.params.id, deleted: true });
  });

  return router;
}

module.exports = {
  createSnippetsRouter,
  shapeSnippet,
};
