import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { LogIn, Menu, Search, ShoppingCart, Store, User, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import { imgUrl } from '../utils/format.js';

const links = [['/', 'Home'], ['/shop', 'Shop'], ['/categories', 'Categories'], ['/about', 'About'], ['/contact', 'Contact']];

export default function Navbar() {
  const { user } = useAuth();
  const { cart } = useCart();
  const { settings } = useSettings();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const logo = imgUrl(settings.logoUrl);

  const search = (e) => { e.preventDefault(); nav(`/shop${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`); setOpen(false); };
  const linkCls = ({ isActive }) => `text-sm font-medium transition hover:text-brand-700 ${isActive ? 'text-brand-700' : 'text-slate-600'}`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="container-page flex h-16 items-center gap-4">
        <Link to="/" className="flex items-center gap-2 text-lg font-extrabold text-brand-800">
          {logo ? <img src={logo} alt="" className="h-9 w-9 rounded-lg object-contain" /> : <Store className="h-6 w-6 text-brand-600" />}
          {/* <img src="../src/images/logo.png" alt="" className='h-9 w-9' /> */}
          <span className="max-w-[10rem] truncate">{settings.businessName}</span>
        </Link>
        <nav className="ml-6 hidden items-center gap-6 lg:flex">{links.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'} className={linkCls}>{label}</NavLink>)}</nav>
        <form onSubmit={search} className="ml-auto hidden max-w-xs flex-1 md:block">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products…" className="input rounded-full pl-9" aria-label="Search products" />
          </div>
        </form>
        <div className="ml-auto flex items-center gap-1 md:ml-0">
          {user ? (
            <Link to={user.role === 'ADMIN' ? '/admin' : '/account'} className="btn-ghost btn-sm"><User className="h-4 w-4" /><span className="hidden sm:inline">{user.name.split(' ')[0]}</span></Link>
          ) : (
            <Link to="/login" className="btn-ghost btn-sm"><LogIn className="h-4 w-4" /><span className="hidden sm:inline">Login</span></Link>
          )}
          <Link to="/cart" className="relative rounded-xl p-2 text-slate-700 hover:bg-slate-100" aria-label="Shopping cart">
            <ShoppingCart className="h-5 w-5" />
            {cart.itemCount > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-brand-600 px-1 text-[11px] font-bold text-white">{cart.itemCount}</span>}
          </Link>
          <button className="rounded-xl p-2 hover:bg-slate-100 lg:hidden" onClick={() => setOpen(!open)} aria-label="Toggle menu">{open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
        </div>
      </div>
      {open && (
        <div className="border-t border-slate-200 bg-white px-4 pb-4 lg:hidden">
          <form onSubmit={search} className="py-3"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products…" className="input" aria-label="Search products" /></form>
          <nav className="flex flex-col">{links.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)} className={(s) => `${linkCls(s)} py-2.5`}>{label}</NavLink>)}</nav>
        </div>
      )}
    </header>
  );
}
