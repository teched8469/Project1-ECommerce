import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api, { errMsg } from '../services/api.js';
import { Alert, Field } from '../components/ui.jsx';
import { useToast } from '../context/ToastContext.jsx';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const nav = useNavigate();
  const toast = useToast();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const token = params.get('token');
  const submit = async (e) => {
    e.preventDefault(); setError(''); setBusy(true);
    try { await api.post('/auth/reset-password', { token, password }); toast.success('Password updated. Please log in.'); nav('/login'); }
    catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  };
  if (!token) return <div className="container-page py-14 text-center">This reset link is incomplete. <Link className="text-brand-700 underline" to="/forgot-password">Request a new one</Link>.</div>;
  return (
    <div className="container-page flex justify-center py-14">
      <form onSubmit={submit} className="card w-full max-w-md space-y-4 p-8">
        <h1 className="text-2xl font-bold">Choose a new password</h1>
        <Alert>{error}</Alert>
        <Field label="New password" hint="At least 8 characters with a letter and a number."><input className="input" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" /></Field>
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Saving…' : 'Update password'}</button>
      </form>
    </div>
  );
}
