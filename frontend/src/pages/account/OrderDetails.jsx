import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Download, MessageCircle } from 'lucide-react';
import api, { errMsg } from '../../services/api.js';
import useFetch from '../../hooks/useFetch.js';
import { useSettings } from '../../context/SettingsContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { Alert, ErrorBox, Loader, PageHeader, StatusBadge } from '../../components/ui.jsx';
import { downloadInvoice } from '../../utils/download.js';
import { buildOrderMessage, whatsappUrl } from '../../utils/whatsapp.js';
import { formatDate, money } from '../../utils/format.js';

const FLOW = ['PENDING', 'CONTACTED', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'];

export function OrderTracker({ order }) {
  if (order.status === 'CANCELLED') return <Alert>This order was cancelled.</Alert>;
  const idx = FLOW.indexOf(order.status);
  return (
    <ol className="grid grid-cols-3 gap-2 sm:grid-cols-6">
      {FLOW.map((s, i) => <li key={s} className={`rounded-lg px-2 py-2 text-center text-xs font-semibold ${i <= idx ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-400'}`}>{s}</li>)}
    </ol>
  );
}

export default function OrderDetails() {
  const { id } = useParams();
  const { settings } = useSettings();
  const toast = useToast();
  const { data: order, loading, error, reload } = useFetch(() => api.get(`/me/orders/${id}`).then((r) => r.data.order), [id]);
  const [busy, setBusy] = useState(false);
  if (loading) return <Loader />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;

  const cancel = async () => {
    if (!window.confirm('Cancel this order?')) return;
    setBusy(true);
    try { await api.post(`/me/orders/${id}/cancel`); toast.success('Order cancelled'); reload(); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  return (
    <>
      <PageHeader title={`Order ${order.orderNumber}`} subtitle={`Placed on ${formatDate(order.createdAt, true)}`} actions={<>
        {settings.whatsappNumber && <a className="btn btn-sm bg-green-600 text-white hover:bg-green-700" target="_blank" rel="noreferrer" href={whatsappUrl(settings.whatsappNumber, buildOrderMessage(order))}><MessageCircle className="h-4 w-4" />WhatsApp</a>}
        <button className="btn-primary btn-sm" onClick={() => downloadInvoice(order).catch((e) => toast.error(errMsg(e)))}><Download className="h-4 w-4" />Invoice</button>
        {order.status === 'PENDING' && <button className="btn-outline btn-sm text-red-600" disabled={busy} onClick={cancel}>Cancel order</button>}
      </>} />
      <div className="space-y-5">
        <div className="card space-y-4 p-6"><div className="flex flex-wrap items-center gap-3"><StatusBadge status={order.status} /><span className="text-sm text-slate-500">Payment: <strong>{order.paymentStatus === 'PAID' ? 'Paid' : 'Pending'}</strong></span></div><OrderTracker order={order} /></div>
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[480px]"><thead className="border-b border-slate-100"><tr><th className="th">Product</th><th className="th text-right">Price</th><th className="th text-right">Qty</th><th className="th text-right">Subtotal</th></tr></thead>
            <tbody className="divide-y divide-slate-100">{order.items.map((i) => <tr key={i.id}><td className="td">{i.productName}</td><td className="td text-right">{money(i.unitPrice)}</td><td className="td text-right">{i.quantity}</td><td className="td text-right font-medium">{money(i.lineTotal)}</td></tr>)}</tbody>
            <tfoot><tr className="border-t border-slate-200"><td colSpan="3" className="td text-right font-bold">Total</td><td className="td text-right text-lg font-bold">{money(order.total)}</td></tr></tfoot></table>
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          <div className="card p-5 text-sm"><h2 className="mb-2 font-semibold">Delivery address</h2><p className="whitespace-pre-line text-slate-600">{order.deliveryAddress}</p></div>
          <div className="card p-5 text-sm"><h2 className="mb-2 font-semibold">Contact</h2><p className="text-slate-600">{order.customerName}<br />{order.customerPhone}<br />{order.customerEmail}</p>{order.notes && <p className="mt-3 text-slate-600"><strong>Instructions:</strong> {order.notes}</p>}</div>
        </div>
        <p className="text-xs text-slate-500">Questions about this order? <Link to="/contact" className="text-brand-700 hover:underline">Contact us</Link>.</p>
      </div>
    </>
  );
}
