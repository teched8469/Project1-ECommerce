export const money = (n) =>
  `₹${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

export const formatDate = (d, withTime = false) =>
  new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', ...(withTime && { hour: '2-digit', minute: '2-digit' }) });

// Image paths from the API look like /uploads/abc.jpg
export const imgUrl = (p) => (p ? `${import.meta.env.VITE_ASSET_URL || ''}${p}` : null);

export const effectivePrice = (p) =>
  p.discountPrice != null && Number(p.discountPrice) < Number(p.price) ? Number(p.discountPrice) : Number(p.price);
export const hasDiscount = (p) => p.discountPrice != null && Number(p.discountPrice) < Number(p.price);
export const discountPercent = (p) => Math.round((1 - Number(p.discountPrice) / Number(p.price)) * 100);

export const ORDER_STATUSES = ['PENDING', 'CONTACTED', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
export const STATUS_STYLES = {
  PENDING: 'bg-amber-100 text-amber-800',
  CONTACTED: 'bg-sky-100 text-sky-800',
  CONFIRMED: 'bg-blue-100 text-blue-800',
  PROCESSING: 'bg-indigo-100 text-indigo-800',
  SHIPPED: 'bg-violet-100 text-violet-800',
  DELIVERED: 'bg-green-100 text-green-800',
  CANCELLED: 'bg-red-100 text-red-800',
};
