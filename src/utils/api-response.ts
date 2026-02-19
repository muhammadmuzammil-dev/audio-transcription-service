import { Response } from 'express';

export function sendSuccess<T>(res: Response, data: T, message = 'Success', statusCode = 200) {
  res.status(statusCode).json({ success: true, message, data });
}

export function sendError(res: Response, message: string, statusCode = 500, error?: string) {
  res.status(statusCode).json({ success: false, message, error });
}
