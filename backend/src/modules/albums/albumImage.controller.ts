import fs from 'fs';
import path from 'path';
import { Request, Response, NextFunction } from 'express';
import { sanitizeFilename, validatePathWithinDirectory } from '../../utils/security';
import { BadRequestError, NotFoundError } from '../../utils/appError';

const uploadDir = path.resolve(process.cwd(), 'uploads/album-images');

export class AlbumImageController {
  static async uploadAlbumImages(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const files = (req.files as Express.Multer.File[]) || [];
      if (files.length === 0) {
        res.status(400).json({
          message: 'No files uploaded',
          success: false,
          uploadedFiles: [],
        });
        return;
      }

      const uploadedFiles = files.map((file) => ({
        filename: file.filename,
        originalName: file.originalname,
        path: file.path,
        size: file.size,
        mimetype: file.mimetype,
        url: `/uploads/album-images/${file.filename}`,
      }));

      res.status(200).json({
        message: 'Images uploaded successfully',
        success: true,
        data: {
          totalImages: uploadedFiles.length,
          uploadedFiles,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  static async deleteAlbumImage(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const rawParam = Array.isArray(req.params.filename) ? req.params.filename[0] : req.params.filename;
      const filename = sanitizeFilename(rawParam);
      if (!filename) {
        throw new BadRequestError('Invalid filename');
      }

      const filePath = path.join(uploadDir, filename);
      if (!validatePathWithinDirectory(filePath, uploadDir)) {
        throw new BadRequestError('Access denied: Invalid file path');
      }

      if (fs.existsSync(filePath)) {
        await fs.promises.unlink(filePath);
        res.status(200).json({
          message: 'Image deleted successfully',
          success: true,
        });
      } else {
        throw new NotFoundError('Image not found');
      }
    } catch (error) {
      next(error);
    }
  }

  static async getAlbumImages(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!fs.existsSync(uploadDir)) {
        res.status(200).json({
          success: true,
          data: {
            totalImages: 0,
            images: [],
          },
        });
        return;
      }

      const files = await fs.promises.readdir(uploadDir);
      const images = await Promise.all(
        files.map(async (filename) => {
          const filePath = path.join(uploadDir, filename);
          const stats = await fs.promises.stat(filePath);
          return {
            filename,
            url: `/uploads/album-images/${filename}`,
            size: stats.size,
            createdAt: stats.birthtime,
            modifiedAt: stats.mtime,
          };
        })
      );

      res.status(200).json({
        success: true,
        data: {
          totalImages: images.length,
          images,
        },
      });
    } catch (error) {
      next(error);
    }
  }
}
