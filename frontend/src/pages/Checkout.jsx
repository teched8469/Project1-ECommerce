import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import api, { errMsg } from '../services/api.js';
import useFetch from '../hooks/useFetch.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import AddressForm from '../components/AddressForm.jsx';
import { Alert, EmptyState, ErrorBox, Field, Loader } from '../components/ui.jsx';
import { money } from '../utils/format.js';

export default function Checkout() {
  const { user } = useAuth();
  const { cart, loading: cartLoading, refresh } = useCart();
  const nav = useNavigate();
  const addresses = useFetch(() => api.get('/me/addresses').then((r) => r.data.items), []);
  const [addressId, setAddressId] = useState(null);
  const [adding, setAdding] = useState(false);
  const [contact, setContact] = useState({ contactName: user.name, contactPhone: user.phone || '' });
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  // One key per checkout visit: if the button is clicked twice the server returns the SAME order.
  const idempotencyKey = useRef(crypto.randomUUID());

  useEffect(() => { if (addresses.data && addressId == null) setAddressId((addresses.data.find((a) => a.isDefault) || addresses.data[0])?.id ?? null); }, [addresses.data, addressId]);

  if (cartLoading || addresses.loading) return <Loader />;
  if (addresses.error) return <div className="container-page py-10"><ErrorBox message={addresses.error} onRetry={addresses.reload} /></div>;
  if (cart.items.length === 0) return <div className="container-page py-10"><EmptyState title="Your cart is empty" action={<Link to="/shop" className="btn-primary">Go to shop</Link>} /></div>;

  const place = async () => {
    setError(''); setBusy(true);
    try {
      const r = await api.post('/me/orders', { addressId, ...contact, notes: notes || null, idempotencyKey: idempotencyKey.current });
      await refresh();
      nav(`/order-confirmation/${r.data.order.id}`, { replace: true });
    } catch (e) { setError(errMsg(e)); refresh(); setBusy(false); }
  };

  return (
    <div className="container-page py-8">
      <h1 className="mb-6 text-3xl font-bold">Checkout</h1>
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section className="card p-6">
            <h2 className="mb-4 font-semibold">1. Delivery address</h2>
            {addresses.data.length === 0 && !adding && <p className="mb-3 text-sm text-slate-500">You have no saved addresses yet.</p>}
            <div className="grid gap-3 sm:grid-cols-2">
              {addresses.data.map((a) => (
                <label key={a.id} className={`cursor-pointer rounded-xl border-2 p-4 text-sm ${addressId === a.id ? 'border-brand-600 bg-brand-50' : 'border-slate-200'}`}>
                  <input type="radio" name="address" className="mr-2" checked={addressId === a.id} onChange={() => setAddressId(a.id)} />
                  <span className="font-semibold">{a.label}</span>
                  <div className="mt-1 text-slate-600">{a.fullName}<br />{a.line1}{a.line2 ? `, ${a.line2}` : ''}<br />{a.city}, {a.state} {a.postalCode}<br />{a.phone}</div>
                </label>
              ))}
            </div>
            {adding ? (
              <div className="mt-5 border-t border-slate-100 pt-5">
                <AddressForm defaultName={user.name} defaultPhone={user.phone || ''} onCancel={() => setAdding(false)} onSaved={(a) => { addresses.reload(); setAddressId(a.id); setAdding(false); }} />
              </div>
            ) : <button className="btn-outline btn-sm mt-4" onClick={() => setAdding(true)}><Plus className="h-4 w-4" />Add new address</button>}
          </section>

          <section className="card space-y-4 p-6">
            <h2 className="font-semibold">2. Contact details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name"><input className="input" value={contact.contactName} onChange={(e) => setContact({ ...contact, contactName: e.target.value })} /></Field>
              <Field label="Phone (we will call or WhatsApp you)"><input className="input" type="tel" value={contact.contactPhone} onChange={(e) => setContact({ ...contact, contactPhone: e.target.value })} /></Field>
            </div>
            <Field label="Order instructions (optional)"><textarea className="input" rows="3" maxLength="500" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Anything we should know about this order?" /></Field>
          </section>
        </div>

        <aside className="card h-fit space-y-4 p-6">
          <h2 className="font-semibold">3. Review your order</h2>
          <ul className="divide-y divide-slate-100 text-sm">{cart.items.map((i) => <li key={i.productId} className="flex justify-between gap-3 py-2"><span>{i.name} × {i.quantity}{i.problem && <span className="block text-xs text-red-600">{i.problem}</span>}</span><span className="font-medium">{money(i.lineTotal)}</span></li>)}</ul>
          <div className="flex justify-between border-t border-slate-200 pt-3 text-lg font-bold"><span>Total</span><span>{money(cart.total)}</span></div>
          <Alert type="info">No online payment is taken. After you place the order, our team will contact you to confirm delivery and payment.</Alert>
          <Alert>{error}</Alert>
          <button className="btn-primary w-full py-3" disabled={busy || !addressId || cart.items.some((i) => i.problem)} onClick={place}>{busy ? 'Placing order…' : 'Place order'}</button>
          {!addressId && <p className="text-xs text-slate-500">Select or add a delivery address to continue.</p>}
        </aside>
      </div>
    </div>
  );
}
