import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import api from '../../services/api.js';
import useFetch from '../../hooks/useFetch.js';
import { EmptyState, ErrorBox, Loader, PageHeader, Pagination, StatusBadge } from '../../components/ui.jsx';
import { ORDER_STATUSES, formatDate, money } from '../../utils/format.js';

export default function AdminOrders() {
  const [params] = useSearchParams();
  const [q, setQ] = useState(''); const [search, setSearch] = useState('');
  const [status, setStatus] = useState(params.get('status') || ''); const [page, setPage] = useState(1);
  useEffect(() => { const t = setTimeout(() => { setSearch(q); setPage(1); }, 350); return () => clearTimeout(t); }, [q]);
  const { data, loading, error, reload } = useFetch(() => api.get('/admin/orders', { params: { q: search, status, page } }).then((r) => r.data), [search, status, page]);
  return (
    <>
      <PageHeader title="Orders" />
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:max-w-2xl">
        <div className="relative"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input className="input pl-9" placeholder="Order no., name or phone…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <select className="input" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">All statuses</option>{ORDER_STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
      </div>
      {loading ? <Loader /> : error ? <ErrorBox message={error} onRetry={reload} /> : data.items.length === 0 ? <EmptyState title="No orders found" /> : (
        <>
          <div className="card overflow-x-auto"><table className="w-full min-w-[720px]"><thead className="border-b border-slate-100 bg-slate-50"><tr><th className="th">Order</th><th className="th">Customer</th><th className="th">Date</th><th className="th text-right">Items</th><th className="th">Status</th><th className="th">Payment</th><th className="th text-right">Total</th></tr></thead>
            <tbody className="divide-y divide-slate-100">{data.items.map((o) => <tr key={o.id}><td className="td"><Link className="font-medium text-brand-700 hover:underline" to={`/admin/orders/${o.id}`}>{o.orderNumber}</Link></td><td className="td">{o.customerName}<div className="text-xs text-slate-500">{o.customerPhone}</div></td><td className="td">{formatDate(o.createdAt)}</td><td className="td text-right">{o._count.items}</td><td className="td"><StatusBadge status={o.status} /></td><td className="td">{o.paymentStatus === 'PAID' ? 'Paid' : 'Pending'}</td><td className="td text-right font-medium">{money(o.total)}</td></tr>)}</tbody></table></div>
          <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />
        </>
      )}
    </>
  );
}
