import { Request, Response, NextFunction } from 'express';
import { UploadService } from './upload.service';

export class UploadController {
  static async calculatePages(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const files = (req.files as Express.Multer.File[]) || [];
      if (files.length === 0) {
        res.status(400).json({
          message: 'No files uploaded',
          totalPages: 0,
          uploadedFiles: [],
        });
        return;
      }

      const result = await UploadService.calculatePagesFromFiles(files);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }
}
