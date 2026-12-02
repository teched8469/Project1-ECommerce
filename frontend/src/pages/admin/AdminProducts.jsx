import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ImageOff, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import api, { errMsg } from '../../services/api.js';
import useFetch from '../../hooks/useFetch.js';
import { useToast } from '../../context/ToastContext.jsx';
import { EmptyState, ErrorBox, Loader, PageHeader, Pagination } from '../../components/ui.jsx';
import { effectivePrice, imgUrl, money } from '../../utils/format.js';

export default function AdminProducts() {
  const toast = useToast();
  const [q, setQ] = useState(''); const [search, setSearch] = useState('');
  const [status, setStatus] = useState(''); const [category, setCategory] = useState(''); const [page, setPage] = useState(1);
  useEffect(() => { const t = setTimeout(() => { setSearch(q); setPage(1); }, 350); return () => clearTimeout(t); }, [q]);
  const cats = useFetch(() => api.get('/admin/categories').then((r) => r.data.items), []);
  const { data, loading, error, reload } = useFetch(() => api.get('/admin/products', { params: { q: search, status, category, page } }).then((r) => r.data), [search, status, category, page]);

  const toggle = async (p) => {
    const fd = new FormData();
    Object.entries({ name: p.name, description: p.description, price: p.price, discountPrice: p.discountPrice ?? '', stock: p.stock, isActive: !p.isActive, isFeatured: p.isFeatured, categoryIds: JSON.stringify(p.categories.map((c) => c.id)), specifications: JSON.stringify(p.specifications || []), removeImageIds: '[]' }).forEach(([k, v]) => fd.append(k, v));
    try { await api.put(`/admin/products/${p.id}`, fd); toast.success(p.isActive ? 'Product deactivated' : 'Product activated'); reload(); } catch (e) { toast.error(errMsg(e)); }
  };
  const del = async (p) => {
    if (!window.confirm(`Delete "${p.name}"? Past orders keep their record of this product.`)) return;
    try { await api.delete(`/admin/products/${p.id}`); toast.success('Product deleted'); reload(); } catch (e) { toast.error(errMsg(e)); }
  };
  return (
    <>
      <PageHeader title="Products" actions={<Link to="/admin/products/new" className="btn-primary btn-sm"><Plus className="h-4 w-4" />Add product</Link>} />
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <div className="relative"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input className="input pl-9" placeholder="Search products…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <select className="input" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option><option value="low">Low stock (5 or fewer)</option></select>
        <select className="input" value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}><option value="">All categories</option>{cats.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
      </div>
      {loading ? <Loader /> : error ? <ErrorBox message={error} onRetry={reload} /> : data.items.length === 0 ? <EmptyState title="No products found" action={<Link to="/admin/products/new" className="btn-primary btn-sm">Add your first product</Link>} /> : (
        <>
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[720px]"><thead className="border-b border-slate-100 bg-slate-50"><tr><th className="th">Product</th><th className="th">Categories</th><th className="th text-right">Price</th><th className="th text-right">Stock</th><th className="th">Status</th><th className="th" /></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {data.items.map((p) => (
                  <tr key={p.id}>
                    <td className="td"><div className="flex items-center gap-3"><div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-slate-100">{p.images[0] ? <img src={imgUrl(p.images[0].url)} alt="" className="h-full w-full object-cover" /> : <ImageOff className="m-3.5 h-5 w-5 text-slate-300" />}</div><div><div className="font-medium">{p.name}</div>{p.isFeatured && <span className="text-xs text-brand-700">★ Featured</span>}</div></div></td>
                    <td className="td text-slate-500">{p.categories.map((c) => c.name).join(', ') || '—'}</td>
                    <td className="td text-right">{money(effectivePrice(p))}</td>
                    <td className={`td text-right font-medium ${p.stock <= 5 ? 'text-red-600' : ''}`}>{p.stock}</td>
                    <td className="td"><button onClick={() => toggle(p)} className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${p.isActive ? 'bg-green-100 text-green-800' : 'bg-slate-200 text-slate-600'}`} title="Click to toggle">{p.isActive ? 'Active' : 'Inactive'}</button></td>
                    <td className="td"><div className="flex justify-end gap-1"><Link to={`/admin/products/${p.id}/edit`} className="btn-ghost btn-sm" aria-label="Edit"><Pencil className="h-4 w-4" /></Link><button className="btn-ghost btn-sm text-red-600" onClick={() => del(p)} aria-label="Delete"><Trash2 className="h-4 w-4" /></button></div></td>
                  </tr>
                ))}
              </tbody></table>
          </div>
          <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />
        </>
      )}
    </>
  );
}
