import { Link } from 'react-router-dom';
import { ImageOff, ShoppingCart } from 'lucide-react';
import { discountPercent, effectivePrice, hasDiscount, imgUrl, money } from '../utils/format.js';
import { Stars } from './ui.jsx';
import useAddToCart from '../hooks/useAddToCart.js';

export default function ProductCard({ product }) {
  const addToCart = useAddToCart();
  const img = imgUrl(product.images?.[0]?.url);
  const out = product.stock <= 0;
  return (
    <div className="group card flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg">
      <Link to={`/product/${product.slug}`} className="relative block aspect-square overflow-hidden bg-slate-100">
        {img ? <img src={img} alt={product.name} loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
          : <div className="flex h-full items-center justify-center text-slate-300"><ImageOff className="h-10 w-10" /></div>}
        {hasDiscount(product) && <span className="absolute left-3 top-3 rounded-full bg-red-600 px-2.5 py-1 text-xs font-bold text-white">{discountPercent(product)}% off</span>}
        {out && <span className="absolute inset-0 flex items-center justify-center bg-white/70 text-sm font-bold text-slate-700">Out of stock</span>}
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <Link to={`/product/${product.slug}`} className="line-clamp-2 font-semibold text-slate-900 hover:text-brand-700">{product.name}</Link>
        {product.rating && <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500"><Stars value={product.rating} />({product.reviewCount})</div>}
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-lg font-bold text-brand-700">{money(effectivePrice(product))}</span>
          {hasDiscount(product) && <span className="text-sm text-slate-400 line-through">{money(product.price)}</span>}
        </div>
        <div className="mt-auto grid grid-cols-2 gap-2 pt-4">
          <Link to={`/product/${product.slug}`} className="btn-outline btn-sm">View details</Link>
          <button className="btn-primary btn-sm" disabled={out} onClick={() => addToCart(product)}><ShoppingCart className="h-4 w-4" />Add</button>
        </div>
      </div>
    </div>
  );
}
