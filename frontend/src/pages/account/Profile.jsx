import { useState } from 'react';
import api, { errMsg, fieldErrors } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { Alert, Field, PageHeader } from '../../components/ui.jsx';

export default function Profile() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ name: user.name, phone: user.phone || '' });
  const [error, setError] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setError(''); setErrors({}); setBusy(true);
    try { const r = await api.put('/me/profile', form); setUser(r.data.user); toast.success('Profile updated'); }
    catch (err) { setError(errMsg(err)); setErrors(fieldErrors(err)); } finally { setBusy(false); }
  };
  return (
    <>
      <PageHeader title="Profile" />
      <form onSubmit={submit} className="card max-w-lg space-y-4 p-6">
        <Alert>{error}</Alert>
        <Field label="Full name" error={errors.name}><input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
        <Field label="Email" hint="Email cannot be changed."><input className="input bg-slate-50" value={user.email} disabled /></Field>
        <Field label="Phone" error={errors.phone}><input className="input" type="tel" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
        <button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
      </form>
    </>
  );
}
