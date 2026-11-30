import { prisma } from '../../database/prisma';
import { AdminStatsDTO } from './analytics.dto';
import { Role } from '@prisma/client';

export class AnalyticsService {
  static async getAdminStats(): Promise<AdminStatsDTO> {
    const [totalOrders, totalProducts, totalUsers, revenueAggregate] = await Promise.all([
      prisma.order.count(),
      prisma.product.count(),
      prisma.user.count({ where: { role: Role.CUSTOMER } }),
      prisma.order.aggregate({
        _sum: {
          totalAmount: true,
        },
      }),
    ]);

    const totalRevenue = revenueAggregate._sum.totalAmount
      ? Number(revenueAggregate._sum.totalAmount)
      : 0;

    return {
      totalOrders,
      totalProducts,
      totalUsers,
      totalRevenue,
    };
  }
}
