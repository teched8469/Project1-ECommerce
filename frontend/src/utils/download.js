import api from '../services/api.js';

// Downloads the invoice PDF through Axios so the login cookie is sent (a plain <a href> link could not be protected).
export async function downloadInvoice(order, admin = false) {
  const url = admin ? `/admin/orders/${order.id}/invoice` : `/me/orders/${order.id}/invoice`;
  const res = await api.get(url, { responseType: 'blob' });
  const href = URL.createObjectURL(res.data);
  const a = document.createElement('a');
  a.href = href;
  a.download = `${order.invoice?.invoiceNumber || order.orderNumber}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(href);
}
