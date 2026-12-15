import crypto from 'crypto';
import { Order, OrderItem, OrderStatus, Product, User } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import { prisma } from '../../database/prisma';
import { env } from '../../config/env';
import { CreateOrderDTO, UpdateOrderStatusDTO } from './order.dto';
import { BadRequestError, NotFoundError } from '../../utils/appError';
import { sendEmail } from '../../utils/email';

export type PopulatedOrder = Omit<Order, 'totalAmount'> & {
  _id: string;
  totalAmount: number;
  address: {
    fullName: string;
    street: string;
    city: string;
    postalCode: string;
    country: string;
  };
  items: Array<
    Omit<OrderItem, 'price'> & {
      price: number;
      name?: string;
      imageUrl?: string;
      product?: Omit<Product, 'price' | 'ratings'> & { price: number; ratings: number };
    }
  >;
  user?: Pick<User, 'id' | 'name' | 'email'>;
};

export class OrderService {
  private static formatOrder(order: any): PopulatedOrder {
    return {
      ...order,
      _id: order.id,
      status: String(order.status || 'PENDING').toLowerCase(),
      totalAmount: Number(order.totalAmount),
      items: Array.isArray(order.items)
        ? order.items.map((item: any) => ({
            ...item,
            price: Number(item.price),
            name: item.product?.name || item.name,
            imageUrl: item.product?.imageUrl || item.imageUrl,
            ...(item.product
              ? {
                  product: {
                    ...item.product,
                    _id: item.product.id,
                    price: Number(item.product.price),
                    ratings: Number(item.product.ratings),
                  },
                }
              : {}),
          }))
        : [],
      address: {
        fullName: order.shippingFullName,
        street: order.shippingStreet,
        city: order.shippingCity,
        postalCode: order.shippingPostalCode,
        country: order.shippingCountry,
      },
    };
  }

