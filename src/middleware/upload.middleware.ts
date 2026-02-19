import multer, { FileFilterCallback } from 'multer';
import { Request } from 'express';
import { appConfig } from '../config/app.config';

export const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: appConfig.upload.maxFileSizeBytes },
  fileFilter: (_req: Request, file: Express.Multer.File, cb: FileFilterCallback) => {
    if (appConfig.upload.allowedMimeTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Unsupported file type: ${file.mimetype}`));
    }
  },
});
