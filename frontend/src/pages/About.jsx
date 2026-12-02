import { Link } from 'react-router-dom';
import { useSettings } from '../context/SettingsContext.jsx';

export default function About() {
  const { settings: s } = useSettings();
  return (
    <div className="container-page max-w-3xl py-12">
      <h1 className="text-4xl font-extrabold">About {s.businessName}</h1>
      <p className="mt-2 text-lg text-brand-700">{s.tagline}</p>
      <p className="mt-6 whitespace-pre-line leading-relaxed text-slate-600">{s.aboutText}</p>
      <h2 className="mt-10 text-2xl font-bold">How ordering works</h2>
      <ol className="mt-3 list-decimal space-y-2 pl-5 text-slate-600">
        <li>Create an account and add products to your cart.</li>
        <li>Place your order and download your order slip.</li>
        <li>Share the order with us on WhatsApp.</li>
        <li>We contact you to confirm delivery details and payment.</li>
      </ol>
      <Link to="/contact" className="btn-primary mt-8">Get in touch</Link>
    </div>
  );
}
