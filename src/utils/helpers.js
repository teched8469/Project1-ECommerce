import crypto from 'crypto';
import { prisma } from '../config/prisma.js';

export class ApiError extends Error {
  constructor(status, message, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

// Lets us use async/await in route handlers without try/catch in each one.
export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export const slugify = (s) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'item';

export async function uniqueSlug(model, name, excludeId) {
  const base = slugify(name);
  let slug = base;
  for (let i = 2; ; i++) {
    const found = await prisma[model].findUnique({ where: { slug } });
    if (!found || found.id === excludeId) return slug;
    slug = `${base}-${i}`;
  }
}

export const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

// The price a customer actually pays (discount if valid, otherwise normal price).
export const effectivePrice = (p) =>
  p.discountPrice != null && Number(p.discountPrice) < Number(p.price) ? Number(p.discountPrice) : Number(p.price);

export const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

export const parseJson = (v, fallback) => {
  if (typeof v !== 'string') return v ?? fallback;
  try { return JSON.parse(v); } catch { return fallback; }
};

export const parsePage = (query, defaultLimit = 12, maxLimit = 50) => {
  const page = Math.max(1, parseInt(query.page) || 1);
  const limit = Math.min(maxLimit, Math.max(1, parseInt(query.limit) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
};

// What we select when showing products in lists/cards
export const productCardInclude = {
  images: { orderBy: { sortOrder: 'asc' }, take: 1 },
  categories: { include: { category: { select: { id: true, name: true, slug: true } } } },
  reviews: { where: { isApproved: true }, select: { rating: true } },
};

export function shapeProduct(p) {
  const ratings = (p.reviews || []).map((r) => r.rating);
  const { reviews, categories, ...rest } = p;
  return {
    ...rest,
    categories: (categories || []).map((c) => c.category),
    rating: ratings.length ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10 : null,
    reviewCount: ratings.length,
  };
}

export const publicUser = (u) => ({
  id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role.name, createdAt: u.createdAt,
});
