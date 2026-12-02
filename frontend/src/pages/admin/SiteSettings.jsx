import { useEffect, useState } from 'react';
import api, { errMsg } from '../../services/api.js';
import useFetch from '../../hooks/useFetch.js';
import { useToast } from '../../context/ToastContext.jsx';
import { useSettings } from '../../context/SettingsContext.jsx';
import ImageUploader from '../../components/ImageUploader.jsx';
import { Alert, ErrorBox, Field, Loader, PageHeader } from '../../components/ui.jsx';

const GROUPS = [
  ['Business details', [['businessName', 'Business name'], ['tagline', 'Tagline'], ['phone', 'Phone'], ['email', 'Email'], ['whatsappNumber', 'WhatsApp number', 'Digits with country code, e.g. 919876543210. Used for the Share on WhatsApp button.'], ['gstin', 'GSTIN / registration number (optional)', 'Shown on the invoice only after you verify it.'], ['address', 'Address', null, true]]],
  ['Social media', [['facebookUrl', 'Facebook URL'], ['instagramUrl', 'Instagram URL'], ['twitterUrl', 'Twitter / X URL']]],
  ['Homepage hero', [['heroTitle', 'Heading'], ['heroSubtitle', 'Supporting text', null, true]]],
  ['Promotional banner', [['promoTitle', 'Title'], ['promoText', 'Text', null, true], ['promoLink', 'Button link', 'e.g. /shop or /categories/sale']]],
  ['Pages & policies', [['aboutText', 'About the business', null, true], ['shippingPolicy', 'Shipping policy', null, true], ['returnPolicy', 'Return & refund policy', null, true], ['privacyPolicy', 'Privacy policy', null, true], ['termsPolicy', 'Terms & conditions', null, true], ['invoiceNote', 'Invoice footer note', 'Printed at the bottom of every invoice PDF.', true]]],
];
const IMAGES = [['logo', 'logoUrl', 'Logo'], ['heroImage', 'heroImageUrl', 'Hero image'], ['promoImage', 'promoImageUrl', 'Banner image']];

export default function SiteSettings() {
  const toast = useToast();
  const { reloadSettings } = useSettings();
  const { data, loading, error, reload } = useFetch(() => api.get('/admin/settings').then((r) => r.data.settings), []);
  const [form, setForm] = useState({});
  const [files, setFiles] = useState({});
  const [removed, setRemoved] = useState({});
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (data) setForm(data); }, [data]);
  if (loading) return <Loader />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;

  const submit = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true);
    const fd = new FormData();
    Object.entries(form).filter(([k]) => !k.endsWith('ImageUrl') && k !== 'logoUrl').forEach(([k, v]) => fd.append(k, v ?? ''));
    Object.entries(files).forEach(([k, arr]) => arr[0] && fd.append(k, arr[0]));
    Object.entries(removed).forEach(([k, v]) => v && fd.append(`remove_${k}`, 'true'));
    try { await api.put('/admin/settings', fd); toast.success('Settings saved'); setFiles({}); setRemoved({}); reload(); reloadSettings(); }
    catch (e2) { setErr(errMsg(e2)); window.scrollTo(0, 0); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Website settings" subtitle="Control homepage content, contact details and policies." />
      <form onSubmit={submit} className="max-w-3xl space-y-6">
        <Alert>{err}</Alert>
        <section className="card p-6">
          <h2 className="mb-4 font-semibold">Images</h2>
          <div className="grid gap-6 sm:grid-cols-3">
            {IMAGES.map(([field, key, label]) => (
              <div key={field}><div className="label">{label}</div>
                <ImageUploader multiple={false} existing={data[key] ? [{ id: 1, url: data[key] }] : []} removedIds={removed[field] ? [1] : []} files={files[field] || []} onFiles={(f) => setFiles({ ...files, [field]: f })} onRemoveExisting={() => setRemoved({ ...removed, [field]: true })} /></div>
            ))}
          </div>
        </section>
        {GROUPS.map(([title, fields]) => (
          <section key={title} className="card space-y-4 p-6"><h2 className="font-semibold">{title}</h2>
            {fields.map(([key, label, hint, area]) => (
              <Field key={key} label={label} hint={hint}>{area ? <textarea className="input" rows="4" value={form[key] ?? ''} onChange={(e) => setForm({ ...form, [key]: e.target.value })} /> : <input className="input" value={form[key] ?? ''} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />}</Field>
            ))}
          </section>
        ))}
        <button className="btn-primary px-8 py-3" disabled={busy}>{busy ? 'Saving…' : 'Save settings'}</button>
      </form>
    </>
  );
}
