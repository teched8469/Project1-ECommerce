import { useState } from 'react';
import api, { errMsg, fieldErrors } from '../services/api.js';
import { Alert, Field } from './ui.jsx';

const blank = { label: 'Home', fullName: '', phone: '', line1: '', line2: '', city: '', state: '', postalCode: '', isDefault: false };

// Used on the Addresses page and inside Checkout.
export default function AddressForm({ address, defaultName = '', defaultPhone = '', onSaved, onCancel }) {
  const [form, setForm] = useState(address ? { ...blank, ...address, line2: address.line2 || '' } : { ...blank, fullName: defaultName, phone: defaultPhone });
  const [error, setError] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault(); setError(''); setErrors({}); setBusy(true);
    const { id, userId, createdAt, updatedAt, country, ...body } = form;
    try {
      const r = address ? await api.put(`/me/addresses/${address.id}`, body) : await api.post('/me/addresses', body);
      onSaved(r.data.address);
    } catch (err) { setError(errMsg(err)); setErrors(fieldErrors(err)); } finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <Alert>{error}</Alert>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Label (e.g. Home, Office)" error={errors.label}><input className="input" required value={form.label} onChange={set('label')} /></Field>
        <Field label="Full name" error={errors.fullName}><input className="input" required value={form.fullName} onChange={set('fullName')} /></Field>
        <Field label="Phone" error={errors.phone}><input className="input" type="tel" required value={form.phone} onChange={set('phone')} /></Field>
        <Field label="Postal code" error={errors.postalCode}><input className="input" required value={form.postalCode} onChange={set('postalCode')} /></Field>
      </div>
      <Field label="Address line 1" error={errors.line1}><input className="input" required value={form.line1} onChange={set('line1')} /></Field>
      <Field label="Address line 2 (optional)" error={errors.line2}><input className="input" value={form.line2} onChange={set('line2')} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="City" error={errors.city}><input className="input" required value={form.city} onChange={set('city')} /></Field>
        <Field label="State" error={errors.state}><input className="input" required value={form.state} onChange={set('state')} /></Field>
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isDefault} onChange={(e) => setForm({ ...form, isDefault: e.target.checked })} />Make this my default address</label>
      <div className="flex gap-2">
        <button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save address'}</button>
        {onCancel && <button type="button" className="btn-outline" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}
