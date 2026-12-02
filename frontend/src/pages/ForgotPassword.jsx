import { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errMsg } from '../services/api.js';
import { Alert, Field } from '../components/ui.jsx';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setError(''); setMsg(''); setBusy(true);
    try { setMsg((await api.post('/auth/forgot-password', { email })).data.message); } catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  };
  return (
    <div className="container-page flex justify-center py-14">
      <form onSubmit={submit} className="card w-full max-w-md space-y-4 p-8">
        <h1 className="text-2xl font-bold">Forgot your password?</h1>
        <p className="text-sm text-slate-500">Enter your email and we will send you a link to choose a new one.</p>
        <Alert>{error}</Alert><Alert type="success">{msg}</Alert>
        <Field label="Email"><input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button>
        <p className="text-center text-sm"><Link to="/login" className="text-brand-700 hover:underline">Back to login</Link></p>
      </form>
    </div>
  );
}
