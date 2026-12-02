import { useParams } from 'react-router-dom';
import { useSettings } from '../context/SettingsContext.jsx';
import NotFound from './NotFound.jsx';

const POLICIES = { privacy: ['Privacy policy', 'privacyPolicy'], terms: ['Terms & conditions', 'termsPolicy'], shipping: ['Shipping policy', 'shippingPolicy'], returns: ['Return & refund policy', 'returnPolicy'] };

export default function Policy() {
  const { type } = useParams();
  const { settings } = useSettings();
  const p = POLICIES[type];
  if (!p) return <NotFound />;
  return (
    <div className="container-page max-w-3xl py-12">
      <h1 className="text-3xl font-extrabold">{p[0]}</h1>
      <p className="mt-6 whitespace-pre-line leading-relaxed text-slate-600">{settings[p[1]]}</p>
    </div>
  );
}
