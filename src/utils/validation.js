const { normalizeLanguage } = require('./format');

const LIMITS = {
  title: 160,
  noteContent: 50000,
  snippetContent: 100000,
  search: 120,
  filesPerUpload: 20,
  fileSize: 1024 * 1024 * 200,
};

function trimString(value) {
  return String(value || '').trim();
}

function validateNoteInput(body) {
  const title = trimString(body.title);
  const content = String(body.content || '');
  if (!title) return { ok: false, message: 'Title is required.' };
  if (title.length > LIMITS.title) return { ok: false, message: 'Title must be 160 characters or fewer.' };
  if (content.length > LIMITS.noteContent) return { ok: false, message: 'Note content is too long.' };
  return { ok: true, value: { title, content } };
}

function validateSnippetInput(body) {
  const title = trimString(body.title);
  const content = String(body.content || '');
  const language = normalizeLanguage(body.language);
  if (!title) return { ok: false, message: 'Title is required.' };
  if (!content.trim()) return { ok: false, message: 'Snippet content is required.' };
  if (title.length > LIMITS.title) return { ok: false, message: 'Title must be 160 characters or fewer.' };
  if (content.length > LIMITS.snippetContent) return { ok: false, message: 'Snippet content is too long.' };
  return { ok: true, value: { title, content, language } };
}

function validateSearchQuery(query) {
  const q = trimString(query.q);
  if (q.length > LIMITS.search) return { ok: false, message: 'Search query is too long.' };
  return { ok: true, value: q };
}

module.exports = {
  LIMITS,
  trimString,
  validateNoteInput,
  validateSnippetInput,
  validateSearchQuery,
};
