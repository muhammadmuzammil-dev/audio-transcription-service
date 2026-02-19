import { Worker, Job } from 'bullmq';
import { redisConnection } from '../config/redis.config';
import { connectDatabase, disconnectDatabase } from '../config/database.config';
import { TRANSCRIPTION_QUEUE_NAME } from '../queues/transcription.queue';
import { transcriptionService } from '../services/transcription.service';
import { audioFileService } from '../services/audio-file.service';
import { storageService } from '../services/storage.service';
import { whisperService } from '../services/whisper.service';
import { appConfig } from '../config/app.config';
import { TranscriptionJobPayload } from '../types';
import { logger } from '../utils/logger';

async function processJob(job: Job<TranscriptionJobPayload>) {
  const { transcriptionId, audioFileId, storageKey } = job.data;

  await transcriptionService.markAsProcessing(transcriptionId);

  const audioFile = await audioFileService.findById(audioFileId);
  if (!audioFile) throw new Error(`AudioFile not found: ${audioFileId}`);

  const buffer = await storageService.getFileBuffer(storageKey);
  const result = await whisperService.transcribeBuffer(buffer, audioFile.originalName, audioFile.mimeType);

  await transcriptionService.markAsCompleted(transcriptionId, result);

  if (result.duration > 0) {
    await audioFileService.updateDuration(audioFileId, result.duration);
  }
}

async function onFailed(job: Job<TranscriptionJobPayload> | undefined, error: Error) {
  if (!job) return;
  const isFinal = job.attemptsMade >= (job.opts.attempts ?? 1) - 1;
  if (isFinal) {
    await transcriptionService.markAsFailed(job.data.transcriptionId, error.message, job.attemptsMade);
  }
}

async function startWorker() {
  await connectDatabase();

  const worker = new Worker<TranscriptionJobPayload>(TRANSCRIPTION_QUEUE_NAME, processJob, {
    connection: redisConnection,
    concurrency: appConfig.queue.concurrency,
  });

  worker.on('failed', onFailed);
  worker.on('error', (err) => logger.error('Worker error', { error: err.message }));

  logger.info('Transcription worker started');

  const shutdown = async () => {
    await worker.close();
    await disconnectDatabase();
    process.exit(0);
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

startWorker().catch((err) => {
  console.error('Failed to start worker:', err);
  process.exit(1);
});
