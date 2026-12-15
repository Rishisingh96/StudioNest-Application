import { Request, Response, NextFunction } from 'express';
import { Role } from '@prisma/client';
import { AlbumOrderService } from './albumOrder.service';
import { AlbumService } from './album.service';
import { calculateSheetsAndPrice } from '../../utils/albumCalculation';
import { UnauthorizedError, BadRequestError, ForbiddenError } from '../../utils/appError';

export class AlbumOrderController {
  private static assertOrderAccess(
    orderUserId: string | null | undefined,
    reqUser: Express.Request['user']
  ): void {
    if (!reqUser) {
      throw new UnauthorizedError('User authentication required');
    }
    const isAdmin = reqUser.role === Role.ADMIN;
    const isOwner = Boolean(orderUserId && orderUserId === reqUser.id);
    if (!isAdmin && !isOwner) {
      throw new ForbiddenError('You do not have permission to access this album order');
    }
  }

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
      AlbumOrderController.assertOrderAccess(order.userId, req.user);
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
      const existing = await AlbumOrderService.getOrderById(id);
      AlbumOrderController.assertOrderAccess(existing.userId, req.user);

      // Only admins may mutate order fulfillment status
      const payload = { ...req.body };
      if (payload.status !== undefined && req.user?.role !== Role.ADMIN) {
        throw new ForbiddenError('Only admins can update album order status');
      }

      const order = await AlbumOrderService.updateOrder(id, payload);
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
      const existing = await AlbumOrderService.getOrderById(id);
      AlbumOrderController.assertOrderAccess(existing.userId, req.user);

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
      const album = await AlbumService.getAlbumById(albumId);

      const calculation = calculateSheetsAndPrice({
        totalImages: imageCount,
        imagesPerSheet: album.imagesPerSheet,
        pricePerSheet: album.pricePerSheet,
      });

      res.status(200).json({
        success: true,
        data: {
          albumName: album.name,
          albumType: album.albumType,
          totalImages: imageCount,
          imagesPerSheet: album.imagesPerSheet,
          sheets: calculation.sheets,
          pricePerSheet: calculation.pricePerSheet,
          totalPrice: calculation.totalPrice,
          isRecommended: false,
        },
      });
    } catch (error) {
      next(error);
    }
  }
}
