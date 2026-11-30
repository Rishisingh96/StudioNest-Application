import path from 'path';
import { BadRequestError, ForbiddenError } from './appError';

const SAFE_FILENAME_REGEX = /^[a-zA-Z0-9_\-.]+\.[a-zA-Z0-9]+$/;

export const sanitizeFilename = (filename: string): string => {
  if (!filename || typeof filename !== 'string') {
    throw new BadRequestError('Invalid filename provided');
  }

  // Detect path traversal sequences like ../ or ..\ or slashes
  if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
    throw new ForbiddenError('Path traversal sequence detected in filename');
  }

  const base = path.basename(filename).trim();

  if (!SAFE_FILENAME_REGEX.test(base)) {
    throw new BadRequestError('Filename contains unsupported special characters');
  }

  return base;
};

export const validatePathWithinDirectory = (targetPath: string, rootDirectory: string): string => {
  const resolvedRoot = path.resolve(rootDirectory);
  const resolvedTarget = path.resolve(targetPath);

  if (!resolvedTarget.startsWith(resolvedRoot)) {
    throw new ForbiddenError('Target path traverses outside of the permitted root directory');
  }

  return resolvedTarget;
};
