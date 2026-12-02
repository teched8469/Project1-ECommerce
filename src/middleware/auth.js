import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';
import { prisma } from '../config/prisma.js';
import { ApiError } from '../utils/helpers.js';

async function loadUser(req) {
  const token = req.cookies?.token;
  if (!token) return null;
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    const user = await prisma.user.findUnique({ where: { id: payload.sub }, include: { role: true } });
    return user && user.isActive ? user : null; // deactivated users lose access immediately
  } catch {
    return null;
  }
}

export async function authenticate(req, res, next) {
  try {
    const user = await loadUser(req);
    if (!user) throw new ApiError(401, 'Please log in to continue.');
    req.user = user;
    next();
  } catch (e) { next(e); }
}

export async function optionalAuth(req, res, next) {
  try { req.user = await loadUser(req); next(); } catch (e) { next(e); }
}

// Role-Based Access Control: requireRole('ADMIN') or requireRole('CUSTOMER')
export const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user?.role?.name) ? next() : next(new ApiError(403, 'You do not have permission to do this.'));
