import { Link } from 'react-router-dom';
import { MapPin, Package } from 'lucide-react';
import api from '../../services/api.js';
import useFetch from '../../hooks/useFetch.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { EmptyState, ErrorBox, Loader, StatusBadge } from '../../components/ui.jsx';
import { formatDate, money } from '../../utils/format.js';

export default function Dashboard() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch(async () => {
    const [o, a] = await Promise.all([api.get('/me/orders', { params: { limit: 3 } }), api.get('/me/addresses')]);
    return { orders: o.data, addresses: a.data.items };
  }, []);
  return (
    <div className="space-y-6">
      <div className="card p-6"><h1 className="text-2xl font-bold">Hello, {user.name.split(' ')[0]} 👋</h1><p className="text-sm text-slate-500">{user.email}{user.phone ? ` · ${user.phone}` : ''}</p></div>
      {loading ? <Loader /> : error ? <ErrorBox message={error} onRetry={reload} /> : (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Link to="/account/orders" className="card flex items-center gap-4 p-5 hover:shadow-lg"><Package className="h-8 w-8 text-brand-600" /><div><div className="text-2xl font-bold">{data.orders.total}</div><div className="text-sm text-slate-500">Total orders</div></div></Link>
            <Link to="/account/addresses" className="card flex items-center gap-4 p-5 hover:shadow-lg"><MapPin className="h-8 w-8 text-brand-600" /><div><div className="text-2xl font-bold">{data.addresses.length}</div><div className="text-sm text-slate-500">Saved addresses</div></div></Link>
          </div>
          <div className="card p-6">
            <div className="mb-4 flex items-center justify-between"><h2 className="font-semibold">Recent orders</h2><Link to="/account/orders" className="text-sm text-brand-700 hover:underline">View all</Link></div>
            {data.orders.items.length === 0 ? <EmptyState title="No orders yet" action={<Link to="/shop" className="btn-primary btn-sm">Start shopping</Link>} /> : (
              <ul className="divide-y divide-slate-100">{data.orders.items.map((o) => <li key={o.id}><Link to={`/account/orders/${o.id}`} className="flex flex-wrap items-center justify-between gap-2 py-3 hover:text-brand-700"><span className="font-medium">{o.orderNumber}<span className="block text-xs font-normal text-slate-500">{formatDate(o.createdAt)}</span></span><span className="flex items-center gap-3"><StatusBadge status={o.status} /><span className="font-semibold">{money(o.total)}</span></span></Link></li>)}</ul>
            )}
          </div>
        </>
      )}
    </div>
  );
}
