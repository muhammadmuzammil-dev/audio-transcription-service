import { v4 as uuidv4 } from 'uuid';
import { prisma } from '../config/database.config';
import { storageService } from './storage.service';

export const audioFileService = {
  async create(input: { buffer: Buffer; originalName: string; mimeType: string; sizeBytes: number }) {
    const id = uuidv4();
    const storageKey = storageService.buildStorageKey(id, input.originalName);
    const storageUrl = await storageService.uploadFile(storageKey, input.buffer, input.mimeType);

    return prisma.audioFile.create({
      data: { id, originalName: input.originalName, storageKey, storageUrl, mimeType: input.mimeType, sizeBytes: input.sizeBytes },
    });
  },

  async findById(id: string) {
    return prisma.audioFile.findUnique({ where: { id }, include: { transcription: true } });
  },

  async updateDuration(id: string, durationSecs: number) {
    return prisma.audioFile.update({ where: { id }, data: { durationSecs } });
  },
};
