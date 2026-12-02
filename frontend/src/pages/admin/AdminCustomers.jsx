import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import api from '../../services/api.js';
import useFetch from '../../hooks/useFetch.js';
import { EmptyState, ErrorBox, Loader, PageHeader, Pagination } from '../../components/ui.jsx';
import { formatDate } from '../../utils/format.js';

export default function AdminCustomers() {
  const [q, setQ] = useState(''); const [search, setSearch] = useState(''); const [page, setPage] = useState(1);
  useEffect(() => { const t = setTimeout(() => { setSearch(q); setPage(1); }, 350); return () => clearTimeout(t); }, [q]);
  const { data, loading, error, reload } = useFetch(() => api.get('/admin/customers', { params: { q: search, page } }).then((r) => r.data), [search, page]);
  return (
    <>
      <PageHeader title="Customers" />
      <div className="relative mb-4 max-w-sm"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input className="input pl-9" placeholder="Search name, email or phone…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      {loading ? <Loader /> : error ? <ErrorBox message={error} onRetry={reload} /> : data.items.length === 0 ? <EmptyState title="No customers found" /> : (
        <>
          <div className="card overflow-x-auto"><table className="w-full min-w-[640px]"><thead className="border-b border-slate-100 bg-slate-50"><tr><th className="th">Name</th><th className="th">Contact</th><th className="th">Joined</th><th className="th text-right">Orders</th><th className="th">Status</th></tr></thead>
            <tbody className="divide-y divide-slate-100">{data.items.map((c) => <tr key={c.id}><td className="td"><Link className="font-medium text-brand-700 hover:underline" to={`/admin/customers/${c.id}`}>{c.name}</Link></td><td className="td text-slate-500">{c.email}<br />{c.phone}</td><td className="td">{formatDate(c.createdAt)}</td><td className="td text-right">{c.orderCount}</td><td className="td"><span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${c.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-700'}`}>{c.isActive ? 'Active' : 'Deactivated'}</span></td></tr>)}</tbody></table></div>
          <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />
        </>
      )}
    </>
  );
}
