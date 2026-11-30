import { Order } from '../../models/order.model';
import { Product } from '../../models/product.model';
import { User } from '../../models/user.model';
import { AdminStatsDTO } from './analytics.dto';
import { UserRole } from '../../constants/roles';

export class AnalyticsService {
  static async getAdminStats(): Promise<AdminStatsDTO> {
    const [totalOrders, totalProducts, totalUsers, revenueResult] = await Promise.all([
      Order.countDocuments({}),
      Product.countDocuments({}),
      User.countDocuments({ role: UserRole.USER }),
      Order.aggregate<{ _id: null; totalRevenue: number }>([
        { $group: { _id: null, totalRevenue: { $sum: '$totalAmount' } } },
      ]),
    ]);

    const totalRevenue = revenueResult.length > 0 ? revenueResult[0].totalRevenue : 0;

    return {
      totalOrders,
      totalProducts,
      totalUsers,
      totalRevenue,
    };
  }
}
