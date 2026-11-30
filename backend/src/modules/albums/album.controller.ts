import { Request, Response, NextFunction } from 'express';
import { AlbumService } from './album.service';
import { calculateSheetsAndPrice } from '../../utils/albumCalculation';
import { BadRequestError, NotFoundError } from '../../utils/appError';

export class AlbumController {
  static async getAlbums(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await AlbumService.getAllAlbums();
      res.status(200).json(data);
    } catch (error) {
      next(error);
    }
  }

  static async calculatePrice(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { albumId, totalImages } = req.body;
      if (!albumId && albumId !== 0) {
        throw new BadRequestError('albumId is required');
      }

      const result = await AlbumService.calculateAlbumPrice(String(albumId), Number(totalImages) || 0);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  static async createAlbum(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const album = await AlbumService.createAlbum(req.body);
      res.status(201).json(album);
    } catch (error) {
      next(error);
    }
  }

  static async getAlbumById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const album = await AlbumService.getAlbumById(id);
      res.status(200).json(album);
    } catch (error) {
      next(error);
    }
  }

  static async updateAlbum(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const album = await AlbumService.updateAlbum(id, req.body);
      res.status(200).json(album);
    } catch (error) {
      next(error);
    }
  }

  static async deleteAlbum(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      await AlbumService.deleteAlbum(id);
      res.status(200).json({ message: 'Album deleted successfully' });
    } catch (error) {
      next(error);
    }
  }

  // Support /api/order calculation route
  static async createAlbumOrderCalculation(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { albumType, totalImages } = req.body;

      if (!albumType) {
        throw new BadRequestError('albumType is required');
      }

      if (totalImages === undefined || Number(totalImages) < 0) {
        throw new BadRequestError('totalImages must be a positive number');
      }

      const album = await AlbumService.findAlbumByType(albumType);
      if (!album) {
        throw new NotFoundError('Album type not found');
      }

      const calculation = calculateSheetsAndPrice({
        totalImages: Number(totalImages),
        imagesPerSheet: album.imagesPerSheet,
        pricePerSheet: album.pricePerSheet,
      });

      res.status(200).json({
        albumType: album.albumType,
        totalImages: Number(totalImages),
        imagesPerSheet: album.imagesPerSheet,
        pricePerSheet: calculation.pricePerSheet,
        sheets: calculation.sheets,
        totalPrice: calculation.totalPrice,
      });
    } catch (error) {
      next(error);
    }
  }
}
