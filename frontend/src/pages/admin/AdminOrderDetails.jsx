import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Download, MessageCircle } from 'lucide-react';
import api, { errMsg } from '../../services/api.js';
import useFetch from '../../hooks/useFetch.js';
import { useToast } from '../../context/ToastContext.jsx';
import { ErrorBox, Loader, PageHeader, StatusBadge } from '../../components/ui.jsx';
import { OrderTracker } from '../account/OrderDetails.jsx';
import { downloadInvoice } from '../../utils/download.js';
import { whatsappUrl } from '../../utils/whatsapp.js';
import { ORDER_STATUSES, formatDate, money } from '../../utils/format.js';

export default function AdminOrderDetails() {
  const { id } = useParams();
  const toast = useToast();
  const { data: order, loading, error, reload } = useFetch(() => api.get(`/admin/orders/${id}`).then((r) => r.data.order), [id]);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (order) setStatus(order.status); }, [order]);
  if (loading) return <Loader />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  const final = ['DELIVERED', 'CANCELLED'].includes(order.status);

  const run = async (fn, okMsg) => { setBusy(true); try { await fn(); toast.success(okMsg); reload(); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); } };
  const saveStatus = () => {
    if (status === 'CANCELLED' && !window.confirm('Cancel this order? Stock will be returned to inventory. This cannot be undone.')) return;
    run(() => api.patch(`/admin/orders/${id}/status`, { status }), 'Order status updated');
  };
  const togglePayment = () => {
    const next = order.paymentStatus === 'PAID' ? 'PENDING' : 'PAID';
    if (next === 'PAID' && !window.confirm('Mark as PAID? Only do this after you have actually received the payment.')) return;
    run(() => api.patch(`/admin/orders/${id}/payment`, { paymentStatus: next }), 'Payment status updated');
  };

  return (
    <>
      <PageHeader title={`Order ${order.orderNumber}`} subtitle={`Placed ${formatDate(order.createdAt, true)}`} actions={<>
        <Link to="/admin/orders" className="btn-outline btn-sm">Back</Link>
        <a className="btn btn-sm bg-green-600 text-white hover:bg-green-700" target="_blank" rel="noreferrer" href={whatsappUrl(order.customerPhone, `Hello ${order.customerName}, regarding your order ${order.orderNumber}…`)}><MessageCircle className="h-4 w-4" />Message customer</a>
        <button className="btn-primary btn-sm" onClick={() => downloadInvoice(order, true).catch((e) => toast.error(errMsg(e)))}><Download className="h-4 w-4" />Invoice</button>
      </>} />
      <div className="space-y-5">
        <div className="card space-y-4 p-6">
          <div className="flex flex-wrap items-center gap-3"><StatusBadge status={order.status} /><span className="text-sm text-slate-500">Payment: <strong>{order.paymentStatus === 'PAID' ? 'Paid' : 'Pending'}</strong></span></div>
          <OrderTracker order={order} />
          <div className="flex flex-wrap items-end gap-3 border-t border-slate-100 pt-4">
            <div><label className="label">Update status</label><select className="input" value={status} disabled={final || busy} onChange={(e) => setStatus(e.target.value)}>{ORDER_STATUSES.map((s) => <option key={s}>{s}</option>)}</select></div>
            <button className="btn-primary" disabled={final || busy || status === order.status} onClick={saveStatus}>Save status</button>
            <button className="btn-outline" disabled={busy || order.status === 'CANCELLED'} onClick={togglePayment}>{order.paymentStatus === 'PAID' ? 'Mark payment as pending' : 'Mark as paid'}</button>
          </div>
          {final && <p className="text-xs text-slate-500">This order is {order.status.toLowerCase()} and its status can no longer be changed.</p>}
        </div>
        <div className="card overflow-x-auto"><table className="w-full min-w-[480px]"><thead className="border-b border-slate-100 bg-slate-50"><tr><th className="th">Product</th><th className="th text-right">Price</th><th className="th text-right">Qty</th><th className="th text-right">Subtotal</th></tr></thead>
          <tbody className="divide-y divide-slate-100">{order.items.map((i) => <tr key={i.id}><td className="td">{i.productName}{!i.productId && <span className="ml-2 text-xs text-slate-400">(product deleted)</span>}</td><td className="td text-right">{money(i.unitPrice)}</td><td className="td text-right">{i.quantity}</td><td className="td text-right font-medium">{money(i.lineTotal)}</td></tr>)}</tbody>
          <tfoot><tr className="border-t border-slate-200"><td colSpan="3" className="td text-right font-bold">Total</td><td className="td text-right text-lg font-bold">{money(order.total)}</td></tr></tfoot></table></div>
        <div className="grid gap-5 md:grid-cols-2">
          <div className="card p-5 text-sm"><h2 className="mb-2 font-semibold">Customer</h2><p className="text-slate-600">{order.customerName}<br />{order.customerPhone}<br />{order.customerEmail}</p>{order.user && <Link className="mt-2 inline-block text-brand-700 hover:underline" to={`/admin/customers/${order.user.id}`}>View customer profile</Link>}{order.notes && <p className="mt-3 text-slate-600"><strong>Instructions:</strong> {order.notes}</p>}</div>
          <div className="card p-5 text-sm"><h2 className="mb-2 font-semibold">Delivery address</h2><p className="whitespace-pre-line text-slate-600">{order.deliveryAddress}</p></div>
        </div>
        <div className="card p-5 text-sm"><h2 className="mb-2 font-semibold">Status history</h2><ul className="space-y-1 text-slate-600">{order.statusLogs.map((l) => <li key={l.id}>{formatDate(l.createdAt, true)} — <StatusBadge status={l.status} /></li>)}</ul></div>
      </div>
    </>
  );
}
