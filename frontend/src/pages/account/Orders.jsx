import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api.js';
import useFetch from '../../hooks/useFetch.js';
import { EmptyState, ErrorBox, Loader, PageHeader, Pagination, StatusBadge } from '../../components/ui.jsx';
import { formatDate, money } from '../../utils/format.js';

export default function Orders() {
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useFetch(() => api.get('/me/orders', { params: { page } }).then((r) => r.data), [page]);
  return (
    <>
      <PageHeader title="My orders" />
      {loading ? <Loader /> : error ? <ErrorBox message={error} onRetry={reload} /> : data.items.length === 0 ? <EmptyState title="No orders yet" text="When you place an order it will appear here." action={<Link to="/shop" className="btn-primary btn-sm">Start shopping</Link>} /> : (
        <>
          <div className="card divide-y divide-slate-100">
            {data.items.map((o) => (
              <Link key={o.id} to={`/account/orders/${o.id}`} className="block p-5 hover:bg-slate-50">
                <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-semibold">{o.orderNumber}</span><StatusBadge status={o.status} /></div>
                <p className="mt-1 line-clamp-1 text-sm text-slate-500">{o.items.map((i) => `${i.productName} × ${i.quantity}`).join(', ')}</p>
                <div className="mt-2 flex justify-between text-sm"><span className="text-slate-500">{formatDate(o.createdAt)}</span><span className="font-bold">{money(o.total)}</span></div>
              </Link>
            ))}
          </div>
          <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />
        </>
      )}
    </>
  );
}
