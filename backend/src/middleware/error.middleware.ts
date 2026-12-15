import { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/appError';
import { env } from '../config/env';
import { Prisma } from '@prisma/client';

export const errorHandler = (
  err: Error | AppError | Record<string, unknown>,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  let statusCode = 500;
  let message = 'An unexpected internal server error occurred';
  const errObj = err as {
    name?: string;
    message?: string;
    stack?: string;
    statusCode?: number;
    error?: { description?: string };
  };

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
  } else if (errObj?.name === 'ValidationError') {
    statusCode = 400;
    message = errObj.message || 'Validation error';
  } else if (errObj?.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid resource identifier format';
  } else if (errObj?.error?.description) {
    statusCode =
      typeof errObj.statusCode === 'number' && errObj.statusCode >= 400 && errObj.statusCode < 500
        ? errObj.statusCode
        : 502;
    message = errObj.error.description;
  } else if (errObj?.message) {
    message = errObj.message;
  }

  if (statusCode >= 500) {
    console.error('[ErrorMiddleware] Unhandled Server Error:', err);
  }

  res.status(statusCode).json({
    message,
    ...(env.NODE_ENV === 'development' && errObj?.stack ? { stack: errObj.stack } : {}),
  });
};
