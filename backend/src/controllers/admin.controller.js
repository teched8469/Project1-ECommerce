import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { ApiError, asyncHandler, parseJson, parsePage, slugify, uniqueSlug } from '../utils/helpers.js';
import { text, statusSchema, paymentSchema } from '../validators/schemas.js';
import { cleanupFiles, filesOf, removeFile, urlOf } from '../middleware/upload.js';
import { changeOrderStatus, orderInclude } from '../services/orderService.js';
import { streamInvoice } from '../services/invoiceService.js';
import { IMAGE_KEYS, TEXT_KEYS, getSettings, saveSetting } from '../services/settingsService.js';

const paged = (total, page, limit) => ({ total, page, totalPages: Math.max(1, Math.ceil(total / limit)) });
const bool = (v) => v === true || v === 'true' || v === '1' || v === 'on';

// ================= Dashboard =================
export const dashboard = asyncHandler(async (req, res) => {
  const since = new Date(); since.setMonth(since.getMonth() - 5); since.setDate(1); since.setHours(0, 0, 0, 0);
  const [products, categories, customers, orders, pending, completed, sales, recent, lowStock, recentOrders] = await Promise.all([
    prisma.product.count(),
    prisma.category.count(),
    prisma.user.count({ where: { role: { name: 'CUSTOMER' } } }),
    prisma.order.count(),
    prisma.order.count({ where: { status: { in: ['PENDING', 'CONTACTED'] } } }),
    prisma.order.count({ where: { status: 'DELIVERED' } }),
    prisma.order.aggregate({ _sum: { total: true }, where: { status: { not: 'CANCELLED' } } }),
    prisma.order.findMany({ orderBy: { createdAt: 'desc' }, take: 6, select: { id: true, orderNumber: true, customerName: true, total: true, status: true, createdAt: true } }),
    prisma.product.findMany({ where: { stock: { lte: 5 }, isActive: true }, orderBy: { stock: 'asc' }, take: 5, select: { id: true, name: true, stock: true } }),
    prisma.order.findMany({ where: { createdAt: { gte: since }, status: { not: 'CANCELLED' } }, select: { createdAt: true, total: true } }),
  ]);
  const monthly = {};
  for (let i = 0; i < 6; i++) { const d = new Date(since); d.setMonth(since.getMonth() + i); monthly[d.toISOString().slice(0, 7)] = { orders: 0, sales: 0 }; }
  for (const o of recentOrders) { const m = monthly[o.createdAt.toISOString().slice(0, 7)]; if (m) { m.orders++; m.sales += Number(o.total); } }
  res.json({
    stats: { products, categories, customers, orders, pending, completed, totalSales: sales._sum.total || 0 },
    recentOrders: recent, lowStock,
    monthly: Object.entries(monthly).map(([month, v]) => ({ month, ...v })),
  });
});

// ================= Categories =================
const categorySchema = z.object({
  name: text(2, 100, 'Name'),
  description: z.string().trim().max(1000).transform((s) => s.replace(/[<>]/g, '')).optional().default(''),
  sortOrder: z.coerce.number().int().min(0).max(9999).optional().default(0),
});

export const adminListCategories = asyncHandler(async (req, res) => {
  const items = await prisma.category.findMany({ orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }], include: { _count: { select: { products: true } } } });
  res.json({ items: items.map(({ _count, ...c }) => ({ ...c, productCount: _count.products })) });
});

export const adminGetCategory = asyncHandler(async (req, res) => {
  const category = await prisma.category.findUnique({ where: { id: Number(req.params.id) } });
  if (!category) throw new ApiError(404, 'Category not found.');
  res.json({ category });
});

export const createCategory = asyncHandler(async (req, res) => {
  const d = categorySchema.parse(req.body);
  const file = filesOf(req)[0];
  const category = await prisma.category.create({
    data: { ...d, slug: await uniqueSlug('category', d.name), isActive: req.body.isActive === undefined ? true : bool(req.body.isActive), imageUrl: file ? urlOf(file) : null },
  });
  res.status(201).json({ category });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const d = categorySchema.parse(req.body);
  const current = await prisma.category.findUnique({ where: { id } });
  if (!current) throw new ApiError(404, 'Category not found.');
  const file = filesOf(req)[0];
  const removeImage = bool(req.body.removeImage);
  const category = await prisma.category.update({
    where: { id },
    data: {
      ...d, isActive: bool(req.body.isActive),
      slug: d.name !== current.name ? await uniqueSlug('category', d.name, id) : current.slug,
      imageUrl: file ? urlOf(file) : removeImage ? null : current.imageUrl,
    },
  });
  if (file || removeImage) removeFile(current.imageUrl);
  res.json({ category });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const cat = await prisma.category.findUnique({ where: { id } });
  if (!cat) throw new ApiError(404, 'Category not found.');
  await prisma.category.delete({ where: { id } }); // products stay, only the link rows are removed
  removeFile(cat.imageUrl);
  res.json({ message: 'Category deleted.' });
});

