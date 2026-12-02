import rateLimit from 'express-rate-limit';

const make = (windowMs, limit, message, skipOk = false) =>
  rateLimit({ windowMs, limit, standardHeaders: true, legacyHeaders: false, skipSuccessfulRequests: skipOk, message: { message } });

export const apiLimiter = make(15 * 60 * 1000, 600, 'Too many requests. Please slow down.');
// Stricter limit for login / register / forgot password (brute-force protection)
export const authLimiter = make(15 * 60 * 1000, 10, 'Too many attempts. Please try again in 15 minutes.', true);
