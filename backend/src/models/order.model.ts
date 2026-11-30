import mongoose, { Document, Model, Schema } from 'mongoose';
import { OrderStatus, OrderStatusType } from '../constants/orderStatus';

export interface IOrderItem {
  productId: mongoose.Types.ObjectId;
  qty: number;
  price: number;
}

export interface IShippingAddress {
  fullName: string;
  street: string;
  city: string;
  postalCode: string;
  country: string;
}

export interface IOrder {
  userId: mongoose.Types.ObjectId;
  items: IOrderItem[];
  totalAmount: number;
  address: IShippingAddress;
  paymentId?: string;
  status: OrderStatusType;
  createdAt: Date;
  updatedAt: Date;
}

export interface IOrderDocument extends IOrder, Document {
  _id: mongoose.Types.ObjectId;
}

const orderItemSchema = new Schema<IOrderItem>(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    qty: { type: Number, required: true, min: 1 },
    price: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const shippingAddressSchema = new Schema<IShippingAddress>(
  {
    fullName: { type: String, required: true },
    street: { type: String, required: true },
    city: { type: String, required: true },
    postalCode: { type: String, required: true },
    country: { type: String, required: true },
  },
  { _id: false }
);

const orderSchema = new Schema<IOrderDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    items: { type: [orderItemSchema], required: true },
    totalAmount: { type: Number, required: true, min: 0 },
    address: { type: shippingAddressSchema, required: true },
    paymentId: { type: String },
    status: {
      type: String,
      enum: [OrderStatus.PENDING, OrderStatus.SHIPPED, OrderStatus.DELIVERED],
      default: OrderStatus.PENDING,
    },
  },
  { timestamps: true }
);

orderSchema.index({ userId: 1, createdAt: -1 });

export const Order: Model<IOrderDocument> = mongoose.model<IOrderDocument>('Order', orderSchema);
export default Order;
