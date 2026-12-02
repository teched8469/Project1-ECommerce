import { Link } from 'react-router-dom';
import { Facebook, Instagram, Mail, MapPin, MessageCircle, Phone, Twitter } from 'lucide-react';
import { useSettings } from '../context/SettingsContext.jsx';
import { whatsappUrl } from '../utils/whatsapp.js';

export default function Footer() {
  const { settings: s } = useSettings();
  const col = 'text-sm text-blue-100 hover:text-white';
  return (
    <footer className="mt-20 bg-brand-900 text-blue-100">
      <div className="container-page grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <h3 className="text-lg font-bold text-white">{s.businessName}</h3>
          <p className="mt-3 text-sm leading-relaxed">{s.aboutText}</p>
          <div className="mt-4 flex gap-3">
            {s.facebookUrl && <a href={s.facebookUrl} target="_blank" rel="noreferrer" aria-label="Facebook" className="hover:text-white"><Facebook className="h-5 w-5" /></a>}
            {s.instagramUrl && <a href={s.instagramUrl} target="_blank" rel="noreferrer" aria-label="Instagram" className="hover:text-white"><Instagram className="h-5 w-5" /></a>}
            {s.twitterUrl && <a href={s.twitterUrl} target="_blank" rel="noreferrer" aria-label="Twitter" className="hover:text-white"><Twitter className="h-5 w-5" /></a>}
          </div>
        </div>
        <div>
          <h4 className="mb-3 font-semibold text-white">Quick links</h4>
          <ul className="space-y-2">{[['/shop', 'Shop'], ['/categories', 'Categories'], ['/about', 'About us'], ['/contact', 'Contact'], ['/account/orders', 'My orders']].map(([to, l]) => <li key={to}><Link className={col} to={to}>{l}</Link></li>)}</ul>
        </div>
        <div>
          <h4 className="mb-3 font-semibold text-white">Customer support</h4>
          <ul className="space-y-2">{[['/policy/privacy', 'Privacy policy'], ['/policy/terms', 'Terms & conditions'], ['/policy/shipping', 'Shipping policy'], ['/policy/returns', 'Return & refund policy']].map(([to, l]) => <li key={to}><Link className={col} to={to}>{l}</Link></li>)}</ul>
        </div>
        <div>
          <h4 className="mb-3 font-semibold text-white">Contact</h4>
          <ul className="space-y-2.5 text-sm">
            {s.address && <li className="flex gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0" />{s.address}</li>}
            {s.phone && <li className="flex gap-2"><Phone className="mt-0.5 h-4 w-4 shrink-0" /><a href={`tel:${s.phone}`} className="hover:text-white">{s.phone}</a></li>}
            {s.email && <li className="flex gap-2"><Mail className="mt-0.5 h-4 w-4 shrink-0" /><a href={`mailto:${s.email}`} className="hover:text-white">{s.email}</a></li>}
            {s.whatsappNumber && <li><a href={whatsappUrl(s.whatsappNumber, 'Hello! I have a question.')} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-green-600 px-4 py-2 font-semibold text-white hover:bg-green-700"><MessageCircle className="h-4 w-4" />Chat on WhatsApp</a></li>}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs">© {new Date().getFullYear()} {s.businessName}. All rights reserved.</div>
    </footer>
  );
}
