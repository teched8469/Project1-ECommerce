import { z } from 'zod';

// text(): trimmed string with length limits; strips < and > so markup can't be stored.
export const text = (min, max, label = 'This field') =>
  z.string({ required_error: `${label} is required` }).trim()
    .min(min, `${label} must be at least ${min} character${min > 1 ? 's' : ''}`)
    .max(max, `${label} must be at most ${max} characters`)
    .transform((s) => s.replace(/[<>]/g, ''));

const email = z.string().trim().toLowerCase().email('Enter a valid email address').max(190);
const phone = z.string().trim().regex(/^\+?[0-9\s-]{7,15}$/, 'Enter a valid phone number');
const password = z.string().min(8, 'Password must be at least 8 characters').max(72, 'Password is too long')
  .regex(/[A-Za-z]/, 'Password must include a letter').regex(/\d/, 'Password must include a number');

export const registerSchema = z.object({ name: text(2, 100, 'Name'), email, phone, password });
export const loginSchema = z.object({ email, password: z.string().min(1, 'Password is required').max(72) });
export const forgotSchema = z.object({ email });
export const resetSchema = z.object({ token: z.string().min(20).max(200), password });
export const changePasswordSchema = z.object({ currentPassword: z.string().min(1).max(72), newPassword: password });
export const profileSchema = z.object({ name: text(2, 100, 'Name'), phone });

export const addressSchema = z.object({
  label: text(1, 50, 'Label'),
  fullName: text(2, 100, 'Full name'),
  phone,
  line1: text(3, 200, 'Address line 1'),
  line2: z.string().trim().max(200).transform((s) => s.replace(/[<>]/g, '')).optional().nullable(),
  city: text(2, 100, 'City'),
  state: text(2, 100, 'State'),
  postalCode: z.string().trim().regex(/^[A-Za-z0-9 -]{4,10}$/, 'Enter a valid postal code'),
  isDefault: z.boolean().optional().default(false),
});

export const cartAddSchema = z.object({
  productId: z.coerce.number().int().positive(),
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1').max(1000),
});
export const cartUpdateSchema = z.object({ quantity: z.coerce.number().int().min(1).max(1000) });

export const checkoutSchema = z.object({
  addressId: z.coerce.number().int().positive('Please select a delivery address'),
  contactName: text(2, 100, 'Contact name'),
  contactPhone: phone,
  notes: z.string().trim().max(500).transform((s) => s.replace(/[<>]/g, '')).optional().nullable(),
  idempotencyKey: z.string().min(8).max(64).optional(),
});

export const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).transform((s) => s.replace(/[<>]/g, '')).optional().nullable(),
});

export const ORDER_STATUSES = ['PENDING', 'CONTACTED', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
export const statusSchema = z.object({ status: z.enum(ORDER_STATUSES) });
export const paymentSchema = z.object({ paymentStatus: z.enum(['PENDING', 'PAID']) });
