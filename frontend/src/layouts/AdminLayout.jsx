import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { ExternalLink, FolderTree, LayoutDashboard, LogOut, Menu, Package, Settings, ShoppingBag, Users, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';

const items = [['/admin', 'Dashboard', LayoutDashboard, true], ['/admin/products', 'Products', Package], ['/admin/categories', 'Categories', FolderTree], ['/admin/orders', 'Orders', ShoppingBag], ['/admin/customers', 'Customers', Users], ['/admin/settings', 'Website settings', Settings]];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const { settings } = useSettings();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const link = ({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-white/15 text-white' : 'text-blue-100 hover:bg-white/10'}`;
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[250px_1fr]">
      <aside className={`${open ? 'block' : 'hidden'} bg-brand-900 p-4 lg:sticky lg:top-0 lg:block lg:h-screen`}>
        <div className="mb-6 px-2 text-lg font-extrabold text-white">{settings.businessName}<div className="text-xs font-medium text-blue-200">Admin panel</div></div>
        <nav className="space-y-1" onClick={() => setOpen(false)}>
          {items.map(([to, label, Icon, end]) => <NavLink key={to} to={to} end={end} className={link}><Icon className="h-4 w-4" />{label}</NavLink>)}
          <Link to="/" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-blue-100 hover:bg-white/10"><ExternalLink className="h-4 w-4" />View website</Link>
        </nav>
      </aside>
      <div className="min-w-0">
        <header className="flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4">
          <button className="rounded-lg p-2 hover:bg-slate-100 lg:hidden" onClick={() => setOpen(!open)} aria-label="Menu">{open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
          <span className="ml-auto mr-3 text-sm text-slate-600">{user?.name}</span>
          <button className="btn-outline btn-sm" onClick={async () => { await logout(); nav('/admin/login'); }}><LogOut className="h-4 w-4" />Log out</button>
        </header>
        <main className="p-4 sm:p-6"><Outlet /></main>
      </div>
    </div>
  );
}
