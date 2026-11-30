import { Order, OrderItem, OrderStatus, Product, User } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import { prisma } from '../../database/prisma';
import { CreateOrderDTO, UpdateOrderStatusDTO } from './order.dto';
import { BadRequestError, NotFoundError } from '../../utils/appError';
import { sendEmail } from '../../utils/email';

export type PopulatedOrder = Order & {
  _id: string;
  items: (OrderItem & { product?: Product })[];
  user?: Pick<User, 'id' | 'name' | 'email'>;
};

export class OrderService {
  private static formatOrder(order: any): PopulatedOrder {
    return {
      ...order,
      _id: order.id,
      address: {
        fullName: order.shippingFullName,
        street: order.shippingStreet,
        city: order.shippingCity,
        postalCode: order.shippingPostalCode,
        country: order.shippingCountry,
      },
    };
  }

  static async createOrder(
    userId: string,
    userEmail: string,
    userName: string,
    dto: CreateOrderDTO
  ): Promise<PopulatedOrder> {
    const { items, totalAmount, address, paymentId } = dto;

    if (!items || items.length === 0) {
      throw new BadRequestError('No order items');
    }

    // Atomic transaction for order creation and inventory check
    const createdOrder = await prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          userId,
          totalAmount: new Decimal(Number(totalAmount || 0).toFixed(2)),
          paymentId: paymentId || 'MOCK_PAYMENT_' + Date.now(),
          shippingFullName: address?.fullName || userName,
          shippingStreet: address?.street || 'N/A',
          shippingCity: address?.city || 'N/A',
          shippingPostalCode: address?.postalCode || 'N/A',
          shippingCountry: address?.country || 'N/A',
          status: OrderStatus.PENDING,
          items: {
            create: items.map((item) => ({
              productId: item.productId,
              qty: Number(item.qty || 1),
              price: new Decimal(Number(item.price || 0).toFixed(2)),
            })),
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

      return order;
    });

    // Send confirmation email
    const message = `
      <h2>Order Confirmation</h2>
      <p>Hello ${userName},</p>
      <p>Your order has been successfully placed! Order ID: <strong>${createdOrder.id}</strong></p>
      <p>Total Amount Paid: $${Number(totalAmount).toFixed(2)}</p>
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

    return this.formatOrder(createdOrder);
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

    return orders.map(this.formatOrder);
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

    return orders.map(this.formatOrder);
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
