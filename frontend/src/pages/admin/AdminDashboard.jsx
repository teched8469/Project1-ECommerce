import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, FolderTree, IndianRupee, Package, ShoppingBag, Users } from 'lucide-react';
import api from '../../services/api.js';
import useFetch from '../../hooks/useFetch.js';
import { ErrorBox, Loader, PageHeader, StatusBadge } from '../../components/ui.jsx';
import { formatDate, money } from '../../utils/format.js';

const Stat = ({ icon: Icon, label, value, to }) => (
  <Link to={to} className="card flex items-center gap-4 p-5 hover:shadow-lg"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><Icon className="h-5 w-5" /></div><div><div className="text-2xl font-bold">{value}</div><div className="text-sm text-slate-500">{label}</div></div></Link>
);

export default function AdminDashboard() {
  const { data, loading, error, reload } = useFetch(() => api.get('/admin/dashboard').then((r) => r.data), []);
  if (loading) return <Loader />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  const { stats, recentOrders, lowStock, monthly } = data;
  const maxSales = Math.max(1, ...monthly.map((m) => m.sales));
  return (
    <>
      <PageHeader title="Dashboard" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat icon={Package} label="Products" value={stats.products} to="/admin/products" />
        <Stat icon={FolderTree} label="Categories" value={stats.categories} to="/admin/categories" />
        <Stat icon={Users} label="Customers" value={stats.customers} to="/admin/customers" />
        <Stat icon={ShoppingBag} label="Total orders" value={stats.orders} to="/admin/orders" />
        <Stat icon={Clock} label="Pending / contacted" value={stats.pending} to="/admin/orders?status=PENDING" />
        <Stat icon={CheckCircle2} label="Delivered" value={stats.completed} to="/admin/orders?status=DELIVERED" />
        <Stat icon={IndianRupee} label="Order value (excl. cancelled)" value={money(stats.totalSales)} to="/admin/orders" />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <div className="card p-5 xl:col-span-2">
          <h2 className="mb-4 font-semibold">Orders over the last 6 months</h2>
          <div className="flex h-44 items-end gap-3">
            {monthly.map((m) => (
              <div key={m.month} className="flex flex-1 flex-col items-center gap-1" title={`${m.orders} orders · ${money(m.sales)}`}>
                <span className="text-xs text-slate-500">{m.orders}</span>
                <div className="w-full rounded-t-lg bg-brand-500" style={{ height: `${Math.max(4, (m.sales / maxSales) * 120)}px` }} />
                <span className="text-xs text-slate-500">{m.month.slice(5)}/{m.month.slice(2, 4)}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card p-5">
          <h2 className="mb-3 font-semibold">Low stock</h2>
          {lowStock.length === 0 ? <p className="text-sm text-slate-500">All products are well stocked.</p> : <ul className="space-y-2 text-sm">{lowStock.map((p) => <li key={p.id} className="flex justify-between"><Link className="hover:underline" to={`/admin/products/${p.id}/edit`}>{p.name}</Link><span className={`font-semibold ${p.stock === 0 ? 'text-red-600' : 'text-amber-600'}`}>{p.stock} left</span></li>)}</ul>}
        </div>
      </div>
      <div className="card mt-6 overflow-x-auto">
        <div className="flex items-center justify-between p-5"><h2 className="font-semibold">Recent orders</h2><Link to="/admin/orders" className="text-sm text-brand-700 hover:underline">View all</Link></div>
        <table className="w-full min-w-[560px]"><thead className="border-y border-slate-100 bg-slate-50"><tr><th className="th">Order</th><th className="th">Customer</th><th className="th">Date</th><th className="th">Status</th><th className="th text-right">Total</th></tr></thead>
          <tbody className="divide-y divide-slate-100">{recentOrders.length === 0 && <tr><td colSpan="5" className="td text-center text-slate-500">No orders yet.</td></tr>}{recentOrders.map((o) => <tr key={o.id}><td className="td"><Link className="font-medium text-brand-700 hover:underline" to={`/admin/orders/${o.id}`}>{o.orderNumber}</Link></td><td className="td">{o.customerName}</td><td className="td">{formatDate(o.createdAt)}</td><td className="td"><StatusBadge status={o.status} /></td><td className="td text-right font-medium">{money(o.total)}</td></tr>)}</tbody></table>
      </div>
    </>
  );
}
