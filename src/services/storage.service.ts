import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { appConfig } from '../config/app.config';

const client = new S3Client({
  region: appConfig.aws.region,
  credentials: {
    accessKeyId: appConfig.aws.accessKeyId,
    secretAccessKey: appConfig.aws.secretAccessKey,
  },
});

const bucket = appConfig.aws.s3Bucket;

export const storageService = {
  buildStorageKey(audioFileId: string, originalName: string) {
    const ext = originalName.split('.').pop() || 'audio';
    return `audio/${audioFileId}.${ext}`;
  },

  async uploadFile(key: string, buffer: Buffer, mimeType: string): Promise<string> {
    await client.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: buffer, ContentType: mimeType }));
    return `https://${bucket}.s3.${appConfig.aws.region}.amazonaws.com/${key}`;
  },

  async getFileBuffer(key: string): Promise<Buffer> {
    const response = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
    const chunks: Uint8Array[] = [];
    for await (const chunk of response.Body as AsyncIterable<Uint8Array>) {
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  },

  async deleteFile(key: string): Promise<void> {
    await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
  },
};
