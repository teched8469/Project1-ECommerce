import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, Headphones, ImageOff, ShieldCheck, Truck } from 'lucide-react';
import api from '../services/api.js';
import useFetch from '../hooks/useFetch.js';
import ProductCard from '../components/ProductCard.jsx';
import { EmptyState, ErrorBox, Loader, Stars } from '../components/ui.jsx';
import { imgUrl } from '../utils/format.js';

const Section = ({ title, link, children }) => (
  <section className="container-page mt-16">
    <div className="mb-6 flex items-end justify-between"><h2 className="text-2xl font-bold sm:text-3xl">{title}</h2>{link && <Link to={link} className="flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline">View all<ArrowRight className="h-4 w-4" /></Link>}</div>
    {children}
  </section>
);
const Grid = ({ items }) => <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">{items.map((p) => <ProductCard key={p.id} product={p} />)}</div>;

const benefits = [
  [BadgeCheck, 'Quality products', 'Every item is checked before it ships.'],
  [Headphones, 'Reliable support', 'We call or message you to confirm every order.'],
  [ShieldCheck, 'Secure ordering', 'Your data is encrypted and never shared.'],
  [Truck, 'Delivery information', 'Delivery time and charges are confirmed up front.'],
];

export default function Home() {
  const { data, loading, error, reload } = useFetch(() => api.get('/home').then((r) => r.data), []);
  if (loading) return <Loader />;
  if (error) return <div className="container-page py-10"><ErrorBox message={error} onRetry={reload} /></div>;
  const { settings: s, categories, featured, newArrivals, reviews } = data;
  const hero = imgUrl(s.heroImageUrl), promo = imgUrl(s.promoImageUrl);

  return (
    <>
      <section className="bg-gradient-to-br from-brand-50 via-white to-brand-100">
        <div className="container-page grid items-center gap-10 py-12 lg:grid-cols-2 lg:py-20">
          <div>
            <h1 className="text-4xl font-extrabold leading-tight sm:text-5xl">{s.heroTitle}</h1>
            <p className="mt-4 max-w-lg text-lg text-slate-600">{s.heroSubtitle}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/shop" className="btn-primary px-6 py-3">Shop now<ArrowRight className="h-4 w-4" /></Link>
              <Link to="/categories" className="btn-outline px-6 py-3">Explore categories</Link>
            </div>
          </div>
          <div className="aspect-[4/3] overflow-hidden rounded-3xl bg-brand-100 shadow-soft">
            {hero ? <img src={hero} alt="" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-brand-200"><ImageOff className="h-16 w-16" /></div>}
          </div>
        </div>
      </section>

      <Section title="Shop by category" link="/categories">
        {categories.length === 0 ? <EmptyState title="No categories yet" text="Categories will appear here once the store owner adds them." /> : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {categories.map((c) => (
              <Link key={c.id} to={`/categories/${c.slug}`} className="group card overflow-hidden transition hover:shadow-lg">
                <div className="aspect-[4/3] overflow-hidden bg-brand-50">{c.imageUrl ? <img src={imgUrl(c.imageUrl)} alt="" loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-105" /> : <div className="flex h-full items-center justify-center text-brand-200"><ImageOff className="h-8 w-8" /></div>}</div>
                <div className="p-3 text-center font-semibold group-hover:text-brand-700">{c.name}</div>
              </Link>
            ))}
          </div>
        )}
      </Section>

      <Section title="Featured products" link="/shop?featured=true">
        {featured.length ? <Grid items={featured} /> : <EmptyState title="No featured products yet" text="Check out the full shop in the meantime." action={<Link to="/shop" className="btn-primary btn-sm">Browse shop</Link>} />}
      </Section>

      <Section title="New arrivals" link="/shop?sort=newest">
        {newArrivals.length ? <Grid items={newArrivals} /> : <EmptyState title="Nothing here yet" text="New products will show up as soon as they are added." />}
      </Section>

      <section className="container-page mt-16">
        <div className="relative overflow-hidden rounded-3xl bg-brand-800 text-white">
          {promo && <img src={promo} alt="" className="absolute inset-0 h-full w-full object-cover opacity-30" />}
          <div className="relative px-6 py-14 text-center sm:px-12">
            <h2 className="text-3xl font-extrabold text-white sm:text-4xl">{s.promoTitle}</h2>
            <p className="mx-auto mt-3 max-w-xl text-blue-100">{s.promoText}</p>
            <Link to={s.promoLink || '/shop'} className="btn mt-6 bg-white px-6 py-3 text-brand-800 hover:bg-brand-50">Shop the offer</Link>
          </div>
        </div>
      </section>

      <Section title="Why choose us?">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {benefits.map(([Icon, t, d]) => (
            <div key={t} className="card p-6"><div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><Icon className="h-5 w-5" /></div><h3 className="font-semibold">{t}</h3><p className="mt-1 text-sm text-slate-500">{d}</p></div>
          ))}
        </div>
      </Section>

      {reviews.length > 0 && (
        <Section title="What our customers say">
          <div className="grid gap-4 md:grid-cols-3">
            {reviews.map((r) => (
              <figure key={r.id} className="card p-6">
                <Stars value={r.rating} />
                {r.comment && <blockquote className="mt-3 text-sm text-slate-600">{r.comment}</blockquote>}
                <figcaption className="mt-4 text-sm font-semibold">{r.author} <span className="font-normal text-slate-500">on <Link to={`/product/${r.product.slug}`} className="hover:underline">{r.product.name}</Link></span></figcaption>
              </figure>
            ))}
          </div>
        </Section>
      )}
    </>
  );
}
