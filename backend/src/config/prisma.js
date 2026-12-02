import { PrismaClient, Prisma } from '@prisma/client';

// MySQL DECIMAL values come back as Decimal objects. Send them to the browser as plain numbers.
Prisma.Decimal.prototype.toJSON = function () {
  return Number(this.toString());
};

export const prisma = new PrismaClient();
