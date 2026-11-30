import { NextFunction, Request, Response } from 'express';

export const handleFileData = (req: Request, _res: Response, next: NextFunction): void => {
  if (!req.body) {
    req.body = {};
    return next();
  }

  if (req.body.files && typeof req.body.files === 'string') {
    try {
      req.body.files = JSON.parse(req.body.files);
    } catch (error) {
      console.error('[Middleware] Error parsing files JSON from request body:', error);
    }
  }

  next();
};
