import { app } from './app';
import { appConfig } from './config/app.config';
import { connectDatabase, disconnectDatabase } from './config/database.config';
import { logger } from './utils/logger';

async function bootstrap() {
  await connectDatabase();

  const server = app.listen(appConfig.port, () => {
    logger.info(`Server running on port ${appConfig.port} [${appConfig.env}]`);
  });

  const shutdown = async (signal: string) => {
    logger.info(`${signal} - shutting down`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('unhandledRejection', (reason) => {
    logger.error('Unhandled rejection', { reason });
    process.exit(1);
  });
}

bootstrap().catch((err) => {
  console.error('Bootstrap failed:', err);
  process.exit(1);
});
