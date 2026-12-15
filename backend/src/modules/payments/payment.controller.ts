import { Request, Response, NextFunction } from 'express';
import { PaymentService } from './payment.service';

export class PaymentController {
  static async createOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await PaymentService.createPaymentOrder(req.body);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  static async verifyPayment(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = PaymentService.verifyPayment(req.body);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  static async checkHealth(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const health = await PaymentService.checkRazorpayHealth();
      res.status(health.ok ? 200 : 502).json(health);
    } catch (error) {
      next(error);
    }
  }
}
