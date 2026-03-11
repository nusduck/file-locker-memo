const express = require('express');
const { sendData, sendError } = require('../utils/http');
const { now, makeExcerpt } = require('../utils/format');
const { validateNoteInput } = require('../utils/validation');

function shapeNote(note) {
  return {
    ...note,
    excerpt: makeExcerpt(note.content),
  };
}

function createNotesRouter({ db, nanoid, requireAuth }) {
  const router = express.Router();
  router.use(requireAuth);

  router.get('/', (req, res) => {
    const q = String(req.query.q || '').trim();
    const like = `%${q}%`;
    const rows = q
      ? db.prepare('SELECT * FROM notes WHERE title LIKE ? OR content LIKE ? ORDER BY updatedAt DESC').all(like, like)
      : db.prepare('SELECT * FROM notes ORDER BY updatedAt DESC').all();
    return sendData(res, rows.map(shapeNote), { total: rows.length, query: q || null });
  });

  router.post('/', (req, res) => {
    const validation = validateNoteInput(req.body);
    if (!validation.ok) return sendError(res, 400, 'VALIDATION_ERROR', validation.message);
    const timestamp = now();
    const note = { id: nanoid(), ...validation.value, createdAt: timestamp, updatedAt: timestamp };
    db.prepare('INSERT INTO notes (id, title, content, createdAt, updatedAt) VALUES (@id, @title, @content, @createdAt, @updatedAt)').run(note);
    return sendData(res, shapeNote(note));
  });

  router.put('/:id', (req, res) => {
    const validation = validateNoteInput(req.body);
    if (!validation.ok) return sendError(res, 400, 'VALIDATION_ERROR', validation.message);
    const updatedAt = now();
    const result = db.prepare('UPDATE notes SET title = ?, content = ?, updatedAt = ? WHERE id = ?').run(validation.value.title, validation.value.content, updatedAt, req.params.id);
    if (!result.changes) return sendError(res, 404, 'NOTE_NOT_FOUND', 'That note no longer exists.');
    const note = db.prepare('SELECT * FROM notes WHERE id = ?').get(req.params.id);
    return sendData(res, shapeNote(note));
  });

  router.delete('/:id', (req, res) => {
    const result = db.prepare('DELETE FROM notes WHERE id = ?').run(req.params.id);
    if (!result.changes) return sendError(res, 404, 'NOTE_NOT_FOUND', 'That note no longer exists.');
    return sendData(res, { id: req.params.id, deleted: true });
  });

  return router;
}

module.exports = {
  createNotesRouter,
  shapeNote,
};
