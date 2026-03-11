const express = require('express');
const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');
const multer = require('multer');
const mime = require('mime-types');
const { sendData, sendError } = require('../utils/http');
const { now, getFileExtension } = require('../utils/format');
const { LIMITS } = require('../utils/validation');

function shapeFile(file) {
  return {
    ...file,
    extension: file.extension || getFileExtension(file.originalName),
  };
}

function createFilesRouter({ db, nanoid, requireAuth, uploadsDir }) {
  const router = express.Router();

  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadsDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '');
      cb(null, `${Date.now()}-${nanoid()}${ext}`);
    },
  });

  const upload = multer({
    storage,
    limits: { fileSize: LIMITS.fileSize, files: LIMITS.filesPerUpload },
  });

  router.use(requireAuth);

  router.get('/', (_req, res) => {
    const rows = db.prepare('SELECT * FROM file_items ORDER BY createdAt DESC').all();
    return sendData(res, rows.map(shapeFile), { total: rows.length });
  });

  router.post('/', upload.array('files', LIMITS.filesPerUpload), (req, res) => {
    const files = req.files || [];
    if (!files.length) return sendError(res, 400, 'VALIDATION_ERROR', 'Choose at least one file to upload.');

    const created = [];
    const insert = db.prepare('INSERT INTO file_items (id, originalName, storedName, mimeType, sizeBytes, storagePath, createdAt, extension) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');

    try {
      for (const file of files) {
        const row = {
          id: nanoid(),
          originalName: file.originalname,
          storedName: file.filename,
          mimeType: file.mimetype || mime.lookup(file.originalname) || 'application/octet-stream',
          sizeBytes: file.size,
          storagePath: file.path,
          createdAt: now(),
          extension: getFileExtension(file.originalname),
        };
        insert.run(row.id, row.originalName, row.storedName, row.mimeType, row.sizeBytes, row.storagePath, row.createdAt, row.extension);
        created.push(row);
      }
      return sendData(res, created.map(shapeFile), { uploaded: created.length });
    } catch (error) {
      for (const file of files) {
        if (file.path && fs.existsSync(file.path)) {
          fs.rmSync(file.path, { force: true });
        }
      }
      return sendError(res, 500, 'FILE_UPLOAD_FAILED', 'The files could not be saved.', { reason: error.message });
    }
  });

  router.get('/:id/download', (req, res) => {
    const file = db.prepare('SELECT * FROM file_items WHERE id = ?').get(req.params.id);
    if (!file) return sendError(res, 404, 'FILE_NOT_FOUND', 'That file no longer exists.');

    const absolutePath = path.resolve(file.storagePath);
    if (!fs.existsSync(absolutePath)) {
      return sendError(res, 404, 'FILE_ASSET_MISSING', 'The stored file asset could not be found.');
    }

    res.setHeader('Content-Type', file.mimeType || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(file.originalName)}"`);

    const stream = fs.createReadStream(absolutePath);
    stream.on('error', (error) => {
      if (res.headersSent) {
        console.error('Download stream failed after headers were sent', error);
        return;
      }
      return sendError(res, 500, 'FILE_DOWNLOAD_FAILED', 'The file could not be downloaded.', { reason: error.message });
    });

    return stream.pipe(res);
  });

  router.delete('/:id', async (req, res) => {
    const file = db.prepare('SELECT * FROM file_items WHERE id = ?').get(req.params.id);
    if (!file) return sendError(res, 404, 'FILE_NOT_FOUND', 'That file no longer exists.');

    db.prepare('DELETE FROM file_items WHERE id = ?').run(req.params.id);
    try {
      await fsp.rm(file.storagePath, { force: true });
      return sendData(res, { id: req.params.id, deleted: true });
    } catch (error) {
      console.error('Failed to delete file asset', error);
      return sendError(res, 500, 'FILE_DELETE_FAILED', 'The file record was removed, but the stored asset could not be deleted.', {
        id: req.params.id,
      });
    }
  });

  router.use((error, _req, res, _next) => {
    if (error instanceof multer.MulterError) {
      return sendError(res, 400, 'UPLOAD_LIMIT', error.message);
    }
    return sendError(res, 500, 'UPLOAD_ERROR', error.message || 'Upload failed.');
  });

  return router;
}

module.exports = {
  createFilesRouter,
  shapeFile,
};
