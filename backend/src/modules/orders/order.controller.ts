import { Request, Response, NextFunction } from 'express';
import { Role } from '@prisma/client';
import { OrderService } from './order.service';
import { BadRequestError } from '../../utils/appError';

export class OrderController {
  static async addOrderItems(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new BadRequestError('User not authenticated');
      }

      const order = await OrderService.createOrder(
        req.user._id.toString(),
        req.user.email,
        req.user.name,
        req.body
      );

      res.status(201).json(order);
    } catch (error) {
      next(error);
    }
  }

  static async getMyOrders(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new BadRequestError('User not authenticated');
      }

      const orders = await OrderService.getMyOrders(req.user._id.toString());
      res.status(200).json(orders);
    } catch (error) {
      next(error);
    }
  }

  static async getOrderById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new BadRequestError('User not authenticated');
      }
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const order = await OrderService.getOrderById(
        id,
        req.user._id.toString(),
        req.user.role === Role.ADMIN
      );
      res.status(200).json(order);
    } catch (error) {
      next(error);
    }
  }

  static async cancelOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw new BadRequestError('User not authenticated');
      }
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const order = await OrderService.cancelOrder(
        id,
        req.user._id.toString(),
        req.user.role === Role.ADMIN
      );
      res.status(200).json(order);
    } catch (error) {
      next(error);
    }
  }

  static async getOrders(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const orders = await OrderService.getAllOrders();
      res.status(200).json(orders);
    } catch (error) {
      next(error);
    }
  }

  static async updateOrderStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const updatedOrder = await OrderService.updateOrderStatus(id, req.body);
      res.status(200).json(updatedOrder);
    } catch (error) {
      next(error);
    }
  }
}
