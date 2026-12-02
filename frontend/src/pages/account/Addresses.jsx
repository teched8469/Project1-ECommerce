import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import api, { errMsg } from '../../services/api.js';
import useFetch from '../../hooks/useFetch.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import AddressForm from '../../components/AddressForm.jsx';
import { EmptyState, ErrorBox, Loader, PageHeader } from '../../components/ui.jsx';

export default function Addresses() {
  const { user } = useAuth();
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => api.get('/me/addresses').then((r) => r.data.items), []);
  const [editing, setEditing] = useState(null); // null | 'new' | address
  const del = async (a) => {
    if (!window.confirm(`Delete the "${a.label}" address?`)) return;
    try { await api.delete(`/me/addresses/${a.id}`); toast.success('Address deleted'); reload(); } catch (e) { toast.error(errMsg(e)); }
  };
  return (
    <>
      <PageHeader title="Saved addresses" actions={!editing && <button className="btn-primary btn-sm" onClick={() => setEditing('new')}><Plus className="h-4 w-4" />Add address</button>} />
      {editing && (
        <div className="card mb-6 p-6">
          <h2 className="mb-4 font-semibold">{editing === 'new' ? 'New address' : 'Edit address'}</h2>
          <AddressForm address={editing === 'new' ? null : editing} defaultName={user.name} defaultPhone={user.phone || ''} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); toast.success('Address saved'); }} />
        </div>
      )}
      {loading ? <Loader /> : error ? <ErrorBox message={error} onRetry={reload} /> : data.length === 0 ? <EmptyState title="No saved addresses" text="Add an address to speed up checkout." /> : (
        <div className="grid gap-4 sm:grid-cols-2">
          {data.map((a) => (
            <div key={a.id} className="card p-5 text-sm">
              <div className="mb-1 flex items-center gap-2 font-semibold">{a.label}{a.isDefault && <span className="rounded-full bg-brand-100 px-2 py-0.5 text-xs text-brand-700">Default</span>}</div>
              <p className="text-slate-600">{a.fullName}<br />{a.line1}{a.line2 ? `, ${a.line2}` : ''}<br />{a.city}, {a.state} {a.postalCode}<br />{a.phone}</p>
              <div className="mt-3 flex gap-2"><button className="btn-outline btn-sm" onClick={() => setEditing(a)}><Pencil className="h-3.5 w-3.5" />Edit</button><button className="btn-ghost btn-sm text-red-600" onClick={() => del(a)}><Trash2 className="h-3.5 w-3.5" />Delete</button></div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
