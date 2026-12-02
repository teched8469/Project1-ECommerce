import { Link } from 'react-router-dom';
import { ImageOff } from 'lucide-react';
import api from '../services/api.js';
import useFetch from '../hooks/useFetch.js';
import { EmptyState, ErrorBox, Loader } from '../components/ui.jsx';
import { imgUrl } from '../utils/format.js';

export default function Categories() {
  const { data, loading, error, reload } = useFetch(() => api.get('/categories').then((r) => r.data.items), []);
  return (
    <div className="container-page py-8">
      <h1 className="mb-6 text-3xl font-bold">Categories</h1>
      {loading ? <Loader /> : error ? <ErrorBox message={error} onRetry={reload} /> : data.length === 0 ? <EmptyState title="No categories yet" /> : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {data.map((c) => (
            <Link key={c.id} to={`/categories/${c.slug}`} className="group card overflow-hidden transition hover:shadow-lg">
              <div className="aspect-[4/3] bg-brand-50">{c.imageUrl ? <img src={imgUrl(c.imageUrl)} alt="" loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-105" /> : <div className="flex h-full items-center justify-center text-brand-200"><ImageOff className="h-8 w-8" /></div>}</div>
              <div className="p-4"><h3 className="font-semibold group-hover:text-brand-700">{c.name}</h3><p className="text-xs text-slate-500">{c.productCount} product{c.productCount === 1 ? '' : 's'}</p></div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
