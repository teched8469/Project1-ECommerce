import crypto from 'crypto';
import { prisma } from '../config/prisma.js';
import { ApiError, effectivePrice, round2 } from '../utils/helpers.js';

export const orderInclude = {
  items: { orderBy: { id: 'asc' } },
  invoice: true,
  statusLogs: { orderBy: { createdAt: 'asc' } },
};

const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function makeOrderNumber() {
  const d = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = Array.from(crypto.randomBytes(6), (b) => CHARS[b % CHARS.length]).join('');
  return `ORD-${d}-${rand}`;
}

const formatAddress = (a) =>
  [a.fullName, a.line1, a.line2, `${a.city}, ${a.state} ${a.postalCode}`, a.country, `Phone: ${a.phone}`]
    .filter(Boolean).join('\n');

export async function createOrder(user, input) {
  // Duplicate-submission protection: same key => return the order we already made.
  if (input.idempotencyKey) {
    const existing = await prisma.order.findUnique({ where: { idempotencyKey: input.idempotencyKey }, include: orderInclude });
    if (existing) {
      if (existing.userId !== user.id) throw new ApiError(409, 'Duplicate request.');
      return existing;
    }
  }
  const address = await prisma.address.findFirst({ where: { id: input.addressId, userId: user.id } });
  if (!address) throw new ApiError(400, 'Please select a valid delivery address.');

  try {
    return await prisma.$transaction(async (tx) => {
      const cart = await tx.cart.findUnique({ where: { userId: user.id }, include: { items: { include: { product: true } } } });
      if (!cart || cart.items.length === 0) throw new ApiError(400, 'Your cart is empty.');

      let subtotal = 0;
      const lines = [];
      for (const item of cart.items) {
        const p = item.product;
        if (!p.isActive) throw new ApiError(409, `"${p.name}" is no longer available. Please remove it from your cart.`);
        if (p.stock < item.quantity) throw new ApiError(409, p.stock === 0 ? `"${p.name}" is out of stock.` : `Only ${p.stock} of "${p.name}" left in stock.`);
        // Prices ALWAYS come from the database, never from the browser.
        const unitPrice = effectivePrice(p);
        const lineTotal = round2(unitPrice * item.quantity);
        subtotal += lineTotal;
        lines.push({ productId: p.id, productName: p.name, unitPrice, quantity: item.quantity, lineTotal });
        // Atomic stock deduction: only succeeds if enough stock is still there.
        const r = await tx.product.updateMany({ where: { id: p.id, stock: { gte: item.quantity } }, data: { stock: { decrement: item.quantity } } });
        if (r.count !== 1) throw new ApiError(409, `"${p.name}" just went out of stock. Please review your cart.`);
      }
      subtotal = round2(subtotal);
      const orderNumber = makeOrderNumber();
      const order = await tx.order.create({
        data: {
          orderNumber,
          idempotencyKey: input.idempotencyKey || null,
          userId: user.id,
          addressId: address.id,
          subtotal,
          total: subtotal, // delivery charges are agreed with the customer by the admin
          customerName: input.contactName,
          customerPhone: input.contactPhone,
          customerEmail: user.email,
          deliveryAddress: formatAddress(address),
          notes: input.notes || null,
          items: { create: lines },
          invoice: { create: { invoiceNumber: `INV-${orderNumber.slice(4)}` } },
          statusLogs: { create: { status: 'PENDING' } },
        },
        include: orderInclude,
      });
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      return order;
    });
  } catch (e) {
    // Two identical requests at the same instant: the loser lands here, return the winner's order.
    if (e.code === 'P2002' && input.idempotencyKey) {
      const existing = await prisma.order.findUnique({ where: { idempotencyKey: input.idempotencyKey }, include: orderInclude });
      if (existing && existing.userId === user.id) return existing;
    }
    throw e;
  }
}

// Shared by admin (any order) and customer cancel (own order, PENDING only)
export async function changeOrderStatus(orderId, newStatus, ownerId) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findFirst({ where: { id: orderId, ...(ownerId ? { userId: ownerId } : {}) }, include: { items: true } });
    if (!order) throw new ApiError(404, 'Order not found.');
    if (order.status === newStatus) return tx.order.findUnique({ where: { id: orderId }, include: orderInclude });
    if (['DELIVERED', 'CANCELLED'].includes(order.status))
      throw new ApiError(400, `A ${order.status.toLowerCase()} order can no longer be changed.`);
    if (ownerId && !(order.status === 'PENDING' && newStatus === 'CANCELLED'))
      throw new ApiError(400, 'You can only cancel an order that is still pending. Please contact us for help.');

    if (newStatus === 'CANCELLED') {
      for (const it of order.items)
        if (it.productId) await tx.product.updateMany({ where: { id: it.productId }, data: { stock: { increment: it.quantity } } });
    }
    await tx.orderStatusLog.create({ data: { orderId, status: newStatus } });
    return tx.order.update({ where: { id: orderId }, data: { status: newStatus }, include: orderInclude });
  });
}
