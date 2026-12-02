import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { errMsg, fieldErrors } from '../services/api.js';
import { Alert, Field } from '../components/ui.jsx';

export default function Register() {
  const { user, register } = useAuth();
  const nav = useNavigate();
  const from = useLocation().state?.from || '/account';
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [error, setError] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to={from} replace />;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault(); setError(''); setErrors({}); setBusy(true);
    try { await register(form); nav(from, { replace: true }); }
    catch (err) { setError(errMsg(err)); setErrors(fieldErrors(err)); } finally { setBusy(false); }
  };
  return (
    <div className="container-page flex justify-center py-14">
      <form onSubmit={submit} className="card w-full max-w-md space-y-4 p-8">
        <h1 className="text-2xl font-bold">Create your account</h1>
        <Alert>{error}</Alert>
        <Field label="Full name" error={errors.name}><input className="input" required value={form.name} onChange={set('name')} autoComplete="name" /></Field>
        <Field label="Email" error={errors.email}><input className="input" type="email" required value={form.email} onChange={set('email')} autoComplete="email" /></Field>
        <Field label="Phone number" error={errors.phone}><input className="input" type="tel" required value={form.phone} onChange={set('phone')} autoComplete="tel" placeholder="+91 98765 43210" /></Field>
        <Field label="Password" error={errors.password} hint="At least 8 characters with a letter and a number."><input className="input" type="password" required minLength={8} value={form.password} onChange={set('password')} autoComplete="new-password" /></Field>
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
        <p className="text-center text-sm text-slate-500">Already registered? <Link to="/login" className="font-semibold text-brand-700 hover:underline">Log in</Link></p>
      </form>
    </div>
  );
}
