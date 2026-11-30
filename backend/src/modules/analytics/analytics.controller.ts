import { Request, Response, NextFunction } from 'express';
import { AnalyticsService } from './analytics.service';

export class AnalyticsController {
  static async getAdminStats(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const stats = await AnalyticsService.getAdminStats();
      res.status(200).json(stats);
    } catch (error) {
      next(error);
    }
  }
}
