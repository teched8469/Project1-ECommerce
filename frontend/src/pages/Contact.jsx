import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useSettings } from '../context/SettingsContext.jsx';
import { whatsappUrl } from '../utils/whatsapp.js';

export default function Contact() {
  const { settings: s } = useSettings();
  const rows = [[MapPin, 'Address', s.address], [Phone, 'Phone', s.phone && <a className="text-brand-700 hover:underline" href={`tel:${s.phone}`}>{s.phone}</a>], [Mail, 'Email', s.email && <a className="text-brand-700 hover:underline" href={`mailto:${s.email}`}>{s.email}</a>]].filter((r) => r[2]);
  return (
    <div className="container-page max-w-3xl py-12">
      <h1 className="text-4xl font-extrabold">Contact us</h1>
      <p className="mt-2 text-slate-600">Questions about a product or an order? Reach out and we will get back to you.</p>
      <div className="card mt-8 divide-y divide-slate-100">
        {rows.length === 0 && <p className="p-6 text-sm text-slate-500">Contact details have not been added yet.</p>}
        {rows.map(([Icon, label, value]) => <div key={label} className="flex gap-4 p-5"><Icon className="h-5 w-5 text-brand-600" /><div><div className="text-sm text-slate-500">{label}</div><div className="font-medium">{value}</div></div></div>)}
      </div>
      {s.whatsappNumber && <a href={whatsappUrl(s.whatsappNumber, 'Hello! I have a question.')} target="_blank" rel="noreferrer" className="btn mt-6 bg-green-600 text-white hover:bg-green-700"><MessageCircle className="h-4 w-4" />Chat on WhatsApp</a>}
    </div>
  );
}
