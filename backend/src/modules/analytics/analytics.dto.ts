export interface RecentAdminOrderDTO {
  id: string;
  type: 'shop' | 'studio' | 'album';
  customerName: string;
  customerEmail: string;
  summary: string;
  totalAmount: number;
  status: string;
  createdAt: string;
}

export interface LowStockProductDTO {
  id: string;
  name: string;
  category: string;
  stock: number;
  price: number;
}

export interface AdminStatsDTO {
  totalOrders: number;
  totalShopOrders: number;
  totalStudioOrders: number;
  totalAlbumOrders: number;
  totalProducts: number;
  lowStockCount: number;
  totalUsers: number;
  verifiedUsers: number;
  totalRevenue: number;
  shopRevenue: number;
  studioRevenue: number;
  albumRevenue: number;
  statusCounts: {
    pending: number;
    processing: number;
    shipped: number;
    delivered: number;
    completed: number;
    cancelled: number;
  };
  lowStockProducts: LowStockProductDTO[];
  recentOrders: RecentAdminOrderDTO[];
}
