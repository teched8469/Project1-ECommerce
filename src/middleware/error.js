import { ZodError } from 'zod';
import multer from 'multer';
import { config } from '../config/index.js';
import { cleanupFiles } from './upload.js';

export const notFound = (req, res) => res.status(404).json({ message: 'Route not found.' });

// One place that turns every error into a safe JSON response (no stack traces or secrets leak out).
export function errorHandler(err, req, res, next) {
  if (req.files || req.file) cleanupFiles(req);

  if (err instanceof ZodError) {
    const errors = {};
    for (const i of err.issues) errors[i.path.join('.') || 'form'] ||= i.message;
    return res.status(400).json({ message: Object.values(errors)[0] || 'Invalid input.', errors });
  }
  if (err instanceof multer.MulterError) {
    const msg = err.code === 'LIMIT_FILE_SIZE' ? 'Each image must be 5 MB or smaller.' : 'Invalid file upload.';
    return res.status(400).json({ message: msg });
  }
  if (err.status) return res.status(err.status).json({ message: err.message, code: err.code });
  if (err.code === 'P2002') return res.status(409).json({ message: 'That value is already in use.' });
  if (err.code === 'P2003') return res.status(400).json({ message: 'A related record does not exist.' });
  if (err.code === 'P2025') return res.status(404).json({ message: 'Record not found.' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Malformed JSON.' });

  console.error(err);
  res.status(500).json({ message: config.isProd ? 'Something went wrong on our side.' : err.message });
}
