export interface User {
  _id: string;
  name: string;
  email: string;
  phone?: string | null;
  isEmailVerified?: boolean;
  isPhoneVerified?: boolean;
  role: 'user' | 'admin';
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthUser extends User {
  token: string;
}

export interface ProductReview {
  id?: string;
  _id?: string;
  userId?: string;
  name: string;
  rating: number;
  comment: string;
  createdAt?: string;
}

export interface Product {
  _id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  stock: number;
  imageUrl: string;
  ratings?: number;
  numReviews?: number;
  reviews?: ProductReview[];
  createdAt?: string;
  updatedAt?: string;
}

export interface CartItem {
  _id: string;
  name: string;
  price: number;
  imageUrl: string;
  stock: number;
  qty: number;
}

export interface ShippingAddress {
  fullName?: string;
  street: string;
  city: string;
  postalCode: string;
  country: string;
}

export interface OrderItem {
  productId: string;
  name: string;
  price: number;
  qty: number;
  imageUrl?: string;
}

export interface Order {
  _id: string;
  userId: string | User;
  items: OrderItem[];
  totalAmount: number;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  address: ShippingAddress;
  paymentId?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface StudioFileItem {
  originalName: string;
  filename: string;
  path: string;
  size: number;
  mimetype: string;
  pages: number;
  pdfUrl?: string;
  imageUrl?: string;
  publicId?: string;
}

export interface StudioPhotoItem {
  size: string;
  combo?: string;
  quantity: number;
  price: number;
  fileName?: string;
}

export interface StudioOrder {
  _id: string;
  id?: string;
  userId?: string | User;
  serviceType:
    | 'notes-printing'
    | 'photocopy'
    | 'lamination'
    | 'photo-printing'
    | 'digital-restoration'
    | 'banner-poster'
    | 'event-materials'
    | 'invitation-card'
    | 'custom-mug'
    | 'tshirt-printing';
  printType?: 'bw' | 'color';
  totalPages?: number;
  quantity?: number;
  laminationType?: 'glossy' | 'matte';
  totalPrice: number;
  specifications?: Record<string, any> | null;
  files?: StudioFileItem[];
  photos?: StudioPhotoItem[];
  status: 'pending' | 'processing' | 'completed' | 'cancelled';
  orderDateTime?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Album {
  _id: string;
  name: string;
  albumType: string;
  type?: string;
  description?: string;
  imagesPerSheet: number;
  pricePerSheet: number;
  isRecommended?: boolean;
  folderId?: number;
  previewImages: string[];
}

export interface AlbumOrder {
  _id: string;
  userId?: string | User;
  albumId: string | Album;
  images: string[];
  totalImages: number;
  sheets: number;
  pricePerSheet: number;
  totalPrice: number;
  status: 'pending' | 'processing' | 'completed' | 'cancelled';
  createdAt: string;
}

export interface AlbumCalculationResult {
  albumName?: string;
  albumType?: string;
  totalImages: number;
  imagesPerSheet: number;
  sheets: number;
  pricePerSheet: number;
  totalPrice: number;
  isRecommended?: boolean;
}

export interface RecentAdminOrder {
  id: string;
  type: 'shop' | 'studio' | 'album';
  customerName: string;
  customerEmail: string;
  summary: string;
  totalAmount: number;
  status: string;
  createdAt: string;
}

export interface LowStockProduct {
  id: string;
  name: string;
  category: string;
  stock: number;
  price: number;
}

export interface AdminStats {
  totalOrders: number;
  totalShopOrders?: number;
  totalStudioOrders?: number;
  totalAlbumOrders?: number;
  totalProducts: number;
  lowStockCount?: number;
  totalUsers: number;
  verifiedUsers?: number;
  totalRevenue: number;
  shopRevenue?: number;
  studioRevenue?: number;
  albumRevenue?: number;
  statusCounts?: {
    pending: number;
    processing: number;
    shipped: number;
    delivered: number;
    completed: number;
    cancelled: number;
  };
  lowStockProducts?: LowStockProduct[];
  recentOrders?: RecentAdminOrder[];
}
