import bcrypt from 'bcryptjs';
import { prisma } from '../config/prisma.js';
import { ApiError, asyncHandler, effectivePrice, parsePage, publicUser, round2 } from '../utils/helpers.js';
import {
  addressSchema, cartAddSchema, cartUpdateSchema, changePasswordSchema, checkoutSchema, profileSchema, reviewSchema,
} from '../validators/schemas.js';
import { changeOrderStatus, createOrder, orderInclude } from '../services/orderService.js';
import { streamInvoice } from '../services/invoiceService.js';

// ---------- Profile ----------
export const updateProfile = asyncHandler(async (req, res) => {
  const d = profileSchema.parse(req.body);
  const user = await prisma.user.update({ where: { id: req.user.id }, data: d, include: { role: true } });
  res.json({ user: publicUser(user) });
});

export const changePassword = asyncHandler(async (req, res) => {
  const d = changePasswordSchema.parse(req.body);
  if (!(await bcrypt.compare(d.currentPassword, req.user.passwordHash))) throw new ApiError(400, 'Current password is incorrect.');
  await prisma.user.update({ where: { id: req.user.id }, data: { passwordHash: await bcrypt.hash(d.newPassword, 12) } });
  res.json({ message: 'Password changed successfully.' });
});

// ---------- Addresses (every query is filtered by the logged-in user's id) ----------
export const listAddresses = asyncHandler(async (req, res) => {
  const items = await prisma.address.findMany({ where: { userId: req.user.id }, orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }] });
  res.json({ items });
});

export const createAddress = asyncHandler(async (req, res) => {
  const d = addressSchema.parse(req.body);
  const count = await prisma.address.count({ where: { userId: req.user.id } });
  const address = await prisma.$transaction(async (tx) => {
    const makeDefault = d.isDefault || count === 0;
    if (makeDefault) await tx.address.updateMany({ where: { userId: req.user.id }, data: { isDefault: false } });
    return tx.address.create({ data: { ...d, isDefault: makeDefault, userId: req.user.id } });
  });
  res.status(201).json({ address });
});

export const updateAddress = asyncHandler(async (req, res) => {
  const d = addressSchema.parse(req.body);
  const id = Number(req.params.id);
  const owned = await prisma.address.findFirst({ where: { id, userId: req.user.id } });
  if (!owned) throw new ApiError(404, 'Address not found.');
  const address = await prisma.$transaction(async (tx) => {
    if (d.isDefault) await tx.address.updateMany({ where: { userId: req.user.id }, data: { isDefault: false } });
    return tx.address.update({ where: { id }, data: d });
  });
  res.json({ address });
});

export const deleteAddress = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const owned = await prisma.address.findFirst({ where: { id, userId: req.user.id } });
  if (!owned) throw new ApiError(404, 'Address not found.');
  await prisma.address.delete({ where: { id } }); // old orders keep their own address text snapshot
  res.json({ message: 'Address deleted.' });
});

// ---------- Cart ----------
async function getCartId(userId) {
  const cart = await prisma.cart.upsert({ where: { userId }, update: {}, create: { userId } });
  return cart.id;
}

async function cartResponse(userId) {
  const cart = await prisma.cart.findUnique({
    where: { userId },
    include: { items: { orderBy: { id: 'asc' }, include: { product: { include: { images: { orderBy: { sortOrder: 'asc' }, take: 1 } } } } } },
  });
  const items = (cart?.items || []).map((i) => {
    const p = i.product;
    const unitPrice = effectivePrice(p);
    const available = p.isActive && p.stock > 0;
    return {
      productId: p.id, slug: p.slug, name: p.name, image: p.images[0]?.url || null,
      price: Number(p.price), unitPrice, stock: p.stock, available,
      quantity: i.quantity, lineTotal: round2(unitPrice * i.quantity),
      problem: !p.isActive ? 'No longer available' : p.stock === 0 ? 'Out of stock' : i.quantity > p.stock ? `Only ${p.stock} left` : null,
    };
  });
  const subtotal = round2(items.reduce((s, i) => s + i.lineTotal, 0));
  return { items, itemCount: items.reduce((s, i) => s + i.quantity, 0), subtotal, total: subtotal };
}

