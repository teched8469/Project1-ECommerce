import { useState } from 'react';
import api, { errMsg, fieldErrors } from '../../services/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import { Alert, Field, PageHeader } from '../../components/ui.jsx';

export default function AccountSettings() {
  const toast = useToast();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [error, setError] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setError(''); setErrors({});
    if (form.newPassword !== form.confirm) return setError('New passwords do not match.');
    setBusy(true);
    try { await api.put('/me/password', { currentPassword: form.currentPassword, newPassword: form.newPassword }); toast.success('Password changed'); setForm({ currentPassword: '', newPassword: '', confirm: '' }); }
    catch (err) { setError(errMsg(err)); setErrors(fieldErrors(err)); } finally { setBusy(false); }
  };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  return (
    <>
      <PageHeader title="Account settings" subtitle="Change your password" />
      <form onSubmit={submit} className="card max-w-lg space-y-4 p-6">
        <Alert>{error}</Alert>
        <Field label="Current password"><input className="input" type="password" required value={form.currentPassword} onChange={set('currentPassword')} autoComplete="current-password" /></Field>
        <Field label="New password" error={errors.newPassword} hint="At least 8 characters with a letter and a number."><input className="input" type="password" required value={form.newPassword} onChange={set('newPassword')} autoComplete="new-password" /></Field>
        <Field label="Confirm new password"><input className="input" type="password" required value={form.confirm} onChange={set('confirm')} autoComplete="new-password" /></Field>
        <button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Change password'}</button>
      </form>
    </>
  );
}
