import { prisma } from '../../database/prisma';
import { AdminStatsDTO, RecentAdminOrderDTO } from './analytics.dto';
import { Role } from '@prisma/client';

export class AnalyticsService {
  static async getAdminStats(): Promise<AdminStatsDTO> {
    const [
      shopOrders,
      studioOrders,
      albumOrders,
      totalProducts,
      lowStockProductsRaw,
      totalUsers,
      verifiedUsers,
    ] = await Promise.all([
      prisma.order.findMany({
        include: {
          user: { select: { name: true, email: true } },
          items: { select: { qty: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.studioOrder.findMany({
        include: {
          user: { select: { name: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.albumOrder.findMany({
        include: {
          user: { select: { name: true, email: true } },
          album: { select: { name: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.product.count(),
      prisma.product.findMany({
        where: { stock: { lte: 5 } },
        orderBy: { stock: 'asc' },
        take: 6,
      }),
      prisma.user.count({ where: { role: Role.CUSTOMER } }),
      prisma.user.count({
        where: {
          role: Role.CUSTOMER,
          OR: [{ isEmailVerified: true }, { isPhoneVerified: true }],
        },
      }),
    ]);

    const statusCounts = {
      pending: 0,
      processing: 0,
      shipped: 0,
      delivered: 0,
      completed: 0,
      cancelled: 0,
    };

    const trackStatus = (rawStatus: string) => {
      const s = String(rawStatus || '').toLowerCase();
      if (s === 'pending') statusCounts.pending++;
      else if (s === 'processing') statusCounts.processing++;
      else if (s === 'shipped') statusCounts.shipped++;
      else if (s === 'delivered') statusCounts.delivered++;
      else if (s === 'completed') statusCounts.completed++;
      else if (s === 'cancelled') statusCounts.cancelled++;
    };

    let shopRevenue = 0;
    const recentShop: RecentAdminOrderDTO[] = shopOrders.map((o) => {
      const amt = Number(o.totalAmount || 0);
      if (o.status !== 'CANCELLED') shopRevenue += amt;
      trackStatus(o.status);
      const itemCount = o.items.reduce((acc, i) => acc + i.qty, 0);
      return {
        id: o.id,
        type: 'shop',
        customerName: o.user?.name || o.shippingFullName || 'Customer',
        customerEmail: o.user?.email || '',
        summary: `${itemCount} Shop Item(s)`,
        totalAmount: amt,
        status: o.status.toLowerCase(),
        createdAt: o.createdAt.toISOString(),
      };
    });

    let studioRevenue = 0;
    const recentStudio: RecentAdminOrderDTO[] = studioOrders.map((s) => {
      const amt = Number(s.totalPrice || 0);
      if (s.status !== 'CANCELLED') studioRevenue += amt;
      trackStatus(s.status);
      return {
        id: s.id,
        type: 'studio',
        customerName: s.user?.name || 'Customer',
        customerEmail: s.user?.email || '',
        summary: s.serviceType.toLowerCase().replace(/_/g, ' '),
        totalAmount: amt,
        status: s.status.toLowerCase(),
        createdAt: s.createdAt.toISOString(),
      };
    });

    let albumRevenue = 0;
    const recentAlbums: RecentAdminOrderDTO[] = albumOrders.map((a) => {
      const amt = Number(a.totalPrice || 0);
      if (a.status !== 'CANCELLED') albumRevenue += amt;
      trackStatus(a.status);
      return {
        id: a.id,
        type: 'album',
        customerName: a.user?.name || 'Customer',
        customerEmail: a.user?.email || '',
        summary: `${a.album?.name || 'Custom Album'} (${a.sheets} sheets)`,
        totalAmount: amt,
        status: a.status.toLowerCase(),
        createdAt: a.createdAt.toISOString(),
      };
    });

    const recentOrders = [...recentShop, ...recentStudio, ...recentAlbums]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 8);

    const lowStockProducts = lowStockProductsRaw.map((p) => ({
      id: p.id,
      name: p.name,
      category: p.category,
      stock: p.stock,
      price: Number(p.price),
    }));

    return {
      totalOrders: shopOrders.length + studioOrders.length + albumOrders.length,
      totalShopOrders: shopOrders.length,
      totalStudioOrders: studioOrders.length,
      totalAlbumOrders: albumOrders.length,
      totalProducts,
      lowStockCount: lowStockProducts.length,
      totalUsers,
      verifiedUsers,
      totalRevenue: Number((shopRevenue + studioRevenue + albumRevenue).toFixed(2)),
      shopRevenue: Number(shopRevenue.toFixed(2)),
      studioRevenue: Number(studioRevenue.toFixed(2)),
      albumRevenue: Number(albumRevenue.toFixed(2)),
      statusCounts,
      lowStockProducts,
      recentOrders,
    };
  }
}
