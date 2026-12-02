// Creates the roles, the first admin account and default website settings.
// Run with:  npm run db:seed   (safe to run more than once)
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { SETTING_DEFAULTS } from '../src/services/settingsService.js';

const prisma = new PrismaClient();

async function main() {
  const admin = await prisma.role.upsert({ where: { name: 'ADMIN' }, update: {}, create: { name: 'ADMIN', description: 'Full access to the admin dashboard' } });
  await prisma.role.upsert({ where: { name: 'CUSTOMER' }, update: {}, create: { name: 'CUSTOMER', description: 'Shops on the website' } });

  const email = (process.env.ADMIN_EMAIL || '').toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD in .env first.');
  if (password.length < 10) throw new Error('ADMIN_PASSWORD must be at least 10 characters.');

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) console.log(`ℹ️  Admin ${email} already exists – not changed.`);
  else {
    await prisma.user.create({ data: { name: process.env.ADMIN_NAME || 'Admin', email, passwordHash: await bcrypt.hash(password, 12), roleId: admin.id } });
    console.log(`✅ Admin created: ${email}`);
  }

  for (const [key, value] of Object.entries(SETTING_DEFAULTS))
    await prisma.websiteSetting.upsert({ where: { key }, update: {}, create: { key, value } });
  console.log('✅ Default website settings ready.');
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
