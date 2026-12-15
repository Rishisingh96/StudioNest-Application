import { Request, Response, NextFunction } from 'express';
import { StudioService } from './studio.service';
import { UnauthorizedError, NotFoundError } from '../../utils/appError';

export class StudioController {
  static async createDocumentOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User authentication required');
      }

      const order = await StudioService.createStudioOrder(req.body, req.user._id.toString());

      res.status(201).json({
        message: 'Order placed successfully',
        order: {
          id: order._id,
          serviceType: order.serviceType,
          totalPrice: order.totalPrice,
          status: order.status,
          createdAt: order.createdAt,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  static async getDocumentOrders(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User authentication required');
      }

      const orders = await StudioService.getUserStudioOrders(req.user._id.toString());
      res.status(200).json(orders);
    } catch (error) {
      next(error);
    }
  }

  static async getAllDocumentOrders(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const orders = await StudioService.getAllStudioOrders();
      res.status(200).json(orders);
    } catch (error) {
      next(error);
    }
  }

  static async getDocumentOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User authentication required');
      }

      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const isAdmin = req.user.role === 'ADMIN';
      const order = await StudioService.getStudioOrderByIdForUser(
        id,
        req.user._id.toString(),
        isAdmin
      );
      if (!order) {
        throw new NotFoundError('Order not found');
      }

      res.status(200).json(order);
    } catch (error) {
      next(error);
    }
  }

  static async cancelDocumentOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new UnauthorizedError('User authentication required');
      }

      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const isAdmin = req.user.role === 'ADMIN';
      const order = await StudioService.cancelStudioOrder(
        id,
        req.user._id.toString(),
        isAdmin
      );

      res.status(200).json({
        message: 'Studio order cancelled successfully',
        order,
      });
    } catch (error) {
      next(error);
    }
  }

  static async updateOrderStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { status } = req.body;
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const order = await StudioService.updateStudioOrderStatus(id, status);

      res.status(200).json({
        message: 'Order status updated successfully',
        order,
      });
    } catch (error) {
      next(error);
    }
  }
}
