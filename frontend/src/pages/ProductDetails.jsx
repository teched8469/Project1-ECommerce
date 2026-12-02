import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ImageOff, ShoppingCart } from 'lucide-react';
import api, { errMsg } from '../services/api.js';
import useFetch from '../hooks/useFetch.js';
import useAddToCart from '../hooks/useAddToCart.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import ProductCard from '../components/ProductCard.jsx';
import { Alert, ErrorBox, Loader, QuantityInput, Stars } from '../components/ui.jsx';
import { discountPercent, effectivePrice, formatDate, hasDiscount, imgUrl, money } from '../utils/format.js';

export default function ProductDetails() {
  const { slug } = useParams();
  const { data, loading, error, reload } = useFetch(() => api.get(`/products/${slug}`).then((r) => r.data), [slug]);
  const { user } = useAuth();
  const addToCart = useAddToCart();
  const toast = useToast();
  const [qty, setQty] = useState(1);
  const [active, setActive] = useState(0);
  const [review, setReview] = useState({ rating: 5, comment: '' });
  const [reviewErr, setReviewErr] = useState('');

  if (loading) return <Loader />;
  if (error) return <div className="container-page py-10"><ErrorBox message={error} onRetry={reload} /></div>;
  const { product: p, reviews, related } = data;
  const images = p.images || [];
  const out = p.stock <= 0;

  const submitReview = async (e) => {
    e.preventDefault(); setReviewErr('');
    try { await api.post(`/me/products/${p.id}/reviews`, review); toast.success('Thanks for your review!'); setReview({ rating: 5, comment: '' }); reload(); }
    catch (err) { setReviewErr(errMsg(err)); }
  };

  return (
    <div className="container-page py-8">
      <nav className="mb-4 text-sm text-slate-500"><Link to="/shop" className="hover:underline">Shop</Link> / <span className="text-slate-800">{p.name}</span></nav>
      <div className="grid gap-8 lg:grid-cols-2">
        <div>
          <div className="aspect-square overflow-hidden rounded-2xl border border-slate-200 bg-white">
            {images[active] ? <img src={imgUrl(images[active].url)} alt={p.name} className="h-full w-full object-contain" /> : <div className="flex h-full items-center justify-center text-slate-300"><ImageOff className="h-16 w-16" /></div>}
          </div>
          {images.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto">
              {images.map((im, i) => <button key={im.id} onClick={() => setActive(i)} className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 ${i === active ? 'border-brand-600' : 'border-transparent'}`}><img src={imgUrl(im.url)} alt="" className="h-full w-full object-cover" /></button>)}
            </div>
          )}
        </div>
        <div>
          <div className="flex flex-wrap gap-2">{p.categories.map((c) => <Link key={c.id} to={`/categories/${c.slug}`} className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">{c.name}</Link>)}</div>
          <h1 className="mt-3 text-3xl font-bold">{p.name}</h1>
          {p.rating && <div className="mt-2 flex items-center gap-2 text-sm text-slate-500"><Stars value={p.rating} />{p.rating} ({p.reviewCount} review{p.reviewCount === 1 ? '' : 's'})</div>}
          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-3xl font-extrabold text-brand-700">{money(effectivePrice(p))}</span>
            {hasDiscount(p) && <><span className="text-lg text-slate-400 line-through">{money(p.price)}</span><span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-700">{discountPercent(p)}% off</span></>}
          </div>
          <p className={`mt-3 text-sm font-semibold ${out ? 'text-red-600' : p.stock <= 5 ? 'text-amber-600' : 'text-green-600'}`}>{out ? 'Out of stock' : p.stock <= 5 ? `Only ${p.stock} left` : 'In stock'}</p>
          <p className="mt-4 whitespace-pre-line text-slate-600">{p.description}</p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <QuantityInput value={qty} max={Math.max(1, p.stock)} onChange={setQty} disabled={out} />
            <button className="btn-primary px-6 py-3" disabled={out} onClick={() => addToCart(p, qty)}><ShoppingCart className="h-4 w-4" />{out ? 'Unavailable' : 'Add to cart'}</button>
          </div>
          {p.specifications?.length > 0 && (
            <div className="mt-8"><h2 className="mb-2 font-semibold">Specifications</h2>
              <dl className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white text-sm">{p.specifications.map((s, i) => <div key={i} className="grid grid-cols-3 gap-2 px-4 py-2.5"><dt className="text-slate-500">{s.label}</dt><dd className="col-span-2">{s.value}</dd></div>)}</dl>
            </div>
          )}
        </div>
      </div>

      <section className="mt-14">
        <h2 className="mb-4 text-2xl font-bold">Customer reviews</h2>
        {reviews.length === 0 ? <p className="text-sm text-slate-500">No reviews yet.</p> : (
          <div className="grid gap-4 md:grid-cols-2">{reviews.map((r) => <div key={r.id} className="card p-5"><Stars value={r.rating} />{r.comment && <p className="mt-2 text-sm text-slate-600">{r.comment}</p>}<p className="mt-3 text-xs text-slate-500">{r.author} · {formatDate(r.createdAt)}</p></div>)}</div>
        )}
        {user?.role === 'CUSTOMER' && (
          <form onSubmit={submitReview} className="card mt-6 max-w-xl space-y-3 p-5">
            <h3 className="font-semibold">Write a review</h3>
            <p className="text-xs text-slate-500">You can review products from orders that have been delivered.</p>
            <Alert>{reviewErr}</Alert>
            <select className="input" value={review.rating} onChange={(e) => setReview({ ...review, rating: Number(e.target.value) })}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} star{n > 1 ? 's' : ''}</option>)}</select>
            <textarea className="input" rows="3" maxLength="1000" placeholder="Share your experience (optional)" value={review.comment} onChange={(e) => setReview({ ...review, comment: e.target.value })} />
            <button className="btn-primary btn-sm">Submit review</button>
          </form>
        )}
      </section>

      {related.length > 0 && (
        <section className="mt-14"><h2 className="mb-4 text-2xl font-bold">Related products</h2><div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">{related.map((r) => <ProductCard key={r.id} product={r} />)}</div></section>
      )}
    </div>
  );
}
