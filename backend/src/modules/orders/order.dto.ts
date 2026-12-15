import { OrderStatusType } from '../../constants/orderStatus';

export interface OrderItemDTO {
  productId: string;
  name: string;
  price: number;
  qty: number;
  imageUrl?: string;
}

export interface ShippingAddressDTO {
  fullName?: string;
  street: string;
  city: string;
  postalCode: string;
  country: string;
}

export interface CreateOrderDTO {
  items: OrderItemDTO[];
  totalAmount?: number;
  address: ShippingAddressDTO;
  paymentId?: string;
  razorpayOrderId?: string;
  razorpaySignature?: string;
}

export interface UpdateOrderStatusDTO {
  status: OrderStatusType;
}
