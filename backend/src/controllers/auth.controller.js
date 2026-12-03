import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { prisma } from '../config/prisma.js';
import { config } from '../config/index.js';
import { ApiError, asyncHandler, publicUser, sha256 } from '../utils/helpers.js';
import { sendPasswordResetEmail } from '../utils/mailer.js';
import { registerSchema, loginSchema, forgotSchema, resetSchema } from '../validators/schemas.js';

// The login token lives in an HTTP-only cookie, so JavaScript in the browser can never read it.
// const cookieOptions = { httpOnly: true, sameSite: 'lax', secure: config.isProd, maxAge: config.cookieMaxAgeMs, path: '/' };
const cookieOptions = {
  httpOnly: true,
  sameSite: 'none',
  secure: true,
  maxAge: config.cookieMaxAgeMs,
  path: '/'
};
const startSession = (res, userId) =>
  res.cookie('token', jwt.sign({ sub: userId }, config.jwtSecret, { expiresIn: '7d' }), cookieOptions);

const DUMMY_HASH = bcrypt.hashSync('timing-attack-protection', 12);

async function checkCredentials(body) {
  const { email, password } = loginSchema.parse(body);
  const user = await prisma.user.findUnique({ where: { email }, include: { role: true } });
  // Always run a hash comparison so response time doesn't reveal whether the email exists.
  const ok = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
  if (!user || !ok) throw new ApiError(401, 'Incorrect email or password.');
  if (!user.isActive) throw new ApiError(403, 'This account has been deactivated. Please contact the business.');
  return user;
}

export const register = asyncHandler(async (req, res) => {
  const d = registerSchema.parse(req.body);
  if (await prisma.user.findUnique({ where: { email: d.email } })) throw new ApiError(409, 'An account with this email already exists.');
  const role = await prisma.role.findUnique({ where: { name: 'CUSTOMER' } });
  const user = await prisma.user.create({
    data: { name: d.name, email: d.email, phone: d.phone, passwordHash: await bcrypt.hash(d.password, 12), roleId: role.id, cart: { create: {} } },
    include: { role: true },
  });
  startSession(res, user.id);
  res.status(201).json({ user: publicUser(user) });
});

export const login = asyncHandler(async (req, res) => {
  const user = await checkCredentials(req.body);
  if (user.role.name !== 'CUSTOMER') throw new ApiError(401, 'Incorrect email or password.'); // staff use the admin login page
  startSession(res, user.id);
  res.json({ user: publicUser(user) });
});

export const adminLogin = asyncHandler(async (req, res) => {
  const user = await checkCredentials(req.body);
  if (user.role.name !== 'ADMIN') throw new ApiError(401, 'Incorrect email or password.');
  startSession(res, user.id);
  res.json({ user: publicUser(user) });
});

export const logout = (req, res) => {
  res.clearCookie('token', { ...cookieOptions, maxAge: undefined });
  res.json({ message: 'Logged out.' });
};

export const me = (req, res) => res.json({ user: req.user ? publicUser(req.user) : null });

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = forgotSchema.parse(req.body);
  const user = await prisma.user.findUnique({ where: { email } });
  if (user && user.isActive) {
    const raw = crypto.randomBytes(32).toString('hex');
    await prisma.passwordResetToken.deleteMany({ where: { userId: user.id } });
    await prisma.passwordResetToken.create({ data: { userId: user.id, tokenHash: sha256(raw), expiresAt: new Date(Date.now() + 3600_000) } });
    await sendPasswordResetEmail(user, `${config.clientUrl}/reset-password?token=${raw}`);
  }
  // Same answer whether or not the email exists (prevents account guessing)
  res.json({ message: 'If an account exists for that email, a reset link has been sent.' });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = resetSchema.parse(req.body);
  const record = await prisma.passwordResetToken.findUnique({ where: { tokenHash: sha256(token) } });
  if (!record || record.usedAt || record.expiresAt < new Date()) throw new ApiError(400, 'This reset link is invalid or has expired.');
  await prisma.$transaction([
    prisma.user.update({ where: { id: record.userId }, data: { passwordHash: await bcrypt.hash(password, 12) } }),
    prisma.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
  ]);
  res.json({ message: 'Password updated. You can now log in.' });
});