export const getCart = asyncHandler(async (req, res) => res.json(await cartResponse(req.user.id)));

export const addToCart = asyncHandler(async (req, res) => {
  const { productId, quantity } = cartAddSchema.parse(req.body);
  const product = await prisma.product.findFirst({ where: { id: productId, isActive: true } });
  if (!product) throw new ApiError(404, 'This product is not available.');
  const cartId = await getCartId(req.user.id);
  const existing = await prisma.cartItem.findUnique({ where: { cartId_productId: { cartId, productId } } });
  const newQty = (existing?.quantity || 0) + quantity;
  if (product.stock === 0) throw new ApiError(409, 'This product is out of stock.');
  if (newQty > product.stock) throw new ApiError(409, `Only ${product.stock} in stock${existing ? ` (you already have ${existing.quantity} in your cart)` : ''}.`);
  await prisma.cartItem.upsert({
    where: { cartId_productId: { cartId, productId } }, update: { quantity: newQty }, create: { cartId, productId, quantity: newQty },
  });
  res.json(await cartResponse(req.user.id));
});

export const updateCartItem = asyncHandler(async (req, res) => {
  const { quantity } = cartUpdateSchema.parse(req.body);
  const productId = Number(req.params.productId);
  const cartId = await getCartId(req.user.id);
  const item = await prisma.cartItem.findUnique({ where: { cartId_productId: { cartId, productId } }, include: { product: true } });
  if (!item) throw new ApiError(404, 'Item not in cart.');
  if (quantity > item.product.stock) throw new ApiError(409, `Only ${item.product.stock} in stock.`);
  await prisma.cartItem.update({ where: { id: item.id }, data: { quantity } });
  res.json(await cartResponse(req.user.id));
});

export const removeCartItem = asyncHandler(async (req, res) => {
  const cartId = await getCartId(req.user.id);
  await prisma.cartItem.deleteMany({ where: { cartId, productId: Number(req.params.productId) } });
  res.json(await cartResponse(req.user.id));
});

// ---------- Orders ----------
export const placeOrder = asyncHandler(async (req, res) => {
  const order = await createOrder(req.user, checkoutSchema.parse(req.body));
  res.status(201).json({ order });
});

export const listOrders = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePage(req.query, 10);
  const where = { userId: req.user.id };
  const [total, items] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take: limit, include: { items: { select: { productName: true, quantity: true } } } }),
  ]);
  res.json({ items, total, page, totalPages: Math.max(1, Math.ceil(total / limit)) });
});

const ownOrder = async (req) => {
  const order = await prisma.order.findFirst({ where: { id: Number(req.params.id), userId: req.user.id }, include: orderInclude });
  if (!order) throw new ApiError(404, 'Order not found.'); // same answer for "not yours" and "doesn't exist"
  return order;
};

export const getOrder = asyncHandler(async (req, res) => res.json({ order: await ownOrder(req) }));
export const downloadInvoice = asyncHandler(async (req, res) => streamInvoice(await ownOrder(req), res));
export const cancelOrder = asyncHandler(async (req, res) =>
  res.json({ order: await changeOrderStatus(Number(req.params.id), 'CANCELLED', req.user.id) }));

// ---------- Reviews (only customers who received the product) ----------
export const submitReview = asyncHandler(async (req, res) => {
  const d = reviewSchema.parse(req.body);
  const productId = Number(req.params.productId);
  const bought = await prisma.orderItem.findFirst({ where: { productId, order: { userId: req.user.id, status: 'DELIVERED' } } });
  if (!bought) throw new ApiError(403, 'You can review a product after your order has been delivered.');
  const review = await prisma.review.upsert({
    where: { userId_productId: { userId: req.user.id, productId } },
    update: { rating: d.rating, comment: d.comment || null },
    create: { userId: req.user.id, productId, rating: d.rating, comment: d.comment || null },
  });
  res.status(201).json({ review });
});
