import crypto from 'crypto';
import { config } from '../config/index.js';
import { ApiError } from '../utils/helpers.js';

// Double-submit CSRF protection: the server sets a random token in a cookie AND returns it in JSON.
// The frontend sends it back in the X-CSRF-Token header. A malicious site can't read it, so can't forge it.
export function issueCsrf(req, res) {
  const token = crypto.randomBytes(24).toString('hex');
  // res.cookie('csrf_token', token, { httpOnly: true, sameSite: 'lax', secure: config.isProd, path: '/' });
  // res.cookie('csrf_token', token, {
  //   httpOnly: true,
  //   sameSite: 'none',
  //   secure: true,
  //   path: '/'
  // });
  res.cookie('csrf_token', token, {
    httpOnly: true,
    sameSite: 'none',
    secure: true,
    path: '/'
  });
  res.json({ csrfToken: token });
}

export function csrfProtection(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const cookie = req.cookies?.csrf_token || '';
  const header = req.get('x-csrf-token') || '';
  const ok = cookie && header && cookie.length === header.length &&
    crypto.timingSafeEqual(Buffer.from(cookie), Buffer.from(header));
  return ok ? next() : next(new ApiError(403, 'Security token missing or invalid. Please refresh the page.', 'CSRF_INVALID'));
}
