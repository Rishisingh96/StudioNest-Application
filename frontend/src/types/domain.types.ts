export interface User {
  _id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthUser extends User {
  token: string;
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
  reviews?: Array<{
    name: string;
    rating: number;
    comment: string;
    createdAt?: string;
  }>;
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
  serviceType: 'notes-printing' | 'photocopy' | 'lamination' | 'photo-printing';
  printType?: 'bw' | 'color';
  totalPages?: number;
  quantity?: number;
  laminationType?: 'glossy' | 'matte';
  totalPrice: number;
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

export interface AdminStats {
  totalOrders: number;
  totalProducts: number;
  totalUsers: number;
  totalRevenue: number;
}
