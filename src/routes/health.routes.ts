import { Router } from 'express';
import { prisma } from '../config/database.config';
import { redisConnection } from '../config/redis.config';

const router = Router();

router.get('/', async (_req, res) => {
  const services: Record<string, string> = {};

  try {
    await prisma.$queryRaw`SELECT 1`;
    services.database = 'healthy';
  } catch {
    services.database = 'unhealthy';
  }

  try {
    await redisConnection.ping();
    services.redis = 'healthy';
  } catch {
    services.redis = 'unhealthy';
  }

  const allHealthy = Object.values(services).every((s) => s === 'healthy');
  res.status(allHealthy ? 200 : 503).json({ status: allHealthy ? 'ok' : 'degraded', services });
});

export { router as healthRoutes };
