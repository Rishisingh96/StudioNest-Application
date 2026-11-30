import { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/appError';
import { env } from '../config/env';

export const errorHandler = (
  err: Error | AppError,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  let statusCode = 500;
  let message = 'An unexpected internal server error occurred';

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    message = err.message;
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid resource identifier format';
  } else if (err.message) {
    message = err.message;
  }

  if (statusCode >= 500) {
    console.error('[ErrorMiddleware] Unhandled Server Error:', err);
  }

  res.status(statusCode).json({
    message,
    ...(env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};
