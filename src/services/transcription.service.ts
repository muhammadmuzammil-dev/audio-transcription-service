import { TranscriptionStatus } from '@prisma/client';
import { prisma } from '../config/database.config';
import { TranscriptionResult } from '../types';

export const transcriptionService = {
  async create(audioFileId: string) {
    return prisma.transcription.create({ data: { audioFileId, status: TranscriptionStatus.PENDING } });
  },

  async findById(id: string) {
    return prisma.transcription.findUnique({ where: { id }, include: { audioFile: true } });
  },

  async markAsProcessing(id: string) {
    return prisma.transcription.update({ where: { id }, data: { status: TranscriptionStatus.PROCESSING, startedAt: new Date() } });
  },

  async markAsCompleted(id: string, result: TranscriptionResult) {
    return prisma.transcription.update({
      where: { id },
      data: {
        status: TranscriptionStatus.COMPLETED,
        text: result.text,
        language: result.language,
        segments: result.segments as object[],
        completedAt: new Date(),
      },
    });
  },

  async markAsFailed(id: string, errorMessage: string, retryCount: number) {
    return prisma.transcription.update({
      where: { id },
      data: { status: TranscriptionStatus.FAILED, errorMessage, retryCount },
    });
  },

  async markAsPending(id: string) {
    return prisma.transcription.update({
      where: { id },
      data: { status: TranscriptionStatus.PENDING, errorMessage: null, startedAt: null },
    });
  },

  async findAll(page: number, limit: number) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      prisma.transcription.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { audioFile: { select: { originalName: true, sizeBytes: true } } },
      }),
      prisma.transcription.count(),
    ]);
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  },
};
