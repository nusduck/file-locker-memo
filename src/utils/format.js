const path = require('path');

function now() {
  return new Date().toISOString();
}

function makeExcerpt(value, max = 160) {
  const clean = String(value || '').replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

function normalizeLanguage(value) {
  const normalized = String(value || '').trim().toLowerCase();
  return normalized || null;
}

function getFileExtension(filename) {
  const ext = path.extname(String(filename || '')).replace('.', '').toLowerCase();
  return ext || null;
}

function isoOrNull(value) {
  return value ? new Date(value).toISOString() : null;
}

module.exports = {
  now,
  makeExcerpt,
  normalizeLanguage,
  getFileExtension,
  isoOrNull,
};
