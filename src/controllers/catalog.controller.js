import { prisma } from '../config/prisma.js';
import { ApiError, asyncHandler, parsePage, productCardInclude, shapeProduct } from '../utils/helpers.js';
import { getSettings } from '../services/settingsService.js';

const SORTS = {
  newest: { createdAt: 'desc' },
  price_asc: { price: 'asc' },
  price_desc: { price: 'desc' },
  name: { name: 'asc' },
};

export const listProducts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePage(req.query);
  const { q, category, sort, minPrice, maxPrice, inStock, featured } = req.query;
  const where = { isActive: true };
  if (q) where.OR = [{ name: { contains: String(q).slice(0, 100) } }, { description: { contains: String(q).slice(0, 100) } }];
  if (category) where.categories = { some: { category: { slug: String(category), isActive: true } } };
  if (minPrice || maxPrice) where.price = { ...(minPrice && { gte: Number(minPrice) || 0 }), ...(maxPrice && { lte: Number(maxPrice) || 99999999 }) };
  if (inStock === 'true') where.stock = { gt: 0 };
  if (featured === 'true') where.isFeatured = true;

  const [total, items] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({ where, include: productCardInclude, orderBy: SORTS[sort] || SORTS.newest, skip, take: limit }),
  ]);
  res.json({ items: items.map(shapeProduct), total, page, totalPages: Math.max(1, Math.ceil(total / limit)) });
});

export const getProduct = asyncHandler(async (req, res) => {
  const key = req.params.idOrSlug;
  const product = await prisma.product.findFirst({
    where: { isActive: true, ...(/^\d+$/.test(key) ? { id: Number(key) } : { slug: key }) },
    include: {
      ...productCardInclude,
      images: { orderBy: { sortOrder: 'asc' } },
    },
  });
  if (!product) throw new ApiError(404, 'Product not found.');
  const reviews = await prisma.review.findMany({
    where: { productId: product.id, isApproved: true },
    include: { user: { select: { name: true } } },
    orderBy: { createdAt: 'desc' }, take: 20,
  });
  const catIds = product.categories.map((c) => c.category.id);
  const related = await prisma.product.findMany({
    where: { isActive: true, id: { not: product.id }, categories: { some: { categoryId: { in: catIds } } } },
    include: productCardInclude, take: 4, orderBy: { createdAt: 'desc' },
  });
  res.json({
    product: shapeProduct(product),
    reviews: reviews.map((r) => ({ id: r.id, rating: r.rating, comment: r.comment, createdAt: r.createdAt, author: r.user.name.split(' ')[0] })),
    related: related.map(shapeProduct),
  });
});

export const listCategories = asyncHandler(async (req, res) => {
  const cats = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    include: { _count: { select: { products: { where: { product: { isActive: true } } } } } },
  });
  res.json({ items: cats.map(({ _count, ...c }) => ({ ...c, productCount: _count.products })) });
});

export const getCategory = asyncHandler(async (req, res) => {
  const cat = await prisma.category.findFirst({ where: { slug: req.params.slug, isActive: true } });
  if (!cat) throw new ApiError(404, 'Category not found.');
  res.json({ category: cat });
});

export const homeData = asyncHandler(async (req, res) => {
  const [settings, categories, featured, newArrivals, reviews] = await Promise.all([
    getSettings(),
    prisma.category.findMany({ where: { isActive: true }, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }], take: 8 }),
    prisma.product.findMany({ where: { isActive: true, isFeatured: true }, include: productCardInclude, orderBy: { updatedAt: 'desc' }, take: 8 }),
    prisma.product.findMany({ where: { isActive: true }, include: productCardInclude, orderBy: { createdAt: 'desc' }, take: 8 }),
    prisma.review.findMany({
      where: { isApproved: true }, orderBy: { createdAt: 'desc' }, take: 6,
      include: { user: { select: { name: true } }, product: { select: { name: true, slug: true } } },
    }),
  ]);
  res.json({
    settings, categories,
    featured: featured.map(shapeProduct),
    newArrivals: newArrivals.map(shapeProduct),
    reviews: reviews.map((r) => ({ id: r.id, rating: r.rating, comment: r.comment, author: r.user.name.split(' ')[0], product: r.product })),
  });
});

export const publicSettings = asyncHandler(async (req, res) => res.json({ settings: await getSettings() }));
