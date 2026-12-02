import { Link } from 'react-router-dom';
import { ImageOff, Pencil, Plus, Trash2 } from 'lucide-react';
import api, { errMsg } from '../../services/api.js';
import useFetch from '../../hooks/useFetch.js';
import { useToast } from '../../context/ToastContext.jsx';
import { EmptyState, ErrorBox, Loader, PageHeader } from '../../components/ui.jsx';
import { imgUrl } from '../../utils/format.js';

export default function AdminCategories() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => api.get('/admin/categories').then((r) => r.data.items), []);
  const toggle = async (c) => {
    const fd = new FormData();
    Object.entries({ name: c.name, description: c.description || '', sortOrder: c.sortOrder, isActive: !c.isActive }).forEach(([k, v]) => fd.append(k, v));
    try { await api.put(`/admin/categories/${c.id}`, fd); reload(); } catch (e) { toast.error(errMsg(e)); }
  };
  const del = async (c) => {
    if (!window.confirm(`Delete "${c.name}"? Its products will not be deleted.`)) return;
    try { await api.delete(`/admin/categories/${c.id}`); toast.success('Category deleted'); reload(); } catch (e) { toast.error(errMsg(e)); }
  };
  return (
    <>
      <PageHeader title="Categories" actions={<Link to="/admin/categories/new" className="btn-primary btn-sm"><Plus className="h-4 w-4" />Add category</Link>} />
      {loading ? <Loader /> : error ? <ErrorBox message={error} onRetry={reload} /> : data.length === 0 ? <EmptyState title="No categories yet" text="Customers can only browse categories that you create." action={<Link to="/admin/categories/new" className="btn-primary btn-sm">Add category</Link>} /> : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[560px]"><thead className="border-b border-slate-100 bg-slate-50"><tr><th className="th">Category</th><th className="th text-right">Products</th><th className="th text-right">Order</th><th className="th">Status</th><th className="th" /></tr></thead>
            <tbody className="divide-y divide-slate-100">{data.map((c) => (
              <tr key={c.id}>
                <td className="td"><div className="flex items-center gap-3"><div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-slate-100">{c.imageUrl ? <img src={imgUrl(c.imageUrl)} alt="" className="h-full w-full object-cover" /> : <ImageOff className="m-3.5 h-5 w-5 text-slate-300" />}</div><div><div className="font-medium">{c.name}</div><div className="text-xs text-slate-500">/{c.slug}</div></div></div></td>
                <td className="td text-right">{c.productCount}</td><td className="td text-right">{c.sortOrder}</td>
                <td className="td"><button onClick={() => toggle(c)} className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${c.isActive ? 'bg-green-100 text-green-800' : 'bg-slate-200 text-slate-600'}`}>{c.isActive ? 'Active' : 'Inactive'}</button></td>
                <td className="td"><div className="flex justify-end gap-1"><Link to={`/admin/categories/${c.id}/edit`} className="btn-ghost btn-sm" aria-label="Edit"><Pencil className="h-4 w-4" /></Link><button className="btn-ghost btn-sm text-red-600" onClick={() => del(c)} aria-label="Delete"><Trash2 className="h-4 w-4" /></button></div></td>
              </tr>))}</tbody></table>
        </div>
      )}
    </>
  );
}