// ================= Products =================
const productInclude = {
  images: { orderBy: { sortOrder: 'asc' } },
  categories: { include: { category: { select: { id: true, name: true } } } },
};
const flat = ({ categories, ...p }) => ({ ...p, categories: categories.map((c) => c.category) });

const productSchema = z.object({
  name: text(2, 150, 'Name'),
  description: z.string().trim().max(5000).transform((s) => s.replace(/[<>]/g, '')).default(''),
  price: z.coerce.number({ invalid_type_error: 'Enter a valid price' }).positive('Price must be more than 0').max(10_000_000),
  discountPrice: z.coerce.number().positive('Discounted price must be more than 0').nullable(),
  stock: z.coerce.number({ invalid_type_error: 'Enter a valid stock number' }).int().min(0, 'Stock cannot be negative').max(1_000_000),
  categoryIds: z.array(z.number().int().positive()).max(30),
  specifications: z.array(z.object({ label: text(1, 60), value: text(1, 200) })).max(30),
  removeImageIds: z.array(z.number().int()).default([]),
}).refine((d) => d.discountPrice == null || d.discountPrice < d.price, { message: 'Discounted price must be lower than the price', path: ['discountPrice'] });

const parseProduct = (b) => productSchema.parse({
  ...b,
  discountPrice: b.discountPrice === '' || b.discountPrice == null || b.discountPrice === 'null' ? null : b.discountPrice,
  categoryIds: parseJson(b.categoryIds, []), specifications: parseJson(b.specifications, []), removeImageIds: parseJson(b.removeImageIds, []),
});

export const adminListProducts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePage(req.query, 10);
  const { q, status, category } = req.query;
  const where = {};
  if (q) where.name = { contains: String(q).slice(0, 100) };
  if (status === 'active') where.isActive = true;
  if (status === 'inactive') where.isActive = false;
  if (status === 'low') where.stock = { lte: 5 };
  if (category) where.categories = { some: { categoryId: Number(category) } };
  const [total, items] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({ where, include: { ...productInclude, images: { orderBy: { sortOrder: 'asc' }, take: 1 } }, orderBy: { createdAt: 'desc' }, skip, take: limit }),
  ]);
  res.json({ items: items.map(flat), ...paged(total, page, limit) });
});

export const adminGetProduct = asyncHandler(async (req, res) => {
  const product = await prisma.product.findUnique({ where: { id: Number(req.params.id) }, include: productInclude });
  if (!product) throw new ApiError(404, 'Product not found.');
  res.json({ product: flat(product) });
});

export const createProduct = asyncHandler(async (req, res) => {
  const d = parseProduct(req.body);
  const files = filesOf(req);
  const product = await prisma.product.create({
    data: {
      name: d.name, description: d.description, price: d.price, discountPrice: d.discountPrice, stock: d.stock,
      slug: await uniqueSlug('product', d.name), specifications: d.specifications,
      isActive: req.body.isActive === undefined ? true : bool(req.body.isActive), isFeatured: bool(req.body.isFeatured),
      categories: { create: [...new Set(d.categoryIds)].map((categoryId) => ({ categoryId })) },
      images: { create: files.map((f, i) => ({ url: urlOf(f), sortOrder: i })) },
    },
    include: productInclude,
  });
  res.status(201).json({ product: flat(product) });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const d = parseProduct(req.body);
  const current = await prisma.product.findUnique({ where: { id }, include: { images: true } });
  if (!current) throw new ApiError(404, 'Product not found.');
  const files = filesOf(req);
  const toRemove = current.images.filter((i) => d.removeImageIds.includes(i.id));
  const nextOrder = Math.max(-1, ...current.images.filter((i) => !d.removeImageIds.includes(i.id)).map((i) => i.sortOrder)) + 1;

  const product = await prisma.$transaction(async (tx) => {
    await tx.productImage.deleteMany({ where: { productId: id, id: { in: toRemove.map((i) => i.id) } } });
    await tx.productCategory.deleteMany({ where: { productId: id } });
    return tx.product.update({
      where: { id },
      data: {
        name: d.name, description: d.description, price: d.price, discountPrice: d.discountPrice, stock: d.stock,
        specifications: d.specifications, isActive: bool(req.body.isActive), isFeatured: bool(req.body.isFeatured),
        slug: d.name !== current.name ? await uniqueSlug('product', d.name, id) : current.slug,
        categories: { create: [...new Set(d.categoryIds)].map((categoryId) => ({ categoryId })) },
        images: { create: files.map((f, i) => ({ url: urlOf(f), sortOrder: nextOrder + i })) },
      },
      include: productInclude,
    });
  });
  toRemove.forEach((i) => removeFile(i.url));
  res.json({ product: flat(product) });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const product = await prisma.product.findUnique({ where: { id }, include: { images: true } });
  if (!product) throw new ApiError(404, 'Product not found.');
  await prisma.product.delete({ where: { id } }); // order items keep their name/price snapshot (productId -> NULL)
  product.images.forEach((i) => removeFile(i.url));
  res.json({ message: 'Product deleted.' });
});

