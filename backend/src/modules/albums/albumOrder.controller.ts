import { Request, Response, NextFunction } from 'express';
import { AlbumOrderService } from './albumOrder.service';
import { Album } from '../../models/album.model';
import { calculateSheetsAndPrice } from '../../utils/albumCalculation';
import { UnauthorizedError, BadRequestError, NotFoundError } from '../../utils/appError';

export class AlbumOrderController {
  static async createAlbumOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User authentication required');
      }

      const order = await AlbumOrderService.createOrder(req.body, req.user._id.toString());
      res.status(201).json({
        message: 'Album order created successfully',
        success: true,
        data: order,
      });
    } catch (error) {
      next(error);
    }
  }

  static async getAlbumOrders(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User authentication required');
      }

      const orders = await AlbumOrderService.getUserOrders(req.user._id.toString());
      res.status(200).json({
        success: true,
        data: orders,
      });
    } catch (error) {
      next(error);
    }
  }

  static async getAlbumOrderById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const order = await AlbumOrderService.getOrderById(id);
      res.status(200).json({
        success: true,
        data: order,
      });
    } catch (error) {
      next(error);
    }
  }

  static async updateAlbumOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const order = await AlbumOrderService.updateOrder(id, req.body);
      res.status(200).json({
        message: 'Album order updated successfully',
        success: true,
        data: order,
      });
    } catch (error) {
      next(error);
    }
  }

  static async deleteAlbumOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      await AlbumOrderService.deleteOrder(id);
      res.status(200).json({
        message: 'Album order deleted successfully',
        success: true,
      });
    } catch (error) {
      next(error);
    }
  }

  static async getAllAlbumOrders(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const orders = await AlbumOrderService.getAllOrders();
      res.status(200).json({
        success: true,
        data: orders,
      });
    } catch (error) {
      next(error);
    }
  }

  static async createAlbumOrderWithJsonImages(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User authentication required');
      }

      const order = await AlbumOrderService.createOrder(req.body, req.user._id.toString());
      res.status(201).json({
        message: 'Album order created successfully with JSON images',
        success: true,
        data: order,
      });
    } catch (error) {
      next(error);
    }
  }

  static async calculatePriceWithJson(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { albumId, totalImages, images } = req.body;
      if (!albumId) {
        throw new BadRequestError('Album ID is required');
      }

      const imageCount = Number(totalImages) || (images ? images.length : 0);
      const album = await Album.findById(albumId);
      if (!album) {
        throw new NotFoundError('Album not found');
      }

      const calculation = calculateSheetsAndPrice({
        totalImages: imageCount,
        imagesPerSheet: album.imagesPerSheet,
        pricePerSheet: album.pricePerSheet,
      });

      res.status(200).json({
        success: true,
        data: {
          albumName: album.name,
          albumType: album.albumType || album.type,
          totalImages: imageCount,
          imagesPerSheet: album.imagesPerSheet,
          sheets: calculation.sheets,
          pricePerSheet: calculation.pricePerSheet,
          totalPrice: calculation.totalPrice,
          isRecommended: album.isRecommended,
        },
      });
    } catch (error) {
      next(error);
    }
  }
}
