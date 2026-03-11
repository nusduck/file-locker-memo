const express = require('express');
const { sendData, sendError } = require('../utils/http');
const { shapeNote } = require('./notes');
const { shapeSnippet } = require('./snippets');
const { shapeFile } = require('./files');
const { validateSearchQuery } = require('../utils/validation');

function createSearchRouter({ db, requireAuth }) {
  const router = express.Router();
  router.use(requireAuth);

  router.get('/', (req, res) => {
    const validation = validateSearchQuery(req.query);
    if (!validation.ok) return sendError(res, 400, 'VALIDATION_ERROR', validation.message);
    const q = validation.value;
    if (!q) {
      return sendData(res, { notes: [], snippets: [], files: [] }, { total: 0, query: null });
    }

    const like = `%${q}%`;
    const notes = db.prepare('SELECT * FROM notes WHERE title LIKE ? OR content LIKE ? ORDER BY updatedAt DESC LIMIT 20').all(like, like).map(shapeNote);
    const snippets = db.prepare("SELECT * FROM snippets WHERE title LIKE ? OR content LIKE ? OR COALESCE(language, '') LIKE ? ORDER BY updatedAt DESC LIMIT 20").all(like, like, like).map(shapeSnippet);
    const files = db.prepare('SELECT * FROM file_items WHERE originalName LIKE ? ORDER BY createdAt DESC LIMIT 20').all(like).map(shapeFile);

    return sendData(res, { notes, snippets, files }, { total: notes.length + snippets.length + files.length, query: q });
  });

  return router;
}

module.exports = {
  createSearchRouter,
};
