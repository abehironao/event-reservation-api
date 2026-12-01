import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, type Prisma } from '../../generated/prisma/client';

/** A normal client or a client inside a transaction. Repositories work with both. */
export type Db = Prisma.TransactionClient;

export const createPrismaClient = (databaseUrl: string): PrismaClient => {
  const adapter = new PrismaPg({ connectionString: databaseUrl });
  return new PrismaClient({ adapter });
};

export type { PrismaClient };
