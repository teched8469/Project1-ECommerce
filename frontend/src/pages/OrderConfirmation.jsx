import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Download, MessageCircle } from 'lucide-react';
import api, { errMsg } from '../services/api.js';
import useFetch from '../hooks/useFetch.js';
import { useSettings } from '../context/SettingsContext.jsx';
import { Alert, ErrorBox, Loader } from '../components/ui.jsx';
import { downloadInvoice } from '../utils/download.js';
import { buildOrderMessage, whatsappUrl } from '../utils/whatsapp.js';
import { money } from '../utils/format.js';

export default function OrderConfirmation() {
  const { id } = useParams();
  const { settings } = useSettings();
  const { data, loading, error, reload } = useFetch(() => api.get(`/me/orders/${id}`).then((r) => r.data.order), [id]);
  const [dlError, setDlError] = useState('');
  if (loading) return <Loader />;
  if (error) return <div className="container-page py-10"><ErrorBox message={error} onRetry={reload} /></div>;
  const order = data;
  const hasWa = !!settings.whatsappNumber;

  return (
    <div className="container-page max-w-2xl py-12">
      <div className="card space-y-5 p-8">
        <div className="text-center">
          <CheckCircle2 className="mx-auto h-14 w-14 text-green-500" />
          <h1 className="mt-3 text-2xl font-bold">Order placed successfully!</h1>
          <p className="mt-1 text-slate-500">Order number</p>
          <p className="text-xl font-extrabold text-brand-700">{order.orderNumber}</p>
        </div>
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 text-sm">
          {order.items.map((i) => <li key={i.id} className="flex justify-between px-4 py-2.5"><span>{i.productName} × {i.quantity}</span><span className="font-medium">{money(i.lineTotal)}</span></li>)}
          <li className="flex justify-between bg-slate-50 px-4 py-3 font-bold"><span>Total</span><span>{money(order.total)}</span></li>
        </ul>
        <Alert type="info">Payment is <strong>pending</strong>. Please share your order with us on WhatsApp so we can contact you to confirm delivery and payment.</Alert>
        <div className="grid gap-3 sm:grid-cols-2">
          {hasWa
            ? <a className="btn bg-green-600 text-white hover:bg-green-700" target="_blank" rel="noreferrer" href={whatsappUrl(settings.whatsappNumber, buildOrderMessage(order))}><MessageCircle className="h-4 w-4" />Share order on WhatsApp</a>
            : <div className="rounded-xl bg-slate-50 p-3 text-center text-sm text-slate-500">WhatsApp number not set up yet. We will contact you on {order.customerPhone}.</div>}
          <button className="btn-primary" onClick={async () => { setDlError(''); try { await downloadInvoice(order); } catch (e) { setDlError(errMsg(e)); } }}><Download className="h-4 w-4" />Download invoice (PDF)</button>
        </div>
        <Alert type="warn">WhatsApp cannot attach files automatically. If you want to send the invoice, download it and attach it manually in the WhatsApp chat.</Alert>
        <Alert>{dlError}</Alert>
        <div className="flex justify-center gap-4 text-sm"><Link to={`/account/orders/${order.id}`} className="text-brand-700 hover:underline">View order details</Link><Link to="/shop" className="text-brand-700 hover:underline">Continue shopping</Link></div>
      </div>
    </div>
  );
}
