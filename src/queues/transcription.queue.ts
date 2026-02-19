import { Queue } from 'bullmq';
import { redisConnection } from '../config/redis.config';
import { TranscriptionJobPayload } from '../types';

export const TRANSCRIPTION_QUEUE_NAME = 'transcription';

export const transcriptionQueue = new Queue<TranscriptionJobPayload>(TRANSCRIPTION_QUEUE_NAME, {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 5000 },
    removeOnComplete: { count: 100 },
    removeOnFail: { count: 50 },
  },
});

export async function enqueueTranscriptionJob(payload: TranscriptionJobPayload) {
  return transcriptionQueue.add('transcribe', payload, { jobId: payload.transcriptionId });
}
