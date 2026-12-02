import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, LogOut, MapPin, Package, Settings, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const items = [['/account', 'Dashboard', LayoutDashboard, true], ['/account/profile', 'Profile', User], ['/account/orders', 'My orders', Package], ['/account/addresses', 'Saved addresses', MapPin], ['/account/settings', 'Account settings', Settings]];

export default function AccountLayout() {
  const { logout } = useAuth();
  const nav = useNavigate();
  return (
    <div className="container-page grid gap-6 py-8 lg:grid-cols-[240px_1fr]">
      <aside className="card h-fit p-3">
        <nav className="flex gap-1 overflow-x-auto lg:flex-col">
          {items.map(([to, label, Icon, end]) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `flex items-center gap-2.5 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-50'}`}><Icon className="h-4 w-4" />{label}</NavLink>
          ))}
          <button onClick={async () => { await logout(); nav('/'); }} className="flex items-center gap-2.5 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50"><LogOut className="h-4 w-4" />Log out</button>
        </nav>
      </aside>
      <section className="min-w-0"><Outlet /></section>
    </div>
  );
}
