import { Link, useParams } from 'react-router-dom';
import api, { errMsg } from '../../services/api.js';
import useFetch from '../../hooks/useFetch.js';
import { useToast } from '../../context/ToastContext.jsx';
import { ErrorBox, Loader, PageHeader, StatusBadge } from '../../components/ui.jsx';
import { formatDate, money } from '../../utils/format.js';

export default function CustomerDetails() {
  const { id } = useParams();
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => api.get(`/admin/customers/${id}`).then((r) => r.data), [id]);
  if (loading) return <Loader />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  const { customer: c, orders, stats } = data;
  const toggle = async () => {
    if (c.isActive && !window.confirm('Deactivate this account? The customer will be signed out and unable to log in.')) return;
    try { await api.patch(`/admin/customers/${id}/status`, { isActive: !c.isActive }); toast.success(c.isActive ? 'Account deactivated' : 'Account activated'); reload(); } catch (e) { toast.error(errMsg(e)); }
  };
  return (
    <>
      <PageHeader title={c.name} subtitle={`Customer since ${formatDate(c.createdAt)}`} actions={<><Link to="/admin/customers" className="btn-outline btn-sm">Back</Link><button className={c.isActive ? 'btn-danger btn-sm' : 'btn-primary btn-sm'} onClick={toggle}>{c.isActive ? 'Deactivate account' : 'Activate account'}</button></>} />
      <div className="grid gap-4 sm:grid-cols-3">
        {[['Orders', stats.orderCount], ['Delivered', stats.delivered], ['Total ordered (excl. cancelled)', money(stats.totalSpent)]].map(([l, v]) => <div key={l} className="card p-5"><div className="text-2xl font-bold">{v}</div><div className="text-sm text-slate-500">{l}</div></div>)}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="card p-5 text-sm"><h2 className="mb-2 font-semibold">Contact details</h2><p className="text-slate-600">{c.email}<br />{c.phone || 'No phone'}</p><p className="mt-2">Status: <strong>{c.isActive ? 'Active' : 'Deactivated'}</strong></p></div>
        <div className="card p-5 text-sm"><h2 className="mb-2 font-semibold">Saved addresses ({c.addresses.length})</h2>{c.addresses.length === 0 ? <p className="text-slate-500">None.</p> : <ul className="space-y-2 text-slate-600">{c.addresses.map((a) => <li key={a.id}><strong>{a.label}:</strong> {a.line1}, {a.city}, {a.state} {a.postalCode}</li>)}</ul>}</div>
      </div>
      <div className="card mt-6 overflow-x-auto"><h2 className="p-5 font-semibold">Order history</h2>
        <table className="w-full min-w-[480px]"><thead className="border-y border-slate-100 bg-slate-50"><tr><th className="th">Order</th><th className="th">Date</th><th className="th">Status</th><th className="th text-right">Total</th></tr></thead>
          <tbody className="divide-y divide-slate-100">{orders.length === 0 && <tr><td colSpan="4" className="td text-center text-slate-500">No orders yet.</td></tr>}{orders.map((o) => <tr key={o.id}><td className="td"><Link className="font-medium text-brand-700 hover:underline" to={`/admin/orders/${o.id}`}>{o.orderNumber}</Link></td><td className="td">{formatDate(o.createdAt)}</td><td className="td"><StatusBadge status={o.status} /></td><td className="td text-right">{money(o.total)}</td></tr>)}</tbody></table></div>
    </>
  );
}
