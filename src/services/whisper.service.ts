import OpenAI from 'openai';
import { appConfig } from '../config/app.config';
import { TranscriptionResult } from '../types';

const openai = new OpenAI({ apiKey: appConfig.openai.apiKey });

export const whisperService = {
  async transcribeBuffer(buffer: Buffer, filename: string, mimeType: string): Promise<TranscriptionResult> {
    const file = new File([buffer], filename, { type: mimeType });

    const response = await openai.audio.transcriptions.create({
      file,
      model: 'whisper-1',
      response_format: 'verbose_json',
      timestamp_granularities: ['segment'],
    });

    return {
      text: response.text,
      language: response.language ?? 'unknown',
      duration: response.duration ?? 0,
      segments: (response.segments ?? []).map((seg, idx) => ({
        id: idx,
        start: seg.start,
        end: seg.end,
        text: seg.text,
      })),
    };
  },
};
