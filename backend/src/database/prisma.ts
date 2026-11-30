import { PrismaClient } from '@prisma/client';
import { env } from '../config/env';

declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

export const prisma =
  global.__prisma ||
  new PrismaClient({
    log: env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  });

if (env.NODE_ENV !== 'production') {
  global.__prisma = prisma;
}

/**
 * Connect to PostgreSQL via Prisma
 */
export const connectPrisma = async (): Promise<void> => {
  try {
    await prisma.$connect();
    console.log('[Database] PostgreSQL Connected successfully via Prisma ORM');
  } catch (error) {
    const err = error as Error;
    console.warn(`[Database] PostgreSQL connection notice: ${err.message}`);
  }
};

/**
 * Disconnect Prisma on graceful shutdown
 */
export const disconnectPrisma = async (): Promise<void> => {
  try {
    await prisma.$disconnect();
    console.log('[Database] Prisma Client disconnected cleanly.');
  } catch (error) {
    console.error('[Database] Error disconnecting Prisma Client:', error);
  }
};

export default prisma;
