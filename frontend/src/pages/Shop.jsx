import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, Search } from 'lucide-react';
import api from '../services/api.js';
import useFetch from '../hooks/useFetch.js';
import ProductCard from '../components/ProductCard.jsx';
import { EmptyState, ErrorBox, Loader, Pagination } from '../components/ui.jsx';

// Used for both /shop and /categories/:slug. All filters live in the URL, so links can be shared.
export default function Shop() {
  const { slug } = useParams();
  const [params, setParams] = useSearchParams();
  const [showFilters, setShowFilters] = useState(false);
  const get = (k, d = '') => params.get(k) || d;
  const [q, setQ] = useState(get('q'));
  const [min, setMin] = useState(get('minPrice'));
  const [max, setMax] = useState(get('maxPrice'));
  useEffect(() => { setQ(get('q')); }, [params.get('q')]); // eslint-disable-line

  const category = slug || get('category');
  const cats = useFetch(() => api.get('/categories').then((r) => r.data.items), []);
  const catInfo = useFetch(() => (slug ? api.get(`/categories/${slug}`).then((r) => r.data.category) : Promise.resolve(null)), [slug]);
  const query = { q: get('q'), category, sort: get('sort', 'newest'), minPrice: get('minPrice'), maxPrice: get('maxPrice'), inStock: get('inStock'), featured: get('featured'), page: get('page', '1'), limit: 12 };
  const { data, loading, error, reload } = useFetch(() => api.get('/products', { params: Object.fromEntries(Object.entries(query).filter(([, v]) => v)) }).then((r) => r.data), [params.toString(), slug]);

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries({ page: '1', ...changes }).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next);
  };

  const title = catInfo.data?.name || (get('q') ? `Results for “${get('q')}”` : 'All products');
  return (
    <div className="container-page py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">{title}</h1>
        {catInfo.data?.description && <p className="mt-1 max-w-2xl text-slate-600">{catInfo.data.description}</p>}
        {data && <p className="mt-1 text-sm text-slate-500">{data.total} product{data.total === 1 ? '' : 's'}</p>}
      </div>
      <div className="grid gap-6 lg:grid-cols-[250px_1fr]">
        <aside>
          <button className="btn-outline mb-3 w-full lg:hidden" onClick={() => setShowFilters(!showFilters)}><SlidersHorizontal className="h-4 w-4" />Filters</button>
          <div className={`${showFilters ? 'block' : 'hidden'} card space-y-5 p-4 lg:block`}>
            <form onSubmit={(e) => { e.preventDefault(); update({ q: q.trim() }); }}>
              <label className="label">Search</label>
              <div className="relative"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input className="input pl-9" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" /></div>
            </form>
            <div>
              <label className="label">Category</label>
              <select className="input" value={category} onChange={(e) => update({ category: e.target.value })} disabled={!!slug}>
                <option value="">All categories</option>
                {cats.data?.map((c) => <option key={c.id} value={c.slug}>{c.name} ({c.productCount})</option>)}
              </select>
              {slug && <p className="mt-1 text-xs text-slate-500">Go to the Shop page to change category.</p>}
            </div>
            <div>
              <label className="label">Sort by</label>
              <select className="input" value={get('sort', 'newest')} onChange={(e) => update({ sort: e.target.value })}>
                <option value="newest">Newest</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option><option value="name">Name A–Z</option>
              </select>
            </div>
            <form onSubmit={(e) => { e.preventDefault(); update({ minPrice: min, maxPrice: max }); }}>
              <label className="label">Price range (₹)</label>
              <div className="flex gap-2"><input className="input" type="number" min="0" placeholder="Min" value={min} onChange={(e) => setMin(e.target.value)} /><input className="input" type="number" min="0" placeholder="Max" value={max} onChange={(e) => setMax(e.target.value)} /></div>
              <button className="btn-outline btn-sm mt-2 w-full">Apply</button>
            </form>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={get('inStock') === 'true'} onChange={(e) => update({ inStock: e.target.checked ? 'true' : '' })} />In stock only</label>
            <button className="btn-ghost btn-sm w-full" onClick={() => { setQ(''); setMin(''); setMax(''); setParams(new URLSearchParams()); }}>Clear all filters</button>
          </div>
        </aside>
        <div>
          {loading ? <Loader /> : error ? <ErrorBox message={error} onRetry={reload} /> : data.items.length === 0 ? (
            <EmptyState title="No products found" text="Try a different search or clear some filters." />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 sm:gap-6 xl:grid-cols-3">{data.items.map((p) => <ProductCard key={p.id} product={p} />)}</div>
              <Pagination page={data.page} totalPages={data.totalPages} onChange={(p) => { update({ page: String(p) }); window.scrollTo(0, 0); }} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
