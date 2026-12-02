import multer from 'multer';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { config } from '../config/index.js';
import { ApiError } from '../utils/helpers.js';

fs.mkdirSync(config.uploadDir, { recursive: true });

const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

export const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, config.uploadDir),
    // random file name: we never trust the name the user gave us
    filename: (req, file, cb) => cb(null, crypto.randomBytes(16).toString('hex') + EXT[file.mimetype]),
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 10 },
  fileFilter: (req, file, cb) =>
    EXT[file.mimetype] ? cb(null, true) : cb(new ApiError(400, 'Only JPG, PNG or WebP images are allowed.')),
});

export const filesOf = (req) =>
  !req.files ? (req.file ? [req.file] : []) : Array.isArray(req.files) ? req.files : Object.values(req.files).flat();

const looksLikeImage = (buf) =>
  (buf[0] === 0xff && buf[1] === 0xd8) || // JPEG
  (buf[0] === 0x89 && buf.toString('ascii', 1, 4) === 'PNG') || // PNG
  (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP'); // WebP

export const urlOf = (file) => `/uploads/${file.filename}`;

export function removeFile(url) {
  if (!url || !url.startsWith('/uploads/')) return;
  fs.promises.unlink(path.join(config.uploadDir, path.basename(url))).catch(() => {});
}
export const cleanupFiles = (req) => filesOf(req).forEach((f) => removeFile(urlOf(f)));

// Checks the real file contents (not just the claimed type) after upload.
export function verifyImages(req, res, next) {
  try {
    for (const f of filesOf(req)) {
      const fd = fs.openSync(f.path, 'r');
      const buf = Buffer.alloc(12);
      fs.readSync(fd, buf, 0, 12, 0);
      fs.closeSync(fd);
      if (!looksLikeImage(buf)) throw new ApiError(400, 'One of the uploaded files is not a valid image.');
    }
    next();
  } catch (e) { cleanupFiles(req); next(e); }
}
