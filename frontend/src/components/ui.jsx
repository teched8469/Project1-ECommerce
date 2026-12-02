import { AlertCircle, ChevronLeft, ChevronRight, Loader2, PackageOpen, Star } from 'lucide-react';
import { STATUS_STYLES } from '../utils/format.js';

export const Loader = ({ label = 'Loading…' }) => (
  <div className="flex items-center justify-center gap-2 py-16 text-slate-500"><Loader2 className="h-5 w-5 animate-spin" />{label}</div>
);

export const EmptyState = ({ title, text, action, icon: Icon = PackageOpen }) => (
  <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
    <Icon className="mb-3 h-10 w-10 text-slate-300" />
    <h3 className="text-base font-semibold">{title}</h3>
    {text && <p className="mt-1 max-w-sm text-sm text-slate-500">{text}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const ErrorBox = ({ message, onRetry }) => (
  <div className="flex flex-col items-center gap-3 rounded-2xl border border-red-200 bg-red-50 px-6 py-10 text-center text-red-700">
    <AlertCircle className="h-8 w-8" /><p className="text-sm">{message}</p>
    {onRetry && <button className="btn-outline btn-sm" onClick={onRetry}>Try again</button>}
  </div>
);

export const Alert = ({ type = 'error', children }) => {
  if (!children) return null;
  const styles = { error: 'border-red-200 bg-red-50 text-red-700', success: 'border-green-200 bg-green-50 text-green-700', info: 'border-brand-200 bg-brand-50 text-brand-800', warn: 'border-amber-200 bg-amber-50 text-amber-800' };
  return <div className={`rounded-xl border px-4 py-3 text-sm ${styles[type]}`} role="alert">{children}</div>;
};

export const StatusBadge = ({ status }) => (
  <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLES[status] || 'bg-slate-100 text-slate-700'}`}>{status}</span>
);

export const Stars = ({ value = 0, size = 'h-4 w-4' }) => (
  <span className="inline-flex" aria-label={`${value} out of 5 stars`}>
    {[1, 2, 3, 4, 5].map((n) => <Star key={n} className={`${size} ${n <= Math.round(value) ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} />)}
  </span>
);

export function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null;
  return (
    <nav className="mt-8 flex items-center justify-center gap-3" aria-label="Pagination">
      <button className="btn-outline btn-sm" disabled={page <= 1} onClick={() => onChange(page - 1)}><ChevronLeft className="h-4 w-4" />Previous</button>
      <span className="text-sm text-slate-600">Page {page} of {totalPages}</span>
      <button className="btn-outline btn-sm" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>Next<ChevronRight className="h-4 w-4" /></button>
    </nav>
  );
}

export const Field = ({ label, error, children, hint }) => (
  <div>
    {label && <label className="label">{label}</label>}
    {children}
    {hint && !error && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
  </div>
);

export const PageHeader = ({ title, subtitle, actions }) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
    <div><h1 className="text-2xl font-bold">{title}</h1>{subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}</div>
    {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
  </div>
);

export const QuantityInput = ({ value, max, onChange, disabled }) => (
  <div className="inline-flex items-center rounded-xl border border-slate-300 bg-white">
    <button type="button" className="px-3 py-2 text-lg leading-none hover:text-brand-600 disabled:opacity-40" disabled={disabled || value <= 1} onClick={() => onChange(value - 1)} aria-label="Decrease quantity">−</button>
    <span className="min-w-[2.5rem] text-center text-sm font-semibold">{value}</span>
    <button type="button" className="px-3 py-2 text-lg leading-none hover:text-brand-600 disabled:opacity-40" disabled={disabled || value >= max} onClick={() => onChange(value + 1)} aria-label="Increase quantity">+</button>
  </div>
);
