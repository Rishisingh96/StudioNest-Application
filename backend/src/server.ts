import app from './app';
import { connectPrisma, disconnectPrisma } from './database/prisma';
import { env } from './config/env';

const startServer = async (): Promise<void> => {
  try {
    // Connect to PostgreSQL via Prisma
    await connectPrisma();

    const server = app.listen(env.PORT, () => {
      console.log(`🚀 StudioNest Server running in ${env.NODE_ENV} mode on port ${env.PORT}`);
    });

    // Graceful shutdown handling
    const shutdown = async (signal: string) => {
      console.log(`\n${signal} received. Closing HTTP server gracefully...`);
      server.close(async () => {
        console.log('HTTP server closed.');
        await disconnectPrisma();
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

    process.on('unhandledRejection', (reason: Error | any) => {
      console.error('Unhandled Promise Rejection:', reason);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
