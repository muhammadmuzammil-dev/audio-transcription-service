import { Request, Response } from 'express';
import { audioFileService } from '../services/audio-file.service';
import { transcriptionService } from '../services/transcription.service';
import { enqueueTranscriptionJob } from '../queues/transcription.queue';
import { sendSuccess, sendError } from '../utils/api-response';

export const audioController = {
  async upload(req: Request, res: Response) {
    if (!req.file) return sendError(res, 'No audio file provided', 400);

    const { buffer, originalname, mimetype, size } = req.file;

    const audioFile = await audioFileService.create({
      buffer,
      originalName: originalname,
      mimeType: mimetype,
      sizeBytes: size,
    });

    const transcription = await transcriptionService.create(audioFile.id);

    await enqueueTranscriptionJob({
      transcriptionId: transcription.id,
      audioFileId: audioFile.id,
      storageKey: audioFile.storageKey,
    });

    sendSuccess(
      res,
      { audioFileId: audioFile.id, transcriptionId: transcription.id, status: transcription.status },
      'File uploaded and queued for transcription',
      202,
    );
  },
};
