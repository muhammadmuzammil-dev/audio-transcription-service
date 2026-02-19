import dotenv from 'dotenv';
dotenv.config();

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) throw new Error(`Missing required env: ${key}`);
  return value;
}

export const appConfig = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '3000', 10),
  database: { url: requireEnv('DATABASE_URL') },
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD || undefined,
  },
  aws: {
    region: requireEnv('AWS_REGION'),
    accessKeyId: requireEnv('AWS_ACCESS_KEY_ID'),
    secretAccessKey: requireEnv('AWS_SECRET_ACCESS_KEY'),
    s3Bucket: requireEnv('AWS_S3_BUCKET'),
  },
  openai: { apiKey: requireEnv('OPENAI_API_KEY') },
  upload: {
    maxFileSizeBytes: parseInt(process.env.MAX_FILE_SIZE_MB || '100', 10) * 1024 * 1024,
    allowedMimeTypes: (
      process.env.ALLOWED_MIME_TYPES || 'audio/mpeg,audio/wav,audio/mp4,audio/webm,audio/ogg,video/mp4'
    ).split(','),
  },
  queue: {
    concurrency: parseInt(process.env.TRANSCRIPTION_QUEUE_CONCURRENCY || '3', 10),
  },
};
