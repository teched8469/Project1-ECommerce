import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { errMsg, fieldErrors } from '../../services/api.js';
import useFetch from '../../hooks/useFetch.js';
import { useToast } from '../../context/ToastContext.jsx';
import ImageUploader from '../../components/ImageUploader.jsx';
import { Alert, ErrorBox, Field, Loader, PageHeader } from '../../components/ui.jsx';

export default function CategoryForm() {
  const { id } = useParams();
  const editing = !!id;
  const nav = useNavigate();
  const toast = useToast();
  const existing = useFetch(() => (editing ? api.get(`/admin/categories/${id}`).then((r) => r.data.category) : Promise.resolve(null)), [id]);
  const [form, setForm] = useState({ name: '', description: '', sortOrder: 0, isActive: true });
  const [files, setFiles] = useState([]);
  const [removeImage, setRemoveImage] = useState(false);
  const [error, setError] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  useEffect(() => { const c = existing.data; if (c) setForm({ name: c.name, description: c.description || '', sortOrder: c.sortOrder, isActive: c.isActive }); }, [existing.data]);
  if (existing.loading) return <Loader />;
  if (existing.error) return <ErrorBox message={existing.error} />;

  const submit = async (e) => {
    e.preventDefault(); setError(''); setErrors({}); setBusy(true);
    const fd = new FormData();
    Object.entries({ ...form, removeImage }).forEach(([k, v]) => fd.append(k, v));
    if (files[0]) fd.append('image', files[0]);
    try {
      if (editing) await api.put(`/admin/categories/${id}`, fd); else await api.post('/admin/categories', fd);
      toast.success(editing ? 'Category updated' : 'Category created'); nav('/admin/categories');
    } catch (err) { setError(errMsg(err)); setErrors(fieldErrors(err)); setBusy(false); }
  };
  const img = existing.data?.imageUrl ? [{ id: 1, url: existing.data.imageUrl }] : [];
  return (
    <>
      <PageHeader title={editing ? 'Edit category' : 'Add category'} actions={<Link to="/admin/categories" className="btn-outline btn-sm">Back</Link>} />
      <form onSubmit={submit} className="card max-w-2xl space-y-4 p-6">
        <Alert>{error}</Alert>
        <Field label="Name" error={errors.name}><input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
        <Field label="Description" error={errors.description}><textarea className="input" rows="3" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
        <Field label="Image"><ImageUploader multiple={false} existing={img} removedIds={removeImage ? [1] : []} files={files} onFiles={setFiles} onRemoveExisting={() => setRemoveImage(true)} /></Field>
        <Field label="Display order" hint="Lower numbers appear first."><input className="input max-w-[8rem]" type="number" min="0" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: e.target.value })} /></Field>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />Active (visible to customers)</label>
        <button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Create category'}</button>
      </form>
    </>
  );
}
