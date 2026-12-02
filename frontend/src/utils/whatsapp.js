import { money } from './format.js';

// Builds the text that is pre-filled in WhatsApp. Kept in its own file so the WhatsApp Business API
// can replace it later without touching any page.
export function buildOrderMessage(order) {
  const lines = order.items.map((i) => `• ${i.productName} × ${i.quantity} @ ${money(i.unitPrice)} = ${money(i.lineTotal)}`);
  return [
    `*New Order: ${order.orderNumber}*`,
    '',
    `Customer: ${order.customerName}`,
    `Phone: ${order.customerPhone}`,
    '',
    '*Items*',
    ...lines,
    '',
    `*Total: ${money(order.total)}* (payment to be discussed)`,
    '',
    '*Delivery address*',
    order.deliveryAddress,
    ...(order.notes ? ['', `Notes: ${order.notes}`] : []),
  ].join('\n');
}

// Click-to-Chat format: https://wa.me/<number-with-country-code>?text=<url-encoded message>
export function whatsappUrl(number, message = '') {
  const digits = String(number || '').replace(/\D/g, '');
  return `https://wa.me/${digits}${message ? `?text=${encodeURIComponent(message)}` : ''}`;
}