// ================= Customers =================
export const listCustomers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePage(req.query, 10);
  const where = { role: { name: 'CUSTOMER' } };
  if (req.query.q) {
    const q = String(req.query.q).slice(0, 100);
    where.OR = [{ name: { contains: q } }, { email: { contains: q } }, { phone: { contains: q } }];
  }
  const [total, items] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take: limit, select: { id: true, name: true, email: true, phone: true, isActive: true, createdAt: true, _count: { select: { orders: true } } } }),
  ]);
  res.json({ items: items.map(({ _count, ...u }) => ({ ...u, orderCount: _count.orders })), ...paged(total, page, limit) });
});

export const getCustomer = asyncHandler(async (req, res) => {
  const customer = await prisma.user.findFirst({
    where: { id: Number(req.params.id), role: { name: 'CUSTOMER' } },
    select: { id: true, name: true, email: true, phone: true, isActive: true, createdAt: true, addresses: true },
  });
  if (!customer) throw new ApiError(404, 'Customer not found.');
  const orders = await prisma.order.findMany({ where: { userId: customer.id }, orderBy: { createdAt: 'desc' }, select: { id: true, orderNumber: true, status: true, total: true, createdAt: true } });
  const valid = orders.filter((o) => o.status !== 'CANCELLED');
  res.json({
    customer, orders,
    stats: { orderCount: orders.length, totalSpent: valid.reduce((s, o) => s + Number(o.total), 0), delivered: orders.filter((o) => o.status === 'DELIVERED').length },
  });
});

export const setCustomerStatus = asyncHandler(async (req, res) => {
  const { isActive } = z.object({ isActive: z.boolean() }).parse(req.body);
  const r = await prisma.user.updateMany({ where: { id: Number(req.params.id), role: { name: 'CUSTOMER' } }, data: { isActive } });
  if (!r.count) throw new ApiError(404, 'Customer not found.');
  res.json({ message: isActive ? 'Account activated.' : 'Account deactivated.' });
});

// ================= Orders =================
export const adminListOrders = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePage(req.query, 10);
  const { q, status } = req.query;
  const where = {};
  if (status) where.status = String(status);
  if (q) { const s = String(q).slice(0, 100); where.OR = [{ orderNumber: { contains: s } }, { customerName: { contains: s } }, { customerPhone: { contains: s } }]; }
  const [total, items] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take: limit, include: { _count: { select: { items: true } } } }),
  ]);
  res.json({ items, ...paged(total, page, limit) });
});

const loadOrder = async (id) => {
  const order = await prisma.order.findUnique({ where: { id }, include: { ...orderInclude, user: { select: { id: true, name: true, email: true, phone: true } } } });
  if (!order) throw new ApiError(404, 'Order not found.');
  return order;
};
export const adminGetOrder = asyncHandler(async (req, res) => res.json({ order: await loadOrder(Number(req.params.id)) }));
export const adminInvoice = asyncHandler(async (req, res) => streamInvoice(await loadOrder(Number(req.params.id)), res));
export const adminSetStatus = asyncHandler(async (req, res) => {
  const { status } = statusSchema.parse(req.body);
  await changeOrderStatus(Number(req.params.id), status);
  res.json({ order: await loadOrder(Number(req.params.id)) });
});
export const adminSetPayment = asyncHandler(async (req, res) => {
  const { paymentStatus } = paymentSchema.parse(req.body);
  const id = Number(req.params.id);
  const order = await loadOrder(id);
  if (order.status === 'CANCELLED') throw new ApiError(400, 'A cancelled order cannot be marked as paid.');
  await prisma.order.update({ where: { id }, data: { paymentStatus } });
  res.json({ order: await loadOrder(id) });
});

// ================= Website settings =================
export const adminGetSettings = asyncHandler(async (req, res) => res.json({ settings: await getSettings() }));

export const adminSaveSettings = asyncHandler(async (req, res) => {
  const current = await getSettings();
  const clean = (v) => String(v).trim().replace(/[<>]/g, '').slice(0, 5000);
  const whatsapp = req.body.whatsappNumber !== undefined ? String(req.body.whatsappNumber).replace(/\D/g, '') : null;
  if (whatsapp !== null && whatsapp.length > 0 && (whatsapp.length < 8 || whatsapp.length > 15))
    throw new ApiError(400, 'WhatsApp number must include the country code (e.g. 919876543210).');
  for (const key of TEXT_KEYS) {
    if (req.body[key] === undefined) continue;
    await saveSetting(key, key === 'whatsappNumber' ? whatsapp : clean(req.body[key]));
  }
  for (const f of filesOf(req)) {
    const key = IMAGE_KEYS[f.fieldname];
    if (!key) { removeFile(urlOf(f)); continue; }
    await saveSetting(key, urlOf(f));
    removeFile(current[key]);
  }
  for (const [field, key] of Object.entries(IMAGE_KEYS))
    if (bool(req.body[`remove_${field}`]) && !filesOf(req).some((f) => f.fieldname === field)) { await saveSetting(key, ''); removeFile(current[key]); }
  res.json({ settings: await getSettings() });
});
