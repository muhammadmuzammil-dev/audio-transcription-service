import { Request, Response, NextFunction } from 'express';
import { sendError } from '../utils/api-response';

export function errorHandlerMiddleware(err: Error, _req: Request, res: Response, _next: NextFunction) {
  if (err.message.startsWith('Unsupported file type')) return sendError(res, err.message, 400);
  if (err.message === 'File too large') return sendError(res, 'File exceeds maximum allowed size', 413);
  sendError(res, 'Internal server error', 500, err.message);
}
