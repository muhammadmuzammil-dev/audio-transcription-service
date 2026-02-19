import { Request, Response } from 'express';
import { transcriptionService } from '../services/transcription.service';
import { enqueueTranscriptionJob } from '../queues/transcription.queue';
import { sendSuccess, sendError } from '../utils/api-response';

export const transcriptionController = {
  async getAll(req: Request, res: Response) {
    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
    const result = await transcriptionService.findAll(page, limit);
    sendSuccess(res, result);
  },

  async getStatus(req: Request, res: Response) {
    const transcription = await transcriptionService.findById(req.params.id);
    if (!transcription) return sendError(res, 'Transcription not found', 404);

    sendSuccess(res, {
      transcriptionId: transcription.id,
      audioFileId: transcription.audioFileId,
      status: transcription.status,
      retryCount: transcription.retryCount,
      createdAt: transcription.createdAt,
      startedAt: transcription.startedAt,
      completedAt: transcription.completedAt,
      errorMessage: transcription.errorMessage,
    });
  },

  async getById(req: Request, res: Response) {
    const transcription = await transcriptionService.findById(req.params.id);
    if (!transcription) return sendError(res, 'Transcription not found', 404);

    if (transcription.status !== 'COMPLETED') {
      return sendSuccess(res, { transcriptionId: transcription.id, status: transcription.status });
    }

    sendSuccess(res, {
      transcriptionId: transcription.id,
      audioFileId: transcription.audioFileId,
      status: transcription.status,
      language: transcription.language,
      text: transcription.text,
      segments: transcription.segments,
      retryCount: transcription.retryCount,
      createdAt: transcription.createdAt,
      startedAt: transcription.startedAt,
      completedAt: transcription.completedAt,
      audioFile: {
        originalName: transcription.audioFile.originalName,
        mimeType: transcription.audioFile.mimeType,
        sizeBytes: transcription.audioFile.sizeBytes,
        durationSecs: transcription.audioFile.durationSecs,
      },
    });
  },

  async retry(req: Request, res: Response) {
    const transcription = await transcriptionService.findById(req.params.id);
    if (!transcription) return sendError(res, 'Transcription not found', 404);
    if (transcription.status !== 'FAILED') {
      return sendError(res, `Cannot retry transcription with status: ${transcription.status}`, 400);
    }

    await transcriptionService.markAsPending(req.params.id);
    await enqueueTranscriptionJob({
      transcriptionId: transcription.id,
      audioFileId: transcription.audioFileId,
      storageKey: transcription.audioFile.storageKey,
    });

    sendSuccess(res, { transcriptionId: transcription.id, status: 'PENDING' }, 'Queued for retry');
  },
};
