import { Router } from 'express';
import { audioController } from '../controllers/audio.controller';
import { uploadMiddleware } from '../middleware/upload.middleware';
import { uploadRateLimiter } from '../middleware/rate-limiter.middleware';

const router = Router();

router.post('/upload', uploadRateLimiter, uploadMiddleware.single('audio'), audioController.upload);

export { router as audioRoutes };