  private static verifyRazorpaySignature(
    razorpayOrderId: string,
    razorpayPaymentId: string,
    razorpaySignature: string
  ): void {
    if (!env.RAZORPAY_KEY_SECRET) {
      throw new BadRequestError('Payment verification secret is not configured on the server');
    }
    const expected = crypto
      .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');

    const a = Buffer.from(expected, 'hex');
    const b = Buffer.from(razorpaySignature, 'hex');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      throw new BadRequestError('Invalid payment signature verification');
    }
  }

  static async createOrder(
    userId: string,
    userEmail: string,
    userName: string,
    dto: CreateOrderDTO
  ): Promise<PopulatedOrder> {
    const { items, address, paymentId, razorpayOrderId, razorpaySignature } = dto;

    if (!items || items.length === 0) {
      throw new BadRequestError('No order items provided');
    }

    if (!paymentId) {
      throw new BadRequestError('Verified paymentId is required to place an order');
    }

    if (razorpayOrderId || razorpaySignature) {
      if (!razorpayOrderId || !razorpaySignature) {
        throw new BadRequestError('Complete Razorpay order ID and signature are required');
      }
      this.verifyRazorpaySignature(razorpayOrderId, paymentId, razorpaySignature);
    }

    // Atomic transaction: verify products, recompute server-side price, atomically check & decrement stock
    const createdOrder = await prisma.$transaction(async (tx) => {
      if (razorpayOrderId) {
        const duplicateOrder = await tx.order.findUnique({
          where: { razorpayOrderId },
        });
        if (duplicateOrder) {
          throw new BadRequestError('Payment order ID has already been used for another order');
        }
      }

      const productIds = Array.from(new Set(items.map((item) => item.productId)));
      const dbProducts = await tx.product.findMany({
        where: { id: { in: productIds } },
      });
      const productMap = new Map(dbProducts.map((p) => [p.id, p]));

      let authoritativeTotal = 0;
      const lineItemsData: Array<{ productId: string; qty: number; price: Decimal }> = [];

      for (const item of items) {
        const qty = Number(item.qty);
        if (!Number.isInteger(qty) || qty <= 0) {
          throw new BadRequestError('Invalid item quantity');
        }

        const dbProduct = productMap.get(item.productId);
        if (!dbProduct) {
          throw new NotFoundError(`Product not found: ${item.productId}`);
        }

        // Atomic conditional decrement to prevent negative stock race conditions
        const stockUpdate = await tx.product.updateMany({
          where: {
            id: dbProduct.id,
            stock: { gte: qty },
          },
          data: {
            stock: { decrement: qty },
          },
        });

        if (stockUpdate.count === 0) {
          throw new BadRequestError(`Insufficient stock for "${dbProduct.name}"`);
        }

        const unitPrice = Number(dbProduct.price);
        authoritativeTotal += unitPrice * qty;
        lineItemsData.push({
          productId: dbProduct.id,
          qty,
          price: new Decimal(unitPrice.toFixed(2)),
        });
      }

      return tx.order.create({
        data: {
          userId,
          totalAmount: new Decimal(authoritativeTotal.toFixed(2)),
          paymentId,
          razorpayOrderId: razorpayOrderId || null,
          shippingFullName: address?.fullName || userName,
          shippingStreet: address?.street || 'N/A',
          shippingCity: address?.city || 'N/A',
          shippingPostalCode: address?.postalCode || 'N/A',
          shippingCountry: address?.country || 'N/A',
          status: OrderStatus.PENDING,
          items: {
            create: lineItemsData,
          },
        },
        include: {
          items: {
            include: { product: true },
          },
          user: {
            select: { id: true, name: true, email: true },
          },
        },
      });
    });

    const formatted = this.formatOrder(createdOrder);

    // Send confirmation email
    const message = `
      <h2>Order Confirmation</h2>
      <p>Hello ${userName},</p>
      <p>Your order has been successfully placed! Order ID: <strong>${formatted.id}</strong></p>
      <p>Total Amount Paid: ₹${formatted.totalAmount.toFixed(2)}</p>
      <p>It will be shipped to: ${address?.street || ''}, ${address?.city || ''}</p>
      <p>Thank you for shopping with StudioNest!</p>
    `;

    try {
      await sendEmail({
        email: userEmail,
        subject: 'StudioNest - Order Confirmation',
        message,
      });
    } catch (mailError) {
      console.warn('Failed to send order confirmation email:', mailError);
    }

    return formatted;
  }

  static async getMyOrders(userId: string): Promise<PopulatedOrder[]> {
    const orders = await prisma.order.findMany({
      where: { userId },
      include: {
        items: {
          include: { product: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return orders.map((o) => this.formatOrder(o));
  }

  static async getAllOrders(): Promise<PopulatedOrder[]> {
    const orders = await prisma.order.findMany({
      include: {
        items: {
          include: { product: true },
        },
        user: {
          select: { id: true, name: true, email: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return orders.map((o) => this.formatOrder(o));
  }

  static async getOrderById(
    orderId: string,
    userId: string,
    isAdmin: boolean
  ): Promise<PopulatedOrder> {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: {
          include: { product: true },
        },
        user: {
          select: { id: true, name: true, email: true, phone: true },
        },
      },
    });

    if (!order) {
      throw new NotFoundError('Order not found');
    }

    if (!isAdmin && order.userId !== userId) {
      throw new BadRequestError('You are not authorized to view this order');
    }

    return this.formatOrder(order);
  }

  static async cancelOrder(
    orderId: string,
    userId: string,
    isAdmin: boolean
  ): Promise<PopulatedOrder> {
    const cancelled = await prisma.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({
        where: { id: orderId },
        include: { items: true },
      });

      if (!existing) {
        throw new NotFoundError('Order not found');
      }

      if (!isAdmin && existing.userId !== userId) {
        throw new BadRequestError('You are not authorized to cancel this order');
      }

      if (existing.status !== OrderStatus.PENDING) {
        throw new BadRequestError('Only pending orders can be cancelled');
      }

      // Restore product inventory atomically
      for (const item of existing.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.qty } },
        });
      }

      return tx.order.update({
        where: { id: orderId },
        data: { status: OrderStatus.CANCELLED },
        include: {
          items: {
            include: { product: true },
          },
          user: {
            select: { id: true, name: true, email: true },
          },
        },
      });
    });

    return this.formatOrder(cancelled);
  }

  static async updateOrderStatus(
    orderId: string,
    dto: UpdateOrderStatusDTO
  ): Promise<PopulatedOrder> {
    const existing = await prisma.order.findUnique({ where: { id: orderId } });
    if (!existing) {
      throw new NotFoundError('Order not found');
    }

    let status: OrderStatus = existing.status;
    if (dto.status) {
      const s = dto.status.toUpperCase();
      if (s === 'SHIPPED') status = OrderStatus.SHIPPED;
      else if (s === 'DELIVERED') status = OrderStatus.DELIVERED;
      else if (s === 'CANCELLED') status = OrderStatus.CANCELLED;
      else status = OrderStatus.PENDING;
    }

    const updated = await prisma.order.update({
      where: { id: orderId },
      data: { status },
      include: {
        items: {
          include: { product: true },
        },
        user: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    return this.formatOrder(updated);
  }
}
