import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Plus, Trash2 } from 'lucide-react';
import api, { errMsg, fieldErrors } from '../../services/api.js';
import useFetch from '../../hooks/useFetch.js';
import { useToast } from '../../context/ToastContext.jsx';
import ImageUploader from '../../components/ImageUploader.jsx';
import { Alert, ErrorBox, Field, Loader, PageHeader } from '../../components/ui.jsx';

const blank = { name: '', description: '', price: '', discountPrice: '', stock: 0, isActive: true, isFeatured: false, categoryIds: [], specifications: [] };

// One form for both "Add product" and "Edit product".
export default function ProductForm() {
  const { id } = useParams();
  const editing = !!id;
  const nav = useNavigate();
  const toast = useToast();
  const cats = useFetch(() => api.get('/admin/categories').then((r) => r.data.items), []);
  const existing = useFetch(() => (editing ? api.get(`/admin/products/${id}`).then((r) => r.data.product) : Promise.resolve(null)), [id]);
  const [form, setForm] = useState(blank);
  const [files, setFiles] = useState([]);
  const [removed, setRemoved] = useState([]);
  const [error, setError] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const p = existing.data;
    if (p) setForm({ name: p.name, description: p.description, price: p.price, discountPrice: p.discountPrice ?? '', stock: p.stock, isActive: p.isActive, isFeatured: p.isFeatured, categoryIds: p.categories.map((c) => c.id), specifications: p.specifications || [] });
  }, [existing.data]);

  if (cats.loading || existing.loading) return <Loader />;
  if (existing.error) return <ErrorBox message={existing.error} />;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const toggleCat = (cid) => setForm({ ...form, categoryIds: form.categoryIds.includes(cid) ? form.categoryIds.filter((x) => x !== cid) : [...form.categoryIds, cid] });
  const setSpec = (i, k, v) => setForm({ ...form, specifications: form.specifications.map((s, j) => (j === i ? { ...s, [k]: v } : s)) });

  const submit = async (e) => {
    e.preventDefault(); setError(''); setErrors({}); setBusy(true);
    const fd = new FormData();
    Object.entries({ ...form, categoryIds: JSON.stringify(form.categoryIds), specifications: JSON.stringify(form.specifications.filter((s) => s.label.trim() && s.value.trim())), removeImageIds: JSON.stringify(removed) }).forEach(([k, v]) => fd.append(k, v));
    files.forEach((f) => fd.append('images', f));
    try {
      if (editing) await api.put(`/admin/products/${id}`, fd); else await api.post('/admin/products', fd);
      toast.success(editing ? 'Product updated' : 'Product created');
      nav('/admin/products');
    } catch (err) { setError(errMsg(err)); setErrors(fieldErrors(err)); window.scrollTo(0, 0); setBusy(false); }
  };

  return (
    <>
      <PageHeader title={editing ? 'Edit product' : 'Add product'} actions={<Link to="/admin/products" className="btn-outline btn-sm">Back to products</Link>} />
      <form onSubmit={submit} className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Alert>{error}</Alert>
          <section className="card space-y-4 p-6">
            <Field label="Product name" error={errors.name}><input className="input" required value={form.name} onChange={set('name')} /></Field>
            <Field label="Description" error={errors.description}><textarea className="input" rows="5" value={form.description} onChange={set('description')} /></Field>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Price (₹)" error={errors.price}><input className="input" type="number" min="0.01" step="0.01" required value={form.price} onChange={set('price')} /></Field>
              <Field label="Discounted price (₹)" error={errors.discountPrice} hint="Optional. Must be lower than price."><input className="input" type="number" min="0.01" step="0.01" value={form.discountPrice} onChange={set('discountPrice')} /></Field>
              <Field label="Stock quantity" error={errors.stock}><input className="input" type="number" min="0" step="1" required value={form.stock} onChange={set('stock')} /></Field>
            </div>
          </section>
          <section className="card p-6">
            <h2 className="mb-3 font-semibold">Images</h2>
            <ImageUploader existing={existing.data?.images || []} removedIds={removed} files={files} onFiles={setFiles} onRemoveExisting={(i) => setRemoved([...removed, i])} />
          </section>
          <section className="card space-y-3 p-6">
            <div className="flex items-center justify-between"><h2 className="font-semibold">Specifications</h2><button type="button" className="btn-outline btn-sm" onClick={() => setForm({ ...form, specifications: [...form.specifications, { label: '', value: '' }] })}><Plus className="h-4 w-4" />Add row</button></div>
            {form.specifications.length === 0 && <p className="text-sm text-slate-500">Optional: e.g. Material – Cotton, Weight – 250 g.</p>}
            {form.specifications.map((s, i) => (
              <div key={i} className="flex gap-2"><input className="input" placeholder="Label" value={s.label} onChange={(e) => setSpec(i, 'label', e.target.value)} /><input className="input" placeholder="Value" value={s.value} onChange={(e) => setSpec(i, 'value', e.target.value)} /><button type="button" className="btn-ghost btn-sm text-red-600" onClick={() => setForm({ ...form, specifications: form.specifications.filter((_, j) => j !== i) })} aria-label="Remove row"><Trash2 className="h-4 w-4" /></button></div>
            ))}
          </section>
        </div>
        <aside className="space-y-6">
          <section className="card space-y-3 p-6">
            <h2 className="font-semibold">Visibility</h2>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />Active (visible in shop)</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} />Show in “Featured products”</label>
          </section>
          <section className="card p-6">
            <h2 className="mb-1 font-semibold">Categories</h2><p className="mb-3 text-xs text-slate-500">A product can be in several categories.</p>
            {cats.data.length === 0 ? <p className="text-sm text-slate-500">No categories yet. <Link to="/admin/categories/new" className="text-brand-700 underline">Create one</Link>.</p> : (
              <div className="max-h-64 space-y-2 overflow-y-auto">{cats.data.map((c) => <label key={c.id} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.categoryIds.includes(c.id)} onChange={() => toggleCat(c.id)} />{c.name}{!c.isActive && <span className="text-xs text-slate-400">(inactive)</span>}</label>)}</div>
            )}
          </section>
          <button className="btn-primary w-full py-3" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Create product'}</button>
        </aside>
      </form>
    </>
  );
}
