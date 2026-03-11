const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

function initDb({ dbPath, uploadsDir }) {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  fs.mkdirSync(uploadsDir, { recursive: true });

  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');

  db.exec(`
    CREATE TABLE IF NOT EXISTS notes (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      content TEXT NOT NULL DEFAULT '',
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS snippets (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      language TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS file_items (
      id TEXT PRIMARY KEY,
      originalName TEXT NOT NULL,
      storedName TEXT NOT NULL,
      mimeType TEXT,
      sizeBytes INTEGER NOT NULL,
      storagePath TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      extension TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_notes_updatedAt ON notes(updatedAt DESC);
    CREATE INDEX IF NOT EXISTS idx_snippets_updatedAt ON snippets(updatedAt DESC);
    CREATE INDEX IF NOT EXISTS idx_files_createdAt ON file_items(createdAt DESC);
  `);

  const columns = db.prepare('PRAGMA table_info(file_items)').all();
  const hasExtension = columns.some((column) => column.name === 'extension');
  if (!hasExtension) {
    db.exec('ALTER TABLE file_items ADD COLUMN extension TEXT');
  }

  return db;
}

module.exports = {
  initDb,
};
