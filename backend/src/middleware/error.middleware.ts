import { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/appError';
import { env } from '../config/env';
import { Prisma } from '@prisma/client';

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
  } else if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      statusCode = 400;
      const target = Array.isArray(err.meta?.target) ? err.meta.target.join(', ') : err.meta?.target || 'field';
      message = `A record with this ${target} already exists`;
    } else if (err.code === 'P2025') {
      statusCode = 404;
      message = 'Requested record not found';
    } else if (err.code === 'P2003') {
      statusCode = 400;
      message = 'Related resource not found or invalid reference';
    } else {
      statusCode = 400;
      message = `Database request error (${err.code})`;
    }
  } else if (err instanceof Prisma.PrismaClientValidationError) {
    statusCode = 400;
    message = 'Invalid database query input parameters';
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
