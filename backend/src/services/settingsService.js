import { prisma } from '../config/prisma.js';

// Every editable website setting and its default. Admin can change these in "Website Settings".
export const SETTING_DEFAULTS = {
  businessName: 'My Store',
  tagline: 'Quality products, delivered with care',
  logoUrl: '',
  phone: '',
  whatsappNumber: '', // digits only with country code, e.g. 919876543210
  email: '',
  address: '',
  facebookUrl: '',
  instagramUrl: '',
  twitterUrl: '',
  heroTitle: 'Everything you need, handpicked for you',
  heroSubtitle: 'Browse our collection, place your order in minutes and we will personally confirm it with you.',
  heroImageUrl: '',
  promoTitle: 'Special offers this season',
  promoText: 'Check out our latest deals and new arrivals.',
  promoLink: '/shop',
  promoImageUrl: '',
  aboutText: 'We are a family-run business focused on quality products and honest service.',
  invoiceNote: 'This is an order confirmation slip, not a tax invoice. Tax and registration details will be added once verified.',
  gstin: '',
  shippingPolicy: 'We deliver across India. Delivery time and charges are confirmed by our team when we contact you about your order.',
  returnPolicy: 'If you receive a damaged or incorrect item, contact us within 48 hours of delivery and we will arrange a replacement or refund.',
  privacyPolicy: 'We collect only the information needed to process your orders. We never sell your personal data. Passwords are stored securely hashed.',
  termsPolicy: 'By placing an order you agree that the final price, availability and delivery details are confirmed by our team before payment.',
};

export const TEXT_KEYS = Object.keys(SETTING_DEFAULTS).filter((k) => !k.endsWith('ImageUrl') && k !== 'logoUrl');
export const IMAGE_KEYS = { logo: 'logoUrl', heroImage: 'heroImageUrl', promoImage: 'promoImageUrl' };

export async function getSettings() {
  const rows = await prisma.websiteSetting.findMany();
  return { ...SETTING_DEFAULTS, ...Object.fromEntries(rows.map((r) => [r.key, r.value])) };
}

export const saveSetting = (key, value) =>
  prisma.websiteSetting.upsert({ where: { key }, update: { value }, create: { key, value } });
