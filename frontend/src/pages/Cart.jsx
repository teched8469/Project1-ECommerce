import { Link, useNavigate } from 'react-router-dom';
import { ImageOff, ShoppingBag, Trash2 } from 'lucide-react';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { errMsg } from '../services/api.js';
import { EmptyState, Loader, QuantityInput } from '../components/ui.jsx';
import { imgUrl, money } from '../utils/format.js';

export default function Cart() {
  const { cart, loading, setQuantity, remove } = useCart();
  const toast = useToast();
  const nav = useNavigate();
  const safe = async (fn) => { try { await fn(); } catch (e) { toast.error(errMsg(e)); } };
  const blocked = cart.items.some((i) => i.problem);

  if (loading && cart.items.length === 0) return <Loader />;
  return (
    <div className="container-page py-8">
      <h1 className="mb-6 text-3xl font-bold">Your cart</h1>
      {cart.items.length === 0 ? (
        <EmptyState icon={ShoppingBag} title="Your cart is empty" text="Add some products and they will show up here." action={<Link to="/shop" className="btn-primary">Start shopping</Link>} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
          <div className="space-y-3">
            {cart.items.map((i) => (
              <div key={i.productId} className="card flex gap-4 p-4">
                <Link to={`/product/${i.slug}`} className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-slate-100">{i.image ? <img src={imgUrl(i.image)} alt="" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-slate-300"><ImageOff className="h-6 w-6" /></div>}</Link>
                <div className="min-w-0 flex-1">
                  <Link to={`/product/${i.slug}`} className="font-semibold hover:text-brand-700">{i.name}</Link>
                  <div className="text-sm text-slate-500">{money(i.unitPrice)} each</div>
                  {i.problem && <div className="mt-1 text-sm font-medium text-red-600">{i.problem}</div>}
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <QuantityInput value={i.quantity} max={i.stock} disabled={!i.available} onChange={(q) => safe(() => setQuantity(i.productId, q))} />
                    <button className="btn-ghost btn-sm text-red-600" onClick={() => safe(() => remove(i.productId))}><Trash2 className="h-4 w-4" />Remove</button>
                  </div>
                </div>
                <div className="font-bold">{money(i.lineTotal)}</div>
              </div>
            ))}
          </div>
          <aside className="card h-fit space-y-3 p-6">
            <h2 className="font-semibold">Order summary</h2>
            <div className="flex justify-between text-sm"><span className="text-slate-500">Items ({cart.itemCount})</span><span>{money(cart.subtotal)}</span></div>
            <div className="flex justify-between border-t border-slate-100 pt-3 text-lg font-bold"><span>Total</span><span>{money(cart.total)}</span></div>
            <p className="text-xs text-slate-500">Delivery charges and payment are confirmed with you after you place the order.</p>
            {blocked && <p className="text-sm text-red-600">Fix the items marked in red to continue.</p>}
            <button className="btn-primary w-full" disabled={blocked} onClick={() => nav('/checkout')}>Proceed to checkout</button>
          </aside>
        </div>
      )}
    </div>
  );
}
