import { Router } from 'express';
import { transcriptionController } from '../controllers/transcription.controller';

const router = Router();

router.get('/', transcriptionController.getAll);
router.get('/:id/status', transcriptionController.getStatus);
router.get('/:id', transcriptionController.getById);
router.post('/:id/retry', transcriptionController.retry);

export { router as transcriptionRoutes };
